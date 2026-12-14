#!/usr/bin/env bash
# Guard: no ORBIT naming outside the history allowlist (RIVEN Plan 01).
# Exit 0 = clean, 1 = findings. Run from anywhere inside the repository.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
ALLOW='^(CHANGELOG\.md|DECISIONS\.md|BUILD_STATUS\.md|continueriven\.md|backups/|out/|riven-concepts/|docs/superpowers/|\.superpowers/|tests/brand/no-orbit-left\.sh|build/tools/rename-orbit-to-riven\.sh)'
PATTERN='orbit|o r b i t'
fail=0
match() { grep -qiE "$PATTERN" <<<"$1"; }

# self-check: the matcher must catch the spaced wordmark
if match 'O R B I T'; then echo "spaced_wordmark_caught: ok"; else echo "spaced_wordmark_caught: FAIL"; fail=1; fi

mapfile -t files < <(git ls-files | grep -vE "$ALLOW")

hits=0
for f in "${files[@]}"; do
  [ -f "$f" ] || continue
  grep -Iq . "$f" 2>/dev/null || continue           # skip binary/empty
  n=$(grep -ciE "$PATTERN" "$f" || true)
  if [ "${n:-0}" -gt 0 ]; then hits=$((hits+1)); [ "$hits" -le 15 ] && echo "  text: $f ($n)"; fi
done
if [ "$hits" -gt 0 ]; then echo "orbit_mentions: FAIL ($hits files)"; fail=1; else echo "orbit_mentions: ok"; fi

paths=$(printf '%s\n' "${files[@]}" | grep -ciE 'orbit' || true)
if [ "${paths:-0}" -gt 0 ]; then echo "orbit_paths: FAIL ($paths paths)"; printf '%s\n' "${files[@]}" | grep -iE 'orbit' | head -5 | sed 's/^/  path: /'; fail=1; else echo "orbit_paths: ok"; fi

if printf '%s\n' "${files[@]}" | xargs -d '\n' grep -IlE '\borbit\.(test|snapshot|autologin|install)' 2>/dev/null | grep -q . \
   && printf '%s\n' "${files[@]}" | xargs -d '\n' grep -IlE '\briven\.(test|snapshot|autologin|install)' 2>/dev/null | grep -q .; then
  echo "no_mixed_kernel_params: FAIL"; fail=1
else echo "no_mixed_kernel_params: ok"; fi

[ "$fail" -eq 0 ] && echo "PASS" || echo "FAIL"
exit "$fail"
