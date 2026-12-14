#pragma once
// Media controls for whatever is playing: MPRIS 2 players on the session bus
// (Firefox, Haruna, mpv, Spotify, ...). Follows the most recently active player.
#include <QDBusContext>
#include <QHash>
#include <QObject>
#include <QStringList>
#include <QVariantMap>

class MediaControl : public QObject, protected QDBusContext {
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(QString title READ title NOTIFY changed)
    Q_PROPERTY(QString artist READ artist NOTIFY changed)
    Q_PROPERTY(QString artUrl READ artUrl NOTIFY changed)
    Q_PROPERTY(QString player READ player NOTIFY changed)
    Q_PROPERTY(bool playing READ playing NOTIFY changed)
public:
    explicit MediaControl(QObject *parent = nullptr);
    bool available() const { return !m_service.isEmpty(); }
    QString title() const { return m_meta.value(QStringLiteral("xesam:title")).toString(); }
    QString artist() const { return m_meta.value(QStringLiteral("xesam:artist")).toStringList().join(QStringLiteral(", ")); }
    QString artUrl() const { return m_meta.value(QStringLiteral("mpris:artUrl")).toString(); }
    QString player() const { return m_identity; }
    bool playing() const { return m_status == QLatin1String("Playing"); }
    Q_INVOKABLE void playPause();
    Q_INVOKABLE void next();
    Q_INVOKABLE void previous();
Q_SIGNALS:
    void changed();
private Q_SLOTS:
    void onPropertiesChanged(const QString &iface, const QVariantMap &changed, const QStringList &invalidated);
    void onNameOwnerChanged(const QString &name, const QString &oldOwner, const QString &newOwner);
private:
    // Every D-Bus call here is asynchronous: a busy or hung player (a browser) must never freeze the shell.
    void rescan();
    void select(const QString &service);
    void resolveOwner(const QString &name);
    void call(const QString &method);
    QStringList m_players;
    QHash<QString, QString> m_owners;   // well-known player name -> its unique bus name (the sender of its signals)
    QString m_service, m_identity, m_status;
    QVariantMap m_meta;
    int m_selectGen = 0;
};
