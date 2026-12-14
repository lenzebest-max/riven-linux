#!/usr/bin/env python3
"""Unit tests for /usr/lib/riven/riven-lab (RIVEN Cyber Lab engine)."""
import sys; sys.dont_write_bytecode = True
import importlib.machinery, importlib.util, json, os, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CATALOG = ROOT / "desktop/rootfs/usr/share/riven/cyberlab/missions.json"
ENGINE = ROOT / "desktop/rootfs/usr/lib/riven/riven-lab"
os.environ["RIVEN_LAB_CATALOG"] = str(CATALOG)
os.environ["RIVEN_LAB_NO_SYSTEMD"] = "1"


def load(name, path):
    loader = importlib.machinery.SourceFileLoader(name, str(path))
    spec = importlib.util.spec_from_loader(name, loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


rl = load("riven_lab", ENGINE)


class LabTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        os.environ["RIVEN_LAB_HOME"] = self.tmp.name

    def tearDown(self):
        rl.stop()
        self.tmp.cleanup()

    def test_list_shape(self):
        d = rl.listing()
        self.assertFalse(d["accepted"])
        self.assertGreaterEqual(d["total"], 10)
        cats = {c["id"] for c in d["categories"]}
        for m in d["missions"]:
            for k in ("id", "title", "category", "level", "summary", "story", "tools", "steps", "hints",
                      "targets", "done", "running", "workdir"):
                self.assertIn(k, m)
            self.assertIn(m["category"], cats)
            self.assertNotIn("answerSha256", m)
            for t in m["targets"]:
                self.assertEqual(t["host"], "127.0.0.1")
                self.assertTrue(47100 <= int(t["port"]) <= 47199)

    def test_accept_gate(self):
        with self.assertRaises(rl.LabError):
            rl.start("photo-metadata")
        rl.main(["accept"])
        self.assertTrue(rl.listing()["accepted"])
        r = rl.start("photo-metadata")
        self.assertTrue((Path(r["workdir"]) / "beach.png").exists())

    def test_answers_not_in_plain_text(self):
        text = CATALOG.read_text() + ENGINE.read_text()
        for mid in rl._SECRETS:
            if mid == "checksum":      # the genuine file has to exist under its real name
                continue
            body = rl.flag_of(mid)[6:-1]
            self.assertNotIn(body, text, mid)

    def test_check_and_progress(self):
        rl.main(["accept"])
        self.assertFalse(rl.check("checksum", "wrong.tar.gz")["ok"])
        self.assertTrue(rl.check("checksum", rl.flag_of("checksum"))["ok"])
        self.assertTrue(rl.check("checksum", rl.flag_of("checksum")[6:-1])["ok"])   # braces optional
        self.assertEqual(rl.listing()["doneCount"], 1)
        rl.reset("checksum")
        self.assertEqual(rl.listing()["doneCount"], 0)

    def test_network_target_local_only(self):
        rl.main(["accept"])
        r = rl.start("say-hello")
        self.assertEqual(r["type"], "started")
        self.assertTrue(rl.is_running("say-hello"))
        self.assertIn(rl.flag_of("say-hello"), rl._recv_all(rl.HELLO_PORT, b"HELLO\n"))
        rl.stop("say-hello")

    def test_selftest(self):
        self.assertEqual(rl.selftest(), 0)


if __name__ == "__main__":
    unittest.main()
