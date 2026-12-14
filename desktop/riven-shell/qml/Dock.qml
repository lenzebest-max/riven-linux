import QtQuick
import QtQuick.Window
import Riven.Core
import Riven.UI

// The RIVEN Prime dock: two floating glass islands, as in the Prime design.
// [R · mode · pinned + running apps]  [now playing · workspaces · tray · clock]
// The surface is a full-width transparent strip; only the islands (and open menus)
// receive input, and an exclusive zone keeps maximised windows above them.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    color: "transparent"
    title: "RIVEN Dock"
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: barHeight + bottomMargin + headroom

    // Prime sizing: 54 px islands, 44 px keys. "Dock icon size" in Settings scales the whole thing.
    // Shrinks further when many apps would make the islands wider than the screen.
    readonly property real k: Math.min(Math.max(0.8, Math.min(1.35, (Number(Settings.values.dockIconSize) || 44) / 44)),
                                       (width - 24 - 16 - 18 - 10) / Math.max(1, dockRow.width + statusRow.width))
    readonly property int iconSize: Math.round(44 * k)
    readonly property int barHeight: Math.round(54 * k)
    readonly property int bottomMargin: 12
    // Room above the islands. The surface is the full screen width and every dock repaint redraws all of it,
    // so it stays small: the islands' shadow and the app tooltips (33 px above the island at k = 1). Things that
    // need more grow it only while they are shown, and it shrinks again after their close animation:
    // the dock menus (menuRoom), the mini player, and falling rain/snow from the dock weather add-on.
    readonly property int baseRoom: Math.max(40, Math.ceil(33 * k) + 7)
    property int menuRoom: 0                                   // set by openMenu() for the menu being opened
    readonly property int playerRoom: playerOpen || mini.visible ? mini.height + 12 + 20 : 0      // + its shadow
    readonly property int weatherRoom: weather.visible && (weather.raining || weather.snowing) ? 160 : 0   // flakes start 150 px up
    readonly property int headroom: Math.max(baseRoom, menuRoom, playerRoom, weatherRoom)
    readonly property bool autoHide: !!Settings.values.dockAutoHide
    property bool playerOpen: false                            // now-playing mini player above the dock
    readonly property bool menuOpen: appMenu.opened || playerOpen
    onPlayerOpenChanged: {
        if (playerOpen) mini.anchorX = npPill.mapToItem(win.contentItem, npPill.width / 2, 0).x
        Qt.callLater(updateInput)
    }
    readonly property bool hidden: autoHide && !hoverArea.containsMouse && !menuOpen && Shell.openPanel === "" && !intro
    property bool intro: !Shell.introPlayed && isPrimary

    // Win+1..9: open the n-th dock app, or switch to it (minimise if it is already in front), as on Windows.
    Connections {
        target: Shell
        enabled: win.isPrimary
        function onDockSlotRequested(n) {
            const it = win.items[n - 1]
            if (it && !Tasks.activateApp(it.appId) && it.desktopId) Apps.launch(it.desktopId)
        }
    }

    property int rev: 0          // bumps when windows come and go
    Connections { target: Tasks; function onRunningChanged() { win.rev++ } function onActiveChanged() { win.rev++ } }

    function matches(a, b) { return a && b && a.toLowerCase() === b.toLowerCase() }
    readonly property var items: {
        rev; Apps.count
        const out = []
        const pend = win.pendingSince
        const pinned = Settings.values.pinned || []
        for (const pid of pinned) {
            // A pinned real app (org.kde.dolphin.desktop, from older defaults) shows as its RIVEN wrapper
            // (File Explorer); the button's windows are the real app's (wraps), whoever started them.
            const e = Apps.resolve(pid)
            if (!e.name || out.some(a => a.desktopId === e.appId)) continue
            const id = e.appId
            out.push({ desktopId: id, appId: e.wraps || id.replace(/\.desktop$/, ""), name: e.name, icon: e.iconName, pinned: true, pending: id in pend })
        }
        for (const aid of Tasks.runningAppIds()) {
            if (out.some(a => win.matches(a.appId, aid) || win.matches(a.appId.split(".").pop(), aid))) continue
            const e = Apps.entryForAppId(aid)
            const ws = Tasks.windowsFor(aid)
            out.push({ desktopId: e.appId || "", appId: aid, name: e.name || (ws.length ? ws[0].title : aid),
                       icon: e.iconName || (ws.length ? "window/" + ws[0].uuid : ""), pinned: false, pending: !!e.appId && e.appId in pend })
        }
        // Apps started from the launcher/search that are not in the dock yet: shown at once, hopping,
        // until their window appears (then the running entry above takes over) or 6 s pass.
        for (const id in pend) {
            const e = Apps.resolve(id)   // a real app started directly (org.kde.kwrite.desktop) shows as Notepad
            if (!e.name || out.some(a => a.desktopId === id || a.desktopId === e.appId)) continue
            out.push({ desktopId: e.appId, appId: e.wraps || e.appId.replace(/\.desktop$/, ""), name: e.name, icon: e.iconName, pinned: false, pending: true })
        }
        return out
    }

    // The buttons come from a ListModel that is patched in place (insert / move / remove / set), so a
    // button lives as long as its app is in the dock: focus changes and new windows no longer rebuild
    // every button (which used to drop the hover, the tooltip and restart the launch hop).
    ListModel { id: dockModel }
    function itemKey(it) { return (it.desktopId || "") + "|" + it.appId }
    function syncModel() {
        const want = win.items
        const keys = want.map(win.itemKey)
        for (let i = dockModel.count - 1; i >= 0; i--)
            if (keys.indexOf(dockModel.get(i).key) < 0) dockModel.remove(i)
        for (let i = 0; i < want.length; i++) {
            const w = want[i]
            const row = { key: keys[i], desktopId: String(w.desktopId || ""), appId: String(w.appId || ""), name: String(w.name || ""),
                          icon: String(w.icon || ""), pinned: !!w.pinned, pending: !!w.pending }
            let j = -1
            for (let k = i; k < dockModel.count; k++) if (dockModel.get(k).key === keys[i]) { j = k; break }
            if (j < 0) { dockModel.insert(i, row); continue }
            if (j !== i) dockModel.move(j, i, 1)
            const cur = dockModel.get(i)
            if (cur.name !== row.name || cur.icon !== row.icon || cur.pinned !== row.pinned || cur.pending !== row.pending || cur.desktopId !== row.desktopId)
                dockModel.set(i, row)
        }
    }
    onItemsChanged: syncModel()

    // Launch feedback (Apps emits launching(id) on every start: dock, launcher, search, Win+number).
    // desktop id -> { t: start time, n: windows it had then }. The dock island shows it hopping until a
    // new window of that app appears, or 6 s pass. Kept here, not in DockButton: the dock's buttons are
    // rebuilt whenever a window comes, goes or gets focus.
    property var pendingSince: ({})
    function windowsOf(id) {
        const base = id.replace(/\.desktop$/, "")
        let n = 0
        for (const aid of Tasks.runningAppIds())
            if (win.matches(base, aid) || win.matches(base.split(".").pop(), aid) || Apps.entryForAppId(aid).appId === id)
                n += Tasks.windowsFor(aid).length
        return n
    }
    function prunePending() {
        const p = {}
        const now = Date.now()
        let changed = false
        for (const id in win.pendingSince) {
            const s = win.pendingSince[id]
            if (now - s.t < 6000 && win.windowsOf(id) <= s.n) p[id] = s
            else changed = true
        }
        if (changed) win.pendingSince = p
        if (!Object.keys(p).length) pendingTimer.stop()
    }
    Connections {
        target: Apps
        function onLaunching(id) {
            const p = Object.assign({}, win.pendingSince)
            p[id] = { t: Date.now(), n: win.windowsOf(id) }
            win.pendingSince = p
            pendingTimer.start()
        }
        function onLaunchFailed(id) { const p = Object.assign({}, win.pendingSince); delete p[id]; win.pendingSince = p }
    }
    Connections { target: Tasks; function onRunningChanged() { if (pendingTimer.running) Qt.callLater(win.prunePending) } }
    Timer { id: pendingTimer; interval: 500; repeat: true; onTriggered: win.prunePending() }

    // Modes (Prime's "Daily" pill) are RIVEN's environments.
    readonly property var modes: Settings.environments()
    readonly property string modeId: Settings.values.environment || "default"
    readonly property var modeIcons: ({ "default": "home", "work": "note", "gaming": "gaming", "cyber": "security", "creator": "brush",
                                        "developer": "code", "privacy": "privacy", "school": "filetext" })
    function modeName(id) { const m = modes.find(x => x.id === id); return m ? m.name : qsTr("Daily") }
    function modeIcon(id) { const m = modes.find(x => x.id === id); return (m && m.icon) || modeIcons[id] || "home" }
    // cover art from local files only: an https:// address would contact that server on every track change
    readonly property string localArt: /^file:/.test(Media.artUrl) ? Media.artUrl : ""

    // Taskbar look (Add-ons → Taskbar): style prime | liquid | solid | clear; corner radius in px.
    readonly property string dstyle: Settings.values.dockStyle || "prime"
    // a taskbar-corner add-on sets dockRadius explicitly; otherwise it follows "Rounded corners"
    readonly property int dradius: Settings.values.dockRadius !== undefined && Settings.values.dockRadius !== null && Settings.values.dockRadius !== ""
                                   ? Math.max(0, Math.min(28, Number(Settings.values.dockRadius) || 0)) : Theme.r(16)
    readonly property color dtint: dstyle === "liquid" ? "#3A3A52" : dstyle === "solid" ? "#14141E" : dstyle === "clear" ? "#000000" : Theme.dockBase
    readonly property real dalpha: dstyle === "liquid" ? 0.30 : dstyle === "solid" ? 0.98 : dstyle === "clear" ? 0.18 : -1
    readonly property color hair: Theme.ink(0.1)
    readonly property color hover: Theme.hoverFill

    function islandRect(it) { return { x: islands.x + it.x, y: islands.y + slide.y + it.y, width: it.width, height: it.height, radius: win.dradius } }
    function updateInput() {
        const r = []
        if (hidden) r.push({ x: 0, y: height - 3, width: width, height: 3 })
        else { r.push(islandRect(dockIsland)); r.push(islandRect(statusIsland)) }
        if (appMenu.opened) r.push({ x: appMenu.x, y: appMenu.y, width: appMenu.width, height: appMenu.height })
        if (playerOpen) r.push({ x: mini.x, y: mini.y, width: mini.width, height: mini.height })
        Shell.setInputRegion(win, r)
        Blur.setRegions(win, hidden ? [] : [islandRect(dockIsland), islandRect(statusIsland)], Theme.blur)
        Shell.configureLayer(win, { exclusiveZone: autoHide ? 0 : barHeight + bottomMargin })
    }
    onHiddenChanged: updateInput()
    onAutoHideChanged: updateInput()
    onMenuOpenChanged: { updateInput(); Shell.setDockKeyboard(win, menuOpen) }
    onWidthChanged: updateInput()
    // A taller or shorter surface moves everything in window coordinates (the islands stay put on screen):
    // send the input and blur regions again, and open a menu that was waiting for the room.
    onHeightChanged: { Qt.callLater(updateInput); if (menuWaiting) Qt.callLater(showMenu) }

    // The surface has caught up with the headroom asked for (resizing a layer surface takes a round trip).
    function hasRoom() { return height >= barHeight + bottomMargin + headroom - 1 }
    // Dock menus open above the islands once the surface is tall enough for them, so they never show clipped.
    property bool menuWaiting: false
    property real menuX: 0
    function openMenu(px) {
        let h = 2 * appMenu.padding      // RivenMenu rows: 32 px, 44 with a second line, 9 for a separator
        for (const m of appMenu.model) h += m.separator ? 9 : m.sub ? 44 : 32
        menuX = px
        menuRoom = h + 14 + 16          // the 14 px gap over the islands + the menu's shadow
        menuWaiting = true
        roomWait.restart()
        showMenu()
    }
    function showMenu(force) {
        if (!menuWaiting || (!force && !hasRoom())) return
        roomWait.stop()
        menuWaiting = false
        appMenu.popupAbove(menuX, islands.y - 4)
        // stays 14 px over the islands if the surface changes height while it is open
        appMenu.y = Qt.binding(() => Math.max(8, islands.y - 4 - appMenu.implicitHeight - 10))
    }
    Timer { id: roomWait; interval: 250; onTriggered: win.showMenu(true) }   // never wait forever
    Component.onCompleted: { syncModel(); Qt.callLater(updateInput) }
    Connections { target: Theme; function onBlurChanged() { win.updateInput() } }

    MouseArea {
        id: hoverArea
        anchors { left: islands.left; right: islands.right; bottom: parent.bottom }
        height: win.hidden ? 3 : win.barHeight + win.bottomMargin
        hoverEnabled: true
        acceptedButtons: Qt.NoButton
    }

    // Weather on the dock (C1): rain on the glass, snow piling up on top. Off by default.
    DockWeather { id: weather; anchors.fill: parent; bar: islands; z: 3; opacity: win.hidden ? 0 : 1; paused: win.hidden }

    // Two islands, as in the Prime design: [R · mode · apps] and [workspaces · tray · clock].
    Row {
        id: islands
        spacing: 10
        height: win.barHeight
        x: Math.round((win.width - width) / 2)
        y: win.height - win.bottomMargin - height
        onXChanged: Qt.callLater(win.updateInput)
        onWidthChanged: Qt.callLater(win.updateInput)
        transform: Translate {
            id: slide
            y: win.hidden || win.intro ? win.barHeight + win.bottomMargin + 8 : 0
            Behavior on y { NumberAnimation { duration: Theme.enterPanel; easing.type: Easing.OutCubic } }
            onYChanged: if (y === 0 || y === win.barHeight + win.bottomMargin + 8) Qt.callLater(win.updateInput)
        }

        // ---- dock island (cut top-right corner: the RIVEN fault edge)
        Glass {
            id: dockIsland
            width: Math.round(dockRow.width * win.k) + 16
            height: win.barHeight
            radius: win.dradius; chamfer: win.dstyle === "prime"; cutSize: 12; glint: false
            elevation: 2; highlight: false
            liquid: win.dstyle === "liquid"; alpha: win.dalpha
            tint: win.dtint; border: win.dstyle === "liquid" ? Theme.ink(0.22) : Theme.panelEdge
            Behavior on width { enabled: Shell.introPlayed; NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
            Row {
                id: dockRow
                x: 8; anchors.verticalCenter: parent.verticalCenter
                transformOrigin: Item.Left
                scale: win.k
                spacing: 4
                // Start: the RIVEN mark
                Rectangle {
                    width: 42; height: 42; radius: Theme.r(11)
                    anchors.verticalCenter: parent.verticalCenter
                    color: Shell.openPanel === "launcher" || sma.containsMouse ? Theme.alpha(Theme.accent, 0.18) : "transparent"
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    scale: Theme.fluid && sma.pressed ? 0.955 : 1
                    Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                    RivenMark {
                        anchors.centerIn: parent
                        width: 22; height: 22
                        color: sma.containsMouse ? "#FFFFFF" : Theme.accentText
                    }
                    MouseArea { id: sma; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: Shell.toggleLauncher() }
                }
                // Mode pill
                Rectangle {
                    id: modePill
                    anchors.verticalCenter: parent.verticalCenter
                    width: modeRow.width + 20; height: 34; radius: Theme.r(9)
                    color: "transparent"
                    border.width: 1
                    border.color: mma.containsMouse || (appMenu.opened && appMenu.forMode) ? Theme.alpha(Theme.accentText, 0.55) : win.hair
                    Behavior on border.color { ColorAnimation { duration: Theme.respond } }
                    scale: Theme.fluid && mma.pressed ? 0.955 : 1
                    Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                    Row {
                        id: modeRow
                        anchors.centerIn: parent
                        spacing: 7
                        LineIcon { anchors.verticalCenter: parent.verticalCenter; name: win.modeIcon(win.modeId); size: 15; color: Theme.accentText }
                        Text { anchors.verticalCenter: parent.verticalCenter; text: win.modeName(win.modeId); font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.Medium
                               width: Math.min(implicitWidth, 96); elide: Text.ElideRight
                               color: mma.containsMouse ? Theme.primary : Theme.silver }
                    }
                    MouseArea { id: mma; anchors.fill: parent; hoverEnabled: true; onClicked: win.openModeMenu() }
                }
                Separator {}
                Repeater {
                    model: dockModel
                    delegate: DockButton {
                        id: db
                        required property string desktopId
                        required property string appId
                        required property string name
                        required property string icon
                        required property bool pinned
                        required property bool pending
                        item: ({ desktopId: db.desktopId, appId: db.appId, name: db.name, icon: db.icon, pinned: db.pinned, pending: db.pending })
                        anchors.verticalCenter: parent.verticalCenter
                        rev: win.rev
                        onMenuRequested: (cx) => {
                            appMenu.forMode = false
                            appMenu.model = menuFor(db.item)
                            win.openMenu(mapToItem(win.contentItem, cx, 0).x)
                        }
                    }
                }
            }
        }

        // ---- status island
        Glass {
            id: statusIsland
            width: Math.round(statusRow.width * win.k) + 18
            height: win.barHeight
            radius: win.dradius; elevation: 2; highlight: false
            liquid: win.dstyle === "liquid"; alpha: win.dalpha
            tint: win.dtint; border: win.dstyle === "liquid" ? Theme.ink(0.22) : Theme.panelEdge
            Behavior on width { enabled: Shell.introPlayed; NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
            Row {
                id: statusRow
                x: 12; anchors.verticalCenter: parent.verticalCenter
                transformOrigin: Item.Left
                scale: win.k
                spacing: 2

                // Now playing (any MPRIS player): title pill with live bars; click for the mini player
                Rectangle {
                    id: npPill
                    visible: Media.available && Media.title.length > 0
                    anchors.verticalCenter: parent.verticalCenter
                    width: npRow.width + 18; height: 34; radius: Theme.r(9)
                    color: win.playerOpen ? Theme.alpha(Theme.accent, 0.18) : (npma.containsMouse ? win.hover : "transparent")
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    Row {
                        id: npRow
                        anchors.centerIn: parent
                        spacing: 8
                        Rectangle {
                            width: 20; height: 20; radius: Theme.r(5); clip: true; color: Theme.raised2
                            anchors.verticalCenter: parent.verticalCenter
                            LineIcon { anchors.centerIn: parent; visible: pillArt.status !== Image.Ready; name: "music"; size: 12; color: Theme.accentText }
                            Image { id: pillArt; anchors.fill: parent; source: win.localArt; fillMode: Image.PreserveAspectCrop; sourceSize: Qt.size(40, 40); asynchronous: true }
                        }
                        Text {
                            anchors.verticalCenter: parent.verticalCenter
                            width: Math.min(implicitWidth, 130); elide: Text.ElideRight
                            text: Media.title; font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary
                        }
                        Row {
                            anchors.verticalCenter: parent.verticalCenter
                            height: 14
                            spacing: 2
                            // Real levels from cava while playing (C11); a soft animation when cava is missing.
                            Binding { target: AudioBars; property: "active"; when: win.isPrimary; value: Media.playing && npPill.visible && !win.hidden && Theme.motion && !Theme.performance }
                            Repeater {
                                model: AudioBars.available ? 8 : 3
                                Rectangle {
                                    id: bar
                                    required property int index
                                    // the drawn height, 3..14 px; scaled from the bottom (a transform, no relayout).
                                    // No smoothing: cava already sends about 30 levels a second.
                                    property real h: AudioBars.available ? 3 + 11 * (AudioBars.levels[index] || 0) : 4
                                    width: 2; height: 14; radius: Theme.r(1); color: Theme.accentText
                                    anchors.bottom: parent.bottom
                                    transform: Scale { origin.y: 14; yScale: bar.h / 14 }
                                    SequentialAnimation on h {
                                        running: !AudioBars.available && Media.playing && npPill.visible && !win.hidden && Theme.motion; loops: Animation.Infinite
                                        NumberAnimation { to: 12 - index * 2; duration: 260 + index * 90; easing.type: Easing.InOutSine }
                                        NumberAnimation { to: 4; duration: 260 + index * 90; easing.type: Easing.InOutSine }
                                    }
                                }
                            }
                        }
                    }
                    MouseArea { id: npma; anchors.fill: parent; hoverEnabled: true; onClicked: win.playerOpen = !win.playerOpen }
                }
                Separator { visible: npPill.visible }

                // Workspaces: dots, the active one a violet pill
                Row {
                    visible: Workspaces.available
                    anchors.verticalCenter: parent.verticalCenter
                    leftPadding: 4; rightPadding: 4
                    spacing: 6
                    Repeater {
                        model: Workspaces.desktops
                        delegate: Rectangle {
                            required property var modelData
                            anchors.verticalCenter: parent.verticalCenter
                            width: modelData.active ? 22 : 8; height: 8; radius: Theme.r(4)
                            color: modelData.active ? Theme.accent : (wma.containsMouse ? Theme.accentText : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.18))
                            Behavior on width { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
                            Behavior on color { ColorAnimation { duration: Theme.settle } }
                            MouseArea { id: wma; anchors.fill: parent; anchors.margins: -5; hoverEnabled: true; onClicked: Workspaces.activate(modelData.id) }
                        }
                    }
                    WheelHandler { onWheel: (e) => e.angleDelta.y > 0 ? Workspaces.previous() : Workspaces.next() }
                }
                Separator { visible: Workspaces.available }

                // Tray: network, sound, battery -> Quick Settings
                Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: tray.width + 20; height: 38; radius: Theme.r(10)
                    color: Shell.openPanel === "quick" ? Theme.alpha(Theme.accent, 0.16) : (tma.containsMouse ? win.hover : "transparent")
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    scale: Theme.fluid && tma.pressed ? 0.955 : 1
                    Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                    Row {
                        id: tray
                        anchors.centerIn: parent
                        spacing: 9
                        LineIcon { visible: !!Settings.values.gameMode; name: "gaming"; size: 15; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
                        LineIcon {
                            anchors.verticalCenter: parent.verticalCenter
                            size: 16; color: tma.containsMouse ? Theme.primary : Theme.silver
                            name: !Network.available ? "close" : Network.primaryType === "wifi" ? "wifi" : Network.primaryType === "ethernet" ? "network" : "close"
                        }
                        LineIcon {
                            anchors.verticalCenter: parent.verticalCenter
                            size: 16; color: tma.containsMouse ? Theme.primary : Theme.silver
                            name: !Audio.available || Audio.muted || Audio.volume === 0 ? "mute" : "volume"
                        }
                        Row {
                            visible: Stats.batteryPercent >= 0
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 3
                            LineIcon { anchors.verticalCenter: parent.verticalCenter; name: Stats.batteryState === "Charging" ? "bolt" : "battery"; size: 17
                                       color: tma.containsMouse ? Theme.primary : Theme.silver }
                            Text { anchors.verticalCenter: parent.verticalCenter; text: Stats.batteryPercent + "%"; font.family: Theme.ui; font.pixelSize: 11
                                   font.features: { "tnum": 1 }; color: Theme.silver }
                        }
                    }
                    MouseArea {
                        id: tma; anchors.fill: parent; hoverEnabled: true
                        onClicked: Shell.toggleQuickSettings()
                        onWheel: (w) => Audio.setVolume(Audio.volume + (w.angleDelta.y > 0 ? 5 : -5))
                    }
                }
                Separator {}

                // Clock -> notifications (badge = unread)
                Rectangle {
                    id: clockBtn
                    anchors.verticalCenter: parent.verticalCenter
                    width: clockCol.width + 20; height: 42; radius: Theme.r(10)
                    color: Shell.openPanel === "notifications" ? Theme.alpha(Theme.accent, 0.16) : (cma.containsMouse ? win.hover : "transparent")
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    scale: Theme.fluid && cma.pressed ? 0.955 : 1
                    Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                    property date now: new Date()
                    // wakes once a minute, just after the minute turns (not every second)
                    Timer {
                        running: true; repeat: false
                        interval: 60000 - (clockBtn.now.getTime() % 60000) + 50
                        onTriggered: { clockBtn.now = new Date(); restart() }
                    }
                    Column {
                        id: clockCol
                        anchors.centerIn: parent
                        Text { anchors.right: parent.right; text: Qt.formatTime(clockBtn.now, Settings.values.clock24h ? "HH:mm" : "h:mm AP")
                               font.family: Theme.display; font.pixelSize: 14; font.weight: Font.Medium; font.features: { "tnum": 1 }; color: Theme.primary }
                        Text { anchors.right: parent.right; text: Qt.formatDate(clockBtn.now, "ddd, MMM d")
                               font.family: Theme.ui; font.pixelSize: 10; color: Theme.muted }
                    }
                    Rectangle {
                        visible: Notifications.unread > 0 || !!Settings.values.dnd
                        anchors { right: parent.right; top: parent.top; rightMargin: -5; topMargin: -7 }
                        width: Math.max(16, bt.width + 8); height: 16; radius: Theme.r(8)
                        color: Settings.values.dnd ? Theme.raised2 : Theme.accent
                        border.width: 2; border.color: Theme.dockBase
                        Text { id: bt; anchors.centerIn: parent; visible: !Settings.values.dnd; text: Notifications.unread > 9 ? "9+" : Notifications.unread
                               font.family: Theme.ui; font.pixelSize: 9; font.weight: Font.Bold; color: Theme.accentInk }
                        LineIcon { anchors.centerIn: parent; visible: !!Settings.values.dnd; name: "moon"; size: 9; color: Theme.silver }
                    }
                    MouseArea { id: cma; anchors.fill: parent; hoverEnabled: true; onClicked: Shell.toggleNotifications() }
                }
            }
        }
    }

    component Separator: Item {
        anchors.verticalCenter: parent ? parent.verticalCenter : undefined
        width: 9; height: 26
        Rectangle { anchors.centerIn: parent; width: 1; height: 26; color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1) }
    }

    function menuFor(it) {
        const m = []
        const ws = Tasks.windowsFor(it.appId)
        for (const w of ws)
            m.push({ text: w.title.length > 34 ? w.title.substring(0, 33) + "…" : w.title, icon: w.active ? "go-next" : "window",
                     action: () => Tasks.activate(w.uuid) })
        if (ws.length) m.push({ separator: true })
        if (it.desktopId) m.push({ text: ws.length ? qsTr("New window") : qsTr("Open"), icon: "list-add", action: () => Apps.launch(it.desktopId) })
        if (it.desktopId) m.push({
            text: it.pinned ? qsTr("Unpin from dock") : qsTr("Pin to dock"), icon: it.pinned ? "window-unpin" : "window-pin",
            action: () => {
                let p = (Settings.values.pinned || []).slice()
                // unpin also drops the real app's id when the wrapper stands for it (org.kde.dolphin.desktop)
                if (it.pinned) p = p.filter(x => x !== it.desktopId && Apps.resolve(x).appId !== it.desktopId); else p.push(it.desktopId)
                Settings.set("pinned", p)
            } })
        if (ws.length) m.push({ text: ws.length > 1 ? qsTr("Close all windows") : qsTr("Close window"), icon: "window-close", danger: true,
                                action: () => Tasks.closeApp(it.appId) })
        return m
    }

    RivenMenu {
        id: appMenu; property bool forMode: false; width: Math.min(win.width - 24, forMode ? 400 : 248)
        onClosed: if (!win.menuWaiting && !visible) win.menuRoom = 0     // after the close animation: shrink back
    }

    function openModeMenu() {
        appMenu.forMode = true
        appMenu.model = win.modes.map(m => ({ text: m.name, sub: m.description, checked: m.id === win.modeId, icon: "",
                                              action: () => Settings.applyEnvironment(m.id) }))
        win.openMenu(modePill.mapToItem(win.contentItem, modePill.width / 2, 0).x)
    }
    // Screenshot test hook (RIVEN_SHOT, src/main.cpp)
    function shotScene(scene) {
        appMenu.close()
        playerOpen = false
        if (scene === "modes") openModeMenu()
    }

    // Mini player: grows out of the now-playing pill.
    Glass {
        id: mini
        property real anchorX: win.width / 2
        visible: opacity > 0.01
        // grows in once the surface is tall enough for it (playerRoom), so it never shows clipped
        readonly property bool shown: win.playerOpen && win.height >= win.barHeight + win.bottomMargin + win.playerRoom - 1
        opacity: shown && npPill.visible ? 1 : 0
        scale: shown ? 1 : 0.9
        transformOrigin: Item.Bottom
        Behavior on opacity { NumberAnimation { duration: Theme.settle } }
        Behavior on scale { NumberAnimation { duration: Theme.enterPanel; easing.type: Easing.OutCubic } }
        radius: Theme.r(22); elevation: 3; tint: Theme.surface
        width: Math.min(340, win.width - 24); height: 132
        x: Math.max(12, Math.min(win.width - width - 12, anchorX - width / 2))
        y: islands.y - height - 12
        onVisibleChanged: if (!visible && win.playerOpen && !npPill.visible) win.playerOpen = false
        Rectangle {
            id: miniArt
            x: 16; anchors.verticalCenter: parent.verticalCenter
            width: Math.min(100, Math.max(36, mini.width - 190)); height: width; radius: Theme.r(16); clip: true; color: Theme.raised2
            Image { id: miniCover; anchors.fill: parent; source: win.localArt; fillMode: Image.PreserveAspectCrop; sourceSize: Qt.size(200, 200); asynchronous: true }
            Glyph { anchors.centerIn: parent; visible: miniCover.status !== Image.Ready; name: "audio-x-generic"; size: 36 }
        }
        Column {
            anchors { left: miniArt.right; leftMargin: 16; right: parent.right; rightMargin: 16; verticalCenter: parent.verticalCenter }
            spacing: 4
            Text { width: parent.width; elide: Text.ElideRight; text: Media.title; font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: Theme.primary }
            Text { width: parent.width; elide: Text.ElideRight; text: Media.artist; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
            Text { width: parent.width; elide: Text.ElideRight; text: Media.player; font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
            Row {
                spacing: 10; topPadding: 6
                Repeater {
                    model: [{ g: "media-skip-backward", a: "prev" }, { g: Media.playing ? "media-playback-pause" : "media-playback-start", a: "play" }, { g: "media-skip-forward", a: "next" }]
                    Rectangle {
                        required property var modelData
                        width: modelData.a === "play" ? 44 : 36; height: width; radius: Theme.r(width / 2)
                        color: modelData.a === "play" ? Theme.accent : (bma.containsMouse ? Theme.raised2 : "transparent")
                        Glyph { anchors.centerIn: parent; name: modelData.g; size: 16 }
                        MouseArea { id: bma; anchors.fill: parent; hoverEnabled: true
                                    onClicked: modelData.a === "play" ? Media.playPause() : modelData.a === "next" ? Media.next() : Media.previous() }
                    }
                }
            }
        }
    }
}
