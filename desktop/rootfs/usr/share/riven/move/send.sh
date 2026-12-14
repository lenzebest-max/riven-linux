#!/bin/sh
# RIVEN Move sender for macOS and Linux. Your RIVEN computer made this script for this transfer only:
# it lists what can be moved, waits for you to choose on the RIVEN computer, then sends just that,
# directly over your home network. Nothing is installed here and nothing is sent anywhere else.
BASE="@@BASE@@"
AUTO="${RIVEN_MOVE_AUTO:-}"
OS="${RIVEN_MOVE_OS:-}"
if [ -z "$OS" ]; then
  case "$(uname -s)" in Darwin) OS=mac ;; *) OS=linux ;; esac
fi
if [ "$OS" = mac ]; then
ITEMS='@@ITEMS_MAC@@'
else
ITEMS='@@ITEMS_LINUX@@'
fi
export COPYFILE_DISABLE=1          # macOS: no ._ resource-fork files in the archive
SKIP="cache2 startupCache crashes minidumps datareporting saved-telemetry-pings shader-cache safebrowsing lock .parentlock parent.lock GPUCache"

say() { printf '%s\n' "$*"; }
ask() { [ -n "$AUTO" ] && return 0; printf '%s' "$*"; read -r _ < /dev/tty; }
json_str() { printf '"%s"' "$(printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' | tr -d '\000-\037')"; }
command -v curl >/dev/null 2>&1 || { say "RIVEN Move needs curl on this computer."; exit 1; }
command -v tar >/dev/null 2>&1 || { say "RIVEN Move needs tar on this computer."; exit 1; }
cd "$HOME" || exit 1
T=$(mktemp -d 2>/dev/null || mktemp -d -t rivenmove)
trap 'rm -rf "$T"' EXIT INT TERM
mkdir -p "$T/paths"

xdg_dir() {
  d=""
  if [ "$OS" = linux ] && command -v xdg-user-dir >/dev/null 2>&1; then d=$(xdg-user-dir "$1" 2>/dev/null); fi
  if [ -n "$d" ] && [ "$d" != "$HOME" ] && [ "${d#"$HOME"/}" != "$d" ]; then printf '%s' "${d#"$HOME"/}"; return; fi
  case "$1" in DESKTOP) printf Desktop ;; DOCUMENTS) printf Documents ;; DOWNLOAD) printf Downloads ;;
    PICTURES) printf Pictures ;; MUSIC) printf Music ;; VIDEOS) printf Videos ;; *) printf '%s' "$1" ;; esac
}

scan() {
  rm -f "$T/paths/"*
  printf '%s\n' "$ITEMS" | while IFS='|' read -r id group kind rel pat; do
    [ -n "$id" ] || continue
    case "$rel" in @*) rel=$(xdg_dir "${rel#@}") ;; esac
    case "$kind" in
      dir) [ -d "$rel" ] && [ ! -L "$rel" ] && printf '%s\n' "$rel" >> "$T/paths/$id" ;;
      file) [ -f "$rel" ] && printf '%s\n' "$rel" >> "$T/paths/$id" ;;
      bookmarks)
        for f in "$rel/Bookmarks" "$rel"/*/Bookmarks; do [ -f "$f" ] && printf '%s\n' "$f" >> "$T/paths/$id"; done ;;
      glob)
        [ -d "$rel" ] && for f in "$rel"/*; do
          [ -f "$f" ] && basename "$f" | grep -i -E -q "$pat" && printf '%s\n' "$f" >> "$T/paths/$id"
        done ;;
    esac
  done
}

say ""
say "  RIVEN Move · sending from this $( [ "$OS" = mac ] && echo Mac || echo computer ) to your RIVEN computer"
say ""
if pgrep -x firefox >/dev/null 2>&1 || pgrep -x thunderbird >/dev/null 2>&1 || pgrep -f "Google Chrome" >/dev/null 2>&1; then
  ask "  Please close Firefox, Chrome and Thunderbird first, then press Enter. "
fi
scan
if [ -s "$T/paths/browser.chromium" ] && [ ! -s "$T/paths/passwords.export" ] && [ -z "$AUTO" ]; then
  say "  Passwords saved in Chrome, Edge or Brave can come too:"
  say "  in the browser open Settings > Passwords > Export passwords and save the file in Downloads."
  ask "  Press Enter when done (or just press Enter to skip). "
  scan
fi

say "  Looking at what is on this computer..."
{
  printf '{"os":"%s","host":%s,"user":%s,"items":[' "$OS" "$(json_str "$(hostname 2>/dev/null || echo computer)")" "$(json_str "$(id -un)")"
  first=1
  for f in "$T/paths/"*; do
    [ -f "$f" ] || continue
    id=$(basename "$f")
    kb=0
    while IFS= read -r p; do
      s=$(du -sk "$p" 2>/dev/null | awk '{print $1}'); kb=$((kb + ${s:-0}))
    done < "$f"
    [ $first = 1 ] || printf ','
    first=0
    printf '{"id":"%s","bytes":%s,"paths":[' "$id" "$((kb * 1024))"
    sep=""
    while IFS= read -r p; do printf '%s%s' "$sep" "$(json_str "$p")"; sep=","; done < "$f"
    printf ']}'
  done
  printf '],"apps":['
  {
    if [ "$OS" = mac ]; then
      ls /Applications "$HOME/Applications" 2>/dev/null | grep '\.app$'
    else
      command -v dpkg-query >/dev/null 2>&1 && dpkg-query -W -f='${Package}\n' 2>/dev/null
      command -v rpm >/dev/null 2>&1 && rpm -qa --qf '%{NAME}\n' 2>/dev/null
      command -v pacman >/dev/null 2>&1 && pacman -Qq 2>/dev/null
      command -v flatpak >/dev/null 2>&1 && flatpak list --app --columns=application 2>/dev/null
      command -v snap >/dev/null 2>&1 && snap list 2>/dev/null | awk 'NR>1{print $1}'
    fi
  } | sort -u | head -n 3000 > "$T/apps"
  sep=""
  while IFS= read -r a; do printf '%s%s' "$sep" "$(json_str "$a")"; sep=","; done < "$T/apps"
  printf '],"wifi":0}'
} > "$T/manifest.json"

curl -fsS -H 'Content-Type: application/json' --data-binary @"$T/manifest.json" "$BASE/manifest" >/dev/null || {
  say "  Could not reach your RIVEN computer. Is RIVEN Move still open there, and are both on the same network?"; exit 1; }
say "  Connected. Now choose what to move on your RIVEN computer, then press Move."

n=0
while :; do
  plan=$(curl -fsS "$BASE/plan" 2>/dev/null)
  case "$plan" in
    *'"go"'*) break ;;
    *'"cancel"'*) say "  Cancelled on the RIVEN computer."; exit 0 ;;
  esac
  n=$((n + 1)); [ $n -gt 900 ] && { say "  Gave up waiting (30 minutes)."; exit 1; }
  sleep 2
done

errors=""
for id in $(printf '%s' "$plan" | tr ',[]{}' '\n\n\n\n\n' | grep -o '"[a-z]*\.[a-z]*"' | tr -d '"'); do
  [ -f "$T/paths/$id" ] || continue
  say "  Sending $id..."
  set --
  for x in $SKIP; do set -- "$@" "--exclude=$x"; done
  set -- "$@" --
  while IFS= read -r p; do set -- "$@" "$p"; done < "$T/paths/$id"
  if ! tar -cf - "$@" 2>/dev/null | curl -fsS -T - "$BASE/item/$id" >/dev/null; then
    errors="$errors$(json_str "$id could not be sent completely"),"
  fi
done
curl -fsS -H 'Content-Type: application/json' --data-binary "{\"errors\":[${errors%,}]}" "$BASE/done" >/dev/null
if [ -s "$T/paths/passwords.export" ] && [ -z "$AUTO" ]; then
  printf '  Delete the exported password file from this computer now? [Y/n] '
  read -r a < /dev/tty
  case "$a" in n|N) ;; *) while IFS= read -r p; do rm -f "$p"; done < "$T/paths/passwords.export"; say "  Deleted." ;; esac
fi
say "  Done. Your RIVEN computer is putting everything in place."
