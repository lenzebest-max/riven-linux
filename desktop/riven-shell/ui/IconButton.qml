import QtQuick
import Riven.UI

// Round glyph button with hover/press states and keyboard focus ring.
Item {
    id: root
    property string icon: ""
    property int size: 34
    property int iconSize: 16
    property bool active: false
    property string tooltip: ""
    property color hoverColor: Theme.alpha(Theme.primary, 0.08)
    signal clicked()
    width: size
    height: size
    activeFocusOnTab: true
    // press: shrinks a touch (a transform, no relayout)
    scale: Theme.fluid && ma.pressed ? 0.95 : 1
    Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
    Keys.onReturnPressed: clicked()
    Keys.onSpacePressed: clicked()

    Rectangle {
        anchors.fill: parent
        radius: Theme.r(height / 2)
        color: root.active ? Theme.accent : (ma.pressed ? Theme.alpha(Theme.primary, 0.14) : ma.containsMouse ? root.hoverColor : "transparent")
        border.width: root.activeFocus ? 2 : 0
        border.color: Theme.accentText
        Behavior on color { ColorAnimation { duration: Theme.respond } }
    }
    Glyph {
        anchors.centerIn: parent
        name: root.icon
        size: root.iconSize
        opacity: root.enabled ? 1 : 0.4
    }
    MouseArea {
        id: ma
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        onClicked: root.clicked()
    }
}
