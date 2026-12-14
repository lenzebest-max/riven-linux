# Building a RIVEN concept on the shared engine

Every concept is a standalone page `concepts/<id>.html` with its own folder
`concepts/<id>/` (`<id>.css`, `<id>.js`). The shared engine supplies the window manager,
apps, simulated system data and helpers; a concept supplies the **shell** (boot, login,
panels, launcher, notifications, quick settings, desktop, customization) and a full
**visual identity** (fonts, colours, shapes, motion) by overriding CSS variables and
selectors. **Do not edit anything in `shared/`, `brand/` or `fonts/`.** Concept E
(`concepts/e-prime.*`) is the reference implementation: read it first.

## Page skeleton

```html
<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RIVEN <Name> · Concept X</title>
<link rel="icon" href="../brand/logos/variations/riven-<mark>-icon.svg">
<link rel="stylesheet" href="../shared/fonts.css">
<link rel="stylesheet" href="../shared/core.css">
<link rel="stylesheet" href="<id>/<id>.css">
</head><body>
  ...your shell containers, including a window layer element and a toast host...
<script src="../shared/brand.js"></script>
<script src="../shared/icons.js"></script>
<script src="../shared/core.js"></script>
<script src="../shared/apps-system.js"></script>
<script src="../shared/apps-riven.js"></script>
<script src="<id>/<id>.js"></script>
</body></html>
```
Plain scripts only (no ES modules: pages must work from `file://`). No CDN, no network.

## Engine API (window.Riven = R)

**Init:** `R.init({...})` once, before using anything else:
`id` (storage key), `name`, `mark` (`fault|prompt|facet|vector|shard|gate`), `appNav`
(`'sidebar'` or `'top'`: how app sections render), `terminalPrompt` (`'riven'|'powerline'|'minimal'`),
`sessionName` (shown in About/rivenfetch), `defaultAccent`, `defaultWallpaper`
(`flow|fault|nocturne|silk|prism|veil` or an id from `extraWallpapers` `[{id,name,note,css}]`),
`layer` (element windows are appended to; position:absolute container), `toastHost` (element
or null if you render toasts yourself via `R.on('toast')`), `workArea()` → `{x,y,w,h}` inside the
layer that windows may use (exclude your panels), `wm: {mode:'float'|'tile', gaps, controls:'right'|'left',
controlStyle:'icons'|'dots'|'bars'|'text', snap:true}`, `desktopOptions: [{id,label,type:'seg'|'switch',
options:[[value,label]],value,icon,desc}]` (shown in Settings → Desktop & panels; values via
`R.pref(id)`, changes via `R.setPref(id,v)` + `R.on('pref', (k,v)=>…)`; also mirrored as
`data-p-<id>` attributes on `<html>`), `shortcuts: [['Alt + Space','Open launcher'],…]`,
`onKey(e)` (return `false` to swallow a key).

**State/theme:** `R.setAccent(hex)`, `R.accents` (8 presets), `R.setWallpaper(id)`,
`R.wallpaperList()`, CSS var `--wallpaper` (use as `background: var(--wallpaper) center/cover`),
`R.state.accent/.wallpaper/.volume/.brightness/.dnd/.user/.notifications`, `R.setLevel('volume'|'brightness', n)`,
prefs `motion|transparency|density|textScale|contrast|nightLight` (all handled by core.css).
Events: `accent, wallpaper, pref, wins, focus, open, close, workspace, wmmode, overview, toast,
notifications, toggle, toggles, tick (1 s, system telemetry), clock (15 s), escape, fs`.

**Windows:** `R.wm.open(appId, {args, forceNew, maximized})`, `.close(w)`, `.focus(w)`,
`.minimize(w, bool)`, `.toggleMax(w, bool)`, `.snapTo(w,'left'|'right'|'tl'|'tr'|'bl'|'br'|'top')`,
`.cycle(±1)`, `.setMode('float'|'tile')`, `.relayout()`, `.promote(w)`, `.setWorkspace(1..4)`,
`.moveToWorkspace(w,n)`, `.overview(bool)`, `.wins` (array: `{id,appId,app,el,ws,min,max,title()}`),
`.focused`, `.workspace`, `.mode`. Window DOM: `.rv-win > .rv-titlebar(.rv-tb-id .rv-tb-title,
.rv-tb-ctrls .rv-wc) + .rv-win-body`; classes `.rv-focused .rv-max .rv-min .rv-tiled`.

**Apps** (`R.apps`, `R.appList(group)`; groups `riven|everyday|system`): settings, files, editor,
viewer, terminal, browser, monitor, updates, apphub, gaming, ai, privacy, security, command,
netscope, migration, vms, drivers, doctor, backup, transfer. Each has `name, icon, desc, group`.

**Shell data:** `R.search(q)` → `[{type,title,sub,icon,run()}]` (apps, settings, files,
`=2+2` calc, `>cmd` terminal, web); `R.toggles` + `R.toggle(id)` + `R.tog(id)` (wifi, bluetooth,
dnd, night, firewall, tor, vpn, gamemode, airplane, mic); `R.notify({app,icon,title,body,actions,urgency})`,
`R.dismiss(id)`, `R.clearNotifications()`, `R.sim(text)` (transient "Simulated" toast); `R.sys`
(cpuTotal, cpu[16], mem, memTotal, gpu, vram, temp, netDown/netUp (KB/s), battery, uptime,
hist.{cpu,mem,gpu,down,up,disk}, hw.{cpu,gpu,ram,disk}); `R.fs` (in-page file system:
`list, get, write, mkdir, remove, rename, home`); `R.openPath(path)`; `R.time()`, `R.date()`, `R.ago(t)`.

**Helpers:** `icon(name, size)` (see `shared/icons.js` for names), `RivenBrand.mark(id,{size,small})`,
`RivenBrand.wordmarkSvg(height)`, `R.ui.switch(on, attrs)`, `R.ui.seg(opts, val, attrs)` (both fire a
bubbling `rv-change` event with `detail.value`), `R.ui.menu(x,y,[{label,icon,hint,run}|'-'])`,
`R.ui.spark(canvas, data, {max,color,fill,grid})`, `R.ui.bars(canvas, data)`, `R.ui.art(seed, title)`
(generated cover art), `R.ui.ring(pct,label,size)`, `R.ui.sim` (the "Simulated" tag HTML), `R.esc()`, `R.el(html)`.

## Shell requirements (every concept)

Boot splash (skippable) → login screen (any password; session picker Plasma/Hyprland) →
desktop with: window layer, panel(s)/bar, application launcher with search (uses `R.search`,
keyboard arrows + Enter), notification centre (list, dismiss, clear, focus/DND), quick settings
(toggles + volume/brightness), desktop customization (wallpaper, accent, layout options; live),
workspace switching, window list/task switching, desktop right-click menu, lock (`R.lock = fn`
recommended), keyboard shortcuts (Alt-based: the Windows key is taken by the host OS).
URL parameters for testing: `?skip` (straight to desktop), `?login` (login screen only),
`?open=app1,app2`, `?ui=launcher|quick|notifications|customize`.
Show a small "Concept X · Prototype" tag somewhere unobtrusive.

## Honesty rules

The prototype must never claim to act on the real computer. Anything that would install, scan,
update, connect or change hardware is a demonstration: use `R.sim()` or the `R.ui.sim` tag.
Real-world software may be named (Steam, Wireshark, Ollama…) but never with their logos.
Never call RIVEN's own browser "Tor" anything (Tor Project brand policy); use "Onion window".
