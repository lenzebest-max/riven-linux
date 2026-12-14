#!/usr/bin/env bash
# RIVEN identity in the built riven-base package (Plan 01, Task 2). Usage: identity-test.sh [packages-dir]
set -uo pipefail
P="${1:-$HOME/riven-work/out/packages}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
deb=$(ls -t "$P"/riven-base_*.deb 2>/dev/null | head -1)
[ -n "$deb" ] || { echo "FAIL: no riven-base package in $P"; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
dpkg-deb -x "$deb" "$T"
fail=0
chk() { if grep -qxF "$2" "$T/usr/lib/os-release"; then echo "$1: ok"; else echo "$1: FAIL (want $2)"; fail=1; fi; }
chk name 'NAME="RIVEN Linux"'
chk id 'ID=riven'
chk id_like 'ID_LIKE=debian'
chk version_id 'VERSION_ID="1.0"'
chk pretty 'PRETTY_NAME="RIVEN Linux 1.0.0-public-beta1 (Leviathan)"'
chk codename 'VERSION_CODENAME=trixie'
banner="$ROOT/riven-concepts/brand/logos/riven-terminal-banner.txt"
if grep -qF "$(sed -n 2p "$banner")" "$T/etc/issue.d/riven.issue"; then echo "banner: ok"; else echo "banner: FAIL"; fail=1; fi
m=$(dpkg-deb -f "$deb" Maintainer)
[ "$m" = "RIVEN Linux <riven@example.invalid>" ] && echo "maintainer: ok" || { echo "maintainer: FAIL ($m)"; fail=1; }
[ "$fail" -eq 0 ] && echo PASS || echo FAIL
exit "$fail"
