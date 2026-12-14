#!/usr/bin/env python3
"""Tests for /usr/lib/riven/riven-settle (waits for an idle desktop before optional sign-in work)."""
import sys; sys.dont_write_bytecode = True
import os, subprocess, tempfile, threading, time, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SETTLE = ROOT / "desktop/rootfs/usr/lib/riven/riven-settle"


class FakeProc:
    """A /proc with a stat file whose counters advance like a CPU that is <busy> x 10 % busy."""

    def __init__(self, busy=0, field="user"):
        self.dir = tempfile.TemporaryDirectory()
        self.path = Path(self.dir.name)
        self.busy, self.field = busy, field
        self.c = dict(user=1000, nice=0, system=500, idle=100000, iowait=0, irq=0, softirq=0, steal=0)
        self.stop = threading.Event()
        self._write()
        self.t = threading.Thread(target=self._tick, daemon=True)
        self.t.start()

    def _write(self):
        c = self.c
        line = "cpu  {user} {nice} {system} {idle} {iowait} {irq} {softirq} {steal} 0 0\n".format(**c)
        tmp = self.path / "stat.tmp"
        tmp.write_text(line + "cpu0 0 0 0 0 0 0 0 0 0 0\n")
        os.replace(tmp, self.path / "stat")

    def _tick(self):
        # 10 jiffies every 0.1 s (USER_HZ 100): <busy> of them busy, the rest idle.
        while not self.stop.wait(0.1):
            self.c[self.field] += self.busy
            self.c["idle"] += 10 - self.busy
            self._write()

    def close(self):
        self.stop.set(); self.t.join(); self.dir.cleanup()


def run(args, proc=None, timeout=30):
    env = dict(os.environ)
    if proc is not None:
        env["RIVEN_SETTLE_PROC"] = str(proc.path)
    t0 = time.monotonic()
    p = subprocess.run(["sh", str(SETTLE), *args], capture_output=True, text=True, env=env, timeout=timeout)
    return p, time.monotonic() - t0


class Settle(unittest.TestCase):
    def test_runs_command_in_its_place(self):
        p, took = run(["0", "0", "sh", "-c", "echo ran $$"])
        self.assertEqual(p.returncode, 0)
        self.assertTrue(p.stdout.startswith("ran "))
        self.assertLess(took, 1.5)

    def test_bad_numbers_skip_the_wait(self):
        p, took = run(["soon", "-3", "echo", "ok"])
        self.assertEqual(p.stdout.strip(), "ok")
        self.assertLess(took, 1.5)

    def test_no_command_is_fine(self):
        p, _ = run(["0", "0"])
        self.assertEqual(p.returncode, 0)

    def test_idle_cpu_goes_after_two_quiet_seconds(self):
        fp = FakeProc(busy=0)
        try:
            p, took = run(["0", "20", "echo", "go"], fp)
        finally:
            fp.close()
        self.assertEqual(p.stdout.strip(), "go")
        self.assertGreaterEqual(took, 1.8)
        self.assertLess(took, 6)

    def test_busy_cpu_waits_until_max(self):
        fp = FakeProc(busy=8)        # 80 % normal-priority work
        try:
            p, took = run(["0", "4", "echo", "late"], fp)
        finally:
            fp.close()
        self.assertEqual(p.stdout.strip(), "late")
        self.assertGreaterEqual(took, 3.8)
        self.assertLess(took, 8)

    def test_low_priority_work_does_not_count(self):
        fp = FakeProc(busy=8, field="nice")   # 80 % niced background work (file indexer)
        try:
            p, took = run(["0", "20", "echo", "go"], fp)
        finally:
            fp.close()
        self.assertEqual(p.stdout.strip(), "go")
        self.assertLess(took, 6)

    def test_min_is_always_waited(self):
        p, took = run(["1", "1", "true"])
        self.assertEqual(p.returncode, 0)
        self.assertGreaterEqual(took, 0.9)


if __name__ == "__main__":
    unittest.main()
