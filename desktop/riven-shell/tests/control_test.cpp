// Unit tests for Control Center parsers (run in the SDK by stage 45).
#include "backends.h"
#include "security.h"
#include "move.h"
#include "addons.h"

#include <QCoreApplication>
#include <cstdio>

static int failures = 0;
#define CHECK(cond) do { if (!(cond)) { std::fprintf(stderr, "FAIL %s:%d: %s\n", __FILE__, __LINE__, #cond); ++failures; } } while (0)

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);

    ProcInfo p; quint64 ticks = 0;
    CHECK(parseProcStat(QStringLiteral("1234 (my (odd) app) S 1 1234 1234 0 -1 4194560 100 0 0 0 250 50 0 0 20 0 7 0 100 123456 2560 18446744073709551615"), p, ticks));
    CHECK(p.pid == 1234 && p.name == QLatin1String("my (odd) app") && p.state == QLatin1String("S"));
    CHECK(ticks == 300 && p.threads == 7);
    CHECK(!parseProcStat(QStringLiteral("garbage"), p, ticks));

    const QByteArray ks = R"({"outputs":[{"name":"Virtual-1","connected":true,"enabled":true,"priority":1,"scale":1.25,
      "rotation":1,"pos":{"x":0,"y":0},"currentModeId":"2","modes":[{"id":"1","size":{"width":1024,"height":768},"refreshRate":60.0},
      {"id":"2","size":{"width":1920,"height":1080},"refreshRate":60.0},{"id":"3","size":{"width":1920,"height":1080},"refreshRate":144.0}]},
      {"name":"HDMI-1","connected":false}]})";
    const QVariantList outs = DisplayControl::parseOutputs(ks);
    CHECK(outs.size() == 1);
    const QVariantMap o = outs.value(0).toMap();
    CHECK(o.value("name").toString() == QLatin1String("Virtual-1") && o.value("primary").toBool());
    CHECK(o.value("currentMode").toMap().value("width").toInt() == 1920);
    CHECK(o.value("modes").toList().value(0).toMap().value("refresh").toDouble() == 144.0);  // largest + fastest first
    CHECK(!o.value("hdrCapable").toBool() && !o.value("hdr").toBool());     // no "hdr" key = no HDR support
    CHECK(o.value("vrrPolicy").toInt() == -1);                              // no "vrrPolicy" key = no VRR support

    // An HDR screen as kscreen-doctor -j (libkscreen 6.3) prints it: "hdr"/"sdr-brightness"/"wcg" only
    // appear when the output can do them; there is no "capabilities" key.
    const QByteArray ksHdr = R"({"outputs":[{"name":"DP-1","connected":true,"enabled":true,"priority":1,"scale":1,
      "rotation":1,"pos":{"x":0,"y":0},"currentModeId":"1","modes":[{"id":"1","size":{"width":3440,"height":1440},"refreshRate":84.0}],
      "vrrPolicy":2,"hdr":false,"sdr-brightness":200,"wcg":false},
      {"name":"HDMI-A-1","connected":true,"enabled":true,"priority":2,"scale":1,"rotation":1,"pos":{"x":3440,"y":0},
      "currentModeId":"1","modes":[{"id":"1","size":{"width":1920,"height":1080},"refreshRate":60.0}],"hdr":true}]})";
    const QVariantList hdrOuts = DisplayControl::parseOutputs(ksHdr);
    CHECK(hdrOuts.size() == 2);
    CHECK(hdrOuts.value(0).toMap().value("hdrCapable").toBool() && !hdrOuts.value(0).toMap().value("hdr").toBool());
    CHECK(hdrOuts.value(0).toMap().value("vrrPolicy").toInt() == 2);
    CHECK(hdrOuts.value(1).toMap().value("hdrCapable").toBool() && hdrOuts.value(1).toMap().value("hdr").toBool());

    const QVariantList units = ServiceList::parseUnits(R"([{"unit":"sddm.service","load":"loaded","active":"active","sub":"running","description":"Simple Desktop Display Manager"}])");
    CHECK(units.size() == 1 && units[0].toMap().value("sub").toString() == QLatin1String("running"));

    // snapper --csvout parsing (Recovery Center)
    CHECK((parseCsvLine(QStringLiteral("1,single,,\"2026-11-01 10:00:00\",\"Before, an update\",important=yes,number"))
           == QStringList{QStringLiteral("1"), QStringLiteral("single"), QString(), QStringLiteral("2026-11-01 10:00:00"),
                          QStringLiteral("Before, an update"), QStringLiteral("important=yes"), QStringLiteral("number")}));
    CHECK(parseCsvLine(QStringLiteral("a,\"say \"\"hi\"\"\",c")).value(1) == QLatin1String("say \"hi\""));
    const QString csv = QStringLiteral(
        "number,type,pre-number,date,description,userdata,cleanup\n"
        "0,single,,,current,,\n"
        "1,single,,2026-11-01 10:00:00,RIVEN installed,important=yes,number\n"
        "2,pre,,2026-11-02 09:00:00,apt,,number\n"
        "3,post,2,2026-11-02 09:01:00,apt,,number\n");
    const QVariantList snaps = RecoveryControl::parseSnapshots(csv);
    CHECK(snaps.size() == 3);                                              // snapshot 0 (the running system) excluded
    CHECK(snaps.value(0).toMap().value("number").toInt() == 3);            // newest first
    CHECK(snaps.value(0).toMap().value("pre").toInt() == 2);
    CHECK(snaps.value(2).toMap().value("important").toBool());
    CHECK(snaps.value(2).toMap().value("description").toString() == QLatin1String("RIVEN installed"));

    // Security Center: riven-scan JSON events
    {
        const QVariantMap ev = SecurityControl::parseEventLine(R"({"type": "finding", "engine": "miners", "severity": "high", "pid": 4321, "name": "xmrig"})");
        CHECK(ev.value("type").toString() == QLatin1String("finding") && ev.value("pid").toInt() == 4321);
        CHECK(SecurityControl::parseEventLine("Scanning /home/a").isEmpty());
        CHECK(SecurityControl::parseEventLine("{broken").isEmpty());
        const QVariantList fs{QVariantMap{{"severity", "high"}}, QVariantMap{{"severity", "medium"}}, QVariantMap{{"severity", "high"}}};
        const QVariantMap c = SecurityControl::countFindings(fs);
        CHECK(c.value("high").toInt() == 2 && c.value("medium").toInt() == 1 && c.value("total").toInt() == 3);
        CHECK(!SecurityControl::needsAdmin({{"path", "/home/len/Downloads/x"}}, "/home/len", false));
        CHECK(!SecurityControl::needsAdmin({{"path", "/dev/shm/.x"}}, "/home/len", true));
        CHECK(SecurityControl::needsAdmin({{"path", "/home/other/x"}}, "/home/len", false));
        CHECK(SecurityControl::needsAdmin({{"path", "/opt/app/x"}}, "/home/len", false));
        CHECK(SecurityControl::needsAdmin({{"pid", 1}}, "/home/len", true));
    }

    {   // RIVEN Move back end
        CHECK(MoveControl::parseEventLine("{\"type\": \"item\", \"id\": \"files.documents\"}").value("id").toString() == QLatin1String("files.documents"));
        CHECK(MoveControl::parseEventLine("[progress] 1/2").isEmpty());
        const QStringList a = MoveControl::applyArgs("/media/w/Users/Alex", "windows", "/media/w", "Alex",
                                                     {"files.documents", "browser.firefox"}, {"vlc"}, true);
        CHECK(a == (QStringList{"--json", "apply", "--root", "/media/w/Users/Alex", "--os", "windows", "--system", "/media/w", "--label", "Alex",
                                "--items", "files.documents,browser.firefox", "--apps", "vlc", "--flathub"}));
        const QStringList b = MoveControl::applyArgs("/mnt/usb", "", "", "", {"files.folder"}, {}, false);
        CHECK(b == (QStringList{"--json", "apply", "--root", "/mnt/usb", "--items", "files.folder"}));
        const QStringList l = MoveControl::applyArgs("/media/w/Users/Alex", "windows", "", "", {"browser.firefox"}, {}, false,
                                                     {"files.desktop", "files.documents"});
        CHECK(l == (QStringList{"--json", "apply", "--root", "/media/w/Users/Alex", "--os", "windows", "--items", "browser.firefox",
                                "--link", "files.desktop,files.documents"}));
        CHECK(MoveControl::humanSize(512) == QLatin1String("512 B"));
        CHECK(MoveControl::humanSize(1536) == QLatin1String("1.5 KB"));
        CHECK(MoveControl::humanSize(qint64(250) * 1024 * 1024 * 1024) == QLatin1String("250 GB"));
    }

    {   // Add-on Center filtering
        const QVariantList items{QVariantMap{{"name", "Wobbly windows"}, {"desc", "jelly"}, {"category", "Window effects"}},
                                 QVariantMap{{"name", "Emerald"}, {"desc", "#22B35E"}, {"category", "Accent colours"}}};
        CHECK(AddonsControl::filter(items, QString(), QString()).size() == 2);
        CHECK(AddonsControl::filter(items, QStringLiteral("Accent colours"), QString()).size() == 1);
        CHECK(AddonsControl::filter(items, QString(), QStringLiteral("JELLY")).size() == 1);
        CHECK(AddonsControl::filter(items, QStringLiteral("Accent colours"), QStringLiteral("jelly")).isEmpty());
    }

    std::printf("control tests: %s (%d failure(s))\n", failures ? "FAIL" : "PASS", failures);
    return failures ? 1 : 0;
}
