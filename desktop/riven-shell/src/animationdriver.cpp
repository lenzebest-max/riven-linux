#include "animationdriver.h"

#include <QGuiApplication>
#include <QQuickWindow>
#include <QScreen>

FramePacedAnimationDriver *FramePacedAnimationDriver::install(QObject *parent)
{
    if (qEnvironmentVariableIntValue("RIVEN_QT_ANIMATION_DRIVER") == 1)
        return nullptr;
    if (!s_instance) {
        s_instance = new FramePacedAnimationDriver(parent);
        // Qt Quick's render loop installs its own driver when the first window is created; the animation
        // system keeps the one installed first (it prints "animation driver already installed" once).
        s_instance->QAnimationDriver::install();
    }
    return s_instance;
}

FramePacedAnimationDriver::FramePacedAnimationDriver(QObject *parent) : QAnimationDriver(parent)
{
    m_clock.start();
    m_timer.setTimerType(Qt::PreciseTimer);
    connect(&m_timer, &QTimer::timeout, this, &FramePacedAnimationDriver::tick);
    updatePeriod();
    connect(qGuiApp, &QGuiApplication::primaryScreenChanged, this, &FramePacedAnimationDriver::updatePeriod);
}

void FramePacedAnimationDriver::updatePeriod()
{
    QScreen *s = QGuiApplication::primaryScreen();
    if (s != m_screen) {
        if (m_screen) disconnect(m_screen, nullptr, this, nullptr);
        m_screen = s;
        if (s) connect(s, &QScreen::refreshRateChanged, this, &FramePacedAnimationDriver::updatePeriod);
    }
    qreal hz = s ? s->refreshRate() : 60.0;
    if (!(hz >= 20.0 && hz <= 1000.0)) hz = 60.0;   // some platforms report 0 or nonsense
    m_periodNs = qint64(1e9 / hz);
    // Look about three times per period, so a step lands well before the next frame is prepared.
    m_timer.setInterval(qMax(1, int(m_periodNs / 3000000)));
}

void FramePacedAnimationDriver::watch(QQuickWindow *window)
{
    if (!window) return;
    // frameSwapped comes from the window's render thread: only an atomic store happens there.
    connect(window, &QQuickWindow::frameSwapped, this, [this] {
        m_lastSwapNs.store(m_clock.nsecsElapsed(), std::memory_order_relaxed);
    }, Qt::DirectConnection);
}

// The step boundaries: half a period after the newest frame swap, then every period.
static qint64 boundaryAtOrBefore(qint64 now, qint64 lastSwap, qint64 period)
{
    const qint64 anchor = lastSwap >= 0 ? lastSwap + period / 2 : 0;
    if (now >= anchor) return anchor + ((now - anchor) / period) * period;
    return anchor - ((anchor - now + period - 1) / period) * period;
}

void FramePacedAnimationDriver::start()
{
    m_startNs = m_clock.nsecsElapsed();
    m_stepNs = boundaryAtOrBefore(m_startNs, m_lastSwapNs.load(std::memory_order_relaxed), m_periodNs);
    m_prevStep = -1;
    m_timer.start();
    QAnimationDriver::start();
}

void FramePacedAnimationDriver::stop()
{
    m_timer.stop();
    QAnimationDriver::stop();
}

qint64 FramePacedAnimationDriver::elapsed() const
{
    return qMax<qint64>(0, (m_stepNs - m_startNs) / 1000000);
}

void FramePacedAnimationDriver::tick()
{
    if (!isRunning()) return;
    const qint64 boundary = boundaryAtOrBefore(m_clock.nsecsElapsed(), m_lastSwapNs.load(std::memory_order_relaxed), m_periodNs);
    // One step per period. A phase that moved a little (a swap a bit early or late) never gives a second step.
    if (boundary - m_stepNs < m_periodNs / 2)
        return;
    const qint64 step = boundary - m_stepNs;
    if (m_prevStep >= 0) {
        m_minStep = m_steps ? qMin(m_minStep, step) : step;
        m_maxStep = m_steps ? qMax(m_maxStep, step) : step;
        ++m_steps;
    }
    m_prevStep = step;
    m_stepNs = boundary;
    advance();
}

QString FramePacedAnimationDriver::takeStats()
{
    const QString s = m_steps ? QStringLiteral("%1 steps, step %2..%3 ms (period %4 ms)").arg(m_steps)
                                    .arg(m_minStep / 1e6, 0, 'f', 2).arg(m_maxStep / 1e6, 0, 'f', 2).arg(periodMs(), 0, 'f', 2)
                              : QStringLiteral("no steps");
    m_steps = 0;
    return s;
}
