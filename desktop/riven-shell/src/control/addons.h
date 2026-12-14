#pragma once
// Add-on Center back end: runs /usr/lib/riven/riven-addons (list / set) and keeps the catalog with
// each add-on's state. Changing one updates the list in place right away.
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QStringList>
#include <QVariantList>

class AddonsControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList items READ items NOTIFY changed)
    Q_PROPERTY(QStringList categories READ categories NOTIFY changed)
    Q_PROPERTY(int onCount READ onCount NOTIFY changed)
    Q_PROPERTY(bool loading READ loading NOTIFY changed)
    Q_PROPERTY(QString message READ message NOTIFY changed)
public:
    explicit AddonsControl(QObject *parent = nullptr);
    QVariantList items() const { return m_items; }
    QStringList categories() const { return m_categories; }
    int onCount() const;
    bool loading() const { return m_loading; }
    QString message() const { return m_message; }

    Q_INVOKABLE void refresh();
    Q_INVOKABLE void set(const QString &id, bool on);
    // Items of a category (or all) whose name/description contain the text
    Q_INVOKABLE QVariantList filtered(const QString &category, const QString &text) const;
    static QVariantList filter(const QVariantList &items, const QString &category, const QString &text);

Q_SIGNALS:
    void changed();

private:
    QVariantList m_items;
    QStringList m_categories;
    bool m_loading = false;
    QString m_message;
};
