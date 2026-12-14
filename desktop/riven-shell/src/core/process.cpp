#include "process.h"

#include <QDateTime>
#include <QHash>
#include <QMutex>
#include <QProcessEnvironment>
#include <QSet>
#include <QTimer>

namespace riven {

// PATH lookups (a stat per PATH folder) happen before every command; the answer is kept. A program that
// was missing is looked up again after a minute (it may have been installed since).
bool have(const QString &program)
{
    static QMutex lock;
    static QHash<QString, qint64> missingSince;
    static QSet<QString> found;
    QMutexLocker locked(&lock);
    if (found.contains(program))
        return true;
    const qint64 now = QDateTime::currentMSecsSinceEpoch();
    const auto it = missingSince.constFind(program);
    if (it != missingSince.cend() && now - *it < 60000)
        return false;
    if (!QStandardPaths::findExecutable(program).isEmpty()) {
        found.insert(program);
        missingSince.remove(program);
        return true;
    }
    missingSince.insert(program, now);
    return false;
}

// Every command RIVEN runs is parsed by RIVEN (nmcli, pactl, bluetoothctl, snapper, ...).
// Their messages are translated on non-English systems, which broke parsing; C.UTF-8 keeps
// the output in English while names (Wi-Fi networks, devices) stay intact UTF-8.
static QProcessEnvironment parseableEnvironment()
{
    static const QProcessEnvironment env = [] {
        QProcessEnvironment e = QProcessEnvironment::systemEnvironment();
        e.insert(QStringLiteral("LC_ALL"), QStringLiteral("C.UTF-8"));
        e.remove(QStringLiteral("LANGUAGE"));
        return e;
    }();
    return env;
}

void run(QObject *context, const QString &program, const QStringList &args,
         std::function<void(const CmdResult &)> done, int timeoutMs)
{
    if (!have(program)) {
        if (done)
            QTimer::singleShot(0, context, [done, program] { done({127, {}, program + QStringLiteral(": not installed")}); });
        return;
    }
    auto *p = new QProcess(context);
    p->setProcessEnvironment(parseableEnvironment());
    QObject::connect(p, &QProcess::finished, context, [p, done](int code, QProcess::ExitStatus st) {
        CmdResult r{st == QProcess::NormalExit ? code : -1,
                    QString::fromUtf8(p->readAllStandardOutput()),
                    QString::fromUtf8(p->readAllStandardError())};
        p->deleteLater();
        if (done) done(r);
    });
    QObject::connect(p, &QProcess::errorOccurred, context, [p, done](QProcess::ProcessError e) {
        if (e != QProcess::FailedToStart) return;
        p->deleteLater();
        if (done) done({127, {}, p->errorString()});
    });
    QTimer::singleShot(timeoutMs, p, [p] { if (p->state() != QProcess::NotRunning) p->kill(); });
    p->start(program, args);
}

CmdResult runSync(const QString &program, const QStringList &args, int timeoutMs)
{
    if (!have(program))
        return {127, {}, program + QStringLiteral(": not installed")};
    QProcess p;
    p.setProcessEnvironment(parseableEnvironment());
    p.start(program, args);
    if (!p.waitForStarted(timeoutMs))
        return {127, {}, program + QStringLiteral(": failed to start: ") + p.errorString()};
    if (!p.waitForFinished(timeoutMs)) {
        if (p.state() == QProcess::NotRunning)   // ended between the two waits
            return {p.exitStatus() == QProcess::NormalExit ? p.exitCode() : -1,
                    QString::fromUtf8(p.readAllStandardOutput()), QString::fromUtf8(p.readAllStandardError())};
        p.kill();
        p.waitForFinished(500);
        return {-1, {}, QStringLiteral("timeout")};
    }
    return {p.exitStatus() == QProcess::NormalExit ? p.exitCode() : -1,
            QString::fromUtf8(p.readAllStandardOutput()), QString::fromUtf8(p.readAllStandardError())};
}

} // namespace riven
