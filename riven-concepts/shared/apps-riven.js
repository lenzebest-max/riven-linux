/* RIVEN prototype: the RIVEN Centers. Every system action here is a demonstration and is
   labelled "Simulated". Real software named here is described, never bundled or imitated. */
(function () {
  'use strict';
  const R = window.Riven, ui = R.ui, esc = R.esc;

  // =====================================================================================
  // APPHUB
  // =====================================================================================
  const CAT = [
    ['discover', 'Discover', 'star'], ['security', 'Security toolkits', 'security'], ['gaming', 'Gaming', 'gaming'], ['ai', 'AI & ML', 'ai'], ['dev', 'Development', 'code'],
    ['office', 'Productivity', 'note'], ['media', 'Graphics & media', 'brush'], ['comms', 'Communication', 'chat'], ['system', 'System & privacy', 'sliders'],
  ];
  // [name, category, source, license, size MB, description, installed]
  const APPS = [
    ['Steam', 'gaming', 'Debian non-free', 'Proprietary', 310, 'Valve\'s game store and launcher, with Proton for Windows games.', true],
    ['Heroic Games Launcher', 'gaming', 'Flathub', 'GPL-3.0', 180, 'Epic, GOG and Amazon libraries in one open-source launcher.', true],
    ['Lutris', 'gaming', 'Debian', 'GPL-3.0', 22, 'Install scripts and runners for games from anywhere.', false],
    ['ProtonUp-Qt', 'gaming', 'Flathub', 'GPL-3.0', 60, 'Install and manage Proton-GE and Wine-GE versions.', true],
    ['MangoHud', 'gaming', 'Debian', 'MIT', 3, 'In-game overlay for FPS, frame times, temperatures.', true],
    ['Gamescope', 'gaming', 'Debian backports', 'BSD-2', 4, 'Micro-compositor for games: upscaling, frame limits, HDR.', true],
    ['Bottles', 'gaming', 'Flathub', 'GPL-3.0', 120, 'Run Windows software in managed Wine prefixes.', false],
    ['Ollama', 'ai', 'RIVEN', 'MIT', 120, 'Run large language models locally. Cloud features off by default in RIVEN.', true],
    ['llama.cpp', 'ai', 'RIVEN', 'MIT', 40, 'Fast local inference engine (CPU, CUDA, ROCm, Vulkan).', false],
    ['ComfyUI', 'ai', 'RIVEN', 'GPL-3.0', 600, 'Node-based local image generation.', false],
    ['whisper.cpp', 'ai', 'RIVEN', 'MIT', 15, 'Offline speech-to-text.', true],
    ['Piper', 'ai', 'RIVEN', 'GPL-3.0', 30, 'Offline text-to-speech (voices have their own licences).', false],
    ['Wireshark', 'security', 'Debian', 'GPL-2.0', 95, 'Network protocol analyser.', true],
    ['Nmap', 'security', 'Debian', 'NPSL', 25, 'Network discovery and security auditing.', true],
    ['OWASP ZAP', 'security', 'Flathub', 'Apache-2.0', 280, 'Web application security scanner and proxy.', false],
    ['Ghidra', 'security', 'Flathub', 'Apache-2.0', 520, 'Reverse-engineering suite from the NSA, open source.', false],
    ['Rizin + Cutter', 'security', 'Debian', 'LGPL-3.0', 70, 'Reverse-engineering framework with a GUI.', false],
    ['Autopsy', 'security', 'RIVEN', 'Apache-2.0', 900, 'Digital forensics platform on The Sleuth Kit.', false],
    ['Aircrack-ng', 'security', 'Debian', 'GPL-2.0', 6, 'Wi-Fi security auditing suite.', false],
    ['Hashcat', 'security', 'Debian', 'MIT', 40, 'Password recovery for authorised audits.', false],
    ['Metasploit Framework', 'security', 'RIVEN', 'BSD-3', 650, 'Exploit development and validation framework.', false],
    ['Greenbone (OpenVAS)', 'security', 'Debian', 'AGPL-3.0', 400, 'Vulnerability scanner and management.', false],
    ['VSCodium', 'dev', 'Flathub', 'MIT', 380, 'Telemetry-free build of the VS Code editor.', true],
    ['Neovim', 'dev', 'Debian', 'Apache-2.0', 12, 'Hyperextensible terminal editor.', true],
    ['Podman Desktop', 'dev', 'Flathub', 'Apache-2.0', 260, 'Containers without a root daemon.', false],
    ['Git', 'dev', 'Debian', 'GPL-2.0', 30, 'Version control.', true],
    ['LibreOffice', 'office', 'Debian', 'MPL-2.0', 520, 'Documents, spreadsheets, presentations.', true],
    ['Thunderbird', 'office', 'Debian', 'MPL-2.0', 240, 'Email and calendar.', false],
    ['Obsidian', 'office', 'Flathub', 'Proprietary', 320, 'Markdown knowledge base.', false],
    ['Krita', 'media', 'Flathub', 'GPL-3.0', 330, 'Digital painting.', false],
    ['GIMP', 'media', 'Debian', 'GPL-3.0', 210, 'Image editor.', true],
    ['Blender', 'media', 'Flathub', 'GPL-3.0', 900, '3D creation suite.', false],
    ['Kdenlive', 'media', 'Debian', 'GPL-3.0', 160, 'Video editor.', false],
    ['OBS Studio', 'media', 'Flathub', 'GPL-2.0', 280, 'Recording and live streaming.', true],
    ['mpv', 'media', 'Debian', 'GPL-2.0', 8, 'Minimal, powerful media player.', true],
    ['Signal', 'comms', 'Flathub', 'AGPL-3.0', 250, 'End-to-end encrypted messenger.', false],
    ['Element', 'comms', 'Flathub', 'AGPL-3.0', 220, 'Matrix chat client.', false],
    ['KeePassXC', 'system', 'Debian', 'GPL-3.0', 18, 'Offline password manager.', true],
    ['Tor Browser (official)', 'system', 'Debian (launcher)', 'BSD-3 / MPL-2.0', 110, 'Installed unmodified via torbrowser-launcher.', false],
    ['VeraCrypt', 'system', 'RIVEN', 'Apache-2.0 / TrueCrypt', 25, 'Encrypted containers.', false],
    ['Syncthing', 'system', 'Debian', 'MPL-2.0', 30, 'Peer-to-peer file sync, no cloud.', false],
    ['Flatseal', 'system', 'Flathub', 'GPL-3.0', 4, 'Review Flatpak app permissions.', true],
  ].map(([name, cat, src, lic, size, desc, inst]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, cat, src, lic, size: size * 1e6, desc, inst }));
  R.catalog = APPS;
  const appTile = (a) => { const hue = [...a.name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360; return `<span class="rv-store-ico" style="--h:${hue}">${esc(a.name.replace(/[^A-Za-z]/g, '').slice(0, 2))}</span>`; };
  R.app({
    id: 'apphub', name: 'AppHub', icon: 'apphub', group: 'riven', w: 1060, h: 680, desc: 'Install apps and toolkits', keywords: 'store software center discover flathub install packages',
    render(win) {
      const st = { cat: 'discover', q: '', detail: null, installing: {} };
      const items = [{ id: 'browse', name: 'Discover', icon: 'star' }, ...CAT.slice(1).map(([id, n, ic]) => ({ id: 'c-' + id, name: n, icon: ic })), '-', { id: 'installed', name: 'Installed', icon: 'check' }, { id: 'sources', name: 'Sources', icon: 'layers' }];
      const L = ui.layout(win, {
        cls: 'rv-store', items, head: `<label class="rv-search-field">${icon('search', 15)}<input placeholder="Search apps" aria-label="Search apps"></label>`,
        render: Object.assign({
          browse: (p) => drawBrowse(p), installed: (p) => drawGrid(p, 'Installed', APPS.filter((a) => a.inst), 'Updates and removal happen here.'),
          sources(p) { p.innerHTML = ui.head('Sources', 'Where software comes from. Every source is visible and can be switched off.') + `<div class="rv-card rv-rows">${ui.row('RIVEN repository', 'Signed with the RIVEN key · kernel, shell, centers, toolkits', ui.switch(true), 'hex')}${ui.row('Debian 13 "trixie"', 'main · contrib · non-free-firmware', ui.switch(true), 'archive')}${ui.row('Debian backports', 'Newer Hyprland, Gamescope, Mesa', ui.switch(true), 'archive')}${ui.row('Flathub', 'Optional (disclosed): sandboxed apps from flathub.org', ui.switch(true), 'apphub')}${ui.row('Show proprietary software', 'Steam, drivers and others are labelled "Proprietary".', ui.switch(true), 'info')}</div>`; },
        }, Object.fromEntries(CAT.slice(1).map(([id, n]) => ['c-' + id, (p) => drawGrid(p, n, APPS.filter((a) => a.cat === id), id === 'security' ? '<span class="rv-auth-note">' + icon('warn', 13) + ' Use security tools only on systems you own or are authorised to test.</span>' : '')]))),
      });
      const search = win.body.querySelector('.rv-side-head input');
      search.addEventListener('input', () => { const q = search.value.toLowerCase(); L.show('browse'); const p = L.panes.browse; if (!q) return drawBrowse(p); drawGrid(p, 'Results for "' + esc(search.value) + '"', APPS.filter((a) => (a.name + a.desc + a.cat).toLowerCase().includes(q)), ''); });
      function card(a) { const ins = st.installing[a.id]; return `<button class="rv-store-card" data-detail="${a.id}">${appTile(a)}<div><b>${esc(a.name)}</b><span>${esc(a.desc)}</span><small>${esc(a.src)} · ${R.bytes(a.size)}${a.lic === 'Proprietary' ? ' · <em>Proprietary</em>' : ''}</small></div><span class="rv-store-state">${a.inst ? icon('check', 14) + 'Installed' : ins != null ? ins + '%' : 'Get'}</span></button>`; }
      function drawGrid(p, title, list, sub) { p.innerHTML = ui.head(title, sub || '') + (list.length ? `<div class="rv-store-grid">${list.map(card).join('')}</div>` : ui.empty('search', 'Nothing found', 'Try another word.')); }
      function drawBrowse(p) {
        p.innerHTML = `<div class="rv-store-hero"><div><small>Featured bundle</small><h2>Security Lab toolkit</h2><p>Wireshark, Nmap, ZAP, Ghidra and a reporting template, installed together with an isolated lab network.</p><button class="rv-btn rv-btn-primary" data-bundle>Install bundle</button> ${ui.sim}</div>${RivenBrand.mark(R.config.mark, { size: 140, cls: 'rv-hero-mark' })}</div>
          ${[['gaming', 'Ready for games'], ['ai', 'Local AI'], ['media', 'Create']].map(([c, t]) => `<div class="rv-store-row"><h3>${t}</h3><div class="rv-store-grid rv-store-grid-row">${APPS.filter((a) => a.cat === c).slice(0, 4).map(card).join('')}</div></div>`).join('')}`;
        p.querySelector('[data-bundle]').onclick = () => { ['wireshark', 'nmap', 'owasp-zap', 'ghidra'].forEach((id) => install(APPS.find((a) => a.id === id))); };
      }
      function detail(a) {
        const p = L.panes[Object.keys(L.panes).find((k) => !L.panes[k].hidden)];
        const perms = a.cat === 'security' ? [['network', 'Raw network access (capabilities granted per tool)'], ['files', 'Your home folder']] : a.cat === 'gaming' ? [['network', 'Network'], ['controller', 'Controllers and input devices'], ['gpu', 'GPU acceleration']] : a.cat === 'ai' ? [['gpu', 'GPU acceleration'], ['files', 'Model folder only'], ['network', 'Network: off by default']] : [['files', 'Documents and Downloads'], ['network', 'Network']];
        p.innerHTML = `<button class="rv-btn rv-btn-ghost rv-btn-sm" data-back>${icon('left', 14)} Back</button>
          <div class="rv-store-detail"><div class="rv-sd-head">${appTile(a)}<div><h2>${esc(a.name)}</h2><p>${esc(a.desc)}</p><div class="rv-sd-meta">${ui.badge(a.src)} ${ui.badge(a.lic, a.lic === 'Proprietary' ? 'warn' : '')} ${ui.badge(R.bytes(a.size))}</div></div>
          <div class="rv-sd-act">${a.inst ? `<button class="rv-btn" data-open-app>${icon('play', 14)} Open</button><button class="rv-btn rv-btn-ghost" data-remove>Remove</button>` : `<button class="rv-btn rv-btn-primary" data-install>${st.installing[a.id] != null ? st.installing[a.id] + '%' : 'Install'}</button>`}${ui.sim}</div></div>
          <div class="rv-sd-shots">${[1, 2, 3].map((i) => `<div class="rv-sd-shot">${ui.art(a.name + i, '')}</div>`).join('')}</div>
          <div class="rv-sd-cols"><div class="rv-card"><h3>Permissions</h3>${perms.map(([ic, t]) => `<div class="rv-perm">${icon(ic === 'controller' ? 'controller' : ic, 15)}<span>${t}</span></div>`).join('')}<p class="rv-muted">Change later in Privacy Center → App permissions.</p></div>
          <div class="rv-card"><h3>About this package</h3><dl class="rv-dl"><dt>Source</dt><dd>${esc(a.src)}</dd><dt>Licence</dt><dd>${esc(a.lic)}</dd><dt>Verified</dt><dd>${a.src.includes('Flathub') ? 'Flathub verified publisher (demo)' : 'Signed repository'}</dd><dt>Telemetry</dt><dd>${a.name === 'Ollama' ? 'Cloud features disabled by RIVEN policy' : 'None known'}</dd></dl></div></div></div>`;
        p.querySelector('[data-back]').onclick = () => { const id = Object.keys(L.panes).find((k) => !L.panes[k].hidden); L.rerender(id); };
        const ib = p.querySelector('[data-install]'); if (ib) ib.onclick = () => install(a, () => detail(a));
        const rb = p.querySelector('[data-remove]'); if (rb) rb.onclick = () => { a.inst = false; R.sim(a.name + ' would be removed. Its settings stay in your home folder.'); detail(a); };
        const ob = p.querySelector('[data-open-app]'); if (ob) ob.onclick = () => R.sim(a.name + ' would start now.');
      }
      function install(a, cb) {
        if (!a || a.inst || st.installing[a.id] != null) return;
        st.installing[a.id] = 0;
        ui.run([['download', 1400 + a.size / 4e5], ['install', 900]], (i, l, pct) => { st.installing[a.id] = pct; win.body.querySelectorAll(`[data-detail="${a.id}"] .rv-store-state`).forEach((e) => { e.textContent = pct + '%'; }); const ib = win.body.querySelector('[data-install]'); if (ib && cb) ib.textContent = pct + '%'; },
          () => { delete st.installing[a.id]; a.inst = true; win.body.querySelectorAll(`[data-detail="${a.id}"] .rv-store-state`).forEach((e) => { e.innerHTML = icon('check', 14) + 'Installed'; }); R.notify({ app: 'AppHub', icon: 'apphub', title: a.name + ' installed', body: 'Demonstration only: nothing was downloaded.' }); cb && cb(); });
      }
      win.body.addEventListener('click', (e) => { const d = e.target.closest('[data-detail]'); if (d) detail(APPS.find((a) => a.id === d.dataset.detail)); });
      L.show(win.args && win.args.cat ? 'c-' + win.args.cat : 'browse');
    },
  });

  // =====================================================================================
  // GAMING CENTER
  // =====================================================================================
  const GAMES = [
    ['Hollow Tide', 'Steam', 'Proton 9.0', 'Excellent', 61, 'Action · 2025'], ['Kestrel Run', 'Steam', 'Native', 'Native', 23, 'Racing · 2024'], ['Saltmarsh Lanterns', 'Heroic · GOG', 'GE-Proton 9-20', 'Good', 12, 'RPG · 2023'],
    ['Pale Circuit', 'Steam', 'Proton Experimental', 'Excellent', 140, 'Shooter · 2026'], ['Northbound', 'Lutris', 'Wine 9.22', 'Playable', 4, 'Strategy · 2019'], ['Glass Orchard', 'Heroic · Epic', 'GE-Proton 9-20', 'Good', 33, 'Puzzle · 2025'],
    ['Iron Lantern Saga', 'Steam', 'Proton 9.0', 'Excellent', 88, 'RPG · 2022'], ['Static Bloom', 'itch.io', 'Native', 'Native', 2, 'Indie · 2026'],
  ].map(([t, store, runner, compat, hours, genre]) => ({ id: t.toLowerCase().replace(/\s+/g, '-'), t, store, runner, compat, hours, genre }));
  R.games = GAMES;
  R.app({
    id: 'gaming', name: 'Gaming Center', icon: 'gaming', group: 'riven', w: 1100, h: 700, desc: 'Library, Proton, performance and controllers', keywords: 'games steam proton lutris heroic mangohud gamescope fps controller',
    render(win) {
      let sel = GAMES[0], playing = null;
      win.body.innerHTML = `<div class="rv-app rv-gaming"><nav class="rv-gm-tabs">${[['library', 'Library'], ['stores', 'Stores'], ['perf', 'Performance'], ['compat', 'Compatibility'], ['pads', 'Controllers'], ['bench', 'Benchmark']].map(([id, n]) => `<button data-nav="${id}">${n}</button>`).join('')}<span class="rv-gm-stat"></span></nav><div class="rv-gm-body">
        <section data-pane="library"></section><section data-pane="stores" hidden></section><section data-pane="perf" hidden></section><section data-pane="compat" hidden></section><section data-pane="pads" hidden></section><section data-pane="bench" hidden></section></div></div>`;
      const pane = (id) => win.body.querySelector(`[data-pane="${id}"]`);
      const show = ui.nav(win.body, (id) => { if (id === 'bench') drawBench(); });
      const drawLib = () => {
        pane('library').innerHTML = `<div class="rv-gm-hero">${ui.art(sel.id, '')}<div class="rv-gm-hero-txt"><small>${esc(sel.store)} · ${esc(sel.genre)}</small><h2>${esc(sel.t)}</h2>
          <div class="rv-gm-meta">${ui.badge(sel.runner)} ${ui.badge('Compatibility: ' + sel.compat, sel.compat === 'Playable' ? 'warn' : 'ok')} ${ui.badge(sel.hours + ' h played')}</div>
          <div class="rv-gm-acts"><button class="rv-btn rv-btn-primary rv-btn-lg" data-play>${icon('play', 16)} Play</button><button class="rv-btn" data-gset>${icon('sliders', 15)} Game settings</button> ${ui.sim}</div></div></div>
          <div class="rv-gm-shelf">${GAMES.map((g) => `<button class="rv-gm-cover ${g === sel ? 'on' : ''}" data-game="${g.id}">${ui.art(g.id, g.t, { tall: true })}<span>${esc(g.store)}</span></button>`).join('')}<button class="rv-gm-cover rv-gm-add" data-add>${icon('plus', 22)}<span>Add a game</span></button></div>`;
      };
      pane('stores').innerHTML = ui.head('Stores and launchers', 'Gaming Center shows every library in one place. Each store keeps its own login.', ui.sim) + `<div class="rv-gm-stores">${[['Steam', 'Connected · 214 games', true], ['Heroic (Epic, GOG, Amazon)', 'Connected · 61 games', true], ['Lutris', 'Connected · 9 games', true], ['Bottles', 'Not set up', false], ['itch.io', 'Not set up', false]].map(([n, s, on]) => `<div class="rv-card rv-gm-store"><span class="rv-store-ico" style="--h:${n.length * 37}">${n.slice(0, 2)}</span><div><b>${n}</b><span class="rv-muted">${s}</span></div><button class="rv-btn rv-btn-sm" data-sim="${on ? 'Library sync would refresh the game list.' : 'Setup would install ' + n + ' and import its library.'}">${on ? 'Sync' : 'Set up'}</button></div>`).join('')}</div>`;
      pane('perf').innerHTML = ui.head('Performance', 'Profiles combine GameMode, CPU/GPU power and the overlay. Applied when a game starts.') + `
        <div class="rv-gm-profiles">${[['Balanced', 'Default. Quiet fans.', 'gauge'], ['Performance', 'Max clocks, GameMode on.', 'bolt'], ['Battery', 'Caps FPS at 60, low power.', 'battery'], ['Streaming', 'Reserves cores for OBS.', 'video']].map(([n, d, ic], i) => `<button class="rv-gm-prof ${i === 1 ? 'on' : ''}" data-prof="${n}">${icon(ic, 20)}<b>${n}</b><span>${d}</span></button>`).join('')}</div>
        <div class="rv-card rv-rows">${ui.row('Game mode', 'Feral GameMode: CPU governor, I/O priority, screensaver off.', ui.switch(R.tog('gamemode').on, 'data-gm'), 'bolt')}${ui.row('Performance overlay', 'MangoHud: FPS, frame time, CPU/GPU load and temperatures.', ui.switch(true, 'data-hud'), 'monitor')}${ui.row('Gamescope', 'Run games in their own compositor (FSR upscaling, frame limit).', ui.switch(false), 'display')}${ui.row('FPS limit', '<span class="rv-fps">144</span> FPS', '<input type="range" class="rv-range" min="30" max="240" step="6" value="144" data-fps aria-label="FPS limit">', 'refresh')}${ui.row('Shader pre-caching', 'Download pre-compiled shaders for Steam games.', ui.switch(true), 'download')}${ui.row('Pause notifications while playing', '', ui.switch(true), 'bell')}</div>`;
      pane('compat').innerHTML = ui.head('Compatibility layers', 'Proton and Wine versions available to every launcher.', ui.sim) + `<div class="rv-card"><table class="rv-table"><thead><tr><th>Version</th><th>Source</th><th>Used by</th><th></th></tr></thead><tbody>${[['Proton 9.0-4', 'Valve', '41 games', 'Default'], ['Proton Experimental', 'Valve', '6 games', ''], ['GE-Proton 9-20', 'GloriousEggroll (via ProtonUp-Qt)', '12 games', ''], ['GE-Proton 10-3', 'GloriousEggroll', '—', 'Install'], ['Wine 9.22 (staging)', 'WineHQ', 'Lutris', '']].map(([v, s, u, a]) => `<tr><td><b>${v}</b></td><td>${s}</td><td>${u}</td><td>${a === 'Default' ? ui.badge('Default', 'ok') : a ? `<button class="rv-btn rv-btn-xs" data-sim="${v} would download through ProtonUp-Qt.">Install</button>` : `<button class="rv-btn rv-btn-xs rv-btn-ghost" data-sim="${v} would become the default for new games.">Make default</button>`}</td></tr>`).join('')}</tbody></table></div>
        <div class="rv-card rv-rows">${ui.row('32-bit graphics libraries', 'Needed by Steam and most Proton games (multiarch i386).', ui.badge('Installed', 'ok'), 'layers')}${ui.row('Vulkan', 'NVIDIA 565 · Mesa 25 for AMD/Intel', ui.badge('Ready', 'ok'), 'gpu')}${ui.row('Anti-cheat', 'Games using EAC/BattlEye work only if the developer enabled Linux support.', ui.badge('Per game', 'info'), 'security')}</div>`;
      pane('pads').innerHTML = ui.head('Controllers', 'Detected through Steam Input and the kernel HID drivers.', ui.sim) + `<div class="rv-gm-pad"><svg viewBox="0 0 320 190" class="rv-padsvg"><path d="M90 40h140c40 0 70 30 78 80l6 36c4 26-26 40-44 22l-30-30H80l-30 30c-18 18-48 4-44-22l6-36c8-50 38-80 78-80z" class="rv-pad-body"/><circle cx="100" cy="95" r="22" class="rv-pad-stick" data-btn="L"/><circle cx="210" cy="130" r="20" class="rv-pad-stick" data-btn="R"/>${[[240, 75, 'Y'], [262, 97, 'B'], [218, 97, 'X'], [240, 119, 'A']].map(([x, y, b]) => `<circle cx="${x}" cy="${y}" r="11" class="rv-pad-btn" data-btn="${b}"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="rv-pad-lbl">${b}</text>`).join('')}<rect x="130" y="128" width="12" height="36" rx="3" class="rv-pad-btn" data-btn="D"/><rect x="118" y="140" width="36" height="12" rx="3" class="rv-pad-btn" data-btn="D"/></svg>
        <div><div class="rv-card rv-rows">${ui.row('Wireless controller', 'Bluetooth · battery 78%', ui.badge('Connected', 'ok'), 'controller')}${ui.row('Arcade stick', 'USB', ui.badge('Not connected'), 'controller')}</div><p class="rv-muted">Click the buttons on the picture to test them. Real input testing uses the evdev events of the connected device.</p><div class="rv-pad-log"></div></div></div>`;
      pane('bench').innerHTML = ui.head('Benchmark', 'Run a repeatable scene and compare profiles. Results here are generated demo numbers.', ui.sim) + `<div class="rv-card"><div class="rv-bench-top"><select class="rv-select" data-bgame>${GAMES.slice(0, 4).map((g) => `<option>${g.t}</option>`).join('')}</select><button class="rv-btn rv-btn-primary" data-bench>${icon('play', 14)} Run benchmark</button><span class="rv-bench-res rv-muted"></span></div><canvas class="rv-bench-cv"></canvas></div>`;
      let benchData = [];
      const drawBench = () => { const cv = pane('bench').querySelector('canvas'); if (cv) ui.spark(cv, benchData.length ? benchData : [0, 0], { max: 220, grid: true }); };
      win.body.addEventListener('click', (e) => {
        const g = e.target.closest('[data-game]'); if (g) { sel = GAMES.find((x) => x.id === g.dataset.game); drawLib(); return; }
        if (e.target.closest('[data-play]')) return play();
        if (e.target.closest('[data-gset]')) return R.sim(`Per-game settings: runner ${sel.runner}, launch options, MangoHud preset, Gamescope resolution.`);
        if (e.target.closest('[data-add]')) return R.sim('Adding a game would scan a folder or let you pick an installer.');
        const s = e.target.closest('[data-sim]'); if (s) return R.sim(s.dataset.sim);
        const pr = e.target.closest('[data-prof]'); if (pr) { win.body.querySelectorAll('[data-prof]').forEach((b) => b.classList.toggle('on', b === pr)); R.notify({ app: 'Gaming Center', icon: 'gaming', title: 'Profile: ' + pr.dataset.prof, body: 'Applied when the next game starts (simulated).' }); return; }
        const pb = e.target.closest('[data-btn]'); if (pb) { pb.classList.add('hit'); setTimeout(() => pb.classList.remove('hit'), 220); const log = win.body.querySelector('.rv-pad-log'); log.insertAdjacentHTML('afterbegin', `<div>${new Date().toLocaleTimeString()} · button <b>${pb.dataset.btn}</b> pressed</div>`); return; }
        if (e.target.closest('[data-bench]')) {
          benchData = []; const res = win.body.querySelector('.rv-bench-res'); res.textContent = 'Running…';
          let n = 0; const t = setInterval(() => { n++; benchData.push(130 + Math.sin(n / 6) * 18 + (Math.random() - 0.5) * 26 - (n % 37 === 0 ? 50 : 0)); drawBench(); if (n >= 90) { clearInterval(t); const avg = benchData.reduce((a, b) => a + b, 0) / benchData.length; const low = benchData.slice().sort((a, b) => a - b)[Math.floor(benchData.length * 0.01)]; res.innerHTML = `Average <b>${avg.toFixed(0)} FPS</b> · 1% low <b>${low.toFixed(0)} FPS</b> · demo numbers`; } }, 45);
        }
      });
      win.body.addEventListener('rv-change', (e) => { if (e.target.closest('[data-gm]')) R.toggle('gamemode', e.detail.on); });
      win.body.addEventListener('input', (e) => { if (e.target.matches('[data-fps]')) win.body.querySelector('.rv-fps').textContent = e.target.value; });
      function play() {
        if (playing) return;
        const ov = R.el(`<div class="rv-game-run" role="dialog" aria-label="Simulated game">${ui.art(sel.id, '')}<div class="rv-game-title"><h1>${esc(sel.t)}</h1><p>Simulated game window · press Esc or click Quit</p></div>
          <div class="rv-hud"><div><b>FPS</b><span data-h="fps">0</span></div><div><b>Frame</b><span data-h="ft">0 ms</span></div><div><b>CPU</b><span data-h="cpu">0%</span></div><div><b>GPU</b><span data-h="gpu">0%</span></div><div><b>VRAM</b><span data-h="vram">0</span></div><canvas data-h="graph"></canvas><small>${esc(sel.runner)} · Vulkan · MangoHud</small></div>
          <button class="rv-btn rv-game-quit">Quit game</button></div>`);
        win.body.querySelector('.rv-gaming').appendChild(ov); R.sys.gameRunning = true; playing = ov;
        const ft = [];
        const off = R.on('tick', (S) => { const fps = 120 + Math.random() * 30; ft.push(1000 / fps); if (ft.length > 60) ft.shift(); ov.querySelector('[data-h=fps]').textContent = fps.toFixed(0); ov.querySelector('[data-h=ft]').textContent = (1000 / fps).toFixed(1) + ' ms'; ov.querySelector('[data-h=cpu]').textContent = S.cpuTotal.toFixed(0) + '%'; ov.querySelector('[data-h=gpu]').textContent = S.gpu.toFixed(0) + '%'; ov.querySelector('[data-h=vram]').textContent = S.vram.toFixed(1) + ' GB'; ui.spark(ov.querySelector('[data-h=graph]'), ft, { max: 16, fill: false, color: '#7CFFB2' }); });
        const quit = () => { off(); ov.remove(); playing = null; R.sys.gameRunning = false; offEsc(); R.notify({ app: 'Gaming Center', icon: 'gaming', title: 'Session ended', body: sel.t + ' · 0.1 h (simulated)' }); };
        const offEsc = R.on('escape', quit);
        ov.querySelector('.rv-game-quit').onclick = quit;
      }
      const stat = () => { const e = win.body.querySelector('.rv-gm-stat'); if (e) e.innerHTML = `${icon('gpu', 13)} ${R.sys.gpu.toFixed(0)}% · ${R.sys.gpuTemp.toFixed(0)} °C ${R.tog('gamemode').on ? '· <b>Game mode</b>' : ''}`; };
      drawLib(); show('library'); stat();
      return R.on('tick', stat);
    },
  });

  // =====================================================================================
  // AI STUDIO
  // =====================================================================================
  const MODELS = [
    { id: 'llama3.1:8b', name: 'Llama 3.1 8B', size: 4.9, ctx: '128k', quant: 'Q4_K_M', use: 'General chat', inst: true },
    { id: 'qwen2.5-coder:7b', name: 'Qwen2.5 Coder 7B', size: 4.7, ctx: '32k', quant: 'Q4_K_M', use: 'Code', inst: true },
    { id: 'mistral-nemo:12b', name: 'Mistral NeMo 12B', size: 7.1, ctx: '128k', quant: 'Q4_K_M', use: 'Long documents', inst: true },
    { id: 'nomic-embed-text', name: 'Nomic Embed', size: 0.27, ctx: '8k', quant: 'F16', use: 'Search embeddings', inst: true },
    { id: 'gemma2:9b', name: 'Gemma 2 9B', size: 5.4, ctx: '8k', quant: 'Q4_K_M', use: 'General chat', inst: false },
    { id: 'phi4:14b', name: 'Phi-4 14B', size: 9.1, ctx: '16k', quant: 'Q4_K_M', use: 'Reasoning', inst: false },
    { id: 'deepseek-r1:8b', name: 'DeepSeek-R1 Distill 8B', size: 4.9, ctx: '128k', quant: 'Q4_K_M', use: 'Reasoning', inst: false },
    { id: 'llava:7b', name: 'LLaVA 7B', size: 4.7, ctx: '4k', quant: 'Q4_0', use: 'Images → text', inst: false },
  ];
  const DEMO_REPLIES = [
    [/firewall|port|nftables/i, 'RIVEN\'s firewall denies incoming connections and allows outgoing ones. To let a game host a lobby on your home network, open Privacy Center → Firewall and add a rule for that game only, on the "Home" profile. Nothing changes until you confirm.'],
    [/script|bash|backup/i, 'Here is a small backup script you could adapt:\n\n```bash\n#!/usr/bin/env bash\nset -euo pipefail\nsrc="$HOME/Documents"\ndst="/run/media/$USER/Backup/docs-$(date +%F)"\nrsync -a --info=progress2 "$src/" "$dst/"\n```\n\nI did not run it. Running commands always needs your confirmation.'],
    [/gpu|vram|model/i, 'Your GPU has 12 GB of VRAM. A 7–8B model at Q4 uses about 5 GB, so it fits with room for a game in the background. 12–14B models fit alone. For 30B+ you would offload layers to system memory and it gets slower.'],
    [/privacy|data|cloud/i, 'In RIVEN, AI Studio runs models locally through Ollama. It sees only what you paste or explicitly share (a file, a terminal selection). Cloud providers are off until you add one, and each request then shows exactly what is sent.'],
  ];
  R.app({
    id: 'ai', name: 'AI Studio', icon: 'ai', group: 'riven', w: 1080, h: 700, desc: 'Local models, chat, agents, images and voice', keywords: 'ollama llm chat models assistant llama gpu machine learning',
    render(win) {
      const L = ui.layout(win, {
        cls: 'rv-ai', items: ['Create', { id: 'chat', name: 'Chat', icon: 'chat' }, { id: 'agents', name: 'Agents', icon: 'command' }, { id: 'images', name: 'Images', icon: 'brush' }, { id: 'voice', name: 'Voice', icon: 'wave' }, 'Manage', { id: 'models', name: 'Models', icon: 'cube', badge: MODELS.filter((m) => m.inst).length }, { id: 'hardware', name: 'Hardware', icon: 'gpu' }, { id: 'perms', name: 'Permissions', icon: 'lock' }],
        foot: `<div class="rv-ai-status"><i></i><span>Ollama · local · port 11434</span></div>`,
        render: {
          chat(p) {
            p.innerHTML = `<div class="rv-chat"><div class="rv-chat-top"><select class="rv-select" data-model>${MODELS.filter((m) => m.inst && m.use !== 'Search embeddings').map((m) => `<option value="${m.id}">${m.name}</option>`).join('')}</select><span class="rv-badge rv-badge-ok">${icon('lock', 12)} Local · nothing leaves this PC</span><span class="rv-sim">Demo replies</span></div>
              <div class="rv-chat-log"><div class="rv-msg rv-msg-ai"><div class="rv-msg-av">${RivenBrand.mark(R.config.mark, { size: 18 })}</div><div class="rv-msg-b"><p>Hi Len. I'm a local assistant running on your GPU (in the real OS). In this prototype no model runs: my answers are pre-written demos.</p><div class="rv-chips">${['How much VRAM do models need?', 'Write a backup script', 'Open a port for a game', 'What data do you see?'].map((s) => `<button class="rv-chip" data-sugg>${s}</button>`).join('')}</div></div></div></div>
              <form class="rv-chat-in"><button type="button" class="rv-icon-btn" data-attach title="Share a file with the assistant">${icon('plus', 16)}</button><textarea rows="1" placeholder="Message the local model…" aria-label="Message"></textarea><button class="rv-btn rv-btn-primary" aria-label="Send">${icon('send', 15)}</button></form></div>`;
            const log = p.querySelector('.rv-chat-log'), ta = p.querySelector('textarea');
            const send = (txt) => {
              if (!txt.trim()) return; ta.value = '';
              log.insertAdjacentHTML('beforeend', `<div class="rv-msg rv-msg-me"><div class="rv-msg-b"><p>${esc(txt)}</p></div></div>`);
              const reply = (DEMO_REPLIES.find(([re]) => re.test(txt)) || [0, 'That would be answered by the selected model running locally. In the prototype I only have a few pre-written demo answers: try asking about VRAM, privacy, firewall ports or a backup script.'])[1];
              const m = R.el(`<div class="rv-msg rv-msg-ai"><div class="rv-msg-av">${RivenBrand.mark(R.config.mark, { size: 18 })}</div><div class="rv-msg-b"><p class="rv-typing"><i></i><i></i><i></i></p></div></div>`); log.appendChild(m); log.scrollTop = log.scrollHeight;
              let i = 0; const b = m.querySelector('.rv-msg-b'); setTimeout(() => { const t = setInterval(() => { i += 3; b.innerHTML = fmtMsg(reply.slice(0, i)) + `<small class="rv-muted">${p.querySelector('[data-model] option:checked').textContent} · demo · ${(28 + Math.random() * 20).toFixed(0)} tok/s</small>`; log.scrollTop = log.scrollHeight; if (i >= reply.length) clearInterval(t); }, 16); }, 500);
            };
            p.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); send(ta.value); });
            ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta.value); } });
            p.addEventListener('click', (e) => { const s = e.target.closest('[data-sugg]'); if (s) send(s.textContent); if (e.target.closest('[data-attach]')) R.sim('A file picker would open. Only the file you choose is shared with the model.'); });
          },
          agents(p) {
            p.innerHTML = ui.head('Agents', 'Small task helpers. Each lists what it may do; risky actions always ask first.') + `<div class="rv-agents">${[['System helper', 'Explains errors from the journal and suggests fixes.', ['Read system logs'], 'doctor'], ['Code reviewer', 'Reviews a Git diff in a project you pick.', ['Read one folder'], 'code'], ['Security report writer', 'Turns your lab notes into a findings report.', ['Read one folder', 'Write a new file'], 'report'], ['Shell assistant', 'Suggests terminal commands; you run them.', ['Read terminal selection'], 'terminal']].map(([n, d, perms, ic]) => `<div class="rv-card rv-agent">${ui.tile(ic)}<div><b>${n}</b><p class="rv-muted">${d}</p><div class="rv-chips">${perms.map((x) => `<span class="rv-chip rv-chip-static">${icon('lock', 11)} ${x}</span>`).join('')}</div></div><button class="rv-btn rv-btn-sm" data-sim="${n} would start with ${perms.join(' + ').toLowerCase()} permission.">Start</button></div>`).join('')}</div>`;
            p.addEventListener('click', (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); });
          },
          images(p) {
            p.innerHTML = ui.head('Images', 'Local image generation (ComfyUI or stable-diffusion.cpp in RIVEN). The prototype draws an abstract placeholder instead.', ui.sim) + `<form class="rv-img-form"><input class="rv-input" value="violet aurora over a dark glass city, minimal" aria-label="Prompt"><select class="rv-select"><option>1024 × 1024</option><option>1344 × 768</option></select><button class="rv-btn rv-btn-primary">${icon('ai', 14)} Generate</button></form><div class="rv-img-grid"></div>`;
            const grid = p.querySelector('.rv-img-grid');
            p.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const q = p.querySelector('input').value; for (let k = 0; k < 4; k++) { const cell = R.el(`<div class="rv-img-cell rv-img-loading"><span>${icon('ai', 18)} ${k + 1}/4</span></div>`); grid.prepend(cell); setTimeout(() => { cell.classList.remove('rv-img-loading'); cell.innerHTML = ui.art(q + k + Date.now(), '') + '<small>placeholder render</small>'; }, 700 + k * 450); } });
          },
          voice(p) {
            p.innerHTML = ui.head('Voice', 'Offline speech: whisper.cpp for dictation, Piper for read-aloud.') + `<div class="rv-voice"><button class="rv-voice-btn" data-ptt aria-label="Push to talk">${icon('mic', 34)}</button><p class="rv-muted">Push to talk. The prototype never uses your microphone.</p><div class="rv-wave">${Array.from({ length: 48 }, () => '<i></i>').join('')}</div></div>
              <div class="rv-card rv-rows">${ui.row('Dictation model', 'whisper small.en · 466 MB', ui.badge('Installed', 'ok'), 'wave')}${ui.row('Read-aloud voice', 'Piper · en_US-amy-medium', ui.badge('Installed', 'ok'), 'sound')}${ui.row('Wake word', 'Off. RIVEN never listens unless you press the button.', ui.switch(false, 'disabled'), 'mic')}</div>`;
            const w = p.querySelector('.rv-wave'); let t;
            p.querySelector('[data-ptt]').addEventListener('pointerdown', (e) => { e.currentTarget.classList.add('on'); t = setInterval(() => w.querySelectorAll('i').forEach((i) => { i.style.height = 4 + Math.random() * 40 + 'px'; }), 90); });
            const stop = () => { clearInterval(t); p.querySelector('[data-ptt]').classList.remove('on'); w.querySelectorAll('i').forEach((i) => { i.style.height = '4px'; }); };
            p.querySelector('[data-ptt]').addEventListener('pointerup', () => { stop(); R.sim('Dictation would transcribe what you said, locally.'); }); p.querySelector('[data-ptt]').addEventListener('pointerleave', stop);
          },
          models(p) { drawModels(p); },
          hardware(p) { p.innerHTML = ui.head('Hardware', R.sys.hw.gpu) + `<div class="rv-card rv-rows">${ui.row('Backend', 'Detected automatically', ui.seg([['cuda', 'CUDA'], ['vulkan', 'Vulkan'], ['rocm', 'ROCm'], ['cpu', 'CPU']], 'cuda'), 'chip')}${ui.row('VRAM in use', '<span data-vram></span>', `<div style="width:200px">${ui.meter(30)}</div>`, 'gpu')}${ui.row('Keep model loaded', 'Unload after 5 minutes idle to free VRAM for games.', ui.seg([['5', '5 min'], ['30', '30 min'], ['inf', 'Always']], '5'), 'clock')}${ui.row('Pause AI when a game starts', 'Frees the GPU automatically.', ui.switch(true), 'gaming')}</div>`; },
          perms(p) { p.innerHTML = ui.head('Permissions', 'AI sees nothing by default. This is the ORBIT privacy rule, kept for RIVEN.') + `<div class="rv-card rv-rows">${ui.row('Files', 'Only files you share in a chat', ui.seg([['ask', 'Ask'], ['never', 'Never']], 'ask'), 'files')}${ui.row('Terminal', 'Suggest commands; never run them without confirmation', ui.switch(true), 'terminal')}${ui.row('Screen', 'Screenshots only when you press "Share screen"', ui.switch(false), 'display')}${ui.row('Cloud providers', 'None configured. Adding one shows each request before sending.', `<button class="rv-btn rv-btn-sm" data-cloud>Add provider</button>`, 'globe2')}${ui.row('Ollama cloud features', 'Disabled in RIVEN (OLLAMA_NO_CLOUD=1)', ui.badge('Off', 'ok'), 'lock')}${ui.row('Action history', 'Every AI action is logged locally', `<button class="rv-btn rv-btn-sm" data-sim="The log shows what each agent read and wrote.">View log</button>`, 'list')}</div>`; p.addEventListener('click', (e) => { if (e.target.closest('[data-cloud]')) R.sim('You would choose a provider and paste an API key. Cloud stays off until then.'); const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); }); },
        },
        onShow: () => upd(),
      });
      function drawModels(p) {
        const used = MODELS.filter((m) => m.inst).reduce((s, m) => s + m.size, 0);
        p.innerHTML = ui.head('Models', `${MODELS.filter((m) => m.inst).length} installed · ${used.toFixed(1)} GB on disk`, ui.sim) + `<div class="rv-card"><table class="rv-table rv-model-table"><thead><tr><th>Model</th><th>Use</th><th>Size</th><th>Context</th><th>Quant</th><th></th></tr></thead><tbody>${MODELS.map((m) => `<tr><td><b>${m.name}</b><br><code>${m.id}</code></td><td>${m.use}</td><td>${m.size} GB</td><td>${m.ctx}</td><td>${m.quant}</td><td>${m.inst ? `<button class="rv-btn rv-btn-xs" data-run="${m.id}">${R.sys.aiLoaded === m.id ? 'Loaded' : 'Load'}</button> <button class="rv-btn rv-btn-xs rv-btn-ghost" data-rm="${m.id}">Remove</button>` : m.pull != null ? `<span class="rv-pull">${ui.meter(m.pull)}<small>${m.pull}%</small></span>` : `<button class="rv-btn rv-btn-xs rv-btn-primary" data-pull="${m.id}">${icon('download', 12)} Pull</button>`}</td></tr>`).join('')}</tbody></table></div>
          <p class="rv-muted">Model names are the public Ollama library tags. Each model has its own licence, shown before download in RIVEN.</p>`;
        p.onclick = (e) => {
          const pull = e.target.closest('[data-pull]'); if (pull) { const m = MODELS.find((x) => x.id === pull.dataset.pull); m.pull = 0; drawModels(p); ui.run([['dl', 2600]], (i, l, pct) => { m.pull = pct; const cell = p.querySelector('.rv-pull'); if (cell) { cell.querySelector('i').style.width = pct + '%'; cell.querySelector('small').textContent = pct + '%'; } }, () => { delete m.pull; m.inst = true; drawModels(p); R.notify({ app: 'AI Studio', icon: 'ai', title: m.name + ' ready', body: 'Demonstration: nothing was downloaded.' }); }); }
          const run = e.target.closest('[data-run]'); if (run) { R.sys.aiLoaded = run.dataset.run; drawModels(p); R.notify({ app: 'AI Studio', icon: 'ai', title: 'Model loaded', body: run.dataset.run + ' · 5.1 GB VRAM (simulated)' }); }
          const rm = e.target.closest('[data-rm]'); if (rm) { const m = MODELS.find((x) => x.id === rm.dataset.rm); m.inst = false; if (R.sys.aiLoaded === m.id) R.sys.aiLoaded = null; drawModels(p); }
        };
      }
      const upd = () => { const v = win.body.querySelector('[data-vram]'); if (v) { v.textContent = R.sys.vram.toFixed(1) + ' / 12 GB'; v.closest('.rv-row').querySelector('.rv-meter i').style.width = (R.sys.vram / 12 * 100) + '%'; } };
      L.show((win.args && win.args.page) || 'chat');
      return R.on('tick', upd);
    },
  });
  function fmtMsg(t) { return esc(t).replace(/```(\w*)\n([\s\S]*?)(```|$)/g, (m, l, c) => `<pre class="rv-code">${c}</pre>`).replace(/\n\n/g, '</p><p>').replace(/^/, '<p>') + '</p>'; }

  // =====================================================================================
  // PRIVACY CENTER
  // =====================================================================================
  const PERM_APPS = [['RIVEN Browser', 'browser', [1, 1, 0, 1, 1, 0]], ['Signal', 'chat', [1, 1, 0, 1, 1, 0]], ['Steam', 'gaming', [0, 1, 0, 1, 1, 0]], ['OBS Studio', 'video', [1, 1, 0, 1, 1, 1]], ['AI Studio', 'ai', [0, 1, 0, 0, 1, 0]], ['Krita', 'brush', [0, 0, 0, 1, 0, 0]], ['VSCodium', 'code', [0, 0, 0, 1, 1, 0]]];
  const PERMS = [['camera', 'Camera'], ['mic', 'Microphone'], ['location', 'Location'], ['files', 'Files'], ['network', 'Network'], ['display', 'Screen']];
  R.app({
    id: 'privacy', name: 'Privacy Center', icon: 'privacy', group: 'riven', w: 1040, h: 680, desc: 'Permissions, connections, firewall, DNS and onion routing', keywords: 'privacy permissions firewall dns tor telemetry tracking vpn',
    render(win) {
      const L = ui.layout(win, {
        cls: 'rv-privacy', items: [{ id: 'overview', name: 'Overview', icon: 'gauge' }, { id: 'perms', name: 'App permissions', icon: 'lock' }, { id: 'conns', name: 'Network activity', icon: 'network' }, { id: 'firewall', name: 'Firewall', icon: 'security' }, { id: 'dns', name: 'DNS', icon: 'globe2' }, { id: 'onion', name: 'Onion routing', icon: 'layers' }, { id: 'data', name: 'Data & telemetry', icon: 'eye' }, { id: 'report', name: 'Privacy report', icon: 'report' }],
        render: {
          overview(p) {
            const checks = [['Telemetry', 'Off in every RIVEN component', true], ['Firewall', R.tog('firewall').on ? 'Blocking incoming connections' : 'Off', R.tog('firewall').on], ['Encrypted DNS', 'DNS over TLS · Quad9', true], ['Wi-Fi address', 'Random per network', true], ['Disk encryption', 'LUKS · unlocked at boot', true], ['Onion routing', R.tog('tor').on ? 'On for selected apps' : 'Off (optional)', null], ['Camera indicator', 'Shows whenever an app uses it', true], ['Location', 'No app has access', true]];
            const score = 90 + (R.tog('firewall').on ? 4 : -20) + (R.tog('tor').on ? 3 : 0);
            p.innerHTML = `<div class="rv-priv-hero"><div class="rv-priv-ring">${ui.ring(Math.min(100, score), Math.min(100, score), 120)}<span>Privacy score</span></div><div><h2>Your privacy is well protected</h2><p class="rv-muted">RIVEN sends no telemetry. Everything below is checked locally on this PC.</p><div class="rv-priv-live"><div><b data-live="conn">0</b><span>active connections</span></div><div><b data-live="blk">0</b><span>trackers blocked today</span></div><div><b>0 B</b><span>sent to RIVEN</span></div></div></div></div>
              <div class="rv-check-grid">${checks.map(([n, d, ok]) => `<div class="rv-check ${ok === true ? 'ok' : ok === false ? 'bad' : 'opt'}">${icon(ok === true ? 'check' : ok === false ? 'warn' : 'info', 16)}<div><b>${n}</b><span>${d}</span></div></div>`).join('')}</div>
              <div class="rv-card rv-recent-access"><h3>Recent access</h3>${[['mic', 'Signal used the microphone', '12 min ago'], ['display', 'OBS Studio recorded the screen', '1 h ago'], ['files', 'AI Studio read notes.md (you shared it)', 'Yesterday']].map(([ic, t, w]) => `<div class="rv-perm">${icon(ic, 15)}<span>${t}</span><em>${w}</em></div>`).join('')}</div>`;
          },
          perms(p) {
            p.innerHTML = ui.head('App permissions', 'Like Flatseal, for every app: Flatpak, native and Steam games. Changes apply next time the app starts.', ui.sim) + `<div class="rv-card rv-tablewrap"><table class="rv-table rv-perm-table"><thead><tr><th>App</th>${PERMS.map(([k, n]) => `<th title="${n}">${icon(k === 'display' ? 'display' : k, 15)}<span>${n}</span></th>`).join('')}</tr></thead><tbody>${PERM_APPS.map(([n, ic, v], ai) => `<tr><td>${icon(ic, 15)} ${n}</td>${v.map((on, pi) => `<td>${ui.switch(on, `data-perm="${ai}:${pi}" aria-label="${n} ${PERMS[pi][1]}"`)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
            p.addEventListener('rv-change', (e) => { const s = e.target.closest('[data-perm]'); if (!s) return; const [ai, pi] = s.dataset.perm.split(':').map(Number); PERM_APPS[ai][2][pi] = e.detail.on ? 1 : 0; R.notify({ app: 'Privacy Center', icon: 'privacy', title: `${PERM_APPS[ai][0]}: ${PERMS[pi][1]} ${e.detail.on ? 'allowed' : 'blocked'}`, body: 'Applies the next time the app starts (simulated).' }); });
          },
          conns(p) { p.innerHTML = ui.head('Network activity', 'Which app talks to which server right now. Generated demo traffic.', ui.sim) + `<div class="rv-card rv-tablewrap"><table class="rv-table"><thead><tr><th>App</th><th>Destination</th><th>Country</th><th>Protocol</th><th>Rate</th><th></th></tr></thead><tbody data-conns></tbody></table></div>`; p.addEventListener('click', (e) => { const b = e.target.closest('[data-block]'); if (b) { b.textContent = 'Blocked'; b.disabled = true; R.notify({ app: 'Privacy Center', icon: 'privacy', title: 'Connection blocked', body: b.dataset.block + ' (simulated rule)' }); } }); },
          firewall(p) {
            const rules = [['Allow', 'Outgoing', 'All apps', 'Any'], ['Deny', 'Incoming', 'Everything else', 'Any'], ['Allow', 'Incoming', 'KDE Connect', '1714-1764/tcp+udp · Home only'], ['Allow', 'Incoming', 'Steam Remote Play', '27031-27036/udp · Home only'], ['Allow', 'Incoming', 'LocalSend', '53317/tcp · Home only']];
            p.innerHTML = ui.head('Firewall', 'nftables, managed per network profile.') + `<div class="rv-card rv-rows">${ui.row('Firewall', R.tog('firewall').on ? 'On · incoming connections denied' : 'Off', ui.switch(R.tog('firewall').on, 'data-fw'), 'security')}${ui.row('This network', 'Nighthawk-5G', ui.seg([['home', 'Home'], ['public', 'Public'], ['strict', 'Strict']], 'home'), 'wifi')}</div>
              <div class="rv-card"><div class="rv-card-head"><h3>Rules</h3><button class="rv-btn rv-btn-sm" data-addrule>${icon('plus', 13)} Add rule</button></div><table class="rv-table"><thead><tr><th>Action</th><th>Direction</th><th>App</th><th>Ports / scope</th></tr></thead><tbody data-rules>${rules.map((r) => `<tr><td>${ui.badge(r[0], r[0] === 'Allow' ? 'ok' : 'warn')}</td><td>${r[1]}</td><td>${r[2]}</td><td><code>${r[3]}</code></td></tr>`).join('')}</tbody></table></div>`;
            p.addEventListener('rv-change', (e) => { if (e.target.closest('[data-fw]')) { R.toggle('firewall', e.detail.on); L.rerender('firewall'); } });
            p.querySelector('[data-addrule]').onclick = () => { p.querySelector('[data-rules]').insertAdjacentHTML('beforeend', `<tr class="rv-new"><td>${ui.badge('Allow', 'ok')}</td><td>Incoming</td><td>Game server (demo)</td><td><code>7777/udp · Home only</code></td></tr>`); R.sim('A new rule would be added to the nftables "home" table.'); };
          },
          dns(p) {
            const prov = [['system', 'Your network\'s DNS', 'Unencrypted · from the router'], ['quad9', 'Quad9', 'Blocks known malware domains · Switzerland'], ['mullvad', 'Mullvad DNS', 'No logging · ad and tracker blocking optional'], ['cloudflare', 'Cloudflare 1.1.1.1', 'Fast · USA'], ['nextdns', 'NextDNS', 'Custom block lists · account optional'], ['custom', 'Custom', 'Enter your own server']];
            p.innerHTML = ui.head('DNS', 'systemd-resolved. Encrypted DNS hides the sites you visit from your network.', ui.sim) + `<div class="rv-card"><div class="rv-radio-list">${prov.map(([id, n, d]) => `<label class="rv-radio"><input type="radio" name="dns" value="${id}" ${id === 'quad9' ? 'checked' : ''}><span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div></div>
              <div class="rv-card rv-rows">${ui.row('Protocol', '', ui.seg([['dot', 'DNS over TLS'], ['doh', 'DNS over HTTPS'], ['plain', 'Plain']], 'dot'), 'lock')}${ui.row('DNSSEC', 'Check that answers are signed', ui.switch(true), 'check')}${ui.row('Block trackers at DNS level', 'Applies to every app, not just the browser', ui.switch(false), 'shieldoff')}</div>`;
            p.addEventListener('change', (e) => { if (e.target.name === 'dns') R.sim('DNS would switch to ' + e.target.closest('label').querySelector('b').textContent + '.'); });
          },
          onion(p) {
            p.innerHTML = ui.head('Onion routing', 'Send selected apps through the Tor network. Slower, but hides your IP address from the sites you use.', ui.sim) + `<div class="rv-card rv-rows">${ui.row('Onion routing for selected apps', R.tog('tor').on ? 'On' : 'Off', ui.switch(R.tog('tor').on, 'data-tor'), 'layers')}${ui.row('Use bridges', 'For networks that block Tor (obfs4, Snowflake)', ui.switch(false), 'network')}</div>
              <div class="rv-card"><h3>Apps routed through Tor</h3><div class="rv-chips">${['RIVEN Browser · Onion window', 'Signal', 'Element', 'Update Center (optional)'].map((a, i) => `<button class="rv-chip ${i < 2 ? 'on' : ''}" data-chip>${a}</button>`).join('')}</div></div>
              <div class="rv-card rv-note">${icon('info', 16)}<div><b>Official Tor Browser</b><p>For real anonymity RIVEN recommends the unmodified Tor Browser, installed with torbrowser-launcher and kept up to date by the Tor Project. RIVEN's own browser offers an "Onion window" but does not use the Tor name or logo, as the Tor Project's brand policy requires for modified browsers.</p><button class="rv-btn rv-btn-sm" data-tb>Install Tor Browser</button></div></div>`;
            p.addEventListener('rv-change', (e) => { if (e.target.closest('[data-tor]')) R.toggle('tor', e.detail.on); });
            p.addEventListener('click', (e) => { const c = e.target.closest('[data-chip]'); if (c) c.classList.toggle('on'); if (e.target.closest('[data-tb]')) R.wm.open('apphub', { args: { cat: 'system' } }); });
          },
          data(p) {
            const conns = [['Clock (time sync)', 'Debian NTP pool', 'Automatic', 'IP address'], ['Package lists and downloads', 'deb.debian.org', 'When you update', 'IP, package names'], ['RIVEN packages', 'RIVEN repository', 'When you update', 'IP, package names'], ['Firmware', 'cdn.fwupd.org', 'Only when you ask', 'IP'], ['Flathub', 'flathub.org', 'When you install or update Flatpak apps', 'IP, app IDs']];
            p.innerHTML = ui.head('Data & telemetry', 'Every connection RIVEN itself makes. Carried over from ORBIT\'s Privacy Charter.') + `<div class="rv-card rv-rows">${ui.row('Usage statistics', 'Never collected', ui.switch(false, 'disabled'), 'monitor')}${ui.row('Crash reports', 'Kept locally. You decide per report whether to send one.', ui.switch(false), 'bug')}${ui.row('Recent files history', 'Used by the launcher search', ui.switch(true), 'clock')}${ui.row('Clear thumbnails and recent files', '', '<button class="rv-btn rv-btn-sm" data-clear>Clear now</button>', 'trash')}</div>
              <div class="rv-card"><h3>Connections RIVEN makes</h3><table class="rv-table"><thead><tr><th>Purpose</th><th>Destination</th><th>When</th><th>Data sent</th></tr></thead><tbody>${conns.map((c) => `<tr>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
            p.querySelector('[data-clear]').onclick = () => R.sim('Thumbnails and recent-file history would be deleted.');
          },
          report(p) {
            p.innerHTML = ui.head('Privacy report', 'A local summary you can save or share. Nothing is uploaded.', `<button class="rv-btn rv-btn-primary" data-gen>${icon('report', 14)} Generate report</button>`) + `<div class="rv-report" hidden></div>`;
            p.querySelector('[data-gen]').onclick = () => { const r = p.querySelector('.rv-report'); r.hidden = false; r.innerHTML = `<div class="rv-card rv-doc"><h3>RIVEN privacy report · ${new Date().toLocaleDateString()}</h3><p class="rv-muted">Demo content.</p><ul><li>No telemetry was sent in the last 30 days.</li><li>3 apps used the microphone; 1 app recorded the screen.</li><li>1,284 trackers blocked by RIVEN Browser.</li><li>Firewall denied 212 incoming connection attempts.</li><li>DNS queries were encrypted (DNS over TLS).</li></ul><button class="rv-btn rv-btn-sm" data-save>Save to Documents</button></div>`; r.querySelector('[data-save]').onclick = () => { R.fs.write(R.fs.home + '/Documents/privacy-report.md', '# RIVEN privacy report\n\n- No telemetry sent.\n- 1,284 trackers blocked.\n- Firewall denied 212 incoming attempts.\n'); R.notify({ app: 'Privacy Center', icon: 'report', title: 'Report saved', body: '~/Documents/privacy-report.md (in the prototype\'s files)' }); }; };
          },
        },
      });
      const hosts = [['RIVEN Browser', 'docs.example.org', 'DE', 'HTTPS'], ['Signal', 'chat.signal.org', 'US', 'TLS'], ['Steam', 'cdn.steamcontent.example', 'NL', 'HTTPS'], ['Update Center', 'deb.debian.org', 'NL', 'HTTPS'], ['RIVEN Browser', 'fonts.example.net', 'US', 'HTTPS'], ['Syncthing', '192.168.1.20', 'LAN', 'TLS'], ['ntp', '2.debian.pool.ntp.org', 'DE', 'NTP']];
      const tick = () => {
        const t = L.panes.conns.querySelector('[data-conns]'); if (t && !L.panes.conns.hidden && !t.matches(':hover')) t.innerHTML = hosts.map(([a, d, c, pr]) => `<tr><td>${esc(a)}</td><td><code>${d}</code></td><td>${c}</td><td>${pr}</td><td class="rv-num">${R.bytes(Math.random() * 90000)}/s</td><td><button class="rv-btn rv-btn-xs rv-btn-ghost" data-block="${esc(a)} → ${d}">Block</button></td></tr>`).join('');
        const o = L.panes.overview; if (!o.hidden) { const c = o.querySelector('[data-live=conn]'); if (c) { c.textContent = 9 + Math.floor(Math.random() * 6); o.querySelector('[data-live=blk]').textContent = 340 + R.sys.tickN % 97; } }
      };
      L.show((win.args && win.args.page) || 'overview');
      const offs = [R.on('tick', tick), R.on('toggle', (id) => { if (id === 'firewall' || id === 'tor') L.rerender('overview'); })];
      return () => offs.forEach((f) => f());
    },
  });

  // =====================================================================================
  // SECURITY CENTER
  // =====================================================================================
  const KITS = [
    ['net', 'Network analysis', 'radar', ['Nmap', 'Zenmap', 'Netdiscover', 'masscan']], ['pcap', 'Packet inspection', 'wave', ['Wireshark', 'tcpdump', 'Zeek', 'Termshark']],
    ['vuln', 'Vulnerability assessment', 'scan', ['Greenbone (OpenVAS)', 'Nuclei', 'Lynis', 'Trivy']], ['web', 'Web application testing', 'browser', ['OWASP ZAP', 'sqlmap', 'ffuf', 'Nikto']],
    ['wifi', 'Wireless auditing', 'wifi_sec', ['Aircrack-ng', 'Kismet', 'hcxtools', 'Bettercap']], ['forensics', 'Digital forensics', 'disk', ['Autopsy', 'The Sleuth Kit', 'Volatility 3', 'binwalk']],
    ['re', 'Reverse engineering', 'cube', ['Ghidra', 'Rizin + Cutter', 'GDB + GEF', 'YARA']], ['pass', 'Password auditing', 'key', ['Hashcat', 'John the Ripper', 'Hydra', 'CeWL']],
    ['exploit', 'Exploitation frameworks', 'bolt', ['Metasploit Framework', 'searchsploit', 'Impacket', 'NetExec']], ['report', 'Reporting', 'report', ['Dradis CE', 'Faraday', 'Markdown templates', 'Evidence capture']],
  ];
  R.app({
    id: 'security', name: 'Security Center', icon: 'security', group: 'riven', w: 1080, h: 700, desc: 'Protection, hardening and the security toolkit', keywords: 'pentest kali tools nmap wireshark malware scanner clamav apparmor hardening lab',
    render(win) {
      const installed = new Set(['net', 'pcap']);
      const L = ui.layout(win, {
        cls: 'rv-security', items: ['Protect', { id: 'overview', name: 'Overview', icon: 'gauge' }, { id: 'scanner', name: 'Malware scan', icon: 'scan' }, { id: 'harden', name: 'Hardening', icon: 'lock' }, { id: 'profiles', name: 'Profiles', icon: 'sliders' }, 'Test', { id: 'toolkit', name: 'Toolkit', icon: 'grid' }, { id: 'lab', name: 'Lab & scope', icon: 'vm' }, { id: 'audit', name: 'Audit log', icon: 'list' }],
        render: {
          overview(p) {
            p.innerHTML = `<div class="rv-sec-hero"><div class="rv-sec-badge">${icon('security', 40)}</div><div><h2>Protected</h2><p class="rv-muted">Daily profile · last check ${R.time()}</p></div><button class="rv-btn rv-btn-primary" data-nav="scanner">Run a quick scan</button></div>
              <div class="rv-check-grid">${[['Firewall', 'Deny inbound', true], ['Disk encryption', 'LUKS', true], ['Secure Boot', 'Not signed yet (planned)', false], ['AppArmor', '64 profiles enforced', true], ['Kernel hardening', 'ptrace, kptr, kexec restricted', true], ['Updates', '1 security update waiting', null], ['USB devices', 'USBGuard: ask for new devices', true], ['Scanner', 'ClamAV signatures today', true]].map(([n, d, ok]) => `<div class="rv-check ${ok === true ? 'ok' : ok === false ? 'bad' : 'opt'}">${icon(ok === true ? 'check' : ok === false ? 'warn' : 'info', 16)}<div><b>${n}</b><span>${d}</span></div></div>`).join('')}</div>
              <div class="rv-card rv-note">${icon('info', 16)}<div><b>Honest status</b><p>Secure Boot is listed as not ready because the RIVEN kernel (inherited from ORBIT) is not signed by a key that shim trusts yet. RIVEN shows this instead of hiding it.</p></div></div>`;
          },
          scanner(p) {
            p.innerHTML = ui.head('Malware scan', 'ClamAV engine, local signatures. Files and hashes never leave the PC.', ui.sim) + `<div class="rv-card"><div class="rv-scan-top">${ui.seg([['quick', 'Quick'], ['home', 'Home folder'], ['full', 'Full system']], 'home', 'data-scope')}<button class="rv-btn rv-btn-primary" data-scan>${icon('scan', 14)} Start scan</button></div><div class="rv-scan-run" hidden><div class="rv-scan-file rv-mono"></div>${ui.meter(0)}<div class="rv-scan-stats rv-muted"></div></div></div><div class="rv-scan-result"></div>`;
            p.querySelector('[data-scan]').onclick = (e) => {
              e.target.disabled = true; const run = p.querySelector('.rv-scan-run'); run.hidden = false; const files = []; R.fs.walk((it) => { if (it.node.type === 'file') files.push(it.path); }, R.fs.home);
              ui.run([['scan', 3200]], (i, l, pct) => { const f = files[Math.min(files.length - 1, Math.floor(pct / 100 * files.length))]; run.querySelector('.rv-scan-file').textContent = f.replace(R.fs.home, '~'); run.querySelector('.rv-meter i').style.width = pct + '%'; run.querySelector('.rv-scan-stats').textContent = `${Math.floor(pct / 100 * files.length)} of ${files.length} files in the prototype's file system · ${pct}%`; },
                () => { e.target.disabled = false; p.querySelector('.rv-scan-result').innerHTML = `<div class="rv-big-ok">${icon('check', 36)}<h3>No threats found</h3><p class="rv-muted">${files.length} files scanned (the prototype's own demo files). Signature database: today (demo).</p></div>`; R.notify({ app: 'Security Center', icon: 'security', title: 'Scan finished', body: 'No threats found in ' + files.length + ' files (simulated).' }); });
            };
          },
          harden(p) { p.innerHTML = ui.head('Hardening', 'Settings inherited from ORBIT\'s security defaults, plus RIVEN additions.', ui.sim) + `<div class="rv-card rv-rows">${[['Restrict kernel pointers and dmesg', 'kernel.kptr_restrict=2, dmesg_restrict=1', true], ['Limit ptrace to parents', 'kernel.yama.ptrace_scope=1', true], ['Disable kexec', 'kernel.kexec_load_disabled=1', true], ['Block terminal injection (TIOCSTI)', 'dev.tty.legacy_tiocsti=0', true], ['USBGuard', 'Ask before new USB devices work', true], ['AppArmor enforce mode', '64 profiles', true], ['Lockdown mode', 'Kernel integrity lockdown (breaks some drivers)', false], ['Mount /tmp with noexec', '', false]].map(([n, d, on]) => ui.row(n, `<code>${d}</code>`, ui.switch(on), 'lock')).join('')}</div>`; },
          profiles(p) { p.innerHTML = ui.head('Security profiles', 'One switch changes many settings together.') + `<div class="rv-gm-profiles">${[['Daily', 'Balanced protection for everyday use. Default.', 'home'], ['Hardened', 'Lockdown, stricter USB and firewall, no Bluetooth discovery.', 'lock'], ['Lab', 'Raw network tools allowed inside the isolated lab only.', 'vm'], ['Travel', 'Public-network firewall, onion routing for messengers.', 'send']].map(([n, d, ic], i) => `<button class="rv-gm-prof ${i === 0 ? 'on' : ''}" data-prof="${n}">${icon(ic, 20)}<b>${n}</b><span>${d}</span></button>`).join('')}</div>`; p.addEventListener('click', (e) => { const b = e.target.closest('[data-prof]'); if (b) { p.querySelectorAll('[data-prof]').forEach((x) => x.classList.toggle('on', x === b)); R.notify({ app: 'Security Center', icon: 'security', title: 'Profile: ' + b.dataset.prof, body: 'Settings would change together (simulated).' }); } }); },
          toolkit(p) { drawKits(p); },
          lab(p) { p.innerHTML = ui.head('Lab & scope', 'Practice and test inside an isolated network. RIVEN keeps a scope list so tools warn before touching anything else.', ui.sim) + `<div class="rv-sd-cols"><div class="rv-card"><h3>Isolated lab</h3>${ui.row('Lab network', 'rv-lab0 · 10.13.37.0/24 · no route to the internet', ui.badge('Running', 'ok'), 'network')}${ui.row('lab-web', 'Debian VM · 10.13.37.10', ui.badge('Running', 'ok'), 'vm')}${ui.row('lab-db', 'Debian VM · 10.13.37.20', ui.badge('Running', 'ok'), 'vm')}<button class="rv-btn rv-btn-sm" data-vm>Open VM Center</button></div><div class="rv-card"><h3>Scope</h3><p class="rv-muted">Targets you are authorised to test.</p><div class="rv-scope"><code>10.13.37.0/24</code> <span class="rv-muted">RIVEN lab</span></div><div class="rv-scope"><code>pentest-scope.txt</code> <span class="rv-muted">~/Documents</span></div><button class="rv-btn rv-btn-sm" data-scope>${icon('plus', 13)} Add target with authorisation note</button></div></div>`; p.addEventListener('click', (e) => { if (e.target.closest('[data-vm]')) R.wm.open('vms'); if (e.target.closest('[data-scope]')) R.sim('You would add a target range and attach the authorisation document.'); }); },
          audit(p) { p.innerHTML = ui.head('Audit log', 'Security-relevant events (demo entries).') + `<div class="rv-card rv-tablewrap"><table class="rv-table"><tbody>${[['09:12', 'polkit', 'Update Center ran apt as root (you approved)'], ['09:10', 'usbguard', 'Allowed: USB keyboard (known device)'], ['Yesterday', 'firewall', '212 incoming connections denied'], ['Yesterday', 'apparmor', 'Denied: riven-browser reading ~/.ssh'], ['Dec 3', 'security', 'Toolkit "Network analysis" installed']].map((r) => `<tr><td class="rv-muted">${r[0]}</td><td>${ui.badge(r[1])}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div>`; },
        },
      });
      function drawKits(p) {
        p.innerHTML = ui.head('Security toolkit', 'Install tools in groups, like Kali metapackages, but only when you want them. RIVEN does not ship attack tools by default.') + `<div class="rv-auth-banner">${icon('warn', 16)}<span>Use these tools only on systems you own or have written permission to test. Security Center reminds you of your scope.</span></div>
          <div class="rv-kit-grid">${KITS.map(([id, n, ic, tools]) => `<div class="rv-card rv-kit ${installed.has(id) ? 'inst' : ''}"><div class="rv-kit-head">${ui.tile(ic)}<b>${n}</b>${installed.has(id) ? ui.badge('Installed', 'ok') : ''}</div><div class="rv-kit-tools">${tools.map((t) => `<span>${t}</span>`).join('')}</div>${installed.has(id) ? `<button class="rv-btn rv-btn-sm" data-launch="${n}">Open tools</button>` : `<button class="rv-btn rv-btn-sm rv-btn-primary" data-kit="${id}">Install group</button>`}</div>`).join('')}</div>`;
        p.onclick = (e) => {
          const k = e.target.closest('[data-kit]'); if (k) { k.disabled = true; ui.run([['i', 1600]], (i, l, pct) => { k.textContent = pct + '%'; }, () => { installed.add(k.dataset.kit); drawKits(p); R.notify({ app: 'Security Center', icon: 'security', title: 'Toolkit installed', body: KITS.find((x) => x[0] === k.dataset.kit)[1] + ' (simulated)' }); }); }
          const l = e.target.closest('[data-launch]'); if (l) { if (l.dataset.launch.startsWith('Network')) R.wm.open('netscope'); else R.wm.open('terminal', { forceNew: true, args: { run: 'help' } }); }
        };
      }
      L.show((win.args && win.args.page) || 'overview');
      win.onArgs = (a) => a.page && L.show(a.page);
      win.body.addEventListener('click', (e) => { const n = e.target.closest('.rv-main [data-nav]'); if (n) L.show(n.dataset.nav); });
    },
  });

  // =====================================================================================
  // COMMAND CENTER (hub)
  // =====================================================================================
  R.app({
    id: 'command', name: 'Command Center', icon: 'command', group: 'riven', w: 1060, h: 680, desc: 'Your whole system on one screen', keywords: 'dashboard hub overview status home',
    render(win) {
      const centers = ['apphub', 'gaming', 'ai', 'privacy', 'security', 'netscope', 'updates', 'backup', 'vms', 'drivers', 'doctor', 'migration', 'transfer', 'monitor'];
      win.body.innerHTML = `<div class="rv-app rv-command"><div class="rv-cmd-head">${RivenBrand.mark(R.config.mark, { size: 40 })}<div><h2>Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${esc(R.state.user.full)}</h2><p class="rv-muted">RIVEN ${R.VERSION} · ${R.sys.hw.cpu.split(' (')[0]} · uptime <span data-up></span></p></div></div>
        <div class="rv-cmd-grid">
          <div class="rv-card rv-cmd-stat"><span>CPU</span><b data-k="cpu"></b><canvas data-c="cpu"></canvas></div><div class="rv-card rv-cmd-stat"><span>Memory</span><b data-k="mem"></b><canvas data-c="mem"></canvas></div><div class="rv-card rv-cmd-stat"><span>GPU</span><b data-k="gpu"></b><canvas data-c="gpu"></canvas></div><div class="rv-card rv-cmd-stat"><span>Network</span><b data-k="net"></b><canvas data-c="down"></canvas></div>
          <div class="rv-card rv-cmd-status"><h3>Status</h3>${[['security', 'Protected', 'ok', 'security'], ['privacy', 'No telemetry · DNS encrypted', 'ok', 'privacy'], ['updates', '5 updates available', 'warn', 'update'], ['backup', 'Last snapshot 1 h ago', 'ok', 'backup']].map(([a, t, k, ic]) => `<button class="rv-cmd-line" data-open="${a}">${icon(ic, 16)}<span>${t}</span><i class="rv-dot rv-dot-${k}"></i></button>`).join('')}</div>
          <div class="rv-card rv-cmd-centers"><h3>Centers</h3><div class="rv-cmd-apps">${centers.map((id) => { const a = R.apps[id]; return a ? `<button data-open="${id}">${ui.tile(a.icon)}<span>${a.name.replace('RIVEN ', '')}</span></button>` : ''; }).join('')}</div></div>
          <div class="rv-card rv-cmd-quick"><h3>Quick toggles</h3><div class="rv-cmd-toggles">${R.toggles.slice(0, 8).map((t) => `<button class="rv-qt ${t.on ? 'on' : ''}" data-qt="${t.id}">${icon(t.icon, 16)}<span>${t.name}</span></button>`).join('')}</div></div>
          <div class="rv-card rv-cmd-storage"><h3>Storage</h3>${ui.meter(44)}<p class="rv-muted">812 GB of 1.8 TB used · Btrfs, compressed</p><div class="rv-cmd-legend"><span><i style="background:var(--accent)"></i>Games 410 GB</span><span><i style="background:var(--accent-hi)"></i>AI models 22 GB</span><span><i style="background:var(--text-3)"></i>Other</span></div></div>
        </div></div>`;
      win.body.addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) R.wm.open(o.dataset.open); const q = e.target.closest('[data-qt]'); if (q) R.toggle(q.dataset.qt); });
      const draw = () => { const S = R.sys; const set = (k, v) => { const e = win.body.querySelector(`[data-k=${k}]`); if (e) e.textContent = v; }; set('cpu', S.cpuTotal.toFixed(0) + '%'); set('mem', S.mem.toFixed(1) + ' GB'); set('gpu', S.gpu.toFixed(0) + '%'); set('net', R.bytes(S.netDown * 1024) + '/s'); win.body.querySelector('[data-up]').textContent = `${Math.floor(S.uptime / 3600)} h ${Math.floor(S.uptime / 60) % 60} min`; ['cpu', 'mem', 'gpu', 'down'].forEach((k) => ui.spark(win.body.querySelector(`[data-c=${k}]`), S.hist[k].slice(-40), { max: k === 'down' ? undefined : 100 })); };
      const qt = () => win.body.querySelectorAll('[data-qt]').forEach((b) => b.classList.toggle('on', R.tog(b.dataset.qt).on));
      draw(); const offs = [R.on('tick', draw), R.on('toggles', qt)]; return () => offs.forEach((f) => f());
    },
  });

  // =====================================================================================
  // NETSCOPE
  // =====================================================================================
  R.app({
    id: 'netscope', name: 'NetScope', icon: 'radar', group: 'riven', w: 1080, h: 680, desc: 'Network map, traffic and packet view', keywords: 'network traffic packets capture lan devices bandwidth wireshark',
    render(win) {
      const devs = [['Router', '192.168.1.1', 'router', 50, 18], ['This PC (riven)', '192.168.1.42', 'cpu', 50, 50], ['NAS', '192.168.1.20', 'disk', 20, 70], ['Phone', '192.168.1.31', 'chat', 80, 72], ['TV', '192.168.1.55', 'display', 82, 34], ['Printer', '192.168.1.60', 'printer', 18, 36]];
      const L = ui.layout(win, {
        cls: 'rv-netscope', items: [{ id: 'map', name: 'Network map', icon: 'network' }, { id: 'traffic', name: 'Traffic', icon: 'monitor' }, { id: 'packets', name: 'Packets', icon: 'list' }, { id: 'ifaces', name: 'Interfaces', icon: 'wifi' }],
        foot: `<span class="rv-muted">${icon('info', 13)} Demo network · simulated</span>`,
        render: {
          map(p) { p.innerHTML = ui.head('Network map', 'Nighthawk-5G · 6 devices (demo data). In RIVEN this uses passive ARP/mDNS discovery; active scans need your OK.', ui.sim) + `<div class="rv-card rv-netmap"><svg viewBox="0 0 100 90" preserveAspectRatio="none">${devs.slice(1).map((d) => `<line x1="50" y1="18" x2="${d[3]}" y2="${d[4]}" class="rv-nm-link"/>`).join('')}<circle cx="50" cy="18" r="0" class="rv-nm-pulse"><animate attributeName="r" from="2" to="30" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" from=".5" to="0" dur="3s" repeatCount="indefinite"/></circle></svg>${devs.map((d) => `<button class="rv-nm-node ${d[2] === 'cpu' ? 'me' : ''}" style="left:${d[3]}%;top:${d[4] / 0.9}%" data-dev="${d[0]}">${icon(d[2] === 'router' ? 'network' : d[2], 18)}<b>${d[0]}</b><small>${d[1]}</small></button>`).join('')}</div>`; p.addEventListener('click', (e) => { const d = e.target.closest('[data-dev]'); if (d) R.sim(d.dataset.dev + ': open ports and traffic would be shown here.'); }); },
          traffic(p) { p.innerHTML = ui.head('Traffic', 'Live, per app (simulated).') + `<div class="rv-card"><canvas class="rv-ns-cv"></canvas><div class="rv-ns-legend"><span>↓ <b data-d></b></span><span>↑ <b data-u></b></span></div></div><div class="rv-card"><table class="rv-table"><thead><tr><th>App</th><th>Down</th><th>Up</th><th>Total today</th></tr></thead><tbody>${[['RIVEN Browser', '1.2 MB/s', '40 KB/s', '1.8 GB'], ['Steam', '0', '0', '24.1 GB'], ['Signal', '2 KB/s', '1 KB/s', '38 MB'], ['Update Center', '0', '0', '412 MB'], ['Syncthing', '120 KB/s', '80 KB/s', '2.2 GB']].map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; },
          packets(p) { p.innerHTML = ui.head('Packets', 'Simulated capture of demo traffic. Real captures use Wireshark/tshark with your approval.', ui.sim) + `<div class="rv-ns-filter"><label class="rv-search-field rv-sm">${icon('filter', 14)}<input value="tcp.port == 443" class="rv-mono" aria-label="Display filter"></label><button class="rv-btn rv-btn-sm" data-cap>${icon('pause', 13)} Pause</button></div><div class="rv-card rv-tablewrap rv-ns-pk"><table class="rv-table rv-mono"><thead><tr><th>#</th><th>Time</th><th>Source</th><th>Destination</th><th>Proto</th><th>Len</th><th>Info</th></tr></thead><tbody data-pk></tbody></table></div><pre class="rv-card rv-hex rv-mono" data-hex>Select a packet to see its bytes.</pre>`; p.querySelector('[data-cap]').onclick = (e) => { capOn = !capOn; e.currentTarget.innerHTML = capOn ? icon('pause', 13) + ' Pause' : icon('play', 13) + ' Resume'; }; p.addEventListener('click', (e) => { const r = e.target.closest('[data-pkt]'); if (r) { p.querySelectorAll('[data-pkt]').forEach((x) => x.classList.toggle('sel', x === r)); p.querySelector('[data-hex]').textContent = Array.from({ length: 6 }, (_, i) => `${(i * 16).toString(16).padStart(4, '0')}  ${Array.from({ length: 16 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join(' ')}`).join('\n'); } }); },
          ifaces(p) { p.innerHTML = ui.head('Interfaces', '') + `<div class="rv-card rv-rows">${ui.row('wlp4s0 · Wi-Fi', '192.168.1.42/24 · MAC randomised per network', ui.badge('Up', 'ok'), 'wifi')}${ui.row('enp6s0 · Ethernet', 'No cable', ui.badge('Down'), 'network')}${ui.row('rv-lab0 · Lab bridge', '10.13.37.1/24 · isolated', ui.badge('Up', 'ok'), 'vm')}${ui.row('wg0 · WireGuard', R.tog('vpn').on ? 'Connected' : 'Off', ui.badge(R.tog('vpn').on ? 'Up' : 'Down', R.tog('vpn').on ? 'ok' : ''), 'lock')}</div>`; },
        },
      });
      let capOn = true, pn = 0;
      const tick = () => {
        const tp = L.panes.traffic; if (!tp.hidden && tp.innerHTML) { ui.spark(tp.querySelector('canvas'), R.sys.hist.down, { grid: true }); tp.querySelector('[data-d]').textContent = R.bytes(R.sys.netDown * 1024) + '/s'; tp.querySelector('[data-u]').textContent = R.bytes(R.sys.netUp * 1024) + '/s'; }
        const pk = L.panes.packets.querySelector('[data-pk]');
        if (pk && capOn) { for (let i = 0; i < 3; i++) { pn++; const out = Math.random() > 0.5; const proto = R.pick(['TLSv1.3', 'TCP', 'TLSv1.3', 'QUIC', 'DNS']); pk.insertAdjacentHTML('afterbegin', `<tr data-pkt class="rv-pk-${proto.toLowerCase().replace(/[^a-z]/g, '')}"><td>${pn}</td><td>${(R.sys.tickN + i / 3).toFixed(3)}</td><td>${out ? '192.168.1.42' : '203.0.113.' + (10 + pn % 40)}</td><td>${out ? '203.0.113.' + (10 + pn % 40) : '192.168.1.42'}</td><td>${proto}</td><td>${60 + Math.floor(Math.random() * 1400)}</td><td>${proto === 'DNS' ? 'Standard query (DoT inside tunnel)' : proto === 'TCP' ? '443 → 51522 [ACK]' : 'Application Data'}</td></tr>`); } while (pk.children.length > 80) pk.lastChild.remove(); }
      };
      L.show('map');
      return R.on('tick', tick);
    },
  });

  // =====================================================================================
  // MIGRATION CENTER (wizard)
  // =====================================================================================
  R.app({
    id: 'migration', name: 'Migration Center', icon: 'migrate', group: 'riven', w: 940, h: 640, desc: 'Bring files and settings from Windows, macOS or Linux', keywords: 'import windows macos transfer switch move profiles',
    render(win) {
      const st = { step: 0, src: 'windows', items: new Set(['docs', 'pics', 'browser', 'wallpaper', 'wifi', 'apps']) };
      const steps = ['Source', 'Detect', 'Choose', 'Apps', 'Transfer'];
      const draw = () => {
        const b = win.body.querySelector('.rv-mig-body'); win.body.querySelectorAll('.rv-mig-steps li').forEach((li, i) => { li.className = i < st.step ? 'done' : i === st.step ? 'on' : ''; });
        const nav = (next, label) => `<div class="rv-mig-nav">${st.step ? '<button class="rv-btn rv-btn-ghost" data-prev>Back</button>' : '<span></span>'}${next ? `<button class="rv-btn rv-btn-primary" data-next>${label || 'Continue'}</button>` : ''}</div>`;
        if (st.step === 0) b.innerHTML = `<h2>Where are you coming from?</h2><p class="rv-muted">RIVEN reads the old system without changing it. Windows partitions are mounted read-only.</p><div class="rv-mig-src">${[['windows', 'Windows', 'A Windows partition on this PC, a backup drive, or a network copy'], ['macos', 'macOS', 'A Time Machine backup or a Mac on your network'], ['linux', 'Another Linux', 'Home folder from Ubuntu, Fedora, Arch and others']].map(([id, n, d]) => `<button class="rv-mig-card ${st.src === id ? 'on' : ''}" data-src="${id}">${icon(id === 'linux' ? 'terminal' : 'display', 26)}<b>${n}</b><span>${d}</span></button>`).join('')}</div>` + nav(true);
        if (st.step === 1) { b.innerHTML = `<h2>Looking for ${st.src === 'windows' ? 'Windows' : st.src === 'macos' ? 'macOS' : 'Linux'} data…</h2><div class="rv-mig-detect"></div>` + nav(false); const d = b.querySelector('.rv-mig-detect'); const found = st.src === 'windows' ? ['Found Windows 11 on nvme0n1p3 (read-only)', 'BitLocker: not enabled · Fast Startup: off (safe to read)', 'User folder: C:\\Users\\Len · 214 GB', 'Browsers: Edge, Chrome', 'Wi-Fi profiles: 6'] : ['Found backup on USB drive', 'User folder · 180 GB', 'Browsers: Safari, Firefox', 'Keychain: not readable (by design)']; let i = 0; const t = setInterval(() => { d.insertAdjacentHTML('beforeend', `<div class="rv-mig-found">${icon('check', 14)} ${found[i]}</div>`); if (++i >= found.length) { clearInterval(t); b.insertAdjacentHTML('beforeend', `<p class="rv-muted">${R.ui.sim} Detection is simulated.</p>`); b.querySelector('.rv-mig-nav').innerHTML = '<button class="rv-btn rv-btn-ghost" data-prev>Back</button><button class="rv-btn rv-btn-primary" data-next>Continue</button>'; } }, 420); }
        if (st.step === 2) b.innerHTML = `<h2>What should come along?</h2><div class="rv-mig-items">${[['docs', 'Documents, Desktop, Downloads', '38 GB', 'files'], ['pics', 'Pictures, Music, Videos', '161 GB', 'image'], ['browser', 'Browser bookmarks, history, passwords*', 'Chrome → RIVEN Browser', 'browser'], ['wallpaper', 'Wallpaper and accent colour', '', 'palette'], ['wifi', 'Wi-Fi networks', '6 networks', 'wifi'], ['games', 'Game libraries (Steam folder)', 'reuse, no re-download', 'gaming'], ['apps', 'Find Linux versions of my apps', '24 apps', 'apphub'], ['fonts', 'Fonts', '112 files', 'filetext']].map(([id, n, d, ic]) => `<label class="rv-mig-item"><input type="checkbox" ${st.items.has(id) ? 'checked' : ''} data-item="${id}">${icon(ic, 18)}<span><b>${n}</b><small>${d}</small></span></label>`).join('')}</div><p class="rv-muted">* Passwords are imported only into the encrypted keyring, after you confirm.</p><div class="rv-mig-total">Estimated: <b>199 GB</b> · free space after: 812 GB</div>` + nav(true);
        if (st.step === 3) b.innerHTML = `<h2>Your apps on RIVEN</h2><p class="rv-muted">Matched by name. Nothing is installed until you confirm.</p><div class="rv-card rv-tablewrap"><table class="rv-table"><thead><tr><th>On ${st.src === 'macos' ? 'macOS' : 'Windows'}</th><th>On RIVEN</th><th>How</th></tr></thead><tbody>${[['Steam', 'Steam', 'Same app', 'ok'], ['Discord', 'Discord (Flathub)', 'Same app', 'ok'], ['Microsoft Office', 'LibreOffice / OnlyOffice', 'Alternative', 'info'], ['Photoshop', 'Krita or GIMP', 'Alternative', 'info'], ['Visual Studio Code', 'VSCodium', 'Same app, no telemetry', 'ok'], ['Notepad++', 'Kate', 'Alternative', 'info'], ['WinRAR', 'Ark', 'Built in', 'ok'], ['Some old tool.exe', 'Bottles (Wine)', 'Windows compatibility', 'warn']].map(([a, b2, how, k]) => `<tr><td>${a}</td><td><b>${b2}</b></td><td>${ui.badge(how, k)}</td></tr>`).join('')}</tbody></table></div>` + nav(true, 'Start transfer');
        if (st.step === 4) { b.innerHTML = `<h2>Transferring</h2><div class="rv-mig-run"><div class="rv-mig-cur"></div>${ui.meter(0)}<div class="rv-muted rv-mig-pct"></div></div>` + nav(false); ui.run([['Copying Documents', 1200], ['Copying Pictures and Videos', 1800], ['Importing Chrome bookmarks', 600], ['Wi-Fi networks', 400], ['Applying wallpaper', 300], ['Preparing app installs', 700]], (i, l, pct) => { b.querySelector('.rv-mig-cur').innerHTML = l + ' ' + R.ui.sim; b.querySelector('.rv-meter i').style.width = pct + '%'; b.querySelector('.rv-mig-pct').textContent = pct + '%'; }, () => { b.innerHTML = `<div class="rv-big-ok">${icon('check', 42)}<h2>Welcome home</h2><p class="rv-muted">Your files and settings would now be on RIVEN. Your old system was not changed.</p><button class="rv-btn rv-btn-primary" data-files>Open Files</button></div>`; R.notify({ app: 'Migration Center', icon: 'migrate', title: 'Migration finished', body: '199 GB (simulated). The source system was not modified.' }); }); }
      };
      win.body.innerHTML = `<div class="rv-app rv-migration"><ol class="rv-mig-steps">${steps.map((s, i) => `<li><i>${i + 1}</i>${s}</li>`).join('')}</ol><div class="rv-mig-body"></div></div>`;
      win.body.addEventListener('click', (e) => { const s = e.target.closest('[data-src]'); if (s) { st.src = s.dataset.src; draw(); } if (e.target.closest('[data-next]')) { st.step++; draw(); } if (e.target.closest('[data-prev]')) { st.step--; draw(); } if (e.target.closest('[data-files]')) R.wm.open('files'); });
      win.body.addEventListener('change', (e) => { const c = e.target.closest('[data-item]'); if (c) c.checked ? st.items.add(c.dataset.item) : st.items.delete(c.dataset.item); });
      draw();
    },
  });

  // =====================================================================================
  // VM CENTER
  // =====================================================================================
  R.app({
    id: 'vms', name: 'VM Center', icon: 'vm', group: 'riven', w: 1000, h: 640, desc: 'QEMU/KVM, VirtualBox and VMware machines', keywords: 'virtual machine qemu kvm virtualbox vmware windows vm',
    render(win) {
      const vms = [{ n: 'Windows 11 (dev)', os: 'Windows 11 · 8 GB · 4 cores', be: 'QEMU/KVM', on: false, ic: 'display' }, { n: 'lab-web', os: 'Debian 13 · 2 GB · lab network', be: 'QEMU/KVM', on: true, ic: 'terminal' }, { n: 'lab-db', os: 'Debian 13 · 2 GB · lab network', be: 'QEMU/KVM', on: true, ic: 'terminal' }, { n: 'Legacy XP', os: 'Windows XP · 1 GB', be: 'VirtualBox', on: false, ic: 'display' }];
      let sel = 0;
      win.body.innerHTML = `<div class="rv-app rv-vms"><nav class="rv-side"><div class="rv-side-head"><button class="rv-btn rv-btn-primary rv-btn-block" data-new>${icon('plus', 14)} New machine</button></div><div class="rv-vm-list"></div><div class="rv-side-label">Backends</div><div class="rv-vm-be">${[['QEMU/KVM', 'Ready · CPU virtualisation on', 'ok'], ['VirtualBox', 'Installed · 7.1', 'ok'], ['VMware Workstation', 'Not installed (proprietary)', '']].map(([n, s, k]) => `<div>${icon('chip', 14)}<span><b>${n}</b><small>${s}</small></span><i class="rv-dot ${k ? 'rv-dot-ok' : ''}"></i></div>`).join('')}</div></nav><main class="rv-main rv-vm-main"></main></div>`;
      const draw = () => {
        win.body.querySelector('.rv-vm-list').innerHTML = vms.map((v, i) => `<button class="rv-side-item ${i === sel ? 'on' : ''}" data-vm="${i}">${icon(v.ic, 16)}<span>${esc(v.n)}</span><i class="rv-dot ${v.on ? 'rv-dot-ok' : ''}"></i></button>`).join('');
        const v = vms[sel];
        win.body.querySelector('.rv-vm-main').innerHTML = ui.head(esc(v.n), `${v.os} · ${v.be}`, `<button class="rv-btn ${v.on ? '' : 'rv-btn-primary'}" data-power>${icon(v.on ? 'stop' : 'play', 14)} ${v.on ? 'Shut down' : 'Start'}</button>${ui.sim}`) + `
          <div class="rv-vm-screen ${v.on ? 'on' : ''}"><canvas></canvas><span>${v.on ? '' : 'Powered off'}</span></div>
          <div class="rv-sd-cols"><div class="rv-card rv-rows">${ui.row('Processor', '4 cores (host passthrough)', '', 'cpu')}${ui.row('Memory', '8 GB', '', 'memory')}${ui.row('Disk', '80 GB qcow2 · snapshots on', '', 'disk')}${ui.row('Network', v.n.startsWith('lab') ? 'rv-lab0 (isolated)' : 'NAT', '', 'network')}</div>
          <div class="rv-card rv-rows">${ui.row('Shared folder', '~/Public ↔ guest', ui.switch(!v.n.startsWith('lab')), 'folder')}${ui.row('USB passthrough', 'Pick a device when it starts', ui.switch(false), 'usb')}${ui.row('3D acceleration', 'virtio-gpu / VirGL', ui.switch(true), 'gpu')}${ui.row('Snapshots', '3 saved', '<button class="rv-btn rv-btn-xs" data-snap>Take snapshot</button>', 'backup')}</div></div>`;
        const cv = win.body.querySelector('.rv-vm-screen canvas'); if (v.on) bootText(cv, v);
      };
      let bt;
      const bootText = (cv, v) => { clearInterval(bt); const lines = v.n.startsWith('lab') ? ['Debian GNU/Linux 13 lab-web ttyS0', '', 'lab-web login: _'] : ['Starting…']; const c = cv.getContext('2d'); cv.width = cv.clientWidth; cv.height = cv.clientHeight; let i = 0; const all = ['[    0.000000] Linux version 6.12.48 (debian)', '[    0.412331] virtio_net virtio0: renamed to enp1s0', '[    1.020114] systemd[1]: Reached target Basic System.', '[  OK  ] Started ssh.service', '[  OK  ] Reached target Multi-User System.', '', ...lines]; bt = setInterval(() => { c.fillStyle = '#05050a'; c.fillRect(0, 0, cv.width, cv.height); c.font = '12px "JetBrains Mono", monospace'; c.fillStyle = '#c8c4d6'; all.slice(0, ++i).forEach((l, k) => c.fillText(l, 14, 22 + k * 17)); if (i >= all.length) clearInterval(bt); }, 160); };
      win.body.addEventListener('click', (e) => {
        const v = e.target.closest('[data-vm]'); if (v) { sel = +v.dataset.vm; draw(); }
        if (e.target.closest('[data-power]')) { vms[sel].on = !vms[sel].on; draw(); R.notify({ app: 'VM Center', icon: 'vm', title: vms[sel].n + (vms[sel].on ? ' started' : ' stopped'), body: 'Simulated virtual machine.' }); }
        if (e.target.closest('[data-new]')) R.sim('The wizard would ask for an ISO, CPU, memory and disk, then create a QEMU/KVM machine (libvirt).');
        if (e.target.closest('[data-snap]')) R.sim('A disk snapshot would be saved.');
      });
      draw();
      return () => clearInterval(bt);
    },
  });

  // =====================================================================================
  // DRIVER MANAGER
  // =====================================================================================
  R.app({
    id: 'drivers', name: 'Driver Manager', icon: 'chip', group: 'riven', w: 880, h: 600, desc: 'Graphics, Wi-Fi and firmware drivers', keywords: 'nvidia amd gpu driver firmware wifi printer',
    render(win) {
      const devs = [
        ['gpu', 'NVIDIA GeForce RTX 4070', [['nvidia-565', 'NVIDIA 565 (proprietary)', 'Recommended for gaming and CUDA'], ['nvidia-open', 'NVIDIA 565 open kernel modules', 'Open kernel part, same user-space'], ['nouveau', 'Nouveau / NVK (open source)', 'No CUDA; Vulkan via NVK is improving']], 'nvidia-565'],
        ['cpu', 'AMD Ryzen 7 7800X3D', [['amd64-microcode', 'AMD microcode', 'Security and stability fixes'], ['none', 'Do not update microcode', 'Not recommended']], 'amd64-microcode'],
        ['wifi', 'Intel Wi-Fi 6E AX210', [['iwlwifi', 'iwlwifi + firmware-iwlwifi', 'In use']], 'iwlwifi'],
        ['printer', 'Network printer (IPP Everywhere)', [['ipp', 'Driverless (IPP Everywhere)', 'No driver needed']], 'ipp'],
      ];
      win.body.innerHTML = `<div class="rv-app rv-drivers"><div class="rv-main">${ui.head('Driver Manager', 'RIVEN picks a working driver at install. Change it here; a snapshot is taken first.', ui.sim)}${devs.map(([ic, n, opts, cur], di) => `<div class="rv-card rv-drv"><div class="rv-drv-head">${ui.tile(ic)}<b>${n}</b></div><div class="rv-radio-list">${opts.map(([id, name, d]) => `<label class="rv-radio"><input type="radio" name="d${di}" value="${id}" ${id === cur ? 'checked' : ''}><span><b>${name}</b><small>${d}</small></span>${id === cur ? ui.badge('In use', 'ok') : ''}</label>`).join('')}</div></div>`).join('')}<div class="rv-drv-apply"><button class="rv-btn rv-btn-primary" data-apply disabled>Apply changes</button></div></div></div>`;
      win.body.addEventListener('change', () => { win.body.querySelector('[data-apply]').disabled = false; });
      win.body.querySelector('[data-apply]').onclick = (e) => { e.target.disabled = true; R.notify({ app: 'Driver Manager', icon: 'chip', title: 'Driver change ready', body: 'Snapshot taken, driver installed, restart needed (simulated).' }); };
    },
  });

  // =====================================================================================
  // SYSTEM DOCTOR
  // =====================================================================================
  R.app({
    id: 'doctor', name: 'System Doctor', icon: 'doctor', group: 'riven', w: 900, h: 620, desc: 'Find and fix common problems', keywords: 'health diagnose fix repair troubleshoot errors logs',
    render(win) {
      const checks = [['Disk health (SMART)', 'NVMe: healthy · 3% wear', 'ok'], ['Free space', '1.0 TB free', 'ok'], ['Failed services', 'None', 'ok'], ['Broken packages', 'None (dpkg --audit)', 'ok'], ['Boot time', '9.8 s · bluetooth.service is slowest (1.4 s)', 'info'], ['Journal errors (24 h)', '2 repeated warnings from the Wi-Fi firmware', 'warn'], ['Btrfs scrub', 'Last monthly scrub: no errors', 'ok'], ['Graphics', 'Vulkan + OpenGL working · 32-bit libraries present', 'ok'], ['Audio', 'PipeWire running · 3 devices', 'ok'], ['Time sync', 'Synchronised', 'ok']];
      win.body.innerHTML = `<div class="rv-app rv-doctor"><div class="rv-main">${ui.head('System Doctor', 'Read-only checks. Fixes always ask first.', `<button class="rv-btn rv-btn-primary" data-run>${icon('doctor', 14)} Run checkup</button>`)}<div class="rv-doc-list">${checks.map(([n], i) => `<div class="rv-doc-item" data-i="${i}"><i class="rv-doc-state"></i><div><b>${n}</b><span class="rv-muted">Not checked</span></div></div>`).join('')}</div><div class="rv-doc-sum"></div></div></div>`;
      win.body.querySelector('[data-run]').onclick = (e) => {
        e.target.disabled = true; let i = 0; const items = win.body.querySelectorAll('.rv-doc-item'); items.forEach((it) => { it.className = 'rv-doc-item'; it.querySelector('span').textContent = 'Waiting…'; });
        const t = setInterval(() => { const it = items[i], c = checks[i]; it.classList.add('rv-doc-' + c[2]); it.querySelector('span').textContent = c[1]; if (c[2] === 'warn') it.insertAdjacentHTML('beforeend', `<button class="rv-btn rv-btn-xs" data-fix>Fix</button>`); if (++i >= checks.length) { clearInterval(t); e.target.disabled = false; win.body.querySelector('.rv-doc-sum').innerHTML = `<div class="rv-card rv-note">${icon('check', 16)}<div><b>9 of 10 checks passed</b><p>One warning can be fixed. Checks are simulated in the prototype.</p></div></div>`; } }, 260);
      };
      win.body.addEventListener('click', (e) => { const f = e.target.closest('[data-fix]'); if (f) { f.closest('.rv-doc-item').className = 'rv-doc-item rv-doc-ok'; f.closest('.rv-doc-item').querySelector('span').textContent = 'Fixed: updated firmware-iwlwifi (simulated)'; f.remove(); } });
    },
  });

  // =====================================================================================
  // BACKUP CENTER
  // =====================================================================================
  R.app({
    id: 'backup', name: 'Backup Center', icon: 'backup', group: 'riven', w: 960, h: 640, desc: 'Snapshots and encrypted backups', keywords: 'backup restore snapshot btrfs snapper restic borg timeshift',
    render(win) {
      const L = ui.layout(win, {
        cls: 'rv-backup', items: [{ id: 'snap', name: 'System snapshots', icon: 'clock' }, { id: 'ext', name: 'File backups', icon: 'archive' }, { id: 'restore', name: 'Restore files', icon: 'refresh' }],
        render: {
          snap(p) { p.innerHTML = ui.head('System snapshots', 'Btrfs + snapper, kept from ORBIT: automatic before and after every update, bootable from the menu.', `<button class="rv-btn rv-btn-primary" data-take>${icon('plus', 14)} Take snapshot</button>`) + `<div class="rv-card rv-snapbar">${Array.from({ length: 30 }, (_, i) => `<i style="height:${20 + Math.random() * 60}%" class="${i % 7 === 3 ? 'upd' : ''}" title="Day ${30 - i}"></i>`).join('')}</div><div class="rv-timeline" data-tl>${[['#43', 'Dec 4, 21:30', 'Before driver change', 'manual'], ['#42', 'Dec 1, 09:14', 'After update', 'post'], ['#41', 'Dec 1, 09:12', 'Before update', 'pre'], ['#40', 'Nov 30, 00:00', 'Daily', 'manual']].map(([n, d, t, k]) => `<div class="rv-tl-item rv-tl-${k}"><i></i><div><b>${t}</b><span>${n} · ${d}</span></div><button class="rv-btn rv-btn-sm" data-sim="Snapshot ${n} would be restored at the next boot; the current system is kept for undo.">Restore</button></div>`).join('')}</div>`; p.querySelector('[data-take]').onclick = () => { p.querySelector('[data-tl]').insertAdjacentHTML('afterbegin', `<div class="rv-tl-item rv-tl-manual rv-new"><i></i><div><b>Manual snapshot</b><span>#44 · just now</span></div><button class="rv-btn rv-btn-sm" data-sim="Snapshot #44 would be restored at the next boot.">Restore</button></div>`); R.notify({ app: 'Backup Center', icon: 'backup', title: 'Snapshot #44 taken', body: 'System state saved (simulated).' }); }; p.addEventListener('click', (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); }); },
          ext(p) { p.innerHTML = ui.head('File backups', 'Encrypted, deduplicated backups of your home folder (restic). Snapshots are not backups: they live on the same disk.', ui.sim) + `<div class="rv-bk-dests">${[['usb', 'USB drive "Vault"', 'Last backup yesterday · 212 GB', true], ['network', 'NAS (SFTP)', 'Every night at 02:00', true], ['globe2', 'Cloud (S3-compatible)', 'Not set up · encrypted before upload', false]].map(([ic, n, d, on]) => `<div class="rv-card rv-bk-dest">${ui.tile(ic)}<div><b>${n}</b><span class="rv-muted">${d}</span></div>${ui.switch(on)}</div>`).join('')}</div><div class="rv-card rv-rows">${ui.row('Schedule', '', ui.seg([['hourly', 'Hourly'], ['daily', 'Daily'], ['weekly', 'Weekly']], 'daily'), 'clock')}${ui.row('Encryption', 'AES-256, key in your keyring', ui.badge('On', 'ok'), 'lock')}${ui.row('Exclude', 'Caches, Steam games, AI models, Trash', '<button class="rv-btn rv-btn-xs">Edit</button>', 'filter')}${ui.row('Keep', '7 daily · 4 weekly · 12 monthly', '', 'archive')}</div><button class="rv-btn rv-btn-primary" data-bk>${icon('upload', 14)} Back up now</button><div class="rv-bk-run"></div>`; p.querySelector('[data-bk]').onclick = (e) => { e.target.disabled = true; const r = p.querySelector('.rv-bk-run'); r.innerHTML = ui.meter(0) + '<span class="rv-muted"></span>'; ui.run([['s', 2400]], (i, l, pct) => { r.querySelector('i').style.width = pct + '%'; r.querySelector('span').textContent = `Scanning and uploading changes… ${pct}%`; }, () => { e.target.disabled = false; r.innerHTML = `<span class="rv-muted">${icon('check', 13)} Backup complete: 1.2 GB new data (simulated)</span>`; }); }; },
          restore(p) { p.innerHTML = ui.head('Restore files', 'Pick a backup, then browse it like a folder.') + `<div class="rv-card rv-rows">${['Yesterday, 23:10 · USB drive', 'Dec 3, 02:00 · NAS', 'Nov 30, 02:00 · NAS'].map((t) => ui.row(t, '212 GB · 184,322 files', '<button class="rv-btn rv-btn-sm" data-sim="This backup would open in Files, read-only.">Browse</button>', 'archive')).join('')}</div>`; p.addEventListener('click', (e) => { const s = e.target.closest('[data-sim]'); if (s) R.sim(s.dataset.sim); }); },
        },
      });
      L.show('snap');
    },
  });

  // =====================================================================================
  // FILE TRANSFER
  // =====================================================================================
  R.app({
    id: 'transfer', name: 'File Transfer', icon: 'transfer', group: 'riven', w: 820, h: 560, desc: 'Send files to nearby devices', keywords: 'send share localsend airdrop nearby phone kde connect',
    render(win) {
      const devs = [['Phone', 'chat', 'Android · LocalSend'], ['Laptop', 'display', 'Linux · RIVEN'], ['Tablet', 'image', 'iPadOS · LocalSend'], ['Living-room TV', 'display', 'Receives images and video']];
      let file = win.args && win.args.file;
      const draw = () => {
        win.body.innerHTML = `<div class="rv-app rv-transfer"><div class="rv-main">${ui.head('File Transfer', 'Local network only, end-to-end encrypted. Compatible with LocalSend; nothing goes through a cloud.', ui.sim)}
          <div class="rv-tr-drop ${file ? 'has' : ''}" data-pick>${file ? `${icon(R.kindIcon(R.fs.kind(R.fs.base(file), R.fs.get(file))), 26)}<b>${esc(R.fs.base(file))}</b><span class="rv-muted">${R.bytes(R.fs.size(R.fs.get(file) || { content: '' }))} · click to choose another</span>` : `${icon('upload', 28)}<b>Choose a file to send</b><span class="rv-muted">or right-click a file in Files → Send to device</span>`}</div>
          <div class="rv-tr-radar"><div class="rv-tr-me">${RivenBrand.mark(R.config.mark, { size: 26 })}<small>This PC</small></div>${devs.map(([n, ic, s], i) => `<button class="rv-tr-dev" style="--a:${i * 90 + 30}deg" data-dev="${n}" ${file ? '' : 'disabled'}>${icon(ic, 20)}<b>${n}</b><small>${s}</small></button>`).join('')}</div>
          <div class="rv-card rv-rows">${ui.row('Receive files', 'Visible as "riven" on this network', ui.switch(true), 'download')}${ui.row('Ask before accepting', 'Always, even from known devices', ui.switch(true), 'lock')}</div><div class="rv-tr-hist"></div></div></div>`;
      };
      win.body.addEventListener('click', (e) => {
        if (e.target.closest('[data-pick]')) { const files = []; R.fs.walk((it) => { if (it.node.type === 'file') files.push(it.path); }); const r = e.target.closest('[data-pick]').getBoundingClientRect(); ui.menu(r.left + 20, r.bottom - 10, files.slice(0, 10).map((f) => ({ label: R.fs.base(f), icon: 'file', run: () => { file = f; draw(); } }))); }
        const d = e.target.closest('[data-dev]'); if (d && file) { d.classList.add('sending'); const h = win.body.querySelector('.rv-tr-hist'); const row = R.el(`<div class="rv-card rv-tr-row">${icon('send', 15)}<span>${esc(R.fs.base(file))} → ${d.dataset.dev}</span>${ui.meter(0)}<em>0%</em></div>`); h.prepend(row); ui.run([['s', 1800]], (i, l, pct) => { row.querySelector('i').style.width = pct + '%'; row.querySelector('em').textContent = pct + '%'; }, () => { d.classList.remove('sending'); row.querySelector('em').textContent = 'Sent'; R.notify({ app: 'File Transfer', icon: 'transfer', title: 'Sent to ' + d.dataset.dev, body: R.fs.base(file) + ' (simulated)' }); }); }
      });
      win.onArgs = (a) => { if (a.file) { file = a.file; draw(); } };
      draw();
    },
  });
})();
