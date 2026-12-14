#pragma once
// Open windows, from KWin over org_kde_plasma_window_management (KWayland).
// KWin only grants that protocol to clients whose .desktop file lists it in
// X-KDE-Wayland-Interfaces (data/org.riven.shell.desktop).
#include <QAbstractListModel>
#include <QPointer>

#include <KWayland/Client/plasmawindowmanagement.h>
#include <KWayland/Client/registry.h>

class TaskModel : public QAbstractListModel {
    Q_OBJECT
    Q_PROPERTY(int count READ count NOTIFY countChanged)
    Q_PROPERTY(bool available READ available NOTIFY availableChanged)
    Q_PROPERTY(QString activeAppId READ activeAppId NOTIFY activeChanged)
    Q_PROPERTY(QString activeTitle READ activeTitle NOTIFY activeChanged)
    // True while a maximised or fullscreen window is visible: the living
    // wallpaper pauses then, because nobody can see it.
    Q_PROPERTY(bool desktopCovered READ desktopCovered NOTIFY coveredChanged)
    Q_PROPERTY(bool fullscreenActive READ fullscreenActive NOTIFY coveredChanged)
    Q_PROPERTY(bool showingDesktop READ showingDesktop NOTIFY showingDesktopChanged)
public:
    enum Roles { UuidRole = Qt::UserRole + 1, TitleRole, AppIdRole, ActiveRole, MinimizedRole, MaximizedRole,
                 FullscreenRole, AttentionRole, IconRole, DesktopsRole };
    explicit TaskModel(QObject *parent = nullptr);

    int rowCount(const QModelIndex & = {}) const override { return int(m_windows.size()); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;
    int count() const { return int(m_windows.size()); }
    bool available() const { return m_wm != nullptr; }
    QString activeAppId() const;
    QString activeTitle() const;
    bool desktopCovered() const { return m_covered; }
    bool fullscreenActive() const { return m_fullscreen; }
    bool showingDesktop() const;
    // The virtual desktop on screen (Workspaces::currentId): only its windows can cover the desktop.
    void setCurrentDesktop(const QString &id) { if (id != m_currentDesktop) { m_currentDesktop = id; updateCovered(); } }

    // Windows of one app (matched by Wayland app id), as [{uuid,title,active,minimized}].
    Q_INVOKABLE QVariantList windowsFor(const QString &appId) const;
    // Distinct running app ids in first-opened order.
    Q_INVOKABLE QStringList runningAppIds() const;
    Q_INVOKABLE void activate(const QString &uuid);
    Q_INVOKABLE void toggleMinimized(const QString &uuid);
    Q_INVOKABLE void toggleMaximized(const QString &uuid);
    Q_INVOKABLE void close(const QString &uuid);
    // Dock click semantics (Windows-like): not running -> false (caller launches);
    // one window -> activate, or minimise if it is already active; several -> cycle.
    Q_INVOKABLE bool activateApp(const QString &appId);
    Q_INVOKABLE void closeApp(const QString &appId);
    Q_INVOKABLE void setShowingDesktop(bool show);

Q_SIGNALS:
    void countChanged();
    void availableChanged();
    void activeChanged();
    void coveredChanged();
    void showingDesktopChanged();
    void runningChanged();

private:
    void addWindow(KWayland::Client::PlasmaWindow *w);
    void removeWindow(KWayland::Client::PlasmaWindow *w);
    void windowChanged(KWayland::Client::PlasmaWindow *w, int role);
    void updateCovered();
    KWayland::Client::PlasmaWindow *find(const QString &uuid) const;

    KWayland::Client::Registry *m_registry = nullptr;
    QPointer<KWayland::Client::PlasmaWindowManagement> m_wm;
    QList<KWayland::Client::PlasmaWindow *> m_windows;
    bool m_covered = false, m_fullscreen = false;
    QString m_currentDesktop;
};
