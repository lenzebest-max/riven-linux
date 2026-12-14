#pragma once
// Frame-paced animation clock for the shell's GUI thread.
//
// Why: Qt Quick's threaded render loop paces QML animations (Behavior, NumberAnimation, ...) by the
// display's vsync only while ONE window is on screen. The shell always shows at least two (desktop +
// dock), so Qt falls back to a plain system timer of int(1000 / refresh) ms (11 ms at 84 Hz, 16 ms at
// 60 Hz) that is not in step with the screen: every few frames an animation moves two steps at once or
// none, which reads as stutter (qsgthreadedrenderloop.cpp, startOrStopAnimationTimer).
//
// What: this driver replaces Qt's on the GUI thread. Animation time only moves in whole refresh periods,
// one step per period, and each step lands half a period after the moment the surfaces last swapped a
// frame, so every frame the compositor shows has moved exactly one period. Render-thread Animators are
// not affected (they keep their own vsync driver per window).
// Off with RIVEN_QT_ANIMATION_DRIVER=1 (Qt's own driver).
#include <QAnimationDriver>
#include <QElapsedTimer>
#include <QPointer>
#include <QTimer>
#include <atomic>

class QQuickWindow;
class QScreen;

class FramePacedAnimationDriver : public QAnimationDriver {
    Q_OBJECT
public:
    // Installs the driver; call after QGuiApplication exists and before the first QQuickWindow
    // (Qt Quick then keeps its own driver uninstalled). Returns nullptr when switched off.
    static FramePacedAnimationDriver *install(QObject *parent);
    static FramePacedAnimationDriver *instance() { return s_instance; }

    // Frame swaps of this window set the phase of the animation steps.
    void watch(QQuickWindow *window);

    qint64 elapsed() const override;
    double periodMs() const { return m_periodNs / 1e6; }
    // Test hook: steps taken and the spread of their sizes since the last call.
    QString takeStats();

protected:
    void start() override;
    void stop() override;

private:
    explicit FramePacedAnimationDriver(QObject *parent);
    void tick();
    void updatePeriod();

    static inline FramePacedAnimationDriver *s_instance = nullptr;
    QElapsedTimer m_clock;                       // monotonic, shared with the render threads (read-only)
    QTimer m_timer;
    QPointer<QScreen> m_screen;
    qint64 m_periodNs = 16666667;
    qint64 m_startNs = 0;                        // when the driver (re)started
    qint64 m_stepNs = 0;                         // time of the last step (boundary)
    std::atomic<qint64> m_lastSwapNs{-1};        // newest frame swap of any watched window
    // stats
    int m_steps = 0;
    qint64 m_minStep = 0, m_maxStep = 0, m_prevStep = -1;
};
