#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-move and riven-move-root (RIVEN Move)."""
import sys; sys.dont_write_bytecode = True
import importlib.machinery, importlib.util, io, json, os, re, shutil, subprocess, tarfile, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SHARE = ROOT / "desktop/rootfs/usr/share/riven/move"
os.environ["RIVEN_MOVE_SHARE"] = str(SHARE)


def load(name, path):
    loader = importlib.machinery.SourceFileLoader(name, str(path))
    spec = importlib.util.spec_from_loader(name, loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


rm = load("riven_move", ROOT / "desktop/rootfs/usr/lib/riven/riven-move")
rr = load("riven_move_root", ROOT / "desktop/rootfs/usr/lib/riven/riven-move-root")
sw = load("riven_space_watch", ROOT / "desktop/rootfs/usr/lib/riven/riven-space-watch")
rm.emit = lambda obj: None          # quiet


def have_nss():
    try:
        import ctypes, ctypes.util
        ctypes.CDLL(ctypes.util.find_library("nss3") or "libnss3.so")
        return True
    except OSError:
        return False


GiB = rm.GiB


class TempHome(unittest.TestCase):
    """A throwaway RIVEN home on a pretend roomy disk (tests that are about space set their own)."""
    def setUp(self):
        self.td = Path(tempfile.mkdtemp(prefix="move-test-"))
        self.home = self.td / "riven"
        self.home.mkdir()
        self._old = os.environ.get("HOME")
        os.environ["HOME"] = str(self.home)
        self._fs_space = rm.fs_space
        rm.fs_space = lambda path: (500 * GiB, 1000 * GiB)

    def tearDown(self):
        rm.fs_space = self._fs_space
        if self._old is not None:
            os.environ["HOME"] = self._old
        shutil.rmtree(self.td, ignore_errors=True)

    def mk(self, rel, data=b"x"):
        p = self.td / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data if isinstance(data, bytes) else data.encode())
        return p


class Catalog(unittest.TestCase):
    def test_apps_catalog_is_valid(self):
        apps = rm.load_apps()
        ids = [a["id"] for a in apps]
        self.assertEqual(len(ids), len(set(ids)))
        for a in apps:
            self.assertEqual(len(a["install"]), 1, a["id"])
            how, target = next(iter(a["install"].items()))
            self.assertIn(how, ("apt", "flatpak", "gaming", "web"), a["id"])
            if how == "apt":
                self.assertRegex(target, r"^[a-z0-9][a-z0-9+.-]*$")
            if how == "flatpak":
                self.assertRegex(target, r"^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+){2,}$")
            if how == "web":
                self.assertTrue(target.startswith("https://"), a["id"])
            for p in a["match"]:
                re.compile(p)

    def test_root_helper_accepts_only_catalog_packages(self):
        allow = rr.allowed_packages(SHARE / "apps.json")
        self.assertIn("vlc", allow)
        self.assertEqual(rr.validate_packages(["vlc", "vlc", "gimp"], allow), ["vlc", "gimp"])
        for bad in (["openssh-server"], ["vlc; rm -rf /"], ["-o", "x"], ["../vlc"]):
            with self.assertRaises(ValueError):
                rr.validate_packages(bad, allow)

    def test_portguard_rules_only_private_sources(self):
        txt = " ".join(" ".join(r) for r in rr.rule_args())
        for net in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "fe80::/10", "fc00::/7"):
            self.assertIn(net, txt)
        self.assertNotIn("0.0.0.0/0", txt)
        listing = 'tcp dport 47800 accept comment "riven-move" # handle 17\nudp dport 27036 accept comment "Steam" # handle 9\n' \
                  'ip6 saddr { fe80::/10 } tcp dport 47800 accept comment "riven-move" # handle 18'
        self.assertEqual(rr.handles(listing), [17, 18])
        with self.assertRaises(ValueError):
            rr.portguard(22, os.getpid())

    def test_sender_catalog_lines(self):
        win = rm.sender_catalog("windows").splitlines()
        self.assertTrue(any(l.startswith("browser.firefox|browser|dir|AppData/Roaming/Mozilla/Firefox") for l in win))
        self.assertFalse(any("(?i)" in l for l in win))
        self.assertFalse(any(l.startswith("settings.wifi") for l in win))      # Wi-Fi is exported by the script itself
        self.assertTrue(all(len(l.split("|")) == 5 for l in win + rm.sender_catalog("mac").splitlines()))


class Apps(unittest.TestCase):
    def test_windows_names(self):
        names = ["Google Chrome", "Microsoft Edge", "Discord", "Spotify", "VLC media player", "Microsoft 365 - en-us",
                 "Git", "Steam", "Bitwarden 2025.1.0", "7-Zip 24.08 (x64)", "Adobe Photoshop 2025", "Unknown Thing"]
        got = {a["id"]: a for a in rm.match_apps(names)}
        for want in ("chrome", "edge", "discord", "spotify", "vlc", "libreoffice", "git", "steam", "bitwarden", "sevenzip", "gimp"):
            self.assertIn(want, got)
        self.assertNotIn("chromium", got)
        self.assertFalse(got["edge"]["default"])          # preinstalled on every Windows: unticked
        self.assertTrue(got["gimp"]["alt"])
        self.assertEqual(got["steam"]["how"], "gaming")

    def test_mac_and_linux_names(self):
        got = {a["id"] for a in rm.match_apps(["Firefox.app", "Visual Studio Code.app", "Spotify.app", "1Password.app", "iTerm.app"])}
        self.assertTrue({"vscode", "spotify", "onepassword"} <= got)
        got = {a["id"] for a in rm.match_apps(["vlc", "com.discordapp.Discord", "keepassxc", "obs-studio", "libc6"])}
        self.assertEqual(got, {"vlc", "discord", "keepassxc", "obs"})


class Inspect(TempHome):
    def test_windows_home(self):
        self.mk("win/Users/A/Documents/a.txt", "hello")
        self.mk("win/Users/A/AppData/Roaming/Mozilla/Firefox/profiles.ini", "[Profile0]\nPath=Profiles/x\nIsRelative=1\n")
        self.mk("win/Users/A/AppData/Roaming/Mozilla/Firefox/Profiles/x/cache2/big", b"0" * 5000)
        self.mk("win/Users/A/AppData/Local/Microsoft/Edge/User Data/Default/Bookmarks", "{}")
        self.mk("win/Users/A/AppData/Local/Microsoft/Edge/User Data/Profile 1/Bookmarks", "{}")
        self.mk("win/Users/A/Downloads/Microsoft Edge Passwords.csv", "name,url,username,password\n")
        self.mk("win/Users/A/Downloads/photos.csv", "a,b\n")
        osname, items, _ = rm.inspect(self.td / "win/Users/A", None, str(self.td / "win"), emit_events=False)
        self.assertEqual(osname, "windows")
        by = {i["id"]: i for i in items}
        self.assertEqual(by["files.documents"]["bytes"], 5)
        self.assertEqual(by["browser.chromium"]["paths"], ["AppData/Local/Microsoft/Edge/User Data/Default/Bookmarks",
                                                          "AppData/Local/Microsoft/Edge/User Data/Profile 1/Bookmarks"])
        self.assertEqual(by["browser.chromium"]["label"], "Edge bookmarks")
        self.assertEqual(by["passwords.export"]["paths"], ["Downloads/Microsoft Edge Passwords.csv"])
        self.assertLess(by["browser.firefox"]["bytes"], 5000)          # caches are not counted or moved
        self.assertNotIn("settings.wifi", by)                          # only over the network

    def test_linux_home_with_localised_folders(self):
        self.mk("lin/home/b/.config/user-dirs.dirs", 'XDG_DOCUMENTS_DIR="$HOME/Dokumente"\nXDG_DESKTOP_DIR="$HOME/Schreibtisch"\n')
        self.mk("lin/home/b/Dokumente/brief.odt", "x")
        self.mk("lin/home/b/.ssh/id_rsa", "k")
        osname, items, _ = rm.inspect(self.td / "lin/home/b", None, None, emit_events=False)
        self.assertEqual(osname, "linux")
        self.assertEqual({i["id"]: i["paths"] for i in items}["files.documents"], ["Dokumente"])

    def test_mac_home(self):
        self.mk("mac/Library/Preferences/x.plist", "x")
        self.mk("mac/Movies/m.mov", "x")
        osname, items, _ = rm.inspect(self.td / "mac", None, None, emit_events=False)
        self.assertEqual(osname, "mac")
        self.assertEqual({i["id"]: i["paths"] for i in items}["files.videos"], ["Movies"])

    def test_plain_folder(self):
        self.mk("usb/backup/report.pdf", "x")
        osname, items, apps = rm.inspect(self.td / "usb/backup", None, None, emit_events=False)
        self.assertEqual((osname, [i["id"] for i in items], apps), ("folder", ["files.folder"], []))

    def test_detect_windows_partition(self):
        (self.td / "c/Windows/System32").mkdir(parents=True)
        for u in ("Alex", "Public", "Default"):
            (self.td / "c/Users" / u).mkdir(parents=True)
        info = rm.detect_system(self.td / "c")
        self.assertEqual(info["kind"], "windows")
        self.assertEqual([u["name"] for u in info["users"]], ["Alex"])


class Copying(TempHome):
    def test_merge_never_overwrites(self):
        self.mk("src/Docs/a.txt", "new"); self.mk("src/Docs/same.txt", "same"); self.mk("src/Docs/Thumbs.db", "junk")
        dst = self.home / "Documents"
        (dst).mkdir()
        (dst / "a.txt").write_text("old")
        shutil.copy2(self.td / "src/Docs/same.txt", dst / "same.txt")
        os.symlink("/etc", self.td / "src/Docs/link")
        st = rm.merge_tree(self.td / "src/Docs", dst, "windows", rm.Progress(10))
        self.assertEqual((dst / "a.txt").read_text(), "old")
        self.assertEqual((dst / "a (from Windows).txt").read_text(), "new")
        self.assertEqual((st["copied"], st["skipped"], st["renamed"]), (1, 1, 1))
        self.assertFalse((dst / "Thumbs.db").exists() or (dst / "link").exists())

    def test_move_mode_moves(self):
        src = self.mk("stage/Pictures/p.jpg", "img")
        rm.merge_tree(self.td / "stage/Pictures", self.home / "Pictures", "mac", rm.Progress(1), move=True)
        self.assertFalse(src.exists())
        self.assertEqual((self.home / "Pictures/p.jpg").read_text(), "img")


def sparse(path, size):
    """A file that says it is `size` bytes long but takes no room."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "wb") as f:
        f.truncate(size)
    return path


def item(iid, nbytes, files=10, linkable=False, big_bytes=0, big_files=0):
    return {"id": iid, "group": rm.ITEM_BY_ID[iid]["group"], "bytes": nbytes, "files": files, "linkable": linkable,
            "big_bytes": big_bytes, "big_files": big_files, "big": []}


class SpaceRules(unittest.TestCase):
    """D-039: RIVEN Move never fills the disk (2026-12-09: 25 GB of Windows folders into a 29.5 GB RIVEN)."""
    def test_reserve(self):
        self.assertEqual(rm.reserve_for(int(29.5 * GiB)), 5 * GiB)
        self.assertEqual(rm.reserve_for(200 * GiB), 20 * GiB)

    def test_big_files_and_folders(self):
        self.assertEqual(rm.big_file("Windows11.ISO", 5 * GiB), "disk image")
        self.assertEqual(rm.big_file("game.nsp", 900 * 1024 * 1024), "game file")
        self.assertEqual(rm.big_file("backup.zip", 2 * GiB), "archive over 1 GB")
        self.assertEqual(rm.big_file("site.zip", 300 * 1024 * 1024), "")
        self.assertEqual(rm.big_file("movie.mkv", 5 * GiB), "file over 4 GB")
        self.assertEqual(rm.big_file("taxes.pdf", 2 * 1024 * 1024), "")
        self.assertEqual(rm.big_folder("SwitchROMs", 2 * GiB), "game folder")
        self.assertEqual(rm.big_folder("Steam Library", 3 * GiB), "game folder")
        self.assertEqual(rm.big_folder("My Games", 20 * 1024 * 1024), "")       # save games: small, copied
        self.assertEqual(rm.big_folder("Photos", 30 * GiB), "")

    def test_scan_finds_big_things(self):
        with tempfile.TemporaryDirectory() as td:
            d = Path(td) / "Desktop"
            sparse(d / "project/out/riven-test.iso", 2 * GiB)
            sparse(d / "SwitchGames/a.bin.part", int(1.5 * GiB))
            (d / "notes.txt").write_text("hello")
            (d / "desktop.ini").write_text("x")
            sc = rm.scan_tree(d)
            self.assertEqual(sc["files"], 3)
            self.assertEqual(sc["bytes"], 2 * GiB + int(1.5 * GiB) + 5)
            big = {os.path.relpath(b["path"], d): b["why"] for b in sc["big"]}
            self.assertEqual(big, {"project/out/riven-test.iso": "disk image", "SwitchGames": "game folder"})

    def test_owner_case_without_links_copies_what_fits(self):
        items = [item("files.desktop", 16 * GiB, 60000), item("files.documents", 9 * GiB, 25000), item("browser.firefox", 100 << 20)]
        free, total = 18 * GiB, int(29.5 * GiB)
        self.assertFalse(rm.space_plan(items, {i["id"]: "copy" for i in items}, free, total)["fits"])
        modes = rm.default_modes(items, free, total)
        self.assertEqual(modes, {"files.desktop": None, "files.documents": "copy", "browser.firefox": "copy"})
        self.assertTrue(rm.space_plan(items, {k: v for k, v in modes.items() if v}, free, total)["fits"])

    def test_owner_case_with_windows_links(self):
        items = [item("files.desktop", 16 * GiB, 60000, True, 12 * GiB, 30), item("files.documents", 9 * GiB, 25000, True),
                 item("browser.firefox", 100 << 20)]
        modes = rm.default_modes(items, 10 * GiB, int(29.5 * GiB))
        self.assertEqual(modes, {"files.desktop": "link", "files.documents": "link", "browser.firefox": "copy"})
        # big files are linked even when copying: only the rest counts
        self.assertLess(rm.item_need(items[0]), 5 * GiB)

    def test_everything_copied_when_it_fits(self):
        items = [item("files.desktop", 16 * GiB, linkable=True), item("files.documents", 9 * GiB)]
        self.assertEqual(rm.default_modes(items, 400 * GiB, 900 * GiB), {"files.desktop": "copy", "files.documents": "copy"})

    def test_plan_defaults_event(self):
        items = [item("files.desktop", 16 * GiB), item("files.documents", 9 * GiB)]
        ev = rm.plan_defaults(items, (18 * GiB, int(29.5 * GiB)))
        self.assertFalse(ev["fits_all"])
        self.assertTrue(ev["fits"])
        self.assertEqual([i["default"] for i in items], [False, True])
        self.assertIn("Not enough room", ev["message"])
        self.assertEqual(ev["reserve"], 5 * GiB)

    def test_staged_network_files_need_no_room(self):
        items = [item("files.documents", 9 * GiB)]
        self.assertEqual(rm.space_plan(items, {"files.documents": "copy"}, 1 * GiB, 30 * GiB, staged=True)["need"], 0)

    def test_guard_stops_before_the_reserve(self):
        free = [10 * GiB]
        old = rm.fs_space
        rm.fs_space = lambda p: (free[0], 30 * GiB)
        try:
            g = rm.SpaceGuard("/", reserve=5 * GiB)
            g.before(1 * GiB)
            free[0] = int(5.5 * GiB)            # something else filled the disk meanwhile
            with self.assertRaises(rm.SpaceLow):
                g.before(1 * GiB)
        finally:
            rm.fs_space = old

    def test_mount_of(self):
        with tempfile.TemporaryDirectory() as td:
            mi = Path(td) / "mountinfo"
            mi.write_text("22 1 0:21 / / rw - btrfs /dev/nvme0n1p5 rw\n"
                          "90 22 259:3 / /media/len/My\\040Windows ro,relatime - ntfs3 /dev/nvme0n1p3 ro\n"
                          "91 22 0:50 / /mnt/windows rw - autofs systemd-1 rw\n"
                          "92 91 259:3 / /mnt/windows ro - ntfs3 /dev/nvme0n1p3 ro\n")
            self.assertEqual(rm.mount_of("/media/len/My Windows/Users/Len", str(mi)), ("/media/len/My Windows", "/dev/nvme0n1p3", "ntfs3"))
            self.assertEqual(rm.mount_of("/mnt/windows/Users", str(mi)), ("/mnt/windows", "/dev/nvme0n1p3", "ntfs3"))
            self.assertEqual(rm.mount_of("/home/len", str(mi))[2], "btrfs")
            self.assertFalse(rm.link_source("/home/len", str(mi))["linkable"])


class SpaceApply(TempHome):
    WIN = {"linkable": True, "device": "/dev/nvme0n1p3", "fstype": "ntfs3"}

    def win_info(self):
        return dict(self.WIN, mountpoint=str(self.td / "win"))

    def test_refuses_and_copies_nothing(self):
        self.mk("win/Users/A/Documents/a.txt", "a")
        sparse(self.td / "win/Users/A/Documents/data.bin", 2 * GiB)
        report = rm.apply(self.td / "win/Users/A", "windows", {"files.documents": ["Documents"]}, space=(3 * GiB, 30 * GiB),
                          link_info={"linkable": False})
        self.assertEqual([(r["id"], r["ok"]) for r in report], [("space", False)])
        self.assertIn("Nothing was moved", report[0]["message"])
        self.assertFalse((self.home / "Documents/a.txt").exists())

    def test_stops_when_free_space_runs_low(self):
        self.mk("win/Users/A/Documents/a.txt", "a")
        self.mk("win/Users/A/Pictures/p.jpg", "p")
        rm.fs_space = lambda p: (5 * GiB, 60 * GiB)        # less than the 6 GB reserve by the time copying starts
        report = rm.apply(self.td / "win/Users/A", "windows", {"files.documents": ["Documents"], "files.pictures": ["Pictures"]},
                          space=(50 * GiB, 60 * GiB), link_info={"linkable": False})
        self.assertTrue(report[0]["message"].startswith("Stopped:"), report)
        self.assertIn("not moved", report[1]["message"])
        self.assertFalse((self.home / "Documents/a.txt").exists() or (self.home / "Pictures/p.jpg").exists())

    def test_link_instead_of_copy(self):
        self.mk("win/Users/A/Desktop/a.txt", "a")
        rm.ensure_link_mount = lambda info: str(self.td / "persist")
        try:
            report = rm.apply(self.td / "win/Users/A", "windows", {"files.desktop": ["Desktop"]}, links=["files.desktop"],
                              link_info=self.win_info())
        finally:
            rm.ensure_link_mount = Saved.real_ensure
        self.assertTrue(all(r["ok"] for r in report), report)
        link = self.home / "Windows Desktop"
        self.assertTrue(link.is_symlink())
        self.assertEqual(os.readlink(link), str(self.td / "persist/Users/A/Desktop"))
        self.assertFalse((self.home / "Desktop/a.txt").exists())

    def test_big_files_linked_while_copying(self):
        self.mk("win/Users/A/Documents/notes.txt", "n")
        sparse(self.td / "win/Users/A/Documents/isos/riven-test.iso", 1 * GiB)
        rm.ensure_link_mount = lambda info: str(self.td / "persist")
        try:
            report = rm.apply(self.td / "win/Users/A", "windows", {"files.documents": ["Documents"]}, link_info=self.win_info())
        finally:
            rm.ensure_link_mount = Saved.real_ensure
        self.assertTrue(all(r["ok"] for r in report), report)
        self.assertEqual((self.home / "Documents/notes.txt").read_text(), "n")
        iso = self.home / "Documents/isos/riven-test.iso"
        self.assertTrue(iso.is_symlink())
        self.assertEqual(os.readlink(iso), str(self.td / "persist/Users/A/Documents/isos/riven-test.iso"))
        self.assertIn("linked, not copied", report[0]["message"])

    def test_no_password_for_links_copies_nothing_big(self):
        self.mk("win/Users/A/Desktop/a.txt", "a")
        self.mk("win/Users/A/Documents/notes.txt", "n")
        sparse(self.td / "win/Users/A/Documents/big.iso", 1 * GiB)

        def refuse(info):
            raise rm.MoveError("Windows could not be opened for links (the administrator password was not given).")
        rm.ensure_link_mount = refuse
        try:
            report = rm.apply(self.td / "win/Users/A", "windows", {"files.desktop": ["Desktop"], "files.documents": ["Documents"]},
                              links=["files.desktop"], link_info=self.win_info())
        finally:
            rm.ensure_link_mount = Saved.real_ensure
        by = {r["id"]: r for r in report}
        self.assertFalse(by["links"]["ok"])
        self.assertNotIn("files.desktop", by)
        self.assertFalse((self.home / "Windows Desktop").exists() or (self.home / "Desktop/a.txt").exists())
        self.assertTrue((self.home / "Documents/notes.txt").exists())
        self.assertFalse((self.home / "Documents/big.iso").exists())
        self.assertIn("were not copied", by["files.documents"]["message"])

    def test_inspect_reports_space_and_links(self):
        self.mk("win/Users/A/Documents/a.txt", "a")
        sparse(self.td / "win/Users/A/Desktop/w.iso", 3 * GiB)
        osname, items, _ = rm.inspect(self.td / "win/Users/A", "windows", None, emit_events=False,
                                      link_info=self.win_info(), space=(2 * GiB, 30 * GiB))
        by = {i["id"]: i for i in items}
        self.assertTrue(by["files.desktop"]["linkable"])
        self.assertEqual(by["files.desktop"]["big"][0]["path"], "Desktop/w.iso")
        self.assertEqual(by["files.desktop"]["big_bytes"], 3 * GiB)


class Saved:
    real_ensure = rm.ensure_link_mount


class SpaceReceiving(TempHome):
    def manifest(self, nbytes):
        return {"os": "windows", "host": "PC", "items": [{"id": "files.documents", "bytes": nbytes, "files": 3, "paths": ["Documents"]}]}

    def test_plan_refused_when_it_does_not_fit(self):
        rx = rm.Receiver(port=0, host="127.0.0.1", staging=self.td / "st")
        rx.space_override = (8 * GiB, int(29.5 * GiB))
        rx.handle_manifest(self.manifest(10 * GiB))
        self.assertFalse(rx.manifest["items"][0]["default"])
        self.assertFalse(rx.set_plan({"items": ["files.documents"]}))
        self.assertIsNone(rx.plan)
        rx.space_override = (40 * GiB, 100 * GiB)
        self.assertTrue(rx.set_plan({"items": ["files.documents"]}))
        self.assertEqual(rx.plan["items"], ["files.documents"])

    def test_extract_stops_when_low(self):
        class Full:
            def before(self, size):
                raise rm.SpaceLow("full")
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w") as tf:
            ti = tarfile.TarInfo("Documents/a.txt"); ti.size = 1
            tf.addfile(ti, io.BytesIO(b"a"))
        dest = self.td / "stage"; dest.mkdir()
        with self.assertRaises(rm.SpaceLow):
            rm.extract_item(io.BytesIO(buf.getvalue()), dest, ["Documents"], Full())
        self.assertFalse((dest / "Documents/a.txt").exists())


class LinkMount(unittest.TestCase):
    def test_fstab_line_is_read_only_and_idempotent(self):
        base = "UUID=02cc / btrfs subvol=/@ 0 0\n"
        new, mp = rr.fstab_with_link(base, "0A1B2C3D4E5F6A7B", 1000, 1001)
        self.assertEqual(mp, "/mnt/windows")
        line = new.splitlines()[-1].split()
        self.assertEqual(line[:3], ["UUID=0A1B2C3D4E5F6A7B", "/mnt/windows", "ntfs3"])
        opts = line[3].split(",")
        for o in ("ro", "nofail", "x-systemd.automount", "uid=1000", "gid=1001"):
            self.assertIn(o, opts)
        self.assertNotIn("rw", opts)
        self.assertTrue(new.startswith(base))
        self.assertEqual(rr.fstab_with_link(new, "0A1B2C3D4E5F6A7B", 1000, 1001), (new, "/mnt/windows"))
        new2, mp2 = rr.fstab_with_link(new, "1111222233334444", 1000, 1001)
        self.assertEqual(mp2, "/mnt/windows-11112222")
        for bad in ("", "x; rm -rf /", "../../etc"):
            with self.assertRaises(ValueError):
                rr.fstab_with_link(base, bad, 1000, 1000)

    def test_link_mount_only_for_device_names(self):
        for bad in ("/etc/passwd", "sda1", "/dev/../etc/shadow", "/dev/sda1 /x"):
            with self.assertRaises((ValueError, OSError)):
                rr.link_mount(bad)


class SpaceWatch(unittest.TestCase):
    def test_low(self):
        self.assertTrue(sw.is_low(1 * GiB, int(29.5 * GiB)))       # under 2 GB
        self.assertTrue(sw.is_low(20 * GiB, 500 * GiB))            # under 5 %
        self.assertFalse(sw.is_low(10 * GiB, 100 * GiB))

    def test_lowest_and_reminders(self):
        fake = {"/": (3 * GiB, 30 * GiB), "/home/len": (1 * GiB, 30 * GiB), "/gone": None}

        def stat(p):
            if fake[p] is None:
                raise OSError("gone")
            return fake[p]
        self.assertEqual(sw.lowest(["/", "/home/len", "/gone"], stat), ("/home/len", 1 * GiB, 30 * GiB))
        self.assertIsNone(sw.lowest(["/"], lambda p: (50 * GiB, 100 * GiB)))
        self.assertTrue(sw.should_warn({}, GiB, 1000))
        self.assertFalse(sw.should_warn({"time": 1000, "free": GiB}, GiB, 1000 + 600))
        self.assertTrue(sw.should_warn({"time": 1000, "free": GiB}, GiB, 1000 + sw.REMIND_SECONDS))
        self.assertTrue(sw.should_warn({"time": 1000, "free": GiB}, GiB // 3, 1000 + 600))     # much worse: say it now
        title, body = sw.message(GiB, 30 * GiB)
        self.assertIn("almost full", title)
        self.assertIn("1.0 GB", body)


class Browsers(TempHome):
    def firefox_dir(self):
        ff = self.td / "old/Firefox"
        self.mk("old/Firefox/profiles.ini", "[Install1234]\nDefault=Profiles/b.work\n\n[Profile1]\nName=work\nIsRelative=1\nPath=Profiles/b.work\n\n"
                "[Profile0]\nName=default\nIsRelative=1\nPath=Profiles/a.default\nDefault=1\n\n[Profile2]\nName=abs\nIsRelative=0\nPath=C:\\x\n")
        self.mk("old/Firefox/Profiles/a.default/prefs.js", "a")
        self.mk("old/Firefox/Profiles/b.work/prefs.js", "b")
        self.mk("old/Firefox/Profiles/b.work/compatibility.ini", "x")
        self.mk("old/Firefox/Profiles/b.work/pkcs11.txt", "library=C:\\osclientcerts.dll")
        self.mk("old/Firefox/Profiles/b.work/startupCache/s", "x")
        return ff

    def test_source_profiles_default_from_install_section(self):
        profs = rm.source_profiles(self.firefox_dir())
        self.assertEqual(sorted((n, d) for n, _, d in profs), [("default", False), ("work", True)])

    def test_import_profiles_sets_default(self):
        (self.home / ".librewolf").mkdir(parents=True)
        (self.home / ".librewolf/profiles.ini").write_text("[Profile0]\nName=default-esr\nIsRelative=1\nPath=old.default-esr\nDefault=1\n\n"
                                                                "[Install9999]\nDefault=old.default-esr\nLocked=1\n")
        (self.home / ".librewolf/installs.ini").write_text("[9999]\nDefault=old.default-esr\nLocked=1\n")
        moved = rm.import_profiles("firefox", self.firefox_dir(), "windows", rm.Progress(1))
        self.assertEqual(len(moved), 2)
        new_default = next(m["path"] for m in moved if m["default"])
        prof = rm.firefox_default_profile(create=False)
        self.assertEqual(prof.name, new_default)
        self.assertEqual((prof / "prefs.js").read_text(), "b")
        for gone in ("compatibility.ini", "pkcs11.txt", "startupCache"):
            self.assertFalse((prof / gone).exists(), gone)
        self.assertIn(f"Default={new_default}", (self.home / ".librewolf/installs.ini").read_text())
        ini = (self.home / ".librewolf/profiles.ini").read_text()
        self.assertEqual(ini.count("Default=1"), 1)
        self.assertIn("work (from Windows)", ini)

    def test_firefox_profile_created_when_missing(self):
        p = rm.firefox_default_profile()
        self.assertTrue(p.is_dir())
        self.assertIn("Default=1", (self.home / ".librewolf/profiles.ini").read_text())
        self.assertEqual(rm.firefox_default_profile(), p)

    def test_chromium_bookmarks_to_html(self):
        bm = self.mk("Bookmarks", json.dumps({"roots": {
            "bookmark_bar": {"type": "folder", "children": [
                {"type": "url", "name": "Q&A <x>", "url": "https://q.example/?a=1&b=\"2\"", "date_added": "13350000000000000"},
                {"type": "url", "name": "js", "url": "javascript:alert(1)"},
                {"type": "folder", "name": "Work", "children": [{"type": "url", "name": "W", "url": "https://w.example/"}]}]},
            "other": {"type": "folder", "children": []}}}))
        groups = rm.chromium_bookmarks(bm)
        self.assertEqual(rm.count_urls(groups[0][1]), 2)
        doc = rm.bookmarks_html([("From Chrome", [("folder", t, n) for t, n in groups])])
        self.assertIn('HREF="https://q.example/?a=1&amp;b=&quot;2&quot;"', doc)
        self.assertIn("Q&amp;A &lt;x&gt;", doc)
        self.assertNotIn("javascript:", doc)
        self.assertIn('ADD_DATE="1705526400"', doc)

    def test_set_pref_replaces(self):
        p = self.home / "prof"; p.mkdir()
        (p / "prefs.js").write_text('user_pref("a", 1);\nuser_pref("browser.places.importBookmarksHTML", false);\n')
        rm.set_pref(p, "browser.places.importBookmarksHTML", True)
        t = (p / "prefs.js").read_text()
        self.assertEqual(t.count("importBookmarksHTML"), 1)
        self.assertIn('user_pref("browser.places.importBookmarksHTML", true);', t)


class Passwords(TempHome):
    def test_csv_formats(self):
        chrome = self.mk("c.csv", "name,url,username,password,note\nx,https://a.example/login,u1,p1,\nand,android://k@com.app/,u,p,\n")
        firefox = self.mk("f.csv", '"url","username","password","httpRealm"\n"https://b.example:8443","u2","p2",""\n')
        bitwarden = self.mk("b.csv", "folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n"
                                     ",,login,c,,,,https://c.example/x,u3,p3,\n")
        self.assertEqual(rm.read_password_csv(chrome), [{"origin": "https://a.example", "username": "u1", "password": "p1"}])
        self.assertEqual(rm.read_password_csv(firefox), [{"origin": "https://b.example:8443", "username": "u2", "password": "p2"}])
        self.assertEqual(rm.read_password_csv(bitwarden), [{"origin": "https://c.example", "username": "u3", "password": "p3"}])

    def test_wipe(self):
        p = self.mk("secret.csv", "pw")
        rm.wipe(p)
        self.assertFalse(p.exists())

    @unittest.skipUnless(have_nss(), "libnss3 not installed")
    def test_import_logins_with_firefox_encryption(self):
        prof = self.home / "prof"; prof.mkdir()
        e = [{"origin": "https://a.example", "username": "u", "password": "p1"}, {"origin": "https://b.example", "username": "", "password": "p2"}]
        self.assertEqual(rm.import_logins(prof, e), (2, 0))
        self.assertEqual(rm.import_logins(prof, e), (0, 2))       # second time: nothing doubled
        data = json.loads((prof / "logins.json").read_text())
        self.assertEqual(len(data["logins"]), 2)
        self.assertEqual(oct((prof / "logins.json").stat().st_mode)[-3:], "600")


class Wifi(TempHome):
    NS = 'xmlns="http://www.microsoft.com/networking/WLAN/profile/v1"'

    def prof(self, auth, key=None, protected="false"):
        sk = f"<sharedKey><keyType>passPhrase</keyType><protected>{protected}</protected><keyMaterial>{key}</keyMaterial></sharedKey>" if key else ""
        return self.mk(f"w-{auth}-{protected}.xml", f'<WLANProfile {self.NS}><name>N</name><SSIDConfig><SSID><name>Net {auth}</name></SSID>'
                       f"</SSIDConfig><MSM><security><authEncryption><authentication>{auth}</authentication></authEncryption>{sk}</security></MSM></WLANProfile>")

    def test_profiles(self):
        self.assertEqual(rm.parse_wlan_profile(self.prof("WPA2PSK", "secret")), {"ssid": "Net WPA2PSK", "security": "wpa-psk", "psk": "secret"})
        self.assertEqual(rm.parse_wlan_profile(self.prof("WPA3SAE", "s3")), {"ssid": "Net WPA3SAE", "security": "sae", "psk": "s3"})
        self.assertEqual(rm.parse_wlan_profile(self.prof("open"))["security"], "open")
        self.assertIsNone(rm.parse_wlan_profile(self.prof("WPA2")))                         # enterprise
        self.assertIsNone(rm.parse_wlan_profile(self.prof("WPA2PSK", "AQAA", "true")))      # still encrypted
        self.assertIsNone(rm.parse_wlan_profile(self.mk("bad.xml", "<not xml")))


class Receiving(TempHome):
    def tar_bytes(self, entries, links=()):
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w") as tf:
            for name, data in entries:
                ti = tarfile.TarInfo(name); ti.size = len(data)
                tf.addfile(ti, io.BytesIO(data))
            for name, target in links:
                ti = tarfile.TarInfo(name); ti.type = tarfile.SYMTYPE; ti.linkname = target
                tf.addfile(ti)
        return buf.getvalue()

    def test_extract_only_declared_paths(self):
        data = self.tar_bytes([("Documents/a.txt", b"a"), ("Documents/sub/b.txt", b"b"), (".bashrc", b"evil"),
                               ("../escape.txt", b"x"), ("/etc/passwd", b"x"), ("DocumentsX/c.txt", b"c")],
                              links=[("Documents/link", "/etc/shadow")])
        dest = self.td / "stage"; dest.mkdir()
        n = rm.extract_item(io.BytesIO(data), dest, ["Documents"])
        self.assertEqual(n, 2)
        self.assertEqual(sorted(str(p.relative_to(dest)) for p in dest.rglob("*") if p.is_file()), ["Documents/a.txt", "Documents/sub/b.txt"])
        self.assertFalse((self.td / "escape.txt").exists())

    def test_extract_dot_folders(self):
        # found by the Windows sender test: ".ssh" lost its dot and nothing was accepted
        data = self.tar_bytes([(".ssh/id_ed25519", b"k"), ("./.ssh/config", b"c"), ("ssh/x", b"no")])
        dest = self.td / "stage"; dest.mkdir()
        self.assertEqual(rm.extract_item(io.BytesIO(data), dest, [".ssh"]), 2)
        self.assertTrue((dest / ".ssh/id_ed25519").exists() and (dest / ".ssh/config").exists())
        self.assertFalse((dest / "ssh").exists())

    @unittest.skipUnless(have_nss(), "libnss3 not installed")
    def test_password_export_not_copied_with_downloads(self):
        # found by the Windows sender test: Downloads moved first, so the CSV landed in ~/Downloads
        self.mk("old/Downloads/Chrome Passwords.csv", "name,url,username,password\na,https://a.example/,alex,pw1\n")
        self.mk("old/Downloads/song.mp3", "music")
        items = {"files.downloads": ["Downloads"], "passwords.export": ["Downloads/Chrome Passwords.csv"]}
        report = rm.apply(self.td / "old", "windows", items, move_files=True)
        self.assertTrue(all(r["ok"] for r in report), report)
        self.assertTrue((self.home / "Downloads/song.mp3").exists())
        self.assertFalse((self.home / "Downloads/Chrome Passwords.csv").exists())
        self.assertFalse((self.td / "old/Downloads/Chrome Passwords.csv").exists())     # wiped
        self.assertEqual(len(json.loads((rm.firefox_default_profile(create=False) / "logins.json").read_text())["logins"]), 1)

    def test_chunked_reader(self):
        raw = io.BytesIO(b"5\r\nhello\r\n6;ext=1\r\n world\r\n0\r\nX-Trailer: 1\r\n\r\n")
        self.assertEqual(io.BufferedReader(rm.ChunkedReader(raw)).read(), b"hello world")

    def test_manifest_is_sanitised(self):
        rx = rm.Receiver(port=0, host="127.0.0.1", staging=self.td / "st")
        rx.handle_manifest({"os": "windows", "host": "PC", "items": [
            {"id": "files.documents", "bytes": 10, "paths": ["Documents", "../../etc", "C:/Windows"]},
            {"id": "evil.item", "paths": ["x"]}], "apps": ["Discord", 5], "wifi": 3})
        ids = {i["id"]: i for i in rx.manifest["items"]}
        self.assertEqual(ids["files.documents"]["paths"], ["Documents"])
        self.assertNotIn("evil.item", ids)
        self.assertEqual(ids["settings.wifi"]["paths"], ["_riven/wifi"])
        rx.set_plan({"items": ["files.documents", "evil.item"], "apps": ["discord"]})
        self.assertEqual(rx.plan["items"], ["files.documents"])

    @unittest.skipUnless(shutil.which("curl") and shutil.which("tar"), "curl and tar needed")
    def test_send_sh_end_to_end(self):
        mac = self.td / "mac"
        self.mk("mac/Library/Preferences/p", "x")
        self.mk("mac/Documents/notes.txt", "hello")
        self.mk("mac/Documents/deep/n2.txt", "two")
        self.mk("mac/Movies/clip.mov", b"\0" * 4096)
        self.mk("mac/Library/Application Support/Google/Chrome/Default/Bookmarks",
                json.dumps({"roots": {"bookmark_bar": {"type": "folder", "children": [{"type": "url", "name": "A", "url": "https://a.example/"}]}}}))
        rx = rm.Receiver(port=0, host="127.0.0.1", staging=self.td / "staging",
                         auto_plan=lambda m: {"items": [i["id"] for i in m["items"] if i["id"] != "browser.chromium"], "apps": []})
        rx.start()
        try:
            env = dict(os.environ, HOME=str(mac), RIVEN_MOVE_OS="mac", RIVEN_MOVE_AUTO="1")
            r = subprocess.run(["sh", "-c", rx.script("send.sh", f"http://127.0.0.1:{rx.port}/{rx.code}")], env=env,
                               capture_output=True, text=True, timeout=120)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertTrue(rx.done.wait(20))
            self.assertIn("browser.chromium", rx.manifest_ids())
            self.assertNotIn("browser.chromium", rx.received)
            rx.finish("Mac")
        finally:
            rx.stop()
        self.assertEqual((self.home / "Documents/deep/n2.txt").read_text(), "two")
        self.assertEqual((self.home / "Videos/clip.mov").stat().st_size, 4096)
        self.assertFalse((self.td / "staging").exists())

    def test_browser_pages_and_launchers(self):
        import urllib.request, zipfile
        rx = rm.Receiver(port=0, host="127.0.0.1", staging=self.td / "st")
        rx.start()
        try:
            base = f"http://127.0.0.1:{rx.port}"
            home = urllib.request.urlopen(base + "/", timeout=3).read().decode()
            self.assertIn("Type the code", home)
            req = urllib.request.Request(f"{base}/{rx.code}", headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64)"})
            page = urllib.request.urlopen(req, timeout=3).read().decode()
            self.assertIn("Download for Windows", page)
            self.assertIn(f"{rx.code}/RIVEN-Move.cmd", page)
            r = urllib.request.urlopen(f"{base}/{rx.code}/RIVEN-Move.cmd", timeout=3)
            self.assertIn("attachment", r.headers["Content-Disposition"])
            cmd = r.read().decode()
            self.assertIn(f"irm http://127.0.0.1:{rx.port}/{rx.code}/send.ps1 | iex", cmd)
            self.assertIn("\r\n", cmd)
            z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(f"{base}/{rx.code}/RIVEN-Move-Mac.zip", timeout=3).read()))
            info = z.getinfo("RIVEN Move.command")
            self.assertEqual((info.external_attr >> 16) & 0o777, 0o755)
            self.assertIn(f"/{rx.code}/send.sh", z.read(info).decode())
        finally:
            rx.stop()
        mac = rm.download_page("http://x:1/ABC", "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)")
        self.assertRegex(mac, r"<section id=mac >")
        self.assertRegex(mac, r"<section id=windows hidden>")

    def test_wrong_code_and_lockout(self):
        import urllib.request, urllib.error
        rx = rm.Receiver(port=0, host="127.0.0.1", staging=self.td / "st")
        rx.start()
        try:
            for _ in range(25):
                with self.assertRaises(urllib.error.HTTPError):
                    urllib.request.urlopen(f"http://127.0.0.1:{rx.port}/AAAAAA/plan", timeout=3)
            with self.assertRaises(urllib.error.HTTPError):       # even the right code is refused now
                urllib.request.urlopen(f"http://127.0.0.1:{rx.port}/{rx.code}/plan", timeout=3)
        finally:
            rx.stop()


if __name__ == "__main__":
    unittest.main(verbosity=1)
