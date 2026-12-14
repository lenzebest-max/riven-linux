# RIVEN Plan 01 · Foundation (identity) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the ORBIT Linux 0.3 tree into RIVEN Linux 1.0.0-dev1 (names, identity, Midnight/Violet design tokens, Fault mark artwork) with the existing build and VM test matrix passing unchanged in behaviour.

**Architecture:** A one-time, committed rename script (paths + text, ordered rules, text files only) does the mechanical ORBIT→RIVEN change; a guard test keeps "orbit" from coming back. Design tokens move to `themes/riven/tokens.json` with a sync test against `Theme.qml`. Boot/login/lock artwork is regenerated from the approved brand files in `riven-concepts/brand/`.

**Tech Stack:** bash + sed/git (rename), Python 3 (design tests, run in WSL), CMake/Qt 6 (shell + Control Center, ctest), Debian packaging (stage 45), QEMU/VirtualBox tests.

**Spec:** `docs/superpowers/plans/2026-12-05-riven-prime-roadmap.md` (decisions R1–R2) + `riven-concepts/docs/02-brand-identity.md` (palette, marks, usage) + `riven-concepts/brand/` (source artwork).

## Global Constraints

- Product name `RIVEN Linux`; wordmark spelled `R I V E N` where ORBIT used `O R B I T`; version `1.0.0-dev1`, codename `Prime`; package version via the existing rule (`-` → `~`).
- Identifier mapping, applied everywhere outside the allowlist: `ORBIT_`→`RIVEN_`, `ORBIT`→`RIVEN`, `Orbit`→`Riven`, `orbit`→`riven` (so `org.orbit.*`→`org.riven.*`, `orbit-*`→`riven-*`, `Orbit.UI`→`Riven.UI`, `-orbit<ABI>`→`-riven<ABI>`, kernel parameters `orbit.*`→`riven.*`, `~/orbit-work`→`~/riven-work`).
- Allowlist (history, never rewritten): `CHANGELOG.md`, `DECISIONS.md`, `BUILD_STATUS.md`, `backups/`, `out/`, `riven-concepts/`, `docs/superpowers/`, `.git/`. New entries are *added* to CHANGELOG/DECISIONS, old text stays.
- Palette (exact): Obsidian `#09090F`, Graphite `#171722`, Royal Violet `#713BDE`, Lavender `#A879FF`, Silver `#E8E5F0`; signals ok `#4FD1A1`, warn `#E6C26A`, danger `#FF6470`, info `#7AA7FF`. Royal Violet only for fills; violet text/icons use Lavender.
- Primary mark: **Fault** (`riven-concepts/brand/logos/riven-mark*.svg`, small variant for ≤24 px). Fonts unchanged (Space Grotesk, Inter, JetBrains Mono).
- Binary files (`*.png *.ogg *.pgp *.ttf *.woff2 *.iso`) are never text-edited.
- One heavy build stage at a time; root stages via `wsl -u root` (`build/riven-build.ps1` after rename).

## Review Focus

- Spaced and styled spellings (`O R B I T`, `ORBIT snapshots` GRUB submenu, `Orbit` in QML ids): the guard test must match case-insensitively and with spaces → Task 1 test `spaced_wordmark_caught`.
- Kernel command-line parameters must agree between GRUB configs, initramfs hooks and the QEMU tests (`riven.test=desktop`, `riven.snapshot=1`, `riven.autologin=1`) → Task 5 VM run is the proof; Task 1 test `no_mixed_kernel_params`.
- Binary files corrupted by sed (keyring, sounds, fonts) → Task 1 test `binaries_untouched` (sha256 before/after).
- Snapshot boot after rename: the snapshot marker/name prefix (`riven-before-restore-`) must match between `riven-recovery`, `42_riven_snapshots` and the initramfs hook → covered by the update/rollback test in Task 5.
- WSL work tree caches (SDK, rootfs cache) under the old path → Task 4 moves `~/orbit-work` to `~/riven-work` before building, and the build refuses to run if the old path still exists without the new one.

---

### Task 1: Guard test + rename script, applied

**Files:**
- Create: `tests/brand/no-orbit-left.sh`, `build/tools/rename-orbit-to-riven.sh`
- Modify: every non-allowlisted path/text containing orbit (mechanical, by the script)

**Interfaces:**
- Produces: final names used by all later tasks: `build/riven-build(.ps1)`, `desktop/riven-shell/`, `packages/riven/debian`, `riven-*` packages, `org.riven.*`, `Riven.UI`, `RIVEN_*` env vars, `~/riven-work`.

- [ ] **Step 1: Write the guard test** `tests/brand/no-orbit-left.sh` (bash, exit 1 on failure). It must:
  - `git ls-files` minus the allowlist; for text files (`grep -Il .`) search `-i -E 'orbit|o r b i t'` → list hits, fail if any (test name in output: `orbit_mentions`).
  - fail if any tracked path (outside allowlist) contains `orbit` case-insensitively (`orbit_paths`).
  - fail if both `orbit.` and `riven.` kernel parameters appear (`no_mixed_kernel_params`).
  - self-check `spaced_wordmark_caught`: run its matcher on the string `O R B I T` and require a hit.
- [ ] **Step 2: Run it, expect FAIL** — `wsl -d kali-linux -- bash tests/brand/no-orbit-left.sh` → FAIL with ~226 file hits and ~64 path hits.
- [ ] **Step 3: Write `build/tools/rename-orbit-to-riven.sh`**: refuses to run on a dirty tree; records sha256 of all binary files; `git mv` every non-allowlisted path whose name contains orbit (deepest first, applying the mapping to the basename); then `sed -i` on non-allowlisted text files with, in this order: `s/O R B I T/R I V E N/g; s/ORBIT_/RIVEN_/g; s/ORBIT/RIVEN/g; s/Orbit/Riven/g; s/orbit/riven/g`; sets `RIVEN_VERSION="1.0.0-dev1"` and `RIVEN_CODENAME="Prime"` in `build/config/versions.env`; re-checks binary sha256s and exits 1 if any changed (`binaries_untouched`).
- [ ] **Step 4: Run the script, then the guard test** — expected: script prints counts and `binaries_untouched: ok`; guard test PASS.
- [ ] **Step 5: Unit tests still pass** — in the SDK: `cmake -S desktop/riven-shell -B /tmp/rs -G Ninja && cmake --build /tmp/rs && ctest --test-dir /tmp/rs` → `100% tests passed` (orbitcore test file is now `rivencore_test.cpp`).
- [ ] **Step 6: Commit** on a new branch `riven-1.0` from `release-0.3`: `git commit -m "Rename ORBIT to RIVEN (mechanical, scripted)"`.

### Task 2: System identity

**Files:**
- Modify: `desktop/rootfs/usr/lib/os-release`, `desktop/rootfs/etc/issue.d/riven.issue`, `assets/branding/ascii/riven-banner.txt`, `packages/riven/debian/control` (Maintainer/Homepage/Descriptions), `packages/keys/` (new key), `build/config/versions.env`
- Test: `tests/brand/identity-test.sh`

**Interfaces:**
- Consumes: Task 1 names. Produces: `ID=riven` (later plans check it), repository key `riven-archive-keyring.pgp`.

- [ ] **Step 1: Write `tests/brand/identity-test.sh`**: extracts `riven-base_*.deb` from `~/riven-work/out/packages` and asserts `NAME="RIVEN Linux"`, `ID=riven`, `ID_LIKE=debian`, `VERSION_ID="1.0"`, `PRETTY_NAME="RIVEN Linux 1.0.0-dev1 (Prime)"`, `VERSION_CODENAME=trixie` kept for apt tooling; asserts the issue banner contains the 6-line R banner from `riven-concepts/brand/logos/riven-terminal-banner.txt`; asserts `dpkg-deb -f` Maintainer is `RIVEN Linux <riven@example.invalid>`.
- [ ] **Step 2: Run — FAIL** (packages not rebuilt yet / old values).
- [ ] **Step 3: Update the files** to those exact values; replace the banner; regenerate the repository signing key with `build/riven-build repo-key` (old ORBIT key retired; repository was never hosted) and commit the new public key.
- [ ] **Step 4: Build packages** (`.\build\riven-build.ps1 packages`) and run the test → PASS.
- [ ] **Step 5: Commit** `"RIVEN identity: os-release, banner, maintainer, repository key"`.

### Task 3: Midnight/Violet design tokens

**Files:**
- Create: `themes/riven/tokens.json` (from `riven-concepts/brand/palette/riven-palette.json`, same schema as `themes/void/tokens.json`), `tests/design/tokens_sync.py`
- Modify: `desktop/riven-shell/ui/Theme.qml`, `desktop/rootfs/usr/share/color-schemes/` (replace `RivenVoid.colors` with `riven-concepts/brand/palette/RivenMidnightViolet.colors`), Konsole `Riven.colorscheme`, `tests/design/contrast_lint.py` (point at `themes/riven`), `DESIGN_SYSTEM.md` §3
- Delete: `themes/void/` (Void survives only in git history)

**Interfaces:**
- Produces: token names used by Plan 05 (`bg.void`→`bg.obsidian`, `bg.surface`=`#13131C`, `bg.raised`=`#1A1A26`, `accent`=`#713BDE`, `accent.text`=`#A879FF`, `fg.primary`=`#E8E5F0`).

- [ ] **Step 1: Write `tests/design/tokens_sync.py`**: parses `tokens.json` and every `readonly property color <name>: "<hex>"` in `Theme.qml`; asserts each token has an identical QML value (`tokens_match_theme_qml`), and asserts `accent.text` on `bg.surface` ≥ 4.5:1 and `fg.primary` on `bg.obsidian` ≥ 15:1 (`palette_contrast`).
- [ ] **Step 2: Run** `python3 tests/design/tokens_sync.py` → FAIL (file missing).
- [ ] **Step 3: Create tokens.json, update Theme.qml, colour schemes, DESIGN_SYSTEM.md** with the Global Constraints values; default accent becomes Royal Violet (ORBIT's was `#E8E8E8`).
- [ ] **Step 4: Run** `tokens_sync.py` and `contrast_lint.py` → both PASS.
- [ ] **Step 5: Commit** `"RIVEN Midnight/Violet design tokens"`.

### Task 4: Fault mark and boot/login/lock artwork

**Files:**
- Create: `assets/branding/riven-mark.svg`, `riven-mark-small.svg`, `riven-wordmark.svg` (copied from `riven-concepts/brand/logos/`), `desktop/riven-shell/ui/RivenMark.qml` (replaces the ring drawing; renders the SVG, `small` property switches to the small variant)
- Modify: `desktop/assets/generate.sh`, `desktop/assets/grub/*`, `desktop/assets/plymouth/riven.script` (Fault mark fades in over 600 ms, 140 px progress bar in Royal Violet, no orbiting node), `desktop/assets/sddm/*` (Prime login: left clock, centre card, chamfered top-right corner, session selector), `desktop/lookandfeel/org.riven.desktop*` (lock screen in the same style), `desktop/riven-shell/assets/`
- Test: `tests/brand/artwork-test.sh`

**Interfaces:**
- Consumes: Task 3 token values. Produces: `RivenMark { size; small; color }` QML component for Plans 03–09.

- [ ] **Step 1: Write `tests/brand/artwork-test.sh`**: runs `desktop/assets/generate.sh` into a temp dir and asserts: GRUB theme `theme.txt` exists and references only `#09090F`/`#713BDE`/`#A879FF`/`#E8E5F0` colours (`grub_palette`); Plymouth dir has `riven.plymouth` + `riven.script` and the script contains no `orbit`/ring code (`plymouth_fault`); SDDM theme `metadata.desktop` Name is `RIVEN`; `rsvg-convert` renders `riven-mark.svg` at 16 and 512 px without error (`mark_renders`).
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement the artwork changes** listed under Files.
- [ ] **Step 4: Run the test → PASS**, then rebuild packages (`riven-build.ps1 packages`) → unit tests + build OK.
- [ ] **Step 5: Commit** `"RIVEN artwork: Fault mark in GRUB, Plymouth, SDDM, lock screen and shell"`.

### Task 5: Full build and VM matrix

**Files:**
- Modify: `build/lib/common.sh` (work dir guard), test scripts' expected markers if Task 1 left any inconsistency
- Test: existing `tests/desktop/qemu-desktop-test.sh`, `tests/installer/qemu-install-test.sh`, `tests/installer/qemu-update-test.sh`, `tests/desktop/vbox-desktop-test.ps1`

- [ ] **Step 1: Move the work tree**: `wsl -d kali-linux -- mv ~/orbit-work ~/riven-work`; add to `build/lib/common.sh` a check that exits with "old ~/orbit-work found, move it to ~/riven-work" if the old path exists and the new one does not.
- [ ] **Step 2: Build in order, one at a time**: `kernel-desktop` (expect `linux-image-6.18.59-riven1`), `packages`, `repo`, `rootfs-desktop`, `image-desktop`, `iso-desktop` → `out/riven-1.0.0-dev1-x86_64.iso`.
- [ ] **Step 3: Run the matrix**: desktop BIOS, UEFI, UEFI greeter (expect `RIVEN_DESKTOP_OK`, `LOCK_OK`, `REPORT_OK`); install UEFI and BIOS (`RIVEN_INSTALL_OK`); update test with ABI+1 kernel (`update-uefi PASS`, rollback + undo + snapshot boot); VirtualBox probe.
- [ ] **Step 4: Look at the captured screenshots** (`grub-menu.png`, login, desktop) and confirm the Fault mark and Midnight/Violet colours; record results in `BUILD_STATUS.md` under a new "RIVEN 1.0.0-dev1" section (old sections stay).
- [ ] **Step 5: Commit** `"RIVEN 1.0.0-dev1: build and VM matrix green"`.

### Task 6: Records

**Files:**
- Modify: `DECISIONS.md` (add **D-034** RIVEN rename and roadmap decisions R1–R7), `CHANGELOG.md` (1.0.0-dev1 entry), `README.md`, `ARCHITECTURE.md`, `CHECKLIST.md` (new "RIVEN 1.0" milestone with Plans 01–09 rows), `PRIVACY_CHARTER.md` (names only)

- [ ] **Step 1:** Write the entries; README states honestly what works today (unchanged ORBIT 0.3 features, now RIVEN-branded) and that the Centers come in Plans 02–09.
- [ ] **Step 2:** Run `tests/brand/no-orbit-left.sh` → PASS (records only mention ORBIT inside allowlisted history files).
- [ ] **Step 3: Commit** `"Records for RIVEN 1.0.0-dev1"`.
