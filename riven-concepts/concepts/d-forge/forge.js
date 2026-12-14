/* Concept D: RIVEN Forge. The customizable power-user desktop: a full-width Plasma-style
   panel you can move, resize and float; desktop widgets you add, drag, resize and remove in
   Edit Mode; and the Theme Forge, which switches complete RIVEN looks in one click.
   Everything runs in this page only. Nothing touches the host computer. */
(function () {
  'use strict';
  const R = Riven, $ = R.$, $$ = R.$$, esc = R.esc;
  const Q = new URLSearchParams(location.search);
  const root = document.documentElement;
  const G = 20; // widget grid cell (px)
  const store = {
    get(k, d) { try { const v = localStorage.getItem('riven.forge.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('riven.forge.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked: layout lives for this session only */ } },
    del(k) { try { localStorage.removeItem('riven.forge.' + k); } catch (e) {} },
  };

  // ------------------------------------------------------------------ global themes
  const EXTRA_WALLS = [
    { id: 'fg-ember', name: 'Forge Ember', note: 'Warm coals under brushed steel. Part of the Ember global theme.', css: 'radial-gradient(ellipse 70% 55% at 88% 108%, rgba(227, 113, 58, .55), transparent 62%), radial-gradient(ellipse 45% 35% at 10% -6%, rgba(227, 113, 58, .16), transparent 70%), repeating-linear-gradient(115deg, rgba(255, 255, 255, .014) 0 2px, transparent 2px 10px), linear-gradient(160deg, #140e0b, #0a0807 62%)' },
    { id: 'fg-glacier', name: 'Glacier', note: 'Cold light from the upper left over slate. Part of the Glacier global theme.', css: 'radial-gradient(ellipse 65% 55% at 18% -4%, rgba(56, 189, 216, .34), transparent 62%), radial-gradient(ellipse 55% 50% at 104% 100%, rgba(91, 108, 255, .24), transparent 60%), conic-gradient(from 200deg at 62% 58%, rgba(255, 255, 255, .03), transparent 25%, rgba(255, 255, 255, .02) 50%, transparent 75%), linear-gradient(200deg, #0c141a, #06090d)' },
    { id: 'fg-grid', name: 'Workbench Grid', note: 'Pure black with a faint drafting grid. Part of the Hi-Contrast global theme.', css: 'repeating-linear-gradient(0deg, rgba(232, 229, 240, .045) 0 1px, transparent 1px 40px), repeating-linear-gradient(90deg, rgba(232, 229, 240, .045) 0 1px, transparent 1px 40px), linear-gradient(#000, #000)' },
  ];
  const THEMES = {
    midnight: { name: 'Midnight / Violet', accent: '#713BDE', wall: 'prism', radius: 8, titlebar: 'dark', float: false, size: 'm', contrast: false, desc: 'The RIVEN default. Obsidian surfaces, violet used sparingly.' },
    graphite: { name: 'Graphite Mono', accent: '#C9C5D6', wall: 'nocturne', radius: 4, titlebar: 'dark', float: false, size: 's', contrast: false, desc: 'Neutral greys, silver accent, tight corners. Zero colour noise.' },
    ember: { name: 'Ember', accent: '#E3713A', wall: 'fg-ember', radius: 10, titlebar: 'accent', float: true, size: 'm', contrast: false, desc: 'Warm metal and a glowing accent bar. Floating panel.' },
    glacier: { name: 'Glacier', accent: '#38BDD8', wall: 'fg-glacier', radius: 14, titlebar: 'dark', float: true, size: 'l', contrast: false, desc: 'Cool slate, soft corners, a tall floating panel.' },
    contrast: { name: 'Hi-Contrast', accent: '#A879FF', wall: 'fg-grid', radius: 0, titlebar: 'accent', float: false, size: 'l', contrast: true, desc: 'Black, white rules, square corners, large targets.' },
  };
  const DEFAULT_PINS = ['files', 'browser', 'terminal', 'apphub', 'settings'];
  const DEFAULT_FAVS = ['browser', 'files', 'terminal', 'settings', 'apphub', 'gaming', 'ai', 'privacy', 'security', 'monitor', 'editor', 'updates'];

  R.init({
    id: 'forge', name: 'RIVEN Forge', mark: 'gate', appNav: 'sidebar', terminalPrompt: 'powerline',
    sessionName: 'KDE Plasma 6 + RIVEN Shell (Forge)',
    defaultAccent: '#713BDE', defaultWallpaper: 'prism', extraWallpapers: EXTRA_WALLS,
    layer: $('#fg-layer'), toastHost: $('#fg-toasts'),
    workArea: () => { const r = reserve(); return { x: r.l, y: r.t, w: innerWidth - r.l - r.r, h: innerHeight - r.t - r.b }; },
    wm: { controls: 'right', controlStyle: 'icons', gaps: 8, snap: true },
    desktopOptions: [
      { id: 'panelPos', label: 'Panel position', type: 'seg', options: [['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']], value: 'bottom', icon: 'layers' },
      { id: 'panelSize', label: 'Panel height', type: 'seg', options: [['s', 'S'], ['m', 'M'], ['l', 'L']], value: 'm', icon: 'sidebar' },
      { id: 'panelFloat', label: 'Floating panel', type: 'switch', value: false, icon: 'layers', desc: 'Detach the panel from the screen edge with margins and rounded corners.' },
      { id: 'panelLabels', label: 'Task labels', type: 'switch', value: true, icon: 'list', desc: 'Show app names next to task icons.' },
      { id: 'panelCenter', label: 'Center tasks', type: 'switch', value: false, icon: 'grid' },
      { id: 'deskIcons', label: 'Desktop icons', type: 'switch', value: true, icon: 'files' },
    ],
    shortcuts: [['Alt + Space  /  Alt + F1', 'Open the launcher'], ['Alt + N', 'Notifications'], ['Alt + A', 'Quick settings'], ['Alt + E', 'Edit desktop (widgets)'], ['Alt + K', 'Theme Forge'], ['Alt + 1…4', 'Switch workspace'], ['Alt + W', 'Overview of all windows'], ['Alt + T', 'Terminal'], ['Alt + ←/→', 'Snap window left/right'], ['Alt + ↑ / ↓', 'Maximise / restore']],
    onKey: keys,
  });
  const P = (k, d) => { const v = R.pref(k); return v == null ? d : v; };
  function applyLook() {
    const t = P('fgTheme', 'midnight');
    root.dataset.theme = THEMES[t] ? t : 'midnight';
    const rad = +P('fgRadius', 8);
    root.style.setProperty('--r-win', rad + 'px');
    root.style.setProperty('--r-card', Math.min(rad, 10) + 'px');
    root.style.setProperty('--r-ctl', R.clamp(Math.round(rad * .7), 2, 7) + 'px');
    root.style.setProperty('--fg-rad', rad + 'px');
    if (R.pref('fgTitlebar') == null) R.state.prefs.fgTitlebar = 'dark', root.dataset.pFgTitlebar = 'dark';
    if (R.pref('fgIcons') == null) R.state.prefs.fgIcons = 'tile', root.dataset.pFgIcons = 'tile';
  }
  applyLook();

  // ------------------------------------------------------------------ geometry
  const desk = $('#fg-desktop'), boot = $('#fg-boot'), login = $('#fg-login');
  const panel = $('.fg-panel');
  function thick() { const base = { s: 38, m: 46, l: 56 }[P('panelSize', 'm')] || 46; return vertical() ? base + 10 : base; }
  function vertical() { const p = P('panelPos', 'bottom'); return p === 'left' || p === 'right'; }
  function reserve() {
    const pos = P('panelPos', 'bottom'), t = thick() + (P('panelFloat', false) ? 16 : 0);
    return { t: pos === 'top' ? t : 0, b: pos === 'bottom' ? t : 0, l: pos === 'left' ? t : 0, r: pos === 'right' ? t : 0 };
  }
  function applyGeometry() {
    const r = reserve(), d = desk.classList, pos = P('panelPos', 'bottom');
    ['bottom', 'top', 'left', 'right'].forEach((p) => d.toggle('fg-pos-' + p, p === pos));
    d.toggle('fg-vert', vertical()); d.toggle('fg-float', !!P('panelFloat', false));
    d.toggle('fg-nolabels', !P('panelLabels', true) || vertical()); d.toggle('fg-center', !!P('panelCenter', false));
    d.toggle('fg-noicons', !P('deskIcons', true));
    ['s', 'm', 'l'].forEach((s) => d.toggle('fg-ps-' + s, s === P('panelSize', 'm')));
    const s = desk.style;
    s.setProperty('--fg-t', thick() + 'px');
    s.setProperty('--fg-rt', r.t + 'px'); s.setProperty('--fg-rb', r.b + 'px'); s.setProperty('--fg-rl', r.l + 'px'); s.setProperty('--fg-rr', r.r + 'px');
    R.wm.wins.forEach((w) => { if (w.max) { w.max = false; R.wm.toggleMax(w, true); } });
    if (R.wm.mode === 'tile') R.wm.relayout();
    drawPager(); drawTasks(); drawClock(); clampWidgets();
  }

  // ------------------------------------------------------------------ boot + login
  const GATE_TILE = 'M10 10 L72 10 L86 24 L86 86 L10 86 Z', GATE_CUT1 = 'M32 26 L56 26 L62 32 L62 38 L56 44 L32 44 Z', GATE_CUT2 = 'M32 58 L50 58 L64 86 L32 86 Z';
  function runBoot(next) {
    const steps = ['Unlocking cryptroot (LUKS2)', 'Mounting @home on btrfs', 'Starting riven-privacyd', 'Starting NetworkManager · DNS over TLS', 'Loading KDE Plasma 6 + RIVEN Shell'];
    boot.innerHTML = `<div class="fg-boot-stage">
        <svg class="fg-boot-gate" viewBox="0 0 96 96" width="132" height="132" aria-hidden="true">
          <path class="fg-bg-fill" d="${GATE_TILE}"/><path class="fg-bg-line" d="${GATE_TILE}" pathLength="1"/>
          <path class="fg-bg-cut fg-bg-cut1" d="${GATE_CUT1}"/><path class="fg-bg-cut fg-bg-cut2" d="${GATE_CUT2}"/></svg>
        <div class="fg-boot-word">${RivenBrand.wordmarkSvg(18)}</div>
        <div class="fg-boot-prog"><i></i></div>
        <div class="fg-boot-step"><span>00%</span><b>${steps[0]}</b></div></div>
      <div class="fg-boot-foot"><span>RIVEN Linux 1.0 · kernel ${R.KERNEL}</span><button class="fg-boot-skip">Skip <kbd>Esc</kbd></button></div>`;
    let done = false; const t0 = performance.now(), dur = R.pref('motion') === 'reduced' ? 300 : 3000;
    const bar = boot.querySelector('.fg-boot-prog i'), st = boot.querySelector('.fg-boot-step');
    const fin = () => { if (done) return; done = true; document.removeEventListener('keydown', onk, true); boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 420); };
    const onk = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') fin(); };
    document.addEventListener('keydown', onk, true);
    boot.addEventListener('click', fin);
    const frame = (now) => { if (done) return; const k = R.clamp((now - t0 - 900) / (dur - 1100), 0, 1); bar.style.transform = `scaleX(${k})`;
      st.querySelector('span').textContent = String(Math.round(k * 100)).padStart(2, '0') + '%'; st.querySelector('b').textContent = steps[Math.min(steps.length - 1, Math.floor(k * steps.length))];
      if (now - t0 >= dur) fin(); else requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  function showLogin() {
    login.hidden = false;
    const u = R.state.user;
    login.innerHTML = `<section class="fg-login-left">
        <div class="fg-login-wall"></div>
        <div class="fg-login-brand">${RivenBrand.mark('gate', { size: 26 })}${RivenBrand.wordmarkSvg(12)}</div>
        <div class="fg-login-clock"><b data-lc></b><span data-ld></span><small>riven · RIVEN Linux 1.0 · Debian 13 base · <em>Concept D · Prototype</em></small></div>
      </section>
      <section class="fg-login-right">
        <form class="fg-login-card" autocomplete="off">
          <div class="fg-login-av"><span>${esc(u.full[0])}</span></div>
          <h2>${esc(u.full)}</h2><p class="fg-login-sub">Local account · ${esc(u.name)}@riven</p>
          <label class="fg-pass">${icon('lock', 15)}<input type="password" placeholder="Password" aria-label="Password"><button type="submit" aria-label="Sign in">${icon('right', 16)}</button></label>
          <p class="fg-login-hint">Prototype: any password, or just press Enter.</p>
          <div class="fg-login-opts">
            <label><span>Session</span><select data-session aria-label="Session"><option value="plasma">Plasma 6 · RIVEN Forge</option><option value="hypr">Hyprland · tiling</option></select></label>
            <label><span>Keyboard</span><select aria-label="Keyboard layout"><option>English (US)</option><option>English (UK)</option><option>Deutsch</option><option>Français</option><option>Español</option></select></label>
          </div>
        </form>
        <div class="fg-login-foot">
          <button type="button" data-sim="Switching users is simulated in the prototype.">${icon('user', 15)}<span>Other user</span></button>
          <span class="fg-grow"></span>
          <button type="button" data-sim="Accessibility on the login screen: screen reader, on-screen keyboard, larger text." aria-label="Accessibility" title="Accessibility">${icon('accessibility', 16)}</button>
          <button type="button" data-sim="Suspend is disabled in the prototype." aria-label="Suspend" title="Suspend">${icon('moon', 16)}</button>
          <button type="button" data-sim="Restart is disabled in the prototype." aria-label="Restart" title="Restart">${icon('refresh', 16)}</button>
          <button type="button" data-sim="Shut down is disabled in the prototype." aria-label="Shut down" title="Shut down">${icon('power', 16)}</button>
        </div>
      </section>`;
    const tick = () => { const lc = login.querySelector('[data-lc]'); if (!lc) return; const m = R.time().match(/^(.*?)\s*([AaPp]\.?[Mm]\.?)?$/); lc.innerHTML = esc(m[1]) + (m[2] ? `<small>${esc(m[2])}</small>` : ''); login.querySelector('[data-ld]').textContent = R.date(null, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
    tick(); const t = setInterval(tick, 5000);
    const inp = login.querySelector('input'); setTimeout(() => inp.focus(), 120);
    login.onclick = (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); };
    login.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); clearInterval(t);
      if (login.querySelector('[data-session]').value === 'hypr') R.sim('The Hyprland session is explored in concept C (Cipher). Signing in to Plasma.');
      login.classList.add('out'); setTimeout(() => { login.hidden = true; login.classList.remove('out'); startDesktop(); }, 450);
    });
  }
  R.lock = () => { closeAll(); desk.classList.add('fg-locked'); showLogin(); };

  // ------------------------------------------------------------------ desktop start
  let started = false;
  function startDesktop() {
    desk.hidden = false; desk.classList.remove('fg-locked'); desk.classList.add('fg-enter'); setTimeout(() => desk.classList.remove('fg-enter'), 800);
    if (started) return; started = true;
    if (P('fgWm', 'float') === 'tile') R.wm.setMode('tile');
    buildPanel(); buildIcons(); loadWidgets(); applyGeometry(); drawDim();
    R.on('wins', () => { drawTasks(); drawPager(); });
    R.on('workspace', drawPager);
    R.on('notifications', () => { drawBell(); if (isOpen('.fg-notif')) drawNotif(); });
    R.on('toggles', () => { drawTray(); if (isOpen('.fg-quick')) drawQuick(); });
    R.on('level', () => { drawTray(); drawDim(); });
    R.on('clock', drawClock); R.on('tick', onTick);
    R.on('pref', (k) => {
      if (['panelPos', 'panelSize', 'panelFloat', 'panelLabels', 'panelCenter', 'deskIcons'].includes(k)) { applyGeometry(); POPS.forEach((s) => { if (s !== '.fg-forge') close(s, true); }); previewHide(true); }
      if (k.startsWith('fg') || k === 'contrast') applyLook();
      if (isOpen('.fg-forge') && !forgeBusy) drawForge();
    });
    R.on('accent', () => { if (isOpen('.fg-forge') && !forgeBusy) drawForge(); redrawWidgets(); });
    R.on('wallpaper', () => { if (isOpen('.fg-forge')) drawForge(); });
    R.on('wmmode', (m) => { if (P('fgWm', 'float') !== m) R.setPref('fgWm', m); });
    window.addEventListener('resize', applyGeometry);
    if (Q.get('open')) Q.get('open').split(',').forEach((a, i) => setTimeout(() => R.wm.open(a.trim()), 140 * i));
    else setTimeout(() => R.notify({ app: 'RIVEN Forge', icon: 'sliders', title: 'Make this desktop yours', body: 'Alt + E edits widgets, Alt + K opens the Theme Forge, and the panel can live on any edge.', actions: [{ label: 'Open Theme Forge', run: () => openForge('themes') }] }), 900);
    setTimeout(() => R.notify({ app: 'Update Center', icon: 'update', title: '5 updates ready', body: 'Kernel 6.18.60, Mesa 25.0.7 and 3 more. A snapshot is taken first.', actions: [{ label: 'Review', run: () => R.wm.open('updates') }] }), 400);
    const ui = Q.get('ui');
    if (ui) setTimeout(() => {
      if (ui === 'launcher') toggle('.fg-launcher', true); else if (ui === 'quick') toggle('.fg-quick', true); else if (ui === 'notifications') toggle('.fg-notif', true);
      else if (ui === 'customize') openForge('themes'); else if (ui === 'edit') setEdit(true); else if (ui === 'panel') openForge('panel');
    }, 650);
  }
  function drawDim() { const b = R.state.brightness; $('.fg-dim').style.opacity = ((100 - b) / 100 * 0.55).toFixed(3); }
  function onTick() { tickWidgets(); if (R.sys.tickN % 2 === 0) drawPager(); if (R.sys.tickN % 5 === 0) drawTray(); }

  // ------------------------------------------------------------------ panel
  const pins = () => P('fgPins', DEFAULT_PINS).filter((id) => R.apps[id]);
  const favs = () => P('fgFavs', DEFAULT_FAVS).filter((id) => R.apps[id]);
  function buildPanel() {
    panel.innerHTML = `<button class="fg-start" data-act="launcher" aria-label="Application launcher" title="Launcher (Alt + Space)">${RivenBrand.mark('gate', { size: 24 })}</button>
      <div class="fg-pager" role="group" aria-label="Workspaces"></div>
      <i class="fg-sep"></i>
      <div class="fg-tasks" role="list"></div>
      <div class="fg-tray">
        <button class="fg-tray-btn fg-more" data-act="overflow" aria-label="Show hidden icons" title="Hidden icons">${icon('up', 14)}</button>
        <button class="fg-tray-btn fg-priv" data-act="privacy" title="Privacy: no telemetry · firewall on · DNS encrypted"></button>
        <button class="fg-tray-btn fg-sys" data-act="quick" title="Quick settings (Alt + A)"></button>
      </div>
      <button class="fg-bell" data-act="notif" aria-label="Notifications" title="Notifications (Alt + N)">${icon('bell', 17)}<em hidden></em></button>
      <button class="fg-clock" data-act="cal" title="Calendar"><b></b><span></span></button>
      <button class="fg-edit-btn" data-act="edit" aria-label="Edit desktop" title="Edit desktop (Alt + E)">${icon('sliders', 16)}</button>`;
    panel.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (a) { const k = a.dataset.act;
        if (k === 'launcher') toggle('.fg-launcher'); else if (k === 'quick') toggle('.fg-quick'); else if (k === 'notif') toggle('.fg-notif');
        else if (k === 'cal') toggle('.fg-cal'); else if (k === 'overflow') toggle('.fg-overflow'); else if (k === 'edit') setEdit(!editing);
        else if (k === 'privacy') { closeAll(); R.wm.open('privacy'); }
        return; }
      const ws = e.target.closest('[data-ws]'); if (ws) { R.wm.setWorkspace(+ws.dataset.ws); return; }
      const t = e.target.closest('[data-task]'); if (t) taskClick(t.dataset.task);
    });
    panel.addEventListener('contextmenu', (e) => {
      e.preventDefault(); const t = e.target.closest('[data-task]');
      if (t) return taskMenu(t.dataset.task, e.clientX, e.clientY);
      R.ui.menu(e.clientX, e.clientY, [
        { label: 'Configure panel…', icon: 'sliders', run: () => openForge('panel') },
        { label: 'Enter edit mode', icon: 'edit', hint: 'Alt+E', run: () => setEdit(true) }, '-',
        ...['bottom', 'top', 'left', 'right'].map((p) => ({ label: 'Move panel to ' + p + (P('panelPos', 'bottom') === p ? '  ✓' : ''), icon: 'layers', run: () => R.setPref('panelPos', p) })), '-',
        { label: P('panelFloat', false) ? 'Attach panel to edge' : 'Float the panel', icon: 'layers', run: () => R.setPref('panelFloat', !P('panelFloat', false)) },
        { label: P('panelLabels', true) ? 'Hide task labels' : 'Show task labels', icon: 'list', run: () => R.setPref('panelLabels', !P('panelLabels', true)) },
      ]);
    });
    // hover preview
    panel.addEventListener('pointerover', (e) => { const t = e.target.closest('[data-task]'); if (t) previewSoon(t); });
    panel.addEventListener('pointerout', (e) => { const t = e.target.closest('[data-task]'); if (t && !t.contains(e.relatedTarget)) previewHide(); });
    drawTasks(); drawTray(); drawBell(); drawClock(); drawPager();
  }
  function taskClick(id) {
    previewHide(true);
    const ws = R.wm.wins.filter((w) => w.appId === id);
    if (!ws.length) { R.wm.open(id); return; }
    const here = ws.filter((w) => w.ws === R.wm.workspace);
    const w = here.find((x) => x === R.wm.focused) || here.sort((a, b) => b.z - a.z)[0] || ws[0];
    if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws);
    if (R.wm.focused === w && !w.min) { if (here.length > 1) { const i = here.indexOf(w); const n = here[(i + 1) % here.length]; R.wm.minimize(n, false); R.wm.focus(n); } else R.wm.minimize(w, true); }
    else { R.wm.minimize(w, false); R.wm.focus(w); }
  }
  function taskMenu(id, x, y) {
    const ws = R.wm.wins.filter((w) => w.appId === id), p = pins(), pinned = p.includes(id), a = R.apps[id];
    R.ui.menu(x, y, [
      { label: a.name, icon: a.icon, disabled: true },
      '-',
      { label: 'New window', icon: 'plus', run: () => R.wm.open(id, { forceNew: true }) },
      { label: pinned ? 'Unpin from panel' : 'Pin to panel', icon: 'pin', run: () => { R.setPref('fgPins', pinned ? p.filter((x) => x !== id) : p.concat(id)); drawTasks(); } },
      ws.length ? { label: 'Move to desktop ' + (ws[0].ws % 4 + 1), icon: 'overview', run: () => R.wm.moveToWorkspace(ws[0], ws[0].ws % 4 + 1) } : null,
      ws.length ? { label: ws.length > 1 ? 'Close all ' + ws.length + ' windows' : 'Close', icon: 'close', run: () => ws.forEach((w) => R.wm.close(w)) } : null,
    ].filter(Boolean));
  }
  function drawTasks() {
    const box = $('.fg-tasks', panel); if (!box) return;
    const ids = pins().slice(); R.wm.wins.forEach((w) => { if (!ids.includes(w.appId)) ids.push(w.appId); });
    box.innerHTML = ids.map((id) => {
      const a = R.apps[id]; if (!a) return '';
      const ws = R.wm.wins.filter((w) => w.appId === id), foc = R.wm.focused && R.wm.focused.appId === id && !R.wm.focused.min;
      const here = ws.filter((w) => w.ws === R.wm.workspace);
      return `<button class="fg-task ${ws.length ? 'run' : ''} ${foc ? 'foc' : ''} ${ws.length && !here.length ? 'away' : ''}" data-task="${id}" role="listitem" aria-label="${esc(a.name)}">
        <span class="fg-ico">${icon(a.icon, 17)}</span><b>${esc(a.name)}</b>${ws.length > 1 ? `<em>${ws.length}</em>` : ''}</button>`;
    }).join('');
  }
  function drawPager() {
    const pg = $('.fg-pager', panel); if (!pg) return;
    const L = { w: innerWidth, h: innerHeight };
    pg.innerHTML = [1, 2, 3, 4].map((n) => {
      const blocks = R.wm.wins.filter((w) => w.ws === n && !w.min).sort((a, b) => a.z - b.z).map((w) => {
        const s = w.el.style; const x = parseFloat(s.left) || 0, y = parseFloat(s.top) || 0, ww = parseFloat(s.width) || 0, hh = parseFloat(s.height) || 0;
        return `<i class="${w === R.wm.focused ? 'f' : ''}" style="left:${(x / L.w * 100).toFixed(1)}%;top:${(y / L.h * 100).toFixed(1)}%;width:${(ww / L.w * 100).toFixed(1)}%;height:${(hh / L.h * 100).toFixed(1)}%"></i>`;
      }).join('');
      return `<button data-ws="${n}" class="${n === R.wm.workspace ? 'on' : ''}" aria-label="Desktop ${n}" title="Desktop ${n} (Alt + ${n})">${blocks}<span>${n}</span></button>`;
    }).join('');
  }
  function drawTray() {
    const pv = $('.fg-priv', panel); if (!pv) return;
    pv.innerHTML = `${icon('privacy', 16)}${R.tog('tor').on ? icon('onion', 15, 'fg-acc') : ''}${R.tog('vpn').on ? icon('lock', 15, 'fg-acc') : ''}${R.tog('gamemode').on ? icon('gaming', 15, 'fg-acc') : ''}<i class="fg-okdot"></i>`;
    $('.fg-sys', panel).innerHTML = `${icon('bluetooth', 15, R.tog('bluetooth').on ? '' : 'fg-off')}${icon(R.tog('wifi').on ? 'wifi' : 'shieldoff', 16, R.tog('wifi').on ? '' : 'fg-off')}${icon(R.state.volume ? 'volume' : 'mute', 16)}<span class="fg-batt">${icon('battery', 17)}<em>${R.sys.battery}</em></span>`;
  }
  function drawBell() { const b = $('.fg-bell em', panel); if (!b) return; const n = R.state.notifications.length; b.hidden = !n; b.textContent = n > 99 ? '99+' : n; $('.fg-bell', panel).classList.toggle('dnd', R.state.dnd); }
  function drawClock() {
    const c = $('.fg-clock', panel); if (!c) return; const d = new Date();
    c.querySelector('b').textContent = vertical() ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) : R.time(d);
    c.querySelector('span').textContent = vertical() ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
  }

  // task hover preview
  const pv = $('.fg-preview'); let pvTimer = null, pvHide = null, pvFor = null;
  function previewSoon(t) { clearTimeout(pvHide); if (pvFor === t.dataset.task && !pv.hidden) return; clearTimeout(pvTimer); pvTimer = setTimeout(() => preview(t), pv.hidden ? 380 : 60); }
  function previewHide(now) { clearTimeout(pvTimer); clearTimeout(pvHide); const go = () => { pv.classList.remove('on'); pv.hidden = true; pvFor = null; }; if (now) go(); else pvHide = setTimeout(go, 220); }
  pv.addEventListener('pointerenter', () => clearTimeout(pvHide)); pv.addEventListener('pointerleave', () => previewHide());
  function preview(t) {
    if (anyOpen()) return;
    const id = t.dataset.task, a = R.apps[id]; if (!a) return; pvFor = id;
    const ws = R.wm.wins.filter((w) => w.appId === id);
    pv.innerHTML = ws.length ? `<div class="fg-pv-head">${icon(a.icon, 14)}<b>${esc(a.name)}</b><span>${ws.length} window${ws.length > 1 ? 's' : ''}</span></div><div class="fg-pv-list">${ws.map((w) => `<button class="fg-pv-win ${w === R.wm.focused ? 'on' : ''}" data-pvw="${w.id}">
        <span class="fg-pv-thumb"><i></i><span>${icon(a.icon, 22)}</span></span><span class="fg-pv-title">${esc(w.title())}</span><small>Desktop ${w.ws}${w.min ? ' · minimised' : ''}</small><em data-pvx="${w.id}" title="Close">${icon('close', 11)}</em></button>`).join('')}</div>`
      : `<div class="fg-pv-head">${icon(a.icon, 14)}<b>${esc(a.name)}</b><span>Pinned</span></div><p class="fg-pv-desc">${esc(a.desc || '')}</p><p class="fg-pv-hint">Click to launch · right-click for options</p>`;
    pv.hidden = false; positionPop(pv, t, 'center'); requestAnimationFrame(() => pv.classList.add('on'));
  }
  pv.addEventListener('click', (e) => {
    const x = e.target.closest('[data-pvx]'); if (x) { const w = R.wm.wins.find((o) => o.id === x.dataset.pvx); if (w) R.wm.close(w); previewHide(true); return; }
    const b = e.target.closest('[data-pvw]'); if (b) { const w = R.wm.wins.find((o) => o.id === b.dataset.pvw); if (w) { if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws); R.wm.minimize(w, false); R.wm.focus(w); } previewHide(true); }
  });

  // ------------------------------------------------------------------ popups
  const POPS = ['.fg-launcher', '.fg-quick', '.fg-notif', '.fg-cal', '.fg-overflow', '.fg-forge'];
  const ANCHOR = { '.fg-launcher': ['.fg-start', 'start'], '.fg-quick': ['.fg-sys', 'end'], '.fg-notif': ['.fg-bell', 'end'], '.fg-cal': ['.fg-clock', 'end'], '.fg-overflow': ['.fg-more', 'center'] };
  const isOpen = (sel) => !$(sel).hidden && $(sel).classList.contains('on');
  const anyOpen = () => POPS.some((s) => !$(s).hidden);
  function positionPop(pop, anchorEl, align) {
    const pos = P('panelPos', 'bottom'), r = anchorEl.getBoundingClientRect(), pr = panel.getBoundingClientRect(), W = innerWidth, H = innerHeight, gap = 8;
    pop.style.left = pop.style.right = pop.style.top = pop.style.bottom = '';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    if (pos === 'bottom' || pos === 'top') {
      let x = align === 'start' ? r.left : align === 'end' ? r.right - pw : r.left + r.width / 2 - pw / 2;
      pop.style.left = R.clamp(x, 8, W - pw - 8) + 'px';
      if (pos === 'bottom') pop.style.bottom = (H - pr.top + gap) + 'px'; else pop.style.top = (pr.bottom + gap) + 'px';
    } else {
      let y = align === 'start' ? r.top : align === 'end' ? r.bottom - ph : r.top + r.height / 2 - ph / 2;
      pop.style.top = R.clamp(y, 8, H - ph - 8) + 'px';
      if (pos === 'left') pop.style.left = (pr.right + gap) + 'px'; else pop.style.right = (W - pr.left + gap) + 'px';
    }
    pop.dataset.from = pos;
  }
  function toggle(sel, force) {
    const el = $(sel); const open = force != null ? force : el.hidden;
    POPS.forEach((s) => { if (s !== sel) close(s); });
    previewHide(true);
    if (!open) return close(sel);
    if (sel === '.fg-launcher') drawLauncher(); if (sel === '.fg-quick') drawQuick(); if (sel === '.fg-notif') drawNotif(); if (sel === '.fg-cal') drawCal(); if (sel === '.fg-overflow') drawOverflow();
    el.hidden = false; el.classList.remove('on');
    if (ANCHOR[sel]) positionPop(el, $(ANCHOR[sel][0], panel), ANCHOR[sel][1]);
    $$('[data-act]', panel).forEach((b) => b.classList.remove('open'));
    if (ANCHOR[sel]) $(ANCHOR[sel][0], panel).classList.add('open');
    requestAnimationFrame(() => el.classList.add('on'));
    if (sel !== '.fg-forge') desk.classList.add('fg-popopen');
    if (sel === '.fg-launcher') setTimeout(() => { const i = el.querySelector('input'); if (i) i.focus(); }, 30);
  }
  function close(sel, instant) {
    const el = $(sel); if (el.hidden) return; el.classList.remove('on');
    setTimeout(() => { if (!POPS.some((s) => s !== '.fg-forge' && $(s).classList.contains('on'))) desk.classList.remove('fg-popopen'); }, 0);
    if (ANCHOR[sel]) { const a = $(ANCHOR[sel][0], panel); if (a) a.classList.remove('open'); }
    if (instant) { el.hidden = true; return; }
    setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 180);
  }
  function closeAll(instant) { POPS.forEach((s) => close(s, instant)); previewHide(true); }
  R.on('escape', () => { if (anyOpen()) closeAll(); else if (editing) setEdit(false); });
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.fg-pop, .fg-panel, .rv-menu, .fg-preview, .fg-editbar, .fg-library')) return;
    POPS.forEach((s) => { if (s !== '.fg-forge') close(s); });
  });

  // ---------------- launcher (Kickoff-style)
  let lcat = 'favs', lsel = 0;
  const CATS = [['favs', 'Favorites', 'star'], ['all', 'All applications', 'grid'], ['riven', 'RIVEN Centers', 'hex'], ['everyday', 'Everyday', 'home'], ['system', 'System', 'settings'], ['security', 'Security tools', 'security'], '-', ['places', 'Places', 'folder'], ['recent', 'Recent files', 'clock']];
  function drawLauncher() {
    const L = $('.fg-launcher'), u = R.state.user;
    L.innerHTML = `<header class="fg-l-head"><label class="fg-l-search">${icon('search', 16)}<input placeholder="Search apps, settings, files…  ( =2+2  ·  >command )" aria-label="Search" spellcheck="false"></label>
        <button class="fg-l-cfg" data-forge title="Theme Forge">${icon('sliders', 16)}</button></header>
      <div class="fg-l-body"><nav class="fg-l-cats">${CATS.map((c) => c === '-' ? '<i class="fg-l-sep"></i>' : `<button data-cat="${c[0]}" class="${c[0] === lcat ? 'on' : ''}">${icon(c[2], 16)}<span>${c[1]}</span>${c[0] === 'security' ? '<em>' + R.catalog.filter((x) => x.cat === 'security').length + '</em>' : ''}</button>`).join('')}</nav>
        <div class="fg-l-main" role="listbox"></div></div>
      <footer class="fg-l-foot"><div class="fg-l-user"><span class="fg-l-av">${esc(u.full[0])}</span><div><b>${esc(u.full)}</b><small>${esc(u.name)}@riven</small></div></div>
        <div class="fg-l-power"><button data-pw="lock">${icon('lock', 15)}<span>Lock</span></button><button data-pw="logout">${icon('user', 15)}<span>Log out</span></button><button data-pw="restart">${icon('refresh', 15)}<span>Restart</span></button><button data-pw="shutdown">${icon('power', 15)}<span>Shut down</span></button></div></footer>`;
    const inp = L.querySelector('input'), main = L.querySelector('.fg-l-main');
    let items = [];
    const rowApp = (a) => `<button class="fg-l-row" data-li data-app="${a.id}"><span class="fg-ico">${icon(a.icon, 18)}</span><span class="fg-l-txt"><b>${esc(a.name)}</b><small>${esc(a.desc || R.groups[a.group] || '')}</small></span></button>`;
    const drawCat = () => {
      inp.value = '';
      if (lcat === 'favs') main.innerHTML = `<h5>Favorites</h5><div class="fg-l-grid">${favs().map((id) => { const a = R.apps[id]; return `<button class="fg-l-tile" data-li data-app="${id}"><span class="fg-ico">${icon(a.icon, 22)}</span><b>${esc(a.name)}</b></button>`; }).join('')}</div>`;
      else if (lcat === 'security') {
        const tools = R.catalog.filter((x) => x.cat === 'security');
        main.innerHTML = `<h5>Security tools <span>${tools.length} in AppHub</span></h5><p class="fg-l-note">${icon('warn', 13)} Use these only on systems you own or are authorised to test.</p>
          <button class="fg-l-row" data-li data-app="security"><span class="fg-ico">${icon('security', 18)}</span><span class="fg-l-txt"><b>Security Center</b><small>Toolkits, lab profile and hardening</small></span></button>
          ${tools.map((t, i) => `<button class="fg-l-row" data-li data-tool="${i}"><span class="fg-ico">${icon(['radar', 'scan', 'bug', 'chip', 'cube', 'report', 'wifi', 'key', 'bolt', 'gauge'][i % 10], 18)}</span><span class="fg-l-txt"><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></span><em>${t.inst ? 'installed' : esc(t.src)}</em></button>`).join('')}`;
        items = tools;
      } else if (lcat === 'places') main.innerHTML = `<h5>Places</h5>${[['Home', '/home/len', 'home'], ['Desktop', '/home/len/Desktop', 'display'], ['Documents', '/home/len/Documents', 'folder'], ['Downloads', '/home/len/Downloads', 'download'], ['Pictures', '/home/len/Pictures', 'image'], ['Projects', '/home/len/Projects', 'code'], ['Trash', '/trash', 'trash']].map(([n, p, ic]) => `<button class="fg-l-row" data-li data-path="${p}"><span class="fg-ico">${icon(ic, 18)}</span><span class="fg-l-txt"><b>${n}</b><small>${p.replace('/home/len', '~')}</small></span></button>`).join('')}`;
      else if (lcat === 'recent') main.innerHTML = `<h5>Recent files</h5>${['/home/len/Documents/notes.md', '/home/len/Documents/threat-model.md', '/home/len/Desktop/Welcome to RIVEN.md', '/home/len/Documents/pentest-scope.txt', '/home/len/Projects/riven-shell/README.md'].map((p) => `<button class="fg-l-row" data-li data-path="${p}"><span class="fg-ico">${icon('filetext', 18)}</span><span class="fg-l-txt"><b>${esc(R.fs.base(p))}</b><small>${esc(R.fs.parent(p).replace('/home/len', '~'))}</small></span></button>`).join('')}`;
      else { const list = R.appList(lcat === 'all' ? null : lcat).sort((a, b) => a.name.localeCompare(b.name)); main.innerHTML = `<h5>${CATS.find((c) => c[0] === lcat)[1]} <span>${list.length}</span></h5>${list.map(rowApp).join('')}`; }
      L.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === lcat)); L.classList.remove('searching'); setSel(-1);
    };
    let results = [];
    const drawRes = () => {
      const q = inp.value.trim(); if (!q) { drawCat(); return; }
      L.classList.add('searching'); results = R.search(q);
      main.innerHTML = `<h5>Results for “${esc(q)}” <span>${results.length}</span></h5>${results.map((it, i) => `<button class="fg-l-row" data-li data-res="${i}"><span class="fg-ico">${icon(it.icon, 18)}</span><span class="fg-l-txt"><b>${esc(it.title)}</b><small>${esc(it.sub || '')}</small></span><em>${it.type}</em></button>`).join('')}`;
      setSel(0);
    };
    const rows = () => $$('[data-li]', main);
    function setSel(i) { const r = rows(); lsel = i; r.forEach((b, k) => b.classList.toggle('sel', k === i)); if (r[i]) r[i].scrollIntoView({ block: 'nearest' }); }
    const activate = (b) => {
      if (!b) return;
      if (b.dataset.res != null) { results[+b.dataset.res].run(); close('.fg-launcher'); return; }
      if (b.dataset.app) { R.wm.open(b.dataset.app); close('.fg-launcher'); return; }
      if (b.dataset.path) { R.openPath(b.dataset.path); close('.fg-launcher'); return; }
      if (b.dataset.tool != null) { const t = items[+b.dataset.tool]; R.sim(`${t.name} would start inside the Security Center's isolated lab profile (${t.src}, ${t.lic}). Nothing runs in this prototype.`); }
    };
    inp.addEventListener('input', drawRes);
    inp.addEventListener('keydown', (e) => {
      const n = rows().length;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel(R.clamp(lsel + 1, 0, n - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(R.clamp(lsel - 1, 0, n - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); activate(rows()[Math.max(0, lsel)]); }
      else if (e.key === 'Escape') close('.fg-launcher');
    });
    let hov = null;
    L.onpointerover = (e) => { const c = e.target.closest('[data-cat]'); clearTimeout(hov); if (c && !inp.value && c.dataset.cat !== lcat) hov = setTimeout(() => { lcat = c.dataset.cat; drawCat(); }, 160); };
    L.onclick = (e) => {
      const c = e.target.closest('[data-cat]'); if (c) { clearTimeout(hov); lcat = c.dataset.cat; drawCat(); inp.focus(); return; }
      const li = e.target.closest('[data-li]'); if (li) { activate(li); return; }
      if (e.target.closest('[data-forge]')) { close('.fg-launcher'); openForge('themes'); return; }
      const pw = e.target.closest('[data-pw]'); if (pw) { const k = pw.dataset.pw; close('.fg-launcher'); if (k === 'lock') R.lock(); else R.sim({ logout: 'Log out', restart: 'Restart', shutdown: 'Shut down' }[k] + ' is disabled in the prototype. In RIVEN it would end the session safely.'); }
    };
    L.oncontextmenu = (e) => {
      const b = e.target.closest('[data-app]'); if (!b) return; e.preventDefault(); const id = b.dataset.app, f = favs(), p = pins();
      R.ui.menu(e.clientX, e.clientY, [{ label: 'Open', icon: R.apps[id].icon, run: () => { R.wm.open(id); close('.fg-launcher'); } }, '-',
        { label: f.includes(id) ? 'Remove from favorites' : 'Add to favorites', icon: 'star', run: () => { R.setPref('fgFavs', f.includes(id) ? f.filter((x) => x !== id) : f.concat(id)); drawCat(); } },
        { label: p.includes(id) ? 'Unpin from panel' : 'Pin to panel', icon: 'pin', run: () => { R.setPref('fgPins', p.includes(id) ? p.filter((x) => x !== id) : p.concat(id)); drawTasks(); } },
        { label: 'Add to desktop as quick launch', icon: 'grid', run: () => addWidget('quick') }]);
    };
    drawCat();
  }

  // ---------------- quick settings
  const audio = { hp: 40, hdmi: 0, mic: 70, muted: {}, out: 'spk' };
  function drawQuick() {
    const Qe = $('.fg-quick'), prof = R.tog('gamemode').on ? 'perf' : P('fgPower', 'bal');
    const dev = [['spk', 'volume', 'Speakers', 'Built-in · analog', R.state.volume], ['hp', 'sound', 'WH-Studio headphones', 'Bluetooth · A2DP', audio.hp], ['hdmi', 'display', 'Monitor speakers', 'DisplayPort audio', audio.hdmi]];
    Qe.innerHTML = `<div class="fg-q-head"><b>Quick settings</b><span>${R.tog('wifi').on ? 'Nighthawk-5G' : 'Offline'}</span><button class="rv-icon-btn" data-open="settings" title="All settings">${icon('settings', 15)}</button></div>
      <div class="fg-q-grid">${R.toggles.map((t) => `<button class="fg-q ${t.on ? 'on' : ''}" data-tog="${t.id}" title="${esc(t.sub)}"><span>${icon(t.icon, 17)}</span><b>${t.name}</b><small>${esc(t.sub)}</small></button>`).join('')}</div>
      <h6>Output</h6>
      <div class="fg-q-devs">${dev.map(([id, ic, n, s, v]) => `<div class="fg-q-dev ${audio.out === id ? 'def' : ''}"><button class="fg-q-mute" data-mute="${id}" title="${audio.muted[id] || !v ? 'Unmute' : 'Mute'}">${icon(audio.muted[id] || !v ? 'mute' : ic, 15)}</button><button class="fg-q-devn" data-def="${id}" title="Set as default output"><b>${n}</b><small>${audio.out === id ? 'Default · ' : ''}${s}</small></button><input type="range" class="rv-range" min="0" max="100" value="${audio.muted[id] ? 0 : v}" data-vol="${id}" aria-label="${n} volume"><em>${audio.muted[id] ? 0 : v}</em></div>`).join('')}
        <div class="fg-q-dev"><button class="fg-q-mute" data-tog="mic" title="Microphone access">${icon('mic', 15)}</button><span class="fg-q-devn"><b>USB microphone</b><small>${R.tog('mic').on ? 'Input · allowed' : 'Input · blocked by you'}</small></span><input type="range" class="rv-range" min="0" max="100" value="${audio.mic}" data-vol="mic" ${R.tog('mic').on ? '' : 'disabled'} aria-label="Microphone level"><em>${audio.mic}</em></div></div>
      <h6>Display</h6>
      <div class="fg-q-dev"><span class="fg-q-mute">${icon('sun', 15)}</span><span class="fg-q-devn"><b>Brightness</b><small>Built-in panel</small></span><input type="range" class="rv-range" min="10" max="100" value="${R.state.brightness}" data-lvl="brightness" aria-label="Brightness"><em>${R.state.brightness}</em></div>
      <div class="fg-q-power"><div class="fg-q-batt"><span>${icon('battery', 18)}</span><div><b>${R.sys.battery}%</b><small>Plugged in · full in 38 min</small></div><i style="--v:${R.sys.battery}%"></i></div>
        ${R.ui.seg([['save', 'Power saver'], ['bal', 'Balanced'], ['perf', 'Performance']], prof, 'data-power')}</div>
      <div class="fg-q-foot"><button data-lock>${icon('lock', 14)}<span>Lock</span></button><button data-forge>${icon('palette', 14)}<span>Theme Forge</span></button><button data-sim="Shut down is disabled in the prototype.">${icon('power', 14)}<span>Power</span></button></div>`;
    Qe.onclick = (e) => {
      const t = e.target.closest('[data-tog]'); if (t) { R.toggle(t.dataset.tog); return; }
      const m = e.target.closest('[data-mute]'); if (m) { const id = m.dataset.mute; audio.muted[id] = !audio.muted[id]; if (id === 'spk') { if (audio.muted.spk) { audio.prev = R.state.volume; R.setLevel('volume', 0); } else R.setLevel('volume', audio.prev || 50); } drawQuick(); return; }
      const d = e.target.closest('[data-def]'); if (d) { audio.out = d.dataset.def; R.sim('Default output switched to ' + d.querySelector('b').textContent + ' (PipeWire, simulated).'); drawQuick(); return; }
      const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim);
      if (e.target.closest('[data-open]')) { close('.fg-quick'); R.wm.open('settings'); }
      if (e.target.closest('[data-lock]')) R.lock();
      if (e.target.closest('[data-forge]')) openForge('themes');
    };
    Qe.oninput = (e) => {
      const v = e.target.closest('[data-vol]'); if (v) { const id = v.dataset.vol; if (id === 'spk') { audio.muted.spk = false; R.setLevel('volume', +v.value); } else audio[id] = +v.value; v.nextElementSibling.textContent = v.value; return; }
      const l = e.target.closest('[data-lvl]'); if (l) { R.setLevel(l.dataset.lvl, +l.value); l.nextElementSibling.textContent = l.value; }
    };
    Qe.addEventListener('rv-change', onPower);
  }
  function onPower(e) { if (!e.target.closest('[data-power]')) return; const v = e.detail.value; R.setPref('fgPower', v); if (v === 'perf' && !R.tog('gamemode').on) R.sim('Power profile: Performance (power-profiles-daemon, simulated).'); if (v !== 'perf' && R.tog('gamemode').on) R.toggle('gamemode', false); }

  // ---------------- notifications
  function drawNotif() {
    const N = $('.fg-notif'), list = R.state.notifications;
    const groups = []; list.forEach((n) => { let g = groups.find((x) => x.app === n.app); if (!g) groups.push(g = { app: n.app, icon: n.icon, items: [] }); g.items.push(n); });
    N.innerHTML = `<div class="fg-n-head"><b>Notifications</b><em>${list.length}</em><span class="fg-grow"></span><label class="fg-n-dnd">${icon('moon', 14)}<span>Do not disturb</span>${R.ui.switch(R.state.dnd, 'data-dnd')}</label></div>
      ${R.state.dnd ? `<div class="fg-n-banner">${icon('moon', 14)} Silenced until tomorrow 07:00. Critical alerts still come through.</div>` : ''}
      <div class="fg-n-list">${groups.length ? groups.map((g) => `<section class="fg-n-group"><header><span class="fg-ico">${icon(g.icon, 13)}</span><b>${esc(g.app)}</b><small>${g.items.length}</small></header>${g.items.map((n) => `<article class="fg-n"><div><b>${esc(n.title)}</b><p>${esc(n.body || '')}</p>${n.actions && n.actions.length ? `<div class="fg-n-acts">${n.actions.map((a, i) => `<button class="rv-btn rv-btn-xs" data-act-n="${n.id}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><time>${R.ago(n.t)}</time><button class="fg-n-x" data-x="${n.id}" aria-label="Dismiss">${icon('close', 12)}</button></article>`).join('')}</section>`).join('')
        : `<div class="fg-n-empty">${icon('bell', 26)}<b>No new notifications</b><span>Things you miss while busy collect here.</span></div>`}</div>
      <div class="fg-n-foot"><button data-nset>${icon('settings', 14)}<span>Configure…</span></button><span class="fg-grow"></span><button data-clear ${list.length ? '' : 'disabled'}>${icon('trash', 14)}<span>Clear all</span></button></div>`;
    N.onclick = (e) => {
      if (e.target.closest('[data-clear]')) R.clearNotifications();
      const x = e.target.closest('[data-x]'); if (x) R.dismiss(x.dataset.x);
      const a = e.target.closest('[data-act-n]'); if (a) { const n = R.state.notifications.find((k) => k.id === a.dataset.actN); if (n) { n.actions[+a.dataset.i].run(); R.dismiss(n.id); } close('.fg-notif'); }
      if (e.target.closest('[data-nset]')) { close('.fg-notif'); R.wm.open('settings', { args: { page: 'notifications' } }); }
    };
    N.addEventListener('rv-change', onDnd);
  }
  function onDnd(e) { if (e.target.closest('[data-dnd]')) { R.toggle('dnd', e.detail.value); drawBell(); setTimeout(drawNotif, 120); } }

  // ---------------- calendar popup + overflow
  function calHTML(d, big) {
    const first = new Date(d.getFullYear(), d.getMonth(), 1), days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), off = (first.getDay() + 6) % 7;
    const ev = [3, 11, 18, 24];
    return `<div class="fg-calgrid">${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x) => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: days }, (_, i) => `<span class="${i + 1 === d.getDate() ? 'today' : ''} ${big && ev.includes(i + 1) ? 'ev' : ''}">${i + 1}</span>`).join('')}</div>`;
  }
  function drawCal() {
    const C = $('.fg-cal'), d = new Date();
    C.innerHTML = `<div class="fg-c-top"><b>${R.time(d, true)}</b><span>${R.date(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
      <div class="fg-c-month"><b>${d.toLocaleDateString([], { month: 'long', year: 'numeric' })}</b><span>Week ${weekNo(d)}</span></div>${calHTML(d, true)}
      <div class="fg-c-zones">${[['UTC', 0], ['New York', -5], ['Tokyo', 9]].map(([n, o]) => { const t = new Date(d.getTime() + (d.getTimezoneOffset() + o * 60) * 60000); return `<div><small>${n}</small><b>${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</b></div>`; }).join('')}</div>`;
  }
  function weekNo(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); }
  function drawOverflow() {
    const O = $('.fg-overflow');
    const rows = [['update', 'Update Center', '5 updates ready', 'updates'], ['transfer', 'Transfer', 'Phone paired · idle', 'transfer'], ['ai', 'Local AI', 'Model idle · 0 B VRAM', 'ai'], ['backup', 'Backup', 'Snapshot #41 · 2 h ago', 'backup'], ['copy', 'Clipboard', '4 items (kept in memory only)', null], ['controller', 'Controllers', 'None connected', null]];
    O.innerHTML = `<h6>Status &amp; notifications</h6>${rows.map(([ic, n, s, app]) => `<button ${app ? `data-open="${app}"` : `data-sim="${esc(n)} is a tray item in the real OS."`}><span class="fg-ico">${icon(ic, 16)}</span><span class="fg-l-txt"><b>${n}</b><small>${s}</small></span></button>`).join('')}`;
    O.onclick = (e) => { const o = e.target.closest('[data-open]'); if (o) { close('.fg-overflow'); R.wm.open(o.dataset.open); } const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); };
  }

  // ---------------- Theme Forge (customization)
  let forgeTab = 'themes', forgeBusy = false;
  function openForge(tab) { if (tab) forgeTab = tab; closeAll(true); const F = $('.fg-forge'); drawForge(); F.hidden = false; requestAnimationFrame(() => F.classList.add('on')); }
  function themePreview(id) {
    const t = THEMES[id], w = R.wallpaperList().find((x) => x.id === t.wall);
    const bg = w.css || `url('${w.url}') center/cover`;
    return `<span class="fg-tp" data-tp="${id}" style="--tp-acc:${t.accent};--tp-r:${Math.round(t.radius / 2.5)}px"><span class="fg-tp-wall" style="background:${bg};background-size:cover"></span>
      <span class="fg-tp-win ${t.titlebar === 'accent' ? 'acc' : ''}"><i></i><i></i></span><span class="fg-tp-wid"></span><span class="fg-tp-panel ${t.float ? 'float' : ''} sz-${t.size}"><i></i><i></i><i></i></span></span>`;
  }
  function drawForge() {
    const F = $('.fg-forge'), cur = P('fgTheme', 'midnight');
    const sc = F.querySelector('.fg-f-body'); const scroll = sc ? sc.scrollTop : 0;
    const tabs = [['themes', 'Global themes', 'palette'], ['windows', 'Windows', 'tile'], ['panel', 'Panel', 'layers'], ['desktop', 'Desktop', 'grid']];
    const row = (label, sub, ctrl) => `<div class="fg-f-row"><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div>${ctrl}</div>`;
    let body = '';
    if (forgeTab === 'themes') {
      body = `<p class="fg-f-lead">A global theme sets accent, wallpaper, window corners, titlebars and the panel style together. Fine-tune anything afterwards.</p>
        <div class="fg-f-themes">${Object.entries(THEMES).map(([id, t]) => `<button class="fg-f-theme ${id === cur ? 'on' : ''}" data-theme-id="${id}">${themePreview(id)}<span class="fg-f-tname"><b>${t.name}</b>${id === cur ? `<em>${icon('check', 12)} Active</em>` : ''}</span><small>${t.desc}</small><code>${t.accent} · r${t.radius} · ${t.float ? 'floating' : 'attached'} ${t.size.toUpperCase()}</code></button>`).join('')}<button class="fg-f-theme fg-f-save" data-savetheme><span>${icon('plus', 18)}</span><b>Save current look</b><small>Store these settings as your own theme</small></button></div>
        <h6>Accent colour</h6><div class="fg-f-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${a.name}"></button>`).join('')}
          <label class="fg-f-custom" title="Custom colour"><input type="color" value="${R.state.accent}" data-acc-custom aria-label="Custom accent"><span>${R.state.accent.toUpperCase()}</span></label></div>
        <h6>Wallpaper</h6><div class="fg-f-walls">${R.wallpaperList().map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.name)}"><span style="background:${w.css || `url('${w.url}') center/cover`};background-size:cover"></span><small>${esc(w.name)}</small></button>`).join('')}</div>`;
    } else if (forgeTab === 'windows') {
      const rad = +P('fgRadius', 8);
      body = `<div class="fg-f-sample"><div class="fg-f-swin"><div class="fg-f-stb">${icon('files', 13)}<span>Files — Home</span><i></i><i></i><i></i></div><div class="fg-f-sbody"><span></span><span></span><span></span></div></div></div>
        <div class="fg-f-card">${row('Corner radius', 'Windows, menus and cards follow it', `<div class="fg-f-slider"><input type="range" class="rv-range" min="0" max="18" value="${rad}" data-radius aria-label="Corner radius"><em>${rad}px</em></div>`)}
        ${row('Titlebar', 'Accent-tinted marks the focused window', R.ui.seg([['dark', 'Dark'], ['accent', 'Accent-tinted']], P('fgTitlebar', 'dark'), 'data-pref="fgTitlebar"'))}
        ${row('Window layout', 'Tiling arranges master + stack automatically', R.ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm'))}
        ${row('Font size', 'Scales the whole interface', R.ui.seg([['90', '90%'], ['100', '100%'], ['110', '110%'], ['120', '120%']], String(P('textScale', 100)), 'data-fs'))}
        ${row('Icon style', 'Panel, launcher, desktop and widgets', R.ui.seg([['tile', 'Tile'], ['outline', 'Outline'], ['bare', 'Bare']], P('fgIcons', 'tile'), 'data-pref="fgIcons"'))}
        ${row('Menu and panel blur', 'Solid surfaces everywhere else', R.ui.switch(P('transparency', true), 'data-pref="transparency"'))}</div>`;
    } else if (forgeTab === 'panel') {
      const pos = P('panelPos', 'bottom');
      body = `<div class="fg-f-pos"><div class="fg-f-mon">${['top', 'left', 'right', 'bottom'].map((p) => `<button class="e-${p} ${p === pos ? 'on' : ''}" data-pos="${p}" aria-label="Panel ${p}" title="Move panel to the ${p}"></button>`).join('')}<span>${RivenBrand.mark('gate', { size: 22 })}<small>Click an edge</small></span></div></div>
        <div class="fg-f-card">${row('Position', '', R.ui.seg([['bottom', 'Bottom'], ['top', 'Top'], ['left', 'Left'], ['right', 'Right']], pos, 'data-pref="panelPos"'))}
        ${row('Height', '38 · 46 · 56 px', R.ui.seg([['s', 'S'], ['m', 'M'], ['l', 'L']], P('panelSize', 'm'), 'data-pref="panelSize"'))}
        ${row('Floating', 'Detached with margins and rounded corners', R.ui.switch(P('panelFloat', false), 'data-pref="panelFloat"'))}
        ${row('Task labels', 'Icon + app name (horizontal panels)', R.ui.switch(P('panelLabels', true), 'data-pref="panelLabels"'))}
        ${row('Center tasks', 'Plasma-style centred task manager', R.ui.switch(P('panelCenter', false), 'data-pref="panelCenter"'))}</div>
        <p class="fg-f-hint">${icon('info', 13)} Right-click the panel for the same options. In RIVEN these write Plasma's panel config.</p>`;
    } else {
      body = `<div class="fg-f-card">${row('Desktop icons', 'Home, Welcome, Command Center, Trash', R.ui.switch(P('deskIcons', true), 'data-pref="deskIcons"'))}
        ${row('Widgets', `${widgets.length} on the desktop`, `<button class="rv-btn rv-btn-sm" data-edit>${icon('edit', 14)} Edit desktop</button>`)}
        ${row('Reset widget layout', 'Back to clock, monitor, privacy and quick launch', `<button class="rv-btn rv-btn-sm" data-reset>Reset</button>`)}
        ${row('Reduce motion', '', R.ui.switch(P('motion', 'full') === 'reduced', 'data-motion'))}</div>
        <div class="fg-f-card fg-f-export"><b>Export this look</b><small>Saves theme, panel and widget layout as a <code>.rivenlook</code> file you can share.</small><button class="rv-btn rv-btn-sm" data-export>${icon('download', 14)} Export</button></div>
        <button class="rv-btn rv-btn-sm rv-btn-ghost fg-f-all" data-settings>${icon('settings', 14)} All appearance settings</button>`;
    }
    F.innerHTML = `<header class="fg-f-head"><span class="fg-f-mark">${RivenBrand.mark('gate', { size: 22 })}</span><div><b>Theme Forge</b><small>${THEMES[cur] ? THEMES[cur].name : 'Custom'} · ${R.state.accent.toUpperCase()}</small></div><button class="rv-icon-btn" data-fclose aria-label="Close">${icon('close', 15)}</button></header>
      <nav class="fg-f-tabs">${tabs.map(([id, n, ic]) => `<button data-ftab="${id}" class="${id === forgeTab ? 'on' : ''}">${icon(ic, 14)}<span>${n}</span></button>`).join('')}</nav>
      <div class="fg-f-body">${body}</div>`;
    const nb = F.querySelector('.fg-f-body'); if (nb && scroll) nb.scrollTop = scroll;
  }
  function applyTheme(id) {
    const t = THEMES[id]; if (!t) return; forgeBusy = true;
    R.setPref('fgTheme', id); R.setAccent(t.accent); R.setWallpaper(t.wall);
    R.setPref('fgRadius', t.radius); R.setPref('fgTitlebar', t.titlebar); R.setPref('contrast', t.contrast);
    R.setPref('panelFloat', t.float); R.setPref('panelSize', t.size);
    forgeBusy = false; applyLook(); drawForge();
    R.notify({ app: 'Theme Forge', icon: 'palette', title: t.name + ' applied', body: 'Accent, wallpaper, corners, titlebars and panel style changed together.' });
  }
  (function wireForge() {
    const F = $('.fg-forge');
    F.addEventListener('click', (e) => {
      if (e.target.closest('[data-fclose]')) return close('.fg-forge');
      const tb = e.target.closest('[data-ftab]'); if (tb) { forgeTab = tb.dataset.ftab; drawForge(); F.querySelector('.fg-f-body').scrollTop = 0; return; }
      const th = e.target.closest('[data-theme-id]'); if (th) return applyTheme(th.dataset.themeId);
      if (e.target.closest('[data-savetheme]')) { R.sim('Your look would be saved as a Plasma global theme package (~/.local/share/plasma/look-and-feel). Not written in the prototype.'); return; }
      const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); return; }
      const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); return; }
      const p = e.target.closest('[data-pos]'); if (p) { R.setPref('panelPos', p.dataset.pos); return; }
      if (e.target.closest('[data-edit]')) { close('.fg-forge'); setEdit(true); }
      if (e.target.closest('[data-reset]')) { resetWidgets(); drawForge(); }
      if (e.target.closest('[data-export]')) R.sim('A .rivenlook file would be saved to ~/Documents. Nothing is written in the prototype.');
      if (e.target.closest('[data-settings]')) { close('.fg-forge'); R.wm.open('settings', { args: { page: 'appearance' } }); }
    });
    F.addEventListener('input', (e) => {
      const r = e.target.closest('[data-radius]'); if (r) { forgeBusy = true; R.setPref('fgRadius', +r.value); forgeBusy = false; applyLook(); r.nextElementSibling.textContent = r.value + 'px'; }
      const c = e.target.closest('[data-acc-custom]'); if (c) { forgeBusy = true; R.setAccent(c.value); forgeBusy = false; c.nextElementSibling.textContent = c.value.toUpperCase(); }
    });
    F.addEventListener('change', (e) => { if (e.target.closest('[data-radius], [data-acc-custom]')) drawForge(); });
    F.addEventListener('rv-change', (e) => {
      const v = e.detail.value;
      const p = e.target.closest('[data-pref]'); if (p) { R.setPref(p.dataset.pref, v); return; }
      if (e.target.closest('[data-wm]')) { R.wm.setMode(v); drawForge(); }
      if (e.target.closest('[data-fs]')) R.setPref('textScale', +v);
      if (e.target.closest('[data-motion]')) R.setPref('motion', v ? 'reduced' : 'full');
    });
  })();

  // ------------------------------------------------------------------ desktop icons
  const ICONS = [['Home', 'home', () => R.wm.open('files')], ['Welcome to RIVEN.md', 'filetext', () => R.openPath('/home/len/Desktop/Welcome to RIVEN.md')], ['Command Center', 'command', () => R.wm.open('command')], ['Trash', 'trash', () => R.wm.open('files', { args: { path: '/trash' } })]];
  function buildIcons() {
    const I = $('.fg-icons');
    I.innerHTML = ICONS.map(([n, ic], i) => `<button class="fg-dicon" data-i="${i}"><span class="fg-ico">${icon(ic, 26)}</span><b>${esc(n)}</b></button>`).join('');
    I.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); I.querySelectorAll('.fg-dicon').forEach((x) => x.classList.toggle('sel', x === b)); });
    I.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-i]'); if (b) ICONS[+b.dataset.i][2](); });
  }
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.rv-win, .fg-panel, .fg-pop, .fg-library, .fg-editbar')) return; e.preventDefault();
    const wl = R.wallpaperList(), wi = wl.findIndex((w) => w.id === R.state.wallpaper);
    R.ui.menu(e.clientX, e.clientY, [
      { label: editing ? 'Exit edit mode' : 'Edit desktop', icon: 'edit', hint: 'Alt+E', run: () => setEdit(!editing) },
      { label: 'Add widgets…', icon: 'plus', run: () => { setEdit(true); } },
      { label: 'Change wallpaper…', icon: 'image', run: () => openForge('themes') },
      { label: 'Next wallpaper (' + wl[(wi + 1) % wl.length].name + ')', icon: 'refresh', run: () => R.setWallpaper(wl[(wi + 1) % wl.length].id) }, '-',
      { label: 'Open terminal here', icon: 'terminal', hint: 'Alt+T', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: '/home/len/Desktop' } }) },
      { label: 'Theme Forge…', icon: 'palette', hint: 'Alt+K', run: () => openForge('themes') },
      { label: P('deskIcons', true) ? 'Hide desktop icons' : 'Show desktop icons', icon: 'files', run: () => R.setPref('deskIcons', !P('deskIcons', true)) }, '-',
      { label: 'Configure display…', icon: 'display', run: () => R.wm.open('settings', { args: { page: 'display' } }) },
    ]);
  });

  // ------------------------------------------------------------------ widgets (plasmoids)
  const W = $('.fg-widgets');
  const fmtK = (k) => k >= 1024 ? (k / 1024).toFixed(1) + ' MB/s' : Math.round(k) + ' KB/s';
  const accent = () => R.state.accent;
  const WIDGETS = {
    clock: { name: 'Digital clock', icon: 'clock', desc: 'Time, date and week number.', sizes: { s: [14, 6], l: [20, 9] },
      render(b, w) { b.innerHTML = `<div class="fgw-dclock"><b data-t></b><span data-d></span>${w.size === 'l' ? '<div class="fgw-zones" data-z></div>' : ''}</div>`; },
      tick(b, w) { const d = new Date(); b.querySelector('[data-t]').innerHTML = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '<i>:</i>') + `<small>${String(d.getSeconds()).padStart(2, '0')}</small>`;
        b.querySelector('[data-d]').textContent = R.date(d, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · W' + weekNo(d);
        const z = b.querySelector('[data-z]'); if (z) z.innerHTML = [['UTC', 0], ['NYC', -5], ['TYO', 9]].map(([n, o]) => `<span><small>${n}</small>${new Date(d.getTime() + (d.getTimezoneOffset() + o * 60) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>`).join(''); } },
    analog: { name: 'Analog clock', icon: 'clock', desc: 'A machined dial with a sweep second hand.', sizes: { s: [9, 9], l: [13, 13] },
      render(b) { b.innerHTML = `<svg class="fgw-analog" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" class="rim"/>${Array.from({ length: 60 }, (_, i) => { const a = i * 6 * Math.PI / 180, l = i % 5 ? 3 : 7; return `<line class="${i % 5 ? 'tk' : 'tk5'}" x1="${50 + Math.sin(a) * 43}" y1="${50 - Math.cos(a) * 43}" x2="${50 + Math.sin(a) * (43 - l)}" y2="${50 - Math.cos(a) * (43 - l)}"/>`; }).join('')}
        <text x="50" y="68" class="lbl">RIVEN</text><line data-h x1="50" y1="50" x2="50" y2="28" class="hh"/><line data-m x1="50" y1="50" x2="50" y2="15" class="mh"/><line data-s x1="50" y1="58" x2="50" y2="11" class="sh"/><circle cx="50" cy="50" r="2.6" class="hub"/></svg>`; },
      tick(b) { const d = new Date(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
        b.querySelector('[data-h]').setAttribute('transform', `rotate(${h * 30} 50 50)`); b.querySelector('[data-m]').setAttribute('transform', `rotate(${m * 6} 50 50)`); b.querySelector('[data-s]').setAttribute('transform', `rotate(${s * 6} 50 50)`); } },
    sysmon: { name: 'System monitor', icon: 'gauge', head: 'System', desc: 'CPU, GPU and memory graphs.', sizes: { s: [14, 10], l: [20, 14] },
      render(b, w) { b.innerHTML = ['cpu', 'gpu', 'mem'].map((k) => `<div class="fgw-meter"><div><span>${k.toUpperCase()}</span><b data-v="${k}"></b></div><canvas data-c="${k}"></canvas></div>`).join('') + (w.size === 'l' ? '<div class="fgw-cores"><span>16 threads</span><canvas data-c="cores"></canvas></div><div class="fgw-temps" data-temps></div>' : ''); },
      tick(b, w) { const S = R.sys;
        b.querySelector('[data-v=cpu]').textContent = S.cpuTotal.toFixed(0) + '%'; b.querySelector('[data-v=gpu]').textContent = S.gpu.toFixed(0) + '%'; b.querySelector('[data-v=mem]').textContent = S.mem.toFixed(1) + ' / ' + S.memTotal + ' GB';
        const hc = S.hist.cpu.slice(-60), hg = S.hist.gpu.slice(-60); R.ui.spark(b.querySelector('[data-c=cpu]'), hc, { max: Math.max(25, ...hc) * 1.25, color: accent() }); R.ui.spark(b.querySelector('[data-c=gpu]'), hg, { max: Math.max(25, ...hg) * 1.25, color: '#A879FF' }); R.ui.spark(b.querySelector('[data-c=mem]'), S.hist.mem.slice(-60), { max: 100, color: '#C9C5D6' });
        if (w.size === 'l') { R.ui.bars(b.querySelector('[data-c=cores]'), S.cpu); b.querySelector('[data-temps]').innerHTML = `<span>CPU <b>${S.temp.toFixed(0)}°</b></span><span>GPU <b>${S.gpuTemp.toFixed(0)}°</b></span><span>FAN <b>${S.fan}</b></span><span>VRAM <b>${S.vram.toFixed(1)}G</b></span>`; } } },
    notes: { name: 'Notes', icon: 'note', head: 'Notes', desc: 'A sticky note saved in this browser.', sizes: { s: [13, 10], l: [18, 15] },
      render(b, w) { b.innerHTML = `<textarea class="fgw-notes" spellcheck="false" aria-label="Note" placeholder="Write something…"></textarea>`; const ta = b.querySelector('textarea'); ta.value = store.get('note.' + w.id, '- Re-flash the router\n- Try Theme Forge → Ember\n- Move game library to NVMe'); ta.addEventListener('input', () => store.set('note.' + w.id, ta.value)); } },
    folder: { name: 'Folder view', icon: 'folder', head: '~ / Home', desc: 'Your home folder on the desktop. Double-click to open.', sizes: { s: [14, 12], l: [20, 16] },
      render(b, w) { const list = R.fs.list(R.fs.home) || []; b.innerHTML = `<div class="fgw-folder">${list.map((it) => `<button data-fp="${esc(it.path)}" title="${esc(it.name)}"><span class="fg-ico">${icon(R.kindIcon(R.fs.kind(it.name, it.node)), w.size === 'l' ? 22 : 18)}</span><b>${esc(it.name)}</b></button>`).join('')}</div>`;
        b.onclick = (e) => { const f = e.target.closest('[data-fp]'); b.querySelectorAll('[data-fp]').forEach((x) => x.classList.toggle('sel', x === f)); };
        b.ondblclick = (e) => { const f = e.target.closest('[data-fp]'); if (f && !editing) R.openPath(f.dataset.fp); }; } },
    media: { name: 'Media player', icon: 'music', desc: 'Now playing over MPRIS (simulated, silent).', sizes: { s: [14, 6], l: [16, 11] },
      render(b, w) { w.pos = w.pos || 0.31; b.innerHTML = `<div class="fgw-media ${w.size}"><div class="fgw-art">${R.ui.art('static-bloom', '')}</div><div class="fgw-mi"><small>Night Drive · local file</small><b>Static Bloom</b><div class="fgw-prog"><i data-pr></i></div><div class="fgw-mc"><button data-mc="prev" aria-label="Previous">${icon('left', 14)}</button><button data-mc="play" class="pp" aria-label="Play">${icon(w.playing ? 'stop' : 'play', 15)}</button><button data-mc="next" aria-label="Next">${icon('right', 14)}</button><span data-tm></span></div></div></div>`;
        b.onclick = (e) => { const m = e.target.closest('[data-mc]'); if (!m || editing) return; if (m.dataset.mc === 'play') { w.playing = !w.playing; if (w.playing) R.sim('Playback is simulated. No audio plays in the prototype.'); WIDGETS.media.render(b, w); WIDGETS.media.tick(b, w); } else { w.pos = 0; R.sim('Track skipping is simulated.'); } }; },
      tick(b, w) { if (w.playing) w.pos = (w.pos + 1 / 214) % 1; b.querySelector('[data-pr]').style.width = (w.pos * 100).toFixed(1) + '%'; const s = Math.round(w.pos * 214); b.querySelector('[data-tm]').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 3:34`; } },
    net: { name: 'Network graph', icon: 'network', head: 'Network', desc: 'Download and upload on wlp3s0.', sizes: { s: [14, 8], l: [20, 11] },
      render(b, w) { b.innerHTML = `<div class="fgw-net"><div><span class="dn">${icon('download', 12)} <b data-dn></b></span><span class="up">${icon('upload', 12)} <b data-up></b></span></div><canvas data-c="dn"></canvas>${w.size === 'l' ? '<canvas data-c="up" class="upc"></canvas><small>wlp3s0 · Nighthawk-5G · 5 GHz · encrypted DNS</small>' : ''}</div>`; },
      tick(b, w) { const S = R.sys; b.querySelector('[data-dn]').textContent = fmtK(S.netDown); b.querySelector('[data-up]').textContent = fmtK(S.netUp); R.ui.spark(b.querySelector('[data-c=dn]'), S.hist.down.slice(-70), { color: accent(), grid: true }); const u = b.querySelector('[data-c=up]'); if (u) R.ui.spark(u, S.hist.up.slice(-70), { color: '#A879FF', grid: true }); } },
    quick: { name: 'Quick launch', icon: 'grid', desc: 'One-click shortcuts to your apps.', sizes: { s: [14, 4], l: [14, 8] },
      render(b, w) { const ids = ['terminal', 'files', 'browser', 'apphub', 'gaming', 'ai', 'monitor', 'settings']; b.innerHTML = `<div class="fgw-quick ${w.size}">${ids.slice(0, w.size === 'l' ? 8 : 6).map((id) => `<button data-qa="${id}" title="${esc(R.apps[id].name)}"><span class="fg-ico">${icon(R.apps[id].icon, 18)}</span>${w.size === 'l' ? `<b>${esc(R.apps[id].name)}</b>` : ''}</button>`).join('')}</div>`;
        b.onclick = (e) => { const q = e.target.closest('[data-qa]'); if (q && !editing) R.wm.open(q.dataset.qa); }; } },
    privacy: { name: 'Privacy status', icon: 'privacy', head: 'Privacy', desc: 'Firewall, DNS, onion routing and permissions at a glance.', sizes: { s: [14, 8], l: [17, 12] },
      render(b, w) { b.innerHTML = `<div class="fgw-priv"><div class="fgw-priv-top"><span class="fgw-shield">${icon('privacy', 20)}</span><div><b>Private</b><small>No telemetry · nothing leaves unasked</small></div></div><div class="fgw-priv-rows" data-rows></div>${w.size === 'l' ? '<div class="fgw-priv-big"><b data-blk></b><small>trackers blocked today (demo count)</small></div>' : ''}</div>`;
        b.onclick = (e) => { if (!editing && e.target.closest('.fgw-priv')) R.wm.open('privacy'); }; },
      tick(b, w) { const rows = [['Firewall', R.tog('firewall').on], ['Encrypted DNS', true], ['Onion routing', R.tog('tor').on], ['VPN', R.tog('vpn').on]].concat(w.size === 'l' ? [['Microphone', R.tog('mic').on, 'allowed', 'blocked'], ['Location', false, '', 'never shared']] : []);
        b.querySelector('[data-rows]').innerHTML = rows.map(([n, on, a, z]) => `<span><i class="${on ? 'on' : ''}"></i>${n}<em>${on ? (a || 'on') : (z || 'off')}</em></span>`).join('');
        const k = b.querySelector('[data-blk]'); if (k) k.textContent = (1284 + Math.floor(R.sys.uptime / 40) % 300).toLocaleString(); } },
    calendar: { name: 'Calendar', icon: 'calendar', head: 'Calendar', desc: 'Month view with today marked.', sizes: { s: [13, 12], l: [16, 15] },
      render(b, w) { const d = new Date(); b.innerHTML = `<div class="fgw-cal"><div class="fgw-cal-h"><b>${d.toLocaleDateString([], { month: 'long' })}</b><span>${d.getFullYear()}</span></div>${calHTML(d, w.size === 'l')}${w.size === 'l' ? '<div class="fgw-ev"><span><i></i>18:00  Router firmware window</span><span><i></i>Tue  Backup drive rotation</span></div>' : ''}</div>`; } },
  };
  let widgets = [];
  function defaultLayout() {
    const cols = Math.floor((innerWidth - reserve().l - reserve().r) / G), x = Math.max(8, cols - 15);
    return [{ id: 'w1', type: 'clock', x, y: 1, size: 's' }, { id: 'w2', type: 'sysmon', x, y: 7, size: 's' }, { id: 'w3', type: 'privacy', x, y: 17, size: 's' }, { id: 'w4', type: 'quick', x, y: 25, size: 's' }];
  }
  function loadWidgets() {
    const saved = store.get('widgets', null);
    widgets = Array.isArray(saved) ? saved.filter((w) => WIDGETS[w.type]) : defaultLayout();
    renderWidgets();
  }
  const saveWidgets = () => store.set('widgets', widgets.map(({ id, type, x, y, size }) => ({ id, type, x, y, size })));
  function resetWidgets() { store.del('widgets'); widgets = defaultLayout(); saveWidgets(); renderWidgets(); }
  function wpx(w) { const [cw, ch] = WIDGETS[w.type].sizes[w.size] || WIDGETS[w.type].sizes.s; return { left: w.x * G + 4, top: w.y * G + 4, width: cw * G - 8, height: ch * G - 8, cw, ch }; }
  function renderWidgets() { W.innerHTML = ''; widgets.forEach(mountWidget); clampWidgets(); }
  function redrawWidgets() { widgets.forEach((w) => { if (w.el) { WIDGETS[w.type].render(w.el.querySelector('.fg-w-body'), w); if (WIDGETS[w.type].tick) WIDGETS[w.type].tick(w.el.querySelector('.fg-w-body'), w); } }); }
  function mountWidget(w) {
    const def = WIDGETS[w.type];
    const el = R.el(`<div class="fg-w fgt-${w.type} sz-${w.size} ${def.head ? 'has-head' : ''}" data-wid="${w.id}">
      ${def.head ? `<header class="fg-w-head"><span>${esc(def.head)}</span><i></i></header>` : ''}<div class="fg-w-body"></div>
      <div class="fg-w-tools"><span class="fg-w-dim"></span><button data-wsize title="Toggle size">${icon('max', 12)}<b>${w.size.toUpperCase()}</b></button><button data-wdel title="Remove widget">${icon('close', 12)}</button></div>
      <i class="fg-br tl"></i><i class="fg-br tr"></i><i class="fg-br bl"></i><i class="fg-br br"></i><span class="fg-w-grip" data-grip title="Drag to resize"></span></div>`);
    w.el = el; W.appendChild(el); placeWidget(w);
    def.render(el.querySelector('.fg-w-body'), w);
    if (def.tick) requestAnimationFrame(() => def.tick(el.querySelector('.fg-w-body'), w));
  }
  function placeWidget(w) { const p = wpx(w); Object.assign(w.el.style, { left: p.left + 'px', top: p.top + 'px', width: p.width + 'px', height: p.height + 'px' }); w.el.querySelector('.fg-w-dim').textContent = `${p.cw}×${p.ch} · ${p.width}×${p.height}`; }
  function clampWidgets() {
    if (!W.isConnected) return; const cols = Math.floor((innerWidth - reserve().l - reserve().r) / G), rows = Math.floor((innerHeight - reserve().t - reserve().b) / G);
    widgets.forEach((w) => { if (!w.el) return; const p = wpx(w); w.x = R.clamp(w.x, 0, Math.max(0, cols - p.cw)); w.y = R.clamp(w.y, 0, Math.max(0, rows - p.ch)); placeWidget(w); });
  }
  function tickWidgets() { if (desk.hidden) return; widgets.forEach((w) => { const d = WIDGETS[w.type]; if (d.tick && w.el) d.tick(w.el.querySelector('.fg-w-body'), w); }); }
  function freeSpot(type, size) {
    const [cw, ch] = WIDGETS[type].sizes[size]; const cols = Math.floor((innerWidth - reserve().l - reserve().r) / G), rows = Math.floor((innerHeight - reserve().t - reserve().b) / G);
    const hit = (x, y) => widgets.some((o) => { const p = wpx(o); return x < o.x + p.cw && x + cw > o.x && y < o.y + p.ch && y + ch > o.y; });
    for (let x = 18; x <= cols - cw; x += 1) for (let y = 1; y <= rows - ch; y += 1) if (!hit(x, y)) return { x, y };
    return { x: 18, y: 1 };
  }
  function addWidget(type, at) {
    const s = at || freeSpot(type, 's');
    const w = { id: 'w' + Date.now().toString(36) + Math.floor(Math.random() * 99), type, x: s.x, y: s.y, size: 's' };
    widgets.push(w); mountWidget(w); clampWidgets(); saveWidgets(); drawLibrary();
    w.el.classList.add('fg-w-new'); setTimeout(() => w.el && w.el.classList.remove('fg-w-new'), 700);
    if (!editing) R.notify({ app: 'Widgets', icon: WIDGETS[type].icon, title: WIDGETS[type].name + ' added', body: 'Press Alt + E to move, resize or remove widgets.' });
    return w;
  }
  function removeWidget(w) { w.el.classList.add('fg-w-out'); setTimeout(() => w.el.remove(), 200); widgets = widgets.filter((o) => o !== w); store.del('note.' + w.id); saveWidgets(); drawLibrary(); }
  // drag + resize in edit mode
  W.addEventListener('pointerdown', (e) => {
    if (!editing || e.button !== 0) return;
    const el = e.target.closest('.fg-w'); if (!el) return; const w = widgets.find((o) => o.el === el); if (!w) return;
    if (e.target.closest('[data-wdel]')) { removeWidget(w); return; }
    if (e.target.closest('[data-wsize]')) { w.size = w.size === 's' ? 'l' : 's'; el.className = el.className.replace(/sz-\w/, 'sz-' + w.size); el.querySelector('[data-wsize] b').textContent = w.size.toUpperCase(); placeWidget(w); clampWidgets(); WIDGETS[w.type].render(el.querySelector('.fg-w-body'), w); tickWidgets(); saveWidgets(); return; }
    e.preventDefault(); const grip = e.target.closest('[data-grip]');
    const sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y, p0 = wpx(w);
    $$('.fg-w', W).forEach((x) => x.classList.toggle('fg-w-sel', x === el)); el.classList.add(grip ? 'fg-w-resizing' : 'fg-w-dragging');
    const ghost = W.appendChild(R.el('<div class="fg-w-ghost"></div>'));
    const cols = Math.floor(W.clientWidth / G), rows = Math.floor(W.clientHeight / G);
    let target = w.size;
    const mv = (ev) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (grip) {
        const wantW = p0.width + dx; const sz = WIDGETS[w.type].sizes; target = Math.abs(wantW - (sz.l[0] * G - 8)) < Math.abs(wantW - (sz.s[0] * G - 8)) ? 'l' : 's';
        el.style.width = Math.max(120, p0.width + dx) + 'px'; el.style.height = Math.max(70, p0.height + dy) + 'px';
        const [cw, ch] = sz[target]; Object.assign(ghost.style, { left: p0.left + 'px', top: p0.top + 'px', width: cw * G - 8 + 'px', height: ch * G - 8 + 'px' }); ghost.dataset.label = target.toUpperCase() + ' · ' + cw + '×' + ch;
      } else {
        el.style.left = p0.left + dx + 'px'; el.style.top = p0.top + dy + 'px';
        w.x = R.clamp(Math.round(ox + dx / G), 0, cols - p0.cw); w.y = R.clamp(Math.round(oy + dy / G), 0, rows - p0.ch);
        Object.assign(ghost.style, { left: w.x * G + 4 + 'px', top: w.y * G + 4 + 'px', width: p0.width + 'px', height: p0.height + 'px' }); ghost.dataset.label = `x ${w.x} · y ${w.y}`;
      }
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); ghost.remove();
      el.classList.remove('fg-w-dragging', 'fg-w-resizing');
      if (grip && target !== w.size) { w.size = target; el.className = el.className.replace(/sz-\w/, 'sz-' + w.size); el.querySelector('[data-wsize] b').textContent = w.size.toUpperCase(); WIDGETS[w.type].render(el.querySelector('.fg-w-body'), w); }
      placeWidget(w); clampWidgets(); tickWidgets(); saveWidgets();
    };
    mv(e); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });

  // ------------------------------------------------------------------ edit mode + widget library
  let editing = false, libQuery = '';
  const editbar = $('.fg-editbar'), lib = $('.fg-library');
  function setEdit(on) {
    editing = !!on; closeAll(true); desk.classList.toggle('fg-editing', editing);
    editbar.hidden = !editing; lib.hidden = !editing;
    if (editing) {
      editbar.innerHTML = `<span class="fg-eb-tag">${icon('edit', 14)} Edit mode</span><span class="fg-eb-hint">Drag widgets on the grid · grip resizes · <kbd>Esc</kbd> done</span>
        <button data-eb="lib">${icon('plus', 14)}<span>Add widgets</span></button><button data-eb="panel">${icon('layers', 14)}<span>Configure panel</span></button><button data-eb="forge">${icon('palette', 14)}<span>Theme Forge</span></button><button data-eb="reset">${icon('refresh', 14)}<span>Reset</span></button><button data-eb="done" class="fg-eb-done">${icon('check', 14)}<span>Done</span></button>`;
      drawLibrary();
    } else $$('.fg-w-sel', W).forEach((x) => x.classList.remove('fg-w-sel'));
  }
  editbar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-eb]'); if (!b) return; const k = b.dataset.eb;
    if (k === 'done') setEdit(false); if (k === 'lib') { lib.hidden = !lib.hidden; if (!lib.hidden) drawLibrary(); }
    if (k === 'panel') openForge('panel'); if (k === 'forge') openForge('themes'); if (k === 'reset') resetWidgets();
  });
  function drawLibrary() {
    if (lib.hidden) return;
    const q = libQuery.toLowerCase();
    const list = Object.entries(WIDGETS).filter(([, d]) => !q || (d.name + ' ' + d.desc).toLowerCase().includes(q));
    const had = lib.querySelector('input'); const focused = had && document.activeElement === had;
    lib.innerHTML = `<header><b>Widgets</b><small>${Object.keys(WIDGETS).length} available · drag onto the desktop</small><button class="rv-icon-btn" data-lclose aria-label="Close library">${icon('close', 14)}</button></header>
      <label class="fg-lib-search">${icon('search', 14)}<input placeholder="Search widgets" value="${esc(libQuery)}" aria-label="Search widgets"></label>
      <div class="fg-lib-list">${list.map(([id, d]) => { const n = widgets.filter((w) => w.type === id).length; return `<div class="fg-lib-item" data-wtype="${id}"><span class="fg-lib-ico">${icon(d.icon, 20)}</span><div><b>${d.name}</b><small>${d.desc}</small><em>S ${d.sizes.s.join('×')} · L ${d.sizes.l.join('×')}${n ? ` · <u>×${n} placed</u>` : ''}</em></div><button data-add="${id}" aria-label="Add ${d.name}" title="Add">${icon('plus', 15)}</button></div>`; }).join('') || '<p class="fg-lib-none">No widgets match.</p>'}</div>
      <footer>${icon('download', 13)}<span>Get new widgets…</span>${R.ui.sim}</footer>`;
    const inp = lib.querySelector('input'); inp.addEventListener('input', () => { libQuery = inp.value; drawLibrary(); }); if (focused) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }
  lib.addEventListener('click', (e) => {
    if (e.target.closest('[data-lclose]')) { lib.hidden = true; return; }
    const a = e.target.closest('[data-add]'); if (a) { addWidget(a.dataset.add); return; }
    if (e.target.closest('footer')) R.sim('The widget store (KDE Store) would open. Downloads are simulated.');
  });
  lib.addEventListener('pointerdown', (e) => {
    const it = e.target.closest('.fg-lib-item'); if (!it || e.target.closest('button') || e.button !== 0) return; e.preventDefault();
    const type = it.dataset.wtype, d = WIDGETS[type], [cw, ch] = d.sizes.s; let moved = false;
    const ghost = desk.appendChild(R.el(`<div class="fg-lib-drag"><span>${icon(d.icon, 18)}</span><b>${d.name}</b></div>`)); ghost.style.width = cw * G - 8 + 'px'; ghost.style.height = ch * G - 8 + 'px';
    const mv = (ev) => { moved = moved || Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 5; ghost.style.left = ev.clientX - 30 + 'px'; ghost.style.top = ev.clientY - 20 + 'px'; ghost.classList.toggle('on', moved); };
    const up = (ev) => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); ghost.remove();
      if (!moved) return; const r = W.getBoundingClientRect(); const lr = lib.getBoundingClientRect();
      if (ev.clientX > lr.left && ev.clientX < lr.right && ev.clientY > lr.top && ev.clientY < lr.bottom) return;
      const x = R.clamp(Math.round((ev.clientX - 30 - r.left) / G), 0, Math.floor(r.width / G) - cw), y = R.clamp(Math.round((ev.clientY - 20 - r.top) / G), 0, Math.floor(r.height / G) - ch);
      addWidget(type, { x, y });
    };
    mv(e); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });

  // ------------------------------------------------------------------ keyboard
  function keys(e) {
    if (!login.hidden || desk.hidden) return;
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    const go = (f) => { e.preventDefault(); f(); return false; };
    if (e.code === 'Space' || e.key === 'F1') return go(() => toggle('.fg-launcher'));
    if (k === 'n') return go(() => toggle('.fg-notif'));
    if (k === 'a') return go(() => toggle('.fg-quick'));
    if (k === 'e') return go(() => setEdit(!editing));
    if (k === 'k') return go(() => (isOpen('.fg-forge') ? close('.fg-forge') : openForge()));
    if (k === 'w') return go(() => { closeAll(true); R.wm.overview(); });
    if (k === 't') return go(() => R.wm.open('terminal', { forceNew: true }));
    if (/^[1-4]$/.test(k)) return go(() => R.wm.setWorkspace(+k));
    const f = R.wm.focused; if (!f) return;
    if (e.key === 'ArrowLeft') return go(() => R.wm.snapTo(f, 'left'));
    if (e.key === 'ArrowRight') return go(() => R.wm.snapTo(f, 'right'));
    if (e.key === 'ArrowUp') return go(() => R.wm.toggleMax(f, true));
    if (e.key === 'ArrowDown') return go(() => { if (f.max) R.wm.toggleMax(f, false); else R.wm.minimize(f, true); });
  }

  // ------------------------------------------------------------------ start
  if (Q.has('skip')) { boot.remove(); startDesktop(); }
  else if (Q.has('login')) { boot.remove(); showLogin(); }
  else runBoot(showLogin);
})();
