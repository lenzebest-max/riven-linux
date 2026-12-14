#!/usr/bin/env bash
# RIVEN app icon family (premium round, Task 3). Runs desktop/assets/generate.sh into a temp dir and checks
# every wrapped app's icon: scalable SVG + 16/24 px PNGs, square tile, Qt-safe SVG, committed copy in sync.
# Needs rsvg-convert + python3 (run in the SDK); the sync check also needs node and is skipped without it.
#   app-icons-test.sh [--sheet out.png]   (--sheet also writes a preview: each icon at 256, 48, 16 and 16 x4)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SHEET=""; [ "${1:-}" = "--sheet" ] && SHEET="${2:?--sheet needs a path}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
fail=0; ok() { echo "$1: ok"; }; bad() { echo "$1: FAIL $2"; fail=1; }
mkdir -p "$T/build"; : > "$T/build/living.frag.qsb"   # generate.sh copies the login shader; a stub is enough here
bash "$ROOT/desktop/assets/generate.sh" "$T/out" "$T/build" >/dev/null 2>"$T/err" || { cat "$T/err"; echo "generate.sh failed"; exit 1; }
H="$T/out/usr/share/icons/hicolor"

APPS="notepad explorer photos paint calculator snipping player pdf archive code camera phone remote disks diskusage charmap cyberlab"
ICONS=""; for a in $APPS; do ICONS="$ICONS riven-$a"; done
W="$ROOT/desktop/rootfs/usr/share/riven/apps/wrappers.json"
if [ -f "$W" ]; then
  ICONS="$ICONS $(python3 -c 'import json,sys; print(" ".join(e["icon"] for e in json.load(open(sys.argv[1]))))' "$W")"
fi
ICONS=$(echo $ICONS | tr ' ' '\n' | sort -u)

miss=""; for i in $ICONS; do
  for f in "$H/scalable/apps/$i.svg" "$H/16x16/apps/$i.png" "$H/24x24/apps/$i.png"; do [ -s "$f" ] || miss="$miss ${f#$H/}"; done
done
[ -z "$miss" ] && ok "all_icons ($(echo $ICONS | wc -w))" || bad all_icons "missing:$miss"

sizes=$(python3 - "$H" $ICONS <<'PY'
import struct, sys
h, bad = sys.argv[1], []
for i in sys.argv[2:]:
    for s in (16, 24):
        p = f"{h}/{s}x{s}/apps/{i}.png"
        try:
            d = open(p, "rb").read(24)
            if struct.unpack(">II", d[16:24]) != (s, s): bad.append(p)
        except OSError: pass
print(" ".join(bad))
PY
)
[ -z "$sizes" ] && ok png_sizes || bad png_sizes "$sizes"

qt=""; sq=""
for f in "$H"/scalable/apps/riven-*.svg; do
  [ "$(basename "$f")" = riven.svg ] && continue
  grep -qE '<(filter|mask|text|image|clipPath|foreignObject)' "$f" && qt="$qt $(basename "$f")"
  grep -q '<rect width="96" height="96" fill="url(#t)"/>' "$f" || sq="$sq $(basename "$f")"
done
[ -z "$qt" ] && ok qt_safe_svg || bad qt_safe_svg "$qt"
[ -z "$sq" ] && ok square_tile || bad square_tile "$sq"

if command -v node >/dev/null 2>&1; then
  node "$ROOT/desktop/assets/gen-app-icons.mjs" "$T/fresh" >/dev/null
  diff -rq "$T/fresh" "$ROOT/desktop/assets/app-icons" >/dev/null && ok committed_in_sync || bad committed_in_sync "run: node desktop/assets/gen-app-icons.mjs desktop/assets/app-icons"
else
  echo "committed_in_sync: skipped (no node)"
fi

if [ -n "$SHEET" ]; then
  for i in $ICONS; do
    rsvg-convert -w 256 -h 256 "$H/scalable/apps/$i.svg" -o "$T/$i-256.png"
    rsvg-convert -w 48 -h 48 "$H/scalable/apps/$i.svg" -o "$T/$i-48.png"
  done
  python3 - "$T" "$H" "$SHEET" $ICONS <<'PY'
import base64, struct, subprocess, sys, zlib
t, h, out, icons = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
def decode(p):  # 8-bit RGB or RGBA, non-interlaced (cairo writes RGB when the image is opaque)
    d = open(p, "rb").read(); pos, idat, w = 8, b"", 0
    while pos < len(d):
        n, typ = struct.unpack(">I4s", d[pos:pos+8]); body = d[pos+8:pos+8+n]; pos += 12 + n
        if typ == b"IHDR": w, ht, _, ctype = struct.unpack(">IIBB", body[:10])
        elif typ == b"IDAT": idat += body
    bpp = 4 if ctype == 6 else 3
    raw, rows, prev, st = zlib.decompress(idat), [], bytearray(w * bpp), w * bpp + 1
    for y in range(ht):
        f, line = raw[y*st], bytearray(raw[y*st+1:(y+1)*st])
        for x in range(len(line)):
            a = line[x-bpp] if x >= bpp else 0; b = prev[x]; c = prev[x-bpp] if x >= bpp else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2*c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line); prev = line
    return w, ht, bpp, rows
def upscale(p, k):  # nearest neighbour, so the 16/24 px pixels stay visible
    w, ht, bpp, rows = decode(p); out = b""
    for r in rows:
        line = b"".join(bytes(r[x*bpp:(x+1)*bpp]) * k for x in range(w))
        out += (b"\0" + line) * k
    chunk = lambda typ, b: struct.pack(">I", len(b)) + typ + b + struct.pack(">I", zlib.crc32(typ + b))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w*k, ht*k, 8, 6 if bpp == 4 else 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(out)) + chunk(b"IEND", b"")
img = lambda data, x, y, s: f'<image x="{x}" y="{y}" width="{s}" height="{s}" href="data:image/png;base64,{base64.b64encode(data).decode()}"/>'
cols, cw, chh, m = 4, 372, 304, 24
rows_n = (len(icons) + cols - 1) // cols
W, Hh = m*2 + cols*cw, m*2 + rows_n*chh
body = [f'<rect width="{W}" height="{Hh}" fill="#09090F"/>']
for n, i in enumerate(icons):
    x, y = m + (n % cols)*cw, m + (n // cols)*chh
    body.append(img(open(f"{t}/{i}-256.png", "rb").read(), x, y, 256))
    body.append(img(open(f"{t}/{i}-48.png", "rb").read(), x + 272, y, 48))
    body.append(img(open(f"{h}/16x16/apps/{i}.png", "rb").read(), x + 272, y + 64, 16))
    body.append(img(upscale(f"{h}/16x16/apps/{i}.png", 4), x + 272, y + 96, 64))
    body.append(img(upscale(f"{h}/24x24/apps/{i}.png", 2), x + 272, y + 176, 48))
    body.append(f'<text x="{x}" y="{y + 280}" font-family="Inter" font-size="15" fill="#B4B1C4">{i}</text>')
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hh}">{"".join(body)}</svg>'
subprocess.run(["rsvg-convert", "-o", out], input=svg.encode(), check=True)
PY
  [ -s "$SHEET" ] && echo "sheet: $SHEET" || bad sheet "not written"
fi

[ "$fail" -eq 0 ] && echo PASS || echo FAIL
exit "$fail"
