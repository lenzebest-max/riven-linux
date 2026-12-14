#pragma once
// Virtual desktops ("workspaces") from KWin over org_kde_plasma_virtual_desktop_management.
#include <QObject>
#include <QPointer>
#include <QVariantList>

#include <KWayland/Client/plasmavirtualdesktop.h>
#include <KWayland/Client/registry.h>

class Workspaces : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList desktops READ desktops NOTIFY changed)   // [{id,name,active}]
    Q_PROPERTY(int currentIndex READ currentIndex NOTIFY changed)
    Q_PROPERTY(QString currentId READ currentId NOTIFY changed)
    Q_PROPERTY(bool available READ available NOTIFY changed)
public:
    explicit Workspaces(QObject *parent = nullptr);
    QVariantList desktops() const;
    int currentIndex() const;
    QString currentId() const;
    bool available() const { return m_mgmt != nullptr; }

    Q_INVOKABLE void activate(const QString &id);
    Q_INVOKABLE void activateIndex(int index);
    Q_INVOKABLE void next();
    Q_INVOKABLE void previous();
    Q_INVOKABLE void create();
    Q_INVOKABLE void remove(const QString &id);

Q_SIGNALS:
    void changed();

private:
    void track(const QString &id, quint32 position);
    KWayland::Client::Registry *m_registry = nullptr;
    QPointer<KWayland::Client::PlasmaVirtualDesktopManagement> m_mgmt;
    QList<QPair<QString, KWayland::Client::PlasmaVirtualDesktop *>> m_desktops;  // ordered by position
};
