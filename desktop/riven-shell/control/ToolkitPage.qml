import QtQuick
import Riven.Core
import Riven.UI

// Security Toolkit: professional security tools in groups, installed from the official
// Debian archive on request (riven-tools; only listed packages can be installed).
RivenPage {
    id: page
    title: qsTr("Security toolkit")
    subtitle: qsTr("Professional security tools, installed from Debian when you ask.")
    Component.onCompleted: Security.refreshToolkit()

    HeroCard {
        title: qsTr("Cyber Lab")
        detail: qsTr("Learn hacking legally: guided missions on practice targets that run only on this computer.")
        badgeSize: 56
        badge: Rectangle {
            width: 56; height: 56; radius: Theme.r(10); color: Theme.accentSoft
            RivenMark { anchors.centerIn: parent; width: 36; height: 36 }
        }
        actions: PillButton {
            text: qsTr("Open Cyber Lab"); primary: true
            onClicked: if (!Apps.launch("org.riven.cyberlab.desktop")) { Apps.reload(); Apps.launch("org.riven.cyberlab.desktop") }
        }
    }

    Rectangle {
        width: parent.width; height: warnText.implicitHeight + 28; radius: Theme.radiusCard
        color: Theme.alpha(Theme.warn, 0.1); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.45)
        Row {
            x: 18; y: 14; spacing: 12; width: parent.width - 36
            Glyph { name: "dialog-warning"; size: 18 }
            Text {
                id: warnText
                width: parent.width - 30; wrapMode: Text.Wrap
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                text: qsTr("Only test computers and networks you own or have written permission to test. Anything else is illegal in most countries.")
            }
        }
    }

    Text {
        visible: Security.message.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Security.message; font.family: Theme.ui; font.pixelSize: 13
        color: Security.messageIsError ? Theme.warn : Theme.ok
    }

    Text {
        visible: Security.toolkit.length === 0
        text: qsTr("The toolkit isn't installed.")
        font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
    }

    Repeater {
        model: Security.toolkit
        delegate: Card {
            id: groupCard
            required property var modelData
            readonly property var g: modelData
            readonly property bool busy: Security.toolsBusy === g.id
            readonly property bool all: g.installedCount === g.tools.length
            title: g.name + "  ·  " + g.installedCount + "/" + g.tools.length
            Column {
                width: parent.width; spacing: 4
                Row {
                    width: parent.width; spacing: 10; bottomPadding: 6
                    Text { width: parent.width - actions.width - 10; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; text: groupCard.g.description; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                    Row {
                        id: actions; spacing: 8
                        PillButton { visible: !groupCard.all; primary: true; enabled: Security.toolsBusy === ""
                                     text: groupCard.busy ? qsTr("Installing…") : (groupCard.g.installedCount ? qsTr("Install rest") : qsTr("Install all"))
                                     onClicked: Security.installTools(groupCard.g.id) }
                        PillButton { visible: groupCard.g.installedCount > 0; enabled: Security.toolsBusy === ""; text: qsTr("Remove"); onClicked: Security.removeTools(groupCard.g.id) }
                    }
                }
                Repeater {
                    model: groupCard.g.tools
                    delegate: SettingRow {
                        required property var modelData
                        label: modelData.name
                        description: modelData.desc + "  ·  " + modelData.pkg
                        icon: modelData.installed ? "dialog-ok-apply" : "package-x-generic"
                        Row { spacing: 8
                            PillButton { visible: modelData.installed; text: modelData.gui ? qsTr("Open") : qsTr("Open")
                                         onClicked: Security.launchTool(modelData.cli || "", modelData.gui || "") }
                            PillButton { visible: !modelData.installed; enabled: Security.toolsBusy === ""; text: qsTr("Install")
                                         onClicked: Security.installTools(modelData.pkg) } }
                    }
                }
            }
        }
    }
}
