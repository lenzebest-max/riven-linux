# shellcheck shell=bash
# RIVEN build system — shared helpers. Sourced by build/riven-build and stages.

set -euo pipefail

RIVEN_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
# shellcheck source=../config/versions.env
source "$RIVEN_ROOT/build/config/versions.env"

# Build workspace must live on a native Linux filesystem: /mnt/c (DrvFs) is
# case-insensitive, ignores Unix permissions and is ~10x slower for builds.
# Desktop-track stages run as root (chroot, mounts). Root defaults to the
# repo owner's work dir so both kinds of stage share one $RIVEN_WORK.
if [[ -z "${RIVEN_WORK:-}" && $EUID -eq 0 ]]; then
  _owner_home="$(getent passwd "$(stat -c %U "$RIVEN_ROOT")" | cut -d: -f6 || true)"
  [[ -n "$_owner_home" && "$_owner_home" != / ]] && RIVEN_WORK="$_owner_home/riven-work"
fi
RIVEN_WORK="${RIVEN_WORK:-$HOME/riven-work}"
RIVEN_SOURCES="$RIVEN_WORK/sources"   # verified upstream tarballs
RIVEN_SRC="$RIVEN_WORK/src"           # extracted, per-version source trees
RIVEN_STAGING="$RIVEN_WORK/staging"   # intermediate build products
RIVEN_OUT="$RIVEN_WORK/out"           # final artifacts (kernel, initramfs, ISO)
RIVEN_LOGS="$RIVEN_WORK/logs"

RIVEN_JOBS="${RIVEN_JOBS:-$(nproc)}"

# Reproducibility knobs honoured by kbuild, xorriso, tar and friends.
export SOURCE_DATE_EPOCH="${SOURCE_DATE_EPOCH:-$RIVEN_SOURCE_DATE_EPOCH}"
export KBUILD_BUILD_TIMESTAMP="@$SOURCE_DATE_EPOCH"
export KBUILD_BUILD_USER="riven"
export KBUILD_BUILD_HOST="riven-build"
export LC_ALL=C.UTF-8
export TZ=UTC
umask 022

if [[ -t 1 ]]; then
  _c_dim=$'\e[2m'; _c_ok=$'\e[1;37m'; _c_warn=$'\e[33m'; _c_err=$'\e[31m'; _c_off=$'\e[0m'
else
  _c_dim=""; _c_ok=""; _c_warn=""; _c_err=""; _c_off=""
fi

log()  { printf '%s[riven]%s %s\n' "$_c_dim" "$_c_off" "$*"; }
ok()   { printf '%s[ ok  ]%s %s\n' "$_c_ok" "$_c_off" "$*"; }
warn() { printf '%s[warn ]%s %s\n' "$_c_warn" "$_c_off" "$*" >&2; }
die()  { printf '%s[fail ]%s %s\n' "$_c_err" "$_c_off" "$*" >&2; exit 1; }

require_native_fs() {
  case "$RIVEN_WORK" in
    /mnt/*) die "RIVEN_WORK ($RIVEN_WORK) is on a Windows mount. Use a path inside the Linux filesystem, e.g. \$HOME/riven-work." ;;
  esac
}

ensure_dirs() {
  require_native_fs
  mkdir -p "$RIVEN_SOURCES" "$RIVEN_SRC" "$RIVEN_STAGING" "$RIVEN_OUT" "$RIVEN_LOGS"
}

# fetch_verified <url> <sha256> — download into $RIVEN_SOURCES once, verify always.
fetch_verified() {
  local url="$1" sum="$2" file
  file="$RIVEN_SOURCES/$(basename "$url")"
  if [[ ! -f "$file" ]]; then
    log "fetching $(basename "$url")"
    curl --fail --location --proto '=https' --tlsv1.2 --retry 3 -o "$file.part" "$url"
    mv "$file.part" "$file"
  fi
  if ! echo "$sum  $file" | sha256sum --check --status; then
    mv "$file" "$file.bad"
    die "checksum mismatch for $(basename "$url") (moved to $file.bad)"
  fi
  ok "verified $(basename "$url")"
}

# extract_once <tarball> <dest-dir> — extract into a fresh tree if not present.
extract_once() {
  local tarball="$1" dest="$2"
  [[ -d "$dest" ]] && return 0
  log "extracting $(basename "$tarball")"
  local tmp="$dest.tmp"
  rm -rf "$tmp"; mkdir -p "$tmp"
  tar -xf "$tarball" -C "$tmp" --strip-components=1
  mv "$tmp" "$dest"
}

# run_logged <logname> <cmd...> — run with full output to a log, tail on failure.
run_logged() {
  local name="$1"; shift
  local logfile="$RIVEN_LOGS/$name.log"
  log "$name (log: $logfile)"
  if ! "$@" >"$logfile" 2>&1; then
    tail -n 40 "$logfile" >&2
    die "$name failed — full log at $logfile"
  fi
}

# Normalise mtimes so archive outputs do not depend on build time.
clamp_mtimes() {
  find "$1" -exec touch -h -d "@$SOURCE_DATE_EPOCH" {} +
}

# verify_kconfig <fragment> <.config> — every line of the fragment must be in
# the final config. Kconfig silently drops values whose dependencies are unmet;
# RIVEN treats that as a build error. Returns the number of mismatches.
verify_kconfig() {
  local fragment="$1" config="$2" missing=0 line want sym have
  while IFS= read -r line; do
    if [[ "$line" =~ ^(CONFIG_[A-Za-z0-9_]+)= ]] || [[ "$line" =~ ^#\ (CONFIG_[A-Za-z0-9_]+)\ is\ not\ set ]]; then
      want="$line"; sym="${BASH_REMATCH[1]}"
    else
      continue
    fi
    have="$(grep -E "^(${sym}=|# ${sym} is not set)" "$config" || true)"
    if [[ "$want" == "# $sym is not set" && -z "$have" ]]; then continue; fi
    if [[ "$have" != "$want" ]]; then
      warn "kconfig ($(basename "$fragment")): wanted '$want', got '${have:-<absent>}'"
      missing=$((missing + 1))
    fi
  done < "$fragment"
  return "$missing"
}
