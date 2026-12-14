#include "launcherextras.h"

#include <QDateTime>
#include <QDesktopServices>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QHostInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QNetworkInterface>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QSysInfo>
#include <QUrl>
#include <QUuid>
#include <QFutureWatcher>
#include <QtConcurrent/QtConcurrentRun>
#include <algorithm>
#include <cmath>

namespace {
const QString kShare = QStringLiteral("/usr/share/riven/addons");

QString stateFile()
{
    return QStandardPaths::writableLocation(QStandardPaths::GenericConfigLocation) + QStringLiteral("/riven/addons.json");
}

struct Unit { const char *name; const char *kind; double factor; };   // factor to the kind's base unit
const Unit kUnits[] = {
    {"m", "length", 1}, {"km", "length", 1000}, {"cm", "length", 0.01}, {"mm", "length", 0.001}, {"um", "length", 1e-6}, {"nm", "length", 1e-9},
    {"mi", "length", 1609.344}, {"yd", "length", 0.9144}, {"ft", "length", 0.3048}, {"in", "length", 0.0254}, {"nmi", "length", 1852},
    {"kg", "mass", 1}, {"g", "mass", 0.001}, {"mg", "mass", 1e-6}, {"t", "mass", 1000}, {"lb", "mass", 0.45359237}, {"oz", "mass", 0.028349523125}, {"st", "mass", 6.35029318},
    {"s", "time", 1}, {"ms", "time", 0.001}, {"min", "time", 60}, {"h", "time", 3600}, {"d", "time", 86400}, {"wk", "time", 604800}, {"y", "time", 31557600},
    {"b", "data", 1}, {"kb", "data", 1e3}, {"mb", "data", 1e6}, {"gb", "data", 1e9}, {"tb", "data", 1e12}, {"kib", "data", 1024}, {"mib", "data", 1048576},
    {"gib", "data", 1073741824}, {"tib", "data", 1099511627776.0}, {"bit", "data", 0.125},
    {"kmh", "speed", 1 / 3.6}, {"mph", "speed", 0.44704}, {"m/s", "speed", 1}, {"kn", "speed", 0.514444},
    {"m2", "area", 1}, {"km2", "area", 1e6}, {"ha", "area", 1e4}, {"acre", "area", 4046.8564224}, {"ft2", "area", 0.09290304},
    {"l", "volume", 1}, {"ml", "volume", 0.001}, {"m3", "volume", 1000}, {"gal", "volume", 3.785411784}, {"qt", "volume", 0.946352946},
    {"pt", "volume", 0.473176473}, {"cup", "volume", 0.2365882365}, {"floz", "volume", 0.0295735295625},
    {"j", "energy", 1}, {"kj", "energy", 1000}, {"cal", "energy", 4.184}, {"kcal", "energy", 4184}, {"wh", "energy", 3600}, {"kwh", "energy", 3.6e6},
    {"pa", "pressure", 1}, {"kpa", "pressure", 1000}, {"bar", "pressure", 1e5}, {"psi", "pressure", 6894.757293168}, {"atm", "pressure", 101325},
    {"c", "temp", 0}, {"f", "temp", 0}, {"k", "temp", 0},
};

QString canon(QString u)
{
    u = u.toLower().remove(QLatin1Char('.'));
    static const QHash<QString, QString> alias{
        {QStringLiteral("meter"), QStringLiteral("m")}, {QStringLiteral("meters"), QStringLiteral("m")}, {QStringLiteral("metre"), QStringLiteral("m")},
        {QStringLiteral("miles"), QStringLiteral("mi")}, {QStringLiteral("mile"), QStringLiteral("mi")}, {QStringLiteral("feet"), QStringLiteral("ft")},
        {QStringLiteral("foot"), QStringLiteral("ft")}, {QStringLiteral("inch"), QStringLiteral("in")}, {QStringLiteral("inches"), QStringLiteral("in")},
        {QStringLiteral("µm"), QStringLiteral("um")}, {QStringLiteral("lbs"), QStringLiteral("lb")}, {QStringLiteral("pound"), QStringLiteral("lb")},
        {QStringLiteral("pounds"), QStringLiteral("lb")}, {QStringLiteral("kilo"), QStringLiteral("kg")}, {QStringLiteral("kilos"), QStringLiteral("kg")},
        {QStringLiteral("sec"), QStringLiteral("s")}, {QStringLiteral("hour"), QStringLiteral("h")}, {QStringLiteral("hours"), QStringLiteral("h")},
        {QStringLiteral("hr"), QStringLiteral("h")}, {QStringLiteral("day"), QStringLiteral("d")}, {QStringLiteral("days"), QStringLiteral("d")},
        {QStringLiteral("week"), QStringLiteral("wk")}, {QStringLiteral("weeks"), QStringLiteral("wk")}, {QStringLiteral("year"), QStringLiteral("y")},
        {QStringLiteral("years"), QStringLiteral("y")}, {QStringLiteral("km/h"), QStringLiteral("kmh")}, {QStringLiteral("kph"), QStringLiteral("kmh")},
        {QStringLiteral("knots"), QStringLiteral("kn")}, {QStringLiteral("liter"), QStringLiteral("l")}, {QStringLiteral("litre"), QStringLiteral("l")},
        {QStringLiteral("liters"), QStringLiteral("l")}, {QStringLiteral("gallon"), QStringLiteral("gal")}, {QStringLiteral("gallons"), QStringLiteral("gal")},
        {QStringLiteral("°c"), QStringLiteral("c")}, {QStringLiteral("°f"), QStringLiteral("f")}, {QStringLiteral("celsius"), QStringLiteral("c")},
        {QStringLiteral("fahrenheit"), QStringLiteral("f")}, {QStringLiteral("kelvin"), QStringLiteral("k")}, {QStringLiteral("bytes"), QStringLiteral("b")},
        {QStringLiteral("m²"), QStringLiteral("m2")}, {QStringLiteral("km²"), QStringLiteral("km2")}, {QStringLiteral("m³"), QStringLiteral("m3")},
        {QStringLiteral("acres"), QStringLiteral("acre")}, {QStringLiteral("cups"), QStringLiteral("cup")}, {QStringLiteral("ounce"), QStringLiteral("oz")},
        {QStringLiteral("ounces"), QStringLiteral("oz")}, {QStringLiteral("tonne"), QStringLiteral("t")}, {QStringLiteral("tonnes"), QStringLiteral("t")},
    };
    return alias.value(u, u);
}

const Unit *findUnit(const QString &u)
{
    for (const Unit &x : kUnits)
        if (u == QLatin1String(x.name)) return &x;
    return nullptr;
}
}  // namespace

LauncherExtras::LauncherExtras(QObject *parent) : QObject(parent)
{
    // ~10,000 search shortcuts: parsed on a worker thread, so the shell's first frame never waits for them.
    using Bangs = QHash<QString, QVariantMap>;
    auto *bw = new QFutureWatcher<Bangs>(this);
    connect(bw, &QFutureWatcher<Bangs>::finished, this, [this, bw] { m_bangs = bw->result(); bw->deleteLater(); });
    bw->setFuture(QtConcurrent::run([] {
        Bangs bangs;
        QFile b(kShare + QStringLiteral("/bangs.json"));
        if (b.open(QIODevice::ReadOnly)) {
            const QJsonArray arr = QJsonDocument::fromJson(b.readAll()).array();
            bangs.reserve(arr.size());
            for (const QJsonValue &v : arr) {
                const QJsonObject o = v.toObject();
                bangs.insert(o.value(QStringLiteral("t")).toString(),
                             {{QStringLiteral("s"), o.value(QStringLiteral("s")).toString()}, {QStringLiteral("u"), o.value(QStringLiteral("u")).toString()}});
            }
        }
        return bangs;
    }));
    QFile s(kShare + QStringLiteral("/snippets.json"));
    if (s.open(QIODevice::ReadOnly))
        for (const QJsonValue &v : QJsonDocument::fromJson(s.readAll()).array())
            m_snippets.append({v.toObject().value(QStringLiteral("k")).toString(), v.toObject().value(QStringLiteral("v")).toString()});
    loadState();
    QDir().mkpath(QFileInfo(stateFile()).absolutePath());
    m_watch.addPath(QFileInfo(stateFile()).absolutePath());
    connect(&m_watch, &QFileSystemWatcher::directoryChanged, this, [this] { loadState(); });
}

// The launcher's recent files, the way it read them in QML before (same order, same fields), in C++.
QVariantList LauncherExtras::parseRecent(const QByteArray &xbel, int max)
{
    static const QRegularExpression re(QStringLiteral("<bookmark\\s+href=\"file://([^\"]+)\"[^>]*modified=\"([^\"]+)\""));
    static const QRegularExpression ext(QStringLiteral("\\.[A-Za-z0-9]{1,5}$"));
    QList<QPair<QString, QString>> items;   // modified, path
    const QString text = QString::fromUtf8(xbel);
    for (auto it = re.globalMatch(text); it.hasNext();) {
        const QRegularExpressionMatch m = it.next();
        items.append({m.captured(2), QUrl::fromPercentEncoding(m.captured(1).toUtf8())});
    }
    std::stable_sort(items.begin(), items.end(), [](const auto &a, const auto &b) { return a.first > b.first; });
    QSet<QString> seen;
    QVariantList out;
    for (const auto &i : std::as_const(items)) {
        if (out.size() >= max) break;
        if (seen.contains(i.second)) continue;
        seen.insert(i.second);
        const QString name = i.second.section(u'/', -1);
        out << QVariantMap{{QStringLiteral("path"), i.second}, {QStringLiteral("name"), name.isEmpty() ? i.second : name},
                           {QStringLiteral("dir"), !ext.match(i.second).hasMatch()}};
    }
    return out;
}

void LauncherExtras::refreshRecent()
{
    const QString file = QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation) + QStringLiteral("/recently-used.xbel");
    const QFileInfo fi(file);
    const QDateTime mtime = fi.exists() ? fi.lastModified() : QDateTime();
    const qint64 size = fi.exists() ? fi.size() : -1;
    if (m_recentBusy || (mtime == m_recentMtime && size == m_recentSize))
        return;   // unchanged since the last read (or a read is running)
    m_recentMtime = mtime;
    m_recentSize = size;
    if (size < 0) {
        if (!m_recent.isEmpty()) { m_recent.clear(); Q_EMIT recentChanged(); }
        return;
    }
    m_recentBusy = true;
    auto *w = new QFutureWatcher<QVariantList>(this);
    connect(w, &QFutureWatcher<QVariantList>::finished, this, [this, w] {
        m_recentBusy = false;
        const QVariantList list = w->result();
        w->deleteLater();
        if (list != m_recent) { m_recent = list; Q_EMIT recentChanged(); }
    });
    w->setFuture(QtConcurrent::run([file] {
        QFile f(file);
        return f.open(QIODevice::ReadOnly) ? parseRecent(f.readAll()) : QVariantList{};
    }));
}

void LauncherExtras::loadState()
{
    // The folder also holds shell.json, which changes far more often: read addons.json only when it changed.
    const QFileInfo fi(stateFile());
    const QDateTime mtime = fi.exists() ? fi.lastModified() : QDateTime();
    if (m_stateMtime.isValid() && mtime == m_stateMtime)
        return;
    m_stateMtime = mtime;
    m_off.clear();
    QFile f(stateFile());
    if (!f.open(QIODevice::ReadOnly)) return;
    const QJsonObject st = QJsonDocument::fromJson(f.readAll()).object().value(QStringLiteral("state")).toObject();
    for (auto it = st.begin(); it != st.end(); ++it)
        if (!it.value().toBool()) m_off.insert(it.key());
}

QString LauncherExtras::formatNumber(double v)
{
    if (std::fabs(v) >= 1e9 || (std::fabs(v) < 1e-4 && v != 0)) return QString::number(v, 'g', 6);
    QString s = QString::number(v, 'f', 4);
    while (s.contains(QLatin1Char('.')) && (s.endsWith(QLatin1Char('0')) || s.endsWith(QLatin1Char('.')))) s.chop(1);
    return s;
}

bool LauncherExtras::convert(double value, const QString &fromRaw, const QString &toRaw, double *out, QString *unitTo)
{
    const QString from = canon(fromRaw), to = canon(toRaw);
    const Unit *a = findUnit(from), *b = findUnit(to);
    if (!a || !b || qstrcmp(a->kind, b->kind) != 0 || a == b) return false;
    double r;
    if (qstrcmp(a->kind, "temp") == 0) {
        const double c = from == QLatin1String("c") ? value : from == QLatin1String("f") ? (value - 32) * 5 / 9 : value - 273.15;
        r = to == QLatin1String("c") ? c : to == QLatin1String("f") ? c * 9 / 5 + 32 : c + 273.15;
    } else {
        r = value * a->factor / b->factor;
    }
    if (out) *out = r;
    if (unitTo) *unitTo = QLatin1String(b->name);
    return true;
}

QString LauncherExtras::expand(const QString &snippet)
{
    QString s = snippet;
    const QDateTime now = QDateTime::currentDateTime();
    QString ip;
    if (s.contains(QLatin1String("{ip}")))
        for (const QHostAddress &a : QNetworkInterface::allAddresses())
            if (a.protocol() == QAbstractSocket::IPv4Protocol && !a.isLoopback()) { ip = a.toString(); break; }
    s.replace(QLatin1String("{date}"), now.toString(QStringLiteral("yyyy-MM-dd")));
    s.replace(QLatin1String("{time}"), now.toString(QStringLiteral("HH:mm")));
    s.replace(QLatin1String("{datetime}"), now.toString(QStringLiteral("yyyy-MM-dd HH:mm")));
    s.replace(QLatin1String("{iso}"), now.toString(Qt::ISODate));
    s.replace(QLatin1String("{week}"), QStringLiteral("W%1").arg(now.date().weekNumber()));
    s.replace(QLatin1String("{uuid}"), QUuid::createUuid().toString(QUuid::WithoutBraces));
    s.replace(QLatin1String("{timestamp}"), QString::number(now.toSecsSinceEpoch()));
    s.replace(QLatin1String("{ip}"), ip);
    s.replace(QLatin1String("{hostname}"), QSysInfo::machineHostName());
    s.replace(QLatin1String("{user}"), qEnvironmentVariable("USER"));
    s.replace(QLatin1String("{home}"), QDir::homePath());
    s.replace(QLatin1String("{kernel}"), QSysInfo::kernelVersion());
    s.replace(QLatin1String("{name}"), qEnvironmentVariable("USER"));
    s.replace(QLatin1String("{email}"), QString());
    return s;
}

QVariantList LauncherExtras::query(const QString &text) const
{
    QVariantList out;
    const QString q = text.trimmed();
    if (q.isEmpty()) return out;
    // ---- search shortcuts: "!yt cats"
    if (q.startsWith(QLatin1Char('!')) && !m_off.contains(QStringLiteral("launcher-bangs"))) {
        const QString trig = q.mid(1).section(QLatin1Char(' '), 0, 0).toLower();
        const QString rest = q.section(QLatin1Char(' '), 1).trimmed();
        auto it = m_bangs.constFind(trig);
        if (it != m_bangs.constEnd() && !m_off.contains(QStringLiteral("bang-") + trig)) {
            const QString url = it->value(QStringLiteral("u")).toString().replace(QLatin1String("{{{s}}}"), QString::fromLatin1(QUrl::toPercentEncoding(rest)));
            out.append(QVariantMap{{QStringLiteral("kind"), QStringLiteral("web")},
                                   {QStringLiteral("title"), rest.isEmpty() ? tr("Open %1").arg(it->value(QStringLiteral("s")).toString())
                                                                            : tr("Search %1 for “%2”").arg(it->value(QStringLiteral("s")).toString(), rest)},
                                   {QStringLiteral("sub"), QStringLiteral("!") + trig + QStringLiteral(" · ") + QUrl(url).host()},
                                   {QStringLiteral("url"), rest.isEmpty() ? QStringLiteral("https://") + QUrl(url).host() : url}});
        } else if (rest.isEmpty() && trig.size() >= 1) {       // suggest shortcuts that start like this
            int n = 0;
            for (auto b = m_bangs.constBegin(); b != m_bangs.constEnd() && n < 6; ++b)
                if (b.key().startsWith(trig) && b.key().size() <= trig.size() + 3) {
                    out.append(QVariantMap{{QStringLiteral("kind"), QStringLiteral("hint")}, {QStringLiteral("title"), QStringLiteral("!") + b.key()},
                                           {QStringLiteral("sub"), b->value(QStringLiteral("s")).toString()}, {QStringLiteral("value"), QStringLiteral("!") + b.key() + QLatin1Char(' ')}});
                    ++n;
                }
        }
        return out;
    }
    // ---- text shortcuts: ":shrug"
    if (q.startsWith(QLatin1Char(':')) && q.size() > 1 && !m_off.contains(QStringLiteral("launcher-snippets"))) {
        const QString key = q.mid(1).toLower();
        int n = 0;
        for (const auto &s : m_snippets) {
            if (n >= 8) break;
            if (!s.first.startsWith(key) || m_off.contains(QStringLiteral("snip-") + s.first)) continue;
            const QString v = expand(s.second);
            out.append(QVariantMap{{QStringLiteral("kind"), QStringLiteral("snippet")}, {QStringLiteral("title"), v.left(80)},
                                   {QStringLiteral("sub"), QStringLiteral(":") + s.first + QStringLiteral(" · ") + tr("Enter copies it")},
                                   {QStringLiteral("value"), v}});
            ++n;
        }
        return out;
    }
    // ---- units: "5 km in mi", "100 f to c"
    if (!m_off.contains(QStringLiteral("launcher-units"))) {
        static const QRegularExpression re(QStringLiteral("^(-?[\\d.,]+)\\s*([^\\s\\d]+)\\s+(?:in|to|=)\\s+(\\S+)$"), QRegularExpression::CaseInsensitiveOption);
        const auto m = re.match(q);
        if (m.hasMatch()) {
            double r; QString unit;
            const double v = QString(m.captured(1)).replace(QLatin1Char(','), QLatin1Char('.')).toDouble();
            if (convert(v, m.captured(2), m.captured(3), &r, &unit)) {
                const QString val = formatNumber(r);
                out.append(QVariantMap{{QStringLiteral("kind"), QStringLiteral("convert")}, {QStringLiteral("title"), val + QLatin1Char(' ') + unit},
                                       {QStringLiteral("sub"), m.captured(1) + QLatin1Char(' ') + m.captured(2) + QStringLiteral(" · ") + tr("Enter copies it")},
                                       {QStringLiteral("value"), val}});
            }
        }
    }
    return out;
}

void LauncherExtras::openUrl(const QString &url) const
{
    if (url.startsWith(QLatin1String("https://"))) QDesktopServices::openUrl(QUrl(url));
}
