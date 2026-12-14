import QtQuick
import QtQuick.Window
import Riven.Core
import Riven.UI

// On-screen display for volume (keys, scroll on the tray, quick settings) and screen brightness
// (keys, quick settings): one slim glass bar, icon + thin level line + the number. Pops in with
// a quick fade/scale, hides after 1.8 s. The level line moves with a transform (no re-layout).
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    color: "transparent"
    title: "RIVEN OSD"
    width: 248
    height: 48
    visible: shown || pill.opacity > 0
    property bool shown: false
    property int value: 0
    property bool muted: false
    property string kind: "volume"      // volume | brightness
    property int lastBrightness: -1

    function popOsd(kind, value, muted) {
        win.kind = kind; win.value = value; win.muted = muted
        win.shown = true
        hide.restart()
        Qt.callLater(() => { Shell.setInputRegion(win, []); Blur.setRegions(win, [{ x: 0, y: 0, width: win.width, height: win.height, radius: Theme.r(12) }], Theme.blur) })
    }
    Connections {
        target: Audio
        function onVolumeOsd(volume, muted) { win.popOsd("volume", volume, muted) }
    }
    // Brightness has no OSD signal of its own: show it when the level changes (not on the first read).
    Connections {
        target: Power
        function onChanged() {
            const b = Power.brightness
            if (b >= 0 && win.lastBrightness >= 0 && b !== win.lastBrightness) win.popOsd("brightness", b, false)
            win.lastBrightness = b
        }
    }
    Component.onCompleted: lastBrightness = Power.brightness
    Timer { id: hide; interval: 1800; onTriggered: win.shown = false }

    Glass {
        id: pill
        anchors.fill: parent
        radius: Theme.r(12)
        elevation: 2
        tint: Theme.raised
        highlight: false
        border: Theme.lineStrong
        alpha: Theme.blur ? -1 : 1
        opacity: win.shown ? 1 : 0
        scale: win.shown ? 1 : 0.96
        Behavior on opacity { NumberAnimation { duration: win.shown ? Theme.fast : Theme.base; easing.type: Easing.OutCubic } }
        Behavior on scale { NumberAnimation { duration: Theme.base; easing.type: Easing.OutCubic } }

        LineIcon {
            id: ico
            x: 16; anchors.verticalCenter: parent.verticalCenter
            size: 18
            name: win.kind === "brightness" ? "sun" : (win.muted || win.value === 0 ? "mute" : "volume")
            color: win.muted ? Theme.muted : Theme.primary
        }
        Item {
            id: level
            anchors { left: ico.right; leftMargin: 14; right: num.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
            height: 4
            Rectangle { anchors.fill: parent; radius: Theme.r(2); color: Theme.raised2 }
            Rectangle {
                width: parent.width; height: parent.height; radius: Theme.r(2)
                color: win.muted ? Theme.muted : Theme.accent
                transform: Scale {
                    origin.x: 0
                    xScale: Math.max(0, Math.min(1, win.value / 100))
                    Behavior on xScale { NumberAnimation { duration: Theme.fast; easing.type: Easing.OutCubic } }
                }
            }
        }
        Text {
            id: num
            anchors { right: parent.right; rightMargin: 16; verticalCenter: parent.verticalCenter }
            width: 26
            horizontalAlignment: Text.AlignRight
            text: win.value
            font.family: Theme.mono; font.pixelSize: 12
            color: win.muted ? Theme.muted : Theme.primary
        }
    }
}
