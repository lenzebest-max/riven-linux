#pragma once
// RIVEN Music library: scans ~/Music (and any folder you add) for audio files, groups them by album
// folder, finds cover pictures (cover.jpg, folder.jpg, …) and synced lyrics (.lrc next to the song).
#include <QObject>
#include <QVariantList>

class MusicLibrary : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList tracks READ tracks NOTIFY changed)      // [{path, title, artist, album, cover, url}]
    Q_PROPERTY(bool scanning READ scanning NOTIFY changed)
public:
    explicit MusicLibrary(QObject *parent = nullptr);
    QVariantList tracks() const { return m_tracks; }
    bool scanning() const { return m_scanning; }

    Q_INVOKABLE void scan();
    Q_INVOKABLE QVariantList lyrics(const QString &audioPath) const;   // [{t: ms, text}] or []

    // Pure helpers (unit-tested)
    static QVariantList parseLrc(const QString &text);
    static QVariantMap guessTags(const QString &path);                  // "Artist - Title.mp3" → artist, title; album = folder

Q_SIGNALS:
    void changed();

private:
    QVariantList m_tracks;
    bool m_scanning = false;
};
