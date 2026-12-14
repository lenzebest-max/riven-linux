#include <utility>
#include "move.h"

#include <QClipboard>
#include <QDesktopServices>
#include <QDir>
#include <QFileInfo>
#include <QGuiApplication>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QUrl>

namespace {
const QString kMove = QStringLiteral("/usr/lib/riven/riven-move");
}

MoveControl::MoveControl(QObject *parent) : QObject(parent) {}

MoveControl::~MoveControl()
{
    if (m_proc) { m_proc->disconnect(this); m_proc->kill(); m_proc->waitForFinished(1000); }
}

QVariantMap MoveControl::parseEventLine(const QByteArray &line)
{
    const QByteArray t = line.trimmed();
    if (!t.startsWith('{')) return {};
    const QJsonDocument d = QJsonDocument::fromJson(t);
    return d.isObject() ? d.object().toVariantMap() : QVariantMap{};
}

QStringList MoveControl::applyArgs(const QString &root, const QString &os, const QString &system, const QString &label,
                                   const QStringList &items, const QStringList &apps, bool flathub, const QStringList &links)
{
    QStringList a{QStringLiteral("--json"), QStringLiteral("apply"), QStringLiteral("--root"), root};
    if (!os.isEmpty()) a << QStringLiteral("--os") << os;
    if (!system.isEmpty()) a << QStringLiteral("--system") << system;
    if (!label.isEmpty()) a << QStringLiteral("--label") << label;
    a << QStringLiteral("--items") << items.join(QLatin1Char(','));
    if (!links.isEmpty()) a << QStringLiteral("--link") << links.join(QLatin1Char(','));
    if (!apps.isEmpty()) a << QStringLiteral("--apps") << apps.join(QLatin1Char(','));
    if (flathub) a << QStringLiteral("--flathub");
    return a;
}

QString MoveControl::humanSize(qint64 bytes)
{
    const char *units[] = {"B", "KB", "MB", "GB", "TB"};
    double v = double(bytes);
    int u = 0;
    while (v >= 1024 && u < 4) { v /= 1024; ++u; }
    return u == 0 ? QStringLiteral("%1 B").arg(bytes) : QStringLiteral("%1 %2").arg(v, 0, 'f', v < 10 ? 1 : 0).arg(QLatin1String(units[u]));
}

void MoveControl::setMode(const QString &m)
{
    if (m_mode == m) return;
    m_mode = m;
    Q_EMIT changed();
}

void MoveControl::setMessage(const QString &m, bool error)
{
    m_message = m; m_error = error;
    Q_EMIT changed();
}

void MoveControl::run(const QString &task, const QStringList &args)
{
    if (m_proc) { m_proc->disconnect(this); m_proc->kill(); m_proc->deleteLater(); }
    m_task = task; m_buf.clear();
    setMessage(QString(), false);
    m_proc = new QProcess(this);
    m_proc->setProcessChannelMode(QProcess::SeparateChannels);
    connect(m_proc, &QProcess::readyReadStandardOutput, this, [this] {
        m_buf += m_proc->readAllStandardOutput();
        int nl;
        while ((nl = m_buf.indexOf('\n')) >= 0) {
            const QVariantMap ev = parseEventLine(m_buf.left(nl));
            m_buf.remove(0, nl + 1);
            if (!ev.isEmpty()) handleEvent(ev);
        }
    });
    connect(m_proc, &QProcess::finished, this, [this, task](int code, QProcess::ExitStatus) {
        QProcess *p = m_proc;
        m_proc = nullptr;
        if (p) p->deleteLater();
        if (code != 0 && m_message.isEmpty())
            setMessage(tr("RIVEN Move stopped (exit code %1).").arg(code), true);
        if ((task == QLatin1String("apply") || task == QLatin1String("serve") || task == QLatin1String("retry")) && m_mode == QLatin1String("moving"))
            setMode(QStringLiteral("done"));
        if (task == QLatin1String("serve") && m_mode == QLatin1String("waiting"))
            setMode(QStringLiteral("start"));
        Q_EMIT changed();
    });
    m_proc->start(kMove, args);
    Q_EMIT changed();
}

void MoveControl::handleEvent(const QVariantMap &ev)
{
    const QString type = ev.value(QStringLiteral("type")).toString();
    if (type == QLatin1String("source")) {
        QVariantMap s = ev; s.remove(QStringLiteral("type"));
        m_sources.append(s);
        Q_EMIT changed();
    } else if (type == QLatin1String("mounted")) {
        const QString dev = ev.value(QStringLiteral("device")).toString();
        for (int i = 0; i < m_sources.size(); ++i) {
            QVariantMap s = m_sources[i].toMap();
            if (s.value(QStringLiteral("device")).toString() != dev) continue;
            for (const char *k : {"mountpoint", "kind", "users", "system"}) s[QLatin1String(k)] = ev.value(QLatin1String(k));
            m_sources[i] = s;
        }
        Q_EMIT changed();
    } else if (type == QLatin1String("item")) {
        QVariantMap it = ev; it.remove(QStringLiteral("type"));
        it[QStringLiteral("size")] = humanSize(ev.value(QStringLiteral("bytes")).toLongLong());
        m_items.append(it);
        Q_EMIT changed();
    } else if (type == QLatin1String("space")) {
        m_space = ev; m_space.remove(QStringLiteral("type"));
        Q_EMIT changed();
    } else if (type == QLatin1String("apps")) {
        m_apps = ev.value(QStringLiteral("apps")).toList();
        Q_EMIT changed();
    } else if (type == QLatin1String("listening")) {
        m_session = ev; m_session.remove(QStringLiteral("type"));
        setMode(QStringLiteral("waiting"));
        Q_EMIT changed();
    } else if (type == QLatin1String("visitor")) {
        m_session[QStringLiteral("visited")] = true;
        Q_EMIT changed();
    } else if (type == QLatin1String("paired")) {
        m_session[QStringLiteral("host")] = ev.value(QStringLiteral("host"));
        m_session[QStringLiteral("os")] = ev.value(QStringLiteral("os"));
        m_label = ev.value(QStringLiteral("host")).toString();
        m_items.clear(); m_apps.clear(); m_space.clear();
        Q_EMIT changed();
    } else if (type == QLatin1String("review")) {
        setMode(QStringLiteral("review"));
        if (ev.contains(QStringLiteral("message"))) setMessage(ev.value(QStringLiteral("message")).toString(), true);
    } else if (type == QLatin1String("stage")) {
        m_stage = ev.value(QStringLiteral("label")).toString();
        if (m_mode == QLatin1String("review")) setMode(QStringLiteral("moving"));
        Q_EMIT progressChanged();
    } else if (type == QLatin1String("progress")) {
        const double total = ev.value(QStringLiteral("total")).toDouble();
        m_progress = total > 0 ? qBound(0.0, ev.value(QStringLiteral("done")).toDouble() / total, 1.0) : -1;
        m_file = ev.value(QStringLiteral("file")).toString();
        Q_EMIT progressChanged();
    } else if (type == QLatin1String("receiving")) {
        m_stage = tr("Receiving from %1").arg(m_label.isEmpty() ? tr("the other computer") : m_label);
        m_file = humanSize(ev.value(QStringLiteral("bytes")).toLongLong());
        m_progress = -1;
        Q_EMIT progressChanged();
    } else if (type == QLatin1String("result")) {
        QVariantMap r = ev; r.remove(QStringLiteral("type"));
        if (m_task == QLatin1String("retry")) {
            for (int i = m_results.size() - 1; i >= 0; --i) {
                if (m_results.at(i).toMap().value(QStringLiteral("id")) == r.value(QStringLiteral("id")))
                    m_results.removeAt(i);
            }
        }
        m_results.append(r);
        Q_EMIT changed();
    } else if (type == QLatin1String("done")) {
        if (m_task == QLatin1String("sources")) {
            setMode(QStringLiteral("sources"));
        } else if (m_task == QLatin1String("inspect")) {
            m_os = ev.value(QStringLiteral("os")).toString();
            const bool empty = m_items.isEmpty() && m_apps.isEmpty();
            setMode(empty ? QStringLiteral("start") : QStringLiteral("review"));
            if (empty) setMessage(tr("Nothing to move was found there."), true);
        } else if (m_task == QLatin1String("retry")) {
            bool issues = false;
            for (const auto &result : std::as_const(m_results))
                issues |= !result.toMap().value(QStringLiteral("ok")).toBool();
            setMessage(issues ? tr("Check the remaining items below.") : tr("Selected apps installed."), issues);
            setMode(QStringLiteral("done"));
        } else if (m_task == QLatin1String("install")) {
            setMessage(ev.value(QStringLiteral("message")).toString(), !ev.value(QStringLiteral("ok")).toBool());
        } else if (m_task == QLatin1String("apply") || m_task == QLatin1String("serve")) {
            m_progress = 1;
            setMessage(ev.value(QStringLiteral("message")).toString(), !ev.value(QStringLiteral("ok")).toBool());
            setMode(QStringLiteral("done"));
            Q_EMIT progressChanged();
        }
    } else if (type == QLatin1String("error")) {
        setMessage(ev.value(QStringLiteral("message")).toString(), true);
    } else if (type == QLatin1String("warning")) {
        setMessage(ev.value(QStringLiteral("message")).toString(), true);
    }
}

void MoveControl::findSources()
{
    m_sources.clear();
    run(QStringLiteral("sources"), {QStringLiteral("--json"), QStringLiteral("sources")});
}

void MoveControl::detect()
{
    if (m_detect) return;
    m_detect = new QProcess(this);
    connect(m_detect, &QProcess::finished, this, [this](int, QProcess::ExitStatus) {
        QVariantList found;
        const QList<QByteArray> lines = m_detect->readAllStandardOutput().split('\n');
        for (const QByteArray &line : lines) {
            const QVariantMap ev = parseEventLine(line);
            const QString kind = ev.value(QStringLiteral("kind")).toString();
            if (ev.value(QStringLiteral("type")) == QLatin1String("source") && (kind == QLatin1String("windows") || kind == QLatin1String("linux"))
                && ev.value(QStringLiteral("note")).toString().isEmpty())
                found.append(ev);
        }
        m_detect->deleteLater();
        m_detect = nullptr;
        m_detected = found;
        Q_EMIT changed();
    });
    m_detect->start(kMove, {QStringLiteral("--json"), QStringLiteral("sources")});
}

void MoveControl::openDevice(const QString &device)
{
    run(QStringLiteral("mount"), {QStringLiteral("--json"), QStringLiteral("mount"), device});
}

void MoveControl::inspectHome(const QString &home, const QString &os, const QString &system, const QString &label)
{
    m_items.clear(); m_apps.clear(); m_results.clear(); m_space.clear();
    m_root = home; m_os = os; m_system = system;
    m_label = label.isEmpty() ? QFileInfo(home).fileName() : label;
    QStringList a{QStringLiteral("--json"), QStringLiteral("inspect"), QStringLiteral("--root"), home};
    if (!os.isEmpty()) a << QStringLiteral("--os") << os;
    if (!system.isEmpty()) a << QStringLiteral("--system") << system;
    run(QStringLiteral("inspect"), a);
}

void MoveControl::inspectFolder(const QString &pathOrUrl)
{
    const QUrl u(pathOrUrl);
    const QString path = u.isLocalFile() ? u.toLocalFile() : pathOrUrl;
    inspectHome(path, QString(), QString(), QFileInfo(path).fileName());
}

void MoveControl::startNetwork()
{
    m_items.clear(); m_apps.clear(); m_results.clear(); m_session.clear(); m_label.clear(); m_space.clear();
    run(QStringLiteral("serve"), {QStringLiteral("--json"), QStringLiteral("serve")});
}

void MoveControl::move(const QStringList &itemIds, const QStringList &appIds, bool flathub, const QStringList &linkIds)
{
    m_results.clear();
    m_progress = -1; m_stage = tr("Starting"); m_file.clear();
    if (m_task == QLatin1String("serve") && m_proc) {
        const QJsonObject plan{{QStringLiteral("cmd"), QStringLiteral("plan")},
                               {QStringLiteral("items"), QJsonArray::fromStringList(itemIds)},
                               {QStringLiteral("apps"), QJsonArray::fromStringList(appIds)},
                               {QStringLiteral("flathub"), flathub}};
        m_proc->write(QJsonDocument(plan).toJson(QJsonDocument::Compact) + '\n');
    } else {
        run(QStringLiteral("apply"), applyArgs(m_root, m_os, m_system, m_label, itemIds, appIds, flathub, linkIds));
    }
    setMode(QStringLiteral("moving"));
    Q_EMIT progressChanged();
}

void MoveControl::installApps(const QStringList &appIds, bool flathub)
{
    if (appIds.isEmpty() || busy()) return;
    const bool retry = m_mode == QLatin1String("done");
    if (!retry) m_results.clear();
    m_stage = tr("Installing");
    if (retry) {
        m_progress = -1; m_file.clear();
        setMode(QStringLiteral("moving"));
        Q_EMIT progressChanged();
    }
    QStringList a{QStringLiteral("--json"), QStringLiteral("install-apps"), QStringLiteral("--apps"), appIds.join(QLatin1Char(','))};
    if (flathub) a << QStringLiteral("--flathub");
    run(retry ? QStringLiteral("retry") : QStringLiteral("install"), a);
}

void MoveControl::cancel()
{
    if (m_proc && m_task == QLatin1String("serve")) {
        m_proc->write("{\"cmd\": \"cancel\"}\n");
        m_proc->closeWriteChannel();
    } else if (m_proc) {
        m_proc->kill();
    }
    setMode(QStringLiteral("start"));
}

void MoveControl::reset()
{
    if (m_proc) cancel();
    m_items.clear(); m_apps.clear(); m_results.clear(); m_session.clear(); m_sources.clear(); m_space.clear();
    m_label.clear(); m_stage.clear(); m_file.clear(); m_progress = 0;
    setMessage(QString(), false);
    setMode(QStringLiteral("start"));
}

void MoveControl::openUrl(const QString &url)
{
    if (url.startsWith(QLatin1String("https://"))) QDesktopServices::openUrl(QUrl(url));
}

void MoveControl::copyText(const QString &text)
{
    if (auto *cb = QGuiApplication::clipboard()) cb->setText(text);
}
