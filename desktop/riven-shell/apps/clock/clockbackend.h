#pragma once
// RIVEN Clock back end: time zones for world clocks, and alarms stored as systemd user timers
// (~/.config/systemd/user/riven-alarm-<id>.timer + .service running /usr/lib/riven/riven-alarm-ring),
// so they ring even when Clock is closed and survive a restart.
#include <QObject>
#include <QVariantList>

class ClockBackend : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList alarms READ alarms NOTIFY alarmsChanged)
public:
    explicit ClockBackend(QObject *parent = nullptr);
    QVariantList alarms() const { return m_alarms; }

    Q_INVOKABLE qint64 elapsedMs() const;

    // [{id, city, region}] for every IANA zone, city = last part with spaces ("New York")
    Q_INVOKABLE QVariantList zones() const;
    Q_INVOKABLE int offsetSeconds(const QString &zoneId, qint64 atMs = -1) const;     // now, including daylight saving
    Q_INVOKABLE QString localZone() const;
    // {lat, lon} of a zone's main city from /usr/share/zoneinfo/zone1970.tab (empty map if unknown)
    Q_INVOKABLE QVariantMap coordinates(const QString &zoneId) const;
    static QVariantMap parseIso6709(const QString &s);   // "+4852+00220" -> {lat: 48.87, lon: 2.33}

    // days: 0 = every day, otherwise bit 0 = Monday … bit 6 = Sunday
    Q_INVOKABLE void addAlarm(int hour, int minute, int days, const QString &label);
    Q_INVOKABLE void setAlarmEnabled(const QString &id, bool on);
    Q_INVOKABLE void removeAlarm(const QString &id);
    Q_INVOKABLE void reload();
    Q_INVOKABLE void ringNow(const QString &label);       // timer finished: same ring as an alarm

    static QString onCalendar(int hour, int minute, int days);       // systemd OnCalendar= value
    static QString cleanLabel(const QString &label);

Q_SIGNALS:
    void alarmsChanged();

private:
    QString unitDir() const;
    void systemctl(const QStringList &args) const;
    QVariantList m_alarms;
};
