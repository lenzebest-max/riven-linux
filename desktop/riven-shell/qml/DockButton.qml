import QtQuick
import Riven.Core
import Riven.UI

// One app in the Prime dock island: a 44 px key with the app's own colour icon, running dots
// underneath, the focused app lit in violet.
// Click: Windows semantics (focus, minimise if focused, cycle windows); middle-click: new instance.
Item {
    id: root
    property var item: ({})
    property int iconSize: 44
    property int rev: 0
    signal menuRequested(real cx)
    width: 44
    height: 44

    readonly property var windows: { rev; return Tasks.windowsFor(item.appId) }
    readonly property bool running: windows.length > 0
    readonly property bool active: windows.some(w => w.active)
    // Launch feedback: set by the dock from the click (Apps emits launching(id) before the app even
    // starts) until a new window of the app shows up, or 6 s at most (Dock.qml pendingSince).
    readonly property bool launching: !!item.pending

    function launch() {
        if (item.desktopId) Apps.launch(item.desktopId)
    }

    // A new app in the dock grows in (after the start-up intro only; the dock keeps its buttons alive).
    Component.onCompleted: if (Shell.introPlayed && Theme.fluid) appear.start()
    ParallelAnimation {
        id: appear
        NumberAnimation { target: root; property: "opacity"; from: 0; to: 1; duration: Theme.settle; easing.type: Easing.OutCubic }
        NumberAnimation { target: root; property: "scale"; from: 0.88; to: 1; duration: Theme.settle; easing.type: Easing.OutCubic }
    }


    Rectangle {
        id: key
        anchors.fill: parent
        radius: Theme.r(11)
        color: root.active ? Theme.accentSoft : ma.containsMouse ? Theme.hoverFill : "transparent"
        border.width: 1
        border.color: root.active ? Theme.alpha(Theme.accentText, 0.28) : "transparent"
        Behavior on color { ColorAnimation { duration: Theme.respond } }
        Behavior on border.color { ColorAnimation { duration: Theme.respond } }
        transform: Translate { y: (Theme.fluid && ma.containsMouse && !ma.pressed ? -2 : 0) - bounce.offset; Behavior on y { enabled: !bounce.running; NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } } }
        // press: the key sinks in a little (scale only, no relayout)
        scale: Theme.fluid && ma.pressed ? 0.955 : 1
        Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
        AppIcon {
            anchors.centerIn: parent
            name: root.item.icon || ""
            size: 28
        }

        // Running dots: one grey dot, two for several windows, a wide violet bar on the focused app.
        Row {
            anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 3 }
            spacing: 3
            visible: root.running || root.launching
            Repeater {
                model: root.windows.length > 1 && !root.active ? 2 : 1
                Rectangle {
                    width: root.active ? 15 : 4; height: 3; radius: Theme.r(2)
                    color: root.active ? Theme.accentText : (root.launching && !root.running ? Theme.graphite : Theme.muted)
                    Behavior on width { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
                }
            }
        }
    }

    // Launch feedback: a short hop while the app starts (Prime's pr-bounce), honest about "no window yet".
    QtObject { id: bounce; property real offset: 0; property bool running: bounceAnim.running }
    SequentialAnimation {
        id: bounceAnim
        running: root.launching && Theme.fluid
        loops: Animation.Infinite
        NumberAnimation { target: bounce; property: "offset"; to: 6; duration: Math.max(1, Theme.transition(185)); easing.type: Easing.OutQuad }
        NumberAnimation { target: bounce; property: "offset"; to: 0; duration: Math.max(1, Theme.transition(265)); easing.type: Easing.OutCubic }
        PauseAnimation { duration: 340 }
        onStopped: bounce.offset = 0
    }

    // Tooltip above the island (Prime pr-tip)
    Rectangle {
        id: tip
        visible: opacity > 0
        opacity: ma.containsMouse && !ma.pressed ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
        anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.top; bottomMargin: 14 }
        // slides up 4 px as it fades in (Prime pr-tip), as a transform: no relayout
        transform: Translate { y: (1 - tip.opacity) * 4 }
        width: tipText.width + 18; height: 24; radius: Theme.r(6)
        color: Theme.backdropDeep
        border.width: 1; border.color: Theme.lineStrong
        Text {
            id: tipText
            anchors.centerIn: parent
            width: Math.min(implicitWidth, 240); elide: Text.ElideRight
            text: root.item.name + (root.windows.length > 1 ? "  ·  " + root.windows.length : "")
            font.family: Theme.ui; font.pixelSize: 11; color: Theme.primary
        }
    }

    MouseArea {
        id: ma
        anchors.fill: parent
        hoverEnabled: true
        acceptedButtons: Qt.LeftButton | Qt.MiddleButton | Qt.RightButton
        onClicked: (m) => {
            if (m.button === Qt.RightButton) { root.menuRequested(root.width / 2); return }
            if (m.button === Qt.MiddleButton) { root.launch(); return }
            if (!Tasks.activateApp(root.item.appId)) root.launch()
        }
    }
}
