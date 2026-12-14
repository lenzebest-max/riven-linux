import QtQuick
import Riven.Core
import Riven.UI

// Backup & recovery: Btrfs system snapshots (snapper) and rollback (D-021).
// Every action runs the real tool; administrator actions ask for the password.
RivenPage {
    id: page
    title: qsTr("Backup & recovery")
    subtitle: Recovery.available ? qsTr("Snapshots of the system. Your own files are never touched.")
                                 : qsTr("System snapshots")
    property int confirmRestore: -1
    property int confirmDelete: -1
    property string confirmSaved: ""   // "undo:<name>" or "forget:<name>" awaiting the second click
    Component.onCompleted: Recovery.refresh()

    // Booted into a snapshot
    Rectangle {
        visible: Recovery.bootedSnapshot >= 0
        width: parent.width; height: bootedCol.implicitHeight + 32; radius: Theme.radiusCard
        color: Theme.alpha(Theme.warn, 0.12); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.5)
        Column {
            id: bootedCol
            x: 20; y: 16; width: parent.width - 40; spacing: 10
            Text { width: parent.width; wrapMode: Text.Wrap; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold
                   text: qsTr("You're running snapshot %1. Changes are lost at restart.").arg(Recovery.bootedSnapshot) }
            Row { spacing: 10
                PillButton { text: qsTr("Keep this snapshot"); primary: true; enabled: !Recovery.busy; onClicked: page.confirmRestore = Recovery.bootedSnapshot } }
        }
    }

    // Not available (live session, ext4/xfs install)
    Card {
        visible: !Recovery.available
        title: qsTr("Snapshots")
        Text {
            width: parent.width; wrapMode: Text.Wrap
            font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
            text: Recovery.filesystem === "btrfs"
                  ? qsTr("Snapshots are not set up on this system.")
                  : qsTr("Snapshots need RIVEN installed on Btrfs (the installer's default). This system uses %1.")
                    .arg(Recovery.filesystem === "overlay" ? qsTr("the live medium") : (Recovery.filesystem || qsTr("another filesystem")))
        }
    }

    // Status message
    Text {
        visible: Recovery.message.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Recovery.message
        font.family: Theme.ui; font.pixelSize: 13
        color: Recovery.messageIsError ? Theme.warn : Theme.ok
    }
    PillButton {
        visible: Recovery.restartNeeded
        text: qsTr("Restart now"); primary: true
        onClicked: Recovery.reboot()
    }

    // Restore confirmation
    Card {
        visible: page.confirmRestore > 0
        title: qsTr("Restore snapshot %1?").arg(page.confirmRestore)
        Column {
            width: parent.width; spacing: 12
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                   text: qsTr("After a restart, programs and settings go back to that snapshot. Your home folder stays as it is, and you can undo this.") }
            Row { spacing: 10
                PillButton { text: qsTr("Restore"); danger: true; enabled: !Recovery.busy
                             onClicked: { Recovery.restore(page.confirmRestore); page.confirmRestore = -1 } }
                PillButton { text: qsTr("Cancel"); onClicked: page.confirmRestore = -1 } }
        }
    }

    // Create
    Card {
        visible: Recovery.available
        title: qsTr("New snapshot")
        Flow {
            width: parent.width
            spacing: 10
            Rectangle {
                width: Math.min(320, parent.width); height: 32; radius: Theme.radiusControl
                color: Theme.voidc; border.width: 1; border.color: desc.activeFocus ? Theme.accentText : Theme.lineStrong
                TextInput { id: desc; anchors { fill: parent; leftMargin: 12; rightMargin: 12 } clip: true; verticalAlignment: TextInput.AlignVCenter
                    font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary; maximumLength: 100
                    Text { visible: !desc.text; height: parent.height; verticalAlignment: Text.AlignVCenter; text: qsTr("Name, e.g. Before new drivers"); font: desc.font; color: Theme.muted } }
            }
            PillButton { text: Recovery.busy ? qsTr("Working…") : qsTr("Create snapshot"); primary: true; enabled: !Recovery.busy
                         onClicked: { Recovery.create(desc.text); desc.text = "" } }
        }
    }

    // List
    Card {
        visible: Recovery.available
        title: qsTr("Snapshots") + "  ·  " + Recovery.snapshots.length
        Column {
            width: parent.width
            Repeater {
                model: Recovery.snapshots
                delegate: SettingRow {
                    required property var modelData
                    icon: modelData.important ? "starred" : (modelData.type === "pre" ? "go-previous" : modelData.type === "post" ? "go-next" : "document-save")
                    label: "#" + modelData.number + "  ·  " + (modelData.description || qsTr("(no description)"))
                                   + (modelData.type === "pre" ? "  ·  " + qsTr("before update") : modelData.type === "post" ? "  ·  " + qsTr("after update") : "")
                    description: modelData.date + (modelData.important ? "  ·  " + qsTr("kept longer") : "")
                    Row {
                        spacing: 6
                        PillButton { text: qsTr("Restore…"); enabled: !Recovery.busy; onClicked: page.confirmRestore = modelData.number }
                        PillButton { visible: page.confirmDelete !== modelData.number; text: qsTr("Delete"); enabled: !Recovery.busy
                                     onClicked: page.confirmDelete = modelData.number }
                        PillButton { visible: page.confirmDelete === modelData.number; text: qsTr("Really delete"); danger: true
                                     onClicked: { Recovery.remove(modelData.number); page.confirmDelete = -1 } }
                    }
                }
            }
            Text { visible: Recovery.snapshots.length === 0; text: qsTr("No snapshots yet."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
        }
    }

    // Settings
    Card {
        visible: Recovery.available
        title: qsTr("Automatic snapshots")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Around updates")
                description: qsTr("Before and after every install or update.")
                SwitchControl { checked: Recovery.aptSnapshots; enabled: !Recovery.busy; onToggled: Recovery.setAptSnapshots(!Recovery.aptSnapshots) }
            }
            SettingRow {
                label: qsTr("Snapshots to keep")
                description: qsTr("Older ones are removed. Important ones stay longer.")
                Row { spacing: 6
                    Repeater { model: [5, 10, 20]
                        delegate: PillButton { required property int modelData; text: modelData; selected: Recovery.limit === modelData
                                               enabled: !Recovery.busy; onClicked: Recovery.setLimit(modelData) } } }
            }
        }
    }

    // Undo a restore
    Card {
        visible: Recovery.available
        title: qsTr("Undo a restore")
        Column {
            width: parent.width; spacing: 8
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                   text: qsTr("Each restore keeps the system it replaced.") }
            PillButton { text: qsTr("Show saved systems"); enabled: !Recovery.busy; onClicked: Recovery.loadSavedSystems() }
            Repeater {
                model: Recovery.savedSystems
                delegate: SettingRow {
                    required property string modelData
                    label: modelData.replace("@.riven-before-restore-", qsTr("Before restore of "))
                    Row { spacing: 6
                        // Both take two clicks: switching back replaces the running system at the
                        // next start; deleting a saved system cannot be undone.
                        PillButton { text: page.confirmSaved === "undo:" + modelData ? qsTr("Really switch back") : qsTr("Switch back")
                                     primary: page.confirmSaved === "undo:" + modelData; enabled: !Recovery.busy
                                     onClicked: { if (page.confirmSaved !== "undo:" + modelData) { page.confirmSaved = "undo:" + modelData; return }
                                                  page.confirmSaved = ""; Recovery.undo(modelData) } }
                        PillButton { text: page.confirmSaved === "forget:" + modelData ? qsTr("Really delete") : qsTr("Delete")
                                     danger: true; enabled: !Recovery.busy
                                     onClicked: { if (page.confirmSaved !== "forget:" + modelData) { page.confirmSaved = "forget:" + modelData; return }
                                                  page.confirmSaved = ""; Recovery.forget(modelData) } } }
                }
            }
        }
    }
}
