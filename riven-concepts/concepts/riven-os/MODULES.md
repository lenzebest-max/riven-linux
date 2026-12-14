# RIVEN OS Preview: module contract

`concepts/riven-os.html` is a clickable, non-functional replica of the real RIVEN shell
(`desktop/riven-shell/`, Qt/QML) as it looks now. It runs on the shared engine (`shared/`,
read `shared/CONCEPT_GUIDE.md` for the engine API) plus one **base** and five **modules**.
Each module is owned by one agent and lives in exactly one JS + one CSS file.

Published form: `node os-preview/bundle.mjs` inlines everything into `os-preview/index.html`
(one file, no requests). Re-run it after changing anything.

Test URLs (open `concepts/riven-os.html` or `os-preview/index.html`):
`#desktop` (skip boot + login), `#login`, `#lock`, `?open=terminal,files`, `?ui=launcher|quick|notif|custom|clip`
(query and hash combine: `?open=control#desktop`). One screenshot is enough; Len hates long test loops:

```
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --window-size=1920,1080 --virtual-time-budget=4000 --screenshot=<scratch>\shot.png "file:///C:/Users/Len/Desktop/Orbit%20linux/riven-concepts/os-preview/index.html?open=terminal#desktop"
```

## Rules (all modules)

1. **Own files only.** Edit only your module's `.js` and `.css`. Never edit `shared/`, `brand/`, `fonts/`,
   `base.js`, `base.css`, `riven-os.html` or another module's files. If you need something from base
   (a token, helper, hook, container), say so in your report instead of editing it.
2. **Tokens from base.css.** Use the `--ro-*` variables (they equal `desktop/riven-shell/ui/Theme.qml`).
   No new hard-coded palette colours; derive from tokens (`rgba(255,255,255,.06)` hovers are fine,
   as Theme.qml does the same).
3. **Square corners by default.** Radii come only from `--ro-radius-control/card/panel` (0 unless the
   user turns on "Rounded corners"). The cut corner is the RIVEN signature: chamfer on the top-right of
   primary surfaces (`.ro-chamfer`, `--ro-cut`; 12 px on the dock island, 22 px default, 26 px launcher).
4. **Motion:** `--ro-fast/base/riven/slow/cinematic` (70/120/170/240/700 ms) with `--ro-ease`
   (`cubic-bezier(.16,1,.3,1)`). In JS use `RO.ms('riven')`.
5. **Fonts:** `--ro-font-display` (Space Grotesk), `--ro-font-ui` (Inter), `--ro-font-mono` (JetBrains Mono).
6. **Prefix** every class you add with `ro-` (engine classes are `rv-`). Scope CSS for engine DOM you
   restyle (e.g. `.ro-control .rv-side`) so it cannot leak into another module.
7. **Non-functional, honest:** nothing pretends to act on the real computer. Use `R.sim(text)` for actions
   the preview does not do. No "Concept / Prototype" tags (this is a preview of the real OS).
8. **Copy the real shell.** Read the QML sources listed for your module and reproduce layout, sizes,
   copy text and behaviour. Plain scripts only (no ES modules, no CDN, no network).

## Base (`base.js`, `base.css`): shared, do not edit

| API | What it does |
|---|---|
| `RO.register(name, fn)` | Called at script load. `fn(RO, R)` runs after `R.init`, in `RO.order`: `desktop-lock, apps, control-store, panels, launcher-dock`. |
| `RO.addOptions([...])`, `RO.addShortcuts([...])`, `RO.cfg.<key>` | Call at **script load** (outside `register`) to add Settings → Desktop options, shortcuts, or patch the `R.init` config (e.g. `RO.cfg.extraWallpapers`). |
| `R.on('ro:desktop')` | Desktop shown for the first time: build your surfaces here. Also `ro:mounted`, `ro:lock`, `ro:unlock`, `ro:env` (environment changed), `ro:pop` (name, open). |
| `RO.pop.register(name, el, draw, {focus})`, `.toggle(name, force)`, `.close`, `.closeAll`, `.isOpen`, `.redraw` | Popover manager: opening one closes the others; Esc / outside click closes all. Popovers carry `.ro-pop` (open = `.on`). Names in use: `launcher`, `quick`, `notif`, `custom`, `clip`. |
| `RO.key('alt+x', fn)` | Alt shortcuts (`alt+space`, `alt+a`, …). Base already handles `alt+1..4`, `alt+w`, `alt+t`, Alt+arrows. |
| `RO.glass({chamfer, elevation 0-3, cut, raised, glint, cls})` | Attribute string for a Glass surface (`ui/Glass.qml`): `<div ${RO.glass({chamfer:true, elevation:2})}>`. CSS classes: `.ro-glass`, `.ro-e0..3`, `.ro-chamfer`, `.ro-glass-raised`, `.ro-no-glint`. clip-path clips shadows and overflow: put a shadow on a `.ro-shadow-wrap` parent. |
| `RO.icon(name, size, cls)` | RIVEN line icons (same set the shell draws, `shared/icons.js` = `src/core/lineicons.h`). |
| `RO.mark(size)` | The RIVEN logo, the Leviathan (`RivenBrand.marks.leviathan` = `assets/branding/riven-mark*.svg`). |
| `RO.ENVS`, `RO.env`, `RO.pins()`, `RO.setEnv(id)` | Environments (dock modes) from `settings.cpp`: Daily, Work, Gaming, Cybersecurity, Creator, Developer. They change dock pins only. |
| `RO.insets` | `{top,right,bottom,left}` px kept free for panels; the engine work area (maximise, tile, snap) uses it. |
| `RO.desk`, `RO.lock()`, `RO.startDesktop()`, `RO.boot`, `RO.showLogin` | Start sequence; `RO.boot(next)` and `RO.showLogin(onSignedIn)` are provided by desktop-lock. |
| `RO.asset(file, fallback)` | data: URI of a bundled asset (wallpapers) in `os-preview/index.html`. |

Engine (`window.Riven = R`): windows `R.wm.*`, apps `R.app(def)` / `R.apps`, `R.search`, toggles,
`R.notify`, `R.sim`, `R.sys`, `R.fs`, `R.ui.menu/switch/seg/spark/art`, prefs `R.pref/R.setPref`. See
`shared/CONCEPT_GUIDE.md`.

## Modules

### 1. `launcher-dock` (`launcher-dock.js`, `launcher-dock.css`)
Dock islands `[R · mode pill · pinned + running apps]  [now playing · workspaces · tray · clock]`,
tray icons, clock + notification badge, mode (environment) pill and menu, dock options (position,
style), and the launcher: Win-key search bar + full start menu.
- Real sources: `qml/Dock.qml`, `qml/DockButton.qml`, `qml/DockWeather.qml`, `qml/Launcher.qml`, `src/core/search.cpp`, `src/launcherextras.cpp`.
- Owns DOM: `.ro-panel`, `.ro-launcher` (popover `launcher`); classes `.ro-dock-left`, `.ro-dock-bar` on `#ro-desktop`; `RO.insets`.
- Opens other modules' popovers by name (`RO.pop.toggle('quick'|'notif'|'custom')`), never draws them.
- Known gap: the chamfer clip-path on the dock island clips the app tooltips; the real dock draws them above.

### 2. `panels` (`panels.js`, `panels.css`)
Quick Settings, notification center, notification popups (toasts), volume/brightness OSD,
clipboard + emoji picker, snap layouts, the desktop customise popover and right-click menus.
- Real sources: `qml/QuickSettings.qml`, `qml/NotificationCenter.qml`, `qml/NotificationCard.qml`, `qml/NotificationPopups.qml`, `qml/OsdOverlay.qml`, `qml/Clipboard.qml` (+ `emojidata.js`), `qml/SnapLayouts.qml`, `ui/RivenMenu.qml`, `ui/Toggle.qml`, `ui/RivenSlider.qml`.
- Owns DOM: `.ro-quick`, `.ro-notif`, `.ro-custom`, `.ro-clip` (popovers `quick`, `notif`, `custom`, `clip`), `.ro-snap`, `.ro-osd`, `#ro-toasts` (engine toasts, `.rv-toast`), engine menus `.rv-menu`, the desktop `contextmenu` handler. `RO.snapLayouts(show)` hook for snap layouts.
- Toasts: engine renders them into `#ro-toasts`; to draw your own, set `RO.cfg.toastHost = null` at load and listen to `R.on('toast')`.

### 3. `desktop-lock` (`desktop-lock.js`, `desktop-lock.css`)
Wallpaper (default static `riven-flow`, plus the living version), weather ambient / snow layer,
desktop widgets + widget gallery + per-widget edit bar, desktop icons, login and lock screens, boot.
- Real sources: `qml/Background.qml`, `ui/LivingWallpaper.qml`, `shaders/living.frag`, `qml/Ambient.qml`, `qml/Effects.qml`, `qml/Fireflies.qml`, `qml/DesktopWidgets.qml`, `qml/weathercodes.js`, `src/main.cpp`.
- Owns DOM: `#ro-boot`, `#ro-login`, `.ro-wall`, `.ro-live`, `.ro-ambient`, `.ro-widgets`, `.ro-icons`; provides `RO.boot` and `RO.showLogin`.
- Defaults as on RIVEN: widgets off (added via right-click > Widgets…), no desktop icons.

### 4. `control-store` (`control-store.js`, `control-store.css`)
The Control Center window (search, sidebar sections and pages, every page) and the Store window
(Home / Apps / Games / Add-ons / Library, app pages).
- Real sources: `control/Main.qml`, `control/*Page.qml`, `control/Card.qml`, `HeroCard.qml`, `SettingRow.qml`, `PillButton.qml`, `SwitchControl.qml`, `control/StoreWindow.qml`, `src/control/*.cpp` (data).
- Owns: apps `control` and `store` (`R.app` ids), everything inside `.ro-control` / `.ro-store` window bodies. `RO.control.PAGES` / `SECTIONS` hold the real sidebar.
- Phase 1 state: both wrap the engine Settings / AppHub renderers. Replace `render(win)`. Other modules open pages with `R.wm.open('control', { args: { page: 'appearance' } })`; keep supporting `args.page` (and `win.onArgs` for an already open window).

### 5. `apps` (`apps.js`, `apps.css`)
Window frame (KDE Breeze, square titlebars, as RIVEN ships it) and the apps: Konsole with the RIVEN
neon profile, Neon Terminal, Dolphin, LibreWolf, KWrite, Gwenview, KDE Weather, Clock, Music and the
"Install RIVEN" installer.
- Real sources: `apps/clock/Main.qml`, `apps/music/Main.qml`, Konsole profile / colour scheme and Breeze decoration settings in the repo (search `riven-neon`, `RivenMidnightViolet.colors` in `brand/palette/`).
- Owns: the window chrome (`.rv-win`, `.rv-titlebar`, `.rv-wc`, …) and every app body except Control Center / Store. App ids stay the engine ones (`files`=Dolphin, `terminal`=Konsole, `browser`=LibreWolf, `editor`=KWrite, `viewer`=Gwenview) plus `neonterm`, `weather`, `clock`, `music`, `installer`. Windows carry `.ro-<app>` classes (`.ro-konsole`, `.ro-dolphin`, `.ro-neon`, …) for scoping.
- Engine apps set their own titles (e.g. "Files — Home"): re-title via `win.setTitle()` in a wrapped `render`.
