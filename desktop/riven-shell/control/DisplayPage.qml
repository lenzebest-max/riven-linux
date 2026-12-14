import QtQuick
import QtQuick.Controls.Basic
import Riven.Core
import Riven.UI

// Displays via kscreen-doctor (KWin output management). Changes apply at once; changes that
// can leave the screen unusable (resolution, scale, orientation, switching a display off)
// revert by themselves after 15 seconds unless "Keep" is pressed, as on other systems.
RivenPage {
    id: page
    title: qsTr("Display")
    property var revertAction: null
    property int revertLeft: 0
    property double revertDeadline: 0
    Component.onDestruction: if (revertAction) revertAction()
    function guarded(apply, revert) {
        const earlier = revertAction
        revertAction = () => { revert(); if (earlier) earlier() }
        apply()
        revertDeadline = Date.now() + 15000
        revertLeft = 15
        revertTimer.restart()
    }
    function keep() {
        revertTimer.stop()
        revertAction = null
        revertLeft = 0
    }
    function revertNow() {
        const undo = revertAction
        keep()
        if (undo) undo()
    }
    function updateCountdown() {
        revertLeft = Math.max(0, Math.min(revertLeft - 1, Math.ceil((revertDeadline - Date.now()) / 1000)))
        if (revertLeft === 0) revertNow()
    }
    Timer {
        id: revertTimer
        interval: 1000
        repeat: true
        onTriggered: page.updateCountdown()
    }
    readonly property var rotationNames: ({ 1: "none", 2: "left", 4: "inverted", 8: "right" })

    Card {
        visible: page.revertAction !== null
        title: qsTr("Keep these display settings?")
        Column {
            width: parent.width; spacing: 10
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                   text: (page.revertLeft === 1 ? qsTr("Going back in 1 second.") : qsTr("Going back in %1 seconds.").arg(page.revertLeft)) }
            Row { spacing: 8
                PillButton { text: qsTr("Keep"); primary: true; onClicked: page.keep() }
                PillButton { text: qsTr("Revert now"); onClicked: page.revertNow() } }
        }
    }
    subtitle: Displays.available ? (Displays.outputs.length === 1 ? qsTr("1 display connected") : qsTr("%1 displays connected").arg(Displays.outputs.length)) : qsTr("Display settings aren't available here.")

    Text {
        visible: Displays.lastError.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Displays.lastError
        font.family: Theme.mono; font.pixelSize: 12; color: Theme.warn
    }

    Repeater {
        model: Displays.outputs
        delegate: Card {
            id: outCard
            required property var modelData
            title: modelData.name + (modelData.primary ? " · " + qsTr("primary") : "")
            Column {
                width: parent.width
                SettingRow {
                    label: qsTr("Resolution")
                    description: modelData.currentMode.width ? modelData.currentMode.width + " × " + modelData.currentMode.height + " @ " + Number(modelData.currentMode.refresh).toFixed(2) + " Hz" : ""
                    ComboBox {
                        id: modeBox
                        width: 240; height: 32
                        model: modelData.modes.map(m => m.width + " × " + m.height + "  ·  " + Number(m.refresh).toFixed(0) + " Hz")
                        currentIndex: modelData.modes.findIndex(m => m.id === modelData.currentMode.id)
                        onActivated: (i) => {
                            const name = modelData.name, before = modelData.currentMode.id, after = modelData.modes[i].id
                            if (before === after) return
                            page.guarded(() => Displays.setMode(name, after), () => Displays.setMode(name, before))
                        }
                        background: Rectangle { radius: Theme.radiusControl; color: modeBox.hovered ? Theme.graphite : Theme.raised2; border.width: modeBox.visualFocus ? 2 : 1
                                                border.color: modeBox.visualFocus || modeBox.popup.visible ? Theme.accentText : Theme.lineStrong }
                        contentItem: Text { leftPadding: 12; rightPadding: 32; elide: Text.ElideRight; text: modeBox.displayText; verticalAlignment: Text.AlignVCenter; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                        indicator: LineIcon { x: modeBox.width - width - 12; anchors.verticalCenter: parent.verticalCenter; name: "down"; size: 14; color: Theme.silver }
                        popup.padding: 4
                        popup.background: Rectangle { color: Theme.raised; radius: Theme.radiusControl; border.width: 1; border.color: Theme.lineStrong }
                        delegate: ItemDelegate {
                            id: modeItem
                            required property string modelData
                            required property int index
                            width: modeBox.width - 8; height: 32
                            readonly property bool current: modeBox.currentIndex === index
                            contentItem: Item {
                                Text { anchors { left: parent.left; right: modeTick.left; rightMargin: 8; verticalCenter: parent.verticalCenter } elide: Text.ElideRight
                                       text: modeItem.modelData; font.family: Theme.ui; font.pixelSize: 13
                                       font.weight: modeItem.current ? Font.DemiBold : Font.Normal
                                       color: modeItem.highlighted ? Theme.accentInk : Theme.primary }
                                LineIcon { id: modeTick; visible: modeItem.current; anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                                           name: "check"; size: 14; color: modeItem.highlighted ? Theme.accentInk : Theme.accentText }
                            }
                            background: Rectangle { radius: Theme.r(6); color: modeItem.highlighted ? Theme.accent : "transparent" }
                            highlighted: modeBox.highlightedIndex === index
                        }
                    }
                }
                SettingRow {
                    label: qsTr("Scale")
                    description: Math.round(modelData.scale * 100) + "%"
                    Row {
                        spacing: 6
                        Repeater {
                            model: [1, 1.25, 1.5, 1.75, 2]
                            delegate: PillButton { required property real modelData; text: Math.round(modelData * 100) + "%"
                                selected: Math.abs(outCard.modelData.scale - modelData) < 0.01
                                onClicked: { const name = outCard.outputName, before = outCard.modelData.scale, after = modelData
                                             if (Math.abs(before - after) < 0.01) return
                                             page.guarded(() => Displays.setScale(name, after), () => Displays.setScale(name, before)) } }
                        }
                    }
                }
                SettingRow {
                    label: qsTr("Rotation")
                    Row {
                        spacing: 6
                        Repeater {
                            model: [["none", qsTr("Normal"), 1], ["left", qsTr("Turned left"), 2], ["inverted", qsTr("Upside down"), 4], ["right", qsTr("Turned right"), 8]]
                            delegate: PillButton { required property var modelData; text: modelData[1]; selected: outCard.outputRotation === modelData[2]
                                onClicked: { const name = outCard.outputName, before = page.rotationNames[outCard.outputRotation] || "none", after = modelData[0]
                                             if (before === after) return
                                             page.guarded(() => Displays.setRotation(name, after), () => Displays.setRotation(name, before)) } }
                        }
                    }
                }
                SettingRow {
                    label: qsTr("Adaptive sync")
                    description: qsTr("Smoother games on FreeSync and G-SYNC screens.")
                    visible: modelData.vrrPolicy >= 0
                    Row {
                        spacing: 6
                        Repeater {
                            model: [["never", qsTr("Off"), 0], ["automatic", qsTr("Games"), 2], ["always", qsTr("Always"), 1]]
                            delegate: PillButton { required property var modelData; text: modelData[1]; selected: outCard.outputVrr === modelData[2]; onClicked: Displays.setVrr(outCard.outputName, modelData[0]) }
                        }
                    }
                }
                SettingRow {
                    visible: !!modelData.hdrCapable
                    label: qsTr("HDR")
                    description: qsTr("Brighter, richer colour on HDR screens.")
                    SwitchControl { checked: !!modelData.hdr; onToggled: Displays.setHdr(outCard.outputName, !modelData.hdr) }
                }
                SettingRow {
                    label: qsTr("Primary display")
                    description: qsTr("Dock and notifications appear here.")
                    PillButton { text: modelData.primary ? qsTr("Primary") : qsTr("Make primary"); selected: modelData.primary; enabled: !modelData.primary
                                 onClicked: Displays.setPrimary(outCard.outputName) }
                }
                SettingRow {
                    visible: Displays.outputs.length > 1
                    label: qsTr("Use this display")
                    description: modelData.enabled && Displays.outputs.filter(o => o.enabled).length < 2 ? qsTr("Your only screen can't be turned off.") : ""
                    SwitchControl {
                        checked: modelData.enabled
                        enabled: !(modelData.enabled && Displays.outputs.filter(o => o.enabled).length < 2)
                        onToggled: { const name = outCard.outputName, on = modelData.enabled
                                     if (on) page.guarded(() => Displays.setEnabled(name, false), () => Displays.setEnabled(name, true))
                                     else Displays.setEnabled(name, true) } }
                }
            }
            readonly property string outputName: modelData.name
            readonly property int outputRotation: modelData.rotation
            readonly property int outputVrr: modelData.vrrPolicy
        }
    }
}
