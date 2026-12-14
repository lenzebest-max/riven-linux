#pragma once
// Real system controls behind Quick Settings and Control Center.
//   Audio      PipeWire through pactl (pipewire-pulse), live via `pactl subscribe`
//   Network    NetworkManager through nmcli, live via `nmcli monitor`
//   Bluetooth  BlueZ through bluetoothctl
//   Power      power-profiles-daemon, logind (systemctl/loginctl), brightnessctl
// Every property reflects what the service reports after the change, never the
// value the user asked for, so a refused change shows up as refused.
// refresh() (called by QML when a panel or page opens) is cheap: it runs the CLIs a moment later, after the
// panel's opening frames, and not at all when a live monitor kept the state current in the last few seconds.
// Nothing here waits for a process on the GUI thread.
#include <QObject>
#include <QProcess>
#include <QTimer>
#include <QVariantList>

class AudioControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(int volume READ volume NOTIFY changed)       // 0..150 %
    Q_PROPERTY(bool muted READ muted NOTIFY changed)
    Q_PROPERTY(bool micMuted READ micMuted NOTIFY changed)
    Q_PROPERTY(int micVolume READ micVolume NOTIFY changed)
    Q_PROPERTY(QVariantList sinks READ sinks NOTIFY changed)
    Q_PROPERTY(QVariantList sources READ sources NOTIFY changed)
    Q_PROPERTY(QString defaultSink READ defaultSink NOTIFY changed)
    Q_PROPERTY(QString defaultSource READ defaultSource NOTIFY changed)
public:
    explicit AudioControl(QObject *parent = nullptr);
    ~AudioControl() override;
    bool available() const { return m_available; }
    int volume() const { return m_volume; }
    bool muted() const { return m_muted; }
    bool micMuted() const { return m_micMuted; }
    int micVolume() const { return m_micVolume; }
    QVariantList sinks() const { return m_sinks; }
    QVariantList sources() const { return m_sources; }
    QString defaultSink() const { return m_defaultSink; }
    QString defaultSource() const { return m_defaultSource; }

    Q_INVOKABLE void setVolume(int percent);
    int targetVolume() const;   // the volume being set (volume keys step from it), else volume()
    Q_INVOKABLE void toggleMute();
    Q_INVOKABLE void setMicVolume(int percent);
    Q_INVOKABLE void toggleMicMute();
    Q_INVOKABLE void setDefaultSink(const QString &name);
    Q_INVOKABLE void setDefaultSource(const QString &name);
    Q_INVOKABLE void refresh();
Q_SIGNALS:
    void changed();
    void volumeOsd(int volume, bool muted);
private:
    void subscribe();
    void reload();
    QProcess *m_sub = nullptr;
    QByteArray m_subBuf;
    QTimer m_debounce, m_setThrottle, m_soft;
    qint64 m_lastReload = 0, m_targetAt = 0;
    int m_pendingVolume = -1, m_targetVolume = -1;
    bool m_available = false, m_muted = false, m_micMuted = false, m_userChange = false;
    int m_volume = 0, m_micVolume = 0;
    QVariantList m_sinks, m_sources;
    QString m_defaultSink, m_defaultSource;
};

class NetworkControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(bool wifiEnabled READ wifiEnabled NOTIFY changed)
    Q_PROPERTY(bool wifiHardware READ wifiHardware NOTIFY changed)
    Q_PROPERTY(bool networkingEnabled READ networkingEnabled NOTIFY changed)
    Q_PROPERTY(QString state READ state NOTIFY changed)            // connected / connecting / disconnected / ...
    Q_PROPERTY(QString primaryType READ primaryType NOTIFY changed) // ethernet / wifi / ""
    Q_PROPERTY(QString primaryName READ primaryName NOTIFY changed)
    Q_PROPERTY(int signal READ signal NOTIFY changed)
    Q_PROPERTY(QVariantList devices READ devices NOTIFY changed)
    Q_PROPERTY(QVariantList wifiNetworks READ wifiNetworks NOTIFY wifiNetworksChanged) // {ssid, signal, security, inUse, saved}
    Q_PROPERTY(QVariantList savedWifi READ savedWifi NOTIFY changed)   // saved Wi-Fi profiles: {name, uuid, active, autoconnect}
    Q_PROPERTY(QVariantList vpns READ vpns NOTIFY changed)
    Q_PROPERTY(bool airplaneMode READ airplaneMode NOTIFY changed)
    Q_PROPERTY(bool scanning READ scanning NOTIFY wifiNetworksChanged)
public:
    explicit NetworkControl(QObject *parent = nullptr);
    ~NetworkControl() override;
    bool available() const { return m_available; }
    bool wifiEnabled() const { return m_wifi; }
    bool wifiHardware() const { return m_wifiHw; }
    bool networkingEnabled() const { return m_networking; }
    QString state() const { return m_state; }
    QString primaryType() const { return m_primaryType; }
    QString primaryName() const { return m_primaryName; }
    int signal() const { return m_signal; }
    QVariantList devices() const { return m_devices; }
    QVariantList wifiNetworks() const { return m_wifiNetworks; }
    QVariantList savedWifi() const { return m_savedWifi; }
    QVariantList vpns() const { return m_vpns; }
    bool airplaneMode() const { return m_airplane; }
    bool scanning() const { return m_scanning; }

    Q_INVOKABLE void setWifiEnabled(bool on);
    Q_INVOKABLE void setAirplaneMode(bool on);
    Q_INVOKABLE void scan();
    // Password goes to riven-wifi (or nmcli --ask) over stdin, never on a command line.
    Q_INVOKABLE void connectWifi(const QString &ssid, const QString &password = {});
    Q_INVOKABLE void disconnectDevice(const QString &device);
    // Takes the network down (not the adapter), so NetworkManager doesn't rejoin it on another adapter.
    Q_INVOKABLE void disconnectWifi(const QString &ssid);
    // Removes every saved profile (and its password) for this network name.
    Q_INVOKABLE void forgetWifi(const QString &name);
    Q_INVOKABLE void setVpn(const QString &name, bool up);
    Q_INVOKABLE void refresh();
Q_SIGNALS:
    void changed();
    void wifiNetworksChanged();
    void connectStarted(const QString &ssid);
    void connectResult(const QString &ssid, bool ok, const QString &message);
    void forgetResult(const QString &name, bool ok, const QString &message);
private:
    void reload();
    void markSaved();
    QProcess *m_monitor = nullptr;
    QTimer m_debounce, m_soft;
    qint64 m_lastReload = 0;
    bool m_available = false, m_wifi = false, m_wifiHw = false, m_networking = true, m_airplane = false, m_scanning = false;
    QString m_state, m_primaryType, m_primaryName;
    int m_signal = 0;
    QVariantList m_devices, m_wifiNetworks, m_vpns, m_savedWifi;
};

class BluetoothControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(bool powered READ powered NOTIFY changed)
    Q_PROPERTY(QVariantList devices READ devices NOTIFY changed)
public:
    explicit BluetoothControl(QObject *parent = nullptr);
    bool available() const { return m_available; }
    bool powered() const { return m_powered; }
    QVariantList devices() const { return m_devices; }
    Q_INVOKABLE void setPowered(bool on);
    Q_INVOKABLE void connectDevice(const QString &mac, bool connect);
    Q_INVOKABLE void refresh();
Q_SIGNALS:
    void changed();
private:
    void reload();
    QTimer m_poll, m_soft;
    qint64 m_lastReload = 0;
    bool m_available = false, m_powered = false;
    QVariantList m_devices;
};

class PowerControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString profile READ profile NOTIFY changed)
    Q_PROPERTY(QStringList profiles READ profiles NOTIFY changed)
    Q_PROPERTY(int brightness READ brightness NOTIFY changed)   // -1: no backlight
    Q_PROPERTY(bool canSuspend READ canSuspend NOTIFY changed)
public:
    explicit PowerControl(QObject *parent = nullptr);
    QString profile() const { return m_profile; }
    QStringList profiles() const { return m_profiles; }
    int brightness() const { return m_brightness; }
    bool canSuspend() const { return m_canSuspend; }
    Q_INVOKABLE void setProfile(const QString &p);
    Q_INVOKABLE void setBrightness(int percent);
    Q_INVOKABLE void lock();
    Q_INVOKABLE void suspend();
    Q_INVOKABLE void reboot();
    Q_INVOKABLE void powerOff();
    Q_INVOKABLE void refresh();
Q_SIGNALS:
    void changed();
private:
    void reload();
    QTimer m_soft;
    qint64 m_lastReload = 0;
    QString m_profile;
    QStringList m_profiles;
    int m_brightness = -1;
    bool m_canSuspend = false;
    QTimer m_brightThrottle;
    int m_pendingBright = -1;
};
