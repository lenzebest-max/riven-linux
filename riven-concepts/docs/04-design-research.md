# 04 - Design Research: what RIVEN Linux can learn from existing open-source projects

*Research date: 5 December 2026. Phase: design exploration only (no code changes).*

RIVEN Linux (formerly ORBIT Linux) is a privacy-first, security-capable, AI-native, gaming-ready daily-driver distro on Debian 13 "trixie". KDE Plasma is the main desktop, with Hyprland as an optional second session.

**How this was checked:** Release dates, licenses and recent activity come from the projects' own pages or APIs (GitHub, GitLab, Codeberg, KDE Invent). These were read on 5 Dec 2026. "Last release" means the newest tagged release I saw. "Last activity" means the newest commit or push I saw. Debian package versions come from `sources.debian.org`. Anything I could not confirm is marked **unverified**.

**Plain-language glossary:**
- **GPL**: a "share-alike" license. You may ship and modify the software, but changed versions must stay GPL and their source must be available.
- **MIT / BSD / Apache**: permissive licenses. You can do almost anything if you keep the copyright notice.
- **LGPL**: GPL-like for the library itself, but software that only *uses* the library can have any license.
- **CC**: Creative Commons, a family of licenses for artwork.
- **Trademark**: separate from the license. A project can be open source and still forbid you from using its *name and logo*.

---

## 0. Key fact about Debian 13 that shapes everything below

Debian 13 ships older versions of most desktop software than the upstream projects now release.

- **KDE Plasma:** Debian 13 has Plasma 6.3.6 (`plasma-workspace 4:6.3.6`, `kwin 4:6.3.6`) - https://sources.debian.org/src/plasma-workspace/ . Upstream Plasma is at 6.8.4, tagged 1 Dec 2026 - https://invent.kde.org/plasma/plasma-desktop . Some newer add-ons (Polonium needs Plasma 6.4+) will not work on stock Debian 13 Plasma.
- **Hyprland:** not in Debian 13 main at all. It is only in `trixie-backports`, at 0.55.2, against upstream 0.57.2 - https://sources.debian.org/src/hyprland/ . Quickshell, hyprlock, hypridle, hyprpaper and gamescope are also only in backports for trixie.
- **Not packaged in Debian at all:** Ghostty, WezTerm, Klassy, Mission Center, Pika Backup, LocalSend, Warpinator, Ollama, Portmaster, Mullvad Browser. RIVEN would have to package these itself, ship them as Flatpaks, or use the vendor's own apt repository.

**Consequence:** RIVEN needs a policy for which parts follow Debian stable, which come from backports, and which RIVEN builds itself. The Plasma theme choices below are written to work on Plasma 6.3, unless stated otherwise.

---

## 1. KDE Plasma 6 theming and customization

### How the Plasma "look" is split up

Plasma's appearance is made of separate layers. A **Global Theme** bundles the others together.

| Layer | What it controls | Where it lives / format |
|---|---|---|
| **Color scheme** | Colors of all Qt/KDE apps (window backgrounds, buttons, selection, accent) | A `.colors` text file |
| **Application style** (widget style) | Shape of buttons, tabs, scrollbars inside apps (Breeze, Kvantum, Klassy's kstyle) | Qt style plugin |
| **Plasma Style** (desktop theme) | Panel, widgets, pop-ups, tray. SVG-based, can follow system colors | `desktoptheme` folder with SVGs + `metadata.json` - https://develop.kde.org/docs/plasma/theme/theme-details/ |
| **Window decoration** | Title bar and window buttons (Breeze, Klassy, Aurorae themes) | KDecoration plugin or Aurorae SVG theme - https://develop.kde.org/docs/plasma/ |
| **Global Theme** (Look-and-Feel package) | Bundles panel layout, icon theme, Plasma Style + colors, task switcher, splash screen and lock screen | `/usr/share/plasma/look-and-feel/<id>/` with `contents/defaults`, `contents/layouts/org.kde.plasma.desktop-layout.js`, and a preview image - https://develop.kde.org/docs/plasma/ , https://userbase.kde.org/Plasma/Create_a_Global_Theme_Package |

The panel layout is written as a script. That means one RIVEN Global Theme can set up the whole first-boot desktop: panel position, widgets, and launcher. The KDE tool "Plasma Look and Feel Explorer" (from `plasma-sdk`) can generate a package from a desktop someone has already set up by hand (same UserBase page). One caveat: a KDE bug report says the Plasma 6.6/6.7 global-theme creator could not save non-floating panels - https://bugs.kde.org/show_bug.cgi?id=526843 . Test the layout script by hand.

**Floating panel.** Plasma 6.0 (Feb 2024) made the floating panel the default. The panel sits away from the screen edge, then becomes a normal edge panel when a window is maximized - https://community.kde.org/Plasma/Plasma_6 , approved proposal https://invent.kde.org/plasma/plasma-desktop/-/issues/73 . RIVEN gets this for free. The lesson is to design the RIVEN panel to look right in *both* states.

### Projects

| Project | What it is | What RIVEN can learn | License | Status (seen) |
|---|---|---|---|---|
| **Kvantum** - https://github.com/tsujan/Kvantum | SVG theme engine for Qt apps. One theme file restyles every Qt app | Ship a RIVEN Kvantum theme so Qt apps that ignore Plasma colors still match. Kvantum Manager is the user-facing switcher | GPL-3.0 (COPYING file) | V1.1.9, Nov 2026; commits Nov 2026. Debian 13 has 1.1.4 - https://sources.debian.org/src/kvantum/ |
| **Klassy** - https://github.com/paulmcauley/klassy | Window decoration + application style + Plasma style + global theme + **panel layout templates** in one project | Best reference for a *complete* look bundle: one repo, one install, every layer covered. Its button-shape and title-bar options are good inspiration for RIVEN's window chrome | Multiple GPL-family + MIT/CC0 files under KDE's REUSE scheme (LICENSES folder) | v6.7.3, Sep 2026; commits Nov 2026. **Not in Debian**, so RIVEN would package it. Plasma 6.3 compatibility **unverified** |
| **Catppuccin for KDE** - https://github.com/catppuccin/kde | Popular pastel palette shipped as color schemes, global themes and splash screens, with accent-color variants | Shows how to ship **one palette in several "flavours" and accents** from one build script. A good model for RIVEN dark/light + accent choices | MIT | v0.4.0, Aug 2026; commits Nov 2026 |
| **Catppuccin Kvantum** - https://github.com/catppuccin/Kvantum | Kvantum port of the same palette | Pairing a color scheme with a matching Kvantum theme | MIT | No releases; last commit Dec 2025 (quiet but usable) |
| **Krohnkite** - https://codeberg.org/anametologin/Krohnkite | Dynamic (automatic) tiling as a KWin script for KWin 6 | Optional "tiling mode" toggle in Plasma, for users who like Hyprland-style tiling but want KDE | MIT | **Moved to Codeberg** (the GitHub repo is archived). 0.9.11.1, Nov 2026 |
| **Polonium** - https://github.com/zeroxoneafour/polonium | Auto-tiling KWin script, successor to Bismuth | Same idea. Has a GUI for tile sizes | MIT | v1.2.2, Oct 2026. README says **Plasma 6.4 or newer is required**, so it will not run on stock Debian 13 (6.3.6) |

---

## 2. Hyprland ecosystem (optional session)

| Project | What it is | What RIVEN can learn | License | Status (seen) |
|---|---|---|---|---|
| **Hyprland** - https://github.com/hyprwm/Hyprland | Dynamic tiling Wayland compositor with animations. Has a plugin system and a built-in plugin manager, `hyprpm` | Good "power user" session. Plugins can break with each Hyprland update, so **RIVEN should not depend on plugins** for core features | BSD-3-Clause | v0.57.2, Nov 2026; commits Dec 2026. Debian: trixie-backports 0.55.2 only |
| **hyprland-plugins** - https://github.com/hyprwm/hyprland-plugins | Official plugins | Optional extras only | BSD-3-Clause | Commits Dec 2026 (no tagged releases) |
| **hyprlock / hypridle / hyprpaper** - https://github.com/hyprwm/hyprlock , https://github.com/hyprwm/hypridle , https://github.com/hyprwm/hyprpaper | Lock screen / idle manager / wallpaper daemon | All three are needed for a complete session. Give the lock screen the RIVEN look | BSD-3-Clause (all) | hyprlock v0.9.7 Nov 2026; hypridle v0.1.8 Jul 2026; hyprpaper v0.8.5 Nov 2026 |
| **uwsm** - https://github.com/Vladimir-csp/uwsm | Starts Wayland compositors as proper systemd sessions | Cleaner login and logout for the Hyprland session from the display manager | MIT | Commits Dec 2026 |

**Dotfiles (ready-made Hyprland setups).** All four below are **GPL-3.0**. Copying their config files into RIVEN means RIVEN's copies are GPL-3.0 too. That is fine for an open-source distro, but credit is required. All of them target Arch Linux first.

| Project | Notable idea | Status (seen) |
|---|---|---|
| **end-4/dots-hyprland** - https://github.com/end-4/dots-hyprland | Very polished "illogical-impulse" Material-style shell with built-in AI sidebar (**unverified** that the current version is Quickshell-based) | Release May 2026; commits Nov 2026 |
| **HyDE** - https://github.com/HyDE-Project/HyDE | Theme switching across bar, launcher, terminal and wallpaper in one command | v26.08.21, Aug 2026; commits Nov 2026 |
| **JaKooLit Hyprland-Dots** - https://github.com/JaKooLit/Hyprland-Dots | Has installers for several distros, including Debian | v2.3.20, Jan 2026; **last push Feb 2026 (slowing)** |
| **ML4W dotfiles** - https://github.com/mylinuxforwork/dotfiles | Settings app and welcome app for a dotfile setup, which is friendlier for non-experts | 2.17.1, Nov 2026 |

**Bars and shells:**

| Project | What it is | License | Status (seen) |
|---|---|---|---|
| **Waybar** - https://github.com/Alexays/Waybar | Classic configurable bar (JSON config + CSS). Simple, stable, well known | MIT | 0.16.0, Nov 2026. Debian 13 has 0.12.0 |
| **Quickshell** - https://quickshell.org (mirror https://github.com/quickshell-mirror/quickshell) | Toolkit for writing full desktop shells (bar, dock, launcher, lock screen) in QML, the same language Plasma uses | LGPL-3.0 | v0.3.2, Oct 2026. Debian: trixie-backports 0.3.0 |
| **Noctalia** - https://github.com/noctalia-dev/noctalia | Complete Quickshell-based shell. CachyOS's June 2026 ISO shipped a "Hyprland Noctalia" option - https://www.linuxjournal.com/tag/cachyos | MIT | v5.6.0, Nov 2026 |
| **Caelestia shell** - https://github.com/caelestia-dots/shell | Another Quickshell shell | GPL-3.0 | v2.5.0, Sep 2026 |
| **AGS / Astal** - https://github.com/Aylur/ags , https://github.com/Aylur/astal | Build shells in TypeScript/JS (AGS) on GTK libraries (Astal) | AGS GPL-3.0; Astal LGPL-2.1 | AGS v3.1.2 Apr 2026; Astal commits Nov 2026 |
| **eww** - https://github.com/elkowar/eww | Widget system with its own config language | MIT | **Last release Apr 2024**; last commit Jul 2026. **Stale, avoid** |

**Launchers:**

| Project | License | Status (seen) | Note |
|---|---|---|---|
| **rofi** - https://github.com/davatorium/rofi | MIT-style (GitHub could not auto-detect it, so **unverified**) | 2.1.2, Nov 2026 | Since 2.0.0, Wayland support from the old `lbonn/rofi` "rofi-wayland" fork is merged into mainline. The fork is now legacy - https://github.com/lbonn/rofi . Debian 13 still has 1.7.5 (X11-only), so RIVEN needs a newer build |
| **fuzzel** - https://codeberg.org/dnkl/fuzzel | MIT (**unverified**) | 1.15.0, Sep 2026 | Small, fast, Wayland-native. Debian 13 has 1.12.0 |
| **walker** - https://github.com/abenz1267/walker | GPL-3.0 | v2.17.2, Oct 2026 | Modern launcher with plugins (calculator, clipboard, web search) |
| **anyrun** - https://github.com/anyrun-org/anyrun | GPL-3.0 | v26.10.0, Oct 2026 | Plugin-based launcher in Rust |
| **wofi** - https://sr.ht/~scoopta/wofi/ | GPL-3.0 (**unverified**) | Debian sid has 1.5.3; upstream activity **unverified** | Older and simpler; superseded by the others |

**Notification daemons:** **SwayNotificationCenter (swaync)** - https://github.com/ErikReider/SwayNotificationCenter - GPL-3.0, v0.12.7, Nov 2026. It has a notification *panel* with quick toggles, which is closest to the Plasma experience. **mako** - https://github.com/emersion/mako - MIT, v1.11.0, Mar 2026, commits Oct 2026; minimal. **dunst** - https://github.com/dunst-project/dunst - BSD-style (**unverified**), v1.13.2, Mar 2026.

---

## 3. Terminals

| Terminal | License | Status (seen) | In Debian 13? | Verdict for RIVEN |
|---|---|---|---|---|
| **Konsole** - https://invent.kde.org/utilities/konsole | GPL (KDE) | KDE Gear tags Nov/Dec 2026 | Yes (25.04.2) | **Default for the Plasma session.** It follows Plasma colors automatically, has tabs/splits/profiles, and needs no extra packaging |
| **Ghostty** - https://ghostty.org , https://github.com/ghostty-org/ghostty | MIT | 1.4.0, 27 Oct 2026 - https://ghostty.org/docs/install/release-notes | **No** | Fast, modern, native GTK UI, good defaults. Good **optional** or Hyprland-session terminal, but RIVEN must package it itself (written in Zig) |
| **Kitty** - https://github.com/kovidgoyal/kitty | GPL-3.0 | v0.51.1, Nov 2026 | Yes (0.41.1) | Strong choice for the **Hyprland session**: GPU-accelerated, image support, very active. Its own UI does not follow Plasma theming |
| **Alacritty** - https://github.com/alacritty/alacritty | Apache-2.0 (dual with MIT, **unverified**) | v0.17.0, Apr 2026 | Yes (0.15.1) | Minimal: no tabs, by design. Fine as an option, not as a default for non-experts |
| **WezTerm** - https://github.com/wezterm/wezterm | MIT | **Last stable release Feb 2024** (nightlies only); commits Dec 2026 | No | Powerful (Lua config, built-in multiplexer), but there have been no stable releases for nearly 3 years. **Not recommended as a distro default** |

---

## 4. System apps

| App | What it is | What RIVEN can learn | License | Status (seen) | Debian 13 |
|---|---|---|---|---|---|
| **Mission Center** - https://gitlab.com/mission-center-devs/mission-center | Windows-Task-Manager-style monitor (CPU, GPU, disks, apps) | Familiar layout for Windows switchers; good model for a "RIVEN Monitor" view | GPL-3.0 (**unverified**) | v1.2.0, Jul 2026; activity Dec 2026 | No (Flatpak) |
| **Resources** - https://gitlab.gnome.org/GNOME/Incubator/resources | Clean resource monitor incl. GPUs and NPUs | **Moved to GNOME Incubator**; the GitHub repo is archived | GPL-3.0 | Tag 51.0, Sep 2026 | **unverified** |
| **btop** - https://github.com/aristocratos/btop | Beautiful terminal monitor | Good default for terminal users | Apache-2.0 | v1.4.8, Oct 2026 | Yes (1.3.2) |
| **Flatseal** - https://github.com/tchx84/Flatseal | Shows and edits Flatpak app permissions (files, network, devices) | **Key model for the RIVEN Privacy Center**: one list of apps, toggles per permission, plain-language labels | GPL-3.0 | Commits Nov 2026 | Yes (2.3.1) |
| **Warehouse** - https://github.com/flattool/warehouse | Manage Flatpaks, data, leftovers, snapshots | Cleanup of leftover app data | GPL-3.0 | 2.2.0, Jan 2026; last push Jul 2026 (**slowing**) | **unverified** |
| **KDE Discover** - https://invent.kde.org/plasma/discover | KDE's app store (apt + Flatpak + firmware updates) | **Natural store for the Plasma session**; can be branded and given curated categories | GPL (KDE) | v6.8.4, Dec 2026 | Yes (6.3.6) |
| **GNOME Software** - https://gitlab.gnome.org/GNOME/gnome-software | GNOME's store | Not needed on a Plasma-first distro | GPL | 51.1, Oct 2026 | Yes (48.3) |
| **Bazaar** - https://gitlab.gnome.org/World/bazaar | Fast Flatpak-only store, used by Bazzite - https://bazzite.gg/ | Shows a "curated Flathub front page" done well. **Moved to GNOME GitLab** (GitHub archived) | GPL-3.0 | v0.10.1, Nov 2026 | No |
| **Timeshift** - https://github.com/linuxmint/timeshift | System snapshots (rsync or Btrfs), restorable from live USB | Simple "restore point" UI | GPL-2.0-or-later | Tag Nov 2026 | Yes (24.06.6) |
| **Snapper** - https://github.com/openSUSE/snapper | Btrfs snapshots before/after every package install | Best automatic rollback if RIVEN uses Btrfs | GPL-2.0 | v0.13.2, Sep 2026 | Yes (0.10.6) |
| **Pika Backup** - https://gitlab.gnome.org/World/pika-backup | Friendly encrypted personal-file backups (BorgBackup) | Model for "Back up my files" in plain language | GPL-3.0 (**unverified**) | 0.8.4, Aug 2026 | No |
| **Déjà Dup** - https://gitlab.gnome.org/World/deja-dup | Simple backups, incl. cloud targets | Same | GPL-3.0 (**unverified**) | 50.2, Sep 2026 | Yes (45.2) |
| **LocalSend** - https://github.com/localsend/localsend | AirDrop-like file sharing over the local network, cross-platform, no account | Ship it; matches privacy-first (no cloud) | Apache-2.0 | v1.19.0, Nov 2026 | No |
| **KDE Connect** - https://invent.kde.org/network/kdeconnect-kde | Phone integration (files, notifications, clipboard, remote input) | Built into Plasma; include by default | GPL (KDE) | KDE Gear tags Dec 2026 | Yes |
| **Warpinator** - https://github.com/linuxmint/warpinator | Linux Mint's LAN file sharing | Redundant if LocalSend + KDE Connect ship | GPL-3.0 | Tag Nov 2026 | No |
| **virt-manager** - https://github.com/virt-manager/virt-manager | Full virtual-machine manager (KVM/QEMU) | For security users (sandbox VMs, lab VMs) | GPL-2.0 | v5.1.0 tag; commits Sep 2026 | Yes (5.0.0) |
| **GNOME Boxes** - https://gitlab.gnome.org/GNOME/gnome-boxes | Very simple VM app | Simpler alternative | GPL | 50.1, Nov 2026 | Yes (48.0) |
| **Quickemu** - https://github.com/quickemu-project/quickemu | One command downloads and runs a VM of almost any OS | Great for a "Try another OS / Open a disposable VM" button | MIT | 4.9.10, Nov 2026 | Yes (4.9.7) |
| **OpenSnitch** - https://github.com/evilsocket/opensnitch | Per-app outgoing firewall that asks "allow this app to connect?" | **Core of a RIVEN per-app network control.** Prompts need careful, calm wording | GPL-3.0 | v1.8.0, Dec 2025; last push Jul 2026 (slowing) | Yes (1.6.9) |
| **Portmaster** - https://github.com/safing/portmaster | Per-app firewall + DNS privacy + tracker blocking, polished UI | Best-looking UI in this group; the free tier is local only. Paid tiers add its SPN network - https://safing.io/pricing/ . Don't make RIVEN features depend on a paid service | GPL-3.0 | v2.2.9, Nov 2026 | No (vendor .deb) |
| **firewalld / firewall-config** - https://github.com/firewalld/firewalld | Zone-based system firewall with GUI | Ship firewalld on by default; RIVEN Privacy Center can show "Home / Public / Work" zones | GPL-2.0 | v2.5.2, Sep 2026 | Yes (2.3.1) |
| **Calamares** - https://codeberg.org/Calamares/calamares | Installer framework used by many distros, fully brandable | Fastest route to a branded graphical installer. **Moved to Codeberg** (GitHub archived) | GPL-3.0 (**unverified**) | v3.4.3, Sep 2026 | Yes (3.3.14) |

---

## 5. Gaming distros and tools

| Project | What it is / what RIVEN can learn | License | Status (seen) |
|---|---|---|---|
| **Bazzite** - https://bazzite.gg/ , https://github.com/ublue-os/bazzite | Fedora Atomic gaming OS. Desktop (KDE/GNOME) or Steam Gaming Mode for handhelds/HTPC, image rollback kept 90 days, Bazaar store, Waydroid, signed images. **Lesson: a "Game Mode" session and one-click rollback are what gamers trust** | Apache-2.0 (repo) | Build 45.20261205, Dec 2026 |
| **Nobara** - https://nobaraproject.org | Fedora-based gaming distro by GloriousEggroll (Proton-GE author). Nobara 44 merged its separate NVIDIA ISO into one image - https://www.pcgameshardware.de/Linux-Software-26761/News/Nobara-44-streicht-Nvidia-Image-1552510/ . **Lesson: one ISO that detects GPU drivers beats separate downloads** | Mixed (Fedora) | Nobara 44, Aug/Sep 2026 (dates differ between sources) |
| **CachyOS** - https://cachyos.org | Arch-based, performance-tuned kernels and packages. Nov 2026 ISO added an Easy Anti-Cheat kernel option, recovery tool and Package Installer 2.0 - https://phoronix.com/news/CachyOS-November-2026 . **Lesson: a friendly "kernel manager" and recovery environment** | GPL-3.0 (settings repo - https://github.com/CachyOS/CachyOS-Settings) | ISO Nov 2026 |
| **ChimeraOS** - https://github.com/ChimeraOS/chimeraos | Arch-based "console mode" OS that boots straight into Steam Big Picture | MIT | **Last release Jul 2025**; push Aug 2026. **Slowing; reference only** |
| **Steam** | Valve's store/launcher. **Proprietary.** Debian packages only an installer, `steam-installer` (trixie 1.0.0.83) - https://sources.debian.org/src/steam-installer/ | Proprietary | Active |
| **Proton** - https://github.com/ValveSoftware/Proton | Valve's Wine-based layer for running Windows games | Several licenses per component (top level BSD-style) | proton-11.0-3, Nov 2026 |
| **Proton-GE** - https://github.com/GloriousEggroll/proton-ge-custom | Community Proton with extra fixes/codecs | Several (as Proton) | GE-Proton11-16, Dec 2026 |
| **ProtonUp-Qt** - https://github.com/DavidoTek/ProtonUp-Qt | GUI to install Proton-GE etc. into Steam/Lutris/Heroic | GPL-3.0 | v2.16.0, Oct 2026 |
| **Lutris** - https://github.com/lutris/lutris | Launcher for all stores and emulators | GPL-3.0 | v0.5.23, Nov 2026 (Debian 13: 0.5.19) |
| **Heroic** - https://github.com/Heroic-Games-Launcher/HeroicGamesLauncher | Epic / GOG / Amazon launcher | GPL-3.0 | v2.22.4, Oct 2026 |
| **Bottles** - https://github.com/bottlesdevs/Bottles | Run Windows apps in managed Wine "bottles" | GPL-3.0 | Release 67.10, Dec 2026 |
| **Gamescope** - https://github.com/ValveSoftware/gamescope | Valve's micro-compositor used for SteamOS Game Mode (scaling, HDR, frame limits) | BSD-2-Clause | Commits Dec 2026; Debian: trixie-backports 3.16.22 |
| **MangoHud** - https://github.com/flightlessmango/MangoHud | FPS / temperature overlay | MIT | v0.8.4, May 2026 (Debian 13: 0.7.2) |
| **GameMode** - https://github.com/FeralInteractive/gamemode | Boosts CPU governor etc. while a game runs | BSD-3-Clause | Last release 1.8.2, Aug 2024; commits Jun 2026 (**stable but quiet**) |
| **Goverlay** - https://github.com/benjamimgois/goverlay | GUI to configure MangoHud/vkBasalt | GPL-3.0 | 2.0, Nov 2026 |
| **LACT** - https://github.com/ilya-zlobintsev/LACT | GPU control panel (fan curves, power limits) for AMD/NVIDIA/Intel | MIT | v0.10.1, Aug 2026 |

**SteamOS-like session for RIVEN:** add a "RIVEN Game Mode" login choice that runs Steam Big Picture inside Gamescope, as Bazzite and ChimeraOS do. ChimeraOS's session scripts are open (MIT) - https://github.com/ChimeraOS/gamescope-session - but last changed Jan 2026.

---

## 6. Privacy and security distros (learn UX, never copy branding)

| Distro | What it does well (UX ideas) | Status (seen) | Do NOT copy |
|---|---|---|---|
| **Tails** - https://tails.net | Amnesic live USB: everything goes through Tor, and Persistent Storage is opt-in and encrypted. Releases now follow Tor Browser's new 2-week cadence. **Idea: a clearly separate "Amnesic session" that forgets everything at shutdown** | 7.12, 3 Sep 2026 is the newest I found - https://blog.torproject.org/new-release-tails-7_12/ (newer ones likely exist) | Name, logo, wallpaper, Tails is a Tor Project product |
| **Whonix** - https://www.whonix.org | Two VMs: a "Gateway" that only speaks Tor and a "Workstation" that cannot reach the network otherwise, so IP leaks are impossible by design. Based on Debian 13 since Whonix 18 - https://linuxiac.com/whonix-18-0-privacy-focused-linux-distro-released/ . **Idea: the strongest Tor mode in RIVEN should be a VM pair, not just a browser setting** | Whonix 18.x (18.0 late 2025; point releases 2026) | Name and logos |
| **Qubes OS** - https://www.qubes-os.org | Everything runs in color-coded VMs; disposable VMs for opening untrusted files. 4.3.0 released Dec 2025, 4.3.1 Jun 2026 - https://qubes-os.org/news/2026/06/11/qubes-os-4-3-1-has-been-released/ . **Idea: color-coded window borders for "trust level", and "Open in disposable VM" in the file manager** | Active | Name, logos |
| **Kali Linux** - https://www.kali.org | Tool menu sorted by task (Information Gathering, Web, Passwords, Wireless...). **Metapackages** (`kali-linux-default`, `kali-tools-web`, `kali-tools-passwords`...) install whole categories at once. **kali-tweaks** offers metapackages, shells and repositories as a simple menu - https://www.kali.org/docs/general-use/metapackages/ . **Idea: "RIVEN Security Toolkit" as optional categories installed with one click** | Latest on the official page: 2026.3, 26 Oct 2026 - https://www.kali.org/releases/ . Press reports 2026.4 (**unverified** on kali.org) | **The Kali name, dragon logo, wallpapers, menu icons and the word "Kali" in package names.** OffSec's policy says "Please do not modify the marks" and bars "combining the marks with other words" - https://www.kali.org/docs/policy/trademark/ . Kali's EULA requires modified redistributions to replace Kali-branded images (per search summary; **unverified** in full text) |
| **Parrot OS** - https://parrotsec.org | Split into **Security** and **Home** editions that are the same system with different preinstalled apps. Parrot 7 uses KDE Plasma 6, Wayland and a Debian 13 base, very close to RIVEN - https://linuxiac.com/?p=204061 . AnonSurf routes the whole system through Tor - https://github.com/ParrotSec/anonsurf (GPL-2.0, commits Sep 2026). **Idea: RIVEN "Daily" vs "Security" editions = same base + different metapackages** | 7.x series; 7.4 latest found - https://linuxiac.com/security-focused-parrot-os-7-4-released-with-linux-kernel-7-1-anonsurf-6-0/ | Parrot name, parrot logo, themes. Parrot Security CIC has filed PARROT trademarks (aggregator data; **unverified** on USPTO) - https://trademarks.justia.com/owners/parrot-security-cic-6001311 . I found no published Parrot trademark policy (**unverified**) |
| **BlackArch** - https://blackarch.org | Huge tool repository (2800+ tools) that can be added on top of an existing install | Repository active Dec 2026 - https://github.com/BlackArch/blackarch . **ISOs are from 2023** - https://blackarch.org/downloads.html | Name/logo; Arch-only, so not directly usable on Debian anyway |

**What RIVEN must NOT copy from any of these:** logos, names, wallpapers, icon sets, boot splashes, menu artwork, or package names containing their brand (for example no `kali-*` or `parrot-*` packages). RIVEN may copy *ideas* (categories, metapackage structure, edition split) and may reuse code only under each file's license.

### Tor Browser and Mullvad Browser: licensing and naming (important)

- **Tor Browser** is Firefox ESR plus Tor Project patches. The browser code is under the Mozilla Public License 2.0 (MPL-2.0). It bundles Tor (BSD-style license) and NoScript (GPL). The repository LICENSE file also says it grants **no rights to Mozilla's or Firefox's trademarks** - https://gitlab.torproject.org/tpo/applications/tor-browser (activity Dec 2026). Current line: 15.0.x on Firefox ESR 140 - https://forum.torproject.org/t/new-release-tor-browser-15-0-22/22097 .
- **Redistribution is allowed** without asking. You must include the LICENSE files and should provide source for the bundled Firefox/NoScript - https://support.torproject.org/about/distribute-tor/ .
- **The Tor Project's brand policy** (last updated 1 Feb 2025) - https://www.torproject.org/about/trademark/ (mirror https://tor.eff.org/about/trademark):
  - "If you modify Tor software, you may not distribute the modified software under the Tor brand, or under any Tor Mark."
  - Tor marks may not be used "in, or as a part of, your derivative software project or product name".
  - It gives "BROWSER X – connect to the Tor network!" as an example of a **forbidden** software title.
  - You *may* use the word mark (not logos) "in truthfully describing your offering". Calling something "unofficial" is recommended, along with the disclaimer: "This product is not endorsed or sponsored by, or affiliated with, the Tor Project."
  - Logos may not be altered in any way.
- **What this means for RIVEN's "custom Tor-based browser":**
  1. A *modified* browser cannot be called "Tor Browser", "RIVEN Tor Browser", "TorFox" or anything containing "Tor". Not even a tagline like "connect to the Tor network!" may be part of its title. Give it its own name (for example "RIVEN Onion Browser" also risks confusion; a fully distinct name is safest) and do not use the onion logo.
  2. The description text may truthfully say it is "based on Tor Browser source code", with the disclaimer above. (Strictly, the policy says "truthfully describing"; it does not spell out "based on". **Ask the Tor Project** before launch.)
  3. A modified browser also loses the main benefit of Tor Browser: **every user looks identical**. Any change to settings or fonts can make RIVEN users stand out. The Tor Project warns that modified browsers can harm anonymity (general guidance; exact wording **unverified**).
  4. **Safer route:** ship the *unmodified official* Tor Browser through `torbrowser-launcher`. It downloads and signature-checks the real Tor Browser and is already in Debian 13 (0.3.7) - https://sources.debian.org/src/torbrowser-launcher/ , https://github.com/torproject/torbrowser-launcher (MIT; last tagged release Jan 2024, commits Nov 2026). RIVEN can then wrap it in its own launcher UI ("Private Browsing via Tor") without changing the browser itself.
- **Mullvad Browser** - https://mullvad.net/en/browser - is built by the Tor Project for Mullvad: "a Tor Browser without the Tor Network", for use with or without a VPN. Mullvad provides an official Debian apt repository (`repository.mullvad.net/deb/stable`, package `mullvad-browser`) - https://mullvad.net/help/install-mullvad-browser . Source: https://gitlab.torproject.org/tpo/applications/mullvad-browser (activity Dec 2026). License: same MPL-2.0 codebase (**unverified** per file). **Idea: ship Mullvad Browser (unmodified, from its repo) as the "hardened everyday browser", and Tor Browser via launcher as the "anonymous browser".** Both names belong to their owners and must not be renamed if repackaged unmodified (Mullvad trademark terms **unverified**).

---

## 7. Local AI

| Project | What it is / lesson for RIVEN | License | Status (seen) | Debian 13 |
|---|---|---|---|---|
| **Ollama** - https://github.com/ollama/ollama | Easiest local model runner (one command to pull and run models; local HTTP API). **Warning: it now also has cloud models and web search tied to an account.** It can be forced to local-only with `OLLAMA_NO_CLOUD=1` or `"disable_ollama_cloud": true` in `~/.ollama/server.json` - https://docs.ollama.com/faq . **RIVEN should ship it with cloud disabled by default** | MIT | v0.40.21, Dec 2026 | No |
| **llama.cpp** - https://github.com/ggml-org/llama.cpp | The engine underneath many local AI apps; runs on CPU, NVIDIA, AMD, Intel, Vulkan | MIT | v1.1.1, Dec 2026 | Not in trixie (sid/forky only) |
| **Open WebUI** - https://github.com/open-webui/open-webui | ChatGPT-like web interface for Ollama and others | **Custom "Open WebUI License"**: BSD-style plus a clause forbidding removal or change of "Open WebUI" branding for deployments over **50 users in 30 days** without permission or an enterprise license (LICENSE file, read 5 Dec 2026). **Not OSI open source; do not rebrand it** | v0.13.5, Nov 2026 | No |
| **Alpaca** - https://github.com/Jeffser/Alpaca | GNOME/GTK desktop chat app for Ollama. It can also connect to third-party cloud providers, so RIVEN should label those clearly | GPL-3.0 | 9.2.5, Aug 2026; commits Oct 2026 | No (Flatpak) |
| **LM Studio** - https://lmstudio.ai | Polished desktop app for local models. **Proprietary**: governed by Terms of Service (dated Aug 2026) - https://lmstudio.ai/app-terms . Free for work since Jul 2025 - https://www.lmstudio.ai/blog/free-for-work | Closed source (app) | Active | No |
| **ComfyUI** - https://github.com/Comfy-Org/ComfyUI | Node-based local image/video generation | GPL-3.0 | v0.47.0, Dec 2026 | No |
| **whisper.cpp** - https://github.com/ggml-org/whisper.cpp | Local speech-to-text (for voice commands and dictation) | MIT | v1.9.6, Nov 2026 | sid/forky only |
| **Piper** - https://github.com/OHF-Voice/piper1-gpl | Fast local text-to-speech. **The original `rhasspy/piper` (MIT) is archived**; development moved to `piper1-gpl`, which is **GPL-3.0** because it embeds espeak-ng. Each voice model has **its own license** | GPL-3.0 | v1.9.0, Dec 2026 | No |

**Lesson for "AI-native":** build RIVEN's assistant on Ollama or llama.cpp + whisper.cpp + Piper. All are open source and run fully offline. Make every cloud option visibly opt-in.

---

## 8. Icon packs

| Pack | License | Status (seen) | Safe to ship? | Safe to modify? |
|---|---|---|---|---|
| **Papirus** - https://github.com/PapirusDevelopmentTeam/papirus-icon-theme | GPL-3.0 | 20260801 (Aug 2026); commits Nov 2026; Debian 13 has 20250501 | Yes, already in Debian | Yes. Modified icons must stay GPL-3.0 with sources (SVGs) available. Very complete app coverage; recolor variants exist (folder colors) |
| **Tela** - https://github.com/vinceliuice/Tela-icon-theme | GPL-3.0 | 2026-07-07 | Yes | Yes (stays GPL) |
| **Colloid** - https://github.com/vinceliuice/Colloid-icon-theme | GPL-3.0 | 2026-08-10 | Yes | Yes (stays GPL) |
| **Fluent** - https://github.com/vinceliuice/Fluent-icon-theme | GPL-3.0 | 2026-07-27 | License OK, but it is designed to resemble Microsoft's Fluent look | **Avoid as RIVEN's identity** (imitates another company's style) |
| **WhiteSur** - https://github.com/vinceliuice/WhiteSur-icon-theme | GPL-3.0 | 2026-09-10 | License OK, but it deliberately imitates **macOS** | **Avoid**: Apple look-alike, trade-dress risk, and wrong for a distinct brand |

**Is GPL a trap for icons?** Mostly not. Shipping GPL icons in a free distro is normal, and Debian ships Papirus. The real rules are: (a) any RIVEN changes to those icons must also be GPL-3.0 and published; (b) **do not put the RIVEN logo or brand marks inside a GPL icon pack**, or you have published your brand artwork under GPL. Keep brand art in a separate package with its own license (for example CC BY-SA or "all rights reserved, trademark"). Only the Papirus license was confirmed here via GitHub; pack-specific exceptions (bundled third-party logos) are **unverified**.

---

## 9. What RIVEN should take from this (prioritized)

1. **Ship the RIVEN look as a full KDE bundle:** a Plasma Global Theme (panel layout script + splash + lock screen + defaults), a RIVEN color scheme (dark + light, with accent variants as Catppuccin does), a RIVEN Kvantum theme for stray Qt apps, and a RIVEN Plasma Style. Use **Klassy** as the window decoration with a shipped RIVEN config. Klassy must be packaged by RIVEN; test on Debian 13's Plasma 6.3.6 first.
2. **Decide the Plasma version policy now.** Debian 13 has Plasma 6.3.6; upstream is 6.8.4. Either theme for 6.3, or plan to backport newer Plasma, which is a big job. Several add-ons (Polonium needs 6.4+) depend on this.
3. **Keep the floating panel** (Plasma default) and design the RIVEN panel to look correct both floating and docked.
4. **Offer KDE tiling as a toggle** with **Krohnkite** (MIT, active, now on Codeberg). It works on KWin 6 (6.3 compatibility **unverified**), unlike Polonium.
5. **Hyprland session = Hyprland + Quickshell-based shell.** Quickshell uses QML like Plasma, so RIVEN can share visual components between both sessions. Noctalia (MIT) is a good starting point; Waybar is the simple fallback. Use swaync for notifications, fuzzel or rofi 2.x for the launcher, and hyprlock/hypridle/hyprpaper. Pull Hyprland from trixie-backports or RIVEN's own builds. **Avoid eww (stale) and avoid depending on Hyprland plugins.**
6. **Terminals: Konsole is the default in Plasma**; ship **Kitty** (in Debian) as the Hyprland-session default. Offer **Ghostty** as an optional RIVEN-packaged extra. Do **not** pick WezTerm (no stable release since Feb 2024).
7. **Privacy Center modeled on Flatseal + OpenSnitch/Portmaster + firewalld:** per-app permission toggles (Flatpak portals), a per-app "who is this app talking to" network view with allow/deny, and firewall zones (Home/Public). Use plain words, no jargon.
8. **Browsers: do not fork and rename Tor Browser.** Ship the official Tor Browser via `torbrowser-launcher`, and Mullvad Browser from Mullvad's apt repo. If RIVEN ever builds a modified browser, it must have a name with **no "Tor"** in it, no onion logo, and the Tor Project disclaimer. Ask the Tor Project before launch.
9. **Security edition the Kali/Parrot way, with RIVEN branding:** `riven-tools-*` metapackages by category (web, wireless, forensics, passwords...), a menu sorted by task, and a "Security Toolkit" settings page like kali-tweaks. Offer "Daily" and "Security" editions as the same base with different metapackages (Parrot's model).
10. **Strong-privacy modes borrowed from Tails/Whonix/Qubes as ideas:** an optional amnesic session, a Whonix-style Tor gateway VM for the strongest mode, and "Open in disposable VM" (Quickemu/virt-manager under the hood).
11. **Gaming: a "RIVEN Game Mode" login session** (Steam Big Picture in Gamescope), plus Lutris, Heroic, ProtonUp-Qt, MangoHud + Goverlay, GameMode and LACT. Steam itself through Debian's `steam-installer` (proprietary, so make it opt-in in the installer). Ship one ISO that handles NVIDIA/AMD/Intel, as Nobara 44 does.
12. **Rollback that people trust:** use Btrfs + Snapper (automatic snapshots around updates) with a simple Timeshift-like "restore point" UI. Pika Backup / Déjà Dup handle personal-file backups.
13. **AI stack fully local by default:** Ollama shipped with `OLLAMA_NO_CLOUD=1`, llama.cpp underneath, whisper.cpp for voice input, Piper for voice output, and a native RIVEN chat app (Alpaca is a good UX reference). Do **not** bundle LM Studio. Do **not** rebrand Open WebUI.
14. **Installer and store:** Calamares (now on Codeberg) for a branded installer; **KDE Discover** as the store with curated RIVEN categories (Bazaar is the reference for a good curated Flathub front page).
15. **Icons:** start from **Papirus** (GPL-3.0, in Debian, best app coverage) with RIVEN folder colors. Keep the RIVEN logo in a separate brand package. Avoid WhiteSur and Fluent as the base identity.

### Licensing and trademark traps (summary)

| Trap | Why it matters | What to do |
|---|---|---|
| **Tor trademark** | A modified Tor Browser may not use "Tor" in its name, title or tagline, or use the onion logo (policy of 1 Feb 2025) | Ship it unmodified via torbrowser-launcher, or pick a totally distinct name + disclaimer + ask Tor Project |
| **Firefox/Mozilla trademarks** | The Tor Browser LICENSE says no rights to Mozilla/Firefox marks are granted | Do not use "Firefox" in a RIVEN browser name or icon |
| **Kali / Parrot branding** | OffSec forbids modifying or combining its marks; Parrot has filed trademarks | Copy ideas only. No dragon, no parrot, no `kali-`/`parrot-` names or wallpapers |
| **Open WebUI license** | Custom license; removing or changing "Open WebUI" branding is a license breach above 50 users | Ship unmodified with its name, or don't ship it |
| **LM Studio** | Closed-source app under Terms of Service | Don't bundle; at most mention it as a third-party option |
| **Piper** | The maintained version is GPL-3.0 (not MIT any more); voices have separate licenses | Fine for RIVEN, but check each voice's license before shipping it |
| **GPL icon packs and GPL dotfiles** | Changes stay GPL; credit required | Keep RIVEN brand art in a separately licensed package; credit GPL sources |
| **Look-alike themes (WhiteSur, Fluent)** | Imitate Apple/Microsoft designs | Avoid as the RIVEN identity |
| **Steam / Proton** | Steam is proprietary; Proton bundles many licenses | Make Steam an opt-in install; keep Proton license files intact |
| **Portmaster paid tiers, Ollama cloud** | Features that phone home or cost money | Enable only local features by default; label any cloud feature clearly |

---

## Unverified or open items

- Klassy and Krohnkite on Debian 13's Plasma 6.3.6 (needs a test VM).
- Licenses for fuzzel, wofi, dunst, rofi, Mission Center, Pika Backup, Déjà Dup and Calamares: my automated check could not confirm them; the values given are the commonly stated ones.
- Kali 2026.4 (reported by press, not on kali.org's release list at time of reading); full Kali EULA text on replacing branding.
- Whether Parrot publishes a trademark policy; Mullvad Browser's own trademark terms.
- Exact Tor Project wording about modified browsers harming anonymity, and whether a description like "based on Tor Browser" is acceptable. Ask the Tor Project directly before any public release.
