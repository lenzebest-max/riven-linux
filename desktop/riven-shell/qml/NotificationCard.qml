import QtQuick
import Riven.Core
import Riven.UI

// One notification, the Prime layout (.pr-n / .rv-toast): app icon in a small square at the left;
// then "App · time" (small, muted), the title (bold, decrypt reveal in a popup), the body (markup
// per spec), an optional image, and action buttons. Close (x) at the top right, on hover in the
// Notification Center and always on a popup. Urgent ones get a thin red edge.
// In the Center the card is flat (it sits on the panel); as a popup it is its own glass card.
Item {
    id: card
    property int notificationId: 0
    property string appName: ""
    property string appIcon: ""
    property string summary: ""
    property string body: ""
    property var actions: []
    property int urgency: 1
    property var time
    property string image: ""
    property bool popup: false
    signal closeRequested()
    signal activated()

    readonly property real radius: Theme.r(12)
    readonly property int pad: popup ? 14 : 12
    height: Math.max(col.implicitHeight, 32) + pad * 2

    Loader {
        anchors.fill: parent
        sourceComponent: card.popup ? glassBg : flatBg
    }
    Component {
        id: glassBg
        Glass {
            radius: card.radius; elevation: 2; tint: Theme.surface; highlight: true
            border: Theme.panelEdge
            alpha: Theme.blur ? -1 : 1
        }
    }
    Component {
        id: flatBg
        Rectangle {
            radius: card.radius
            color: hover.containsMouse ? Theme.hoverFill : Theme.ink(0.045)
            border.width: 1; border.color: hover.containsMouse ? Theme.hoverEdge : Theme.line
            Behavior on color { ColorAnimation { duration: Theme.respond } }
            Behavior on border.color { ColorAnimation { duration: Theme.respond } }
        }
    }
    Rectangle {
        visible: card.urgency === 2
        x: 0; y: card.radius; width: 2; height: parent.height - card.radius * 2
        color: Theme.danger
    }

    MouseArea {
        id: hover
        anchors.fill: parent
        hoverEnabled: true
        onClicked: card.activated()
        onContainsMouseChanged: if (card.popup) Notifications.pausePopup(card.notificationId, containsMouse)
    }

    // app icon, in a small square like the prototype's .pr-n-ico
    Rectangle {
        id: icoBox
        x: card.pad; y: card.pad
        width: 32; height: 32; radius: Theme.r(8)
        color: card.urgency === 2 ? Theme.alpha(Theme.danger, 0.14) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
        border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06)
        AppIcon { anchors.centerIn: parent; name: card.appIcon || "dialog-information"; size: 20 }
    }

    Column {
        id: col
        anchors { left: icoBox.right; leftMargin: 12; right: parent.right; rightMargin: card.pad; top: parent.top; topMargin: card.pad - 1 }
        spacing: 3
        // App · time (kept clear of the close button)
        Row {
            width: parent.width - 24
            spacing: 6
            Text {
                id: appText
                text: card.appName || qsTr("Notification")
                width: Math.min(implicitWidth, parent.width - dot.implicitWidth - timeText.implicitWidth - 12)
                elide: Text.ElideRight; maximumLineCount: 1
                font.family: Theme.ui; font.pixelSize: 11; color: Theme.secondaryText
            }
            Text { id: dot; visible: timeText.text.length > 0; text: "·"; font.family: Theme.ui; font.pixelSize: 11; color: Theme.secondaryText }
            Text {
                id: timeText
                text: card.time ? Qt.formatTime(card.time, Settings.values.clock24h ? "HH:mm" : "h:mm AP") : ""
                font.family: Theme.mono; font.pixelSize: 10; color: Theme.secondaryText
                anchors.verticalCenter: appText.verticalCenter
            }
        }
        Row {
            width: parent.width
            spacing: 10
            Column {
                width: parent.width - (img.visible ? img.width + 10 : 0)
                spacing: 2
                DecryptText {
                    width: parent.width
                    target: card.summary
                    duration: card.popup ? Theme.settle : 0
                    wrapMode: Text.Wrap; maximumLineCount: 2
                    elide: Text.ElideRight
                    lineHeight: 1.1
                    font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary
                }
                Text {
                    visible: card.body.length > 0
                    width: parent.width
                    text: card.body
                    textFormat: Text.StyledText
                    wrapMode: Text.Wrap
                    maximumLineCount: card.popup ? 3 : 6
                    elide: Text.ElideRight
                    lineHeight: 1.22
                    font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver
                    linkColor: Theme.accentText
                    // Only web and mail links: a notification must not be able to open
                    // file://, smb:// or application-specific URLs with one click.
                    onLinkActivated: (l) => { if (/^(https?|mailto):/i.test(l)) Qt.openUrlExternally(l) }
                }
            }
            Image {
                id: img
                visible: card.image.length > 0 && status === Image.Ready
                width: visible ? 48 : 0; height: 48
                source: card.image.length === 0 ? "" : (card.image.startsWith("/") ? "file://" + card.image : "image://icon/" + card.image)
                sourceSize: Qt.size(96, 96)
                fillMode: Image.PreserveAspectCrop
                asynchronous: true
            }
        }
        Flow {
            visible: card.actions.length > 0
            width: parent.width
            spacing: 6
            topPadding: 6
            Repeater {
                model: card.actions
                delegate: Rectangle {
                    required property var modelData
                    required property int index
                    width: Math.min(at.implicitWidth + 24, col.width); height: 28; radius: Theme.r(7)
                    color: ama.containsMouse ? Theme.accentSoft : Theme.ink(0.055)
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    border.width: 1; border.color: ama.containsMouse ? Theme.selectedEdge : Theme.lineStrong
                    Text { id: at; anchors.centerIn: parent; width: Math.min(implicitWidth, col.width - 24); elide: Text.ElideRight
                           text: modelData.label; font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.Medium
                           color: ama.containsMouse ? Theme.primary : Theme.silver }
                    MouseArea { id: ama; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: Notifications.invokeAction(card.notificationId, modelData.key) }
                }
            }
        }
    }

    // close (x)
    Rectangle {
        anchors { right: parent.right; top: parent.top; margins: 8 }
        width: 22; height: 22; radius: Theme.r(6)
        color: xma.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.10) : "transparent"
        opacity: hover.containsMouse || xma.containsMouse || card.popup ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: Theme.respond } }
        LineIcon { anchors.centerIn: parent; name: "close"; size: 12; color: xma.containsMouse ? Theme.primary : Theme.muted }
        MouseArea { id: xma; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: card.closeRequested() }
    }
}
