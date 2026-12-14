import QtQuick
import Riven.UI

// On/off switch. `checked` mirrors the real state; toggled() asks for a change.
// Off: dark track with a hairline, dim knob on the left. On: violet track, white knob on the right
// with a small tick, so "on" never depends on colour alone. Square like everything else unless
// "Rounded corners" is on (then a pill). Keyboard focus draws a Lavender ring outside the track.
Item {
    id: sw
    property bool checked: false
    signal toggled()
    width: 44
    height: 24
    activeFocusOnTab: true
    opacity: enabled ? 1 : 0.4
    Keys.onSpacePressed: toggled()
    Keys.onReturnPressed: toggled()
    readonly property bool hot: sm.containsMouse && enabled

    Rectangle {
        visible: sw.activeFocus
        anchors { fill: parent; margins: -3 }
        radius: Theme.rounded ? height / 2 : 0
        color: "transparent"
        border.width: 2; border.color: Theme.accentText
    }
    Rectangle {
        id: track
        anchors.fill: parent
        radius: Theme.rounded ? height / 2 : 0
        color: sw.checked ? (sw.hot ? Qt.lighter(Theme.accent, 1.12) : Theme.accent)
                          : (sw.hot ? Theme.alpha(Theme.primary, 0.07) : Theme.alpha(Theme.voidc, 0.55))
        border.width: 1
        border.color: sw.checked ? Qt.rgba(1, 1, 1, 0.14) : sw.hot ? Theme.alpha(Theme.primary, 0.42) : Theme.alpha(Theme.primary, 0.26)
        Behavior on border.color { ColorAnimation { duration: Theme.respond } }
        Behavior on color { ColorAnimation { duration: Theme.settle } }
        Rectangle {
            id: knob
            width: 16; height: 16; y: 4
            radius: Theme.rounded ? height / 2 : 0
            x: sw.checked ? track.width - width - 4 : 4
            scale: Theme.fluid && sm.pressed ? 0.88 : 1
            Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
            color: sw.checked ? Theme.accentInk : sw.hot ? Theme.silver : Theme.muted
            Behavior on x { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
            Behavior on color { ColorAnimation { duration: Theme.settle } }
            LineIcon {
                anchors.centerIn: parent
                name: "check"; size: 12
                color: Theme.accent
                opacity: sw.checked ? 1 : 0
                Behavior on opacity { NumberAnimation { duration: Theme.respond } }
            }
        }
    }
    MouseArea { id: sm; anchors.fill: parent; anchors.margins: -4; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: sw.toggled() }
}
