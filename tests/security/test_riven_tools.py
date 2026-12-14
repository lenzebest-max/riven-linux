#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-tools (Security Toolkit installer)."""
import sys; sys.dont_write_bytecode = True  # never leave __pycache__ in desktop/rootfs
import importlib.machinery, importlib.util, json, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / "desktop/rootfs/usr/lib/riven/riven-tools"
KIT = ROOT / "desktop/rootfs/usr/share/riven/security/toolkit.json"
loader = importlib.machinery.SourceFileLoader("riven_tools", str(TOOLS))
spec = importlib.util.spec_from_loader("riven_tools", loader)
rt = importlib.util.module_from_spec(spec)
loader.exec_module(rt)


class Toolkit(unittest.TestCase):
    def setUp(self):
        self.kit = rt.load_kit(KIT)

    def test_kit_has_famous_tools(self):
        pkgs = {t["pkg"] for g in self.kit["groups"] for t in g["tools"]}
        for p in ("nmap", "john", "hashcat", "wireshark", "aircrack-ng", "hydra", "sqlmap", "nikto"):
            self.assertIn(p, pkgs)

    def test_kali_style_categories(self):
        cats = ("recon", "vuln", "web", "passwords", "wireless", "sniffing", "exploit",
                "reversing", "forensics", "audit", "reporting")
        seen = [g.get("category") for g in self.kit["groups"]]
        self.assertTrue(set(seen) <= set(cats), seen)
        for c in cats:
            self.assertIn(c, seen)
        pkgs = [t["pkg"] for g in self.kit["groups"] for t in g["tools"]]
        self.assertEqual(len(pkgs), len(set(pkgs)), "a package is listed twice")
        ids = [g["id"] for g in self.kit["groups"]]
        self.assertFalse(set(ids) & set(pkgs), "group id clashes with a package name")
        self.assertIn("category", rt.status(self.kit, installed=lambda p: set())[0])

    def test_every_tool_launchable(self):
        for g in self.kit["groups"]:
            for t in g["tools"]:
                self.assertTrue(t.get("cli") or t.get("gui"), t["pkg"])

    def test_resolve_group_and_packages(self):
        self.assertIn("john", rt.resolve(self.kit, ["passwords"]))
        self.assertEqual(rt.resolve(self.kit, ["nmap", "john"]), ["john", "nmap"])

    def test_rejects_unlisted_names(self):
        for bad in (["evil-package"], ["nmap", "openssh-server"], ["-o", "APT::Get::Assume-Yes=1"], ["nmap; rm -rf /"]):
            with self.assertRaises(rt.ToolsError):
                rt.resolve(self.kit, bad)

    def test_status_marks_installed(self):
        st = rt.status(self.kit, installed=lambda pkgs: {"nmap"})
        recon = next(g for g in st if g["id"] == "recon")
        nmap = next(t for t in recon["tools"] if t["pkg"] == "nmap")
        self.assertTrue(nmap["installed"])
        self.assertFalse(next(t for t in recon["tools"] if t["pkg"] == "masscan")["installed"])
        self.assertEqual(recon["installedCount"], 1)

    def test_install_command_is_fixed_apt_call(self):
        cmd = rt.apt_command("install", ["john", "nmap"])
        self.assertEqual(cmd[:4], ["apt-get", "install", "-y", "--no-install-recommends"])
        self.assertEqual(cmd[-2:], ["john", "nmap"])


if __name__ == "__main__":
    unittest.main(verbosity=1)
