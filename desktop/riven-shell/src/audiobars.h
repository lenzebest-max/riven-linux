#pragma once
// Real audio levels for the dock's now-playing pill (C11): runs `cava` (raw ASCII output) only while
// `active` is true (something plays and the pill is visible), and stops it right after.
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <QVariantList>

class AudioBars : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool active READ active WRITE setActive NOTIFY activeChanged)
    Q_PROPERTY(bool available READ available CONSTANT)
    Q_PROPERTY(QVariantList levels READ levels NOTIFY levelsChanged)   // 0..1 per bar
public:
    explicit AudioBars(QObject *parent = nullptr);
    ~AudioBars() override;
    bool active() const { return m_active; }
    bool available() const { return m_available; }
    QVariantList levels() const { return m_levels; }
    void setActive(bool on);

    static QVariantList parseFrame(const QByteArray &line, int maxRange = 100);   // "12;40;7;" -> [0.12, 0.4, 0.07]

Q_SIGNALS:
    void activeChanged();
    void levelsChanged();

private:
    QPointer<QProcess> m_cava;
    QByteArray m_buf;
    QVariantList m_levels;
    bool m_active = false, m_available = false;
};
