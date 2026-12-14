#!/usr/bin/env python3
"""Checks RIVEN's plain-English Calamares wording (D-036).
   check.py <calamares_en.ts> <calamares_en.qm> <lconvert>
1. the .qm holds every message of the .ts (read back with lconvert);
2. placeholders (%1, %2, ...) and & mnemonics match between source and translation;
3. the keys the automated install test presses still exist (Alt+N, Alt+I, Alt+C);
4. if Calamares is installed here, every source text occurs in its binaries."""
import glob
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

ts, qm, lconvert = sys.argv[1:4]
fail = []


def messages(path):
    out = []
    for c in ET.parse(path).getroot().findall("context"):
        name = c.find("name").text
        for m in c.findall("message"):
            com = m.find("comment")
            out.append((name, m.find("source").text, com.text if com is not None else None,
                        m.find("translation").text or ""))
    return out


src = messages(ts)
with tempfile.NamedTemporaryFile(suffix=".ts") as tmp:
    subprocess.run([lconvert, "-i", qm, "-o", tmp.name], check=True)
    back = {(c, s, k): t for (c, s, k, t) in messages(tmp.name)}
for (c, s, k, t) in src:
    # lrelease drops a disambiguation comment that is not needed; Qt then finds the
    # message by context + source alone (QTranslator retries without the comment).
    if back.get((c, s, k)) != t and back.get((c, s, None)) != t:
        near = [(kk, tt) for (cc, ss, kk), tt in back.items() if cc == c and ss == s]
        fail.append("not in the .qm as written: %s / %r (read back: %r)" % (c, s[:60], near))
    if sorted(set(re.findall(r"%\d", s))) != sorted(set(re.findall(r"%\d", t))):
        fail.append("placeholders differ: %s / %r" % (c, s[:60]))
    if s.replace("&&", "").count("&") != t.replace("&&", "").count("&"):
        fail.append("mnemonic count differs: %s / %r" % (c, s[:60]))

# Keys pressed by usr/lib/riven/tests/install-driver.
tr = {(c, s): t for (c, s, k, t) in src}
for (c, s, key) in [("Calamares::ViewManager", "&Next", "&N"), ("Calamares::ViewManager", "&Install", "&I"),
                    ("EncryptWidget", "En&crypt system", "&c")]:
    shown = tr.get((c, s), s)
    if key.lower() not in shown.lower():
        fail.append("install test key %s gone from %r" % (key, shown))

bins = glob.glob("/usr/lib/*/libcalamares*.so*") + glob.glob("/usr/lib/*/calamares/modules/*/*.so") \
    + glob.glob("/usr/lib/calamares/modules/*/*.so") + glob.glob("/usr/bin/calamares")
if bins:
    blob = b"".join(open(b, "rb").read() for b in bins)
    for (c, s, k, t) in src:
        if s.encode("utf-8") not in blob:
            fail.append("source text not found in Calamares' binaries: %s / %r" % (c, s[:70]))
    print("checked %d source texts against %d Calamares binaries" % (len(src), len(bins)))
else:
    print("Calamares not installed here: source texts not checked against its binaries")

for f in fail:
    print("FAIL", f)
print("%d messages, %s" % (len(src), "FAILED" if fail else "OK"))
sys.exit(1 if fail else 0)
