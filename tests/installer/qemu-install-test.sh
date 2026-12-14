#!/usr/bin/env bash
# RIVEN installer test (QEMU, blank 40 GB virtual disk):
#   A. live ISO -> GRUB test entry edited to add riven.install=1 -> the in-guest
#      driver operates the real installer with the keyboard -> powers off
#   B. boot the virtual disk alone -> type the password at the login screen ->
#      installed-system checks, apt snapshots, lock screen, diagnostic report,
#      rollback across a reboot
#
#   qemu-install-test.sh bios|uefi|uefi-luks
# "-luks" installs with "Encrypt system" ticked; the test then types the passphrase at
# GRUB's unlock prompt on every boot.
# PASS requires INSTALL_OK, ROLLBACK_OK, LOCK_OK, REPORT_OK and INSTALLED_DONE.
# The installed disk stays in the results folder for tests/installer/qemu-update-test.sh.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
source "$RIVEN_ROOT/tests/lib/qemu.sh"
ensure_dirs
# The loop below polls files and screenshots; a failed grep or test must not end the run.
set +e
MODE="${1:-uefi}"
FW="${MODE%-luks}"; LUKS=0; [[ "$MODE" == *-luks ]] && LUKS=1
PASSWORD="Kv7-Riven-Lantern-29"   # = TEST_PASSWORD in usr/lib/riven/tests/lib.sh
ISO="${RIVEN_ISO:-$RIVEN_OUT/riven-$RIVEN_VERSION-x86_64.iso}"
[[ -f "$ISO" ]] || die "no ISO: $ISO"
R="$RIVEN_OUT/test-results/install-$MODE"
rm -rf "$R"; mkdir -p "$R"
qemu-img create -q -f qcow2 "$R/disk.qcow2" 40G
qemu_firmware "$FW" "$R/vars.fd"
common=(-machine q35 "${qemu_accel[@]}" "${qemu_cpu[@]}" -smp 4 -m "${RIVEN_TEST_MEM:-4096}" "${qemu_fw[@]}" -device virtio-vga -display none
        -drive "file=$R/disk.qcow2,if=virtio,format=qcow2,cache=unsafe"
        -device virtio-rng-pci -nic user,model=virtio-net-pci
        -audiodev none,id=snd0 -device intel-hda -device hda-duplex,audiodev=snd0
        -device qemu-xhci -device usb-tablet)

# ------------------------------------------------------------------ phase A
KEYDONE=0; PHASE=a; SERIAL="$R/a-serial.log"; MON="$R/a-monitor.sock"; : > "$SERIAL"
start=$(date +%s)
nohup qemu-system-x86_64 "${common[@]}" -cdrom "$ISO" -boot order=d -no-reboot \
  -serial "file:$SERIAL" -monitor "unix:$MON,server,nowait" 2>"$R/a-qemu.log" &
qpid=$!
grub_wait a-grub-menu || { kill $qpid; die "themed GRUB menu not seen"; }
live_test_entry desktop                                  # "RIVEN · automated desktop test"
mon "sendkey e"; sleep 2
mon "sendkey down"; mon "sendkey down"                  # setparams, blank line, then the linux line
mon "sendkey end"; sendtext " riven.install=1"
(( LUKS )) && sendtext " riven.install.encrypt=1"
[[ -n "${RIVEN_INSTALL_CLEAN:-}" ]] && sendtext " riven.install.clean=1 riven.install.user=${RIVEN_INSTALL_USER:-len}"
mon "screendump $R/a-grub-edit.png -f png"
mon "sendkey ctrl-x"
resultA=TIMEOUT
while kill -0 $qpid 2>/dev/null; do
  inputs; shots
  grep -q 'INSTALL_OK' "$SERIAL" && resultA=PASS
  grep -q -E 'INSTALL_FAIL|RIVEN_DESKTOP_FAIL|Kernel panic' "$SERIAL" && { resultA=FAIL; break; }
  (( $(date +%s) - start > ${RIVEN_INSTALL_TIMEOUT:-3600} )) && break
  sleep 3
done
sleep 5; kill $qpid 2>/dev/null; wait $qpid 2>/dev/null
timeA=$(( $(date +%s) - start ))
grep -a -o 'riven: \(INSTALL\|LSBLK\|SUBVOLUMES\|FSTAB\|INSTALLED\|GRUB\|SNAPPER\|CALAMARES\).*' "$SERIAL" | sed 's/^riven: /  A /'
[[ $resultA == PASS ]] || { echo "$(date -u +%FT%TZ) mode=install-$MODE result=FAIL(phase A $resultA) seconds=$timeA iso=$(basename "$ISO")" >> "$RIVEN_OUT/test-results/history.log"; die "phase A: $resultA (serial $SERIAL)"; }
ok "phase A: installed in ${timeA}s"
# RIVEN_INSTALL_CLEAN: a disk for someone to use (VirtualBox image) — stop here, untouched by phase B.
if [[ -n "${RIVEN_INSTALL_CLEAN:-}" ]]; then ok "clean install: $R/disk.qcow2"; exit 0; fi

# ------------------------------------------------------------------ phase B
KEYDONE=0; PHASE=b; SERIAL="$R/b-serial.log"; MON="$R/b-monitor.sock"; : > "$SERIAL"
start=$(date +%s)
nohup qemu-system-x86_64 "${common[@]}" -boot order=c \
  -serial "file:$SERIAL" -monitor "unix:$MON,server,nowait" 2>"$R/b-qemu.log" &
qpid=$!
resultB=TIMEOUT; next_key=0; n=0; next_shot=$((start + 20))
last_ser=0; quiet_since=$start; last_luks=0
while kill -0 $qpid 2>/dev/null; do
  now=$(date +%s)
  # Encrypted install: GRUB asks for the passphrase (plain text screen, before its themed
  # menu and before Linux prints anything on the serial port). Type it when the screen is
  # small (no theme, no desktop) and the serial console has been quiet for 15 s.
  if (( LUKS )); then
    ser=$(stat -c %s "$SERIAL"); if (( ser != last_ser )); then last_ser=$ser; quiet_since=$now; fi
    mon "screendump $R/luks-probe.png -f png"
    if (( $(stat -c %s "$R/luks-probe.png" 2>/dev/null || echo 99999999) < 60000 && now - quiet_since >= 15 && now - last_luks >= 60 )); then
      cp -f "$R/luks-probe.png" "$R/b-luks-prompt-$((now - start))s.png"
      sendtext "$PASSWORD"; mon "sendkey ret"; last_luks=$now
    fi
  fi
  inputs; shots
  if (( now >= next_shot && n < 10 )); then n=$((n + 1)); mon "screendump $R/b-shot-$(printf %02d $n)-$((now - start))s.png -f png"; next_shot=$((now + 30)); fi
  # Login screen: once the probe waits for a session, type the password (repeat if needed).
  waiting=$(grep -a -c 'riven: PROBE start' "$SERIAL"); logged=$(grep -a -c 'riven: DESKTOP shell' "$SERIAL")
  if (( waiting > logged && now >= next_key )); then
    sleep 20; mon "screendump $R/b-login-$waiting.png -f png"
    sendtext "$PASSWORD"; mon "sendkey ret"; next_key=$(( $(date +%s) + 60 ))
  fi
  grep -q 'INSTALLED_DONE' "$SERIAL" && { resultB=PASS; break; }
  grep -q -E 'RIVEN_DESKTOP_FAIL|Kernel panic' "$SERIAL" && { resultB=FAIL; break; }
  (( now - start > ${RIVEN_INSTALLED_TIMEOUT:-2700} )) && break
  sleep 3
done
sleep 5; kill $qpid 2>/dev/null; wait $qpid 2>/dev/null
timeB=$(( $(date +%s) - start ))
grep -a -o 'riven: \(DESKTOP\|VERSION\|INSTALLED\|ROOT\|SUBVOLUMES\|LIVE-REMNANTS\|PACKAGES\|APT-SOURCES\|FAILED-UNITS\|EFI\|CRYPT\|SNAPPER\|GRUB-SNAPSHOT\|APT-SNAPSHOTS\|LOCK\|REPORT\|ROLLBACK\|MEM\).*' "$SERIAL" | sed 's/^riven: /  B /'
result=FAIL
missing=""
for m in ROLLBACK_OK LOCK_OK REPORT_OK; do grep -q "$m" "$SERIAL" || missing="$missing $m"; done
if [[ $resultB == PASS && -z "$missing" ]]; then result=PASS; fi
line="$(date -u +%FT%TZ) mode=install-$MODE result=$result install=${timeA}s installed-tests=${timeB}s accel=${qemu_accel[1]} iso=$(basename "$ISO")${missing:+ missing:$missing}"
echo "$line" >> "$RIVEN_OUT/test-results/history.log"
[[ $result == PASS ]] && ok "$line" || { warn "$line (serial: $R)"; exit 1; }
