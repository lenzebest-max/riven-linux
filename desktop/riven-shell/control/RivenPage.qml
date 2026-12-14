import QtQuick
import QtQuick.Controls.Basic
import Riven.UI

// A Control Center page: title + subtitle, scrollable column of cards. The column is capped at
// `maxWidth` and centred, so rows stay readable on wide and ultrawide screens.
Item {
    id: page
    property string title: ""
    property string subtitle: ""
    default property alias content: column.data
    property bool active: false
    property real maxWidth: 1160
    readonly property real gutter: width < 660 ? 16 : width < 820 ? 24 : 40

    ScrollView {
        id: sv
        anchors.fill: parent
        contentWidth: availableWidth
        clip: true
        ScrollBar.vertical: RivenScrollBar { }

        Column {
            id: outer
            width: Math.min(parent.width, page.maxWidth + page.gutter * 2)
            x: Math.max(0, (parent.width - width) / 2)
            topPadding: page.height < 500 ? 16 : 32; bottomPadding: page.height < 500 ? 20 : 48; leftPadding: page.gutter; rightPadding: page.gutter
            spacing: page.height < 500 ? 14 : 24
            Column {
                width: outer.width - page.gutter * 2
                spacing: 6
                Text { width: parent.width; text: page.title; elide: Text.ElideRight
                       font.family: Theme.display; font.pixelSize: page.width < 760 ? 26 : 30; font.weight: Font.Medium; color: Theme.primary }
                Text { width: parent.width; visible: page.subtitle.length > 0; text: page.subtitle
                       wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
                       font.family: Theme.ui; font.pixelSize: 14; lineHeight: 1.2; color: Theme.silver }
            }
            Column {
                id: column
                width: outer.width - page.gutter * 2
                spacing: 16
            }
        }
    }
}
