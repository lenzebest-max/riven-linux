#include "notifications.h"
#include "iconprovider.h"
#include "settings.h"

#include <QDBusArgument>
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QImage>
#include <QRegularExpression>
#include <QUrl>
#include <algorithm>

// ----------------------------------------------------------------- list model
QVariant NotificationList::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_items.size())
        return {};
    const Notification &n = m_items.at(index.row());
    switch (role) {
    case IdRole: return n.id;
    case AppRole: return n.appName;
    case IconRole: return n.appIcon;
    case SummaryRole: return n.summary;
    case BodyRole: return n.body;
    case ActionsRole: {
        QVariantList a;
        for (int i = 0; i + 1 < n.actions.size(); i += 2)
            if (n.actions[i] != QLatin1String("default"))
                a << QVariantMap{{QStringLiteral("key"), n.actions[i]}, {QStringLiteral("label"), n.actions[i + 1]}};
        return a;
    }
    case UrgencyRole: return n.urgency;
    case TimeRole: return n.time;
    case ImageRole: return n.image;
    }
    return {};
}

QHash<int, QByteArray> NotificationList::roleNames() const
{
    return {{IdRole, "notificationId"}, {AppRole, "appName"}, {IconRole, "appIcon"}, {SummaryRole, "summary"},
            {BodyRole, "body"}, {ActionsRole, "actions"}, {UrgencyRole, "urgency"}, {TimeRole, "time"}, {ImageRole, "image"}};
}

void NotificationList::prepend(const Notification &n)
{
    beginInsertRows({}, 0, 0);
    m_items.prepend(n);
    endInsertRows();
    Q_EMIT countChanged();
}

bool NotificationList::replace(const Notification &n)
{
    for (int i = 0; i < m_items.size(); ++i) {
        if (m_items[i].id == n.id) {
            m_items[i] = n;
            Q_EMIT dataChanged(index(i), index(i));
            return true;
        }
    }
    return false;
}

bool NotificationList::remove(uint id)
{
    for (int i = 0; i < m_items.size(); ++i) {
        if (m_items[i].id == id) {
            beginRemoveRows({}, i, i);
            m_items.removeAt(i);
            endRemoveRows();
            Q_EMIT countChanged();
            return true;
        }
    }
    return false;
}

void NotificationList::clear()
{
    beginResetModel();
    m_items.clear();
    endResetModel();
    Q_EMIT countChanged();
}

bool NotificationList::contains(uint id) const
{
    return std::any_of(m_items.begin(), m_items.end(), [id](const Notification &n) { return n.id == id; });
}

// --------------------------------------------------------------------- server
NotificationServer::NotificationServer(RivenSettings *settings, QObject *parent)
    : QObject(parent), m_settings(settings), m_popups(this), m_history(this)
{
    QDBusConnection bus = QDBusConnection::sessionBus();
    if (bus.registerObject(QStringLiteral("/org/freedesktop/Notifications"), this,
                           QDBusConnection::ExportScriptableContents | QDBusConnection::ExportAllSlots | QDBusConnection::ExportAllSignals)) {
        m_registered = bus.interface()->registerService(QStringLiteral("org.freedesktop.Notifications"),
                                                        QDBusConnectionInterface::ReplaceExistingService,
                                                        QDBusConnectionInterface::AllowReplacement).value()
                       == QDBusConnectionInterface::ServiceRegistered;
    }
    if (!m_registered)
        qWarning("riven-shell: could not own org.freedesktop.Notifications (another notification daemon is running?)");
}

QStringList NotificationServer::GetCapabilities()
{
    // No "body-images": images inside the text are removed (see sanitizeBody). No
    // "x-kde-display-appname": not implemented, so not advertised.
    return {QStringLiteral("body"), QStringLiteral("body-markup"), QStringLiteral("body-hyperlinks"), QStringLiteral("actions"),
            QStringLiteral("icon-static"), QStringLiteral("persistence")};
}

// Privacy: a notification's text is shown with Qt's rich-text renderer, which would fetch
// <img src="https://..."> from the network the moment the notification appears, telling a
// remote server that (and when) it was read. Images inside the text are removed; the
// notification's own icon and image hints are local files or pixel data.
static QString sanitizeBody(const QString &body)
{
    static const QRegularExpression img(QStringLiteral("<\\s*img\\b[^>]*>"), QRegularExpression::CaseInsensitiveOption);
    QString b = body;
    b.remove(img);
    return b;
}

// History is kept in memory for the session; past this many entries the oldest go.
static constexpr int kHistoryLimit = 200;

QString NotificationServer::GetServerInformation(QString &vendor, QString &version, QString &spec_version)
{
    vendor = QStringLiteral("RIVEN");
    version = QStringLiteral(RIVEN_SHELL_VERSION);
    spec_version = QStringLiteral("1.2");
    return QStringLiteral("RIVEN Shell");
}

static QString imageKey(uint id) { return QStringLiteral("notif-%1").arg(id); }

static QString imageFromHint(const QVariant &v, uint id)
{
    // image-data: (iiibiiay) width, height, rowstride, has_alpha, bits_per_sample, channels, data
    // Untrusted input from any program on the bus: every size is checked before QImage reads the bytes.
    if (!v.canConvert<QDBusArgument>())
        return {};
    const QDBusArgument arg = v.value<QDBusArgument>();
    if (arg.currentSignature() != QLatin1String("(iiibiiay)"))
        return {};
    int w = 0, h = 0, stride = 0, bps = 0, ch = 0;
    bool alpha = false;
    QByteArray data;
    arg.beginStructure();
    arg >> w >> h >> stride >> alpha >> bps >> ch >> data;
    arg.endStructure();
    if (w <= 0 || h <= 0 || w > 4096 || h > 4096 || bps != 8 || (ch != 3 && ch != 4))
        return {};
    const qint64 row = qint64(w) * ch;
    if (qint64(stride) < row || qint64(data.size()) < qint64(stride) * (h - 1) + row)
        return {};
    const QImage::Format format = ch == 4 ? (alpha ? QImage::Format_RGBA8888 : QImage::Format_RGBX8888) : QImage::Format_RGB888;
    QImage img(reinterpret_cast<const uchar *>(data.constData()), w, h, stride, format);
    const QString key = imageKey(id);
    IconProvider::setWindowIcon(key, QIcon(QPixmap::fromImage(img.copy())));
    return QStringLiteral("window/") + key;
}

uint NotificationServer::Notify(const QString &app_name, uint replaces_id, const QString &app_icon, const QString &summary,
                                const QString &body, const QStringList &actions, const QVariantMap &hints, int expire_timeout)
{
    Notification n;
    const bool replacing = replaces_id && (m_history.contains(replaces_id) || m_popups.contains(replaces_id));
    n.id = replacing ? replaces_id : m_nextId++;
    n.appName = app_name;
    n.appIcon = app_icon;
    n.summary = summary;
    n.body = sanitizeBody(body);
    n.actions = actions;
    n.urgency = hints.value(QStringLiteral("urgency"), 1).toInt();
    n.transient = hints.value(QStringLiteral("transient")).toBool();
    n.resident = hints.value(QStringLiteral("resident")).toBool();
    n.desktopEntry = hints.value(QStringLiteral("desktop-entry")).toString();
    n.category = hints.value(QStringLiteral("category")).toString();
    n.time = QDateTime::currentDateTime();
    for (const char *k : {"image-data", "image_data", "icon_data"})
        if (n.image.isEmpty() && hints.contains(QLatin1String(k)))
            n.image = imageFromHint(hints.value(QLatin1String(k)), n.id);
    if (n.image.isEmpty()) {
        if (replacing)   // the update has no pixel data: drop the image of the version it replaces
            IconProvider::removeWindowIcon(imageKey(n.id));
        QString path = hints.value(QStringLiteral("image-path"), hints.value(QStringLiteral("image_path"))).toString();
        if (path.startsWith(QLatin1String("file://"))) path = QUrl(path).toLocalFile();
        n.image = path;
    }
    if (n.appIcon.startsWith(QLatin1String("file://")))
        n.appIcon = QUrl(n.appIcon).toLocalFile();
    // A wrapped app (Spectacle, KDE Connect, ...) shows under its RIVEN name and icon. A specific icon
    // the app chose for this one message (a phone, a contact) is kept; only the app's own icon is swapped.
    if (m_resolve) {
        // The desktop-entry hint names the app exactly; the app name is only a guess for apps without it.
        const QVariantMap w = !n.desktopEntry.isEmpty() ? m_resolve(n.desktopEntry) : m_resolve(n.appName);
        if (!w.isEmpty()) {
            const QString id = w.value(QStringLiteral("id")).toString();
            n.appName = w.value(QStringLiteral("name")).toString();
            if (n.appIcon.isEmpty() || n.appIcon == n.desktopEntry || m_resolve(n.appIcon).value(QStringLiteral("id")).toString() == id)
                n.appIcon = w.value(QStringLiteral("icon")).toString();
        }
    }
    if (n.appIcon.isEmpty())
        n.appIcon = n.desktopEntry;

    if (!n.transient && !m_history.replace(n)) {
        m_history.prepend(n);
        m_unread.insert(n.id);
        Q_EMIT unreadChanged();
        while (m_history.count() > kHistoryLimit) {
            const uint oldest = m_history.items().constLast().id;
            if (!m_popups.contains(oldest))
                IconProvider::removeWindowIcon(imageKey(oldest));
            m_history.remove(oldest);
            forgetUnread(oldest);
        }
    }

    const bool dnd = m_settings && m_settings->value(QStringLiteral("dnd")).toBool();
    if (!dnd || n.urgency == 2) {
        if (!m_popups.replace(n))
            m_popups.prepend(n);
        // Spec: -1 = server default, 0 = never. Critical notifications stay until dismissed.
        int timeout = expire_timeout < 0 ? (body.size() > 120 ? 8000 : 5500) : expire_timeout;
        if (n.urgency == 2) timeout = 0;
        stopPopupTimer(n.id);
        if (timeout > 0) {
            auto *t = new QTimer(this);
            t->setSingleShot(true);
            t->setInterval(timeout);
            const uint id = n.id;
            connect(t, &QTimer::timeout, this, [this, id] { popupGone(id, 1); });
            m_timers.insert(n.id, t);
            if (m_hovered.contains(id))
                m_remaining.insert(id, timeout);
            else
                t->start();
        }
        // An update of a notification on screen (progress, a new message count) plays no sound again.
        if (!replacing && !hints.value(QStringLiteral("suppress-sound")).toBool())
            Q_EMIT notified(n.id, n.urgency);
    } else if (m_popups.contains(n.id)) {
        popupGone(n.id, 1);
    } else if (!m_history.contains(n.id)) {
        IconProvider::removeWindowIcon(imageKey(n.id));   // transient, not shown (do not disturb): nothing keeps it
    }
    return n.id;
}

// A popup left the screen. Without a history entry (transient, or already trimmed) nothing shows it again.
void NotificationServer::popupGone(uint id, uint reason)
{
    const bool had = m_popups.remove(id);
    stopPopupTimer(id);
    m_hovered.remove(id);
    if (!had || m_history.contains(id))
        return;
    IconProvider::removeWindowIcon(imageKey(id));
    Q_EMIT NotificationClosed(id, reason);
}

void NotificationServer::close(uint id, uint reason)
{
    const bool popup = m_popups.remove(id);
    const bool history = m_history.remove(id);
    const bool had = popup || history;
    forgetUnread(id);
    stopPopupTimer(id);
    m_hovered.remove(id);
    IconProvider::removeWindowIcon(imageKey(id));
    if (had)
        Q_EMIT NotificationClosed(id, reason);
}

void NotificationServer::CloseNotification(uint id) { close(id, 3); }
void NotificationServer::dismiss(uint id) { close(id, 2); }

void NotificationServer::dismissPopup(uint id) { popupGone(id, 2); }

void NotificationServer::stopPopupTimer(uint id)
{
    m_remaining.remove(id);
    if (auto *timer = m_timers.take(id)) {
        timer->stop();
        timer->deleteLater();
    }
}

void NotificationServer::pausePopup(uint id, bool paused)
{
    if (!m_popups.contains(id) || paused == m_hovered.contains(id))
        return;
    auto *timer = m_timers.value(id);
    if (paused) {
        m_hovered.insert(id);
        if (timer && timer->isActive()) {
            m_remaining.insert(id, timer->remainingTime());
            timer->stop();
        }
    } else {
        m_hovered.remove(id);
        if (timer)
            timer->start(qMax(2500, m_remaining.take(id)));
    }
}

void NotificationServer::invokeAction(uint id, const QString &key)
{
    Q_EMIT ActionInvoked(id, key);
    bool resident = false;
    for (const NotificationList *list : {&m_history, &m_popups})
        for (const Notification &n : list->items())
            if (n.id == id) resident = n.resident;
    if (!resident)
        close(id, 2);
}

void NotificationServer::clearHistory()
{
    const auto items = m_history.items();
    m_history.clear();
    for (const Notification &n : items) {
        if (m_popups.contains(n.id)) continue;
        IconProvider::removeWindowIcon(imageKey(n.id));  // free cached image data
        Q_EMIT NotificationClosed(n.id, 2);
    }
    markRead();
}

void NotificationServer::forgetUnread(uint id)
{
    if (m_unread.remove(id))
        Q_EMIT unreadChanged();
}

void NotificationServer::markRead()
{
    if (m_unread.isEmpty()) return;
    m_unread.clear();
    Q_EMIT unreadChanged();
}

uint NotificationServer::notifyLocal(const QString &summary, const QString &body, const QString &icon)
{
    return Notify(QStringLiteral("RIVEN"), 0, icon, summary, body, {}, {}, -1);
}
