| C15 | **World map in Clock** with the moving day/night line and your cities (Natural Earth land, public domain) | built |
| C11 | **Audio bars** in the now-playing pill: real levels from cava, only while music plays | built |
| B17 | **Snap layouts** | Super+Z: six layouts (halves, thirds, two-thirds, quarters, quarter + three-quarters); click a zone; Super+Ctrl+arrows for thirds (KWin script riven-snap) | built |
| A5 | **Installed next to Windows:** the first-login Welcome finds Windows (or another Linux) on the disk and its first screen offers "Move everything" | built |
| C14 | **Shake a window** while dragging it: the others minimise; shake again to bring them back (KWin script) | built |
| C13 | **Typing ripple** on the lock screen password field | built |
| B18 | **Backup to a drive** | home folder to a USB/external drive as dated folders (unchanged files shared, last 10 kept), daily at 8 pm when plugged in | built |
| B16 | **Music** | ~/Music library grouped by album, covers, search, shuffle, synced lyrics from .lrc files that scroll and highlight, MPRIS (dock pill and media keys) | built |
| B15 | **VPN** | Network page: add a WireGuard (.conf) or OpenVPN (.ovpn) file from your provider, switch it on and off (NetworkManager) | built |
| B14 | **NetScope** | live list of which app talks to which server (and how: web, DNS, VPN…), plus the ports open on this computer; refreshes every 3 s; nothing looked up online | built |# RIVEN: next features and fun add-ons

Owner request 2026-12-06: "more features, a list of features, and a list of fun little add-ons like
the weather effects". **Built** = in the source tree on branch `riven-1.0`, compiled, its page or app
opened without errors and its tests passing; **next** = not built yet.

## A. Moving to RIVEN (as easy as possible)

| # | Feature | Status |
|---|---|---|
| A1 | **No terminal on the old computer:** it opens the address RIVEN shows (`http://192.168.x.x:47800/CODE`, or `riven.local:47800` + code) in any browser and clicks *Download for Windows / Mac / Linux*; Windows gets `RIVEN-Move.cmd`, Mac a zip with `RIVEN Move.command`, Linux a script | built |
| A2 | **Welcome at first login** offers Move and says when Windows or Linux is on this disk (also a banner on the Move page) | built |
| A3 | **"Move everything automatically"** (on by default): the move starts the moment the old computer connects | built |
| A4 | Confetti and a "Welcome home" summary when the move is done | built |
| A5 | Installer: "Keep my Windows files" step that runs Move right after installing | next |

## B. Features

| # | Feature | What it does | Status |
|---|---|---|---|
| B1 | **Welcome** | first login, once: look and accent, Move, privacy level (Strict = encrypted ad-blocking DNS), apps (KDE Connect, LocalSend, VLC, Discord…), shortcuts | built |
| B2 | **Clock** | world clocks on day/night cards, alarms as systemd user timers (ring even when Clock is closed), timer, stopwatch with laps | built |
| B3 | **Clipboard history** | Super+V: last 50 texts, search, pin, delete; memory only; password-manager copies skipped | built |
| B4 | **Update Center** | Debian + Flatpak + firmware; checking needs no password; snapshot before installing | built |
| B5 | **App Store** | search Debian and Flathub together, install/remove with one click, source shown on every app (now also the Store window, B20) | built |
| B6 | **Driver Manager** | NVIDIA, Broadcom/Intel/Realtek/Atheros Wi-Fi and network firmware, AMD graphics firmware, CPU microcode, isenkram suggestions | built |
| B7 | **System Doctor** | disk space, disk health (SMART via udisks), failed services, battery wear, updates, firewall, last scan, temperature, memory; score and Fix buttons | built |
| B8 | **Encrypted Vault** | `~/Vault` encrypted with its own password (gocryptfs), locks itself after 15 idle minutes; Privacy Center | built |
| B9 | **Panic button** | Super+Shift+Esc twice: network off, clipboard and history wiped, sound muted, screen locked | built |
| B10 | **Run Windows apps** | double-click `.exe`/`.msi`/`.bat`/`.lnk`; Wine 10 (64- and 32-bit) + winetricks preinstalled (dev6), one shared Windows folder, Windows programs no longer take over file types; Bottles in the Store for hard cases | built (dev6 untested) |
| B10a | **Tor Browser built in** | the official, unmodified Tor Browser through Debian's `torbrowser-launcher` (first start downloads and signature-checks it); in the app list and search ("onion", "tor"); the Tor service for other apps stays an extra in the Privacy Center | built (dev6 untested) |
| B10b | **Store: everything Windows does** | 289 Windows apps with a Linux version, 220 "Only on Windows" cards with the best route: a Linux app, the web version (opens in the browser), the maker's Linux download, Windows in a window (GNOME Boxes), or an honest "its anti-cheat blocks Linux" for 17 multiplayer games | built (dev6 untested) |
| B11 | **Screenshots and recording** | Snipping Tool = Flameshot (riven-snip): Print / Win+Shift+S an area with drawing tools, Shift+Print / Win+Print the whole screen; saved to Pictures/Screenshots and copied. Spectacle records (Win+Shift+R) | built (2026-12-12, not yet tried on hardware) |
| B11a | **Built-in media and web apps** | VLC media player is the default player (own name and icon, MPRIS media keys); Haruna stays; Picsart web app (official web editor in its own LibreWolf window and profile, offline page, Store data note) | built (2026-12-12, not yet tried on hardware) |
| B12 | **Phone link** | KDE Connect, one switch in Welcome; Windows "Phone Link" maps to it in Move | built |
| B13 | **Nearby sharing** | LocalSend (Flathub), one switch in Welcome | built |
| B14 | **NetScope** | live list of which app talks to which server | next |
| B15 | **VPN** | import WireGuard/OpenVPN files; Proton VPN already installable in the App Store | next |
| B16 | **Music** | library player with synced lyrics | next |
| B17 | **Snap layouts** | Windows-11-style layouts on the maximise button | next |
| B18 | **Backup to a drive** | scheduled snapshots copied to a USB disk | next |
| B19 | **Battery saver** | below 20 % on battery: performance mode and the power-saver profile; restored when plugged in | built |
| B20 | **Store (Microsoft Store layout)** | own window: Home / Apps / Gaming / Add-ons / Library rail, search, featured banner, Flathub top / trending / games rows, app pages with screenshots and install counts, Get / Open, updates | built (dev3) |
| B21 | **Printing and scanning** | CUPS with driverless IPP printers and Gutenprint; Skanpage for scanners | built (dev3, needs a real printer to try) |
| B22 | **Windows' little apps** | PDF reader (Okular), Paint (KolourPaint), Camera (Kamoso), Character Map, colour picker, Remote Desktop (KRDC/KRFB), Disk Management (Partition Manager), disk usage (Filelight) | built (dev3) |
| B23 | **Emoji panel** | Win+. or Win+;: 1,870 emoji by category or search, click to copy (paste with Ctrl+V) | built (dev3) |
| B24 | **Desktop widgets, one by one** | off by default; drag each anywhere, change or remove from its own bar or right-click; gallery of 18 (Weather new) | built (dev3) |
| B25 | **Weather on the desktop** | the first place in the Weather app (KDE Weather) and its sky shown behind the windows: rain, storm, snow, fog, starry night | built (dev3) |
| B26 | **NVIDIA graphics** | NVIDIA's open driver built for RIVEN's kernel (RTX 20 and newer) | built (dev3, needs a real NVIDIA PC to try) |
| B27 | **Weather app = KDE Weather** | RIVEN's own Weather app is replaced by KDE Weather (`kweather` 25.04): place search with suggestions, several places, forecasts; its first place drives B25, B24's weather widget and C1 | built (dev3) |

## C. Fun little add-ons

| # | Add-on | Status |
|---|---|---|
| C1 | **Weather on the dock**: real rain lands on the dock, splashes and runs down its glass; snow piles up on top (first place in the Weather app; off by default; Rain/Snow preview buttons in Appearance) | built |
| C2 | **Charging splash**: plug in and violet liquid fills a battery in the middle of the screen | built |
| C3 | **Raven flight**: "Try one" in Appearance (the Konami code now plays the Leviathan splash, C17) | built |
| C4 | **Confetti** after RIVEN Move and after updates | built |
| C5 | **Fireflies** over the wallpaper between 8 pm and 6 am (off by default) | built |
| C6 | **Live date** on the Clock (and calendar) icon in the dock | built |
| C7 | **Moon phase** next to the desktop clock | built |
| C8 | **Game mode pulse**: the screen edges glow violet once | built |
| C9 | **Shake to find the cursor** (KWin) | built (earlier) |
| C10 | **Security radar** sweep while a scan runs | built |
| C11 | Music visualiser bars in the now-playing pill | next |
| C12 | **Parallax**: the wallpaper leans a little away from the mouse (living wallpapers already did; now pictures too) | built |
| C13 | Typing ripple on the lock screen password field | next |
| C14 | Shake a window to minimise the others | next |
| C15 | **World map in Clock** with the moving day/night line and your cities (Natural Earth land, public domain) | written, not compiled yet (next build) |
| C16 | **Leviathan buddy** (off by default; Appearance → Fun touches, or the Add-on Center): every 7–13 minutes the Leviathan swims along above the dock for about 8–12 s, body waving, a few bubbles; click it for a ripple and a bubble burst and it dives away. Never over full-screen apps, in game mode, on a locked screen or with motion off. Turning it on shows it once | built (dev5), not seen on real hardware yet; clicking it depends on the overlay taking clicks on its body only (untested) |
| C17 | **Konami code** (↑↑↓↓←→←→BA) in the launcher: the Leviathan bursts up through the middle of the screen out of a ripple and plunges back (~2 s); the launcher stays open, the arrows still move the selection | built (dev5), not seen on real hardware yet |

## D. Add-on Center (2,060 small add-ons)

Control Center → Add-ons. Every switch changes something real; engine `/usr/lib/riven/riven-addons`, catalog generated by `desktop/addons/build-catalog.mjs`.

| Category | Count | What they change |
|---|---|---|
| Window effects | 28 | KWin effects (wobbly windows, magic lamp, glide, fall apart, magnifier, show clicks, colour-blindness correction…) |
| Window behaviour | 46 | focus policy, snapping, hot corners (each corner: Overview, show desktop, lock, nothing), virtual desktops, Alt+Tab style, borders, tearing for games |
| Files and apps | 22 | single click, Files, Terminal, KWrite and screenshot options |
| Input | 14 | pointer size, key repeat, Num Lock, Caps Lock as Escape/Ctrl, Compose, layout switching |
| Desktop and dock | 37 | dock size/side/autohide/labels, glass, blur, clock, lock-screen clock styles and fonts, living wallpaper frame rate |
| Fun touches | 7 | weather on the dock, fireflies, charging splash, moon, screen effects, battery saver, parallax |
| Ambient scenes | 9 | snow, rain, stars, bubbles, code rain, leaves, blossoms, embers, seasonal |
| Desktop widgets | 15 | 5 existing + calendar, battery, sticky note, focus timer, quote, disk, speed, world time, countdown, to-do |
| Quick settings | 7 | keep awake, microphone, screen recording, colour picker, snap layouts, clipboard, Vault |
| Taskbar | 13 | Prime / liquid glass / clear / solid taskbar, pill-round-standard-slight-square corners, small-normal-large, auto-hide |
| Firefox look | 13 | userChrome.css: rounded, pill or square tabs, round address bar, violet active tab, close buttons on hover, compact tabs, no tab list / Firefox View buttons, floating tab, no separators, round menus |
| Terminal themes (+500) | 541 | 500 from iTerm2-Color-Schemes (MIT): Dracula, Nord, Gruvbox, Catppuccin, Tokyo Night, Solarized… |
| Emoji shortcuts | 320 | :alias in the launcher copies the emoji (gemoji, MIT) |
| Sounds | 18 | 11 sound packs, each event can be muted |
| Accent colours | 114 | named accent colours |
| Terminal themes | 41 | generated Konsole colour schemes |
| Wallpapers | 60 | generated wallpapers (6 styles × 10 palettes) |
| Look | 16 | icon themes, pointer themes, desktop clock styles (digital, analog, minimal, words, binary), notification position |
| Terminal | 12 | font size, cursor shape, blinking, scrollback, bell, margins |
| Firefox | 30 | privacy and comfort preferences (written to user.js) |
| Launcher | 4 | search shortcuts, unit converter, text shortcuts, calculator |
| Search shortcuts | 245 | well-known !shortcuts, each switchable (all ~10,700 from Kagi's MIT list work when the feature is on) |
| Text shortcuts | 320 | :shrug, emoji, symbols, :date, :uuid, :ip… |
| Privacy touches | 3 | clear clipboard on lock, no recent files, no thumbnails |
