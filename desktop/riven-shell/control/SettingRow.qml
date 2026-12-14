import QtQuick
import Riven.UI

// Label + description on the left, a control on the right; every row in a card uses the same grid
// (icon tile 32 px + 16 px gap, text, control flush right, centred vertically). When the row is too
// narrow for both, the control moves under the text instead of overlapping it. Long text is cut off
// after a few lines, so a row never grows huge. The last row of a card draws no divider.
Item {
    id: row
    property string label: ""
    property string description: ""
    property string icon: ""
    property int labelLines: 2
    property int descriptionLines: 3
    property bool divider: true
    default property alias control: slot.data
    width: parent ? parent.width : 600

    readonly property real textX: ic.visible ? 48 : 0
    readonly property real ctrlW: slot.childrenRect.width
    readonly property real ctrlH: slot.childrenRect.height
    // Under the text when the text would get less than ~40 % of the row (or 220 px).
    readonly property bool stacked: ctrlW > 0 && (width - textX - ctrlW - 24) < Math.max(220, width * 0.4)
    height: stacked ? textCol.height + ctrlH + 36 : Math.max(60, textCol.height + 28, ctrlH + 24)
    // last visible row of its column: no divider under it (the card edge is enough)
    readonly property bool last: {
        const c = parent ? parent.children : []
        for (let i = c.length - 1; i >= 0; --i) if (c[i].visible && c[i].height > 0) return c[i] === row
        return true
    }

    Rectangle {
        id: ic
        visible: row.icon.length > 0
        width: 32; height: 32; radius: Theme.radiusControl
        color: row.activeFocus ? Theme.accentSoft : Theme.ink(0.055)
        border.width: 1; border.color: row.activeFocus ? Theme.selectedEdge : Theme.line
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        y: row.stacked ? 14 : (row.height - height) / 2
        Glyph { anchors.centerIn: parent; name: row.icon; size: 16 }
    }
    Column {
        id: textCol
        x: row.textX
        y: row.stacked ? 14 : (row.height - height) / 2
        width: row.stacked ? row.width - row.textX : row.width - row.textX - row.ctrlW - (row.ctrlW > 0 ? 24 : 0)
        spacing: 4
        Text { width: parent.width; text: row.label; wrapMode: Text.Wrap; maximumLineCount: row.labelLines; elide: Text.ElideRight
               font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.Medium; color: Theme.primary }
        Text { width: parent.width; visible: row.description.length > 0; text: row.description
               wrapMode: Text.Wrap; maximumLineCount: row.descriptionLines; elide: Text.ElideRight
               font.family: Theme.ui; font.pixelSize: 12; lineHeight: 1.15; color: Theme.secondaryText }
    }
    Item {
        id: slot
        x: row.stacked ? row.textX : row.width - width
        y: row.stacked ? textCol.y + textCol.height + 10 : (row.height - height) / 2
        width: childrenRect.width
        height: childrenRect.height
    }
    Rectangle { visible: row.divider && !row.last; anchors { left: parent.left; leftMargin: row.textX; right: parent.right; bottom: parent.bottom } height: 1; color: Theme.ink(0.065) }
}
