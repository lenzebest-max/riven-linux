#!/usr/bin/env bash
# RIVEN artwork (Plan 01, Task 4). Runs desktop/assets/generate.sh into a temp dir and
# checks the boot, login and icon output. Needs rsvg-convert + python3 (run in the SDK).
#   artwork-test.sh <riven-shell build dir containing living.frag.qsb>
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BUILD="${1:?riven-shell build dir}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
fail=0; ok() { echo "$1: ok"; }; bad() { echo "$1: FAIL $2"; fail=1; }
bash "$ROOT/desktop/assets/generate.sh" "$T" "$BUILD" >/dev/null 2>"$T.err" || { cat "$T.err"; echo "generate.sh failed"; exit 1; }
G="$T/usr/share/grub/themes/riven"; P="$T/usr/share/plymouth/themes/riven"; S="$T/usr/share/sddm/themes/riven"
cols=$( { grep -ohE '#[0-9A-Fa-f]{6}' "$G/theme.txt"; } | tr a-f A-F | sort -u | grep -vE '^#(09090F|171722|713BDE|A879FF|E8E5F0|8C89A0|B4B1C4|1F1F2C|2E2D40)$')
[ -z "$cols" ] && [ -s "$G/background.png" ] && ok grub_palette || bad grub_palette "off-palette: $cols"
if [ -f "$P/riven.plymouth" ] && [ -f "$P/riven.script" ] && [ -s "$P/mark.png" ] && ! grep -qiE 'ring-|node\.png|o[r]bit' "$P/riven.script"; then ok plymouth_fault; else bad plymouth_fault "missing mark.png or old ring code"; fi
grep -qx 'Name=RIVEN' "$S/metadata.desktop" && [ -s "$S/riven-mark.svg" ] && ok sddm_name || bad sddm_name ""
r=0; for sz in 16 512; do rsvg-convert -w $sz -h $sz "$ROOT/assets/branding/riven-mark.svg" -o "$T/m$sz.png" || r=1; done
grep -q 'fill-rule="evenodd"' "$ROOT/assets/branding/riven-mark.svg" && [ $r -eq 0 ] && ok mark_renders || bad mark_renders ""
# Leviathan: one evenodd path (no masks), and the shell draws exactly the same path data
mark_d() { grep -oE ' d="[^"]+"' "$1" | sed 's/^ d="//; s/"$//'; }
md=$(mark_d "$ROOT/assets/branding/riven-mark.svg"); sd=$(mark_d "$ROOT/assets/branding/riven-mark-small.svg")
[ "$(grep -o '<path' "$ROOT/assets/branding/riven-mark.svg" | wc -l)" -eq 1 ] && ! grep -q '<mask' "$ROOT/assets/branding/riven-mark.svg" \
  && grep -qF "pathFull: \"$md\"" "$ROOT/desktop/riven-shell/ui/RivenMark.qml" && grep -qF "pathSmall: \"$sd\"" "$ROOT/desktop/riven-shell/ui/RivenMark.qml" \
  && ok mark_single_path || bad mark_single_path "riven-mark.svg must be one path and match RivenMark.qml"
[ -s "$T/usr/share/icons/hicolor/16x16/apps/riven.png" ] && cmp -s "$ROOT/assets/branding/riven-mark-small.svg" "$ROOT/riven-concepts/brand/logos/riven-app-icon-16.svg" && ok small_icon || bad small_icon "16px icon must come from the small Leviathan variant"
cmp -s "$ROOT/assets/branding/ascii/riven-banner.txt" "$ROOT/riven-concepts/brand/logos/riven-terminal-banner.txt" \
  && [ "$(grep -c '█' "$ROOT/desktop/rootfs/usr/share/riven/terminal/riven-logo.txt")" -ge 15 ] && ok ascii_banner || bad ascii_banner "banner copies differ or fastfetch logo missing"
[ "$fail" -eq 0 ] && echo PASS || echo FAIL
exit "$fail"
