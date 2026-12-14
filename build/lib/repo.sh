# shellcheck shell=bash
# RIVEN build system — the signed apt repository (D-029).
#
# The signing key lives in $RIVEN_KEYS (default ~/riven-work/keys, owned by the build user,
# never in git). Its public half is committed as packages/keys/riven-archive-keyring.pgp and
# shipped to every system by riven-archive-keyring. Development custody: no passphrase, one
# machine. A production key needs offline custody (DECISIONS.md open item: legal entity).

RIVEN_KEYS="${RIVEN_KEYS:-$RIVEN_WORK/keys}"
REPO_KEY_UID="RIVEN Linux archive signing key (development) <riven-archive@example.invalid>"
REPO_PUBKEY="$RIVEN_ROOT/packages/keys/riven-archive-keyring.pgp"
REPO_FPR_FILE="$RIVEN_ROOT/packages/keys/FINGERPRINT"

repo_gpg() { GNUPGHOME="$RIVEN_KEYS/gnupg" gpg --batch --quiet --no-tty "$@"; }

repo_fpr() { repo_gpg --list-secret-keys --with-colons "$REPO_KEY_UID" 2>/dev/null | awk -F: '/^fpr/ {print $10; exit}'; }

# repo_key_create — create the key once and (re)export the public key into the repository.
repo_key_create() {
  [[ $EUID -ne 0 ]] || die "run repo-key as your normal user (the signing key belongs to that account)"
  mkdir -p "$RIVEN_KEYS/gnupg"; chmod 700 "$RIVEN_KEYS" "$RIVEN_KEYS/gnupg"
  if [[ -z "$(repo_fpr)" ]]; then
    log "creating the RIVEN archive signing key (ed25519, 5 years) in $RIVEN_KEYS"
    repo_gpg --passphrase '' --quick-generate-key "$REPO_KEY_UID" ed25519 sign 5y
  fi
  local fpr; fpr="$(repo_fpr)"
  [[ -n "$fpr" ]] || die "could not read the signing key"
  mkdir -p "$(dirname "$REPO_PUBKEY")"
  repo_gpg --export "$fpr" > "$REPO_PUBKEY"
  echo "$fpr" > "$REPO_FPR_FILE"
  ok "signing key $fpr; public key -> packages/keys/"
}

# repo_check_key — the private key must match the committed public key.
repo_check_key() {
  local fpr; fpr="$(repo_fpr)"
  [[ -n "$fpr" ]] || die "no signing key in $RIVEN_KEYS — run: riven-build repo-key"
  [[ "$fpr" == "$(cat "$REPO_FPR_FILE" 2>/dev/null)" ]] \
    || die "signing key $fpr does not match packages/keys/FINGERPRINT"
  echo "$fpr"
}
