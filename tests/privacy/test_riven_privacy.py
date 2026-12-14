#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-privacy (Privacy Center back end)."""
import sys; sys.dont_write_bytecode = True
import importlib.machinery, importlib.util, json, shutil, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PRIV = ROOT / "desktop/rootfs/usr/lib/riven/riven-privacy"
loader = importlib.machinery.SourceFileLoader("riven_privacy", str(PRIV))
spec = importlib.util.spec_from_loader("riven_privacy", loader)
rp = importlib.util.module_from_spec(spec)
loader.exec_module(rp)
BASE = (ROOT / "desktop/rootfs/usr/share/riven/firewall/riven.nft").read_text()


class Firewall(unittest.TestCase):
    def test_ruleset_adds_allow_rules_inside_input_chain(self):
        rs = rp.ruleset(BASE, [{"port": 27036, "proto": "udp", "name": "Steam Remote Play"}, {"port": 25565, "proto": "tcp", "name": "Minecraft"}])
        chain = rs[rs.index("chain input"):]
        self.assertIn('udp dport 27036 accept comment "Steam Remote Play"', chain)
        self.assertIn('tcp dport 25565 accept comment "Minecraft"', chain)
        self.assertIn("policy drop", rs)
        self.assertLess(rs.index("tcp dport 25565"), rs.rindex("}"))

    def test_ruleset_without_rules_is_the_default(self):
        self.assertEqual(rp.ruleset(BASE, []).strip(), BASE.strip())

    def test_rule_validation(self):
        self.assertEqual(rp.parse_rule("25565/tcp", "Minecraft"), {"port": 25565, "proto": "tcp", "name": "Minecraft"})
        for bad in ("0/tcp", "70000/udp", "22/icmp", "abc/tcp", "22", "22/tcp; flush ruleset"):
            with self.assertRaises(rp.PrivacyError):
                rp.parse_rule(bad, "x")
        self.assertEqual(rp.parse_rule("8080/tcp", 'evil" ; flush ruleset ; "')["name"], "evil flush ruleset")


class Dns(unittest.TestCase):
    def test_providers(self):
        conf = rp.dns_conf("quad9")
        self.assertIn("DNS=9.9.9.9#dns.quad9.net", conf)
        self.assertIn("DNSOverTLS=yes", conf)
        self.assertIn("Domains=~.", conf)
        self.assertIn("adblock.dns.mullvad.net", rp.dns_conf("mullvad-adblock"))
        self.assertIsNone(rp.dns_conf("system"))
        with self.assertRaises(rp.PrivacyError):
            rp.dns_conf("evil.example")

    def test_current_provider_detection(self):
        d = Path(tempfile.mkdtemp())
        try:
            f = d / "riven-dns.conf"
            self.assertEqual(rp.current_dns(f), "system")
            f.write_text(rp.dns_conf("mullvad"))
            self.assertEqual(rp.current_dns(f), "mullvad")
        finally:
            shutil.rmtree(d)


class Packages(unittest.TestCase):
    def test_install_allowlist(self):
        self.assertEqual(rp.feature_packages("tor"), ["tor", "torbrowser-launcher"])
        self.assertIn("opensnitch", rp.feature_packages("appfirewall"))
        with self.assertRaises(rp.PrivacyError):
            rp.feature_packages("openssh-server")


class Traces(unittest.TestCase):
    def test_clear_traces_only_touches_history_and_thumbnails(self):
        home = Path(tempfile.mkdtemp())
        try:
            (home / ".local/share").mkdir(parents=True)
            (home / ".local/share/recently-used.xbel").write_text("<xbel/>")
            (home / ".cache/thumbnails/large").mkdir(parents=True)
            (home / ".cache/thumbnails/large/a.png").write_bytes(b"x")
            (home / "Documents").mkdir()
            (home / "Documents/keep.txt").write_text("keep")
            n = rp.clear_traces(home)
            self.assertGreaterEqual(n, 2)
            self.assertFalse((home / ".local/share/recently-used.xbel").exists())
            self.assertFalse((home / ".cache/thumbnails/large/a.png").exists())
            self.assertTrue((home / "Documents/keep.txt").exists())
        finally:
            shutil.rmtree(home)


if __name__ == "__main__":
    unittest.main(verbosity=1)
