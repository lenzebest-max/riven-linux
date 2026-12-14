# RIVEN Public Beta 1 test plan

Each test case has an ID, steps a stranger can follow, and the expected result.
"Last result" holds only what was actually observed, with the build and where the evidence is. A case with
no evidence says **not run**. Bugs found go to [BUGS.md](BUGS.md).

**Where tests run:**
- **VM-auto** is the QEMU desktop test with the in-OS probe (`build/riven-build test-desktop`,
  `riven-desktop-probe`; serial log in `out/<build>-uefi.log`).
- **VM-install** is `tests/installer/qemu-install-test.sh uefi`.
- **len-vm** is a QEMU overlay of a copy of the owner's real install (`.superpowers/tools/len-vm`).
- **HW** means real hardware. So far that is only the owner's PC: Ryzen, RTX 5060 Ti, RTL8851BE plus a TP-Link
  RTL8821AU USB adapter, and an LG 3440×1440 monitor.

**Rules:**
- No full ISO build or VM run at night, or while another session holds the SDK lock.
- One build check at a time (the "less testing" rule).

## Release artifact

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| REL-01 | Checksum | Join the parts (RELEASE.md), then `sha256sum` the ISO | 3,566,229,504 bytes, `6acc1d1b…1209` | **PASS** r8: GitHub asset sizes match `beta/release.json` (`check-release.mjs --github`, 2026-12-14) |
| REL-02 | Facts consistent | `node tools/release/check-release.mjs --discord <riven-discord> --github --links` | exit 0 | **PASS** 2026-12-14, without `--links`; links in REL-03 |
| REL-03 | Links | Same command with `--links` | No broken links | see READINESS |
| REL-04 | Package manifest | `out/<build>.packages` against `packages/riven-desktop.list` | Every listed package is present | **FAIL** r8: 18 security tools plus zip, ethtool and wireless-tools missing (BUG-001) |
| REL-05 | Version strings | `/etc/os-release`, `RIVEN.txt` on the ISO, GRUB header, installer title | All say `1.0.0-public-beta1+repair8` | **PASS** r8 for RIVEN.txt and GRUB (xorriso extract, 2026-12-14); installer title is "RIVEN Linux 1.0" (D5 fixes it in source) |
| REL-06 | Reproducible build | Build twice from one commit and compare the package lists | Identical `.packages` | **not run**: r7 and r8 were repacks, not clean builds |

## Boot, session, power

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| BOOT-01 | UEFI live boot | Boot the ISO in UEFI mode and choose RIVEN | Desktop with dock | **PASS** r8 VM-auto (66 s in the live-ISO VM, possibly TCG: not hardware-comparable, BUG-007) |
| BOOT-02 | Safe graphics | More options → safe graphics | Desktop at basic resolution | **not run** on r8 |
| BOOT-03 | Rufus ISO-mode stick | Write with Rufus in ISO mode (guide step 1), then boot on a UEFI PC | GRUB menu, then desktop | **not run** (only the older FAT32 file-copy stick was tested on HW) |
| BOOT-04 | DD-mode stick | Write with balenaEtcher, then boot | Desktop; Save report keeps it in `~/riven-reports` (next build) | **not run** |
| SES-01 | Lock and unlock | `Win`+`L`, then Enter | Lock card, then back to the desktop | **PASS** r8 VM-auto (LOCK_OK) |
| SES-02 | Log out and log in | Launcher → power → Sign out, then sign in | Greeter, then the same desktop | **not run** on r8 |
| PWR-01 | Restart / shut down | Launcher → power | Clean power-off within 15 s | **not run** on r8 (VM-auto powers off by script) |
| PWR-02 | Sleep and resume | Close the lid or choose Sleep, then wake | Lock screen; Wi-Fi and sound come back | **not run** anywhere: needs HW (laptop) |

## Install and recovery

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| INS-01 | Clean install, whole disk | VM-install uefi | Installed system boots to the desktop, 0 failed units | **PASS** on dev builds (2026-12-06/07); **not run** on r8 |
| INS-02 | Next to Windows | Real PC with Windows and enough free space | Both systems start from the boot menu | **PASS** HW, Beta 1 (owner, 2026-12-09); **not run** on r8 |
| INS-03 | Windows too full | Disk with less free space than needed | Installer explains and offers no split | **PASS** in source tests (dev6); **not run** on r8 |
| INS-04 | Fast Startup on | NTFS marked hibernated | Installer stops with steps | **not run** on r8 |
| INS-05 | Encrypted install | "Lock with a password" | Asks for the password at boot | **not run** (known issue) |
| REC-01 | Repair kit | `recovery/repair-kit` on the len-vm | Exit 0, 0 failed units | **PASS** len-vm 2026-12-12 (maintenance log) |
| REC-02 | Snapshot rollback | GRUB → RIVEN snapshots | Boots the previous snapshot | **not run** |

## Desktop, apps, settings

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| DSK-01 | Apps launch | Open Explorer, Terminal, LibreWolf, Control Center, Store | Each window appears | **PASS** r8 VM-auto for Dolphin and Konsole; others **not run** on r8 |
| DSK-02 | Search | `Win`, type "calc" | Calculator first | **not run** on r8 (launcher crash fixed in dev2 with a test) |
| DSK-03 | Settings persist | Change accent and wallpaper, sign out and back in | Kept | **not run** on r8 |
| DSK-04 | Screenshot | `Win`+`Shift`+`S`, select an area | PNG in Pictures/Screenshots and on the clipboard | **PASS** len-vm 2026-12-12 (full screen); area tool needs a person |
| DSK-05 | Media | Open an mp3 or mp4 | VLC plays, media keys work | **PASS** len-vm 2026-12-12 |
| DSK-06 | Files and external storage | Plug in a USB drive, copy a file, eject | Drive mounts, copy works, safe eject | **not run** |
| DSK-07 | Accessibility | Large text, high contrast, keyboard-only navigation of Control Center, reduced motion | Usable, nothing clipped | **not run** |
| DSK-08 | Display | Second monitor, scaling 125/150 %, ultrawide | Correct layout | HW dev3: ultrawide had the wrong size before the NVIDIA driver; **not re-run** |

## Network, devices

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| NET-01 | Ethernet | Plug in a cable | Online in under 10 s | VM (user-mode network) online; HW **not run** |
| NET-02 | Wi-Fi join | Quick Settings → network → password | Connected; honest error if it fails | HW **FAIL** on Beta 1 (disk full, NO_SECRETS mapping), fixed in repair6+; **not re-run** on HW |
| NET-03 | Wi-Fi after reboot | Reboot | Rejoins automatically | Open BUG-006 (adapter unplugged) |
| BT-01 | Bluetooth | Pair headphones or a mouse | Pairs and works after a reboot | **not run** anywhere |
| AUD-01 | Audio output and volume keys | Play a sound and change the volume | Audible, OSD shown | VM AC97 only; HW **not run** on r8 |
| AUD-02 | Microphone and webcam | Camera app | Picture and level meter | **not run** |
| PRN-01 | Printer | Add a network printer | Test page | **not run** (known issue) |

## Packages, updates, security, performance

| ID | Test | Steps | Expected | Last result |
|---|---|---|---|---|
| PKG-01 | Store install | Store → small Flathub app → Get | Installs and opens | **not run** on r8 |
| PKG-02 | apt install | `sudo apt install zip` | Installs | **not run** (and needed for BUG-001) |
| UPD-01 | System update | Update Center → Check | Debian updates listed and applied, reboot OK | **not run** on r8 |
| SEC-01 | Scanner and quarantine | VM-auto probe | 2 findings, quarantine OK | **PASS** r8 |
| SEC-02 | Toolkit preinstalled | `command -v nmap john hashcat` | All found | **FAIL** r8 (BUG-001) |
| SEC-03 | Browser protection | LibreWolf policies | uBlock force-installed | **PASS** r8 VM-auto |
| MOV-01 | RIVEN Move self-test | `riven-move --json selftest` | MOVE-OK | **PASS** r8 VM-auto |
| MOV-02 | Move disk guard | Small disk, large Windows folder | Stops before the reserve; offers a link | **PASS** in unit tests (`tests/move`, 273 total, 2026-12-12); HW **not run** |
| PERF-01 | Boot time | `systemd-analyze` on HW | Under 20 s to the greeter on an SSD | len-vm 6.8 s → 4.9 s (repair6, 2026-12-12); HW **not run** |
| PERF-02 | Idle RAM | `free -m` 1 min after sign-in | Under 1.5 GB | dev1 VM ~1.0 GB; r8 **not measured** |
| PERF-03 | Low-end | 4 GB RAM VM, 2 CPUs | Usable desktop; performance mode on by itself | **not run** |
