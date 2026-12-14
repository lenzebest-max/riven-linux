// RIVEN Clock: world clocks with day and night, alarms that ring even when Clock is closed,
// a timer and a stopwatch.
#include <QGuiApplication>
#include <QQuickWindow>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QtQml/qqmlextensionplugin.h>
#include <qqml.h>
#include "settings.h"
#include "iconprovider.h"
#include "clockbackend.h"

Q_IMPORT_QML_PLUGIN(Riven_UIPlugin)

int main(int argc, char **argv)
{
    // Crisp text: the platform font rasteriser (hinted, subpixel-positioned) instead of Qt Quick's
    // distance-field text, which looks soft at the small sizes the shell uses.
    QQuickWindow::setTextRenderType(QQuickWindow::NativeTextRendering);
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("riven-clock"));
    app.setApplicationDisplayName(QStringLiteral("Clock"));
    app.setOrganizationName(QStringLiteral("RIVEN"));
    app.setDesktopFileName(QStringLiteral("org.riven.clock"));
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("clock")));
    QQuickStyle::setStyle(QStringLiteral("Basic"));
    if (QIcon::themeName().isEmpty() || QIcon::themeName() == QLatin1String("hicolor"))
        QIcon::setThemeName(QStringLiteral("Papirus-Dark"));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Settings", new RivenSettings(&app));
    qmlRegisterSingletonInstance("Riven.Clock.Backend", 1, 0, "Clock", new ClockBackend(&app));
    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("icon"), new IconProvider);
    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app, [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("Riven.Clock", "Main");
    return app.exec();
}
