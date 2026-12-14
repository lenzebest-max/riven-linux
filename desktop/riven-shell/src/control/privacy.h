#pragma once
// Privacy Center back end (RIVEN): wraps /usr/lib/riven/riven-privacy (firewall and port
// rules, encrypted DNS, Tor, OpenSnitch app firewall, clearing traces). Changes run
// through pkexec (polkit action org.riven.privacy).
#include <QObject>
#include <QVariantMap>

class PrivacyControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantMap status READ status NOTIFY changed)
    Q_PROPERTY(QString busy READ busy NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
public:
    explicit PrivacyControl(QObject *parent = nullptr) : QObject(parent) {}
    QVariantMap status() const { return m_status; }
    QString busy() const { return m_busy; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }

    Q_INVOKABLE void refresh();
    Q_INVOKABLE void setFirewall(bool on);
    Q_INVOKABLE void allowPort(const QString &rule, const QString &name);   // "25565/tcp"
    Q_INVOKABLE void denyPort(const QString &rule);
    Q_INVOKABLE void setDns(const QString &provider);
    Q_INVOKABLE void install(const QString &feature);                       // tor | appfirewall
    Q_INVOKABLE void setService(const QString &feature, bool on);
    Q_INVOKABLE void clearTraces();
    Q_INVOKABLE void openTorBrowser();
    // Encrypted Vault (~/Vault, gocryptfs): create | unlock | lock. The password goes to riven-privacy on stdin.
    Q_INVOKABLE void vault(const QString &action, const QString &password = QString());
    Q_INVOKABLE void openVault();
Q_SIGNALS:
    void changed();
private:
    void run(const QStringList &args, const QString &label, bool admin, const QByteArray &input = QByteArray());
    QVariantMap m_status;
    QString m_busy, m_message;
    bool m_error = false;
};
