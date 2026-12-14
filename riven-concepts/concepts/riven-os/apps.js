/* RIVEN OS Preview · module "apps": the window frame and the apps a RIVEN user sees.
   Frame = KWin + Breeze as RIVEN configures it (desktop/rootfs/etc/xdg/kwinrc, breezerc): square, no side
   borders, title on the left (TitleAlignment=AlignLeft), no buttons on the left, min / max / close on the
   right (ButtonsOnRight=IAX), very large shadow, low outline. KDE apps use the colours RIVEN writes into
   kdeglobals (src/core/settings.cpp applyKdeGlobals: near-black window/view, the accent for selection).
   Apps (engine ids kept, so other modules open them the same way):
     terminal = Konsole with the Riven profile (usr/share/konsole/Riven.profile + Riven.colorscheme, prompt from
                usr/share/riven/terminal/bashrc, splash = fastfetch.jsonc), a few commands and riven-ascii
     neonterm = Neon Terminal (usr/bin/riven-rice + rice.tmux.conf: fastfetch, btop, cava, animation, status bar)
     files = Dolphin, browser = LibreWolf, editor = KWrite, viewer = Gwenview, weather = KDE Weather,
                (app names = the RIVEN wrappers, wrappers.json: File Explorer, Notepad, Photos; the windows keep
                the real apps' titles, as on RIVEN),
     clock / music = RIVEN Clock / Music (desktop/riven-shell/apps/clock|music/Main.qml),
     installer = "Install RIVEN" (Calamares with usr/share/calamares/branding/riven + installer/plain-english).
   Window titles follow KDE: "<document> — <App>" (Konsole: "<dir> — Konsole"). Nothing acts on the real PC. */
(function () {
  'use strict';
  const R = window.Riven, RO = window.RO, esc = R.esc;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const two = (n) => (n < 10 ? '0' : '') + n;
  const DASH = ' — ';
  const seeded = (seed) => { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; s = s || 7; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  const user = () => (R.state.user && R.state.user.name) || 'len';
  const host = () => R.state.host || 'riven';
  const shown = (win) => !win.min && !win.closing && !win.el.classList.contains('rv-ws-hidden');
  // interval that pauses while the window is hidden and stops when it closes
  const every = (win, ms, fn) => { const t = setInterval(() => { if (win.closing) { clearInterval(t); return; } if (shown(win)) fn(); }, ms); win.onClose(() => clearInterval(t)); return t; };
  const kTitle = (win, doc, app) => win.setTitle(doc ? doc + DASH + app : app);
  const ico = (n, s, c) => RO.icon(n, s || 16, c);
  const fmtSize = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KiB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MiB' : (b / 1073741824).toFixed(1) + ' GiB');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // terminal cell size (Konsole: JetBrains Mono 11 pt, LineSpacing=1)
  const CELL = { w: 8.8, h: 20 };
  function measureCell() {
    const m = document.createElement('span'); m.className = 'ro-k-measure'; m.textContent = 'MMMMMMMMMMMMMMMMMMMM';
    document.body.appendChild(m); const w = m.getBoundingClientRect().width / 20; m.remove(); if (w > 4) CELL.w = w;
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureCell); else setTimeout(measureCell, 300);

  // ------------------------------------------------------------------ places (Clock, Weather, installer)
  const PLACES = [
    ['London', 'United Kingdom', 51.51, -0.13, 'Europe/London'], ['Berlin', 'Germany', 52.52, 13.40, 'Europe/Berlin'], ['Paris', 'France', 48.86, 2.35, 'Europe/Paris'],
    ['Amsterdam', 'Netherlands', 52.37, 4.90, 'Europe/Amsterdam'], ['Madrid', 'Spain', 40.42, -3.70, 'Europe/Madrid'], ['Rome', 'Italy', 41.90, 12.50, 'Europe/Rome'],
    ['Vienna', 'Austria', 48.21, 16.37, 'Europe/Vienna'], ['Zurich', 'Switzerland', 47.37, 8.54, 'Europe/Zurich'], ['Stockholm', 'Sweden', 59.33, 18.07, 'Europe/Stockholm'],
    ['Oslo', 'Norway', 59.91, 10.75, 'Europe/Oslo'], ['Helsinki', 'Finland', 60.17, 24.94, 'Europe/Helsinki'], ['Warsaw', 'Poland', 52.23, 21.01, 'Europe/Warsaw'],
    ['Prague', 'Czechia', 50.08, 14.44, 'Europe/Prague'], ['Dublin', 'Ireland', 53.35, -6.26, 'Europe/Dublin'], ['Lisbon', 'Portugal', 38.72, -9.14, 'Europe/Lisbon'],
    ['Athens', 'Greece', 37.98, 23.73, 'Europe/Athens'], ['Istanbul', 'Turkey', 41.01, 28.98, 'Europe/Istanbul'], ['Reykjavik', 'Iceland', 64.15, -21.94, 'Atlantic/Reykjavik'],
    ['Cairo', 'Egypt', 30.04, 31.24, 'Africa/Cairo'], ['Nairobi', 'Kenya', -1.29, 36.82, 'Africa/Nairobi'], ['Lagos', 'Nigeria', 6.52, 3.38, 'Africa/Lagos'],
    ['Johannesburg', 'South Africa', -26.20, 28.05, 'Africa/Johannesburg'], ['Dubai', 'United Arab Emirates', 25.20, 55.27, 'Asia/Dubai'], ['Mumbai', 'India', 19.08, 72.88, 'Asia/Kolkata'],
    ['Delhi', 'India', 28.61, 77.21, 'Asia/Kolkata'], ['Bangkok', 'Thailand', 13.76, 100.50, 'Asia/Bangkok'], ['Singapore', 'Singapore', 1.35, 103.82, 'Asia/Singapore'],
    ['Hong Kong', 'China', 22.32, 114.17, 'Asia/Hong_Kong'], ['Shanghai', 'China', 31.23, 121.47, 'Asia/Shanghai'], ['Seoul', 'South Korea', 37.57, 126.98, 'Asia/Seoul'],
    ['Tokyo', 'Japan', 35.68, 139.69, 'Asia/Tokyo'], ['Sydney', 'Australia', -33.87, 151.21, 'Australia/Sydney'], ['Melbourne', 'Australia', -37.81, 144.96, 'Australia/Melbourne'],
    ['Auckland', 'New Zealand', -36.85, 174.76, 'Pacific/Auckland'], ['Honolulu', 'United States', 21.31, -157.86, 'Pacific/Honolulu'], ['Los Angeles', 'United States', 34.05, -118.24, 'America/Los_Angeles'],
    ['San Francisco', 'United States', 37.77, -122.42, 'America/Los_Angeles'], ['Seattle', 'United States', 47.61, -122.33, 'America/Los_Angeles'], ['Vancouver', 'Canada', 49.28, -123.12, 'America/Vancouver'],
    ['Denver', 'United States', 39.74, -104.99, 'America/Denver'], ['Chicago', 'United States', 41.88, -87.63, 'America/Chicago'], ['Mexico City', 'Mexico', 19.43, -99.13, 'America/Mexico_City'],
    ['Toronto', 'Canada', 43.65, -79.38, 'America/Toronto'], ['New York', 'United States', 40.71, -74.01, 'America/New_York'], ['Boston', 'United States', 42.36, -71.06, 'America/New_York'],
    ['Sao Paulo', 'Brazil', -23.55, -46.63, 'America/Sao_Paulo'], ['Buenos Aires', 'Argentina', -34.60, -58.38, 'America/Argentina/Buenos_Aires'],
  ].map(([name, country, lat, lon, tz]) => ({ name, country, lat, lon, tz }));
  const placeByTz = (tz) => PLACES.find((p) => p.tz === tz) || PLACES.find((p) => tz && tz.endsWith('/' + p.name.replace(/ /g, '_')));
  function tzOffset(tz, d) {     // seconds east of UTC
    try {
      const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d);
      const g = (t) => +p.find((x) => x.type === t).value;
      return Math.round((Date.UTC(g('year'), g('month') - 1, g('day'), g('hour') % 24, g('minute'), g('second')) - Math.floor(d.getTime() / 1000) * 1000) / 1000);
    } catch (e) { return 0; }
  }
  const zoneTime = (tz, now) => new Date(now.getTime() + now.getTimezoneOffset() * 60000 + tzOffset(tz, now) * 1000);
  const localZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } };

  // Natural Earth 1:110m land (public domain), from apps/clock/world.svg, simplified to a 360 x 180 grid
  const WORLD = 'M120 170l0 1-6 0 0-1 6 0zM21 170l-2 0-1-1-2 0 1-1 2 0 1 1 1 0 0 1zM135 168l1 1 1 0 0 1-2 0-1 1-8 0 0-1 3 0 2-2 4 0zM59 164l-2 0 1-1 1 1zM81 162l2 0-1 1-1-1-2 1-1-1 3 0zM112 161l0 1-2 0-1 1-1 0 0-1-3 0 1-1 2 0 0-1 1-1 1 0 1 1 0 1 1 0zM121 154l-2 0 0 1-1 0-1 1-1 1-1 0 0 1 0 1 2 0 0 1 1 0 0 1 1 0 0 3-1 1 0 1-2 1-1 0 0 1-2 0-2 0-1 1-3 0-1 1-1 0-1 1-2 0-1-1 0-1 1-1-1 0 0-1 1 0 1-1 1-1 1 0 1-1-1 0-1 0-1 1-1 0 0-1-1-1 1-1-1 0 0-1-1 0 0-1 1 0 0-1-1 0 0-1 1 0 1-1 0-1 1 0 1-1 2 0 2-1 1 0 2-1 2 0 1-1 1 0 1 1 1 0 1 1 1 1zM346 160l0 1-1 1-1 1-1 0-1 1-1 0-1 0 0-1 0-1 1 0 2-1 1-1 1-1 1 0 0 1zM58 159l1 0 0 1-1 0 0 1-1 0-1-1 0-1 1 0 1 0zM73 158l1 1 1 0 0 1-1 0-1 0 0-1 0 0zM349 156l0 1 1 0 1 0 0 1-1 0-1 1-1 0 0-1-1 0 1-1 0-1 1 0zM303 155l1 0 0 1-1 0-1 0 0-1 1 0zM186 154l-1 0 0-1 1 1zM295 155l0 1-1 0-1-1 0-1 1 0 1 1zM307 153l-1 0 0-1 1 1zM297 152l-1 0 0-1 1 1zM273 155l0-1 1-1 1 1-1 1-1 0zM344 151l1 0 0 1 1 1 0 1-1 0-1 1 0 1-1 1-1 0-1 1-1 1-1 0-1 0 0-1 1-1 1 0 1-1 0-1 1 0 1-1 0-1-1 0 1-1 0-1 1 0zM319 150l0 1-1 0-1-1 2 0zM300 150l-1 0 0-1 1 1zM290 152l-1 0 0-1 1-1 1 0 0 1-1 1zM299 147l0 1-1 0 0-1 1 0zM351 147l0 1-1 0 0-1 1 0zM186 147l-1 0 0-1 1 1zM300 146l-1 0 0-1 1 1zM350 145l0 1-1 0 0-1 1 0zM292 145l0 1-1-1 1 0zM288 146l-1 0 0-1 1 1zM301 143l0 1-1 0 0-1 1 0zM285 143l0 1-1 0 0-1 1 0zM330 138l1 1 0 1 1 0 0 1 1 0 0 1 1 1 0 1 0 1 0 1-1 1 0 1-1 1-1 1 0 1-1 0 0 1-1 1-1 0-1 0 0 1-1 0-1 0-1-1-1 0-1-1-1 0-1-1-1 1 0-1-1-1 0-1-1 0 0-1-1 0 0-1-2 1-1 0 0-1-1 0 0-1-2-1-2 1-1 0-2 1-2 0 0 1-1 0-1 0-2 0-1 1-1 0-1-1 0-1 1-1 0-1-1-1 0-1 0-1-1-1 1 0 0-1 0-1 0-1 1-1 0-1 1 0 1-1 1 0 1 0 1-1 1 0 1 0 1-1 1-1 1 0 0-1 1 0 1 1 0-1 1 0 0-1 1 0 1 0 1 1 0-1 1 0 1 1 1 0 1 1 1-1 0-1 1 0 0-1 1 1 1 0 0 1 1 0 1-1 0-1 1 1 1-1 0 1 0 1 1 0 0 1 1 0 0 1 1 0zM237 127l0 1-1 0-1 1-1 0-1 1 0 1-1 0 0-1 1 0 0-1 1-1 1 0 1-1 1 0zM331 132l0 1-1 0-1-1 2 0zM300 126l-1 0 0-1 1 1zM307 126l0 1-1 0 0-1 1 0zM290 125l-1 0 0-1 1 1zM287 125l-1 0 0-1 1 1zM275 123l-1 0 0-1 1 1zM282 122l-1 0 0-1 1 1zM299 121l-1 0 0-1 1 1zM272 121l-1 0 0-1 1 1zM302 120l0 1-1 0 0-1 1 0zM267 121l0 1 1 0 0 1 1 0 0 1 1 0 0 1 1 1-1 0-1-1-1 0-1-1-1-1 0-1-1-1 0-1 1 0 1 1zM307 118l0 1-1 0 0-1 1 0zM292 119l-1 0 0-1 1 1zM299 117l0 1-1 0 0-1 1 0zM259 117l0 1 0 1-1 0 0-1 0-1 1 0zM300 116l-1 0 0-1 1 1zM296 115l-1 0 0-1 1 1zM280 114l1 1-1 0-1-1 1 0zM290 113l-1 0 0-1 1 1zM294 114l-1 0 0-1 1 0 0 1zM279 112l-1 0 0-1 1 1zM300 111l0 1-1 0 0-1 1 0zM270 112l-1 0 0-1 1 0 0 1zM296 111l0 1-1-1 0-1 1 1zM280 110l1 1-1 1-1-1 1-1zM280 107l0 1-1 0 0-1 1 0zM297 106l0 1-1 0 0-1 1 0zM275 106l1 1 0 1-1 0 0 1-1 0-1-1 0-1 1 0 0-1 1 0zM290 105l-1 0 0-1 1 1zM296 104l1 1-1 1-1 0 0-1 1-1zM294 102l1 1-1 1 0 1-1 0 0-1 1-1 0-1zM267 102l0 1-1 0 0-1 1 0zM297 99l0 1-1 0 0-1 1 0zM285 98l0 1 1 0 0 1-1 1-1 0 0-1-1 0 0-1 1 0 1-1zM268 97l0 1-1 0 0-1 1 0zM263 96l0 1-1 0 0-1 1 0zM296 95l1 1-1 1-1 0 0-1 1-1zM285 95l0 1-1 0 0-1 1 0zM292 94l0 1-1 0 0-1 1 0zM282 93l1 1-1 0-1-1 1 0zM277 93l0 1-1 0 0-1 1 0zM98 93l0 1-1 0 0-1 1 0zM290 92l-1 0 0-1 1 1zM281 92l-1 0 0-1 1 1zM87 89l1 1-1 0-1-1 1 0zM95 89l-1 0 0-1 1 1zM278 88l0 1-1 0 0-1 1 0zM89 87l1 1-1 0-1-1 1 0zM292 87l-1 0 0-1 1 1zM84 87l-1 0 0-1 1 0 0 1zM291 85l0 1-1 0 0-1 1 0zM294 84l0 1-1 0 0-1 1 0zM293 81l0 1-1 0 0-1 1 0zM241 76l0 1-1 0 0-1 1 0zM296 75l0 1-1 0 0-1 1 0zM319 73l0 1-1 1-1 0 0-1 1-1 1 0zM313 71l0 1-1 0 0-1 1 0zM183 64l0 1-1 0 0-1 1 0zM180 63l0 1-1 0 0-1 1 0zM337 58l0 1-1 0 0-1 1 0zM305 55l1 1 1 1-1 0 0 1-1 1-1 0 0 1-1 0 0 1-1 0 0 1-1 1-1 0 0-1 1-1 0-1 1 0 1-1 1-1 0-1 1 0 0-1zM311 52l0 1-1 0 0-1 1 0zM311 49l0 1 0 1-1 0 0-1 1-1zM160 48l1 1 0 1-1 0-1 0 0-1 0-1 1 0zM127 37l1 0 0 1-1 0 0-1zM177 34l0 1 1 0-1 0 0 1-1 0-1 0-1 1-1 0 0 1-1 0-1 0 0 1-1 0-1 0 0-1 1 0 0-1 0-1 1 0 1-1 1 0 1-1 1 0 1 0 0 1zM183 34l1 1 1 0-1 1-1 0-1 0-1 1-1 0-1 0 0-1 1-1 1 0 1 0 1-1zM172 30l1 1-1 0 0 1-1 0-1 0 0-1 1 0 1-1zM210 27l0 1-1 0 0-1 1 0zM88 24l1 1 2 0 0 1-2 1-2 0-1 0-1-1 0-1 1 0 1-1 1 0zM129 22l1 0 1 1 1 0 0 1 1 0 1 1 1 0 1 0 1 1 1 0 0 1 1 0 0 1-1 0-1 0-1 1-1 0 0 1-1 0 0 1-1 0-1 1-1 0 0 1-1 1-1 1-1 1-1 1 0 1-1 0 0 1-1 0-1 0-1 0-1-1 0-1-1-1 0-1 0-1-1-1 0-1-1-1 0-1-1-1 0-1-1 0-1-1 0-1 1 0 0-1 1 0 1-1 1 0 1-1 1 0 1-1 1 0 1 0 1 0 1-1 1 0 1 0 1-1 1 0 1 0 1-1 1 0zM103 21l0 1-1 0 0-1 1 0zM113 18l0 1 1 0-1 1-1 0-1 0 0-1 1-1 1 0zM96 18l1 1-1 0 0 1-1 0 0-1 1-1zM108 19l1 0 0 1-1 1-1 0-1-1 1-1 1 0zM102 18l1 0 0 1 1 0-1 1-1 0-1 0 0-1 1-1zM201 17l0 1-1 0 0-1 1 0zM187 17l0 1-1 0 0-1 1 0zM79 16l1 1-1 0 0 1-1 0 0 1 1 0 0 1-1 0-1 0 0-1-1 0 0-1 1-1 2 0zM183 17l-1 0 0-1 1 1zM119 15l1 1 1 0-1 1-1 0-1 0 0-1 1-1zM226 13l1 0 1 1-1 0-1 0-1 0 0-1 1 0zM217 12l1 1-1 0-1 0 0-1 1 0zM229 12l0 1-1 0 0-1 1 0zM127 14l-1 0 0-1 0-1 1 0 0 2zM121 11l0 1 1 0 0 1-1 0-1 0 0-1 1-1zM138 9l1 1 1 0 1 1-1 0 0 1-1 0-1 0 0-1-1 0 0-1 1-1zM186 9l0 1-1 0 0-1 1 0zM187 8l1 0 0 1-1 0 0-1zM101 10l-1 0 0-1 1 0 0 1zM106 7l1 1 1 0 0 1-1 0-1 1-1 0-1 0 0-1 1 0 0-1 1-1zM101 6l1 1-1 0-1 0 0-1 1 0zM200 6l1 1 1 0-1 1-2 0-1 0-1 0 0-1 1 0 2-1zM117 5l1 1 2 0 0 1-1 0-1 1-1 0-1-1-1 0 0-1 1 0 1-1zM146 2l3 0 2 0 2 1 2 0 1 1-1 1 0 1-2 0 0 1-1 1-1 0 0 1 0 1-1 0 0 1-1 0-1 1-2 0 0 1-1 0-1 1-1 0 0 1-1 1-1 1 0 1-1 0 0 1-1 0-1 0 0-1-1 0 0-1-1-1 0-1-1-1 0-1-1-1 0-1 1-1-1-1 0-1-1 0 0-1-1 0 1-1-2 0 0-1 1 0 1-1 2 0 1-1 2 0 1 0 1-1zM104 3l1 0 1 1 1 0 0 1 1 0-1 0-1 1-1 0 0-1-1 0 0-1-1 0 1-1zM155 6l-1 0 0-1 1 0 0 1zM113 3l1 0 1 1-1 0-1 0 0-1zM263 5l1 0 1 0-1 1-1 0 0-1zM94 4l2 0 1 0 0 1 1 0 1 0 0 1-1 0-1 0 0 1-1 0 0 1-1 0-1 0 0-1-1 0 0-1 1 0 0-1 0-1zM70 39l1 0 1 0 1 1 1 0 0 1 0 1 1 1 0 1 1 0 0 1 1 0 0 1 2 1 1 0 0 1 1 0 1 1 1 0 0 1 1 0 1 1 2 0 1 0 0-1 0-1 1 0 0-1 1-1 0-1 1-1 1 0 1-1 1 0 0-1 1 0 0-1 1 0 1 0 1 0 1 0 1 0 0 1 1 0 0 1 1 0 0 1-1 1-1 1-1 0 0 1-1 0 0 1-1 0 0 1 1 1 0 1 1 0 0 1 1 0 0 1 1 0 1 1 1 1-1 1-1 0-1 1 0 1 1 0 0 1 1 0 0-1 1-1 1 0 1-1 1 0 1-1 1 0 1-1 0-1-1-1 0-1 1 0 1 0 0 1 1 0 1 0 0 1 1 0 0 1-1 0-1 1-1 0-1 1-1 0-1 0 0 1-1 0-1 1-2 1-1 0-1 1-1 0 0 1-1 1-1 1 0 1 0 1-1 0 0 1-1 0-1 1-1 0 0 1-1 0 0 1 0 1-1 0 0 1-1 0 0 1-1 0 0 1-1 1 0 1 0 1 0 1 0 1-1 0-1 1-1 0 0-1 0-1-1-1 0-1-1 0-1 0-1 1 0 1-1 0-1 0-1 0-1 1 0 1-1 0-1 0-1 0 0 1-1 0 0 1-1 0 0 1 0 1 0 1 0 1-1 0-1-1-1 0 0-1-1 0-1 0 0-1-1-1-1 0-1 0-1 0 0-1-1-1 0-1-1 0 0-1-1 0 0-1-1-1-1 0 0-1-1-1 0-1-1 0-1-1-1 0 0-1-1-1 0-1-1-1 0-1-1-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0-1-1-1-1-1 0-1-1-1 0 0-1-1 0-1-1-2 0-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1-1 1-1 0-1 0-1 0-1-1 0-1-1-1 0-1-1-1-1 0-1-1-1 0-1 1 1 0 1 1 0 0 1 1 1 1 0 0-1 0-1-1-1 0-1-1 0 0-1-1-1 0-1-1-1 0-1 1 0 1-1 0 0-1-1-1 0 0-1 1 0 0-1 1 0 0 1 1 0 1 1 1 0 0 1 1 0 1 1 1 0 0 1 1 0 0 1 1 0 1 0 0 1 1 1 1 0 1 0 1 1 1 0 0 1 1 0 1 0 1 0 0 1 1 0 1 0 1 1 0-1 1 0 1 0 1 0 0-1 1 0 1 1 1 0 0-1 1 0 0-1 1 0 1 0 1 0 0-1 1 0 0-1 1 0 1-1 1 0 1 0 1 0 0-1 1 0 1 0 1 0zM194 44l1 1 1 1 0 1 1 1-1 0 0 1-1 1 0 1-1 0 0 1-1 0-1 1 0 1-1 1-1 0-1 1 0 1-1 1 0 1-1 0 1 1 1 1 0 1 1 0 0 1 1 0 1 1 1 0 1 1 1 0 0 1 1 1 0 1 1 0 0 1 1 0 1 1 1 0 0 1 1 0 1 1 1 1 1 0 1 1 1 0 1 1 0 1 0 1 1 0 0 1 1 0 0 1-1 0 0 1 0 1-1 1 0 1-1 0 0 1 0 1-1 0 0 1-1 1 0 1 0 1-1 0 0 1-1 1 0 1-1 0-1 1-1 0-1 1-1 0 0 1-1 0 0 1-1 0 0 1-1 1 0 1-1 0-1 0 0 1-1 0-1 0 0-1-1 0-1-1 0-1-1-1 0-1-1-1 0-1-1-1 0-1 1-1-1-1 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1-1 0-1 0-1-1-1 0-1 1-1 1-1 0-1 1-1 0-1-1-1 0-1 1-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0-1 0-1 0 0 1-1 0 0 1-1 0-1 0-1-1-1 0-1 0 0-1-1 0-1 0-1-1-1 0 0-1-1 0-1-1 0-1-1-1 0-1-1 0 0-1-1-1 0-1 0-1 1-1 0-1 0-1 0-1 0-1 1-1 0-1 1-1 1-1 1 0 1 0 0-1 1 0 0-1 1-1 0-1 1 0 1-1 1 0 1 0 1 0 1 0 1 0 1 0 0-1 1 0 1 0 1 1 1 0 1 0 0 1 1 0 1 0 1-1 1 0 1 0 1 0 1 0 0-1 1 0 0 1 1 0 1-1 0-1 0-1 1 0 0-1 1 0 1-1 1 0 0-1 1 0 0-1 1 0 1 0 1 0 1 0 1 0 1 0 0 1 1 0 1 0 1 0zM237 15l2 0 2 0 2 0 1 0 2 0 1 1 2 0 1 0 1 0 1 0 1 1 1 0 2 0 1 0 1 1 1 0 1 0 2 0 2 0 1 0 1 1 1 0 2 0 1 0 2 1 1 0 2 0 1 0 1 1 1 0 2 0 1 0 1 0 1 1 1 0 1 1 1 0 0 1-1 0-1 0-1 0 0 1-1 0 1 1 0 1-1 0-1-1-1 0 0 1-1 0-1 1-1 0-1 1 0 1 0 1-1 0 0 1-1 0 0 1-1-1-1 0 0-1 0-1-1 0 0-1-1 0 0 1-1 0-1 1 0 1-1 0 0 1 1 0 0 1-1 1 0 1 1 0 0 1-1 1-1 1-1 0-1 1 0 1-1 0 0 1-1 1 0 1-1 0-1 1 0 1-1 0-1 0 0-1 1-1-1 0 0-1 1-1-1 0 0-1-1 1-1 0 0 1-1 0-1 1-1 0 0 1-1 0-1 1 0 1-1 0 0 1 0 1-1 0 0 1-1 1 0 1-1 0 0 1-1 0 0 1-1 0 0 1-1 1 0 1-1 0 0 1-1 0-1 0 0 1-1 0-1 0 0 1-1 0-1 1 0 1-1 0 0 1-1 1-1 1 0 1-1 0 0 1-1 0-1 1-1 0 0 1-1 0-1 0 0 1-1 0 0 1-1 1 0 1-1 0-1 1 0 1-1 0 0 1-1 0-1 0-1 0 0-1-1 0-1 0-1 0 0 1-1-1-1 0 0-1-1 1-1 0-1 0 0-1-1 0 0 1-1 0 0 1-1 0-1 0 0 1-1 1 0 1-1 1 0 1-1 0-1 1 0 1-1 0-1 1 0 1-1 1-1 0 0 1-1 0 0 1-1 0-1 0 0-1-1 0-1-1 0-1-1 0 0-1-1 0-1 0-1-1 0-1-1 0 0-1-1 0 0-1 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1-1 0-1-1 0-1-1 0-1 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1-1 0 0-1 0-1-1 0 0-1-1 0-1-1 0-1-1 0 0-1-1 0-1 1 0-1-1 0 0-1-1 0-1 0 0-1 1-1 1 0 0-1 1 0 1 0 1 1 1 0 0 1 1 0 1 0 1 0 1 0 0 1 1 0 1 0 1 0 1 0 1-1 1 0 0-1 0-1 1 0 0-1 1 0 1 0 1 0 0-1 1-1 1 0 0-1-1-1 0-1 1 0 1 0 0-1 1 0 0-1 1 0 1-1 1 0 1 0 1 0 0-1 1 0 1-1 1 0 0-1 1 0 1 0 0-1 1 0 1-1 1 0 1-1 0-1 1 0 0-1 1 0 0-1 1-1 0-1 1 0 1-1 1 0 0-1 1 0 1-1 1 0 1 0 1 0 1-1 1 0 1 0 1 0 1-1 1 0 1-1 1 0 1 0 1 0 1-1 1 0 1 0 1 0 1 0 1 0 1-1 1 0 1 0 1 0 1 0 1 0 1 0 1-1 2 0 1 0 1 0 2 0 1 0 2 0z';

  // Breeze decoration buttons (minimise = chevron down, maximise = chevron up, restore = diamond, close = cross)
  const BZ = {
    min: '<svg class="ro-bz" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 7l4.5 4.5L13.5 7"/></svg>',
    max: '<svg class="ro-bz ro-bz-max" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 11L9 6.5l4.5 4.5"/></svg><svg class="ro-bz ro-bz-restore" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 4.5L13.5 9 9 13.5 4.5 9z"/></svg>',
    close: '<svg class="ro-bz" viewBox="0 0 18 18" aria-hidden="true"><path d="M5 5l8 8M13 5l-8 8"/></svg>',
  };
  function decorate(win) {
    if (!win || !win.el || win.el.dataset.roKwin) return;
    win.el.dataset.roKwin = '1'; win.el.classList.add('ro-kwin');
    $$('.rv-wc', win.el).forEach((b) => { const k = b.dataset.wc; if (BZ[k]) { b.innerHTML = BZ[k]; b.title = { min: 'Minimize', max: 'Maximize', close: 'Close' }[k]; } });
  }

  // ------------------------------------------------------------------ text grid (riven-ascii, btop)
  // a grid of (char, colour) cells drawn as one HTML string per frame (Canvas in usr/bin/riven-ascii)
  class Grid {
    constructor(w, h) { this.w = Math.max(1, w); this.h = Math.max(1, h); this.c = []; for (let i = 0; i < this.w * this.h; i++) this.c.push([' ', '']); }
    put(x, y, ch, col) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.c[y * this.w + x] = [ch, col || '']; }
    text(x, y, s, col) { for (let i = 0; i < s.length; i++) this.put(x + i, y, s[i], col); }
    html() {
      let o = '';
      for (let y = 0; y < this.h; y++) {
        let cur = null, run = '';
        const flush = () => { if (run) o += cur ? `<span class="ro-c-${cur}">${esc(run)}</span>` : esc(run); run = ''; };
        for (let x = 0; x < this.w; x++) { const [ch, col] = this.c[y * this.w + x]; if (col !== cur) { flush(); cur = col; } run += ch; }
        flush(); if (y < this.h - 1) o += '\n';
      }
      return o;
    }
  }
  // the three riven-ascii animations, ported 1:1
  function drawFan(cv, t) {
    const rMax = Math.max(2, Math.min((cv.h - 1) / 2, (cv.w - 2) / 4)), cx = Math.floor((cv.w - 1) / 2), cy = Math.floor((cv.h - 1) / 2), phase = t * 0.55;
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) {
      const dx = (x - cx) / 2, dy = y - cy, r = Math.hypot(dx, dy);
      if (r > rMax + 0.5) continue;
      if (r < 0.4) { cv.put(x, y, '◉', 'hi'); continue; }
      if (Math.abs(r - rMax) < 0.5) { cv.put(x, y, (x + y) % 2 ? '•' : '·', 'vio'); continue; }
      if (r > rMax - 0.6) continue;
      const a = Math.atan2(dy, dx) - phase + r * 0.18, pos = (((a * 3) / (2 * Math.PI)) % 1 + 1) % 1;
      if (pos < 0.30) { const edge = pos < 0.06 || pos > 0.24; cv.put(x, y, edge ? '▒' : '█', edge ? 'vio' : 'lav'); }
      else if ((x * 7 + y * 3) % 11 === 0) cv.put(x, y, '·', 'deep');
    }
  }
  const lineChar = (angle) => { const a = (((angle * 180) / Math.PI) % 180 + 180) % 180; return a < 22.5 || a >= 157.5 ? '─' : a < 67.5 ? '╲' : a < 112.5 ? '│' : '╱'; };
  function drawWindmill(cv, t) {
    const ground = cv.h - 1, size = Math.max(3, Math.min(Math.floor(cv.h / 2), Math.floor((cv.w - 2) / 5), 7));
    const hx = Math.floor(cv.w / 2), hy = Math.max(size, ground - size - 3);
    for (let x = 0; x < cv.w; x++) { cv.put(x, ground, '▔', 'dim'); if ((x * 5) % 7 === 0) cv.put(x, ground - 1, ',', 'deep'); }
    for (let i = 0, y = hy + 1; y < ground; i++, y++) { const half = 1 + Math.floor(i / 3); cv.put(hx - half, y, '╱', 'vio'); cv.put(hx + half, y, '╲', 'vio'); if (y === ground - 2) cv.put(hx, y, '▮', 'lav'); }
    cv.put(hx, hy + 1, '▔', 'vio');
    const phase = t * 0.35;
    for (let k = 0; k < 4; k++) {
      const a = phase + (k * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a), ch = lineChar(a), n = size * 2;
      for (let s = 1; s <= n; s++) { const f = s / 2, x = hx + ca * f * 2, y = hy + sa * f; cv.put(x, y, ch, 'lav'); if (s > Math.floor(n / 3)) cv.put(x - sa * 2, y + ca, s % 2 ? '░' : '▒', 'vio'); }
    }
    cv.put(hx, hy, '✱', 'hi');
  }
  function drawRain(cv, t, st) {
    const ground = cv.h - 1, drops = st.drops || (st.drops = []), splashes = st.splashes || (st.splashes = []), want = Math.max(4, Math.floor((cv.w * cv.h) / 28));
    while (drops.length < want) drops.push([Math.random() * (cv.w - 1), -Math.random() * cv.h, [0, 1, 1, 2][Math.floor(Math.random() * 4)]]);
    drops.length = want;
    for (let x = 0; x < cv.w; x++) cv.put(x, ground, '▁', 'dim');
    const alive = [];
    splashes.forEach(([sx, sy, age]) => { if (age < 3) { cv.put(sx, ground - 1, age < 2 ? '·˙\''[age] : '˙', age === 0 ? 'lav' : 'vio'); if (age === 0) { cv.put(sx - 1, ground - 1, '\'', 'deep'); cv.put(sx + 1, ground - 1, '\'', 'deep'); } alive.push([sx, sy, age + 1]); } });
    st.splashes = alive;
    drops.forEach((d) => {
      const speed = [0.45, 0.8, 1.2][d[2]], cols = [['deep', 'deep'], ['vio', 'deep'], ['hi', 'lav']][d[2]];
      d[1] += speed;
      if (d[1] >= ground - 1) { if (d[2] > 0) st.splashes.push([d[0], ground - 1, 0]); d[0] = Math.random() * (cv.w - 1); d[1] = -Math.random() * 4; return; }
      cv.put(d[0], d[1], d[2] === 2 ? '│' : '╎', cols[0]); if (d[2] > 0) cv.put(d[0], d[1] - 1, d[2] === 2 ? '╎' : '\'', cols[1]);
    });
  }
  const ANIMS = { fan: drawFan, windmill: drawWindmill, rain: drawRain }, ANIM_NAMES = ['fan', 'windmill', 'rain'];
  // one riven-ascii frame; with box: thin outline, name on top, " q quit · n next " at the bottom
  function asciiFrame(name, t, st, cols, rows, box) {
    box = box && cols >= 24 && rows >= 9;
    const cv = new Grid(box ? cols - 2 : cols, box ? rows - 2 : rows); ANIMS[name](cv, t, st);
    if (!box) return cv.html();
    const inner = cv.html().split('\n'), lav = (s) => `<span class="ro-c-lav">${s}</span>`;
    const foot = ' q quit · n next ', top = lav('┌─ ') + `<span class="ro-c-txt">${name}</span>` + lav(' ' + '─'.repeat(Math.max(0, cols - 5 - name.length)) + '┐');
    const bottom = lav('└' + '─'.repeat(Math.max(0, cols - 2 - foot.length))) + `<span class="ro-c-dim">${foot}</span>` + lav('┘');
    return [top].concat(inner.map((l) => lav('│') + l + lav('│')), [bottom]).join('\n');
  }

  // ------------------------------------------------------------------ fastfetch (usr/share/riven/terminal/fastfetch.jsonc)
  const LOGO = ['1███████████████▄', '1█████████████████▄', '1█████        ▀█████', '2█████▄▄▄▄▄▄▄▄▄█████', '2██████████████▀▀▀', '2████████▀▀▀ ▄▄██', '3███▀▀      ▀█████', '3 ▄▄▄█       ▀█████', '4█████        █████▄', '4█████         █████▄'];
  function fastfetch(term) {
    const S = R.sys, up = S.uptime || 0, h = Math.floor(up / 3600), m = Math.floor((up % 3600) / 60);
    const memT = (S.memTotal || 32) * 0.977, memU = Math.min(memT, S.mem || 11), pct = Math.round((memU / memT) * 100);
    const bar = (p) => { const n = Math.max(1, Math.round((p / 100) * 12)); return `<span class="ro-ff-bar${p > 80 ? ' r' : p > 50 ? ' y' : ''}">${'━'.repeat(n)}</span>${'─'.repeat(12 - n)}`; };
    const K = (k, v) => `<span class="ro-ff-k">${k.padEnd(10)}</span> ${v}`;
    const blocks = (from) => Array.from({ length: 8 }, (_, i) => `<span class="ro-k-c${from + i}">███</span>`).join('');
    const info = [
      `<span class="ro-ff-k">${esc(user())}</span><span class="ro-k-c8">@</span>${esc(host())}`,
      `<span class="ro-ff-sep">${'━'.repeat(35)}</span>`,
      K('system', 'RIVEN Linux 1.0 x86_64'), K('kernel', 'Linux 6.18.59-riven1'), K('uptime', `${h} hour${h === 1 ? '' : 's'}, ${m} min${m === 1 ? '' : 's'}`),
      K('packages', '2104 (dpkg), 6 (flatpak)'), K('shell', 'bash 5.2.37'), K('desktop', 'RIVEN Shell · KWin'), K('terminal', term || 'konsole 24.12.3'),
      K('cpu', 'AMD Ryzen 7 7800X3D (16) @ 5.05 GHz'), K('gpu', 'NVIDIA GeForce RTX 4070 [Discrete]'),
      K('memory', `${bar(pct)} ${memU.toFixed(2)} GiB / ${memT.toFixed(2)} GiB (${pct}%)`), K('disk', `412.60 GiB / 1.82 TiB  ${bar(22)}`),
      '', blocks(0), blocks(8),
    ];
    const logo = LOGO.map((l) => `<span class="ro-ff-l${l[0]}">${l.slice(1)}</span>`).join('\n');
    return `<div class="ro-ff"><pre class="ro-ff-logo">\n${logo}</pre><pre class="ro-ff-info">${info.join('\n')}</pre></div>`;
  }

  // ------------------------------------------------------------------ the RIVEN bash session (Konsole, Neon Terminal)
  let splashShown = false;
  const COMMANDS = ['help', 'fastfetch', 'ls', 'cd', 'pwd', 'cat', 'echo', 'clear', 'whoami', 'hostname', 'uname', 'date', 'history', 'mkdir', 'touch', 'sleep', 'exit', 'riven-ascii', 'riven-rice', 'btop', 'dolphin', 'kwrite', 'librewolf', 'sudo', 'apt', 'true', 'false'];
  const HELP = [
    '<b>A few commands work in this preview:</b>',
    '  <span class="ro-k-c5">fastfetch</span>                         system info (the welcome splash)',
    '  <span class="ro-k-c5">ls</span>, <span class="ro-k-c5">cd</span>, <span class="ro-k-c5">pwd</span>, <span class="ro-k-c5">cat</span>                   look around your files',
    '  <span class="ro-k-c5">riven-ascii</span> [fan|windmill|rain]    small animations (q quits, n next)',
    '  <span class="ro-k-c5">riven-rice</span>                        Neon Terminal: tiled info, monitor, sound bars',
    '  <span class="ro-k-c5">dolphin</span>, <span class="ro-k-c5">kwrite</span> <i>file</i>, <span class="ro-k-c5">librewolf</span>     open an app',
    '  <span class="ro-k-c5">clear</span> (Ctrl+L), <span class="ro-k-c5">history</span>, <span class="ro-k-c5">exit</span>',
    'Ctrl+Shift+T opens a new tab. Nothing here runs on your computer.',
  ].join('\n');

  function Shell(o) {
    const el = R.el('<div class="ro-k-view" tabindex="0"><div class="ro-k-out"></div><div class="ro-k-in"></div><pre class="ro-k-alt"></pre></div>');
    const out = $('.ro-k-out', el), line = $('.ro-k-in', el), alt = $('.ro-k-alt', el);
    const s = { el, cwd: o.cwd || R.fs.home, buf: '', at: 0, hist: [], hi: 0, code: 0, time: '', busy: false, app: null, timers: [] };
    const short = () => {
      let p = s.cwd; if (p === R.fs.home) return '~'; if (p.startsWith(R.fs.home + '/')) p = '~' + p.slice(R.fs.home.length);
      const parts = p.split('/'); return parts.length - 1 > 3 ? '…/' + parts.slice(-2).join('/') : p;
    };
    s.title = () => (s.cwd === R.fs.home ? '~' : R.fs.base(s.cwd) || '/');
    const branch = () => (s.cwd.startsWith(R.fs.home + '/Projects/riven-shell') ? 'main' : '');
    // the segmented prompt from bashrc _riven_prompt: who · dir · ⎇ branch · ✗ code · time, then a Lavender ›
    const prompt = () => `<span class="ro-pr ro-pr-id"> ${esc(user())} </span><span class="ro-pr ro-pr-dir"> ${esc(short())} </span>` +
      (branch() ? `<span class="ro-pr ro-pr-git"> ⎇ ${branch()} </span>` : '') + (s.code ? `<span class="ro-pr ro-pr-err"> ✗ ${s.code} </span>` : '') +
      (s.time ? `<span class="ro-pr ro-pr-time"> ${s.time} </span>` : '') + ' <span class="ro-pr-mark">›</span> ';
    const cols = () => Math.max(20, Math.floor((el.clientWidth - 24) / CELL.w));
    const rows = () => Math.max(6, Math.floor((el.clientHeight - 24) / CELL.h));
    s.draw = () => {
      if (s.busy) { line.innerHTML = ''; return; }
      const b = s.buf, a = s.at;
      line.innerHTML = prompt() + esc(b.slice(0, a)) + `<span class="ro-k-cur">${esc(b[a] || ' ')}</span>` + esc(b.slice(a + 1));
      el.scrollTop = el.scrollHeight;
    };
    const print = (html) => { out.insertAdjacentHTML('beforeend', `<div class="ro-k-row">${html}</div>`); };
    s.print = print;
    const kindCls = (name, node) => { if (node.type === 'dir') return 'ro-ls-dir'; const k = R.fs.kind(name, node); return { image: 'ro-ls-img', video: 'ro-ls-img', archive: 'ro-ls-arc', audio: 'ro-ls-aud' }[k] || (/\.(sh|AppImage)$/.test(name) ? 'ro-ls-exe' : ''); };
    function ls(args) {
      const flags = args.filter((a) => a.startsWith('-')).join(''), paths = args.filter((a) => !a.startsWith('-'));
      const p = R.fs.resolve(s.cwd, paths[0] || '.'), n = R.fs.get(p);
      if (!n) return { out: `ls: cannot access '${esc(paths[0])}': No such file or directory`, code: 2 };
      if (n.type !== 'dir') return { out: esc(paths[0]) };
      const items = R.fs.list(p, flags.includes('a')) || [];
      if (flags.includes('l')) {
        const rowsL = items.map((it) => { const d = new Date(it.node.mtime || Date.now()), sz = it.node.type === 'dir' ? 0 : R.fs.size(it.node);
          return `${it.node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'} 1 ${user()} ${user()} ${String(sz).padStart(10)} ${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${two(d.getHours())}:${two(d.getMinutes())} <span class="${kindCls(it.name, it.node)}">${esc(it.name)}</span>`; });
        return { out: [`total ${items.length * 4}`].concat(rowsL).join('\n') };
      }
      if (!items.length) return { out: '' };
      const w = Math.max(...items.map((i) => i.name.length)) + 2, per = Math.max(1, Math.floor(cols() / w)), nRows = Math.ceil(items.length / per);
      const lines = []; for (let r = 0; r < nRows; r++) { let l = ''; for (let c = 0; c < per; c++) { const it = items[c * nRows + r]; if (!it) continue; l += `<span class="${kindCls(it.name, it.node)}">${esc(it.name)}</span>` + ' '.repeat(w - it.name.length); } lines.push(l.replace(/\s+$/, '')); }
      return { out: lines.join('\n') };
    }
    function run(cmdline) {
      const words = (cmdline.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((w) => w.replace(/^["']|["']$/g, ''));
      const cmd = words[0], args = words.slice(1);
      switch (cmd) {
        case undefined: return { code: s.code, keep: true };
        case 'help': return { out: HELP };
        case 'fastfetch': case 'neofetch': if (cmd === 'neofetch') return { out: 'bash: neofetch: command not found', code: 127 }; return { out: fastfetch(o.term) };
        case 'ls': case 'll': return ls(cmd === 'll' ? ['-la'].concat(args) : args);
        case 'cd': { const p = R.fs.resolve(s.cwd, args[0] || '~'), n = R.fs.get(p); if (!n) return { out: `bash: cd: ${esc(args[0])}: No such file or directory`, code: 1 }; if (n.type !== 'dir') return { out: `bash: cd: ${esc(args[0])}: Not a directory`, code: 1 }; s.cwd = p; o.onTitle && o.onTitle(); return {}; }
        case 'pwd': return { out: esc(s.cwd) };
        case 'cat': { if (!args[0]) return { out: '' }; const p = R.fs.resolve(s.cwd, args[0]), n = R.fs.get(p); if (!n) return { out: `cat: ${esc(args[0])}: No such file or directory`, code: 1 }; if (n.type === 'dir') return { out: `cat: ${esc(args[0])}: Is a directory`, code: 1 }; return { out: esc((n.content || '').replace(/\n$/, '')) || '' }; }
        case 'echo': return { out: esc(args.join(' ').replace(/\$USER/g, user()).replace(/\$HOME/g, R.fs.home)) };
        case 'whoami': return { out: user() };
        case 'hostname': return { out: host() };
        case 'uname': return { out: args.includes('-a') ? `Linux ${host()} 6.18.59-riven1 #1 SMP PREEMPT_DYNAMIC RIVEN 6.18.59-1 (2026-11-28) x86_64 GNU/Linux` : 'Linux' };
        case 'date': { const d = new Date(); return { out: `${DAYS[d.getDay()].slice(0, 3)} ${MON[d.getMonth()]} ${String(d.getDate()).padStart(2)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())} ${Intl.DateTimeFormat('en', { timeZoneName: 'short' }).formatToParts(d).find((x) => x.type === 'timeZoneName').value} ${d.getFullYear()}` }; }
        case 'history': return { out: s.hist.map((h, i) => `${String(i + 1).padStart(5)}  ${esc(h)}`).join('\n') };
        case 'mkdir': if (!args[0]) return { out: 'mkdir: missing operand', code: 1 }; return R.fs.mkdir(R.fs.resolve(s.cwd, args[0])) ? {} : { out: `mkdir: cannot create directory '${esc(args[0])}': File exists`, code: 1 };
        case 'touch': if (args[0] && !R.fs.get(R.fs.resolve(s.cwd, args[0]))) R.fs.write(R.fs.resolve(s.cwd, args[0]), ''); return {};
        case 'true': return {};
        case 'false': return { code: 1 };
        case 'clear': out.innerHTML = ''; return { quiet: true };
        case 'exit': o.onExit && o.onExit(); return { quiet: true };
        case 'riven-ascii': {
          let name = null, cycle = null, box = true;
          for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--no-box') box = false; else if (a === '--cycle') cycle = Math.max(0, +args[++i] || 0); else if (ANIM_NAMES.includes(a)) name = a; else if (a === '-h' || a === '--help') return { out: 'riven-ascii: small looping terminal animations in RIVEN colours (a fan, a windmill, rain).\n\n  riven-ascii              play them all, a new one every 15 seconds\n  riven-ascii fan          play one: fan, windmill or rain\n  riven-ascii --cycle N    change animation every N seconds (0 = never; with a name: start there)\n  riven-ascii --no-box     no outline (for a tiled pane that already has one)\n\nKeys: q or Esc quits (Ctrl+C too), n / Space next, p previous, 1-3 pick one.' }; else return { out: `riven-ascii: unknown choice '${esc(a)}' (fan, windmill or rain)`, code: 2 }; }
          startAscii(name, cycle, box); return { async: true };
        }
        case 'riven-rice': case 'btop': R.wm.open('neonterm', { forceNew: true }); return {};
        case 'dolphin': R.wm.open('files', { args: { path: R.fs.resolve(s.cwd, args[0] || '.') } }); return {};
        case 'kwrite': case 'kate': { const p = args[0] ? R.fs.resolve(s.cwd, args[0]) : null; R.wm.open('editor', { forceNew: true, args: p ? { path: p } : {} }); return {}; }
        case 'librewolf': R.wm.open('browser'); return {};
        case 'sudo': case 'apt': case 'apt-get': case 'flatpak': case 'pkexec':
          R.sim('The preview does not install or change software. On RIVEN, the Store and Update Center do this.');
          return { out: cmd === 'sudo' ? `[sudo] password for ${user()}: <span class="ro-k-c8">(this preview does not run sudo)</span>` : `<span class="ro-k-c8">${cmd}: not available in this preview</span>`, code: 1 };
        case 'sleep': { const n = Math.min(10, Math.max(0, parseFloat(args[0]) || 0)); s.busy = true; s.draw(); const t0 = Date.now(); const t = setTimeout(() => finish({ code: 0 }, Date.now() - t0), n * 1000); s.timers.push(t); s.cancel = () => { clearTimeout(t); finish({ code: 130 }, Date.now() - t0); }; return { async: true }; }
        default: return { out: `bash: ${esc(cmd)}: command not found`, code: 127 };
      }
    }
    function finish(r, ms) {
      s.busy = false; s.cancel = null; s.code = r.code || 0;
      s.time = ms >= 2000 ? (ms >= 60000 ? `${Math.floor(ms / 60000)}m ${Math.floor(ms / 1000) % 60}s` : `${Math.floor(ms / 1000)}.${Math.floor((ms % 1000) / 100)}s`) : '';
      s.draw();
    }
    s.exec = (cmdline, silentEcho) => {
      if (!silentEcho) print(prompt() + esc(cmdline));
      if (cmdline.trim()) { s.hist.push(cmdline); } s.hi = s.hist.length;
      s.time = '';
      const r = run(cmdline.trim());
      if (r.async) return;
      if (r.out != null && r.out !== '') print(r.out);
      if (!r.keep) s.code = r.code || 0;
      s.draw();
    };
    // riven-ascii: alternate screen, 15 frames a second
    function startAscii(name, cycle, box) {
      let idx = name ? ANIM_NAMES.indexOf(name) : 0, t = 0, st = {}, switched = Date.now(), size = '';
      cycle = cycle == null ? (name ? 0 : 15) : cycle;
      s.busy = true; s.draw(); el.classList.add('ro-k-alton');
      const tick = setInterval(() => {
        if (!document.body.contains(el)) return stop();
        const c = cols(), r = rows(), key = c + 'x' + r; if (key !== size) { size = key; st = {}; }
        alt.innerHTML = asciiFrame(ANIM_NAMES[idx], t++, st, c, r, box);
        if (cycle && Date.now() - switched > cycle * 1000) go(1);
      }, 1000 / 15);
      const go = (d) => { idx = (idx + d + 3) % 3; st = {}; t = 0; switched = Date.now(); };
      const stop = () => { clearInterval(tick); s.app = null; alt.innerHTML = ''; el.classList.remove('ro-k-alton'); s.busy = false; s.code = 0; s.draw(); };
      s.app = { key(e) { const k = e.key; if (k === 'q' || k === 'Escape' || (e.ctrlKey && k === 'c')) stop(); else if (k === 'n' || k === ' ') go(1); else if (k === 'p') go(-1); else if (/^[1-3]$/.test(k)) { idx = +k - 1; st = {}; t = 0; switched = Date.now(); } }, stop };
      s.timers.push(tick);
    }
    function complete() {
      const before = s.buf.slice(0, s.at), m = before.match(/(\S*)$/), word = m[1], first = !before.slice(0, before.length - word.length).trim();
      let cands;
      if (first) cands = COMMANDS.filter((c) => c.startsWith(word));
      else { const dir = word.includes('/') ? word.slice(0, word.lastIndexOf('/') + 1) : '', base = word.slice(dir.length); cands = (R.fs.list(R.fs.resolve(s.cwd, dir || '.'), base.startsWith('.')) || []).filter((i) => i.name.startsWith(base)).map((i) => dir + i.name + (i.node.type === 'dir' ? '/' : '')); }
      if (cands.length === 1) { const add = cands[0].slice(word.length) + (first || !cands[0].endsWith('/') ? ' ' : ''); s.buf = s.buf.slice(0, s.at) + add + s.buf.slice(s.at); s.at += add.length; }
      else if (cands.length > 1) { let p = cands[0]; cands.forEach((c) => { while (!c.startsWith(p)) p = p.slice(0, -1); }); if (p.length > word.length) { const add = p.slice(word.length); s.buf = s.buf.slice(0, s.at) + add + s.buf.slice(s.at); s.at += add.length; } else { print(prompt() + esc(s.buf)); print(cands.map(esc).join('  ')); } }
      s.draw();
    }
    el.addEventListener('keydown', (e) => {
      if (o.keys && o.keys(e) === false) return;
      if (s.app) { e.preventDefault(); s.app.key(e); return; }
      const k = e.key;
      if (e.ctrlKey && !e.altKey) {
        const lk = k.toLowerCase();
        if (lk === 'c' && !e.shiftKey) { e.preventDefault(); if (s.cancel) { s.cancel(); print('^C'); return; } print(prompt() + esc(s.buf) + '^C'); s.buf = ''; s.at = 0; s.code = 130; s.draw(); return; }
        if (lk === 'l') { e.preventDefault(); out.innerHTML = ''; s.draw(); return; }
        if (lk === 'a') { e.preventDefault(); s.at = 0; s.draw(); return; }
        if (lk === 'e') { e.preventDefault(); s.at = s.buf.length; s.draw(); return; }
        if (lk === 'u') { e.preventDefault(); s.buf = s.buf.slice(s.at); s.at = 0; s.draw(); return; }
        if (lk === 'd' && !s.buf) { e.preventDefault(); o.onExit && o.onExit(); return; }
        return;   // other Ctrl keys (Ctrl+Shift+T…) go to the window
      }
      if (e.altKey || e.metaKey || s.busy) { if (s.busy && !e.altKey) e.preventDefault(); return; }
      if (k === 'Enter') { e.preventDefault(); const c = s.buf; s.buf = ''; s.at = 0; s.exec(c); return; }
      if (k === 'Backspace') { e.preventDefault(); if (s.at > 0) { s.buf = s.buf.slice(0, s.at - 1) + s.buf.slice(s.at); s.at--; } }
      else if (k === 'Delete') { e.preventDefault(); s.buf = s.buf.slice(0, s.at) + s.buf.slice(s.at + 1); }
      else if (k === 'ArrowLeft') { e.preventDefault(); s.at = Math.max(0, s.at - 1); }
      else if (k === 'ArrowRight') { e.preventDefault(); s.at = Math.min(s.buf.length, s.at + 1); }
      else if (k === 'Home') { e.preventDefault(); s.at = 0; } else if (k === 'End') { e.preventDefault(); s.at = s.buf.length; }
      else if (k === 'ArrowUp') { e.preventDefault(); if (s.hi > 0) { s.hi--; s.buf = s.hist[s.hi]; s.at = s.buf.length; } }
      else if (k === 'ArrowDown') { e.preventDefault(); if (s.hi < s.hist.length) { s.hi++; s.buf = s.hist[s.hi] || ''; s.at = s.buf.length; } }
      else if (k === 'Tab') { e.preventDefault(); complete(); return; }
      else if (k.length === 1) { e.preventDefault(); s.buf = s.buf.slice(0, s.at) + k + s.buf.slice(s.at); s.at++; }
      else return;
      s.draw();
    });
    el.addEventListener('paste', (e) => { const t = (e.clipboardData && e.clipboardData.getData('text')) || ''; if (!t || s.busy) return; e.preventDefault(); const one = t.replace(/\r?\n/g, ' '); s.buf = s.buf.slice(0, s.at) + one + s.buf.slice(s.at); s.at += one.length; s.draw(); });
    el.addEventListener('pointerdown', () => setTimeout(() => el.focus({ preventScroll: true }), 0));
    s.focus = () => el.focus({ preventScroll: true });
    s.destroy = () => { s.timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); if (s.app) s.app.stop(); };
    // welcome splash: first terminal of the sign-in only, and only when the window is big enough (72 x 18)
    if (o.splash) print(fastfetch(o.term));
    s.draw();
    if (o.run) setTimeout(() => s.exec(o.run), 60);
    return s;
  }

  // ------------------------------------------------------------------ registration
  RO.register('apps', function (RO, R) {
    R.on('open', decorate);
    R.wm.wins.forEach(decorate);

    const relabel = (id, o) => { if (R.apps[id]) Object.assign(R.apps[id], o); };
    relabel('settings', { hidden: true });   // replaced by Control Center (module control-store)
    relabel('apphub', { hidden: true });     // replaced by the Store (module control-store)
    // audio files open in RIVEN Music
    const openPath = R.openPath;
    R.openPath = (path) => { const n = R.fs.get(path); if (n && n.type !== 'dir' && R.fs.kind(R.fs.base(path), n) === 'audio') return R.wm.open('music', { args: { file: R.fs.base(path) } }); return openPath(path); };

    // ================================================================ Konsole
    relabel('terminal', {
      name: 'Konsole', desc: 'Terminal', keywords: 'konsole terminal shell bash console cli command line', w: 860, h: 560, single: false,
      render(win) {
        win.el.classList.add('ro-konsole');
        win.body.innerHTML = '<div class="ro-k"><div class="ro-k-tabs" hidden></div><div class="ro-k-views"></div></div>';
        const tabsEl = $('.ro-k-tabs', win.body), views = $('.ro-k-views', win.body), tabs = []; let cur = null;
        const retitle = () => { if (cur) kTitle(win, cur.title(), 'Konsole'); drawTabs(); };
        const drawTabs = () => { tabsEl.hidden = tabs.length < 2; tabsEl.innerHTML = tabs.map((t, i) => `<button class="ro-k-tab${t === cur ? ' on' : ''}" data-t="${i}">${esc(t.title())}</button>`).join(''); };
        const select = (t) => { cur = t; tabs.forEach((x) => { x.el.hidden = x !== t; }); retitle(); setTimeout(() => t.focus(), 0); };
        const closeTab = (t) => { const i = tabs.indexOf(t); if (i < 0) return; t.destroy(); t.el.remove(); tabs.splice(i, 1); if (!tabs.length) { win.close(); return; } if (cur === t) select(tabs[Math.max(0, i - 1)]); else drawTabs(); };
        const add = (cwd, run) => {
          const splash = !splashShown && !run; splashShown = true;
          const t = Shell({ cwd, run, splash, term: 'konsole 24.12.3', onTitle: () => retitle(), onExit: () => closeTab(t),
            keys: (e) => { if (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')) { e.preventDefault(); add(cur ? cur.cwd : null); return false; } if (e.ctrlKey && e.shiftKey && (e.key === 'W' || e.key === 'w')) { e.preventDefault(); closeTab(cur); return false; } } });
          const i = cur ? tabs.indexOf(cur) + 1 : tabs.length; tabs.splice(i, 0, t); views.appendChild(t.el); select(t); return t;
        };
        tabsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) select(tabs[+b.dataset.t]); });
        tabsEl.addEventListener('auxclick', (e) => { const b = e.target.closest('[data-t]'); if (b && e.button === 1) closeTab(tabs[+b.dataset.t]); });
        views.addEventListener('contextmenu', (e) => {
          e.preventDefault(); e.stopPropagation();
          R.ui.menu(e.clientX, e.clientY, [
            { label: 'New Tab', icon: 'plus', hint: 'Ctrl+Shift+T', run: () => add(cur.cwd) },
            { label: 'Paste', icon: 'copy', hint: 'Ctrl+Shift+V', run: () => R.sim('The preview cannot read your clipboard. Typing works.') },
            { label: 'Open File Manager', icon: 'folder', run: () => R.wm.open('files', { args: { path: cur.cwd } }) },
            '-', { label: 'Clear Scrollback', icon: 'trash', run: () => { $('.ro-k-out', cur.el).innerHTML = ''; } },
            { label: 'Close Tab', icon: 'close', hint: 'Ctrl+Shift+W', run: () => closeTab(cur) },
          ]);
        });
        win.el.addEventListener('pointerdown', () => cur && setTimeout(() => cur.focus(), 0));
        add(win.args.cwd || R.fs.home, win.args.run);
        return () => tabs.forEach((t) => t.destroy());
      },
    });

    // ================================================================ Neon Terminal (riven-rice)
    R.app({
      id: 'neonterm', name: 'Neon Terminal', icon: 'terminal', group: 'everyday', w: 1280, h: 760, single: false,
      desc: 'Tiled terminal', keywords: 'rice neon tiled terminal fastfetch btop cava ascii',
      render(win) {
        win.el.classList.add('ro-konsole', 'ro-neon');
        win.setTitle('Neon Terminal');
        win.body.innerHTML = `<div class="ro-nt">
          <div class="ro-nt-grid">
            <section class="ro-nt-pane ro-nt-sys on" data-p="system"><header><i>┤</i> system <i>├</i></header><div class="ro-nt-body"></div></section>
            <section class="ro-nt-pane ro-nt-mon" data-p="monitor"><header><i>┤</i> monitor <i>├</i></header><pre class="ro-nt-body ro-bt"></pre></section>
            <div class="ro-nt-bottom">
              <section class="ro-nt-pane ro-nt-snd" data-p="sound"><header><i>┤</i> sound <i>├</i></header><div class="ro-nt-body"><canvas></canvas></div></section>
              <section class="ro-nt-pane ro-nt-art" data-p="animation"><header><i>┤</i> animation <i>├</i></header><pre class="ro-nt-body"></pre></section>
            </div>
          </div>
          <footer class="ro-nt-status"><span><i>▕</i><b> RIVEN </b><i>▏</i></span><span class="ro-nt-right"><i>▕</i> ${esc(host())} <i>▏▕</i> <span class="ro-nt-clock"></span> <i>▏▕</i><button class="ro-nt-q"> Ctrl+Q close </button><i>▏</i></span></footer>
        </div>`;
        const B = win.body;
        setTimeout(() => R.wm.toggleMax(win, true), 0);      // riven-rice opens a full-screen Konsole
        const sh = Shell({ splash: true, term: 'tmux 3.5a', keys: (e) => { if (e.ctrlKey && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); win.close(); return false; } } });
        $('.ro-nt-sys .ro-nt-body', B).appendChild(sh.el); setTimeout(sh.focus, 50);
        win.el.addEventListener('keydown', (e) => { if (e.ctrlKey && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); win.close(); } });
        $('.ro-nt-q', B).addEventListener('click', () => win.close());
        B.addEventListener('pointerdown', (e) => { const p = e.target.closest('.ro-nt-pane'); if (!p) return; $$('.ro-nt-pane', B).forEach((x) => x.classList.toggle('on', x === p)); if (p.dataset.p === 'system') setTimeout(sh.focus, 0); });
        const clock = () => { const d = new Date(); $('.ro-nt-clock', B).textContent = two(d.getHours()) + ':' + two(d.getMinutes()); };
        clock(); every(win, 15000, clock);
        // btop (RIVEN theme, square corners, braille graphs), every 1.5 s like update_ms
        const bt = $('.ro-bt', B);
        const drawBt = () => { const c = Math.floor((bt.clientWidth - 4) / CELL.w), r = Math.floor((bt.clientHeight - 2) / CELL.h); if (c > 30 && r > 10) bt.innerHTML = btop(c, r); };
        setTimeout(drawBt, 80); every(win, 1500, drawBt);
        // cava: 2-cell bars with 1-cell gaps, RIVEN gradient (usr/share/riven/terminal/cava.conf)
        const cvs = $('.ro-nt-snd canvas', B), bars = []; let ph = 0;
        every(win, 50, () => {
          const box = cvs.parentNode, W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
          if (cvs.width !== W || cvs.height !== H) { cvs.width = W; cvs.height = H; }
          const g = cvs.getContext('2d'), bw = CELL.w * 2, step = CELL.w * 3, n = Math.max(4, Math.floor(W / step));
          g.clearRect(0, 0, W, H); ph += 0.07;
          const grad = g.createLinearGradient(0, H, 0, 0); ['#3F2380', '#713BDE', '#8A5CF0', '#A879FF', '#C9B0FF', '#F0E9FF'].forEach((c, i) => grad.addColorStop(i / 5, c)); g.fillStyle = grad;
          for (let i = 0; i < n; i++) {
            const f = i / n, beat = Math.max(0, Math.sin(ph * 3.1)) ** 6, target = (0.55 * Math.exp(-f * 2.2) + 0.25 * Math.abs(Math.sin(ph * (1.3 + f * 2) + i * 0.7)) + 0.35 * beat * (1 - f) + Math.random() * 0.12) * H;
            bars[i] = (bars[i] || 0) * 0.6 + target * 0.4; const h = Math.min(H, Math.floor(bars[i] / CELL.h * 8) * (CELL.h / 8));
            g.fillRect(Math.round(i * step), H - h, Math.ceil(bw), h);
          }
        });
        // riven-ascii --no-box fan --cycle 12
        const art = $('.ro-nt-art .ro-nt-body', B); let aIdx = 0, aT = 0, aSt = {}, aSw = Date.now(), aSize = '';
        every(win, 1000 / 15, () => {
          const c = Math.floor((art.clientWidth - 2) / CELL.w), r = Math.floor((art.clientHeight - 2) / CELL.h); if (c < 4 || r < 3) return;
          if (c + 'x' + r !== aSize) { aSize = c + 'x' + r; aSt = {}; }
          if (Date.now() - aSw > 12000) { aIdx = (aIdx + 1) % 3; aSt = {}; aT = 0; aSw = Date.now(); }
          art.innerHTML = asciiFrame(ANIM_NAMES[aIdx], aT++, aSt, c, r, false);
        });
        return () => sh.destroy();
      },
    });

    // btop text frame: cpu box over mem + net (left) and proc (right)
    function btop(cols, rows) {
      const S = R.sys, cv = new Grid(cols, rows);
      const box = (x, y, w, h, title, num, col) => {
        col = col || 'bx';
        for (let i = 1; i < w - 1; i++) { cv.put(x + i, y, '─', col); cv.put(x + i, y + h - 1, '─', col); }
        for (let j = 1; j < h - 1; j++) { cv.put(x, y + j, '│', col); cv.put(x + w - 1, y + j, '│', col); }
        cv.put(x, y, '┌', col); cv.put(x + w - 1, y, '┐', col); cv.put(x, y + h - 1, '└', col); cv.put(x + w - 1, y + h - 1, '┘', col);
        if (title) { cv.put(x + 1, y, '┐', col); let cx = x + 2; if (num) { cv.put(cx++, y, num, 'hi'); } cv.text(cx, y, title, 'tt'); cv.put(cx + title.length, y, '┌', col); }
      };
      const grad3 = (f, a) => a[Math.min(a.length - 1, Math.floor(f * a.length))];
      // braille graph: 2 samples per cell, 4 dots high per row
      const graph = (x, y, w, h, vals, cols3) => {
        const need = w * 2, v = vals.slice(-need); while (v.length < need) v.unshift(0);
        for (let cx = 0; cx < w; cx++) {
          const l1 = Math.round(Math.min(100, v[cx * 2]) / 100 * h * 4), l2 = Math.round(Math.min(100, v[cx * 2 + 1]) / 100 * h * 4);
          for (let r = 0; r < h; r++) {
            const base = (h - 1 - r) * 4, n1 = Math.max(0, Math.min(4, l1 - base)), n2 = Math.max(0, Math.min(4, l2 - base));
            if (!n1 && !n2) continue;
            const L = [0x40, 0x04, 0x02, 0x01], Rr = [0x80, 0x20, 0x10, 0x08]; let bits = 0;
            for (let k = 0; k < n1; k++) bits |= L[k]; for (let k = 0; k < n2; k++) bits |= Rr[k];
            cv.put(x + cx, y + r, String.fromCharCode(0x2800 + bits), grad3(1 - r / h, cols3));
          }
        }
      };
      const meter = (x, y, w, pct, cols3) => { const n = Math.round((pct / 100) * w); for (let i = 0; i < w; i++) cv.put(x + i, y, '■', i < n ? grad3(i / w, cols3) : 'mb'); };
      const rtext = (x, y, s, col) => cv.text(x - s.length, y, s, col);
      const CPU = ['c1', 'c2', 'c3'];
      // cpu box
      const ch = Math.max(8, Math.round(rows * 0.4));
      box(0, 0, cols, ch, 'cpu', '¹');
      const d = new Date(), ts = `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
      cv.text(Math.floor(cols / 2 - ts.length / 2) - 1, 0, '┐', 'bx'); cv.text(Math.floor(cols / 2 - ts.length / 2), 0, ts, 'tt'); cv.put(Math.floor(cols / 2 + ts.length / 2), 0, '┌', 'bx');
      rtext(cols - 3, 0, '1500ms', 'tt'); cv.put(cols - 10, 0, '┐', 'bx'); cv.put(cols - 3, 0, '┌', 'bx');
      const mw = cols >= 80 ? 30 : 0, gw = cols - 2 - (mw ? mw + 1 : 0);
      graph(1, 1, gw, ch - 2, S.hist.cpu.map((v) => v * 1.6 + 4), CPU);
      cv.text(2, ch - 2, 'up ' + Math.floor(S.uptime / 3600) + ':' + two(Math.floor((S.uptime % 3600) / 60)) + ':' + two(S.uptime % 60), 'gt');
      if (mw) {
        const bx = cols - mw - 1; box(bx, 1, mw, ch - 2, null, null, 'bx');
        cv.text(bx + 2, 1, 'Ryzen 7 7800X3D', 'tt'); rtext(bx + mw - 2, 1, '5.0 GHz', 'tt');
        let y = 2; cv.text(bx + 1, y, 'CPU ', 'hi'); meter(bx + 5, y, mw - 12, S.cpuTotal, CPU); rtext(bx + mw - 2, y, Math.round(S.cpuTotal) + '%', 'fg'); y++;
        for (let i = 0; y < ch - 4 && i < S.cpu.length; i += 2, y++) {
          const half = Math.floor((mw - 2) / 2);
          [i, i + 1].forEach((c, k) => { const x0 = bx + 1 + k * half; cv.text(x0, y, ('C' + c).padEnd(3), 'hi'); meter(x0 + 4, y, half - 9, S.cpu[c], CPU); rtext(x0 + half - 1, y, Math.round(S.cpu[c]) + '%', 'fg'); });
        }
        cv.text(bx + 1, ch - 4, 'LAV: ' + [S.cpuTotal / 25, S.cpuTotal / 28, S.cpuTotal / 31].map((v) => v.toFixed(2)).join(' '), 'fg');
        cv.text(bx + 1, ch - 3, 'GPU ', 'hi'); meter(bx + 5, ch - 3, mw - 12, S.gpu, CPU); rtext(bx + mw - 2, ch - 3, Math.round(S.gpu) + '%', 'fg');
      }
      // left column: mem over net
      const lw = Math.max(30, Math.floor(cols * 0.42)), rest = rows - ch, mh = Math.max(6, Math.ceil(rest * 0.55)), nh = rest - mh;
      box(0, ch, lw, mh, 'mem', '²');
      const tot = S.memTotal * 0.977, used = S.mem, cache = Math.min(tot - used, 6.2 + (S.cpuTotal % 3) * 0.1), avail = tot - used, free = Math.max(0, avail - cache);
      const memRows = [['Total:', tot, null], ['Used:', used, ['c1', 'c2', 'c3']], ['Available:', avail, ['a1', 'a2', 'a3']], ['Cached:', cache, ['k1', 'k2', 'k3']], ['Free:', free, ['f1', 'f2', 'f3']]];
      let y = ch + 1;
      memRows.forEach(([label, v, g]) => {
        if (y >= ch + mh - 1) return;
        cv.text(1, y, label, 'tt'); rtext(lw - 2, y, v.toFixed(1) + ' GiB', 'tt'); y++;
        if (g && y < ch + mh - 1) { meter(2, y, lw - 9, (v / tot) * 100, g); rtext(lw - 2, y, Math.round((v / tot) * 100) + '%', 'fg'); y++; }
      });
      if (nh >= 5) {
        box(0, ch + mh, lw, nh, 'net', '³');
        const gh = nh - 2, gw2 = Math.max(6, lw - 22), half = Math.max(1, Math.floor(gh / 2));
        graph(1, ch + mh + 1, gw2, half, S.hist.down.map((v) => Math.min(100, v / 4)), ['d1', 'd2', 'd3']);
        graph(1, ch + mh + 1 + half, gw2, gh - half, S.hist.up.map((v) => Math.min(100, v / 1.2)), ['p1', 'p2', 'p3']);
        const nx = lw - 20; let ny = ch + mh + 1;
        [['▼ ' + Math.round(S.netDown) + ' KiB/s', 'd3'], ['▼ Top: 2.1 MiB/s', 'gt'], ['▲ ' + Math.round(S.netUp) + ' KiB/s', 'p3'], ['▲ Top: 812 KiB/s', 'gt']].forEach(([t, c]) => { if (ny < ch + mh + nh - 1) cv.text(nx, ny++, t, c); });
      }
      // proc box
      const px = lw, pw = cols - lw; box(px, ch, pw, rest, 'proc', '⁴');
      cv.text(px + 2 + 5, ch, '┐', 'bx'); cv.text(px + 8, ch, 'filter', 'gt'); cv.put(px + 14, ch, '┌', 'bx');
      const nameW = Math.max(8, Math.min(22, pw - 34));
      cv.text(px + 1, ch + 1, 'Pid:'.padStart(7) + ' ' + 'Program:'.padEnd(nameW) + ' ' + 'User:'.padEnd(6) + 'MemB'.padStart(6) + '  Cpu%', 'tt');
      const procs = S.procs.slice().sort((a, b) => b.cpu - a.cpu);
      for (let i = 0; i < procs.length && ch + 2 + i < rows - 1; i++) {
        const p = procs[i], f = i / Math.max(1, procs.length);
        cv.text(px + 1, ch + 2 + i, String(p.pid).padStart(7) + ' ' + p.name.slice(0, nameW).padEnd(nameW) + ' ' + p.user.slice(0, 5).padEnd(6) + (p.mem + 'M').padStart(6), f < 0.3 ? 'fg' : f < 0.7 ? 'gt' : 'in');
        rtext(px + pw - 2, ch + 2 + i, p.cpu.toFixed(1), 'hi');
      }
      cv.text(px + 2, rows - 1, '┘', 'bx'); cv.text(px + 3, rows - 1, 'select ↑↓', 'tt'); cv.put(px + 12, rows - 1, '└', 'bx');
      return cv.html();
    }

    // ================================================================ Dolphin
    const SPECIAL = { Desktop: 'display', Documents: 'filetext', Downloads: 'download', Music: 'music', Pictures: 'image', Videos: 'video', Projects: 'code', Games: 'gaming', Templates: 'file', Public: 'user', Wallpapers: 'image', Screenshots: 'camera' };
    const KIND_COL = { image: 'img', video: 'vid', audio: 'aud', archive: 'arc', text: 'txt', doc: 'doc' };
    const folderIcon = (name, size) => `<span class="ro-fi ro-fi-dir" style="--s:${size}px"><svg viewBox="0 0 48 48"><path class="b" d="M4 10a2 2 0 0 1 2-2h12l4 4h20a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path class="f" d="M4 17a2 2 0 0 1 2-2h36a2 2 0 0 1 2 2v21a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/></svg>${SPECIAL[name] ? `<span class="ro-fi-em">${ico(SPECIAL[name], Math.round(size * 0.34))}</span>` : ''}</span>`;
    const fileIcon = (name, node, size) => {
      const k = R.fs.kind(name, node);
      if (k === 'image' && node.image) return `<span class="ro-fi ro-fi-thumb" style="--s:${size}px"><img src="${esc(node.image)}" alt=""></span>`;
      const ext = (name.includes('.') ? name.split('.').pop() : '').slice(0, 4).toUpperCase();
      return `<span class="ro-fi ro-fi-file ro-fi-${KIND_COL[k] || 'doc'}" style="--s:${size}px"><svg viewBox="0 0 48 48"><path class="p" d="M10 4h20l10 10v30H10z"/><path class="c" d="M30 4v10h10"/></svg><span class="ro-fi-em">${ico(R.kindIcon(k), Math.round(size * 0.3))}</span>${size >= 40 && ext ? `<b>${esc(ext)}</b>` : ''}</span>`;
    };
    const itemIcon = (it, size) => (it.node.type === 'dir' ? folderIcon(it.name, size) : fileIcon(it.name, it.node, size));
    relabel('files', {
      name: 'File Explorer', desc: 'File manager', keywords: 'dolphin files file manager folders explorer', w: 980, h: 620,
      render(win) {
        win.el.classList.add('ro-dolphin');
        const home = R.fs.home, st = { path: win.args.path || home, back: [], fwd: [], view: 'icons', sel: null, zoom: 2, search: false, q: '' };
        const PL = [['Places', [['Home', 'home', home], ['Desktop', 'display', home + '/Desktop'], ['Documents', 'filetext', home + '/Documents'], ['Downloads', 'download', home + '/Downloads'], ['Music', 'music', home + '/Music'], ['Pictures', 'image', home + '/Pictures'], ['Videos', 'video', home + '/Videos'], ['Trash', 'trash', '/trash']]],
          ['Remote', [['Network', 'network', 'remote:/']]], ['Recent', [['Recent Files', 'clock', 'recentlyused:/files'], ['Recent Locations', 'folder', 'recentlyused:/locations']]], ['Devices', [['1.8 TiB Internal Drive', 'disk', '/']]]];
        win.body.innerHTML = `<div class="ro-d">
          <div class="ro-kde-tool">
            <button class="ro-tb" data-a="back" title="Back">${ico('left', 16)}</button><button class="ro-tb ro-flip" data-a="fwd" title="Forward">${ico('left', 16)}</button>
            <span class="ro-tsep"></span>
            <button class="ro-tb" data-v="icons" title="Icons">${ico('grid', 16)}</button><button class="ro-tb" data-v="compact" title="Compact">${ico('list', 16)}</button><button class="ro-tb" data-v="details" title="Details">${ico('sliders', 16)}</button>
            <span class="ro-tsep"></span>
            <div class="ro-d-crumb"></div>
            <button class="ro-tb ro-tb-txt" data-a="split" title="Split">${ico('sidebar', 16)}<span>Split</span></button>
            <button class="ro-tb" data-a="search" title="Search">${ico('search', 16)}</button>
            <button class="ro-tb" data-a="menu" title="Menu">${ico('more', 16)}</button>
          </div>
          <div class="ro-d-main"><aside class="ro-d-places"></aside><div class="ro-d-pane"><div class="ro-d-search" hidden>${ico('search', 14)}<input placeholder="Search…" spellcheck="false"><button class="ro-tb" data-a="search">${ico('close', 14)}</button></div><div class="ro-d-items" tabindex="0"></div></div></div>
          <div class="ro-d-status"><span class="ro-d-count"></span><label class="ro-d-zoom">Zoom: <input type="range" min="0" max="4" step="1" value="2"></label><span class="ro-d-free">412.6 GiB free<i><b></b></i></span></div>
        </div>`;
        const B = win.body, items = $('.ro-d-items', B);
        const placeName = (p) => { for (const [, list] of PL) { const m = list.find((x) => x[2] === p); if (m) return m[0]; } return null; };
        const label = (p) => (p === home ? 'Home' : p === '/trash' ? 'Trash' : p === '/' ? '/' : p.startsWith('remote:') ? 'Network' : p.startsWith('recentlyused:') ? placeName(p) : R.fs.base(p));
        const crumbs = () => {
          const p = st.path, out = [];
          if (p.startsWith(home)) { out.push(['Home', home, 'home']); let acc = home; p.slice(home.length).split('/').filter(Boolean).forEach((x) => { acc += '/' + x; out.push([x, acc]); }); }
          else if (p === '/trash' || p.startsWith('remote:') || p.startsWith('recentlyused:')) out.push([label(p), p, p === '/trash' ? 'trash' : p.startsWith('remote:') ? 'network' : 'clock']);
          else { out.push(['/', '/', 'disk']); let acc = ''; p.split('/').filter(Boolean).forEach((x) => { acc += '/' + x; out.push([x, acc]); }); }
          return out;
        };
        const go = (p, hist) => { if (p === st.path) return; if (hist !== false) { st.back.push(st.path); st.fwd = []; } st.path = p; st.sel = null; draw(); };
        const sizes = [32, 40, 48, 64, 96];
        function draw() {
          kTitle(win, label(st.path), 'Dolphin');
          $('[data-a=back]', B).disabled = !st.back.length; $('[data-a=fwd]', B).disabled = !st.fwd.length;
          $$('[data-v]', B).forEach((b) => b.classList.toggle('on', b.dataset.v === st.view));
          $('[data-a=search]', B).classList.toggle('on', st.search);
          $('.ro-d-crumb', B).innerHTML = crumbs().map(([t, p, ic], i, a) => `<button data-go="${esc(p)}" class="${i === a.length - 1 ? 'cur' : ''}">${ic ? ico(ic, 15) : ''}<span>${esc(t)}</span></button>${i < a.length - 1 ? `<i>${ico('left', 12, 'ro-flip')}</i>` : ''}`).join('');
          $('.ro-d-places', B).innerHTML = PL.map(([h, list]) => `<div class="ro-d-ph">${h}</div>` + list.map(([t, ic, p]) => `<button data-go="${esc(p)}" class="${p === st.path ? 'on' : ''}">${ico(ic, 16)}<span>${esc(t)}</span></button>`).join('')).join('');
          let list = st.path.includes(':') ? [] : R.fs.list(st.path) || [];
          if (st.search && st.q) { const q = st.q.toLowerCase(); list = list.filter((i) => i.name.toLowerCase().includes(q)); }
          items.className = 'ro-d-items ro-d-' + st.view; items.style.setProperty('--z', sizes[st.zoom] + 'px');
          const sz = st.view === 'icons' ? sizes[st.zoom] : st.view === 'compact' ? 22 : 22;
          if (!list.length) items.innerHTML = `<div class="ro-d-empty">${st.path.includes(':') ? (st.path.startsWith('remote:') ? 'No network shares found.' : 'No recent files.') : st.search && st.q ? 'No items match.' : 'Folder is empty'}</div>`;
          else if (st.view === 'details') {
            items.innerHTML = `<div class="ro-d-th"><span>Name</span><span>Size</span><span>Modified</span></div>` + list.map((it) => { const d = new Date(it.node.mtime || Date.now()); return `<div class="ro-d-it${st.sel === it.path ? ' sel' : ''}" data-p="${esc(it.path)}">${itemIcon(it, 22)}<span class="n">${esc(it.name)}</span><span>${it.node.type === 'dir' ? Object.keys(it.node.children).length + ' items' : fmtSize(R.fs.size(it.node))}</span><span>${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}</span></div>`; }).join('');
          } else items.innerHTML = list.map((it) => `<div class="ro-d-it${st.sel === it.path ? ' sel' : ''}" data-p="${esc(it.path)}" title="${esc(it.name)}">${itemIcon(it, sz)}<span class="n">${esc(it.name)}</span></div>`).join('');
          const dirs = list.filter((i) => i.node.type === 'dir').length, files = list.length - dirs, bytes = list.filter((i) => i.node.type !== 'dir').reduce((a, i) => a + R.fs.size(i.node), 0);
          const sel = st.sel && list.find((i) => i.path === st.sel);
          $('.ro-d-count', B).textContent = sel ? `${sel.name} (${sel.node.type === 'dir' ? Object.keys(sel.node.children).length + ' items' : fmtSize(R.fs.size(sel.node))})` : `${dirs} Folder${dirs === 1 ? '' : 's'}, ${files} File${files === 1 ? '' : 's'}${files ? ' (' + fmtSize(bytes) + ')' : ''}`;
        }
        B.addEventListener('click', (e) => {
          const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
          const v = e.target.closest('[data-v]'); if (v) { st.view = v.dataset.v; return draw(); }
          const a = e.target.closest('[data-a]');
          if (a) {
            const k = a.dataset.a;
            if (k === 'back' && st.back.length) { st.fwd.push(st.path); go(st.back.pop(), false); }
            else if (k === 'fwd' && st.fwd.length) { st.back.push(st.path); go(st.fwd.pop(), false); }
            else if (k === 'search') { st.search = !st.search; st.q = ''; const sb = $('.ro-d-search', B); sb.hidden = !st.search; $('input', sb).value = ''; if (st.search) $('input', sb).focus(); draw(); }
            else if (k === 'split') R.sim('Split view shows two folders side by side in Dolphin.');
            else if (k === 'menu') { const r = a.getBoundingClientRect(); R.ui.menu(r.right - 220, r.bottom + 4, [{ label: 'New Window', icon: 'plus', hint: 'Ctrl+N', run: () => R.wm.open('files', { forceNew: true }) }, { label: 'New Tab', icon: 'plus', hint: 'Ctrl+T', run: () => R.sim('Dolphin tabs work like browser tabs.') }, '-', { label: 'Show Hidden Files', icon: 'eye', hint: 'Ctrl+H', run: () => R.sim('Hidden files (dot files) would show here.') }, { label: 'Open Terminal Here', icon: 'terminal', hint: 'Alt+Shift+F4', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: st.path.includes(':') ? home : st.path } }) }, '-', { label: 'Configure Dolphin…', icon: 'settings', run: () => R.sim('Dolphin settings are KDE’s own.') }]); }
            return;
          }
          const it = e.target.closest('.ro-d-it'); st.sel = it ? it.dataset.p : null; draw();
        });
        B.addEventListener('dblclick', (e) => { const it = e.target.closest('.ro-d-it'); if (!it) return; const n = R.fs.get(it.dataset.p); if (!n) return; if (n.type === 'dir') go(it.dataset.p); else R.openPath(it.dataset.p); });
        items.addEventListener('contextmenu', (e) => {
          e.preventDefault(); e.stopPropagation();
          const it = e.target.closest('.ro-d-it'); if (it) { st.sel = it.dataset.p; draw(); }
          const p = it && it.dataset.p;
          R.ui.menu(e.clientX, e.clientY, p ? [
            { label: 'Open', icon: 'folder', run: () => { const n = R.fs.get(p); if (n && n.type === 'dir') go(p); else R.openPath(p); } },
            { label: 'Copy Location', icon: 'copy', run: () => R.sim(p) }, '-',
            { label: 'Rename…', icon: 'edit', hint: 'F2', run: () => R.sim('Renaming works in Dolphin; the preview keeps its demo files.') },
            { label: 'Move to Trash', icon: 'trash', hint: 'Del', run: () => { R.fs.remove(p); draw(); } }, '-',
            { label: 'Properties', icon: 'info', hint: 'Alt+Return', run: () => R.sim('The Properties window shows size, permissions and dates.') },
          ] : [
            { label: 'Create New Folder…', icon: 'folder', hint: 'F10', run: () => { let n = 'New Folder', i = 1; while (R.fs.get(st.path + '/' + n)) n = 'New Folder ' + ++i; R.fs.mkdir(st.path + '/' + n); draw(); } },
            { label: 'Paste', icon: 'copy', hint: 'Ctrl+V', disabled: true },
            { label: 'Open Terminal Here', icon: 'terminal', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: st.path } }) }, '-',
            { label: 'Properties', icon: 'info', run: () => R.sim('The Properties window shows size, permissions and dates.') },
          ]);
        });
        $('.ro-d-search input', B).addEventListener('input', (e) => { st.q = e.target.value; draw(); });
        $('.ro-d-zoom input', B).addEventListener('input', (e) => { st.zoom = +e.target.value; draw(); });
        win.onArgs = (a) => { if (a.path) go(a.path); };
        const off = R.on('fs', () => draw());
        draw();
        return () => { if (typeof off === 'function') off(); };
      },
    });

    // ================================================================ LibreWolf
    relabel('browser', {
      name: 'LibreWolf', desc: 'Web browser', keywords: 'librewolf browser web internet firefox private', w: 1100, h: 700,
      render(win) {
        win.el.classList.add('ro-librewolf');
        const tabs = []; let cur = null;
        win.body.innerHTML = `<div class="ro-lw">
          <div class="ro-lw-tabs"><div class="ro-lw-tablist"></div><button class="ro-lw-new" title="Open a new tab (Ctrl+T)">${ico('plus', 16)}</button><span class="ro-lw-fill"></span><button class="ro-lw-btn" data-a="alltabs" title="List all tabs">${ico('left', 14, 'ro-down')}</button></div>
          <div class="ro-lw-nav">
            <button class="ro-lw-btn" data-a="back" title="Back">${ico('left', 16)}</button><button class="ro-lw-btn ro-flip" data-a="fwd" title="Forward">${ico('left', 16)}</button><button class="ro-lw-btn" data-a="reload" title="Reload">${ico('refresh', 16)}</button>
            <form class="ro-lw-url"><span class="ro-lw-sec" title="Enhanced Tracking Protection is on">${ico('security', 15)}</span><input spellcheck="false" placeholder="Search with DuckDuckGo or enter address"><button type="button" class="ro-lw-star" title="Bookmark this page">${ico('star', 15)}</button></form>
            <button class="ro-lw-btn ro-lw-ub" data-a="ublock" title="uBlock Origin">${ico('security', 18)}<b class="ro-lw-badge"></b></button>
            <button class="ro-lw-btn" data-a="ext" title="Extensions">${ico('cube', 16)}</button>
            <button class="ro-lw-btn" data-a="menu" title="Open application menu">${ico('list', 16)}</button>
          </div>
          <div class="ro-lw-page"></div>
        </div>`;
        const B = win.body, page = $('.ro-lw-page', B), input = $('.ro-lw-url input', B);
        const TOP = [['Wikipedia', 'wikipedia.org'], ['Codeberg', 'codeberg.org'], ['Debian', 'debian.org'], ['KDE', 'kde.org'], ['Flathub', 'flathub.org'], ['ProtonDB', 'protondb.com'], ['OpenStreetMap', 'openstreetmap.org'], ['Arch Wiki', 'wiki.archlinux.org']];
        const titleOf = (u) => (u === 'about:newtab' ? 'New Tab' : u.startsWith('about:') ? u : 'Problem loading page');
        const blocked = (u) => (u.startsWith('about:') ? 0 : 3 + Math.floor(seeded(u)() * 28));
        function render() {
          const u = cur.hist[cur.i];
          $('.ro-lw-tablist', B).innerHTML = tabs.map((t, i) => { const tu = t.hist[t.i]; return `<div class="ro-lw-tab${t === cur ? ' on' : ''}" data-t="${i}"><span class="ro-lw-fav">${ico(tu === 'about:newtab' ? 'browser' : 'globe2', 14)}</span><span class="ro-lw-tt">${esc(titleOf(tu))}</span><button class="ro-lw-x" data-x="${i}" title="Close tab">${ico('close', 12)}</button></div>`; }).join('');
          input.value = u === 'about:newtab' ? '' : u;
          $('[data-a=back]', B).disabled = cur.i === 0; $('[data-a=fwd]', B).disabled = cur.i >= cur.hist.length - 1;
          const n = blocked(u), badge = $('.ro-lw-badge', B); badge.textContent = n || ''; badge.hidden = !n;
          if (u === 'about:newtab') {
            page.innerHTML = `<div class="ro-lw-home"><form class="ro-lw-search">${ico('search', 18)}<input placeholder="Search with DuckDuckGo or enter address" spellcheck="false"></form>
              <div class="ro-lw-top">${TOP.map(([n2, d]) => `<button class="ro-lw-site" data-go="https://${d}/"><span>${esc(n2[0])}</span><small>${esc(n2)}</small></button>`).join('')}</div></div>`;
            setTimeout(() => { const i2 = $('.ro-lw-search input', page); if (i2 && win === R.wm.focused) i2.focus(); }, 30);
          } else {
            const hostN = u.replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0];
            page.innerHTML = `<div class="ro-lw-err"><div class="ro-lw-err-in">${ico('globe2', 44)}<h1>Hmm. We’re having trouble finding that site.</h1>
              <p>We can’t connect to the server at ${esc(hostN)}.</p><p>If you entered the right address, you can:</p>
              <ul><li>Try again later</li><li>Check your network connection</li><li>Check that LibreWolf has permission to access the web (you might be connected but behind a firewall)</li></ul>
              <p class="ro-lw-note">This preview has no internet connection: every site ends here.</p><button class="ro-lw-primary" data-a="reload">Try Again</button></div></div>`;
          }
          kTitle(win, titleOf(u), 'LibreWolf');
        }
        const nav = (u) => { u = u.trim(); if (!u) return; if (!/^[a-z]+:/i.test(u)) u = /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(u) ? 'https://' + u : 'https://duckduckgo.com/?q=' + encodeURIComponent(u); cur.hist = cur.hist.slice(0, cur.i + 1); cur.hist.push(u); cur.i++; render(); };
        const newTab = (u) => { const t = { hist: [u || 'about:newtab'], i: 0 }; tabs.push(t); cur = t; render(); };
        B.addEventListener('submit', (e) => { e.preventDefault(); nav($('input', e.target).value); });
        B.addEventListener('click', (e) => {
          const x = e.target.closest('[data-x]'); if (x) { e.stopPropagation(); const i = +x.dataset.x; tabs.splice(i, 1); if (!tabs.length) return win.close(); if (!tabs.includes(cur)) cur = tabs[Math.max(0, i - 1)]; return render(); }
          const t = e.target.closest('[data-t]'); if (t) { cur = tabs[+t.dataset.t]; return render(); }
          if (e.target.closest('.ro-lw-new')) return newTab();
          const g = e.target.closest('[data-go]'); if (g) return nav(g.dataset.go);
          const a = e.target.closest('[data-a]'); if (!a) return;
          const k = a.dataset.a, r = a.getBoundingClientRect();
          if (k === 'back' && cur.i > 0) { cur.i--; render(); } else if (k === 'fwd' && cur.i < cur.hist.length - 1) { cur.i++; render(); } else if (k === 'reload') render();
          else if (k === 'ublock') { const n = blocked(cur.hist[cur.i]); R.ui.menu(r.right - 240, r.bottom + 4, [{ label: `uBlock Origin: on for this site`, icon: 'security', disabled: true }, { label: `${n} blocked on this page`, icon: 'shieldoff', disabled: true }, { label: 'Filter lists set by RIVEN', icon: 'list', disabled: true }, '-', { label: 'Open the dashboard', icon: 'settings', run: () => R.sim('uBlock Origin’s dashboard lists the filter lists RIVEN turned on.') }]); }
          else if (k === 'ext') R.ui.menu(r.right - 220, r.bottom + 4, [{ label: 'uBlock Origin', icon: 'security', run: () => R.sim('uBlock Origin is installed and kept on by RIVEN’s browser policy.') }, '-', { label: 'Manage extensions', icon: 'cube', run: () => R.sim('Extensions come from addons.mozilla.org.') }]);
          else if (k === 'menu') R.ui.menu(r.right - 240, r.bottom + 4, [{ label: 'New tab', hint: 'Ctrl+T', run: () => newTab() }, { label: 'New window', hint: 'Ctrl+N', run: () => R.wm.open('browser', { forceNew: true }) }, { label: 'New private window', hint: 'Ctrl+Shift+P', run: () => R.sim('A private window keeps no history.') }, '-', { label: 'Bookmarks', run: () => R.sim('Bookmarks') }, { label: 'History', run: () => R.sim('LibreWolf clears history when it closes.') }, { label: 'Downloads', hint: 'Ctrl+Shift+Y', run: () => R.wm.open('files', { args: { path: R.fs.home + '/Downloads' } }) }, '-', { label: 'Settings', run: () => R.sim('LibreWolf settings') }]);
          else if (k === 'alltabs') R.ui.menu(r.right - 240, r.bottom + 4, tabs.map((t2) => ({ label: titleOf(t2.hist[t2.i]), run: () => { cur = t2; render(); } })));
        });
        win.el.addEventListener('keydown', (e) => { if (e.ctrlKey && !e.shiftKey && (e.key === 't' || e.key === 'T')) { e.preventDefault(); newTab(); } if (e.ctrlKey && (e.key === 'w' || e.key === 'W')) { e.preventDefault(); const i = tabs.indexOf(cur); tabs.splice(i, 1); if (!tabs.length) win.close(); else { cur = tabs[Math.max(0, i - 1)]; render(); } } });
        newTab(win.args.url && !win.args.url.startsWith('riven:') ? win.args.url : null);
        win.onArgs = (a) => { if (a.url) newTab(a.url); };
      },
    });

    // ================================================================ KWrite
    relabel('editor', {
      name: 'Notepad', desc: 'Text editor', keywords: 'kwrite kate text editor notepad markdown code', w: 820, h: 580, single: false,
      render(win) {
        win.el.classList.add('ro-kwrite');
        let path = win.args.path || null, dirty = false;
        const node = path && R.fs.get(path), text = node ? node.content || '' : '';
        const mode = () => { const e = path ? (R.fs.base(path).split('.').pop() || '').toLowerCase() : ''; return { md: 'Markdown', txt: 'Normal', cpp: 'C++', sh: 'Bash', json: 'JSON', py: 'Python', log: 'Log File' }[e] || (path && R.fs.base(path).startsWith('.') ? 'Bash' : 'Normal'); };
        const MENUS = ['File', 'Edit', 'View', 'Selection', 'Go', 'Tools', 'Settings', 'Help'];
        win.body.innerHTML = `<div class="ro-kw">
          <div class="ro-kde-menu">${MENUS.map((m) => `<button data-m="${m}">${m}</button>`).join('')}</div>
          <div class="ro-kde-tool">
            <button class="ro-tb ro-tb-txt" data-a="new">${ico('file', 16)}<span>New</span></button><button class="ro-tb ro-tb-txt" data-a="open">${ico('folder', 16)}<span>Open…</span></button>
            <button class="ro-tb ro-tb-txt" data-a="save">${ico('download', 16)}<span>Save</span></button><button class="ro-tb ro-tb-txt" data-a="saveas">${ico('download', 16)}<span>Save As…</span></button>
            <span class="ro-tsep"></span><button class="ro-tb ro-tb-txt" data-a="undo">${ico('left', 16)}<span>Undo</span></button><button class="ro-tb ro-tb-txt" data-a="redo">${ico('left', 16, 'ro-flip')}<span>Redo</span></button>
          </div>
          <div class="ro-kw-edit"><pre class="ro-kw-gut"></pre><textarea spellcheck="false" wrap="off"></textarea></div>
          <div class="ro-kw-status"><span class="ro-kw-pos">Line 1, Column 1</span><span>INSERT</span><span>en_US</span><span>Soft Tabs: 4</span><span>UTF-8</span><span class="ro-kw-mode"></span></div>
        </div>`;
        const B = win.body, ta = $('textarea', B), gut = $('.ro-kw-gut', B);
        ta.value = text;
        const title = () => kTitle(win, (path ? R.fs.base(path) : 'Untitled') + (dirty ? ' *' : ''), 'KWrite');
        const gutter = () => { const n = ta.value.split('\n').length; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; gut.textContent = s; gut.scrollTop = ta.scrollTop; };
        const pos = () => { const b = ta.value.slice(0, ta.selectionStart).split('\n'); $('.ro-kw-pos', B).textContent = `Line ${b.length}, Column ${b[b.length - 1].length + 1}`; };
        const save = (as) => { if (!path || as) { let n = 'Untitled.txt', i = 1; while (R.fs.get(R.fs.home + '/Documents/' + n)) n = `Untitled ${++i}.txt`; path = R.fs.home + '/Documents/' + n; R.notify({ app: 'KWrite', icon: 'note', title: 'Saved', body: `${n} is in Documents (in this preview only).` }); } R.fs.write(path, ta.value); dirty = false; $('.ro-kw-mode', B).textContent = mode(); title(); };
        ta.addEventListener('input', () => { if (!dirty) { dirty = true; title(); } gutter(); pos(); });
        ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
        ta.addEventListener('keyup', pos); ta.addEventListener('click', pos);
        ta.addEventListener('keydown', (e) => { if (e.ctrlKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); save(e.shiftKey); } if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } });
        B.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]'), m = e.target.closest('[data-m]');
          if (a) { const k = a.dataset.a; if (k === 'save') save(); else if (k === 'saveas') save(true); else if (k === 'new') R.wm.open('editor', { forceNew: true }); else if (k === 'open') R.wm.open('files', { args: { path: R.fs.home + '/Documents' } }); else if (k === 'undo' || k === 'redo') { ta.focus(); document.execCommand(k); } }
          if (m) { const r = m.getBoundingClientRect(); const it = { File: [{ label: 'New', hint: 'Ctrl+N', run: () => R.wm.open('editor', { forceNew: true }) }, { label: 'Save', hint: 'Ctrl+S', run: () => save() }, { label: 'Save As…', hint: 'Ctrl+Shift+S', run: () => save(true) }, '-', { label: 'Close', hint: 'Ctrl+W', run: () => win.close() }], Help: [{ label: 'About KWrite', run: () => R.sim('KWrite 24.12, the KDE text editor.') }] }[m.dataset.m] || [{ label: m.dataset.m + ' menu', disabled: true }]; R.ui.menu(r.left, r.bottom + 2, it); }
        });
        $('.ro-kw-mode', B).textContent = mode(); title(); gutter();
        setTimeout(() => ta.focus(), 50);
      },
    });

    // ================================================================ Gwenview
    relabel('viewer', {
      name: 'Photos', desc: 'Image viewer', keywords: 'gwenview image viewer photos pictures', w: 940, h: 620,
      render(win) {
        win.el.classList.add('ro-gwenview');
        let path = win.args.path || R.fs.home + '/Pictures/Wallpapers', zoom = 'Fit';
        win.body.innerHTML = `<div class="ro-gv"><div class="ro-kde-tool"><button class="ro-tb ro-tb-txt" data-a="browse">${ico('grid', 16)}<span>Browse</span></button><button class="ro-tb ro-tb-txt on" data-a="view">${ico('image', 16)}<span>View</span></button><span class="ro-tsep"></span><button class="ro-tb" data-a="prev" title="Previous">${ico('left', 16)}</button><button class="ro-tb ro-flip" data-a="next" title="Next">${ico('left', 16)}</button><span class="ro-fill"></span><button class="ro-tb ro-tb-txt" data-a="share">${ico('send', 16)}<span>Share</span></button><button class="ro-tb" data-a="menu">${ico('more', 16)}</button></div>
          <div class="ro-gv-stage"></div><div class="ro-gv-thumbs"></div><div class="ro-gv-status"><span class="ro-gv-name"></span><span class="ro-fill"></span><button data-z="Fit">Fit</button><button data-z="Fill">Fill</button><button data-z="100%">100%</button></div></div>`;
        const B = win.body;
        const imgs = () => { const n = R.fs.get(path); const dir = n && n.type === 'dir' ? path : R.fs.parent(path); return (R.fs.list(dir) || []).filter((i) => R.fs.kind(i.name, i.node) === 'image'); };
        function draw() {
          const list = imgs(); if (R.fs.get(path) && R.fs.get(path).type === 'dir') path = list[0] ? list[0].path : path;
          const n = R.fs.get(path) || {}, name = R.fs.base(path);
          kTitle(win, name, 'Gwenview');
          $('.ro-gv-stage', B).innerHTML = n.image ? `<img class="ro-gv-img ro-z-${zoom === '100%' ? 'full' : zoom.toLowerCase()}" src="${esc(n.image)}" alt="${esc(name)}">` : `<div class="ro-gv-art">${R.ui.art(name, '')}</div>`;
          $('.ro-gv-thumbs', B).innerHTML = list.map((i) => `<button data-p="${esc(i.path)}" class="${i.path === path ? 'on' : ''}">${i.node.image ? `<img src="${esc(i.node.image)}" alt="">` : R.ui.art(i.name, '')}</button>`).join('');
          $('.ro-gv-name', B).textContent = `${name}  ·  ${n.image ? '3840 × 2160' : '1920 × 1080'}  ·  ${fmtSize(R.fs.size(n.type ? n : { content: '' }))}`;
          $$('[data-z]', B).forEach((b) => b.classList.toggle('on', b.dataset.z === zoom));
        }
        B.addEventListener('click', (e) => {
          const t = e.target.closest('[data-p]'); if (t) { path = t.dataset.p; return draw(); }
          const z = e.target.closest('[data-z]'); if (z) { zoom = z.dataset.z; return draw(); }
          const a = e.target.closest('[data-a]'); if (!a) return; const list = imgs(), i = list.findIndex((x) => x.path === path);
          if (a.dataset.a === 'next' && list.length) { path = list[(i + 1) % list.length].path; draw(); } else if (a.dataset.a === 'prev' && list.length) { path = list[(i - 1 + list.length) % list.length].path; draw(); }
          else if (a.dataset.a === 'browse') R.wm.open('files', { args: { path: R.fs.parent(path) } }); else if (a.dataset.a === 'share') R.sim('Share sends the picture to another app or device.'); else if (a.dataset.a === 'menu') R.sim('Gwenview menu');
        });
        win.onArgs = (a) => { if (a.path) { path = a.path; draw(); } };
        draw();
      },
    });

    // ================================================================ KDE Weather
    const WX = {   // condition -> label + glyph
      clear: 'Clear', partly: 'Partly cloudy', cloudy: 'Cloudy', rain: 'Light rain', heavy: 'Rain', snow: 'Snow', fog: 'Fog', storm: 'Thunderstorm',
    };
    const wxIcon = (code, night, size) => {
      const s = size || 24, sun = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>';
      const moon = '<path d="M15.5 3.8a8.3 8.3 0 1 0 4.7 12.4A7 7 0 0 1 15.5 3.8z"/>', cloud = (y) => `<path d="M7 ${18 + y}h10.2a3.8 3.8 0 0 0 .5-7.6 5.5 5.5 0 0 0-10.5 1.4A3.1 3.1 0 0 0 7 ${18 + y}z"/>`;
      const small = night ? '<path class="m" d="M9.5 3.2a4.6 4.6 0 1 0 3.4 7.6 3.9 3.9 0 0 1-3.4-7.6z"/>' : '<g class="s"><circle cx="8" cy="7.5" r="2.8"/><path d="M8 2.2v1.2M3.4 7.5h1.2M4.7 4.2l.9.9M11.3 4.2l-.9.9"/></g>';
      const body = {
        clear: night ? `<g class="m">${moon}</g>` : `<g class="s">${sun}</g>`,
        partly: small + `<g class="c">${cloud(1)}</g>`, cloudy: `<g class="c">${cloud(0)}</g>`,
        rain: `<g class="c">${cloud(-3)}</g><path class="r" d="M9 18.5l-1 2.5M13 18.5l-1 2.5M17 18.5l-1 2.5"/>`,
        heavy: `<g class="c">${cloud(-3)}</g><path class="r" d="M8 18l-1.5 3.5M11.5 18 10 21.5M15 18l-1.5 3.5M18.5 18 17 21.5"/>`,
        snow: `<g class="c">${cloud(-3)}</g><path class="w" d="M9 19.5v.1M12.5 21v.1M16 19.5v.1M10.8 22.5v.1M14.3 22.8v.1"/>`,
        fog: '<path class="c" d="M4 9h16M6 12.5h13M4 16h15M7 19.5h10"/>',
        storm: `<g class="c">${cloud(-3)}</g><path class="b" d="M12.5 16.5 10 20.5h3l-2 3"/>`,
      }[code];
      return `<svg class="ro-wx-ic" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${body}</svg>`;
    };
    function forecast(p) {
      const now = new Date(), local = zoneTime(p.tz, now), rnd = seeded(p.name + now.toDateString());
      const north = p.lat >= 0, mo = local.getMonth() + local.getDate() / 31;
      const season = Math.cos(((mo - (north ? 6.6 : 0.6)) / 12) * 2 * Math.PI);           // +1 = middle of summer
      const lat = Math.abs(p.lat), base = 28 - lat * 0.42 + season * Math.min(13, lat * 0.32);
      const dayLen = 12 + season * Math.min(6, lat / 9.5), rise = 12 - dayLen / 2 + (rnd() - 0.5) * 0.4, set = 12 + dayLen / 2 + (rnd() - 0.5) * 0.4;
      const pick = (cl, t) => (cl < 0.22 ? 'clear' : cl < 0.48 ? 'partly' : cl < 0.66 ? 'cloudy' : cl < 0.72 ? 'fog' : cl < 0.86 ? (t < 0.5 ? 'snow' : 'rain') : cl < 0.95 ? (t < 0.5 ? 'snow' : 'heavy') : t < 3 ? 'snow' : 'storm');
      const days = Array.from({ length: 7 }, (_, i) => { const mean = base + (rnd() - 0.5) * 7, amp = 2.5 + rnd() * 4, cl = rnd(); return { i, mean, amp, cl, code: pick(cl, mean), hi: Math.round(mean + amp), lo: Math.round(mean - amp), pop: Math.round(cl > 0.66 ? 40 + rnd() * 55 : rnd() * 20) }; });
      const h0 = local.getHours();
      const hours = Array.from({ length: 24 }, (_, k) => {
        const hh = (h0 + k) % 24, d = days[Math.floor((h0 + k) / 24)], t = d.mean + d.amp * Math.sin(((hh - 9) / 24) * 2 * Math.PI) + (rnd() - 0.5);
        const cl = Math.min(0.99, Math.max(0, d.cl + (rnd() - 0.5) * 0.25)), night = hh < rise || hh >= set;
        return { h: hh, t: Math.round(t), code: pick(cl, t), night, pop: cl > 0.66 ? Math.round(30 + rnd() * 60) : Math.round(rnd() * 15) };
      });
      const c = hours[0], wind = Math.round(6 + rnd() * 26);
      return { local, days, hours, rise, set, now: { t: c.t, code: c.code, night: c.night, feels: Math.round(c.t - wind * 0.12 - (c.t < 10 ? 2 : 0)), hum: Math.round(55 + rnd() * 40), wind, dir: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.floor(rnd() * 8)], hpa: Math.round(1000 + rnd() * 30), uv: Math.max(0, Math.round((season + 1) * 3 * (1 - lat / 90) * (c.night ? 0 : 1))), vis: Math.round(8 + rnd() * 22), pop: c.pop } };
    }
    const hm = (x) => two(Math.floor(x)) + ':' + two(Math.round((x % 1) * 60) % 60);
    let wxPlaces = ['London', 'Berlin', 'Tokyo'];
    R.app({
      id: 'weather', name: 'Weather', icon: 'sun', group: 'everyday', w: 1000, h: 660, single: true, desc: 'Weather forecast', keywords: 'kweather weather forecast rain snow temperature',
      render(win) {
        win.el.classList.add('ro-weather');
        kTitle(win, null, 'Weather');
        let sel = wxPlaces[0], sugg = [], si = 0;
        win.body.innerHTML = `<div class="ro-wx"><aside class="ro-wx-side"><div class="ro-wx-h">Locations</div><div class="ro-wx-find">${ico('search', 15)}<input placeholder="Search for a place…" spellcheck="false" autocomplete="off"><div class="ro-wx-sugg" hidden></div></div><div class="ro-wx-list"></div><div class="ro-wx-src">Forecast: met.no · in this preview, made-up values</div></aside><main class="ro-wx-main"></main></div>`;
        const B = win.body, input = $('.ro-wx-find input', B), sbox = $('.ro-wx-sugg', B);
        const P = (n) => PLACES.find((x) => x.name === n);
        function list() {
          $('.ro-wx-list', B).innerHTML = wxPlaces.map((n) => { const p = P(n), f = forecast(p); return `<div class="ro-wx-loc${n === sel ? ' on' : ''}" data-loc="${esc(n)}">${wxIcon(f.now.code, f.now.night, 26)}<div><b>${esc(n)}</b><small>${esc(p.country)} · ${two(f.local.getHours())}:${two(f.local.getMinutes())}</small></div><span>${f.now.t}°</span><button data-del="${esc(n)}" title="Remove">${ico('close', 12)}</button></div>`; }).join('');
        }
        function main() {
          const p = P(sel), f = forecast(p), n = f.now, d0 = f.days[0];
          $('.ro-wx-main', B).innerHTML = `
            <section class="ro-wx-now"><div class="ro-wx-big">${wxIcon(n.code, n.night, 92)}<div><div class="ro-wx-place">${esc(p.name)}<small>${esc(p.country)}</small></div><div class="ro-wx-temp">${n.t}<sup>°C</sup></div><div class="ro-wx-cond">${WX[n.code]} · Feels like ${n.feels}°</div><div class="ro-wx-hl">High ${d0.hi}° · Low ${d0.lo}°</div></div></div>
              <div class="ro-wx-facts">${[['Humidity', n.hum + '%', 'wave'], ['Wind', `${n.wind} km/h ${n.dir}`, 'wave'], ['Pressure', n.hpa + ' hPa', 'gauge'], ['UV index', String(n.uv), 'sun'], ['Precipitation', n.pop + '%', 'wave'], ['Visibility', n.vis + ' km', 'eye'], ['Sunrise', hm(f.rise), 'sun'], ['Sunset', hm(f.set), 'moon']].map(([k, v, ic]) => `<div>${ico(ic, 15)}<span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div></section>
            <h3 class="ro-wx-sh">Hourly</h3><div class="ro-wx-hours">${f.hours.map((h, i) => `<div class="ro-wx-hour">${i ? `<span>${two(h.h)}:00</span>` : '<span>Now</span>'}${wxIcon(h.code, h.night, 30)}<b>${h.t}°</b><small>${h.pop >= 20 ? h.pop + '%' : '&nbsp;'}</small></div>`).join('')}</div>
            <h3 class="ro-wx-sh">Daily</h3><div class="ro-wx-days">${f.days.map((d, i) => { const dt = new Date(f.local.getTime() + i * 864e5); return `<div class="ro-wx-day"><span>${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[dt.getDay()]}</span><small>${dt.getDate()} ${MON[dt.getMonth()]}</small>${wxIcon(d.code, false, 36)}<em>${WX[d.code]}</em><b>${d.hi}°</b><i>${d.lo}°</i><small class="p">${d.pop >= 20 ? ico('wave', 11) + ' ' + d.pop + '%' : '&nbsp;'}</small></div>`; }).join('')}</div>`;
        }
        const showSugg = () => {
          const q = input.value.trim().toLowerCase();
          sugg = q ? PLACES.filter((p) => (p.name + ' ' + p.country).toLowerCase().includes(q)).sort((a, b) => (a.name.toLowerCase().startsWith(q) ? -1 : 0) - (b.name.toLowerCase().startsWith(q) ? -1 : 0)).slice(0, 7) : [];
          si = 0; sbox.hidden = !q;
          sbox.innerHTML = sugg.length ? sugg.map((p, i) => { const k = p.name.toLowerCase().indexOf(q); const nm = k >= 0 ? esc(p.name.slice(0, k)) + '<mark>' + esc(p.name.slice(k, k + q.length)) + '</mark>' + esc(p.name.slice(k + q.length)) : esc(p.name); return `<button data-add="${esc(p.name)}" class="${i === si ? 'on' : ''}">${ico('location', 14)}<span>${nm}, ${esc(p.country)}</span>${wxPlaces.includes(p.name) ? '<small>added</small>' : ''}</button>`; }).join('') : '<div class="ro-wx-none">No place found. Try a bigger city nearby.</div>';
        };
        const add = (n) => { if (!wxPlaces.includes(n)) wxPlaces.push(n); sel = n; input.value = ''; sbox.hidden = true; list(); main(); };
        input.addEventListener('input', showSugg);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!sugg.length) return; si = (si + (e.key === 'ArrowDown' ? 1 : -1) + sugg.length) % sugg.length; $$('[data-add]', sbox).forEach((b, i) => b.classList.toggle('on', i === si)); }
          else if (e.key === 'Enter') { e.preventDefault(); if (sugg[si]) add(sugg[si].name); }
          else if (e.key === 'Escape') { input.value = ''; sbox.hidden = true; }
        });
        B.addEventListener('click', (e) => {
          const a = e.target.closest('[data-add]'); if (a) return add(a.dataset.add);
          const d = e.target.closest('[data-del]'); if (d) { e.stopPropagation(); if (wxPlaces.length > 1) { wxPlaces = wxPlaces.filter((x) => x !== d.dataset.del); if (sel === d.dataset.del) sel = wxPlaces[0]; list(); main(); } return; }
          const l = e.target.closest('[data-loc]'); if (l) { sel = l.dataset.loc; list(); main(); }
          if (!e.target.closest('.ro-wx-find')) sbox.hidden = true;
        });
        list(); main();
        every(win, 60000, () => { list(); });
      },
    });

    // ================================================================ RIVEN Clock (apps/clock/Main.qml)
    let clockCities = ['Europe/London', 'America/New_York', 'Asia/Tokyo'];
    const alarms = [];
    R.app({
      id: 'clock', name: 'Clock', icon: 'clock', group: 'everyday', w: 880, h: 650, single: true, desc: 'World clock, alarms, timer and stopwatch', keywords: 'clock alarm timer stopwatch world time zone',
      render(win) {
        win.el.classList.add('ro-clockapp');
        kTitle(win, null, 'Clock');
        const tabs = [['world', 'World'], ['alarms', 'Alarms'], ['timer', 'Timer'], ['stopwatch', 'Stopwatch']];
        win.body.innerHTML = `<div class="ro-cl"><div class="ro-cl-tabs">${tabs.map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join('')}</div>
          <div class="ro-cl-pane" data-pane="world"><div class="ro-cl-top"><div><div class="ro-cl-now"><span class="t"></span><span class="s"></span></div><div class="ro-cl-date"></div></div>
            <div class="ro-cl-map"><svg viewBox="0 0 360 180" preserveAspectRatio="none"><path class="land" d="${WORLD}"/><path class="night"/></svg><div class="ro-cl-pins"></div></div></div>
            <div class="ro-cl-cities"></div><div class="ro-cl-add"><input placeholder="Add a city…" spellcheck="false" autocomplete="off"><div class="ro-cl-match"></div></div></div>
          <div class="ro-cl-pane" data-pane="alarms" hidden><div class="ro-cl-new"><button class="ro-cl-spin" data-spin="h"><i>▲</i><b></b><i>▼</i></button><button class="ro-cl-spin" data-spin="m"><i>▲</i><b></b><i>▼</i></button>
            <div class="ro-cl-newr"><div class="ro-cl-days">${'MTWTFSS'.split('').map((d, i) => `<button data-day="${i}">${d}</button>`).join('')}</div><div class="ro-cl-row"><input class="ro-cl-label" placeholder="Label (e.g. Wake up)" maxlength="60"><button class="ro-cl-acc" data-addalarm>Add alarm</button></div></div></div><div class="ro-cl-alarms"></div></div>
          <div class="ro-cl-pane" data-pane="timer" hidden><div class="ro-cl-dial"><svg viewBox="0 0 280 280"><circle cx="140" cy="140" r="124" class="bg"/><circle cx="140" cy="140" r="124" class="fg"/></svg><b></b></div>
            <div class="ro-cl-presets">${[60, 300, 600, 900, 1800, 3600].map((s) => `<button data-preset="${s}">${s >= 3600 ? '1 h' : s / 60 + ' min'}</button>`).join('')}</div>
            <div class="ro-cl-btns"><button class="ro-cl-acc" data-t="start">Start</button><button data-t="reset">Reset</button></div></div>
          <div class="ro-cl-pane" data-pane="stopwatch" hidden><div class="ro-cl-sw">00:00.00</div><div class="ro-cl-btns ro-cl-swb"><button class="ro-cl-acc" data-sw="start">Start</button><button data-sw="lap">Reset</button></div><div class="ro-cl-laps"></div></div>
        </div>`;
        const B = win.body; let tab = 'world';
        const setTab = (k) => { tab = k; $$('[data-tab]', B).forEach((b) => b.classList.toggle('on', b.dataset.tab === k)); $$('[data-pane]', B).forEach((p) => { p.hidden = p.dataset.pane !== k; }); };
        setTab('world');
        // world
        const lz = localZone(), cityName = (tz) => tz.split('/').pop().replace(/_/g, ' ');
        const drawNight = (now) => {
          const start = Date.UTC(now.getUTCFullYear(), 0, 0), day = (now.getTime() - start) / 864e5, decl = (-23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10)) * Math.PI) / 180;
          const subLon = -15 * (now.getUTCHours() + now.getUTCMinutes() / 60 - 12); let d = '';
          for (let x = 0; x <= 360; x += 2) { const lon = x - 180, lat = (Math.atan(-Math.cos(((lon - subLon) * Math.PI) / 180) / Math.tan(decl)) * 180) / Math.PI; d += (x ? 'L' : 'M') + x + ' ' + (90 - lat).toFixed(1); }
          d += decl > 0 ? 'L360 180L0 180Z' : 'L360 0L0 0Z'; $('.ro-cl-map .night', B).setAttribute('d', d);
        };
        const pin = (tz, you) => { const p = placeByTz(tz); if (!p) return ''; return `<span class="ro-cl-pin${you ? ' you' : ''}" style="left:${((p.lon + 180) / 360) * 100}%;top:${((90 - p.lat) / 180) * 100}%">${you ? '' : `<em>${esc(cityName(tz))}</em>`}</span>`; };
        const drawCities = () => {
          const now = new Date();
          $('.ro-cl-pins', B).innerHTML = clockCities.map((c) => pin(c)).join('') + pin(lz, true);
          $('.ro-cl-cities', B).innerHTML = clockCities.map((tz, i) => {
            const off = tzOffset(tz, now), t = new Date(now.getTime() + now.getTimezoneOffset() * 60000 + off * 1000), day = t.getHours() >= 7 && t.getHours() < 19, diff = Math.round((off + now.getTimezoneOffset() * 60) / 3600);
            return `<div class="ro-cl-city ${day ? 'day' : 'night'}"><div><b>${esc(cityName(tz))}</b><small>${diff === 0 ? 'Same time' : (diff > 0 ? '+' : '') + diff + ' h'}</small></div><i class="ro-cl-orb"></i><span class="t">${two(t.getHours())}:${two(t.getMinutes())}</span><button data-rmcity="${i}" title="Remove">×</button></div>`;
          }).join('');
        };
        const tickWorld = () => {
          const now = new Date();
          $('.ro-cl-now .t', B).textContent = two(now.getHours()) + ':' + two(now.getMinutes()); $('.ro-cl-now .s', B).textContent = two(now.getSeconds());
          $('.ro-cl-date', B).textContent = `${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()} · ${lz.replace(/_/g, ' ')}`;
          if (now.getSeconds() === 0 || !tickWorld.done) { drawNight(now); drawCities(); tickWorld.done = true; }
        };
        const cityIn = $('.ro-cl-add input', B), matches = $('.ro-cl-match', B);
        cityIn.addEventListener('input', () => { const q = cityIn.value.toLowerCase(); matches.innerHTML = q.length < 2 ? '' : PLACES.filter((p) => p.name.toLowerCase().startsWith(q)).slice(0, 6).map((p) => `<button data-addcity="${esc(p.tz)}" data-label="${esc(p.name)}">${esc(p.name)}</button>`).join(''); });
        // alarms
        const al = { h: 7, m: 30, days: 31 };
        const drawAlarms = () => {
          $('[data-spin=h] b', B).textContent = two(al.h); $('[data-spin=m] b', B).textContent = two(al.m);
          $$('[data-day]', B).forEach((b) => b.classList.toggle('on', (al.days & (1 << +b.dataset.day)) !== 0));
          $('.ro-cl-alarms', B).innerHTML = alarms.length ? alarms.map((a, i) => `<div class="ro-cl-alarm${a.on ? '' : ' off'}"><span class="t">${two(a.h)}:${two(a.m)}</span><div><b>${esc(a.label)}</b><small>${a.days === 127 ? 'Every day' : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].filter((d, k) => a.days & (1 << k)).join(' ')}</small></div><button class="ro-cl-sw-t${a.on ? ' on' : ''}" data-tog="${i}"><i></i></button><button class="ro-cl-del" data-delal="${i}">Delete</button></div>`).join('') : '<p class="ro-cl-empty">No alarms yet. They ring even when Clock is closed.</p>';
        };
        // timer
        const tm = { total: 300, left: 300, run: false };
        const C = 2 * Math.PI * 124, drawTimer = () => { const s = Math.ceil(tm.left); $('.ro-cl-dial b', B).textContent = two(Math.floor(s / 60)) + ':' + two(s % 60); $('.ro-cl-dial .fg', B).style.strokeDasharray = `${(tm.total ? tm.left / tm.total : 0) * C} ${C}`; $('[data-t=start]', B).textContent = tm.run ? 'Pause' : 'Start'; };
        // stopwatch
        const sw = { ms: 0, started: 0, run: false, laps: [] };
        const fmtSw = (t) => two(Math.floor(t / 60000)) + ':' + two(Math.floor(t / 1000) % 60) + '.' + two(Math.floor(t / 10) % 100);
        const drawSw = () => { $('.ro-cl-sw', B).textContent = fmtSw(sw.ms); $('[data-sw=start]', B).textContent = sw.run ? 'Stop' : 'Start'; $('[data-sw=lap]', B).textContent = sw.run ? 'Lap' : 'Reset'; $('.ro-cl-laps', B).innerHTML = sw.laps.slice(0, 8).map((l, i) => `<div>Lap ${sw.laps.length - i}   ${fmtSw(l)}</div>`).join(''); };
        B.addEventListener('click', (e) => {
          const t = e.target.closest('[data-tab]'); if (t) return setTab(t.dataset.tab);
          const ac = e.target.closest('[data-addcity]'); if (ac) { if (!clockCities.includes(ac.dataset.addcity)) clockCities.push(ac.dataset.addcity); cityIn.value = ''; matches.innerHTML = ''; return drawCities(); }
          const rc = e.target.closest('[data-rmcity]'); if (rc) { clockCities.splice(+rc.dataset.rmcity, 1); return drawCities(); }
          const sp = e.target.closest('[data-spin]'); if (sp) { const k = sp.dataset.spin, max = k === 'h' ? 23 : 59, up = e.clientY < sp.getBoundingClientRect().top + sp.offsetHeight / 2; al[k] = (al[k] + (up ? 1 : max) + max + 1) % (max + 1); return drawAlarms(); }
          const dy = e.target.closest('[data-day]'); if (dy) { al.days ^= 1 << +dy.dataset.day; return drawAlarms(); }
          if (e.target.closest('[data-addalarm]')) { const lab = $('.ro-cl-label', B); alarms.push({ h: al.h, m: al.m, days: al.days, label: lab.value || 'Alarm', on: true }); lab.value = ''; return drawAlarms(); }
          const tg = e.target.closest('[data-tog]'); if (tg) { alarms[+tg.dataset.tog].on = !alarms[+tg.dataset.tog].on; return drawAlarms(); }
          const da = e.target.closest('[data-delal]'); if (da) { alarms.splice(+da.dataset.delal, 1); return drawAlarms(); }
          const pr = e.target.closest('[data-preset]'); if (pr) { tm.total = tm.left = +pr.dataset.preset; tm.run = false; return drawTimer(); }
          const tb = e.target.closest('[data-t]'); if (tb) { if (tb.dataset.t === 'start') { if (tm.left <= 0) tm.left = tm.total; tm.run = !tm.run; } else { tm.run = false; tm.left = tm.total; } return drawTimer(); }
          const sb = e.target.closest('[data-sw]'); if (sb) { if (sb.dataset.sw === 'start') { if (!sw.run) sw.started = Date.now() - sw.ms; sw.run = !sw.run; } else if (sw.run) sw.laps.unshift(sw.ms); else { sw.ms = 0; sw.laps = []; } return drawSw(); }
        });
        B.addEventListener('wheel', (e) => { const sp = e.target.closest('[data-spin]'); if (!sp) return; e.preventDefault(); const k = sp.dataset.spin, max = k === 'h' ? 23 : 59; al[k] = (al[k] + (e.deltaY < 0 ? 1 : -1) + max + 1) % (max + 1); drawAlarms(); }, { passive: false });
        tickWorld(); drawAlarms(); drawTimer(); drawSw();
        every(win, 250, () => { if (tab === 'world') tickWorld(); });
        const bg = setInterval(() => {   // timer + stopwatch keep running while the window is hidden, like the real app
          if (win.closing) return clearInterval(bg);
          if (tm.run) { tm.left -= 0.1; if (tm.left <= 0) { tm.left = 0; tm.run = false; R.notify({ app: 'Clock', icon: 'clock', title: 'Timer finished', body: 'Your timer has finished.' }); } if (tab === 'timer') drawTimer(); }
          if (sw.run) { sw.ms = Date.now() - sw.started; if (tab === 'stopwatch') $('.ro-cl-sw', B).textContent = fmtSw(sw.ms); }
        }, 100);
        win.onClose(() => clearInterval(bg));
      },
    });

    // ================================================================ RIVEN Music (apps/music/Main.qml)
    const TRACKS = [
      ['Static Bloom', 'Hollow Tide', 'Night Drive', 221], ['Sodium Lights', 'Hollow Tide', 'Night Drive', 242], ['Overpass', 'Hollow Tide', 'Night Drive', 195], ['Last Exit', 'Hollow Tide', 'Night Drive', 308],
      ['Fault Lines', 'Kestrel Park', 'Fault Lines', 238], ['Glass Harbour', 'Kestrel Park', 'Fault Lines', 260], ['Low Orbit', 'Kestrel Park', 'Fault Lines', 213],
      ['Idle Hum', 'Mira Vale', 'Quiet Machines', 178], ['Cold Boot', 'Mira Vale', 'Quiet Machines', 227], ['Night Shift', 'Mira Vale', 'Quiet Machines', 251],
    ].map(([title, artist, album, len]) => ({ title, artist, album, len }));
    const LYRICS = { 'Static Bloom': [[0, '♪'], [9, 'Headlights on the wet tarmac'], [15, 'Every sign is humming low'], [21, 'Radio static, violet glow'], [27, 'Nowhere left that we should go'], [34, '♪'], [40, 'Hold the wheel and let it bloom'], [46, 'All the noise inside the room'], [52, 'Turns to light, turns to light'], [58, 'Static bloom across the night'], [66, '♪'], [80, 'Headlights on the wet tarmac'], [86, 'Every exit, every road'], [92, 'Static bloom, we let it go']] };
    const music = { cur: -1, pos: 0, playing: false, shuffle: false };
    R.app({
      id: 'music', name: 'Music', icon: 'music', group: 'everyday', w: 1060, h: 710, single: true, desc: 'Your music library', keywords: 'music player songs albums lyrics mpris',
      render(win) {
        win.el.classList.add('ro-musicapp');
        kTitle(win, null, 'Music');
        win.body.innerHTML = `<div class="ro-mu"><aside class="ro-mu-side"><div class="ro-mu-h"><b>Library</b><small>${TRACKS.length} songs</small></div><input class="ro-mu-search" placeholder="Search songs, artists, albums" spellcheck="false"><div class="ro-mu-list"></div></aside>
          <main class="ro-mu-main"><div class="ro-mu-top"><div class="ro-mu-cover">${RO.mark(90)}</div><div class="ro-mu-info"><div class="ro-mu-title"></div><div class="ro-mu-sub"></div><div class="ro-mu-bars">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div></div></div>
            <div class="ro-mu-seek"><div><i></i></div></div><div class="ro-mu-ctl"><span class="a"></span><div class="ro-mu-btns"><button data-c="shuffle" title="Shuffle">${ico('refresh', 17)}</button><button data-c="prev" title="Previous">${ico('left', 18)}</button><button data-c="play" class="ro-mu-play" title="Play">${ico('play', 20)}</button><button data-c="next" class="ro-flip" title="Next">${ico('left', 18)}</button></div><span class="b"></span></div>
            <div class="ro-mu-lyr"><div class="ro-mu-lyrin"></div></div></main></div>`;
        const B = win.body, q = $('.ro-mu-search', B);
        const fmt = (s) => Math.floor(s / 60) + ':' + two(Math.floor(s % 60));
        const track = () => TRACKS[music.cur];
        function drawList() {
          const f = q.value.toLowerCase(); let alb = null;
          $('.ro-mu-list', B).innerHTML = TRACKS.map((t, i) => ({ t, i })).filter(({ t }) => !f || (t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(f)).map(({ t, i }) => { const head = t.album !== alb ? `<div class="ro-mu-alb">${esc(t.album)}</div>` : ''; alb = t.album; return head + `<button class="ro-mu-tr${i === music.cur ? ' on' : ''}" data-tr="${i}"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`; }).join('');
        }
        function drawNow() {
          const t = track();
          $('.ro-mu-title', B).textContent = t ? t.title : 'Nothing playing';
          $('.ro-mu-sub', B).textContent = t ? [t.artist, t.album].join(' · ') : 'Pick a song on the left';
          $('.ro-mu-play', B).innerHTML = music.playing ? '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.4"/></svg>' : ico('play', 20);
          $('[data-c=shuffle]', B).classList.toggle('on', music.shuffle);
          B.querySelector('.ro-mu').classList.toggle('playing', music.playing);
          syncMedia();
          const ly = t && LYRICS[t.title];
          $('.ro-mu-lyrin', B).innerHTML = ly ? ly.map((l, i) => `<p data-l="${i}">${esc(l[1])}</p>`).join('') : `<div class="ro-mu-nolyr">${t ? 'No lyrics for this song. Put a .lrc file with the same name next to it and the words scroll along.' : ''}</div>`;
          drawPos();
        }
        function drawPos() {
          const t = track(), len = t ? t.len : 0;
          $('.ro-mu-seek i', B).style.width = (len ? (music.pos / len) * 100 : 0) + '%';
          $('.ro-mu-ctl .a', B).textContent = fmt(music.pos); $('.ro-mu-ctl .b', B).textContent = fmt(len);
          const ly = t && LYRICS[t.title]; if (!ly) return;
          let li = -1; ly.forEach((l, i) => { if (l[0] <= music.pos + 0.15) li = i; });
          const ps = $$('.ro-mu-lyrin p', B); ps.forEach((p, i) => p.classList.toggle('on', i === li));
          if (ps[li]) { const box = $('.ro-mu-lyr', B); $('.ro-mu-lyrin', B).style.transform = `translateY(${box.clientHeight * 0.4 - ps[li].offsetTop - ps[li].offsetHeight / 2}px)`; }
        }
        const play = (i) => { music.cur = i; music.pos = 0; music.playing = true; drawList(); drawNow(); };
        const next = () => play(music.shuffle ? Math.floor(Math.random() * TRACKS.length) : (music.cur + 1) % TRACKS.length);
        const prev = () => { if (music.pos > 3) { music.pos = 0; drawPos(); } else play(music.cur > 0 ? music.cur - 1 : TRACKS.length - 1); };
        const toggle = () => { if (music.cur < 0) return play(0); music.playing = !music.playing; drawNow(); };
        // shared now-playing state: Quick Settings media card (RO.media) and the dock pill (RO.nowPlaying)
        function syncMedia(closing) {
          const t = track();
          if (!t || closing) { if (RO.media) RO.media.playing = false; RO.media = null; RO.nowPlaying = null; }
          else {
            RO.media = { title: t.title, artist: t.artist, playing: music.playing, art: R.ui.art(t.album, ''), toggle, next, prev };
            RO.nowPlaying = { title: t.title, artist: t.artist, player: 'Music', playing: music.playing };
          }
          R.emit('ro:media', RO.media); R.emit('wins');
        }
        win.onClose(() => { music.playing = false; syncMedia(true); });
        q.addEventListener('input', drawList);
        B.addEventListener('click', (e) => {
          const t = e.target.closest('[data-tr]'); if (t) return play(+t.dataset.tr);
          const c = e.target.closest('[data-c]'); if (c) { const k = c.dataset.c; if (k === 'play') toggle(); else if (k === 'next') next(); else if (k === 'prev') prev(); else { music.shuffle = !music.shuffle; drawNow(); } return; }
          const sk = e.target.closest('.ro-mu-seek'); if (sk && track()) { const r = sk.getBoundingClientRect(); music.pos = ((e.clientX - r.left) / r.width) * track().len; drawPos(); }
        });
        win.el.addEventListener('keydown', (e) => { if (e.target.closest('input')) return; if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev(); });
        win.el.tabIndex = -1;
        every(win, 250, () => { if (!music.playing || !track()) return; music.pos += 0.25; if (music.pos >= track().len) next(); else drawPos(); });
        win.onArgs = (a) => { if (a.file) { const i = TRACKS.findIndex((t) => a.file.toLowerCase().startsWith(t.title.toLowerCase().replace(/ /g, '-'))); play(i >= 0 ? i : 0); } };
        drawList(); drawNow();
        if (win.args.file) win.onArgs(win.args);
      },
    });

    // ================================================================ Install RIVEN (Calamares + RIVEN branding)
    R.app({
      id: 'installer', name: 'Install RIVEN', icon: 'download', group: 'system', w: 1024, h: 712, single: true, desc: 'Install RIVEN Linux on this computer', keywords: 'install installer setup disk calamares',
      render(win) {
        win.el.classList.add('ro-installer');
        kTitle(win, null, 'Install RIVEN Linux');
        const ROWS = [['Start'], ['Disk'], ['You', ['Time zone', 'Keyboard', 'Name, password']], ['Check'], ['Install'], ['Done']];
        const PAGES = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [3, 0], [4, 0], [5, 0]];      // [row, part]
        const DISK = { name: 'nvme0n1', size: 953.87, label: 'Samsung SSD 980 PRO 1TB' };
        // Calamares draws partitions in its own fixed colours
        const PARTS = [{ n: 'nvme0n1p1', s: 0.1, fs: 'fat32', note: 'EFI', col: '#3A7FC1' }, { n: 'nvme0n1p2', s: 0.016, fs: 'unknown', col: '#2EAD63' }, { n: 'nvme0n1p3', s: 952.98, fs: 'ntfs', note: 'Windows', col: '#C9CF3E', win: true }, { n: 'nvme0n1p4', s: 0.77, fs: 'ntfs', col: '#42B0E8' }];
        const st = { page: 0, lang: 'American English', choice: 'along', picked: null, riven: 400, crypt: false, region: 'Europe', city: 'London', kbModel: 'Generic 105-key PC', kb: 'English (US)', name: '', login: '', loginEdited: false, pw1: '', pw2: '', auto: false, progress: 0, status: '', slide: 0, restart: true };
        win.body.innerHTML = `<div class="ro-ins"><aside class="ro-ins-side"><div class="ro-ins-head"><span class="ro-ins-logo">${RO.mark(28)}</span><b>R I V E N</b><small>INSTALL</small></div><div class="ro-ins-steps"></div><div class="ro-ins-ver">RIVEN Linux 1.0</div></aside>
          <div class="ro-ins-main"><div class="ro-ins-page"></div><div class="ro-ins-nav"><button data-nav="back"><u>B</u>ack</button><button data-nav="next" class="ro-ins-next"><u>N</u>ext</button><button data-nav="cancel"><u>C</u>ancel</button></div></div><div class="ro-ins-dlg" hidden></div></div>`;
        const B = win.body, pageEl = $('.ro-ins-page', B);
        const valid = () => {
          const p = st.page;
          if (p === 1) return st.choice === 'erase' || st.picked != null;
          if (p === 4) return st.name.trim().length > 0 && /^[a-z_][a-z0-9_-]*$/.test(st.login) && st.pw1.length >= 8 && st.pw1 === st.pw2;
          return true;
        };
        function steps() {
          const [row, part] = PAGES[st.page];
          $('.ro-ins-steps', B).innerHTML = ROWS.map(([t, parts], i) => { const cur = i === row, done = i < row; return `<div class="ro-ins-step${cur ? ' cur' : ''}${done ? ' done' : ''}${i === ROWS.length - 1 ? ' last' : ''}${cur && parts ? ' tall' : ''}"><i class="m">${done ? '✓' : cur ? '<b></b>' : ''}</i><span>${t}</span>${cur && parts ? `<em>${part + 1}/${parts.length}  ${parts[part]}</em>` : ''}</div>`; }).join('');
        }
        const gib = (n) => (n >= 1 ? n.toFixed(2) + ' GiB' : Math.round(n * 1024) + ' MiB');
        const bar = (parts, opts) => `<div class="ro-ins-bar${opts && opts.click ? ' click' : ''}">${parts.map((p, i) => `<span style="flex:${Math.max(p.s, DISK.size * 0.012)};--c:${p.col}" ${opts && opts.click ? `data-part="${i}"` : ''} class="${st.picked === i && opts && opts.click ? 'picked' : ''}">${p.div ? '<i class="ro-ins-div" data-div></i>' : ''}</span>`).join('')}</div>`;
        const key = (parts) => `<div class="ro-ins-key">${parts.map((p) => `<div><i style="background:${p.col}"></i><b>${esc(p.label || p.n)}</b><small>${gib(p.s)}  ${p.fs}</small></div>`).join('')}</div>`;
        const after = () => {
          if (st.choice === 'erase') return [{ n: 'EFI', label: 'EFI system', s: 0.3, fs: 'fat32', col: '#3A7FC1' }, { n: 'RIVEN', label: 'RIVEN', s: DISK.size - 0.3, fs: 'btrfs', col: '#C3402F' }];
          if (st.picked == null) return PARTS;
          const w = PARTS[st.picked];
          if (st.choice === 'replace') return PARTS.map((p, i) => (i === st.picked ? { n: p.n, label: 'RIVEN', s: p.s, fs: 'btrfs', col: '#C3402F' } : p));
          return PARTS.slice(0, st.picked).concat([{ n: w.n, label: 'Windows (' + w.n + ')', s: w.s - st.riven, fs: 'ntfs', col: w.col, div: true }, { n: 'RIVEN', label: 'RIVEN', s: st.riven, fs: 'btrfs', col: '#C3402F' }], PARTS.slice(st.picked + 1));
        };
        const tick = (ok) => (ok ? '<span class="ro-ins-ok">✓</span>' : '');
        const loginFrom = (n) => { const w = n.trim().toLowerCase().normalize('NFD').replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean); return w.length ? w[0] + (w[1] ? w[1][0] : '') : ''; };
        function page() {
          const p = st.page; let h = '';
          if (p === 0) h = `<div class="ro-ins-welcome"><h1>Install RIVEN Linux 1.0</h1>
            <p>RIVEN Linux can go <b>next to Windows</b>: Windows and your files stay, and each time the PC starts you pick which one to use. Or it can have the whole disk.</p>
            <p>Three short steps: <b>Disk</b>, <b>You</b> and <b>Check</b>. Nothing on your disk changes until you press <b>Install</b> on Check.</p>
            <p><b>Before you start:</b> back up important files, plug in a laptop, and shut Windows down fully (in Windows, hold Shift while you click Shut down).</p>
            <div class="ro-ins-hero"><span class="mk">${RO.mark(64)}</span><span class="wm">${window.RivenBrand && RivenBrand.wordmarkSvg ? RivenBrand.wordmarkSvg(30) : '<b>RIVEN</b>'}</span><small>INSTALL · 1.0</small></div>
            <div class="ro-ins-lang"><span>${ico('globe2', 22)}</span><select data-f="lang">${['American English', 'British English', 'Deutsch', 'Español', 'Français', 'Italiano', 'Nederlands', 'Polski', 'Português', 'Svenska'].map((l) => `<option${l === st.lang ? ' selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
          else if (p === 1) {
            const ch = [['along', '<b>Next to Windows</b> (recommended)', 'Keeps Windows and all your files. RIVEN 1.0 gets part of the free space: you choose how much below. Each time the PC starts, you pick which one to use.'],
              ['replace', '<b>Replace one part of the disk</b> (for experts)', 'Deletes everything on the part you click below and puts RIVEN 1.0 there.'],
              ['erase', '<b>Use the whole disk</b>', 'Deletes <b class="ro-ins-red">everything</b> on this disk, Windows and all files included, and puts only RIVEN there.<br>Want to keep Windows but see no <b>Next to Windows</b> above? Stop here: Windows is locked (BitLocker) or the disk is too full.']];
            const ins = st.choice === 'erase' ? '' : st.choice === 'along' ? 'Click Windows in the top bar (usually the biggest part). Then drag the divider in the bottom bar to share the space.' : 'Click the part in the top bar that RIVEN should replace.';
            const aft = after();
            h = `<div class="ro-ins-disk"><div class="ro-ins-row"><label>Install on <u>d</u>isk:</label><select><option>${DISK.name} - ${DISK.size.toFixed(2)} GiB (/dev/${DISK.name})</option></select></div>
              <p class="ro-ins-q">This disk has <b>Windows Boot Manager</b> on it. Where should RIVEN go?</p>
              <div class="ro-ins-choices">${ch.map(([k, t, d]) => `<label class="ro-ins-choice${st.choice === k ? ' on' : ''}"><input type="radio" name="ch" value="${k}"${st.choice === k ? ' checked' : ''}><i class="ro-ins-radio"></i><span class="ro-ins-chic ro-ins-${k}"></span><span>${t}<br>${d}</span></label>`).join('')}</div>
              <div class="ro-ins-fill"></div>
              <label class="ro-ins-check"><input type="checkbox" data-f="crypt"${st.crypt ? ' checked' : ''}><i></i>Lo<u>c</u>k RIVEN with a disk password (asked at every start)</label>
              ${st.crypt ? '<div class="ro-ins-pw2"><input type="password" placeholder="Disk password"><input type="password" placeholder="Disk password again"></div>' : ''}
              ${ins ? `<p class="ro-ins-hint"><b>${ins}</b></p>` : ''}
              <div class="ro-ins-bars"><label>Now:</label>${bar(PARTS, { click: st.choice !== 'erase' })}<span></span>${key(PARTS)}<label>After installing:</label>${bar(aft)}${st.picked != null || st.choice === 'erase' ? `<span></span>${key(aft.filter((x) => x.label))}` : ''}</div></div>`;
          } else if (p === 2) {
            const cities = PLACES.filter((c) => c.tz.startsWith(st.region + '/'));
            const cur = PLACES.find((c) => c.name === st.city) || cities[0];
            h = `<div class="ro-ins-tz"><div class="ro-ins-map"><svg viewBox="0 0 360 180" preserveAspectRatio="none"><path d="${WORLD}"/></svg><i class="ro-ins-band" style="left:${((cur.lon + 180) / 360) * 100}%"></i><span class="ro-ins-pin" style="left:${((cur.lon + 180) / 360) * 100}%;top:${((90 - cur.lat) / 180) * 100}%"><em>${esc(cur.name)}</em></span></div>
              <div class="ro-ins-row2"><label>Part of the world:</label><select data-f="region">${['Africa', 'America', 'Asia', 'Atlantic', 'Australia', 'Europe', 'Pacific'].map((r) => `<option${r === st.region ? ' selected' : ''}>${r}</option>`).join('')}</select><label>Nearest city:</label><select data-f="city">${cities.map((c) => `<option${c.name === cur.name ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
              <div class="ro-ins-lr"><span>Language: ${esc(st.lang)} (United States)</span><button data-sim="Language">C<u>h</u>ange...</button></div><div class="ro-ins-lr"><span>Dates and numbers: ${esc(st.lang)} (United States)</span><button data-sim="Dates and numbers">C<u>h</u>ange...</button></div></div>`;
          } else if (p === 3) {
            const L = ['English (US)', 'English (UK)', 'German', 'French', 'Spanish', 'Italian', 'Dutch', 'Polish', 'Portuguese', 'Swedish', 'Swiss German'];
            const rowsK = ['`1234567890-=', 'qwertyuiop[]', 'asdfghjkl;\'#', 'zxcvbnm,./'];
            h = `<div class="ro-ins-kb"><div class="ro-ins-kbimg">${rowsK.map((r, i) => `<div style="padding-left:${i * 14}px">${r.split('').map((c) => `<i>${esc(c)}</i>`).join('')}</div>`).join('')}<div><i class="sp"></i></div></div>
              <div class="ro-ins-row2"><label>Keyboard type:</label><select data-f="kbModel"><option>Generic 105-key PC</option><option>Generic 104-key PC</option><option>Apple</option></select></div>
              <div class="ro-ins-kbl"><div class="ro-ins-list">${L.map((l) => `<button data-kb="${esc(l)}" class="${l === st.kb ? 'on' : ''}">${esc(l)}</button>`).join('')}</div><div class="ro-ins-list"><button class="on">Default</button><button>Extended</button><button>International (with dead keys)</button></div></div>
              <input class="ro-ins-test" placeholder="Type here to test your keys"></div>`;
          } else if (p === 4) {
            const lOk = /^[a-z_][a-z0-9_-]*$/.test(st.login), pwShort = st.pw1 && st.pw1.length < 8, pwDiff = st.pw2 && st.pw1 !== st.pw2;
            h = `<div class="ro-ins-you"><label>Your name</label><div class="ro-ins-in"><input data-f="name" value="${esc(st.name)}" placeholder="For example: Alex Morgan">${tick(st.name.trim())}</div>
              <label>Sign-in name (made from your name; you can change it)</label><div class="ro-ins-in"><input data-f="login" value="${esc(st.login)}" placeholder="alex">${tick(st.login && lOk)}${st.login && !lOk ? '<span class="ro-ins-err">Use only small letters (a to z), numbers, - and _.</span>' : ''}</div>
              <label>Password: at least 8 characters. You need it to sign in and to change settings.</label><div class="ro-ins-in"><input type="password" data-f="pw1" value="${esc(st.pw1)}" placeholder="Password"><input type="password" data-f="pw2" value="${esc(st.pw2)}" placeholder="Same password again">${tick(st.pw1.length >= 8 && st.pw1 === st.pw2)}${pwShort ? '<span class="ro-ins-err">Too short: use at least 8 characters.</span>' : pwDiff ? '<span class="ro-ins-err">The two passwords are not the same.</span>' : ''}</div>
              <p class="ro-ins-small">Type it twice, so a typing mistake is caught.</p>
              <label class="ro-ins-check"><input type="checkbox" data-f="auto"${st.auto ? ' checked' : ''}><i></i>Sign in automatically when the PC starts (anyone at the PC gets in without the password)</label>
              <p class="ro-ins-small">More people using this PC? You can add their accounts later.</p></div>`;
          } else if (p === 5) {
            const w = st.picked != null ? PARTS[st.picked] : null, mib = (g) => Math.round(g * 1024);
            const lines = st.choice === 'erase' ? [`Delete everything on <b>/dev/${DISK.name}</b> and make a new partition table`, `Make a new <b>${mib(0.3)} MiB</b> part for <b>/boot/efi</b>`, `Make a new <b>${mib(DISK.size - 0.3)} MiB</b> part, named <i>root</i>`, 'Install RIVEN on the <b>new</b> btrfs part']
              : st.choice === 'replace' ? [`Delete everything on <b>/dev/${w.n}</b>`, `Install RIVEN on <b>/dev/${w.n}</b> (btrfs)`, `Use the existing part <b>/dev/${PARTS[0].n}</b> for <b>/boot/efi</b>`]
                : [`Shrink <b>/dev/${w.n}</b> from <b>${mib(w.s)} MiB</b> to <b>${mib(w.s - st.riven)} MiB</b> to make room`, `Make a new <b>${mib(st.riven)} MiB</b> part on <b>/dev/${DISK.name}</b>, named <i>root</i>`, `Use the existing part <b>/dev/${PARTS[0].n}</b> for <b>/boot/efi</b>`, 'Install RIVEN on the <b>new</b> btrfs part'];
            h = `<div class="ro-ins-sum"><p class="ro-ins-lead"><b>Please check this.</b> Nothing has been changed yet. When you press <b>Install</b>, exactly these changes are made.</p>
              <h2>Disk</h2><div class="ro-ins-sumd"><p>${st.choice === 'erase' ? `Use the whole disk <b>/dev/${DISK.name}</b> (${DISK.label}) for RIVEN 1.0` : `Install RIVEN 1.0 <b>${st.choice === 'along' ? 'next to' : 'in place of a part of'}</b> the system already on disk <b>/dev/${DISK.name}</b> (${DISK.label})`}</p>
              <div class="ro-ins-bars"><label>Now:</label>${bar(PARTS)}<label>After installing:</label>${bar(after())}</div>${lines.map((l) => `<p>${l}</p>`).join('')}${st.crypt ? '<p>Lock the RIVEN part with a disk password</p>' : ''}</div>
              <h2>Time zone</h2><div class="ro-ins-box"><p>Time zone: ${st.region}/${esc(st.city.replace(/ /g, '_'))}</p><p>Language: ${esc(st.lang)} (United States)</p><p>Dates and numbers: ${esc(st.lang)} (United States)</p></div>
              <h2>Keyboard</h2><div class="ro-ins-box"><p>Keyboard type: ${esc(st.kbModel)}</p><p>Keyboard layout: ${esc(st.kb)}, Default</p></div></div>`;
          } else if (p === 6) {
            const S = [['INSTALLING', 'RIVEN is being installed.', 'This takes a few minutes. Keep the PC on (and a laptop plugged in). Only the changes you saw on the Check page are made.'], ['NEXT TO WINDOWS', 'Windows stays.', 'If Windows is on this PC, a short menu appears each time it starts: pick RIVEN or Windows. If you do nothing, RIVEN starts.'], ['UNDO', 'Every update can be undone.', 'RIVEN saves a restore point before and after each software update. If something breaks, go back to an earlier one in Control Center, Recovery. Your own files are not touched.'], ['PRIVATE', 'No account. No tracking.', 'RIVEN works fully offline. It only goes online for things you start, such as updates and downloads.']];
            const s = S[st.slide % 4];
            h = `<div class="ro-ins-exec"><div class="ro-ins-slide"><span class="mk">${RO.mark(56)}</span><small>${s[0]}</small><h2>${s[1]}</h2><p>${s[2]}</p><div class="ro-ins-dots">${S.map((_, i) => `<i class="${i === st.slide % 4 ? 'on' : ''}"></i>`).join('')}</div></div>
              <div class="ro-ins-prog"><div><i style="width:${st.progress}%"></i></div><span>${esc(st.status)}</span></div></div>`;
          } else {
            h = `<div class="ro-ins-done"><h1>Done</h1><p>RIVEN is installed.</p><p>Restart the PC. When the screen goes dark, take out the USB stick.</p><p>If Windows is still on this PC, a short menu at every start lets you pick <b>RIVEN</b> or <b>Windows</b>. If you do nothing, RIVEN starts.</p><p>(You can also keep trying RIVEN from the USB stick.)</p>
              <label class="ro-ins-check" title="Ticked: the PC restarts when you press Done."><input type="checkbox" data-f="restart"${st.restart ? ' checked' : ''}><i></i><u>R</u>estart now</label></div>`;
          }
          pageEl.innerHTML = h; pageEl.dataset.p = p;
          const nav = (k) => $(`[data-nav=${k}]`, B);
          const exec = p === 6, done = p === 7;
          nav('back').hidden = exec || done; nav('back').disabled = p === 0;
          nav('next').hidden = exec; nav('next').innerHTML = done ? '<u>D</u>one' : p === 5 ? '<u>I</u>nstall' : '<u>N</u>ext';
          nav('next').disabled = !valid(); nav('cancel').hidden = done; nav('cancel').disabled = exec;
          steps();
        }
        const dialog = (title, text, yes, no, onYes) => {
          const d = $('.ro-ins-dlg', B); d.hidden = false;
          d.innerHTML = `<div class="ro-ins-dbox"><span class="q">?</span><div><b>${title}</b><p>${text}</p><div class="ro-ins-dbtn"><button data-d="yes">${yes}</button><button data-d="no">${no}</button></div></div></div>`;
          d.onclick = (e) => { const b = e.target.closest('[data-d]'); if (!b) return; d.hidden = true; d.innerHTML = ''; if (b.dataset.d === 'yes') onYes(); };
        };
        let execT = null;
        const runInstall = () => {
          st.page = 6; st.progress = 0; st.slide = 0; page();
          const STEPS = [[3, 'Partitioning…'], [8, 'Shrinking Windows to make room…'], [12, 'Mounting the new parts…'], [60, 'Copying RIVEN to the disk…'], [66, 'Setting the time zone and keyboard…'], [72, 'Making your account…'], [80, 'Installing the boot menu…'], [90, 'Preparing the first start…'], [96, 'Taking the first restore point…'], [100, 'Finishing…']];
          let t = 0;
          execT = setInterval(() => {
            if (win.closing) return clearInterval(execT);
            t++; st.progress = Math.min(100, st.progress + 0.45 + Math.random() * 0.5);
            st.status = (STEPS.find((s) => st.progress <= s[0]) || STEPS[STEPS.length - 1])[1].replace('…', st.progress > 12 && st.progress <= 60 ? ` ${Math.round(((st.progress - 12) / 48) * 100)}%…` : '…');
            if (t % 45 === 0) st.slide++;
            if (st.progress >= 100) { clearInterval(execT); st.page = 7; page(); return; }
            const bar2 = $('.ro-ins-prog i', B), lab = $('.ro-ins-prog span', B);
            if (t % 45 === 0 || !bar2) page(); else { bar2.style.width = st.progress + '%'; lab.textContent = st.status; }
          }, 200);
          win.onClose(() => clearInterval(execT));
        };
        B.addEventListener('click', (e) => {
          const n = e.target.closest('[data-nav]');
          if (n && !n.disabled) {
            const k = n.dataset.nav;
            if (k === 'back' && st.page > 0) { st.page--; page(); }
            else if (k === 'next') {
              if (st.page === 5) return dialog('Ready to install?', 'The RIVEN installer will now change the disk exactly as listed on the <b>Check</b> page and install RIVEN 1.0.<br><b>This cannot be undone.</b> Not sure? Choose <b>Go back</b>.<br><span class="ro-ins-note">This is a preview: nothing is written to any disk.</span>', '<u>I</u>nstall now', 'Go <u>b</u>ack', runInstall);
              if (st.page === 7) { win.close(); if (st.restart) R.sim('The preview does not restart the PC. On RIVEN, the PC restarts into the installed system.'); return; }
              st.page++; page();
            } else if (k === 'cancel') dialog('Close the installer?', 'Close the installer now?<br>Nothing on your disk has been changed.', '<u>Y</u>es', '<u>N</u>o', () => win.close());
            return;
          }
          const pt = e.target.closest('[data-part]');
          if (pt) { const i = +pt.dataset.part; if (st.choice === 'along' && !PARTS[i].win) { R.sim('Pick the Windows part: it is the one with free space to share.'); return; } if (PARTS[i].s < 1) return; st.picked = i; st.riven = Math.round(Math.min(PARTS[i].s - 60, Math.max(40, PARTS[i].s * 0.42))); return page(); }
          const kb = e.target.closest('[data-kb]'); if (kb) { st.kb = kb.dataset.kb; return page(); }
          const sm = e.target.closest('[data-sim]'); if (sm) R.sim(sm.dataset.sim + ' can be set here; the preview keeps American English.');
          const mp = e.target.closest('.ro-ins-map'); if (mp) { const r = mp.getBoundingClientRect(), lon = ((e.clientX - r.left) / r.width) * 360 - 180, lat = 90 - ((e.clientY - r.top) / r.height) * 180; const c = PLACES.slice().sort((a, b) => Math.hypot(a.lon - lon, a.lat - lat) - Math.hypot(b.lon - lon, b.lat - lat))[0]; st.city = c.name; st.region = c.tz.split('/')[0]; return page(); }
        });
        B.addEventListener('change', (e) => {
          const f = e.target.dataset.f;
          if (e.target.name === 'ch') { st.choice = e.target.value; st.picked = null; return page(); }
          if (f === 'crypt' || f === 'auto' || f === 'restart') { st[f] = e.target.checked; if (f === 'crypt') page(); return; }
          if (f === 'region') { st.region = e.target.value; st.city = (PLACES.find((c) => c.tz.startsWith(st.region + '/')) || {}).name || st.city; return page(); }
          if (f && st[f] !== undefined && e.target.tagName === 'SELECT') { st[f] = e.target.value; page(); }
        });
        B.addEventListener('input', (e) => {
          const f = e.target.dataset.f; if (!f || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox') return;
          st[f] = e.target.value;
          if (f === 'name' && !st.loginEdited) st.login = loginFrom(st.name);
          if (f === 'login') st.loginEdited = true;
          const pos = e.target.selectionStart; page(); const again = $(`[data-f=${f}]`, B); if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) { /* password fields */ } }
        });
        // drag the divider between Windows and RIVEN in the "After installing" bar
        B.addEventListener('pointerdown', (e) => {
          const dv = e.target.closest('[data-div]'); if (!dv) return; e.preventDefault();
          const barEl = dv.closest('.ro-ins-bar'), r = barEl.getBoundingClientRect(), w = PARTS[st.picked];
          const move = (ev) => { const frac = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); const winEnd = frac * DISK.size - PARTS.slice(0, st.picked).reduce((a, p) => a + Math.max(p.s, DISK.size * 0.012), 0); st.riven = Math.round(Math.min(w.s - 60, Math.max(40, w.s - winEnd))); const spans = $$('.ro-ins-bars .ro-ins-bar', B)[1].children; spans[st.picked].style.flex = w.s - st.riven; spans[st.picked + 1].style.flex = st.riven; };
          const up = () => { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); page(); };
          document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
        });
        page();
      },
    });
  });
})();
