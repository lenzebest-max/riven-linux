#pragma once
// Launcher add-ons: search shortcuts ("!yt cats", ~10,000 from Kagi's MIT list), text shortcuts
// (":shrug", ":date"), and a unit converter ("5 km in mi"). Each can be switched off in the
// Add-on Center (~/.config/riven/addons.json); single shortcuts too.
#include <QDateTime>
#include <QFileSystemWatcher>
#include <QHash>
#include <QObject>
#include <QSet>
#include <QVariantList>

class LauncherExtras : public QObject {
    Q_OBJECT
    // Recent files for the launcher: the newest 5 entries of ~/.local/share/recently-used.xbel (the list every
    // Qt/GTK app writes) as [{path, name, dir}], read on a worker thread and only when the file changed.
    // QML: call refreshRecent() when the launcher opens and show Extras.recent.
    Q_PROPERTY(QVariantList recent READ recent NOTIFY recentChanged)
public:
    explicit LauncherExtras(QObject *parent = nullptr);
    Q_INVOKABLE QVariantList query(const QString &text) const;     // [{kind: web|snippet|convert, title, sub, value|url}]
    Q_INVOKABLE void openUrl(const QString &url) const;
    QVariantList recent() const { return m_recent; }
    Q_INVOKABLE void refreshRecent();
    static QVariantList parseRecent(const QByteArray &xbel, int max = 5);   // (unit-testable)

    // Pure helpers (unit-tested)
    static bool convert(double value, const QString &from, const QString &to, double *out, QString *unitTo);
    static QString expand(const QString &snippet);
    static QString formatNumber(double v);

Q_SIGNALS:
    void recentChanged();

private:
    void loadState();
    QVariantList m_recent;
    QDateTime m_recentMtime;
    qint64 m_recentSize = -1;
    bool m_recentBusy = false;
    QDateTime m_stateMtime;
    QHash<QString, QVariantMap> m_bangs;          // trigger -> {s, u, d}
    QList<QPair<QString, QString>> m_snippets;    // key, text
    QSet<QString> m_off;                          // add-on ids switched off
    QFileSystemWatcher m_watch;
};
