# shellcheck shell=bash
# RIVEN build system — the trixie SDK chroot (D-015).
#
# Desktop-track compilation (kernel .debs, RIVEN shell and apps) runs inside a
# Debian 13 chroot so the toolchain matches the target system: modules built
# later by DKMS on an installed RIVEN use the same gcc as the kernel.
#
# Requires root (mmdebstrap, chroot, bind mounts). From Windows use
#   .\build\riven-build.ps1 <stage>      (the wrapper runs desktop stages as root)
#
# Safety: $RIVEN_WORK is bind-mounted inside the SDK. Every mount is undone by
# sdk_umount (installed as an EXIT trap by sdk_enter); clean refuses to delete
# the SDK while anything is still mounted under it.

RIVEN_SDK="${RIVEN_SDK:-$RIVEN_WORK/sdk}"

require_root() {
  [[ $EUID -eq 0 ]] || die "this stage needs root (mmdebstrap/chroot). From Windows: .\\build\\riven-build.ps1 $*; in Linux: sudo -E build/riven-build $*"
}

# Package sources for the SDK and the RIVEN image. Signed indexes are verified
# by apt against debian-archive-keyring.
debian_sources() {
  local c="main contrib non-free non-free-firmware"
  printf '%s\n' \
    "deb $DEBIAN_MIRROR $DEBIAN_SUITE $c" \
    "deb $DEBIAN_MIRROR $DEBIAN_SUITE-updates $c" \
    "deb $DEBIAN_SECURITY $DEBIAN_SUITE-security $c" \
    "deb $DEBIAN_MIRROR $DEBIAN_SUITE-backports $c"
}

sdk_mounts() { findmnt -rn -o TARGET | awk -v p="$RIVEN_SDK/" 'index($0, p) == 1' | sort -r; }

sdk_umount() {
  local m
  while read -r m; do
    # findmnt -r escapes a space as \x20 ("Riven linux"); decode before unmounting.
    [[ -n "$m" ]] && umount -l "$(printf '%b' "$m")" 2>/dev/null || true
  done < <(sdk_mounts)
}

sdk_create() {
  require_root sdk
  if [[ -x "$RIVEN_SDK/usr/bin/apt-get" ]]; then ok "SDK present ($RIVEN_SDK)"; return 0; fi
  local srcs=()
  mapfile -t srcs < <(debian_sources)
  run_logged sdk-bootstrap mmdebstrap --variant=apt --include=ca-certificates \
    "$DEBIAN_SUITE" "$RIVEN_SDK" "${srcs[@]}"
  ok "SDK bootstrapped ($RIVEN_SDK)"
}

# sdk_enter — mount /proc /sys /dev, $RIVEN_WORK and the repo at identical
# paths inside the chroot, so paths printed by builds are valid on both sides.
sdk_enter() {
  require_root sdk
  [[ -x "$RIVEN_SDK/usr/bin/apt-get" ]] || sdk_create
  # One user of the SDK at a time (.superpowers/tools/sdk-run.sh takes the same lock): another user's
  # exit would unmount /proc under a running build.
  if [[ -z "${SDK_LOCKED:-}" ]]; then exec 8>"$RIVEN_WORK/.sdk.lock"; flock 8; export SDK_LOCKED=1; fi
  trap sdk_umount EXIT
  local d
  for d in proc sys dev dev/pts; do mkdir -p "$RIVEN_SDK/$d"; done
  mountpoint -q "$RIVEN_SDK/proc"    || mount -t proc proc "$RIVEN_SDK/proc"
  # rslave: unmounting these later must not propagate back and unmount the
  # host's /dev/pts or /sys/fs/cgroup (that breaks new WSL sessions).
  mountpoint -q "$RIVEN_SDK/sys"     || { mount --rbind /sys "$RIVEN_SDK/sys" && mount --make-rslave "$RIVEN_SDK/sys"; }
  mountpoint -q "$RIVEN_SDK/dev"     || { mount --rbind /dev "$RIVEN_SDK/dev" && mount --make-rslave "$RIVEN_SDK/dev"; }
  for d in "$RIVEN_SRC" "$RIVEN_STAGING" "$RIVEN_OUT" "$RIVEN_LOGS" "$RIVEN_ROOT"; do
    mkdir -p "$RIVEN_SDK$d"
    mountpoint -q "$RIVEN_SDK$d" || mount --bind "$d" "$RIVEN_SDK$d"
  done
  cp -f /etc/resolv.conf "$RIVEN_SDK/etc/resolv.conf" 2>/dev/null || true
}

# sdk_run <cmd...> — run a command inside the SDK with a clean environment.
sdk_run() {
  chroot "$RIVEN_SDK" /usr/bin/env -i \
    PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin \
    HOME=/root LC_ALL=C.UTF-8 TZ=UTC SOURCE_DATE_EPOCH="$SOURCE_DATE_EPOCH" \
    KBUILD_BUILD_TIMESTAMP="$KBUILD_BUILD_TIMESTAMP" KBUILD_BUILD_USER="$KBUILD_BUILD_USER" \
    KBUILD_BUILD_HOST="$KBUILD_BUILD_HOST" DEBIAN_FRONTEND=noninteractive "$@"
}

# sdk_apt <packages...> — install build dependencies into the SDK.
sdk_apt() {
  sdk_run apt-get update -qq
  sdk_run apt-get install -y -qq --no-install-recommends "$@"
}
