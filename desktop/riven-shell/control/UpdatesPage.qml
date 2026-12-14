import QtQuick
import Riven.Core
import Riven.UI

// Update Center: Debian, Flatpak and firmware updates in one place; a snapshot is taken first so an
// update can be rolled back from Backup & recovery. Back end: riven-system updates-check / updates-apply.
RivenPage {
    id: page
    title: qsTr("Update Center")
    subtitle: qsTr("Fixes and new versions for the system and your apps. A snapshot is taken first.")
    readonly property var u: System.data.updates || ({})
    readonly property bool working: System.busy === "updates"
    Component.onCompleted: if (!u.time) System.checkUpdates()

    HeroCard {
        tint: page.u.security ? Theme.warn : Theme.accent
        badgeSize: 60
        title: page.working ? (System.stage || qsTr("Working…")) : !page.u.time ? qsTr("Not checked yet")
               : page.u.count ? (page.u.count === 1 ? qsTr("1 update available") : qsTr("%1 updates available").arg(page.u.count)) : qsTr("Everything is up to date")
        detail: page.u.security ? qsTr("%1 are security fixes. Install them soon.").arg(page.u.security)
                : page.u.time ? qsTr("Last checked %1").arg(new Date(page.u.time * 1000).toLocaleString(Qt.locale(), Locale.ShortFormat)) : ""
        badge: Rectangle {
            width: 60; height: 60; radius: Theme.r(30); color: Theme.accentSoft
            Glyph { anchors.centerIn: parent; name: page.u.count ? "system-software-update" : "emblem-ok"; size: 28 }
            RotationAnimation on rotation { running: page.working; loops: Animation.Infinite; from: 0; to: 360; duration: 2400 }
        }
        actions: Row {
            spacing: 8
            PillButton { text: qsTr("Check again"); enabled: System.busy === ""; onClicked: System.checkUpdates() }
            PillButton { visible: !!page.u.count; text: qsTr("Install all"); primary: true; icon: "system-software-update"; enabled: System.busy === ""; onClicked: System.applyUpdates() }
        }
    }

    Text { visible: System.messageIsError && System.message.length > 0 && System.busy === ""; width: parent.width; wrapMode: Text.Wrap
           text: System.message; font.family: Theme.ui; font.pixelSize: 13; color: System.messageIsError ? Theme.warn : Theme.ok }

    Repeater {
        model: [{ k: "debian", t: qsTr("System") }, { k: "flatpak", t: qsTr("Flathub apps") }, { k: "firmware", t: qsTr("Firmware") }]
        Card {
            id: grp
            required property var modelData
            readonly property var rows: page.u[modelData.k] || []
            visible: rows.length > 0
            title: modelData.t + " · " + rows.length
            Column {
                width: parent.width
                Repeater {
                    model: (grp.rows || []).slice(0, 80)
                    Item {
                        required property var modelData
                        width: parent.width; height: 30
                        Rectangle { visible: !!modelData.security; width: 8; height: 8; radius: Theme.r(4); color: Theme.warn; anchors.verticalCenter: parent.verticalCenter }
                        Text { x: 16; anchors.verticalCenter: parent.verticalCenter; text: modelData.name; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary; width: parent.width * 0.5 - 16; elide: Text.ElideRight }
                        Text { anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                               width: parent.width * 0.5 - 12; horizontalAlignment: Text.AlignRight; elide: Text.ElideLeft
                               font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted
                               text: (modelData.old ? modelData.old + "  →  " : "") + (modelData.new || "") }
                    }
                }
            }
        }
    }
}
