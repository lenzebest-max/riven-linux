#!/usr/bin/env bash
# Stage 45 — RIVEN's own packages (D-029), built in the trixie SDK.
#
# One Debian source package, "riven", built from a clean copy of this repository plus
# packages/riven/debian: RIVEN Shell and Control Center (CMake, unit tests run by
# dh_auto_test), generated artwork and sounds, the desktop/rootfs overlay split into
# packages, the lock screen, riven-report and the repository key. Version:
# $RIVEN_PKG_VERSION (versions.env).
#
# Output: $RIVEN_OUT/packages/*.deb (+ .buildinfo/.changes)
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/sdk.sh"
ensure_dirs
[[ -f "$RIVEN_ROOT/packages/keys/riven-archive-keyring.pgp" ]] \
  || die "no repository key in packages/keys — run: riven-build repo-key (as your user)"
sdk_enter

build_deps="$(sed -n '/^Build-Depends:/,/^[A-Z][a-zA-Z-]*:/p' "$RIVEN_ROOT/packages/riven/debian/control" \
  | sed '$d; s/^Build-Depends://; s/([^)]*)//g; s/debhelper-compat//' | tr ',\n' '  ')"
# shellcheck disable=SC2086
run_logged packages-sdk-deps sdk_apt dpkg-dev debhelper unzip $build_deps
if [[ "${RIVEN_CCACHE:-1}" == 1 && ! -x "$RIVEN_SDK/usr/bin/ccache" ]]; then
  sdk_run apt-get install -y -qq --no-install-recommends ccache || log "ccache unavailable, building without it"
fi

# Space Grotesk (display face): pinned + verified, then into the SDK so the artwork
# generator and fontconfig can render with it.
fetch_verified "$SPACEGROTESK_URL" "$SPACEGROTESK_SHA256"
FONTTMP="$RIVEN_STAGING/space-grotesk"
rm -rf "$FONTTMP"; mkdir -p "$FONTTMP"
unzip -o -j -q "$RIVEN_SOURCES/SpaceGrotesk-$SPACEGROTESK_VERSION.zip" \
  "SpaceGrotesk-$SPACEGROTESK_VERSION/ttf/static/*.ttf" "SpaceGrotesk-$SPACEGROTESK_VERSION/OFL.txt" -d "$FONTTMP"
mkdir -p "$RIVEN_SDK/usr/local/share/fonts/space-grotesk"
cp -f "$FONTTMP"/*.ttf "$RIVEN_SDK/usr/local/share/fonts/space-grotesk/"
sdk_run fc-cache /usr/local/share/fonts/space-grotesk >/dev/null

# Clean source tree: the repository without build outputs, normalised modes (the repo is
# on a Windows drive), plus the packaging and third-party font files. The website (beta/),
# dev tools and concept art are left out, except the icon set gen-app-icons.mjs draws from.
# Keep debug paths stable across revisions. The package version comes from debian/changelog.
SRC="$RIVEN_STAGING/pkg/riven"
rm -rf "$RIVEN_STAGING/pkg"; mkdir -p "$SRC"
rsync -a --no-perms --no-owner --no-group --chmod=D755,F644 \
  --exclude=/.git --exclude=/out --exclude=/backups --exclude=/base-system/lfs --exclude=/packages/riven/debian \
  --exclude=/beta --exclude=/.superpowers --exclude=.pytest_cache --exclude=__pycache__ \
  --include=/riven-concepts/ --include=/riven-concepts/shared/ --include=/riven-concepts/shared/icons.js \
  --exclude='/riven-concepts/**' \
  "$RIVEN_ROOT/" "$SRC/"
rsync -a --no-perms --chmod=D755,F644 "$RIVEN_ROOT/packages/riven/debian/" "$SRC/debian/"
chmod 755 "$SRC/debian/rules"
mkdir -p "$SRC/third_party/space-grotesk"
cp "$FONTTMP"/* "$SRC/third_party/space-grotesk/"
cat > "$SRC/debian/riven-build.env" <<ENV
RIVEN_VERSION=$RIVEN_VERSION
RIVEN_CODENAME=$RIVEN_CODENAME
RIVEN_REPO_URL=$RIVEN_REPO_URL
RIVEN_REPO_SUITE=$RIVEN_REPO_SUITE
RIVEN_REPO_COMPONENT=$RIVEN_REPO_COMPONENT
DEBIAN_SUITE=$DEBIAN_SUITE
ENV
cat > "$SRC/debian/changelog" <<CL
riven ($RIVEN_PKG_VERSION) $RIVEN_REPO_SUITE; urgency=medium

  * RIVEN Linux $RIVEN_VERSION ($RIVEN_CODENAME). Built by build/stages/45-packages.sh.

 -- RIVEN Linux <riven@example.invalid>  $(date -u -R -d "@$SOURCE_DATE_EPOCH")
CL

log "building riven $RIVEN_PKG_VERSION (shell, Control Center, artwork, system packages)"
cache_env=()
if [[ "${RIVEN_CCACHE:-1}" == 1 && -x "$RIVEN_SDK/usr/bin/ccache" ]]; then
  # Keep cached objects in the SDK, outside the clean package tree and the ISO.
  cache_env=(RIVEN_CCACHE=1 CCACHE_DIR=/var/cache/riven-ccache "CCACHE_MAXSIZE=${RIVEN_CCACHE_SIZE:-2G}")
  sdk_run env "${cache_env[@]}" ccache --zero-stats >/dev/null
fi
started=$SECONDS
run_logged packages-build sdk_run env "${cache_env[@]}" sh -c "cd '$SRC' && dpkg-buildpackage -b -us -uc -j$RIVEN_JOBS"
log "package build took $((SECONDS - started))s"
if (( ${#cache_env[@]} )); then
  sdk_run env "${cache_env[@]}" ccache --show-stats || log "compiler cache statistics unavailable"
fi
ok "unit tests passed (dh_auto_test) and packages built"

OUT="$RIVEN_OUT/packages"
rm -rf "$OUT"; mkdir -p "$OUT"
cp "$RIVEN_STAGING/pkg"/*.deb "$RIVEN_STAGING/pkg"/*.buildinfo "$RIVEN_STAGING/pkg"/*.changes "$OUT/"
( cd "$OUT" && sha256sum ./*.deb > SHA256SUMS )
ok "RIVEN packages -> $OUT: $(cd "$OUT" && ls ./*.deb | sed 's|^\./||; s|_.*||' | tr '\n' ' ')"
