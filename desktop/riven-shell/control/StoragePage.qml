import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    title: qsTr("Storage")
    subtitle: qsTr("Your drives and how full they are.")
    Component.onCompleted: Storage.refresh()

    function bytes(b) { return Stats.formatBytes(b) }

    Card {
        title: qsTr("Mounted volumes")
        Column {
            width: parent.width
            spacing: 14
            Repeater {
                model: Storage.mounts
                delegate: Item {
                    required property var modelData
                    width: parent.width; height: 52
                    readonly property real used: (modelData.total - modelData.free) / Math.max(1, modelData.total)
                    Text { width: parent.width - freeText.width - 16; elide: Text.ElideMiddle
                           text: modelData.path + "  ·  " + modelData.fstype + (modelData.readOnly ? "  ·  " + qsTr("read-only") : "")
                           font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                    Text { id: freeText; anchors.right: parent.right; text: qsTr("%1 free of %2").arg(bytes(modelData.free)).arg(bytes(modelData.total))
                           font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
                    Rectangle {
                        y: 26; width: parent.width; height: 8; radius: Theme.r(4); color: Theme.graphite
                        Rectangle { width: parent.width * parent.parent.used; height: parent.height; radius: Theme.r(4)
                                    color: parent.parent.used > 0.9 ? Theme.danger : parent.parent.used > 0.75 ? Theme.warn : Theme.accent }
                    }
                    Text { y: 38; width: parent.width; elide: Text.ElideRight; text: modelData.device; font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
                    MouseArea { anchors.fill: parent; onDoubleClicked: Storage.openInFiles(modelData.path) }
                }
            }
        }
    }
    Repeater {
        model: Storage.disks
        delegate: Card {
            required property var modelData
            title: modelData.name + (modelData.model ? " · " + modelData.model : "")
            Column {
                width: parent.width
                SettingRow { icon: modelData.removable ? "drive-removable-media" : "drive-harddisk"; label: bytes(modelData.size)
                             description: [modelData.transport ? modelData.transport.toUpperCase() : "", modelData.removable ? qsTr("removable") : "", modelData.type].filter(s => s).join(" · ") }
                Repeater {
                    model: modelData.partitions
                    delegate: SettingRow {
                        required property var modelData
                        label: modelData.name + (modelData.label ? "  “" + modelData.label + "”" : "")
                        description: [bytes(modelData.size), modelData.fstype, modelData.mountpoint].filter(s => s).join(" · ")
                    }
                }
            }
        }
    }
}
