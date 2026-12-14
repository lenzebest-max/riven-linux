#pragma once
// Security Center back end (RIVEN): drives /usr/lib/riven/riven-scan (malware, crypto-miner,
// persistence and rootkit scanner) and /usr/lib/riven/riven-tools (Security Toolkit). Both
// print one JSON object per line with --json; administrator actions go through pkexec
// (polkit actions org.riven.security.scan / org.riven.security.tools).
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QVariantList>
#include <QVariantMap>

class QSocketNotifier;

class SecurityControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool busy READ busy NOTIFY changed)
    Q_PROPERTY(QString stage READ stage NOTIFY progressChanged)
    Q_PROPERTY(double progress READ progress NOTIFY progressChanged)        // 0..1, -1 = indeterminate
    Q_PROPERTY(QString currentFile READ currentFile NOTIFY progressChanged)
    Q_PROPERTY(QVariantList findings READ findings NOTIFY changed)
    Q_PROPERTY(QVariantMap counts READ counts NOTIFY changed)               // high, medium, total
    Q_PROPERTY(QVariantMap engines READ engines NOTIFY changed)             // name -> {available, detail}
    Q_PROPERTY(QVariantMap lastScan READ lastScan NOTIFY changed)           // time, profile, files, seconds, findings
    Q_PROPERTY(QVariantList quarantine READ quarantine NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
    Q_PROPERTY(QVariantList toolkit READ toolkit NOTIFY toolkitChanged)
    Q_PROPERTY(QString toolkitNote READ toolkitNote NOTIFY toolkitChanged)
    Q_PROPERTY(QString toolsBusy READ toolsBusy NOTIFY toolkitChanged)      // group/package being installed, "" = idle
    Q_PROPERTY(bool toolkitLoading READ toolkitLoading NOTIFY toolkitChanged)
    Q_PROPERTY(bool updating READ updating NOTIFY changed)                  // virus signatures
    Q_PROPERTY(bool minerWatch READ minerWatch NOTIFY changed)
    Q_PROPERTY(bool weeklyScan READ weeklyScan NOTIFY changed)
public:
    explicit SecurityControl(QObject *parent = nullptr);
    ~SecurityControl() override;
    bool busy() const { return m_scan != nullptr; }
    QString stage() const { return m_stage; }
    double progress() const { return m_progress; }
    QString currentFile() const { return m_file; }
    QVariantList findings() const { return m_findings; }
    QVariantMap counts() const { return countFindings(m_findings); }
    QVariantMap engines() const { return m_engines; }
    QVariantMap lastScan() const { return m_last; }
    QVariantList quarantine() const { return m_quarantine; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }
    QVariantList toolkit() const { return m_toolkit; }
    QString toolkitNote() const { return m_toolkitNote; }
    QString toolsBusy() const { return m_toolsBusy; }
    bool toolkitLoading() const { return m_toolkitLoading; }
    bool updating() const { return m_updating; }
    bool minerWatch() const { return m_minerWatch; }
    bool weeklyScan() const { return m_weekly; }

    // profile: quick | home | full | custom (path). Full scans always run as administrator.
    Q_INVOKABLE void scan(const QString &profile, bool asAdmin, const QString &path = QString());
    Q_INVOKABLE void cancel();
    // action: quarantine | delete | kill (for the finding with this id)
    Q_INVOKABLE void act(const QString &findingId, const QString &action);
    Q_INVOKABLE void restore(const QString &qid);
    Q_INVOKABLE void deleteQuarantined(const QString &qid);
    Q_INVOKABLE void refreshQuarantine();
    Q_INVOKABLE void updateSignatures();
    Q_INVOKABLE void refreshToolkit();
    Q_INVOKABLE void installTools(const QString &groupOrPackage);
    Q_INVOKABLE void removeTools(const QString &groupOrPackage);
    Q_INVOKABLE void launchTool(const QString &cli, const QString &gui);
    Q_INVOKABLE void setMinerWatch(bool on);
    Q_INVOKABLE void setWeeklyScan(bool on);
    Q_INVOKABLE void refresh();

    // Pure helpers (unit-tested): one riven-scan JSON line -> map ({} if not JSON);
    // findings -> {high, medium, total}.
    static QVariantMap parseEventLine(const QByteArray &line);
    static QVariantMap countFindings(const QVariantList &findings);
    static bool needsAdmin(const QVariantMap &finding, const QString &home, bool scanWasAdmin);

Q_SIGNALS:
    void changed();
    void progressChanged();
    void toolkitChanged();
    void scanFinished(int findings);

private:
    void handleEvent(const QVariantMap &ev);
    void runAction(const QStringList &args, bool admin, const QString &okMessage);
    void changeTools(const QString &verb, const QString &name);
    void loadLastScan();
    void setMessage(const QString &m, bool error);
    void checkTimer(const QString &unit, bool *state);
    void setTimer(const QString &unit, bool on, bool *state);
    void readScanOutput();
    void closeScanOutput();
    void scanEnded(int code, bool failedToStart);
    QPointer<QProcess> m_scan;
    QSocketNotifier *m_outNotifier = nullptr;
    int m_outFd = -1;
    QByteArray m_buf;
    bool m_scanAdmin = false, m_cancelling = false, m_error = false, m_minerWatch = false, m_weekly = false;
    bool m_toolkitLoading = false, m_updating = false;
    QString m_stage, m_file, m_message, m_toolkitNote, m_toolsBusy;
    double m_progress = 0;
    QVariantList m_findings, m_quarantine, m_toolkit;
    QVariantMap m_engines, m_last;
};
