import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    title: qsTr("Bluetooth")
    subtitle: Bluetooth.available ? (Bluetooth.powered ? qsTr("On") : qsTr("Off")) : qsTr("No Bluetooth adapter found")

    Card {
        Column {
            width: parent.width
            SettingRow {
                icon: "bluetooth"
                label: qsTr("Bluetooth")
                description: Bluetooth.available ? qsTr("BlueZ") : qsTr("Plug in an adapter or turn it on in the BIOS.")
                SwitchControl { enabled: Bluetooth.available; checked: Bluetooth.powered; onToggled: Bluetooth.setPowered(!Bluetooth.powered) }
            }
        }
    }
    Card {
        title: qsTr("Paired devices")
        visible: Bluetooth.available
        Column {
            width: parent.width
            Repeater {
                model: Bluetooth.devices
                delegate: SettingRow {
                    required property var modelData
                    icon: "bluetooth"
                    label: modelData.name
                    description: modelData.mac
                    Row {
                        spacing: 6
                        PillButton { text: qsTr("Connect"); enabled: Bluetooth.powered; onClicked: Bluetooth.connectDevice(modelData.mac, true) }
                        PillButton { text: qsTr("Disconnect"); enabled: Bluetooth.powered; onClicked: Bluetooth.connectDevice(modelData.mac, false) }
                    }
                }
            }
            Text {
                visible: Bluetooth.devices.length === 0
                width: parent.width; wrapMode: Text.Wrap
                text: qsTr("No paired devices yet. To pair one, run bluetoothctl in a terminal.")
                font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
            }
        }
    }
}
