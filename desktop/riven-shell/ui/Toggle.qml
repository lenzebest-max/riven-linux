import QtQuick
import Riven.UI

// Quick-settings tile, the Prime design (.pr-q): line icon on top, name and state underneath.
// Off: a faint raised square with a hairline. On: filled violet, ink in the accent's ink colour.
// Optional "more" chevron (e.g. the Wi-Fi list). Press gives an instant scale tap.
// `icon` takes a RIVEN line icon name (wifi, bluetooth, moon, ...) or a theme icon name.
Item {
    id: root
    property string icon: ""
    property string label: ""
    property string sublabel: ""
    property bool checked: false
    property bool available: true
    property bool hasMore: false
    signal toggled()
    signal more()
    implicitWidth: 120
    implicitHeight: 74
    opacity: available ? 1 : 0.42
    activeFocusOnTab: true
    Keys.onSpacePressed: if (available) toggled()
    Keys.onReturnPressed: if (available) toggled()

    readonly property bool isLine: Theme.lineIcons.indexOf(icon) >= 0
    readonly property color ink: checked ? Theme.accentInk : Theme.silver

    Item {
        id: face
        anchors.fill: parent
        scale: Theme.fluid && ma.pressed ? 0.975 : 1
        Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }

        Rectangle {
            anchors.fill: parent
            radius: Theme.r(12)
            color: root.checked ? (ma.containsMouse ? Qt.lighter(Theme.accent, 1.09) : Theme.accent)
                                : ma.containsMouse ? Theme.hoverFill : Theme.ink(0.045)
            border.width: 1
            border.color: root.checked ? Theme.ink(0.2) : ma.containsMouse ? Theme.hoverEdge : Theme.line
            Behavior on border.color { ColorAnimation { duration: Theme.respond } }
            Behavior on color { ColorAnimation { duration: Theme.respond } }
        }
        Rectangle {   // keyboard focus ring, outside the tile so it never hides the state
            visible: root.activeFocus
            anchors { fill: parent; margins: -3 }
            radius: Theme.r(14)
            color: "transparent"
            border.width: 2; border.color: Theme.accentText
        }
        LineIcon { visible: root.isLine; x: 12; y: 12; name: root.isLine ? root.icon : "hex"; size: 18; color: root.ink }
        Glyph { visible: !root.isLine; x: 12; y: 12; name: root.isLine ? "" : root.icon; size: 18 }
        Column {
            x: 12; anchors { bottom: parent.bottom; bottomMargin: 11 }
            width: root.width - 24
            spacing: 1
            Text {
                text: root.label
                width: parent.width
                elide: Text.ElideRight
                maximumLineCount: 1
                font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold
                color: root.checked ? Theme.accentInk : Theme.primary
            }
            Text {
                visible: text.length > 0
                text: root.sublabel
                width: parent.width
                elide: Text.ElideRight
                maximumLineCount: 1
                font.family: Theme.ui; font.pixelSize: 11
                color: root.checked ? Theme.alpha(Theme.accentInk, 0.9) : Theme.secondaryText
            }
        }
        MouseArea {
            id: ma
            anchors.fill: parent
            anchors.rightMargin: root.hasMore ? 30 : 0
            hoverEnabled: true
            enabled: root.available
            cursorShape: Qt.PointingHandCursor
            onClicked: root.toggled()
        }
        Rectangle {
            visible: root.hasMore
            anchors { right: parent.right; top: parent.top; margins: 6 }
            width: 24; height: 24
            radius: Theme.r(6)
            color: moreMa.containsMouse ? (root.checked ? Qt.rgba(1, 1, 1, 0.16) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.10)) : "transparent"
            LineIcon { anchors.centerIn: parent; name: "right"; size: 13; color: root.ink }
            MouseArea { id: moreMa; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; anchors.margins: -4; hoverEnabled: true; enabled: root.available; onClicked: root.more() }
        }
    }
}
