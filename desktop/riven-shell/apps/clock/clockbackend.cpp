#include "clockbackend.h"

#include <QDateTime>
#include <QHash>
#include <QDir>
#include <QFile>
#include <QProcess>
#include <QRandomGenerator>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QTimeZone>
#include <time.h>

// Include time asleep without letting manual clock changes alter a running timer.
qint64 ClockBackend::elapsedMs() const
{
    timespec ts{};
    clock_gettime(CLOCK_BOOTTIME, &ts);
    return qint64(ts.tv_sec) * 1000 + ts.tv_nsec / 1000000;
}

ClockBackend::ClockBackend(QObject *parent) : QObject(parent) { reload(); }

QVariantList ClockBackend::zones() const
{
    QVariantList out;
    for (const QByteArray &id : QTimeZone::availableTimeZoneIds()) {
        const QString s = QString::fromLatin1(id);
        if (!s.contains(QLatin1Char('/')) || s.startsWith(QLatin1String("Etc/")) || s.startsWith(QLatin1String("SystemV/"))) continue;
        QString city = s.section(QLatin1Char('/'), -1).replace(QLatin1Char('_'), QLatin1Char(' '));
        out.append(QVariantMap{{QStringLiteral("id"), s}, {QStringLiteral("city"), city},
                               {QStringLiteral("region"), s.section(QLatin1Char('/'), 0, 0)}});
    }
    return out;
}

int ClockBackend::offsetSeconds(const QString &zoneId, qint64 atMs) const
{
    const QTimeZone tz(zoneId.toLatin1());
    const auto at = atMs < 0 ? QDateTime::currentDateTimeUtc() : QDateTime::fromMSecsSinceEpoch(atMs, Qt::UTC);
    return tz.isValid() ? tz.offsetFromUtc(at) : 0;
}

QString ClockBackend::localZone() const { return QString::fromLatin1(QTimeZone::systemTimeZoneId()); }

QString ClockBackend::onCalendar(int hour, int minute, int days)
{
    static const char *names[] = {"Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"};
    QStringList d;
    for (int i = 0; i < 7; ++i)
        if (days & (1 << i)) d << QLatin1String(names[i]);
    const QString time = QStringLiteral("%1:%2:00").arg(qBound(0, hour, 23), 2, 10, QLatin1Char('0')).arg(qBound(0, minute, 59), 2, 10, QLatin1Char('0'));
    return (days && d.size() < 7 ? d.join(QLatin1Char(',')) + QLatin1Char(' ') : QString()) + QStringLiteral("*-*-* ") + time;
}

QString ClockBackend::cleanLabel(const QString &label)
{
    QString l = label;
    l.remove(QRegularExpression(QStringLiteral("[^\\p{L}\\p{N} .,:!?()'-]")));
    l = l.simplified().left(60);
    return l.isEmpty() ? QStringLiteral("Alarm") : l;
}

QString ClockBackend::unitDir() const
{
    return QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/systemd/user");
}

void ClockBackend::systemctl(const QStringList &args) const
{
    QProcess::execute(QStringLiteral("systemctl"), QStringList{QStringLiteral("--user")} + args);
}

void ClockBackend::reload()
{
    m_alarms.clear();
    const QDir dir(unitDir());
    for (const QString &f : dir.entryList({QStringLiteral("riven-alarm-*.timer")}, QDir::Files, QDir::Name)) {
        QFile file(dir.filePath(f));
        if (!file.open(QIODevice::ReadOnly)) continue;
        const QString text = QString::fromUtf8(file.readAll());
        const QString id = f.mid(12, f.size() - 12 - 6);
        QVariantMap a{{QStringLiteral("id"), id}};
        const auto cal = QRegularExpression(QStringLiteral("OnCalendar=(.*)")).match(text);
        const auto meta = QRegularExpression(QStringLiteral("# riven: (\\d+) (\\d+) (\\d+) (.*)")).match(text);
        if (!meta.hasMatch()) continue;
        a[QStringLiteral("hour")] = meta.captured(1).toInt();
        a[QStringLiteral("minute")] = meta.captured(2).toInt();
        a[QStringLiteral("days")] = meta.captured(3).toInt();
        a[QStringLiteral("label")] = meta.captured(4).trimmed();
        a[QStringLiteral("calendar")] = cal.captured(1).trimmed();
        a[QStringLiteral("enabled")] = QFile::exists(unitDir() + QStringLiteral("/timers.target.wants/") + f);
        m_alarms.append(a);
    }
    std::sort(m_alarms.begin(), m_alarms.end(), [](const QVariant &x, const QVariant &y) {
        const QVariantMap a = x.toMap(), b = y.toMap();
        return a.value(QStringLiteral("hour")).toInt() * 60 + a.value(QStringLiteral("minute")).toInt()
             < b.value(QStringLiteral("hour")).toInt() * 60 + b.value(QStringLiteral("minute")).toInt();
    });
    Q_EMIT alarmsChanged();
}

void ClockBackend::addAlarm(int hour, int minute, int days, const QString &label)
{
    QDir().mkpath(unitDir());
    const QString id = QString::number(QRandomGenerator::global()->generate() % 0xffffff, 16);
    const QString name = cleanLabel(label);
    QFile svc(unitDir() + QStringLiteral("/riven-alarm-%1.service").arg(id));
    if (svc.open(QIODevice::WriteOnly | QIODevice::Truncate))
        svc.write(QStringLiteral("[Unit]\nDescription=RIVEN Clock alarm: %1\n\n[Service]\nType=oneshot\nExecStart=/usr/lib/riven/riven-alarm-ring \"%1\"\n")
                      .arg(name).toUtf8());
    QFile tmr(unitDir() + QStringLiteral("/riven-alarm-%1.timer").arg(id));
    if (tmr.open(QIODevice::WriteOnly | QIODevice::Truncate))
        tmr.write(QStringLiteral("# riven: %1 %2 %3 %4\n[Unit]\nDescription=RIVEN Clock alarm: %4\n\n[Timer]\nOnCalendar=%5\nAccuracySec=1s\nWakeSystem=false\n\n"
                                 "[Install]\nWantedBy=timers.target\n").arg(hour).arg(minute).arg(days).arg(name, onCalendar(hour, minute, days)).toUtf8());
    systemctl({QStringLiteral("daemon-reload")});
    systemctl({QStringLiteral("enable"), QStringLiteral("--now"), QStringLiteral("riven-alarm-%1.timer").arg(id)});
    reload();
}

void ClockBackend::setAlarmEnabled(const QString &id, bool on)
{
    if (!QRegularExpression(QStringLiteral("^[0-9a-f]{1,8}$")).match(id).hasMatch()) return;
    systemctl({on ? QStringLiteral("enable") : QStringLiteral("disable"), QStringLiteral("--now"), QStringLiteral("riven-alarm-%1.timer").arg(id)});
    reload();
}

void ClockBackend::removeAlarm(const QString &id)
{
    if (!QRegularExpression(QStringLiteral("^[0-9a-f]{1,8}$")).match(id).hasMatch()) return;
    systemctl({QStringLiteral("disable"), QStringLiteral("--now"), QStringLiteral("riven-alarm-%1.timer").arg(id)});
    QFile::remove(unitDir() + QStringLiteral("/riven-alarm-%1.timer").arg(id));
    QFile::remove(unitDir() + QStringLiteral("/riven-alarm-%1.service").arg(id));
    systemctl({QStringLiteral("daemon-reload")});
    reload();
}

void ClockBackend::ringNow(const QString &label)
{
    QProcess::startDetached(QStringLiteral("/usr/lib/riven/riven-alarm-ring"), {cleanLabel(label)});
}

QVariantMap ClockBackend::parseIso6709(const QString &s)
{
    static const QRegularExpression re(QStringLiteral("^([+-])(\\d{2})(\\d{2})(\\d{2})?([+-])(\\d{3})(\\d{2})(\\d{2})?$"));
    const auto m = re.match(s);
    if (!m.hasMatch()) return {};
    const double lat = (m.captured(2).toDouble() + m.captured(3).toDouble() / 60 + m.captured(4).toDouble() / 3600) * (m.captured(1) == QLatin1String("-") ? -1 : 1);
    const double lon = (m.captured(6).toDouble() + m.captured(7).toDouble() / 60 + m.captured(8).toDouble() / 3600) * (m.captured(5) == QLatin1String("-") ? -1 : 1);
    return {{QStringLiteral("lat"), lat}, {QStringLiteral("lon"), lon}};
}

QVariantMap ClockBackend::coordinates(const QString &zoneId) const
{
    static QHash<QString, QString> table;
    if (table.isEmpty()) {
        for (const char *p : {"/usr/share/zoneinfo/zone1970.tab", "/usr/share/zoneinfo/zone.tab"}) {
            QFile f(QString::fromLatin1(p));
            if (!f.open(QIODevice::ReadOnly)) continue;
            const QList<QByteArray> lines = f.readAll().split('\n');
            for (const QByteArray &line : lines) {
                if (line.startsWith('#')) continue;
                const QList<QByteArray> cols = line.split('\t');
                if (cols.size() >= 3 && !table.contains(QString::fromLatin1(cols[2]))) table.insert(QString::fromLatin1(cols[2]), QString::fromLatin1(cols[1]));
            }
        }
    }
    return parseIso6709(table.value(zoneId));
}
