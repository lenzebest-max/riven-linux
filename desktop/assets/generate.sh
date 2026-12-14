#!/usr/bin/env bash
# RIVEN build-time artwork and sound generator. Runs inside the SDK (stage 45).
#   generate.sh <destdir> <riven-shell build dir>
# Everything here is original: sounds are synthesised (sounds.py), boot, login and
# installer images are rendered from the RIVEN Leviathan mark (assets/branding/riven-mark*.svg)
# and the RIVEN wallpapers (assets/branding/wallpapers/).
set -euo pipefail
DEST="$1"
SHELLBUILD="$2"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
BRAND="$REPO/assets/branding"
ACCENT="#713BDE"

# --- Sounds (DESIGN_SYSTEM.md §7) ---------------------------------------------
mkdir -p "$DEST/usr/share/sounds/riven"
python3 "$HERE/sounds.py" "$DEST/usr/share/sounds/riven"

# --- Icon: the Leviathan mark on a graphite tile; 16 px uses the small variant (thicker body) --
for sz in 16 24 32 48 64 128 256; do
  mkdir -p "$DEST/usr/share/icons/hicolor/${sz}x${sz}/apps"
done
mkdir -p "$DEST/usr/share/icons/hicolor/scalable/apps" "$DEST/usr/share/pixmaps"
cp "$BRAND/riven-app-icon.svg" "$DEST/usr/share/icons/hicolor/scalable/apps/riven.svg"
for sz in 16 24 32 48 64 128 256; do
  src="$BRAND/riven-app-icon.svg"; [ "$sz" -le 16 ] && src="$BRAND/riven-mark-small.svg"
  rsvg-convert -w "$sz" -h "$sz" "$src" -o "$DEST/usr/share/icons/hicolor/${sz}x${sz}/apps/riven.png"
done
cp "$DEST/usr/share/icons/hicolor/256x256/apps/riven.png" "$DEST/usr/share/pixmaps/riven.png"

# --- RIVEN app icon family (gen-app-icons.mjs; committed output in app-icons/, the SDK has no Node) ---
# Scalable SVG for every size; 16 and 24 px PNGs come from the heavier small drawing.
APPICONS="$HERE/app-icons"
if command -v node >/dev/null 2>&1; then
  APPICONS="$(mktemp -d)"; node "$HERE/gen-app-icons.mjs" "$APPICONS" >/dev/null
fi
for f in "$APPICONS"/riven-*.svg; do
  n="$(basename "${f%.svg}")"; [[ "$n" == *-small ]] && continue
  cp "$f" "$DEST/usr/share/icons/hicolor/scalable/apps/$n.svg"
  for sz in 16 24; do
    rsvg-convert -w "$sz" -h "$sz" "$APPICONS/$n-small.svg" -o "$DEST/usr/share/icons/hicolor/${sz}x${sz}/apps/$n.png"
  done
done
[[ "$APPICONS" == "$HERE/app-icons" ]] || rm -rf "$APPICONS"
# Wallpapers: rendered to PNG here (rsvg supports the blur and grain filters; Qt's SVG renderer does not).
mkdir -p "$DEST/usr/share/riven/wallpapers"
for w in "$BRAND"/wallpapers/riven-*.svg; do
  rsvg-convert -w 2560 -h 1440 "$w" -o "$DEST/usr/share/riven/wallpapers/$(basename "${w%.svg}").png"
done

# --- Plymouth boot splash: the Leviathan mark fades in, violet glow, thin progress bar ------------
P="$DEST/usr/share/plymouth/themes/riven"
mkdir -p "$P"
cp "$HERE/plymouth/riven.plymouth" "$HERE/plymouth/riven.script" "$P/"
rsvg-convert -w 168 -h 168 "$BRAND/riven-mark.svg" -o "$P/mark.png"
rsvg-convert -h 22 "$BRAND/riven-wordmark.svg" -o "$P/wordmark.png"
python3 - "$P" "$ACCENT" <<'PY'
import subprocess, sys, os
out, accent = sys.argv[1], sys.argv[2]
def render(name, body, w, h):
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
    subprocess.run(["rsvg-convert", "-o", os.path.join(out, name)], input=s.encode(), check=True)
render("glow.png", f'<defs><radialGradient id="g"><stop offset="0" stop-color="{accent}" stop-opacity="0.30"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient></defs><circle cx="260" cy="260" r="260" fill="url(#g)"/>', 520, 520)
render("bar-bg.png", '<rect width="140" height="2" fill="#2E2D40"/>', 140, 2)
render("bar-fg.png", f'<rect width="140" height="2" fill="{accent}"/>', 140, 2)
render("entry.png", '<rect x="0.5" y="0.5" width="299" height="39" rx="10" fill="#171722" stroke="#2E2D40"/>', 300, 40)
render("bullet.png", '<circle cx="5" cy="5" r="4" fill="#E8E5F0"/>', 10, 10)
PY

# --- SDDM login theme -------------------------------------------------------------------------
T="$DEST/usr/share/sddm/themes/riven"
mkdir -p "$T"
cp -r "$HERE/sddm/." "$T/"
qsb=$(find "$SHELLBUILD" -name 'living.frag.qsb' | head -1)
[[ -n "$qsb" ]] || { echo "living.frag.qsb not found in $SHELLBUILD" >&2; exit 1; }
cp "$qsb" "$T/living.frag.qsb"
cp "$BRAND/riven-mark.svg" "$T/riven-mark.svg"
cp "$BRAND/riven-wordmark.svg" "$T/riven-wordmark.svg"
cp "$DEST/usr/share/sounds/riven/login.wav" "$T/greeter.wav" 2>/dev/null || true

# --- GRUB theme (installed systems and the ISO; .pf2 fonts: packages/riven/debian/install-extra.sh)
G="$DEST/usr/share/grub/themes/riven"
mkdir -p "$G"
cp "$HERE/grub/theme.txt" "$G/"
python3 "$HERE/grub/render.py" "$G" "$ACCENT"

# --- Installer branding images (Calamares; desktop/rootfs/usr/share/calamares/branding/riven) ---
CB="$DEST/usr/share/calamares/branding/riven"
mkdir -p "$CB"
rsvg-convert -w 256 -h 256 "$BRAND/riven-app-icon.svg" -o "$CB/logo.png"
python3 - "$CB" "$ACCENT" "$BRAND" <<'PY'
import subprocess, sys, os, re
out, accent, brand = sys.argv[1], sys.argv[2], sys.argv[3]
inner = lambda f: re.search(r"<svg[^>]*>(.*)</svg>", open(os.path.join(brand, f)).read(), re.S).group(1)
release = ".".join(os.environ.get("RIVEN_VERSION", "0.0").split("-")[0].split(".")[:2])  # 1.0.0-dev1 -> 1.0
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="760" height="360" viewBox="0 0 760 360">
<defs><radialGradient id="g" cx="0.78" cy="0.5" r="0.6"><stop offset="0" stop-color="{accent}" stop-opacity="0.32"/><stop offset="1" stop-color="{accent}" stop-opacity="0"/></radialGradient>
<linearGradient id="f" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#A879FF" stop-opacity="0"/><stop offset=".5" stop-color="#A879FF"/><stop offset="1" stop-color="#A879FF" stop-opacity="0"/></linearGradient></defs>
<rect width="760" height="360" fill="#09090F"/><rect width="760" height="360" fill="url(#g)"/>
<path d="M 0 330 L 760 40" stroke="url(#f)" stroke-width="1.5"/>
<g transform="translate(52 70) scale(1.35)">{inner("riven-mark.svg")}</g>
<g transform="translate(56 232) scale(1.6)">{inner("riven-wordmark.svg")}</g>
<text x="58" y="304" font-family="JetBrains Mono" font-size="13" letter-spacing="4" fill="#8C89A0">INSTALL · {release}</text>
</svg>'''
subprocess.run(["rsvg-convert", "-o", os.path.join(out, "welcome.png")], input=svg.encode(), check=True)
PY

echo "assets generated in $DEST"
