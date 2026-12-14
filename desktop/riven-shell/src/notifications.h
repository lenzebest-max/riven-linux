#pragma once
// RIVEN notification server: implements org.freedesktop.Notifications 1.2
// (https://specifications.freedesktop.org/notification-spec/) on the session bus.
// Popups and the history in Notification Center are two models over the same items.
#include <QAbstractListModel>
#include <QDateTime>
#include <QDBusContext>
#include <QTimer>
#include <QSet>
#include <QVariantMap>
#include <functional>

class RivenSettings;

struct Notification {
    uint id = 0;
    QString appName, appIcon, summary, body, desktopEntry, category, image;
    QStringList actions;      // key, label, key, label, ...
    int urgency = 1;          // 0 low, 1 normal, 2 critical
    bool transient = false, resident = false;
    QDateTime time;
};

class NotificationList : public QAbstractListModel {
    Q_OBJECT
    Q_PROPERTY(int count READ count NOTIFY countChanged)
public:
    enum Roles { IdRole = Qt::UserRole + 1, AppRole, IconRole, SummaryRole, BodyRole, ActionsRole, UrgencyRole, TimeRole, ImageRole };
    using QAbstractListModel::QAbstractListModel;
    int rowCount(const QModelIndex & = {}) const override { return int(m_items.size()); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;
    int count() const { return int(m_items.size()); }
    void prepend(const Notification &n);
    bool replace(const Notification &n);
    bool remove(uint id);
    void clear();
    bool contains(uint id) const;
    const QList<Notification> &items() const { return m_items; }
Q_SIGNALS:
    void countChanged();
private:
    QList<Notification> m_items;
};

class NotificationServer : public QObject, protected QDBusContext {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.freedesktop.Notifications")
    Q_PROPERTY(NotificationList *popups READ popups CONSTANT)
    Q_PROPERTY(NotificationList *history READ history CONSTANT)
    Q_PROPERTY(bool registered READ registered CONSTANT)
    Q_PROPERTY(int unread READ unread NOTIFY unreadChanged)
public:
    explicit NotificationServer(RivenSettings *settings, QObject *parent = nullptr);
    NotificationList *popups() { return &m_popups; }
    NotificationList *history() { return &m_history; }
    bool registered() const { return m_registered; }
    int unread() const { return int(m_unread.size()); }

    // QML-side actions
    Q_INVOKABLE void dismissPopup(uint id);           // popup gone, stays in history
    Q_INVOKABLE void dismiss(uint id);                // removed everywhere (reason 2)
    Q_INVOKABLE void invokeAction(uint id, const QString &key);
    Q_INVOKABLE void clearHistory();
    Q_INVOKABLE void markRead();
    Q_INVOKABLE void pausePopup(uint id, bool paused); // hover keeps a popup on screen
    // Local notifications from the shell itself (e.g. "Screenshot saved").
    Q_INVOKABLE uint notifyLocal(const QString &summary, const QString &body, const QString &icon = QStringLiteral("riven"));
    // RIVEN wrappers: maps an app id / app name to its wrapper ({name, icon, ...}, or {} for other apps),
    // so a notification from Spectacle shows as "Snipping Tool" with the RIVEN icon (AppModel::wrapperFor).
    void setAppResolver(std::function<QVariantMap(const QString &)> fn) { m_resolve = std::move(fn); }

public Q_SLOTS:  // D-Bus API
    QStringList GetCapabilities();
    uint Notify(const QString &app_name, uint replaces_id, const QString &app_icon, const QString &summary,
                const QString &body, const QStringList &actions, const QVariantMap &hints, int expire_timeout);
    void CloseNotification(uint id);
    QString GetServerInformation(QString &vendor, QString &version, QString &spec_version);

Q_SIGNALS:
    void NotificationClosed(uint id, uint reason);
    void ActionInvoked(uint id, const QString &action_key);
    void ActivationToken(uint id, const QString &activation_token);
    void unreadChanged();
    void notified(uint id, int urgency);  // a new popup (not an update, no suppress-sound hint): shell plays the sound

private:
    void close(uint id, uint reason);
    void popupGone(uint id, uint reason);
    RivenSettings *m_settings;
    std::function<QVariantMap(const QString &)> m_resolve;
    NotificationList m_popups, m_history;
    QHash<uint, QTimer *> m_timers;
    uint m_nextId = 1;
    QSet<uint> m_unread;
    QSet<uint> m_hovered;
    QHash<uint, int> m_remaining;
    void forgetUnread(uint id);
    void stopPopupTimer(uint id);
    bool m_registered = false;
};
