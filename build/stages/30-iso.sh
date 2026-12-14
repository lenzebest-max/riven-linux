#!/usr/bin/env bash
# Stage 30 — hybrid BIOS + UEFI ISO via grub-mkrescue/xorriso.
# Output: $RIVEN_OUT/riven-<version>-smoke-x86_64.iso (+ .sha256)
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
ensure_dirs

[[ -f "$RIVEN_OUT/vmlinuz" ]] || die "no kernel — run: riven-build kernel"
[[ -f "$RIVEN_OUT/initramfs-smoke.cpio.zst" ]] || die "no initramfs — run: riven-build rootfs"
for d in /usr/lib/grub/i386-pc /usr/lib/grub/x86_64-efi; do
  [[ -d "$d" ]] || die "missing GRUB platform $d (install grub-pc-bin and grub-efi-amd64-bin)"
done

ISOROOT="$RIVEN_STAGING/iso-root"
rm -rf "$ISOROOT"
mkdir -p "$ISOROOT/boot/grub"
install -m 0644 "$RIVEN_OUT/vmlinuz" "$ISOROOT/boot/vmlinuz"
install -m 0644 "$RIVEN_OUT/initramfs-smoke.cpio.zst" "$ISOROOT/boot/initramfs.zst"
install -m 0644 "$RIVEN_ROOT/build/iso/grub.cfg" "$ISOROOT/boot/grub/grub.cfg"
cat > "$ISOROOT/RIVEN.txt" <<EOF
RIVEN Linux $RIVEN_VERSION ($RIVEN_CODENAME) — Stage-0 smoke image
kernel $(cat "$RIVEN_OUT/kernel.release")
This image is for boot testing. It does not install anything.
EOF
clamp_mtimes "$ISOROOT"

ISO="$RIVEN_OUT/riven-$RIVEN_VERSION-smoke-x86_64.iso"
# Arguments after '--' are native xorriso commands. Pin every file date, the
# volume dates and the volume UUID (which also seeds the GPT GUIDs) so two
# builds match. Known gap: grub-mkrescue's internal FAT efi.img still carries a
# random serial and build-time timestamps (~10 bytes differ); see BUILD_STATUS.
iso_date="$(date -u -d "@$SOURCE_DATE_EPOCH" +%Y%m%d%H%M%S00)"
run_logged iso-mkrescue grub-mkrescue -o "$ISO" "$ISOROOT" -- -volid RIVEN_SMOKE \
  -volume_date all_file_dates "$iso_date" -volume_date c "$iso_date" \
  -volume_date m "$iso_date" -volume_date uuid "$iso_date"
( cd "$RIVEN_OUT" && sha256sum "$(basename "$ISO")" > "$(basename "$ISO").sha256" )
ok "ISO -> $ISO ($(du -h "$ISO" | cut -f1))"

# Mirror artifacts to the Windows-visible repo checkout (gitignored) for
# convenience, e.g. writing to USB with Rufus/Ventoy or testing in Hyper-V.
if [[ -d "$RIVEN_ROOT" && -w "$RIVEN_ROOT" ]]; then
  mkdir -p "$RIVEN_ROOT/out"
  cp -f "$ISO" "$ISO.sha256" "$RIVEN_ROOT/out/"
  ok "copied ISO to $RIVEN_ROOT/out/"
fi
