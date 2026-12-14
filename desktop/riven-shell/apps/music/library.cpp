#include "library.h"

#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QFileInfo>
#include <QFutureWatcher>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QUrl>
#include <QtConcurrent/QtConcurrentRun>

namespace {
const QStringList kAudio{QStringLiteral("*.mp3"), QStringLiteral("*.flac"), QStringLiteral("*.ogg"), QStringLiteral("*.opus"),
                         QStringLiteral("*.m4a"), QStringLiteral("*.aac"), QStringLiteral("*.wav"), QStringLiteral("*.wma")};

QString coverFor(const QString &dir)
{
    for (const char *n : {"cover.jpg", "cover.png", "folder.jpg", "folder.png", "front.jpg", "Cover.jpg", "Folder.jpg", "AlbumArt.jpg"}) {
        const QString p = dir + QLatin1Char('/') + QLatin1String(n);
        if (QFile::exists(p)) return QUrl::fromLocalFile(p).toString();
    }
    return {};
}

QVariantList scanDirs(const QStringList &roots)
{
    QVariantList out;
    for (const QString &root : roots) {
        QDirIterator it(root, kAudio, QDir::Files | QDir::Readable, QDirIterator::Subdirectories | QDirIterator::FollowSymlinks);
        while (it.hasNext() && out.size() < 20000) {
            const QString path = it.next();
            QVariantMap t = MusicLibrary::guessTags(path);
            t[QStringLiteral("path")] = path;
            t[QStringLiteral("url")] = QUrl::fromLocalFile(path).toString();
            t[QStringLiteral("cover")] = coverFor(QFileInfo(path).absolutePath());
            out.append(t);
        }
    }
    std::sort(out.begin(), out.end(), [](const QVariant &a, const QVariant &b) {
        const QVariantMap x = a.toMap(), y = b.toMap();
        const int c = QString::localeAwareCompare(x.value(QStringLiteral("album")).toString(), y.value(QStringLiteral("album")).toString());
        return c != 0 ? c < 0 : x.value(QStringLiteral("path")).toString() < y.value(QStringLiteral("path")).toString();
    });
    return out;
}
}  // namespace

MusicLibrary::MusicLibrary(QObject *parent) : QObject(parent) { scan(); }

void MusicLibrary::scan()
{
    if (m_scanning) return;
    m_scanning = true;
    Q_EMIT changed();
    const QStringList roots{QStandardPaths::writableLocation(QStandardPaths::MusicLocation)};
    auto *w = new QFutureWatcher<QVariantList>(this);
    connect(w, &QFutureWatcher<QVariantList>::finished, this, [this, w] {
        m_tracks = w->result();
        m_scanning = false;
        w->deleteLater();
        Q_EMIT changed();
    });
    w->setFuture(QtConcurrent::run(scanDirs, roots));
}

QVariantMap MusicLibrary::guessTags(const QString &path)
{
    const QFileInfo fi(path);
    QString base = fi.completeBaseName();
    base.remove(QRegularExpression(QStringLiteral("^\\d{1,3}[ ._-]+")));       // "01 - " track numbers
    QString artist, title = base;
    const int dash = base.indexOf(QLatin1String(" - "));
    if (dash > 0) { artist = base.left(dash).trimmed(); title = base.mid(dash + 3).trimmed(); }
    const QString album = fi.dir().dirName();
    if (artist.isEmpty() && fi.dir().cdUp()) {
        QDir parent = fi.dir(); parent.cdUp();
        const QString p = parent.dirName();
        if (!p.isEmpty() && p != QLatin1String("Music")) artist = p;                 // Music/Artist/Album/song
    }
    return {{QStringLiteral("title"), title.replace(QLatin1Char('_'), QLatin1Char(' '))}, {QStringLiteral("artist"), artist},
            {QStringLiteral("album"), album}};
}

QVariantList MusicLibrary::parseLrc(const QString &text)
{
    QVariantList out;
    static const QRegularExpression tag(QStringLiteral("\\[(\\d{1,3}):(\\d{1,2})(?:[.:](\\d{1,3}))?\\]"));
    for (const QString &raw : text.split(QLatin1Char('\n'))) {
        const QString line = raw.trimmed();
        QList<qint64> times;
        int pos = 0;
        auto m = tag.match(line, pos);
        while (m.hasMatch() && m.capturedStart() == pos) {   // one line may carry several time tags
            QString frac = m.captured(3);
            const qint64 ms = frac.isEmpty() ? 0 : frac.leftJustified(3, QLatin1Char('0')).left(3).toLongLong();
            times << m.captured(1).toLongLong() * 60000 + m.captured(2).toLongLong() * 1000 + ms;
            pos = m.capturedEnd();
            m = tag.match(line, pos);
        }
        const QString words = line.mid(pos).trimmed();
        for (qint64 t : times) out.append(QVariantMap{{QStringLiteral("t"), t}, {QStringLiteral("text"), words}});
    }
    std::sort(out.begin(), out.end(), [](const QVariant &a, const QVariant &b) {
        return a.toMap().value(QStringLiteral("t")).toLongLong() < b.toMap().value(QStringLiteral("t")).toLongLong();
    });
    return out;
}

QVariantList MusicLibrary::lyrics(const QString &audioPath) const
{
    const QFileInfo fi(audioPath);
    for (const QString &p : {fi.absolutePath() + QLatin1Char('/') + fi.completeBaseName() + QStringLiteral(".lrc"),
                             fi.absolutePath() + QStringLiteral("/lyrics/") + fi.completeBaseName() + QStringLiteral(".lrc")}) {
        QFile f(p);
        if (f.open(QIODevice::ReadOnly)) return parseLrc(QString::fromUtf8(f.readAll()));
    }
    return {};
}
