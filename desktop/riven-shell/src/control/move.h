#pragma once
// RIVEN Move back end: drives /usr/lib/riven/riven-move (one JSON object per line on stdout).
// Flow: choose a source (another computer on the home network, a system on this computer's
// disks, or a drive/folder) -> review what was found -> move everything selected in one go.
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QStringList>
#include <QVariantList>
#include <QVariantMap>

class MoveControl : public QObject {
    Q_OBJECT
    // start | sources | waiting (network pairing) | review | moving | done
    Q_PROPERTY(QString mode READ mode NOTIFY changed)
    Q_PROPERTY(bool busy READ busy NOTIFY changed)
    Q_PROPERTY(QVariantList sources READ sources NOTIFY changed)
    Q_PROPERTY(QVariantList detected READ detected NOTIFY changed)      // other systems found quietly on this computer
    Q_PROPERTY(QVariantList items READ items NOTIFY changed)
    Q_PROPERTY(QVariantList apps READ apps NOTIFY changed)
    Q_PROPERTY(QVariantMap session READ session NOTIFY changed)        // code, addresses, commands, host, os
    Q_PROPERTY(QString sourceLabel READ sourceLabel NOTIFY changed)
    Q_PROPERTY(QString stage READ stage NOTIFY progressChanged)
    Q_PROPERTY(double progress READ progress NOTIFY progressChanged)   // 0..1, -1 = indeterminate
    Q_PROPERTY(QString currentFile READ currentFile NOTIFY progressChanged)
    Q_PROPERTY(QVariantList results READ results NOTIFY changed)
    // free, total, reserve, room, need_all, fits_all, linkable, message: room on this computer for the review (D-039)
    Q_PROPERTY(QVariantMap space READ space NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
public:
    explicit MoveControl(QObject *parent = nullptr);
    ~MoveControl() override;
    QString mode() const { return m_mode; }
    bool busy() const { return m_proc != nullptr && m_task != QLatin1String("serve"); }
    QVariantList sources() const { return m_sources; }
    QVariantList detected() const { return m_detected; }
    QVariantList items() const { return m_items; }
    QVariantList apps() const { return m_apps; }
    QVariantMap session() const { return m_session; }
    QString sourceLabel() const { return m_label; }
    QString stage() const { return m_stage; }
    double progress() const { return m_progress; }
    QString currentFile() const { return m_file; }
    QVariantList results() const { return m_results; }
    QVariantMap space() const { return m_space; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }

    Q_INVOKABLE void findSources();
    // Quiet look for Windows/Linux on this computer's disks (no password, nothing opened): fills detected.
    Q_INVOKABLE void detect();
    Q_INVOKABLE void openDevice(const QString &device);
    Q_INVOKABLE void inspectHome(const QString &home, const QString &os, const QString &system, const QString &label);
    Q_INVOKABLE void inspectFolder(const QString &pathOrUrl);
    Q_INVOKABLE void startNetwork();
    // One click: everything ticked in the review. linkIds: folders left on Windows and linked, not copied.
    Q_INVOKABLE void move(const QStringList &itemIds, const QStringList &appIds, bool flathub, const QStringList &linkIds = {});
    // Welcome: install catalog apps (riven-move install-apps); progress and results like a move.
    Q_INVOKABLE void installApps(const QStringList &appIds, bool flathub);
    Q_INVOKABLE void cancel();
    Q_INVOKABLE void reset();
    Q_INVOKABLE void openUrl(const QString &url);
    Q_INVOKABLE void copyText(const QString &text);

    // Pure helpers (unit-tested)
    static QVariantMap parseEventLine(const QByteArray &line);
    static QStringList applyArgs(const QString &root, const QString &os, const QString &system, const QString &label,
                                 const QStringList &items, const QStringList &apps, bool flathub, const QStringList &links = {});
    static QString humanSize(qint64 bytes);

Q_SIGNALS:
    void changed();
    void progressChanged();

private:
    void run(const QString &task, const QStringList &args);
    void handleEvent(const QVariantMap &ev);
    void setMode(const QString &m);
    void setMessage(const QString &m, bool error);
    QPointer<QProcess> m_proc;
    QByteArray m_buf;
    QString m_task, m_mode = QStringLiteral("start"), m_label, m_stage, m_file, m_message;
    QString m_root, m_os, m_system;
    bool m_error = false;
    double m_progress = 0;
    QVariantList m_sources, m_items, m_apps, m_results, m_detected;
    QPointer<QProcess> m_detect;
    QVariantMap m_session;
    QVariantMap m_space;
};
