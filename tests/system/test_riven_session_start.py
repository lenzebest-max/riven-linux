#!/usr/bin/env python3
"""Tests for /usr/lib/riven/riven-session-start with stand-in tools (no compositor needed):
the shell starts first; the session target (XDG autostart) only after the shell's first frame."""
import sys; sys.dont_write_bytecode = True
import os, subprocess, tempfile, time, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
START = ROOT / "desktop/rootfs/usr/lib/riven/riven-session-start"

FAKES = {
    # Draws its "first frame" after FRAME_AT seconds (never, if empty), lives SHELL_SECS seconds.
    "riven-shell": """#!/bin/sh
[ -e /proc/self/fd/9 ] && echo "lock fd leaked" >>"$FAKE_LOG"
echo "$(cut -d' ' -f1 /proc/uptime) shell" >>"$FAKE_LOG"
if [ -n "$FRAME_AT" ]; then sleep "$FRAME_AT"; echo "riven-shell: scene graph OpenGL fake"; fi
sleep "$SHELL_SECS"
exit 0
""",
    "systemctl": """#!/bin/sh
echo "$(cut -d' ' -f1 /proc/uptime) systemctl $*" >>"$FAKE_LOG"
""",
    "dbus-update-activation-environment": "#!/bin/sh\necho \"$(cut -d' ' -f1 /proc/uptime) dbus-env\" >>\"$FAKE_LOG\"\n",
    # Takes DIRS_SECS seconds (default: none), like a slow first run.
    "xdg-user-dirs-update": "#!/bin/sh\necho \"$(cut -d' ' -f1 /proc/uptime) user-dirs\" >>\"$FAKE_LOG\"\nsleep \"${DIRS_SECS:-0}\"\n",
}


class SessionStart(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        t = Path(self.tmp.name)
        self.bin, self.home, self.run_dir = t / "bin", t / "home", t / "run"
        for d in (self.bin, self.home, self.run_dir):
            d.mkdir()
        for name, body in FAKES.items():
            (self.bin / name).write_text(body)
            (self.bin / name).chmod(0o755)
        self.log = t / "calls.log"
        self.state = self.home / ".local/state/riven"

    def tearDown(self):
        self.tmp.cleanup()

    def env(self, frame_at="0.3", shell_secs="3", dirs_secs="0"):
        return dict(PATH=f"{self.bin}:/usr/bin:/bin", HOME=str(self.home), XDG_RUNTIME_DIR=str(self.run_dir),
                    FAKE_LOG=str(self.log), FRAME_AT=frame_at, SHELL_SECS=shell_secs, DIRS_SECS=dirs_secs, LC_ALL="C")

    def start(self, **kw):
        return subprocess.Popen(["sh", str(START)], env=self.env(**kw), stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

    def calls(self):
        out = []
        for line in self.log.read_text().splitlines():
            t, what = line.split(" ", 1) if line[0].isdigit() else ("0", line)
            out.append((float(t), what))
        return out

    def timing(self):
        return [l.split(" ", 1)[1] for l in (self.state / "session-timing.log").read_text().splitlines()]

    def test_target_starts_after_first_frame(self):
        p = self.start()
        p.wait(timeout=20)
        self.assertEqual(p.returncode, 0)
        calls = self.calls()
        whats = [w for _, w in calls]
        self.assertNotIn("lock fd leaked", whats)
        shell_t = next(t for t, w in calls if w == "shell")
        start_t = next(t for t, w in calls if w == "systemctl --user start riven-session.target")
        # first frame at +0.3 s, then 1.5 s for the sign-in animation (/proc/uptime has 10 ms steps)
        self.assertGreaterEqual(start_t - shell_t, 1.7)
        self.assertLess(start_t - shell_t, 3.0)
        self.assertEqual(whats[-1], "systemctl --user stop riven-session.target xdg-desktop-autostart.target graphical-session.target")
        self.assertLess(whats.index("dbus-env"), whats.index("shell"))
        self.assertEqual(self.timing(), ["session start (KWin ready)", "environment published", "shell starting",
                                         "shell first frame", "session target starting", "session target started"])

    def test_second_start_exits_at_once(self):
        p = self.start()
        time.sleep(0.5)
        q = self.start()
        q.wait(timeout=5)
        self.assertEqual(q.returncode, 0)
        p.wait(timeout=20)
        self.assertIn("riven-session-start: already running", (self.state / "shell.log").read_text())
        self.assertEqual(sum(1 for _, w in self.calls() if w == "shell"), 1)

    def test_sign_out_before_autostart_starts_nothing(self):
        p = self.start(frame_at="0.2", shell_secs="0.3")
        p.wait(timeout=20)
        time.sleep(2.5)       # past the moment the target would have been started
        whats = [w for _, w in self.calls()]
        self.assertNotIn("systemctl --user start riven-session.target", whats)

    def test_user_folders_first_sign_in_only_before_shell(self):
        # First sign-in (no ~/.config/user-dirs.dirs yet): the folders are made before the shell starts.
        p = self.start(dirs_secs="1", shell_secs="0.5")
        p.wait(timeout=20)
        calls = self.calls()
        dirs_t = next(t for t, w in calls if w == "user-dirs")
        shell_t = next(t for t, w in calls if w == "shell")
        self.assertGreaterEqual(shell_t - dirs_t, 0.9)
        # Later sign-ins: the re-check runs beside the shell, which does not wait for it.
        (self.home / ".config").mkdir(exist_ok=True)
        (self.home / ".config/user-dirs.dirs").write_text('XDG_PICTURES_DIR="$HOME/Pictures"\n')
        self.log.write_text("")
        p = self.start(dirs_secs="2", shell_secs="0.5")
        p.wait(timeout=20)
        calls = self.calls()
        dirs_t = next(t for t, w in calls if w == "user-dirs")
        shell_t = next(t for t, w in calls if w == "shell")
        self.assertLess(shell_t - dirs_t, 0.8)

    def test_no_frame_still_starts_target_after_10_s(self):
        p = self.start(frame_at="", shell_secs="11.5")
        p.wait(timeout=30)
        calls = self.calls()
        shell_t = next(t for t, w in calls if w == "shell")
        start_t = next(t for t, w in calls if w == "systemctl --user start riven-session.target")
        self.assertGreaterEqual(start_t - shell_t, 9.5)
        self.assertLess(start_t - shell_t, 11.5)
        self.assertIn("shell first frame not seen within 10 s", self.timing())


if __name__ == "__main__":
    unittest.main()
