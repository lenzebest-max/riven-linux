#include "shellmanager.h"
#include "animationdriver.h"
#include "process.h"
#include "settings.h"

#include <KGlobalAccel>
#include <LayerShellQt/Window>
#include <QAction>
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QDBusMessage>
#include <QDBusInterface>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#include <QDBusVariant>
#include <QDir>
#include <QDateTime>
#include <QHash>
#include <QStandardPaths>
#include <QTimeZone>
#include <QJsonDocument>
#include <QJsonArray>
#include <QJsonObject>
#include <QSettings>
#include <QFile>
#include <QFileInfo>
#include <QGuiApplication>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QQuickWindow>
#include <QProcess>
#include <QRegularExpression>
#include <QOpenGLContext>
#include <QOpenGLFunctions>
#include <QRegion>
#include <QSGRendererInterface>
#include <QScreen>
#include <QTimer>
#include <functional>
#include <QSysInfo>
#include <pwd.h>
#include <unistd.h>

using LSWindow = LayerShellQt::Window;

ShellManager::ShellManager(QQmlEngine *engine, RivenSettings *settings, QObject *parent)
    : QObject(parent), m_engine(engine), m_settings(settings)
{
    QDBusConnection bus = QDBusConnection::sessionBus();
    bus.registerObject(QStringLiteral("/Shell"), this, QDBusConnection::ExportScriptableSlots);
    if (!bus.registerService(QStringLiteral("org.riven.Shell")))
        qWarning("riven-shell: org.riven.Shell is already owned; is another shell running?");
    // Leviathan buddy: never while the screen is locked
    bus.connect(QString(), QStringLiteral("/ScreenSaver"), QStringLiteral("org.freedesktop.ScreenSaver"),
                QStringLiteral("ActiveChanged"), this, SLOT(onScreenSaverActive(bool)));
    m_introPlayed = QFile::exists(qEnvironmentVariable("XDG_RUNTIME_DIR", QStringLiteral("/tmp")) + QStringLiteral("/riven-intro-played"));
}

void ShellManager::start()
{
    for (QScreen *s : QGuiApplication::screens())
        addScreen(s);
    connect(qGuiApp, &QGuiApplication::screenAdded, this, &ShellManager::addScreen);
    connect(qGuiApp, &QGuiApplication::screenRemoved, this, &ShellManager::removeScreen);

    // Overlays live on the primary screen and follow it.
    QScreen *primary = QGuiApplication::primaryScreen();
    for (const QString &t : {QStringLiteral("NotificationPopups"), QStringLiteral("OsdOverlay"), QStringLiteral("Launcher"),
                             QStringLiteral("QuickSettings"), QStringLiteral("NotificationCenter"), QStringLiteral("Clipboard"), QStringLiteral("SnapLayouts")})
        if (QQuickWindow *w = create(t, primary))
            m_overlays << w;
    connect(qGuiApp, &QGuiApplication::primaryScreenChanged, this, [this](QScreen *s) {
        for (const auto &w : std::as_const(m_overlays))
            if (w) { const bool vis = w->isVisible(); w->hide(); w->setScreen(s); if (vis) w->show(); }
    });
    setupShortcuts();
}

QQuickWindow *ShellManager::create(const QString &type, QScreen *screen)
{
    QQmlComponent comp(m_engine);
    comp.loadFromModule("Riven.Shell", type);
    QObject *obj = comp.createWithInitialProperties({{QStringLiteral("shellScreen"), QVariant::fromValue(screen)},
                                                     {QStringLiteral("isPrimary"), screen == QGuiApplication::primaryScreen()}});
    auto *win = qobject_cast<QQuickWindow *>(obj);
    if (!win) {
        qWarning().noquote() << "riven-shell: cannot create" << type << comp.errorString();
        delete obj;
        return nullptr;
    }
    win->setScreen(screen);
    if (FramePacedAnimationDriver::instance()) FramePacedAnimationDriver::instance()->watch(win);   // phase of the animation steps
    LSWindow *ls = LSWindow::get(win);
    // KWin derives the window type from the layer-shell scope: "desktop" makes the
    // wallpaper the desktop (shown in Overview, Show Desktop), "dock" the dock, etc.
    static const QHash<QString, QString> scopes{
        {QStringLiteral("Background"), QStringLiteral("desktop")},
        {QStringLiteral("Dock"), QStringLiteral("dock")},
        {QStringLiteral("NotificationPopups"), QStringLiteral("notification")},
        {QStringLiteral("OsdOverlay"), QStringLiteral("on-screen-display")},
    };
    ls->setScope(scopes.value(type, QStringLiteral("riven-") + type.toLower()));
    ls->setScreenConfiguration(LSWindow::ScreenFromQWindow);
    using A = LSWindow::Anchor;
    if (type == QLatin1String("Background")) {
        connect(win, &QQuickWindow::sceneGraphInitialized, win, [this, win] {
            const auto api = win->rendererInterface()->graphicsApi();
            QString renderer;
            if (QOpenGLContext *ctx = QOpenGLContext::currentContext())
                renderer = QString::fromLatin1(reinterpret_cast<const char *>(ctx->functions()->glGetString(GL_RENDERER)));
            qInfo().noquote() << "riven-shell: scene graph" << (api == QSGRendererInterface::Software ? "software" : api == QSGRendererInterface::OpenGL ? "OpenGL" : "other") << renderer;
            // No graphics driver (VM, or a card without a driver): the CPU draws every pixel. Heavy effects
            // go off by themselves so the desktop stays smooth (Theme.performance).
            const bool soft = api == QSGRendererInterface::Software || renderer.contains(QLatin1String("llvmpipe"), Qt::CaseInsensitive)
                              || renderer.contains(QLatin1String("softpipe"), Qt::CaseInsensitive) || renderer.contains(QLatin1String("swrast"), Qt::CaseInsensitive);
            if (soft) QMetaObject::invokeMethod(this, [this] { if (!m_softwareRendering) { m_softwareRendering = true; Q_EMIT softwareRenderingChanged(); } }, Qt::QueuedConnection);
        }, Qt::DirectConnection);
        ls->setLayer(LSWindow::LayerBackground);
        ls->setAnchors(LSWindow::Anchors(A::AnchorTop | A::AnchorBottom | A::AnchorLeft | A::AnchorRight));
        ls->setExclusiveZone(-1);
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityNone);
        win->show();
    } else if (type == QLatin1String("Effects")) {
        // Full-screen, click-through overlay; Effects.qml shows it only while an effect plays.
        ls->setLayer(LSWindow::LayerOverlay);
        ls->setAnchors(LSWindow::Anchors(A::AnchorTop | A::AnchorBottom | A::AnchorLeft | A::AnchorRight));
        ls->setExclusiveZone(-1);
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityNone);
    } else if (type == QLatin1String("Dock")) {
        ls->setLayer(LSWindow::LayerTop);
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityNone);
        // Full-width transparent strip; Dock.qml sets the input region and exclusive zone.


        ls->setAnchors(LSWindow::Anchors(A::AnchorBottom | A::AnchorLeft | A::AnchorRight));
        win->show();
    } else if (type == QLatin1String("NotificationPopups")) {
        ls->setLayer(LSWindow::LayerOverlay);
        ls->setAnchors(LSWindow::Anchors(A::AnchorTop | A::AnchorRight));
        ls->setMargins(QMargins(0, 12, 12, 0));
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityNone);
    } else if (type == QLatin1String("OsdOverlay")) {
        ls->setLayer(LSWindow::LayerOverlay);
        ls->setAnchors(LSWindow::Anchors(A::AnchorBottom));
        ls->setMargins(QMargins(0, 0, 0, 140));
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityNone);
    } else {  // full-screen panels: Launcher, QuickSettings, NotificationCenter, Clipboard
        ls->setLayer(LSWindow::LayerTop);
        ls->setAnchors(LSWindow::Anchors(A::AnchorTop | A::AnchorBottom | A::AnchorLeft | A::AnchorRight));
        ls->setExclusiveZone(-1);
        ls->setKeyboardInteractivity(LSWindow::KeyboardInteractivityExclusive);
    }
    return win;
}

void ShellManager::addScreen(QScreen *screen)
{
    if (m_perScreen.contains(screen))
        return;
    QList<QPointer<QQuickWindow>> wins;
    for (const QString &t : {QStringLiteral("Background"), QStringLiteral("Dock"), QStringLiteral("Effects")})
        if (QQuickWindow *w = create(t, screen))
            wins << w;
    m_perScreen.insert(screen, wins);
}

void ShellManager::removeScreen(QScreen *screen)
{
    for (const auto &w : m_perScreen.take(screen))
        if (w) w->deleteLater();
}

void ShellManager::setDockKeyboard(QQuickWindow *dock, bool exclusive)
{
    if (!dock) return;
    LSWindow::get(dock)->setKeyboardInteractivity(exclusive ? LSWindow::KeyboardInteractivityOnDemand
                                                            : LSWindow::KeyboardInteractivityNone);
}

void ShellManager::setInputRegion(QQuickWindow *window, const QVariantList &rects)
{
    if (!window) return;
    QRegion region;
    for (const QVariant &v : rects) {
        const QVariantMap m = v.toMap();
        region += QRect(qRound(m.value(QStringLiteral("x")).toDouble()), qRound(m.value(QStringLiteral("y")).toDouble()),
                        qRound(m.value(QStringLiteral("width")).toDouble()), qRound(m.value(QStringLiteral("height")).toDouble()));
    }
    // An empty mask would make the whole surface clickable; use a 1px dummy instead.
    window->setMask(region.isEmpty() ? QRegion(0, 0, 1, 1) : region);
}

void ShellManager::setOpenPanel(const QString &panel)
{
    if (panel == m_openPanel)
        return;
    m_openPanel = panel;
    Q_EMIT openPanelChanged();
}

void ShellManager::playEffect(const QString &name)
{
    static const QStringList known{QStringLiteral("gamemode"), QStringLiteral("raven"), QStringLiteral("charging"), QStringLiteral("confetti"),
                                   QStringLiteral("leviathan"), QStringLiteral("splash")};
    if (known.contains(name)) Q_EMIT effectRequested(name);
}

void ShellManager::onScreenSaverActive(bool active)
{
    if (active == m_screenLocked) return;
    m_screenLocked = active;
    Q_EMIT screenLockedChanged();
}

// Snow on windows: the KWin script riven-snowcap sends the visible windows (bottom to top) whenever they change.
// Only rectangles and an opaque id arrive here: no titles, no apps.
void ShellManager::setWindowRects(const QString &json)
{
    const QJsonArray a = QJsonDocument::fromJson(json.toUtf8()).array();
    QVariantList out;
    for (const QJsonValue &v : a) {
        if (!v.isObject() || out.size() >= 128) continue;
        const QJsonObject o = v.toObject();
        const double w = o.value(QStringLiteral("w")).toDouble(), h = o.value(QStringLiteral("h")).toDouble();
        if (w < 1 || h < 1) continue;
        out << QVariantMap{{QStringLiteral("id"), o.value(QStringLiteral("id")).toVariant().toString().left(64)},
                           {QStringLiteral("x"), o.value(QStringLiteral("x")).toDouble()}, {QStringLiteral("y"), o.value(QStringLiteral("y")).toDouble()},
                           {QStringLiteral("w"), w}, {QStringLiteral("h"), h},
                           {QStringLiteral("fs"), o.value(QStringLiteral("fs")).toBool()}, {QStringLiteral("mv"), o.value(QStringLiteral("mv")).toBool()}};
    }
    if (out == m_windowRects) return;
    m_windowRects = out;
    Q_EMIT windowRectsChanged();
}

void ShellManager::previewWeather(const QString &kind)
{
    static const QStringList known{QStringLiteral("snow"), QStringLiteral("rain"), QStringLiteral("storm")};
    const QString k = known.contains(kind) ? kind : QString();
    const int generation = ++m_previewGeneration;
    if (!k.isEmpty())
        QTimer::singleShot(10 * 60 * 1000, this, [this, generation] { if (generation == m_previewGeneration) previewWeather({}); });
    if (k == m_weatherPreview) return;
    m_weatherPreview = k;
    Q_EMIT weatherPreviewChanged();
}

void ShellManager::invokeKWinShortcut(const QString &action)
{
    if (!action.startsWith(QLatin1String("RIVEN "))) return;          // only our own shortcuts
    QTimer::singleShot(120, this, [action] {                            // after the panel has closed
        QProcess::startDetached(QStringLiteral("busctl"), {QStringLiteral("--user"), QStringLiteral("call"), QStringLiteral("org.kde.kglobalaccel"),
                                QStringLiteral("/component/kwin"), QStringLiteral("org.kde.kglobalaccel.Component"), QStringLiteral("invokeShortcut"),
                                QStringLiteral("s"), action});
    });
}

void ShellManager::quickAction(const QString &name)
{
    if (name == QLatin1String("caffeine")) {
        if (m_inhibit) { m_inhibit->kill(); m_inhibit->deleteLater(); m_inhibit = nullptr; }
        else {
            m_inhibit = new QProcess(this);
            m_inhibit->start(QStringLiteral("systemd-inhibit"), {QStringLiteral("--what=idle:sleep"), QStringLiteral("--who=RIVEN"),
                             QStringLiteral("--why=Keep awake (quick settings)"), QStringLiteral("sleep"), QStringLiteral("infinity")});
        }
    } else if (name == QLatin1String("micmute")) {
        m_micMuted = !m_micMuted;
        riven::run(this, QStringLiteral("wpctl"), {QStringLiteral("set-mute"), QStringLiteral("@DEFAULT_AUDIO_SOURCE@"), m_micMuted ? QStringLiteral("1") : QStringLiteral("0")});
    } else if (name == QLatin1String("record")) {
        closePanels();
        QTimer::singleShot(250, this, [] { QProcess::startDetached(QStringLiteral("spectacle"), {QStringLiteral("--record"), QStringLiteral("region")}); });
    } else if (name == QLatin1String("picker")) {
        closePanels();
        // KWin colour picker: pick() returns the colour; copied as #RRGGBB
        QTimer::singleShot(250, this, [] {
            QProcess::startDetached(QStringLiteral("sh"), {QStringLiteral("-c"), QStringLiteral(
                "c=$(busctl --user call org.kde.KWin /ColorPicker org.kde.kwin.ColorPicker pick | awk '{print $2}'); "
                "[ -n \"$c\" ] && printf '#%06X' $((c & 0xFFFFFF)) | wl-copy && notify-send -a RIVEN -i color-picker \"Colour copied\" \"$(wl-paste)\"")});
        });
    } else if (name == QLatin1String("vault")) {
        closePanels();
        // Is ~/Vault mounted? Read from the mount table (no `mountpoint` process to wait for).
        auto vaultMounted = [] {
            QFile mi(QStringLiteral("/proc/self/mountinfo"));
            if (!mi.open(QIODevice::ReadOnly)) return false;
            const QByteArray want = QFile::encodeName(QDir::homePath() + QStringLiteral("/Vault")).replace(' ', "\\040");
            for (const QByteArray &line : mi.readAll().split('\n'))
                if (line.split(' ').value(4) == want) return true;   // field 5: the mount point
            return false;
        };
        if (vaultMounted())
            riven::run(this, QStringLiteral("/usr/lib/riven/riven-privacy"), {QStringLiteral("vault"), QStringLiteral("lock")});
        else openControlCenter(QStringLiteral("privacy"));
    }
    Q_EMIT quickChanged();
}

QStringList ShellManager::clockCities() const
{
    QSettings clock(QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/RIVEN/riven-clock.conf"), QSettings::IniFormat);
    const QJsonArray a = QJsonDocument::fromJson(clock.value(QStringLiteral("clock/cities")).toString().toUtf8()).array();
    QStringList out;
    for (const QJsonValue &v : a) out << v.toString();
    return out;
}

QString ShellManager::timeIn(const QString &zone) const
{
    const QTimeZone tz(zone.toLatin1());
    return tz.isValid() ? QDateTime::currentDateTime().toTimeZone(tz).toString(QStringLiteral("HH:mm")) : QString();
}

void ShellManager::panic()
{
    closePanels();
    riven::run(this, QStringLiteral("nmcli"), {QStringLiteral("networking"), QStringLiteral("off")});
    riven::run(this, QStringLiteral("wpctl"), {QStringLiteral("set-mute"), QStringLiteral("@DEFAULT_AUDIO_SINK@"), QStringLiteral("1")});
    Q_EMIT panicked();                       // clipboard history wiped (main.cpp)
    riven::run(this, QStringLiteral("loginctl"), {QStringLiteral("lock-session")});
}

void ShellManager::openLauncher(bool full, const QString &prefill)
{
    m_launcherFull = full;
    m_launcherPrefill = prefill;
    Q_EMIT launcherFullChanged();
    setOpenPanel(QStringLiteral("launcher"));
}

// Windows key / R button: closed -> search bar -> full start menu -> closed. KWin can deliver one tap
// twice (kglobalaccel and kwinrc ModifierOnlyShortcuts), so taps closer than 250 ms count once.
void ShellManager::toggleLauncher()
{
    const qint64 now = QDateTime::currentMSecsSinceEpoch();
    if (now - m_lastLauncherToggle < 250) return;
    m_lastLauncherToggle = now;
    if (m_openPanel != QLatin1String("launcher")) openLauncher(false);
    else if (!m_launcherFull) { m_launcherFull = true; Q_EMIT launcherFullChanged(); }
    else closePanels();
}

// Win+Ctrl+D / Win+Ctrl+F4: add a desktop and go to it, or remove the current one (as on Windows).
// All asynchronous: KWin answers from its compositing thread, and the shell must not wait for it.
static void kwinVdmProperty(QObject *ctx, const QString &name, std::function<void(const QVariant &)> done)
{
    QDBusMessage get = QDBusMessage::createMethodCall(QStringLiteral("org.kde.KWin"), QStringLiteral("/VirtualDesktopManager"),
                                                      QStringLiteral("org.freedesktop.DBus.Properties"), QStringLiteral("Get"));
    get << QStringLiteral("org.kde.KWin.VirtualDesktopManager") << name;
    auto *w = new QDBusPendingCallWatcher(QDBusConnection::sessionBus().asyncCall(get, 3000), ctx);
    QObject::connect(w, &QDBusPendingCallWatcher::finished, ctx, [w, done] {
        w->deleteLater();
        if (w->isError()) return;
        QVariant v = w->reply().arguments().value(0);
        if (v.canConvert<QDBusVariant>()) v = qvariant_cast<QDBusVariant>(v).variant();
        done(v);
    });
}

void ShellManager::virtualDesktop(bool create)
{
    auto vdmCall = [](const QString &method, const QVariantList &args) {
        QDBusMessage m = QDBusMessage::createMethodCall(QStringLiteral("org.kde.KWin"), QStringLiteral("/VirtualDesktopManager"),
                                                        QStringLiteral("org.kde.KWin.VirtualDesktopManager"), method);
        m.setArguments(args);
        QDBusConnection::sessionBus().asyncCall(m);
    };
    kwinVdmProperty(this, QStringLiteral("count"), [this, create, vdmCall](const QVariant &c) {
        const uint count = c.toUInt();
        if (create) {
            vdmCall(QStringLiteral("createDesktop"), {count, tr("Desktop %1").arg(count + 1)});
            QTimer::singleShot(150, this, [] {
                QDBusMessage set = QDBusMessage::createMethodCall(QStringLiteral("org.kde.KWin"), QStringLiteral("/KWin"),
                                                                  QStringLiteral("org.kde.KWin"), QStringLiteral("setCurrentDesktop"));
                // the new desktop is the last one
                kwinVdmProperty(qApp, QStringLiteral("count"), [set](const QVariant &n) mutable {
                    set << int(n.toUInt());
                    QDBusConnection::sessionBus().asyncCall(set);
                });
            });
        } else if (count > 1) {
            kwinVdmProperty(this, QStringLiteral("current"), [vdmCall](const QVariant &cur) {
                vdmCall(QStringLiteral("removeDesktop"), {cur.toString()});
            });
        }
    });
}
void ShellManager::toggleQuickSettings() { setOpenPanel(m_openPanel == QLatin1String("quick") ? QString() : QStringLiteral("quick")); }
void ShellManager::toggleNotifications() { setOpenPanel(m_openPanel == QLatin1String("notifications") ? QString() : QStringLiteral("notifications")); }
void ShellManager::closePanels() { setOpenPanel({}); }

QString ShellManager::status()
{
    // Used by tests/desktop: proves the shell is up and its surfaces exist.
    int surfaces = 0;
    for (const auto &list : std::as_const(m_perScreen))
        for (const auto &w : list) if (w && w->isVisible()) ++surfaces;
    // Window list and workspaces come from KWin's restricted protocols; report
    // whether KWin granted them, and what they currently contain.
    QString wm = QStringLiteral("n/a");
    if (m_tasks) {
        QStringList apps;
        QMetaObject::invokeMethod(m_tasks, "runningAppIds", Q_RETURN_ARG(QStringList, apps));
        wm = QStringLiteral("%1 windows=%2 apps=%3")
                 .arg(m_tasks->property("available").toBool() ? QStringLiteral("granted") : QStringLiteral("DENIED"))
                 .arg(m_tasks->property("count").toInt())
                 .arg(apps.isEmpty() ? QStringLiteral("-") : apps.join(u','));
    }
    return QStringLiteral("ok screens=%1 surfaces=%2 panel=%3 wm=%4").arg(m_perScreen.size()).arg(surfaces)
        .arg(m_openPanel.isEmpty() ? QStringLiteral("none") : m_openPanel, wm);
}

void ShellManager::markIntroPlayed()
{
    if (m_introPlayed) return;
    m_introPlayed = true;
    // Remember for this login session, so a restarted shell does not replay the intro.
    QFile flag(qEnvironmentVariable("XDG_RUNTIME_DIR", QStringLiteral("/tmp")) + QStringLiteral("/riven-intro-played"));
    flag.open(QIODevice::WriteOnly);
    Q_EMIT introPlayedChanged();
}

void ShellManager::playSound(const QString &name)
{
    if (!m_settings->value(QStringLiteral("sounds")).toBool())
        return;
    static const QRegularExpression safe(QStringLiteral("^[a-z0-9-]+$"));
    if (!safe.match(name).hasMatch())
        return;
    // Add-ons: one sound can be muted on its own; a sound pack plays the same event in another timbre.
    if (m_settings->value(QStringLiteral("mutedSounds")).toStringList().contains(name))
        return;
    const QString pack = m_settings->value(QStringLiteral("soundPack")).toString();
    QString file = QStringLiteral("/usr/share/sounds/riven/%1.wav").arg(name);
    if (safe.match(pack).hasMatch() && QFile::exists(QStringLiteral("/usr/share/sounds/riven/%1/%2.wav").arg(pack, name)))
        file = QStringLiteral("/usr/share/sounds/riven/%1/%2.wav").arg(pack, name);
    if (QFile::exists(file))
        riven::run(this, QStringLiteral("pw-play"), {QStringLiteral("--volume"), QStringLiteral("0.6"), file});
}

void ShellManager::logout()
{
    playSound(QStringLiteral("logout"));
    // Exit code 0 tells riven-session to end the session (it restarts the shell on crashes).
    QTimer::singleShot(350, qApp, [] { qApp->exit(0); });
}

void ShellManager::openControlCenter(const QString &page)
{
    closePanels();
    // The Control Center is preloaded at sign-in: ask it directly (instant); start it if it is not running.
    // Asynchronous: the shell never waits on the bus (it used to ask the bus daemon first, synchronously).
    auto start = [page] {
        QStringList args;
        if (!page.isEmpty()) args << QStringLiteral("--page") << page;
        QProcess::startDetached(QStringLiteral("riven-control"), args);
    };
    const QString service = QStringLiteral("org.riven.ControlCenter");
    QDBusConnection bus = QDBusConnection::sessionBus();
    if (!bus.isConnected()) { start(); return; }
    QDBusMessage call = QDBusMessage::createMethodCall(service, QStringLiteral("/ControlCenter"), service, QStringLiteral("ShowPage"));
    call << page;
    call.setAutoStartService(false);
    auto *w = new QDBusPendingCallWatcher(bus.asyncCall(call, 3000), this);
    connect(w, &QDBusPendingCallWatcher::finished, this, [w, start] {
        w->deleteLater();
        if (w->isError()) start();   // not running (or not answering): start it
    });
}

void ShellManager::screenshot(bool fullScreen)
{
    closePanels();
    // Flameshot is the Snipping Tool (org.riven.snipping), always through riven-snip: it makes Flameshot
    // capture on this session (xdg-desktop-portal-kde), saves to Pictures/Screenshots and copies the shot.
    // Spectacle only if Flameshot was removed.
    static const QString snip = QStringLiteral("/usr/lib/riven/riven-snip");
    const bool flameshot = QFileInfo(snip).isExecutable() && !QStandardPaths::findExecutable(QStringLiteral("flameshot")).isEmpty();
    QTimer::singleShot(250, this, [flameshot, fullScreen] {
        if (flameshot)
            QProcess::startDetached(snip, {fullScreen ? QStringLiteral("full") : QStringLiteral("region")});
        else
            QProcess::startDetached(QStringLiteral("spectacle"), {fullScreen ? QStringLiteral("--fullscreen") : QStringLiteral("--region")});
    });
}

void ShellManager::setupShortcuts()
{
    auto add = [this](const char *id, const QString &text, const QList<QKeySequence> &keys, std::function<void()> fn) {
        auto *a = new QAction(text, this);
        a->setObjectName(QLatin1String(id));
        a->setProperty("componentName", QStringLiteral("riven-shell"));
        KGlobalAccel::self()->setDefaultShortcut(a, keys);
        KGlobalAccel::self()->setShortcut(a, keys);
        connect(a, &QAction::triggered, this, fn);
    };
    // The Windows key alone is a regular global shortcut in KWin 6 (Plasma registers
    // its launcher the same way); kwinrc [ModifierOnlyShortcuts] alone is not enough.
    add("launcher-search", tr("Search, then start menu (press again)"), {QKeySequence(Qt::Key_Meta)}, [this] { toggleLauncher(); });
    // Windows-style keys
    add("search", tr("Search"), {QKeySequence(Qt::META | Qt::Key_S)}, [this] {
        if (m_openPanel == QLatin1String("launcher")) closePanels(); else openLauncher(false); });
    add("run", tr("Run a command"), {QKeySequence(Qt::META | Qt::Key_R)}, [this] { openLauncher(false, QStringLiteral(">")); });
    add("start-menu", tr("Start menu"), {QKeySequence(Qt::META | Qt::Key_X)}, [this] {
        if (m_openPanel == QLatin1String("launcher") && m_launcherFull) closePanels(); else openLauncher(true); });
    add("screenshot-area", tr("Screenshot of an area"), {QKeySequence(Qt::META | Qt::SHIFT | Qt::Key_S)}, [this] { screenshot(); });
    // Alt tapped on its own: the window under the pointer follows the mouse until you click (KWin script
    // riven-altmove). A plain global shortcut like the Windows key; Alt inside combinations is unaffected.
    add("move-window", tr("Move the window under the pointer (tap Alt)"), {QKeySequence(Qt::Key_Alt)},
        [this] { invokeKWinShortcut(QStringLiteral("RIVEN Move Window Under Pointer")); });
    add("task-manager", tr("Task Manager"), {QKeySequence(Qt::CTRL | Qt::SHIFT | Qt::Key_Escape)}, [this] { openControlCenter(QStringLiteral("processes")); });
    add("desktop-new", tr("New desktop"), {QKeySequence(Qt::META | Qt::CTRL | Qt::Key_D)}, [this] { virtualDesktop(true); });
    add("desktop-close", tr("Close this desktop"), {QKeySequence(Qt::META | Qt::CTRL | Qt::Key_F4)}, [this] { virtualDesktop(false); });
    for (int n = 1; n <= 9; ++n)
        add(QStringLiteral("dock-app-%1").arg(n).toLatin1().constData(), tr("Open app %1 in the dock").arg(n),
            {QKeySequence(Qt::META | (Qt::Key_0 + n))}, [this, n] { closePanels(); Q_EMIT dockSlotRequested(n); });
    add("quick-settings", tr("Quick settings"), {QKeySequence(Qt::META | Qt::Key_A)}, [this] { toggleQuickSettings(); });
    add("notifications", tr("Notification center"), {QKeySequence(Qt::META | Qt::Key_N)}, [this] { toggleNotifications(); });
    add("control-center", tr("Control Center"), {QKeySequence(Qt::META | Qt::Key_I)}, [this] { openControlCenter(); });
    add("files", tr("Files"), {QKeySequence(Qt::META | Qt::Key_E)}, [] { QProcess::startDetached(QStringLiteral("dolphin"), {}); });
    add("terminal", tr("Terminal"), {QKeySequence(Qt::CTRL | Qt::ALT | Qt::Key_T)}, [] { QProcess::startDetached(QStringLiteral("konsole"), {}); });
    add("lock", tr("Lock screen"), {QKeySequence(Qt::META | Qt::Key_L)}, [this] { riven::run(this, QStringLiteral("loginctl"), {QStringLiteral("lock-session")}); });
    add("screenshot", tr("Screenshot"), {QKeySequence(Qt::Key_Print)}, [this] { screenshot(); });
    // Whole screen, as Windows' Win+PrtScn (Spectacle's own Shift+Print / Win+Print are switched off in kwin-windows.ini).
    add("screenshot-full", tr("Screenshot of the whole screen"), {QKeySequence(Qt::SHIFT | Qt::Key_Print), QKeySequence(Qt::META | Qt::Key_Print)},
        [this] { screenshot(true); });
    add("snap-layouts", tr("Snap layouts"), {QKeySequence(Qt::META | Qt::Key_Z)},
        [this] { setOpenPanel(m_openPanel == QLatin1String("snap") ? QString() : QStringLiteral("snap")); });
    add("emoji", tr("Emoji"), {QKeySequence(Qt::META | Qt::Key_Period), QKeySequence(Qt::META | Qt::Key_Semicolon)},
        [this] { setOpenPanel(m_openPanel == QLatin1String("emoji") ? QString() : QStringLiteral("emoji")); });
    add("clipboard", tr("Clipboard history"), {QKeySequence(Qt::META | Qt::Key_V)},
        [this] { setOpenPanel(m_openPanel == QLatin1String("clipboard") ? QString() : QStringLiteral("clipboard")); });
    // Twice within two seconds, so it cannot happen by accident.
    add("panic", tr("Panic button (press twice)"), {QKeySequence(Qt::META | Qt::SHIFT | Qt::Key_Escape)}, [this] {
        static qint64 last = 0;
        const qint64 now = QDateTime::currentMSecsSinceEpoch();
        if (now - last < 2000) { last = 0; panic(); } else last = now;
    });
}

void ShellManager::configureLayer(QQuickWindow *window, const QVariantMap &cfg)
{
    if (!window) return;
    LSWindow *ls = LSWindow::get(window);
    using A = LSWindow::Anchor;
    if (cfg.contains(QStringLiteral("edge"))) {
        const QString e = cfg.value(QStringLiteral("edge")).toString();
        // single edges, plus corners and "top-center" for the notification position add-on
        static const QHash<QString, int> corners{{QStringLiteral("top-right"), A::AnchorTop | A::AnchorRight}, {QStringLiteral("top-left"), A::AnchorTop | A::AnchorLeft},
                                                  {QStringLiteral("bottom-right"), A::AnchorBottom | A::AnchorRight}, {QStringLiteral("bottom-left"), A::AnchorBottom | A::AnchorLeft},
                                                  {QStringLiteral("top-center"), A::AnchorTop}};
        if (corners.contains(e)) ls->setAnchors(LSWindow::Anchors(corners.value(e)));
        else ls->setAnchors(LSWindow::Anchors(e == QLatin1String("left") ? A::AnchorLeft : e == QLatin1String("right") ? A::AnchorRight
                                         : e == QLatin1String("top") ? A::AnchorTop : A::AnchorBottom));
    }
    if (cfg.contains(QStringLiteral("exclusiveZone")))
        ls->setExclusiveZone(cfg.value(QStringLiteral("exclusiveZone")).toInt());
    if (cfg.contains(QStringLiteral("margins"))) {
        const QVariantList m = cfg.value(QStringLiteral("margins")).toList();
        if (m.size() == 4)
            ls->setMargins(QMargins(m[0].toInt(), m[1].toInt(), m[2].toInt(), m[3].toInt()));
    }
}

QString ShellManager::userName() const
{
    const struct passwd *pw = getpwuid(getuid());
    return pw ? QString::fromLocal8Bit(pw->pw_name) : qEnvironmentVariable("USER");
}

QString ShellManager::userFullName() const
{
    const struct passwd *pw = getpwuid(getuid());
    return pw && pw->pw_gecos ? QString::fromLocal8Bit(pw->pw_gecos).section(u',', 0, 0) : QString();
}

QString ShellManager::hostName() const { return QSysInfo::machineHostName(); }

void ShellManager::runInTerminal(const QString &command)
{
    if (command.trimmed().isEmpty())
        return;
    QProcess::startDetached(QStringLiteral("konsole"), {QStringLiteral("--hold"), QStringLiteral("-e"), QStringLiteral("/bin/bash"),
                                                        QStringLiteral("-lc"), command});
    closePanels();
}
