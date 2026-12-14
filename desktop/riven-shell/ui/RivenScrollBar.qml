import QtQuick
import QtQuick.Controls.Basic
import Riven.UI

// Thin scroll bar in the RIVEN look: a faint thumb that shows while scrolling or pointed at,
// and gets brighter under the pointer. Use as ScrollBar.vertical: RivenScrollBar { }.
ScrollBar {
    id: bar
    policy: ScrollBar.AsNeeded
    padding: 2
    hoverEnabled: true
    contentItem: Rectangle {
        implicitWidth: 6
        implicitHeight: 6
        radius: Theme.r(3)
        color: bar.pressed ? Theme.alpha(Theme.accentText, 0.82) : Theme.ink(bar.hovered ? 0.42 : 0.24)
        opacity: bar.size < 1 && (bar.active || bar.hovered || bar.pressed) ? 1 : 0
        transform: Scale {
            origin.x: bar.contentItem.width / 2; origin.y: bar.contentItem.height / 2
            property real thickness: bar.hovered || bar.pressed ? 1 : 0.62
            xScale: bar.vertical ? thickness : 1
            yScale: bar.horizontal ? thickness : 1
            Behavior on thickness { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
        }
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        Behavior on opacity { NumberAnimation { duration: bar.active || bar.hovered ? Theme.respond : Theme.enterPanel } }
    }
    background: Item { }
}
