import QtQuick
import Riven.UI

// Horizontal slider, the Prime look (.rv-range): thin graphite track, violet fill, a small
// light thumb ringed in violet. Optional icon at the left (a RIVEN line icon name or a theme
// icon; clicking it emits iconClicked) and optional value at the right (showValue).
// Emits moved(value) while dragging; scroll and arrow keys adjust in steps.
Item {
    id: root
    property real from: 0
    property real to: 100
    property real value: 0
    property real step: 5
    property string icon: ""
    property bool muted: false
    property bool showValue: false
    signal moved(real value)
    signal iconClicked()
    implicitWidth: 220
    implicitHeight: 36
    activeFocusOnTab: true

    readonly property real frac: Math.max(0, Math.min(1, (value - from) / (to - from)))
    readonly property bool isLine: Theme.lineIcons.indexOf(icon) >= 0
    readonly property bool hot: drag.pressed || drag.containsMouse || root.activeFocus
    function setFrom(x) {
        const f = Math.max(0, Math.min(1, (x - track.x - knob.width / 2) / Math.max(1, track.width - knob.width)))
        root.moved(Math.round((from + f * (to - from)) / step) * step)
    }
    Keys.onLeftPressed: moved(Math.max(from, value - step))
    Keys.onRightPressed: moved(Math.min(to, value + step))

    Item {
        id: iconBox
        width: 28; height: 28
        anchors.verticalCenter: parent.verticalCenter
        visible: root.icon.length > 0
        Rectangle {
            anchors.fill: parent
            radius: Theme.r(6)
            color: iconMa.containsMouse ? Theme.alpha(Theme.primary, 0.08) : "transparent"
        }
        LineIcon { visible: root.isLine; anchors.centerIn: parent; name: root.isLine ? root.icon : "hex"; size: 16
                   color: root.muted ? Theme.muted : Theme.silver }
        Glyph { visible: !root.isLine; anchors.centerIn: parent; name: root.isLine ? "" : root.icon; size: 16; opacity: root.muted ? 0.5 : 1 }
        MouseArea { id: iconMa; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: root.iconClicked() }
    }
    Text {
        id: valueText
        visible: root.showValue
        anchors { right: parent.right; verticalCenter: parent.verticalCenter }
        width: 30
        horizontalAlignment: Text.AlignRight
        text: Math.round(root.value)
        font.family: Theme.mono; font.pixelSize: 11
        color: root.muted ? Theme.muted : Theme.silver
    }
    Item {
        id: track
        anchors { left: iconBox.visible ? iconBox.right : parent.left; leftMargin: iconBox.visible ? 10 : 0
                  right: valueText.visible ? valueText.left : parent.right; rightMargin: valueText.visible ? 8 : 0
                  verticalCenter: parent.verticalCenter }
        height: 16
        // thumb travels inside the track, so it never pokes past either end
        readonly property real knobX: (width - knob.width) * root.frac
        Rectangle {
            id: rail
            anchors { left: parent.left; right: parent.right; verticalCenter: parent.verticalCenter }
            height: 4
            radius: Theme.r(2)
            color: root.hot ? Theme.ink(0.2) : Theme.ink(0.12)
            Behavior on color { ColorAnimation { duration: Theme.respond } }
        }
        Rectangle {
            anchors { left: parent.left; verticalCenter: parent.verticalCenter }
            width: track.knobX + knob.width / 2
            height: 4
            radius: Theme.r(2)
            color: root.muted ? Theme.muted : root.hot ? Qt.lighter(Theme.accent, 1.15) : Theme.accent
            Behavior on color { ColorAnimation { duration: Theme.respond } }
        }
        // Thumb: a light upright handle (a round knob when "Rounded corners" is on). A small square
        // with a thick violet frame read as a check box, so the square look uses a slim bar instead.
        Rectangle {
            id: knob
            x: track.knobX
            anchors.verticalCenter: parent.verticalCenter
            width: Theme.rounded ? 14 : 8; height: Theme.rounded ? 14 : 18
            radius: Theme.rounded ? 7 : 1
            color: root.muted ? Theme.silver : Theme.primary
            border.width: Theme.rounded ? 3 : 1
            border.color: root.muted ? Theme.muted : Theme.rounded ? Theme.accent : Qt.rgba(0, 0, 0, 0.35)
            scale: !Theme.fluid ? 1 : drag.pressed ? 1.14 : root.hot ? 1.07 : 1
            Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
        }
        Rectangle {   // keyboard focus ring
            visible: root.activeFocus
            anchors { centerIn: knob }
            width: knob.width + 8; height: knob.height + 8
            radius: Theme.rounded ? width / 2 : 2
            color: "transparent"
            border.width: 1; border.color: Theme.accentText
        }
    }
    MouseArea {
        id: drag
        anchors { fill: track; topMargin: -10; bottomMargin: -10 }
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        preventStealing: true
        onPressed: (m) => root.setFrom(m.x + track.x)
        onPositionChanged: (m) => { if (pressed) root.setFrom(m.x + track.x) }
        onWheel: (w) => root.moved(Math.max(root.from, Math.min(root.to, root.value + (w.angleDelta.y > 0 ? root.step : -root.step))))
    }
}
