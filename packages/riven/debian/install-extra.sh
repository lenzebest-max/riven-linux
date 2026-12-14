#!/bin/bash
# RIVEN packaging helper (called from debian/rules): puts everything that is not built by
# CMake or desktop/assets/generate.sh into the staging root, with explicit modes.
#   install-extra.sh <debian/tmp>
set -euo pipefail
D="$1"
OVL=desktop/rootfs

# --- 1. the rootfs overlay (desktop/rootfs): every file, mode 0644 ---------------------------
while IFS= read -r -d '' f; do
  rel="${f#"$OVL"/}"
  install -D -m 0644 "$f" "$D/$rel"
done < <(find "$OVL" -type f -print0)
# Executables (the overlay lives on a Windows drive, so modes are set here, not in git).
for x in usr/bin/riven-install usr/bin/riven-report usr/bin/riven-save-report usr/sbin/riven-recovery \
         usr/lib/riven/riven-session usr/lib/riven/riven-session-start usr/lib/riven/riven-live-setup \
         usr/lib/riven/riven-display-defaults \
         usr/lib/riven/riven-terminal-seed usr/lib/riven/riven-app-seed usr/bin/riven-ascii usr/bin/riven-rice \
         usr/lib/riven/riven-wifi \
         usr/lib/riven/riven-desktop-probe usr/lib/riven/riven-report-system \
         usr/lib/riven/installer/install-bootloader-packages usr/lib/riven/installer/setup-snapshots \
         usr/lib/riven/installer/unsparse-boot-files usr/lib/riven/installer/keyboard-to-kde \
         usr/lib/riven/tests/install-driver usr/lib/riven/tests/installed-checks \
         usr/lib/riven/riven-scan usr/lib/riven/riven-tools usr/lib/riven/riven-lab usr/lib/riven/riven-security-watch \
         usr/lib/riven/riven-games usr/lib/riven/riven-privacy usr/lib/riven/riven-move usr/lib/riven/riven-move-root usr/lib/riven/riven-welcome-once usr/lib/riven/riven-system usr/lib/riven/riven-alarm-ring usr/lib/riven/riven-run-windows usr/lib/riven/riven-addons usr/lib/riven/riven-browser-policy usr/lib/riven/riven-settle usr/lib/riven/riven-space-watch usr/lib/riven/riven-auto-update \
         usr/lib/riven/riven-snip usr/lib/riven/riven-webapp \
         etc/grub.d/42_riven_snapshots etc/initramfs-tools/scripts/local-bottom/riven-snapshot; do
  [[ -f "$D/$x" ]] || { echo "install-extra: missing executable $x" >&2; exit 1; }
  chmod 0755 "$D/$x"
done
# Guard: a script in usr/lib/riven that is missing from the list above would ship non-executable.
for f in "$D"/usr/lib/riven/*; do
  if [[ -f "$f" && ! -x "$f" ]] && [[ "$(head -c 2 "$f")" == "#!" ]]; then
    echo "install-extra: $f starts with #! but is not in the executable list" >&2; exit 1
  fi
done

# --- 1b. RIVEN wrapper icons outside the shell (Alt+Tab switcher, Overview, title bars, KDE lists) ---
# KWin and the apps look up the real app's own icon name (org.kde.dolphin, kwrite, ...) in the icon theme.
# This overlay, first on XDG_DATA_DIRS (riven-session), answers those names (wrappers.json "themeIcons")
# with the RIVEN icon in every app-icon size folder of the Papirus themes; their index.theme still applies.
# A missing RIVEN icon leaves a dangling link, which icon lookups skip (the Papirus icon shows).
OVI="$D/usr/share/riven/overlay/icons"
python3 - "$OVL/usr/share/riven/apps/wrappers.json" <<'PY' | while read -r name icon; do
import json, sys
for w in json.load(open(sys.argv[1])):
    for n in w.get("themeIcons", []):
        print(n, w["icon"])
PY
  for theme in Papirus Papirus-Dark Papirus-Light; do
    for size in 16x16 22x22 24x24 32x32 42x42 48x48 64x64 84x84 96x96 128x128 16x16@2x 22x22@2x 24x24@2x 32x32@2x 48x48@2x 64x64@2x; do
      mkdir -p "$OVI/$theme/$size/apps"
      ln -sfn "/usr/share/icons/hicolor/scalable/apps/$icon.svg" "$OVI/$theme/$size/apps/$name.svg"
    done
  done
done
[[ -L "$OVI/Papirus-Dark/48x48/apps/org.kde.dolphin.svg" ]] || { echo "install-extra: wrapper icon overlay missing" >&2; exit 1; }

# --- 2. lock screen ----------------------------------------------------------------------------
# kscreenlocker 6.3's greeter loads the lock screen from a Plasma *shell* package (named by
# PLASMA_DEFAULT_SHELL, set in riven-session) and rejects packages below API version 2. The
# same QML is also installed as the look-and-feel package that kdeglobals names (D-031).
LNF=desktop/lookandfeel/org.riven.desktop
while IFS= read -r -d '' f; do
  install -D -m 0644 "$f" "$D/usr/share/plasma/look-and-feel/org.riven.desktop/${f#"$LNF"/}"
done < <(find "$LNF" -type f -print0)
SH="$D/usr/share/plasma/shells/org.riven.desktop"
install -D -m 0644 desktop/lookandfeel/org.riven.desktop.shell/metadata.json "$SH/metadata.json"
install -D -m 0644 "$LNF/contents/lockscreen/LockScreen.qml" "$SH/contents/lockscreen/LockScreen.qml"

# --- 3. Space Grotesk (fetched and verified by stage 45 into third_party/) ----------------
for f in third_party/space-grotesk/*.ttf third_party/space-grotesk/OFL.txt; do
  install -D -m 0644 "$f" "$D/usr/share/fonts/truetype/space-grotesk/$(basename "$f")"
done

# --- 4. GRUB theme fonts (GRUB reads only its own .pf2 bitmap fonts) ------------------------
G="$D/usr/share/grub/themes/riven"
inter="$(fc-match -f '%{file}' 'Inter:style=Regular')"
jbm="$(fc-match -f '%{file}' 'JetBrains Mono:style=Regular')"
[[ "$inter" == *Inter* && "$jbm" == *JetBrains* ]] || { echo "install-extra: theme fonts not found ($inter, $jbm)" >&2; exit 1; }
grub-mkfont -s 18 -o "$G/inter-18.pf2" "$inter"
grub-mkfont -s 12 -o "$G/jbm-12.pf2" "$jbm"
grub-mkfont -s 14 -o "$G/jbm-14.pf2" "$jbm"

# --- 4a. Store "Windows apps" catalog (checked online by desktop/store/check-catalog.mjs) -----
install -D -m 0644 desktop/store/windows-apps.json "$D/usr/share/riven/store/windows-apps.json"
install -D -m 0644 desktop/store/not-on-linux.json "$D/usr/share/riven/store/not-on-linux.json"

# --- 4b. installer branding: version from versions.env, not hard-coded -----------------------
B="$D/usr/share/calamares/branding/riven/branding.desc"
short="${RIVEN_VERSION%%-*}"; short="${short%.*}"            # 0.3.0-rc1 -> 0.3
sed -i -e "s/^    version:.*/    version:             $RIVEN_VERSION/" \
       -e "s/^    shortVersion:.*/    shortVersion:        $short/" \
       -e "s/^    versionedName:.*/    versionedName:       RIVEN Linux $short/" \
       -e "s/^    shortVersionedName:.*/    shortVersionedName:  RIVEN $short/" "$B"
grep -q "^    version: *$RIVEN_VERSION$" "$B" || { echo "install-extra: branding version not set" >&2; exit 1; }

# --- 5. identity (riven-base; base-files' copies are diverted in its preinst) --------------
cat > "$D/usr/lib/os-release" <<EOF
NAME="RIVEN Linux"
PRETTY_NAME="RIVEN Linux $RIVEN_VERSION ($RIVEN_CODENAME)"
ID=riven
ID_LIKE=debian
VERSION="$RIVEN_VERSION ($RIVEN_CODENAME)"
VERSION_ID="${RIVEN_VERSION%%.[0-9]-*}"
# Debian suite name: third-party apt sources (Steam, drivers) pick their suite from this.
VERSION_CODENAME=$DEBIAN_SUITE
DEBIAN_BASE=$DEBIAN_SUITE
ANSI_COLOR="38;2;168;121;255"
LOGO=riven
HOME_URL="https://example.invalid/riven"
EOF
chmod 0644 "$D/usr/lib/os-release"
# Console banner: agetty shows /etc/issue (base-files) and then every /etc/issue.d/*.issue.
mkdir -p "$D/etc/issue.d"
{ sed 's/^/  /' assets/branding/ascii/riven-banner.txt; printf '\n  RIVEN Linux %s · \\l\n\n' "$RIVEN_VERSION"; } > "$D/etc/issue.d/riven.issue"
chmod 0644 "$D/etc/issue.d/riven.issue"

# --- 6. repository key and apt source (riven-archive-keyring) -----------------------------
install -D -m 0644 packages/keys/riven-archive-keyring.pgp "$D/usr/share/keyrings/riven-archive-keyring.pgp"
mkdir -p "$D/etc/apt/sources.list.d"
{
  echo "# RIVEN package repository: RIVEN's kernel, desktop and tools (DECISIONS.md D-029)."
  echo "# Debian's own packages come from the Debian sources; this adds only RIVEN's."
  if [[ -n "$RIVEN_REPO_URL" ]]; then
    echo "Enabled: yes"
    echo "URIs: $RIVEN_REPO_URL"
  else
    echo "# Disabled: this build names no public repository address yet."
    echo "Enabled: no"
    echo "URIs: https://example.invalid/riven/apt"
  fi
  echo "Types: deb"
  echo "Suites: $RIVEN_REPO_SUITE"
  echo "Components: $RIVEN_REPO_COMPONENT"
  echo "Architectures: amd64"
  echo "Signed-By: /usr/share/keyrings/riven-archive-keyring.pgp"
} > "$D/etc/apt/sources.list.d/riven.sources"
chmod 0644 "$D/etc/apt/sources.list.d/riven.sources"
