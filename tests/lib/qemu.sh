# shellcheck shell=bash
# RIVEN QEMU test helpers, shared by tests/desktop and tests/installer. Source after
# build/lib/common.sh. Callers set: R (results dir), MON (monitor socket), SERIAL (serial
# log), PHASE (screenshot name prefix, may be empty), qpid (QEMU's PID).
#
# Keyboard input reaches the VM through QEMU's own virtual keyboard (monitor "sendkey"),
# exactly like a real keyboard. The guest asks for keys by printing "riven: KEYS ..." /
# "riven: TYPE ..." on the serial console (usr/lib/riven/tests/lib.sh).

# Without KVM, QEMU emulates the CPU (TCG). TCG faults on masked-off lanes of AVX2
# vpmaskmovd, which real CPUs never do; Qt uses that instruction in its image code, so
# KWin crashed under TCG. Tests therefore emulate a coherent CPU model without AVX2.
qemu_accel=(-accel tcg,thread=multi); qemu_cpu=(-cpu "${RIVEN_QEMU_CPU:-Nehalem-v2}")
[[ -w /dev/kvm ]] && { qemu_accel=(-accel kvm); qemu_cpu=(-cpu host); }

# qemu_firmware <bios|uefi> <vars-file> — sets qemu_fw for the chosen firmware.
qemu_firmware() {
  qemu_fw=()
  if [[ "$1" == uefi ]]; then
    local code=/usr/share/OVMF/OVMF_CODE_4M.fd
    [[ -f "$code" ]] || code=/usr/share/OVMF/OVMF_CODE.fd
    [[ -f "$2" ]] || cp -f "${code/CODE/VARS}" "$2"
    qemu_fw=(-drive "if=pflash,format=raw,readonly=on,file=$code" -drive "if=pflash,format=raw,file=$2")
  fi
}

mon() { python3 - "$MON" "$1" <<'PY'
import socket, sys, time
s = socket.socket(socket.AF_UNIX); s.settimeout(5)
try:
    s.connect(sys.argv[1]); time.sleep(0.2); s.recv(4096)
    s.sendall((sys.argv[2] + "\n").encode()); time.sleep(0.4); s.recv(4096)
except Exception as e:
    print("monitor:", e, file=sys.stderr)
PY
}

sendtext() {  # type ASCII text with QEMU key names
  local s="$1" i c k
  for (( i = 0; i < ${#s}; i++ )); do
    c="${s:i:1}"
    case "$c" in
      " ") k=spc ;; ".") k=dot ;; "=") k=equal ;; "-") k=minus ;; "_") k=shift-minus ;; "/") k=slash ;;
      [A-Z]) k="shift-${c,,}" ;; *) k="$c" ;;
    esac
    mon "sendkey $k 40"     # short press: a slow guest must not see a held key
  done
}

KEYDONE=0
inputs() {  # press the keys the guest asks for (KEYS/TYPE lines), once each, in order
  local lines n i line k
  mapfile -t lines < <(grep -a -o 'riven: \(KEYS\|TYPE\) .*' "$SERIAL" | tr -d $'\r')
  n=${#lines[@]}
  for (( i = KEYDONE; i < n; i++ )); do
    line=${lines[i]#riven: }
    case $line in
      KEYS\ *) for k in ${line#KEYS }; do mon "sendkey $k"; done ;;
      TYPE\ *) sendtext "${line#TYPE }" ;;
    esac
  done
  KEYDONE=$n
  return 0
}

shots() {  # one screenshot per "riven: SHOT <name>" line
  local name
  while IFS= read -r name; do
    if [[ -n "$name" && ! -f "$R/${PHASE:+$PHASE-}$name.png" ]]; then mon "screendump $R/${PHASE:+$PHASE-}$name.png -f png"; fi
  done < <(grep -a -o 'riven: SHOT [a-z0-9-]*' "$SERIAL" | awk '{print $3}')
  return 0
}

# grub_wait <name> [seconds] — wait for the themed GRUB menu and keep that frame as
# evidence ($R/<name>.png). A broken theme (plain text menu, error screen) never reaches
# the size threshold, so the caller fails instead of booting something else.
grub_wait() {
  local name="$1" t="${2:-60}" i
  for (( i = 0; i < t; i++ )); do
    kill -0 "$qpid" 2>/dev/null || return 1
    mon "screendump $R/grub-probe.png -f png"
    if (( $(stat -c %s "$R/grub-probe.png" 2>/dev/null || echo 0) > 60000 )); then
      mv -f "$R/grub-probe.png" "$R/$name.png"
      return 0
    fi
    sleep 1
  done
  rm -f "$R/grub-probe.png"
  return 1
}

# live_test_entry desktop|greeter — on the live ISO's menu, move to an automated test entry
# (main menu: RIVEN, automatic sign-in, More options ›; the tests are items 4 and 5 of the
# submenu). Leaves it highlighted; the caller presses Enter (or "e" to edit it).
live_test_entry() {
  local n=3
  [[ "$1" == greeter ]] && n=4
  mon "sendkey down"; mon "sendkey down"; mon "sendkey ret"; sleep 1
  for (( ; n > 0; n-- )); do mon "sendkey down"; done
}

# installed_snapshot_entry — on an installed system's menu, open "RIVEN snapshots" (the last
# entry) and leave its first item (the newest snapshot) highlighted.
installed_snapshot_entry() {
  mon "sendkey end"; mon "sendkey ret"; sleep 1
}
