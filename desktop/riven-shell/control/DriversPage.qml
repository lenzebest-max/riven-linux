import QtQuick
import Riven.Core
import Riven.UI

// Driver Manager: graphics, Wi-Fi and firmware packages this hardware wants (NVIDIA, Broadcom, Intel
// Wi-Fi, Realtek, microcode…). Back end: riven-system drivers / drivers-install.
RivenPage {
    id: page
    title: qsTr("Driver Manager")
    subtitle: qsTr("Extra drivers for graphics, Wi-Fi and the processor. Installing one needs a restart.")
    readonly property var devs: (System.data.drivers || {}).devices || []
    readonly property var missing: devs.filter(d => !d.installed)
    Component.onCompleted: System.scanDrivers()

    HeroCard {
        title: System.busy === "drivers" ? qsTr("Looking at your hardware…") : System.busy === "drivers-install" ? (System.stage || qsTr("Installing…"))
               : page.missing.length ? (page.missing.length === 1 ? qsTr("1 driver to install") : qsTr("%1 drivers to install").arg(page.missing.length)) : qsTr("All drivers are in place")
        detail: System.message
        detailColor: System.messageIsError ? Theme.warn : Theme.silver
        actions: PillButton {
            visible: page.missing.length > 0; text: qsTr("Install all"); primary: true; enabled: System.busy === ""
            onClicked: System.installDrivers(page.missing.map(d => d.package))
        }
    }

    Card {
        visible: page.devs.length > 0
        title: qsTr("Your hardware")
        Column {
            width: parent.width
            Repeater {
                model: page.devs
                SettingRow {
                    required property var modelData
                    label: modelData.what
                    description: modelData.device + " · " + modelData.package + (modelData.inUse ? " · " + qsTr("using %1").arg(modelData.inUse) : "")
                    icon: modelData.what.indexOf("graphics") >= 0 ? "video-display" : modelData.what.indexOf("Wi-Fi") >= 0 ? "network-wireless" : "cpu"
                    Row { spacing: 8
                        Text { visible: modelData.installed; text: qsTr("Installed"); color: Theme.ok; font.family: Theme.ui; font.pixelSize: 12; anchors.verticalCenter: parent.verticalCenter }
                        PillButton { visible: !modelData.installed; text: qsTr("Install"); enabled: System.busy === ""; onClicked: System.installDrivers([modelData.package]) } }
                }
            }
        }
    }
}
