#include "backends.h"
#include "apps.h"
#include "process.h"

#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QProcess>
#include <QSaveFile>
#include <QSet>
#include <QStandardPaths>
#include <QStorageInfo>
#include <algorithm>
#include <cerrno>
#include <cstring>
#include <pwd.h>
#include <signal.h>
#include <unistd.h>

static QString readAll(const QString &p)
{
    QFile f(p);
    return f.open(QIODevice::ReadOnly) ? QString::fromUtf8(f.readAll()) : QString();
}

// ------------------------------------------------------------------ processes
bool parseProcStat(const QString &line, ProcInfo &out, quint64 &ticks)
{
    // pid (comm) state ppid ... utime(14) stime(15) ... num_threads(20) ... rss(24)
    const int open = line.indexOf(u'('), close = line.lastIndexOf(u')');
    if (open < 0 || close < open)
        return false;
    out.pid = line.left(open).trimmed().toInt();
    out.name = line.mid(open + 1, close - open - 1);
    const QStringList f = line.mid(close + 2).split(u' ', Qt::SkipEmptyParts);
    if (f.size() < 22)
        return false;
    out.state = f[0];
    ticks = f[11].toULongLong() + f[12].toULongLong();
    out.threads = f[17].toInt();
    out.memMiB = f[21].toDouble() * (sysconf(_SC_PAGESIZE) / 1024.0) / 1024.0;
    return out.pid > 0;
}

ProcessModel::ProcessModel(QObject *parent) : QAbstractListModel(parent)
{
    m_timer.setInterval(2000);
    connect(&m_timer, &QTimer::timeout, this, &ProcessModel::refresh);
}

void ProcessModel::setActive(bool on)
{
    if (on == m_timer.isActive()) return;
    on ? m_timer.start() : m_timer.stop();
    if (on) refresh();
    Q_EMIT activeChanged();
}

void ProcessModel::setSortKey(const QString &k) { if (k != m_sort) { m_sort = k; apply(); Q_EMIT sortChanged(); } }
void ProcessModel::setFilter(const QString &f) { if (f != m_filter) { m_filter = f; apply(); Q_EMIT filterChanged(); } }

void ProcessModel::refresh()
{
    quint64 total = 0;
    {
        const QStringList cpu = readAll(QStringLiteral("/proc/stat")).section(u'\n', 0, 0).split(u' ', Qt::SkipEmptyParts);
        for (int i = 1; i < cpu.size() && i <= 8; ++i) total += cpu[i].toULongLong();
    }
    const int ncpu = std::max(1L, sysconf(_SC_NPROCESSORS_ONLN));
    const quint64 dTotal = m_prevTotal ? total - m_prevTotal : 0;
    QHash<int, quint64> ticksNow;
    QList<ProcInfo> procs;
    const QStringList pids = QDir(QStringLiteral("/proc")).entryList(QDir::Dirs | QDir::NoDotAndDotDot);
    for (const QString &p : pids) {
        bool isNum = false;
        p.toInt(&isNum);
        if (!isNum) continue;
        ProcInfo info;
        quint64 ticks = 0;
        if (!parseProcStat(readAll(QStringLiteral("/proc/") + p + QStringLiteral("/stat")), info, ticks))
            continue;
        ticksNow.insert(info.pid, ticks);
        if (dTotal > 0 && m_prevTicks.contains(info.pid))
            info.cpu = 100.0 * ncpu * double(ticks - m_prevTicks.value(info.pid)) / double(dTotal);
        const uint uid = QFileInfo(QStringLiteral("/proc/") + p).ownerId();
        if (!m_users.contains(uid)) {
            const passwd *pw = getpwuid(uid);
            m_users.insert(uid, pw ? QString::fromLocal8Bit(pw->pw_name) : QString::number(uid));
        }
        info.user = m_users.value(uid);
        info.cmdline = readAll(QStringLiteral("/proc/") + p + QStringLiteral("/cmdline")).replace(QChar(0), u' ').trimmed();
        procs << info;
    }
    m_prevTicks = ticksNow;
    m_prevTotal = total;
    m_all = procs;
    m_total = int(procs.size());
    apply();
    Q_EMIT refreshed();
}

void ProcessModel::apply()
{
    QList<ProcInfo> rows;
    for (const ProcInfo &p : std::as_const(m_all))
        if (m_filter.isEmpty() || p.name.contains(m_filter, Qt::CaseInsensitive) || p.cmdline.contains(m_filter, Qt::CaseInsensitive)
            || QString::number(p.pid) == m_filter)
            rows << p;
    std::sort(rows.begin(), rows.end(), [this](const ProcInfo &a, const ProcInfo &b) {
        if (m_sort == QLatin1String("mem")) return a.memMiB > b.memMiB;
        if (m_sort == QLatin1String("name")) return a.name.compare(b.name, Qt::CaseInsensitive) < 0;
        if (m_sort == QLatin1String("pid")) return a.pid < b.pid;
        return a.cpu > b.cpu || (a.cpu == b.cpu && a.memMiB > b.memMiB);
    });
    beginResetModel();
    m_rows = rows;
    endResetModel();
}

QVariant ProcessModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_rows.size()) return {};
    const ProcInfo &p = m_rows.at(index.row());
    switch (role) {
    case PidRole: return p.pid;
    case NameRole: return p.name;
    case UserRole_: return p.user;
    case CpuRole: return p.cpu;
    case MemRole: return p.memMiB;
    case ThreadsRole: return p.threads;
    case StateRole: return p.state;
    case CmdRole: return p.cmdline;
    }
    return {};
}

QHash<int, QByteArray> ProcessModel::roleNames() const
{
    return {{PidRole, "pid"}, {NameRole, "name"}, {UserRole_, "user"}, {CpuRole, "cpu"}, {MemRole, "mem"},
            {ThreadsRole, "threads"}, {StateRole, "state"}, {CmdRole, "cmdline"}};
}

bool ProcessModel::endProcess(int pid, bool force)
{
    if (pid <= 1) return false;
    if (::kill(pid, force ? SIGKILL : SIGTERM) != 0) {
        Q_EMIT error(tr("Could not end process %1: %2").arg(pid).arg(QString::fromLocal8Bit(strerror(errno))));
        return false;
    }
    QTimer::singleShot(400, this, &ProcessModel::refresh);
    return true;
}

// -------------------------------------------------------------------- display
DisplayControl::DisplayControl(QObject *parent) : QObject(parent) { refresh(); }

QVariantList DisplayControl::parseOutputs(const QByteArray &json)
{
    QVariantList out;
    const QJsonArray outputs = QJsonDocument::fromJson(json).object().value(QStringLiteral("outputs")).toArray();
    for (const QJsonValue &v : outputs) {
        const QJsonObject o = v.toObject();
        if (!o.value(QStringLiteral("connected")).toBool()) continue;
        const QString current = o.value(QStringLiteral("currentModeId")).toString();
        QVariantList modes;
        QVariantMap cur;
        for (const QJsonValue &mv : o.value(QStringLiteral("modes")).toArray()) {
            const QJsonObject m = mv.toObject();
            const QJsonObject sz = m.value(QStringLiteral("size")).toObject();
            QVariantMap mode{{QStringLiteral("id"), m.value(QStringLiteral("id")).toString()},
                             {QStringLiteral("width"), sz.value(QStringLiteral("width")).toInt()},
                             {QStringLiteral("height"), sz.value(QStringLiteral("height")).toInt()},
                             {QStringLiteral("refresh"), m.value(QStringLiteral("refreshRate")).toDouble()}};
            if (mode.value(QStringLiteral("id")).toString() == current) cur = mode;
            modes << mode;
        }
        std::sort(modes.begin(), modes.end(), [](const QVariant &a, const QVariant &b) {
            const QVariantMap x = a.toMap(), y = b.toMap();
            const int ax = x.value(QStringLiteral("width")).toInt() * x.value(QStringLiteral("height")).toInt();
            const int by = y.value(QStringLiteral("width")).toInt() * y.value(QStringLiteral("height")).toInt();
            return ax != by ? ax > by : x.value(QStringLiteral("refresh")).toDouble() > y.value(QStringLiteral("refresh")).toDouble();
        });
        const QJsonObject pos = o.value(QStringLiteral("pos")).toObject();
        // libkscreen's ConfigSerializer::serializeOutput (Plasma 6.3) has no "capabilities" key: it only
        // writes "hdr" (and "sdr-brightness") when the output has the HighDynamicRange capability, "wcg"
        // with WideColorGamut and "vrrPolicy" with Vrr. So the key being there is the capability.
        out << QVariantMap{{QStringLiteral("name"), o.value(QStringLiteral("name")).toString()},
                           {QStringLiteral("enabled"), o.value(QStringLiteral("enabled")).toBool()},
                           {QStringLiteral("primary"), o.value(QStringLiteral("priority")).toInt() == 1},
                           {QStringLiteral("scale"), o.value(QStringLiteral("scale")).toDouble(1.0)},
                           {QStringLiteral("rotation"), o.value(QStringLiteral("rotation")).toInt(1)},
                           {QStringLiteral("x"), pos.value(QStringLiteral("x")).toInt()},
                           {QStringLiteral("y"), pos.value(QStringLiteral("y")).toInt()},
                           {QStringLiteral("currentMode"), cur}, {QStringLiteral("modes"), modes},
                           {QStringLiteral("vrrPolicy"), o.value(QStringLiteral("vrrPolicy")).toInt(-1)},
                           {QStringLiteral("hdr"), o.value(QStringLiteral("hdr")).toBool()},
                           {QStringLiteral("hdrCapable"), o.contains(QStringLiteral("hdr"))}};
    }
    return out;
}

void DisplayControl::refresh()
{
    riven::run(this, QStringLiteral("kscreen-doctor"), {QStringLiteral("-j")}, [this](const riven::CmdResult &r) {
        m_available = r.ok();
        m_outputs = r.ok() ? parseOutputs(r.out.toUtf8()) : QVariantList();
        if (!r.ok()) m_error = r.err.trimmed();
        Q_EMIT changed();
    });
}

void DisplayControl::run(const QStringList &args)
{
    riven::run(this, QStringLiteral("kscreen-doctor"), args, [this](const riven::CmdResult &r) {
        m_error = r.ok() ? QString() : (r.err.trimmed().isEmpty() ? r.out.trimmed() : r.err.trimmed());
        refresh();
    });
}

void DisplayControl::setMode(const QString &o, const QString &m) { run({QStringLiteral("output.%1.mode.%2").arg(o, m)}); }
void DisplayControl::setScale(const QString &o, double s) { run({QStringLiteral("output.%1.scale.%2").arg(o).arg(s)}); }
void DisplayControl::setEnabled(const QString &o, bool e) { run({QStringLiteral("output.%1.%2").arg(o, e ? QStringLiteral("enable") : QStringLiteral("disable"))}); }
void DisplayControl::setRotation(const QString &o, const QString &r) { run({QStringLiteral("output.%1.rotation.%2").arg(o, r)}); }
void DisplayControl::setPrimary(const QString &o) { run({QStringLiteral("output.%1.priority.1").arg(o)}); }
void DisplayControl::setVrr(const QString &o, const QString &p) { run({QStringLiteral("output.%1.vrrpolicy.%2").arg(o, p)}); }
void DisplayControl::setHdr(const QString &o, bool on) { run({QStringLiteral("output.%1.hdr.%2").arg(o, on ? QStringLiteral("enable") : QStringLiteral("disable"))}); }

// -------------------------------------------------------------------- storage
StorageInfo::StorageInfo(QObject *parent) : QObject(parent) { refresh(); }

void StorageInfo::refresh()
{
    riven::run(this, QStringLiteral("lsblk"), {QStringLiteral("-J"), QStringLiteral("-b"), QStringLiteral("-o"),
                                               QStringLiteral("NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT,MODEL,TRAN,RM,RO,LABEL")},
               [this](const riven::CmdResult &r) {
        QVariantList disks;
        const QJsonArray devs = QJsonDocument::fromJson(r.out.toUtf8()).object().value(QStringLiteral("blockdevices")).toArray();
        for (const QJsonValue &v : devs) {
            const QJsonObject d = v.toObject();
            const QString type = d.value(QStringLiteral("type")).toString();
            if (type != QLatin1String("disk") && type != QLatin1String("rom")) continue;
            QVariantList parts;
            for (const QJsonValue &c : d.value(QStringLiteral("children")).toArray()) {
                const QJsonObject p = c.toObject();
                parts << QVariantMap{{QStringLiteral("name"), p.value(QStringLiteral("name")).toString()},
                                     {QStringLiteral("size"), p.value(QStringLiteral("size")).toVariant().toDouble()},
                                     {QStringLiteral("fstype"), p.value(QStringLiteral("fstype")).toString()},
                                     {QStringLiteral("label"), p.value(QStringLiteral("label")).toString()},
                                     {QStringLiteral("mountpoint"), p.value(QStringLiteral("mountpoint")).toString()}};
            }
            disks << QVariantMap{{QStringLiteral("name"), d.value(QStringLiteral("name")).toString()},
                                 {QStringLiteral("model"), d.value(QStringLiteral("model")).toString().trimmed()},
                                 {QStringLiteral("size"), d.value(QStringLiteral("size")).toVariant().toDouble()},
                                 {QStringLiteral("transport"), d.value(QStringLiteral("tran")).toString()},
                                 {QStringLiteral("removable"), d.value(QStringLiteral("rm")).toVariant().toBool()},
                                 {QStringLiteral("type"), type}, {QStringLiteral("partitions"), parts}};
        }
        m_disks = disks;
        Q_EMIT changed();
    });
    QVariantList mounts;
    for (const QStorageInfo &s : QStorageInfo::mountedVolumes()) {
        const QString fs = QString::fromLatin1(s.fileSystemType());
        if (!s.isValid() || s.bytesTotal() <= 0 || fs == QLatin1String("tmpfs") || fs == QLatin1String("devtmpfs")
            || fs == QLatin1String("squashfs") || fs == QLatin1String("efivarfs") || s.rootPath().startsWith(QLatin1String("/run/credentials")))
            continue;
        mounts << QVariantMap{{QStringLiteral("path"), s.rootPath()}, {QStringLiteral("device"), QString::fromLocal8Bit(s.device())},
                              {QStringLiteral("fstype"), fs}, {QStringLiteral("total"), double(s.bytesTotal())},
                              {QStringLiteral("free"), double(s.bytesAvailable())}, {QStringLiteral("readOnly"), s.isReadOnly()}};
    }
    m_mounts = mounts;
    Q_EMIT changed();
}

void StorageInfo::openInFiles(const QString &path) { QProcess::startDetached(QStringLiteral("dolphin"), {path}); }

// ------------------------------------------------------------------- services
ServiceList::ServiceList(QObject *parent) : QObject(parent) { refresh(); }

QVariantList ServiceList::parseUnits(const QByteArray &json)
{
    QVariantList out;
    for (const QJsonValue &v : QJsonDocument::fromJson(json).array()) {
        const QJsonObject u = v.toObject();
        out << QVariantMap{{QStringLiteral("unit"), u.value(QStringLiteral("unit")).toString()},
                           {QStringLiteral("load"), u.value(QStringLiteral("load")).toString()},
                           {QStringLiteral("active"), u.value(QStringLiteral("active")).toString()},
                           {QStringLiteral("sub"), u.value(QStringLiteral("sub")).toString()},
                           {QStringLiteral("description"), u.value(QStringLiteral("description")).toString()}};
    }
    return out;
}

void ServiceList::refresh()
{
    const QStringList args{QStringLiteral("list-units"), QStringLiteral("--type=service"), QStringLiteral("--all"),
                           QStringLiteral("--no-pager"), QStringLiteral("--output=json")};
    riven::run(this, QStringLiteral("systemctl"), args, [this](const riven::CmdResult &r) {
        m_system = parseUnits(r.out.toUtf8());
        Q_EMIT changed();
    });
    riven::run(this, QStringLiteral("systemctl"), QStringList{QStringLiteral("--user")} + args, [this](const riven::CmdResult &r) {
        m_user = parseUnits(r.out.toUtf8());
        Q_EMIT changed();
    });
    // XDG autostart entries (system and user), with the user's override state.
    QVariantList auto_;
    const QString userDir = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/autostart");
    QSet<QString> seen;
    for (const QString &dir : {userDir, QStringLiteral("/etc/xdg/autostart")}) {
        for (const QString &fn : QDir(dir).entryList({QStringLiteral("*.desktop")}, QDir::Files)) {
            if (seen.contains(fn)) continue;
            seen.insert(fn);
            const QString path = dir + u'/' + fn;
            const QString text = readAll(path);
            QString name = fn;
            bool hidden = false;
            for (const QString &l : text.split(u'\n')) {
                if (l.startsWith(QLatin1String("Name="))) name = l.mid(5);
                if (l.trimmed() == QLatin1String("Hidden=true") || l.trimmed() == QLatin1String("X-GNOME-Autostart-enabled=false")) hidden = true;
            }
            auto_ << QVariantMap{{QStringLiteral("file"), fn}, {QStringLiteral("name"), name}, {QStringLiteral("enabled"), !hidden},
                                 {QStringLiteral("user"), dir == userDir}};
        }
    }
    m_autostart = auto_;
    Q_EMIT changed();
}

void ServiceList::control(const QString &unit, const QString &action, bool userUnit)
{
    static const QStringList allowed{QStringLiteral("start"), QStringLiteral("stop"), QStringLiteral("restart"),
                                     QStringLiteral("enable"), QStringLiteral("disable")};
    if (!allowed.contains(action) || !unit.endsWith(QLatin1String(".service")))
        return;
    QStringList args;
    if (userUnit) args << QStringLiteral("--user");
    args << action << unit;
    riven::run(this, QStringLiteral("systemctl"), args, [this](const riven::CmdResult &r) {
        m_error = r.ok() ? QString() : r.err.trimmed();
        refresh();
    }, 60000);
}

void ServiceList::setAutostart(const QString &file, bool enabled)
{
    if (file.contains(u'/')) return;
    const QString userDir = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/autostart");
    QDir().mkpath(userDir);
    const QString user = userDir + u'/' + file;
    QString text = readAll(QFile::exists(user) ? user : QStringLiteral("/etc/xdg/autostart/") + file);
    QStringList lines = text.split(u'\n');
    lines.erase(std::remove_if(lines.begin(), lines.end(), [](const QString &l) { return l.startsWith(QLatin1String("Hidden=")); }), lines.end());
    const int idx = int(lines.indexOf(QStringLiteral("[Desktop Entry]")));
    if (!enabled) lines.insert(idx >= 0 ? idx + 1 : 0, QStringLiteral("Hidden=true"));
    QSaveFile f(user);
    if (f.open(QIODevice::WriteOnly)) {
        f.write(lines.join(u'\n').toUtf8());
        f.commit();
    }
    refresh();
}

// ------------------------------------------------------------------- recovery
QStringList parseCsvLine(const QString &line)
{
    QStringList out;
    QString cur;
    bool quoted = false;
    for (int i = 0; i < line.size(); ++i) {
        const QChar c = line[i];
        if (quoted) {
            if (c == u'"' && i + 1 < line.size() && line[i + 1] == u'"') { cur += u'"'; ++i; }
            else if (c == u'"') quoted = false;
            else cur += c;
        } else if (c == u'"') {
            quoted = true;
        } else if (c == u',') {
            out << cur; cur.clear();
        } else {
            cur += c;
        }
    }
    out << cur;
    return out;
}

QVariantList RecoveryControl::parseSnapshots(const QString &csv)
{
    QVariantList out;
    const QStringList lines = csv.split(u'\n', Qt::SkipEmptyParts);
    for (int i = 1; i < lines.size(); ++i) {   // line 0 is the header
        const QStringList f = parseCsvLine(lines[i]);
        if (f.size() < 7) continue;
        const int number = f[0].toInt();
        if (number == 0) continue;                // 0 is the running system, not a snapshot
        out.prepend(QVariantMap{{QStringLiteral("number"), number}, {QStringLiteral("type"), f[1]},
                                {QStringLiteral("pre"), f[2].toInt()}, {QStringLiteral("date"), f[3]},
                                {QStringLiteral("description"), f[4]},
                                {QStringLiteral("important"), f[5].contains(QLatin1String("important=yes"))},
                                {QStringLiteral("cleanup"), f[6]}});
    }
    return out;
}

RecoveryControl::RecoveryControl(QObject *parent) : QObject(parent) { refresh(); }

void RecoveryControl::refresh()
{
    riven::run(this, QStringLiteral("riven-recovery"), {QStringLiteral("status")}, [this](const riven::CmdResult &r) {
        QHash<QString, QString> kv;
        for (const QString &l : r.out.split(u'\n', Qt::SkipEmptyParts))
            kv.insert(l.section(u'=', 0, 0), l.section(u'=', 1));
        m_fs = kv.value(QStringLiteral("filesystem"));
        m_available = kv.value(QStringLiteral("configured")) == QLatin1String("yes");
        const QString b = kv.value(QStringLiteral("booted_snapshot"));
        m_booted = (b.isEmpty() || b == QLatin1String("none")) ? -1 : b.toInt();
        m_apt = kv.value(QStringLiteral("apt_snapshots")) == QLatin1String("yes");
        m_limit = kv.value(QStringLiteral("limit")).toInt();
        Q_EMIT changed();
        if (!m_available) { m_snapshots.clear(); Q_EMIT changed(); return; }
        riven::run(this, QStringLiteral("snapper"),
                   {QStringLiteral("--csvout"), QStringLiteral("-c"), QStringLiteral("root"), QStringLiteral("list"), QStringLiteral("--columns"),
                    QStringLiteral("number,type,pre-number,date,description,userdata,cleanup")},
                   [this](const riven::CmdResult &l) {
            if (l.ok()) m_snapshots = parseSnapshots(l.out);
            else { m_message = tr("Could not read the snapshot list: %1").arg(l.err.trimmed()); m_error = true; }
            Q_EMIT changed();
        });
    });
}

void RecoveryControl::privileged(const QStringList &args, const QString &doneMessage, bool refreshAfter, bool needsRestart)
{
    m_busy = true; m_message.clear(); m_error = false;
    Q_EMIT changed();
    riven::run(this, QStringLiteral("pkexec"), QStringList{QStringLiteral("/usr/sbin/riven-recovery")} + args,
               [this, doneMessage, refreshAfter, needsRestart](const riven::CmdResult &r) {
        m_busy = false;
        if (r.exitCode == 127 && r.err.contains(QLatin1String("not installed"))) {
            m_message = tr("pkexec is missing, so administrator actions cannot run (install the pkexec package).");
            m_error = true;
        } else if (r.exitCode == 126) {
            m_message = tr("Cancelled: the administrator password was not given.");
            m_error = true;
        } else if (r.exitCode == 127) {
            m_message = tr("Not authorised: the administrator password was not accepted.");
            m_error = true;
        } else if (!r.ok()) {
            m_message = r.err.trimmed().isEmpty() ? r.out.trimmed() : r.err.trimmed();
            m_error = true;
        } else {
            m_message = doneMessage.isEmpty() ? r.out.trimmed() : doneMessage;
            m_error = false;
            if (needsRestart) m_restartNeeded = true;
        }
        Q_EMIT changed();
        if (refreshAfter) refresh();
    }, 600000);
}

void RecoveryControl::create(const QString &description)
{
    const QString d = description.trimmed().isEmpty() ? tr("Manual snapshot") : description.trimmed().left(100);
    privileged({QStringLiteral("create"), d}, tr("Snapshot created."));
}
void RecoveryControl::remove(int n) { privileged({QStringLiteral("delete"), QString::number(n)}, tr("Snapshot %1 deleted.").arg(n)); }
void RecoveryControl::restore(int n) { privileged({QStringLiteral("restore"), QString::number(n)}, QString(), true, true); }
void RecoveryControl::undo(const QString &name) { privileged({QStringLiteral("undo"), name}, QString(), true, true); }
void RecoveryControl::forget(const QString &name) { privileged({QStringLiteral("forget"), name}, QString()); }
void RecoveryControl::setAptSnapshots(bool on) { privileged({QStringLiteral("apt-snapshots"), on ? QStringLiteral("yes") : QStringLiteral("no")}, QString()); }
void RecoveryControl::setLimit(int n) { privileged({QStringLiteral("limit"), QString::number(qBound(2, n, 50))}, QString()); }
void RecoveryControl::reboot() { riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("reboot")}); }

void RecoveryControl::loadSavedSystems()
{
    m_busy = true; Q_EMIT changed();
    riven::run(this, QStringLiteral("pkexec"), {QStringLiteral("/usr/sbin/riven-recovery"), QStringLiteral("restores")},
               [this](const riven::CmdResult &r) {
        m_busy = false;
        m_saved = r.ok() ? r.out.split(u'\n', Qt::SkipEmptyParts) : QStringList();
        if (!r.ok()) { m_message = tr("Could not list previous systems."); m_error = true; }
        Q_EMIT changed();
    }, 120000);
}
