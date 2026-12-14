#pragma once
// Live system telemetry read straight from the kernel (/proc, /sys). Nothing is
// estimated: a value the hardware does not expose is reported as unavailable (-1).
#include <QObject>
#include <QTimer>
#include <QVariantList>

class SystemStats : public QObject {
    Q_OBJECT
    Q_PROPERTY(double cpu READ cpu NOTIFY updated)                // 0..100 %
    Q_PROPERTY(QVariantList cpuHistory READ cpuHistory NOTIFY updated)
    Q_PROPERTY(QVariantList perCore READ perCore NOTIFY updated)
    Q_PROPERTY(double memUsedGiB READ memUsedGiB NOTIFY updated)
    Q_PROPERTY(double memTotalGiB READ memTotalGiB NOTIFY updated)
    Q_PROPERTY(double mem READ mem NOTIFY updated)                // 0..100 %
    Q_PROPERTY(QVariantList memHistory READ memHistory NOTIFY updated)
    Q_PROPERTY(double swapUsedGiB READ swapUsedGiB NOTIFY updated)
    Q_PROPERTY(double cpuTemp READ cpuTemp NOTIFY updated)        // °C or -1
    Q_PROPERTY(double gpuTemp READ gpuTemp NOTIFY updated)        // °C or -1
    Q_PROPERTY(double gpu READ gpu NOTIFY updated)                // busy % or -1
    Q_PROPERTY(QVariantList gpuHistory READ gpuHistory NOTIFY updated)
    Q_PROPERTY(double vramUsedGiB READ vramUsedGiB NOTIFY updated)
    Q_PROPERTY(double vramTotalGiB READ vramTotalGiB NOTIFY updated)
    Q_PROPERTY(double netRxKiBs READ netRxKiBs NOTIFY updated)
    Q_PROPERTY(double netTxKiBs READ netTxKiBs NOTIFY updated)
    Q_PROPERTY(QVariantList netHistory READ netHistory NOTIFY updated)
    Q_PROPERTY(double diskUsedGiB READ diskUsedGiB NOTIFY updated)
    Q_PROPERTY(double diskTotalGiB READ diskTotalGiB NOTIFY updated)
    Q_PROPERTY(double load1 READ load1 NOTIFY updated)
    Q_PROPERTY(qint64 uptimeSeconds READ uptimeSeconds NOTIFY updated)
    Q_PROPERTY(int batteryPercent READ batteryPercent NOTIFY updated)  // -1: no battery
    Q_PROPERTY(QString batteryState READ batteryState NOTIFY updated)
    Q_PROPERTY(int processCount READ processCount NOTIFY updated)
    Q_PROPERTY(QString cpuModel READ cpuModel CONSTANT)
    Q_PROPERTY(int cpuThreads READ cpuThreads CONSTANT)
    Q_PROPERTY(QString gpuModel READ gpuModel NOTIFY staticChanged)          // filled in shortly after start (lspci)
    Q_PROPERTY(QString kernel READ kernel CONSTANT)
    Q_PROPERTY(QString osName READ osName CONSTANT)
    Q_PROPERTY(QString hostname READ hostname CONSTANT)
    Q_PROPERTY(QString firmware READ firmware CONSTANT)
    Q_PROPERTY(QString virtualization READ virtualization NOTIFY staticChanged)  // systemd-detect-virt, shortly after start
    Q_PROPERTY(int interval READ interval WRITE setInterval NOTIFY intervalChanged)
    Q_PROPERTY(bool active READ active WRITE setActive NOTIFY activeChanged)
public:
    explicit SystemStats(QObject *parent = nullptr);

    double cpu() const { return m_cpu; }
    QVariantList cpuHistory() const { return m_cpuHist; }
    QVariantList perCore() const { return m_perCore; }
    double memUsedGiB() const { return m_memUsed; }
    double memTotalGiB() const { return m_memTotal; }
    double mem() const { return m_memTotal > 0 ? 100.0 * m_memUsed / m_memTotal : 0; }
    QVariantList memHistory() const { return m_memHist; }
    double swapUsedGiB() const { return m_swapUsed; }
    double cpuTemp() const { return m_cpuTemp; }
    double gpuTemp() const { return m_gpuTemp; }
    double gpu() const { return m_gpu; }
    QVariantList gpuHistory() const { return m_gpuHist; }
    double vramUsedGiB() const { return m_vramUsed; }
    double vramTotalGiB() const { return m_vramTotal; }
    double netRxKiBs() const { return m_rx; }
    double netTxKiBs() const { return m_tx; }
    QVariantList netHistory() const { return m_netHist; }
    double diskUsedGiB() const { return m_diskUsed; }
    double diskTotalGiB() const { return m_diskTotal; }
    double load1() const { return m_load1; }
    qint64 uptimeSeconds() const { return m_uptime; }
    int batteryPercent() const { return m_battery; }
    QString batteryState() const { return m_batteryState; }
    int processCount() const { return m_procs; }
    QString cpuModel() const { return m_cpuModel; }
    int cpuThreads() const { return m_threads; }
    QString gpuModel() const { return m_gpuModel; }
    QString kernel() const { return m_kernel; }
    QString osName() const { return m_os; }
    QString hostname() const { return m_host; }
    QString firmware() const { return m_firmware; }
    QString virtualization() const { return m_virt; }
    int interval() const { return m_timer.interval(); }
    void setInterval(int ms);
    bool active() const { return m_timer.isActive(); }
    void setActive(bool on);

    Q_INVOKABLE static QString formatBytes(double bytes);
    Q_INVOKABLE static QString formatDuration(qint64 seconds);

Q_SIGNALS:
    void updated();
    void intervalChanged();
    void activeChanged();
    void staticChanged();

private:
    void sample();
    void readStatic();
    static void push(QVariantList &hist, double v, int max = 60);

    QTimer m_timer;
    QList<quint64> m_prevTotal, m_prevIdle;  // [0] = aggregate, [1..] = cores
    quint64 m_prevRx = 0, m_prevTx = 0;
    qint64 m_prevNetMs = 0;
    double m_cpu = 0, m_memUsed = 0, m_memTotal = 0, m_swapUsed = 0;
    double m_cpuTemp = -1, m_gpuTemp = -1, m_gpu = -1, m_vramUsed = -1, m_vramTotal = -1;
    double m_rx = 0, m_tx = 0, m_diskUsed = 0, m_diskTotal = 0, m_load1 = 0;
    qint64 m_uptime = 0;
    int m_battery = -1, m_procs = 0, m_threads = 0;
    QString m_batteryState, m_cpuModel, m_gpuModel, m_kernel, m_os, m_host, m_firmware, m_virt;
    QString m_cpuTempPath, m_gpuTempPath, m_gpuBusyPath, m_vramUsedPath, m_vramTotalPath;
    QVariantList m_cpuHist, m_memHist, m_gpuHist, m_netHist, m_perCore;
};
