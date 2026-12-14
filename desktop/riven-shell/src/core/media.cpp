#include "media.h"

#include <QDBusArgument>
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QDBusInterface>
#include <QDBusMessage>
#include <QDBusPendingCall>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#include <QDBusReply>
#include <QDBusVariant>
#include <QDateTime>

static const QString kPrefix = QStringLiteral("org.mpris.MediaPlayer2.");
static const QString kPath = QStringLiteral("/org/mpris/MediaPlayer2");

static QVariantMap demarshallMeta(const QVariant &v)
{
    if (v.canConvert<QDBusArgument>()) {
        QVariantMap m;
        v.value<QDBusArgument>() >> m;
        return m;
    }
    return v.toMap();
}

MediaControl::MediaControl(QObject *parent) : QObject(parent)
{
    QDBusConnection bus = QDBusConnection::sessionBus();
    bus.connect(QString(), QStringLiteral("/org/freedesktop/DBus"), QStringLiteral("org.freedesktop.DBus"),
                QStringLiteral("NameOwnerChanged"), this, SLOT(onNameOwnerChanged(QString, QString, QString)));
    bus.connect(QString(), kPath, QStringLiteral("org.freedesktop.DBus.Properties"), QStringLiteral("PropertiesChanged"),
                this, SLOT(onPropertiesChanged(QString, QVariantMap, QStringList)));
    rescan();
}

void MediaControl::rescan()
{
    QDBusConnection bus = QDBusConnection::sessionBus();
    if (!bus.isConnected()) return;
    auto *w = new QDBusPendingCallWatcher(bus.interface()->asyncCall(QStringLiteral("ListNames")), this);
    connect(w, &QDBusPendingCallWatcher::finished, this, [this, w] {
        w->deleteLater();
        const QDBusPendingReply<QStringList> r = *w;
        if (r.isError()) return;
        m_players.clear();
        for (const QString &n : r.value())
            if (n.startsWith(kPrefix)) { m_players << n; resolveOwner(n); }
        if (!m_players.contains(m_service))
            select(m_players.value(0));
    });
}

void MediaControl::resolveOwner(const QString &name)
{
    auto *w = new QDBusPendingCallWatcher(QDBusConnection::sessionBus().interface()->asyncCall(QStringLiteral("GetNameOwner"), name), this);
    connect(w, &QDBusPendingCallWatcher::finished, this, [this, w, name] {
        w->deleteLater();
        const QDBusPendingReply<QString> r = *w;
        if (!r.isError() && m_players.contains(name)) m_owners.insert(name, r.value());
    });
}

void MediaControl::select(const QString &service)
{
    m_service = service;
    m_meta.clear();
    m_status.clear();
    m_identity = service.mid(kPrefix.size());
    const int gen = ++m_selectGen;
    Q_EMIT changed();
    if (service.isEmpty()) return;
    QDBusConnection bus = QDBusConnection::sessionBus();
    const QString props = QStringLiteral("org.freedesktop.DBus.Properties");
    QDBusMessage all = QDBusMessage::createMethodCall(service, kPath, props, QStringLiteral("GetAll"));
    all << QStringLiteral("org.mpris.MediaPlayer2.Player");
    auto *w = new QDBusPendingCallWatcher(bus.asyncCall(all, 3000), this);
    connect(w, &QDBusPendingCallWatcher::finished, this, [this, w, gen] {
        w->deleteLater();
        const QDBusPendingReply<QVariantMap> r = *w;
        if (gen != m_selectGen || r.isError()) return;
        m_meta = demarshallMeta(r.value().value(QStringLiteral("Metadata")));
        m_status = r.value().value(QStringLiteral("PlaybackStatus")).toString();
        Q_EMIT changed();
    });
    QDBusMessage id = QDBusMessage::createMethodCall(service, kPath, props, QStringLiteral("Get"));
    id << QStringLiteral("org.mpris.MediaPlayer2") << QStringLiteral("Identity");
    auto *wi = new QDBusPendingCallWatcher(bus.asyncCall(id, 3000), this);
    connect(wi, &QDBusPendingCallWatcher::finished, this, [this, wi, gen] {
        wi->deleteLater();
        if (gen != m_selectGen || wi->isError()) return;
        QVariant v = wi->reply().arguments().value(0);
        if (v.canConvert<QDBusVariant>()) v = qvariant_cast<QDBusVariant>(v).variant();
        if (!v.toString().isEmpty() && v.toString() != m_identity) { m_identity = v.toString(); Q_EMIT changed(); }
    });
}

void MediaControl::onNameOwnerChanged(const QString &name, const QString &, const QString &newOwner)
{
    if (!name.startsWith(kPrefix)) return;
    if (newOwner.isEmpty()) {
        m_players.removeAll(name);
        m_owners.remove(name);
        if (name == m_service) select(m_players.value(0));
    } else {
        m_owners.insert(name, newOwner);
        if (!m_players.contains(name)) { m_players << name; if (m_service.isEmpty()) select(name); }
    }
}

void MediaControl::onPropertiesChanged(const QString &iface, const QVariantMap &changed, const QStringList &)
{
    if (iface != QLatin1String("org.mpris.MediaPlayer2.Player"))
        return;
    const QString sender = message().service();
    // The signal carries the unique name; map it back to a well-known player name (cached, no bus round trip).
    const QString service = m_owners.key(sender);
    if (service.isEmpty()) {
        static qint64 lastRescan = 0;          // a player still being resolved: one rescan, not one per signal
        const qint64 now = QDateTime::currentMSecsSinceEpoch();
        if (now - lastRescan > 2000) { lastRescan = now; rescan(); }
        return;
    }
    // Follow whichever player starts playing.
    if (service != m_service && changed.value(QStringLiteral("PlaybackStatus")).toString() == QLatin1String("Playing")) {
        select(service);
        return;
    }
    if (service != m_service) return;
    if (changed.contains(QStringLiteral("Metadata"))) m_meta = demarshallMeta(changed.value(QStringLiteral("Metadata")));
    if (changed.contains(QStringLiteral("PlaybackStatus"))) m_status = changed.value(QStringLiteral("PlaybackStatus")).toString();
    Q_EMIT this->changed();
}

void MediaControl::call(const QString &method)
{
    if (m_service.isEmpty()) return;
    QDBusConnection::sessionBus().asyncCall(QDBusMessage::createMethodCall(m_service, kPath, QStringLiteral("org.mpris.MediaPlayer2.Player"), method));
}

void MediaControl::playPause() { call(QStringLiteral("PlayPause")); }
void MediaControl::next() { call(QStringLiteral("Next")); }
void MediaControl::previous() { call(QStringLiteral("Previous")); }
