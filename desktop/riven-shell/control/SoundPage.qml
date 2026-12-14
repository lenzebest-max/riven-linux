import QtQuick
import Riven.Core
import Riven.UI

RivenPage {
    title: qsTr("Sound")
    subtitle: Audio.available ? qsTr("PipeWire") : qsTr("No sound devices found.")

    Card {
        title: qsTr("Output")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Volume")
                description: Audio.muted ? qsTr("Muted") : Audio.volume + "%"
                Row {
                    spacing: 10
                    RivenSlider { width: 220; from: 0; to: 100; value: Audio.volume; muted: Audio.muted; icon: Audio.muted ? "audio-volume-muted" : "audio-volume-high"
                                  onMoved: (v) => Audio.setVolume(v); onIconClicked: Audio.toggleMute() }
                }
            }
            Repeater {
                model: Audio.sinks
                delegate: SettingRow {
                    required property var modelData
                    icon: "audio-speakers"
                    label: modelData.description
                    description: modelData.volume + "%" + (modelData.muted ? " · " + qsTr("muted") : "")
                    PillButton { text: modelData.isDefault ? qsTr("In use") : qsTr("Use"); selected: modelData.isDefault; enabled: !modelData.isDefault
                                 onClicked: Audio.setDefaultSink(modelData.name) }
                }
            }
        }
    }
    Card {
        title: qsTr("Input")
        Column {
            width: parent.width
            SettingRow {
                visible: Audio.sources.length > 0
                label: qsTr("Microphone level")
                description: Audio.micMuted ? qsTr("Muted") : Audio.micVolume + "%"
                RivenSlider { width: 220; from: 0; to: 100; value: Audio.micVolume; muted: Audio.micMuted; icon: "audio-input-microphone"
                              onMoved: (v) => Audio.setMicVolume(v); onIconClicked: Audio.toggleMicMute() }
            }
            Repeater {
                model: Audio.sources
                delegate: SettingRow {
                    required property var modelData
                    icon: "audio-input-microphone"
                    label: modelData.description
                    PillButton { text: modelData.isDefault ? qsTr("In use") : qsTr("Use"); selected: modelData.isDefault; enabled: !modelData.isDefault
                                 onClicked: Audio.setDefaultSource(modelData.name) }
                }
            }
            Text { visible: Audio.sources.length === 0; text: qsTr("No microphones found."); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted }
        }
    }
}
