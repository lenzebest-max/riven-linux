import QtQuick
import QtQuick.Window
import QtQuick.Controls.Basic
import QtCore
import Riven.UI
import Riven.Clock.Backend

// RIVEN Clock: World (day/night per city), Alarms (systemd user timers, ring when Clock is closed),
// Timer and Stopwatch. World clocks are remembered in ~/.config/RIVEN/riven-clock.conf.
Window {
    id: win
    width: Theme.windowExtent(880, Screen.width, 24)
    height: Theme.windowExtent(620, Screen.height, 96)
    minimumWidth: Math.min(360, Theme.windowExtent(360, Screen.width, 24))
    minimumHeight: Math.min(340, Theme.windowExtent(340, Screen.height, 96))
    visible: true
    title: qsTr("Clock")
    color: Theme.voidc
    property string tab: "world"
    readonly property bool narrow: width < 620
    readonly property int gutter: narrow || height < 520 ? 12 : 28
    onTabChanged: if (viewport) viewport.contentY = 0
    property date now: new Date()
    readonly property bool showing: visible && visibility !== Window.Minimized
    readonly property double epochMinute: Math.floor(now.getTime() / 60000)
    Timer {
        interval: 1000
        running: win.showing && win.tab === "world"
        repeat: true
        triggeredOnStart: true
        onTriggered: win.now = new Date()
    }

    function difference(minutes) {
        if (!minutes) return qsTr("Same time")
        if (Math.abs(minutes) < 60) return (minutes > 0 ? "+" : "-") + qsTr("%1 min").arg(Math.abs(minutes))
        const absolute = Math.abs(minutes)
        const hours = Math.floor(absolute / 60)
        const rest = absolute % 60
        return (minutes > 0 ? "+" : "-") + (rest ? qsTr("%1 h %2 min").arg(hours).arg(rest) : qsTr("%1 h").arg(hours))
    }

    Settings { id: store; category: "clock"; property string cities: "[\"Europe/London\",\"America/New_York\",\"Asia/Tokyo\"]" }
    readonly property var cities: {
        try {
            const list = JSON.parse(store.cities)
            return Array.isArray(list) ? list.filter((id, i) => typeof id === "string" && list.indexOf(id) === i) : []
        } catch (e) {
            return []
        }
    }
    readonly property var zones: Clock.zones()
    function findCities(query) {
        const prefix = query.trim().toLowerCase().replace(/_/g, " ")
        if (prefix.length < 2) return []
        return zones.filter(zone => !cities.includes(zone.id) && zone.city.toLowerCase().startsWith(prefix)).slice(0, 6)
    }
    function addCity(zone) {
        if (!zone || cities.includes(zone.id)) return
        saveCities(cities.concat([zone.id]))
        cityIn.clear()
    }
    function saveCities(list) { store.cities = JSON.stringify(list) }
    function two(n) { return (n < 10 ? "0" : "") + n }

    // tabs
    Row {
        id: tabs
        anchors { top: parent.top; topMargin: win.gutter; horizontalCenter: parent.horizontalCenter }
        spacing: 6
        Repeater {
            model: [{ k: "world", t: qsTr("World") }, { k: "alarms", t: qsTr("Alarms") }, { k: "timer", t: qsTr("Timer") }, { k: "stopwatch", t: qsTr("Stopwatch") }]
            Rectangle {
                required property var modelData
                width: win.narrow ? (win.width - 2 * win.gutter - 18) / 4 : tl.implicitWidth + 32; height: 36; radius: Theme.r(18)
                readonly property bool chosen: win.tab === modelData.k
                color: chosen ? Theme.accentSoft : tm.containsMouse ? Theme.raised2 : Theme.surface
                border.width: 1; border.color: chosen ? Theme.selectedEdge : tm.containsMouse ? Theme.hoverEdge : Theme.line
                Behavior on border.color { ColorAnimation { duration: Theme.respond } }
                Behavior on color { ColorAnimation { duration: Theme.respond } }
                Text { id: tl; anchors.centerIn: parent; width: parent.width - 6; elide: Text.ElideRight; horizontalAlignment: Text.AlignHCenter; text: modelData.t; font.family: Theme.ui; font.pixelSize: win.width < 420 ? 11 : 14; font.weight: Font.Medium; color: parent.chosen || tm.containsMouse ? Theme.primary : Theme.silver }
                MouseArea { id: tm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: win.tab = modelData.k }
            }
        }
    }

    Flickable {
        id: viewport
        anchors { top: tabs.bottom; bottom: parent.bottom; horizontalCenter: parent.horizontalCenter; margins: win.gutter }
        width: Math.min(1260, win.width - 2 * win.gutter)
        clip: true
        contentWidth: width
        contentHeight: Math.max(height, win.tab === "alarms" ? alarmList.y + alarmList.implicitHeight + 12 : 360)
        boundsBehavior: Flickable.StopAtBounds
        ScrollBar.vertical: RivenScrollBar { }

        // world
        Item {
            anchors.fill: parent; visible: win.tab === "world"
            Text {
                id: localTime
                text: win.two(win.now.getHours()) + ":" + win.two(win.now.getMinutes())
                font.family: Theme.display; font.pixelSize: Math.min(84, Math.round(viewport.width / 8)); font.weight: Font.Light; color: Theme.primary
            }
            Text { anchors { left: localTime.right; leftMargin: 10; baseline: localTime.baseline }
                   text: win.two(win.now.getSeconds()); font.family: Theme.display; font.pixelSize: win.narrow ? 20 : 30; color: Theme.muted }
            Text { anchors { top: localTime.bottom; topMargin: -3 }
                   width: win.narrow ? parent.width : worldMap.x - 12; elide: Text.ElideRight
                   text: Qt.formatDate(win.now, "dddd d MMMM yyyy") + " · " + Clock.localZone().replace("_", " ")
                   font.family: Theme.mono; font.pixelSize: win.narrow ? 11 : 12; font.letterSpacing: win.narrow ? 0 : 1; color: Theme.silver }
            // Natural Earth map with a solar terminator and city markers.
            Item {
                id: worldMap
                anchors { right: parent.right; top: parent.top; topMargin: win.narrow ? localTime.height + 22 : 0 }
                width: Math.min(win.narrow ? parent.width : parent.width * 0.48, 440, Math.max(120, (parent.height - y - 198) * 2))
                height: width / 2
                Rectangle { anchors.fill: parent; radius: Theme.r(14); color: "#0e1430"; clip: true
                    Image { anchors.fill: parent; source: "world.svg"; sourceSize: Qt.size(width * 2, height * 2); opacity: 0.55; smooth: true } }
                Canvas {
                    id: night
                    anchors.fill: parent
                    property int minute: win.now.getUTCHours() * 60 + win.now.getUTCMinutes()
                    onMinuteChanged: requestPaint()
                    onPaint: {
                        const c = getContext("2d"); c.reset()
                        const n = win.now, start = Date.UTC(n.getUTCFullYear(), 0, 0)
                        const day = (n.getTime() - start) / 86400000
                        const decl = -23.44 * Math.cos(2 * Math.PI / 365 * (day + 10)) * Math.PI / 180
                        const subLon = -15 * (n.getUTCHours() + n.getUTCMinutes() / 60 - 12)
                        c.fillStyle = Qt.rgba(0.02, 0.03, 0.1, 0.55)
                        c.beginPath()
                        for (let x = 0; x <= width; x += 2) {
                            const lon = x / width * 360 - 180
                            const lat = Math.atan(-Math.cos((lon - subLon) * Math.PI / 180) / Math.tan(decl)) * 180 / Math.PI
                            const y = (90 - lat) / 180 * height
                            if (x === 0) c.moveTo(x, y); else c.lineTo(x, y)
                        }
                        // night lies towards the pole that has winter
                        if (decl > 0) { c.lineTo(width, height); c.lineTo(0, height) } else { c.lineTo(width, 0); c.lineTo(0, 0) }
                        c.closePath(); c.fill()
                    }
                }
                Repeater {
                    model: win.cities
                    Item {
                        required property string modelData
                        readonly property var pos: Clock.coordinates(modelData)
                        visible: pos.lat !== undefined
                        x: (pos.lon + 180) / 360 * worldMap.width - 4; y: (90 - pos.lat) / 180 * worldMap.height - 4
                        Rectangle { width: 8; height: 8; radius: 4; color: "#ffe9a8"; border.width: 1; border.color: "#1d1d3a" }
                        Text { x: 10; y: -4; text: modelData.split("/").pop().replace(/_/g, " "); font.family: Theme.ui; font.pixelSize: 10; color: "white"
                               style: Text.Outline; styleColor: "#000000" }
                    }
                }
                Item {
                    id: localPin
                    readonly property var pos: Clock.coordinates(Clock.localZone())
                    visible: pos.lat !== undefined
                    x: (pos.lon + 180) / 360 * worldMap.width - 5; y: (90 - pos.lat) / 180 * worldMap.height - 5
                    Rectangle { width: 10; height: 10; radius: 5; color: Theme.accentText
                        SequentialAnimation on scale { running: Theme.fluid && win.showing && win.tab === "world" && localPin.visible; loops: Animation.Infinite; NumberAnimation { to: 1.6; duration: 900 } NumberAnimation { to: 1; duration: 900 } } }
                }
            }
            Flickable {
                anchors { top: worldMap.bottom; topMargin: 20; left: parent.left; right: parent.right; bottom: addRow.top; bottomMargin: 12 }
                contentHeight: grid.height; clip: true
                Flow {
                    id: grid; width: parent.width; spacing: 12
                    readonly property int countAcross: Math.max(1, Math.min(5, Math.floor((width + spacing) / 206)))
                    Repeater {
                        model: win.cities
                        Rectangle {
                            required property string modelData
                            required property int index
                            readonly property double minute: win.epochMinute
                            readonly property int off: Clock.offsetSeconds(modelData, minute * 60000)
                            readonly property date t: new Date(minute * 60000 + off * 1000)
                            readonly property bool day: t.getUTCHours() >= 7 && t.getUTCHours() < 19
                            readonly property int diffMinutes: off / 60 + win.now.getTimezoneOffset()
                            width: Math.floor((grid.width - grid.spacing * (grid.countAcross - 1)) / grid.countAcross); height: 120; radius: Theme.radiusCard
                            border.width: 1; border.color: Theme.panelEdge
                            gradient: Gradient {
                                GradientStop { position: 0; color: day ? "#365781" : "#22233e" }
                                GradientStop { position: 0.65; color: day ? "#254264" : "#191b32" }
                                GradientStop { position: 1; color: day ? "#203753" : "#151627" }
                            }
                            Rectangle { x: parent.width - 46; y: 16; width: 26; height: 26; radius: 13; color: day ? "#ffe9a8" : "#d9d6ea"
                                        Rectangle { visible: !parent.parent.day; x: 8; y: -3; width: 22; height: 22; radius: 11; color: "#1d1d3a" } }
                            Column { x: 16; y: 14; spacing: 2; width: parent.width - 68
                                Text { width: parent.width; elide: Text.ElideRight; text: modelData.split("/").pop().replace(/_/g, " "); font.family: Theme.ui; font.pixelSize: 15; font.weight: Font.DemiBold; color: "white" }
                                Text { text: win.difference(parent.parent.diffMinutes)
                                       font.family: Theme.ui; font.pixelSize: 12; color: Qt.rgba(1, 1, 1, 0.75) } }
                            Text { x: 16; anchors { bottom: parent.bottom; bottomMargin: 10 }
                                   text: win.two(parent.t.getUTCHours()) + ":" + win.two(parent.t.getUTCMinutes()); font.family: Theme.display; font.pixelSize: 40; font.features: { "tnum": 1 }; color: "white" }
                            Text { anchors { right: parent.right; bottom: parent.bottom; margins: 12 }
                                text: "×"; font.pixelSize: 18; color: Qt.rgba(1, 1, 1, 0.7)
                                   MouseArea { anchors.fill: parent; anchors.margins: -8; cursorShape: Qt.PointingHandCursor
                                               onClicked: { const l = win.cities.slice(); l.splice(index, 1); win.saveCities(l) } } }
                        }
                    }
                }
            }
            Rectangle {
                id: addRow
                anchors { bottom: parent.bottom; left: parent.left }
                width: Math.min(360, parent.width); height: 40; radius: Theme.r(12)
                color: Theme.surface
                border.width: 1
                border.color: cityIn.activeFocus ? Theme.accentText : Theme.line
                TextInput {
                    id: cityIn
                    anchors { fill: parent; leftMargin: 14; rightMargin: 14 }
                    verticalAlignment: TextInput.AlignVCenter
                    clip: true
                    color: Theme.primary; font.family: Theme.ui; font.pixelSize: 14
                    onTextChanged: matches.currentIndex = 0
                    Keys.onDownPressed: matches.incrementCurrentIndex()
                    Keys.onUpPressed: matches.decrementCurrentIndex()
                    Keys.onEscapePressed: clear()
                    onAccepted: win.addCity(matches.model[matches.currentIndex])
                    Text {
                        visible: !cityIn.text
                        anchors.verticalCenter: parent.verticalCenter
                        text: qsTr("Add a city...")
                        color: Theme.muted; font: cityIn.font
                    }
                }
                Rectangle {
                    anchors { bottom: parent.top; bottomMargin: 6 }
                    width: parent.width
                    height: 12 + Math.max(1, matches.count) * 38
                    visible: cityIn.activeFocus && cityIn.text.trim().length >= 2
                    radius: Theme.r(12); color: Theme.raised
                    border.width: 1; border.color: Theme.line
                    Text {
                        anchors.centerIn: parent
                        visible: matches.count === 0
                        text: qsTr("No new cities found")
                        color: Theme.muted; font.family: Theme.ui; font.pixelSize: 13
                    }
                    ListView {
                        id: matches
                        anchors { fill: parent; margins: 6 }
                        model: win.findCities(cityIn.text)
                        interactive: false
                        delegate: Rectangle {
                            required property var modelData
                            width: matches.width; height: 38; radius: Theme.r(8)
                            color: cityMouse.containsMouse ? Theme.raised2 : ListView.isCurrentItem ? Theme.accentSoft : "transparent"
                            Text {
                                anchors { left: parent.left; right: parent.right; margins: 12; verticalCenter: parent.verticalCenter }
                                text: modelData.city + "   /   " + modelData.region
                                elide: Text.ElideRight
                                font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                            }
                            MouseArea {
                                id: cityMouse
                                anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                onClicked: win.addCity(modelData)
                            }
                        }
                    }
                }
            }
        }

        // alarms
        Item {
            id: alarmsTab
            anchors.fill: parent; visible: win.tab === "alarms"
            property int h: 7
            property int m: 30
            property int days: 31          // Monday-Friday
            Flow {
                id: newAlarm; width: parent.width; spacing: 14
                Repeater {
                    model: [{ k: "h", max: 23 }, { k: "m", max: 59 }]
                    Rectangle {
                        required property var modelData
                        width: 96; height: 96; radius: Theme.r(18); color: Theme.raised
                        Text { anchors.centerIn: parent; text: win.two(alarmsTab[modelData.k]); font.family: Theme.display; font.pixelSize: 48; color: Theme.primary }
                        MouseArea { anchors.fill: parent
                            onWheel: (e) => { const p = alarmsTab; const v = p[modelData.k] + (e.angleDelta.y > 0 ? 1 : -1); p[modelData.k] = (v + modelData.max + 1) % (modelData.max + 1) }
                            onClicked: (e) => { const p = alarmsTab; p[modelData.k] = (p[modelData.k] + (e.y < height / 2 ? 1 : modelData.max)) % (modelData.max + 1) } }
                        LineIcon { anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 5 } name: "up"; size: 12; color: Theme.muted }
                        LineIcon { anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 5 } name: "down"; size: 12; color: Theme.muted }
                    }
                }
                Column {
                    spacing: 10
                    Row { spacing: 6
                        Repeater { model: ["M", "T", "W", "T", "F", "S", "S"]
                            Rectangle { required property string modelData; required property int index
                                readonly property bool on: (alarmsTab.days & (1 << index)) !== 0
                                width: 32; height: 32; radius: Theme.r(16); color: on ? Theme.accent : Theme.raised
                                Text { anchors.centerIn: parent; text: modelData; color: parent.on ? Theme.accentInk : Theme.silver; font.family: Theme.ui; font.pixelSize: 13 }
                                MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: alarmsTab.days ^= (1 << index) } } } }
                    Row { spacing: 8
                        Rectangle { width: Math.min(220, alarmsTab.width - 108); height: 36; radius: Theme.r(10); color: Theme.surface; border.width: 1; border.color: Theme.line
                            TextInput { id: labelIn; clip: true; anchors { fill: parent; leftMargin: 12; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13; maximumLength: 60
                                        Text { visible: !labelIn.text; anchors.verticalCenter: parent.verticalCenter; text: qsTr("Label (e.g. Wake up)"); color: Theme.muted; font: labelIn.font } } }
                        Rectangle { width: 100; height: 36; radius: Theme.r(18); color: Theme.accent
                            Text { anchors.centerIn: parent; id: addAl; text: qsTr("Add alarm"); color: Theme.accentInk; font.family: Theme.ui; font.pixelSize: 13 }
                            MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor
                                        onClicked: { const p = alarmsTab; Clock.addAlarm(p.h, p.m, p.days === 127 ? 0 : p.days, labelIn.text || qsTr("Alarm")); labelIn.text = "" } } }
                    }
                }
            }
            Column {
                id: alarmList
                anchors { top: newAlarm.bottom; topMargin: 18; left: parent.left; right: parent.right }
                spacing: 10
                Text { width: parent.width; wrapMode: Text.Wrap; visible: Clock.alarms.length === 0; text: qsTr("No alarms yet. They ring even when Clock is closed."); color: Theme.muted; font.family: Theme.ui; font.pixelSize: 14 }
                Repeater {
                    model: Clock.alarms
                    Rectangle {
                        required property var modelData
                        width: parent.width; height: win.narrow ? 100 : 72; radius: Theme.r(16); color: Theme.raised; opacity: modelData.enabled ? 1 : 0.55
                        Text { x: 16; y: win.narrow ? 8 : (parent.height - height) / 2; text: win.two(modelData.hour) + ":" + win.two(modelData.minute)
                               font.family: Theme.display; font.pixelSize: win.narrow ? 29 : 38; color: Theme.primary }
                        Column { x: win.narrow ? 16 : 140; y: win.narrow ? 49 : (parent.height - height) / 2
                            width: win.narrow ? parent.width - 32 : parent.width - 140 - alarmKeys.width - 30
                            Text { width: parent.width; elide: Text.ElideRight; text: modelData.label; font.family: Theme.ui; font.pixelSize: 15; color: Theme.primary }
                            Text { width: parent.width; elide: Text.ElideRight; text: modelData.days === 0 ? qsTr("Every day") : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].filter((d, i) => modelData.days & (1 << i)).join(" ")
                                   font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver } }
                        Row { id: alarmKeys; anchors { right: parent.right; rightMargin: 18 }
                            y: win.narrow ? 14 : (parent.height - height) / 2
                            spacing: 14
                            // on/off switch, the same look as the Control Center's
                            Rectangle { width: 44; height: 24; radius: Theme.rounded ? 12 : 0
                                color: modelData.enabled ? Theme.accent : Theme.alpha(Theme.voidc, 0.55)
                                border.width: 1; border.color: modelData.enabled ? Qt.rgba(1, 1, 1, 0.14) : Theme.alpha(Theme.primary, 0.26)
                                Behavior on color { ColorAnimation { duration: Theme.base } }
                                Rectangle { width: 16; height: 16; radius: Theme.rounded ? 8 : 0; y: 4; x: modelData.enabled ? 24 : 4
                                            color: modelData.enabled ? Theme.accentInk : Theme.muted
                                            Behavior on x { NumberAnimation { duration: Theme.base; easing.type: Easing.OutCubic } }
                                            LineIcon { anchors.centerIn: parent; visible: modelData.enabled; name: "check"; size: 12; color: Theme.accent } }
                                MouseArea { anchors.fill: parent; anchors.margins: -4; cursorShape: Qt.PointingHandCursor; onClicked: Clock.setAlarmEnabled(modelData.id, !modelData.enabled) } }
                            Text { text: qsTr("Delete"); color: Theme.danger; font.family: Theme.ui; font.pixelSize: 13; anchors.verticalCenter: parent.verticalCenter
                                   MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Clock.removeAlarm(modelData.id) } } }
                    }
                }
            }
        }

        // timer
        Item {
            id: timerTab
            anchors.fill: parent; visible: win.tab === "timer"
            property int total: 300
            property real remaining: 300
            property bool running: false
            readonly property bool paused: !running && remaining > 0 && remaining < total
            property real deadline: 0

            function tick() {
                if (!running) return
                remaining = Math.max(0, (deadline - Clock.elapsedMs()) / 1000)
                if (remaining === 0) {
                    running = false
                    Clock.ringNow(qsTr("Timer finished"))
                }
            }
            function toggle() {
                if (running) {
                    tick()
                    running = false
                } else {
                    if (remaining <= 0) remaining = total
                    deadline = Clock.elapsedMs() + Math.round(remaining * 1000)
                    running = true
                }
            }
            function reset(seconds) {
                running = false
                total = seconds
                remaining = seconds
            }
            Timer {
                interval: timerTab.visible && win.showing ? 100 : 1000
                repeat: true
                running: timerTab.running
                onTriggered: timerTab.tick()
            }
            Canvas {
                id: dial; width: Math.min(parent.width, 280, parent.height - (parent.width < 424 ? 166 : 126)); height: width; anchors.horizontalCenter: parent.horizontalCenter
                property real frac: timerTab.total ? timerTab.remaining / timerTab.total : 0
                onFracChanged: if (visible) requestPaint()
                onVisibleChanged: if (visible) requestPaint()
                property color ink: Theme.accentText
                onInkChanged: requestPaint()
                onPaint: { const c = getContext("2d"); c.reset(); c.scale(width / 280, height / 280); c.lineWidth = 10; c.lineCap = "round"
                    c.strokeStyle = Qt.rgba(1, 1, 1, 0.08); c.beginPath(); c.arc(140, 140, 124, 0, Math.PI * 2); c.stroke()
                    c.strokeStyle = ink; c.beginPath(); c.arc(140, 140, 124, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.stroke() }
                Text { anchors.centerIn: parent; font.family: Theme.display; font.pixelSize: Math.round(dial.width / 5); font.features: { "tnum": 1 }; color: Theme.primary
                       text: win.two(Math.floor(Math.ceil(timerTab.remaining) / 60)) + ":" + win.two(Math.ceil(timerTab.remaining) % 60) }
            }
            Grid {
                anchors { top: dial.bottom; topMargin: 16; horizontalCenter: parent.horizontalCenter }
                columns: parent.width < 424 ? 3 : 6
                spacing: 8
                Repeater { model: [60, 300, 600, 900, 1800, 3600]
                    Rectangle { required property int modelData; width: 64; height: 34; radius: Theme.r(17)
                        readonly property bool chosen: timerTab.total === modelData
                        color: chosen ? Theme.accentSoft : presetMouse.containsMouse ? Theme.raised2 : Theme.raised
                        Behavior on color { ColorAnimation { duration: Theme.respond } }
                        border.width: chosen ? 1 : 0; border.color: Theme.accentText
                        Text { anchors.centerIn: parent; text: modelData >= 3600 ? "1 h" : (modelData / 60) + " min"; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13 }
                        MouseArea { id: presetMouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: timerTab.reset(modelData) } } }
            }
            Row {
                anchors { bottom: parent.bottom; horizontalCenter: parent.horizontalCenter }
                    spacing: 12
                Rectangle { width: 120; height: 44; radius: Theme.r(22); color: Theme.accent
                    Text { anchors.centerIn: parent; text: timerTab.running ? qsTr("Pause") : timerTab.paused ? qsTr("Resume") : qsTr("Start"); color: Theme.accentInk; font.family: Theme.ui; font.pixelSize: 15 }
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: timerTab.toggle() } }
                Rectangle { width: 120; height: 44; radius: Theme.r(22); color: Theme.raised
                    Text { anchors.centerIn: parent; text: qsTr("Reset"); color: Theme.primary; font.family: Theme.ui; font.pixelSize: 15 }
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: timerTab.reset(timerTab.total) } }
            }
        }

        // stopwatch
        Item {
            id: sw
            anchors.fill: parent; visible: win.tab === "stopwatch"
            property real ms: 0
            property real started: 0
            property bool running: false
            property var laps: []
            function sample() {
                if (running) ms = Clock.elapsedMs() - started
            }
            function toggle() {
                if (running) sample()
                else started = Clock.elapsedMs() - ms
                running = !running
            }
            function lapOrReset() {
                if (running) {
                    sample()
                    laps = [ms].concat(laps)
                } else {
                    ms = 0
                    laps = []
                }
            }
            Timer {
                interval: 31
                repeat: true
                triggeredOnStart: true
                running: sw.running && sw.visible && win.showing
                onTriggered: sw.sample()
            }
            function fmt(t) { const cs = Math.floor(t / 10) % 100, s = Math.floor(t / 1000) % 60, m = Math.floor(t / 60000)
                              return win.two(m) + ":" + win.two(s) + "." + win.two(cs) }
            Text { id: swText; anchors.horizontalCenter: parent.horizontalCenter; y: 20; text: sw.fmt(sw.ms)
                   font.family: Theme.display; font.pixelSize: Math.min(88, Math.floor(sw.width / 4.9)); font.weight: Font.Light; color: Theme.primary; font.features: { "tnum": 1 } }
            Row {
                id: swBtns; anchors { top: swText.bottom; topMargin: 20; horizontalCenter: parent.horizontalCenter }
                    spacing: 12
                Rectangle { width: 120; height: 44; radius: Theme.r(22); color: Theme.accent
                    Text { anchors.centerIn: parent; text: sw.running ? qsTr("Stop") : qsTr("Start"); color: Theme.accentInk; font.family: Theme.ui; font.pixelSize: 15 }
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor
                                onClicked: sw.toggle() } }
                Rectangle { width: 120; height: 44; radius: Theme.r(22); color: Theme.raised
                    Text { anchors.centerIn: parent; text: sw.running ? qsTr("Lap") : qsTr("Reset"); color: Theme.primary; font.family: Theme.ui; font.pixelSize: 15 }
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor
                                onClicked: sw.lapOrReset() } }
            }
            ListView {
                anchors { top: swBtns.bottom; topMargin: 24; bottom: parent.bottom; horizontalCenter: parent.horizontalCenter }
                width: Math.min(360, parent.width)
                clip: true
                spacing: 6
                model: sw.laps
                delegate: Text {
                    required property real modelData
                    required property int index
                    width: ListView.view.width
                    horizontalAlignment: Text.AlignHCenter
                    text: qsTr("Lap %1   %2").arg(sw.laps.length - index).arg(sw.fmt(modelData))
                    font.family: Theme.mono; font.pixelSize: 15; color: index === 0 ? Theme.accentText : Theme.silver
                }
            }
        }
    }
}
