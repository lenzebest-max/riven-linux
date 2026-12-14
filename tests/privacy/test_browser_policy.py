#!/usr/bin/env python3
"""RIVEN browser (LibreWolf): RIVEN's policy must keep uBlock Origin always on with RIVEN's filter
lists, and riven-browser-policy must merge it over LibreWolf's own policy without losing LibreWolf's."""
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
POLICY = ROOT / "desktop/rootfs/usr/share/riven/browser/policies.json"
MERGE = ROOT / "desktop/rootfs/usr/lib/riven/riven-browser-policy"
STAGE = ROOT / "build/stages/55-image-desktop.sh"
UBO = "uBlock0@raymondhill.net"


class BrowserPolicy(unittest.TestCase):
    def setUp(self):
        self.p = json.loads(POLICY.read_text())["policies"]

    def test_ublock_forced(self):
        self.assertEqual(self.p["ExtensionSettings"][UBO]["installation_mode"], "force_installed")

    def test_filter_lists(self):
        cfg = self.p["3rdparty"]["Extensions"][UBO]["toOverwrite"]["filterLists"]
        for lst in ("ublock-filters", "ublock-quick-fixes", "ublock-badware", "ublock-privacy", "easylist",
                    "easyprivacy", "urlhaus-1", "ublock-annoyances"):
            self.assertIn(lst, cfg)

    def test_privacy_kept(self):
        self.assertTrue(self.p["DisableTelemetry"])
        self.assertEqual(self.p["HttpsOnlyMode"], "enabled")
        self.assertTrue(self.p["EnableTrackingProtection"]["Cryptomining"])

    def test_speed_prefs(self):
        prefs = self.p["Preferences"]
        # bigger in-memory cache (LibreWolf keeps no disk cache; Firefox's automatic size tops out at 32 MB)
        self.assertGreaterEqual(prefs["browser.cache.memory.capacity"]["Value"], 131072)
        self.assertTrue(prefs["general.smoothScroll.msdPhysics.enabled"]["Value"])
        for name, p in prefs.items():
            self.assertEqual(p["Status"], "default", name)                       # users can still change them
            # Firefox's Preferences policy only accepts these prefixes (Policies.sys.mjs)
            self.assertTrue(name.startswith(("browser.", "general.smoothScroll", "gfx.", "layers.", "layout.",
                                             "media.", "network.", "widget.")), name)

    def test_speed_prefs_keep_privacy(self):
        prefs = self.p["Preferences"]
        for kept in ("privacy.resistFingerprinting", "browser.cache.disk.enable", "webgl.disabled",
                     "network.prefetch-next", "network.http.speculative-parallel-limit", "layout.frame_rate",
                     "media.hardware-video-decoding.force-enabled"):         # NVIDIA decode needs the RDD sandbox off
            self.assertNotIn(kept, prefs)

    def test_merge_keeps_librewolf(self):
        with tempfile.TemporaryDirectory() as t:
            r = Path(t)
            dist = r / "usr/share/librewolf/distribution"; dist.mkdir(parents=True)
            (r / "usr/share/riven/browser").mkdir(parents=True)
            (r / "usr/share/riven/browser/policies.json").write_text(POLICY.read_text())
            (dist / "policies.librewolf.json").write_text(json.dumps({"policies": {
                "NoDefaultBookmarks": True,
                "ExtensionSettings": {"*": {"installation_mode": "allowed"},
                                      UBO: {"installation_mode": "normal_installed", "install_url": "x"}}}}))
            subprocess.run([sys.executable, str(MERGE), str(r)], check=True, capture_output=True)
            m = json.loads((dist / "policies.json").read_text())["policies"]
            self.assertTrue(m["NoDefaultBookmarks"])                                   # LibreWolf's own kept
            self.assertEqual(m["ExtensionSettings"]["*"]["installation_mode"], "allowed")
            self.assertEqual(m["ExtensionSettings"][UBO]["installation_mode"], "force_installed")
            self.assertIn("3rdparty", m)

    def test_image_uses_librewolf(self):
        s = STAGE.read_text()
        self.assertIn("librewolf", s)
        self.assertIn("riven-browser-policy", s)
        self.assertNotRegex(s, r"firefox-esr\.desktop")


if __name__ == "__main__":
    unittest.main(verbosity=1)
