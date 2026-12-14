"""RIVEN Repair: only 0-byte / empty leftovers of the disk-full days are selected (repairlib.select_leftovers)."""
import os, sys
import datetime

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "recovery", "repair-kit", "lib"))
import repairlib as L  # noqa: E402

DEC10 = datetime.datetime(2026, 12, 10, 12, 0).timestamp()
NOV01 = datetime.datetime(2026, 11, 1, 12, 0).timestamp()


def f(p, data=b"", mtime=None):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "wb") as fh:
        fh.write(data)
    if mtime:
        os.utime(p, (mtime, mtime))
    return str(p)


def d(p, mtime):
    os.makedirs(p, exist_ok=True)
    os.utime(p, (mtime, mtime))
    return str(p)


def test_only_empty_files_are_selected(tmp_path):
    h, var = tmp_path / "len", tmp_path / "varlib"
    gl = h / ".cache/nvidia/GLCache/aa/bb"
    z1, z2 = f(gl / "1.toc"), f(gl / "1.bin")
    good = f(gl / "2.bin", b"shader")
    nv0 = f(h / ".nv/GLCache/x/3.bin")
    f(h / ".nv/ComputeCache/0.bin")                              # not a GL cache: untouched
    kw = f(h / ".config/kwinoutputconfig.json")
    st0 = f(h / ".local/state/riven/security/miner-alerts.json")
    f(h / ".local/state/riven/apps-v1")                          # 0-byte marker by design: not JSON, kept
    f(h / ".local/state/riven/shell.log")                        # 0-byte log: kept
    f(h / ".local/state/riven/ok.json", b"{}")                   # non-empty JSON: kept
    var0 = f(var / "security/miner-alerts.json")
    os.symlink(z1, gl / "link.bin")                              # links are never selected
    sel = dict(L.select_leftovers(str(h), str(var)))
    assert sorted(sel) == sorted([z1, z2, nv0, kw, st0, var0])
    assert good not in sel


def test_nonempty_kwin_config_is_kept(tmp_path):
    h = tmp_path / "len"
    f(h / ".config/kwinoutputconfig.json", b"[{}]")
    assert L.select_leftovers(str(h), str(tmp_path / "none")) == []


def test_librewolf_profiles(tmp_path):
    h = tmp_path / "len"
    lw = h / ".librewolf"
    f(lw / "librewolf.overrides.cfg", b"pref")                   # RIVEN's own file: kept
    inst = f(lw / "installs.ini")
    f(lw / "installs-old.ini", b"[x]")                           # not empty: kept
    empty = d(lw / "abcd1234.default-default", DEC10)
    junk = f(lw / "abcd9999.default-release/prefs.js", b"user_pref", DEC10)
    os.utime(lw / "abcd9999.default-release", (DEC10, DEC10))
    data = f(lw / "zzzz1111.default-release/places.sqlite", b"SQLite", DEC10)
    os.utime(lw / "zzzz1111.default-release", (DEC10, DEC10))
    zero_places = f(lw / "yyyy2222.default/places.sqlite", b"", DEC10)
    os.utime(lw / "yyyy2222.default", (DEC10, DEC10))
    old = d(lw / "oldd0000.default", NOV01)                       # from before the disk-full days: kept
    f(lw / "logn3333.default/logins.json", b"{\"logins\":[1]}")
    os.utime(lw / "logn3333.default", (DEC10, DEC10))
    sel = dict(L.select_leftovers(str(h), str(tmp_path / "none")))
    assert sorted(sel) == sorted([inst, empty, os.path.dirname(junk), os.path.dirname(zero_places)])
    assert os.path.dirname(data) not in sel and old not in sel


def test_librewolf_with_profiles_ini_is_left_alone(tmp_path):
    h = tmp_path / "len"
    lw = h / ".librewolf"
    f(lw / "profiles.ini", b"[Profile0]\nPath=abcd1234.default\n")
    f(lw / "installs.ini")
    d(lw / "abcd1234.default", DEC10)
    assert L.select_leftovers(str(h), str(tmp_path / "none")) == []


def test_librewolf_zero_byte_profiles_ini(tmp_path):
    h = tmp_path / "len"
    lw = h / ".librewolf"
    pini = f(lw / "profiles.ini")
    prof = d(lw / "abcd1234.default", DEC10)
    assert sorted(dict(L.select_leftovers(str(h), str(tmp_path / "none")))) == sorted([pini, prof])
