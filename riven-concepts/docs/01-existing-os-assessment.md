# 01 · Existing OS assessment: ORBIT Linux 0.3.0-rc1, the base RIVEN grows from

Inspected 2026-12-05 on branch `release-0.3` (last commit `41277c2`). Sources: the repository
itself (`ARCHITECTURE.md`, `CHECKLIST.md`, `BUILD_STATUS.md`, `DECISIONS.md` D-001…D-033,
`ROADMAP.md`, `SECURITY_MODEL.md`, `PRIVACY_CHARTER.md`, `DESIGN_SYSTEM.md`,
`docs/IMPROVEMENTS.md`, `desktop/`, `packages/`, `build/`). Nothing in the OS tree was changed
during this phase. Everything for RIVEN lives in `riven-concepts/`.

## In one paragraph

ORBIT is a real, bootable distribution, not a mock-up. It builds its own Linux 6.18 LTS kernel,
ships **12 Debian packages** of its own from a **signed apt repository**, boots BIOS and UEFI from a
hybrid ISO with themed GRUB, Plymouth and SDDM, runs **KWin (Wayland)** with its own desktop shell
(**ORBIT Shell**, C++20/Qt 6/QML on wlr-layer-shell, ~4,400 lines of QML/C++) and its own
**Control Center**, installs through **Calamares** onto **Btrfs with automatic snapper
snapshots**, and can **update and roll back** (kernel included) from the boot menu. All of this
is tested in QEMU and VirtualBox. Not yet tested on real hardware. The big feature areas the
RIVEN brief cares most about (gaming hub, AI, privacy center, security center, store, migration,
VM tooling) exist **only as plans and placeholder folders**. So RIVEN keeps a solid,
tested foundation and builds the "Centers" on top of it.

## Inventory

Status words follow ORBIT's own checklist: **Tested** (passed a VM test), **Implemented** (code
exists, not verified), **Partial**, **Planned/Not started**.

| Area | What exists today | Status | Notes for RIVEN |
|---|---|---|---|
| Architecture | Layered: kernel → Debian 13 userspace → KWin → ORBIT Shell + Control Center → integrated KDE apps. Planned privileged broker `orbitd` (Rust) | Tested (broker planned) | Keep. `orbitd` becomes `rivend`, the natural back end for every RIVEN Center |
| Linux base | Debian 13 "trixie" binary packages (D-015), 1,067 packages in the image. An LFS track is parked | Tested | Keep. Arch-like flexibility should come from backports, RIVEN's repo, Flatpak and (optionally) Distrobox, not from changing the base |
| Package management | apt + ORBIT's signed repo (stage 48), kernel as `.deb` with ABI releases + metapackages, byte-identical rebuilds. Repo not publicly hosted | Tested / repo hosting blocked | Rename `orbit-*` → `riven-*` with transitional packages; hosting is still the owner's open item |
| Kernel | 6.18.59 LTS, Debian config + verified ORBIT fragments, `-orbit<ABI>` release naming, side-by-side updates | Tested | Release suffix becomes `-riven<ABI>`. No Secure Boot signing yet (D-006) |
| Boot | GRUB 2 hybrid ISO, live-boot, snapshot boot entries, ORBIT GRUB + Plymouth themes | Tested | Re-theme only; mechanics stay |
| Login / lock | SDDM with ORBIT theme; lock screen as look-and-feel package `org.orbit.desktop` (needs Plasma modules) | Tested | Re-theme; the lock screen already depends on Plasma parts, which eases a Plasma move |
| Desktop | **KWin 6.3 without Plasma** (D-016) + **ORBIT Shell**: living wallpaper (5 scenes), dock/taskbar, launcher (apps, settings, files, maths, `>run`), quick settings, notification server and centre, OSD, desktop widgets, workspaces, multi-monitor | Tested (partly) | ⚠ The RIVEN brief asks for **KDE Plasma** as primary and **Hyprland** as a second session. See "Decision needed" below |
| Design system | `Orbit.UI` QML module; tokens in `themes/void/tokens.json`; "Void" black-glass identity, Space Grotesk / Inter / JetBrains Mono, cut-corner signature, glyph set, motion tokens, accessibility rules, contrast lint | Implemented (tokens not read at runtime) | RIVEN keeps the system (tokens, motion, a11y) and swaps the brand layer: Midnight/Violet palette, Fault mark |
| Control Center | System, Appearance, Environments, Display, Sound, Network, Bluetooth, Power, Task Manager, Storage, Startup & services, Recovery | Tested (partly) | Becomes RIVEN Settings + the System Monitor/Doctor/Backup Centers. Firewall, Privacy, Updates, Drivers, Gaming pages: not started |
| Integrated apps | Dolphin, Konsole, KWrite, KCalc, Ark, Gwenview, Spectacle, Haruna, Firefox ESR (with ORBIT colours and profiles) | Partial | Keep as the "polished wrappers" the brief asks for; RIVEN themes them |
| ORBIT tools | `orbit-recovery` (snapshots, restore, undo), `orbit-report` (privacy-safe diagnostics), Calamares branding, live-session tooling | Tested | Rename to `riven-*`; Recovery feeds the Backup Center and Update Center history |
| Installer | Calamares 3.3 with ORBIT sidebar/slideshow; Btrfs subvolume layout; LUKS1 option; os-prober; UEFI + BIOS install tests | Tested (encryption untested) | Re-brand; add RIVEN software choices (gaming, AI, security toolkits) and migration hand-off |
| Updates / recovery | Snapper pre/post snapshots around apt, bootable snapshots with RAM overlay, rollback + undo, monthly scrub | Tested | This is a standout feature. The Update and Backup Centers should be built around it |
| Security | Firewall (deny inbound), sysctl hardening, reduced KWin grants, polkit-gated privileged actions, live/test packages removed on install, NTFS read-only in live | Tested (presence) | Security Center UI, AppArmor profiles, USBGuard, ClamAV, toolkits: not started |
| Privacy | No telemetry; Firefox policy (telemetry/Pocket/sponsored off, HTTPS-only); Wi-Fi MAC privacy; fwupd auto-refresh off; installer makes no network calls; Privacy Charter lists every connection | Tested / implemented | Privacy Center (permissions, connection monitor, DNS-over-TLS, Tor routing): not started |
| Gaming | `vm.max_map_count`, split-lock mitigation off, i386 multiarch registered | Partial | Gaming Center, Steam, Proton, MangoHud, GameMode, Gamescope: not started; 32-bit graphics not installed yet |
| AI | Permission model written (SECURITY_MODEL §6: AI sees nothing unless shared) | Planned | AI Studio, Ollama integration: not started |
| Virtual machines | VM-friendly image: QEMU (BIOS/UEFI, TCG and KVM), VirtualBox VMSVGA tested; test harness `tests/lib/qemu.sh` | Tested as a guest | VM Center (running VMs *on* RIVEN) not started |
| Migration | Read-only Windows safety rules written (SECURITY_MODEL §7) | Planned | Migration Center not started |
| Branding | ORBIT mark (broken ring + satellite node), `O R B I T` wordmark, ASCII banner, GRUB/Plymouth/SDDM themes, sounds | Tested | Replaced by RIVEN in a later, approved phase (≈226 files mention "orbit": 137 in `desktop/`, 21 in `packages/`, 18 in `build/`, 13 in `tests/`) |
| Real hardware | Guide in `docs/REAL-HARDWARE.md` | Not tested | Still the most important open test |

## What works well and must be preserved

1. The **package-based build** (stages 15 → 45 → 48 → 50 → 55 → 60) and the signed repository.
2. **Btrfs + snapper + bootable snapshots + rollback/undo**, which already deliver "updates you can trust".
3. **Test automation**: QEMU desktop/install/update tests, VirtualBox probe, contrast lint.
4. The **privacy defaults and the Privacy Charter** (every connection listed), which give the RIVEN
   Privacy Center its content on day one.
5. The **design system's discipline**: tokens, motion budget, "no fake activity", accessibility, plus
   the cut-corner signature (it survives in RIVEN as the Fault mark's chamfer).
6. **ORBIT Shell's working pieces**: launcher search, notification server, quick settings,
   layer-shell surfaces, KWin integration, Control Center back ends.

## What needs improvement (beyond the rebrand)

- Every **Center** in the RIVEN brief is new work: AppHub, Gaming, AI Studio, Privacy, Security,
  NetScope, Migration, VM Center, Driver Manager, System Doctor, Update/Backup UI, File Transfer.
- `rivend` (the planned privileged broker) is a prerequisite for most Centers doing real work safely.
- 32-bit graphics, Steam/Proton stack, NVIDIA driver handling, Secure Boot signing.
- Disk-encryption install path is untested; real-hardware boot is untested.
- Repository hosting (owner item) blocks updates reaching real users.
- Design tokens are mirrored by hand in `Theme.qml`, not read at runtime, so per-user accent and theme switching is partial.

## Decisions RIVEN will need (for the implementation plan, not now)

1. **Desktop: Plasma vs ORBIT Shell.** ORBIT deliberately runs KWin *without* Plasma, with its own
   shell (D-016/D-017). The RIVEN brief wants KDE Plasma as the primary desktop. Options:
   (a) ship real **Plasma 6** with a RIVEN Global Theme and move ORBIT Shell's unique parts (Modes,
   Command Center, recovery UI) into plasmoids and apps; (b) keep **RIVEN Shell** (renamed ORBIT
   Shell) on KWin and make it Plasma-*compatible* (Plasma apps, KDE settings), which is closer to
   today and less work; (c) a hybrid. Debian 13 ships **Plasma 6.3.6** while upstream is 6.8, so
   option (a) also needs a version policy (see `04-design-research.md` §0).
2. **Hyprland session.** Not in Debian 13 main (backports only). Needs a packaging decision and a
   shared-components plan (Quickshell uses QML like the RIVEN shell).
3. **Tor-based browser.** Ship the official Tor Browser via `torbrowser-launcher`. A modified browser
   can't use the Tor name or logo (research §6).
4. **Security toolkit scope.** Kali-style `riven-tools-*` metapackages, opt-in, never installed by default.
5. **Package and identifier renames** (`orbit-*` → `riven-*`, `org.orbit.*` D-Bus/polkit IDs, kernel
   suffix) with transitional packages so existing installs upgrade cleanly.
