import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Shapes
import QtQuick.Window
import Riven.Core
import Riven.UI

// RIVEN Store: the Microsoft Store's layout for RIVEN. A rail on the left (Home, Apps, Gaming, Desktop
// add-ons, Library), search across the top, a featured banner and rows of apps, and a page per app with
// screenshots, description and one Get / Open button.
// Catalogue: Flathub (lists, details, screenshots, install counts from flathub.org's public API; the
// Store talks to it only while it is open), installs through riven-system (Flatpak, your account).
// Debian packages: "Search Debian too" on the results page. Desktop add-ons: riven-addons.
// Nothing here is invented: no star ratings (Flathub has none), install counts are Flathub's own.
// The window is created the first time it is opened (Main.qml), and its pages only load once it is.
ApplicationWindow {
    id: store
    width: Theme.windowExtent(1320, Screen.width, 24)
    height: Theme.windowExtent(840, Screen.height, 96)
    minimumWidth: Math.min(360, Theme.windowExtent(360, Screen.width, 24))
    minimumHeight: Math.min(340, Theme.windowExtent(340, Screen.height, 96))
    visible: false
    title: qsTr("Store")
    color: Theme.voidc

    readonly property string api: "https://flathub.org/api/v2/"
    property string section: "home"          // home | apps | games | windows | addons | library | search | app
    property string backTo: "home"
    property string detailBack: "home"
    property int searchRevision: 0
    property string appId: ""
    property string category: "Office"
    property string query: ""
    property string pending: ""              // the app being installed or removed
    property var lists: ({})                 // url -> hits
    property var failed: ({})                // url -> true
    property bool opened: false              // nothing is fetched before the Store is first shown
    readonly property var installed: { const s = {}; for (const a of ((System.data.library || {}).apps || [])) s[a.id] = true; return s }
    readonly property bool working: System.busy === "store-change"
    readonly property bool offline: Object.keys(failed).length > 0
    property var queue: []                   // [{ action, source, id }] waiting for the back end (it runs one job at a time)
    property string lastResult: ""           // what the last install/remove said (shown until the next one)
    property bool lastError: false
    signal controlPage(string page)          // opens a Control Center page (Main.qml connects it)

    // "Windows apps": popular Windows apps that have a Linux version (/usr/share/riven/store/windows-apps.json,
    // checked against Flathub at build time by desktop/store/check-catalog.mjs) and the best-known Windows-only
    // apps with what to use instead (not-on-linux.json). Read from disk once, when the Store is first shown.
    readonly property var winApps: opened ? System.catalog("windows-apps") : []
    readonly property var notOnLinux: opened ? System.catalog("not-on-linux") : []
    readonly property var winById: { const m = {}; for (const a of winApps) m[a.id] = a; return m }
    property var gone: ({})                  // catalog ids Flathub answered 404 for: hidden from now on
    readonly property var winShown: winApps.filter(a => !a.linuxOnly && !gone[a.id])
    readonly property var winCats: { const c = []; for (const a of winShown) if (c.indexOf(a.category) < 0) c.push(a.category); return c }
    property string winCategory: ""          // "" = all
    readonly property var winPicks: ["com.discordapp.Discord", "com.spotify.Client", "com.valvesoftware.Steam", "com.google.Chrome",
        "vlc", "com.obsproject.Studio", "us.zoom.Zoom", "org.telegram.desktop", "com.visualstudio.code", "org.gimp.GIMP",
        "org.libreoffice.LibreOffice", "org.blender.Blender", "md.obsidian.Obsidian", "org.audacityteam.Audacity", "com.bitwarden.desktop",
        "org.mozilla.thunderbird", "com.slack.Slack", "org.kde.krita", "com.microsoft.Edge", "org.prismlauncher.PrismLauncher"]
    readonly property var rivenNames: ({ "org.riven.pdf": qsTr("PDF Reader"), "org.riven.music": qsTr("Music"), "org.riven.paint": qsTr("Paint"),
        "org.riven.code": qsTr("Code Editor"), "org.riven.archive": qsTr("Archive"), "org.riven.snipping": qsTr("Snipping Tool"),
        "org.riven.security": qsTr("Security"), "org.riven.games": qsTr("Gaming Center"), "org.riven.notepad": qsTr("Notepad") })
    function onWindows(id) { const w = winById[id]; return !!w && !w.linuxOnly }
    function flathubIcon(id) { return "https://dl.flathub.org/media/icons/128x128/" + id + ".png" }
    function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9+]/g, "") }
    function nameMatches(name, q) { const a = norm(name), n = norm(q); return n.length >= 2 && (a.indexOf(n) >= 0 || (a.length >= 4 && n.indexOf(a) >= 0)) }
    function winMatches(q) { return winShown.filter(a => nameMatches(a.windows, q)).slice(0, 12) }
    function notMatches(q) { return notOnLinux.filter(e => nameMatches(e.windows, q)).slice(0, 4) }
    // A catalog app that comes with RIVEN ("app": its menu entry, e.g. VLC, Picsart): its desktop id when it is
    // there, so the Store opens it instead of offering to install it. Apps.count makes bindings follow new apps.
    function systemApp(a) { Apps.count; return a && a.app && Apps.entry(a.app + ".desktop").appId ? a.app : "" }
    // The Library's "Comes with RIVEN" list: every catalog entry with an "app" that is installed.
    readonly property var builtIns: {
        Apps.count
        const out = [], seen = {}
        for (const a of winApps.concat(notOnLinux)) {
            const id = systemApp(a)
            if (!id || seen[id]) continue
            seen[id] = true
            const e = Apps.entry(id + ".desktop")
            out.push({ id: id, name: e.name || a.windows, icon: e.iconName || id, sends: !!a.sendsData })
        }
        return out.sort((x, y) => x.name.localeCompare(y.name))
    }
    // A "try instead" id: a catalog app (opens its page, or opens it when it comes with RIVEN) or one of
    // RIVEN's own apps (opens it).
    function suggestion(id) {
        const w = winById[id]
        if (w) return { id: id, name: w.windows, riven: false, source: w.source, icon: id, launch: systemApp(w) }
        const e = Apps.entry(id + ".desktop") || {}
        return { id: id, name: e.name || rivenNames[id] || id, riven: true, source: "", icon: e.iconName || e.icon || id }
    }
    function pickSuggestion(s) {
        if (s.source === "web") { if (/^https:\/\//.test(s.id)) Qt.openUrlExternally(s.id); return }   // "web" in not-on-linux.json
        if (s.launch) { launch(s.launch); return }
        if (s.riven) { if (!Apps.launch(s.id + ".desktop")) { Apps.reload(); Apps.launch(s.id + ".desktop") } }
        else if (s.source === "flathub") openApp(s.id)
        else run("install", s.source, s.id)
    }

    // (raise() is skipped on the offscreen test platform, which cannot do it and warns)
    function openStore() { opened = true; show(); if (Qt.platform.pluginName !== "offscreen") { raise(); requestActivate() } if (!System.data.library && System.busy === "") System.library() }
    function go(s) { if (s !== "app" && s !== "search") backTo = s; section = s; content.contentY = 0 }
    function openApp(id) { appId = id; if (section !== "app") detailBack = section; section = "app"; content.contentY = 0; detail.load(id) }
    function fetch(path, method, body) {
        const url = api + path
        if (lists[url] !== undefined && !method) return
        const revision = searchRevision
        if (path === "search") {
            const l = Object.assign({}, lists), f = Object.assign({}, failed)
            delete l[url]; delete f[url]
            lists = l; failed = f
        }
        const x = new XMLHttpRequest()
        let done = false
        const finish = (ok, hitsList) => {
            if (done) return
            done = true
            if (path === "search" && revision !== searchRevision) return
            const l = Object.assign({}, lists), f = Object.assign({}, failed)
            l[url] = hitsList; if (ok) delete f[url]; else f[url] = true
            lists = l; failed = f
        }
        x.onreadystatechange = () => {
            if (x.readyState !== XMLHttpRequest.DONE) return
            try { finish(x.status === 200, x.status === 200 ? (JSON.parse(x.responseText).hits || []) : []) } catch (e) { finish(false, []) }
        }
        x.open(method || "GET", url)
        if (body) { x.setRequestHeader("Content-Type", "application/json"); x.send(JSON.stringify(body)) } else x.send()
        // No answer in 15 s (no internet, slow DNS): say so instead of "Loading…" forever.
        const t = Qt.createQmlObject("import QtQuick; Timer { interval: 15000 }", store)
        t.triggered.connect(() => { if (!done) { x.abort(); finish(false, []) } t.destroy() })
        t.start()
    }
    function hits(path) { return lists[api + path] || [] }
    function isFailed(path) { return !!failed[api + path] }
    function retryAll() {
        const cached = Object.assign({}, lists)
        const retrySearch = isFailed("search") && (section === "search" || (section === "app" && detailBack === "search"))
        for (const url of Object.keys(failed)) delete cached[url]
        lists = cached; failed = ({})
        const s = section
        section = ""; section = s
        if (retrySearch) { searchRevision++; fetch("search", "POST", { query: query }) }
        if (s === "app" && detail.failed && !gone[appId]) detail.load(appId)
    }
    function installs(n) { return !n ? "" : n >= 1e6 ? qsTr("%1M installs").arg((n / 1e6).toFixed(1)) : n >= 1e3 ? qsTr("%1K installs").arg(Math.round(n / 1e3)) : qsTr("%1 installs").arg(n) }
    // The back end runs one job at a time: a Get while it lists the library or searches waits its turn
    // (it used to be dropped silently, so "Get did nothing").
    function run(action, source, id) {
        if (pending === id || queued(id)) return
        if (System.busy === "") { pending = id; lastResult = ""; action === "install" ? System.install(source, id) : System.remove(source, id) }
        else queue = queue.concat([{ action: action, source: source, id: id }])
    }
    function get(id) { run("install", "flathub", id) }
    function remove(id) { run("remove", "flathub", id) }
    function queued(id) { return queue.some(q => q.id === id) }
    function launch(id) { if (!Apps.launch(id + ".desktop")) { Apps.reload(); Apps.launch(id + ".desktop") } }
    function search(q) {
        q = q.trim(); if (!q) return
        searchRevision++; query = q; go("search")
        fetch("search", "POST", { query: q })
        if (System.busy === "") System.search(q); else searchLater = q        // Debian + Flathub on this PC, works offline too
    }
    property string searchLater: ""
    Connections {
        target: System
        function onFinished(domain) {
            if (domain === "store-change") { store.pending = ""; store.lastResult = System.message; store.lastError = System.messageIsError }
            if (System.busy !== "") return
            if (store.queue.length) { const q = store.queue[0]; store.queue = store.queue.slice(1); store.run(q.action, q.source, q.id) }
            else if (store.searchLater) { const s = store.searchLater; store.searchLater = ""; System.search(s) }
        }
    }

    readonly property var cats: [["Office", qsTr("Productivity")], ["Graphics", qsTr("Creativity")], ["AudioVideo", qsTr("Music & video")],
                                 ["Development", qsTr("Developer tools")], ["Network", qsTr("Internet & social")], ["Education", qsTr("Education")],
                                 ["Science", qsTr("Science")], ["Utility", qsTr("Utilities")], ["System", qsTr("System")]]
    readonly property var featured: [
        { id: "com.valvesoftware.Steam", n: "Steam", t: qsTr("Thousands of PC games, Windows ones included through Proton."), c: "#1b2838" },
        { id: "com.discordapp.Discord", n: "Discord", t: qsTr("Voice, video and text with your friends and communities."), c: "#3c45a5" },
        { id: "com.obsproject.Studio", n: "OBS Studio", t: qsTr("Record and stream your screen like the pros."), c: "#2a2a35" },
        { id: "com.spotify.Client", n: "Spotify", t: qsTr("Millions of songs and podcasts."), c: "#0f5132" },
        { id: "org.blender.Blender", n: "Blender", t: qsTr("Model, animate and render in 3D. Free, forever."), c: "#7a3c0a" }
    ]
    property int heroIndex: 0
    Timer { interval: 7000; repeat: true; running: store.visible && store.section === "home"; onTriggered: store.heroIndex = (store.heroIndex + 1) % store.featured.length }

    // Section change: the new page fades in and rises 8 px (opacity + translate only, ≤150 ms).
    onSectionChanged: if (section && content) { content.contentX = 0; pageIn.restart() }
    ParallelAnimation {
        id: pageIn
        NumberAnimation { target: page; property: "opacity"; from: 0; to: 1; duration: Theme.ms(140); easing.type: Easing.OutCubic }
        NumberAnimation { target: pageShift; property: "y"; from: 8; to: 0; duration: Theme.ms(150); easing.type: Easing.OutQuint }
    }

    // ===================================================================== left rail
    Rectangle {
        id: rail
        width: 76; height: parent.height
        color: Theme.voidc
        Column {
            y: 12; width: parent.width; spacing: 2
            RailKey { glyph: "home"; label: qsTr("Home"); on: store.section === "home"; onPick: store.go("home") }
            RailKey { glyph: "grid"; label: qsTr("Apps"); on: store.section === "apps"; onPick: store.go("apps") }
            RailKey { glyph: "gaming"; label: qsTr("Gaming"); on: store.section === "games"; onPick: store.go("games") }
            RailKey { glyph: "migrate"; label: qsTr("Windows"); on: store.section === "windows"; onPick: store.go("windows") }
            RailKey { glyph: "brush"; label: qsTr("Add-ons"); on: store.section === "addons"; onPick: store.go("addons") }
        }
        RailKey { anchors.bottom: parent.bottom; anchors.bottomMargin: 12; glyph: "layers"; label: qsTr("Library"); on: store.section === "library"
                  badge: store.working || store.queue.length > 0; onPick: { store.go("library"); System.library() } }
    }
    component RailKey: Item {
        id: rk
        property string glyph: ""
        property string label: ""
        property bool on: false
        property bool badge: false
        signal pick()
        width: 76; height: Math.min(60, Math.floor((rail.height - 36) / 6))
        Rectangle {
            anchors.fill: parent; anchors.margins: 6; radius: Theme.radiusControl
            color: rk.on ? Theme.surface : rkm.containsMouse ? Theme.alpha(Theme.primary, 0.05) : "transparent"
            Behavior on color { ColorAnimation { duration: Theme.fast } }
        }
        Rectangle { visible: rk.on; x: 6; anchors.verticalCenter: parent.verticalCenter; width: 2; height: 20; color: Theme.accentText }
        Column {
            anchors.centerIn: parent; spacing: rk.height < 44 ? 1 : 5
            LineIcon { anchors.horizontalCenter: parent.horizontalCenter; name: rk.glyph; size: rk.height < 44 ? 14 : 20; color: rk.on ? Theme.accentText : rkm.containsMouse ? Theme.primary : Theme.silver }
            Text { anchors.horizontalCenter: parent.horizontalCenter; text: rk.label; font.family: Theme.ui; font.pixelSize: 10
                   font.weight: rk.on ? Font.DemiBold : Font.Normal; color: rk.on ? Theme.primary : Theme.muted }
        }
        Rectangle { visible: rk.badge; anchors { right: parent.right; top: parent.top; margins: 14 } width: 7; height: 7; radius: Theme.r(4); color: Theme.accentText }
        MouseArea { id: rkm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: rk.pick() }
    }

    // ===================================================================== top bar (search)
    Item {
        id: top
        anchors { left: rail.right; right: parent.right; top: parent.top }
        height: 60
        Row {
            x: 8; anchors.verticalCenter: parent.verticalCenter; spacing: 10
            Rectangle { visible: store.section === "app" || store.section === "search"; width: 32; height: 32; radius: Theme.radiusControl; anchors.verticalCenter: parent.verticalCenter
                        color: bk.containsMouse ? Theme.surface : "transparent"
                        LineIcon { anchors.centerIn: parent; name: "left"; size: 16; color: Theme.primary }
                        MouseArea { id: bk; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.go(store.section === "app" ? store.detailBack : store.backTo) } }
            LineIcon { visible: top.width >= 540; name: "apphub"; size: 18; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
            Text { visible: top.width >= 540; text: qsTr("Store"); font.family: Theme.display; font.pixelSize: 15; font.weight: Font.Medium; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter }
        }
        Rectangle {
            anchors.centerIn: parent
            width: Math.min(640, parent.width - (parent.width < 540 ? 100 : 280)); height: 36; radius: Theme.radiusControl
            color: Theme.surface; border.width: 1; border.color: sq.activeFocus ? Theme.accentText : Theme.lineStrong
            Behavior on border.color { ColorAnimation { duration: Theme.fast } }
            LineIcon { x: 12; anchors.verticalCenter: parent.verticalCenter; name: "search"; size: 16; color: Theme.muted }
            TextInput {
                id: sq
                anchors { fill: parent; leftMargin: 38; rightMargin: 12 }
                verticalAlignment: TextInput.AlignVCenter; clip: true
                color: Theme.primary; font.family: Theme.ui; font.pixelSize: 14; selectByMouse: true; selectionColor: Theme.accent
                onAccepted: store.search(text)
                Text { visible: !sq.text; width: parent.width; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter; text: qsTr("Search apps, games and add-ons"); color: Theme.muted; font: sq.font }
            }
        }
    }

    // ===================================================================== status banner
    // Installing / waiting / done / failed / no internet: one clear line under the search bar.
    Rectangle {
        id: banner
        readonly property string mode: store.working ? "busy" : store.queue.length ? "wait"
                                       : store.lastResult ? (store.lastError ? "error" : "done") : store.offline ? "offline" : ""
        anchors { left: rail.right; right: parent.right; top: top.bottom }
        height: mode ? 44 : 0
        visible: mode !== ""
        color: mode === "error" || mode === "offline" ? Theme.alpha(Theme.warn, 0.12) : mode === "done" ? Theme.alpha(Theme.ok, 0.10) : Theme.accentSoft
        clip: true
        Rectangle { width: 2; height: parent.height; color: banner.mode === "error" || banner.mode === "offline" ? Theme.warn : banner.mode === "done" ? Theme.ok : Theme.accentText }
        Rectangle {          // moving bar while something installs
            visible: banner.mode === "busy"
            width: parent.width * 0.25; height: 2; y: parent.height - 2; color: Theme.accentText
            SequentialAnimation on x { running: banner.mode === "busy"; loops: Animation.Infinite
                NumberAnimation { from: -banner.width * 0.25; to: banner.width; duration: 1400 } }
        }
        LineIcon {
            id: bannerIcon
            x: 20; anchors.verticalCenter: parent.verticalCenter; size: 16
            name: banner.mode === "busy" ? "download" : banner.mode === "wait" ? "clock" : banner.mode === "done" ? "check" : "warn"
            color: banner.mode === "error" || banner.mode === "offline" ? Theme.warn : banner.mode === "done" ? Theme.ok : Theme.accentText
        }
        Text {
            anchors { left: bannerIcon.right; leftMargin: 12; right: bannerKeys.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
            elide: Text.ElideRight
            font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
            text: banner.mode === "busy" ? (System.stage || qsTr("Installing…")) + qsTr(" · the first app takes longer")
                + (store.queue.length ? qsTr(" · %n more waiting", "", store.queue.length) : "")
                : banner.mode === "wait" ? qsTr("Starting soon…")
                : banner.mode === "offline" ? qsTr("No internet. Connect to see the Store.")
                : store.lastResult
        }
        Row {
            id: bannerKeys
            anchors { right: parent.right; rightMargin: 16; verticalCenter: parent.verticalCenter }
            spacing: 8
            PillButton { visible: banner.mode === "offline"; text: qsTr("Wi-Fi"); onClicked: store.controlPage("network") }
            PillButton { visible: banner.mode === "offline"; text: qsTr("Try again"); primary: true; onClicked: store.retryAll() }
            PillButton { visible: banner.mode === "done" || banner.mode === "error"; text: qsTr("OK"); onClicked: store.lastResult = "" }
        }
    }

    // ===================================================================== content
    Rectangle {
        anchors { left: rail.right; right: parent.right; top: banner.bottom; bottom: parent.bottom }
        color: Theme.surface
        radius: Theme.r(10)
        Rectangle { anchors { left: parent.left; right: parent.right; top: parent.top } height: 1; color: Theme.line }
        Rectangle { anchors { left: parent.left; top: parent.top; bottom: parent.bottom } width: 1; color: Theme.line }
        Flickable {
            id: content
            anchors.fill: parent
            contentHeight: page.height + 64
            readonly property bool catalog: ["home", "apps", "games", "addons"].includes(store.section)
            readonly property int gutter: width < 700 ? 12 : 32
            contentWidth: Math.max(catalog ? 264 : 792, width)
            onContentWidthChanged: contentX = Math.max(0, Math.min(contentX, contentWidth - width))
            ScrollBar.horizontal: RivenScrollBar { }
            clip: true
            boundsBehavior: Flickable.StopAtBounds
            ScrollBar.vertical: RivenScrollBar { }
            Column {
                id: page
                // capped and centred so rows of apps stay a sensible size on an ultrawide screen
                width: Math.min(content.contentWidth - 2 * content.gutter, 1640)
                x: Math.round((content.contentWidth - width) / 2); y: content.gutter; spacing: width < 560 ? 20 : 32
                transform: Translate { id: pageShift }

                Loader { active: store.opened && store.section === "home"; visible: active; width: page.width; sourceComponent: homeC }
                Loader { active: store.opened && store.section === "apps"; visible: active; width: page.width; sourceComponent: appsC }
                Loader { active: store.opened && store.section === "games"; visible: active; width: page.width; sourceComponent: gamesC }
                Loader { active: store.opened && store.section === "windows"; visible: active; width: page.width; sourceComponent: windowsC }
                Loader { active: store.opened && store.section === "addons"; visible: active; width: page.width; sourceComponent: addonsC }
                Loader { active: store.opened && store.section === "library"; visible: active; width: page.width; sourceComponent: libraryC }
                Loader { active: store.opened && store.section === "search"; visible: active; width: page.width; sourceComponent: searchC }
                AppDetail { id: detail; visible: store.section === "app"; width: page.width }
            }
        }
    }

    Component {
        id: homeC
        Column {
            spacing: 36
            Component.onCompleted: { store.fetch("collection/popular?page=1&per_page=24"); store.fetch("collection/trending?page=1&per_page=24"); store.fetch("collection/category/game?page=1&per_page=24") }
            // hero banner
            Rectangle {
                id: hero
                readonly property var f: store.featured[store.heroIndex]
                readonly property bool compact: width < 620
                readonly property int inset: compact ? 16 : 48
                width: parent.width; height: Math.max(compact ? 252 : 320, heroText.implicitHeight + 84); radius: Theme.radiusCard; clip: true
                border.width: 1; border.color: Theme.lineStrong
                gradient: Gradient {
                    orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: hero.f.c }
                    GradientStop { position: 0.75; color: Theme.voidc }
                }
                // soft accent glow behind the app icon (static, drawn once)
                Shape {
                    anchors.fill: parent
                    ShapePath {
                        strokeWidth: -1
                        fillGradient: RadialGradient {
                            centerX: hero.width - 220; centerY: hero.height / 2; centerRadius: 320
                            focalX: centerX; focalY: centerY
                            GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.42) }
                            GradientStop { position: 1; color: "transparent" }
                        }
                        PathRectangle { width: hero.width; height: hero.height }
                    }
                }
                Column {
                    id: heroText
                    transform: Translate { id: heroSlide }
                    x: hero.inset; anchors.verticalCenter: parent.verticalCenter
                    width: hero.compact ? parent.width - 2 * hero.inset : Math.min(560, parent.width * 0.5); spacing: 12
                    Text { text: qsTr("FEATURED"); font.family: Theme.ui; font.pixelSize: 11; font.letterSpacing: 1.6; font.weight: Font.DemiBold; color: Theme.accentText }
                    Text { width: parent.width; elide: Text.ElideRight; text: hero.f.n; font.family: Theme.display; font.pixelSize: hero.compact ? 28 : 44; font.weight: Font.Medium; color: "white" }
                    Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; text: hero.f.t; font.family: Theme.ui; font.pixelSize: 15; lineHeight: 1.2; color: Qt.rgba(1, 1, 1, 0.82) }
                    Flow {
                        width: parent.width; spacing: 10; topPadding: 10
                        GetButton { appId: hero.f.id; big: true }
                        PillButton { height: 38; text: qsTr("See details"); onClicked: store.openApp(hero.f.id) }
                    }
                }
                RemoteIcon { id: heroIcon; visible: !hero.compact; anchors { right: parent.right; rightMargin: Math.min(140, hero.width * 0.12); verticalCenter: parent.verticalCenter } src: "https://dl.flathub.org/media/icons/128x128/" + hero.f.id + ".png"; fallback: hero.f.id; size: 160 }
                // the text and icon slide in when the featured app changes
                onFChanged: heroIn.restart()
                ParallelAnimation {
                    id: heroIn
                    NumberAnimation { target: heroText; property: "opacity"; from: 0; to: 1; duration: Theme.ms(200); easing.type: Easing.OutCubic }
                    NumberAnimation { target: heroSlide; property: "x"; from: 12; to: 0; duration: Theme.enterPanel; easing.type: Easing.OutQuint }
                    NumberAnimation { target: heroIcon; property: "opacity"; from: 0; to: 1; duration: Theme.ms(200); easing.type: Easing.OutCubic }
                }
                Row {
                    anchors { left: parent.left; leftMargin: hero.inset; bottom: parent.bottom; bottomMargin: 22 } spacing: 8
                    Repeater { model: store.featured.length
                        Rectangle { required property int index; width: index === store.heroIndex ? 22 : 8; height: 3; radius: Theme.r(2)
                                    color: index === store.heroIndex ? "white" : Qt.rgba(1, 1, 1, 0.32)
                                    MouseArea { anchors.fill: parent; anchors.margins: -8; cursorShape: Qt.PointingHandCursor; onClicked: store.heroIndex = parent.index } } }
                }
            }
            AppRow { title: qsTr("Top free apps"); path: "collection/popular?page=1&per_page=24"; more: "apps" }
            WinRow { }
            AppRow { title: qsTr("Trending"); path: "collection/trending?page=1&per_page=24" }
            AppRow { title: qsTr("Top free games"); path: "collection/category/game?page=1&per_page=24"; more: "games" }
            AddonRow { }
        }
    }
    Component {
        id: appsC
        Column {
            spacing: 20
            SectionHead { title: qsTr("Apps"); sub: qsTr("Free apps from Flathub. Each one runs in a sandbox.") }
            Flow {
                width: parent.width; spacing: 8
                Repeater { model: store.cats
                    PillButton { required property var modelData; text: modelData[1]; selected: store.category === modelData[0]; onClicked: store.category = modelData[0] } }
            }
            AppGrid { path: "collection/category/" + store.category + "?page=1&per_page=48" }
        }
    }
    Component {
        id: gamesC
        Column {
            spacing: 20
            Item {
                width: parent.width; height: gh.height + (width < 540 ? gcBtn.height + 10 : 0)
                SectionHead { id: gh; width: parent.width < 540 ? parent.width : parent.width - gcBtn.width - 24; title: qsTr("Gaming"); sub: qsTr("Games and launchers. Windows games run through Proton.") }
                PillButton { id: gcBtn; maxWidth: Math.min(300, parent.width); x: parent.width < 540 ? 0 : parent.width - width; y: parent.width < 540 ? gh.height + 10 : (parent.height - height) / 2; text: qsTr("Gaming Center (Steam, Proton, performance)")
                             icon: ""; onClicked: store.controlPage("games") }
            }
            AppGrid { path: "collection/category/game?page=1&per_page=48" }
        }
    }
    Component {
        id: windowsC
        Column {
            spacing: 20
            SectionHead { title: qsTr("Windows apps"); sub: qsTr("Apps you know from Windows that also run on RIVEN.") }
            Flow {
                width: parent.width; spacing: 8
                PillButton { text: qsTr("All"); selected: store.winCategory === ""; onClicked: store.winCategory = "" }
                Repeater { model: store.winCats
                    PillButton { required property var modelData; text: modelData; selected: store.winCategory === modelData; onClicked: store.winCategory = modelData } }
            }
            WinGrid { apps: store.winShown.filter(a => !store.winCategory || a.category === store.winCategory) }
            Item { width: 1; height: 8 }
            SectionHead { title: qsTr("Only on Windows"); sub: qsTr("These have no Linux version. Here is what to use instead.") }
            Grid {
                id: ng
                width: parent.width; columns: Math.max(1, Math.floor((width + 12) / 380)); spacing: 12
                Repeater { model: store.notOnLinux.filter(e => !e.site)   // "site": has a Linux version on its maker's website (search only)
                    NotOnLinuxCard { required property var modelData; entry: modelData; width: (ng.width - (ng.columns - 1) * ng.spacing) / ng.columns } }
            }
        }
    }
    Component {
        id: searchC
        Column {
            id: sres
            spacing: 20
            SectionHead { title: qsTr("Results for “%1”").arg(store.query) }
            // Windows names first, from the Store's own lists (no internet needed): Windows-only apps with what
            // to use instead, then the Windows apps that also run here ("teams" finds Microsoft Teams).
            Repeater { model: store.notMatches(store.query)
                NotOnLinuxCard { required property var modelData; entry: modelData; width: sres.width } }
            readonly property var winHits: store.winMatches(store.query)
            WinGrid { visible: sres.winHits.length > 0; apps: sres.winHits }
            AppGrid {
                path: "search"; post: true
                showEmpty: !sres.winHits.length && !store.notMatches(store.query).length && !sres.local.length
                           && System.busy !== "store" && !store.searchLater
            }
            // Found on this PC's app lists (Debian; Flathub too when flathub.org cannot be reached): no internet needed.
            readonly property var local: ((System.data.store || {}).query || "") === store.query
                                         ? ((System.data.store || {}).results || []).filter(r => r.source === "debian" || store.isFailed("search")) : []
            Text { visible: parent.local.length > 0; text: qsTr("More apps"); font.family: Theme.display; font.pixelSize: 20; font.weight: Font.Medium; color: Theme.primary }
            Text { visible: System.busy === "store" && store.query; text: qsTr("Searching this PC…"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
            Rectangle {
                visible: parent.local.length > 0
                width: parent.width; height: localList.height + 8
                radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
                Column {
                    id: localList
                    x: 4; y: 4; width: parent.width - 8
                    Repeater {
                        model: sres.local
                        Rectangle {
                            required property var modelData
                            required property int index
                            width: parent.width; height: 60; radius: Theme.radiusControl; color: drm.containsMouse ? Theme.raised2 : "transparent"
                            MouseArea { id: drm; anchors.fill: parent; hoverEnabled: true }
                            AppIcon { id: dri; x: 12; anchors.verticalCenter: parent.verticalCenter; name: modelData.id; size: 32 }
                            Column {
                                anchors { left: dri.right; leftMargin: 14; right: drb.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                spacing: 2
                                Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.Medium; color: Theme.primary }
                                Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                                       text: (modelData.source === "flathub" ? "Flathub" : "Debian") + " · " + (modelData.summary || "") }
                            }
                            PillButton { id: drb; anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                         text: store.pending === modelData.id ? qsTr("Working…") : store.queued(modelData.id) ? qsTr("Waiting…")
                                               : modelData.installed ? qsTr("Remove") : qsTr("Get")
                                         primary: !modelData.installed; danger: !!modelData.installed
                                         enabled: store.pending !== modelData.id && !store.queued(modelData.id)
                                         onClicked: store.run(modelData.installed ? "remove" : "install", modelData.source, modelData.id) }
                            Rectangle { visible: index > 0; width: parent.width - 24; x: 12; height: 1; color: Theme.line }
                        }
                    }
                }
            }
        }
    }
    Component {
        id: addonsC
        Column {
            spacing: 20
            Component.onCompleted: if (!Addons.items.length) Addons.refresh()
            SectionHead { title: qsTr("Desktop add-ons"); sub: qsTr("Change how RIVEN looks and works. Every switch takes effect right away and can be switched back.") }
            Grid {
                id: ag
                width: parent.width; columns: Math.max(1, Math.floor((width + 12) / 340)); spacing: 12
                Repeater {
                    model: { Addons.items; return ["rounded-corners", "taskbar-liquid", "taskbar-clear", "taskbar-radius-27", "taskbar-autohide", "ffcss-rounded-tabs", "ffcss-pill-tabs",
                             "ffcss-accent-tab", "ffcss-round-urlbar", "ffcss-close-on-hover", "ffcss-compact-tabs", "kwin-wobblywindows", "kwin-magiclamp"]
                             .map(id => id === "rounded-corners" ? { id: id, name: qsTr("Rounded corners"), description: qsTr("Round the corners of the dock, menus, cards and widgets (RIVEN is square by default)."), local: true }
                                  : Addons.items.find(i => i.id === id)).filter(i => !!i) }
                    AddonCard { required property var modelData; item: modelData; width: (ag.width - (ag.columns - 1) * ag.spacing) / ag.columns }
                }
            }
            Text { visible: Addons.loading && !Addons.items.length; text: qsTr("Loading add-ons…"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
            PillButton { text: (Addons.items.length ? qsTr("All %1 add-ons").arg(Addons.items.length) : qsTr("All add-ons")); onClicked: store.controlPage("addons") }
        }
    }
    Component {
        id: libraryC
        Column {
            spacing: 20
            Item {
                width: parent.width; height: lh.height
                SectionHead { id: lh; width: parent.width - libKeys.width - 24; title: qsTr("Library"); sub: qsTr("Apps you got from the Store. Updates come from the same place.") }
                Row {
                    id: libKeys
                    anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter; spacing: 8
                    PillButton { text: qsTr("Check"); enabled: System.busy === ""; onClicked: System.checkUpdates() }
                    PillButton { text: qsTr("Get updates"); primary: true; enabled: System.busy === ""; onClicked: System.applyUpdates() }
                }
            }
            // empty / looking
            Rectangle {
                visible: !((System.data.library || {}).apps || []).length
                width: parent.width; height: 160; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
                Column {
                    anchors.centerIn: parent; width: Math.min(parent.width - 48, 520); spacing: 10
                    LineIcon { anchors.horizontalCenter: parent.horizontalCenter; name: System.busy === "library" ? "refresh" : "layers"; size: 28; color: Theme.muted }
                    Text { width: parent.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.Wrap
                           text: System.busy === "library" ? qsTr("Looking…") : qsTr("Apps you get from the Store appear here. The apps that come with RIVEN are updated with the system.")
                           font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver }
                }
            }
            Rectangle {
                visible: ((System.data.library || {}).apps || []).length > 0
                width: parent.width; height: libList.height + 8
                radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
                Column {
                    id: libList
                    x: 4; y: 4; width: parent.width - 8
                    Repeater {
                        model: (System.data.library || {}).apps || []
                        Rectangle {
                            required property var modelData
                            required property int index
                            width: parent.width; height: 68; radius: Theme.radiusControl; color: lm.containsMouse ? Theme.raised2 : "transparent"
                            MouseArea { id: lm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.openApp(modelData.id) }
                            AppIcon { id: li; x: 14; anchors.verticalCenter: parent.verticalCenter; name: modelData.id; size: 40 }
                            Column {
                                anchors { left: li.right; leftMargin: 16; right: lb.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                spacing: 2
                                Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.Medium; color: Theme.primary }
                                Text { width: parent.width; elide: Text.ElideRight; text: (modelData.version ? qsTr("Version %1").arg(modelData.version) + " · " : "") + modelData.id
                                       font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                            }
                            Row {
                                id: lb; anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter } spacing: 8
                                PillButton { text: store.pending === modelData.id ? qsTr("Removing…") : qsTr("Remove"); danger: true; enabled: !store.working && !store.queued(modelData.id); onClicked: store.remove(modelData.id) }
                                PillButton { text: qsTr("Open"); primary: true; onClicked: store.launch(modelData.id) }
                            }
                            Rectangle { visible: index > 0; width: parent.width - 28; x: 14; height: 1; color: Theme.line }
                        }
                    }
                }
            }
            // Store-catalog apps that come with RIVEN (VLC, Snipping Tool = Flameshot, the Picsart web app):
            // installed with the system and updated with it.
            Text { visible: store.builtIns.length > 0; text: qsTr("Comes with RIVEN"); font.family: Theme.display; font.pixelSize: 20; font.weight: Font.Medium; color: Theme.primary }
            Rectangle {
                visible: store.builtIns.length > 0
                width: parent.width; height: biList.height + 8
                radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
                Column {
                    id: biList
                    x: 4; y: 4; width: parent.width - 8
                    Repeater {
                        model: store.builtIns
                        Rectangle {
                            required property var modelData
                            required property int index
                            width: parent.width; height: 60; radius: Theme.radiusControl; color: bim.containsMouse ? Theme.raised2 : "transparent"
                            MouseArea { id: bim; anchors.fill: parent; hoverEnabled: true }
                            AppIcon { id: bii; x: 14; anchors.verticalCenter: parent.verticalCenter; name: modelData.icon; size: 32 }
                            Column {
                                anchors { left: bii.right; leftMargin: 16; right: bib.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                spacing: 2
                                Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.Medium; color: Theme.primary }
                                Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12
                                       color: modelData.sends ? Theme.warn : Theme.muted
                                       text: modelData.sends ? qsTr("This app sends data to its maker.") : qsTr("Updated with the system") }
                            }
                            PillButton { id: bib; anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                                         text: qsTr("Open"); primary: true; onClicked: store.launch(modelData.id) }
                            Rectangle { visible: index > 0; width: parent.width - 28; x: 14; height: 1; color: Theme.line }
                        }
                    }
                }
            }
        }
    }

    // ===================================================================== building blocks
    component SectionHead: Column {
        property string title: ""
        property string sub: ""
        width: parent ? parent.width : 600
        spacing: 6
        Text { width: parent.width; elide: Text.ElideRight; text: parent.title; font.family: Theme.display; font.pixelSize: 28; font.weight: Font.Medium; color: Theme.primary }
        Text { visible: parent.sub.length > 0; width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
               text: parent.sub; font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver }
    }
    component GetButton: Rectangle {
        id: gb
        property string appId: ""
        property string source: "flathub"   // "debian": installed through apt (the library lists Flathub apps only)
        property bool big: false
        property string launchId: ""        // comes with RIVEN ("app" in the catalog): opened, not installed
        readonly property bool builtIn: { Apps.count; return !!launchId && !!Apps.entry(launchId + ".desktop").appId }
        readonly property bool have: !!store.installed[appId] || builtIn
        readonly property bool busyHere: store.working && store.pending === appId
        readonly property bool waiting: store.queued(appId)
        width: Math.max(big ? 128 : 84, gbt.implicitWidth + 32); height: big ? 38 : 32
        radius: Theme.radiusControl
        opacity: gb.busyHere || gb.waiting ? 0.75 : 1
        color: have ? (gbm.containsMouse ? Theme.graphite : Theme.raised2) : (gbm.containsMouse ? Qt.lighter(Theme.accent, 1.12) : Theme.accent)
        border.width: have ? 1 : 0; border.color: Theme.lineStrong
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        transform: Translate { y: gbm.pressed ? 1 : 0 }
        Text { id: gbt; anchors.centerIn: parent; text: gb.busyHere ? (gb.have ? qsTr("Removing…") : qsTr("Installing…")) : gb.waiting ? qsTr("Waiting…") : gb.have ? qsTr("Open") : qsTr("Get")
               font.family: Theme.ui; font.pixelSize: gb.big ? 14 : 13; font.weight: Font.DemiBold; color: gb.have ? Theme.primary : Theme.accentInk }
        MouseArea { id: gbm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; enabled: !gb.busyHere && !gb.waiting
                    onClicked: gb.have ? store.launch(gb.builtIn ? gb.launchId : gb.appId) : gb.source === "debian" ? store.run("install", "debian", gb.appId) : store.get(gb.appId) }
    }
    component RemoteIcon: Item {
        id: ri
        property string src: ""
        property string fallback: ""
        property int size: 64
        width: size; height: size
        Image { id: rimg; anchors.fill: parent; source: ri.src; asynchronous: true; cache: true; fillMode: Image.PreserveAspectFit
                sourceSize: Qt.size(ri.size * 2, ri.size * 2); smooth: true; mipmap: true
                opacity: status === Image.Ready ? 1 : 0; Behavior on opacity { NumberAnimation { duration: Theme.base } } }
        AppIcon { anchors.fill: parent; visible: rimg.status !== Image.Ready; name: ri.fallback; size: ri.size }
    }
    component AppTile: Rectangle {
        id: at
        property var app
        width: 208; height: 248
        radius: Theme.radiusCard
        color: atm.containsMouse ? Theme.raised2 : Theme.raised
        border.width: 1; border.color: atm.containsMouse ? Theme.alpha(Theme.accentText, 0.45) : Theme.line
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        // hover lifts the tile 2 px (transform only)
        transform: Translate { y: atm.containsMouse ? -2 : 0; Behavior on y { NumberAnimation { duration: Theme.base; easing.type: Easing.OutCubic } } }
        MouseArea { id: atm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.openApp(at.app.app_id) }
        WinBadge { visible: store.onWindows(at.app.app_id); anchors { right: parent.right; top: parent.top; margins: 14 } }
        Column {
            x: 18; y: 20; width: parent.width - 36; spacing: 6
            RemoteIcon { src: at.app.icon || ""; fallback: at.app.app_id; size: 64 }
            Item { width: 1; height: 8 }
            Text { width: parent.width; elide: Text.ElideRight; text: at.app.name; font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: Theme.primary }
            Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 2; wrapMode: Text.Wrap; height: 34
                   text: at.app.summary || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            Text { width: parent.width; elide: Text.ElideRight; text: store.installs(at.app.installs_last_month ? at.app.installs_last_month : 0).replace(qsTr("installs"), qsTr("this month"))
                   font.family: Theme.mono; font.pixelSize: 11; color: Theme.silver; visible: !!at.app.installs_last_month }
        }
        GetButton { id: atGet; anchors { left: parent.left; leftMargin: 18; bottom: parent.bottom; bottomMargin: 18 } appId: at.app.app_id }
        Row {
            anchors { right: parent.right; rightMargin: 18; verticalCenter: atGet.verticalCenter }
            // hidden while "Installing…" makes the button wide, so the two never overlap
            visible: !!at.app.verification_verified && atGet.x + atGet.width + 12 + width <= at.width - 18; spacing: 4
            LineIcon { name: "check"; size: 12; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
            Text { text: qsTr("Verified"); font.family: Theme.ui; font.pixelSize: 11; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
        }
    }
    // "Also on Windows": the app is one people know from Windows (it is in the Windows apps list).
    component WinBadge: Rectangle {
        width: wbt.implicitWidth + 12; height: 20; radius: Theme.r(3)
        color: Theme.alpha(Theme.accent, 0.14); border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.35)
        Text { id: wbt; anchors.centerIn: parent; text: qsTr("Also on Windows"); font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.Medium; color: Theme.accentText }
    }
    // A Windows apps list entry: the name people know from Windows, Flathub's icon, Get / Open.
    component WinTile: Rectangle {
        id: wt
        property var app
        readonly property bool flat: app.source === "flathub"
        width: 208; height: 248
        radius: Theme.radiusCard
        color: wtm.containsMouse && wt.flat ? Theme.raised2 : Theme.raised
        border.width: 1; border.color: wtm.containsMouse && wt.flat ? Theme.alpha(Theme.accentText, 0.45) : Theme.line
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        transform: Translate { y: wtm.containsMouse && wt.flat ? -2 : 0; Behavior on y { NumberAnimation { duration: Theme.base; easing.type: Easing.OutCubic } } }
        MouseArea { id: wtm; anchors.fill: parent; hoverEnabled: true; cursorShape: wt.flat ? Qt.PointingHandCursor : Qt.ArrowCursor; onClicked: if (wt.flat) store.openApp(wt.app.id) }
        WinBadge { visible: !wt.app.linuxOnly; anchors { right: parent.right; top: parent.top; margins: 14 } }
        Column {
            x: 18; y: 20; width: parent.width - 36; spacing: 6
            RemoteIcon { src: wt.flat ? store.flathubIcon(wt.app.id) : ""; size: 64
                         fallback: { Apps.count; return wt.app.app ? (Apps.entry(wt.app.app + ".desktop").iconName || wt.app.id) : wt.app.id } }
            Item { width: 1; height: 8 }
            Text { width: parent.width; elide: Text.ElideRight; text: wt.app.windows; font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: Theme.primary }
            Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: [wt.app.category, wt.app.unofficial ? qsTr("Unofficial") : "", wt.flat ? "" : "Debian"].filter(s => !!s).join(" · ") }
        }
        GetButton { anchors { left: parent.left; leftMargin: 18; bottom: parent.bottom; bottomMargin: 18 } appId: wt.app.id; source: wt.app.source; launchId: wt.app.app || "" }
    }
    component WinGrid: Grid {
        id: wg
        property var apps: []
        width: parent ? parent.width : 800
        columns: Math.max(1, Math.floor((width + 12) / 220)); spacing: 12
        Repeater { model: wg.apps; WinTile { required property var modelData; app: modelData; width: (wg.width - (wg.columns - 1) * wg.spacing) / wg.columns } }
    }
    // Home row: a hand-picked part of the Windows apps list ("See all" opens the whole list).
    component WinRow: Column {
        id: wrow
        readonly property var apps: store.winPicks.map(id => store.winById[id]).filter(a => !!a && !store.gone[a.id])
        visible: apps.length > 0
        width: parent ? parent.width : 800; spacing: 14
        Item {
            width: parent.width; height: 32
            Text { width: parent.width - windowsLinks.width - 8; elide: Text.ElideRight; text: qsTr("Windows apps"); font.family: Theme.display; font.pixelSize: parent.width < 480 ? 16 : 21; font.weight: Font.Medium; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter }
            Row {
                id: windowsLinks
                anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter; spacing: 6
                Text { anchors.verticalCenter: parent.verticalCenter; rightPadding: 8
                       text: qsTr("See all"); font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.Medium; color: wsam.containsMouse ? Theme.primary : Theme.accentText
                       MouseArea { id: wsam; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.go("windows") } }
                ScrollKey { glyph: "left"; enabled: !wList.atXBeginning; onPick: wList.pageBy(-1) }
                ScrollKey { glyph: "right"; enabled: !wList.atXEnd; onPick: wList.pageBy(1) }
            }
        }
        ListView {
            id: wList
            width: parent.width; height: 254
            orientation: ListView.Horizontal; spacing: 12; clip: true
            topMargin: 4
            boundsBehavior: Flickable.StopAtBounds
            model: wrow.apps
            delegate: WinTile { required property var modelData; app: modelData }
            function pageBy(d) {
                wScroll.to = Math.max(originX, Math.min(originX + contentWidth - width, contentX + d * Math.max(1, Math.floor(width / 220)) * 220))
                wScroll.restart()
            }
            NumberAnimation { id: wScroll; target: wList; property: "contentX"; duration: Theme.ms(200); easing.type: Easing.OutCubic }
        }
    }
    // "Microsoft Office is not on Linux" + what to use instead (catalog apps open their page, RIVEN's own apps open).
    component NotOnLinuxCard: Rectangle {
        id: nc
        property var entry
        readonly property var picks: (entry["try"] || []).map(id => store.suggestion(id))
            .concat(entry.web ? [{ id: entry.web, name: String(entry.web).replace(/^https:\/\/(www\.)?/, "").split("/")[0], riven: false, source: "web", icon: "internet-web-browser" }] : [])
        height: ncCol.height + 36; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
        Column {
            id: ncCol
            x: 20; y: 18; width: parent.width - 40; spacing: 10
            Item {
                width: parent.width; height: 20
                LineIcon { id: ncIcon; anchors.verticalCenter: parent.verticalCenter; name: "info"; size: 16; color: Theme.muted }
                Text { anchors { left: ncIcon.right; leftMargin: 10; right: parent.right; verticalCenter: parent.verticalCenter } elide: Text.ElideRight
                       text: (nc.entry.site ? qsTr("%1: Linux version on its website") : qsTr("%1 is not on Linux")).arg(nc.entry.windows); font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: Theme.primary }
            }
            Text { visible: !!nc.entry.note; width: parent.width; wrapMode: Text.Wrap; text: nc.entry.note || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            // PRIVACY_CHARTER: the web app sends what you do in it to its maker (Picsart)
            Text { visible: !!nc.entry.sendsData; width: parent.width; wrapMode: Text.Wrap; text: qsTr("This app sends data to its maker.")
                   font.family: Theme.ui; font.pixelSize: 12; color: Theme.warn }
            Text { visible: nc.picks.length === 0 && !nc.entry.note; text: qsTr("Nothing close to it yet."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
            Flow {
                visible: nc.picks.length > 0
                width: parent.width; spacing: 8
                Text { height: 34; verticalAlignment: Text.AlignVCenter; text: qsTr("Try"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                Repeater { model: nc.picks; SuggestChip { required property var modelData; s: modelData } }
            }
        }
    }
    component SuggestChip: Rectangle {
        id: sc
        property var s
        width: Math.min(scRow.implicitWidth + 24, 320); height: 34; radius: Theme.radiusControl
        color: scm.containsMouse ? Theme.raised2 : Theme.surface; border.width: 1; border.color: scm.containsMouse ? Theme.alpha(Theme.accentText, 0.45) : Theme.lineStrong
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        Row {
            id: scRow
            x: 12; anchors.verticalCenter: parent.verticalCenter; spacing: 8
            RemoteIcon { anchors.verticalCenter: parent.verticalCenter; src: !sc.s.riven && sc.s.source === "flathub" ? store.flathubIcon(sc.s.id) : ""; fallback: sc.s.icon; size: 20 }
            Text { anchors.verticalCenter: parent.verticalCenter; width: Math.min(implicitWidth, 200); elide: Text.ElideRight
                   text: sc.s.name; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.Medium; color: Theme.primary }
            Text { visible: sc.s.riven || !!sc.s.launch; anchors.verticalCenter: parent.verticalCenter; text: qsTr("comes with RIVEN"); font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }
        }
        MouseArea { id: scm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.pickSuggestion(sc.s) }
    }
    // Grey placeholder tiles while a list loads (static: nothing animates while waiting).
    component SkeletonTile: Rectangle {
        width: 208; height: 248; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
        Column {
            x: 18; y: 20; spacing: 10
            Rectangle { width: 64; height: 64; radius: Theme.radiusControl; color: Theme.raised2 }
            Item { width: 1; height: 4 }
            Rectangle { width: 120; height: 12; color: Theme.raised2 }
            Rectangle { width: 150; height: 9; color: Theme.alpha(Theme.primary, 0.05) }
            Rectangle { width: 96; height: 9; color: Theme.alpha(Theme.primary, 0.05) }
        }
        Rectangle { x: 18; anchors { bottom: parent.bottom; bottomMargin: 18 } width: 84; height: 32; radius: Theme.radiusControl; color: Theme.raised2 }
    }
    component Notice: Row {
        id: nt
        property string text: ""
        property bool warn: false
        // never wider than the column it sits in: long notes are cut off with "…"
        property real maxWidth: parent ? parent.width : 600
        spacing: 10
        LineIcon { name: nt.warn ? "warn" : "info"; size: 16; color: nt.warn ? Theme.warn : Theme.muted; anchors.verticalCenter: parent.verticalCenter }
        Text { width: Math.max(0, Math.min(implicitWidth, nt.maxWidth - 26)); elide: Text.ElideRight
               text: nt.text; font.family: Theme.ui; font.pixelSize: 13; color: nt.warn ? Theme.warn : Theme.muted; anchors.verticalCenter: parent.verticalCenter }
    }
    component AppRow: Column {
        id: arow
        property string title: ""
        property string path: ""
        property string more: ""            // section opened by "See all" ("" = none)
        width: parent ? parent.width : 800; spacing: 14
        readonly property bool loading: !store.isFailed(arow.path) && !store.hits(arow.path).length
        Item {
            width: parent.width; height: 32
            Text { width: parent.width - appLinks.width - 8; elide: Text.ElideRight; text: arow.title; font.family: Theme.display; font.pixelSize: parent.width < 480 ? 16 : 21; font.weight: Font.Medium; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter }
            Row {
                id: appLinks
                anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter; spacing: 6
                Text { visible: arow.more.length > 0; anchors.verticalCenter: parent.verticalCenter; rightPadding: 8
                       text: qsTr("See all"); font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.Medium; color: sam.containsMouse ? Theme.primary : Theme.accentText
                       MouseArea { id: sam; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.go(arow.more) } }
                ScrollKey { glyph: "left"; enabled: !rowList.atXBeginning; onPick: rowList.pageBy(-1) }
                ScrollKey { glyph: "right"; enabled: !rowList.atXEnd; onPick: rowList.pageBy(1) }
            }
        }
        Notice { visible: store.isFailed(arow.path); warn: true; text: qsTr("Can't reach Flathub right now (offline?).") }
        Row {
            visible: arow.loading; spacing: 12; height: 248; width: parent.width; clip: true
            Repeater { model: 8; SkeletonTile { } }
        }
        ListView {
            id: rowList
            visible: !arow.loading && count > 0
            width: parent.width; height: 254
            orientation: ListView.Horizontal; spacing: 12; clip: true
            topMargin: 4
            boundsBehavior: Flickable.StopAtBounds
            model: store.hits(arow.path)
            delegate: AppTile { required property var modelData; app: modelData }
            // arrow keys page the row smoothly (contentX only; no relayout)
            function pageBy(d) {
                rowScroll.to = Math.max(originX, Math.min(originX + contentWidth - width, contentX + d * Math.max(1, Math.floor(width / 220)) * 220))
                rowScroll.restart()
            }
            NumberAnimation { id: rowScroll; target: rowList; property: "contentX"; duration: Theme.ms(200); easing.type: Easing.OutCubic }
        }
    }
    component ScrollKey: Rectangle {
        id: sk
        property string glyph: ""
        signal pick()
        width: 30; height: 30; radius: Theme.radiusControl
        color: skm.containsMouse && sk.enabled ? Theme.raised2 : "transparent"
        border.width: 1; border.color: Theme.line
        opacity: enabled ? 1 : 0.35
        LineIcon { anchors.centerIn: parent; name: sk.glyph; size: 14; color: Theme.primary }
        MouseArea { id: skm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: sk.pick() }
    }
    component AppGrid: Column {
        id: ag2
        property string path: ""
        property bool post: false
        property bool showEmpty: true
        width: parent ? parent.width : 800; spacing: 14
        Component.onCompleted: if (!post) store.fetch(path)
        onPathChanged: if (!post) store.fetch(path)
        readonly property bool loading: !store.isFailed(ag2.path) && !store.lists[store.api + ag2.path]
        readonly property int columns: Math.max(1, Math.floor((width + 12) / 220))
        readonly property real tileW: (width - (columns - 1) * 12) / columns
        Notice { visible: store.isFailed(ag2.path); warn: true; text: qsTr("Can't reach Flathub right now (offline?).") }
        Notice { visible: ag2.showEmpty && !store.isFailed(ag2.path) && !!store.lists[store.api + ag2.path] && !store.hits(ag2.path).length; text: qsTr("Nothing found.") }
        Grid {
            visible: ag2.loading
            width: parent.width; columns: ag2.columns; spacing: 12
            Repeater { model: ag2.columns * 2; SkeletonTile { width: ag2.tileW } }
        }
        Grid {
            id: gg
            width: parent.width; columns: ag2.columns; spacing: 12
            Repeater {
                model: store.hits(ag2.path)
                AppTile { required property var modelData; app: modelData; width: ag2.tileW }
            }
        }
    }
    component AddonRow: Column {
        id: arow2
        width: parent ? parent.width : 800; spacing: 14
        Component.onCompleted: if (!Addons.items.length) Addons.refresh()
        readonly property var cards: { Addons.items; return ["taskbar-liquid", "ffcss-rounded-tabs", "kwin-wobblywindows"].map(id => Addons.items.find(i => i.id === id)).filter(i => !!i) }
        visible: cards.length > 0
        Item {
            width: parent.width; height: 32
            Text { width: parent.width - addonLink.width - 8; elide: Text.ElideRight; text: qsTr("Make your desktop yours"); font.family: Theme.display; font.pixelSize: parent.width < 480 ? 16 : 21; font.weight: Font.Medium; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter }
            Text { id: addonLink; anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter; text: qsTr("See all"); font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.Medium
                   color: adm.containsMouse ? Theme.primary : Theme.accentText
                   MouseArea { id: adm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: store.go("addons") } }
        }
        Grid {
            id: arg
            width: parent.width; columns: Math.max(1, Math.min(3, Math.floor((width + 12) / 320))); spacing: 12
            Repeater {
                model: arow2.cards
                AddonCard { required property var modelData; item: modelData; width: (arg.width - (arg.columns - 1) * arg.spacing) / arg.columns }
            }
        }
    }
    component AddonCard: Rectangle {
        id: ac
        property var item
        readonly property bool on: item.local ? !!Settings.values.roundedCorners : !!item.on
        height: 96; radius: Theme.radiusCard
        color: acm.containsMouse ? Theme.raised2 : Theme.raised
        border.width: 1; border.color: on ? Theme.alpha(Theme.accentText, 0.6) : Theme.line
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        MouseArea { id: acm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: acs.toggled() }
        Column {
            x: 20; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 96; spacing: 4
            Text { width: parent.width; elide: Text.ElideRight; text: ac.item.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold; color: Theme.primary }
            Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; text: ac.item.description || ac.item.desc || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
        }
        SwitchControl { id: acs; anchors { right: parent.right; rightMargin: 20; verticalCenter: parent.verticalCenter } checked: ac.on
                        onToggled: ac.item.local ? Settings.set("roundedCorners", !Settings.values.roundedCorners) : Addons.set(ac.item.id, !ac.item.on) }
    }

    // ===================================================================== an app's page
    component AppDetail: Column {
        id: d
        property var info: null
        property int total: 0
        property bool failed: false
        readonly property var win: store.winById[store.appId] || null   // its Windows apps list entry, if any
        spacing: 28
        property int revision: 0
        property var request: null
        Timer {
            id: detailTimeout
            interval: 15000
            onTriggered: {
                d.revision++
                d.failed = true
                if (d.request) d.request.abort()
                d.request = null
            }
        }
        function load(id) {
            const current = ++revision
            if (request) request.abort()
            info = null; total = 0; failed = false
            const x = new XMLHttpRequest()
            request = x
            detailTimeout.restart()
            x.onreadystatechange = () => {
                if (current !== d.revision || x.readyState !== XMLHttpRequest.DONE) return
                detailTimeout.stop()
                d.request = null
                if (x.status === 200) { try { d.info = JSON.parse(x.responseText); d.failed = !d.info } catch (e) { d.failed = true } return }
                d.failed = true
                // Flathub no longer has a listed app: hide it from the Windows apps list from now on.
                if (x.status === 404 && store.winById[id]) { const g = Object.assign({}, store.gone); g[id] = true; store.gone = g }
            }
            x.open("GET", store.api + "appstream/" + id); x.send()
            const y = new XMLHttpRequest()
            y.onreadystatechange = () => { if (current === d.revision && y.readyState === XMLHttpRequest.DONE && y.status === 200) { try { d.total = JSON.parse(y.responseText).installs_total || 0 } catch (e) { } } }
            y.open("GET", store.api + "stats/" + id); y.send()
        }
        function plain(html) {
            // source line breaks and indentation are not text: collapse them first, then the tags make the lines
            return (html || "").replace(/\s+/g, " ").replace(/<li>/g, "• ").replace(/<\/p>/g, "\n\n").replace(/<\/(li|ul|ol)>/g, "\n").replace(/<[^>]+>/g, "")
                .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'")
                .replace(/ *\n */g, "\n").replace(/\n\s*\n\s*\n+/g, "\n\n").trim()
        }
        Notice { visible: d.failed; warn: true; text: store.gone[store.appId] ? qsTr("This app is no longer on Flathub.") : qsTr("Can't load this app from Flathub right now (offline?).") }
        PillButton { visible: d.failed && !store.gone[store.appId]; text: qsTr("Try again"); onClicked: d.load(store.appId) }
        // loading: a placeholder header in the same place, so nothing jumps when the details arrive
        Rectangle {
            visible: !d.info && !d.failed
            width: parent.width; height: 176; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
            Rectangle { x: 32; anchors.verticalCenter: parent.verticalCenter; width: 112; height: 112; radius: Theme.radiusCard; color: Theme.raised2 }
            Column {
                x: 172; anchors.verticalCenter: parent.verticalCenter; spacing: 12
                Rectangle { width: 260; height: 22; color: Theme.raised2 }
                Rectangle { width: 160; height: 12; color: Theme.alpha(Theme.primary, 0.05) }
                Rectangle { width: 128; height: 38; radius: Theme.radiusControl; color: Theme.raised2 }
            }
        }
        // header: icon, name, maker, facts, Get / Open
        Rectangle {
            visible: !!d.info
            width: parent.width; height: Math.max(176, headCol.height + 56)
            radius: Theme.radiusCard; border.width: 1; border.color: Theme.line; clip: true
            gradient: Gradient {
                orientation: Gradient.Horizontal
                GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.16) }
                GradientStop { position: 0.6; color: Theme.raised }
            }
            RemoteIcon { id: headIcon; x: 32; anchors.verticalCenter: parent.verticalCenter; src: d.info ? (d.info.icon || "") : ""; fallback: store.appId; size: 112 }
            Column {
                id: headCol
                anchors { left: headIcon.right; leftMargin: 28; right: parent.right; rightMargin: 32; verticalCenter: parent.verticalCenter }
                spacing: 8
                Text { width: parent.width; elide: Text.ElideRight; text: d.info ? d.info.name : ""; font.family: Theme.display; font.pixelSize: 34; font.weight: Font.Medium; color: Theme.primary }
                Text { width: parent.width; elide: Text.ElideRight; text: d.info ? (d.info.developer_name || "") : ""; font.family: Theme.ui; font.pixelSize: 14; color: Theme.accentText }
                Text { width: parent.width; elide: Text.ElideRight
                       text: [d.total ? store.installs(d.total) : "", d.info && d.info.project_license ? d.info.project_license : "", qsTr("Free"), qsTr("Flathub · runs in a sandbox")].filter(s => !!s).join("  ·  ")
                       font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
                Text { width: Math.min(parent.width, 820); wrapMode: Text.Wrap; maximumLineCount: 3; elide: Text.ElideRight; text: d.info ? (d.info.summary || "") : ""; font.family: Theme.ui; font.pixelSize: 15; color: Theme.silver }
                // From the Windows apps list: known from Windows, unofficial builds, apps that collect data.
                Flow {
                    visible: !!d.win
                    width: parent.width; spacing: 10
                    WinBadge { visible: !!d.win && !d.win.linuxOnly }
                    Notice { visible: !!d.win && !!d.win.unofficial; height: 20; text: d.win ? qsTr("Unofficial: not published by the maker of %1.").arg(d.win.windows) : "" }
                    Notice { visible: !!d.win && !!d.win.sendsData; height: 20; text: qsTr("This app sends data to its maker.") }
                }
                Row {
                    spacing: 10; topPadding: 6
                    GetButton { appId: store.appId; big: true }
                    PillButton { visible: !!store.installed[store.appId]; height: 38; text: qsTr("Remove"); danger: true; enabled: !store.working && !store.queued(store.appId); onClicked: store.remove(store.appId) }
                }
            }
        }
        Text { visible: !!d.info && shots.count > 0; text: qsTr("Screenshots"); font.family: Theme.display; font.pixelSize: 21; font.weight: Font.Medium; color: Theme.primary }
        ListView {
            id: shots
            visible: !!d.info && count > 0
            width: parent.width; height: 320
            orientation: ListView.Horizontal; spacing: 12; clip: true; boundsBehavior: Flickable.StopAtBounds
            model: d.info && d.info.screenshots ? d.info.screenshots.slice(0, 8) : []
            delegate: Rectangle {
                required property var modelData
                readonly property var sz: modelData.sizes ? (modelData.sizes.find(s => Number(s.width) <= 1000 && Number(s.width) >= 600) || modelData.sizes[0]) : null
                width: sz ? Math.round(320 * Number(sz.width) / Math.max(1, Number(sz.height))) : 0; height: 320
                radius: Theme.radiusCard; color: Theme.raised; clip: true; border.width: 1; border.color: Theme.line
                Image { id: shotImg; anchors.fill: parent; anchors.margins: 1; source: parent.sz ? parent.sz.src : ""; asynchronous: true; fillMode: Image.PreserveAspectFit; sourceSize.height: 640
                        opacity: status === Image.Ready ? 1 : 0; Behavior on opacity { NumberAnimation { duration: Theme.base } } }
            }
            ScrollBar.horizontal: RivenScrollBar { }
        }
        // description on the left, facts on the right (stacked when the window is narrow)
        Flow {
            visible: !!d.info
            width: parent.width; spacing: 28
            readonly property bool wide: width >= 1100
            Column {
                width: parent.wide ? parent.width - 380 - 28 : parent.width
                spacing: 12
                Text { text: qsTr("Description"); font.family: Theme.display; font.pixelSize: 21; font.weight: Font.Medium; color: Theme.primary }
                Text { width: Math.min(parent.width, 900); wrapMode: Text.Wrap; text: d.info ? d.plain(d.info.description) : ""
                       font.family: Theme.ui; font.pixelSize: 14; lineHeight: 1.35; color: Theme.silver }
            }
            Rectangle {
                width: parent.wide ? 380 : parent.width; height: facts.height + 40
                radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
                Column {
                    id: facts
                    x: 20; y: 20; width: parent.width - 40; spacing: 0
                    Text { text: qsTr("Additional information"); font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: Theme.primary; bottomPadding: 8 }
                    Repeater {
                        model: d.info ? [[qsTr("Made by"), d.info.developer_name || "—"], [qsTr("Version"), d.info.releases && d.info.releases.length ? d.info.releases[0].version : "—"],
                                         [qsTr("Licence"), d.info.project_license || "—"], [qsTr("Website"), d.info.urls && d.info.urls.homepage ? d.info.urls.homepage : "—"],
                                         [qsTr("App ID"), store.appId], [qsTr("Comes from"), qsTr("Flathub (flathub.org), installed for your account")]] : []
                        Item {
                            required property var modelData
                            required property int index
                            width: facts.width; height: factCol.height + 20
                            Rectangle { visible: index > 0; width: parent.width; height: 1; color: Theme.line }
                            Column {
                                id: factCol
                                y: 10; width: parent.width; spacing: 2
                                Text { width: parent.width; text: modelData[0]; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                                Text { width: parent.width; elide: Text.ElideRight; wrapMode: Text.Wrap; maximumLineCount: 2; text: modelData[1]; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                            }
                        }
                    }
                }
            }
        }
    }
}
