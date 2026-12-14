#!/usr/bin/env bash
# One-time mechanical rename ORBIT -> RIVEN (RIVEN Plan 01, Task 1). Paths and text,
# outside the history allowlist; binary files are never edited (checked by sha256).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
ALLOW='^(CHANGELOG\.md|DECISIONS\.md|BUILD_STATUS\.md|backups/|out/|riven-concepts/|docs/superpowers/|\.superpowers/|tests/brand/no-orbit-left\.sh|build/tools/rename-orbit-to-riven\.sh)'
BINEXT='\.(png|jpg|ogg|oga|pgp|gpg|ttf|otf|woff2?|iso|gz|xz|zst|bin)$'
git diff --quiet && git diff --cached --quiet || { echo "refusing: tracked changes present, commit first" >&2; exit 2; }

map() { sed -e 's/orbiting/circling/g' -e 's/O R B I T/R I V E N/g' -e 's/ORBIT_/RIVEN_/g' -e 's/ORBIT/RIVEN/g' -e 's/Orbit/Riven/g' -e 's/orbit/riven/g'; }

mapfile -t ALL < <(git ls-files | grep -vE "$ALLOW")
# binary fingerprints before
declare -A SUM
for f in "${ALL[@]}"; do
  if [[ "$f" =~ $BINEXT ]] || { [ -f "$f" ] && ! grep -Iq . "$f" 2>/dev/null && [ -s "$f" ]; }; then SUM["$(printf '%s' "$f" | map)"]=$(sha256sum "$f" | cut -d' ' -f1); fi
done

# 1) text contents
edited=0
for f in "${ALL[@]}"; do
  [ -f "$f" ] || continue
  [[ "$f" =~ $BINEXT ]] && continue
  grep -Iq . "$f" 2>/dev/null || continue
  if grep -qiE 'orbit|o r b i t' "$f"; then
    sed -i -e 's/orbiting/circling/g' -e 's/O R B I T/R I V E N/g' -e 's/ORBIT_/RIVEN_/g' -e 's/ORBIT/RIVEN/g' -e 's/Orbit/Riven/g' -e 's/orbit/riven/g' "$f"
    edited=$((edited+1))
  fi
done
echo "text files edited: $edited"

# 2) paths
moved=0
for f in "${ALL[@]}"; do
  grep -qi orbit <<<"$f" || continue
  n=$(printf '%s' "$f" | map)
  mkdir -p "$(dirname "$n")"
  git mv -k "$f" "$n"; moved=$((moved+1))
done
find . -path ./.git -prune -o -type d -empty -iname '*orbit*' -print -delete >/dev/null 2>&1 || true
find . -path ./.git -prune -o -path ./riven-concepts -prune -o -path ./backups -prune -o -path ./out -prune -o -type d -iname '*orbit*' -empty -delete 2>/dev/null || true
echo "paths moved: $moved"

# 3) version + codename
sed -i -e 's/^RIVEN_VERSION=.*/RIVEN_VERSION="1.0.0-dev1"/' -e 's/^RIVEN_CODENAME=.*/RIVEN_CODENAME="Prime"/' build/config/versions.env

# 4) binaries untouched
bad=0
for p in "${!SUM[@]}"; do
  [ "$(sha256sum "$p" | cut -d' ' -f1)" = "${SUM[$p]}" ] || { echo "CHANGED BINARY: $p" >&2; bad=1; }
done
[ "$bad" -eq 0 ] && echo "binaries_untouched: ok (${#SUM[@]} files)" || { echo "binaries_untouched: FAIL"; exit 1; }
git add -A -- . ':!riven-concepts' ':!backups' ':!out'
