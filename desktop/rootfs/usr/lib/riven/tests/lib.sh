# RIVEN in-guest test helpers (sourced; run as root by riven-desktop-probe).
# Inert unless the kernel command line carries riven.test=... (test boots only).
out() { echo "riven: $*" > /dev/ttyS0 2>/dev/null; echo "riven: $*" > /dev/kmsg 2>/dev/null; }
shot() { out "SHOT $1"; sleep "${2:-6}"; }            # the host takes a screenshot per SHOT line

# The password the automated installer gives the test account (tests only; also typed by
# the host at the login and lock screens).
TEST_PASSWORD=Kv7-Riven-Lantern-29

session_user() {  # the user owning the graphical session (live: riven; installed: whoever logged in)
  loginctl list-sessions --no-legend 2>/dev/null | awk '{print $3}' | while read -r u; do
    [ "$u" != sddm ] && [ -n "$u" ] && { echo "$u"; break; }
  done
}
user=${RIVEN_TEST_USER:-$(session_user)}
user=${user:-riven}
asuser() {
  _uid=$(id -u "$user" 2>/dev/null || echo 1000)
  runuser -u "$user" -- env DBUS_SESSION_BUS_ADDRESS="unix:path=/run/user/$_uid/bus" XDG_RUNTIME_DIR="/run/user/$_uid" "$@"
}
app() {
  asuser env WAYLAND_DISPLAY=wayland-0 XDG_SESSION_TYPE=wayland XDG_CURRENT_DESKTOP=RIVEN:KDE \
    QT_QPA_PLATFORMTHEME=kde KDE_SESSION_VERSION=6 "$@" >>"/home/$user/.local/state/riven/tour.log" 2>&1 &
}

# Keyboard input for automation: the host presses the keys on the VM's own
# virtual keyboard (QEMU sendkey) when it sees a KEYS/TYPE line on the serial
# console, so input arrives exactly like a real keyboard's. Key names are QEMU's.
# Key requests go to the serial port only, never the kernel log: TYPE lines can carry the
# test password, and the system log ends up in diagnostic reports.
out_serial() { echo "riven: $*" > /dev/ttyS0 2>/dev/null; }
keys() { out_serial "KEYS $*"; sleep "${KEY_WAIT:-4}"; }  # e.g. keys alt-n ; keys tab tab
alt() { keys "alt-$1"; }                                 # alt n -> Alt+N
tab() { keys tab; }
enter() { keys ret; }
typetext() { out_serial "TYPE $1"; sleep $(( ${#1} / 2 + 4 )); }

# lock_test [password] — lock the session (KWin's screen locker shows RIVEN's lock screen),
# unlock it with the keyboard, check logind's view before and after. Prints LOCK_OK/LOCK_FAIL.
lock_test() {
  sid=$(loginctl list-sessions --no-legend 2>/dev/null | awk -v u="$user" '$3 == u {print $1; exit}')
  [ -n "$sid" ] || { out "LOCK_FAIL no session for $user"; return 1; }
  loginctl lock-session "$sid"
  sleep 15
  locked=$(loginctl show-session "$sid" -p LockedHint --value)
  greeter=$(pgrep -c -f kscreenlocker_greet)
  shot lock-screen 3
  [ -n "${1:-}" ] && typetext "$1"
  keys ret
  sleep 12
  if [ "$(loginctl show-session "$sid" -p LockedHint --value)" = yes ]; then keys ret; sleep 10; fi   # passwordless: Enter on "Press Enter to unlock"
  after=$(loginctl show-session "$sid" -p LockedHint --value)
  greeter_after=$(pgrep -c -f kscreenlocker_greet)
  shot after-unlock 3
  out "LOCK locked=$locked greeter=$greeter -> after unlock: locked=$after greeter=$greeter_after"
  journalctl -b --no-pager -o cat 2>/dev/null | grep -i -E 'lockscreen|kscreenlocker|screen locker' | tail -n 8 | while IFS= read -r l; do out "LOCK-LOG $l"; done
  if [ "$locked" = yes ] && [ "$greeter" -ge 1 ] && [ "$after" = no ] && [ "$greeter_after" = 0 ]; then
    out "LOCK_OK"; return 0
  fi
  out "LOCK_FAIL"; return 1
}

# report_test — run riven-report as root (with the system log) and as the user (without),
# then look for personal details in both archives. Prints REPORT_OK/REPORT_FAIL.
report_test() {
  d=/run/riven-report-test; rm -rf "$d"; mkdir -p "$d/root" "$d/user" "$d/x"; chmod 1777 "$d/user"
  /usr/bin/riven-report --yes --output "$d/root" >"$d/root.log" 2>&1; rc_root=$?
  asuser /usr/bin/riven-report --yes --no-system --output "$d/user" >"$d/user.log" 2>&1; rc_user=$?
  for f in "$d"/root/*.tar.gz "$d"/user/*.tar.gz; do [ -f "$f" ] && tar -C "$d/x" -xzf "$f"; done
  leaks=""
  for m in $(cat /sys/class/net/*/address 2>/dev/null | grep -v '^00:00:00:00:00:00$'); do
    grep -rqiF "$m" "$d/x" && leaks="$leaks mac:$m"
  done
  mid=$(cat /etc/machine-id 2>/dev/null); [ -n "$mid" ] && grep -rqF "$mid" "$d/x" && leaks="$leaks machine-id"
  if [ "$user" != riven ]; then grep -rqw "$user" "$d/x" && leaks="$leaks user:$user"; fi
  h=$(hostname); if [ "$h" != riven ]; then grep -rqw "$h" "$d/x" && leaks="$leaks host:$h"; fi
  grep -rqF "$TEST_PASSWORD" "$d/x" && leaks="$leaks password"
  files=$(ls "$d/x"/*/ 2>/dev/null | tr '\n' ' ')
  journal=$(grep -c . "$d"/x/*/journal.txt 2>/dev/null | awk -F: '{s += $NF} END {print s + 0}')
  out "REPORT root rc=$rc_root user rc=$rc_user files: $files journal-lines=$journal leaks:${leaks:- none}"
  if [ "$rc_root" = 0 ] && [ "$rc_user" = 0 ] && [ -z "$leaks" ] && [ "$journal" -gt 20 ]; then
    out "REPORT_OK"; return 0
  fi
  tail -n 5 "$d/root.log" "$d/user.log" | while IFS= read -r l; do out "REPORT-LOG $l"; done
  out "REPORT_FAIL"; return 1
}
