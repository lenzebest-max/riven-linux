import QtQuick
import Riven.Core
import Riven.UI

// Security Center: malware, crypto-miner, persistence and rootkit scanning with
// quarantine / delete / end-process actions. Back end: /usr/lib/riven/riven-scan.
// Quick and Home scans run as you; Full scans and system files ask for the password.
RivenPage {
    id: page
    title: qsTr("Security Center")
    subtitle: qsTr("Finds viruses, crypto-miners and rootkits. Nothing leaves this computer.")
    property string confirmDelete: ""
    Component.onCompleted: Security.refresh()

    function ago(t) {
        if (!t) return qsTr("never")
        const s = Math.round(Date.now() / 1000 - t)
        if (s < 120) return qsTr("just now")
        if (s < 7200) return qsTr("%1 minutes ago").arg(Math.round(s / 60))
        if (s < 172800) return qsTr("%1 hours ago").arg(Math.round(s / 3600))
        return qsTr("%1 days ago").arg(Math.round(s / 86400))
    }
    readonly property int high: Security.counts.high || 0
    readonly property int total: Security.counts.total || 0
    readonly property color stateColor: high > 0 ? Theme.danger : total > 0 ? Theme.warn : Theme.ok

    // ---- status hero --------------------------------------------------------------
    HeroCard {
        tint: page.stateColor
        badgeSize: 72
        title: Security.busy ? qsTr("Scanning…")
               : page.high ? (page.high === 1 ? qsTr("1 threat found") : qsTr("%1 threats found").arg(page.high))
               : page.total ? (page.total === 1 ? qsTr("1 thing to check") : qsTr("%1 things to check").arg(page.total))
               : qsTr("No threats found")
        detail: qsTr("Last scan: %1 · %2 files").arg(page.ago(Security.lastScan.time)).arg(Security.lastScan.files || 0)
        detailColor: Theme.muted
        badge: Rectangle {
            id: badge
            width: 72; height: 72; radius: Theme.r(20)
            color: Theme.alpha(page.stateColor, 0.14); border.width: 1; border.color: Theme.alpha(page.stateColor, 0.4)
            Glyph { anchors.centerIn: parent; name: page.total ? "security-low" : "security-high"; size: 36; opacity: Security.busy ? 0.35 : 1 }
            // Radar sweep while scanning (fun add-on C10): rings plus a rotating violet beam with a fading tail.
            Item {
                anchors.fill: parent; anchors.margins: 6; visible: Security.busy; clip: true
                Repeater { model: 3
                    Rectangle { required property int index; anchors.centerIn: parent; width: parent.width * (index + 1) / 3; height: width; radius: width / 2
                                color: "transparent"; border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.35) } }
                Canvas {
                    id: beam; anchors.fill: parent
                    onPaint: {
                        const c = getContext("2d"); c.reset(); const r = width / 2
                        for (let i = 0; i < 24; ++i) {
                            c.fillStyle = Qt.rgba(0.66, 0.47, 1, 0.55 * (1 - i / 24))
                            c.beginPath(); c.moveTo(r, r); c.arc(r, r, r, -Math.PI / 2 - (i + 1) * 0.045, -Math.PI / 2 - i * 0.045, false); c.closePath(); c.fill()
                        }
                    }
                    RotationAnimation on rotation { running: Security.busy; loops: Animation.Infinite; from: 0; to: 360; duration: 1800 }
                }
            }
        }
        actions: Row {
            spacing: 8
            PillButton { text: qsTr("Quick scan"); icon: "system-search"; primary: true; enabled: !Security.busy; onClicked: Security.scan("quick", false) }
            PillButton { text: qsTr("Home folder"); enabled: !Security.busy; onClicked: Security.scan("home", false) }
            PillButton { text: qsTr("Full scan"); icon: "security-high"; enabled: !Security.busy; onClicked: Security.scan("full", true) }
        }
    }

    // ---- progress ----------------------------------------------------------------
    Card {
        visible: Security.busy
        title: qsTr("Scan in progress")
        Column {
            width: parent.width; spacing: 10
            Text { width: parent.width; elide: Text.ElideRight; text: Security.stage; font.family: Theme.ui; font.pixelSize: 14; color: Theme.primary }
            Rectangle {
                width: parent.width; height: 6; radius: Theme.r(3); color: Theme.raised2
                Rectangle {
                    id: bar
                    height: parent.height; radius: Theme.r(3); color: Theme.accent
                    width: Security.progress < 0 ? parent.width * 0.25 : parent.width * Security.progress
                    x: Security.progress < 0 ? sweep.pos * (parent.width * 0.75) : 0
                    Behavior on width { NumberAnimation { duration: Theme.base } }
                }
                QtObject { id: sweep; property real pos: 0 }
                SequentialAnimation {
                    running: Security.busy && Security.progress < 0; loops: Animation.Infinite
                    NumberAnimation { target: sweep; property: "pos"; from: 0; to: 1; duration: 900; easing.type: Easing.InOutQuad }
                    NumberAnimation { target: sweep; property: "pos"; from: 1; to: 0; duration: 900; easing.type: Easing.InOutQuad }
                }
            }
            Text { width: parent.width; elide: Text.ElideMiddle; text: Security.currentFile; font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
            PillButton { text: qsTr("Stop"); onClicked: Security.cancel() }
        }
    }

    Text {
        visible: Security.message.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Security.message; font.family: Theme.ui; font.pixelSize: 13
        color: Security.messageIsError ? Theme.warn : Theme.ok
    }

    // ---- findings ----------------------------------------------------------------
    Card {
        visible: Security.findings.length > 0
        title: qsTr("Findings")
        Column {
            width: parent.width; spacing: 10
            Repeater {
                model: Security.findings
                delegate: Rectangle {
                    required property var modelData
                    readonly property var f: modelData
                    readonly property bool isHigh: f.severity === "high"
                    width: parent.width; height: fcol.implicitHeight + 24; radius: Theme.r(12)
                    color: Theme.surface; border.width: 1; border.color: Theme.alpha(isHigh ? Theme.danger : Theme.warn, 0.4)
                    Rectangle { width: 3; height: parent.height - 20; anchors.verticalCenter: parent.verticalCenter; x: 8; color: isHigh ? Theme.danger : Theme.warn }
                    Column {
                        id: fcol
                        x: 22; y: 12; width: parent.width - 44; spacing: 6
                        Row {
                            width: parent.width
                            spacing: 8
                            Text { width: Math.min(implicitWidth, parent.width - sevChip.width - 8); elide: Text.ElideRight
                                   text: f.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold; color: Theme.primary }
                            Rectangle { id: sevChip; height: 18; width: sev.width + 12; radius: Theme.r(9); color: Theme.alpha(isHigh ? Theme.danger : Theme.warn, 0.16); anchors.verticalCenter: parent.verticalCenter
                                Text { id: sev; anchors.centerIn: parent; text: (isHigh ? qsTr("high") : qsTr("review")) + " · " + f.engine; font.family: Theme.mono; font.pixelSize: 10; color: isHigh ? Theme.danger : Theme.warn } }
                        }
                        Text { width: parent.width; elide: Text.ElideMiddle; visible: !!f.path; text: f.path || ""; font.family: Theme.mono; font.pixelSize: 11; color: Theme.silver }
                        Text { width: parent.width; wrapMode: Text.Wrap; visible: !!(f.reasons && f.reasons.length); text: (f.reasons || []).join(" · "); font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
                        Flow {
                            width: parent.width
                            spacing: 8
                            PillButton { visible: (f.actions || []).indexOf("kill") >= 0; text: qsTr("Stop it"); danger: true; onClicked: Security.act(f.id, "kill") }
                            PillButton { visible: (f.actions || []).indexOf("quarantine") >= 0 && !!f.path; text: qsTr("Quarantine"); primary: true; onClicked: Security.act(f.id, "quarantine") }
                            PillButton { visible: (f.actions || []).indexOf("delete") >= 0 && !!f.path; text: page.confirmDelete === f.id ? qsTr("Really delete?") : qsTr("Delete"); danger: true
                                         onClicked: { if (page.confirmDelete === f.id) { Security.act(f.id, "delete"); page.confirmDelete = "" } else page.confirmDelete = f.id } }
                        }
                    }
                }
            }
        }
    }

    // ---- quarantine ----------------------------------------------------------------
    Card {
        title: qsTr("Quarantine")
        Column {
            width: parent.width; spacing: 6
            Text {
                visible: Security.quarantine.length === 0
                width: parent.width; wrapMode: Text.Wrap
                text: qsTr("Nothing in quarantine.")
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
            }
            Repeater {
                model: Security.quarantine
                delegate: SettingRow {
                    required property var modelData
                    label: modelData.path
                    description: (modelData.detection || qsTr("manual")) + " · " + new Date(modelData.time * 1000).toLocaleString()
                    icon: "document-encrypted"
                    Row { spacing: 8
                        PillButton { text: qsTr("Restore"); onClicked: Security.restore(modelData.id) }
                        PillButton { text: qsTr("Delete"); danger: true; onClicked: Security.deleteQuarantined(modelData.id) } }
                }
            }
        }
    }

    // ---- protection -----------------------------------------------------------------
    Card {
        title: qsTr("Protection")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Crypto-miner watch")
                description: qsTr("Checks running programs for miners every 2 minutes.")
                icon: "cpu"
                SwitchControl { checked: Security.minerWatch; onToggled: Security.setMinerWatch(!checked) }
            }
            SettingRow {
                label: qsTr("Weekly quick scan")
                description: qsTr("Scans Downloads and Desktop once a week.")
                icon: "view-calendar"
                SwitchControl { checked: Security.weeklyScan; onToggled: Security.setWeeklyScan(!checked) }
            }
            SettingRow {
                label: qsTr("Virus signatures")
                description: Security.engines.clamav ? Security.engines.clamav.detail : ""
                icon: "view-refresh"
                PillButton { text: qsTr("Update now"); onClicked: Security.updateSignatures() }
            }
            SettingRow {
                label: qsTr("Detection rules")
                description: Security.engines.yara && Security.engines.yara.available ? Security.engines.yara.detail : qsTr("YARA is not installed")
                icon: "code-context"
            }
            SettingRow {
                label: qsTr("Security toolkit")
                description: qsTr("Nmap, Wireshark, Hashcat and more.")
                icon: "applications-system"
                PillButton { text: qsTr("Open"); onClicked: win.openPage("toolkit") }
            }
        }
    }
}
