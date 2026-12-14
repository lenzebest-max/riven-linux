import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    id: page
    title: qsTr("Environments")
    subtitle: qsTr("Pick a dock for what you do today. Your look stays the same, and you can switch any time.")
    // Welcome's "What do you use your PC for?" picks -> the environment made for them
    readonly property var forPersona: ({ everyday: "work", gaming: "gaming", coding: "developer", privacy: "privacy",
                                         security: "cyber", creating: "creator", school: "school" })
    readonly property var suggested: (Settings.values.personas || []).map(p => forPersona[p]).filter(e => !!e)

    Grid {
        width: parent.width
        columns: width > 760 ? 3 : 2
        columnSpacing: 14; rowSpacing: 14
        readonly property real cw: (width - columnSpacing * (columns - 1)) / columns
        Repeater {
            model: Settings.environments()
            delegate: Rectangle {
                id: ec
                required property var modelData
                readonly property bool sel: Settings.values.environment === modelData.id
                readonly property bool forYou: page.suggested.indexOf(modelData.id) >= 0
                width: parent.cw; height: 196; radius: Theme.radiusCard
                color: sel ? Theme.accentSoft : ema.containsMouse ? Theme.raised2 : Theme.raised
                border.width: sel ? 1.5 : 1
                border.color: sel ? Theme.accent : Theme.line
                clip: true
                activeFocusOnTab: true
                Keys.onSpacePressed: Settings.applyEnvironment(modelData.id)
                Keys.onReturnPressed: Settings.applyEnvironment(modelData.id)
                LivingWallpaper {
                    anchors { left: parent.left; right: parent.right; top: parent.top; margins: 1 }
                    height: 70
                    opacity: 0.8
                    preview: Settings.values.wallpaper || "living:riven"   // modes keep your look
                    running: ema.containsMouse
                }
                Rectangle {
                    x: 18; y: 52; width: 36; height: 36; radius: Theme.r(10)
                    color: ec.sel ? Theme.accent : Theme.raised2
                    border.width: ec.sel ? 0 : 1; border.color: Theme.line
                    LineIcon { anchors.centerIn: parent; name: ec.modelData.icon || "tile"; size: 18; color: ec.sel ? Theme.accentInk : Theme.accentText }
                }
                Text { anchors { right: parent.right; top: parent.top; topMargin: 80; rightMargin: 16 }
                       visible: ec.sel || ec.forYou
                       text: ec.sel ? qsTr("ACTIVE") : qsTr("FOR YOU")
                       font.family: Theme.mono; font.pixelSize: 10; font.letterSpacing: 2; color: ec.sel ? Theme.accentText : Theme.muted }
                Column {
                    x: 18; y: 98
                    width: parent.width - 36
                    spacing: 4
                    Text { width: parent.width; elide: Text.ElideRight; text: ec.modelData.name; font.family: Theme.display; font.pixelSize: 18; color: Theme.primary }
                    Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 3; elide: Text.ElideRight; text: ec.modelData.description; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
                }
                Rectangle {        // keyboard focus ring
                    visible: ec.activeFocus
                    anchors.fill: parent
                    radius: parent.radius; color: "transparent"; border.width: 2; border.color: Theme.accentText
                }
                MouseArea { id: ema; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Settings.applyEnvironment(ec.modelData.id) }
            }
        }
    }
    Text {
        width: parent.width; wrapMode: Text.Wrap
        text: qsTr("Only the apps pinned in the dock change. Wallpaper, widgets, colours and effects stay as they are. Apps you haven't installed yet show up in the dock once you install them.")
        font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
    }
}
