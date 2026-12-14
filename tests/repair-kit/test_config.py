"""RIVEN Repair: fstab line, File Explorer places, report redaction, apt plan check."""
import os, sys
import xml.dom.minidom

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "recovery", "repair-kit", "lib"))
import repairlib as L  # noqa: E402

FSTAB = """# /etc/fstab
UUID=02cc3a54-8fb9-4772-91ca-ed541d18bd3a /              btrfs   subvol=/@,defaults 0 0
tmpfs /tmp tmpfs defaults 0 0
"""


def test_fstab_add_once_same_as_riven_move():
    new, mp, changed = L.fstab_add(FSTAB, "0A1B2C3D4E5F6789", 1000, 1001)
    assert changed and mp == "/mnt/windows" and new.startswith(FSTAB)
    mark, line = new.strip().splitlines()[-2:]
    assert mark == "# RIVEN Move: Windows, read-only, so linked folders keep working (riven-move-root link-mount)"
    assert line.split() == ["UUID=0A1B2C3D4E5F6789", "/mnt/windows", "ntfs3",
                            "ro,nofail,x-systemd.automount,x-systemd.idle-timeout=10min,x-systemd.device-timeout=10s,"
                            "uid=1000,gid=1001,dmask=022,fmask=133", "0", "0"]
    assert L.fstab_add(new, "0A1B2C3D4E5F6789", 1000, 1001) == (new, "/mnt/windows", False)


def test_fstab_matches_the_move_helper_source():
    """The kit writes exactly what riven-move-root link-mount writes (read from the helper's source)."""
    import re
    src = open(os.path.join(os.path.dirname(__file__), "..", "..", "desktop", "rootfs", "usr", "lib", "riven",
                            "riven-move-root"), encoding="utf-8").read()
    assert f'LINK_MARK = "{L.FSTAB_MARK}"' in src and f'LINK_BASE = "{L.LINK_BASE}"' in src
    ns = {}
    body = re.search(r"(def link_options\(uid, gid\):.*?)\n\n\ndef fstab_with_link\(text, uuid, uid, gid\):(.*?)\n\n\n", src, re.S)
    exec(body.group(1), ns)
    assert ns["link_options"](1000, 1001) == L.link_options(1000, 1001)
    ns.update(re=re, LINK_BASE=L.LINK_BASE, LINK_MARK=L.FSTAB_MARK)
    exec("def fstab_with_link(text, uuid, uid, gid):" + body.group(2), ns)
    for text in (FSTAB, "", FSTAB + "/dev/sdb1 /mnt/windows ext4 defaults 0 0\n"):
        new, mp = ns["fstab_with_link"](text, "0A1B2C3D4E5F6789", 1000, 1001)
        assert L.fstab_add(text, "0A1B2C3D4E5F6789", 1000, 1001)[:2] == (new, mp)


def test_fstab_respects_existing_entries():
    other = FSTAB + "UUID=0A1B2C3D4E5F6789 /mnt/windows-x ntfs3 ro 0 0\n"
    assert L.fstab_add(other, "0A1B2C3D4E5F6789", 1000, 1001) == (other, "/mnt/windows-x", False)
    taken = FSTAB + "/dev/sdb1 /mnt/windows ext4 defaults 0 0\n"
    new, mp, changed = L.fstab_add(taken, "0A1B2C3D4E5F6789", 1000, 1001)
    assert changed and mp == "/mnt/windows-0a1b2c3d"
    for bad in ("bad uuid; rm", "", "12"):
        try:
            L.fstab_add(FSTAB, bad, 1000, 1001)
            assert False, bad
        except ValueError:
            pass


SEED = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xbel>
<xbel xmlns:bookmark="http://www.freedesktop.org/standards/desktop-bookmarks" xmlns:mime="http://www.freedesktop.org/standards/shared-mime-info" xmlns:kdepriv="http://www.kde.org/kdepriv">
 <bookmark href="file:///home/len">
  <title>Home</title>
 </bookmark>
</xbel>
"""


def test_places_add_valid_and_idempotent():
    ents = [("Windows Desktop", "/mnt/windows/Users/Len/Desktop", "user-desktop"),
            ("Windows Documents", "/mnt/windows/Users/Len/Documents", "folder-documents")]
    new, added = L.places_add(SEED, ents)
    assert added == ["Windows Desktop", "Windows Documents"]
    doc = xml.dom.minidom.parseString(new.encode())
    hrefs = [b.getAttribute("href") for b in doc.getElementsByTagName("bookmark")]
    assert hrefs == ["file:///home/len", "file:///mnt/windows/Users/Len/Desktop", "file:///mnt/windows/Users/Len/Documents"]
    again, added2 = L.places_add(new, ents)
    assert again == new and added2 == []


def test_places_quotes_spaces_and_creates_file():
    new, added = L.places_add("", [("Windows <Pics> & co", "/mnt/win/Users/Len Smith/Pictures ä", "folder-pictures")])
    doc = xml.dom.minidom.parseString(new.encode())
    b = doc.getElementsByTagName("bookmark")[0]
    assert b.getAttribute("href") == "file:///mnt/win/Users/Len%20Smith/Pictures%20%C3%A4"
    assert b.getElementsByTagName("title")[0].firstChild.data == "Windows <Pics> & co"


def test_link_targets_only_existing(tmp_path):
    for d in ("Desktop", "Documents", "Music"):
        (tmp_path / d).mkdir()
    assert [n for n, _ in L.link_targets(str(tmp_path))] == ["Windows Desktop", "Windows Documents", "Windows Music"]


def test_redact_hides_secrets():
    text = ("802-11-wireless-security.psk:  hunter22secret\n"
            "wpa_supplicant[1]: wlp7s0: WPA: PSK - hexdump(len=32): 01 02 03\n"
            "psk=\"MyWifiPass\"\nNM: device (wlx58): state change: config -> need-auth (reason 'none')\n"
            "password: abc123\n")
    out = L.redact(text)
    for secret in ("hunter22secret", "MyWifiPass", "abc123", "01 02 03"):
        assert secret not in out
    assert "state change: config -> need-auth" in out


SIM = """NOTE: This is only a simulation!
Inst libvlc5 (3.0.21-10 Debian:13.2/stable [amd64])
Inst vlc (3.0.21-10 Debian:13.2/stable [amd64])
Inst libfoo1:i386 [1.0-1] (1.0-2 file:/run/x/repo ./ [i386])
Conf vlc (3.0.21-10 Debian:13.2/stable [amd64])
"""


def test_parse_and_check_sim():
    sim = L.parse_sim(SIM)
    assert sim["install"] == {"libvlc5": (None, "3.0.21-10"), "vlc": (None, "3.0.21-10"), "libfoo1:i386": ("1.0-1", "1.0-2")}
    exp = {"libvlc5": "3.0.21-10", "vlc": "3.0.21-10", "libfoo1:i386": "1.0-2"}
    assert L.check_sim(sim, exp) == []
    assert L.check_sim(sim, {"vlc": "3.0.21-10", "libvlc5": "3.0.21-9", "libfoo1:i386": "1.0-2"}) == [
        "libvlc5: wants 3.0.21-10, the kit has 3.0.21-9"]
    bad = L.parse_sim("Remv riven-shell [1.0]\nInst nvidia-driver [620.70.10-1] (620.80-1 x)\n")
    probs = L.check_sim(bad, {"nvidia-driver": "620.80-1"})
    assert "would remove riven-shell" in probs and any("nvidia-driver" in p for p in probs)
    kern = L.parse_sim("Inst linux-image-6.18.59-riven1 [1] (2 x)\n")
    assert L.check_sim(kern, {"linux-image-6.18.59-riven1": "2"})
    assert L.check_sim(kern, {"linux-image-6.18.59-riven1": "2"}, allow_kernel=True) == []
