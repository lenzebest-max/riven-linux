#!/usr/bin/env bash
# RIVEN desktop boot test: boots the live ISO in QEMU through GRUB (BIOS or UEFI),
# all the way to a signed-in RIVEN desktop, and checks what the in-guest probe
# (riven-desktop-probe) reports on the serial console. Screenshots are taken
# from QEMU's framebuffer every RIVEN_SHOT_EVERY seconds and at every tour step.
#
#   qemu-desktop-test.sh bios|uefi
#
# PASS requires RIVEN_DESKTOP_OK: KWin running, RIVEN Shell up with its surfaces mapped
# (D-Bus status), notification server answering, lock screen locks and unlocks, and the
# diagnostic report saved without personal details.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
source "$RIVEN_ROOT/tests/lib/qemu.sh"
ensure_dirs
MODE="${1:-bios}"
TIMEOUT="${RIVEN_DESKTOP_TIMEOUT:-720}"   # > the probe's own 420 s wait, so the probe reports first
EVERY="${RIVEN_SHOT_EVERY:-30}"
ISO="${RIVEN_ISO:-$RIVEN_OUT/riven-$RIVEN_VERSION-x86_64.iso}"
[[ -f "$ISO" ]] || die "no desktop ISO ($ISO) — run: riven-build iso-desktop"
# RIVEN_TEST_LOGIN=greeter: no auto sign-in; the test presses Enter on the login
# screen (the live user has no password), exercising the real login path.
LOGIN="${RIVEN_TEST_LOGIN:-auto}"
# (An `if`, not `[[ ]] && echo` in a substitution: under set -e a false test
# inside an assignment silently ends the script.)
suffix=""
if [[ $LOGIN == greeter ]]; then suffix="-greeter"; fi
R="$RIVEN_OUT/test-results/desktop-$MODE$suffix"
rm -rf "$R"; mkdir -p "$R"
SERIAL="$R/serial.log"; MON="$R/monitor.sock"; PHASE=""
: > "$SERIAL"
qemu_firmware "$MODE" "$R/vars.fd"

start=$(date +%s)
qemu-system-x86_64 -machine q35 "${qemu_accel[@]}" "${qemu_cpu[@]}" -smp 4 -m 4096 "${qemu_fw[@]}" \
  -device virtio-vga -display none -no-reboot \
  -cdrom "$ISO" -boot d \
  -device virtio-rng-pci -nic user,model=virtio-net-pci \
  -audiodev none,id=snd0 -device intel-hda -device hda-duplex,audiodev=snd0 \
  -device qemu-xhci -device usb-tablet \
  -serial "file:$SERIAL" -monitor "unix:$MON,server,nowait" \
  2>"$R/qemu.log" &
qpid=$!

# GRUB: wait for the themed menu, then pick the test entry with the arrow keys.
result=TIMEOUT
if grub_wait grub-menu; then
  if [[ $LOGIN == greeter ]]; then live_test_entry greeter; else live_test_entry desktop; fi
  mon "screendump $R/grub-submenu.png -f png"
  mon "sendkey ret"
else
  warn "themed GRUB menu not seen within 60 s"
  result=NO-GRUB-MENU
  kill "$qpid" 2>/dev/null || true
fi

n=0; next_shot=$((start + 15))
while kill -0 "$qpid" 2>/dev/null; do
  now=$(date +%s)
  if (( now >= next_shot )); then
    n=$((n + 1)); (( n <= 12 )) && mon "screendump $R/shot-$(printf %02d $n)-$((now - start))s.png -f png"; next_shot=$((now + EVERY))
  fi
  PHASE=tour; shots; PHASE=""
  inputs
  # Login-screen mode: once the probe is waiting, press Enter on the greeter
  # every 20 s until the desktop reports in.
  if [[ $LOGIN == greeter ]] && grep -q 'PROBE start' "$SERIAL" && ! grep -q 'riven: DESKTOP' "$SERIAL" && (( now >= ${next_key:-0} )); then
    mon "sendkey ret"; next_key=$((now + 20))
  fi
  grep -q 'RIVEN_DESKTOP_OK' "$SERIAL" && { result=PASS; break; }
  grep -q 'RIVEN_DESKTOP_FAIL' "$SERIAL" && { result=FAIL; break; }
  grep -q 'Kernel panic' "$SERIAL" && { result=PANIC; break; }
  (( now - start > TIMEOUT )) && break
  sleep 2
done
elapsed=$(( $(date +%s) - start ))
if [[ "$result" == PASS ]]; then
  sleep 6   # let the test notification animate in
  mon "screendump $R/desktop.png -f png"
  sleep 1
fi
kill "$qpid" 2>/dev/null || true; wait "$qpid" 2>/dev/null || true
grep -a -E 'riven: (PROBE|DESKTOP|STATE|BOOT|NOTIFY|AUDIO|NET|MEM|LOCK|REPORT|SHELL-LOG warnings)' "$SERIAL" | sed 's/^.*riven: /  /' || true
line="$(date -u +%FT%TZ) mode=desktop-$MODE-$LOGIN result=$result seconds=$elapsed accel=${qemu_accel[1]} iso=$(basename "$ISO")"
echo "$line" >> "$RIVEN_OUT/test-results/history.log"
if [[ "$result" == PASS ]]; then ok "$line (screenshots: $R)"; else warn "$line (serial: $SERIAL)"; exit 1; fi
