// Unit tests for rivencore parsing helpers (run in the SDK by stage 45).
#include "apps.h"
#include "settings.h"

#include <QCoreApplication>
#include <QDBusMessage>
#include <QDBusMetaType>
#include <QDir>
#include <QFile>
#include <QSet>
#include <QTemporaryDir>
#include <QJSEngine>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <cstdio>

static int failures = 0;
#define CHECK(cond) do { if (!(cond)) { std::fprintf(stderr, "FAIL %s:%d: %s\n", __FILE__, __LINE__, #cond); ++failures; } } while (0)

static QString write(const QTemporaryDir &d, const char *name, const char *content)
{
    QFile f(d.filePath(QLatin1String(name)));
    f.open(QIODevice::WriteOnly);
    f.write(content);
    return f.fileName();
}

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);
    QTemporaryDir dir;

    // splitExec: quoting, escapes, field codes
    CHECK((splitExec(QStringLiteral("dolphin %u")) == QStringList{QStringLiteral("dolphin")}));
    CHECK((splitExec(QStringLiteral("\"/opt/My App/run\" --x %F")) == QStringList{QStringLiteral("/opt/My App/run"), QStringLiteral("--x")}));
    CHECK((splitExec(QStringLiteral("sh -c \"echo \\\"hi\\\"\"")) == QStringList{QStringLiteral("sh"), QStringLiteral("-c"), QStringLiteral("echo \"hi\"")}));
    CHECK((splitExec(QStringLiteral("app --percent=100%%")) == QStringList{QStringLiteral("app"), QStringLiteral("--percent=100%")}));

    // parseDesktopEntry: visibility rules
    DesktopEntry e;
    CHECK(parseDesktopEntry(write(dir, "a.desktop", "[Desktop Entry]\nType=Application\nName=Alpha\nExec=alpha %U\nCategories=Utility;Dev;\n"), {QStringLiteral("RIVEN")}, e));
    CHECK(e.name == QLatin1String("Alpha") && e.categories.size() == 2);
    CHECK(!parseDesktopEntry(write(dir, "b.desktop", "[Desktop Entry]\nType=Application\nName=B\nExec=b\nNoDisplay=true\n"), {QStringLiteral("RIVEN")}, e));
    CHECK(!parseDesktopEntry(write(dir, "c.desktop", "[Desktop Entry]\nType=Application\nName=C\nExec=c\nOnlyShowIn=GNOME;\n"), {QStringLiteral("RIVEN")}, e));
    CHECK(parseDesktopEntry(write(dir, "d.desktop", "[Desktop Entry]\nType=Application\nName=D\nExec=d\nOnlyShowIn=KDE;\n"), {QStringLiteral("RIVEN"), QStringLiteral("KDE")}, e));
    CHECK(!parseDesktopEntry(write(dir, "e.desktop", "[Desktop Entry]\nType=Application\nName=E\nExec=e\nTryExec=/nonexistent/e\n"), {QStringLiteral("RIVEN")}, e));
    CHECK(!parseDesktopEntry(write(dir, "f.desktop", "[Desktop Entry]\nType=Link\nName=F\nURL=x\n"), {QStringLiteral("RIVEN")}, e));
    CHECK(parseDesktopEntry(write(dir, "g.desktop", "[Desktop Action x]\nName=Wrong\n[Desktop Entry]\nType=Application\nName=Right\nExec=g\n"), {}, e) && e.name == QLatin1String("Right"));

    // iniWrite: keeps foreign keys, replaces ours, handles ':' in group names
    const QString ini = write(dir, "kdeglobals", "[General]\nForeign=1\nColorScheme=Old\n\n[Colors:Window]\nBackgroundNormal=1,1,1\n");
    CHECK(riven::iniWrite(ini, {{QStringLiteral("General"), {{QStringLiteral("ColorScheme"), QStringLiteral("RivenMidnightViolet")}}},
                                {QStringLiteral("Colors:Window"), {{QStringLiteral("BackgroundNormal"), QStringLiteral("11,11,12")}}},
                                {QStringLiteral("KDE"), {{QStringLiteral("AnimationDurationFactor"), QStringLiteral("0")}}}}));
    CHECK(riven::iniRead(ini, QStringLiteral("General"), QStringLiteral("Foreign")) == QLatin1String("1"));
    CHECK(riven::iniRead(ini, QStringLiteral("General"), QStringLiteral("ColorScheme")) == QLatin1String("RivenMidnightViolet"));
    CHECK(riven::iniRead(ini, QStringLiteral("Colors:Window"), QStringLiteral("BackgroundNormal")) == QLatin1String("11,11,12"));
    CHECK(riven::iniRead(ini, QStringLiteral("KDE"), QStringLiteral("AnimationDurationFactor")) == QLatin1String("0"));

    // AppModel::search: word-prefix matches ("tool" in "Lynis auditing tool"). This branch used
    // begin()/end() of two different split() temporaries and crashed the shell on searches (2026-12-06).
    {
        QTemporaryDir data;
        QDir(data.path()).mkpath(QStringLiteral("home/applications"));
        QDir(data.path()).mkpath(QStringLiteral("sys/applications"));
        auto app = [&](const char *file, const char *name) {
            QFile f(data.filePath(QStringLiteral("sys/applications/") + QLatin1String(file)));
            f.open(QIODevice::WriteOnly);
            f.write(QByteArray("[Desktop Entry]\nType=Application\nName=") + name + "\nExec=true\nCategories=Utility;\n");
        };
        app("a.desktop", "Lynis auditing tool");
        app("b.desktop", "Firefox ESR");
        app("c.desktop", "Hardware Locality lstopo");
        app("d.desktop", "Kate");
        qputenv("XDG_DATA_HOME", data.filePath(QStringLiteral("home")).toUtf8());
        qputenv("XDG_DATA_DIRS", data.filePath(QStringLiteral("sys")).toUtf8());
        AppModel apps;
        CHECK(apps.count() == 4);
        for (const char *q : {"f", "fire", "tool", "aud", "lstopo", "esr", "zzz", "a", " ", "locality lst"})
            apps.search(QString::fromLatin1(q), 8);                       // must not crash
        const QVariantList tool = apps.search(QStringLiteral("tool"), 8);
        CHECK(tool.size() == 1 && tool.value(0).toMap().value(QStringLiteral("name")) == QLatin1String("Lynis auditing tool"));
        const QVariantList esr = apps.search(QStringLiteral("esr"), 8);
        CHECK(!esr.isEmpty() && esr.value(0).toMap().value(QStringLiteral("name")) == QLatin1String("Firefox ESR"));
        CHECK(apps.search(QStringLiteral("zzz"), 8).isEmpty());
        // all(): every app, A-Z, with categories (the launcher's grid and its category filter)
        const QVariantList all = apps.all();
        CHECK(all.size() == 4 && all.value(0).toMap().value(QStringLiteral("name")) == QLatin1String("Firefox ESR"));
        CHECK(all.value(0).toMap().value(QStringLiteral("categories")).toStringList().contains(QStringLiteral("Utility")));
    }

    // Launcher clutter is hidden (grid, search, model rows) but still known for running windows and launch;
    // launching(id) comes before the start; an unchanged file is not parsed again, a changed one is.
    {
        QTemporaryDir data;
        QDir(data.path()).mkpath(QStringLiteral("home/applications"));
        QDir(data.path()).mkpath(QStringLiteral("sys/applications"));
        auto write = [&](const QString &file, const QByteArray &body) {
            QFile f(data.filePath(QStringLiteral("sys/applications/") + file));
            f.open(QIODevice::WriteOnly | QIODevice::Truncate);
            f.write(body);
        };
        auto app = [&](const char *file, const char *name, const char *exec = "true") {
            write(QString::fromLatin1(file), QByteArray("[Desktop Entry]\nType=Application\nName=") + name + "\nExec=" + exec + "\nCategories=System;\n");
        };
        app("calamares.desktop", "Install System");
        app("org.riven.installer.desktop", "Install RIVEN");
        app("systemsettings.desktop", "System Settings");
        app("kdesystemsettings.desktop", "KDE System Settings");
        app("display-im6.q16.desktop", "ImageMagick (display Q16)");
        app("display-im7.q16hdri.desktop", "ImageMagick (display Q16HDRI)");
        app("xterm.desktop", "XTerm", "xterm");
        app("uxterm.desktop", "UXTerm", "uxterm");
        app("debian-xterm.desktop", "XTerm", "xterm");
        app("debian-uxterm.desktop", "UXTerm", "uxterm");
        app("org.kde.konsole.desktop", "Konsole", "konsole");
        app("org.riven.broken.desktop", "Broken", "/nonexistent/riven-no-such-program");
        // Translations of other languages and a [Desktop Action] group must not change the entry.
        write(QStringLiteral("org.kde.kate.desktop"),
              "[Desktop Entry]\nType=Application\nName=Kate\nName[zz]=Zzz\nKeywords[zz]=a;b;\nKeywords=editor;\nExec=true %U\n"
              "Categories=Utility;\n\n[Desktop Action new]\nName=New\nExec=/bin/false --new\n");
        qputenv("XDG_DATA_HOME", data.filePath(QStringLiteral("home")).toUtf8());
        qputenv("XDG_DATA_DIRS", data.filePath(QStringLiteral("sys")).toUtf8());

        CHECK(isHiddenAppId(QStringLiteral("calamares.desktop")) && isHiddenAppId(QStringLiteral("debian-uxterm.desktop")));
        CHECK(isHiddenAppId(QStringLiteral("display-im6.q16.desktop")) && !isHiddenAppId(QStringLiteral("org.kde.konsole.desktop")));
        CHECK(!isHiddenAppId(QStringLiteral("org.riven.installer.desktop")) && !isHiddenAppId(QStringLiteral("org.kde.kate.desktop")));

        AppModel apps;
        QStringList names;
        for (const QVariant &v : apps.all()) names << v.toMap().value(QStringLiteral("name")).toString();
        CHECK(names == (QStringList{QStringLiteral("Broken"), QStringLiteral("Install RIVEN"), QStringLiteral("Kate"), QStringLiteral("Konsole")}));
        if (names.size() != 4) std::printf("  launcher shows: %s\n", qPrintable(names.join(QStringLiteral(", "))));
        CHECK(apps.count() == 4 && apps.rowCount() == 4);
        for (int r = 0; r < apps.rowCount(); ++r)
            CHECK(!isHiddenAppId(apps.data(apps.index(r), AppModel::IdRole).toString()));
        for (const char *q : {"install", "system", "settings", "imagemagick", "display", "xterm", "uxterm", "term"})
            for (const QVariant &v : apps.search(QString::fromLatin1(q), 24))
                CHECK(!isHiddenAppId(v.toMap().value(QStringLiteral("appId")).toString()));
        CHECK(apps.search(QStringLiteral("install"), 8).size() == 1);
        CHECK(apps.byCategory(QStringLiteral("System")).size() == 3);   // Broken, Install RIVEN, Konsole
        // Still known: an open XTerm window gets its name and icon in the dock, and it can be started.
        CHECK(apps.entry(QStringLiteral("xterm.desktop")).value(QStringLiteral("name")) == QLatin1String("XTerm"));
        CHECK(apps.entryForAppId(QStringLiteral("uxterm")).value(QStringLiteral("name")) == QLatin1String("UXTerm"));
        CHECK(apps.entryForAppId(QStringLiteral("org.kde.konsole")).value(QStringLiteral("appId")) == QLatin1String("org.kde.konsole.desktop"));

        // Kate: own language only, main group only.
        DesktopEntry kate;
        CHECK(parseDesktopEntry(data.filePath(QStringLiteral("sys/applications/org.kde.kate.desktop")), {QStringLiteral("RIVEN")}, kate));
        CHECK(kate.name == QLatin1String("Kate") && kate.exec == QLatin1String("true %U") && kate.keywords == QStringList{QStringLiteral("editor")});

        // launch(): launching(id) first, then launched(id) - or launchFailed(id) for a missing program.
        QStringList events;
        QObject::connect(&apps, &AppModel::launching, [&](const QString &id) { events << QStringLiteral("launching:") + id; });
        QObject::connect(&apps, &AppModel::launched, [&](const QString &id, const QString &) { events << QStringLiteral("launched:") + id; });
        QObject::connect(&apps, &AppModel::launchFailed, [&](const QString &id) { events << QStringLiteral("failed:") + id; });
        CHECK(apps.launch(QStringLiteral("org.kde.kate.desktop")));
        CHECK(events == (QStringList{QStringLiteral("launching:org.kde.kate.desktop"), QStringLiteral("launched:org.kde.kate.desktop")}));
        events.clear();
        CHECK(!apps.launch(QStringLiteral("org.riven.broken.desktop")));
        CHECK(events == (QStringList{QStringLiteral("launching:org.riven.broken.desktop"), QStringLiteral("failed:org.riven.broken.desktop")}));
        events.clear();
        CHECK(!apps.launch(QStringLiteral("no-such-app.desktop")) && events.isEmpty());

        // Scope for the started app: unit name and a StartTransientUnit call whose arguments marshal as ssa(sv)a(sa(sv)).
        CHECK(appScopeUnit(QStringLiteral("org.kde.kate.desktop"), 4242) == QLatin1String("app-riven-org.kde.kate-4242.scope"));
        CHECK(appScopeUnit(QStringLiteral("we ird$.desktop"), 7) == QLatin1String("app-riven-we_ird_-7.scope"));
        const QDBusMessage sm = appScopeMessage(QStringLiteral("org.kde.kate.desktop"), QStringLiteral("Kate"), 4242);
        CHECK(sm.member() == QLatin1String("StartTransientUnit") && sm.arguments().size() == 4);
        CHECK(sm.arguments().value(0).toString() == QLatin1String("app-riven-org.kde.kate-4242.scope"));
        CHECK(QByteArray(QDBusMetaType::typeToSignature(sm.arguments().value(2).metaType())) == "a(sv)");
        CHECK(QByteArray(QDBusMetaType::typeToSignature(sm.arguments().value(3).metaType())) == "a(sa(sv))");

        // A new app appears and a renamed one changes on reload (file watcher path); unchanged ones keep their entry.
        app("org.kde.dolphin.desktop", "Dolphin", "true");
        write(QStringLiteral("org.kde.kate.desktop"), "[Desktop Entry]\nType=Application\nName=Kate Editor\nExec=true\n");
        apps.reload();
        CHECK(apps.count() == 5 && apps.entry(QStringLiteral("org.kde.kate.desktop")).value(QStringLiteral("name")) == QLatin1String("Kate Editor"));
        CHECK(apps.entry(QStringLiteral("org.kde.dolphin.desktop")).value(QStringLiteral("name")) == QLatin1String("Dolphin"));
        // A user's NoDisplay override hides the system entry.
        {
            QFile f(data.filePath(QStringLiteral("home/applications/org.kde.dolphin.desktop")));
            f.open(QIODevice::WriteOnly);
            f.write("[Desktop Entry]\nType=Application\nName=Dolphin\nExec=true\nNoDisplay=true\n");
        }
        apps.reload();
        CHECK(apps.count() == 4 && apps.entry(QStringLiteral("org.kde.dolphin.desktop")).isEmpty());
    }

    // RIVEN wrappers, with the shipped wrappers.json and org.riven.*.desktop files: the real apps (stand-ins
    // with the real ids and programs) leave the grid and search, and their windows show the RIVEN name/icon.
    {
        QTemporaryDir data;
        const QString sys = data.filePath(QStringLiteral("sys")), home = data.filePath(QStringLiteral("home")), bin = data.filePath(QStringLiteral("bin"));
        for (const QString &d : {sys + QStringLiteral("/applications"), sys + QStringLiteral("/riven/apps"), home + QStringLiteral("/applications"), bin})
            QDir().mkpath(d);
        const QString rootfs = QStringLiteral(RIVEN_ROOTFS);
        const QString map = sys + QStringLiteral("/riven/apps/wrappers.json");
        CHECK(QFile::copy(rootfs + QStringLiteral("/usr/share/riven/apps/wrappers.json"), map));
        const QList<AppWrapper> wraps = loadAppWrappers(map);
        QStringList names;
        for (const AppWrapper &w : wraps) names << w.name;
        CHECK(names == (QStringList{QStringLiteral("Notepad"), QStringLiteral("File Explorer"), QStringLiteral("Photos"), QStringLiteral("Paint"),
                                    QStringLiteral("Calculator"), QStringLiteral("Snipping Tool"), QStringLiteral("PDF Reader"),
                                    QStringLiteral("Archive"), QStringLiteral("Code Editor"), QStringLiteral("Camera"), QStringLiteral("Phone Link"),
                                    QStringLiteral("Remote Desktop"), QStringLiteral("Disk Management"), QStringLiteral("Disk Usage"), QStringLiteral("Character Map"),
                                    QStringLiteral("Solitaire"), QStringLiteral("Minesweeper"), QStringLiteral("Mahjong"), QStringLiteral("Sudoku"),
                                    QStringLiteral("Reversi"), QStringLiteral("Breakout"), QStringLiteral("Blocks"), QStringLiteral("Snake"),
                                    QStringLiteral("Chess"), QStringLiteral("Four in a Row")}));
        auto put = [](const QString &file, const QByteArray &body) {
            QFile f(file);
            f.open(QIODevice::WriteOnly | QIODevice::Truncate);
            f.write(body);
        };
        QHash<QString, QString> realName;   // real id -> stand-in name ("Dolphin")
        for (const AppWrapper &w : wraps) {
            const QString desk = sys + QStringLiteral("/applications/") + w.id + QStringLiteral(".desktop");
            CHECK(QFile::copy(rootfs + QStringLiteral("/usr/share/applications/") + w.id + QStringLiteral(".desktop"), desk));
            QFile f(desk);
            f.open(QIODevice::ReadOnly);
            const QString text = QString::fromUtf8(f.readAll());
            CHECK(text.contains(QStringLiteral("\nStartupWMClass=") + w.wraps + u'\n'));
            CHECK(text.contains(QStringLiteral("\nX-RIVEN-Wraps=") + w.wraps + u'\n'));
            const QString prog = text.section(QStringLiteral("\nTryExec="), 1).section(u'\n', 0, 0);
            CHECK(!prog.isEmpty());
            put(bin + u'/' + prog, "#!/bin/sh\nexit 0\n");
            QFile::setPermissions(bin + u'/' + prog, QFile::ReadOwner | QFile::WriteOwner | QFile::ExeOwner);
            QString rn = prog.left(1).toUpper() + prog.mid(1);
            realName.insert(w.wraps, rn);
            put(sys + QStringLiteral("/applications/") + w.wraps + QStringLiteral(".desktop"),
                "[Desktop Entry]\nType=Application\nName=" + rn.toUtf8() + "\nExec=" + prog.toUtf8() + " %U\nIcon=" + prog.toUtf8()
                + "\nCategories=Qt;KDE;Utility;\n");
        }
        put(sys + QStringLiteral("/applications/org.kde.konsole.desktop"), "[Desktop Entry]\nType=Application\nName=Konsole\nExec=true\nCategories=System;\n");
        const QByteArray oldPath = qgetenv("PATH");
        qputenv("PATH", bin.toUtf8() + ':' + oldPath);
        qputenv("XDG_DATA_HOME", home.toUtf8());
        qputenv("XDG_DATA_DIRS", sys.toUtf8());
        qputenv("XDG_CURRENT_DESKTOP", "RIVEN:KDE");

        for (const AppWrapper &w : wraps) {
            DesktopEntry e;
            CHECK(parseDesktopEntry(sys + QStringLiteral("/applications/") + w.id + QStringLiteral(".desktop"), {QStringLiteral("RIVEN")}, e));
            CHECK(e.name == w.name && e.icon == w.icon && e.wraps == w.wraps);
            DesktopEntry other;   // not shown in other desktops (Plasma has the real apps under their own names)
            CHECK(!parseDesktopEntry(sys + QStringLiteral("/applications/") + w.id + QStringLiteral(".desktop"), {QStringLiteral("KDE")}, other));
        }

        AppModel apps;
        CHECK(apps.count() == 26);   // 25 wrappers (15 apps + 10 classic games) + Konsole; the real apps are hidden
        for (const AppWrapper &w : wraps) {
            const QVariantMap r = apps.resolve(w.wraps);
            CHECK(r.value(QStringLiteral("name")) == w.name && r.value(QStringLiteral("icon")) == w.icon);
            CHECK(r.value(QStringLiteral("id")) == w.id + QStringLiteral(".desktop") && r.value(QStringLiteral("wraps")) == w.wraps);
            for (const QVariant &v : apps.all())
                CHECK(v.toMap().value(QStringLiteral("appId")) != w.wraps + QStringLiteral(".desktop"));
            // the real app's own name still finds the wrapper ("dolphin" -> File Explorer)
            const QVariantList hits = apps.search(realName.value(w.wraps), 4);
            CHECK(!hits.isEmpty() && hits.value(0).toMap().value(QStringLiteral("appId")) == w.id + QStringLiteral(".desktop"));
        }
        const QVariantMap fe = apps.resolve(QStringLiteral("org.kde.dolphin"));
        CHECK(fe.value(QStringLiteral("name")) == QLatin1String("File Explorer") && fe.value(QStringLiteral("icon")) == QLatin1String("riven-explorer"));
        CHECK(apps.entryForAppId(QStringLiteral("org.kde.dolphin")).value(QStringLiteral("name")) == QLatin1String("File Explorer"));
        // Two windows of Dolphin (one started from a terminal or under XWayland: class "dolphin") and a
        // pinned old id all give one dock key: org.riven.explorer.desktop.
        QSet<QString> keys;
        for (const char *aid : {"org.kde.dolphin", "org.kde.dolphin", "dolphin", "org.kde.dolphin.desktop", "org.riven.explorer.desktop"})
            keys.insert(apps.resolve(QString::fromLatin1(aid)).value(QStringLiteral("appId")).toString());
        CHECK(keys == QSet<QString>{QStringLiteral("org.riven.explorer.desktop")});
        // Search: Notepad, never KWrite.
        const QVariantList np = apps.search(QStringLiteral("notepad"), 24);
        CHECK(!np.isEmpty() && np.value(0).toMap().value(QStringLiteral("appId")) == QLatin1String("org.riven.notepad.desktop"));
        for (const QString q : {QStringLiteral("notepad"), QStringLiteral("text"), QStringLiteral("kwrite"), QStringLiteral("editor")})
            for (const QVariant &v : apps.search(q, 24))
                CHECK(v.toMap().value(QStringLiteral("appId")) != QLatin1String("org.kde.kwrite.desktop"));
        // The launcher tells wrappers from RIVEN's own centers by "wraps".
        CHECK(apps.entry(QStringLiteral("org.riven.notepad.desktop")).value(QStringLiteral("wraps")) == QLatin1String("org.kde.kwrite"));
        // Notifications: renamed only for wrapped apps; the daemon's id and a bare app name are known too.
        CHECK(apps.wrapperFor(QStringLiteral("org.kde.konsole")).isEmpty());
        CHECK(apps.resolve(QStringLiteral("org.kde.konsole")).value(QStringLiteral("name")) == QLatin1String("Konsole"));
        CHECK(apps.wrapperFor(QStringLiteral("org.kde.kdeconnect.daemon")).value(QStringLiteral("name")) == QLatin1String("Phone Link"));
        CHECK(apps.wrapperFor(QStringLiteral("flameshot")).value(QStringLiteral("name")) == QLatin1String("Snipping Tool"));
        CHECK(apps.wrapperFor(QStringLiteral("org.flameshot.Flameshot")).value(QStringLiteral("icon")) == QLatin1String("riven-snipping"));
        CHECK(apps.wrapperFor(QString()).isEmpty() && apps.resolve(QStringLiteral("no.such.app")).isEmpty());
        // A wrapper the user hid (or whose app is missing) gives the real app back, under its own name.
        put(home + QStringLiteral("/applications/org.riven.paint.desktop"), "[Desktop Entry]\nType=Application\nName=Paint\nExec=true\nNoDisplay=true\n");
        apps.reload();
        CHECK(apps.count() == 26 && !apps.entry(QStringLiteral("org.kde.kolourpaint.desktop")).isEmpty());
        CHECK(apps.resolve(QStringLiteral("org.kde.kolourpaint")).value(QStringLiteral("name")) == QLatin1String("Kolourpaint"));
        CHECK(apps.wrapperFor(QStringLiteral("org.kde.kolourpaint")).isEmpty());
        bool listed = false;
        for (const QVariant &v : apps.all()) listed |= v.toMap().value(QStringLiteral("appId")) == QLatin1String("org.kde.kolourpaint.desktop");
        CHECK(listed);
        // VLC is no wrapper (2026-12-12): its window (Wayland app id or X11 class "vlc"), its .desktop id and search all
        // give "VLC media player" with VLC's own traffic-cone icon, never a RIVEN name or icon.
        put(sys + QStringLiteral("/applications/vlc.desktop"),
            "[Desktop Entry]\nType=Application\nName=VLC media player\nExec=true --started-from-file %U\nIcon=vlc\nCategories=AudioVideo;Player;\n");
        apps.reload();
        for (const char *aid : {"vlc", "vlc.desktop", "VLC"}) {
            const QVariantMap v = apps.resolve(QString::fromLatin1(aid));
            CHECK(v.value(QStringLiteral("name")) == QLatin1String("VLC media player") && v.value(QStringLiteral("icon")) == QLatin1String("vlc"));
            CHECK(!v.contains(QStringLiteral("wraps")) && apps.wrapperFor(QString::fromLatin1(aid)).isEmpty());
        }
        CHECK(apps.search(QStringLiteral("vlc"), 4).value(0).toMap().value(QStringLiteral("appId")) == QLatin1String("vlc.desktop"));
        qputenv("PATH", oldPath);
    }

    // Settings.set with a JavaScript object (desktop weather, widget positions) must save real JSON,
    // not null (2026-12-07: QML passes a QJSValue inside the QVariant).
    {
        QTemporaryDir cfg;
        qputenv("XDG_CONFIG_HOME", cfg.path().toUtf8());
        QJSEngine js;
        RivenSettings s;
        s.set(QStringLiteral("desktopWeather"), QVariant::fromValue(js.evaluate(QStringLiteral("({ kind: 'rain', temp: 7, pos: { x: 0.5 }, list: [1, 2] })"))));
        QFile f(cfg.path() + QStringLiteral("/riven/shell.json"));
        CHECK(f.open(QIODevice::ReadOnly));
        const QJsonObject o = QJsonDocument::fromJson(f.readAll()).object().value(QStringLiteral("desktopWeather")).toObject();
        CHECK(o.value(QStringLiteral("kind")).toString() == QLatin1String("rain"));
        CHECK(o.value(QStringLiteral("pos")).toObject().value(QStringLiteral("x")).toDouble() == 0.5);
        CHECK(o.value(QStringLiteral("list")).toArray().size() == 2);
        CHECK(s.values().value(QStringLiteral("desktopWeather")).toMap().value(QStringLiteral("temp")).toInt() == 7);
    }

    // Desktop weather place: the first location of KDE Weather (kweather 25.04 kweatherrc, KConfig
    // nested groups), else the old riven-weather.conf, else nothing.
    {
        QTemporaryDir cfg;
        CHECK(riven::weatherPlace(cfg.path()).isEmpty());
        QDir(cfg.path()).mkpath(QStringLiteral("RIVEN"));
        {
            QFile f(cfg.path() + QStringLiteral("/RIVEN/riven-weather.conf"));
            f.open(QIODevice::WriteOnly);
            f.write("[weather]\ncity=Warsaw\nlat=52.23\nlon=21.01\nunit=fahrenheit\n");
        }
        QVariantMap p = riven::weatherPlace(cfg.path());
        CHECK(p.value(QStringLiteral("source")) == QLatin1String("riven-weather") && p.value(QStringLiteral("city")) == QLatin1String("Warsaw"));
        CHECK(p.value(QStringLiteral("lat")).toDouble() == 52.23 && p.value(QStringLiteral("unit")) == QLatin1String("fahrenheit"));
        QDir(cfg.path()).mkpath(QStringLiteral("kweather"));
        {
            // As kweather writes it: London added second (index 1) sorts first in the file; Berlin is index 0.
            QFile f(cfg.path() + QStringLiteral("/kweather/kweatherrc"));
            f.open(QIODevice::WriteOnly);
            f.write("[General]\nfirstStartup=false\ntemperatureUnits=Fahrenheit\n\n"
                    "[WeatherLocations][2643743]\nindex=1\nlatitude=51.50853\nlocationName=London\nlongitude=-0.12574\ntimezone=\n\n"
                    "[WeatherLocations][2950159]\nindex=0\nlatitude=52.52437\nlocationName=Berlin\\s\\x4ditte\nlongitude=13.41053\ntimezone=\n");
        }
        p = riven::weatherPlace(cfg.path());
        CHECK(p.value(QStringLiteral("source")) == QLatin1String("kweather"));
        CHECK(p.value(QStringLiteral("city")) == QLatin1String("Berlin Mitte"));
        CHECK(qAbs(p.value(QStringLiteral("lat")).toDouble() - 52.52437) < 1e-6 && qAbs(p.value(QStringLiteral("lon")).toDouble() - 13.41053) < 1e-6);
        CHECK(p.value(QStringLiteral("unit")) == QLatin1String("fahrenheit"));
        {
            // Berlin removed in kweather: its group is deleted, London becomes index 0.
            QFile f(cfg.path() + QStringLiteral("/kweather/kweatherrc"));
            f.open(QIODevice::WriteOnly | QIODevice::Truncate);
            f.write("[General]\ntemperatureUnits=Celsius\n\n[WeatherLocations][2643743]\nindex=0\nlatitude=51.50853\nlocationName=London\nlongitude=-0.12574\n");
        }
        p = riven::weatherPlace(cfg.path());
        CHECK(p.value(QStringLiteral("city")) == QLatin1String("London") && p.value(QStringLiteral("unit")) == QLatin1String("celsius"));
        CHECK(p.value(QStringLiteral("lon")).toDouble() < 0);
        {
            // kweather open but no location yet: fall back to the old place.
            QFile f(cfg.path() + QStringLiteral("/kweather/kweatherrc"));
            f.open(QIODevice::WriteOnly | QIODevice::Truncate);
            f.write("[General]\nfirstStartup=false\n");
        }
        CHECK(riven::weatherPlace(cfg.path()).value(QStringLiteral("city")) == QLatin1String("Warsaw"));
        // An optional real kweather config (captured by .superpowers/tools/weather-kweather-proof.sh).
        const QByteArray real = qgetenv("RIVEN_KWEATHERRC");
        if (!real.isEmpty()) {
            QTemporaryDir r;
            QDir(r.path()).mkpath(QStringLiteral("kweather"));
            CHECK(QFile::copy(QString::fromLocal8Bit(real), r.path() + QStringLiteral("/kweather/kweatherrc")));
            const QVariantMap rp = riven::weatherPlace(r.path());
            std::printf("real kweatherrc -> %s %s,%s %s\n", qPrintable(rp.value(QStringLiteral("city")).toString()),
                        qPrintable(rp.value(QStringLiteral("lat")).toString()), qPrintable(rp.value(QStringLiteral("lon")).toString()),
                        qPrintable(rp.value(QStringLiteral("unit")).toString()));
            CHECK(rp.value(QStringLiteral("source")) == QLatin1String("kweather"));
            CHECK(rp.value(QStringLiteral("city")).toString() == QString::fromLocal8Bit(qgetenv("RIVEN_KWEATHER_CITY")));
        }
    }

    std::printf("rivencore tests: %s (%d failure(s))\n", failures ? "FAIL" : "PASS", failures);
    return failures ? 1 : 0;
}
