import QtQuick
import QtQuick.Window
import Riven.Core
import Riven.UI
import "emojidata.js" as Emoji

// Clipboard history (Super+V) and emoji (Super+.), one panel with two tabs like Windows'.
// Clipboard: search, Enter puts the selected text back on the clipboard, pin keeps it, Delete forgets
// it; history lives in memory only (src/clipboard.cpp). Emoji: click one (or Enter) and it is copied:
// paste it with Ctrl+V (RIVEN cannot type into another app's window on Wayland).
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    color: "transparent"
    title: "RIVEN Clipboard"
    readonly property bool open: Shell.openPanel === "clipboard" || Shell.openPanel === "emoji"
    readonly property bool emojiTab: Shell.openPanel === "emoji"
    property int emojiCat: 0
    // The emoji list only changes when the search or the category does: closing the tab keeps the last
    // list, so opening it again shows the grid that is already built instead of rebuilding every cell.
    property var emojiShown: []
    property string emojiKey: ""
    function refreshEmoji() {
        if (!emojiTab) return
        const q = search.text.trim().toLowerCase()
        const key = q ? "q:" + q : "c:" + emojiCat
        if (key === emojiKey) return
        emojiKey = key
        emojiIndex = 0
        emojiShown = q ? Emoji.list.filter(e => e[1].indexOf(q) >= 0).slice(0, 400) : Emoji.list.filter(e => e[2] === emojiCat)
    }
    onEmojiTabChanged: refreshEmoji()
    onEmojiCatChanged: refreshEmoji()
    Component.onCompleted: refreshEmoji()
    function pickEmoji(e) { Clipboard.copyText(e); Shell.closePanels() }
    visible: open || fade.running
    property int selected: 0
    property int emojiIndex: 0
    onShownChanged: selected = Math.max(0, Math.min(selected, shown.length - 1))

    function moveSelection(delta) {
        if (emojiTab) {
            emojiIndex = Math.max(0, Math.min(emojiIndex + delta, emojiShown.length - 1))
        } else {
            selected = Math.max(0, Math.min(selected + delta, shown.length - 1))
        }
    }
    function copySelection() {
        if (emojiTab) {
            if (emojiShown[emojiIndex]) pickEmoji(emojiShown[emojiIndex][0])
        } else if (shown[selected]) {
            Clipboard.copy(shown[selected].index)
            Shell.closePanels()
        }
    }
    function deleteSelection(event) {
        // Leave text editing to the input and never touch history from Emoji.
        event.accepted = !emojiTab && !search.text && !!shown[selected]
        if (event.accepted) Clipboard.remove(shown[selected].index)
    }
    readonly property var shown: Clipboard.items.map((it, i) => ({ text: it.text, pinned: it.pinned, index: i }))
                                                  .filter(it => !search.text || it.text.toLowerCase().indexOf(search.text.toLowerCase()) >= 0)
    onOpenChanged: if (open) { search.text = ""; selected = 0; emojiIndex = 0; search.forceActiveFocus(); egrid.positionViewAtBeginning(); list.positionViewAtBeginning()
                               Qt.callLater(panel.syncBlur) }
    readonly property color hair: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.07)

    MouseArea { anchors.fill: parent; onClicked: Shell.closePanels() }

    Glass {
        id: panel
        width: Theme.panelWidth(win.width, 560)
        height: Math.min(600, win.height - (win.height < 560 ? 24 : 96))
        function syncBlur() {
            if (win.open) Blur.setRegions(win, [{ x: panel.x, y: panel.y, width: panel.width, height: panel.height, radius: panel.radius }], Theme.blur)
        }
        onXChanged: Qt.callLater(syncBlur)
        onYChanged: Qt.callLater(syncBlur)
        onWidthChanged: Qt.callLater(syncBlur)
        onHeightChanged: Qt.callLater(syncBlur)
        anchors.centerIn: parent
        radius: Theme.r(18); elevation: 3
        highlight: true
        tint: Theme.backdrop
        alpha: Theme.blur ? -1 : 1
        border: Theme.panelEdge
        opacity: win.open ? 1 : 0
        scale: win.open ? 1 : 0.982
        Behavior on opacity { NumberAnimation { id: fade; duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } }
        Behavior on scale { NumberAnimation { duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } }
        MouseArea { anchors.fill: parent }

        // Header: segmented tabs + "Clear all"
        Item {
            id: head
            x: 16; y: 16; width: parent.width - 32; height: 34
            Rectangle {
                id: seg
                width: segRow.implicitWidth + 6; height: 34; radius: Theme.r(10)
                color: Theme.fieldFill
                border.width: 1; border.color: win.hair
                Row {
                    id: segRow
                    x: 3; anchors.verticalCenter: parent.verticalCenter
                    spacing: 2
                    TabKey { label: qsTr("Emoji"); on: win.emojiTab; onPick: Shell.setOpenPanel("emoji") }
                    TabKey { label: qsTr("Clipboard"); on: !win.emojiTab; onPick: Shell.setOpenPanel("clipboard") }
                }
            }
            Text { visible: !win.emojiTab && !search.text && Clipboard.items.some(it => !it.pinned)
                   width: Math.max(0, head.width - seg.width - 14); horizontalAlignment: Text.AlignRight; elide: Text.ElideRight
                   text: Clipboard.items.some(it => it.pinned) ? qsTr("Clear unpinned") : qsTr("Clear all"); font.family: Theme.ui; font.pixelSize: 12
                   color: clrMa.containsMouse ? Theme.primary : Theme.accentText
                   anchors { right: parent.right; rightMargin: 2; verticalCenter: parent.verticalCenter }
                   MouseArea { id: clrMa; anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                               width: Math.min(parent.width, parent.implicitWidth) + 10; height: parent.height + 12
                               hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Clipboard.clear() } }
        }

        // Search
        Rectangle {
            id: searchBox
            x: 16; y: head.y + head.height + 12; width: parent.width - 32; height: 40; radius: Theme.r(10)
            color: Theme.alpha(Theme.voidc, 0.55)
            border.width: 1; border.color: search.activeFocus ? Theme.fieldFocus : Theme.lineStrong
            Behavior on border.color { ColorAnimation { duration: Theme.respond } }
            LineIcon { id: sIco; x: 12; anchors.verticalCenter: parent.verticalCenter; name: "search"; size: 15; color: search.activeFocus ? Theme.accentText : Theme.secondaryText }
            TextInput {
                id: search
                anchors { left: sIco.right; leftMargin: 10; right: parent.right; rightMargin: 12; top: parent.top; bottom: parent.bottom }
                verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13
                selectionColor: Theme.accent; selectedTextColor: Theme.accentInk
                clip: true
                onTextChanged: { win.selected = 0; win.refreshEmoji() }
                Keys.onEscapePressed: Shell.closePanels()
                Keys.onTabPressed: event => {
                    event.accepted = win.emojiTab && !!search.text
                    if (event.accepted) win.moveSelection(event.modifiers & Qt.ShiftModifier ? -1 : 1)
                }
                Keys.onBacktabPressed: event => {
                    event.accepted = win.emojiTab && !!search.text
                    if (event.accepted) win.moveSelection(-1)
                }
                Keys.onDownPressed: win.moveSelection(win.emojiTab ? egrid.columnsPerRow : 1)
                Keys.onUpPressed: win.moveSelection(win.emojiTab ? -egrid.columnsPerRow : -1)
                Keys.onLeftPressed: event => {
                    event.accepted = win.emojiTab && !search.text
                    if (event.accepted) win.moveSelection(-1)
                }
                Keys.onRightPressed: event => {
                    event.accepted = win.emojiTab && !search.text
                    if (event.accepted) win.moveSelection(1)
                }
                Keys.onReturnPressed: win.copySelection()
                Keys.onEnterPressed: win.copySelection()
                Keys.onDeletePressed: event => win.deleteSelection(event)
                Text { visible: !search.text; anchors.verticalCenter: parent.verticalCenter; width: parent.width; elide: Text.ElideRight; font: search.font; color: Theme.muted
                       text: win.emojiTab ? qsTr("Search emoji") : Clipboard.available ? qsTr("Search what you copied") : qsTr("Clipboard history needs wl-clipboard") }
            }
        }

        // ---- emoji
        Row {
            id: cats
            visible: win.emojiTab && !search.text
            x: 16; y: searchBox.y + searchBox.height + 10
            width: parent.width - 32; height: 36
            spacing: 2
            Repeater {
                model: ["😀", "👋", "🐶", "🍔", "✈️", "⚽", "💡", "❤️", "🏁"]
                Item {
                    required property string modelData
                    required property int index
                    width: (cats.width - 8 * cats.spacing) / 9; height: 36
                    Rectangle { anchors.fill: parent; radius: Theme.r(8)
                                color: win.emojiCat === index ? Theme.accentSoft : (cm.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) : "transparent") }
                    Rectangle { visible: win.emojiCat === index; anchors { bottom: parent.bottom; horizontalCenter: parent.horizontalCenter }
                                width: 18; height: 2; color: Theme.accentText }
                    Text { anchors.centerIn: parent; text: modelData; font.family: "Noto Color Emoji"; font.pixelSize: 17 }
                    MouseArea { id: cm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: win.emojiCat = index }
                }
            }
        }
        Rectangle { visible: cats.visible; x: 16; y: cats.y + cats.height + 6; width: parent.width - 32; height: 1; color: win.hair }
        GridView {
            id: egrid
            visible: win.emojiTab
            x: 16; width: parent.width - 32
            y: cats.visible ? cats.y + cats.height + 12 : searchBox.y + searchBox.height + 10
            height: Math.max(1, emojiHint.y - 8 - y)
            clip: true
            boundsBehavior: Flickable.StopAtBounds
            readonly property int columnsPerRow: Math.max(1, Math.min(10, Math.floor(width / 42)))
            currentIndex: win.emojiIndex
            cellWidth: Math.floor(width / columnsPerRow); cellHeight: 50
            reuseItems: true          // category/search changes recycle the cells instead of creating new ones
            cacheBuffer: 200          // ~4 rows ready above and below for smooth scrolling
            model: win.emojiShown
            delegate: Item {
                required property var modelData
                readonly property bool chosen: GridView.isCurrentItem
                width: egrid.cellWidth; height: egrid.cellHeight
                Rectangle { anchors { fill: parent; margins: 2 } radius: Theme.r(8)
                            border.width: parent.chosen ? 1 : 0
                            border.color: Theme.accentText
                            color: parent.chosen ? Theme.accentSoft : em.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08) : "transparent" }
                Text { anchors.centerIn: parent; text: modelData[0]; font.family: "Noto Color Emoji"; font.pixelSize: 26
                       scale: Theme.fluid && em.containsMouse ? (em.pressed ? 0.96 : 1.08) : 1
                       Behavior on scale { NumberAnimation { duration: Theme.fast; easing.type: Easing.OutCubic } } }
                MouseArea { id: em; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: win.pickEmoji(modelData[0]) }
            }
            Text { visible: egrid.count === 0; anchors.centerIn: parent; text: qsTr("No emoji match"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
        }
        Text { id: emojiHint; visible: win.emojiTab; x: 18; y: parent.height - 16 - height; width: parent.width - 36; elide: Text.ElideRight
               text: search.text ? qsTr("Tab / Shift+Tab to browse   \u00b7   Enter to copy") : qsTr("Enter to copy   \u00b7   Ctrl+V to paste"); font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }

        // ---- clipboard
        ListView {
            id: list
            visible: !win.emojiTab
            x: 16; y: searchBox.y + searchBox.height + 12
            width: parent.width - 32; height: parent.height - y - 16
            clip: true; spacing: 4
            boundsBehavior: Flickable.StopAtBounds
            model: win.shown
            currentIndex: win.selected
            delegate: Rectangle {
                id: clipRow
                required property var modelData
                required property int index
                readonly property bool sel: index === win.selected
                width: list.width; height: Math.min(80, txt.implicitHeight + 22); radius: Theme.r(10)
                color: sel ? Theme.accentSoft : (dm.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.07) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.04))
                border.width: 1; border.color: sel ? Theme.selectedEdge : dm.containsMouse ? Theme.hoverEdge : Theme.line
                Behavior on color { ColorAnimation { duration: Theme.respond } }
                Behavior on border.color { ColorAnimation { duration: Theme.respond } }
                Text {
                    id: txt
                    textFormat: Text.PlainText
                    anchors { left: parent.left; right: tools.left; top: parent.top; leftMargin: 12; rightMargin: 8; topMargin: 11 }
                    text: modelData.text.length > 400 ? modelData.text.substring(0, 400) + "…" : modelData.text
                    wrapMode: Text.WrapAnywhere; maximumLineCount: 3; elide: Text.ElideRight
                    font.family: /^[\s\S]*[{};$<>]/.test(modelData.text) ? Theme.mono : Theme.ui; font.pixelSize: 13; color: Theme.primary
                }
                HoverHandler { id: rowHover }
                MouseArea { id: dm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                            onClicked: { Clipboard.copy(modelData.index); Shell.closePanels() } }
                Row {
                    id: tools
                    anchors { right: parent.right; rightMargin: 6; top: parent.top; topMargin: 6 }
                    spacing: 0
                    RowBtn { icon: "pin"; on: modelData.pinned; shown: modelData.pinned || rowHover.hovered || clipRow.sel
                             onClicked: Clipboard.togglePin(modelData.index) }
                    RowBtn { icon: "close"; shown: rowHover.hovered || clipRow.sel; onClicked: Clipboard.remove(modelData.index) }
                }
            }
            Text { visible: list.count === 0; anchors.centerIn: parent; font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted; lineHeight: 1.3
                   text: search.text ? qsTr("Nothing matches") : qsTr("Copy something and it shows up here.\nNothing is saved to disk."); horizontalAlignment: Text.AlignHCenter }
        }
    }

    component TabKey: Rectangle {
        id: tk
        property string label: ""
        property bool on: false
        signal pick()
        width: tkt.implicitWidth + (panel.width < 360 ? 14 : 26); height: 28; radius: Theme.r(8)
        color: on ? Theme.raised2 : (tkm.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.05) : "transparent")
        border.width: on ? 1 : 0; border.color: Theme.lineStrong
        Text { id: tkt; anchors.centerIn: parent; text: tk.label; font.family: Theme.ui; font.pixelSize: 13; font.weight: tk.on ? Font.DemiBold : Font.Normal
               color: tk.on ? Theme.primary : (tkm.containsMouse ? Theme.primary : Theme.silver) }
        MouseArea { id: tkm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: tk.pick() }
    }
    component RowBtn: Rectangle {
        id: rb
        property string icon: ""
        property bool on: false
        property bool shown: true
        signal clicked()
        width: 26; height: 26; radius: Theme.r(6)
        opacity: shown ? 1 : 0
        enabled: shown
        color: rbm.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.10) : "transparent"
        LineIcon { anchors.centerIn: parent; name: rb.icon; size: 13; color: rb.on ? Theme.accentText : (rbm.containsMouse ? Theme.primary : Theme.muted) }
        MouseArea { id: rbm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: rb.clicked() }
    }
}
