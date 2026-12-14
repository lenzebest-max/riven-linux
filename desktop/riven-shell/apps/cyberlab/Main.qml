import QtQuick
import QtQuick.Window
import Riven.UI
import Riven.CyberLab.Backend
import "cheatsheets.js" as Cheats

// RIVEN Cyber Lab: guided missions against practice targets that run only on this computer
// (riven-lab), the Security Toolkit in Kali-style categories (riven-tools) and cheat sheets.
Window {
    id: win
    width: 1180; height: 760; minimumWidth: 900; minimumHeight: 600
    visible: true
    title: qsTr("Cyber Lab")
    color: Theme.voidc

    property string page: "home"            // home | missions | tools | cheats
    property string missionId: ""            // open mission page ("" = list)
    property string catFilter: ""
    property int levelFilter: 0
    property string toolCat: ""
    property int hintCount: 0
    property string flagMsg: ""
    property bool flagOk: false
    property bool noticeDismissed: false

    // riven-cyberlab [--page home|missions|tools|cheats] [--mission ID]
    Component.onCompleted: {
        const a = Qt.application.arguments
        const p = a.indexOf("--page"), m = a.indexOf("--mission")
        if (p > 0 && ["home", "missions", "tools", "cheats"].indexOf(a[p + 1]) >= 0) page = a[p + 1]
        if (m > 0 && a[m + 1]) openMission(a[m + 1])
    }

    readonly property var mission: missionId ? (Lab.missions.find(m => m.id === missionId) || null) : null
    readonly property var nextMission: Lab.missions.find(m => m.running) || Lab.missions.find(m => !m.done) || null
    readonly property var levelNames: ["", qsTr("Beginner"), qsTr("Intermediate"), qsTr("Advanced")]
    readonly property var catMeta: ({
        recon:     { n: qsTr("Information gathering"), i: "radar", d: qsTr("Find hosts, ports and services") },
        vuln:      { n: qsTr("Vulnerability analysis"), i: "scan", d: qsTr("Spot known weaknesses") },
        web:       { n: qsTr("Web applications"), i: "globe2", d: qsTr("Break and fix websites") },
        passwords: { n: qsTr("Password attacks"), i: "key", d: qsTr("Hashes, wordlists and weak logins") },
        wireless:  { n: qsTr("Wireless"), i: "wifi", d: qsTr("Wi-Fi security, from captures") },
        sniffing:  { n: qsTr("Sniffing & spoofing"), i: "wave", d: qsTr("Read network traffic") },
        exploit:   { n: qsTr("Exploitation & infrastructure"), i: "bolt", d: qsTr("Turn a weakness into access") },
        reversing: { n: qsTr("Reverse engineering"), i: "cpu", d: qsTr("Take programs apart") },
        forensics: { n: qsTr("Forensics"), i: "search", d: qsTr("Find what files and disks hide") },
        audit:     { n: qsTr("System audit & hardening"), i: "security", d: qsTr("Check and lock down Linux") },
        reporting: { n: qsTr("Reporting"), i: "report", d: qsTr("Write up what you found") },
        crypto:    { n: qsTr("Cryptography"), i: "lock", d: qsTr("Encodings, ciphers and hashes") },
        linux:     { n: qsTr("Linux basics"), i: "terminal", d: qsTr("The command line every hacker needs") }
    })
    function catName(id) {
        const c = Lab.categories.find(x => x.id === id)
        return c ? c.name : (catMeta[id] ? catMeta[id].n : (id || ""))
    }
    function catIcon(id) { return catMeta[id] ? catMeta[id].i : "hex" }
    function openMission(id) { page = "missions"; missionId = id; hintCount = 0; flagMsg = ""; flagOk = false }
    function toolInfo(pkg) {
        for (const g of Lab.toolkit) for (const t of (g.tools || [])) if (t.pkg === pkg) return t
        return null
    }

    // Toolkit grouped by Kali-style category (group.category / tool.category), falling back to the group.
    readonly property var toolCats: {
        const order = ["recon", "vuln", "web", "passwords", "wireless", "sniffing", "exploit", "reversing", "forensics", "audit", "reporting"]
        const map = {}
        for (const g of Lab.toolkit) {
            for (const t of (g.tools || [])) {
                const c = t.category || g.category || g.id
                if (!map[c]) map[c] = { id: c, name: catMeta[c] ? catMeta[c].n : g.name, desc: catMeta[c] ? catMeta[c].d : (g.description || ""), tools: [], installed: 0 }
                map[c].tools.push(t)
                if (t.installed) map[c].installed++
            }
        }
        const rank = k => { const i = order.indexOf(k); return i < 0 ? 99 : i }
        return Object.keys(map).sort((a, b) => rank(a) - rank(b)).map(k => map[k])
    }
    readonly property var shownMissions: Lab.missions.filter(m => (!catFilter || m.category === catFilter) && (!levelFilter || m.level === levelFilter))

    Connections {
        target: Lab
        function onChecked(id, ok, message) {
            if (id !== win.missionId) return
            win.flagOk = ok; win.flagMsg = message
            if (ok) { flagIn.text = ""; win.celebrate() }
        }
    }

    // ---- small building blocks ----------------------------------------------------------------
    component Btn: Rectangle {
        id: b
        property string text
        property string icon: ""
        property bool primary: false
        property bool danger: false
        signal clicked()
        implicitWidth: br.implicitWidth + 30; implicitHeight: 38
        radius: Theme.r(8)
        opacity: enabled ? 1 : 0.45
        color: primary ? (bm.containsMouse ? Qt.lighter(Theme.accent, 1.12) : Theme.accent)
                       : (bm.containsMouse ? Theme.raised2 : Theme.raised)
        border.width: primary ? 0 : 1; border.color: danger ? Theme.alpha(Theme.danger, 0.5) : Theme.lineStrong
        Behavior on color { ColorAnimation { duration: Theme.base } }
        Row {
            id: br; anchors.centerIn: parent; spacing: 8
            LineIcon { visible: b.icon !== ""; name: b.icon || "hex"; size: 16; anchors.verticalCenter: parent.verticalCenter
                       color: b.primary ? Theme.accentInk : (b.danger ? Theme.danger : Theme.accentText) }
            Text { text: b.text; anchors.verticalCenter: parent.verticalCenter; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold
                   color: b.primary ? Theme.accentInk : (b.danger ? Theme.danger : Theme.primary) }
        }
        MouseArea { id: bm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: b.clicked() }
    }

    component Chip: Rectangle {
        id: ch
        property string text
        property bool active: false
        signal clicked()
        implicitWidth: chText.implicitWidth + 26; implicitHeight: 30
        radius: Theme.r(6)
        color: active ? Theme.accent : (chm.containsMouse ? Theme.raised2 : Theme.raised)
        border.width: active ? 0 : 1; border.color: Theme.line
        Text { id: chText; anchors.centerIn: parent; text: ch.text; font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.Medium
               color: ch.active ? Theme.accentInk : Theme.silver }
        MouseArea { id: chm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: ch.clicked() }
    }

    component LevelBars: Row {
        id: lv
        property int level: 1
        spacing: 3
        Repeater { model: 3
            Rectangle { required property int index; width: 14; height: 4; anchors.verticalCenter: parent.verticalCenter
                        color: index < lv.level ? Theme.accentText : Theme.raised2 } }
    }

    // A command you can select or copy with one click.
    component CmdBlock: Rectangle {
        id: cb
        property string cmd
        property bool copied: false
        height: Math.max(42, ct.implicitHeight + 22)
        radius: Theme.r(6); color: "#0D0D16"; border.width: 1; border.color: Theme.line
        Rectangle { width: 2; height: parent.height; color: Theme.accentText }
        Text { x: 14; y: 11; text: "$"; font.family: Theme.mono; font.pixelSize: 13; color: Theme.accentText }
        TextEdit {
            id: ct
            x: 30; y: 11; width: cb.width - 30 - copyBtn.width - 22
            text: cb.cmd; readOnly: true; selectByMouse: true; wrapMode: TextEdit.WrapAnywhere
            font.family: Theme.mono; font.pixelSize: 13; color: Theme.primary
            selectionColor: Theme.accent; selectedTextColor: Theme.accentInk
        }
        Rectangle {
            id: copyBtn
            anchors { right: parent.right; rightMargin: 7; top: parent.top; topMargin: 7 }
            width: cpRow.implicitWidth + 18; height: 28; radius: Theme.r(5)
            color: cpm.containsMouse ? Theme.raised2 : Theme.raised
            Row { id: cpRow; anchors.centerIn: parent; spacing: 6
                LineIcon { name: cb.copied ? "check" : "copy"; size: 13; color: cb.copied ? Theme.ok : Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                Text { text: cb.copied ? qsTr("Copied") : qsTr("Copy"); font.family: Theme.ui; font.pixelSize: 12; color: cb.copied ? Theme.ok : Theme.silver
                       anchors.verticalCenter: parent.verticalCenter } }
            MouseArea { id: cpm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                        onClicked: { Lab.copy(cb.cmd); cb.copied = true; copiedT.restart() } }
        }
        Timer { id: copiedT; interval: 1500; onTriggered: cb.copied = false }
    }

    component SectionLabel: Text {
        font.family: Theme.mono; font.pixelSize: 11; font.letterSpacing: 2.4; color: Theme.accentText
    }

    component Panel: Rectangle {
        radius: Theme.r(10); color: Theme.surface; border.width: 1; border.color: Theme.line
    }

    // ---- sidebar -------------------------------------------------------------------------------
    Rectangle {
        id: side
        width: 236; height: parent.height; color: Theme.surface
        Rectangle { anchors.right: parent.right; width: 1; height: parent.height; color: Theme.line }

        Row {
            id: brand
            x: 22; y: 24; spacing: 12
            RivenMark { width: 34; height: 34; anchors.verticalCenter: parent.verticalCenter }
            Column {
                anchors.verticalCenter: parent.verticalCenter
                Text { text: qsTr("Cyber Lab"); font.family: Theme.display; font.pixelSize: 21; font.weight: Font.DemiBold; color: Theme.primary }
                Text { text: "RIVEN · LEARN BY DOING"; font.family: Theme.mono; font.pixelSize: 9; font.letterSpacing: 1.8; color: Theme.muted }
            }
        }

        Column {
            anchors { top: brand.bottom; topMargin: 30; left: parent.left; right: parent.right; leftMargin: 12; rightMargin: 12 }
            spacing: 4
            Repeater {
                model: [{ k: "home", t: qsTr("Home"), i: "home" }, { k: "missions", t: qsTr("Missions"), i: "star" },
                        { k: "tools", t: qsTr("Tools"), i: "terminal" }, { k: "cheats", t: qsTr("Cheat sheets"), i: "note" }]
                Rectangle {
                    required property var modelData
                    readonly property bool cur: win.page === modelData.k
                    width: parent.width; height: 42; radius: Theme.r(8)
                    color: cur ? Theme.accentSoft : (nm.containsMouse ? Theme.raised : "transparent")
                    Behavior on color { ColorAnimation { duration: Theme.base } }
                    Rectangle { visible: parent.cur; width: 3; height: 20; anchors.verticalCenter: parent.verticalCenter; color: Theme.accentText }
                    Row { x: 16; anchors.verticalCenter: parent.verticalCenter; spacing: 12
                        LineIcon { name: modelData.i; size: 18; color: parent.parent.cur ? Theme.accentText : Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                        Text { text: modelData.t; font.family: Theme.ui; font.pixelSize: 14; font.weight: parent.parent.cur ? Font.DemiBold : Font.Normal
                               color: parent.parent.cur ? Theme.primary : Theme.silver; anchors.verticalCenter: parent.verticalCenter } }
                    Text { visible: modelData.k === "missions" && Lab.missions.some(m => m.running)
                           anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                           text: "LIVE"; font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 1.5; color: Theme.ok }
                    MouseArea { id: nm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                onClicked: { win.page = modelData.k; if (modelData.k === "missions") win.missionId = "" } }
                }
            }
        }

        Column {
            anchors { bottom: parent.bottom; bottomMargin: 22; left: parent.left; right: parent.right; leftMargin: 22; rightMargin: 22 }
            spacing: 10
            SectionLabel { text: qsTr("PROGRESS") }
            Rectangle { width: parent.width; height: 6; color: Theme.raised2
                Rectangle { height: parent.height; width: Lab.total ? parent.width * Lab.doneCount / Lab.total : 0; color: Theme.accentText
                            Behavior on width { NumberAnimation { duration: Theme.slow; easing.type: Easing.OutCubic } } } }
            Text { text: qsTr("%1 of %2 missions done").arg(Lab.doneCount).arg(Lab.total); font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
            Text { visible: Lab.missions.some(m => m.running); text: qsTr("Stop all targets"); font.family: Theme.ui; font.pixelSize: 12; color: Theme.accentText
                   MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Lab.stop("") } }
            Row { spacing: 8; topPadding: 6
                LineIcon { name: "lock"; size: 13; color: Theme.muted; anchors.verticalCenter: parent.verticalCenter }
                Text { text: qsTr("Authorised testing only"); font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted; anchors.verticalCenter: parent.verticalCenter } }
        }
    }

    // ---- content -------------------------------------------------------------------------------
    Item {
        id: content
        anchors { left: side.right; right: parent.right; top: parent.top; bottom: parent.bottom }

        // banners shared by Home and Missions
        Column {
            id: banners
            anchors { top: parent.top; left: parent.left; right: parent.right; topMargin: visible ? 20 : 0; leftMargin: 32; rightMargin: 32 }
            visible: (win.page === "home" || win.page === "missions") && (Lab.engineMissing || (Lab.loaded && !Lab.accepted && !Lab.engineMissing))
            height: visible ? implicitHeight : 0
            spacing: 8
            Rectangle {
                visible: Lab.engineMissing
                width: parent.width; height: 48; radius: Theme.r(8)
                color: Theme.alpha(Theme.warn, 0.1); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.4)
                Text { x: 16; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 32; elide: Text.ElideRight
                       text: qsTr("The Cyber Lab engine (riven-lab) isn't installed, so missions can't run. Tools and cheat sheets still work.")
                       font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
            }
            Rectangle {
                visible: Lab.loaded && !Lab.accepted && !Lab.engineMissing
                width: parent.width; height: 52; radius: Theme.r(8)
                color: Theme.alpha(Theme.warn, 0.1); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.4)
                Text { x: 16; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 180; elide: Text.ElideRight
                       text: qsTr("Accept the legal notice to start missions.")
                       font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                Btn { anchors { right: parent.right; rightMargin: 8; verticalCenter: parent.verticalCenter }
                      text: qsTr("Read the notice"); onClicked: win.noticeDismissed = false }
            }
        }

        Item {
            anchors { top: banners.bottom; left: parent.left; right: parent.right; bottom: parent.bottom }

            // ================= HOME =================
            Flickable {
                id: home
                anchors.fill: parent; visible: win.page === "home"
                contentHeight: homeCol.height + 64; clip: true
                boundsBehavior: Flickable.StopAtBounds
                Column {
                    id: homeCol
                    x: 32; y: 28; width: home.width - 64
                    spacing: 26

                    // hero: progress ring + bar
                    Rectangle {
                        width: parent.width; height: 214; radius: Theme.r(12)
                        border.width: 1; border.color: Theme.line
                        gradient: Gradient { orientation: Gradient.Horizontal
                            GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.26) }
                            GradientStop { position: 0.7; color: Theme.surface } }
                        Rectangle { x: 1; y: 1; width: parent.width * 0.55; height: 1
                            gradient: Gradient { orientation: Gradient.Horizontal
                                GradientStop { position: 0; color: Theme.accentText } GradientStop { position: 1; color: "transparent" } } }
                        RivenMark { anchors { right: ring.left; rightMargin: 24; verticalCenter: parent.verticalCenter }
                                    width: 150; height: 150; opacity: 0.07; color: Theme.accentText; nodeColor: Theme.accentText }
                        Column {
                            x: 32; anchors.verticalCenter: parent.verticalCenter
                            width: parent.width - ring.width - 120
                            spacing: 10
                            SectionLabel { text: qsTr("RIVEN CYBER LAB") }
                            Text { width: parent.width; wrapMode: Text.Wrap; text: qsTr("Learn security by doing.")
                                   font.family: Theme.display; font.pixelSize: 34; font.weight: Font.DemiBold; color: Theme.primary }
                            Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
                                   text: qsTr("Hands-on missions against practice targets that run only on this computer. Find the flag, prove the skill.")
                                   font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver }
                            Item { width: 1; height: 4 }
                            Rectangle { width: Math.min(parent.width, 420); height: 6; color: Qt.rgba(1, 1, 1, 0.08)
                                Rectangle { height: parent.height; width: Lab.total ? parent.width * Lab.doneCount / Lab.total : 0; color: Theme.accentText
                                            Behavior on width { NumberAnimation { duration: Theme.cinematic; easing.type: Easing.OutCubic } } } }
                        }
                        Canvas {
                            id: ring
                            width: 148; height: 148
                            anchors { right: parent.right; rightMargin: 36; verticalCenter: parent.verticalCenter }
                            property real frac: Lab.total ? Lab.doneCount / Lab.total : 0
                            Behavior on frac { NumberAnimation { duration: Theme.cinematic; easing.type: Easing.OutCubic } }
                            onFracChanged: requestPaint()
                            onPaint: {
                                const c = getContext("2d"); c.reset(); c.lineWidth = 9; c.lineCap = "butt"
                                c.strokeStyle = Qt.rgba(1, 1, 1, 0.08); c.beginPath(); c.arc(74, 74, 64, 0, Math.PI * 2); c.stroke()
                                c.strokeStyle = Theme.accentText; c.beginPath(); c.arc(74, 74, 64, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); c.stroke()
                            }
                            Column { anchors.centerIn: parent
                                Text { anchors.horizontalCenter: parent.horizontalCenter; text: Lab.doneCount + "/" + Lab.total
                                       font.family: Theme.display; font.pixelSize: 32; font.weight: Font.DemiBold; color: Theme.primary }
                                Text { anchors.horizontalCenter: parent.horizontalCenter; text: qsTr("missions"); font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted } }
                        }
                    }

                    // continue + safety
                    Row {
                        width: parent.width; spacing: 16
                        Panel {
                            width: (parent.width - 16) * 0.6; height: 168
                            Column {
                                x: 24; y: 22; width: parent.width - 48; spacing: 8
                                SectionLabel { text: win.nextMission && win.nextMission.running ? qsTr("RUNNING NOW") : (win.nextMission ? qsTr("CONTINUE") : qsTr("ALL DONE")) }
                                Text { width: parent.width; elide: Text.ElideRight
                                       text: win.nextMission ? win.nextMission.title : (Lab.total ? qsTr("Every mission completed") : qsTr("No missions yet"))
                                       font.family: Theme.display; font.pixelSize: 22; color: Theme.primary }
                                Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 1
                                       text: win.nextMission ? win.catName(win.nextMission.category) + "  ·  " + win.levelNames[win.nextMission.level] + "  ·  " + (win.nextMission.summary || "")
                                                             : (Lab.total ? qsTr("Reset a mission to play it again.") : "")
                                       font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                            }
                            Btn { anchors { left: parent.left; leftMargin: 24; bottom: parent.bottom; bottomMargin: 20 }
                                  visible: !!win.nextMission; primary: true; icon: "play"
                                  text: win.nextMission && win.nextMission.running ? qsTr("Back to mission") : qsTr("Open mission")
                                  onClicked: win.openMission(win.nextMission.id) }
                        }
                        Panel {
                            width: (parent.width - 16) * 0.4; height: 168
                            Column {
                                x: 22; y: 22; width: parent.width - 44; spacing: 10
                                SectionLabel { text: qsTr("SAFE BY DESIGN") }
                                Repeater {
                                    model: [qsTr("Targets listen on 127.0.0.1 only"), qsTr("They stop by themselves after 2 hours"), qsTr("Nothing touches other computers")]
                                    Row { required property string modelData; spacing: 10
                                        LineIcon { name: "check"; size: 15; color: Theme.ok; anchors.verticalCenter: parent.verticalCenter }
                                        Text { text: modelData; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter } }
                                }
                            }
                        }
                    }

                    // category tiles
                    Column {
                        width: parent.width; spacing: 14
                        visible: Lab.categories.length > 0
                        SectionLabel { text: qsTr("CATEGORIES") }
                        Flow {
                            id: tiles
                            width: parent.width; spacing: 12
                            readonly property int cols: Math.max(2, Math.floor((width + 12) / 230))
                            Repeater {
                                model: Lab.categories.filter(c => Lab.missions.some(m => m.category === c.id))
                                Rectangle {
                                    required property var modelData
                                    readonly property var ms: Lab.missions.filter(m => m.category === modelData.id)
                                    readonly property int done: ms.filter(m => m.done).length
                                    width: (tiles.width - (tiles.cols - 1) * 12) / tiles.cols; height: 124
                                    radius: Theme.r(10); color: tm.containsMouse ? Theme.raised : Theme.surface
                                    border.width: 1; border.color: tm.containsMouse ? Theme.alpha(Theme.accentText, 0.5) : Theme.line
                                    Behavior on color { ColorAnimation { duration: Theme.base } }
                                    Rectangle { x: 18; y: 18; width: 36; height: 36; color: Theme.accentSoft
                                        LineIcon { anchors.centerIn: parent; name: win.catIcon(modelData.id); size: 20; color: Theme.accentText } }
                                    Text { anchors { right: parent.right; rightMargin: 16; top: parent.top; topMargin: 20 }
                                           text: parent.done + "/" + parent.ms.length; font.family: Theme.mono; font.pixelSize: 12
                                           color: parent.done === parent.ms.length ? Theme.ok : Theme.muted }
                                    Column { x: 18; y: 64; width: parent.width - 36; spacing: 3
                                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold; color: Theme.primary }
                                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.desc || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted } }
                                    Rectangle { anchors.bottom: parent.bottom; x: 1; width: (parent.width - 2) * (parent.ms.length ? parent.done / parent.ms.length : 0); height: 2; color: Theme.accentText }
                                    MouseArea { id: tm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                                onClicked: { win.catFilter = modelData.id; win.levelFilter = 0; win.missionId = ""; win.page = "missions" } }
                                }
                            }
                        }
                    }
                }
            }

            // ================= MISSION LIST =================
            Flickable {
                id: list
                anchors.fill: parent; visible: win.page === "missions" && !win.mission
                contentHeight: listCol.height + 64; clip: true
                boundsBehavior: Flickable.StopAtBounds
                Column {
                    id: listCol
                    x: 32; y: 28; width: list.width - 64
                    spacing: 18
                    Column { spacing: 4
                        Text { text: qsTr("Missions"); font.family: Theme.display; font.pixelSize: 30; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { text: qsTr("From your first port scan to full exploitation. Every target runs on this computer only.")
                               font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver } }
                    Flow {
                        width: parent.width; spacing: 8
                        Chip { text: qsTr("All categories"); active: win.catFilter === ""; onClicked: win.catFilter = "" }
                        Repeater {
                            model: Lab.categories.filter(c => Lab.missions.some(m => m.category === c.id))
                            Chip { required property var modelData; text: modelData.name; active: win.catFilter === modelData.id
                                   onClicked: win.catFilter = (win.catFilter === modelData.id ? "" : modelData.id) }
                        }
                    }
                    Row {
                        spacing: 8
                        Repeater {
                            model: [0, 1, 2, 3]
                            Chip { required property int modelData; text: modelData ? win.levelNames[modelData] : qsTr("All levels")
                                   active: win.levelFilter === modelData; onClicked: win.levelFilter = modelData }
                        }
                    }
                    Text { visible: Lab.loaded && win.shownMissions.length === 0
                           text: Lab.missions.length ? qsTr("No missions match these filters.") : qsTr("No missions are installed.")
                           font.family: Theme.ui; font.pixelSize: 14; color: Theme.muted }
                    Flow {
                        id: grid
                        width: parent.width; spacing: 14
                        readonly property int cols: width > 980 ? 3 : 2
                        Repeater {
                            model: win.shownMissions
                            Rectangle {
                                id: mcard
                                required property var modelData
                                width: (grid.width - (grid.cols - 1) * 14) / grid.cols; height: 178
                                radius: Theme.r(10); color: mm.containsMouse ? Theme.raised : Theme.surface
                                border.width: 1; border.color: modelData.running ? Theme.alpha(Theme.ok, 0.55) : (mm.containsMouse ? Theme.alpha(Theme.accentText, 0.5) : Theme.line)
                                Behavior on color { ColorAnimation { duration: Theme.base } }
                                Row { x: 20; y: 18; spacing: 8
                                    LineIcon { name: win.catIcon(mcard.modelData.category); size: 14; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
                                    Text { text: win.catName(mcard.modelData.category).toUpperCase(); font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 1.6; color: Theme.accentText
                                           anchors.verticalCenter: parent.verticalCenter } }
                                Rectangle {
                                    visible: mcard.modelData.done || mcard.modelData.running
                                    anchors { right: parent.right; rightMargin: 16; top: parent.top; topMargin: 14 }
                                    width: stTxt.implicitWidth + 18; height: 22
                                    color: mcard.modelData.running ? Theme.alpha(Theme.ok, 0.14) : Theme.accentSoft
                                    Text { id: stTxt; anchors.centerIn: parent; text: mcard.modelData.running ? qsTr("LIVE") : qsTr("DONE")
                                           font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 1.5; color: mcard.modelData.running ? Theme.ok : Theme.accentText }
                                }
                                Column {
                                    x: 20; y: 46; width: parent.width - 40; spacing: 6
                                    Text { width: parent.width; elide: Text.ElideRight; text: mcard.modelData.title
                                           font.family: Theme.display; font.pixelSize: 19; font.weight: Font.Medium; color: Theme.primary }
                                    Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; text: mcard.modelData.summary || ""
                                           font.family: Theme.ui; font.pixelSize: 13; lineHeight: 1.15; color: Theme.silver }
                                }
                                Row {
                                    x: 20; anchors { bottom: parent.bottom; bottomMargin: 18 }
                                    spacing: 10
                                    LevelBars { level: mcard.modelData.level; anchors.verticalCenter: parent.verticalCenter }
                                    Text { text: win.levelNames[mcard.modelData.level] || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted; anchors.verticalCenter: parent.verticalCenter }
                                    Text { text: (mcard.modelData.tools || []).slice(0, 3).join("  "); font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted
                                           width: mcard.width - 220; elide: Text.ElideRight; anchors.verticalCenter: parent.verticalCenter }
                                }
                                MouseArea { id: mm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: win.openMission(mcard.modelData.id) }
                            }
                        }
                    }
                }
            }

            // ================= MISSION PAGE =================
            Flickable {
                id: detail
                anchors.fill: parent; visible: win.page === "missions" && !!win.mission
                contentHeight: dCol.height + 80; clip: true
                boundsBehavior: Flickable.StopAtBounds
                readonly property var m: win.mission || ({ title: "", steps: [], hints: [], targets: [], tools: [], level: 1 })
                Column {
                    id: dCol
                    x: 32; y: 24; width: Math.min(detail.width - 64, 900)
                    spacing: 22

                    Row { spacing: 6
                        LineIcon { name: "left"; size: 14; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
                        Text { text: qsTr("All missions"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.accentText
                               MouseArea { anchors.fill: parent; anchors.margins: -6; cursorShape: Qt.PointingHandCursor; onClicked: win.missionId = "" } } }

                    Column {
                        width: parent.width; spacing: 8
                        Row { spacing: 10
                            LineIcon { name: win.catIcon(detail.m.category); size: 14; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
                            Text { text: win.catName(detail.m.category).toUpperCase(); font.family: Theme.mono; font.pixelSize: 11; font.letterSpacing: 1.8; color: Theme.accentText
                                   anchors.verticalCenter: parent.verticalCenter }
                            LevelBars { level: detail.m.level; anchors.verticalCenter: parent.verticalCenter }
                            Text { text: win.levelNames[detail.m.level] || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted; anchors.verticalCenter: parent.verticalCenter }
                            Text { visible: !!detail.m.done; text: "·  " + qsTr("Completed"); font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold; color: Theme.ok
                                   anchors.verticalCenter: parent.verticalCenter }
                        }
                        Text { width: parent.width; wrapMode: Text.Wrap; text: detail.m.title
                               font.family: Theme.display; font.pixelSize: 32; font.weight: Font.DemiBold; color: Theme.primary }
                    }

                    // briefing
                    Rectangle {
                        width: parent.width; height: story.implicitHeight + 60; radius: Theme.r(10)
                        color: Theme.surface; border.width: 1; border.color: Theme.line
                        Rectangle { width: 3; height: parent.height; color: Theme.accent }
                        SectionLabel { x: 24; y: 18; text: qsTr("BRIEFING") }
                        Text { id: story; x: 24; y: 40; width: parent.width - 48; wrapMode: Text.Wrap; text: detail.m.story || detail.m.summary || ""
                               font.family: Theme.ui; font.pixelSize: 15; lineHeight: 1.3; color: Theme.primary }
                    }

                    // target controls
                    Panel {
                        width: parent.width; height: tgtCol.height + 40
                        Column {
                            id: tgtCol
                            x: 24; y: 20; width: parent.width - 48; spacing: 14
                            Row { spacing: 10
                                Rectangle { width: 10; height: 10; anchors.verticalCenter: parent.verticalCenter; color: detail.m.running ? Theme.ok : Theme.raised2
                                    SequentialAnimation on opacity { running: !!detail.m.running; loops: Animation.Infinite
                                        NumberAnimation { to: 0.3; duration: 700 } NumberAnimation { to: 1; duration: 700 } } }
                                SectionLabel { text: detail.m.running ? qsTr("TARGET RUNNING") : ((detail.m.targets || []).length ? qsTr("PRACTICE TARGET") : qsTr("MISSION FILES"))
                                               anchors.verticalCenter: parent.verticalCenter }
                            }
                            Repeater {
                                model: detail.m.targets || []
                                Row { required property var modelData; spacing: 14
                                    Rectangle { width: hp.implicitWidth + 20; height: 30; color: "#0D0D16"; border.width: 1; border.color: Theme.line
                                        Text { id: hp; anchors.centerIn: parent; text: modelData.host + ":" + modelData.port; font.family: Theme.mono; font.pixelSize: 13
                                               color: detail.m.running ? Theme.ok : Theme.silver } }
                                    Text { text: modelData.what || ""; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                                }
                            }
                            Text { visible: !!detail.m.workdir; width: parent.width; elide: Text.ElideMiddle
                                   text: qsTr("Your folder: %1").arg(detail.m.workdir || ""); font.family: Theme.mono; font.pixelSize: 12; color: Theme.muted }
                            Flow {
                                width: parent.width; spacing: 10
                                Btn { visible: !detail.m.running; primary: true; icon: "play"
                                      enabled: Lab.accepted && !Lab.busy && !Lab.engineMissing
                                      text: Lab.busyMission === detail.m.id ? qsTr("Starting…") : ((detail.m.targets || []).length ? qsTr("Start target") : qsTr("Start mission"))
                                      onClicked: Lab.start(detail.m.id) }
                                Btn { visible: !!detail.m.running; danger: true; icon: "stop"; enabled: !Lab.busy
                                      text: Lab.busyMission === detail.m.id ? qsTr("Stopping…") : qsTr("Stop target")
                                      onClicked: Lab.stop(detail.m.id) }
                                Btn { icon: "terminal"; text: qsTr("Open terminal here"); onClicked: Lab.openTerminal(detail.m.workdir || "") }
                                Btn { visible: !!detail.m.done; icon: "refresh"; text: qsTr("Reset mission"); enabled: !Lab.busy; onClicked: { Lab.reset(detail.m.id); win.flagMsg = "" } }
                            }
                            Text { visible: !Lab.accepted && !Lab.engineMissing; text: qsTr("Accept the legal notice first (banner above).")
                                   font.family: Theme.ui; font.pixelSize: 12; color: Theme.warn }
                        }
                    }

                    // tools this mission uses
                    Column {
                        width: parent.width; spacing: 10
                        visible: (detail.m.tools || []).length > 0
                        SectionLabel { text: qsTr("TOOLS") }
                        Flow {
                            width: parent.width; spacing: 8
                            Repeater {
                                model: detail.m.tools || []
                                Rectangle {
                                    required property string modelData
                                    readonly property var info: win.toolInfo(modelData)
                                    readonly property bool canInstall: !!info && !info.installed
                                    width: tr.implicitWidth + 24; height: 32
                                    color: Theme.raised; border.width: 1; border.color: canInstall ? Theme.alpha(Theme.accentText, 0.4) : Theme.line
                                    Row { id: tr; anchors.centerIn: parent; spacing: 8
                                        LineIcon { name: parent.parent.canInstall ? "download" : "check"; size: 13; anchors.verticalCenter: parent.verticalCenter
                                                   color: parent.parent.canInstall ? Theme.accentText : (parent.parent.info ? Theme.ok : Theme.muted) }
                                        Text { text: modelData; font.family: Theme.mono; font.pixelSize: 12; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter }
                                        Text { visible: parent.parent.canInstall; anchors.verticalCenter: parent.verticalCenter
                                               text: Lab.toolsBusy === modelData ? qsTr("installing…") : qsTr("install")
                                               font.family: Theme.ui; font.pixelSize: 12; color: Theme.accentText } }
                                    MouseArea { anchors.fill: parent; enabled: parent.canInstall && Lab.toolsBusy === ""; cursorShape: Qt.PointingHandCursor
                                                onClicked: Lab.installTool(modelData) }
                                }
                            }
                        }
                    }

                    // steps
                    Column {
                        width: parent.width; spacing: 12
                        visible: (detail.m.steps || []).length > 0
                        SectionLabel { text: qsTr("STEPS") }
                        Repeater {
                            model: detail.m.steps || []
                            Item {
                                required property var modelData
                                required property int index
                                width: dCol.width; height: Math.max(30, stepCol.height)
                                Rectangle { width: 30; height: 30; color: Theme.accent
                                    Text { anchors.centerIn: parent; text: index + 1; font.family: Theme.display; font.pixelSize: 15; font.weight: Font.Bold; color: Theme.accentInk } }
                                Column {
                                    id: stepCol
                                    x: 46; width: parent.width - 46; spacing: 8
                                    Text { width: parent.width; wrapMode: Text.Wrap; text: modelData.text || ""; topPadding: 5
                                           font.family: Theme.ui; font.pixelSize: 14; lineHeight: 1.25; color: Theme.primary }
                                    CmdBlock { visible: !!modelData.cmd; width: parent.width; cmd: modelData.cmd || "" }
                                }
                            }
                        }
                    }

                    // hints, one at a time
                    Column {
                        width: parent.width; spacing: 10
                        visible: (detail.m.hints || []).length > 0
                        SectionLabel { text: qsTr("HINTS") }
                        Repeater {
                            model: (detail.m.hints || []).slice(0, win.hintCount)
                            Rectangle {
                                required property string modelData
                                required property int index
                                width: dCol.width; height: ht.implicitHeight + 24
                                color: Theme.alpha(Theme.warn, 0.07); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.3)
                                Text { id: ht; x: 16; y: 12; width: parent.width - 32; wrapMode: Text.Wrap
                                       text: qsTr("Hint %1:").arg(index + 1) + "  " + modelData; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                                opacity: 0
                                Component.onCompleted: opacity = 1
                                Behavior on opacity { NumberAnimation { duration: Theme.slow } }
                            }
                        }
                        Btn { visible: win.hintCount < (detail.m.hints || []).length; icon: "info"
                              text: qsTr("Show hint %1 of %2").arg(win.hintCount + 1).arg((detail.m.hints || []).length)
                              onClicked: win.hintCount++ }
                    }

                    // flag
                    Panel {
                        width: parent.width; height: flagCol.height + 44
                        border.color: win.flagOk ? Theme.alpha(Theme.ok, 0.5) : Theme.line
                        Column {
                            id: flagCol
                            x: 24; y: 22; width: parent.width - 48; spacing: 12
                            SectionLabel { text: qsTr("CAPTURE THE FLAG") }
                            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                                   text: detail.m.done ? qsTr("You already captured this flag. Enter it again any time.") : qsTr("Flags look like RIVEN{…}. Paste the one you found.") }
                            Row {
                                width: parent.width; spacing: 10
                                Rectangle {
                                    width: parent.width - checkBtn.width - 10; height: 42; radius: Theme.r(8)
                                    color: "#0D0D16"; border.width: 1; border.color: flagIn.activeFocus ? Theme.accentText : Theme.lineStrong
                                    TextInput {
                                        id: flagIn
                                        anchors { fill: parent; leftMargin: 14; rightMargin: 14 }
                                        verticalAlignment: TextInput.AlignVCenter; clip: true
                                        font.family: Theme.mono; font.pixelSize: 14; color: Theme.primary; maximumLength: 200
                                        selectionColor: Theme.accent; selectedTextColor: Theme.accentInk
                                        onAccepted: if (text.trim()) Lab.check(detail.m.id, text)
                                        onTextChanged: if (!win.flagOk) win.flagMsg = ""
                                        Text { visible: !flagIn.text; anchors.verticalCenter: parent.verticalCenter; text: "RIVEN{...}"; color: Theme.muted; font: flagIn.font }
                                    }
                                }
                                Btn { id: checkBtn; primary: true; icon: "check"; height: 42
                                      enabled: flagIn.text.trim().length > 0 && !Lab.busy && !Lab.engineMissing
                                      text: Lab.busy && Lab.busyMission === detail.m.id ? qsTr("Checking…") : qsTr("Check")
                                      onClicked: Lab.check(detail.m.id, flagIn.text) }
                            }
                            Text { visible: win.flagMsg.length > 0; width: parent.width; wrapMode: Text.Wrap; text: win.flagMsg
                                   font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: win.flagOk ? Theme.ok : Theme.danger }
                        }
                    }
                }
            }

            // ================= TOOLS =================
            Item {
                id: tools
                anchors { fill: parent; margins: 32; topMargin: 28 }
                visible: win.page === "tools"
                readonly property var cur: win.toolCats.find(c => c.id === win.toolCat) || win.toolCats[0] || null
                Column {
                    id: toolsHead
                    width: parent.width; spacing: 12
                    Column { spacing: 4
                        Text { text: qsTr("Tools"); font.family: Theme.display; font.pixelSize: 30; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { text: qsTr("Official Debian packages, sorted the way Kali does it. Installed only when you ask.")
                               font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver } }
                    Rectangle {
                        width: parent.width; height: noteTxt.implicitHeight + 22; radius: Theme.r(8)
                        color: Theme.alpha(Theme.warn, 0.08); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.35)
                        Text { id: noteTxt; x: 16; y: 11; width: parent.width - 32; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary
                               text: qsTr("Only test computers and networks you own or have written permission to test. Anything else is illegal in most countries.") }
                    }
                }
                Text { anchors { top: toolsHead.bottom; topMargin: 20 } visible: win.toolCats.length === 0
                       text: qsTr("The Security Toolkit isn't installed."); font.family: Theme.ui; font.pixelSize: 14; color: Theme.muted }
                ListView {
                    id: catList
                    anchors { top: toolsHead.bottom; topMargin: 18; bottom: parent.bottom; left: parent.left }
                    width: 268; clip: true; spacing: 2
                    model: win.toolCats
                    boundsBehavior: Flickable.StopAtBounds
                    delegate: Rectangle {
                        required property var modelData
                        readonly property bool cur: tools.cur && tools.cur.id === modelData.id
                        width: catList.width - 8; height: 46; radius: Theme.r(8)
                        color: cur ? Theme.accentSoft : (cm2.containsMouse ? Theme.raised : "transparent")
                        Rectangle { visible: parent.cur; width: 3; height: 20; anchors.verticalCenter: parent.verticalCenter; color: Theme.accentText }
                        LineIcon { x: 14; anchors.verticalCenter: parent.verticalCenter; name: win.catIcon(modelData.id); size: 17; color: parent.cur ? Theme.accentText : Theme.silver }
                        Text { x: 42; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 96; elide: Text.ElideRight; text: modelData.name
                               font.family: Theme.ui; font.pixelSize: 13; font.weight: parent.cur ? Font.DemiBold : Font.Normal; color: parent.cur ? Theme.primary : Theme.silver }
                        Text { anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                               text: modelData.installed + "/" + modelData.tools.length; font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
                        MouseArea { id: cm2; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: win.toolCat = modelData.id }
                    }
                }
                ListView {
                    id: toolList
                    anchors { top: toolsHead.bottom; topMargin: 18; bottom: parent.bottom; left: catList.right; leftMargin: 20; right: parent.right }
                    clip: true; spacing: 8
                    boundsBehavior: Flickable.StopAtBounds
                    model: tools.cur ? tools.cur.tools : []
                    header: Column {
                        width: toolList.width; spacing: 4; bottomPadding: 12
                        Text { text: tools.cur ? tools.cur.name : ""; font.family: Theme.display; font.pixelSize: 22; color: Theme.primary }
                        Text { text: tools.cur ? tools.cur.desc : ""; width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                    }
                    delegate: Rectangle {
                        required property var modelData
                        width: toolList.width; height: 66; radius: Theme.r(8)
                        color: Theme.surface; border.width: 1; border.color: Theme.line
                        Rectangle { x: 16; anchors.verticalCenter: parent.verticalCenter; width: 34; height: 34
                                    color: modelData.installed ? Theme.alpha(Theme.ok, 0.12) : Theme.raised
                            LineIcon { anchors.centerIn: parent; size: 17; name: modelData.installed ? "check" : (modelData.gui ? "display" : "terminal")
                                       color: modelData.installed ? Theme.ok : Theme.silver } }
                        Column {
                            x: 64; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 64 - toolBtns.width - 24; spacing: 3
                            Row { spacing: 10
                                Text { text: modelData.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold; color: Theme.primary }
                                Text { text: modelData.pkg; font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted; anchors.baseline: parent.children[0].baseline } }
                            Text { width: parent.width; elide: Text.ElideRight; text: modelData.desc || ""; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                        }
                        Row {
                            id: toolBtns
                            anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                            spacing: 8
                            Btn { visible: modelData.installed; icon: modelData.gui ? "display" : "terminal"; text: qsTr("Open")
                                  onClicked: Lab.launchTool(modelData.cli || "", modelData.gui || "") }
                            Btn { visible: !modelData.installed; primary: true; icon: "download"; enabled: Lab.toolsBusy === ""
                                  text: Lab.toolsBusy === modelData.pkg ? qsTr("Installing…") : qsTr("Install")
                                  onClicked: Lab.installTool(modelData.pkg) }
                        }
                    }
                }
            }

            // ================= CHEAT SHEETS =================
            Flickable {
                id: cheats
                anchors.fill: parent; visible: win.page === "cheats"
                contentHeight: chCol.height + 64; clip: true
                boundsBehavior: Flickable.StopAtBounds
                Column {
                    id: chCol
                    x: 32; y: 28; width: cheats.width - 64
                    spacing: 18
                    Column { spacing: 4
                        Text { text: qsTr("Cheat sheets"); font.family: Theme.display; font.pixelSize: 30; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { text: qsTr("The commands you'll reach for most. Practise them on the Cyber Lab targets (127.0.0.1).")
                               font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver } }
                    Flow {
                        id: sheetFlow
                        width: parent.width; spacing: 14
                        readonly property real cardW: width > 1000 ? (width - 14) / 2 : width
                        Repeater {
                            model: Cheats.sheets
                            Panel {
                                required property var modelData
                                width: sheetFlow.cardW; height: sc.height + 40
                                Column {
                                    id: sc
                                    x: 20; y: 20; width: parent.width - 40; spacing: 10
                                    Row { spacing: 10
                                        Text { text: modelData.tool; font.family: Theme.display; font.pixelSize: 19; font.weight: Font.Medium; color: Theme.primary }
                                        Text { text: modelData.pkg; font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted; anchors.baseline: parent.children[0].baseline } }
                                    Text { width: parent.width; wrapMode: Text.Wrap; text: modelData.what; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                                    Repeater {
                                        model: modelData.cmds
                                        Column {
                                            required property var modelData
                                            width: sc.width; spacing: 5
                                            CmdBlock { width: parent.width; cmd: modelData.c }
                                            Text { width: parent.width; wrapMode: Text.Wrap; text: modelData.d; leftPadding: 4
                                                   font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // ---- message toast ---------------------------------------------------------------------------
    Rectangle {
        id: toast
        anchors { bottom: parent.bottom; bottomMargin: 22; horizontalCenter: content.horizontalCenter }
        width: Math.min(content.width - 64, toastMetrics.advanceWidth + 74); height: toastTxt.implicitHeight + 24
        TextMetrics { id: toastMetrics; font: toastTxt.font; text: Lab.message }
        radius: Theme.r(8); color: Theme.raised2
        border.width: 1; border.color: Lab.messageIsError ? Theme.alpha(Theme.danger, 0.6) : Theme.alpha(Theme.accentText, 0.45)
        opacity: Lab.message.length > 0 ? 1 : 0
        visible: opacity > 0
        Behavior on opacity { NumberAnimation { duration: Theme.riven } }
        Text { id: toastTxt; x: 18; anchors.verticalCenter: parent.verticalCenter; width: toast.width - 74
               wrapMode: Text.Wrap; text: Lab.message; font.family: Theme.ui; font.pixelSize: 13; color: Lab.messageIsError ? Theme.danger : Theme.primary }
        LineIcon { anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                   name: "close"; size: 14; color: Theme.muted
                   MouseArea { anchors.fill: parent; anchors.margins: -8; cursorShape: Qt.PointingHandCursor; onClicked: Lab.clearMessage() } }
        Timer { running: Lab.message.length > 0 && !Lab.messageIsError && Lab.toolsBusy === "" && !Lab.busy; interval: 7000; onTriggered: Lab.clearMessage() }
    }

    // ---- flag captured -------------------------------------------------------------------------
    function celebrate() { party.opacity = 1; partyAnim.restart(); partyHide.restart() }
    Item {
        id: party
        anchors.fill: parent; opacity: 0; visible: opacity > 0; z: 50
        Behavior on opacity { NumberAnimation { duration: Theme.riven } }
        Rectangle { anchors.fill: parent; color: Theme.alpha(Theme.voidc, 0.72) }
        MouseArea { anchors.fill: parent; onClicked: party.opacity = 0 }
        Item {
            id: burst
            anchors.centerIn: parent; width: 1; height: 1
            property real t: 0
            Rectangle { anchors.centerIn: parent; width: 120 + burst.t * 260; height: width; radius: width / 2; color: "transparent"
                        border.width: 3; border.color: Theme.accentText; opacity: 1 - burst.t }
            Rectangle { anchors.centerIn: parent; width: 120 + burst.t * 140; height: width; radius: width / 2; color: "transparent"
                        border.width: 2; border.color: Theme.ok; opacity: (1 - burst.t) * 0.8 }
            Repeater {
                model: 18
                Rectangle {
                    required property int index
                    readonly property real a: index / 18 * Math.PI * 2
                    width: 8; height: 8; rotation: index * 20
                    color: index % 3 === 0 ? Theme.ok : (index % 3 === 1 ? Theme.accentText : Theme.primary)
                    x: Math.cos(a) * (40 + burst.t * 190) - 4; y: Math.sin(a) * (40 + burst.t * 190) - 4
                    opacity: 1 - burst.t
                }
            }
            Rectangle {
                anchors.centerIn: parent; width: 104; height: 104; color: Theme.accent
                scale: Math.min(1, burst.t * 4)
                LineIcon { anchors.centerIn: parent; name: "check"; size: 54; color: Theme.accentInk }
            }
            Column {
                anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 84 }
                spacing: 6
                opacity: Math.min(1, burst.t * 3)
                Text { anchors.horizontalCenter: parent.horizontalCenter; text: qsTr("Flag captured!")
                       font.family: Theme.display; font.pixelSize: 34; font.weight: Font.DemiBold; color: Theme.primary }
                Text { anchors.horizontalCenter: parent.horizontalCenter; text: win.mission ? win.mission.title : ""
                       font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver }
                Text { anchors.horizontalCenter: parent.horizontalCenter; text: qsTr("%1 of %2 missions done").arg(Lab.doneCount).arg(Lab.total)
                       font.family: Theme.mono; font.pixelSize: 12; color: Theme.accentText }
            }
        }
        NumberAnimation { id: partyAnim; target: burst; property: "t"; from: 0; to: 1; duration: Math.max(600, Theme.ms(1400)); easing.type: Easing.OutCubic }
        Timer { id: partyHide; interval: 2800; onTriggered: party.opacity = 0 }
    }

    // ---- legal notice (first launch) --------------------------------------------------------------
    Item {
        id: notice
        anchors.fill: parent; z: 60
        visible: Lab.loaded && !Lab.engineMissing && !Lab.accepted && !win.noticeDismissed
        Rectangle { anchors.fill: parent; color: Theme.alpha(Theme.voidc, 0.9) }
        MouseArea { anchors.fill: parent; hoverEnabled: true }      // block clicks behind
        Rectangle {
            anchors.centerIn: parent
            width: Math.min(parent.width - 80, 600); height: nCol.height + 64
            radius: Theme.r(12); color: Theme.surface; border.width: 1; border.color: Theme.lineStrong
            Rectangle { width: parent.width; height: 3; color: Theme.accent }
            Column {
                id: nCol
                x: 36; y: 36; width: parent.width - 72; spacing: 16
                Row { spacing: 14
                    RivenMark { width: 40; height: 40; anchors.verticalCenter: parent.verticalCenter }
                    Column { anchors.verticalCenter: parent.verticalCenter
                        SectionLabel { text: qsTr("BEFORE YOU START") }
                        Text { text: qsTr("Hack legally"); font.family: Theme.display; font.pixelSize: 28; font.weight: Font.DemiBold; color: Theme.primary } } }
                Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 15; lineHeight: 1.3; color: Theme.primary
                       text: qsTr("Only test computers and networks you own or have written permission to test. Breaking into anything else is a crime in most countries, even just to look.") }
                Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; lineHeight: 1.3; color: Theme.silver
                       text: qsTr("Cyber Lab's practice targets run on this computer only (127.0.0.1), can't be reached from your network and stop by themselves after 2 hours. Use what you learn to protect systems, not to harm them.") }
                Row {
                    spacing: 10; topPadding: 8
                    Btn { primary: true; icon: "check"; enabled: !Lab.busy; text: Lab.busy ? qsTr("Saving…") : qsTr("I understand"); onClicked: Lab.accept() }
                    Btn { text: qsTr("Not now"); onClicked: win.noticeDismissed = true }
                }
            }
        }
    }
}
