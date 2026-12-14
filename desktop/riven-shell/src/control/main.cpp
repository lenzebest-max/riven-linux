// RIVEN Control Center — one place for settings, hardware, Task Manager,
// services and appearance. Every control changes the real system.
#include "apps.h"
#include "backends.h"
#include "security.h"
#include "games.h"
#include "privacy.h"
#include "move.h"
#include "systemtools.h"
#include "addons.h"
#include "controls.h"
#include "iconprovider.h"
#include "media.h"
#include "settings.h"
#include "systemstats.h"

#include <QCommandLineParser>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QGuiApplication>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickStyle>
#include <QQuickWindow>
#include <QTimer>
#include <QWindow>
#include <QThread>
#include <QtQml/qqmlextensionplugin.h>
#include <qqml.h>

Q_IMPORT_QML_PLUGIN(Riven_UIPlugin)

// One Control Center at a time. Opening it again (dock, launcher, a settings shortcut) asks
// the running one to show the requested page instead of starting a second process, which
// would run a second set of network/audio monitors and polling timers.
class ControlCenterService : public QObject {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.riven.ControlCenter")
public:
    explicit ControlCenterService(QQmlApplicationEngine *engine) : QObject(engine), m_engine(engine) {}
public Q_SLOTS:
    Q_SCRIPTABLE void ShowPage(const QString &page)
    {
        const auto roots = m_engine->rootObjects();
        if (roots.isEmpty()) return;
        QObject *root = roots.constFirst();
        if (!page.isEmpty()) QMetaObject::invokeMethod(root, "openPage", Q_ARG(QVariant, page));
        if (page == QLatin1String("store")) return;        // the Store opened its own window
        if (auto *w = qobject_cast<QQuickWindow *>(root)) { w->show(); w->raise(); w->requestActivate(); }
    }
private:
    QQmlApplicationEngine *m_engine;
};

int main(int argc, char **argv)
{
    // Crisp text: the platform font rasteriser (hinted, subpixel-positioned) instead of Qt Quick's
    // distance-field text, which looks soft at the small sizes the shell uses.
    QQuickWindow::setTextRenderType(QQuickWindow::NativeTextRendering);
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("riven-control"));
    app.setApplicationDisplayName(QStringLiteral("Control Center"));
    app.setOrganizationName(QStringLiteral("RIVEN"));
    app.setApplicationVersion(QStringLiteral(RIVEN_VERSION));
    app.setDesktopFileName(QStringLiteral("org.riven.control"));
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("riven")));
    QQuickStyle::setStyle(QStringLiteral("Basic"));

    QCommandLineParser cli;
    cli.addHelpOption();
    cli.addVersionOption();
    QCommandLineOption page(QStringLiteral("page"), QStringLiteral("Open a page (system, appearance, display, sound, network, bluetooth, power, processes, storage, services, environments)."), QStringLiteral("page"));
    cli.addOption(page);
    QCommandLineOption background(QStringLiteral("background"), QStringLiteral("Load without showing a window (preloaded at sign-in, opens instantly)."));
    cli.addOption(background);
    cli.process(app);

    QDBusConnection bus = QDBusConnection::sessionBus();
    const QString service = QStringLiteral("org.riven.ControlCenter");
    if (bus.isConnected() && !bus.registerService(service)) {
        if (cli.isSet(background)) return 0;   // already loaded
        QDBusMessage call = QDBusMessage::createMethodCall(service, QStringLiteral("/ControlCenter"), service, QStringLiteral("ShowPage"));
        call << cli.value(page);
        const QDBusMessage reply = bus.call(call, QDBus::Block, 3000);
        if (reply.type() == QDBusMessage::ReplyMessage)
            return 0;  // the running Control Center took over
        // No answer (it is just closing): start normally once the name is free.
        for (int i = 0; i < 20 && !bus.registerService(service); ++i) QThread::msleep(100);
    }

    if (QIcon::themeName().isEmpty() || QIcon::themeName() == QLatin1String("hicolor"))
        QIcon::setThemeName(QStringLiteral("Papirus-Dark"));

    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("icon"), new IconProvider);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Settings", new RivenSettings(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Apps", new AppModel(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Stats", new SystemStats(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Audio", new AudioControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Network", new NetworkControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Bluetooth", new BluetoothControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Power", new PowerControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Media", new MediaControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Processes", new ProcessModel(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Displays", new DisplayControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Storage", new StorageInfo(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Services", new ServiceList(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Recovery", new RecoveryControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Security", new SecurityControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Games", new GamesControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Privacy", new PrivacyControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Move", new MoveControl(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "System", new SystemTools(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Addons", new AddonsControl(&app));
    engine.rootContext()->setContextProperty(QStringLiteral("initialPage"), cli.value(page));
    engine.rootContext()->setContextProperty(QStringLiteral("startHidden"), cli.isSet(background));
    app.setQuitOnLastWindowClosed(false);       // closing hides the window; the next open is instant

    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app, [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("Riven.Control", "Main");
    if (bus.isConnected())
        bus.registerObject(QStringLiteral("/ControlCenter"), new ControlCenterService(&engine), QDBusConnection::ExportScriptableSlots);
    // Test hook: RIVEN_SHOT=/dir [RIVEN_SHOT_SIZE=WxH] [RIVEN_SHOT_DELAY=ms] saves every visible window as a PNG, then quits.
    if (qEnvironmentVariableIsSet("RIVEN_SHOT")) {
        const QString dir = qEnvironmentVariable("RIVEN_SHOT");
        const QStringList wh = qEnvironmentVariable("RIVEN_SHOT_SIZE").split(u'x');
        QTimer::singleShot(qEnvironmentVariableIntValue("RIVEN_SHOT_DELAY") > 0 ? qEnvironmentVariableIntValue("RIVEN_SHOT_DELAY") : 5000, &app, [dir, wh] {
            int n = 0;
            for (QWindow *w : QGuiApplication::topLevelWindows())
                if (auto *q = qobject_cast<QQuickWindow *>(w); q && q->isVisible()) {
                    if (wh.size() == 2) q->resize(wh[0].toInt(), wh[1].toInt());
                    QCoreApplication::processEvents();
                    q->grabWindow().save(dir + QStringLiteral("/shot-%1.png").arg(n++));
                }
            QCoreApplication::quit();
        });
    }
    return app.exec();
}

#include "main.moc"
