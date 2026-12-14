import QtQuick
import Riven.UI

// Launcher grid tile: app icon + name, hover lift, keyboard focus ring.
Item {
    id: root
    property string iconName: ""
    property string label: ""
    property bool highlighted: false
    signal activated()
    signal contextRequested(real x, real y)
    width: 104
    height: 96

    Rectangle {
        anchors.fill: parent
        anchors.margins: 2
        radius: Theme.r(12)
        color: root.highlighted ? Theme.accentSoft : (ma.containsMouse ? Theme.alpha(Theme.primary, 0.06) : "transparent")
        border.width: root.highlighted ? 1 : 0
        border.color: Theme.alpha(Theme.accentText, 0.6)
        Behavior on color { ColorAnimation { duration: Theme.fast } }
    }
    AppIcon {
        id: ic
        name: root.iconName
        size: 44
        anchors.horizontalCenter: parent.horizontalCenter
        y: 12
        // hover lift as a transform: moves only the icon, the label below does not re-layout
        transform: Translate { y: ma.containsMouse ? -2 : 0; Behavior on y { NumberAnimation { duration: Theme.fast; easing.type: Easing.OutCubic } } }
    }
    Text {
        anchors { top: ic.bottom; topMargin: 8; left: parent.left; right: parent.right; leftMargin: 6; rightMargin: 6 }
        text: root.label
        horizontalAlignment: Text.AlignHCenter
        elide: Text.ElideRight
        maximumLineCount: 1
        font.family: Theme.ui; font.pixelSize: 12
        color: Theme.primary
    }
    MouseArea {
        id: ma
        anchors.fill: parent
        hoverEnabled: true
        acceptedButtons: Qt.LeftButton | Qt.RightButton
        onClicked: (m) => m.button === Qt.RightButton ? root.contextRequested(m.x, m.y) : root.activated()
    }
}
