# desktop/

The RIVEN desktop (D-016, D-017, D-019, D-031). **Status: exists and is tested in VMs**
(see CHECKLIST.md for each feature).

| Path | What |
|---|---|
| `riven-shell/` | RIVEN Shell (`riven-shell`) and Control Center (`riven-control`), C++20 / Qt 6.8 / QML; the `Riven.UI` design module; unit tests (`ctest`) |
| `rootfs/` | files RIVEN's packages install: session scripts, KWin/KDE/SDDM defaults, installer (Calamares) configuration and branding, recovery and snapshot tooling, `riven-report`, live-session setup, automated-test hooks |
| `lookandfeel/` | the RIVEN lock screen (look-and-feel `org.riven.desktop` for KWin's screen locker) |
| `assets/` | build-time generators for sounds, icon, Plymouth/GRUB/installer artwork; SDDM theme |

Everything here is built into Debian packages by `packages/riven/debian` (stage 45); which
file goes to which package is listed in `packages/riven/debian/*.install`.
