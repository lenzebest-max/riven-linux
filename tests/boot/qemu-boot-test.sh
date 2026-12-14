#!/usr/bin/env bash
# RIVEN boot test — boots an artifact in QEMU headless and checks the serial log.
#
#   qemu-boot-test.sh direct     kernel+initramfs via -kernel, riven.test=1 (clean poweroff expected)
#   qemu-boot-test.sh iso-bios   ISO via SeaBIOS, default GRUB entry
#   qemu-boot-test.sh iso-uefi   ISO via OVMF (UEFI), default GRUB entry
#
# PASS requires the RIVEN_BOOT_OK marker emitted by the init after all of its
# self-tests pass. Uses KVM when /dev/kvm is available, otherwise TCG (slower).
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
ensure_dirs

MODE="${1:?usage: qemu-boot-test.sh direct|iso-bios|iso-uefi}"
TIMEOUT="${RIVEN_BOOT_TIMEOUT:-240}"
RESULTS="$RIVEN_OUT/test-results"
mkdir -p "$RESULTS"
SERIAL="$RESULTS/boot-$MODE.serial.log"
ISO="$RIVEN_OUT/riven-$RIVEN_VERSION-smoke-x86_64.iso"
INITRD="${RIVEN_TEST_INITRD:-$RIVEN_OUT/initramfs-smoke.cpio.zst}"  # override: negative tests
: > "$SERIAL"

accel=(-accel tcg); cpu=(-cpu max)
if [[ -w /dev/kvm ]]; then accel=(-accel kvm); cpu=(-cpu host); fi
common=(-machine q35 "${accel[@]}" "${cpu[@]}" -smp 2 -m 1024
        -display none -no-reboot -serial "file:$SERIAL" -monitor none
        -device virtio-rng-pci -nic user,model=virtio-net-pci)

case "$MODE" in
  direct)
    args=(-kernel "$RIVEN_OUT/vmlinuz" -initrd "$INITRD"
          -append "console=ttyS0,115200 riven.boot=diagnostic riven.test=1 panic=-1") ;;
  iso-bios)
    args=(-cdrom "$ISO" -boot d) ;;
  iso-uefi)
    code=""
    for c in /usr/share/OVMF/OVMF_CODE_4M.fd /usr/share/OVMF/OVMF_CODE.fd; do
      [[ -f "$c" ]] && { code="$c"; break; }
    done
    [[ -n "$code" ]] || die "OVMF firmware not found (install ovmf)"
    vars="$RESULTS/ovmf-vars.fd"
    cp -f "${code/CODE/VARS}" "$vars"
    args=(-drive "if=pflash,format=raw,readonly=on,file=$code"
          -drive "if=pflash,format=raw,file=$vars"
          -cdrom "$ISO" -boot d) ;;
  *) die "unknown mode $MODE" ;;
esac

start=$(date +%s)
qemu-system-x86_64 "${common[@]}" "${args[@]}" 2>"$RESULTS/boot-$MODE.qemu.log" &
qpid=$!
result=TIMEOUT
classify() {
  if grep -q 'RIVEN_BOOT_OK' "$SERIAL"; then result=PASS
  elif grep -qE 'RIVEN_BOOT_FAIL|Kernel panic' "$SERIAL"; then result=FAIL
  fi
}
while kill -0 "$qpid" 2>/dev/null; do
  classify
  [[ "$result" != TIMEOUT ]] && break
  (( $(date +%s) - start > TIMEOUT )) && break
  sleep 1
done
# direct mode powers itself off; give it a moment, then make sure QEMU is gone.
if [[ "$MODE" == direct && "$result" == PASS ]]; then
  for _ in $(seq 20); do kill -0 "$qpid" 2>/dev/null || break; sleep 1; done
  kill -0 "$qpid" 2>/dev/null && { result="FAIL"; warn "guest did not power off"; }
fi
exited_early=0
[[ "$result" == TIMEOUT ]] && ! kill -0 "$qpid" 2>/dev/null && exited_early=1
kill "$qpid" 2>/dev/null || true
wait "$qpid" 2>/dev/null || true
# Re-check after exit: a fast guest can print its marker and power off
# between two polls. No marker at all from a guest that exited is EXITED.
if [[ "$result" == TIMEOUT ]]; then
  classify
  [[ "$result" == TIMEOUT && "$exited_early" == 1 ]] && result=EXITED
fi

elapsed=$(( $(date +%s) - start ))
accel_name="${accel[1]}"
grep -E 'riven: SELFTEST (FAIL|SUMMARY)' "$SERIAL" | sed 's/^.*riven: /  /' | sort -u || true
line="$(date -u +%FT%TZ) mode=${RIVEN_TEST_LABEL:-$MODE} result=$result seconds=$elapsed accel=$accel_name"
echo "$line" >> "$RESULTS/history.log"
if [[ "$result" == PASS ]]; then ok "$line"; else warn "$line (serial log: $SERIAL)"; exit 1; fi
