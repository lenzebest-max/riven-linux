import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    title: qsTr("Power")
    subtitle: Stats.batteryPercent >= 0 ? qsTr("Battery %1% · %2").arg(Stats.batteryPercent).arg(Stats.batteryState) : qsTr("Mains powered")

    Card {
        title: qsTr("Power profile")
        Column {
            width: parent.width
            spacing: 10
            Flow {
                visible: Power.profiles.length > 0
                width: parent.width
                spacing: 10
                Repeater {
                    model: Power.profiles
                    delegate: Rectangle {
                        required property string modelData
                        readonly property bool sel: Power.profile === modelData
                        width: 190; height: 80; radius: Theme.radiusCard
                        color: sel ? Theme.accentSoft : (pma.containsMouse ? Theme.raised2 : Theme.surface)
                        border.width: sel ? 2 : 1; border.color: sel ? Theme.accentText : pma.containsMouse ? Theme.lineStrong : Theme.line
                        Behavior on color { ColorAnimation { duration: Theme.fast } }
                        CheckMark { radio: true; checked: parent.sel; hovered: pma.containsMouse; size: 16; anchors { right: parent.right; top: parent.top; margins: 12 } }
                        Column {
                            x: 16; anchors.verticalCenter: parent.verticalCenter
                            width: parent.width - 16 - 36
                            spacing: 4
                            Text { width: parent.width; elide: Text.ElideRight
                                   text: modelData === "power-saver" ? qsTr("Power saver") : modelData === "balanced" ? qsTr("Balanced") : qsTr("Performance")
                                   font.family: Theme.display; font.pixelSize: 16; color: Theme.primary }
                            Text { width: parent.width; elide: Text.ElideRight
                                   text: modelData === "power-saver" ? qsTr("Longest battery life") : modelData === "balanced" ? qsTr("Everyday default") : qsTr("Games and heavy work")
                                   font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }
                        }
                        MouseArea { id: pma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Power.setProfile(modelData) }
                    }
                }
            }
            Text { visible: Power.profiles.length === 0; text: qsTr("Power profiles aren't available on this computer."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
        }
    }
    Card {
        title: qsTr("Screen")
        visible: Power.brightness >= 0
        Column {
            width: parent.width
            SettingRow { icon: "display-brightness"; label: qsTr("Brightness"); description: Power.brightness + "%"
                RivenSlider { width: 220; from: 1; to: 100; value: Power.brightness; onMoved: (v) => Power.setBrightness(v) } }
        }
    }
    Card {
        title: qsTr("Session")
        Flow {
            width: parent.width
            spacing: 10
            PillButton { text: qsTr("Lock"); icon: "system-lock-screen"; onClicked: Power.lock() }
            PillButton { text: qsTr("Sleep"); icon: "system-suspend"; enabled: Power.canSuspend; onClicked: Power.suspend() }
            PillButton { text: qsTr("Restart"); icon: "system-reboot"; onClicked: confirm.ask("reboot") }
            PillButton { text: qsTr("Shut down"); icon: "system-shutdown"; danger: true; onClicked: confirm.ask("off") }
        }
    }
    Card {
        id: confirm
        visible: action.length > 0
        property string action: ""
        function ask(a) { action = a }
        Flow {
            width: parent.width
            spacing: 12
            Text { width: Math.min(implicitWidth, parent.width); height: Math.max(32, implicitHeight); wrapMode: Text.Wrap
                   verticalAlignment: Text.AlignVCenter; text: confirm.action === "off" ? qsTr("Shut down now? Unsaved work will be lost.") : qsTr("Restart now? Unsaved work will be lost.")
                   font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
            PillButton { text: qsTr("Yes"); danger: true; onClicked: confirm.action === "off" ? Power.powerOff() : Power.reboot() }
            PillButton { text: qsTr("Cancel"); onClicked: confirm.action = "" }
        }
    }
}
