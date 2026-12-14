import QtQuick
import QtQuick.Controls.Basic
import Riven.Core
import Riven.UI

// Task Manager: live per-process CPU and memory from /proc; End task = SIGTERM,
// Force quit = SIGKILL after confirmation.
Item {
    id: page
    // Sample processes only while this page is on screen (not while the window is hidden).
    Binding { target: Processes; property: "active"; value: page.visible }
    Component.onDestruction: Processes.active = false
    readonly property real gutter: width < 760 ? 24 : 40
    property int selectedPid: -1
    property string selectedName: ""
    property bool confirmKill: false
    property string errorText: ""
    function validateSelection() {
        if (selectedPid < 0 || Processes.containsProcess(selectedPid, selectedName)) return
        selectedPid = -1
        selectedName = ""
        confirmKill = false
    }
    Connections {
        target: Processes
        function onError(m) { page.errorText = m; page.confirmKill = false }
        function onRefreshed() { page.validateSelection() }
        function onFilterChanged() { page.validateSelection() }
    }

    Column {
        id: head
        x: page.gutter; y: 32
        width: parent.width - page.gutter * 2
        spacing: 16
        Text { text: qsTr("Task Manager"); font.family: Theme.display; font.pixelSize: 28; color: Theme.primary }
        Row {
            spacing: 12
            Repeater {
                model: [{ l: "CPU", v: Math.round(Stats.cpu) + "%", h: Stats.cpuHistory, m: 100 },
                        { l: "MEMORY", v: Stats.memUsedGiB.toFixed(1) + " GiB", h: Stats.memHistory, m: 100 },
                        { l: "GPU", v: Stats.gpu >= 0 ? Math.round(Stats.gpu) + "%" : "n/a", h: Stats.gpuHistory, m: 100 }]
                delegate: Rectangle {
                    required property var modelData
                    width: (head.width - 24) / 3; height: 84; radius: Theme.radiusCard
                    color: Theme.raised; border.width: 1; border.color: Theme.line
                    // the graph sits behind the numbers
                    Sparkline { x: 1; y: 40; width: parent.width - 2; height: 42; values: modelData.h; max: modelData.m }
                    Text { x: 14; y: 12; width: parent.width - 28; elide: Text.ElideRight; text: modelData.l; font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 2; color: Theme.muted }
                    Text { x: 14; y: 28; width: parent.width - 28; elide: Text.ElideRight; text: modelData.v; font.family: Theme.display; font.pixelSize: 22; font.features: { "tnum": 1 }; color: Theme.primary }
                }
            }
        }
        Flow {
            width: parent.width
            spacing: 10
            Rectangle {
                width: 260; height: 32; radius: Theme.radiusControl
                color: Theme.voidc; border.width: 1; border.color: filter.activeFocus ? Theme.accentText : Theme.lineStrong
                Glyph { name: "system-search"; size: 14; x: 10; anchors.verticalCenter: parent.verticalCenter }
                TextInput { id: filter; anchors { fill: parent; leftMargin: 32; rightMargin: 10 } verticalAlignment: TextInput.AlignVCenter
                    font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                    clip: true
                    text: Processes.filter
                    onTextEdited: Processes.filter = text
                    Text { visible: !filter.text; height: parent.height; verticalAlignment: Text.AlignVCenter; text: qsTr("Filter by name or PID"); font: filter.font; color: Theme.muted } }
            }
            Text { height: 32; verticalAlignment: Text.AlignVCenter; text: qsTr("%1 processes").arg(Processes.total); font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            Item { width: 20; height: 1 }
            PillButton { text: qsTr("End task"); enabled: page.selectedPid > 1; onClicked: { page.confirmKill = false; page.errorText = ""; Processes.endProcess(page.selectedPid, false) } }
            PillButton { text: qsTr("Force quit…"); danger: true; enabled: page.selectedPid > 1; onClicked: { page.errorText = ""; page.confirmKill = true } }
        }
        Flow {
            visible: page.confirmKill || page.errorText.length > 0
            width: parent.width
            spacing: 10
            Text { width: Math.min(implicitWidth, parent.width); height: Math.max(32, implicitHeight); wrapMode: Text.Wrap
                   verticalAlignment: Text.AlignVCenter; color: page.errorText ? Theme.warn : Theme.primary; font.family: Theme.ui; font.pixelSize: 13
                   text: page.errorText ? page.errorText : qsTr("Force quit %1 (PID %2)? Unsaved work is lost.").arg(page.selectedName).arg(page.selectedPid) }
            PillButton { visible: page.confirmKill && !page.errorText; text: qsTr("Force quit"); danger: true
                         onClicked: { Processes.endProcess(page.selectedPid, true); page.confirmKill = false } }
            PillButton { text: qsTr("Close"); onClicked: { page.confirmKill = false; page.errorText = "" } }
        }
    }

    // Table header
    Row {
        id: cols
        anchors { top: head.bottom; topMargin: 16; left: parent.left; leftMargin: page.gutter }
        readonly property var widths: [Math.max(200, page.width - page.gutter * 2 - 90 - 110 - 90 - 110 - 80), 90, 110, 90, 110, 80]
        readonly property var keys: ["name", "pid", "", "cpu", "mem", ""]
        Repeater {
            model: [qsTr("Name"), qsTr("PID"), qsTr("User"), qsTr("CPU"), qsTr("Memory"), qsTr("Threads")]
            delegate: Text {
                required property string modelData
                required property int index
                width: cols.widths[index]; height: 30
                text: modelData + (Processes.sortKey === cols.keys[index] && cols.keys[index] ? "  ↓" : "")
                verticalAlignment: Text.AlignVCenter
                horizontalAlignment: index >= 3 ? Text.AlignRight : Text.AlignLeft
                rightPadding: index >= 3 ? 14 : 0
                font.family: Theme.mono; font.pixelSize: 11; font.letterSpacing: 1.5; color: Processes.sortKey === cols.keys[index] ? Theme.accentText : Theme.muted
                MouseArea { anchors.fill: parent; enabled: cols.keys[parent.index].length > 0; onClicked: Processes.sortKey = cols.keys[parent.index] }
            }
        }
    }
    Rectangle { anchors { top: cols.bottom; left: parent.left; right: parent.right; leftMargin: page.gutter; rightMargin: page.gutter } height: 1; color: Theme.line }
    ListView {
        anchors { top: cols.bottom; topMargin: 4; left: parent.left; right: parent.right; bottom: parent.bottom; leftMargin: page.gutter - 8; rightMargin: page.gutter - 8; bottomMargin: 12 }
        clip: true
        model: Processes
        reuseItems: true
        delegate: Rectangle {
            required property int pid
            required property string name
            required property string user
            required property real cpu
            required property real mem
            required property int threads
            required property string cmdline
            width: ListView.view.width; height: 34; radius: Theme.r(8)
            color: page.selectedPid === pid ? Theme.accentSoft : (rma.containsMouse ? Theme.alpha(Theme.primary, 0.04) : "transparent")
            Row {
                x: 8
                anchors.verticalCenter: parent.verticalCenter
                Text { width: cols.widths[0]; elide: Text.ElideRight; text: name; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                Text { width: cols.widths[1]; text: pid; font.family: Theme.mono; font.pixelSize: 12; color: Theme.silver }
                Text { width: cols.widths[2]; elide: Text.ElideRight; text: user; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                Text { width: cols.widths[3]; horizontalAlignment: Text.AlignRight; rightPadding: 14; text: cpu.toFixed(1) + "%"; font.family: Theme.mono; font.pixelSize: 12
                       color: cpu > 50 ? Theme.warn : Theme.primary }
                Text { width: cols.widths[4]; horizontalAlignment: Text.AlignRight; rightPadding: 14; text: mem >= 1024 ? (mem / 1024).toFixed(2) + " GiB" : mem.toFixed(0) + " MiB"
                       font.family: Theme.mono; font.pixelSize: 12; color: Theme.primary }
                Text { width: cols.widths[5]; horizontalAlignment: Text.AlignRight; rightPadding: 14; text: threads; font.family: Theme.mono; font.pixelSize: 12; color: Theme.silver }
            }
            MouseArea { id: rma; anchors.fill: parent; hoverEnabled: true
                onClicked: { page.selectedPid = pid; page.selectedName = name; page.confirmKill = false; page.errorText = "" } }
            // the full command line, in the RIVEN look (the stock tooltip is a light box)
            ToolTip {
                id: tip
                visible: rma.containsMouse && cmdline.length > 0
                delay: 800
                text: cmdline
                padding: 8
                contentItem: Text { text: tip.text; width: Math.min(implicitWidth, 560); wrapMode: Text.WrapAnywhere; maximumLineCount: 4; elide: Text.ElideRight
                                    font.family: Theme.mono; font.pixelSize: 11; color: Theme.primary }
                background: Rectangle { color: Theme.raised; radius: Theme.radiusControl; border.width: 1; border.color: Theme.lineStrong }
            }
        }
        ScrollBar.vertical: RivenScrollBar { }
    }
}
