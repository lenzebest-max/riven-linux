/* RIVEN prototype core: state, theme, events, virtual file system, window manager,
   notifications, search, simulated system data and small UI helpers.
   Everything here runs inside the browser page only. Nothing touches the host computer. */
(function () {
  'use strict';
  const R = window.Riven = {};
  R.VERSION = '1.0 concept';
  R.KERNEL = '6.18.59-riven1';

  // ---------------- events ----------------
  const H = {};
  R.on = (e, f) => { (H[e] || (H[e] = [])).push(f); return () => { H[e] = H[e].filter((x) => x !== f); }; };
  R.emit = (e, ...a) => (H[e] || []).slice().forEach((f) => { try { f(...a); } catch (err) { console.error(err); } });

  // ---------------- utils ----------------
  R.$ = (s, r) => (r || document).querySelector(s);
  R.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  R.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  R.el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  R.rand = (a, b) => a + Math.random() * (b - a);
  R.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  let uidN = 0; R.uid = (p) => (p || 'u') + (++uidN);
  R.bytes = (n) => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; } return (i ? n.toFixed(n < 10 ? 1 : 0) : n) + ' ' + u[i]; };
  R.time = (d, sec) => (d || new Date()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined });
  R.date = (d, o) => (d || new Date()).toLocaleDateString([], o || { weekday: 'long', month: 'long', day: 'numeric' });
  R.ago = (t) => { const s = Math.round((Date.now() - t) / 1000); if (s < 45) return 'now'; if (s < 3600) return Math.round(s / 60) + ' min ago'; return Math.round(s / 3600) + ' h ago'; };
  R.hexToRgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  R.mix = (a, b, t) => { const A = R.hexToRgb(a), B = R.hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  R.lum = (h) => { const c = R.hexToRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  R.contrast = (a, b) => { const x = R.lum(a), y = R.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // ---------------- config + state ----------------
  R.config = {};
  R.state = {
    accent: '#713BDE', wallpaper: 'flow', prefs: {}, dnd: false, volume: 62, brightness: 80,
    notifications: [], user: { name: 'len', full: 'Len' }, host: 'riven',
  };
  R.accents = [
    { id: 'violet', name: 'Royal Violet', hex: '#713BDE' },
    { id: 'lavender', name: 'Lavender', hex: '#A879FF' },
    { id: 'iris', name: 'Iris', hex: '#5B6CFF' },
    { id: 'cyan', name: 'Glacier', hex: '#38BDD8' },
    { id: 'jade', name: 'Jade', hex: '#2FB98A' },
    { id: 'ember', name: 'Ember', hex: '#E3713A' },
    { id: 'rose', name: 'Rose', hex: '#E0517A' },
    { id: 'silver', name: 'Silver', hex: '#C9C5D6' },
  ];
  const store = {
    load() { try { return JSON.parse(localStorage.getItem('riven.' + R.config.id) || '{}'); } catch (e) { return {}; } },
    save() { try { const s = R.state; localStorage.setItem('riven.' + R.config.id, JSON.stringify({ accent: s.accent, wallpaper: s.wallpaper, prefs: s.prefs, volume: s.volume, brightness: s.brightness })); } catch (e) { /* storage blocked: fine */ } },
  };
  R.save = () => store.save();
  R.resetPrototype = () => { try { localStorage.removeItem('riven.' + R.config.id); } catch (e) {} location.reload(); };

  R.init = function (cfg) {
    R.config = Object.assign({
      id: 'concept', name: 'RIVEN', mark: 'fault', appNav: 'sidebar', terminalPrompt: 'riven',
      wm: {}, desktopOptions: [], shortcuts: [], extraWallpapers: [], wallpaperBase: '../brand/wallpapers/',
      defaultAccent: '#713BDE', defaultWallpaper: 'flow', toastHost: null, workArea: null, layer: null,
    }, cfg);
    R.config.wm = Object.assign({ mode: 'float', gaps: 10, controls: 'right', controlStyle: 'icons', snap: true, titleCenter: false }, cfg.wm || {});
    const saved = store.load();
    R.state.accent = saved.accent || R.config.defaultAccent;
    R.state.wallpaper = saved.wallpaper || R.config.defaultWallpaper;
    R.state.prefs = Object.assign({ motion: 'full', transparency: true, density: 'comfortable', textScale: 100, contrast: false, nightLight: false },
      Object.fromEntries((R.config.desktopOptions || []).map((o) => [o.id, o.value])), saved.prefs || {});
    if (saved.volume != null) R.state.volume = saved.volume;
    if (saved.brightness != null) R.state.brightness = saved.brightness;
    document.documentElement.classList.add('rv-root');
    document.documentElement.dataset.concept = R.config.id;
    R.setAccent(R.state.accent, true);
    R.setWallpaper(R.state.wallpaper, true);
    Object.entries(R.state.prefs).forEach(([k, v]) => applyPref(k, v));
    R.wm.mode = R.config.wm.mode;
    if (R.config.layer) R.wm.attach(R.config.layer);
    if (R.config.toastHost) R.toasts(R.config.toastHost);
    R.sys.start();
    setInterval(() => R.emit('clock', new Date()), 1000 * 15);
    document.addEventListener('keydown', globalKeys, true);
    R.emit('ready');
  };

  // ---------------- theme ----------------
  R.setAccent = function (hex, quiet) {
    if (!/^#?[0-9a-f]{6}$/i.test(hex)) return false;
    if (hex[0] !== '#') hex = '#' + hex;
    const root = document.documentElement.style;
    const [r, g, b] = R.hexToRgb(hex);
    root.setProperty('--accent', hex);
    root.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    root.setProperty('--accent-hi', R.mix(hex, '#ffffff', 0.28));
    root.setProperty('--accent-lo', R.mix(hex, '#000000', 0.35));
    root.setProperty('--accent-ink', R.lum(hex) > 0.36 ? '#0b0b12' : '#ffffff');
    R.state.accent = hex;
    if (!quiet) { store.save(); R.emit('accent', hex); }
    return true;
  };
  R.wallpaperList = function () {
    const B = window.RivenBrand;
    const base = Object.entries(B.wallpapers).map(([id, w]) => ({ id, name: w.name, note: w.note, url: R.config.wallpaperBase + w.file }));
    return base.concat(R.config.extraWallpapers || []);
  };
  R.setWallpaper = function (id, quiet) {
    const w = R.wallpaperList().find((x) => x.id === id) || R.wallpaperList()[0];
    const root = document.documentElement;
    root.style.setProperty('--wallpaper', w.css || `url("${new URL(w.url, document.baseURI).href}")`);
    root.dataset.wallpaper = w.id;
    R.state.wallpaper = w.id;
    if (!quiet) { store.save(); R.emit('wallpaper', w.id); }
  };
  function applyPref(k, v) {
    const root = document.documentElement;
    if (k === 'textScale') root.style.setProperty('--text-scale', v / 100);
    root.dataset['p' + k[0].toUpperCase() + k.slice(1)] = String(v);
  }
  R.setPref = function (k, v) { R.state.prefs[k] = v; applyPref(k, v); store.save(); R.emit('pref', k, v); };
  R.pref = (k) => R.state.prefs[k];

  // ---------------- virtual file system (in memory only) ----------------
  const now = Date.now();
  const F = (content, extra) => Object.assign({ type: 'file', content: content || '', mtime: now - Math.random() * 9e8 }, extra || {});
  const D = (children) => ({ type: 'dir', children: children || {}, mtime: now - Math.random() * 9e8 });
  const wallFiles = {};
  R.fsInitWallpapers = () => R.wallpaperList().filter((w) => w.url).forEach((w) => { wallFiles['riven-' + w.id + '.svg'] = F('', { image: w.url, wall: w.id, size: 380000 + Math.round(Math.random() * 900000) }); });
  const tree = D({
    home: D({
      len: D({
        Desktop: D({ 'Welcome to RIVEN.md': F('# Welcome to RIVEN\n\nThis is an interactive design prototype.\n\n- Open apps from the launcher.\n- Drag windows by the title bar; drag to a screen edge to snap.\n- Try the terminal: `rivenfetch`, `riven help`, `riven theme accent jade`.\n\nNothing in this prototype touches your real computer.\n') }),
        Documents: D({
          'threat-model.md': F('# Home lab threat model\n\nAssets: laptop, NAS, router.\nAdversaries: opportunistic malware, tracking, lost device.\nControls: full-disk encryption, firewall (deny inbound), DNS over TLS, offline backups.\n'),
          'pentest-scope.txt': F('ENGAGEMENT SCOPE (demo)\nIn scope: 10.13.37.0/24 (RIVEN simulated lab)\nOut of scope: everything else\nAuthorization: signed, see contract-2026-12.pdf\n'),
          'contract-2026-12.pdf': F('', { size: 182000 }),
          'budget-2027.ods': F('', { size: 24400 }),
          'notes.md': F('# Notes\n\n- [ ] Move game library to the NVMe\n- [ ] Pull qwen2.5-coder for the IDE\n- [x] Turn on encrypted DNS\n'),
        }),
        Downloads: D({ 'riven-1.0-x86_64.iso': F('', { size: 3.4e9 }), 'proton-ge-custom.tar.gz': F('', { size: 4.6e8 }), 'mesa-notes.txt': F('Mesa 25 changelog excerpt (demo file).\n') }),
        Pictures: D({ Wallpapers: D(wallFiles), Screenshots: D({ 'screenshot-0412.png': F('', { size: 2.1e6 }) }) }),
        Music: D({ 'night-drive.flac': F('', { size: 3.2e7 }), 'static-bloom.ogg': F('', { size: 6.4e6 }) }),
        Videos: D({ 'capture-hollow-tide.mkv': F('', { size: 1.2e9 }) }),
        Projects: D({
          'riven-shell': D({ 'README.md': F('# riven-shell\n\nQt 6 / QML desktop shell (inherited from ORBIT Shell).\n'), src: D({ 'main.cpp': F('#include <QGuiApplication>\nint main(int argc, char **argv) {\n    QGuiApplication app(argc, argv);\n    return app.exec();\n}\n') }), 'CMakeLists.txt': F('cmake_minimum_required(VERSION 3.28)\nproject(riven-shell LANGUAGES CXX)\n') }),
          'ctf-notes': D({ 'writeup.md': F('# CTF write-up (demo)\n\nChallenge: lab-box-03\nFlag format: RIVEN{...}\n') }),
        }),
        Games: D({ 'Steam Library': D({}), Heroic: D({}) }),
        '.config': D({ riven: D({ 'shell.json': F('{\n  "accent": "violet",\n  "wallpaper": "flow"\n}\n') }) }),
        '.bashrc': F('# ~/.bashrc\nexport EDITOR=nvim\nalias ll="ls -la"\n'),
      }),
    }),
    etc: D({ 'os-release': F('PRETTY_NAME="RIVEN Linux 1.0 (concept)"\nNAME="RIVEN Linux"\nID=riven\nID_LIKE=debian\nVERSION_ID=1.0\nHOME_URL="https://riven.example"\n'), hostname: F('riven\n') }),
    usr: D({ share: D({ riven: D({ 'PRIVACY_CHARTER.md': F('No telemetry by default. No ads. No forced accounts.\n') }) }) }),
    var: D({ log: D({ 'riven-update.log': F('2026-12-01 update: 14 packages, snapshot #41 created\n') }) }),
    trash: D({}),
  });
  R.fs = {
    home: '/home/len',
    norm(path) { const parts = []; path.split('/').forEach((p) => { if (!p || p === '.') return; if (p === '..') parts.pop(); else parts.push(p); }); return '/' + parts.join('/'); },
    resolve(cwd, p) { if (!p) return cwd; if (p === '~') return this.home; if (p.startsWith('~/')) p = this.home + p.slice(1); return this.norm(p.startsWith('/') ? p : cwd + '/' + p); },
    get(path) { let n = tree; for (const part of this.norm(path).split('/').filter(Boolean)) { if (!n || n.type !== 'dir') return null; n = n.children[part]; } return n || null; },
    parent(path) { const p = this.norm(path); return p.slice(0, p.lastIndexOf('/')) || '/'; },
    base(path) { const p = this.norm(path); return p.slice(p.lastIndexOf('/') + 1); },
    list(path, hidden) { const n = this.get(path); if (!n || n.type !== 'dir') return null; return Object.entries(n.children).filter(([k]) => hidden || !k.startsWith('.')).map(([name, node]) => ({ name, path: this.norm(path + '/' + name), node })).sort((a, b) => (a.node.type === b.node.type ? a.name.localeCompare(b.name) : a.node.type === 'dir' ? -1 : 1)); },
    mkdir(path) { const par = this.get(this.parent(path)); if (!par || par.type !== 'dir') return false; const b = this.base(path); if (par.children[b]) return false; par.children[b] = D(); R.emit('fs', path); return true; },
    write(path, content) { const par = this.get(this.parent(path)); if (!par || par.type !== 'dir') return false; const b = this.base(path); const ex = par.children[b]; if (ex && ex.type === 'dir') return false; par.children[b] = Object.assign(ex || F(''), { content, mtime: Date.now(), size: undefined }); R.emit('fs', path); return true; },
    remove(path) { const par = this.get(this.parent(path)); const b = this.base(path); if (!par || !par.children[b] || this.norm(path).startsWith('/trash/')) { if (par && par.children[b]) { delete par.children[b]; R.emit('fs', path); return true; } return false; } tree.children.trash.children[b] = par.children[b]; delete par.children[b]; R.emit('fs', path); return true; },
    rename(path, name) { const par = this.get(this.parent(path)); const b = this.base(path); if (!par || !par.children[b] || !name || name.includes('/') || par.children[name]) return false; par.children[name] = par.children[b]; delete par.children[b]; R.emit('fs', path); return true; },
    size(node) { if (node.type === 'dir') return Object.values(node.children).reduce((s, c) => s + this.size(c), 0); return node.size != null ? node.size : (node.content || '').length; },
    kind(name, node) {
      if (node && node.type === 'dir') return 'folder';
      const ext = (name.split('.').pop() || '').toLowerCase();
      if (['png', 'jpg', 'svg', 'webp'].includes(ext)) return 'image';
      if (['md', 'txt', 'json', 'cpp', 'rs', 'py', 'sh', 'log'].includes(ext) || name.startsWith('.') || ext === 'bashrc' || !name.includes('.')) return 'text';
      if (['flac', 'ogg', 'mp3'].includes(ext)) return 'audio';
      if (['mkv', 'mp4', 'webm'].includes(ext)) return 'video';
      if (['iso', 'gz', 'zip', 'xz'].includes(ext)) return 'archive';
      return 'doc';
    },
    walk(cb, path, depth) { const items = this.list(path || this.home) || []; items.forEach((it) => { cb(it); if (it.node.type === 'dir' && (depth || 0) < 5) this.walk(cb, it.path, (depth || 0) + 1); }); },
  };
  R.kindIcon = (k) => ({ folder: 'folder', image: 'image', text: 'filetext', audio: 'music', video: 'video', archive: 'archive', doc: 'file' }[k] || 'file');

  // ---------------- apps ----------------
  R.apps = {};
  R.app = (def) => { R.apps[def.id] = Object.assign({ w: 900, h: 600, single: true, group: 'system', keywords: '' }, def); };
  R.appList = (group) => Object.values(R.apps).filter((a) => !a.hidden && (!group || a.group === group));
  R.groups = { riven: 'RIVEN Centers', everyday: 'Everyday', system: 'System', security: 'Security tools' };

  // ---------------- window manager ----------------
  const wm = R.wm = { wins: [], z: 10, layer: null, mode: 'float', workspace: 1, workspaces: 4, focused: null, overviewOn: false };
  wm.attach = (layer) => { wm.layer = layer; window.addEventListener('resize', () => { if (wm.mode === 'tile') wm.relayout(); wm.wins.forEach((w) => { if (w.max) fitMax(w); }); }); };
  wm.area = () => {
    if (R.config.workArea) return R.config.workArea();
    const r = wm.layer.getBoundingClientRect(); return { x: 0, y: 0, w: r.width, h: r.height };
  };
  wm.visible = () => wm.wins.filter((w) => w.ws === wm.workspace && !w.min);
  const CTRL = {
    icons: (c) => `<button class="rv-wc rv-wc-${c}" data-wc="${c}" aria-label="${c}">${icon(c === 'max' ? 'max' : c, 14)}</button>`,
    dots: (c) => `<button class="rv-wc rv-wc-${c}" data-wc="${c}" aria-label="${c}"><i></i></button>`,
    bars: (c) => `<button class="rv-wc rv-wc-${c}" data-wc="${c}" aria-label="${c}"><i></i></button>`,
    text: (c) => `<button class="rv-wc rv-wc-${c}" data-wc="${c}" aria-label="${c}">${{ min: '_', max: '□', close: '×' }[c]}</button>`,
  };
  wm.open = function (appId, opts) {
    opts = opts || {};
    const app = R.apps[appId];
    if (!app) { R.sim('"' + appId + '" is not part of this prototype.'); return null; }
    if (app.single && !opts.forceNew) {
      const ex = wm.wins.find((w) => w.appId === appId);
      if (ex) { if (ex.ws !== wm.workspace) wm.setWorkspace(ex.ws); if (ex.min) wm.minimize(ex, false); wm.focus(ex); if (opts.args && ex.onArgs) ex.onArgs(opts.args); return ex; }
    }
    const cs = R.config.wm.controlStyle, order = R.config.wm.controls === 'left' ? ['close', 'min', 'max'] : ['min', 'max', 'close'];
    const el = R.el(`<section class="rv-win rv-opening" data-app="${app.id}" role="dialog" aria-label="${R.esc(app.name)}">
      <header class="rv-titlebar ${R.config.wm.controls === 'left' ? 'rv-ctrl-left' : ''}">
        <div class="rv-tb-id">${icon(app.icon, 15, 'rv-tb-icon')}<span class="rv-tb-title">${R.esc(app.name)}</span></div>
        <div class="rv-tb-extra"></div>
        <div class="rv-tb-ctrls rv-cs-${cs}">${order.map((c) => (CTRL[cs] || CTRL.icons)(c)).join('')}</div>
      </header>
      <div class="rv-win-body rv-nav-${R.config.appNav}"></div>
      ${['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((d) => `<div class="rv-rz rv-rz-${d}" data-rz="${d}"></div>`).join('')}
    </section>`);
    const a = wm.area();
    const w = Math.min(opts.w || app.w, a.w - 40), h = Math.min(opts.h || app.h, a.h - 30);
    const n = wm.visible().length;
    const win = {
      id: R.uid('w'), appId, app, el, body: el.querySelector('.rv-win-body'), ws: wm.workspace, min: false, max: false,
      x: opts.x != null ? opts.x : a.x + Math.max(10, (a.w - w) / 2 + (n % 6) * 28 - 70), y: opts.y != null ? opts.y : a.y + Math.max(8, (a.h - h) / 2 + (n % 6) * 24 - 50), w, h,
      args: opts.args || {}, cleanup: [],
      setTitle(t) { el.querySelector('.rv-tb-title').textContent = t; R.emit('wins'); },
      close() { wm.close(win); },
      onClose(f) { win.cleanup.push(f); },
      title() { return el.querySelector('.rv-tb-title').textContent; },
    };
    place(win);
    wm.layer.appendChild(el);
    wm.wins.push(win);
    wireWindow(win);
    try { const c = app.render(win); if (typeof c === 'function') win.cleanup.push(c); } catch (err) { console.error(err); win.body.innerHTML = `<div class="rv-empty">${icon('warn', 28)}<p>This screen failed to render: ${R.esc(err.message)}</p></div>`; }
    wm.focus(win);
    if (opts.maximized) wm.toggleMax(win, true);
    if (wm.mode === 'tile') wm.relayout();
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('rv-opening')));
    R.emit('wins'); R.emit('open', win);
    return win;
  };
  function place(w) { const s = w.el.style; s.left = w.x + 'px'; s.top = w.y + 'px'; s.width = w.w + 'px'; s.height = w.h + 'px'; }
  function fitMax(w) { const a = wm.area(); w.el.style.left = a.x + 'px'; w.el.style.top = a.y + 'px'; w.el.style.width = a.w + 'px'; w.el.style.height = a.h + 'px'; }
  wm.close = function (win) {
    if (!win || win.closing) return; win.closing = true;
    win.cleanup.forEach((f) => { try { f(); } catch (e) { console.error(e); } });
    win.el.classList.add('rv-closing');
    const done = () => { win.el.remove(); };
    setTimeout(done, R.pref('motion') === 'reduced' ? 0 : 180);
    wm.wins = wm.wins.filter((w) => w !== win);
    if (wm.focused === win) { wm.focused = null; const next = wm.visible().sort((a, b) => b.z - a.z)[0]; if (next) wm.focus(next); }
    if (wm.mode === 'tile') wm.relayout();
    R.emit('wins'); R.emit('close', win);
  };
  wm.focus = function (win) {
    if (!win) return;
    wm.wins.forEach((w) => w.el.classList.toggle('rv-focused', w === win));
    win.z = ++wm.z; win.el.style.zIndex = win.z; wm.focused = win; R.emit('focus', win); R.emit('wins');
  };
  wm.minimize = function (win, on) {
    win.min = on == null ? !win.min : on;
    win.el.classList.toggle('rv-min', win.min);
    if (win.min && wm.focused === win) { wm.focused = null; const next = wm.visible().sort((a, b) => b.z - a.z)[0]; if (next) wm.focus(next); }
    if (!win.min) wm.focus(win);
    if (wm.mode === 'tile') wm.relayout();
    R.emit('wins');
  };
  wm.toggleMax = function (win, on) {
    if (wm.mode === 'tile') { R.sim('Tiling mode: windows are arranged automatically. Switch to floating to maximise.'); return; }
    win.max = on == null ? !win.max : on;
    win.el.classList.add('rv-animating'); setTimeout(() => win.el.classList.remove('rv-animating'), 260);
    win.el.classList.toggle('rv-max', win.max);
    if (win.max) { win.snap = null; fitMax(win); } else place(win);
    R.emit('wins');
  };
  wm.toggleFocused = (what) => { const f = wm.focused; if (!f) return; if (what === 'close') wm.close(f); else if (what === 'min') wm.minimize(f, true); else wm.toggleMax(f); };
  wm.snapTo = function (win, zone) {
    const a = wm.area(), g = 0;
    const rects = {
      left: [a.x, a.y, a.w / 2, a.h], right: [a.x + a.w / 2, a.y, a.w / 2, a.h], top: null,
      tl: [a.x, a.y, a.w / 2, a.h / 2], tr: [a.x + a.w / 2, a.y, a.w / 2, a.h / 2], bl: [a.x, a.y + a.h / 2, a.w / 2, a.h / 2], br: [a.x + a.w / 2, a.y + a.h / 2, a.w / 2, a.h / 2],
    };
    if (zone === 'top') return wm.toggleMax(win, true);
    const r = rects[zone]; if (!r) return;
    if (!win.snap) win.pre = { x: win.x, y: win.y, w: win.w, h: win.h };
    win.snap = zone; win.max = false; win.el.classList.remove('rv-max');
    win.el.classList.add('rv-animating'); setTimeout(() => win.el.classList.remove('rv-animating'), 260);
    [win.x, win.y, win.w, win.h] = [r[0] + g, r[1] + g, r[2] - g * 2, r[3] - g * 2]; place(win); R.emit('wins');
  };
  wm.cycle = function (dir) {
    const vis = wm.visible(); if (!vis.length) return;
    const order = vis.slice().sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
    const i = order.indexOf(wm.focused); wm.focus(order[(i + (dir || 1) + order.length) % order.length]);
  };
  wm.setMode = function (m) {
    wm.mode = m; document.documentElement.dataset.wmMode = m;
    wm.wins.forEach((w) => { w.el.classList.toggle('rv-tiled', m === 'tile'); w.max = false; w.snap = null; w.el.classList.remove('rv-max'); if (m === 'float') place(w); });
    if (m === 'tile') wm.relayout();
    R.emit('wmmode', m); R.emit('wins');
  };
  wm.relayout = function () {
    if (wm.mode !== 'tile') return;
    const a = wm.area(), g = R.config.wm.gaps;
    const vis = wm.visible().slice().sort((x, y) => (x.order || 0) - (y.order || 0) || x.id.localeCompare(y.id, undefined, { numeric: true }));
    vis.forEach((w, i) => { w.order = i; });
    const n = vis.length; if (!n) return;
    const ratio = wm.ratio || 0.56;
    vis.forEach((w, i) => {
      let x, y, ww, hh;
      if (n === 1) { x = a.x + g; y = a.y + g; ww = a.w - 2 * g; hh = a.h - 2 * g; } else if (i === 0) { x = a.x + g; y = a.y + g; ww = a.w * ratio - 1.5 * g; hh = a.h - 2 * g; } else {
        const k = n - 1, sh = (a.h - g * (k + 1)) / k; x = a.x + a.w * ratio + g / 2; y = a.y + g + (i - 1) * (sh + g); ww = a.w * (1 - ratio) - 1.5 * g; hh = sh;
      }
      w.el.classList.add('rv-tiled'); Object.assign(w.el.style, { left: x + 'px', top: y + 'px', width: ww + 'px', height: hh + 'px' });
    });
  };
  wm.swap = function (a, b) { const t = a.order; a.order = b.order; b.order = t; wm.relayout(); };
  wm.promote = function (win) { const vis = wm.visible(); vis.forEach((w) => { w.order = (w.order || 0) + 1; }); win.order = -1; wm.relayout(); };
  wm.setWorkspace = function (n) {
    if (n < 1 || n > wm.workspaces || n === wm.workspace) return;
    const dir = n > wm.workspace ? 1 : -1; wm.workspace = n;
    wm.wins.forEach((w) => { const on = w.ws === n; w.el.classList.toggle('rv-ws-hidden', !on); w.el.dataset.wsdir = dir; });
    const top = wm.visible().sort((a, b) => b.z - a.z)[0]; wm.focused = null; if (top) wm.focus(top);
    if (wm.mode === 'tile') wm.relayout();
    R.emit('workspace', n); R.emit('wins');
  };
  wm.moveToWorkspace = function (win, n) { if (!win) return; win.ws = n; win.el.classList.toggle('rv-ws-hidden', n !== wm.workspace); if (n !== wm.workspace && wm.focused === win) { wm.focused = null; win.el.classList.remove('rv-focused'); const next = wm.visible().sort((a, b) => b.z - a.z)[0]; if (next) wm.focus(next); } if (wm.mode === 'tile') wm.relayout(); R.emit('wins'); };
  wm.overview = function (on) {
    on = on == null ? !wm.overviewOn : on; wm.overviewOn = on;
    document.documentElement.classList.toggle('rv-overview', on);
    const vis = wm.visible(); const a = wm.area();
    if (on) {
      const n = vis.length; if (!n) { R.emit('overview', on); return; }
      const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), pad = 40;
      const cw = (a.w - pad * 2) / cols, ch = (a.h - pad * 2) / rows;
      vis.forEach((w, i) => {
        const r = w.el.getBoundingClientRect(), L = wm.layer.getBoundingClientRect();
        const cx = a.x + pad + (i % cols) * cw + cw / 2, cy = a.y + pad + Math.floor(i / cols) * ch + ch / 2;
        const s = Math.min((cw - 30) / r.width, (ch - 46) / r.height, 1);
        const ox = r.left - L.left + r.width / 2, oy = r.top - L.top + r.height / 2;
        w.el.style.transform = `translate(${cx - ox}px, ${cy - oy}px) scale(${s})`;
        w.el.classList.add('rv-ov');
      });
    } else vis.forEach((w) => { w.el.style.transform = ''; w.el.classList.remove('rv-ov'); });
    R.emit('overview', on);
  };
  function wireWindow(win) {
    const el = win.el, tb = el.querySelector('.rv-titlebar');
    el.addEventListener('pointerdown', () => { if (wm.focused !== win) wm.focus(win); }, true);
    el.addEventListener('click', (e) => { if (wm.overviewOn) { e.stopPropagation(); e.preventDefault(); wm.overview(false); wm.focus(win); } }, true);
    tb.addEventListener('click', (e) => { const b = e.target.closest('[data-wc]'); if (!b) return; const c = b.dataset.wc; if (c === 'close') wm.close(win); else if (c === 'min') wm.minimize(win, true); else wm.toggleMax(win); });
    tb.addEventListener('dblclick', (e) => { if (!e.target.closest('button,input')) wm.toggleMax(win); });
    tb.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button,input,select,.rv-tb-extra *')) return;
      e.preventDefault();
      const L = wm.layer.getBoundingClientRect();
      let sx = e.clientX, sy = e.clientY, moved = false, zone = null, swapTarget = null;
      const pv = R.$('.rv-snap-preview', wm.layer) || wm.layer.appendChild(R.el('<div class="rv-snap-preview"></div>'));
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) {
          moved = true; el.classList.add('rv-dragging');
          if (wm.mode !== 'tile' && (win.max || win.snap)) {
            const pre = win.pre || { w: win.w, h: win.h };
            win.max = false; win.snap = null; el.classList.remove('rv-max');
            win.w = pre.w || 860; win.h = pre.h || 560; win.x = ev.clientX - L.left - win.w / 2; win.y = ev.clientY - L.top - 16; place(win);
            sx = ev.clientX; sy = ev.clientY; win.dx0 = win.x; win.dy0 = win.y; return;
          }
          win.dx0 = parseFloat(el.style.left); win.dy0 = parseFloat(el.style.top);
        }
        const a = wm.area();
        if (wm.mode === 'tile') {
          el.style.transform = `translate(${dx}px, ${dy}px)`;
          const px = ev.clientX - L.left, py = ev.clientY - L.top;
          swapTarget = wm.visible().find((o) => o !== win && px > parseFloat(o.el.style.left) && px < parseFloat(o.el.style.left) + parseFloat(o.el.style.width) && py > parseFloat(o.el.style.top) && py < parseFloat(o.el.style.top) + parseFloat(o.el.style.height));
          wm.wins.forEach((o) => o.el.classList.toggle('rv-swap-target', o === swapTarget));
          return;
        }
        win.x = win.dx0 + dx; win.y = R.clamp(win.dy0 + dy, a.y - 4, a.y + a.h - 40); place(win);
        if (R.config.wm.snap) {
          const px = ev.clientX - L.left, py = ev.clientY - L.top, m = 14;
          const left = px < a.x + m, right = px > a.x + a.w - m, top = py < a.y + m, bottom = py > a.y + a.h - m;
          zone = left && top ? 'tl' : right && top ? 'tr' : left && bottom ? 'bl' : right && bottom ? 'br' : left ? 'left' : right ? 'right' : top ? 'top' : null;
          if (zone) {
            const z = { left: [0, 0, .5, 1], right: [.5, 0, .5, 1], top: [0, 0, 1, 1], tl: [0, 0, .5, .5], tr: [.5, 0, .5, .5], bl: [0, .5, .5, .5], br: [.5, .5, .5, .5] }[zone];
            Object.assign(pv.style, { left: a.x + z[0] * a.w + 'px', top: a.y + z[1] * a.h + 'px', width: z[2] * a.w + 'px', height: z[3] * a.h + 'px' });
            pv.classList.add('on');
          } else pv.classList.remove('on');
        }
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        el.classList.remove('rv-dragging'); pv.classList.remove('on');
        if (wm.mode === 'tile') { el.style.transform = ''; wm.wins.forEach((o) => o.el.classList.remove('rv-swap-target')); if (swapTarget) wm.swap(win, swapTarget); return; }
        if (moved && zone) { win.pre = { x: win.dx0, y: win.dy0, w: win.w, h: win.h }; wm.snapTo(win, zone); }
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    el.querySelectorAll('[data-rz]').forEach((hd) => hd.addEventListener('pointerdown', (e) => {
      if (win.max || wm.mode === 'tile') return; e.preventDefault(); e.stopPropagation();
      const d = hd.dataset.rz, sx = e.clientX, sy = e.clientY, o = { x: win.x, y: win.y, w: win.w, h: win.h };
      el.classList.add('rv-resizing');
      const mv = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (d.includes('e')) win.w = Math.max(360, o.w + dx);
        if (d.includes('s')) win.h = Math.max(240, o.h + dy);
        if (d.includes('w')) { win.w = Math.max(360, o.w - dx); win.x = o.x + o.w - win.w; }
        if (d.includes('n')) { win.h = Math.max(240, o.h - dy); win.y = o.y + o.h - win.h; }
        win.snap = null; place(win); R.emit('resize', win);
      };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.classList.remove('rv-resizing'); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    }));
  }

  // ---------------- notifications + toasts ----------------
  R.notify = function (n) {
    n = Object.assign({ id: R.uid('n'), t: Date.now(), app: 'RIVEN', icon: 'bell', urgency: 'normal', actions: [] }, n);
    R.state.notifications.unshift(n);
    if (R.state.notifications.length > 60) R.state.notifications.pop();
    if (!R.state.dnd || n.urgency === 'critical') R.emit('toast', n);
    R.emit('notifications', R.state.notifications);
    return n;
  };
  R.dismiss = (id) => { R.state.notifications = R.state.notifications.filter((n) => n.id !== id); R.emit('notifications', R.state.notifications); };
  R.clearNotifications = () => { R.state.notifications = []; R.emit('notifications', []); };
  R.sim = (text, title) => R.emit('toast', { id: R.uid('s'), t: Date.now(), sim: true, app: 'Prototype', icon: 'info', title: title || 'Simulated in this prototype', body: text, actions: [] });
  R.toasts = function (host) {
    host.classList.add('rv-toasts');
    R.on('toast', (n) => {
      const el = R.el(`<div class="rv-toast ${n.sim ? 'rv-toast-sim' : ''} ${n.urgency === 'critical' ? 'rv-toast-crit' : ''}" role="status">
        <div class="rv-toast-ico">${icon(n.icon, 18)}</div>
        <div class="rv-toast-txt"><div class="rv-toast-app">${R.esc(n.app)}${n.sim ? ' <span class="rv-sim">Simulated</span>' : ''}</div><b>${R.esc(n.title)}</b><p>${R.esc(n.body || '')}</p>
        ${n.actions && n.actions.length ? `<div class="rv-toast-acts">${n.actions.map((a, i) => `<button class="rv-btn rv-btn-sm" data-i="${i}">${R.esc(a.label)}</button>`).join('')}</div>` : ''}</div>
        <button class="rv-toast-x" aria-label="Dismiss">${icon('close', 14)}</button></div>`);
      const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
      el.querySelector('.rv-toast-x').onclick = kill;
      el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { n.actions[+b.dataset.i].run(); kill(); }; });
      host.prepend(el);
      while (host.children.length > 4) host.lastChild.remove();
      setTimeout(kill, n.sim ? 3800 : 6000);
    });
  };

  // ---------------- quick toggles ----------------
  R.toggles = [
    { id: 'wifi', name: 'Wi-Fi', icon: 'wifi', on: true, sub: 'Nighthawk-5G' },
    { id: 'bluetooth', name: 'Bluetooth', icon: 'bluetooth', on: true, sub: '2 devices' },
    { id: 'dnd', name: 'Focus', icon: 'moon', on: false, sub: 'Silence alerts' },
    { id: 'night', name: 'Night light', icon: 'sun', on: false, sub: 'Warm screen' },
    { id: 'firewall', name: 'Firewall', icon: 'security', on: true, sub: 'Deny inbound' },
    { id: 'tor', name: 'Onion routing', icon: 'onion', on: false, sub: 'Off' },
    { id: 'vpn', name: 'VPN', icon: 'lock', on: false, sub: 'WireGuard' },
    { id: 'gamemode', name: 'Game mode', icon: 'gaming', on: false, sub: 'Balanced' },
    { id: 'airplane', name: 'Airplane', icon: 'send', on: false, sub: 'Radios on' },
    { id: 'mic', name: 'Microphone', icon: 'mic', on: true, sub: 'Allowed' },
  ];
  R.tog = (id) => R.toggles.find((t) => t.id === id);
  R.toggle = function (id, val) {
    const t = R.tog(id); if (!t) return;
    t.on = val == null ? !t.on : val;
    if (id === 'dnd') { R.state.dnd = t.on; t.sub = t.on ? 'On until tomorrow' : 'Silence alerts'; }
    if (id === 'night') { R.setPref('nightLight', t.on); t.sub = t.on ? '3400 K' : 'Warm screen'; }
    if (id === 'tor') t.sub = t.on ? 'Circuit ready (simulated)' : 'Off';
    if (id === 'gamemode') { t.sub = t.on ? 'Performance' : 'Balanced'; if (t.on) R.notify({ app: 'Gaming Center', icon: 'gaming', title: 'Game mode on', body: 'CPU governor: performance · notifications held · compositor unredirects full-screen games (simulated).' }); }
    if (id === 'airplane') { if (t.on) { R.tog('wifi').on = false; R.tog('bluetooth').on = false; } t.sub = t.on ? 'Radios off' : 'Radios on'; }
    if (id === 'wifi') t.sub = t.on ? 'Nighthawk-5G' : 'Off';
    if (id === 'bluetooth') t.sub = t.on ? '2 devices' : 'Off';
    if (id === 'vpn') t.sub = t.on ? 'Connected (simulated)' : 'WireGuard';
    if (id === 'mic') t.sub = t.on ? 'Allowed' : 'Blocked';
    if (id === 'firewall') t.sub = t.on ? 'Deny inbound' : 'Off (not recommended)';
    R.emit('toggle', id, t.on); R.emit('toggles');
  };
  R.setLevel = (k, v) => { R.state[k] = R.clamp(Math.round(v), 0, 100); store.save(); R.emit('level', k, R.state[k]); };

  // ---------------- settings pages (for search) ----------------
  R.settingsPages = [
    { id: 'appearance', name: 'Appearance', icon: 'palette', kw: 'accent colour color theme wallpaper background transparency blur motion animation density text size font' },
    { id: 'desktop', name: 'Desktop & panels', icon: 'layers', kw: 'panel dock taskbar bar launcher layout widgets workspace tiling hyprland plasma' },
    { id: 'display', name: 'Display', icon: 'display', kw: 'resolution scale refresh hz night light hdr monitor' },
    { id: 'sound', name: 'Sound', icon: 'sound', kw: 'volume output input speakers headphones microphone' },
    { id: 'network', name: 'Network', icon: 'wifi', kw: 'wifi wi-fi ethernet vpn wireguard proxy hotspot' },
    { id: 'bluetooth', name: 'Bluetooth', icon: 'bluetooth', kw: 'pair devices headphones controller' },
    { id: 'notifications', name: 'Notifications', icon: 'bell', kw: 'focus do not disturb alerts' },
    { id: 'shortcuts', name: 'Keyboard & shortcuts', icon: 'keyboard', kw: 'keys hotkeys keybindings layout' },
    { id: 'accessibility', name: 'Accessibility', icon: 'accessibility', kw: 'reduce motion contrast large text screen reader' },
    { id: 'users', name: 'Accounts', icon: 'user', kw: 'user password login fingerprint' },
    { id: 'about', name: 'About RIVEN', icon: 'info', kw: 'version system kernel hardware about' },
  ];

  // ---------------- search (launcher back end) ----------------
  R.calc = function (q) {
    const s = q.replace(/^=/, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
    if (!/^[\d\s+\-*/().%]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%]/.test(s)) return null;
    try { const v = Function('"use strict";return (' + s + ')')(); return Number.isFinite(v) ? +v.toFixed(10) : null; } catch (e) { return null; }
  };
  R.search = function (q) {
    q = (q || '').trim(); const lq = q.toLowerCase(); const out = [];
    if (!q) return out;
    if (q.startsWith('>')) { out.push({ type: 'command', title: 'Run in terminal: ' + q.slice(1).trim(), sub: 'Opens Terminal', icon: 'terminal', run: () => R.wm.open('terminal', { args: { run: q.slice(1).trim() } }) }); return out; }
    const c = R.calc(q); if (c != null) out.push({ type: 'calc', title: '= ' + c, sub: q.replace(/^=/, ''), icon: 'plus', run: () => { navigator.clipboard && navigator.clipboard.writeText(String(c)).catch(() => {}); R.sim('Result ' + c + ' copied to the clipboard.', 'Calculator'); } });
    const score = (name, kw) => { const n = name.toLowerCase(); if (n === lq) return 100; if (n.startsWith(lq)) return 80; if (n.split(/\s+/).some((w) => w.startsWith(lq))) return 60; if (n.includes(lq)) return 40; if ((kw || '').toLowerCase().includes(lq)) return 20; return 0; };
    R.appList().forEach((a) => { const s = score(a.name, a.keywords + ' ' + (a.desc || '')); if (s) out.push({ type: 'app', s, title: a.name, sub: a.desc || R.groups[a.group], icon: a.icon, app: a.id, run: () => R.wm.open(a.id) }); });
    R.settingsPages.forEach((p) => { const s = score(p.name, p.kw); if (s) out.push({ type: 'setting', s: s - 5, title: p.name, sub: 'Settings', icon: p.icon, run: () => R.wm.open('settings', { args: { page: p.id } }) }); });
    R.fs.walk((it) => { if (it.name.toLowerCase().includes(lq)) out.push({ type: 'file', s: 10, title: it.name, sub: it.path.replace(R.fs.home, '~'), icon: R.kindIcon(R.fs.kind(it.name, it.node)), run: () => R.openPath(it.path) }); });
    out.sort((a, b) => (b.type === 'calc') - (a.type === 'calc') || (b.s || 0) - (a.s || 0));
    const top = out.slice(0, 12);
    top.push({ type: 'web', title: 'Search the web for "' + q + '"', sub: 'RIVEN Browser · private search', icon: 'browser', run: () => R.wm.open('browser', { args: { url: 'riven://search?q=' + encodeURIComponent(q) } }) });
    return top;
  };
  R.openPath = function (path) {
    const n = R.fs.get(path); if (!n) return;
    if (n.type === 'dir') return R.wm.open('files', { args: { path } });
    const k = R.fs.kind(R.fs.base(path), n);
    if (k === 'text') return R.wm.open('editor', { forceNew: false, args: { path } });
    if (k === 'image') return R.wm.open('viewer', { args: { path } });
    R.sim('Opening "' + R.fs.base(path) + '" would hand it to its default application.');
  };

  // ---------------- simulated system telemetry (local, fake) ----------------
  const S = R.sys = {
    cores: 16, cpu: new Array(16).fill(8), cpuTotal: 9, mem: 11.2, memTotal: 32, swap: 0.2, gpu: 6, vram: 2.1, vramTotal: 12, temp: 46, gpuTemp: 41, fan: 980,
    netDown: 120, netUp: 24, diskR: 2, diskW: 1, battery: 87, uptime: 4 * 3600 + 1337,
    hist: { cpu: [], mem: [], gpu: [], down: [], up: [], disk: [] }, procs: [], tickN: 0,
    hw: { cpu: 'AMD Ryzen 7 7800X3D (16 threads)', gpu: 'NVIDIA GeForce RTX 4070 · 12 GB', ram: '32 GB DDR5-6000', disk: 'NVMe 2 TB (Btrfs, encrypted)', board: 'Demo hardware (simulated)' },
  };
  const PROC = [['systemd', 'root', 0.1, 14], ['kwin_wayland', 'len', 2.4, 210], ['riven-shell', 'len', 1.6, 180], ['plasmashell', 'len', 0.9, 320], ['pipewire', 'len', 0.6, 24], ['wireplumber', 'len', 0.2, 18],
    ['NetworkManager', 'root', 0.1, 22], ['rivend', 'root', 0.3, 31], ['riven-privacyd', 'root', 0.4, 28], ['ollama', 'len', 0.0, 640], ['riven-browser', 'len', 3.1, 890], ['riven-browser (renderer)', 'len', 1.8, 420],
    ['konsole', 'len', 0.2, 64], ['dolphin', 'len', 0.1, 92], ['steam', 'len', 0.7, 520], ['Xwayland', 'len', 0.3, 70], ['nft-monitor', 'root', 0.1, 9], ['snapperd', 'root', 0.0, 12], ['clamd', 'clamav', 0.1, 980], ['gamemoded', 'len', 0.0, 6]];
  S.procs = PROC.map((p, i) => ({ pid: 400 + i * 37 + Math.round(Math.random() * 30), name: p[0], user: p[1], cpu: p[2], mem: p[3] }));
  const walk = (v, lo, hi, step) => R.clamp(v + (Math.random() - 0.5) * step, lo, hi);
  S.tick = function () {
    S.tickN++; const load = R.tog('gamemode') && R.tog('gamemode').on ? 30 : 0; const game = S.gameRunning ? 45 : 0;
    S.cpu = S.cpu.map((v) => walk(v * 0.8 + (8 + load + game) * 0.2, 1, 100, 14));
    S.cpuTotal = S.cpu.reduce((a, b) => a + b, 0) / S.cores;
    S.mem = walk(S.mem, 9, 26, 0.25) + (S.aiLoaded ? 0.02 : 0);
    S.gpu = walk(S.gpu * 0.85 + (4 + game * 1.8) * 0.15, 1, 99, 6); S.vram = R.clamp(1.8 + (S.aiLoaded ? 5.4 : 0) + (S.gameRunning ? 3.2 : 0) + Math.random() * 0.2, 0, 12);
    S.temp = walk(S.temp * 0.9 + (40 + S.cpuTotal * 0.5) * 0.1, 35, 88, 1.5); S.gpuTemp = walk(S.gpuTemp * 0.9 + (36 + S.gpu * 0.45) * 0.1, 32, 84, 1.2);
    S.fan = Math.round(800 + (S.temp - 35) * 28);
    S.netDown = Math.max(0, walk(S.netDown, 0, 2400, 160) * (Math.random() < 0.05 ? 3 : 1)); S.netUp = Math.max(0, walk(S.netUp, 0, 400, 30));
    S.diskR = Math.max(0, walk(S.diskR, 0, 300, 16)); S.diskW = Math.max(0, walk(S.diskW, 0, 200, 10));
    S.uptime++;
    S.procs.forEach((p) => { p.cpu = Math.max(0, +(p.cpu * 0.7 + Math.random() * (p.name.includes('browser') || p.name.includes('kwin') ? 4 : 1.2) * 0.3).toFixed(1)); p.mem = Math.max(4, Math.round(p.mem + (Math.random() - 0.5) * 6)); });
    const push = (k, v, n) => { const a = S.hist[k]; a.push(v); if (a.length > (n || 90)) a.shift(); };
    push('cpu', S.cpuTotal); push('mem', S.mem / S.memTotal * 100); push('gpu', S.gpu); push('down', S.netDown); push('up', S.netUp); push('disk', S.diskR + S.diskW);
    R.emit('tick', S);
  };
  S.start = function () { for (let i = 0; i < 90; i++) S.tick(); setInterval(S.tick, 1000); };

  // ---------------- UI helpers (used by app screens) ----------------
  const ui = R.ui = {};
  ui.switch = (on, attrs) => `<button class="rv-switch" role="switch" aria-checked="${!!on}" ${attrs || ''}><span></span></button>`;
  ui.seg = (opts, val, attrs) => `<div class="rv-seg" role="radiogroup" ${attrs || ''}>${opts.map(([v, l]) => `<button role="radio" aria-checked="${String(v) === String(val)}" data-v="${R.esc(v)}">${l}</button>`).join('')}</div>`;
  ui.sim = '<span class="rv-sim" title="In the real OS this would act on the system. In this prototype it is a demonstration.">Simulated</span>';
  ui.badge = (t, kind) => `<span class="rv-badge ${kind ? 'rv-badge-' + kind : ''}">${t}</span>`;
  ui.meter = (pct, cls) => `<div class="rv-meter ${cls || ''}"><i style="width:${R.clamp(pct, 0, 100)}%"></i></div>`;
  ui.empty = (ic, t, s) => `<div class="rv-empty">${icon(ic, 32)}<b>${t}</b>${s ? `<p>${s}</p>` : ''}</div>`;
  ui.tile = (ic, cls) => `<span class="rv-apptile ${cls || ''}">${icon(ic, 18)}</span>`;
  ui.spark = function (cv, data, o) {
    o = o || {}; const dpr = window.devicePixelRatio || 1; const w = cv.clientWidth || cv.width, h = cv.clientHeight || cv.height;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const max = o.max || Math.max(1, ...data) * 1.15; const n = data.length; if (n < 2) return;
    const col = o.color || getComputedStyle(cv).getPropertyValue('--spark').trim() || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#713BDE';
    if (o.grid) { c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { const y = Math.round(h * i / 4) + 0.5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } }
    c.beginPath();
    data.forEach((v, i) => { const x = i / (n - 1) * w, y = h - 2 - (v / max) * (h - 4); i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.strokeStyle = col; c.lineWidth = o.lw || 1.6; c.lineJoin = 'round'; c.stroke();
    if (o.fill !== false) { c.lineTo(w, h); c.lineTo(0, h); c.closePath(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hexA(col, 0.32)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fill(); }
  };
  function hexA(col, a) { if (col.startsWith('#')) { const [r, g, b] = R.hexToRgb(col); return `rgba(${r},${g},${b},${a})`; } return col; }
  ui.bars = function (cv, data, o) {
    o = o || {}; const dpr = window.devicePixelRatio || 1; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const col = o.color || getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const bw = w / data.length; data.forEach((v, i) => { const bh = Math.max(2, v / 100 * (h - 2)); c.fillStyle = hexA(col, 0.35 + v / 160); c.fillRect(i * bw + 1, h - bh, Math.max(1, bw - 2), bh); });
  };
  // progress runner: steps = [[label, ms], ...]; calls onStep(i,label,pct) and done()
  ui.run = function (steps, onStep, done) {
    let i = 0, alive = true; const total = steps.reduce((s, x) => s + x[1], 0); let elapsed = 0;
    const next = () => { if (!alive) return; if (i >= steps.length) { done && done(); return; } const [label, ms] = steps[i]; const t0 = performance.now();
      const frame = () => { if (!alive) return; const t = Math.min(1, (performance.now() - t0) / ms); onStep(i, label, Math.round((elapsed + t * ms) / total * 100), t); if (t < 1) requestAnimationFrame(frame); else { elapsed += ms; i++; next(); } }; frame(); };
    next(); return () => { alive = false; };
  };
  // global delegated behaviour for switches + segmented controls
  document.addEventListener('click', (e) => {
    const sw = e.target.closest('.rv-switch');
    if (sw && !sw.disabled) { const on = sw.getAttribute('aria-checked') !== 'true'; sw.setAttribute('aria-checked', on); sw.dispatchEvent(new CustomEvent('rv-change', { bubbles: true, detail: { on, value: on } })); return; }
    const sb = e.target.closest('.rv-seg > button');
    if (sb) { const seg = sb.parentElement; seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b === sb)); seg.dispatchEvent(new CustomEvent('rv-change', { bubbles: true, detail: { value: sb.dataset.v } })); }
  });
  // context menu
  ui.menu = function (x, y, items) {
    ui.closeMenu();
    const m = R.el(`<div class="rv-menu" role="menu">${items.map((it, i) => it === '-' ? '<hr>' : `<button role="menuitem" data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.icon ? icon(it.icon, 15) : '<i></i>'}<span>${R.esc(it.label)}</span>${it.hint ? `<kbd>${R.esc(it.hint)}</kbd>` : ''}</button>`).join('')}</div>`);
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.min(x, innerWidth - r.width - 6) + 'px'; m.style.top = Math.min(y, innerHeight - r.height - 6) + 'px';
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; ui.closeMenu(); items[+b.dataset.i].run && items[+b.dataset.i].run(); });
    setTimeout(() => document.addEventListener('pointerdown', ui._menuAway = (e) => { if (!m.contains(e.target)) ui.closeMenu(); }, true), 0);
  };
  ui.closeMenu = () => { R.$$('.rv-menu').forEach((m) => m.remove()); if (ui._menuAway) document.removeEventListener('pointerdown', ui._menuAway, true); };
  // simple in-app tab/nav switching: container with [data-nav] buttons and [data-pane] panes
  ui.nav = function (root, onShow) {
    const show = (id) => {
      root.querySelectorAll('[data-nav]').forEach((b) => { const on = b.dataset.nav === id; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
      root.querySelectorAll('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== id; });
      onShow && onShow(id);
    };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-nav]'); if (b && root.contains(b)) show(b.dataset.nav); });
    return show;
  };
  ui.layout = function (win, opts) {
    // standard app frame: sidebar nav (or top tabs, depending on the concept) + panes
    const items = opts.items;
    win.body.innerHTML = `<div class="rv-app ${opts.cls || ''}">
      <nav class="rv-side" aria-label="${R.esc(win.app.name)} sections">
        ${opts.head ? `<div class="rv-side-head">${opts.head}</div>` : ''}
        ${items.map((it) => it === '-' ? '<div class="rv-side-sep"></div>' : typeof it === 'string' ? `<div class="rv-side-label">${it}</div>` : `<button class="rv-side-item" data-nav="${it.id}">${icon(it.icon, 16)}<span>${it.name}</span>${it.badge ? `<em>${it.badge}</em>` : ''}</button>`).join('')}
        ${opts.foot ? `<div class="rv-side-foot">${opts.foot}</div>` : ''}
      </nav>
      <main class="rv-main">${items.filter((i) => i.id).map((it) => `<section class="rv-pane" data-pane="${it.id}" hidden></section>`).join('')}</main></div>`;
    const panes = {}; win.body.querySelectorAll('[data-pane]').forEach((p) => { panes[p.dataset.pane] = p; });
    const rendered = {};
    const show = ui.nav(win.body, (id) => { if (!rendered[id] && opts.render[id]) { rendered[id] = true; opts.render[id](panes[id]); } opts.onShow && opts.onShow(id, panes[id]); });
    return { panes, show, rerender(id) { rendered[id] = false; if (!panes[id].hidden) { rendered[id] = true; opts.render[id](panes[id]); } } };
  };
  ui.head = (title, sub, right) => `<header class="rv-pane-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${right ? `<div class="rv-pane-actions">${right}</div>` : ''}</header>`;
  ui.row = (title, sub, ctrl, ic) => `<div class="rv-row">${ic ? `<span class="rv-row-ico">${icon(ic, 18)}</span>` : ''}<div class="rv-row-txt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div><div class="rv-row-ctrl">${ctrl || ''}</div></div>`;
  ui.ring = (pct, label, size) => { const s = size || 96, r = s / 2 - 7, c = 2 * Math.PI * r; return `<svg class="rv-ring" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="rv-ring-bg"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" class="rv-ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" transform="rotate(-90 ${s / 2} ${s / 2})"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle">${label}</text></svg>`; };

  // procedural cover art for games / media (original, generated)
  ui.art = function (seed, title, o) {
    o = o || {}; let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const hues = [262, 280, 230, 200, 320, 20, 160, 250];
    const h1 = hues[Math.floor(rnd() * hues.length)], h2 = (h1 + 30 + rnd() * 60) % 360;
    const shapes = Array.from({ length: 5 }, () => { const x = rnd() * 100, y = rnd() * 100, r = 20 + rnd() * 50; return `<circle cx="${x}%" cy="${y}%" r="${r}%" fill="hsla(${rnd() > 0.5 ? h1 : h2},70%,${30 + rnd() * 30}%,${0.25 + rnd() * 0.35})"/>`; }).join('');
    const ridge = `<path d="M0 ${70 + rnd() * 10} L${20 + rnd() * 10} ${55 + rnd() * 15} L${45 + rnd() * 10} ${68 + rnd() * 10} L${65 + rnd() * 10} ${48 + rnd() * 15} L100 ${62 + rnd() * 10} L100 100 L0 100 Z" fill="hsla(${h1},40%,6%,.85)"/>`;
    return `<svg class="rv-art" viewBox="0 0 100 ${o.tall ? 140 : 56}" preserveAspectRatio="xMidYMid slice"><defs><filter id="bl${s % 9999}"><feGaussianBlur stdDeviation="6"/></filter><linearGradient id="g${s % 9999}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h1},45%,14%)"/><stop offset="1" stop-color="hsl(${h2},55%,6%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g${s % 9999})"/><g filter="url(#bl${s % 9999})">${shapes}</g><svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">${ridge}</svg>${title ? `<text x="7" y="${o.tall ? 128 : 48}" class="rv-art-title">${R.esc(title)}</text>` : ''}</svg>`;
  };

  // ---------------- keyboard ----------------
  function globalKeys(e) {
    if (R.config.onKey && R.config.onKey(e) === false) return;
    const typing = e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]');
    if (e.altKey && e.key === 'Tab') { e.preventDefault(); wm.cycle(e.shiftKey ? -1 : 1); return; }
    if (e.key === 'Escape') { ui.closeMenu(); if (wm.overviewOn) wm.overview(false); R.emit('escape'); }
    if (typing) return;
    if (e.altKey && e.key === 'F4') { e.preventDefault(); wm.toggleFocused('close'); }
  }
})();
