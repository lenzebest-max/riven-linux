#include "apps.h"

#include <QCoreApplication>
#include <QDBusArgument>
#include <QDBusConnection>
#include <QDBusMetaType>
#include <QDBusPendingCallWatcher>
#include <QDBusVariant>
#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QSet>
#include <QFileInfo>
#include <QLocale>
#include <QProcess>
#include <QStandardPaths>
#include <QTextStream>
#include <algorithm>

static QStringList applicationDirs()
{
    QStringList dirs;
    QString home = qEnvironmentVariable("XDG_DATA_HOME", QDir::homePath() + QStringLiteral("/.local/share"));
    dirs << home + QStringLiteral("/applications");
    const QString sys = qEnvironmentVariable("XDG_DATA_DIRS", QStringLiteral("/usr/local/share:/usr/share"));
    for (const QString &d : sys.split(u':', Qt::SkipEmptyParts))
        dirs << d + QStringLiteral("/applications");
    // Flatpak exports
    dirs << QStringLiteral("/var/lib/flatpak/exports/share/applications")
         << home + QStringLiteral("/flatpak/exports/share/applications");
    dirs.removeDuplicates();
    return dirs;
}

static QString unescapeValue(const QString &v)
{
    QString out;
    out.reserve(v.size());
    for (int i = 0; i < v.size(); ++i) {
        if (v[i] == u'\\' && i + 1 < v.size()) {
            const QChar n = v[++i];
            switch (n.unicode()) {
            case 's': out += u' '; break;
            case 'n': out += u'\n'; break;
            case 't': out += u'\t'; break;
            case 'r': out += u'\r'; break;
            case '\\': out += u'\\'; break;
            default: out += u'\\'; out += n; break;
            }
        } else {
            out += v[i];
        }
    }
    return out;
}

bool isHiddenAppId(const QString &desktopId)
{
    static const QSet<QString> ids = {
        QStringLiteral("calamares.desktop"),                 // "Install System": RIVEN's own "Install RIVEN" starts it
        QStringLiteral("systemsettings.desktop"),            // KDE System Settings: RIVEN's Control Center replaces it
        QStringLiteral("kdesystemsettings.desktop"),
        QStringLiteral("xterm.desktop"), QStringLiteral("uxterm.desktop"), QStringLiteral("lxterm.desktop"),
        QStringLiteral("konsole.desktop"),                   // old duplicate of org.kde.konsole
        QStringLiteral("cups.desktop"),                      // "Manage Printing" web page; Print Settings covers it
        QStringLiteral("lstopo.desktop"),                    // Hardware Locality test tool
        QStringLiteral("org.kde.kdeconnect.nonplasma.desktop"), // "KDE Connect Indicator" (tray helper of KDE Connect)
        QStringLiteral("org.kde.kdeconnect-settings.desktop"),
        QStringLiteral("avahi-discover.desktop"), QStringLiteral("bssh.desktop"), QStringLiteral("bvnc.desktop"),
        QStringLiteral("qv4l2.desktop"), QStringLiteral("qvidcap.desktop"),
        QStringLiteral("info.desktop"),                      // GNU texinfo reader in a terminal
        QStringLiteral("vim.desktop"), QStringLiteral("nvim.desktop"),
        QStringLiteral("im-config.desktop"),
        QStringLiteral("org.kde.kuserfeedback-console.desktop"),
        QStringLiteral("org.kde.drkonqi.coredump.gui.desktop"),
        QStringLiteral("org.kde.spectacle.desktop"),         // Snipping Tool is Flameshot now; Spectacle records only
        QStringLiteral("org.riven.weather.desktop"),         // old RIVEN weather app; KDE Weather replaced it
    };
    if (ids.contains(desktopId))
        return true;
    // ImageMagick's "display" (display-im6.q16.desktop, display-im7.q16hdri.desktop, ...) and Debian's
    // own menu entries (debian-xterm.desktop, debian-uxterm.desktop, ...).
    return desktopId.startsWith(QLatin1String("display-im")) || desktopId.startsWith(QLatin1String("debian-"));
}

static bool tryExecFound(const QString &tryExec)
{
    return tryExec.isEmpty() || (tryExec.startsWith(u'/') ? QFileInfo(tryExec).isExecutable()
                                                          : !QStandardPaths::findExecutable(tryExec).isEmpty());
}

// Parses everything except the TryExec check; reports the TryExec value so a cached parse can
// re-check it later (a program installed after the .desktop file makes the entry appear).
static bool parseDesktopEntryNoTryExec(const QString &file, const QStringList &currentDesktops, DesktopEntry &out, QString *tryExecOut)
{
    QFile f(file);
    if (!f.open(QIODevice::ReadOnly | QIODevice::Text))
        return false;

    // Localised keys: prefer Name[lang_COUNTRY], then Name[lang], then Name.
    static const QString locale = QLocale::system().name();          // e.g. de_DE
    static const QString lang = locale.section(u'_', 0, 0);           // de
    QHash<QString, QString> kv;
    bool inMain = false;
    QTextStream ts(&f);
    QString raw;
    while (ts.readLineInto(&raw)) {
        const QString line = raw.trimmed();
        if (line.isEmpty() || line.startsWith(u'#'))
            continue;
        if (line.startsWith(u'[')) {
            if (inMain)
                break;  // [Desktop Entry] is over; actions/other groups are not used here
            inMain = (line == QLatin1String("[Desktop Entry]"));
            continue;
        }
        if (!inMain)
            continue;
        const int eq = line.indexOf(u'=');
        if (eq <= 0)
            continue;
        // Translations of keys RIVEN never shows (e.g. Keywords[xx] of 80 languages) are skipped cheaply.
        const int br = line.indexOf(u'[');
        if (br > 0 && br < eq) {
            const QStringView tag = QStringView(line).mid(br + 1, eq - br - 1).trimmed();
            const QStringView t = tag.endsWith(u']') ? tag.chopped(1) : tag;
            if (t != locale && t != lang)
                continue;
        }
        kv.insert(line.left(eq).trimmed(), line.mid(eq + 1).trimmed());
    }
    auto loc = [&](const QString &key) {
        for (const QString &k : {key + u'[' + locale + u']', key + u'[' + lang + u']', key})
            if (kv.contains(k))
                return unescapeValue(kv.value(k));
        return QString();
    };
    auto boolKey = [&](const QString &key) { return kv.value(key).compare(QLatin1String("true"), Qt::CaseInsensitive) == 0; };
    auto listKey = [&](const QString &key) { return loc(key).split(u';', Qt::SkipEmptyParts); };

    if (kv.value(QStringLiteral("Type")) != QLatin1String("Application"))
        return false;
    if (boolKey(QStringLiteral("Hidden")) || boolKey(QStringLiteral("NoDisplay")))
        return false;
    const QStringList only = listKey(QStringLiteral("OnlyShowIn"));
    if (!only.isEmpty() && std::none_of(only.begin(), only.end(), [&](const QString &d) { return currentDesktops.contains(d); }))
        return false;
    const QStringList notIn = listKey(QStringLiteral("NotShowIn"));
    if (std::any_of(notIn.begin(), notIn.end(), [&](const QString &d) { return currentDesktops.contains(d); }))
        return false;
    *tryExecOut = kv.value(QStringLiteral("TryExec"));
    out.id = QFileInfo(file).fileName();
    out.name = loc(QStringLiteral("Name"));
    out.genericName = loc(QStringLiteral("GenericName"));
    out.comment = loc(QStringLiteral("Comment"));
    out.icon = kv.value(QStringLiteral("Icon"));
    out.exec = unescapeValue(kv.value(QStringLiteral("Exec")));   // a string value first (\\ \s ...), then split
    out.file = QFileInfo(file).absoluteFilePath();
    out.path = kv.value(QStringLiteral("Path"));
    out.categories = listKey(QStringLiteral("Categories"));
    out.keywords = listKey(QStringLiteral("Keywords"));
    out.terminal = boolKey(QStringLiteral("Terminal"));
    out.wraps = kv.value(QStringLiteral("X-RIVEN-Wraps"));
    // Flatpak and Snap put the app into their own systemd scope (app-flatpak-<id>-<n>.scope, snap.*.scope).
    const QString prog = QFileInfo(splitExec(out.exec).value(0)).fileName();
    out.ownScope = kv.contains(QStringLiteral("X-Flatpak")) || kv.contains(QStringLiteral("X-SnapInstanceName"))
        || prog == QLatin1String("flatpak") || prog == QLatin1String("snap") || out.exec.startsWith(QLatin1String("/snap/bin/"));
    return !out.name.isEmpty() && !out.exec.isEmpty();
}

bool parseDesktopEntry(const QString &file, const QStringList &currentDesktops, DesktopEntry &out)
{
    QString tryExec;
    return parseDesktopEntryNoTryExec(file, currentDesktops, out, &tryExec) && tryExecFound(tryExec);
}

QList<AppWrapper> loadAppWrappers(const QString &file)
{
    QList<AppWrapper> out;
    QFile f(file);
    if (file.isEmpty() || !f.open(QIODevice::ReadOnly))
        return out;
    const QJsonArray arr = QJsonDocument::fromJson(f.readAll()).array();
    auto strings = [](const QJsonValue &v) {
        QStringList l;
        for (const QJsonValue &x : v.toArray())
            if (!x.toString().isEmpty()) l << x.toString();
        return l;
    };
    for (const QJsonValue &v : arr) {
        const QJsonObject o = v.toObject();
        AppWrapper w;
        w.id = o.value(QStringLiteral("id")).toString();
        w.name = o.value(QStringLiteral("name")).toString();
        w.wraps = o.value(QStringLiteral("wraps")).toString();
        w.icon = o.value(QStringLiteral("icon")).toString();
        w.keywords = strings(o.value(QStringLiteral("keywords")));
        w.also = strings(o.value(QStringLiteral("also")));
        if (!w.id.isEmpty() && !w.name.isEmpty() && !w.wraps.isEmpty() && w.id != w.wraps)
            out << w;
    }
    return out;
}

static QStringList splitExecImpl(const QString &exec, const DesktopEntry *e)
{
    QStringList args;
    QString cur;
    bool inQuote = false, have = false;
    for (int i = 0; i < exec.size(); ++i) {
        const QChar c = exec[i];
        if (inQuote) {
            if (c == u'\\' && i + 1 < exec.size() && QStringLiteral("\"`$\\").contains(exec[i + 1])) {
                cur += exec[++i];
            } else if (c == u'"') {
                inQuote = false;
            } else {
                cur += c;
            }
        } else if (c == u'\\' && i + 1 < exec.size()) {
            // Outside quotes a backslash keeps the next character as it is, as a shell would
            // (Wine writes paths like .../Start\ Menu/Programs/...).
            cur += exec[++i];
            have = true;
        } else if (c == u'"') {
            inQuote = true; have = true;
        } else if (c.isSpace()) {
            if (have || !cur.isEmpty()) { args << cur; cur.clear(); have = false; }
        } else {
            cur += c;
        }
    }
    if (have || !cur.isEmpty())
        args << cur;

    const QString icon = e ? e->icon : QString(), name = e ? e->name : QString(), file = e ? e->file : QString();
    QStringList out;
    for (const QString &a : std::as_const(args)) {
        // Lone field codes: %i is "--icon <Icon>", %c the name, %k the file; files/URLs are never passed
        // (the launcher opens apps, not documents). Embedded codes are expanded or removed; %% -> %.
        if (a.size() == 2 && a[0] == u'%') {
            if (a[1] == u'i') { if (!icon.isEmpty()) out << QStringLiteral("--icon") << icon; continue; }
            if (a[1] == u'c') { if (!name.isEmpty()) out << name; continue; }
            if (a[1] == u'k') { if (!file.isEmpty()) out << file; continue; }
            if (QStringLiteral("fFuUdDnNvm").contains(a[1])) continue;
        }
        QString r;
        for (int i = 0; i < a.size(); ++i) {
            if (a[i] == u'%' && i + 1 < a.size()) {
                const QChar code = a[++i];
                if (code == u'%') r += u'%';
                else if (code == u'c') r += name;
                else if (code == u'k') r += file;
            } else {
                r += a[i];
            }
        }
        out << r;
    }
    return out;
}

QStringList splitExec(const QString &exec) { return splitExecImpl(exec, nullptr); }
QStringList splitExec(const DesktopEntry &entry) { return splitExecImpl(entry.exec, &entry); }

// --- systemd scope (org.freedesktop.systemd1.Manager.StartTransientUnit, signature ssa(sv)a(sa(sv))) ---
namespace {
struct SdProperty { QString name; QDBusVariant value; };
struct SdAux { QString name; QList<SdProperty> properties; };
QDBusArgument &operator<<(QDBusArgument &a, const SdProperty &p) { a.beginStructure(); a << p.name << p.value; a.endStructure(); return a; }
const QDBusArgument &operator>>(const QDBusArgument &a, SdProperty &p) { a.beginStructure(); a >> p.name >> p.value; a.endStructure(); return a; }
QDBusArgument &operator<<(QDBusArgument &a, const SdAux &x) { a.beginStructure(); a << x.name << x.properties; a.endStructure(); return a; }
const QDBusArgument &operator>>(const QDBusArgument &a, SdAux &x) { a.beginStructure(); a >> x.name >> x.properties; a.endStructure(); return a; }
}
Q_DECLARE_METATYPE(SdProperty)
Q_DECLARE_METATYPE(SdAux)

QString appScopeUnit(const QString &desktopId, qint64 pid)
{
    static const QRegularExpression bad(QStringLiteral("[^A-Za-z0-9_.-]"));
    QString base = desktopId.endsWith(QLatin1String(".desktop")) ? desktopId.chopped(8) : desktopId;
    base.replace(bad, QStringLiteral("_"));
    return QStringLiteral("app-riven-") + base.left(200) + u'-' + QString::number(pid) + QStringLiteral(".scope");
}

QDBusMessage appScopeMessage(const QString &desktopId, const QString &name, qint64 pid)
{
    static const bool registered = [] {
        qDBusRegisterMetaType<SdProperty>();
        qDBusRegisterMetaType<QList<SdProperty>>();
        qDBusRegisterMetaType<SdAux>();
        qDBusRegisterMetaType<QList<SdAux>>();
        return true;
    }();
    Q_UNUSED(registered);
    const QList<SdProperty> props{
        {QStringLiteral("Description"), QDBusVariant(name.isEmpty() ? desktopId : name)},
        {QStringLiteral("PIDs"), QDBusVariant(QVariant::fromValue(QList<uint>{uint(pid)}))},
        {QStringLiteral("Slice"), QDBusVariant(QStringLiteral("app.slice"))},
        {QStringLiteral("CollectMode"), QDBusVariant(QStringLiteral("inactive-or-failed"))},
    };
    QDBusMessage m = QDBusMessage::createMethodCall(QStringLiteral("org.freedesktop.systemd1"), QStringLiteral("/org/freedesktop/systemd1"),
                                                    QStringLiteral("org.freedesktop.systemd1.Manager"), QStringLiteral("StartTransientUnit"));
    m << appScopeUnit(desktopId, pid) << QStringLiteral("fail") << QVariant::fromValue(props) << QVariant::fromValue(QList<SdAux>{});
    return m;
}

// Moves an already running app into its own scope, without waiting: the app never waits for systemd,
// and a session without a user manager simply keeps the app where it is.
static void moveToScope(QObject *ctx, const DesktopEntry &e, qint64 pid)
{
    QDBusConnection bus = QDBusConnection::sessionBus();
    if (!bus.isConnected())
        return;
    auto *w = new QDBusPendingCallWatcher(bus.asyncCall(appScopeMessage(e.id, e.name, pid)), ctx);
    QObject::connect(w, &QDBusPendingCallWatcher::finished, ctx, [w, id = e.id] {
        static bool warned = false;
        if (w->isError() && !warned) {
            warned = true;
            qInfo("riven: no systemd scope for %s: %s", qPrintable(id), qPrintable(w->error().message()));
        }
        w->deleteLater();
    });
}

AppModel::AppModel(QObject *parent) : QAbstractListModel(parent)
{
    m_reloadDebounce.setSingleShot(true);
    m_reloadDebounce.setInterval(800);
    connect(&m_reloadDebounce, &QTimer::timeout, this, &AppModel::reload);
    connect(&m_watcher, &QFileSystemWatcher::directoryChanged, this, [this](const QString &path) {
        const auto waiting = m_waitingFor.constFind(path);
        if (waiting != m_waitingFor.cend() && !m_appDirs.contains(path)) {
            // Watched only until a missing app folder appears (~/.local/share changes all the time:
            // recently-used.xbel, ...). Anything else that changes in it is not about apps.
            const bool appeared = std::any_of(waiting->cbegin(), waiting->cend(), [&path](const QString &missing) {
                return QFileInfo::exists(path + u'/' + missing.mid(path.size() + 1).section(u'/', 0, 0));
            });
            if (!appeared)
                return;
        }
        m_reloadDebounce.start();
    });
    reload();
}

void AppModel::reload()
{
    const QStringList desktops = qEnvironmentVariable("XDG_CURRENT_DESKTOP", QStringLiteral("RIVEN")).split(u':');
    QList<DesktopEntry> entries;
    QHash<QString, Cached> cache;
    QSet<QString> seen;  // earlier dirs shadow later ones (same id)
    QSet<QString> shadowed;
    QSet<QString> appDirs;
    QHash<QString, QStringList> waitingFor;
    for (const QString &dir : applicationDirs()) {
        QDir d(dir);
        if (!d.exists()) {
            // Not there yet (e.g. Flatpak's folder before the first app from the Store): watch the closest
            // existing parent, so the new app shows up the moment it is installed, not after signing in again.
            QString up = dir;
            while (!up.isEmpty() && up != QLatin1String("/") && !QDir(up).exists())
                up = QFileInfo(up).path();
            if (!up.isEmpty() && up != QLatin1String("/") && QDir(up).exists())
                waitingFor[up] << dir;
            continue;
        }
        appDirs.insert(dir);
        // Sub-folders count too (XDG: wine/Programs/Foo.desktop has the id wine-Programs-Foo.desktop): programs
        // installed by Windows installers through Wine land there. Watched as well, so they appear right away.
        QFileInfoList files = d.entryInfoList({QStringLiteral("*.desktop")}, QDir::Files);
        QHash<QString, QString> idOf;
        QDirIterator sub(dir, QDir::Dirs | QDir::NoDotAndDotDot, QDirIterator::Subdirectories);
        while (sub.hasNext()) {
            const QString sd = sub.next();
            if (QDir(dir).relativeFilePath(sd).count(u'/') > 4)
                continue;
            appDirs.insert(sd);
            for (const QFileInfo &fi : QDir(sd).entryInfoList({QStringLiteral("*.desktop")}, QDir::Files)) {
                files << fi;
                idOf.insert(fi.filePath(), QDir(dir).relativeFilePath(fi.filePath()).replace(u'/', u'-'));
            }
        }
        for (const QFileInfo &fi : files) {
            const QString fn = idOf.value(fi.filePath(), fi.fileName());
            if (seen.contains(fn) || shadowed.contains(fn))
                continue;
            // An unchanged file (same mtime and size) is not parsed again; only TryExec is re-checked.
            const QString path = fi.filePath();
            Cached c = m_cache.value(path);
            const QDateTime mtime = fi.lastModified();
            if (c.size != fi.size() || c.mtime != mtime) {
                c = Cached{};
                c.mtime = mtime;
                c.size = fi.size();
                c.listed = parseDesktopEntryNoTryExec(path, desktops, c.entry, &c.tryExec);
                c.entry.id = fn;
            }
            cache.insert(path, c);
            if (c.listed && tryExecFound(c.tryExec)) {
                entries << c.entry;
                seen.insert(fn);
            } else {
                shadowed.insert(fn);  // a hidden user override hides the system entry
            }
        }
    }
    m_cache = cache;
    // Watch exactly the app folders and the parents of missing ones; parents no longer needed are let go.
    const QStringList watched = m_watcher.directories();
    QSet<QString> want = appDirs;
    for (auto it = waitingFor.cbegin(); it != waitingFor.cend(); ++it)
        want.insert(it.key());
    QStringList drop, add;
    for (const QString &w : watched)
        if (!want.contains(w)) drop << w;
    for (const QString &w : std::as_const(want))
        if (!watched.contains(w)) add << w;
    if (!drop.isEmpty()) m_watcher.removePaths(drop);
    if (!add.isEmpty()) m_watcher.addPaths(add);
    m_appDirs = appDirs;
    m_waitingFor = waitingFor;
    std::sort(entries.begin(), entries.end(), [](const DesktopEntry &a, const DesktopEntry &b) {
        return QString::localeAwareCompare(a.name, b.name) < 0;
    });

    // RIVEN wrappers: an installed wrapper (org.riven.explorer.desktop) takes the real app's place in the
    // grid and search, and every window of the real app (org.kde.dolphin) resolves to it. A wrapper that
    // is not listed (its app missing, or hidden by the user) changes nothing: the real app stays visible.
    QHash<QString, int> rowOf;
    for (int i = 0; i < entries.size(); ++i)
        rowOf.insert(entries.at(i).id, i);
    QHash<QString, QStringList> alsoOf;  // wrapper desktop id -> extra ids from wrappers.json
    const QString wrapFile = QStandardPaths::locate(QStandardPaths::GenericDataLocation, QStringLiteral("riven/apps/wrappers.json"));
    for (const AppWrapper &w : loadAppWrappers(wrapFile)) {
        const int row = rowOf.value(w.id + QStringLiteral(".desktop"), -1);
        if (row < 0)
            continue;
        DesktopEntry &e = entries[row];
        e.wraps = w.wraps;
        for (const QString &k : w.keywords)
            if (!e.keywords.contains(k, Qt::CaseInsensitive)) e.keywords << k;
        alsoOf.insert(e.id, w.also);
    }
    QList<int> wrapperRow(entries.size(), -1);
    QHash<QString, int> wrapperByAlias;
    for (int i = 0; i < entries.size(); ++i) {
        DesktopEntry &e = entries[i];
        if (e.wraps.isEmpty())
            continue;
        const QString real = e.wraps.endsWith(QLatin1String(".desktop")) ? e.wraps.chopped(8) : e.wraps;
        const int rr = rowOf.value(real + QStringLiteral(".desktop"), -1);
        if (rr == i)
            continue;
        if (rr >= 0) {
            wrapperRow[rr] = i;
            const DesktopEntry &r = entries.at(rr);
            if (!r.name.isEmpty() && !e.keywords.contains(r.name, Qt::CaseInsensitive))
                e.keywords << r.name;   // "dolphin" still finds File Explorer
        }
        wrapperByAlias.insert(real.toLower(), i);
        for (const QString &a : alsoOf.value(e.id))
            wrapperByAlias.insert((a.endsWith(QLatin1String(".desktop")) ? a.chopped(8) : a).toLower(), i);
    }

    // Nothing changed (a file touched, a folder event without a new app): no reset, no rebuilt launcher.
    if (entries == m_entries && wrapperRow == m_wrapperRow && wrapperByAlias == m_wrapperByAlias)
        return;
    beginResetModel();
    m_entries = entries;
    m_wrapperRow = wrapperRow;
    m_wrapperByAlias = wrapperByAlias;
    m_index.clear();
    m_baseLower.clear();
    m_execLower.clear();
    m_maps.clear();
    m_visible.clear();
    m_hidden.clear();
    m_index.reserve(m_entries.size());
    for (int i = 0; i < m_entries.size(); ++i) {
        const DesktopEntry &e = m_entries.at(i);
        m_index.insert(e.id, i);
        const bool hide = isHiddenAppId(e.id) || m_wrapperRow.at(i) >= 0;
        m_hidden << hide;
        if (!hide)
            m_visible << i;
        m_baseLower << (e.id.endsWith(QLatin1String(".desktop")) ? e.id.chopped(8) : e.id).toLower();
        m_execLower << QFileInfo(splitExec(e.exec).value(0)).fileName().toLower();
        m_maps << toMap(e);
    }
    endResetModel();
    Q_EMIT countChanged();  // also "the list changed": QML bindings use Apps.count as a revision
}

QVariant AppModel::data(const QModelIndex &index, int role) const
{
    if (!index.isValid() || index.row() >= m_visible.size())
        return {};
    const DesktopEntry &e = m_entries.at(m_visible.at(index.row()));
    switch (role) {
    case Qt::DisplayRole:
    case NameRole: return e.name;
    case IdRole: return e.id;
    case GenericRole: return e.genericName;
    case CommentRole: return e.comment;
    case IconRole: return e.icon;
    case CategoryRole: return e.categories.value(0);
    }
    return {};
}

QHash<int, QByteArray> AppModel::roleNames() const
{
    return {{IdRole, "appId"}, {NameRole, "name"}, {GenericRole, "genericName"},
            {CommentRole, "comment"}, {IconRole, "iconName"}, {CategoryRole, "category"}};
}

QVariantMap AppModel::toMap(const DesktopEntry &e) const
{
    QVariantMap m{{QStringLiteral("appId"), e.id}, {QStringLiteral("name"), e.name},
                  {QStringLiteral("genericName"), e.genericName}, {QStringLiteral("comment"), e.comment},
                  {QStringLiteral("iconName"), e.icon}, {QStringLiteral("categories"), e.categories}};
    if (!e.wraps.isEmpty())
        m.insert(QStringLiteral("wraps"), e.wraps);   // a RIVEN wrapper: the real app's id
    return m;
}

QVariantList AppModel::search(const QString &query, int limit) const
{
    const QString q = query.trimmed().toLower();
    QList<QPair<int, int>> scored;  // score, row
    for (const int row : m_visible) {
        const DesktopEntry &e = m_entries.at(row);
        int s = 0;
        if (q.isEmpty()) {
            s = 1;
        } else {
            const QString n = e.name.toLower();
            // One list for both iterators: calling split() twice gave begin()/end() of two different
            // temporaries, which walked off into freed memory and crashed the shell on a search.
            const QStringList words = n.split(u' ', Qt::SkipEmptyParts);
            if (n == q) s = 100;
            else if (n.startsWith(q)) s = 80;
            else if (words.contains(q) || std::any_of(words.cbegin(), words.cend(), [&](const QString &w) { return w.startsWith(q); })) s = 60;
            else if (n.contains(q)) s = 45;
            else if (e.genericName.toLower().contains(q)) s = 35;
            else if (std::any_of(e.keywords.begin(), e.keywords.end(), [&](const QString &k) { return k.toLower().startsWith(q); })) s = 30;
            else if (e.comment.toLower().contains(q)) s = 15;
            else if (std::any_of(e.categories.begin(), e.categories.end(), [&](const QString &c) { return c.toLower() == q; })) s = 12;
            else if (e.id.toLower().contains(q)) s = 10;
        }
        if (s > 0)
            scored.append({s, row});
    }
    std::stable_sort(scored.begin(), scored.end(), [](auto &a, auto &b) { return a.first > b.first; });
    QVariantList out;
    for (int i = 0; i < scored.size() && i < limit; ++i)
        out << m_maps.at(scored[i].second);
    return out;
}

QVariantMap AppModel::entry(const QString &id) const
{
    const auto it = m_index.constFind(id);
    return it == m_index.cend() ? QVariantMap{} : m_maps.at(*it);
}

int AppModel::rowForAppId(const QString &appId) const
{
    if (appId.isEmpty())
        return -1;
    // A desktop id ("org.kde.dolphin.desktop") must match exactly: a pinned app that is gone stays gone.
    if (appId.endsWith(QLatin1String(".desktop")))
        return m_index.value(appId, -1);
    const QString want = appId.toLower();
    const QString dotted = u'.' + want;
    for (int i = 0; i < m_baseLower.size(); ++i) {
        const QString &base = m_baseLower.at(i);
        if (base == want || base.endsWith(dotted))
            return i;
    }
    for (int i = 0; i < m_entries.size(); ++i) {
        if (m_execLower.at(i) == want || m_entries.at(i).icon.toLower() == want)
            return i;
    }
    return -1;
}

QVariantMap AppModel::resolvedMap(int row) const
{
    const DesktopEntry &e = m_entries.at(row);
    QVariantMap m = m_maps.at(row);
    m.insert(QStringLiteral("id"), e.id);
    m.insert(QStringLiteral("icon"), e.icon);
    return m;
}

QVariantMap AppModel::resolve(const QString &appId) const
{
    if (appId.isEmpty())
        return {};
    QString key = appId.toLower();
    if (key.endsWith(QLatin1String(".desktop")))
        key.chop(8);
    // The real app's own id (and its daemon's, from "also") maps straight to the wrapper.
    int row = m_wrapperByAlias.value(key, -1);
    if (row < 0) {
        row = rowForAppId(appId);
        if (row >= 0 && m_wrapperRow.at(row) >= 0)
            row = m_wrapperRow.at(row);
    }
    return row < 0 ? QVariantMap{} : resolvedMap(row);
}

QVariantMap AppModel::wrapperFor(const QString &appId) const
{
    const QVariantMap m = resolve(appId);
    return m.contains(QStringLiteral("wraps")) ? m : QVariantMap{};
}

QVariantMap AppModel::entryForAppId(const QString &appId) const
{
    return resolve(appId);
}

QVariantList AppModel::all() const
{
    // m_entries is kept sorted A-Z (locale aware) by reload().
    QVariantList out;
    out.reserve(m_visible.size());
    for (const int row : m_visible) out << m_maps.at(row);
    return out;
}

QVariantList AppModel::byCategory(const QString &category) const
{
    QVariantList out;
    for (const int row : m_visible)
        if (m_entries.at(row).categories.contains(category))
            out << m_maps.at(row);
    return out;
}

bool AppModel::launch(const QString &id)
{
    const auto it = m_index.constFind(id);
    if (it == m_index.cend())
        return false;
    const DesktopEntry e = m_entries.at(*it);  // a copy: a slot connected to launching() may reload the model
    QStringList argv = splitExec(e);
    if (argv.isEmpty())
        return false;
    if (e.terminal)
        argv = QStringList{QStringLiteral("konsole"), QStringLiteral("-e")} + argv;
    Q_EMIT launching(e.id);  // feedback first, in the same frame as the click
    const QString prog = argv.takeFirst();
    const QString dir = !e.path.isEmpty() && QFileInfo(e.path).isDir() ? e.path : QDir::homePath();
    // The app is started directly; it does not wait for systemd. Its own transient scope
    // (app-riven-<id>-<pid>.scope, so the shell can account resources per app and a crashing app never
    // takes anything else down) is created right after, asynchronously, over D-Bus - the way KDE's
    // launcher does it. systemd-run --scope made every start wait for the user manager first
    // (measured 5-7 ms warm, 25+ ms cold per launch), and started nothing at all without one.
    qint64 pid = 0;
    const bool ok = QProcess::startDetached(prog, argv, dir, &pid);
    if (!ok) {
        Q_EMIT launchFailed(e.id);
        return false;
    }
    if (pid > 0 && !e.ownScope)
        moveToScope(this, e, pid);
    Q_EMIT launched(e.id, e.name);
    return true;
}
