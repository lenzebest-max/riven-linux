#!/usr/bin/env bash
# Stage 48 — RIVEN's signed apt repository (D-029). Runs as the normal build user.
#
#   pool/main/          every published .deb (a published file is never replaced:
#                       a change needs a new version)
#   dists/<suite>/      Packages, Release, InRelease + Release.gpg signed with the RIVEN key
#
# Inputs: $RIVEN_OUT/kernel-desktop/*.deb, $RIVEN_OUT/packages/*.deb
# Output: ${RIVEN_REPO_DIR:-$RIVEN_WORK/repo}
source "$(dirname "${BASH_SOURCE[0]}")/../lib/common.sh"
source "$RIVEN_ROOT/build/lib/repo.sh"
ensure_dirs
fpr="$(repo_check_key)"
REPO="${RIVEN_REPO_DIR:-$RIVEN_WORK/repo}"
S="$RIVEN_REPO_SUITE"; C="$RIVEN_REPO_COMPONENT"
POOL="$REPO/pool/$C"
mkdir -p "$POOL" "$REPO/dists/$S/$C/binary-amd64"

shopt -s nullglob
# Only the kernel ABI named in versions.env (KERNEL_ABI, or RIVEN_KERNEL_ABI for a test update)
# is published: kernel-desktop/ holds whatever kernel was built last.
debs=("$RIVEN_OUT"/kernel-desktop/*-riven"${KERNEL_ABI}"_*.deb "$RIVEN_OUT"/kernel-desktop/*_*+riven"${KERNEL_ABI}"_*.deb "$RIVEN_OUT"/packages/*.deb)
(( $(ls "$RIVEN_OUT"/kernel-desktop/*.deb 2>/dev/null | wc -l) == 0 )) || [[ -n "$(ls "$RIVEN_OUT"/kernel-desktop/*-riven"${KERNEL_ABI}"_*.deb 2>/dev/null)" ]] \
  || warn "no kernel with ABI $KERNEL_ABI in $RIVEN_OUT/kernel-desktop: publishing RIVEN packages only"
(( ${#debs[@]} )) || die "nothing to publish — run kernel-desktop and packages first"
added=0
for d in "${debs[@]}"; do
  t="$POOL/$(basename "$d")"
  if [[ -f "$t" ]]; then
    if ! cmp -s "$d" "$t"; then
      # RIVEN_REPO_REPLACE=1: development only, for a release that has not been published
      # to any machine yet. A published version must never change content.
      [[ "${RIVEN_REPO_REPLACE:-0}" == 1 ]] || die "$(basename "$d") is already published with different content; bump the version"
      warn "replacing unreleased $(basename "$d") (RIVEN_REPO_REPLACE=1)"
      cp -f "$d" "$t"; added=$((added + 1))
    fi
  else
    cp "$d" "$t"; added=$((added + 1))
  fi
done

cd "$REPO"
apt-ftparchive packages "pool/$C" > "dists/$S/$C/binary-amd64/Packages"
xz -9 -k -f "dists/$S/$C/binary-amd64/Packages"
apt-ftparchive \
  -o APT::FTPArchive::Release::Origin=RIVEN \
  -o APT::FTPArchive::Release::Label=RIVEN \
  -o APT::FTPArchive::Release::Suite="$S" \
  -o APT::FTPArchive::Release::Codename="$S" \
  -o APT::FTPArchive::Release::Architectures=amd64 \
  -o APT::FTPArchive::Release::Components="$C" \
  -o APT::FTPArchive::Release::Description="RIVEN Linux packages" \
  release "dists/$S" > "$RIVEN_STAGING/Release.tmp"
mv "$RIVEN_STAGING/Release.tmp" "dists/$S/Release"
rm -f "dists/$S/InRelease" "dists/$S/Release.gpg"
repo_gpg --local-user "$fpr" --digest-algo SHA512 --clearsign -o "dists/$S/InRelease" "dists/$S/Release"
repo_gpg --local-user "$fpr" --digest-algo SHA512 --armor --detach-sign -o "dists/$S/Release.gpg" "dists/$S/Release"
cp -f "$REPO_PUBKEY" "$REPO/riven-archive-keyring.pgp"

# Verify exactly as apt will: against the committed public key only.
gpgv --keyring "$REPO_PUBKEY" "dists/$S/InRelease" 2>/dev/null || die "InRelease signature does not verify"
gpgv --keyring "$REPO_PUBKEY" "dists/$S/Release.gpg" "dists/$S/Release" 2>/dev/null || die "Release.gpg does not verify"
n=$(grep -c '^Package:' "dists/$S/$C/binary-amd64/Packages")
ok "repository $REPO: $n package versions ($added new), signed by $fpr"
