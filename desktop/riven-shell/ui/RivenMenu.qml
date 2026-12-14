import QtQuick
import QtQuick.Controls.Basic
import Riven.UI

// Context menu, the Prime look (.rv-menu): glass popover with a hairline, compact rows, the row
// under the pointer filled violet, thin separators. Keyboard: arrows, Enter, Escape.
// model: [{ text, icon, action: function, enabled?, danger?, sub?, checked? } | { separator: true }]
//   icon: a RIVEN line icon name or a theme icon name; sub: a muted second line; checked: tick at the right.
Popup {
    id: menu
    property var model: []
    padding: 6
    // menus with a second line under each item (the mode picker) get more room, so the lines aren't cut short
    width: (model || []).some(m => m && m.sub) ? 360 : 248
    modal: false
    focus: true
    closePolicy: Popup.CloseOnEscape | Popup.CloseOnPressOutside
    transformOrigin: Item.TopLeft

    function popupAt(px, py) {
        const p = parent
        x = Math.max(8, Math.min(px, p.width - width - 8))
        y = Math.max(8, Math.min(py, p.height - implicitHeight - 8))
        transformOrigin = Item.TopLeft
        open()
        list.currentIndex = -1
    }
    function popupAbove(px, py) {
        const p = parent
        x = Math.max(8, Math.min(px - width / 2, p.width - width - 8))
        y = Math.max(8, py - implicitHeight - 10)
        transformOrigin = Item.Bottom
        open()
        list.currentIndex = -1
    }
    // Common theme icon names drawn with the matching RIVEN line icon, so every menu looks the same.
    readonly property var lineFor: ({
        "preferences-desktop-wallpaper": "image", "video-display": "display", "media-playlist-shuffle": "refresh",
        "view-grid": "grid", "utilities-terminal": "terminal", "preferences-system": "settings", "configure": "settings",
        "go-top": "up", "view-list-details": "list", "list-remove": "trash", "list-add": "plus", "window-close": "close",
        "dialog-cancel": "close", "window-pin": "pin", "edit-copy": "copy", "edit-delete": "trash", "document-open": "folder",
        "system-lock-screen": "lock", "system-shutdown": "power", "system-reboot": "refresh"
    })
    function lineIcon(name) { return !name ? "" : Theme.lineIcons.indexOf(name) >= 0 ? name : (lineFor[name] || "") }
    function step(d) {   // arrow keys skip separators and disabled rows
        const n = model.length
        let i = list.currentIndex
        for (let k = 0; k < n; ++k) {
            i = (i + d + n) % n
            const m = model[i]
            if (m && !m.separator && m.enabled !== false) { list.currentIndex = i; return }
        }
    }

    enter: Transition {
        ParallelAnimation {
            NumberAnimation { property: "opacity"; from: 0; to: 1; duration: Theme.respond }
            NumberAnimation { property: "scale"; from: 0.982; to: 1; duration: Theme.settle; easing.type: Easing.OutCubic }
        }
    }
    exit: Transition { NumberAnimation { property: "opacity"; to: 0; duration: Theme.respond } }

    background: Glass {
        radius: Theme.r(13); elevation: 2; tint: Theme.surface
        border: Theme.panelEdge; highlight: true
        alpha: Theme.blur ? -1 : 1
    }

    contentItem: ListView {
        id: list
        implicitHeight: contentHeight
        interactive: false
        model: menu.model
        focus: true
        Keys.onDownPressed: menu.step(1)
        Keys.onUpPressed: menu.step(-1)
        Keys.onReturnPressed: { const m = menu.model[currentIndex]; if (m && !m.separator && m.enabled !== false) { menu.close(); m.action() } }
        Keys.onEnterPressed: { const m = menu.model[currentIndex]; if (m && !m.separator && m.enabled !== false) { menu.close(); m.action() } }
        delegate: Item {
            id: row
            required property var modelData
            required property int index
            readonly property bool off: modelData.enabled === false
            readonly property bool hot: !modelData.separator && !off && (ma.containsMouse || list.currentIndex === index)
            readonly property color ink: off ? Theme.muted : modelData.danger ? Theme.danger : Theme.primary
            readonly property string lineName: menu.lineIcon(modelData.icon)
            readonly property bool lineIcon: lineName.length > 0
            width: ListView.view.width
            height: modelData.separator ? 9 : modelData.sub ? 44 : 32
            Rectangle {
                visible: !!modelData.separator
                anchors.centerIn: parent
                width: parent.width - 12; height: 1
                color: Theme.lineStrong
            }
            Rectangle {
                visible: !modelData.separator
                anchors.fill: parent
                radius: Theme.r(7)
                color: row.hot ? (modelData.danger ? Theme.alpha(Theme.danger, 0.15) : Theme.accentSoft) : "transparent"
                border.width: 1
                border.color: !row.hot ? "transparent" : modelData.danger ? Theme.alpha(Theme.danger, 0.35) : Theme.selectedEdge
                Behavior on color { ColorAnimation { duration: Theme.respond } }
                Behavior on border.color { ColorAnimation { duration: Theme.respond } }
            }
            Item {
                id: rowIcon
                visible: !modelData.separator && !!modelData.icon
                x: 10; width: 16; height: 16
                anchors.verticalCenter: parent.verticalCenter
                LineIcon { visible: row.lineIcon; name: row.lineIcon ? row.lineName : "hex"; size: 16
                           color: row.hot && !modelData.danger ? Theme.accentText : row.off ? Theme.muted : modelData.danger ? Theme.danger : Theme.silver }
                Glyph { visible: !row.lineIcon; name: row.lineIcon ? "" : (modelData.icon || ""); size: 16; opacity: row.off ? 0.5 : 1 }
            }
            Column {
                visible: !modelData.separator
                anchors { left: rowIcon.visible ? rowIcon.right : parent.left; leftMargin: rowIcon.visible ? 10 : 10
                          right: tick.visible ? tick.left : parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                spacing: 2
                Text {
                    width: parent.width; elide: Text.ElideRight; maximumLineCount: 1
                    text: modelData.text || ""
                    font.family: Theme.ui; font.pixelSize: 13
                    color: row.ink
                }
                Text {
                    visible: !!modelData.sub
                    width: parent.width; elide: Text.ElideRight; maximumLineCount: 1
                    text: modelData.sub || ""
                    font.family: Theme.ui; font.pixelSize: 11
                    color: row.hot ? Theme.alpha(row.ink, 0.78) : Theme.secondaryText
                }
            }
            LineIcon { id: tick; visible: !modelData.separator && !!modelData.checked; name: "check"; size: 14
                       color: row.hot ? row.ink : Theme.accentText
                       anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter } }
            MouseArea {
                id: ma
                visible: !modelData.separator
                anchors.fill: parent
                hoverEnabled: true
                enabled: !row.off
                onEntered: list.currentIndex = -1
                onClicked: { menu.close(); modelData.action() }
            }
        }
    }
}
