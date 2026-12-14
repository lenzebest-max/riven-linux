#pragma once
// Back end of the Update Center, App Store, Driver Manager and System Doctor: runs
// /usr/lib/riven/riven-system (one JSON object per line). Each domain's latest
// {"type": "data", "domain": ...} answer is kept in `data` (updates, store, drivers, doctor).
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QStringList>
#include <QVariantMap>

class SystemTools : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantMap data READ data NOTIFY changed)
    Q_PROPERTY(QString busy READ busy NOTIFY changed)          // domain being worked on, "" = idle
    Q_PROPERTY(QString stage READ stage NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
public:
    explicit SystemTools(QObject *parent = nullptr);
    ~SystemTools() override;
    QVariantMap data() const { return m_data; }
    QString busy() const { return m_busy; }
    QString stage() const { return m_stage; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }

    Q_INVOKABLE void checkUpdates();
    Q_INVOKABLE void applyUpdates();
    Q_INVOKABLE void search(const QString &query);
    Q_INVOKABLE void install(const QString &source, const QString &id);
    Q_INVOKABLE void remove(const QString &source, const QString &id);
    Q_INVOKABLE void library();          // installed Flathub apps (data.library)
    Q_INVOKABLE void scanDrivers();
    Q_INVOKABLE void installDrivers(const QStringList &packages);
    Q_INVOKABLE void runDoctor();
    Q_INVOKABLE void fix(const QString &id);
    // Ask RIVEN Shell to play a fun effect (raven, confetti, gamemode, charging) over D-Bus.
    Q_INVOKABLE void playEffect(const QString &name);
    // NetScope: refresh data.netscope (own process, so it never blocks the other pages).
    Q_INVOKABLE void netscope();
    // VPN (NetworkManager): list, import a WireGuard .conf / OpenVPN .ovpn file, switch on/off.
    // Backup to a drive: status, choose drive (by its label), back up now, daily at 20:00.
    Q_INVOKABLE void backupStatus();
    Q_INVOKABLE void backupSet(const QString &label);
    Q_INVOKABLE void backupRun();
    Q_INVOKABLE void backupSchedule(bool on);
    Q_INVOKABLE void vpnList();
    Q_INVOKABLE void vpnImport(const QString &pathOrUrl);
    Q_INVOKABLE void vpnSwitch(const QString &name, bool on);
    // The Store's own lists ("windows-apps", "not-on-linux"): /usr/share/riven/store/<name>.json
    // ($RIVEN_STORE_DIR first, for tests). Empty list when the file is missing or broken.
    Q_INVOKABLE QVariantList catalog(const QString &name) const;

    static QVariantMap parseEventLine(const QByteArray &line);

Q_SIGNALS:
    void changed();
    void finished(const QString &domain);

private:
    void run(const QString &domain, const QStringList &args, const QString &after = {});
    QPointer<QProcess> m_proc;
    QPointer<QProcess> m_net;
    QByteArray m_buf;
    QVariantMap m_data;
    QString m_busy, m_stage, m_message;
    bool m_error = false;
};
