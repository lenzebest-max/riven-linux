#!/usr/bin/env bash
# Stage 20 — Stage-0 "smoke" initramfs.
#
# Temporary scaffolding: a static BusyBox userspace whose only job is to prove
# the kernel, boot chain, ISO and test harness work end-to-end.  The real RIVEN
# userspace (LFS + systemd) replaces it in Phase 1b; see base-system/README.md.
#
# Output: $RIVEN_OUT/initramfs-smoke.cpio.zst
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
ensure_dirs

fetch_verified "$BUSYBOX_URL" "$BUSYBOX_SHA256"
BBSRC="$RIVEN_SRC/busybox-$BUSYBOX_VERSION"
BBBUILD="$RIVEN_STAGING/busybox-build"
extract_once "$RIVEN_SOURCES/busybox-$BUSYBOX_VERSION.tar.bz2" "$BBSRC"

mkdir -p "$BBBUILD"
run_logged busybox-defconfig make -C "$BBSRC" O="$BBBUILD" defconfig
# Static binary (no libc in the initramfs). 'tc' does not build against
# current kernel headers (CBQ was removed upstream), so it is disabled.
sed -i \
  -e 's/^# CONFIG_STATIC is not set/CONFIG_STATIC=y/' \
  -e 's/^CONFIG_TC=y/# CONFIG_TC is not set/' \
  -e 's/^CONFIG_FEATURE_TC_INGRESS=y/# CONFIG_FEATURE_TC_INGRESS is not set/' \
  "$BBBUILD/.config"
run_logged busybox-oldconfig bash -c "yes '' | make -C '$BBSRC' O='$BBBUILD' oldconfig"
grep -q '^CONFIG_STATIC=y' "$BBBUILD/.config" || die "busybox: CONFIG_STATIC did not apply"
run_logged busybox-build make -C "$BBSRC" O="$BBBUILD" -j"$RIVEN_JOBS"
file "$BBBUILD/busybox" | grep -q 'statically linked' || die "busybox is not statically linked"

# --- Assemble the root tree -------------------------------------------------------
ROOT="$RIVEN_STAGING/smoke-root"
rm -rf "$ROOT"
mkdir -p "$ROOT"/{bin,sbin,etc/riven,proc,sys,dev,run,tmp,root,usr/bin,usr/sbin,usr/share/riven}
chmod 1777 "$ROOT/tmp"
install -m 0755 "$BBBUILD/busybox" "$ROOT/bin/busybox"
# Create applet symlinks relative to the root tree.
"$BBBUILD/busybox" --list-full | while read -r applet; do
  [[ "$applet" == "bin/busybox" ]] && continue
  mkdir -p "$ROOT/$(dirname "$applet")"
  ln -sf "/bin/busybox" "$ROOT/$applet"
done

SMOKE="$RIVEN_ROOT/base-system/smoke"
install -m 0755 "$SMOKE/init" "$ROOT/init"
install -m 0644 "$RIVEN_ROOT/assets/branding/ascii/riven-banner.txt" "$ROOT/usr/share/riven/banner.txt"
install -m 0644 "$SMOKE/etc/passwd" "$ROOT/etc/passwd"
install -m 0644 "$SMOKE/etc/group" "$ROOT/etc/group"
install -m 0644 "$SMOKE/etc/profile" "$ROOT/etc/profile"
cat > "$ROOT/etc/os-release" <<EOF
NAME="RIVEN Linux"
PRETTY_NAME="RIVEN Linux $RIVEN_VERSION ($RIVEN_CODENAME) — smoke image"
ID=riven
VERSION="$RIVEN_VERSION ($RIVEN_CODENAME)"
VERSION_ID=$RIVEN_VERSION
VERSION_CODENAME=$(echo "$RIVEN_CODENAME" | tr '[:upper:]' '[:lower:]')
VARIANT="Stage-0 smoke image"
VARIANT_ID=smoke
ANSI_COLOR="1;37"
HOME_URL="https://example.invalid/riven"
EOF
echo "$(cat "$RIVEN_OUT/kernel.release" 2>/dev/null || echo unknown)" > "$ROOT/etc/riven/kernel.release"

# --- Pack reproducibly: sorted entries, fixed owners and mtimes --------------------------
clamp_mtimes "$ROOT"
( cd "$ROOT" && find . -print0 | sort -z \
    | cpio --null --create --format=newc --reproducible --owner=0:0 --quiet ) \
  | zstd -19 -T1 -q -f -o "$RIVEN_OUT/initramfs-smoke.cpio.zst"
ok "initramfs -> $RIVEN_OUT/initramfs-smoke.cpio.zst ($(du -h "$RIVEN_OUT/initramfs-smoke.cpio.zst" | cut -f1))"
