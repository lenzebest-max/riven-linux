#!/usr/bin/env python3
"""Tests for the Store's "Windows apps" catalog: the data is sound, closed apps that collect data are marked,
every "Not on Linux" suggestion points at something the Store can actually offer, and the files ship.
(Whether each Flathub id still exists is checked online by desktop/store/check-catalog.mjs.)"""
import sys; sys.dont_write_bytecode = True
import json, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STORE = ROOT / "desktop/store"
FIELDS = ("windows", "id", "source", "category", "sendsData")
CATEGORIES = {"Social", "Internet", "Music & video", "Creativity", "Productivity", "Developer tools", "Gaming", "Utilities"}
FLATPAK_RE = re.compile(r"^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+){2,}$")   # same rules as riven-system
PKG_RE = re.compile(r"^[a-z0-9][a-z0-9+.-]{0,80}$")
# RIVEN's own apps the Store can open instead (the wrapper ids are shared with the shell's wrap map).
RIVEN_APPS = {"org.riven.notepad", "org.riven.explorer", "org.riven.photos", "org.riven.paint", "org.riven.calculator",
              "org.riven.snipping", "org.riven.picsart", "org.riven.pdf", "org.riven.archive", "org.riven.code",
              "org.riven.camera", "org.riven.phone", "org.riven.remote", "org.riven.disks", "org.riven.diskusage",
              "org.riven.charmap", "org.riven.music", "org.riven.clock", "org.riven.security", "org.riven.games",
              "org.riven.control", "org.riven.solitaire", "org.riven.minesweeper", "org.riven.mahjong", "org.riven.sudoku"}


class Catalog(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.apps = json.loads((STORE / "windows-apps.json").read_text(encoding="utf-8"))
        cls.notOn = json.loads((STORE / "not-on-linux.json").read_text(encoding="utf-8"))
        cls.byName = {a["windows"]: a for a in cls.apps}
        cls.ids = {a["id"] for a in cls.apps}

    def test_size(self):
        self.assertGreaterEqual(len(self.apps), 140)
        self.assertGreaterEqual(len(self.notOn), 25)

    def test_every_entry_has_the_fields(self):
        for a in self.apps:
            for k in FIELDS:
                self.assertIn(k, a, a)
            self.assertTrue(a["windows"].strip() and a["id"].strip(), a)
            self.assertIn(a["source"], ("flathub", "debian"), a)
            self.assertIn(a["category"], CATEGORIES, a)
            self.assertIsInstance(a["sendsData"], bool, a)
            self.assertTrue(set(a) <= set(FIELDS) | {"unofficial", "linuxOnly", "app"}, a)
            self.assertTrue((FLATPAK_RE if a["source"] == "flathub" else PKG_RE).match(a["id"]), a)

    def test_ids_and_names_unique(self):
        self.assertEqual(len(self.ids), len(self.apps))
        self.assertEqual(len(self.byName), len(self.apps))

    def test_data_collectors_marked(self):
        for name in ("Discord", "Spotify", "Steam", "Zoom", "Slack", "Google Chrome", "Microsoft Edge"):
            self.assertTrue(self.byName[name]["sendsData"], name)
        for name in ("VLC", "GIMP", "LibreOffice", "Signal", "Blender", "OBS Studio"):
            self.assertFalse(self.byName[name]["sendsData"], name)

    def test_known_ids(self):
        self.assertEqual(self.byName["Discord"]["id"], "com.discordapp.Discord")
        self.assertEqual(self.byName["Spotify"]["id"], "com.spotify.Client")
        self.assertEqual(self.byName["Steam"]["id"], "com.valvesoftware.Steam")

    def test_nothing_windows_only_is_installable(self):
        names = {a["windows"].lower() for a in self.apps}
        for n in self.notOn:
            self.assertNotIn(n["windows"].lower(), names, n)

    def test_not_on_linux_suggestions_exist(self):
        seen = set()
        for n in self.notOn:
            self.assertTrue(n.get("windows"), n)
            self.assertNotIn(n["windows"], seen); seen.add(n["windows"])
            self.assertIsInstance(n.get("try"), list, n)
            self.assertTrue(set(n) <= {"windows", "try", "note", "web", "site", "kind", "app", "sendsData"}, n)
            for t in n["try"]:
                self.assertTrue(t in self.ids or t in RIVEN_APPS, f'{n["windows"]}: try {t}')
            if "web" in n:
                self.assertRegex(n["web"], r"^https://[a-z0-9.-]+\.[a-z]{2,}(/\S*)?$", n)
            if n.get("site"):
                self.assertIn("web", n, n)
            self.assertIn(n.get("kind", "app"), ("app", "game"), n)
            self.assertTrue(n["try"] or n.get("web") or n.get("note"), f'{n["windows"]}: give a route (try, web or note)')

    def test_anticheat_games_listed_honestly(self):
        games = {n["windows"]: n for n in self.notOn if n.get("kind") == "game"}
        for name in ("Valorant", "League of Legends", "Fortnite", "Rainbow Six Siege", "PUBG: Battlegrounds"):
            self.assertIn(name, games)
            self.assertTrue(games[name].get("note"), name)

    def test_tor_browser_is_the_debian_launcher(self):
        self.assertEqual(self.byName["Tor Browser"], {"windows": "Tor Browser", "id": "torbrowser-launcher", "source": "debian",
                                                      "category": "Internet", "sendsData": False})

    def test_built_in_apps_open_instead_of_installing(self):
        # VLC and Flameshot come with RIVEN (packages/riven-desktop.list): Debian ids, opened through their menu entry
        self.assertEqual((self.byName["VLC"]["id"], self.byName["VLC"]["source"], self.byName["VLC"]["app"]), ("vlc", "debian", "vlc"))
        self.assertEqual(self.byName["Flameshot"]["app"], "org.riven.snipping")
        apps_dir = ROOT / "desktop/rootfs/usr/share/applications"
        for a in self.apps:
            if "app" in a and a["app"].startswith("org.riven."):
                self.assertTrue((apps_dir / (a["app"] + ".desktop")).exists(), a)
        for n in self.notOn:
            self.assertNotIn("org.riven.player", n["try"], n)   # "Media Player" is VLC under its own name now

    def test_picsart_is_the_official_web_editor(self):
        p = next(n for n in self.notOn if n["windows"] == "Picsart")
        self.assertEqual(p["try"], ["org.riven.picsart"])
        self.assertEqual(p["web"], "https://picsart.com/create/editor")
        self.assertIs(p["sendsData"], True)
        conf = (ROOT / "desktop/rootfs/usr/share/riven/webapps/picsart.conf").read_text(encoding="utf-8")
        self.assertIn('URL="https://picsart.com/create/editor"', conf)
        desk = (ROOT / "desktop/rootfs/usr/share/applications/org.riven.picsart.desktop").read_text(encoding="utf-8")
        self.assertIn("\nExec=/usr/lib/riven/riven-webapp picsart\n", desk)
        self.assertIn("\nName=Picsart\n", desk)
        self.assertIn("\nIcon=org.riven.picsart\n", desk)
        self.assertTrue((ROOT / "desktop/rootfs/usr/share/icons/hicolor/scalable/apps/org.riven.picsart.svg").exists())

    def test_office_suggests_libreoffice(self):
        office = next(n for n in self.notOn if n["windows"] == "Microsoft Office")
        self.assertIn("org.libreoffice.LibreOffice", office["try"])


@unittest.skipUnless((ROOT / "packages/riven/debian").is_dir(), "packaging files are not in the package build tree")
class Shipping(unittest.TestCase):
    def test_packaged(self):
        self.assertIn("usr/share/riven/store", (ROOT / "packages/riven/debian/riven-control.install").read_text().split())
        extra = (ROOT / "packages/riven/debian/install-extra.sh").read_text()
        self.assertIn("desktop/store/windows-apps.json", extra)
        self.assertIn("desktop/store/not-on-linux.json", extra)
        self.assertIn("usr/share/riven/store", extra)

    def test_store_reads_catalog_and_shows_the_note(self):
        qml = (ROOT / "desktop/riven-shell/control/StoreWindow.qml").read_text(encoding="utf-8")
        self.assertIn('System.catalog("windows-apps")', qml)
        self.assertIn('System.catalog("not-on-linux")', qml)
        self.assertIn("This app sends data to its maker.", qml)
        self.assertIn("Also on Windows", qml)
        self.assertIn('qsTr("Comes with RIVEN")', qml)            # Library: VLC, Snipping Tool, Picsart
        self.assertIn("nc.entry.sendsData", qml)                  # the data note on "not on Linux" cards (Picsart)
        cpp = (ROOT / "desktop/riven-shell/src/control/systemtools.cpp").read_text(encoding="utf-8")
        self.assertIn("/usr/share/riven/store", cpp)

    def test_privacy_charter_line(self):
        self.assertIn("This app sends data to its maker.", (ROOT / "PRIVACY_CHARTER.md").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main(verbosity=1)
