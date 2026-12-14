import QtQuick
import QtQuick.Window
import Riven.Core
import Riven.UI

// Popup stack, top-right. Slides in from the edge; hover pauses the timeout;
// click runs the default action. Only the cards take input.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    // Add-on Center → Look: notifications at top right, top centre or bottom right (Settings: notifyPosition)
    readonly property string position: Settings.values.notifyPosition || "top-right"
    function applyPosition() { Shell.configureLayer(win, { edge: position, margins: position === "bottom-right" ? [0, 0, 12, 90] : position === "top-center" ? [0, 12, 0, 0] : [0, 12, 12, 0] }) }
    onPositionChanged: applyPosition()
    Component.onCompleted: if (position !== "top-right") applyPosition()
    color: "transparent"
    title: "RIVEN Notifications"
    width: Math.min(392, (shellScreen ? shellScreen.geometry.width : 1280) - 24)
    height: Math.min(640, (shellScreen ? shellScreen.geometry.height : 800) - (position === "bottom-right" ? 102 : 24))
    onWidthChanged: Qt.callLater(updateRegions)
    onHeightChanged: Qt.callLater(updateRegions)
    visible: Notifications.popups.count > 0 || list.count > 0

    function updateRegions() {
        const rects = []
        for (let i = 0; i < list.count; ++i) {
            const it = list.itemAtIndex(i)
            if (it) rects.push({ x: it.x + list.x, y: it.y + list.y - list.contentY, width: it.width, height: it.height, radius: Theme.r(12) })
        }
        Shell.setInputRegion(win, rects)
        Blur.setRegions(win, rects, Theme.blur)
    }

    ListView {
        id: list
        anchors.fill: parent
        anchors.margins: 6
        spacing: 8
        clip: true
        interactive: contentHeight > height
        boundsBehavior: Flickable.StopAtBounds
        onContentYChanged: Qt.callLater(win.updateRegions)
        model: Notifications.popups
        onCountChanged: Qt.callLater(win.updateRegions)
        onContentHeightChanged: Qt.callLater(win.updateRegions)
        add: Transition {
            ParallelAnimation {
                NumberAnimation { property: "x"; from: 16; to: 0; duration: Theme.enterPanel; easing.type: Easing.OutCubic }
                NumberAnimation { property: "opacity"; from: 0; to: 1; duration: Theme.enterPanel; easing.type: Easing.OutCubic }
            }
        }
        remove: Transition {
            ParallelAnimation {
                NumberAnimation { property: "x"; to: 16; duration: Theme.exitPanel; easing.type: Easing.OutCubic }
                NumberAnimation { property: "opacity"; to: 0; duration: Theme.exitPanel }
            }
        }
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
            width: list.width
            popup: true
            onCloseRequested: Notifications.dismissPopup(notificationId)
            onActivated: { Notifications.invokeAction(notificationId, "default"); Notifications.dismissPopup(notificationId) }
            onHeightChanged: Qt.callLater(win.updateRegions)
        }
    }
}
