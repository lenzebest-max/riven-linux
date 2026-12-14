#!/usr/bin/env bash
# Builds the repository the update test upgrades to: everything already published in
# RIVEN's repository plus a newer release of RIVEN's packages and a new kernel ABI, signed
# with the same key, as a real update would be.
#
#   prepare-update-repo.sh            (as your normal user; the root stages run via sudo -E
#                                      or, from Windows, wsl -u root)
#
# Steps (each is a normal build command; nothing here is test-only except the version):
#   1. kernel with ABI+1         RIVEN_KERNEL_ABI=<n+1> riven-build kernel-desktop   (root)
#   2. packages, newer version   RIVEN_PKG_SUFFIX=+update1 riven-build packages      (root)
#   3. repo-update-test = copy of repo/pool + the new files, re-indexed and signed
# The main repository ($RIVEN_WORK/repo) is not changed, so ISOs built later still get
# the release packages.
source "$(dirname "${BASH_SOURCE[0]}")/../../build/lib/common.sh"
[[ $EUID -ne 0 ]] || die "run as your normal user"
BASE="$RIVEN_WORK/repo"; UP="$RIVEN_WORK/repo-update-test"
[[ -d "$BASE/pool" ]] || die "no release repository at $BASE"
[[ -n "$(ls "$RIVEN_OUT"/kernel-desktop/linux-image-*riven$((KERNEL_ABI + 1))_*.deb 2>/dev/null)" ]] \
  || die "build the update kernel first: RIVEN_KERNEL_ABI=$((KERNEL_ABI + 1)) riven-build kernel-desktop"
ls "$RIVEN_OUT"/packages/riven-shell_*+update*_amd64.deb >/dev/null 2>&1 \
  || die "build the update packages first: RIVEN_PKG_SUFFIX=+update1 riven-build packages"
rm -rf "$UP"; mkdir -p "$UP"
cp -a "$BASE/pool" "$UP/"
RIVEN_REPO_DIR="$UP" RIVEN_KERNEL_ABI=$((KERNEL_ABI + 1)) bash "$RIVEN_ROOT/build/stages/48-repo.sh"
ok "update repository: $UP"
