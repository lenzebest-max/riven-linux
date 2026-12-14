/* RIVEN installer sidebar (Prime look): the steps as a trace. Done steps are
 * ticked, the current step carries the violet, the rest wait in graphite.
 * Square markers (RIVEN is square by default).
 *
 * Plain installer (D-036): the person sees four steps before installing:
 * Start, Disk, You, Check (then Install, Done). Calamares' "Time zone" and
 * "Keyboard" pages come right before "You" (settings.conf) and are drawn as
 * part of it: their rows are folded into the next shown row, which then says
 * which part of it is open ("1/3  Time zone"). Folding goes by the step
 * names of RIVEN's English wording (installer/plain-english/calamares_en.ts);
 * in another language nothing is folded and every page gets its own row.
 */
import io.calamares.ui 1.0
import io.calamares.core 1.0
import QtQuick

Rectangle {
    id: sideBar
    color: "#09090F"
    implicitWidth: 230

    readonly property color accent: "#713BDE"     // fills
    readonly property color lavender: "#A879FF"   // violet text and lines
    readonly property color primary: "#E8E5F0"
    readonly property color silver: "#B4B1C4"
    readonly property color muted: "#8C89A0"
    readonly property color graphite: "#2E2D40"

    // Steps shown inside the next step's row (English step names, see above).
    readonly property var foldNames: [ "Time zone", "Keyboard" ]
    property var folded: []          // folded[i]: step i is part of the next shown row
    property var names: []           // names[i]: step i's name
    function note(i, f, n) {
        var a = folded.slice(); a[i] = f; folded = a
        var b = names.slice(); b[i] = n; names = b
    }
    // First step of the group that row i shows (i itself, or the folded steps before it).
    function groupStart(i) {
        var s = i
        while (s > 0 && folded[s - 1] === true) s--
        return s
    }

    Rectangle { anchors { right: parent.right; top: parent.top; bottom: parent.bottom } width: 1; color: sideBar.graphite }

    Column {
        id: head
        x: 28; y: 34
        spacing: 10
        Image {
            source: "file:/" + Branding.imagePath(Branding.ProductLogo)
            width: 44; height: 44
            sourceSize: Qt.size(88, 88)
            fillMode: Image.PreserveAspectFit
            smooth: true
        }
        Text { text: "R I V E N"; color: sideBar.primary; font.family: "Space Grotesk"; font.pixelSize: 20; font.weight: Font.Light; font.letterSpacing: 4 }
        Text { text: "INSTALL"; color: sideBar.lavender; font.family: "JetBrains Mono"; font.pixelSize: 10; font.letterSpacing: 3 }
    }

    ListView {
        id: steps
        anchors { left: parent.left; right: parent.right; top: head.bottom; topMargin: 40 }
        height: contentHeight
        interactive: false
        model: ViewManager
        delegate: Item {
            id: row
            required property int index
            required property string display
            readonly property bool fold: sideBar.foldNames.indexOf(display) >= 0
            readonly property int first: sideBar.groupStart(index)
            readonly property int size: index - first + 1
            readonly property int at: ViewManager.currentStepIndex
            readonly property bool current: !fold && at >= first && at <= index
            readonly property bool done: at > index
            readonly property bool last: index === steps.count - 1
            onFoldChanged: sideBar.note(index, fold, display)
            onDisplayChanged: sideBar.note(index, fold, display)
            Component.onCompleted: sideBar.note(index, fold, display)

            width: ListView.view.width
            height: fold ? 0 : (current && size > 1 ? 66 : 46)
            visible: !fold
            clip: true
            Behavior on height { NumberAnimation { duration: 180; easing.type: Easing.OutCubic } }

            // Rail: the line into this step's marker and the line out of it
            Rectangle {
                x: 37; width: 2; y: 0; height: 23 - 8
                visible: row.index > 0
                color: row.current || row.done ? sideBar.accent : sideBar.graphite
            }
            Rectangle {
                x: 37; width: 2; y: 23 + 8; height: row.height - y
                visible: !row.last
                color: row.done ? sideBar.accent : sideBar.graphite
            }

            Rectangle {
                id: mark
                x: 30; y: 23 - 8
                width: 16; height: 16
                color: row.done ? sideBar.accent : "#09090F"
                border.width: 2
                border.color: row.current ? sideBar.lavender : row.done ? sideBar.accent : sideBar.graphite
                Behavior on color { ColorAnimation { duration: 200 } }
                Text {
                    anchors.centerIn: parent
                    visible: row.done
                    text: "✓"; color: "#FFFFFF"; font.pixelSize: 10; font.bold: true
                }
                Rectangle {
                    anchors.centerIn: parent
                    visible: row.current
                    width: 6; height: 6; color: sideBar.lavender
                }
            }
            Text {
                x: 60; y: 23 - height / 2
                width: parent.width - 76
                elide: Text.ElideRight
                text: row.display
                color: row.current ? sideBar.primary : row.done ? sideBar.silver : sideBar.muted
                font.family: "Inter"; font.pixelSize: 15
                font.weight: row.current ? Font.DemiBold : Font.Normal
            }
            // Which part of a folded group is open: "1/3  Time zone"
            Text {
                x: 60; y: 36
                width: parent.width - 76
                elide: Text.ElideRight
                visible: row.current && row.size > 1
                text: (row.at - row.first + 1) + "/" + row.size + "  "
                      + (row.at === row.index ? "Name, password" : (sideBar.names[row.at] || ""))
                color: sideBar.lavender
                font.family: "Inter"; font.pixelSize: 12
            }
        }
    }

    Text {
        anchors { left: parent.left; leftMargin: 28; bottom: parent.bottom; bottomMargin: 24 }
        text: Branding.string(Branding.VersionedName)
        color: sideBar.muted; font.family: "JetBrains Mono"; font.pixelSize: 10
    }
}
