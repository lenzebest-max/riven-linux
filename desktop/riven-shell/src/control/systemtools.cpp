#include "systemtools.h"

#include <QFile>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QTimer>
#include <QUrl>

namespace {
const QString kSystem = QStringLiteral("/usr/lib/riven/riven-system");
}

SystemTools::SystemTools(QObject *parent) : QObject(parent) {}

SystemTools::~SystemTools()
{
    if (m_proc) { m_proc->disconnect(this); m_proc->kill(); m_proc->waitForFinished(1000); }
}

QVariantMap SystemTools::parseEventLine(const QByteArray &line)
{
    const QByteArray t = line.trimmed();
    if (!t.startsWith('{')) return {};
    const QJsonDocument d = QJsonDocument::fromJson(t);
    return d.isObject() ? d.object().toVariantMap() : QVariantMap{};
}

// `after`: domain to refresh when this run ends (e.g. re-check updates after installing them).
void SystemTools::run(const QString &domain, const QStringList &args, const QString &after)
{
    if (m_proc) return;
    m_busy = domain; m_stage.clear(); m_message.clear(); m_error = false; m_buf.clear();
    m_proc = new QProcess(this);
    connect(m_proc, &QProcess::readyReadStandardOutput, this, [this] {
        m_buf += m_proc->readAllStandardOutput();
        int nl;
        while ((nl = m_buf.indexOf('\n')) >= 0) {
            const QVariantMap ev = parseEventLine(m_buf.left(nl));
            m_buf.remove(0, nl + 1);
            const QString type = ev.value(QStringLiteral("type")).toString();
            if (type == QLatin1String("data")) {
                m_data[ev.value(QStringLiteral("domain")).toString()] = ev;
            } else if (type == QLatin1String("stage")) {
                m_stage = ev.value(QStringLiteral("label")).toString();
            } else if (type == QLatin1String("ok") || type == QLatin1String("error")) {
                m_message = ev.value(QStringLiteral("message")).toString();
                m_error = type == QLatin1String("error");
            }
            Q_EMIT changed();
        }
    });
    connect(m_proc, &QProcess::finished, this, [this, domain, after](int code, QProcess::ExitStatus) {
        m_proc->deleteLater();
        m_proc = nullptr;
        m_busy.clear(); m_stage.clear();
        if (code != 0 && m_message.isEmpty()) { m_message = tr("Stopped (exit code %1).").arg(code); m_error = true; }
        if (code == 0 && !m_error && domain == QLatin1String("updates") && m_message.contains(QLatin1String("up to date")))
            QProcess::startDetached(QStringLiteral("busctl"), {QStringLiteral("--user"), QStringLiteral("call"), QStringLiteral("org.riven.Shell"), QStringLiteral("/Shell"),
                                    QStringLiteral("org.riven.Shell"), QStringLiteral("playEffect"), QStringLiteral("s"), QStringLiteral("confetti")});
        Q_EMIT changed();
        Q_EMIT finished(domain);
        if (after == QLatin1String("updates")) QTimer::singleShot(0, this, &SystemTools::checkUpdates);
        else if (after == QLatin1String("drivers")) QTimer::singleShot(0, this, &SystemTools::scanDrivers);
        else if (after == QLatin1String("doctor")) QTimer::singleShot(0, this, &SystemTools::runDoctor);
        else if (after == QLatin1String("library")) QTimer::singleShot(0, this, &SystemTools::library);
    });
    m_proc->start(kSystem, QStringList{QStringLiteral("--json")} + args);
    Q_EMIT changed();
}

void SystemTools::checkUpdates() { run(QStringLiteral("updates"), {QStringLiteral("updates-check")}); }
void SystemTools::applyUpdates() { run(QStringLiteral("updates"), {QStringLiteral("updates-apply")}); }
void SystemTools::search(const QString &query) { run(QStringLiteral("store"), {QStringLiteral("store-search"), query}); }
void SystemTools::install(const QString &source, const QString &id)
{
    run(QStringLiteral("store-change"), {QStringLiteral("store-install"), source, id}, QStringLiteral("library"));
}
void SystemTools::library() { run(QStringLiteral("library"), {QStringLiteral("store-library")}); }
void SystemTools::remove(const QString &source, const QString &id)
{
    run(QStringLiteral("store-change"), {QStringLiteral("store-remove"), source, id}, QStringLiteral("library"));
}
void SystemTools::scanDrivers() { run(QStringLiteral("drivers"), {QStringLiteral("drivers")}); }
void SystemTools::installDrivers(const QStringList &packages)
{
    run(QStringLiteral("drivers-install"), QStringList{QStringLiteral("drivers-install")} + packages, QStringLiteral("drivers"));
}
void SystemTools::runDoctor() { run(QStringLiteral("doctor"), {QStringLiteral("doctor")}); }
void SystemTools::fix(const QString &id) { run(QStringLiteral("doctor-fix"), {QStringLiteral("doctor-fix"), id}, QStringLiteral("doctor")); }

void SystemTools::playEffect(const QString &name)
{
    QProcess::startDetached(QStringLiteral("busctl"), {QStringLiteral("--user"), QStringLiteral("call"), QStringLiteral("org.riven.Shell"), QStringLiteral("/Shell"),
                            QStringLiteral("org.riven.Shell"), QStringLiteral("playEffect"), QStringLiteral("s"), name});
}

void SystemTools::netscope()
{
    if (m_net) return;
    m_net = new QProcess(this);
    connect(m_net, &QProcess::finished, this, [this](int, QProcess::ExitStatus) {
        const QList<QByteArray> lines = m_net->readAllStandardOutput().split('\n');
        for (const QByteArray &l : lines) {
            const QVariantMap ev = parseEventLine(l);
            if (ev.value(QStringLiteral("type")) == QLatin1String("data")) m_data[QStringLiteral("netscope")] = ev;
        }
        m_net->deleteLater();
        m_net = nullptr;
        Q_EMIT changed();
    });
    m_net->start(kSystem, {QStringLiteral("--json"), QStringLiteral("netscope")});
}

void SystemTools::vpnList() { run(QStringLiteral("vpn"), {QStringLiteral("vpn-list")}); }
void SystemTools::vpnImport(const QString &pathOrUrl)
{
    const QUrl u(pathOrUrl);
    run(QStringLiteral("vpn"), {QStringLiteral("vpn-import"), u.isLocalFile() ? u.toLocalFile() : pathOrUrl});
}
void SystemTools::vpnSwitch(const QString &name, bool on)
{
    run(QStringLiteral("vpn"), {QStringLiteral("vpn-switch"), name, on ? QStringLiteral("on") : QStringLiteral("off")});
}

QVariantList SystemTools::catalog(const QString &name) const
{
    static const QRegularExpression ok(QStringLiteral("^[a-z-]{1,40}$"));
    if (!ok.match(name).hasMatch()) return {};
    QStringList dirs{QStringLiteral("/usr/share/riven/store")};
    if (qEnvironmentVariableIsSet("RIVEN_STORE_DIR")) dirs.prepend(qEnvironmentVariable("RIVEN_STORE_DIR"));
    for (const QString &dir : dirs) {
        QFile f(dir + u'/' + name + QStringLiteral(".json"));
        if (!f.open(QIODevice::ReadOnly)) continue;
        const QJsonDocument d = QJsonDocument::fromJson(f.readAll());
        return d.isArray() ? d.array().toVariantList() : QVariantList{};
    }
    return {};
}

void SystemTools::backupStatus() { run(QStringLiteral("backup"), {QStringLiteral("backup-status")}); }
void SystemTools::backupSet(const QString &label) { run(QStringLiteral("backup"), {QStringLiteral("backup-set"), label}); }
void SystemTools::backupRun() { run(QStringLiteral("backup"), {QStringLiteral("backup-run")}); }
void SystemTools::backupSchedule(bool on) { run(QStringLiteral("backup"), {QStringLiteral("backup-schedule"), on ? QStringLiteral("on") : QStringLiteral("off")}); }
