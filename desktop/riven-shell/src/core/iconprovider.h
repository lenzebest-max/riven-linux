#pragma once
// image://icon/<name> — freedesktop icon theme lookup (Papirus-Dark, then hicolor),
// absolute paths, and the window icons KWin sends (image://icon/window/<uuid>, set by Tasks).
#include <QBuffer>
#include <QCache>
#include <QDir>
#include <QFileInfo>
#include <QImageReader>
#include <QRegularExpression>
#include <QUrl>
#include "lineicons.h"
#include <QHash>
#include <QIcon>
#include <QMutex>
#include <QQuickImageProvider>

class IconProvider : public QQuickImageProvider {
public:
    IconProvider() : QQuickImageProvider(QQuickImageProvider::Pixmap) { ensureThemePaths(); }

    // Qt only looks for icon themes where its platform theme says. Without the KDE/GNOME platform
    // theme (offscreen renders, a bare Wayland start, a broken plasma-integration) that is just ":/icons"
    // and every app icon came out blank. Add the freedesktop folders - and Flatpak's exports, so Store
    // apps get their icons too - whenever they are missing.
    static void ensureThemePaths()
    {
        QStringList paths = QIcon::themeSearchPaths();
        const QString home = QDir::homePath();
        const QString dataHome = qEnvironmentVariable("XDG_DATA_HOME", home + QStringLiteral("/.local/share"));
        QStringList want{dataHome + QStringLiteral("/icons"), home + QStringLiteral("/.icons")};
        for (const QString &d : qEnvironmentVariable("XDG_DATA_DIRS", QStringLiteral("/usr/local/share:/usr/share")).split(u':', Qt::SkipEmptyParts))
            want << d + QStringLiteral("/icons");
        want << QStringLiteral("/usr/share/icons") << dataHome + QStringLiteral("/flatpak/exports/share/icons")
             << QStringLiteral("/var/lib/flatpak/exports/share/icons");
        bool changed = false;
        for (const QString &p : std::as_const(want)) {
            if (!paths.contains(p) && !paths.contains(p + u'/') && QFileInfo(p).isDir()) {
                paths << p;
                changed = true;
            }
        }
        if (changed)
            QIcon::setThemeSearchPaths(paths);
        // Icons with no theme at all (some Debian packages) live in /usr/share/pixmaps.
        QStringList fallback = QIcon::fallbackSearchPaths();
        if (!fallback.contains(QStringLiteral("/usr/share/pixmaps")) && QFileInfo(QStringLiteral("/usr/share/pixmaps")).isDir())
            QIcon::setFallbackSearchPaths(fallback << QStringLiteral("/usr/share/pixmaps"));
    }

    // A Pixmap provider runs on the GUI thread (QML's asynchronous: true does not apply to it), and
    // QIcon's theme lookup must stay there (KWayland resolves window icons with it on that thread).
    // So every themed or line icon is rendered once per size and kept: opening the launcher again,
    // or the dock rebuilding, takes a cache hit instead of an SVG render per icon on the UI thread.
    QPixmap requestPixmap(const QString &id, QSize *size, const QSize &requested) override
    {
        const QSize want = requested.isValid() && requested.width() > 0 ? requested : QSize(64, 64);
        const QString name = QUrl::fromPercentEncoding(id.toUtf8());
        const bool cacheable = !name.startsWith(QLatin1String("window/")) && !name.startsWith(u'/');
        const QString key = name + u'@' + QString::number(want.width()) + u'x' + QString::number(want.height());
        if (cacheable) {
            if (const QPixmap *hit = s_cache.object(key)) {
                if (size) *size = hit->size();
                return *hit;
            }
        }
        bool fallback = false;
        QPixmap pm = render(name, want, &fallback);
        // Fallback images are not kept: an app's icon installed later (e.g. from the Store) shows up.
        if (cacheable && !fallback && !pm.isNull())
            s_cache.insert(key, new QPixmap(pm), qMax(1, int(pm.width() * pm.height() * 4 / 1024)));
        if (size) *size = pm.size();
        return pm;
    }

    static void setWindowIcon(const QString &uuid, const QIcon &icon)
    {
        QMutexLocker l(&s_mutex);
        s_windowIcons.insert(uuid, icon);
    }
    static void removeWindowIcon(const QString &uuid)
    {
        QMutexLocker l(&s_mutex);
        s_windowIcons.remove(uuid);
    }

private:
    static QPixmap render(const QString &name, const QSize &want, bool *fallback)
    {
        QIcon icon;
        // image://icon/line/<name>/<rrggbb>: RIVEN's own line icons (the Prime set), one colour.
        if (name.startsWith(QLatin1String("line/"))) {
            const QStringList parts = name.split(u'/');
            const QString body = rivenLineIcons().value(parts.value(1), rivenLineIcons().value(QStringLiteral("hex")));
            QString color = parts.value(2, QStringLiteral("E8E5F0"));
            static const QRegularExpression hex(QStringLiteral("^[0-9A-Fa-f]{6}$"));
            if (!hex.match(color).hasMatch()) color = QStringLiteral("E8E5F0");
            const QByteArray svg = QStringLiteral(
                "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#%1\" "
                "stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\">%2</svg>").arg(color, body).toUtf8();
            QBuffer buf;
            buf.setData(svg);
            buf.open(QIODevice::ReadOnly);
            QImageReader reader(&buf, "svg");
            reader.setScaledSize(want);
            return QPixmap::fromImage(reader.read());
        }
        if (name.startsWith(QLatin1String("window/"))) {
            QMutexLocker l(&s_mutex);
            icon = s_windowIcons.value(name.mid(7));
        } else if (name.startsWith(u'/') && QFileInfo::exists(name)) {
            icon = QIcon(name);
        } else {
            icon = QIcon::fromTheme(name);
            if (icon.isNull() && name.contains(u'.'))
                icon = QIcon::fromTheme(name.section(u'.', -1).toLower());
        }
        if (icon.isNull()) {
            *fallback = true;
            icon = QIcon::fromTheme(QStringLiteral("application-x-executable"));
        }
        return icon.pixmap(want);
    }

    static inline QMutex s_mutex;
    static inline QHash<QString, QIcon> s_windowIcons;
    // ~24 MB at most (cost in KB): every app icon at the dock and launcher sizes fits several times over.
    static inline QCache<QString, QPixmap> s_cache{24 * 1024};
};
