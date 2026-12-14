#include "workspaces.h"

#include <KWayland/Client/connection_thread.h>
#include <KWayland/Client/plasmavirtualdesktop.h>
#include <KWayland/Client/registry.h>

using namespace KWayland::Client;

Workspaces::Workspaces(QObject *parent) : QObject(parent)
{
    ConnectionThread *conn = ConnectionThread::fromApplication(this);
    if (!conn)
        return;
    m_registry = new Registry(this);
    m_registry->create(conn);
    connect(m_registry, &Registry::plasmaVirtualDesktopManagementAnnounced, this, [this](quint32 name, quint32 version) {
        m_mgmt = m_registry->createPlasmaVirtualDesktopManagement(name, version, this);
        connect(m_mgmt, &PlasmaVirtualDesktopManagement::desktopCreated, this, &Workspaces::track);
        connect(m_mgmt, &PlasmaVirtualDesktopManagement::desktopRemoved, this, [this](const QString &id) {
            for (int i = 0; i < m_desktops.size(); ++i)
                if (m_desktops[i].first == id) { m_desktops.removeAt(i); break; }
            Q_EMIT changed();
        });
        Q_EMIT changed();
    });
    m_registry->setup();
}

void Workspaces::track(const QString &id, quint32 position)
{
    PlasmaVirtualDesktop *d = m_mgmt->getVirtualDesktop(id);
    const int pos = qMin<int>(int(position), int(m_desktops.size()));
    m_desktops.insert(pos, {id, d});
    connect(d, &PlasmaVirtualDesktop::activated, this, &Workspaces::changed);
    connect(d, &PlasmaVirtualDesktop::deactivated, this, &Workspaces::changed);
    connect(d, &PlasmaVirtualDesktop::done, this, &Workspaces::changed);
    Q_EMIT changed();
}

QVariantList Workspaces::desktops() const
{
    QVariantList out;
    for (const auto &p : m_desktops)
        out << QVariantMap{{QStringLiteral("id"), p.first}, {QStringLiteral("name"), p.second->name()},
                           {QStringLiteral("active"), p.second->isActive()}};
    return out;
}

int Workspaces::currentIndex() const
{
    for (int i = 0; i < m_desktops.size(); ++i)
        if (m_desktops[i].second->isActive()) return i;
    return 0;
}

QString Workspaces::currentId() const
{
    const int i = currentIndex();
    return i < m_desktops.size() ? m_desktops[i].first : QString();
}

void Workspaces::activate(const QString &id)
{
    for (const auto &p : std::as_const(m_desktops))
        if (p.first == id) p.second->requestActivate();
}

void Workspaces::activateIndex(int index)
{
    if (index >= 0 && index < m_desktops.size())
        m_desktops[index].second->requestActivate();
}

void Workspaces::next()
{
    if (!m_desktops.isEmpty()) activateIndex((currentIndex() + 1) % int(m_desktops.size()));
}

void Workspaces::previous()
{
    if (!m_desktops.isEmpty()) activateIndex((currentIndex() - 1 + int(m_desktops.size())) % int(m_desktops.size()));
}

void Workspaces::create()
{
    if (m_mgmt) m_mgmt->requestCreateVirtualDesktop(tr("Desktop %1").arg(m_desktops.size() + 1));
}

void Workspaces::remove(const QString &id)
{
    if (m_mgmt && m_desktops.size() > 1) m_mgmt->requestRemoveVirtualDesktop(id);
}
