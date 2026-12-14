/* RIVEN prototype: everyday + system apps (Settings, Files, Editor, Viewer, Terminal, Browser,
   System Monitor, Update Center). All actions stay inside the page. */
(function () {
  'use strict';
  const R = window.Riven, ui = R.ui, esc = R.esc;

  // =====================================================================================
  // SETTINGS
  // =====================================================================================
  R.app({
    id: 'settings', name: 'Settings', icon: 'settings', group: 'system', w: 980, h: 660, desc: 'Appearance, desktop, devices and accounts',
    keywords: 'preferences control center configuration',
    render(win) {
      const items = R.settingsPages.map((p) => ({ id: p.id, name: p.name, icon: p.icon }));
      items.splice(2, 0, '-'); items.splice(6, 0, '-');
      const L = ui.layout(win, {
        cls: 'rv-settings', items,
        head: `<label class="rv-search-field">${icon('search', 15)}<input placeholder="Find a setting" aria-label="Find a setting"></label>`,
        render: {
          appearance: appearancePane, desktop: desktopPane, display: displayPane, sound: soundPane, network: networkPane, bluetooth: btPane,
          notifications: notifPane, shortcuts: shortcutsPane, accessibility: a11yPane, users: usersPane, about: aboutPane,
        },
      });
      const findInput = win.body.querySelector('.rv-side-head input');
      findInput.addEventListener('input', () => {
        const q = findInput.value.toLowerCase();
        win.body.querySelectorAll('.rv-side-item').forEach((b) => { const p = R.settingsPages.find((x) => x.id === b.dataset.nav); b.hidden = q && !(p.name + ' ' + p.kw).toLowerCase().includes(q); });
      });
      L.show((win.args && win.args.page) || 'appearance');
      win.onArgs = (a) => a.page && L.show(a.page);
      const offs = [R.on('accent', () => L.rerender('appearance')), R.on('wallpaper', () => L.rerender('appearance'))];
      return () => offs.forEach((f) => f());
    },
  });
  function appearancePane(p) {
    const walls = R.wallpaperList();
    p.innerHTML = ui.head('Appearance', 'Colour, wallpaper and how the desktop feels. Changes apply instantly and are remembered in this browser.') + `
      <div class="rv-card">
        <h3>Accent colour</h3><p class="rv-muted">Violet is the RIVEN default. Any colour works; text on it switches between light and dark for contrast.</p>
        <div class="rv-swatches">${R.accents.map((a) => `<button class="rv-swatch ${a.hex.toLowerCase() === R.state.accent.toLowerCase() ? 'on' : ''}" style="--c:${a.hex}" data-accent="${a.hex}" title="${a.name}" aria-label="${a.name}"></button>`).join('')}
          <label class="rv-swatch rv-swatch-custom" title="Custom colour">${icon('plus', 14)}<input type="color" value="${R.state.accent}" aria-label="Custom accent colour"></label></div>
        <div class="rv-contrast-note rv-muted"></div>
      </div>
      <div class="rv-card">
        <h3>Wallpaper</h3>
        <div class="rv-wall-grid">${walls.map((w) => `<button class="rv-wall ${w.id === R.state.wallpaper ? 'on' : ''}" data-wall="${w.id}" title="${esc(w.note || '')}"><span style="background:${w.css || `url('${w.url}') center/cover`}"></span><b>${esc(w.name)}</b></button>`).join('')}</div>
      </div>
      <div class="rv-card rv-rows">
        ${ui.row('Transparency and blur', 'Glass surfaces on panels and menus. Off = solid surfaces (faster).', ui.switch(R.pref('transparency'), 'data-pref="transparency"'), 'layers')}
        ${ui.row('Motion', 'Window and menu animations.', ui.seg([['full', 'Full'], ['reduced', 'Reduced']], R.pref('motion'), 'data-pref="motion"'), 'refresh')}
        ${ui.row('Density', 'Spacing in apps and panels.', ui.seg([['comfortable', 'Comfortable'], ['compact', 'Compact']], R.pref('density'), 'data-pref="density"'), 'list')}
        ${ui.row('Text size', '<span class="rv-ts">' + R.pref('textScale') + '%</span>', `<input type="range" min="90" max="120" step="5" value="${R.pref('textScale')}" class="rv-range" data-pref="textScale" aria-label="Text size">`, 'filetext')}
      </div>`;
    const note = () => { const surf = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim() || '#171722'; const hi = getComputedStyle(document.documentElement).getPropertyValue('--accent-hi').trim() || R.state.accent; const f = R.contrast(R.state.accent, surf), t = R.contrast(/^#/.test(hi) ? hi : R.state.accent, surf); p.querySelector('.rv-contrast-note').textContent = t < 4.5 ? `The text/icon shade of this colour is only ${t.toFixed(1)}:1 against windows (4.5:1 recommended). Your colour is kept; consider a lighter one.` : `Fills ${f.toFixed(1)}:1 · text and icons use a lighter shade at ${t.toFixed(1)}:1 ✓ (RIVEN uses the accent for fills and the lighter shade for violet text).`; };
    note();
    p.addEventListener('click', (e) => {
      const a = e.target.closest('[data-accent]'); if (a) { R.setAccent(a.dataset.accent); }
      const w = e.target.closest('[data-wall]'); if (w) { R.setWallpaper(w.dataset.wall); }
    });
    p.querySelector('input[type=color]').addEventListener('input', (e) => { R.setAccent(e.target.value); });
    bindPrefs(p);
  }
  function bindPrefs(p) {
    p.addEventListener('rv-change', (e) => { const k = e.target.closest('[data-pref]'); if (k) R.setPref(k.dataset.pref, e.detail.value); });
    p.querySelectorAll('input[data-pref]').forEach((inp) => inp.addEventListener('input', () => { R.setPref(inp.dataset.pref, +inp.value); const ts = p.querySelector('.rv-ts'); if (ts && inp.dataset.pref === 'textScale') ts.textContent = inp.value + '%'; }));
  }
  function desktopPane(p) {
    const opts = R.config.desktopOptions || [];
    p.innerHTML = ui.head('Desktop & panels', 'Layout options for this concept. In RIVEN these map to Plasma panel settings or the Hyprland config.') + `
      <div class="rv-card rv-rows">${opts.length ? opts.map((o) => ui.row(o.label, o.desc || '', o.type === 'switch' ? ui.switch(R.pref(o.id), `data-pref="${o.id}"`) : ui.seg(o.options, R.pref(o.id), `data-pref="${o.id}"`), o.icon || 'layers')).join('') : '<p class="rv-muted">This concept has a fixed layout.</p>'}
        ${ui.row('Window layout', 'Floating windows or automatic tiling (master + stack).', ui.seg([['float', 'Floating'], ['tile', 'Tiling']], R.wm.mode, 'data-wm="mode"'), 'tile')}
        ${ui.row('Workspaces', '4 virtual desktops. Switch from the panel or with the keyboard.', ui.badge('4'), 'overview')}
      </div>
      <div class="rv-card"><h3>Session</h3><p class="rv-muted">RIVEN ships two sessions that share the same apps, settings and files: <b>Plasma</b> (default, floating windows) and <b>Hyprland</b> (keyboard-driven tiling). You pick one on the login screen.</p></div>`;
    bindPrefs(p);
    p.addEventListener('rv-change', (e) => { if (e.target.closest('[data-wm]')) R.wm.setMode(e.detail.value); });
  }
  function displayPane(p) {
    p.innerHTML = ui.head('Display', 'One monitor detected (simulated hardware).') + `
      <div class="rv-card rv-display-art"><div class="rv-disp-mon"><span>1</span><small>2560 × 1440 · 165 Hz</small></div></div>
      <div class="rv-card rv-rows">
        ${ui.row('Resolution', '', `<select class="rv-select"><option>2560 × 1440 (recommended)</option><option>1920 × 1080</option><option>3840 × 2160</option></select>`, 'display')}
        ${ui.row('Refresh rate', '', ui.seg([['60', '60 Hz'], ['144', '144 Hz'], ['165', '165 Hz']], '165', ''), 'refresh')}
        ${ui.row('Scale', 'Fractional scaling on Wayland.', ui.seg([['100', '100%'], ['125', '125%'], ['150', '150%']], '125', ''), 'grid')}
        ${ui.row('Variable refresh rate (VRR)', 'Smoother games when the frame rate dips.', ui.switch(true), 'gaming')}
        ${ui.row('Night light', 'Warmer colours in the evening. This one really tints the prototype.', ui.switch(R.pref('nightLight'), 'data-night'), 'moon')}
        ${ui.row('Brightness', '', `<input type="range" class="rv-range" min="10" max="100" value="${R.state.brightness}" data-level="brightness" aria-label="Brightness">`, 'sun')}
      </div>`;
    p.addEventListener('rv-change', (e) => { if (e.target.closest('[data-night]')) R.toggle('night', e.detail.on); });
    p.querySelector('[data-level]').addEventListener('input', (e) => R.setLevel('brightness', +e.target.value));
  }
  function soundPane(p) {
    p.innerHTML = ui.head('Sound', 'PipeWire audio (simulated devices).') + `
      <div class="rv-card rv-rows">
        ${ui.row('Output volume', '<span class="rv-vol">' + R.state.volume + '%</span>', `<input type="range" class="rv-range" min="0" max="100" value="${R.state.volume}" data-level="volume" aria-label="Volume">`, 'volume')}
        ${ui.row('Output device', '', `<select class="rv-select"><option>Speakers · Built-in audio</option><option>Headset · USB</option><option>HDMI · Monitor</option></select>`, 'sound')}
        ${ui.row('Input device', '', `<select class="rv-select"><option>Microphone · Headset</option><option>Built-in microphone</option></select>`, 'mic')}
        ${ui.row('Noise suppression', 'Filters keyboard and fan noise from your microphone.', ui.switch(true), 'wave')}
        ${ui.row('System sounds', 'Muted in this prototype: it never plays audio.', ui.switch(false, 'disabled'), 'bell')}
      </div>`;
    p.querySelector('[data-level]').addEventListener('input', (e) => { R.setLevel('volume', +e.target.value); p.querySelector('.rv-vol').textContent = e.target.value + '%'; });
  }
  function networkPane(p) {
    const nets = [['Nighthawk-5G', 4, true, true], ['Nighthawk-2G', 3, true], ['Library_Guest', 2, false], ['DIRECT-printer', 1, true]];
    p.innerHTML = ui.head('Network', 'NetworkManager. Wi-Fi uses a random hardware address per network (privacy default).', ui.sim) + `
      <div class="rv-card rv-rows">${ui.row('Wi-Fi', R.tog('wifi').on ? 'Connected to Nighthawk-5G' : 'Off', ui.switch(R.tog('wifi').on, 'data-tog="wifi"'), 'wifi')}</div>
      <div class="rv-card"><h3>Networks</h3><div class="rv-list">${nets.map(([n, s, lock, on]) => `<button class="rv-list-item" data-net="${n}">${icon('wifi', 16)}<span>${n}</span>${lock ? icon('lock', 13, 'rv-muted') : ''}<em>${on ? 'Connected' : '▂▄▆█'.slice(0, s)}</em></button>`).join('')}</div></div>
      <div class="rv-card rv-rows">
        ${ui.row('VPN', 'WireGuard · home-tunnel.conf', ui.switch(R.tog('vpn').on, 'data-tog="vpn"'), 'lock')}
        ${ui.row('Encrypted DNS', 'DNS over TLS via Quad9. Change in Privacy Center.', `<button class="rv-btn rv-btn-sm" data-open="privacy">Open</button>`, 'privacy')}
        ${ui.row('Random hardware address', 'Per network, stable (MAC privacy).', ui.switch(true), 'fingerprint')}
      </div>`;
    p.addEventListener('rv-change', (e) => { const t = e.target.closest('[data-tog]'); if (t) R.toggle(t.dataset.tog, e.detail.on); });
    p.addEventListener('click', (e) => { const n = e.target.closest('[data-net]'); if (n) R.sim('Connecting to ' + n.dataset.net + ' would ask for its password.'); const o = e.target.closest('[data-open]'); if (o) R.wm.open(o.dataset.open, { args: { page: 'dns' } }); });
  }
  function btPane(p) {
    p.innerHTML = ui.head('Bluetooth', 'BlueZ (simulated devices).', ui.sim) + `
      <div class="rv-card rv-rows">${ui.row('Bluetooth', R.tog('bluetooth').on ? 'On · visible as "riven"' : 'Off', ui.switch(R.tog('bluetooth').on, 'data-tog="bluetooth"'), 'bluetooth')}</div>
      <div class="rv-card"><h3>Paired</h3><div class="rv-list">
        <div class="rv-list-item">${icon('controller', 16)}<span>Wireless controller</span><em>Connected · 78%</em></div>
        <div class="rv-list-item">${icon('sound', 16)}<span>Studio headphones</span><em>Connected · 54%</em></div>
        <div class="rv-list-item">${icon('keyboard', 16)}<span>Travel keyboard</span><em>Not connected</em></div></div>
        <button class="rv-btn" data-pair>${icon('plus', 14)} Pair new device</button></div>`;
    p.addEventListener('rv-change', (e) => { const t = e.target.closest('[data-tog]'); if (t) R.toggle(t.dataset.tog, e.detail.on); });
    p.querySelector('[data-pair]').onclick = () => R.sim('Pairing would scan for nearby Bluetooth devices.');
  }
  function notifPane(p) {
    const apps = ['Update Center', 'Security Center', 'Gaming Center', 'AI Studio', 'RIVEN Browser', 'File Transfer'];
    p.innerHTML = ui.head('Notifications', 'What may interrupt you.') + `
      <div class="rv-card rv-rows">${ui.row('Focus mode', 'Hide pop-ups. Critical alerts still show.', ui.switch(R.state.dnd, 'data-tog="dnd"'), 'moon')}
        ${ui.row('Hide content on the lock screen', 'Shows "1 new message" instead of the text.', ui.switch(true), 'lock')}
        ${ui.row('Send a test notification', 'See how this concept shows alerts.', '<button class="rv-btn rv-btn-sm" data-test>Send</button>', 'bell')}</div>
      <div class="rv-card rv-rows">${apps.map((a) => ui.row(a, '', ui.switch(true), 'bell')).join('')}</div>`;
    p.addEventListener('rv-change', (e) => { const t = e.target.closest('[data-tog]'); if (t) R.toggle(t.dataset.tog, e.detail.on); });
    p.querySelector('[data-test]').onclick = () => R.notify({ app: 'Settings', icon: 'bell', title: 'Test notification', body: 'This is how RIVEN notifications look in this concept.', actions: [{ label: 'Open Settings', run: () => R.wm.open('settings') }] });
  }
  function shortcutsPane(p) {
    const sc = (R.config.shortcuts || []).concat([['Alt + Tab', 'Switch windows'], ['Alt + F4', 'Close window'], ['Esc', 'Close menus and overview']]);
    p.innerHTML = ui.head('Keyboard & shortcuts', 'Shortcuts that work in this prototype.') + `<div class="rv-card"><table class="rv-table"><tbody>${sc.map(([k, d]) => `<tr><td>${k.split(' + ').map((x) => `<kbd>${esc(x)}</kbd>`).join(' + ')}</td><td>${esc(d)}</td></tr>`).join('')}</tbody></table></div>
      <div class="rv-card rv-rows">${ui.row('Keyboard layout', '', '<select class="rv-select"><option>English (US)</option><option>German</option><option>English (UK)</option></select>', 'keyboard')}</div>`;
  }
  function a11yPane(p) {
    p.innerHTML = ui.head('Accessibility', 'These settings work in the prototype.') + `<div class="rv-card rv-rows">
      ${ui.row('Reduce motion', 'Removes window and menu animations.', ui.switch(R.pref('motion') === 'reduced', 'data-rm'), 'refresh')}
      ${ui.row('High contrast', 'Stronger borders and text.', ui.switch(R.pref('contrast'), 'data-pref="contrast"'), 'eye')}
      ${ui.row('Larger text', '', ui.switch(R.pref('textScale') > 100, 'data-big'), 'filetext')}
      ${ui.row('Screen reader', 'Orca (not part of the prototype).', ui.switch(false, 'disabled'), 'sound')}
      ${ui.row('Visible focus ring', 'Always on in RIVEN.', ui.switch(true, 'disabled'), 'scan')}</div>`;
    p.addEventListener('rv-change', (e) => {
      if (e.target.closest('[data-rm]')) R.setPref('motion', e.detail.on ? 'reduced' : 'full');
      else if (e.target.closest('[data-big]')) R.setPref('textScale', e.detail.on ? 115 : 100);
      else { const k = e.target.closest('[data-pref]'); if (k) R.setPref(k.dataset.pref, e.detail.value); }
    });
  }
  function usersPane(p) {
    p.innerHTML = ui.head('Accounts', 'Local accounts. No online account is ever required.') + `
      <div class="rv-card rv-user-card"><div class="rv-avatar">${esc(R.state.user.full[0])}</div><div><h3>${esc(R.state.user.full)}</h3><p class="rv-muted">${esc(R.state.user.name)} · Administrator</p></div></div>
      <div class="rv-card rv-rows">${ui.row('Password', 'Changed 12 days ago', '<button class="rv-btn rv-btn-sm" data-sim="Changing the password would use passwd through a polkit prompt.">Change</button>', 'key')}
        ${ui.row('Fingerprint sign-in', 'fprintd (no reader detected)', ui.switch(false, 'disabled'), 'fingerprint')}
        ${ui.row('Automatic sign-in', 'Not recommended with disk encryption off.', ui.switch(false), 'user')}
        ${ui.row('Guest session', 'Wiped on sign-out.', ui.switch(false), 'user')}</div>`;
    p.addEventListener('click', (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); });
  }
  function aboutPane(p) {
    const H = R.sys.hw;
    p.innerHTML = `<div class="rv-about">
      <div class="rv-about-brand">${RivenBrand.mark(R.config.mark, { size: 72 })}${RivenBrand.wordmarkSvg(22)}<span class="rv-muted">Linux ${R.VERSION}</span></div>
      <div class="rv-card rv-rows">
        ${ui.row('Operating system', 'RIVEN Linux 1.0 (concept) · based on Debian 13 "trixie"', '', 'hex')}
        ${ui.row('Kernel', R.KERNEL + ' (RIVEN build, inherited from ORBIT)', '', 'chip')}
        ${ui.row('Desktop', R.config.sessionName || 'KDE Plasma 6 + RIVEN Shell', '', 'layers')}
        ${ui.row('Processor', H.cpu, '', 'cpu')}${ui.row('Graphics', H.gpu, '', 'gpu')}${ui.row('Memory', H.ram, '', 'memory')}${ui.row('Storage', H.disk, '', 'disk')}
      </div>
      <div class="rv-card rv-proto-note">${icon('info', 18)}<div><b>This is an interactive design prototype.</b><p>Theme, wallpaper, windows, files and the terminal work inside this page. Installs, scans, updates, network and hardware actions are demonstrations marked <span class="rv-sim">Simulated</span>. Nothing here touches your computer.</p>
      <button class="rv-btn rv-btn-sm" data-reset>Reset this concept's settings</button></div></div></div>`;
    p.querySelector('[data-reset]').onclick = () => R.resetPrototype();
  }

  // =====================================================================================
  // FILES
  // =====================================================================================
  R.app({
    id: 'files', name: 'Files', icon: 'files', group: 'everyday', w: 940, h: 600, desc: 'Browse your files', keywords: 'file manager dolphin folders explorer',
    render(win) {
      const st = { path: (win.args && win.args.path) || R.fs.home, back: [], fwd: [], view: 'grid', sel: null, q: '' };
      const places = [['Home', R.fs.home, 'home'], ['Desktop', R.fs.home + '/Desktop', 'grid'], ['Documents', R.fs.home + '/Documents', 'filetext'], ['Downloads', R.fs.home + '/Downloads', 'download'], ['Pictures', R.fs.home + '/Pictures', 'image'], ['Music', R.fs.home + '/Music', 'music'], ['Videos', R.fs.home + '/Videos', 'video'], ['Projects', R.fs.home + '/Projects', 'code'], ['Trash', '/trash', 'trash']];
      win.body.innerHTML = `<div class="rv-app rv-files">
        <nav class="rv-side"><div class="rv-side-label">Places</div>${places.map(([n, pth, ic]) => `<button class="rv-side-item" data-go="${pth}">${icon(ic, 16)}<span>${n}</span></button>`).join('')}
          <div class="rv-side-label">Devices</div><button class="rv-side-item" data-sim="This drive is part of the simulated hardware.">${icon('disk', 16)}<span>System · 2 TB</span><em>41%</em></button><button class="rv-side-item" data-sim="Mounting would ask for the encryption passphrase.">${icon('usb', 16)}<span>USB stick</span></button>
          <div class="rv-side-foot rv-muted">${icon('lock', 13)} Encrypted disk</div></nav>
        <main class="rv-main rv-files-main">
          <div class="rv-toolbar">
            <button class="rv-icon-btn" data-nav-act="back" aria-label="Back">${icon('left', 16)}</button><button class="rv-icon-btn" data-nav-act="fwd" aria-label="Forward">${icon('right', 16)}</button><button class="rv-icon-btn" data-nav-act="up" aria-label="Up">${icon('up', 16)}</button>
            <div class="rv-crumbs"></div>
            <label class="rv-search-field rv-sm">${icon('search', 14)}<input placeholder="Filter" aria-label="Filter files"></label>
            <button class="rv-icon-btn" data-nav-act="newdir" title="New folder">${icon('plus', 16)}</button>
            <button class="rv-icon-btn" data-nav-act="view" title="Toggle view">${icon('list', 16)}</button>
          </div>
          <div class="rv-files-split"><div class="rv-files-view" tabindex="0"></div><aside class="rv-files-preview"></aside></div>
          <div class="rv-statusbar"></div>
        </main></div>`;
      const view = win.body.querySelector('.rv-files-view'), prev = win.body.querySelector('.rv-files-preview'), crumbs = win.body.querySelector('.rv-crumbs'), status = win.body.querySelector('.rv-statusbar');
      const go = (p, push) => { if (!R.fs.get(p)) return; if (push !== false && p !== st.path) { st.back.push(st.path); st.fwd = []; } st.path = p; st.sel = null; draw(); };
      const draw = () => {
        const items = (R.fs.list(st.path) || []).filter((it) => !st.q || it.name.toLowerCase().includes(st.q));
        const rel = st.path.startsWith(R.fs.home) ? ['~'].concat(st.path.slice(R.fs.home.length).split('/').filter(Boolean)) : st.path.split('/').filter(Boolean);
        let acc = st.path.startsWith(R.fs.home) ? R.fs.home : '';
        crumbs.innerHTML = rel.map((seg, i) => { if (i > 0 || seg !== '~') acc = seg === '~' ? acc : acc + '/' + seg; return `<button data-go="${seg === '~' && i === 0 ? R.fs.home : acc}">${esc(seg === '~' ? 'Home' : seg)}</button>`; }).join(`<span>${icon('right', 12)}</span>`);
        win.body.querySelectorAll('.rv-side-item[data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === st.path));
        view.className = 'rv-files-view rv-fv-' + st.view;
        view.innerHTML = items.length ? items.map((it) => { const k = R.fs.kind(it.name, it.node); return `<button class="rv-fitem ${st.sel === it.path ? 'sel' : ''}" data-path="${esc(it.path)}" data-kind="${k}">
          <span class="rv-ficon rv-fk-${k}">${it.node.image ? `<img src="${it.node.image}" alt="">` : icon(R.kindIcon(k), st.view === 'grid' ? 30 : 16)}</span>
          <span class="rv-fname">${esc(it.name)}</span><span class="rv-fmeta">${it.node.type === 'dir' ? Object.keys(it.node.children).length + ' items' : R.bytes(R.fs.size(it.node))}</span><span class="rv-fdate">${new Date(it.node.mtime).toLocaleDateString()}</span></button>`; }).join('')
          : ui.empty(st.path === '/trash' ? 'trash' : 'folder', st.path === '/trash' ? 'Trash is empty' : 'This folder is empty', st.q ? 'Nothing matches the filter.' : '');
        status.textContent = `${items.length} items · ${R.bytes(items.reduce((s, it) => s + R.fs.size(it.node), 0))}${st.path === '/trash' ? ' · items here can be deleted for good' : ''}`;
        preview(); win.setTitle('Files — ' + (rel[rel.length - 1] === '~' ? 'Home' : rel[rel.length - 1] || '/'));
      };
      const preview = () => {
        const n = st.sel && R.fs.get(st.sel);
        if (!n) { prev.innerHTML = `<div class="rv-muted rv-prev-empty">${icon('eye', 20)}<p>Select a file to preview it.</p></div>`; return; }
        const name = R.fs.base(st.sel), k = R.fs.kind(name, n);
        prev.innerHTML = `<div class="rv-prev-art">${n.image ? `<img src="${n.image}" alt="">` : k === 'text' ? `<pre>${esc((n.content || '').slice(0, 600))}</pre>` : icon(R.kindIcon(k), 46)}</div>
          <h4>${esc(name)}</h4><dl><dt>Type</dt><dd>${k}</dd><dt>Size</dt><dd>${R.bytes(R.fs.size(n))}</dd><dt>Modified</dt><dd>${new Date(n.mtime).toLocaleString()}</dd><dt>Location</dt><dd>${esc(R.fs.parent(st.sel).replace(R.fs.home, '~'))}</dd></dl>
          <div class="rv-prev-acts"><button class="rv-btn rv-btn-sm rv-btn-primary" data-open="${esc(st.sel)}">Open</button>${n.wall ? `<button class="rv-btn rv-btn-sm" data-setwall="${n.wall}">Set as wallpaper</button>` : ''}</div>`;
      };
      win.body.addEventListener('click', (e) => {
        const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
        const s = e.target.closest('[data-sim]'); if (s) return R.sim(s.dataset.sim);
        const f = e.target.closest('.rv-fitem'); if (f) { st.sel = f.dataset.path; view.querySelectorAll('.rv-fitem').forEach((x) => x.classList.toggle('sel', x === f)); preview(); return; }
        const o = e.target.closest('[data-open]'); if (o) return R.openPath(o.dataset.open);
        const w = e.target.closest('[data-setwall]'); if (w) { R.setWallpaper(w.dataset.setwall); R.notify({ app: 'Files', icon: 'image', title: 'Wallpaper changed', body: R.fs.base(st.sel) }); return; }
        const a = e.target.closest('[data-nav-act]'); if (!a) return;
        const act = a.dataset.navAct;
        if (act === 'back' && st.back.length) { st.fwd.push(st.path); go(st.back.pop(), false); }
        if (act === 'fwd' && st.fwd.length) { st.back.push(st.path); go(st.fwd.pop(), false); }
        if (act === 'up' && st.path !== '/') go(R.fs.parent(st.path));
        if (act === 'view') { st.view = st.view === 'grid' ? 'list' : 'grid'; draw(); }
        if (act === 'newdir') { let i = 1, name = 'New folder'; while (R.fs.get(st.path + '/' + name)) name = 'New folder ' + (++i); R.fs.mkdir(st.path + '/' + name); st.sel = st.path + '/' + name; draw(); renameInline(st.sel); }
      });
      view.addEventListener('dblclick', (e) => { const f = e.target.closest('.rv-fitem'); if (!f) return; const n = R.fs.get(f.dataset.path); if (n.type === 'dir') go(f.dataset.path); else R.openPath(f.dataset.path); });
      view.addEventListener('contextmenu', (e) => {
        e.preventDefault(); const f = e.target.closest('.rv-fitem');
        if (!f) return ui.menu(e.clientX, e.clientY, [{ label: 'New folder', icon: 'plus', run: () => win.body.querySelector('[data-nav-act=newdir]').click() }, { label: 'Open terminal here', icon: 'terminal', run: () => R.wm.open('terminal', { forceNew: true, args: { cwd: st.path } }) }, '-', { label: 'Paste', icon: 'copy', disabled: true }]);
        st.sel = f.dataset.path; preview(); const p = f.dataset.path, n = R.fs.get(p);
        ui.menu(e.clientX, e.clientY, [
          { label: 'Open', icon: 'right', run: () => (n.type === 'dir' ? go(p) : R.openPath(p)) },
          { label: 'Rename', icon: 'edit', hint: 'F2', run: () => renameInline(p) },
          { label: 'Copy path', icon: 'copy', run: () => { navigator.clipboard && navigator.clipboard.writeText(p).catch(() => {}); R.sim('Path copied: ' + p, 'Files'); } },
          { label: 'Send to device…', icon: 'transfer', run: () => R.wm.open('transfer', { args: { file: p } }) },
          { label: 'Scan with Security Center', icon: 'security', run: () => R.wm.open('security', { args: { page: 'scanner' } }) },
          '-', { label: st.path === '/trash' ? 'Delete for good' : 'Move to Trash', icon: 'trash', hint: 'Del', run: () => { R.fs.remove(p); st.sel = null; draw(); } },
        ]);
      });
      const renameInline = (p) => {
        const f = view.querySelector(`[data-path="${CSS.escape(p)}"] .rv-fname`); if (!f) return;
        const inp = R.el(`<input class="rv-rename" value="${esc(R.fs.base(p))}">`); f.replaceWith(inp); inp.focus(); inp.select();
        const commit = () => { if (inp.value && inp.value !== R.fs.base(p)) { R.fs.rename(p, inp.value); st.sel = R.fs.parent(p) + '/' + inp.value; } draw(); };
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') draw(); e.stopPropagation(); }); inp.addEventListener('blur', commit);
      };
      view.addEventListener('keydown', (e) => { if (!st.sel) return; if (e.key === 'Delete') { R.fs.remove(st.sel); st.sel = null; draw(); } if (e.key === 'F2') renameInline(st.sel); if (e.key === 'Enter') R.openPath(st.sel); });
      win.body.querySelector('.rv-toolbar input').addEventListener('input', (e) => { st.q = e.target.value.toLowerCase(); draw(); });
      win.onArgs = (a) => a.path && go(a.path);
      const off = R.on('fs', () => draw());
      draw();
      return off;
    },
  });

  // =====================================================================================
  // EDITOR + VIEWER
  // =====================================================================================
  R.app({
    id: 'editor', name: 'Text Editor', icon: 'note', group: 'everyday', w: 760, h: 540, single: false, desc: 'Notes, code and plain text', keywords: 'kwrite kate notepad markdown code',
    render(win) {
      const path = (win.args && win.args.path) || R.fs.home + '/Documents/untitled.md';
      const n = R.fs.get(path);
      win.setTitle(R.fs.base(path) + ' — Text Editor');
      win.body.innerHTML = `<div class="rv-app rv-editor"><div class="rv-toolbar"><span class="rv-ed-path rv-muted">${esc(path.replace(R.fs.home, '~'))}</span><span class="rv-ed-state"></span>
        <button class="rv-btn rv-btn-sm" data-md>Preview</button><button class="rv-btn rv-btn-sm rv-btn-primary" data-save>${icon('check', 14)} Save</button></div>
        <div class="rv-ed-wrap"><div class="rv-ed-gutter"></div><textarea spellcheck="false" aria-label="Text">${esc(n ? n.content : '')}</textarea><div class="rv-ed-preview" hidden></div></div>
        <div class="rv-statusbar"><span class="rv-ed-count"></span><span>UTF-8 · LF · ${path.endsWith('.md') ? 'Markdown' : 'Plain text'}</span></div></div>`;
      const ta = win.body.querySelector('textarea'), gut = win.body.querySelector('.rv-ed-gutter'), stl = win.body.querySelector('.rv-ed-state'), pv = win.body.querySelector('.rv-ed-preview');
      const upd = () => { const lines = ta.value.split('\n').length; gut.innerHTML = Array.from({ length: lines }, (_, i) => i + 1).join('<br>'); win.body.querySelector('.rv-ed-count').textContent = `${ta.value.split(/\s+/).filter(Boolean).length} words · ${lines} lines`; };
      ta.addEventListener('input', () => { upd(); stl.textContent = '● unsaved'; });
      ta.addEventListener('scroll', () => { gut.scrollTop = ta.scrollTop; });
      ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } });
      const save = () => { R.fs.write(path, ta.value); stl.textContent = 'Saved'; setTimeout(() => { stl.textContent = ''; }, 1500); };
      win.body.querySelector('[data-save]').onclick = save;
      win.body.querySelector('[data-md]').onclick = (e) => { const on = pv.hidden; pv.hidden = !on; ta.hidden = on; gut.hidden = on; e.target.textContent = on ? 'Edit' : 'Preview'; if (on) pv.innerHTML = md(ta.value); };
      upd();
    },
  });
  function md(s) {
    return esc(s).split('\n').map((l) => {
      if (/^### /.test(l)) return `<h4>${l.slice(4)}</h4>`; if (/^## /.test(l)) return `<h3>${l.slice(3)}</h3>`; if (/^# /.test(l)) return `<h2>${l.slice(2)}</h2>`;
      if (/^- \[x\] /.test(l)) return `<p class="md-task done">☑ ${l.slice(6)}</p>`; if (/^- \[ \] /.test(l)) return `<p class="md-task">☐ ${l.slice(6)}</p>`;
      if (/^- /.test(l)) return `<li>${l.slice(2)}</li>`; if (!l.trim()) return ''; return `<p>${l}</p>`;
    }).join('').replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  R.app({
    id: 'viewer', name: 'Image Viewer', icon: 'image', group: 'everyday', w: 860, h: 560, desc: 'View images', keywords: 'gwenview photos pictures',
    render(win) {
      const draw = (path) => {
        const n = R.fs.get(path) || {}; win.setTitle(R.fs.base(path) + ' — Image Viewer');
        const siblings = (R.fs.list(R.fs.parent(path)) || []).filter((x) => x.node.image);
        win.body.innerHTML = `<div class="rv-app rv-viewer"><div class="rv-viewer-stage">${n.image ? `<img src="${n.image}" alt="">` : ui.empty('image', 'Preview not available', 'This file is a placeholder in the prototype.')}</div>
          <div class="rv-toolbar"><div class="rv-viewer-strip">${siblings.map((s) => `<button data-p="${esc(s.path)}" class="${s.path === path ? 'on' : ''}"><img src="${s.node.image}" alt=""></button>`).join('')}</div>
          ${n.wall ? `<button class="rv-btn rv-btn-sm rv-btn-primary" data-wall="${n.wall}">Set as wallpaper</button>` : ''}</div></div>`;
      };
      win.body.addEventListener('click', (e) => { const p = e.target.closest('[data-p]'); if (p) draw(p.dataset.p); const w = e.target.closest('[data-wall]'); if (w) R.setWallpaper(w.dataset.wall); });
      win.onArgs = (a) => a.path && draw(a.path);
      draw((win.args && win.args.path) || R.fs.home + '/Pictures/Wallpapers/riven-flow.svg');
    },
  });

  // =====================================================================================
  // TERMINAL (simulated shell on the in-page file system)
  // =====================================================================================
  R.app({
    id: 'terminal', name: 'Terminal', icon: 'terminal', group: 'everyday', w: 820, h: 520, single: false, desc: 'Command line (simulated shell)', keywords: 'konsole kitty shell bash console cli',
    render(win) {
      win.body.innerHTML = `<div class="rv-app rv-term"><div class="rv-term-tabs"></div><div class="rv-term-panes"></div></div>`;
      const tabsEl = win.body.querySelector('.rv-term-tabs'), panesEl = win.body.querySelector('.rv-term-panes');
      const sessions = []; let active = null;
      const addTab = (cwd) => { const s = newSession(cwd || (win.args && win.args.cwd) || R.fs.home); sessions.push(s); panesEl.appendChild(s.el); select(s); drawTabs(); return s; };
      const select = (s) => { active = s; sessions.forEach((x) => { x.el.hidden = x !== s; }); drawTabs(); setTimeout(() => s.input.focus(), 0); };
      const drawTabs = () => {
        tabsEl.innerHTML = sessions.map((s, i) => `<button class="rv-term-tab ${s === active ? 'on' : ''}" data-t="${i}">${icon('terminal', 13)}<span>${esc(s.title())}</span>${sessions.length > 1 ? `<i data-x="${i}">${icon('close', 12)}</i>` : ''}</button>`).join('') +
          `<button class="rv-term-new" data-new aria-label="New tab">${icon('plus', 14)}</button><span class="rv-term-note">Simulated shell · works on the prototype's own files</span>`;
      };
      tabsEl.addEventListener('click', (e) => {
        const x = e.target.closest('[data-x]'); if (x) { const s = sessions.splice(+x.dataset.x, 1)[0]; s.el.remove(); select(sessions[Math.max(0, +x.dataset.x - 1)]); return; }
        const t = e.target.closest('[data-t]'); if (t) select(sessions[+t.dataset.t]);
        if (e.target.closest('[data-new]')) addTab();
      });
      function newSession(cwd) {
        const el = R.el(`<div class="rv-term-pane" tabindex="-1"><div class="rv-term-out" aria-live="polite"></div><div class="rv-term-line"><span class="rv-term-prompt"></span><input class="rv-term-in" spellcheck="false" autocomplete="off" aria-label="Command"></div></div>`);
        const out = el.querySelector('.rv-term-out'), input = el.querySelector('.rv-term-in'), promptEl = el.querySelector('.rv-term-prompt');
        const s = { el, out, input, cwd, hist: [], hi: 0, title: () => 'len@riven: ' + s.cwd.replace(R.fs.home, '~') };
        const prompt = () => { const p = s.cwd.replace(R.fs.home, '~'); return R.config.terminalPrompt === 'powerline' ? `<span class="t-pl t-pl-user">${icon('hex', 11)} len</span><span class="t-pl t-pl-path">${esc(p)}</span><span class="t-pl-end"></span> ` : R.config.terminalPrompt === 'minimal' ? `<span class="t-path">${esc(p)}</span> <span class="t-sym">❯</span> ` : `<span class="t-user">len</span><span class="t-at">@</span><span class="t-host">riven</span> <span class="t-path">${esc(p)}</span> <span class="t-sym">$</span> `; };
        const setPrompt = () => { promptEl.innerHTML = prompt(); };
        const print = (html, cls) => { out.insertAdjacentHTML('beforeend', `<div class="${cls || ''}">${html}</div>`); el.scrollTop = el.scrollHeight; };
        s.print = print;
        const banner = () => {
          print(`<div class="t-banner">${RivenBrand.mark(R.config.mark, { size: 34 })}<div><b>RIVEN Linux</b> ${esc(R.VERSION)} · kernel ${R.KERNEL}<br><span class="t-dim">Type <span class="t-acc">help</span> for commands, <span class="t-acc">rivenfetch</span> for system info. This shell is simulated.</span></div></div>`);
        };
        banner(); setPrompt();
        el.addEventListener('click', () => { if (!window.getSelection().toString()) input.focus(); });
        input.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') { const cmd = input.value; print(prompt() + esc(cmd), 't-echo'); input.value = ''; if (cmd.trim()) { s.hist.push(cmd); } s.hi = s.hist.length; runLine(s, cmd); setPrompt(); drawTabs(); el.scrollTop = el.scrollHeight; }
          else if (e.key === 'ArrowUp') { e.preventDefault(); if (s.hi > 0) input.value = s.hist[--s.hi]; }
          else if (e.key === 'ArrowDown') { e.preventDefault(); if (s.hi < s.hist.length - 1) input.value = s.hist[++s.hi]; else { s.hi = s.hist.length; input.value = ''; } }
          else if (e.key === 'Tab') { e.preventDefault(); complete(s); }
          else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
          else if (e.key === 'c' && e.ctrlKey && !window.getSelection().toString()) { print(prompt() + esc(input.value) + '^C', 't-echo'); input.value = ''; }
        });
        s.exit = () => { if (sessions.length > 1) { const i = sessions.indexOf(s); sessions.splice(i, 1); s.el.remove(); select(sessions[Math.max(0, i - 1)]); } else win.close(); };
        s.clear = () => { out.innerHTML = ''; };
        return s;
      }
      const first = addTab();
      if (win.args && win.args.run) { first.input.value = win.args.run; setTimeout(() => first.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })), 120); }
      win.onArgs = (a) => { if (a.run) { active.input.value = a.run; active.input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); } };
    },
  });
  const CMDS = ['help', 'clear', 'ls', 'cd', 'pwd', 'cat', 'echo', 'mkdir', 'touch', 'rm', 'mv', 'whoami', 'hostname', 'uname', 'date', 'uptime', 'history', 'rivenfetch', 'neofetch', 'top', 'free', 'df', 'ip', 'ping', 'nmap', 'apt', 'sudo', 'riven', 'open', 'exit', 'ollama', 'tree', 'nano', 'nvim', 'grep', 'wc'];
  function complete(s) {
    const v = s.input.value, parts = v.split(/\s+/), last = parts[parts.length - 1];
    let opts;
    if (parts.length === 1) opts = CMDS.filter((c) => c.startsWith(last));
    else { const dirPart = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : ''; const base = R.fs.resolve(s.cwd, dirPart || '.'); opts = (R.fs.list(base, true) || []).map((it) => dirPart + it.name + (it.node.type === 'dir' ? '/' : '')).filter((n) => n.startsWith(last)); }
    if (opts.length === 1) { parts[parts.length - 1] = opts[0] + (parts.length === 1 ? ' ' : ''); s.input.value = parts.join(' '); }
    else if (opts.length > 1) s.print(opts.map((o) => esc(o)).join('    '), 't-dim');
  }
  function runLine(s, line) {
    const chain = line.split('&&');
    for (const part of chain) { if (runCmd(s, part.trim()) === false) break; }
  }
  function runCmd(s, line) {
    if (!line) return true;
    const pipe = line.split('|').map((x) => x.trim());
    const args = pipe[0].match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g).map((a) => a.replace(/^["']|["']$/g, ''));
    const cmd = args.shift(); const P = s.print; const dim = (t) => `<span class="t-dim">${t}</span>`; const err = (t) => { P(`<span class="t-err">${esc(t)}</span>`); return false; };
    const simTag = '<span class="t-sim">[simulated]</span> ';
    const path = (p) => R.fs.resolve(s.cwd, p);
    switch (cmd) {
      case 'help': P(`<div class="t-help"><b>Files</b>  ls [-la] · cd · pwd · cat · tree · mkdir · touch · rm · mv · nano/nvim · grep · wc<br><b>System</b>  rivenfetch · top · free -h · df -h · uname -a · uptime · date · whoami · history · clear · exit<br><b>RIVEN</b>  riven help · riven theme accent &lt;name|#hex&gt; · riven theme wallpaper &lt;name&gt; · riven open &lt;app&gt; · riven update · riven game-mode on|off<br><b>Network/security</b>  ip a · ping &lt;host&gt; · nmap &lt;target&gt; (lab network only) · apt install &lt;pkg&gt; · ollama list|run<br>${dim('Theme, files and app commands really work inside this page. Network, package and security commands print demonstration output marked [simulated].')}</div>`); return true;
      case 'clear': s.clear(); return true;
      case 'exit': s.exit(); return true;
      case 'pwd': P(esc(s.cwd)); return true;
      case 'whoami': P('len'); return true;
      case 'hostname': P('riven'); return true;
      case 'date': P(new Date().toString()); return true;
      case 'uptime': { const u = R.sys.uptime; P(`up ${Math.floor(u / 3600)}:${String(Math.floor(u / 60) % 60).padStart(2, '0')}, 1 user, load average: ${(R.sys.cpuTotal / 25).toFixed(2)}, ${(R.sys.cpuTotal / 28).toFixed(2)}, 0.41`); return true; }
      case 'uname': P(args.includes('-a') ? `Linux riven ${R.KERNEL} #1 SMP PREEMPT_DYNAMIC Debian-based x86_64 GNU/Linux` : 'Linux'); return true;
      case 'history': P(s.hist.map((h, i) => `${String(i + 1).padStart(4)}  ${esc(h)}`).join('<br>')); return true;
      case 'echo': P(esc(args.join(' ').replace(/\$USER/g, 'len').replace(/\$HOME/g, R.fs.home))); return true;
      case 'cd': { const t = path(args[0] || '~'); const n = R.fs.get(t); if (!n) return err('cd: ' + args[0] + ': No such file or directory'); if (n.type !== 'dir') return err('cd: ' + args[0] + ': Not a directory'); s.cwd = t; return true; }
      case 'ls': case 'll': {
        const flags = args.filter((a) => a.startsWith('-')).join(''); const tgt = path(args.find((a) => !a.startsWith('-')) || '.');
        const n = R.fs.get(tgt); if (!n) return err('ls: cannot access: No such file or directory'); if (n.type !== 'dir') { P(esc(R.fs.base(tgt))); return true; }
        const items = R.fs.list(tgt, flags.includes('a') || cmd === 'll');
        if (flags.includes('l') || cmd === 'll') P(items.map((it) => `<span class="t-dim">${it.node.type === 'dir' ? 'drwxr-xr-x' : '-rw-r--r--'}  len len ${String(R.bytes(R.fs.size(it.node))).padStart(8)}  ${new Date(it.node.mtime).toLocaleDateString()}</span>  ${fmtName(it)}`).join('<br>'));
        else P(`<div class="t-cols">${items.map(fmtName).join('')}</div>`);
        return true;
      }
      case 'tree': { const lines = []; const rec = (p, pre, d) => { const items = R.fs.list(p) || []; items.forEach((it, i) => { const last = i === items.length - 1; lines.push(dim(pre + (last ? '└── ' : '├── ')) + fmtName(it)); if (it.node.type === 'dir' && d < 2) rec(it.path, pre + (last ? '    ' : '│   '), d + 1); }); }; rec(path(args[0] || '.'), '', 0); P(lines.join('<br>')); return true; }
      case 'cat': { if (!args[0]) return err('cat: missing file'); const n = R.fs.get(path(args[0])); if (!n) return err('cat: ' + args[0] + ': No such file or directory'); if (n.type === 'dir') return err('cat: ' + args[0] + ': Is a directory'); if (!n.content) { P(dim('(binary or placeholder file, ' + R.bytes(R.fs.size(n)) + ')')); return true; } let c = n.content; if (pipe[1] && pipe[1].startsWith('grep')) { const q = pipe[1].split(/\s+/)[1] || ''; c = c.split('\n').filter((l) => l.includes(q)).join('\n'); } if (pipe[1] && pipe[1].startsWith('wc')) c = `${c.split('\n').length} ${c.split(/\s+/).filter(Boolean).length} ${c.length}`; P(`<pre>${esc(c)}</pre>`); return true; }
      case 'grep': { const q = args[0]; const n = R.fs.get(path(args[1] || '')); if (!q || !n || !n.content) return err('usage: grep PATTERN FILE'); P(`<pre>${esc(n.content.split('\n').filter((l) => l.includes(q)).join('\n'))}</pre>`); return true; }
      case 'wc': { const n = R.fs.get(path(args[args.length - 1] || '')); if (!n || n.content == null) return err('usage: wc FILE'); P(`${n.content.split('\n').length} ${n.content.split(/\s+/).filter(Boolean).length} ${n.content.length} ${esc(args[args.length - 1])}`); return true; }
      case 'mkdir': { if (!args[0]) return err('mkdir: missing operand'); if (!R.fs.mkdir(path(args.filter((a) => a !== '-p')[0]))) return err('mkdir: cannot create directory'); return true; }
      case 'touch': { if (!args[0]) return err('touch: missing file operand'); const t = path(args[0]); if (!R.fs.get(t)) R.fs.write(t, ''); return true; }
      case 'rm': { const t = args.find((a) => !a.startsWith('-')); if (!t) return err('rm: missing operand'); const n = R.fs.get(path(t)); if (!n) return err('rm: cannot remove: No such file'); if (n.type === 'dir' && !args.some((a) => a.includes('r'))) return err('rm: cannot remove: Is a directory'); R.fs.remove(path(t)); P(dim('moved to Trash (RIVEN keeps deleted files recoverable)')); return true; }
      case 'mv': { if (args.length < 2) return err('mv: missing operand'); const a = path(args[0]); if (R.fs.parent(a) !== R.fs.parent(path(args[1]))) return err('mv: prototype only renames within one folder'); if (!R.fs.rename(a, R.fs.base(path(args[1])))) return err('mv: cannot move'); return true; }
      case 'nano': case 'nvim': case 'vim': case 'open': case 'xdg-open': { if (!args[0]) return err(cmd + ': missing file'); const t = path(args[0]); if (!R.fs.get(t) && cmd !== 'open') R.fs.write(t, ''); R.openPath(t); P(dim('opened in ' + (cmd === 'open' || cmd === 'xdg-open' ? 'the default app' : 'Text Editor'))); return true; }
      case 'rivenfetch': case 'neofetch': case 'fastfetch': {
        const S = R.sys, H = S.hw; const u = S.uptime;
        const info = [['', `<b class="t-acc">len</b>@<b class="t-acc">riven</b>`], ['', dim('─────────────')], ['OS', 'RIVEN Linux 1.0 (concept) x86_64'], ['Base', 'Debian 13 "trixie"'], ['Kernel', R.KERNEL], ['Uptime', `${Math.floor(u / 3600)} h ${Math.floor(u / 60) % 60} min`], ['Packages', '1,912 (dpkg), 14 (flatpak)'], ['Shell', 'bash 5.2'], ['Desktop', R.config.sessionName || 'KDE Plasma 6 + RIVEN Shell'], ['Theme', 'RIVEN Midnight/Violet'], ['CPU', H.cpu], ['GPU', H.gpu], ['Memory', `${S.mem.toFixed(1)} GiB / ${S.memTotal} GiB`], ['Disk', '812 GiB / 1.8 TiB (btrfs, LUKS)']];
        P(`<div class="t-fetch"><div class="t-fetch-logo">${RivenBrand.mark(R.config.mark, { size: 120 })}</div><div>${info.map(([k, v]) => k ? `<div><span class="t-acc">${k}</span>: ${v}</div>` : `<div>${v}</div>`).join('')}<div class="t-swatches">${['#09090F', '#171722', '#713BDE', '#A879FF', '#E8E5F0', '#2FB98A', '#E6C26A', '#FF5A5F'].map((c) => `<i style="background:${c}"></i>`).join('')}</div></div></div>`);
        return true;
      }
      case 'top': case 'htop': case 'btop': { const ps = R.sys.procs.slice().sort((a, b) => b.cpu - a.cpu).slice(0, 12); P(`<pre>${dim('  PID USER      %CPU   MEM  COMMAND')}\n${ps.map((p) => `${String(p.pid).padStart(5)} ${p.user.padEnd(8)} ${p.cpu.toFixed(1).padStart(5)} ${String(p.mem + 'M').padStart(6)}  ${esc(p.name)}`).join('\n')}</pre>${dim('snapshot only · the live view is in System Monitor (riven open monitor)')}`); return true; }
      case 'free': { const S = R.sys; P(`<pre>${dim('               total        used        free      shared  buff/cache   available')}\nMem:            ${S.memTotal}Gi       ${S.mem.toFixed(1)}Gi        ${(S.memTotal - S.mem - 4).toFixed(1)}Gi       0.4Gi        4.0Gi        ${(S.memTotal - S.mem).toFixed(1)}Gi\nSwap:          8.0Gi       ${S.swap}Gi        7.8Gi</pre>`); return true; }
      case 'df': P(`<pre>${dim('Filesystem              Size  Used Avail Use% Mounted on')}\n/dev/mapper/riven-root  1.8T  812G  1.0T  44% /\n/dev/mapper/riven-root  1.8T  812G  1.0T  44% /home\n/dev/nvme0n1p1          511M   38M  474M   8% /boot/efi</pre>`); return true;
      case 'ip': P(simTag + `<pre>1: lo: &lt;LOOPBACK,UP&gt; mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: wlp4s0: &lt;BROADCAST,MULTICAST,UP&gt; mtu 1500\n    link/ether 3a:9f:xx:xx:xx:xx (randomised per network)\n    inet 192.168.1.42/24 brd 192.168.1.255 scope global dynamic wlp4s0\n3: rv-lab0: &lt;BROADCAST,UP&gt; mtu 1500   ${dim('# isolated lab bridge')}\n    inet 10.13.37.1/24 scope global rv-lab0</pre>`); return true;
      case 'ping': { const h = args.find((a) => !a.startsWith('-')) || 'riven.example'; P(simTag + `PING ${esc(h)} 56(84) bytes of data.`); let i = 0; const t = setInterval(() => { i++; P(`64 bytes from ${esc(h)}: icmp_seq=${i} ttl=56 time=${(12 + Math.random() * 6).toFixed(1)} ms`); if (i >= 4) { clearInterval(t); P(`--- ${esc(h)} ping statistics ---<br>4 packets transmitted, 4 received, 0% packet loss`); } }, 450); return true; }
      case 'nmap': {
        const t = args.find((a) => !a.startsWith('-'));
        if (!t) return err('usage: nmap [options] <target>');
        if (!/^10\.13\.37\.(\d+|0\/24)$/.test(t)) { P(`<span class="t-warn">riven-sec:</span> In this prototype, scanning is only demonstrated against the built-in simulated lab <b>10.13.37.0/24</b>.<br>${dim('In RIVEN, Security Center keeps a scope list and reminds you to scan only systems you are authorised to test.')}`); return true; }
        P(simTag + `Starting Nmap 7.95 ( demo output ) against ${esc(t)}`);
        setTimeout(() => P(`<pre>Nmap scan report for lab-web.riven.lab (10.13.37.10)\nPORT     STATE SERVICE  VERSION\n22/tcp   open  ssh      OpenSSH 9.9\n80/tcp   open  http     nginx 1.26\n443/tcp  open  https    nginx 1.26\n\nNmap scan report for lab-db.riven.lab (10.13.37.20)\nPORT     STATE    SERVICE\n5432/tcp filtered postgresql\n\n${t.includes('/24') ? '256 IP addresses (2 hosts up) scanned' : '1 IP address (1 host up) scanned'} in 2.41 seconds</pre>${dim('No packets left this page. This is canned output for the design prototype.')}`), 900);
        return true;
      }
      case 'apt': case 'apt-get': case 'pkg': {
        const sub = args[0];
        if (sub === 'install' && args[1]) { P(simTag + `Reading package lists... Done<br>Building dependency tree... Done<br>The following NEW packages will be installed:<br>  ${esc(args.slice(1).join(' '))}<br>${dim('Snapshot #44 created before changes (Btrfs)')}`); setTimeout(() => P(`Setting up ${esc(args[1])} ... done.`), 700); return true; }
        if (sub === 'update') { P(simTag + 'Hit:1 https://deb.debian.org/debian trixie InRelease<br>Hit:2 https://repo.riven.example stable InRelease<br>Reading package lists... Done<br>4 packages can be upgraded. Run \'riven update\' or open Update Center.'); return true; }
        if (sub === 'search' && args[1]) { P(simTag + `${esc(args[1])}/trixie 1.0 amd64<br>  ${dim('(demo result)')}`); return true; }
        return err('usage: apt install|update|search <pkg>');
      }
      case 'sudo': { P(dim('[sudo] password for len: ******** (prototype: accepted)')); return runCmd(s, args.join(' ')); }
      case 'ollama': {
        if (args[0] === 'list') { P(`<pre>${dim('NAME                     SIZE     MODIFIED')}\nllama3.1:8b              4.9 GB   3 days ago\nqwen2.5-coder:7b         4.7 GB   1 week ago\nmistral-nemo:12b         7.1 GB   2 weeks ago\nnomic-embed-text         274 MB   2 weeks ago</pre>${dim('demo data · manage models in AI Studio')}`); return true; }
        if (args[0] === 'run') { P(simTag + `No model runs in this prototype. In RIVEN, "${esc(args[1] || 'model')}" would start locally on your GPU. Opening AI Studio…`); R.wm.open('ai'); return true; }
        return err('usage: ollama list | ollama run <model>');
      }
      case 'riven': return rivenCli(s, args, P, err, dim);
      default:
        if (cmd === 'riven-whoami' || (cmd === 'riven' && args[0] === '--whoami')) return rivenCli(s, ['--whoami'], P, err, dim);
        return err(cmd + ': command not found. Try "help".');
    }
  }
  function fmtName(it) { const k = R.fs.kind(it.name, it.node); return `<span class="t-f t-f-${k}">${esc(it.name)}${it.node.type === 'dir' ? '/' : ''}</span>`; }
  function rivenCli(s, args, P, err, dim) {
    const sub = args[0];
    if (!sub || sub === 'help') { P(`<b>riven</b> — RIVEN system tool (concept)<br>  theme accent &lt;name|#hex&gt;   ${dim('change the accent (works)')}<br>  theme wallpaper &lt;name&gt;       ${dim(R.wallpaperList().map((w) => w.id).join(', '))}<br>  open &lt;app&gt;                   ${dim(Object.keys(R.apps).join(', '))}<br>  update                       ${dim('check for updates (simulated)')}<br>  game-mode on|off             ${dim('toggle game mode')}<br>  privacy                      ${dim('privacy summary')}<br>  snapshot list                ${dim('Btrfs snapshots (simulated)')}<br>  --whoami`); return true; }
    if (sub === 'theme' && args[1] === 'accent') { const v = args[2] || ''; const a = R.accents.find((x) => x.id === v.toLowerCase()); if (!R.setAccent(a ? a.hex : v)) return err('unknown accent. Try: ' + R.accents.map((x) => x.id).join(', ') + ' or #rrggbb'); P(`accent → <span class="t-acc">${esc(a ? a.name : v)}</span>`); return true; }
    if (sub === 'theme' && args[1] === 'wallpaper') { const w = R.wallpaperList().find((x) => x.id === args[2]); if (!w) return err('unknown wallpaper'); R.setWallpaper(w.id); P('wallpaper → ' + esc(w.name)); return true; }
    if (sub === 'open') { if (!R.apps[args[1]]) return err('unknown app: ' + (args[1] || '') + '. Try: ' + Object.keys(R.apps).join(', ')); R.wm.open(args[1]); return true; }
    if (sub === 'update') { P('<span class="t-sim">[simulated]</span> Checking Debian and RIVEN repositories…'); setTimeout(() => P('4 updates available: linux-image-riven (6.18.60-riven2), mesa 25.0.7, riven-shell 1.0.3, firefox-esr security fix.<br>Run them from Update Center (a snapshot is taken first).'), 600); return true; }
    if (sub === 'game-mode') { R.toggle('gamemode', args[1] !== 'off'); P('game mode ' + (args[1] === 'off' ? 'off' : 'on')); return true; }
    if (sub === 'privacy') { P(`telemetry: <span class="t-ok">off</span> · firewall: <span class="t-ok">${R.tog('firewall').on ? 'deny inbound' : 'OFF'}</span> · DNS: <span class="t-ok">DoT (Quad9)</span> · MAC: <span class="t-ok">random per network</span> · onion routing: ${R.tog('tor').on ? 'on' : 'off'}`); return true; }
    if (sub === 'snapshot') { P(`<span class="t-sim">[simulated]</span><pre>  #  date              description\n 41  2026-12-01 09:12  pre-update (14 packages)\n 42  2026-12-01 09:14  post-update\n 43  2026-12-04 21:30  manual: before driver change</pre>`); return true; }
    if (sub === '--whoami') { const msg = 'You are the operator. RIVEN only answers to you.'; const id = R.uid('dec'); P(`<span class="t-acc" id="${id}"></span>`); const el = document.getElementById(id); const glyph = '▚▞▟▙█▓▒░<>/\\#%&'; let f = 0; const t = setInterval(() => { f++; el.textContent = msg.split('').map((c, i) => (i < f * 2 ? c : c === ' ' ? ' ' : glyph[Math.floor(Math.random() * glyph.length)])).join(''); if (f * 2 >= msg.length) clearInterval(t); }, 28); return true; }
    return err('riven: unknown command "' + sub + '". Try "riven help".');
  }

  // =====================================================================================
  // BROWSER (offline demo pages)
  // =====================================================================================
  R.app({
    id: 'browser', name: 'RIVEN Browser', icon: 'browser', group: 'everyday', w: 1040, h: 680, desc: 'Private web browser (offline demo pages)', keywords: 'web internet firefox tor onion private',
    render(win) {
      const st = { tabs: [], cur: 0 };
      win.body.innerHTML = `<div class="rv-app rv-browser"><div class="rv-br-tabs"></div>
        <div class="rv-br-bar"><button class="rv-icon-btn" data-b="back" aria-label="Back">${icon('left', 16)}</button><button class="rv-icon-btn" data-b="fwd" aria-label="Forward">${icon('right', 16)}</button><button class="rv-icon-btn" data-b="reload" aria-label="Reload">${icon('refresh', 15)}</button>
          <form class="rv-br-url"><span class="rv-br-lock">${icon('lock', 13)}</span><input aria-label="Address" spellcheck="false"><span class="rv-br-shield" title="Tracker protection">${icon('security', 14)}<b>0</b></span></form>
          <button class="rv-btn rv-btn-sm rv-br-onion" data-b="onion">${icon('layers', 14)} Onion window</button></div>
        <div class="rv-br-page"></div></div>`;
      const page = win.body.querySelector('.rv-br-page'), url = win.body.querySelector('.rv-br-url input');
      const tab = () => st.tabs[st.cur];
      const newTab = (u, onion) => { st.tabs.push({ url: u || 'riven://start', hist: [], fwd: [], onion: !!onion }); st.cur = st.tabs.length - 1; load(tab().url, false); };
      const drawTabs = () => {
        win.body.querySelector('.rv-br-tabs').innerHTML = st.tabs.map((t, i) => `<button class="rv-br-tab ${i === st.cur ? 'on' : ''} ${t.onion ? 'onion' : ''}" data-tab="${i}">${icon(t.onion ? 'layers' : 'browser', 13)}<span>${esc(titleOf(t.url))}</span>${st.tabs.length > 1 ? `<i data-close="${i}">${icon('close', 11)}</i>` : ''}</button>`).join('') + `<button class="rv-br-newtab" data-b="new" aria-label="New tab">${icon('plus', 14)}</button>`;
        win.body.querySelector('.rv-browser').classList.toggle('rv-onion', tab().onion);
      };
      const titleOf = (u) => u.startsWith('riven://start') ? 'New tab' : u.startsWith('riven://search') ? 'Search: ' + decodeURIComponent((u.split('q=')[1] || '')) : u.startsWith('riven://privacy') ? 'Privacy report' : u.startsWith('riven://docs') ? 'RIVEN Docs' : u.startsWith('riven://onion') ? 'Onion window' : u.replace(/^https?:\/\//, '').split('/')[0];
      const load = (u, push) => {
        const t = tab(); if (push !== false && t.url !== u) { t.hist.push(t.url); t.fwd = []; } t.url = u; url.value = u.startsWith('riven://start') ? '' : u;
        page.innerHTML = renderPage(u, t); page.scrollTop = 0; drawTabs(); win.setTitle(titleOf(u) + ' — RIVEN Browser');
        win.body.querySelector('.rv-br-shield b').textContent = u.startsWith('riven://') ? 0 : Math.floor(3 + Math.random() * 14);
        const q = page.querySelector('.rv-br-search'); if (q) q.addEventListener('submit', (e) => { e.preventDefault(); const v = q.querySelector('input').value.trim(); if (v) load('riven://search?q=' + encodeURIComponent(v)); });
      };
      win.body.querySelector('.rv-br-url').addEventListener('submit', (e) => { e.preventDefault(); let v = url.value.trim(); if (!v) return; if (!/^[a-z]+:\/\//.test(v)) v = v.includes('.') && !v.includes(' ') ? 'https://' + v : 'riven://search?q=' + encodeURIComponent(v); load(v); });
      win.body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-b]'); const t = tab();
        if (b) { const a = b.dataset.b; if (a === 'back' && t.hist.length) { t.fwd.push(t.url); load(t.hist.pop(), false); } if (a === 'fwd' && t.fwd.length) { t.hist.push(t.url); load(t.fwd.pop(), false); } if (a === 'reload') load(t.url, false); if (a === 'new') newTab(); if (a === 'onion') newTab('riven://onion', true); return; }
        const c = e.target.closest('[data-close]'); if (c) { e.stopPropagation(); st.tabs.splice(+c.dataset.close, 1); st.cur = Math.min(st.cur, st.tabs.length - 1); load(tab().url, false); return; }
        const tb = e.target.closest('[data-tab]'); if (tb) { st.cur = +tb.dataset.tab; load(tab().url, false); return; }
        const l = e.target.closest('[data-href]'); if (l) { e.preventDefault(); load(l.dataset.href); }
        const o = e.target.closest('[data-openapp]'); if (o) R.wm.open(o.dataset.openapp);
      });
      newTab((win.args && win.args.url) || 'riven://start');
      win.onArgs = (a) => a.url && newTab(a.url);
    },
  });
  function renderPage(u, t) {
    const tiles = [['RIVEN Docs', 'riven://docs', 'note'], ['Privacy report', 'riven://privacy', 'privacy'], ['Search', 'riven://search?q=riven+linux', 'search'], ['Onion window', 'riven://onion', 'layers']];
    if (u.startsWith('riven://start')) return `<div class="rv-br-start">${RivenBrand.mark(R.config.mark, { size: 54 })}<form class="rv-br-search"><span>${icon('search', 18)}</span><input placeholder="Search privately or type an address" aria-label="Search"></form>
      <div class="rv-br-tiles">${tiles.map(([n, h, ic]) => `<a href="#" data-href="${h}" class="rv-br-tile"><span>${icon(ic, 20)}</span>${n}</a>`).join('')}</div>
      <div class="rv-br-stats"><div><b>${(1200 + Math.round(Math.random() * 300)).toLocaleString()}</b><span>trackers blocked this week</span></div><div><b>0</b><span>bytes of telemetry sent</span></div><div><b>HTTPS-only</b><span>everywhere</span></div></div>
      <p class="rv-br-offline">${icon('info', 14)} This prototype is offline. Pages are built-in demonstrations; real browsing is replaced by them.</p></div>`;
    if (u.startsWith('riven://onion')) return `<div class="rv-br-onion-page"><div class="rv-br-onion-head">${icon('layers', 30)}<h2>Onion window</h2><p>Traffic in this window would go through the Tor network. ${R.ui.sim}</p></div>
      <div class="rv-circuit"><div><b>This browser</b><span>riven</span></div><i></i><div><b>Guard</b><span>Relay · DE</span></div><i></i><div><b>Middle</b><span>Relay · NL</span></div><i></i><div><b>Exit</b><span>Relay · SE</span></div><i></i><div><b>Site</b><span>example.onion</span></div></div>
      <div class="rv-card"><h3>How RIVEN handles Tor</h3><p>Design proposal: RIVEN installs the official, unmodified <b>Tor Browser</b> (through torbrowser-launcher) for anonymity, and offers this onion window only as a convenience. A modified browser may not use the Tor name or logo (Tor Project brand policy), so RIVEN's own window is called "Onion window".</p>
      <p class="rv-muted">Fingerprinting protection, letterboxing and "New identity" come from Tor Browser itself.</p><button class="rv-btn" data-openapp="privacy">Open Privacy Center</button></div></div>`;
    if (u.startsWith('riven://search')) { const q = decodeURIComponent(u.split('q=')[1] || '').replace(/\+/g, ' '); return `<div class="rv-br-serp"><form class="rv-br-search rv-sm"><span>${icon('search', 16)}</span><input value="${esc(q)}" aria-label="Search"></form><p class="rv-muted">Demo results · nothing was sent anywhere.</p>
      ${[['RIVEN Docs — Getting started', 'riven://docs', 'Install, first boot, Plasma and Hyprland sessions, app centers and privacy defaults.'], ['Privacy report for this browser', 'riven://privacy', 'Which trackers were blocked and what this browser never sends.'], ['Onion window', 'riven://onion', 'Route a window through the Tor network (simulated).']].map(([title, h, d]) => `<a href="#" class="rv-serp-item" data-href="${h}"><small>${h}</small><b>${title}</b><p>${d}</p></a>`).join('')}</div>`; }
    if (u.startsWith('riven://privacy')) return `<div class="rv-br-doc"><h1>Browser privacy report</h1><p class="rv-muted">Local only. Demo figures.</p><div class="rv-br-stats"><div><b>1,284</b><span>trackers blocked</span></div><div><b>37</b><span>fingerprinting scripts stopped</span></div><div><b>0</b><span>cookies kept after closing</span></div></div><table class="rv-table"><thead><tr><th>Tracker</th><th>Blocked on</th><th>Count</th></tr></thead><tbody>${[['ad network (example)', '14 sites', 412], ['analytics (example)', '22 sites', 388], ['social widget (example)', '9 sites', 201], ['session replay (example)', '3 sites', 66]].map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>`;
    if (u.startsWith('riven://docs')) return `<div class="rv-br-doc"><h1>Getting started with RIVEN</h1><p>RIVEN is a Debian-based Linux distribution for everyday computing, gaming, AI and security work.</p><h2>Sessions</h2><p><b>Plasma</b> is the default desktop. <b>Hyprland</b> is an optional tiling session. Both share the same apps and settings.</p><h2>Centers</h2><ul><li>AppHub: install apps from the RIVEN repository, Debian and Flathub.</li><li>Gaming Center: Steam, Proton, Heroic, Lutris in one place.</li><li>AI Studio: local models with Ollama. Nothing leaves your PC unless you choose a cloud provider.</li><li>Privacy and Security Centers: permissions, firewall, DNS, toolkits.</li></ul><p class="rv-muted">Demo page shipped with the prototype.</p></div>`;
    return `<div class="rv-br-offline-page">${icon('globe2', 40)}<h2>No network in the prototype</h2><p>RIVEN Browser would load <b>${esc(u)}</b> with tracker protection, HTTPS-only mode and no telemetry. This design prototype never makes network requests.</p><a href="#" class="rv-btn" data-href="riven://start">Back to start page</a></div>`;
  }

  // =====================================================================================
  // SYSTEM MONITOR
  // =====================================================================================
  R.app({
    id: 'monitor', name: 'System Monitor', icon: 'monitor', group: 'system', w: 980, h: 640, desc: 'CPU, memory, GPU, network and processes', keywords: 'task manager processes performance resources btop',
    render(win) {
      const L = ui.layout(win, {
        cls: 'rv-monitor', items: [{ id: 'overview', name: 'Overview', icon: 'gauge' }, { id: 'procs', name: 'Processes', icon: 'list' }, { id: 'sensors', name: 'Sensors', icon: 'flame' }],
        foot: `<span class="rv-muted">${icon('info', 13)} Simulated hardware values</span>`,
        render: {
          overview(p) {
            p.innerHTML = ui.head('Overview', R.sys.hw.cpu) + `<div class="rv-mon-grid">
              ${[['cpu', 'CPU', 'cpu'], ['mem', 'Memory', 'memory'], ['gpu', 'GPU', 'gpu'], ['net', 'Network', 'network'], ['disk', 'Disk', 'disk']].map(([k, n, ic]) => `<div class="rv-card rv-mon-card rv-mon-${k}"><div class="rv-mon-top">${icon(ic, 16)}<b>${n}</b><span class="rv-mon-val" data-v="${k}"></span></div><canvas data-c="${k}"></canvas><div class="rv-mon-sub" data-s="${k}"></div></div>`).join('')}
              <div class="rv-card rv-mon-card rv-mon-cores"><div class="rv-mon-top">${icon('cpu', 16)}<b>Per core</b></div><canvas data-c="cores"></canvas></div></div>`;
          },
          procs(p) {
            p.innerHTML = ui.head('Processes', '', `<label class="rv-search-field rv-sm">${icon('search', 14)}<input placeholder="Filter" aria-label="Filter processes"></label>`) + `<div class="rv-card rv-tablewrap"><table class="rv-table rv-proc-table"><thead><tr><th data-k="name">Name</th><th data-k="pid">PID</th><th data-k="user">User</th><th data-k="cpu">CPU %</th><th data-k="mem">Memory</th><th></th></tr></thead><tbody></tbody></table></div>`;
            p.querySelector('input').addEventListener('input', () => drawProcs(p));
            p.querySelector('thead').addEventListener('click', (e) => { const th = e.target.closest('[data-k]'); if (th) { sort = sort === th.dataset.k ? '-' + th.dataset.k : th.dataset.k; drawProcs(p); } });
            p.addEventListener('click', (e) => { const b = e.target.closest('[data-kill]'); if (!b) return; const pid = +b.dataset.kill; const pr = R.sys.procs.find((x) => x.pid === pid); if (['systemd', 'kwin_wayland', 'riven-shell'].includes(pr.name)) { R.sim(pr.name + ' is essential to the session; RIVEN asks twice before ending it.'); return; } R.sys.procs = R.sys.procs.filter((x) => x.pid !== pid); R.notify({ app: 'System Monitor', icon: 'monitor', title: 'Ended ' + pr.name, body: 'Removed from the simulated process list.' }); drawProcs(p); });
            drawProcs(p);
          },
          sensors(p) { p.innerHTML = ui.head('Sensors', 'lm-sensors + GPU driver (simulated)') + `<div class="rv-card rv-rows" data-sens></div>`; },
        },
        onShow: () => refresh(),
      });
      let sort = '-cpu';
      const drawProcs = (p) => {
        const q = (p.querySelector('input').value || '').toLowerCase(); const k = sort.replace('-', ''), dir = sort.startsWith('-') ? -1 : 1;
        const rows = R.sys.procs.filter((x) => x.name.toLowerCase().includes(q)).sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * dir);
        p.querySelector('tbody').innerHTML = rows.map((x) => `<tr><td>${icon('hex', 13)} ${esc(x.name)}</td><td>${x.pid}</td><td>${x.user}</td><td><span class="rv-cellbar"><i style="width:${Math.min(100, x.cpu * 5)}%"></i>${x.cpu.toFixed(1)}</span></td><td>${x.mem} MB</td><td><button class="rv-btn rv-btn-xs" data-kill="${x.pid}">End</button></td></tr>`).join('');
      };
      const refresh = () => {
        const S = R.sys, ov = L.panes.overview, h = S.hist;
        if (!ov.hidden && ov.innerHTML) {
          const set = (k, v, s) => { const e = ov.querySelector(`[data-v="${k}"]`); if (e) e.textContent = v; const ss = ov.querySelector(`[data-s="${k}"]`); if (ss) ss.textContent = s; };
          set('cpu', S.cpuTotal.toFixed(0) + '%', `${S.temp.toFixed(0)} °C · 4.2 GHz · 16 threads`); set('mem', (S.mem).toFixed(1) + ' GB', `of ${S.memTotal} GB · swap ${S.swap} GB`);
          set('gpu', S.gpu.toFixed(0) + '%', `${S.vram.toFixed(1)} / ${S.vramTotal} GB VRAM · ${S.gpuTemp.toFixed(0)} °C`); set('net', '↓ ' + R.bytes(S.netDown * 1024) + '/s', '↑ ' + R.bytes(S.netUp * 1024) + '/s · Wi-Fi');
          set('disk', R.bytes((S.diskR + S.diskW) * 1024 * 1024) + '/s', `read ${S.diskR.toFixed(0)} MB/s · write ${S.diskW.toFixed(0)} MB/s`);
          const c = (k) => ov.querySelector(`[data-c="${k}"]`);
          ui.spark(c('cpu'), h.cpu, { max: 100, grid: true }); ui.spark(c('mem'), h.mem, { max: 100, grid: true }); ui.spark(c('gpu'), h.gpu, { max: 100, grid: true });
          ui.spark(c('net'), h.down, { grid: true }); ui.spark(c('disk'), h.disk, { grid: true }); ui.bars(c('cores'), S.cpu);
        }
        if (!L.panes.procs.hidden && L.panes.procs.innerHTML && R.sys.tickN % 2 === 0) drawProcs(L.panes.procs);
        const sp = L.panes.sensors.querySelector('[data-sens]');
        if (sp && !L.panes.sensors.hidden) sp.innerHTML = [['CPU package', S.temp.toFixed(0) + ' °C', 'cpu'], ['GPU edge', S.gpuTemp.toFixed(0) + ' °C', 'gpu'], ['NVMe', (S.temp - 6).toFixed(0) + ' °C', 'disk'], ['CPU fan', S.fan + ' RPM', 'refresh'], ['Battery', S.battery + ' % · AC connected', 'battery']].map(([n, v, ic]) => ui.row(n, '', `<b class="rv-num">${v}</b>`, ic)).join('');
      };
      L.show('overview');
      return R.on('tick', refresh);
    },
  });

  // =====================================================================================
  // UPDATE CENTER
  // =====================================================================================
  const UPDATES = [
    { id: 'kernel', name: 'RIVEN kernel', pkg: 'linux-image-riven', from: '6.18.59-riven1', to: '6.18.60-riven2', size: 98e6, kind: 'System', reboot: true, notes: 'Stable 6.18.60 upstream fixes; AMD P-state and NVMe power fixes. Previous kernel stays in the boot menu.' },
    { id: 'mesa', name: 'Mesa graphics', pkg: 'mesa-vulkan-drivers', from: '25.0.5', to: '25.0.7', size: 41e6, kind: 'Graphics', notes: 'RADV and ANV fixes for recent games.' },
    { id: 'shell', name: 'RIVEN Shell', pkg: 'riven-shell', from: '1.0.2', to: '1.0.3', size: 6e6, kind: 'RIVEN', notes: 'Launcher search ranking, notification grouping.' },
    { id: 'ff', name: 'Firefox ESR (security)', pkg: 'firefox-esr', from: '140.5.0esr', to: '140.6.0esr', size: 72e6, kind: 'Security', notes: 'Debian security advisory (demo).' },
    { id: 'flat', name: 'Flatpak apps', pkg: '3 apps from Flathub', from: '', to: '', size: 130e6, kind: 'Apps', notes: 'Krita, OBS Studio, Signal.' },
  ];
  R.app({
    id: 'updates', name: 'Update Center', icon: 'update', group: 'riven', w: 920, h: 620, desc: 'System, driver and app updates with snapshots', keywords: 'upgrade apt patches firmware rollback snapshot',
    render(win) {
      const st = { done: false, running: false, pick: new Set(UPDATES.map((u) => u.id)) };
      const L = ui.layout(win, {
        cls: 'rv-updates', items: [{ id: 'avail', name: 'Available', icon: 'download', badge: UPDATES.length }, { id: 'history', name: 'History & rollback', icon: 'backup' }, { id: 'firmware', name: 'Firmware', icon: 'chip' }, { id: 'prefs', name: 'Preferences', icon: 'sliders' }],
        render: {
          avail: (p) => drawAvail(p),
          history(p) {
            p.innerHTML = ui.head('History & rollback', 'Every update is wrapped in a Btrfs snapshot (an ORBIT feature that RIVEN keeps). You can boot or restore any of them.', ui.sim) + `<div class="rv-timeline">${[['#43', 'Dec 4, 21:30', 'Manual snapshot: before driver change', 'manual'], ['#42', 'Dec 1, 09:14', 'After update: 14 packages', 'post'], ['#41', 'Dec 1, 09:12', 'Before update: 14 packages', 'pre'], ['#38', 'Nov 24, 18:02', 'After update: kernel 6.18.59-riven1', 'post'], ['#37', 'Nov 24, 18:00', 'Before update: kernel 6.18.59-riven1', 'pre']].map(([n, d, t, k]) => `<div class="rv-tl-item rv-tl-${k}"><i></i><div><b>${t}</b><span>${n} · ${d}</span></div><button class="rv-btn rv-btn-sm" data-restore="${n}">Restore</button></div>`).join('')}</div>`;
            p.addEventListener('click', (e) => { const b = e.target.closest('[data-restore]'); if (b) R.sim(`Snapshot ${b.dataset.restore} would become the system at the next boot. The current system is kept so you can undo.`); });
          },
          firmware(p) { p.innerHTML = ui.head('Firmware', 'fwupd + LVFS. Checked only when you ask (no automatic background check).', ui.sim) + `<div class="rv-card rv-rows">${ui.row('System firmware (UEFI)', 'Version 1.42 · up to date', '', 'chip')}${ui.row('NVMe SSD', 'Version 4B2QGXA7 · update 4B2QGXA8 available', '<button class="rv-btn rv-btn-sm" data-fw>Update</button>', 'disk')}${ui.row('Wireless controller', 'Version 0.9.3 · up to date', '', 'controller')}</div><button class="rv-btn" data-fwcheck>${icon('refresh', 14)} Check LVFS now</button>`; p.addEventListener('click', (e) => { if (e.target.closest('[data-fw]')) R.sim('The SSD firmware would be flashed by fwupd after a restart.'); if (e.target.closest('[data-fwcheck]')) R.sim('fwupd would download LVFS metadata once (one request to cdn.fwupd.org).'); }); },
          prefs(p) { p.innerHTML = ui.head('Preferences', '') + `<div class="rv-card rv-rows">${ui.row('Update channel', 'Stable gets tested packages; Testing gets them two weeks earlier.', ui.seg([['stable', 'Stable'], ['testing', 'Testing']], 'stable'), 'layers')}${ui.row('Snapshot before every update', 'Recommended. Lets you roll back from the boot menu.', ui.switch(true), 'backup')}${ui.row('Check automatically', 'Daily, on unmetered networks only.', ui.switch(true), 'clock')}${ui.row('Install security updates automatically', 'unattended-upgrades for Debian security only.', ui.switch(false), 'security')}${ui.row('Include Flatpak apps', '', ui.switch(true), 'apphub')}</div>`; },
        },
      });
      function drawAvail(p) {
        if (st.done) { p.innerHTML = ui.head('Up to date', 'Last checked just now.') + `<div class="rv-big-ok">${icon('check', 40)}<h3>Your system is up to date</h3><p class="rv-muted">Snapshot #44 holds the previous state. The new kernel is used after a restart.</p><button class="rv-btn rv-btn-primary" data-reboot>Restart now</button></div>`; p.querySelector('[data-reboot]').onclick = () => R.sim('Restarting would boot kernel 6.18.60-riven2. The previous kernel stays in the boot menu.'); return; }
        const total = UPDATES.filter((u) => st.pick.has(u.id)).reduce((s, u) => s + u.size, 0);
        p.innerHTML = ui.head('5 updates available', `${R.bytes(total)} to download · a snapshot is taken first`, `<button class="rv-btn rv-btn-primary" data-go ${st.running ? 'disabled' : ''}>${icon('download', 14)} Update selected</button>`) + `
          <div class="rv-upd-progress" hidden><div class="rv-upd-step"></div>${ui.meter(0, 'rv-upd-meter')}<div class="rv-muted rv-upd-detail"></div></div>
          <div class="rv-upd-list">${UPDATES.map((u) => `<details class="rv-card rv-upd"><summary><input type="checkbox" ${st.pick.has(u.id) ? 'checked' : ''} data-pick="${u.id}" aria-label="Select ${u.name}">${ui.tile(u.kind === 'Security' ? 'security' : u.kind === 'Graphics' ? 'gpu' : u.kind === 'Apps' ? 'apphub' : u.kind === 'RIVEN' ? 'hex' : 'chip')}<div><b>${u.name}</b><span class="rv-muted">${u.pkg}${u.from ? ` · ${u.from} → ${u.to}` : ''}</span></div>${ui.badge(u.kind, u.kind === 'Security' ? 'warn' : '')}${u.reboot ? ui.badge('Restart', 'info') : ''}<em>${R.bytes(u.size)}</em></summary><p>${u.notes}</p></details>`).join('')}</div>`;
        p.addEventListener('change', (e) => { const c = e.target.closest('[data-pick]'); if (c) { c.checked ? st.pick.add(c.dataset.pick) : st.pick.delete(c.dataset.pick); } });
        p.querySelector('[data-go]').onclick = () => {
          st.running = true; const pr = p.querySelector('.rv-upd-progress'); pr.hidden = false; p.querySelector('[data-go]').disabled = true;
          const steps = [['Creating snapshot #44 (Btrfs)', 900], ['Downloading ' + R.bytes(total), 2200], ['Verifying signatures (Debian + RIVEN keys)', 700], ['Installing packages', 2000], ['Updating boot menu', 600]];
          ui.run(steps, (i, label, pct) => { pr.querySelector('.rv-upd-step').innerHTML = `${label} ${ui.sim}`; pr.querySelector('.rv-meter i').style.width = pct + '%'; pr.querySelector('.rv-upd-detail').textContent = `Step ${i + 1} of ${steps.length} · ${pct}%`; },
            () => { st.done = true; st.running = false; drawAvail(p); R.notify({ app: 'Update Center', icon: 'update', title: 'Updates installed', body: 'Restart to use kernel 6.18.60-riven2. Snapshot #44 can undo this.', actions: [{ label: 'Restart later', run: () => {} }] }); R.emit('updates-done'); });
        };
      }
      L.show((win.args && win.args.page) || 'avail');
    },
  });
  R.updatesPending = () => 5;
})();
