#!/usr/bin/env python3
"""Built-in apps (2026-12-12): VLC as the default player under its own name, Flameshot as the Snipping Tool
(riven-snip), and the Picsart web app (riven-webapp). Runs the two helpers with stand-in programs.
  python3 -m pytest -q tests/desktop/test_builtin_apps.py
"""
import sys; sys.dont_write_bytecode = True
import json, os, re, shutil, subprocess, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FS = ROOT / "desktop/rootfs"
DEB = ROOT / "packages/riven/debian"
SNIP = FS / "usr/lib/riven/riven-snip"
WEBAPP = FS / "usr/lib/riven/riven-webapp"
PNG = b"\x89PNG\r\n\x1a\n" + b"\0" * 32


def stub(bin_dir, name, body):
    p = bin_dir / name
    p.write_text("#!/bin/sh\n" + body + "\n")
    p.chmod(0o755)


@unittest.skipUnless((ROOT / "packages/riven/debian").is_dir(), "packaging files are not in the package build tree")
class Packaging(unittest.TestCase):
    def test_packages(self):
        pk = set(re.findall(r"(?m)^([a-z0-9][a-z0-9+.-]*)\s*$", (ROOT / "packages/riven-desktop.list").read_text()))
        for p in ("vlc", "vlc-l10n", "haruna", "flameshot", "wl-clipboard", "xdg-desktop-portal-kde", "kde-spectacle"):
            self.assertIn(p, pk)

    def test_files_shipped(self):
        install = (DEB / "riven-session.install").read_text().split()
        for rel in ("usr/lib/riven/riven-snip", "usr/lib/riven/riven-webapp", "etc/xdg/flameshot/flameshot.ini",
                    "usr/share/riven/webapps", "usr/share/applications/org.riven.picsart.desktop",
                    "usr/share/applications/org.riven.snipping.desktop"):
            self.assertIn(rel, install)
            self.assertTrue((FS / rel).exists(), rel)
        self.assertNotIn("usr/share/applications/org.riven.player.desktop", install)
        extra = (DEB / "install-extra.sh").read_text()
        self.assertIn("usr/lib/riven/riven-snip", extra)
        self.assertIn("usr/lib/riven/riven-webapp", extra)
        for f in (SNIP, WEBAPP):
            r = subprocess.run(["bash", "-n", str(f)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)


class Vlc(unittest.TestCase):
    def test_not_renamed(self):
        wraps = json.loads((FS / "usr/share/riven/apps/wrappers.json").read_text(encoding="utf-8"))
        for w in wraps:
            self.assertNotIn(w["wraps"], ("vlc", "org.kde.haruna"), w)
            self.assertNotIn("vlc", w.get("themeIcons", []), w)      # the icon overlay must not cover VLC's cone
            self.assertNotEqual(w["name"], "Media Player", w)

    def test_default_player(self):
        txt = (FS / "etc/xdg/mimeapps.list").read_text()
        media = re.findall(r"(?m)^((?:video|audio)/[^=]+)=(.+)$", txt)
        self.assertGreaterEqual(len(media), 20)
        for mime, app in media:
            self.assertEqual(app, "vlc.desktop", mime)
        self.assertIn("application/ogg=vlc.desktop", txt)


class Snip(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="riven-snip-"))
        self.bin = self.tmp / "bin"; self.bin.mkdir()
        self.home = self.tmp / "home"; (self.home / "Pictures").mkdir(parents=True)
        self.log = self.tmp / "log"
        stub(self.bin, "xdg-user-dir", f'echo "{self.home}/Pictures"')
        stub(self.bin, "wl-copy", f'echo "wl-copy $* $(head -c 4 | od -An -c | tr -d " ")" >>"{self.log}"')
        stub(self.bin, "notify-send", f'echo "notify $*" >>"{self.log}"')
        self.env = {"PATH": f"{self.bin}:/usr/bin:/bin", "HOME": str(self.home), "XDG_RUNTIME_DIR": str(self.tmp)}

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def flameshot(self, png):
        # records its environment and arguments; writes a PNG to stdout like "flameshot gui --raw" (or nothing: Esc)
        (self.tmp / "shot.png").write_bytes(PNG)
        out = f'cat "{self.tmp}/shot.png"' if png else "exit 1"
        stub(self.bin, "flameshot", f'echo "flameshot $* KDE_FULL_SESSION=$KDE_FULL_SESSION" >>"{self.log}"; {out}')

    def run_snip(self, *args):
        r = subprocess.run(["bash", str(SNIP), *args], env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        return self.log.read_text() if self.log.exists() else ""

    def test_region_saved_and_copied(self):
        self.flameshot(True)
        log = self.run_snip()
        self.assertIn("flameshot gui --raw KDE_FULL_SESSION=true", log)
        shots = list((self.home / "Pictures/Screenshots").glob("Screenshot *.png"))
        self.assertEqual(len(shots), 1)
        self.assertEqual(shots[0].read_bytes(), PNG)
        self.assertIn("wl-copy --type image/png", log)
        self.assertIn("desktop-entry:org.riven.snipping", log)

    def test_full_screen(self):
        self.flameshot(True)
        self.assertIn("flameshot full --raw", self.run_snip("full"))

    def test_cancelled_keeps_nothing(self):
        self.flameshot(False)
        log = self.run_snip()
        self.assertNotIn("wl-copy", log)
        self.assertEqual(list((self.home / "Pictures/Screenshots").glob("*")), [])
        self.assertEqual(list(self.tmp.glob("riven-snip.*")), [])


class WebApp(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="riven-webapp-"))
        self.bin = self.tmp / "bin"; self.bin.mkdir()
        self.home = self.tmp / "home"; self.home.mkdir()
        self.log = self.tmp / "log"
        stub(self.bin, "librewolf", f'echo "$*" >>"{self.log}"')
        stub(self.bin, "getent", "exit 0")
        self.env = {"PATH": f"{self.bin}:/usr/bin:/bin", "HOME": str(self.home),
                    "RIVEN_WEBAPPS_DIR": str(FS / "usr/share/riven/webapps")}

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def run_app(self, connectivity):
        stub(self.bin, "nmcli", f"echo {connectivity}")
        r = subprocess.run(["bash", str(WEBAPP), "picsart"], env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        return self.log.read_text().strip().splitlines()[-1]

    def test_online_opens_the_editor_in_its_own_profile(self):
        args = self.run_app("full")
        prof = self.home / ".local/share/riven/webapps/picsart/profile"
        self.assertEqual(args, f"--profile {prof} --name org.riven.picsart --class org.riven.picsart --new-window https://picsart.com/create/editor")
        prefs = (prof / "user.js").read_text()
        self.assertIn('user_pref("privacy.sanitize.sanitizeOnShutdown", false);', prefs)    # the sign-in is kept
        self.assertIn('user_pref("browser.startup.homepage", "https://picsart.com/create/editor");', prefs)
        self.assertTrue((prof / "chrome/userChrome.css").exists())

    def test_offline_shows_the_needs_internet_page(self):
        args = self.run_app("none")
        self.assertIn("/offline.html#name=Picsart&url=https%3A%2F%2Fpicsart.com%2Fcreate%2Feditor", args)

    def test_bad_id(self):
        r = subprocess.run(["bash", str(WEBAPP), "../x"], env=self.env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 2)


class Shell(unittest.TestCase):
    def test_keys_and_launcher(self):
        cpp = (ROOT / "desktop/riven-shell/src/shellmanager.cpp").read_text(encoding="utf-8")
        self.assertIn('"/usr/lib/riven/riven-snip"', cpp)
        self.assertIn("Qt::SHIFT | Qt::Key_Print", cpp)
        self.assertIn("Qt::META | Qt::Key_Print", cpp)
        desk = (FS / "usr/share/applications/org.riven.snipping.desktop").read_text()
        self.assertIn("\nExec=/usr/lib/riven/riven-snip region\n", desk)
        self.assertIn("\nTryExec=flameshot\n", desk)          # no Snipping Tool in the menu without Flameshot
        qml = (ROOT / "desktop/riven-shell/qml/Launcher.qml").read_text(encoding="utf-8")
        self.assertIn('!has("X-RIVEN-WebApp")', qml)          # Picsart is an everyday app, not a RIVEN center


if __name__ == "__main__":
    unittest.main()
