import QtQuick
import QtQuick.Dialogs
import Riven.Core
import Riven.UI

RivenPage {
    id: page
    title: qsTr("Network")
    subtitle: !Network.available ? qsTr("Networking is off (NetworkManager isn't running).")
              : Network.primaryName ? qsTr("Connected to %1").arg(Network.primaryName) : qsTr("Not connected")
    property string pending: ""
    Component.onCompleted: { Network.scan(); System.vpnList() }

    Card {
        title: qsTr("Wi-Fi")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Wi-Fi")
                description: Network.wifiHardware ? (Network.wifiEnabled ? qsTr("On") : qsTr("Off")) : qsTr("No Wi-Fi adapter found")
                Row {
                    spacing: 10
                    PillButton { text: Network.scanning ? qsTr("Scanning…") : qsTr("Scan"); visible: Network.wifiEnabled; enabled: !Network.scanning; onClicked: Network.scan() }
                    SwitchControl { enabled: Network.wifiHardware; checked: Network.wifiEnabled; onToggled: Network.setWifiEnabled(!Network.wifiEnabled) }
                }
            }
            Repeater {
                model: Network.wifiEnabled ? Network.wifiNetworks : []
                delegate: Item {
                    id: net
                    required property var modelData
                    width: parent.width
                    height: netRow.height + (page.pending === modelData.ssid ? 48 : 0)
                    SettingRow {
                        id: netRow
                        width: parent.width
                        icon: modelData.signal > 75 ? "network-wireless-signal-excellent" : modelData.signal > 50 ? "network-wireless-signal-good" : modelData.signal > 25 ? "network-wireless-signal-ok" : "network-wireless-signal-weak"
                        label: modelData.ssid
                        description: (modelData.inUse ? qsTr("Connected") + " · " : modelData.saved ? qsTr("Saved") + " · " : "")
                                     + (modelData.security || qsTr("Open network")) + " · " + modelData.signal + "%"
                        Row {
                            spacing: 10
                            // A saved network joins with its saved password; if that fails the password field opens.
                            PillButton {
                                text: modelData.inUse ? qsTr("Disconnect") : qsTr("Connect")
                                selected: modelData.inUse
                                onClicked: {
                                    if (modelData.inUse) Network.disconnectWifi(modelData.ssid)
                                    else if (modelData.saved || !modelData.security) Network.connectWifi(modelData.ssid, "")
                                    else page.pending = modelData.ssid
                                }
                            }
                            PillButton { visible: modelData.saved; text: qsTr("Forget"); onClicked: { if (page.pending === modelData.ssid) page.pending = ""; Network.forgetWifi(modelData.ssid) } }
                        }
                    }
                    Row {
                        visible: page.pending === modelData.ssid
                        y: netRow.height + 8; x: netRow.textX
                        spacing: 10
                        Rectangle {
                            width: Math.min(260, net.width - netRow.textX - 170); height: 32; radius: Theme.radiusControl
                            color: Theme.voidc; border.width: 1; border.color: pw.activeFocus ? Theme.accentText : Theme.lineStrong
                            Text { id: pwShow; property bool on: false
                                anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                text: on ? qsTr("Hide") : qsTr("Show"); font.family: Theme.ui; font.pixelSize: 11
                                color: pwShowMa.containsMouse ? Theme.accentText : Theme.muted
                                MouseArea { id: pwShowMa; anchors.fill: parent; anchors.margins: -6; hoverEnabled: true
                                            onClicked: { pwShow.on = !pwShow.on; pw.forceActiveFocus() } } }
                            TextInput { id: pw; anchors { left: parent.left; right: pwShow.left; top: parent.top; bottom: parent.bottom; leftMargin: 12; rightMargin: 8 }
                                verticalAlignment: TextInput.AlignVCenter
                                echoMode: pwShow.on ? TextInput.Normal : TextInput.Password; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                                Component.onCompleted: if (visible) forceActiveFocus()
                                Text { visible: !pw.text; anchors.verticalCenter: parent.verticalCenter; font: pw.font; color: Theme.muted
                                       text: net.modelData.saved ? qsTr("New password") : qsTr("Password") }
                                Keys.onReturnPressed: { page.pending = net.modelData.ssid; Network.connectWifi(net.modelData.ssid, text) } }
                        }
                        PillButton { text: qsTr("Join"); primary: true; onClicked: { page.pending = net.modelData.ssid; Network.connectWifi(net.modelData.ssid, pw.text) } }
                        PillButton { text: qsTr("Cancel"); onClicked: page.pending = "" }
                    }
                }
            }
            Text {
                id: result
                visible: text.length > 0
                width: parent.width; wrapMode: Text.Wrap; topPadding: 8
                font.family: Theme.ui; font.pixelSize: 12
                Connections { target: Network
                    function onConnectStarted(ssid) { page.pending = ssid; result.color = Theme.muted; result.text = qsTr("Connecting to %1…").arg(ssid) }
                    function onConnectResult(ssid, ok, message) {
                        result.color = ok ? Theme.ok : Theme.warn
                        result.text = ok ? qsTr("Connected to %1.").arg(ssid) : qsTr("Could not connect to %1: %2").arg(ssid).arg(message)
                        if (ok) page.pending = ""
                    }
                    function onForgetResult(name, ok, message) {
                        result.color = ok ? Theme.ok : Theme.warn
                        result.text = ok ? message : qsTr("Could not forget %1: %2").arg(name).arg(message)
                    } }
            }
        }
    }

    // Saved networks: RIVEN saves them for every account and joins them by itself after a restart.
    Card {
        title: qsTr("Saved networks")
        visible: Network.savedWifi.length > 0
        Column {
            width: parent.width
            Repeater {
                model: Network.savedWifi
                delegate: SettingRow {
                    required property var modelData
                    icon: "network-wireless"
                    label: modelData.name
                    description: modelData.active ? qsTr("Connected")
                                 : modelData.autoconnect ? qsTr("Joins automatically when in range") : qsTr("Joined only when you choose it")
                    PillButton { text: qsTr("Forget"); onClicked: Network.forgetWifi(modelData.name) }
                }
            }
        }
    }

    Card {
        title: qsTr("Adapters")
        visible: Network.devices.length > 0
        Column {
            width: parent.width
            Repeater {
                model: Network.devices
                delegate: SettingRow {
                    required property var modelData
                    icon: modelData.type === "wifi" ? "network-wireless" : modelData.type === "ethernet" ? "network-wired" : "network-card"
                    label: modelData.device + "  ·  " + modelData.type
                    description: modelData.connection ? qsTr("%1 · %2").arg(modelData.state).arg(modelData.connection) : modelData.state
                    PillButton { visible: modelData.state === "connected"; text: qsTr("Disconnect"); onClicked: Network.disconnectDevice(modelData.device) }
                }
            }
        }
    }

    // NetworkManager VPNs; only shown when the RIVEN VPN back end (card below) is missing.
    Card {
        title: qsTr("VPN")
        visible: !System.data.vpn && Network.vpns.length > 0
        Column {
            width: parent.width
            Repeater {
                model: Network.vpns
                delegate: SettingRow {
                    required property var modelData
                    icon: "network-vpn"
                    label: modelData.name
                    description: modelData.type === "wireguard" ? "WireGuard" : "VPN"
                    SwitchControl { checked: modelData.active; onToggled: Network.setVpn(modelData.name, !modelData.active) }
                }
            }
        }
    }

    Card {
        Column {
            width: parent.width
            SettingRow { icon: "airplane-mode"; label: qsTr("Airplane mode"); description: qsTr("Turns off Wi-Fi and Bluetooth.")
                SwitchControl { checked: Network.airplaneMode; onToggled: Network.setAirplaneMode(!Network.airplaneMode) } }
        }
    }

    // ---- VPN (B15): import a WireGuard or OpenVPN file from your provider, switch it on and off ----
    readonly property var vpn: System.data.vpn || ({})
    FileDialog {
        id: vpnFile
        title: qsTr("Choose the VPN file from your provider (.conf or .ovpn)")
        nameFilters: [qsTr("VPN files (*.conf *.ovpn)"), qsTr("All files (*)")]
        onAccepted: System.vpnImport(selectedFile.toString())
    }
    Card {
        title: qsTr("VPN")
        Column {
            width: parent.width
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted; bottomPadding: 4
                   text: qsTr("Add the .conf or .ovpn file from your VPN provider.") }
            Repeater {
                model: page.vpn.connections || []
                SettingRow {
                    required property var modelData
                    label: modelData.name; description: (modelData.type === "wireguard" ? "WireGuard" : "OpenVPN") + (modelData.active ? " · " + qsTr("connected") : "")
                    icon: modelData.active ? "network-vpn" : "network-vpn-disconnected"
                    SwitchControl { checked: !!modelData.active; enabled: System.busy === ""; onToggled: System.vpnSwitch(modelData.name, !checked) }
                }
            }
            Flow {
                width: parent.width
                spacing: 10; topPadding: 10
                PillButton { text: qsTr("Add VPN file…"); icon: "list-add"; enabled: System.busy === ""; onClicked: vpnFile.open() }
                Text { width: Math.min(implicitWidth, parent.width); height: Math.max(32, implicitHeight); wrapMode: Text.Wrap
                       verticalAlignment: Text.AlignVCenter; font.family: Theme.ui; font.pixelSize: 12
                       visible: System.message.length > 0 && System.busy === ""; text: System.message; color: System.messageIsError ? Theme.warn : Theme.ok }
            }
        }
    }
}
