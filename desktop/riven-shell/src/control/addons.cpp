#include "addons.h"

#include <QJsonDocument>
#include <QJsonObject>

namespace {
const QString kAddons = QStringLiteral("/usr/lib/riven/riven-addons");

QVariantMap lastObject(const QByteArray &out)
{
    const QList<QByteArray> lines = out.split('\n');
    for (auto it = lines.crbegin(); it != lines.crend(); ++it) {
        const QJsonDocument d = QJsonDocument::fromJson(it->trimmed());
        if (d.isObject()) return d.object().toVariantMap();
    }
    return {};
}
}  // namespace

AddonsControl::AddonsControl(QObject *parent) : QObject(parent) {}

int AddonsControl::onCount() const
{
    int n = 0;
    for (const QVariant &v : m_items) n += v.toMap().value(QStringLiteral("on")).toBool();
    return n;
}

void AddonsControl::refresh()
{
    if (m_loading) return;
    m_loading = true;
    Q_EMIT changed();
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p](int, QProcess::ExitStatus) {
        const QVariantMap r = lastObject(p->readAllStandardOutput());
        p->deleteLater();
        m_loading = false;
        if (r.value(QStringLiteral("type")) == QLatin1String("data")) {
            m_items = r.value(QStringLiteral("items")).toList();
            m_categories = r.value(QStringLiteral("categories")).toStringList();
        } else {
            m_message = r.value(QStringLiteral("message"), tr("The add-on catalog could not be read.")).toString();
        }
        Q_EMIT changed();
    });
    p->start(kAddons, {QStringLiteral("--json"), QStringLiteral("list")});
}

void AddonsControl::set(const QString &id, bool on)
{
    auto *p = new QProcess(this);
    connect(p, &QProcess::finished, this, [this, p](int, QProcess::ExitStatus) {
        const QVariantMap r = lastObject(p->readAllStandardOutput());
        p->deleteLater();
        m_message = r.value(QStringLiteral("message")).toString();
        m_loading = false;
        refresh();                                    // exclusive groups change several rows
    });
    p->start(kAddons, {QStringLiteral("--json"), QStringLiteral("set"), id, on ? QStringLiteral("on") : QStringLiteral("off")});
}

QVariantList AddonsControl::filter(const QVariantList &items, const QString &category, const QString &text)
{
    QVariantList out;
    const QString t = text.trimmed();
    for (const QVariant &v : items) {
        const QVariantMap m = v.toMap();
        if (!category.isEmpty() && m.value(QStringLiteral("category")).toString() != category) continue;
        if (!t.isEmpty() && !m.value(QStringLiteral("name")).toString().contains(t, Qt::CaseInsensitive)
            && !m.value(QStringLiteral("desc")).toString().contains(t, Qt::CaseInsensitive)) continue;
        out.append(v);
    }
    return out;
}

QVariantList AddonsControl::filtered(const QString &category, const QString &text) const
{
    return filter(m_items, category, text);
}
