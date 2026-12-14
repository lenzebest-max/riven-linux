/* RIVEN OS Preview · base. A clickable, non-functional replica of the real RIVEN shell
   (desktop/riven-shell). This file owns: engine init, the module registry and mount order,
   shared state (environments = dock modes), the popover manager, Alt-key routing, the
   Glass/icon helpers and the start sequence (boot -> login -> desktop).
   Modules live next to it (one JS + one CSS each) and only touch their own files: MODULES.md. */
(function () {
  'use strict';
  const R = window.Riven, $ = R.$;
  const Q = new URLSearchParams(location.search);
  const HASH = location.hash.replace(/^#/, '').toLowerCase();

  // ------------------------------------------------------------------ registry
  const RO = window.RO = {
    modules: {},
    // mount order: desktop first (wallpaper under everything), the dock last (it reads app names)
    order: ['desktop-lock', 'apps', 'control-store', 'panels', 'launcher-dock'],
    register(name, fn) { RO.modules[name] = fn; },
    // engine config that modules may patch at script-load time (before RO.start)
    cfg: {},
    options: [],      // desktopOptions (Settings -> Desktop & panels); push at load time via RO.addOptions
    shortcuts: [],
    addOptions(list) { RO.options.push(...list); },
    addShortcuts(list) { RO.shortcuts.push(...list); },
    // space the panels take away from maximised/tiled windows (px); the dock module updates it
    insets: { top: 0, right: 0, bottom: 78, left: 0 },
    started: false,
  };

  // ------------------------------------------------------------------ assets
  // The bundle (os-preview/bundle.mjs) sets window.RO_ASSETS = { 'riven-flow.svg': 'data:…' } so the page
  // makes no requests; unbundled, files load from ../brand/.
  const A = window.RO_ASSETS || {};
  RO.asset = (file, fallback) => A[file] || fallback;
  const engineWalls = R.wallpaperList;
  R.wallpaperList = () => engineWalls().map((w) => { const f = w.url && w.url.split('/').pop(); return f && A[f] ? Object.assign({}, w, { url: A[f] }) : w; });

  // ------------------------------------------------------------------ helpers
  RO.icon = (name, size, cls) => window.icon(name, size || 18, 'ro-icon' + (cls ? ' ' + cls : ''));   // RIVEN line icons (same set as the shell)
  // the Leviathan (assets/branding/riven-mark*.svg via shared/brand.js); the small drawing at 24 px and below, as the shell does
  RO.mark = (size) => RivenBrand.mark('leviathan', { size: size || 22, small: (size || 22) <= 24 });
  // Glass surface attributes: `<div ${RO.glass({ chamfer: true, elevation: 2 })}>`
  RO.glass = (o) => {
    o = o || {};
    const cls = ['ro-glass', 'ro-e' + (o.elevation != null ? o.elevation : 1)];
    if (o.chamfer) cls.push('ro-chamfer'); if (o.raised) cls.push('ro-glass-raised'); if (o.glint === false) cls.push('ro-no-glint'); if (o.cls) cls.push(o.cls);
    return `class="${cls.join(' ')}"${o.cut ? ` style="--ro-cut:${o.cut}px"` : ''}`;
  };
  RO.ms = (name) => (R.pref('motion') === 'reduced' ? 0 : { fast: 70, base: 120, riven: 170, slow: 240, cinematic: 700 }[name] || 170);

  // ------------------------------------------------------------------ environments (dock modes)
  // desktop/riven-shell/src/core/settings.cpp environments(): modes change which apps are pinned, never the look.
  RO.ENVS = {
    default: { name: 'Daily', icon: 'home', desc: 'The everyday desktop: gaming, browsing, development', pins: ['files', 'browser', 'terminal', 'editor', 'music', 'store', 'control'] },
    work: { name: 'Work', icon: 'filetext', desc: 'Documents, mail and calendar apps in the dock', pins: ['files', 'browser', 'editor', 'control'] },
    gaming: { name: 'Gaming', icon: 'gaming', desc: 'Steam, Lutris and your games in the dock', pins: ['gaming', 'browser', 'files', 'control'] },
    cyber: { name: 'Cybersecurity', icon: 'security', desc: 'Terminals, network tools and lab shortcuts', pins: ['terminal', 'netscope', 'browser', 'files', 'control'] },
    creator: { name: 'Creator', icon: 'brush', desc: 'Media and design tools up front', pins: ['files', 'viewer', 'browser', 'control'] },
    developer: { name: 'Developer', icon: 'code', desc: 'Terminals, editors, Git and containers', pins: ['terminal', 'editor', 'files', 'browser', 'control'] },
  };
  RO.env = 'default';
  RO.pins = () => RO.ENVS[RO.env].pins;
  RO.setEnv = (id) => {
    if (!RO.ENVS[id] || id === RO.env) return; RO.env = id;
    R.emit('ro:env', id);
    R.notify({ app: 'Environments', icon: RO.ENVS[id].icon, title: RO.ENVS[id].name, body: RO.ENVS[id].desc + '. Only the dock changes; every app stays installed.' });
  };

  // ------------------------------------------------------------------ popovers
  // Each module registers its own popover: RO.pop.register('quick', el, drawFn, { focus: 'input' }).
  // Opening one closes the others. Escape and a click outside close all.
  const pops = {};
  RO.pop = {
    register(name, el, draw, opts) { if (el) pops[name] = { el, draw: draw || (() => {}), opts: opts || {} }; },
    isOpen: (name) => !!(pops[name] && !pops[name].el.hidden && pops[name].el.classList.contains('on')),
    toggle(name, force) {
      const p = pops[name]; if (!p) return;
      const open = force != null ? force : !RO.pop.isOpen(name);
      Object.keys(pops).forEach((n) => { if (n !== name) RO.pop.close(n); });
      if (!open) return RO.pop.close(name);
      p.draw(); p.el.hidden = false; requestAnimationFrame(() => p.el.classList.add('on'));
      if (p.opts.focus) setTimeout(() => { const f = p.el.querySelector(p.opts.focus); if (f) f.focus(); }, 30);
      R.emit('ro:pop', name, true);
    },
    close(name) {
      const p = pops[name]; if (!p || p.el.hidden) return;
      p.el.classList.remove('on'); setTimeout(() => { if (!p.el.classList.contains('on')) p.el.hidden = true; }, RO.ms('slow'));
      R.emit('ro:pop', name, false);
    },
    closeAll() { Object.keys(pops).forEach(RO.pop.close); },
    redraw(name) { if (RO.pop.isOpen(name)) pops[name].draw(); },
  };
  R.on('escape', () => RO.pop.closeAll());
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.ro-pop, .ro-panel, .rv-menu, [data-ro-keep]')) RO.pop.closeAll(); });

  // ------------------------------------------------------------------ keys
  // RO.key('alt+space', fn). Keys: 'alt+' + e.key in lower case ('space' for the space bar).
  // The Windows key belongs to the host OS in a browser, so shortcuts are Alt-based.
  const keymap = {};
  RO.key = (combo, fn) => { keymap[combo.toLowerCase()] = fn; };
  function onKey(e) {
    if (!RO.started || RO.desk.hidden || !$('#ro-login').hidden) return;
    if (!e.altKey) return;
    const k = 'alt+' + (e.code === 'Space' ? 'space' : e.key.toLowerCase());
    if (keymap[k]) { e.preventDefault(); keymap[k](e); return false; }
    if (/^alt\+[1-4]$/.test(k)) { e.preventDefault(); R.wm.setWorkspace(+k.slice(4)); return false; }
    const f = R.wm.focused; if (!f) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); R.wm.snapTo(f, 'left'); return false; }
    if (e.key === 'ArrowRight') { e.preventDefault(); R.wm.snapTo(f, 'right'); return false; }
    if (e.key === 'ArrowUp') { e.preventDefault(); R.wm.toggleMax(f, true); return false; }
    if (e.key === 'ArrowDown') { e.preventDefault(); if (f.max) R.wm.toggleMax(f, false); else R.wm.minimize(f, true); return false; }
  }
  RO.key('alt+w', () => R.wm.overview());
  RO.key('alt+t', () => R.wm.open('terminal', { forceNew: true }));

  // ------------------------------------------------------------------ start sequence
  RO.desk = $('#ro-desktop');
  // desktop-lock provides RO.boot(next) and RO.showLogin(onSignedIn); fallbacks keep the page usable without it
  RO.boot = (next) => next();
  RO.showLogin = (done) => done();
  RO.startDesktop = function () {
    const d = RO.desk; d.hidden = false; d.classList.remove('ro-locked');
    d.classList.add('ro-enter'); setTimeout(() => d.classList.remove('ro-enter'), 900);
    if (RO.started) { R.emit('ro:unlock'); return; }
    RO.started = true;
    R.emit('ro:desktop');                       // modules build their desktop surfaces here
    if (Q.get('open')) Q.get('open').split(',').forEach((a, i) => setTimeout(() => R.wm.open(a), 120 * i));
    const ui = Q.get('ui'); if (ui) setTimeout(() => RO.pop.toggle(ui === 'notifications' ? 'notif' : ui, true), 600);
  };
  RO.lock = () => { RO.pop.closeAll(); RO.desk.classList.add('ro-locked'); R.emit('ro:lock'); RO.showLogin(RO.startDesktop); };
  R.lock = RO.lock;

  RO.start = function () {
    R.init(Object.assign({
      id: 'riven-os', name: 'RIVEN', mark: 'leviathan', appNav: 'sidebar', terminalPrompt: 'riven',
      sessionName: 'KDE Plasma 6 + RIVEN Shell',
      defaultAccent: '#713BDE', defaultWallpaper: 'flow',
      layer: $('#ro-layer'), toastHost: $('#ro-toasts'),
      workArea: () => { const r = $('#ro-layer').getBoundingClientRect(), i = RO.insets; return { x: i.left, y: i.top, w: r.width - i.left - i.right, h: r.height - i.top - i.bottom }; },
      wm: { controls: 'right', controlStyle: 'icons', gaps: 8 },
      desktopOptions: [{ id: 'rounded', label: 'Rounded corners', type: 'switch', value: false, icon: 'hex', desc: 'RIVEN is square by default; this rounds every surface.' }].concat(RO.options),
      shortcuts: [['Alt + Space', 'Search and start menu'], ['Alt + A', 'Quick Settings'], ['Alt + N', 'Notifications'], ['Alt + W', 'Overview of all windows'], ['Alt + T', 'Konsole'], ['Alt + 1…4', 'Switch workspace'], ['Alt + ←/→', 'Snap window left/right'], ['Alt + ↑', 'Maximise']].concat(RO.shortcuts),
      onKey,
    }, RO.cfg));
    RO.order.forEach((name) => { const fn = RO.modules[name]; if (!fn) return; try { fn(RO, R); } catch (err) { console.error('[riven-os] module ' + name + ' failed', err); } });
    Object.keys(RO.modules).filter((n) => !RO.order.includes(n)).forEach((n) => { try { RO.modules[n](RO, R); } catch (err) { console.error(err); } });
    R.emit('ro:mounted');
    // #desktop (or ?skip) = straight to the desktop; #login / ?login = login screen; #lock = desktop, then locked
    if (HASH === 'desktop' || Q.has('skip')) { $('#ro-boot').remove(); RO.startDesktop(); }
    else if (HASH === 'login' || Q.has('login')) { $('#ro-boot').remove(); RO.showLogin(RO.startDesktop); }
    else if (HASH === 'lock') { $('#ro-boot').remove(); RO.startDesktop(); setTimeout(RO.lock, 50); }
    else RO.boot(() => RO.showLogin(RO.startDesktop));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', RO.start); else setTimeout(RO.start, 0);
})();
