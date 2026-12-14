#pragma once
// Control Center backends that only the Control Center needs:
//   ProcessModel   Task Manager: /proc sampling, per-process CPU/memory, end/kill
//   DisplayControl outputs, modes, scale, position via kscreen-doctor (KWin's
//                  output configuration protocol); changes are applied, not simulated
//   StorageInfo    block devices (lsblk) and mounted filesystem usage
//   ServiceList    systemd units (system read-only; user units start/stop/enable)
#include <QAbstractListModel>
#include <QHash>
#include <QTimer>
#include <QVariantList>

struct ProcInfo {
    int pid = 0;
    QString name, user, cmdline, state;
    double cpu = 0;        // % of one CPU over the last interval
    double memMiB = 0;     // resident set
    int threads = 0;
    quint64 ticks = 0;
};

// Parses one /proc/<pid>/stat line; returns false on malformed input. Exposed for tests.
bool parseProcStat(const QString &line, ProcInfo &out, quint64 &ticks);

class ProcessModel : public QAbstractListModel {
    Q_OBJECT
    Q_PROPERTY(QString sortKey READ sortKey WRITE setSortKey NOTIFY sortChanged)
    Q_PROPERTY(QString filter READ filter WRITE setFilter NOTIFY filterChanged)
    Q_PROPERTY(bool active READ active WRITE setActive NOTIFY activeChanged)
    Q_PROPERTY(int total READ total NOTIFY refreshed)
public:
    enum Roles { PidRole = Qt::UserRole + 1, NameRole, UserRole_, CpuRole, MemRole, ThreadsRole, StateRole, CmdRole };
    explicit ProcessModel(QObject *parent = nullptr);
    int rowCount(const QModelIndex & = {}) const override { return int(m_rows.size()); }
    QVariant data(const QModelIndex &index, int role) const override;
    QHash<int, QByteArray> roleNames() const override;
    QString sortKey() const { return m_sort; }
    void setSortKey(const QString &k);
    QString filter() const { return m_filter; }
    void setFilter(const QString &f);
    bool active() const { return m_timer.isActive(); }
    void setActive(bool on);
    int total() const { return m_total; }
    Q_INVOKABLE bool containsProcess(int pid, const QString &name) const {
        for (const auto &row : m_rows)
            if (row.pid == pid && row.name == name) return true;
        return false;
    }
    // SIGTERM ("End task"), or SIGKILL after confirmation in the UI. Only the
    // user's own processes can be signalled; the kernel refuses others.
    Q_INVOKABLE bool endProcess(int pid, bool force);
    Q_INVOKABLE void refresh();
Q_SIGNALS:
    void sortChanged();
    void filterChanged();
    void activeChanged();
    void refreshed();
    void error(const QString &message);
private:
    void apply();
    QTimer m_timer;
    QHash<int, quint64> m_prevTicks;
    quint64 m_prevTotal = 0;
    QList<ProcInfo> m_all, m_rows;
    QString m_sort = QStringLiteral("cpu"), m_filter;
    int m_total = 0;
    QHash<uint, QString> m_users;
};

class DisplayControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList outputs READ outputs NOTIFY changed)
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(QString lastError READ lastError NOTIFY changed)
public:
    explicit DisplayControl(QObject *parent = nullptr);
    QVariantList outputs() const { return m_outputs; }
    bool available() const { return m_available; }
    QString lastError() const { return m_error; }
    Q_INVOKABLE void refresh();
    Q_INVOKABLE void setMode(const QString &output, const QString &modeId);
    Q_INVOKABLE void setScale(const QString &output, double scale);
    Q_INVOKABLE void setEnabled(const QString &output, bool enabled);
    Q_INVOKABLE void setRotation(const QString &output, const QString &rotation);  // none, left, inverted, right
    Q_INVOKABLE void setPrimary(const QString &output);
    Q_INVOKABLE void setVrr(const QString &output, const QString &policy);        // never, always, automatic
    Q_INVOKABLE void setHdr(const QString &output, bool on);
    // Parses `kscreen-doctor -j` output. Exposed for tests.
    static QVariantList parseOutputs(const QByteArray &json);
Q_SIGNALS:
    void changed();
private:
    void run(const QStringList &args);
    QVariantList m_outputs;
    bool m_available = false;
    QString m_error;
};

class StorageInfo : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList disks READ disks NOTIFY changed)
    Q_PROPERTY(QVariantList mounts READ mounts NOTIFY changed)
public:
    explicit StorageInfo(QObject *parent = nullptr);
    QVariantList disks() const { return m_disks; }
    QVariantList mounts() const { return m_mounts; }
    Q_INVOKABLE void refresh();
    Q_INVOKABLE void openInFiles(const QString &path);
Q_SIGNALS:
    void changed();
private:
    QVariantList m_disks, m_mounts;
};

// Splits one CSV line as written by `snapper --csvout` (RFC 4180 quoting). Exposed for tests.
QStringList parseCsvLine(const QString &line);

// Backup & recovery: Btrfs snapshots via snapper (listing) and riven-recovery
// (create, delete, restore, undo, settings) through pkexec / polkit
// (org.riven.recovery). Nothing here touches /home: snapshots cover @ only (D-021).
class RecoveryControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool available READ available NOTIFY changed)
    Q_PROPERTY(QString filesystem READ filesystem NOTIFY changed)
    Q_PROPERTY(int bootedSnapshot READ bootedSnapshot NOTIFY changed)      // -1: running the normal system
    Q_PROPERTY(bool aptSnapshots READ aptSnapshots NOTIFY changed)
    Q_PROPERTY(int limit READ limit NOTIFY changed)
    Q_PROPERTY(QVariantList snapshots READ snapshots NOTIFY changed)      // newest first
    Q_PROPERTY(QStringList savedSystems READ savedSystems NOTIFY changed)
    Q_PROPERTY(bool busy READ busy NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
    // A restore or undo succeeded: it takes effect at the next start ("Restart now" button).
    Q_PROPERTY(bool restartNeeded READ restartNeeded NOTIFY changed)
public:
    explicit RecoveryControl(QObject *parent = nullptr);
    bool available() const { return m_available; }
    QString filesystem() const { return m_fs; }
    int bootedSnapshot() const { return m_booted; }
    bool aptSnapshots() const { return m_apt; }
    int limit() const { return m_limit; }
    QVariantList snapshots() const { return m_snapshots; }
    QStringList savedSystems() const { return m_saved; }
    bool busy() const { return m_busy; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }
    bool restartNeeded() const { return m_restartNeeded; }

    Q_INVOKABLE void refresh();
    Q_INVOKABLE void create(const QString &description);
    Q_INVOKABLE void remove(int number);
    Q_INVOKABLE void restore(int number);
    Q_INVOKABLE void loadSavedSystems();
    Q_INVOKABLE void undo(const QString &name);
    Q_INVOKABLE void forget(const QString &name);
    Q_INVOKABLE void setAptSnapshots(bool on);
    Q_INVOKABLE void setLimit(int n);
    Q_INVOKABLE void reboot();
    // Parses `snapper --csvout list --columns number,type,pre-number,date,description,userdata,cleanup`.
    static QVariantList parseSnapshots(const QString &csv);
Q_SIGNALS:
    void changed();
private:
    void privileged(const QStringList &args, const QString &doneMessage, bool refreshAfter = true, bool needsRestart = false);
    bool m_available = false, m_apt = false, m_busy = false, m_error = false, m_restartNeeded = false;
    int m_booted = -1, m_limit = 0;
    QString m_fs, m_message;
    QVariantList m_snapshots;
    QStringList m_saved;
};

class ServiceList : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList system READ system NOTIFY changed)
    Q_PROPERTY(QVariantList user READ user NOTIFY changed)
    Q_PROPERTY(QVariantList autostart READ autostart NOTIFY changed)
    Q_PROPERTY(QString lastError READ lastError NOTIFY changed)
public:
    explicit ServiceList(QObject *parent = nullptr);
    QVariantList system() const { return m_system; }
    QVariantList user() const { return m_user; }
    QVariantList autostart() const { return m_autostart; }
    QString lastError() const { return m_error; }
    Q_INVOKABLE void refresh();
    // action: start | stop | restart | enable | disable. User units run as the
    // user; system units go through polkit (systemd asks for authorisation).
    Q_INVOKABLE void control(const QString &unit, const QString &action, bool userUnit);
    // XDG autostart entry on/off (Hidden=true override in ~/.config/autostart).
    Q_INVOKABLE void setAutostart(const QString &file, bool enabled);
    static QVariantList parseUnits(const QByteArray &json);
Q_SIGNALS:
    void changed();
private:
    QVariantList m_system, m_user, m_autostart;
    QString m_error;
};
