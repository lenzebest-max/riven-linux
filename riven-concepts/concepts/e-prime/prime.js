/* Concept E: RIVEN Prime. The original RIVEN identity: premium minimal desktop with a
   floating dock island, a status island, Modes (Daily / Play / Secure / Create), a
   chamfered launcher and the Fault mark. Plasma-based session in the real OS. */
(function () {
  'use strict';
  const R = Riven, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);
  const MODES = {
    daily: { name: 'Daily', icon: 'home', pins: ['files', 'browser', 'terminal', 'apphub', 'editor', 'settings'], desc: 'Everyday apps, balanced power' },
    play: { name: 'Play', icon: 'gaming', pins: ['gaming', 'browser', 'monitor', 'ai', 'transfer', 'settings'], desc: 'Game mode on, alerts held' },
    secure: { name: 'Secure', icon: 'security', pins: ['security', 'netscope', 'terminal', 'privacy', 'vms', 'browser'], desc: 'Onion routing for messengers, lab tools pinned' },
    create: { name: 'Create', icon: 'brush', pins: ['ai', 'files', 'editor', 'viewer', 'apphub', 'browser'], desc: 'AI Studio and media tools' },
  };
  let mode = 'daily';

  R.init({
    id: 'prime', name: 'RIVEN Prime', mark: 'fault', appNav: 'sidebar', terminalPrompt: 'riven',
    sessionName: 'KDE Plasma 6 + RIVEN Shell (Prime)',
    defaultAccent: '#713BDE', defaultWallpaper: 'live',
    extraWallpapers: [{ id: 'live', name: 'Riven Flow (live)', note: 'Animated version of the default wallpaper', css: 'radial-gradient(ellipse at 70% 30%, #3a1d86, #09090F 70%)' }],
    layer: $('#pr-layer'), toastHost: $('#pr-toasts'),
    workArea: () => { const r = $('#pr-layer').getBoundingClientRect(); const dockLeft = R.pref('dockPos') === 'left'; return { x: dockLeft ? 84 : 0, y: 0, w: r.width - (dockLeft ? 84 : 0), h: r.height - (dockLeft ? 0 : 76) }; },
    wm: { controls: 'right', controlStyle: 'icons', gaps: 12 },
    desktopOptions: [
      { id: 'dockPos', label: 'Dock position', type: 'seg', options: [['bottom', 'Bottom'], ['left', 'Left']], value: 'bottom', icon: 'layers' },
      { id: 'dockStyle', label: 'Dock style', type: 'seg', options: [['islands', 'Floating islands'], ['bar', 'Full-width bar']], value: 'islands', icon: 'sidebar', desc: 'Islands float over the wallpaper; the bar is classic Plasma.' },
      { id: 'widgets', label: 'Desktop widgets', type: 'switch', value: true, icon: 'grid', desc: 'Clock, system and mode widgets.' },
      { id: 'icons', label: 'Desktop icons', type: 'switch', value: true, icon: 'files' },
      { id: 'cut', label: 'Cut corners', type: 'switch', value: true, icon: 'hex', desc: 'The RIVEN chamfer on the launcher and panels.' },
    ],
    shortcuts: [['Alt + Space', 'Open the launcher'], ['Alt + A', 'Quick settings'], ['Alt + N', 'Notifications'], ['Alt + W', 'Overview of all windows'], ['Alt + T', 'Terminal'], ['Alt + 1…4', 'Switch workspace'], ['Alt + M', 'Next mode'], ['Alt + ←/→', 'Snap window left/right'], ['Alt + ↑', 'Maximise']],
    onKey: keys,
  });

  // ------------------------------------------------------------------ boot + login
  const boot = $('#pr-boot'), login = $('#pr-login'), desk = $('#pr-desktop');
  function runBoot(next) {
    boot.innerHTML = `<div class="pr-boot-mark">${RivenBrand.mark('fault', { size: 96 })}</div><div class="pr-boot-word">${RivenBrand.wordmarkSvg(16)}</div><div class="pr-boot-bar"><i></i></div><button class="pr-boot-skip">Skip</button>`;
    boot.classList.add('on');
    let done = false; const fin = () => { if (done) return; done = true; boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 380); };
    boot.querySelector('.pr-boot-skip').onclick = fin; boot.onclick = fin;
    setTimeout(fin, R.pref('motion') === 'reduced' ? 200 : 2300);
  }
  function showLogin() {
    login.hidden = false;
    login.innerHTML = `<div class="pr-login-bg"></div>
      <div class="pr-login-clock"><b data-lc></b><span data-ld></span></div>
      <form class="pr-login-card" autocomplete="off">
        <div class="pr-login-av">${esc(R.state.user.full[0])}</div>
        <h2>${esc(R.state.user.full)}</h2>
        <label class="pr-pass">${icon('lock', 15)}<input type="password" placeholder="Password" aria-label="Password"><button aria-label="Sign in">${icon('right', 16)}</button></label>
        <p class="pr-login-hint">Prototype: any password, or just press Enter.</p>
      </form>
      <div class="pr-login-foot">
        <div class="pr-login-brand">${RivenBrand.mark('fault', { size: 20 })}${RivenBrand.wordmarkSvg(10)}</div>
        <div class="pr-login-acts"><label class="pr-session">${icon('layers', 14)}<select aria-label="Session"><option>Plasma (RIVEN Prime)</option><option>Hyprland</option></select></label>
        <button data-sim="Accessibility: screen reader, on-screen keyboard, larger text." aria-label="Accessibility">${icon('accessibility', 16)}</button><button data-sim="Restart and shut down are disabled in the prototype." aria-label="Power">${icon('power', 16)}</button></div></div>`;
    const tick = () => { login.querySelector('[data-lc]').textContent = R.time(); login.querySelector('[data-ld]').textContent = R.date(); };
    tick(); const t = setInterval(tick, 5000);
    const inp = login.querySelector('input'); setTimeout(() => inp.focus(), 100);
    login.addEventListener('click', (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); });
    login.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); clearInterval(t);
      if (login.querySelector('select').value === 'Hyprland') R.sim('The Hyprland session is explored in concept C (Cipher). Signing in to Plasma.');
      login.classList.add('out'); setTimeout(() => { login.hidden = true; login.classList.remove('out'); startDesktop(); }, 420);
    });
  }
  R.lock = () => { desk.classList.add('pr-locked'); showLogin(); };

  // ------------------------------------------------------------------ desktop
  let started = false;
  function startDesktop() {
    desk.hidden = false; desk.classList.remove('pr-locked'); desk.classList.add('pr-enter'); setTimeout(() => desk.classList.remove('pr-enter'), 900);
    if (started) return; started = true;
    buildPanel(); buildWidgets(); buildIcons(); live();
    R.on('wins', drawTasks); R.on('notifications', drawBadge); R.on('toggles', () => { drawTray(); if (!$('.pr-quick').hidden) drawQuick(); });
    R.on('pref', (k) => { if (['dockPos', 'dockStyle', 'widgets', 'icons', 'cut'].includes(k)) { applyLayout(); } });
    R.on('workspace', drawTray); R.on('wallpaper', live); R.on('clock', drawTray);
    applyLayout();
    if (Q.get('open')) Q.get('open').split(',').forEach((a, i) => setTimeout(() => R.wm.open(a), 120 * i));
    else setTimeout(() => R.notify({ app: 'RIVEN', icon: 'hex', title: 'Welcome to RIVEN Prime', body: 'Open the launcher (Alt + Space), try a Mode, or right-click the desktop to customise.', actions: [{ label: 'Open Command Center', run: () => R.wm.open('command') }] }), 900);
    const ui = Q.get('ui'); if (ui) setTimeout(() => toggle(ui === 'launcher' ? '.pr-launcher' : ui === 'quick' ? '.pr-quick' : ui === 'notifications' ? '.pr-notif' : '.pr-custom', true), 600);
  }
  function applyLayout() {
    const d = desk.classList;
    d.toggle('pr-dock-left', R.pref('dockPos') === 'left'); d.toggle('pr-dock-bar', R.pref('dockStyle') === 'bar');
    d.toggle('pr-no-widgets', !R.pref('widgets')); d.toggle('pr-no-icons', !R.pref('icons')); d.toggle('pr-no-cut', !R.pref('cut'));
    R.wm.wins.forEach((w) => { if (w.max) R.wm.toggleMax(w, true); }); if (R.wm.mode === 'tile') R.wm.relayout();
  }

  // ------------------------------------------------------------------ panel (dock island + status island)
  const panel = $('.pr-panel');
  function buildPanel() {
    panel.innerHTML = `<div class="pr-island pr-dock">
        <button class="pr-start" data-act="launcher" aria-label="Launcher" title="Launcher (Alt + Space)">${RivenBrand.mark('fault', { size: 22 })}</button>
        <button class="pr-mode" data-act="mode" title="Mode (Alt + M)"><span class="pr-mode-ico"></span><b></b></button>
        <i class="pr-sep"></i><div class="pr-tasks"></div></div>
      <div class="pr-island pr-status">
        <div class="pr-ws" aria-label="Workspaces"></div><i class="pr-sep"></i>
        <button class="pr-tray" data-act="quick" title="Quick settings (Alt + A)"></button><i class="pr-sep"></i>
        <button class="pr-clock" data-act="notif" title="Notifications (Alt + N)"><b></b><span></span><em class="pr-badge" hidden></em></button></div>`;
    panel.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]'); if (a) { const act = a.dataset.act; if (act === 'launcher') toggle('.pr-launcher'); if (act === 'quick') toggle('.pr-quick'); if (act === 'notif') toggle('.pr-notif'); if (act === 'mode') modeMenu(a); return; }
      const ws = e.target.closest('[data-ws]'); if (ws) R.wm.setWorkspace(+ws.dataset.ws);
      const t = e.target.closest('[data-task]'); if (t) taskClick(t);
    });
    panel.addEventListener('contextmenu', (e) => {
      const t = e.target.closest('[data-task]'); e.preventDefault();
      if (!t) return R.ui.menu(e.clientX, e.clientY, [{ label: 'Customise desktop…', icon: 'sliders', run: () => toggle('.pr-custom', true) }, { label: 'Dock on the left', icon: 'sidebar', run: () => R.setPref('dockPos', R.pref('dockPos') === 'left' ? 'bottom' : 'left') }]);
      const id = t.dataset.task, w = R.wm.wins.find((x) => x.appId === id);
      R.ui.menu(e.clientX, e.clientY, [{ label: 'New window', icon: 'plus', run: () => R.wm.open(id, { forceNew: true }) }, w ? { label: 'Move to workspace ' + (w.ws % 4 + 1), icon: 'overview', run: () => R.wm.moveToWorkspace(w, w.ws % 4 + 1) } : null, '-', { label: MODES[mode].pins.includes(id) ? 'Unpin from dock' : 'Pin to dock', icon: 'pin', run: () => { const p = MODES[mode].pins; const i = p.indexOf(id); i >= 0 ? p.splice(i, 1) : p.push(id); drawTasks(); } }, w ? { label: 'Close', icon: 'close', run: () => R.wm.close(w) } : null].filter(Boolean));
    });
    drawTasks(); drawTray(); drawBadge(); drawMode();
  }
  function taskClick(t) {
    const id = t.dataset.task; const ws = R.wm.wins.filter((w) => w.appId === id);
    if (!ws.length) { t.classList.add('pr-bounce'); setTimeout(() => t.classList.remove('pr-bounce'), 500); R.wm.open(id); return; }
    const w = ws.find((x) => x.ws === R.wm.workspace) || ws[0];
    if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws);
    if (R.wm.focused === w && !w.min) R.wm.minimize(w, true); else { R.wm.minimize(w, false); R.wm.focus(w); }
  }
  function drawTasks() {
    const box = $('.pr-tasks'); if (!box) return;
    const ids = MODES[mode].pins.slice(); R.wm.wins.forEach((w) => { if (!ids.includes(w.appId)) ids.push(w.appId); });
    box.innerHTML = ids.map((id) => { const a = R.apps[id]; if (!a) return ''; const ws = R.wm.wins.filter((w) => w.appId === id); const foc = R.wm.focused && R.wm.focused.appId === id;
      return `<button class="pr-task ${ws.length ? 'run' : ''} ${foc ? 'foc' : ''}" data-task="${id}" aria-label="${esc(a.name)}"><span class="pr-tip">${esc(a.name)}</span>${icon(a.icon, 20)}<i>${ws.length > 1 ? '<b></b><b></b>' : '<b></b>'}</i></button>`; }).join('');
  }
  function drawTray() {
    const ws = $('.pr-ws'); if (!ws) return;
    ws.innerHTML = [1, 2, 3, 4].map((n) => `<button data-ws="${n}" class="${n === R.wm.workspace ? 'on' : ''} ${R.wm.wins.some((w) => w.ws === n) ? 'has' : ''}" aria-label="Workspace ${n}"></button>`).join('');
    $('.pr-tray').innerHTML = `${R.tog('tor').on ? icon('layers', 15, 'pr-tray-acc') : ''}${R.tog('vpn').on ? icon('lock', 15, 'pr-tray-acc') : ''}${R.tog('gamemode').on ? icon('gaming', 15, 'pr-tray-acc') : ''}${icon(R.tog('wifi').on ? 'wifi' : 'close', 16)}${icon(R.state.volume ? 'volume' : 'mute', 16)}${icon('battery', 17)}<span class="pr-batt">${R.sys.battery}%</span>`;
    const c = $('.pr-clock'); c.querySelector('b').textContent = R.time(); c.querySelector('span').textContent = new Date().toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function drawBadge() { const b = $('.pr-badge'); if (!b) return; const n = R.state.notifications.length; b.hidden = !n; b.textContent = n > 9 ? '9+' : n; if (!$('.pr-notif').hidden) drawNotif(); }
  function drawMode() { const m = MODES[mode]; const b = $('.pr-mode'); b.querySelector('.pr-mode-ico').innerHTML = icon(m.icon, 15); b.querySelector('b').textContent = m.name; desk.dataset.mode = mode; const w = $('.pr-w-mode'); if (w) w.innerHTML = modeWidget(); }
  function modeMenu(anchor) {
    const r = anchor.getBoundingClientRect();
    R.ui.menu(r.left, r.top - 8 - 4 * 38 - 20, Object.entries(MODES).map(([id, m]) => ({ label: m.name + (id === mode ? '  ✓' : '') + ' — ' + m.desc, icon: m.icon, run: () => setMode(id) })));
  }
  function setMode(id) {
    if (id === mode) return; mode = id;
    R.toggle('gamemode', id === 'play'); R.toggle('dnd', id === 'play'); R.toggle('tor', id === 'secure');
    drawMode(); drawTasks();
    R.notify({ app: 'Modes', icon: MODES[id].icon, title: MODES[id].name + ' mode', body: MODES[id].desc + '. Modes change pinned apps and a few toggles; they never block an app.' });
  }

  // ------------------------------------------------------------------ popovers
  function toggle(sel, force) {
    const el = $(sel); const open = force != null ? force : el.hidden;
    ['.pr-launcher', '.pr-quick', '.pr-notif', '.pr-custom'].forEach((s) => { if (s !== sel) close(s); });
    if (!open) return close(sel);
    if (sel === '.pr-launcher') drawLauncher(); if (sel === '.pr-quick') drawQuick(); if (sel === '.pr-notif') drawNotif(); if (sel === '.pr-custom') drawCustom();
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    if (sel === '.pr-launcher') setTimeout(() => el.querySelector('input').focus(), 30);
  }
  function close(sel) { const el = $(sel); if (el.hidden) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 200); }
  const closeAll = () => ['.pr-launcher', '.pr-quick', '.pr-notif', '.pr-custom'].forEach(close);
  R.on('escape', closeAll);
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pr-pop, .pr-panel, .rv-menu')) closeAll(); });

  // launcher
  let lcat = 'all';
  function drawLauncher() {
    const L = $('.pr-launcher');
    const cats = [['all', 'All apps', 'grid'], ['riven', 'RIVEN Centers', 'hex'], ['everyday', 'Everyday', 'star'], ['system', 'System', 'settings']];
    L.innerHTML = `<div class="pr-l-search">${icon('search', 18)}<input placeholder="Search apps, settings, files — or type =2+2 or >command" aria-label="Search"><kbd>Esc</kbd></div>
      <div class="pr-l-body"><nav class="pr-l-cats">${cats.map(([id, n, ic]) => `<button data-cat="${id}" class="${id === lcat ? 'on' : ''}">${icon(ic, 16)}<span>${n}</span></button>`).join('')}
        <div class="pr-l-user"><div class="rv-avatar">${esc(R.state.user.full[0])}</div><div><b>${esc(R.state.user.full)}</b><span>riven · ${MODES[mode].name} mode</span></div></div></nav>
        <div class="pr-l-main"><div class="pr-l-grid"></div><div class="pr-l-results" hidden></div></div>
        <aside class="pr-l-side"><h4>Recent</h4>${['/home/len/Documents/notes.md', '/home/len/Documents/threat-model.md', '/home/len/Desktop/Welcome to RIVEN.md', '/home/len/Pictures/Wallpapers'].map((p) => `<button data-path="${p}">${icon(p.endsWith('.md') ? 'filetext' : 'folder', 15)}<span>${esc(R.fs.base(p))}</span></button>`).join('')}
          <h4>Quick actions</h4><button data-qa="screenshot">${icon('camera', 15)}<span>Screenshot</span></button><button data-qa="lock">${icon('lock', 15)}<span>Lock screen</span></button><button data-qa="custom">${icon('sliders', 15)}<span>Customise desktop</span></button>
          <div class="pr-l-power"><button data-qa="sleep" title="Sleep">${icon('moon', 16)}</button><button data-qa="restart" title="Restart">${icon('refresh', 16)}</button><button data-qa="power" title="Shut down">${icon('power', 16)}</button></div></aside></div>`;
    const grid = L.querySelector('.pr-l-grid'), res = L.querySelector('.pr-l-results'), inp = L.querySelector('input');
    const drawGrid = () => { const list = R.appList(lcat === 'all' ? null : lcat).sort((a, b) => a.name.localeCompare(b.name)); grid.innerHTML = list.map((a) => `<button class="pr-l-app" data-app="${a.id}"><span>${icon(a.icon, 24)}</span><b>${esc(a.name)}</b></button>`).join(''); };
    drawGrid();
    let sel = 0, items = [];
    const drawRes = () => { const q = inp.value; res.hidden = !q; grid.hidden = !!q; if (!q) return; items = R.search(q); sel = 0; res.innerHTML = items.map((it, i) => `<button class="pr-l-res ${i === 0 ? 'sel' : ''}" data-i="${i}"><span class="pr-l-res-ico">${icon(it.icon, 18)}</span><div><b>${esc(it.title)}</b><small>${esc(it.sub || '')}</small></div><em>${it.type}</em></button>`).join(''); };
    inp.addEventListener('input', drawRes);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = R.clamp(sel + (e.key === 'ArrowDown' ? 1 : -1), 0, items.length - 1); res.querySelectorAll('.pr-l-res').forEach((b, i) => b.classList.toggle('sel', i === sel)); }
      if (e.key === 'Enter' && items[sel]) { items[sel].run(); close('.pr-launcher'); }
      if (e.key === 'Escape') close('.pr-launcher');
    });
    L.onclick = (e) => {
      const c = e.target.closest('[data-cat]'); if (c) { lcat = c.dataset.cat; L.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b === c)); inp.value = ''; drawRes(); drawGrid(); return; }
      const a = e.target.closest('[data-app]'); if (a) { R.wm.open(a.dataset.app); close('.pr-launcher'); return; }
      const r = e.target.closest('[data-i]'); if (r) { items[+r.dataset.i].run(); close('.pr-launcher'); return; }
      const p = e.target.closest('[data-path]'); if (p) { R.openPath(p.dataset.path); close('.pr-launcher'); return; }
      const q = e.target.closest('[data-qa]'); if (q) { const k = q.dataset.qa; close('.pr-launcher'); if (k === 'lock') R.lock(); else if (k === 'custom') toggle('.pr-custom', true); else if (k === 'screenshot') { desk.classList.add('pr-flash'); setTimeout(() => desk.classList.remove('pr-flash'), 300); R.notify({ app: 'Screenshot', icon: 'camera', title: 'Screenshot (simulated)', body: 'Spectacle would save it to ~/Pictures/Screenshots.' }); } else R.sim({ sleep: 'Sleep', restart: 'Restart', power: 'Shut down' }[k] + ' is disabled in the prototype.'); }
    };
  }
  // quick settings
  function drawQuick() {
    const Qe = $('.pr-quick');
    Qe.innerHTML = `<div class="pr-q-grid">${R.toggles.slice(0, 9).map((t) => `<button class="pr-q ${t.on ? 'on' : ''}" data-tog="${t.id}">${icon(t.icon, 18)}<span><b>${t.name}</b><small>${esc(t.sub)}</small></span></button>`).join('')}</div>
      <div class="pr-q-sliders"><label>${icon('volume', 16)}<input type="range" class="rv-range" min="0" max="100" value="${R.state.volume}" data-lvl="volume" aria-label="Volume"><span>${R.state.volume}</span></label><label>${icon('sun', 16)}<input type="range" class="rv-range" min="10" max="100" value="${R.state.brightness}" data-lvl="brightness" aria-label="Brightness"><span>${R.state.brightness}</span></label></div>
      <div class="pr-q-media"><div class="pr-q-art">${R.ui.art('static-bloom', '')}</div><div><b>Static Bloom</b><small>Night Drive · local file</small></div><button class="rv-icon-btn" data-sim="Media controls would talk to the player over MPRIS.">${icon('play', 16)}</button></div>
      <div class="pr-q-foot"><span>${icon('battery', 15)} ${R.sys.battery}% · AC</span><button class="rv-icon-btn" data-open="settings" title="Settings">${icon('settings', 16)}</button><button class="rv-icon-btn" data-lock title="Lock">${icon('lock', 16)}</button><button class="rv-icon-btn" data-sim="Shut down is disabled in the prototype." title="Power">${icon('power', 16)}</button></div>`;
    Qe.onclick = (e) => { const t = e.target.closest('[data-tog]'); if (t) R.toggle(t.dataset.tog); const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); const o = e.target.closest('[data-open]'); if (o) { R.wm.open(o.dataset.open); close('.pr-quick'); } if (e.target.closest('[data-lock]')) { close('.pr-quick'); R.lock(); } };
    Qe.oninput = (e) => { const l = e.target.closest('[data-lvl]'); if (l) { R.setLevel(l.dataset.lvl, +l.value); l.nextElementSibling.textContent = l.value; drawTray(); } };
  }
  // notifications
  function drawNotif() {
    const N = $('.pr-notif'); const d = new Date();
    const first = new Date(d.getFullYear(), d.getMonth(), 1), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
    N.innerHTML = `<div class="pr-n-head"><div><b>${R.date(d, { weekday: 'long' })}</b><span>${R.date(d, { month: 'long', day: 'numeric', year: 'numeric' })}</span></div><button class="pr-n-dnd ${R.state.dnd ? 'on' : ''}" data-dnd>${icon('moon', 14)} Focus</button></div>
      <div class="pr-cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: days }, (_, i) => `<span class="${i + 1 === d.getDate() ? 'today' : ''}">${i + 1}</span>`).join('')}</div>
      <div class="pr-n-list-head"><b>Notifications</b>${R.state.notifications.length ? '<button data-clear>Clear all</button>' : ''}</div>
      <div class="pr-n-list">${R.state.notifications.length ? R.state.notifications.map((n) => `<div class="pr-n"><span class="pr-n-ico">${icon(n.icon, 16)}</span><div><small>${esc(n.app)} · ${R.ago(n.t)}</small><b>${esc(n.title)}</b><p>${esc(n.body || '')}</p></div><button data-x="${n.id}" aria-label="Dismiss">${icon('close', 12)}</button></div>`).join('') : `<div class="pr-n-empty">${icon('bell', 22)}<span>You're all caught up</span></div>`}</div>`;
    N.onclick = (e) => { if (e.target.closest('[data-clear]')) R.clearNotifications(); const x = e.target.closest('[data-x]'); if (x) R.dismiss(x.dataset.x); if (e.target.closest('[data-dnd]')) { R.toggle('dnd'); drawNotif(); } };
  }
  // customise panel
  function drawCustom() {
    const C = $('.pr-custom');
    C.innerHTML = `<div class="pr-c-head"><b>Customise</b><button class="rv-icon-btn" data-close aria-label="Close">${icon('close', 15)}</button></div>
      <h4>Wallpaper</h4><div class="pr-c-walls">${R.wallpaperList().map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.name)}" style="background:${w.css || `url('${w.url}') center/cover`}"></button>`).join('')}</div>
      <h4>Accent</h4><div class="pr-c-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${a.name}"></button>`).join('')}</div>
      <h4>Layout</h4>${R.config.desktopOptions.map((o) => `<div class="pr-c-row"><span>${o.label}</span>${o.type === 'switch' ? R.ui.switch(R.pref(o.id), `data-pref="${o.id}"`) : R.ui.seg(o.options, R.pref(o.id), `data-pref="${o.id}"`)}</div>`).join('')}
      <div class="pr-c-row"><span>Windows</span>${R.ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm')}</div>
      <div class="pr-c-row"><span>Glass</span>${R.ui.switch(R.pref('transparency'), 'data-pref="transparency"')}</div>
      <button class="rv-btn rv-btn-sm rv-btn-block" data-open="settings">All appearance settings</button>`;
    C.onclick = (e) => { if (e.target.closest('[data-close]')) close('.pr-custom'); const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); drawCustom(); } const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); drawCustom(); } if (e.target.closest('[data-open]')) { R.wm.open('settings', { args: { page: 'appearance' } }); close('.pr-custom'); } };
    C.addEventListener('rv-change', (e) => { const p = e.target.closest('[data-pref]'); if (p) R.setPref(p.dataset.pref, e.detail.value); if (e.target.closest('[data-wm]')) R.wm.setMode(e.detail.value); });
  }

  // ------------------------------------------------------------------ desktop widgets + icons
  function modeWidget() { const m = MODES[mode]; return `<div class="pr-w-mode-ico">${icon(m.icon, 18)}</div><div><small>Mode</small><b>${m.name}</b></div><div class="pr-w-mode-btns">${Object.entries(MODES).map(([id, x]) => `<button data-mode="${id}" class="${id === mode ? 'on' : ''}" title="${x.name}">${icon(x.icon, 14)}</button>`).join('')}</div>`; }
  function buildWidgets() {
    const W = $('.pr-widgets');
    W.innerHTML = `<div class="pr-w-clock"><b data-wc></b><span data-wd></span></div>
      <div class="pr-w-card pr-w-sys"><div class="pr-w-row"><span>CPU</span><b data-ws="cpu"></b></div><canvas data-wcv="cpu"></canvas><div class="pr-w-row"><span>GPU</span><b data-ws="gpu"></b></div><canvas data-wcv="gpu"></canvas><div class="pr-w-row"><span>Memory</span><b data-ws="mem"></b></div></div>
      <div class="pr-w-card pr-w-mode">${modeWidget()}</div>
      <div class="pr-w-card pr-w-sec"><div class="pr-w-row"><span>${icon('security', 14)} Protected</span><i class="rv-dot rv-dot-ok"></i></div><div class="pr-w-row"><span>${icon('privacy', 14)} No telemetry</span><i class="rv-dot rv-dot-ok"></i></div><div class="pr-w-row"><span>${icon('update', 14)} 5 updates</span><button data-open="updates">View</button></div></div>`;
    const upd = () => { W.querySelector('[data-wc]').textContent = R.time(); W.querySelector('[data-wd]').textContent = R.date(); const S = R.sys; W.querySelector('[data-ws=cpu]').textContent = S.cpuTotal.toFixed(0) + '%'; W.querySelector('[data-ws=gpu]').textContent = S.gpu.toFixed(0) + '%'; W.querySelector('[data-ws=mem]').textContent = S.mem.toFixed(1) + ' / 32 GB'; if (!desk.classList.contains('pr-no-widgets')) { R.ui.spark(W.querySelector('[data-wcv=cpu]'), S.hist.cpu.slice(-50), { max: 100 }); R.ui.spark(W.querySelector('[data-wcv=gpu]'), S.hist.gpu.slice(-50), { max: 100, color: '#A879FF' }); } };
    upd(); R.on('tick', upd);
    W.addEventListener('click', (e) => { const m = e.target.closest('[data-mode]'); if (m) setMode(m.dataset.mode); const o = e.target.closest('[data-open]'); if (o) R.wm.open(o.dataset.open); });
  }
  function buildIcons() {
    const I = $('.pr-icons');
    const items = [['Home', 'folder', () => R.wm.open('files')], ['Welcome to RIVEN.md', 'filetext', () => R.openPath('/home/len/Desktop/Welcome to RIVEN.md')], ['Command Center', 'command', () => R.wm.open('command')], ['Trash', 'trash', () => R.wm.open('files', { args: { path: '/trash' } })]];
    I.innerHTML = items.map(([n, ic], i) => `<button class="pr-icon" data-i="${i}"><span>${icon(ic, 28)}</span><b>${esc(n)}</b></button>`).join('');
    I.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; I.querySelectorAll('.pr-icon').forEach((x) => x.classList.toggle('sel', x === b)); });
    I.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-i]'); if (b) items[+b.dataset.i][2](); });
  }
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.rv-win, .pr-panel, .pr-pop')) return; e.preventDefault();
    R.ui.menu(e.clientX, e.clientY, [
      { label: 'Customise desktop…', icon: 'sliders', run: () => toggle('.pr-custom', true) }, { label: 'Next wallpaper', icon: 'image', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
      { label: R.pref('widgets') ? 'Hide widgets' : 'Show widgets', icon: 'grid', run: () => R.setPref('widgets', !R.pref('widgets')) }, '-',
      { label: 'Open terminal here', icon: 'terminal', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: '/home/len/Desktop' } }) }, { label: 'New text file', icon: 'filetext', run: () => { R.fs.write('/home/len/Desktop/untitled.txt', ''); R.openPath('/home/len/Desktop/untitled.txt'); } }, '-',
      { label: 'Display settings', icon: 'display', run: () => R.wm.open('settings', { args: { page: 'display' } }) }, { label: 'Window overview', icon: 'overview', hint: 'Alt+W', run: () => R.wm.overview(true) },
    ]);
  });

  // ------------------------------------------------------------------ live wallpaper (canvas)
  let raf = null;
  function live() {
    const cv = $('.pr-live'); const on = R.state.wallpaper === 'live'; cv.hidden = !on; cancelAnimationFrame(raf); if (!on) return;
    const c = cv.getContext('2d'); let t0 = performance.now(), last = 0;
    const size = () => { cv.width = Math.round(innerWidth / 3); cv.height = Math.round(innerHeight / 3); }; size(); window.addEventListener('resize', size);
    const bands = [{ y: .9, a: .1, f: 1.4, s: .05, w: .26, c: [42, 19, 102], o: .85 }, { y: .8, a: .12, f: 1.6, s: .05, w: .16, c: [113, 59, 222], o: .5 }, { y: .76, a: .09, f: 2.3, s: .07, w: .05, c: [168, 121, 255], o: .45 }];
    const frame = (now) => {
      raf = requestAnimationFrame(frame); if (now - last < 50) return; last = now; if (R.pref('motion') === 'reduced' && now - t0 > 100) return;
      const t = (now - t0) / 1000, W = cv.width, H = cv.height; c.fillStyle = '#09090F'; c.fillRect(0, 0, W, H);
      bands.forEach((b) => { c.beginPath(); for (let x = 0; x <= W; x += 4) { const u = x / W; const y = H * (b.y - u * .55 + Math.sin(u * b.f * 3 + t * b.s * 6) * b.a); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = H * b.w; c.strokeStyle = `rgba(${b.c.join(',')},${b.o})`; c.lineCap = 'round'; c.stroke(); });
      c.beginPath(); for (let x = 0; x <= W; x += 3) { const u = x / W; const y = H * (.74 - u * .55 + Math.sin(u * 2.3 * 3 + t * .07 * 6) * .09); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 1; c.strokeStyle = 'rgba(232,229,240,.55)'; c.stroke();
    };
    raf = requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------ switcher (Alt+Tab visual) + keys
  function keys(e) {
    if (!desk.hidden && !login.hidden) return;
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    if (e.code === 'Space') { e.preventDefault(); toggle('.pr-launcher'); return false; }
    if (k === 'a') { e.preventDefault(); toggle('.pr-quick'); return false; }
    if (k === 'n') { e.preventDefault(); toggle('.pr-notif'); return false; }
    if (k === 'w') { e.preventDefault(); R.wm.overview(); return false; }
    if (k === 't') { e.preventDefault(); R.wm.open('terminal', { forceNew: true }); return false; }
    if (k === 'm') { e.preventDefault(); const ids = Object.keys(MODES); setMode(ids[(ids.indexOf(mode) + 1) % ids.length]); return false; }
    if (/^[1-4]$/.test(k)) { e.preventDefault(); R.wm.setWorkspace(+k); return false; }
    const f = R.wm.focused;
    if (f && e.key === 'ArrowLeft') { e.preventDefault(); R.wm.snapTo(f, 'left'); return false; }
    if (f && e.key === 'ArrowRight') { e.preventDefault(); R.wm.snapTo(f, 'right'); return false; }
    if (f && e.key === 'ArrowUp') { e.preventDefault(); R.wm.toggleMax(f, true); return false; }
    if (f && e.key === 'ArrowDown') { e.preventDefault(); if (f.max) R.wm.toggleMax(f, false); else R.wm.minimize(f, true); return false; }
  }

  // ------------------------------------------------------------------ start
  if (Q.has('skip')) { boot.remove(); startDesktop(); }
  else if (Q.has('login')) { boot.remove(); showLogin(); }
  else runBoot(showLogin);
})();
