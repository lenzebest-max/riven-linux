# RIVEN premium round: apps as RIVEN apps, Store, logo (design)

Date: 2026-12-07 · Owner: Len · Status: draft for approval

## Intent (the why)
RIVEN is for other people, not just Len. It must look and feel premium, "like years of work went into it":
every app a new user opens should look like part of one product. Len's words: "all apps in the App Store
that are in Windows (except the ones that don't run on Linux), more apps like Notepad, make File Explorer
nicer", "way more hacking/cybersecurity", "more fun little add-ons", and a new logo: "like Kali, fierce and
classic Linux" (the 20 earlier logo concepts are rejected).

## Approach (Len's pick: B + RIVEN wrappers)
Considered: A) RIVEN writes its own apps (unique, but slow and risky: a home-made file manager can lose files);
B) best existing Linux apps, restyled; C) a mix. **Len picked B, with RIVEN wrappers**: proven apps
underneath, but each one presented as a RIVEN app (RIVEN name, icon, look, defaults), so the user sees one
product. No home-made replacements of things that already work.

## Goals
1. **Every everyday app is a RIVEN app** (wrapper): a Windows-familiar name in menus/search/dock, an icon from
   one consistent RIVEN icon family, RIVEN colours (dark, violet accent) and RIVEN defaults (toolbar, sidebar,
   font, tabs) on first start. Mapping (proposal, the builder may swap an app for a better one):

   | Shown as | Real app (Debian 13) | Notes |
   |---|---|---|
   | Notepad | KWrite | tabs, word wrap on, line numbers off, JetBrains Mono option |
   | File Explorer | Dolphin | Home with Quick access (Desktop, Documents, Downloads, Pictures, Music, Videos), details pane, tabs, breadcrumb, previews, Windows-like shortcuts |
   | Photos | Gwenview | |
   | Paint | KolourPaint | |
   | Calculator | KCalc (or Qalculate!) | |
   | Snipping Tool | Spectacle | Win+Shift+S |
   | Media Player | Haruna | |
   | Music | RIVEN Music (own) | already RIVEN |
   | Clock | RIVEN Clock (own) | already RIVEN |
   | Weather | KDE Weather | |
   | PDF Reader | Okular | |
   | Archive (Zip) | Ark | |
   | Terminal | Konsole (RIVEN profile) | already themed |
   | Code editor | Kate | |
   | Camera, Phone Link, Remote Desktop, Disk Management, Disk usage, Character Map | Kamoso, KDE Connect, KRDC, Partition Manager, Filelight, KCharSelect | |
   | Browser | LibreWolf | already |
   The real app stays reachable and credited (Help → About keeps its name and licence).
2. **Store: "Windows apps" catalog.** A curated collection in the Store of the popular Windows / Microsoft
   Store apps that have a Linux version (Flathub or Debian), e.g. Discord, Spotify, Steam, OBS Studio, VLC,
   Zoom, Telegram, Signal, GIMP, Blender, VS Code (Flathub), Audacity, Krita, Obsidian, Bitwarden, Minecraft
   launcher (Prism/official), Thunderbird… Each shows "Also on Windows". Apps without a Linux version are not
   listed (no fake entries); where useful the Store shows "Not on Linux — try X instead".
3. **One look for all apps:** Qt/KDE apps through RIVEN's colour scheme + Breeze tuned to RIVEN; GTK apps
   (Flatpak and Debian) through adw-gtk3-dark with the RIVEN accent; Flatpak apps get the same theme via
   overrides. Fonts: Inter UI, JetBrains Mono for code.
4. **New logo** (separate track, starts now): a fierce, classic Linux mark in the spirit of Kali's dragon /
   Tux / Arch — a bold single-colour silhouette (a creature or emblem) that works at 16 px and 512 px, on dark
   and light. Round 3: ~8 strong options on one page, Len picks, then it replaces the mark everywhere
   (boot, login, launcher, about, Store, icons, wallpaper).

## Later rounds (agreed order, each its own design)
3. Cyber Lab (more hacking/cybersecurity). 4. Fun add-ons.

## Non-goals
- Writing our own file manager, editor or image viewer.
- Windows look-alike assets: no Microsoft icons, logos or fonts; "Notepad"/"File Explorer" are used as plain
  descriptive names only.
- Listing apps that don't run on Linux as if they did.

## Anti-goals (failure even if it works)
- Anything that looks half-finished or inconsistent (one app light, one dark; mixed icon styles).
- Text that overlaps or runs off-screen (Len's top complaint).
- Breaking the real apps (wrappers must not hide features or lose settings the user changed).

## Constraints
- Debian 13 packages + Flathub; KDE Plasma 6.3 stack; RIVEN shell (QML) + Control Center already exist.
- Seeds are applied once per account and never overwrite what the user changed (same rule as the terminal).
- Len wants fast delivery with little testing: one build, short VM check, then the USB stick.

## Decisions after the builder check
- **Build:** the dev3 areas listed as half-done in continueriven.md §5 were finished and are on the stick
  (2026-12-07). This round starts clean and goes into the next build.
- **Reach of the icon family and the "one look" (lead's call):** all apps RIVEN ships (Debian/KDE, table above)
  get RIVEN icons and the RIVEN look. Store-installed brand apps (Discord, Spotify, VS Code…) keep their own
  icon and brand inside, as on Windows; only their GTK/Qt toolkit follows the RIVEN theme where it can.
- **Icons vs logo (lead's call):** the icon family is its own style (RIVEN line glyph on a dark tile with the
  app's colour) and does not wait for the logo; the logo only replaces RIVEN's own marks.
- **Catalog size (lead's call):** ~150 hand-curated entries kept as data (`desktop/store/windows-apps.json`:
  Windows name, Flathub/Debian id, category), checked against Flathub's API at build time.
- **"Not on Linux — try X" (lead's call):** a short list (~30) for the best-known Windows-only apps
  (Microsoft Office → LibreOffice/OnlyOffice, Photoshop → GIMP/Krita/Photopea, Premiere → Kdenlive,
  Roblox Studio → none, iTunes → RIVEN Music…).
- **Closed-source apps that collect data (Discord, Spotify, Zoom, Steam…):** Len: listed like on Windows,
  with a small "This app sends data to its maker" note on the app page (PRIVACY_CHARTER gets a line).
- **Status:** approved by Len 2026-12-07, order: logo round first (Len picks), then the apps work.

## Left to the builder
Exact app choice per row where noted, the wrapper mechanism (desktop-file overrides + per-app config seeds +
window-class → RIVEN name/icon mapping in the shell), icon production method, and the Store catalog data format.
