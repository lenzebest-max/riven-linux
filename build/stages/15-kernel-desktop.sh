#!/usr/bin/env bash
# Stage 15 — RIVEN desktop kernel (D-018), built inside the trixie SDK.
#
# Same pinned 6.18 source as the smoke kernel; config = Debian 13's
# hardware-complete config + riven-x86_64.fragment + riven-desktop.fragment,
# every fragment line verified. Packaged with `make bindeb-pkg` so the image,
# DKMS (headers) and future updates all use ordinary .debs.
#
# Release naming (D-030): <version>-riven<ABI>, e.g. 6.18.59-riven1, so a new kernel installs
# next to the running one. Metapackages linux-image-riven / linux-headers-riven always
# depend on the newest ABI; apt upgrades follow them.
#
# Output: $RIVEN_OUT/kernel-desktop/linux-{image,headers}-<release>_*.deb + metapackages
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/sdk.sh"
ensure_dirs
sdk_enter

fetch_verified "$KERNEL_URL" "$KERNEL_SHA256"
KSRC="$RIVEN_SRC/linux-$KERNEL_VERSION"
extract_once "$RIVEN_SOURCES/linux-$KERNEL_VERSION.tar.xz" "$KSRC"
KBUILD="$RIVEN_STAGING/kernel-desktop/build"
DEBOUT="$RIVEN_OUT/kernel-desktop"
mkdir -p "$KBUILD" "$DEBOUT"

run_logged kdesk-sdk-deps sdk_apt build-essential bc bison flex libelf-dev libssl-dev \
  dwarves cpio kmod rsync dpkg-dev debhelper python3 zstd xz-utils libdw-dev

install -m 0644 "$RIVEN_ROOT/$KERNEL_DESKTOP_BASE_CONFIG" "$KBUILD/.config"
install -m 0644 "$RIVEN_ROOT/kernel/config/riven-x86_64.fragment" "$KBUILD/riven.fragment"
install -m 0644 "$RIVEN_ROOT/kernel/config/riven-desktop.fragment" "$KBUILD/riven-desktop.fragment"
run_logged kdesk-merge-config sdk_run "$KSRC/scripts/kconfig/merge_config.sh" -m -O "$KBUILD" \
  "$KBUILD/.config" "$KBUILD/riven.fragment" "$KBUILD/riven-desktop.fragment"
run_logged kdesk-olddefconfig sdk_run make -C "$KSRC" O="$KBUILD" ARCH=x86_64 olddefconfig

bad=0
verify_kconfig "$RIVEN_ROOT/kernel/config/riven-x86_64.fragment" "$KBUILD/.config" || bad=$((bad + $?))
verify_kconfig "$RIVEN_ROOT/kernel/config/riven-desktop.fragment" "$KBUILD/.config" || bad=$((bad + $?))
(( bad == 0 )) || die "$bad kernel config value(s) did not apply"
ok "desktop kernel config verified against both fragments"

# CONFIG_LOCALVERSION is "-riven" (verified above); the ABI number is appended by kbuild's
# LOCALVERSION variable, giving <version>-riven<ABI>.
kmake=(make -C "$KSRC" O="$KBUILD" ARCH=x86_64 LOCALVERSION="$KERNEL_ABI")
# A reused build tree keeps the previous release in include/config (auto.conf, kernel.release);
# regenerate it from the merged .config so a rename or ABI bump is picked up.
rm -f "$KBUILD/include/config/kernel.release"
run_logged kdesk-syncconfig sdk_run "${kmake[@]}" syncconfig
krel="$(sdk_run "${kmake[@]}" -s kernelrelease)"
[[ "$krel" == "$KERNEL_VERSION-riven$KERNEL_ABI" ]] || die "unexpected kernel release '$krel'"
kpkgver="$KERNEL_VERSION-$KERNEL_ABI"
# bindeb-pkg reuses an existing debian/ directory (release name, version); regenerate it.
rm -rf "$KBUILD/debian"
rm -f "$RIVEN_STAGING"/kernel-desktop/*.deb "$RIVEN_STAGING"/kernel-desktop/*.buildinfo "$RIVEN_STAGING"/kernel-desktop/*.changes
log "building $krel (Debian config: several thousand modules; ~30-60 min on 12 threads)"
run_logged kdesk-build sdk_run "${kmake[@]}" -j"$RIVEN_JOBS" \
  KDEB_PKGVERSION="$kpkgver" KDEB_SOURCENAME="linux-riven" bindeb-pkg

rm -f "$DEBOUT"/*.deb "$DEBOUT"/config-*
shopt -s nullglob
debs=("$RIVEN_STAGING"/kernel-desktop/linux-{image,headers}-"$krel"_"$kpkgver"_*.deb)
(( ${#debs[@]} == 2 )) || die "bindeb-pkg did not produce image + headers for $krel (see $RIVEN_LOGS/kdesk-build.log)"
# linux-libc-dev from bindeb-pkg is never published: Debian's glibc headers must stay.
cp -f "${debs[@]}" "$DEBOUT/"

# Metapackages: what images and installed systems depend on. Their version encodes the
# kernel version and ABI (6.18.59+riven1), so each ABI bump is an upgrade.
meta() {  # meta <name> <depends> <description>
  local d="$RIVEN_STAGING/kernel-desktop/meta-$1"
  rm -rf "$d"; mkdir -p "$d/DEBIAN" "$d/usr/share/doc/$1"
  cat > "$d/DEBIAN/control" <<EOF
Package: $1
Version: $KERNEL_VERSION+riven$KERNEL_ABI
Architecture: amd64
Maintainer: RIVEN Linux <riven@example.invalid>
Depends: $2
Section: kernel
Priority: optional
Description: $3
 Metapackage that always depends on the newest RIVEN desktop kernel ($krel), so the
 kernel is upgraded by apt like any other package. Older kernels stay installed as a
 fallback until apt autoremove clears them.
EOF
  printf 'RIVEN kernel metapackage. Kernel: Linux %s, GPL-2.0.
' "$krel" > "$d/usr/share/doc/$1/README"
  dpkg-deb --root-owner-group -Zxz --build "$d" "$DEBOUT/$1_$KERNEL_VERSION+riven${KERNEL_ABI}_amd64.deb" >/dev/null
}
meta linux-image-riven "linux-image-$krel (= $kpkgver)" "RIVEN desktop Linux kernel (latest)"
meta linux-headers-riven "linux-headers-$krel (= $kpkgver)" "headers for the RIVEN desktop Linux kernel (latest)"
install -m 0644 "$KBUILD/.config" "$DEBOUT/config-$krel"
echo "$krel" > "$DEBOUT/kernel.release"
( cd "$DEBOUT" && sha256sum ./*.deb > SHA256SUMS )
ok "desktop kernel $krel -> $DEBOUT"
