import QtQuick
import QtQuick.Window
import QtQuick.Controls.Basic
import QtQuick.Shapes
import Riven.Core
import Riven.UI

// RIVEN launcher (the Prime design): categories | app grid | recent files + quick actions, over a
// universal search. Searches apps, Control Center pages, files in $HOME, does arithmetic, runs
// ">command" in a terminal, and the add-on shortcuts (!bangs, :snippets, unit conversion).
// Keyboard first: type to search, arrows to move, Enter to open, Tab to change group, Esc to close.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    color: "transparent"
    title: "RIVEN Launcher"
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    readonly property bool open: Shell.openPanel === "launcher"

    // Open/close: one 0..1 value drives fade, scale and slide (transforms only, no relayout).
    // Opening 140 ms, closing 100 ms; instant when animations are off.
    property real shown: open ? 1 : 0
    Behavior on shown { NumberAnimation { duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } }
    visible: open || shown > 0

    onOpenChanged: {
        if (open) {
            compactPage = 0
            query.text = Shell.launcherPrefill || ""; cat = "all"; selected = 0; gridSel = 0; kbNav = false; konami = []
            Extras.refreshRecent(); query.forceActiveFocus(); Qt.callLater(updateBlur)
            if (!full && fancy) sweepAnim.restart()
        } else {
            Blur.setRegions(win, [], false)       // no blurred box left behind while the panel fades out
        }
    }
    property int selected: 0
    // Windows key once: only the search bar (results drop in under it as you type). Again: the full start menu.
    readonly property bool full: Shell.launcherFull
    readonly property bool typing: query.text.trim().length > 0

    // Search bar -> start menu: the menu unfolds from the bar (scale + fade, 150 ms).
    property real pop: 1
    NumberAnimation { id: popAnim; target: win; property: "pop"; from: 0; to: 1; duration: Theme.settle; easing.type: Easing.OutCubic }
    Connections {
        target: Shell
        function onLauncherFullChanged() {
            if (win.open && win.full && win.shown > 0.5) popAnim.restart()
            Qt.callLater(win.updateBlur)
        }
    }

    function updateBlur() {
        if (!open) return
        Blur.setRegions(win, [{ x: panel.x, y: panel.y, width: panel.width, height: panel.height, radius: panel.radius }], Theme.blur)
    }

    // ---------------------------------------------------------------- data
    readonly property var settingsPages: [
        { k: "wifi wi-fi wireless network internet", t: qsTr("Wi-Fi & network"), p: "network", i: "network-wireless" },
        { k: "bluetooth devices pair", t: qsTr("Bluetooth"), p: "bluetooth", i: "bluetooth" },
        { k: "display screen resolution scale refresh monitor hdr", t: qsTr("Display"), p: "display", i: "video-display" },
        { k: "sound audio volume speaker microphone output", t: qsTr("Sound"), p: "sound", i: "audio-volume-high" },
        { k: "appearance theme accent color colour wallpaper effects blur transparency animation dock", t: qsTr("Appearance & effects"), p: "appearance", i: "preferences-desktop-theme" },
        { k: "power battery profile performance sleep", t: qsTr("Power"), p: "power", i: "battery" },
        { k: "task manager processes kill cpu memory", t: qsTr("Task Manager"), p: "processes", i: "utilities-system-monitor" },
        { k: "system about hardware info specs", t: qsTr("System information"), p: "system", i: "computer" },
        { k: "storage disk drive space", t: qsTr("Storage"), p: "storage", i: "drive-harddisk" },
        { k: "startup services autostart", t: qsTr("Startup & services"), p: "services", i: "system-run" },
        { k: "environment work gaming developer creator cyber mode", t: qsTr("Desktop environments"), p: "environments", i: "view-grid" },
        { k: "backup restore snapshot rollback recovery undo", t: qsTr("Backup & recovery"), p: "recovery", i: "document-revert" }
    ]
    function calc(q) {
        // "=2+2" works as the search hint promises; "2+2" works too.
        const s = q.replace(/^\s*=/, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, ".")
        if (!/^[0-9+\-*/().%^ \t]+$/.test(s) || !/[0-9]/.test(s) || !/[+\-*/%^]/.test(s)) return null
        try {
            const v = Function("\"use strict\"; return (" + s.replace(/\^/g, "**") + ")")()
            return (typeof v === "number" && isFinite(v)) ? Math.round(v * 1e10) / 1e10 : null
        } catch (e) { return null }
    }
    readonly property var results: {
        const q = query.text.trim()
        if (q.length === 0) return []
        const out = []
        // add-ons: !search shortcuts, :text shortcuts, unit conversion (src/launcherextras.cpp)
        const extra = Extras.query(q)
        for (const e of extra) out.push(Object.assign({ icon: e.kind === "web" || e.kind === "hint" ? "internet-web-browser" : e.kind === "convert" ? "accessories-calculator" : "edit-paste" }, e))
        if (q.startsWith("!") || (q.startsWith(":") && extra.length)) return out
        if (q.startsWith(">") && q.length > 1)
            out.push({ kind: "run", title: qsTr("Run in terminal"), sub: q.substring(1).trim(), icon: "utilities-terminal" })
        const c = calc(q)
        if (c !== null) out.push({ kind: "calc", title: "= " + c, sub: qsTr("Enter copies the result"), icon: "accessories-calculator", value: String(c) })
        for (const a of Apps.search(q, 8))
            out.push({ kind: "app", title: a.name, sub: a.genericName || a.comment || "", icon: a.iconName, id: a.appId })
        const ql = q.toLowerCase()
        for (const p of settingsPages)
            if (p.t.toLowerCase().indexOf(ql) >= 0 || p.k.indexOf(ql) >= 0)
                out.push({ kind: "setting", title: p.t, sub: qsTr("Control Center"), icon: p.i, page: p.p })
        for (const f of FileSearch.results)
            out.push({ kind: "file", title: f.name, sub: "~/" + f.dir, icon: f.isDir ? "folder" : "text-x-generic", path: f.path })
        return out
    }
    onResultsChanged: if (selected >= results.length) selected = Math.max(0, results.length - 1)

    function activate(r) {
        if (!r) return
        if (r.kind === "app") Apps.launch(r.id)
        else if (r.kind === "setting") Shell.openControlCenter(r.page)
        else if (r.kind === "file") FileSearch.open(r.path)
        else if (r.kind === "calc" || r.kind === "snippet" || r.kind === "convert") { clip.text = r.value; clip.selectAll(); clip.copy() }
        else if (r.kind === "web") Extras.openUrl(r.url)
        else if (r.kind === "hint") { query.text = r.value; return }
        else if (r.kind === "run") Shell.runInTerminal(r.sub)
        Shell.closePanels()
    }
    TextEdit { id: clip; visible: false; textFormat: TextEdit.PlainText }

    // ------------------------------------------------------------ Prime layout data
    // Left column: categories. Middle: the app grid (or search results). Right: recent files,
    // quick actions and power. The same layout as the Prime prototype's launcher.
    property string cat: "all"
    readonly property var cats: [
        { id: "all", t: qsTr("All apps"), i: "grid" },
        { id: "riven", t: qsTr("RIVEN Centers"), i: "hex" },
        { id: "everyday", t: qsTr("Everyday"), i: "star" },
        { id: "system", t: qsTr("System"), i: "settings" }
    ]
    onCatChanged: gridSel = 0
    function inCat(a, c) {
        const cs = a.categories || []
        const has = (x) => cs.indexOf(x) >= 0
        // RIVEN's own centers; wrapped everyday apps (Notepad, File Explorer: a.wraps set) and web apps
        // (Picsart: category X-RIVEN-WebApp) are not centers
        const center = /^org\.riven\./.test(a.appId) && !a.wraps && !has("X-RIVEN-WebApp")
        if (c === "riven") return center
        if (c === "system") return has("System") || has("Settings") || has("TerminalEmulator") || has("Monitor") || has("PackageManager")
        if (c === "everyday") return !center && !has("System") && !has("Settings")
                                     && (has("Office") || has("Graphics") || has("AudioVideo") || has("Audio") || has("Video") || has("Network")
                                         || has("Game") || has("Utility") || has("Education"))
        return true
    }
    property int appsRev: 0
    Connections { target: Apps; function onCountChanged() { win.appsRev++ } }
    readonly property var gridApps: { appsRev; return Apps.all().filter(a => win.inCat(a, win.cat)) }
    property int gridSel: 0          // keyboard position in the app grid
    onGridAppsChanged: gridSel = Math.max(0, Math.min(gridSel, gridApps.length - 1))
    property bool kbNav: false       // the grid highlight only shows once the arrow keys were used

    // Recent files: the freedesktop list every Qt/GTK app writes (~/.local/share/recently-used.xbel).
    // Extras.refreshRecent() reads it on a worker thread, only when it changed; Extras.recent = [{path, name, dir}].

    // ------------------------------------------------------------ keyboard
    readonly property var konamiSeq: [Qt.Key_Up, Qt.Key_Up, Qt.Key_Down, Qt.Key_Down, Qt.Key_Left, Qt.Key_Right, Qt.Key_Left, Qt.Key_Right, Qt.Key_B, Qt.Key_A]
    property var konami: []
    function onKey(e) {
        // Konami code (up up down down left right left right B A): the Leviathan bursts up through the middle of
        // the screen (Effects.qml "splash", B.3). Only the final A is taken; every other key (the arrows too) still
        // does its normal job, and nothing closes. The "b" the code typed into the search is taken back out.
        const k = win.konami.concat([e.key]).slice(-10)
        win.konami = k
        if (k.length === 10 && k.every((v, i) => v === win.konamiSeq[i])) {
            win.konami = []
            if (/b$/i.test(query.text)) query.text = query.text.slice(0, -1)
            Shell.playEffect("splash"); e.accepted = true; return
        }
        let key = e.key
        // the results list runs upwards when the bar sits near the bottom edge: arrows follow what you see
        if (win.flip && win.typing) {
            if (key === Qt.Key_Up) key = Qt.Key_Down
            else if (key === Qt.Key_Down) key = Qt.Key_Up
            else if (key === Qt.Key_PageUp) key = Qt.Key_PageDown
            else if (key === Qt.Key_PageDown) key = Qt.Key_PageUp
        }
        if (key === Qt.Key_Escape) { Shell.closePanels(); e.accepted = true; return }
        if (win.typing) {
            const n = win.results.length
            if (!n) return // Keep index zero ready for asynchronous file matches.
            if (key === Qt.Key_Down) win.selected = Math.min(win.selected + 1, n - 1)
            else if (key === Qt.Key_Up) win.selected = Math.max(0, win.selected - 1)
            else if (key === Qt.Key_PageDown) win.selected = Math.min(win.selected + 5, n - 1)
            else if (key === Qt.Key_PageUp) win.selected = Math.max(0, win.selected - 5)
            else if (key === Qt.Key_Return || key === Qt.Key_Enter) { if (n) win.activate(win.results[win.selected]) }
            else return
            e.accepted = true
            return
        }
        if (!win.full) return
        // Start menu with an empty search: arrows move through the app grid, Tab changes the group.
        const n = win.gridApps.length
        const cols = grid.cols
        if (win.stacked && win.compactPage !== 0) {
            // Never launch a hidden app while Categories or Quick actions is visible.
            if (key === Qt.Key_Return || key === Qt.Key_Enter) { e.accepted = true; return }
            if (key === Qt.Key_Tab || key === Qt.Key_Backtab || key === Qt.Key_Right ||
                    key === Qt.Key_Left || key === Qt.Key_Down || key === Qt.Key_Up)
                win.compactPage = 0
        }
        if (key === Qt.Key_Tab || key === Qt.Key_Backtab) {
            const i = win.cats.findIndex(c => c.id === win.cat)
            const d = key === Qt.Key_Backtab || (e.modifiers & Qt.ShiftModifier) ? -1 : 1
            win.cat = win.cats[(i + d + win.cats.length) % win.cats.length].id
        } else if (key === Qt.Key_Right || key === Qt.Key_Left || key === Qt.Key_Down || key === Qt.Key_Up) {
            if (!n) return
            if (!win.kbNav) win.kbNav = true
            else if (key === Qt.Key_Right) win.gridSel = Math.min(n - 1, win.gridSel + 1)
            else if (key === Qt.Key_Left) win.gridSel = Math.max(0, win.gridSel - 1)
            else if (key === Qt.Key_Down) win.gridSel = Math.min(n - 1, win.gridSel + cols)
            else win.gridSel = Math.max(0, win.gridSel - cols)
        } else if (key === Qt.Key_Return || key === Qt.Key_Enter) {
            if (n) { Apps.launch(win.gridApps[Math.min(win.gridSel, n - 1)].appId); Shell.closePanels() }
        } else return
        e.accepted = true
    }

    // ------------------------------------------------------------ backdrop
    Rectangle {
        anchors.fill: parent
        color: "black"
        // the compact search bar barely dims the desktop; the full start menu a little more
        opacity: win.shown * (win.full ? 0.38 : 0.16)
        MouseArea { anchors.fill: parent; onClicked: Shell.closePanels() }
    }

    // ------------------------------------------------------------ placement
    // The compact search bar (first Windows-key press) opens where the start menu's search field sits,
    // so the second press unfolds the menu around it. It can be dragged anywhere by its frame or grip;
    // Settings.searchPos = { x, y } as fractions of the free room. Double-click the grip: back to the centre.
    readonly property real fullW: Theme.panelWidth(width, Math.max(980, Math.min(1296, width * 0.56)))
    readonly property real fullH: Math.min(Math.max(620, Math.min(832, height * 0.66)), height - Theme.dockClearance(height) - 12)
    readonly property real compactW: Theme.panelWidth(width, 680)
    readonly property bool stacked: full && fullW < 774
    property int compactPage: 0
    onStackedChanged: compactPage = 0
    onTypingChanged: if (typing) compactPage = 0
    readonly property int barH: 64
    readonly property real spaceAbove: barY - 12
    readonly property real spaceBelow: height - barY - barH - 12
    readonly property int maxRows: Math.max(1, Math.min(7, Math.floor(((flip ? spaceAbove : spaceBelow) - 12) / 54)))
    readonly property var searchPos: Settings.values.searchPos || ({})
    readonly property bool barMoved: searchPos.x !== undefined && searchPos.y !== undefined
    property bool dragging: false
    property real dragX: 0
    property real dragY: 0
    readonly property real homeY: height - Theme.dockClearance(height) - fullH
    readonly property real barX: dragging ? dragX
                                 : barMoved ? Math.max(8, Math.min(width - compactW - 8, searchPos.x * (width - compactW)))
                                 : (width - compactW) / 2
    readonly property real barY: dragging ? dragY
                                 : barMoved ? Math.max(8, Math.min(height - barH - 12, searchPos.y * (height - barH)))
                                 : homeY
    // A bar moved near the bottom edge lists its results above the field, so the field never jumps.
    readonly property bool flip: !full && spaceBelow < 390 && spaceAbove > spaceBelow
    readonly property bool fancy: Theme.fluid     // glow sweep, drop-in rows

    Glass {
        id: panel
        width: win.full ? win.fullW : win.compactW
        height: win.full ? win.fullH
                         : win.typing ? win.barH + 12 + Math.min(win.maxRows, Math.max(1, win.results.length)) * 54 : win.barH
        x: Math.round(win.full ? (win.width - width) / 2 : win.barX)
        y: Math.round(win.full ? win.homeY : win.flip ? win.barY + win.barH - height : win.barY)
        // batched: x, y, width and height changes in one pass send the blur region once (a drag moves on every mouse event)
        onXChanged: Qt.callLater(win.updateBlur)
        onYChanged: Qt.callLater(win.updateBlur)
        onWidthChanged: Qt.callLater(win.updateBlur)
        onHeightChanged: Qt.callLater(win.updateBlur)
        radius: Theme.r(20)
        elevation: win.full || Theme.performance ? 3 : 0
        chamfer: true
        cutSize: win.full ? 26 : 16
        highlight: win.full
        tint: Theme.backdrop
        // the compact bar: a thin bright neon outline (plus the glow below); the start menu: a hairline
        border: win.full ? Theme.panelEdge : Theme.alpha(Theme.accentText, win.dragging ? 1 : 0.85)
        opacity: win.shown
        transform: [
            Scale {
                origin.x: panel.width / 2; origin.y: field.y + field.height / 2
                xScale: (0.982 + 0.018 * win.shown) * (0.985 + 0.015 * win.pop); yScale: xScale
            },
            Translate { y: (1 - win.shown) * 10 }
        ]

        // Neon glow around the compact bar: the panel outline stroked a few times, wider and fainter,
        // following the cut corner. Static vector paths: no shader, no per-frame work.
        Repeater {
            model: !win.full && !Theme.performance ? [[3, 0.5], [8, 0.2], [16, 0.09], [28, 0.045], [44, 0.02]] : []
            delegate: Outline {
                required property var modelData
                z: -1
                rr: panel.r; cc: panel.cut
                stroke: modelData[0]
                color: Theme.alpha(modelData[0] < 10 ? Theme.accentText : Theme.accent, modelData[1] * (win.dragging || barDrag.containsMouse ? 1.5 : 1))
            }
        }
        // Start menu: the violet line on the cut corner gets a soft glow (Prime .pr-launcher::after).
        Repeater {
            model: win.full && !Theme.performance ? [[5, 0.3], [12, 0.1]] : []
            delegate: Shape {
                required property var modelData
                z: -1
                anchors.fill: parent
                preferredRendererType: Shape.CurveRenderer
                ShapePath {
                    strokeColor: Theme.alpha(Theme.accent, modelData[1]); strokeWidth: modelData[0]
                    fillColor: "transparent"; capStyle: ShapePath.RoundCap
                    startX: panel.width - panel.cut; startY: 0
                    PathLine { x: panel.width; y: panel.cut }
                }
            }
        }

        // Swallows clicks; on the compact bar it is also the drag handle (the frame around the field).
        MouseArea {
            id: barDrag
            anchors.fill: parent
            hoverEnabled: !win.full
            property bool moved: false
            cursorShape: win.full ? Qt.ArrowCursor : (pressed ? Qt.ClosedHandCursor : Qt.OpenHandCursor)
            property real ox: 0
            property real oy: 0
            onPressed: (m) => {
                if (win.full) return
                px = m.x; py = m.y
                ox = m.x; oy = m.y - (win.barY - panel.y)      // grab offset from the bar's own top-left
                moved = false; win.dragX = win.barX; win.dragY = win.barY; win.dragging = true
            }
            property real px: 0
            property real py: 0
            onPositionChanged: (m) => {
                if (!win.dragging) return
                if (!moved && Math.abs(m.x - px) + Math.abs(m.y - py) < 4) return
                moved = true
                const p = mapToItem(win.contentItem, m.x, m.y)
                win.dragX = Math.max(8, Math.min(win.width - win.compactW - 8, p.x - ox))
                win.dragY = Math.max(8, Math.min(win.height - win.barH - 12, p.y - oy))
            }
            onReleased: {
                if (!win.dragging) return
                if (moved) Settings.set("searchPos", { x: win.dragX / Math.max(1, win.width - win.compactW), y: win.dragY / Math.max(1, win.height - win.barH) })
                win.dragging = false
                query.forceActiveFocus()
            }
            onCanceled: win.dragging = false
            onDoubleClicked: if (!win.full) { Settings.set("searchPos", {}); query.forceActiveFocus() }
        }

        // Grip (compact bar only): six dots in the left margin; drag it, double-click it to re-centre.
        Grid {
            visible: !win.full
            x: 7; y: field.y + (field.height - height) / 2
            columns: 2; spacing: 3
            Repeater {
                model: 6
                Rectangle { width: 2; height: 2; color: barDrag.containsMouse || win.dragging ? Theme.accentText : Theme.alpha(Theme.primary, 0.35) }
            }
        }

        // Search field (Prime .pr-l-search). On the compact bar the field fills the bar inside the neon frame.
        Rectangle {
            id: field
            x: win.full ? 22 : 20
            y: win.full ? 18 : win.flip ? panel.height - height - 6 : 6
            width: panel.width - (win.full ? 44 : 26); height: 52; radius: Theme.r(14)
            color: win.full ? Theme.fieldFill : "transparent"
            border.width: win.full ? 1 : 0
            border.color: query.activeFocus ? Theme.fieldFocus : Theme.lineStrong
            Behavior on border.color { ColorAnimation { duration: Theme.respond } }
            Rectangle {   // focus glow ring (start menu)
                anchors.fill: parent; anchors.margins: -4; radius: Theme.r(18); z: -1
                color: "transparent"; border.width: 4; border.color: Theme.alpha(Theme.accent, 0.12); visible: query.activeFocus && win.full
            }
            LineIcon { name: "search"; size: 18; x: 14; anchors.verticalCenter: parent.verticalCenter; color: query.activeFocus || !win.full ? Theme.accentText : Theme.secondaryText }
            TextInput {
                id: query
                anchors { left: parent.left; leftMargin: 44; right: hintKey.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
                font.family: Theme.ui; font.pixelSize: win.full ? 16 : 17
                color: Theme.primary
                selectionColor: Theme.accent
                selectedTextColor: Theme.accentInk
                // accent caret, gently pulsing while the launcher is open
                cursorDelegate: Rectangle {
                    width: 2; color: Theme.accentText
                    visible: query.activeFocus
                    SequentialAnimation on opacity {
                        running: win.open && win.fancy && query.activeFocus; loops: Animation.Infinite
                        NumberAnimation { from: 1; to: 0.15; duration: 520; easing.type: Easing.InOutSine }
                        NumberAnimation { from: 0.15; to: 1; duration: 520; easing.type: Easing.InOutSine }
                    }
                }
                clip: true
                onTextChanged: { win.selected = 0; FileSearch.search(text.startsWith(">") ? "" : text) }
                Keys.onPressed: (e) => win.onKey(e)
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    visible: !query.text
                    width: parent.width; elide: Text.ElideRight
                    text: qsTr("Search apps, settings and files")
                    font: query.font; color: Theme.muted
                }
            }
            // Key hint at the right: what the Windows key does next
            Row {
                id: hintKey
                anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                spacing: 8
                Text {
                    visible: !win.full && field.width > 410
                    anchors.verticalCenter: parent.verticalCenter
                    text: qsTr("all apps"); font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted
                }
                Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: hintT.width + 14; height: 22; radius: Theme.r(5)
                    color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.04); border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.14)
                    Text { id: hintT; anchors.centerIn: parent; text: win.full ? "Esc" : "Win"; font.family: Theme.mono; font.pixelSize: 10; color: Theme.silver }
                }
            }
            // Opening sweep: one bright streak runs along the bar's lower edge, then stops.
            Item {
                visible: !win.full && win.fancy
                anchors { left: parent.left; right: parent.right; bottom: parent.bottom }
                height: 1
                clip: true
                Rectangle {
                    id: sweep
                    width: 160; height: 1; x: -160
                    gradient: Gradient {
                        orientation: Gradient.Horizontal
                        GradientStop { position: 0.0; color: "transparent" }
                        GradientStop { position: 0.5; color: Theme.accentText }
                        GradientStop { position: 1.0; color: "transparent" }
                    }
                }
                NumberAnimation { id: sweepAnim; target: sweep; property: "x"; from: -160; to: field.width; duration: 650; easing.type: Easing.OutCubic }
            }
        }

        Row {
            id: compactTabs
            visible: win.stacked && !win.typing
            anchors { left: field.left; right: field.right; top: field.bottom; topMargin: 9 }
            spacing: 4
            height: 32
            Repeater {
                model: [qsTr("Apps"), qsTr("Categories"), qsTr("More")]
                Rectangle {
                    required property int index
                    required property string modelData
                    readonly property bool chosen: win.compactPage === index
                    width: (compactTabs.width - 8) / 3; height: 32
                    radius: Theme.radiusControl
                    color: chosen ? Theme.accentSoft : tabMouse.containsMouse ? Theme.hoverFill : "transparent"
                    border.width: 1; border.color: chosen ? Theme.selectedEdge : "transparent"
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    Text {
                        anchors.centerIn: parent; width: parent.width - 6
                        horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
                        text: modelData; color: parent.chosen ? Theme.primary : Theme.silver
                        font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.Medium
                    }
                    MouseArea {
                        id: tabMouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                        onClicked: { win.compactPage = index; query.forceActiveFocus() }
                    }
                }
            }
        }
        Item {
            id: body
            anchors {
                left: parent.left; right: parent.right
                top: win.flip ? parent.top : field.bottom
                bottom: win.flip ? field.top : parent.bottom
                topMargin: compactTabs.visible ? 46 : win.full ? 8 : win.flip ? 0 : 6
                bottomMargin: win.flip ? 6 : 0
            }
            visible: win.full || win.typing
            opacity: win.pop
            transform: Translate { y: (1 - win.pop) * 8 }

            // hairline between the search bar and its results
            Rectangle {
                visible: !win.full
                x: 14; width: parent.width - 28; height: 1
                y: win.flip ? parent.height - 1 : 0
                color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)
            }

            // Left: categories + user
            Flickable {
                id: categories
                visible: win.full && (!win.stacked || win.compactPage === 1)
                x: 18; y: 10
                width: win.stacked ? body.width - 36 : 172
                height: Math.max(1, body.height - (body.height >= 218 ? 68 : 18))
                contentHeight: catsCol.implicitHeight
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                Column {
                    id: catsCol
                    width: categories.width
                    spacing: 2
                    Repeater {
                        model: win.cats
                        Rectangle {
                            required property var modelData
                            width: catsCol.width; height: 36; radius: Theme.r(10)
                            readonly property bool on: win.cat === modelData.id && !win.typing
                            color: on ? Theme.alpha(Theme.accent, 0.16) : (cma.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) : "transparent")
                            Behavior on color { ColorAnimation { duration: Theme.respond } }
                            // the chosen group: a thin violet bar at the left edge
                            Rectangle { visible: parent.on; width: 2; height: 16; anchors.verticalCenter: parent.verticalCenter; color: Theme.accentText }
                            Row {
                                x: 12; anchors.verticalCenter: parent.verticalCenter
                                spacing: 10
                                LineIcon { anchors.verticalCenter: parent.verticalCenter; name: modelData.i; size: 16
                                           color: parent.parent.on ? Theme.accentText : (cma.containsMouse ? Theme.primary : Theme.silver) }
                                Text { anchors.verticalCenter: parent.verticalCenter; text: modelData.t; font.family: Theme.ui; font.pixelSize: 13
                                       font.weight: parent.parent.on ? Font.Medium : Font.Normal
                                       width: catsCol.width - 46; elide: Text.ElideRight
                                       color: parent.parent.on || cma.containsMouse ? Theme.primary : Theme.silver }
                            }
                            MouseArea { id: cma; anchors.fill: parent; hoverEnabled: true; onClicked: { query.text = ""; win.cat = modelData.id; win.compactPage = 0; query.forceActiveFocus() } }
                        }
                    }
                }
            }
            Row {
                visible: categories.visible && body.height >= 218
                x: 26; anchors { bottom: parent.bottom; bottomMargin: 18 }
                spacing: 10
                Rectangle {
                    width: 36; height: 36; radius: Theme.r(18)
                    gradient: Gradient {
                        GradientStop { position: 0.0; color: Theme.accent }
                        GradientStop { position: 1.0; color: "#2A1366" }
                    }
                    Text { anchors.centerIn: parent; text: (Shell.userFullName || Shell.userName || "?").charAt(0).toUpperCase()
                           font.family: Theme.display; font.pixelSize: 15; font.weight: Font.Medium; color: "#FFFFFF" }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    width: catsCol.width - 46
                    Text { width: parent.width; elide: Text.ElideRight
                           text: Shell.userFullName || Shell.userName; font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold; color: Theme.primary }
                    Text { width: parent.width; elide: Text.ElideRight
                           text: qsTr("%1 mode").arg((Settings.environments().find(e => e.id === (Settings.values.environment || "default")) || { name: "Daily" }).name)
                           font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }
                }
            }

            // Middle: grid or results, between two hairlines
            Item {
                id: mid
                visible: !win.stacked || win.compactPage === 0
                x: win.full && !win.stacked ? 200 : 0
                width: win.full && !win.stacked ? body.width - 430 : body.width
                anchors { top: parent.top; bottom: parent.bottom }
                Rectangle { visible: win.full; width: 1; height: parent.height; color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) }
                Rectangle { visible: win.full; x: parent.width - 1; width: 1; height: parent.height; color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) }

                GridView {
                    id: grid
                    visible: win.full && !win.typing
                    anchors { fill: parent; leftMargin: 10; rightMargin: 10; topMargin: 12; bottomMargin: 12 }
                    clip: true
                    readonly property int cols: Math.max(1, Math.floor(width / 100))
                    cellWidth: Math.floor(width / cols); cellHeight: 104
                    model: win.gridApps
                    currentIndex: win.gridSel
                    highlightFollowsCurrentItem: true
                    highlightMoveDuration: Theme.respond
                    boundsBehavior: Flickable.StopAtBounds
                    // keyboard position: a violet-tinted tile that glides to the next app
                    highlight: Rectangle {
                        visible: win.kbNav
                        radius: Theme.r(12)
                        color: Theme.alpha(Theme.accent, 0.14)
                        border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.45)
                    }
                    delegate: Item {
                        id: tile
                        required property var modelData
                        required property int index
                        width: grid.cellWidth; height: grid.cellHeight
                        readonly property bool lit: gma.containsMouse || (win.kbNav && index === win.gridSel)
                        Rectangle {
                            anchors.fill: parent; anchors.margins: 2; radius: Theme.r(12)
                            color: gma.containsMouse ? Theme.hoverFill : "transparent"
                            Behavior on color { ColorAnimation { duration: Theme.respond } }
                        }
                        // Prime app key: dark chamfered tile, violet on hover; presses in slightly
                        Item {
                            id: keyBox
                            width: 50; height: 50
                            anchors.horizontalCenter: parent.horizontalCenter
                            y: 14
                            scale: Theme.fluid && gma.pressed ? 0.955 : 1
                            transform: Translate {
                                y: Theme.fluid && tile.lit && !gma.pressed ? -2 : 0
                                Behavior on y { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
                            }
                            Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                            Shape {
                                anchors.fill: parent
                                preferredRendererType: Shape.CurveRenderer
                                ShapePath {
                                    strokeColor: tile.lit ? Theme.alpha(Theme.accentText, 0.55) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1); strokeWidth: 1
                                    fillGradient: LinearGradient {
                                        x1: 0; y1: 0; x2: 50; y2: 50
                                        GradientStop { position: 0; color: tile.lit ? Qt.lighter(Theme.accent, 1.08) : Theme.raised2 }
                                        GradientStop { position: 1; color: tile.lit ? Qt.darker(Theme.accent, 1.34) : Theme.surface }
                                    }
                                    // square tile with the RIVEN cut corner (rounded only with "Rounded corners")
                                    startX: Theme.r(14) + 0.5; startY: 0.5
                                    PathLine { x: 41; y: 0.5 }
                                    PathLine { x: 49.5; y: 9 }
                                    PathLine { x: 49.5; y: 49.5 - Theme.r(13.5) }
                                    PathArc { x: 49.5 - Theme.r(13.5); y: 49.5; radiusX: Theme.r(13.5); radiusY: Theme.r(13.5) }
                                    PathLine { x: 0.5 + Theme.r(13.5); y: 49.5 }
                                    PathArc { x: 0.5; y: 49.5 - Theme.r(13.5); radiusX: Theme.r(13.5); radiusY: Theme.r(13.5) }
                                    PathLine { x: 0.5; y: 0.5 + Theme.r(13.5) }
                                    PathArc { x: 0.5 + Theme.r(13.5); y: 0.5; radiusX: Theme.r(13.5); radiusY: Theme.r(13.5) }
                                }
                            }
                            AppIcon { anchors.centerIn: parent; name: tile.modelData.iconName || ""; size: 32 }
                        }
                        Text {
                            anchors { top: keyBox.bottom; topMargin: 8; horizontalCenter: parent.horizontalCenter }
                            width: parent.width - 12; horizontalAlignment: Text.AlignHCenter
                            text: tile.modelData.name; textFormat: Text.PlainText; elide: Text.ElideRight; maximumLineCount: 2; wrapMode: Text.Wrap
                            font.family: Theme.ui; font.pixelSize: 12; lineHeight: 1.1; color: tile.lit ? "#FFFFFF" : Theme.primary
                        }
                        MouseArea {
                            id: gma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                            onClicked: { Apps.launch(tile.modelData.appId); Shell.closePanels() }
                        }
                    }
                    ScrollBar.vertical: RivenScrollBar { }
                }
                Text {
                    visible: grid.visible && grid.count === 0
                    anchors.centerIn: parent
                    text: qsTr("No apps in this group yet")
                    font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                }

                // Search results (Prime .pr-l-res rows)
                ListView {
                    id: resultList
                    visible: win.typing
                    anchors {
                        fill: parent
                        leftMargin: win.full ? 10 : 8; rightMargin: win.full ? 10 : 8
                        topMargin: win.full ? 12 : 6; bottomMargin: win.full ? 12 : 6
                    }
                    clip: true
                    spacing: 2
                    model: win.results
                    currentIndex: win.selected
                    // results above a bar near the bottom edge: the best match sits next to the field
                    verticalLayoutDirection: win.flip ? ListView.BottomToTop : ListView.TopToBottom
                    boundsBehavior: Flickable.StopAtBounds
                    // the keyboard selection: one tinted bar that glides between rows
                    highlightFollowsCurrentItem: true
                    highlightMoveDuration: Theme.fast
                    highlightResizeDuration: 0
                    highlight: Rectangle {
                        radius: Theme.r(10)
                        color: Theme.accentSoft
                        border.width: 1; border.color: Theme.selectedEdge
                        Rectangle { x: 1; radius: Theme.r(1.5); width: 3; height: parent.height - 16; anchors.verticalCenter: parent.verticalCenter; color: Theme.accentText }
                    }
                    delegate: Item {
                        required property var modelData
                        required property int index
                        id: resRow
                        width: resultList.width; height: 52
                        Rectangle {
                            anchors.fill: parent; radius: Theme.r(10)
                            color: rma.containsMouse && index !== win.selected ? Theme.hoverFill : "transparent"
                            Behavior on color { ColorAnimation { duration: Theme.respond } }
                        }
                        // rows drop in quickly, one after another (not on the software renderer)
                        transform: Translate { id: dropIn; y: 0 }
                        Component.onCompleted: if (win.fancy && index < 8) dropAnim.start()
                        ParallelAnimation {
                            id: dropAnim
                            NumberAnimation { target: resRow; property: "opacity"; from: 0; to: 1; duration: Theme.transition(110 + resRow.index * 9) }
                            NumberAnimation { target: dropIn; property: "y"; from: win.flip ? 6 : -6; to: 0; duration: Theme.transition(110 + resRow.index * 9); easing.type: Easing.OutCubic }
                        }
                        Rectangle {
                            id: resIco
                            x: 12; anchors.verticalCenter: parent.verticalCenter
                            width: 34; height: 34; radius: Theme.r(9)
                            color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
                            border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
                            AppIcon { anchors.centerIn: parent; name: modelData.icon || ""; size: 24 }
                        }
                        Column {
                            anchors { left: resIco.right; leftMargin: 12; right: kindTag.left; rightMargin: 10; verticalCenter: parent.verticalCenter }
                            spacing: 1
                            Text { width: parent.width; elide: Text.ElideRight; textFormat: Text.PlainText; maximumLineCount: 1; text: modelData.title; font.family: modelData.kind === "calc" ? Theme.display : Theme.ui
                                   font.pixelSize: modelData.kind === "calc" ? 17 : 13; font.weight: Font.Medium; color: Theme.primary }
                            Text { width: parent.width; elide: Text.ElideMiddle; textFormat: Text.PlainText; maximumLineCount: 1; visible: !!modelData.sub; text: modelData.sub || ""
                                   font.family: modelData.kind === "file" || modelData.kind === "run" ? Theme.mono : Theme.ui; font.pixelSize: 11; color: Theme.muted }
                        }
                        Text {
                            id: kindTag
                            anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                            text: index === win.selected ? qsTr("enter") : (({ app: "app", setting: "setting", file: "file", calc: "calc", run: "command", web: "web", hint: "shortcut", snippet: "text", convert: "convert" })[modelData.kind] || modelData.kind)
                            font.family: Theme.mono; font.pixelSize: 9; font.letterSpacing: 1; font.capitalization: Font.AllUppercase
                            color: index === win.selected ? Theme.accentText : Theme.muted
                        }
                        MouseArea { id: rma; anchors.fill: parent; hoverEnabled: true; onClicked: win.activate(modelData) }
                    }
                    Text {
                        visible: win.results.length === 0
                        textFormat: Text.PlainText
                        anchors.centerIn: parent
                        width: parent.width - 24; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
                        text: FileSearch.busy ? qsTr("Searching…") : qsTr("Nothing found for “%1”").arg(query.text.trim())
                        font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                    }
                }
            }

            // Right: recent, quick actions, power
            Flickable {
                id: actionsPane
                visible: win.full && (!win.stacked || win.compactPage === 2)
                x: win.stacked ? 18 : body.width - 216; y: 8
                width: win.stacked ? body.width - 36 : 198
                height: Math.max(1, powerRow.y - 16)
                contentHeight: side.implicitHeight
                boundsBehavior: Flickable.StopAtBounds
                clip: true
                Column {
                    id: side
                    width: actionsPane.width
                    spacing: 2
                    SideHead { text: qsTr("Recent") }
                    Repeater {
                        model: Extras.recent
                        SideButton {
                            required property var modelData
                            icon: modelData.dir ? "folder" : "filetext"; text: modelData.name
                            onClicked: { FileSearch.open(modelData.path); Shell.closePanels() }
                        }
                    }
                    Text {
                        visible: Extras.recent.length === 0
                        width: parent.width; wrapMode: Text.Wrap
                        leftPadding: 8; topPadding: 2; bottomPadding: 4
                        text: qsTr("Files you open show up here.")
                        font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted
                    }
                    SideHead { text: qsTr("Quick actions") }
                    SideButton { icon: "camera"; text: qsTr("Screenshot"); onClicked: { Shell.closePanels(); Shell.screenshot() } }
                    SideButton { icon: "lock"; text: qsTr("Lock screen"); onClicked: { Shell.closePanels(); Power.lock() } }
                    SideButton { icon: "sliders"; text: qsTr("Personalize"); onClicked: { Shell.closePanels(); Shell.openControlCenter("appearance") } }
                }
            }
            Row {
                id: powerRow
                visible: actionsPane.visible
                anchors { right: parent.right; rightMargin: 18; bottom: parent.bottom; bottomMargin: 18 }
                spacing: 6
                PowerKey { icon: "moon"; tip: qsTr("Sleep"); visible: Power.canSuspend; onClicked: { Shell.closePanels(); Power.suspend() } }
                PowerKey { icon: "refresh"; tip: qsTr("Restart"); onClicked: confirmMenu.ask(qsTr("Restart now"), "system-reboot", () => Power.reboot(), x) }
                PowerKey { icon: "power"; tip: qsTr("Shut down"); onClicked: confirmMenu.ask(qsTr("Shut down now"), "system-shutdown", () => Power.powerOff(), x) }
            }
        }

        // Restart and shut down close every app: one more click to confirm (a stray click on
        // the power menu used to end the session with unsaved work). Sign out lives in this menu too.
        RivenMenu {
            id: confirmMenu
            function ask(label, icon, act, px) {
                model = [
                    { text: label, icon: icon, danger: true, action: act },
                    { text: qsTr("Sign out"), icon: "system-log-out", action: () => Shell.logout() },
                    { text: qsTr("Cancel"), icon: "dialog-cancel", action: () => {} }
                ]
                Qt.callLater(() => popupAbove(panel.width - 120, body.y + powerRow.y))
            }
        }
    }

    // The panel outline (square or rounded, with the cut top-right corner) as a stroke, for the glow.
    component Outline: Shape {
        id: ol
        property real stroke: 2
        property color color: Theme.accentText
        property real rr: 0          // corner radius and cut size of the outlined surface
        property real cc: 0
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: ol.color; strokeWidth: ol.stroke
            fillColor: "transparent"; joinStyle: ShapePath.RoundJoin
            startX: ol.rr; startY: 0
            PathLine { x: ol.width - ol.cc; y: 0 }
            PathLine { x: ol.width; y: ol.cc }
            PathLine { x: ol.width; y: ol.height - ol.rr }
            PathArc { x: ol.width - ol.rr; y: ol.height; radiusX: ol.rr; radiusY: ol.rr }
            PathLine { x: ol.rr; y: ol.height }
            PathArc { x: 0; y: ol.height - ol.rr; radiusX: ol.rr; radiusY: ol.rr }
            PathLine { x: 0; y: ol.rr }
            PathArc { x: ol.rr; y: 0; radiusX: ol.rr; radiusY: ol.rr }
        }
    }
    component SideHead: Text {
        topPadding: 8; bottomPadding: 4; leftPadding: 8
        font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.DemiBold; font.letterSpacing: 1.4; font.capitalization: Font.AllUppercase
        color: Theme.muted
    }
    component SideButton: Rectangle {
        id: sb
        property string icon: ""
        property string text: ""
        signal clicked()
        width: parent ? parent.width : 200; height: 32; radius: Theme.r(8)
        color: sbm.pressed ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1) : sbm.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) : "transparent"
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        Row {
            x: 8; anchors.verticalCenter: parent.verticalCenter
            spacing: 10
            LineIcon { anchors.verticalCenter: parent.verticalCenter; name: sb.icon; size: 15; color: sbm.containsMouse ? Theme.primary : Theme.silver }
            Text { anchors.verticalCenter: parent.verticalCenter; width: sb.width - 40; elide: Text.ElideMiddle; textFormat: Text.PlainText; maximumLineCount: 1; text: sb.text
                   font.family: Theme.ui; font.pixelSize: 12; color: sbm.containsMouse ? Theme.primary : Theme.silver }
        }
        MouseArea { id: sbm; anchors.fill: parent; hoverEnabled: true; onClicked: sb.clicked() }
    }
    component PowerKey: Rectangle {
        id: pk
        property string icon: ""
        property string tip: ""
        signal clicked()
        width: 36; height: 36; radius: Theme.r(10)
        color: pkm.containsMouse ? Qt.rgba(1, 100 / 255, 112 / 255, 0.14) : "transparent"
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        border.width: 1; border.color: pkm.containsMouse ? Qt.rgba(1, 100 / 255, 112 / 255, 0.35) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)
        scale: Theme.fluid && pkm.pressed ? 0.955 : 1
        Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
        LineIcon { anchors.centerIn: parent; name: pk.icon; size: 16; color: pkm.containsMouse ? "#FF8B95" : Theme.silver }
        MouseArea { id: pkm; anchors.fill: parent; hoverEnabled: true; onClicked: pk.clicked() }
        // tooltip above the key
        Rectangle {
            visible: opacity > 0
            opacity: pkm.containsMouse ? 1 : 0
            Behavior on opacity { NumberAnimation { duration: Theme.respond } }
            anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.top; bottomMargin: 8 }
            width: pkT.width + 16; height: 22; radius: Theme.r(6)
            color: Theme.backdropDeep; border.width: 1; border.color: Theme.lineStrong
            Text { id: pkT; anchors.centerIn: parent; text: pk.tip; font.family: Theme.ui; font.pixelSize: 11; color: Theme.primary }
        }
    }
}
