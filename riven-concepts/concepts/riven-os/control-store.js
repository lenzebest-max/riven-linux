/* RIVEN OS Preview · module "control-store": the RIVEN Control Center window (search + sidebar of
   sections and pages, every page) and the Store window (Home / Apps / Gaming / Add-ons / Library, app pages).
   Real sources: control/Main.qml, control/*Page.qml, Card.qml, SettingRow.qml, HeroCard.qml, PillButton.qml,
   SwitchControl.qml, control/StoreWindow.qml; data from /usr/share/riven/addons/catalog.json and
   /usr/share/riven/security/toolkit.json. Owns: the bodies of the 'control' and 'store' windows.
   Sample hardware = Len's PC (Ryzen 5 7500X3D, RTX 5060 Ti, LG 34" 3440x1440). Nothing acts on the real computer. */
(function () {
  'use strict';
  const R = window.Riven, RO = window.RO;

  // Control Center sidebar, copied from control/Main.qml (sections + pages, li = line icon, k = search keywords).
  const SECTIONS = { dev: 'Device', look: 'Personal', apps: 'Apps', sec: 'Privacy & security', care: 'Maintenance', start: 'Get started' };
  const PAGES = [
    { s: 'dev', id: 'system', t: 'System', li: 'cpu', k: 'about hardware info cpu gpu memory specs overview' },
    { s: 'dev', id: 'display', t: 'Display', li: 'display', k: 'screen resolution refresh rate scale hdr vrr monitor rotation' },
    { s: 'dev', id: 'sound', t: 'Sound', li: 'volume', k: 'audio volume output speaker headphones microphone input' },
    { s: 'dev', id: 'network', t: 'Network', li: 'wifi', k: 'wifi wi-fi wireless ethernet vpn internet airplane' },
    { s: 'dev', id: 'bluetooth', t: 'Bluetooth', li: 'bluetooth', k: 'devices headphones controller' },
    { s: 'dev', id: 'power', t: 'Power', li: 'battery', k: 'battery power profile performance brightness sleep shutdown' },
    { s: 'dev', id: 'storage', t: 'Storage', li: 'disk', k: 'disk drive space partitions usb' },
    { s: 'look', id: 'appearance', t: 'Appearance', li: 'palette', k: 'accent colour color wallpaper living effects blur transparency animation dock clock theme import export' },
    { s: 'look', id: 'addons', t: 'Add-ons', li: 'cube', k: 'addons add-ons tweaks extras effects corners accent colours themes terminal wallpapers widgets sounds shortcuts emoji bangs firefox librewolf browser' },
    { s: 'look', id: 'environments', t: 'Environments', li: 'tile', k: 'work gaming developer creator cyber cybersecurity mode layout' },
    { s: 'apps', id: 'store', t: 'App Store', li: 'apphub', k: 'store apps install software flathub debian download get' },
    { s: 'apps', id: 'games', t: 'Gaming Center', li: 'gaming', k: 'games gaming steam proton lutris heroic epic gog gamemode game mode mangohud fps controller wine' },
    { s: 'apps', id: 'processes', t: 'Task Manager', li: 'gauge', k: 'processes kill end task cpu memory usage' },
    { s: 'apps', id: 'services', t: 'Startup & services', li: 'sliders', k: 'startup autostart services systemd daemons' },
    { s: 'sec', id: 'privacy', t: 'Privacy Center', li: 'privacy', k: 'privacy firewall ports dns encrypted adblock tracker tor onion opensnitch telemetry traces vault' },
    { s: 'sec', id: 'security', t: 'Security Center', li: 'security', k: 'security antivirus malware virus scan scanner miner cryptominer crypto rootkit quarantine threat clamav' },
    { s: 'sec', id: 'netscope', t: 'NetScope', li: 'radar', k: 'netscope connections network traffic who is connecting ports listening monitor spy apps internet servers vpn' },
    { s: 'sec', id: 'toolkit', t: 'Security toolkit', li: 'key', k: 'tools pentest nmap john ripper wireshark hashcat hydra aircrack sqlmap nikto forensics hacking' },
    { s: 'care', id: 'updates', t: 'Update Center', li: 'update', k: 'update updates upgrade security patch firmware flatpak apt' },
    { s: 'care', id: 'doctor', t: 'System Doctor', li: 'doctor', k: 'doctor health check problems fix disk space battery temperature services repair' },
    { s: 'care', id: 'drivers', t: 'Driver Manager', li: 'chip', k: 'drivers nvidia amd intel wifi firmware graphics microcode broadcom' },
    { s: 'care', id: 'backup', t: 'Backup to a drive', li: 'usb', k: 'backup usb drive external copy files restore daily' },
    { s: 'care', id: 'recovery', t: 'Backup & recovery', li: 'restore', k: 'backup restore snapshot rollback recovery undo update btrfs' },
    { s: 'start', id: 'welcome', t: 'Welcome', li: 'star', k: 'welcome start setup first tour begin' },
    { s: 'start', id: 'move', t: 'RIVEN Move', li: 'migrate', k: 'move migrate migration transfer windows mac macos linux import passwords browser chrome edge files apps wifi switch old computer' },
  ];
  RO.control = { SECTIONS, PAGES };

  // Add-on catalog: /usr/share/riven/addons/catalog.json (2060 items; big categories trimmed to 24 rows here).
  // Row = [id, category index, name, desc, exclusive group, on by default, swatch]
  const ADDON_CATS = ["Window effects","Window behaviour","Files and apps","Desktop and dock","Input","Fun touches","Ambient scenes","Desktop widgets","Quick settings","Sounds","Accent colours","Terminal themes","Browser","Launcher","Search shortcuts","Text shortcuts","Wallpapers","Look","Terminal","Privacy touches","Taskbar","Browser look","Emoji shortcuts"];
  const ADDON_COUNTS = [28,46,22,37,14,7,9,17,7,18,114,541,30,4,406,323,60,16,12,3,13,13,320];
  const ADDON_TOTAL = 2060, ADDON_ON = 1133;
  const ADDON_ROWS = [["kwin-wobblywindows",0,"Wobbly windows","Windows wobble like jelly while you drag them.","",0],["kwin-magiclamp",0,"Magic lamp minimise","Windows pour into the dock like a genie.","kwin-minimize",1],["kwin-squash",0,"Squash minimise","Windows squash down into the dock.","kwin-minimize",0],["kwin-glide",0,"Glide open","New windows glide in, tilting slightly.","kwin-open",0],["kwin-scale",0,"Scale open","New windows grow from slightly smaller.","kwin-open",1],["kwin-fade",0,"Fade open","New windows fade in.","kwin-open",0],["kwin-sheet",0,"Sheet dialogs","Dialogs slide down from their parent window like a sheet.","",0],["kwin-fallapart",0,"Fall apart","Closed windows break into pieces.","",0],["kwin-blur",0,"Blur behind glass","Panels and menus blur what is behind them.","",1],["kwin-contrast",0,"Contrast behind glass","Keeps text on glass panels readable.","",1],["kwin-translucency",0,"See-through while moving","Windows turn translucent while you move them.","",0],["kwin-dimscreen",0,"Dim for admin prompts","Darkens the screen when a password is asked.","",1],["kwin-diminactive",0,"Dim inactive windows","Windows you are not using are slightly darker.","",0],["kwin-slidingpopups",0,"Sliding pop-ups","Pop-ups slide in from the edge they belong to.","",0],["kwin-fadingpopups",0,"Fading pop-ups","Menus and tooltips fade in and out.","",0],["kwin-snaphelper",0,"Snap guides","Shows the screen centre while you move a window.","",0],["kwin-trackmouse",0,"Find the pointer (Meta+Ctrl)","Hold Meta+Ctrl to show rings around the pointer.","",0],["kwin-mouseclick",0,"Show clicks","Draws a ring at every click: good for screen recordings.","",0],["kwin-mousemark",0,"Draw on screen","Hold Meta+Shift and drag to draw on top of everything.","",0],["kwin-magnifier",0,"Magnifier","Meta+= magnifies the area around the pointer.","",0],["kwin-zoom",0,"Zoom","Meta+Plus zooms the whole screen.","",1],["kwin-thumbnailaside",0,"Thumbnail aside","Keep a live thumbnail of a window at the screen edge.","",0],["kwin-windowaperture",0,"Window aperture","Show Desktop moves windows to the corners.","",0],["kwin-startupfeedback",0,"Launch feedback","A bouncing icon follows the pointer while an app starts.","",1],["kwin-hidecursor",0,"Hide idle pointer","The pointer hides while you type.","",0],["kwin-touchpoints",0,"Show touches","Shows where you touch a touchscreen.","",0],["kwin-shakecursor",0,"Shake to find the pointer","Shake the mouse and the pointer grows.","",1],["kwin-colorblindnesscorrection",0,"Colour-blindness correction","Shifts colours for protanopia, deuteranopia or tritanopia.","",0],["kwin-opt-focus-clicktofocus",1,"Click to focus","A window gets the keyboard when you click it.","kwin-focus",1],["kwin-opt-focus-focusfollowsmouse",1,"Focus follows the mouse","The window under the pointer gets the keyboard.","kwin-focus",0],["kwin-opt-focus-focusundermouse",1,"Focus strictly under the mouse","Always the window under the pointer, even over the desktop.","kwin-focus",0],["kwin-opt-autoraise",1,"Raise on hover","Windows come to the front when the pointer rests on them.","",0],["kwin-opt-edge-maximize",1,"Drag to top to maximise","Drop a window on the top edge to maximise it.","",1],["kwin-opt-edge-tiling",1,"Drag to sides to tile","Drop a window on a side to fill half the screen.","",1],["kwin-opt-border-snap",1,"Magnetic screen edges","Windows snap to the screen edges.","",1],["kwin-opt-window-snap",1,"Magnetic window edges","Windows snap to each other.","",1],["kwin-opt-center-snap",1,"Magnetic centre","Windows snap to the middle of the screen.","",0],["kwin-opt-rollover",1,"Wrap around desktops","Going past the last desktop brings you to the first.","",0],["kwin-opt-separate-focus",1,"Separate focus per screen","Each screen keeps its own active window.","",0],["kwin-opt-allow-tearing",1,"Allow tearing in games","Lowest input lag for full-screen games (may tear).","",0],["kwin-opt-dblclick-maximize",1,"Double-click title: maximise","What a double-click on a title bar does.","kwin-dbl",1],["kwin-opt-dblclick-minimize",1,"Double-click title: minimise","What a double-click on a title bar does.","kwin-dbl",0],["kwin-opt-dblclick-shade",1,"Double-click title: roll up","What a double-click on a title bar does.","kwin-dbl",0],["kwin-opt-desktops-1",1,"1 virtual desktop","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",1],["kwin-opt-desktops-2",1,"2 virtual desktops","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",0],["kwin-opt-desktops-3",1,"3 virtual desktops","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",0],["kwin-opt-desktops-4",1,"4 virtual desktops","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",0],["kwin-opt-desktops-6",1,"6 virtual desktops","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",0],["kwin-opt-desktops-9",1,"9 virtual desktops","How many desktops Overview and Super+Ctrl+arrows switch between.","kwin-desktops",0],["kwin-opt-desktop-rows-2",1,"Desktops in two rows","Arrange virtual desktops in a grid of two rows.","",0],["kwin-opt-tabbox-thumbnail-grid",1,"Alt+Tab: thumbnail grid","How the window switcher looks.","kwin-tabbox",1],["kwin-opt-tabbox-big-icons",1,"Alt+Tab: big icons","How the window switcher looks.","kwin-tabbox",0],["kwin-opt-tabbox-compact",1,"Alt+Tab: compact list","How the window switcher looks.","kwin-tabbox",0],["kwin-opt-tabbox-desktop-only",1,"Alt+Tab: this desktop only","Only switch between windows on the current desktop.","",1],["kwin-opt-buttons-left",1,"Window buttons on the left","Close, minimise and maximise on the left, like a Mac.","",0],["kwin-opt-border-tiny",1,"Thin window borders","Width of the window frame.","kwin-border",0],["kwin-opt-border-normal",1,"Normal window borders","Width of the window frame.","kwin-border",1],["kwin-opt-border-large",1,"Wide window borders (easy to grab)","Width of the window frame.","kwin-border",0],["kwin-opt-corner-topleft-showdesktop",1,"Top-left corner shows the desktop","Push the pointer into this corner.","corner-topleft",0],["kwin-opt-corner-topleft-lockscreen",1,"Top-left corner locks the screen","Push the pointer into this corner.","corner-topleft",0],["kwin-opt-corner-topleft-none",1,"Top-left corner does nothing","Push the pointer into this corner.","corner-topleft",0],["kwin-opt-corner-topleft-overview",1,"Top-left corner opens Overview","Push the pointer into this corner to see all windows.","corner-topleft",1],["kwin-opt-corner-topright-showdesktop",1,"Top-right corner shows the desktop","Push the pointer into this corner.","corner-topright",0],["kwin-opt-corner-topright-lockscreen",1,"Top-right corner locks the screen","Push the pointer into this corner.","corner-topright",0],["kwin-opt-corner-topright-none",1,"Top-right corner does nothing","Push the pointer into this corner.","corner-topright",1],["kwin-opt-corner-topright-overview",1,"Top-right corner opens Overview","Push the pointer into this corner to see all windows.","corner-topright",0],["kwin-opt-corner-bottomleft-showdesktop",1,"Bottom-left corner shows the desktop","Push the pointer into this corner.","corner-bottomleft",0],["kwin-opt-corner-bottomleft-lockscreen",1,"Bottom-left corner locks the screen","Push the pointer into this corner.","corner-bottomleft",0],["kwin-opt-corner-bottomleft-none",1,"Bottom-left corner does nothing","Push the pointer into this corner.","corner-bottomleft",1],["kwin-opt-corner-bottomleft-overview",1,"Bottom-left corner opens Overview","Push the pointer into this corner to see all windows.","corner-bottomleft",0],["kwin-opt-corner-bottomright-showdesktop",1,"Bottom-right corner shows the desktop","Push the pointer into this corner.","corner-bottomright",0],["kwin-opt-corner-bottomright-lockscreen",1,"Bottom-right corner locks the screen","Push the pointer into this corner.","corner-bottomright",0],["kwin-opt-corner-bottomright-none",1,"Bottom-right corner does nothing","Push the pointer into this corner.","corner-bottomright",1],["kwin-opt-corner-bottomright-overview",1,"Bottom-right corner opens Overview","Push the pointer into this corner to see all windows.","corner-bottomright",0],["kde-single-click",2,"Open files with one click","Single-click opens files and folders.","",0],["kde-anim-0-5",3,"Fast animations","Speed of window and app animations.","anim-speed",0],["kde-anim-1",3,"Normal animation speed","Speed of window and app animations.","anim-speed",1],["kde-anim-2",3,"Slow, smooth animations","Speed of window and app animations.","anim-speed",0],["dolphin-showfullpath",2,"Files: show the full path","The location bar shows /home/you/... instead of buttons.","",0],["dolphin-browsethrougharchives",2,"Files: open zip files like folders","Browse inside .zip and .tar files without extracting.","",0],["dolphin-confirmclosingmultipletabs",2,"Files: ask before closing tabs","Ask before closing a window with several tabs.","",0],["dolphin-openexternallycalledfolderinnewtab",2,"Files: new folders open as tabs","Folders opened from other apps open in a new tab.","",0],["dolphin-showzoomslider",2,"Files: zoom slider","A slider in the status bar for icon size.","",0],["dolphin-rememberopenedtabs",2,"Files: remember tabs","Files reopens the tabs you had last time.","",0],["dolphin-showspaceinfo",2,"Files: free space bar","Shows how much space is left on the drive.","",0],["dolphin-showselectiontoggle",2,"Files: selection checkmarks","A checkmark on each file for selecting with the mouse.","",0],["konsole-tabs-bottom",2,"Terminal: tabs at the bottom","Terminal tabs sit below the text.","",0],["konsole-no-menubar",2,"Terminal: no menu bar","More room for text; menus stay in the right-click menu.","",1],["cursor-size-24",4,"Pointer size 24","Size of the mouse pointer.","cursor-size",1],["cursor-size-32",4,"Pointer size 32","Size of the mouse pointer.","cursor-size",0],["cursor-size-48",4,"Pointer size 48","Size of the mouse pointer.","cursor-size",0],["cursor-size-64",4,"Pointer size 64","Size of the mouse pointer.","cursor-size",0],["keyrepeat-fast-key-repeat",4,"Fast key repeat","How fast a held key repeats.","keyrepeat",0],["keyrepeat-normal-key-repeat",4,"Normal key repeat","How fast a held key repeats.","keyrepeat",1],["keyrepeat-slow-key-repeat",4,"Slow key repeat","How fast a held key repeats.","keyrepeat",0],["numlock-on",4,"Num Lock on at login","The number pad works right away.","",0],["xkb-caps-escape",4,"Caps Lock is Escape","For Vim users and fewer accidental CAPS.","",0],["xkb-caps-ctrl-modifier",4,"Caps Lock is Ctrl","An easier-to-reach Ctrl key.","",0],["xkb-compose-ralt",4,"Right Alt is Compose","Type é, ñ, € with Compose sequences.","",0],["xkb-grp-alt-shift-toggle",4,"Alt+Shift switches layout","Switch keyboard layouts like on Windows.","",0],["xkb-terminate-ctrl-alt-bksp",4,"Ctrl+Alt+Backspace restarts the session","An emergency exit.","",0],["xkb-shift-both-capslock",4,"Both Shifts toggle Caps Lock","Caps Lock stays out of the way.","",0],["shell-dock-autohide",3,"Hide the dock","The dock slides away until you push the pointer to the bottom.","",0],["shell-dock-labels",3,"Names under dock icons","Show each app's name under its icon.","",0],["shell-dock-size-36",3,"Small dock","Icon size in the dock.","dock-size",0],["shell-dock-size-44",3,"Medium dock","Icon size in the dock.","dock-size",1],["shell-dock-size-56",3,"Large dock","Icon size in the dock.","dock-size",0],["shell-dock-size-68",3,"Huge dock","Icon size in the dock.","dock-size",0],["shell-dock-bottom",3,"Dock on the bottom","Where the dock lives.","dock-pos",1],["shell-dock-left",3,"Dock on the left","Where the dock lives.","dock-pos",0],["shell-dock-right",3,"Dock on the right","Where the dock lives.","dock-pos",0],["shell-seconds",3,"Seconds on the clock","The desktop clock shows seconds.","",0],["shell-clock24",3,"24-hour clock","15:30 instead of 3:30 PM.","",1],["shell-blur",3,"Glass blur","Panels blur what is behind them.","",1],["shell-particles",3,"Living wallpaper particles","Drifting particles in the living wallpapers.","",1],["shell-sounds",3,"Interface sounds","Soft sounds for notifications, login and screenshots.","",1],["shell-soundscape",3,"Ambient soundscape","A very quiet ambient hum that follows the time of day.","",0],["shell-reduce-motion",3,"Reduce motion","Fewer and shorter animations.","",0],["shell-performance",3,"Performance mode","Turns off effects that cost GPU time.","",0],["shell-cryptic",3,"Hacker details","Small technical details (hashes, PIDs) on cards.","",1],["shell-shadows",3,"Window shadows","Soft shadows under windows and panels.","",1],["shell-glass-055",3,"Very see-through glass","How see-through panels are.","glass",0],["shell-glass-072",3,"Glass","How see-through panels are.","glass",1],["shell-glass-088",3,"Frosted glass","How see-through panels are.","glass",0],["shell-glass-1",3,"Solid panels","How see-through panels are.","glass",0],["shell-livingfps-15",3,"Living wallpaper: 15 fps (saves power)","Frame rate of living wallpapers.","living-fps",0],["shell-livingfps-30",3,"Living wallpaper: 30 fps","Frame rate of living wallpapers.","living-fps",1],["shell-livingfps-60",3,"Living wallpaper: 60 fps (smoothest)","Frame rate of living wallpapers.","living-fps",0],["shell-lock-classic",3,"Lock clock: classic","How the lock screen shows the time.","lock-clock",1],["shell-lock-inverted",3,"Lock clock: inverted","How the lock screen shows the time.","lock-clock",0],["shell-lock-stacked",3,"Lock clock: stacked","How the lock screen shows the time.","lock-clock",0],["shell-lock-words",3,"Lock clock: in words","How the lock screen shows the time.","lock-clock",0],["shell-lock-one",3,"Lock clock: one line","How the lock screen shows the time.","lock-clock",0],["shell-lockfont-display",3,"Lock font: Space Grotesk","Typeface of the lock screen clock.","lock-font",1],["shell-lockfont-ui",3,"Lock font: Inter","Typeface of the lock screen clock.","lock-font",0],["shell-lockfont-mono",3,"Lock font: JetBrains Mono","Typeface of the lock screen clock.","lock-font",0],["shell-dockweather",5,"Weather on the dock","Real rain and snow land on the dock.","",0],["shell-fireflies",5,"Fireflies at night","Fireflies over the wallpaper after 8 pm.","",0],["shell-chargesplash",5,"Charging splash","Violet liquid fills a battery when you plug in.","",1],["shell-moonphase",5,"Moon phase by the clock","Tonight's moon next to the date.","",1],["shell-funeffects",5,"Screen effects","Game-mode glow, confetti, the Konami raven.","",1],["shell-batterysaver",5,"Battery saver at 20 %","Calmer effects and power saving on low battery.","",1],["shell-parallax",5,"Wallpaper parallax","The wallpaper leans away from the pointer.","",1],["ambient-snow",6,"Snowfall","Gentle snow over the wallpaper.","ambient",0],["ambient-rain",6,"Rain","Rain streaks over the wallpaper.","ambient",0],["ambient-stars",6,"Starfield","Slowly drifting stars.","ambient",0],["ambient-bubbles",6,"Bubbles","Bubbles rise from the bottom.","ambient",0],["ambient-matrix",6,"Code rain","Falling green characters.","ambient",0],["ambient-leaves",6,"Autumn leaves","Leaves tumble down.","ambient",0],["ambient-sakura",6,"Cherry blossoms","Pink petals drift across.","ambient",0],["ambient-embers",6,"Embers","Glowing embers float up.","ambient",0],["ambient-seasonal",6,"Seasonal scene","Snow in winter, blossoms in spring, fireflies in summer, leaves in autumn.","ambient",0],["widget-clock",7,"Clock widget","Big clock and date.","",1],["widget-system",7,"System widget","CPU, GPU and memory with live graphs.","",1],["widget-mode",7,"Mode widget","Your mode (Daily, Gaming, Security, Creator) with quick switches.","",1],["widget-status",7,"Status widget","Protection, telemetry and updates at a glance.","",1],["widget-gaming",7,"Performance widget","GPU and power profile.","",0],["widget-dev",7,"Developer widget","Your Git repositories.","",0],["widget-network",7,"Network widget","Connection and speed.","",0],["widget-calendar",7,"Calendar widget","This month at a glance.","",0],["widget-battery",7,"Battery widget","Charge, time left, health.","",0],["widget-notes",7,"Sticky note widget","A note on your desktop.","",0],["widget-pomodoro",7,"Focus timer widget","25-minute focus sessions with breaks.","",0],["widget-quote",7,"Quote widget","A thoughtful line every day.","",0],["widget-disk",7,"Disk widget","Free space on your drives.","",0],["widget-netspeed",7,"Speed widget","Live download and upload speed.","",0],["widget-worldtime",7,"World time widget","Three cities from Clock.","",0],["widget-countdown",7,"Countdown widget","Days until a date you pick.","",0],["widget-todo",7,"To-do widget","A short list on the desktop.","",0],["qs-caffeine",8,"Keep awake tile","Stops the screen from sleeping until you turn it off.","",0],["qs-micmute",8,"Microphone tile","Mute the microphone in one click.","",0],["qs-record",8,"Screen recording tile","Record an area of the screen.","",0],["qs-picker",8,"Colour picker tile","Pick any colour on screen; it is copied.","",0],["qs-snap",8,"Snap layouts tile","Opens the snap layouts.","",0],["qs-clipboard",8,"Clipboard tile","Opens the clipboard history.","",0],["qs-vault",8,"Vault tile","Lock or open your Vault.","",0],["sounds-riven",9,"Sounds: RIVEN","The original glassy sounds.","sound-pack",1],["sounds-glass",9,"Sounds: Glass","Bright, clear and short.","sound-pack",0],["sounds-marimba",9,"Sounds: Marimba","Warm wooden notes.","sound-pack",0],["sounds-soft",9,"Sounds: Soft","Quiet, rounded tones.","sound-pack",0],["sounds-retro",9,"Sounds: Retro","8-bit chiptune blips.","sound-pack",0],["sounds-chime",9,"Sounds: Chime","Little bells.","sound-pack",0],["sounds-bubble",9,"Sounds: Bubble","Playful pops.","sound-pack",0],["sounds-scifi",9,"Sounds: Sci-fi","Spaceship console beeps.","sound-pack",0],["sounds-minimal",9,"Sounds: Minimal","Tiny clicks only.","sound-pack",0],["sounds-deep",9,"Sounds: Deep","Low, calm tones.","sound-pack",0],["sounds-crystal",9,"Sounds: Crystal","High shimmering notes.","sound-pack",0],["accent-royal-violet",10,"Royal Violet","#713BDE","accent",1,"#713BDE"],["accent-lavender",10,"Lavender","#A879FF","accent",0,"#A879FF"],["accent-amethyst",10,"Amethyst","#9966CC","accent",0,"#9966CC"],["accent-orchid",10,"Orchid","#B565D9","accent",0,"#B565D9"],["accent-grape",10,"Grape","#6F2DA8","accent",0,"#6F2DA8"],["accent-iris",10,"Iris","#5A4FCF","accent",0,"#5A4FCF"],["accent-indigo",10,"Indigo","#4B47D6","accent",0,"#4B47D6"],["accent-periwinkle",10,"Periwinkle","#7B8CFF","accent",0,"#7B8CFF"],["accent-cobalt",10,"Cobalt","#2F5BEA","accent",0,"#2F5BEA"],["accent-sapphire",10,"Sapphire","#2563EB","accent",0,"#2563EB"],["accent-azure",10,"Azure","#3B8CFF","accent",0,"#3B8CFF"],["accent-sky",10,"Sky","#38A9F5","accent",0,"#38A9F5"],["accent-cyan",10,"Cyan","#14B8D4","accent",0,"#14B8D4"],["accent-teal",10,"Teal","#14A3A3","accent",0,"#14A3A3"],["accent-lagoon",10,"Lagoon","#0FA58A","accent",0,"#0FA58A"],["accent-jade",10,"Jade","#1FA968","accent",0,"#1FA968"],["accent-emerald",10,"Emerald","#22B35E","accent",0,"#22B35E"],["accent-mint",10,"Mint","#3CCB8D","accent",0,"#3CCB8D"],["accent-lime",10,"Lime","#7BC62D","accent",0,"#7BC62D"],["accent-chartreuse",10,"Chartreuse","#9BCB1C","accent",0,"#9BCB1C"],["accent-olive",10,"Olive","#8A9A2B","accent",0,"#8A9A2B"],["accent-sunflower",10,"Sunflower","#E8B414","accent",0,"#E8B414"],["accent-amber",10,"Amber","#F0A020","accent",0,"#F0A020"],["accent-tangerine",10,"Tangerine","#F2851C","accent",0,"#F2851C"],["term-nebula",11,"Terminal: Nebula","A dark theme.","terminal-theme",0,"#160e0e"],["term-abyss",11,"Terminal: Abyss","A dark theme.","terminal-theme",0,"#1c1812"],["term-ember",11,"Terminal: Ember","A dark theme.","terminal-theme",0,"#1f2216"],["term-glacier",11,"Terminal: Glacier","A dark theme.","terminal-theme",0,"#0f160e"],["term-orchard",11,"Terminal: Orchard","A light theme.","terminal-theme",0,"#f0f5f2"],["term-dune",11,"Terminal: Dune","A dark theme.","terminal-theme",0,"#162122"],["term-lagoon",11,"Terminal: Lagoon","A dark theme.","terminal-theme",0,"#0e1016"],["term-aurora",11,"Terminal: Aurora","A dark theme.","terminal-theme",0,"#15121c"],["term-obsidian",11,"Terminal: Obsidian","A dark theme.","terminal-theme",0,"#211622"],["term-sakura",11,"Terminal: Sakura","A light theme.","terminal-theme",0,"#f5f0f2"],["term-moss",11,"Terminal: Moss","A dark theme.","terminal-theme",0,"#1c1412"],["term-neon",11,"Terminal: Neon","A dark theme.","terminal-theme",0,"#222016"],["term-midnight",11,"Terminal: Midnight","A dark theme.","terminal-theme",0,"#13160e"],["term-copper",11,"Terminal: Copper","A dark theme.","terminal-theme",0,"#121c12"],["term-tidal",11,"Terminal: Tidal","A light theme.","terminal-theme",0,"#f0f5f3"],["term-volt",11,"Terminal: Volt","A dark theme.","terminal-theme",0,"#0e1416"],["term-rosewood",11,"Terminal: Rosewood","A dark theme.","terminal-theme",0,"#12131c"],["term-arctic",11,"Terminal: Arctic","A dark theme.","terminal-theme",0,"#1c1622"],["term-canopy",11,"Terminal: Canopy","A dark theme.","terminal-theme",0,"#160e15"],["term-solar",11,"Terminal: Solar","A light theme.","terminal-theme",0,"#f5f0f1"],["term-plasma",11,"Terminal: Plasma","A dark theme.","terminal-theme",0,"#221a16"],["term-slate",11,"Terminal: Slate","A dark theme.","terminal-theme",0,"#16150e"],["term-coral",11,"Terminal: Coral","A dark theme.","terminal-theme",0,"#161c12"],["term-basalt",11,"Terminal: Basalt","A dark theme.","terminal-theme",0,"#162218"],["ff-smoothscroll",12,"Smooth scrolling","","",1],["ff-compact",12,"Compact toolbars","","",0],["ff-vertical-tabs",12,"Vertical tabs","","",0],["ff-sidebar-revamp",12,"New sidebar","","",0],["ff-bookmarks-bar",12,"Always show the bookmarks bar","","",0],["ff-restore-session",12,"Reopen your tabs at start","","",1],["ff-ctrl-tab-recent",12,"Ctrl+Tab: most recent tab","","",0],["ff-no-autoplay",12,"Block autoplaying videos with sound","","ff-autoplay",1],["ff-no-autoplay-all",12,"Block all autoplaying videos","","ff-autoplay",0],["ff-no-notifications",12,"Never ask to show notifications","","",0],["ff-no-location",12,"Never ask for my location","","",0],["ff-no-camera-prompt",12,"Never ask for the camera","","",0],["ff-no-webrtc-leak",12,"Hide my IP from WebRTC","","",1],["ff-resist-fp",12,"Resist fingerprinting","","",0],["ff-letterbox",12,"Letterboxing (hide window size)","","",0],["ff-first-party",12,"Isolate cookies per site","","",0],["ff-punycode",12,"Show fake look-alike domains","","",1],["ff-no-prefetch",12,"No link prefetching","","",1],["ff-clear-on-close",12,"Clear history when the browser closes","","",0],["ff-no-search-suggest",12,"No search suggestions","","",0],["ff-https-first",12,"HTTPS-only mode","","",1],["ff-reader-always",12,"Reader view button","","",1],["ff-pip",12,"Picture-in-picture button on videos","","",1],["ff-middle-scroll",12,"Middle-click autoscroll","","",0],["ff-no-fullscreen-warning",12,"No full-screen warning","","",0],["ff-tabs-close-last",12,"Keep the window when closing the last tab","","",0],["ff-open-new-tab-end",12,"Open new tabs at the end","","",0],["ff-dark-pages",12,"Dark mode for websites","","",1],["ff-big-ui",12,"Bigger browser interface","","",0],["ff-hw-video",12,"Hardware video decoding","","",1],["launcher-bangs",13,"Search shortcuts (all ~14,000)","Type !yt cats, !w Berlin, !gh riven… in the launcher (list from Kagi, MIT licence).","",1],["launcher-units",13,"Unit converter","Type \"5 km in mi\", \"70 kg in lb\", \"100 f in c\", \"2 gb in mb\".","",1],["launcher-snippets",13,"Text shortcuts","Type :shrug, :date, :heart… and Enter copies the text.","",1],["launcher-calc",13,"Calculator","Type = 12*7 or just 12*7.","",1],["bang-g",14,"!g · Google","https://www.google.com/search?q=…","",1],["bang-yt",14,"!yt · YouTube","https://www.youtube.com/results?search_query=…","",1],["bang-gh",14,"!gh · GitHub","https://github.com/search?q=…","",1],["bang-a",14,"!a · Amazon.com","https://www.amazon.com/s?k=…","",1],["bang-imdb",14,"!imdb · IMDB","https://www.imdb.com/find?s=all&q=…","",1],["bang-wa",14,"!wa · Wolfram Alpha","https://wolframalpha.com/input?i=…","",1],["bang-osm",14,"!osm · OpenStreetMap","https://www.openstreetmap.org/search?query=…","",1],["bang-gi",14,"!gi · Google Images","https://google.com/search?tbm=isch&q=…&tbs=imgo:1","",1],["bang-x",14,"!x · X","https://x.com/search?q=…","",1],["bang-ig",14,"!ig · Instagram","https://www.instagram.com/explore/tags/…/","",1],["bang-li",14,"!li · LinkedIn","https://www.linkedin.com/search/results/all/?keywords=…","",1],["bang-spotify",14,"!spotify · Spotify","https://open.spotify.com/search/…","",1],["bang-bc",14,"!bc · Blockchain","https://blockchain.info/search/…","",1],["bang-pypi",14,"!pypi · PyPI","https://pypi.org/search/?q=…","",1],["bang-docker",14,"!docker · Docker Hub","https://hub.docker.com/search?q=…","",1],["bang-aur",14,"!aur · Arch User Repository","https://aur.archlinux.org/packages/?K=…","",1],["bang-arch",14,"!arch · ArchLinux Wiki","https://wiki.archlinux.org/index.php?title=Special:Search&search=…&go=Go","",1],["bang-debian",14,"!debian · Debian","https://search.debian.org/cgi-bin/omega?DB=en&P=…","",1],["bang-ubuntu",14,"!ubuntu · Ubuntu","https://www.ubuntu.com/search?q=…","",1],["bang-caniuse",14,"!caniuse · Can I use...","https://caniuse.com/?search=…","",1],["bang-java",14,"!java · Oracle Java Docs","https://docs.oracle.com/apps/search/search.jsp?q=…&category=java","",1],["bang-gnome",14,"!gnome · GNOME Live","https://live.gnome.org/Home?action=fullsearch&context=180&value=…&titlesearch=Titles","",1],["bang-steam",14,"!steam · Steam","https://store.steampowered.com/search/?term=…","",1],["bang-gog",14,"!gog · GOG.com","https://www.gog.com/games?query=…","",1],["snip-shrug",15,":shrug","¯\\_(ツ)_/¯","",1],["snip-tableflip",15,":tableflip","(╯°□°)╯︵ ┻━┻","",1],["snip-unflip",15,":unflip","┬─┬ノ( º _ ºノ)","",1],["snip-lenny",15,":lenny","( ͡° ͜ʖ ͡°)","",1],["snip-disapprove",15,":disapprove","ಠ_ಠ","",1],["snip-happy",15,":happy","(◕‿◕)","",1],["snip-bear",15,":bear","ʕ•ᴥ•ʔ","",1],["snip-sparkles",15,":sparkles","✨","",1],["snip-heart",15,":heart","❤️","",1],["snip-fire",15,":fire","🔥","",1],["snip-ok",15,":ok","👌","",1],["snip-thumbsup",15,":thumbsup","👍","",1],["snip-thumbsdown",15,":thumbsdown","👎","",1],["snip-clap",15,":clap","👏","",1],["snip-pray",15,":pray","🙏","",1],["snip-laugh",15,":laugh","😂","",1],["snip-rofl",15,":rofl","🤣","",1],["snip-smile",15,":smile","😊","",1],["snip-wink",15,":wink","😉","",1],["snip-cool",15,":cool","😎","",1],["snip-think",15,":think","🤔","",1],["snip-eyes",15,":eyes","👀","",1],["snip-skull",15,":skull","💀","",1],["snip-cry",15,":cry","😭","",1],["wp-waves-violet",16,"Violet Waves","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-waves-indigo",16,"Indigo Waves","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-waves-ocean",16,"Ocean Waves","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-waves-teal",16,"Teal Waves","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-waves-jade",16,"Jade Waves","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-waves-lime",16,"Lime Waves","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-waves-amber",16,"Amber Waves","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-waves-ember",16,"Ember Waves","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-waves-rose",16,"Rose Waves","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-waves-magenta",16,"Magenta Waves","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["wp-dunes-violet",16,"Violet Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-dunes-indigo",16,"Indigo Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-dunes-ocean",16,"Ocean Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-dunes-teal",16,"Teal Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-dunes-jade",16,"Jade Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-dunes-lime",16,"Lime Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-dunes-amber",16,"Amber Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-dunes-ember",16,"Ember Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-dunes-rose",16,"Rose Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-dunes-magenta",16,"Magenta Dunes","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["wp-orb-violet",16,"Violet Orb","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-orb-indigo",16,"Indigo Orb","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-orb-ocean",16,"Ocean Orb","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-orb-teal",16,"Teal Orb","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-orb-jade",16,"Jade Orb","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-orb-lime",16,"Lime Orb","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-orb-amber",16,"Amber Orb","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-orb-ember",16,"Ember Orb","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-orb-rose",16,"Rose Orb","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-orb-magenta",16,"Magenta Orb","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["wp-rift-violet",16,"Violet Rift","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-rift-indigo",16,"Indigo Rift","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-rift-ocean",16,"Ocean Rift","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-rift-teal",16,"Teal Rift","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-rift-jade",16,"Jade Rift","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-rift-lime",16,"Lime Rift","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-rift-amber",16,"Amber Rift","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-rift-ember",16,"Ember Rift","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-rift-rose",16,"Rose Rift","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-rift-magenta",16,"Magenta Rift","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["wp-peaks-violet",16,"Violet Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-peaks-indigo",16,"Indigo Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-peaks-ocean",16,"Ocean Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-peaks-teal",16,"Teal Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-peaks-jade",16,"Jade Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-peaks-lime",16,"Lime Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-peaks-amber",16,"Amber Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-peaks-ember",16,"Ember Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-peaks-rose",16,"Rose Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-peaks-magenta",16,"Magenta Peaks","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["wp-mesh-violet",16,"Violet Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#6522c3"],["wp-mesh-indigo",16,"Indigo Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#2228c3"],["wp-mesh-ocean",16,"Ocean Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#2273c3"],["wp-mesh-teal",16,"Teal Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#22c3be"],["wp-mesh-jade",16,"Jade Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#22c373"],["wp-mesh-lime",16,"Lime Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#65c322"],["wp-mesh-amber",16,"Amber Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#c38e22"],["wp-mesh-ember",16,"Ember Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#c35322"],["wp-mesh-rose",16,"Rose Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#c32258"],["wp-mesh-magenta",16,"Magenta Mesh","A generated RIVEN wallpaper.","wallpaper",0,"#c322c3"],["icons-papirus-dark",17,"Icons: Papirus Dark","Icon theme for apps and files.","icons",1],["icons-papirus",17,"Icons: Papirus","Icon theme for apps and files.","icons",0],["icons-papirus-light",17,"Icons: Papirus Light","Icon theme for apps and files.","icons",0],["icons-breeze-dark",17,"Icons: Breeze Dark","Icon theme for apps and files.","icons",0],["icons-breeze",17,"Icons: Breeze","Icon theme for apps and files.","icons",0],["cursor-breeze-cursors",17,"Pointer: Breeze","Mouse pointer style.","cursor-theme",1],["cursor-breeze-light",17,"Pointer: Breeze Light","Mouse pointer style.","cursor-theme",0],["cursor-adwaita",17,"Pointer: Adwaita","Mouse pointer style.","cursor-theme",0],["deskclock-digital",17,"Desktop clock: digital","Style of the clock widget.","clock-style",1],["deskclock-analog",17,"Desktop clock: analog","Style of the clock widget.","clock-style",0],["deskclock-minimal",17,"Desktop clock: minimal","Style of the clock widget.","clock-style",0],["deskclock-words",17,"Desktop clock: in words","Style of the clock widget.","clock-style",0],["deskclock-binary",17,"Desktop clock: binary","Style of the clock widget.","clock-style",0],["notif-top-right",17,"Notifications: top right","Where notifications appear.","notif-pos",1],["notif-top-center",17,"Notifications: top centre","Where notifications appear.","notif-pos",0],["notif-bottom-right",17,"Notifications: bottom right","Where notifications appear.","notif-pos",0],["konsole-font-10",18,"Terminal font size 10","Size of the terminal text.","konsole-font",0],["konsole-font-11",18,"Terminal font size 11","Size of the terminal text.","konsole-font",1],["konsole-font-12",18,"Terminal font size 12","Size of the terminal text.","konsole-font",0],["konsole-font-14",18,"Terminal font size 14","Size of the terminal text.","konsole-font",0],["konsole-font-16",18,"Terminal font size 16","Size of the terminal text.","konsole-font",0],["konsole-cursor-0",18,"Terminal cursor: block","Shape of the terminal cursor.","konsole-cursor",1],["konsole-cursor-1",18,"Terminal cursor: line","Shape of the terminal cursor.","konsole-cursor",0],["konsole-cursor-2",18,"Terminal cursor: underline","Shape of the terminal cursor.","konsole-cursor",0],["konsole-blink",18,"Terminal: blinking cursor","The cursor blinks.","",1],["konsole-scrollback",18,"Terminal: unlimited scrollback","Keep every line of output.","",0],["konsole-no-bell",18,"Terminal: no bell","Silence the terminal bell.","",0],["konsole-margin",18,"Terminal: roomy margins","More space around the text.","",1],["kwrite-line-numbers",2,"Editor: line numbers","Numbers in the left margin.","",0],["kwrite-show-whitespace-indicators",2,"Editor: show spaces and tabs","Dots for spaces, arrows for tabs.","",0],["kwrite-dynamic-word-wrap",2,"Editor: wrap long lines","Long lines wrap at the window edge.","",0],["kwrite-scroll-bar-minimap",2,"Editor: minimap","A small map of the file next to the scroll bar.","",0],["kwrite-show-indentation-lines",2,"Editor: indentation guides","Thin lines show indentation levels.","",0],["kwrite-smart-copy-cut",2,"Editor: copy the line with nothing selected","Ctrl+C copies the whole line.","",0],["spectacle-copyimagetoclipboard",2,"Screenshots: copy to clipboard","Every screenshot is copied right away.","",0],["spectacle-autosaveimage",2,"Screenshots: save automatically","Saved to Pictures/Screenshots without asking.","",0],["spectacle-showmagnifier",2,"Screenshots: magnifier while selecting","Zoom in on the pointer to select exactly.","",0],["spectacle-usereleasetocapture",2,"Screenshots: capture on release","Taking the shot as soon as you let go.","",0],["spectacle-rememberselectionrect",2,"Screenshots: remember the area","The last area is pre-selected next time.","",0],["mute-notify",9,"Sound: notifications","Switch off to silence just this sound.","",1],["mute-login",9,"Sound: login","Switch off to silence just this sound.","",1],["mute-logout",9,"Sound: logout","Switch off to silence just this sound.","",1],["mute-device-in",9,"Sound: device plugged in","Switch off to silence just this sound.","",1],["mute-device-out",9,"Sound: device removed","Switch off to silence just this sound.","",1],["mute-screenshot",9,"Sound: screenshot","Switch off to silence just this sound.","",1],["mute-error",9,"Sound: errors","Switch off to silence just this sound.","",1],["clip-clear-lock",19,"Clear clipboard history when locking","Super+V history is emptied when the screen locks.","",0],["recent-files-off",19,"Do not remember recent files","KDE apps keep no list of recently opened files.","",0],["thumbs-off",19,"No file thumbnails","Files does not make picture previews (nothing cached).","",0],["taskbar-prime",20,"Taskbar: Prime glass","Dark glass with the RIVEN cut corner.","taskbar-style",1],["taskbar-liquid",20,"Taskbar: liquid glass","Very see-through glass with a bright rim and a sheen, like light in a curved pane.","taskbar-style",0],["taskbar-clear",20,"Taskbar: clear","Almost invisible; just the icons over your wallpaper.","taskbar-style",0],["taskbar-solid",20,"Taskbar: solid","Opaque, no see-through (easiest to read).","taskbar-style",0],["taskbar-radius-27",20,"Taskbar: pill corners","Fully round ends.","taskbar-radius",0],["taskbar-radius-20",20,"Taskbar: round corners","Softly rounded.","taskbar-radius",0],["taskbar-radius-16",20,"Taskbar: standard corners","The Prime look.","taskbar-radius",1],["taskbar-radius-8",20,"Taskbar: slight corners","Barely rounded.","taskbar-radius",0],["taskbar-radius-2",20,"Taskbar: square corners","Sharp edges.","taskbar-radius",0],["taskbar-autohide",20,"Taskbar: hide until the mouse is at the bottom","More room for windows.","",0],["taskbar-size-36",20,"Taskbar: small icons","Scales the whole taskbar.","taskbar-size",0],["taskbar-size-44",20,"Taskbar: normal icons","Scales the whole taskbar.","taskbar-size",1],["taskbar-size-54",20,"Taskbar: large icons","Scales the whole taskbar.","taskbar-size",0],["ffcss-standard-tabs",21,"Browser: standard tabs","The browser's own tab shape.","tab-shape",0],["ffcss-rounded-tabs",21,"Browser: rounded tab corners","Tabs get softly rounded corners.","tab-shape",0],["ffcss-pill-tabs",21,"Browser: pill-shaped tabs","Fully rounded tabs.","tab-shape",0],["ffcss-square-tabs",21,"Browser: square tabs","No rounding at all (RIVEN default).","tab-shape",1],["ffcss-round-urlbar",21,"Browser: round address bar","A pill-shaped address bar.","",0],["ffcss-accent-tab",21,"Browser: violet active tab","The tab you are on is filled with the RIVEN violet.","",0],["ffcss-close-on-hover",21,"Browser: close buttons on hover only","Tab close buttons appear when you point at a tab.","",0],["ffcss-compact-tabs",21,"Browser: compact tabs","Lower tabs, more room for pages.","",0],["ffcss-no-alltabs",21,"Browser: hide the tab list button","Removes the arrow at the end of the tab bar.","",0],["ffcss-no-view",21,"Browser: hide Firefox View","Removes the Firefox View button.","",0],["ffcss-tab-shadow",21,"Browser: floating active tab","A soft shadow under the tab you are on.","",0],["ffcss-thin-tabs-line",21,"Browser: no tab separators","Removes the thin lines between tabs.","",0],["ffcss-round-menus",21,"Browser: round menus","Rounded corners on menus and popups.","",0],["snip-grinning",22,":grinning","😀  grinning face","",1],["snip-smiley",22,":smiley","😃  grinning face with big eyes","",1],["snip-laughing",22,":laughing","😆  grinning squinting face","",1],["snip-sweat-smile",22,":sweat_smile","😅  grinning face with sweat","",1],["snip-slightly-smiling-face",22,":slightly_smiling_face","🙂  slightly smiling face","",1],["snip-melting-face",22,":melting_face","🫠  melting face","",1],["snip-innocent",22,":innocent","😇  smiling face with halo","",1],["snip-smiling-face-with-three-hearts",22,":smiling_face_with_three_hearts","🥰  smiling face with hearts","",1],["snip-star-struck",22,":star_struck","🤩  star-struck","",1],["snip-kissing",22,":kissing","😗  kissing face","",1],["snip-relaxed",22,":relaxed","☺️  smiling face","",1],["snip-kissing-closed-eyes",22,":kissing_closed_eyes","😚  kissing face with closed eyes","",1],["snip-kissing-smiling-eyes",22,":kissing_smiling_eyes","😙  kissing face with smiling eyes","",1],["snip-smiling-face-with-tear",22,":smiling_face_with_tear","🥲  smiling face with tear","",1],["snip-stuck-out-tongue-winking-eye",22,":stuck_out_tongue_winking_eye","😜  winking face with tongue","",1],["snip-stuck-out-tongue-closed-eyes",22,":stuck_out_tongue_closed_eyes","😝  squinting face with tongue","",1],["snip-hand-over-mouth",22,":hand_over_mouth","🤭  face with hand over mouth","",1],["snip-face-with-open-eyes-and-hand-over-mouth",22,":face_with_open_eyes_and_hand_over_mouth","🫢  face with open eyes and hand over mouth","",1],["snip-face-with-peeking-eye",22,":face_with_peeking_eye","🫣  face with peeking eye","",1],["snip-saluting-face",22,":saluting_face","🫡  saluting face","",1],["snip-raised-eyebrow",22,":raised_eyebrow","🤨  face with raised eyebrow","",1],["snip-neutral-face",22,":neutral_face","😐  neutral face","",1],["snip-expressionless",22,":expressionless","😑  expressionless face","",1],["snip-no-mouth",22,":no_mouth","😶  face without mouth","",1]];
  // Security toolkit groups: /usr/share/riven/security/toolkit.json
  const TOOLKIT = [["recon","Network discovery","Find hosts, open ports and services on networks you are allowed to scan.",[["Nmap","Port scanner and service detection","nmap"],["Ncat","Netcat for the Nmap project","ncat"],["Ndiff","Compare two Nmap scans","ndiff"],["Netdiscover","ARP-based host discovery","netdiscover"],["arp-scan","Fast local-network host discovery","arp-scan"],["Masscan","Very fast TCP port scanner","masscan"],["NBTscan","NetBIOS name scanner","nbtscan"],["DNSRecon","DNS enumeration","dnsrecon"],["Fierce","DNS reconnaissance","fierce"],["whois","Domain and IP ownership lookup","whois"],["MTR","Traceroute + ping combined","mtr-tiny"]]],["packets","Packet analysis","Capture and inspect network traffic.",[["Wireshark","Graphical protocol analyser","wireshark"],["TShark","Wireshark in the terminal","tshark"],["tcpdump","Classic packet capture","tcpdump"],["Termshark","Terminal UI for tshark","termshark"],["Ettercap","Man-in-the-middle testing suite","ettercap-graphical"],["Bettercap","Network attack and monitoring framework","bettercap"],["dsniff","Network auditing tools","dsniff"]]],["passwords","Password auditing","Test password strength and recover your own lost passwords.",[["John the Ripper","Password cracker for many hash types","john"],["Hashcat","GPU-accelerated password recovery","hashcat"],["THC Hydra","Online login brute-force tester","hydra"],["Medusa","Parallel login tester","medusa"],["Crunch","Wordlist generator","crunch"],["CeWL","Wordlists from a website's words","cewl"],["Ophcrack","Windows password recovery with rainbow tables","ophcrack"],["hashID","Identify hash types","hashid"]]],["web","Web application testing","Find weaknesses in websites you are allowed to test.",[["sqlmap","SQL injection testing","sqlmap"],["Nikto","Web server scanner","nikto"],["ffuf","Fast web fuzzer","ffuf"],["Gobuster","Directory, DNS and vhost brute-forcing","gobuster"],["Wfuzz","Web application fuzzer","wfuzz"],["WhatWeb","Identify website technologies","whatweb"],["DIRB","Web content scanner","dirb"]]],["wireless","Wireless auditing","Audit the security of your own Wi-Fi networks.",[["Aircrack-ng","Wi-Fi security suite","aircrack-ng"],["Wifite","Automated wireless auditor","wifite"],["Reaver","WPS PIN testing","reaver"],["Bully","WPS testing","bully"],["hcxtools","Convert captures for hash crackers","hcxtools"],["hcxdumptool","Capture packets from WLAN devices","hcxdumptool"]]],["forensics","Digital forensics","Examine disks, recover files and analyse artefacts.",[["Autopsy","Forensic browser for The Sleuth Kit","autopsy"],["The Sleuth Kit","Disk image analysis tools","sleuthkit"],["Foremost","File carving","foremost"],["Binwalk","Firmware analysis","binwalk"],["TestDisk & PhotoRec","Partition and file recovery","testdisk"],["ExifTool","Read and remove file metadata","libimage-exiftool-perl"],["YARA","Pattern matching for malware research","yara"]]],["reversing","Reverse engineering","Debug and take apart programs.",[["GDB","GNU debugger","gdb"],["ltrace","Library call tracer","ltrace"],["strace","System call tracer","strace"],["Apktool","Android app reverse engineering","apktool"],["DB Browser for SQLite","Inspect SQLite databases","sqlitebrowser"]]],["infra","Windows & infrastructure","Protocols and networks of Windows and server environments.",[["Impacket","Windows network protocol toolkit","python3-impacket"],["smbclient","Talk to Windows file shares","smbclient"],["socat","Multipurpose relay","socat"],["ProxyChains","Route tools through proxies or Tor","proxychains4"]]],["audit","System audit","Check your own computer's security.",[["Lynis","Security audit and hardening advice","lynis"],["rkhunter","Rootkit hunter","rkhunter"],["chkrootkit","Rootkit checker","chkrootkit"]]]];

  // ------------------------------------------------------------------ the machine (Len's PC)
  const PC = {
    os: 'RIVEN Linux 1.0 (Prime)', kernel: '6.18.59-riven',
    cpu: 'AMD Ryzen 5 7500X3D 6-Core Processor', threads: 12, gpu: 'NVIDIA GeForce RTX 5060 Ti', vram: '16 GB',
    memTotal: 31.2, firmware: 'UEFI · American Megatrends International 2.22.1290 (BIOS 2.A0)', disk: 1863, diskUsed: 412,
  };
  const host = () => (R.state && R.state.host) || 'riven';
  const wifiName = () => { const t = R.tog('wifi'); return (t && t.sub) || 'Nighthawk-5G'; };

  // ------------------------------------------------------------------ tiny HTML kit (Card, SettingRow, PillButton, SwitchControl …)
  const esc = (s) => R.esc(String(s == null ? '' : s));
  const ic = (n, s, c) => RO.icon(n, s || 16, c);
  // theme icon names used by the QML (Glyph) -> RIVEN line icons
  const GL = { 'audio-speakers': 'volume', 'audio-input-microphone': 'mic', 'network-wireless': 'wifi', 'network-wired': 'network', 'network-card': 'network',
    'network-vpn': 'lock', 'network-vpn-disconnected': 'unlock', 'airplane-mode': 'send', 'display-brightness': 'sun', 'drive-harddisk': 'disk', 'drive-removable-media': 'usb',
    'security-high': 'security', 'security-low': 'warn', 'network-connect': 'globe2', 'preferences-system-privacy': 'onion', 'network-workgroup': 'shieldoff', 'librewolf': 'browser',
    'edit-clear-history': 'trash', 'dialog-ok-apply': 'check', 'emblem-ok': 'check', 'dialog-warning': 'warn', 'dialog-error': 'warn', 'document-encrypted': 'lock',
    'view-calendar': 'calendar', 'view-refresh': 'refresh', 'code-context': 'code', 'applications-system': 'key', 'network-server': 'monitor', 'cpu': 'cpu',
    'video-display': 'display', 'input-gaming': 'gaming', 'steam': 'gaming', 'lutris': 'controller', 'wine': 'flame', 'color-management': 'palette', 'applications-games': 'gaming',
    'utilities-system-monitor': 'gauge', 'chronometer': 'clock', 'weather-showers': 'wave', 'weather-clear-night': 'moon', 'battery-full-charging': 'bolt', 'battery-low': 'battery',
    'games-highscores': 'star', 'starred': 'star', 'go-previous': 'left', 'go-next': 'right', 'document-save': 'backup', 'application-x-executable': 'apphub',
    'package-x-generic': 'archive', 'computer': 'monitor', 'user-identity': 'user', 'media-playback-start': 'play', 'folder-locked': 'lock', 'folder-unlocked': 'unlock',
    'system-search': 'search', 'system-software-update': 'update', 'folder-pictures': 'image', 'document-export': 'upload', 'document-import': 'download', 'list-add': 'plus',
    'system-lock-screen': 'lock', 'system-suspend': 'moon', 'system-reboot': 'refresh', 'system-shutdown': 'power', 'edit-copy': 'copy', 'document-send': 'migrate', 'bluetooth': 'bluetooth' };
  const gl = (n, s) => ic(GL[n] || n, s || 16);

  // in-memory state of every switch / pick-one group / add-on (nothing is saved, nothing reaches the system)
  const S = { sw: {}, pick: {}, addon: {} };
  // switches that mirror shell state (Quick Settings toggles, engine prefs, add-ons) always read it live
  const tg = (id) => { const t = R.tog(id); return t ? t.on : undefined; };
  const LIVE = { wifi: () => tg('wifi'), bluetooth: () => tg('bluetooth'), airplane: () => tg('airplane'), firewall: () => tg('firewall'), gamemode: () => tg('gamemode'),
    rounded: () => !!R.pref('rounded'), blur: () => R.pref('transparency') !== false, reduceMotion: () => R.pref('motion') === 'reduced', nightLight: () => !!R.pref('nightLight') };
  const sv = (k, d) => { if (LIVE[k]) { const v = LIVE[k](); if (v !== undefined) return (S.sw[k] = !!v); } if (k.startsWith('ad:')) return (S.sw[k] = !!S.addon[k.slice(3)]); return k in S.sw ? S.sw[k] : (S.sw[k] = !!d); };
  const pv = (g, d) => (g in S.pick ? S.pick[g] : (S.pick[g] = d));
  const SWHOOK = {};   // key -> fn(on) when a switch flips
  const PICKHOOK = {}; // group -> fn(value)

  const sw = (k, d, extra) => `<button class="ro-cs-sw" role="switch" data-sw="${k}" aria-checked="${sv(k, d)}" ${extra || ''}><i></i></button>`;
  const pill = (t, o) => { o = o || {};
    const cls = ['ro-cs-pill']; if (o.p) cls.push('ro-p'); if (o.d) cls.push('ro-d'); if (o.s) cls.push('ro-s'); if (o.big) cls.push('ro-big'); if (o.cls) cls.push(o.cls);
    return `<button class="${cls.join(' ')}" ${o.a ? `data-act="${o.a}"` : ''} ${o.go ? `data-go="${o.go}"` : ''} ${o.dis ? 'disabled' : ''} ${o.attrs || ''}>${o.i ? gl(o.i, 14) : ''}<span>${esc(t)}</span></button>`; };
  const pick = (g, opts, d) => { const v = pv(g, d);
    return `<div class="ro-cs-pick" data-group="${g}">${opts.map(([val, l]) => `<button class="ro-cs-pill${String(val) === String(v) ? ' ro-s' : ''}" data-pick="${esc(val)}"><span>${esc(l)}</span></button>`).join('')}</div>`; };
  const card = (title, inner, cls) => `<section class="ro-cs-card ${cls || ''}">${title ? `<h3>${esc(title)}</h3>` : ''}<div class="ro-cs-card-in">${inner}</div></section>`;
  const row = (o) => `<div class="ro-cs-row${o.cls ? ' ' + o.cls : ''}"${o.attrs ? ' ' + o.attrs : ''}>${o.i ? `<span class="ro-cs-rico">${gl(o.i, 16)}</span>` : ''}
      <div class="ro-cs-rtx"><b>${o.lh || esc(o.l)}</b>${o.d != null && o.d !== '' ? `<small${o.dk ? ` data-val="${o.dk}"` : ''}>${o.dh || esc(o.d)}</small>` : ''}</div>${o.c ? `<div class="ro-cs-rc">${o.c}</div>` : ''}</div>`;
  const hero = (o) => `<section class="ro-cs-hero" style="--tint:${o.tint || 'var(--ro-accent)'};--ts:${o.ts || 16}%">
      ${o.badge ? `<div class="ro-cs-hbadge">${o.badge}</div>` : ''}<div class="ro-cs-htx"><h2>${esc(o.t)}</h2>${o.d ? `<p${o.dc ? ` style="color:${o.dc}"` : ''}>${esc(o.d)}</p>` : ''}</div>
      ${o.act ? `<div class="ro-cs-hact">${o.act}</div>` : ''}</section>`;
  const slider = (k, min, max, val, o) => { o = o || {}; if (!(k in S.pick)) S.pick[k] = val; const v = S.pick[k];
    return `<div class="ro-cs-slider">${o.i ? `<span class="ro-cs-slic">${ic(o.i, 16)}</span>` : ''}<input type="range" min="${min}" max="${max}" step="${o.step || 1}" value="${v}" data-slide="${k}" style="--p:${(v - min) / (max - min) * 100}%"></div>`; };
  const field = (ph, o) => { o = o || {}; return `<label class="ro-cs-field${o.cls ? ' ' + o.cls : ''}"${o.w ? ` style="width:${o.w}px"` : ''}>${o.i ? ic(o.i, o.is || 14) : ''}<input ${o.type ? `type="${o.type}"` : ''} placeholder="${esc(ph)}" value="${esc(o.v || '')}" ${o.attrs || ''} spellcheck="false"></label>`; };
  const dot = (c) => `<i class="ro-cs-dot" style="background:${c}"></i>`;
  const note = (t, cls) => `<p class="ro-cs-note ${cls || ''}">${esc(t)}</p>`;
  const page = (title, sub, body) => `<div class="ro-cc-pin"><header class="ro-cc-head"><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</header><div class="ro-cc-col">${body}</div></div>`;
  const J = (a) => a.join('');
  const pct = (v) => Math.round(v) + '%';
  const fmtKB = (kb) => kb >= 1024 ? (kb / 1024).toFixed(1) + ' MiB/s' : Math.round(kb) + ' KiB/s';

  // ------------------------------------------------------------------ pages (one function per *Page.qml)
  const P = {}, MOUNT = {};

  // ---- System (SystemPage.qml)
  P.system = () => page('System', PC.os, J([
    card('', `<div class="ro-cc-sysid">${RO.mark(72)}<div><b>${esc(host())}</b><span>${esc(PC.os)}</span><code data-live="kernel">Kernel ${PC.kernel} · up ${uptime()}</code></div></div>`),
    `<div class="ro-cc-live3">${[['CPU', 'cpu'], ['MEMORY', 'mem'], ['GPU', 'gpu'], ['NETWORK', 'net'], ['STORAGE (/)', 'disk'], ['LOAD', 'load']].map(([l, k]) =>
      `<div class="ro-cc-live" data-k="${k}"><small>${l}</small><b data-live="${k}v"></b><span data-live="${k}d"></span>${k === 'disk' || k === 'load' ? '<i class="ro-cc-base"></i>' : `<canvas data-spark="${k}"></canvas>`}</div>`).join('')}</div>`,
    card('Device', J([row({ l: 'Processor', d: PC.cpu }), row({ l: 'Graphics', d: PC.gpu + ' · ' + PC.vram }), row({ l: 'Memory', d: PC.memTotal.toFixed(1) + ' GiB' }),
      row({ l: 'Firmware', d: PC.firmware }), row({ l: 'Virtualisation', d: 'None' }), row({ l: 'Battery', d: 'No battery' })])),
  ]));
  function uptime() { const s = R.sys.uptime, h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + 'h ' : '') + m + 'm'; }
  function liveSystem(el) {
    const s = R.sys, set = (k, v) => { const n = el.querySelector(`[data-live="${k}"]`); if (n) n.textContent = v; };
    const mem = s.mem * PC.memTotal / 32;
    set('cpuv', pct(s.cpuTotal)); set('cpud', `${PC.cpu} · ${PC.threads} threads · ${Math.round(s.temp)} °C`);
    set('memv', mem.toFixed(1) + ' GiB'); set('memd', `of ${PC.memTotal.toFixed(1)} GiB · swap ${s.swap.toFixed(1)} GiB`);
    set('gpuv', pct(s.gpu)); set('gpud', `${PC.gpu} · ${Math.round(s.gpuTemp)} °C`);
    set('netv', fmtKB(s.netDown + s.netUp)); set('netd', `↓ ${fmtKB(s.netDown)}   ↑ ${fmtKB(s.netUp)}`);
    set('diskv', PC.diskUsed + ' GiB'); set('diskd', `of ${PC.disk} GiB used`);
    set('loadv', (s.cpuTotal / 100 * PC.threads * 0.9).toFixed(2)); set('loadd', `${312 + (s.tickN % 7)} processes`);
    set('kernel', `Kernel ${PC.kernel} · up ${uptime()}`);
    const sp = (k, data, max) => { const c = el.querySelector(`[data-spark="${k}"]`); if (c) R.ui.spark(c, data.slice(-60), { max: max || 100, lw: 1.5 }); };
    sp('cpu', s.hist.cpu); sp('mem', s.hist.mem); sp('gpu', s.hist.gpu);
    const net = s.hist.down.map((v, i) => v + (s.hist.up[i] || 0)); sp('net', net, Math.max(64, ...net) * 1.1);
  }
  MOUNT.system = (el) => { liveSystem(el); return R.on('tick', () => liveSystem(el)); };

  // ---- Display (DisplayPage.qml) — LG UltraGear 34" on DisplayPort
  const MODES = ['3440 × 1440  ·  160 Hz', '3440 × 1440  ·  144 Hz', '3440 × 1440  ·  120 Hz', '3440 × 1440  ·  100 Hz', '3440 × 1440  ·  60 Hz', '2560 × 1080  ·  60 Hz', '1920 × 1080  ·  60 Hz', '1280 × 720  ·  60 Hz'];
  const MODEDESC = ['3440 × 1440 @ 159.96 Hz', '3440 × 1440 @ 144.00 Hz', '3440 × 1440 @ 119.98 Hz', '3440 × 1440 @ 99.98 Hz', '3440 × 1440 @ 59.97 Hz', '2560 × 1080 @ 60.00 Hz', '1920 × 1080 @ 60.00 Hz', '1280 × 720 @ 60.00 Hz'];
  P.display = () => { const m = pv('dispMode', 1);
    return page('Display', '1 display connected', J([
      `<div data-keep></div>`,
      card('DP-1 · primary', J([
        row({ l: 'Resolution', d: MODEDESC[m], dk: 'mode', c: `<label class="ro-cs-select"><select data-select="dispMode">${MODES.map((t, i) => `<option value="${i}"${i === +m ? ' selected' : ''}>${t}</option>`).join('')}</select>${ic('down', 12)}</label>` }),
        row({ l: 'Scale', d: Math.round(pv('dispScale', 1) * 100) + '%', dk: 'scale', c: pick('dispScale', [[1, '100%'], [1.25, '125%'], [1.5, '150%'], [1.75, '175%'], [2, '200%']], 1) }),
        row({ l: 'Rotation', c: pick('dispRot', [['none', 'Normal'], ['left', 'Turned left'], ['inverted', 'Upside down'], ['right', 'Turned right']], 'none') }),
        row({ l: 'Adaptive sync', d: 'Smoother games on FreeSync and G-SYNC screens.', c: pick('dispVrr', [['never', 'Off'], ['automatic', 'Games'], ['always', 'Always']], 'automatic') }),
        row({ l: 'HDR', d: 'Brighter, richer colour on HDR screens.', c: sw('hdr', false) }),
        row({ l: 'Primary display', d: 'Dock and notifications appear here.', c: pill('Primary', { s: 1, dis: 1 }) }),
      ])),
    ])); };
  let keepTimer = null;
  function guard(el, group, before) {
    const host = el.querySelector('[data-keep]'); if (!host) return;
    let left = 15; clearInterval(keepTimer);
    const draw = () => { host.innerHTML = card('Keep these display settings?', `<p class="ro-cs-ptext">${left === 1 ? 'Going back in 1 second.' : `Going back in ${left} seconds.`}</p><div class="ro-cs-btns">${pill('Keep', { p: 1, a: 'dispKeep' })}${pill('Revert now', { a: 'dispRevert' })}</div>`); };
    host._revert = () => { clearInterval(keepTimer); host.innerHTML = ''; S.pick[group] = before; rerender(); };
    draw(); keepTimer = setInterval(() => { left--; if (left <= 0) host._revert(); else draw(); }, 1000);
  }

  // ---- Sound (SoundPage.qml) — PipeWire
  P.sound = () => { const v = pv('vol', R.state.volume || 62);
    return page('Sound', 'PipeWire', J([
      card('Output', J([
        row({ l: 'Volume', d: v + '%', dk: 'vol', c: slider('vol', 0, 100, v, { i: 'volume' }) }),
        row({ i: 'audio-speakers', l: 'Family 17h/19h HD Audio Controller Analog Stereo', d: v + '%', c: pill('In use', { s: 1, dis: 1 }) }),
        row({ i: 'audio-speakers', l: 'GB206 High Definition Audio Controller Digital Stereo (HDMI)', d: '100%', c: pill('Use', { a: 'simSink' }) }),
        row({ i: 'audio-speakers', l: 'HyperX Cloud III Wireless Analog Stereo', d: '74% · muted', c: pill('Use', { a: 'simSink' }) }),
      ])),
      card('Input', J([
        row({ l: 'Microphone level', d: pv('mic', 80) + '%', dk: 'mic', c: slider('mic', 0, 100, 80, { i: 'mic' }) }),
        row({ i: 'audio-input-microphone', l: 'HyperX Cloud III Wireless Mono', c: pill('In use', { s: 1, dis: 1 }) }),
        row({ i: 'audio-input-microphone', l: 'Family 17h/19h HD Audio Controller Analog Stereo', c: pill('Use', { a: 'simSink' }) }),
      ])),
    ])); };

  // ---- Network (NetworkPage.qml)
  const WIFI = () => [[wifiName(), 'WPA2/WPA3', 92, true], ['FRITZ!Box 7590 XQ', 'WPA2', 71], ['Vodafone-2A4C', 'WPA2', 54], ['DIRECT-3F-HP Laser 107w', 'WPA2', 38], ['Telekom_FON', '', 22]];
  P.network = () => { const on = sv('wifi', R.tog('wifi') ? R.tog('wifi').on : true);
    const pend = S.pick.wifiPending;
    return page('Network', on ? 'Connected to ' + wifiName() : 'Connected to Wired connection 1', J([
      card('Wi-Fi', J([
        row({ l: 'Wi-Fi', d: on ? 'On' : 'Off', c: `${on ? pill('Scan', { a: 'wifiScan' }) : ''}${sw('wifi', on)}` }),
        on ? WIFI().map(([ssid, sec, sig, use]) => row({ i: 'network-wireless', l: ssid, d: (sec || 'Open network') + ' · ' + sig + '%', c: pill(use ? 'Disconnect' : 'Connect', { s: use, a: use ? 'wifiOff' : 'wifiJoin', attrs: `data-ssid="${esc(ssid)}" data-open="${sec ? 0 : 1}"` }) })
          + (pend === ssid ? `<div class="ro-cc-pw">${field('', { type: 'password', w: 260, attrs: 'data-autofocus' })}${pill('Join', { p: 1, a: 'wifiJoined', attrs: `data-ssid="${esc(ssid)}"` })}${pill('Cancel', { a: 'wifiCancel' })}</div>` : '')).join('') : '',
        S.pick.wifiMsg ? `<p class="ro-cs-ok">${esc(S.pick.wifiMsg)}</p>` : '',
      ])),
      card('Adapters', J([
        row({ i: 'network-wired', l: 'enp7s0  ·  ethernet', d: 'connected · Wired connection 1', c: pill('Disconnect', { a: 'simNet' }) }),
        row({ i: 'network-wireless', l: 'wlp6s0  ·  wifi', d: on ? 'connected · ' + wifiName() : 'unavailable', c: on ? pill('Disconnect', { a: 'simNet' }) : '' }),
        row({ i: 'network-card', l: 'lo  ·  loopback', d: 'connected (externally) · lo' }),
      ])),
      card('', row({ i: 'airplane-mode', l: 'Airplane mode', d: 'Turns off Wi-Fi and Bluetooth.', c: sw('airplane', R.tog('airplane') && R.tog('airplane').on) })),
      card('VPN', J([note('Add the .conf or .ovpn file from your VPN provider.', 'ro-cs-muted'),
        row({ i: sv('vpn1', false) ? 'network-vpn' : 'network-vpn-disconnected', l: 'mullvad-de-fra', d: 'WireGuard' + (sv('vpn1', false) ? ' · connected' : ''), c: sw('vpn1', false) }),
        row({ i: 'network-vpn-disconnected', l: 'proton-ch-zrh', d: 'OpenVPN', c: sw('vpn2', false) }),
        `<div class="ro-cs-btns ro-cs-top">${pill('Add VPN file…', { i: 'list-add', a: 'vpnFile' })}</div>`])),
    ])); };

  // ---- Bluetooth (BluetoothPage.qml)
  P.bluetooth = () => { const on = sv('bluetooth', R.tog('bluetooth') ? R.tog('bluetooth').on : true);
    return page('Bluetooth', on ? 'On' : 'Off', J([
      card('', row({ i: 'bluetooth', l: 'Bluetooth', d: 'BlueZ', c: sw('bluetooth', on) })),
      card('Paired devices', [['Xbox Wireless Controller', '44:16:22:8B:3E:A1'], ['WH-1000XM5', '88:C9:E8:42:7D:10'], ['MX Master 3S', 'D4:3B:04:91:5C:2E'], ['Galaxy S24', '5C:CB:99:0A:F3:67']].map(([n, mac]) =>
        row({ i: 'bluetooth', l: n, d: mac, c: pill('Connect', { a: 'simBt', dis: !on }) + pill('Disconnect', { a: 'simBt', dis: !on }) })).join('')),
    ])); };

  // ---- Power (PowerPage.qml)
  P.power = () => { const pf = pv('profile', 'balanced');
    const tiles = [['power-saver', 'Power saver', 'Longest battery life'], ['balanced', 'Balanced', 'Everyday default'], ['performance', 'Performance', 'Games and heavy work']];
    const conf = S.pick.powerAsk;
    return page('Power', 'Mains powered', J([
      card('Power profile', `<div class="ro-cc-profiles">${tiles.map(([id, t, d]) => `<button class="ro-cc-prof${pf === id ? ' ro-s' : ''}" data-pickv="profile:${id}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`),
      card('Session', `<div class="ro-cs-btns">${pill('Lock', { i: 'system-lock-screen', a: 'lock' })}${pill('Sleep', { i: 'system-suspend', a: 'simSleep' })}${pill('Restart', { i: 'system-reboot', a: 'askReboot' })}${pill('Shut down', { i: 'system-shutdown', d: 1, a: 'askOff' })}</div>`),
      conf ? card('', `<div class="ro-cs-btns"><span class="ro-cs-ptext">${conf === 'off' ? 'Shut down now? Unsaved work will be lost.' : 'Restart now? Unsaved work will be lost.'}</span>${pill('Yes', { d: 1, a: 'simPower' })}${pill('Cancel', { a: 'powerCancel' })}</div>`) : '',
    ])); };

  // ---- Storage (StoragePage.qml)
  const MOUNTS = [['/', 'btrfs', 1451, 1863, '/dev/nvme0n1p2'], ['/home', 'btrfs', 1451, 1863, '/dev/nvme0n1p2'], ['/boot/efi', 'vfat', 0.47, 0.5, '/dev/nvme0n1p1'], ['/media/len/Games', 'ext4', 318, 1832, '/dev/sda1'], ['/media/len/BACKUP', 'exfat', 702, 931, '/dev/sdb1']];
  const gb = (v) => v < 1 ? Math.round(v * 1024) + ' MB' : v >= 1000 ? (v / 1024).toFixed(1) + ' TB' : v.toFixed(v < 10 ? 1 : 0) + ' GB';
  P.storage = () => page('Storage', 'Your drives and how full they are.', J([
    card('Mounted volumes', `<div class="ro-cc-mounts">${MOUNTS.map(([p, fs, free, tot, dev]) => { const u = (tot - free) / tot;
      return `<div class="ro-cc-mount" title="Double-click to open in Files" data-dbl="${p}"><div><span>${p}  ·  ${fs}</span><code>${gb(free)} free of ${gb(tot)}</code></div><i><em style="width:${u * 100}%;background:${u > 0.9 ? 'var(--ro-danger)' : u > 0.75 ? 'var(--ro-warn)' : 'var(--ro-accent)'}"></em></i><code>${dev}</code></div>`; }).join('')}</div>`),
    card('nvme0n1 · Samsung SSD 990 PRO 2TB', J([row({ i: 'drive-harddisk', l: '1.8 TB', d: 'NVME · disk' }), row({ l: 'nvme0n1p1  “EFI”', d: '512 MB · vfat · /boot/efi' }), row({ l: 'nvme0n1p2  “RIVEN”', d: '1.8 TB · btrfs · /' })])),
    card('sda · ST2000DM008-2UB102', J([row({ i: 'drive-harddisk', l: '1.8 TB', d: 'SATA · disk' }), row({ l: 'sda1  “Games”', d: '1.8 TB · ext4 · /media/len/Games' })])),
    card('sdb · Samsung T7', J([row({ i: 'drive-removable-media', l: '931.5 GB', d: 'USB · removable · disk' }), row({ l: 'sdb1  “BACKUP”', d: '931.5 GB · exfat · /media/len/BACKUP' })])),
  ]));

  // ---- Appearance (AppearancePage.qml)
  const ACCENTS = ['#713BDE', '#A879FF', '#5B6CFF', '#38BDD8', '#2FB98A', '#E3713A', '#E0517A', '#C9C5D6'];
  const WALLS = [['flow', 'Riven Flow'], ['fault', 'Fault Line'], ['nocturne', 'Nocturne'], ['silk', 'Silk'], ['prism', 'Prism'], ['veil', 'Veil'],
    ['living:riven', 'Rings (live)'], ['living:neon', 'Neon city'], ['living:aurora', 'Aurora'], ['living:dawn', 'Daylight (live)'], ['living:sunrise', 'Sunrise'], ['living:sunset', 'Sunset'],
    ['living:night', 'Night'], ['living:grid', 'Tactical'], ['static:void', 'Void (static)'], ['static:graphite', 'Graphite (static)']];
  // living scenes are drawn by the shell (LivingWallpaper.qml); here a still of each
  const LIVING = { riven: 'radial-gradient(ellipse 60% 50% at 60% 55%, rgba(var(--accent-rgb),.45), transparent 60%), radial-gradient(circle at 60% 55%, #d9d4ea 0 5%, transparent 5.5%), #07060d',
    neon: 'linear-gradient(180deg, #120a24 0, #2a0f3f 55%, #e0517a 56%, #1b0d2c 58%, #07060d 100%)', aurora: 'linear-gradient(160deg, #04121a 0, #0c3b3a 35%, #2fb98a 48%, #1c1640 70%, #07060d 100%)',
    dawn: 'linear-gradient(180deg, #2b3a6b 0, #8fa6d8 45%, #f3c79a 70%, #3b2d3d 100%)', sunrise: 'linear-gradient(180deg, #1a1335 0, #6b3a6b 45%, #f08a24 68%, #2a1626 100%)',
    sunset: 'linear-gradient(180deg, #23123a 0, #a3405e 45%, #e3713a 62%, #170c1d 100%)', night: 'radial-gradient(circle at 75% 25%, #e8e5f0 0 3%, transparent 3.5%), linear-gradient(180deg, #050510, #121230)',
    grid: 'linear-gradient(rgba(var(--accent-rgb),.25) 1px, transparent 1px) 0 0/16px 16px, linear-gradient(90deg, rgba(var(--accent-rgb),.25) 1px, transparent 1px) 0 0/16px 16px, #07070c',
    void: 'var(--ro-void)', graphite: 'var(--ro-graphite)' };
  function wallBg(id) {
    if (id.includes(':')) return LIVING[id.split(':')[1]] || '#000';
    const w = R.wallpaperList().find((x) => x.id === id); return w ? (w.css || `url("${w.url}") center/cover`) : '#000';
  }
  function contrast(hex) {
    const [r, g, b] = R.hexToRgb(hex).map((v) => v / 255), lin = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), bg = 0.2126 * lin(11 / 255) + 0.7152 * lin(11 / 255) + 0.0722 * lin(12 / 255);
    return (Math.max(L, bg) + 0.05) / (Math.min(L, bg) + 0.05);
  }
  P.appearance = () => { const acc = (R.state.accent || '#713BDE').toUpperCase(), ratio = contrast(acc), wall = pv('wall', R.state.wallpaper || 'flow'), tr = pv('transp', 90), spd = pv('animSpeed', 100);
    return page('Appearance', 'Colour, wallpaper and effects.', J([
      card('Accent colour', `<div class="ro-cc-accents">${ACCENTS.map((c) => `<button class="ro-cc-acc${c === acc ? ' ro-s' : ''}" style="background:${c}" data-accent="${c}" title="${c}"></button>`).join('')}</div>
        <div class="ro-cs-btns ro-cs-top">${field('', { v: acc, w: 140, cls: 'ro-cs-mono', attrs: 'data-hex maxlength="7"' })}${pill('Apply', { a: 'accentApply' })}<span class="ro-cs-ptext ${ratio < 3 ? 'ro-cs-warn' : 'ro-cs-muted'}">${ratio < 3 ? `Low contrast (${ratio.toFixed(1)}:1)` : `Contrast ${ratio.toFixed(1)}:1`}</span></div>`),
      card('Wallpaper', `<div class="ro-cc-walls">${WALLS.map(([id, t]) => `<button class="ro-cc-wall${wall === id ? ' ro-s' : ''}" data-wall="${id}"><i style="background:${wallBg(id)}"></i><span>${t}</span></button>`).join('')}</div>
        <div class="ro-cs-btns ro-cs-top">${pill('Use my own image…', { i: 'folder-pictures', a: 'simWallFile' })}${wall.includes(':') ? '' : `<code class="ro-cs-path">/usr/share/riven/wallpapers/riven-${wall}.png</code>`}</div>`
        + row({ l: 'Living wallpaper frame rate', d: 'Pauses when a window fills the screen.', c: pick('livingFps', [[15, '15 fps'], [30, '30 fps'], [60, '60 fps']], 30) })
        + row({ l: 'Particles and rain', c: sw('particles', true) })),
      card('Effects', J([
        row({ l: 'Performance mode', d: 'No blur, shadows or wallpaper motion.', c: sw('performanceMode', false) }),
        row({ l: 'Rounded corners', d: 'Rounds the dock, menus and cards. Off by default.', c: sw('rounded', !!R.pref('rounded')) }),
        row({ l: 'Background blur', d: 'Frosted glass behind the dock and menus.', c: sw('blur', R.pref('transparency') !== false) }),
        row({ l: 'Transparency', d: tr + '% opaque', dk: 'transp', c: slider('transp', 35, 95, tr) }),
        row({ l: 'Shadows', c: sw('shadows', true) }),
        row({ l: 'Animations', d: 'Window, menu and workspace motion.', c: sw('animations', true) }),
        row({ l: 'Reduce motion', d: 'Makes all motion instant.', c: sw('reduceMotion', R.pref('motion') === 'reduced') }),
        row({ l: 'Animation speed', d: (spd / 100).toFixed(2) + '×', dk: 'animSpeed', c: slider('animSpeed', 50, 200, spd, { step: 5 }) }),
        row({ l: 'Window open/close', c: pick('openFx', [['scale', 'Scale'], ['glide', 'Glide'], ['fade', 'Fade'], ['none', 'None']], 'scale') }),
        row({ l: 'Minimise', c: pick('minFx', [['magiclamp', 'Magic lamp'], ['squash', 'Squash'], ['none', 'None']], 'magiclamp') }),
        row({ l: 'Switching workspaces', c: pick('wsFx', [['slide', 'Slide'], ['fadedesktop', 'Fade'], ['none', 'None']], 'slide') }),
        row({ l: 'Wobbly windows', c: sw('wobbly', false) }),
        row({ l: 'Interface sounds', d: 'Login, notifications, screenshots.', c: sw('sounds', true) }),
        row({ l: 'Cryptic details', d: 'Hidden hacker-style touches.', c: sw('cryptic', true) }),
      ])),
      card('Dock and clock', J([
        row({ l: 'Auto-hide the dock', d: 'Point at the bottom edge to show it.', c: sw('dockAutoHide', false) }),
        row({ l: 'Dock icon size', d: pv('dockSize', 44) + ' px', dk: 'dockSize', c: slider('dockSize', 32, 64, 44, { step: 2 }) }),
        row({ l: '24-hour clock', c: sw('clock24', true) }),
        row({ l: 'Show seconds', c: sw('seconds', false) }),
        row({ l: 'Night light', d: 'Warmer colours at night (4500 K)', c: sw('nightLight', !!R.pref('nightLight')) }),
      ])),
      card('Lock screen clock', `<div class="ro-cc-clocks">${[['classic', 'Classic', '15:33'], ['inverted', 'Inverted', '15:33'], ['stacked', 'Stacked', '15<br>33'], ['words', 'Words', 'three<br>thirty-three'], ['one', 'One', '15']].map(([id, t, s]) =>
        `<button class="ro-cc-clk ro-clk-${id}${pv('lockClock', 'classic') === id ? ' ro-s' : ''}" data-pickv="lockClock:${id}"><b>${s}</b><small>${t}</small></button>`).join('')}</div>`
        + row({ l: 'Clock font', c: pick('lockFont', [['display', 'Space Grotesk'], ['ui', 'Inter'], ['mono', 'JetBrains Mono']], 'display') })),
      card('Fun touches', J([
        row({ i: 'weather-showers', l: 'Weather on the dock', d: 'Real rain and snow from the first place in Weather.', c: pill('Try rain', { a: 'simRain' }) + pill('Try snow', { a: 'simSnow' }) + sw('dockWeather', true) }),
        row({ i: 'weather-clear-night', l: 'Fireflies at night', d: 'Over the wallpaper from 8 pm to 6 am.', c: sw('fireflies', true) }),
        row({ i: 'battery-full-charging', l: 'Charging splash', d: 'A short animation when you plug in.', c: sw('chargeSplash', true) }),
        row({ i: 'battery-low', l: 'Battery saver', d: 'Below 20 %, effects calm down to save power.', c: sw('batterySaver', true) }),
        row({ i: 'weather-clear-night', l: 'Moon phase', d: 'Tonight\'s moon next to the clock.', c: sw('moonPhase', true) }),
        row({ i: 'games-highscores', l: 'Screen effects', d: 'Glow in game mode, confetti when updates finish.', c: pill('Try one', { a: 'simEffect' }) + sw('funEffects', true) }),
      ])),
      card('Themes', `${note('Save or load your colour, wallpaper, effects and dock as a file.', 'ro-cs-muted')}<div class="ro-cs-btns ro-cs-top">${pill('Export theme…', { i: 'document-export', a: 'simExport' })}${pill('Import theme…', { i: 'document-import', a: 'simImport' })}</div>`),
    ])); };
  SWHOOK.rounded = (on) => R.setPref('rounded', on);
  SWHOOK.blur = (on) => R.setPref('transparency', on);
  SWHOOK.reduceMotion = (on) => R.setPref('motion', on ? 'reduced' : 'full');
  SWHOOK.nightLight = (on) => { R.setPref('nightLight', on); if (R.tog('night')) R.toggle('night', on); };
  SWHOOK.wifi = (on) => { if (R.tog('wifi')) R.toggle('wifi', on); rerender(); };
  SWHOOK.bluetooth = (on) => { if (R.tog('bluetooth')) R.toggle('bluetooth', on); rerender(); };
  SWHOOK.airplane = (on) => { if (R.tog('airplane')) R.toggle('airplane', on); };
  SWHOOK.vpn1 = () => rerender();
  SWHOOK.gamemode = (on) => { if (R.tog('gamemode')) R.toggle('gamemode', on); rerender(); };
  SWHOOK.firewall = (on) => { if (R.tog('firewall')) R.toggle('firewall', on); rerender(); };

  // ---- Add-ons (AddonsPage.qml): categories | add-ons, switches, "pick one" option buttons, big groups as Use rows
  const GROUP_TITLES = { 'kwin-minimize': 'Minimise effect', 'kwin-open': 'Open effect', 'kwin-focus': 'Window focus', 'kwin-dbl': 'Double-click a title bar', 'kwin-desktops': 'Virtual desktops',
    'kwin-tabbox': 'Alt+Tab style', 'kwin-border': 'Window borders', 'corner-topleft': 'Top-left corner', 'corner-topright': 'Top-right corner', 'corner-bottomleft': 'Bottom-left corner',
    'corner-bottomright': 'Bottom-right corner', 'anim-speed': 'Animation speed', 'cursor-size': 'Pointer size', keyrepeat: 'Key repeat', 'dock-size': 'Dock size', 'dock-pos': 'Dock position',
    glass: 'Panel glass', 'living-fps': 'Living wallpaper', 'lock-clock': 'Lock screen clock', 'lock-font': 'Lock screen font', ambient: 'Ambient scene', 'sound-pack': 'Sound pack',
    'ff-autoplay': 'Block autoplaying videos', icons: 'Icon theme', 'cursor-theme': 'Pointer style', 'clock-style': 'Desktop clock', 'notif-pos': 'Notifications', 'konsole-font': 'Terminal text size',
    'konsole-cursor': 'Terminal cursor', 'taskbar-style': 'Taskbar style', 'taskbar-radius': 'Taskbar corners', 'taskbar-size': 'Taskbar size', 'tab-shape': 'Browser tabs', accent: 'Accent colour',
    'terminal-theme': 'Terminal theme', wallpaper: 'Wallpaper' };
  const ADDONS = ADDON_ROWS.map(([id, c, name, desc, group, on, swatch]) => ({ id, category: ADDON_CATS[c], name, desc, group, on: !!on, swatch, available: true }));
  ADDONS.forEach((a) => { S.addon[a.id] = a.on; });
  const GROUP_SIZE = {}; ADDONS.forEach((a) => { if (a.group) GROUP_SIZE[a.group] = (GROUP_SIZE[a.group] || 0) + 1; });
  const addonOn = (a) => !!S.addon[a.id];
  function setAddon(id, on) {
    const a = ADDONS.find((x) => x.id === id) || { id };
    if (a.group && on) ADDONS.filter((x) => x.group === a.group).forEach((x) => { S.addon[x.id] = false; });
    S.addon[id] = on; if (id === 'rounded-corners') { sv('rounded'); S.sw.rounded = on; R.setPref('rounded', on); }
  }
  function shortLabels(opts) {
    const special = { 'Block autoplaying videos with sound': 'With sound', 'Block all autoplaying videos': 'All videos' };
    if (opts.every((o) => special[o.name])) return opts.map((o) => special[o.name]);
    const words = opts.map((o) => String(o.name).split(' ')); if (words.length < 2) return opts.map((o) => o.name);
    let pre = 0, suf = 0; const minLen = Math.min(...words.map((w) => w.length));
    while (pre < minLen - 1 && words.every((w) => w[pre] === words[0][pre])) ++pre;
    while (suf < minLen - 1 - pre && words.every((w) => w[w.length - 1 - suf] === words[0][words[0].length - 1 - suf])) ++suf;
    return words.map((w) => { const s = w.slice(pre, w.length - suf).join(' '); return s ? s.charAt(0).toUpperCase() + s.slice(1) : w.join(' '); });
  }
  function addonRows(list) {
    const out = [], at = {};
    for (const it of list) {
      const g = it.group; if (!g) { out.push({ kind: 'switch', it }); continue; }
      if (at[g] === undefined) { if ((GROUP_SIZE[g] || 0) <= 12) { at[g] = out.length; out.push({ kind: 'choice', group: g, options: [], category: it.category }); } else { at[g] = -1; out.push({ kind: 'head', group: g, category: it.category }); } }
      if (at[g] >= 0) out[at[g]].options.push(it); else out.push({ kind: 'radio', group: g, it });
    }
    return out;
  }
  function drawAddonList() {
    const cat = pv('addonCat', ''), q = (S.pick.addonQ || '').trim().toLowerCase();
    const list = ADDONS.filter((a) => (!cat || a.category === cat) && (!q || (a.name + ' ' + a.desc + ' ' + a.category).toLowerCase().includes(q)));
    const rows = addonRows(list); let last = '', html = '';
    rows.forEach((r) => {
      const c = r.category || (r.it && r.it.category);
      if (!cat && !q && c !== last) { html += `<div class="ro-ad-sec">${esc(c.toUpperCase())}</div>`; last = c; }
      if (r.kind === 'switch') html += `<div class="ro-ad-row" data-addon="${r.it.id}">${r.it.swatch ? `<i class="ro-ad-sw" style="background:${r.it.swatch}"></i>` : ''}<div><b>${esc(r.it.name)}</b>${r.it.desc ? `<small>${esc(r.it.desc)}</small>` : ''}</div>${sw('ad:' + r.it.id, addonOn(r.it))}</div>`;
      else if (r.kind === 'radio') html += `<div class="ro-ad-row ro-ad-radio${addonOn(r.it) ? ' ro-s' : ''}" data-addon-use="${r.it.id}">${r.it.swatch ? `<i class="ro-ad-sw" style="background:${r.it.swatch}"></i>` : ''}<div><b>${esc(r.it.name)}</b>${r.it.desc ? `<small>${esc(r.it.desc)}</small>` : ''}</div>${pill(addonOn(r.it) ? 'In use' : 'Use', { s: addonOn(r.it), attrs: `data-addon-use="${r.it.id}"` })}</div>`;
      else if (r.kind === 'head') { const now = ADDONS.find((a) => a.group === r.group && addonOn(a)); html += `<div class="ro-ad-head"><b>${esc(GROUP_TITLES[r.group] || r.group)}</b><small>${now ? 'Pick one. Now: ' + esc(now.name) : 'Pick one.'}</small></div>`; }
      else { const labels = shortLabels(r.options), cur = r.options.find(addonOn);
        html += `<div class="ro-ad-row ro-ad-choice"><div><b>${esc(GROUP_TITLES[r.group] || r.options[0].name)}</b><small>${cur ? esc(cur.desc || '') : 'Pick one.'}</small></div><div class="ro-cs-pick">${r.options.map((o, i) => `<button class="ro-cs-pill${addonOn(o) ? ' ro-s' : ''}" data-addon-use="${o.id}"><span>${esc(labels[i])}</span></button>`).join('')}</div></div>`; }
    });
    if (!rows.length) html = `<div class="ro-ad-empty">${ic('search', 28)}<p>${q ? `Nothing matches “${esc(S.pick.addonQ)}”.` : 'Nothing here yet.'}</p></div>`;
    else if (list.length && cat && ADDON_COUNTS[ADDON_CATS.indexOf(cat)] > list.length && !q) html += `<p class="ro-ad-more">${ADDON_COUNTS[ADDON_CATS.indexOf(cat)] - list.length} more in the full catalog.</p>`;
    return html;
  }
  P.addons = () => { const cat = pv('addonCat', '');
    return page('Add-ons', cat.indexOf('Browser') === 0 ? 'Browser add-ons apply when LibreWolf restarts.' : `${ADDON_TOTAL} extras, ${ADDON_ON + onDelta()} on. Changes apply right away.`, J([
      field('Search add-ons, e.g. wobbly, corner, snow', { i: 'search', is: 15, cls: 'ro-cs-big', v: S.pick.addonQ || '', attrs: 'data-addonq' }),
      `<div class="ro-ad-split"><div class="ro-ad-cats">${[''].concat(ADDON_CATS).map((c) => `<button class="${c === cat ? 'ro-s' : ''}" data-addoncat="${esc(c)}"><span>${c || 'All'}</span><code>${c ? ADDON_COUNTS[ADDON_CATS.indexOf(c)] : ADDON_TOTAL}</code></button>`).join('')}</div>
        <div class="ro-ad-list" data-addonlist>${drawAddonList()}</div></div>`,
    ])); };
  function onDelta() { return ADDONS.reduce((n, a) => n + (addonOn(a) ? 1 : 0) - (a.on ? 1 : 0), 0); }

  // ---- Environments (EnvironmentsPage.qml)
  P.environments = () => page('Environments', 'Pick a dock layout for what you\'re doing. Your look stays the same.', J([
    `<div class="ro-cc-envs">${Object.entries(RO.ENVS).map(([id, e]) => `<button class="ro-cc-env${RO.env === id ? ' ro-s' : ''}" data-env="${id}"><i style="background:${wallBg(R.state.wallpaper || 'flow')}"></i><b>${esc(e.name)}</b><small>${esc(e.desc)}</small>${RO.env === id ? '<em>ACTIVE</em>' : ''}</button>`).join('')}</div>`,
    note('Only the apps pinned in the dock change. Wallpaper, widgets, colours and effects stay as they are.', 'ro-cs-muted'),
  ]));

  // ---- App Store page inside the Control Center (StorePage.qml)
  P.store = () => { const tab = pv('storeTab', 'apps');
    const POP = ['com.discordapp.Discord', 'com.spotify.Client', 'com.valvesoftware.Steam', 'com.visualstudio.code', 'com.obsproject.Studio', 'org.videolan.VLC', 'org.telegram.desktop', 'org.signal.Signal', 'com.brave.Browser',
      'org.chromium.Chromium', 'com.bitwarden.desktop', 'md.obsidian.Obsidian', 'org.libreoffice.LibreOffice', 'org.gimp.GIMP', 'org.kde.krita', 'org.blender.Blender', 'org.kde.kdenlive', 'org.audacityteam.Audacity',
      'org.mozilla.Thunderbird', 'us.zoom.Zoom', 'com.slack.Slack', 'org.prismlauncher.PrismLauncher', 'com.heroicgameslauncher.hgl', 'org.qbittorrent.qBittorrent'];
    const SHORT = { 'com.discordapp.Discord': 'Chat, voice and streams', 'com.spotify.Client': 'Music and podcasts', 'com.valvesoftware.Steam': 'PC games', 'com.visualstudio.code': 'Code editor', 'com.obsproject.Studio': 'Record and stream',
      'org.videolan.VLC': 'Plays every video', 'org.telegram.desktop': 'Messages', 'org.signal.Signal': 'Private messages', 'com.brave.Browser': 'Web browser', 'org.chromium.Chromium': 'Web browser', 'com.bitwarden.desktop': 'Password manager',
      'md.obsidian.Obsidian': 'Notes', 'org.libreoffice.LibreOffice': 'Office suite', 'org.gimp.GIMP': 'Photo editor', 'org.kde.krita': 'Painting', 'org.blender.Blender': '3D', 'org.kde.kdenlive': 'Video editor', 'org.audacityteam.Audacity': 'Audio editor',
      'org.mozilla.Thunderbird': 'Email', 'us.zoom.Zoom': 'Video calls', 'com.slack.Slack': 'Team chat', 'org.prismlauncher.PrismLauncher': 'Minecraft', 'com.heroicgameslauncher.hgl': 'Epic and GOG games', 'org.qbittorrent.qBittorrent': 'Downloads' };
    const FEAT = ['taskbar-liquid', 'taskbar-radius-27', 'taskbar-clear', 'ffcss-rounded-tabs', 'ffcss-pill-tabs', 'ffcss-accent-tab', 'ffcss-round-urlbar', 'ffcss-close-on-hover', 'kwin-wobblywindows', 'kwin-magiclamp', 'taskbar-autohide', 'ffcss-compact-tabs'];
    return page('App Store', 'Popular apps, thousands more from Debian and Flathub, and add-ons for your desktop. Debian apps are checked by Debian; Flathub apps run in a sandbox.', J([
      hero({ t: 'The full Store', d: 'Top apps, games, app pages with screenshots, your library and updates.', badge: `<span class="ro-cs-badge48">${ic('apphub', 24)}</span>`, act: pill('Open the Store', { p: 1, go: 'store:home' }) }),
      `<div class="ro-cs-btns">${pill('Apps', { s: tab === 'apps', attrs: 'data-pickv="storeTab:apps"' })}${pill('Desktop add-ons', { s: tab === 'addons', attrs: 'data-pickv="storeTab:addons"' })}</div>`,
      tab === 'apps' ? field('Search apps: browser, photo editor, Discord, Blender…', { i: 'search', is: 16, cls: 'ro-cs-big ro-cs-big44', attrs: 'data-ccstoreq' }) + card('Popular', `<div class="ro-cc-pop">${POP.map((id) => { const a = APP(id);
        return `<div class="ro-cc-popc" data-store-app="${id}">${appIcon(a, 40)}<div><b>${esc(a.n)}</b><small>${esc(SHORT[id])}</small></div>${pill(ST.installed[id] ? 'Open' : 'Get', { p: !ST.installed[id], attrs: `data-store-get="${id}"` })}</div>`; }).join('')}</div>`)
        : card('For your desktop', `<div class="ro-cc-adgrid">${FEAT.map((id) => ADDONS.find((a) => a.id === id)).filter(Boolean).map((a) => `<div class="ro-cc-adc${addonOn(a) ? ' ro-on' : ''}" data-addon="${a.id}"><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div>${sw('ad:' + a.id, addonOn(a))}</div>`).join('')}</div>`)
        + pill(`All ${ADDON_TOTAL} add-ons`, { go: 'addons' }),
    ])); };

  // ---- Gaming Center (GamesPage.qml)
  const GAMES = [['Counter-Strike 2', 'steam'], ['Cyberpunk 2077', 'steam'], ['Baldur\'s Gate 3', 'steam'], ['ELDEN RING', 'steam'], ['Hades II', 'steam'], ['Rocket League', 'heroic'], ['Hollow Knight', 'heroic'], ['Minecraft', 'lutris'], ['Stardew Valley', 'steam'], ['Deep Rock Galactic', 'steam']];
  P.games = () => { const gm = sv('gamemode', R.tog('gamemode') && R.tog('gamemode').on), steamAsk = S.pick.steamAsk;
    const tools = [['steam', 'Steam', 'Valve\'s game store. Runs Windows games with Proton.', 1], ['lutris', 'Lutris', 'Games from GOG, Battle.net, emulators and more.', 1], ['wine', 'Wine', 'Runs Windows programs and older games.', 1],
      ['gamescope', 'Gamescope', 'Upscaling, frame limit and HDR for games.', 1], ['corectrl', 'CoreCtrl', 'Tunes AMD graphics clocks, fans and power.', 0], ['vkbasalt', 'vkBasalt', 'A sharper picture in Vulkan games.', 0]];
    const ic2 = { steam: 'steam', lutris: 'lutris', wine: 'wine', gamescope: 'video-display', corectrl: 'cpu', vkbasalt: 'color-management' };
    return page('Gaming Center', 'All your games, Game mode and Proton in one place.', J([
      `<div class="${gm ? 'ro-cc-gmon' : ''}">${hero({ t: gm ? 'Game mode is on' : 'Game mode', d: `Boosts CPU and GPU while you play. Now: ${gm ? 'performance' : pv('profile', 'balanced')} · ${PC.gpu} (NVIDIA 580.95.05)`, dc: 'var(--ro-muted)', ts: gm ? 35 : 8, badge: gl('input-gaming', 40), act: sw('gamemode', gm) })}</div>`,
      card(`Library · ${GAMES.length} games`, `<div class="ro-cc-covers">${GAMES.map(([n, src]) => `<button class="ro-cc-cover" data-act="simPlay" data-game="${esc(n)}" style="--h:${(n.length * 37) % 360}"><b>${esc(n)}</b><code>${src === 'steam' ? 'Steam' : src === 'heroic' ? 'Heroic' : 'Lutris'}</code><i>${ic('play', 26)}</i></button>`).join('')}</div>
        <div class="ro-cs-btns ro-cs-top">${pill('Refresh library', { i: 'view-refresh', a: 'simRefresh' })}</div>`),
      card('Launchers and tools', tools.map(([id, n, d, inst]) => row({ i: ic2[id], l: n, d, c: inst ? `<span class="ro-cs-ok">Installed</span>${id === 'steam' ? pill('Open store', { a: 'simSteamStore' }) : ''}` : pill(S.pick['inst:' + id] ? 'Installing…' : 'Install', { a: 'toolInstall', dis: !!S.pick['inst:' + id], attrs: `data-tool="${id}"` }) })).join('')
        + (steamAsk ? `<div class="ro-cc-warnbox"><p>Steam is closed-source software from Valve. Installing it means you accept the Steam Subscriber Agreement.</p><div class="ro-cs-btns">${pill('I accept: install Steam', { p: 1, a: 'steamCancel' })}${pill('Cancel', { a: 'steamCancel' })}</div></div>` : '')),
      card('Proton', `${note('Runs Windows games on Steam. GE-Proton adds fixes for some games.')}${row({ i: 'applications-games', l: 'Proton 10.0', d: 'Valve' })}${row({ i: 'applications-games', l: 'Proton Experimental', d: 'Valve' })}${row({ i: 'applications-games', l: 'GE-Proton10-25', d: 'Community build' })}
        <div class="ro-cs-btns ro-cs-top">${pill(S.pick.geDl != null ? `Downloading… ${S.pick.geDl}%` : 'Get GE-Proton', { a: 'geProton', dis: S.pick.geDl != null })}</div>`),
      card('Performance overlay', row({ i: 'utilities-system-monitor', l: 'MangoHud', d: 'Shows FPS and CPU/GPU load in games.', c: pill('Open GOverlay', { a: 'simGOverlay' }) })),
    ])); };

  // ---- Task Manager (ProcessesPage.qml)
  const PROCS = [['riven-shell', 'len', 1.6, 182, 14], ['kwin_wayland', 'len', 2.4, 214, 22], ['librewolf', 'len', 3.1, 912, 96], ['Isolated Web Co', 'len', 1.8, 431, 31], ['steam', 'len', 0.7, 524, 74],
    ['steamwebhelper', 'len', 0.5, 388, 28], ['Discord', 'len', 0.9, 466, 41], ['spotify', 'len', 0.6, 302, 36], ['konsole', 'len', 0.2, 64, 6], ['dolphin', 'len', 0.1, 92, 9], ['pipewire', 'len', 0.6, 24, 3],
    ['wireplumber', 'len', 0.2, 18, 4], ['Xwayland', 'len', 0.3, 70, 5], ['riven-control', 'len', 0.8, 148, 12], ['baloo_file', 'len', 0.0, 41, 2], ['kdeconnectd', 'len', 0.1, 38, 7],
    ['systemd', 'root', 0.1, 14, 1], ['NetworkManager', 'root', 0.1, 22, 4], ['clamd', 'clamav', 0.1, 980, 3], ['nvidia-powerd', 'root', 0.0, 8, 2], ['opensnitchd', 'root', 0.2, 46, 11],
    ['snapperd', 'root', 0.0, 12, 2], ['bluetoothd', 'root', 0.0, 6, 1], ['gamemoded', 'len', 0.0, 6, 3], ['systemd-journald', 'root', 0.0, 28, 1]].map((p, i) => ({ pid: 1 + (i ? 600 + i * 173 + (i * 37) % 97 : 0), name: p[0], user: p[1], cpu: p[2], mem: p[3], threads: p[4] }));
  P.processes = () => `<div class="ro-cc-tm"><div class="ro-cc-tmhead"><h1>Task Manager</h1>
      <div class="ro-cc-tm3">${['CPU', 'MEMORY', 'GPU'].map((l, i) => `<div class="ro-cc-live ro-cc-live-s"><small>${l}</small><b data-live="tm${i}"></b><canvas data-spark="tm${i}"></canvas></div>`).join('')}</div>
      <div class="ro-cs-btns">${field('Filter by name or PID', { i: 'search', w: 260, v: S.pick.procQ || '', attrs: 'data-procq' })}<span class="ro-cs-ptext ro-cs-muted" data-live="ptotal">${PROCS.length + 287} processes</span><i style="width:20px"></i>
        ${pill('End task', { a: 'endTask', dis: !S.pick.sel })}${pill('Force quit…', { d: 1, a: 'forceAsk', dis: !S.pick.sel })}</div>
      ${S.pick.forceAsk ? `<div class="ro-cs-btns"><span class="ro-cs-ptext">Force quit ${esc(S.pick.selName)} (PID ${S.pick.sel})? Unsaved work is lost.</span>${pill('Force quit', { d: 1, a: 'forceDo' })}${pill('Close', { a: 'forceNo' })}</div>` : ''}</div>
    <div class="ro-cc-tmcols">${[['Name', 'name'], ['PID', 'pid'], ['User', ''], ['CPU', 'cpu'], ['Memory', 'mem'], ['Threads', '']].map(([t, k]) => `<span${k ? ` data-sort="${k}"` : ''} class="${pv('sort', 'cpu') === k ? 'ro-s' : ''}">${t}${pv('sort', 'cpu') === k ? '  ▾' : ''}</span>`).join('')}</div>
    <div class="ro-cc-tmlist" data-plist></div></div>`;
  function drawProcs(el) {
    const L = el.querySelector('[data-plist]'); if (!L) return;
    const q = (S.pick.procQ || '').toLowerCase(), k = pv('sort', 'cpu');
    const list = PROCS.filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.pid).includes(q)).sort((a, b) => k === 'name' ? a.name.localeCompare(b.name) : k === 'pid' ? a.pid - b.pid : b[k] - a[k]);
    L.innerHTML = list.map((p) => `<div class="ro-cc-proc${S.pick.sel === p.pid ? ' ro-s' : ''}" data-pid="${p.pid}" title="/usr/bin/${esc(p.name)}"><span>${esc(p.name)}</span><code>${p.pid}</code><span class="ro-cs-silver">${p.user}</span><code class="${p.cpu > 50 ? 'ro-cs-warn' : ''}">${p.cpu.toFixed(1)}%</code><code>${p.mem >= 1024 ? (p.mem / 1024).toFixed(2) + ' GiB' : p.mem.toFixed(0) + ' MiB'}</code><code class="ro-cs-silver">${p.threads}</code></div>`).join('');
  }
  function liveTM(el) {
    const s = R.sys, set = (k, v) => { const n = el.querySelector(`[data-live="${k}"]`); if (n) n.textContent = v; };
    set('tm0', pct(s.cpuTotal)); set('tm1', (s.mem * PC.memTotal / 32).toFixed(1) + ' GiB'); set('tm2', pct(s.gpu));
    [s.hist.cpu, s.hist.mem, s.hist.gpu].forEach((h, i) => { const c = el.querySelector(`[data-spark="tm${i}"]`); if (c) R.ui.spark(c, h.slice(-60), { max: 100, lw: 1.5 }); });
    PROCS.forEach((p) => { p.cpu = Math.max(0, +(p.cpu * 0.7 + Math.random() * (/librewolf|kwin|Web|riven-shell/.test(p.name) ? 4 : 1) * 0.3).toFixed(1)); p.mem = Math.max(4, Math.round(p.mem + (Math.random() - 0.5) * 5)); });
    drawProcs(el);
  }
  MOUNT.processes = (el) => { liveTM(el); return R.on('tick', () => { if (!S.hoverList) liveTM(el); }); };

  // ---- Startup & services (ServicesPage.qml)
  const ESSENTIAL = ['dbus.service', 'dbus-broker.service', 'sddm.service', 'display-manager.service', 'polkit.service', 'systemd-logind.service', 'systemd-journald.service', 'systemd-udevd.service'];
  const SYS_SVC = [['bluetooth.service', 'Bluetooth service', 'running'], ['clamav-daemon.service', 'Clam AntiVirus userspace daemon', 'running'], ['cups.service', 'CUPS Scheduler', 'running'],
    ['dbus.service', 'D-Bus System Message Bus', 'running'], ['fstrim.service', 'Discard unused blocks on filesystems', 'dead'], ['NetworkManager.service', 'Network Manager', 'running'],
    ['nvidia-persistenced.service', 'NVIDIA Persistence Daemon', 'running'], ['opensnitch.service', 'Application firewall OpenSnitch', 'running'], ['polkit.service', 'Authorization Manager', 'running'],
    ['power-profiles-daemon.service', 'Power Profiles daemon', 'running'], ['riven-firewall.service', 'RIVEN firewall (nftables)', 'exited'], ['riven-security-watch.service', 'RIVEN crypto-miner watch', 'running'],
    ['sddm.service', 'Simple Desktop Display Manager', 'running'], ['snapperd.service', 'DBus interface for snapper', 'running'], ['ssh.service', 'OpenBSD Secure Shell server', 'dead'],
    ['systemd-journald.service', 'Journal Service', 'running'], ['systemd-logind.service', 'User Login Management', 'running'], ['systemd-resolved.service', 'Network Name Resolution', 'running'],
    ['systemd-timesyncd.service', 'Network Time Synchronization', 'running'], ['systemd-udevd.service', 'Rule-based Manager for Device Events and Files', 'running'], ['tor.service', 'Anonymizing overlay network for TCP', 'dead'],
    ['udisks2.service', 'Disk Manager', 'running'], ['upower.service', 'Daemon for power management', 'running']];
  P.services = () => { const f = (S.pick.svcQ || '').toLowerCase(), ask = S.pick.svcStop;
    return page('Startup & services', 'Apps that start when you sign in, and background services.', J([
      card('Startup apps', [['Discord', 'com.discordapp.Discord.desktop', 1], ['Steam', 'steam.desktop', 1], ['KDE Connect', 'org.kde.kdeconnect.daemon.desktop', 1], ['Spotify', 'com.spotify.Client.desktop', 0], ['RIVEN Welcome', 'riven-welcome-once.desktop', 0]]
        .map(([n, fl, on]) => row({ l: n, d: fl, c: sw('auto:' + fl, on) })).join('')),
      card('Your services', [['pipewire.service', 'PipeWire Multimedia Service'], ['wireplumber.service', 'Multimedia Service Session Manager'], ['pipewire-pulse.service', 'PipeWire PulseAudio'], ['riven-notifyd.service', 'RIVEN notifications'], ['kdeconnect.service', 'KDE Connect'], ['gamemoded.service', 'gamemode daemon']]
        .map(([u, d], i) => row({ l: u, d: d + (i === 5 ? ' · inactive (dead)' : ' · active (running)'), c: i === 5 ? pill('Start', { a: 'simSvc' }) : pill('Stop', { a: 'simSvc' }) + pill('Restart', { a: 'simSvc' }) })).join('')),
      card('System services', `${field('Filter services', { w: 300, v: S.pick.svcQ || '', attrs: 'data-svcq' })}${note('Changing a system service asks for your password.', 'ro-cs-muted ro-cs-top')}
        <div data-svclist>${SYS_SVC.filter(([u, d]) => !f || u.includes(f) || d.toLowerCase().includes(f)).map(([u, d, sub]) => row({ l: u, d,
          c: `${dot(sub === 'running' ? 'var(--ro-ok)' : 'var(--ro-graphite)')}<code class="ro-cs-sub">${sub}</code>${ESSENTIAL.includes(u) ? '<span class="ro-cs-muted ro-cs-ptext">Essential</span>' : pill(sub !== 'running' && sub !== 'exited' ? 'Start' : ask === u ? 'Really stop' : 'Stop', { d: ask === u, a: 'svcStop', attrs: `data-unit="${u}" data-run="${sub === 'running' || sub === 'exited' ? 1 : 0}"` })}` })).join('')}</div>`),
    ])); };

  // ---- Privacy Center (PrivacyPage.qml)
  const DNS = [['system', 'Your network\'s DNS (not encrypted)'], ['quad9', 'Quad9'], ['mullvad', 'Mullvad'], ['mullvad-adblock', 'Mullvad · blocks ads and trackers'], ['adguard', 'AdGuard · blocks ads and trackers'], ['cloudflare', 'Cloudflare']];
  P.privacy = () => { const fw = sv('firewall', R.tog('firewall') ? R.tog('firewall').on : true), dns = pv('dns', 'mullvad-adblock'), af = sv('appfw', true), mac = true;
    const score = 40 + (fw ? 20 : 0) + (dns !== 'system' ? 20 : 0) + (mac ? 10 : 0) + (af ? 10 : 0), vault = pv('vault', 'locked');
    return page('Privacy Center', 'RIVEN collects nothing about you. Choose what can reach this computer.', J([
      `<section class="ro-cc-score"><div class="ro-cc-ring"><b>${score}</b></div><div><h2>${score >= 90 ? 'Very well protected' : score >= 70 ? 'Well protected' : 'Can be improved'}</h2>
        <div class="ro-cc-chips">${[['No telemetry', 1], ['Firewall', fw], ['Encrypted DNS', dns !== 'system'], ['Private Wi-Fi address', mac], ['App firewall', af]].map(([t, ok]) => `<span>${dot(ok ? 'var(--ro-ok)' : 'var(--ro-warn)')}${t}</span>`).join('')}</div></div></section>`,
      card('Firewall', J([row({ i: 'security-high', l: 'Block incoming connections', d: 'Nothing can connect in unless you allow it below.', c: sw('firewall', fw) }),
        (S.pick.ports || [['KDE Connect', '1714-1764', 'tcp'], ['Minecraft server', '25565', 'tcp'], ['LocalSend', '53317', 'tcp']]).map(([n, p, pr], i) => row({ i: 'network-connect', l: n, d: `Allowed: port ${p}/${pr}`, c: pill('Close', { d: 1, a: 'portClose', attrs: `data-i="${i}"` }) })).join(''),
        `<div class="ro-cs-btns ro-cs-top">${field('25565/tcp', { w: 130, cls: 'ro-cs-mono', attrs: 'data-port' })}${field('Name, e.g. Minecraft', { w: 200, attrs: 'data-portname maxlength="40"' })}${pill('Allow', { p: 1, a: 'portAllow' })}</div>`])),
      card('Encrypted DNS', `${note('Hides the sites you look up from your network. Some also block ads in every app.')}<div class="ro-cc-dns">${DNS.map(([id, n]) => `<button class="${dns === id ? 'ro-s' : ''}" data-pickv="dns:${id}"><i></i><span>${esc(n)}</span></button>`).join('')}</div>`),
      card('Encrypted Vault', J([row({ i: vault === 'open' ? 'folder-unlocked' : 'folder-locked', l: vault === 'open' ? 'Vault is open' : 'Vault is locked', d: vault === 'open' ? 'Locks itself after 15 minutes without use.' : 'Type the password to open it.',
        c: vault === 'open' ? pill('Open folder', { a: 'simVaultFolder' }) + pill('Lock', { p: 1, a: 'vaultLock' }) : '' }),
        vault === 'open' ? '' : `<div class="ro-cs-btns ro-cs-top">${field('Vault password', { type: 'password', w: 260, attrs: 'data-vaultpw' })}${pill('Unlock', { p: 1, a: 'vaultOpen' })}</div>`])),
      card('Anonymity and app control', J([
        row({ i: 'preferences-system-privacy', l: 'Tor Browser', d: 'Browse anonymously. The official version, kept up to date.', c: pill('Open', { a: 'simTor' }) }),
        row({ i: 'network-vpn', l: 'Tor for other apps', d: 'Lets other apps go through Tor (127.0.0.1:9050).', c: sw('torsvc', false) }),
        row({ i: 'network-workgroup', l: 'App firewall', d: 'Asks before an app goes online for the first time.', c: sw('appfw', true) }),
      ])),
      card('Your data', J([row({ i: 'dialog-ok-apply', l: 'Usage data', d: 'Never collected.' }), row({ i: 'network-wireless', l: 'Wi-Fi address', d: 'Changes per network, so you can\'t be tracked.' }),
        row({ i: 'librewolf', l: 'Browser', d: 'LibreWolf blocks ads and trackers. HTTPS only.' }), row({ i: 'edit-clear-history', l: 'Clear recent files', d: 'Forgets recently opened files and picture previews.', c: pill('Clear now', { a: 'simClear' }) })])),
    ])); };
  SWHOOK.appfw = () => rerender();

  // ---- Security Center (SecurityPage.qml)
  P.security = () => { const sc = S.pick.scan;
    return page('Security Center', 'Finds viruses, crypto-miners and rootkits. Nothing leaves this computer.', J([
      hero({ tint: 'var(--ro-ok)', t: sc ? 'Scanning…' : 'No threats found', d: `Last scan: ${S.pick.scanned ? 'just now' : '3 days ago'} · ${S.pick.scanned || '48,213'} files`, dc: 'var(--ro-muted)',
        badge: `<span class="ro-cc-shield${sc ? ' ro-scan' : ''}">${ic('security', 36)}<i></i></span>`,
        act: `${pill('Quick scan', { i: 'system-search', p: 1, a: 'scan', dis: !!sc })}${pill('Home folder', { a: 'scan', dis: !!sc })}${pill('Full scan', { i: 'security-high', a: 'scan', dis: !!sc })}` }),
      sc ? card('Scan in progress', `<p class="ro-cs-ptext" data-live="scanstage">${esc(sc.stage)}</p><div class="ro-cc-bar"><i data-live="scanbar" style="width:${sc.p}%"></i></div><code class="ro-cs-path" data-live="scanfile">${esc(sc.file)}</code><div class="ro-cs-btns ro-cs-top">${pill('Stop', { a: 'scanStop' })}</div>`) : '',
      card('Quarantine', note('Nothing in quarantine.', 'ro-cs-muted')),
      card('Protection', J([
        row({ i: 'cpu', l: 'Crypto-miner watch', d: 'Checks running programs for miners every 2 minutes.', c: sw('minerWatch', true) }),
        row({ i: 'view-calendar', l: 'Weekly quick scan', d: 'Scans Downloads and Desktop once a week.', c: sw('weeklyScan', true) }),
        row({ i: 'view-refresh', l: 'Virus signatures', d: 'ClamAV 1.4.3 · daily.cvd 27851 · updated today 06:12', c: pill('Update now', { a: 'simSigs' }) }),
        row({ i: 'code-context', l: 'Detection rules', d: 'YARA 4.5.2 · 412 RIVEN rules (miners, persistence, webshells)' }),
        row({ i: 'applications-system', l: 'Security toolkit', d: 'Nmap, Wireshark, Hashcat and more.', c: pill('Open', { go: 'toolkit' }) }),
      ])),
    ])); };

  // ---- NetScope (NetScopePage.qml)
  const NET_APPS = [['librewolf', 14, 14, 0, [['github.com', 443, 'HTTPS'], ['duckduckgo.com', 443, 'HTTPS'], ['youtube.com', 443, 'HTTPS'], ['i.ytimg.com', 443, 'HTTPS'], ['addons.mozilla.org', 443, 'HTTPS']]],
    ['Discord', 6, 6, 0, [['gateway.discord.gg', 443, 'HTTPS'], ['cdn.discordapp.com', 443, 'HTTPS'], ['162.159.135.232', 443, '']]], ['steam', 5, 5, 0, [['api.steampowered.com', 443, 'HTTPS'], ['cm2-fra1.cm.steampowered.com', 27017, ''], ['cache4-fra1.steamcontent.com', 443, 'HTTPS']]],
    ['spotify', 3, 3, 0, [['ap-gew4.spotify.com', 4070, ''], ['spclient.wg.spotify.com', 443, 'HTTPS']]], ['kdeconnectd', 2, 0, 2, [['192.168.178.41', 1716, 'KDE Connect']]], ['system', 4, 3, 1, [['deb.debian.org', 443, 'HTTPS'], ['dns.mullvad.net', 853, 'DNS over TLS'], ['192.168.178.1', 53, 'DNS']]]];
  P.netscope = () => { const tot = NET_APPS.reduce((n, a) => n + a[1], 0) + ((R.sys.tickN % 3) - 1);
    return page('NetScope', 'Which apps talk to which servers, live. Nothing is looked up online.', J([
      `<section class="ro-cc-ns"><div><b data-live="nstot">${tot}</b><small>connections</small></div><div><b>${NET_APPS.length}</b><small>apps online</small></div><div><b>4</b><small>open ports</small></div><i class="ro-cc-pulse"></i></section>`,
      card('Apps online', NET_APPS.map(([app, n, inet, loc, rem]) => `<div class="ro-cc-nsapp">${row({ i: 'network-connect', l: app, d: `${n === 1 ? '1 connection' : n + ' connections'}${inet ? ` · ${inet} internet` : ''}${loc ? ` · ${loc} local` : ''}`, cls: 'ro-nodiv' })}
        <div class="ro-cc-nschips">${rem.map(([h, p, w]) => `<span class="${/^192\.168/.test(h) ? 'ro-local' : ''}">${esc(h)}:${p}${w ? '  ' + esc(w) : ''}</span>`).join('')}</div></div>`).join('')),
      card('Open ports', note('Programs waiting for connections. The firewall blocks them unless you allow the port.', 'ro-cs-muted')
        + [['1716/tcp · kdeconnectd', 'Open to every network'], ['53317/tcp · localsend', 'Open to every network'], ['631/tcp · cupsd', 'Only on 127.0.0.1'], ['53/udp · systemd-resolve', 'Only on 127.0.0.53']].map(([l, d]) => row({ i: 'network-server', l, d })).join('')
        + `<div class="ro-cs-btns ro-cs-top">${pill('Firewall rules', { go: 'privacy' })}</div>`),
    ])); };
  MOUNT.netscope = (el) => R.on('tick', (s) => { if (s.tickN % 3) return; const n = el.querySelector('[data-live="nstot"]'); if (n) n.textContent = NET_APPS.reduce((a, x) => a + x[1], 0) + (s.tickN % 4) - 1; });

  // ---- Security toolkit (ToolkitPage.qml)
  const TK_HAVE = { nmap: 1, ncat: 1, wireshark: 1, tshark: 1, tcpdump: 1, whois: 1, 'mtr-tiny': 1, john: 1, hashcat: 1, lynis: 1, rkhunter: 1, yara: 1, 'libimage-exiftool-perl': 1, gdb: 1, strace: 1 };
  P.toolkit = () => page('Security toolkit', 'Professional security tools, installed from Debian when you ask.', J([
    `<div class="ro-cc-warnbox ro-cc-warnrow">${ic('warn', 18)}<p>Only test computers and networks you own or have written permission to test. Anything else is illegal in most countries.</p></div>`,
    TOOLKIT.map(([gid, name, desc, tools]) => { const have = tools.filter((t) => TK_HAVE[t[2]] || S.pick['tk:' + gid]).length, all = have === tools.length;
      return card(`${name}  ·  ${have}/${tools.length}`, `<div class="ro-cc-tkhead"><p>${esc(desc)}</p><div class="ro-cs-btns">${all ? '' : pill(have ? 'Install rest' : 'Install all', { p: 1, a: 'tkInstall', attrs: `data-g="${gid}"` })}${have ? pill('Remove', { a: 'simTkRemove' }) : ''}</div></div>`
        + tools.map(([n, d, pkg]) => { const on = TK_HAVE[pkg] || S.pick['tk:' + gid]; return row({ i: on ? 'dialog-ok-apply' : 'package-x-generic', l: n, d: d + '  ·  ' + pkg, c: on ? pill('Open', { a: 'simTool', attrs: `data-tool="${esc(n)}"` }) : pill('Install', { a: 'simTkOne' }) }); }).join('')); }).join(''),
  ]));

  // ---- Update Center (UpdatesPage.qml)
  const UPD = { debian: [['linux-image-6.18.59-riven', '6.18.58-1', '6.18.59-1', 1], ['openssl', '3.5.1-1', '3.5.1-1+deb13u1', 1], ['libssl3t64', '3.5.1-1', '3.5.1-1+deb13u1', 1], ['firefox-esr-l10n-de', '140.4.0esr-1', '140.5.0esr-1'], ['mesa-vulkan-drivers', '25.0.7-2', '25.0.7-2+deb13u1'], ['riven-shell', '1.0.0~dev1.41', '1.0.0~dev1.42'], ['tzdata', '2025b-4', '2025c-0+deb13u1']],
    flatpak: [['com.discordapp.Discord', '0.0.111', '0.0.112'], ['com.spotify.Client', '1.2.74.477', '1.2.76.298'], ['org.freedesktop.Platform.GL.nvidia-580-95-05', '', '1.4']], firmware: [['Samsung SSD 990 PRO 2TB', '4B2QJXD7', '7B2QJXD7']] };
  P.updates = () => { const done = S.pick.updDone, w = S.pick.updRun, n = done ? 0 : 11;
    return page('Update Center', 'Fixes and new versions for the system and your apps. A snapshot is taken first.', J([
      hero({ tint: n ? 'var(--ro-warn)' : 'var(--ro-accent)', t: w ? w : n ? `${n} updates available` : 'Everything is up to date', d: n ? '3 are security fixes. Install them soon.' : 'Last checked today, 09:41',
        badge: `<span class="ro-cc-updb${w ? ' ro-spin' : ''}">${ic(n ? 'update' : 'check', 28)}</span>`, act: pill('Check again', { a: 'updCheck', dis: !!w }) + (n ? pill('Install all', { p: 1, i: 'system-software-update', a: 'updAll', dis: !!w }) : '') }),
      done ? '' : [['debian', 'System'], ['flatpak', 'Flathub apps'], ['firmware', 'Firmware']].map(([k, t]) => card(`${t} · ${UPD[k].length}`, UPD[k].map(([nm, o, v, sec]) =>
        `<div class="ro-cc-upd">${sec ? dot('var(--ro-warn)') : '<i class="ro-cs-dot"></i>'}<span>${esc(nm)}</span><code>${o ? esc(o) + '  →  ' : ''}${esc(v)}</code></div>`).join(''))).join(''),
    ])); };

  // ---- System Doctor (DoctorPage.qml)
  P.doctor = () => { const fixed = S.pick.docFixed, score = fixed ? 100 : 92;
    const checks = [['/: free space', 'ok', '1451.0 GB free (78 %)'], ['Disk health', 'ok', 'No disk reports problems'], ['Background services', fixed ? 'ok' : 'warn', fixed ? 'All running' : 'Not running: fstrim.service', fixed ? '' : 'Try to restart them'],
      ['Updates', 'warn', '11 updates waiting, 3 for security', 'Open Update Center', 'updates'], ['Firewall', 'ok', 'Blocking incoming connections'], ['Malware scan', 'ok', 'Last scan 3 days ago: clean', 'Open Security Center', 'security'],
      ['Temperature', 'ok', `Hottest sensor ${Math.round(R.sys.temp + 6)} °C`], ['Memory', 'ok', `${Math.round(100 - R.sys.mem / 32 * 100)} % free`]];
    return page('System Doctor', 'A quick check-up. Anything wrong has a button that fixes it.', J([
      hero({ tint: score >= 85 ? 'var(--ro-ok)' : 'var(--ro-warn)', t: score >= 85 ? 'Your computer is healthy' : 'A few things need attention', d: fixed ? 'Restarted fstrim.service.' : '',
        badge: `<span class="ro-cc-dwrap"><i class="ro-cc-dring" style="--v:${score}"></i><b>${score}</b></span>`, act: pill('Check again', { a: 'docAgain' }) }),
      card('Check-up', checks.map(([t, st, d, fx, go]) => row({ i: st === 'ok' ? 'emblem-ok' : 'dialog-warning', l: t, d, c: dot(st === 'ok' ? 'var(--ro-ok)' : 'var(--ro-warn)') + (fx ? pill(fx, go ? { go } : { a: 'docFix' }) : '') })).join('')),
    ])); };

  // ---- Driver Manager (DriversPage.qml)
  P.drivers = () => { const nv = S.pick.nvInst;
    const devs = [['NVIDIA graphics', 'GeForce RTX 5060 Ti (GB206)', 'nvidia-open-kernel-dkms 580.95.05', 1, 'nvidia'], ['AMD processor microcode', 'Ryzen 5 7500X3D', 'amd64-microcode', 1], ['Wi-Fi firmware', 'MediaTek MT7922 (RZ616)', 'firmware-mediatek', 1],
      ['Ethernet firmware', 'Realtek RTL8125 2.5GbE', 'firmware-realtek', 1], ['Bluetooth firmware', 'MediaTek MT7922 Bluetooth', 'firmware-mediatek', 1], ['NVIDIA CUDA for apps', 'GeForce RTX 5060 Ti', 'nvidia-cuda-toolkit', nv ? 1 : 0]];
    const miss = devs.filter((d) => !d[3]).length;
    return page('Driver Manager', 'Extra drivers for graphics, Wi-Fi and the processor. Installing one needs a restart.', J([
      hero({ t: miss ? (miss === 1 ? '1 driver to install' : miss + ' drivers to install') : 'All drivers are in place', d: nv ? 'Installed. Restart to use the new driver.' : '', act: miss ? pill('Install all', { p: 1, a: 'nvInstall' }) : '' }),
      card('Your hardware', devs.map(([w, dev, pkg, inst, use]) => row({ i: /graphics|CUDA/.test(w) ? 'video-display' : /Wi-Fi/.test(w) ? 'network-wireless' : 'cpu', l: w, d: `${dev} · ${pkg}${use ? ' · using ' + use : ''}`, c: inst ? '<span class="ro-cs-ok ro-cs-12">Installed</span>' : pill('Install', { a: 'nvInstall' }) })).join('')),
    ])); };

  // ---- Backup to a drive (BackupPage.qml)
  P.backup = () => { const last = S.pick.bkNow;
    return page('Backup to a drive', 'Copies your files to a USB or external drive. Each backup is a normal folder.', J([
      hero({ t: S.pick.bkRun || (last ? 'Last backup ' + last : 'Last backup 6 Dec, 20:00'), d: 'BACKUP is plugged in', act: pill('Back up now', { p: 1, i: 'document-save', a: 'bkRun', dis: !!S.pick.bkRun }) }),
      card('Drives', row({ i: 'drive-removable-media', l: 'BACKUP · in use', d: '702 GB free of 931 GB · has backups', c: pill('Open', { a: 'simBkOpen' }) }) + row({ i: 'drive-removable-media', l: 'SanDisk 64GB', d: '58 GB free of 59 GB', c: pill('Use', { a: 'simBkUse' }) })
        + `<div class="ro-cs-btns ro-cs-top">${pill('Look again', { a: 'simLook' })}</div>`),
      card('Automatic', row({ i: 'chronometer', l: 'Back up every day at 8 pm', d: 'When the drive is plugged in. Missed days catch up later.', c: sw('bkSched', true) })),
    ])); };

  // ---- Backup & recovery (RecoveryPage.qml)
  P.recovery = () => { const snaps = S.pick.snaps || (S.pick.snaps = [[57, 'Before new drivers', '', 'Sun 07 Dec 2026 09:12', 1], [56, 'apt', 'post', 'Sat 06 Dec 2026 21:40'], [55, 'apt', 'pre', 'Sat 06 Dec 2026 21:38'], [54, 'timeline', '', 'Sat 06 Dec 2026 18:00'], [53, 'apt', 'post', 'Fri 05 Dec 2026 19:02'], [52, 'apt', 'pre', 'Fri 05 Dec 2026 19:01'], [48, 'Fresh install', '', 'Mon 01 Dec 2026 16:27', 1]]);
    const cr = S.pick.restoreAsk, cd = S.pick.delAsk;
    return page('Backup & recovery', 'Snapshots of the system. Your own files are never touched.', J([
      cr ? card(`Restore snapshot ${cr}?`, `<p class="ro-cs-ptext ro-cs-silver">After a restart, programs and settings go back to that snapshot. Your home folder stays as it is, and you can undo this.</p><div class="ro-cs-btns ro-cs-top">${pill('Restore', { d: 1, a: 'simRestore' })}${pill('Cancel', { a: 'restoreNo' })}</div>`) : '',
      card('New snapshot', `<div class="ro-cs-btns">${field('Name, e.g. Before new drivers', { w: 320, attrs: 'data-snapname maxlength="100"' })}${pill('Create snapshot', { p: 1, a: 'snapCreate' })}</div>`),
      card(`Snapshots  ·  ${snaps.length}`, snaps.map(([n, d, t, date, imp]) => row({ i: imp ? 'starred' : t === 'pre' ? 'go-previous' : t === 'post' ? 'go-next' : 'document-save', l: `#${n}  ·  ${d}${t === 'pre' ? '  ·  before update' : t === 'post' ? '  ·  after update' : ''}`, d: date + (imp ? '  ·  kept longer' : ''),
        c: pill('Restore…', { a: 'restoreAsk', attrs: `data-n="${n}"` }) + (cd === n ? pill('Really delete', { d: 1, a: 'snapDel', attrs: `data-n="${n}"` }) : pill('Delete', { a: 'delAsk', attrs: `data-n="${n}"` })) })).join('')),
      card('Automatic snapshots', row({ l: 'Around updates', d: 'Before and after every install or update.', c: sw('aptSnaps', true) }) + row({ l: 'Snapshots to keep', d: 'Older ones are removed. Important ones stay longer.', c: pick('snapLimit', [[5, '5'], [10, '10'], [20, '20']], 10) })),
      card('Undo a restore', `${note('Each restore keeps the system it replaced.', 'ro-cs-muted')}<div class="ro-cs-btns ro-cs-top">${pill('Show saved systems', { a: 'savedShow' })}</div>${S.pick.saved ? row({ l: 'Before restore of 2026-12-02 18:14', c: pill('Switch back', { a: 'simUndo' }) + pill('Delete', { d: 1, a: 'simUndo' }) }) : ''}`),
    ])); };

  // ---- Welcome (WelcomePage.qml): six steps
  const APPPICK = [['kdeconnect', 'KDE Connect', 'Links your phone: notifications, files, clipboard', 1], ['localsend', 'LocalSend', 'Send files to nearby devices, like AirDrop', 1], ['vlc', 'VLC', 'Plays every video and music file', 1],
    ['discord', 'Discord', 'Voice and chat (Flathub)', 0], ['spotify', 'Spotify', 'Music (Flathub)', 0], ['vscode', 'Visual Studio Code', 'Code editor (Flathub)', 0], ['bitwarden', 'Bitwarden', 'Password manager (Flathub)', 0], ['obs', 'OBS Studio', 'Streaming and screen recording', 0]];
  P.welcome = () => { const st = +pv('wstep', 0), acc = (R.state.accent || '').toUpperCase(), wall = R.state.wallpaper;
    const steps = [
      () => `<section class="ro-cc-hello"><span>${RO.mark(130)}</span><div><h2>Hi. This is RIVEN.</h2><p>Private, protected and ready for games. Let's make it yours.</p>
        <div class="ro-cc-movebox"><p>Windows is on this computer too. Bring your files and apps over?</p>${pill('Move everything', { p: 1, go: 'move' })}</div>${pill('Let\'s go', { i: 'go-next', a: 'wNext' })}</div></section>`,
      () => card('Pick your look', `<div class="ro-cc-accents ro-cc-acc40">${['#713BDE', '#A879FF', '#5B6CFF', '#22B8CF', '#2FBF71', '#F08A24', '#E2557B', '#C8C5D6'].map((c) => `<button class="ro-cc-acc${c === acc ? ' ro-s' : ''}" style="background:${c}" data-accent="${c}"></button>`).join('')}</div>
        <div class="ro-cc-walls ro-cs-top16">${[['flow', 'Riven Flow'], ['fault', 'Fault Line'], ['nocturne', 'Nocturne'], ['living:dawn', 'Daylight (live)'], ['living:neon', 'Neon city (live)']].map(([id, t]) => `<button class="ro-cc-wall${wall === id ? ' ro-s' : ''}" data-wall="${id}"><i style="background:${wallBg(id)}"></i><span>${t}</span></button>`).join('')}</div>`),
      () => card('Coming from another computer?', `<p class="ro-cs-ptext ro-cs-silver ro-cs-14">Windows is on this computer too. RIVEN Move brings your files, passwords, apps and Wi-Fi over in one click.</p><div class="ro-cs-btns ro-cs-top">${pill('Yes, move my stuff', { p: 1, i: 'document-send', go: 'move' })}${pill('No, start fresh', { a: 'wNext' })}</div>`),
      () => card('How private?', `<div class="ro-cc-priv">${[['standard', 'Standard', 'Firewall on, no tracking, ads blocked in the browser.'], ['strict', 'Strict', 'Also blocks ads and trackers in every app (Mullvad DNS).']].map(([k, t, d]) => `<button class="${pv('wpriv', 'standard') === k ? 'ro-s' : ''}" data-pickv="wpriv:${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div>`),
      () => card('Your apps', APPPICK.map(([id, t, d, on]) => row({ i: 'application-x-executable', l: t, d, c: sw('wapp:' + id, on) })).join('') + row({ i: 'input-gaming', l: 'Steam and your games', d: 'Set up in the Gaming Center', c: pill('Gaming Center', { go: 'games' }) })
        + `<div class="ro-cs-btns ro-cs-top">${pill(S.pick.wInst ? 'Installing…' : 'Install selected', { p: 1, a: 'wInstall', dis: !!S.pick.wInst })}<span class="ro-cs-ptext ro-cs-muted ro-cs-12">${S.pick.wInst ? esc(S.pick.wInst) : 'Apps not in Debian come from Flathub.'}</span></div>`),
      () => `<section class="ro-cc-done"><h2>You're all set.</h2><p>Press the Windows key to search. Super+V shows your clipboard and Print takes a screenshot. Press Super+Shift+Esc twice to lock everything down.</p><div class="ro-cs-btns">${pill('Run a quick scan', { i: 'security-high', a: 'wScan' })}${pill('Finish', { p: 1, a: 'wFinish' })}</div></section>`,
    ];
    return page('Welcome to RIVEN', 'A few choices and you\'re done. You can change them later.', J([
      `<div class="ro-cc-dots">${steps.map((_, i) => `<i class="${i === st ? 'ro-now' : i < st ? 'ro-past' : ''}"></i>`).join('')}</div>`, steps[st](),
      st > 0 ? `<div class="ro-cs-btns">${pill('Back', { a: 'wBack' })}${st < 5 ? pill('Next', { p: 1, a: 'wNext' }) : ''}</div>` : '',
    ])); };

  // ---- RIVEN Move (MovePage.qml), start screen + sources
  P.move = () => { const m = pv('moveMode', 'start');
    const start = J([
      `<div class="ro-cc-detect">${gl('computer', 24)}<span>Windows is on this computer too. Move from it?</span>${pill('Show me', { p: 1, a: 'moveSources' })}</div>`,
      `<div class="ro-cc-src3">${[['net', 'Over the network', 'Windows, Mac or Linux on the same Wi-Fi.', 'network-wireless'], ['disk', 'From this disk', 'Windows or Linux installed next to RIVEN.', 'drive-harddisk'], ['folder', 'From a drive', 'A USB drive, external disk or backup folder.', 'drive-removable-media']]
        .map(([k, t, d, g]) => `<button data-act="${k === 'disk' ? 'moveSources' : k === 'net' ? 'moveNet' : 'simFolder'}"><span>${gl(g, 24)}</span><b>${t}</b><small>${d}</small></button>`).join('')}</div>`,
      card('What comes along', `<ul class="ro-cc-bul">${['Files: Desktop, Documents, Pictures, Music, Videos, OneDrive', 'Firefox: passwords, bookmarks, history, tabs and logins', 'Chrome, Edge and Brave: bookmarks and passwords', 'Password managers and your vault', 'Apps, or a good Linux replacement (LibreOffice for Office)', 'Wi-Fi passwords, SSH keys, fonts, wallpaper and mail'].map((t) => `<li>${t}</li>`).join('')}</ul>`),
    ]);
    const sources = card('Systems and drives on this computer', row({ i: 'computer', l: 'Windows · Windows 11 Pro · 1.8 TB', d: '/dev/nvme1n1p3', c: S.pick.moveOpen ? '' : pill('Open', { p: 1, a: 'moveOpen' }) })
      + (S.pick.moveOpen ? `<div class="ro-cc-indent">${row({ i: 'user-identity', l: 'Move from Len', d: '/run/riven-move/win/Users/Len', c: pill('Choose', { p: 1, a: 'simMoveChoose' }) })}</div>` : '')
      + row({ i: 'drive-removable-media', l: 'Drive · BACKUP · 931.5 GB', d: '/media/len/BACKUP · open, read-only' })
      + `<div class="ro-cs-btns ro-cs-top">${pill('Back', { a: 'moveBack' })}${pill('Look again', { a: 'moveSources' })}</div>`);
    const net = `<section class="ro-cc-wait"><h2>On your old computer, open a browser and go to:</h2><div class="ro-cc-link"><code>192.168.178.57:8765/move</code>${pill('Copy', { i: 'edit-copy', a: 'simCopy' })}</div>
      <p class="ro-cs-ptext ro-cs-silver">Press Download there and open the file. This screen does the rest.  Shorter: riven.local:8765 and the code 4827.</p>
      <div class="ro-cc-waitrow"><i class="ro-cc-pulse"></i><span>Waiting for your other computer…  Code 4827</span></div>
      ${row({ i: 'media-playback-start', l: 'Move everything automatically', d: 'Starts when the other computer connects. Turn off to choose first.', c: sw('autoMove', true) })}<div class="ro-cs-btns">${pill('Cancel', { a: 'moveBack' })}</div></section>`;
    return page('RIVEN Move', 'Bring files, passwords, apps and Wi-Fi from your old computer. Nothing there is changed.', m === 'sources' ? sources : m === 'waiting' ? net : start); };

  // ------------------------------------------------------------------ Control Center actions (all simulated or in-page)
  let current = null; // the open Control Center: { win, go, rerender }
  function rerender() { if (current) current.rerender(); }
  const sim = (t) => R.sim(t, 'Control Center');
  const ACT = {
    lock: () => { RO.lock && RO.lock(); },
    simSleep: () => sim('The computer would go to sleep now.'),
    askReboot: () => { S.pick.powerAsk = 'reboot'; rerender(); }, askOff: () => { S.pick.powerAsk = 'off'; rerender(); },
    powerCancel: () => { S.pick.powerAsk = ''; rerender(); },
    simPower: () => { const a = S.pick.powerAsk; S.pick.powerAsk = ''; rerender(); sim(a === 'off' ? 'RIVEN would shut down now.' : 'RIVEN would restart now.'); },
    simSink: () => sim('The sound would switch to this device.'), simNet: () => sim('This network adapter would disconnect.'), simBt: () => sim('Bluetooth would connect or disconnect this device.'),
    wifiScan: (b) => { b.querySelector('span').textContent = 'Scanning…'; b.disabled = true; setTimeout(rerender, 1400); },
    wifiJoin: (b) => { if (b.dataset.open === '1') { S.pick.wifiMsg = 'Connected to ' + b.dataset.ssid + '.'; rerender(); sim('Wi-Fi would connect to ' + b.dataset.ssid + '.'); } else { S.pick.wifiPending = b.dataset.ssid; S.pick.wifiMsg = ''; rerender(); } },
    wifiJoined: (b) => { S.pick.wifiPending = ''; S.pick.wifiMsg = 'Connected to ' + b.dataset.ssid + '.'; rerender(); sim('Wi-Fi would join ' + b.dataset.ssid + ' with that password.'); },
    wifiCancel: () => { S.pick.wifiPending = ''; rerender(); }, wifiOff: () => sim('Wi-Fi would disconnect.'),
    vpnFile: () => sim('A file dialog would ask for the .conf or .ovpn file from your VPN provider.'),
    dispKeep: (b, el) => { clearInterval(keepTimer); el.querySelector('[data-keep]').innerHTML = ''; },
    dispRevert: (b, el) => { const h = el.querySelector('[data-keep]'); if (h && h._revert) h._revert(); },
    accentApply: (b, el) => { const v = el.querySelector('[data-hex]').value.trim().toUpperCase(); if (/^#[0-9A-F]{6}$/.test(v)) { R.setAccent(v); rerender(); } },
    simWallFile: () => sim('A file dialog would open to choose an image (PNG, JPG or WebP).'),
    simRain: () => sim('Rain would fall on the dock for 15 seconds.'), simSnow: () => sim('Snow would settle on the dock for 15 seconds.'),
    simEffect: () => sim('A raven would fly across the screen.'), simExport: () => sim('A .riventheme file would be saved.'), simImport: () => sim('A .riventheme file would be loaded and applied.'),
    simPlay: (b) => sim(b.dataset.game + ' would start now.'), simRefresh: () => sim('Steam, Heroic and Lutris libraries would be read again.'), simSteamStore: () => sim('The Steam store would open.'),
    toolInstall: (b) => { const id = b.dataset.tool; if (id === 'steam') { S.pick.steamAsk = 1; return rerender(); } S.pick['inst:' + id] = 1; rerender(); setTimeout(() => { S.pick['inst:' + id] = 0; rerender(); sim(id + ' would be installed from Debian.'); }, 2200); },
    steamCancel: () => { S.pick.steamAsk = 0; rerender(); },
    geProton: () => { S.pick.geDl = 0; const t = setInterval(() => { S.pick.geDl = Math.min(100, S.pick.geDl + 9); if (S.pick.geDl >= 100) { clearInterval(t); S.pick.geDl = null; sim('GE-Proton would now be in ~/.steam/root/compatibilitytools.d.'); } if (current && S.page === 'games') rerender(); }, 260); rerender(); },
    simGOverlay: () => sim('GOverlay would open to set up MangoHud.'),
    endTask: () => sim(`${S.pick.selName} (PID ${S.pick.sel}) would be asked to quit.`), forceAsk: () => { S.pick.forceAsk = 1; rerender(); },
    forceDo: () => { S.pick.forceAsk = 0; sim(`${S.pick.selName} would be stopped at once.`); rerender(); }, forceNo: () => { S.pick.forceAsk = 0; rerender(); },
    simSvc: () => sim('The user service would be started, stopped or restarted.'),
    svcStop: (b) => { const u = b.dataset.unit; if (b.dataset.run === '1' && S.pick.svcStop !== u) { S.pick.svcStop = u; return rerender(); } S.pick.svcStop = ''; rerender(); sim(u + ' would be ' + (b.dataset.run === '1' ? 'stopped' : 'started') + ' (asks for your password).'); },
    portClose: (b) => { const l = (S.pick.ports || [['KDE Connect', '1714-1764', 'tcp'], ['Minecraft server', '25565', 'tcp'], ['LocalSend', '53317', 'tcp']]).slice(); l.splice(+b.dataset.i, 1); S.pick.ports = l; rerender(); },
    portAllow: (b, el) => { const p = el.querySelector('[data-port]').value.trim(), n = el.querySelector('[data-portname]').value.trim(); const m = /^(\d{1,5})\/(tcp|udp)$/.exec(p);
      if (!m) { el.querySelector('[data-port]').parentElement.classList.add('ro-bad'); return; } const l = (S.pick.ports || [['KDE Connect', '1714-1764', 'tcp'], ['Minecraft server', '25565', 'tcp'], ['LocalSend', '53317', 'tcp']]).slice(); l.push([n || 'Allowed', m[1], m[2]]); S.pick.ports = l; rerender(); },
    vaultOpen: (b, el) => { if (el.querySelector('[data-vaultpw]').value) { S.pick.vault = 'open'; rerender(); } }, vaultLock: () => { S.pick.vault = 'locked'; rerender(); },
    simVaultFolder: () => sim('Files would open the Vault folder.'), simTor: () => sim('Tor Browser would open.'), simClear: () => sim('Recent files and thumbnails would be forgotten.'),
    scan: () => { let p = 0; const files = ['/home/len/Downloads/GE-Proton10-25.tar.gz', '/home/len/Downloads/setup.exe', '/home/len/.local/share/Steam/steamapps/common', '/home/len/Desktop/notes.md', '/home/len/.config/autostart', '/usr/lib/riven'];
      S.pick.scan = { p: 0, stage: 'Checking running programs', file: files[0] }; rerender();
      const t = setInterval(() => { p += 4; const sc = S.pick.scan; if (!sc) return clearInterval(t); sc.p = p; sc.stage = p < 30 ? 'Checking running programs' : p < 70 ? 'Scanning Downloads and Desktop' : 'Looking for persistence and rootkits'; sc.file = files[Math.floor(p / 17) % files.length];
        if (p >= 100) { clearInterval(t); S.pick.scan = null; S.pick.scanned = '6,482'; rerender(); return; }
        if (current && S.page === 'security') { const el = current.content; const set = (k, v) => { const n = el.querySelector(`[data-live="${k}"]`); if (n) { if (k === 'scanbar') n.style.width = v + '%'; else n.textContent = v; } }; set('scanbar', p); set('scanstage', sc.stage); set('scanfile', sc.file); } }, 160); },
    scanStop: () => { S.pick.scan = null; rerender(); }, simSigs: () => sim('freshclam would download the newest virus signatures.'),
    tkInstall: (b) => { S.pick['tk:' + b.dataset.g] = 1; rerender(); sim('The tools would be installed from the Debian archive (asks for your password).'); },
    simTkRemove: () => sim('The installed tools of this group would be removed.'), simTkOne: () => sim('This tool would be installed from Debian.'), simTool: (b) => sim(b.dataset.tool + ' would open in a terminal or its own window.'),
    updCheck: () => { S.pick.updRun = 'Checking for updates…'; rerender(); setTimeout(() => { S.pick.updRun = ''; rerender(); }, 1500); },
    updAll: () => { const st = ['Taking a snapshot…', 'Downloading 11 updates…', 'Installing system updates…', 'Updating Flathub apps…']; let i = 0; S.pick.updRun = st[0]; rerender();
      const t = setInterval(() => { i++; if (i >= st.length) { clearInterval(t); S.pick.updRun = ''; S.pick.updDone = 1; rerender(); sim('Updates would now be installed; snapshot #58 would hold the old system.'); return; } S.pick.updRun = st[i]; rerender(); }, 1100); },
    docAgain: () => rerender(), docFix: () => { S.pick.docFixed = 1; rerender(); },
    nvInstall: () => { S.pick.nvInst = 1; rerender(); sim('nvidia-cuda-toolkit would be installed. A restart would follow.'); },
    bkRun: () => { const st = ['Looking for changes…', 'Copying 1,204 files…', 'Finishing…']; let i = 0; S.pick.bkRun = st[0]; rerender();
      const t = setInterval(() => { i++; if (i >= st.length) { clearInterval(t); S.pick.bkRun = ''; const d = new Date(); S.pick.bkNow = d.getDate() + ' ' + d.toLocaleString('en', { month: 'short' }) + ', ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); rerender(); return; } S.pick.bkRun = st[i]; rerender(); }, 1000); },
    simBkOpen: () => sim('Files would open “RIVEN Backups” on the drive.'), simBkUse: () => sim('This drive would become the backup drive.'), simLook: () => sim('Plugged-in drives would be listed again.'),
    restoreAsk: (b) => { S.pick.restoreAsk = +b.dataset.n; rerender(); }, restoreNo: () => { S.pick.restoreAsk = 0; rerender(); },
    simRestore: () => { const n = S.pick.restoreAsk; S.pick.restoreAsk = 0; rerender(); sim(`After a restart the system would go back to snapshot ${n}.`); },
    delAsk: (b) => { S.pick.delAsk = +b.dataset.n; rerender(); }, snapDel: (b) => { S.pick.snaps = S.pick.snaps.filter((s) => s[0] !== +b.dataset.n); S.pick.delAsk = 0; rerender(); },
    snapCreate: (b, el) => { const d = el.querySelector('[data-snapname]').value.trim(); const n = Math.max(...S.pick.snaps.map((s) => s[0])) + 1; const dt = new Date();
      S.pick.snaps.unshift([n, d || '(no description)', '', dt.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).replace(/,/g, '') + ' ' + dt.toTimeString().slice(0, 5)]); rerender(); },
    savedShow: () => { S.pick.saved = 1; rerender(); }, simUndo: () => sim('The saved system would be switched back or deleted (asks twice).'),
    wNext: () => { S.pick.wstep = Math.min(5, +pv('wstep', 0) + 1); rerender(); }, wBack: () => { S.pick.wstep = Math.max(0, +pv('wstep', 0) - 1); rerender(); },
    wInstall: () => { const names = APPPICK.filter(([id, , , on]) => sv('wapp:' + id, on)).map((a) => a[1]); S.pick.wInst = 'Installing ' + names.join(', ') + '…'; rerender(); setTimeout(() => { S.pick.wInst = ''; rerender(); sim(names.join(', ') + ' would be installed.'); }, 2200); },
    wScan: () => { go('security'); ACT.scan(); }, wFinish: () => { if (current) current.win.close(); },
    moveSources: () => { S.pick.moveMode = 'sources'; rerender(); }, moveNet: () => { S.pick.moveMode = 'waiting'; rerender(); }, moveBack: () => { S.pick.moveMode = 'start'; S.pick.moveOpen = 0; rerender(); },
    moveOpen: () => { S.pick.moveOpen = 1; rerender(); }, simMoveChoose: () => sim('RIVEN Move would read Len\'s files, browsers and apps on the Windows disk (read-only).'),
    simFolder: () => sim('A folder dialog would ask for the old home folder, a backup, or a drive.'), simCopy: () => sim('The link would be copied.'),
  };
  function go(id) { if (current) current.go(id); }

  // ------------------------------------------------------------------ the Control Center window (Main.qml)
  function renderControl(win) {
    win.el.classList.add('ro-control');
    const b = win.body;
    b.innerHTML = `<div class="ro-cc">
      <aside class="ro-cc-side"><div class="ro-cc-brand">${RO.mark(28)}<div><b>Control Center</b><code>${esc(host())}</code></div></div>
        <label class="ro-cc-search">${ic('search', 14)}<input placeholder="Find a setting" spellcheck="false"><button class="ro-cc-clear" hidden>${ic('close', 12)}</button></label>
        <nav class="ro-cc-nav"></nav></aside>
      <main class="ro-cc-stage"><div class="ro-cc-content"></div></main></div>`;
    const nav = b.querySelector('.ro-cc-nav'), input = b.querySelector('.ro-cc-search input'), clear = b.querySelector('.ro-cc-clear'), content = b.querySelector('.ro-cc-content');
    let dispose = null, q = '';
    const filtered = () => { const s = q.trim().toLowerCase(); return s ? PAGES.filter((p) => p.t.toLowerCase().includes(s) || p.k.includes(s)) : PAGES; };
    function drawNav() {
      const s = q.trim(); let last = '', html = '';
      if (s) html = filtered().map(navRow).join('') || `<p class="ro-cc-none">No setting called “${esc(s)}”.</p>`;
      else PAGES.forEach((p) => { if (p.s !== last) { html += `<div class="ro-cc-hdr${last ? '' : ' ro-first'}">${esc(SECTIONS[p.s])}</div>`; last = p.s; } html += navRow(p); });
      nav.innerHTML = html;
    }
    const navRow = (p) => `<button class="ro-cc-item${S.page === p.id ? ' ro-s' : ''}" data-page="${p.id}">${ic(p.li, 16)}<span>${esc(p.t)}</span></button>`;
    function show(id) {
      if (!P[id]) id = 'system';
      if (dispose) { try { dispose(); } catch (e) { /* page gone */ } dispose = null; }
      clearInterval(keepTimer);
      const scroll = S.page === id ? content.scrollTop : 0;
      S.page = id;
      content.innerHTML = P[id]();
      content.classList.toggle('ro-cc-full', id === 'processes');
      content.scrollTop = scroll;
      if (MOUNT[id]) dispose = MOUNT[id](content);
      if (id === 'processes') drawProcs(content);
      const af = content.querySelector('[data-autofocus] input, input[data-autofocus]'); if (af) af.focus();
      drawNav();
    }
    function goTo(id) {
      if (/^store([:.]|$)/.test(id)) { openStore(id.slice(6)); return; }
      if (!P[id]) return;
      S.page = null; show(id);
      content.classList.remove('ro-cc-in'); void content.offsetWidth; content.classList.add('ro-cc-in');
    }
    current = { win, content, go: goTo, rerender: () => show(S.page) };
    win.onArgs = (a) => { if (a && a.page) goTo(a.page); };
    win.onClose(() => { if (dispose) dispose(); clearInterval(keepTimer); if (current && current.win === win) current = null; });

    // sidebar: click, search, arrows (Main.qml)
    nav.addEventListener('click', (e) => { const it = e.target.closest('[data-page]'); if (it) goTo(it.dataset.page); });
    input.addEventListener('input', () => { q = input.value; clear.hidden = !q; drawNav(); });
    input.addEventListener('keydown', (e) => {
      const list = filtered();
      if (e.key === 'Enter' && list.length) goTo(list[0].id);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); let i = list.findIndex((p) => p.id === S.page); i = i < 0 ? 0 : Math.max(0, Math.min(list.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1))); goTo(list[i].id); }
      else if (e.key === 'Escape') { e.stopPropagation(); input.value = q = ''; clear.hidden = true; drawNav(); }
    });
    clear.addEventListener('click', () => { input.value = q = ''; clear.hidden = true; drawNav(); input.focus(); });
    win.el.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); input.focus(); } });

    // page content: switches, pick-one groups, buttons (delegated)
    content.addEventListener('click', (e) => {
      const t = e.target;
      const s = t.closest('[data-sw]'); if (s) return flipSwitch(s);
      const ad = t.closest('[data-addon-use]'); if (ad && !ad.classList.contains('ro-s')) { setAddon(ad.dataset.addonUse, true); return refreshAddons(); }
      const adr = t.closest('[data-addon]'); if (adr) { const sb = adr.querySelector('[data-sw]'); if (sb) return flipSwitch(sb); }
      const pb = t.closest('[data-pick]'); if (pb) { const g = pb.parentElement.dataset.group, v = pb.dataset.pick; const before = S.pick[g]; S.pick[g] = isNaN(+v) || v === '' ? v : +v;
        pb.parentElement.querySelectorAll('[data-pick]').forEach((x) => x.classList.toggle('ro-s', x === pb));
        if (g === 'dispScale') { content.querySelector('[data-val="scale"]').textContent = Math.round(+v * 100) + '%'; if (before !== S.pick[g]) guard(content, g, before); }
        if (g === 'dispRot' && before !== S.pick[g]) guard(content, g, before);
        if (PICKHOOK[g]) PICKHOOK[g](S.pick[g]); return; }
      const pv2 = t.closest('[data-pickv]'); if (pv2) { const [g, v] = pv2.dataset.pickv.split(':'); S.pick[g] = v; if (g === 'dns' || g === 'storeTab' || g === 'wpriv' || g === 'profile' || g === 'lockClock') rerender(); return; }
      const ac = t.closest('[data-accent]'); if (ac) { R.setAccent(ac.dataset.accent); return rerender(); }
      const wl = t.closest('[data-wall]'); if (wl) { const id = wl.dataset.wall; S.pick.wall = id; if (!id.includes(':')) R.setWallpaper(id); else if (id === 'living:riven' && R.wallpaperList().some((w) => w.id === 'live')) R.setWallpaper('live'); else sim('The living scene “' + wl.textContent.trim() + '” would play on the desktop.'); return rerender(); }
      const en = t.closest('[data-env]'); if (en) { RO.setEnv(en.dataset.env); return rerender(); }
      const cat = t.closest('[data-addoncat]'); if (cat) { S.pick.addonCat = cat.dataset.addoncat; return rerender(); }
      const gt = t.closest('[data-store-get]'); if (gt) { const id = gt.dataset.storeGet; if (ST.installed[id]) launchApp(id); else { getApp(id); openStore(''); } return; }
      const sa = t.closest('[data-store-app]'); if (sa) { openStore(sa.dataset.storeApp); return; }
      const so = t.closest('[data-sort]'); if (so) { S.pick.sort = so.dataset.sort; return rerender(); }
      const pr = t.closest('[data-pid]'); if (pr) { S.pick.sel = +pr.dataset.pid; S.pick.selName = pr.children[0].textContent; S.pick.forceAsk = 0; const keep = content.querySelector('[data-plist]').scrollTop; rerender(); content.querySelector('[data-plist]').scrollTop = keep; return; }
      const g = t.closest('[data-go]'); if (g) return goTo(g.dataset.go);
      const a = t.closest('[data-act]'); if (a && !a.disabled && ACT[a.dataset.act]) return ACT[a.dataset.act](a, content);
    });
    content.addEventListener('dblclick', (e) => { const m = e.target.closest('[data-dbl]'); if (m) sim('Files would open ' + m.dataset.dbl + '.'); });
    content.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.slide != null) { const k = t.dataset.slide; S.pick[k] = +t.value; t.style.setProperty('--p', (t.value - t.min) / (t.max - t.min) * 100 + '%');
        const lab = content.querySelector(`[data-val="${k}"]`); const fmt = { vol: (v) => v + '%', mic: (v) => v + '%', transp: (v) => v + '% opaque', animSpeed: (v) => (v / 100).toFixed(2) + '×', dockSize: (v) => v + ' px' }[k];
        if (lab && fmt) lab.textContent = fmt(+t.value);
        if (k === 'vol' && R.setLevel) R.setLevel('volume', +t.value);
        if (k === 'transp') document.documentElement.style.setProperty('--ro-glass-alpha', (+t.value / 100).toFixed(2));
        return; }
      if (t.matches('[data-addonq]')) { S.pick.addonQ = t.value; const l = content.querySelector('[data-addonlist]'); if (l) l.innerHTML = drawAddonList(); return; }
      if (t.matches('[data-procq]')) { S.pick.procQ = t.value; drawProcs(content); return; }
      if (t.matches('[data-svcq]')) { S.pick.svcQ = t.value; const pos = t.selectionStart; rerender(); const n = content.querySelector('[data-svcq]'); n.focus(); n.setSelectionRange(pos, pos); return; }
      if (t.matches('[data-hex]')) { t.parentElement.classList.toggle('ro-bad', !/^#[0-9A-Fa-f]{6}$/.test(t.value)); }
    });
    content.addEventListener('change', (e) => { const t = e.target; if (t.dataset.select === 'dispMode') { const before = S.pick.dispMode; S.pick.dispMode = +t.value; content.querySelector('[data-val="mode"]').textContent = MODEDESC[+t.value]; guard(content, 'dispMode', before); } });
    content.addEventListener('keydown', (e) => {
      const t = e.target;
      if (e.key === 'Enter' && t.matches('[data-hex]')) ACT.accentApply(null, content);
      if (e.key === 'Enter' && t.matches('[data-ccstoreq]') && t.value.trim()) openStore('search:' + t.value.trim());
      if (e.key === 'Enter' && t.closest('.ro-cc-pw')) { const j = t.closest('.ro-cc-pw').querySelector('[data-act="wifiJoined"]'); ACT.wifiJoined(j); }
      if (e.key === 'Enter' && t.matches('[data-vaultpw]')) ACT.vaultOpen(null, content);
    });
    content.addEventListener('pointerenter', (e) => { if (e.target.matches && e.target.matches('[data-plist]')) S.hoverList = 1; }, true);
    content.addEventListener('pointerleave', (e) => { if (e.target.matches && e.target.matches('[data-plist]')) S.hoverList = 0; }, true);

    function flipSwitch(s) {
      const k = s.dataset.sw, on = s.getAttribute('aria-checked') !== 'true';
      S.sw[k] = on; s.setAttribute('aria-checked', on);
      if (k.startsWith('ad:')) { setAddon(k.slice(3), on); const c = s.closest('.ro-cc-adc'); if (c) c.classList.toggle('ro-on', on); updateAddonCount(); }
      if (SWHOOK[k]) SWHOOK[k](on);
    }
    function refreshAddons() { const l = content.querySelector('[data-addonlist]'); if (l) { const top = l.scrollTop; l.innerHTML = drawAddonList(); l.scrollTop = top; } updateAddonCount(); }
    function updateAddonCount() { if (S.page !== 'addons') return; const p = content.querySelector('.ro-cc-head p'); if (p && !(S.pick.addonCat || '').startsWith('Browser')) p.textContent = `${ADDON_TOTAL} extras, ${ADDON_ON + onDelta()} on. Changes apply right away.`; }

    const a = win.args || {};
    // the Store is its own window (Main.qml keeps the Control Center hidden when it is opened for the Store)
    if (a.page && /^store([:.]|$)/.test(a.page)) { show('store'); setTimeout(() => { R.wm.close(win); openStore(a.page.slice(6)); }, 0); }
    else show(a.page && P[a.page] ? a.page : (S.page || 'system'));
    const offAcc = R.on('accent', () => { if (['appearance', 'welcome'].includes(S.page)) show(S.page); });
    return () => offAcc();
  }

  // ================================================================== Store window (StoreWindow.qml)
  // Sample catalogue in the shape of Flathub's API (app_id, name, summary, installs_last_month, verified).
  // [app_id, name, summary, installs last month, verified, colour, developer, licence, version, category]
  const CAT = [
    ['org.mozilla.firefox', 'Firefox', 'Fast, Private & Safe Web Browser', 210e3, 1, '#E66000', 'Mozilla', 'MPL-2.0', '146.0', 'Network'],
    ['org.vinegarhq.Sober', 'Sober', 'Play, chat & explore on Roblox', 200e3, 0, '#3FB950', 'VinegarHQ', 'LicenseRef-proprietary', '1.4.3', 'Game'],
    ['com.google.Chrome', 'Google Chrome', 'The browser built to be yours', 172e3, 0, '#1A73E8', 'Google LLC', 'LicenseRef-proprietary', '143.0.7499.40', 'Network'],
    ['com.brave.Browser', 'Brave', 'Fast Internet, AI, Adblock', 155e3, 1, '#FB542B', 'Brave Software', 'MPL-2.0', '1.85.111', 'Network'],
    ['com.discordapp.Discord', 'Discord', 'Talk, play, hang out', 155e3, 1, '#5865F2', 'Discord Inc.', 'LicenseRef-proprietary', '0.0.112', 'Network'],
    ['com.usebottles.bottles', 'Bottles', 'Run Windows Software', 127e3, 1, '#C05A2B', 'Bottles Developers', 'GPL-3.0-only', '51.24', 'Utility'],
    ['com.spotify.Client', 'Spotify', 'Online music streaming service', 118e3, 0, '#1DB954', 'Spotify', 'LicenseRef-proprietary', '1.2.76.298', 'AudioVideo'],
    ['org.videolan.VLC', 'VLC', 'VLC media player, the open-source multimedia player', 104e3, 1, '#FF8800', 'VideoLAN', 'GPL-2.0+', '3.0.21', 'AudioVideo'],
    ['com.obsproject.Studio', 'OBS Studio', 'Live stream and record videos', 96e3, 1, '#302E31', 'OBS Project', 'GPL-2.0-or-later', '32.0.2', 'AudioVideo'],
    ['com.github.tchx84.Flatseal', 'Flatseal', 'Manage Flatpak permissions', 91e3, 1, '#4A86CF', 'Martin Abente Lahaye', 'GPL-3.0+', '2.3.1', 'System'],
    ['com.valvesoftware.Steam', 'Steam', 'Launcher for the Steam software distribution service', 89e3, 0, '#1B2838', 'Valve Corporation', 'LicenseRef-proprietary', '1.0.0.84', 'Game'],
    ['com.heroicgameslauncher.hgl', 'Heroic Games Launcher', 'An Open Source Epic, GOG and Amazon Prime Games Launcher', 71e3, 1, '#0B1D33', 'Heroic Games Launcher', 'GPL-3.0-only', '2.18.1', 'Game'],
    ['org.telegram.desktop', 'Telegram Desktop', 'New era of messaging', 66e3, 1, '#229ED9', 'Telegram FZ-LLC', 'GPL-3.0-only', '6.2.4', 'Network'],
    ['net.davidotek.pupgui2', 'ProtonUp-Qt', 'Install Wine- and Proton-based compatibility tools', 62e3, 1, '#7E3FBF', 'DavidoTek', 'GPL-3.0-only', '2.12.0', 'Utility'],
    ['org.gimp.GIMP', 'GNU Image Manipulation Program', 'High-end image creation and manipulation', 61e3, 1, '#7C6F5A', 'The GIMP team', 'GPL-3.0+ AND LGPL-3.0+', '3.0.6', 'Graphics'],
    ['org.prismlauncher.PrismLauncher', 'Prism Launcher', 'Custom Minecraft Launcher to easily manage multiple Minecraft installations at once', 58e3, 1, '#6B4FBB', 'Prism Launcher Contributors', 'GPL-3.0-only', '9.4', 'Game'],
    ['app.zen_browser.zen', 'Zen Browser', 'Experience tranquillity while browsing the web without people tracking you!', 57e3, 1, '#F76F53', 'Zen Team', 'MPL-2.0', '1.17.12b', 'Network'],
    ['dev.vencord.Vesktop', 'Vesktop', 'Snappier Discord app with Vencord', 44e3, 1, '#7289DA', 'Vencord Contributors', 'GPL-3.0-only', '1.6.1', 'Network'],
    ['io.missioncenter.MissionCenter', 'Mission Center', 'Monitor system resource usage', 41e3, 1, '#2F6FDB', 'Mission Center Developers', 'GPL-3.0-or-later', '1.1.0', 'System'],
    ['it.mijorus.gearlever', 'Gear Lever', 'Manage AppImages with ease', 33e3, 1, '#E0A33A', 'Lorenzo Paderi', 'GPL-3.0-or-later', '3.4.2', 'Utility'],
    ['io.github.flattool.Warehouse', 'Warehouse', 'Manage all things Flatpak', 29e3, 1, '#9A6B3C', 'Heliguy', 'GPL-3.0-only', '2.0.2', 'System'],
    ['net.nokyan.Resources', 'Resources', 'Keep an eye on system resources', 27e3, 1, '#3CA370', 'nokyan', 'GPL-3.0-or-later', '1.9.1', 'System'],
    ['com.vysp3r.ProtonPlus', 'ProtonPlus', 'Manage compatibility tools', 24e3, 1, '#E04F5F', 'Vysp3r', 'GPL-3.0-only', '0.5.13', 'Utility'],
    ['io.github.kolunmi.Bazaar', 'Bazaar', 'Discover and install applications', 22e3, 1, '#6D5BD0', 'Adam Masciola', 'GPL-3.0-only', '0.6.1', 'System'],
    ['org.onlyoffice.desktopeditors', 'ONLYOFFICE Desktop Editors', 'Office productivity suite', 75e3, 1, '#FF6F3D', 'Ascensio System SIA', 'AGPL-3.0-only', '9.1.0', 'Office'],
    ['org.libreoffice.LibreOffice', 'LibreOffice', 'The LibreOffice productivity suite', 59e3, 1, '#18A303', 'The Document Foundation', 'MPL-2.0', '25.8.3.2', 'Office'],
    ['md.obsidian.Obsidian', 'Obsidian', 'Markdown-based knowledge base', 58e3, 1, '#7C3AED', 'Obsidian', 'LicenseRef-proprietary', '1.10.3', 'Office'],
    ['org.gnome.Papers', 'Document Viewer', 'Read documents', 18e3, 1, '#E64A3B', 'The GNOME Project', 'GPL-2.0-or-later', '49.1', 'Office'],
    ['com.github.jeromerobert.pdfarranger', 'PDF Arranger', 'Merge, shuffle, and crop PDFs', 18e3, 1, '#2FAA5C', 'pdfarranger team', 'GPL-3.0-or-later', '1.12.1', 'Office'],
    ['com.wps.Office', 'WPS Office', 'WPS Office Suite', 17e3, 0, '#D9252A', 'Kingsoft Office Software', 'LicenseRef-proprietary', '11.1.0.11723', 'Office'],
    ['com.github.johnfactotum.Foliate', 'Foliate', 'Read e-books in style', 12e3, 1, '#2E9E8C', 'John Factotum', 'GPL-3.0-or-later', '3.3.0', 'Office'],
    ['org.gnome.Calendar', 'Calendar', 'Manage your schedule', 11e3, 1, '#8E5BD6', 'The GNOME Project', 'GPL-3.0-or-later', '49.0', 'Office'],
    ['com.calibre_ebook.calibre', 'calibre', 'The one stop solution to all your e-book needs', 11e3, 0, '#8A5A2B', 'Kovid Goyal', 'GPL-3.0-only', '8.14.0', 'Office'],
    ['com.logseq.Logseq', 'Logseq', 'Connect your notes and knowledge', 9e3, 1, '#0E4A4A', 'Logseq', 'AGPL-3.0-only', '0.10.14', 'Office'],
    ['org.kde.krita', 'Krita', 'Digital Painting, Creative Freedom', 38e3, 1, '#3A6EA5', 'KDE', 'GPL-3.0-only', '5.2.13', 'Graphics'],
    ['org.inkscape.Inkscape', 'Inkscape', 'Vector Graphics Editor', 36e3, 1, '#1E1E1E', 'Inkscape Developers', 'GPL-3.0+', '1.4.2', 'Graphics'],
    ['org.blender.Blender', 'Blender', 'Free and open source 3D creation suite', 34e3, 1, '#E87D0D', 'Blender Foundation', 'GPL-3.0+', '4.5.4', 'Graphics'],
    ['org.darktable.Darktable', 'darktable', 'Organize and develop images from digital cameras', 14e3, 1, '#4D4D4D', 'darktable developers', 'GPL-3.0+', '5.2.1', 'Graphics'],
    ['com.github.PintaProject.Pinta', 'Pinta', 'Edit images and paint digitally', 13e3, 1, '#E3A21A', 'Pinta Contributors', 'MIT', '3.0.4', 'Graphics'],
    ['org.upscayl.Upscayl', 'Upscayl', 'Upscale images with AI', 12e3, 1, '#5A3FD8', 'Upscayl Team', 'AGPL-3.0-only', '2.15.0', 'Graphics'],
    ['org.kde.kdenlive', 'Kdenlive', 'Video Editor', 31e3, 1, '#3B6FB6', 'KDE', 'GPL-3.0-only', '25.08.3', 'AudioVideo'],
    ['org.audacityteam.Audacity', 'Audacity', 'Record and edit audio files', 28e3, 1, '#0050C8', 'Audacity Team', 'GPL-3.0-only', '3.7.5', 'AudioVideo'],
    ['fr.handbrake.ghb', 'HandBrake', 'Video Transcoder', 15e3, 1, '#D4592A', 'HandBrake Team', 'GPL-2.0-only', '1.10.2', 'AudioVideo'],
    ['de.haeckerfelix.Shortwave', 'Shortwave', 'Listen to internet radio', 8e3, 1, '#3F6FD8', 'Felix Häcker', 'GPL-3.0-or-later', '5.0.0', 'AudioVideo'],
    ['com.visualstudio.code', 'Visual Studio Code', 'Code editing. Redefined.', 64e3, 0, '#0078D4', 'Microsoft', 'LicenseRef-proprietary', '1.106.3', 'Development'],
    ['com.vscodium.codium', 'VSCodium', 'Free/Libre Open Source Software Binaries of VS Code', 23e3, 1, '#2F80ED', 'VSCodium', 'MIT', '1.106.37943', 'Development'],
    ['org.godotengine.Godot', 'Godot', 'Multi-platform 2D and 3D game engine', 16e3, 1, '#478CBF', 'Godot Engine', 'MIT', '4.5.1', 'Development'],
    ['io.github.shiftey.Desktop', 'GitHub Desktop', 'Simple collaboration from your desktop', 12e3, 0, '#6E40C9', 'Shift Key', 'MIT', '3.5.4', 'Development'],
    ['io.dbeaver.DBeaverCommunity', 'DBeaver Community', 'Universal Database Manager', 10e3, 1, '#7C5A3A', 'DBeaver Corp', 'Apache-2.0', '25.2.5', 'Development'],
    ['com.getpostman.Postman', 'Postman', 'API platform for building and using APIs', 9e3, 0, '#FF6C37', 'Postman, Inc.', 'LicenseRef-proprietary', '11.71.2', 'Development'],
    ['org.signal.Signal', 'Signal Desktop', 'Private messenger', 47e3, 0, '#3A76F0', 'Signal Foundation', 'AGPL-3.0-only', '7.80.0', 'Network'],
    ['org.mozilla.Thunderbird', 'Thunderbird', 'Thunderbird is a free and open source email client', 39e3, 1, '#0A84FF', 'MZLA Technologies', 'MPL-2.0', '145.0', 'Network'],
    ['org.qbittorrent.qBittorrent', 'qBittorrent', 'An open-source Bittorrent client', 35e3, 1, '#2F67BA', 'The qBittorrent Project', 'GPL-2.0-or-later', '5.1.3', 'Network'],
    ['us.zoom.Zoom', 'Zoom', 'Video Conferencing, Web Conferencing, Webinars', 26e3, 0, '#0B5CFF', 'Zoom Video Communications', 'LicenseRef-proprietary', '6.6.6', 'Network'],
    ['com.slack.Slack', 'Slack', 'Team communication and collaboration', 21e3, 0, '#4A154B', 'Slack Technologies', 'LicenseRef-proprietary', '4.47.59', 'Network'],
    ['org.chromium.Chromium', 'Chromium Web Browser', 'The web browser from Chromium project', 30e3, 1, '#4285F4', 'The Chromium Authors', 'BSD-3-Clause', '143.0.7499.40', 'Network'],
    ['com.bitwarden.desktop', 'Bitwarden', 'A secure and free password manager for all of your devices', 25e3, 1, '#175DDC', 'Bitwarden Inc.', 'GPL-3.0-only', '2025.11.2', 'Utility'],
    ['net.ankiweb.Anki', 'Anki', 'Powerful, intelligent flash cards', 14e3, 1, '#4E90D0', 'Ankitects', 'AGPL-3.0-or-later', '25.09.2', 'Education'],
    ['org.kde.gcompris', 'GCompris', 'Educational game for children', 6e3, 1, '#F2A623', 'KDE', 'AGPL-3.0-only', '25.1', 'Education'],
    ['org.geogebra.GeoGebra', 'GeoGebra', 'Graphing calculator and geometry', 5e3, 0, '#666699', 'GeoGebra', 'LicenseRef-proprietary', '6.0.900', 'Education'],
    ['org.kde.kalzium', 'Kalzium', 'Periodic Table of Elements', 2e3, 1, '#3B8C5A', 'KDE', 'GPL-2.0+', '25.08.3', 'Education'],
    ['org.stellarium.Stellarium', 'Stellarium', 'Planetarium', 11e3, 1, '#16234F', 'Stellarium team', 'GPL-2.0-or-later', '25.3', 'Science'],
    ['org.qgis.qgis', 'QGIS', 'A Free and Open Source Geographic Information System', 6e3, 1, '#589632', 'QGIS', 'GPL-2.0+', '3.44.4', 'Science'],
    ['org.octave.Octave', 'GNU Octave', 'Interactive programming environment for numerical computations', 4e3, 1, '#0790C0', 'GNU Octave', 'GPL-3.0+', '10.3.0', 'Science'],
    ['org.kde.labplot', 'LabPlot', 'Data visualization and analysis', 3e3, 1, '#2E5A8F', 'KDE', 'GPL-2.0+', '2.12.1', 'Science'],
    ['org.libretro.RetroArch', 'RetroArch', 'Frontend for emulators, game engines and media players', 31e3, 1, '#2C2C3A', 'Libretro', 'GPL-3.0+', '1.21.0', 'Game'],
    ['net.lutris.Lutris', 'Lutris', 'Video game preservation platform', 28e3, 1, '#E8A03A', 'Lutris Team', 'GPL-3.0+', '0.5.19', 'Game'],
    ['org.luanti.luanti', 'Luanti', 'Block-based multiplayer game platform', 15e3, 1, '#5B8A3C', 'Luanti Developers', 'LGPL-2.1+', '5.14.0', 'Game'],
    ['net.supertuxkart.SuperTuxKart', 'SuperTuxKart', 'A 3D open-source arcade racer with a variety characters, tracks, and modes to play', 12e3, 1, '#2D6BD8', 'SuperTuxKart Team', 'GPL-3.0+', '1.5', 'Game'],
    ['com.play0ad.zeroad', '0 A.D.', 'Real-Time Strategy Game of Ancient Warfare', 9e3, 1, '#9C6B2E', 'Wildfire Games', 'GPL-2.0+', '0.27.1', 'Game'],
    ['org.openttd.OpenTTD', 'OpenTTD', 'Transport simulation game', 8e3, 1, '#4C7A3E', 'OpenTTD Team', 'GPL-2.0-only', '14.1', 'Game'],
    ['org.DolphinEmu.dolphin-emu', 'Dolphin Emulator', 'GameCube / Wii / Triforce Emulator', 17e3, 1, '#2DA3E0', 'Dolphin Emulator Project', 'GPL-2.0+', '2509', 'Game'],
    ['net.pcsx2.PCSX2', 'PCSX2', 'PlayStation 2 Emulator', 16e3, 1, '#2F4F9F', 'PCSX2 Team', 'GPL-3.0+', '2.4.0', 'Game'],
    ['org.ppsspp.PPSSPP', 'PPSSPP', 'PSP emulator', 13e3, 1, '#1E73BE', 'Henrik Rydgård', 'GPL-2.0+', '1.19.3', 'Game'],
    ['com.github.Anuken.Mindustry', 'Mindustry', 'A sandbox tower defense game', 7e3, 1, '#D4882B', 'Anuken', 'GPL-3.0-only', '146', 'Game'],
    ['net.veloren.airshipper', 'Airshipper', 'Veloren launcher: multiplayer voxel RPG', 4e3, 1, '#2F8F6F', 'Veloren Team', 'GPL-3.0-only', '0.16.0', 'Game'],
  ].map((a) => ({ id: a[0], n: a[1], s: a[2], m: a[3], v: !!a[4], c: a[5], dev: a[6], lic: a[7], ver: a[8], cat: a[9] }));
  const APPS = {}; CAT.forEach((a) => { APPS[a.id] = a; });
  const APP = (id) => APPS[id] || { id, n: id.split('.').pop(), s: '', m: 0, v: false, c: '#5B6CFF', dev: '', lic: '', ver: '', cat: '' };
  const LISTS = {
    popular: ['org.mozilla.firefox', 'org.vinegarhq.Sober', 'com.google.Chrome', 'com.brave.Browser', 'com.discordapp.Discord', 'com.usebottles.bottles', 'com.spotify.Client', 'org.videolan.VLC', 'com.obsproject.Studio', 'com.github.tchx84.Flatseal', 'com.valvesoftware.Steam', 'com.heroicgameslauncher.hgl', 'org.telegram.desktop', 'net.davidotek.pupgui2', 'org.gimp.GIMP', 'org.prismlauncher.PrismLauncher'],
    trending: ['app.zen_browser.zen', 'dev.vencord.Vesktop', 'io.github.kolunmi.Bazaar', 'io.missioncenter.MissionCenter', 'it.mijorus.gearlever', 'com.vysp3r.ProtonPlus', 'net.nokyan.Resources', 'io.github.flattool.Warehouse', 'org.upscayl.Upscayl', 'com.github.PintaProject.Pinta', 'de.haeckerfelix.Shortwave', 'com.logseq.Logseq'],
    games: CAT.filter((a) => a.cat === 'Game').sort((a, b) => b.m - a.m).map((a) => a.id),
  };
  const STORE_CATS = [['Office', 'Productivity'], ['Graphics', 'Creativity'], ['AudioVideo', 'Music & video'], ['Development', 'Developer tools'], ['Network', 'Internet & social'], ['Education', 'Education'], ['Science', 'Science'], ['Utility', 'Utilities'], ['System', 'System']];
  const FEATURED = [['com.valvesoftware.Steam', 'Thousands of PC games, Windows ones included through Proton.', '#1b2838'], ['com.discordapp.Discord', 'Voice, video and text with your friends and communities.', '#3c45a5'],
    ['com.obsproject.Studio', 'Record and stream your screen like the pros.', '#2a2a35'], ['com.spotify.Client', 'Millions of songs and podcasts.', '#0f5132'], ['org.blender.Blender', 'Model, animate and render in 3D. Free, forever.', '#7a3c0a']];
  const DEBIAN = [['vlc', 'VLC', 'multimedia player and streamer'], ['gimp', 'GIMP', 'GNU Image Manipulation Program'], ['krita', 'Krita', 'pixel-based image manipulation program'], ['blender', 'Blender', 'very fast and versatile 3D modeller/renderer'],
    ['obs-studio', 'OBS Studio', 'recorder and streamer for live video content'], ['audacity', 'Audacity', 'fast, cross-platform audio editor'], ['inkscape', 'Inkscape', 'vector-based drawing program'], ['kdenlive', 'Kdenlive', 'non-linear video editor'],
    ['thunderbird', 'Thunderbird', 'mail/news client with RSS, chat and integrated spam filter support'], ['libreoffice', 'LibreOffice', 'office productivity suite'], ['chromium', 'Chromium', 'web browser'], ['steam-installer', 'Steam', 'Valve\'s Steam digital software delivery system'],
    ['lutris', 'Lutris', 'video game preservation platform'], ['qbittorrent', 'qBittorrent', 'bittorrent client based on libtorrent-rasterbar with a Qt GUI'], ['telegram-desktop', 'Telegram Desktop', 'fast and secure messaging application'], ['firefox-esr', 'Firefox ESR', 'Mozilla Firefox web browser - Extended Support Release']];

  // Store state lives with the module (the real window keeps its queue alive while hidden)
  const ST = { section: 'home', backTo: 'home', appId: '', category: 'Office', query: '', pending: '', progress: 0, queue: [], lastResult: '', lastError: false, hero: 0, debianInstalled: {},
    installed: { 'com.discordapp.Discord': '0.0.112', 'com.spotify.Client': '1.2.76.298', 'com.valvesoftware.Steam': '1.0.0.84', 'com.obsproject.Studio': '32.0.2', 'org.prismlauncher.PrismLauncher': '9.4', 'com.heroicgameslauncher.hgl': '2.18.1' } };
  let storeWin = null;
  const installs = (n) => !n ? '' : n >= 1e6 ? (n / 1e6).toFixed(1) + 'M installs' : n >= 1e3 ? Math.round(n / 1e3) + 'K installs' : n + ' installs';
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

  // App icon: a simple coloured SVG tile (no external images). Shape and mark vary per app id.
  function appIcon(a, size) {
    const h = hash(a.id), c = a.c, kind = h % 4, letter = (a.n.replace(/^(GNU |The )/, '')[0] || '?').toUpperCase(), uid = 'g' + (h % 100000);
    const shape = kind === 0 ? '<rect x="4" y="4" width="56" height="56" rx="14"/>' : kind === 1 ? '<circle cx="32" cy="32" r="28"/>' : kind === 2 ? '<path d="M32 3 57 17.5v29L32 61 7 46.5v-29z"/>' : '<rect x="6" y="6" width="52" height="52" rx="6" transform="rotate(8 32 32)"/>';
    const mark = h % 3 === 0 ? `<circle cx="44" cy="20" r="6" fill="rgba(255,255,255,.35)"/>` : h % 3 === 1 ? `<path d="M10 46 54 22" stroke="rgba(255,255,255,.18)" stroke-width="6"/>` : '';
    return `<svg class="ro-st-icon" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".78"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
      <g fill="url(#${uid})">${shape}</g>${mark}<text x="32" y="42" text-anchor="middle" font-family="Space Grotesk, Inter, sans-serif" font-weight="600" font-size="26" fill="#fff">${esc(letter)}</text></svg>`;
  }
  // Screenshot placeholder: an app window drawn in the app's colour
  function shotArt(a, i) {
    const h = hash(a.id + i), c = a.c, side = 40 + (h % 3) * 12, lay = (h >> 3) % 3;
    const blocks = lay === 0 ? `<rect x="${side + 18}" y="50" width="${370 - side}" height="150" fill="${c}" opacity=".55"/><rect x="${side + 18}" y="212" width="160" height="12" fill="#fff" opacity=".18"/><rect x="${side + 18}" y="232" width="${300 - side}" height="8" fill="#fff" opacity=".1"/>`
      : lay === 1 ? [0, 1, 2, 3, 4, 5].map((k) => `<rect x="${side + 18 + (k % 3) * 118}" y="${50 + Math.floor(k / 3) * 104}" width="106" height="92" fill="${c}" opacity="${0.25 + (k % 3) * 0.15}"/>`).join('')
      : [0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${side + 18}" y="${50 + k * 26}" width="${(h >> k) % 2 ? 330 - side : 240 - side}" height="14" fill="#fff" opacity="${k ? 0.1 : 0.2}"/>`).join('') + `<rect x="${side + 18}" y="50" width="4" height="14" fill="${c}"/>`;
    return `<svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice"><rect width="480" height="300" fill="#15151e"/><rect width="480" height="28" fill="#202030"/><circle cx="458" cy="14" r="5" fill="#fff" opacity=".25"/><circle cx="440" cy="14" r="5" fill="#fff" opacity=".18"/>
      <rect x="0" y="28" width="${side}" height="272" fill="#1b1b28"/>${[0, 1, 2, 3, 4].map((k) => `<rect x="10" y="${46 + k * 26}" width="${side - 20}" height="10" fill="${k === 0 ? c : '#fff'}" opacity="${k === 0 ? 0.8 : 0.12}"/>`).join('')}${blocks}
      <text x="14" y="19" font-family="Inter, sans-serif" font-size="11" fill="#fff" opacity=".6">${esc(a.n)}</text></svg>`;
  }
  const DESC = {
    'org.gimp.GIMP': 'GIMP is an acronym for GNU Image Manipulation Program. It is Community-driven Free Software suitable for such tasks as photo retouching, image composition and image authoring.\n\nIt has many capabilities. It can be used as a simple paint program, an expert quality photo retouching program, an online batch processing system, a mass production image renderer, an image format converter, etc.\n\nGIMP is expandable and extensible. It is designed to be augmented with plug-ins and extensions to do just about anything.',
    'com.valvesoftware.Steam': 'Steam is a video game digital distribution service by Valve. Play the games you own on Linux, including many Windows games through Proton.\n\n• Your whole library, friends and chat\n• Steam Play (Proton) for Windows games\n• Remote Play and Big Picture mode\n\nThis Flatpak is maintained by the Flathub community, not by Valve.',
    'com.discordapp.Discord': 'Discord is the easiest way to communicate over voice, video, and text with friends and communities.\n\nTalk, chat, hang out, and stay close with your friends and communities. Share your screen while you play.\n\nThis package is not verified by, affiliated with, or supported by Discord Inc.',
  };
  const descOf = (a) => DESC[a.id] || `${a.n}: ${a.s}.\n\n${a.n} is free to install from Flathub and runs in a sandbox, so it only sees the files and devices you allow. Updates arrive through the Store and the Update Center.\n\n• Made by ${a.dev}\n• Licence ${a.lic}`;

  function runStore(action, source, id) {
    if (ST.pending) { ST.queue.push({ action, source, id }); drawStore(); return; }
    ST.pending = id; ST.progress = 0; ST.lastResult = ''; drawStore();
    const name = source === 'debian' ? (DEBIAN.find((d) => d[0] === id) || [, id])[1] : APP(id).n;
    const t = setInterval(() => {
      ST.progress += action === 'remove' ? 25 : 7 + Math.random() * 6;
      if (ST.progress >= 100) {
        clearInterval(t); ST.pending = '';
        if (source === 'debian') ST.debianInstalled[id] = action === 'install';
        else if (action === 'install') ST.installed[id] = APP(id).ver; else delete ST.installed[id];
        ST.lastResult = action === 'install' ? `${name} is installed.` : `${name} was removed.`; ST.lastError = false;
        if (ST.queue.length) { const q = ST.queue.shift(); drawStore(); runStore(q.action, q.source, q.id); return; }
      }
      drawStore(true);
      if (!ST.pending && current && S.page === 'store') current.rerender();
    }, 300);
  }
  function getApp(id) { runStore('install', 'flathub', id); }
  function launchApp(id) { R.sim(APP(id).n + ' would start now.', 'Store'); }
  const queued = (id) => ST.queue.some((q) => q.id === id);

  function openStore(at) {
    at = at || '';
    if (/^search:/.test(at)) { ST.query = at.slice(7); ST.section = 'search'; }
    else if (['home', 'apps', 'games', 'addons', 'library'].includes(at)) { ST.section = at; ST.backTo = at; }
    else if (at) { ST.backTo = ST.section === 'app' ? ST.backTo : ST.section; ST.section = 'app'; ST.appId = at; }
    const w = R.wm.wins.find((x) => x.appId === 'store');
    if (w) { R.wm.open('store'); drawStore(); } else R.wm.open('store');
  }

  const getBtn = (id, big) => { const have = !!ST.installed[id], busy = ST.pending === id, wait = queued(id);
    return `<button class="ro-st-get${have ? ' ro-have' : ''}${big ? ' ro-big' : ''}${busy || wait ? ' ro-busy' : ''}" data-get="${id}" ${busy || wait ? 'disabled' : ''}>${busy ? (have ? 'Removing…' : 'Installing…') : wait ? 'Waiting…' : have ? 'Open' : 'Get'}</button>`; };
  const tile = (a) => `<div class="ro-st-tile" data-app="${a.id}">${appIcon(a, 64)}<b>${esc(a.n)}</b><small>${esc(a.s)}</small>${a.m ? `<code>${installs(a.m).replace('installs', 'this month')}</code>` : '<code></code>'}
      <div class="ro-st-tfoot">${getBtn(a.id)}${a.v ? `<span class="ro-st-ver">${ic('check', 12)}Verified</span>` : ''}</div></div>`;
  const rowOf = (title, ids, more, key) => `<section class="ro-st-row"><header><h2>${esc(title)}</h2><div>${more ? `<a data-go="${more}">See all</a>` : ''}<button class="ro-st-arrow" data-scroll="${key}:-1" disabled>${ic('left', 14)}</button><button class="ro-st-arrow" data-scroll="${key}:1">${ic('right', 14)}</button></div></header>
      <div class="ro-st-strip" data-strip="${key}">${ids.map((id) => tile(APP(id))).join('')}</div></section>`;
  const grid = (list) => list.length ? `<div class="ro-st-grid">${list.map(tile).join('')}</div>` : `<p class="ro-st-notice">${ic('info', 16)}Nothing found.</p>`;
  const head = (t, s, right) => `<div class="ro-st-head"><div><h1>${esc(t)}</h1>${s ? `<p>${esc(s)}</p>` : ''}</div>${right || ''}</div>`;
  const STORE_ADDONS = ['rounded-corners', 'taskbar-liquid', 'taskbar-clear', 'taskbar-radius-27', 'taskbar-autohide', 'ffcss-rounded-tabs', 'ffcss-pill-tabs', 'ffcss-accent-tab', 'ffcss-round-urlbar', 'ffcss-close-on-hover', 'ffcss-compact-tabs', 'kwin-wobblywindows', 'kwin-magiclamp'];
  const addonItem = (id) => id === 'rounded-corners' ? { id, name: 'Rounded corners', desc: 'Round the corners of the dock, menus, cards and widgets (RIVEN is square by default).', local: true } : ADDONS.find((a) => a.id === id);
  const addonCard = (a) => { const on = a.local ? !!R.pref('rounded') : addonOn(a);
    return `<div class="ro-st-adc${on ? ' ro-on' : ''}" data-st-addon="${a.id}"><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div><button class="ro-cs-sw" role="switch" aria-checked="${on}"><i></i></button></div>`; };

  const SECT = {
    home: () => { const f = FEATURED[ST.hero % FEATURED.length], a = APP(f[0]);
      return `<section class="ro-st-hero" style="--hc:${f[2]}"><div class="ro-st-htx"><small>FEATURED</small><h1>${esc(a.n)}</h1><p>${esc(f[1])}</p><div class="ro-st-hbtn">${getBtn(a.id, true)}<button class="ro-cs-pill ro-st-h38" data-app="${a.id}"><span>See details</span></button></div></div>
        <div class="ro-st-hicon">${appIcon(a, 160)}</div><div class="ro-st-dots">${FEATURED.map((_, i) => `<i class="${i === ST.hero % FEATURED.length ? 'ro-s' : ''}" data-hero="${i}"></i>`).join('')}</div></section>`
        + rowOf('Top free apps', LISTS.popular, 'apps', 'pop') + rowOf('Trending', LISTS.trending, '', 'trend') + rowOf('Top free games', LISTS.games, 'games', 'games')
        + `<section class="ro-st-row"><header><h2>Make your desktop yours</h2><div><a data-go="addons">See all</a></div></header><div class="ro-st-adg3">${['taskbar-liquid', 'ffcss-rounded-tabs', 'kwin-wobblywindows'].map(addonItem).filter(Boolean).map(addonCard).join('')}</div></section>`; },
    apps: () => head('Apps', 'Free apps from Flathub. Each one runs in a sandbox.') + `<div class="ro-cs-btns">${STORE_CATS.map(([id, t]) => `<button class="ro-cs-pill${ST.category === id ? ' ro-s' : ''}" data-cat="${id}"><span>${t}</span></button>`).join('')}</div>`
      + grid(CAT.filter((a) => a.cat === ST.category).sort((a, b) => b.m - a.m)),
    games: () => head('Gaming', 'Games and launchers. Windows games run through Proton.', `<button class="ro-cs-pill" data-cc="games"><span>Gaming Center (Steam, Proton, performance)</span></button>`) + grid(LISTS.games.map(APP)),
    addons: () => head('Desktop add-ons', 'Change how RIVEN looks and works. Every switch takes effect right away and can be switched back.') + `<div class="ro-st-adgrid">${STORE_ADDONS.map(addonItem).filter(Boolean).map(addonCard).join('')}</div>`
      + `<button class="ro-cs-pill" data-cc="addons"><span>All ${ADDON_TOTAL} add-ons</span></button>`,
    library: () => { const ids = Object.keys(ST.installed);
      return head('Library', 'Apps you got from the Store. Updates come from the same place.', `<div class="ro-cs-btns">${pill('Check', { a: 'stCheck' })}${pill('Get updates', { p: 1, a: 'stUpdates' })}</div>`)
        + (ids.length ? `<div class="ro-st-list">${ids.map((id) => { const a = APP(id); return `<div class="ro-st-li" data-app="${id}">${appIcon(a, 40)}<div><b>${esc(a.n)}</b><small>Version ${esc(ST.installed[id])} · ${esc(id)}</small></div>
            <div class="ro-cs-btns">${pill(ST.pending === id ? 'Removing…' : 'Remove', { d: 1, attrs: `data-remove="${id}"`, dis: !!ST.pending })}${pill('Open', { p: 1, attrs: `data-open="${id}"` })}</div></div>`; }).join('')}</div>`
          : `<div class="ro-st-empty">${ic('layers', 28)}<p>Apps you get from the Store appear here. The apps that come with RIVEN are updated with the system.</p></div>`); },
    search: () => { const q = ST.query.toLowerCase(), hits = CAT.filter((a) => (a.n + ' ' + a.s + ' ' + a.id + ' ' + a.cat).toLowerCase().includes(q)).sort((a, b) => b.m - a.m);
      const deb = DEBIAN.filter((d) => (d.join(' ')).toLowerCase().includes(q));
      return head(`Results for “${ST.query}”`) + grid(hits) + (deb.length ? `<h2 class="ro-st-h2">More apps</h2><div class="ro-st-list">${deb.map(([id, n, s]) => { const have = !!ST.debianInstalled[id];
        return `<div class="ro-st-li"><span class="ro-st-deb">${ic('archive', 18)}</span><div><b>${esc(n)}</b><small>Debian · ${esc(s)}</small></div>${pill(ST.pending === id ? 'Working…' : queued(id) ? 'Waiting…' : have ? 'Remove' : 'Get', { p: !have, d: have, attrs: `data-deb="${id}" data-have="${have ? 1 : 0}"` })}</div>`; }).join('')}</div>` : ''); },
    app: () => { const a = APP(ST.appId), have = !!ST.installed[a.id];
      return `<section class="ro-st-apphead">${appIcon(a, 112)}<div><h1>${esc(a.n)}</h1><a class="ro-st-dev">${esc(a.dev)}</a><p class="ro-st-facts">${[installs(a.m * 26), a.lic, 'Free', 'Flathub · runs in a sandbox'].filter(Boolean).join('  ·  ')}</p><p class="ro-st-sum">${esc(a.s)}</p>
        <div class="ro-cs-btns">${getBtn(a.id, true)}${have ? pill('Remove', { d: 1, attrs: `data-remove="${a.id}"`, cls: 'ro-st-h38', dis: !!ST.pending }) : ''}</div></div></section>
        <h2 class="ro-st-h2">Screenshots</h2><div class="ro-st-shots">${[0, 1, 2].map((i) => `<div class="ro-st-shot">${shotArt(a, i)}</div>`).join('')}</div>
        <div class="ro-st-detail"><div><h2 class="ro-st-h2">Description</h2><div class="ro-st-desc">${esc(descOf(a)).replace(/\n/g, '<br>')}</div></div>
        <aside class="ro-st-info"><b>Additional information</b>${[['Made by', a.dev || '—'], ['Version', a.ver || '—'], ['Licence', a.lic || '—'], ['Website', a.dev ? 'https://flathub.org/apps/' + a.id : '—'], ['App ID', a.id], ['Comes from', 'Flathub (flathub.org), installed for your account']]
          .map(([k, v]) => `<div><small>${k}</small><span>${esc(v)}</span></div>`).join('')}</aside></div>`; },
  };

  function drawStore(light) {
    const w = storeWin; if (!w) return;
    const b = w.body;
    // rail
    b.querySelectorAll('.ro-st-key').forEach((k) => k.classList.toggle('ro-s', k.dataset.sec === ST.section));
    b.querySelector('.ro-st-key[data-sec="library"] .ro-st-badge').hidden = !(ST.pending || ST.queue.length);
    b.querySelector('.ro-st-back').hidden = !(ST.section === 'app' || ST.section === 'search');
    // banner
    const mode = ST.pending ? 'busy' : ST.queue.length ? 'wait' : ST.lastResult ? (ST.lastError ? 'error' : 'done') : '';
    const bn = b.querySelector('.ro-st-banner'); bn.className = 'ro-st-banner' + (mode ? ' ro-m-' + mode : ''); bn.hidden = !mode;
    if (mode) { const pa = ST.pending ? (APPS[ST.pending] ? APP(ST.pending).n : (DEBIAN.find((d) => d[0] === ST.pending) || [, ST.pending])[1]) : '';
      bn.innerHTML = `${ic(mode === 'busy' ? 'download' : mode === 'wait' ? 'clock' : mode === 'done' ? 'check' : 'warn', 16)}<span>${mode === 'busy' ? `Installing ${esc(pa)}… ${Math.min(99, Math.round(ST.progress))}% · the first app takes longer${ST.queue.length ? ` · ${ST.queue.length} more waiting` : ''}` : mode === 'wait' ? 'Starting soon…' : esc(ST.lastResult)}</span>
        ${mode === 'done' || mode === 'error' ? '<button class="ro-cs-pill" data-ok><span>OK</span></button>' : ''}${mode === 'busy' ? '<i class="ro-st-run"></i>' : ''}`; }
    if (light) { b.querySelectorAll('[data-get]').forEach((g) => { g.outerHTML = getBtn(g.dataset.get, g.classList.contains('ro-big')); }); if (ST.section !== 'library' && ST.section !== 'search') return; }
    const page = b.querySelector('.ro-st-page'), scroller = b.querySelector('.ro-st-scroll');
    const key = ST.section + ST.appId + ST.category + ST.query, same = page.dataset.key === key, top = scroller.scrollTop;
    const strips = {}; page.querySelectorAll('[data-strip]').forEach((s) => { strips[s.dataset.strip] = s.scrollLeft; });
    page.innerHTML = SECT[ST.section]();
    page.dataset.key = key;
    if (same) { scroller.scrollTop = top; page.querySelectorAll('[data-strip]').forEach((s) => { s.scrollLeft = strips[s.dataset.strip] || 0; arrows(s); }); }
    else { scroller.scrollTop = 0; page.classList.remove('ro-st-in'); void page.offsetWidth; page.classList.add('ro-st-in'); }
    page.querySelectorAll('[data-strip]').forEach((s) => { s.onscroll = () => arrows(s); arrows(s); });
  }
  function arrows(strip) {
    const k = strip.dataset.strip, b = storeWin && storeWin.body; if (!b) return;
    const l = b.querySelector(`[data-scroll="${k}:-1"]`), r = b.querySelector(`[data-scroll="${k}:1"]`);
    if (l) l.disabled = strip.scrollLeft <= 2; if (r) r.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }

  function renderStore(win) {
    win.el.classList.add('ro-store');
    storeWin = win;
    win.body.innerHTML = `<div class="ro-st">
      <nav class="ro-st-rail">${[['home', 'home', 'Home'], ['apps', 'grid', 'Apps'], ['games', 'gaming', 'Gaming'], ['addons', 'brush', 'Add-ons']].map(([s, g, t]) => `<button class="ro-st-key" data-sec="${s}">${ic(g, 20)}<span>${t}</span></button>`).join('')}
        <button class="ro-st-key ro-st-lib" data-sec="library">${ic('layers', 20)}<span>Library</span><i class="ro-st-badge" hidden></i></button></nav>
      <header class="ro-st-top"><div class="ro-st-id"><button class="ro-st-back" hidden>${ic('left', 16)}</button>${ic('apphub', 18)}<b>Store</b></div>
        <label class="ro-st-search">${ic('search', 16)}<input placeholder="Search apps, games and add-ons" spellcheck="false"></label></header>
      <div class="ro-st-banner" hidden></div>
      <main class="ro-st-scroll"><div class="ro-st-page"></div></main></div>`;
    const b = win.body, input = b.querySelector('.ro-st-search input');
    const goSec = (s) => { if (s !== 'app') ST.backTo = s; ST.section = s; drawStore(); };
    const openApp = (id) => { ST.backTo = ST.section === 'app' ? ST.backTo : ST.section; ST.section = 'app'; ST.appId = id; drawStore(); };
    b.addEventListener('click', (e) => {
      const t = e.target;
      const k = t.closest('.ro-st-key'); if (k) { goSec(k.dataset.sec); return; }
      if (t.closest('.ro-st-back')) { goSec(ST.backTo); return; }
      if (t.closest('[data-ok]')) { ST.lastResult = ''; drawStore(true); return; }
      const g = t.closest('[data-get]'); if (g) { e.stopPropagation(); if (!g.disabled) { const id = g.dataset.get; if (ST.installed[id]) launchApp(id); else getApp(id); } return; }
      const rm = t.closest('[data-remove]'); if (rm) { e.stopPropagation(); if (!rm.disabled) runStore('remove', 'flathub', rm.dataset.remove); return; }
      const op = t.closest('[data-open]'); if (op) { e.stopPropagation(); launchApp(op.dataset.open); return; }
      const db = t.closest('[data-deb]'); if (db) { runStore(db.dataset.have === '1' ? 'remove' : 'install', 'debian', db.dataset.deb); return; }
      const sc = t.closest('[data-scroll]'); if (sc) { const [key, d] = sc.dataset.scroll.split(':'); const s = b.querySelector(`[data-strip="${key}"]`); s.scrollBy({ left: +d * Math.max(220, Math.floor(s.clientWidth / 220) * 220), behavior: 'smooth' }); return; }
      const hd = t.closest('[data-hero]'); if (hd) { ST.hero = +hd.dataset.hero; drawStore(); return; }
      const ad = t.closest('[data-st-addon]'); if (ad) { const id = ad.dataset.stAddon, a = addonItem(id), on = !(a.local ? !!R.pref('rounded') : addonOn(a)); if (a.local) { R.setPref('rounded', on); S.sw.rounded = on; } else setAddon(id, on);
        ad.classList.toggle('ro-on', on); ad.querySelector('.ro-cs-sw').setAttribute('aria-checked', on); if (current && ['addons', 'store', 'appearance'].includes(S.page)) current.rerender(); return; }
      const cat = t.closest('[data-cat]'); if (cat) { ST.category = cat.dataset.cat; drawStore(); return; }
      const cc = t.closest('[data-cc]'); if (cc) { R.wm.open('control', { args: { page: cc.dataset.cc } }); return; }
      const gs = t.closest('[data-go]'); if (gs) { goSec(gs.dataset.go); return; }
      const a = t.closest('[data-act]'); if (a) { if (a.dataset.act === 'stCheck') R.sim('Flathub would be asked for new versions of your apps.', 'Store'); else R.sim('Your Store apps would be updated (flatpak update).', 'Store'); return; }
      const ap = t.closest('[data-app]'); if (ap) { openApp(ap.dataset.app); return; }
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) { ST.query = input.value.trim(); goSec('search'); } });
    const heroT = setInterval(() => { if (ST.section === 'home' && !win.min && !b.querySelector('.ro-st-hero:hover')) { ST.hero = (ST.hero + 1) % FEATURED.length; drawStore(); } }, 7000);
    win.onClose(() => { clearInterval(heroT); if (storeWin === win) storeWin = null; });
    win.onArgs = (a) => { if (a && a.at) openStore(a.at); };
    drawStore();
  }

  RO.register('control-store', function (RO, R) {
    // Control Center. Open a page: R.wm.open('control', { args: { page: 'appearance' } }); 'store', 'store:library', 'store:<app id>' open the Store window.
    R.app({ id: 'control', name: 'Control Center', icon: 'settings', group: 'system', hidden: false, w: 1180, h: 760, desc: 'Every RIVEN setting in one place',
      keywords: 'settings control center system preferences display sound network bluetooth power storage appearance add-ons privacy security updates backup drivers', render: renderControl });
    // Store (StoreWindow.qml)
    R.app({ id: 'store', name: 'Store', icon: 'apphub', group: 'system', hidden: false, w: 1320, h: 840, desc: 'Apps, games and desktop add-ons',
      keywords: 'store apps install software flathub games add-ons library', render: renderStore });
    RO.store = { open: openStore };
    // test URLs: ?open=control&page=addons  ·  ?open=store&store=apps|games|addons|library|<flathub app id>
    const Q = new URLSearchParams(location.search);
    if (Q.get('page') && P[Q.get('page')]) S.page = Q.get('page');
    if (Q.get('store')) { const at = Q.get('store'); if (['home', 'apps', 'games', 'addons', 'library'].includes(at)) ST.section = ST.backTo = at; else { ST.section = 'app'; ST.appId = at; } }
  });
})();
