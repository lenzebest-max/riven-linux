// RIVEN Cyber Lab: learn security hands-on. Guided missions against safe practice targets that run
// only on this computer (127.0.0.1), the Security Toolkit in Kali-style categories, and cheat sheets.
#include <QGuiApplication>
#include <QQuickWindow>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickStyle>
#include <QtQml/qqmlextensionplugin.h>
#include <qqml.h>
#include "settings.h"
#include "iconprovider.h"
#include "labbackend.h"

Q_IMPORT_QML_PLUGIN(Riven_UIPlugin)

int main(int argc, char **argv)
{
    // Crisp text: the platform font rasteriser instead of Qt Quick's distance-field text.
    QQuickWindow::setTextRenderType(QQuickWindow::NativeTextRendering);
    QGuiApplication app(argc, argv);
    app.setApplicationName(QStringLiteral("riven-cyberlab"));
    app.setApplicationDisplayName(QStringLiteral("Cyber Lab"));
    app.setOrganizationName(QStringLiteral("RIVEN"));
    app.setDesktopFileName(QStringLiteral("org.riven.cyberlab"));
    app.setWindowIcon(QIcon::fromTheme(QStringLiteral("riven-cyberlab")));
    QQuickStyle::setStyle(QStringLiteral("Basic"));
    if (QIcon::themeName().isEmpty() || QIcon::themeName() == QLatin1String("hicolor"))
        QIcon::setThemeName(QStringLiteral("Papirus-Dark"));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Settings", new RivenSettings(&app));
    qmlRegisterSingletonInstance("Riven.CyberLab.Backend", 1, 0, "Lab", new LabBackend(&app));
    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("icon"), new IconProvider);
    QObject::connect(&engine, &QQmlApplicationEngine::objectCreationFailed, &app, [] { QCoreApplication::exit(1); }, Qt::QueuedConnection);
    engine.loadFromModule("Riven.CyberLab", "Main");
    return app.exec();
}
