#pragma once
// Creates and places the shell's layer-shell surfaces on every screen, owns the
// org.riven.Shell D-Bus service and the shell's global shortcuts.
#include <QDir>
#include <QHash>
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QVariant>

class QQmlEngine;
class QQuickWindow;
class QScreen;
class RivenSettings;

class ShellManager : public QObject {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.riven.Shell")
    Q_PROPERTY(QString openPanel READ openPanel NOTIFY openPanelChanged)   // "", launcher, quick, notifications
    Q_PROPERTY(bool introPlayed READ introPlayed NOTIFY introPlayedChanged)
    Q_PROPERTY(QString version READ version CONSTANT)
    Q_PROPERTY(bool caffeine READ caffeine NOTIFY quickChanged)      // quick-settings tile: keep awake
    Q_PROPERTY(bool micMuted READ micMuted NOTIFY quickChanged)
    Q_PROPERTY(QString userName READ userName CONSTANT)
    Q_PROPERTY(QString userFullName READ userFullName CONSTANT)
    Q_PROPERTY(QString hostName READ hostName CONSTANT)
    Q_PROPERTY(QString homePath READ homePath CONSTANT)
    Q_PROPERTY(bool softwareRendering READ softwareRendering NOTIFY softwareRenderingChanged)   // no GPU driver: CPU draws
    // Windows key: the first press opens only the search bar, the second the full start menu.
    Q_PROPERTY(bool launcherFull READ launcherFull NOTIFY launcherFullChanged)
    Q_PROPERTY(QString launcherPrefill READ launcherPrefill NOTIFY launcherFullChanged)   // e.g. ">" for Win+R
    // Snow on windows (qml/Effects.qml): the visible windows from the KWin script riven-snowcap, bottom to top,
    // [{id, x, y, w, h, fs, mv}] in global logical pixels; and a desktop-weather preview set over D-Bus.
    Q_PROPERTY(QVariantList windowRects READ windowRects NOTIFY windowRectsChanged)
    Q_PROPERTY(QString weatherPreview READ weatherPreview NOTIFY weatherPreviewChanged)
    // The screen is locked (org.freedesktop.ScreenSaver ActiveChanged); the Leviathan buddy waits meanwhile.
    Q_PROPERTY(bool screenLocked READ screenLocked NOTIFY screenLockedChanged)
public:
    ShellManager(QQmlEngine *engine, RivenSettings *settings, QObject *parent = nullptr);
    void start();

    QString openPanel() const { return m_openPanel; }
    bool launcherFull() const { return m_launcherFull; }
    bool softwareRendering() const { return m_softwareRendering; }
    QString launcherPrefill() const { return m_launcherPrefill; }
    QVariantList windowRects() const { return m_windowRects; }
    QString weatherPreview() const { return m_weatherPreview; }
    bool screenLocked() const { return m_screenLocked; }
    Q_INVOKABLE void openLauncher(bool full, const QString &prefill = {});
    bool introPlayed() const { return m_introPlayed; }
    QString version() const { return QStringLiteral(RIVEN_SHELL_VERSION); }
    QString userName() const;
    QString userFullName() const;
    QString hostName() const;
    QString homePath() const { return QDir::homePath(); }

    Q_INVOKABLE void setOpenPanel(const QString &panel);
    Q_INVOKABLE void markIntroPlayed();
    void setTaskModel(QObject *tasks) { m_tasks = tasks; }
    Q_INVOKABLE void playSound(const QString &name);
    Q_INVOKABLE void logout();
    Q_INVOKABLE void openControlCenter(const QString &page = {});
    Q_INVOKABLE void screenshot(bool fullScreen = false);   // Snipping Tool: an area (Print), or the whole screen
    // Trigger a KWin global shortcut by its action name (snap layouts, effects).
    Q_INVOKABLE void invokeKWinShortcut(const QString &action);
    // Quick-settings add-on tiles: caffeine, micmute, record, picker, vault
    Q_INVOKABLE void quickAction(const QString &name);
    // World-time widget: the cities saved in Clock, and the time there now ("HH:mm")
    Q_INVOKABLE QStringList clockCities() const;
    Q_INVOKABLE QString timeIn(const QString &zone) const;
    bool caffeine() const { return m_inhibit != nullptr; }
    bool micMuted() const { return m_micMuted; }
    // Runs a command the user typed (launcher ">cmd") visibly in a terminal that stays open.
    Q_INVOKABLE void runInTerminal(const QString &command);
    // Keyboard focus for the dock (exclusive while its context menu is open).
    Q_INVOKABLE void setDockKeyboard(QQuickWindow *dock, bool exclusive);
    // Input region of a shell surface: only these rects ({x,y,width,height}) take clicks;
    // the transparent rest passes input to the windows below.
    Q_INVOKABLE void setInputRegion(QQuickWindow *window, const QVariantList &rects);
    // Live layer-shell changes from QML: {edge: "bottom"|"left"|"right"|..., exclusiveZone, margins: [l,t,r,b]}.
    Q_INVOKABLE void configureLayer(QQuickWindow *window, const QVariantMap &cfg);

public Q_SLOTS:  // D-Bus (org.riven.Shell), also bound to KWin's Meta key
    Q_SCRIPTABLE void toggleLauncher();
    Q_SCRIPTABLE void toggleQuickSettings();
    Q_SCRIPTABLE void toggleNotifications();
    Q_SCRIPTABLE void closePanels();
    Q_SCRIPTABLE QString status();
    // Fun add-ons on the overlay layer: gamemode (edge pulse), raven (flies across), charging, confetti,
    // leviathan (the buddy swims along above the dock once), splash (the Leviathan bursts up; Konami code).
    Q_SCRIPTABLE void playEffect(const QString &name);
    // Panic button (Super+Shift+Esc twice): network off, clipboard wiped, sound muted, screen locked.
    Q_SCRIPTABLE void panic();
    // KWin script riven-snowcap: the visible windows as JSON (see windowRects). Also a test hook:
    //   busctl --user call org.riven.Shell /Shell org.riven.Shell setWindowRects s '[{"id":"a","x":200,"y":180,"w":700,"h":420}]'
    Q_SCRIPTABLE void setWindowRects(const QString &json);
    // Desktop weather without real weather: "snow", "rain", "storm" or "" (off). Switches itself off after 10 minutes.
    Q_SCRIPTABLE void previewWeather(const QString &kind);

Q_SIGNALS:
    void windowRectsChanged();
    void weatherPreviewChanged();
    void effectRequested(const QString &name);
    void panicked();
    void quickChanged();
    void openPanelChanged();
    void introPlayedChanged();
    void launcherFullChanged();
    void softwareRenderingChanged();
    void screenLockedChanged();
    void dockSlotRequested(int slot);   // Win+1..9: open or switch to the n-th app in the dock

private:
    QPointer<QProcess> m_inhibit;
    bool m_micMuted = false;
    void addScreen(QScreen *screen);
    void removeScreen(QScreen *screen);
    QQuickWindow *create(const QString &type, QScreen *screen);
    void setupShortcuts();

    QQmlEngine *m_engine;
    RivenSettings *m_settings;
    QHash<QScreen *, QList<QPointer<QQuickWindow>>> m_perScreen;
    QPointer<QObject> m_tasks;   // TaskModel, for status()
    QList<QPointer<QQuickWindow>> m_overlays;
    QString m_openPanel;
    bool m_introPlayed = false;
    bool m_launcherFull = false;
    bool m_softwareRendering = false;
    QString m_launcherPrefill;
    QVariantList m_windowRects;
    QString m_weatherPreview;
    bool m_screenLocked = false;
private Q_SLOTS:
    void onScreenSaverActive(bool active);
private:
    int m_previewGeneration = 0;
    qint64 m_lastLauncherToggle = 0;
    void virtualDesktop(bool create);
};
