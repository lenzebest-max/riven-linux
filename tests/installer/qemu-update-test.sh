#!/usr/bin/env bash
# RIVEN update test (phase C), on the disk left by qemu-install-test.sh uefi:
#   the installed system turns on RIVEN's repository (served from this machine at
#   10.0.2.2:8090 inside the VM), upgrades to newer RIVEN packages and a new kernel ABI,
#   reboots into them, rolls back to the automatic pre-update snapshot, undoes that,
#   then boots a snapshot from GRUB's "RIVEN snapshots" menu and checks that nothing
#   written while running it persists. Steps: usr/lib/riven/tests/installed-checks 2..7.
#
#   qemu-update-test.sh [install-results-dir]
# Needs: the update repository (tests/installer/prepare-update-repo.sh). The installed
# disk is not modified: the test runs on a qcow2 overlay.
# PASS requires UPDATE_OK, UPDATE-ROLLBACK_OK, UNDO_OK, SNAPSHOT-BOOT_OK, SNAPSHOT-PERSIST_OK.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
source "$RIVEN_ROOT/tests/lib/qemu.sh"
ensure_dirs
set +e
SRC="${1:-$RIVEN_OUT/test-results/install-uefi}"
REPO="${RIVEN_UPDATE_REPO:-$RIVEN_WORK/repo-update-test}"
PASSWORD="Kv7-Riven-Lantern-29"
[[ -f "$SRC/disk.qcow2" && -f "$SRC/vars.fd" ]] || die "no installed test disk in $SRC — run qemu-install-test.sh uefi first"
[[ -f "$REPO/dists/$RIVEN_REPO_SUITE/InRelease" ]] || die "no update repository at $REPO — run tests/installer/prepare-update-repo.sh"
R="$RIVEN_OUT/test-results/update-uefi"
rm -rf "$R"; mkdir -p "$R"
qemu-img create -q -f qcow2 -F qcow2 -b "$SRC/disk.qcow2" "$R/overlay.qcow2"
cp -f "$SRC/vars.fd" "$R/vars.fd"
qemu_firmware uefi "$R/vars.fd"

python3 -m http.server 8090 --bind 127.0.0.1 --directory "$REPO" > "$R/http.log" 2>&1 &
hpid=$!
trap 'kill $hpid 2>/dev/null' EXIT
sleep 1
curl -fsS -o /dev/null "http://127.0.0.1:8090/dists/$RIVEN_REPO_SUITE/InRelease" || die "test repository server did not start"

KEYDONE=0; PHASE=c; SERIAL="$R/c-serial.log"; MON="$R/c-monitor.sock"; : > "$SERIAL"
start=$(date +%s)
nohup qemu-system-x86_64 -machine q35 "${qemu_accel[@]}" "${qemu_cpu[@]}" -smp 4 -m 4096 "${qemu_fw[@]}" \
  -device virtio-vga -display none \
  -drive "file=$R/overlay.qcow2,if=virtio,format=qcow2,cache=unsafe" \
  -device virtio-rng-pci -nic user,model=virtio-net-pci \
  -audiodev none,id=snd0 -device intel-hda -device hda-duplex,audiodev=snd0 \
  -device qemu-xhci -device usb-tablet -boot order=c \
  -serial "file:$SERIAL" -monitor "unix:$MON,server,nowait" 2>"$R/c-qemu.log" &
qpid=$!
result=TIMEOUT; next_key=0; n=0; next_shot=$((start + 20)); snapboots=0
while kill -0 $qpid 2>/dev/null; do
  now=$(date +%s)
  inputs; shots
  if (( now >= next_shot && n < 30 )); then n=$((n + 1)); mon "screendump $R/c-shot-$(printf %02d $n)-$((now - start))s.png -f png"; next_shot=$((now + 60)); fi
  # Snapshot boot requested: wait for the reboot (screen goes dark), then GRUB's themed
  # menu, then open "RIVEN snapshots" and boot its newest entry.
  if (( $(grep -a -c 'riven: NEXTBOOT snapshot' "$SERIAL") > snapboots )); then
    snapboots=$((snapboots + 1))
    for _ in $(seq 180); do
      mon "screendump $R/dark-probe.png -f png"
      (( $(stat -c %s "$R/dark-probe.png" 2>/dev/null || echo 99999999) < 20000 )) && break
      sleep 1
    done
    if grub_wait c-grub-installed-menu 240; then
      installed_snapshot_entry
      mon "screendump $R/c-grub-snapshots-menu.png -f png"
      mon "sendkey ret"
    else
      warn "installed GRUB menu not seen for the snapshot boot"
    fi
  fi
  # Login screen: once the probe waits for a session, type the password (repeat if needed).
  waiting=$(grep -a -c 'riven: PROBE start' "$SERIAL"); logged=$(grep -a -c 'riven: DESKTOP shell' "$SERIAL")
  if (( waiting > logged && now >= next_key )); then
    sleep 20; mon "screendump $R/c-login-$waiting.png -f png"
    sendtext "$PASSWORD"; mon "sendkey ret"; next_key=$(( $(date +%s) + 60 ))
  fi
  grep -q 'UPDATE_DONE' "$SERIAL" && { result=DONE; break; }
  grep -q -E 'UPDATE_FAIL|UPDATE_SKIPPED|RIVEN_DESKTOP_FAIL|Kernel panic' "$SERIAL" && { result=FAIL; break; }
  (( now - start > ${RIVEN_UPDATE_TIMEOUT:-7200} )) && break
  sleep 3
done
sleep 5; kill $qpid 2>/dev/null; wait $qpid 2>/dev/null
elapsed=$(( $(date +%s) - start ))
grep -a -o 'riven: \(INSTALLED checks\|UPDATE\|UNDO\|SNAPSHOT\|NEXTBOOT\|DESKTOP shell\|VERSION\|REPORT\).*' "$SERIAL" | sed 's/^riven: /  C /'
missing=""
for m in UPDATE_OK REPORT_OK UPDATE-ROLLBACK_OK UNDO_OK SNAPSHOT-BOOT_OK SNAPSHOT-PERSIST_OK; do grep -q "$m" "$SERIAL" || missing="$missing $m"; done
final=FAIL; [[ $result == DONE && -z "$missing" ]] && final=PASS
line="$(date -u +%FT%TZ) mode=update-uefi result=$final seconds=$elapsed accel=${qemu_accel[1]} repo=$(basename "$REPO")${missing:+ missing:$missing}"
echo "$line" >> "$RIVEN_OUT/test-results/history.log"
[[ $final == PASS ]] && ok "$line" || { warn "$line (serial: $SERIAL)"; exit 1; }
