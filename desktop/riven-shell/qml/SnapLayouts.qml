import QtQuick
import QtQuick.Window
import Riven.Core
import Riven.UI

// Snap layouts (B17, Super+Z): six layouts; click a zone and the window you were using moves there.
// Zones are KWin shortcuts from the riven-snap script ("RIVEN Snap <zone>"), invoked via kglobalaccel.
// The zone under the pointer fills violet and its name shows under the grid.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    color: "transparent"
    title: "RIVEN Snap layouts"
    readonly property bool open: Shell.openPanel === "snap"
    visible: open || fade.running
    property string hoverZone: ""
    onOpenChanged: if (open) { hoverZone = ""; keys.forceActiveFocus()
                               Qt.callLater(() => Blur.setRegions(win, [{ x: panel.x, y: panel.y, width: panel.width, height: panel.height, radius: panel.radius }], Theme.blur)) }
    readonly property var layouts: [
        [["Left Half", 0, 0, .5, 1], ["Right Half", .5, 0, .5, 1]],
        [["Left Two Thirds", 0, 0, .667, 1], ["Right Third", .667, 0, .333, 1]],
        [["Left Third", 0, 0, .333, 1], ["Center Third", .333, 0, .334, 1], ["Right Third", .667, 0, .333, 1]],
        [["Top Left", 0, 0, .5, .5], ["Top Right", .5, 0, .5, .5], ["Bottom Left", 0, .5, .5, .5], ["Bottom Right", .5, .5, .5, .5]],
        [["Left Half", 0, 0, .5, 1], ["Top Right", .5, 0, .5, .5], ["Bottom Right", .5, .5, .5, .5]],
        [["Left Quarter", 0, 0, .25, 1], ["Right Three Quarters", .25, 0, .75, 1]]
    ]
    // plain-words names for the hint line (the KWin action names above stay as they are)
    function zoneName(z) {
        return ({ "Left Half": qsTr("Left half"), "Right Half": qsTr("Right half"), "Left Two Thirds": qsTr("Left two thirds"),
                  "Right Third": qsTr("Right third"), "Left Third": qsTr("Left third"), "Center Third": qsTr("Middle third"),
                  "Top Left": qsTr("Top left"), "Top Right": qsTr("Top right"), "Bottom Left": qsTr("Bottom left"),
                  "Bottom Right": qsTr("Bottom right"), "Left Quarter": qsTr("Left quarter"), "Right Three Quarters": qsTr("Right three quarters") })[z] || z
    }
    function snap(zone) { Shell.closePanels(); Shell.invokeKWinShortcut("RIVEN Snap " + zone) }

    Item { id: keys; focus: true; Keys.onEscapePressed: Shell.closePanels() }
    MouseArea { anchors.fill: parent; onClicked: Shell.closePanels() }

    Glass {
        id: panel
        anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 60 }
        width: grid.width + 36; height: grid.y + grid.height + 44
        radius: Theme.r(18); elevation: 3
        highlight: false
        tint: "#0E0E16"
        alpha: Theme.blur ? -1 : 1
        border: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1)
        opacity: win.open ? 1 : 0
        transform: Translate { y: win.open ? 0 : -10; Behavior on y { NumberAnimation { duration: Theme.ms(140); easing.type: Easing.OutCubic } } }
        Behavior on opacity { NumberAnimation { id: fade; duration: Theme.base; easing.type: Easing.OutCubic } }
        MouseArea { anchors.fill: parent }
        Text { id: snapTitle; x: 18; y: 16; text: qsTr("Snap layouts"); font.family: Theme.display; font.pixelSize: 17; font.weight: Font.Medium; color: Theme.primary }
        Text { anchors { right: parent.right; rightMargin: 18; baseline: snapTitle.baseline }
               width: Math.min(implicitWidth, parent.width - snapTitle.width - 56); elide: Text.ElideRight
               text: qsTr("Super+Z"); font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
        Grid {
            id: grid
            x: 18; y: 52; columns: 3; spacing: 10
            Repeater {
                model: win.layouts
                Rectangle {
                    id: lay
                    required property var modelData
                    property bool hot: false
                    width: 168; height: 104; radius: Theme.r(10)
                    color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.035)
                    border.width: 1; border.color: hot ? Theme.lineStrong : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
                    Repeater {
                        model: lay.modelData
                        Rectangle {
                            required property var modelData
                            x: 7 + modelData[1] * 154; y: 7 + modelData[2] * 90
                            width: modelData[3] * 154 - 4; height: modelData[4] * 90 - 4; radius: Theme.r(6)
                            color: zm.containsMouse ? Theme.accent : (lay.hot ? Theme.alpha(Theme.primary, 0.12) : Theme.alpha(Theme.primary, 0.08))
                            border.width: 1; border.color: zm.containsMouse ? Theme.alpha(Theme.accentText, 0.8) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
                            MouseArea { id: zm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                        onContainsMouseChanged: { lay.hot = containsMouse; if (containsMouse) win.hoverZone = modelData[0]; else if (win.hoverZone === modelData[0]) win.hoverZone = "" }
                                        onClicked: win.snap(modelData[0]) }
                        }
                    }
                }
            }
        }
        Text {
            x: 18; y: grid.y + grid.height + 13; width: parent.width - 36; elide: Text.ElideRight
            text: win.hoverZone ? win.zoneName(win.hoverZone) : qsTr("Click where the window you were using should go")
            font.family: Theme.ui; font.pixelSize: 12; color: win.hoverZone ? Theme.primary : Theme.muted
        }
    }
}
