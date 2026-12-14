#include "controls.h"
#include "process.h"

#include <QDateTime>
#include <QFileInfo>
#include <QHash>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QSet>

#include <functional>
#include <memory>

using riven::CmdResult;

// nmcli -t output: ':'-separated, with ':' and '\' inside values escaped by '\'.
static QStringList splitTerse(const QString &line)
{
    QStringList out;
    QString cur;
    for (int i = 0; i < line.size(); ++i) {
        if (line[i] == u'\\' && i + 1 < line.size()) { cur += line[++i]; continue; }
        if (line[i] == u':') { out << cur; cur.clear(); continue; }
        cur += line[i];
    }
    out << cur;
    return out;
}

static int pactlVolumePercent(const QJsonObject &dev)
{
    const QJsonObject vol = dev.value(QStringLiteral("volume")).toObject();
    int sum = 0, n = 0;
    for (auto it = vol.begin(); it != vol.end(); ++it) {
        sum += it.value().toObject().value(QStringLiteral("value_percent")).toString().remove(u'%').toInt();
        ++n;
    }
    return n ? sum / n : 0;
}

// refresh() from QML (a panel or page opening): the CLIs run a moment later, after the opening frames, and
// not at all when a live monitor (pactl subscribe, nmcli monitor) kept the state current in the last 3 s.
static bool softRefreshDue(const QTimer &soft, qint64 lastReload, bool live)
{
    return !soft.isActive() && !(live && QDateTime::currentMSecsSinceEpoch() - lastReload < 3000);
}
static void setupSoft(QTimer &soft)
{
    soft.setSingleShot(true);
    soft.setInterval(160);
}

// rfkill lives in /usr/sbin, which is not on a normal user's PATH.
static QString rfkillProgram()
{
    static const QString sbin = QStringLiteral("/usr/sbin/rfkill");
    return QFileInfo(sbin).isExecutable() ? sbin : QStringLiteral("rfkill");
}

// A live monitor (pactl subscribe, nmcli monitor) that ends or cannot start is started again after a pause.
static void keepRunning(QObject *ctx, QProcess *p, int pauseMs, std::function<void()> again)
{
    auto restart = [ctx, p, pauseMs, again] {
        QTimer::singleShot(pauseMs, ctx, [p, again] {
            if (p->state() != QProcess::NotRunning) return;
            p->start();
            again();
        });
    };
    QObject::connect(p, &QProcess::finished, ctx, restart);
    QObject::connect(p, &QProcess::errorOccurred, ctx, [restart](QProcess::ProcessError e) {
        if (e == QProcess::FailedToStart) restart();
    });
}

// ---------------------------------------------------------------------- Audio
AudioControl::AudioControl(QObject *parent) : QObject(parent)
{
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(120);
    connect(&m_debounce, &QTimer::timeout, this, &AudioControl::reload);
    setupSoft(m_soft);
    connect(&m_soft, &QTimer::timeout, this, &AudioControl::reload);
    m_setThrottle.setSingleShot(true);
    m_setThrottle.setInterval(40);
    connect(&m_setThrottle, &QTimer::timeout, this, [this] {
        if (m_pendingVolume < 0) return;
        riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-sink-volume"), QStringLiteral("@DEFAULT_SINK@"),
                                                   QString::number(m_pendingVolume) + u'%'});
        m_pendingVolume = -1;
    });
    reload();
    subscribe();
}

AudioControl::~AudioControl()
{
    if (m_sub) { m_sub->disconnect(); m_sub->kill(); m_sub->waitForFinished(300); }
}

void AudioControl::subscribe()
{
    if (!riven::have(QStringLiteral("pactl")))
        return;
    m_sub = new QProcess(this);
    connect(m_sub, &QProcess::readyReadStandardOutput, this, [this] {
        // "Event 'change' on sink #56": only devices and the server change what is shown. Streams of apps
        // ("on sink-input #", "on source-output #") come and go all the time and are ignored.
        m_subBuf += m_sub->readAllStandardOutput();
        const qsizetype nl = m_subBuf.lastIndexOf('\n');
        if (nl < 0) return;
        const QByteArray lines = m_subBuf.left(nl);
        m_subBuf.remove(0, nl + 1);
        if (lines.contains("on sink #") || lines.contains("on source #") || lines.contains("on server"))
            m_debounce.start();
    });
    // PipeWire may start after the shell; retry the subscription.
    keepRunning(this, m_sub, 3000, [this] { m_subBuf.clear(); reload(); });
    m_sub->start(QStringLiteral("pactl"), {QStringLiteral("subscribe")});
}

void AudioControl::refresh()
{
    if (softRefreshDue(m_soft, m_lastReload, m_sub && m_sub->state() == QProcess::Running))
        m_soft.start();
}

void AudioControl::reload()
{
    m_lastReload = QDateTime::currentMSecsSinceEpoch();
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("get-default-sink")}, [this](const CmdResult &info) {
        if (!info.ok()) {
            if (m_available) { m_available = false; Q_EMIT changed(); }
            return;
        }
        m_defaultSink = info.out.trimmed();
        riven::run(this, QStringLiteral("pactl"), {QStringLiteral("-f"), QStringLiteral("json"), QStringLiteral("list"), QStringLiteral("sinks")}, [this](const CmdResult &r) {
            const QJsonArray arr = QJsonDocument::fromJson(r.out.toUtf8()).array();
            QVariantList sinks;
            const int oldVol = m_volume; const bool oldMute = m_muted;
            for (const QJsonValue &v : arr) {
                const QJsonObject o = v.toObject();
                const QString name = o.value(QStringLiteral("name")).toString();
                const int vol = pactlVolumePercent(o);
                const bool mute = o.value(QStringLiteral("mute")).toBool();
                sinks << QVariantMap{{QStringLiteral("name"), name}, {QStringLiteral("description"), o.value(QStringLiteral("description")).toString()},
                                     {QStringLiteral("volume"), vol}, {QStringLiteral("muted"), mute}, {QStringLiteral("isDefault"), name == m_defaultSink}};
                if (name == m_defaultSink) { m_volume = vol; m_muted = mute; }
            }
            m_sinks = sinks;
            m_available = !sinks.isEmpty();
            if (m_userChange && (oldVol != m_volume || oldMute != m_muted)) {
                Q_EMIT volumeOsd(m_volume, m_muted);
                m_userChange = false;
            }
            Q_EMIT changed();
        });
        // The default source first (it marks the default microphone), then the list; never a blocking wait.
        riven::run(this, QStringLiteral("pactl"), {QStringLiteral("get-default-source")}, [this](const CmdResult &src) {
          m_defaultSource = src.out.trimmed();
          riven::run(this, QStringLiteral("pactl"), {QStringLiteral("-f"), QStringLiteral("json"), QStringLiteral("list"), QStringLiteral("sources")}, [this](const CmdResult &r) {
            const QJsonArray arr = QJsonDocument::fromJson(r.out.toUtf8()).array();
            QVariantList sources;
            for (const QJsonValue &v : arr) {
                const QJsonObject o = v.toObject();
                const QString name = o.value(QStringLiteral("name")).toString();
                if (name.endsWith(QLatin1String(".monitor")))
                    continue;  // monitors of outputs are not microphones
                const int vol = pactlVolumePercent(o);
                const bool mute = o.value(QStringLiteral("mute")).toBool();
                sources << QVariantMap{{QStringLiteral("name"), name}, {QStringLiteral("description"), o.value(QStringLiteral("description")).toString()},
                                       {QStringLiteral("volume"), vol}, {QStringLiteral("muted"), mute}, {QStringLiteral("isDefault"), name == m_defaultSource}};
                if (name == m_defaultSource) { m_micVolume = vol; m_micMuted = mute; }
            }
            m_sources = sources;
            Q_EMIT changed();
          });
        });
    });
}

void AudioControl::setVolume(int percent)
{
    m_pendingVolume = qBound(0, percent, 150);
    m_targetVolume = m_pendingVolume;
    m_targetAt = QDateTime::currentMSecsSinceEpoch();
    m_userChange = true;
    if (!m_setThrottle.isActive()) m_setThrottle.start();
}

int AudioControl::targetVolume() const
{
    // The volume last asked for, until PipeWire has had time to report it back (fast key repeats).
    if (m_pendingVolume >= 0) return m_pendingVolume;
    return m_targetVolume >= 0 && QDateTime::currentMSecsSinceEpoch() - m_targetAt < 1000 ? m_targetVolume : m_volume;
}

void AudioControl::toggleMute()
{
    m_userChange = true;
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-sink-mute"), QStringLiteral("@DEFAULT_SINK@"), QStringLiteral("toggle")});
}

void AudioControl::setMicVolume(int percent)
{
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-source-volume"), QStringLiteral("@DEFAULT_SOURCE@"), QString::number(qBound(0, percent, 150)) + u'%'});
}

void AudioControl::toggleMicMute()
{
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-source-mute"), QStringLiteral("@DEFAULT_SOURCE@"), QStringLiteral("toggle")});
}

void AudioControl::setDefaultSink(const QString &name)
{
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-default-sink"), name});
}

void AudioControl::setDefaultSource(const QString &name)
{
    riven::run(this, QStringLiteral("pactl"), {QStringLiteral("set-default-source"), name});
}

// -------------------------------------------------------------------- Network
NetworkControl::NetworkControl(QObject *parent) : QObject(parent)
{
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(300);
    connect(&m_debounce, &QTimer::timeout, this, &NetworkControl::reload);
    setupSoft(m_soft);
    connect(&m_soft, &QTimer::timeout, this, &NetworkControl::reload);
    reload();
    if (riven::have(QStringLiteral("nmcli"))) {
        m_monitor = new QProcess(this);
        connect(m_monitor, &QProcess::readyReadStandardOutput, this, [this] { m_monitor->readAllStandardOutput(); m_debounce.start(); });
        keepRunning(this, m_monitor, 5000, [this] { reload(); });
        m_monitor->start(QStringLiteral("nmcli"), {QStringLiteral("monitor")});
    }
}

NetworkControl::~NetworkControl()
{
    if (m_monitor) { m_monitor->disconnect(); m_monitor->kill(); m_monitor->waitForFinished(300); }
}

void NetworkControl::refresh()
{
    if (softRefreshDue(m_soft, m_lastReload, m_monitor && m_monitor->state() == QProcess::Running))
        m_soft.start();
}

void NetworkControl::reload()
{
    m_lastReload = QDateTime::currentMSecsSinceEpoch();
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("-t"), QStringLiteral("-f"), QStringLiteral("RUNNING,STATE,NETWORKING,WIFI-HW,WIFI"), QStringLiteral("general")},
               [this](const CmdResult &r) {
        m_available = r.ok();
        if (!r.ok()) { Q_EMIT changed(); return; }
        const QStringList f = splitTerse(r.out.trimmed());
        m_state = f.value(1);
        m_networking = f.value(2) == QLatin1String("enabled");
        m_wifiHw = f.value(3) == QLatin1String("enabled");
        m_wifi = f.value(4) == QLatin1String("enabled");
        riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("-t"), QStringLiteral("-f"), QStringLiteral("DEVICE,TYPE,STATE,CONNECTION"), QStringLiteral("device")},
                   [this](const CmdResult &d) {
            QVariantList devs;
            QString pType, pName;
            for (const QString &line : d.out.split(u'\n', Qt::SkipEmptyParts)) {
                const QStringList f = splitTerse(line);
                const QString type = f.value(1);
                if (type == QLatin1String("loopback") || type == QLatin1String("bridge") || type.startsWith(QLatin1String("wifi-p2p")))
                    continue;
                devs << QVariantMap{{QStringLiteral("device"), f.value(0)}, {QStringLiteral("type"), type},
                                    {QStringLiteral("state"), f.value(2)}, {QStringLiteral("connection"), f.value(3)}};
                if (pType.isEmpty() && f.value(2) == QLatin1String("connected") && (type == QLatin1String("ethernet") || type == QLatin1String("wifi"))) {
                    pType = type; pName = f.value(3);
                }
            }
            m_devices = devs;
            m_primaryType = pType;
            m_primaryName = pName;
            Q_EMIT changed();
        });
        riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("-t"), QStringLiteral("-f"), QStringLiteral("NAME,UUID,TYPE,ACTIVE,AUTOCONNECT"), QStringLiteral("connection"), QStringLiteral("show")},
                   [this](const CmdResult &c) {
            QVariantList vpns, saved;
            for (const QString &line : c.out.split(u'\n', Qt::SkipEmptyParts)) {
                const QStringList f = splitTerse(line);
                const QString type = f.value(2);
                const bool active = f.value(3) == QLatin1String("yes");
                if (type == QLatin1String("vpn") || type == QLatin1String("wireguard"))
                    vpns << QVariantMap{{QStringLiteral("name"), f.value(0)}, {QStringLiteral("type"), type}, {QStringLiteral("active"), active}};
                else if (type == QLatin1String("802-11-wireless"))
                    saved << QVariantMap{{QStringLiteral("name"), f.value(0)}, {QStringLiteral("uuid"), f.value(1)},
                                         {QStringLiteral("active"), active}, {QStringLiteral("autoconnect"), f.value(4) == QLatin1String("yes")}};
            }
            m_vpns = vpns;
            m_savedWifi = saved;
            markSaved();
            Q_EMIT changed();
        });
        if (!(m_wifi && m_wifiHw)) {
            // Wi-Fi off: no networks in range and no signal, not the list from before.
            if (!m_wifiNetworks.isEmpty() || m_signal != 0) {
                m_wifiNetworks.clear();
                m_signal = 0;
                Q_EMIT wifiNetworksChanged();
                Q_EMIT changed();
            }
        } else
            riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("-t"), QStringLiteral("-f"), QStringLiteral("IN-USE,SSID,SIGNAL,SECURITY"), QStringLiteral("device"), QStringLiteral("wifi"), QStringLiteral("list"), QStringLiteral("--rescan"), QStringLiteral("no")},
                       [this](const CmdResult &w) {
                // A PC with two adapters lists each access point once per adapter: one row per network
                // name, with the best signal and "in use" if any adapter is joined to it.
                QVariantList nets;
                QHash<QString, int> row;
                int sig = 0;
                for (const QString &line : w.out.split(u'\n', Qt::SkipEmptyParts)) {
                    const QStringList f = splitTerse(line);
                    const QString ssid = f.value(1);
                    if (ssid.isEmpty()) continue;
                    const bool inUse = f.value(0) == QLatin1String("*");
                    const int signal = f.value(2).toInt();
                    if (inUse) sig = signal;
                    const auto it = row.constFind(ssid);
                    if (it == row.constEnd()) {
                        row.insert(ssid, nets.size());
                        nets << QVariantMap{{QStringLiteral("ssid"), ssid}, {QStringLiteral("signal"), signal},
                                            {QStringLiteral("security"), f.value(3)}, {QStringLiteral("inUse"), inUse},
                                            {QStringLiteral("saved"), false}};
                        continue;
                    }
                    QVariantMap m = nets[*it].toMap();
                    m[QStringLiteral("signal")] = qMax(m.value(QStringLiteral("signal")).toInt(), signal);
                    m[QStringLiteral("inUse")] = m.value(QStringLiteral("inUse")).toBool() || inUse;
                    nets[*it] = m;
                }
                m_signal = sig;
                m_wifiNetworks = nets;
                markSaved();
                Q_EMIT wifiNetworksChanged();
                Q_EMIT changed();
            });
    });
    riven::run(this, rfkillProgram(), {QStringLiteral("-J"), QStringLiteral("-o"), QStringLiteral("TYPE,SOFT")}, [this](const CmdResult &r) {
        const QJsonArray arr = QJsonDocument::fromJson(r.out.toUtf8()).object().value(QStringLiteral("rfkilldevices")).toArray();
        bool allBlocked = !arr.isEmpty();
        for (const QJsonValue &v : arr)
            if (v.toObject().value(QStringLiteral("soft")).toString() != QLatin1String("blocked")) allBlocked = false;
        m_airplane = allBlocked;
        Q_EMIT changed();
    });
}

// A network is "saved" when a Wi-Fi profile carries its name: "Home", or "Home 1" when NetworkManager
// numbered a second profile for it. (riven-wifi names profiles after the network.)
static bool profileNameMatches(const QString &name, const QString &ssid)
{
    if (name == ssid) return true;
    if (!name.startsWith(ssid + u' ')) return false;
    bool num = false;
    name.mid(ssid.size() + 1).toInt(&num);
    return num;
}

void NetworkControl::markSaved()
{
    bool changedAny = false;
    for (QVariant &v : m_wifiNetworks) {
        QVariantMap m = v.toMap();
        const QString ssid = m.value(QStringLiteral("ssid")).toString();
        bool saved = false;
        for (const QVariant &p : std::as_const(m_savedWifi))
            if (profileNameMatches(p.toMap().value(QStringLiteral("name")).toString(), ssid)) { saved = true; break; }
        if (m.value(QStringLiteral("saved")).toBool() != saved) {
            m[QStringLiteral("saved")] = saved;
            v = m;
            changedAny = true;
        }
    }
    if (changedAny) Q_EMIT wifiNetworksChanged();
}

void NetworkControl::setWifiEnabled(bool on)
{
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("radio"), QStringLiteral("wifi"), on ? QStringLiteral("on") : QStringLiteral("off")},
               [this](const CmdResult &) { reload(); });
}

void NetworkControl::setAirplaneMode(bool on)
{
    // rfkill covers every radio (Wi-Fi, Bluetooth, WWAN); NetworkManager follows it.
    riven::run(this, rfkillProgram(), {on ? QStringLiteral("block") : QStringLiteral("unblock"), QStringLiteral("all")},
               [this](const CmdResult &) { reload(); });
}

void NetworkControl::scan()
{
    m_scanning = true;
    Q_EMIT wifiNetworksChanged();
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("device"), QStringLiteral("wifi"), QStringLiteral("rescan")}, [this](const CmdResult &) {
        QTimer::singleShot(2500, this, [this] { m_scanning = false; reload(); });
    });
}

void NetworkControl::connectWifi(const QString &ssid, const QString &password)
{
    if (!riven::have(QStringLiteral("nmcli"))) {
        Q_EMIT connectResult(ssid, false, QStringLiteral("NetworkManager is not installed"));
        return;
    }
    Q_EMIT connectStarted(ssid);
    auto *p = new QProcess(this);
    auto timedOut = std::make_shared<bool>(false);
    connect(p, &QProcess::finished, this, [this, p, ssid, timedOut](int code, QProcess::ExitStatus status) {
        const bool ok = code == 0 && status == QProcess::NormalExit && !*timedOut;
        QString msg = QString::fromUtf8(ok ? p->readAllStandardOutput() : p->readAllStandardError()).trimmed();
        if (!ok && msg.isEmpty()) {
            // Never "could not connect" without a reason.
            msg = *timedOut ? tr("The network didn't answer in time. Move closer to the router or try again.")
                            : tr("NetworkManager gave no reason (code %1).").arg(code);
        }
        if (!ok)
            msg = msg.section(u'\n', -1).remove(QStringLiteral("Error: "));
        p->deleteLater();
        Q_EMIT connectResult(ssid, ok, msg);
        reload();
    });
    connect(p, &QProcess::errorOccurred, this, [this, p, ssid](QProcess::ProcessError e) {
        if (e != QProcess::FailedToStart) return;
        p->deleteLater();
        Q_EMIT connectResult(ssid, false, p->errorString());
    });
    // The password goes in once the helper runs (no waiting for it on the GUI thread).
    connect(p, &QProcess::started, p, [p, password] {
        p->write((password + u'\n').toUtf8());
        p->closeWriteChannel();
    });
    // riven-wifi (RIVEN's NetworkManager helper) reports why joining failed: wrong password, out of range,
    // no address from the router... Plain `nmcli --ask` could end without any message.
    static const QString helper = QStringLiteral("/usr/lib/riven/riven-wifi");
    const bool useHelper = QFileInfo(helper).isExecutable();
    if (useHelper)
        p->start(helper, {QStringLiteral("connect"), ssid});
    else
        p->start(QStringLiteral("nmcli"), {QStringLiteral("--ask"), QStringLiteral("--wait"), QStringLiteral("60"), QStringLiteral("device"),
                                           QStringLiteral("wifi"), QStringLiteral("connect"), ssid});
    // The helper tries each security mode the router advertises (WPA2/WPA3), before the password is
    // checked once more with the adapter's real address, and then the other Wi-Fi adapter. It stops
    // starting attempts after 240 s.
    QTimer::singleShot(useHelper ? 300000 : 75000, p, [p, timedOut] {
        if (p->state() != QProcess::NotRunning) { *timedOut = true; p->kill(); }
    });
}

void NetworkControl::disconnectDevice(const QString &device)
{
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("device"), QStringLiteral("disconnect"), device}, [this](const CmdResult &) { reload(); });
}

void NetworkControl::disconnectWifi(const QString &ssid)
{
    QStringList uuids, all;
    for (const QVariant &v : std::as_const(m_savedWifi)) {
        const QVariantMap m = v.toMap();
        if (!m.value(QStringLiteral("active")).toBool()) continue;
        all << m.value(QStringLiteral("uuid")).toString();
        if (profileNameMatches(m.value(QStringLiteral("name")).toString(), ssid)) uuids << all.last();
    }
    if (uuids.isEmpty()) uuids = all;
    if (uuids.isEmpty()) {
        // No profile list yet: fall back to the adapters that are joined.
        for (const QVariant &v : std::as_const(m_devices)) {
            const QVariantMap d = v.toMap();
            if (d.value(QStringLiteral("type")) == QLatin1String("wifi") && d.value(QStringLiteral("state")) == QLatin1String("connected"))
                disconnectDevice(d.value(QStringLiteral("device")).toString());
        }
        return;
    }
    for (const QString &uuid : std::as_const(uuids))
        riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("connection"), QStringLiteral("down"), QStringLiteral("uuid"), uuid},
                   [this](const CmdResult &) { reload(); });
}

void NetworkControl::forgetWifi(const QString &name)
{
    auto done = [this, name](const CmdResult &r) {
        const QString err = r.err.trimmed().section(u'\n', -1).remove(QStringLiteral("Error: "));
        Q_EMIT forgetResult(name, r.ok(), r.ok() ? tr("Forgot %1.").arg(name)
                                                 : (err.isEmpty() ? tr("Could not forget %1.").arg(name) : err));
        reload();
    };
    // riven-wifi finds the profiles by network name over D-Bus, also ones NetworkManager named differently.
    static const QString helper = QStringLiteral("/usr/lib/riven/riven-wifi");
    if (QFileInfo(helper).isExecutable()) {
        riven::run(this, helper, {QStringLiteral("forget"), name}, done, 30000);
        return;
    }
    QStringList args{QStringLiteral("connection"), QStringLiteral("delete")};
    for (const QVariant &v : std::as_const(m_savedWifi)) {
        const QVariantMap m = v.toMap();
        if (profileNameMatches(m.value(QStringLiteral("name")).toString(), name))
            args << QStringLiteral("uuid") << m.value(QStringLiteral("uuid")).toString();
    }
    if (args.size() == 2) { Q_EMIT forgetResult(name, false, tr("There is no saved network called %1.").arg(name)); return; }
    riven::run(this, QStringLiteral("nmcli"), args, done, 30000);
}

void NetworkControl::setVpn(const QString &name, bool up)
{
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("connection"), up ? QStringLiteral("up") : QStringLiteral("down"), QStringLiteral("id"), name},
               [this](const CmdResult &) { reload(); }, 60000);
}

// ------------------------------------------------------------------ Bluetooth
BluetoothControl::BluetoothControl(QObject *parent) : QObject(parent)
{
    // Polled (bluetoothctl has no cheap watch mode): every 10 s with an adapter, every minute without one.
    m_poll.setInterval(10000);
    connect(&m_poll, &QTimer::timeout, this, &BluetoothControl::reload);
    m_poll.start();
    setupSoft(m_soft);
    connect(&m_soft, &QTimer::timeout, this, &BluetoothControl::reload);
    reload();
}

void BluetoothControl::refresh()
{
    if (softRefreshDue(m_soft, m_lastReload, false))
        m_soft.start();
}

void BluetoothControl::reload()
{
    m_lastReload = QDateTime::currentMSecsSinceEpoch();
    riven::run(this, QStringLiteral("bluetoothctl"), {QStringLiteral("show")}, [this](const CmdResult &r) {
        const bool avail = r.ok() && r.out.contains(QLatin1String("Controller"));
        const bool powered = avail && r.out.contains(QLatin1String("Powered: yes"));
        m_poll.setInterval(avail ? 10000 : 60000);
        if (!avail) {
            m_available = false; m_powered = false; m_devices.clear();
            Q_EMIT changed();
            return;
        }
        m_available = true; m_powered = powered;
        riven::run(this, QStringLiteral("bluetoothctl"), {QStringLiteral("devices"), QStringLiteral("Paired")}, [this](const CmdResult &d) {
            QVariantList devs;
            static const QRegularExpression re(QStringLiteral("^Device ([0-9A-F:]{17}) (.*)$"));
            for (const QString &line : d.out.split(u'\n', Qt::SkipEmptyParts)) {
                const auto m = re.match(line.trimmed());
                if (m.hasMatch())
                    devs << QVariantMap{{QStringLiteral("mac"), m.captured(1)}, {QStringLiteral("name"), m.captured(2)}};
            }
            m_devices = devs;
            Q_EMIT changed();
        });
    });
}

void BluetoothControl::setPowered(bool on)
{
    auto then = [this](const CmdResult &) { reload(); };
    if (on) // a soft rfkill block must be lifted before the adapter can power on
        riven::run(this, rfkillProgram(), {QStringLiteral("unblock"), QStringLiteral("bluetooth")}, [this, then](const CmdResult &) {
            riven::run(this, QStringLiteral("bluetoothctl"), {QStringLiteral("power"), QStringLiteral("on")}, then);
        });
    else
        riven::run(this, QStringLiteral("bluetoothctl"), {QStringLiteral("power"), QStringLiteral("off")}, then);
}

void BluetoothControl::connectDevice(const QString &mac, bool c)
{
    riven::run(this, QStringLiteral("bluetoothctl"), {c ? QStringLiteral("connect") : QStringLiteral("disconnect"), mac},
               [this](const CmdResult &) { reload(); }, 30000);
}

// ---------------------------------------------------------------------- Power
PowerControl::PowerControl(QObject *parent) : QObject(parent)
{
    // Asked in the background (it used to block the shell's start for the length of a busctl call).
    riven::run(this, QStringLiteral("busctl"), {QStringLiteral("call"), QStringLiteral("org.freedesktop.login1"), QStringLiteral("/org/freedesktop/login1"),
                                                QStringLiteral("org.freedesktop.login1.Manager"), QStringLiteral("CanSuspend")},
               [this](const CmdResult &r) {
        const bool can = r.out.contains(QLatin1String("\"yes\""));
        if (can != m_canSuspend) { m_canSuspend = can; Q_EMIT changed(); }
    });
    m_brightThrottle.setSingleShot(true);
    m_brightThrottle.setInterval(60);
    connect(&m_brightThrottle, &QTimer::timeout, this, [this] {
        if (m_pendingBright < 0) return;
        riven::run(this, QStringLiteral("brightnessctl"), {QStringLiteral("-q"), QStringLiteral("set"), QString::number(m_pendingBright) + u'%'},
                   [this](const CmdResult &) { reload(); });
        m_pendingBright = -1;
    });
    setupSoft(m_soft);
    connect(&m_soft, &QTimer::timeout, this, &PowerControl::reload);
    reload();
}

void PowerControl::refresh()
{
    if (softRefreshDue(m_soft, m_lastReload, false))
        m_soft.start();
}

void PowerControl::reload()
{
    m_lastReload = QDateTime::currentMSecsSinceEpoch();
    riven::run(this, QStringLiteral("powerprofilesctl"), {QStringLiteral("list")}, [this](const CmdResult &r) {
        QStringList profiles;
        QString active;
        static const QRegularExpression re(QStringLiteral("^(\\*?)\\s*([a-z-]+):$"));
        for (const QString &line : r.out.split(u'\n')) {
            const auto m = re.match(line.trimmed());
            if (!m.hasMatch()) continue;
            profiles.prepend(m.captured(2));  // listed performance -> power-saver; show low -> high
            if (!m.captured(1).isEmpty()) active = m.captured(2);
        }
        m_profiles = profiles;
        m_profile = active;
        Q_EMIT changed();
    });
    riven::run(this, QStringLiteral("brightnessctl"), {QStringLiteral("-m"), QStringLiteral("-c"), QStringLiteral("backlight")}, [this](const CmdResult &r) {
        // device,class,current,percent%,max
        const QStringList f = r.out.trimmed().split(u',');
        m_brightness = (r.ok() && f.size() >= 4) ? f.value(3).remove(u'%').toInt() : -1;
        Q_EMIT changed();
    });
}

void PowerControl::setProfile(const QString &p)
{
    riven::run(this, QStringLiteral("powerprofilesctl"), {QStringLiteral("set"), p}, [this](const CmdResult &) { reload(); });
}

void PowerControl::setBrightness(int percent)
{
    m_pendingBright = qBound(1, percent, 100);
    if (!m_brightThrottle.isActive()) m_brightThrottle.start();
}

void PowerControl::lock() { riven::run(this, QStringLiteral("loginctl"), {QStringLiteral("lock-session")}); }
void PowerControl::suspend() { riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("suspend")}); }
void PowerControl::reboot() { riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("reboot")}); }
void PowerControl::powerOff() { riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("poweroff")}); }
