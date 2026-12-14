#!/bin/bash
# RIVEN Repair. Start it by double-clicking "Repair RIVEN" in this folder, or in a terminal:
#   bash repair.sh                (in this folder: right-click empty space > Open Terminal Here, or Shift+F4)
#   bash /media/len/*/RivenRepair/repair.sh
# Test / no questions:  sudo bash repair.sh --yes --no-gui --windows-root DIR --report-dir DIR
kit="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if ! command -v python3 >/dev/null; then
    echo "python3 is missing: RIVEN Repair cannot run." >&2
    exit 2
fi
python3 -I -B "$kit/lib/riven_repair.py" start --kit "$kit" "$@"
rc=$?
echo
if [ "$rc" -eq 0 ]; then echo "RIVEN Repair finished. You can close this window."; else echo "RIVEN Repair stopped (code $rc). You can close this window."; fi
exit $rc
