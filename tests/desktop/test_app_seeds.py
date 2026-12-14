#!/usr/bin/env python3
"""RIVEN app defaults: /etc/xdg seeds for the wrapped apps, the GTK look, and the per-account seeding
(riven-app-seed: File Explorer places/layout/view, GTK colours, Flatpak access; riven-session: shortcut sections).
  python3 -m pytest -q tests/desktop/test_app_seeds.py
"""
import sys; sys.dont_write_bytecode = True
import base64, configparser, hashlib, json, os, re, shutil, subprocess, tempfile, unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FS = ROOT / "desktop/rootfs"
SEEDS = FS / "usr/share/riven/app-seeds"
APP_SEED = FS / "usr/lib/riven/riven-app-seed"


def ini(path):
    cp = configparser.RawConfigParser(strict=True, interpolation=None)   # strict: no duplicate groups or keys
    cp.optionxform = str
    with open(path, encoding="utf-8") as f:
        cp.read_file(f)
    return cp


# file -> {group: {key: value}} that must be there
REQUIRED = {
    "etc/xdg/kwriterc": {"General": {"Tabbar Tab Limit": "0", "Auto Hide Tabs": "false"},
                         "KTextEditor View": {"Dynamic Word Wrap": "true", "Line Numbers": "false", "Scroll Bar MiniMap": "false"},
                         "KTextEditor Renderer": {"Text Font": "Inter,11,-1,5,400,0,0,0,0,0,0,0,0,0,0,1"}},
    "etc/xdg/katerc": {"General": {"Tabbar Tab Limit": "0"},
                       "KTextEditor View": {"Line Numbers": "true"},
                       "KTextEditor Renderer": {"Text Font": "JetBrains Mono,11,-1,5,400,0,0,0,0,0,0,0,0,0,0,1"}},
    "etc/xdg/dolphinrc": {"General": {"RememberOpenedTabs": "false", "EditableUrl": "false", "ShowStatusBar": "FullWidth"},
                          "DetailsMode": {"PreviewSize": "22"}},
    "etc/xdg/gwenviewrc": {"General": {"BackgroundColorMode": "3", "ThumbnailBarIsVisible": "true"},
                           "ImageView": {"MouseWheelBehavior": "2"}},
    "etc/xdg/spectaclerc": {"General": {"launchAction": "DoNotTakeScreenshot", "clipboardGroup": "PostScreenshotCopyImage",
                                        "autoSaveImage": "true"}},
    "etc/xdg/flameshot/flameshot.ini": {"General": {"disabledTrayIcon": "true", "autoCloseIdleDaemon": "true",
                                                    "showStartupLaunchMessage": "false"}},
    "usr/share/riven/app-seeds/vlcrc": {"qt": {"qt-privacy-ask": "0"}, "core": {"metadata-network-access": "0"}},
    "etc/xdg/okularpartrc": {"General": {"ShellOpenFileInTabs": "true"}, "Main View": {"ShowLeftPanel": "false"}},
    "etc/xdg/kcalcrc": {"General": {"beep": "false", "CalculatorMode": "simple", "ShowHistory": "true"}},
    "etc/gtk-3.0/settings.ini": {"Settings": {"gtk-theme-name": "Breeze", "gtk-application-prefer-dark-theme": "1",
                                              "gtk-font-name": "Inter 10", "gtk-icon-theme-name": "Papirus-Dark"}},
    "etc/gtk-4.0/settings.ini": {"Settings": {"gtk-application-prefer-dark-theme": "1", "gtk-font-name": "Inter 10"}},
    "usr/share/glib-2.0/schemas/90_riven.gschema.override": {
        "org.gnome.desktop.interface": {"gtk-theme": "'Breeze'", "color-scheme": "'prefer-dark'", "font-name": "'Inter 10'"}},
    "usr/share/riven/app-seeds/dolphin-view.directory": {"Dolphin": {"ViewMode": "1", "PreviewsShown": "true", "Version": "4"}},
}


class Seeds(unittest.TestCase):
    def test_each_seed_parses_with_required_keys(self):
        for rel, groups in REQUIRED.items():
            cp = ini(FS / rel)
            for g, keys in groups.items():
                for k, v in keys.items():
                    self.assertEqual(cp.get(g, k, fallback=None), v, f"{rel} [{g}] {k}")

    def test_dolphin_layout_state(self):
        cp = ini(SEEDS / "dolphinstaterc")
        raw = base64.b64decode(cp.get("MainWindow", "State"), validate=True)
        self.assertEqual(raw[:4], b"\x00\x00\x00\xff")                     # QMainWindow state marker
        for dock in ("placesDock", "infoDock", "foldersDock", "terminalDock", "mainToolBar"):
            self.assertIn(dock.encode("utf-16-be"), raw, dock)

    def test_dolphin_keeps_windows_shortcuts(self):
        # Ctrl+N, F2, Alt+Up, Ctrl+Shift+N are Dolphin defaults; no RIVEN seed may rebind them
        for rel in ("etc/xdg/dolphinrc",):
            self.assertFalse(any(s.startswith("Shortcuts") for s in ini(FS / rel).sections()))

    def test_gtk_css_defines_accent(self):
        self.assertIn("@define-color theme_selected_bg_color_breeze #713BDE;", (SEEDS / "gtk3.css").read_text())
        self.assertIn("--accent-bg-color: #713BDE;", (SEEDS / "gtk4.css").read_text())
        # the shell (settings.cpp gtkAccentWrite) rewrites the text between these markers when the accent changes
        for css in ("gtk3.css", "gtk4.css"):
            txt = (SEEDS / css).read_text()
            self.assertLess(txt.index("/* riven-accent-begin"), txt.index("/* riven-accent-end */\n"), css)

    def test_spectacle_steps_aside_for_shell_keys(self):
        txt = (FS / "usr/share/riven/shortcuts/kwin-windows.ini").read_text()
        sec = txt.split("[services][org.kde.spectacle.desktop]", 1)[1]
        self.assertIn("_launch=none", sec)
        self.assertRegex(sec, r"(?m)^RecordRegion=Meta\+Shift\+R$")
        # Shift+Print, Win+Print and the other capture keys belong to RIVEN Shell (riven-snip / Flameshot)
        for action in ("FullScreenScreenShot", "ActiveWindowScreenShot", "RectangularRegionScreenShot", "WindowUnderCursorScreenShot"):
            self.assertRegex(sec, rf"(?m)^{action}=none$")

    def test_addon_defaults_match_seeds(self):
        items = {i["id"]: i for i in json.loads((FS / "usr/share/riven/addons/catalog.json").read_text(encoding="utf-8"))["items"]}
        self.assertTrue(items["kwrite-dynamic-word-wrap"]["default"])
        clip = items["spectacle-copyimagetoclipboard"]
        self.assertEqual((clip["params"]["key"], clip["params"]["on"], clip["default"]), ("clipboardGroup", "PostScreenshotCopyImage", True))
        self.assertTrue(items["spectacle-autosaveimage"]["default"])

    @unittest.skipUnless((ROOT / "packages/riven/debian").is_dir(), "packaging files are not in the package build tree")
    def test_packaged(self):
        install = (ROOT / "packages/riven/debian/riven-session.install").read_text().split()
        for rel in list(REQUIRED) + ["usr/lib/riven/riven-app-seed"]:
            if not rel.startswith("usr/share/riven/app-seeds/"):
                self.assertIn(rel, install, rel)
        self.assertIn("usr/share/riven/app-seeds", install)
        self.assertIn("usr/lib/riven/riven-app-seed", (ROOT / "packages/riven/debian/install-extra.sh").read_text())
        self.assertRegex((ROOT / "packages/riven-desktop.list").read_text(), r"(?m)^breeze-gtk-theme\b")
        self.assertIn("riven-app-seed", (FS / "usr/lib/riven/riven-session-start").read_text())


def snapshot(root):
    return {str(p.relative_to(root)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(Path(root).rglob("*")) if p.is_file()}


class AppSeed(unittest.TestCase):
    def setUp(self):
        self.home = Path(tempfile.mkdtemp(prefix="riven-seed-"))
        self.env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": str(self.home),
                    "RIVEN_APP_SEEDS": str(SEEDS), "RIVEN_GTK_ETC": str(FS / "etc")}
        for d in ("Desktop", "Downloads", "Documents", "Pictures", "Music", "Videos"):
            (self.home / d).mkdir()
        (self.home / ".config").mkdir()
        (self.home / ".config/user-dirs.dirs").write_text('XDG_DESKTOP_DIR="$HOME/Desktop"\nXDG_DOWNLOAD_DIR="$HOME/Downloads"\n'
                                                          'XDG_DOCUMENTS_DIR="$HOME/Documents"\nXDG_PICTURES_DIR="$HOME/Pictures"\n'
                                                          'XDG_MUSIC_DIR="$HOME/Music"\nXDG_VIDEOS_DIR="$HOME/Videos"\n')

    def tearDown(self):
        shutil.rmtree(self.home, ignore_errors=True)

    def seed(self, *args):
        r = subprocess.run([sys.executable, str(APP_SEED), *args], env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(r.stderr, "")

    def test_fresh_account(self):
        self.seed()
        places = self.home / ".local/share/user-places.xbel"
        tree = ET.parse(places)
        titles = [b.findtext("title") for b in tree.getroot().iter("bookmark")]
        self.assertEqual(titles, ["Home", "Desktop", "Downloads", "Documents", "Pictures", "Music", "Videos", "Trash", "Network"])
        self.assertIn('href="file://' + str(self.home) + '/Desktop"', places.read_text())
        self.assertIn("<kde_places_version>4</kde_places_version>", places.read_text())
        self.assertEqual((self.home / ".local/state/dolphinstaterc").read_bytes(), (SEEDS / "dolphinstaterc").read_bytes())
        self.assertTrue((self.home / ".local/share/dolphin/view_properties/global/.directory").exists())
        self.assertEqual((self.home / ".config/gtk-3.0/gtk.css").read_bytes(), (SEEDS / "gtk3.css").read_bytes())
        self.assertEqual(ini(self.home / ".config/gtk-3.0/settings.ini").get("Settings", "gtk-theme-name"), "Breeze")
        fp = ini(self.home / ".local/share/flatpak/overrides/global")
        self.assertEqual(fp.get("Context", "filesystems"), "xdg-config/gtk-3.0:ro;xdg-config/gtk-4.0:ro;")
        lw = (self.home / ".librewolf/librewolf.overrides.cfg").read_text()       # no 60 fps cap (D-038)
        self.assertIn('defaultPref("privacy.resistFingerprinting", false);', lw)
        self.assertIn('defaultPref("privacy.fingerprintingProtection", true);', lw)
        self.assertNotIn("lockPref", lw)
        vlc = (self.home / ".config/vlc/vlcrc").read_text()                       # no privacy question on first start
        self.assertIn("qt-privacy-ask=0", vlc)
        self.assertIn("metadata-network-access=0", vlc)
        self.assertTrue((self.home / ".local/state/riven/apps-v2").exists())

    def test_second_run_changes_nothing(self):
        self.seed()
        before = snapshot(self.home)
        self.seed()              # stamp present: returns at once
        self.seed("--force")     # and even forced, every file already exists or is complete
        self.assertEqual(snapshot(self.home), before)

    def test_existing_files_untouched(self):
        mine = {".local/share/user-places.xbel": "<xbel>mine</xbel>\n",
                ".local/state/dolphinstaterc": "[MainWindow]\nState=mine\n",
                ".config/gtk-3.0/gtk.css": "/* mine */\n",
                ".librewolf/librewolf.overrides.cfg": "// mine\n",
                ".config/vlc/vlcrc": "[qt]\nqt-privacy-ask=1\n",
                ".local/share/dolphin/view_properties/global/.directory": "[Dolphin]\nViewMode=0\n"}
        for rel, txt in mine.items():
            (self.home / rel).parent.mkdir(parents=True, exist_ok=True)
            (self.home / rel).write_text(txt)
        (self.home / ".config/gtk-3.0/settings.ini").write_text("[Settings]\ngtk-theme-name=Adwaita\n")
        (self.home / ".local/share/flatpak/overrides").mkdir(parents=True)
        (self.home / ".local/share/flatpak/overrides/global").write_text("[Context]\nfilesystems=!xdg-config/gtk-4.0;home;\n")
        self.seed()
        for rel, txt in mine.items():
            self.assertEqual((self.home / rel).read_text(), txt, rel)
        s = ini(self.home / ".config/gtk-3.0/settings.ini")
        self.assertEqual(s.get("Settings", "gtk-theme-name"), "Adwaita")            # the account's choice stays
        self.assertEqual(s.get("Settings", "gtk-font-name"), "Inter 10")            # missing keys are added
        fs = ini(self.home / ".local/share/flatpak/overrides/global").get("Context", "filesystems")
        self.assertEqual(fs, "!xdg-config/gtk-4.0;home;xdg-config/gtk-3.0:ro;")     # a refused folder stays refused


class SessionShortcuts(unittest.TestCase):
    """riven-session's seed_shortcuts(): sections of kwin-windows.ini go to kglobalshortcutsrc once each."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="riven-sc-"))
        src = (FS / "usr/lib/riven/riven-session").read_text()
        fn = re.search(r"(?ms)^seed_shortcuts\(\) \{.*?^\}\n", src)
        self.assertIsNotNone(fn, "seed_shortcuts() not found in riven-session")
        (self.tmp / "fn.sh").write_text(fn.group(0))
        bin_ = self.tmp / "bin"
        bin_.mkdir()
        (bin_ / "kwriteconfig6").write_text('#!/bin/sh\nfor a in "$@"; do printf "%s|" "$a"; done >>"$LOG_CALLS"; echo >>"$LOG_CALLS"\n')
        (bin_ / "kwriteconfig6").chmod(0o755)
        (self.tmp / "state").mkdir()
        self.env = {"PATH": f"{bin_}:/usr/bin:/bin", "LOG_CALLS": str(self.tmp / "calls")}

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_seed(self):
        sc = FS / "usr/share/riven/shortcuts/kwin-windows.ini"
        r = subprocess.run(["sh", "-c", f'. "{self.tmp}/fn.sh"; seed_shortcuts "{sc}" "{self.tmp}/state"'],
                           env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        calls = (self.tmp / "calls").read_text().splitlines() if (self.tmp / "calls").exists() else []
        (self.tmp / "calls").unlink(missing_ok=True)
        return calls

    def test_sections_once(self):
        calls = self.run_seed()
        self.assertIn("--file|kglobalshortcutsrc|--group|kwin|--key|Window Maximize|--|Meta+Up,Meta+PgUp,Maximize Window|", calls)
        self.assertIn("--file|kglobalshortcutsrc|--group|kwin|--key|Show Desktop|--|Meta+D\tMeta+M,Meta+D,Peek at Desktop|", calls)
        self.assertIn("--file|kglobalshortcutsrc|--group|services|--group|org.kde.spectacle.desktop|--key|_launch|--|none|", calls)
        self.assertIn("--file|kglobalshortcutsrc|--group|services|--group|org.kde.spectacle.desktop|--key|RecordRegion|--|Meta+Shift+R|", calls)
        self.assertFalse([c for c in calls if "_k_friendly_name" in c or "--group|kwin|--key|RecordRegion" in c])
        self.assertTrue((self.tmp / "state/shortcuts-windows-v1").exists())
        self.assertTrue((self.tmp / "state/shortcuts-org.kde.spectacle.desktop-v2").exists())
        self.assertEqual(self.run_seed(), [])

    def test_changed_section_reaches_old_accounts_once(self):
        # an account seeded before 2026-12-12 has the v1 markers; the Spectacle section (_riven_v=2) is written again
        for m in ("shortcuts-windows-v1", "shortcuts-org.kde.spectacle.desktop-v1"):
            (self.tmp / "state" / m).touch()
        calls = self.run_seed()
        self.assertIn("--file|kglobalshortcutsrc|--group|services|--group|org.kde.spectacle.desktop|--key|FullScreenScreenShot|--|none|", calls)
        self.assertTrue(all("org.kde.spectacle.desktop" in c for c in calls), calls)
        self.assertFalse([c for c in calls if "_riven_v" in c])
        self.assertTrue((self.tmp / "state/shortcuts-org.kde.spectacle.desktop-v2").exists())
        self.assertEqual(self.run_seed(), [])

    def test_existing_account_gets_only_new_section(self):
        (self.tmp / "state/shortcuts-windows-v1").touch()   # an account from before the Spectacle section
        calls = self.run_seed()
        self.assertTrue(calls)
        self.assertTrue(all("org.kde.spectacle.desktop" in c for c in calls), calls)


if __name__ == "__main__":
    unittest.main()
