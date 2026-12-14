#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-security-watch: its state file heals after a bad write."""
import sys; sys.dont_write_bytecode = True  # never leave __pycache__ in desktop/rootfs
import importlib.machinery, importlib.util, json, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
loader = importlib.machinery.SourceFileLoader("riven_security_watch", str(ROOT / "desktop/rootfs/usr/lib/riven/riven-security-watch"))
spec = importlib.util.spec_from_loader("riven_security_watch", loader)
sw = importlib.util.module_from_spec(spec)
loader.exec_module(sw)


class StateFile(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.f = self.dir / "miner-alerts.json"

    def test_bad_files_count_as_empty(self):
        self.assertEqual(sw.load_state(self.f), {})                      # missing
        for bad in ("", "{\"1:xmrig\": 17", "[1, 2]", "null", "\x00\x00"):   # empty (full disk), cut off, wrong type
            self.f.write_text(bad)
            self.assertEqual(sw.load_state(self.f), {}, repr(bad))
        self.f.write_text(json.dumps({"1:xmrig": 17, "bad": "x"}))
        self.assertEqual(sw.load_state(self.f), {"1:xmrig": 17})

    def test_save_replaces_and_heals(self):
        self.f.write_text("")                                            # what the full disk left behind
        self.assertTrue(sw.save_state(self.f, {"2:miner": 5}))
        self.assertEqual(sw.load_state(self.f), {"2:miner": 5})
        self.assertEqual(sorted(p.name for p in self.dir.iterdir()), ["miner-alerts.json"])  # no temp file left

    def test_failed_save_keeps_old_file(self):
        self.f.write_text(json.dumps({"3:old": 1}))
        self.assertFalse(sw.save_state(self.dir / "missing-dir" / "x.json", {"a": 1}))
        self.assertEqual(sw.load_state(self.f), {"3:old": 1})

    def test_miners_run_with_empty_state_file(self):
        state = self.dir / "state"
        state.mkdir()
        (state / "miner-alerts.json").write_text("")
        old_state, old_run, old_notify = sw.STATE, sw.run, sw.notify
        sent = []
        sw.STATE = state
        sw.run = lambda args: [{"type": "finding", "pid": 42, "name": "xmrig", "reasons": ["known miner program"]}]
        sw.notify = lambda title, body, urgency="critical": sent.append(title)
        try:
            self.assertEqual(sw.main("miners"), 0)
            self.assertEqual(sw.main("miners"), 0)                       # second run: already alerted
        finally:
            sw.STATE, sw.run, sw.notify = old_state, old_run, old_notify
        self.assertEqual(len(sent), 1)
        self.assertIn("42:xmrig", sw.load_state(state / "miner-alerts.json"))


if __name__ == "__main__":
    unittest.main(verbosity=1)
