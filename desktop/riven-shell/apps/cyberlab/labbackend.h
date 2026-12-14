#pragma once
// RIVEN Cyber Lab back end. Talks to two helpers, always asynchronously (QProcess, never blocking the UI):
//   /usr/lib/riven/riven-lab    missions, safe local practice targets, flag checks (env RIVEN_LAB overrides)
//   /usr/lib/riven/riven-tools  the Security Toolkit (list; install via pkexec, same allowlist as the
//                               Control Center's toolkit page)
#include <QObject>
#include <QProcess>
#include <QVariantList>
#include <QVariantMap>
#include <functional>

class LabBackend : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool loaded READ loaded NOTIFY changed)              // first `riven-lab list` answered
    Q_PROPERTY(bool engineMissing READ engineMissing NOTIFY changed)
    Q_PROPERTY(bool accepted READ accepted NOTIFY changed)          // legal notice accepted
    Q_PROPERTY(QVariantList missions READ missions NOTIFY changed)
    Q_PROPERTY(QVariantList categories READ categories NOTIFY changed)
    Q_PROPERTY(int doneCount READ doneCount NOTIFY changed)
    Q_PROPERTY(int total READ total NOTIFY changed)
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)              // a start/stop/check/accept is running
    Q_PROPERTY(QString busyMission READ busyMission NOTIFY busyChanged)
    Q_PROPERTY(QString message READ message NOTIFY messageChanged)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY messageChanged)
    Q_PROPERTY(QVariantList toolkit READ toolkit NOTIFY toolkitChanged)   // riven-tools groups
    Q_PROPERTY(QString toolkitNote READ toolkitNote NOTIFY toolkitChanged)
    Q_PROPERTY(QString toolsBusy READ toolsBusy NOTIFY toolkitChanged)    // package being installed, "" = idle
public:
    explicit LabBackend(QObject *parent = nullptr);
    bool loaded() const { return m_loaded; }
    bool engineMissing() const { return m_engineMissing; }
    bool accepted() const { return m_accepted; }
    QVariantList missions() const { return m_missions; }
    QVariantList categories() const { return m_categories; }
    int doneCount() const { return m_doneCount; }
    int total() const { return m_total; }
    bool busy() const { return !m_busyMission.isEmpty(); }
    QString busyMission() const { return m_busyMission; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }
    QVariantList toolkit() const { return m_toolkit; }
    QString toolkitNote() const { return m_toolkitNote; }
    QString toolsBusy() const { return m_toolsBusy; }

    Q_INVOKABLE void refresh();
    Q_INVOKABLE void accept();
    Q_INVOKABLE void start(const QString &id);
    Q_INVOKABLE void stop(const QString &id);
    Q_INVOKABLE void check(const QString &id, const QString &answer);
    Q_INVOKABLE void reset(const QString &id);
    Q_INVOKABLE void refreshToolkit();
    Q_INVOKABLE void installTool(const QString &pkg);
    Q_INVOKABLE void launchTool(const QString &cli, const QString &gui);
    Q_INVOKABLE void openTerminal(const QString &workdir);
    Q_INVOKABLE void copy(const QString &text);
    Q_INVOKABLE void clearMessage() { setMessage(QString(), false); }

    // Last line of `out` that parses as a JSON object ({} if none). Helpers may print progress first.
    static QVariantMap lastJson(const QByteArray &out);

Q_SIGNALS:
    void changed();
    void busyChanged();
    void messageChanged();
    void toolkitChanged();
    void checked(const QString &id, bool ok, const QString &message);
    void started(const QString &id);

private:
    using Done = std::function<void(int code, QProcess::ExitStatus status, const QByteArray &out)>;
    void run(const QString &program, const QStringList &args, Done done);
    void lab(const QStringList &args, Done done) { run(m_lab, args, std::move(done)); }
    void setBusy(const QString &id);
    void setMessage(const QString &m, bool error);
    QString m_lab, m_busyMission, m_message, m_toolkitNote, m_toolsBusy;
    bool m_loaded = false, m_engineMissing = false, m_accepted = false, m_error = false;
    QVariantList m_missions, m_categories, m_toolkit;
    int m_doneCount = 0, m_total = 0;
};
