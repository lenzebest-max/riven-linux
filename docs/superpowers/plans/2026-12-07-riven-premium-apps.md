# RIVEN premium round (Leviathan logo, RIVEN apps, Windows-apps Store) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the Leviathan logo (violet) everywhere, present proven Linux apps as RIVEN apps (names, icons, look, defaults), and add a curated "Windows apps" catalog to the Store.

**Architecture:** Brand files in `assets/branding/` feed every surface through `desktop/assets/generate.sh` (Plymouth, SDDM, icons) and `ui/RivenMark.qml` (shell). App "wrappers" are RIVEN `.desktop` entries + a wrap map in the shell's `AppModel` (so dock/launcher/search show RIVEN names/icons for the real app's windows) + once-per-account config seeds. The Store reads a JSON catalog shipped in the package.

**Tech Stack:** Debian 13 packaging (dh, `*.install`), Qt 6.8 C++/QML (riven-shell, rivencore_test), Node (icon/brand generators), Python unittest (data tests), Flathub API v2.

**Spec:** `docs/superpowers/specs/2026-12-07-riven-premium-apps-design.md`

## Global Constraints
- Logo = `riven-concepts/brand/logos-v3/A2-leviathan.svg`, coloured Royal Violet #713BDE (fills) / Lavender #A879FF (on dark, small sizes); must render at 16 px and 512 px; single path, `fill-rule="evenodd"` (artwork test requires it).
- Wrapped names exactly: Notepad, File Explorer, Photos, Paint, Calculator, Snipping Tool, Media Player, PDF Reader, Archive, Code Editor, Camera, Phone Link, Remote Desktop, Disk Management, Disk Usage, Character Map (Terminal, Browser, Weather, Music, Clock keep their current names).
- Real app keeps its own name/licence in Help → About; nothing Microsoft-owned (icons, logos, fonts) is used.
- Seeds apply once per account and never overwrite user changes.
- Store: closed-source apps that collect data show "This app sends data to its maker."; no app without a Linux version is listed as installable.
- No word "orbit" in shipped files; new scripts in the exec list of `install-extra.sh`; every new file in a `*.install`.
- Len: little testing. Per task: its unit/data test + compile; one all-smoke at the end; one build; short VM check; stick.

## Review Focus
- User already customised KWrite/Dolphin before an update → seeds must not overwrite (test in Task 4).
- Two windows of the same wrapped app, or the real app started from a terminal → dock still shows "File Explorer" with the RIVEN icon (test in Task 2).
- A Flathub id in the catalog that no longer exists → build-time check fails loudly, Store hides the entry (Task 5).
- Logo at 16 px on the dock/tray and in Plymouth on a 3440x1440 screen → crisp, centred, not clipped (Task 1 render check).
- Very long app names / Windows names in the Store grid → elide, never overlap (Task 5 screenshot).

---

### Task 1: Leviathan logo everywhere

**Files:**
- Modify: `assets/branding/riven-mark.svg`, `riven-mark-small.svg`, `riven-app-icon.svg`, `riven-wordmark.svg` (lockup: leviathan + RIVEN), `riven-concepts/brand/logos/*` copies, `assets/branding/ascii/*` (terminal/fastfetch banner), `desktop/riven-shell/ui/RivenMark.qml` (path data), `desktop/assets/plymouth/riven.script` only if sizes change
- Test: `tests/brand/artwork-test.sh`

**Interfaces:** Produces the four brand SVGs above (same filenames, so `generate.sh`, SDDM, Calamares branding and Plymouth pick them up unchanged).

- [ ] Flatten A2-leviathan (it uses masks) into ONE evenodd path at viewBox 0 0 96 96 for `riven-mark.svg`; `riven-mark-small.svg` = same with thickened spines for ≤24 px; app icon = mark in Lavender on a #171722 tile; wordmark = mark + "RIVEN" outlined.
- [ ] Update `RivenMark.qml` to draw the new path (keep its API: color, trace, rivenAngle, pulse, small).
- [ ] Update `artwork-test.sh` expectations (small_icon cmp path) and run it: `MSYS_NO_PATHCONV=1 wsl -d kali-linux -u root -- bash tests/brand/artwork-test.sh` → all ok.
- [ ] Render check (one): mark at 16/32/512 + Plymouth frame PNG via rsvg; look at it.

### Task 2: Wrap map in the shell (names/icons for real apps)

**Files:**
- Create: `desktop/rootfs/usr/share/riven/apps/wrappers.json` — `[{ "id": "org.riven.notepad", "name": "Notepad", "wraps": "org.kde.kwrite", "icon": "riven-notepad", "keywords": ["text","txt","notepad"] }, …]` one entry per wrapped name in Global Constraints
- Create: `desktop/rootfs/usr/share/applications/org.riven.<app>.desktop` per entry (Exec = the real app's Exec, `StartupWMClass` = real app id, `X-RIVEN-Wraps=<real id>`)
- Modify: `desktop/riven-shell/src/core/apps.{h,cpp}` — load wrappers.json; hide the wrapped originals from grid/search; `AppModel::resolve(QString appId)` maps a window's app id (e.g. `org.kde.dolphin`) to the wrapper entry
- Test: `desktop/riven-shell/tests/rivencore_test.cpp`

**Interfaces:** Produces `AppModel::resolve(const QString &appId) -> QVariantMap {id,name,icon}` used by Dock/Launcher for running windows.

- [ ] Failing tests: `resolve("org.kde.dolphin").name == "File Explorer"`, `.icon == "riven-explorer"`; search "notepad" returns org.riven.notepad and NOT org.kde.kwrite; two windows of org.kde.dolphin → one dock key "File Explorer".
- [ ] Implement; run rivencore tests (sdk-run all-smoke) → PASS.
- [ ] Packaging: new files in `riven-session.install`.

### Task 3: RIVEN app icon family

**Files:**
- Create: `desktop/assets/gen-app-icons.mjs` (reads `riven-concepts/shared/icons.js` line icons + a colour per app) → `usr/share/icons/hicolor/scalable/apps/riven-<app>.svg`; called from `generate.sh`
- Test: `tests/brand/artwork-test.sh` (every `icon` in wrappers.json exists after generate)

- [ ] Style: dark #171722 tile (square; follows rounded-corners only via theme, so tiles stay square), app glyph in the app's colour, 1 px lighter top edge; legible at 16 px.
- [ ] Add the check, run artwork test → ok.

### Task 4: App defaults and one look

**Files:**
- Create/modify seeds in `desktop/rootfs/etc/xdg/`: `kwriterc` (tabs, word wrap on, line numbers off, Inter 11), `katerc`, `dolphinrc` (tabs, details pane on, previews on, breadcrumb, "Home" = Quick access), `gwenviewrc`, `spectaclerc` + shortcut Win+Shift+S (add to `usr/share/riven/shortcuts/kwin-windows.ini`), `okularrc`, `kcalcrc`; Dolphin Quick access places seed (`user-places.xbel` written once by `riven-session` if absent)
- GTK look: `etc/gtk-3.0/settings.ini`, `etc/gtk-4.0/settings.ini` (dark, Inter), GTK theme for Flatpak apps (builder picks adw-gtk3 via Debian or Flathub `org.gtk.Gtk3theme.adw-gtk3` + `flatpak override --env=GTK_THEME`), RIVEN accent CSS for libadwaita (`gtk-4.0/gtk.css` seeded once)
- Test: `tests/desktop/test_app_seeds.py`

- [ ] Failing tests: each seed parses as INI; required keys present; `riven-session` seeding of `user-places.xbel` skips when the file exists (run the seeding function on a temp HOME twice, second run changes nothing; pre-existing file untouched).
- [ ] Implement; `python3 -m pytest -q tests/desktop/test_app_seeds.py` → PASS.

### Task 5: Store "Windows apps" catalog

**Files:**
- Create: `desktop/store/windows-apps.json` (~150: `{ "windows": "Discord", "id": "com.discordapp.Discord", "source": "flathub", "category": "Social", "sendsData": true }`), `desktop/store/not-on-linux.json` (~30: `{ "windows": "Microsoft Office", "try": ["org.libreoffice.LibreOffice","org.onlyoffice.desktopeditors"] }`)
- Create: `desktop/store/check-catalog.mjs` (each Flathub id exists via `https://flathub.org/api/v2/appstream/<id>`; exits non-zero listing missing ids)
- Modify: `desktop/riven-shell/control/StoreWindow.qml` — Home row "Windows apps" + rail section, "Also on Windows" badge, "This app sends data to its maker." note on app page, "Not on Linux" search hits with alternatives; packaged to `/usr/share/riven/store/`
- Modify: `PRIVACY_CHARTER.md` (one line on listed data-collecting apps)
- Test: `tests/store/test_catalog.py`

- [ ] Failing tests: JSON loads; ids unique; every entry has windows/id/source/category/sendsData; Discord, Spotify, Steam, Zoom have sendsData true; every `try` id exists in windows-apps.json or is a Debian package name.
- [ ] Implement catalog + check script; run `node desktop/store/check-catalog.mjs` → 0 missing.
- [ ] Store UI; one Store screenshot via shots-run.sh (store) at 1920x1080 → look.

### Task 6: Finish

- [ ] One all-smoke + `pytest tests` + brand test → PASS.
- [ ] CHANGELOG (dev4 section), `docs/RIVEN_FEATURES.md`.
- [ ] Build (`finish-build.sh`), VM desktop check, write the stick (continueriven.md §6.8).
