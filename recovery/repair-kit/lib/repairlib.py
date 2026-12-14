"""repairlib: the testable parts of RIVEN Repair (python3 standard library only).

  * find the RIVEN copies made by RIVEN Move that still match the Windows original, and remove them
  * the fstab line for the read-only Windows mount, File Explorer places, report redaction
  * parsing of `apt-get -s` output for the offline package step

Matching rule (decided 2026-12-12, see README.txt "How copies are matched"):
  a RIVEN file is removed only when
    - it is a regular file (never a symlink, device, socket...), and
    - the Windows file at the same relative path (under the same Move folder, e.g. ~/Desktop <-> C:\\Users\\Len\\Desktop)
      is also a regular file on a *different* filesystem (never the same file seen twice), and
    - the size is the same, and
    - the content is the same: "full" mode (default) compares every byte of both files;
      "fast" mode compares every byte of files up to 64 MiB, and for bigger files needs the same
      modification time (+-2 s) plus identical first 16 MiB, last 16 MiB and 16 spread 1 MiB samples.
  RIVEN Move keeps a name clash as "name (from Windows).ext" (or "(from Windows 2)"): such a name is also
  matched against the Windows "name.ext". Everything else is kept.
"""
import errno, os, re, stat, sys, urllib.parse
from dataclasses import dataclass, field

MiB = 1024 * 1024
FAST_LIMIT = 64 * MiB
EDGE = 16 * MiB
SAMPLES = 16
CHUNK = 1 * MiB

# Move's file folders (riven-move ITEMS "files.*"): Windows folder name -> XDG key on RIVEN (None = same name in home)
MOVE_FOLDERS = [("Desktop", "DESKTOP"), ("Documents", "DOCUMENTS"), ("Downloads", "DOWNLOAD"), ("Pictures", "PICTURES"),
                ("Music", "MUSIC"), ("Videos", "VIDEOS"), ("OneDrive", None)]
LINK_FOLDERS = ["Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos"]
# A copy lives on the RIVEN disk, the original on the Windows drive: two filesystems. Only tests (and a VM test with a
# fake Windows folder on the same disk: --allow-same-filesystem) turn this off. The same file seen twice is never a copy.
REQUIRE_OTHER_FS = True
CLASH_RE = re.compile(r"^(?P<stem>.*) \(from Windows(?: \d+)?\)(?P<suf>\.[^.]*)?$")


def human(n):
    n = float(n or 0)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if abs(n) < 1024 or unit == "TB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024


# ============================================================================== folders
def xdg_dirs(home):
    """XDG user dirs of a home folder (from ~/.config/user-dirs.dirs, else the defaults)."""
    d = {"DESKTOP": "Desktop", "DOCUMENTS": "Documents", "DOWNLOAD": "Downloads", "PICTURES": "Pictures",
         "MUSIC": "Music", "VIDEOS": "Videos"}
    out = {k: os.path.join(home, v) for k, v in d.items()}
    try:
        with open(os.path.join(home, ".config/user-dirs.dirs"), encoding="utf-8", errors="replace") as f:
            for line in f:
                m = re.match(r'\s*XDG_([A-Z]+)_DIR\s*=\s*"(.*)"\s*$', line)
                if m:
                    val = m.group(2).replace("$HOME", home)
                    if os.path.isabs(val):
                        out[m.group(1)] = val
    except OSError:
        pass
    return out


def folder_pairs(riven_home, win_home):
    """[(label, riven_dir, windows_dir)] for every Move folder that exists on both sides."""
    xdg = xdg_dirs(riven_home)
    pairs = []
    for name, key in MOVE_FOLDERS:
        r = xdg.get(key) if key else os.path.join(riven_home, name)
        w = os.path.join(win_home, name)
        if r and os.path.isdir(r) and not os.path.islink(r) and os.path.isdir(w) and not os.path.islink(w):
            if os.path.realpath(r) == os.path.realpath(riven_home):
                continue           # an XDG dir set to the home folder itself: never scan all of home
            pairs.append((name, r, w))
    return pairs


def find_windows_home(root, user_hint=""):
    """root may be a Windows drive (has Users/) or already a user folder (has Desktop or Documents)."""
    users = os.path.join(root, "Users")
    if os.path.isdir(users):
        skip = {"default", "default user", "public", "all users", "defaultuser0", "wdagutilityaccount"}
        cands = []
        try:
            for e in sorted(os.scandir(users), key=lambda e: e.name):
                if e.is_dir(follow_symlinks=False) and e.name.lower() not in skip:
                    cands.append(e.path)
        except OSError:
            cands = []
        for c in cands:
            if user_hint and os.path.basename(c).lower() == user_hint.lower():
                return c
        withdesk = [c for c in cands if os.path.isdir(os.path.join(c, "Desktop"))]
        if len(withdesk) == 1:
            return withdesk[0]
        return None
    if os.path.isdir(os.path.join(root, "Desktop")) or os.path.isdir(os.path.join(root, "Documents")):
        return root
    return None


# ============================================================================== content check
def _blocks_equal(fa, fb, offset, length):
    fa.seek(offset); fb.seek(offset)
    left = length
    while left > 0:
        n = min(CHUNK, left)
        a, b = fa.read(n), fb.read(n)
        if a != b:
            return False
        if not a:
            return True
        left -= len(a)
    return True


def same_content(a, b, mode="full", progress=None):
    """True when files a and b (paths) have the same size and content (see module doc for 'fast')."""
    try:
        sa, sb = os.lstat(a), os.lstat(b)
        if not (stat.S_ISREG(sa.st_mode) and stat.S_ISREG(sb.st_mode)):
            return False
        if os.path.samestat(sa, sb) or sa.st_size != sb.st_size:
            return False
        size = sa.st_size
        with open(a, "rb") as fa, open(b, "rb") as fb:
            if mode != "fast" or size <= FAST_LIMIT:
                done = 0
                while True:
                    ca, cb = fa.read(CHUNK), fb.read(CHUNK)
                    if ca != cb:
                        return False
                    if not ca:
                        return True
                    done += len(ca)
                    if progress:
                        progress(len(ca))
            if abs(sa.st_mtime - sb.st_mtime) > 2.0:
                return False
            spots = [(0, EDGE), (size - EDGE, EDGE)]
            span = size - 2 * EDGE - CHUNK
            for i in range(SAMPLES):
                spots.append((EDGE + (span * i) // max(SAMPLES - 1, 1), CHUNK))
            for off, ln in spots:
                if not _blocks_equal(fa, fb, off, ln):
                    return False
            if progress:
                progress(size)
            return True
    except OSError:
        return False


# ============================================================================== scan
@dataclass
class Entry:
    path: str           # the RIVEN file
    size: int
    other: str = ""     # the Windows file it matched (or was compared with)
    reason: str = ""    # why it is kept


@dataclass
class Plan:
    remove: list = field(default_factory=list)
    keep: list = field(default_factory=list)
    folders: list = field(default_factory=list)       # (label, riven_dir, windows_dir)
    errors: list = field(default_factory=list)

    @property
    def remove_bytes(self):
        return sum(e.size for e in self.remove)

    @property
    def keep_bytes(self):
        return sum(e.size for e in self.keep)


def _counterpart(win_dir, rel_parts):
    """Windows path for a RIVEN relative path; each part may carry Move's ' (from Windows)' clash suffix."""
    cur = win_dir
    for part in rel_parts:
        cand = os.path.join(cur, part)
        if os.path.lexists(cand):
            cur = cand
            continue
        m = CLASH_RE.match(part)
        if not m:
            return None
        cand = os.path.join(cur, m.group("stem") + (m.group("suf") or ""))
        if not os.path.lexists(cand):
            return None
        cur = cand
    return cur


def scan(pairs, mode="full", progress=None, compare=True):
    """Plan which RIVEN files are copies of Windows files. compare=False plans by size only (estimate)."""
    plan = Plan(folders=list(pairs))
    for label, rdir, wdir in pairs:
        try:
            if os.path.realpath(rdir) == os.path.realpath(wdir) or (
                    REQUIRE_OTHER_FS and os.stat(rdir).st_dev == os.stat(wdir).st_dev):
                plan.errors.append(f"{rdir}: same filesystem as {wdir}, not a copy; skipped")
                continue
        except OSError as e:
            plan.errors.append(f"{rdir}: {e.strerror}")
            continue
        _walk(rdir, wdir, [], plan, mode, progress, compare)
    return plan


def _walk(rdir, wdir, rel, plan, mode, progress, compare):
    here = os.path.join(rdir, *rel)
    try:
        entries = sorted(os.scandir(here), key=lambda e: e.name)
    except OSError as e:
        plan.errors.append(f"{here}: {e.strerror or e}")
        return
    for e in entries:
        parts = rel + [e.name]
        try:
            st = os.lstat(e.path)
        except OSError as ex:
            plan.errors.append(f"{e.path}: {ex.strerror or ex}")
            continue
        if stat.S_ISDIR(st.st_mode):
            _walk(rdir, wdir, parts, plan, mode, progress, compare)
            continue
        if not stat.S_ISREG(st.st_mode):
            plan.keep.append(Entry(e.path, 0 if stat.S_ISLNK(st.st_mode) else st.st_size, "",
                                   "link" if stat.S_ISLNK(st.st_mode) else "not a regular file"))
            continue
        other = _counterpart(wdir, parts)
        if not other:
            plan.keep.append(Entry(e.path, st.st_size, "", "only in RIVEN"))
            continue
        try:
            so = os.lstat(other)
        except OSError:
            plan.keep.append(Entry(e.path, st.st_size, other, "Windows file unreadable"))
            continue
        if not stat.S_ISREG(so.st_mode):
            plan.keep.append(Entry(e.path, st.st_size, other, "Windows side is not a regular file"))
        elif os.path.samestat(st, so) or (REQUIRE_OTHER_FS and st.st_dev == so.st_dev):
            plan.keep.append(Entry(e.path, st.st_size, other, "same filesystem as Windows path"))
        elif so.st_size != st.st_size:
            plan.keep.append(Entry(e.path, st.st_size, other, "different size"))
        elif not compare:
            plan.remove.append(Entry(e.path, st.st_size, other))
        elif same_content(e.path, other, mode, progress):
            plan.remove.append(Entry(e.path, st.st_size, other))
        else:
            plan.keep.append(Entry(e.path, st.st_size, other, "different content"))


# ============================================================================== removal
def _unlink(path):
    try:
        os.unlink(path)
    except OSError as e:
        if e.errno != errno.ENOSPC:
            raise
        # btrfs at 100 %: freeing the extents first lets the unlink through
        with open(path, "r+b") as f:
            f.truncate(0)
        os.unlink(path)


def apply_plan(plan, progress=None, recheck=True):
    """Delete plan.remove (each file re-checked by size/type first), then the folders this emptied.
    Returns (deleted [Entry], failed [(path, error)], removed_dirs [path])."""
    deleted, failed, touched = [], [], set()
    roots = {os.path.normpath(r) for _, r, _ in plan.folders}
    for ent in plan.remove:
        try:
            st, so = os.lstat(ent.path), os.lstat(ent.other)
            if recheck and (not stat.S_ISREG(st.st_mode) or not stat.S_ISREG(so.st_mode) or st.st_size != ent.size
                            or so.st_size != ent.size or os.path.samestat(st, so)):
                failed.append((ent.path, "changed since the check, kept"))
                continue
            _unlink(ent.path)
            deleted.append(ent)
            touched.add(os.path.dirname(ent.path))
            if progress:
                progress(ent)
        except OSError as e:
            failed.append((ent.path, e.strerror or str(e)))
    removed_dirs = []
    # deepest first: a folder goes only if it became empty through this run and still exists on Windows
    pending = sorted(touched, key=lambda p: p.count(os.sep), reverse=True)
    seen = set()
    while pending:
        d = pending.pop(0)
        if d in seen or os.path.normpath(d) in roots:
            continue
        seen.add(d)
        if not any(d.startswith(r + os.sep) for r in roots):
            continue
        try:
            if os.path.islink(d) or os.listdir(d):
                continue
            if not _dir_on_windows(plan, d):
                continue
            os.rmdir(d)
            removed_dirs.append(d)
            parent = os.path.dirname(d)
            pending.append(parent)
            pending.sort(key=lambda p: p.count(os.sep), reverse=True)
        except OSError:
            continue
    return deleted, failed, removed_dirs


def _dir_on_windows(plan, d):
    for _, rdir, wdir in plan.folders:
        r = os.path.normpath(rdir)
        if d.startswith(r + os.sep):
            rel = os.path.relpath(d, r).split(os.sep)
            w = _counterpart(wdir, rel)
            return bool(w) and os.path.isdir(w) and not os.path.islink(w)
    return False


def summarize(entries, base_dirs, depth=2):
    """{folder (up to `depth` levels below a Move folder): (files, bytes)} for a report."""
    out = {}
    for ent in entries:
        key = ent.path
        for b in base_dirs:
            b = os.path.normpath(b)
            if ent.path.startswith(b + os.sep):
                rel = os.path.relpath(ent.path, b).split(os.sep)
                key = os.path.join(b, *rel[:depth]) if len(rel) > depth else os.path.join(b, *rel[:-1]) or b
                break
        n, s = out.get(key, (0, 0))
        out[key] = (n + 1, s + ent.size)
    return out


# ============================================================================== leftovers of the disk-full days
# The disk filled up 2026-12-09 19:58; until the repair, programs left 0-byte or empty files behind. Only those are
# selected (and moved to the backup folder, never deleted outright). A non-empty user file is never selected.
import datetime as _dt
LEFTOVER_FROM = _dt.datetime(2026, 12, 9).timestamp()          # local midnight before the disk filled up
LEFTOVER_TO = _dt.datetime(2026, 12, 13).timestamp()            # the repair kit was built after this window
FIREFOX_USER_DATA = ("places.sqlite", "favicons.sqlite", "logins.json", "key4.db", "cookies.sqlite", "formhistory.sqlite",
                     "cert9.db", "sessionstore.jsonlz4", "extensions.json", "storage", "bookmarkbackups", "sessionstore-backups")
PROFILE_RE = re.compile(r"^[a-z0-9]{8}\.[^/]+$")


def _zero_files(top):
    out = []
    if not os.path.isdir(top) or os.path.islink(top):
        return out
    for dp, dn, fn in os.walk(top):
        dn[:] = [d for d in dn if not os.path.islink(os.path.join(dp, d))]
        for n in fn:
            p = os.path.join(dp, n)
            try:
                st = os.lstat(p)
            except OSError:
                continue
            if stat.S_ISREG(st.st_mode) and st.st_size == 0:
                out.append(p)
    return out


def _has_user_data(profile):
    for dp, dn, fn in os.walk(profile):
        dn[:] = [d for d in dn if not os.path.islink(os.path.join(dp, d))]
        for n in fn + dn:
            if n in FIREFOX_USER_DATA:
                p = os.path.join(dp, n)
                if os.path.isdir(p):
                    if any(f for _, _, f in os.walk(p)):
                        return True
                elif os.path.getsize(p) > 0:
                    return True
    return False


def select_leftovers(home, var_lib="/var/lib/riven", window=None):
    """[(path, what)] of broken leftovers to move to the backup folder: 0-byte NVIDIA GL cache files, 0-byte
    kwinoutputconfig.json, 0-byte *.json state of RIVEN, and (when LibreWolf has no profiles.ini) 0-byte installs*.ini
    plus profile folders from the disk-full days without user data."""
    lo, hi = window or (LEFTOVER_FROM, LEFTOVER_TO)
    sel = []
    for top in (os.path.join(home, ".cache/nvidia"), os.path.join(home, ".nv/GLCache")):
        sel += [(p, "0-byte NVIDIA shader cache file") for p in _zero_files(top)]
    kw = os.path.join(home, ".config/kwinoutputconfig.json")
    if os.path.isfile(kw) and not os.path.islink(kw) and os.path.getsize(kw) == 0:
        sel.append((kw, "0-byte KWin screen settings (KWin writes them again)"))
    for top in (os.path.join(home, ".local/state/riven"), var_lib):
        sel += [(p, "0-byte RIVEN state file") for p in _zero_files(top) if p.endswith(".json")]
    lw = os.path.join(home, ".librewolf")
    pini = os.path.join(lw, "profiles.ini")
    pini_empty = os.path.isfile(pini) and not os.path.islink(pini) and os.path.getsize(pini) == 0
    if pini_empty:
        sel.append((pini, "0-byte LibreWolf profiles.ini"))
    if os.path.isdir(lw) and not os.path.islink(lw) and (pini_empty or not os.path.lexists(pini)):
        try:
            entries = sorted(os.scandir(lw), key=lambda e: e.name)
        except OSError:
            entries = []
        for e in entries:
            st = e.stat(follow_symlinks=False)
            if (e.name.startswith("installs") and e.name.endswith(".ini") and stat.S_ISREG(st.st_mode)
                    and st.st_size == 0):
                sel.append((e.path, "0-byte LibreWolf installs.ini"))
            elif (stat.S_ISDIR(st.st_mode) and PROFILE_RE.match(e.name) and lo <= st.st_mtime < hi
                  and not _has_user_data(e.path)):
                sel.append((e.path, "LibreWolf profile from the disk-full days without user data"))
    return sel


# ============================================================================== fstab, places, links
# Exactly RIVEN Move's convention (desktop/rootfs/usr/lib/riven/riven-move-root: LINK_BASE, LINK_MARK, link_options,
# fstab_with_link), so the kit and Move never write two lines for the same partition. Keep the two in step.
LINK_BASE = "/mnt/windows"
FSTAB_MARK = "# RIVEN Move: Windows, read-only, so linked folders keep working (riven-move-root link-mount)"


def link_options(uid, gid):
    return (f"ro,nofail,x-systemd.automount,x-systemd.idle-timeout=10min,x-systemd.device-timeout=10s,"
            f"uid={int(uid)},gid={int(gid)},dmask=022,fmask=133")


def fstab_line(uuid, mountpoint, uid, gid):
    return f"UUID={uuid} {mountpoint} ntfs3 {link_options(uid, gid)} 0 0"


def fstab_add(text, uuid, uid, gid):
    """-> (new text, mountpoint, changed). Same rules as riven-move-root fstab_with_link: a line already there for
    that partition under /mnt/windows* is kept as it is; else /mnt/windows (or /mnt/windows-<id> when taken).
    Raises ValueError like the helper."""
    if not re.fullmatch(r"[0-9A-Fa-f]{8,16}|[0-9A-Fa-f-]{36}", uuid or ""):
        raise ValueError("that partition has no usable id")
    used = {}
    for line in text.splitlines():
        f = line.split()
        if len(f) >= 2 and not f[0].startswith("#"):
            used[f[1]] = f[0]
            if f[0] == f"UUID={uuid}" and f[1].startswith(LINK_BASE):
                return text, f[1], False
    mp = LINK_BASE if LINK_BASE not in used else f"{LINK_BASE}-{uuid[:8].lower()}"
    if mp in used:
        raise ValueError(f"{mp} is already used in /etc/fstab")
    new = (text.rstrip("\n") + "\n" if text.strip() else "") + FSTAB_MARK + "\n" + fstab_line(uuid, mp, uid, gid) + "\n"
    return new, mp, True


def places_add(xbel, entries):
    """Add File Explorer places. entries: [(title, local path, icon)]. Returns (text, added titles)."""
    added = []
    blocks = []
    for i, (title, path, icon) in enumerate(entries):
        href = "file://" + urllib.parse.quote(path)
        if f'href="{href}"' in xbel:
            continue
        t = title.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        blocks.append(f' <bookmark href="{href}">\n  <title>{t}</title>\n  <info>\n'
                      f'   <metadata owner="http://freedesktop.org">\n    <bookmark:icon name="{icon}"/>\n   </metadata>\n'
                      f'   <metadata owner="http://www.kde.org">\n    <ID>riven-repair/{i}</ID>\n   </metadata>\n'
                      f'  </info>\n </bookmark>\n')
        added.append(title)
    if not blocks:
        return xbel, added
    if "</xbel>" not in xbel:
        xbel = ('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xbel>\n<xbel xmlns:bookmark="http://www.freedesktop.org/'
                'standards/desktop-bookmarks" xmlns:mime="http://www.freedesktop.org/standards/shared-mime-info" '
                'xmlns:kdepriv="http://www.kde.org/kdepriv">\n</xbel>\n')
    # after the last system place that is not a device/remote entry: simplest stable spot is before </xbel>
    idx = xbel.rfind("</xbel>")
    return xbel[:idx] + "".join(blocks) + xbel[idx:], added


ICONS = {"Desktop": "user-desktop", "Documents": "folder-documents", "Downloads": "folder-downloads",
         "Pictures": "folder-pictures", "Music": "folder-music", "Videos": "folder-videos"}


def link_targets(win_home_mounted):
    """[(name, target)] for the 'Windows <Folder>' links whose Windows folder exists."""
    out = []
    for f in LINK_FOLDERS:
        t = os.path.join(win_home_mounted, f)
        if os.path.isdir(t):
            out.append((f"Windows {f}", t))
    return out


# ============================================================================== report helpers
_SECRET = re.compile(r"(?i)\b(psk|passphrase|password|passwd|wep-key\d?|wep_key\d?|sae_password|secret|private-key-password|"
                     r"identity|pin)\b(\s*[=:]\s*|\s+)(\S+)")
_HEXKEY = re.compile(r"(?i)(PSK|PMK|PTK|GTK|KCK|KEK|TK)\s*(\(.*?\))?\s*-\s*hexdump.*$")


def redact(text):
    """Remove anything that looks like a Wi-Fi secret from report text."""
    out = []
    for line in text.splitlines():
        line = _HEXKEY.sub(r"\1 [hidden]", line)
        line = _SECRET.sub(lambda m: f"{m.group(1)}{m.group(2)}[hidden]", line)
        out.append(line)
    return "\n".join(out) + ("\n" if text.endswith("\n") else "")


# ============================================================================== apt simulation
_INST = re.compile(r"^Inst (\S+) (?:\[(\S+)\] )?\((\S+)")
_REMV = re.compile(r"^(?:Remv|Purg) (\S+)(?: \[(\S+)\])?")
BLOCKED = re.compile(r"^(nvidia|libnvidia|libcuda|libnvcuvid|libnvoptix|libegl-nvidia|libgles-nvidia|libglx-nvidia|"
                     r"firmware-nvidia|xserver-xorg-video-nvidia|linux-image|linux-headers|linux-kbuild|riven-kernel)")


def parse_sim(output):
    """apt-get -s output -> {"install": {name: (old or None, new)}, "remove": {name: old}}"""
    inst, remv = {}, {}
    for line in output.splitlines():
        m = _INST.match(line)
        if m:
            inst[m.group(1).split(":")[0] if m.group(1).endswith(":amd64") else m.group(1)] = (m.group(2), m.group(3))
            continue
        m = _REMV.match(line)
        if m:
            remv[m.group(1)] = m.group(2)
    return {"install": inst, "remove": remv}


def check_sim(sim, expected, allow_kernel=False):
    """Problems (list of str) of a simulated install against the kit manifest's expected {name: version}."""
    problems = []
    for name, old in sim["remove"].items():
        problems.append(f"would remove {name}")
    for name, (old, new) in sim["install"].items():
        if BLOCKED.match(name) and not (allow_kernel and name.startswith(("linux-", "riven-kernel"))):
            problems.append(f"would touch the driver/kernel package {name}")
        exp = expected.get(name)
        if exp is None:
            problems.append(f"{name} {new} is not in the kit")
        elif exp != new:
            problems.append(f"{name}: wants {new}, the kit has {exp}")
    return problems


if __name__ == "__main__":       # tiny CLI for the build pipeline and for estimates
    import json
    if len(sys.argv) >= 4 and sys.argv[1] == "estimate":
        rh, wh = sys.argv[2], sys.argv[3]
        pairs = folder_pairs(rh, wh)
        p = scan(pairs, compare=(len(sys.argv) > 4 and sys.argv[4] != "size-only"),
                 mode=sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] in ("full", "fast") else "full")
        print(json.dumps({"folders": pairs, "remove_files": len(p.remove), "remove_bytes": p.remove_bytes,
                          "keep_files": len(p.keep), "keep_bytes": p.keep_bytes, "errors": p.errors[:20],
                          "remove_by_folder": {k: v for k, v in sorted(summarize(p.remove, [r for _, r, _ in pairs], 1).items(),
                                                                         key=lambda kv: -kv[1][1])[:25]},
                          "keep_by_folder": {k: v for k, v in sorted(summarize(p.keep, [r for _, r, _ in pairs], 1).items(),
                                                                       key=lambda kv: -kv[1][1])[:25]}}, indent=1))
    else:
        print("usage: repairlib.py estimate RIVEN_HOME WINDOWS_HOME [full|fast|size-only]")
