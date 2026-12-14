#include "games.h"
#include "security.h"   // SecurityControl::parseEventLine (shared JSON-lines parser)
#include "process.h"
#include "stream.h"

#include <QClipboard>
#include <QGuiApplication>
#include <QProcess>
#include <memory>

namespace {
const QString kGames = QStringLiteral("/usr/lib/riven/riven-games");

QVariantMap lastEvent(const QByteArray &out)
{
    const auto lines = out.split('\n');
    for (auto it = lines.crbegin(); it != lines.crend(); ++it) {
        const QVariantMap m = SecurityControl::parseEventLine(*it);
        if (!m.isEmpty()) return m;
    }
    return {};
}
}  // namespace

GamesControl::GamesControl(QObject *parent) : QObject(parent) {}

void GamesControl::refresh()
{
    for (const QString &what : {QStringLiteral("library"), QStringLiteral("status"), QStringLiteral("proton")}) {
        riven::run(this, kGames, {QStringLiteral("--json"), what}, [this, what](const riven::CmdResult &res) {
            const QVariantMap r = lastEvent(res.out.toUtf8());
            if (what == QLatin1String("library")) {
                if (res.ok() || !r.isEmpty()) m_games = r.value(QStringLiteral("games")).toList();
                m_loaded = true;
            } else if (what == QLatin1String("status")) {
                if (!r.isEmpty()) m_status = r;
            } else if (!r.isEmpty()) {
                m_proton = r.value(QStringLiteral("tools")).toList();
            }
            Q_EMIT changed();
        }, 60000);
    }
}

void GamesControl::refreshStatus()
{
    riven::run(this, kGames, {QStringLiteral("--json"), QStringLiteral("status")}, [this](const riven::CmdResult &res) {
        const QVariantMap r = lastEvent(res.out.toUtf8());
        if (!r.isEmpty()) { m_status = r; Q_EMIT changed(); }
    }, 30000);
}

// Through the engine: it turns game mode on by itself first when "auto" is on.
void GamesControl::launch(const QString &source, const QString &id)
{
    run({QStringLiteral("launch"), source, id}, QStringLiteral("launch"), false);
}

void GamesControl::run(const QStringList &args, const QString &busyLabel, bool admin)
{
    if (!m_busy.isEmpty()) return;
    m_busy = busyLabel; m_progress = 0;
    setMessage(QString(), false);
    auto last = std::make_shared<QVariantMap>();
    const auto onLine = [this, last](const QByteArray &line) {
        const QVariantMap ev = SecurityControl::parseEventLine(line);
        if (ev.isEmpty()) return;
        if (ev.value(QStringLiteral("type")) == QLatin1String("progress")) {
            const double t = ev.value(QStringLiteral("total")).toDouble();
            m_progress = t > 0 ? ev.value(QStringLiteral("done")).toDouble() / t : 0;
            Q_EMIT changed();
            return;
        }
        *last = ev;
        setMessage(ev.value(QStringLiteral("message")).toString(), ev.value(QStringLiteral("type")) == QLatin1String("error"));
    };
    const auto done = [this, last, args, admin](int code) {
        m_busy.clear();
        const QString msg = last->value(QStringLiteral("message")).toString();
        if (code == riven::kFailedToStart) setMessage(tr("The Gaming Center helper could not start (is riven-games installed?)."), true);
        else if (admin && (code == 126 || code == 127)) setMessage(tr("Cancelled: the administrator password was not given."), true);
        else if (code != 0) setMessage(!msg.isEmpty() ? msg : code == riven::kCrashed ? tr("It stopped unexpectedly.") : tr("It did not finish (exit code %1).").arg(code), true);
        else setMessage(msg, last->value(QStringLiteral("type")) == QLatin1String("error"));
        if (args.value(0) == QLatin1String("launch") || args.value(0) == QLatin1String("open")) refreshStatus();
        else refresh();
    };
    const QStringList full = QStringList{QStringLiteral("--json")} + args;
    if (admin) riven::stream(this, QStringLiteral("pkexec"), QStringList{kGames} + full, onLine, done);
    else riven::stream(this, kGames, full, onLine, done);
    Q_EMIT changed();
}

void GamesControl::setGameMode(bool on)
{
    run({QStringLiteral("gamemode"), on ? QStringLiteral("on") : QStringLiteral("off")}, tr("Game mode"), false);
    if (on)   // the screen edges pulse violet once (fun add-on C8)
        QProcess::startDetached(QStringLiteral("busctl"), {QStringLiteral("--user"), QStringLiteral("call"), QStringLiteral("org.riven.Shell"),
                                QStringLiteral("/Shell"), QStringLiteral("org.riven.Shell"), QStringLiteral("playEffect"), QStringLiteral("s"), QStringLiteral("gamemode")});
}

void GamesControl::setAutoGameMode(bool on)
{
    run({QStringLiteral("autogamemode"), on ? QStringLiteral("on") : QStringLiteral("off")}, QStringLiteral("autogamemode"), false);
}

void GamesControl::setOverlay(bool on)
{
    run({QStringLiteral("overlay"), on ? QStringLiteral("on") : QStringLiteral("off")}, QStringLiteral("overlay"), false);
}

void GamesControl::installComponent(const QString &name, bool acceptSteamLicense)
{
    QStringList args{QStringLiteral("install"), name};
    if (acceptSteamLicense) args << QStringLiteral("--accept-steam-license");
    run(args, name, true);
}

void GamesControl::getApp(const QString &name) { run({QStringLiteral("get"), name}, name, false); }

void GamesControl::openLauncher(const QString &name) { run({QStringLiteral("open"), name}, QStringLiteral("open"), false); }

void GamesControl::installProtonGE() { run({QStringLiteral("proton-ge")}, QStringLiteral("GE-Proton"), false); }

void GamesControl::setProtonForAll() { run({QStringLiteral("proton-default")}, QStringLiteral("proton-default"), false); }

void GamesControl::openSteamStore() { run({QStringLiteral("open"), QStringLiteral("steam")}, QStringLiteral("open"), false); }

void GamesControl::copyText(const QString &text)
{
    if (auto *cb = QGuiApplication::clipboard()) cb->setText(text);
    setMessage(tr("Copied."), false);
}
