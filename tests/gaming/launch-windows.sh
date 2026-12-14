#!/usr/bin/env bash
set -eu
launcher="$(cd "$(dirname "$0")/../.." && pwd)/desktop/rootfs/usr/lib/riven/riven-run-windows"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
export PATH="$tmp:$PATH" WINEPREFIX="$tmp/test prefix" MSYS2_ARG_CONV_EXCL='*'
printf '#!/bin/sh\nexit 0\n' >notify-send
cp notify-send flock
printf '#!/bin/sh\ntouch "$WINEPREFIX/system.reg"\n' >wineboot
printf '#!/bin/sh\necho "$2"\n' >winepath
cat >wine <<'EOF'
#!/bin/sh
printf '<%s>' "$@"
exit "${WINE_RESULT:-0}"
EOF
chmod +x wine wineboot winepath notify-send flock
for ext in MSI CmD LNK exe; do
  file="sample app.$ext"
  touch "$file"
  case "$ext" in
    MSI) expected='<msiexec></i>' ;;
    CmD) expected='<cmd></c>' ;;
    *) expected='<start></unix>' ;;
  esac
  actual=$(sh "$launcher" "$file" "two words" --flag)
  [[ "$actual" == "$expected<$tmp/$file><two words><--flag>" ]] || { echo "$actual"; exit 1; }
done
result=0
WINE_RESULT=23 sh "$launcher" "$file" >/dev/null || result=$?
[[ "$result" == 23 ]]
echo 'Windows launcher routing and error propagation passed'
