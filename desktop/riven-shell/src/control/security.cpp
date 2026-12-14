#include "security.h"
#include "process.h"

#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QSocketNotifier>
#include <QStandardPaths>
#include <cerrno>
#include <fcntl.h>
#include <unistd.h>

namespace {
const QString kScan = QStringLiteral("/usr/lib/riven/riven-scan");
const QString kTools = QStringLiteral("/usr/lib/riven/riven-tools");
const QString kPkexec = QStringLiteral("pkexec");

QString home() { return QDir::homePath(); }

QVariantMap lastJson(const QByteArray &out)
{
    const auto lines = out.split('\n');
    for (auto it = lines.crbegin(); it != lines.crend(); ++it) {
        const QVariantMap m = SecurityControl::parseEventLine(*it);
        if (!m.isEmpty()) return m;
    }
    return {};
}

// pkexec exits 126 when the password dialog was dismissed and 127 when authorisation failed.
bool authRefused(const riven::CmdResult &r, bool admin)
{
    return admin && (r.exitCode == 126 || r.exitCode == 127) && !r.err.endsWith(QLatin1String("not installed"));
}
}  // namespace

SecurityControl::SecurityControl(QObject *parent) : QObject(parent) { refresh(); }

SecurityControl::~SecurityControl()
{
    closeScanOutput();
    if (m_scan) { m_scan->disconnect(this); m_scan->kill(); m_scan->waitForFinished(1000); }
}

QVariantMap SecurityControl::parseEventLine(const QByteArray &line)
{
    const QByteArray t = line.trimmed();
    if (!t.startsWith('{')) return {};
    const QJsonDocument d = QJsonDocument::fromJson(t);
    return d.isObject() ? d.object().toVariantMap() : QVariantMap{};
}

QVariantMap SecurityControl::countFindings(const QVariantList &findings)
{
    int high = 0, medium = 0;
    for (const QVariant &f : findings) {
        const QString s = f.toMap().value(QStringLiteral("severity")).toString();
        if (s == QLatin1String("high")) ++high; else ++medium;
    }
    return {{QStringLiteral("high"), high}, {QStringLiteral("medium"), medium}, {QStringLiteral("total"), int(findings.size())}};
}

bool SecurityControl::needsAdmin(const QVariantMap &finding, const QString &homeDir, bool scanWasAdmin)
{
    const QString path = finding.value(QStringLiteral("path")).toString();
    if (path.isEmpty()) return scanWasAdmin;
    for (const QString &mine : {homeDir + QLatin1Char('/'), QStringLiteral("/tmp/"), QStringLiteral("/var/tmp/"), QStringLiteral("/dev/shm/")})
        if (path.startsWith(mine)) return false;
    return true;
}

void SecurityControl::setMessage(const QString &m, bool error)
{
    m_message = m; m_error = error;
    Q_EMIT changed();
}

void SecurityControl::refresh()
{
    loadLastScan();
    refreshQuarantine();
    const QDir db(QStringLiteral("/var/lib/clamav"));
    const auto sigs = db.entryInfoList({QStringLiteral("*.cvd"), QStringLiteral("*.cld")}, QDir::Files, QDir::Time);
    m_engines[QStringLiteral("clamav")] = QVariantMap{
        {QStringLiteral("available"), !sigs.isEmpty()},
        {QStringLiteral("detail"), sigs.isEmpty() ? tr("No virus signatures yet. Update once while online.")
                                                  : tr("Signatures from %1").arg(sigs.first().lastModified().toString(QStringLiteral("yyyy-MM-dd")))}};
    m_engines[QStringLiteral("yara")] = QVariantMap{
        {QStringLiteral("available"), QFile::exists(QStringLiteral("/usr/bin/yara"))},
        {QStringLiteral("detail"), tr("RIVEN rules: miners, web miners, shells, test file")}};
    checkTimer(QStringLiteral("riven-minerwatch.timer"), &m_minerWatch);
    checkTimer(QStringLiteral("riven-weekly-scan.timer"), &m_weekly);
    Q_EMIT changed();
}

void SecurityControl::checkTimer(const QString &unit, bool *state)
{
    riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("--user"), QStringLiteral("is-enabled"), unit},
               [this, state](const riven::CmdResult &r) {
        if (*state == r.ok()) return;
        *state = r.ok();
        Q_EMIT changed();
    }, 5000);
}

void SecurityControl::setTimer(const QString &unit, bool on, bool *state)
{
    *state = on;
    Q_EMIT changed();
    riven::run(this, QStringLiteral("systemctl"), {QStringLiteral("--user"), on ? QStringLiteral("enable") : QStringLiteral("disable"),
                                                   QStringLiteral("--now"), unit},
               [this, unit, on, state](const riven::CmdResult &r) {
        if (!r.ok()) setMessage(on ? tr("Could not switch it on: %1").arg(r.err.trimmed()) : tr("Could not switch it off: %1").arg(r.err.trimmed()), true);
        checkTimer(unit, state);
    }, 15000);
}

void SecurityControl::loadLastScan()
{
    QFile f(home() + QStringLiteral("/.local/state/riven/security/last-scan.json"));
    if (!f.open(QIODevice::ReadOnly)) return;
    const QVariantMap r = QJsonDocument::fromJson(f.readAll()).object().toVariantMap();
    m_findings = r.value(QStringLiteral("findings")).toList();
    m_last = {{QStringLiteral("time"), r.value(QStringLiteral("time"))}, {QStringLiteral("profile"), r.value(QStringLiteral("profile"))},
              {QStringLiteral("files"), r.value(QStringLiteral("files"))}, {QStringLiteral("seconds"), r.value(QStringLiteral("seconds"))},
              {QStringLiteral("findings"), int(m_findings.size())}};
}

// The scanner writes to a pipe of our own instead of QProcess's: a scan started through pkexec
// runs as root and cannot be signalled by the user, but closing this pipe makes its next line
// fail with "broken pipe" and it exits. That is how Stop works for administrator scans.
void SecurityControl::scan(const QString &profile, bool asAdmin, const QString &path)
{
    if (m_scan) return;
    const bool admin = asAdmin || profile == QLatin1String("full");
    QStringList args{QStringLiteral("--json"), QStringLiteral("scan"), QStringLiteral("--profile"), profile};
    if (profile == QLatin1String("custom")) args << QStringLiteral("--path") << path;
    int fds[2];
    if (::pipe2(fds, O_CLOEXEC) != 0) { setMessage(tr("The scan could not start."), true); return; }
    ::fcntl(fds[0], F_SETFL, ::fcntl(fds[0], F_GETFL) | O_NONBLOCK);
    const int writeEnd = fds[1];
    m_findings.clear(); m_buf.clear();
    m_stage = tr("Starting"); m_progress = -1; m_file.clear(); m_scanAdmin = admin; m_cancelling = false;
    setMessage(QString(), false);
    m_outFd = fds[0];
    m_scan = new QProcess(this);
    m_scan->setStandardOutputFile(QProcess::nullDevice());
    m_scan->setChildProcessModifier([writeEnd] { ::dup2(writeEnd, STDOUT_FILENO); });
    m_outNotifier = new QSocketNotifier(m_outFd, QSocketNotifier::Read, this);
    connect(m_outNotifier, &QSocketNotifier::activated, this, &SecurityControl::readScanOutput);
    connect(m_scan, &QProcess::finished, this, [this](int code, QProcess::ExitStatus st) {
        scanEnded(st == QProcess::NormalExit ? code : -1, false);
    });
    connect(m_scan, &QProcess::errorOccurred, this, [this](QProcess::ProcessError e) {
        if (e == QProcess::FailedToStart) scanEnded(-1, true);
    });
    m_scan->start(admin ? kPkexec : kScan, admin ? QStringList{kScan} + args : args);
    ::close(writeEnd);
    Q_EMIT changed();
    Q_EMIT progressChanged();
}

void SecurityControl::readScanOutput()
{
    if (m_outFd < 0) return;
    char chunk[65536];
    for (;;) {
        const ssize_t n = ::read(m_outFd, chunk, sizeof chunk);
        if (n > 0) {
            if (m_cancelling) continue;
            m_buf.append(chunk, n);
            int nl;
            while ((nl = m_buf.indexOf('\n')) >= 0) {
                const QVariantMap ev = parseEventLine(m_buf.left(nl));
                m_buf.remove(0, nl + 1);
                if (!ev.isEmpty()) handleEvent(ev);
            }
            continue;
        }
        if (n < 0 && errno == EINTR) continue;
        if (n == 0) closeScanOutput();
        return;
    }
}

void SecurityControl::closeScanOutput()
{
    if (m_outNotifier) { m_outNotifier->setEnabled(false); m_outNotifier->deleteLater(); m_outNotifier = nullptr; }
    if (m_outFd >= 0) { ::close(m_outFd); m_outFd = -1; }
}

void SecurityControl::scanEnded(int code, bool failedToStart)
{
    if (!m_scan) return;
    readScanOutput();
    if (!m_buf.trimmed().isEmpty() && !m_cancelling) {
        const QVariantMap ev = parseEventLine(m_buf);
        if (!ev.isEmpty()) handleEvent(ev);
    }
    m_buf.clear();
    closeScanOutput();
    QProcess *p = m_scan;
    m_scan = nullptr;
    p->deleteLater();
    if (failedToStart) setMessage(tr("The scanner could not start: %1").arg(p->errorString()), true);
    else if (m_cancelling) setMessage(tr("Scan cancelled."), false);
    else if (m_scanAdmin && (code == 126 || code == 127)) setMessage(tr("Cancelled: the administrator password was not given."), true);
    else if (code != 0 && (m_message.isEmpty() || !m_error)) setMessage(code < 0 ? tr("The scan stopped unexpectedly.") : tr("The scan stopped (exit code %1).").arg(code), true);
    m_cancelling = false;
    m_stage.clear(); m_progress = 0;
    Q_EMIT progressChanged();
    Q_EMIT changed();
    Q_EMIT scanFinished(int(m_findings.size()));
}

void SecurityControl::cancel()
{
    if (!m_scan || m_cancelling) return;
    m_cancelling = true;
    if (m_scanAdmin) {
        m_scan->terminate();           // still works while pkexec waits for the password
        closeScanOutput();
        m_stage = tr("Stopping…");
        m_progress = -1;
        m_file.clear();
        setMessage(tr("Stopping the scan. It ends when the current step reports back."), false);
        Q_EMIT progressChanged();
    } else {
        m_scan->kill();
    }
}

void SecurityControl::handleEvent(const QVariantMap &ev)
{
    const QString type = ev.value(QStringLiteral("type")).toString();
    if (type == QLatin1String("stage")) {
        m_stage = ev.value(QStringLiteral("label")).toString();
        m_progress = ev.value(QStringLiteral("stage")).toString() == QLatin1String("files") ? 0 : -1;
        Q_EMIT progressChanged();
    } else if (type == QLatin1String("progress")) {
        const double total = ev.value(QStringLiteral("total")).toDouble();
        m_progress = total > 0 ? ev.value(QStringLiteral("done")).toDouble() / total : 1;
        m_file = ev.value(QStringLiteral("file")).toString();
        Q_EMIT progressChanged();
    } else if (type == QLatin1String("engine")) {
        m_engines[ev.value(QStringLiteral("name")).toString()] = QVariantMap{
            {QStringLiteral("available"), ev.value(QStringLiteral("available"))}, {QStringLiteral("detail"), ev.value(QStringLiteral("detail"))}};
        Q_EMIT changed();
    } else if (type == QLatin1String("finding")) {
        QVariantMap f = ev;
        f.remove(QStringLiteral("type"));
        f[QStringLiteral("admin")] = m_scanAdmin;
        m_findings.append(f);
        Q_EMIT changed();
    } else if (type == QLatin1String("done")) {
        m_last = {{QStringLiteral("time"), QDateTime::currentSecsSinceEpoch()}, {QStringLiteral("files"), ev.value(QStringLiteral("files"))},
                  {QStringLiteral("seconds"), ev.value(QStringLiteral("seconds"))}, {QStringLiteral("findings"), ev.value(QStringLiteral("findings"))}};
        setMessage(ev.value(QStringLiteral("message")).toString(), false);
    } else if (type == QLatin1String("error")) {
        setMessage(ev.value(QStringLiteral("message")).toString(), true);
    }
}

void SecurityControl::runAction(const QStringList &args, bool admin, const QString &okMessage)
{
    const QStringList full = QStringList{QStringLiteral("--json")} + args;
    riven::run(this, admin ? kPkexec : kScan, admin ? QStringList{kScan} + full : full,
               [this, admin, okMessage](const riven::CmdResult &res) {
        const QVariantMap r = lastJson(res.out.toUtf8());
        if (authRefused(res, admin)) setMessage(tr("Cancelled: the administrator password was not given."), true);
        else if (r.value(QStringLiteral("type")) == QLatin1String("error")) setMessage(r.value(QStringLiteral("message")).toString(), true);
        else if (r.isEmpty() && !res.ok()) setMessage(tr("That did not work: %1").arg(res.err.trimmed().isEmpty() ? tr("exit code %1").arg(res.exitCode) : res.err.trimmed()), true);
        else setMessage(r.value(QStringLiteral("message"), okMessage).toString(), !res.ok());
        refreshQuarantine();
    }, 600000);
}

void SecurityControl::act(const QString &findingId, const QString &action)
{
    for (int i = 0; i < m_findings.size(); ++i) {
        const QVariantMap f = m_findings[i].toMap();
        if (f.value(QStringLiteral("id")).toString() != findingId) continue;
        const QString path = f.value(QStringLiteral("path")).toString();
        const QString name = f.value(QStringLiteral("name")).toString();
        bool admin = needsAdmin(f, home(), f.value(QStringLiteral("admin")).toBool());
        if (action == QLatin1String("kill")) {
            const QString pid = f.value(QStringLiteral("pid")).toString();
            admin = QFileInfo(QStringLiteral("/proc/") + pid).ownerId() != getuid();
            runAction({QStringLiteral("kill"), pid, QStringLiteral("--name"), name}, admin, tr("Process ended."));
        } else if (action == QLatin1String("quarantine") && !path.isEmpty()) {
            runAction({QStringLiteral("quarantine"), path, QStringLiteral("--detection"), name}, admin, tr("Moved to quarantine."));
        } else if (action == QLatin1String("delete") && !path.isEmpty()) {
            runAction({QStringLiteral("remove"), path}, admin, tr("Deleted."));
        } else {
            return;
        }
        m_findings.removeAt(i);
        Q_EMIT changed();
        return;
    }
}

void SecurityControl::restore(const QString &qid) { runAction({QStringLiteral("restore"), qid}, false, tr("Restored.")); }
void SecurityControl::deleteQuarantined(const QString &qid) { runAction({QStringLiteral("delete"), qid}, false, tr("Deleted for good.")); }

void SecurityControl::refreshQuarantine()
{
    riven::run(this, kScan, {QStringLiteral("--json"), QStringLiteral("list")}, [this](const riven::CmdResult &r) {
        if (!r.ok()) return;
        m_quarantine = lastJson(r.out.toUtf8()).value(QStringLiteral("items")).toList();
        Q_EMIT changed();
    }, 20000);
}

void SecurityControl::updateSignatures()
{
    if (m_updating) return;
    m_updating = true;
    setMessage(tr("Updating virus signatures… (needs internet)"), false);
    riven::run(this, kPkexec, {kScan, QStringLiteral("--json"), QStringLiteral("update")}, [this](const riven::CmdResult &res) {
        m_updating = false;
        const QVariantMap r = lastJson(res.out.toUtf8());
        if (authRefused(res, true)) setMessage(tr("Cancelled: the administrator password was not given."), true);
        else setMessage(res.ok() ? tr("Virus signatures are up to date: %1").arg(r.value(QStringLiteral("message")).toString())
                                 : tr("Could not update signatures: %1").arg(r.value(QStringLiteral("message"), res.exitCode < 0 ? tr("it took too long.") : tr("no internet?")).toString()),
                        !res.ok());
        refresh();
    }, 900000);
}

void SecurityControl::refreshToolkit()
{
    if (m_toolkitLoading) return;
    m_toolkitLoading = true;
    Q_EMIT toolkitChanged();
    riven::run(this, kTools, {QStringLiteral("--json"), QStringLiteral("list")}, [this](const riven::CmdResult &res) {
        m_toolkitLoading = false;
        if (res.ok()) {
            const QVariantMap r = lastJson(res.out.toUtf8());
            m_toolkit = r.value(QStringLiteral("groups")).toList();
            m_toolkitNote = r.value(QStringLiteral("note")).toString();
        }
        Q_EMIT toolkitChanged();
    }, 30000);
}

void SecurityControl::changeTools(const QString &verb, const QString &name)
{
    if (!m_toolsBusy.isEmpty()) return;
    const bool install = verb == QLatin1String("install");
    m_toolsBusy = name;
    Q_EMIT toolkitChanged();
    if (install) setMessage(tr("Installing from the Debian archive… this can take a few minutes."), false);
    riven::run(this, kPkexec, {kTools, QStringLiteral("--json"), verb, name}, [this, name, install](const riven::CmdResult &res) {
        m_toolsBusy.clear();
        if (authRefused(res, true)) setMessage(tr("Cancelled: the administrator password was not given."), true);
        else if (res.ok()) setMessage(install ? tr("Installed: %1").arg(name) : tr("Removed: %1").arg(name), false);
        else setMessage(install ? tr("Installing %1 failed (no internet?).").arg(name) : tr("Removing %1 did not finish.").arg(name), true);
        refreshToolkit();
    }, 3600000);
}

void SecurityControl::installTools(const QString &name) { changeTools(QStringLiteral("install"), name); }
void SecurityControl::removeTools(const QString &name) { changeTools(QStringLiteral("remove"), name); }

void SecurityControl::launchTool(const QString &cli, const QString &gui)
{
    static const QRegularExpression safe(QStringLiteral("^[A-Za-z0-9._+-]+$"));
    if (!gui.isEmpty() && safe.match(gui).hasMatch()) { QProcess::startDetached(gui, {}); return; }
    if (cli.isEmpty() || !safe.match(cli).hasMatch()) return;
    const QString script = QStringLiteral(
        "printf '\\033[1;35m%1\\033[0m: authorised testing only. Showing --help; man %1 for the manual.\\n\\n'; "
        "%1 --help 2>&1 | head -n 60; echo; exec bash").arg(cli);
    QProcess::startDetached(QStringLiteral("konsole"), {QStringLiteral("-e"), QStringLiteral("bash"), QStringLiteral("-c"), script});
}

void SecurityControl::setMinerWatch(bool on) { setTimer(QStringLiteral("riven-minerwatch.timer"), on, &m_minerWatch); }
void SecurityControl::setWeeklyScan(bool on) { setTimer(QStringLiteral("riven-weekly-scan.timer"), on, &m_weekly); }
