/* RIVEN OS Preview · module "desktop-lock": boot splash (Plymouth), SDDM login + KScreenLocker lock screen,
   the desktop intro after sign-in, wallpaper (static riven-flow, living canvas option), desktop widgets
   (all 18 kinds, gallery, per-widget edit bar, settings, drag to move), desktop icons and the weather ambient
   (rain, storm, snow with caps settling on widgets, windows and the dock, fog, stars).
   Real sources: desktop/assets/plymouth/riven.script, desktop/assets/sddm/Main.qml,
   lookandfeel/org.riven.desktop/contents/lockscreen/LockScreen.qml, qml/Background.qml, qml/DesktopWidgets.qml,
   qml/Ambient.qml, qml/Effects.qml, qml/weathercodes.js, ui/Sparkline.qml.
   Owns: #ro-boot, #ro-login, .ro-wall, .ro-live, .ro-ambient, .ro-widgets, .ro-icons (+ its own .ro-intro,
   .ro-gallery, .ro-snowtop). API: RO.desktopLock.openGallery() / .closeGallery() / .weather(kind).
   Hidden preview switches: ?weather=snow|rain|storm|fog|stars  ?widgets=clock,system,…|all */
(function () {
  'use strict';
  const R = window.Riven, RO = window.RO, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);

  // Real shell: the desktop is clean by default (widgets are added from right-click > Widgets…), no icons.
  RO.addOptions([{ id: 'icons', label: 'Desktop icons', type: 'switch', value: false, icon: 'files' }]);
  RO.cfg.extraWallpapers = [{ id: 'live', name: 'Riven Flow (living)', note: 'Animated version of the default wallpaper', css: 'radial-gradient(ellipse at 70% 30%, #3a1d86, #09090F 70%)' }];

  // ---------------------------------------------------------------- widget catalog (DesktopWidgets.qml)
  const CATALOG = [
    { id: 'clock', t: 'Clock', d: 'Big clock: digital, analog, minimal, words or binary' },
    { id: 'weather', t: 'Weather', d: 'Temperature and sky for your place' },
    { id: 'calendar', t: 'Calendar', d: 'This month at a glance' },
    { id: 'system', t: 'System', d: 'Processor, memory and temperature, live' },
    { id: 'battery', t: 'Battery', d: 'Charge and time left' },
    { id: 'disk', t: 'Storage', d: 'Free space on your drives' },
    { id: 'netspeed', t: 'Network speed', d: 'Download and upload right now' },
    { id: 'network', t: 'Network', d: 'Connection and address' },
    { id: 'gaming', t: 'Gaming', d: 'Performance mode and game stats' },
    { id: 'dev', t: 'Developer', d: 'Git status of your projects' },
    { id: 'notes', t: 'Sticky note', d: 'A note that stays on the desktop' },
    { id: 'todo', t: 'To-do', d: 'A short checklist' },
    { id: 'pomodoro', t: 'Focus timer', d: '25-minute focus sessions' },
    { id: 'countdown', t: 'Countdown', d: 'Days until a date you pick' },
    { id: 'worldtime', t: 'World clock', d: 'Time in other cities' },
    { id: 'quote', t: 'Quote', d: 'A new quote every day' },
    { id: 'mode', t: 'Mode', d: 'Switch between your dock modes' },
    { id: 'status', t: 'Status', d: 'Security, privacy and updates' },
  ];
  const GLYPH = { clock: 'clock', weather: 'sun', calendar: 'calendar', system: 'cpu', battery: 'battery', disk: 'disk', netspeed: 'send', network: 'network', gaming: 'gaming', dev: 'code', notes: 'note', todo: 'list', pomodoro: 'gauge', countdown: 'flame', worldtime: 'globe2', quote: 'chat', mode: 'layers', status: 'security' };
  const info = (id) => CATALOG.find((c) => c.id === id) || { id, t: id, d: '' };
  const settable = (id) => id === 'clock' || id === 'weather' || id === 'countdown';

  // ---------------------------------------------------------------- state (settings.cpp defaults), own storage key
  const KEY = 'riven-os.desktop';
  const S = { widgets: [], widgetPos: {}, clockStyle: 'digital', clock24h: true, showSeconds: false, weatherOnDesktop: true, countdownLabel: '', countdownDate: '', todo: [], stickyNote: '', power: 'balanced' };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage blocked */ }
  let persist = true;
  if (Q.get('widgets')) { const q = Q.get('widgets'); persist = false; S.widgetPos = {}; S.widgets = q === 'all' ? CATALOG.map((c) => c.id) : q.split(',').filter((id) => CATALOG.some((c) => c.id === id)); }
  const save = () => { if (persist) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* fine */ } };

  // public API (other modules: the desktop right-click menu calls RO.desktopLock.openGallery())
  const impl = {};
  RO.desktopLock = {
    openGallery: () => impl.openGallery && impl.openGallery(),
    closeGallery: () => impl.closeGallery && impl.closeGallery(),
    weather: (kind) => impl.weather && impl.weather(kind),
    widgets: () => S.widgets.slice(),
  };
  // aliases the panels module's desktop menu calls ("Widgets…")
  RO.widgets = { openGallery: RO.desktopLock.openGallery, closeGallery: RO.desktopLock.closeGallery };
  RO.openWidgetGallery = RO.desktopLock.openGallery;

  // helpers
  const pad = (n) => String(n).padStart(2, '0');
  const fmtDate = (d) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  // the Leviathan's path (96 grid), from shared/brand.js = assets/branding/riven-mark.svg
  const MARK_D = (RivenBrand.marks.leviathan.svg.match(/ d="([^"]+)"/) || [])[1] || '';
  // a RIVEN line icon from SVG path data (the Ico component of the login and lock screens)
  const ico = (d, size, cls) => `<svg class="${cls || ''}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${Math.max(1.2, 1.75 * size / 24) * 24 / size}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const D = {
    lock: 'M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5z M8 10.5V7.5a4 4 0 0 1 8 0v3',
    go: 'm9 5 7 7-7 7', spin: 'M12 4a8 8 0 1 1-8 8', layers: 'm12 3.5 9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5M3 16l9 4.5 9-4.5',
    power: 'M12 3v8 M6.6 6.6a7.5 7.5 0 1 0 10.8 0', sleep: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z', restart: 'M20 11.5a8 8 0 1 1-2.3-5.6 M20 4v4.5h-4.5',
    check: 'm5 12.5 4.5 4.5L19 7.5',
  };
  const reduced = () => R.pref('motion') === 'reduced';

  RO.register('desktop-lock', function (RO, R) {
    const desk = RO.desk;
    let pendingIntro = false;

    // ================================================================ boot (Plymouth riven.script)
    // Obsidian; the mark fades in and drops 6 px into place with a violet glow, the wordmark follows,
    // a thin Royal Violet bar shows boot progress. Short; click to skip.
    RO.boot = function (next) {
      const boot = $('#ro-boot'); boot.hidden = false;
      boot.innerHTML = `<div class="ro-boot-glow"></div><div class="ro-boot-mark">${RivenBrand.mark('leviathan', { size: 168 })}</div>
        <div class="ro-boot-word">${RivenBrand.wordmarkSvg(22)}</div><div class="ro-boot-bar"><i></i></div>`;
      boot.classList.add('on');
      let done = false;
      const fin = () => { if (done) return; done = true; boot.classList.add('out'); setTimeout(() => { boot.remove(); next(); }, 300); };
      boot.onclick = fin;
      setTimeout(fin, reduced() ? 200 : 1900);
    };

    // ================================================================ login (SDDM Main.qml) and lock (LockScreen.qml)
    RO.showLogin = function (onSignedIn) {
      const login = $('#ro-login');
      const locked = RO.started;              // the desktop already ran: this is the lock screen
      const name = R.state.user.full || 'Len';
      const style = locked ? (R.pref('lockClock') || 'classic') : 'classic';
      let busy = false, power = false, clockT = 0;
      login.hidden = false; login.classList.remove('out');
      login.className = locked ? 'ro-is-lock' : 'ro-is-login';
      const hint = locked ? 'Type your password and press Enter.' : 'Type your password and press Enter.<br>No password? Just press Enter.';
      login.innerHTML = `<div class="ro-lg-bg"></div><div class="ro-lg-wall"></div><div class="ro-lg-dim"></div>
        <div class="ro-lg-clock ro-lc-${style}" data-clock></div>
        <div class="ro-lg-cardwrap"><form class="ro-lg-card" autocomplete="off">
          <div class="ro-lg-av"><span>${esc(name[0].toUpperCase())}</span></div>
          <h2>${esc(name)}</h2>
          <label class="ro-lg-field">${ico(D.lock, 15, 'ro-lg-lock')}<span class="ro-lg-in"><input type="password" aria-label="Password" spellcheck="false"><i>Password</i><b class="ro-lg-ripple"></b></span>
            <button type="submit" class="ro-lg-go" aria-label="${locked ? 'Unlock' : 'Sign in'}">${ico(D.go, 16, 'ro-lg-arrow')}${ico(D.spin, 16, 'ro-lg-spin')}</button></label>
          <p class="ro-lg-hint" data-hint>${hint}</p>
        </form></div>
        <div class="ro-lg-brand"><svg viewBox="0 0 96 96" width="18" height="18"><path d="${MARK_D}" fill="#A879FF" fill-rule="evenodd"/></svg><span>RIVEN</span></div>
        <div class="ro-lg-acts">${locked
          ? `<span class="ro-lg-pill">${ico(D.lock, 14)}<em>Locked</em></span><button type="button" class="ro-lg-btn" data-act="sleep" aria-label="Sleep">${ico(D.sleep, 16)}</button>`
          : `<span class="ro-lg-pill ro-lg-ses">${ico(D.layers, 14)}<b>RIVEN</b></span><button type="button" class="ro-lg-btn" data-act="power" aria-label="Power">${ico(D.power, 16)}</button>`}</div>
        ${locked ? '' : `<div class="ro-lg-pm" hidden>${[['Sleep', D.sleep], ['Restart', D.restart], ['Shut down', D.power]].map(([t, d]) => `<button type="button" data-pm="${t}">${ico(d, 15)}<span>${t}</span></button>`).join('')}</div>`}
        <div class="ro-lg-veil"></div>`;
      const q = (s) => login.querySelector(s);
      const inp = q('input'), field = q('.ro-lg-field'), hintEl = q('[data-hint]');
      // clock: classic (Prime), inverted, stacked, words, one (Control Center → Appearance → Lock screen clock)
      const words = (d) => {
        const ones = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
        const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
        const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty']; const h = ones[d.getHours() % 12], m = d.getMinutes();
        if (m === 0) return h + "<br>o'clock";
        return h + '<br>' + (m < 10 ? 'oh ' + ones[m] : m < 20 ? teens[m - 10] : tens[Math.floor(m / 10)] + (m % 10 ? '-' + ones[m % 10] : ''));
      };
      const tick = () => {
        const d = new Date(), H = pad(d.getHours()), M = pad(d.getMinutes()), t = locked && !S.clock24h ? fmt12(d) : H + ':' + M, dt = fmtDate(d);
        const el = q('[data-clock]'); if (!el) return;
        el.innerHTML = style === 'stacked' ? `<b>${H}</b><b class="v">${M}</b><span>${dt}</span>`
          : style === 'words' ? `<b>${words(d)}</b><span>${dt}</span>`
          : style === 'one' ? `<b>${H}</b><div><b class="v">${M}</b><span>${d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>`
          : style === 'inverted' ? `<span>${dt}</span><b>${t}</b>` : `<b>${t}</b><span>${dt}</span>`;
      };
      tick(); clockT = setInterval(tick, 1000);
      const focus = () => setTimeout(() => inp.focus(), 60); focus();
      // Caps Lock hint (SDDM)
      inp.addEventListener('keyup', (e) => {
        if (locked || busy || !e.getModifierState) return;
        const caps = e.getModifierState('CapsLock'); hintEl.classList.toggle('ro-warn', caps); hintEl.innerHTML = caps ? 'Caps Lock is on' : hint;
      });
      // typing ripple (lock screen, C13): a soft violet ring from the newest dot
      const meas = document.createElement('canvas').getContext('2d');
      inp.addEventListener('input', () => {
        field.classList.toggle('ro-has', !!inp.value);
        if (!locked || !inp.value || reduced()) return;
        meas.font = '14px Inter'; const x = Math.min(meas.measureText('●'.repeat(inp.value.length)).width, inp.clientWidth) - 18;
        const rp = q('.ro-lg-ripple'); rp.style.left = x + 'px';
        rp.animate([{ transform: 'scale(.2)', opacity: .8 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.33,1,.68,1)' });
      });
      login.onclick = (e) => {
        const a = e.target.closest('[data-act]'), pm = e.target.closest('[data-pm]');
        if (a && a.dataset.act === 'power') { power = !power; q('.ro-lg-pm').hidden = !power; a.classList.toggle('on', power); return; }
        if (a && a.dataset.act === 'sleep') { R.sim('Sleep is not part of the preview.'); return; }
        if (pm) { power = false; q('.ro-lg-pm').hidden = true; q('[data-act=power]').classList.remove('on'); R.sim(pm.dataset.pm + ' is not part of the preview.'); return; }
        if (!e.target.closest('.ro-lg-card, .ro-lg-acts, .ro-lg-pm')) focus();
      };
      q('form').addEventListener('submit', (e) => {
        e.preventDefault(); if (busy) return;
        busy = true; field.classList.add('ro-busy'); inp.disabled = true;
        if (locked) hintEl.textContent = 'Checking…';
        setTimeout(() => {
          clearInterval(clockT);
          if (!RO.started) pendingIntro = true;
          login.classList.add('out');            // fade to black (200 ms), then the session starts
          setTimeout(() => { login.hidden = true; login.classList.remove('out'); login.innerHTML = ''; onSignedIn(); }, 260);
        }, reduced() ? 50 : 520);
      });
    };
    function fmt12(d) { const h = d.getHours() % 12 || 12; return pad(h) + ':' + pad(d.getMinutes()) + ' ' + (d.getHours() < 12 ? 'AM' : 'PM'); }

    // ================================================================ desktop
    const W = $('.ro-widgets');
    let revealed = true;
    R.on('ro:desktop', () => {
      buildIcons(); live(); applyIcons(); buildGallery(); buildAmbient();
      if (pendingIntro && !reduced()) { revealed = false; renderWidgets(); playIntro(); } else renderWidgets();
      R.on('wallpaper', live);
      R.on('tick', updateLive);
      R.on('ro:env', () => rerender('mode'));
      R.on('escape', () => closeSettings());
      window.addEventListener('resize', () => { layout(); sizeCanvases(); });
      setInterval(tickClock, 1000);
      if (Q.get('weather')) setWeather(Q.get('weather'));
      if (Q.get('ui') === 'gallery') setTimeout(openGallery, 600);
    });
    R.on('pref', (k, v) => {
      if (k === 'icons') applyIcons();
      // the old desktop menu toggled a "widgets" pref: treat it as "Widgets…"
      if (k === 'widgets') { R.state.prefs.widgets = false; if (v) openGallery(); }
      if (k === 'motion' && v === 'reduced') setWeather('');
    });
    function applyIcons() { desk.classList.toggle('ro-no-icons', !R.pref('icons')); }

    // ---------------------------------------------------------------- intro (Background.qml): mark traces,
    // "R I V E N" decrypts, "welcome back, len", then the wallpaper unfolds from a blur into focus.
    function playIntro() {
      const el = R.el(`<div class="ro-intro"><div class="ro-intro-veil"></div><div class="ro-intro-col">
        <svg class="ro-intro-mark" viewBox="0 0 96 96" width="120" height="120"><path class="f" d="${MARK_D}" fill-rule="evenodd"/><path class="s" d="${MARK_D}" pathLength="1"/></svg>
        <div class="ro-intro-word">&nbsp;</div><div class="ro-intro-greet">&nbsp;</div></div></div>`);
      desk.appendChild(el); desk.classList.add('ro-intro-on');
      const timers = [];
      const name = (R.state.user.full || R.state.user.name || '').toLowerCase();
      timers.push(setTimeout(() => decrypt(el.querySelector('.ro-intro-word'), 'R I V E N', 520), 730));
      timers.push(setTimeout(() => decrypt(el.querySelector('.ro-intro-greet'), name ? 'welcome back, ' + name : 'establishing riven', 600), 910));
      let done = false;
      const finish = () => {
        if (done) return; done = true; timers.forEach(clearTimeout);
        el.classList.add('done'); desk.classList.remove('ro-intro-on');
        revealed = true; W.classList.add('ro-reveal'); W.classList.remove('ro-unrevealed'); setTimeout(() => W.classList.remove('ro-reveal'), 80 * S.widgets.length + 400);
        setTimeout(() => el.remove(), 950);
      };
      timers.push(setTimeout(finish, 1360));
      el.onclick = finish;                     // skippable
    }
    function decrypt(el, target, dur) {
      const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*<>/\\';
      const t0 = performance.now();
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / dur), n = Math.floor(p * target.length);
        el.textContent = target.split('').map((c, i) => i < n || c === ' ' ? c : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
        if (p < 1) setTimeout(step, 30);
      };
      step();
    }

    // ---------------------------------------------------------------- desktop icons (off by default)
    function buildIcons() {
      const I = $('.ro-icons');
      const items = [['Home', 'folder', () => R.wm.open('files')], ['Welcome to RIVEN.md', 'filetext', () => R.openPath('/home/len/Desktop/Welcome to RIVEN.md')], ['Trash', 'trash', () => R.wm.open('files', { args: { path: '/trash' } })]];
      I.innerHTML = items.map(([n, ic], i) => `<button class="ro-dicon" data-i="${i}"><span>${RO.icon(ic, 28)}</span><b>${esc(n)}</b></button>`).join('');
      I.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) I.querySelectorAll('.ro-dicon').forEach((x) => x.classList.toggle('sel', x === b)); });
      I.addEventListener('dblclick', (e) => { const b = e.target.closest('[data-i]'); if (b) items[+b.dataset.i][2](); });
    }

    // ---------------------------------------------------------------- living wallpaper (canvas version of riven-flow)
    let raf = null;
    function live() {
      const cv = $('.ro-live'); const on = R.state.wallpaper === 'live'; cv.hidden = !on; cancelAnimationFrame(raf); if (!on) return;
      const c = cv.getContext('2d'); const t0 = performance.now(); let last = 0;
      const size = () => { cv.width = Math.round(innerWidth / 3); cv.height = Math.round(innerHeight / 3); }; size(); window.addEventListener('resize', size);
      const bands = [{ y: .9, a: .1, f: 1.4, s: .05, w: .26, c: [42, 19, 102], o: .85 }, { y: .8, a: .12, f: 1.6, s: .05, w: .16, c: [113, 59, 222], o: .5 }, { y: .76, a: .09, f: 2.3, s: .07, w: .05, c: [168, 121, 255], o: .45 }];
      const frame = (now) => {
        raf = requestAnimationFrame(frame); if (now - last < 50) return; last = now; if (reduced() && now - t0 > 100) return;
        const t = (now - t0) / 1000, Wc = cv.width, Hc = cv.height; c.fillStyle = '#09090F'; c.fillRect(0, 0, Wc, Hc);
        bands.forEach((b) => { c.beginPath(); for (let x = 0; x <= Wc; x += 4) { const u = x / Wc; const y = Hc * (b.y - u * .55 + Math.sin(u * b.f * 3 + t * b.s * 6) * b.a); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = Hc * b.w; c.strokeStyle = `rgba(${b.c.join(',')},${b.o})`; c.lineCap = 'round'; c.stroke(); });
        c.beginPath(); for (let x = 0; x <= Wc; x += 3) { const u = x / Wc; const y = Hc * (.74 - u * .55 + Math.sin(u * 2.3 * 3 + t * .07 * 6) * .09); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 1; c.strokeStyle = 'rgba(232,229,240,.55)'; c.stroke();
      };
      raf = requestAnimationFrame(frame);
    }

    // ================================================================ widgets (DesktopWidgets.qml)
    const CW = 300, GAP = 12;
    const tiles = () => Array.from(W.querySelectorAll('.ro-wt'));
    const tileOf = (id) => W.querySelector(`.ro-wt[data-w="${id}"]`);
    const card = (title, meta, inner, cls) => `<div class="ro-wcard${cls ? ' ' + cls : ''}">${title ? `<div class="ro-wc-h"><span class="ro-wl">${esc(title)}</span>${meta ? `<em class="ro-wc-m">${esc(meta)}</em>` : ''}</div>` : ''}<div class="ro-wc-b">${inner}</div></div>`;
    const prow = (label, k, dim) => `<div class="ro-prow"><span>${esc(label)}</span><b class="ro-val${dim ? ' dim' : ''}" data-u="${k}"></b></div>`;
    const spark = (k, text) => `<canvas class="ro-spark" data-spark="${k}"${text ? ' data-text="1"' : ''}></canvas>`;
    const meter = (label, k) => `<div class="ro-meter" data-meter="${k}"><span data-ml>${esc(label)}</span><b class="ro-val" data-mv></b><i><s data-mf></s></i></div>`;
    const muted = (t, attrs) => `<p class="ro-wmuted" ${attrs || ''}>${esc(t)}</p>`;
    const fmtBytes = (b) => b < 1024 ? Math.round(b) + ' B' : b < 1048576 ? (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
    const wxData = () => WX.kind ? ({ snow: ['-2°', 'Light snow'], rain: ['9°', 'Rain'], storm: ['14°', 'Thunderstorm'], fog: ['4°', 'Fog'], stars: ['3°', 'Clear night'] })[WX.kind] : null;
    const QUOTES = [
      ['The best way out is always through.', 'Robert Frost'], ['Simplicity is prerequisite for reliability.', 'Edsger Dijkstra'],
      ['Make it work, make it right, make it fast.', 'Kent Beck'], ['What I cannot create, I do not understand.', 'Richard Feynman'],
      ['Well done is better than well said.', 'Benjamin Franklin'], ['It always seems impossible until it is done.', 'Nelson Mandela'],
      ["Privacy is not something that I'm merely entitled to, it's an absolute prerequisite.", 'Marlon Brando'],
      ['The quieter you become, the more you are able to hear.', 'Rumi'], ['Talk is cheap. Show me the code.', 'Linus Torvalds'],
      ['Done is better than perfect.', 'Sheryl Sandberg'], ['Stay hungry, stay foolish.', 'Stewart Brand'],
      ['Programs must be written for people to read.', 'Harold Abelson'], ['Every expert was once a beginner.', 'Helen Hayes'],
      ['Act as if what you do makes a difference. It does.', 'William James'], ['The secret of getting ahead is getting started.', 'Mark Twain'],
      ['Not all those who wander are lost.', 'J. R. R. Tolkien'], ['Do or do not. There is no try.', 'Yoda'],
      ['Fall seven times, stand up eight.', 'Japanese proverb'], ["You miss 100 % of the shots you don't take.", 'Wayne Gretzky'],
      ['Be curious, not judgmental.', 'Walt Whitman'], ['The only way to learn a new programming language is by writing programs in it.', 'Dennis Ritchie'],
      ['Code never lies, comments sometimes do.', 'Ron Jeffries'], ['Courage is grace under pressure.', 'Ernest Hemingway'],
      ['Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'], ['Nothing in life is to be feared, only to be understood.', 'Marie Curie'],
      ['First, solve the problem. Then, write the code.', 'John Johnson'], ['Little by little, one travels far.', 'J. R. R. Tolkien'],
      ['The future depends on what you do today.', 'Mahatma Gandhi'], ['Whatever you are, be a good one.', 'Abraham Lincoln'],
      ['Dream big. Start small. Act now.', 'Robin Sharma'], ['Freedom is the oxygen of the soul.', 'Moshe Dayan']];
    const REPOS = [{ name: 'riven', branch: 'main', ahead: 2, changes: 3 }, { name: 'dotfiles', branch: 'main' }, { name: 'homelab', branch: 'feature/wireguard', behind: 1, changes: 1 }];
    const CITIES = ['Europe/London', 'America/New_York', 'Asia/Tokyo'];
    const ENV_ICON = { default: 'home', work: 'note', gaming: 'gaming', cyber: 'security', creator: 'brush', developer: 'code' };
    const pomo = { running: false, brk: false, left: 25 * 60, timer: 0 };
    const cdTarget = () => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.countdownDate || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

    const BODY = {
      clock() {
        const st = S.clockStyle;
        const face = st === 'analog' ? '<canvas class="ro-wanalog" width="150" height="150"></canvas>'
          : st === 'binary' ? `<div class="ro-wbin">${'<i></i>'.repeat(24)}</div>` : '<div class="ro-wtime" data-u="time"></div>';
        return `<div class="ro-wclock ro-wc-${st}">${face}<div class="ro-wdate"><canvas class="ro-wmoon" width="14" height="14"></canvas><span data-u="date"></span></div></div>`;
      },
      weather() {
        const wx = wxData();
        return card(wx ? 'Weather' : 'Weather', '', wx ? `<div class="ro-wwx" data-open="weather"><b>${wx[0]}</b><span>${wx[1]}</span></div>` : muted('Pick a place in the Weather app.', 'data-open="weather"'));
      },
      calendar() {
        const t = new Date(), lead = (new Date(t.getFullYear(), t.getMonth(), 1).getDay() + 6) % 7, days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
        let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span class="ro-wl">${d}</span>`).join('');
        for (let i = 0; i < lead + days; i++) { const day = i - lead + 1; cells += `<i class="${day === t.getDate() ? 'today' : i % 7 >= 5 ? 'we' : ''}">${day > 0 ? day : ''}</i>`; }
        return card(t.toLocaleDateString('en-US', { month: 'long' }), String(t.getFullYear()), `<div class="ro-wcal">${cells}</div>`);
      },
      system: () => card('', '', `<div class="ro-wcol4">${prow('CPU', 'cpu')}${spark('cpu')}<i class="ro-sp4"></i>${prow('GPU', 'gpu')}${spark('gpu', 1)}<i class="ro-sp4"></i>${prow('Memory', 'mem')}${prow('Temperature', 'temp')}</div>`),
      battery: () => card('Battery', '', meter('Discharging', 'batt')),
      disk: () => card('Storage', '', meter('System drive', 'disk')),
      netspeed: () => card('Network speed', '', `<div class="ro-w2"><div><span class="ro-wl">↓ Down</span><b class="ro-wbig" data-u="down"></b></div><div><span class="ro-wl">↑ Up</span><b class="ro-wbig" data-u="up"></b></div></div>`),
      network: () => card('Network', '', `<div class="ro-wcol8">${spark('net')}<div class="ro-w2"><div><span class="ro-wl">Down</span><b class="ro-val ro-v13" data-u="down"></b></div><div><span class="ro-wl">Up</span><b class="ro-val ro-v13" data-u="up"></b></div></div>
        <div class="ro-wdev"><i class="ok"></i><span>Wired connection 1  ·  enp6s0</span></div></div>`),
      gaming: () => card('Performance', '', `<div class="ro-wcol8">${prow('GeForce RTX 4070', 'gpu')}${spark('gpu', 1)}${meter('Video memory', 'vram')}${prow('Temperature', 'gtemp')}
        <div class="ro-pseg">${[['power-saver', 'Saver'], ['balanced', 'Balanced'], ['performance', 'Performance']].map(([v, l]) => `<button data-pp="${v}" class="${S.power === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="ro-chips"><button class="ro-chip" data-sim="Steam is not part of the preview.">${RO.icon('gaming', 16)}<span>Steam</span></button><button class="ro-chip" data-sim="Lutris is not part of the preview.">${RO.icon('controller', 16)}<span>Lutris</span></button></div></div>`),
      dev: () => card('Development', REPOS.length + ' repos', `<div class="ro-wcol8">${REPOS.map((r) => `<button class="ro-repo" data-open="terminal"><span><b>${esc(r.name)}</b><em>⎇ ${esc(r.branch)}${r.ahead ? '  ↑' + r.ahead : ''}${r.behind ? '  ↓' + r.behind : ''}</em></span>${r.changes ? `<i>${r.changes} changed</i>` : ''}</button>`).join('')}
        <div class="ro-chips">${[['Terminal', 'terminal', 'terminal'], ['Editor', 'edit', 'editor'], ['Files', 'files', 'files']].map(([t, ic, app]) => `<button class="ro-chip" data-open="${app}">${RO.icon(ic, 16)}<span>${t}</span></button>`).join('')}</div></div>`),
      notes: () => card('Note', '', `<textarea class="ro-wnote" rows="1" placeholder="Click to write a note…" spellcheck="false">${esc(S.stickyNote)}</textarea>`),
      todo() {
        const items = S.todo, doneN = items.filter((i) => i.done).length;
        return card('To-do', items.length ? `${doneN} / ${items.length}` : '', `<div class="ro-todo">${items.map((it, i) => `<div class="ro-td ${it.done ? 'done' : ''}" data-td="${i}"><button class="ro-tdbox" data-tdk="toggle" aria-label="Done">${it.done ? ico(D.check, 10) : ''}</button><span>${esc(it.t)}</span><button class="ro-tdx" data-tdk="del" aria-label="Remove">${RO.icon('close', 12)}</button></div>`).join('')}
          <label class="ro-tdnew">${RO.icon('plus', 14)}<input placeholder="Add a task" aria-label="Add a task" spellcheck="false"></label></div>`);
      },
      pomodoro: () => card(pomo.brk ? 'Break' : 'Focus', pomo.brk ? '5 min' : '25 min', `<div class="ro-pomo"><b data-u="pomo"></b><span><button class="ro-pill ro-pill28" data-pomo="reset">Reset</button><button class="ro-pill ro-pill28 ${pomo.running ? '' : 'ro-primary'}" data-pomo="go">${pomo.running ? 'Pause' : 'Start'}</button></span></div>`),
      countdown() {
        const tg = cdTarget(); if (!tg) return card('Countdown', '', muted('Click to pick a date.', 'data-cd'));
        const days = Math.ceil((tg - new Date()) / 86400000);
        return card('Countdown', tg.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
          `<div class="ro-wcd"><b>${days === 0 ? 'Today' : days === 1 ? '1 day' : days > 0 ? days + ' days' : -days + ' days ago'}</b><span>${days >= 0 ? 'until ' : 'since '}${esc(S.countdownLabel || 'New year')}</span></div>`);
      },
      worldtime: () => card('World clock', '', `<div class="ro-wworld">${CITIES.map((c) => `<div><span>${esc(c.split('/').pop().replace(/_/g, ' '))}</span><b data-tz="${c}"></b></div>`).join('')}</div>`),
      quote() { const q = QUOTES[Math.floor(Date.now() / 86400000) % QUOTES.length]; return card('Today', '', `<div class="ro-wquote"><p>“${esc(q[0])}”</p><span>— ${esc(q[1])}</span></div>`); },
      mode() {
        const id = RO.env, env = RO.ENVS[id] || RO.ENVS.default;
        return card('', '', `<div class="ro-wmode"><span class="ro-wmode-ic">${RO.icon(ENV_ICON[id] || 'home', 18)}</span><div><em>Mode</em><b>${esc(env.name)}</b></div>
          <nav>${[['default', 'home'], ['gaming', 'gaming'], ['cyber', 'security'], ['creator', 'brush']].map(([e, ic]) => `<button data-env="${e}" class="${e === id ? 'on' : ''}" aria-label="${esc(RO.ENVS[e].name)}">${RO.icon(ic, 14)}</button>`).join('')}</nav></div>`);
      },
      status: () => card('', '', `<div class="ro-wstat">
        <button data-page="security">${RO.icon('security', 14)}<span>Protected</span><i class="ok"></i></button>
        <button data-page="privacy">${RO.icon('privacy', 14)}<span>No telemetry</span><i class="ok"></i></button>
        <button data-page="updates">${RO.icon('update', 14)}<span>5 updates · 2 security</span><em>View</em></button></div>`),
    };

    function tileHtml(id, i) {
      const key = (glyph, tip, k) => `<button class="ro-wk" data-k="${k}" title="${tip}" aria-label="${tip}">${RO.icon(glyph, 14)}</button>`;
      return `<div class="ro-wt" data-w="${id}" style="--i:${i}"><div class="ro-wbody">${BODY[id]()}</div>
        <div class="ro-wbar">${key('tile', 'Drag to move', 'move')}${settable(id) ? key('settings', 'Change', 'set') : ''}${key('close', 'Remove', 'rm')}</div></div>`;
    }
    function renderWidgets() {
      closeSettings();
      W.classList.toggle('ro-unrevealed', !revealed);
      W.innerHTML = S.widgets.map(tileHtml).join('') + `<div ${RO.glass({ elevation: 2, raised: true, cls: 'ro-wset' })} hidden></div>`;
      updateLive(); tickClock(); layout(); autoGrowNote();
    }
    function rerender(id) { const t = tileOf(id); if (!t) return; t.querySelector('.ro-wbody').innerHTML = BODY[id](); updateLive(); tickClock(); layout(); autoGrowNote(); }

    // Unplaced widgets stack in a column at the top right; a full column starts a new one to its left.
    // Placed widgets keep their position as fractions of the free desktop area.
    let dragging = null;
    function layout() {
      const aw = W.clientWidth, ah = W.clientHeight; let x = aw - CW, y = 0;
      tiles().forEach((t) => {
        const id = t.dataset.w, h = t.offsetHeight, p = S.widgetPos[id]; let tx, ty;
        if (p) { tx = p.x * Math.max(0, aw - CW); ty = p.y * Math.max(0, ah - h); }
        else { if (y > 0 && y + h > ah) { y = 0; x -= CW + GAP; } tx = Math.max(0, x); ty = y; y += h + GAP; }
        if (t !== dragging) { t.style.left = Math.round(tx) + 'px'; t.style.top = Math.round(ty) + 'px'; }
      });
    }
    function add(id) { if (!S.widgets.includes(id)) { S.widgets = S.widgets.concat([id]); save(); renderWidgets(); } }
    function remove(id) { S.widgets = S.widgets.filter((w) => w !== id); delete S.widgetPos[id]; save(); renderWidgets(); if (RO.pop.isOpen('gallery')) drawGallery(); }

    // live values (1 s system tick)
    function updateLive() {
      const s = R.sys, set = (sel, v) => W.querySelectorAll(sel).forEach((e) => { if (e.textContent !== v) e.textContent = v; });
      set('[data-u=cpu]', Math.round(s.cpuTotal) + '%'); set('[data-u=gpu]', Math.round(s.gpu) + '%');
      set('[data-u=mem]', s.mem.toFixed(1) + ' / ' + s.memTotal.toFixed(0) + ' GB'); set('[data-u=temp]', Math.round(s.temp) + ' °C'); set('[data-u=gtemp]', Math.round(s.gpuTemp) + ' °C');
      set('[data-u=down]', fmtBytes(s.netDown * 1024) + '/s'); set('[data-u=up]', fmtBytes(s.netUp * 1024) + '/s');
      W.querySelectorAll('[data-meter]').forEach((m) => {
        const k = m.dataset.meter; let v, f, col;
        if (k === 'vram') { v = s.vram.toFixed(1) + ' / ' + s.vramTotal.toFixed(1) + ' GB'; f = s.vram / s.vramTotal; }
        else if (k === 'batt') { v = Math.round(s.battery) + '%'; f = s.battery / 100; col = s.battery < 20 ? 'var(--ro-danger)' : 'var(--ro-ok)'; }
        else { v = '412 / 1863 GB'; f = 412 / 1863; }
        m.querySelector('[data-mv]').textContent = v;
        const fill = m.querySelector('[data-mf]'); fill.style.transform = `scaleX(${Math.max(0, Math.min(1, f))})`;
        fill.style.background = col || (f > 0.9 ? 'var(--ro-danger)' : f > 0.75 ? 'var(--ro-warn)' : 'var(--ro-accent)');
      });
      W.querySelectorAll('[data-spark]').forEach((cv) => {
        const k = cv.dataset.spark, h = k === 'net' ? s.hist.down : s.hist[k] || [];
        sparkline(cv, h.slice(-60), k === 'net' ? Math.max(64, ...h.slice(-60), 64) : 100, cv.dataset.text ? '#A879FF' : accentHex());
      });
      W.querySelectorAll('[data-tz]').forEach((e) => { try { e.textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: e.dataset.tz }); } catch (x) { e.textContent = '--:--'; } });
      set('[data-u=pomo]', Math.floor(pomo.left / 60) + ':' + pad(pomo.left % 60));
      if (!dragging) layout();
    }
    const accentHex = () => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#713BDE';
    // ui/Sparkline.qml: hairline baseline, soft fill, 60 samples aligned to the right
    function sparkline(cv, vals, max, col) {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const dpr = window.devicePixelRatio || 1; if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      const [r, g, b] = R.hexToRgb ? R.hexToRgb(col) : [113, 59, 222];
      c.fillStyle = `rgba(${r},${g},${b},.22)`; c.fillRect(0, h - 1, w, 1);
      const n = vals.length; if (n < 2) return; const sx = w / 59, x0 = w - (n - 1) * sx;
      const pts = vals.map((v, i) => [x0 + i * sx, h - (Math.max(0, Math.min(max, v)) / max) * (h - 2) - 1]);
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineTo(w, h); c.lineTo(x0, h); c.closePath();
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, `rgba(${r},${g},${b},.28)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = gr; c.fill();
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = col; c.lineWidth = 1.5; c.lineJoin = 'round'; c.stroke();
    }
    // the clock (every second; cheap)
    function tickClock() {
      const t = tileOf('clock'); if (!t) return; const d = new Date(), st = S.clockStyle;
      const time = t.querySelector('[data-u=time]');
      if (time) {
        let v;
        if (st === 'words') v = inWords(d);
        else if (S.clock24h) v = pad(d.getHours()) + ':' + pad(d.getMinutes()) + (S.showSeconds ? ':' + pad(d.getSeconds()) : '');
        else v = fmt12(d);
        if (time.textContent !== v) time.textContent = v;
      }
      const ds = fmtDate(d), de = t.querySelector('[data-u=date]'); if (de.textContent !== ds) { de.textContent = ds; drawMoon(t.querySelector('.ro-wmoon'), d); }
      const an = t.querySelector('.ro-wanalog'); if (an) drawAnalog(an, d);
      const bin = t.querySelector('.ro-wbin');
      if (bin) { const dg = (pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds())).split('').map(Number); bin.querySelectorAll('i').forEach((c, i) => c.classList.toggle('on', !!((dg[i % 6] >> (3 - Math.floor(i / 6))) & 1))); }
    }
    function inWords(d) {
      const n = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
      const m = Math.round(d.getMinutes() / 5) * 5, h = d.getHours() % 12, nh = (h + 1) % 12;
      if (m === 0 || m === 60) return (m === 60 ? n[nh] : n[h]) + " o'clock";
      const w = { 5: 'five past', 10: 'ten past', 15: 'quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'quarter to', 50: 'ten to', 55: 'five to' };
      return w[m] + ' ' + (m > 30 ? n[nh] : n[h]);
    }
    function drawAnalog(cv, d) {
      const c = cv.getContext('2d'); c.clearRect(0, 0, 150, 150); const r = 70, cx = 75, cy = 75;
      c.strokeStyle = 'rgba(232,229,240,.25)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 12; ++i) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.sin(a) * (r - 8), cy - Math.cos(a) * (r - 8)); c.lineTo(cx + Math.sin(a) * (r - 2), cy - Math.cos(a) * (r - 2)); c.stroke(); }
      const hand = (a, len, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); c.stroke(); };
      hand((d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, 38, 5, '#E8E5F0');
      hand((d.getMinutes() + d.getSeconds() / 60) * Math.PI / 30, 56, 3, '#E8E5F0');
      hand(d.getSeconds() * Math.PI / 30, 60, 1.5, '#A879FF');
    }
    // moon phase (C7): days since a known new moon (2000-01-06 18:14 UTC)
    function drawMoon(cv, d) {
      if (!cv) return; const c = cv.getContext('2d'); c.clearRect(0, 0, 14, 14);
      const phase = Math.round((((d.getTime() - 947182440000) / 86400000) % 29.530588853 + 29.530588853) % 29.530588853 / 29.530588853 * 100) / 100;
      const r = 6.5, cx = 7, cy = 7, dark = '#2a2838', lit = '#B4B1C4', k = Math.cos(phase * 2 * Math.PI), waxing = phase < 0.5;
      c.fillStyle = dark; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = lit; c.beginPath(); c.moveTo(cx, cy - r); c.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !waxing); c.closePath(); c.fill();
      c.fillStyle = k > 0 ? dark : lit; c.beginPath(); c.ellipse(cx, cy, Math.max(0.01, Math.abs(k) * r), r, 0, 0, Math.PI * 2); c.fill();
    }
    function autoGrowNote() { const n = W.querySelector('.ro-wnote'); if (n) { n.style.height = 'auto'; n.style.height = n.scrollHeight + 'px'; } }

    // ---- interaction
    W.addEventListener('click', (e) => {
      const t = e.target.closest('.ro-wt'); if (!t) return; const id = t.dataset.w;
      const k = e.target.closest('[data-k]'); if (k) { if (k.dataset.k === 'rm') remove(id); else if (k.dataset.k === 'set') openSettings(id); return; }
      const o = e.target.closest('[data-open]'); if (o) { R.wm.open(o.dataset.open); return; }
      const pg = e.target.closest('[data-page]'); if (pg) { R.wm.open('control', { args: { page: pg.dataset.page } }); return; }
      const sm = e.target.closest('[data-sim]'); if (sm) { R.sim(sm.dataset.sim); return; }
      const en = e.target.closest('[data-env]'); if (en) { RO.setEnv(en.dataset.env); return; }
      const pp = e.target.closest('[data-pp]'); if (pp) { S.power = pp.dataset.pp; save(); t.querySelectorAll('[data-pp]').forEach((b) => b.classList.toggle('on', b === pp)); return; }
      if (e.target.closest('[data-cd]')) { openSettings('countdown'); return; }
      const pb = e.target.closest('[data-pomo]');
      if (pb) {
        if (pb.dataset.pomo === 'reset') { pomo.running = false; pomo.brk = false; pomo.left = 25 * 60; }
        else pomo.running = !pomo.running;
        clearInterval(pomo.timer);
        if (pomo.running) pomo.timer = setInterval(() => { if (--pomo.left <= 0) { pomo.brk = !pomo.brk; pomo.left = (pomo.brk ? 5 : 25) * 60; rerender('pomodoro'); } else updateLive(); }, 1000);
        rerender('pomodoro'); return;
      }
      const td = e.target.closest('[data-tdk]');
      if (td) { const i = +td.closest('[data-td]').dataset.td; const l = S.todo.slice(); if (td.dataset.tdk === 'toggle') l[i] = { t: l[i].t, done: !l[i].done }; else l.splice(i, 1); S.todo = l; save(); rerender('todo'); }
    });
    W.addEventListener('keydown', (e) => {
      const inp = e.target.closest('.ro-tdnew input');
      if (inp && e.key === 'Enter') { const v = inp.value.trim(); if (v) { S.todo = S.todo.concat([{ t: v, done: false }]); save(); rerender('todo'); const n = W.querySelector('.ro-tdnew input'); if (n) n.focus(); } else inp.value = ''; }
    });
    let noteT = 0;
    W.addEventListener('input', (e) => { if (e.target.classList.contains('ro-wnote')) { autoGrowNote(); layout(); clearTimeout(noteT); noteT = setTimeout(() => { S.stickyNote = e.target.value; save(); }, 800); } });
    // right-click a widget: its own menu (not the desktop menu)
    W.addEventListener('contextmenu', (e) => {
      const t = e.target.closest('.ro-wt'); if (!t) return; e.preventDefault(); e.stopPropagation(); const id = t.dataset.w;
      R.ui.menu(e.clientX, e.clientY, [
        { label: 'Change…', icon: 'settings', disabled: !settable(id), run: () => openSettings(id) },
        { label: 'Move to top', icon: 'upload', run: () => { S.widgets = [id].concat(S.widgets.filter((w) => w !== id)); save(); renderWidgets(); } },
        { label: 'Back in column', icon: 'list', run: () => { delete S.widgetPos[id]; save(); layout(); } }, '-',
        { label: 'Widgets…', icon: 'grid', run: openGallery },
        { label: 'Remove', icon: 'trash', run: () => remove(id) },
      ]);
    });
    // drag by the grip key in the edit bar
    W.addEventListener('pointerdown', (e) => {
      const k = e.target.closest('[data-k=move]'); if (!k || e.button !== 0) return;
      e.preventDefault(); const t = k.closest('.ro-wt'), id = t.dataset.w;
      const x0 = t.offsetLeft, y0 = t.offsetTop, px = e.clientX, py = e.clientY; let moved = false;
      dragging = t; t.classList.add('ro-drag'); closeSettings();
      const mv = (ev) => {
        const aw = W.clientWidth, ah = W.clientHeight, dx = ev.clientX - px, dy = ev.clientY - py; if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        t.style.left = R.clamp(x0 + dx, 0, Math.max(0, aw - t.offsetWidth)) + 'px'; t.style.top = R.clamp(y0 + dy, 0, Math.max(0, ah - t.offsetHeight)) + 'px';
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        dragging = null; t.classList.remove('ro-drag');
        if (moved) { const aw = W.clientWidth, ah = W.clientHeight; S.widgetPos[id] = { x: R.clamp(t.offsetLeft / Math.max(1, aw - t.offsetWidth), 0, 1), y: R.clamp(t.offsetTop / Math.max(1, ah - t.offsetHeight), 0, 1) }; save(); }
        layout();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });

    // ---- per-widget settings (gear)
    let setFor = '';
    function openSettings(id) {
      const P = W.querySelector('.ro-wset'); if (!P) return; setFor = id;
      const opt = (label, on, data, box) => `<button class="ro-wopt ${on ? 'on' : ''}" ${data}>${box === false ? '' : `<i class="ro-wbox">${on ? ico(D.check, 10) : ''}</i>`}<span>${esc(label)}</span></button>`;
      let h = `<h4>${esc(info(id).t)}</h4>`;
      if (id === 'clock') {
        h += [['digital', 'Digital'], ['analog', 'Analog'], ['minimal', 'Minimal'], ['words', 'In words'], ['binary', 'Binary']].map(([v, l]) => opt(l, S.clockStyle === v, `data-cs="${v}"`)).join('');
        h += opt('24-hour clock', S.clock24h, 'data-cb="clock24h"') + opt('Show seconds', S.showSeconds, 'data-cb="showSeconds"');
      } else if (id === 'weather') {
        h += opt('Weather on the desktop', S.weatherOnDesktop, 'data-cb="weatherOnDesktop"') + opt('Pick the place in Weather…', false, 'data-pick', false);
      } else if (id === 'countdown') {
        h += `<div class="ro-wfields"><span class="ro-wl">Name</span><input data-f="name" value="${esc(S.countdownLabel || 'New year')}" spellcheck="false">
          <span class="ro-wl">Date (year-month-day)</span><input data-f="date" class="mono" value="${esc(S.countdownDate || '2026-12-31')}" maxlength="10" spellcheck="false"></div>`;
      }
      h += opt('Done', false, 'data-done', false);
      P.innerHTML = h; P.hidden = false;
      const t = tileOf(id), aw = W.clientWidth, ah = W.clientHeight;
      const x = t ? R.clamp(t.offsetLeft - 270 - 12, 0, aw - 270) : aw - 270 - CW - 12, y = t ? R.clamp(t.offsetTop, 0, Math.max(0, ah - P.offsetHeight)) : 0;
      P.style.left = x + 'px'; P.style.top = y + 'px';
      P.onclick = (e) => {
        const cs = e.target.closest('[data-cs]'), cb = e.target.closest('[data-cb]');
        if (cs) { S.clockStyle = cs.dataset.cs; save(); rerender('clock'); openSettings('clock'); }
        else if (cb) { S[cb.dataset.cb] = !S[cb.dataset.cb]; save(); if (cb.dataset.cb === 'weatherOnDesktop') applyWeather(); else rerender('clock'); openSettings(id); }
        else if (e.target.closest('[data-pick]')) { closeSettings(); R.wm.open('weather'); }
        else if (e.target.closest('[data-done]')) {
          if (id === 'countdown') {
            const nm = P.querySelector('[data-f=name]').value.trim(), dt = P.querySelector('[data-f=date]').value.trim();
            S.countdownLabel = nm; if (/^\d{4}-\d{2}-\d{2}$/.test(dt) && !isNaN(new Date(dt).getTime())) S.countdownDate = dt; save(); rerender('countdown');
          }
          closeSettings();
        }
      };
    }
    function closeSettings() { const P = W.querySelector('.ro-wset'); if (P) P.hidden = true; setFor = ''; }

    // ---- the widget gallery (dims the desktop; tiles with icon, title, description and a check box)
    let G = null;
    function buildGallery() {
      G = R.el(`<div class="ro-pop ro-gallery" hidden><div class="ro-g-veil"></div><div class="ro-g-area"><div class="ro-shadow-wrap ro-g-wrap"><div ${RO.glass({ chamfer: true, cut: 18, elevation: 3, cls: 'ro-g-panel' })}></div></div></div></div>`);
      desk.appendChild(G);
      RO.pop.register('gallery', G, drawGallery);
      G.addEventListener('click', (e) => {
        if (!e.target.closest('.ro-g-panel')) { closeGallery(); return; }
        const tl = e.target.closest('[data-gw]');
        if (tl) { const id = tl.dataset.gw; S.widgets.includes(id) ? remove(id) : add(id); drawGallery(); return; }
        const b = e.target.closest('[data-g]'); if (!b) return;
        if (b.dataset.g === 'close' || b.dataset.g === 'done') closeGallery();
        else if (b.dataset.g === 'reset') { S.widgetPos = {}; save(); layout(); }
        else if (b.dataset.g === 'clear') { S.widgets = []; S.widgetPos = {}; save(); renderWidgets(); drawGallery(); }
      });
    }
    function drawGallery() {
      const n = S.widgets.length;
      G.querySelector('.ro-g-panel').innerHTML = `<div class="ro-g-scroll">
        <header><div><h3>Widgets</h3><p>Pick what shows on the desktop. Point at a widget to move, change or remove it.</p></div><button class="ro-wk ro-wk-framed" data-g="close" aria-label="Close">${RO.icon('close', 14)}</button></header>
        <hr><div class="ro-g-grid">${CATALOG.map((c) => { const on = S.widgets.includes(c.id); return `<button class="ro-g-tile ${on ? 'on' : ''}" data-gw="${c.id}"><span class="ro-g-ic">${RO.icon(GLYPH[c.id], 18)}</span><span class="ro-g-tx"><b>${esc(c.t)}</b><em>${esc(c.d)}</em></span><i class="ro-g-box">${on ? ico(D.check, 14) : RO.icon('plus', 14)}</i></button>`; }).join('')}</div>
        <footer><button class="ro-pill" data-g="reset">Reset layout</button><button class="ro-pill" data-g="clear">Remove all</button><span>${n === 1 ? '1 widget on the desktop' : n + ' widgets on the desktop'}</span><button class="ro-pill ro-primary" data-g="done">Done</button></footer></div>`;
    }
    function openGallery() { if (G) RO.pop.toggle('gallery', true); }
    function closeGallery() { if (G) RO.pop.close('gallery'); }
    impl.openGallery = openGallery; impl.closeGallery = closeGallery;

    // ================================================================ weather ambient (Ambient.qml + Effects.qml)
    // Cheap canvas version: snow in three depth layers, rain in two layers with splashes on the widgets, storm
    // flashes, fog bands, stars. Snow settles as caps on the widgets (under the windows), on the window tops and
    // the dock islands (an overlay above the windows), falls off what you move and melts when the snow stops.
    const WX = { kind: '', I: 0.8 };
    let cvA, cvT, ca, ct, Wd = 0, Hd = 0, aRaf = 0, aLast = 0, T = 0, wind = 0, flashAt = 0, flashNext = 0;
    let flakes = [], drops = [], stars = []; const splashes = [], chunks = [], capState = new Map(), artCache = new Map(); const splashAcc = {};
    const SPR = {};
    function radial(stops, rgb) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, a]) => g.addColorStop(o, `rgba(${rgb},${a})`)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }
    function buildAmbient() {
      cvA = document.createElement('canvas'); $('.ro-ambient').appendChild(cvA);
      cvT = document.createElement('canvas'); cvT.className = 'ro-snowtop'; desk.appendChild(cvT);
      ca = cvA.getContext('2d'); ct = cvT.getContext('2d');
      const flake = [[0, 1], [0.34, 0.96], [0.56, 0.55], [0.78, 0.14], [1, 0]];
      SPR.far = radial(flake, '233,240,255'); SPR.mid = radial(flake, '255,255,255'); SPR.near = radial([[0, 0.62], [0.3, 0.55], [0.6, 0.3], [0.82, 0.1], [1, 0]], '255,255,255');
      SPR.chunk = radial(flake, '246,249,255'); SPR.star = radial([[0, 1], [0.2, 0.8], [0.5, 0.18], [1, 0]], '217,210,255'); SPR.drop = radial([[0, 1], [0.45, 1], [0.75, 0.45], [1, 0]], '234,242,255');
      sizeCanvases();
      impl.weather = setWeather;
    }
    function sizeCanvases() { if (!cvA) return; Wd = desk.clientWidth; Hd = desk.clientHeight; [cvA, cvT].forEach((c) => { c.width = Wd; c.height = Hd; }); }
    const kScale = () => Math.max(0.6, Math.min(2.2, Wd / 1920));
    const wantScene = () => (WX.kind && S.weatherOnDesktop && !reduced()) ? WX.kind : '';
    function setWeather(kind) { WX.kind = ['snow', 'rain', 'storm', 'fog', 'stars'].includes(kind) ? kind : ''; applyWeather(); }
    function applyWeather() {
      const sc = wantScene(); flakes = []; drops = []; stars = [];
      if (sc === 'snow') { const k = kScale(); FL.forEach((L, li) => { for (let i = 0; i < Math.round(L.n * k); i++) flakes.push(spawnFlake(li, true)); }); }
      if (sc === 'rain' || sc === 'storm') { const k = kScale() * (sc === 'storm' ? 1.3 : 1); RL.forEach((L, li) => { for (let i = 0; i < Math.round(L.n * k); i++) drops.push(spawnDrop(li, true)); }); flashNext = T + 4 + Math.random() * 7; }
      if (sc === 'stars') for (let i = 0; i < 40; i++) stars.push(spawnStar(true));
      rerender('weather'); startAmbient();
    }
    const rnd = (v) => (Math.random() * 2 - 1) * v;
    // far: tiny, slow, faint, no sway · middle: the body of the snowfall · near: few, big, out of focus
    const FL = [{ n: 150, vy: 30, vyv: 6, vxv: 4, wf: 0.35, s: 3.4, sv: 1.4, a: 0.55, av: 0.2, sway: 0, spr: 'far' },
      { n: 70, vy: 52, vyv: 10, vxv: 6, wf: 0.7, s: 7, sv: 2.5, a: 0.85, av: 0.15, sway: 24, spr: 'mid' },
      { n: 10, vy: 108, vyv: 22, vxv: 10, wf: 1.1, s: 22, sv: 8, a: 0.45, av: 0.15, sway: 40, spr: 'near' }];
    function spawnFlake(li, anyY) { const L = FL[li]; return { li, x: -0.15 * Wd + Math.random() * 1.3 * Wd, y: anyY ? Math.random() * (Hd + 60) - 40 : -30 - Math.random() * 30, vy: L.vy + rnd(L.vyv), vx: rnd(L.vxv), s: Math.max(1, L.s + rnd(L.sv)), a: R.clamp(L.a + rnd(L.av), 0.05, 1), ph: Math.random() * 6.283, pace: 0.6 + Math.random() * 0.8 }; }
    const RL = [{ n: 130, vx: 80, wf: 4, vxv: 12, vy: 980, vyv: 140, len: 24, lv: 6, a: 0.26, rgb: '205,218,245', lw: 1 },
      { n: 24, vx: 130, wf: 6, vxv: 20, vy: 1550, vyv: 220, len: 46, lv: 10, a: 0.34, rgb: '228,236,255', lw: 1.5 }];
    function spawnDrop(li, anyY) { const L = RL[li]; return { li, x: -0.2 * Wd + Math.random() * 1.25 * Wd, y: anyY ? Math.random() * Hd : -60 - Math.random() * 80, vx: rnd(L.vxv), vy: L.vy + rnd(L.vyv), len: L.len + rnd(L.lv) }; }
    function spawnStar(anyAge) { const life = 14 + rnd(4); return { x: Math.random() * Wd, y: Math.random() * Hd, vx: 4 + rnd(3), vy: rnd(2), s: Math.max(1.5, 5 + rnd(4)), life, age: anyAge ? Math.random() * life : 0 }; }
    function startAmbient() { if (!cvA || aRaf) return; aLast = 0; aRaf = setInterval(() => ambientFrame(performance.now()), 33); }   // ~30 fps
    function stopAmbient() { clearInterval(aRaf); aRaf = 0; ca.clearRect(0, 0, Wd, Hd); ct.clearRect(0, 0, Wd, Hd); }
    const seedOf = (id) => { let h = 7; const s = String(id); for (let i = 0; i < s.length; ++i) h = (h * 31 + s.charCodeAt(i)) % 100003; return h / 100003 * 6.283; };

    // the places snow can settle this frame
    function capTargets(dr) {
      const out = [], I = WX.I;
      if (revealed) tiles().forEach((t) => { const r = t.getBoundingClientRect(); out.push({ key: 'w:' + t.dataset.w, x: r.left - dr.left + 5, w: r.width - 10, y: r.top - dr.top, D: 5 + 5 * I, top: false, shown: r.width > 40 && r.height > 20 && r.top - dr.top > 16 }); });
      // windows, bottom to top (weathercodes.js snowCaps): the stretches of each top edge no higher window covers
      const wins = R.wm.wins.filter((w) => w.el && !w.min && !w.el.classList.contains('rv-ws-hidden') && !w.el.classList.contains('rv-closing'))
        .map((w) => { const r = w.el.getBoundingClientRect(); return { id: w.id, z: +w.el.style.zIndex || 0, x: r.left - dr.left, y: r.top - dr.top, w: r.width, h: r.height }; }).sort((a, b) => a.z - b.z);
      const band = 7 + 7 * I + 4;
      wins.forEach((r, i) => {
        if (r.w < 40 || r.y - band < 0 || r.y >= Hd) return;
        let parts = [[r.x, r.x + r.w]];
        for (let j = i + 1; j < wins.length && parts.length; j++) {
          const o = wins[j]; if (o.y > r.y + 2 || o.y + o.h < r.y - band) continue;
          const next = []; parts.forEach((p) => { if (o.x + o.w <= p[0] || o.x >= p[1]) { next.push(p); return; } if (o.x > p[0]) next.push([p[0], o.x]); if (o.x + o.w < p[1]) next.push([o.x + o.w, p[1]]); }); parts = next;
        }
        parts = parts.filter((p) => p[1] - p[0] >= 12).map((p) => [p[0] - r.x, p[1] - r.x]);
        out.push({ key: 'win:' + r.id, x: r.x, w: r.w, y: r.y, D: 7 + 7 * I, top: true, parts, shown: parts.length > 0, big: true });
      });
      document.querySelectorAll('.ro-panel .ro-island').forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.width > 40) out.push({ key: 'dock:' + i, x: r.left - dr.left + 5, w: r.width - 10, y: r.top - dr.top, D: 5 + 5 * I, top: true, shown: true }); });
      return out;
    }
    // a soft, lumpy mound of snow (SnowCap in Ambient.qml), painted once at full depth and grown with `level`
    function capArt(w, D, seed) {
      const key = Math.round(w) + ':' + D.toFixed(1) + ':' + seed.toFixed(3); let c = artCache.get(key); if (c) return c;
      if (artCache.size > 80) artCache.clear();
      c = document.createElement('canvas'); const H = Math.ceil(D) + 8 + 3; c.width = Math.max(1, Math.round(w)); c.height = H; c.seat = H - 8;
      const x = c.getContext('2d'), base = c.seat, s = seed, r = Math.max(5, Math.min(D * 2.6, w / 3));
      const hAt = (px) => { const t = Math.min(px, w - px) / r, env = t >= 1 ? 1 : Math.sqrt(Math.max(0, t * (2 - t))); const n = 0.5 * Math.sin(px / 41 + s) + 0.32 * Math.sin(px / 15.3 + s * 2.1) + 0.18 * Math.sin(px / 97 + s * 0.6); return D * env * (0.8 + 0.2 * n); };
      x.beginPath(); x.moveTo(0, base + 1); for (let px = 0; px < w; px += 3) x.lineTo(px, base - hAt(px)); x.lineTo(w, base - hAt(w)); x.lineTo(w, base + 1); x.closePath();
      x.shadowColor = 'rgba(6,12,30,.5)'; x.shadowBlur = 6; x.shadowOffsetY = 2.5;
      const g = x.createLinearGradient(0, base - D, 0, base + 1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#f3f7fc'); g.addColorStop(1, '#c4d2e6'); x.fillStyle = g; x.fill();
      x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0;
      x.beginPath(); for (let px = 2; px < w - 1; px += 3) { const y = base - hAt(px) + 0.9; px === 2 ? x.moveTo(px, y) : x.lineTo(px, y); } x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.3; x.stroke();
      let q = Math.floor(Math.abs(Math.sin(s * 12.9898) * 43758.5453)) % 233280; const rr = () => { q = (q * 9301 + 49297) % 233280; return q / 233280; };
      x.fillStyle = 'rgba(140,165,205,.22)'; for (let i = 0; i < w / 5; ++i) { const px = rr() * w, h = hAt(px), y = rr(); if (h > 3) x.fillRect(px, base - 1 - y * (h - 2), 1.3, 1.3); }
      artCache.set(key, c); return c;
    }
    function drawCap(c, t, level) {
      const art = capArt(t.w, t.D, seedOf(t.key));
      c.save(); c.globalAlpha = Math.min(1, level * 6);
      if (t.parts) { c.beginPath(); t.parts.forEach((p) => c.rect(t.x + p[0], t.y - art.height, p[1] - p[0], art.height + 12)); c.clip(); }
      const baseY = t.y + 3; c.translate(t.x, baseY); c.scale(1, Math.max(0.03, Math.min(1, level))); c.drawImage(art, 0, -art.seat); c.restore();
    }
    // snow falling off something that moved: clumps tumble down, a little powder puffs up
    function dropSnow(x, y, w, depth, big) {
      const n = Math.round(Math.max(5, w / (big ? 12 : 14)));
      for (let i = 0; i < n && chunks.length < 260; i++) { const a = (90 + rnd(big ? 60 : 40)) * Math.PI / 180, m = (big ? 90 : 50) + rnd(big ? 85 : 40); chunks.push({ x: x + 6 + Math.random() * Math.max(4, w - 12), y: y - depth + Math.random() * depth, vx: Math.cos(a) * m, vy: Math.sin(a) * m, ay: (big ? 900 : 1000) + rnd(big ? 350 : 0), s: (big ? 8 : 7) + rnd(big ? 4 : 3), life: 1.1 + rnd(0.25), age: 0, al: 1 }); }
      if (big) for (let i = 0; i < Math.round(Math.max(6, w / 9)) && chunks.length < 320; i++) { const a = (270 + rnd(85)) * Math.PI / 180, m = 40 + rnd(35); chunks.push({ x: x + 6 + Math.random() * Math.max(4, w - 12), y: y - depth, vx: Math.cos(a) * m + rnd(20), vy: Math.sin(a) * m, ay: 240 + rnd(120), s: 3.5 + rnd(1.5), life: 1.4 + rnd(0.4), age: 0, al: 0.6 }); }
    }

    function ambientFrame(now) {
      if (document.hidden) { aLast = 0; return; }
      const dt = aLast ? Math.min(0.1, (now - aLast) / 1000) : 0.033; aLast = now; T += dt;
      if (desk.hidden || desk.classList.contains('ro-locked')) return;
      const sc = wantScene(), snowing = sc === 'snow', raining = sc === 'rain' || sc === 'storm', I = WX.I;
      wind = 9 * Math.sin(T * 2 * Math.PI / 41) + 4 * Math.sin(T * 2 * Math.PI / 13 + 1.3) + 1.5;
      ca.clearRect(0, 0, Wd, Hd); ct.clearRect(0, 0, Wd, Hd);
      const dr = desk.getBoundingClientRect();

      // fog: two slow bands drifting across
      if (sc === 'fog') for (let i = 0; i < 2; i++) {
        const f = (T % 60) / 60, x = i ? -0.6 * Wd + f * 0.6 * Wd : -f * 0.6 * Wd, y = Hd * (0.25 + i * 0.3), h = Hd * 0.5;
        const g = ca.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(217,222,235,0)'); g.addColorStop(0.5, `rgba(217,222,235,${0.1 + 0.08 * I})`); g.addColorStop(1, 'rgba(217,222,235,0)'); ca.fillStyle = g; ca.fillRect(x, y, Wd * 1.6, h);
      }
      // stars: soft points fading in and out, drifting slowly
      if (sc === 'stars') stars.forEach((p, i) => {
        p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.age > p.life) { stars[i] = spawnStar(false); return; }
        ca.globalAlpha = Math.max(0, Math.min(1, p.age / 1.5, (p.life - p.age) / 1.5)); ca.drawImage(SPR.star, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      });
      ca.globalAlpha = 1;
      // snow
      if (snowing) flakes.forEach((p, i) => {
        const L = FL[p.li]; p.y += p.vy * dt; p.x += (p.vx + wind * L.wf + (L.sway ? L.sway * Math.sin(T * p.pace + p.ph) : 0)) * dt;
        if (p.y > Hd + 30 || p.x > Wd * 1.2) { flakes[i] = spawnFlake(p.li, false); return; }
        ca.globalAlpha = p.a; ca.drawImage(SPR[L.spr], p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      });
      ca.globalAlpha = 1;
      // rain: thin angled streaks, one stroke per layer
      if (raining) RL.forEach((L, li) => {
        ca.beginPath();
        drops.forEach((p, i) => {
          if (p.li !== li) return; const vx = L.vx + wind * L.wf + p.vx; p.x += vx * dt; p.y += p.vy * dt;
          if (p.y > Hd + 40) { drops[i] = spawnDrop(li, false); return; }
          const sp = Math.hypot(vx, p.vy); ca.moveTo(p.x, p.y); ca.lineTo(p.x - vx / sp * p.len, p.y - p.vy / sp * p.len);
        });
        ca.strokeStyle = `rgba(${L.rgb},${L.a})`; ca.lineWidth = L.lw; ca.lineCap = 'round'; ca.stroke();
      });
      // storm: a soft flash every few seconds
      if (sc === 'storm') {
        if (T >= flashNext) { flashAt = T; flashNext = T + 4 + Math.random() * 7; }
        const ms = (T - flashAt) * 1000; let fa = 0;
        if (ms < 60) fa = 0.22 * ms / 60; else if (ms < 200) fa = 0.22 * (1 - (ms - 60) / 140); else if (ms < 250) fa = 0.14 * (ms - 200) / 50; else if (ms < 650) fa = 0.14 * (1 - (ms - 250) / 400);
        if (fa > 0) { ca.fillStyle = `rgba(223,230,255,${fa})`; ca.fillRect(0, 0, Wd, Hd); }
      }

      // caps: build up while it snows (preview: full in about 6 s), melt after (about 5 s)
      const popOpen = !!document.querySelector('.ro-pop.on');
      let anyCap = false;
      capTargets(dr).forEach((t) => {
        let st = capState.get(t.key); if (!st) { st = { level: 0, x: t.x, y: t.y }; capState.set(t.key, st); }
        if (Math.abs(t.x - st.x) > 2 || Math.abs(t.y - st.y) > 2) { if (st.level > 0.08 && sc) dropSnow(st.x - (t.big ? 0 : 5), st.y, t.w + (t.big ? 0 : 10), t.D * st.level, t.big); st.level = 0; st.x = t.x; st.y = t.y; }
        if (snowing && t.shown) st.level = Math.min(1, st.level + dt / 6); else if (!snowing) st.level = Math.max(0, st.level - dt / 5);
        if (st.level > 0.01) { anyCap = true; if (!(t.top && popOpen)) drawCap(t.top ? ct : ca, t, st.level); }
      });
      // rain splashes on the widget tops
      if (raining && revealed) tiles().forEach((t) => {
        const r = t.getBoundingClientRect(), id = t.dataset.w; splashAcc[id] = (splashAcc[id] || 0) + dt * Math.max(1, r.width / 300 * (6 + 22 * I));
        while (splashAcc[id] >= 1 && splashes.length < 160) { splashAcc[id] -= 1; const a = (270 + rnd(55)) * Math.PI / 180, m = 75 + rnd(40); splashes.push({ x: r.left - dr.left + 10 + Math.random() * Math.max(1, r.width - 20), y: r.top - dr.top - 2, vx: Math.cos(a) * m, vy: Math.sin(a) * m, life: 0.34 + rnd(0.12), age: 0, s: 3 + rnd(1.5) }); }
        if (splashAcc[id] > 1) splashAcc[id] = 0;
      });
      for (let i = splashes.length - 1; i >= 0; i--) { const p = splashes[i]; p.age += dt; if (p.age > p.life) { splashes.splice(i, 1); continue; } p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ca.globalAlpha = 0.75 * (1 - p.age / p.life); ca.drawImage(SPR.drop, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      ca.globalAlpha = 1;
      // falling clumps (above the windows)
      for (let i = chunks.length - 1; i >= 0; i--) { const p = chunks[i]; p.age += dt; if (p.age > p.life || p.y > Hd + 20) { chunks.splice(i, 1); continue; } p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; ct.globalAlpha = p.al * Math.min(1, (p.life - p.age) * 4); ct.drawImage(SPR.chunk, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      ct.globalAlpha = 1;
      if (!sc && !anyCap && !chunks.length && !splashes.length) stopAmbient();
    }
  });
})();
