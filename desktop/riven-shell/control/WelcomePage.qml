import QtQuick
import Riven.Core
import Riven.UI

// Welcome (first login, once): what the PC is for, look, moving from an old computer, privacy level,
// apps, next steps. Opened by /usr/lib/riven/riven-welcome-once (XDG autostart). Everything here can be
// changed later. The picks on "What do you use your PC for?" are stored as Settings "personas" (first pick
// sets the dock environment, Privacy pre-selects Strict, each pick adds a pre-ticked app bundle and a
// next-step button).
RivenPage {
    id: page
    title: qsTr("Welcome to RIVEN")
    subtitle: qsTr("A few choices and you're done. You can change them later.")
    property int step: 0
    readonly property int steps: 7
    // picked persona ids, in the order they were picked (the first one sets the dock)
    property var personas: []
    // app switches the user flipped by hand (id -> bool); everything else follows the bundles
    property var userPick: ({})
    property bool strict: false
    property bool strictTouched: false     // the user clicked a privacy card: don't pre-select any more
    property bool strictPending: false     // Strict was pre-selected for a Privacy pick: turned on at Next
    property string envApplied: ""         // the environment this page set (to undo it if all picks go)
    // Flathub ids the Store catalog marks as sending data to their maker (PRIVACY_CHARTER)
    property var sendsData: ({})
    Component.onCompleted: {
        Move.detect()
        const saved = Settings.values.personas || []
        personas = personaDefs.map(p => p.id).filter(id => saved.indexOf(id) >= 0)
                              .sort((a, b) => saved.indexOf(a) - saved.indexOf(b))
        const m = {}
        for (const a of (System.catalog("windows-apps") || []))
            if (a && a.sendsData && a.source === "flathub") m[a.id] = true
        sendsData = m
    }

    readonly property var personaDefs: [
        { id: "everyday", icon: "note", env: "work", t: qsTr("Everyday & work"), d: qsTr("Office, mail and video calls") },
        { id: "gaming", icon: "gaming", env: "gaming", t: qsTr("Gaming"), d: qsTr("Steam, Discord and all your game launchers") },
        { id: "coding", icon: "code", env: "developer", t: qsTr("Coding"), d: qsTr("Code editors, containers and databases") },
        { id: "privacy", icon: "privacy", env: "privacy", t: qsTr("Privacy"), d: qsTr("Passwords, private chat and Tor Browser") },
        { id: "security", icon: "security", env: "cyber", t: qsTr("Security & hacking"), d: qsTr("Learn ethical hacking, safely and legally") },
        { id: "creating", icon: "brush", env: "creator", t: qsTr("Creating"), d: qsTr("Photos, video, music and art") },
        { id: "school", icon: "filetext", env: "school", t: qsTr("School"), d: qsTr("Notes, flashcards, sources and homework") }
    ]
    function persona(id) { return personaDefs.find(p => p.id === id) || { t: "", env: "default" } }

    // Apps the bundles can offer. src: where it comes from ("debian" or "flathub"); fid: its Flathub id.
    // Ids are RIVEN Move ids (/usr/share/riven/move/apps.json), installed by Move.installApps.
    readonly property var appDefs: ({
        kdeconnect: { t: "KDE Connect", d: qsTr("Links your phone: notifications, files, clipboard"), src: "debian", icon: "transfer" },
        localsend: { t: "LocalSend", d: qsTr("Send files to nearby devices, like AirDrop"), src: "flathub", fid: "org.localsend.localsend_app", icon: "send" },
        vlc: { t: "VLC", d: qsTr("Plays every video and music file"), src: "debian", icon: "play" },
        spotify: { t: "Spotify", d: qsTr("Music streaming"), src: "flathub", fid: "com.spotify.Client", icon: "music" },
        discord: { t: "Discord", d: qsTr("Voice and chat with your friends"), src: "flathub", fid: "com.discordapp.Discord", icon: "chat" },
        vscode: { t: "Visual Studio Code", d: qsTr("Microsoft's code editor"), src: "flathub", fid: "com.visualstudio.code", icon: "code" },
        bitwarden: { t: "Bitwarden", d: qsTr("Password manager that syncs with your phone"), src: "flathub", fid: "com.bitwarden.desktop", icon: "key" },
        obs: { t: "OBS Studio", d: qsTr("Streaming and screen recording"), src: "debian", icon: "video" },
        libreoffice: { t: "LibreOffice", d: qsTr("Opens and saves Word, Excel and PowerPoint files"), src: "debian", icon: "filetext" },
        thunderbird: { t: "Thunderbird", d: qsTr("Mail, calendar and contacts"), src: "debian", icon: "send" },
        jitsi: { t: "Jitsi Meet", d: qsTr("Free video calls, no account needed"), src: "flathub", fid: "org.jitsi.jitsi-meet", icon: "camera" },
        zoom: { t: "Zoom", d: qsTr("Video meetings"), src: "flathub", fid: "us.zoom.Zoom", icon: "camera" },
        teams: { t: "Teams for Linux", d: qsTr("Microsoft Teams in an unofficial app"), src: "flathub", fid: "com.github.IsmaelMartinez.teams_for_linux", icon: "chat" },
        heroic: { t: "Heroic", d: qsTr("Your Epic, GOG and Amazon games"), src: "flathub", fid: "com.heroicgameslauncher.hgl", icon: "controller" },
        lutris: { t: "Lutris", d: qsTr("Battle.net, EA, Ubisoft and other launchers"), src: "debian", icon: "controller" },
        prism: { t: "Prism Launcher", d: qsTr("Minecraft with mods, made easy"), src: "flathub", fid: "org.prismlauncher.PrismLauncher", icon: "cube" },
        mangohud: { t: "MangoHud", d: qsTr("Shows FPS and temperatures over your games"), src: "debian", icon: "gauge" },
        vscodium: { t: "VSCodium", d: qsTr("VS Code without Microsoft's tracking"), src: "flathub", fid: "com.vscodium.codium", icon: "code" },
        podman: { t: "Podman", d: qsTr("Runs containers, works with Docker files"), src: "debian", icon: "layers" },
        dbeaver: { t: "DBeaver", d: qsTr("Opens almost any database"), src: "flathub", fid: "io.dbeaver.DBeaverCommunity", icon: "grid" },
        python: { t: "Python 3", d: qsTr("Python with pip and virtual environments"), src: "debian", icon: "terminal" },
        nodejs: { t: "Node.js", d: qsTr("JavaScript outside the browser"), src: "debian", icon: "terminal" },
        keepassxc: { t: "KeePassXC", d: qsTr("Password manager that stays on this PC"), src: "debian", icon: "key" },
        torbrowser: { t: "Tor Browser", d: qsTr("Browse without being followed"), src: "debian", icon: "onion" },
        signal: { t: "Signal", d: qsTr("Private messages and calls"), src: "flathub", fid: "org.signal.Signal", icon: "chat" },
        protonvpn: { t: "Proton VPN", d: qsTr("Hides your address, handy on public Wi-Fi"), src: "flathub", fid: "com.protonvpn.www", icon: "network" },
        wireshark: { t: "Wireshark", d: qsTr("See every packet on your network"), src: "debian", icon: "radar" },
        zap: { t: "ZAP", d: qsTr("Finds weak spots in your own web apps"), src: "flathub", fid: "org.zaproxy.ZAP", icon: "bug" },
        gimp: { t: "GIMP", d: qsTr("Photo editing, like Photoshop"), src: "debian", icon: "image" },
        krita: { t: "Krita", d: qsTr("Digital painting and drawing"), src: "debian", icon: "brush" },
        kdenlive: { t: "Kdenlive", d: qsTr("Video editing"), src: "debian", icon: "video" },
        audacity: { t: "Audacity", d: qsTr("Record and edit sound"), src: "debian", icon: "mic" },
        blender: { t: "Blender", d: qsTr("3D models, animation and effects"), src: "debian", icon: "cube" },
        ardour: { t: "Ardour", d: qsTr("Make music: a full recording studio"), src: "debian", icon: "music" },
        inkscape: { t: "Inkscape", d: qsTr("Logos and vector drawing"), src: "debian", icon: "edit" },
        darktable: { t: "darktable", d: qsTr("Develop camera RAW photos"), src: "debian", icon: "camera" },
        anki: { t: "Anki", d: qsTr("Flashcards that help you remember"), src: "flathub", fid: "net.ankiweb.Anki", icon: "star" },
        zotero: { t: "Zotero", d: qsTr("Collects your sources and writes the citations"), src: "flathub", fid: "org.zotero.Zotero", icon: "list" },
        geogebra: { t: "GeoGebra", d: qsTr("Graphs, geometry and maths"), src: "flathub", fid: "org.geogebra.GeoGebra", icon: "wave" },
        xournalpp: { t: "Xournal++", d: qsTr("Handwritten notes and PDF markup"), src: "debian", icon: "edit" }
    })
    // Rows that are not an install: they open the right place in RIVEN.
    readonly property var linkDefs: ({
        steam: { t: qsTr("Steam and your games"), d: qsTr("Set up in the Gaming Center"), icon: "input-gaming", b: qsTr("Gaming Center"), go: "page:games" },
        vault: { t: qsTr("Encrypted Vault"), d: qsTr("A locked folder for your private files"), icon: "preferences-system-privacy", b: qsTr("Privacy Center"), go: "page:privacy" },
        cyberlab: { t: qsTr("Cyber Lab"), d: qsTr("Hacking missions that run only on this PC, safe and legal"), icon: "security-high", b: qsTr("Open Cyber Lab"), go: "app:org.riven.cyberlab.desktop" },
        toolkit: { t: qsTr("Security toolkit"), d: qsTr("Nmap, John, Hashcat and 160 more, installed in groups"), icon: "applications-system", b: qsTr("Open toolkit"), go: "page:toolkit" }
    })
    // Each pick's bundle: { a: app id, on: ticked at first } or { l: link id }
    readonly property var bundles: ({
        everyday: [{ a: "libreoffice", on: true }, { a: "thunderbird", on: true }, { a: "jitsi", on: true }, { a: "zoom", on: false }, { a: "teams", on: false }],
        gaming: [{ l: "steam" }, { a: "discord", on: true }, { a: "heroic", on: true }, { a: "lutris", on: true }, { a: "prism", on: true }, { a: "mangohud", on: false }],
        coding: [{ a: "vscodium", on: true }, { a: "vscode", on: false }, { a: "podman", on: true }, { a: "dbeaver", on: true }, { a: "python", on: false }, { a: "nodejs", on: false }],
        privacy: [{ l: "vault" }, { a: "keepassxc", on: true }, { a: "torbrowser", on: true }, { a: "signal", on: true }, { a: "bitwarden", on: false }, { a: "protonvpn", on: false }],
        security: [{ l: "cyberlab" }, { l: "toolkit" }, { a: "wireshark", on: true }, { a: "zap", on: true }],
        creating: [{ a: "gimp", on: true }, { a: "krita", on: true }, { a: "kdenlive", on: true }, { a: "obs", on: true }, { a: "audacity", on: true }, { a: "blender", on: true },
                   { a: "ardour", on: false }, { a: "inkscape", on: false }, { a: "darktable", on: false }],
        school: [{ a: "libreoffice", on: true }, { a: "xournalpp", on: true }, { a: "anki", on: true }, { a: "zotero", on: true }, { a: "geogebra", on: true }]
    })
    readonly property var everyone: [{ a: "kdeconnect", on: true }, { a: "localsend", on: true }, { a: "spotify", on: false },
                                     { a: "discord", on: false }, { a: "vscode", on: false }, { a: "bitwarden", on: false }, { a: "obs", on: false }]
    // What the app step shows: one group per pick (an app shows once, under the first pick), then the rest.
    readonly property var groups: {
        const seen = {}, out = []
        const take = list => list.filter(e => e.l ? !seen["l:" + e.l] : !seen[e.a]).map(e => { seen[e.l ? "l:" + e.l : e.a] = true; return e })
        for (const p of personas) {
            const items = take(bundles[p] || [])
            if (items.length) out.push({ title: qsTr("For %1").arg(persona(p).t), items: items })
        }
        const rest = take(everyone.concat(seen["l:steam"] ? [] : [{ l: "steam" }]))
        if (rest.length) out.push({ title: personas.length ? qsTr("Good for everyone") : qsTr("Popular apps"), items: rest })
        return out
    }
    readonly property var appPick: {
        const m = {}
        for (const g of groups)
            for (const e of g.items)
                if (e.a) m[e.a] = e.a in userPick ? userPick[e.a] : e.on
        return m
    }
    readonly property var picked: Object.keys(appPick).filter(k => appPick[k])
    // The done step: one next step per pick.
    readonly property var nextSteps: ({
        everyday: { t: qsTr("Find more apps"), icon: "system-software-install", go: "page:store" },
        gaming: { t: qsTr("Open the Gaming Center"), icon: "input-gaming", go: "page:games" },
        coding: { t: qsTr("Open a terminal"), icon: "utilities-terminal", go: "app:org.kde.konsole.desktop" },
        privacy: { t: qsTr("Open the Privacy Center"), icon: "preferences-system-privacy", go: "page:privacy" },
        security: { t: qsTr("Start the Cyber Lab"), icon: "security-high", go: "app:org.riven.cyberlab.desktop" },
        creating: { t: qsTr("Find creative apps"), icon: "applications-graphics", go: "page:store:apps" },
        school: { t: qsTr("Back up your homework"), icon: "drive-removable-media", go: "page:backup" }
    })

    function go(target) {
        if (target.startsWith("page:")) win.openPage(target.slice(5))
        else if (target.startsWith("app:")) { const id = target.slice(4); if (!Apps.launch(id)) { Apps.reload(); Apps.launch(id) } }
    }
    function togglePersona(id) {
        const i = personas.indexOf(id)
        personas = i >= 0 ? personas.filter(p => p !== id) : personas.concat([id])
    }
    // Leaving the "What for?" step: remember the picks, set the dock, pre-select Strict for Privacy.
    function applyPersonas() {
        Settings.set("personas", personas)
        const env = personas.length ? persona(personas[0]).env : (envApplied ? "default" : "")
        if (env && Settings.values.environment !== env) { Settings.applyEnvironment(env); envApplied = personas.length ? env : "" }
        if (!strictTouched) { strict = personas.indexOf("privacy") >= 0; strictPending = strict }
    }
    function next() {
        if (step === 1) applyPersonas()
        if (step === 4 && strictPending) { strictPending = false; if (strict) Privacy.setDns("mullvad-adblock") }
        step = Math.min(steps - 1, step + 1)
    }
    function back() { step = Math.max(0, step - 1) }

    // progress dots
    Row {
        spacing: 8
        Repeater {
            model: page.steps
            Rectangle { required property int index; width: index === page.step ? 28 : 8; height: 8; radius: Theme.r(4)
                        color: index <= page.step ? Theme.accentText : Theme.raised2
                        Behavior on width { NumberAnimation { duration: 220; easing.type: Easing.OutCubic } } }
        }
    }

    // ---- 0: hello --------------------------------------------------------------------------------
    Rectangle {
        visible: page.step === 0
        width: parent.width; height: Math.max(280, helloCol.height + 64); radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
        gradient: Gradient { orientation: Gradient.Horizontal
            GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.22) } GradientStop { position: 0.75; color: Theme.raised } }
        RivenMark { x: 40; anchors.verticalCenter: parent.verticalCenter; width: 130; height: 130
                    SequentialAnimation on pulse { loops: Animation.Infinite; NumberAnimation { to: 1; duration: 1600; easing.type: Easing.InOutSine } NumberAnimation { to: 0; duration: 1600; easing.type: Easing.InOutSine } } }
        Column {
            id: helloCol
            x: 210; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 246; spacing: 14
            Text { text: qsTr("Hi. This is RIVEN."); font.family: Theme.display; font.pixelSize: 32; color: Theme.primary }
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 15; color: Theme.silver
                   text: qsTr("Private, protected and ready for work, games and code. Let's make it yours.") }
            // Installed next to Windows (or another Linux)? Offer to bring everything over right away (A5).
            Rectangle {
                visible: Move.detected.length > 0
                width: parent.width; height: Math.max(54, moveText.implicitHeight + 24); radius: Theme.r(14); color: Theme.accentSoft; border.width: 1; border.color: Theme.accent
                Text { id: moveText; x: 16; anchors.verticalCenter: parent.verticalCenter; width: parent.width - moveBtn.width - 42; wrapMode: Text.Wrap; maximumLineCount: 3; elide: Text.ElideRight
                       font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                       text: qsTr("%1 is on this computer too. Bring your files and apps over?").arg((Move.detected[0] || {}).kind === "windows" ? "Windows" : "Your other Linux") }
                PillButton { id: moveBtn; anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                             text: qsTr("Move everything"); primary: true; onClicked: { win.openPage("move"); Move.findSources() } }
            }
            PillButton { text: qsTr("Let's go"); primary: !Move.detected.length; icon: "go-next"; onClicked: page.next() }
        }
    }

    // ---- 1: what for ------------------------------------------------------------------------------
    Card {
        visible: page.step === 1
        title: qsTr("What do you use your PC for?")
        Column {
            width: parent.width; spacing: 14
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver
                   text: qsTr("Pick as many as you like. RIVEN sets up your dock and suggests apps for each one.") }
            Flow {
                id: personaFlow
                width: parent.width; spacing: 12
                readonly property real tileW: { const n = Math.max(1, Math.floor((width + 12) / 252)); return Math.floor((width - 12 * (n - 1)) / n) }
                Repeater {
                    model: page.personaDefs
                    Rectangle {
                        id: pc
                        required property var modelData
                        readonly property bool sel: page.personas.indexOf(modelData.id) >= 0
                        readonly property bool hot: pma.containsMouse
                        width: personaFlow.tileW; height: 132; radius: Theme.r(14)
                        color: sel ? Theme.accentSoft : hot ? Theme.graphite : Theme.raised2
                        border.width: sel ? 2 : 1
                        border.color: sel ? Theme.accent : hot ? Theme.lineStrong : Theme.line
                        Behavior on color { ColorAnimation { duration: Theme.fast } }
                        activeFocusOnTab: true
                        Keys.onSpacePressed: page.togglePersona(modelData.id)
                        Keys.onReturnPressed: page.togglePersona(modelData.id)
                        Accessible.role: Accessible.CheckBox
                        Accessible.name: modelData.t
                        Accessible.checkable: true
                        Accessible.checked: sel
                        Rectangle {        // keyboard focus ring
                            visible: pc.activeFocus
                            anchors { fill: parent; margins: -4 }
                            radius: Theme.r(16); color: "transparent"; border.width: 2; border.color: Theme.accentText
                        }
                        Rectangle {
                            x: 18; y: 18; width: 44; height: 44; radius: Theme.r(10)
                            color: pc.sel ? Theme.accent : Theme.alpha(Theme.accent, 0.16)
                            LineIcon { anchors.centerIn: parent; name: pc.modelData.icon; size: 22; color: pc.sel ? Theme.accentInk : Theme.accentText }
                        }
                        // the check mark: an empty box when not picked, a filled one with a tick when picked
                        Rectangle {
                            anchors { right: parent.right; top: parent.top; margins: 14 }
                            width: 24; height: 24; radius: Theme.r(12)
                            color: pc.sel ? Theme.accent : "transparent"
                            border.width: pc.sel ? 0 : 1.5; border.color: Theme.lineStrong
                            LineIcon { visible: pc.sel; anchors.centerIn: parent; name: "check"; size: 15; color: Theme.accentInk }
                        }
                        Text {
                            visible: pc.sel && page.personas.length > 1 && page.personas[0] === pc.modelData.id
                            anchors { right: parent.right; top: parent.top; topMargin: 20; rightMargin: 48 }
                            text: qsTr("DOCK"); font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 2; color: Theme.accentText
                        }
                        Column {
                            x: 18; y: 74; width: parent.width - 36; spacing: 3
                            Text { width: parent.width; elide: Text.ElideRight; text: pc.modelData.t; font.family: Theme.display; font.pixelSize: 18; color: Theme.primary }
                            Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
                                   text: pc.modelData.d; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                        }
                        MouseArea { id: pma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                    onClicked: { pc.forceActiveFocus(); page.togglePersona(pc.modelData.id) } }
                    }
                }
            }
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: page.personas.length
                         ? qsTr("Your dock will be set up for %1. You can switch it any time in Environments.").arg(page.persona(page.personas[0]).t)
                         : qsTr("Not sure? Skip this. Nothing gets installed without your OK.") }
        }
    }

    // ---- 2: look ----------------------------------------------------------------------------------
    Card {
        visible: page.step === 2
        title: qsTr("Pick your look")
        Column {
            width: parent.width; spacing: 16
            Row {
                spacing: 12
                Repeater {
                    model: ["#713BDE", "#A879FF", "#5B6CFF", "#22B8CF", "#2FBF71", "#F08A24", "#E2557B", "#C8C5D6"]
                    Rectangle {
                        required property string modelData
                        width: 40; height: 40; radius: Theme.r(20); color: modelData
                        border.width: Theme.accent.toString().toLowerCase() === modelData.toLowerCase() ? 3 : 0; border.color: Theme.primary
                        MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Settings.set("accent", modelData) }
                    }
                }
            }
            Flow {
                width: parent.width; spacing: 12
                readonly property real tileW: { const n = Math.max(2, Math.floor((width + 12) / 188)); return Math.floor((width - 12 * (n - 1)) / n) }
                Repeater {
                    model: [{ id: "living:riven", t: qsTr("Rings (live)") },
                            { id: "image:/usr/share/riven/wallpapers/riven-flow.png", t: qsTr("Riven Flow") },
                            { id: "image:/usr/share/riven/wallpapers/riven-fault.png", t: qsTr("Fault Line") },
                            { id: "image:/usr/share/riven/wallpapers/riven-nocturne.png", t: qsTr("Nocturne") },
                            { id: "living:dawn", t: qsTr("Daylight (live)") },
                            { id: "living:neon", t: qsTr("Neon city (live)") }]
                    Item {
                        required property var modelData
                        width: parent.tileW; height: Math.round(width * 100 / 176) + 28
                        readonly property bool sel: Settings.values.wallpaper === modelData.id
                        Rectangle {
                            id: wf; width: parent.width; height: parent.height - 28; radius: Theme.r(12); clip: true; color: "black"
                            border.width: parent.sel ? 2 : 1; border.color: parent.sel ? Theme.accent : Theme.line
                            LivingWallpaper { anchors.fill: parent; anchors.margins: 2; preview: modelData.id; running: wm.containsMouse }
                        }
                        Text { y: parent.height - 22; width: parent.width; elide: Text.ElideRight; text: modelData.t; font.family: Theme.ui; font.pixelSize: 12; color: parent.sel ? Theme.primary : Theme.silver }
                        MouseArea { id: wm; anchors.fill: wf; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Settings.set("wallpaper", modelData.id) }
                    }
                }
            }
        }
    }

    // ---- 3: move ----------------------------------------------------------------------------------
    Card {
        visible: page.step === 3
        title: qsTr("Coming from another computer?")
        Column {
            width: parent.width; spacing: 12
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver
                   text: Move.detected.length
                         ? qsTr("%1 is on this computer too. RIVEN Move brings your files, passwords, apps and Wi-Fi over in one click.").arg(Move.detected[0].kind === "windows" ? "Windows" : "Linux")
                         : qsTr("RIVEN Move brings your files, passwords, apps and Wi-Fi from Windows, Mac or Linux in one click.") }
            Flow {
                width: parent.width
                spacing: 10
                PillButton { text: qsTr("Yes, move my stuff"); primary: true; icon: "document-send"; onClicked: win.openPage("move") }
                PillButton { text: qsTr("No, start fresh"); onClicked: page.next() }
            }
        }
    }

    // ---- 4: privacy -------------------------------------------------------------------------------
    Card {
        visible: page.step === 4
        title: qsTr("How private?")
        Column {
            width: parent.width; spacing: 12
            Row {
                width: parent.width; spacing: 14
                Repeater {
                    model: [{ k: false, t: qsTr("Standard"), d: qsTr("Firewall on, no tracking, ads blocked in the browser.") },
                            { k: true, t: qsTr("Strict"), d: qsTr("Also blocks ads and trackers in every app (Mullvad DNS).") }]
                    Rectangle {
                        required property var modelData
                        width: (parent.width - 14) / 2; height: 140; radius: Theme.r(16)
                        color: page.strict === modelData.k ? Theme.accentSoft : Theme.raised2
                        border.width: page.strict === modelData.k ? 2 : 1; border.color: page.strict === modelData.k ? Theme.accent : Theme.line
                        Column { x: 18; y: 16; width: parent.width - 36; spacing: 6
                            Text { text: modelData.t; font.family: Theme.display; font.pixelSize: 20; color: Theme.primary }
                            Text { text: modelData.d; width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 4; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver } }
                        MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor
                                    onClicked: { page.strictTouched = true; page.strictPending = false; page.strict = modelData.k
                                                 if (modelData.k) Privacy.setDns("mullvad-adblock"); else Privacy.setDns("system") } }
                    }
                }
            }
            Text { visible: page.strictPending; width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: qsTr("Strict is picked for you because you chose Privacy. It turns on when you press Next.") }
        }
    }

    // ---- 5: apps ----------------------------------------------------------------------------------
    Card {
        visible: page.step === 5
        title: qsTr("Your apps")
        Column {
            width: parent.width; spacing: 4
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver; bottomPadding: 4
                   text: page.personas.length ? qsTr("Picked for what you do. Untick anything you don't want.")
                                              : qsTr("A few popular apps. Tick the ones you want.") }
            Repeater {
                model: page.groups
                Column {
                    id: grp
                    required property var modelData
                    width: parent.width
                    Text { text: grp.modelData.title.toUpperCase(); topPadding: 14; bottomPadding: 2
                           font.family: Theme.mono; font.pixelSize: 11; font.letterSpacing: 2; color: Theme.accentText }
                    Repeater {
                        model: grp.modelData.items
                        Item {
                            id: rowBox
                            required property var modelData
                            width: grp.width; height: rowLoader.height
                            Loader {
                                id: rowLoader
                                width: parent.width
                                readonly property var entry: rowBox.modelData
                                sourceComponent: rowBox.modelData.l ? linkRow : appRow
                            }
                            Rectangle { anchors { left: parent.left; right: parent.right; bottom: parent.bottom } height: 1; color: Theme.line }
                        }
                    }
                }
            }
            Flow {
                width: parent.width
                spacing: 10; topPadding: 14
                PillButton {
                    text: Move.busy ? qsTr("Installing…") : qsTr("Install selected"); primary: true; enabled: !Move.busy && page.picked.length > 0
                    onClicked: Move.installApps(page.picked, true)
                }
                Text { height: 32; verticalAlignment: Text.AlignVCenter; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                       text: Move.busy ? Move.stage
                                       : (page.picked.length === 1 ? qsTr("1 app ticked.") : qsTr("%1 apps ticked.").arg(page.picked.length)) + " " + qsTr("Or skip this and use the Store later.") }
            }
            Repeater {
                model: Move.results.filter(r => String(r.id).startsWith("app."))
                Row { required property var modelData; spacing: 8
                    Rectangle { width: 8; height: 8; radius: Theme.r(4); y: 5; color: modelData.ok ? Theme.ok : Theme.warn }
                    Text { width: parent.parent.width - 16; wrapMode: Text.Wrap; text: modelData.message; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver } }
            }
        }
    }

    // One app with a switch: name, where it comes from, what it does, and the data notice.
    Component {
        id: appRow
        Item {
            id: ar
            readonly property string aid: parent && parent.entry ? parent.entry.a || "" : ""
            readonly property var app: page.appDefs[aid] || ({ t: aid, d: "", src: "debian", icon: "cube" })
            readonly property bool sends: !!app.fid && !!page.sendsData[app.fid]
            width: parent ? parent.width : 600
            height: Math.max(64, info.height + 24)
            Rectangle {
                width: 32; height: 32; radius: Theme.radiusControl; anchors.verticalCenter: parent.verticalCenter
                color: Theme.raised2; border.width: 1; border.color: Theme.line
                LineIcon { anchors.centerIn: parent; name: ar.app.icon; size: 16; color: Theme.silver }
            }
            Column {
                id: info
                x: 48; anchors.verticalCenter: parent.verticalCenter
                width: ar.width - 48 - sw.width - 24; spacing: 3
                Row {
                    spacing: 8; width: parent.width
                    Text { id: an; text: ar.app.t; width: Math.min(implicitWidth, parent.width - src.width - 8); elide: Text.ElideRight
                           font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.Medium; color: Theme.primary }
                    Rectangle {
                        id: src
                        anchors.verticalCenter: an.verticalCenter
                        width: srcT.implicitWidth + 12; height: 18; radius: Theme.r(4)
                        color: "transparent"; border.width: 1; border.color: Theme.lineStrong
                        Text { id: srcT; anchors.centerIn: parent; text: ar.app.src === "flathub" ? qsTr("Flathub") : qsTr("Debian")
                               font.family: Theme.ui; font.pixelSize: 10; color: Theme.muted }
                    }
                }
                Text { width: parent.width; text: ar.app.d; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
                       font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                Row {
                    visible: ar.sends; spacing: 6
                    LineIcon { name: "info"; size: 13; color: Theme.warn; anchors.verticalCenter: parent.verticalCenter }
                    Text { text: qsTr("This app sends data to its maker."); font.family: Theme.ui; font.pixelSize: 12; color: Theme.warn }
                }
            }
            SwitchControl {
                id: sw
                anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                checked: !!page.appPick[ar.aid]
                onToggled: { const m = Object.assign({}, page.userPick); m[ar.aid] = !page.appPick[ar.aid]; page.userPick = m }
            }
        }
    }
    // A shortcut into RIVEN (Gaming Center, Cyber Lab, Vault, toolkit) instead of an install.
    Component {
        id: linkRow
        SettingRow {
            id: lr
            readonly property var link: page.linkDefs[parent && parent.entry ? parent.entry.l || "" : ""] || ({ t: "", d: "", icon: "", b: "", go: "" })
            width: parent ? parent.width : 600
            label: link.t; description: link.d; icon: link.icon; divider: false
            PillButton { text: lr.link.b; onClicked: page.go(lr.link.go) }
        }
    }

    // ---- 6: done ----------------------------------------------------------------------------------
    Rectangle {
        visible: page.step === 6
        width: parent.width; height: doneCol.height + 64; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
        Column {
            id: doneCol
            x: 32; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 64; spacing: 12
            Text { text: qsTr("You're all set."); font.family: Theme.display; font.pixelSize: 30; color: Theme.primary }
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver
                   text: qsTr("Press the Windows key to search. Super+V shows your clipboard and Print takes a screenshot. Press Super+Shift+Esc twice to lock everything down.") }
            Text { visible: page.personas.length > 0; width: parent.width; wrapMode: Text.Wrap; topPadding: 6
                   font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.Medium; color: Theme.primary
                   text: qsTr("Where to go next") }
            Flow {
                visible: page.personas.length > 0
                width: parent.width
                spacing: 10
                Repeater {
                    model: page.personas
                    PillButton {
                        required property string modelData
                        readonly property var ns: page.nextSteps[modelData] || ({ t: "", icon: "", go: "" })
                        text: ns.t; icon: ns.icon; maxWidth: 320
                        onClicked: page.go(ns.go)
                    }
                }
            }
            Flow {
                width: parent.width
                spacing: 10; topPadding: 6
                PillButton { text: qsTr("Run a quick scan"); icon: "security-high"; onClicked: { Security.scan("quick", false); win.openPage("security") } }
                PillButton { text: qsTr("Finish"); primary: true; onClicked: Qt.quit() }
            }
        }
    }

    Row {
        visible: page.step > 0
        spacing: 10
        PillButton { text: qsTr("Back"); onClicked: page.back() }
        PillButton { visible: page.step < page.steps - 1
                     text: page.step === 1 && !page.personas.length ? qsTr("Skip") : qsTr("Next"); primary: true; onClicked: page.next() }
    }
}
