import QtQuick
import Riven.Core
import Riven.UI

// Gaming Center: "ready to play" checks with Fix buttons, games from Steam, Heroic (Epic, GOG) and
// Lutris, RIVEN game mode, one-click launchers (Steam from Debian, the rest from Flathub for this
// account), Proton, overlay and extra tools. Back end: /usr/lib/riven/riven-games.
RivenPage {
    id: page
    title: qsTr("Gaming Center")
    subtitle: qsTr("All your games, Game mode and Proton in one place.")
    property bool confirmSteam: false
    Component.onCompleted: Games.refresh()
    readonly property var comps: Games.status.components || ({})
    readonly property var checks: Games.status.checks || []
    readonly property int toFix: checks.filter(c => c.state === "warn").length
    readonly property bool noPad: checks.some(c => c.id === "controller" && c.state !== "ok")

    function fix(c) {
        if (c.fix.indexOf("page:") === 0) win.openPage(c.fix.substring(5))
        else if (c.fix === "steam") page.confirmSteam = true
        else if (c.fix === "proton-default") Games.setProtonForAll()
        else Games.installComponent(c.fix, false)
    }
    function busyText(id, idle) {
        if (Games.busy !== id) return idle
        return Games.progress > 0 ? qsTr("Installing… %1%").arg(Math.round(Games.progress * 100)) : qsTr("Installing…")
    }

    // ---- game mode hero -------------------------------------------------------------
    HeroCard {
        tint: Theme.accent
        tintStrength: Games.gameMode ? 0.35 : 0.08
        border.color: Games.gameMode ? Theme.alpha(Theme.accent, 0.8) : Theme.line
        badgeSize: 44
        title: Games.gameMode ? qsTr("Game mode is on") : qsTr("Game mode")
        detail: qsTr("Boosts CPU and GPU while you play. Now: %1 · %2")
                .arg(Games.status.powerProfile || qsTr("unknown"))
                .arg((Games.status.gpus || []).length ? Games.status.gpus.join(", ") : qsTr("no Vulkan GPU"))
        detailColor: Theme.muted
        badge: Glyph { name: "input-gaming"; size: 44 }
        actions: SwitchControl {
            checked: Games.gameMode; enabled: Games.busy === "" && !!page.comps.gamemode && page.comps.gamemode.installed
            onToggled: Games.setGameMode(!checked)
        }
    }

    Text {
        visible: Games.message.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Games.message; font.family: Theme.ui; font.pixelSize: 13
        color: Games.messageIsError ? Theme.warn : Theme.ok
    }

    // Steam licence: asked before Steam is installed (from the checklist or the launcher list)
    Rectangle {
        visible: page.confirmSteam
        width: parent.width; height: steamCol.implicitHeight + 28; radius: Theme.r(12)
        color: Theme.alpha(Theme.warn, 0.08); border.width: 1; border.color: Theme.alpha(Theme.warn, 0.4)
        Column {
            id: steamCol
            x: 16; y: 14; width: parent.width - 32; spacing: 10
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                   text: qsTr("Steam is closed-source software from Valve. Installing it means you accept the Steam Subscriber Agreement. Your password is needed once.") }
            Row { spacing: 8
                PillButton { text: qsTr("I accept: install Steam"); primary: true; onClicked: { page.confirmSteam = false; Games.installComponent("steam", true) } }
                PillButton { text: qsTr("Cancel"); onClicked: page.confirmSteam = false } }
        }
    }

    // ---- ready to play ------------------------------------------------------------------
    Card {
        visible: page.checks.length > 0
        title: page.toFix === 0 ? qsTr("Ready to play") : page.toFix === 1 ? qsTr("Ready to play · 1 thing to fix") : qsTr("Ready to play · %1 things to fix").arg(page.toFix)
        Column {
            width: parent.width
            Repeater {
                model: page.checks
                SettingRow {
                    required property var modelData
                    label: modelData.title; description: modelData.detail
                    icon: modelData.state === "ok" ? "emblem-ok" : modelData.state === "warn" ? "dialog-warning" : "dialog-information"
                    Row { spacing: 8
                        Rectangle { width: 8; height: 8; radius: Theme.r(4); anchors.verticalCenter: parent.verticalCenter
                                    color: modelData.state === "ok" ? Theme.ok : modelData.state === "warn" ? Theme.warn : Theme.muted }
                        PillButton {
                            visible: !!modelData.fix
                            text: page.busyText(modelData.fix, modelData.fixLabel || qsTr("Fix"))
                            enabled: Games.busy === ""
                            onClicked: page.fix(modelData)
                        }
                    }
                }
            }
            Text {
                visible: page.noPad
                width: parent.width; wrapMode: Text.Wrap; topPadding: 8
                font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                text: qsTr("Pairing a pad: hold its pairing button until the light flashes (Xbox: the small button on top · PlayStation: Share + PS · Switch: the sync button), then choose it under Bluetooth.")
            }
            PillButton { text: qsTr("Check again"); icon: "view-refresh"; enabled: Games.busy === ""; onClicked: Games.refresh() }
        }
    }

    // ---- library ------------------------------------------------------------------------
    Card {
        title: (Games.games.length === 1 ? qsTr("Library · 1 game") : qsTr("Library · %1 games").arg(Games.games.length))
        Column {
            width: parent.width; spacing: 12
            Text {
                visible: Games.loaded && Games.games.length === 0
                width: parent.width; wrapMode: Text.Wrap
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                text: qsTr("No games yet. Get Steam, Heroic or Lutris below, then install a game. It shows up here.")
            }
            Flow {
                width: parent.width; spacing: 14
                Repeater {
                    model: Games.games
                    delegate: Rectangle {
                        id: cover
                        required property var modelData
                        width: 150; height: 225; radius: Theme.r(12); clip: true
                        color: Theme.surface; border.width: 1; border.color: cma.containsMouse ? Theme.accentText : Theme.line
                        Rectangle {
                            anchors.fill: parent; radius: Theme.r(12)
                            gradient: Gradient {
                                GradientStop { position: 0; color: Qt.hsla(((cover.modelData.name.length * 37) % 360) / 360, 0.45, 0.28, 1) }
                                GradientStop { position: 1; color: Theme.voidc }
                            }
                        }
                        Image { anchors.fill: parent; source: cover.modelData.art ? "file://" + cover.modelData.art : ""; fillMode: Image.PreserveAspectCrop; asynchronous: true }
                        Rectangle {
                            anchors { left: parent.left; right: parent.right; bottom: parent.bottom }
                            height: 74
                            gradient: Gradient { GradientStop { position: 0; color: "transparent" } GradientStop { position: 1; color: Theme.alpha(Theme.voidc, 0.95) } }
                        }
                        Text { x: 10; y: parent.height - 52; width: parent.width - 20; elide: Text.ElideRight; text: cover.modelData.name
                               font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { x: 10; y: parent.height - 32; text: cover.modelData.source === "steam" ? "Steam" : cover.modelData.source === "heroic" ? "Heroic" : "Lutris"
                               font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
                        Rectangle {
                            visible: cma.containsMouse
                            anchors.centerIn: parent; width: 64; height: 64; radius: Theme.r(32); color: Theme.accent
                            Glyph { anchors.centerIn: parent; name: "media-playback-start"; size: 26 }
                        }
                        MouseArea { id: cma; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                    onClicked: Games.launch(cover.modelData.source, cover.modelData.id) }
                    }
                }
            }
            PillButton { text: qsTr("Refresh library"); icon: "view-refresh"; onClicked: Games.refresh() }
        }
    }

    // ---- classic games (KDE games as RIVEN apps: wrappers.json, org.riven.<game>.desktop) ---------------
    readonly property var classics: {
        void Apps.count   // revision: re-read when the app list changes
        return ["solitaire", "minesweeper", "mahjong", "sudoku", "reversi", "breakout", "blocks", "snake", "chess", "fourinrow"]
            .map(g => Apps.entry("org.riven." + g + ".desktop") || ({}))
            .filter(e => !!e.appId)
    }
    Card {
        visible: page.classics.length > 0
        title: qsTr("Classic games")
        Flow {
            width: parent.width; spacing: 10
            Repeater {
                model: page.classics
                delegate: Rectangle {
                    id: cg
                    required property var modelData
                    width: 112; height: 104; radius: Theme.r(10)
                    color: cgm.containsMouse ? Theme.alpha(Theme.accent, 0.10) : Theme.surface
                    border.width: 1; border.color: cgm.containsMouse ? Theme.accentText : Theme.line
                    AppIcon { anchors.horizontalCenter: parent.horizontalCenter; y: 16; name: cg.modelData.iconName; size: 44 }
                    Text { x: 6; y: 70; width: parent.width - 12; horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
                           text: cg.modelData.name; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                    MouseArea { id: cgm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                onClicked: if (!Apps.launch(cg.modelData.appId)) { Apps.reload(); Apps.launch(cg.modelData.appId) } }
                }
            }
        }
    }

    // ---- get games: launchers ------------------------------------------------------------------
    Card {
        title: qsTr("Get games")
        Column {
            width: parent.width
            Repeater {
                model: [
                    { id: "steam", desc: qsTr("Valve's store. Runs most Windows games with Proton. Closed-source: you accept Valve's terms."), icon: "steam" },
                    { id: "heroic", desc: qsTr("Your Epic Games, GOG and Amazon games. From Flathub, no password needed."), icon: "applications-games" },
                    { id: "lutris", desc: qsTr("Battle.net, EA, Ubisoft and older games, with install scripts from its community."), icon: "lutris" },
                    { id: "prism", desc: qsTr("Minecraft: Java Edition. Needs a Microsoft account that owns Minecraft. From Flathub."), icon: "applications-games" },
                    { id: "retroarch", desc: qsTr("Old consoles like NES, SNES, Game Boy and PlayStation. Bring your own game files. From Flathub."), icon: "input-gaming" },
                    { id: "bottles", desc: qsTr("Runs Windows games and programs outside Steam, each in its own box. From Flathub."), icon: "wine" }
                ]
                delegate: SettingRow {
                    required property var modelData
                    readonly property var c: page.comps[modelData.id] || ({ name: modelData.id, installed: false })
                    label: c.name
                    description: modelData.desc
                    icon: modelData.icon
                    Row { spacing: 8
                        Text { visible: c.installed; text: qsTr("Installed"); color: Theme.ok; font.family: Theme.ui; font.pixelSize: 13; anchors.verticalCenter: parent.verticalCenter }
                        PillButton { visible: c.installed; text: qsTr("Open"); enabled: Games.busy === ""; onClicked: Games.openLauncher(modelData.id) }
                        PillButton { visible: !c.installed; enabled: Games.busy === ""
                                     text: Games.busy === modelData.id ? (c.flathub ? qsTr("Downloading…") : page.busyText(modelData.id, "")) : (c.flathub ? qsTr("Get") : qsTr("Install"))
                                     onClicked: modelData.id === "steam" ? page.confirmSteam = true
                                              : c.flathub ? Games.getApp(modelData.id) : Games.installComponent(modelData.id, false) } }
                }
            }
        }
    }

    // ---- Windows games --------------------------------------------------------------------------------
    Card {
        title: qsTr("Windows games")
        Column {
            width: parent.width; spacing: 10
            Text {
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                text: qsTr("Games from Steam, Epic or GOG: install them through Steam or Heroic. They set up everything for you.\nOther Windows games and programs (.exe): double-click them in File Explorer. RIVEN runs them with Wine.")
            }
            Text {
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                text: qsTr("Some online games block Linux with their anti-cheat. ProtonDB shows how well a game runs before you buy it.")
            }
            PillButton { text: qsTr("Check a game on ProtonDB"); icon: "internet-web-browser"; onClicked: Qt.openUrlExternally("https://www.protondb.com") }
        }
    }

    // ---- Proton -----------------------------------------------------------------------------------
    Card {
        title: qsTr("Proton")
        Column {
            width: parent.width; spacing: 6
            Text {
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                text: qsTr("Runs Windows games on Steam. GE-Proton adds fixes for some games.")
            }
            SettingRow {
                visible: !!page.comps.steam && page.comps.steam.installed
                label: qsTr("Proton for all games")
                description: Games.status.protonAll === "on" ? qsTr("On. Steam can try Proton for games without a native Linux version.")
                           : Games.status.protonAll === "off" ? qsTr("Steam only runs the Windows games it has tested. Close Steam, then turn this on.")
                           : qsTr("Open Steam once and sign in first.")
                icon: "applications-games"
                PillButton { visible: Games.status.protonAll === "off"; text: Games.busy === "proton-default" ? qsTr("Working…") : qsTr("Turn on")
                             primary: true; enabled: Games.busy === ""; onClicked: Games.setProtonForAll() }
            }
            Repeater {
                model: Games.proton
                delegate: SettingRow { required property var modelData; label: modelData.name; description: modelData.source === "custom" ? qsTr("Community build") : qsTr("Valve"); icon: "applications-games" }
            }
            Flow {
                width: parent.width
                spacing: 12; topPadding: 6
                PillButton { text: Games.busy === "GE-Proton" ? qsTr("Downloading… %1%").arg(Math.round(Games.progress * 100)) : qsTr("Get GE-Proton")
                             enabled: Games.busy === ""; onClicked: Games.installProtonGE() }
            }
        }
    }

    // ---- performance ------------------------------------------------------------------------------------
    Card {
        title: qsTr("Performance")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Game mode by itself")
                description: qsTr("Turns on when you start a game from this page, and off again a minute or two after you stop playing.")
                icon: "input-gaming"
                SwitchControl { checked: Games.status.autoGameMode !== false; enabled: Games.busy === ""
                                onToggled: Games.setAutoGameMode(!checked) }
            }
            SettingRow {
                label: qsTr("Game mode for games started in Steam")
                description: qsTr("In Steam, right-click a game → Properties → Launch options, and paste this.")
                icon: "steam"
                Row { spacing: 8
                    Text { anchors.verticalCenter: parent.verticalCenter; text: "gamemoderun %command%"; font.family: Theme.mono; font.pixelSize: 12; color: Theme.accentText }
                    PillButton { text: qsTr("Copy"); onClicked: Games.copyText("gamemoderun %command%") } }
            }
            SettingRow {
                label: qsTr("FPS overlay")
                description: qsTr("MangoHud shows FPS and CPU/GPU load in games. Starts with your next sign-in. Right Shift + F12 hides it.")
                icon: "utilities-system-monitor"
                Row { spacing: 8
                    PillButton { text: qsTr("Settings"); onClicked: Security.launchTool("", "goverlay") }
                    SwitchControl { anchors.verticalCenter: parent.verticalCenter; checked: !!Games.status.overlay; enabled: Games.busy === ""
                                    onToggled: Games.setOverlay(!checked) } }
            }
        }
    }

    // ---- more tools -----------------------------------------------------------------------------------
    Card {
        title: qsTr("More tools")
        Column {
            width: parent.width
            Repeater {
                model: [
                    { id: "wine", desc: qsTr("Open Windows apps, shortcuts and installers from Files. For separate app environments, use Bottles."), icon: "wine" },
                    { id: "wine-media", desc: qsTr("Add 32-bit and 64-bit audio and video libraries for missing sound, cutscenes or video playback. Restart the app after installing."), icon: "audio-x-generic" },
                    { id: "gamescope", desc: qsTr("Upscaling, frame limit and HDR for games."), icon: "video-display" },
                    { id: "corectrl", desc: qsTr("Tunes AMD graphics clocks, fans and power."), icon: "cpu" },
                    { id: "vkbasalt", desc: qsTr("A sharper picture in Vulkan games."), icon: "color-management" }
                ]
                delegate: SettingRow {
                    required property var modelData
                    readonly property var c: page.comps[modelData.id] || ({ name: modelData.id, installed: false })
                    label: c.name
                    description: modelData.desc
                    icon: modelData.icon
                    Row { spacing: 8
                        Text { visible: c.installed; text: qsTr("Installed"); color: Theme.ok; font.family: Theme.ui; font.pixelSize: 13; anchors.verticalCenter: parent.verticalCenter }
                        PillButton { visible: !c.installed; enabled: Games.busy === ""
                                     text: page.busyText(modelData.id, qsTr("Install"))
                                     onClicked: Games.installComponent(modelData.id, false) } }
                }
            }
        }
    }
}
