# RIVEN Linux — Architecture

What exists today (0.3.0-rc1) and how it fits together. Decisions referenced as D-xxx are in
[DECISIONS.md](DECISIONS.md); per-feature test status is in [CHECKLIST.md](CHECKLIST.md) and
[BUILD_STATUS.md](BUILD_STATUS.md). Anything not built yet is marked **planned**.

## 1. System layers

| Layer | Components | Origin | State |
|---|---|---|---|
| RIVEN applications | Control Center (`riven-control`), installer look and configuration (Calamares engine), `riven-report`, `riven-recovery` | RIVEN | exists |
| Integrated applications | Dolphin, Konsole, KWrite, KCalc, Ark, Gwenview, Spectacle, Haruna, Firefox ESR (RIVEN colours/profiles) | Debian | exists |
| Desktop shell | RIVEN Shell (`riven-shell`, C++20 / Qt 6.8 / QML on wlr-layer-shell): living wallpaper, widgets, dock/taskbar, launcher, quick settings, notification server and centre, OSD (D-017) | RIVEN | exists |
| Design system | QML module `Riven.UI` (compiled into the shell and Control Center); token values in `themes/void/tokens.json` mirrored in `ui/Theme.qml` | RIVEN | exists (tokens not yet read at runtime) |
| Lock screen | `org.riven.desktop` look-and-feel for KWin's screen locker (D-031) | RIVEN | exists |
| Compositor / window manager | KWin 6.3 (Wayland, Xwayland) without Plasma (D-016) | Debian | exists |
| Login / boot visuals | SDDM with RIVEN theme, Plymouth RIVEN theme, GRUB RIVEN theme (D-019) | RIVEN themes on Debian engines | exists |
| Platform services | systemd 257, logind, PipeWire/WirePlumber, NetworkManager, BlueZ, power-profiles-daemon, polkit, udisks2, snapper | Debian | exists |
| Graphics | Mesa 25 (amd64), Vulkan loader, linux-firmware packages | Debian | exists; 32-bit graphics not installed |
| Package management | apt from Debian + RIVEN's signed repository (D-015, D-029) | Debian + RIVEN | exists; RIVEN repository not publicly hosted yet |
| Kernel | Linux 6.18.59 LTS, Debian config + RIVEN fragments, release `6.18.59-riven<ABI>`, `.deb` + metapackages (D-018, D-030) | RIVEN build | exists |
| Boot | GRUB 2 (hybrid BIOS/UEFI ISO; GRUB on installed systems), live-boot initramfs, snapshot boot entries (D-021) | Debian + RIVEN scripts | exists; no Secure Boot (D-006) |
| RIVEN system services (`rivend`, Rust) | privileged broker for firewall, updates, migration, AI (SECURITY_MODEL.md) | RIVEN | planned |

## 2. Boot and session

1. **GRUB** (ISO: `build/stages/60-iso-desktop.sh`; installed: Calamares + `/etc/grub.d/42_riven_snapshots`)
   loads the RIVEN kernel and an initramfs-tools initramfs (zstd, `MODULES=most`).
2. **initramfs**: live media use `live-boot` (squashfs root + RAM overlay). Installed
   systems mount Btrfs `@`; `riven.snapshot=1` makes the `riven-snapshot` hook layer a RAM
   overlay over a read-only snapshot.
3. **systemd** → `riven-live-setup.service` (live only: the live user's rules in RAM,
   optional autologin) → **SDDM** (Wayland greeter on KWin, RIVEN theme).
4. **Session** `/usr/lib/riven/riven-session`: starts `kwin_wayland_wrapper --drm`, exports
   `WAYLAND_DISPLAY`/`DISPLAY`, then `riven-session-start` (single-instance lock, D-Bus/systemd
   environment, polkit agent, XDG autostart, `riven-shell` restart loop).
5. **RIVEN Shell** draws every desktop surface as layer-shell clients, owns
   `org.freedesktop.Notifications` and `org.riven.Shell`, registers global shortcuts with
   KGlobalAccel, and reads system state from `/proc`, `/sys`, KWin protocols, D-Bus and
   command-line tools (`nmcli`, `pactl`, `bluetoothctl`, `powerprofilesctl`, `brightnessctl`).

## 3. Privilege model (current)

- GUI applications run as the user. The only privileged RIVEN paths are polkit actions
  that run fixed programs through `pkexec`:
  - `org.riven.recovery` → `/usr/sbin/riven-recovery` (`auth_admin_keep`), used by the
    Recovery Center;
  - `org.riven.report` → `/usr/lib/riven/riven-report-system` (`auth_admin` every time,
    read-only), used by `riven-report`.
- Live media only: the live user `riven` has passwordless sudo/polkit, created in RAM at
  boot (D-032). Installed systems: the installer's account is in `sudo`; root is locked.
- Planned (SECURITY_MODEL.md): `rivend` broker in Rust with one polkit action per capability.

## 4. Build pipeline

Build host: WSL2 Kali on Windows (D-001); work tree `~/riven-work` on ext4; root stages run
via `wsl -u root` (`build/riven-build.ps1`).

```
riven-build desktop
 ├─ 15 kernel-desktop  6.18.59 + Debian config + RIVEN fragments (verified) in the trixie SDK
 │                     → linux-image/-headers-6.18.59-riven<ABI> + linux-image/-headers-riven
 ├─ 45 packages        source package "riven" (packages/riven/debian) in the SDK: shell +
 │                     Control Center (ctest), artwork, overlay → 12 RIVEN .debs
 ├─ 48 repo            (build user) signed apt repository ~/riven-work/repo
 ├─ 50 rootfs-desktop  Debian 13 base via mmdebstrap (cached by packages/riven-desktop.list)
 ├─ 55 image-desktop   base + apt install RIVEN from the repository (signatures checked),
 │                     live user, services, initramfs checks
 └─ 60 iso-desktop     squashfs + GRUB hybrid BIOS/UEFI ISO → out/riven-<version>-x86_64.iso
```

Inputs are pinned in `build/config/versions.env` (kernel and font by sha256; Debian packages
by the signed archive). **Not reproducible yet:** Debian packages come from the live mirror
(snapshot.debian.org pinning is the follow-up) and the ISO's GRUB comes from the build
host's packages.

The Stage-0 smoke pipeline (stages 10, 20, 30; BusyBox; `riven-build all/test`) remains a
fast kernel regression test. The LFS track (stage 40, `base-system/lfs`) is parked (D-015):
its chapter 5 toolchain was built on 2026-10-29 and nothing after it.

## 5. Updates and recovery

- **Updates:** apt. Debian packages from Debian's mirrors and security archive; RIVEN's
  packages (kernel included) from RIVEN's repository through `riven.sources`, which is
  **disabled until the repository is hosted** (D-029).
- **Kernel updates** install side by side (ABI in the release name); the previous kernel
  stays in the boot menu.
- **Snapshots** (D-021): Btrfs `@` (system) is snapshotted by snapper before and after every
  apt transaction and on demand; `/home`, `/var/log`, `/var/cache` are separate subvolumes
  and never rolled back. `riven-recovery restore N` makes snapshot N the system at next boot
  (the replaced system is kept for undo). GRUB's "RIVEN snapshots" menu boots snapshots
  read-only with a RAM overlay.

## 6. Disk and image layouts

**Live ISO.** El Torito BIOS + EFI image (GRUB), `/live/vmlinuz`, `/live/initrd.img`,
`/live/filesystem.squashfs` (zstd), `/boot/grub` (menu, RIVEN theme).

**Installed system.** GPT: ESP (FAT32, 512 MiB, `/boot/efi`) + Btrfs root with `@`, `@home`,
`@snapshots`, `@log`, `@cache`, `@swap` (swap file), `compress=zstd:1,noatime`. Optional
LUKS1 encryption of the root partition (GRUB 2.12 cannot open LUKS2/argon2). ext4 and XFS
are offered without snapshots. BIOS installs use an MBR partition table per Calamares.

## 7. Repository layout

| Path | Contents |
|---|---|
| `build/` | `riven-build` (+ `.ps1`), stages, `lib/` (common, sdk, repo), `config/versions.env` |
| `kernel/config/` | RIVEN fragments and the Debian base config |
| `desktop/riven-shell/` | RIVEN Shell, Control Center, `Riven.UI`, shaders, unit tests |
| `desktop/rootfs/` | files installed by RIVEN's packages (split by `packages/riven/debian/*.install`) |
| `desktop/lookandfeel/` | lock screen (look-and-feel package) |
| `desktop/assets/` | build-time artwork and sound generators, SDDM/Plymouth/GRUB theme sources |
| `packages/` | `riven/debian` (packaging), `keys/` (repository public key), `riven-desktop.list` (Debian package selection) |
| `tests/` | `lib/qemu.sh`, desktop (QEMU, VirtualBox), installer (install, update), boot (smoke), design |
| `sim/` | browser simulator (QEMU + noVNC on localhost; dev tool, smoke ISO) |
| `base-system/` | smoke-image init; parked LFS sources |
| `assets/`, `themes/` | brand mark, ASCII banner, Void tokens |
| `docs/` | dev environment, VirtualBox and real-hardware guides |
| `ai/`, `applications/`, `compatibility/`, `gaming/`, `migration/`, `privacy/`, `security/`, `terminal/`, `compositor/` | placeholders for planned work (each README states its status) |

## 8. Interfaces between components

- **D-Bus:** `org.riven.Shell` at `/Shell` (session bus): `toggleLauncher`,
  `toggleQuickSettings`, `toggleNotifications`, `closePanels`, `status`.
  `org.freedesktop.Notifications` (spec 1.2) is served by the shell.
- **Settings:** `~/.config/riven/shell.json` over `/usr/share/riven/shell-defaults.json`;
  the shell writes KWin (`kwinrc`), KDE (`kdeglobals`) and GTK settings from them.
- **polkit actions:** `org.riven.recovery`, `org.riven.report`.
- **Kernel command line:** `riven.autologin=1` (live), `riven.snapshot=1` (snapshot boot),
  `riven.test=desktop`, `riven.test.installed=1`, `riven.install=1`,
  `riven.install.encrypt=1` (automated tests only).
- **Planned:** `org.riven.*` system-bus API of `rivend`; runtime theme tokens; app
  integration manifests.
