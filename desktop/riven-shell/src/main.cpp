// RIVEN Shell — the RIVEN desktop: living wallpaper, widgets, dock/taskbar,
// launcher, quick settings and notifications, on KWin (Wayland).
#include <QDBusConnection>
#include "animationdriver.h"
#include "blur.h"
#include "clipboard.h"
#include "audiobars.h"
#include "launcherextras.h"
#include "controls.h"
#include "iconprovider.h"
#include "notifications.h"
#include "settings.h"
#include "shellmanager.h"
#include "systemstats.h"
#include "tasks.h"
#include "workspaces.h"
#include "apps.h"
#include "media.h"
#include "search.h"

#include <KGlobalAccel>
#include <QAction>
#include <QCommandLineParser>
#include <QGuiApplication>
#include <QIcon>
#include <QQmlApplicationEngine>
#include <QQuickItem>
#include <QQuickWindow>
#include <QStorageInfo>
#include <QTimer>
#include <qqml.h>
#include <QtQml/qqmlextensionplugin.h>

Q_IMPORT_QML_PLUGIN(Riven_UIPlugin)
#include <QDir>
#include <QFontDatabase>
#include <QImage>
#include <QPainter>
#include <QQmlComponent>
#include <QElapsedTimer>
#include <QFile>
#include <QScreen>
#include <QVariantAnimation>
#include <atomic>
#include <functional>
#include <memory>

// Process clock for the perf probe (started first thing in main).
static QElapsedTimer s_clock;

// Perf probe (RIVEN_PERF=1 together with the RIVEN_SHOT hook, run by .superpowers/tools/shell-perf-run.sh).
// Measures, on the offscreen surfaces: frames each surface renders while nothing changes (should be 0), the
// time a panel takes from "open" to its first frame, frames during its opening, the longest stall of the GUI
// thread (input lag), the cost of one Settings.set() with the whole shell loaded, and launcher typing.
// Writes perf.txt into the RIVEN_SHOT folder and prints each line as "perf: ...".
struct PerfSurface {
    QString type;
    QQuickWindow *win = nullptr;
    std::shared_ptr<std::atomic<int>> frames = std::make_shared<std::atomic<int>>(0);
    std::shared_ptr<std::atomic<qint64>> first = std::make_shared<std::atomic<qint64>>(-1);
};
static void runPerf(ShellManager *shell, RivenSettings *settings, const QList<PerfSurface> &surfaces, const QString &dir)
{
    auto out = std::make_shared<QStringList>();
    auto log = [out](const QString &line) { qInfo().noquote() << "perf:" << line; *out << line; };
    for (const PerfSurface &s : surfaces) {
        if (FramePacedAnimationDriver::instance()) FramePacedAnimationDriver::instance()->watch(s.win);
        auto frames = s.frames; auto first = s.first;
        QObject::connect(s.win, &QQuickWindow::frameSwapped, s.win, [frames, first] {
            frames->fetch_add(1);
            qint64 expected = -1;
            first->compare_exchange_strong(expected, s_clock.elapsed());
        }, Qt::DirectConnection);
    }
    // GUI-thread stall monitor: the longest gap between 2 ms ticks.
    auto lastTick = std::make_shared<qint64>(s_clock.elapsed());
    auto maxGap = std::make_shared<qint64>(0);
    auto *tick = new QTimer(qApp);
    tick->setTimerType(Qt::PreciseTimer);
    tick->setInterval(2);
    QObject::connect(tick, &QTimer::timeout, qApp, [lastTick, maxGap] {
        const qint64 n = s_clock.elapsed();
        *maxGap = qMax(*maxGap, n - *lastTick);
        *lastTick = n;
    });
    tick->start();
    auto reset = [surfaces, lastTick, maxGap] {
        for (const PerfSurface &s : surfaces) { s.frames->store(0); s.first->store(-1); }
        *lastTick = s_clock.elapsed(); *maxGap = 0;
        if (FramePacedAnimationDriver::instance()) FramePacedAnimationDriver::instance()->takeStats();
    };
    auto pacing = [] {
        return FramePacedAnimationDriver::instance() ? QStringLiteral(" | animation clock: ") + FramePacedAnimationDriver::instance()->takeStats()
                                                     : QStringLiteral(" | animation clock: Qt's");
    };
    auto frameReport = [surfaces](const QString &skip = {}) {
        QStringList parts;
        for (const PerfSurface &s : surfaces)
            if (s.type != skip && (s.frames->load() > 0 || s.win->isVisible()))
                parts << QStringLiteral("%1=%2").arg(s.type).arg(s.frames->load());
        return parts.join(u' ');
    };
    auto find = [surfaces](const QString &type) -> const PerfSurface * {
        for (const PerfSurface &s : surfaces) if (s.type == type) return &s;
        return nullptr;
    };
    // Frame pacing: a linear probe animation (its current time = the animation clock) is read each time the
    // opening panel prepares a frame. Smooth = the clock moves by one display period on every frame; a
    // "jump" is a frame that moved two or more periods, a "repeat" one that did not move at all.
    auto probe = std::make_shared<QVariantAnimation>();
    probe->setStartValue(0.0); probe->setEndValue(1e6); probe->setDuration(1000000);
    auto samples = std::make_shared<QList<int>>();
    auto pacingConn = std::make_shared<QMetaObject::Connection>();
    auto startPacing = [probe, samples, pacingConn](QQuickWindow *w) {
        samples->clear();
        probe->stop(); probe->start();
        QObject::disconnect(*pacingConn);
        *pacingConn = QObject::connect(w, &QQuickWindow::afterAnimating, w, [probe, samples] { samples->append(probe->currentTime()); }, Qt::DirectConnection);
    };
    auto pacingReport = [probe, samples, pacingConn](QQuickWindow *w) {
        QObject::disconnect(*pacingConn);
        probe->stop();
        const double period = 1000.0 / ((w && w->screen() && w->screen()->refreshRate() >= 20) ? w->screen()->refreshRate() : 60.0);
        QList<int> d;
        for (int i = 1; i < samples->size(); ++i) d << samples->at(i) - samples->at(i - 1);
        if (d.size() < 3) return QStringLiteral("pacing: too few frames (%1)").arg(d.size());
        double sum = 0; int jumps = 0, repeats = 0, lo = d.first(), hi = d.first();
        for (int v : d) { sum += v; lo = qMin(lo, v); hi = qMax(hi, v); if (v >= 1.5 * period) ++jumps; if (v == 0) ++repeats; }
        return QStringLiteral("pacing: %1 frames, clock step %2..%3 ms (avg %4, period %5), jumps %6, repeats %7")
            .arg(d.size()).arg(lo).arg(hi).arg(sum / d.size(), 0, 'f', 1).arg(period, 0, 'f', 1).arg(jumps).arg(repeats);
    };
    // Steps run one after another; each returns the pause before the next one.
    auto steps = std::make_shared<QList<std::function<int()>>>();
    auto t0 = std::make_shared<qint64>(0);
    // startup
    steps->append([=] {
        QStringList firsts;
        for (const PerfSurface &s : surfaces)
            if (s.first->load() >= 0) firsts << QStringLiteral("%1=%2ms").arg(s.type).arg(s.first->load());
        log(QStringLiteral("startup first frame (since process start): ") + firsts.join(u' '));
        reset();
        return 3000;
    });
    // idle
    steps->append([=] {
        log(QStringLiteral("idle 3s: frames %1 | max GUI stall %2 ms").arg(frameReport()).arg(*maxGap));
        return 10;
    });
    // Settings.set() with everything loaded: every binding on Settings.values re-evaluates.
    steps->append([=] {
        qint64 total = 0, worst = 0;
        for (int i = 0; i < 10; ++i) {
            QElapsedTimer t; t.start();
            settings->set(QStringLiteral("perfProbe"), i + 1);
            const qint64 us = t.nsecsElapsed() / 1000;
            total += us; worst = qMax(worst, us);
        }
        settings->reset(QStringLiteral("perfProbe"));
        log(QStringLiteral("Settings.set: avg %1 us, worst %2 us (10 sets)").arg(total / 10).arg(worst));
        reset();
        return 1000;
    });
    // panels
    const QList<QPair<QString, QString>> panels{{QStringLiteral("launcher-bar"), QStringLiteral("Launcher")},
        {QStringLiteral("launcher"), QStringLiteral("Launcher")}, {QStringLiteral("quick"), QStringLiteral("QuickSettings")},
        {QStringLiteral("notifications"), QStringLiteral("NotificationCenter")}, {QStringLiteral("clipboard"), QStringLiteral("Clipboard")},
        {QStringLiteral("emoji"), QStringLiteral("Clipboard")}, {QStringLiteral("snap"), QStringLiteral("SnapLayouts")}};
    for (int round = 0; round < 2; ++round)    // round 2: opened before (warm caches)
        for (const auto &p : panels) {
            const QString scene = p.first, type = p.second;
            steps->append([=] {
                reset();
                if (const PerfSurface *s = find(type)) startPacing(s->win);
                QElapsedTimer t; t.start();
                *t0 = s_clock.elapsed();
                if (scene == QLatin1String("launcher")) shell->openLauncher(true);
                else if (scene == QLatin1String("launcher-bar")) shell->openLauncher(false);
                else shell->setOpenPanel(scene);
                const qint64 call = t.nsecsElapsed() / 1000;
                log(QStringLiteral("%1 open%2: call %3 ms").arg(scene, round ? QStringLiteral(" (again)") : QString()).arg(call / 1000.0, 0, 'f', 1));
                return 700;
            });
            steps->append([=] {
                const PerfSurface *s = find(type);
                const qint64 first = s ? s->first->load() : -1;
                log(QStringLiteral("  first frame +%1 ms, frames in 700 ms: %2 | others: %3 | max GUI stall %4 ms%5")
                        .arg(first >= 0 ? QString::number(first - *t0) : QStringLiteral("none"))
                        .arg(s ? s->frames->load() : -1).arg(frameReport(type)).arg(*maxGap).arg(pacing()));
                log(QStringLiteral("  ") + pacingReport(s ? s->win : nullptr));
                reset();
                shell->closePanels();
                return 700;
            });
            steps->append([=] {
                log(QStringLiteral("  closed: frames in 700 ms %1 | max GUI stall %2 ms").arg(frameReport()).arg(*maxGap));
                reset();
                return 300;
            });
        }
    // launcher typing: the search runs on every key
    steps->append([=] { shell->openLauncher(false); return 600; });
    const QStringList typed{QStringLiteral("f"), QStringLiteral("fi"), QStringLiteral("fir"), QStringLiteral("fire"),
                            QStringLiteral("firef"), QStringLiteral("se"), QStringLiteral("set"), QStringLiteral("2+2")};
    for (const QString &q : typed)
        steps->append([=] {
            const PerfSurface *s = find(QStringLiteral("Launcher"));
            QObject *input = nullptr;
            if (s) {
                QList<QObject *> stack{s->win->contentItem()};
                while (!stack.isEmpty() && !input) {
                    QObject *o = stack.takeFirst();
                    if (qstrcmp(o->metaObject()->className(), "QQuickTextInput") == 0 && o->property("visible").toBool()) input = o;
                    for (QObject *c : o->children()) stack << c;
                    if (auto *it = qobject_cast<QQuickItem *>(o)) for (QQuickItem *c : it->childItems()) stack << c;
                }
            }
            reset();
            QElapsedTimer t; t.start();
            if (input) input->setProperty("text", q);
            log(QStringLiteral("type \"%1\": %2 ms%3").arg(q).arg(t.nsecsElapsed() / 1e6, 0, 'f', 1).arg(input ? QString() : QStringLiteral(" (no input found)")));
            return 400;
        });
    steps->append([=] {
        log(QStringLiteral("  after typing: max GUI stall %1 ms").arg(*maxGap));
        shell->closePanels();
        return 800;
    });
    steps->append([=] {
        QFile f(dir + QStringLiteral("/perf.txt"));
        if (f.open(QIODevice::WriteOnly | QIODevice::Truncate)) f.write(out->join(u'\n').toUtf8() + '\n');
        QCoreApplication::quit();
        return 0;
    });
    auto index = std::make_shared<int>(0);
    auto next = std::make_shared<std::function<void()>>();
    *next = [steps, index, next] {
        if (*index >= steps->size()) return;
        const int wait = (*steps)[(*index)++]();
        QTimer::singleShot(wait, qApp, [next] { (*next)(); });
    };
    QTimer::singleShot(4000, qApp, [next] { (*next)(); });
}

// Test hook, no compositor needed: QT_QPA_PLATFORM=offscreen RIVEN_SHOT=/dir RIVEN_SHOT_SIZE=WxH
//   [RIVEN_SHOT_SCENES="desktop launcher ..."] [RIVEN_SHOT_DELAY=ms per scene] [RIVEN_SHOT_FONTS=dir with .ttf/.otf]
// Creates the shell's surfaces as plain offscreen windows for a WxH screen, opens each scene in turn and saves
// <scene>.png (the surfaces composited where KWin would place them), then quits.
// Weather scenes (Effects.qml shotScene; not in the default list): snow snowfall rain. They need the GPU path:
// SHOT_GL=1 in the runner (ImageParticle does not draw with the software renderer).
// Runner: .superpowers/tools/shell-shots-run.sh (SDK chroot).
static void runShots(QQmlEngine *engine, ShellManager *shell, NotificationServer *notifications, AudioControl *audio, RivenSettings *settings)
{
    const bool perf = qEnvironmentVariableIsSet("RIVEN_PERF");
    QList<PerfSurface> perfSurfaces;
    const QString dir = qEnvironmentVariable("RIVEN_SHOT");
    const QStringList wh = qEnvironmentVariable("RIVEN_SHOT_SIZE", QStringLiteral("1280x800")).split(u'x');
    const int W = wh.value(0).toInt() > 0 ? wh.value(0).toInt() : 1280;
    const int H = wh.value(1).toInt() > 0 ? wh.value(1).toInt() : 800;
    const int delay = qEnvironmentVariableIntValue("RIVEN_SHOT_DELAY") > 0 ? qEnvironmentVariableIntValue("RIVEN_SHOT_DELAY") : 1500;
    QStringList scenes = qEnvironmentVariable("RIVEN_SHOT_SCENES").split(u' ', Qt::SkipEmptyParts);
    if (scenes.isEmpty())
        scenes = QStringLiteral("popups desktop launcher-bar launcher-search launcher quick notifications clipboard emoji snap menu gallery modes osd")
                     .split(u' ');
    if (qEnvironmentVariableIsSet("RIVEN_SHOT_FONTS"))
        for (const QFileInfo &f : QDir(qEnvironmentVariable("RIVEN_SHOT_FONTS")).entryInfoList({QStringLiteral("*.ttf"), QStringLiteral("*.otf")}))
            QFontDatabase::addApplicationFont(f.absoluteFilePath());

    // The QML only reads shellScreen.geometry: a plain map stands in for a QScreen of the wanted size.
    const QVariantMap screen{{QStringLiteral("geometry"), QRectF(0, 0, W, H)}};
    struct Surface { QString type; QQuickWindow *win; };
    auto surfaces = std::make_shared<QList<Surface>>();
    // Paint order = stacking order: desktop, dock, the top-layer panels, then the overlay layer.
    for (const char *t : {"Background", "Dock", "Launcher", "QuickSettings", "NotificationCenter", "Clipboard", "SnapLayouts",
                          "NotificationPopups", "OsdOverlay", "Effects"}) {
        const QString type = QString::fromLatin1(t);
        QElapsedTimer made; made.start();
        QQmlComponent comp(engine);
        comp.loadFromModule("Riven.Shell", type);
        QObject *obj = comp.createWithInitialProperties({{QStringLiteral("shellScreen"), screen}, {QStringLiteral("isPrimary"), true}});
        auto *win = qobject_cast<QQuickWindow *>(obj);
        if (!win) { qWarning().noquote() << "shot: cannot create" << type << comp.errorString(); delete obj; continue; }
        if (perf) {
            PerfSurface ps; ps.type = type; ps.win = win;
            perfSurfaces << ps;
            // counted before show(): the first frame of Background and Dock is part of startup
            QObject::connect(win, &QQuickWindow::frameSwapped, win, [first = ps.first] {
                if (first->load() < 0) { qint64 e = -1; first->compare_exchange_strong(e, s_clock.elapsed()); }
            }, Qt::DirectConnection);
        }
        if (type == QLatin1String("Background") || type == QLatin1String("Dock")) win->show();
        if (perf) qInfo().noquote() << "perf: create" << type << made.elapsed() << "ms";
        surfaces->append({type, win});
    }
    if (perf) {
        runPerf(shell, settings, perfSurfaces, dir);
        return;
    }
    auto find = [surfaces](const QString &type) -> QQuickWindow * {
        for (const Surface &s : std::as_const(*surfaces)) if (s.type == type) return s.win;
        return nullptr;
    };
    // Sample notifications with long text (they stay until dismissed: expire_timeout 0).
    notifications->Notify(QStringLiteral("Firefox Web Browser Developer Edition"), 0, QStringLiteral("firefox"),
                          QStringLiteral("Download finished: debian-13.2.0-amd64-netinst-final-version-two.iso"),
                          QStringLiteral("The file was saved to ~/Downloads/isos/debian. It is 754 MB and passed its checksum. "
                                         "Open it, or show it in the Files app to move it somewhere else."),
                          {QStringLiteral("open"), QStringLiteral("Open file"), QStringLiteral("show"), QStringLiteral("Show in folder")}, {}, 0);
    notifications->Notify(QStringLiteral("RIVEN"), 0, QStringLiteral("drive-harddisk"), QStringLiteral("The system disk is almost full"),
                          QStringLiteral("3.2 GB free. Delete old snapshots in Settings, Backup & recovery, or remove files you no longer need."),
                          {}, {{QStringLiteral("urgency"), 2}}, 0);
    notifications->Notify(QStringLiteral("Update Center"), 0, QStringLiteral("riven"), QStringLiteral("12 updates"), QString(), {}, {}, 0);

    auto index = std::make_shared<int>(-1);
    auto step = std::make_shared<std::function<void()>>();
    // The offscreen backing store has no alpha channel, so a transparent surface grabs as if over a solid
    // colour. Grab it over black and over white and recover each pixel's alpha from the difference.
    auto grabWithAlpha = [](QQuickWindow *w) {
        const QColor old = w->color();
        w->setColor(Qt::black);
        const QImage b = w->grabWindow().convertToFormat(QImage::Format_ARGB32);
        w->setColor(Qt::white);
        const QImage wh = w->grabWindow().convertToFormat(QImage::Format_ARGB32);
        w->setColor(old);
        QImage out(b.size(), QImage::Format_ARGB32_Premultiplied);
        for (int y = 0; y < b.height(); ++y) {
            const QRgb *pb = reinterpret_cast<const QRgb *>(b.constScanLine(y));
            const QRgb *pw = reinterpret_cast<const QRgb *>(wh.constScanLine(y));
            QRgb *po = reinterpret_cast<QRgb *>(out.scanLine(y));
            for (int x = 0; x < b.width(); ++x) {
                const int d = ((qRed(pw[x]) - qRed(pb[x])) + (qGreen(pw[x]) - qGreen(pb[x])) + (qBlue(pw[x]) - qBlue(pb[x]))) / 3;
                const int a = qBound(0, 255 - d, 255);
                po[x] = qRgba(qMin(qRed(pb[x]), a), qMin(qGreen(pb[x]), a), qMin(qBlue(pb[x]), a), a);   // over black = premultiplied
            }
        }
        return out;
    };
    // Photograph the open scene: every visible surface, composited back to front where KWin would put it.
    auto capture = [=](const QString &scene, std::function<void()> then) {
        QImage out(W, H, QImage::Format_ARGB32_Premultiplied);
        out.fill(Qt::black);
        QPainter p(&out);
        for (const Surface &s : std::as_const(*surfaces)) {
            if (!s.win->isVisible()) continue;
            if (s.type == QLatin1String("NotificationPopups") && scene != QLatin1String("popups")) continue;
            QPoint at(0, 0);
            if (s.type == QLatin1String("Dock")) at = QPoint(0, H - s.win->height());
            else if (s.type == QLatin1String("NotificationPopups")) at = QPoint(W - s.win->width() - 12, 12);
            else if (s.type == QLatin1String("OsdOverlay")) at = QPoint((W - s.win->width()) / 2, H - 140 - s.win->height());
            p.drawImage(at, s.type == QLatin1String("Background") ? s.win->grabWindow() : grabWithAlpha(s.win));
        }
        p.end();
        out.save(dir + u'/' + scene + QStringLiteral(".png"));
        qInfo().noquote() << "shot:" << scene;
        then();
    };
    // Open the next scene, wait for its animations, photograph it, repeat.
    *step = [=]() {
        if (++*index >= scenes.size()) { QCoreApplication::quit(); return; }
        const QString scene = scenes.at(*index);
        shell->closePanels();
        for (const char *t : {"Background", "Dock", "Effects"})
            if (QQuickWindow *w = find(QString::fromLatin1(t)))
                QMetaObject::invokeMethod(w, "shotScene", Q_ARG(QVariant, QVariant(scene)));
        if (scene == QLatin1String("launcher")) shell->openLauncher(true);
        else if (scene == QLatin1String("launcher-bar")) shell->openLauncher(false);
        else if (scene == QLatin1String("launcher-search")) shell->openLauncher(false, qEnvironmentVariable("RIVEN_SHOT_QUERY", QStringLiteral("s")));
        else if (scene == QLatin1String("osd")) QMetaObject::invokeMethod(audio, "volumeOsd", Q_ARG(int, 64), Q_ARG(bool, false));
        else if (QStringList{QStringLiteral("quick"), QStringLiteral("notifications"), QStringLiteral("clipboard"), QStringLiteral("emoji"),
                             QStringLiteral("snap")}.contains(scene))
            shell->setOpenPanel(scene);
        QTimer::singleShot(delay, qApp, [step, capture, scene] { capture(scene, [step] { (*step)(); }); });
    };
    QTimer::singleShot(delay * 2, qApp, [step] { (*step)(); });
}

int main(int argc, char **argv)
{
    s_clock.start();
    // The shell is a Wayland layer-shell client; XWayland makes no sense for it.
    // (Except the RIVEN_SHOT test hook, which renders offscreen: see runShots.)
    const bool shotMode = qEnvironmentVariableIsSet("RIVEN_SHOT");
    if (!shotMode)
        qputenv("QT_QPA_PLATFORM", QByteArrayLiteral("wayland"));
    // Shell surfaces are see-through outside their panels (KWin blends them over the windows below).
    // Render setup otherwise stays Qt's fast default on purpose: OpenGL RHI, threaded render loop (each
    // surface renders on its own thread, vsync-throttled by KWin's frame callbacks), on-disk pipeline
    // cache. Animation pacing: FramePacedAnimationDriver below.
    QQuickWindow::setDefaultAlphaBuffer(true);

    // Crisp text: the platform font rasteriser (hinted, subpixel-positioned) instead of Qt Quick's

    // distance-field text, which looks soft at the small sizes the shell uses.

    QQuickWindow::setTextRenderType(QQuickWindow::NativeTextRendering);

    QGuiApplication app(argc, argv);
    // Frame-paced animation clock (src/animationdriver.h): installed before the first window, so Qt Quick's
    // multi-window timer fallback never drives the shell's animations.
    FramePacedAnimationDriver::install(&app);
    app.setApplicationName(QStringLiteral("riven-shell"));
    app.setOrganizationName(QStringLiteral("RIVEN"));
    app.setApplicationVersion(QStringLiteral(RIVEN_SHELL_VERSION));
    app.setDesktopFileName(QStringLiteral("org.riven.shell"));
    app.setQuitOnLastWindowClosed(false);

    QCommandLineParser cli;
    cli.setApplicationDescription(QStringLiteral("RIVEN desktop shell"));
    cli.addHelpOption();
    cli.addVersionOption();
    QCommandLineOption noIntro(QStringLiteral("no-intro"), QStringLiteral("Skip the login intro animation."));
    cli.addOption(noIntro);
    cli.process(app);

    if (QIcon::themeName().isEmpty() || QIcon::themeName() == QLatin1String("hicolor"))
        QIcon::setThemeName(QStringLiteral("Papirus-Dark"));
    QIcon::setFallbackThemeName(QStringLiteral("breeze-dark"));

    QQmlApplicationEngine engine;
    engine.addImageProvider(QStringLiteral("icon"), new IconProvider);

    auto *settings = new RivenSettings(&app);
    auto *apps = new AppModel(&app);
    auto *stats = new SystemStats(&app);
    auto *tasks = new TaskModel(&app);
    auto *workspaces = new Workspaces(&app);
    auto *notifications = new NotificationServer(settings, &app);
    notifications->setAppResolver([apps](const QString &id) { return apps->wrapperFor(id); });
    auto *audio = new AudioControl(&app);
    auto *network = new NetworkControl(&app);
    auto *bluetooth = new BluetoothControl(&app);
    auto *power = new PowerControl(&app);
    auto *blur = new BlurHelper(&app);
    auto *media = new MediaControl(&app);
    auto *files = new FileSearch(&app);

    // Warn once per session when the system disk is nearly full: automatic snapshots and
    // updates need room, and a full Btrfs root can stop updates and even signing in.
    // (The live session's root is a RAM overlay; it is not checked.)
    auto diskCheck = std::make_shared<std::function<void()>>();
    *diskCheck = [notifications, warned = false]() mutable {
        if (warned) return;
        const QStorageInfo root = QStorageInfo::root();
        if (!root.isValid() || root.isReadOnly() || root.bytesTotal() <= 0 || root.fileSystemType() == "overlay") return;
        const qint64 total = root.bytesTotal(), free = root.bytesAvailable();
        const qint64 gib = qint64(1) << 30;
        if (free * 100 < total * 5 || (total > 20 * gib && free < 3 * gib)) {
            warned = true;
            notifications->notifyLocal(QObject::tr("The system disk is almost full"),
                QObject::tr("%1 GB free. Delete old snapshots in Settings, Backup & recovery, or remove files you no longer need.")
                    .arg(QString::number(double(free) / 1e9, 'f', 1)),
                QStringLiteral("drive-harddisk"));
        }
    };
    auto *diskTimer = new QTimer(&app);
    diskTimer->setInterval(10 * 60 * 1000);
    QObject::connect(diskTimer, &QTimer::timeout, &app, [diskCheck] { (*diskCheck)(); });
    diskTimer->start();
    QTimer::singleShot(2 * 60 * 1000, &app, [diskCheck] { (*diskCheck)(); });
    auto *dev = new DevInfo(&app);
    auto *shell = new ShellManager(&engine, settings, &app);
    shell->setTaskModel(tasks);
    // Only windows on the virtual desktop on screen can cover the wallpaper (it pauses while covered).
    QObject::connect(workspaces, &Workspaces::changed, tasks, [tasks, workspaces] { tasks->setCurrentDesktop(workspaces->currentId()); });

    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Settings", settings);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Apps", apps);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Stats", stats);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Tasks", tasks);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Workspaces", workspaces);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Notifications", notifications);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Audio", audio);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Network", network);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Bluetooth", bluetooth);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Power", power);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Blur", blur);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Shell", shell);
    auto *clipboard = new ClipboardHistory(&app);
    QObject::connect(shell, &ShellManager::panicked, clipboard, &ClipboardHistory::wipe);
    // Add-on: clear the clipboard history whenever the screen locks
    auto syncClip = [settings, clipboard] { clipboard->setClearOnLock(settings->value(QStringLiteral("clipClearOnLock")).toBool()); };
    syncClip();
    QObject::connect(settings, &RivenSettings::changed, clipboard, syncClip);
    QDBusConnection::sessionBus().connect(QString(), QStringLiteral("/ScreenSaver"), QStringLiteral("org.freedesktop.ScreenSaver"),
                                          QStringLiteral("ActiveChanged"), clipboard, SLOT(screenLocked(bool)));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Clipboard", clipboard);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "AudioBars", new AudioBars(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Extras", new LauncherExtras(&app));
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Media", media);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "FileSearch", files);
    qmlRegisterSingletonInstance("Riven.Core", 1, 0, "Dev", dev);
    qmlRegisterUncreatableType<NotificationList>("Riven.Core", 1, 0, "NotificationList", QStringLiteral("owned by Notifications"));

    if (shotMode) {
        shell->markIntroPlayed();
        runShots(&engine, shell, notifications, audio, settings);
        return app.exec();
    }
    if (cli.isSet(noIntro))
        shell->markIntroPlayed();
    settings->apply();   // make KWin/kdeglobals match the stored settings at login
    shell->start();
    QObject::connect(notifications, &NotificationServer::notified, shell, [shell](uint, int urgency) {
        shell->playSound(urgency == 2 ? QStringLiteral("notify-critical") : QStringLiteral("notify"));
    });
    // Hardware keys. Plasma handles these in plasma-pa/powerdevil, which RIVEN does not run.
    auto key = [&](const char *id, const QString &text, int k, std::function<void()> fn) {
        auto *a = new QAction(text, &app);
        a->setObjectName(QLatin1String(id));
        KGlobalAccel::self()->setGlobalShortcut(a, QKeySequence(k));
        QObject::connect(a, &QAction::triggered, &app, fn);
    };
    key("volume-up", QStringLiteral("Volume up"), Qt::Key_VolumeUp, [audio] { audio->setVolume(qMin(100, audio->volume() + 5)); });
    key("volume-down", QStringLiteral("Volume down"), Qt::Key_VolumeDown, [audio] { audio->setVolume(audio->volume() - 5); });
    key("volume-mute", QStringLiteral("Mute"), Qt::Key_VolumeMute, [audio] { audio->toggleMute(); });
    key("mic-mute", QStringLiteral("Microphone mute"), Qt::Key_MicMute, [audio] { audio->toggleMicMute(); });
    key("brightness-up", QStringLiteral("Brightness up"), Qt::Key_MonBrightnessUp, [power] { if (power->brightness() >= 0) power->setBrightness(power->brightness() + 5); });
    key("brightness-down", QStringLiteral("Brightness down"), Qt::Key_MonBrightnessDown, [power] { if (power->brightness() >= 0) power->setBrightness(power->brightness() - 5); });
    key("media-play", QStringLiteral("Play/pause"), Qt::Key_MediaPlay, [media] { media->playPause(); });
    key("media-next", QStringLiteral("Next track"), Qt::Key_MediaNext, [media] { media->next(); });
    key("media-previous", QStringLiteral("Previous track"), Qt::Key_MediaPrevious, [media] { media->previous(); });
    return app.exec();
}
