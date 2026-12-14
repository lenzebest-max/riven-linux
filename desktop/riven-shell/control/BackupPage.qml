import QtQuick
import Riven.Core
import Riven.UI

// Backup to a drive: your home folder copied to a USB or external drive. Every backup is a complete,
// dated folder you can open in Files; unchanged files are shared between backups, so they stay small.
// The last 10 are kept. Back end: riven-system backup-*. System snapshots: Backup & recovery.
RivenPage {
    id: page
    title: qsTr("Backup to a drive")
    subtitle: qsTr("Copies your files to a USB or external drive. Each backup is a normal folder.")
    readonly property var b: System.data.backup || ({})
    Component.onCompleted: System.backupStatus()

    HeroCard {
        title: System.busy === "backup" ? (System.stage || qsTr("Working…"))
               : !page.b.label ? qsTr("Choose a backup drive")
               : page.b.last ? qsTr("Last backup %1").arg(Qt.formatDateTime(new Date(page.b.last * 1000), "d MMM, HH:mm"))
               : qsTr("No backup yet")
        detail: System.message || (page.b.label ? (page.b.connected ? qsTr("%1 is plugged in").arg(page.b.label) : qsTr("Plug in %1 to back up").arg(page.b.label)) : "")
        detailColor: System.messageIsError ? Theme.warn : Theme.silver
        actions: PillButton {
            visible: !!page.b.label; text: qsTr("Back up now"); primary: true; icon: "document-save"
            enabled: System.busy === "" && !!page.b.connected; onClicked: System.backupRun()
        }
    }

    Card {
        title: qsTr("Drives")
        Column {
            width: parent.width
            Text { visible: (page.b.drives || []).length === 0; width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                   text: qsTr("Plug in a drive, open it once in Files, then press Look again.") }
            Repeater {
                model: page.b.drives || []
                SettingRow {
                    required property var modelData
                    label: modelData.label + (modelData.label === page.b.label ? " · " + qsTr("in use") : "")
                    description: qsTr("%1 GB free of %2 GB").arg((modelData.free / 1073741824).toFixed(0)).arg((modelData.total / 1073741824).toFixed(0))
                                 + (modelData.hasBackups ? " · " + qsTr("has backups") : "")
                    icon: "drive-removable-media"
                    Row { spacing: 8
                        PillButton { visible: modelData.hasBackups; text: qsTr("Open"); onClicked: Qt.openUrlExternally("file://" + modelData.mount + "/RIVEN Backups") }
                        PillButton { visible: modelData.label !== page.b.label; text: qsTr("Use"); enabled: System.busy === ""; onClicked: System.backupSet(modelData.label) } }
                }
            }
            Item { width: 1; height: 10 }
            PillButton { text: qsTr("Look again"); enabled: System.busy === ""; onClicked: System.backupStatus() }
        }
    }

    Card {
        visible: !!page.b.label
        title: qsTr("Automatic")
        SettingRow {
            width: parent.width
            label: qsTr("Back up every day at 8 pm")
            description: qsTr("When the drive is plugged in. Missed days catch up later.")
            icon: "chronometer"
            SwitchControl { checked: !!page.b.scheduled; enabled: System.busy === ""; onToggled: System.backupSchedule(!checked) }
        }
    }
}
