import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    id: page
    title: qsTr("Startup & services")
    subtitle: qsTr("Apps that start when you sign in, and background services.")
    property string filter: ""
    property string confirmStop: ""
    readonly property var essential: ["dbus.service", "dbus-broker.service", "sddm.service", "display-manager.service",
        "polkit.service", "systemd-logind.service", "systemd-journald.service", "systemd-udevd.service",
        "systemd-tmpfiles-setup.service", "systemd-remount-fs.service", "user-runtime-dir@1000.service"]
    Component.onCompleted: Services.refresh()

    Text { visible: Services.lastError.length > 0; width: parent.width; wrapMode: Text.Wrap; text: Services.lastError
           font.family: Theme.mono; font.pixelSize: 12; color: Theme.warn }

    Card {
        title: qsTr("Startup apps")
        Column {
            width: parent.width
            Repeater {
                model: Services.autostart
                delegate: SettingRow {
                    required property var modelData
                    label: modelData.name
                    description: modelData.file
                    SwitchControl { checked: modelData.enabled; onToggled: Services.setAutostart(modelData.file, !modelData.enabled) }
                }
            }
            Text { visible: Services.autostart.length === 0; text: qsTr("Nothing starts automatically."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
        }
    }

    Card {
        title: qsTr("Your services")
        Column {
            width: parent.width
            Text { visible: !Services.user.some(u => u.load === "loaded"); width: parent.width; elide: Text.ElideRight
                   text: qsTr("None running."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
            Repeater {
                model: Services.user.filter(u => u.load === "loaded")
                delegate: SettingRow {
                    required property var modelData
                    label: modelData.unit
                    description: modelData.description + " · " + modelData.active + " (" + modelData.sub + ")"
                    Row {
                        spacing: 6
                        PillButton { text: modelData.active === "active" ? qsTr("Stop") : qsTr("Start")
                                     onClicked: Services.control(modelData.unit, modelData.active === "active" ? "stop" : "start", true) }
                        PillButton { text: qsTr("Restart"); visible: modelData.active === "active"; onClicked: Services.control(modelData.unit, "restart", true) }
                    }
                }
            }
        }
    }

    Card {
        title: qsTr("System services")
        Column {
            width: parent.width
            spacing: 8
            Rectangle {
                width: Math.min(300, parent.width); height: 32; radius: Theme.radiusControl
                color: Theme.voidc; border.width: 1; border.color: sf.activeFocus ? Theme.accentText : Theme.lineStrong
                TextInput { id: sf; anchors { fill: parent; leftMargin: 12; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter
                    font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                    Text { visible: !sf.text; height: parent.height; verticalAlignment: Text.AlignVCenter; text: qsTr("Filter services"); font: sf.font; color: Theme.muted } }
            }
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: qsTr("Changing a system service asks for your password.") }
            Repeater {
                model: Services.system.filter(u => u.load === "loaded" && (!sf.text || u.unit.indexOf(sf.text) >= 0 || u.description.toLowerCase().indexOf(sf.text.toLowerCase()) >= 0))
                delegate: SettingRow {
                    required property var modelData
                    label: modelData.unit
                    description: modelData.description
                    Row {
                        spacing: 10
                        Rectangle { anchors.verticalCenter: parent.verticalCenter; width: 8; height: 8; radius: Theme.r(4)
                                    color: modelData.sub === "running" ? Theme.ok : modelData.active === "failed" ? Theme.danger : Theme.graphite }
                        Text { anchors.verticalCenter: parent.verticalCenter; width: 70; elide: Text.ElideRight; text: modelData.sub; font.family: Theme.mono; font.pixelSize: 11; color: Theme.silver }
                        // Services the session itself runs on cannot be stopped from here
                        // (stopping one ends the session or locks the machine up).
                        Text { visible: page.essential.indexOf(modelData.unit) >= 0; anchors.verticalCenter: parent.verticalCenter
                               text: qsTr("Essential"); font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                        // Stopping takes two clicks: "Stop", then "Really stop".
                        PillButton { visible: page.essential.indexOf(modelData.unit) < 0
                                     text: modelData.active !== "active" ? qsTr("Start") : page.confirmStop === modelData.unit ? qsTr("Really stop") : qsTr("Stop")
                                     danger: page.confirmStop === modelData.unit
                                     onClicked: {
                                         if (modelData.active === "active" && page.confirmStop !== modelData.unit) { page.confirmStop = modelData.unit; return }
                                         page.confirmStop = ""
                                         Services.control(modelData.unit, modelData.active === "active" ? "stop" : "start", false)
                                     } }
                    }
                }
            }
        }
    }
}
