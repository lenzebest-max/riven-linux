"""RIVEN Repair: which RIVEN copies of Windows files get removed (recovery/repair-kit/lib/repairlib.py)."""
import os, sys, pytest

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "recovery", "repair-kit", "lib"))
import repairlib as L  # noqa: E402


def write(p, data=b"x", mtime=None):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "wb") as f:
        f.write(data if isinstance(data, bytes) else data.encode())
    if mtime is not None:
        os.utime(p, (mtime, mtime))
    return p


@pytest.fixture(autouse=True)
def one_filesystem(monkeypatch):
    # tmp_path holds both "disks": allow that, except where a test checks the guard itself
    monkeypatch.setattr(L, "REQUIRE_OTHER_FS", False)


@pytest.fixture
def homes(tmp_path):
    rh, wh = tmp_path / "riven" / "len", tmp_path / "win" / "Users" / "Len"
    for d in ("Desktop", "Documents", "Downloads", "Pictures", "Music", "Videos"):
        (rh / d).mkdir(parents=True)
        (wh / d).mkdir(parents=True)
    return str(rh), str(wh)


def plan_for(rh, wh, mode="full"):
    return L.scan(L.folder_pairs(rh, wh), mode)


def paths(entries):
    return sorted(e.path for e in entries)


def test_match_differ_only_in_riven(homes):
    rh, wh = homes
    same = write(f"{rh}/Desktop/notes.txt", "hello")
    write(f"{wh}/Desktop/notes.txt", "hello")
    diff = write(f"{rh}/Desktop/plan.txt", "hellO")          # same size, other content
    write(f"{wh}/Desktop/plan.txt", "hello")
    size = write(f"{rh}/Documents/a/b.txt", "longer text")
    write(f"{wh}/Documents/a/b.txt", "short")
    mine = write(f"{rh}/Documents/only-riven.txt", "new on RIVEN")
    p = plan_for(rh, wh)
    assert paths(p.remove) == [same]
    reasons = {e.path: e.reason for e in p.keep}
    assert reasons == {diff: "different content", size: "different size", mine: "only in RIVEN"}
    deleted, failed, dirs = L.apply_plan(p)
    assert [e.path for e in deleted] == [same] and not failed
    assert not os.path.exists(same) and os.path.exists(diff) and os.path.exists(size) and os.path.exists(mine)
    assert os.path.exists(f"{wh}/Desktop/notes.txt")          # the Windows original is never touched


def test_symlinks_are_never_removed_or_followed(homes, tmp_path):
    rh, wh = homes
    write(f"{wh}/Desktop/target.txt", "data")
    write(f"{rh}/Desktop/real.txt", "data")
    os.symlink(f"{rh}/Desktop/real.txt", f"{rh}/Desktop/target.txt")             # RIVEN-side link with a Windows twin
    outside = tmp_path / "elsewhere"
    write(str(outside / "inner.txt"), "same")
    write(f"{wh}/Desktop/linkdir/inner.txt", "same")
    os.symlink(str(outside), f"{rh}/Desktop/linkdir")                            # link to a folder: not descended
    write(f"{wh}/Desktop/real-elsewhere.txt", "zz")
    os.symlink(f"{wh}/Desktop/real-elsewhere.txt", f"{wh}/Desktop/winlink.txt")   # Windows side is a link
    write(f"{rh}/Desktop/winlink.txt", "zz")
    p = plan_for(rh, wh)
    assert p.remove == []
    reasons = {os.path.basename(e.path): e.reason for e in p.keep}
    assert reasons["target.txt"] == "link" and reasons["linkdir"] == "link"
    assert reasons["winlink.txt"] == "Windows side is not a regular file"
    assert reasons["real.txt"] == "only in RIVEN"
    L.apply_plan(p)
    assert os.path.islink(f"{rh}/Desktop/target.txt") and os.path.exists(outside / "inner.txt")


def test_names_with_spaces_and_unicode(homes):
    rh, wh = homes
    names = ["Emme — full project/model ä ö ü.bin", "My Games/Ünïcødé 日本語.txt", "a  b/  lead and trail  .txt",
             "Zeichen #&;'$`\"!.txt"]
    for n in names:
        write(f"{wh}/Documents/{n}", n * 3)
        write(f"{rh}/Documents/{n}", n * 3)
    p = plan_for(rh, wh)
    assert len(p.remove) == len(names) and not p.keep
    deleted, failed, dirs = L.apply_plan(p)
    assert len(deleted) == len(names) and not failed
    assert sorted(os.path.relpath(d, rh) for d in dirs) == sorted(
        ["Documents/Emme — full project", "Documents/My Games", "Documents/a  b"])
    assert os.path.isdir(f"{rh}/Documents")                   # the Move folder itself always stays


def test_clash_names_from_move(homes):
    rh, wh = homes
    write(f"{wh}/Desktop/report.pdf", "windows pdf")
    write(f"{rh}/Desktop/report.pdf", "riven's own pdf")
    clash = write(f"{rh}/Desktop/report (from Windows).pdf", "windows pdf")
    write(f"{wh}/Desktop/Taxes/2025.pdf", "tax")
    clash2 = write(f"{rh}/Desktop/Taxes (from Windows 2)/2025.pdf", "tax")
    p = plan_for(rh, wh)
    assert paths(p.remove) == sorted([clash, clash2])
    assert [e.reason for e in p.keep] == ["different size"]       # RIVEN's own report.pdf


def test_folders_only_go_when_emptied_and_on_windows(homes):
    rh, wh = homes
    write(f"{wh}/Desktop/proj/sub/a.txt", "a")
    write(f"{rh}/Desktop/proj/sub/a.txt", "a")
    os.makedirs(f"{rh}/Desktop/proj/empty-before")           # empty RIVEN folder: kept
    write(f"{wh}/Desktop/keep/x.txt", "x")
    write(f"{rh}/Desktop/keep/x.txt", "x")
    write(f"{rh}/Desktop/keep/mine.txt", "mine")
    p = plan_for(rh, wh)
    _, _, dirs = L.apply_plan(p)
    assert dirs == [f"{rh}/Desktop/proj/sub"]
    assert os.path.isdir(f"{rh}/Desktop/proj/empty-before") and os.path.isdir(f"{rh}/Desktop/keep")


def test_same_folder_on_both_sides_is_never_a_copy(tmp_path, monkeypatch):
    rh = tmp_path / "home"
    (rh / "Desktop").mkdir(parents=True)
    write(str(rh / "Desktop" / "a.txt"), "a")
    # a Windows home that IS the RIVEN home (bad --windows-root): nothing may be removed
    p = L.scan(L.folder_pairs(str(rh), str(rh)))
    assert p.remove == [] and p.errors
    assert os.path.exists(rh / "Desktop" / "a.txt")
    # a Windows folder linked into the RIVEN folder (same file twice) is never a copy either
    wh = tmp_path / "win"
    (wh / "Desktop").mkdir(parents=True)
    os.link(rh / "Desktop" / "a.txt", wh / "Desktop" / "a.txt")
    p = L.scan(L.folder_pairs(str(rh), str(wh)))
    assert p.remove == [] and p.keep[0].reason == "same filesystem as Windows path"
    # and with the real guard on, two folders on one filesystem are skipped as a whole
    monkeypatch.setattr(L, "REQUIRE_OTHER_FS", True)
    os.unlink(wh / "Desktop" / "a.txt")
    (wh / "Desktop" / "a.txt").write_text("a")
    p = L.scan(L.folder_pairs(str(rh), str(wh)))
    assert p.remove == [] and "same filesystem" in p.errors[0]


def test_changed_after_scan_is_kept(homes):
    rh, wh = homes
    f = write(f"{rh}/Desktop/a.txt", "abc")
    write(f"{wh}/Desktop/a.txt", "abc")
    p = plan_for(rh, wh)
    write(f, "abcd")                                          # grows between check and removal
    deleted, failed, _ = L.apply_plan(p)
    assert not deleted and failed and os.path.exists(f)


def test_fast_mode_big_files(homes, monkeypatch):
    rh, wh = homes
    monkeypatch.setattr(L, "FAST_LIMIT", 64)
    monkeypatch.setattr(L, "EDGE", 16)
    monkeypatch.setattr(L, "CHUNK", 4)
    big = bytes(range(256)) * 4
    t = 1_700_000_000
    a = write(f"{rh}/Videos/same.bin", big, t)
    write(f"{wh}/Videos/same.bin", big, t + 1)
    changed = bytearray(big); changed[-3] ^= 1                # tail differs: found by the last-16 check
    b = write(f"{rh}/Videos/tail.bin", bytes(changed), t)
    write(f"{wh}/Videos/tail.bin", big, t)
    c = write(f"{rh}/Videos/time.bin", big, t)
    write(f"{wh}/Videos/time.bin", big, t + 3600)             # same bytes, other mtime: kept in fast mode
    p = plan_for(rh, wh, "fast")
    assert paths(p.remove) == [a]
    assert sorted(e.path for e in p.keep) == sorted([b, c])
    assert paths(plan_for(rh, wh, "full").remove) == sorted([a, c])   # full mode ignores mtime


def test_xdg_dirs_and_onedrive(tmp_path):
    rh, wh = tmp_path / "r", tmp_path / "w"
    (rh / ".config").mkdir(parents=True)
    (rh / "Schreibtisch").mkdir()
    (rh / "OneDrive").mkdir()
    (wh / "Desktop").mkdir(parents=True)
    (wh / "OneDrive").mkdir()
    (rh / ".config" / "user-dirs.dirs").write_text('XDG_DESKTOP_DIR="$HOME/Schreibtisch"\nXDG_MUSIC_DIR="$HOME/"\n')
    pairs = L.folder_pairs(str(rh), str(wh))
    assert [(n, os.path.basename(r)) for n, r, _ in pairs] == [("Desktop", "Schreibtisch"), ("OneDrive", "OneDrive")]


def test_find_windows_home(tmp_path):
    for u in ("Public", "Default", "Len", "Other"):
        (tmp_path / "Users" / u / "Desktop").mkdir(parents=True)
    assert L.find_windows_home(str(tmp_path), "len") == str(tmp_path / "Users" / "Len")
    assert L.find_windows_home(str(tmp_path), "nobody") is None              # two candidates: no guessing
    assert L.find_windows_home(str(tmp_path / "Users" / "Len")) == str(tmp_path / "Users" / "Len")
    assert L.find_windows_home(str(tmp_path / "nothing")) is None
