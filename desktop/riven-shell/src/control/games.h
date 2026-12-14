#pragma once
// Gaming Center back end (RIVEN): wraps /usr/lib/riven/riven-games (library from Steam,
// Heroic and Lutris; game mode; GE-Proton; "ready to play" checks; Flathub launchers;
// component installs through pkexec).
#include <QObject>
#include <QVariantList>
#include <QVariantMap>

class GamesControl : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList games READ games NOTIFY changed)
    Q_PROPERTY(QVariantMap status READ status NOTIFY changed)
    Q_PROPERTY(QVariantList proton READ proton NOTIFY changed)
    Q_PROPERTY(bool gameMode READ gameMode NOTIFY changed)
    Q_PROPERTY(QString busy READ busy NOTIFY changed)              // "" idle, else what is running
    Q_PROPERTY(double progress READ progress NOTIFY changed)       // download / install 0..1
    Q_PROPERTY(QString message READ message NOTIFY changed)
    Q_PROPERTY(bool messageIsError READ messageIsError NOTIFY changed)
    Q_PROPERTY(bool loaded READ loaded NOTIFY changed)
public:
    explicit GamesControl(QObject *parent = nullptr);
    QVariantList games() const { return m_games; }
    QVariantMap status() const { return m_status; }
    QVariantList proton() const { return m_proton; }
    bool gameMode() const { return m_status.value(QStringLiteral("gameMode")).toBool(); }
    QString busy() const { return m_busy; }
    double progress() const { return m_progress; }
    QString message() const { return m_message; }
    bool messageIsError() const { return m_error; }
    bool loaded() const { return m_loaded; }

    Q_INVOKABLE void refresh();
    Q_INVOKABLE void launch(const QString &source, const QString &id);
    Q_INVOKABLE void setGameMode(bool on);
    Q_INVOKABLE void setAutoGameMode(bool on);
    Q_INVOKABLE void setOverlay(bool on);
    Q_INVOKABLE void installComponent(const QString &name, bool acceptSteamLicense);
    Q_INVOKABLE void getApp(const QString &name);                   // Flathub launcher for this account
    Q_INVOKABLE void openLauncher(const QString &name);
    Q_INVOKABLE void installProtonGE();
    Q_INVOKABLE void setProtonForAll();
    Q_INVOKABLE void openSteamStore();
    Q_INVOKABLE void copyText(const QString &text);
Q_SIGNALS:
    void changed();
private:
    void run(const QStringList &args, const QString &busyLabel, bool admin);
    void refreshStatus();
    void setMessage(const QString &m, bool error) { m_message = m; m_error = error; Q_EMIT changed(); }
    QVariantList m_games, m_proton;
    QVariantMap m_status;
    QString m_busy, m_message;
    bool m_error = false, m_loaded = false;
    double m_progress = 0;
};
