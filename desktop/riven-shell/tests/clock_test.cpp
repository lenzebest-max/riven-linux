// RIVEN Clock back end: systemd OnCalendar values and label cleaning.
#include "clockbackend.h"
#include "clipboard.h"
#include "library.h"
#include "audiobars.h"
#include "launcherextras.h"
#include <cstdio>
static int failures = 0;
#define CHECK(c) do { if (!(c)) { std::fprintf(stderr, "FAIL %s:%d: %s\n", __FILE__, __LINE__, #c); ++failures; } } while (0)
int main()
{
    CHECK(ClockBackend::onCalendar(7, 5, 0) == QLatin1String("*-*-* 07:05:00"));
    CHECK(ClockBackend::onCalendar(6, 30, 0b0011111) == QLatin1String("Mon,Tue,Wed,Thu,Fri *-*-* 06:30:00"));
    CHECK(ClockBackend::onCalendar(9, 0, 0b1100000) == QLatin1String("Sat,Sun *-*-* 09:00:00"));
    CHECK(ClockBackend::onCalendar(23, 59, 127) == QLatin1String("*-*-* 23:59:00"));
    CHECK(ClockBackend::onCalendar(99, -3, 0) == QLatin1String("*-*-* 23:00:00"));
    CHECK(ClockBackend::cleanLabel(QStringLiteral("Wake up!")) == QLatin1String("Wake up!"));
    CHECK(ClockBackend::cleanLabel(QStringLiteral("x\"; rm -rf $HOME %h")) == QLatin1String("x rm -rf HOME h"));
    CHECK(ClockBackend::cleanLabel(QString()) == QLatin1String("Alarm"));
    // Clipboard history: newest first, no doubles, pinned entries survive the cap
    QVariantList h;
    h = ClipboardHistory::added(h, QStringLiteral("a"));
    h = ClipboardHistory::added(h, QStringLiteral("b"));
    h = ClipboardHistory::added(h, QStringLiteral("a"));
    CHECK(h.size() == 2 && h[0].toMap().value("text").toString() == QLatin1String("a"));
    QVariantMap pinned = h[1].toMap(); pinned["pinned"] = true; h[1] = pinned;      // pin "b"
    for (int i = 0; i < 60; ++i) h = ClipboardHistory::added(h, QString::number(i), 10);
    CHECK(h.size() == 10);
    bool hasB = false; for (const QVariant &v : h) hasB |= v.toMap().value("text").toString() == QLatin1String("b");
    CHECK(hasB);
    CHECK(h[0].toMap().value("text").toString() == QLatin1String("59"));
    // Music: LRC lyrics (several tags per line, centiseconds/milliseconds, sorted) and tags from file names
    const QVariantList ly = MusicLibrary::parseLrc(QStringLiteral("[ar:Someone]\n[00:12.50]Hello\n[01:02.3][00:05.000]Twice\n\n[00:20]Bye"));
    CHECK(ly.size() == 4);
    CHECK(ly[0].toMap().value("t").toLongLong() == 5000 && ly[0].toMap().value("text").toString() == QLatin1String("Twice"));
    CHECK(ly[1].toMap().value("t").toLongLong() == 12500);
    CHECK(ly[3].toMap().value("t").toLongLong() == 62300);
    const QVariantMap tg = MusicLibrary::guessTags(QStringLiteral("/home/a/Music/Some Album/03 - Daft Band - Night_Drive.flac"));
    CHECK(tg.value("artist").toString() == QLatin1String("Daft Band") && tg.value("title").toString() == QLatin1String("Night Drive"));
    CHECK(tg.value("album").toString() == QLatin1String("Some Album"));
    const QVariantMap paris = ClockBackend::parseIso6709(QStringLiteral("+4852+00220"));
    CHECK(qAbs(paris.value("lat").toDouble() - 48.8667) < 0.01 && qAbs(paris.value("lon").toDouble() - 2.3333) < 0.01);
    const QVariantMap ny = ClockBackend::parseIso6709(QStringLiteral("+404251-0740023"));
    CHECK(qAbs(ny.value("lat").toDouble() - 40.714) < 0.01 && qAbs(ny.value("lon").toDouble() + 74.006) < 0.01);
    CHECK(ClockBackend::parseIso6709(QStringLiteral("garbage")).isEmpty());
    const QVariantList bars = AudioBars::parseFrame("12;100;0;250;x;\n");
    CHECK(bars.size() == 4 && qAbs(bars[0].toDouble() - 0.12) < 1e-9 && bars[1].toDouble() == 1.0 && bars[3].toDouble() == 1.0);
    double r = 0; QString u;
    CHECK(LauncherExtras::convert(5, QStringLiteral("km"), QStringLiteral("mi"), &r, &u) && qAbs(r - 3.10686) < 1e-4 && u == QLatin1String("mi"));
    CHECK(LauncherExtras::convert(100, QStringLiteral("F"), QStringLiteral("c"), &r, &u) && qAbs(r - 37.7778) < 1e-3);
    CHECK(LauncherExtras::convert(0, QStringLiteral("°C"), QStringLiteral("kelvin"), &r, &u) && qAbs(r - 273.15) < 1e-9);
    CHECK(LauncherExtras::convert(2, QStringLiteral("GiB"), QStringLiteral("MB"), &r, &u) && qAbs(r - 2147.483648) < 1e-6);
    CHECK(!LauncherExtras::convert(5, QStringLiteral("km"), QStringLiteral("kg"), &r, &u));
    CHECK(LauncherExtras::formatNumber(3.10000) == QLatin1String("3.1") && LauncherExtras::formatNumber(2) == QLatin1String("2"));
    CHECK(LauncherExtras::expand(QStringLiteral("{date}")).size() == 10 && LauncherExtras::expand(QStringLiteral("{uuid}")).size() == 36);
    std::printf("clock tests: %s (%d failure(s))\n", failures ? "FAIL" : "PASS", failures);
    return failures ? 1 : 0;
}
