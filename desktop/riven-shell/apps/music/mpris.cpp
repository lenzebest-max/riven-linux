#include "mpris.h"

#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusObjectPath>

MprisBridge::MprisBridge(QObject *parent) : QObject(parent)
{
    new MprisRoot(this);
    new MprisPlayer(this);
    auto bus = QDBusConnection::sessionBus();
    bus.registerObject(QStringLiteral("/org/mpris/MediaPlayer2"), this);
    bus.registerService(QStringLiteral("org.mpris.MediaPlayer2.riven_music"));
}

void MprisBridge::setPlaying(bool p)
{
    if (p == m_playing) return;
    m_playing = p;
    Q_EMIT stateChanged();
    notify({{QStringLiteral("PlaybackStatus"), p ? QStringLiteral("Playing") : QStringLiteral("Paused")}});
}

void MprisBridge::setTrack(const QString &title, const QString &artist, const QString &album, const QString &coverUrl, qint64 lengthMs)
{
    m_meta = {{QStringLiteral("mpris:trackid"), QVariant::fromValue(QDBusObjectPath(QStringLiteral("/org/riven/music/track")))},
              {QStringLiteral("xesam:title"), title},
              {QStringLiteral("xesam:artist"), QStringList{artist}},
              {QStringLiteral("xesam:album"), album},
              {QStringLiteral("mpris:length"), lengthMs * 1000}};
    if (!coverUrl.isEmpty()) m_meta[QStringLiteral("mpris:artUrl")] = coverUrl;
    notify({{QStringLiteral("Metadata"), m_meta}});
}

void MprisBridge::notify(const QVariantMap &changed)
{
    QDBusMessage sig = QDBusMessage::createSignal(QStringLiteral("/org/mpris/MediaPlayer2"),
                                                  QStringLiteral("org.freedesktop.DBus.Properties"), QStringLiteral("PropertiesChanged"));
    sig << QStringLiteral("org.mpris.MediaPlayer2.Player") << changed << QStringList();
    QDBusConnection::sessionBus().send(sig);
}
