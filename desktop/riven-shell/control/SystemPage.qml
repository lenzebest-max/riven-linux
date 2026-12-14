import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    title: qsTr("System")
    subtitle: Stats.osName

    Card {
        Row {
            width: parent.width
            spacing: width < 440 ? 12 : 22
            RivenMark { id: emblem; width: parent.width < 440 ? 44 : 72; height: width }
            Column {
                anchors.verticalCenter: parent.verticalCenter
                width: parent.width - emblem.width - parent.spacing
                spacing: 4
                Text { width: parent.width; elide: Text.ElideRight; text: Stats.hostname; font.family: Theme.display; font.pixelSize: parent.width < 300 ? 21 : 26; color: Theme.primary }
                Text { width: parent.width; elide: Text.ElideRight; text: Stats.osName; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                Text { width: parent.width; elide: Text.ElideRight
                       text: qsTr("Kernel %1 · up %2").arg(Stats.kernel).arg(Stats.formatDuration(Stats.uptimeSeconds))
                       font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
            }
        }
    }

    Grid {
        width: parent.width
        columns: width > 760 ? 3 : width >= 460 ? 2 : 1
        columnSpacing: 14; rowSpacing: 14
        readonly property real cw: (width - columnSpacing * (columns - 1)) / columns

        component Live: Rectangle {
            property string label: ""
            property string value: ""
            property string detail: ""
            property var history: []
            property real max: 100
            width: parent.cw; height: 150; radius: Theme.radiusCard
            color: Theme.raised; border.width: 1; border.color: Theme.line
            Text { x: 18; y: 16; width: parent.width - 36; elide: Text.ElideRight; text: parent.label; font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 2.5; color: Theme.muted }
            Text { x: 18; y: 34; width: parent.width - 36; elide: Text.ElideRight; text: parent.value; font.family: Theme.display; font.pixelSize: 28; color: Theme.primary; font.features: { "tnum": 1 } }
            Text { x: 18; y: 72; width: parent.width - 36; elide: Text.ElideRight; text: parent.detail; font.family: Theme.ui; font.pixelSize: 11; color: Theme.silver }
            Sparkline { x: 1; y: parent.height - 52; width: parent.width - 2; height: 50; values: parent.history; max: parent.max }
        }

        Live { label: "CPU"; value: Math.round(Stats.cpu) + "%"; detail: Stats.cpuModel + " · " + Stats.cpuThreads + " threads"
               + (Stats.cpuTemp >= 0 ? " · " + Math.round(Stats.cpuTemp) + " °C" : ""); history: Stats.cpuHistory }
        Live { label: "MEMORY"; value: Stats.memUsedGiB.toFixed(1) + " GiB"; detail: qsTr("of %1 GiB · swap %2 GiB").arg(Stats.memTotalGiB.toFixed(1)).arg(Stats.swapUsedGiB.toFixed(1)); history: Stats.memHistory }
        Live { label: "GPU"; value: Stats.gpu >= 0 ? Math.round(Stats.gpu) + "%" : qsTr("n/a"); detail: Stats.gpuModel + (Stats.gpuTemp >= 0 ? " · " + Math.round(Stats.gpuTemp) + " °C" : ""); history: Stats.gpuHistory }
        Live { label: "NETWORK"; value: Stats.formatBytes((Stats.netRxKiBs + Stats.netTxKiBs) * 1024) + "/s"
               detail: "↓ " + Stats.formatBytes(Stats.netRxKiBs * 1024) + "/s   ↑ " + Stats.formatBytes(Stats.netTxKiBs * 1024) + "/s"
               history: Stats.netHistory; max: Math.max(64, Math.max.apply(null, Stats.netHistory.length ? Stats.netHistory : [64])) }
        Live { label: "STORAGE (/)"; value: Math.round(Stats.diskUsedGiB) + " GiB"; detail: qsTr("of %1 GiB used").arg(Math.round(Stats.diskTotalGiB)); history: [] }
        Live { label: "LOAD"; value: Stats.load1.toFixed(2); detail: qsTr("%1 processes").arg(Stats.processCount); history: [] }
    }

    Card {
        title: qsTr("Device")
        Column {
            width: parent.width
            SettingRow { label: qsTr("Processor"); description: Stats.cpuModel }
            SettingRow { label: qsTr("Graphics"); description: Stats.gpuModel }
            SettingRow { label: qsTr("Memory"); description: Stats.memTotalGiB.toFixed(1) + " GiB" }
            SettingRow { label: qsTr("Firmware"); description: Stats.firmware }
            SettingRow { label: qsTr("Virtualisation"); description: Stats.virtualization === "none" || !Stats.virtualization ? qsTr("None") : Stats.virtualization }
            SettingRow { label: qsTr("Battery"); description: Stats.batteryPercent >= 0 ? Stats.batteryPercent + "% · " + Stats.batteryState : qsTr("No battery") }
        }
    }
}
