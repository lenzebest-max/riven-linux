#!/usr/bin/env bash
# Stage 50 — desktop base root filesystem (D-015).
#
# Debian 13 packages from packages/riven-desktop.list, bootstrapped with
# mmdebstrap (signed indexes verified against debian-archive-keyring). The
# result is cached and only rebuilt when the package list or the Debian pins
# change; RIVEN's own files, kernel and users are added by stage 55.
#
# Output: $RIVEN_STAGING/desktop/base-rootfs, $RIVEN_OUT/riven-desktop-base.packages
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/sdk.sh"
require_root rootfs-desktop
ensure_dirs

LIST="$RIVEN_ROOT/packages/riven-desktop.list"
BASE="$RIVEN_STAGING/desktop/base-rootfs"
STAMP="$RIVEN_STAGING/desktop/base-rootfs.stamp"
mkdir -p "$RIVEN_STAGING/desktop"

mapfile -t pkgs < <(sed -e 's/#.*//' -e 's/[[:space:]]//g' "$LIST" | grep -v '^$')
key="$( { cat "$LIST"; echo "$DEBIAN_SUITE $DEBIAN_MIRROR $DEBIAN_SECURITY"; } | sha256sum | cut -c1-16)"
if [[ -f "$STAMP" && "$(cat "$STAMP")" == "$key" && -x "$BASE/usr/bin/apt-get" && "${RIVEN_FORCE_BASE:-0}" != 1 ]]; then
  ok "base rootfs up to date ($key, ${#pkgs[@]} packages listed)"
  exit 0
fi

findmnt -rn -o TARGET | grep -q "^$BASE/" && die "something is still mounted under $BASE"
rm -rf --one-file-system "$BASE" "$STAMP"
mapfile -t srcs < <(debian_sources)
log "bootstrapping ${#pkgs[@]} packages from Debian $DEBIAN_SUITE (amd64 + i386 multiarch, D-003a)"
# Recommends stay off for a lean image; the list names what RIVEN needs.
# i386 is registered now so Steam/Wine can be installed without re-bootstrapping.
run_logged desktop-bootstrap mmdebstrap \
  --mode=root --variant=apt --architectures=amd64,i386 \
  --components="main contrib non-free non-free-firmware" \
  --aptopt='Acquire::Retries "5"' \
  --include="$(IFS=,; echo "${pkgs[*]}")" \
  --essential-hook='echo "keyboard-configuration keyboard-configuration/layoutcode string us" | chroot "$1" debconf-set-selections' \
  "$DEBIAN_SUITE" "$BASE" "${srcs[@]}"

chroot "$BASE" dpkg-query -W -f='${Package}\t${Version}\t${Architecture}\n' | sort > "$RIVEN_OUT/riven-desktop-base.packages"
echo "$key" > "$STAMP"
ok "base rootfs: $(wc -l < "$RIVEN_OUT/riven-desktop-base.packages") packages, $(du -sh "$BASE" | cut -f1)"
