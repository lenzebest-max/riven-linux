#pragma once
// Launcher file search (names under $HOME, bounded and off the GUI thread) and
// the developer widget's Git repository status.
#include <QFutureWatcher>
#include <QObject>
#include <QTimer>
#include <QVariantList>
#include <atomic>
#include <memory>

class FileSearch : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList results READ results NOTIFY resultsChanged)   // [{name, path, dir, isDir}]
    Q_PROPERTY(bool busy READ busy NOTIFY busyChanged)
public:
    explicit FileSearch(QObject *parent = nullptr);
    QVariantList results() const { return m_results; }
    bool busy() const { return m_busy; }
    Q_INVOKABLE void search(const QString &query);
    Q_INVOKABLE void open(const QString &path);
    Q_INVOKABLE void reveal(const QString &path);
Q_SIGNALS:
    void resultsChanged();
    void busyChanged();
private:
    QVariantList m_results;
    QString m_pending;
    bool m_busy = false;
    int m_generation = 0;
    // Latest query number, shared with the search thread so a superseded search stops early.
    std::shared_ptr<std::atomic<int>> m_latest = std::make_shared<std::atomic<int>>(0);
    QTimer m_debounce;
};

class DevInfo : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList repos READ repos NOTIFY reposChanged)   // [{name, path, branch, changes, ahead, behind}]
    Q_PROPERTY(bool active READ active WRITE setActive NOTIFY activeChanged)
public:
    explicit DevInfo(QObject *parent = nullptr);
    QVariantList repos() const;
    bool active() const { return m_active; }
    void setActive(bool on);
    Q_INVOKABLE void refresh();
    Q_INVOKABLE void openTerminal(const QString &path);
Q_SIGNALS:
    void reposChanged();
    void activeChanged();
private:
    void start(bool on);
    QVariantList m_repos;
    QTimer m_timer;
    bool m_active = false;
    bool m_activeSet = false;   // something set "active" explicitly: repos() must not start scanning on its own
    mutable bool m_lazyStart = false;   // repos() (const, read by QML) schedules the first scan
    bool m_scannedOnce = false;
};
