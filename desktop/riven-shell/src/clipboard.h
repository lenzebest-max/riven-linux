#pragma once
// Clipboard history (Super+V): the last 50 texts you copied, kept in memory only (never written to
// disk). Watches the Wayland clipboard with `wl-paste --watch` (KWin's data-control protocol) and
// skips anything a password manager marks as secret (x-kde-passwordManagerHint). Pinned entries stay.
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QVariantList>

class ClipboardHistory : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList items READ items NOTIFY changed)     // [{text, pinned, time}] newest first
    Q_PROPERTY(bool available READ available NOTIFY changed)
public:
    explicit ClipboardHistory(QObject *parent = nullptr);
    ~ClipboardHistory() override;
    QVariantList items() const { return m_items; }
    bool available() const { return m_available; }

    Q_INVOKABLE void copy(int index);        // put an entry back on the clipboard
    Q_INVOKABLE void copyText(const QString &text);   // put new text on the clipboard (emoji panel)
    Q_INVOKABLE void togglePin(int index);
    Q_INVOKABLE void remove(int index);
    Q_INVOKABLE void clear();                // keeps pinned entries
    Q_INVOKABLE void wipe();                 // panic: everything, and the clipboard itself
    void setClearOnLock(bool on) { m_clearOnLock = on; }

public Q_SLOTS:
    void screenLocked(bool active) { if (active && m_clearOnLock) clear(); }   // org.freedesktop.ScreenSaver ActiveChanged

public:
    // Pure helper (unit-tested): add text to a history list (dedupe, newest first, pinned kept, cap).
    static QVariantList added(const QVariantList &items, const QString &text, int cap = 50);

Q_SIGNALS:
    void changed();

private:
    void start();
    QPointer<QProcess> m_watch;
    QByteArray m_buf;
    QVariantList m_items;
    bool m_available = false;
    QString m_ignoreNext;                    // our own copy() coming back from the watcher
    bool m_clearOnLock = false;
};
