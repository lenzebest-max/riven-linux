#pragma once
// Small async helpers around system CLIs (nmcli, wpctl, pactl, bluetoothctl,
// powerprofilesctl, kscreen-doctor). The CLIs are the stable, documented
// interfaces of those services; they also enforce polkit like any other client.
#include <QObject>
#include <QProcess>
#include <QStandardPaths>
#include <functional>

namespace riven {

struct CmdResult {
    int exitCode = -1;
    QString out;
    QString err;
    bool ok() const { return exitCode == 0; }
};

// Runs program asynchronously; calls done on the context's thread when finished.
// A missing program reports exitCode 127 without spawning anything.
void run(QObject *context, const QString &program, const QStringList &args,
         std::function<void(const CmdResult &)> done = {}, int timeoutMs = 15000);

// Synchronous variant for one-shot reads at startup (bounded by timeoutMs).
CmdResult runSync(const QString &program, const QStringList &args, int timeoutMs = 3000);

// Is the program on PATH? (cached; see process.cpp)
bool have(const QString &program);

} // namespace riven
