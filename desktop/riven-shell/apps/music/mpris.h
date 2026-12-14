#pragma once
// Minimal MPRIS (org.mpris.MediaPlayer2.riven_music) so the dock's now-playing pill, media keys and
// the lock screen can see and control RIVEN Music. QML sets the state; the bus calls come back as signals.
#include <QDBusAbstractAdaptor>
#include <QObject>
#include <QVariantMap>

class MprisBridge : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool playing READ playing WRITE setPlaying NOTIFY stateChanged)
public:
    explicit MprisBridge(QObject *parent = nullptr);
    bool playing() const { return m_playing; }
    void setPlaying(bool p);
    Q_INVOKABLE void setTrack(const QString &title, const QString &artist, const QString &album, const QString &coverUrl, qint64 lengthMs);
    QVariantMap metadata() const { return m_meta; }

Q_SIGNALS:
    void stateChanged();
    void playPauseRequested();
    void nextRequested();
    void previousRequested();
    void raiseRequested();

private:
    void notify(const QVariantMap &changed);
    bool m_playing = false;
    QVariantMap m_meta;
};

class MprisRoot : public QDBusAbstractAdaptor {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.mpris.MediaPlayer2")
    Q_PROPERTY(QString Identity READ identity)
    Q_PROPERTY(QString DesktopEntry READ desktopEntry)
    Q_PROPERTY(bool CanQuit READ no)
    Q_PROPERTY(bool CanRaise READ yes)
    Q_PROPERTY(bool HasTrackList READ no)
public:
    explicit MprisRoot(MprisBridge *b) : QDBusAbstractAdaptor(b), m_b(b) {}
    QString identity() const { return QStringLiteral("Music"); }
    QString desktopEntry() const { return QStringLiteral("org.riven.music"); }
    bool yes() const { return true; }
    bool no() const { return false; }
public Q_SLOTS:
    void Raise() { Q_EMIT m_b->raiseRequested(); }
    void Quit() {}
private:
    MprisBridge *m_b;
};

class MprisPlayer : public QDBusAbstractAdaptor {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.mpris.MediaPlayer2.Player")
    Q_PROPERTY(QString PlaybackStatus READ status)
    Q_PROPERTY(QVariantMap Metadata READ metadata)
    Q_PROPERTY(bool CanPlay READ yes)
    Q_PROPERTY(bool CanPause READ yes)
    Q_PROPERTY(bool CanGoNext READ yes)
    Q_PROPERTY(bool CanGoPrevious READ yes)
    Q_PROPERTY(bool CanControl READ yes)
    Q_PROPERTY(bool CanSeek READ no)
public:
    explicit MprisPlayer(MprisBridge *b) : QDBusAbstractAdaptor(b), m_b(b) {}
    QString status() const { return m_b->playing() ? QStringLiteral("Playing") : QStringLiteral("Paused"); }
    QVariantMap metadata() const { return m_b->metadata(); }
    bool yes() const { return true; }
    bool no() const { return false; }
public Q_SLOTS:
    void PlayPause() { Q_EMIT m_b->playPauseRequested(); }
    void Play() { if (!m_b->playing()) Q_EMIT m_b->playPauseRequested(); }
    void Pause() { if (m_b->playing()) Q_EMIT m_b->playPauseRequested(); }
    void Stop() { if (m_b->playing()) Q_EMIT m_b->playPauseRequested(); }
    void Next() { Q_EMIT m_b->nextRequested(); }
    void Previous() { Q_EMIT m_b->previousRequested(); }
private:
    MprisBridge *m_b;
};
