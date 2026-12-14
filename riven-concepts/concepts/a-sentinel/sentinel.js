/* Concept A: RIVEN Sentinel. The minimalist cybersecurity workstation: a thin status bar
   with a live posture strip, a narrow app rail, a keyboard-first command palette, an
   event-log notification drawer and flat hairline surfaces. Quiet until something matters.
   Everything is simulated inside this page; nothing touches the host computer. */
(function () {
  'use strict';
  const R = Riven, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);
  const PINS = ['files', 'terminal', 'browser', 'security', 'privacy', 'netscope', 'monitor', 'ai', 'gaming', 'apphub', 'settings'];
  const pins = PINS.slice();
  const pad2 = (n) => String(Math.round(n)).padStart(2, '0');
  const hms = (d) => { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); };
  const hm = (d) => { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  // concept-local posture signals the shared toggles do not cover
  const local = { dot: true, cam: false };
  let profile = 'daily';

  // was density ever chosen? (read before init so we only default it on a first run)
  let hadDensity = false;
  try { hadDensity = !!((JSON.parse(localStorage.getItem('riven.sentinel') || '{}').prefs || {}).density); } catch (e) { /* storage blocked */ }

  R.init({
    id: 'sentinel', name: 'RIVEN Sentinel', mark: 'vector', appNav: 'sidebar', terminalPrompt: 'minimal',
    sessionName: 'KDE Plasma 6 + RIVEN Shell (Sentinel)',
    defaultAccent: '#713BDE', defaultWallpaper: 'fault',
    // absolute base: url() inside the --wallpaper custom property resolves against the stylesheet
    // that uses it (concepts/a-sentinel/), not the page, so a relative base breaks.
    wallpaperBase: new URL('../brand/wallpapers/', location.href).href,
    layer: $('#sn-layer'), toastHost: null,
    wm: { controls: 'right', controlStyle: 'bars', gaps: 6 },
    desktopOptions: [
      { id: 'barPos', label: 'Status bar position', type: 'seg', options: [['top', 'Top'], ['bottom', 'Bottom']], value: 'top', icon: 'layers' },
      { id: 'railSide', label: 'App rail side', type: 'seg', options: [['left', 'Left'], ['right', 'Right']], value: 'left', icon: 'sidebar' },
      { id: 'posture', label: 'Posture strip', type: 'switch', value: true, icon: 'security', desc: 'Live firewall, VPN, onion, DNS, mic, camera and game-mode chips in the status bar.' },
      { id: 'meters', label: 'Inline meters', type: 'switch', value: true, icon: 'gauge', desc: 'CPU, memory and network readouts in the status bar.' },
      { id: 'widget', label: 'Posture summary panel', type: 'switch', value: true, icon: 'report', desc: 'Last scan, open ports and updates on the desktop.' },
      { id: 'grid', label: 'Coordinate grid', type: 'switch', value: true, icon: 'grid', desc: 'A faint measurement grid over the wallpaper.' },
    ],
    shortcuts: [['Alt + Space', 'Command palette'], ['Alt + N', 'Event log'], ['Alt + A', 'Quick settings'], ['Alt + 1…4', 'Switch workspace'], ['Alt + T', 'Terminal'], ['Alt + W', 'Overview of all windows'], ['Alt + ←/→', 'Snap window left/right'], ['Alt + ↑/↓', 'Maximise / restore'], ['Alt + L', 'Lock'], ['Alt + K', 'Customize desktop']],
    onKey: keys,
  });
  if (!hadDensity) R.setPref('density', 'compact');

  const boot = $('#sn-boot'), login = $('#sn-login'), desk = $('#sn-desktop');
  const markSvg = (size, cls) => RivenBrand.mark('vector', { size, cls });

  // ------------------------------------------------------------------ boot
  const BOOTLOG = [
    ['0.000000', 'Linux version ' + R.KERNEL + ' (riven@build) #1 SMP PREEMPT_DYNAMIC'],
    ['0.318442', 'secureboot: not enforced · kernel signing planned', 'WARN'],
    ['0.702119', 'cryptsetup: nvme0n1p3 unlocked (luks2, argon2id)'],
    ['0.988305', 'btrfs: mounted @root @home (zstd:1)'],
    ['1.204551', 'apparmor: 84 profiles loaded in enforce mode'],
    ['1.388120', 'nftables: ruleset loaded · policy drop inbound'],
    ['1.522907', 'systemd-resolved: DNS-over-TLS enforced'],
    ['1.730414', 'riven-privacyd: telemetry endpoints blocked'],
    ['1.902331', 'sddm: starting greeter on tty1'],
  ];
  function runBoot(next) {
    const mark = markSvg(88).replace('<path ', '<path pathLength="100" ');
    boot.innerHTML = `<div class="sn-boot-c"><div class="sn-boot-mark">${mark}</div>
      <div class="sn-boot-name"><b>RIVEN</b><span>SENTINEL</span></div>
      <div class="sn-boot-log"><div class="sn-boot-cap">Cosmetic boot log · prototype</div><ol></ol></div></div>
      <button class="sn-boot-skip">Skip <kbd>Esc</kbd></button>`;
    const ol = boot.querySelector('ol'); let i = 0, done = false;
    const fast = R.pref('motion') === 'reduced';
    const step = setInterval(() => { if (i >= BOOTLOG.length) return clearInterval(step); const [t, m, st] = BOOTLOG[i++]; ol.insertAdjacentHTML('beforeend', `<li class="${st ? 'w' : ''}"><span>[${t.padStart(10, ' ')}]</span><em>${esc(m)}</em><b>${st || 'OK'}</b></li>`); }, fast ? 10 : 190);
    const fin = () => { if (done) return; done = true; clearInterval(step); document.removeEventListener('keydown', onk, true); boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 320); };
    const onk = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin(); } };
    document.addEventListener('keydown', onk, true);
    boot.onclick = fin;
    setTimeout(fin, fast ? 300 : 2900);
  }

  // ------------------------------------------------------------------ login
  let loginTimer = null, session = 'plasma';
  login.addEventListener('rv-change', (e) => { if (e.target.closest('[data-session]')) session = e.detail.value; });
  function showLogin(locked) {
    login.hidden = false;
    login.innerHTML = `<div class="sn-login-bg"></div><div class="sn-login-grid"></div>
      <div class="sn-login-time"><b data-lc></b><span data-ld></span></div>
      <form class="sn-login-card" autocomplete="off">
        <div class="sn-lc-brand">${markSvg(22)}<span>RIVEN</span><em>SENTINEL</em></div>
        <h1>${locked ? 'Session locked' : 'Sign in'}</h1>
        <p class="sn-lc-sub">${locked ? 'Your windows are still open. Authenticate to resume.' : 'Workstation access. Any password works in this prototype.'}</p>
        <label class="sn-field"><span>User</span><div class="sn-user"><i>${esc(R.state.user.full[0])}</i><b>${esc(R.state.user.full)}</b><code>${esc(R.state.user.name)}</code></div></label>
        <label class="sn-field"><span>Password</span><input type="password" class="sn-in" placeholder="••••••••" aria-label="Password"></label>
        <div class="sn-field"><span>Session</span>${R.ui.seg([['plasma', 'Plasma'], ['hyprland', 'Hyprland']], 'plasma', 'class="rv-seg sn-session" data-session')}</div>
        <button type="button" class="sn-key" data-key>${icon('key', 14)}<span><b>Security key</b><small>Optional second factor · FIDO2</small></span><em>Use key</em></button>
        <button class="rv-btn rv-btn-primary sn-signin" type="submit">${locked ? 'Unlock' : 'Sign in'} ${icon('right', 14)}</button>
        <footer class="sn-lc-foot"><span>HOST</span><b>${esc(R.state.host)}</b><span>KERNEL</span><b>${esc(R.KERNEL)}</b><span>TTY</span><b>1</b></footer>
      </form>
      <div class="sn-login-acts"><button data-sim="Accessibility: screen reader, on-screen keyboard and larger text would be offered here." aria-label="Accessibility">${icon('accessibility', 15)}</button><button data-sim="Restart and shut down are disabled in the prototype." aria-label="Power">${icon('power', 15)}</button><span class="sn-login-tag">Concept A · Prototype</span></div>`;
    const tick = () => { const lc = login.querySelector('[data-lc]'); if (!lc) return; lc.textContent = hms(); login.querySelector('[data-ld]').textContent = new Date().toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase(); };
    tick(); clearInterval(loginTimer); loginTimer = setInterval(tick, 1000);
    const inp = login.querySelector('input'); setTimeout(() => inp.focus(), 80);
    session = 'plasma';
    login.onclick = (e) => {
      const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim);
      const k = e.target.closest('[data-key]'); if (k) { k.classList.add('wait'); k.querySelector('em').textContent = 'Touch key…'; setTimeout(() => { k.classList.remove('wait'); k.classList.add('ok'); k.querySelector('em').textContent = 'Verified'; R.sim('A FIDO2 security key would be challenged here. No device was contacted.', 'Security key'); }, 900); }
    };
    login.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); clearInterval(loginTimer);
      login.classList.add('out');
      setTimeout(() => { login.hidden = true; login.classList.remove('out'); login.innerHTML = ''; startDesktop(session); }, 300);
    });
  }
  R.lock = () => { closeAll(); desk.classList.add('sn-locked'); showLogin(true); };

  // ------------------------------------------------------------------ desktop
  let started = false;
  function startDesktop(session) {
    desk.hidden = false; desk.classList.remove('sn-locked');
    desk.classList.add('sn-enter'); setTimeout(() => desk.classList.remove('sn-enter'), 600);
    if (session === 'hyprland' && R.wm.mode !== 'tile') { R.wm.setMode('tile'); R.sim('Hyprland session: windows tile automatically. In this prototype it is the same shell in tiling mode.', 'Session'); }
    if (started) return; started = true;
    buildBar(); buildRail(); buildWidget(); applyLayout();
    R.on('wins', () => { drawWs(); drawTitle(); drawRail(); drawTbMeta(); });
    R.on('focus', drawTitle);
    R.on('workspace', drawWs);
    R.on('notifications', () => { drawEvtCount(); if (!$('.sn-log').hidden) drawLog(); });
    R.on('toggles', () => { drawPosture(); drawWidgetPosture(); if (!$('.sn-quick').hidden) drawQuick(); });
    R.on('toggle', onToggle);
    R.on('tick', () => { drawMeters(); drawClock(); });
    R.on('pref', (k) => { if (['barPos', 'railSide', 'posture', 'meters', 'widget', 'grid'].includes(k)) applyLayout(); if (!$('.sn-custom').hidden) drawCustom(); });
    R.on('wmmode', () => { if (!$('.sn-custom').hidden) drawCustom(); });
    R.on('accent', () => { if (!$('.sn-custom').hidden) drawCustom(); });
    R.on('wallpaper', () => { if (!$('.sn-custom').hidden) drawCustom(); });
    R.on('escape', closeAll);
    seedLog();
    if (Q.get('open')) Q.get('open').split(',').filter(Boolean).forEach((a, i) => setTimeout(() => R.wm.open(a.trim()), 140 * i));
    else setTimeout(() => R.notify({ app: 'Sentinel', icon: 'security', level: 'ok', title: 'Workstation ready', body: 'Posture nominal. Alt + Space opens the command palette; the strip above shows what is protecting you.', actions: [{ label: 'Open palette', run: () => openPop('palette') }] }), 700);
    const ui = Q.get('ui'); if (ui) setTimeout(() => openPop({ launcher: 'palette', quick: 'quick', notifications: 'log', customize: 'custom' }[ui] || ui), 500);
  }
  function applyLayout() {
    const d = document.body.classList;
    d.toggle('sn-bar-bottom', R.pref('barPos') === 'bottom');
    d.toggle('sn-rail-right', R.pref('railSide') === 'right');
    d.toggle('sn-no-posture', !R.pref('posture'));
    d.toggle('sn-no-meters', !R.pref('meters'));
    d.toggle('sn-no-widget', !R.pref('widget'));
    d.toggle('sn-no-grid', !R.pref('grid'));
    requestAnimationFrame(() => { R.wm.wins.forEach((w) => { if (w.max) R.wm.toggleMax(w, true); }); if (R.wm.mode === 'tile') R.wm.relayout(); });
  }

  // ------------------------------------------------------------------ status bar
  const bar = $('.sn-bar');
  function buildBar() {
    bar.innerHTML = `<div class="sn-b-left">
        <button class="sn-b-mark" data-act="sys" aria-label="System menu" title="System menu">${markSvg(16)}</button>
        <div class="sn-ws" role="tablist" aria-label="Workspaces"></div>
        <div class="sn-b-title"><span class="sn-b-tico"></span><b></b><em></em></div>
      </div>
      <div class="sn-b-mid"><div class="sn-posture" aria-label="Security posture"></div></div>
      <div class="sn-b-right">
        <div class="sn-meters" aria-label="System meters"></div>
        <button class="sn-b-btn sn-evt" data-act="log" title="Event log (Alt + N)"><span>EVT</span><b>00</b></button>
        <button class="sn-b-btn sn-qbtn" data-act="quick" title="Quick settings (Alt + A)" aria-label="Quick settings">${icon('sliders', 14)}</button>
        <button class="sn-clock" data-act="log" title="Event log"><span></span><b></b></button>
      </div>`;
    bar.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (a) { const k = a.dataset.act; if (k === 'sys') sysMenu(a); else togglePop(k); return; }
      const w = e.target.closest('[data-ws]'); if (w) { R.wm.setWorkspace(+w.dataset.ws); return; }
      const c = e.target.closest('[data-chip]'); if (c) { chipClick(c.dataset.chip); return; }
      if (e.target.closest('[data-posture]')) { R.wm.open('security'); return; }
      if (e.target.closest('.sn-meters')) R.wm.open('monitor');
    });
    bar.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const c = e.target.closest('[data-chip]');
      if (c) return R.ui.menu(e.clientX, e.clientY + 6, [{ label: 'Toggle ' + CHIPS[c.dataset.chip].name, icon: CHIPS[c.dataset.chip].icon, run: () => chipClick(c.dataset.chip) }, '-', { label: 'Open Privacy Center', icon: 'privacy', run: () => R.wm.open('privacy') }, { label: 'Open Security Center', icon: 'security', run: () => R.wm.open('security') }]);
      R.ui.menu(e.clientX, e.clientY + 6, [{ label: 'Customize desktop…', icon: 'sliders', hint: 'Alt+K', run: () => openPop('custom') }, { label: R.pref('barPos') === 'top' ? 'Move bar to bottom' : 'Move bar to top', icon: 'layers', run: () => R.setPref('barPos', R.pref('barPos') === 'top' ? 'bottom' : 'top') }, { label: R.pref('posture') ? 'Hide posture strip' : 'Show posture strip', icon: 'security', run: () => R.setPref('posture', !R.pref('posture')) }, { label: R.pref('meters') ? 'Hide meters' : 'Show meters', icon: 'gauge', run: () => R.setPref('meters', !R.pref('meters')) }]);
    });
    drawWs(); drawTitle(); drawPosture(); drawMeters(); drawClock(); drawEvtCount();
  }
  function drawWs() {
    const box = $('.sn-ws'); if (!box) return;
    box.innerHTML = [1, 2, 3, 4].map((n) => { const has = R.wm.wins.some((w) => w.ws === n); return `<button data-ws="${n}" role="tab" aria-selected="${n === R.wm.workspace}" class="${n === R.wm.workspace ? 'on' : ''} ${has ? 'has' : ''}" title="Workspace ${n} (Alt + ${n})">${n}</button>`; }).join('');
  }
  function drawTitle() {
    const t = $('.sn-b-title'); if (!t) return; const f = R.wm.focused;
    t.querySelector('.sn-b-tico').innerHTML = f ? icon(f.app.icon, 13) : '';
    t.querySelector('b').textContent = f ? f.title() : 'Desktop';
    t.querySelector('em').textContent = f ? f.appId + ' · ws' + f.ws : 'ws' + R.wm.workspace + ' · ' + R.wm.mode;
  }
  function drawTbMeta() { R.wm.wins.forEach((w) => { let m = w.el.querySelector('.sn-tb-meta'); if (!m) { m = R.el('<span class="sn-tb-meta"></span>'); w.el.querySelector('.rv-tb-id').appendChild(m); } m.textContent = w.appId + ' · ws' + w.ws; }); }

  // posture strip
  const CHIPS = {
    firewall: { name: 'Firewall', label: 'FW', icon: 'security', on: () => R.tog('firewall').on, val: (on) => on ? ['DENY-IN', 'ok'] : ['OFF', 'crit'] },
    vpn: { name: 'VPN', label: 'VPN', icon: 'lock', on: () => R.tog('vpn').on, val: (on) => on ? ['WG UP', 'ok'] : ['OFF', 'idle'] },
    tor: { name: 'Onion routing', label: 'ONION', icon: 'onion', on: () => R.tog('tor').on, val: (on) => on ? ['ROUTED', 'ok'] : ['OFF', 'idle'] },
    dot: { name: 'DNS-over-TLS', label: 'DoT', icon: 'globe2', on: () => local.dot, val: (on) => on ? ['TLS', 'ok'] : ['PLAIN', 'warn'] },
    mic: { name: 'Microphone', label: 'MIC', icon: 'mic', on: () => R.tog('mic').on, val: (on) => on ? ['ALLOW', 'idle'] : ['BLOCK', 'ok'] },
    cam: { name: 'Camera', label: 'CAM', icon: 'camera', on: () => local.cam, val: (on) => on ? ['ALLOW', 'idle'] : ['BLOCK', 'ok'] },
    gamemode: { name: 'Game mode', label: 'GAME', icon: 'gaming', on: () => R.tog('gamemode').on, val: (on) => on ? ['PERF', 'attn'] : ['OFF', 'idle'] },
  };
  function posture() {
    if (!R.tog('firewall').on) return ['EXPOSED', 'crit'];
    if (!local.dot) return ['DEGRADED', 'warn'];
    return ['NOMINAL', 'ok'];
  }
  function drawPosture() {
    const box = $('.sn-posture'); if (!box) return;
    const [ps, pk] = posture();
    box.innerHTML = `<button class="sn-pchip sn-psum s-${pk}" data-posture title="Posture: ${ps.toLowerCase()} · open Security Center"><i></i><b>${ps}</b></button>` +
      Object.entries(CHIPS).map(([id, c]) => { const [v, k] = c.val(c.on()); return `<button class="sn-pchip s-${k}" data-chip="${id}" title="${esc(c.name)}: click to toggle · right-click for more"><i></i><span>${c.label}</span><b>${v}</b></button>`; }).join('');
    desk.dataset.posture = pk;
  }
  function chipClick(id) {
    if (id === 'dot') { local.dot = !local.dot; onToggle('dot', local.dot); drawPosture(); drawWidgetPosture(); if (!$('.sn-quick').hidden) drawQuick(); return; }
    if (id === 'cam') { local.cam = !local.cam; onToggle('cam', local.cam); drawPosture(); drawWidgetPosture(); if (!$('.sn-quick').hidden) drawQuick(); return; }
    R.toggle(id);
  }
  // posture changes become event-log entries; only the ones that matter raise a toast
  function onToggle(id, on) {
    const E = {
      firewall: on ? ['ok', 'Firewall enabled', 'Inbound policy back to deny. 14 rules active (simulated).', false] : ['crit', 'Firewall disabled', 'Inbound connections are no longer filtered. Re-enable unless you are testing (simulated).', true],
      vpn: on ? ['ok', 'VPN tunnel up', 'WireGuard · exit node demo-ams-1 (simulated).', false] : ['info', 'VPN tunnel down', 'Traffic leaves through your normal connection.', false],
      tor: on ? ['ok', 'Onion routing on', 'Messengers and Onion windows route through a 3-hop circuit (simulated).', false] : ['info', 'Onion routing off', 'Onion windows will ask before connecting.', false],
      dot: on ? ['ok', 'DNS-over-TLS enforced', 'Resolver queries are encrypted again (simulated).', false] : ['warn', 'DNS in plain text', 'Your resolver and network can read lookups. Turn DoT back on from the strip.', true],
      mic: on ? ['info', 'Microphone allowed', 'Apps with permission may record. The MIC chip turns amber while in use.', false] : ['ok', 'Microphone blocked', 'Hardware input muted for every app (simulated).', false],
      cam: on ? ['info', 'Camera allowed', 'Apps with permission may use the camera.', false] : ['ok', 'Camera blocked', 'Camera device hidden from apps (simulated).', false],
      airplane: on ? ['info', 'Airplane mode', 'All radios off.', false] : null,
    }[id];
    if (!E) return;
    const [level, title, body, loud] = E;
    const n = { app: ['mic', 'cam', 'tor', 'dot'].includes(id) ? 'Privacy Center' : 'Security Center', icon: (CHIPS[id] || {}).icon || 'security', level, title, body, urgency: level === 'crit' ? 'critical' : 'normal' };
    if (loud) R.notify(n); else logEvent(n);
  }
  function logEvent(n) {
    n = Object.assign({ id: R.uid('n'), t: Date.now(), app: 'RIVEN', icon: 'bell', urgency: 'normal', actions: [] }, n);
    R.state.notifications.unshift(n); if (R.state.notifications.length > 60) R.state.notifications.pop();
    R.emit('notifications', R.state.notifications);
  }
  function seedLog() {
    const t = Date.now();
    [['Session', 'user', 'ok', 'Session opened', 'len on tty1 · Plasma (Wayland)', 2000],
      ['Updates', 'update', 'info', '5 updates available', 'Kernel, Mesa and 3 apps. Snapshot will be taken first.', 60000],
      ['Security Center', 'scan', 'ok', 'Scheduled scan finished', '0 findings · 412,086 files (simulated).', 12 * 3600e3],
      ['Privacy Center', 'globe2', 'ok', 'DNS-over-TLS verified', 'Resolver certificate pinned (simulated).', 4 * 3600e3 + 9e5],
      ['Security Center', 'security', 'info', 'Firewall ruleset loaded', 'nftables · 14 rules · policy drop inbound.', 4 * 3600e3 + 1e6]]
      .reverse().forEach(([app, ic, level, title, body, ago]) => logEvent({ app, icon: ic, level, title, body, t: t - ago }));
    R.state.notifications.sort((a, b) => b.t - a.t); R.emit('notifications', R.state.notifications);
  }

  // meters + clock + event count
  const fmtK = (k) => k >= 1000 ? (k / 1024).toFixed(1) + 'M' : Math.round(k) + 'K';
  function drawMeters() {
    const box = $('.sn-meters'); if (!box || document.body.classList.contains('sn-no-meters')) return; const S = R.sys;
    const lvl = (p) => p > 90 ? 'crit' : p > 70 ? 'warn' : '';
    const m = (k, v, p, w) => `<div class="sn-m ${lvl(p)}" style="--w:${w || 44}px"><span>${k}</span><b>${v}</b><i><u style="width:${R.clamp(p, 0, 100)}%"></u></i></div>`;
    box.innerHTML = m('CPU', pad2(S.cpuTotal) + '%', S.cpuTotal, 30) + m('MEM', S.mem.toFixed(1) + 'G', S.mem / S.memTotal * 100, 30) +
      `<div class="sn-m sn-net"><span>NET</span><b>↓${fmtK(S.netDown).padStart(4, ' ')}</b><b>↑${fmtK(S.netUp).padStart(4, ' ')}</b></div>`;
  }
  function drawClock() { const c = $('.sn-clock'); if (!c) return; c.querySelector('b').textContent = hms(); c.querySelector('span').textContent = new Date().toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' }).replace(',', '').toUpperCase(); }
  function drawEvtCount() {
    const b = $('.sn-evt'); if (!b) return; const N = R.state.notifications;
    b.querySelector('b').textContent = pad2(Math.min(99, N.length));
    b.classList.toggle('crit', N.some((n) => n.level === 'crit' || n.urgency === 'critical'));
    b.classList.toggle('warn', N.some((n) => n.level === 'warn'));
    b.classList.toggle('dnd', R.state.dnd);
  }
  function sysMenu(anchor) {
    const r = anchor.getBoundingClientRect(); const bottom = R.pref('barPos') === 'bottom';
    R.ui.menu(r.left, bottom ? r.top - 260 : r.bottom + 4, [
      { label: 'About this workstation', icon: 'info', run: () => R.wm.open('settings', { args: { page: 'about' } }) },
      { label: 'Settings', icon: 'settings', run: () => R.wm.open('settings') },
      { label: 'Customize desktop…', icon: 'sliders', hint: 'Alt+K', run: () => openPop('custom') }, '-',
      { label: R.wm.mode === 'tile' ? 'Floating windows' : 'Tiling windows', icon: 'tile', run: () => R.wm.setMode(R.wm.mode === 'tile' ? 'float' : 'tile') },
      { label: 'Window overview', icon: 'overview', hint: 'Alt+W', run: () => R.wm.overview(true) }, '-',
      { label: 'Lock', icon: 'lock', hint: 'Alt+L', run: () => R.lock() },
      { label: 'Shut down…', icon: 'power', run: () => R.sim('Shut down is disabled in the prototype.') },
    ]);
  }

  // ------------------------------------------------------------------ rail
  const rail = $('.sn-rail');
  function buildRail() {
    rail.innerHTML = `<button class="sn-r-launch" data-act="palette" title="Command palette (Alt + Space)" aria-label="Command palette">${icon('search', 16)}</button>
      <div class="sn-r-apps"></div>
      <div class="sn-r-foot"><button class="sn-r-btn" data-act="lock" title="Lock (Alt + L)" aria-label="Lock">${icon('lock', 15)}</button><button class="sn-r-btn sn-r-power" data-act="power" title="Power" aria-label="Power">${icon('power', 15)}</button></div>`;
    rail.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (a) { const k = a.dataset.act; if (k === 'palette') togglePop('palette'); if (k === 'lock') R.lock(); if (k === 'power') powerMenu(a); return; }
      const t = e.target.closest('[data-app]'); if (t) railClick(t.dataset.app);
    });
    rail.addEventListener('contextmenu', (e) => {
      e.preventDefault(); const t = e.target.closest('[data-app]'); if (!t) return;
      const id = t.dataset.app, w = R.wm.wins.find((x) => x.appId === id), pinned = pins.includes(id);
      R.ui.menu(e.clientX, e.clientY, [{ label: 'New window', icon: 'plus', run: () => R.wm.open(id, { forceNew: true }) },
        w ? { label: 'Move to workspace ' + (w.ws % 4 + 1), icon: 'overview', run: () => R.wm.moveToWorkspace(w, w.ws % 4 + 1) } : null, '-',
        { label: pinned ? 'Unpin from rail' : 'Pin to rail', icon: 'pin', run: () => { const i = pins.indexOf(id); i >= 0 ? pins.splice(i, 1) : pins.push(id); drawRail(); } },
        w ? { label: 'Close', icon: 'close', run: () => R.wm.close(w) } : null].filter(Boolean));
    });
    drawRail();
  }
  function railClick(id) {
    const ws = R.wm.wins.filter((w) => w.appId === id);
    if (!ws.length) return R.wm.open(id);
    const w = ws.find((x) => x.ws === R.wm.workspace) || ws[0];
    if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws);
    if (R.wm.focused === w && !w.min) R.wm.minimize(w, true); else { R.wm.minimize(w, false); R.wm.focus(w); }
  }
  function drawRail() {
    const box = $('.sn-r-apps'); if (!box) return;
    const running = R.wm.wins.map((w) => w.appId).filter((id, i, a) => a.indexOf(id) === i && !pins.includes(id));
    const item = (id) => { const a = R.apps[id]; if (!a) return ''; const n = R.wm.wins.filter((w) => w.appId === id).length; const foc = R.wm.focused && R.wm.focused.appId === id;
      return `<button class="sn-r-app ${n ? 'run' : ''} ${foc ? 'foc' : ''}" data-app="${id}" aria-label="${esc(a.name)}">${icon(a.icon, 18)}${n > 1 ? `<sup>${n}</sup>` : ''}<span class="sn-tip">${esc(a.name)}</span></button>`; };
    box.innerHTML = pins.map(item).join('') + (running.length ? '<i class="sn-r-sep"></i>' + running.map(item).join('') : '');
  }
  function powerMenu(anchor) {
    const r = anchor.getBoundingClientRect(); const right = R.pref('railSide') === 'right';
    R.ui.menu(right ? r.left - 220 : r.right + 6, r.bottom - 150, [
      { label: 'Lock', icon: 'lock', hint: 'Alt+L', run: () => R.lock() }, { label: 'Log out', icon: 'user', run: () => R.sim('Logging out is disabled in the prototype.') }, '-',
      { label: 'Sleep', icon: 'moon', run: () => R.sim('Sleep is disabled in the prototype.') }, { label: 'Restart', icon: 'refresh', run: () => R.sim('Restart is disabled in the prototype.') }, { label: 'Shut down', icon: 'power', run: () => R.sim('Shut down is disabled in the prototype.') },
    ]);
  }

  // ------------------------------------------------------------------ desktop widget: threat & posture summary
  const widget = $('.sn-widget');
  function buildWidget() {
    widget.innerHTML = `<header><span>THREAT &amp; POSTURE</span><b data-wp></b></header>
      <div class="sn-w-checks" data-wc></div>
      <dl class="sn-w-dl">
        <dt>Last scan</dt><dd><b>12 h ago</b><span class="ok">0 findings</span></dd>
        <dt>Open ports</dt><dd><b>2 listening</b><span class="ok">0 exposed</span></dd>
        <dt>Updates</dt><dd><b>5 pending</b><button data-open="updates">Review</button></dd>
        <dt>Snapshots</dt><dd><b>#41</b><span>Btrfs · 1 d</span></dd>
      </dl>
      <table class="sn-w-ports"><tbody>
        <tr><td>22/tcp</td><td>sshd</td><td>lan-only</td></tr>
        <tr><td>631/tcp</td><td>cupsd</td><td>loopback</td></tr>
      </tbody></table>
      <footer><span>Sample data · ${R.ui.sim}</span><button data-open="security">Security Center ›</button></footer>`;
    widget.addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) R.wm.open(o.dataset.open); });
    drawWidgetPosture();
  }
  function drawWidgetPosture() {
    if (!widget.firstChild) return;
    const [ps, pk] = posture(); const b = widget.querySelector('[data-wp]'); b.textContent = ps; b.className = 's-' + pk;
    const checks = [['FW', R.tog('firewall').on, 'bad', 'Firewall'], ['DoT', local.dot, 'warnc', 'DNS-over-TLS'], ['LUKS', true, '', 'Disk encryption'], ['AA', true, '', 'AppArmor'], ['SB', false, 'warnc', 'Secure Boot (kernel signing planned)'], ['VPN', R.tog('vpn').on, '', 'VPN']];
    widget.querySelector('[data-wc]').innerHTML = checks.map(([k, on, bad, name]) => `<span class="${on ? 'on' : bad}" title="${name}: ${on ? 'on' : 'off'}"><i></i>${k}</span>`).join('');
  }

  // ------------------------------------------------------------------ popovers
  const POPS = { palette: '.sn-palette', quick: '.sn-quick', log: '.sn-log', custom: '.sn-custom' };
  const DRAW = { palette: () => drawPalette(), quick: () => drawQuick(), log: () => drawLog(), custom: () => drawCustom() };
  function openPop(k) {
    if (!POPS[k]) return;
    Object.keys(POPS).forEach((x) => { if (x !== k) closePop(x); });
    const el = $(POPS[k]); DRAW[k](); el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    desk.classList.toggle('sn-pal-open', k === 'palette');
    bar.querySelectorAll('[data-act]').forEach((b) => b.classList.toggle('on', b.dataset.act === k));
    if (k === 'palette') { const i = el.querySelector('input'); if (i) i.focus(); }
  }
  function closePop(k) { const el = $(POPS[k]); if (!el || el.hidden) return; el.classList.remove('on'); if (k === 'palette') desk.classList.remove('sn-pal-open'); bar.querySelectorAll(`[data-act="${k}"]`).forEach((b) => b.classList.remove('on')); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 140); }
  function togglePop(k) { const el = $(POPS[k]); if (el.hidden || !el.classList.contains('on')) openPop(k); else closePop(k); }
  function closeAll() { Object.keys(POPS).forEach(closePop); }
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.sn-pop, .sn-bar, .sn-rail, .rv-menu, .sn-toast')) closeAll(); });

  // ---------------- command palette
  const TYPE_ORDER = ['calc', 'command', 'app', 'setting', 'file', 'web'];
  const TYPE_NAME = { calc: 'Calculator', command: 'Commands', app: 'Apps', setting: 'Settings', file: 'Files', web: 'Web' };
  const TAG = { calc: 'CALC', command: 'CMD', app: 'APP', setting: 'SET', file: 'FILE', web: 'WEB' };
  const SHELL_CMDS = () => [
    ['Lock screen', 'lock', 'Alt+L', () => R.lock()],
    ['Toggle firewall', 'security', R.tog('firewall').on ? 'on' : 'off', () => R.toggle('firewall')],
    ['Toggle VPN', 'lock', R.tog('vpn').on ? 'on' : 'off', () => R.toggle('vpn')],
    ['Toggle onion routing', 'onion', R.tog('tor').on ? 'on' : 'off', () => R.toggle('tor')],
    ['Toggle DNS-over-TLS', 'globe2', local.dot ? 'on' : 'off', () => chipClick('dot')],
    ['Toggle game mode', 'gaming', R.tog('gamemode').on ? 'on' : 'off', () => R.toggle('gamemode')],
    ['Profile: Daily', 'home', '', () => setProfile('daily')], ['Profile: Hardened', 'shieldoff', '', () => setProfile('hardened')], ['Profile: Lab', 'bug', '', () => setProfile('lab')],
    [R.wm.mode === 'tile' ? 'Switch to floating windows' : 'Switch to tiling windows', 'tile', '', () => R.wm.setMode(R.wm.mode === 'tile' ? 'float' : 'tile')],
    ['Window overview', 'overview', 'Alt+W', () => R.wm.overview(true)],
    ['Open event log', 'list', 'Alt+N', () => setTimeout(() => openPop('log'), 30)],
    ['Quick settings', 'sliders', 'Alt+A', () => setTimeout(() => openPop('quick'), 30)],
    ['Customize desktop', 'palette', 'Alt+K', () => setTimeout(() => openPop('custom'), 30)],
    ['New terminal', 'terminal', 'Alt+T', () => R.wm.open('terminal', { forceNew: true })],
  ];
  const RECENT = ['/home/len/Documents/threat-model.md', '/home/len/Documents/pentest-scope.txt', '/home/len/Projects/ctf-notes/writeup.md', '/home/len/Documents/notes.md'];
  let pcat = null;
  function paletteItems(q) {
    q = q.trim();
    if (!q) {
      if (pcat) return R.appList(pcat).sort((a, b) => a.name.localeCompare(b.name)).map((a) => ({ type: 'app', group: R.groups[pcat], title: a.name, sub: a.desc, icon: a.icon, run: () => R.wm.open(a.id) }));
      return pins.slice(0, 6).map((id) => R.apps[id]).filter(Boolean).map((a) => ({ type: 'app', group: 'Pinned', title: a.name, sub: a.desc, icon: a.icon, run: () => R.wm.open(a.id) }))
        .concat(RECENT.filter((p) => R.fs.get(p)).map((p) => ({ type: 'file', group: 'Recent', title: R.fs.base(p), sub: p.replace(R.fs.home, '~'), icon: 'filetext', run: () => R.openPath(p) })));
    }
    if (q.startsWith('?')) { const s = q.slice(1).trim(); return s ? [{ type: 'web', title: 'Search the web for "' + s + '"', sub: 'RIVEN Browser · private search', icon: 'browser', run: () => R.wm.open('browser', { args: { url: 'riven://search?q=' + encodeURIComponent(s) } }) }] : []; }
    let out = R.search(q);
    if (!q.startsWith('>') && !q.startsWith('=')) {
      const lq = q.toLowerCase();
      const cmds = SHELL_CMDS().filter(([n]) => n.toLowerCase().includes(lq) || lq.split(/\s+/).every((w) => n.toLowerCase().includes(w))).slice(0, 5).map(([title, ic, hint, run]) => ({ type: 'command', title, sub: hint, icon: ic, run }));
      out = out.concat(cmds);
    }
    if (q.startsWith('=') && !out.some((x) => x.type === 'calc')) out.unshift({ type: 'calc', title: '…', sub: 'Type an expression, e.g. =2^10', icon: 'plus', run: () => {} });
    return TYPE_ORDER.flatMap((t) => out.filter((x) => x.type === t).map((x) => Object.assign(x, { group: TYPE_NAME[t] })));
  }
  function drawPalette() {
    const P = $('.sn-palette');
    const cats = ['riven', 'everyday', 'system'];
    P.innerHTML = `<div class="sn-p-in"><span class="sn-p-caret">›</span><input placeholder="Search apps, settings, files and commands" aria-label="Command palette" spellcheck="false">
        <div class="sn-p-hints"><span><kbd>&gt;</kbd>cmd</span><span><kbd>=</kbd>calc</span><span><kbd>?</kbd>web</span></div></div>
      <div class="sn-p-body"><div class="sn-p-list" role="listbox"></div>
        <aside class="sn-p-side"><h4>Categories</h4>${cats.map((c) => `<button data-cat="${c}" class="${pcat === c ? 'on' : ''}"><span>${R.groups[c]}</span><em>${R.appList(c).length}</em></button>`).join('')}<button data-cat="" class="${!pcat ? 'on' : ''}"><span>Pinned &amp; recent</span><em>${Math.min(6, pins.length) + RECENT.length}</em></button>
          <h4>Session</h4><div class="sn-p-kv"><span>WS</span><b>${R.wm.workspace}/4</b><span>WIN</span><b>${R.wm.wins.length}</b><span>MODE</span><b>${R.wm.mode === 'tile' ? 'tile' : 'float'}</b><span>PROF</span><b>${profile}</b></div></aside></div>
      <footer class="sn-p-foot"><span><kbd>↑</kbd><kbd>↓</kbd> navigate</span><span><kbd>↵</kbd> open</span><span><kbd>Tab</kbd> category</span><span><kbd>Esc</kbd> close</span><em>RIVEN · Sentinel</em></footer>`;
    const inp = P.querySelector('input'), list = P.querySelector('.sn-p-list');
    let items = [], sel = 0;
    const render = () => {
      items = paletteItems(inp.value); sel = R.clamp(sel, 0, Math.max(0, items.length - 1));
      P.classList.toggle('q', !!inp.value.trim());
      let g = null;
      list.innerHTML = items.length ? items.map((it, i) => { const head = it.group !== g ? `<div class="sn-p-group">${esc(it.group)}</div>` : ''; g = it.group;
        return `${head}<button class="sn-p-row ${i === sel ? 'sel' : ''}" data-i="${i}" role="option" aria-selected="${i === sel}"><span class="sn-p-ico">${icon(it.icon, 15)}</span><b>${esc(it.title)}</b><small>${esc(it.sub || '')}</small><em>${TAG[it.type] || it.type.toUpperCase()}</em></button>`; }).join('')
        : `<div class="sn-p-empty">No matches. Try <kbd>?</kbd> to search the web or <kbd>&gt;</kbd> to run a command.</div>`;
    };
    const mark = () => { list.querySelectorAll('.sn-p-row').forEach((b, i) => { b.classList.toggle('sel', i === sel); b.setAttribute('aria-selected', i === sel); if (i === sel) b.scrollIntoView({ block: 'nearest' }); }); };
    const go = (i) => { const it = items[i]; if (!it) return; closePop('palette'); it.run(); };
    render();
    inp.addEventListener('input', () => { sel = 0; render(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!items.length) return; sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
      else if (e.key === 'Tab') { e.preventDefault(); if (inp.value) return; const order = [null, 'riven', 'everyday', 'system']; pcat = order[(order.indexOf(pcat) + (e.shiftKey ? 3 : 1)) % 4]; drawPalette(); $('.sn-palette input').focus(); }
      else if (e.key === 'Escape') closePop('palette');
    });
    P.onclick = (e) => {
      const c = e.target.closest('[data-cat]'); if (c) { pcat = c.dataset.cat || null; drawPalette(); $('.sn-palette input').focus(); return; }
      const r = e.target.closest('[data-i]'); if (r) go(+r.dataset.i);
    };
    P.onmousemove = (e) => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== sel) { sel = +r.dataset.i; mark(); } };
  }

  // ---------------- quick settings
  function setProfile(p) {
    if (p === profile) return; profile = p;
    const set = (id, v) => { if (R.tog(id).on !== v) R.toggle(id, v); };
    if (p === 'daily') { set('firewall', true); set('vpn', false); set('tor', false); local.dot = true; }
    if (p === 'hardened') { set('firewall', true); set('vpn', true); set('tor', true); set('mic', false); local.dot = true; local.cam = false; }
    if (p === 'lab') { set('firewall', true); set('vpn', false); set('tor', false); local.dot = true; }
    drawPosture(); drawWidgetPosture(); if (!$('.sn-quick').hidden) drawQuick();
    const D = { daily: 'Balanced defaults: firewall on, encrypted DNS, VPN and onion routing off.', hardened: 'VPN and onion routing on, microphone and camera blocked, strict firewall (simulated).', lab: 'Isolated lab network 10.13.37.0/24 attached; scanners allowed inside scope only (simulated).' };
    R.notify({ app: 'Sentinel', icon: 'security', level: p === 'hardened' ? 'ok' : 'info', title: 'Profile: ' + p[0].toUpperCase() + p.slice(1), body: D[p] + ' ' + 'Profiles are a prototype demonstration.' });
  }
  $('.sn-quick').addEventListener('rv-change', (e) => { if (e.target.closest('[data-profile]')) setProfile(e.detail.value); });
  function drawQuick() {
    const E = $('.sn-quick');
    const tiles = R.toggles.map((t) => ({ id: t.id, name: t.name, icon: t.icon, on: t.on, sub: t.sub }));
    tiles.splice(6, 0, { id: 'dot', name: 'DNS-over-TLS', icon: 'globe2', on: local.dot, sub: local.dot ? 'Encrypted' : 'Plain text', local: true });
    tiles.push({ id: 'cam', name: 'Camera', icon: 'camera', on: local.cam, sub: local.cam ? 'Allowed' : 'Blocked', local: true });
    E.innerHTML = `<header class="sn-q-head"><span>QUICK SETTINGS</span><em>${hm()}</em></header>
      <div class="sn-q-prof"><span>Profile</span>${R.ui.seg([['daily', 'Daily'], ['hardened', 'Hardened'], ['lab', 'Lab']], profile, 'data-profile')}</div>
      <div class="sn-q-grid">${tiles.map((t) => `<button class="sn-q ${t.on ? 'on' : ''}" data-tog="${t.id}" aria-pressed="${t.on}"><span class="sn-q-top">${icon(t.icon, 15)}<i class="sn-sq"></i></span><b>${esc(t.name)}</b><small>${esc(t.sub)}</small></button>`).join('')}</div>
      <div class="sn-q-sl"><label><span>VOL</span><input type="range" class="rv-range" min="0" max="100" value="${R.state.volume}" data-lvl="volume" aria-label="Volume"><b>${pad2(R.state.volume)}</b></label>
        <label><span>BRT</span><input type="range" class="rv-range" min="10" max="100" value="${R.state.brightness}" data-lvl="brightness" aria-label="Brightness"><b>${pad2(R.state.brightness)}</b></label></div>
      <footer class="sn-q-foot"><span>${icon('battery', 14)} ${R.sys.battery}% · AC</span><button class="sn-q-act" data-open="settings">${icon('settings', 14)} Settings</button><button class="sn-q-act" data-lock>${icon('lock', 14)} Lock</button><button class="sn-q-act" data-sim="Shut down is disabled in the prototype." aria-label="Power">${icon('power', 14)}</button></footer>`;
    E.onclick = (e) => {
      const t = e.target.closest('[data-tog]'); if (t) { const id = t.dataset.tog; if (id === 'dot' || id === 'cam') chipClick(id); else R.toggle(id); return; }
      const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim);
      if (e.target.closest('[data-open]')) { closePop('quick'); R.wm.open('settings'); }
      if (e.target.closest('[data-lock]')) R.lock();
    };
    E.oninput = (e) => { const l = e.target.closest('[data-lvl]'); if (l) { R.setLevel(l.dataset.lvl, +l.value); l.nextElementSibling.textContent = pad2(l.value); } };
  }

  // ---------------- event log (notifications)
  let lfilter = 'all';
  const sev = (n) => n.sim ? 'warn' : n.level || (n.urgency === 'critical' ? 'crit' : 'info');
  function drawLog() {
    const L = $('.sn-log'); const N = R.state.notifications;
    const apps = N.map((n) => n.app).filter((a, i, arr) => arr.indexOf(a) === i);
    if (lfilter !== 'all' && !apps.includes(lfilter)) lfilter = 'all';
    const list = lfilter === 'all' ? N : N.filter((n) => n.app === lfilter);
    const cnt = (k) => N.filter((n) => sev(n) === k).length;
    L.innerHTML = `<header class="sn-l-head"><div><span>EVENT LOG</span><b>${N.length} events</b></div>
        <button class="sn-l-dnd ${R.state.dnd ? 'on' : ''}" data-dnd title="Hold toasts; critical events still show">${icon('moon', 13)} ${R.state.dnd ? 'Focus on' : 'Focus'}</button>
        <button class="sn-l-x" data-close aria-label="Close">${icon('close', 13)}</button></header>
      <div class="sn-l-sum"><span class="s-crit"><i></i>CRIT <b>${pad2(cnt('crit'))}</b></span><span class="s-warn"><i></i>WARN <b>${pad2(cnt('warn'))}</b></span><span class="s-ok"><i></i>OK <b>${pad2(cnt('ok'))}</b></span><span class="s-info"><i></i>INFO <b>${pad2(cnt('info'))}</b></span></div>
      <div class="sn-l-filter">${['all'].concat(apps).map((a) => `<button data-f="${esc(a)}" class="${a === lfilter ? 'on' : ''}">${a === 'all' ? 'All' : esc(a)}</button>`).join('')}</div>
      <div class="sn-l-list">${list.length ? list.map((n) => `<article class="sn-ev s-${sev(n)}"><time>${hms(new Date(n.t))}</time><div><small>${esc(n.app)}${n.sim ? ' · simulated' : ''}</small><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}${n.actions && n.actions.length ? `<div class="sn-ev-acts">${n.actions.map((a, i) => `<button data-act-n="${n.id}" data-ai="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><button class="sn-ev-x" data-x="${n.id}" aria-label="Dismiss">${icon('close', 11)}</button></article>`).join('')
        : `<div class="sn-l-empty"><b>No events</b><span>${lfilter === 'all' ? 'The log is clear. Posture changes and alerts land here.' : 'Nothing from ' + esc(lfilter) + '.'}</span></div>`}</div>
      <footer class="sn-l-foot"><span>${R.date(new Date(), { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>${N.length ? '<button data-clear>Clear log</button>' : ''}</footer>`;
    L.onclick = (e) => {
      const f = e.target.closest('[data-f]'); if (f) { lfilter = f.dataset.f; drawLog(); return; }
      const x = e.target.closest('[data-x]'); if (x) { R.dismiss(x.dataset.x); return; }
      const a = e.target.closest('[data-act-n]'); if (a) { const n = N.find((m) => m.id === a.dataset.actN); if (n) { n.actions[+a.dataset.ai].run(); } return; }
      if (e.target.closest('[data-clear]')) { R.clearNotifications(); return; }
      if (e.target.closest('[data-dnd]')) { R.toggle('dnd'); drawLog(); drawEvtCount(); return; }
      if (e.target.closest('[data-close]')) closePop('log');
    };
  }

  // ---------------- toasts
  const toasts = $('#sn-toasts');
  function toast(n) {
    const s = sev(n);
    const el = R.el(`<div class="sn-toast s-${s}" role="status"><div class="sn-t-main"><div class="sn-t-meta"><time>${hms(new Date(n.t))}</time><span>${esc(n.app)}</span>${n.sim ? R.ui.sim : ''}</div><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}
      ${n.actions && n.actions.length ? `<div class="sn-t-acts">${n.actions.map((a, i) => `<button data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><button class="sn-t-x" aria-label="Dismiss">${icon('close', 12)}</button></div>`);
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
    el.querySelector('.sn-t-x').onclick = kill;
    el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { n.actions[+b.dataset.i].run(); kill(); }; });
    toasts.prepend(el);
    while (toasts.children.length > 4) toasts.lastChild.remove();
    setTimeout(kill, n.sim ? 4200 : s === 'crit' ? 9000 : 6000);
  }

  // ---------------- customize panel
  $('.sn-custom').addEventListener('rv-change', (e) => { const p = e.target.closest('[data-pref]'); if (p) R.setPref(p.dataset.pref, e.detail.value); if (e.target.closest('[data-wm]')) R.wm.setMode(e.detail.value); });
  function drawCustom() {
    const C = $('.sn-custom');
    const all = R.wallpaperList(); const first = ['fault', 'nocturne']; const walls = first.map((id) => all.find((w) => w.id === id)).filter(Boolean).concat(all.filter((w) => !first.includes(w.id)));
    const row = (label, ctrl, sub) => `<div class="sn-c-row"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span>${ctrl}</div>`;
    C.innerHTML = `<header class="sn-c-head"><span>CUSTOMIZE</span><button class="sn-l-x" data-close aria-label="Close">${icon('close', 13)}</button></header>
      <h4>Wallpaper</h4><div class="sn-c-walls">${walls.map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.name)}"><span style="background:${w.css || `url('${w.url}') center/cover`}"></span><b>${esc(w.name)}</b></button>`).join('')}</div>
      <h4>Accent <small>focus · selection · attention</small></h4><div class="sn-c-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${a.name}" aria-label="${a.name}"></button>`).join('')}</div>
      <h4>Layout</h4>
      ${row('Status bar', R.ui.seg([['top', 'Top'], ['bottom', 'Bottom']], R.pref('barPos'), 'data-pref="barPos"'))}
      ${row('App rail', R.ui.seg([['left', 'Left'], ['right', 'Right']], R.pref('railSide'), 'data-pref="railSide"'))}
      ${row('Density', R.ui.seg([['compact', 'Compact'], ['comfortable', 'Comfortable']], R.pref('density'), 'data-pref="density"'))}
      ${row('Windows', R.ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm'))}
      <h4>Instruments</h4>
      ${row('Posture strip', R.ui.switch(R.pref('posture'), 'data-pref="posture"'))}
      ${row('Inline meters', R.ui.switch(R.pref('meters'), 'data-pref="meters"'))}
      ${row('Posture summary', R.ui.switch(R.pref('widget'), 'data-pref="widget"'))}
      ${row('Coordinate grid', R.ui.switch(R.pref('grid'), 'data-pref="grid"'))}
      <button class="rv-btn rv-btn-sm rv-btn-block" data-open>All appearance settings</button>`;
    C.onclick = (e) => {
      if (e.target.closest('[data-close]')) return closePop('custom');
      const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); return; }
      const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); return; }
      if (e.target.closest('[data-open]')) { closePop('custom'); R.wm.open('settings', { args: { page: 'appearance' } }); }
    };
  }

  // ------------------------------------------------------------------ desktop right-click
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.rv-win, .sn-bar, .sn-rail, .sn-pop, .sn-widget, .sn-toast')) return; e.preventDefault();
    R.ui.menu(e.clientX, e.clientY, [
      { label: 'Command palette', icon: 'search', hint: 'Alt+Space', run: () => openPop('palette') },
      { label: 'Open terminal here', icon: 'terminal', hint: 'Alt+T', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: '/home/len/Desktop' } }) },
      { label: 'New text file', icon: 'filetext', run: () => { R.fs.write('/home/len/Desktop/untitled.txt', ''); R.openPath('/home/len/Desktop/untitled.txt'); } }, '-',
      { label: 'Customize desktop…', icon: 'sliders', hint: 'Alt+K', run: () => openPop('custom') },
      { label: 'Next wallpaper', icon: 'image', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
      { label: R.pref('grid') ? 'Hide coordinate grid' : 'Show coordinate grid', icon: 'grid', run: () => R.setPref('grid', !R.pref('grid')) },
      { label: R.pref('widget') ? 'Hide posture summary' : 'Show posture summary', icon: 'report', run: () => R.setPref('widget', !R.pref('widget')) }, '-',
      { label: R.wm.mode === 'tile' ? 'Floating windows' : 'Tiling windows', icon: 'tile', run: () => R.wm.setMode(R.wm.mode === 'tile' ? 'float' : 'tile') },
      { label: 'Window overview', icon: 'overview', hint: 'Alt+W', run: () => R.wm.overview(true) },
      { label: 'Display settings', icon: 'display', run: () => R.wm.open('settings', { args: { page: 'display' } }) },
    ]);
  });

  // ------------------------------------------------------------------ keys
  function keys(e) {
    if (desk.hidden || !login.hidden) return;
    if (!e.altKey) return;
    const f = R.wm.focused;
    const take = (fn) => { e.preventDefault(); e.stopPropagation(); fn(); return false; };
    if (e.code === 'Space') return take(() => togglePop('palette'));
    if (e.code === 'KeyA') return take(() => togglePop('quick'));
    if (e.code === 'KeyN') return take(() => togglePop('log'));
    if (e.code === 'KeyK') return take(() => togglePop('custom'));
    if (e.code === 'KeyW') return take(() => R.wm.overview());
    if (e.code === 'KeyT') return take(() => { closeAll(); R.wm.open('terminal', { forceNew: true }); });
    if (e.code === 'KeyL') return take(() => R.lock());
    if (/^Digit[1-4]$/.test(e.code)) return take(() => R.wm.setWorkspace(+e.code.slice(5)));
    if (f && e.key === 'ArrowLeft') return take(() => R.wm.snapTo(f, 'left'));
    if (f && e.key === 'ArrowRight') return take(() => R.wm.snapTo(f, 'right'));
    if (f && e.key === 'ArrowUp') return take(() => R.wm.toggleMax(f, true));
    if (f && e.key === 'ArrowDown') return take(() => { if (f.max) R.wm.toggleMax(f, false); else R.wm.minimize(f, true); });
  }

  // ------------------------------------------------------------------ start
  R.on('toast', toast);
  if (Q.has('skip')) { boot.remove(); startDesktop(); }
  else if (Q.has('login')) { boot.remove(); showLogin(); }
  else runBoot(() => showLogin());
})();
