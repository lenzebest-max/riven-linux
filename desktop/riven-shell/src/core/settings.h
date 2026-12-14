#pragma once
// RIVEN settings store: ~/.config/riven/shell.json over /usr/share/riven/shell-defaults.json.
// The shell, Control Center and first-run app all use this one file; every
// instance watches it, so a change made anywhere applies everywhere live.
//
// apply() pushes the visual settings into the components that actually render
// them: KWin effects (kwinrc + D-Bus load/unload), animation speed and accent
// colour for KDE/Qt apps (kdeglobals + KGlobalSettings notify), GTK dark mode.
#include <QFileSystemWatcher>
#include <QJSValue>
#include <QObject>
#include <QSet>
#include <QTimer>
#include <QVariantMap>

class RivenSettings : public QObject {
    Q_OBJECT
    // QML reads Settings.values.<key> in ~130 bindings. A QVariantMap property is converted into a brand-new
    // JS object (every key, every list) on each read, so one Settings.set() cost several ms of GUI-thread time
    // with the shell loaded. QML now gets one cached JS object, rebuilt after a change (keys that did not
    // change keep their JS values). Same keys, same values, same change signal.
    Q_PROPERTY(QJSValue values READ jsValues NOTIFY changed)
    Q_PROPERTY(QString path READ path CONSTANT)
public:
    explicit RivenSettings(QObject *parent = nullptr);

    QVariantMap values() const { return m_values; }    // C++
    QJSValue jsValues() const;                          // QML
    QString path() const { return m_path; }

    Q_INVOKABLE QVariant value(const QString &key, const QVariant &fallback = {}) const;
    Q_INVOKABLE void set(const QString &key, const QVariant &value);
    Q_INVOKABLE void setMany(const QVariantMap &rawValues);
    Q_INVOKABLE void reset(const QString &key);
    Q_INVOKABLE QVariantMap defaults() const { return m_defaults; }
    // Apply visual settings to KWin and toolkit config. Called automatically
    // after set(); exposed for the first-run app and tests.
    Q_INVOKABLE void apply();
    // Theme import/export (.json; never contains code).
    Q_INVOKABLE bool exportTo(const QString &file) const;
    Q_INVOKABLE bool importFrom(const QString &file);

    static QString configDir();

    // Applies the environment presets ("default", "work", "gaming", "developer", "privacy", "cyber",
    // "creator", "school"): they only rearrange pinned apps, never remove access to anything.
    // environments(): [{id, name, icon (line icon), description}].
    Q_INVOKABLE void applyEnvironment(const QString &id);
    Q_INVOKABLE QVariantList environments() const;

    // The place for the desktop weather (Ambient, dock rain): the first location in KDE Weather
    // (kweather), else the old RIVEN Weather place. {lat, lon, city, unit, source} or {} if none.
    Q_INVOKABLE QVariantMap weatherPlace() const;

Q_SIGNALS:
    void changed();
    void keyChanged(const QString &key);

private:
    void load();
    void save();
    void applyKWin();
    void applyPointer();
    void applyKdeGlobals();
    void applyGtk();
    QVariantMap m_defaults, m_user, m_values;
    QString m_path;
    QFileSystemWatcher m_watcher;
    QTimer m_applyDebounce;
    bool m_selfWrite = false;
    // cache behind jsValues()
    mutable QJSValue m_js;
    mutable QSet<QString> m_jsDirty;
    mutable bool m_jsAll = true;
};

// Minimal KDE-style INI editor (groups like [Colors:Window] that QSettings would mangle).
namespace riven {
bool iniWrite(const QString &file, const QMap<QString, QMap<QString, QString>> &groups);
QString iniRead(const QString &file, const QString &group, const QString &key, const QString &fallback = {});
// Desktop-weather place from a config dir (~/.config): kweather/kweatherrc
// ([WeatherLocations][<geonameId>] locationName/latitude/longitude/index, [General] temperatureUnits),
// falling back to RIVEN/riven-weather.conf ([weather] lat/lon/city/unit).
QVariantMap weatherPlace(const QString &configDir);
}
