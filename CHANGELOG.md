# RIVEN Linux changelog (formerly ORBIT Linux)

## 1.0.0-rc1 (2026-12-23): 1.0 Release Candidate 1

Tested in virtual machines with UEFI and BIOS: this build starts, its desktop, lock screen and problem reports work, and a full installation on an empty disk passed, including going back to a snapshot. It has not been tried on a real PC yet, and installing it next to Windows was not tested for this build.

[Downloads and verification](RELEASE.md) · 3,807,645,696 bytes · SHA-256 `28f6f6b97824c653bafc5e0d0221e7ff4742ce2bbbc431f7f5a6516491abc2d2`

- **Installer:** its own icon and a single dock button while it runs, the full version name in the side bar, and link buttons without stray icons.
- **Dock:** a running app that belongs to a pinned button uses that button, so nothing appears twice.
- **Start menu:** the highlight fits the chosen entry and no longer runs into the one below.
- **Live USB:** the screen no longer locks by itself while you try RIVEN, and the automatic start-up report stays silent.
- **Welcome is easier:** changing your mind about privacy no longer asks for a password without need, a cancelled choice goes back, and without internet the apps step offers "Join Wi-Fi".
- **Quick Settings and widgets:** the tiles fill every row, "This PC" shows memory, storage and more at a glance, and desktop widgets line up under the top bar.
- **Bluetooth pairing in Control Center:** find and pair headphones, mice and other devices without a terminal.
- **Plainer Control Center:** clear words instead of technical names, friendly messages when something is empty, loading or fails, and a working scroll bar on every settings page.
- **Light mode:** readable colours in more places, and the RIVEN Daylight colour scheme is included.
- **Game boost** no longer risks asking for a password.
- **Accessibility:** screen readers can name the icon buttons, and more controls work from the keyboard.
- **Firefox is the browser; LibreWolf and Tor are gone (D-040):** Debian's Firefox ESR, shown as "Firefox", is the default browser everywhere (dock, links, KDE, `x-www-browser`), with RIVEN's policy (uBlock Origin always on, HTTPS-only, no telemetry or sponsored content, DuckDuckGo search, DRM for streaming); web apps run in per-app Firefox profiles. Tor Browser and the Privacy Center's Tor rows are removed. On an installed PC, Quick Update installs Firefox offline and removes LibreWolf and Tor (listed first), and the next sign-in moves the dock pin, the default-browser choice and LibreWolf's bookmarks, saved passwords and certificates to Firefox (`~/.librewolf` is left as it was).

## 1.0.0-public-beta1+repair12 (built 2026-12-18)

Repair 12 updates LibreWolf to 162.0.1 and includes newer Wi-Fi and media packages. The image contains 1,985 packages on Debian 13 with kernel 6.18.59-riven1. The ISO passed its SHA-256 check. VM boot, installation and physical hardware results are unconfirmed for Repair 12.

[Downloads and verification](RELEASE.md) · 3,819,173,888 bytes · SHA-256 `6d4c169271a357f548b055a473e1cd8782c012856286afe702badc1a1926e7a8`

## Development notes after Repair 9

These changes were made after the Repair 9 build started and are outside its source snapshot.

- **Problem reports on read-only sticks:** when the stick was written in DD mode, `riven-save-report` now keeps the report in `~/riven-reports` and says so, instead of discarding it (BUG-003).
- **Installer:** the title says "RIVEN Linux 1.0 Public Beta 1"; Support, Known issues and Release notes buttons point to the real pages; the slideshow walks you through RIVEN while files copy (Windows-key search, personalising and modes, the Store, updates and restore points, first start, how to send beta feedback) (design ledger D5, D7).
- **Welcome:** a "Getting around" card on step 1 with the key shortcuts (Win, Win+V, Win+., Win+Z, Win+A, Win+Shift+S), and a "Help and beta feedback" card on the last step (report a problem, make a diagnostic report, known issues, Discord); links open only when clicked (design ledger D9, D10).
- **Keyboard shortcuts page:** Control Center → Get started → Keyboard shortcuts lists 33 shortcuts in 6 groups as key caps, linked from Welcome. A test keeps it in sync with the real key bindings (D13).
- **Smaller details:** a new loading indicator (also on Control Center's "Opening…", D14), and Update Center no longer spins a check mark while it checks (D8); shortcuts are written "Win+…" everywhere (D11); Welcome's logo animation stops when it is off screen (D12).
- **System links:** `/etc/os-release` has real home, support, bug-report and privacy URLs (D6).
- **Desktop details:** the dock's offline icon no longer looks like a close button; the unread badge sits beside the clock; calendar weekday letters show on C/POSIX locales; the Modes menu shows icons and the full Privacy description (D1–D4).
- **Lighter background work (unmeasured until the next build):** system stats only poll while something shows them; Bluetooth state from BlueZ signals instead of polling; the miner watch no longer writes to disk every 2 minutes; Control Center isn't preloaded on PCs with less than ~5.5 GB RAM; hidden shell panels are built after the first frame; KDE Connect starts only once a phone is paired; printing starts on demand; sensor and audio filter services off by default (performance notes P6–P12; baseline in `docs/maintenance/perf-2026-12-14-baseline.md`).

## 1.0.0-public-beta1+repair9 (2026-12-14)

Repair 9 restores the packages missing from Repair 8 (BUG-001), including zip and the network utilities. Both BIOS and UEFI passed the desktop, feature, lock and report checks in QEMU. Installation and physical hardware remain untested on this build. The updater is now packaged as an executable.

[Repair 9 release](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-public-beta1-repair9) · 3,809,591,296 bytes · SHA-256 `ace75fea4f64b3c29076630c1a7b05c6ae4d7bc62110f5f55b3851f3011e9329`

## 1.0.0-public-beta1+repair8 (2026-12-13): the published Public Beta 1 image

The first publicly downloadable RIVEN image is a [GitHub pre-release](https://github.com/lenzebest-max/riven-linux/releases/tag/v1.0.0-public-beta1-repair8).

- **Image:** `riven-1.0.0-public-beta1+repair8-x86_64.iso`, 3,566,229,504 bytes, SHA-256 `6acc1d1bae13f50c49b7385830b2e6f0e284fb1159fcbb32d414497553c71209`, split into two 1,783,114,752-byte parts for hosting (RELEASE.md). 1,891 packages, kernel 6.18.59-riven1, RIVEN packages `1.0.0~public~beta1+repair8`.
- **Contents:** everything from Repair 6 (below), so the installed-system fixes now also ship on the live image:
  - VLC as the default player;
  - Flameshot 13.3 from trixie-backports as the Snipping Tool;
  - the Bibata cursor theme;
  - `preload`;
  - the Move disk-space guard;
  - the Wi-Fi error handling.
- **Automated test (UEFI VM):** desktop reached, lock screen OK, problem report OK, Security scan and quarantine OK, uBlock OK, RIVEN Move self-test OK, Cyber Lab LAB-OK. **The feature check failed:** the preinstalled security tools and `zip`, `ethtool` and `wireless-tools` are missing from this image (BUG-001, `docs/release/BUGS.md`), while `packages/riven-desktop.list` still includes them. The next image restores them.
- Repair 7 (same day) was an unpublished candidate of the same build. Repair 8 compact (zstd, 2.7 GB) was built for size tests and not published.

## 1.0.0-public-beta1+repair6 (2026-12-12): installed system repairs

Packages `1.0.0~public~beta1+repair6`, delivered through the offline repair kit.

- **Disk full = the real Wi-Fi blocker:** RIVEN Move copied ~25 GB of Windows folders into a 29.5 GB install, so NetworkManager could not save the Wi-Fi profile. Move now checks space first (reserve max(5 GB, 10 %)), stops mid-copy before the reserve, links big files and Windows folders through a read-only `/mnt/windows` instead of copying, network auto-move is off by default (D-039). New low-disk warning (`riven-space-watch`, every 10 min). Installer advises 40 GB or more.
- **Wi-Fi:** `riven-wifi` keeps a temporary secret agent so NetworkManager retries a failed handshake instead of calling it a wrong password; tries every adapter that hears the network (strongest first); says "wrong password" only after repeated refusals on a usable signal, otherwise names the adapter and its signal (e.g. an on-board card at 11 %); says plainly when the disk is too full to save the network; ties saved networks to the adapter that worked when the PC has several; `riven-wifi forget`. Quick Settings and Control Center show Connected/Saved with signal, Disconnect and Forget, and a Saved networks list.
- **Speed:** boot no longer waits for the network through ClamAV's updater; Baloo indexing off (it never worked without Plasma); `riven-security-watch` heals a corrupt state file instead of crashing every 2 minutes; Update Center doesn't start fwupd without firmware data and skips online checks when offline.
- **Screenshots and screen sharing:** xdg-desktop-portal-kde only offers its Screenshot/ScreenCast/GlobalShortcuts portals when `XDG_CURRENT_DESKTOP` is exactly `KDE` (RIVEN's is `RIVEN:KDE`) and its dialogs need Plasma's SystemDialog QML type; a drop-in gives that one service `KDE` plus RIVEN's stand-in SystemDialog (`/usr/share/riven/qml`). Flameshot is 13.3 from Debian trixie-backports (12.1 hung under XWayland and drew at the wrong scale on Wayland).
- **Apps:** VLC media player preinstalled and default for video/audio (own name and cone icon, no first-run privacy prompt, MPRIS media keys); Flameshot as the Snipping Tool through `riven-snip` (Print / Win+Shift+S = area with drawing tools, Shift+Print / Win+Print = full screen, saved to Pictures/Screenshots and copied); Picsart as a web app (`riven-webapp picsart`: official web editor in its own LibreWolf profile and window, sign-in kept, "needs internet" page offline). Haruna keeps its own name.

## 1.0.0-public-beta1 "Leviathan" (2026-12-08)

Version is now `1.0.0-public-beta1` (sorts after the old `dev1` packages kept in the repository pool).

- **Made for you:** Welcome asks "What do you use your PC for?" (Everyday & work, Gaming, Coding, Privacy, Security & hacking, Creating, School; pick any). The first pick sets the dock, Privacy pre-selects Strict, the apps step shows a pre-ticked bundle per pick (Debian/Flathub source and "sends data to its maker" shown), and Done offers a next step per pick. New Privacy and School dock layouts; picks saved as `personas`.
- **Gaming built in:** NVIDIA's 32-bit libraries (`nvidia-driver-libs:i386`, same 620.70.10, checked at build) so Steam/Proton work on GeForce; "Ready to play" card (driver incl. 32-bit, Vulkan, controller, GameMode, Steam, Proton for all games, ntsync) with Fix buttons; one-button "Proton for all games" (Steam closed, backup kept); Heroic, Prism Launcher, RetroArch, Bottles from Flathub without a password; automatic game mode for games started from the Gaming Center; `gamemoderun` hint for Steam; MangoHud switch; `/dev/ntsync` for every user; 32-bit MangoHud/GameMode.
- **Tor Browser preinstalled** (`torbrowser-launcher`, official and unmodified, name kept); found by searching "tor" or "onion".
- **Windows programs:** Wine 10 (64 + 32-bit), winetricks and fonts preinstalled (~1.5 GB); one shared Windows folder, no file-type takeover; programs installed by Windows installers now show in the app list (sub-folders of the applications folders are read, XDG ids). Store: 289 Windows → RIVEN app matches and 220 "Only on Windows" cards, each with a route (Linux app, web version, maker's Linux download, Windows in a window, or the anti-cheat reason for 17 multiplayer games). Printer/scanner drivers (sane-airscan, Epson, Brother, HP).
- **Looks:** new switch (knob + tick), one check box/radio look (`ui/CheckMark.qml`), slim slider handle, dark scroll bars, picked colours/wallpapers badged; glyphs the fonts lack replaced; text that overflowed now wraps or elides (Network, Appearance, Task Manager, Power, Store, Dock mode menu, Clock). Installer: real round radios and ticked check boxes (SVG marks), wrapped hints, softer partition-name strip; "Windows too full" dialog opens RIVEN's Disk Management with steps (Windows' own shrink is often blocked by unmovable files: on the owner's PC only ~4 GB). KDE apps: Midnight/Violet colour scheme in `/etc/xdg/kdeglobals` and the shell's per-user `applyKdeGlobals` (it rewrote the old near-black palette at every sign-in); GTK check boxes solid accent with a white mark.
- **Beta launch kit** in `beta/`: landing page, parents' explainer (HTML + PDF), tester guide, known issues, release notes, feedback form, announcements, launch checklist.

## 1.0.0-dev6 (in progress, 2026-12-08): fixes from the owner's stick test

- **Wi-Fi country rules fixed:** the kernel rejected Debian's Wi-Fi rules file ("regulatory.db is malformed or signature is missing/invalid": it is signed with Debian's key, RIVEN's kernel trusts the upstream keys) and fell back to the restrictive world rules. The image now selects the upstream-signed copy (stage 55 checks it).
- **Joining Wi-Fi says why it failed:** new `riven-wifi` helper (NetworkManager over D-Bus; the password still only travels over stdin). It picks the adapter that hears the network best, stops at once with "wrong password" instead of hanging, retries once with the adapter's real address when joining fails before the password check, removes profiles of failed attempts and only replaces a saved password once the new one worked. Quick Settings and Control Center show "Connecting to …", a Show/Hide button on the password, and never an empty reason (the old `nmcli --ask` could exit with no message when NetworkManager asked for the password a second time).
- **Realtek Wi-Fi:** rtw88/rtw89 cards search for networks under their own address (`zz-riven-privacy.conf`), a known cause of these cards not joining.
- **Installer: Windows drive too full.** The failed installs were not Wi-Fi: Windows used 1.80 TB of 2 TB, so the "Next to Windows" split (Windows keeps 10 % more than its files + 27 GiB for RIVEN) could not work, yet Calamares drew one anyway (and its slider stuttered) and failed at "resize partition". `riven-install` now checks first and explains how to make room in Windows (Disk Management → Shrink C:), or, when free space already exists, says to pick "Replace one part of the disk" → Free Space.
- **Reports:** `riven-save-report` quick facts add the Wi-Fi join log and the active country rules.
- **Terminal:** the Leviathan draws itself in (under a second) before the welcome splash (`no-intro` turns it off); `riven-ascii leviathan` (glint, breathing, rising bubbles) is the first animation; the Neon Terminal uses three columns on ultrawide screens (21:9) instead of two stretched halves, with the Leviathan in its own pane.

## 1.0.0-dev5 (in progress, 2026-12-08)

- **Cyber Lab engine (`riven-lab`):** 11 guided practice missions that run only on this computer: port scan and talking to a service, a page "hidden" by robots.txt, auditing a weak password with a wordlist, finding a password in an unencrypted packet capture, recovering a deleted photo, photo metadata, finding a planted autostart entry, reading a sign-in log, opening a vault by reading its code, checking a download's checksum. Practice services listen on 127.0.0.1 only (ports 47100–47199) and stop by themselves after 2 hours; answers are checked against SHA-256 sums; a legal-use notice must be accepted first; `riven-lab selftest` solves every mission (LAB-OK).
- **Cyber Lab app:** RIVEN's own app for learning security hands-on (app menu and search "Cyber Lab", a button on Control Center → Security toolkit, pinned by the Cybersecurity mode). Home with your progress and the categories; missions with a briefing, numbered steps with one-click-copy commands, hints shown one at a time, Start/Stop target (shows host:port), "Open terminal here" and a flag check with a little celebration; the toolkit in Kali-style categories with Install/Open (same administrator prompt and allowlist as the Control Center); 12 cheat sheets. The legal notice comes first and missions can't start until it's accepted.
- **Security toolkit in Kali-style categories:** every group now has a category (Information gathering, Vulnerability analysis, Web, Passwords, Wireless, Sniffing & spoofing, Exploitation, Reverse engineering, Forensics, System audit, Reporting); 9 → 22 groups and 58 → 168 tools, every new one checked against Debian 13 (trixie). Only what you can install grew; the preinstalled tools are unchanged.
- **Classic games, preinstalled:** KDE's games as RIVEN apps with RIVEN icons (Debian 13 packages): Solitaire (KPatience), Minesweeper (KMines), Mahjong (KMahjongg), Sudoku (KSudoku), Reversi (KReversi), Breakout (KBreakOut), Blocks (KBlocks), Snake (KSnakeDuel), Chess (Knights, with GNU Chess as the computer opponent), Four in a Row (KFourInLine). A "Classic games" row in the Gaming Center; the session now has `/usr/games` on its path.
- **Leviathan buddy and Konami splash:** an opt-in add-on (off by default; Appearance → Fun touches or the Add-on Center): every 7–13 minutes the Leviathan, uncoiled, swims along above the dock with a few bubbles; click it for a ripple and a bubble burst and it dives away. Never over full-screen apps, in game mode, on a locked screen or with motion off. ↑↑↓↓←→←→BA in the launcher now makes it burst up through the middle of the screen (the raven stays under "Try one"). Untested on real hardware.
- **GTK apps follow your accent colour:** changing the accent in Control Center now also rewrites the accent block of `~/.config/gtk-3.0/gtk.css` and `gtk-4.0/gtk.css` (selection, focus, links, libadwaita accent), RIVEN violet when unset; apps pick it up when they next start, and a gtk.css without RIVEN's markers is left alone.
- **LibreWolf without the 60 fps cap:** fingerprinting protection instead of resistFingerprinting (D-038), as a changeable default in `~/.librewolf/librewolf.overrides.cfg` (new accounts); smooth on 75–240 Hz screens, trackers still see a masked browser.
- **Old logo generators can't overwrite the Leviathan:** `riven-concepts/brand/tools/build-brand.mjs` (round-1 "Fault") now writes only into `brand/legacy-fault/`; the real generator is `brand/tools/leviathan/`.
- **OS preview updated:** the clickable HTML preview shows the Leviathan (boot, dock, start button, login) and the RIVEN app names and icons (File Explorer, Notepad, Photos, Paint…), plus Cyber Lab, Solitaire, Minesweeper, Mahjong and Sudoku in the start menu and search.

## 1.0.0-dev4 "Leviathan" (in progress, 2026-12-08)

The owner: RIVEN is for other people and must feel premium, "like years of work went into it"; a fierce, classic Linux logo like Kali's.

- **New logo, the Leviathan:** a horned sea serpent coiled into an S, in Royal Violet (owner's pick from 9 round-3 marks). Boot splash, login, lock screen, dock, start menu, app icon, installer and the terminal banner (ASCII serpent).
- **Apps as RIVEN apps:** proven Linux apps shown with familiar names and RIVEN icons everywhere (launcher, search, dock, notifications): Notepad, File Explorer, Photos, Paint, Calculator, Snipping Tool (Win+Shift+S), Media Player, PDF Reader, Archive, Code Editor, Camera, Phone Link, Remote Desktop, Disk Management, Disk Usage, Character Map. The real app keeps its name and licence in Help → About.
- **RIVEN icon set:** 16 matching icons (square dark tile, app-colour glyph), sharp at 16 px.
- **Better defaults:** File Explorer opens on Quick access with tabs, the Information pane and previews; Notepad wraps lines; seeds apply once per account and never overwrite your own settings. GTK and Flatpak apps follow the dark RIVEN look (Breeze GTK).
- **Store, Windows apps:** 199 apps people use on Windows that also run on Linux (Discord, Spotify, Steam, OBS, VS Code…), "Also on Windows" badges, "This app sends data to its maker." on 35 of them, and 53 Windows-only apps with what to use instead.
- **From the owner's second stick test:** the installer checks Windows Fast Startup first and explains how to turn it off; Realtek Wi-Fi power saving off; TP-Link RTL8821AU USB Wi-Fi driver; the live USB saves a problem report onto the stick (D-037).

## 1.0.0-dev3 "Smooth" (in progress, 2026-12-07)

The owner booted the USB stick on their own PC (RTX 5060 Ti, LG 3440×1440 ultrawide): "it doesn't fill my monitor", "laggy", "cursors suck", "no dual setup screen", "installed apps don't work", "why is Firefox there, it should be LibreWolf", "widgets off by default, each one editable", "weather app should show on the desktop", "no rounded corners unless activated", "a real store, a skin of the Microsoft Store".

- **NVIDIA driver (the lag, the blur, the wrong size):** Debian's free driver cannot run RTX 40/50 cards, so the screen fell back to the firmware's basic mode at a low resolution and the processor drew every pixel. The image now carries NVIDIA's open kernel module and driver 620.70.10 from NVIDIA's signed Debian 13 repository, compiled for RIVEN's kernel at build time (DKMS; the build fails if any module is missing) and again by apt on kernel updates; `nvidia-drm modeset=1 fbdev=1`, video memory kept across sleep. Unused on PCs without an NVIDIA card.
- **No graphics driver → effects off automatically:** RIVEN Shell checks its renderer; on software rendering (llvmpipe, VMs) it switches to performance mode by itself (no blur, wallpaper motion, particles).
- **Sharper text:** every RIVEN app draws text with the system font rasteriser (`NativeTextRendering`) instead of Qt Quick's distance-field text.
- **Snappier:** shell animations ~35 % shorter, KWin animations at 0.6×, sign-in intro 3.1 s → 1.3 s; the Control Center is preloaded at sign-in and opens instantly over D-Bus (closing hides it).
- **LibreWolf replaces Firefox:** from LibreWolf's signed repository; LibreWolf's own policy is diverted and merged with RIVEN's (`riven-browser-policy`, re-run by apt after every install): uBlock Origin force-installed with RIVEN's filter lists, HTTPS-only, no telemetry. Default browser (mimeapps, kdeglobals), dock pins, RIVEN Move (profiles and passwords now go into LibreWolf), browser add-ons (LibreWolf and Firefox profiles).
- **Square by default:** one "Rounded corners" switch (Appearance, Store → Add-ons) rounds the dock, menus, cards and widgets; off by default. Browser tabs square by default. (Window title bars keep Breeze's fixed 3 px top corners.)
- **Widgets off by default and edited one by one:** each widget is its own tile: drag it anywhere by its grip, change it (clock style, 24 h, seconds; weather options) or remove it from the bar that appears when you point at it, or right-click it. "Widgets…" on the desktop menu adds any of 18 (new: Weather). Positions saved per widget.
- **Real weather on the desktop:** the sky at the first place in the Weather app shows on the desktop (rain, storm with lightning, snow, fog, stars on a clear night), refreshed every 30 minutes from Open-Meteo (only that place is sent) and within a minute of adding, removing or reordering places. Switch: widget settings → "Weather on the desktop".
- **Weather app replaced by KDE Weather:** the owner: "weather app place searching doesn't work … looks absolutely terrible … just take an open-source working one with place autofill". RIVEN's own riven-weather is gone; `kweather` (KDE Weather 25.04, place search with suggestions, several places) ships instead and every Weather launcher opens it. The desktop weather, the weather widget and rain on the dock read KDE Weather's first place from `~/.config/kweather/kweatherrc` (`Settings.weatherPlace()`, tested in rivencore_test against a config written by kweather's own code); a place picked in the old app (`~/.config/RIVEN/riven-weather.conf`) is still used until a place is added in KDE Weather.
- **Store (Microsoft Store layout):** its own window: rail (Home, Apps, Gaming, Add-ons, Library), search across the top, featured banner, rows of Top free apps / Trending / Top free games from Flathub's public lists, app pages with screenshots, description, install counts and licence, one Get / Open button, Library with Open / Remove and Get updates. No invented ratings. Pinned in the dock; `riven-control --page store`.
- **Installed apps did not show up:** the session never put Flatpak's folders on the data path (no icons), and the app list did not watch Flatpak's folder until it existed, so the first app from the Store never appeared until signing in again. Both fixed.
- **Live USB opens the installer** by itself, with "Install alongside" (keeps Windows) preselected; erasing is never preselected and the summary still comes first.
- **Installer in plain words (D-036):** the owner: "why tf is there an install menu that no one understands 90% of". Pages are now Start → Disk → You → Check ("You" = time zone and keyboard, both filled in, then name and password; the sidebar shows them as one step), every text rewritten in plain English (RIVEN's own `calamares_en.qm`, source `installer/plain-english/calamares_en.ts`). Disk offers "Next to Windows (recommended)" with the size slider, or "Use the whole disk" (says in red that Windows and all files go); manual partitioning, swap, filesystem and LVM choices and the EFI/GPT chips are gone; "Replace one part of the disk" (Calamares cannot hide it) is marked for experts. You asks only name, sign-in name and password (at least 8 characters, no hidden strength rules); no computer name. Prime look: obsidian/graphite, violet buttons, lavender focus, square corners, shorter slideshow. Time zone and keyboard stay as short pages inside "You" (live system is UTC/US, no GeoIP, no other place to set them), and the keyboard picked now also applies to the live session while installing and to the installed session and lock screen (before, only the login screen used it, so a non-US password could fail).
- **Settings saved as "null" (found testing dev3 in the VM):** a JavaScript object handed from QML to Settings.set (desktop weather, widget positions) reached the settings store as a QJSValue that JSON cannot hold, so it was written as null and lost for other apps and after a restart. Settings now turn such values into plain data; regression test in rivencore_test (fails on the old code).
- **Settings changes no longer reload KWin** unless they touch what KWin, KDE or GTK apps read (accent, blur, animations, effects, night light): dragging a widget or a weather update used to reload KWin each time.
- **One cursor everywhere:** Breeze cursor for KDE, GTK (settings portal) and X11 apps.
- **Second stick test round ("text overlapping everywhere", "store window doesn't work", TikTok riced-distro look):**
  - Store window: "Get" clicks queue while another install runs (they were silently dropped), 15 s timeout on Flathub, status banner with "No internet" + Wi-Fi + Try again, search also lists local apps.
  - Shell text fits at 1280×800 to 3440×1440; widget columns wrap; Win-key search bar can be dragged anywhere (double-click re-centres) and glows. Panels are 90 % solid by default (were 72 %) so text behind the launcher never shows through.
  - Control Center: add-ons use plain on/off switches; "pick one" groups are option buttons (big groups: a "Use" button per row); no "(s)" plurals; HDR switch now appears on HDR screens (read kscreen-doctor's real `hdr` key).
  - RIVEN terminal: Konsole "RIVEN" profile and colours, fast prompt, fastfetch splash once per sign-in, btop/cava themes, `riven-ascii` (fan, windmill, rain), "Neon Terminal" (`riven-rice`: tiled fastfetch + btop + cava + animation in tmux).
  - Snow settles on window tops, widgets and the dock (KWin script `riven-snowcap` → shell over D-Bus), softer flakes, 3–4× fewer of them, hidden over full-screen apps.
  - Faster: apps start directly (no wrapper wait) and the dock key hops at once; icons cached; app list rebuilt only when apps change; launcher clutter hidden (Install System, KDE System Settings, ImageMagick, xterm…); no bouncing busy cursor; file indexer names-only.
  - Boot: shell first, sign-in extras after the first frame; KDE Connect and the Control Center preload later; catch-up timers spread out. Background jobs (scans, updates, indexing) in a low-priority slice; zram, sysctl and disk-scheduler tuning. Kernel fragment (madvise huge pages, zstd modules) applies at the next kernel build.
  - Countdown widget shows the start of long names; System Doctor no longer crashes when the home folder is missing.
- **"Make it actually super fast and smooth and look way better" (look + smoothness round):**
  - Smooth motion: Qt only syncs animations to the display when an app has one window; the shell always has several, so it fell back to an 11 ms timer that drifts against 84 Hz (skipped/doubled frames). New frame-locked animation clock (`src/animationdriver.*`; `RIVEN_QT_ANIMATION_DRIVER=1` turns it off).
  - Nothing blocks the shell any more: settings reads cached (a change cost ~7 ms, now ~0.5 ms), file sync off the GUI thread, audio/power/media/D-Bus/process calls asynchronous, Quick Settings refreshes after its open animation; first frame after start 182 → 105 ms. Plain panels are single rectangles; the dock surface is ~40 px tall instead of 300 px.
  - Dock, start menu and search bar, Quick Settings, notifications, menus, clipboard/emoji, widgets, lock and login, Control Center and Store restyled after the e-prime prototype; open/close 100–150 ms with fades and slides instead of resizing; the dock no longer rebuilds every button when a window opens.
  - Text on violet buttons is white again (`Theme.onAccent` was read by QML as a signal handler and stayed black; now `Theme.accentInk`).
- **Windows features that were missing:** printing (CUPS, driverless IPP printers, Gutenprint) and scanning (Skanpage), PDF reader (Okular, default for PDFs), Paint (KolourPaint), Camera (Kamoso), Character Map, colour picker, Phone Link (KDE Connect; firewall opens its ports to private-network addresses only), Remote Desktop (KRDC, KRFB), Disk Management (Partition Manager), disk usage (Filelight). Emoji panel on Win+. / Win+; (1,870 emoji from gemoji, MIT; one panel with clipboard history like Windows).

## 1.0.0-dev2 "Prime look" (in progress, 2026-12-06)

The real desktop now looks like the Prime prototype the owner picked (riven-concepts/concepts/e-prime). The owner's verdict on dev1 in VirtualBox: "the bottom looks like macOS", "the lock screen doesn't look like the HTML".

- **Dock → two Prime islands:** [R · mode pill · apps] with a cut top-right corner, and [now playing · workspaces · tray · clock]. RIVEN's own line icons (the prototype's 111-icon set, generated into the shell: `tools/gen-lineicons.mjs`, `image://icon/line/<name>/<colour>`), small running dots, dark tooltips; colour app icons only for apps RIVEN has no line icon for. The mode pill switches environments; the default environment is now called "Daily".
- **Lock screen and login (SDDM):** the Prime login: blurred, dimmed wallpaper; time top-left; one glass card with the avatar, name and password field with a violet arrow key; RIVEN bottom-left; session and power bottom-right on the login screen.
- **Lock screen unlock fix:** a password sent while PAM was not asking was lost and the screen waited on "Checking…" forever (seen in VirtualBox). It now asks PAM first, answers when PAM prompts, retries, and says so if PAM still does not answer.
- **Desktop widgets:** Prime clock, CPU/GPU/Memory card with live graphs, new Mode card (quick switches) and Status card (protection, telemetry, updates from RIVEN's own state files).
- **Launcher:** Prime three-column layout: categories (All apps, RIVEN Centers, Everyday, System) · app grid of dark cut-corner keys · recent files, quick actions and power. All search features kept (= maths, > command, !bangs, :snippets, unit conversion, files, settings).
- **Quick Settings:** Prime 3-wide tiles with line icons.
- **Launcher search crash fixed:** typing in the launcher could crash the shell (app search compared words using begin/end iterators of two different temporary lists). Regression test in `rivencore_test` (fails under AddressSanitizer on the old code).
- **Boot hang in VirtualBox fixed (kernel):** under Hyper-V/WSL, about 1 boot in 3 hung after "Loading initial ramdisk". Cause found with VirtualBox's per-CPU stacks: CPU1 spinning in the boot-time RAID6 speed benchmark (`raid6_avx24_gen_syndrome`) waiting for a timer tick that never came, because CPU0 was asleep and missed its timer wake-up. The kernel no longer runs that benchmark (`# CONFIG_RAID6_PQ_BENCHMARK is not set`); 7 of 8 test boots clean afterwards (one rarer later stall, same VirtualBox-on-Hyper-V cause). Boot options tried first (`lapic=notscdeadline`, `nohz=off highres=off`) did not help and were dropped.
- **"Constant beeping" in VirtualBox:** VirtualBox's default HDA sound card plays every sound as 50 ms pieces every ~0.75 s on a Hyper-V PC; the RIVEN VM now uses the AC97 card, which plays cleanly.
- The installed kernel line no longer says "splash splash".
- **Colour app icons everywhere** (owner's choice): dock, launcher grid, search results and App Store show each app's real icon.
- **Windows key:** first press opens only the search bar (results drop in as you type); press again for the full start menu; again to close. The R button does the same.
- **Alt on its own:** picks up the window under the mouse (RIVEN Shell global shortcut on Alt alone + KWin script `riven-altmove`); it follows the mouse until you click.
- **Windows shortcuts:** Win+D/M desktop, Win+Tab overview, Win+Up/Down maximise/minimise, Win+Left/Right snap, Win+Ctrl+Left/Right switch desktops, Win+Ctrl+D/F4 new/close desktop, Win+Shift+Left/Right other screen, Win+1…9 dock apps, Win+R run, Win+X start menu, Win+Shift+S screenshot area, Ctrl+Shift+Esc Task Manager, Alt+F4, Alt+Tab (`/usr/share/riven/shortcuts/kwin-windows.ini`, written into each account once by riven-session, since KDE ignores /etc/xdg shortcut defaults; plus RIVEN Shell). Snap thirds left Win+Ctrl+Left/Right.
- **Modes no longer change the look:** a mode only sets the dock's pinned apps; wallpaper, widgets, colours and effects stay.
- **App Store:** Popular apps grid (24 apps, one-click Get), search results with icons, and a Desktop add-ons tab.
- **Add-on Center: 2,060 add-ons** (+1,007): Taskbar looks (liquid glass, clear, solid; pill/round/square corners; sizes; auto-hide), Firefox looks via userChrome.css (rounded/pill/square tabs, round address bar, violet active tab, close-on-hover, compact tabs and more; new engine type `firefoxCss`), 500 terminal themes (iTerm2-Color-Schemes, MIT), 161 more search shortcuts, 320 emoji shortcuts (gemoji, MIT).
- **Faster start:** installed systems use a startup image with only their own drivers (85 MB → 18 MB; kernel stage 3.5 s → 2.0 s in the VM), nothing waits for the network at boot, boot menu 3 s instead of 5.
- **USB stick for dual boot:** the stick is a plain FAT32 copy (still readable in Windows) with its own UEFI loader, `START HERE - RIVEN.txt` and `Get ready for RIVEN (Windows).cmd` (space and BitLocker check, turns off Fast Startup, helps export Chrome/Edge passwords for RIVEN Move). Built by `.superpowers/tools/make-usb.sh`, boot-tested with `usb-boot-test.sh`.

## 1.0.0-dev1 "Prime" (development build, 2026-12-06; VM-tested)

ORBIT Linux becomes **RIVEN Linux** (owner decision 2026-12-05, design direction "Prime", DECISIONS.md D-034).

- **Identity:** every name, package (`riven-*`), service, D-Bus/polkit id, kernel (`6.18.59-riven1`) and path renamed; os-release `ID=riven`; new signing key; Fault mark in GRUB, Plymouth, login, lock screen, installer and icons; Midnight/Violet colours (Royal Violet fills, Lavender text); six RIVEN wallpapers, Riven Flow by default.
- **Security Center:** malware scanner (ClamAV + RIVEN YARA rules for crypto-miners, browser miners, reverse and web shells, test file), running crypto-miner detection (known miners, pool connections, deleted or temporary executables), suspicious autostart checks, rkhunter/chkrootkit; quarantine, restore, delete, end process; crypto-miner watch every 2 minutes and a weekly quick scan.
- **Security toolkit:** Nmap, John the Ripper, Hashcat, Hydra, Aircrack-ng, sqlmap, Nikto, Wireshark/tshark, Gobuster, ffuf and more preinstalled; more tools in 9 groups installable from Debian with one click (allowlisted).
- **Privacy Center:** firewall with validated port exceptions, encrypted DNS (Quad9, Mullvad, AdGuard, Cloudflare; ad-blocking variants block ads in every app), official Tor Browser + Tor service, OpenSnitch app firewall, clear recent-file traces.
- **Browser:** Firefox ESR with uBlock Origin locked on (ads incl. YouTube/Twitch, trackers, malware domains, annoyances).
- **Gaming Center:** Steam/Heroic/Lutris library with launch, RIVEN game mode (GameMode + performance profile), GE-Proton install (SHA-512 verified), Steam (after licence), Lutris, Wine, Gamescope, CoreCtrl, vkBasalt installs; GameMode, MangoHud, controller rules and 32-bit Mesa/Vulkan in the image.
- **Weather app:** live sky (sun, clouds, rain, snow, fog, thunder); rain splashes on the forecast cards, snow settles on them; Open-Meteo, only the chosen place is sent.
- **Desktop touches:** lock-screen clock styles (classic, inverted, stacked, words, one), now-playing pill with mini player in the dock, wallpaper unfolds from a blur at login, launcher grows out of a search bar.
- **RIVEN Move:** one-click move from Windows, macOS or another Linux, over the home network (one pasted command on the old computer, pairing code, no install there), from a Windows/Linux partition on the same computer, or from a drive or backup folder. Moves files (never overwriting: clashes kept as "name (from Windows)"), complete Firefox profiles (passwords, bookmarks, history, tabs, add-ons, signed-in sites), Chrome/Edge/Brave bookmarks and exported passwords into Firefox (encrypted with Firefox's own NSS; the export file is wiped), Thunderbird, Windows Wi-Fi networks, SSH keys, Git settings, fonts, wallpaper and VS Code settings, and installs the Linux version or a replacement of ~70 apps and password managers (Debian or Flathub).
- **Moving got easier:** the old computer only needs a web browser (address + code → one download → double-click); moving starts automatically when it connects; a banner when Windows/Linux is on the same disk; confetti when done.
- **New apps and Centers:** Welcome (first login), Clock (world clocks, alarms that ring when closed, timer, stopwatch), Update Center (snapshot first), App Store (Debian + Flathub), Driver Manager (NVIDIA, Wi-Fi, firmware, microcode), System Doctor (health check with fixes), encrypted Vault, clipboard history (Super+V), panic button (Super+Shift+Esc twice), Windows programs open with Wine, battery saver.
- **Fun touches:** weather on the dock, charging splash, raven flight (Konami code), confetti, fireflies at night, live date on the Clock icon, moon phase, game-mode edge pulse, security radar, wallpaper parallax.
- **Add-on Center:** 1,050 small add-ons with real effects (see docs/RIVEN_FEATURES.md §D), snap layouts (Super+Z), real audio bars in the now-playing pill, Music app, NetScope, VPN import, backup to a drive, world map in Clock, launcher search shortcuts (!yt …), unit converter and text shortcuts.
- **Logo round 2:** 20 new marks in `riven-concepts/brand/logos-v2/` (ravens, creature swoop, R monograms) for the owner to choose from.
- **Memory:** zram compressed swap at half of RAM (zstd) with tuned sysctls; desktop idles at about 1.0 GB in the VM test.

**Found by the VM tests and fixed:** zram settings conflicted with the zram-generator package (now a drop-in); the Weather app failed to start (missing settings and icon registration); the accent and wallpaper defaults were still ORBIT's.


## 0.3.0-rc1 "Zenith" (release candidate, built 2026-11-08; VM-tested, real hardware pending)

Milestone 0.3: updatable and proven on real hardware. Status of each item: CHECKLIST.md;
test results: BUILD_STATUS.md.

**Found by the 0.3 tests and fixed before the release candidate**
- The lock screen still could not be unlocked ("The screen locker is broken"): KWin's
  locker (kscreenlocker 6.3) loads the lock screen from a Plasma shell package. ORBIT now
  ships one, and every image build checks that the locker can load it.
- Installing `orbit-base` stopped at a configuration-file question (/etc/issue); the ORBIT
  console banner now lives in /etc/issue.d and os-release is taken over safely.
- `orbit-report` crashed when started by the system instead of a user.
- The installer still called itself "ORBIT 0.2".
- Test-only: a test helper wrote the test password into the system log; the install test
  pressed Install too early on slow VMs; the update-test kernel briefly entered the release
  repository (removed; never installed anywhere).

**Updates**
- Everything ORBIT installs is now a Debian package from ORBIT's own signed repository: the
  kernel (with headers), shell, Control Center, session, themes, recovery tools, report tool,
  installer, live-session and test hooks (D-029). The image is built by installing them with
  apt, exactly as updates will arrive.
- Kernels carry an ABI number (6.18.59-orbit1); a new kernel installs next to the old one,
  which stays in the boot menu (D-030).
- The repository source ships disabled until ORBIT has public hosting.

**New**
- ORBIT lock screen. Without it, KWin's screen locker had no usable lock screen and a locked
  session (including the automatic lock after 5 idle minutes) could not be unlocked (D-031).
- `orbit-report`: a diagnostic report you start yourself; read-only, local, personal details
  removed and checked; saves to a USB stick if one is mounted (D-028).
- Firewall that blocks incoming connections (D-033).
- Monthly Btrfs scrub.
- Control Center opens as a single window (opening it again shows the requested page).
- Warning when the system disk is almost full.

**Privacy**
- Firefox ESR without telemetry, studies, Pocket, sponsored content, suggestions or link
  prefetching; HTTPS-only by default; strict tracking protection.
- Wi-Fi uses a stable made-up MAC address per network; IPv6 temporary addresses.
- No automatic firmware-metadata downloads; the installer no longer contacts any server.
- Notification text cannot load remote images; only local cover art is shown.
- System log kept at most 4 weeks / 500 MB. Privacy Charter connection table rewritten.

**Security**
- Kernel hardening settings (sysctl), shell's Wayland permissions reduced, Dev widget no
  longer runs git in repositories that could make it run programs, notification links
  limited to web and mail, installer password minimum 8 characters.
- Live session: administrator rules exist only in RAM; Windows (NTFS) drives mount
  read-only; live-only and test packages are removed by the installer (D-032).
- `pkexec` added: the Recovery Center's administrator actions could not run without it.

**Fixes**
- Display changes revert after 15 s unless kept; the only display cannot be switched off.
- Restart/shut down, stopping services and recovery switch-back/delete ask for confirmation;
  essential services cannot be stopped.
- Ethernet quick-settings tile no longer toggles a VPN; calculator accepts `=`.
- Faster, ranked file search; command output parsed the same in every language.
- Snapshot boot entries keep the system's kernel options; snapshot names are sanitised.
- Live GRUB menu: test entries moved to "More options".

## 0.2.0-dev "Apsis" (2026-11-01)

Calamares installer with ORBIT branding, Btrfs snapshots, rollback and snapshot boot; tested
by an automated UEFI install in QEMU.

## 0.1.0-dev "Perigee" (2026-10-29 – 2026-11-01)

Stage-0 smoke image; Debian 13 desktop track: ORBIT kernel, ORBIT Shell and Control Center on
KWin, SDDM/Plymouth/GRUB themes; QEMU and VirtualBox desktop tests.
