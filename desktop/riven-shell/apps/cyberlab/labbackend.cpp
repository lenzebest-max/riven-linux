#include "labbackend.h"
#include <QClipboard>
#include <QDir>
#include <QFileInfo>
#include <QGuiApplication>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>

namespace {
const QString kTools = QStringLiteral("/usr/lib/riven/riven-tools");
const QRegularExpression kSafeName(QStringLiteral("^[A-Za-z0-9._+-]+$"));
const QRegularExpression kMissionId(QStringLiteral("^[A-Za-z0-9_-]{1,64}$"));
}

LabBackend::LabBackend(QObject *parent)
    : QObject(parent)
    , m_lab(qEnvironmentVariable("RIVEN_LAB", QStringLiteral("/usr/lib/riven/riven-lab")))
{
    refresh();
    refreshToolkit();
}

QVariantMap LabBackend::lastJson(const QByteArray &out)
{
    const QList<QByteArray> lines = out.split('\n');
    for (auto it = lines.crbegin(); it != lines.crend(); ++it) {
        const QByteArray l = it->trimmed();
        if (!l.startsWith('{')) continue;
        const QJsonDocument d = QJsonDocument::fromJson(l);
        if (d.isObject()) return d.object().toVariantMap();
    }
    return {};
}

void LabBackend::run(const QString &program, const QStringList &args, Done done)
{
    auto *p = new QProcess(this);
    p->setProcessChannelMode(QProcess::SeparateChannels);
    connect(p, &QProcess::finished, this, [p, done](int code, QProcess::ExitStatus st) {
        p->deleteLater();
        done(code, st, p->readAllStandardOutput());
    });
    connect(p, &QProcess::errorOccurred, this, [p, done](QProcess::ProcessError e) {
        if (e != QProcess::FailedToStart) return;          // other errors still end in finished()
        p->deleteLater();
        done(-1, QProcess::CrashExit, QByteArray());
    });
    p->start(program, args);
}

void LabBackend::setBusy(const QString &id)
{
    if (m_busyMission == id) return;
    m_busyMission = id;
    Q_EMIT busyChanged();
}

void LabBackend::setMessage(const QString &m, bool error)
{
    m_message = m;
    m_error = error;
    Q_EMIT messageChanged();
}

void LabBackend::refresh()
{
    lab({QStringLiteral("list"), QStringLiteral("--json")}, [this](int code, QProcess::ExitStatus, const QByteArray &out) {
        const QVariantMap r = lastJson(out);
        m_loaded = true;
        m_engineMissing = code == -1 || (r.isEmpty() && !QFileInfo::exists(m_lab));
        if (!r.isEmpty()) {
            m_accepted = r.value(QStringLiteral("accepted")).toBool();
            m_missions = r.value(QStringLiteral("missions")).toList();
            m_categories = r.value(QStringLiteral("categories")).toList();
            m_doneCount = r.value(QStringLiteral("doneCount")).toInt();
            m_total = r.value(QStringLiteral("total"), m_missions.size()).toInt();
        } else if (!m_engineMissing) {
            setMessage(tr("The Cyber Lab engine did not answer (exit code %1).").arg(code), true);
        }
        Q_EMIT changed();
    });
}

void LabBackend::accept()
{
    setBusy(QStringLiteral("accept"));
    lab({QStringLiteral("accept")}, [this](int code, QProcess::ExitStatus, const QByteArray &) {
        setBusy(QString());
        if (code == 0) { m_accepted = true; Q_EMIT changed(); }
        else setMessage(tr("Could not save that you accepted the notice (exit code %1).").arg(code), true);
        refresh();
    });
}

void LabBackend::start(const QString &id)
{
    if (!m_accepted || busy() || !kMissionId.match(id).hasMatch()) return;
    setBusy(id);
    setMessage(tr("Starting the practice target…"), false);
    lab({QStringLiteral("start"), id, QStringLiteral("--json")}, [this, id](int code, QProcess::ExitStatus, const QByteArray &out) {
        setBusy(QString());
        const QVariantMap r = lastJson(out);
        if (r.value(QStringLiteral("type")).toString() == QLatin1String("started")) {
            QStringList where;
            for (const QVariant &t : r.value(QStringLiteral("targets")).toList()) {
                const QVariantMap m = t.toMap();
                where << m.value(QStringLiteral("host")).toString() + QLatin1Char(':') + m.value(QStringLiteral("port")).toString();
            }
            setMessage(where.isEmpty() ? tr("Mission ready. Your files are in %1").arg(r.value(QStringLiteral("workdir")).toString())
                                       : tr("Target running on %1 (only reachable from this computer; it stops by itself after 2 hours).").arg(where.join(QStringLiteral(", "))), false);
            Q_EMIT started(id);
        } else {
            setMessage(r.value(QStringLiteral("message"), tr("Could not start the target (exit code %1).").arg(code)).toString(), true);
        }
        refresh();
    });
}

void LabBackend::stop(const QString &id)
{
    if (busy() || (!id.isEmpty() && !kMissionId.match(id).hasMatch())) return;
    setBusy(id.isEmpty() ? QStringLiteral("all") : id);
    QStringList args{QStringLiteral("stop")};
    if (!id.isEmpty()) args << id;
    lab(args, [this](int code, QProcess::ExitStatus, const QByteArray &) {
        setBusy(QString());
        setMessage(code == 0 ? tr("Target stopped.") : tr("Stopping the target did not finish (exit code %1).").arg(code), code != 0);
        refresh();
    });
}

void LabBackend::check(const QString &id, const QString &answer)
{
    const QString a = answer.trimmed();
    if (busy() || a.isEmpty() || !kMissionId.match(id).hasMatch()) return;
    setBusy(id);
    lab({QStringLiteral("check"), id, a, QStringLiteral("--json")}, [this, id](int code, QProcess::ExitStatus, const QByteArray &out) {
        setBusy(QString());
        const QVariantMap r = lastJson(out);
        const bool ok = r.value(QStringLiteral("ok")).toBool();
        const QString msg = r.value(QStringLiteral("message"), ok ? tr("Correct!") : (r.isEmpty() ? tr("The check did not run (exit code %1).").arg(code) : tr("Not quite. Try again.")))
                                .toString();
        Q_EMIT checked(id, ok, msg);
        if (ok) refresh();
    });
}

void LabBackend::reset(const QString &id)
{
    if (busy() || !kMissionId.match(id).hasMatch()) return;
    setBusy(id);
    lab({QStringLiteral("reset"), id}, [this](int code, QProcess::ExitStatus, const QByteArray &) {
        setBusy(QString());
        setMessage(code == 0 ? tr("Mission reset. Start again whenever you like.") : tr("Reset did not finish (exit code %1).").arg(code), code != 0);
        refresh();
    });
}

// ---- Security Toolkit (same helper and allowlist as Control Center > Security toolkit) ----------
void LabBackend::refreshToolkit()
{
    run(kTools, {QStringLiteral("--json"), QStringLiteral("list")}, [this](int, QProcess::ExitStatus, const QByteArray &out) {
        const QVariantMap r = lastJson(out);
        m_toolkit = r.value(QStringLiteral("groups")).toList();
        m_toolkitNote = r.value(QStringLiteral("note")).toString();
        Q_EMIT toolkitChanged();
    });
}

void LabBackend::installTool(const QString &pkg)
{
    if (!m_toolsBusy.isEmpty() || !kSafeName.match(pkg).hasMatch()) return;
    m_toolsBusy = pkg;
    Q_EMIT toolkitChanged();
    setMessage(tr("Installing %1 from the Debian archive… this can take a few minutes.").arg(pkg), false);
    run(QStringLiteral("pkexec"), {kTools, QStringLiteral("--json"), QStringLiteral("install"), pkg},
        [this, pkg](int code, QProcess::ExitStatus, const QByteArray &) {
            m_toolsBusy.clear();
            if (code == 126 || code == 127) setMessage(tr("Cancelled: the administrator password was not given."), true);
            else setMessage(code == 0 ? tr("Installed: %1").arg(pkg) : tr("Installing %1 failed (no internet?).").arg(pkg), code != 0);
            refreshToolkit();
        });
}

void LabBackend::launchTool(const QString &cli, const QString &gui)
{
    if (!gui.isEmpty() && kSafeName.match(gui).hasMatch()) { QProcess::startDetached(gui, {}); return; }
    if (cli.isEmpty() || !kSafeName.match(cli).hasMatch()) return;
    const QString script = QStringLiteral(
        "printf '\\033[1;35m%1\\033[0m: authorised testing only. Showing --help; man %1 for the manual.\\n\\n'; "
        "%1 --help 2>&1 | head -n 60; echo; exec bash").arg(cli);
    QProcess::startDetached(QStringLiteral("konsole"), {QStringLiteral("-e"), QStringLiteral("bash"), QStringLiteral("-c"), script});
}

void LabBackend::openTerminal(const QString &workdir)
{
    const QString dir = workdir.isEmpty() || !QFileInfo(workdir).isDir() ? QDir::homePath() : workdir;
    QProcess::startDetached(QStringLiteral("konsole"), {QStringLiteral("--workdir"), dir});
}

void LabBackend::copy(const QString &text)
{
    if (QClipboard *c = QGuiApplication::clipboard()) c->setText(text);
}
