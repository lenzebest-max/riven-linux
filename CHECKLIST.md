# RIVEN Linux — Implementation Checklist

Persistent checklist for the 2026-11-01 master directive. One line per deliverable,
grouped by the directive's sections. Status words match [BUILD_STATUS.md](BUILD_STATUS.md):

`TESTED` passed an automated or recorded test in a VM · `VERIFIED ON HARDWARE` ·
`IMPLEMENTED` code exists, not yet verified · `PARTIAL` some of it exists (the note says
what) · `NOT STARTED` · `BLOCKED`. Nothing is marked TESTED because its UI exists; the
Evidence column says what ran. Sections below 0.3 describe 0.2 unless a row says otherwise.

Last updated: 2026-11-08 (0.3.0-rc1: test results in BUILD_STATUS.md)

## Milestone 0.3 — updatable and proven on real hardware

| Item | Status | Evidence / notes |
|---|---|---|
| Git history | TESTED | baseline a81d980 on main; 0.3 work on `release-0.3` |
| Owner decisions D-022..D-028 recorded | TESTED | DECISIONS.md |
| Kernel as .debs with ABI releases + metapackages (D-030) | TESTED | 6.18.59-riven1 in the ISO; riven2 installed by the update test next to riven1, booted, rolled back |
| RIVEN as 12 Debian packages (D-029) | TESTED | stage 45; image installs them via apt from the repository; rebuilds are byte-identical when sources do not change |
| Signed apt repository | TESTED | stage 48; InRelease/Release.gpg verified with the committed public key; apt verifies with `Signed-By` |
| ISO built from the packages | TESTED | final rc1 ISO `9cb73ad3…` |
| Update path on an installed system (apt full-upgrade from RIVEN's repository) | TESTED | update-uefi PASS 2026-11-08T05:08Z |
| Roll back a bad update from the automatic pre-update snapshot; undo | TESTED | update-uefi PASS |
| Snapshot boot (GRUB "RIVEN snapshots", RAM overlay, nothing persists) | TESTED | update-uefi PASS |
| RIVEN repository reachable by real users | BLOCKED | no public hosting yet (owner item); `riven.sources` ships disabled |
| riven-report (D-028) | TESTED | live (root + user) and installed system: REPORT_OK, no leaks of MAC, machine ID, user or host name, test password |
| Lock screen (D-031) | TESTED | locks and unlocks by keyboard: live (no password) and installed (typed password); build-time greeter check |
| Installer: UEFI | TESTED | install-uefi 2026-11-08 |
| Installer: BIOS | TESTED | install-bios PASS 2026-11-08T06:17Z (final ISO) |
| Installer: disk encryption | NOT TESTED | test automation cannot tick "Encrypt system" yet (aborted run in history.log) |
| Login screen path, VirtualBox 3D | TESTED | desktop-bios-greeter PASS; vbox-bios PASS (OpenGL SVGA3D) |
| Live/test parts removed from installed systems (D-032) | TESTED | LIVE-REMNANTS all 0, live-pkgs 0 |
| Privacy/security defaults (D-033): firewall, sysctl, Wi-Fi MAC config | TESTED (presence) | probe: firewall active with drop policy, `vm.max_map_count`, `ptrace_scope`, NM config loaded. Firewall behaviour against inbound traffic, Firefox policy effect and NTFS read-only mounting are IMPLEMENTED, not tested |
| Real-hardware USB boot | NOT TESTED | needs the owner: docs/REAL-HARDWARE.md |

## Phase 1 — Foundation (graphical bootable ISO)

| Item | Status | Evidence / notes |
|---|---|---|
| Inspect project, preserve smoke pipeline | TESTED | smoke kernel/initramfs/ISO stages unchanged; `riven-build test` still the smoke regression |
| Base decision: Debian 13 packages (D-015) | TESTED | image boots to the desktop; 1,067 packages, signed archive |
| SDK chroot (trixie, gcc 14) | TESTED | stage 15/45 build inside it |
| Desktop kernel 6.18.59-riven (Debian config + fragments) | TESTED | every fragment line verified; `.deb` built in 16 min |
| RIVEN Shell builds + unit tests | TESTED | `ctest`: rivencore + control suites pass |
| Desktop image (stage 55) | TESTED | live-boot + RIVEN Plymouth theme verified inside the initramfs |
| Hybrid BIOS/UEFI desktop ISO (stage 60) | TESTED | boots via GRUB under SeaBIOS, OVMF and VirtualBox BIOS |
| Boots to graphical desktop in QEMU (BIOS, UEFI) | TESTED | automatic sign-in and login-screen modes pass (history.log 2026-11-01 18:28Z/18:32Z/18:37Z) |
| VirtualBox boot (3D, VMSVGA) | TESTED | automated probe PASS (182 s) and keyboard walk-through |

## Installer & recovery (mission phase 1, release 0.2.0) — D-020, D-021

| Item | Status | Evidence / notes |
|---|---|---|
| Graphical installer (Calamares 3.3 engine, RIVEN sidebar, stylesheet, slideshow, branding) | TESTED | `desktop/rootfs/etc/calamares`, `usr/share/calamares/branding/riven` |
| Stages: welcome/language, hardware checks, time zone, keyboard, destination + partitioning + filesystem, account, summary, progress, bootloader, finish | IMPLEMENTED | Calamares modules; network: requirement check only (connect via quick settings) |
| Optional software selection during install | NOT STARTED | belongs with the Store (needs network; phase 3) |
| Disk safety: nothing preselected, summary, "Install now?" | TESTED (partly) | `initialPartitioningChoice: none`, `prompt-install: true` |
| Erase disk / alongside Windows / replace partition / manual / other drive | IMPLEMENTED | Calamares partition module (KPMcore); only "erase" exercised (UEFI install test PASS); alongside/replace/manual not tested |
| Btrfs default with @, @home, @snapshots, @log, @cache | TESTED | install test: subvolumes + fstab (zstd:1) verified on the installed disk |
| GRUB on UEFI (+ removable fallback) and BIOS; offline grub-efi-amd64 / grub-pc | TESTED (UEFI) | installed system boots via Boot entry "riven"; grub-efi-amd64 installed; BIOS not yet run. Fixed: GRUB could not read rsync-sparse kernel on Btrfs (`unsparse-boot-files`) |
| os-prober (Windows entries) | IMPLEMENTED | `GRUB_DISABLE_OS_PROBER=false`; no Windows disk tested |
| Live-only parts removed from installed system | TESTED | `shellprocess-rivenlive.conf`, packages remove |
| snapper + automatic pre/post snapshots around apt | TESTED | `setup-snapshots`; snapper's 80snapper hook |
| Snapshots in the boot menu (Debian has no grub-btrfs) | TESTED (partly) | entry generated and shown; booting it not yet tested; `/etc/grub.d/42_riven_snapshots` |
| Booting a snapshot with a RAM overlay | IMPLEMENTED | initramfs `local-bottom/riven-snapshot` |
| Rollback / undo rollback (`riven-recovery`) | TESTED (rollback) | install test: canary in /etc gone, /home file kept after restore + reboot; undo not tested; renames @, snapshots back |
| Recovery Center (Control Center, Backup & recovery) | IMPLEMENTED (UI not exercised) | list, create, delete, restore, undo, apt-snapshot switch, retention |
| Backups to external drives, scheduled backups | NOT STARTED | phase 2 (backup tools) |
| Secure Boot | NOT STARTED | RIVEN kernel is not signed by a key shim trusts (D-006) |
| Automated install test (QEMU, real installer driven by keyboard) | TESTED (UEFI) | `tests/installer/qemu-install-test.sh` PASS 2026-11-01 21:59Z (install 1305 s, installed checks 281 s); BIOS + encrypted variants not run |
| Disk encryption (LUKS1, single passphrase) | IMPLEMENTED | `luksGeneration: luks1`, cryptsetup-initramfs, luksbootkeyfile; not tested |
| Manual VirtualBox guide | IMPLEMENTED | `docs/TESTING-VIRTUALBOX.md` |

## Phase 2 — Visual desktop

| Item | Status | Notes |
|---|---|---|
| Design system shared module (`Riven.UI`) | TESTED | renders in shell and Control Center screenshots; glass now a vector path |
| Cinematic boot: themed GRUB | TESTED | menu captured in every automated test (`grub-menu.png`); error screen + pause fixed; countdown bar too thick (cosmetic) |
| Cinematic boot: Plymouth RIVEN animation | TESTED | seen on the default entry in VirtualBox (ring, circling node, wordmark, progress) |
| Login screen (SDDM RIVEN theme) | TESTED | VirtualBox + QEMU login-screen test; preselects the first user; Enter signs in |
| Login → desktop intro sequence + sound | IMPLEMENTED | stuck-intro bug fixed; the intro itself not captured since the fix; sound not verifiable headless |
| Living desktop (5 scenes, day-phase, parallax) | TESTED (partly) | riven scene animating on llvmpipe and SVGA3D; all 8 presets render as previews; day-phase timing and parallax not tested |
| Static wallpapers + user image | IMPLEMENTED | |
| Weather-reactive wallpaper | NOT STARTED | needs a weather source; privacy review first |
| Soundscapes | NOT STARTED | |
| Dock/taskbar: pinned, running, focus, cycle, menus, pin/unpin | TESTED (partly) | launch, window list, running + active indicators verified; right-click menus and pinning not exercised |
| Dock: workspaces, tray, clock, notification badge, auto-hide | TESTED (partly) | workspace dots, tray, clock, badge seen; auto-hide not tested |
| Dock: left/right placement | NOT STARTED | bottom only |
| System tray (StatusNotifierItem apps) | NOT STARTED | network/audio/battery indicators exist; 3rd-party tray icons do not |
| Launcher: pinned, all apps, search apps/settings/files, maths, `>run` | TESTED (partly) | opens via Windows key, Meta+S, D-Bus; pinned grid renders; search results not exercised |
| Window management: rounded, blur, shadows, snapping, workspaces, overview | TESTED (partly) | VirtualBox 3D: blur/scale/magiclamp/slide/overview loaded, Overview seen; snapping not tested |
| Notifications server, popups, history, actions, focus mode | TESTED (partly) | D-Bus Notify + history verified; popup animation and actions not captured |
| Quick settings: Wi-Fi, BT, VPN, airplane, focus, perf, night light, power, volume, output, brightness, media, live stats | TESTED (partly) | opens (Meta+A, D-Bus), shows real states (Ethernet on, no Wi-Fi/BT adapter in VMs); toggles not exercised |
| Volume OSD + media/volume/brightness keys | IMPLEMENTED | |
| Lock screen with RIVEN design | PARTIAL | kscreenlocker (KWin) locks; RIVEN-styled lock screen not built |
| Multi-monitor | IMPLEMENTED | background + dock per screen; overlays follow primary |
| Accessibility (reduce motion, keyboard nav, focus rings) | PARTIAL | no screen reader integration tested |

## Phase 3 — Core applications

| Item | Status | Notes |
|---|---|---|
| Control Center: System, Appearance, Environments, Display, Sound, Network, Bluetooth, Power, Task Manager, Storage, Startup & services | TESTED (partly) | System and Appearance pages render with live data and wallpaper previews; other pages not exercised yet |
| Control Center: Firewall, Privacy, Permissions, Updates, Drivers, Recovery, Gaming profiles, Developer | NOT STARTED | not shown in the UI until real |
| Files | PARTIAL | Dolphin with RIVEN colours, launches (tested); no RIVEN-built file manager yet |
| Notepad | PARTIAL | KWrite with RIVEN colours |
| Terminal | PARTIAL | Konsole with RIVEN profile, launches with bash (tested); Ctrl+Alt+T works |
| Calculator, screenshot, media player, archive, image viewer | PARTIAL | KCalc, Spectacle, Haruna, Ark, Gwenview themed |
| Browser | PARTIAL | Firefox ESR; no RIVEN browser UI |
| Paint-style editor, disk utility | NOT STARTED | |

## Phases 4–9

| Area | Status | Notes |
|---|---|---|
| Networking, audio, Bluetooth, power stacks | IMPLEMENTED | NetworkManager, PipeWire, BlueZ, power-profiles-daemon in the image |
| Bluetooth pairing UI | NOT STARTED | connect/disconnect paired devices only |
| Updates (channels, atomic, rollback) | NOT STARTED | D-008 (filesystem) still needs the owner |
| Backup & recovery (Btrfs snapshots) | see Installer & recovery section | external-drive backups not started |
| Security suite (ClamAV, firewall UI, quarantine) | NOT STARTED | nftables in image; ClamAV not yet |
| Gaming Hub, Steam, Proton, MangoHud, GameMode | NOT STARTED | i386 multiarch registered; packages exist in trixie |
| Windows compatibility (Wine, Bottles, compat DB) | NOT STARTED | |
| Virtualization centre | NOT STARTED | |
| AI assistant (local) | NOT STARTED | |
| Developer centre | PARTIAL | Git status widget; git in image |
| Cybersecurity centre | NOT STARTED | |
| Creator studio, Work environment apps | NOT STARTED | environment presets exist (layout only) |
| Environments (Work/Gaming/Cyber/Creator/Developer) | IMPLEMENTED | pinned apps, widgets, wallpaper; never restricts apps |
| Customization: accent, wallpaper, effects, dock, clock, theme import/export | IMPLEMENTED | |
| Customization: icon packs, cursors, fonts, sounds, per-app themes | NOT STARTED | |
| Migration centre (RIVEN Move) | DONE 1.0.0-dev1, VM selftest + real Windows sender test | `riven-move` (Control Center → RIVEN Move): over the home network from Windows/macOS/Linux, from a Windows or Linux partition, or from a drive/folder; files, complete Firefox profiles, Chromium bookmarks + exported passwords into Firefox (NSS), Thunderbird, Wi-Fi (Windows), SSH, Git, fonts, wallpaper, VS Code, apps mapped to Debian/Flathub (D-035) |
| Installer (Calamares + RIVEN branding) | see Installer & recovery section | |
| First-run setup | NOT STARTED | |
| App Store | NOT STARTED | |
| SDK / marketplace | NOT STARTED | |
| Cloud sync | NOT STARTED | |
