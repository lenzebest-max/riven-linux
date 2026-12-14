#pragma once
// RIVEN app index: parses freedesktop .desktop entries from $XDG_DATA_DIRS,
// exposes them as a model with search, and launches them.
#include <QAbstractListModel>
#include <QDBusMessage>
#include <QDateTime>
#include <QFileSystemWatcher>
#include <QHash>
#include <QSet>
#include <QTimer>

struct DesktopEntry {
    QString id;           // file name, e.g. org.kde.dolphin.desktop
    QString name;
    QString genericName;
    QString comment;
    QString icon;
    QString exec;
    QString path;         // working directory
    QStringList categories;
    QStringList keywords;
    bool terminal = false;
    bool ownScope = false; // Flatpak/Snap: the app puts itself into its own systemd scope
    QString wraps;         // RIVEN wrapper (X-RIVEN-Wraps / wrappers.json): the real app id, e.g. org.kde.dolphin
    QString file;          // path of the .desktop file (Exec field code %k)
    bool operator==(const DesktopEntry &) const = default;
};

// RIVEN wrappers (/usr/share/riven/apps/wrappers.json): a proven app shown under a RIVEN name and icon,
// e.g. org.kde.dolphin as "File Explorer" (org.riven.explorer.desktop, icon riven-explorer).
struct AppWrapper {
    QString id;            // org.riven.explorer (desktop file org.riven.explorer.desktop)
    QString name;          // File Explorer
    QString wraps;         // org.kde.dolphin (the real app's desktop id and Wayland app id)
    QString icon;          // riven-explorer
    QStringList keywords;
    QStringList also;      // more ids of the same app (its daemon's notifications, an X11 window class)
};
// Reads wrappers.json; entries without id/name/wraps are skipped. A missing or broken file gives none.
QList<AppWrapper> loadAppWrappers(const QString &file);

// Parses one .desktop file. Returns false for entries that must not be listed
// (Hidden, NoDisplay, wrong Type, OnlyShowIn/NotShowIn mismatch, missing TryExec).
bool parseDesktopEntry(const QString &file, const QStringList &currentDesktops, DesktopEntry &out);

// Splits an Exec value (already unescaped as a string value, see DesktopEntry::exec) per the Desktop
// Entry spec (quoting, escapes) and drops field codes (%f %F %u %U %i %c %k ...). Returns program + arguments.
QStringList splitExec(const QString &exec);
// The same for an entry, with %i (--icon <Icon>), %c (its name) and %k (its file) filled in.
QStringList splitExec(const DesktopEntry &entry);

// The transient systemd scope an app is moved into right after it starts:
// "app-riven-<id>-<pid>.scope" and the org.freedesktop.systemd1.Manager.StartTransientUnit call for it.
QString appScopeUnit(const QString &desktopId, qint64 pid);
QDBusMessage appScopeMessage(const QString &desktopId, const QString &name, qint64 pid);

// Launcher clutter: entries RIVEN keeps out of the app grid and search (duplicates of RIVEN's own
// apps, test tools, terminal emulators nobody asked for, Debian menu entries). They stay known to
// entry()/entryForAppId()/launch(), so a running window still gets its name and icon in the dock.
bool isHiddenAppId(const QString &desktopId);

class AppModel : public QAbstractListModel {
    Q_OBJECT
    Q_PROPERTY(int count READ count NOTIFY countChanged)
public:
    enum Roles { IdRole = Qt::UserRole + 1, NameRole, GenericRole, CommentRole, IconRole, CategoryRole, PinnedRole };
    explicit AppModel(QObject *parent = nullptr);

    // Rows are the apps shown to the user (hidden ids left out), A-Z.
    int rowCount(const QModelIndex & = {}) const override { return int(m_visible.size()); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;
    int count() const { return int(m_visible.size()); }

    // Ranked search over name, generic name, keywords, categories and id.
    Q_INVOKABLE QVariantList search(const QString &query, int limit = 24) const;
    Q_INVOKABLE QVariantMap entry(const QString &id) const;
    // Resolves a Wayland app id (e.g. "org.kde.dolphin", "firefox-esr") to an entry. A wrapped app
    // resolves to its RIVEN wrapper (org.kde.dolphin -> "File Explorer").
    Q_INVOKABLE QVariantMap entryForAppId(const QString &appId) const;
    // What the dock, launcher, switcher and notifications show for a window's app id or a desktop id:
    // the entry map plus "id" (desktop id), "icon" and, for a wrapper, "wraps" (the real app id).
    // "org.kde.dolphin", "dolphin" and "org.kde.dolphin.desktop" all give File Explorer / riven-explorer.
    Q_INVOKABLE QVariantMap resolve(const QString &appId) const;
    // Like resolve(), but only for wrapped apps: {} for every other app (notifications keep their own name).
    Q_INVOKABLE QVariantMap wrapperFor(const QString &appId) const;
    // Starts the app at once (never waits for systemd); emits launching(id) first so the UI can
    // show feedback in the same frame, then launched(id, name) or launchFailed(id).
    Q_INVOKABLE bool launch(const QString &id);
    Q_INVOKABLE QVariantList byCategory(const QString &category) const;
    Q_INVOKABLE QVariantList all() const;   // every app, A-Z (launcher grid)
    Q_INVOKABLE void reload();

    // Every parsed entry, hidden ids included (A-Z).
    const QList<DesktopEntry> &entries() const { return m_entries; }

Q_SIGNALS:
    void countChanged();   // also emitted when the list changed at the same size (QML uses Apps.count as a revision)
    void launching(const QString &id);
    void launched(const QString &id, const QString &name);
    void launchFailed(const QString &id);

private:
    QVariantMap toMap(const DesktopEntry &e) const;
    int rowForAppId(const QString &appId) const;   // raw lookup (no wrapper mapping), -1 if unknown
    QVariantMap resolvedMap(int row) const;
    QList<DesktopEntry> m_entries;        // all entries, hidden ids included
    QList<int> m_wrapperRow;              // per row: the row of its RIVEN wrapper, or -1
    QHash<QString, int> m_wrapperByAlias; // lower-case real id / "also" id (no .desktop) -> wrapper row
    QList<int> m_visible;                 // rows of m_entries shown in the launcher/search/model
    QList<bool> m_hidden;                 // per row of m_entries
    QHash<QString, int> m_index;          // id -> row
    QStringList m_baseLower;              // per row: id without ".desktop", lower case
    QStringList m_execLower;              // per row: file name of the Exec program, lower case
    QList<QVariantMap> m_maps;            // per row: toMap(), built once per reload
    // Parsed files from the last reload, keyed by path: an unchanged file is not parsed again.
    struct Cached { QDateTime mtime; qint64 size = -1; bool listed = false; QString tryExec; DesktopEntry entry; };
    QHash<QString, Cached> m_cache;
    QFileSystemWatcher m_watcher;
    QSet<QString> m_appDirs;                    // watched folders that hold .desktop files
    QHash<QString, QStringList> m_waitingFor;   // watched parent -> missing app folders below it
    QTimer m_reloadDebounce;
};
