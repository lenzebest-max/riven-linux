// RIVEN Add-on Center catalog generator.
//   node desktop/addons/build-catalog.mjs [kagi-bangs.json] [sources folder: konsole/ + gemoji.json]
// Writes desktop/rootfs/usr/share/riven/addons/{catalog.json,bangs.json,snippets.json} and the generated
// Konsole colour schemes to desktop/rootfs/usr/share/konsole/. Every entry names an apply type that
// /usr/lib/riven/riven-addons (or RIVEN Shell) implements; nothing here is decoration.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', 'rootfs', 'usr', 'share');
const outDir = path.join(root, 'riven', 'addons');
const konsoleDir = path.join(root, 'konsole');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(konsoleDir, { recursive: true });

const items = [];
const add = (category, id, name, desc, type, params = {}, extra = {}) =>
  items.push({ id, category, name, desc, type, params, default: false, ...extra });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------------------------------------------------------------- 1. window effects (KWin plugins)
const effects = [
  ['wobblywindows', 'Wobbly windows', 'Windows wobble like jelly while you drag them.'],
  ['magiclamp', 'Magic lamp minimise', 'Windows pour into the dock like a genie.', 'minimize', true],
  ['squash', 'Squash minimise', 'Windows squash down into the dock.', 'minimize'],
  ['glide', 'Glide open', 'New windows glide in, tilting slightly.', 'open'],
  ['scale', 'Scale open', 'New windows grow from slightly smaller.', 'open', true],
  ['fade', 'Fade open', 'New windows fade in.', 'open'],
  ['sheet', 'Sheet dialogs', 'Dialogs slide down from their parent window like a sheet.'],
  ['fallapart', 'Fall apart', 'Closed windows break into pieces.'],
  ['blur', 'Blur behind glass', 'Panels and menus blur what is behind them.', null, true],
  ['contrast', 'Contrast behind glass', 'Keeps text on glass panels readable.', null, true],
  ['translucency', 'See-through while moving', 'Windows turn translucent while you move them.'],
  ['dimscreen', 'Dim for admin prompts', 'Darkens the screen when a password is asked.', null, true],
  ['diminactive', 'Dim inactive windows', 'Windows you are not using are slightly darker.'],
  ['slidingpopups', 'Sliding pop-ups', 'Pop-ups slide in from the edge they belong to.'],
  ['fadingpopups', 'Fading pop-ups', 'Menus and tooltips fade in and out.'],
  ['snaphelper', 'Snap guides', 'Shows the screen centre while you move a window.'],
  ['trackmouse', 'Find the pointer (Meta+Ctrl)', 'Hold Meta+Ctrl to show rings around the pointer.'],
  ['mouseclick', 'Show clicks', 'Draws a ring at every click: good for screen recordings.'],
  ['mousemark', 'Draw on screen', 'Hold Meta+Shift and drag to draw on top of everything.'],
  ['magnifier', 'Magnifier', 'Meta+= magnifies the area around the pointer.'],
  ['zoom', 'Zoom', 'Meta+Plus zooms the whole screen.', null, true],
  ['thumbnailaside', 'Thumbnail aside', 'Keep a live thumbnail of a window at the screen edge.'],
  ['windowaperture', 'Window aperture', 'Show Desktop moves windows to the corners.'],
  ['startupfeedback', 'Launch feedback', 'A bouncing icon follows the pointer while an app starts.', null, true],
  ['hidecursor', 'Hide idle pointer', 'The pointer hides while you type.'],
  ['touchpoints', 'Show touches', 'Shows where you touch a touchscreen.'],
  ['shakecursor', 'Shake to find the pointer', 'Shake the mouse and the pointer grows.', null, true],
  ['colorblindnesscorrection', 'Colour-blindness correction', 'Shifts colours for protanopia, deuteranopia or tritanopia.'],
];
for (const [plugin, name, desc, group, def] of effects)
  add('Window effects', 'kwin-' + plugin, name, desc, 'kwinEffect', { plugin }, { default: !!def, ...(group ? { group: 'kwin-' + group, exclusive: true } : {}) });

// ---------------------------------------------------------------- 2. window behaviour (kwinrc)
const kw = (id, name, desc, group, key, on, off, extra = {}) =>
  add('Window behaviour', 'kwin-opt-' + id, name, desc, 'kconfig', { file: 'kwinrc', group, key, on, off, reload: 'kwin' }, extra);
for (const [v, n, d] of [['ClickToFocus', 'Click to focus', 'A window gets the keyboard when you click it.'],
                         ['FocusFollowsMouse', 'Focus follows the mouse', 'The window under the pointer gets the keyboard.'],
                         ['FocusUnderMouse', 'Focus strictly under the mouse', 'Always the window under the pointer, even over the desktop.']])
  kw('focus-' + slug(v), n, d, 'Windows', 'FocusPolicy', v, 'ClickToFocus', { group: 'kwin-focus', exclusive: true, default: v === 'ClickToFocus' });
kw('autoraise', 'Raise on hover', 'Windows come to the front when the pointer rests on them.', 'Windows', 'AutoRaise', 'true', 'false');
kw('edge-maximize', 'Drag to top to maximise', 'Drop a window on the top edge to maximise it.', 'Windows', 'ElectricBorderMaximize', 'true', 'false', { default: true });
kw('edge-tiling', 'Drag to sides to tile', 'Drop a window on a side to fill half the screen.', 'Windows', 'ElectricBorderTiling', 'true', 'false', { default: true });
kw('border-snap', 'Magnetic screen edges', 'Windows snap to the screen edges.', 'Windows', 'BorderSnapZone', '16', '0', { default: true });
kw('window-snap', 'Magnetic window edges', 'Windows snap to each other.', 'Windows', 'WindowSnapZone', '16', '0', { default: true });
kw('center-snap', 'Magnetic centre', 'Windows snap to the middle of the screen.', 'Windows', 'CenterSnapZone', '24', '0');
kw('rollover', 'Wrap around desktops', 'Going past the last desktop brings you to the first.', 'Windows', 'RollOverDesktops', 'true', 'false');
kw('separate-focus', 'Separate focus per screen', 'Each screen keeps its own active window.', 'Windows', 'SeparateScreenFocus', 'true', 'false');
kw('allow-tearing', 'Allow tearing in games', 'Lowest input lag for full-screen games (may tear).', 'Compositing', 'AllowTearing', 'true', 'false');
for (const [v, n] of [['Maximize', 'Double-click title: maximise'], ['Minimize', 'Double-click title: minimise'], ['Shade', 'Double-click title: roll up']])
  kw('dblclick-' + slug(v), n, 'What a double-click on a title bar does.', 'Windows', 'TitlebarDoubleClickCommand', v, 'Maximize', { group: 'kwin-dbl', exclusive: true, default: v === 'Maximize' });
for (const n of [1, 2, 3, 4, 6, 9])
  kw('desktops-' + n, `${n} virtual desktop${n > 1 ? 's' : ''}`, 'How many desktops Overview and Super+Ctrl+arrows switch between.', 'Desktops', 'Number', String(n), '1',
     { group: 'kwin-desktops', exclusive: true, default: n === 1 });
kw('desktop-rows-2', 'Desktops in two rows', 'Arrange virtual desktops in a grid of two rows.', 'Desktops', 'Rows', '2', '1');
for (const [v, n] of [['thumbnail_grid', 'Alt+Tab: thumbnail grid'], ['big_icons', 'Alt+Tab: big icons'], ['compact', 'Alt+Tab: compact list']])
  kw('tabbox-' + slug(v), n, 'How the window switcher looks.', 'TabBox', 'LayoutName', v, 'thumbnail_grid', { group: 'kwin-tabbox', exclusive: true, default: v === 'thumbnail_grid' });
kw('tabbox-desktop-only', 'Alt+Tab: this desktop only', 'Only switch between windows on the current desktop.', 'TabBox', 'DesktopMode', '1', '0', { default: true });
kw('buttons-left', 'Window buttons on the left', 'Close, minimise and maximise on the left, like a Mac.', 'org.kde.kdecoration2', 'ButtonsOnLeft', 'XIA', 'M', {});
for (const [v, n] of [['Tiny', 'Thin window borders'], ['Normal', 'Normal window borders'], ['Large', 'Wide window borders (easy to grab)']])
  kw('border-' + slug(v), n, 'Width of the window frame.', 'org.kde.kdecoration2', 'BorderSize', v, 'Normal', { group: 'kwin-border', exclusive: true, default: v === 'Normal' });
// hot corners: every corner can do one thing
const corners = [['TopLeft', 'Top-left', 7], ['TopRight', 'Top-right', 1], ['BottomLeft', 'Bottom-left', 5], ['BottomRight', 'Bottom-right', 3]];
for (const [key, label, idx] of corners) {
  for (const [act, an] of [['ShowDesktop', 'shows the desktop'], ['LockScreen', 'locks the screen'], ['None', 'does nothing']])
    kw(`corner-${slug(key)}-${slug(act)}`, `${label} corner ${an}`, 'Push the pointer into this corner.', 'ElectricBorders', key, act, 'None',
       { group: 'corner-' + slug(key), exclusive: true, default: act === 'None' && key !== 'TopLeft' });
  add('Window behaviour', `kwin-opt-corner-${slug(key)}-overview`, `${label} corner opens Overview`, 'Push the pointer into this corner to see all windows.',
      'kconfig', { file: 'kwinrc', group: 'Effect-overview', key: 'BorderActivate', on: String(idx), off: '9', reload: 'kwin' },
      { group: 'corner-' + slug(key), exclusive: true, default: key === 'TopLeft' });
}

// ---------------------------------------------------------------- 3. KDE apps and input
const kc = (cat, id, name, desc, file, group, key, on, off, extra = {}) => add(cat, id, name, desc, 'kconfig', { file, group, key, on, off, reload: extra.reload || 'none' }, extra);
kc('Files and apps', 'kde-single-click', 'Open files with one click', 'Single-click opens files and folders.', 'kdeglobals', 'KDE', 'SingleClick', 'true', 'false');
for (const [v, n] of [['0.5', 'Fast animations'], ['1', 'Normal animation speed'], ['2', 'Slow, smooth animations']])
  kc('Desktop and dock', 'kde-anim-' + slug(v), n, 'Speed of window and app animations.', 'kdeglobals', 'KDE', 'AnimationDurationFactor', v, '1',
     { group: 'anim-speed', exclusive: true, default: v === '1', reload: 'kwin' });
const dolphin = [['ShowFullPath', 'Files: show the full path', 'The location bar shows /home/you/... instead of buttons.'],
  ['BrowseThroughArchives', 'Files: open zip files like folders', 'Browse inside .zip and .tar files without extracting.'],
  ['ConfirmClosingMultipleTabs', 'Files: ask before closing tabs', 'Ask before closing a window with several tabs.'],
  ['OpenExternallyCalledFolderInNewTab', 'Files: new folders open as tabs', 'Folders opened from other apps open in a new tab.'],
  ['ShowZoomSlider', 'Files: zoom slider', 'A slider in the status bar for icon size.'],
  ['RememberOpenedTabs', 'Files: remember tabs', 'Files reopens the tabs you had last time.'],
  ['ShowSpaceInfo', 'Files: free space bar', 'Shows how much space is left on the drive.'],
  ['ShowSelectionToggle', 'Files: selection checkmarks', 'A checkmark on each file for selecting with the mouse.']];
for (const [key, n, d] of dolphin) kc('Files and apps', 'dolphin-' + slug(key), n, d, 'dolphinrc', 'General', key, 'true', 'false');
kc('Files and apps', 'konsole-tabs-bottom', 'Terminal: tabs at the bottom', 'Terminal tabs sit below the text.', 'konsolerc', 'TabBar', 'TabBarPosition', 'Bottom', 'Top');
kc('Files and apps', 'konsole-no-menubar', 'Terminal: no menu bar', 'More room for text; menus stay in the right-click menu.', 'konsolerc', 'MainWindow', 'MenuBar', 'Disabled', 'Enabled', { default: true });
for (const s of [24, 32, 48, 64])
  kc('Input', 'cursor-size-' + s, `Pointer size: ${s} px`, 'Size of the mouse pointer.', 'kcminputrc', 'Mouse', 'cursorSize', String(s), '32',
     { group: 'cursor-size', exclusive: true, default: s === 32, reload: 'kwin' });
for (const [d, r, n] of [['200', '50', 'Fast key repeat'], ['600', '25', 'Normal key repeat'], ['800', '15', 'Slow key repeat']]) {
  add('Input', 'keyrepeat-' + slug(n), n, 'How fast a held key repeats.', 'kconfigMulti',
      { file: 'kcminputrc', group: 'Keyboard', values: { RepeatDelay: d, RepeatRate: r }, reload: 'kwin' }, { group: 'keyrepeat', exclusive: true, default: d === '600' });
}
kc('Input', 'numlock-on', 'Num Lock on at login', 'The number pad works right away.', 'kcminputrc', 'Keyboard', 'NumLock', '0', '2', { reload: 'kwin' });
for (const [opt, n, d] of [['caps:escape', 'Caps Lock is Escape', 'For Vim users and fewer accidental CAPS.'],
  ['caps:ctrl_modifier', 'Caps Lock is Ctrl', 'An easier-to-reach Ctrl key.'], ['compose:ralt', 'Right Alt is Compose', 'Type é, ñ, € with Compose sequences.'],
  ['grp:alt_shift_toggle', 'Alt+Shift switches layout', 'Switch keyboard layouts like on Windows.'], ['terminate:ctrl_alt_bksp', 'Ctrl+Alt+Backspace restarts the session', 'An emergency exit.'],
  ['shift:both_capslock', 'Both Shifts toggle Caps Lock', 'Caps Lock stays out of the way.']])
  add('Input', 'xkb-' + slug(opt), n, d, 'xkbOption', { option: opt });

// ---------------------------------------------------------------- 4. desktop, dock, lock screen (RIVEN Shell)
const sh = (id, name, desc, key, on, off, extra = {}) => add('Desktop and dock', 'shell-' + id, name, desc, 'shell', { key, on, off }, extra);
sh('dock-autohide', 'Hide the dock', 'The dock slides away until you push the pointer to the bottom.', 'dockAutoHide', true, false);
sh('dock-labels', 'Names under dock icons', 'Show each app\'s name under its icon.', 'dockLabels', true, false);
for (const [s, n] of [[36, 'Small dock'], [44, 'Medium dock'], [56, 'Large dock'], [68, 'Huge dock']])
  sh('dock-size-' + s, n, 'Icon size in the dock.', 'dockIconSize', s, 44, { group: 'dock-size', exclusive: true, default: s === 44 });
for (const p of ['bottom', 'left', 'right'])
  sh('dock-' + p, `Dock on the ${p}`, 'Where the dock lives.', 'dockPosition', p, 'bottom', { group: 'dock-pos', exclusive: true, default: p === 'bottom' });
sh('seconds', 'Seconds on the clock', 'The desktop clock shows seconds.', 'showSeconds', true, false);
sh('clock24', '24-hour clock', '15:30 instead of 3:30 PM.', 'clock24h', true, false, { default: true });
sh('blur', 'Glass blur', 'Panels blur what is behind them.', 'blur', true, false, { default: true });
sh('particles', 'Living wallpaper particles', 'Drifting particles in the living wallpapers.', 'particles', true, false, { default: true });
sh('sounds', 'Interface sounds', 'Soft sounds for notifications, login and screenshots.', 'sounds', true, false, { default: true });
sh('soundscape', 'Ambient soundscape', 'A very quiet ambient hum that follows the time of day.', 'soundscape', true, false);
sh('reduce-motion', 'Reduce motion', 'Fewer and shorter animations.', 'reduceMotion', true, false);
sh('performance', 'Performance mode', 'Turns off effects that cost GPU time.', 'performanceMode', true, false);
sh('cryptic', 'Hacker details', 'Small technical details (hashes, PIDs) on cards.', 'crypticDetails', true, false, { default: true });
sh('shadows', 'Window shadows', 'Soft shadows under windows and panels.', 'shadows', true, false, { default: true });
for (const [v, n] of [[0.55, 'Very see-through glass'], [0.72, 'Glass'], [0.88, 'Frosted glass'], [1, 'Solid panels']])
  sh('glass-' + String(v).replace('.', ''), n, 'How see-through panels are.', 'transparency', v, 0.72, { group: 'glass', exclusive: true, default: v === 0.72 });
for (const [v, n] of [[15, 'Living wallpaper: 15 fps (saves power)'], [30, 'Living wallpaper: 30 fps'], [60, 'Living wallpaper: 60 fps (smoothest)']])
  sh('livingfps-' + v, n, 'Frame rate of living wallpapers.', 'livingFps', v, 30, { group: 'living-fps', exclusive: true, default: v === 30 });
for (const [v, n] of [['classic', 'Lock clock: classic'], ['inverted', 'Lock clock: inverted'], ['stacked', 'Lock clock: stacked'], ['words', 'Lock clock: in words'], ['one', 'Lock clock: one line']])
  sh('lock-' + v, n, 'How the lock screen shows the time.', 'lockClock', v, 'classic', { group: 'lock-clock', exclusive: true, default: v === 'classic' });
for (const [v, n] of [['display', 'Lock font: Space Grotesk'], ['ui', 'Lock font: Inter'], ['mono', 'Lock font: JetBrains Mono']])
  sh('lockfont-' + v, n, 'Typeface of the lock screen clock.', 'lockFont', v, 'display', { group: 'lock-font', exclusive: true, default: v === 'display' });
for (const [k, n, d, def] of [['dockWeather', 'Weather on the dock', 'Real rain and snow land on the dock.', false], ['fireflies', 'Fireflies at night', 'Fireflies over the wallpaper after 8 pm.', false],
  ['leviathanBuddy', 'Leviathan buddy', 'Now and then the Leviathan swims by above the dock. Click it.', false],
  ['chargeSplash', 'Charging splash', 'Violet liquid fills a battery when you plug in.', true], ['moonPhase', 'Moon phase by the clock', 'Tonight\'s moon next to the date.', true],
  ['funEffects', 'Screen effects', 'Game-mode glow, confetti, the Konami Leviathan.', true], ['batterySaver', 'Battery saver at 20 %', 'Calmer effects and power saving on low battery.', true],
  ['parallax', 'Wallpaper parallax', 'The wallpaper leans away from the pointer.', true]])
  add('Fun touches', 'shell-' + slug(k), n, d, 'shell', { key: k, on: true, off: false }, { default: def });
// ambient scenes on the desktop (Ambient.qml)
for (const [v, n, d] of [['snow', 'Snowfall', 'Gentle snow over the wallpaper.'], ['rain', 'Rain', 'Rain streaks over the wallpaper.'],
  ['stars', 'Starfield', 'Slowly drifting stars.'], ['bubbles', 'Bubbles', 'Bubbles rise from the bottom.'], ['matrix', 'Code rain', 'Falling green characters.'],
  ['leaves', 'Autumn leaves', 'Leaves tumble down.'], ['sakura', 'Cherry blossoms', 'Pink petals drift across.'], ['embers', 'Embers', 'Glowing embers float up.'],
  ['seasonal', 'Seasonal scene', 'Snow in winter, blossoms in spring, fireflies in summer, leaves in autumn.']])
  add('Ambient scenes', 'ambient-' + v, n, d, 'shell', { key: 'ambient', on: v, off: '' }, { group: 'ambient', exclusive: true });
// desktop widgets (DesktopWidgets.qml)
for (const [v, n, d, def] of [['clock', 'Clock widget', 'Big clock and date.', true], ['system', 'System widget', 'CPU, GPU and memory with live graphs.', true], ['mode', 'Mode widget', 'Your mode (Daily, Gaming, Security, Creator) with quick switches.', true],
  ['status', 'Status widget', 'Protection, telemetry and updates at a glance.', true],
  ['gaming', 'Performance widget', 'GPU and power profile.', false], ['dev', 'Developer widget', 'Your Git repositories.', false], ['network', 'Network widget', 'Connection and speed.', false],
  ['calendar', 'Calendar widget', 'This month at a glance.', false], ['battery', 'Battery widget', 'Charge, time left, health.', false], ['notes', 'Sticky note widget', 'A note on your desktop.', false],
  ['pomodoro', 'Focus timer widget', '25-minute focus sessions with breaks.', false], ['quote', 'Quote widget', 'A thoughtful line every day.', false],
  ['disk', 'Disk widget', 'Free space on your drives.', false], ['netspeed', 'Speed widget', 'Live download and upload speed.', false],
  ['worldtime', 'World time widget', 'Three cities from Clock.', false], ['countdown', 'Countdown widget', 'Days until a date you pick.', false],
  ['todo', 'To-do widget', 'A short list on the desktop.', false]])
  add('Desktop widgets', 'widget-' + v, n, d, 'shellList', { key: 'widgets', item: v }, { default: def });
// quick settings tiles (QuickSettings.qml)
for (const [v, n, d] of [['caffeine', 'Keep awake tile', 'Stops the screen from sleeping until you turn it off.'], ['micmute', 'Microphone tile', 'Mute the microphone in one click.'],
  ['record', 'Screen recording tile', 'Record an area of the screen.'], ['picker', 'Colour picker tile', 'Pick any colour on screen; it is copied.'],
  ['snap', 'Snap layouts tile', 'Opens the snap layouts.'], ['clipboard', 'Clipboard tile', 'Opens the clipboard history.'], ['vault', 'Vault tile', 'Lock or open your Vault.']])
  add('Quick settings', 'qs-' + v, n, d, 'shellList', { key: 'qsTiles', item: v });
// sound packs (sounds.py writes /usr/share/sounds/riven/<pack>/)
for (const [v, n, d] of [['', 'Sounds: RIVEN', 'The original glassy sounds.'], ['glass', 'Sounds: Glass', 'Bright, clear and short.'], ['marimba', 'Sounds: Marimba', 'Warm wooden notes.'],
  ['soft', 'Sounds: Soft', 'Quiet, rounded tones.'], ['retro', 'Sounds: Retro', '8-bit chiptune blips.'], ['chime', 'Sounds: Chime', 'Little bells.'],
  ['bubble', 'Sounds: Bubble', 'Playful pops.'], ['scifi', 'Sounds: Sci-fi', 'Spaceship console beeps.'], ['minimal', 'Sounds: Minimal', 'Tiny clicks only.'],
  ['deep', 'Sounds: Deep', 'Low, calm tones.'], ['crystal', 'Sounds: Crystal', 'High shimmering notes.']])
  add('Sounds', 'sounds-' + (v || 'riven'), n, d, 'shell', { key: 'soundPack', on: v, off: '' }, { group: 'sound-pack', exclusive: true, default: v === '' });

// ---------------------------------------------------------------- 5. accent colours
const accents = [
  ['Royal Violet', '#713BDE'], ['Lavender', '#A879FF'], ['Amethyst', '#9966CC'], ['Orchid', '#B565D9'], ['Grape', '#6F2DA8'], ['Iris', '#5A4FCF'],
  ['Indigo', '#4B47D6'], ['Periwinkle', '#7B8CFF'], ['Cobalt', '#2F5BEA'], ['Sapphire', '#2563EB'], ['Azure', '#3B8CFF'], ['Sky', '#38A9F5'],
  ['Cyan', '#14B8D4'], ['Teal', '#14A3A3'], ['Lagoon', '#0FA58A'], ['Jade', '#1FA968'], ['Emerald', '#22B35E'], ['Mint', '#3CCB8D'],
  ['Lime', '#7BC62D'], ['Chartreuse', '#9BCB1C'], ['Olive', '#8A9A2B'], ['Sunflower', '#E8B414'], ['Amber', '#F0A020'], ['Tangerine', '#F2851C'],
  ['Orange', '#F06F22'], ['Coral', '#F2685B'], ['Salmon', '#EE7A6E'], ['Red', '#E53E3E'], ['Crimson', '#D7263D'], ['Ruby', '#C81D4E'],
  ['Raspberry', '#D62F6B'], ['Rose', '#E2557B'], ['Pink', '#EC5FA0'], ['Magenta', '#D946B8'], ['Fuchsia', '#C026D3'], ['Plum', '#93408F'],
  ['Mauve', '#A26DB0'], ['Lilac', '#B9A2E8'], ['Steel', '#6C7A93'], ['Slate', '#64748B'], ['Silver', '#C8C5D6'], ['Graphite', '#5A5870'],
  ['Copper', '#C2703D'], ['Bronze', '#B07A3A'], ['Gold', '#D4A72C'], ['Sand', '#C9A86A'], ['Mocha', '#8D6A55'], ['Cocoa', '#7B5544'],
  ['Neon Purple', '#B026FF'], ['Neon Pink', '#FF2E93'], ['Neon Green', '#39FF88'], ['Neon Blue', '#2E9BFF'], ['Neon Orange', '#FF7A1A'], ['Neon Yellow', '#E6F21A'],
  ['Synthwave', '#FF4FD8'], ['Vaporwave', '#8F5BFF'], ['Cyberpunk', '#F5E500'], ['Matrix', '#1FD655'], ['Hacker Green', '#00C853'], ['Terminal Amber', '#FFB000'],
  ['Arctic', '#7FD4E8'], ['Glacier', '#9CC7E6'], ['Ocean', '#1E6FD9'], ['Deep Sea', '#174EA6'], ['Forest', '#2E7D32'], ['Moss', '#6B8E23'],
  ['Desert', '#D08C4A'], ['Canyon', '#B5553C'], ['Lava', '#E2462A'], ['Volcano', '#C0392B'], ['Sunset', '#F46B45'], ['Dawn', '#F7A072'],
  ['Twilight', '#6A5ACD'], ['Midnight Blue', '#3D4BD1'], ['Aurora', '#46D3A0'], ['Nebula', '#9B5DE5'], ['Galaxy', '#7048E8'], ['Comet', '#5CC8FF'],
  ['Cherry', '#C4122F'], ['Strawberry', '#F23B5C'], ['Watermelon', '#F25F70'], ['Peach', '#F6A07A'], ['Apricot', '#F4A259'], ['Mango', '#F7B32B'],
  ['Banana', '#E9D24B'], ['Kiwi', '#8CBF3F'], ['Pistachio', '#93C572'], ['Avocado', '#6E8B3D'], ['Blueberry', '#4F6DF5'], ['Plum Wine', '#8E3B6B'],
  ['Wine', '#8C1C3F'], ['Burgundy', '#7D1935'], ['Maroon', '#A0263B'], ['Brick', '#B5483A'], ['Rust', '#B7410E'], ['Clay', '#B66A50'],
  ['Denim', '#3B5B92'], ['Navy', '#2B4A8F'], ['Ink', '#3A3F7A'], ['Storm', '#5B6C8F'], ['Fog', '#9AA5B8'], ['Pearl', '#E4E1EE'],
  ['Turquoise', '#1ABC9C'], ['Aqua', '#22C3C3'], ['Seafoam', '#5FD3B0'], ['Spring', '#3DDC84'], ['Meadow', '#57B85B'], ['Pine', '#2F6F4E'],
  ['Heather', '#9B8BC4'], ['Wisteria', '#A68BDB'], ['Violet Dusk', '#7A4FC4'], ['Ultraviolet', '#6B2BD9'], ['Electric Violet', '#8A2BE2'], ['Hyper Pink', '#FF3CAC'],
];
for (const [n, c] of accents)
  add('Accent colours', 'accent-' + slug(n), n, c, 'shell', { key: 'accent', on: c, off: '#713BDE' }, { group: 'accent', exclusive: true, default: c === '#713BDE', swatch: c });

// ---------------------------------------------------------------- 6. terminal themes (generated Konsole colour schemes)
const hsl = (h, s, l) => {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((x) => Math.round(x * 255));
};
const themeNames = ['Nebula', 'Abyss', 'Ember', 'Glacier', 'Orchard', 'Dune', 'Lagoon', 'Aurora', 'Obsidian', 'Sakura', 'Moss', 'Neon',
  'Midnight', 'Copper', 'Tidal', 'Volt', 'Rosewood', 'Arctic', 'Canopy', 'Solar', 'Plasma', 'Slate', 'Coral', 'Basalt',
  'Lilac', 'Rainforest', 'Sunrise', 'Galaxy', 'Harbor', 'Amber', 'Cobalt', 'Velvet', 'Pine', 'Prism', 'Storm', 'Saffron',
  'Quartz', 'Lava', 'Mist', 'Matrix'];
themeNames.forEach((n, i) => {
  const hue = (i * 37) % 360, light = i % 5 === 4;
  const bg = light ? hsl(hue, 20, 95) : hsl(hue, 22, 7 + (i % 3) * 2);
  const fg = light ? hsl(hue, 18, 18) : hsl(hue, 14, 88);
  const ansi = [0, 0, 120, 55, 220, 285, 180, 0].map((h, j) => j === 0 ? (light ? hsl(hue, 10, 30) : hsl(hue, 18, 22))
    : j === 7 ? (light ? hsl(hue, 10, 45) : hsl(hue, 10, 78)) : hsl((h + (j === 1 ? 355 : 0) + hue / 6) % 360, 70, light ? 38 : 64));
  ansi[1] = hsl((358 + hue / 8) % 360, 72, light ? 42 : 66);
  const bright = ansi.map((c, j) => j === 0 ? (light ? hsl(hue, 10, 50) : hsl(hue, 16, 40)) : c.map((x) => Math.min(255, Math.round(x + (255 - x) * 0.3))));
  const line = (c) => `Color=${c.join(',')}`;
  let txt = `[General]\nDescription=RIVEN ${n}\nOpacity=1\nWallpaper=\n\n[Background]\n${line(bg)}\n\n[BackgroundIntense]\n${line(bg)}\n\n` +
            `[Foreground]\n${line(fg)}\n\n[ForegroundIntense]\n${line(fg)}\nBold=true\n\n`;
  ansi.forEach((c, j) => { txt += `[Color${j}]\n${line(c)}\n\n[Color${j}Intense]\n${line(bright[j])}\n\n`; });
  const file = `RIVEN-${n}.colorscheme`;
  fs.writeFileSync(path.join(konsoleDir, file), txt);
  add('Terminal themes', 'term-' + slug(n), 'Terminal: ' + n, light ? 'A light theme.' : 'A dark theme.', 'konsoleScheme', { scheme: `RIVEN-${n}` },
      { group: 'terminal-theme', exclusive: true, swatch: '#' + bg.map((x) => x.toString(16).padStart(2, '0')).join('') });
});
add('Terminal themes', 'term-riven-midnight', 'Terminal: Midnight Violet (RIVEN default)', 'The RIVEN colours.', 'konsoleScheme', { scheme: 'Riven' },
    { group: 'terminal-theme', exclusive: true, default: true });

// ---------------------------------------------------------------- 7. Firefox tweaks (user.js in every profile)
const ff = [['smoothscroll', 'Smooth scrolling', 'general.smoothScroll', true, true], ['compact', 'Compact toolbars', 'browser.uidensity', 1, false],
  ['vertical-tabs', 'Vertical tabs', 'sidebar.verticalTabs', true, false], ['sidebar-revamp', 'New sidebar', 'sidebar.revamp', true, false],
  ['bookmarks-bar', 'Always show the bookmarks bar', 'browser.toolbars.bookmarks.visibility', 'always', false],
  ['restore-session', 'Reopen your tabs at start', 'browser.startup.page', 3, true], ['ctrl-tab-recent', 'Ctrl+Tab: most recent tab', 'browser.ctrlTab.sortByRecentlyUsed', true, false],
  ['no-autoplay', 'Block autoplaying videos with sound', 'media.autoplay.default', 1, true], ['no-autoplay-all', 'Block all autoplaying videos', 'media.autoplay.default', 5, false],
  ['no-notifications', 'Never ask to show notifications', 'permissions.default.desktop-notification', 2, false],
  ['no-location', 'Never ask for my location', 'permissions.default.geo', 2, false], ['no-camera-prompt', 'Never ask for the camera', 'permissions.default.camera', 2, false],
  ['no-webrtc-leak', 'Hide my IP from WebRTC', 'media.peerconnection.ice.default_address_only', true, true],
  ['resist-fp', 'Resist fingerprinting', 'privacy.resistFingerprinting', true, false], ['letterbox', 'Letterboxing (hide window size)', 'privacy.resistFingerprinting.letterboxing', true, false],
  ['first-party', 'Isolate cookies per site', 'privacy.firstparty.isolate', true, false], ['punycode', 'Show fake look-alike domains', 'network.IDN_show_punycode', true, true],
  ['no-prefetch', 'No link prefetching', 'network.prefetch-next', false, true], ['clear-on-close', 'Clear history when the browser closes', 'privacy.sanitize.sanitizeOnShutdown', true, false],
  ['no-search-suggest', 'No search suggestions', 'browser.search.suggest.enabled', false, false], ['https-first', 'HTTPS-only mode', 'dom.security.https_only_mode', true, true],
  ['reader-always', 'Reader view button', 'reader.parse-on-load.enabled', true, true], ['pip', 'Picture-in-picture button on videos', 'media.videocontrols.picture-in-picture.video-toggle.enabled', true, true],
  ['middle-scroll', 'Middle-click autoscroll', 'general.autoScroll', true, false], ['no-fullscreen-warning', 'No full-screen warning', 'full-screen-api.warning.timeout', 0, false],
  ['tabs-close-last', 'Keep the window when closing the last tab', 'browser.tabs.closeWindowWithLastTab', false, false],
  ['open-new-tab-end', 'Open new tabs at the end', 'browser.tabs.insertRelatedAfterCurrent', false, false],
  ['dark-pages', 'Dark mode for websites', 'layout.css.prefers-color-scheme.content-override', 0, true],
  ['big-ui', 'Bigger browser interface', 'layout.css.devPixelsPerPx', '1.2', false], ['hw-video', 'Hardware video decoding', 'media.ffmpeg.vaapi.enabled', true, true]];
for (const [id, n, pref, value, def] of ff)
  add('Browser', 'ff-' + id, n, `Browser setting ${pref}.`, 'firefox', { pref, value }, { default: def, ...(pref === 'media.autoplay.default' ? { group: 'ff-autoplay', exclusive: true } : {}) });

// ---------------------------------------------------------------- 8. launcher: search shortcuts, text shortcuts, converters
add('Launcher', 'launcher-bangs', 'Search shortcuts (all ~14,000)', 'Type !yt cats, !w Berlin, !gh riven… in the launcher (list from Kagi, MIT licence).', 'launcher', { feature: 'bangs' }, { default: true });
add('Launcher', 'launcher-units', 'Unit converter', 'Type "5 km in mi", "70 kg in lb", "100 f in c", "2 gb in mb".', 'launcher', { feature: 'units' }, { default: true });
add('Launcher', 'launcher-snippets', 'Text shortcuts', 'Type :shrug, :date, :heart… and Enter copies the text.', 'launcher', { feature: 'snippets' }, { default: true });
add('Launcher', 'launcher-calc', 'Calculator', 'Type = 12*7 or just 12*7.', 'launcher', { feature: 'calc' }, { default: true });

let bangs = [];
const kagi = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [];
if (kagi.length) {
  bangs = kagi.filter((b) => b.t && b.u && /^https:\/\//.test(b.u) && b.u.includes('{{{s}}}') && !/o[r]bit/i.test(JSON.stringify(b)))
              .map((b) => ({ t: b.t.toLowerCase(), s: b.s, u: b.u, c: b.c || '' }));
  fs.writeFileSync(path.join(outDir, 'bangs.json'), JSON.stringify(bangs));
  fs.writeFileSync(path.join(outDir, 'BANGS-LICENSE'), 'Search shortcuts: https://github.com/kagisearch/bangs\nMIT License, Copyright (c) 2024 Kagi Search\n');
}
// the well-known ones also appear one by one (each can be switched off)
const popular = ['g', 'ddg', 'w', 'yt', 'gh', 'r', 'a', 'amazon', 'so', 'imdb', 'wa', 'gm', 'maps', 'osm', 'gi', 'tw', 'x', 'fb', 'ig', 'li', 'twitch', 'spotify',
  'sc', 'bc', 'npm', 'pypi', 'crates', 'docker', 'aur', 'arch', 'debian', 'dpkg', 'ubuntu', 'man', 'mdn', 'caniuse', 'php', 'python', 'rust', 'go', 'java',
  'cpp', 'qt', 'kde', 'gnome', 'steam', 'gog', 'epic', 'protondb', 'pcgw', 'nexus', 'hltb', 'metacritic', 'rt', 'letterboxd', 'goodreads', 'lib', 'scholar',
  'arxiv', 'pubmed', 'wiki', 'wikt', 'wq', 'wikinews', 'ety', 'urban', 'thesaurus', 'dict', 'deepl', 'gt', 'linguee', 'reverso', 'leo', 'dict.cc',
  'ebay', 'aliexpress', 'etsy', 'walmart', 'bestbuy', 'newegg', 'ikea', 'idealo', 'geizhals', 'pricespy', 'camel', 'hn', 'lobsters', 'slashdot', 'verge',
  'ars', 'bbc', 'cnn', 'reuters', 'ap', 'guardian', 'nyt', 'wsj', 'ft', 'bloomberg', 'economist', 'spiegel', 'zeit', 'lemonde', 'tagesschau',
  'archive', 'wayback', 'ia', 'tpb', 'github', 'gist', 'gitlab', 'codeberg', 'sourcegraph', 'grep', 'regex', 'shodan', 'cve', 'nvd', 'exploitdb',
  'virustotal', 'haveibeenpwned', 'hibp', 'whois', 'dns', 'ipinfo', 'ssllabs', 'crt', 'censys', 'mxtoolbox', 'downdetector', 'isitdown',
  'weather', 'wunderground', 'yr', 'flights', 'skyscanner', 'kayak', 'booking', 'airbnb', 'tripadvisor', 'yelp', 'rome2rio', 'db', 'sbb',
  'reddit', 'quora', 'medium', 'substack', 'tumblr', 'pinterest', 'flickr', 'unsplash', 'pexels', 'pixabay', 'deviantart', 'artstation', 'behance', 'dribbble',
  'giphy', 'tenor', 'knowyourmeme', 'emoji', 'fontawesome', 'iconify', 'nerdfonts', 'googlefonts', 'colorhexa', 'coolors', 'figma',
  'wolframalpha', 'desmos', 'symbolab', 'mathworld', 'oeis', 'khan', 'coursera', 'udemy', 'edx', 'mit', 'stackexchange', 'superuser', 'serverfault',
  'askubuntu', 'unix', 'tex', 'math', 'physics', 'chem', 'bio', 'stats', 'cooking', 'diy', 'gaming', 'scifi', 'movies', 'music', 'anime', 'mal', 'anilist',
  'crunchyroll', 'netflix', 'hulu', 'prime', 'disney', 'justwatch', 'genius', 'azlyrics', 'lastfm', 'discogs', 'musicbrainz', 'setlist', 'soundcloud',
  'bandcamp', 'apple', 'appstore', 'play', 'fdroid', 'flathub', 'snap', 'alternativeto', 'producthunt', 'chrome', 'amo', 'firefox', 'mozilla',
  'protonmail', 'gmail', 'outlook', 'drive', 'dropbox', 'onedrive', 'translate', 'news', 'gn', 'gnews', 'images', 'videos', 'shopping', 'books',
  'patents', 'finance', 'yf', 'tradingview', 'coinmarketcap', 'cg', 'etherscan', 'blockchair', 'paypal', 'ups', 'fedex', 'dhl', 'usps', 'track',
  'recipes', 'allrecipes', 'epicurious', 'seriouseats', 'nutrition', 'webmd', 'mayo', 'drugs', 'nhs', 'cdc', 'who', 'un', 'eu', 'gov', 'irs',
  'jobs', 'indeed', 'glassdoor', 'stepstone', 'monster', 'craigslist', 'zillow', 'realtor', 'redfin', 'rightmove', 'immo', 'kbb', 'carfax', 'autotrader',
  ...'bing yandex baidu naver startpage brave qwant ecosia mojeek searx kagi perplexity phind you chatgpt claude gemini copilot hf huggingface kaggle paperswithcode colab jupyter replit codepen jsfiddle glitch vercel netlify heroku aws azure gcp cloudflare digitalocean linode hetzner ovh godaddy namecheap porkbun dnschecker tld ietf rfc w3c whatwg ecma tc39 nodejs deno bun react vue angular svelte nextjs nuxt tailwind bootstrap jquery lodash typescript ts js css html sql postgres mysql sqlite mongodb redis kafka nginx apache traefik k8s kubernetes helm terraform ansible vagrant packer consul vault grafana prometheus elastic kibana splunk sentry datadog jenkins circleci travis gha actions bitbucket jira confluence trello notion obsidian evernote slack discord telegram signal whatsapp matrix element irc mastodon bsky bluesky threads lemmy kbin hackaday instructables thingiverse printables makerworld octopart digikey mouser lcsc farnell adafruit sparkfun pololu arduino rpi raspberrypi esp32 platformio kicad freecad blender sketchfab polyhaven ambientcg turbosquid cgtrader unity unreal godot itch gamejolt moddb nexusmods curseforge modrinth planetminecraft mcwiki terraria stardew factorio rimworld dota lol valorant csgo cs2 overwatch fortnite apex pubg rocketleague speedrun srcom twitchtracker steamdb isthereanydeal itad humble fanatical greenmangaming cdkeys eneba psnprofiles trueachievements howlongtobeat igdb mobygames giantbomb ign gamespot polygon kotaku pcgamer eurogamer rps destructoid vgchartz backloggd grouvee boardgamegeek bgg chess lichess chesscom'.split(' ')];
const byT = new Map(bangs.map((b) => [b.t, b]));
let pc = 0;
for (const t of popular) {
  const b = byT.get(t);
  if (!b) continue;
  add('Search shortcuts', 'bang-' + slug(t), `!${t} · ${b.s}`, b.u.replace('{{{s}}}', '…'), 'bang', { trigger: t }, { default: true });
  pc++;
}

// text shortcuts (snippets)
const snippets = [
  ['shrug', '¯\\_(ツ)_/¯'], ['tableflip', '(╯°□°)╯︵ ┻━┻'], ['unflip', '┬─┬ノ( º _ ºノ)'], ['lenny', '( ͡° ͜ʖ ͡°)'], ['disapprove', 'ಠ_ಠ'], ['happy', '(◕‿◕)'],
  ['bear', 'ʕ•ᴥ•ʔ'], ['sparkles', '✨'], ['heart', '❤️'], ['fire', '🔥'], ['ok', '👌'], ['thumbsup', '👍'], ['thumbsdown', '👎'], ['clap', '👏'], ['pray', '🙏'],
  ['laugh', '😂'], ['rofl', '🤣'], ['smile', '😊'], ['wink', '😉'], ['cool', '😎'], ['think', '🤔'], ['eyes', '👀'], ['skull', '💀'], ['cry', '😭'], ['angry', '😠'],
  ['party', '🥳'], ['tada', '🎉'], ['rocket', '🚀'], ['star', '⭐'], ['check', '✅'], ['cross', '❌'], ['warning', '⚠️'], ['bulb', '💡'], ['lock', '🔒'], ['key', '🔑'],
  ['coffee', '☕'], ['beer', '🍺'], ['pizza', '🍕'], ['cake', '🎂'], ['gift', '🎁'], ['sun', '☀️'], ['moon', '🌙'], ['rain', '🌧️'], ['snow', '❄️'], ['rainbow', '🌈'],
  ['cat', '🐱'], ['dog', '🐶'], ['raven', '🐦‍⬛'], ['ghost', '👻'], ['alien', '👽'], ['robot', '🤖'], ['100', '💯'], ['muscle', '💪'], ['wave', '👋'], ['brain', '🧠'],
  ['arrow', '→'], ['larrow', '←'], ['uarrow', '↑'], ['darrow', '↓'], ['darr', '⇒'], ['approx', '≈'], ['neq', '≠'], ['leq', '≤'], ['geq', '≥'], ['pm', '±'],
  ['inf', '∞'], ['deg', '°'], ['micro', 'µ'], ['pi', 'π'], ['sigma', 'Σ'], ['delta', 'Δ'], ['lambda', 'λ'], ['sqrt', '√'], ['times', '×'], ['div', '÷'],
  ['euro', '€'], ['pound', '£'], ['yen', '¥'], ['cent', '¢'], ['btc', '₿'], ['copy', '©'], ['reg', '®'], ['tm', '™'], ['section', '§'], ['para', '¶'],
  ['bullet', '•'], ['ellipsis', '…'], ['mdash', '—'], ['ndash', '–'], ['quote', '“”'], ['guillemets', '«»'], ['nbsp', ' '], ['zwsp', '​'],
  ['check2', '✓'], ['x', '✗'], ['star2', '★'], ['heart2', '♥'], ['note', '♪'], ['spade', '♠'], ['club', '♣'], ['diamond', '♦'], ['peace', '☮'], ['yinyang', '☯'],
  ['date', '{date}'], ['time', '{time}'], ['now', '{datetime}'], ['iso', '{iso}'], ['week', '{week}'], ['uuid', '{uuid}'], ['ts', '{timestamp}'],
  ['lorem', 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.'], ['email', '{email}'], ['sig', 'Best regards,\n{name}'], ['thanks', 'Thank you!'],
  ['brb', 'be right back'], ['afk', 'away from keyboard'], ['omw', 'on my way'], ['ty', 'thank you'], ['np', 'no problem'], ['idk', "I don't know"],
  ['gg', 'good game'], ['glhf', 'good luck, have fun'], ['wp', 'well played'], ['gn', 'good night'], ['gm', 'good morning'],
  ...'grin:😁 joy:😂 blush:😊 heart_eyes:😍 kiss:😘 yum:😋 stuck_out_tongue:😛 zany:🤪 nerd:🤓 monocle:🧐 smirk:😏 unamused:😒 sweat:😓 pensive:😔 confused:😕 upside_down:🙃 money:🤑 hug:🤗 shush:🤫 zipper:🤐 sleeping:😴 drool:🤤 mask:😷 sick:🤢 vomit:🤮 hot:🥵 cold:🥶 dizzy:😵 explode:🤯 cowboy:🤠 clown:🤡 devil:😈 poop:💩 sunglasses:🕶️ crown:👑 ring:💍 gem:💎 trophy:🏆 medal:🏅 soccer:⚽ basketball:🏀 football:🏈 tennis:🎾 game:🎮 joystick:🕹️ dice:🎲 puzzle:🧩 guitar:🎸 piano:🎹 mic:🎤 headphones:🎧 camera:📷 movie:🎬 tv:📺 phone:📱 laptop:💻 keyboard:⌨️ mouse:🖱️ printer:🖨️ disk:💾 cd:💿 battery:🔋 plug:🔌 magnet:🧲 hammer:🔨 wrench:🔧 gear:⚙️ link:🔗 paperclip:📎 pin:📌 scissors:✂️ pencil:✏️ pen:🖊️ book:📖 books:📚 memo:📝 calendar:📅 chart:📈 mailbox:📬 envelope:✉️ package:📦 bell:🔔 mute:🔇 loud:🔊 hourglass:⌛ stopwatch:⏱️ alarm:⏰ globe:🌍 map:🗺️ mountain:⛰️ beach:🏖️ house:🏠 office:🏢 car:🚗 bike:🚲 train:🚆 plane:✈️ ship:🚢 fuel:⛽ traffic:🚦 construction:🚧 tree:🌳 palm:🌴 cactus:🌵 flower:🌸 rose:🌹 sunflower:🌻 leaf:🍃 maple:🍁 mushroom:🍄 apple:🍎 banana:🍌 grapes:🍇 lemon:🍋 cherries:🍒 avocado:🥑 burger:🍔 fries:🍟 taco:🌮 sushi:🍣 ramen:🍜 cookie:🍪 donut:🍩 icecream:🍦 tea:🍵 wine:🍷 cocktail:🍸 fox:🦊 wolf:🐺 lion:🦁 tiger:🐯 panda:🐼 koala:🐨 penguin:🐧 owl:🦉 eagle:🦅 dragon:🐉 unicorn:🦄 snake:🐍 turtle:🐢 octopus:🐙 shark:🦈 whale:🐋 butterfly:🦋 bee:🐝 spider:🕷️ zap:⚡ boom:💥 droplet:💧 ocean:🌊 comet:☄️ snowman:⛄ umbrella:☂️ thermometer:🌡️ flag:🚩 checkered:🏁 shield:🛡️ swords:⚔️ bomb:💣 hole:🕳️ crystal:🔮 dna:🧬 microscope:🔬 telescope:🔭 satellite:🛰️ abacus:🧮 money_bag:💰 dollar:💵 card:💳 receipt:🧾 chart_down:📉 trash:🗑️ recycle:♻️ infinity:♾️ question:❓ exclamation:❗ stop:🛑 no_entry:⛔ prohibited:🚫 copyright2:©️ new:🆕 free:🆓 sos:🆘 cool2:🆒 up:🆙 hourglass2:⏳ play:▶️ pause:⏸️ record:⏺️ eject:⏏️ shuffle:🔀 repeat:🔁'
    .split(' ').map((p) => p.split(':')),
  ['ip', '{ip}'], ['host', '{hostname}'], ['user', '{user}'], ['home', '{home}'], ['kernel', '{kernel}'], ['riven', 'RIVEN Linux'],
];
fs.writeFileSync(path.join(outDir, 'snippets.json'), JSON.stringify(snippets.map(([k, v]) => ({ k, v }))));
for (const [k, v] of snippets)
  add('Text shortcuts', 'snip-' + slug(k), ':' + k, v.length > 60 ? v.slice(0, 60) + '…' : v, 'snippet', { key: k }, { default: true });

// ---------------------------------------------------------------- 9. generated wallpapers (plain SVG: gradients and paths only)
const wpDir = path.join(root, 'riven', 'wallpapers', 'gen');
fs.mkdirSync(wpDir, { recursive: true });
const hex = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
const palettes = [['Violet', 265], ['Indigo', 238], ['Ocean', 210], ['Teal', 178], ['Jade', 150], ['Lime', 95], ['Amber', 40], ['Ember', 18], ['Rose', 340], ['Magenta', 300]];
const styles = {
  waves: (h) => [0, 1, 2, 3, 4].map((k) => { const y = 520 + k * 110, a = 60 + k * 12;
    return '<path d="M0 ' + y + ' C 480 ' + (y - a) + ' 960 ' + (y + a) + ' 1440 ' + (y - a / 2) + ' S 2200 ' + (y + a) + ' 2560 ' + y + ' V1440 H0Z" fill="' + hex(hsl(h + k * 6, 55, 12 + k * 7)) + '" opacity="0.92"/>'; }).join(''),
  dunes: (h) => [0, 1, 2, 3].map((k) => { const y = 700 + k * 150;
    return '<path d="M0 ' + y + ' Q 640 ' + (y - 240 + k * 30) + ' 1280 ' + (y - 40) + ' T 2560 ' + (y - 80) + ' V1440 H0Z" fill="' + hex(hsl(h - k * 4, 45, 18 + k * 9)) + '"/>'; }).join(''),
  orb: (h) => '<circle cx="1880" cy="560" r="520" fill="url(#g2)"/><circle cx="640" cy="1080" r="380" fill="url(#g3)"/>',
  rift: (h) => '<path d="M-100 1300 L2660 140" stroke="' + hex(hsl(h, 90, 72)) + '" stroke-width="6" opacity="0.9"/><path d="M-100 1300 L2660 140" stroke="' + hex(hsl(h, 90, 60)) + '" stroke-width="60" opacity="0.18"/><path d="M-100 1300 L2660 140" stroke="' + hex(hsl(h, 90, 55)) + '" stroke-width="220" opacity="0.07"/>',
  peaks: (h) => [0, 1, 2].map((k) => { const b = 820 + k * 180, pts = [];
    for (let x = 0; x <= 2560; x += 160) pts.push(x + ' ' + (b - ((Math.sin(x / 300 + k * 2) + 1) * 160 + ((x * (k + 3)) % 140))));
    return '<path d="M0 1440 L' + pts.join(' L') + ' L2560 1440Z" fill="' + hex(hsl(h + 8, 35, 10 + k * 8)) + '"/>'; }).join(''),
  mesh: (h) => '<circle cx="500" cy="380" r="700" fill="url(#g2)"/><circle cx="2100" cy="1100" r="800" fill="url(#g3)"/><circle cx="1400" cy="200" r="500" fill="url(#g4)"/>',
};
let wpn = 0;
for (const [style, fn] of Object.entries(styles)) for (const [pn, h] of palettes) {
  const id = style + '-' + slug(pn);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2560 1440" width="2560" height="1440"><defs>' +
    '<linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hex(hsl(h, 40, 6)) + '"/><stop offset="1" stop-color="' + hex(hsl(h + 20, 45, 14)) + '"/></linearGradient>' +
    '<radialGradient id="g2"><stop offset="0" stop-color="' + hex(hsl(h, 85, 55)) + '" stop-opacity="0.55"/><stop offset="1" stop-color="' + hex(hsl(h, 85, 55)) + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="g3"><stop offset="0" stop-color="' + hex(hsl(h + 40, 80, 50)) + '" stop-opacity="0.45"/><stop offset="1" stop-color="' + hex(hsl(h + 40, 80, 50)) + '" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="g4"><stop offset="0" stop-color="' + hex(hsl(h - 30, 80, 60)) + '" stop-opacity="0.35"/><stop offset="1" stop-color="' + hex(hsl(h - 30, 80, 60)) + '" stop-opacity="0"/></radialGradient>' +
    '</defs><rect width="2560" height="1440" fill="url(#g1)"/>' + fn(h) + '</svg>';
  fs.writeFileSync(path.join(wpDir, id + '.svg'), svg);
  add('Wallpapers', 'wp-' + id, pn + ' ' + style.charAt(0).toUpperCase() + style.slice(1), 'A generated RIVEN wallpaper.', 'shell',
      { key: 'wallpaper', on: 'image:/usr/share/riven/wallpapers/gen/' + id + '.svg', off: 'living:riven' },
      { group: 'wallpaper', exclusive: true, swatch: hex(hsl(h, 70, 45)) });
  wpn++;
}

// ---------------------------------------------------------------- 10. look: icons and pointer themes
for (const [t, n] of [['Papirus-Dark', 'Icons: Papirus Dark'], ['Papirus', 'Icons: Papirus'], ['Papirus-Light', 'Icons: Papirus Light'], ['breeze-dark', 'Icons: Breeze Dark'], ['breeze', 'Icons: Breeze']])
  add('Look', 'icons-' + slug(t), n, 'Icon theme for apps and files.', 'kconfig', { file: 'kdeglobals', group: 'Icons', key: 'Theme', on: t, off: 'Papirus-Dark', reload: 'none' },
      { group: 'icons', exclusive: true, default: t === 'Papirus-Dark', requires: '/usr/share/icons/' + t });
for (const [t, n] of [['Bibata-Modern-Ice', 'Pointer: Bibata Ice'], ['Bibata-Modern-Classic', 'Pointer: Bibata Classic'], ['Bibata-Original-Ice', 'Pointer: Bibata Original Ice'], ['breeze_cursors', 'Pointer: Breeze']])
  add('Look', 'cursor-' + slug(t), n, 'Mouse pointer style.', 'kconfig', { file: 'kcminputrc', group: 'Mouse', key: 'cursorTheme', on: t, off: 'Bibata-Modern-Ice', reload: 'kwin' },
      { group: 'cursor-theme', exclusive: true, default: t === 'Bibata-Modern-Ice', requires: '/usr/share/icons/' + t + '/cursors' });
for (const [v, n] of [['digital', 'Desktop clock: digital'], ['analog', 'Desktop clock: analog'], ['minimal', 'Desktop clock: minimal'], ['words', 'Desktop clock: in words'], ['binary', 'Desktop clock: binary']])
  add('Look', 'deskclock-' + v, n, 'Style of the clock widget.', 'shell', { key: 'clockStyle', on: v, off: 'digital' }, { group: 'clock-style', exclusive: true, default: v === 'digital' });
for (const [v, n] of [['top-right', 'Notifications: top right'], ['top-center', 'Notifications: top centre'], ['bottom-right', 'Notifications: bottom right']])
  add('Look', 'notif-' + v, n, 'Where notifications appear.', 'shell', { key: 'notifyPosition', on: v, off: 'top-right' }, { group: 'notif-pos', exclusive: true, default: v === 'top-right' });

// ---------------------------------------------------------------- 11. terminal profile, text editor, screenshots
for (const [v, n] of [['10', 'Terminal font size 10'], ['11', 'Terminal font size 11'], ['12', 'Terminal font size 12'], ['14', 'Terminal font size 14'], ['16', 'Terminal font size 16']])
  add('Terminal', 'konsole-font-' + v, n, 'Size of the terminal text.', 'konsoleProfile', { group: 'Appearance', key: 'Font', value: 'JetBrains Mono,' + v + ',-1,5,400,0,0,0,0,0,0,0,0,0,0,1' },
      { group: 'konsole-font', exclusive: true, default: v === '11' });
for (const [v, n] of [['0', 'Terminal cursor: block'], ['1', 'Terminal cursor: line'], ['2', 'Terminal cursor: underline']])
  add('Terminal', 'konsole-cursor-' + v, n, 'Shape of the terminal cursor.', 'konsoleProfile', { group: 'Cursor Options', key: 'CursorShape', value: v },
      { group: 'konsole-cursor', exclusive: true, default: v === '0' });
add('Terminal', 'konsole-blink', 'Terminal: blinking cursor', 'The cursor blinks.', 'konsoleProfile', { group: 'Terminal Features', key: 'BlinkingCursorEnabled', value: 'true', off: 'false' }, { default: true });
add('Terminal', 'konsole-scrollback', 'Terminal: unlimited scrollback', 'Keep every line of output.', 'konsoleProfile', { group: 'Scrolling', key: 'HistoryMode', value: '2', off: '1' });
add('Terminal', 'konsole-no-bell', 'Terminal: no bell', 'Silence the terminal bell.', 'konsoleProfile', { group: 'Terminal Features', key: 'BellMode', value: '3', off: '0' });
add('Terminal', 'konsole-margin', 'Terminal: roomy margins', 'More space around the text.', 'konsoleProfile', { group: 'General', key: 'TerminalMargin', value: '12', off: '1' }, { default: true });
for (const [key, n, d, on] of [['Line Numbers', 'Editor: line numbers', 'Numbers in the left margin.', 'true'], ['Show Whitespace Indicators', 'Editor: show spaces and tabs', 'Dots for spaces, arrows for tabs.', 'true'],
  ['Dynamic Word Wrap', 'Editor: wrap long lines', 'Long lines wrap at the window edge.', 'true'], ['Scroll Bar MiniMap', 'Editor: minimap', 'A small map of the file next to the scroll bar.', 'true'],
  ['Show Indentation Lines', 'Editor: indentation guides', 'Thin lines show indentation levels.', 'true'], ['Smart Copy Cut', 'Editor: copy the line with nothing selected', 'Ctrl+C copies the whole line.', 'true']])
  // default = Notepad's RIVEN default in /etc/xdg/kwriterc (word wrap on)
  add('Files and apps', 'kwrite-' + slug(key), n, d, 'kconfig', { file: 'kwriterc', group: 'KTextEditor View', key, on, off: 'false', reload: 'none' },
      { requires: '/usr/bin/kwrite', ...(key === 'Dynamic Word Wrap' ? { default: true } : {}) });
// Spectacle 6.3 keys (spectacle.kcfg); defaults = the Snipping Tool's RIVEN defaults in /etc/xdg/spectaclerc.
// The ids keep the old key names (copyImageToClipboard is now the clipboardGroup choice) so saved states still match.
for (const [id, key, n, d, on, off, def] of [
  ['copyImageToClipboard', 'clipboardGroup', 'Screenshots: copy to clipboard', 'Every screenshot is copied right away.', 'PostScreenshotCopyImage', 'PostScreenshotDoNothing', true],
  ['autoSaveImage', 'autoSaveImage', 'Screenshots: save automatically', 'Saved to Pictures/Screenshots without asking.', 'true', 'false', true],
  ['showMagnifier', 'showMagnifier', 'Screenshots: magnifier while selecting', 'Zoom in on the pointer to select exactly.', 'ShowMagnifierAlways', 'ShowMagnifierShiftHeld', false],
  ['useReleaseToCapture', 'useReleaseToCapture', 'Screenshots: capture on release', 'Taking the shot as soon as you let go.', 'true', 'false', true],
  ['rememberSelectionRect', 'rememberSelectionRect', 'Screenshots: remember the area', 'The last area is pre-selected next time.', 'Always', 'UntilClosed', false]])
  add('Files and apps', 'spectacle-' + slug(id), n, d, 'kconfig', { file: 'spectaclerc', group: 'General', key, on, off, reload: 'none' }, def ? { default: true } : {});

// ---------------------------------------------------------------- 12. individual sounds and privacy touches
for (const [v, n] of [['notify', 'Sound: notifications'], ['login', 'Sound: login'], ['logout', 'Sound: logout'], ['device-in', 'Sound: device plugged in'],
  ['device-out', 'Sound: device removed'], ['screenshot', 'Sound: screenshot'], ['error', 'Sound: errors']])
  add('Sounds', 'mute-' + v, n, 'Switch off to silence just this sound.', 'shellListOff', { key: 'mutedSounds', item: v }, { default: true });
add('Privacy touches', 'clip-clear-lock', 'Clear clipboard history when locking', 'Super+V history is emptied when the screen locks.', 'shell', { key: 'clipClearOnLock', on: true, off: false });
add('Privacy touches', 'recent-files-off', 'Do not remember recent files', 'KDE apps keep no list of recently opened files.', 'kconfig',
    { file: 'kdeglobals', group: 'RecentDocuments', key: 'UseRecent', on: 'false', off: 'true', reload: 'none' });
add('Privacy touches', 'thumbs-off', 'No file thumbnails', 'Files does not make picture previews (nothing cached).', 'kconfig',
    { file: 'dolphinrc', group: 'PreviewSettings', key: 'Plugins', on: '', off: 'imagethumbnail,jpegthumbnail,svgthumbnail,directorythumbnail', reload: 'none' });

// ---------------------------------------------------------------- 13. 2026-12-06: taskbar looks, Firefox looks, 500 terminal themes,
// more search shortcuts, emoji shortcuts. Sources (argv[3] = folder with konsole/ and gemoji.json):
//   konsole/  github.com/mbadolato/iTerm2-Color-Schemes (MIT)   gemoji.json  github.com/github/gemoji (MIT)
const src = process.argv[3] && fs.existsSync(process.argv[3]) ? process.argv[3] : null;
if (!src) console.warn('build-catalog: no sources folder (argv[3]); terminal themes and emoji shortcuts are left out');

// Taskbar: real shell settings (Dock.qml reads dockStyle / dockRadius)
for (const [v, n, d, def] of [['prime', 'Taskbar: Prime glass', 'Dark glass with the RIVEN cut corner.', true],
  ['liquid', 'Taskbar: liquid glass', 'Very see-through glass with a bright rim and a sheen, like light in a curved pane.'],
  ['clear', 'Taskbar: clear', 'Almost invisible; just the icons over your wallpaper.'], ['solid', 'Taskbar: solid', 'Opaque, no see-through (easiest to read).']])
  add('Taskbar', 'taskbar-' + v, n, d, 'shell', { key: 'dockStyle', on: v, off: 'prime' }, { group: 'taskbar-style', exclusive: true, default: !!def });
for (const [v, n, d, def] of [['27', 'Taskbar: pill corners', 'Fully round ends.'], ['20', 'Taskbar: round corners', 'Softly rounded.'],
  ['16', 'Taskbar: standard corners', 'The Prime look.', true], ['8', 'Taskbar: slight corners', 'Barely rounded.'], ['2', 'Taskbar: square corners', 'Sharp edges.']])
  add('Taskbar', 'taskbar-radius-' + v, n, d, 'shell', { key: 'dockRadius', on: Number(v), off: 16 }, { group: 'taskbar-radius', exclusive: true, default: !!def });
add('Taskbar', 'taskbar-autohide', 'Taskbar: hide until the mouse is at the bottom', 'More room for windows.', 'shell', { key: 'dockAutoHide', on: true, off: false });
for (const [v, n] of [['36', 'Taskbar: small icons'], ['44', 'Taskbar: normal icons'], ['54', 'Taskbar: large icons']])
  add('Taskbar', 'taskbar-size-' + v, n, 'Scales the whole taskbar.', 'shell', { key: 'dockIconSize', on: Number(v), off: 44 }, { group: 'taskbar-size', exclusive: true, default: v === '44' });

// Firefox look (userChrome.css, managed block; Firefox applies it at its next start)
const ffCss = [
  ['standard-tabs', 'Browser: standard tabs', "The browser's own tab shape.", '', 'tab-shape'],
  ['rounded-tabs', 'Browser: rounded tab corners', 'Tabs get softly rounded corners.', '.tab-background { border-radius: 10px !important; }', 'tab-shape'],
  ['pill-tabs', 'Browser: pill-shaped tabs', 'Fully rounded tabs.', '.tab-background { border-radius: 999px !important; }', 'tab-shape'],
  ['square-tabs', 'Browser: square tabs', 'No rounding at all (RIVEN default).', '.tab-background { border-radius: 0 !important; }', 'tab-shape', true],
  ['round-urlbar', 'Browser: round address bar', 'A pill-shaped address bar.', '#urlbar-background { border-radius: 999px !important; } #searchbar { border-radius: 999px !important; }'],
  ['accent-tab', 'Browser: violet active tab', 'The tab you are on is filled with the RIVEN violet.', '.tabbrowser-tab[selected] .tab-background { background: #713BDE !important; } .tabbrowser-tab[selected] .tab-label { color: #fff !important; }'],
  ['close-on-hover', 'Browser: close buttons on hover only', 'Tab close buttons appear when you point at a tab.', '.tabbrowser-tab:not(:hover):not([selected]) .tab-close-button { display: none !important; }'],
  ['compact-tabs', 'Browser: compact tabs', 'Lower tabs, more room for pages.', ':root { --tab-min-height: 28px !important; } .tab-background { margin-block: 2px !important; }'],
  ['no-alltabs', 'Browser: hide the tab list button', 'Removes the arrow at the end of the tab bar.', '#alltabs-button { display: none !important; }'],
  ['no-view', 'Browser: hide Firefox View', 'Removes the Firefox View button.', '#firefox-view-button { display: none !important; }'],
  ['tab-shadow', 'Browser: floating active tab', 'A soft shadow under the tab you are on.', '.tabbrowser-tab[selected] .tab-background { box-shadow: 0 2px 10px rgba(0,0,0,.45) !important; }'],
  ['thin-tabs-line', 'Browser: no tab separators', 'Removes the thin lines between tabs.', '.tabbrowser-tab::after, .tabbrowser-tab::before { border: none !important; opacity: 0 !important; }'],
  ['round-menus', 'Browser: round menus', 'Rounded corners on menus and popups.', 'menupopup, panel { --panel-border-radius: 12px !important; }'],
];
for (const [id, n, d, css, group, def] of ffCss)
  add('Browser look', 'ffcss-' + id, n, d, 'firefoxCss', { css }, group ? { group, exclusive: true, default: !!def } : {});

// 500 terminal themes from iTerm2-Color-Schemes (konsole folder), installed as Term-<slug>.colorscheme
let termCount = 0;
if (src && fs.existsSync(path.join(src, 'konsole'))) {
  const files = fs.readdirSync(path.join(src, 'konsole')).filter((f) => f.endsWith('.colorscheme'));
  const famous = /^(dracula|nord|gruvbox|catppuccin|tokyo ?night|solarized|monokai|one ?dark|one ?half|material|ayu|everforest|kanagawa|ros[eé] ?pine|github|night ?owl|cobalt|tomorrow|oceanic|snazzy|synthwave|homebrew|ubuntu|atom|spacegray|zenburn|jellybeans|molokai|afterglow|andromeda|nightfox|carbonfox|dawnfox|duskfox|nova|horizon|iceberg|kanagawa|melange|moonfly|nightfly|oxocarbon|poimandres|sonokai|vesper|wombat|xcode|vs ?code|visual studio|panda|palenight|cyberpunk|hacker|matrix|retro|vaporwave|blue ?berry|apple|pro|espresso|chalk|seti|tango|xterm|vibrant|smyck|spacedust|twilight|zenwritten|kitty|alacritty|wez)/i;
  const okFile = (t) => t.length < 12000 && /\[Background\]/.test(t) && /\[Foreground\]/.test(t) && !/[^\x09\x0a\x0d\x20-\x7e -￿]/.test(t);
  const pick = files.filter((f) => famous.test(f)).concat(files.filter((f) => !famous.test(f)).sort((a, b) => a.length - b.length || a.localeCompare(b)));
  const seen = new Set();
  for (const f of pick) {
    if (termCount >= 500) break;
    const name = f.replace(/\.colorscheme$/, '');
    const s = slug(name);
    if (!s || seen.has(s)) continue;
    const t = fs.readFileSync(path.join(src, 'konsole', f), 'utf8');
    if (!okFile(t)) continue;
    const bg = /\[Background\][^\[]*?Color=(\d+),(\d+),(\d+)/.exec(t);
    const light = bg ? (0.299 * bg[1] + 0.587 * bg[2] + 0.114 * bg[3]) > 140 : false;
    const body = /^Description=/m.test(t) ? t.replace(/^Description=.*$/m, 'Description=' + name) : t.replace(/\[General\]\n?/, '[General]\nDescription=' + name + '\n');
    fs.writeFileSync(path.join(konsoleDir, `Term-${s}.colorscheme`), body);
    seen.add(s);
    add('Terminal themes', 'termx-' + s, 'Terminal: ' + name, (light ? 'A light theme' : 'A dark theme') + ' (iTerm2-Color-Schemes).', 'konsoleScheme', { scheme: `Term-${s}` }, { group: 'terminal-theme', exclusive: true });
    termCount++;
  }
  fs.copyFileSync(path.join(src, 'konsole', 'LICENSE'), path.join(outDir, 'TERMINAL-THEMES-LICENSE'));
}

// 300 more search shortcuts: well-known sites matched against Kagi's list
const popular2 = ('aws azure ovh ionos godaddy tumblr vimeo dailymotion rumble odysee kick mixcloud audiomack deezer tidal qobuz pandora iheart tunein radio '
  + 'shazam songkick ticketmaster stubhub eventbrite meetup nextdoor craigslist offerup gumtree kijiji leboncoin vinted depop poshmark mercari grailed stockx goat '
  + 'zalando asos hm uniqlo zara nike adidas newbalance decathlon rei patagonia lego toysrus target costco samsclub homedepot lowes wayfair overstock '
  + 'chewy petco petsmart instacart doordash ubereats grubhub deliveroo justeat lieferando opentable resy uber lyft bolt lime citymapper moovit waze '
  + 'hotels expedia trivago agoda hostelworld vrbo couchsurfing ryanair easyjet lufthansa delta united aa southwest emirates qatar klm airfrance '
  + 'flightradar flightaware seatguru amtrak eurostar trainline omio flixbus greyhound blablacar '
  + 'linkedin xing angellist crunchbase pitchbook sec edgar morningstar seekingalpha marketwatch investing zacks finviz stocktwits robinhood '
  + 'coinbase binance kraken coingecko messari defillama dune opensea '
  + 'nature science cell plos jstor springer wiley elsevier sciencedirect semanticscholar researchgate orcid doi crossref biorxiv medrxiv ssrn '
  + 'wikidata wikivoyage wikispecies wikisource wikibooks commons metawiki wikiquote britannica ency worldcat gutenberg standardebooks openlibrary '
  + 'libgen annas zlib audible scribd kindle bookdepository abebooks thriftbooks barnesnoble waterstones '
  + 'merriam oxford cambridge collins dictionary vocabulary rhymezone onelook wordreference forvo youglish glosbe tatoeba jisho '
  + 'duolingo memrise anki quizlet chegg brainly sparknotes cliffsnotes litcharts '
  + 'pcpartpicker userbenchmark passmark notebookcheck anandtech tomshardware techpowerup gsmarena phonearena dxomark rtings '
  + 'ifixit howtogeek lifehacker makeuseof alternativeto slant softpedia filehippo chocolatey winget scoop homebrew brew macports '
  + 'repology pkgs debpkg launchpad fedora opensuse gentoo nixos nixpkgs alpine void freebsd openbsd archwiki gentoowiki '
  + 'distrowatch phoronix lwn lkml kernel bugzilla '
  + 'docs rustdoc docsrs godoc pkggo hackage cpan rubygems packagist nuget maven gradle cocoapods pub cran bioconductor '
  + 'kotlin swift dart elixir hexdocs erlang haskell ocaml julia matlab r perl ruby rails django flask fastapi spring laravel symfony '
  + 'devdocs cppreference cplusplus llvm gcc cmake meson ninja git gitscm githubcode githubissues gitlabissues '
  + 'stackshare libraries snyk osv deps socket bundlephobia npmtrends unpkg jsdelivr cdnjs '
  + 'regex101 jsonlint jwt base64 crontab explainshell tldr cheatsh shellcheck godbolt '
  + 'speedtest fast ookla icanhazip bgp peeringdb ripe arin lacnic apnic hurricane '
  + 'urlscan hybrid anyrun malwarebazaar abuseipdb greynoise otx threatfox urlhaus phishtank '
  + 'cvss mitre attack capec cwe nist owasp '
  + 'zoom teams meet webex jitsi '
  + 'canva photopea remove pixlr tinypng squoosh '
  + 'freesound zapsplat incompetech musopen imslp '
  + 'rawg vndb tvtropes fandom wikia tvdb tmdb trakt simkl myanimelist kitsu mangadex '
  + 'chess24 chessable chessgames ').split(/\s+/).filter(Boolean);
let pc2 = 0;
for (const t of popular2) {
  if (pc2 >= 300) break;
  const b = byT.get(t);
  if (!b || items.some((i) => i.id === 'bang-' + slug(t))) continue;
  add('Search shortcuts', 'bang-' + slug(t), `!${t} · ${b.s}`, b.u.replace('{{{s}}}', '…'), 'bang', { trigger: t }, { default: true });
  pc2++;
}

// Emoji shortcuts: :alias copies the emoji (gemoji), the ones not already in the list
let emojiCount = 0;
if (src && fs.existsSync(path.join(src, 'gemoji.json'))) {
  const have = new Set(snippets.map(([k]) => k)), haveV = new Set(snippets.map(([, v]) => v));
  const order = ['Smileys & Emotion', 'People & Body', 'Animals & Nature', 'Food & Drink', 'Activities', 'Travel & Places', 'Objects', 'Symbols'];
  const em = JSON.parse(fs.readFileSync(path.join(src, 'gemoji.json'), 'utf8'))
    .filter((e) => order.includes(e.category) && e.aliases && e.aliases[0] && /^[a-z0-9_]+$/.test(e.aliases[0]))
    .sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  for (const e of em) {
    if (emojiCount >= 320) break;
    const k = e.aliases[0];
    if (have.has(k) || haveV.has(e.emoji) || items.some((i) => i.id === 'snip-' + slug(k))) continue;
    snippets.push([k, e.emoji]); have.add(k);
    add('Emoji shortcuts', 'snip-' + slug(k), ':' + k, e.emoji + '  ' + (e.description || ''), 'snippet', { key: k }, { default: true });
    emojiCount++;
  }
  fs.writeFileSync(path.join(outDir, 'EMOJI-LICENSE'), 'Emoji names: https://github.com/github/gemoji\nMIT License, Copyright (c) 2019 GitHub, Inc.\n');
}
fs.writeFileSync(path.join(outDir, 'snippets.json'), JSON.stringify(snippets.map(([k, v]) => ({ k, v }))));
console.log(JSON.stringify({ added: { taskbar: items.filter((i) => i.category === 'Taskbar').length, firefoxLook: ffCss.length, terminalThemes: termCount, searchShortcuts: pc2, emoji: emojiCount } }));

// ---------------------------------------------------------------- write
const ids = new Set();
for (const it of items) { if (ids.has(it.id)) throw new Error('duplicate id ' + it.id); ids.add(it.id); }
const cats = [...new Set(items.map((i) => i.category))];
fs.writeFileSync(path.join(outDir, 'catalog.json'), JSON.stringify({ version: 1, categories: cats, items }));
const counts = Object.fromEntries(cats.map((c) => [c, items.filter((i) => i.category === c).length]));
console.log(JSON.stringify({ total: items.length, bangs: bangs.length, popularBangs: pc, counts }, null, 1));
