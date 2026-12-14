#include "privacy.h"
#include "security.h"   // SecurityControl::parseEventLine
#include "stream.h"

#include <QDir>
#include <QProcess>
#include <memory>

namespace {
const QString kPrivacy = QStringLiteral("/usr/lib/riven/riven-privacy");
}

void PrivacyControl::refresh()
{
    riven::stream(this, kPrivacy, {QStringLiteral("--json"), QStringLiteral("status")}, [this](const QByteArray &line) {
        const QVariantMap r = SecurityControl::parseEventLine(line);
        if (!r.isEmpty()) { m_status = r; Q_EMIT changed(); }
    }, {}, 30000);
}

void PrivacyControl::run(const QStringList &args, const QString &label, bool admin, const QByteArray &input)
{
    if (!m_busy.isEmpty()) return;
    m_busy = label;
    m_message.clear();
    Q_EMIT changed();
    auto last = std::make_shared<QVariantMap>();
    const auto onLine = [last](const QByteArray &line) {
        const QVariantMap m = SecurityControl::parseEventLine(line);
        if (!m.isEmpty()) *last = m;
    };
    const auto done = [this, last, admin](int code) {
        m_busy.clear();
        const QString msg = last->value(QStringLiteral("message")).toString();
        if (code == riven::kFailedToStart) { m_message = tr("The Privacy Center helper could not start (is riven-privacy installed?)."); m_error = true; }
        else if (admin && (code == 126 || code == 127)) { m_message = tr("Cancelled: the administrator password was not given."); m_error = true; }
        else if (code != 0 && msg.isEmpty()) { m_message = code == riven::kCrashed ? tr("It stopped unexpectedly.") : tr("It did not finish (exit code %1).").arg(code); m_error = true; }
        else { m_message = msg; m_error = code != 0 || last->value(QStringLiteral("type")) == QLatin1String("error"); }
        Q_EMIT changed();
        refresh();
    };
    const QStringList full = QStringList{QStringLiteral("--json")} + args;
    QProcess *p = admin ? riven::stream(this, QStringLiteral("pkexec"), QStringList{kPrivacy} + full, onLine, done)
                        : riven::stream(this, kPrivacy, full, onLine, done);
    if (p->state() != QProcess::NotRunning && !input.isNull()) p->write(input);
    if (p->state() != QProcess::NotRunning) p->closeWriteChannel();
    Q_EMIT changed();
}

void PrivacyControl::setFirewall(bool on) { run({QStringLiteral("firewall"), on ? QStringLiteral("on") : QStringLiteral("off")}, QStringLiteral("firewall"), true); }
void PrivacyControl::allowPort(const QString &rule, const QString &name) { run({QStringLiteral("allow"), rule, name}, QStringLiteral("firewall"), true); }
void PrivacyControl::denyPort(const QString &rule) { run({QStringLiteral("deny"), rule}, QStringLiteral("firewall"), true); }
void PrivacyControl::setDns(const QString &provider) { run({QStringLiteral("dns"), provider}, QStringLiteral("dns"), true); }
void PrivacyControl::install(const QString &feature) { run({QStringLiteral("install"), feature}, feature, true); }
void PrivacyControl::setService(const QString &feature, bool on) { run({QStringLiteral("service"), feature, on ? QStringLiteral("on") : QStringLiteral("off")}, feature, true); }
void PrivacyControl::clearTraces() { run({QStringLiteral("clear-traces")}, QStringLiteral("traces"), false); }
void PrivacyControl::openTorBrowser() { QProcess::startDetached(QStringLiteral("torbrowser-launcher"), {}); }

void PrivacyControl::vault(const QString &action, const QString &password)
{
    run({QStringLiteral("vault"), action}, QStringLiteral("vault"), false, action == QLatin1String("lock") ? QByteArray() : password.toUtf8() + '\n');
}

void PrivacyControl::openVault()
{
    QProcess::startDetached(QStringLiteral("dolphin"), {QDir::homePath() + QStringLiteral("/Vault")});
}
