#!/usr/bin/python3
"""RIVEN Repair: offline repair kit started from the Windows drive.

  riven_repair.py start  [options]   the person's side: dialogs + progress, starts the worker once as root
  riven_repair.py worker [options]   the root side (pkexec/sudo), talks JSON lines with `start`

What the worker does, in order:
  1. notes versions, df, Wi-Fi state (for the report)
  2. finds RIVEN Move's copies that still match the Windows original, asks once, removes them
     then moves broken 0-byte/empty leftovers of the disk-full days to the backup folder
  3. backs up every config it changes to /var/backups/riven-repair-<date>/ (+ rollback.sh)
  4. adds RIVEN Move's read-only mount of the Windows drive (/mnt/windows, one marked fstab line) and "Windows Desktop", ... links + places
  5. installs the kit's packages from the kit's own apt repository (nothing else is upgraded)
  6. writes the report to <kit>/reports/ (or ~/riven-repair-reports when the drive is read-only)

Options (both sides):
  --yes                 no questions (removes matching copies without asking)
  --no-gui              text only (no kdialog)
  --windows-root DIR    Windows drive or Windows user folder (default: the drive this kit is on)
  --windows-home DIR    the Windows user folder itself (overrides --windows-root)
  --report-dir DIR      where the report goes (default: <kit>/reports)
  --user NAME           the RIVEN account (default: whoever started it)
  --compare full|fast   how copies are compared (default full: every byte)
  --skip-cleanup --skip-leftovers --skip-links --skip-packages --skip-balance --dry-run
  --allow-same-filesystem   tests only: the fake Windows folder is on the RIVEN disk
"""
import sys
sys.dont_write_bytecode = True
import argparse, datetime, json, os, pwd, grp, re, shlex, shutil, signal, subprocess, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import repairlib as L

TITLE = "Repair RIVEN"
KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def parse(argv):
    p = argparse.ArgumentParser(prog="riven_repair.py")
    p.add_argument("mode", choices=["start", "worker"])
    p.add_argument("--kit", default=KIT)
    p.add_argument("--yes", action="store_true")
    p.add_argument("--no-gui", action="store_true")
    p.add_argument("--windows-root", default="")
    p.add_argument("--windows-home", default="")
    p.add_argument("--report-dir", default="")
    p.add_argument("--user", default="")
    p.add_argument("--compare", choices=["full", "fast"], default="full")
    p.add_argument("--backup-root", default="/var/backups")
    for s in ("cleanup", "leftovers", "links", "packages", "balance"):
        p.add_argument(f"--skip-{s}", action="store_true")
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--home", default="", help="tests only: use this folder as the account's home")
    p.add_argument("--allow-same-filesystem", action="store_true", help="tests only: fake Windows folder on the RIVEN disk")
    p.add_argument("--json", action="store_true")
    return p.parse_args(argv)


def passthrough(a):
    out = []
    for k in ("windows_root", "windows_home", "report_dir", "user", "home", "compare", "backup_root"):
        v = getattr(a, k)
        if v:
            out += ["--" + k.replace("_", "-"), v]
    for k in ("yes", "skip_cleanup", "skip_leftovers", "skip_links", "skip_packages", "skip_balance", "dry_run", "allow_same_filesystem"):
        if getattr(a, k):
            out.append("--" + k.replace("_", "-"))
    return out


# ============================================================================== the person's side
class UI:
    def __init__(self, gui, yes):
        self.gui, self.yes, self.ref = gui, yes, None
        self.qdbus = shutil.which("qdbus6") or shutil.which("qdbus")

    def say(self, msg):
        print(msg, flush=True)

    def ask(self, text, yes_label="Yes", no_label="No"):
        if self.yes:
            print(f"{text}\n-> yes (--yes)", flush=True)
            return True
        if self.gui:
            r = subprocess.run(["kdialog", "--title", TITLE, "--yes-label", yes_label, "--no-label", no_label, "--yesno", text])
            return r.returncode == 0
        try:
            return input(f"{text}\n[{yes_label}: y / {no_label}: n] ").strip().lower() in ("y", "yes", "j", "ja")
        except EOFError:
            return False

    def info(self, text, error=False):
        print(text, flush=True)
        if self.gui and not self.yes:
            subprocess.run(["kdialog", "--title", TITLE, "--error" if error else "--msgbox", text])

    def progress_open(self):
        if not self.gui:
            return
        try:
            out = subprocess.run(["kdialog", "--title", TITLE, "--progressbar", "Starting…", "100"],
                                 capture_output=True, text=True, timeout=20).stdout.split()
            if len(out) >= 2:
                self.ref = out[:2]
        except (OSError, subprocess.TimeoutExpired):
            self.ref = None

    def _dbus(self, *args):
        if not self.ref:
            return
        svc, path = self.ref
        try:
            if self.qdbus:
                subprocess.run([self.qdbus, svc, path, *args], capture_output=True, timeout=5)
            elif args[0] == "Set":
                subprocess.run(["dbus-send", "--session", f"--dest={svc}", path, "org.freedesktop.DBus.Properties.Set",
                                "string:org.kde.kdialog.ProgressDialog", f"string:{args[2]}", f"variant:int32:{args[3]}"],
                               capture_output=True, timeout=5)
            else:
                subprocess.run(["dbus-send", "--session", f"--dest={svc}", path,
                                f"org.kde.kdialog.ProgressDialog.{args[0]}", *[f"string:{x}" for x in args[1:]]],
                               capture_output=True, timeout=5)
        except (OSError, subprocess.TimeoutExpired):
            pass

    def progress(self, pct, label):
        if pct is not None:
            self._dbus("Set", "", "value", str(int(max(0, min(100, pct)))))
        if label:
            self._dbus("setLabelText", label)

    def progress_close(self):
        self._dbus("close")
        self.ref = None


def start(a):
    gui = (not a.no_gui) and bool(shutil.which("kdialog")) and bool(os.environ.get("WAYLAND_DISPLAY") or os.environ.get("DISPLAY"))
    ui = UI(gui, a.yes)
    me = pwd.getpwuid(os.getuid()).pw_name
    user = a.user or (os.environ.get("SUDO_USER") if os.getuid() == 0 else me) or me
    ui.say(f"== {TITLE} — kit: {a.kit}")
    if not os.path.isfile(os.path.join(a.kit, "lib", "riven_repair.py")):
        ui.info("The repair kit is incomplete (lib/riven_repair.py is missing).", error=True)
        return 2
    intro = ("Repair RIVEN will now:\n\n"
             "1. Free disk space: remove the RIVEN copies of your Windows files that are exactly the same as on Windows "
             "(you will see how much before anything is removed)\n"
             "2. Add 'Windows Desktop', 'Windows Documents', … to your home folder and File Explorer (read-only)\n"
             "3. Install the programs in this kit (VLC, Flameshot, …) without internet\n"
             "4. Write a report into the RivenRepair folder on the Windows drive\n\n"
             "It asks for your password once. Continue?")
    if not ui.ask(intro, "Continue", "Cancel"):
        ui.say("Cancelled.")
        return 1
    args = [sys.executable, "-I", "-B", os.path.join(a.kit, "lib", "riven_repair.py"), "worker", "--json",
            "--kit", a.kit, *passthrough(a)]
    if "--user" not in args:
        args += ["--user", user]
    if os.getuid() != 0:
        if shutil.which("pkexec"):
            args = ["pkexec", *args]
        else:
            args = ["sudo", *args]
    ui.progress_open()
    rc = run_worker(args, ui)
    if rc in (126, 127) and os.getuid() != 0 and args[0] == "pkexec" and sys.stdin.isatty() and shutil.which("sudo"):
        ui.say("The password window was closed or did not appear. Trying in the terminal instead (sudo):")
        rc = run_worker(["sudo", *args[1:]], ui)
    ui.progress_close()
    if rc in (126, 127):
        ui.info("Repair RIVEN needs your password to make changes. Nothing was changed.", error=True)
    return rc


def run_worker(args, ui):
    p = subprocess.Popen(args, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, bufsize=1)
    final = None
    for line in p.stdout:
        line = line.rstrip("\n")
        try:
            m = json.loads(line)
        except ValueError:
            print(line, flush=True)
            continue
        t = m.get("type")
        if t == "stage":
            ui.say(f"\n== {m.get('label', '')}")
            ui.progress(m.get("pct"), m.get("label"))
        elif t == "progress":
            ui.progress(m.get("pct"), m.get("label"))
            if m.get("print"):
                ui.say("   " + m.get("label", ""))
        elif t == "log":
            ui.say("   " + m.get("message", ""))
        elif t == "ask":
            ans = ui.ask(m.get("text", ""), m.get("yes", "Yes"), m.get("no", "No"))
            try:
                p.stdin.write(json.dumps({"id": m.get("id"), "answer": ans}) + "\n"); p.stdin.flush()
            except (BrokenPipeError, OSError):
                pass
        elif t == "done":
            final = m
    rc = p.wait()
    if final:
        ui.progress(100, "Done")
        ui.progress_close()
        ui.info(final.get("text", "Done."))
    return rc


# ============================================================================== the root side
class Out:
    def __init__(self, as_json):
        self.json = as_json
        self.log_lines = []
        self.last = 0.0

    def send(self, obj):
        if obj.get("type") == "log":
            self.log_lines.append(obj.get("message", ""))
        try:
            if self.json:
                sys.stdout.write(json.dumps(obj) + "\n")
            else:
                t = obj.get("type")
                txt = obj.get("label") or obj.get("message") or obj.get("text") or ""
                if t == "stage":
                    txt = f"\n== {txt}"
                elif t == "progress" and not obj.get("print"):
                    return
                sys.stdout.write(txt + "\n")
            sys.stdout.flush()
        except (BrokenPipeError, OSError):
            pass        # the window was closed: keep going, the report still gets written

    def stage(self, label, pct):
        self.send({"type": "stage", "label": label, "pct": pct})

    def log(self, msg):
        self.send({"type": "log", "message": msg})

    def progress(self, pct, label, force=False):
        now = time.monotonic()
        if force or now - self.last > 0.4:
            self.last = now
            self.send({"type": "progress", "pct": pct, "label": label})

    def ask(self, qid, text, yes, no, auto):
        if auto:
            self.log(f"{text.splitlines()[0]} -> yes (--yes)")
            return True
        self.send({"type": "ask", "id": qid, "text": text, "yes": yes, "no": no})
        if not self.json:
            try:
                return input(f"[{yes}: y / {no}: n] ").strip().lower() in ("y", "yes", "j", "ja")
            except EOFError:
                return False
        line = sys.stdin.readline()
        try:
            return bool(json.loads(line).get("answer"))
        except ValueError:
            return False


def sh(cmd, timeout=120, env=None):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=env)
        return r.returncode, (r.stdout or "") + (r.stderr or "")
    except FileNotFoundError:
        return 127, f"{cmd[0]}: not installed\n"
    except subprocess.TimeoutExpired:
        return 124, f"{' '.join(cmd)}: timed out\n"


def section(title, body):
    return f"\n===== {title} =====\n{body.rstrip()}\n"


class Worker:
    df_before = None

    def __init__(self, a):
        self.a = a
        self.out = Out(a.json)
        self.stamp = datetime.datetime.now().strftime("%Y-%m-%d-%H%M%S")
        self.report = []
        self.backups = []        # (original, backup copy)
        self.created = []        # things to remove on rollback
        self.rollback_cmds = []
        self.bdir = None
        self.summary = []
        self.mp = L.LINK_BASE

    # ---------------------------------------------------------------- helpers
    def ensure_bdir(self):
        if not self.bdir:
            self.bdir = os.path.join(self.a.backup_root, f"riven-repair-{self.stamp}")
            os.makedirs(self.bdir, mode=0o700, exist_ok=True)
        return self.bdir

    def backup(self, path):
        if self.a.dry_run:
            return
        self.ensure_bdir()
        if os.path.lexists(path):
            dst = os.path.join(self.bdir, "files", path.lstrip("/"))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copy2(path, dst, follow_symlinks=False)
            self.backups.append((path, dst))
        else:
            self.backups.append((path, None))
        self.write_rollback()

    def write_rollback(self):
        if not self.bdir:
            return
        lines = ["#!/bin/bash", f"# RIVEN Repair rollback for the run of {self.stamp}. Run as root: bash {self.bdir}/rollback.sh",
                 "# Removed copies are not restored here: their originals are still on the Windows drive.",
                 "set -u", 'echo "Undoing RIVEN Repair changes…"']
        for path in reversed(self.created):
            lines.append(f"[ -L {shlex.quote(path)} ] && rm -f {shlex.quote(path)}")
        for cmd in self.rollback_cmds:
            lines.append(cmd)
        for orig, copy in self.backups:
            if copy and os.path.isdir(copy) and not os.path.islink(copy):
                lines.append(f"[ -e {shlex.quote(orig)} ] || cp -a {shlex.quote(copy)} {shlex.quote(orig)}")
            elif copy:
                lines.append(f"cp -a {shlex.quote(copy)} {shlex.quote(orig)}")
            else:
                lines.append(f"rm -f {shlex.quote(orig)}   # did not exist before")
        lines += ["systemctl daemon-reload 2>/dev/null || true", 'echo "Done. Packages installed by the repair stay; '
                  f'remove them with: apt-get remove $(cat {shlex.quote(self.bdir)}/installed-packages.txt 2>/dev/null)"']
        with open(os.path.join(self.bdir, "rollback.sh"), "w") as f:
            f.write("\n".join(lines) + "\n")
        os.chmod(os.path.join(self.bdir, "rollback.sh"), 0o700)
        with open(os.path.join(self.bdir, "backup-list.txt"), "w") as f:
            for orig, copy in self.backups:
                f.write(f"{orig}\t{copy or '(new file)'}\n")

    def chown_user(self, path):
        try:
            os.lchown(path, self.uid, self.gid)
        except OSError:
            pass

    def step(self, name, fn, *args):
        """One step failing must not stop the others or the report."""
        try:
            return fn(*args)
        except Exception as e:      # noqa: BLE001
            import traceback
            self.report.append(section(f"ERROR in step '{name}'", traceback.format_exc()))
            self.out.log(f"step '{name}' failed: {e}")
            self.summary.append(f"Step '{name}' failed (details in the report).")
            try:
                self.write_rollback()
            except OSError:
                pass
            return None

    # ---------------------------------------------------------------- main
    def run(self):
        a = self.a
        signal.signal(signal.SIGHUP, signal.SIG_IGN)     # closing the terminal must not stop dpkg half-way
        signal.signal(signal.SIGPIPE, signal.SIG_IGN)
        if os.geteuid() != 0:
            self.out.send({"type": "done", "text": "The repair worker must run as root (pkexec or sudo)."})
            return 2
        user = a.user or os.environ.get("SUDO_USER") or ""
        if not user and os.environ.get("PKEXEC_UID"):
            user = pwd.getpwuid(int(os.environ["PKEXEC_UID"])).pw_name
        try:
            pw = pwd.getpwnam(user)
        except KeyError:
            self.out.send({"type": "done", "text": f"Unknown RIVEN account {user!r} (use --user NAME)."})
            return 2
        self.user, self.uid, self.gid, self.home = pw.pw_name, pw.pw_uid, pw.pw_gid, (a.home or pw.pw_dir)
        self.report.append(f"RIVEN Repair report {self.stamp}\nkit: {a.kit}\naccount: {self.user} ({self.uid}:{self.gid}) home {self.home}\n"
                           f"options: {' '.join(passthrough(a)) or '(none)'}\n")
        self.out.stage("Looking at the system", 2)
        self.step("facts", self.facts_before)
        win_home, win_dev = self.step("windows", self.find_windows) or (None, None)
        if not a.skip_cleanup:
            if win_home:
                self.step("freeing space", self.cleanup, win_home)
            else:
                self.report.append(section("Freeing space", "skipped: Windows user folder not found"))
        if not a.skip_leftovers:
            self.step("leftovers", self.leftovers)
        if not a.skip_links:
            if win_home:
                self.step("Windows folders", self.links, win_home, win_dev)
            else:
                self.report.append(section("Windows folders", "skipped: Windows user folder not found"))
        if not a.skip_packages:
            self.step("packages", self.packages)
        if not a.skip_balance:
            self.step("balance", self.balance)
        self.out.stage("Writing the report", 95)
        self.step("facts after", self.facts_after)
        path = self.write_report()
        text = "\n".join(self.summary) or "Nothing needed changing."
        text += f"\n\nReport: {path}"
        if self.bdir:
            text += f"\nBackups and undo script: {self.bdir}"
        self.out.send({"type": "done", "text": text, "report": path})
        return 0

    # ---------------------------------------------------------------- facts
    def facts_before(self):
        self.df_before = shutil.disk_usage("/")
        rep = []
        rep.append(section("Versions", self._cat("/etc/os-release") + sh(["uname", "-a"])[1] +
                           sh(["dpkg-query", "-W", "-f", "${Package} ${Version}\n", "riven*", "linux-image*", "nvidia-driver*",
                               "network-manager", "wpasupplicant", "vlc", "flameshot"])[1]))
        rep.append(section("Disk before", sh(["df", "-h", "/", "/home"])[1]))
        self.report += rep

    def facts_after(self):
        rep = [section("Disk after", sh(["df", "-h", "/", "/home"])[1] + sh(["btrfs", "filesystem", "usage", "-T", "/"])[1])]
        free_b, free_a = (self.df_before.free if self.df_before else 0), shutil.disk_usage("/").free
        rep.append(f"free before {L.human(free_b)}, after {L.human(free_a)} (gained {L.human(free_a - free_b)})\n")
        sh(["nmcli", "device", "wifi", "rescan"], timeout=15)
        time.sleep(3)
        for title, cmd in [("nmcli device", ["nmcli", "device"]),
                           ("rfkill list", ["rfkill", "list"]),
                           ("Wi-Fi networks seen", ["nmcli", "-f", "IN-USE,SSID,SIGNAL,SECURITY,DEVICE", "dev", "wifi"]),
                           ("Saved connections (names only)", ["nmcli", "-f", "NAME,TYPE,DEVICE,AUTOCONNECT", "connection", "show"]),
                           ("Links", ["ip", "-br", "link"]),
                           ("iw dev", ["iw", "dev"]),
                           ("Failed units", ["systemctl", "--failed", "--no-pager"]),
                           ("NetworkManager / wpa_supplicant journal (last 200 lines)",
                            ["journalctl", "-u", "NetworkManager", "-u", "wpa_supplicant", "-n", "200", "--no-pager", "-o", "short-iso"]),
                           ("Mounts of the Windows drive", ["findmnt", "-t", "ntfs3,ntfs,fuseblk", "-o", "TARGET,SOURCE,FSTYPE,OPTIONS"])]:
            rep.append(section(title, L.redact(sh(cmd, timeout=30)[1])))
        self.report += rep

    @staticmethod
    def _cat(p):
        try:
            with open(p) as f:
                return f.read()
        except OSError as e:
            return f"{p}: {e.strerror}\n"

    # ---------------------------------------------------------------- Windows drive
    def find_windows(self):
        a = self.a
        if a.windows_home:
            home = a.windows_home if os.path.isdir(a.windows_home) else None
        else:
            root = a.windows_root
            if not root:
                rc, o = sh(["findmnt", "-n", "-o", "TARGET", "-T", a.kit])
                root = o.strip().splitlines()[0] if rc == 0 and o.strip() else ""
            home = L.find_windows_home(root, self.user) if root else None
        dev = None
        if home:
            rc, o = sh(["findmnt", "-n", "-o", "SOURCE,FSTYPE,TARGET", "-T", home])
            f = o.split()
            if rc == 0 and len(f) >= 3 and f[1] in ("ntfs3", "ntfs", "fuseblk"):
                src = re.sub(r"\[.*\]$", "", f[0])
                uuid = sh(["blkid", "-s", "UUID", "-o", "value", src])[1].strip()
                dev = {"source": src, "fstype": f[1], "target": f[2], "uuid": uuid,
                       "rel": os.path.relpath(home, f[2])}
        self.report.append(section("Windows drive", f"Windows user folder: {home or 'NOT FOUND'}\n"
                                   f"partition: {dev or 'not an NTFS partition (test folder?)'}"))
        if home:
            self.out.log(f"Windows user folder: {home}")
        else:
            self.out.log("Windows user folder not found (use --windows-root DIR)")
        return home, dev

    # ---------------------------------------------------------------- 2. free space
    def cleanup(self, win_home):
        a, out = self.a, self.out
        L.REQUIRE_OTHER_FS = not a.allow_same_filesystem
        pairs = L.folder_pairs(self.home, win_home)
        rep = [f"compare mode: {a.compare}", "folders: " + ", ".join(f"{r} <-> {w}" for _, r, w in pairs)]
        if not pairs:
            self.report.append(section("Freeing space", "\n".join(rep + ["no Move folders on both sides"])))
            return
        out.stage("Finding copies of Windows files", 5)
        total = 0
        for _, r, _ in pairs:
            for dp, dn, fn in os.walk(r):
                for n in fn:
                    try:
                        total += os.lstat(os.path.join(dp, n)).st_size
                    except OSError:
                        pass
        done = [0]

        def prog(n):
            done[0] += n
            out.progress(5 + 40 * done[0] / max(total, 1), f"Comparing with Windows… {L.human(done[0])} of {L.human(total)}")
        plan = L.scan(pairs, a.compare, prog)
        out.log(f"{len(plan.remove)} files ({L.human(plan.remove_bytes)}) are exact copies of Windows files; "
                f"{len(plan.keep)} files ({L.human(plan.keep_bytes)}) differ or exist only on RIVEN and are kept")
        rep.append(f"matching copies: {len(plan.remove)} files, {L.human(plan.remove_bytes)}")
        rep.append(f"kept: {len(plan.keep)} files, {L.human(plan.keep_bytes)}")
        kept_by = {}
        for e in plan.keep:
            kept_by.setdefault(e.reason, [0, 0])
            kept_by[e.reason][0] += 1; kept_by[e.reason][1] += e.size
        rep += [f"  kept because {k}: {v[0]} files, {L.human(v[1])}" for k, v in sorted(kept_by.items())]
        rep += [f"  scan problem: {x}" for x in plan.errors[:50]]
        if not plan.remove:
            self.report.append(section("Freeing space", "\n".join(rep)))
            return
        bases = [r for _, r, _ in pairs]
        top = sorted(L.summarize(plan.remove, bases, 1).items(), key=lambda kv: -kv[1][1])[:8]
        lines = "\n".join(f"  • {os.path.relpath(k, self.home)}: {L.human(v[1])}" for k, v in top)
        q = (f"RIVEN has {len(plan.remove)} files ({L.human(plan.remove_bytes)}) that are exact copies of files "
             f"that are still on Windows:\n\n{lines}\n\nRemove these copies? You keep the originals on Windows and can open "
             f"them from 'Windows Desktop', 'Windows Documents', … in your home folder.\n"
             f"Files that differ or exist only on RIVEN ({L.human(plan.keep_bytes)}) are kept.")
        if a.dry_run:
            rep.append("dry run: nothing removed")
            self.report.append(section("Freeing space", "\n".join(rep)))
            self._deleted_list(plan.remove, plan.keep, dry=True)
            return
        if not out.ask("cleanup", q, f"Remove {L.human(plan.remove_bytes)}", "Keep everything", a.yes):
            rep.append("the owner chose to keep everything")
            self.report.append(section("Freeing space", "\n".join(rep)))
            self.summary.append("Copies: kept (you said no).")
            return
        out.stage(f"Removing {L.human(plan.remove_bytes)} of copies", 46)
        cnt = [0]

        def prog2(ent):
            cnt[0] += 1
            out.progress(46 + 14 * cnt[0] / len(plan.remove), f"Removing copies… {cnt[0]} of {len(plan.remove)}")
        deleted, failed, dirs = L.apply_plan(plan, prog2)
        freed = sum(e.size for e in deleted)
        rep.append(f"removed: {len(deleted)} files, {L.human(freed)}; {len(dirs)} emptied folders; {len(failed)} not removed")
        rep += [f"  not removed: {p}: {err}" for p, err in failed[:100]]
        rep.append("removed, by folder:")
        rep += [f"  {L.human(v[1]):>10}  {v[0]:>7} files  {k}" for k, v in
                sorted(L.summarize(deleted, bases, 2).items(), key=lambda kv: -kv[1][1])]
        self.report.append(section("Freeing space", "\n".join(rep)))
        self._deleted_list(deleted, plan.keep, dirs=dirs)
        self.summary.append(f"Removed {len(deleted)} copies of Windows files ({L.human(freed)}).")
        out.log(f"removed {len(deleted)} files ({L.human(freed)})")

    # ---------------------------------------------------------------- 2b. leftovers of the disk-full days
    def leftovers(self):
        sel = L.select_leftovers(self.home, "/var/lib/riven")
        if not sel:
            self.report.append(section("Disk-full leftovers", "none found"))
            return
        rep = [f"{len(sel)} broken leftovers (0-byte or empty) moved to the backup folder:"]
        if self.a.dry_run:
            self.report.append(section("Disk-full leftovers", "\n".join(["dry run, would move:"] + [f"  {p}  ({w})" for p, w in sel])))
            return
        self.out.stage("Clearing broken leftovers of the disk-full days", 61)
        dst_root = os.path.join(self.ensure_bdir(), "leftovers")
        moved = 0
        for path, what in sel:
            dst = os.path.join(dst_root, path.lstrip("/"))
            try:
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if os.path.isdir(path) and not os.path.islink(path):
                    shutil.copytree(path, dst, symlinks=True)
                    shutil.rmtree(path)
                else:
                    shutil.move(path, dst)
                moved += 1
                self.backups.append((path, dst))
                rep.append(f"  {path}  ({what})")
            except OSError as e:
                rep.append(f"  NOT moved {path}: {e.strerror or e}")
        self.write_rollback()
        self.report.append(section("Disk-full leftovers", "\n".join(rep)))
        self.summary.append(f"Moved {moved} broken empty leftovers (shader cache, screen settings, state files) to the backup folder.")

    def _deleted_list(self, deleted, kept, dirs=(), dry=False):
        self.deleted_lines = [("WOULD REMOVE" if dry else "REMOVED") + "\tsize\tRIVEN path\tWindows original"]
        self.deleted_lines += [f"{'would remove' if dry else 'removed'}\t{e.size}\t{e.path}\t{e.other}" for e in deleted]
        self.deleted_lines += [f"removed folder\t0\t{d}\t" for d in dirs]
        self.deleted_lines += [f"kept ({e.reason})\t{e.size}\t{e.path}\t{e.other}" for e in kept]

    # ---------------------------------------------------------------- 4. Windows mount + links
    def links(self, win_home, dev):
        a, out = self.a, self.out
        out.stage("Adding the Windows folders", 62)
        rep = []
        if dev and dev.get("uuid"):
            # RIVEN Move's convention (riven-move-root link-mount): one marked fstab line, ntfs3 read-only automount
            # at /mnt/windows (or /mnt/windows-<id>). The same rules live in repairlib.fstab_add.
            with open("/etc/fstab") as f:
                old = f.read()
            try:
                new, mp, changed = L.fstab_add(old, dev["uuid"], self.uid, self.gid)
            except ValueError as e:
                rep.append(f"fstab: not changed ({e}); links point at the drive's current place")
                new, mp, changed = old, dev["target"], False
            self.mp = mp
            target_home = os.path.join(mp, dev["rel"])
            rep.append(f"fstab: {'line added' if changed else 'already set up (kept as it is)'} for {mp}")
            if not a.dry_run:
                if changed:
                    self.backup("/etc/fstab")
                    with open("/etc/.fstab.riven-repair.tmp", "w") as f:
                        f.write(new)
                    os.chmod("/etc/.fstab.riven-repair.tmp", 0o644)
                    os.replace("/etc/.fstab.riven-repair.tmp", "/etc/fstab")
                    rep.append("  " + L.fstab_line(dev["uuid"], mp, self.uid, self.gid))
                    self.rollback_cmds.append(f"mountpoint -q {shlex.quote(mp)} && umount {shlex.quote(mp)}")
                if mp.startswith(L.LINK_BASE) and not os.path.isdir(mp):
                    os.makedirs(mp, exist_ok=True)
                    self.rollback_cmds.append(f"rmdir {shlex.quote(mp)} 2>/dev/null")
                sh(["systemctl", "daemon-reload"])
                if mp != dev["target"] and not os.path.ismount(mp):
                    opts = sh(["findmnt", "-n", "-o", "OPTIONS", dev["target"]])[1].strip().split(",")
                    if "rw" in opts:
                        # File Explorer opened the drive read-write to start this kit; the kernel cannot mount the same
                        # partition read-only beside it, so share that mount read-only until the next start (from then
                        # on the fstab automount takes over).
                        rc, o = sh(["mount", "--bind", "-o", "ro", dev["target"], mp])
                        if rc == 0 and "ro" not in sh(["findmnt", "-n", "-o", "OPTIONS", mp])[1].strip().split(","):
                            sh(["mount", "-o", "remount,bind,ro", mp])
                    else:
                        unit = sh(["systemd-escape", "--path", "--suffix=automount", mp])[1].strip()
                        rc, o = sh(["systemctl", "start", unit]) if unit else (1, "no unit")
                        try:
                            os.listdir(mp)
                        except OSError as e:
                            o += f" {e}"
                    rep.append(f"open now: {'ok' if os.path.isdir(os.path.join(mp, dev['rel'])) else 'failed: ' + o.strip()[:300]}"
                               " (after the next restart it opens by itself, read-only)")
                self.write_rollback()
        else:
            target_home = win_home
            rep.append("fstab: skipped (the Windows folder is not on an NTFS partition: test folder); links point straight to it")
        if a.dry_run:
            rep.append(f"dry run: would link {L.LINK_FOLDERS} to {target_home}")
            self.report.append(section("Windows folders", "\n".join(rep)))
            return
        targets = L.link_targets(win_home)
        made = []
        for name, real in targets:
            link = os.path.join(self.home, name)
            tgt = os.path.join(target_home, os.path.basename(real))
            if os.path.lexists(link) and not os.path.islink(link):
                rep.append(f"link {link}: a file or folder with that name exists, left alone")
                continue
            if os.path.islink(link):
                if os.readlink(link) == tgt:
                    continue
                self.backup(link)
                os.unlink(link)
            os.symlink(tgt, link)
            self.chown_user(link)
            self.created.append(link)
            made.append(name)
            rep.append(f"link {link} -> {tgt}")
        places = os.path.join(self.home, ".local/share/user-places.xbel")
        try:
            with open(places, encoding="utf-8") as f:
                xbel = f.read()
        except OSError:
            xbel = ""
        ents = [(name, os.path.join(target_home, os.path.basename(real)),
                 L.ICONS.get(os.path.basename(real), "folder")) for name, real in targets]
        new, added = L.places_add(xbel, ents)
        if added:
            self.backup(places)
            os.makedirs(os.path.dirname(places), exist_ok=True)
            tmp = places + ".riven-repair.tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(new)
            self.chown_user(tmp)
            os.replace(tmp, places)
            rep.append("File Explorer places added: " + ", ".join(added))
        self.write_rollback()
        self.report.append(section("Windows folders", "\n".join(rep)))
        if made or added:
            self.summary.append("Added " + ", ".join(n for n, _ in targets) + " (read-only) to your home folder and File Explorer.")

    # ---------------------------------------------------------------- 5. packages
    def packages(self):
        a, out = self.a, self.out
        repo = os.path.join(a.kit, "repo")
        try:
            with open(os.path.join(repo, "kit.json")) as f:
                man = json.load(f)
        except (OSError, ValueError):
            self.report.append(section("Packages", "skipped: the kit has no package repository (repo/kit.json)"))
            return
        targets = man.get("targets") or []
        if not targets:
            self.report.append(section("Packages", "skipped: no packages in the kit"))
            return
        out.stage("Installing " + ", ".join(man.get("packages", targets)), 66)
        rep = [f"kit repository built {man.get('built', '?')}: {len(man.get('expected', {}))} .debs, "
               f"{L.human(man.get('bytes', 0))}; requested: {' '.join(targets)}"]
        need = int(man.get("installed_kb", 0)) * 1024 + 300 * L.MiB
        if shutil.disk_usage("/").free < need:
            rep.append(f"skipped: needs {L.human(need)} free on /, only {L.human(shutil.disk_usage('/').free)} free")
            self.report.append(section("Packages", "\n".join(rep)))
            self.summary.append("Programs: NOT installed (not enough free space).")
            return
        t = tempfile.mkdtemp(prefix="riven-repair-apt.", dir="/run" if os.path.isdir("/run") else None)
        try:
            os.symlink(os.path.abspath(repo), os.path.join(t, "repo"))
            for d in ("lists/partial", "cache/archives/partial"):
                os.makedirs(os.path.join(t, d))
            with open(os.path.join(t, "sources.list"), "w") as f:
                f.write(f"deb [trusted=yes] file:{t}/repo ./\n")
            opts = ["-o", f"Dir::Etc::sourcelist={t}/sources.list", "-o", "Dir::Etc::sourceparts=-",
                    "-o", f"Dir::State::Lists={t}/lists", "-o", f"Dir::Cache={t}/cache",
                    "-o", f"Dir::Cache::archives={t}/cache/archives", "-o", "APT::Get::List-Cleanup=0",
                    "-o", f"APT::Install-Recommends={'true' if man.get('recommends', True) else 'false'}",
                    "-o", "APT::Sandbox::User=root", "-o", "Acquire::Languages=none",
                    "-o", "Acquire::IndexTargets::deb::DEP-11::DefaultEnabled=false",
                    "-o", "Acquire::IndexTargets::deb::DEP-11-icons::DefaultEnabled=false",
                    "-o", "Acquire::IndexTargets::deb::DEP-11-icons-small::DefaultEnabled=false",
                    "-o", "Acquire::IndexTargets::deb::DEP-11-icons-hidpi::DefaultEnabled=false",
                    "-o", "Acquire::IndexTargets::deb::Contents-deb::DefaultEnabled=false"]
            env = dict(os.environ, DEBIAN_FRONTEND="noninteractive", LC_ALL="C.UTF-8")
            rc, o = sh(["apt-get", *opts, "update"], timeout=300, env=env)
            if rc != 0:
                rep.append("apt-get update of the kit repository failed:\n" + o[-3000:])
                self.report.append(section("Packages", "\n".join(rep)))
                self.summary.append("Programs: NOT installed (see report).")
                return
            rc, o = sh(["apt-get", *opts, "-s", "-q", "install", *targets], timeout=300, env=env)
            sim = L.parse_sim(o)
            problems = ([f"simulation failed:\n{o[-3000:]}"] if rc != 0 else
                        L.check_sim(sim, man.get("expected", {}), man.get("allow_kernel", False)))
            if not sim["install"] and rc == 0:
                rep.append("everything in the kit is already installed")
                self.report.append(section("Packages", "\n".join(rep)))
                self.summary.append("Programs: already installed.")
                return
            rep.append("plan: " + ", ".join(f"{n} {v[1]}" + (f" (was {v[0]})" if v[0] else "") for n, v in sorted(sim["install"].items())))
            if problems:
                rep.append("NOT installed, because the plan is not what the kit was built for:")
                rep += ["  " + p for p in problems]
                self.report.append(section("Packages", "\n".join(rep)))
                self.summary.append("Programs: NOT installed (safety check, see report).")
                return
            if a.dry_run:
                rep.append("dry run: not installed")
                self.report.append(section("Packages", "\n".join(rep)))
                return
            with open(os.path.join(self.ensure_bdir(), "installed-packages.txt"), "w") as f:
                f.write(" ".join(n for n, v in sorted(sim["install"].items()) if not v[0]) + "\n")
            n_total = len(sim["install"])
            cmd = ["apt-get", *opts, "-y", "-q", "-o", "Dpkg::Options::=--force-confdef", "-o", "Dpkg::Options::=--force-confold",
                   "-o", "Dpkg::Use-Pty=0", "install", *targets]
            p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env)
            tail, seen = [], 0
            for line in p.stdout:
                line = line.rstrip()
                tail = (tail + [line])[-400:]
                if line.startswith(("Unpacking ", "Setting up ")):
                    seen += 1
                    out.progress(66 + 24 * seen / max(2 * n_total, 1), line[:120], force=True)
            rc = p.wait()
            rep.append(f"apt-get install exit code {rc}")
            rep.append("apt output (last lines):\n" + "\n".join(tail[-120:]))
            _, v = sh(["dpkg-query", "-W", "-f", "${Package} ${Version} ${db:Status-Abbrev}\n", *targets])
            rep.append("installed now:\n" + v)
            self.summary.append(("Installed " if rc == 0 else "Installing FAILED for ") + ", ".join(man.get("packages", targets)) + ".")
        finally:
            shutil.rmtree(t, ignore_errors=True)
            self.report.append(section("Packages", "\n".join(rep)))

    # ---------------------------------------------------------------- balance
    def balance(self):
        rc, o = sh(["btrfs", "filesystem", "usage", "-b", "/"])
        m = re.search(r"Device unallocated:\s+(\d+)", o)
        if rc != 0 or not m:
            return
        unalloc = int(m.group(1))
        if unalloc >= 1024 * L.MiB or self.a.dry_run:
            self.report.append(section("btrfs balance", f"not needed (unallocated {L.human(unalloc)})"))
            return
        self.out.stage("Tidying the disk (btrfs balance, 1–2 minutes)", 92)
        rc, o = sh(["btrfs", "balance", "start", "-dusage=5", "/"], timeout=300)
        self.report.append(section("btrfs balance", f"unallocated before {L.human(unalloc)}; rc {rc}\n{o}"))

    # ---------------------------------------------------------------- 6. report
    def write_report(self):
        a = self.a
        text = "".join(x if x.endswith("\n") else x + "\n" for x in self.report)
        text += section("Summary", "\n".join(self.summary) or "nothing changed")
        if self.bdir:
            self.write_rollback()
            bl = "\n".join(f"{o}  ->  {c or '(did not exist; rollback deletes it)'}" for o, c in self.backups)
            text += section("Backups", f"folder: {self.bdir}\nundo: sudo bash {self.bdir}/rollback.sh\n{bl}")
        text += section("Log", "\n".join(self.out.log_lines))
        text = L.redact(text)
        name = f"repair-{self.stamp}.txt"
        dirs = [a.report_dir] if a.report_dir else [os.path.join(a.kit, "reports")]
        dirs.append(os.path.join(self.home, "riven-repair-reports"))
        for d in dirs:
            path = os.path.join(d, name)
            if self._try_write(d, name, text):
                return path
            mp = self.mp
            if mp.startswith(L.LINK_BASE) and d.startswith(mp + "/") and os.path.ismount(mp):
                # the kit is on the read-only Windows mount: open it for writing just for the report
                if sh(["mount", "-o", "remount,rw", mp])[0] == 0:
                    ok = self._try_write(d, name, text)
                    sh(["mount", "-o", "remount,ro", mp])
                    if ok:
                        return path
        return "(could not write the report anywhere)"

    def _try_write(self, d, name, text):
        try:
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, name), "w", encoding="utf-8") as f:
                f.write(text)
            if getattr(self, "deleted_lines", None):
                with open(os.path.join(d, name.replace(".txt", "-files.txt")), "w", encoding="utf-8") as f:
                    f.write("\n".join(self.deleted_lines) + "\n")
            if d.startswith(self.home):
                for p in (d, os.path.join(d, name)):
                    self.chown_user(p)
            return True
        except OSError:
            return False


def main(argv):
    a = parse(argv)
    a.kit = os.path.abspath(a.kit)
    if a.mode == "start":
        return start(a)
    return Worker(a).run()


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
