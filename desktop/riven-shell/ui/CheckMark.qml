import QtQuick
import Riven.UI

// Check box / radio mark, one look everywhere (widget settings, the to-do list, pick lists).
// Off: an empty box with a light hairline (Lavender while pointed at). On: filled violet with a
// white tick, or a white dot for "pick one" (radio).
// By itself it only draws (the row around it takes the click). With `interactive: true` it is a
// check box of its own: click, Space or Enter emit toggled(), and keyboard focus draws a ring.
Item {
    id: root
    property bool checked: false
    property bool radio: false
    property bool hovered: false
    property bool interactive: false
    property int size: 18
    signal toggled()
    width: size
    height: size
    opacity: enabled ? 1 : 0.4
    activeFocusOnTab: interactive
    Keys.onSpacePressed: if (interactive) toggled()
    Keys.onReturnPressed: if (interactive) toggled()
    readonly property bool hot: hovered || (interactive && cma.containsMouse && enabled)

    Rectangle {
        visible: root.interactive && root.activeFocus
        anchors { fill: parent; margins: -3 }
        radius: root.radio && Theme.rounded ? width / 2 : Theme.r(6)
        color: "transparent"
        border.width: 2; border.color: Theme.accentText
    }
    Rectangle {
        anchors.fill: parent
        radius: root.radio && Theme.rounded ? width / 2 : Theme.r(Math.round(root.size / 4.5))
        color: root.checked ? (root.hot ? Qt.lighter(Theme.accent, 1.12) : Theme.accent)
                            : (root.hot ? Theme.alpha(Theme.accentText, 0.10) : Theme.alpha(Theme.voidc, 0.35))
        border.width: root.checked ? 0 : 1
        border.color: root.hot ? Theme.accentText : Theme.alpha(Theme.primary, 0.34)
        Behavior on color { ColorAnimation { duration: Theme.fast } }
    }
    LineIcon {
        visible: !root.radio
        anchors.centerIn: parent
        name: "check"
        size: Math.round(root.size * 0.72)
        color: Theme.accentInk
        opacity: root.checked ? 1 : 0
        scale: root.checked ? 1 : 0.5
        Behavior on opacity { NumberAnimation { duration: Theme.fast } }
        Behavior on scale { NumberAnimation { duration: Theme.base; easing.type: Easing.OutBack } }
    }
    Rectangle {
        visible: root.radio
        anchors.centerIn: parent
        width: Math.round(root.size * 0.38); height: width
        radius: Theme.rounded ? width / 2 : 0
        color: Theme.accentInk
        scale: root.checked ? 1 : 0
        Behavior on scale { NumberAnimation { duration: Theme.base; easing.type: Easing.OutBack } }
    }
    MouseArea {
        id: cma
        visible: root.interactive
        anchors { fill: parent; margins: -6 }
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        onClicked: root.toggled()
    }
}
