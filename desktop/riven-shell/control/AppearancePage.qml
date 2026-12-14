import QtQuick
import QtQuick.Dialogs
import Riven.Core
import Riven.UI

// Appearance: accent, wallpaper (living scenes, static, own image), effects,
// dock, clock, theme import/export. Writes ~/.config/riven/shell.json; the shell
// and KWin apply each change immediately (RivenSettings::apply).
RivenPage {
    title: qsTr("Appearance")
    subtitle: qsTr("Colour, wallpaper and effects.")

    function contrast(hex) {
        const c = Qt.color(hex)
        const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
        const L = 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
        const bg = 0.2126 * lin(11/255) + 0.7152 * lin(11/255) + 0.0722 * lin(12/255)
        return (Math.max(L, bg) + 0.05) / (Math.min(L, bg) + 0.05)
    }

    Card {
        title: qsTr("Accent colour")
        Column {
            width: parent.width
            spacing: 14
            Flow {
                width: parent.width
                spacing: 10
                Repeater {
                    model: ["#713BDE", "#A879FF", "#5B6CFF", "#38BDD8", "#2FB98A", "#E3713A", "#E0517A", "#C9C5D6"]
                    // chosen colour: a white ring around it and a tick on it
                    delegate: Item {
                        id: sw
                        required property string modelData
                        readonly property bool sel: Settings.values.accent.toString().toUpperCase() === modelData
                        readonly property color c: modelData
                        width: 40; height: 40
                        Rectangle {
                            anchors.fill: parent; radius: Theme.rounded ? width / 2 : 0
                            color: "transparent"; border.width: 2
                            border.color: sw.sel ? Theme.primary : swm.containsMouse ? Theme.alpha(Theme.primary, 0.3) : "transparent"
                            Behavior on border.color { ColorAnimation { duration: Theme.fast } }
                        }
                        Rectangle {
                            anchors.centerIn: parent; width: 30; height: 30; radius: Theme.rounded ? width / 2 : 0
                            color: sw.c; border.width: 1; border.color: Qt.rgba(1, 1, 1, 0.12)
                            LineIcon { anchors.centerIn: parent; visible: sw.sel; name: "check"; size: 16
                                       color: (sw.c.r * 0.299 + sw.c.g * 0.587 + sw.c.b * 0.114) > 0.6 ? "#000000" : "#FFFFFF" }
                        }
                        MouseArea { id: swm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Settings.set("accent", sw.modelData) }
                    }
                }
            }
            Flow {
                width: parent.width
                spacing: 10
                Rectangle {
                    width: 140; height: 32; radius: Theme.radiusControl
                    color: Theme.voidc; border.width: 1; border.color: hex.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput {
                        id: hex
                        anchors { fill: parent; leftMargin: 12; rightMargin: 12 }
                        verticalAlignment: TextInput.AlignVCenter
                        text: Settings.values.accent
                        font.family: Theme.mono; font.pixelSize: 13; color: Theme.primary
                        validator: RegularExpressionValidator { regularExpression: /#[0-9A-Fa-f]{6}/ }
                        onAccepted: Settings.set("accent", text.toUpperCase())
                    }
                }
                PillButton { text: qsTr("Apply"); onClicked: if (hex.acceptableInput) Settings.set("accent", hex.text.toUpperCase()) }
                Text {
                    height: 32; verticalAlignment: Text.AlignVCenter
                    readonly property real ratio: contrast(Settings.values.accent)
                    text: ratio < 3 ? qsTr("Low contrast (%1:1)").arg(ratio.toFixed(1))
                                    : qsTr("Contrast %1:1").arg(ratio.toFixed(1))
                    color: ratio < 3 ? Theme.warn : Theme.muted
                    font.family: Theme.ui; font.pixelSize: 12
                }
            }
        }
    }

    Card {
        title: qsTr("Wallpaper")
        Column {
            width: parent.width
            spacing: 12
            Flow {
                width: parent.width
                readonly property real tileW: { const n = Math.max(2, Math.floor((width + 12) / 188)); return Math.floor((width - 12 * (n - 1)) / n) }
                spacing: 12
                Repeater {
                    model: [
                        { id: "image:/usr/share/riven/wallpapers/riven-flow.png", t: qsTr("Riven Flow") },
                        { id: "image:/usr/share/riven/wallpapers/riven-fault.png", t: qsTr("Fault Line") },
                        { id: "image:/usr/share/riven/wallpapers/riven-nocturne.png", t: qsTr("Nocturne") },
                        { id: "image:/usr/share/riven/wallpapers/riven-silk.png", t: qsTr("Silk") },
                        { id: "image:/usr/share/riven/wallpapers/riven-prism.png", t: qsTr("Prism") },
                        { id: "image:/usr/share/riven/wallpapers/riven-veil.png", t: qsTr("Veil") },
                        { id: "living:riven", t: qsTr("Rings (live)") }, { id: "living:neon", t: qsTr("Neon city") },
                        { id: "living:aurora", t: qsTr("Aurora") }, { id: "living:dawn", t: qsTr("Daylight (live)") },
                        { id: "living:sunrise", t: qsTr("Sunrise") }, { id: "living:sunset", t: qsTr("Sunset") },
                        { id: "living:night", t: qsTr("Night") }, { id: "living:grid", t: qsTr("Tactical") },
                        { id: "static:void", t: qsTr("Void (static)") }, { id: "static:graphite", t: qsTr("Graphite (static)") }
                    ]
                    delegate: Item {
                        required property var modelData
                        width: parent.tileW; height: Math.round(width * 100 / 176) + 28
                        readonly property bool sel: Settings.values.wallpaper === modelData.id
                        Rectangle {
                            id: frame
                            width: parent.width; height: parent.height - 28; radius: Theme.r(12); clip: true
                            color: "black"
                            LivingWallpaper {
                                anchors.fill: parent; anchors.margins: 2
                                preview: modelData.id
                                running: wma.containsMouse
                            }
                        }
                        // the frame line sits on top of the preview, so the chosen one is always clearly outlined
                        Rectangle {
                            anchors.fill: frame; radius: frame.radius; color: "transparent"
                            border.width: parent.sel ? 2 : 1
                            border.color: parent.sel ? Theme.accentText : wma.containsMouse ? Theme.alpha(Theme.primary, 0.3) : Theme.line
                        }
                        SelBadge { visible: parent.sel; anchors { right: frame.right; top: frame.top; margins: 8 } }
                        Text { y: parent.height - 22; width: parent.width; elide: Text.ElideRight; text: modelData.t; font.family: Theme.ui; font.pixelSize: 12
                               font.weight: parent.sel ? Font.Medium : Font.Normal; color: parent.sel ? Theme.primary : Theme.silver }
                        MouseArea { id: wma; anchors.fill: frame; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Settings.set("wallpaper", modelData.id) }
                    }
                }
            }
            Row {
                width: parent.width
                spacing: 10
                PillButton { id: ownImg; text: qsTr("Use my own image…"); icon: "folder-pictures"; onClicked: picker.open() }
                Text { anchors.verticalCenter: parent.verticalCenter; width: parent.width - ownImg.width - 10; elide: Text.ElideMiddle
                       visible: Settings.values.wallpaper.startsWith("image:")
                       text: Settings.values.wallpaper.substring(6); font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
            }
            SettingRow {
                label: qsTr("Living wallpaper frame rate")
                description: qsTr("Pauses when a window fills the screen.")
                Row {
                    spacing: 6
                    Repeater {
                        model: [15, 30, 60]
                        delegate: PillButton { required property int modelData; text: modelData + " fps"; selected: Number(Settings.values.livingFps) === modelData
                                               onClicked: Settings.set("livingFps", modelData) }
                    }
                }
            }
            SettingRow {
                label: qsTr("Particles and rain")
                SwitchControl { checked: !!Settings.values.particles; onToggled: Settings.set("particles", !Settings.values.particles) }
            }
        }
    }
    FileDialog {
        id: picker
        title: qsTr("Choose a wallpaper")
        nameFilters: [qsTr("Images (*.png *.jpg *.jpeg *.webp)")]
        onAccepted: Settings.set("wallpaper", "image:" + decodeURIComponent(selectedFile.toString().replace("file://", "")))
    }

    Card {
        title: qsTr("Effects")
        Column {
            width: parent.width
            SettingRow { label: qsTr("Performance mode"); description: qsTr("No blur, shadows or wallpaper motion.")
                SwitchControl { checked: !!Settings.values.performanceMode; onToggled: Settings.set("performanceMode", !Settings.values.performanceMode) } }
            SettingRow { label: qsTr("Rounded corners"); description: qsTr("Rounds the dock, menus and cards. Off by default.")
                SwitchControl { checked: !!Settings.values.roundedCorners; onToggled: Settings.set("roundedCorners", !Settings.values.roundedCorners) } }
            SettingRow { label: qsTr("Background blur"); description: qsTr("Frosted glass behind the dock and menus.")
                SwitchControl { checked: !!Settings.values.blur; onToggled: Settings.set("blur", !Settings.values.blur) } }
            SettingRow { label: qsTr("Transparency"); description: qsTr("%1% opaque").arg(Math.round(Number(Settings.values.transparency) * 100))
                RivenSlider { width: 220; from: 35; to: 95; step: 1; value: Number(Settings.values.transparency) * 100; onMoved: (v) => Settings.set("transparency", v / 100) } }
            SettingRow { label: qsTr("Shadows")
                SwitchControl { checked: !!Settings.values.shadows; onToggled: Settings.set("shadows", !Settings.values.shadows) } }
            SettingRow { label: qsTr("Animations"); description: qsTr("Window, menu and workspace motion.")
                SwitchControl { checked: !!Settings.values.animations; onToggled: Settings.set("animations", !Settings.values.animations) } }
            SettingRow { label: qsTr("Reduce motion"); description: qsTr("Makes all motion instant.")
                SwitchControl { checked: !!Settings.values.reduceMotion; onToggled: Settings.set("reduceMotion", !Settings.values.reduceMotion) } }
            SettingRow { label: qsTr("Animation speed"); description: Number(Settings.values.animationSpeed).toFixed(2) + "×"
                RivenSlider { width: 220; from: 50; to: 200; step: 5; value: Number(Settings.values.animationSpeed) * 100; onMoved: (v) => Settings.set("animationSpeed", v / 100) } }
            SettingRow { label: qsTr("Window open/close")
                Row { spacing: 6
                    Repeater { model: [["scale", qsTr("Scale")], ["glide", qsTr("Glide")], ["fade", qsTr("Fade")], ["none", qsTr("None")]]
                        delegate: PillButton { required property var modelData; text: modelData[1]; selected: Settings.values.windowOpenEffect === modelData[0]; onClicked: Settings.set("windowOpenEffect", modelData[0]) } } } }
            SettingRow { label: qsTr("Minimise")
                Row { spacing: 6
                    Repeater { model: [["magiclamp", qsTr("Magic lamp")], ["squash", qsTr("Squash")], ["none", qsTr("None")]]
                        delegate: PillButton { required property var modelData; text: modelData[1]; selected: Settings.values.minimizeEffect === modelData[0]; onClicked: Settings.set("minimizeEffect", modelData[0]) } } } }
            SettingRow { label: qsTr("Switching workspaces")
                Row { spacing: 6
                    Repeater { model: [["slide", qsTr("Slide")], ["fadedesktop", qsTr("Fade")], ["none", qsTr("None")]]
                        delegate: PillButton { required property var modelData; text: modelData[1]; selected: Settings.values.workspaceEffect === modelData[0]; onClicked: Settings.set("workspaceEffect", modelData[0]) } } } }
            SettingRow { label: qsTr("Wobbly windows")
                SwitchControl { checked: !!Settings.values.wobbly; onToggled: Settings.set("wobbly", !Settings.values.wobbly) } }
            SettingRow { label: qsTr("Interface sounds"); description: qsTr("Login, notifications, screenshots.")
                SwitchControl { checked: !!Settings.values.sounds; onToggled: Settings.set("sounds", !Settings.values.sounds) } }
            SettingRow { label: qsTr("Cryptic details"); description: qsTr("Hidden hacker-style touches.")
                SwitchControl { checked: !!Settings.values.crypticDetails; onToggled: Settings.set("crypticDetails", !Settings.values.crypticDetails) } }
        }
    }

    Card {
        title: qsTr("Mouse")
        Column {
            width: parent.width
            SettingRow { label: qsTr("Pointer speed"); description: qsTr("%1% — 0% is one-to-one, like Windows without pointer smoothing").arg(Math.round(Number(Settings.values.pointerSpeed) * 100))
                RivenSlider { width: 220; from: -100; to: 100; step: 5; value: Math.round(Number(Settings.values.pointerSpeed) * 100); onMoved: (v) => Settings.set("pointerSpeed", v / 100) } }
            SettingRow { label: qsTr("Pointer acceleration"); description: qsTr("Off keeps every movement 1:1, the way most gaming mice are set up.")
                Row { spacing: 6
                    Repeater { model: [[1, qsTr("Off")], [2, qsTr("Adaptive")]]
                        delegate: PillButton { required property var modelData; text: modelData[1]; selected: Number(Settings.values.pointerProfile) === modelData[0]; onClicked: Settings.set("pointerProfile", modelData[0]) } } } }
        }
    }

    Card {
        title: qsTr("Dock and clock")
        Column {
            width: parent.width
            SettingRow { label: qsTr("Auto-hide the dock"); description: qsTr("Point at the bottom edge to show it.")
                SwitchControl { checked: !!Settings.values.dockAutoHide; onToggled: Settings.set("dockAutoHide", !Settings.values.dockAutoHide) } }
            SettingRow { label: qsTr("Dock icon size"); description: Settings.values.dockIconSize + " px"
                RivenSlider { width: 220; from: 32; to: 64; step: 2; value: Number(Settings.values.dockIconSize); onMoved: (v) => Settings.set("dockIconSize", v) } }
            SettingRow { label: qsTr("24-hour clock")
                SwitchControl { checked: !!Settings.values.clock24h; onToggled: Settings.set("clock24h", !Settings.values.clock24h) } }
            SettingRow { label: qsTr("Show seconds")
                SwitchControl { checked: !!Settings.values.showSeconds; onToggled: Settings.set("showSeconds", !Settings.values.showSeconds) } }
            SettingRow { label: qsTr("Night light"); description: qsTr("Warmer colours at night (%1 K)").arg(Settings.values.nightTemperature)
                SwitchControl { checked: !!Settings.values.nightLight; onToggled: Settings.set("nightLight", !Settings.values.nightLight) } }
        }
    }

    Card {
        title: qsTr("Lock screen clock")
        Column {
            width: parent.width; spacing: 14
            Flow {
                width: parent.width; spacing: 10
                Repeater {
                    model: [
                        { id: "classic", t: qsTr("Classic"), s: "15:33" }, { id: "inverted", t: qsTr("Inverted"), s: "15:33" },
                        { id: "stacked", t: qsTr("Stacked"), s: "15\n33" }, { id: "words", t: qsTr("Words"), s: "three\nthirty-three" },
                        { id: "one", t: qsTr("One"), s: "15" }
                    ]
                    Rectangle {
                        required property var modelData
                        readonly property bool sel: (Settings.values.lockClock || "classic") === modelData.id
                        width: 112; height: 96; radius: Theme.r(14)
                        color: sel ? Theme.accentSoft : lcm.containsMouse ? Theme.raised2 : Theme.surface
                        border.width: sel ? 2 : 1; border.color: sel ? Theme.accentText : Theme.line
                        SelBadge { visible: parent.sel; anchors { right: parent.right; top: parent.top; margins: 6 } }
                        Text {
                            anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 12 }
                            horizontalAlignment: Text.AlignHCenter
                            text: modelData.s; lineHeight: 0.85
                            color: modelData.id === "inverted" ? Theme.muted : Theme.primary
                            font.family: Settings.values.lockFont === "ui" ? Theme.ui : Settings.values.lockFont === "mono" ? Theme.mono : Theme.display
                            font.pixelSize: modelData.id === "words" ? 14 : modelData.id === "stacked" ? 20 : 24
                            font.weight: modelData.id === "stacked" ? Font.Bold : Font.Light
                        }
                        Text { anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.bottom; bottomMargin: 8 }
                               text: modelData.t; color: Theme.muted; font.family: Theme.ui; font.pixelSize: 11 }
                        MouseArea { id: lcm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: Settings.set("lockClock", modelData.id) }
                    }
                }
            }
            SettingRow {
                label: qsTr("Clock font")
                Row { spacing: 8
                    Repeater {
                        model: [{ id: "display", t: "Space Grotesk" }, { id: "ui", t: "Inter" }, { id: "mono", t: "JetBrains Mono" }]
                        PillButton { required property var modelData; text: modelData.t; selected: (Settings.values.lockFont || "display") === modelData.id
                                     onClicked: Settings.set("lockFont", modelData.id) }
                    }
                }
            }
        }
    }

    Card {
        title: qsTr("Fun touches")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Weather on the dock")
                description: qsTr("Real rain and snow from the first place in Weather.")
                icon: "weather-showers"
                Row { spacing: 8
                    PillButton { text: qsTr("Try rain"); onClicked: { Settings.set("dockWeatherPreview", "rain"); previewOff.restart() } }
                    PillButton { text: qsTr("Try snow"); onClicked: { Settings.set("dockWeatherPreview", "snow"); previewOff.restart() } }
                    SwitchControl { checked: !!Settings.values.dockWeather; onToggled: Settings.set("dockWeather", !checked) } }
                Timer { id: previewOff; interval: 15000; onTriggered: Settings.set("dockWeatherPreview", "") }
            }
            SettingRow {
                label: qsTr("Fireflies at night"); icon: "weather-clear-night"
                description: qsTr("Over the wallpaper from 8 pm to 6 am.")
                SwitchControl { checked: !!Settings.values.fireflies; onToggled: Settings.set("fireflies", !checked) }
            }
            SettingRow {
                label: qsTr("Leviathan buddy"); icon: "applications-games"
                description: qsTr("Now and then the Leviathan swims by above the dock. Click it.")
                // turning it on shows it once straight away
                SwitchControl { checked: !!Settings.values.leviathanBuddy
                    onToggled: { const on = !checked; Settings.set("leviathanBuddy", on); if (on) System.playEffect("leviathan") } }
            }
            SettingRow {
                label: qsTr("Charging splash"); icon: "battery-full-charging"
                description: qsTr("A short animation when you plug in.")
                SwitchControl { checked: Settings.values.chargeSplash !== false; onToggled: Settings.set("chargeSplash", !checked) }
            }
            SettingRow {
                label: qsTr("Battery saver"); icon: "battery-low"
                description: qsTr("Below 20 %, effects calm down to save power.")
                SwitchControl { checked: Settings.values.batterySaver !== false; onToggled: Settings.set("batterySaver", !checked) }
            }
            SettingRow {
                label: qsTr("Moon phase"); icon: "weather-clear-night"
                description: qsTr("Tonight's moon next to the clock.")
                SwitchControl { checked: Settings.values.moonPhase !== false; onToggled: Settings.set("moonPhase", !checked) }
            }
            SettingRow {
                label: qsTr("Screen effects"); icon: "games-highscores"
                description: qsTr("Glow in game mode, confetti when updates finish.")
                Row { spacing: 8
                    PillButton { text: qsTr("Try one"); onClicked: System.playEffect("raven") }
                    SwitchControl { checked: Settings.values.funEffects !== false; onToggled: Settings.set("funEffects", !checked) } }
            }
        }
    }

    Card {
        title: qsTr("Themes")
        Column {
            width: parent.width
            spacing: 10
            Text { width: parent.width; wrapMode: Text.Wrap; text: qsTr("Save or load your colour, wallpaper, effects and dock as a file.")
                   font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            Flow {
                width: parent.width
                spacing: 10
                PillButton { text: qsTr("Export theme…"); icon: "document-export"; onClicked: exportDlg.open() }
                PillButton { text: qsTr("Import theme…"); icon: "document-import"; onClicked: importDlg.open() }
                Text { id: themeMsg; width: Math.min(implicitWidth, parent.width); height: 32; elide: Text.ElideRight
                       verticalAlignment: Text.AlignVCenter; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            }
        }
    }
    FileDialog { id: exportDlg; fileMode: FileDialog.SaveFile; defaultSuffix: "riventheme"; nameFilters: ["RIVEN theme (*.riventheme)"]
        onAccepted: themeMsg.text = Settings.exportTo(decodeURIComponent(selectedFile.toString().replace("file://", ""))) ? qsTr("Exported.") : qsTr("Could not write the file.") }
    FileDialog { id: importDlg; nameFilters: ["RIVEN theme (*.riventheme)"]
        onAccepted: themeMsg.text = Settings.importFrom(decodeURIComponent(selectedFile.toString().replace("file://", ""))) ? qsTr("Imported and applied.") : qsTr("Not a RIVEN theme file.") }

    // "This one is chosen": a small violet square with a white tick in the corner of a picture choice.
    component SelBadge: Rectangle {
        width: 20; height: 20; radius: Theme.rounded ? 10 : 0
        color: Theme.accent
        border.width: 1; border.color: Qt.rgba(1, 1, 1, 0.18)
        LineIcon { anchors.centerIn: parent; name: "check"; size: 14; color: Theme.accentInk }
    }
}
