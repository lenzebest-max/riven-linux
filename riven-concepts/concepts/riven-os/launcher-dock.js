/* RIVEN OS Preview · module "launcher-dock": the dock (two floating glass islands:
   [R · mode pill · pinned + running apps]  [now playing · workspaces · tray · clock]) and the
   launcher (Windows key once: the movable glowing search bar; again: the full start menu).
   Real sources: qml/Dock.qml, DockButton.qml, DockWeather.qml, qml/Launcher.qml, ui/RivenMenu.qml,
   src/core/apps.cpp (search scoring), src/launcherextras.cpp (!bangs, :snippets, units), src/shellmanager.cpp.
   Owns: .ro-panel, .ro-launcher (popover "launcher"), RO.insets. In the browser the Windows key belongs to the
   host OS, so Alt + Space does what the Windows key does on RIVEN (closed -> search bar -> start menu -> closed). */
(function () {
  'use strict';
  const R = window.Riven, RO = window.RO, $ = R.$, esc = R.esc;
  const Q = new URLSearchParams(location.search);

  // Settings -> Desktop & panels (real: Appearance "Dock and clock" card, Add-ons -> Taskbar, Weather on the dock)
  RO.addOptions([
    { id: 'dockStyle', label: 'Taskbar style', type: 'seg', options: [['prime', 'Prime'], ['liquid', 'Liquid glass'], ['solid', 'Solid'], ['clear', 'Clear']], value: 'prime', icon: 'sidebar', desc: 'Prime keeps the cut corner on the dock island.' },
    { id: 'dockIconSize', label: 'Dock icon size', type: 'seg', options: [['36', '36 px'], ['44', '44 px'], ['52', '52 px']], value: '44', icon: 'grid' },
    { id: 'dockAutoHide', label: 'Auto-hide the dock', type: 'switch', value: false, icon: 'layers', desc: 'Point at the bottom edge to show it.' },
    { id: 'dockWeather', label: 'Weather on the dock', type: 'seg', options: [['off', 'Off'], ['rain', 'Try rain'], ['snow', 'Try snow']], value: 'off', icon: 'sun', desc: 'Rain on the glass, snow piling up on top.' },
  ]);
  RO.addShortcuts([['Alt + Space (twice)', 'Search bar, then the start menu'], ['Alt + M', 'Next environment']]);

  // ------------------------------------------------------------------ the installed apps (.desktop entries)
  // packages/riven-desktop.list + LibreWolf and the org.riven.* apps. app = engine window to open; none = not in the preview.
  // cats as in the .desktop files: Launcher.qml inCat() sorts them into RIVEN Centers / Everyday / System.
  // wraps = a RIVEN wrapper (usr/share/riven/apps/wrappers.json: proven KDE apps under Windows-familiar names, RIVEN
  // icons from desktop/assets/app-icons/); the shell's AppModel::resolve() shows these names in the dock and search too.
  const CAT = [
    { id: 'org.riven.explorer', wraps: 'org.kde.dolphin', name: 'File Explorer', gen: 'Files and folders', com: 'Browse, open and organise your files', cats: 'System FileTools FileManager', kw: 'files folders explorer file manager documents downloads dolphin', ic: 'riven-explorer', app: 'files' },
    { id: 'librewolf', name: 'LibreWolf', gen: 'Web Browser', com: 'Browse the World Wide Web', cats: 'Network WebBrowser', kw: 'internet web firefox private', ic: 'wolf', app: 'browser' },
    { id: 'org.kde.konsole', name: 'Konsole', gen: 'Terminal', com: 'Command line', cats: 'System TerminalEmulator', kw: 'shell bash console cli prompt', ic: 'term', app: 'terminal' },
    { id: 'org.riven.notepad', wraps: 'org.kde.kwrite', name: 'Notepad', gen: 'Text editor', com: 'Write and edit plain text', cats: 'Utility TextEditor', kw: 'text txt notepad note editor kwrite', ic: 'riven-notepad', app: 'editor' },
    { id: 'org.riven.code', wraps: 'org.kde.kate', name: 'Code Editor', gen: 'Code editor', com: 'Edit code and projects', cats: 'Utility TextEditor Development', kw: 'code editor programming developer kate', ic: 'riven-code', app: 'editor', forceNew: true },
    { id: 'org.riven.music', name: 'Music', gen: 'Music player', com: 'Your music library with album covers and lyrics that scroll along', cats: 'AudioVideo Audio Player', kw: 'songs albums player mpris', ic: 'music', app: 'music' },
    { id: 'org.riven.store', name: 'Store', gen: 'App Store', com: 'Get apps, games and desktop add-ons', cats: 'System PackageManager', kw: 'install software flathub add-ons', ic: 'store', app: 'store' },
    { id: 'org.riven.control', name: 'Control Center', gen: 'Settings', com: 'Settings, hardware, Task Manager, services and appearance', cats: 'Settings System', kw: 'settings preferences system', ic: 'gear', app: 'control' },
    { id: 'org.riven.clock', name: 'Clock', gen: 'Alarms, timer and world clocks', com: 'World clocks with day and night, alarms that ring even when Clock is closed, timer and stopwatch', cats: 'Utility Clock', kw: 'alarm timer stopwatch world', ic: 'clock', app: 'clock' },
    { id: 'org.kde.kweather', name: 'Weather', gen: '', com: 'View real-time weather forecasts and other information', cats: 'Utility', kw: 'forecast rain snow kweather', ic: 'weather', app: 'weather' },
    { id: 'org.riven.pdf', wraps: 'org.kde.okular', name: 'PDF Reader', gen: 'Document viewer', com: 'Read PDF files and other documents', cats: 'Graphics Office Viewer', kw: 'pdf document reader viewer epub okular', ic: 'riven-pdf' },
    { id: 'org.riven.photos', wraps: 'org.kde.gwenview', name: 'Photos', gen: 'Image viewer', com: 'View your photos and pictures', cats: 'Graphics Viewer Photography', kw: 'photos pictures images image viewer gallery gwenview', ic: 'riven-photos', app: 'viewer' },
    { id: 'btop', name: 'btop++', gen: 'System Monitor', com: 'Resource monitor that shows usage and stats', cats: 'System Monitor ConsoleOnly', kw: 'task manager processes cpu', ic: 'btop', app: 'monitor' },
    { id: 'org.riven.rice', name: 'Neon Terminal', gen: 'Tiled terminal', com: 'System info, live monitor, sound bars and an animation in one full-screen terminal (Ctrl+Q closes it)', cats: 'System', kw: 'rice neon fastfetch cava', ic: 'neon', app: 'neonterm' },
    { id: 'org.riven.games', name: 'Gaming Center', gen: 'Game library and game mode', com: 'All your Steam, Epic, GOG and Lutris games in one place, with game mode, Proton and performance tools', cats: 'Game', kw: 'games steam proton lutris', ic: 'game', app: 'gaming' },
    { id: 'org.riven.security', name: 'Security Center', gen: 'Malware scanner and security toolkit', com: 'Scan for viruses and crypto-miners, quarantine threats, install security tools', cats: 'System Security', kw: 'antivirus malware scan toolkit', ic: 'shield', app: 'security' },
    { id: 'org.riven.privacy', name: 'Privacy Center', gen: 'Firewall, encrypted DNS and Tor', com: 'Firewall and port rules, encrypted DNS with ad blocking for every app, Tor, app firewall', cats: 'System Security', kw: 'firewall dns tor vpn', ic: 'privacy', app: 'privacy' },
    { id: 'org.riven.move', name: 'RIVEN Move', gen: 'Move from Windows, macOS or Linux', com: 'Bring your files, passwords, browser, apps and Wi-Fi from your old computer in one go', cats: 'System Utility', kw: 'migrate import windows transfer', ic: 'send', app: 'migration' },
    { id: 'org.riven.installer', name: 'Install RIVEN', gen: 'Installer', com: 'Install RIVEN Linux on this computer', cats: 'System', kw: 'install calamares setup disk', ic: 'riven', app: 'installer' },
    { id: 'org.riven.report', name: 'Diagnostic Report', gen: 'System report', com: 'Create a local troubleshooting report (personal details removed, nothing is sent)', cats: 'System', kw: 'logs troubleshoot support', ic: 'riven' },
    { id: 'org.riven.calculator', wraps: 'org.kde.kcalc', name: 'Calculator', gen: 'Calculator', com: 'Standard and scientific calculator', cats: 'Utility Calculator', kw: 'calculator calc math kcalc', ic: 'riven-calculator' },
    { id: 'org.riven.archive', wraps: 'org.kde.ark', name: 'Archive', gen: 'Zip files', com: 'Open, extract and make zip files', cats: 'Utility Archiving Compression', kw: 'zip unzip archive extract compress rar 7z tar ark', ic: 'riven-archive' },
    { id: 'org.riven.snipping', wraps: 'org.kde.spectacle', name: 'Snipping Tool', gen: 'Screenshots', com: 'Capture the screen, a window or an area', cats: 'Utility', kw: 'screenshot snip snipping capture screen recording print screen spectacle', ic: 'riven-snipping', act: 'screenshot' },
    { id: 'org.riven.player', wraps: 'org.kde.haruna', name: 'Media Player', gen: 'Video player', com: 'Play videos and music files', cats: 'AudioVideo Player Video', kw: 'video movie media player mp4 haruna', ic: 'riven-player' },
    { id: 'org.riven.paint', wraps: 'org.kde.kolourpaint', name: 'Paint', gen: 'Drawing', com: 'Draw and edit pictures', cats: 'Graphics 2DGraphics RasterGraphics', kw: 'paint draw drawing picture image editor kolourpaint', ic: 'riven-paint' },
    { id: 'org.riven.camera', wraps: 'org.kde.kamoso', name: 'Camera', gen: 'Webcam', com: 'Take photos and videos with your webcam', cats: 'AudioVideo', kw: 'camera webcam photo video kamoso', ic: 'riven-camera' },
    { id: 'org.riven.phone', wraps: 'org.kde.kdeconnect.app', name: 'Phone Link', gen: 'Phone link', com: 'Connect your phone: notifications, texts, files', cats: 'Network', kw: 'phone android iphone sms sync kde connect kdeconnect', ic: 'riven-phone' },
    { id: 'org.riven.remote', wraps: 'org.kde.krdc', name: 'Remote Desktop', gen: 'Remote desktop', com: 'Connect to another computer', cats: 'Network RemoteAccess', kw: 'remote desktop rdp vnc krdc', ic: 'riven-remote' },
    { id: 'org.riven.disks', wraps: 'org.kde.partitionmanager', name: 'Disk Management', gen: 'Disks and partitions', com: 'Manage disks and partitions', cats: 'System Filesystem', kw: 'disk partition format drive usb partitionmanager', ic: 'riven-disks' },
    { id: 'org.riven.diskusage', wraps: 'org.kde.filelight', name: 'Disk Usage', gen: 'Disk usage', com: 'See what fills your disk', cats: 'Utility', kw: 'disk usage space storage size filelight', ic: 'riven-diskusage' },
    { id: 'org.riven.charmap', wraps: 'org.kde.kcharselect', name: 'Character Map', gen: 'Characters', com: 'Find and copy special characters', cats: 'Utility', kw: 'character characters symbol unicode special characters kcharselect', ic: 'riven-charmap' },
    { id: 'org.riven.cyberlab', name: 'Cyber Lab', gen: 'Learn cybersecurity hands-on', com: 'Guided hacking missions on safe practice targets, security tools and cheat sheets', cats: 'Education Security System', kw: 'hacking hacker security cybersecurity pentest ctf capture the flag learn lab practice missions kali nmap', ic: 'riven-cyberlab' },
    { id: 'org.riven.solitaire', wraps: 'org.kde.kpat', name: 'Solitaire', gen: 'Card games', com: 'Klondike, Spider, FreeCell and more card games', cats: 'Game CardGame', kw: 'solitaire cards card game klondike freecell spider patience kpat', ic: 'riven-solitaire' },
    { id: 'org.riven.minesweeper', wraps: 'org.kde.kmines', name: 'Minesweeper', gen: 'Puzzle game', com: 'Clear the field without stepping on a mine', cats: 'Game LogicGame', kw: 'minesweeper mines puzzle kmines', ic: 'riven-minesweeper' },
    { id: 'org.riven.mahjong', wraps: 'org.kde.kmahjongg', name: 'Mahjong', gen: 'Tile game', com: 'Match pairs of tiles until the board is clear', cats: 'Game BoardGame', kw: 'mahjong mahjongg tiles solitaire kmahjongg', ic: 'riven-mahjong' },
    { id: 'org.riven.sudoku', wraps: 'org.kde.ksudoku', name: 'Sudoku', gen: 'Number puzzle', com: 'Fill the grid so every row, column and box has each number once', cats: 'Game LogicGame', kw: 'sudoku numbers puzzle ksudoku', ic: 'riven-sudoku' },
    { id: 'org.wireshark.Wireshark', name: 'Wireshark', gen: 'Network Analyzer', com: 'Network traffic analyzer', cats: 'Network Monitor', kw: 'packets capture pcap', ic: 'fin' },
  ].map((a) => Object.assign(a, { cats: a.cats.split(' ') }));
  const ENTRY = {};      // engine app id -> the entry the dock shows for it (KWrite for "editor", Konsole for "terminal")
  CAT.forEach((a) => { if (a.app && !ENTRY[a.app]) ENTRY[a.app] = a; });
  function inCat(a, c) {
    const has = (x) => a.cats.indexOf(x) >= 0, riven = /^org\.riven\./.test(a.id) && !a.wraps;   // wrapped apps are not centers
    if (c === 'riven') return riven;
    if (c === 'system') return has('System') || has('Settings') || has('TerminalEmulator') || has('Monitor') || has('PackageManager');
    if (c === 'everyday') return !riven && !has('System') && !has('Settings') && ['Office', 'Graphics', 'AudioVideo', 'Audio', 'Video', 'Network', 'Game', 'Utility', 'Education'].some(has);
    return true;
  }
  const SORTED = CAT.slice().sort((a, b) => a.name.localeCompare(b.name));     // Apps.all(): A-Z, locale aware

  // Papirus-style colour app icons (the dock and the launcher show the apps' own icons, not line icons)
  const S = (d) => d;
  const ICO = {
    folder: S('<path d="M5 10h13l4 4h21v26H5z" fill="#1565c0"/><path d="M5 17h38v23H5z" fill="#1e88e5"/><path d="M5 17h38v3.2H5z" fill="#e3f0ff"/>'),
    wolf: S('<circle cx="24" cy="24" r="19" fill="#2c9be0"/><circle cx="24" cy="24" r="11.5" fill="none" stroke="#fff" stroke-width="3"/><path d="M24 14.5l3.2 9.5-3.2 9.5-3.2-9.5z" fill="#fff"/>'),
    term: S('<rect x="5" y="8" width="38" height="32" rx="2" fill="#3b3b44"/><path d="M12 17l6 5-6 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 28h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
    neon: S('<rect x="5" y="8" width="38" height="32" rx="2" fill="#15121f" stroke="#7c4dff" stroke-width="1.6"/><path d="M12 17l6 5-6 5" fill="none" stroke="#b388ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 28h10" stroke="#4fd1a1" stroke-width="2.6" stroke-linecap="round"/>'),
    write: S('<path d="M10 4h20l8 8v32H10z" fill="#e7e7ec"/><path d="M30 4v8h8" fill="#c3c3cc"/><path d="M15 17h16M15 22h16M15 27h11" stroke="#a6a6b2" stroke-width="2"/><circle cx="34" cy="35" r="9" fill="#e53935"/><path d="M30.2 39l.9-3.6 5.3-5.3 2.7 2.7-5.3 5.3z" fill="#fff"/>'),
    kate: S('<circle cx="24" cy="24" r="19" fill="#e8eef6"/><circle cx="24" cy="24" r="15.5" fill="#1e88e5"/><path d="M14 29c6-1 9-6 10-13 2 6 6 9 11 9-5 2-8 5-9 10-3-4-7-6-12-6z" fill="#fff"/>'),
    music: S('<rect x="6" y="6" width="36" height="36" rx="3" fill="#ff7043"/><path d="M20 32V14l12-3v18" fill="none" stroke="#fff" stroke-width="3"/><circle cx="17" cy="32" r="4" fill="#fff"/><circle cx="29" cy="29" r="4" fill="#fff"/>'),
    store: S('<path d="M9 16h30l-2.5 26h-25z" fill="#7c4dff"/><path d="M17 18v-4a7 7 0 0 1 14 0v4" fill="none" stroke="#c5b3ff" stroke-width="3"/><path d="M24 23v11M19 29l5 5 5-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    gear: S('<circle cx="24" cy="24" r="15" fill="none" stroke="#26a69a" stroke-width="7" stroke-dasharray="5.89 5.89"/><circle cx="24" cy="24" r="13" fill="#26a69a"/><circle cx="24" cy="24" r="5.5" fill="#e0f2f1"/>'),
    clock: S('<circle cx="24" cy="24" r="19" fill="#1d1a2c" stroke="#7c4dff" stroke-width="2"/><path d="M24 12.5V24l7.5 5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),
    weather: S('<circle cx="24" cy="24" r="20" fill="#1e88e5"/><circle cx="29" cy="18" r="7.5" fill="#ffb300"/><path d="M15 37a7.5 7.5 0 0 1 0-15 9.5 9.5 0 0 1 18 3 6 6 0 0 1 1 12z" fill="#eaf4ff"/>'),
    okular: S('<path d="M10 4h22l6 6v34H10z" fill="#eceff1"/><path d="M31 15a9 9 0 1 0 1.5 12" fill="none" stroke="#1e88e5" stroke-width="4" stroke-linecap="round"/>'),
    photo: S('<rect x="5" y="9" width="38" height="30" rx="2" fill="#26a69a"/><path d="M5 34l11-11 9 9 6-6 12 12v1H5z" fill="#e0f2f1"/><circle cx="33" cy="18" r="3.5" fill="#fff59d"/>'),
    btop: S('<rect x="6" y="6" width="36" height="36" rx="3" fill="#3a1519"/><path d="M13 33V23M20 33V14M27 33V26M34 33V18" stroke="#ff4f5e" stroke-width="4" stroke-linecap="round"/>'),
    game: S('<path d="M14 15h20a8 8 0 0 1 8 8l1 9a5 5 0 0 1-9 3l-3-4H17l-3 4a5 5 0 0 1-9-3l1-9a8 8 0 0 1 8-8z" fill="#546e7a"/><path d="M15 20v8M11 24h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="31" cy="22" r="2" fill="#ff5252"/><circle cx="35" cy="26" r="2" fill="#69f0ae"/>'),
    shield: S('<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="#2e7d32"/><path d="M16 24l6 6 11-12" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'),
    privacy: S('<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="#5e35b1"/><rect x="17" y="22" width="14" height="11" rx="1.5" fill="#fff"/><path d="M19.5 22v-3a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="#fff" stroke-width="2.6"/>'),
    send: S('<circle cx="24" cy="24" r="19" fill="#039be5"/><path d="M13 23l22-9-7 22-4-9z" fill="#fff"/>'),
    calc: S('<rect x="10" y="5" width="28" height="38" rx="3" fill="#455a64"/><rect x="14" y="9" width="20" height="8" fill="#b2dfdb"/><path d="M15.5 24h4M22 24h4M28.5 24h4M15.5 30h4M22 30h4M28.5 30h4M15.5 36h4M22 36h4M28.5 36h4" stroke="#eceff1" stroke-width="3"/>'),
    ark: S('<path d="M8 14l16-8 16 8v22l-16 8-16-8z" fill="#a1887f"/><path d="M8 14l16 8 16-8M24 22v22" fill="none" stroke="#6d4c41" stroke-width="2"/>'),
    shot: S('<circle cx="24" cy="24" r="19" fill="#0288d1"/><circle cx="24" cy="24" r="8.5" fill="none" stroke="#fff" stroke-width="3"/><path d="M24 15.5l7 4M32.5 24l-4 7M24 32.5l-7-4M15.5 24l4-7" stroke="#fff" stroke-width="2.4"/>'),
    play: S('<rect x="6" y="9" width="36" height="30" rx="3" fill="#ab47bc"/><path d="M20 17v14l12-7z" fill="#fff"/>'),
    paint: S('<path d="M24 6a18 18 0 1 0 0 36c3 0 3-3 1.5-5S26 32 29 32h5a8 8 0 0 0 8-8C42 14 34 6 24 6z" fill="#fdd835"/><circle cx="15" cy="22" r="3" fill="#e53935"/><circle cx="21" cy="14" r="3" fill="#1e88e5"/><circle cx="31" cy="14" r="3" fill="#43a047"/>'),
    phone: S('<rect x="14" y="5" width="20" height="38" rx="3" fill="#26a69a"/><rect x="17" y="10" width="14" height="24" fill="#e0f2f1"/><circle cx="24" cy="38.5" r="1.8" fill="#e0f2f1"/>'),
    disk: S('<circle cx="24" cy="24" r="19" fill="#37474f"/><path d="M24 24V5a19 19 0 0 1 17 11z" fill="#4fc3f7"/><circle cx="24" cy="24" r="5" fill="#cfd8dc"/>'),
    rings: S('<circle cx="24" cy="24" r="19" fill="#ff8f00"/><circle cx="24" cy="24" r="12" fill="#ffca28"/><circle cx="24" cy="24" r="5" fill="#fff8e1"/>'),
    fin: S('<rect x="6" y="6" width="36" height="36" rx="3" fill="#1565c0"/><path d="M12 34c8-2 14-10 16-22 3 8 6 14 10 18-8 0-17 2-26 4z" fill="#90caf9"/>'),
  };
  function appIcon(ic, size) {
    if (ic === 'riven') return `<span class="ro-ai ro-ai-riven" style="width:${size}px;height:${size}px">${RO.mark(Math.round(size * 0.58))}</span>`;
    // RIVEN app icons (desktop/assets/app-icons/riven-*.svg): bundled as data: URIs, else loaded from the repo
    if (/^riven-/.test(ic)) return `<img class="ro-ai" width="${size}" height="${size}" alt="" draggable="false" src="${RO.asset(ic + '.svg', '../../desktop/assets/app-icons/' + ic + '.svg')}">`;
    if (ICO[ic]) return `<svg class="ro-ai" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">${ICO[ic]}</svg>`;
    return `<span class="ro-ai ro-ai-line" style="width:${size}px;height:${size}px">${RO.icon(ic || 'hex', Math.round(size * 0.62))}</span>`;   // a window without a .desktop entry
  }
  const entryFor = (appId) => ENTRY[appId] || (R.apps[appId] ? { name: R.apps[appId].name, ic: R.apps[appId].icon, app: appId } : null);

  RO.register('launcher-dock', function (RO, R) {
    const desk = RO.desk, panel = $('.ro-panel'), L = $('.ro-launcher');
    RO.pop.register('launcher', L, drawLauncher, { focus: 'input' });
    RO.key('alt+space', toggleLauncher);
    RO.key('alt+m', () => { const ids = Object.keys(RO.ENVS); RO.setEnv(ids[(ids.indexOf(RO.env) + 1) % ids.length]); });
    RO.toggleLauncher = toggleLauncher;

    const pending = {};           // engine app id -> started (ms): the dock hops until the window shows (Dock.qml pendingSince)
    let menuOpen = false, playerOpen = false, hover = false, introDone = false;

    R.on('ro:desktop', () => {
      buildPanel(); applyPrefs();
      // the islands slide up once after sign-in (not on the test URLs that skip boot and login)
      if (!location.hash && !location.search && !document.documentElement.classList.contains('ro-headless')) {
        panel.classList.add('ro-intro'); setTimeout(() => panel.classList.remove('ro-intro'), 60);
      }
      setTimeout(() => { introDone = true; }, 700);
      R.on('wins', () => { drawTasks(); drawNowPlaying(); drawWs(); });
      R.on('open', (w) => { delete pending[w.appId]; drawTasks(); });
      R.on('notifications', drawBadge); R.on('ro:unread', drawBadge); R.on('toggles', () => { drawTray(); drawBadge(); }); R.on('toggle', drawBadge);
      R.on('level', drawTray); R.on('workspace', drawWs); R.on('clock', drawClock);
      R.on('ro:env', () => { drawMode(); drawTasks(); });
      R.on('ro:pop', drawActive);
      R.on('pref', (k) => { if (/^dock|^clock24h$|^rounded$/.test(k)) applyPrefs(); if (k === 'clock24h') drawClock(); });
      R.on('escape', () => { closeMenu(); setPlayer(false); });
      setInterval(drawClock, 15000);
    });
    const relayout = () => { if (ST.built && !L.hidden) layout(); };
    window.addEventListener('resize', relayout);
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(desk);
    // headless screenshots (Edge --headless) capture compositor transitions half-way: settle this module's motion there
    if (/Headless/i.test(navigator.userAgent)) document.documentElement.classList.add('ro-headless');

    // ================================================================ dock
    function buildPanel() {
      const island = (cls, chamfer, inner) => `<div class="ro-island ${cls}${chamfer ? ' ro-isl-cut' : ''}"><i class="ro-isl-sh"></i><i class="ro-isl-bg"></i><i class="ro-isl-cutline"></i><i class="ro-isl-snow"></i>${inner}</div>`;
      panel.innerHTML = `<div class="ro-islands">
        ${island('ro-dock', true, `<div class="ro-dock-row ro-row">
          <button class="ro-start" data-act="launcher" aria-label="Search and apps" title="Search and apps (Alt + Space)">${RO.mark(22)}</button>
          <button class="ro-mode" data-act="mode" aria-label="Environment"><span class="ro-mode-ico"></span><b></b></button>
          <i class="ro-dsep"></i><div class="ro-tasks"></div></div>`)}
        ${island('ro-status', false, `<div class="ro-status-row ro-row">
          <button class="ro-np" data-act="player" hidden><span class="ro-np-art"></span><b></b><span class="ro-np-bars"><i></i><i></i><i></i></span></button><i class="ro-dsep ro-np-sep" hidden></i>
          <div class="ro-ws" aria-label="Workspaces"></div><i class="ro-dsep"></i>
          <button class="ro-tray" data-act="quick" aria-label="Quick Settings"></button><i class="ro-dsep"></i>
          <button class="ro-clock" data-act="notif" aria-label="Notifications"><b></b><span></span><em class="ro-badge" hidden></em></button></div>`)}
        <div class="ro-wx" aria-hidden="true"></div></div>
        <div class="ro-dmenu" hidden></div>
        <div class="ro-mini" hidden></div>
        <div class="ro-dock-hot"></div>`;
      panel.addEventListener('click', onPanelClick);
      panel.addEventListener('auxclick', (e) => { const t = e.target.closest('[data-task]'); if (t && e.button === 1) { e.preventDefault(); launch(t.dataset.task, { forceNew: true }); } });
      panel.addEventListener('contextmenu', onPanelMenu);
      panel.addEventListener('pointerenter', () => { hover = true; applyHidden(); });
      panel.addEventListener('pointerleave', () => { hover = false; setTimeout(applyHidden, 400); });
      $('.ro-ws', panel).addEventListener('wheel', (e) => { e.preventDefault(); R.wm.setWorkspace(R.clamp(R.wm.workspace + (e.deltaY > 0 ? 1 : -1), 1, 4)); }, { passive: false });
      $('.ro-tray', panel).addEventListener('wheel', (e) => { e.preventDefault(); R.setLevel('volume', R.state.volume + (e.deltaY < 0 ? 5 : -5)); }, { passive: false });
      document.addEventListener('pointerdown', (e) => {
        if (menuOpen && !e.target.closest('.ro-dmenu, [data-act="mode"], [data-task]')) closeMenu();
        if (playerOpen && !e.target.closest('.ro-mini, .ro-np')) setPlayer(false);
      });
      drawTasks(); drawTray(); drawWs(); drawClock(); drawBadge(); drawMode(); drawNowPlaying(); drawActive();
    }
    function onPanelClick(e) {
      const a = e.target.closest('[data-act]');
      if (a) {
        const act = a.dataset.act;
        if (act === 'launcher') toggleLauncher();
        else if (act === 'mode') modeMenu(a);
        else if (act === 'player') setPlayer(!playerOpen);
        else { closeMenu(); RO.pop.toggle(act); }
        return;
      }
      const ws = e.target.closest('[data-ws]'); if (ws) { R.wm.setWorkspace(+ws.dataset.ws); return; }
      const t = e.target.closest('[data-task]'); if (t) { closeMenu(); activateApp(t.dataset.task); return; }
      const m = e.target.closest('[data-mi]'); if (m && curMenu[+m.dataset.mi]) { const it = curMenu[+m.dataset.mi]; closeMenu(); it.action(); }
      const pc = e.target.closest('[data-pc]'); if (pc) R.sim({ prev: 'Previous track', play: 'Play / pause', next: 'Next track' }[pc.dataset.pc] + ' goes to the music player on RIVEN.');
    }
    function onPanelMenu(e) {
      e.preventDefault();
      const t = e.target.closest('[data-task]');
      if (t) return appMenu(t);
      if (e.target.closest('.ro-island')) openMenu([{ text: 'Personalize the dock…', icon: 'sliders', action: () => R.wm.open('control', { args: { page: 'appearance' } }) }], e.clientX, 248);
    }

    // Windows semantics (Tasks.activateApp): launch, focus, minimise the focused one, cycle several windows.
    function activateApp(id) {
      const ws = R.wm.wins.filter((w) => w.appId === id);
      if (!ws.length) return launch(id);
      const here = ws.filter((w) => w.ws === R.wm.workspace), list = here.length ? here : ws;
      const f = R.wm.focused, i = list.indexOf(f);
      if (i >= 0 && !f.min) {
        if (list.length > 1) { const n = list[(i + 1) % list.length]; R.wm.minimize(n, false); R.wm.focus(n); }
        else R.wm.minimize(f, true);
        return;
      }
      const w = list.slice().sort((a, b) => (b.z || 0) - (a.z || 0))[0];
      if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws);
      R.wm.minimize(w, false); R.wm.focus(w);
    }
    // Apps.launch: the dock hops until the window appears (an app takes a moment to start)
    function launch(appId, opts) {
      opts = opts || {};
      if (!R.apps[appId]) return R.sim('This app is not part of the preview.');
      const running = R.wm.wins.some((w) => w.appId === appId);
      if (running && !opts.forceNew && R.apps[appId].single) return R.wm.open(appId, opts);
      pending[appId] = Date.now(); drawTasks();
      setTimeout(() => { delete pending[appId]; R.wm.open(appId, opts); drawTasks(); }, R.pref('motion') === 'reduced' ? 0 : 650);
    }
    RO.launch = launch;

    const taskEls = new Map();
    function dockItems() {
      const out = [], seen = new Set(), add = (id, pinned) => { if (!seen.has(id) && entryFor(id)) { seen.add(id); out.push({ id, pinned }); } };
      RO.pins().forEach((id) => add(id, true));
      R.wm.wins.forEach((w) => add(w.appId, false));
      Object.keys(pending).forEach((id) => add(id, false));
      return out;
    }
    // patched in place (Dock.qml syncModel): buttons live as long as their app is in the dock, so hover,
    // tooltip and the hop survive focus changes; a new app grows in.
    function drawTasks() {
      const box = $('.ro-tasks', panel); if (!box) return;
      const items = dockItems(), want = new Set(items.map((i) => i.id));
      taskEls.forEach((el, id) => { if (!want.has(id)) { el.remove(); taskEls.delete(id); } });
      items.forEach((it, i) => {
        let el = taskEls.get(it.id);
        const e = entryFor(it.id);
        if (!el) {
          el = R.el(`<button class="ro-task" data-task="${it.id}"><span class="ro-hop"><span class="ro-key">${appIcon(e.ic, 28)}<i class="ro-dots"></i></span></span><span class="ro-tip"></span></button>`);
          if (introDone && R.pref('motion') !== 'reduced') { el.classList.add('ro-appear'); setTimeout(() => el.classList.remove('ro-appear'), 200); }
          taskEls.set(it.id, el);
        }
        if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
        const ws = R.wm.wins.filter((w) => w.appId === it.id), active = !!(R.wm.focused && R.wm.focused.appId === it.id && !R.wm.focused.min);
        const launching = it.id in pending;
        el.classList.toggle('run', ws.length > 0); el.classList.toggle('foc', active); el.classList.toggle('launching', launching && R.pref('motion') !== 'reduced');
        el.classList.toggle('pend', launching && !ws.length);
        el.setAttribute('aria-label', e.name);
        el.querySelector('.ro-tip').textContent = e.name + (ws.length > 1 ? '  ·  ' + ws.length : '');
        const n = ws.length || launching ? (ws.length > 1 && !active ? 2 : 1) : 0;
        const dots = el.querySelector('.ro-dots'); if (dots.childElementCount !== n) dots.innerHTML = '<b></b>'.repeat(n);
      });
    }
    function drawMode() {
      const m = RO.ENVS[RO.env], b = $('.ro-mode', panel); if (!b) return;
      b.querySelector('.ro-mode-ico').innerHTML = RO.icon(m.icon === 'filetext' ? 'note' : m.icon, 15); b.querySelector('b').textContent = m.name; desk.dataset.env = RO.env;
    }
    function drawWs() {
      const ws = $('.ro-ws', panel); if (!ws) return;
      ws.innerHTML = [1, 2, 3, 4].map((n) => `<button data-ws="${n}" class="${n === R.wm.workspace ? 'on' : ''}" aria-label="Workspace ${n}"></button>`).join('');
    }
    function drawTray() {
      const t = $('.ro-tray', panel); if (!t) return;
      const vol = R.state.volume, wifi = R.tog('wifi'), air = R.tog('airplane');
      t.innerHTML = `${R.tog('gamemode') && R.tog('gamemode').on ? RO.icon('gaming', 15, 'ro-tray-acc') : ''}${RO.icon(wifi && wifi.on && !(air && air.on) ? 'wifi' : 'close', 16)}${RO.icon(vol ? 'volume' : 'mute', 16)}<span class="ro-batt">${RO.icon('battery', 17)}<span>${Math.round(R.sys.battery)}%</span></span>`;
    }
    function drawClock() {
      const c = $('.ro-clock', panel); if (!c) return;
      const d = new Date(), h24 = R.pref('clock24h') !== false, p = (n) => String(n).padStart(2, '0');
      const h = d.getHours();
      c.querySelector('b').textContent = h24 ? p(h) + ':' + p(d.getMinutes()) : p(h % 12 || 12) + ':' + p(d.getMinutes()) + (h < 12 ? ' AM' : ' PM');
      c.querySelector('span').textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    }
    function drawBadge() {
      const b = $('.ro-badge', panel); if (!b) return;
      // unread only (Notifications.unread): the Notification Center marks them read when it opens (n.read / n.seen)
      const dnd = !!(R.tog('dnd') && R.tog('dnd').on), n = typeof RO.unread === 'function' ? RO.unread() : (R.state.notifications || []).filter((x) => !x.read && !x.seen).length;
      b.hidden = !n && !dnd; b.classList.toggle('dnd', dnd); b.textContent = dnd ? '◐' : n > 9 ? '9+' : n;
    }
    // the button of an open panel stays lit (Shell.openPanel); popovers get .on one frame after ro:pop
    function drawActive() {
      setTimeout(() => {
        const s = $('.ro-start', panel); if (!s) return;
        s.classList.toggle('on', RO.pop.isOpen('launcher')); $('.ro-tray', panel).classList.toggle('on', RO.pop.isOpen('quick')); $('.ro-clock', panel).classList.toggle('on', RO.pop.isOpen('notif'));
        applyHidden(); drawBadge();
      }, 40);
    }

    // now playing: the pill shows while the music player runs (MPRIS); click for the mini player
    const media = () => Object.assign({ title: 'Night Drive', artist: 'Local library', player: 'Music', playing: true }, RO.nowPlaying || {});
    function drawNowPlaying() {
      const np = $('.ro-np', panel); if (!np) return;
      const show = R.wm.wins.some((w) => w.appId === 'music') || !!(RO.nowPlaying && RO.nowPlaying.title);
      np.hidden = !show; $('.ro-np-sep', panel).hidden = !show;
      if (!show) { setPlayer(false); return; }
      const m = media();
      np.querySelector('b').textContent = m.title; np.querySelector('.ro-np-art').innerHTML = R.ui.art(m.title, m.title);
      np.classList.toggle('playing', m.playing !== false);
    }
    function setPlayer(open) {
      const mini = $('.ro-mini', panel); if (!mini) return;
      playerOpen = open; $('.ro-np', panel).classList.toggle('on', open); applyHidden();
      if (!open) { mini.classList.remove('on'); setTimeout(() => { if (!playerOpen) mini.hidden = true; }, 160); return; }
      closeMenu();
      const m = media(), np = $('.ro-np', panel).getBoundingClientRect(), pr = panel.getBoundingClientRect();
      mini.innerHTML = `<i class="ro-isl-sh"></i><i class="ro-mini-bg"></i><div class="ro-mini-art">${R.ui.art(m.title, m.title)}</div>
        <div class="ro-mini-txt"><b>${esc(m.title)}</b><span>${esc(m.artist)}</span><small>${esc(m.player)}</small>
        <div class="ro-mini-ctl"><button data-pc="prev" aria-label="Previous">${RO.icon('left', 16)}</button><button data-pc="play" class="play" aria-label="Play or pause">${RO.icon(m.playing === false ? 'play' : 'stop', 16)}</button><button data-pc="next" aria-label="Next">${RO.icon('right', 16)}</button></div></div>`;
      mini.style.left = R.clamp(np.left + np.width / 2 - 170 - pr.left, 12, pr.width - 352) + 'px';
      mini.hidden = false; requestAnimationFrame(() => mini.classList.add('on'));
    }

    // ---------------------------------------------------------------- dock menus (RivenMenu, opened above the islands)
    let curMenu = [];
    function openMenu(items, cx, width) {
      RO.pop.closeAll(); setPlayer(false);
      const m = $('.ro-dmenu', panel), pr = panel.getBoundingClientRect();
      curMenu = items;
      m.innerHTML = items.map((it, i) => it === '-' ? '<i class="ro-dm-sep"></i>'
        : `<button data-mi="${i}" class="${it.danger ? 'danger' : ''} ${it.sub ? 'two' : ''}">${it.icon ? `<span class="ro-dm-ico">${RO.icon(it.icon, 16)}</span>` : ''}<span class="ro-dm-txt"><b>${esc(it.text)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.checked ? RO.icon('check', 14, 'ro-dm-tick') : ''}</button>`).join('');
      m.style.width = width + 'px';
      m.style.left = R.clamp(cx - pr.left - width / 2, 8, pr.width - width - 8) + 'px';
      m.hidden = false; menuOpen = true; applyHidden();
      requestAnimationFrame(() => m.classList.add('on'));
    }
    function closeMenu() {
      const m = $('.ro-dmenu', panel); if (!m || !menuOpen) return;
      menuOpen = false; m.classList.remove('on'); panel.querySelectorAll('.ro-mode.open').forEach((b) => b.classList.remove('open')); setTimeout(() => { if (!menuOpen) m.hidden = true; }, 90); applyHidden();
    }
    function modeMenu(pill) {
      if (menuOpen && pill.classList.contains('open')) { closeMenu(); return; }
      const r = pill.getBoundingClientRect();
      openMenu(Object.entries(RO.ENVS).map(([id, m]) => ({ text: m.name, sub: m.desc, checked: id === RO.env, action: () => RO.setEnv(id) })), r.left + r.width / 2, 320);
      pill.classList.add('open');
    }
    function appMenu(t) {
      const id = t.dataset.task, e = entryFor(id), ws = R.wm.wins.filter((w) => w.appId === id), pins = RO.pins(), pinned = pins.includes(id);
      const m = ws.map((w) => ({ text: w.title().length > 34 ? w.title().slice(0, 33) + '…' : w.title(), icon: w === R.wm.focused ? 'right' : 'tile', action: () => { if (w.ws !== R.wm.workspace) R.wm.setWorkspace(w.ws); R.wm.minimize(w, false); R.wm.focus(w); } }));
      if (ws.length) m.push('-');
      m.push({ text: ws.length ? 'New window' : 'Open', icon: 'plus', action: () => launch(id, { forceNew: ws.length > 0 }) });
      m.push({ text: pinned ? 'Unpin from dock' : 'Pin to dock', icon: 'pin', action: () => { const i = pins.indexOf(id); i >= 0 ? pins.splice(i, 1) : pins.push(id); drawTasks(); } });
      if (ws.length) m.push({ text: ws.length > 1 ? 'Close all windows' : 'Close window', icon: 'close', danger: true, action: () => ws.forEach((w) => R.wm.close(w)) });
      const r = t.getBoundingClientRect();
      openMenu(m, r.left + r.width / 2, 248);
      if (e) t.blur();
    }

    // ---------------------------------------------------------------- look: style, size, auto-hide, weather
    function applyPrefs() {
      const st = R.pref('dockStyle') || 'prime';
      panel.dataset.dstyle = st;
      const k = R.clamp((+R.pref('dockIconSize') || 44) / 44, 0.8, 1.35);
      panel.style.setProperty('--k', k);
      const bar = Math.round(54 * k);
      RO.insets = { top: 0, right: 0, bottom: R.pref('dockAutoHide') ? 0 : bar + 12, left: 0 };
      R.wm.wins.forEach((w) => { if (w.max) R.wm.toggleMax(w, true); }); if (R.wm.mode === 'tile') R.wm.relayout();
      applyHidden(); drawWeather();
    }
    function applyHidden() {
      const auto = !!R.pref('dockAutoHide');
      const anyPop = ['launcher', 'quick', 'notif', 'custom', 'clip'].some((n) => RO.pop.isOpen(n));
      panel.classList.toggle('ro-autohide', auto);
      panel.classList.toggle('ro-hidden', auto && !hover && !menuOpen && !playerOpen && !anyPop);
    }
    let wxKind = '';
    function drawWeather() {
      const kind = R.pref('motion') === 'reduced' ? 'off' : (R.pref('dockWeather') || 'off'), wx = $('.ro-wx', panel);
      if (!wx || kind === wxKind) return; wxKind = kind;
      panel.classList.toggle('ro-snowing', kind === 'snow'); panel.classList.toggle('ro-raining', kind === 'rain');
      if (kind === 'off') { wx.innerHTML = ''; return; }
      const rnd = (a, b) => a + Math.random() * (b - a);
      wx.innerHTML = kind === 'rain'
        ? Array.from({ length: 46 }, () => `<i class="ro-drop" style="left:${rnd(-2, 100)}%;animation-delay:${rnd(0, 1.2).toFixed(2)}s;animation-duration:${rnd(0.32, 0.46).toFixed(2)}s;opacity:${rnd(0.4, 0.7).toFixed(2)}"></i>`).join('')
          + Array.from({ length: 8 }, () => `<i class="ro-run" style="left:${rnd(4, 96)}%;animation-delay:${rnd(0, 3).toFixed(2)}s;animation-duration:${rnd(1.6, 2.6).toFixed(2)}s"></i>`).join('')
        : Array.from({ length: 40 }, () => { const big = Math.random() < 0.2, s = big ? rnd(7, 14) : rnd(3, 7); return `<i class="ro-flake${big ? ' big' : ''}" style="left:${rnd(-2, 100)}%;width:${s.toFixed(1)}px;height:${s.toFixed(1)}px;animation-delay:${rnd(0, 3.4).toFixed(2)}s;animation-duration:${(big ? rnd(1.9, 2.5) : rnd(2.9, 3.8)).toFixed(2)}s"></i>`; }).join('');
    }

    // ================================================================ launcher
    // Shell.toggleLauncher(): closed -> search bar -> full start menu -> closed
    const ST = { full: Q.get('ui') === 'launcher' && Q.get('lmode') !== 'bar', q: Q.get('lq') || '', sel: 0, cat: 'all', gridSel: 0, kbNav: false, items: [], built: false, dragging: false };
    function toggleLauncher() {
      closeMenu();
      if (!RO.pop.isOpen('launcher')) { ST.full = false; RO.pop.toggle('launcher', true); }
      else if (!ST.full) setFull(true);
      else RO.pop.close('launcher');
    }
    R.on('ro:pop', (name, open) => { if (name === 'launcher' && !open) { setTimeout(() => { if (!RO.pop.isOpen('launcher')) ST.full = false; }, 10); } });
    function setFull(on) {
      ST.full = on; layout(); renderBody();
      const p = $('.ro-l-panel', L); p.classList.remove('ro-l-unfold'); void p.offsetWidth; p.classList.add('ro-l-unfold');
      setTimeout(() => inp().focus(), 0);
    }
    const inp = () => $('.ro-l-input', L);

    // searchPos: where the bar was dragged to, as fractions of the free room (Settings.searchPos)
    const POSKEY = 'riven-os.searchPos';
    function loadPos() { try { const p = JSON.parse(localStorage.getItem(POSKEY) || 'null'); return p && typeof p.x === 'number' ? p : null; } catch (e) { return null; } }
    function savePos(p) { try { p ? localStorage.setItem(POSKEY, JSON.stringify(p)) : localStorage.removeItem(POSKEY); } catch (e) { /* storage off */ } }

    function drawLauncher() {
      if (!ST.built) build();
      inp().value = ST.q; ST.q = ''; ST.sel = 0; ST.cat = 'all'; ST.gridSel = 0; ST.kbNav = false;
      layout(); renderBody();
      const sw = $('.ro-l-sweep', L); sw.classList.remove('go'); void sw.offsetWidth; if (!ST.full) sw.classList.add('go');
      setTimeout(() => { const i = inp(); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 30);
    }
    function build() {
      ST.built = true;
      const cats = [['all', 'All apps', 'grid'], ['riven', 'RIVEN Centers', 'hex'], ['everyday', 'Everyday', 'star'], ['system', 'System', 'settings']];
      L.innerHTML = `<div class="ro-l-dim"></div>
        <div class="ro-l-panel">
          <i class="ro-l-glow"></i><i class="ro-l-sh"></i><i class="ro-l-bg"></i><i class="ro-l-cutline"></i>
          <span class="ro-l-grip" title="Drag to move · double-click to centre">${'<i></i>'.repeat(6)}</span>
          <div class="ro-l-field">${RO.icon('search', 18, 'ro-l-sico')}<input class="ro-l-input" placeholder="Search apps, settings and files" aria-label="Search apps, settings and files" spellcheck="false" autocomplete="off">
            <span class="ro-l-hint"><em>all apps</em><kbd title="Alt + Space in the preview"></kbd></span><i class="ro-l-sweep"></i></div>
          <div class="ro-l-body">
            <i class="ro-l-hair"></i>
            <nav class="ro-l-cats">${cats.map(([id, t, ic]) => `<button data-cat="${id}"><i class="ro-l-catbar"></i>${RO.icon(ic, 16)}<span>${t}</span></button>`).join('')}</nav>
            <div class="ro-l-user"><span class="ro-l-av"></span><div><b></b><small></small></div></div>
            <div class="ro-l-mid"><div class="ro-l-grid"></div><p class="ro-l-empty" hidden>No apps in this group yet</p>
              <div class="ro-l-list"><i class="ro-l-hl"></i><div class="ro-l-rows"></div></div><p class="ro-l-none" hidden></p></div>
            <aside class="ro-l-side"><h4>Recent</h4><div class="ro-l-recent"></div><h4>Quick actions</h4>
              <button data-qa="screenshot">${RO.icon('camera', 15)}<span>Screenshot</span></button><button data-qa="lock">${RO.icon('lock', 15)}<span>Lock screen</span></button><button data-qa="personalize">${RO.icon('sliders', 15)}<span>Personalize</span></button></aside>
            <div class="ro-l-power"><button data-qa="sleep" aria-label="Sleep">${RO.icon('moon', 16)}<span class="ro-l-ptip">Sleep</span></button><button data-qa="restart" aria-label="Restart">${RO.icon('refresh', 16)}<span class="ro-l-ptip">Restart</span></button><button data-qa="power" aria-label="Shut down">${RO.icon('power', 16)}<span class="ro-l-ptip">Shut down</span></button></div>
          </div>
          <div class="ro-l-confirm" hidden></div>
        </div>`;
      const i = inp();
      i.addEventListener('input', () => { ST.sel = 0; layout(); renderBody(); });
      i.addEventListener('keydown', onKey);
      $('.ro-l-dim', L).addEventListener('pointerdown', () => RO.pop.close('launcher'));
      $('.ro-l-panel', L).addEventListener('click', onClick);
      $('.ro-l-panel', L).addEventListener('pointerdown', onDragStart);
      $('.ro-l-grip', L).addEventListener('dblclick', () => { savePos(null); layout(); inp().focus(); });
    }

    // ---- geometry (Launcher.qml placement)
    function geo() {
      const W = desk.clientWidth || innerWidth, H = desk.clientHeight || innerHeight;
      const fullW = Math.min(980, W - 40), fullH = Math.min(620, H - 110), compactW = Math.min(680, W - 40), barH = 64, homeY = H - 80 - fullH;
      const pos = ST.dragging ? null : loadPos();
      const barX = ST.dragging ? ST.dx : pos ? R.clamp(pos.x * (W - compactW), 8, W - compactW - 8) : (W - compactW) / 2;
      const barY = ST.dragging ? ST.dy : pos ? R.clamp(pos.y * (H - barH), 8, H - barH - 12) : homeY;
      return { W, H, fullW, fullH, compactW, barH, homeY, barX, barY };
    }
    function layout() {
      const p = $('.ro-l-panel', L); if (!p) return;
      const g = geo(), q = inp().value.trim(), typing = q.length > 0;
      ST.items = typing ? search(q) : [];
      const full = ST.full, maxRows = Math.floor((470 - g.barH - 12) / 54);
      const flip = !full && g.barY + 470 > g.H - 12;
      const w = full ? g.fullW : g.compactW;
      const h = full ? g.fullH : typing ? g.barH + 12 + Math.min(maxRows, Math.max(1, ST.items.length)) * 54 : g.barH;
      const x = Math.round(full ? (g.W - w) / 2 : g.barX), y = Math.round(full ? g.homeY : flip ? g.barY + g.barH - h : g.barY);
      Object.assign(p.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      p.style.setProperty('--ro-cut', (full ? 26 : 16) + 'px');
      p.classList.toggle('full', full); p.classList.toggle('bar', !full); p.classList.toggle('typing', typing); p.classList.toggle('flip', flip);
      L.classList.toggle('ro-l-isfull', full);
      $('.ro-l-hint kbd', L).textContent = full ? 'Esc' : 'Win';
      ST.flip = flip; ST.typing = typing;
      // middle column grid size
      if (full) {
        const mw = w - 200 - 230 - 20, cols = Math.max(3, Math.floor(mw / 108));
        ST.cols = cols; $('.ro-l-grid', L).style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      }
    }

    // ---- body: grid, results, side column
    function gridApps() { return SORTED.filter((a) => inCat(a, ST.cat)); }
    function renderBody() {
      const full = ST.full, typing = ST.typing;
      L.querySelectorAll('[data-cat]').forEach((b) => b.classList.toggle('on', b.dataset.cat === ST.cat && !typing));
      const grid = $('.ro-l-grid', L), list = $('.ro-l-list', L), none = $('.ro-l-none', L), empty = $('.ro-l-empty', L);
      grid.hidden = !full || typing; list.hidden = !typing; empty.hidden = true; none.hidden = true;
      if (full && !typing) {
        const apps = gridApps();
        grid.innerHTML = apps.map((a, i) => `<button class="ro-l-app ${ST.kbNav && i === ST.gridSel ? 'kb' : ''}" data-app="${a.id}"><span class="ro-l-keybox">${appIcon(a.ic, 32)}</span><b>${esc(a.name)}</b></button>`).join('');
        empty.hidden = apps.length > 0;
      }
      if (typing) renderResults();
      if (full) {
        const u = R.state.user || { full: 'Len', name: 'len' }, nm = u.full || u.name;
        $('.ro-l-av', L).textContent = nm.charAt(0).toUpperCase();
        $('.ro-l-user b', L).textContent = nm; $('.ro-l-user small', L).textContent = RO.ENVS[RO.env].name + ' mode';
        renderRecent();
      }
    }
    const KIND = { app: 'app', setting: 'setting', file: 'file', calc: 'calc', run: 'command', web: 'web', hint: 'shortcut', snippet: 'text', convert: 'convert' };
    function renderResults() {
      const rows = $('.ro-l-rows', L), items = ST.items, none = $('.ro-l-none', L);
      rows.innerHTML = items.map((r, i) => `<button class="ro-l-res k-${r.kind}" data-i="${i}" style="--i:${Math.min(i, 8)}"><span class="ro-l-rico">${r.ai ? appIcon(r.ai, 24) : RO.icon(r.icon, 18)}</span>
        <span class="ro-l-rtxt"><b>${esc(r.title)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><em class="ro-l-kind">${KIND[r.kind] || r.kind}</em></button>`).join('');
      none.hidden = items.length > 0; none.textContent = 'Nothing found for “' + inp().value.trim() + '”';
      moveSel();
    }
    function moveSel() {
      const rows = L.querySelectorAll('.ro-l-res'), hl = $('.ro-l-hl', L);
      rows.forEach((b, i) => { b.classList.toggle('sel', i === ST.sel); b.querySelector('.ro-l-kind').textContent = i === ST.sel ? '↵' : (KIND[ST.items[i].kind] || ST.items[i].kind); });
      hl.hidden = !rows.length;
      if (rows[ST.sel]) {
        hl.style.transform = `translateY(${rows[ST.sel].offsetTop}px)`;
        rows[ST.sel].scrollIntoView({ block: 'nearest' });
      }
    }
    // Recent files (~/.local/share/recently-used.xbel on RIVEN): files that exist in the preview home + what you opened here
    const recent = ['/home/len/Documents/notes.md', '/home/len/Documents/threat-model.md', '/home/len/Desktop/Welcome to RIVEN.md', '/home/len/Pictures/Wallpapers', '/home/len/Documents/budget-2027.ods'];
    function renderRecent() {
      const list = recent.filter((p) => R.fs.get(p)).slice(0, 6);
      $('.ro-l-recent', L).innerHTML = list.length ? list.map((p) => { const dir = !/\.[A-Za-z0-9]{1,5}$/.test(p); return `<button data-path="${esc(p)}">${RO.icon(dir ? 'folder' : 'filetext', 15)}<span>${esc(R.fs.base(p))}</span></button>`; }).join('')
        : '<p class="ro-l-norecent">Files you open show up here.</p>';
    }
    function opened(path) { const i = recent.indexOf(path); if (i >= 0) recent.splice(i, 1); recent.unshift(path); }

    // ---- search (Launcher.qml results: add-ons, run, calc, apps (Apps.search), Control Center pages, files)
    const PAGES = [
      ['wifi wi-fi wireless network internet', 'Wi-Fi & network', 'network', 'wifi'], ['bluetooth devices pair', 'Bluetooth', 'bluetooth', 'bluetooth'],
      ['display screen resolution scale refresh monitor hdr', 'Display', 'display', 'display'], ['sound audio volume speaker microphone output', 'Sound', 'sound', 'volume'],
      ['appearance theme accent color colour wallpaper effects blur transparency animation dock', 'Appearance & effects', 'appearance', 'palette'],
      ['power battery profile performance sleep', 'Power', 'power', 'battery'], ['task manager processes kill cpu memory', 'Task Manager', 'processes', 'gauge'],
      ['system about hardware info specs', 'System information', 'system', 'cpu'], ['storage disk drive space', 'Storage', 'storage', 'disk'],
      ['startup services autostart', 'Startup & services', 'services', 'sliders'], ['environment work gaming developer creator cyber mode', 'Desktop environments', 'environments', 'tile'],
      ['backup restore snapshot rollback recovery undo', 'Backup & recovery', 'recovery', 'refresh'],
    ];
    function appSearch(q, limit) {
      q = q.toLowerCase(); const scored = [];
      SORTED.forEach((e) => {
        const n = e.name.toLowerCase(), words = n.split(' ').filter(Boolean); let s = 0;
        if (n === q) s = 100; else if (n.startsWith(q)) s = 80;
        else if (words.some((w) => w.startsWith(q))) s = 60; else if (n.includes(q)) s = 45;
        else if (e.gen.toLowerCase().includes(q)) s = 35; else if (e.kw.split(' ').some((k) => k.startsWith(q))) s = 30;
        else if (e.com.toLowerCase().includes(q)) s = 15; else if (e.cats.some((c) => c.toLowerCase() === q)) s = 12; else if (e.id.toLowerCase().includes(q)) s = 10;
        if (s) scored.push([s, e]);
      });
      return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1]);
    }
    function search(q) {
      const out = extras(q);
      if (q.startsWith('!') || (q.startsWith(':') && out.length)) return out;
      if (q.startsWith('>') && q.length > 1) out.push({ kind: 'run', title: 'Run in terminal', sub: q.slice(1).trim(), icon: 'terminal', ai: 'term' });
      const c = R.calc(q.replace(/,/g, '.')); if (c != null) out.push({ kind: 'calc', title: '= ' + c, sub: 'Enter copies the result', icon: 'plus', ai: 'calc', value: String(c) });
      appSearch(q, 8).forEach((a) => out.push({ kind: 'app', title: a.name, sub: a.gen || a.com, ai: a.ic, entry: a }));
      const ql = q.toLowerCase();
      PAGES.forEach(([k, t, p, ic]) => { if (t.toLowerCase().includes(ql) || k.includes(ql)) out.push({ kind: 'setting', title: t, sub: 'Control Center', icon: ic, page: p }); });
      if (!q.startsWith('>') && q.length >= 2) {
        let n = 0;
        R.fs.walk((it) => { if (n < 8 && it.name.toLowerCase().includes(ql)) { n++; const dir = it.node.type === 'dir'; out.push({ kind: 'file', title: it.name, sub: it.path.replace(R.fs.home, '~').replace(/\/[^/]*$/, '') || '~', icon: dir ? 'folder' : R.kindIcon(R.fs.kind(it.name, it.node)), path: it.path }); } });
      }
      return out;
    }
    // src/launcherextras.cpp: !search shortcuts, :text shortcuts, unit conversion
    const BANGS = { g: ['Google', 'https://www.google.com/search?q='], ddg: ['DuckDuckGo', 'https://duckduckgo.com/?q='], w: ['Wikipedia', 'https://en.wikipedia.org/w/index.php?search='], wd: ['Wiktionary', 'https://en.wiktionary.org/w/index.php?search='],
      yt: ['YouTube', 'https://www.youtube.com/results?search_query='], gh: ['GitHub', 'https://github.com/search?q='], aw: ['ArchWiki', 'https://wiki.archlinux.org/index.php?search='], deb: ['Debian packages', 'https://packages.debian.org/search?keywords='],
      r: ['Reddit', 'https://www.reddit.com/search/?q='], so: ['Stack Overflow', 'https://stackoverflow.com/search?q='], osm: ['OpenStreetMap', 'https://www.openstreetmap.org/search?query='], maps: ['Google Maps', 'https://www.google.com/maps/search/'],
      a: ['Amazon', 'https://www.amazon.com/s?k='], imdb: ['IMDb', 'https://www.imdb.com/find?q='], wa: ['Wolfram|Alpha', 'https://www.wolframalpha.com/input?i='], mdn: ['MDN', 'https://developer.mozilla.org/en-US/search?q='], proton: ['ProtonDB', 'https://www.protondb.com/search?q='] };
    const p2 = (n) => String(n).padStart(2, '0');
    const SNIPS = [['shrug', '¯\\_(ツ)_/¯'], ['tableflip', '(╯°□°)╯︵ ┻━┻'], ['unflip', '┬─┬ノ( º _ ºノ)'], ['lenny', '( ͡° ͜ʖ ͡°)'], ['disapprove', 'ಠ_ಠ'], ['happy', '(◕‿◕)'], ['bear', 'ʕ•ᴥ•ʔ'], ['sparkles', '✨'], ['heart', '❤️'], ['fire', '🔥'],
      ['thumbsup', '👍'], ['tada', '🎉'], ['rocket', '🚀'], ['check', '✅'], ['cross', '❌'], ['warning', '⚠️'], ['coffee', '☕'], ['raven', '🐦‍⬛'], ['arrow', '→'], ['date', '{date}'], ['time', '{time}'], ['datetime', '{datetime}'], ['week', '{week}'], ['uuid', '{uuid}'], ['user', '{user}'], ['hostname', '{hostname}']];
    function expand(v) {
      const d = new Date(), date = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, time = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
      const wk = (() => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); })();
      return v.replace('{date}', date).replace('{time}', time).replace('{datetime}', date + ' ' + time).replace('{week}', 'W' + wk)
        .replace('{uuid}', 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }))
        .replace('{user}', (R.state.user && R.state.user.name) || 'len').replace('{hostname}', R.state.host || 'riven');
    }
    const UNITS = { m: ['length', 1], km: ['length', 1000], cm: ['length', 0.01], mm: ['length', 0.001], mi: ['length', 1609.344], yd: ['length', 0.9144], ft: ['length', 0.3048], in: ['length', 0.0254], nmi: ['length', 1852],
      kg: ['mass', 1], g: ['mass', 0.001], mg: ['mass', 1e-6], t: ['mass', 1000], lb: ['mass', 0.45359237], oz: ['mass', 0.028349523125], st: ['mass', 6.35029318],
      s: ['time', 1], ms: ['time', 0.001], min: ['time', 60], h: ['time', 3600], d: ['time', 86400], wk: ['time', 604800], y: ['time', 31557600],
      b: ['data', 1], kb: ['data', 1e3], mb: ['data', 1e6], gb: ['data', 1e9], tb: ['data', 1e12], kib: ['data', 1024], mib: ['data', 1048576], gib: ['data', 1073741824], tib: ['data', 1099511627776], bit: ['data', 0.125],
      kmh: ['speed', 1 / 3.6], mph: ['speed', 0.44704], 'm/s': ['speed', 1], kn: ['speed', 0.514444],
      m2: ['area', 1], km2: ['area', 1e6], ha: ['area', 1e4], acre: ['area', 4046.8564224], ft2: ['area', 0.09290304],
      l: ['volume', 1], ml: ['volume', 0.001], m3: ['volume', 1000], gal: ['volume', 3.785411784], qt: ['volume', 0.946352946], pt: ['volume', 0.473176473], cup: ['volume', 0.2365882365], floz: ['volume', 0.0295735295625],
      j: ['energy', 1], kj: ['energy', 1000], cal: ['energy', 4.184], kcal: ['energy', 4184], wh: ['energy', 3600], kwh: ['energy', 3.6e6],
      pa: ['pressure', 1], kpa: ['pressure', 1000], bar: ['pressure', 1e5], psi: ['pressure', 6894.757293168], atm: ['pressure', 101325], c: ['temp', 0], f: ['temp', 0], k: ['temp', 0] };
    const ALIAS = { meter: 'm', meters: 'm', metre: 'm', miles: 'mi', mile: 'mi', feet: 'ft', foot: 'ft', inch: 'in', inches: 'in', lbs: 'lb', pound: 'lb', pounds: 'lb', kilo: 'kg', kilos: 'kg', sec: 's', hour: 'h', hours: 'h', hr: 'h', day: 'd', days: 'd',
      week: 'wk', weeks: 'wk', year: 'y', years: 'y', 'km/h': 'kmh', kph: 'kmh', knots: 'kn', liter: 'l', litre: 'l', liters: 'l', gallon: 'gal', gallons: 'gal', '°c': 'c', '°f': 'f', celsius: 'c', fahrenheit: 'f', kelvin: 'k', bytes: 'b',
      'm²': 'm2', 'km²': 'km2', 'm³': 'm3', acres: 'acre', cups: 'cup', ounce: 'oz', ounces: 'oz', tonne: 't', tonnes: 't' };
    const canon = (u) => { u = u.toLowerCase().replace(/\./g, ''); return ALIAS[u] || u; };
    const fmt = (v) => { const a = Math.abs(v); if (a !== 0 && (a >= 1e12 || a < 1e-6)) return v.toExponential(4).replace(/\.?0+e/, 'e'); return String(+v.toPrecision(8)); };
    function convert(v, from, to) {
      const fa = canon(from), ta = canon(to), a = UNITS[fa], b = UNITS[ta];
      if (!a || !b || a[0] !== b[0] || fa === ta) return null;
      if (a[0] === 'temp') { const c = fa === 'c' ? v : fa === 'f' ? (v - 32) * 5 / 9 : v - 273.15; return [ta === 'c' ? c : ta === 'f' ? c * 9 / 5 + 32 : c + 273.15, ta === 'c' ? '°C' : ta === 'f' ? '°F' : 'K']; }
      return [v * a[1] / b[1], ta];
    }
    function extras(q) {
      const out = [];
      if (q.startsWith('!')) {
        const trig = q.slice(1).split(' ')[0].toLowerCase(), rest = q.includes(' ') ? q.slice(q.indexOf(' ') + 1).trim() : '', b = BANGS[trig];
        if (b) { const host = new URL(b[1]).host; out.push({ kind: 'web', title: rest ? `Search ${b[0]} for “${rest}”` : 'Open ' + b[0], sub: '!' + trig + ' · ' + host, icon: 'browser', ai: 'wolf', url: rest ? b[1] + encodeURIComponent(rest) : 'https://' + host }); }
        else if (!rest && trig) Object.keys(BANGS).filter((k) => k.startsWith(trig) && k.length <= trig.length + 3).slice(0, 6).forEach((k) => out.push({ kind: 'hint', title: '!' + k, sub: BANGS[k][0], icon: 'browser', ai: 'wolf', value: '!' + k + ' ' }));
        return out;
      }
      if (q.startsWith(':') && q.length > 1) {
        const key = q.slice(1).toLowerCase();
        SNIPS.filter(([k]) => k.startsWith(key)).slice(0, 8).forEach(([k, v]) => { const val = expand(v); out.push({ kind: 'snippet', title: val.slice(0, 80), sub: ':' + k + ' · Enter copies it', icon: 'copy', value: val }); });
        return out;
      }
      const m = q.match(/^(-?[\d.,]+)\s*([^\s\d]+)\s+(?:in|to|=)\s+(\S+)$/i);
      if (m) { const v = parseFloat(m[1].replace(',', '.')), r = convert(v, m[2], m[3]); if (r) out.push({ kind: 'convert', title: fmt(r[0]) + ' ' + r[1], sub: m[1] + ' ' + m[2] + ' · Enter copies it', icon: 'refresh', ai: 'calc', value: fmt(r[0]) }); }
      return out;
    }
    function copy(text) { try { navigator.clipboard.writeText(text).catch(() => {}); } catch (e) { /* no clipboard */ } }
    function activate(r) {
      if (!r) return;
      if (r.kind === 'hint') { inp().value = r.value; ST.sel = 0; layout(); renderBody(); inp().focus(); return; }
      RO.pop.close('launcher');
      if (r.kind === 'app') openEntry(r.entry);
      else if (r.kind === 'setting') R.wm.open('control', { args: { page: r.page } });
      else if (r.kind === 'file') { opened(r.path); R.openPath(r.path); }
      else if (r.kind === 'calc' || r.kind === 'snippet' || r.kind === 'convert') copy(r.value);
      else if (r.kind === 'web') R.sim('LibreWolf would open ' + r.url);
      else if (r.kind === 'run') R.wm.open('terminal', { forceNew: true, args: { run: r.sub } });
    }
    function openEntry(e) {
      if (e.act === 'screenshot') return screenshot();
      if (e.app && R.apps[e.app]) return launch(e.app, e.forceNew && R.wm.wins.some((w) => w.appId === e.app) ? { forceNew: true } : {});
      R.sim(e.name + ' is not part of the preview.');
    }
    function screenshot() { desk.classList.add('ro-flash'); setTimeout(() => desk.classList.remove('ro-flash'), 300); R.notify({ app: 'Snipping Tool', icon: 'camera', title: 'Screenshot taken', body: 'Saved to ~/Pictures/Screenshots.' }); }

    // ---- input
    function onClick(e) {
      const conf = e.target.closest('[data-ci]'); if (conf) { const it = ST.confirm[+conf.dataset.ci]; hideConfirm(); it.action(); return; }
      if (!e.target.closest('.ro-l-confirm')) hideConfirm();
      if (e.target.closest('.ro-l-hint kbd')) { if (ST.full) RO.pop.close('launcher'); else setFull(true); return; }
      const c = e.target.closest('[data-cat]'); if (c) { inp().value = ''; ST.cat = c.dataset.cat; ST.gridSel = 0; layout(); renderBody(); inp().focus(); return; }
      const a = e.target.closest('[data-app]'); if (a) { const en = CAT.find((x) => x.id === a.dataset.app); RO.pop.close('launcher'); openEntry(en); return; }
      const r = e.target.closest('[data-i]'); if (r) { activate(ST.items[+r.dataset.i]); return; }
      const p = e.target.closest('[data-path]'); if (p) { RO.pop.close('launcher'); opened(p.dataset.path); R.openPath(p.dataset.path); return; }
      const qa = e.target.closest('[data-qa]'); if (qa) quick(qa.dataset.qa, qa);
    }
    function quick(k, btn) {
      if (k === 'restart' || k === 'power') return askConfirm(k === 'restart' ? 'Restart now' : 'Shut down now', k === 'restart' ? 'refresh' : 'power', btn);
      RO.pop.close('launcher');
      if (k === 'screenshot') screenshot();
      else if (k === 'lock') RO.lock();
      else if (k === 'personalize') R.wm.open('control', { args: { page: 'appearance' } });
      else if (k === 'sleep') R.sim('Sleep is not part of the preview.');
    }
    // Restart and shut down ask once more (Launcher.qml confirmMenu)
    function askConfirm(label, ic, btn) {
      const c = $('.ro-l-confirm', L), pr = $('.ro-l-panel', L).getBoundingClientRect(), br = btn.getBoundingClientRect();
      ST.confirm = [{ text: label, icon: ic, danger: true, action: () => R.sim(label.replace(' now', '') + ' is not part of the preview.') },
        { text: 'Sign out', icon: 'left', action: () => { RO.pop.close('launcher'); RO.lock(); } }, { text: 'Cancel', icon: 'close', action: () => {} }];
      c.innerHTML = ST.confirm.map((it, i) => `<button data-ci="${i}" class="${it.danger ? 'danger' : ''}"><span class="ro-dm-ico">${RO.icon(it.icon, 16)}</span><span class="ro-dm-txt"><b>${it.text}</b></span></button>`).join('');
      c.hidden = false;
      c.style.left = R.clamp(br.left + br.width / 2 - pr.left - 124, 8, pr.width - 256) + 'px';
      c.style.bottom = (pr.bottom - br.top + 10) + 'px';
      requestAnimationFrame(() => c.classList.add('on'));
    }
    function hideConfirm() { const c = $('.ro-l-confirm', L); if (c && !c.hidden) { c.classList.remove('on'); c.hidden = true; } }

    function onKey(e) {
      let key = e.key;
      if (ST.flip && ST.typing) key = key === 'ArrowUp' ? 'ArrowDown' : key === 'ArrowDown' ? 'ArrowUp' : key;   // the list runs upwards: arrows follow what you see
      if (key === 'Escape') { e.preventDefault(); RO.pop.close('launcher'); return; }
      if (ST.typing) {
        const n = ST.items.length;
        if (key === 'ArrowDown') ST.sel = Math.min(ST.sel + 1, n - 1);
        else if (key === 'ArrowUp') ST.sel = Math.max(0, ST.sel - 1);
        else if (key === 'PageDown') ST.sel = Math.min(ST.sel + 5, n - 1);
        else if (key === 'PageUp') ST.sel = Math.max(0, ST.sel - 5);
        else if (key === 'Enter') { if (n) activate(ST.items[ST.sel]); }
        else return;
        e.preventDefault(); if (key !== 'Enter') moveSel(); return;
      }
      if (!ST.full) return;
      const apps = gridApps(), n = apps.length, cols = ST.cols || 4;
      if (key === 'Tab') {
        const ids = ['all', 'riven', 'everyday', 'system'], i = ids.indexOf(ST.cat);
        ST.cat = ids[(i + (e.shiftKey ? -1 : 1) + ids.length) % ids.length]; ST.gridSel = 0; renderBody();
      } else if (/^Arrow/.test(key)) {
        if (!n) return;
        if (!ST.kbNav) ST.kbNav = true;
        else if (key === 'ArrowRight') ST.gridSel = Math.min(n - 1, ST.gridSel + 1);
        else if (key === 'ArrowLeft') ST.gridSel = Math.max(0, ST.gridSel - 1);
        else if (key === 'ArrowDown') ST.gridSel = Math.min(n - 1, ST.gridSel + cols);
        else ST.gridSel = Math.max(0, ST.gridSel - cols);
        L.querySelectorAll('.ro-l-app').forEach((b, i) => b.classList.toggle('kb', i === ST.gridSel));
        const cur = L.querySelectorAll('.ro-l-app')[ST.gridSel]; if (cur) cur.scrollIntoView({ block: 'nearest' });
      } else if (key === 'Enter') { if (n) { RO.pop.close('launcher'); openEntry(apps[Math.min(ST.gridSel, n - 1)]); } }
      else return;
      e.preventDefault();
    }

    // ---- drag the search bar by its frame or grip (Settings.searchPos); double-click the grip: back to the centre
    function onDragStart(e) {
      if (ST.full || e.button !== 0 || e.target.closest('input, .ro-l-res, .ro-l-hint kbd, .ro-l-list, .ro-l-confirm')) return;
      const g = geo(), p = $('.ro-l-panel', L), sx = e.clientX, sy = e.clientY;
      let moved = false;
      const ox = sx - g.barX, oy = sy - g.barY;
      const mv = (ev) => {
        if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 4) return;
        if (!moved) { moved = true; ST.dragging = true; p.classList.add('drag'); }
        ST.dx = R.clamp(ev.clientX - ox, 8, g.W - g.compactW - 8); ST.dy = R.clamp(ev.clientY - oy, 8, g.H - g.barH - 12);
        layout();
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        if (moved) { savePos({ x: ST.dx / Math.max(1, g.W - g.compactW), y: ST.dy / Math.max(1, g.H - g.barH) }); ST.dragging = false; p.classList.remove('drag'); layout(); renderBody(); }
        inp().focus();
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
      e.preventDefault();
    }
  });
})();
