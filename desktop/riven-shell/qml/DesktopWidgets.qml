import QtQuick
import Riven.Core
import Riven.UI

// Desktop widgets. Off by default; each widget is its own tile: drag it anywhere by its grip, change it
// (gear) or remove it (close) from the bar that appears when you point at it, or right-click it. "Widgets…"
// (right-click the desktop) adds or removes any of them. Positions are saved per widget
// (Settings: widgets = order, widgetPos = { id: { x, y } } as fractions of the free desktop area).
Item {
    id: root
    property bool revealed: true
    readonly property int cardWidth: Math.min(300, Math.max(1, width))
    readonly property var enabled_: Settings.values.widgets || []
    readonly property var catalog: [
        { id: "clock", t: qsTr("Clock"), d: qsTr("Big clock: digital, analog, minimal, words or binary") },
        { id: "weather", t: qsTr("Weather"), d: qsTr("Temperature and sky for your place") },
        { id: "calendar", t: qsTr("Calendar"), d: qsTr("This month at a glance") },
        { id: "system", t: qsTr("System"), d: qsTr("Processor, memory and temperature, live") },
        { id: "battery", t: qsTr("Battery"), d: qsTr("Charge and time left") },
        { id: "disk", t: qsTr("Storage"), d: qsTr("Free space on your drives") },
        { id: "netspeed", t: qsTr("Network speed"), d: qsTr("Download and upload right now") },
        { id: "network", t: qsTr("Network"), d: qsTr("Connection and address") },
        { id: "gaming", t: qsTr("Gaming"), d: qsTr("Performance mode and game stats") },
        { id: "dev", t: qsTr("Developer"), d: qsTr("Git status of your projects") },
        { id: "notes", t: qsTr("Sticky note"), d: qsTr("A note that stays on the desktop") },
        { id: "todo", t: qsTr("To-do"), d: qsTr("A short checklist") },
        { id: "pomodoro", t: qsTr("Focus timer"), d: qsTr("25-minute focus sessions") },
        { id: "countdown", t: qsTr("Countdown"), d: qsTr("Days until a date you pick") },
        { id: "worldtime", t: qsTr("World clock"), d: qsTr("Time in other cities") },
        { id: "quote", t: qsTr("Quote"), d: qsTr("A new quote every day") },
        { id: "mode", t: qsTr("Mode"), d: qsTr("Switch between your dock modes") },
        { id: "status", t: qsTr("Status"), d: qsTr("Security, privacy and updates") }
    ]
    function info(id) { for (const c of catalog) if (c.id === id) return c; return { id: id, t: id, d: "" } }
    function has(id) { return enabled_.indexOf(id) >= 0 }
    function settable(id) { return id === "clock" || id === "weather" || id === "countdown" }
    // "NVIDIA Corporation GB206 [GeForce RTX 5060 Ti]" -> "GeForce RTX 5060 Ti"; "" when the adapter is unknown
    function shortGpu(m) {
        if (!m || m === "Unknown display adapter") return ""
        const b = m.match(/\[([^\]]+)\]\s*$/)
        let s = b ? b[1] : m.replace(/Corporation|Advanced Micro Devices, Inc\.|Intel Corporation|, Inc\./g, "").trim()
        return s.split("/")[0].trim()
    }
    function add(id) { if (!has(id)) Settings.set("widgets", enabled_.concat([id])) }
    function remove(id) {
        Settings.set("widgets", enabled_.filter(w => w !== id))
        const p = Object.assign({}, Settings.values.widgetPos || {}); delete p[id]; Settings.set("widgetPos", p)
    }
    function savePos(id, x, y, w, h) {
        const p = Object.assign({}, Settings.values.widgetPos || {})
        p[id] = { x: Math.max(0, Math.min(1, x / Math.max(1, root.width - w))), y: Math.max(0, Math.min(1, y / Math.max(1, root.height - h))) }
        Settings.set("widgetPos", p)
    }
    function resetLayout() { Settings.set("widgetPos", {}) }
    function openGallery() { gallery.sel = 0; gallery.open = true; gallery.forceActiveFocus() }
    function closeGallery() { gallery.open = false }

    // The desktop surface normally takes no keyboard. While a field is used (note, to-do, countdown) or the
    // gallery / settings popover is open it asks for keyboard focus on demand, and gives it back afterwards.
    property bool pressGrab: false
    readonly property bool typing: !!Window.activeFocusItem && Window.activeFocusItem.cursorRectangle !== undefined
    readonly property bool wantsKeys: visible && (pressGrab || typing || gallery.open || settingsPop.visible)
    onWantsKeysChanged: {
        const w = Window.window
        if (!w) return
        Shell.setDockKeyboard(w, wantsKeys)
        if (wantsKeys) w.requestActivate()
    }
    function grabKeys(field) { pressGrab = true; graceTimer.restart(); field.forceActiveFocus() }
    // a click on the bare desktop: leave any field and close the popover
    function dismiss() { settingsPop.visible = false; pressGrab = false; root.forceActiveFocus() }
    Timer { id: graceTimer; interval: 1500; onTriggered: root.pressGrab = false }
    Shortcut {
        sequence: "Escape"; enabled: gallery.open || settingsPop.visible
        onActivated: { if (settingsPop.visible) settingsPop.visible = false; else gallery.open = false; root.forceActiveFocus() }
    }

    // Shared clock for the calendar, quote, world clock and countdown: one tick on every minute boundary.
    property date now: new Date()
    function minuteTick() {
        const d = new Date()
        now = d
        minuteTimer.interval = Math.max(1000, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50)
        if (visible) minuteTimer.restart()
    }
    onVisibleChanged: if (visible) minuteTick(); else minuteTimer.stop()
    Component.onCompleted: minuteTick()
    Timer { id: minuteTimer; repeat: false; onTriggered: root.minuteTick() }
    // "h:mm[:ss] AP" or "HH:mm[:ss]" by the 24-hour setting (as in the notifications)
    function timeFormat(seconds) {
        return Settings.values.clock24h ? (seconds ? "HH:mm:ss" : "HH:mm") : (seconds ? "h:mm:ss AP" : "h:mm AP")
    }
    function isoDate(d) { return Qt.formatDate(d, "yyyy-MM-dd") }
    function defaultCountdown() { const d = new Date(); d.setDate(d.getDate() + 30); return isoDate(d) }
    readonly property var envList: Settings.environments()
    function modeIcon(id) {
        const e = envList.find(x => x.id === id)
        return (e && e.icon) || ({ "default": "home", "work": "note", "gaming": "gaming", "cyber": "security", "creator": "brush",
                                   "developer": "code", "privacy": "privacy", "school": "filetext" })[id] || "home"
    }
    // Unplaced widgets stack in a column at the top right (the Prime layout). When the column reaches the
    // bottom of the free desktop, the next widget starts a new column to its left (never off the screen).
    readonly property int gap: 12
    property int layoutRev: 0          // bumps when a widget's height changes
    function autoPos(index) {
        layoutRev
        let x = root.width - root.cardWidth, y = 0
        for (let i = 0; i <= index; ++i) {
            const it = rep.itemAt(i)
            if (!it || it.placed) continue
            if (y > 0 && y + it.height > root.height) { y = 0; x -= root.cardWidth + root.gap }
            if (i === index) break
            y += it.height + root.gap
        }
        return { x: Math.max(0, x), y: y }
    }
    function autoX(index) { return autoPos(index).x }
    function autoY(index) { return autoPos(index).y }

    Repeater {
        id: rep
        model: root.enabled_
        delegate: Item {
            id: tile
            required property string modelData
            required property int index
            readonly property var pos: (Settings.values.widgetPos || {})[modelData]
            readonly property bool placed: !!pos
            readonly property bool hasSettings: root.settable(modelData)
            width: root.cardWidth
            height: body.item ? body.item.height : 0
            onHeightChanged: Qt.callLater(() => root.layoutRev++)
            x: placed ? pos.x * (root.width - width) : root.autoX(index)
            y: placed ? pos.y * (root.height - height) : root.autoY(index)
            z: grip.active ? 10 : hover.hovered ? 5 : 1

            Loader {
                id: body
                width: parent.width
                sourceComponent: ({ clock: clockW, weather: weatherW, system: systemW, gaming: gamingW, dev: devW, network: netW, calendar: calendarW, battery: batteryW,
                                   notes: notesW, pomodoro: pomodoroW, quote: quoteW, disk: diskW, netspeed: speedW, worldtime: worldW,
                                   countdown: countdownW, todo: todoW, mode: modeW, status: statusW })[tile.modelData] || null
                opacity: root.revealed ? 1 : 0
                Behavior on opacity { SequentialAnimation { PauseAnimation { duration: Theme.ms(80 * tile.index) } NumberAnimation { duration: Theme.base } } }
            }
            HoverHandler { id: hover }
            // a MouseArea (not a passive TapHandler) so the right click stops here and the desktop menu stays shut
            MouseArea {
                anchors.fill: parent
                acceptedButtons: Qt.RightButton
                onClicked: (ev) => { tileMenu.target = tile.modelData; tileMenu.popupAt(tile.x + ev.x, tile.y + ev.y) }
            }

            // edit bar: appears on hover, top-right of this widget only. One solid segmented strip, so it
            // reads as a control laid over the card rather than text running into the card's own header.
            Rectangle {
                anchors.fill: bar
                anchors.margins: -1
                radius: Theme.r(6)
                color: Theme.backdrop
                border.width: 1; border.color: Theme.lineStrong
                opacity: bar.opacity
                visible: bar.visible
            }
            Row {
                id: bar
                anchors { right: parent.right; top: parent.top; margins: 8 }
                spacing: 0
                opacity: hover.hovered || grip.active ? 1 : 0
                visible: opacity > 0
                Behavior on opacity { NumberAnimation { duration: Theme.base; easing.type: Easing.OutCubic } }
                EditKey {
                    glyph: "tile"; tip: qsTr("Drag to move")
                    DragHandler {
                        id: grip
                        target: tile
                        cursorShape: Qt.SizeAllCursor
                        xAxis.minimum: 0; xAxis.maximum: root.width - tile.width
                        yAxis.minimum: 0; yAxis.maximum: Math.max(0, root.height - tile.height)
                        onActiveChanged: if (!active) {
                            root.savePos(tile.modelData, tile.x, tile.y, tile.width, tile.height)
                            tile.x = Qt.binding(() => tile.placed ? tile.pos.x * (root.width - tile.width) : root.autoX(tile.index))
                            tile.y = Qt.binding(() => tile.placed ? tile.pos.y * (root.height - tile.height) : root.autoY(tile.index))
                        }
                    }
                }
                EditKey { glyph: "settings"; tip: qsTr("Change"); visible: tile.hasSettings; onClicked: settingsPop.openFor(tile.modelData, tile) }
                EditKey { glyph: "close"; tip: qsTr("Remove"); onClicked: root.remove(tile.modelData) }
            }
        }
    }

    component EditKey: Rectangle {
        id: key
        property string glyph: ""
        property string tip: ""
        property bool framed: false          // standalone key (own border); in the edit strip the strip is the frame
        signal clicked()
        width: 28; height: 28; radius: Theme.r(6)
        color: keyMouse.containsMouse ? Theme.raised2 : (framed ? Theme.raised : "transparent")
        border.width: framed ? 1 : 0; border.color: Theme.lineStrong
        LineIcon { anchors.centerIn: parent; name: key.glyph; size: 14
                   color: keyMouse.containsMouse ? Theme.primary : Theme.silver }
        MouseArea {
            id: keyMouse; anchors.fill: parent; hoverEnabled: true
            acceptedButtons: key.glyph === "tile" ? Qt.NoButton : Qt.LeftButton   // the move key: its DragHandler takes the press
            cursorShape: key.glyph === "tile" ? Qt.SizeAllCursor : Qt.PointingHandCursor; onClicked: key.clicked()
        }
    }

    RivenMenu {
        id: tileMenu
        property string target: ""
        model: [
            { text: qsTr("Change…"), icon: "configure", enabled: root.settable(tileMenu.target),
              action: () => settingsPop.openFor(tileMenu.target, null) },
            { text: qsTr("Move to top"), icon: "go-top", action: () => { const l = root.enabled_.filter(w => w !== tileMenu.target); l.unshift(tileMenu.target); Settings.set("widgets", l) } },
            { text: qsTr("Back in column"), icon: "view-list-details", action: () => { const p = Object.assign({}, Settings.values.widgetPos || {}); delete p[tileMenu.target]; Settings.set("widgetPos", p) } },
            { separator: true },
            { text: qsTr("Widgets…"), icon: "view-grid", action: () => root.openGallery() },
            { text: qsTr("Remove"), icon: "list-remove", danger: true, action: () => root.remove(tileMenu.target) }
        ]
    }

    // ------------------------------------------------------------- per-widget settings
    // a click anywhere outside the popover closes it
    MouseArea {
        anchors.fill: parent
        z: 19
        visible: settingsPop.visible
        acceptedButtons: Qt.LeftButton | Qt.RightButton
        onPressed: root.dismiss()
    }
    Glass {
        id: settingsPop
        property string which: ""
        function openFor(id, tileItem) {
            which = id
            if (id === "countdown") {
                cdName.text = Settings.values.countdownLabel || qsTr("My event")
                cdDate.text = Settings.values.countdownDate || root.defaultCountdown()
                cdName.cursorPosition = 0
            }
            const t = tileItem || rep.itemAt(root.enabled_.indexOf(id))
            x = t ? Math.max(0, Math.min(root.width - width, t.x - width - 12)) : Math.max(0, root.width - width - root.cardWidth - 12)
            y = t ? Math.max(0, Math.min(root.height - height, t.y)) : 0
            visible = true
        }
        visible: false
        z: 20
        width: Math.min(270, root.width); height: setCol.implicitHeight + 28
        radius: Theme.radiusPanel; elevation: 2; tint: Theme.raised
        Column {
            id: setCol
            x: 14; y: 14; width: parent.width - 28; spacing: 4
            Text { text: root.info(settingsPop.which).t; font.family: Theme.display; font.pixelSize: 15; color: Theme.primary; bottomPadding: 4 }
            Repeater {
                model: settingsPop.which === "clock" ? [["digital", qsTr("Digital")], ["analog", qsTr("Analog")], ["minimal", qsTr("Minimal")], ["words", qsTr("In words")], ["binary", qsTr("Binary")]] : []
                delegate: OptionRow {
                    required property var modelData
                    radio: true
                    label: modelData[1]
                    checked: (Settings.values.clockStyle || "digital") === modelData[0]
                    onPick: Settings.set("clockStyle", modelData[0])
                }
            }
            OptionRow { visible: settingsPop.which === "clock"; label: qsTr("24-hour clock"); checked: !!Settings.values.clock24h; onPick: Settings.set("clock24h", !Settings.values.clock24h) }
            OptionRow { visible: settingsPop.which === "clock"; label: qsTr("Show seconds"); checked: !!Settings.values.showSeconds; onPick: Settings.set("showSeconds", !Settings.values.showSeconds) }
            OptionRow { visible: settingsPop.which === "weather"; label: qsTr("Weather on the desktop"); checked: Settings.values.weatherOnDesktop !== false
                        onPick: Settings.set("weatherOnDesktop", Settings.values.weatherOnDesktop === false) }
            OptionRow { visible: settingsPop.which === "weather"; label: qsTr("Pick the place in Weather…"); box: false
                        onPick: { settingsPop.visible = false; Apps.launch("org.kde.kweather.desktop") } }
            // Countdown: the name and the date, each in its own boxed field so they never run into each other
            Column {
                visible: settingsPop.which === "countdown"
                width: parent.width; spacing: 6; bottomPadding: 6
                Label { text: qsTr("Name") }
                Rectangle {
                    width: parent.width; height: 32; radius: Theme.r(6); color: Qt.rgba(0, 0, 0, 0.25); border.width: 1
                    border.color: cdName.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput { id: cdName; anchors { fill: parent; leftMargin: 10; rightMargin: 10 } verticalAlignment: TextInput.AlignVCenter; clip: true
                                color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13
                                selectionColor: Theme.accent; selectByMouse: true
                                TapHandler { onPressedChanged: if (pressed) root.grabKeys(cdName) }
                                // long names: show the start, not the end, whenever the field isn't being edited
                                onActiveFocusChanged: if (!activeFocus) cursorPosition = 0
                                Keys.onTabPressed: root.grabKeys(cdDate)
                                onEditingFinished: if (text.trim()) Settings.set("countdownLabel", text.trim()) }
                }
                Item { width: 1; height: 2 }
                Label { text: qsTr("Date (year-month-day)") }
                Rectangle {
                    width: parent.width; height: 32; radius: Theme.r(6); color: Qt.rgba(0, 0, 0, 0.25); border.width: 1
                    border.color: cdDate.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput { id: cdDate; anchors { fill: parent; leftMargin: 10; rightMargin: 10 } verticalAlignment: TextInput.AlignVCenter; clip: true
                                color: Theme.primary; font.family: Theme.mono; font.pixelSize: 13
                                selectionColor: Theme.accent; selectByMouse: true; inputMask: "9999-99-99"
                                TapHandler { onPressedChanged: if (pressed) root.grabKeys(cdDate) }
                                Keys.onTabPressed: root.grabKeys(cdName)
                                onEditingFinished: if (/^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(new Date(text).getTime())) Settings.set("countdownDate", text) }
                }
            }
            OptionRow { label: qsTr("Done"); box: false
                        onPick: { if (settingsPop.which === "countdown") { cdName.editingFinished(); cdDate.editingFinished() } settingsPop.visible = false } }
        }
    }
    component OptionRow: Rectangle {
        id: orow
        property string label: ""
        property bool checked: false
        property bool box: true
        property bool radio: false
        signal pick()
        width: parent ? parent.width : 220; height: 34; radius: Theme.r(6)
        color: om.containsMouse ? Theme.alpha(Theme.primary, 0.07) : "transparent"
        Behavior on color { ColorAnimation { duration: Theme.fast } }
        CheckMark {
            visible: orow.box; x: 8; anchors.verticalCenter: parent.verticalCenter
            size: 18; checked: orow.checked; radio: orow.radio; hovered: om.containsMouse
        }
        Text {
            x: orow.box ? 36 : 8; anchors.verticalCenter: parent.verticalCenter; width: parent.width - x - 8; elide: Text.ElideRight
            text: orow.label; font.family: Theme.ui; font.pixelSize: 13
            font.weight: orow.box && orow.checked ? Font.Medium : Font.Normal
            color: !orow.box ? Theme.accentText : Theme.primary
        }
        MouseArea { id: om; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: orow.pick() }
    }

    // ------------------------------------------------------------- the widget gallery (add / remove)
    Item {
        id: gallery
        property bool open: false
        property int sel: 0                  // keyboard selection (arrows, Enter toggles)
        function toggleSel() { const c = root.catalog[sel]; if (c) { if (root.has(c.id)) root.remove(c.id); else root.add(c.id) } }
        Keys.onLeftPressed: sel = Math.max(0, sel - 1)
        Keys.onRightPressed: sel = Math.min(root.catalog.length - 1, sel + 1)
        Keys.onUpPressed: sel = Math.max(0, sel - ggrid.columns)
        Keys.onDownPressed: sel = Math.min(root.catalog.length - 1, sel + ggrid.columns)
        Keys.onReturnPressed: toggleSel()
        Keys.onEnterPressed: toggleSel()
        Keys.onSpacePressed: toggleSel()
        anchors.fill: parent
        // fades and settles in (opacity + scale only: no relayout while it animates)
        opacity: open ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: Theme.riven; easing.type: Easing.OutCubic } }
        z: 30
        // a dim veil over the desktop (it fills the whole screen, past the widget area's margins)
        Rectangle { x: -root.x; y: -root.y; width: root.parent ? root.parent.width : root.width; height: root.parent ? root.parent.height : root.height
                    color: "#000000"; opacity: 0.45 }
        MouseArea { anchors.fill: parent; onClicked: gallery.open = false }   // click outside closes
        Glass {
            id: gpanel
            width: Theme.panelWidth(root.width, 800); height: Math.min(gcol.implicitHeight + 48, root.height - 16)
            anchors.centerIn: parent
            scale: gallery.open ? 1 : 0.98
            Behavior on scale { NumberAnimation { duration: Theme.riven; easing.type: Easing.OutCubic } }
            radius: Theme.radiusPanel; elevation: 3; tint: Theme.surface
            chamfer: true; cutSize: 18
            MouseArea { anchors.fill: parent }        // clicks inside stay inside
            Flickable {                                // scrolls when the screen is too short for the whole list
                anchors { fill: parent; margins: 24 }
                contentHeight: gcol.implicitHeight
                clip: true
                boundsBehavior: Flickable.StopAtBounds
            Column {
                id: gcol
                width: parent.width; spacing: 16
                Item {
                    width: parent.width; height: 44
                    Column {
                        anchors { left: parent.left; right: closeK.left; rightMargin: 16; verticalCenter: parent.verticalCenter }
                        spacing: 2
                        Text { text: qsTr("Widgets"); font.family: Theme.display; font.pixelSize: 22; font.weight: Font.Medium; color: Theme.primary }
                        Text {
                            width: parent.width; elide: Text.ElideRight
                            text: qsTr("Pick what shows on the desktop. Point at a widget to move, change or remove it.")
                            font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                        }
                    }
                    EditKey { id: closeK; framed: true; glyph: "close"; anchors.right: parent.right; anchors.top: parent.top; onClicked: gallery.open = false }
                }
                Rectangle { width: parent.width; height: 1; color: Theme.line }
                Grid {
                    id: ggrid
                    width: parent.width
                    columns: width > 600 ? 3 : width >= 408 ? 2 : 1
                    spacing: 8
                    Repeater {
                        model: root.catalog
                        delegate: Rectangle {
                            id: gtile
                            required property var modelData
                            required property int index
                            readonly property bool on: root.has(modelData.id)
                            readonly property bool kbd: gallery.activeFocus && gallery.sel === index
                            width: Math.floor((ggrid.width - (ggrid.columns - 1) * ggrid.spacing) / ggrid.columns); height: 64
                            radius: Theme.r(10)
                            color: gm.containsMouse || kbd ? Theme.raised2 : (on ? Theme.alpha(Theme.accent, 0.08) : Theme.raised)
                            border.width: kbd ? 2 : 1; border.color: kbd ? Theme.accentText : on ? Theme.alpha(Theme.accentText, 0.55) : Theme.line
                            Behavior on color { ColorAnimation { duration: Theme.fast } }
                            // icon square
                            Rectangle {
                                id: gico
                                x: 12; anchors.verticalCenter: parent.verticalCenter
                                width: 36; height: 36; radius: Theme.r(8)
                                color: gtile.on ? Theme.alpha(Theme.accent, 0.2) : Qt.rgba(1, 1, 1, 0.04)
                                border.width: 1; border.color: Theme.line
                                LineIcon { anchors.centerIn: parent; size: 18; name: root.glyphFor(gtile.modelData.id)
                                           color: gtile.on ? Theme.accentText : Theme.silver }
                            }
                            Column {
                                anchors { left: gico.right; leftMargin: 12; right: gbox.left; rightMargin: 10; verticalCenter: parent.verticalCenter }
                                spacing: 2
                                Text { text: gtile.modelData.t; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary; elide: Text.ElideRight; width: parent.width }
                                Text { text: gtile.modelData.d; font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted; elide: Text.ElideRight; width: parent.width; maximumLineCount: 2; wrapMode: Text.Wrap; lineHeight: 1.1 }
                            }
                            Rectangle {
                                id: gbox
                                anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                                width: 22; height: 22; radius: Theme.r(5)
                                color: gtile.on ? Theme.accent : "transparent"; border.width: 1; border.color: gtile.on ? Theme.accent : Theme.lineStrong
                                LineIcon { anchors.centerIn: parent; name: gtile.on ? "check" : "plus"; size: 14; color: gtile.on ? Theme.accentInk : Theme.silver }
                            }
                            MouseArea {
                                id: gm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                onClicked: { gallery.sel = gtile.index; gallery.forceActiveFocus(); gtile.on ? root.remove(gtile.modelData.id) : root.add(gtile.modelData.id) }
                            }
                        }
                    }
                }
                Item {
                    width: parent.width; height: 32
                    Row {
                        spacing: 8
                        PillKey { text: qsTr("Reset layout"); onClicked: root.resetLayout() }
                        PillKey { text: qsTr("Remove all"); onClicked: { Settings.set("widgets", []); Settings.set("widgetPos", {}) } }
                    }
                    Text {
                        anchors { right: doneK.left; rightMargin: 16; verticalCenter: parent.verticalCenter }
                        text: root.enabled_.length === 1 ? qsTr("1 widget on the desktop") : qsTr("%1 widgets on the desktop").arg(root.enabled_.length)
                        font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                    }
                    PillKey { id: doneK; anchors.right: parent.right; primary: true; text: qsTr("Done"); onClicked: gallery.open = false }
                }
            }
            }
        }
    }
    function glyphFor(id) {
        return ({ clock: "clock", weather: "sun", calendar: "calendar", system: "cpu", battery: "battery", disk: "disk",
                  netspeed: "transfer", network: "network", gaming: "gaming", dev: "code", notes: "note", todo: "list",
                  pomodoro: "gauge", countdown: "flame", worldtime: "globe2", quote: "chat", mode: "layers", status: "security" })[id] || "grid"
    }
    component PillKey: Rectangle {
        id: pk
        property string text: ""
        property bool primary: false
        signal clicked()
        width: Math.max(72, pkt.implicitWidth + 28); height: 32; radius: Theme.r(8)
        color: primary ? (pkm.containsMouse ? Qt.lighter(Theme.accent, 1.12) : Theme.accent) : (pkm.containsMouse ? Theme.raised2 : Theme.raised)
        border.width: primary ? 0 : 1; border.color: Theme.line
        Text { id: pkt; anchors.centerIn: parent; text: pk.text; font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.Medium
               color: pk.primary ? Theme.accentInk : Theme.primary }
        MouseArea { id: pkm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: pk.clicked() }
    }

    Component {
        id: weatherW
        Card {
            id: wxCard
            readonly property var wx: Settings.values.desktopWeather || null
            title: wx && wx.city ? wx.city : qsTr("Weather")
            Item {
                width: parent.width; height: wxCard.wx ? 48 : wxEmpty.height
                Text {
                    id: wxTemp
                    visible: !!wxCard.wx; anchors.verticalCenter: parent.verticalCenter
                    text: wxCard.wx ? wxCard.wx.temp + (wxCard.wx.deg || "°") : ""
                    font.family: Theme.display; font.pixelSize: 40; font.weight: Font.Light; font.features: { "tnum": 1 }; color: Theme.primary
                }
                Text {
                    visible: !!wxCard.wx; anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                    width: parent.width - wxTemp.implicitWidth - 16; horizontalAlignment: Text.AlignRight; elide: Text.ElideRight
                    text: wxCard.wx ? (wxCard.wx.text || wxCard.wx.kind) : ""; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                }
                Muted { id: wxEmpty; visible: !wxCard.wx; width: parent.width; text: qsTr("Pick a place in the Weather app.") }
                MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Apps.launch("org.kde.kweather.desktop") }
            }
        }
    }

    // ------------------------------------------------------------- widgets
    component Label: Text {
        font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.DemiBold; font.letterSpacing: 1.2; font.capitalization: Font.AllUppercase
        color: Theme.muted
    }
    // numbers: JetBrains Mono, tabular, so they stay crisp and don't jitter as they change
    component Value: Text {
        font.family: Theme.mono; font.pixelSize: 12; font.weight: Font.Medium; font.features: { "tnum": 1 }
        color: Theme.primary
    }
    component Muted: Text {
        font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
        wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
    }
    // Every widget card: 16 px padding all round, an optional small-caps header (with an optional note on
    // its right, e.g. a date), then the content. Prime .pr-w-card: dark glass, 1 px hairline.
    component Card: Glass {
        id: card
        default property alias content: inner.data
        property string title: ""
        property string meta: ""
        width: parent ? parent.width : 300
        height: Math.ceil(inner.y + inner.childrenRect.height + 16)
        radius: Theme.r(12)
        elevation: 1
        highlight: false
        tint: "#0C0C14"
        alpha: 0.74                     // the desktop is in the same surface: no blur behind it, so a fixed, readable tint
        border: Theme.ink(0.08)
        Label { id: cardTitle; x: 16; y: 16; width: parent.width - 32 - (cardMeta.visible ? cardMeta.implicitWidth + 12 : 0)
                elide: Text.ElideRight; text: card.title; visible: card.title.length > 0 }
        Text { id: cardMeta; anchors { right: parent.right; rightMargin: 16; verticalCenter: cardTitle.verticalCenter }
               visible: card.title.length > 0 && card.meta.length > 0; text: card.meta
               font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
        Item { id: inner; x: 16; y: card.title ? 40 : 16; width: parent.width - 32 }
    }
    component Meter: Item {
        id: meter
        property string label: ""
        property string value: ""
        property real frac: 0
        property color barColor: frac > 0.9 ? Theme.danger : frac > 0.75 ? Theme.warn : Theme.accent
        width: parent ? parent.width : 280
        height: 26
        Text { id: meterLabel; text: meter.label; y: 0; width: meter.width - meterValue.implicitWidth - 12; elide: Text.ElideRight
               font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
        Value { id: meterValue; text: meter.value; anchors.right: parent.right; anchors.verticalCenter: meterLabel.verticalCenter }
        Rectangle {
            y: 22; width: meter.width; height: 3; radius: Theme.r(1.5); color: Theme.alpha(Theme.primary, 0.08)
            // the fill grows by scaling (a transform, no relayout)
            Rectangle { width: parent.width; height: parent.height; radius: Theme.r(1.5); color: meter.barColor
                transform: Scale { xScale: Math.max(0, Math.min(1, meter.frac))
                    Behavior on xScale { NumberAnimation { duration: Theme.riven; easing.type: Easing.OutCubic } } } }
        }
    }

    Component {
        id: clockW
        Item {
            id: clockBox
            height: Math.ceil(dateText.y + dateText.height + 4)   // grows with the time (in words it may take two lines)
            property date now: new Date()
            // Add-on Center → Look: digital | analog | minimal | words | binary (Settings: clockStyle)
            readonly property string style: Settings.values.clockStyle || "digital"
            // Ticks only while the clock is on screen (Background hides the widgets under maximised and
            // full-screen windows). Each tick lands on the next second, or on the next minute when nothing
            // shows seconds (digital/minimal/words without "Show seconds"), so most of the time it wakes
            // once a minute instead of every second.
            readonly property bool perSecond: !!Settings.values.showSeconds || style === "analog" || style === "binary"
            function tick() {
                const d = new Date()
                now = d
                clockTick.interval = Math.max(20, perSecond ? 1000 - d.getMilliseconds() : 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()))
                if (visible) clockTick.restart(); else clockTick.stop()
            }
            onPerSecondChanged: tick()
            onVisibleChanged: tick()
            Component.onCompleted: tick()
            Timer { id: clockTick; repeat: false; onTriggered: clockBox.tick() }
            Text {
                id: time
                anchors.right: parent.right
                visible: clockBox.style === "digital" || clockBox.style === "minimal" || clockBox.style === "words"
                text: clockBox.style === "words" ? clockBox.inWords(clockBox.now)
                      : Qt.formatTime(parent.now, root.timeFormat(!!Settings.values.showSeconds))
                font.family: Theme.display; font.pixelSize: clockBox.style === "minimal" ? 44 : clockBox.style === "words" ? 30 : 64
                font.letterSpacing: clockBox.style === "digital" ? -2.5 : 0
                font.weight: clockBox.style === "minimal" ? Font.Thin : Font.Light; font.features: { "tnum": 1 }
                width: clockBox.width
                // in words: wrap (at most two lines); digits: shrink to fit the card instead of running past it
                wrapMode: clockBox.style === "words" ? Text.Wrap : Text.NoWrap; maximumLineCount: 2
                fontSizeMode: clockBox.style === "words" ? Text.FixedSize : Text.HorizontalFit; minimumPixelSize: 28
                horizontalAlignment: Text.AlignRight
                color: "#FFFFFF"
            }
            function inWords(d) {
                const n = [qsTr("twelve"), qsTr("one"), qsTr("two"), qsTr("three"), qsTr("four"), qsTr("five"), qsTr("six"),
                           qsTr("seven"), qsTr("eight"), qsTr("nine"), qsTr("ten"), qsTr("eleven")]
                const m = Math.round(d.getMinutes() / 5) * 5, h = d.getHours() % 12, nh = (h + 1) % 12
                if (m === 0 || m === 60) return qsTr("%1 o'clock").arg(m === 60 ? n[nh] : n[h])
                const words = { 5: qsTr("five past %1"), 10: qsTr("ten past %1"), 15: qsTr("quarter past %1"), 20: qsTr("twenty past %1"),
                                25: qsTr("twenty-five past %1"), 30: qsTr("half past %1"), 35: qsTr("twenty-five to %1"), 40: qsTr("twenty to %1"),
                                45: qsTr("quarter to %1"), 50: qsTr("ten to %1"), 55: qsTr("five to %1") }
                return words[m].arg(m > 30 ? n[nh] : n[h])
            }
            Canvas {
                id: analog
                visible: clockBox.style === "analog"
                anchors.right: parent.right; width: 150; height: 150
                property int sec: clockBox.now.getSeconds()
                onSecChanged: if (visible) requestPaint()
                onPaint: {
                    const c = getContext("2d"); c.reset(); const r = 70, cx = 75, cy = 75, d = clockBox.now
                    c.strokeStyle = Theme.alpha(Theme.primary, 0.25); c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke()
                    for (let i = 0; i < 12; ++i) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.sin(a) * (r - 8), cy - Math.cos(a) * (r - 8))
                        c.lineTo(cx + Math.sin(a) * (r - 2), cy - Math.cos(a) * (r - 2)); c.stroke() }
                    const hand = (a, len, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(cx, cy)
                        c.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); c.stroke() }
                    hand((d.getHours() % 12 + d.getMinutes() / 60) * Math.PI / 6, 38, 5, Theme.primary)
                    hand((d.getMinutes() + d.getSeconds() / 60) * Math.PI / 30, 56, 3, Theme.primary)
                    hand(d.getSeconds() * Math.PI / 30, 60, 1.5, Theme.accentText)
                }
            }
            Grid {
                id: binary
                visible: clockBox.style === "binary"
                anchors.right: parent.right; columns: 6; spacing: 8
                readonly property var digits: { const t = Qt.formatTime(clockBox.now, "HHmmss"); return t.split("").map(Number) }
                Repeater {
                    model: 24          // 4 bit-rows x 6 digits, top row = 8
                    Rectangle {
                        required property int index
                        readonly property int bit: 3 - Math.floor(index / 6)
                        readonly property int digit: binary.digits[index % 6]
                        width: 16; height: 16; radius: Theme.r(8)
                        color: (digit >> bit) & 1 ? Theme.accentText : Theme.alpha(Theme.primary, 0.1)
                    }
                }
            }
            // Moon phase (C7): lit part drawn from the days since a known new moon (2000-01-06 18:14 UTC).
            Canvas {
                id: moon
                width: 14; height: 14
                anchors { right: dateText.left; rightMargin: 10; verticalCenter: dateText.verticalCenter }
                visible: Settings.values.moonPhase !== false
                property real phase: Math.round((((parent.now.getTime() - 947182440000) / 86400000) % 29.530588853 + 29.530588853) % 29.530588853 / 29.530588853 * 100) / 100
                onPhaseChanged: requestPaint()
                onPaint: {
                    // dark disc, lit half (right when waxing), then an ellipse that trims it to a crescent
                    // (dark) or fills it towards full (lit). k = cos(2πp): 1 new, 0 quarter, -1 full.
                    const c = getContext("2d"); c.reset(); const r = 6.5, cx = 7, cy = 7
                    const dark = "#2a2838", lit = Theme.silver, k = Math.cos(phase * 2 * Math.PI), waxing = phase < 0.5
                    c.fillStyle = dark; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill()
                    c.fillStyle = lit; c.beginPath(); c.moveTo(cx, cy - r); c.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, !waxing); c.closePath(); c.fill()
                    c.fillStyle = k > 0 ? dark : lit
                    c.beginPath(); c.ellipse(cx - Math.abs(k) * r, cy - r, Math.abs(k) * r * 2, r * 2); c.fill()
                }
            }
            Text {
                id: dateText
                anchors { right: parent.right; top: clockBox.style === "analog" ? analog.bottom : clockBox.style === "binary" ? binary.bottom : time.bottom; topMargin: clockBox.style === "digital" ? -6 : 8 }
                text: Qt.formatDate(parent.now, "dddd, MMMM d")
                font.family: Theme.display; font.pixelSize: 14
                color: Theme.alpha(Theme.primary, 0.7)
            }
        }
    }

    component PrimeRow: Item {
        property string label: ""
        property string value: ""
        property bool dim: false            // value is a "no reading" placeholder
        id: prow
        width: parent ? parent.width : 268
        height: 20
        Text { anchors.verticalCenter: parent.verticalCenter; width: prow.width - pval.implicitWidth - 12; elide: Text.ElideRight
               text: prow.label; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
        Value { id: pval; anchors { right: parent.right; verticalCenter: parent.verticalCenter } text: prow.value; color: prow.dim ? Theme.muted : Theme.primary }
    }

    Component {
        id: systemW
        Card {
            Column {
                width: parent.width
                spacing: 4
                PrimeRow { label: qsTr("CPU"); value: Math.round(Stats.cpu) + "%" }
                Sparkline { width: parent.width; height: 28; values: Stats.cpuHistory; lineWidth: 1.5 }
                Item { width: 1; height: 4 }
                PrimeRow { visible: Stats.gpu >= 0; label: qsTr("GPU"); value: Math.round(Stats.gpu) + "%" }
                Sparkline { visible: Stats.gpu >= 0; width: parent.width; height: 28; values: Stats.gpuHistory; color: Theme.accentText; lineWidth: 1.5 }
                Item { visible: Stats.gpu >= 0; width: 1; height: 4 }
                PrimeRow { label: qsTr("Memory"); value: Stats.memUsedGiB.toFixed(1) + " / " + Stats.memTotalGiB.toFixed(0) + " GB" }
                PrimeRow { visible: Stats.cpuTemp > 0; label: qsTr("Temperature"); value: Math.round(Stats.cpuTemp) + " °C" }
            }
        }
    }

    // Mode (Prime): the current environment with quick switches
    Component {
        id: modeW
        Card {
            id: modeCard
            readonly property string modeId: Settings.values.environment || "default"
            readonly property var envs: root.envList
            readonly property var quick: [{ id: "default", i: "home" }, { id: "gaming", i: "gaming" }, { id: "cyber", i: "security" }, { id: "creator", i: "brush" }]
            Row {
                width: parent.width
                height: 38
                spacing: 12
                Rectangle {
                    width: 38; height: 38; radius: Theme.r(10)
                    color: Theme.alpha(Theme.accent, 0.2)
                    LineIcon { anchors.centerIn: parent; name: root.modeIcon(modeCard.modeId); size: 18; color: Theme.accentText }
                }
                Column {
                    anchors.verticalCenter: parent.verticalCenter
                    width: parent.width - 38 - 12 - modeBtns.width - 12
                    Text { text: qsTr("Mode"); font.family: Theme.ui; font.pixelSize: 10; color: Theme.muted }
                    Text { text: (modeCard.envs.find(e => e.id === modeCard.modeId) || { name: qsTr("Daily") }).name
                           width: parent.width; elide: Text.ElideRight
                           font.family: Theme.display; font.pixelSize: 15; font.weight: Font.Medium; color: Theme.primary }
                }
                Row {
                    id: modeBtns
                    anchors.verticalCenter: parent.verticalCenter
                    spacing: 2
                    Repeater {
                        model: modeCard.quick
                        Rectangle {
                            required property var modelData
                            width: 28; height: 28; radius: Theme.r(8)
                            color: modelData.id === modeCard.modeId ? Theme.alpha(Theme.accent, 0.16) : (mbm.containsMouse ? Qt.rgba(1, 1, 1, 0.06) : "transparent")
                            LineIcon { anchors.centerIn: parent; name: modelData.i; size: 14
                                       color: modelData.id === modeCard.modeId ? Theme.accentText : (mbm.containsMouse ? Theme.primary : Theme.muted) }
                            MouseArea { id: mbm; anchors.fill: parent; hoverEnabled: true; onClicked: Settings.applyEnvironment(modelData.id) }
                        }
                    }
                }
            }
        }
    }

    // Status (Prime): protection, telemetry, updates, read from the files RIVEN's own services write
    // (Security watcher: ~/.local/state/riven/security; Update Center: ~/.cache/riven/updates.json).
    Component {
        id: statusW
        Card {
            id: stCard
            property int alerts: 0
            property int updates: -1
            property int security: 0
            function readJson(path, cb) {
                const x = new XMLHttpRequest()
                x.onreadystatechange = function () {
                    if (x.readyState !== XMLHttpRequest.DONE) return
                    try { cb(x.responseText ? JSON.parse(x.responseText) : null) } catch (e) { cb(null) }
                }
                x.open("GET", "file://" + path)
                x.send()
            }
            function refresh() {
                readJson(Shell.homePath + "/.local/state/riven/security/miner-alerts.json", (o) => stCard.alerts = o ? Object.keys(o).length : 0)
                readJson(Shell.homePath + "/.cache/riven/updates.json", (o) => { stCard.updates = o && o.count !== undefined ? o.count : -1; stCard.security = o && o.security ? o.security : 0 })
            }
            Component.onCompleted: refresh()
            Timer { interval: 300000; running: stCard.visible; repeat: true; onTriggered: stCard.refresh() }
            onVisibleChanged: if (visible) refresh()
            Column {
                width: parent.width
                spacing: 4
                StatusRow { icon: "security"; text: stCard.alerts > 0 ? qsTr("%1 alerts").arg(stCard.alerts) : qsTr("Protected")
                            dot: stCard.alerts > 0 ? Theme.warn : Theme.ok; onOpen: Shell.openControlCenter("security") }
                StatusRow { icon: "privacy"; text: qsTr("No telemetry"); dot: Theme.ok; onOpen: Shell.openControlCenter("privacy") }
                StatusRow { icon: "update"; action: stCard.updates > 0 ? qsTr("View") : qsTr("Check")
                            text: stCard.updates < 0 ? qsTr("Updates not checked yet") : stCard.updates === 0 ? qsTr("Up to date")
                                  : qsTr("%1 updates").arg(stCard.updates) + (stCard.security ? qsTr(" · %1 security").arg(stCard.security) : "")
                            onOpen: Shell.openControlCenter("updates") }
            }
        }
    }
    component StatusRow: Item {
        id: sr
        property string icon: ""
        property string text: ""
        property color dot: Theme.ok
        property string action: ""
        signal open()
        width: parent ? parent.width : 268
        height: 22
        Row {
            anchors.verticalCenter: parent.verticalCenter
            spacing: 8
            LineIcon { anchors.verticalCenter: parent.verticalCenter; name: sr.icon; size: 14; color: srMa.containsMouse ? Theme.primary : Theme.silver }
            Text { anchors.verticalCenter: parent.verticalCenter; width: sr.width - 22 - 56; elide: Text.ElideRight; text: sr.text; font.family: Theme.ui; font.pixelSize: 12; color: srMa.containsMouse ? Theme.primary : Theme.silver }
        }
        Rectangle { visible: !sr.action; anchors { right: parent.right; verticalCenter: parent.verticalCenter } width: 7; height: 7; radius: Theme.r(3.5); color: sr.dot }
        Text { visible: !!sr.action; anchors { right: parent.right; verticalCenter: parent.verticalCenter } text: sr.action
               font.family: Theme.ui; font.pixelSize: 11; color: Theme.accentText }
        MouseArea { id: srMa; anchors.fill: parent; hoverEnabled: true; onClicked: sr.open() }
    }

    Component {
        id: gamingW
        Card {
            id: perfCard
            title: qsTr("Performance")
            // the graphics card's short name ("GeForce RTX 5060 Ti") in the header; drivers that don't report
            // their load (NVIDIA) just show "n/a" instead of a sentence
            readonly property string gpuName: root.shortGpu(Stats.gpuModel)
            readonly property var launchers: ["steam.desktop", "net.lutris.Lutris.desktop", "com.heroicgameslauncher.hgl.desktop", "com.usebottles.bottles.desktop"]
            readonly property bool anyLauncher: Apps.count >= 0 && launchers.some(id => !!Apps.entry(id).name)
            Column {
                width: parent.width
                spacing: 8
                PrimeRow { label: perfCard.gpuName || qsTr("Graphics"); value: Stats.gpu >= 0 ? Math.round(Stats.gpu) + "%" : qsTr("n/a"); dim: Stats.gpu < 0 }
                Sparkline { visible: Stats.gpu >= 0; width: parent.width; height: 28; values: Stats.gpuHistory; color: Theme.accentText; lineWidth: 1.5 }
                Meter { visible: Stats.vramTotalGiB > 0; label: qsTr("Video memory"); value: Stats.vramUsedGiB.toFixed(1) + " / " + Stats.vramTotalGiB.toFixed(1) + " GB"; frac: Stats.vramUsedGiB / Math.max(0.1, Stats.vramTotalGiB) }
                PrimeRow { visible: Stats.gpuTemp > 0; label: qsTr("Temperature"); value: Math.round(Stats.gpuTemp) + " °C" }
                // Power profile: real power-profiles-daemon switch, one segmented control
                Rectangle {
                    visible: Power.profiles.length > 0
                    width: parent.width; height: 30; radius: Theme.r(6)
                    color: Qt.rgba(0, 0, 0, 0.2); border.width: 1; border.color: Theme.line
                    Row {
                        anchors { fill: parent; margins: 2 }
                        Repeater {
                            model: Power.profiles
                            delegate: Rectangle {
                                required property string modelData
                                width: parent.width / Math.max(1, Power.profiles.length); height: parent.height; radius: Theme.r(4)
                                color: Power.profile === modelData ? Theme.accent : (pma.containsMouse ? Qt.rgba(1, 1, 1, 0.06) : "transparent")
                                Text {
                                    anchors.centerIn: parent
                                    text: modelData === "power-saver" ? qsTr("Saver") : modelData === "balanced" ? qsTr("Balanced") : qsTr("Performance")
                                    font.family: Theme.ui; font.pixelSize: 11; font.weight: Font.Medium
                                    color: Power.profile === modelData ? Theme.accentInk : Theme.silver
                                }
                                MouseArea { id: pma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Power.setProfile(modelData) }
                            }
                        }
                    }
                }
                Flow {
                    visible: perfCard.anyLauncher
                    width: parent.width; spacing: 6
                    Repeater {
                        model: perfCard.launchers
                        delegate: Rectangle {
                            required property string modelData
                            readonly property var entry: Apps.count >= 0 ? Apps.entry(modelData) : ({})
                            visible: !!entry.name
                            width: launchRow.width + 20; height: 28; radius: Theme.r(6)
                            color: gma.containsMouse ? Theme.raised2 : Theme.raised
                            border.width: 1; border.color: Theme.line
                            Row { id: launchRow; anchors.centerIn: parent; spacing: 6
                                AppIcon { name: entry.iconName || ""; size: 16; anchors.verticalCenter: parent.verticalCenter }
                                Text { text: entry.name || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter } }
                            MouseArea { id: gma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Apps.launch(modelData) }
                        }
                    }
                }
            }
        }
    }

    Component {
        id: devW
        Card {
            title: qsTr("Development")
            meta: Dev.repos.length > 0 ? qsTr("%1 repos").arg(Dev.repos.length) : ""
            Column {
                width: parent.width
                spacing: 8
                Repeater {
                    model: Dev.repos
                    delegate: Rectangle {
                        required property var modelData
                        width: parent.width; height: 40; radius: Theme.r(10)
                        color: rma.containsMouse ? Theme.raised2 : "transparent"
                        Column {
                            anchors { left: parent.left; leftMargin: 8; right: chgBadge.visible ? chgBadge.left : parent.right; rightMargin: 8; verticalCenter: parent.verticalCenter }
                            Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
                            Text { width: parent.width; elide: Text.ElideRight; text: modelData.branch + (modelData.ahead ? "  ↑" + modelData.ahead : "") + (modelData.behind ? "  ↓" + modelData.behind : "")
                                   font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
                        }
                        Rectangle {
                            id: chgBadge; visible: modelData.changes > 0
                            anchors { right: parent.right; rightMargin: 8; verticalCenter: parent.verticalCenter }
                            width: chg.width + 12; height: 18; radius: Theme.r(9)
                            color: Theme.alpha(Theme.warn, 0.18)
                            Text { id: chg; anchors.centerIn: parent; text: qsTr("%1 changed").arg(modelData.changes); font.family: Theme.mono; font.pixelSize: 10; color: Theme.warn }
                        }
                        MouseArea { id: rma; anchors.fill: parent; hoverEnabled: true; onClicked: Dev.openTerminal(modelData.path) }
                    }
                }
                Muted { visible: Dev.repos.length === 0; width: parent.width; text: qsTr("No Git projects found yet.") }
                Row {
                    spacing: 6
                    Repeater {
                        model: [{ t: qsTr("Terminal"), id: "org.kde.konsole.desktop", i: "utilities-terminal" },
                                { t: qsTr("Editor"), id: "org.kde.kwrite.desktop", i: "accessories-text-editor" },
                                { t: qsTr("Files"), id: "org.kde.dolphin.desktop", i: "system-file-manager" }]
                        delegate: Rectangle {
                            required property var modelData
                            width: brow.width + 20; height: 28; radius: Theme.r(6)
                            color: bma.containsMouse ? Theme.raised2 : Theme.raised
                            border.width: 1; border.color: Theme.line
                            Row { id: brow; anchors.centerIn: parent; spacing: 6
                                AppIcon { name: modelData.i; size: 16; anchors.verticalCenter: parent.verticalCenter }
                                Text { text: modelData.t; font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter } }
                            MouseArea { id: bma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Apps.launch(modelData.id) }
                        }
                    }
                }
            }
        }
    }

    Component {
        id: netW
        Card {
            title: qsTr("Network")
            Column {
                width: parent.width
                spacing: 8
                Sparkline { width: parent.width; height: 28; values: Stats.netHistory
                            max: Math.max(64, Math.max.apply(null, Stats.netHistory.length ? Stats.netHistory : [64])) }
                Row {
                    width: parent.width
                    Column { width: parent.width / 2; spacing: 2
                        Label { text: qsTr("Down") } Value { text: Stats.formatBytes(Stats.netRxKiBs * 1024) + "/s"; font.pixelSize: 13 } }
                    Column { width: parent.width / 2; spacing: 2
                        Label { text: qsTr("Up") } Value { text: Stats.formatBytes(Stats.netTxKiBs * 1024) + "/s"; font.pixelSize: 13 } }
                }
                Repeater {
                    model: Network.devices
                    delegate: Item { width: parent.width; height: 18
                        required property var modelData
                        Rectangle { id: ndot; width: 6; height: 6; radius: Theme.r(3); anchors.verticalCenter: parent.verticalCenter
                                    color: modelData.state === "connected" ? Theme.ok : modelData.state.indexOf("unavailable") >= 0 ? Theme.muted : Theme.warn }
                        Text { anchors { left: ndot.right; leftMargin: 8; right: parent.right; verticalCenter: parent.verticalCenter } elide: Text.ElideRight
                               text: (modelData.connection || modelData.state) + "  ·  " + modelData.device
                               font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                    }
                }
            }
        }
    }

    // ------------------------------------------------------------- add-on widgets (Add-on Center → Desktop widgets)
    Component {
        id: calendarW
        Card {
            title: Qt.formatDate(root.now, "MMMM")
            meta: Qt.formatDate(root.now, "yyyy")
            Grid {
                id: cal
                columns: 7; spacing: 2; width: parent.width
                readonly property date today: root.now
                // the locale's week (Sunday = 0 ... Saturday = 6), e.g. Sunday-first in the US
                readonly property int first: Qt.locale().firstDayOfWeek
                readonly property var workDays: Qt.locale().weekDays
                readonly property int lead: (new Date(today.getFullYear(), today.getMonth(), 1).getDay() - first + 7) % 7
                readonly property int days: new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
                function weekend(col) { return workDays.indexOf((first + col) % 7) < 0 }
                Repeater { model: 7
                    Label { required property int index; text: Qt.locale().dayName((cal.first + index) % 7, Locale.NarrowFormat)
                            width: (cal.width - 12) / 7; height: 20; horizontalAlignment: Text.AlignHCenter } }
                Repeater {
                    model: cal.lead + cal.days
                    Rectangle {
                        required property int index
                        readonly property int day: index - cal.lead + 1
                        width: (cal.width - 12) / 7; height: 24; radius: Theme.r(6)
                        color: day === cal.today.getDate() ? Theme.accent : "transparent"
                        Text { anchors.centerIn: parent; visible: parent.day > 0; text: parent.day; font.family: Theme.ui; font.pixelSize: 12
                               font.features: { "tnum": 1 }; font.weight: parent.day === cal.today.getDate() ? Font.DemiBold : Font.Normal
                               color: parent.day === cal.today.getDate() ? Theme.accentInk : (cal.weekend(parent.index % 7) ? Theme.muted : Theme.silver) }
                    }
                }
            }
        }
    }
    Component {
        id: batteryW
        Card {
            title: qsTr("Battery")
            Column {
                width: parent.width; spacing: 6
                Muted { visible: Stats.batteryPercent < 0; width: parent.width; text: qsTr("This computer has no battery.") }
                Meter { visible: Stats.batteryPercent >= 0; label: ({ "Charging": qsTr("Charging"), "Discharging": qsTr("On battery"), "Full": qsTr("Fully charged"), "Fully charged": qsTr("Fully charged"),
                                 "Not charging": qsTr("Not charging") })[Stats.batteryState]
                               || (Stats.batteryState ? Stats.batteryState.charAt(0).toUpperCase() + Stats.batteryState.slice(1) : "")
                        value: Stats.batteryPercent + "%"; frac: Stats.batteryPercent / 100
                        barColor: Stats.batteryPercent < 20 ? Theme.danger : Theme.ok }
            }
        }
    }
    Component {
        id: notesW
        Card {
            title: qsTr("Note")
            TextEdit {
                id: note
                // the text is loaded once and written back while typing (a binding would reset it on every Settings change)
                readonly property string saved: Settings.values.stickyNote || ""
                property bool loaded: false
                width: parent.width; height: Math.max(contentHeight, 40); wrapMode: TextEdit.Wrap; selectByMouse: true
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary; selectionColor: Theme.accent
                Component.onCompleted: { text = saved; loaded = true }
                onSavedChanged: if (!activeFocus && saved !== text) text = saved
                Muted { visible: !parent.text && !parent.activeFocus; width: parent.width; text: qsTr("Click to write a note…") }
                TapHandler { onPressedChanged: if (pressed) root.grabKeys(note) }
                onActiveFocusChanged: if (!activeFocus && saveNote.running) { saveNote.stop(); Settings.set("stickyNote", text) }
                Keys.onEscapePressed: focus = false
                onTextChanged: if (loaded && text !== saved) saveNote.restart()
                Timer { id: saveNote; interval: 800; onTriggered: Settings.set("stickyNote", note.text) }
            }
        }
    }
    Component {
        id: pomodoroW
        Card {
            id: pomo
            title: pomo.breakTime ? qsTr("Break") : qsTr("Focus")
            meta: pomo.breakTime ? qsTr("5 min") : qsTr("25 min")
            property bool running: false
            property bool breakTime: false
            property int remaining: 25 * 60
            Timer { interval: 1000; repeat: true; running: pomo.running
                    onTriggered: { if (--pomo.remaining <= 0) { Shell.playSound("notify"); pomo.breakTime = !pomo.breakTime; pomo.remaining = (pomo.breakTime ? 5 : 25) * 60 } } }
            Item {
                width: parent.width; height: 40
                Text { anchors.verticalCenter: parent.verticalCenter
                       text: Math.floor(pomo.remaining / 60) + ":" + ("0" + pomo.remaining % 60).slice(-2)
                       font.family: Theme.display; font.pixelSize: 34; font.weight: Font.Light; font.features: { "tnum": 1 }; color: Theme.primary }
                Row {
                    anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                    spacing: 6
                    PillKey { height: 28; text: qsTr("Reset"); onClicked: { pomo.running = false; pomo.breakTime = false; pomo.remaining = 25 * 60 } }
                    PillKey { height: 28; primary: !pomo.running; text: pomo.running ? qsTr("Pause") : qsTr("Start"); onClicked: pomo.running = !pomo.running }
                }
            }
        }
    }
    Component {
        id: quoteW
        Card {
            id: qCard
            title: qsTr("Today")
            readonly property var quotes: [
                ["The best way out is always through.", "Robert Frost"], ["Simplicity is prerequisite for reliability.", "Edsger Dijkstra"],
                ["Make it work, make it right, make it fast.", "Kent Beck"], ["What I cannot create, I do not understand.", "Richard Feynman"],
                ["Well done is better than well said.", "Benjamin Franklin"], ["It always seems impossible until it is done.", "Nelson Mandela"],
                ["Privacy is not something that I'm merely entitled to, it's an absolute prerequisite.", "Marlon Brando"],
                ["The quieter you become, the more you are able to hear.", "Rumi"], ["Talk is cheap. Show me the code.", "Linus Torvalds"],
                ["Done is better than perfect.", "Sheryl Sandberg"], ["Stay hungry, stay foolish.", "Stewart Brand"],
                ["Programs must be written for people to read.", "Harold Abelson"], ["Every expert was once a beginner.", "Helen Hayes"],
                ["Act as if what you do makes a difference. It does.", "William James"], ["The secret of getting ahead is getting started.", "Mark Twain"],
                ["Not all those who wander are lost.", "J. R. R. Tolkien"], ["Do or do not. There is no try.", "Yoda"],
                ["Fall seven times, stand up eight.", "Japanese proverb"], ["You miss 100 % of the shots you don't take.", "Wayne Gretzky"],
                ["Be curious, not judgmental.", "Walt Whitman"], ["The only way to learn a new programming language is by writing programs in it.", "Dennis Ritchie"],
                ["Code never lies, comments sometimes do.", "Ron Jeffries"], ["Courage is grace under pressure.", "Ernest Hemingway"],
                ["Start where you are. Use what you have. Do what you can.", "Arthur Ashe"], ["Nothing in life is to be feared, only to be understood.", "Marie Curie"],
                ["First, solve the problem. Then, write the code.", "John Johnson"], ["Little by little, one travels far.", "J. R. R. Tolkien"],
                ["The future depends on what you do today.", "Mahatma Gandhi"], ["Whatever you are, be a good one.", "Abraham Lincoln"],
                ["Dream big. Start small. Act now.", "Robin Sharma"], ["Freedom is the oxygen of the soul.", "Moshe Dayan"]]
            // a new one each local day
            readonly property int dayNo: Math.floor((root.now.getTime() - root.now.getTimezoneOffset() * 60000) / 86400000)
            readonly property var q: quotes[dayNo % quotes.length]
            Column { width: parent.width; spacing: 8
                Text { width: parent.width; wrapMode: Text.Wrap; text: "“" + qCard.q[0] + "”"; font.family: Theme.display; font.pixelSize: 15; lineHeight: 1.15; color: Theme.primary }
                Text { width: parent.width; elide: Text.ElideRight; text: "— " + qCard.q[1]; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted } }
        }
    }
    Component {
        id: diskW
        Card {
            title: qsTr("Storage")
            Meter { label: qsTr("System drive"); value: Stats.diskUsedGiB.toFixed(0) + " / " + Stats.diskTotalGiB.toFixed(0) + " GB"
                    frac: Stats.diskTotalGiB > 0 ? Stats.diskUsedGiB / Stats.diskTotalGiB : 0 }
        }
    }
    Component {
        id: speedW
        Card {
            title: qsTr("Network speed")
            Row { width: parent.width
                Column { width: parent.width / 2; spacing: 2
                    Label { text: qsTr("↓ Down") }
                    Text { width: parent.width - 8; elide: Text.ElideRight; text: Stats.formatBytes(Stats.netRxKiBs * 1024) + "/s"
                           font.family: Theme.display; font.pixelSize: 22; font.features: { "tnum": 1 }; color: Theme.primary } }
                Column { width: parent.width / 2; spacing: 2
                    Label { text: qsTr("↑ Up") }
                    Text { width: parent.width; elide: Text.ElideRight; text: Stats.formatBytes(Stats.netTxKiBs * 1024) + "/s"
                           font.family: Theme.display; font.pixelSize: 22; font.features: { "tnum": 1 }; color: Theme.primary } } }
        }
    }
    Component {
        id: worldW
        Card {
            id: wCard
            title: qsTr("World clock")
            property var cities: Shell.clockCities()
            // the shared minute tick redraws the times and picks up cities added or removed in Clock
            Connections {
                target: root
                function onNowChanged() {
                    const c = Shell.clockCities()
                    if (JSON.stringify(c) !== JSON.stringify(wCard.cities)) wCard.cities = c
                }
            }
            Column { width: parent.width; spacing: 4
                Repeater { model: wCard.cities.slice(0, 3)
                    Item { required property string modelData; width: parent.width; height: 24
                        Text { anchors.verticalCenter: parent.verticalCenter; width: parent.width - wTime.implicitWidth - 12; elide: Text.ElideRight
                               text: modelData.split("/").pop().replace(/_/g, " "); font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                        Text { id: wTime; anchors { right: parent.right; verticalCenter: parent.verticalCenter } text: { root.now; return Shell.timeIn(modelData) }
                               font.family: Theme.display; font.pixelSize: 16; font.weight: Font.Medium; font.features: { "tnum": 1 }; color: Theme.primary } } }
                Muted {
                    visible: wCard.cities.length === 0; width: parent.width
                    text: qsTr("Add cities in the Clock app.")
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Apps.launch("org.riven.clock.desktop") }
                } }
        }
    }
    Component {
        id: countdownW
        Card {
            id: cdCard
            // The card only shows the count; the name and the date are edited with its gear (the per-widget
            // settings above), so no input boxes sit on the desktop.
            title: qsTr("Countdown")
            // "YYYY-MM-DD" as a local date (new Date("2027-07-01") would be UTC midnight)
            readonly property var target: { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(Settings.values.countdownDate || "")
                                             return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(NaN) }
            readonly property bool hasDate: !isNaN(target.getTime())
            meta: hasDate ? Qt.formatDate(target, "d MMM yyyy") : ""
            // whole calendar days from today (local midnight to local midnight; DST-safe by rounding)
            readonly property int days: hasDate ? Math.round((target - new Date(root.now.getFullYear(), root.now.getMonth(), root.now.getDate())) / 86400000) : 0
            Column { width: parent.width; spacing: 2
                Text { visible: cdCard.hasDate
                       text: cdCard.days === 0 ? qsTr("Today") : cdCard.days === 1 ? qsTr("1 day") : cdCard.days > 0 ? qsTr("%1 days").arg(cdCard.days)
                             : qsTr("%1 days ago").arg(-cdCard.days)
                       font.family: Theme.display; font.pixelSize: 34; font.weight: Font.Light; font.features: { "tnum": 1 }; color: Theme.primary }
                Text { visible: cdCard.hasDate; width: parent.width; elide: Text.ElideRight
                       text: (cdCard.days >= 0 ? qsTr("until %1") : qsTr("since %1")).arg(Settings.values.countdownLabel || qsTr("My event"))
                       font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                Muted {
                    visible: !cdCard.hasDate; width: parent.width
                    text: qsTr("Click to pick a date.")
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: settingsPop.openFor("countdown", null) }
                } }
        }
    }
    Component {
        id: todoW
        Card {
            id: tdCard
            title: qsTr("To-do")
            readonly property var items: Settings.values.todo || []
            meta: items.length ? qsTr("%1 / %2").arg(items.filter(i => i.done).length).arg(items.length) : ""
            function save(list) { Settings.set("todo", list) }
            Column { width: parent.width; spacing: 2
                Repeater { model: tdCard.items
                    Item { id: tdRow; required property var modelData; required property int index; width: parent.width; height: 26
                        HoverHandler { id: tdHover }
                        CheckMark { id: tdBox; size: 16; anchors.verticalCenter: parent.verticalCenter
                                    checked: !!tdRow.modelData.done; hovered: tdBoxMa.containsMouse
                                    MouseArea { id: tdBoxMa; anchors { fill: parent; margins: -5 } hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                                onClicked: { const l = tdCard.items.slice(); l[tdRow.index] = { t: tdRow.modelData.t, done: !tdRow.modelData.done }; tdCard.save(l) } } }
                        Text { anchors { left: tdBox.right; leftMargin: 10; right: tdDel.left; rightMargin: 6; verticalCenter: parent.verticalCenter }
                               elide: Text.ElideRight; text: tdRow.modelData.t; font.family: Theme.ui; font.pixelSize: 13
                               color: tdRow.modelData.done ? Theme.muted : Theme.primary; font.strikeout: tdRow.modelData.done }
                        LineIcon { id: tdDel; anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                                   name: "close"; size: 12; color: tdDelMa.containsMouse ? Theme.primary : Theme.muted
                                   opacity: tdHover.hovered ? 1 : 0.0
                                   Behavior on opacity { NumberAnimation { duration: Theme.fast } }
                                   MouseArea { id: tdDelMa; anchors { fill: parent; margins: -5 } hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                               onClicked: { const l = tdCard.items.slice(); l.splice(tdRow.index, 1); tdCard.save(l) } } } } }
                Item {
                    width: parent.width; height: 26
                    LineIcon { id: tdPlus; x: 1; anchors.verticalCenter: parent.verticalCenter; name: "plus"; size: 14; color: tdNew.activeFocus ? Theme.accentText : Theme.muted }
                    TextInput { id: tdNew; anchors { left: tdPlus.right; leftMargin: 11; right: parent.right; verticalCenter: parent.verticalCenter }
                                height: 22; verticalAlignment: TextInput.AlignVCenter
                                color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13; clip: true; selectionColor: Theme.accent; selectByMouse: true
                                Text { visible: !parent.text && !parent.activeFocus; anchors.verticalCenter: parent.verticalCenter; text: qsTr("Add a task"); color: Theme.muted; font: parent.font }
                                TapHandler { onPressedChanged: if (pressed) root.grabKeys(tdNew) }
                                Keys.onEscapePressed: { text = ""; focus = false }
                                onAccepted: { if (text.trim()) tdCard.save(tdCard.items.concat([{ t: text.trim(), done: false }])); text = "" } }
                } }
        }
    }
}
