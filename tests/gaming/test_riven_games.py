#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-games (Gaming Center back end)."""
import sys; sys.dont_write_bytecode = True  # never leave __pycache__ in desktop/rootfs
import importlib.machinery, importlib.util, io, json, os, shutil, sqlite3, tarfile, tempfile, unittest, hashlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GAMES = ROOT / "desktop/rootfs/usr/lib/riven/riven-games"
loader = importlib.machinery.SourceFileLoader("riven_games", str(GAMES))
spec = importlib.util.spec_from_loader("riven_games", loader)
rg = importlib.util.module_from_spec(spec)
loader.exec_module(rg)

LIBFOLDERS = '''"libraryfolders"
{
\t"0"
\t{
\t\t"path"\t\t"%s"
\t\t"label"\t\t""
\t\t"apps"
\t\t{
\t\t\t"620"\t\t"0"
\t\t}
\t}
\t"1"
\t{
\t\t"path"\t\t"%s"
\t}
}
'''

def manifest(appid, name, size=1000, last=0, flags=4):
    return f'"AppState"\n{{\n\t"appid"\t\t"{appid}"\n\t"name"\t\t"{name}"\n\t"StateFlags"\t\t"{flags}"\n\t"SizeOnDisk"\t\t"{size}"\n\t"LastPlayed"\t\t"{last}"\n}}\n'


class Vdf(unittest.TestCase):
    def test_parse_nested(self):
        d = rg.parse_vdf(LIBFOLDERS % ("/a", "/b"))
        self.assertEqual(d["libraryfolders"]["0"]["path"], "/a")
        self.assertEqual(d["libraryfolders"]["0"]["apps"]["620"], "0")
        self.assertEqual(d["libraryfolders"]["1"]["path"], "/b")

    def test_parse_escaped_quotes(self):
        d = rg.parse_vdf('"A"\n{\n\t"name"\t"Say \\"hi\\""\n}\n')
        self.assertEqual(d["A"]["name"], 'Say "hi"')


class Libraries(unittest.TestCase):
    def setUp(self):
        self.home = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.home)

    def test_steam_games_skip_tools_and_find_art(self):
        steam = self.home / ".local/share/Steam"
        lib2 = self.home / "games/SteamLibrary"
        (steam / "steamapps").mkdir(parents=True)
        (lib2 / "steamapps").mkdir(parents=True)
        (steam / "steamapps/libraryfolders.vdf").write_text(LIBFOLDERS % (steam, lib2))
        (steam / "steamapps/appmanifest_620.acf").write_text(manifest(620, "Portal 2", 12000, 1733400000))
        (steam / "steamapps/appmanifest_2805730.acf").write_text(manifest(2805730, "Proton 9.0"))
        (steam / "steamapps/appmanifest_1628350.acf").write_text(manifest(1628350, "Steam Linux Runtime 3.0 (sniper)"))
        (lib2 / "steamapps/appmanifest_1245620.acf").write_text(manifest(1245620, "Elden Ring", 50000))
        art = steam / "appcache/librarycache/620"
        art.mkdir(parents=True)
        (art / "library_600x900.jpg").write_bytes(b"jpg")
        games = rg.steam_library(home=self.home)
        names = sorted(g["name"] for g in games)
        self.assertEqual(names, ["Elden Ring", "Portal 2"])
        portal = next(g for g in games if g["id"] == "620")
        self.assertEqual(portal["launch"], ["steam", "steam://rungameid/620"])
        self.assertTrue(portal["art"].endswith("library_600x900.jpg"))
        self.assertEqual(portal["lastPlayed"], 1733400000)
        self.assertEqual(portal["source"], "steam")

    def test_heroic_and_lutris(self):
        leg = self.home / ".config/heroic/legendaryConfig/legendary"
        leg.mkdir(parents=True)
        (leg / "installed.json").write_text(json.dumps({"Fortnite": {"app_name": "Fortnite", "title": "Fortnite", "install_size": 5}}))
        gog = self.home / ".config/heroic/gog_store"
        gog.mkdir(parents=True)
        (gog / "installed.json").write_text(json.dumps({"installed": [{"appName": "1207658924", "install_size": "1 GB"}]}))
        (gog / "library.json").write_text(json.dumps({"games": [{"app_name": "1207658924", "title": "The Witcher"}]}))
        db = self.home / ".local/share/lutris/pga.db"
        db.parent.mkdir(parents=True)
        con = sqlite3.connect(db)
        con.execute("create table games (id integer, name text, slug text, runner text, installed integer, lastplayed integer)")
        con.execute("insert into games values (7, 'Diablo II', 'diablo-ii', 'wine', 1, 100)")
        con.execute("insert into games values (8, 'Not Installed', 'ni', 'wine', 0, 0)")
        con.commit(); con.close()
        heroic = rg.heroic_library(home=self.home)
        self.assertEqual(sorted(g["name"] for g in heroic), ["Fortnite", "The Witcher"])
        fort = next(g for g in heroic if g["name"] == "Fortnite")
        self.assertEqual(fort["launch"], ["xdg-open", "heroic://launch/legendary/Fortnite"])
        lutris = rg.lutris_library(home=self.home)
        self.assertEqual([g["name"] for g in lutris], ["Diablo II"])
        self.assertEqual(lutris[0]["launch"], ["lutris", "lutris:rungameid/7"])

    def test_missing_launchers_give_empty_lists(self):
        self.assertEqual(rg.steam_library(home=self.home), [])
        self.assertEqual(rg.heroic_library(home=self.home), [])
        self.assertEqual(rg.lutris_library(home=self.home), [])


class Proton(unittest.TestCase):
    def setUp(self):
        self.home = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.home)

    def test_list_compat_tools(self):
        ct = self.home / ".local/share/Steam/compatibilitytools.d/GE-Proton10-3"
        ct.mkdir(parents=True)
        (ct / "compatibilitytool.vdf").write_text('"compatibilitytools"\n{\n}\n')
        common = self.home / ".local/share/Steam/steamapps/common/Proton 9.0 (Beta)"
        common.mkdir(parents=True)
        (common / "proton").write_text("#!/bin/sh\n")
        tools = rg.compat_tools(home=self.home)
        self.assertEqual(sorted(t["name"] for t in tools), ["GE-Proton10-3", "Proton 9.0 (Beta)"])
        self.assertEqual(next(t for t in tools if t["name"] == "GE-Proton10-3")["source"], "custom")

    def test_sha512_and_safe_extract(self):
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w:gz") as t:
            data = b'"compatibilitytools"\n{\n}\n'
            ti = tarfile.TarInfo("GE-Proton10-4/compatibilitytool.vdf"); ti.size = len(data)
            t.addfile(ti, io.BytesIO(data))
        blob = buf.getvalue()
        tar = self.home / "GE-Proton10-4.tar.gz"
        tar.write_bytes(blob)
        good = hashlib.sha512(blob).hexdigest() + "  GE-Proton10-4.tar.gz\n"
        self.assertTrue(rg.verify_sha512(tar, good))
        self.assertFalse(rg.verify_sha512(tar, "0" * 128 + "  GE-Proton10-4.tar.gz\n"))
        dest = self.home / "compat"
        rg.safe_extract(tar, dest)
        self.assertTrue((dest / "GE-Proton10-4/compatibilitytool.vdf").exists())
        evil = self.home / "evil.tar.gz"
        with tarfile.open(evil, "w:gz") as t:
            ti = tarfile.TarInfo("../../outside.txt"); ti.size = 1
            t.addfile(ti, io.BytesIO(b"x"))
        with self.assertRaises(rg.GamesError):
            rg.safe_extract(evil, dest)
        self.assertFalse((self.home / "outside.txt").exists())


class Components(unittest.TestCase):
    def test_wine_media_both_architectures(self):
        packages = rg.component_packages("wine-media")
        for package in ("libpulse0", "libasound2-plugins", "gstreamer1.0-plugins-base",
                        "gstreamer1.0-plugins-good", "gstreamer1.0-libav"):
            for arch in ("amd64", "i386"):
                self.assertIn(package + ":" + arch, packages)

    def test_allowlisted_components(self):
        self.assertIn("steam-installer", rg.component_packages("steam"))
        self.assertIn("lutris", rg.component_packages("lutris"))
        with self.assertRaises(rg.GamesError):
            rg.component_packages("openssh-server")

    def test_status_shape(self):
        st = rg.status(which=lambda n: "/usr/bin/" + n if n in ("gamemoded", "mangohud") else None,
                       exists=lambda p: False, home=Path("/nonexistent"))
        self.assertTrue(st["components"]["gamemode"]["installed"])
        self.assertFalse(st["components"]["steam"]["installed"])
        self.assertIn("gameMode", st)
        self.assertTrue(st["components"]["heroic"]["flathub"])
        self.assertIn("checks", st)
        self.assertEqual(next(c for c in st["checks"] if c["id"] == "steam")["fix"], "steam")

    def test_nvidia32_and_flathub_allowlists(self):
        self.assertEqual(rg.component_packages("nvidia32"), ["nvidia-driver-libs:i386"])
        self.assertEqual(rg.FLATHUB["heroic"][0], "com.heroicgameslauncher.hgl")
        with self.assertRaises(rg.GamesError):
            rg.flathub_install("org.evil.App")
        with self.assertRaises(rg.GamesError):
            rg.open_launcher("bash")

    def test_steam_finds_usr_games(self):
        self.assertEqual(rg.find_program("steam", which=lambda n: None, exists=lambda p: p == "/usr/games/steam"), "/usr/games/steam")
        self.assertIsNone(rg.find_program("steam", which=lambda n: None, exists=lambda p: False))

    def test_nvidia_sources_gain_i386_once(self):
        src = "Types: deb\nURIs: https://developer.download.nvidia.com/compute/cuda/repos/debian13/x86_64/\nSuites: /\nArchitectures: amd64\nSigned-By: /x.gpg\n"
        once = rg.nvidia_sources_with_i386(src)
        self.assertIn("Architectures: amd64 i386\n", once)
        self.assertEqual(rg.nvidia_sources_with_i386(once), once)
        self.assertIn("Signed-By: /x.gpg", once)


CONFIG_VDF = '''"InstallConfigStore"
{
\t"Software"
\t{
\t\t"Valve"
\t\t{
\t\t\t"Steam"
\t\t\t{
\t\t\t\t"AutoUpdateWindowEnabled"\t\t"0"
\t\t\t\t"SDL_GamepadBind"\t\t"03000000,Xbox \\"Pad\\",a:b0"
\t\t\t\t"ShaderCacheManager"
\t\t\t\t{
\t\t\t\t\t"HasCurrentBucket"\t\t"1"
\t\t\t\t}
%s\t\t\t}
\t\t}
\t}
}
'''


def fake_proc(root, procs):
    for pid, (comm, argv) in enumerate(procs, start=100):
        d = root / str(pid)
        d.mkdir(parents=True)
        (d / "comm").write_text(comm + "\n")
        (d / "cmdline").write_bytes(b"\0".join(a.encode() for a in argv) + b"\0")
    (root / "self").mkdir(exist_ok=True)


class ProtonForAll(unittest.TestCase):
    def setUp(self):
        self.home = Path(tempfile.mkdtemp())
        self.steam = self.home / ".local/share/Steam"
        (self.steam / "steamapps").mkdir(parents=True)
        (self.steam / "config").mkdir()
        self.cfg = self.steam / "config/config.vdf"
        self.proc = self.home / "proc"
        fake_proc(self.proc, [("bash", ["bash"])])

    def tearDown(self):
        shutil.rmtree(self.home)

    def test_unknown_until_steam_ran(self):
        self.assertEqual(rg.proton_default_state(self.home), "unknown")
        with self.assertRaises(rg.GamesError):
            rg.set_proton_default(self.home, proc=self.proc)

    def test_adds_mapping_and_keeps_everything_else(self):
        self.cfg.write_text(CONFIG_VDF % "")
        before = self.cfg.read_text()
        self.assertEqual(rg.proton_default_state(self.home), "off")
        self.assertTrue(rg.set_proton_default(self.home, proc=self.proc))
        self.assertEqual(rg.proton_default_state(self.home), "on")
        after = self.cfg.read_text()
        for line in before.splitlines():
            self.assertIn(line, after)
        d = rg.parse_vdf(after)["InstallConfigStore"]["Software"]["Valve"]["Steam"]
        self.assertEqual(d["CompatToolMapping"]["0"]["name"], "proton_experimental")
        self.assertEqual(d["ShaderCacheManager"]["HasCurrentBucket"], "1")
        self.assertEqual(d["SDL_GamepadBind"], '03000000,Xbox "Pad",a:b0')
        self.assertEqual((self.steam / "config/config.vdf.riven-backup").read_text(), before)
        self.assertFalse(rg.set_proton_default(self.home, proc=self.proc))   # second time: nothing to do

    def test_existing_mapping_block_gets_entry(self):
        block = '\t\t\t\t"CompatToolMapping"\n\t\t\t\t{\n\t\t\t\t\t"620"\n\t\t\t\t\t{\n\t\t\t\t\t\t"name"\t\t"proton_9"\n\t\t\t\t\t}\n\t\t\t\t}\n'
        self.cfg.write_text(CONFIG_VDF % block)
        rg.set_proton_default(self.home, proc=self.proc)
        m = rg.parse_vdf(self.cfg.read_text())["InstallConfigStore"]["Software"]["Valve"]["Steam"]["CompatToolMapping"]
        self.assertEqual(m["620"]["name"], "proton_9")
        self.assertEqual(m["0"]["name"], "proton_experimental")

    def test_refuses_while_steam_runs_or_file_is_odd(self):
        self.cfg.write_text(CONFIG_VDF % "")
        running = self.home / "proc2"
        fake_proc(running, [("steamwebhelper", ["steamwebhelper", "--type=gpu"])])
        with self.assertRaises(rg.GamesError):
            rg.set_proton_default(self.home, proc=running)
        odd = "// comment\n" + CONFIG_VDF % ""
        self.cfg.write_text(odd)
        with self.assertRaises(rg.GamesError):
            rg.set_proton_default(self.home, proc=self.proc)
        self.assertEqual(self.cfg.read_text(), odd)


class Hardware(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.root)

    def test_running_games(self):
        fake_proc(self.root, [("reaper", ["reaper", "SteamLaunch", "AppId=620", "--", "/x/proton", "run", "game.exe"]),
                              ("steam", ["/home/u/.local/share/Steam/ubuntu12_32/steam"]),
                              ("python3", ["python3", "/usr/bin/lutris-wrapper", "Diablo"])])
        games = rg.running_games(str(self.root))
        self.assertEqual(len(games), 2)
        self.assertTrue(rg.steam_running(str(self.root)))
        empty = self.root / "empty"
        empty.mkdir()
        self.assertEqual(rg.running_games(str(empty)), [])

    def test_controllers(self):
        devs = self.root / "devices"
        devs.write_text('I: Bus=0003 Vendor=045e Product=0b12\nN: Name="Microsoft Xbox Series S|X Controller"\nH: Handlers=event5 js0\n\n'
                        'I: Bus=0003 Vendor=046d\nN: Name="Logitech USB Receiver"\nH: Handlers=sysrq kbd event3 leds\n\n')
        self.assertEqual(rg.controllers(str(devs)), ["Microsoft Xbox Series S|X Controller"])
        self.assertEqual(rg.controllers(str(self.root / "missing")), [])

    def test_gpu_info_and_readiness(self):
        (self.root / "sys/module/nvidia").mkdir(parents=True)
        (self.root / "sys/module/nvidia/version").write_text("620.70.10\n")
        pci = self.root / "sys/bus/pci/devices/0000:01:00.0"
        pci.mkdir(parents=True)
        (pci / "vendor").write_text("0x10de\n"); (pci / "class").write_text("0x030000\n")
        gpu = rg.gpu_info(str(self.root))
        self.assertTrue(gpu["nvidiaLoaded"] and gpu["nvidiaCard"])
        self.assertFalse(gpu["nvidia32"])
        rows = rg.readiness(gpu, ["NVIDIA GeForce RTX 5060 Ti"], [], True, True, "off", True)
        drv = next(r for r in rows if r["id"] == "driver")
        self.assertEqual((drv["state"], drv["fix"]), ("warn", "nvidia32"))
        self.assertEqual(next(r for r in rows if r["id"] == "proton")["fix"], "proton-default")
        self.assertEqual(next(r for r in rows if r["id"] == "controller")["state"], "info")
        l32 = self.root / "usr/lib/i386-linux-gnu"
        l32.mkdir(parents=True)
        (l32 / "libGLX_nvidia.so.0").write_text("")
        gpu = rg.gpu_info(str(self.root))
        rows = rg.readiness(gpu, ["NVIDIA GeForce RTX 5060 Ti"], ["Pad"], True, True, "on", True)
        self.assertEqual([r["id"] for r in rows if r["state"] != "ok"], [])
        soft = rg.readiness(gpu, ["llvmpipe (LLVM 19.1.7, 256 bits)"], [], True, False, "unknown", False)
        self.assertEqual(next(r for r in soft if r["id"] == "vulkan")["state"], "warn")

    def test_overlay_and_auto_gamemode_files(self):
        rg.set_overlay(True, home=self.root, session=False)
        self.assertIn("MANGOHUD=1", rg.overlay_file(self.root).read_text())
        rg.set_overlay(False, home=self.root, session=False)
        self.assertFalse(rg.overlay_file(self.root).exists())
        self.assertTrue(rg.auto_gamemode(self.root))
        rg.set_auto_gamemode(False, home=self.root)
        self.assertFalse(rg.auto_gamemode(self.root))
        rg.set_auto_gamemode(True, home=self.root)
        self.assertTrue(rg.auto_gamemode(self.root))


if __name__ == "__main__":
    unittest.main(verbosity=1)
