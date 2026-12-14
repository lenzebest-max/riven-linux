#include "audiobars.h"

#include <QDir>
#include <QFile>
#include <QStandardPaths>

namespace {
const char *kConfig =
    "[general]\nbars = 8\nframerate = 30\nautosens = 1\n\n"
    "[input]\nmethod = pulse\nsource = auto\n\n"
    "[output]\nmethod = raw\nraw_target = /dev/stdout\ndata_format = ascii\nascii_max_range = 100\nbar_delimiter = 59\nframe_delimiter = 10\n";
}

AudioBars::AudioBars(QObject *parent) : QObject(parent)
{
    m_available = !QStandardPaths::findExecutable(QStringLiteral("cava")).isEmpty();
}

AudioBars::~AudioBars() { setActive(false); }

QVariantList AudioBars::parseFrame(const QByteArray &line, int maxRange)
{
    QVariantList out;
    for (const QByteArray &part : line.split(';')) {
        const QByteArray t = part.trimmed();
        if (t.isEmpty()) continue;
        bool ok = false;
        const int v = t.toInt(&ok);
        if (ok) out.append(qBound(0.0, double(v) / maxRange, 1.0));
    }
    return out;
}

void AudioBars::setActive(bool on)
{
    if (on == m_active) return;
    m_active = on;
    Q_EMIT activeChanged();
    if (!on) {
        if (m_cava) { m_cava->disconnect(this); m_cava->kill(); m_cava->waitForFinished(300); m_cava->deleteLater(); m_cava = nullptr; }
        m_levels.clear();
        Q_EMIT levelsChanged();
        return;
    }
    if (!m_available) return;
    const QString dir = QStandardPaths::writableLocation(QStandardPaths::RuntimeLocation);
    const QString conf = (dir.isEmpty() ? QDir::tempPath() : dir) + QStringLiteral("/riven-cava.conf");
    QFile f(conf);
    if (f.open(QIODevice::WriteOnly | QIODevice::Truncate)) f.write(kConfig);
    f.close();
    m_cava = new QProcess(this);
    connect(m_cava, &QProcess::readyReadStandardOutput, this, [this] {
        m_buf += m_cava->readAllStandardOutput();
        const int nl = m_buf.lastIndexOf('\n');
        if (nl < 0) return;
        const QByteArray frames = m_buf.left(nl);
        m_buf.remove(0, nl + 1);
        const int prev = frames.lastIndexOf('\n');                    // newest complete frame only
        m_levels = parseFrame(prev < 0 ? frames : frames.mid(prev + 1));
        Q_EMIT levelsChanged();
    });
    m_cava->start(QStringLiteral("cava"), {QStringLiteral("-p"), conf});
}
