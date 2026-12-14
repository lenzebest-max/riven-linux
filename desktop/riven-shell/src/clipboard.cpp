#include "clipboard.h"

#include <QDateTime>
#include <QStandardPaths>
#include <QTimer>

namespace {
// Run for every clipboard change: secrets from password managers become an empty record.
const char *kWatchScript =
    "if wl-paste -n -l 2>/dev/null | grep -q -e x-kde-passwordManagerHint -e x-kde-secret; then cat >/dev/null; "
    "else cat; fi; printf '\\036'";
constexpr char kSep = '\036';
}

ClipboardHistory::ClipboardHistory(QObject *parent) : QObject(parent)
{
    m_available = !QStandardPaths::findExecutable(QStringLiteral("wl-paste")).isEmpty();
    if (m_available) QTimer::singleShot(2000, this, &ClipboardHistory::start);   // after the compositor is up
}

ClipboardHistory::~ClipboardHistory()
{
    if (m_watch) { m_watch->disconnect(this); m_watch->kill(); m_watch->waitForFinished(500); }
}

void ClipboardHistory::start()
{
    m_watch = new QProcess(this);
    connect(m_watch, &QProcess::readyReadStandardOutput, this, [this] {
        m_buf += m_watch->readAllStandardOutput();
        int i;
        while ((i = m_buf.indexOf(kSep)) >= 0) {
            const QString text = QString::fromUtf8(m_buf.left(i));
            m_buf.remove(0, i + 1);
            if (text.trimmed().isEmpty() || text.size() > 100000) continue;
            if (!m_ignoreNext.isNull() && text == m_ignoreNext) { m_ignoreNext.clear(); continue; }
            m_items = added(m_items, text);
            Q_EMIT changed();
        }
    });
    connect(m_watch, &QProcess::finished, this, [this] {   // compositor restarted: watch again
        m_watch->deleteLater(); m_watch = nullptr;
        QTimer::singleShot(3000, this, &ClipboardHistory::start);
    });
    m_watch->start(QStringLiteral("wl-paste"), {QStringLiteral("--type"), QStringLiteral("text"), QStringLiteral("--watch"), QStringLiteral("sh"), QStringLiteral("-c"), QString::fromLatin1(kWatchScript)});
}

QVariantList ClipboardHistory::added(const QVariantList &items, const QString &text, int cap)
{
    QVariantList out;
    bool pinned = false;
    for (const QVariant &v : items) {
        const QVariantMap m = v.toMap();
        if (m.value(QStringLiteral("text")).toString() == text) { pinned = m.value(QStringLiteral("pinned")).toBool(); continue; }
        out.append(v);
    }
    out.prepend(QVariantMap{{QStringLiteral("text"), text}, {QStringLiteral("pinned"), pinned},
                            {QStringLiteral("time"), QDateTime::currentSecsSinceEpoch()}});
    // over the cap: drop the oldest unpinned entries
    for (int i = out.size() - 1; out.size() > cap && i >= 0; --i)
        if (!out[i].toMap().value(QStringLiteral("pinned")).toBool()) out.removeAt(i);
    return out;
}

void ClipboardHistory::copy(int index)
{
    if (index < 0 || index >= m_items.size()) return;
    const QString text = m_items[index].toMap().value(QStringLiteral("text")).toString();
    m_ignoreNext = text;
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, p, &QObject::deleteLater);
    p->start(QStringLiteral("wl-copy"), {});
    p->write(text.toUtf8());
    p->closeWriteChannel();
    m_items = added(m_items, text);          // moves to the top
    Q_EMIT changed();
}

void ClipboardHistory::copyText(const QString &text)
{
    if (text.isEmpty()) return;
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, p, &QObject::deleteLater);
    p->start(QStringLiteral("wl-copy"), {});
    p->write(text.toUtf8());
    p->closeWriteChannel();
}

void ClipboardHistory::togglePin(int index)
{
    if (index < 0 || index >= m_items.size()) return;
    QVariantMap m = m_items[index].toMap();
    m[QStringLiteral("pinned")] = !m.value(QStringLiteral("pinned")).toBool();
    m_items[index] = m;
    Q_EMIT changed();
}

void ClipboardHistory::remove(int index)
{
    if (index < 0 || index >= m_items.size()) return;
    m_items.removeAt(index);
    Q_EMIT changed();
}

void ClipboardHistory::clear()
{
    QVariantList keep;
    for (const QVariant &v : std::as_const(m_items))
        if (v.toMap().value(QStringLiteral("pinned")).toBool()) keep.append(v);
    m_items = keep;
    Q_EMIT changed();
}

void ClipboardHistory::wipe()
{
    m_items.clear();
    QProcess::startDetached(QStringLiteral("wl-copy"), {QStringLiteral("--clear")});
    Q_EMIT changed();
}
