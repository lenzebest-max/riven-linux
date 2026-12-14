import QtQuick
import QtQuick.Window
import QtQuick.Controls.Basic
import Riven.Core
import Riven.UI

// Notification Center, the Prime layout (.pr-notif): today's day and date with the Focus switch,
// a month calendar, then the notification history with "Clear all". Opening it marks
// notifications as read. Slides in from the right (transform + fade only).
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    color: "transparent"
    title: "RIVEN Notification Center"
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    readonly property bool open: Shell.openPanel === "notifications"
    visible: open || fade.running
    onOpenChanged: if (open) { Notifications.markRead(); month = new Date(); cal.today = new Date(); Qt.callLater(updateBlur); keys.forceActiveFocus() }
    Connections {
        target: Notifications
        function onUnreadChanged() {
            if (win.open && Notifications.unread > 0) Notifications.markRead()
        }
    }
    property date month: new Date()
    readonly property color hair: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.07)

    function updateBlur() {
        Blur.setRegions(win, [{ x: panel.x, y: panel.y, width: panel.width, height: panel.height, radius: panel.radius }], Theme.blur)
    }
    Item { id: keys; focus: true; Keys.onEscapePressed: Shell.closePanels() }
    MouseArea { anchors.fill: parent; onClicked: Shell.closePanels() }

    Glass {
        id: panel
        width: Theme.panelWidth(win.width, 380)
        x: win.width - width - (win.width < 480 ? 8 : 12)
        y: win.height - height - Theme.dockClearance(win.height)
        height: Math.min(1040, win.height - 12 - Theme.dockClearance(win.height))
        radius: Theme.r(18)
        elevation: 3
        highlight: true
        tint: Theme.backdrop
        alpha: Theme.blur ? -1 : 1
        border: Theme.panelEdge
        opacity: win.open ? 1 : 0
        transform: Translate { x: win.open ? 0 : 16; Behavior on x { NumberAnimation { duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } } }
        Behavior on opacity { NumberAnimation { id: fade; duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } }
        onHeightChanged: Qt.callLater(win.updateBlur)
        onWidthChanged: Qt.callLater(win.updateBlur)
        onXChanged: Qt.callLater(win.updateBlur)
        onYChanged: Qt.callLater(win.updateBlur)
        MouseArea { anchors.fill: parent }

        // Header: day + date, Focus switch
        Item {
            id: header
            anchors { left: parent.left; right: parent.right; top: parent.top; margins: 16 }
            height: 44
            Column {
                anchors { left: parent.left; right: focusPill.left; rightMargin: 12; top: parent.top }
                spacing: 2
                Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 1
                       text: Qt.formatDate(cal.today, "dddd")
                       font.family: Theme.display; font.pixelSize: 20; font.weight: Font.Medium; color: Theme.primary }
                Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 1
                       text: Qt.formatDate(cal.today, "d MMMM yyyy")
                       font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            }
            Rectangle {
                id: focusPill
                anchors { right: parent.right; top: parent.top; topMargin: 2 }
                width: focusRow.implicitWidth + 22; height: 30; radius: Theme.r(15)
                readonly property bool on: !!Settings.values.dnd
                color: on ? Theme.accent : (dma.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.07) : "transparent")
                Behavior on color { ColorAnimation { duration: Theme.respond } }
                border.width: 1; border.color: on ? "transparent" : Theme.lineStrong
                Row {
                    id: focusRow
                    anchors.centerIn: parent
                    spacing: 6
                    LineIcon { name: "moon"; size: 13; color: focusPill.on ? Theme.accentInk : Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                    Text { text: focusPill.on ? qsTr("Focus on") : qsTr("Focus"); anchors.verticalCenter: parent.verticalCenter
                           font.family: Theme.ui; font.pixelSize: 12; color: focusPill.on ? Theme.accentInk : Theme.silver }
                }
                MouseArea { id: dma; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: Settings.set("dnd", !Settings.values.dnd) }
            }
        }

        // Calendar (month box)
        Rectangle {
            id: cal
            anchors { left: parent.left; right: parent.right; top: header.bottom; leftMargin: 16; rightMargin: 16; topMargin: 12 }
            readonly property int dayH: win.height < 900 ? 25 : 29      // shorter rows on small screens leave room for the history
            readonly property bool compact: panel.height < 460
            readonly property bool currentMonth: win.month.getMonth() === today.getMonth()
                                                 && win.month.getFullYear() === today.getFullYear()
            height: compact ? 44 : 10 + 28 + 22 + grid.weekCount * dayH + 8
            radius: Theme.r(12)
            color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.04)
            border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.05)
            property date today: new Date()
            Timer { interval: 60000; running: win.open; repeat: true; onTriggered: {
                const followToday = cal.currentMonth
                cal.today = new Date()
                if (followToday && !cal.currentMonth) win.month = cal.today
            } }

            Item {
                id: monthBar
                x: 10; y: 8; width: parent.width - 20; height: 28
                Text { anchors { left: parent.left; leftMargin: 4; verticalCenter: parent.verticalCenter }
                       width: parent.width - monthNav.width - 8; elide: Text.ElideRight
                       text: Qt.formatDate(win.month, "MMMM yyyy")
                       font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold; color: Theme.primary }
                Row {
                    id: monthNav
                    visible: !cal.compact
                    anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                    spacing: 2
                    Rectangle {
                        visible: !cal.currentMonth
                        width: todayLabel.implicitWidth + 16; height: 26; radius: Theme.r(8)
                        color: todayMouse.containsMouse ? Theme.accent : Theme.accentSoft
                        Text {
                            id: todayLabel
                            anchors.centerIn: parent
                            text: qsTr("Today")
                            font.family: Theme.ui; font.pixelSize: 12
                            color: todayMouse.containsMouse ? Theme.accentInk : Theme.accentText
                        }
                        MouseArea {
                            id: todayMouse
                            anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                            onClicked: win.month = cal.today
                        }
                    }
                    NavBtn { icon: "left"; onClicked: win.month = new Date(win.month.getFullYear(), win.month.getMonth() - 1, 1) }
                    NavBtn { icon: "right"; onClicked: win.month = new Date(win.month.getFullYear(), win.month.getMonth() + 1, 1) }
                }
            }
            Grid {
                id: grid
                visible: !cal.compact
                x: 10; y: monthBar.y + monthBar.height + 2
                columns: 7
                width: parent.width - 20
                readonly property real cell: width / 7
                readonly property int firstDow: (new Date(win.month.getFullYear(), win.month.getMonth(), 1).getDay() + 6) % 7   // Monday first
                readonly property int days: new Date(win.month.getFullYear(), win.month.getMonth() + 1, 0).getDate()
                readonly property int weekCount: Math.ceil((firstDow + days) / 7)      // 4-6 week rows, no empty row at the bottom
                Repeater {
                    model: 7
                    delegate: Text { required property int index; width: grid.cell; height: 22; horizontalAlignment: Text.AlignHCenter
                                     verticalAlignment: Text.AlignVCenter
                                     text: Qt.locale().dayName((index + 1) % 7, Locale.NarrowFormat); font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.DemiBold; color: Theme.muted }
                }
                Repeater {
                    model: grid.weekCount * 7
                    delegate: Item {
                        required property int index
                        readonly property int day: index - grid.firstDow + 1
                        readonly property bool inMonth: day >= 1 && day <= grid.days
                        readonly property bool isToday: inMonth && day === cal.today.getDate() && win.month.getMonth() === cal.today.getMonth() && win.month.getFullYear() === cal.today.getFullYear()
                        width: grid.cell; height: cal.dayH
                        Rectangle { anchors.centerIn: parent; width: Math.min(parent.width - 6, 38); height: cal.dayH - 4; radius: Theme.r(7)
                                    visible: parent.isToday; color: Theme.accent }
                        Text {
                            anchors.centerIn: parent
                            text: parent.inMonth ? parent.day : ""
                            font.family: Theme.mono; font.pixelSize: 12; font.weight: parent.isToday ? Font.Bold : Font.Normal
                            color: parent.isToday ? Theme.accentInk : Theme.silver
                        }
                    }
                }
            }
        }

        // History header
        Item {
            id: listHead
            anchors { left: parent.left; right: parent.right; top: cal.bottom; leftMargin: 18; rightMargin: 16; topMargin: 14 }
            height: 26
            Text { anchors.verticalCenter: parent.verticalCenter; text: hist.count ? qsTr("Notifications (%1)").arg(hist.count) : qsTr("Notifications")
                   font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
            Text {
                visible: Notifications.history.count > 0
                anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                text: qsTr("Clear all")
                font.family: Theme.ui; font.pixelSize: 12; color: cma.containsMouse ? Theme.primary : Theme.accentText
                MouseArea { id: cma; anchors { fill: parent; margins: -6 } hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Notifications.clearHistory() }
            }
        }

        ListView {
            id: hist
            anchors { left: parent.left; right: parent.right; top: listHead.bottom; bottom: parent.bottom; leftMargin: 16; rightMargin: 16; topMargin: 8; bottomMargin: 16 }
            clip: true
            spacing: 6
            model: Notifications.history
            boundsBehavior: Flickable.StopAtBounds
            // (no per-app section headers: every card already names its app)
            remove: Transition { NumberAnimation { property: "opacity"; to: 0; duration: Theme.exitPanel } }
            displaced: Transition { NumberAnimation { properties: "y"; duration: Theme.settle; easing.type: Easing.OutCubic } }
            delegate: NotificationCard {
                required notificationId
                required appName
                required appIcon
                required summary
                required body
                required actions
                required urgency
                required time
                required image
                width: hist.width
                onCloseRequested: Notifications.dismiss(notificationId)
                onActivated: Notifications.invokeAction(notificationId, "default")
            }
            Column {
                visible: hist.count === 0
                anchors.centerIn: parent
                spacing: 10
                Rectangle {
                    visible: hist.height >= 84
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: 44; height: 44; radius: 22; color: Theme.accentSoft
                    LineIcon { anchors.centerIn: parent; name: "bell"; size: 21; color: Theme.accentText }
                }
                Text { text: qsTr("You're all caught up"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted; anchors.horizontalCenter: parent.horizontalCenter }
            }
            ScrollBar.vertical: RivenScrollBar { }
        }
    }

    component NavBtn: Rectangle {
        id: nb
        property string icon: ""
        signal clicked()
        width: 26; height: 26; radius: Theme.r(6)
        color: nbm.containsMouse ? Theme.hoverFill : "transparent"
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        LineIcon { anchors.centerIn: parent; name: nb.icon; size: 13; color: nbm.containsMouse ? Theme.primary : Theme.silver }
        MouseArea { id: nbm; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: nb.clicked() }
    }
}
