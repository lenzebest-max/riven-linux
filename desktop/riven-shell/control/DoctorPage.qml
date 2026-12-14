import QtQuick
import Riven.Core
import Riven.UI

// System Doctor: one look at disk space, disk health, services, battery, updates, firewall, malware
// scans, temperature and memory, each with a Fix button. Back end: riven-system doctor / doctor-fix.
RivenPage {
    id: page
    title: qsTr("System Doctor")
    subtitle: qsTr("A quick check-up. Anything wrong has a button that fixes it.")
    readonly property var d: System.data.doctor || ({})
    Component.onCompleted: System.runDoctor()

    HeroCard {
        tint: (page.d.score || 0) >= 85 ? Theme.ok : Theme.warn
        badgeSize: 84
        title: System.busy !== "" ? (System.stage || qsTr("Checking…")) : (page.d.score || 0) >= 85 ? qsTr("Your computer is healthy") : qsTr("A few things need attention")
        detail: System.message
        detailColor: System.messageIsError ? Theme.warn : Theme.silver
        badge: Item {
            width: 84; height: 84
            Canvas {
                id: ring; anchors.fill: parent
                property real v: (page.d.score || 0) / 100
                Behavior on v { NumberAnimation { duration: 900; easing.type: Easing.OutCubic } }
                onVChanged: requestPaint()
                onPaint: {
                    const c = getContext("2d"); c.reset(); c.lineWidth = 7; c.lineCap = "butt"
                    c.strokeStyle = Qt.rgba(1, 1, 1, 0.08); c.beginPath(); c.arc(42, 42, 36, 0, Math.PI * 2); c.stroke()
                    c.strokeStyle = v >= 0.85 ? Theme.ok : Theme.warn; c.beginPath(); c.arc(42, 42, 36, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v); c.stroke()
                }
            }
            Text { anchors.centerIn: parent; text: System.busy === "doctor" ? "…" : (page.d.score !== undefined ? page.d.score : "–")
                   font.family: Theme.display; font.pixelSize: 24; color: Theme.primary }
        }
        actions: PillButton { text: qsTr("Check again"); enabled: System.busy === ""; onClicked: System.runDoctor() }
    }

    Card {
        visible: (page.d.checks || []).length > 0
        title: qsTr("Check-up")
        Column {
            width: parent.width
            Repeater {
                model: page.d.checks || []
                SettingRow {
                    required property var modelData
                    label: modelData.title; description: modelData.detail
                    icon: modelData.status === "ok" ? "emblem-ok" : modelData.status === "warn" ? "dialog-warning" : "dialog-error"
                    Row { spacing: 8
                        Rectangle { width: 8; height: 8; radius: Theme.r(4); anchors.verticalCenter: parent.verticalCenter
                                    color: modelData.status === "ok" ? Theme.ok : modelData.status === "warn" ? Theme.warn : Theme.danger }
                        PillButton {
                            visible: !!modelData.fix; text: modelData.fixLabel || qsTr("Fix"); enabled: System.busy === ""
                            onClicked: modelData.fix.indexOf("page:") === 0 ? win.openPage(modelData.fix.substring(5)) : System.fix(modelData.fix)
                        }
                    }
                }
            }
        }
    }
}
