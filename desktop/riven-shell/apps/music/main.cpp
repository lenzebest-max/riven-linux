// RIVEN Music: library player with album covers, synced lyrics (.lrc) and MPRIS.
#include <QGuiApplication>
#include <QQuickWindow>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QtQml/qqmlextensionplugin.h>
#include <qqml.h>
#include "settings.h"
#include "iconprovider.h"
#include "library.h"
#include "mpris.h"

Q_IMPORT_QML_PLUGIN(Riven_UIPlugin)

int main(int argc, char **argv)
{
    // Crisp text: the platform font rasteriser (hinted, subpixel-positioned) instead of Qt Quick's
    // distance-field text, which looks soft at the small sizes the shell uses.
    QQuickWindow::setTextRenderType(QQuickWindow::NativeTextRendering);
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("riven-music"));
    app.setApplicationDisplayName(QStringLiteral("Music"));
    app.setOrganizationName(QStringLiteral("RIVEN"));
    app.setDesktopFileName(QStringLiteral("org.riven.music"));
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("audio-x-generic")));
    QQuickStyle::setStyle(QStringLiteral("Basic"));
    if (QIcon::themeName().isEmpty() || QIcon::themeName() == QLatin1String("hicolor"))
        QIcon::setThemeName(QStringLiteral("Papirus-Dark"));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Settings", new RivenSettings(&app));
    qmlRegisterSingletonInstance("Riven.Music.Backend", 1, 0, "Library", new MusicLibrary(&app));
    qmlRegisterSingletonInstance("Riven.Music.Backend", 1, 0, "Mpris", new MprisBridge(&app));
    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("icon"), new IconProvider);
    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app, [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("Riven.Music", "Main");
    return app.exec();
}
