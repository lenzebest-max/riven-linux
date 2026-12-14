/* Concept C: RIVEN Cipher. The keyboard-driven tiling workstation (Hyprland + RIVEN Shell).
   Dense, terminal-first, mono everywhere: a waybar-style module bar, a rofi-style launcher
   with modes, mako-style notifications, a hyprland.conf-style config panel and Alt keybinds.
   Everything here runs inside the page only; nothing touches the host computer. */
(function () {
  'use strict';
  const R = Riven, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);
  const desk = $('#cx-desktop'), boot = $('#cx-boot'), login = $('#cx-login'), layer = $('#cx-layer');
  const BAR_H = 30, BAR_M = 8;

  // keybinds: one table drives the engine's shortcut list, the cheat sheet and the hint card
  const KEYS = [
    ['Windows', [['Alt + Enter', 'Terminal'], ['Alt + Q', 'Close focused window'], ['Alt + F', 'Toggle floating / tiling'], ['Alt + M', 'Maximise (floating mode)'], ['Alt + H / L', 'Focus previous / next'], ['Alt + ← / →', 'Focus previous / next'], ['Alt + Shift + ← / →', 'Swap with neighbour (promote to master)'], ['Alt + [ / ]', 'Shrink / grow master area']]],
    ['Workspaces', [['Alt + 1…4', 'Switch workspace'], ['Alt + Shift + 1…4', 'Move window to workspace'], ['Alt + W', 'Overview'], ['Alt + Tab', 'Cycle windows']]],
    ['Shell', [['Alt + D', 'Launcher (run)'], ['Alt + Space', 'Launcher (run)'], ['Alt + N', 'Notification centre'], ['Alt + A', 'Quick settings'], ['Alt + C', 'Config (riven.conf preview)'], ['Alt + /', 'This cheat sheet'], ['Alt + Shift + L', 'Lock session'], ['Esc', 'Close panels and overview']]],
  ];

  R.init({
    id: 'cipher', name: 'RIVEN Cipher', mark: 'prompt', appNav: 'sidebar', terminalPrompt: 'powerline',
    sessionName: 'Hyprland + RIVEN Shell (Cipher)',
    defaultAccent: '#713BDE', defaultWallpaper: 'fault',
    extraWallpapers: [{ id: 'grid', name: 'Cipher Grid', note: 'Dot grid on obsidian with a low violet glow. Made for tiling.', css: 'radial-gradient(circle at 1px 1px, rgba(232,229,240,.075) 1px, transparent 1.5px) 0 0 / 22px 22px, radial-gradient(ellipse at 85% 115%, rgba(113,59,222,.38), transparent 55%), radial-gradient(ellipse at 0% -10%, rgba(168,121,255,.12), transparent 45%), #09090F' }],
    layer, toastHost: null,
    workArea: () => { const r = layer.getBoundingClientRect(); const top = R.pref('barPos') !== 'bottom'; return { x: 0, y: top ? BAR_H + BAR_M : 0, w: r.width, h: r.height - BAR_H - BAR_M }; },
    wm: { mode: 'tile', gaps: 10, controls: 'right', controlStyle: 'text', snap: true },
    desktopOptions: [
      { id: 'barPos', label: 'Bar position', type: 'seg', options: [['top', 'Top'], ['bottom', 'Bottom']], value: 'top', icon: 'sidebar', desc: 'Where the module bar sits.' },
      { id: 'blur', label: 'Window blur', type: 'switch', value: true, icon: 'layers', desc: 'Translucent windows with background blur (decoration:blur).' },
      { id: 'anim', label: 'Animations', type: 'switch', value: true, icon: 'wave', desc: 'Pop-in windows and sliding tiles.' },
      { id: 'hints', label: 'Empty-desktop hints', type: 'switch', value: true, icon: 'keyboard', desc: 'Keybind card when a workspace has no windows.' },
    ],
    shortcuts: KEYS.reduce((a, g) => a.concat(g[1]), []).filter((k) => k[0] !== 'Alt + Tab' && k[0] !== 'Esc'),
    onKey: keys,
  });
  // config-only prefs (stored with the rest; no Settings row of their own)
  const DEF = { gaps: 10, border: 2, rounding: 6, layout: 'tile' };
  Object.keys(DEF).forEach((k) => { if (R.pref(k) == null) R.state.prefs[k] = DEF[k]; });
  R.config.wm.gaps = +R.pref('gaps');

  // ------------------------------------------------------------------ helpers
  const pad2 = (n) => String(n).padStart(2, '0');
  const clock = (d) => { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); };
  const kb = (k) => k.split(' + ').map((x) => `<kbd>${esc(x.toLowerCase())}</kbd>`).join('<i>+</i>');
  const BLOCKS = '▁▂▃▄▅▆▇█';
  const spark = (arr, n) => { const a = arr.slice(-n); const lo = Math.min(...a), hi = Math.max(...a, lo + 4); return a.map((v) => BLOCKS[Math.max(0, Math.min(7, Math.round((v - lo) / (hi - lo) * 7)))]).join(''); };
  const rate = (kb) => kb >= 1024 ? (kb / 1024).toFixed(1) + 'M' : Math.round(kb) + 'K';
  const upt = (s) => `${Math.floor(s / 3600)}h ${pad2(Math.floor(s / 60) % 60)}m`;
  function applyLook() {
    const s = document.documentElement.style;
    s.setProperty('--cx-gap', R.pref('gaps') + 'px');
    s.setProperty('--cx-bw', R.pref('border') + 'px');
    s.setProperty('--r-win', R.pref('rounding') + 'px');
    const d = document.documentElement.classList;
    d.toggle('cx-blur', !!R.pref('blur')); d.toggle('cx-noanim', !R.pref('anim')); d.toggle('cx-bar-bottom', R.pref('barPos') === 'bottom');
    R.config.wm.gaps = +R.pref('gaps');
  }
  function setA2(hex) { document.documentElement.style.setProperty('--cx-a2', hex.toLowerCase() === '#713bde' ? '#A879FF' : R.mix(hex, '#ffffff', 0.38)); }
  setA2(R.state.accent); R.on('accent', setA2);
  // engine workaround: a relative url() inside --wallpaper resolves against the stylesheet that
  // uses the variable (concepts/c-cipher/), not the page, so rewrite it as an absolute URL.
  function absWall() { const w = R.wallpaperList().find((x) => x.id === R.state.wallpaper); if (w && w.url) document.documentElement.style.setProperty('--wallpaper', `url("${new URL(w.url, location.href).href}")`); }
  absWall(); R.on('wallpaper', absWall);
  applyLook();

  // ------------------------------------------------------------------ boot (cosmetic TTY)
  function runBoot(next) {
    const lines = [
      ['dim', 'RIVEN Linux 1.0 (concept) · cosmetic boot sequence · nothing is being started'],
      ['k', '[    0.000000] Linux version ' + R.KERNEL + ' (gcc 14.2) #1 SMP PREEMPT_DYNAMIC'],
      ['k', '[    0.081337] Command line: BOOT_IMAGE=/vmlinuz root=/dev/mapper/riven-root quiet splash'],
      ['k', '[    0.412000] amdgpu 0000:0b:00.0: [drm] fb0: amdgpudrmfb frame buffer device'],
      ['k', '[    1.020551] Btrfs loaded, zoned=yes, fsverity=yes'],
      ['ok', 'Started Journal Service.'], ['ok', 'Unlocked encrypted volume riven-root.'], ['ok', 'Reached target Local File Systems.'],
      ['ok', 'Finished Load AppArmor profiles.'], ['ok', 'Started nftables firewall (deny inbound).'], ['ok', 'Started RIVEN privacy daemon.'],
      ['ok', 'Started Network Manager.'], ['ok', 'Started DNS-over-TLS resolver.'], ['ok', 'Started Snapper timeline (snapshot #41).'],
      ['ok', 'Started PipeWire Multimedia Service.'], ['ok', 'Started Ollama local model runtime.'], ['ok', 'Reached target Network is Online.'],
      ['ok', 'Started greetd login manager.'], ['ok', 'Reached target Graphical Interface.'],
    ];
    boot.innerHTML = `<div class="cx-tty"></div><div class="cx-boot-brand" hidden>${RivenBrand.mark('prompt', { size: 64 })}<div><b>riven<i class="cx-caret"></i></b><span>hyprland · tty1 · ready</span></div></div><div class="cx-boot-skip">press any key to skip</div>`;
    boot.classList.add('on');
    const tty = boot.querySelector('.cx-tty'); let i = 0, done = false, t1, t2;
    const fin = () => { if (done) return; done = true; clearInterval(t1); clearTimeout(t2); document.removeEventListener('keydown', fin, true); boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 260); };
    const fast = R.pref('motion') === 'reduced';
    t1 = setInterval(() => {
      if (i >= lines.length) { clearInterval(t1); tty.hidden = true; boot.querySelector('.cx-boot-brand').hidden = false; t2 = setTimeout(fin, 750); return; }
      const [k, t] = lines[i++];
      tty.insertAdjacentHTML('beforeend', k === 'ok' ? `<div><span class="cx-ok">[  OK  ]</span> ${esc(t)}</div>` : `<div class="cx-${k}">${esc(t)}</div>`);
    }, fast ? 5 : 72);
    boot.onclick = fin; document.addEventListener('keydown', fin, true);
  }

  // ------------------------------------------------------------------ login (greetd / tuigreet style)
  const SESSIONS = ['Hyprland', 'Plasma'];
  function showLogin() {
    login.hidden = false; let sess = 0;
    login.innerHTML = `<div class="cx-lg-top"><span data-lt></span></div>
      <form class="cx-lg-box" autocomplete="off">
        <div class="cx-lg-title"><span>${RivenBrand.mark('prompt', { size: 13 })} riven</span></div>
        <p class="cx-lg-greet">Welcome to RIVEN Linux 1.0 (concept) · <span class="cx-dim">tty1</span></p>
        <label class="cx-lg-row"><span>username</span><input data-u value="${esc(R.state.user.name)}" spellcheck="false" aria-label="Username"></label>
        <label class="cx-lg-row"><span>password</span><input data-p type="password" placeholder="any password works" aria-label="Password"></label>
        <div class="cx-lg-row"><span>session</span><button type="button" class="cx-lg-sess" data-sess aria-label="Session"><i>‹</i><b></b><i>›</i></button><small>F3 / ← →</small></div>
        <div class="cx-lg-msg" aria-live="polite"></div>
        <button class="cx-lg-go" type="submit">authenticate ⏎</button>
      </form>
      <div class="cx-lg-foot"><span><kbd>F2</kbd> command</span><span><kbd>F3</kbd> session</span><span><kbd>F12</kbd> power</span><em>greetd · tuigreet · prototype: any password</em></div>`;
    const tick = () => { const d = new Date(); login.querySelector('[data-lt]').textContent = d.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + clock(d); };
    tick(); const tm = setInterval(tick, 5000);
    const sb = login.querySelector('[data-sess] b'); const drawS = () => { sb.textContent = SESSIONS[sess]; }; drawS();
    const cycle = (d) => { sess = (sess + d + SESSIONS.length) % SESSIONS.length; drawS(); };
    login.querySelector('[data-sess]').onclick = () => cycle(1);
    const pw = login.querySelector('[data-p]'); setTimeout(() => pw.focus(), 60);
    const onk = (e) => {
      if (login.hidden) return;
      if (e.key === 'F3') { e.preventDefault(); cycle(1); }
      if (e.key === 'F2') { e.preventDefault(); R.sim('F2 would let you type a custom session command.'); }
      if (e.key === 'F12') { e.preventDefault(); R.sim('Power menu (reboot / shut down) is disabled in the prototype.'); }
      if (e.target.closest && e.target.closest('[data-sess]') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) cycle(e.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', onk);
    login.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const msg = login.querySelector('.cx-lg-msg'); msg.textContent = 'authenticating len…';
      setTimeout(() => {
        clearInterval(tm); document.removeEventListener('keydown', onk);
        login.classList.add('out');
        setTimeout(() => { login.hidden = true; login.classList.remove('out'); startDesktop(); if (SESSIONS[sess] === 'Plasma') R.sim('The Plasma session is explored in concept E (Prime). Starting Hyprland.'); }, 300);
      }, 380);
    });
  }
  R.lock = () => { closeAll(); desk.classList.add('cx-locked'); showLogin(); };

  // ------------------------------------------------------------------ desktop
  let started = false;
  function startDesktop() {
    desk.hidden = false; desk.classList.remove('cx-locked'); desk.classList.add('cx-enter'); setTimeout(() => desk.classList.remove('cx-enter'), 700);
    if (started) return; started = true;
    R.wm.setMode(R.pref('layout') === 'float' ? 'float' : 'tile');
    buildBar(); drawHint();
    R.on('wins', () => { drawWs(); drawTitle(); drawHint(); }); R.on('workspace', () => { drawWs(); drawHint(); });
    R.on('wmmode', () => { drawWs(); if (!$('.cx-config').hidden) drawConfig(); });
    R.on('toggles', () => { drawRight(); if (!$('.cx-nc').hidden) drawNC(); });
    R.on('notifications', () => { drawRight(); if (!$('.cx-nc').hidden) drawNC(); });
    R.on('level', drawRight); R.on('tick', drawRight); R.on('clock', drawRight);
    R.on('pref', (k) => { if (['barPos', 'blur', 'anim', 'hints'].includes(k)) { applyLook(); relayout(); drawHint(); if (!$('.cx-config').hidden) drawConfig(); } });
    R.on('overview', (on) => desk.classList.toggle('cx-ov', on));
    R.on('open', decorate);
    if (Q.get('open')) Q.get('open').split(',').forEach((a, i) => setTimeout(() => R.wm.open(a.trim()), 140 * i));
    else setTimeout(() => R.notify({ app: 'riven-shell', icon: 'terminal', title: 'Cipher session ready', body: 'alt+enter terminal · alt+d launcher · alt+/ every keybind', actions: [{ label: 'keybinds', run: () => open('keys') }] }), 700);
    const ui = Q.get('ui'); if (ui) setTimeout(() => open(ui === 'quick' ? 'quick' : ui === 'notifications' ? 'nc' : ui === 'customize' ? 'config' : ui === 'keys' ? 'keys' : 'launcher'), 500);
  }
  function relayout() { if (R.wm.mode === 'tile') R.wm.relayout(); else R.wm.wins.forEach((w) => { if (w.max) R.wm.toggleMax(w, true); }); }
  // titlebar: show the window class (app id) like hyprctl does
  function decorate(w) {
    const id = w.el.querySelector('.rv-tb-id'); if (!id || id.querySelector('.cx-cls')) return;
    id.insertAdjacentHTML('afterbegin', `<span class="cx-cls">${esc(w.appId)}</span><span class="cx-sep">›</span>`);
  }

  // ------------------------------------------------------------------ waybar-style bar
  const bar = $('.cx-bar');
  function buildBar() {
    bar.innerHTML = `<div class="cx-group cx-left">
        <button class="cx-mod cx-logo" data-act="launcher" title="Launcher (Alt + D)">${RivenBrand.mark('prompt', { size: 14 })}</button>
        <div class="cx-mod cx-ws" role="tablist" aria-label="Workspaces"></div>
        <button class="cx-mod cx-layout" data-act="layout" title="Toggle floating / tiling (Alt + F)"></button>
      </div>
      <div class="cx-group cx-center"><button class="cx-mod cx-title" data-act="windows" title="Windows (Alt + W overview)"></button></div>
      <div class="cx-group cx-right">
        <button class="cx-mod cx-m-cpu" data-act="monitor" title="CPU · open System Monitor"></button>
        <button class="cx-mod cx-m-mem" data-act="monitor" title="Memory · open System Monitor"></button>
        <button class="cx-mod cx-m-net" data-act="netscope" title="Network · open NetScope"></button>
        <button class="cx-mod cx-m-vol" data-act="quick" title="Volume · quick settings (Alt + A)"></button>
        <button class="cx-mod cx-m-sec" data-act="privacy" title="Onion · VPN · Firewall · open Privacy Center"></button>
        <button class="cx-mod cx-m-bat" data-act="quick" title="Battery · quick settings"></button>
        <button class="cx-mod cx-m-clock" data-act="nc" title="Notifications (Alt + N)"></button>
        <button class="cx-mod cx-m-keys" data-act="keys" title="Keybinds (Alt + /)" aria-label="Keybinds">?</button>
      </div>`;
    bar.addEventListener('click', (e) => {
      const ws = e.target.closest('[data-ws]'); if (ws) { R.wm.setWorkspace(+ws.dataset.ws); return; }
      const a = e.target.closest('[data-act]'); if (!a) return; const act = a.dataset.act;
      if (act === 'launcher') toggle('launcher'); else if (act === 'windows') { if (R.wm.wins.length) toggle('launcher', 'windows'); else toggle('launcher'); }
      else if (act === 'layout') toggleLayout(); else if (act === 'quick') toggle('quick'); else if (act === 'nc') toggle('nc'); else if (act === 'keys') toggle('keys');
      else { closeAll(); R.wm.open(act); }
    });
    bar.addEventListener('contextmenu', (e) => { e.preventDefault(); R.ui.menu(e.clientX, e.clientY, [{ label: R.pref('barPos') === 'bottom' ? 'Move bar to top' : 'Move bar to bottom', icon: 'sidebar', run: () => R.setPref('barPos', R.pref('barPos') === 'bottom' ? 'top' : 'bottom') }, { label: 'Edit config…', icon: 'sliders', hint: 'Alt+C', run: () => open('config') }]); });
    bar.querySelector('.cx-left').appendChild($('.cx-tag'));
    drawWs(); drawTitle(); drawRight();
  }
  function drawWs() {
    const ws = $('.cx-ws'); if (!ws) return;
    ws.innerHTML = [1, 2, 3, 4].map((n) => { const c = R.wm.wins.filter((w) => w.ws === n).length; return `<button data-ws="${n}" role="tab" aria-selected="${n === R.wm.workspace}" class="${n === R.wm.workspace ? 'on' : ''} ${c ? 'has' : ''}" title="Workspace ${n}${c ? ' · ' + c + ' window' + (c > 1 ? 's' : '') : ''} (Alt + ${n})">${n}</button>`; }).join('');
    const tile = R.wm.mode === 'tile';
    $('.cx-layout').innerHTML = `<b>${tile ? '[]=' : '&gt;&lt;&gt;'}</b><span>${tile ? 'tile' : 'float'}</span>`;
  }
  function drawTitle() {
    const t = $('.cx-title'); if (!t) return; const f = R.wm.focused;
    const vis = R.wm.visible().length;
    t.innerHTML = f && !f.min && f.ws === R.wm.workspace ? `<i>${esc(f.appId)}</i><span>${esc(f.title())}</span>${vis > 1 ? `<em>${vis}</em>` : ''}` : `<i>riven</i><span class="cx-dim">workspace ${R.wm.workspace} · empty</span>`;
  }
  function drawRight() {
    if (!$('.cx-m-cpu')) return; const S = R.sys;
    $('.cx-m-cpu').innerHTML = `${icon('cpu', 13)}<span class="cx-spark">${spark(S.hist.cpu, 8)}</span><b>${pad2(Math.round(S.cpuTotal))}%</b>`;
    $('.cx-m-mem').innerHTML = `${icon('memory', 13)}<b>${S.mem.toFixed(1)}</b><span class="cx-dim">/${S.memTotal}G</span>`;
    $('.cx-m-net').innerHTML = !R.tog('airplane').on ? `${icon('wifi', 13)}<span class="cx-dim">↓</span><b>${rate(S.netDown).padStart(5, ' ')}</b><span class="cx-dim">↑</span><b>${rate(S.netUp).padStart(4, ' ')}</b>` : `${icon('wifi', 13)}<span class="cx-dim">offline</span>`;
    $('.cx-m-vol').innerHTML = `${icon(R.state.volume ? 'volume' : 'mute', 13)}<b>${String(R.state.volume).padStart(2, ' ')}%</b>`;
    const L = (id, ch, name) => `<b class="${R.tog(id).on ? 'on' : ''}" title="${name}: ${R.tog(id).on ? 'on' : 'off'}">${ch}</b>`;
    $('.cx-m-sec').innerHTML = `${icon('security', 13)}${L('tor', 'O', 'Onion routing')}${L('vpn', 'V', 'VPN')}${L('firewall', 'F', 'Firewall')}`;
    $('.cx-m-bat').innerHTML = `${icon('battery', 14)}<b>${S.battery}%</b>`;
    const n = R.state.notifications.length;
    $('.cx-m-clock').innerHTML = `${R.state.dnd ? icon('moon', 13) : icon('bell', 13)}${n ? `<em>${n > 9 ? '9+' : n}</em>` : ''}<b>${clock()}</b>`;
    drawHintStats();
  }

  // ------------------------------------------------------------------ empty-desktop hint card
  function drawHint() {
    const h = $('.cx-hint'); const show = R.pref('hints') && !R.wm.visible().length;
    h.classList.toggle('on', !!show);
    if (!show) return;
    if (!h.firstChild) {
      h.innerHTML = `<div class="cx-hint-card">
        <div class="cx-hint-mark">${RivenBrand.mark('prompt', { size: 44 })}<div><b>riven<span>::</span>cipher</b><small>hyprland + riven shell · tiling</small></div></div>
        <div class="cx-hint-keys">${[['Alt + Enter', 'terminal'], ['Alt + D', 'launcher'], ['Alt + 1…4', 'workspaces'], ['Alt + Q', 'close window'], ['Alt + F', 'float / tile'], ['Alt + /', 'all keybinds']].map(([k, d]) => `<div><span>${kb(k)}</span><em>${d}</em></div>`).join('')}</div>
        <pre class="cx-hint-sys"></pre></div>`;
    }
    drawHintStats();
  }
  function drawHintStats() {
    const p = $('.cx-hint.on .cx-hint-sys'); if (!p) return; const S = R.sys;
    p.innerHTML = `<span class="cx-k">ws</span> ${R.wm.workspace}/4   <span class="cx-k">layout</span> ${R.wm.mode}   <span class="cx-k">up</span> ${upt(S.uptime)}\n<span class="cx-k">cpu</span> ${pad2(Math.round(S.cpuTotal))}% <span class="cx-sp">${spark(S.hist.cpu, 16)}</span>   <span class="cx-k">mem</span> ${S.mem.toFixed(1)}/${S.memTotal}G\n<span class="cx-k">kernel</span> ${R.KERNEL}   <span class="cx-k">fw</span> ${R.tog('firewall').on ? 'deny-in' : 'off'}   <span class="cx-k">telemetry</span> none`;
  }

  // ------------------------------------------------------------------ overlay manager
  const POPS = { launcher: '.cx-launcher', nc: '.cx-nc', quick: '.cx-nc', config: '.cx-config', keys: '.cx-keys' };
  function open(name, arg) {
    const sel = POPS[name]; if (!sel) return;
    Object.entries(POPS).forEach(([n, s]) => { if (s !== sel) close(n); });
    const el = $(sel);
    if (name === 'launcher') drawLauncher(arg); if (name === 'nc' || name === 'quick') drawNC(name === 'quick'); if (name === 'config') drawConfig(); if (name === 'keys') drawKeys();
    el.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  }
  function close(name) { const el = $(POPS[name]); if (!el || el.hidden) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 200); }
  function toggle(name, arg) {
    const el = $(POPS[name]);
    if (!el.hidden && el.classList.contains('on')) {
      if (name === 'launcher' && arg && L.mode !== arg) return setMode(arg);
      if ((name === 'quick' || name === 'nc') && el.classList.contains('cx-nc-q') !== (name === 'quick')) return open(name);
      return close(name);
    }
    open(name, arg);
  }
  function closeAll() { ['launcher', 'nc', 'config', 'keys'].forEach(close); }
  R.on('escape', closeAll);
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.cx-bar, .rv-menu, .cx-config, #cx-toasts')) return;
    ['launcher', 'nc', 'keys'].forEach((n) => { if (!e.target.closest(POPS[n])) close(n); });
  });

  // ------------------------------------------------------------------ launcher (rofi / fuzzel)
  const MODES = [['apps', 'drun'], ['files', 'files'], ['commands', 'run'], ['windows', 'window']];
  const L = { mode: 'apps', sel: 0, items: [] };
  function fuzzy(q, s) {
    q = q.toLowerCase(); const t = s.toLowerCase(); let i = 0, score = 0, last = -2; const idx = [];
    for (let j = 0; j < t.length && i < q.length; j++) {
      if (t[j] === q[i]) { score += (j === last + 1 ? 4 : 1) + (j === 0 || /[\s\-_/.]/.test(t[j - 1]) ? 3 : 0); idx.push(j); last = j; i++; }
    }
    return i === q.length ? { score: score - t.length * 0.02 + (t.startsWith(q) ? 6 : 0), idx } : null;
  }
  const hl = (s, idx) => { if (!idx || !idx.length) return esc(s); const set = new Set(idx); return Array.from(s).map((c, i) => set.has(i) ? `<u>${esc(c)}</u>` : esc(c)).join(''); };
  function commands() {
    const t = (id, n) => ({ name: 'toggle ' + n, type: 'toggle', hint: R.tog(id).on ? 'on → off' : 'off → on', icon: R.tog(id).icon, run: () => { R.toggle(id); R.sim(R.tog(id).name + ' ' + (R.tog(id).on ? 'on' : 'off') + ' (shell toggle; no real service changed).'); } });
    return [
      { name: 'terminal', type: 'exec', hint: 'alt+enter', icon: 'terminal', run: () => R.wm.open('terminal', { forceNew: true }) },
      { name: 'rivenfetch', type: 'exec', hint: 'system summary in a terminal', icon: 'hex', run: () => R.wm.open('terminal', { forceNew: true, args: { run: 'rivenfetch' } }) },
      { name: 'btop', type: 'exec', hint: 'System Monitor', icon: 'monitor', run: () => R.wm.open('monitor') },
      { name: 'layout float/tile', type: 'hyprctl', hint: 'alt+f', icon: 'tile', run: toggleLayout },
      { name: 'overview', type: 'hyprctl', hint: 'alt+w', icon: 'overview', run: () => R.wm.overview(true) },
      ...[1, 2, 3, 4].map((n) => ({ name: 'workspace ' + n, type: 'hyprctl', hint: 'alt+' + n, icon: 'grid', run: () => R.wm.setWorkspace(n) })),
      { name: 'config', type: 'shell', hint: 'riven.conf preview · alt+c', icon: 'sliders', run: () => setTimeout(() => open('config'), 30) },
      { name: 'keybinds', type: 'shell', hint: 'alt+/', icon: 'keyboard', run: () => setTimeout(() => open('keys'), 30) },
      { name: 'notifications', type: 'shell', hint: 'alt+n', icon: 'bell', run: () => setTimeout(() => open('nc'), 30) },
      t('vpn', 'vpn'), t('tor', 'onion routing'), t('firewall', 'firewall'), t('dnd', 'do-not-disturb'), t('gamemode', 'game mode'),
      { name: 'wallpaper next', type: 'shell', hint: 'hyprpaper', icon: 'image', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
      { name: 'screenshot region', type: 'exec', hint: 'grim + slurp', icon: 'camera', run: () => { desk.classList.add('cx-flash'); setTimeout(() => desk.classList.remove('cx-flash'), 300); R.notify({ app: 'grim', icon: 'camera', title: 'Screenshot (simulated)', body: 'Would be saved to ~/Pictures/Screenshots.' }); } },
      { name: 'hyprctl reload', type: 'hyprctl', hint: 'reload config', icon: 'refresh', run: () => R.sim('hyprctl reload: config re-read (simulated).') },
      { name: 'lock', type: 'session', hint: 'hyprlock · alt+shift+l', icon: 'lock', run: () => R.lock() },
      { name: 'suspend', type: 'session', hint: 'systemctl suspend', icon: 'moon', run: () => R.sim('Suspend is disabled in the prototype.') },
      { name: 'reboot', type: 'session', hint: 'systemctl reboot', icon: 'refresh', run: () => R.sim('Reboot is disabled in the prototype.') },
      { name: 'poweroff', type: 'session', hint: 'systemctl poweroff', icon: 'power', run: () => R.sim('Shut down is disabled in the prototype.') },
    ];
  }
  function sourceItems(q) {
    const m = L.mode; let list = [];
    if (m === 'apps') {
      list = R.appList().map((a) => ({ name: a.name, type: a.group === 'riven' ? 'center' : a.group === 'everyday' ? 'app' : 'system', hint: a.desc || '', icon: a.icon, run: () => R.wm.open(a.id), kw: a.id + ' ' + (a.keywords || '') }));
      if (!q) return list.sort((a, b) => a.name.localeCompare(b.name));
      const out = []; list.forEach((it) => { const f = fuzzy(q, it.name); const k = !f && it.kw.toLowerCase().includes(q.toLowerCase()); if (f || k) out.push(Object.assign(it, { s: f ? f.score + 10 : 2, idx: f && f.idx })); });
      R.search(q).forEach((r) => { if (['setting', 'calc', 'command', 'web'].includes(r.type)) out.push({ name: r.title, type: r.type === 'setting' ? 'setting' : r.type, hint: r.sub || '', icon: r.icon, run: r.run, s: r.type === 'calc' ? 99 : r.type === 'web' ? -50 : 1 }); });
      return out.sort((a, b) => b.s - a.s);
    }
    if (m === 'files') {
      R.fs.walk((it) => list.push({ name: it.path.replace(R.fs.home, '~'), type: it.node.type === 'dir' ? 'dir' : R.fs.kind(it.name, it.node), hint: it.node.type === 'dir' ? (R.fs.list(it.path) || []).length + ' items' : R.bytes(R.fs.size(it.node)), icon: R.kindIcon(R.fs.kind(it.name, it.node)), run: () => R.openPath(it.path) }));
      if (!q) return list.slice(0, 60);
    }
    if (m === 'commands') list = commands();
    if (m === 'windows') {
      list = R.wm.wins.map((w) => ({ name: w.app.name, type: 'ws ' + w.ws + (w.min ? ' min' : ''), hint: w.title(), icon: w.app.icon, focused: w === R.wm.focused, run: () => { if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws); if (w.min) R.wm.minimize(w, false); R.wm.focus(w); } }));
      if (!list.length) return [];
    }
    if (q) {
      const out = []; list.forEach((it) => { const f = fuzzy(q, it.name); if (f) out.push(Object.assign(it, { s: f.score, idx: f.idx })); });
      out.sort((a, b) => b.s - a.s);
      if (m === 'commands') out.push({ name: q, type: 'sh', hint: 'run in a new terminal', icon: 'terminal', idx: [], run: () => R.wm.open('terminal', { forceNew: true, args: { run: q } }) });
      return out.slice(0, 80);
    }
    return list;
  }
  function drawLauncher(mode) {
    if (mode) L.mode = mode; else L.mode = 'apps';
    const el = $('.cx-launcher');
    el.innerHTML = `<div class="cx-l-head"><label class="cx-l-prompt"><span class="cx-l-mode"></span><b>▸</b><input spellcheck="false" autocomplete="off" aria-label="Search"></label><nav class="cx-l-tabs">${MODES.map(([m, n]) => `<button data-m="${m}" tabindex="-1">${n}</button>`).join('')}</nav></div>
      <div class="cx-l-list" role="listbox"></div>
      <div class="cx-l-foot"><span><kbd>↑↓</kbd> select</span><span><kbd>⏎</kbd> run</span><span><kbd>tab</kbd> mode</span><span><kbd>esc</kbd> close</span><em class="cx-l-count"></em></div>`;
    const inp = el.querySelector('input');
    inp.addEventListener('input', () => { L.sel = 0; drawList(); });
    inp.addEventListener('keydown', (e) => {
      if (e.altKey) return;
      if (e.key === 'ArrowDown' || (e.ctrlKey && e.key === 'n')) { e.preventDefault(); moveSel(1); }
      else if (e.key === 'ArrowUp' || (e.ctrlKey && e.key === 'p')) { e.preventDefault(); moveSel(-1); }
      else if (e.key === 'PageDown') { e.preventDefault(); moveSel(8); } else if (e.key === 'PageUp') { e.preventDefault(); moveSel(-8); }
      else if (e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); const i = MODES.findIndex((x) => x[0] === L.mode); setMode(MODES[(i + (e.shiftKey ? -1 : 1) + MODES.length) % MODES.length][0], true); }
      else if (e.key === 'Enter') { e.preventDefault(); runSel(); }
      else if (e.key === 'Escape') { close('launcher'); }
    });
    el.querySelector('.cx-l-tabs').onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m, true); };
    const list = el.querySelector('.cx-l-list');
    list.onclick = (e) => { const r = e.target.closest('[data-i]'); if (r) { L.sel = +r.dataset.i; runSel(); } };
    list.onmousemove = (e) => { const r = e.target.closest('[data-i]'); if (r && +r.dataset.i !== L.sel) { L.sel = +r.dataset.i; paintSel(false); } };
    setMode(L.mode, true);
  }
  function setMode(m, keepText) {
    L.mode = m; L.sel = 0; const el = $('.cx-launcher'); const inp = el.querySelector('input');
    if (!keepText) inp.value = '';
    el.querySelector('.cx-l-mode').textContent = { apps: 'drun', files: 'files', commands: 'run', windows: 'window' }[m];
    inp.placeholder = { apps: 'apps, settings, =2+2 …', files: 'fuzzy path in ~', commands: 'command, or anything to run in a shell', windows: 'jump to an open window' }[m];
    el.querySelectorAll('[data-m]').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
    drawList(); setTimeout(() => inp.focus(), 20);
  }
  function drawList() {
    const el = $('.cx-launcher'); const q = el.querySelector('input').value.trim();
    L.items = sourceItems(q);
    const list = el.querySelector('.cx-l-list');
    list.innerHTML = L.items.length ? L.items.map((it, i) => `<div class="cx-l-row ${it.focused ? 'cur' : ''}" data-i="${i}" role="option"><span class="cx-l-ico">${icon(it.icon || 'file', 13)}</span><span class="cx-l-name">${hl(it.name, it.idx)}</span><span class="cx-l-type">${esc(it.type)}</span><span class="cx-l-hint">${esc(it.hint)}</span></div>`).join('')
      : `<div class="cx-l-empty">${L.mode === 'windows' ? 'no open windows · alt+enter for a terminal' : 'no matches'}</div>`;
    el.querySelector('.cx-l-count').textContent = L.items.length + ' ' + (L.mode === 'windows' ? 'windows' : 'results');
    paintSel(true);
  }
  function moveSel(d) { if (!L.items.length) return; L.sel = R.clamp(L.sel + d, 0, L.items.length - 1); paintSel(true); }
  function paintSel(scroll) {
    const rows = $('.cx-launcher').querySelectorAll('.cx-l-row');
    rows.forEach((r, i) => { r.classList.toggle('sel', i === L.sel); r.setAttribute('aria-selected', i === L.sel); });
    if (scroll && rows[L.sel]) rows[L.sel].scrollIntoView({ block: 'nearest' });
  }
  function runSel() { const it = L.items[L.sel]; if (!it) return; close('launcher'); it.run(); }

  // ------------------------------------------------------------------ notification centre + quick settings (swaync style)
  function drawNC(quick) {
    const N = $('.cx-nc'); if (quick != null) N.classList.toggle('cx-nc-q', !!quick);
    const ns = R.state.notifications; const groups = [];
    ns.forEach((n) => { let g = groups.find((x) => x.app === n.app); if (!g) groups.push(g = { app: n.app, icon: n.icon, items: [] }); g.items.push(n); });
    const tg = R.toggles;
    N.innerHTML = `<div class="cx-nc-head"><div><b>notifications</b><span>${ns.length} · ${R.date(new Date(), { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>
        <label class="cx-nc-dnd">dnd ${R.ui.switch(R.state.dnd, 'data-dnd aria-label="Do not disturb"')}</label>${ns.length ? '<button class="cx-btn" data-clear>clear</button>' : ''}</div>
      <div class="cx-nc-list">${groups.length ? groups.map((g) => `<section class="cx-nc-group"><header>${icon(g.icon, 12)}<b>${esc(g.app)}</b><em>${g.items.length}</em><button data-gclear="${esc(g.app)}" aria-label="Clear group">clear</button></header>
          ${g.items.map((n) => `<article class="cx-n ${n.urgency === 'critical' ? 'crit' : ''}"><div><b>${esc(n.title)}</b><time>${R.ago(n.t)}</time></div>${n.body ? `<p>${esc(n.body)}</p>` : ''}${n.actions && n.actions.length ? `<div class="cx-n-acts">${n.actions.map((a, i) => `<button data-na="${n.id}:${i}">[ ${esc(a.label)} ]</button>`).join('')}</div>` : ''}<button class="cx-n-x" data-x="${n.id}" aria-label="Dismiss">×</button></article>`).join('')}</section>`).join('')
        : `<div class="cx-nc-empty"><pre>  ∅  no notifications</pre><span>${R.state.dnd ? 'do-not-disturb is on' : 'all caught up'}</span></div>`}</div>
      <section class="cx-qs" id="cx-qs"><header><b>quick settings</b><span><kbd>alt</kbd><i>+</i><kbd>a</kbd></span></header>
        <div class="cx-qs-grid">${tg.map((t) => `<button class="cx-qt ${t.on ? 'on' : ''}" data-tog="${t.id}" aria-pressed="${t.on}">${icon(t.icon, 13)}<span><b>${esc(t.name.toLowerCase())}</b><small>${esc(t.sub)}</small></span><em>${t.on ? 'on' : 'off'}</em></button>`).join('')}</div>
        <div class="cx-qs-sl">${[['volume', 'vol', 'volume', 0], ['brightness', 'bri', 'sun', 10]].map(([k, n, ic, min]) => `<label>${icon(ic, 13)}<span>${n}</span><input type="range" class="rv-range" min="${min}" max="100" value="${R.state[k]}" data-lvl="${k}" aria-label="${k}"><b>${R.state[k]}%</b></label>`).join('')}</div>
        <div class="cx-qs-foot"><button data-qa="settings">${icon('settings', 13)} settings</button><button data-qa="config">${icon('sliders', 13)} config</button><button data-qa="lock">${icon('lock', 13)} lock</button><button data-qa="power">${icon('power', 13)} power</button></div>
      </section>`;
    N.onclick = (e) => {
      if (e.target.closest('[data-clear]')) return R.clearNotifications();
      const gc = e.target.closest('[data-gclear]'); if (gc) { R.state.notifications.filter((n) => n.app === gc.dataset.gclear).forEach((n) => R.dismiss(n.id)); return; }
      const x = e.target.closest('[data-x]'); if (x) return R.dismiss(x.dataset.x);
      const na = e.target.closest('[data-na]'); if (na) { const [id, i] = na.dataset.na.split(':'); const n = R.state.notifications.find((z) => z.id === id); if (n) { n.actions[+i].run(); R.dismiss(id); } return; }
      const t = e.target.closest('[data-tog]'); if (t) return R.toggle(t.dataset.tog);
      const q = e.target.closest('[data-qa]'); if (q) { const k = q.dataset.qa; if (k === 'settings') { close('nc'); R.wm.open('settings'); } else if (k === 'config') open('config'); else if (k === 'lock') R.lock(); else R.sim('Power menu is disabled in the prototype.'); }
    };
    N.oninput = (e) => { const l = e.target.closest('[data-lvl]'); if (l) { R.setLevel(l.dataset.lvl, +l.value); l.nextElementSibling.textContent = l.value + '%'; } };
    if (N.classList.contains('cx-nc-q')) setTimeout(() => { const f = N.querySelector('.cx-qt'); if (f && document.activeElement && !N.contains(document.activeElement)) f.focus({ preventScroll: true }); }, 60);
  }

  // ------------------------------------------------------------------ mako-style toasts
  const toastHost = $('#cx-toasts');
  R.on('toast', (n) => {
    const el = R.el(`<div class="cx-toast ${n.sim ? 'sim' : ''} ${n.urgency === 'critical' ? 'crit' : ''}" role="status">
      <div class="cx-t-top">${icon(n.icon, 12)}<span>${esc(n.app)}</span>${n.sim ? R.ui.sim : ''}<time>${clock()}</time></div>
      <b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}
      ${n.actions && n.actions.length ? `<div class="cx-n-acts">${n.actions.map((a, i) => `<button data-i="${i}">[ ${esc(a.label)} ]</button>`).join('')}</div>` : ''}<i class="cx-t-life"></i></div>`);
    const life = n.sim ? 4000 : 6500; el.style.setProperty('--life', life + 'ms');
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 200); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { n.actions[+b.dataset.i].run(); if (!n.sim) R.dismiss(n.id); } kill(); });
    toastHost.prepend(el); while (toastHost.children.length > 4) toastHost.lastChild.remove();
    setTimeout(kill, life);
  });

  // ------------------------------------------------------------------ config panel (hyprland.conf-style, live)
  let lastConf = '';
  function confText() {
    const p = R.state.prefs; const g = +p.gaps; const hex = R.state.accent.replace('#', '').toUpperCase(); const a2 = getComputedStyle(document.documentElement).getPropertyValue('--cx-a2').trim().replace('#', '').toUpperCase();
    const wall = R.wallpaperList().find((w) => w.id === R.state.wallpaper) || {};
    return [
      '# ~/.config/hypr/riven.conf',
      '# PREVIEW · generated live from this panel · not written to disk',
      '',
      'general {',
      `    gaps_in = ${Math.round(g / 2)}`,
      `    gaps_out = ${g}`,
      `    border_size = ${p.border}`,
      `    col.active_border = rgb(${hex}) rgb(${a2 || 'A879FF'}) 45deg`,
      '    col.inactive_border = rgba(E8E5F014)',
      `    layout = ${R.wm.mode === 'tile' ? 'master' : 'master  # floating by rule below'}`,
      '}',
      '',
      'decoration {',
      `    rounding = ${p.rounding}`,
      '    blur {',
      `        enabled = ${p.blur ? 'true' : 'false'}`,
      '        size = 6',
      '        passes = 2',
      '    }',
      '}',
      '',
      'animations {',
      `    enabled = ${p.anim ? 'true' : 'false'}`,
      '    bezier = riven, 0.16, 1, 0.3, 1',
      '    animation = windows, 1, 4, riven, popin 88%',
      '    animation = workspaces, 1, 4, riven, slide',
      '}',
      '',
      R.wm.mode === 'float' ? 'windowrulev2 = float, class:.*' : '# windowrulev2 = float, class:.*',
      '',
      '# riven-shell bar (waybar-compatible modules)',
      `riven:bar:position = ${p.barPos}`,
      'riven:bar:modules-right = cpu memory network pulseaudio privacy battery clock',
      '',
      `# wallpaper: ${wall.name || R.state.wallpaper}`,
      `exec-once = hyprpaper  # riven-${R.state.wallpaper}`,
    ].join('\n');
  }
  function confHtml(txt) {
    const prev = lastConf.split('\n'); lastConf = txt;
    return txt.split('\n').map((ln, i) => {
      let h = esc(ln);
      if (/^\s*#/.test(ln)) h = `<span class="c-c">${h}</span>`;
      else h = h.replace(/^(\s*)([\w.:-]+)(\s*=\s*)(.*)$/, (m, s, k, eq, v) => `${s}<span class="c-k">${k}</span><span class="c-p">${eq}</span><span class="c-v">${v.replace(/(#.*)$/, '<span class="c-c">$1</span>')}</span>`).replace(/([{}])/g, '<span class="c-p">$1</span>');
      const changed = prev.length > 1 && prev[i] !== ln;
      return `<div class="${changed ? 'chg' : ''}"><i>${i + 1}</i>${h || ' '}</div>`;
    }).join('');
  }
  function drawConfig() {
    const C = $('.cx-config'); const p = R.state.prefs;
    const row = (k, ctl, note) => `<div class="cx-c-row"><span class="cx-c-k">${k}</span><div class="cx-c-ctl">${ctl}</div>${note ? `<small>${note}</small>` : ''}</div>`;
    const slider = (id, min, max, step) => `<input type="range" class="rv-range" min="${min}" max="${max}" step="${step}" value="${p[id]}" data-cfg="${id}" aria-label="${id}"><b data-v="${id}">${p[id]}</b>`;
    C.innerHTML = `<header class="cx-c-head"><span>${icon('sliders', 13)} <b>riven.conf</b> <em>~/.config/hypr</em></span><span class="cx-c-live">● live</span><button class="cx-c-x" data-close aria-label="Close">[×]</button></header>
      <div class="cx-c-body">
        <div class="cx-c-form">
          <h4>general</h4>
          ${row('gaps_out', slider('gaps', 0, 30, 1))}
          ${row('border_size', R.ui.seg([['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']], p.border, 'data-seg="border"'))}
          ${row('layout', R.ui.seg([['tile', 'tile'], ['float', 'float']], R.wm.mode, 'data-seg="layout"'))}
          <h4>decoration</h4>
          ${row('rounding', slider('rounding', 0, 16, 1))}
          ${row('blur', R.ui.switch(p.blur, 'data-sw="blur"'))}
          ${row('animations', R.ui.switch(p.anim, 'data-sw="anim"'))}
          <h4>riven:bar</h4>
          ${row('position', R.ui.seg([['top', 'top'], ['bottom', 'bottom']], p.barPos, 'data-seg="barPos"'))}
          <h4>col.active_border</h4>
          <div class="cx-c-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${a.name}" aria-label="${a.name}"></button>`).join('')}</div>
          <h4>wallpaper</h4>
          <div class="cx-c-walls">${R.wallpaperList().map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.name)}" aria-label="${esc(w.name)}" style="background:${w.css || `url('${w.url}') center/cover`}"><span>${esc(w.id)}</span></button>`).join('')}</div>
        </div>
        <div class="cx-c-preview"><div class="cx-c-plabel">preview · generated config text <span>not applied to any real system</span></div><pre class="cx-c-code"></pre></div>
      </div>`;
    lastConf = '';
    C.querySelector('.cx-c-code').innerHTML = confHtml(confText());
    C.onclick = (e) => {
      if (e.target.closest('[data-close]')) return close('config');
      const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); C.querySelectorAll('[data-acc]').forEach((b) => b.classList.toggle('on', b === a)); refreshCode(); }
      const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); C.querySelectorAll('[data-wall]').forEach((b) => b.classList.toggle('on', b === w)); refreshCode(); }
    };
    C.oninput = (e) => { const s = e.target.closest('[data-cfg]'); if (!s) return; const k = s.dataset.cfg; R.setPref(k, +s.value); C.querySelector(`[data-v="${k}"]`).textContent = s.value; applyLook(); relayout(); refreshCode(); };
  }
  // rv-change listeners are bound once (the panels re-render their innerHTML, not the host)
  $('.cx-config').addEventListener('rv-change', (e) => {
    const sg = e.target.closest('[data-seg]'), sw = e.target.closest('[data-sw]');
    if (sg) { const k = sg.dataset.seg, v = e.detail.value; if (k === 'layout') setLayout(v); else R.setPref(k, k === 'border' ? +v : v); }
    if (sw) R.setPref(sw.dataset.sw, e.detail.value);
    applyLook(); relayout(); refreshCode();
  });
  $('.cx-nc').addEventListener('rv-change', (e) => { if (e.target.closest('[data-dnd]')) R.toggle('dnd'); });
  function refreshCode() { const c = $('.cx-config .cx-c-code'); if (c) c.innerHTML = confHtml(confText()); }

  // ------------------------------------------------------------------ keybind cheat sheet
  function drawKeys() {
    $('.cx-keys').innerHTML = `<header><span>${RivenBrand.mark('prompt', { size: 14 })} <b>keybinds</b> <em>mod = alt (the host keeps the super key)</em></span><button data-close aria-label="Close">[×]</button></header>
      <div class="cx-k-cols">${KEYS.map(([g, list]) => `<section><h4>${g.toLowerCase()}</h4>${list.map(([k, d]) => `<div class="cx-k-row"><span>${kb(k)}</span><em>${esc(d.toLowerCase())}</em></div>`).join('')}</section>`).join('')}</div>
      <footer>drag a title bar onto another tile to swap · right-click the desktop for more · <kbd>esc</kbd> closes</footer>`;
    $('.cx-keys').onclick = (e) => { if (e.target.closest('[data-close]')) close('keys'); };
  }

  // ------------------------------------------------------------------ layout + window keys
  function setLayout(m) { if (m === 'tile') R.wm.wins.forEach((w) => { w.max = false; w.el.classList.remove('rv-max'); }); R.wm.setMode(m); R.setPref('layout', m); drawWs(); if (!$('.cx-config').hidden) refreshCode(); }
  function toggleLayout() { const m = R.wm.mode === 'tile' ? 'float' : 'tile'; setLayout(m); R.notify({ app: 'hyprland', icon: 'tile', title: 'layout: ' + (m === 'tile' ? 'tiling' : 'floating'), body: m === 'tile' ? 'Master + stack. Drag a title bar onto another window to swap.' : 'Drag to move, edges to resize, alt+m maximises.' }); }
  function swapDir(d) {
    const f = R.wm.focused; if (!f) return;
    if (R.wm.mode !== 'tile') { R.wm.snapTo(f, d < 0 ? 'left' : 'right'); return; }
    const vis = R.wm.visible().slice().sort((a, b) => (a.order || 0) - (b.order || 0));
    const i = vis.indexOf(f), j = i + d; if (j < 0 || j >= vis.length) return;
    R.wm.swap(f, vis[j]);
  }
  function keys(e) {
    if (desk.hidden || !login.hidden) return;
    if (!e.altKey) return;
    const c = e.code, sh = e.shiftKey; const f = R.wm.focused;
    const eat = () => { e.preventDefault(); e.stopPropagation(); return false; };
    if (c === 'Enter' || c === 'NumpadEnter') { closeAll(); R.wm.open('terminal', { forceNew: true }); return eat(); }
    if (c === 'KeyD' || c === 'Space') { toggle('launcher'); return eat(); }
    if (c === 'KeyQ') { if (f) R.wm.close(f); return eat(); }
    if (c === 'KeyF') { toggleLayout(); return eat(); }
    if (c === 'KeyM') { if (f) R.wm.toggleMax(f); return eat(); }
    if (c === 'KeyW') { closeAll(); R.wm.overview(); return eat(); }
    if (c === 'KeyN') { toggle('nc'); return eat(); }
    if (c === 'KeyA') { toggle('quick'); return eat(); }
    if (c === 'KeyC') { toggle('config'); return eat(); }
    if (c === 'Slash' || e.key === '/' || e.key === '?') { toggle('keys'); return eat(); }
    if (c === 'KeyL' && sh) { R.lock(); return eat(); }
    if (c === 'KeyH' || c === 'KeyL') { R.wm.cycle(c === 'KeyH' ? -1 : 1); return eat(); }
    if (c === 'ArrowLeft' || c === 'ArrowRight') { const d = c === 'ArrowLeft' ? -1 : 1; if (sh) swapDir(d); else R.wm.cycle(d); return eat(); }
    if (c === 'BracketLeft' || c === 'BracketRight') { R.wm.ratio = R.clamp((R.wm.ratio || 0.56) + (c === 'BracketLeft' ? -0.04 : 0.04), 0.3, 0.75); R.wm.relayout(); return eat(); }
    const m = /^Digit([1-4])$/.exec(c);
    if (m) { const n = +m[1]; if (sh) { if (f && f.ws !== n) { R.wm.moveToWorkspace(f, n); const top = R.wm.visible().sort((a, b) => b.z - a.z)[0]; R.wm.focused = null; if (top) R.wm.focus(top); else R.emit('wins'); R.notify({ app: 'hyprland', icon: 'grid', title: f.app.name + ' → workspace ' + n, body: 'alt+' + n + ' to follow it.' }); } } else R.wm.setWorkspace(n); return eat(); }
  }

  // ------------------------------------------------------------------ desktop right-click
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.rv-win, .cx-bar, .cx-pop')) return; e.preventDefault();
    R.ui.menu(e.clientX, e.clientY, [
      { label: 'Terminal', icon: 'terminal', hint: 'Alt+Enter', run: () => R.wm.open('terminal', { forceNew: true }) },
      { label: 'Launcher', icon: 'search', hint: 'Alt+D', run: () => open('launcher') },
      { label: 'Files', icon: 'files', run: () => R.wm.open('files') }, '-',
      { label: R.wm.mode === 'tile' ? 'Switch to floating' : 'Switch to tiling', icon: 'tile', hint: 'Alt+F', run: toggleLayout },
      { label: 'Overview', icon: 'overview', hint: 'Alt+W', run: () => R.wm.overview(true) },
      { label: 'Edit config…', icon: 'sliders', hint: 'Alt+C', run: () => open('config') },
      { label: 'Next wallpaper', icon: 'image', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
      { label: 'Keybinds', icon: 'keyboard', hint: 'Alt+/', run: () => open('keys') }, '-',
      { label: 'Lock', icon: 'lock', hint: 'Alt+Shift+L', run: () => R.lock() },
    ]);
  });

  // ------------------------------------------------------------------ start
  if (Q.has('skip')) { boot.remove(); startDesktop(); }
  else if (Q.has('login')) { boot.remove(); showLogin(); }
  else runBoot(showLogin);
})();
