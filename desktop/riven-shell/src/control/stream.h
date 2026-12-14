#pragma once
// A long-running helper (riven-scan, riven-games, riven-system, ...) whose stdout is one JSON
// object per line. onLine gets every complete line, also the last one when the program ends
// without a newline; done is called exactly once with the exit code, kCrashed when it crashed or
// was killed (also after timeoutMs, 0 = no limit) and kFailedToStart when it could not run at all.
#include <QProcess>
#include <QTimer>
#include <functional>
#include <memory>

namespace riven {

constexpr int kCrashed = -1;
constexpr int kFailedToStart = -2;

inline QProcess *stream(QObject *context, const QString &program, const QStringList &args,
                        std::function<void(const QByteArray &)> onLine, std::function<void(int)> done,
                        int timeoutMs = 0)
{
    auto *p = new QProcess(context);
    auto finished = std::make_shared<bool>(false);
    auto finish = [p, done, finished](int code) {
        if (*finished) return;
        *finished = true;
        p->deleteLater();
        if (done) done(code);
    };
    auto drain = [p, onLine](bool all) {
        while (p->canReadLine()) {
            const QByteArray l = p->readLine();
            if (onLine) onLine(l);
        }
        if (all) {
            const QByteArray rest = p->readAllStandardOutput();
            if (!rest.trimmed().isEmpty() && onLine) onLine(rest);
        }
    };
    QObject::connect(p, &QProcess::readyReadStandardOutput, context, [drain] { drain(false); });
    QObject::connect(p, &QProcess::finished, context, [drain, finish](int code, QProcess::ExitStatus st) {
        drain(true);
        finish(st == QProcess::NormalExit ? code : kCrashed);
    });
    QObject::connect(p, &QProcess::errorOccurred, context, [finish](QProcess::ProcessError e) {
        if (e == QProcess::FailedToStart) finish(kFailedToStart);
    });
    if (timeoutMs > 0)
        QTimer::singleShot(timeoutMs, p, [p] { if (p->state() != QProcess::NotRunning) p->kill(); });
    p->start(program, args);
    return p;
}

} // namespace riven
