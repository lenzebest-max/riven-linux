/* Concept B: RIVEN Lumen. The premium, approachable daily driver: a floating Lumen Pill
   (clock + status) that blooms into the Lumen Center (notifications, calendar, media and
   controls), a glass dock with magnifying tinted tiles, a full-screen Home with a serif
   greeting and glance cards, soft glass windows and the Facet mark. Plasma-based session. */
(function () {
  'use strict';
  const R = Riven, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);

  // soft per-app tints for the icon tiles (low saturation; the violet family dominates)
  const HUE = { files: 214, browser: 236, terminal: 258, apphub: 276, gaming: 318, ai: 266, settings: 248, privacy: 168, security: 152, monitor: 196, updates: 226, command: 262, netscope: 190, migration: 32, vms: 206, drivers: 40, doctor: 350, backup: 222, transfer: 182, editor: 44, viewer: 330 };
  const hue = (id) => (HUE[id] != null ? HUE[id] : 262);
  const tile = (id, size) => { const a = R.apps[id]; return `<span class="lu-tile" style="--h:${hue(id)}">${icon(a ? a.icon : 'hex', size || 24)}</span>`; };
  const DOCK = { s: 44, m: 52, l: 60 };
  const svgI = (d, s) => `<svg class="rv-ico" width="${s || 16}" height="${s || 16}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${d}</svg>`;
  const I_ARROW = '<svg class="rv-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const I_EXPAND = '<svg class="rv-ico" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
  const I_PLAY = svgI('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>', 18);
  const I_PAUSE = svgI('<rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/>', 18);
  const I_PREV = svgI('<rect x="5" y="6" width="2.4" height="12" rx="1"/><path d="M18 6.6v10.8a.9.9 0 0 1-1.4.74L9.2 12.7a.9.9 0 0 1 0-1.4l7.4-5.44A.9.9 0 0 1 18 6.6z"/>', 15);
  const I_NEXT = svgI('<rect x="16.6" y="6" width="2.4" height="12" rx="1"/><path d="M6 6.6v10.8a.9.9 0 0 0 1.4.74l7.4-5.44a.9.9 0 0 0 0-1.4L7.4 5.86A.9.9 0 0 0 6 6.6z"/>', 15);

  let pins = ['files', 'browser', 'terminal', 'apphub', 'gaming', 'ai', 'settings'];
  let recent = ['privacy', 'monitor'];

  R.init({
    id: 'lumen', name: 'RIVEN Lumen', mark: 'facet', appNav: 'sidebar', terminalPrompt: 'riven',
    sessionName: 'KDE Plasma 6 + RIVEN Shell (Lumen)',
    defaultAccent: '#713BDE', defaultWallpaper: 'veil',
    extraWallpapers: [{ id: 'glow', name: 'Lumen Glow', note: 'A soft pool of lavender light rising behind the dock. The calmest Lumen wallpaper.', css: 'radial-gradient(ellipse 70% 55% at 50% 110%, rgba(168,121,255,.5), rgba(113,59,222,.16) 48%, transparent 72%), radial-gradient(ellipse 45% 40% at 88% -4%, rgba(113,59,222,.28), transparent 70%), linear-gradient(#0b0b13, #09090F)' }],
    layer: $('#lu-layer'), toastHost: $('#lu-toasts'),
    workArea: workArea,
    wm: { controls: 'left', controlStyle: 'dots', gaps: 14, titleCenter: true },
    desktopOptions: [
      { id: 'pill', label: 'Lumen Pill', type: 'switch', value: true, icon: 'clock', desc: 'The floating clock at the top. Off moves the clock into the dock.' },
      { id: 'widgets', label: 'Glance widgets', type: 'switch', value: true, icon: 'grid', desc: 'Large clock and the Today card on the desktop.' },
      { id: 'dockSize', label: 'Dock size', type: 'seg', options: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], value: 'm', icon: 'layers' },
      { id: 'dockAutohide', label: 'Hide the dock when windows need the space', type: 'switch', value: false, icon: 'sidebar', desc: 'Move the pointer to the bottom edge to bring it back.' },
      { id: 'magnify', label: 'Magnify dock icons', type: 'switch', value: true, icon: 'search' },
      { id: 'tileStyle', label: 'Icon tiles', type: 'seg', options: [['tinted', 'Tinted'], ['mono', 'Monochrome']], value: 'tinted', icon: 'palette' },
      { id: 'glass', label: 'Glass', type: 'seg', options: [['clear', 'Clear'], ['soft', 'Soft'], ['frosted', 'Frosted']], value: 'soft', icon: 'eye', desc: 'How much of the wallpaper shows through windows and panels.' },
    ],
    shortcuts: [['Alt + Space', 'Home (apps and search)'], ['Alt + N', 'Notifications'], ['Alt + A', 'Quick settings'], ['Alt + C', 'Lumen Center (everything)'], ['Alt + W', 'Overview of all windows'], ['Alt + T', 'Terminal'], ['Alt + P', 'Personalize'], ['Alt + L', 'Lock'], ['Alt + 1…4', 'Switch workspace'], ['Alt + ←/→', 'Snap window left/right'], ['Alt + ↑', 'Maximise'], ['Alt + ↓', 'Restore or minimise']],
    onKey: keys,
  });

  const boot = $('#lu-boot'), login = $('#lu-login'), desk = $('#lu-desktop');
  const pillWrap = $('.lu-pill-wrap'), pill = $('.lu-pill'), C = $('.lu-center'), dock = $('.lu-dock'), home = $('.lu-home'), sheet = $('.lu-sheet'), scrim = $('.lu-scrim');

  function workArea() {
    const r = $('#lu-layer').getBoundingClientRect();
    const top = R.pref('pill') ? 64 : 14;
    const tileS = DOCK[R.pref('dockSize')] || 52;
    const bottom = R.pref('dockAutohide') ? 14 : tileS + 18 + 14 + 12;
    return { x: 14, y: top, w: r.width - 28, h: r.height - top - bottom };
  }
  // Engine note: --wallpaper holds a page-relative url(), but a var() used inside a concept
  // stylesheet resolves it against that stylesheet's folder (concepts/b-lumen/), so the image
  // 404s. Paint the wallpaper with inline styles instead (resolved against the page).
  function paintWall() {
    const w = R.wallpaperList().find((x) => x.id === R.state.wallpaper) || R.wallpaperList()[0];
    const bg = w.css || `url("${w.url}")`;
    document.querySelectorAll('.lu-wall, .lu-login-bg').forEach((el) => { el.style.backgroundImage = bg; });
  }
  R.on('wallpaper', paintWall);
  const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
  const bigTime = () => { const t = R.time(); const m = t.match(/^(.*?)\s*([AaPp]\.?[Mm]\.?)$/); return m ? esc(m[1]) + '<small class="lu-ampm">' + esc(m[2]) + '</small>' : esc(t); };
  const shortDate = () => new Date().toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });

  // ------------------------------------------------------------------ boot + login
  function facetMaskUrl() {
    const raw = RivenBrand.marks.facet.svg.split('__ID__').join('lm').replace(/currentColor/g, '#fff');
    return `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">' + raw + '</svg>')}")`;
  }
  function runBoot(next) {
    boot.innerHTML = `<div class="lu-boot-glow"></div><div class="lu-boot-gem"></div><div class="lu-boot-word">${RivenBrand.wordmarkSvg(15)}</div><div class="lu-boot-line"><i></i></div><button class="lu-boot-skip">Skip</button>`;
    const gem = boot.querySelector('.lu-boot-gem'); const m = facetMaskUrl();
    gem.style.webkitMaskImage = m; gem.style.maskImage = m;
    boot.classList.add('on');
    let done = false; const fin = () => { if (done) return; done = true; boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 520); };
    boot.onclick = fin; boot.querySelector('.lu-boot-skip').onclick = fin;
    setTimeout(fin, R.pref('motion') === 'reduced' ? 300 : 3200);
  }
  function showLogin() {
    login.hidden = false;
    let session = 'Plasma';
    login.innerHTML = `<div class="lu-login-bg"></div>
      <div class="lu-login-brand">${RivenBrand.mark('facet', { size: 22 })}${RivenBrand.wordmarkSvg(10)}</div>
      <div class="lu-login-tag">Concept B · Prototype</div>
      <div class="lu-login-clock"><b data-lc></b><span data-ld></span></div>
      <form class="lu-login-card" autocomplete="off">
        <div class="lu-login-av"><span>${esc(R.state.user.full[0])}</span></div>
        <h2>${esc(R.state.user.full)}</h2>
        <label class="lu-pass">${icon('lock', 15)}<input type="password" placeholder="Password" aria-label="Password"><button type="submit" aria-label="Sign in">${I_ARROW}</button></label>
        <div class="lu-session" role="radiogroup" aria-label="Session"><button type="button" role="radio" aria-checked="true" data-s="Plasma">Plasma</button><button type="button" role="radio" aria-checked="false" data-s="Hyprland">Hyprland</button></div>
        <p class="lu-login-hint">Prototype: any password works, or just press Enter.</p>
      </form>
      <div class="lu-login-foot">
        <button data-sim="Keyboard layout switching (EN / DE / FR) would appear here." aria-label="Keyboard layout">${icon('keyboard', 16)}<span>EN</span></button>
        <button data-sim="Accessibility: screen reader, on-screen keyboard, larger text and high contrast." aria-label="Accessibility">${icon('accessibility', 17)}</button>
        <button data-sim="Restart and shut down are disabled in the prototype." aria-label="Power">${icon('power', 17)}</button>
      </div>`;
    paintWall();
    const tick = () => { login.querySelector('[data-lc]').innerHTML = bigTime(); login.querySelector('[data-ld]').textContent = R.date(); };
    tick(); const t = setInterval(tick, 5000);
    const inp = login.querySelector('input'); setTimeout(() => inp.focus(), 120);
    login.onclick = (e) => {
      const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim);
      const ss = e.target.closest('[data-s]'); if (ss) { session = ss.dataset.s; login.querySelectorAll('[data-s]').forEach((b) => b.setAttribute('aria-checked', b === ss)); }
    };
    login.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault(); clearInterval(t);
      if (session === 'Hyprland') R.sim('The Hyprland session is explored in another concept. Signing in to Plasma (Lumen).');
      login.classList.add('out'); setTimeout(() => { login.hidden = true; login.classList.remove('out'); login.innerHTML = ''; startDesktop(); }, 520);
    });
  }
  R.lock = () => { closeAll(); desk.classList.add('lu-locked'); showLogin(); };

  // ------------------------------------------------------------------ desktop
  let started = false;
  function startDesktop() {
    desk.hidden = false; desk.classList.remove('lu-locked'); desk.classList.add('lu-enter'); setTimeout(() => desk.classList.remove('lu-enter'), 1000);
    if (started) return; started = true;
    paintWall(); buildDock(); buildWidgets(); drawPill(); buildOverviewBg(); applyLayout();
    R.on('wins', () => { drawDock(); autoHide(); });
    R.on('notifications', () => { drawPill(); if (cview) fillFeed(); });
    R.on('toggles', () => { drawPill(); if (cview) fillToggles(); });
    R.on('level', () => { drawPill(); });
    R.on('workspace', () => { drawDockWs(); if (cview) fillWs(); });
    R.on('clock', () => { drawPill(); drawWidgets(); if (cview) fillTime(); });
    R.on('pref', (k) => { if (['pill', 'widgets', 'dockSize', 'dockAutohide', 'magnify', 'tileStyle', 'glass'].includes(k)) applyLayout(); });
    R.on('wmmode', () => { if (!sheet.hidden) drawSheet(); });
    R.on('open', (w) => { if (!pins.includes(w.appId)) { recent = [w.appId].concat(recent.filter((x) => x !== w.appId)).slice(0, 4); } });
    R.on('overview', (on) => { desk.classList.toggle('lu-ov-on', on); fillOverviewBg(); });
    if (Q.get('open')) Q.get('open').split(',').forEach((a, i) => setTimeout(() => R.wm.open(a.trim()), 140 * i));
    else setTimeout(() => R.notify({ app: 'RIVEN', icon: 'hex', title: 'Welcome to RIVEN Lumen', body: 'Press Alt + Space for Home, click the clock for notifications and controls, or right-click the desktop to personalize.', actions: [{ label: 'Personalize', run: () => openSheet() }] }), 1100);
    const ui = Q.get('ui');
    if (ui) setTimeout(() => { if (ui === 'launcher') openHome(); else if (ui === 'quick') openCenter('quick'); else if (ui === 'notifications') openCenter('notifications'); else if (ui === 'center' || ui === 'all') openCenter('all'); else if (ui === 'customize') openSheet(); }, 650);
  }
  function applyLayout() {
    const d = desk.classList;
    d.toggle('lu-no-pill', !R.pref('pill')); d.toggle('lu-no-widgets', !R.pref('widgets'));
    d.toggle('lu-tiles-mono', R.pref('tileStyle') === 'mono');
    ['s', 'm', 'l'].forEach((s) => d.toggle('lu-dock-' + s, R.pref('dockSize') === s));
    desk.style.setProperty('--lu-tile', (DOCK[R.pref('dockSize')] || 52) + 'px');
    if (!R.pref('pill')) closeCenter();
    autoHide(); drawDock();
    R.wm.wins.forEach((w) => { if (w.max) R.wm.toggleMax(w, true); }); if (R.wm.mode === 'tile') R.wm.relayout();
  }

  // ------------------------------------------------------------------ the Lumen Pill
  function statusGlyphs() {
    const g = [];
    if (R.tog('tor').on) g.push(icon('onion', 14, 'lu-acc'));
    if (R.tog('vpn').on) g.push(icon('lock', 14, 'lu-acc'));
    if (R.tog('gamemode').on) g.push(icon('gaming', 14, 'lu-acc'));
    if (R.state.dnd) g.push(icon('moon', 14, 'lu-acc'));
    g.push(icon(R.tog('wifi').on ? 'wifi' : 'close', 14));
    g.push(icon(R.state.volume ? 'volume' : 'mute', 14));
    g.push(`<span class="lu-batt"><i style="width:${R.sys.battery}%"></i></span>`);
    return g.join('');
  }
  function drawPill() {
    const n = R.state.notifications.length;
    pill.innerHTML = `<span class="lu-pill-time">${R.time()}</span><span class="lu-pill-date">${shortDate()}</span><i class="lu-pill-sep"></i><span class="lu-pill-glyphs">${statusGlyphs()}</span>${n ? `<span class="lu-pill-count" title="${n} notifications">${n > 9 ? '9+' : n}</span>` : ''}`;
    const ds = $('.lu-dk-status'); if (ds) ds.innerHTML = `<b>${R.time()}</b><span class="lu-pill-glyphs">${statusGlyphs()}</span>${n ? `<em>${n > 9 ? '9+' : n}</em>` : ''}`;
  }
  pill.addEventListener('click', () => openCenter('all'));

  // ------------------------------------------------------------------ Lumen Center (pill expanded)
  let cview = null, playing = false, simSaid = false, trackPos = 38;
  const EVENTS = [['09:30', 'Stand-up with the RIVEN team', 'Video call'], ['13:00', 'Lunch with Mara', 'Café Lindwurm'], ['19:30', 'Design review: Lumen', 'Shared screen'], ['21:30', 'Play night', 'Gaming Center']];
  const nextEvent = () => { const d = new Date(), now = d.getHours() * 60 + d.getMinutes(); return EVENTS.find((e) => { const [h, m] = e[0].split(':'); return +h * 60 + +m > now; }) || null; };
  function openCenter(view) {
    if (!R.pref('pill') && view === 'all') view = 'all';
    if (cview === view) return closeCenter();
    closeHome(); closeSheet();
    const was = cview; cview = view;
    drawCenter();
    C.hidden = false;
    if (was) { C.classList.remove('swap'); void C.offsetWidth; C.classList.add('swap'); }
    requestAnimationFrame(() => { C.classList.add('on'); pillWrap.classList.add('open'); });
  }
  function closeCenter() {
    if (!cview) return; cview = null; C.classList.remove('on'); pillWrap.classList.remove('open');
    setTimeout(() => { if (!cview) C.hidden = true; }, 300);
  }
  function drawCenter() {
    C.dataset.view = cview;
    const narrow = cview !== 'all';
    C.innerHTML = `<header class="lu-c-head">
        <div class="lu-c-time"><b data-ct></b><span data-cd></span></div>
        <div class="lu-c-ws" data-cws></div>
        <div class="lu-c-acts">${narrow ? `<button class="lu-round" data-act="all" title="Show everything (Alt + C)">${I_EXPAND}</button>` : ''}<button class="lu-round" data-act="custom" title="Personalize (Alt + P)">${icon('palette', 16)}</button><button class="lu-round" data-act="settings" title="Settings">${icon('settings', 16)}</button><button class="lu-round" data-act="lock" title="Lock (Alt + L)">${icon('lock', 16)}</button><button class="lu-round" data-act="power" title="Power">${icon('power', 16)}</button></div>
      </header>
      <div class="lu-c-cols">
        <section class="lu-c-ctl">
          <div class="lu-toggles" data-ctog></div>
          <div class="lu-sliders">
            <label class="lu-slider" style="--v:${R.state.volume}%">${icon('volume', 17)}<input type="range" min="0" max="100" value="${R.state.volume}" data-lvl="volume" aria-label="Volume"><em>${R.state.volume}</em></label>
            <label class="lu-slider" style="--v:${R.state.brightness}%">${icon('sun', 17)}<input type="range" min="10" max="100" value="${R.state.brightness}" data-lvl="brightness" aria-label="Brightness"><em>${R.state.brightness}</em></label>
          </div>
          <div class="lu-media" data-cmedia></div>
        </section>
        <section class="lu-c-feed">
          <div class="lu-cal" data-ccal></div>
          <div class="lu-feed-head"><b>Notifications</b><button class="lu-chip ${R.state.dnd ? 'on' : ''}" data-act="dnd">${icon('moon', 13)} Focus</button><button class="lu-chip" data-act="clear" data-clearbtn>Clear all</button></div>
          <div class="lu-feed" data-cfeed></div>
        </section>
      </div>`;
    fillTime(); fillWs(); fillToggles(); fillMedia(); fillCal(); fillFeed();
  }
  function fillTime() { const t = C.querySelector('[data-ct]'); if (!t) return; t.innerHTML = bigTime(); C.querySelector('[data-cd]').textContent = R.date(); }
  function fillWs() {
    const w = C.querySelector('[data-cws]'); if (!w) return;
    w.innerHTML = [1, 2, 3, 4].map((n) => { const cnt = R.wm.wins.filter((x) => x.ws === n).length; return `<button class="${n === R.wm.workspace ? 'on' : ''}" data-ws="${n}" title="Workspace ${n} (Alt + ${n})"><b>${n}</b><span>${cnt ? cnt + (cnt > 1 ? ' windows' : ' window') : 'Empty'}</span></button>`; }).join('');
  }
  function fillToggles() {
    const box = C.querySelector('[data-ctog]'); if (!box) return;
    const ids = ['wifi', 'bluetooth', 'dnd', 'night', 'firewall', 'tor', 'vpn', 'gamemode'];
    box.innerHTML = ids.map((id) => { const t = R.tog(id); return `<button class="lu-tog ${t.on ? 'on' : ''}" data-tog="${id}" aria-pressed="${t.on}"><span class="lu-tog-ico">${icon(t.icon, 17)}</span><span class="lu-tog-txt"><b>${esc(t.name)}</b><small>${esc(t.sub)}</small></span></button>`; }).join('');
    const dnd = C.querySelector('[data-act="dnd"]'); if (dnd) dnd.classList.toggle('on', !!R.state.dnd);
  }
  function fillMedia() {
    const m = C.querySelector('[data-cmedia]'); if (!m) return;
    m.innerHTML = `<div class="lu-media-art">${R.ui.art('static-bloom', '')}</div>
      <div class="lu-media-txt"><b>Static Bloom</b><span>Night Drive · local file</span><div class="lu-media-bar"><i style="width:${trackPos}%"></i></div></div>
      <div class="lu-media-ctl"><button class="lu-round sm" data-act="prev" aria-label="Previous">${I_PREV}</button><button class="lu-round lu-play" data-act="play" aria-label="${playing ? 'Pause' : 'Play'}">${playing ? I_PAUSE : I_PLAY}</button><button class="lu-round sm" data-act="next" aria-label="Next">${I_NEXT}</button></div>`;
  }
  function fillCal() {
    const box = C.querySelector('[data-ccal]'); if (!box) return;
    const d = new Date(), y = d.getFullYear(), mo = d.getMonth();
    const first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), off = (first.getDay() + 6) % 7, today = d.getDate();
    const busy = new Set([today, today + 2, today + 3, today + 7, today - 4, today + 11].filter((x) => x > 0 && x <= days));
    const ne = nextEvent();
    box.innerHTML = `<div class="lu-cal-head"><b>${d.toLocaleDateString([], { month: 'long' })} <span>${y}</span></b>${R.ui.sim}</div>
      <div class="lu-cal-grid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(off)}${Array.from({ length: days }, (_, i) => `<span class="${i + 1 === today ? 'today' : ''} ${busy.has(i + 1) ? 'busy' : ''}">${i + 1}</span>`).join('')}</div>
      <div class="lu-agenda">${ne ? `<div class="lu-ag"><i></i><div><b>${esc(ne[1])}</b><span>${ne[0]} · ${esc(ne[2])}</span></div><em>Next</em></div>` : `<div class="lu-ag lu-ag-free"><i></i><div><b>Nothing else today</b><span>Sample calendar data</span></div></div>`}</div>`;
  }
  function fillFeed() {
    const box = C.querySelector('[data-cfeed]'); if (!box) return;
    const list = R.state.notifications;
    const cb = C.querySelector('[data-clearbtn]'); if (cb) cb.hidden = !list.length;
    box.innerHTML = list.length ? list.map((n) => `<article class="lu-note"><span class="lu-note-ico">${icon(n.icon, 16)}</span><div class="lu-note-txt"><small>${esc(n.app)} · ${R.ago(n.t)}</small><b>${esc(n.title)}</b>${n.body ? `<p>${esc(n.body)}</p>` : ''}${n.actions && n.actions.length ? `<div class="lu-note-acts">${n.actions.map((a, i) => `<button class="lu-chip" data-na="${n.id}:${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}</div><button class="lu-note-x" data-x="${n.id}" aria-label="Dismiss">${icon('close', 12)}</button></article>`).join('')
      : `<div class="lu-feed-empty"><span>${RivenBrand.mark('facet', { size: 30 })}</span><b>All caught up</b><small>${R.state.dnd ? 'Focus is on: alerts wait here quietly.' : 'New alerts will bloom from the pill.'}</small></div>`;
  }
  C.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tog]'); if (t) { R.toggle(t.dataset.tog); return; }
    const w = e.target.closest('[data-ws]'); if (w) { R.wm.setWorkspace(+w.dataset.ws); return; }
    const x = e.target.closest('[data-x]'); if (x) { const card = x.closest('.lu-note'); card.classList.add('out'); setTimeout(() => R.dismiss(x.dataset.x), 200); return; }
    const na = e.target.closest('[data-na]'); if (na) { const [id, i] = na.dataset.na.split(':'); const n = R.state.notifications.find((k) => k.id === id); if (n && n.actions[+i]) { closeCenter(); n.actions[+i].run(); } return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'all') openCenter('all');
    else if (act === 'custom') openSheet();
    else if (act === 'settings') { closeCenter(); R.wm.open('settings'); }
    else if (act === 'lock') R.lock();
    else if (act === 'power') R.sim('Sleep, restart and shut down are disabled in the prototype.');
    else if (act === 'dnd') { R.toggle('dnd'); fillFeed(); }
    else if (act === 'clear') { C.querySelectorAll('.lu-note').forEach((n, i) => { n.style.transitionDelay = i * 30 + 'ms'; n.classList.add('out'); }); setTimeout(() => R.clearNotifications(), 260); }
    else if (act === 'play') togglePlay();
    else if (act === 'prev' || act === 'next') { trackPos = 0; fillMedia(); mediaSim(); }
  });
  C.addEventListener('input', (e) => {
    const l = e.target.closest('[data-lvl]'); if (!l) return;
    R.setLevel(l.dataset.lvl, +l.value); const lab = l.closest('.lu-slider'); lab.style.setProperty('--v', ((+l.value - +l.min) / (+l.max - +l.min) * 100) + '%'); lab.querySelector('em').textContent = l.value;
  });
  function mediaSim() { if (!simSaid) { simSaid = true; R.sim('Media controls would talk to the player over MPRIS. The prototype never plays sound.'); } }
  function togglePlay() { playing = !playing; mediaSim(); fillMedia(); const g = home.querySelector('[data-gplay]'); if (g) drawGlance(); }
  R.on('tick', () => { if (playing) { trackPos = (trackPos + 0.6) % 100; const b = C.querySelector('.lu-media-bar i'); if (b) b.style.width = trackPos + '%'; } });

  // ------------------------------------------------------------------ dock
  let dockHover = false, hideT = null;
  function buildDock() {
    dock.innerHTML = `<div class="lu-dock-in">
      <button class="lu-dk lu-dk-home" data-act="home" aria-label="Home"><span class="lu-tip">Home <kbd>Alt Space</kbd></span><span class="lu-tile lu-tile-home">${RivenBrand.mark('facet', { size: 26 })}</span></button>
      <i class="lu-dk-sep"></i><div class="lu-dk-group" data-pins></div>
      <i class="lu-dk-sep" data-recent-sep></i><div class="lu-dk-group" data-recent></div>
      <i class="lu-dk-sep"></i><div class="lu-dk-ws" data-dws></div>
      <button class="lu-dk-status" data-act="status" title="Notifications and controls"></button></div>`;
    dock.addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]');
      if (a) { if (a.dataset.act === 'home') toggleHome(); if (a.dataset.act === 'status') openCenter('all'); return; }
      const w = e.target.closest('[data-ws]'); if (w) { R.wm.setWorkspace(+w.dataset.ws); return; }
      const t = e.target.closest('[data-app]'); if (t) { closeHome(); taskClick(t); }
    });
    dock.addEventListener('contextmenu', (e) => {
      e.preventDefault(); const t = e.target.closest('[data-app]');
      if (!t) return R.ui.menu(e.clientX, e.clientY - 120, [{ label: 'Personalize the dock…', icon: 'sliders', run: () => openSheet() }, { label: R.pref('dockAutohide') ? 'Always show the dock' : 'Hide the dock automatically', icon: 'sidebar', run: () => R.setPref('dockAutohide', !R.pref('dockAutohide')) }, { label: R.pref('magnify') ? 'Turn off magnification' : 'Magnify on hover', icon: 'search', run: () => R.setPref('magnify', !R.pref('magnify')) }]);
      const id = t.dataset.app, ws = R.wm.wins.filter((x) => x.appId === id), w = ws[0];
      R.ui.menu(e.clientX, e.clientY - 180, [
        { label: 'New window', icon: 'plus', run: () => R.wm.open(id, { forceNew: true }) },
        ...ws.slice(0, 4).map((x) => ({ label: x.title() + (x.ws !== R.wm.workspace ? ' · workspace ' + x.ws : ''), icon: 'overview', run: () => { if (x.ws !== R.wm.workspace) R.wm.setWorkspace(x.ws); R.wm.minimize(x, false); R.wm.focus(x); } })),
        '-',
        { label: pins.includes(id) ? 'Remove from dock' : 'Keep in dock', icon: 'pin', run: () => { const i = pins.indexOf(id); if (i >= 0) { pins.splice(i, 1); recent = [id].concat(recent.filter((r) => r !== id)).slice(0, 4); } else { pins.push(id); recent = recent.filter((r) => r !== id); } drawDock(); } },
        w ? { label: 'Move to workspace ' + (w.ws % 4 + 1), icon: 'layers', run: () => R.wm.moveToWorkspace(w, w.ws % 4 + 1) } : null,
        w ? { label: ws.length > 1 ? 'Close all windows' : 'Close', icon: 'close', run: () => ws.forEach((x) => R.wm.close(x)) } : null,
      ].filter(Boolean));
    });
    // gentle magnification (transform only)
    dock.addEventListener('pointermove', (e) => {
      if (!R.pref('magnify') || R.pref('motion') === 'reduced') return;
      dock.querySelectorAll('.lu-dk').forEach((b) => {
        const r = b.getBoundingClientRect(); const d = Math.abs(e.clientX - (r.left + r.width / 2));
        const k = Math.max(0, 1 - d / 120); const s = 1 + 0.24 * k * k * (3 - 2 * k);
        b.style.transform = s > 1.001 ? `translateY(${-(s - 1) * 30}px) scale(${s})` : '';
      });
    });
    dock.addEventListener('pointerleave', () => { dock.querySelectorAll('.lu-dk').forEach((b) => { b.style.transform = ''; }); dockHover = false; clearTimeout(hideT); hideT = setTimeout(autoHide, 700); });
    dock.addEventListener('pointerenter', () => { dockHover = true; clearTimeout(hideT); autoHide(); });
    $('.lu-dock-zone').addEventListener('pointerenter', () => { dockHover = true; clearTimeout(hideT); autoHide(); });
    drawDock();
  }
  function dkBtn(id) {
    const a = R.apps[id]; if (!a) return '';
    const ws = R.wm.wins.filter((w) => w.appId === id); const foc = R.wm.focused && R.wm.focused.appId === id && !R.wm.focused.min;
    return `<button class="lu-dk ${ws.length ? 'run' : ''} ${foc ? 'foc' : ''}" data-app="${id}" aria-label="${esc(a.name)}"><span class="lu-tip">${esc(a.name)}</span>${tile(id, 24)}<i class="lu-run">${ws.length > 1 ? '<b></b><b></b>' : '<b></b>'}</i></button>`;
  }
  function drawDock() {
    const p = dock.querySelector('[data-pins]'); if (!p) return;
    p.innerHTML = pins.map(dkBtn).join('');
    const running = [...new Set(R.wm.wins.map((w) => w.appId))].filter((id) => !pins.includes(id));
    const rec = running.concat(recent.filter((id) => !pins.includes(id) && !running.includes(id))).slice(0, Math.max(running.length, 3));
    dock.querySelector('[data-recent]').innerHTML = rec.map(dkBtn).join('');
    dock.querySelector('[data-recent-sep]').hidden = !rec.length;
    drawDockWs(); drawPill();
  }
  function drawDockWs() {
    const w = dock.querySelector('[data-dws]'); if (!w) return;
    w.innerHTML = [1, 2, 3, 4].map((n) => `<button data-ws="${n}" class="${n === R.wm.workspace ? 'on' : ''} ${R.wm.wins.some((x) => x.ws === n) ? 'has' : ''}" aria-label="Workspace ${n}" title="Workspace ${n} (Alt + ${n})"></button>`).join('');
  }
  function taskClick(t) {
    const id = t.dataset.app; const ws = R.wm.wins.filter((w) => w.appId === id);
    if (!ws.length) { t.classList.remove('lu-launch'); void t.offsetWidth; t.classList.add('lu-launch'); R.wm.open(id); return; }
    const w = ws.find((x) => x.ws === R.wm.workspace) || ws[0];
    if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws);
    if (R.wm.focused === w && !w.min) R.wm.minimize(w, true); else { R.wm.minimize(w, false); R.wm.focus(w); }
  }
  function autoHide() {
    const hide = R.pref('dockAutohide') && !dockHover && home.hidden && R.wm.visible().length > 0;
    desk.classList.toggle('lu-dock-hidden', !!hide);
  }

  // ------------------------------------------------------------------ Home (launcher)
  let hsel = 0, hitems = [];
  function toggleHome() { if (home.hidden || !home.classList.contains('on')) openHome(); else closeHome(); }
  function openHome() {
    closeCenter(); closeSheet();
    drawHome(); home.hidden = false; desk.classList.add('lu-home-open'); autoHide();
    requestAnimationFrame(() => home.classList.add('on'));
    setTimeout(() => { const i = home.querySelector('input'); if (i) i.focus(); }, 40);
  }
  function closeHome() {
    if (home.hidden) return; home.classList.remove('on'); desk.classList.remove('lu-home-open');
    setTimeout(() => { if (!home.classList.contains('on')) { home.hidden = true; autoHide(); } }, 320);
  }
  function drawHome() {
    const n = R.state.notifications.length;
    const groups = [['riven', 'RIVEN Centers'], ['everyday', 'Everyday'], ['system', 'System']];
    home.innerHTML = `<div class="lu-h-inner">
      <div class="lu-h-top">
        <div class="lu-h-greet"><h1>${greet()}, ${esc(R.state.user.full)}</h1><p>${R.date()} · ${n ? n + (n > 1 ? ' notifications' : ' notification') : 'no new notifications'} · ${R.tog('firewall').on ? 'protected' : 'firewall off'}</p></div>
        <div class="lu-h-user"><button class="lu-round" data-hq="custom" title="Personalize">${icon('palette', 16)}</button><button class="lu-round" data-hq="lock" title="Lock">${icon('lock', 16)}</button><button class="lu-round" data-hq="power" title="Power">${icon('power', 16)}</button><span class="lu-h-av" title="${esc(R.state.user.full)}">${esc(R.state.user.full[0])}</span></div>
      </div>
      <label class="lu-h-search">${icon('search', 20)}<input placeholder="Search apps, files and settings — or try =12*7 or >ls" aria-label="Search" spellcheck="false"><kbd>Esc</kbd></label>
      <div class="lu-h-res" hidden></div>
      <div class="lu-h-main">
        <div class="lu-glance" data-glance></div>
        <div class="lu-h-groups">${groups.map(([g, name]) => `<section class="lu-h-group lu-hg-${g}"><h3>${name}</h3><div class="lu-h-grid">${R.appList(g).map((a) => `<button class="lu-h-app" data-app="${a.id}" title="${esc(a.desc || a.name)}">${tile(a.id, 26)}<b>${esc(a.name)}</b></button>`).join('')}</div></section>`).join('')}</div>
      </div></div>`;
    drawGlance();
    const inp = home.querySelector('input');
    inp.addEventListener('input', drawResults);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!hitems.length) return; hsel = R.clamp(hsel + (e.key === 'ArrowDown' ? 1 : -1), 0, hitems.length - 1); markSel(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (hitems[hsel]) { const it = hitems[hsel]; closeHome(); it.run(); } }
      else if (e.key === 'Escape') { e.preventDefault(); if (inp.value) { inp.value = ''; drawResults(); } else closeHome(); }
    });
  }
  function drawGlance() {
    const g = home.querySelector('[data-glance]'); if (!g) return;
    const S = R.sys, ne = nextEvent(), on = (id) => R.tog(id).on;
    const used = 824, total = 2000;
    const healthy = S.cpuTotal < 85 && S.temp < 85;
    g.innerHTML = `
      <button class="lu-gc" data-g="monitor"><small>${icon('gauge', 14)} System</small><b class="lu-serif">${healthy ? 'Running well' : 'Working hard'}</b><span data-gsys>CPU ${S.cpuTotal.toFixed(0)}% · GPU ${S.gpu.toFixed(0)}% · ${S.temp.toFixed(0)}°C</span><canvas data-gspark></canvas></button>
      <button class="lu-gc" data-g="calendar"><small>${icon('calendar', 14)} Next up ${R.ui.sim}</small><b class="lu-serif">${ne ? esc(ne[1]) : 'A free evening'}</b><span>${ne ? ne[0] + ' · ' + esc(ne[2]) : 'Nothing else on your calendar today'}</span></button>
      <button class="lu-gc lu-gc-media" data-g="media" data-gplay><span class="lu-gc-art">${R.ui.art('static-bloom', '')}</span><small>${icon('music', 14)} ${playing ? 'Now playing' : 'Paused'}</small><b class="lu-serif">Static Bloom</b><span>Night Drive · local file</span><i class="lu-gc-play">${playing ? I_PAUSE : I_PLAY}</i></button>
      <button class="lu-gc" data-g="files"><small>${icon('disk', 14)} Storage</small><b class="lu-serif">${((total - used) / 1000).toFixed(1)} TB free</b><span>${used} GB of 2 TB used · encrypted</span><div class="lu-gc-meter"><i style="width:${used / total * 100}%"></i></div></button>
      <button class="lu-gc lu-gc-priv" data-g="privacy"><small>${icon('privacy', 14)} Privacy</small><b class="lu-serif">${on('tor') || on('vpn') ? 'Shielded' : 'Private'}</b><span>No telemetry · firewall ${on('firewall') ? 'on' : 'off'}${on('tor') ? ' · onion on' : ''}</span></button>`;
    sparkGlance();
  }
  function sparkGlance() { const cv = home.querySelector('[data-gspark]'); if (cv && !home.hidden) R.ui.spark(cv, R.sys.hist.cpu.slice(-40), { max: 50, color: '#A879FF' }); const s = home.querySelector('[data-gsys]'); if (s) s.textContent = `CPU ${R.sys.cpuTotal.toFixed(0)}% · GPU ${R.sys.gpu.toFixed(0)}% · ${R.sys.temp.toFixed(0)}°C`; }
  R.on('tick', () => { if (!home.hidden) sparkGlance(); });
  function drawResults() {
    const inp = home.querySelector('input'), res = home.querySelector('.lu-h-res'), main = home.querySelector('.lu-h-main');
    const q = inp.value.trim(); home.classList.toggle('searching', !!q); res.hidden = !q; main.hidden = !!q;
    if (!q) { hitems = []; return; }
    hitems = R.search(q).slice(0, 9); hsel = 0;
    const kind = { app: 'App', setting: 'Setting', file: 'File', calc: 'Answer', command: 'Terminal', web: 'Web' };
    res.innerHTML = hitems.length ? hitems.map((it, i) => `<button class="lu-res ${i === 0 ? 'sel top' : ''}" data-i="${i}"><span class="lu-res-ico">${it.type === 'app' ? tile(it.app, i === 0 ? 24 : 18) : icon(it.icon, i === 0 ? 22 : 18)}</span><span class="lu-res-txt"><b>${esc(it.title)}</b><small>${esc(it.sub || '')}</small></span><em>${kind[it.type] || esc(it.type)}</em>${i === 0 ? '<kbd>Enter</kbd>' : ''}</button>`).join('')
      : `<div class="lu-res-empty"><b class="lu-serif">Nothing found</b><span>Try an app name, a setting like “wallpaper”, a file, =2+2 or >ls</span></div>`;
  }
  function markSel() { home.querySelectorAll('.lu-res').forEach((b, i) => { b.classList.toggle('sel', i === hsel); if (i === hsel) b.scrollIntoView({ block: 'nearest' }); }); }
  home.addEventListener('pointermove', (e) => { const b = e.target.closest('.lu-res'); if (b && +b.dataset.i !== hsel) { hsel = +b.dataset.i; markSel(); } });
  home.addEventListener('click', (e) => {
    const a = e.target.closest('[data-app]'); if (a) { closeHome(); R.wm.open(a.dataset.app); return; }
    const r = e.target.closest('[data-i]'); if (r) { const it = hitems[+r.dataset.i]; closeHome(); if (it) it.run(); return; }
    const g = e.target.closest('[data-g]');
    if (g) { const k = g.dataset.g; if (k === 'media') { togglePlay(); return; } if (k === 'calendar') { openCenter('notifications'); return; } closeHome(); R.wm.open(k); return; }
    const q = e.target.closest('[data-hq]');
    if (q) { const k = q.dataset.hq; if (k === 'custom') openSheet(); else if (k === 'lock') R.lock(); else R.sim('Sleep, restart and shut down are disabled in the prototype.'); return; }
    if (!e.target.closest('button, input, label, h1, h3, .lu-res-empty')) closeHome();
  });

  // ------------------------------------------------------------------ Personalize sheet
  function openSheet() {
    closeCenter(); closeHome();
    drawSheet(); sheet.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => { sheet.classList.add('on'); scrim.classList.add('on'); });
  }
  function closeSheet() {
    if (sheet.hidden) return; sheet.classList.remove('on'); scrim.classList.remove('on');
    setTimeout(() => { if (!sheet.classList.contains('on')) { sheet.hidden = true; scrim.hidden = true; } }, 360);
  }
  function drawSheet() {
    const row = (label, ctl, sub) => `<div class="lu-s-row"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>${ctl}</div>`;
    const opt = (id) => R.config.desktopOptions.find((o) => o.id === id);
    const seg = (id) => R.ui.seg(opt(id).options, R.pref(id), `data-pref="${id}"`);
    const sw = (id) => R.ui.switch(R.pref(id), `data-pref="${id}"`);
    sheet.innerHTML = `<div class="lu-s-grab"></div>
      <header class="lu-s-head"><div><h2>Personalize</h2><p>Everything applies live. More options live in Settings → Appearance.</p></div><button class="lu-round" data-close aria-label="Close">${icon('close', 15)}</button></header>
      <div class="lu-s-grid">
        <section>
          <h4>Wallpaper</h4>
          <div class="lu-s-walls">${R.wallpaperList().map((w) => `<button class="${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.note || w.name)}"><span style="background:${w.css || `url('${w.url}') center/cover`}"></span><b>${esc(w.name)}</b></button>`).join('')}</div>
          <h4>Accent</h4>
          <div class="lu-s-acc">${R.accents.map((a) => `<button class="${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-acc="${a.hex}" title="${esc(a.name)}" aria-label="${esc(a.name)}"></button>`).join('')}</div>
          <h4>Preview</h4>
          <div class="lu-s-prev" data-prev>${prevHtml()}</div>
        </section>
        <section class="lu-s-opts">
          <h4>Dock</h4>
          ${row('Size', seg('dockSize'))}
          ${row('Auto-hide', sw('dockAutohide'), 'Slides away when windows need the room')}
          ${row('Magnify on hover', sw('magnify'))}
          ${row('Icon tiles', seg('tileStyle'))}
          <h4>Desktop</h4>
          ${row('Lumen Pill', sw('pill'), 'Clock, status and the Lumen Center')}
          ${row('Glance widgets', sw('widgets'))}
          ${row('Glass', seg('glass'))}
          ${row('Windows', R.ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm'), R.wm.mode === 'tile' ? 'Master + stack, arranged for you' : 'Drag to an edge to snap')}
        </section>
      </div>
      <footer class="lu-s-foot"><button class="rv-btn rv-btn-ghost rv-btn-sm" data-reset>Restore Lumen defaults</button><button class="rv-btn rv-btn-primary rv-btn-sm" data-settings>All appearance settings</button></footer>`;
  }
  // live miniature of the desktop: wallpaper, pill, a window in the accent, the dock
  function prevHtml() {
    const w = R.wallpaperList().find((x) => x.id === R.state.wallpaper) || R.wallpaperList()[0];
    const ts = { s: 11, m: 13, l: 15 }[R.pref('dockSize')] || 13;
    const apps = ['files', 'browser', 'terminal', 'apphub', 'gaming', 'ai', 'settings'];
    return `<span class="lu-sp-wall" style="background:${w.css || `url('${w.url}') center/cover`}"></span>
      ${R.pref('pill') ? '<i class="lu-sp-pill"></i>' : ''}
      ${R.pref('widgets') ? '<i class="lu-sp-clock">9:41</i>' : ''}
      <div class="lu-sp-win ${R.wm.mode === 'tile' ? 'tiled' : ''}"><i></i><b></b><b></b><b class="short"></b><em></em></div>
      ${R.wm.mode === 'tile' ? '<div class="lu-sp-win lu-sp-win2"><i></i><b></b><b class="short"></b></div>' : ''}
      <div class="lu-sp-dock ${R.pref('dockAutohide') ? 'hid' : ''}" style="--t:${ts}px"><i class="home"></i>${apps.map((id) => `<i style="--h:${hue(id)}" class="${R.pref('tileStyle') === 'mono' ? 'mono' : ''}"></i>`).join('')}</div>`;
  }
  const refreshPrev = () => { const p = sheet.querySelector('[data-prev]'); if (p) p.innerHTML = prevHtml(); };
  R.on('pref', () => { if (!sheet.hidden) refreshPrev(); }); R.on('wallpaper', () => { if (!sheet.hidden) refreshPrev(); }); R.on('wmmode', () => { if (!sheet.hidden) refreshPrev(); });
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeSheet();
    const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); sheet.querySelectorAll('[data-wall]').forEach((b) => b.classList.toggle('on', b === w)); return; }
    const a = e.target.closest('[data-acc]'); if (a) { R.setAccent(a.dataset.acc); sheet.querySelectorAll('[data-acc]').forEach((b) => b.classList.toggle('on', b === a)); refreshPrev(); return; }
    if (e.target.closest('[data-settings]')) { closeSheet(); R.wm.open('settings', { args: { page: 'appearance' } }); return; }
    if (e.target.closest('[data-reset]')) { R.config.desktopOptions.forEach((o) => R.setPref(o.id, o.value)); R.setWallpaper(R.config.defaultWallpaper); R.setAccent(R.config.defaultAccent); if (R.wm.mode !== 'float') R.wm.setMode('float'); drawSheet(); }
  });
  sheet.addEventListener('rv-change', (e) => {
    const p = e.target.closest('[data-pref]'); if (p) R.setPref(p.dataset.pref, e.detail.value);
    if (e.target.closest('[data-wm]')) { R.wm.setMode(e.detail.value); }
  });
  scrim.addEventListener('click', closeSheet);

  // ------------------------------------------------------------------ desktop widgets
  function buildWidgets() {
    const W = $('.lu-widgets');
    W.innerHTML = `<div class="lu-w-clock"><b data-wc></b><span data-wd></span></div>
      <div class="lu-w-today">
        <div class="lu-w-head"><b>Today</b>${R.ui.sim}</div>
        <div class="lu-w-events" data-wev></div>
        <div class="lu-w-foot"><span><i class="rv-dot rv-dot-ok"></i>Protected · no telemetry</span><button data-wopen="updates">5 updates</button></div>
      </div>`;
    W.addEventListener('click', (e) => { const o = e.target.closest('[data-wopen]'); if (o) R.wm.open(o.dataset.wopen); });
    drawWidgets();
  }
  function drawWidgets() {
    const W = $('.lu-widgets'); if (!W.firstChild) return;
    W.querySelector('[data-wc]').innerHTML = bigTime(); W.querySelector('[data-wd]').textContent = R.date();
    const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
    W.querySelector('[data-wev]').innerHTML = EVENTS.map((ev) => { const [h, m] = ev[0].split(':'); const past = +h * 60 + +m <= now; return `<div class="lu-w-ev ${past ? 'past' : ''}"><em>${ev[0]}</em><i></i><div><b>${esc(ev[1])}</b><span>${esc(ev[2])}</span></div></div>`; }).join('');
    const nx = W.querySelector('.lu-w-ev:not(.past)'); if (nx) nx.classList.add('next');
  }

  // ------------------------------------------------------------------ overview backdrop
  function buildOverviewBg() {
    const o = $('.lu-ov-bg');
    o.addEventListener('click', (e) => { const w = e.target.closest('[data-ows]'); if (w) { R.wm.overview(false); R.wm.setWorkspace(+w.dataset.ows); setTimeout(() => R.wm.overview(true), 260); return; } R.wm.overview(false); });
  }
  function fillOverviewBg() {
    const o = $('.lu-ov-bg'); if (!R.wm.overviewOn) return;
    const vis = R.wm.visible().length;
    o.innerHTML = `<div class="lu-ov-top"><h2>Workspace ${R.wm.workspace}</h2><div class="lu-ov-ws">${[1, 2, 3, 4].map((n) => `<button data-ows="${n}" class="${n === R.wm.workspace ? 'on' : ''}"><b>${n}</b><span>${((c) => (c ? c + (c > 1 ? ' windows' : ' window') : 'Empty'))(R.wm.wins.filter((x) => x.ws === n).length)}</span></button>`).join('')}</div></div>${vis ? '<p class="lu-ov-hint">Click a window to bring it forward · Esc to return</p>' : '<p class="lu-ov-hint lu-ov-empty">No windows on this workspace</p>'}`;
  }

  // ------------------------------------------------------------------ desktop context menu
  desk.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.rv-win, .lu-dock, .lu-pill-wrap, .lu-home, .lu-sheet')) return; e.preventDefault();
    R.ui.menu(e.clientX, e.clientY, [
      { label: 'Personalize…', icon: 'palette', hint: 'Alt+P', run: () => openSheet() },
      { label: 'Next wallpaper', icon: 'image', run: () => { const l = R.wallpaperList(); const i = l.findIndex((w) => w.id === R.state.wallpaper); R.setWallpaper(l[(i + 1) % l.length].id); } },
      { label: R.pref('widgets') ? 'Hide glance widgets' : 'Show glance widgets', icon: 'grid', run: () => R.setPref('widgets', !R.pref('widgets')) },
      { label: R.wm.mode === 'tile' ? 'Floating windows' : 'Tile windows', icon: 'tile', run: () => R.wm.setMode(R.wm.mode === 'tile' ? 'float' : 'tile') }, '-',
      { label: 'Open terminal here', icon: 'terminal', hint: 'Alt+T', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: '/home/len/Desktop' } }) },
      { label: 'New text file', icon: 'filetext', run: () => { R.fs.write('/home/len/Desktop/untitled.txt', ''); R.openPath('/home/len/Desktop/untitled.txt'); } }, '-',
      { label: 'Window overview', icon: 'overview', hint: 'Alt+W', run: () => R.wm.overview(true) },
      { label: 'Display settings', icon: 'display', run: () => R.wm.open('settings', { args: { page: 'display' } }) },
      { label: 'Lock', icon: 'lock', hint: 'Alt+L', run: () => R.lock() },
    ]);
  });

  // ------------------------------------------------------------------ global close + keys
  function closeAll() { closeCenter(); closeHome(); closeSheet(); }
  R.on('escape', closeAll);
  document.addEventListener('pointerdown', (e) => { if (cview && !e.target.closest('.lu-pill-wrap, .lu-dk-status, .rv-menu, .lu-sheet, .lu-scrim')) closeCenter(); });

  function keys(e) {
    if (desk.hidden || !login.hidden) return;
    if (!e.altKey) return;
    const k = e.key.toLowerCase();
    const go = (f) => { e.preventDefault(); e.stopPropagation(); f(); return false; };
    if (e.code === 'Space') return go(toggleHome);
    if (k === 'n') return go(() => openCenter('notifications'));
    if (k === 'a') return go(() => openCenter('quick'));
    if (k === 'c') return go(() => openCenter('all'));
    if (k === 'w') return go(() => { closeAll(); R.wm.overview(); });
    if (k === 't') return go(() => { closeAll(); R.wm.open('terminal', { forceNew: true }); });
    if (k === 'p') return go(() => (sheet.hidden ? openSheet() : closeSheet()));
    if (k === 'l') return go(() => R.lock());
    if (/^[1-4]$/.test(k) || /^Digit[1-4]$/.test(e.code)) return go(() => R.wm.setWorkspace(+(e.code.slice(-1))));
    const f = R.wm.focused;
    if (!f) return;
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
