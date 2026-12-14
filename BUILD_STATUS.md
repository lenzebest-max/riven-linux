# ORBIT Linux — Build Status

**Last updated:** 2026-11-08 · **Version:** 0.3.0-rc1 "Zenith" · **Milestone:** 0.3
(updatable and proven on real hardware): VM testing in progress, real hardware pending.

Legend: `NOT STARTED` · `IN PROGRESS` · `IMPLEMENTED` (code exists, not yet verified by a
test) · `TESTED` (an automated or recorded test passed in a VM; see Evidence) ·
`VERIFIED ON HARDWARE` · `BLOCKED`. Implemented never means tested. Feature-by-feature
status: [CHECKLIST.md](CHECKLIST.md).

## 0.3.0-rc1 (2026-11-08)

**Release-candidate ISO:** `out/orbit-0.3.0-rc1-x86_64.iso` (1.34 GB), sha256
`9cb73ad393614109bb8ee1b745445223f995dee5d2203eac9709c2ca0f0e8a70`. Kernel
6.18.59-orbit1, 1,115 packages; every ORBIT component installed from ORBIT's signed
repository (16 package versions, key `A791BA3985CE1E71202760616B8ABC44CCE998A5`).

Results (QEMU TCG, `-cpu Nehalem-v2`, 4 GB; `~/orbit-work/out/test-results/history.log`):

| Test | ISO | Result | Evidence |
|---|---|---|---|
| Desktop, BIOS, automatic sign-in: desktop, notifications, tour, **lock screen locks and unlocks by keyboard**, **orbit-report** (root + user, no MAC/machine-id/user/host leaks), firewall active, sysctl applied | earlier rc1 build `1b67f0a2…` (differs from the final ISO only in the test-hook package `orbit-tests` and the installer's branding text) | **PASS** 463 s | `desktop-bios/` (incl. `tour-lock-screen.png`) |
| Desktop, UEFI, automatic sign-in (same checks) | `1b67f0a2…` | **PASS** 443 s | `desktop-uefi/` |
| Install, UEFI: real installer by keyboard; installed system: no live remnants, no failed units, apt pre/post snapshots, lock screen with typed password, rollback across reboot | rc1 `1b67f0a2…` | install **PASS** (1,863 s); installed checks **PASS** except REPORT (test hook put the test password in the log; fixed, re-checked below) | `install-uefi/` |
| **Update** on the installed system: ORBIT repository enabled, full upgrade to newer ORBIT packages + kernel ABI 2 installed next to ABI 1, automatic pre-update snapshot, reboot into the new kernel; **orbit-report** on the installed system; **rollback** of the update (kernel and packages back); **undo**; **snapshot boot** from GRUB's "ORBIT snapshots" menu with a RAM overlay; writes in the snapshot do not persist | installed from rc1 `1b67f0a2…` | **PASS** 1,263 s | `update-uefi/` (incl. `c-grub-snapshots-menu.png`) |
| Install, BIOS (MBR, GRUB for BIOS): install + installed checks (no live remnants, no failed units, apt snapshots, lock screen with password, orbit-report, rollback) | **final** `9cb73ad3…` | **PASS** install 1,841 s, checks 624 s (a first run failed before writing anything: test keys landed a page early on the slow VM; driver fixed) | `install-bios/` |
| Desktop, BIOS, **login screen** (Enter on SDDM, no automatic sign-in) + lock + report | **final** | **PASS** 465 s | `desktop-bios-greeter/` |
| VirtualBox 7.2, VMSVGA 3D: KWin on OpenGL (SVGA3D), desktop 11 s after login, lock + report, 559 MiB used | **final** | **PASS** 269 s (first attempt: Enter in GRUB lost, VM booted another entry; rerun passed) | `out/test-results/vbox-bios/` |
| Install with disk encryption (LUKS1) | final | **NOT TESTED**: the automation could not tick "Encrypt system" (no Alt+C shortcut); aborted, needs a keyboard path or manual test | `install-uefi-luks/` |
| **Real hardware** (owner's PC, USB live session) | final | **NOT TESTED** — needs the owner, see docs/REAL-HARDWARE.md | |

Bugs found by these tests and fixed in this round: the lock screen showed "The screen
locker is broken" (kscreenlocker 6.3 loads a Plasma *shell* package; fixed and now checked
at build time, D-031); `orbit-base` stopped at a dpkg conffile prompt (/etc/issue); orbit-report
crashed without HOME; the update kernel leaked into the release repository (removed; stage 48
now publishes only the configured ABI).

Known limits: tests run under emulation without GPU acceleration (llvmpipe); IPv6, Wi-Fi,
Bluetooth pairing, suspend/resume, multi-monitor and NVIDIA/AMD GPUs are not covered by VM
tests. The ORBIT repository is not publicly hosted, so installed systems ship with its source
disabled.

## 0.1/0.2 desktop track (D-015..D-019) — 2026-11-01 (history)

**Current ISO:** `out/orbit-0.1.0-dev-x86_64.iso` (1.3 GB, sha256
`7b87a662fd5c30a0b5f7a3015a8ad416a9c28b74eeab209b43132aaa1f5e783b`), built 2026-11-01 13:45
local time. Previous working build kept as `out/orbit-0.1.0-dev-x86_64.first-build.iso`.

All results below are for that exact ISO unless marked.

| Test | Result | Evidence |
|---|---|---|
| Themed GRUB menu, no errors, no pause (BIOS, UEFI, VirtualBox) | **TESTED** | every automated test now waits for the themed menu and saves it as `grub-menu.png`; it fails if the theme breaks |
| QEMU, BIOS, automatic sign-in (TCG, no KVM) | **PASS** 223 s | desktop up ~30 s after SDDM; 1 shell; 0 KWin crashes (`history.log` 18:50Z) |
| QEMU, UEFI (OVMF), automatic sign-in | **PASS** 227 s | same checks (18:54Z) |
| QEMU, BIOS, **login screen** (test presses Enter; no auto sign-in) | **PASS** 267 s | real default login path (18:59Z) |
| VirtualBox 7.2, 3D (VMSVGA), automated probe | **PASS** 182 s | desktop 10 s after login; KWin OpenGL on SVGA3D; animation effects loaded; 560 MiB used; 0 QML warnings (`out/test-results/vbox-bios/`) |
| Plymouth ORBIT boot animation | **TESTED** | seen on the default entry in VirtualBox (`out/test-results/vbox-bootsplash/`) |
| VirtualBox 7.2, 3D on (VMSVGA), default boot entry, keyboard-driven walk-through | **TESTED** by inspection | `out/test-results/vbox-walkthrough/*.png`: login with Enter, desktop, Ctrl+Alt+T terminal, Windows key → launcher, Meta+S, Meta+W Overview, Meta+A quick settings |
| KWin renderer on real 3D (VirtualBox) | **TESTED** | `Compositing Type: OpenGL`, `OpenGL renderer: SVGA3D` |
| Window animations, blur, overview (VirtualBox 3D) | **TESTED** loaded | KWin loaded effects incl. scale, magiclamp, slide, maximize, dimscreen, blur, contrast, overview, windowview; Overview seen on screen. The motion itself is not visible in still screenshots |
| Visual tour (desktop, launcher, quick settings, notifications, Control Center ×2, Dolphin, Konsole) | **TESTED** by inspection | `out/test-results/desktop-*/tour-*.png` |
| Notifications over D-Bus (freedesktop 1.2) | **TESTED** | probe sends one; it appears in Notification Center |
| Audio (PipeWire sink), networking (NetworkManager, Ethernet) | **TESTED** | probe output |
| Dock as taskbar (KWin window list), running/active indicator | **TESTED** | `wm=granted windows=2 apps=org.kde.dolphin,org.kde.konsole`; active indicator seen in VirtualBox |
| Global shortcuts (Windows key, Meta+S/A/W, Ctrl+Alt+T) | **TESTED** in VirtualBox | screenshots 03, 06, 06b, 06c, 07 |
| Real hardware | **NOT TESTED** | |

**Fixed in this round (all verified by the tests above):** intro stuck / window sizes
(QScreen geometry); several shells after KWin restarts (session no longer uses
`--exit-with-session`, plus a single-instance lock); KWin started nested because
`WAYLAND_DISPLAY` was set (now `--drm`, socket exported after start); empty launcher and
quick-settings panels and ghost boxes around widgets (glass is now a vector path, no
offscreen effect layers); missing `login` (no console logins); missing `kwin-common`,
`kwin-data`, `kwin-style-breeze`, `milou`; no XDG `applications.menu`, which left KDE's
application index empty, so KWin denied the dock its window list; login screen showed no
user on first boot, so Enter could not sign in (now preselects the first account); the
Windows key alone did nothing (KWin 6 needs it as a global shortcut, not only the kwinrc
entry); Konsole profile without a shell command.

**Build-host fixes:** chroot bind mounts are now `rslave` (unmounting them used to remove
WSL's own `/dev/pts`, after which WSL refused new sessions with `E_UNEXPECTED`); mount
cleanup now decodes `\x20` in "Orbit linux" (the repo bind mount used to stay mounted).

**Test-environment finding:** under QEMU TCG with `-cpu max`, KWin segfaulted in Qt's AVX2
image code (`vpmaskmovd`, faulting on masked-off bytes at a page boundary). It never
happened with a coherent CPU model without AVX2 (Nehalem), which the tests now use. Real
CPUs do not fault on masked-off lanes; this is an emulator issue, but it should be
re-checked on real AVX2 hardware.

**Also fixed late:** GRUB showed an error screen and a "Press any key" pause on every boot
(empty `terminal-box` in the theme; the SMBIOS test hook printed errors) and fell back to a
plain menu. The hook is gone; tests choose entries with arrow keys. Boot to login in
VirtualBox went from 37 s to 29 s.

**Known open issues:** GRUB countdown bar is drawn thicker than designed and the menu box
shows 6 of 7 entries (cosmetic); the test entry (with a serial console) shows systemd text
instead of the splash; Overview's background is black
rather than showing the wallpaper (the wallpaper is a shell surface); KWin logs "main thread
was hanging" under QEMU's emulated CPU (not seen as a problem in VirtualBox); Bluetooth
pairing, Wi-Fi on real adapters, multi-monitor, the lock screen, sleep/resume and real
hardware are untested.

## Bootable image

| Question | Answer |
|---|---|
| Does a bootable ISO exist? | **Yes:** `orbit-0.1.0-dev-smoke-x86_64.iso` (39 MiB), sha256 `c9cd1397b419…e739f` |
| Has it been boot-tested? | **Yes, in QEMU only:** SeaBIOS (legacy) and OVMF (UEFI), q35, TCG emulation. All 14 runtime self-tests pass in both. |
| On real hardware? | **No.** Not yet tested on physical machines. |
| Is it ORBIT as a usable OS? | **No.** It is the Stage-0 smoke image: ORBIT kernel + BusyBox shell for boot testing (D-002). No desktop, no packages, no installer. Runs from RAM; touches no disks. |

## Phase 0 — Environment and architecture

| Item | Status | Evidence / notes |
|---|---|---|
| Environment inspection | TESTED | Win 11, Ryzen 5 7500X3D (6C/12T), 15 GiB, WSL2 Kali 2026.3, gcc 16.2 |
| Build host tools | TESTED | `orbit-build env-check` passes |
| Repository structure | IMPLEMENTED | ARCHITECTURE.md §5; planned dirs carry status READMEs |
| Core documents | IMPLEMENTED | README, ROADMAP, ARCHITECTURE, SECURITY_MODEL, PRIVACY_CHARTER, DESIGN_SYSTEM, DECISIONS |
| Pinned + checksum-verified sources | TESTED | kernel and BusyBox sha256 verified; mismatch path moves file aside and fails |
| Build entry point (`orbit-build`, `orbit-build.ps1`) | TESTED | env-check, kernel, rootfs, iso, test all exercised (the `.ps1` wrapper itself has not been run) |
| Reproducible initramfs | TESTED | two packs → identical sha256 (deterministic packing; a clean BusyBox recompile was not compared) |
| Reproducible ISO | IN PROGRESS | pinned xorriso dates and UUID: 5,902 → 10 differing bytes between builds. The rest is inside grub-mkrescue's FAT `efi.img` (random serial, timestamps). Fix: explicit xorriso/mformat pipeline (Phase 1b) |
| Reproducible kernel | NOT STARTED | `KBUILD_BUILD_*` set; two clean builds not yet compared |
| KVM acceleration for tests | BLOCKED | no `/dev/kvm` in WSL. Owner action: docs/dev-environment.md. Not urgent: tests take ~25 s under TCG |
| WSL network throughput | RESOLVED | measured ~4 MB/s in WSL on 2026-11-01 (was 84 KB/s on 2026-10-29) |

## Phase 1a — Stage-0 smoke image: **complete**

| Item | Status | Evidence / notes |
|---|---|---|
| Kernel 6.18.59 LTS with ORBIT fragment | TESTED | builds in ~5 min (12 jobs); boots in all test modes; release `6.18.59-orbit` |
| Kernel config verification | TESTED | every fragment line verified in the final `.config` (build fails otherwise); the failure path was caught once (path-with-spaces bug) |
| Static BusyBox 1.38.0 | TESTED | statically linked ELF; boots |
| ORBIT init self-tests (14) | TESTED | kernel-is-orbit, proc, devtmpfs, tmpfs, ikconfig, cgroup2, ext4, btrfs, ntfs3, squashfs, overlay, Landlock LSM, `/dev/ntsync`, os-release |
| Boot styles: minimal | TESTED | default ISO entry; screenshot verified |
| Boot styles: diagnostic | TESTED | used by direct-boot test |
| Boot styles: cinematic, interactive | IMPLEMENTED | menu entries exist; not exercised by automated tests |
| Hybrid BIOS/UEFI ISO (GRUB 2.14) | TESTED | boots under SeaBIOS and OVMF |
| QEMU boot tests: direct / ISO-BIOS / ISO-UEFI | TESTED | PASS, 4 s / 9 s / 10 s (TCG); direct mode also verifies clean poweroff |
| Harness negative test | TESTED | deliberately broken image → harness reports FAIL on the expected self-test |
| Interactive shell on console | TESTED | screenshot shows the ORBIT prompt after boot |

## Phase 1b — LFS base

| Item | Status | Notes |
|---|---|---|
| LFS 13.1-systemd source set | TESTED | all 94 sources (628 MiB) verified against LFS MD5s; SHA-256 manifest recorded (`base-system/lfs/sha256.manifest`) |
| Multilib decision (D-003a) | NOT STARTED | recommendation: native multilib; needed before chapter 5 |
| Cross toolchain (ch. 5) | NOT STARTED | will use ORBIT's 6.18 kernel headers, not the book's 7.1.8 |
| Temporary tools (ch. 6–7) | NOT STARTED | |
| Final system + systemd (ch. 8–9) | NOT STARTED | |
| GRUB built from source | NOT STARTED | the ISO currently uses the build host's (Kali) GRUB binaries; the menu header shows "2.14-2+kali1" |
| pacman packaging of base | NOT STARTED | D-007 |
| Live ISO (squashfs + overlayfs) | NOT STARTED | |

## Phase 1c and later

Everything from Phase 1c onward is **NOT STARTED** unless listed here.

| Area | Status | Notes |
|---|---|---|
| Brand: mark (SVG), ASCII banner, Void tokens | IMPLEMENTED | `assets/branding/`, `themes/void/tokens.json`; banner verified on screen |
| Theme contrast linter | TESTED | `tests/design/contrast_lint.py`: Void passes 10/10 pairs |
| GRUB menu with selectable boot styles | TESTED | 4 entries; screenshot verified. Uses the stock GRUB look, no ORBIT GRUB theme yet |
| Kernel-level groundwork for later phases | TESTED | NTSYNC (gaming), NTFS3 (migration), Landlock/AppArmor/nftables (security) present at runtime or in config |
| Graphical boot splash / login | NOT STARTED | Phase 2 |
| Installer, desktop, apps, store, security, privacy, gaming, migration, AI | NOT STARTED | Phases 1c–9 |

## Known issues

1. **ISO not fully reproducible:** about 10 bytes differ, inside grub-mkrescue's `efi.img`.
2. **Host GRUB in the ISO:** GRUB binaries come from the build host's Kali packages, which
   is not independent. Build GRUB from source in Phase 1b.
3. The `◯` glyph falls back to a plain "O" on the kernel VGA console font. A Phase 2 console
   font or splash will fix it.
4. ~~WSL networking is ~145× slower than the host.~~ Resolved: ~4 MB/s measured on 2026-11-01.
5. No KVM in WSL, so tests run under TCG. This is fine for now.
6. `cinematic` and `interactive` boot styles have no automated test.
7. Upstream `merge_config.sh` breaks on paths with spaces. **Fixed** by staging the fragment.
8. The harness mislabelled a fast-exiting failure as TIMEOUT. **Fixed**; the negative test
   now asserts the FAIL label.

## Next tasks (in order)

1. Owner decision D-003a (multilib), then `40-lfs-toolchain`: LFS chapter 5 cross toolchain
   with 6.18 headers.
2. Chapters 6–7 temporary tools, then the chapter 8 system as pacman packages.
3. GRUB from source; explicit xorriso pipeline (fixes reproducibility and independence).
4. squashfs live ISO booting systemd to a login prompt (Phase 1b exit criterion).
