#include "systemstats.h"
#include "process.h"

#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QProcess>
#include <QStorageInfo>
#include <QSysInfo>
#include <QTextStream>
#include <QtMath>

static QString readFile(const QString &path)
{
    QFile f(path);
    if (!f.open(QIODevice::ReadOnly))
        return {};
    return QString::fromUtf8(f.readAll()).trimmed();
}

SystemStats::SystemStats(QObject *parent) : QObject(parent)
{
    readStatic();
    m_timer.setInterval(1500);
    connect(&m_timer, &QTimer::timeout, this, &SystemStats::sample);
    sample();
    m_timer.start();
}

void SystemStats::setInterval(int ms)
{
    ms = qBound(250, ms, 60000);
    if (ms == m_timer.interval())
        return;
    m_timer.setInterval(ms);
    Q_EMIT intervalChanged();
}

void SystemStats::setActive(bool on)
{
    if (on == m_timer.isActive())
        return;
    on ? m_timer.start() : m_timer.stop();
    if (on)
        sample();
    Q_EMIT activeChanged();
}

void SystemStats::readStatic()
{
    m_kernel = QSysInfo::kernelVersion();
    m_host = QSysInfo::machineHostName();
    const QString osr = readFile(QStringLiteral("/etc/os-release"));
    for (const QString &l : osr.split(u'\n'))
        if (l.startsWith(QLatin1String("PRETTY_NAME=")))
            m_os = l.mid(12).remove(u'"');
    const QString cpuinfo = readFile(QStringLiteral("/proc/cpuinfo"));
    for (const QString &l : cpuinfo.split(u'\n')) {
        if (l.startsWith(QLatin1String("model name")) && m_cpuModel.isEmpty())
            m_cpuModel = l.section(u':', 1).trimmed();
        if (l.startsWith(QLatin1String("processor")))
            ++m_threads;
    }
    m_firmware = QDir(QStringLiteral("/sys/firmware/efi")).exists() ? QStringLiteral("UEFI") : QStringLiteral("BIOS (legacy)");

    // Virtualisation (systemd-detect-virt is part of systemd; absent -> ""). Asked in the background: it used
    // to hold up the shell's first frame for as long as the program took.
    riven::run(this, QStringLiteral("systemd-detect-virt"), {}, [this](const riven::CmdResult &r) {
        const QString v = r.out.trimmed();
        if (v != m_virt) { m_virt = v; Q_EMIT staticChanged(); }
    }, 5000);

    // Temperature sensors by hwmon driver name.
    QDir hw(QStringLiteral("/sys/class/hwmon"));
    for (const QString &h : hw.entryList(QDir::Dirs | QDir::NoDotAndDotDot)) {
        const QString base = hw.filePath(h);
        const QString name = readFile(base + QStringLiteral("/name"));
        if (m_cpuTempPath.isEmpty() && (name == QLatin1String("k10temp") || name == QLatin1String("coretemp") || name == QLatin1String("zenpower")))
            m_cpuTempPath = base + QStringLiteral("/temp1_input");
        if (m_gpuTempPath.isEmpty() && (name == QLatin1String("amdgpu") || name == QLatin1String("nouveau") || name == QLatin1String("i915") || name == QLatin1String("xe")))
            m_gpuTempPath = base + QStringLiteral("/temp1_input");
    }
    if (m_cpuTempPath.isEmpty()) {
        // Fallback: an ACPI thermal zone labelled as the CPU package.
        QDir tz(QStringLiteral("/sys/class/thermal"));
        for (const QString &z : tz.entryList({QStringLiteral("thermal_zone*")}, QDir::Dirs)) {
            const QString type = readFile(tz.filePath(z) + QStringLiteral("/type"));
            if (type == QLatin1String("x86_pkg_temp") || type == QLatin1String("acpitz")) {
                m_cpuTempPath = tz.filePath(z) + QStringLiteral("/temp");
                break;
            }
        }
    }

    // GPU: first DRM card with a PCI display-class device.
    QDir drm(QStringLiteral("/sys/class/drm"));
    QString gpuSlot;
    for (const QString &c : drm.entryList({QStringLiteral("card?")}, QDir::Dirs | QDir::System)) {
        const QString dev = drm.filePath(c) + QStringLiteral("/device");
        if (QFile::exists(dev + QStringLiteral("/gpu_busy_percent")))
            m_gpuBusyPath = dev + QStringLiteral("/gpu_busy_percent");
        if (QFile::exists(dev + QStringLiteral("/mem_info_vram_used"))) {
            m_vramUsedPath = dev + QStringLiteral("/mem_info_vram_used");
            m_vramTotalPath = dev + QStringLiteral("/mem_info_vram_total");
        }
        const QString slot = QFileInfo(QFile::symLinkTarget(dev)).fileName();
        if (gpuSlot.isEmpty() && !slot.isEmpty())
            gpuSlot = slot;
        if (!gpuSlot.isEmpty() && !m_gpuBusyPath.isEmpty())
            break;
    }
    // The model name from lspci, in the background (no waiting on the GUI thread).
    if (gpuSlot.isEmpty()) {
        m_gpuModel = QStringLiteral("Unknown display adapter");
        return;
    }
    riven::run(this, QStringLiteral("lspci"), {QStringLiteral("-mm"), QStringLiteral("-s"), gpuSlot}, [this](const riven::CmdResult &r) {
        // "00:02.0" "VGA compatible controller" "Vendor" "Device" ...
        const QStringList parts = r.out.split(u'"', Qt::SkipEmptyParts);
        QStringList fields;
        for (const QString &s : parts)
            if (!s.trimmed().isEmpty()) fields << s.trimmed();
        m_gpuModel = fields.size() >= 4 ? fields.at(2) + u' ' + fields.at(3) : QStringLiteral("Unknown display adapter");
        Q_EMIT staticChanged();
    }, 5000);
}

void SystemStats::push(QVariantList &hist, double v, int max)
{
    hist.append(v);
    while (hist.size() > max)
        hist.removeFirst();
}

void SystemStats::sample()
{
    // CPU: /proc/stat deltas, aggregate and per core.
    {
        QFile f(QStringLiteral("/proc/stat"));
        if (f.open(QIODevice::ReadOnly)) {
            QList<quint64> totals, idles;
            QTextStream ts(&f);
            QString line;
            while (ts.readLineInto(&line)) {
                if (!line.startsWith(QLatin1String("cpu")))
                    break;
                const QStringList v = line.split(u' ', Qt::SkipEmptyParts);
                quint64 total = 0;
                for (int i = 1; i < v.size() && i <= 8; ++i)
                    total += v[i].toULongLong();
                const quint64 idle = v.value(4).toULongLong() + v.value(5).toULongLong();
                totals << total;
                idles << idle;
            }
            if (m_prevTotal.size() == totals.size()) {
                QVariantList cores;
                for (int i = 0; i < totals.size(); ++i) {
                    const double dt = double(totals[i] - m_prevTotal[i]);
                    const double di = double(idles[i] - m_prevIdle[i]);
                    const double pct = dt > 0 ? qBound(0.0, 100.0 * (1.0 - di / dt), 100.0) : 0.0;
                    if (i == 0) m_cpu = pct; else cores << pct;
                }
                m_perCore = cores;
            }
            m_prevTotal = totals;
            m_prevIdle = idles;
        }
    }
    push(m_cpuHist, m_cpu);

    // Memory
    {
        const QString mi = readFile(QStringLiteral("/proc/meminfo"));
        double total = 0, avail = 0, swapT = 0, swapF = 0;
        for (const QString &l : mi.split(u'\n')) {
            const QStringList p = l.split(u' ', Qt::SkipEmptyParts);
            if (p.size() < 2) continue;
            const double kib = p[1].toDouble();
            if (p[0] == QLatin1String("MemTotal:")) total = kib;
            else if (p[0] == QLatin1String("MemAvailable:")) avail = kib;
            else if (p[0] == QLatin1String("SwapTotal:")) swapT = kib;
            else if (p[0] == QLatin1String("SwapFree:")) swapF = kib;
        }
        m_memTotal = total / 1048576.0;
        m_memUsed = (total - avail) / 1048576.0;
        m_swapUsed = (swapT - swapF) / 1048576.0;
    }
    push(m_memHist, mem());

    auto readMilli = [](const QString &p) { const QString v = readFile(p); return v.isEmpty() ? -1.0 : v.toDouble() / 1000.0; };
    m_cpuTemp = m_cpuTempPath.isEmpty() ? -1 : readMilli(m_cpuTempPath);
    m_gpuTemp = m_gpuTempPath.isEmpty() ? -1 : readMilli(m_gpuTempPath);
    if (!m_gpuBusyPath.isEmpty()) {
        const QString v = readFile(m_gpuBusyPath);
        m_gpu = v.isEmpty() ? -1 : v.toDouble();
    }
    if (!m_vramUsedPath.isEmpty()) {
        m_vramUsed = readFile(m_vramUsedPath).toDouble() / 1073741824.0;
        m_vramTotal = readFile(m_vramTotalPath).toDouble() / 1073741824.0;
    }
    push(m_gpuHist, qMax(0.0, m_gpu));

    // Network: all non-loopback interfaces.
    {
        const QString nd = readFile(QStringLiteral("/proc/net/dev"));
        quint64 rx = 0, tx = 0;
        for (const QString &l : nd.split(u'\n').mid(2)) {
            const QString iface = l.section(u':', 0, 0).trimmed();
            if (iface.isEmpty() || iface == QLatin1String("lo"))
                continue;
            const QStringList v = l.section(u':', 1).split(u' ', Qt::SkipEmptyParts);
            if (v.size() >= 9) { rx += v[0].toULongLong(); tx += v[8].toULongLong(); }
        }
        const qint64 now = QDateTime::currentMSecsSinceEpoch();
        if (m_prevNetMs > 0 && now > m_prevNetMs) {
            const double secs = (now - m_prevNetMs) / 1000.0;
            m_rx = rx >= m_prevRx ? (rx - m_prevRx) / 1024.0 / secs : 0;
            m_tx = tx >= m_prevTx ? (tx - m_prevTx) / 1024.0 / secs : 0;
        }
        m_prevRx = rx; m_prevTx = tx; m_prevNetMs = now;
    }
    push(m_netHist, m_rx + m_tx);

    const QStorageInfo root = QStorageInfo::root();
    m_diskTotal = root.bytesTotal() / 1073741824.0;
    m_diskUsed = (root.bytesTotal() - root.bytesAvailable()) / 1073741824.0;
    m_load1 = readFile(QStringLiteral("/proc/loadavg")).section(u' ', 0, 0).toDouble();
    m_uptime = qint64(readFile(QStringLiteral("/proc/uptime")).section(u' ', 0, 0).toDouble());
    m_procs = readFile(QStringLiteral("/proc/loadavg")).section(u' ', 3, 3).section(u'/', 1, 1).toInt();

    // Battery
    m_battery = -1;
    QDir ps(QStringLiteral("/sys/class/power_supply"));
    for (const QString &b : ps.entryList(QDir::Dirs | QDir::NoDotAndDotDot | QDir::System)) {
        if (readFile(ps.filePath(b) + QStringLiteral("/type")) != QLatin1String("Battery"))
            continue;
        m_battery = readFile(ps.filePath(b) + QStringLiteral("/capacity")).toInt();
        m_batteryState = readFile(ps.filePath(b) + QStringLiteral("/status"));
        break;
    }
    Q_EMIT updated();
}

QString SystemStats::formatBytes(double bytes)
{
    static const char *units[] = {"B", "KiB", "MiB", "GiB", "TiB"};
    int u = 0;
    while (bytes >= 1024 && u < 4) { bytes /= 1024; ++u; }
    return QString::number(bytes, 'f', u == 0 ? 0 : (bytes < 10 ? 1 : 0)) + u' ' + QLatin1String(units[u]);
}

QString SystemStats::formatDuration(qint64 s)
{
    const qint64 d = s / 86400, h = (s % 86400) / 3600, m = (s % 3600) / 60;
    if (d > 0) return QStringLiteral("%1d %2h").arg(d).arg(h);
    if (h > 0) return QStringLiteral("%1h %2m").arg(h).arg(m);
    return QStringLiteral("%1m").arg(m);
}
