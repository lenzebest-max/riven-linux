import QtQuick
import QtQuick.Effects
import QtQuick.Window
import Riven.Core
import Riven.UI

// Per-screen desktop: living wallpaper, widgets, desktop menu, and (on the
// primary screen) the login intro: the Leviathan mark settles, the wordmark
// decrypts, then the wallpaper unfolds from a blur into focus.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    readonly property bool primary: isPrimary
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    color: "black"
    title: "RIVEN Desktop"
    // No graphics driver: let the whole shell drop heavy effects (see ShellManager::softwareRendering).
    Binding { target: Theme; property: "softwareGL"; value: Shell.softwareRendering; when: win.isPrimary }

    LivingWallpaper {
        id: wallpaper
        anchors.fill: parent
        running: !Tasks.desktopCovered && win.visible
        opacity: intro.done ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: Theme.cinematic; easing.type: Easing.OutCubic } }
        // Unfold: the wallpaper settles from a soft, slightly zoomed blur into focus. The blur
        // layer only exists while it animates, so it costs nothing afterwards.
        property real unfold: intro.done ? 0 : 1
        Behavior on unfold { NumberAnimation { duration: Theme.ms(650); easing.type: Easing.OutCubic } }
        scale: 1 + 0.08 * unfold
        layer.enabled: unfold > 0.01 && !Theme.performance
        layer.effect: MultiEffect { blurEnabled: true; blurMax: 64; blur: wallpaper.unfold; saturation: -0.2 * wallpaper.unfold }
    }

    MouseArea {
        anchors.fill: parent
        // Pointer tracking only when the wallpaper follows the pointer (parallax): each move re-renders the screen.
        hoverEnabled: !Theme.performance && wallpaper.usesPointer
        acceptedButtons: Qt.RightButton | Qt.LeftButton
        onPositionChanged: (m) => { wallpaper.pointerX = m.x / width; wallpaper.pointerY = m.y / height }
        onClicked: (m) => {
            Shell.closePanels()
            widgets.dismiss()
            if (m.button === Qt.RightButton) desktopMenu.popupAt(m.x, m.y)
        }
    }

    Fireflies { anchors.fill: parent; active: !Tasks.desktopCovered && win.visible && intro.done }
    Ambient { anchors.fill: parent; active: !Tasks.desktopCovered && win.visible && intro.done; feeder: win.primary }

    DesktopWidgets {
        id: widgets
        // the free desktop: widgets can be dragged anywhere above the dock
        anchors { fill: parent; topMargin: 36; rightMargin: 36; leftMargin: 36; bottomMargin: 120 }
        revealed: intro.done
        // Hidden while a maximised or full-screen window covers the desktop: live widgets (clock, graphs) would
        // otherwise re-render the whole desktop surface every second for nobody.
        visible: win.primary && !Tasks.desktopCovered
    }

    RivenMenu {
        id: desktopMenu
        model: [
            { text: qsTr("Personalize"), icon: "preferences-desktop-wallpaper", action: () => Shell.openControlCenter("appearance") },
            { text: qsTr("Display settings"), icon: "video-display", action: () => Shell.openControlCenter("display") },
            { text: qsTr("Next wallpaper"), icon: "media-playlist-shuffle", action: () => {
                const order = ["living:riven", "living:neon", "living:aurora", "living:dawn", "living:grid"]
                const i = order.indexOf(Settings.values.wallpaper)
                Settings.set("wallpaper", order[(i + 1) % order.length])
            } },
            { text: qsTr("Widgets…"), icon: "view-grid", action: () => widgets.openGallery() },
            { separator: true },
            { text: qsTr("Open Terminal"), icon: "utilities-terminal", action: () => Apps.launch("org.kde.konsole.desktop") },
            { text: qsTr("Control Center"), icon: "preferences-system", action: () => Shell.openControlCenter("") }
        ]
    }

    // Screenshot test hook (RIVEN_SHOT, src/main.cpp): open the desktop menu or the widget gallery.
    function shotScene(scene) {
        desktopMenu.close()
        widgets.closeGallery()
        if (scene === "menu") desktopMenu.popupAt(Math.round(width * 0.42), Math.round(height * 0.38))
        else if (scene === "gallery") widgets.openGallery()
    }

    // ---------------------------------------------------------------- intro
    Item {
        id: intro
        anchors.fill: parent
        property bool done: Shell.introPlayed || !win.primary || !Theme.motion
        visible: !done || veil.opacity > 0

        Rectangle { id: veil; anchors.fill: parent; color: "black"; opacity: intro.done ? 0 : 1
            Behavior on opacity { NumberAnimation { duration: Theme.ms(400); easing.type: Easing.InOutQuad } } }

        Column {
            anchors.centerIn: parent
            spacing: 22
            opacity: intro.done ? 0 : 1
            scale: intro.done ? 1.06 : 1
            Behavior on opacity { NumberAnimation { duration: Theme.ms(600) } }
            Behavior on scale { NumberAnimation { duration: Theme.ms(900); easing.type: Easing.OutCubic } }
            RivenMark {
                id: mark
                anchors.horizontalCenter: parent.horizontalCenter
                width: 120; height: 120
                trace: 0
                rivenAngle: -150
            }
            DecryptText {
                id: word
                anchors.horizontalCenter: parent.horizontalCenter
                target: ""
                duration: 520
                font.family: Theme.display; font.pixelSize: 30; font.letterSpacing: 14; font.weight: Font.Light
                color: Theme.primary
            }
            DecryptText {
                anchors.horizontalCenter: parent.horizontalCenter
                id: greet
                target: ""
                duration: 600
                font.family: Theme.mono; font.pixelSize: 13; font.letterSpacing: 2
                color: Theme.muted
            }
        }

        SequentialAnimation {
            id: introAnim
            running: !intro.done
            PauseAnimation { duration: 80 }
            ScriptAction { script: Shell.playSound("login") }
            ParallelAnimation {
                NumberAnimation { target: mark; property: "trace"; from: 0; to: 1; duration: 550; easing.type: Easing.InOutCubic }
                NumberAnimation { target: mark; property: "rivenAngle"; from: -150; to: -60; duration: 650; easing.type: Easing.OutCubic }
            }
            ScriptAction { script: word.target = "R I V E N" }
            PauseAnimation { duration: 180 }
            ScriptAction { script: greet.target = (Shell.userFullName || Shell.userName) ? "welcome back, " + (Shell.userFullName || Shell.userName).toLowerCase() : "establishing riven" }
            PauseAnimation { duration: 450 }
            ScriptAction { script: Shell.markIntroPlayed() }
        }
        MouseArea { anchors.fill: parent; enabled: !intro.done; onClicked: Shell.markIntroPlayed() }   // skippable
    }
}
