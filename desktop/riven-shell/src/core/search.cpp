#include "search.h"
#include "process.h"

#include <QDesktopServices>
#include <QDir>
#include <QDirIterator>
#include <QFile>
#include <QFileInfo>
#include <QPointer>
#include <QProcess>
#include <QRegularExpression>
#include <memory>
#include <QUrl>
#include <QtConcurrent/QtConcurrentRun>

FileSearch::FileSearch(QObject *parent) : QObject(parent)
{
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(180);
    connect(&m_debounce, &QTimer::timeout, this, [this] {
        const QString q = m_pending.trimmed();
        const int gen = ++m_generation;
        m_latest->store(gen);   // a search still running for an older query stops
        if (q.size() < 2) {
            m_results.clear();
            Q_EMIT resultsChanged();
            if (m_busy) { m_busy = false; Q_EMIT busyChanged(); }
            return;
        }
        if (!m_busy) { m_busy = true; Q_EMIT busyChanged(); }
        auto *watcher = new QFutureWatcher<QVariantList>(this);
        connect(watcher, &QFutureWatcher<QVariantList>::finished, this, [this, watcher, gen] {
            watcher->deleteLater();
            if (gen != m_generation) return;  // a newer query superseded this one
            m_results = watcher->result();
            m_busy = false;
            Q_EMIT resultsChanged();
            Q_EMIT busyChanged();
        });
        watcher->setFuture(QtConcurrent::run([q, gen, latest = m_latest] {
            // Breadth-first walk of the home folder that never enters hidden folders, caches
            // or build output (node_modules, target, __pycache__, ...), so the visit budget
            // goes to the user's own files. Stops as soon as a newer query starts.
            static const QStringList skip = {QStringLiteral("node_modules"), QStringLiteral("__pycache__"),
                QStringLiteral("target"), QStringLiteral("build"), QStringLiteral("dist"), QStringLiteral("venv"),
                QStringLiteral("snap"), QStringLiteral("Steam"), QStringLiteral("steamapps")};
            QVariantList exact, prefix, other;
            const QString home = QDir::homePath();
            QStringList queue{home};
            int visited = 0;
            while (!queue.isEmpty() && visited < 60000 && exact.size() + prefix.size() + other.size() < 60) {
                if (latest->load() != gen) return QVariantList{};
                const QString dir = queue.takeFirst();
                const int depth = dir.mid(home.size()).count(u'/');
                const QFileInfoList entries = QDir(dir).entryInfoList(QDir::AllEntries | QDir::NoDotAndDotDot | QDir::NoSymLinks);
                for (const QFileInfo &fi : entries) {
                    ++visited;
                    const QString name = fi.fileName();
                    if (name.startsWith(u'.')) continue;
                    if (fi.isDir() && depth < 6 && !skip.contains(name)) queue << fi.filePath();
                    const int at = name.indexOf(q, 0, Qt::CaseInsensitive);
                    if (at < 0) continue;
                    const QVariantMap m{{QStringLiteral("name"), name}, {QStringLiteral("path"), fi.filePath()},
                                        {QStringLiteral("dir"), QDir(home).relativeFilePath(fi.path())}, {QStringLiteral("isDir"), fi.isDir()}};
                    // Ranking: whole name, then names starting with the query, then the rest.
                    if (QFileInfo(name).completeBaseName().compare(q, Qt::CaseInsensitive) == 0) exact << m;
                    else if (at == 0) prefix << m;
                    else other << m;
                }
            }
            return (exact + prefix + other).mid(0, 30);
        }));
    });
}

void FileSearch::search(const QString &query)
{
    m_pending = query;
    m_debounce.start();
}

void FileSearch::open(const QString &path) { QDesktopServices::openUrl(QUrl::fromLocalFile(path)); }

void FileSearch::reveal(const QString &path)
{
    QProcess::startDetached(QStringLiteral("dolphin"), {QStringLiteral("--select"), path});
}

DevInfo::DevInfo(QObject *parent) : QObject(parent)
{
    m_timer.setInterval(60000);
    connect(&m_timer, &QTimer::timeout, this, &DevInfo::refresh);
}

QVariantList DevInfo::repos() const
{
    // Nothing is scanned until something shows the repositories (the Dev widget reads this, or sets active).
    if (!m_active && !m_activeSet && !m_lazyStart) {
        m_lazyStart = true;
        auto *self = const_cast<DevInfo *>(this);
        QMetaObject::invokeMethod(self, [self] { if (!self->m_activeSet) self->start(true); }, Qt::QueuedConnection);
    }
    return m_repos;
}

void DevInfo::setActive(bool on)
{
    m_activeSet = true;
    start(on);
}

void DevInfo::start(bool on)
{
    if (on == m_active) return;
    m_active = on;
    Q_EMIT activeChanged();
    if (!on) { m_timer.stop(); return; }
    m_timer.start();
    QTimer::singleShot(m_scannedOnce ? 0 : 4000, this, &DevInfo::refresh);   // the first time after login settles
}

// The widget runs `git status` by itself, every minute, in repositories the user may just
// have downloaded. A repository's own .git/config can make git run programs during status
// (core.fsmonitor, clean filters, includes pulling in more config). Status is only run
// when the repository config contains none of those; otherwise the widget shows the branch
// read straight from .git/HEAD, which runs nothing.
static bool repoConfigIsInert(const QString &repo)
{
    const QFileInfo dotgit(repo + QStringLiteral("/.git"));
    if (!dotgit.isDir()) return false;  // worktrees/submodules: ".git" file pointing elsewhere
    QFile f(dotgit.filePath() + QStringLiteral("/config"));
    if (!f.open(QIODevice::ReadOnly)) return false;
    const QString cfg = QString::fromUtf8(f.read(256 * 1024)).toLower();
    static const QRegularExpression risky(QStringLiteral(
        "fsmonitor|\\[\\s*filter|textconv|\\[\\s*include|includeif|hookspath|sshcommand|askpass|editor|pager"));
    return !risky.match(cfg).hasMatch();
}

static QString branchFromHead(const QString &repo)
{
    QFile f(repo + QStringLiteral("/.git/HEAD"));
    if (!f.open(QIODevice::ReadOnly)) return {};
    const QString head = QString::fromUtf8(f.read(512)).trimmed();
    return head.startsWith(QLatin1String("ref: refs/heads/")) ? head.mid(16) : head.left(8);
}

void DevInfo::refresh()
{
    m_scannedOnce = true;
    if (!riven::have(QStringLiteral("git")))
        return;
    QStringList repos;
    const QString home = QDir::homePath();
    for (const QString &root : {home, home + QStringLiteral("/Projects"), home + QStringLiteral("/src"), home + QStringLiteral("/code"),
                                home + QStringLiteral("/dev"), home + QStringLiteral("/git")}) {
        QDir d(root);
        if (!d.exists()) continue;
        if (QFileInfo::exists(root + QStringLiteral("/.git")) && root != home) repos << root;
        for (const QString &sub : d.entryList(QDir::Dirs | QDir::NoDotAndDotDot))
            if (QFileInfo::exists(d.filePath(sub) + QStringLiteral("/.git")) && !repos.contains(d.filePath(sub)))
                repos << d.filePath(sub);
    }
    repos = repos.mid(0, 6);
    auto results = std::make_shared<QVariantList>();
    auto remaining = std::make_shared<int>(int(repos.size()));
    if (repos.isEmpty()) { m_repos.clear(); Q_EMIT reposChanged(); return; }
    for (const QString &r : std::as_const(repos)) {
        if (!repoConfigIsInert(r)) {
            *results << QVariantMap{{QStringLiteral("name"), QFileInfo(r).fileName()}, {QStringLiteral("path"), r},
                                    {QStringLiteral("branch"), branchFromHead(r)}, {QStringLiteral("changes"), -1},
                                    {QStringLiteral("ahead"), 0}, {QStringLiteral("behind"), 0}};
            if (--*remaining == 0) { m_repos = *results; Q_EMIT reposChanged(); }
            continue;
        }
        // --no-optional-locks: never write to the repository; fsmonitor off as a second guard.
        riven::run(this, QStringLiteral("git"), {QStringLiteral("-C"), r, QStringLiteral("-c"), QStringLiteral("core.fsmonitor=false"),
                                                 QStringLiteral("--no-optional-locks"), QStringLiteral("status"),
                                                 QStringLiteral("--porcelain=v1"), QStringLiteral("-b")},
                   [this, r, results, remaining](const riven::CmdResult &res) {
            if (res.ok()) {
                const QStringList lines = res.out.split(u'\n', Qt::SkipEmptyParts);
                const QString head = lines.value(0);  // "## main...origin/main [ahead 1, behind 2]"
                QString branch = head.mid(3).section(QLatin1String("..."), 0, 0).section(u' ', 0, 0);
                static const QRegularExpression ab(QStringLiteral("ahead (\\d+)|behind (\\d+)"));
                int ahead = 0, behind = 0;
                for (auto it = ab.globalMatch(head); it.hasNext();) {
                    auto m = it.next();
                    if (!m.captured(1).isEmpty()) ahead = m.captured(1).toInt();
                    if (!m.captured(2).isEmpty()) behind = m.captured(2).toInt();
                }
                *results << QVariantMap{{QStringLiteral("name"), QFileInfo(r).fileName()}, {QStringLiteral("path"), r},
                                        {QStringLiteral("branch"), branch}, {QStringLiteral("changes"), int(lines.size()) - 1},
                                        {QStringLiteral("ahead"), ahead}, {QStringLiteral("behind"), behind}};
            }
            if (--*remaining == 0) {
                m_repos = *results;
                Q_EMIT reposChanged();
            }
        });
    }
}

void DevInfo::openTerminal(const QString &path)
{
    QProcess::startDetached(QStringLiteral("konsole"), {QStringLiteral("--workdir"), path});
}
