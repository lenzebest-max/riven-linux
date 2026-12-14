# RIVEN Linux — Roadmap

Phases overlap where dependencies allow, but a phase is **done only when its exit criteria
pass as automated tests**. Current status per feature is in [BUILD_STATUS.md](BUILD_STATUS.md).

## Phase 0 — Environment and architecture
Repo structure, core documents, decision record, pinned sources, reproducible build entry
point, host dependency list, QEMU harness.
**Exit:** `riven-build env-check` passes on the build host; documents committed.

## Phase 1 — Bootable foundation
- **1a. Stage-0 smoke image.** RIVEN kernel (6.18 LTS, verified config fragment) + BusyBox
  initramfs + RIVEN init with self-tests → hybrid BIOS/UEFI ISO.
  **Exit:** `riven-build test` passes in all three modes (direct, ISO+SeaBIOS, ISO+OVMF).
- **1b. LFS base.** Cross-toolchain, temporary tools, chroot, final LFS 13.1 system with
  systemd. Multilib decision (D-003a). Each package built as a pacman package. Live ISO with
  squashfs + overlayfs root.
  **Exit:** the ISO boots to a systemd multi-user target with networking (NetworkManager) and
  a login prompt in QEMU (BIOS and UEFI); `pacman -Q` lists the base system;
  boot-to-login time recorded.
- **1c. Installed system.** Scripted (non-graphical) installer into a QEMU disk: GPT, ESP,
  ext4/Btrfs, optional LUKS2, GRUB.
  **Exit:** install → reboot → login works on a fresh QEMU disk with and without encryption.

## Phase 2 — RIVEN desktop
Mesa/Vulkan/PipeWire/Qt 6 via BLFS recipes. Compositor spike (D-009), then the RIVEN
plugins (effects config, snapping, performance mode). QML shell: panel, dock, command
launcher, app hub, radial launcher, notification daemon (freedesktop spec), quick settings,
workspaces, search index. Graphical boot splash and login greeter (minimal and underground
styles).
**Exit:** in a QEMU (virgl) session: log in graphically, launch apps from each of the 5
navigation paths, receive a notification, toggle performance mode; automated via
compositor IPC + screenshot diff tests; idle CPU < 1% measured.

## Phase 3 — Core applications
RIVEN Terminal (tabs, splits, profiles, live monitors), Files, Notepad, Control Center
(all 11 categories as navigable shells, with System/Appearance/Performance functional),
Welcome.
**Exit:** per-app automated tests; Terminal passes `vttest` basics and a shell compatibility
suite.

## Phase 4 — Package and update ecosystem
RIVEN repository with signed packages and DB, Flatpak integration, RIVEN Store, update
channels (Stable/Beta/Experimental), snapshots and rollback per D-008, recovery entry.
**Exit:** update → break → roll back is demonstrated automatically in QEMU.

## Phase 5 — Privacy and security
Security profiles, nftables firewall UI, AppArmor profiles, USBGuard, ClamAV-based scanner
with quarantine, Privacy Center with live connection monitor.
**Exit:** profile switch tests; scanner detects EICAR and quarantines/restores it; privacy
monitor attributes connections from a test app.

## Phase 6 — Gaming
Multilib graphics stack, Steam (native), Proton/Proton-GE management, Gaming Hub,
console-style full-screen mode, MangoHud-class overlay, performance profiles via
power-profiles/gamemode.
**Exit:** Steam installs and launches a Proton title on a real AMD GPU (manual hardware
test, logged); controller navigation of the console mode.

## Phase 7 — Windows migration and compatibility
Windows detection (read-only), migration engine with previews and storage estimates,
shared-folder integration, browser/dev-env/game-library import, Windows App Center (Wine
prefixes), optional KVM/QEMU Windows VM tooling.
**Exit:** migration tests against synthetic NTFS images including BitLocker-flagged,
hibernated and dirty volumes (must refuse safely).

## Phase 8 — AI and advanced integration
AI broker, local backend, optional cloud providers, terminal and Control Center
integrations, action history.
**Exit:** permission-boundary tests: no unapproved execution, no content leaves without
consent, dangerous command classes always require confirmation.

## Phase 9 — Installer and release
Graphical installer (all spec features, migration hand-off), first-boot Welcome,
reproducible release ISO, recovery image, hardware test matrix, release docs.
**Exit:** two independent builds produce the same ISO hash; installs pass on the hardware
matrix.
