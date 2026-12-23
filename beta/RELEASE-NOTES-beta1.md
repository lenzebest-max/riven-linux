# RIVEN 1.0 Public Beta 1 (Leviathan): release notes

Release Candidate 1 is the last step before RIVEN 1.0: a friendlier Welcome, plainer settings, Bluetooth pairing, Desktop Studio with ready-made themes, and Firefox as the browser. The image contains 1,972 packages on Debian 13 with kernel 6.18.59-riven1.

**Current image** · 1.0 Release Candidate 1 · [Download ISO](https://riven-iso.wisp-server-workers.workers.dev/riven-1.0.0-rc1-x86_64.iso) · [Installation and checksum](../RELEASE.md)

The release includes a full ISO. Tested in virtual machines with UEFI and BIOS: this build starts, its desktop, lock screen and problem reports work, and a full installation on an empty disk passed, including going back to a snapshot. It has not been tried on a real PC yet, and installing it next to Windows was not tested for this build. The notes below describe the original beta.

RIVEN is a free Linux desktop built on **Debian 13 "trixie"**, with its own desktop shell, apps and
look, KDE's KWin underneath, and RIVEN's own build of the Linux 6.18 kernel. It aims to be
beautiful, private, good for games and code, and easy to switch to from Windows.

This is the **first public beta**. It has been tested in virtual machines and on one real PC so far.
Please read [KNOWN-ISSUES.md](KNOWN-ISSUES.md) before installing, and the
[tester guide](BETA-TESTER-GUIDE.md) for how to try it safely from a USB stick.

---

## Highlights

### Everyday and work
- **Familiar apps:** Notepad, File Explorer, Photos, Paint, Calculator, Snipping Tool, Media Player,
  PDF Reader, Archive, Camera, Phone Link, Remote Desktop, Disk Management and more. Each is a
  proven open-source app (KWrite, Dolphin, Gwenview, KolourPaint, KCalc, Spectacle, Haruna, Okular…)
  with a RIVEN name and icon; its real name and licence are in Help → About.
- **Windows shortcuts:** `Win` opens search (press again for the full start menu), `Win`+`V`
  clipboard history, `Win`+`.` emoji, `Win`+`Shift`+`S` screenshot, `Win`+arrows to snap,
  `Win`+`Z` snap layouts, `Ctrl`+`Shift`+`Esc` Task Manager, `Alt`+`Tab`.
- **Printing and scanning** (driverless network printers, Gutenprint, Skanpage), Phone Link
  (KDE Connect) and nearby sharing (LocalSend).
- **Update Center** with a snapshot before updates, **System Doctor** health check with fix
  buttons, **backup** of your home folder to a USB drive, **battery saver**.

### Gamers
- **NVIDIA's open driver** (620.70.10) built in for GTX 16 / RTX 20-series and newer.
- **Gaming Center:** Steam, Heroic and Lutris in one library, game mode, MangoHud, controller
  support, Proton GE install (checksum-verified); Steam installs after you accept its licence.
- **Ten classic games built in:** Solitaire, Minesweeper, Mahjong, Sudoku, Reversi, Breakout,
  Blocks, Snake, Chess and Four in a Row.

### Coders
- Debian 13 with `apt`, plus Flathub in the Store. **Code Editor** (Kate) preinstalled.
- **Neon terminal:** RIVEN Konsole profile, fast prompt, 541 colour themes, and "Neon Terminal"
  (tiled system info, monitor and audio visualiser; three columns on ultrawide screens).
- RIVEN Move brings SSH keys, Git and VS Code settings. The launcher does maths, units, commands
  and search shortcuts.

### Privacy people
- No telemetry, no ads, no accounts. Every connection RIVEN makes by itself is listed in the
  Privacy Charter.
- **LibreWolf** browser with uBlock Origin locked on and HTTPS-only; fingerprinting protection
  without the 60 fps cap.
- **Privacy Center:** encrypted DNS (Quad9, Mullvad, AdGuard, Cloudflare; ad-blocking options),
  incoming-connection firewall, OpenSnitch, the official Tor Browser one click away.
- **NetScope** (which app talks to which server), **Encrypted Vault**, **panic button**
  (`Win`+`Shift`+`Esc` twice), a different made-up Wi-Fi hardware address per network.

### Hackers and security learners
- **Cyber Lab:** 11 guided, defender-style missions that run only on your own computer
  (127.0.0.1), with hints, flag checks and 12 cheat sheets. A legal-use notice comes first.
- **Security toolkit:** Nmap, John the Ripper, Hashcat, Hydra, Aircrack-ng, sqlmap, Nikto,
  Wireshark, Gobuster, ffuf and more preinstalled; 168 tools in 11 Kali-style categories.
- **Security Center:** malware and crypto-miner scanner (ClamAV + RIVEN rules), quarantine,
  weekly quick scan. Scans never leave your computer.

### Creators
- Paint, Photos, screenshots and screen recording, Media Player, and **Music** with synced lyrics.
- The **Store** (laid out like the Microsoft Store) searches Debian and Flathub together, lists
  199 Windows apps that also run on Linux, and shows "This app sends data to its maker." where
  that's true.
- **Add-on Center** with 2,060 switches: accent colours, wallpapers, sound packs, widgets, window
  effects, terminal themes. Real weather on the desktop and the dock.

### Students
- Free, no account, runs from a USB stick. PDF Reader, printing, Clock (alarms, timers, stopwatch),
  focus-timer and to-do widgets, Encrypted Vault, backups, Cyber Lab.

### Moving from Windows
- **Try it from a USB stick** without changing anything; Windows drives are read-only there.
- **Install next to Windows** with a plain-English installer; choose RIVEN or Windows at every start.
- **RIVEN Move** brings files, browser profiles (into LibreWolf), Chrome/Edge bookmarks and
  exported passwords, Thunderbird, Wi-Fi networks, fonts, wallpaper and Linux versions of about 70
  apps, from the same disk, a drive, or another computer over your home network.
- **`Get ready for RIVEN (Windows).cmd`** on the stick checks space and BitLocker, turns off
  Fast Startup (asks first) and helps export browser passwords.

---

## What's new since the development builds

**Fixes from real-PC testing**
- Wi-Fi: correct country rules for the kernel; Realtek power saving off; Realtek cards scan under
  their own address; new connection helper that picks the strongest adapter, stops at once on a
  wrong password and always says why a connection failed; Show/Hide password; driver for TP-Link
  RTL8821AU USB adapters.
- Installer: checks for Windows Fast Startup and for a Windows drive too full to share, and
  explains what to do in each case.
- NVIDIA: NVIDIA's open driver replaces the basic display mode that made RTX 40/50 cards slow,
  blurry and the wrong resolution.
- The live USB stick saves a problem report onto itself (`riven-reports/`), now including the
  Wi-Fi connection log.

**New**
- The **Leviathan** logo everywhere: boot, login, lock screen, dock, start menu, installer, terminal.
- Familiar app names and a matching RIVEN icon set; better first-run defaults for File Explorer
  and Notepad; GTK and Flatpak apps follow the dark look and your accent colour.
- Cyber Lab, the expanded security toolkit and the classic games.
- Store window in the Microsoft Store layout, with the Windows-apps catalogue.
- LibreWolf replaces Firefox; KDE Weather replaces RIVEN's own Weather app.
- Square corners by default (one "Rounded corners" switch); widgets off by default and editable
  one by one.
- Smoother: frame-locked animations, nothing blocking the shell, faster sign-in.
- Terminal: the Leviathan draws itself in before the welcome splash; `riven-ascii leviathan`.
- Opt-in fun: the Leviathan buddy swimming above the dock, and a Konami-code splash.

---

## Known issues

The short version: tested mainly in virtual machines; Wi-Fi fixes for some Realtek cards not yet
proven; installing needs enough free space on the Windows drive; Secure Boot must be off; RIVEN's
own update server isn't online yet. Full list: **[KNOWN-ISSUES.md](KNOWN-ISSUES.md)**.

## Thanks

RIVEN stands on **Debian**, **KDE**, Qt, LibreWolf, Mozilla, the Linux kernel and thousands of
open-source projects. Each keeps its own name and licence.
