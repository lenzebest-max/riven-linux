#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-system (Update Center, App Store, Driver Manager, System Doctor)."""
import sys; sys.dont_write_bytecode = True
import importlib.machinery, importlib.util, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
loader = importlib.machinery.SourceFileLoader("riven_system", str(ROOT / "desktop/rootfs/usr/lib/riven/riven-system"))
spec = importlib.util.spec_from_loader("riven_system", loader)
rs = importlib.util.module_from_spec(spec)
loader.exec_module(rs)
rs.emit = lambda o: None

LSPCI = """00:02.0 VGA compatible controller [0300]: Intel Corporation Alder Lake-P GT2 [8086:46a6] (rev 0c)
\tKernel driver in use: i915
01:00.0 VGA compatible controller [0300]: NVIDIA Corporation GA107M [GeForce RTX 3050 Mobile] [10de:25a2] (rev a1)
\tKernel driver in use: nouveau
02:00.0 Network controller [0280]: Intel Corporation Wi-Fi 6E AX211 [8086:51f0]
\tKernel driver in use: iwlwifi
03:00.0 Ethernet controller [0200]: Realtek Semiconductor Co., Ltd. RTL8111 [10ec:8168] (rev 15)
"""


class Parsers(unittest.TestCase):
    def test_upgradable(self):
        txt = ("Listing...\nfirefox-esr/stable-security 140.6.0esr-1~deb13u1 amd64 [upgradable from: 140.5.0esr-1~deb13u1]\n"
               "libc6/stable 2.41-12 amd64 [upgradable from: 2.41-11]\n")
        got = rs.parse_upgradable(txt)
        self.assertEqual([g["id"] for g in got], ["firefox-esr", "libc6"])
        self.assertTrue(got[0]["security"]) ; self.assertFalse(got[1]["security"])
        self.assertEqual(got[1]["old"], "2.41-11")

    def test_apt_search(self):
        got = rs.parse_apt_search("vlc - multimedia player and streamer\nbad name - x\nvlc-bin - binaries from VLC\n")
        self.assertEqual([g["id"] for g in got], ["vlc", "vlc-bin"])


class Drivers(unittest.TestCase):
    def test_scan(self):
        got = rs.drivers_scan(LSPCI, "vendor_id\t: GenuineIntel\n", have={"firmware-iwlwifi"})
        pk = {d["package"]: d for d in got}
        self.assertIn("nvidia-driver", pk)
        self.assertEqual(pk["nvidia-driver"]["inUse"], "nouveau")
        self.assertTrue(pk["firmware-iwlwifi"]["installed"])
        self.assertIn("firmware-realtek", pk)
        self.assertIn("intel-microcode", pk)

    def test_nvidia_already_in_use(self):
        got = rs.drivers_scan(LSPCI.replace("Kernel driver in use: nouveau", "Kernel driver in use: nvidia"), "", have=set())
        self.assertNotIn("nvidia-driver", {d["package"] for d in got})

    def test_install_allowlist(self):
        for ok in ("nvidia-driver", "firmware-realtek", "intel-microcode", "broadcom-sta-dkms"):
            self.assertTrue(rs.DRIVER_RE.match(ok), ok)
        for bad in ("openssh-server", "firmware-x; rm -rf /", "nvidia-driver2", "../firmware-a"):
            self.assertFalse(rs.DRIVER_RE.match(bad), bad)
        with self.assertRaises(ValueError):
            rs.drivers_install(["openssh-server"])


class Store(unittest.TestCase):
    def test_rejects_bad_ids(self):
        with self.assertRaises(ValueError):
            rs.store_change("install", "flathub", "not an id")
        with self.assertRaises(ValueError):
            rs.store_change("install", "debian", "vlc; reboot")


class NetScope(unittest.TestCase):
    def test_parse_ss_with_and_without_state_column(self):
        est = ("tcp   0      0      192.168.1.5:43210   140.82.112.4:443   users:((\"firefox-esr\",pid=1234,fd=88))\n"
               "tcp   0      0      [2a02:8070::5]:50000 [2606:4700::1111]:853\n")
        got = rs.parse_ss(est)
        self.assertEqual((got[0]["app"], got[0]["pid"], got[0]["remote"], got[0]["rport"]), ("firefox-esr", 1234, "140.82.112.4", "443"))
        self.assertEqual((got[1]["remote"], got[1]["rport"], got[1]["app"]), ("2606:4700::1111", "853", ""))
        lst = rs.parse_ss("tcp   LISTEN 0      4096   0.0.0.0:47800   0.0.0.0:*   users:((\"riven-move\",pid=9,fd=3))\n")
        self.assertEqual((lst[0]["state"], lst[0]["lport"], lst[0]["app"]), ("LISTEN", "47800", "riven-move"))

    def test_addr_kind(self):
        self.assertEqual(rs.addr_kind("127.0.0.1"), "this computer")
        self.assertEqual(rs.addr_kind("192.168.1.20"), "home network")
        self.assertEqual(rs.addr_kind("140.82.112.4"), "internet")
        self.assertEqual(rs.addr_kind("*"), "other")


class Vpn(unittest.TestCase):
    def test_kind(self):
        import tempfile
        d = Path(tempfile.mkdtemp())
        (d / "wg0.conf").write_text("[Interface]\nPrivateKey = abc\nAddress = 10.0.0.2/32\n[Peer]\nPublicKey = x\n")
        (d / "home.ovpn").write_text("client\ndev tun\nremote vpn.example 1194\n")
        (d / "notes.conf").write_text("hello\n")
        self.assertEqual(rs.vpn_kind(d / "wg0.conf"), "wireguard")
        self.assertEqual(rs.vpn_kind(d / "home.ovpn"), "openvpn")
        self.assertEqual(rs.vpn_kind(d / "notes.conf"), "")
        with self.assertRaises(ValueError):
            rs.vpn_import(d / "notes.conf")


class Backup(unittest.TestCase):
    @unittest.skipUnless(__import__("shutil").which("rsync"), "rsync needed")
    def test_two_backups_share_unchanged_files(self):
        import os, shutil, tempfile, time as _t
        td = Path(tempfile.mkdtemp())
        home, drive = td / "home", td / "USBDRIVE"
        (home / "Documents").mkdir(parents=True); drive.mkdir()
        (home / "Documents/a.txt").write_text("same")
        (home / ".cache").mkdir(); (home / ".cache/junk").write_text("x")
        old = (os.environ.get("HOME"), rs.BACKUP_CFG, rs.backup_drives)
        try:
            os.environ["HOME"] = str(home)
            rs.BACKUP_CFG = td / "backup.json"
            rs.backup_drives = lambda: [{"mount": str(drive), "label": "USBDRIVE", "free": 1, "total": 1, "hasBackups": True}]
            rs.backup_set("USBDRIVE")
            self.assertEqual(rs.backup_run(), 0)
            _t.sleep(1.1)                                   # backups are named per second
            (home / "Documents/b.txt").write_text("new")
            self.assertEqual(rs.backup_run(), 0)
            snaps = sorted((drive / "RIVEN Backups").glob("*/*"))
            self.assertEqual(len(snaps), 2)
            self.assertFalse((snaps[0] / ".cache").exists())
            self.assertTrue((snaps[1] / "Documents/b.txt").exists())
            self.assertEqual((snaps[1] / "Documents/a.txt").stat().st_nlink, 2)     # hard link to the first backup
        finally:
            os.environ["HOME"] = old[0] or ""
            rs.BACKUP_CFG, rs.backup_drives = old[1], old[2]
            shutil.rmtree(td, ignore_errors=True)

    def test_unplugged_scheduled_run_is_quiet(self):
        old = rs.backup_drives
        try:
            rs.backup_drives = lambda: []
            self.assertEqual(rs.backup_run(quiet=True), 0)
            with self.assertRaises(ValueError):
                rs.backup_run()
        finally:
            rs.backup_drives = old


class Doctor(unittest.TestCase):
    def test_checks_have_shape(self):
        checks = rs.doctor_checks()
        self.assertTrue(checks)
        for c in checks:
            self.assertIn(c["status"], ("ok", "warn", "bad"))
            self.assertTrue(c["title"] and "detail" in c)
            self.assertTrue(c["fix"] == "" or c["fix"].startswith("page:") or c["fix"] in ("clean-space", "failed-services"))

    def test_unknown_fix(self):
        with self.assertRaises(ValueError):
            rs.doctor_fix("rm-everything")


class OfflineUpdates(unittest.TestCase):
    """Update Center offline: no download attempts without a route, no fwupd start without metadata."""

    def _proc(self, route, ipv6=""):
        import tempfile
        d = Path(tempfile.mkdtemp())
        (d / "route").write_text("Iface\tDestination\tGateway\tFlags\tRefCnt\tUse\tMetric\tMask\tMTU\tWindow\tIRTT\n" + route)
        (d / "ipv6_route").write_text(ipv6)
        return d

    def test_default_route(self):
        self.assertTrue(rs.has_default_route(self._proc("wlp7s0\t00000000\t0101A8C0\t0003\t0\t0\t600\t00000000\t0\t0\t0\n")))
        self.assertFalse(rs.has_default_route(self._proc("wlp7s0\t0001A8C0\t00000000\t0001\t0\t0\t600\t00FFFFFF\t0\t0\t0\n")))
        self.assertFalse(rs.has_default_route(self._proc("")))
        v6 = "0" * 32 + " 00 " + "0" * 32 + " 00 fe800000000000000000000000000001 00000400 00000001 00000000 00000003 wlp7s0\n"
        self.assertTrue(rs.has_default_route(self._proc("", v6)))
        self.assertFalse(rs.has_default_route(Path("/nonexistent-proc-net")))

    def test_firmware_metadata(self):
        import tempfile
        d = Path(tempfile.mkdtemp())
        (d / "lvfs").mkdir()
        self.assertFalse(rs.firmware_metadata_present((d, d / "missing")))
        (d / "lvfs" / "firmware.xml.zst").write_bytes(b"x")
        self.assertTrue(rs.firmware_metadata_present((d / "missing", d)))

    def test_parse_fwupd(self):
        txt = '{"Devices": [{"DeviceId": "abc", "Name": "SSD", "Version": "1.0", "Releases": [{"Version": "1.1"}, {"Version": "1.0.5"}]}]}'
        self.assertEqual(rs.parse_fwupd_updates(txt), [{"source": "firmware", "id": "abc", "name": "SSD", "new": "1.1", "old": "1.0"}])
        self.assertEqual(rs.parse_fwupd_updates(""), [])
        self.assertEqual(rs.parse_fwupd_updates("not json"), [])


if __name__ == "__main__":
    unittest.main(verbosity=1)
