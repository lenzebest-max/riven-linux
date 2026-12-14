import QtQuick
import Riven.UI

Rectangle {
    id: b
    property string text: ""
    property string icon: ""
    property bool primary: false
    property bool danger: false
    property bool selected: false
    property real maxWidth: 300
    signal clicked()
    width: row.width + 28
    height: 32
    radius: Theme.radiusControl
    opacity: enabled ? 1 : 0.4
    readonly property bool hot: ma.containsMouse && enabled
    color: primary ? (hot ? Qt.lighter(Theme.accent, 1.12) : Theme.accent)
         : selected ? (hot ? Theme.alpha(Theme.accent, 0.28) : Theme.accentSoft)
         : danger ? (hot ? Theme.alpha(Theme.danger, 0.24) : Theme.alpha(Theme.danger, 0.12))
         : (hot ? Theme.graphite : Theme.raised2)
    border.width: activeFocus ? 2 : 1
    border.color: activeFocus ? Theme.accentText
                : primary ? Theme.ink(hot ? 0.27 : 0.15)
                : selected ? Theme.accentText
                : danger ? Theme.alpha(Theme.danger, 0.4)
                : (hot ? Theme.alpha(Theme.primary, 0.22) : Theme.lineStrong)
    Behavior on color { ColorAnimation { duration: Theme.respond } }
    Behavior on border.color { ColorAnimation { duration: Theme.respond } }
    activeFocusOnTab: true
    Keys.onReturnPressed: clicked()
    Keys.onSpacePressed: clicked()
    // pressed: sink 1 px (a transform, no relayout)
    transform: Translate {
        y: Theme.fluid && ma.pressed ? 1 : 0
        Behavior on y { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
    }
    Row {
        id: row
        anchors.centerIn: parent
        spacing: 8
        Glyph { id: gl; visible: b.icon.length > 0; name: b.icon; size: 14; anchors.verticalCenter: parent.verticalCenter }
        Text {
            anchors.verticalCenter: parent.verticalCenter
            width: Math.min(implicitWidth, b.maxWidth - 28 - (gl.visible ? 22 : 0))
            elide: Text.ElideRight
            text: b.text
            font.family: Theme.ui; font.pixelSize: 13
            font.weight: b.primary || b.selected ? Font.DemiBold : Font.Medium
            color: b.primary ? Theme.accentInk : b.danger ? Theme.danger : Theme.primary
        }
    }
    MouseArea { id: ma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: b.clicked() }
}
