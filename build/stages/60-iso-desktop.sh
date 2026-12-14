#!/usr/bin/env bash
# Stage 60 — RIVEN desktop live ISO (hybrid BIOS + UEFI, GRUB with the RIVEN theme).
#   /live/filesystem.squashfs  the image from stage 55 (configurable compression, fixed timestamps)
#   /live/vmlinuz, initrd.img  RIVEN desktop kernel + live-boot initramfs
#   /boot/grub                 menu + RIVEN theme (from the riven-theme package)
#
# Output: $RIVEN_OUT/riven-<version>-x86_64.iso (+ .sha256), copied to <repo>/out/
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/sdk.sh"
require_root iso-desktop
ensure_dirs

IMG="$RIVEN_STAGING/desktop/image"
ISOROOT="$RIVEN_STAGING/desktop/iso-root"
krel="$(cat "$RIVEN_STAGING/desktop/image.kernel" 2>/dev/null)" || die "no image — run: riven-build image-desktop"
[[ -f "$IMG/boot/vmlinuz-$krel" && -f "$IMG/boot/initrd.img-$krel" ]] || die "no image — run: riven-build image-desktop"
findmnt -rn -o TARGET | grep -q "^$IMG/" && die "the image is still mounted (stage 55 did not finish cleanly)"

rm -rf --one-file-system "$ISOROOT"
mkdir -p "$ISOROOT/live" "$ISOROOT/boot/grub/themes/riven"
install -m 0644 "$IMG/boot/vmlinuz-$krel" "$ISOROOT/live/vmlinuz"
install -m 0644 "$IMG/boot/initrd.img-$krel" "$ISOROOT/live/initrd.img"

# mksquashfs takes file and filesystem times from SOURCE_DATE_EPOCH (set in common.sh).
# lz4 HC: zstd -15 was 3x slower to decompress on the live USB, which made every
# app launch wait. lz4 trades ~15% ISO size for near-instant reads (256K blocks).
block=256K
compression=(-comp lz4)
if [[ "${RIVEN_COMPACT_ISO:-0}" == 1 ]]; then
  compression=(-comp zstd -Xcompression-level 19)
  block=512K
  RIVEN_VERSION="$(sed -n 's/^VERSION="\([^ ]*\) .*/\1/p' "$IMG/etc/os-release")"
  [[ "$RIVEN_VERSION" =~ ^[a-zA-Z0-9.+_-]+$ ]] || die "invalid staged version"
  RIVEN_VERSION+=-compact
elif [[ "${RIVEN_FAST_ISO:-0}" != 1 ]]; then
  compression+=(-Xhc)
fi
log "squashfs ${compression[*]} block=$block"
run_logged iso-squashfs mksquashfs "$IMG" "$ISOROOT/live/filesystem.squashfs" \
  "${compression[@]}" -b "$block" -noappend -no-progress \
  -wildcards -e 'proc/*' 'sys/*' 'dev/*' 'run/*' 'tmp/*'
du -sx --block-size=1 "$IMG" | cut -f1 > "$ISOROOT/live/filesystem.size"

# GRUB theme: the same files installed systems use (riven-theme package, fonts included).
T="$ISOROOT/boot/grub/themes/riven"
cp "$IMG"/usr/share/grub/themes/riven/* "$T/"
[[ -f "$T/theme.txt" && -f "$T/inter-18.pf2" && -f "$T/jbm-12.pf2" && -f "$T/jbm-14.pf2" ]] \
  || die "GRUB theme incomplete in the image (riven-theme)"
[[ -f "$IMG/usr/share/grub/unicode.pf2" ]] || die "unicode.pf2 missing from the image (grub-common)"
cp "$IMG/usr/share/grub/unicode.pf2" "$ISOROOT/boot/grub/"

cat > "$ISOROOT/boot/grub/grub.cfg" <<EOF
# RIVEN Linux $RIVEN_VERSION — live ISO
set default=0
set timeout=5
set timeout_style=menu
insmod all_video
insmod gfxterm
insmod png
insmod part_gpt
insmod part_msdos
set gfxmode=1920x1080,1600x900,1280x800,1024x768,auto
set gfxpayload=keep
terminal_output gfxterm
loadfont /boot/grub/themes/riven/inter-18.pf2
loadfont /boot/grub/themes/riven/jbm-12.pf2
loadfont /boot/grub/themes/riven/jbm-14.pf2
loadfont /boot/grub/unicode.pf2
set theme=/boot/grub/themes/riven/theme.txt
export theme

# Nothing in this file may fail on real machines: any GRUB error shows an error
# screen and a "Press any key" pause before the menu. (Automated tests pick
# their entry with arrow keys, like a person; see tests/desktop.)

set live="boot=live quiet splash loglevel=3 rd.udev.log_level=3 vt.global_cursor_default=0 systemd.show_status=auto"

menuentry "RIVEN" --id riven {
  linux  /live/vmlinuz \$live
  initrd /live/initrd.img
}
menuentry "RIVEN · automatic sign-in" --id riven-autologin {
  linux  /live/vmlinuz \$live riven.autologin=1
  initrd /live/initrd.img
}
# Everything else sits one level down, so the main menu shows only what people need.
# Order matters to the automated tests (live_test_entry in tests/lib/qemu.sh): the third
# main entry opens this submenu, whose 4th and 5th entries are the two test entries.
submenu "More options ›" --id riven-more {
  menuentry "RIVEN · safe graphics" --id riven-safe {
    linux  /live/vmlinuz \$live nomodeset
    initrd /live/initrd.img
  }
  menuentry "RIVEN · run from RAM" --id riven-toram {
    linux  /live/vmlinuz \$live toram
    initrd /live/initrd.img
  }
  menuentry "RIVEN · diagnostic boot" --id riven-diagnostic {
    linux  /live/vmlinuz boot=live loglevel=7 systemd.show_status=true console=ttyS0,115200 console=tty0
    initrd /live/initrd.img
  }
  menuentry "RIVEN · automated desktop test" --id riven-test {
    linux  /live/vmlinuz boot=live quiet splash loglevel=3 riven.autologin=1 riven.test=desktop riven.test.timeout=420 console=ttyS0,115200 console=tty0
    initrd /live/initrd.img
  }
  # Same probe, but through the login screen (the test presses Enter there).
  menuentry "RIVEN · automated login-screen test" --id riven-test-greeter {
    linux  /live/vmlinuz boot=live quiet splash loglevel=3 riven.test=desktop riven.test.timeout=420 console=ttyS0,115200 console=tty0
    initrd /live/initrd.img
  }
}
if [ "\$grub_platform" = "efi" ]; then
  menuentry "UEFI firmware settings" --id uefi-firmware { fwsetup }
fi
EOF
cat > "$ISOROOT/RIVEN.txt" <<EOF
RIVEN Linux $RIVEN_VERSION ($RIVEN_CODENAME) — live desktop
kernel $krel · Debian $DEBIAN_SUITE base · $(wc -l < "$RIVEN_OUT/riven-desktop.packages") packages
The live system runs from this medium and does not change any disk.
EOF
clamp_mtimes "$ISOROOT"

ISO="$RIVEN_OUT/riven-$RIVEN_VERSION-x86_64.iso"
iso_date="$(date -u -d "@$SOURCE_DATE_EPOCH" +%Y%m%d%H%M%S00)"
run_logged iso-desktop-mkrescue grub-mkrescue -o "$ISO" "$ISOROOT" -- -volid RIVEN_LIVE \
  -volume_date all_file_dates "$iso_date" -volume_date c "$iso_date" \
  -volume_date m "$iso_date" -volume_date uuid "$iso_date"
( cd "$RIVEN_OUT" && sha256sum "$(basename "$ISO")" > "$(basename "$ISO").sha256" )
ok "ISO -> $ISO ($(du -h "$ISO" | cut -f1))"
if [[ -w "$RIVEN_ROOT" ]]; then
  mkdir -p "$RIVEN_ROOT/out"
  cp -f "$ISO" "$ISO.sha256" "$RIVEN_ROOT/out/"
  manifest=riven-desktop.packages
  if [[ "${RIVEN_COMPACT_ISO:-0}" == 1 ]]; then manifest="riven-$RIVEN_VERSION.packages"; fi
  cp -f "$RIVEN_OUT/riven-desktop.packages" "$RIVEN_ROOT/out/$manifest"
  ok "copied to $RIVEN_ROOT/out/"
fi
