#include "tasks.h"
#include "iconprovider.h"

#include <KWayland/Client/connection_thread.h>
#include <KWayland/Client/plasmawindowmanagement.h>
#include <KWayland/Client/registry.h>

using namespace KWayland::Client;

TaskModel::TaskModel(QObject *parent) : QAbstractListModel(parent)
{
    ConnectionThread *conn = ConnectionThread::fromApplication(this);
    if (!conn)
        return;  // not on Wayland: the dock still launches apps, without running indicators
    m_registry = new Registry(this);
    m_registry->create(conn);
    connect(m_registry, &Registry::plasmaWindowManagementAnnounced, this, [this](quint32 name, quint32 version) {
        m_wm = m_registry->createPlasmaWindowManagement(name, version, this);
        connect(m_wm, &PlasmaWindowManagement::windowCreated, this, &TaskModel::addWindow);
        connect(m_wm, &PlasmaWindowManagement::showingDesktopChanged, this, &TaskModel::showingDesktopChanged);
        connect(m_wm, &PlasmaWindowManagement::showingDesktopChanged, this, &TaskModel::updateCovered);
        Q_EMIT availableChanged();
    });
    m_registry->setup();
}

void TaskModel::addWindow(PlasmaWindow *w)
{
    const int row = int(m_windows.size());
    beginInsertRows({}, row, row);
    m_windows.append(w);
    endInsertRows();
    const QString uuid = QString::fromLatin1(w->uuid());
    IconProvider::setWindowIcon(uuid, w->icon());

    connect(w, &PlasmaWindow::titleChanged, this, [this, w] { windowChanged(w, TitleRole); if (w->isActive()) Q_EMIT activeChanged(); });
    connect(w, &PlasmaWindow::appIdChanged, this, [this, w] { windowChanged(w, AppIdRole); Q_EMIT runningChanged(); });
    connect(w, &PlasmaWindow::activeChanged, this, [this, w] { windowChanged(w, ActiveRole); Q_EMIT activeChanged(); });
    connect(w, &PlasmaWindow::minimizedChanged, this, [this, w] { windowChanged(w, MinimizedRole); updateCovered(); });
    connect(w, &PlasmaWindow::maximizedChanged, this, [this, w] { windowChanged(w, MaximizedRole); updateCovered(); });
    connect(w, &PlasmaWindow::fullscreenChanged, this, [this, w] { windowChanged(w, FullscreenRole); updateCovered(); });
    connect(w, &PlasmaWindow::demandsAttentionChanged, this, [this, w] { windowChanged(w, AttentionRole); });
    connect(w, &PlasmaWindow::skipTaskbarChanged, this, [this] { Q_EMIT runningChanged(); });
    connect(w, &PlasmaWindow::plasmaVirtualDesktopEntered, this, [this, w] { windowChanged(w, DesktopsRole); updateCovered(); });
    connect(w, &PlasmaWindow::plasmaVirtualDesktopLeft, this, [this, w] { windowChanged(w, DesktopsRole); updateCovered(); });
    connect(w, &PlasmaWindow::iconChanged, this, [this, w, uuid] { IconProvider::setWindowIcon(uuid, w->icon()); windowChanged(w, IconRole); });
    connect(w, &PlasmaWindow::unmapped, this, [this, w] { removeWindow(w); });
    Q_EMIT countChanged();
    Q_EMIT runningChanged();
    updateCovered();
}

void TaskModel::removeWindow(PlasmaWindow *w)
{
    const int row = int(m_windows.indexOf(w));
    if (row < 0)
        return;
    beginRemoveRows({}, row, row);
    m_windows.removeAt(row);
    endRemoveRows();
    IconProvider::removeWindowIcon(QString::fromLatin1(w->uuid()));
    w->disconnect(this);
    Q_EMIT countChanged();
    Q_EMIT runningChanged();
    Q_EMIT activeChanged();
    updateCovered();
}

void TaskModel::windowChanged(PlasmaWindow *w, int role)
{
    const int row = int(m_windows.indexOf(w));
    if (row >= 0)
        Q_EMIT dataChanged(index(row), index(row), {role});
}

void TaskModel::updateCovered()
{
    bool covered = false, fs = false;
    // "Show desktop" puts every window away; windows on another virtual desktop are not on screen.
    const bool showing = showingDesktop();
    for (PlasmaWindow *w : std::as_const(m_windows)) {
        if (w->isMinimized() || showing)
            continue;
        if (!m_currentDesktop.isEmpty() && !w->isOnAllDesktops() && !w->plasmaVirtualDesktops().isEmpty()
            && !w->plasmaVirtualDesktops().contains(m_currentDesktop))
            continue;
        if (w->isFullscreen()) { covered = true; fs = fs || w->isActive(); }
        if (w->isMaximized()) covered = true;
    }
    if (covered != m_covered || fs != m_fullscreen) {
        m_covered = covered;
        m_fullscreen = fs;
        Q_EMIT coveredChanged();
    }
}

QVariant TaskModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_windows.size())
        return {};
    PlasmaWindow *w = m_windows.at(index.row());
    switch (role) {
    case Qt::DisplayRole:
    case TitleRole: return w->title();
    case UuidRole: return QString::fromLatin1(w->uuid());
    case AppIdRole: return w->appId();
    case ActiveRole: return w->isActive();
    case MinimizedRole: return w->isMinimized();
    case MaximizedRole: return w->isMaximized();
    case FullscreenRole: return w->isFullscreen();
    case AttentionRole: return w->isDemandingAttention();
    case IconRole: return QStringLiteral("window/") + QString::fromLatin1(w->uuid());
    case DesktopsRole: return w->plasmaVirtualDesktops();
    }
    return {};
}

QHash<int, QByteArray> TaskModel::roleNames() const
{
    return {{UuidRole, "uuid"}, {TitleRole, "title"}, {AppIdRole, "appId"}, {ActiveRole, "active"},
            {MinimizedRole, "minimized"}, {MaximizedRole, "maximized"}, {FullscreenRole, "fullscreen"},
            {AttentionRole, "attention"}, {IconRole, "iconSource"}, {DesktopsRole, "desktops"}};
}

PlasmaWindow *TaskModel::find(const QString &uuid) const
{
    for (PlasmaWindow *w : m_windows)
        if (QString::fromLatin1(w->uuid()) == uuid)
            return w;
    return nullptr;
}

QString TaskModel::activeAppId() const
{
    for (PlasmaWindow *w : m_windows)
        if (w->isActive()) return w->appId();
    return {};
}

QString TaskModel::activeTitle() const
{
    for (PlasmaWindow *w : m_windows)
        if (w->isActive()) return w->title();
    return {};
}

bool TaskModel::showingDesktop() const { return m_wm && m_wm->isShowingDesktop(); }

QVariantList TaskModel::windowsFor(const QString &appId) const
{
    QVariantList out;
    for (PlasmaWindow *w : m_windows)
        if (!w->skipTaskbar() && w->appId().compare(appId, Qt::CaseInsensitive) == 0)
            out << QVariantMap{{QStringLiteral("uuid"), QString::fromLatin1(w->uuid())}, {QStringLiteral("title"), w->title()},
                               {QStringLiteral("active"), w->isActive()}, {QStringLiteral("minimized"), w->isMinimized()}};
    return out;
}

QStringList TaskModel::runningAppIds() const
{
    QStringList ids;
    for (PlasmaWindow *w : m_windows)
        if (!w->skipTaskbar() && !w->appId().isEmpty() && !ids.contains(w->appId(), Qt::CaseInsensitive))
            ids << w->appId();
    return ids;
}

void TaskModel::activate(const QString &uuid) { if (auto *w = find(uuid)) w->requestActivate(); }
void TaskModel::toggleMinimized(const QString &uuid) { if (auto *w = find(uuid)) w->requestToggleMinimized(); }
void TaskModel::toggleMaximized(const QString &uuid) { if (auto *w = find(uuid)) w->requestToggleMaximized(); }
void TaskModel::close(const QString &uuid) { if (auto *w = find(uuid)) w->requestClose(); }

bool TaskModel::activateApp(const QString &appId)
{
    QList<PlasmaWindow *> wins;
    for (PlasmaWindow *w : std::as_const(m_windows))
        if (!w->skipTaskbar() && w->appId().compare(appId, Qt::CaseInsensitive) == 0)
            wins << w;
    if (wins.isEmpty())
        return false;
    if (wins.size() == 1) {
        PlasmaWindow *w = wins.first();
        if (w->isActive() && !w->isMinimized()) w->requestToggleMinimized();
        else w->requestActivate();
        return true;
    }
    // Several windows: activate the one after the currently active one.
    int activeIdx = -1;
    for (int i = 0; i < wins.size(); ++i)
        if (wins[i]->isActive()) activeIdx = i;
    wins[(activeIdx + 1) % wins.size()]->requestActivate();
    return true;
}

void TaskModel::closeApp(const QString &appId)
{
    for (PlasmaWindow *w : std::as_const(m_windows))
        if (w->appId().compare(appId, Qt::CaseInsensitive) == 0)
            w->requestClose();
}

void TaskModel::setShowingDesktop(bool show)
{
    if (m_wm) m_wm->setShowingDesktop(show);
}
