#!/bin/bash
# Run against a private copy of the completed stage 55 workspace.
set -euo pipefail
img="${RIVEN_WORK:?set RIVEN_WORK to a private build workspace}/staging/desktop/image"
[[ -s "$img.kernel" && -f "$img/etc/environment" ]]
if ! grep -q '^MALLOC_ARENA_MAX=' "$img/etc/environment"; then
  printf '\nMALLOC_ARENA_MAX=2\nMALLOC_TRIM_THRESHOLD_=131072\n' >> "$img/etc/environment"
fi
# Start Control Center on first use. Keep the launcher and application intact.
preload="$img/etc/xdg/autostart/org.riven.control-preload.desktop"
grep -qx 'Hidden=true' "$preload" || echo Hidden=true >> "$preload"
export RIVEN_COMPACT_ISO=1
exec bash "$(dirname "$0")/../stages/60-iso-desktop.sh"
