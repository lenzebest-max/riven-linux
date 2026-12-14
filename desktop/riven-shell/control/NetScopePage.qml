import QtQuick
import Riven.Core
import Riven.UI

// NetScope: which program is talking to which server right now, and which ports on this computer are
// open to the network. Refreshes every 3 seconds while the page is open. Back end: riven-system netscope
// (reads `ss`; programs of other accounts and the system show as "system").
RivenPage {
    id: page
    title: qsTr("NetScope")
    subtitle: qsTr("Which apps talk to which servers, live. Nothing is looked up online.")
    readonly property var n: System.data.netscope || ({})
    Timer { interval: 3000; repeat: true; triggeredOnStart: true; running: page.visible; onTriggered: System.netscope() }

    Rectangle {
        width: parent.width; height: 96; radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
        Row {
            x: 24; anchors.verticalCenter: parent.verticalCenter; spacing: 36
            Repeater {
                model: [{ v: page.n.total || 0, t: qsTr("connections") }, { v: (page.n.apps || []).length, t: qsTr("apps online") },
                        { v: (page.n.listening || []).length, t: qsTr("open ports") }]
                Column { required property var modelData
                    Text { text: modelData.v; font.family: Theme.display; font.pixelSize: 32; color: Theme.primary }
                    Text { text: modelData.t; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver } }
            }
        }
        Rectangle { anchors { right: parent.right; rightMargin: 24; verticalCenter: parent.verticalCenter }
                    width: 8; height: 8; radius: Theme.r(4); color: Theme.ok
                    SequentialAnimation on opacity { loops: Animation.Infinite; running: page.visible
                        NumberAnimation { to: 0.25; duration: 900 } NumberAnimation { to: 1; duration: 900 } } }
    }

    Card {
        title: qsTr("Apps online")
        Column {
            width: parent.width; spacing: 4
            Text { visible: (page.n.apps || []).length === 0; text: qsTr("Nothing is connected right now."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
            Repeater {
                model: page.n.apps || []
                Column {
                    required property var modelData
                    width: parent.width; spacing: 2
                    SettingRow {
                        divider: false
                        label: modelData.app
                        description: (modelData.count === 1 ? qsTr("1 connection") : qsTr("%1 connections").arg(modelData.count)) + (modelData.internet ? " · " + qsTr("%1 internet").arg(modelData.internet) : "")
                                     + (modelData.local ? " · " + qsTr("%1 local").arg(modelData.local) : "")
                        icon: "network-connect"
                    }
                    Flow {
                        x: 34; width: parent.width - 34; spacing: 6; bottomPadding: 10
                        Repeater {
                            model: modelData.remotes
                            Rectangle {
                                required property var modelData
                                height: 24; width: Math.min(rt.implicitWidth + 16, parent.width); radius: Theme.r(8)
                                color: modelData.kind === "internet" ? Theme.raised2 : Theme.accentSoft
                                Text { id: rt; anchors.centerIn: parent; width: Math.min(implicitWidth, parent.width - 16); elide: Text.ElideRight; font.family: Theme.mono; font.pixelSize: 11; color: Theme.silver
                                       text: modelData.host + ":" + modelData.port + (modelData.what ? "  " + modelData.what : "") }
                            }
                        }
                    }
                }
            }
        }
    }

    Card {
        title: qsTr("Open ports")
        Column {
            width: parent.width
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: qsTr("Programs waiting for connections. The firewall blocks them unless you allow the port.") }
            Repeater {
                model: page.n.listening || []
                SettingRow {
                    required property var modelData
                    label: modelData.port + "/" + modelData.proto + " · " + modelData.app
                    description: modelData.address === "0.0.0.0" || modelData.address === "::" || modelData.address === "*" ? qsTr("Open to every network") : qsTr("Only on %1").arg(modelData.address)
                    icon: "network-server"
                }
            }
            Item { width: 1; height: 10 }
            PillButton { text: qsTr("Firewall rules"); onClicked: win.openPage("privacy") }
        }
    }
}
