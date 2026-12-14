#!/usr/bin/env bash
# Fetch and verify the LFS 13.1-systemd source set.
#
# - Only files listed in the upstream systemd-edition `md5sums` are fetched
#   (the shared wget-list also contains sysvinit-only items).
# - Each file must match the LFS-published MD5.
# - On first verification its SHA-256 is recorded in sha256.manifest (TOFU,
#   anchored by HTTPS + the LFS MD5). Later runs verify against SHA-256 too,
#   so a file can never silently change after it was first pinned.
#
# Files already in $RIVEN_SOURCES/lfs are verified, not re-downloaded.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
ensure_dirs

HERE="$RIVEN_ROOT/base-system/lfs"
DEST="$RIVEN_SOURCES/lfs"
MANIFEST="$HERE/sha256.manifest"
mkdir -p "$DEST"
touch "$MANIFEST"

fetched=0 verified=0 failed=0
while read -r md5 name; do
  url="$(grep -F "/$name" "$HERE/wget-list" | head -n1)"
  [[ -n "$url" ]] || { warn "no URL for $name in wget-list"; failed=$((failed + 1)); continue; }
  file="$DEST/$name"
  if [[ ! -f "$file" ]]; then
    curl --fail --location --proto '=https,http' --retry 3 -s -o "$file.part" "$url" \
      && mv "$file.part" "$file" || { warn "download failed: $url"; failed=$((failed + 1)); continue; }
    fetched=$((fetched + 1))
  fi
  if ! echo "$md5  $file" | md5sum --check --status; then
    warn "MD5 mismatch: $name"; mv "$file" "$file.bad"; failed=$((failed + 1)); continue
  fi
  sum="$(sha256sum "$file" | cut -d' ' -f1)"
  pinned="$(awk -v n="$name" '$2 == n {print $1}' "$MANIFEST")"
  if [[ -z "$pinned" ]]; then
    echo "$sum  $name" >> "$MANIFEST"
  elif [[ "$pinned" != "$sum" ]]; then
    warn "SHA-256 differs from pinned manifest: $name"; failed=$((failed + 1)); continue
  fi
  verified=$((verified + 1))
done < "$HERE/md5sums"

sort -k2 -o "$MANIFEST" "$MANIFEST"
(( failed == 0 )) || die "$failed LFS source(s) failed (fetched $fetched, verified $verified)"
ok "LFS sources: $verified verified ($fetched downloaded) in $DEST"
