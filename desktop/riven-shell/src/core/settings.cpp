#include "settings.h"

#include <QColor>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusPendingCall>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QJsonObject>
#include <QJSEngine>
#include <QJSValue>
#include <QLocale>
#include <QPair>
#include <QSaveFile>
#include <QSet>
#include <QSettings>
#include <QStandardPaths>
#include <QTextStream>
#include <QCoreApplication>
#include <QThreadPool>
#include <cstdio>
#include <fcntl.h>
#include <unistd.h>

namespace riven {

QString iniRead(const QString &file, const QString &group, const QString &key, const QString &fallback)
{
    QFile f(file);
    if (!f.open(QIODevice::ReadOnly | QIODevice::Text))
        return fallback;
    QString cur;
    QTextStream ts(&f);
    while (!ts.atEnd()) {
        const QString l = ts.readLine().trimmed();
        if (l.startsWith(u'[') && l.endsWith(u']')) { cur = l.mid(1, l.size() - 2); continue; }
        if (cur == group && l.section(u'=', 0, 0).trimmed() == key)
            return l.section(u'=', 1);
    }
    return fallback;
}

bool iniWrite(const QString &file, const QMap<QString, QMap<QString, QString>> &groups)
{
    // Preserve every line we don't own; replace or append the keys we do.
    QStringList lines;
    {
        QFile f(file);
        if (f.open(QIODevice::ReadOnly | QIODevice::Text))
            lines = QString::fromUtf8(f.readAll()).split(u'\n');
    }
    QMap<QString, QMap<QString, QString>> pending = groups;
    QStringList out;
    QString cur;
    auto flush = [&](const QString &g) {
        if (!pending.contains(g)) return;
        for (auto it = pending[g].cbegin(); it != pending[g].cend(); ++it)
            out << it.key() + u'=' + it.value();
        pending.remove(g);
    };
    for (const QString &raw : std::as_const(lines)) {
        const QString l = raw.trimmed();
        if (l.startsWith(u'[') && l.endsWith(u']')) {
            // Insert remaining keys of the group we are leaving before the blank separator.
            while (!out.isEmpty() && out.last().trimmed().isEmpty()) out.removeLast();
            flush(cur);
            if (!out.isEmpty()) out << QString();
            cur = l.mid(1, l.size() - 2);
            out << raw;
            continue;
        }
        const QString k = l.section(u'=', 0, 0).trimmed();
        if (!l.isEmpty() && pending.contains(cur) && pending[cur].contains(k)) {
            out << k + u'=' + pending[cur].take(k);
            continue;
        }
        out << raw;
    }
    while (!out.isEmpty() && out.last().trimmed().isEmpty()) out.removeLast();
    flush(cur);
    for (auto g = pending.cbegin(); g != pending.cend(); ++g) {
        if (g.value().isEmpty()) continue;
        if (!out.isEmpty()) out << QString();
        out << u'[' + g.key() + u']';
        for (auto it = g.value().cbegin(); it != g.value().cend(); ++it)
            out << it.key() + u'=' + it.value();
    }
    QDir().mkpath(QFileInfo(file).path());
    QSaveFile sf(file);
    if (!sf.open(QIODevice::WriteOnly | QIODevice::Text))
        return false;
    sf.write((out.join(u'\n') + u'\n').toUtf8());
    return sf.commit();
}

// KConfig writes values with \s \t \n \r \\ and \xHH escapes (KConfigIniBackend::stringToPrintable).
static QString kconfigUnescape(const QString &v)
{
    QByteArray in = v.toUtf8(), out;
    for (qsizetype i = 0; i < in.size(); ++i) {
        const char c = in.at(i);
        if (c != '\\' || i + 1 >= in.size()) { out += c; continue; }
        const char n = in.at(++i);
        if (n == 's') out += ' ';
        else if (n == 't') out += '\t';
        else if (n == 'n') out += '\n';
        else if (n == 'r') out += '\r';
        else if (n == 'x' && i + 2 < in.size()) { bool ok = false; const int h = in.mid(i + 1, 2).toInt(&ok, 16); if (ok) { out += char(h); i += 2; } }
        else out += n;
    }
    return QString::fromUtf8(out);
}

QVariantMap weatherPlace(const QString &configDir)
{
    // 1. KDE Weather 25.04: KConfigXT file "kweather/kweatherrc" (kweathersettings.kcfg), one subgroup per
    //    location under [WeatherLocations], named by its GeoNames id; "index" is its place in the list.
    QFile f(configDir + QStringLiteral("/kweather/kweatherrc"));
    if (f.open(QIODevice::ReadOnly | QIODevice::Text)) {
        static const QString prefix = QStringLiteral("WeatherLocations][");
        QMap<QString, QMap<QString, QString>> locs;
        QString cur, units;
        QTextStream ts(&f);
        while (!ts.atEnd()) {
            const QString l = ts.readLine().trimmed();
            if (l.isEmpty() || l.startsWith(u'#')) continue;
            if (l.startsWith(u'[') && l.endsWith(u']')) { cur = l.mid(1, l.size() - 2); continue; }
            const qsizetype eq = l.indexOf(u'=');
            if (eq <= 0) continue;
            const QString key = l.left(eq).trimmed(), val = kconfigUnescape(l.mid(eq + 1).trimmed());
            if (cur == QLatin1String("General") && key == QLatin1String("temperatureUnits")) units = val;
            else if (cur.startsWith(prefix) && !cur.mid(prefix.size()).contains(u']')) locs[cur.mid(prefix.size())][key] = val;
        }
        const QMap<QString, QString> *best = nullptr;
        int bestIndex = 0;
        for (auto it = locs.cbegin(); it != locs.cend(); ++it) {
            bool okLat = false, okLon = false, okIdx = false;
            const double lat = it->value(QStringLiteral("latitude")).toDouble(&okLat), lon = it->value(QStringLiteral("longitude")).toDouble(&okLon);
            if (!okLat || !okLon || (lat == 0 && lon == 0)) continue;
            int idx = it->value(QStringLiteral("index")).toInt(&okIdx);
            if (!okIdx || idx < 0) idx = 1 << 20;   // kweather puts locations without a valid index last
            if (!best || idx < bestIndex) { best = &it.value(); bestIndex = idx; }
        }
        if (best) {
            // kweather's isCelsius(): "Use System Default" (the default) means Celsius on metric locales.
            const bool celsius = units == QLatin1String("Celsius")
                || (units != QLatin1String("Fahrenheit") && QLocale().measurementSystem() == QLocale::MetricSystem);
            return {{QStringLiteral("lat"), best->value(QStringLiteral("latitude")).toDouble()},
                    {QStringLiteral("lon"), best->value(QStringLiteral("longitude")).toDouble()},
                    {QStringLiteral("city"), best->value(QStringLiteral("locationName"))},
                    {QStringLiteral("unit"), celsius ? QStringLiteral("celsius") : QStringLiteral("fahrenheit")},
                    {QStringLiteral("source"), QStringLiteral("kweather")}};
        }
    }
    // 2. The place picked in the old RIVEN Weather app (QSettings INI written by its QML Settings).
    const QString old = configDir + QStringLiteral("/RIVEN/riven-weather.conf");
    if (QFileInfo::exists(old)) {
        QSettings s(old, QSettings::IniFormat);
        const double lat = s.value(QStringLiteral("weather/lat")).toDouble(), lon = s.value(QStringLiteral("weather/lon")).toDouble();
        if (lat != 0 || lon != 0)
            return {{QStringLiteral("lat"), lat}, {QStringLiteral("lon"), lon},
                    {QStringLiteral("city"), s.value(QStringLiteral("weather/city")).toString()},
                    {QStringLiteral("unit"), s.value(QStringLiteral("weather/unit")).toString() == QLatin1String("fahrenheit") ? QStringLiteral("fahrenheit") : QStringLiteral("celsius")},
                    {QStringLiteral("source"), QStringLiteral("riven-weather")}};
    }
    return {};
}

} // namespace riven

static QVariantMap readJson(const QString &file)
{
    QFile f(file);
    if (!f.open(QIODevice::ReadOnly))
        return {};
    return QJsonDocument::fromJson(f.readAll()).object().toVariantMap();
}

QString RivenSettings::configDir()
{
    return QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/riven");
}

QVariantMap RivenSettings::weatherPlace() const
{
    return riven::weatherPlace(QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation));
}

RivenSettings::RivenSettings(QObject *parent) : QObject(parent)
{
    m_path = configDir() + QStringLiteral("/shell.json");
    // Built-in fallbacks keep the shell usable even if the defaults file is missing.
    m_defaults = {
        {QStringLiteral("accent"), QStringLiteral("#713BDE")},
        {QStringLiteral("wallpaper"), QStringLiteral("living:riven")},
        {QStringLiteral("wallpaperImage"), QString()},
        {QStringLiteral("livingFps"), 30},
        {QStringLiteral("particles"), true},
        {QStringLiteral("blur"), true},
        {QStringLiteral("transparency"), 0.9},    // mostly solid: no text showing through panels
        {QStringLiteral("animations"), true},
        {QStringLiteral("animationSpeed"), 1.0},
        {QStringLiteral("windowOpenEffect"), QStringLiteral("scale")},
        {QStringLiteral("minimizeEffect"), QStringLiteral("magiclamp")},
        {QStringLiteral("workspaceEffect"), QStringLiteral("slide")},
        {QStringLiteral("wobbly"), false},
        {QStringLiteral("shadows"), true},
        {QStringLiteral("sounds"), true},
        {QStringLiteral("soundscape"), false},
        {QStringLiteral("performanceMode"), false},
        {QStringLiteral("reduceMotion"), false},
        {QStringLiteral("crypticDetails"), true},
        {QStringLiteral("dockPosition"), QStringLiteral("bottom")},
        {QStringLiteral("dockAutoHide"), false},
        {QStringLiteral("dockIconSize"), 44},
        {QStringLiteral("pointerSpeed"), 0.0},                    // -1..1, 0 = one-to-one (Windows-like)
        {QStringLiteral("pointerProfile"), 1},                    // 1 = flat (no acceleration), 2 = adaptive
        {QStringLiteral("dockLabels"), false},
        {QStringLiteral("clock24h"), true},
        {QStringLiteral("lockClock"), QStringLiteral("classic")},     // classic | inverted | stacked | words | one
        {QStringLiteral("lockFont"), QStringLiteral("display")},      // display | ui | mono
        {QStringLiteral("showSeconds"), false},
        {QStringLiteral("widgets"), QVariantList{}},              // a clean desktop: widgets are added by the user (right-click > Widgets)
        {QStringLiteral("roundedCorners"), false},               // square everywhere unless turned on
        {QStringLiteral("pinned"), QVariantList{QStringLiteral("org.kde.dolphin.desktop"), QStringLiteral("librewolf.desktop"),
                                               QStringLiteral("org.kde.konsole.desktop"), QStringLiteral("org.kde.kwrite.desktop"),
                                               QStringLiteral("org.riven.music.desktop"), QStringLiteral("org.riven.store.desktop"), QStringLiteral("org.riven.control.desktop")}},
        {QStringLiteral("environment"), QStringLiteral("default")},
        {QStringLiteral("personas"), QVariantList{}},             // Welcome "What do you use your PC for?": everyday, gaming, coding, privacy, security, creating, school
        {QStringLiteral("dnd"), false},
        {QStringLiteral("nightLight"), false},
        {QStringLiteral("nightTemperature"), 4200},
        {QStringLiteral("firstRunDone"), false},
    };
    const QVariantMap sys = readJson(QStringLiteral("/usr/share/riven/shell-defaults.json"));
    for (auto it = sys.cbegin(); it != sys.cend(); ++it)
        m_defaults.insert(it.key(), it.value());

    m_applyDebounce.setSingleShot(true);
    m_applyDebounce.setInterval(250);
    connect(&m_applyDebounce, &QTimer::timeout, this, &RivenSettings::apply);
    connect(&m_watcher, &QFileSystemWatcher::fileChanged, this, [this] {
        if (m_selfWrite) { m_selfWrite = false; }
        else load();
        if (!m_watcher.files().contains(m_path) && QFile::exists(m_path))
            m_watcher.addPath(m_path);  // atomic saves replace the inode
    });
    connect(&m_watcher, &QFileSystemWatcher::directoryChanged, this, [this] {
        if (!m_watcher.files().contains(m_path) && QFile::exists(m_path)) {
            m_watcher.addPath(m_path);
            load();
        }
    });
    QDir().mkpath(configDir());
    m_watcher.addPath(configDir());
    if (QFile::exists(m_path))
        m_watcher.addPath(m_path);
    load();
}

QJSValue RivenSettings::jsValues() const
{
    QJSEngine *engine = qjsEngine(this);
    if (!engine)
        return {};
    if (!m_jsAll && m_jsDirty.isEmpty() && m_js.isObject())
        return m_js;
    QJSValue o = engine->newObject();
    const bool reuse = !m_jsAll && m_js.isObject();
    for (auto it = m_values.cbegin(); it != m_values.cend(); ++it)
        o.setProperty(it.key(), reuse && !m_jsDirty.contains(it.key()) ? m_js.property(it.key()) : engine->toScriptValue(it.value()));
    m_js = o;
    m_jsDirty.clear();
    m_jsAll = false;
    return m_js;
}

void RivenSettings::load()
{
    const QVariantMap before = m_values;
    m_user = readJson(m_path);
    m_values = m_defaults;
    for (auto it = m_user.cbegin(); it != m_user.cend(); ++it)
        m_values.insert(it.key(), it.value());
    if (m_values != before) {
        m_jsAll = true;
        for (auto it = m_values.cbegin(); it != m_values.cend(); ++it)
            if (before.value(it.key()) != it.value())
                Q_EMIT keyChanged(it.key());
        Q_EMIT changed();
    }
}

void RivenSettings::save()
{
    // Like QSaveFile (a complete temporary file renamed over the old one, so no reader ever sees half a
    // file), but the flush to disk (fsync) runs on a worker thread: on a busy Btrfs disk it can take
    // 100 ms or more, and every Settings.set() used to wait for it on the GUI thread.
    const QByteArray data = QJsonDocument(QJsonObject::fromVariantMap(m_user)).toJson(QJsonDocument::Indented);
    const QString tmp = m_path + QStringLiteral(".new-") + QString::number(QCoreApplication::applicationPid());
    QFile f(tmp);
    if (!f.open(QIODevice::WriteOnly | QIODevice::Truncate))
        return;
    const bool written = f.write(data) == data.size() && f.flush();
    f.close();
    if (!written || ::rename(QFile::encodeName(tmp).constData(), QFile::encodeName(m_path).constData()) != 0) {
        QFile::remove(tmp);
        return;
    }
    m_selfWrite = true;
    QThreadPool::globalInstance()->start([path = m_path] {
        const int fd = ::open(QFile::encodeName(path).constData(), O_RDONLY | O_CLOEXEC);
        if (fd >= 0) { ::fsync(fd); ::close(fd); }
    });
    if (!m_watcher.files().contains(m_path))
        m_watcher.addPath(m_path);
}

QVariant RivenSettings::value(const QString &key, const QVariant &fallback) const
{
    return m_values.value(key, fallback);
}

void RivenSettings::set(const QString &key, const QVariant &value)
{
    setMany({{key, value}});
}

// Keys that KWin, KDE apps or GTK apps read (apply()). Any other change (widgets, weather, dock pins…)
// must not rewrite their config: each apply reloads KWin, and that is a visible stutter.
static bool touchesSystemLook(const QString &key)
{
    static const QSet<QString> keys{QStringLiteral("accent"), QStringLiteral("animationSpeed"), QStringLiteral("animations"),
        QStringLiteral("blur"), QStringLiteral("minimizeEffect"), QStringLiteral("nightLight"), QStringLiteral("nightTemperature"),
        QStringLiteral("performanceMode"), QStringLiteral("pointerProfile"), QStringLiteral("pointerSpeed"),
        QStringLiteral("reduceMotion"), QStringLiteral("windowOpenEffect"),
        QStringLiteral("wobbly"), QStringLiteral("workspaceEffect")};
    return keys.contains(key);
}

// A JavaScript object or array from QML arrives as a QJSValue inside the QVariant; JSON cannot store
// that (it became "null" in shell.json: desktop weather, widget positions). Turn it into plain maps/lists.
static QVariant plain(const QVariant &v)
{
    if (v.metaType() == QMetaType::fromType<QJSValue>())
        return plain(v.value<QJSValue>().toVariant(QJSValue::ConvertJSObjects));
    if (v.metaType().id() == QMetaType::QVariantMap) {
        QVariantMap m = v.toMap();
        for (auto it = m.begin(); it != m.end(); ++it) it.value() = plain(it.value());
        return m;
    }
    if (v.metaType().id() == QMetaType::QVariantList) {
        QVariantList l = v.toList();
        for (QVariant &x : l) x = plain(x);
        return l;
    }
    return v;
}

void RivenSettings::setMany(const QVariantMap &rawValues)
{
    QVariantMap values;
    for (auto it = rawValues.cbegin(); it != rawValues.cend(); ++it)
        values.insert(it.key(), plain(it.value()));
    bool any = false, look = false;
    for (auto it = values.cbegin(); it != values.cend(); ++it) {
        if (m_values.value(it.key()) == it.value())
            continue;
        m_user.insert(it.key(), it.value());
        m_values.insert(it.key(), it.value());
        m_jsDirty.insert(it.key());
        look = look || touchesSystemLook(it.key());
        Q_EMIT keyChanged(it.key());
        any = true;
    }
    if (!any)
        return;
    save();
    Q_EMIT changed();
    if (look)
        m_applyDebounce.start();
}

void RivenSettings::reset(const QString &key)
{
    m_user.remove(key);
    m_values.insert(key, m_defaults.value(key));
    m_jsDirty.insert(key);
    save();
    Q_EMIT keyChanged(key);
    Q_EMIT changed();
    if (touchesSystemLook(key))
        m_applyDebounce.start();
}

bool RivenSettings::exportTo(const QString &file) const
{
    QVariantMap theme;
    for (const char *k : {"accent", "wallpaper", "wallpaperImage", "blur", "transparency", "animations", "animationSpeed",
                          "windowOpenEffect", "minimizeEffect", "workspaceEffect", "wobbly", "shadows", "particles", "roundedCorners",
                          "dockPosition", "dockIconSize", "dockLabels", "widgets", "pinned"})
        theme.insert(QLatin1String(k), m_values.value(QLatin1String(k)));
    theme.insert(QStringLiteral("$rivenTheme"), 1);
    QSaveFile f(file);
    if (!f.open(QIODevice::WriteOnly))
        return false;
    f.write(QJsonDocument(QJsonObject::fromVariantMap(theme)).toJson());
    return f.commit();
}

bool RivenSettings::importFrom(const QString &file)
{
    QVariantMap t = readJson(file);
    if (t.value(QStringLiteral("$rivenTheme")).toInt() != 1)
        return false;
    t.remove(QStringLiteral("$rivenTheme"));
    // Only known keys with matching types are accepted.
    QVariantMap clean;
    for (auto it = t.cbegin(); it != t.cend(); ++it)
        if (m_defaults.contains(it.key()) && m_defaults.value(it.key()).typeId() == it.value().typeId())
            clean.insert(it.key(), it.value());
        else if (m_defaults.contains(it.key()) && m_defaults.value(it.key()).canConvert(it.value().metaType()))
            clean.insert(it.key(), it.value());
    setMany(clean);
    return true;
}

QVariantList RivenSettings::environments() const
{
    // icon = a RIVEN line icon name (ui/lineiconnames.js)
    auto env = [](const char *id, const char *name, const char *icon, const char *desc) {
        return QVariantMap{{QStringLiteral("id"), QLatin1String(id)}, {QStringLiteral("name"), QLatin1String(name)},
                           {QStringLiteral("icon"), QLatin1String(icon)}, {QStringLiteral("description"), QLatin1String(desc)}};
    };
    return {env("default", "Daily", "home", "A bit of everything: files, browser, terminal and music."),
            env("work", "Work", "note", "For office work: documents, mail and your browser close at hand."),
            env("gaming", "Gaming", "gaming", "For players: Steam, Lutris, Heroic and Discord one click away."),
            env("developer", "Developer", "code", "For coders: terminal, code editors and your files up front."),
            env("privacy", "Privacy", "privacy", "For keeping things to yourself: Tor Browser, passwords and private chat."),
            env("cyber", "Cybersecurity", "security", "For learning ethical hacking: Cyber Lab, terminal and Wireshark."),
            env("creator", "Creator", "brush", "For artists and makers: photo, video and drawing apps up front."),
            env("school", "School", "filetext", "For students: notes, flashcards, sources and office apps.")};
}

void RivenSettings::applyEnvironment(const QString &id)
{
    // Modes change which apps are pinned in the dock, never the look: wallpaper, widgets, effects and
    // colours stay as the user set them (owner, 2026-12-06). Every app stays installed and reachable.
    QVariantMap v{{QStringLiteral("environment"), id}};
    auto pins = [](std::initializer_list<const char *> l) { QVariantList o; for (auto s : l) o << QLatin1String(s); return o; };
    // Pins of apps that are not installed yet are skipped by the dock and show up once the app is installed
    // (Welcome's app step, Store); some apps are listed under both their Debian and Flathub desktop ids.
    if (id == QLatin1String("work")) {
        v[QStringLiteral("pinned")] = pins({"org.kde.dolphin.desktop", "librewolf.desktop", "libreoffice-startcenter.desktop", "thunderbird.desktop",
                                            "org.mozilla.thunderbird.desktop", "org.kde.kwrite.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("gaming")) {
        v[QStringLiteral("pinned")] = pins({"steam.desktop", "net.lutris.Lutris.desktop", "com.heroicgameslauncher.hgl.desktop", "com.discordapp.Discord.desktop",
                                            "librewolf.desktop", "org.kde.dolphin.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("cyber")) {
        v[QStringLiteral("pinned")] = pins({"org.riven.cyberlab.desktop", "org.kde.konsole.desktop", "org.wireshark.Wireshark.desktop", "org.zaproxy.ZAP.desktop",
                                            "librewolf.desktop", "org.kde.dolphin.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("creator")) {
        v[QStringLiteral("pinned")] = pins({"org.kde.dolphin.desktop", "org.kde.gwenview.desktop", "gimp.desktop", "org.kde.krita.desktop", "org.kde.kdenlive.desktop",
                                            "com.obsproject.Studio.desktop", "librewolf.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("developer")) {
        v[QStringLiteral("pinned")] = pins({"org.kde.konsole.desktop", "com.vscodium.codium.desktop", "com.visualstudio.code.desktop", "org.kde.kate.desktop",
                                            "org.kde.dolphin.desktop", "librewolf.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("privacy")) {
        v[QStringLiteral("pinned")] = pins({"librewolf.desktop", "torbrowser.desktop", "org.torproject.torbrowser-launcher.desktop", "org.keepassxc.KeePassXC.desktop",
                                            "com.bitwarden.desktop.desktop", "org.signal.Signal.desktop", "org.kde.dolphin.desktop", "org.riven.control.desktop"});
    } else if (id == QLatin1String("school")) {
        v[QStringLiteral("pinned")] = pins({"org.kde.dolphin.desktop", "librewolf.desktop", "libreoffice-startcenter.desktop", "com.github.xournalpp.xournalpp.desktop",
                                            "net.ankiweb.Anki.desktop", "org.zotero.Zotero.desktop", "org.riven.control.desktop"});
    } else {
        v[QStringLiteral("pinned")] = m_defaults.value(QStringLiteral("pinned"));
    }
    setMany(v);
}

void RivenSettings::apply()
{
    applyPointer();
    applyKWin();
    applyKdeGlobals();
    applyGtk();
}

static void kwinEffect(const QString &name, bool on)
{
    QDBusMessage m = QDBusMessage::createMethodCall(QStringLiteral("org.kde.KWin"), QStringLiteral("/Effects"),
                                                    QStringLiteral("org.kde.kwin.Effects"),
                                                    on ? QStringLiteral("loadEffect") : QStringLiteral("unloadEffect"));
    m << name;
    QDBusConnection::sessionBus().asyncCall(m);
}

void RivenSettings::applyKWin()
{
    const bool perf = m_values.value(QStringLiteral("performanceMode")).toBool();
    const bool anim = m_values.value(QStringLiteral("animations")).toBool() && !m_values.value(QStringLiteral("reduceMotion")).toBool();
    const bool blur = m_values.value(QStringLiteral("blur")).toBool() && !perf;
    const QString open = m_values.value(QStringLiteral("windowOpenEffect")).toString();     // scale | fade | glide | none
    const QString mini = m_values.value(QStringLiteral("minimizeEffect")).toString();      // magiclamp | squash | none
    const QString ws = m_values.value(QStringLiteral("workspaceEffect")).toString();       // slide | fadedesktop | none
    const bool wobbly = m_values.value(QStringLiteral("wobbly")).toBool() && anim && !perf;

    const QMap<QString, bool> effects{
        {QStringLiteral("blur"), blur},
        {QStringLiteral("contrast"), blur},
        {QStringLiteral("scale"), anim && open == QLatin1String("scale")},
        {QStringLiteral("fade"), anim && open == QLatin1String("fade")},
        {QStringLiteral("glide"), anim && open == QLatin1String("glide")},
        {QStringLiteral("magiclamp"), anim && mini == QLatin1String("magiclamp")},
        {QStringLiteral("squash"), anim && mini == QLatin1String("squash")},
        {QStringLiteral("slide"), anim && ws == QLatin1String("slide")},
        {QStringLiteral("fadedesktop"), anim && ws == QLatin1String("fadedesktop")},
        {QStringLiteral("wobblywindows"), wobbly},
        {QStringLiteral("dimscreen"), anim},
        {QStringLiteral("overview"), true},
    };
    QMap<QString, QString> plugins;
    for (auto it = effects.cbegin(); it != effects.cend(); ++it)
        plugins.insert(it.key() + QStringLiteral("Enabled"), it.value() ? QStringLiteral("true") : QStringLiteral("false"));
    const QString kwinrc = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/kwinrc");
    const bool night = m_values.value(QStringLiteral("nightLight")).toBool();
    riven::iniWrite(kwinrc, {{QStringLiteral("Plugins"), plugins},
                             {QStringLiteral("NightColor"), {{QStringLiteral("Active"), night ? QStringLiteral("true") : QStringLiteral("false")},
                                                             {QStringLiteral("Mode"), QStringLiteral("Constant")},
                                                             {QStringLiteral("NightTemperature"), QString::number(m_values.value(QStringLiteral("nightTemperature")).toInt())}}}});
    for (auto it = effects.cbegin(); it != effects.cend(); ++it)
        kwinEffect(it.key(), it.value());
    QDBusConnection::sessionBus().asyncCall(QDBusMessage::createMethodCall(
        QStringLiteral("org.kde.KWin"), QStringLiteral("/KWin"), QStringLiteral("org.kde.KWin"), QStringLiteral("reconfigure")));
}

// Pointer speed and acceleration live in kcminputrc, one group per physical device:
// [Libinput][<vendor, decimal>][<product, decimal>][<device name>] — the same group names KWin itself uses,
// so the values also show up (and can be fine-tuned) in KDE's Mouse settings. /proc/bus/input/devices lists
// every attached pointer: writing all of them means a mouse plugged in later gets the same feel immediately.
static QList<QPair<QString, QString>> pointerDeviceGroups()
{
    QList<QPair<QString, QString>> out;
    QFile f(QStringLiteral("/proc/bus/input/devices"));
    if (!f.open(QIODevice::ReadOnly | QIODevice::Text))
        return out;
    const QStringList blocks = QString::fromUtf8(f.readAll()).split(QStringLiteral("\n\n"), Qt::SkipEmptyParts);
    for (const QString &block : blocks) {
        QString name, vendor, product, handlers;
        for (const QString &line : block.split(u'\n')) {
            if (line.startsWith(QLatin1String("N: Name=")))
                name = line.mid(9).trimmed();
            else if (line.startsWith(QLatin1String("I: "))) {
                for (const QString &field : line.mid(3).split(u' ', Qt::SkipEmptyParts)) {
                    if (field.startsWith(QLatin1String("Vendor="))) vendor = field.mid(7);
                    else if (field.startsWith(QLatin1String("Product="))) product = field.mid(8);
                }
            } else if (line.startsWith(QLatin1String("H: Handlers=")))
                handlers = line.mid(13);
        }
        if (!handlers.contains(QLatin1String("mouse")) || name.isEmpty() || vendor.isEmpty() || product.isEmpty())
            continue;
        // The kernel prints vendor/product as four hex digits; KWin stores the same numbers in decimal.
        bool ok = false;
        const uint v = vendor.toUInt(&ok, 16);
        if (!ok) continue;
        const uint p = product.toUInt(&ok, 16);
        if (!ok) continue;
        if (name.startsWith(u'"') && name.endsWith(u'"'))
            name = name.mid(1, name.size() - 2);
        out.append({QStringLiteral("Libinput][%1][%2][%3").arg(v).arg(p).arg(name), name});
    }
    return out;
}

void RivenSettings::applyPointer()
{
    double speed = m_values.value(QStringLiteral("pointerSpeed")).toDouble();
    if (qAbs(speed) < 0.0005) speed = 0.0;      // avoid writing "-0.000"
    const QString accel = QString::number(speed, 'f', 3);
    const QString profile = QString::number(m_values.value(QStringLiteral("pointerProfile")).toInt());
    QMap<QString, QMap<QString, QString>> groups;
    for (const auto &dev : pointerDeviceGroups())
        groups[dev.first] = {{QStringLiteral("PointerAcceleration"), accel},
                             {QStringLiteral("PointerAccelerationProfile"), profile}};
    if (groups.isEmpty())
        return;
    const QString kcminputrc = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation)
                               + QStringLiteral("/kcminputrc");
    riven::iniWrite(kcminputrc, groups);
}

void RivenSettings::applyKdeGlobals()
{
    // RIVEN "Midnight / Violet" colour scheme for KDE/Qt apps (same values as /etc/xdg/kdeglobals and
    // RivenMidnightViolet.colors); only the accent-derived roles follow the user's accent.
    QColor accent(m_values.value(QStringLiteral("accent")).toString());
    if (!accent.isValid()) accent = QColor(0x71, 0x3B, 0xDE);
    auto rgb = [](const QColor &c) { return QStringLiteral("%1,%2,%3").arg(c.red()).arg(c.green()).arg(c.blue()); };
    auto toward = [](const QColor &a, const QColor &b, double k) {
        return QColor(qRound(a.red() + (b.red() - a.red()) * k), qRound(a.green() + (b.green() - a.green()) * k),
                      qRound(a.blue() + (b.blue() - a.blue()) * k));
    };
    const bool brand = accent.rgb() == QColor(0x71, 0x3B, 0xDE).rgb();
    const QColor white(0xFF, 0xFF, 0xFF), obsidian(0x09, 0x09, 0x0F), surface(0x17, 0x17, 0x22), surfaceAlt(0x1A, 0x1A, 0x26);
    const QColor view(0x13, 0x13, 0x1C), raised(0x1F, 0x1F, 0x2C), raised2(0x28, 0x28, 0x38), header(0x10, 0x10, 0x18);
    const QColor muted(0x8C, 0x89, 0xA0), inactive(0xA9, 0xA6, 0xB8), primary(0xE8, 0xE5, 0xF0);
    const QColor danger(0xFF, 0x64, 0x70), warn(0xE6, 0xC2, 0x6A), okc(0x4F, 0xD1, 0xA1);
    // Accent text/icons (Lavender for the brand violet) and thin focus lines (a shade visible as a 1 px line).
    const QColor accentText = brand ? QColor(0xA8, 0x79, 0xFF) : toward(accent, white, 0.35);
    const QColor focus = brand ? QColor(0x8A, 0x5C, 0xF0) : toward(accent, white, 0.18);
    const double luma = accent.redF() * 0.299 + accent.greenF() * 0.587 + accent.blueF() * 0.114;
    const QColor onAccent = luma > 0.6 ? obsidian : white;
    auto group = [&](const QColor &bg, const QColor &alt) {
        return QMap<QString, QString>{
            {QStringLiteral("BackgroundNormal"), rgb(bg)}, {QStringLiteral("BackgroundAlternate"), rgb(alt)},
            {QStringLiteral("ForegroundNormal"), rgb(primary)}, {QStringLiteral("ForegroundInactive"), rgb(inactive)},
            {QStringLiteral("ForegroundActive"), rgb(accentText)}, {QStringLiteral("ForegroundLink"), rgb(accentText)},
            {QStringLiteral("ForegroundVisited"), rgb(toward(accentText, muted, 0.25))}, {QStringLiteral("ForegroundNegative"), rgb(danger)},
            {QStringLiteral("ForegroundNeutral"), rgb(warn)}, {QStringLiteral("ForegroundPositive"), rgb(okc)},
            {QStringLiteral("DecorationFocus"), rgb(focus)}, {QStringLiteral("DecorationHover"), rgb(focus)}};
    };
    QMap<QString, QMap<QString, QString>> g;
    g[QStringLiteral("General")] = {{QStringLiteral("ColorScheme"), QStringLiteral("RivenMidnightViolet")},
                                    {QStringLiteral("AccentColor"), rgb(accent)},
                                    {QStringLiteral("font"), QStringLiteral("Inter,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1")},
                                    {QStringLiteral("fixed"), QStringLiteral("JetBrains Mono,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1")},
                                    {QStringLiteral("smallestReadableFont"), QStringLiteral("Inter,8,-1,5,400,0,0,0,0,0,0,0,0,0,0,1")},
                                    {QStringLiteral("toolBarFont"), QStringLiteral("Inter,9,-1,5,400,0,0,0,0,0,0,0,0,0,0,1")},
                                    {QStringLiteral("menuFont"), QStringLiteral("Inter,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1")}};
    g[QStringLiteral("Colors:Window")] = group(surface, surfaceAlt);
    g[QStringLiteral("Colors:View")] = group(view, surface);
    g[QStringLiteral("Colors:Button")] = group(raised2, raised);
    g[QStringLiteral("Colors:Tooltip")] = group(raised, surface);
    g[QStringLiteral("Colors:Complementary")] = group(obsidian, surface);
    g[QStringLiteral("Colors:Header")] = group(header, view);
    // Selection: accent fill, text on it white (or dark on a light accent); its own focus lines in the light shade.
    auto sel = group(accent, accent.darker(124));
    for (const char *k : {"ForegroundNormal", "ForegroundActive", "ForegroundLink"})
        sel[QLatin1String(k)] = rgb(onAccent);
    sel[QStringLiteral("ForegroundInactive")] = rgb(luma > 0.6 ? raised : primary);
    sel[QStringLiteral("ForegroundVisited")] = rgb(toward(onAccent, accent, 0.12));
    sel[QStringLiteral("DecorationFocus")] = sel[QStringLiteral("DecorationHover")] = rgb(accentText);
    g[QStringLiteral("Colors:Selection")] = sel;
    g[QStringLiteral("WM")] = {{QStringLiteral("activeBackground"), rgb(header)},
                               {QStringLiteral("activeForeground"), rgb(primary)},
                               {QStringLiteral("inactiveBackground"), rgb(header)},
                               {QStringLiteral("inactiveForeground"), rgb(muted)},
                               {QStringLiteral("activeBlend"), rgb(primary)}, {QStringLiteral("inactiveBlend"), rgb(muted)},
                               {QStringLiteral("activeFont"), QStringLiteral("Inter,10,-1,5,600,0,0,0,0,0,0,0,0,0,0,1")}};
    const bool anim = m_values.value(QStringLiteral("animations")).toBool() && !m_values.value(QStringLiteral("reduceMotion")).toBool();
    const double speed = qBound(0.25, m_values.value(QStringLiteral("animationSpeed")).toDouble(), 3.0);
    g[QStringLiteral("KDE")] = {{QStringLiteral("AnimationDurationFactor"), anim ? QString::number(0.6 / speed, 'g', 3) : QStringLiteral("0")},
                                {QStringLiteral("widgetStyle"), QStringLiteral("Breeze")},
                                {QStringLiteral("LookAndFeelPackage"), QStringLiteral("org.riven.desktop")}};
    g[QStringLiteral("Icons")] = {{QStringLiteral("Theme"), QStringLiteral("Papirus-Dark")}};
    const QString kdeglobals = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/kdeglobals");
    riven::iniWrite(kdeglobals, g);

    // Tell running KDE/Qt apps to reload palette (0) and style (2).
    for (int type : {0, 2}) {
        QDBusMessage sig = QDBusMessage::createSignal(QStringLiteral("/KGlobalSettings"), QStringLiteral("org.kde.KGlobalSettings"),
                                                      QStringLiteral("notifyChange"));
        sig << type << 0;
        QDBusConnection::sessionBus().send(sig);
    }
}

// The accent block of ~/.config/gtk-{3,4}.0/gtk.css (seeded by riven-app-seed from
// /usr/share/riven/app-seeds/gtk{3,4}.css). With the default accent the text is byte-identical to the seed.
static QString gtkAccentBlock(bool gtk4, const QColor &accent)
{
    auto hex = [](const QColor &c) { return c.name(QColor::HexRgb).toUpper(); };
    const bool brand = accent.rgb() == QColor(0x71, 0x3B, 0xDE).rgb();
    auto mix = [&](int c) { return qRound(c + (255 - c) * 0.35); };   // lighter shade for text/icons on dark
    const QColor text = brand ? QColor(0xA8, 0x79, 0xFF) : QColor(mix(accent.red()), mix(accent.green()), mix(accent.blue()));
    const QColor dim = brand ? QColor(0x5A, 0x2F, 0xB2) : accent.darker(126);
    const double luma = accent.redF() * 0.299 + accent.greenF() * 0.587 + accent.blueF() * 0.114;
    const QString a = hex(accent), on = luma > 0.6 ? QStringLiteral("#000000") : QStringLiteral("#F2F2F2"), t = hex(text);
    if (gtk4)
        return QStringLiteral(":root {\n  --accent-bg-color: %1;\n  --accent-fg-color: %2;\n}\n"
                              "@media (prefers-color-scheme: dark) {\n  :root {\n    --accent-color: %3;\n  }\n}\n"
                              "/* Named colours for GTK 4 apps without libadwaita and older libadwaita */\n"
                              "@define-color accent_bg_color %1;\n@define-color accent_fg_color %2;\n@define-color accent_color %3;\n"
                              "@define-color theme_selected_bg_color %1;\n@define-color theme_selected_fg_color %2;\n").arg(a, on, t);
    return QStringLiteral("@define-color theme_selected_bg_color_breeze %1;\n@define-color theme_selected_fg_color_breeze %2;\n"
                          "@define-color theme_hovering_selected_bg_color_breeze %3;\n"
                          "@define-color theme_view_hover_decoration_color_breeze %3;\n"
                          "@define-color theme_view_active_decoration_color_breeze %3;\n"
                          "@define-color theme_button_decoration_hover_breeze %3;\n@define-color theme_button_decoration_focus_breeze %1;\n"
                          "@define-color theme_button_decoration_hover_backdrop_breeze %3;\n"
                          "@define-color theme_button_decoration_focus_backdrop_breeze %1;\n"
                          "@define-color theme_unfocused_selected_bg_color_alt_breeze %4;\n"
                          "@define-color theme_unfocused_selected_bg_color_breeze %4;\n"
                          "@define-color theme_unfocused_selected_fg_color_breeze %2;\n@define-color link_color_breeze %3;\n"
                          "/* Standard names (other GTK 3 themes, e.g. Adwaita or adw-gtk3 inside Store apps) */\n"
                          "@define-color theme_selected_bg_color %1;\n@define-color theme_selected_fg_color %2;\n"
                          "@define-color accent_bg_color %1;\n@define-color accent_fg_color %2;\n@define-color accent_color %3;\n")
        .arg(a, on, t, hex(dim));
}

// Rewrites only the text between the riven-accent markers. A gtk.css without markers is the user's own
// (or deleted on purpose) and is left alone, except RIVEN's dev4 seed, which gets the block appended
// (later @define-color wins). GTK apps pick the colour up when they next start.
static void gtkAccentWrite(const QString &path, bool gtk4, const QColor &accent)
{
    static const QString begin = QStringLiteral("/* riven-accent-begin"), end = QStringLiteral("/* riven-accent-end */");
    QFile in(path);
    if (!in.open(QIODevice::ReadOnly))
        return;
    const QString old = QString::fromUtf8(in.readAll());
    in.close();
    const QString block = gtkAccentBlock(gtk4, accent);
    QString css = old;
    const qsizetype b = css.indexOf(begin), bodyAt = b < 0 ? -1 : css.indexOf(u'\n', b) + 1, e = css.indexOf(end);
    if (b >= 0 && bodyAt > 0 && e >= bodyAt)
        css.replace(bodyAt, e - bodyAt, block);
    else if (b < 0 && e < 0 && css.startsWith(QStringLiteral("/* RIVEN colours for GTK")))
        css += QStringLiteral("\n") + begin + QStringLiteral(": RIVEN rewrites this block when the accent colour changes; "
               "delete both marker lines to keep your own */\n") + block + end + u'\n';
    if (css == old)
        return;
    QSaveFile out(path);
    if (out.open(QIODevice::WriteOnly)) {
        out.write(css.toUtf8());
        out.commit();
    }
}

void RivenSettings::applyGtk()
{
    const QString cfg = QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation);
    for (const char *v : {"gtk-3.0", "gtk-4.0"})
        riven::iniWrite(cfg + u'/' + QLatin1String(v) + QStringLiteral("/settings.ini"),
                        {{QStringLiteral("Settings"), {{QStringLiteral("gtk-application-prefer-dark-theme"), QStringLiteral("1")},
                                                       {QStringLiteral("gtk-font-name"), QStringLiteral("Inter 10")},
                                                       {QStringLiteral("gtk-icon-theme-name"), QStringLiteral("Papirus-Dark")}}}});
    // GTK accent follows the user's accent (RIVEN violet when unset or invalid).
    QColor accent(m_values.value(QStringLiteral("accent")).toString());
    if (!accent.isValid()) accent = QColor(0x71, 0x3B, 0xDE);
    gtkAccentWrite(cfg + QStringLiteral("/gtk-3.0/gtk.css"), false, accent);
    gtkAccentWrite(cfg + QStringLiteral("/gtk-4.0/gtk.css"), true, accent);
}
