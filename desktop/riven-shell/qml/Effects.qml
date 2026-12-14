import QtQuick
import QtQuick.Particles
import QtQuick.Window
import Riven.Core
import Riven.UI
import "weathercodes.js" as W

// Fun add-ons on a click-through overlay (one per screen, shown only while something plays):
//   gamemode  the screen edges glow violet once (C8)        raven     a raven flies across (C3, "Try one")
//   charging  liquid fills a battery when you plug in (C2)  confetti  after RIVEN Move or updates (C4)
//   leviathan the Leviathan buddy swims along above the dock (B.2)   splash  the Leviathan bursts up (B.3, Konami code)
// Triggered by Shell.playEffect(name), also over D-Bus: busctl --user call org.riven.Shell /Shell org.riven.Shell playEffect s raven
// Also snow on the windows (below): shown while it lies on any window.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    color: "transparent"
    title: "RIVEN Effects"
    // never takes a click or a key: input goes to whatever is below (Wayland: an empty input region)
    flags: Qt.Window | Qt.WindowTransparentForInput
    visible: playing !== "" || snowLayer || shotWindows.length > 0
    onVisibleChanged: if (visible) Qt.callLater(clickThrough)
    property string playing: ""
    readonly property bool allowed: Theme.motion && !Theme.performance && Settings.values.funEffects !== false
    // input region outside the surface = no input anywhere on it (an empty list would make the whole surface take input)
    function clickThrough() { Shell.setInputRegion(win, [{ x: -8, y: -8, width: 1, height: 1 }]) }

    function play(name) {
        if (name === "leviathan") { playBuddy(); return }     // its own switch (leviathanBuddy), see the bottom
        if (!allowed || (!isPrimary && name !== "gamemode")) return
        playing = name
        Qt.callLater(clickThrough)
        if (name === "gamemode") pulse.restart()
        else if (name === "raven") flight.restart()
        else if (name === "splash") lev.splash()
        else if (name === "charging") charge.restart()
        else if (name === "confetti") { cps.running = true; cem.burst(220); done.interval = 3800; done.restart() }
    }
    Connections { target: Shell; function onEffectRequested(name) { win.play(name) } }
    // Plugging in the charger (C2), and the battery saver (B19): below 20 % on battery, effects and the
    // living wallpaper calm down (performance mode) and the power profile goes to power-saver; both come
    // back when you plug in. Only on the primary screen; Settings: batterySaver.
    property string lastBattery: Stats.batteryState
    property bool saverActive: false
    property string saverPrevProfile: ""
    function endSaver() {
        if (!saverActive) return
        saverActive = false
        Theme.batterySaverActive = false
        if (saverPrevProfile) Power.setProfile(saverPrevProfile)
    }
    Connections {
        target: Stats
        function onUpdated() {
            const plugged = Stats.batteryState === "Charging" && win.lastBattery === "Discharging"
            win.lastBattery = Stats.batteryState
            if (win.isPrimary) {
                const low = Stats.batteryState === "Discharging" && Stats.batteryPercent > 0 && Stats.batteryPercent <= 20
                if (Settings.values.batterySaver === false) win.endSaver()
                else if (low && !win.saverActive) {
                    win.saverActive = true; win.saverPrevProfile = Power.profile
                    Theme.batterySaverActive = true
                    if (Power.profiles.indexOf("power-saver") >= 0) Power.setProfile("power-saver")
                } else if (Stats.batteryState !== "Discharging") win.endSaver()
            }
            if (plugged && Settings.values.chargeSplash !== false) win.play("charging")
        }
    }
    Timer { id: done; interval: 1500; onTriggered: { win.playing = ""; cps.running = false } }

    // ---- snow on the windows ----------------------------------------------------------------------------
    // While it snows on the desktop (the real weather of the first place in Weather, or a preview: see Ambient.qml),
    // snow settles on the top edges of the open windows. The KWin script riven-snowcap tells the shell where they
    // are (Shell.windowRects, bottom to top); where a higher window covers an edge, that stretch stays bare. It builds
    // up over a few minutes, falls off a window that is moved, melts after the snowfall, and is hidden over full-screen
    // windows and while a shell panel is open. Off with Settings snowOnWindows = false, and in performance mode.
    readonly property string wxPreview: Shell.weatherPreview || Settings.values.desktopWeatherPreview || ""
    property real wxNow: Date.now()
    Timer { interval: 60000; repeat: true; running: win.snowAllowed; onTriggered: win.wxNow = Date.now() }
    readonly property var wx: Settings.values.desktopWeather || null
    readonly property bool wxFresh: Settings.values.weatherOnDesktop !== false && !!wx && (wxNow - (wx.at || 0)) < 3 * 3600 * 1000
    readonly property string wxKind: wxPreview ? wxPreview : wxFresh ? String(wx.kind) : ""
    readonly property real wxI: wxPreview ? 0.8 : wxFresh ? Math.max(0.3, Math.min(1, Number(wx.intensity) || 0.6)) : 0.6
    readonly property bool snowAllowed: Theme.motion && !Theme.performance && Settings.values.snowOnWindows !== false
    readonly property bool snowing: snowAllowed && wxKind === "snow"
    readonly property real capDepth: 7 + 7 * wxI
    property var snowState: ({})          // window id -> { level, x, y, w, shown, seen }
    property var levels: ({})             // window id -> level (0..1), read by the caps
    property bool snowLeft: false         // some window still has snow on it
    property bool capsShown: false
    property bool falling: false
    // nothing over a full-screen app or game, nor while "show desktop" has put the windows away
    readonly property bool snowHidden: Tasks.fullscreenActive || Tasks.showingDesktop
    readonly property bool snowLayer: snowAllowed && !snowHidden && (capsShown || falling)

    function syncSnow() {
        const g = shellScreen ? shellScreen.geometry : null
        const scr = { x: g ? g.x : 0, y: g ? g.y : 0, width: g ? g.width : win.width, height: g ? g.height : win.height }
        const rects = Shell.windowRects || []
        const now = Date.now(), st = snowState
        for (const r of rects) {
            const s = st[r.id]
            if (!s) { st[r.id] = { level: 0, x: r.x, y: r.y, w: r.w, shown: false, seen: now }; continue }
            // picked up or moved: the snow falls off
            if (r.mv || Math.abs(s.x - r.x) > 2 || Math.abs(s.y - r.y) > 2) {
                if (s.level > 0.06 && s.shown) dropSnow(s.x - scr.x, s.y - scr.y, s.w, capDepth * s.level)
                s.level = 0
            }
            s.x = r.x; s.y = r.y; s.w = r.w; s.seen = now
        }
        const caps = W.snowCaps(rects, scr, capDepth + 4)
        const want = {}
        for (const c of caps) want[c.id] = c
        for (let i = capModel.count - 1; i >= 0; --i) {
            const id = capModel.get(i).wid
            if (!want[id]) { capModel.remove(i); if (st[id]) st[id].shown = false }
        }
        for (const c of caps) {
            const segs = JSON.stringify(c.parts)
            let idx = -1
            for (let i = 0; i < capModel.count; ++i) if (capModel.get(i).wid === c.id) { idx = i; break }
            if (idx < 0) capModel.append({ wid: c.id, cx: c.x, cy: c.y, cw: c.w, segs: segs, sd: W.seedOf(c.id) })
            else {
                const m = capModel.get(idx)
                if (m.cx !== c.x) capModel.setProperty(idx, "cx", c.x)
                if (m.cy !== c.y) capModel.setProperty(idx, "cy", c.y)
                if (m.cw !== c.w) capModel.setProperty(idx, "cw", c.w)
                if (m.segs !== segs) capModel.setProperty(idx, "segs", segs)
            }
            if (st[c.id]) st[c.id].shown = true
        }
        for (const id in st) if (now - st[id].seen > 10 * 60 * 1000 && st[id].level <= 0) delete st[id]
        stepSnow(0)
    }
    // one step of building up (on the windows that show, while it snows) or melting (after)
    function stepSnow(dt) {
        const grow = wxPreview ? 6 : 300 / (0.5 + 0.5 * wxI)
        const melt = wxPreview ? 5 : wxKind === "rain" || wxKind === "thunder" || wxKind === "storm" ? 40 : 150
        const lv = {}
        let left = false, shown = false
        for (const id in snowState) {
            const s = snowState[id]
            if (snowing) { if (s.shown) s.level = Math.min(1, s.level + dt / grow) }
            else s.level = Math.max(0, s.level - dt / melt)
            lv[id] = s.level
            if (s.level > 0) left = true
            if (s.shown && s.level > 0.01) shown = true
        }
        levels = lv; snowLeft = left; capsShown = shown
    }
    function clearSnow() { capModel.clear(); snowState = {}; levels = {}; snowLeft = false; capsShown = false }
    onSnowAllowedChanged: if (!snowAllowed) clearSnow()
    function startSnow() {
        syncSnow()
        // the shell started after KWin sent the windows: ask the KWin script for them again
        if (!(Shell.windowRects || []).length) Shell.invokeKWinShortcut("RIVEN Snowcap Sync")
    }
    onSnowingChanged: if (snowing) startSnow()
    Component.onCompleted: if (snowing) startSnow()       // already snowing when the shell starts
    Timer {
        interval: win.wxPreview ? 200 : 1000; repeat: true; running: win.snowAllowed && (win.snowing || win.snowLeft)
        onTriggered: win.stepSnow(interval / 1000)
    }
    Connections {
        target: Shell
        enabled: win.snowAllowed && (win.snowing || win.snowLeft)
        function onWindowRectsChanged() { win.syncSnow() }
    }
    Item {
        id: capLayer
        anchors.fill: parent
        visible: !win.snowHidden
        opacity: Shell.openPanel === "" ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 180 } }
        // sample windows for the screenshot test hook only (shotScene)
        Repeater {
            model: win.shotWindows
            Rectangle {
                required property var modelData
                x: modelData.x; y: modelData.y; width: modelData.w; height: modelData.h
                radius: Theme.r(8); color: "#17161d"; border.width: 1; border.color: "#34323f"
                Rectangle { width: parent.width; height: 34; radius: Theme.r(8); color: "#25232d"
                    Rectangle { anchors.bottom: parent.bottom; width: parent.width; height: 8; color: parent.color } }
                Text { x: 14; y: 9; text: modelData.t; color: "#d9d6e3"; font.pixelSize: 13; font.family: Theme.ui }
                Repeater { model: 3; Rectangle { required property int index
                    x: parent.width - 30 - index * 26; y: 11; width: 12; height: 12; radius: 6; color: "#4a4757" } }
                Column { x: 18; y: 54; spacing: 12
                    Repeater { model: 5; Rectangle { required property int index
                        width: (index % 2 ? 0.55 : 0.8) * (parent.parent.width - 36); height: 10; radius: 5; color: "#262431" } } }
            }
        }
        Repeater {
            model: ListModel { id: capModel }
            Ambient.SnowCap {
                x: model.cx; width: model.cw
                y: model.cy - seatY + 3
                maxDepth: win.capDepth
                seed: model.sd
                parts: JSON.parse(model.segs)
                level: win.levels[model.wid] || 0
                visible: level > 0.01
            }
        }
    }

    // snow falling off a window: clumps tumble down, a little powder puffs up
    ParticleSystem { id: fallPs; running: win.falling }
    Emitter {
        id: fallChunks; system: fallPs; group: "chunk"; enabled: false
        lifeSpan: 1100; lifeSpanVariation: 250; size: 8; sizeVariation: 4
        velocity: AngleDirection { angle: 90; angleVariation: 60; magnitude: 90; magnitudeVariation: 85 }
        acceleration: PointDirection { y: 900; yVariation: 350 }
    }
    Emitter {
        id: fallPowder; system: fallPs; group: "powder"; enabled: false
        lifeSpan: 1400; lifeSpanVariation: 400; size: 3.5; sizeVariation: 1.5
        velocity: AngleDirection { angle: 270; angleVariation: 85; magnitude: 40; magnitudeVariation: 35 }
        acceleration: PointDirection { y: 240; yVariation: 120; xVariation: 40 }
    }
    ImageParticle { system: fallPs; groups: ["chunk"]; source: W.sprite("flake"); color: "#f6f9ff"; alpha: 1 }
    ImageParticle { system: fallPs; groups: ["powder"]; source: W.sprite("flake"); color: "#ffffff"; alpha: 0.6 }
    property var pendingDrops: []
    function dropSnow(x, y, w, depth) {
        pendingDrops.push({ x: x, y: y, w: w, depth: depth })
        falling = true
        fallDone.restart()
        Qt.callLater(flushDrops)
    }
    function flushDrops() {
        const list = pendingDrops
        pendingDrops = []
        for (const d of list) {
            for (const e of [fallChunks, fallPowder]) { e.x = d.x + 6; e.y = d.y - d.depth; e.width = Math.max(4, d.w - 12); e.height = Math.max(2, d.depth) }
            fallChunks.burst(Math.round(Math.max(5, d.w / 12)))
            fallPowder.burst(Math.round(Math.max(6, d.w / 9)))
        }
    }
    Timer { id: fallDone; interval: 1900; onTriggered: win.falling = false }

    // Screenshot test hook (RIVEN_SHOT, src/main.cpp): "snow" = snow preview on sample windows (the top one covers
    // part of another's edge), "snowfall" = the same with one window moved just before the photo (run with
    // SHOT_DELAY=6000), "rain" = rain preview (the snow melts). Any other scene ends the preview.
    property var shotWindows: []
    function shotScene(scene) {
        const W_ = win.width, H_ = win.height
        const sample = [
            { id: "a", t: "Files", x: 0.07 * W_, y: 0.22 * H_, w: 0.44 * W_, h: 0.46 * H_ },
            { id: "b", t: "Text Editor", x: 0.36 * W_, y: 0.4 * H_, w: 0.34 * W_, h: 0.36 * H_ },
            { id: "c", t: "Terminal", x: 0.27 * W_, y: 0.13 * H_, w: 0.2 * W_, h: 0.24 * H_ },
            { id: "d", t: "Music", x: 0.56 * W_, y: 0.1 * H_, w: 0.2 * W_, h: 0.22 * H_ }
        ].map(r => Object.assign(r, { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) }))
        if (scene !== "snow" && scene !== "snowfall" && scene !== "rain") {
            shotWindows = []; Shell.setWindowRects("[]"); Shell.previewWeather(""); return
        }
        shotWindows = sample
        Shell.setWindowRects(JSON.stringify(sample))
        Shell.previewWeather(scene === "rain" ? "rain" : "snow")
        if (scene === "snowfall") shotMove.restart()
    }
    Timer {
        id: shotMove; interval: 5650
        onTriggered: {
            const moved = win.shotWindows.map(r => r.id === "b" ? Object.assign({}, r, { x: r.x + 70, y: r.y + 60 }) : r)
            win.shotWindows = moved
            Shell.setWindowRects(JSON.stringify(moved))
        }
    }

    // ---- game mode: violet glow sweeps in from every edge and fades ------------------------------
    Item {
        id: glow
        anchors.fill: parent; opacity: 0
        Repeater {
            model: [{ a: "top" }, { a: "bottom" }, { a: "left" }, { a: "right" }]
            Rectangle {
                required property var modelData
                readonly property bool horiz: modelData.a === "top" || modelData.a === "bottom"
                width: horiz ? glow.width : 140; height: horiz ? 140 : glow.height
                x: modelData.a === "right" ? glow.width - width : 0; y: modelData.a === "bottom" ? glow.height - height : 0
                gradient: Gradient {
                    orientation: parent && horiz ? Gradient.Vertical : Gradient.Horizontal
                    GradientStop { position: 0; color: modelData.a === "top" || modelData.a === "left" ? Theme.alpha(Theme.accent, 0.55) : "transparent" }
                    GradientStop { position: 1; color: modelData.a === "bottom" || modelData.a === "right" ? Theme.alpha(Theme.accent, 0.55) : "transparent" }
                }
            }
        }
        Text { anchors.centerIn: parent; text: qsTr("GAME MODE"); font.family: Theme.mono; font.pixelSize: 22; font.letterSpacing: 10; color: Theme.primary
               style: Text.Outline; styleColor: Theme.alpha(Theme.accent, 0.6) }
    }
    SequentialAnimation {
        id: pulse
        NumberAnimation { target: glow; property: "opacity"; from: 0; to: 1; duration: 220; easing.type: Easing.OutCubic }
        NumberAnimation { target: glow; property: "opacity"; to: 0; duration: 1100; easing.type: Easing.InCubic }
        ScriptAction { script: win.playing = "" }
    }

    // ---- raven flight ------------------------------------------------------------------------------
    Item {
        id: raven
        width: 180; height: 120; visible: win.playing === "raven"
        property real flap: 0
        SequentialAnimation on flap { running: raven.visible; loops: Animation.Infinite
            NumberAnimation { to: 1; duration: 170; easing.type: Easing.InOutSine } NumberAnimation { to: 0; duration: 170; easing.type: Easing.InOutSine } }
        // wings (scaled vertically to flap), body, beak, violet eye
        Canvas {
            anchors.fill: parent
            property real f: raven.flap
            onFChanged: requestPaint()
            onPaint: {
                const c = getContext("2d"); c.reset()
                const up = 1 - 2 * f        // +1 wings up, -1 wings down
                c.fillStyle = "#0b0b12"; c.strokeStyle = Theme.accentText; c.lineWidth = 1.2
                c.beginPath()               // far wing
                c.moveTo(80, 60); c.lineTo(110, 60 - 46 * up); c.lineTo(126, 60 - 40 * up); c.lineTo(104, 64); c.closePath(); c.fill(); c.stroke()
                c.beginPath()               // body + tail + head
                c.moveTo(18, 66); c.lineTo(40, 56); c.lineTo(58, 54); c.lineTo(110, 58); c.lineTo(160, 52); c.lineTo(150, 66); c.lineTo(162, 76)
                c.lineTo(110, 72); c.lineTo(60, 74); c.lineTo(40, 70); c.closePath(); c.fill(); c.stroke()
                c.beginPath()               // near wing
                c.moveTo(70, 62); c.lineTo(96, 62 - 58 * up); c.lineTo(120, 62 - 52 * up); c.lineTo(108, 62 - 30 * up); c.lineTo(132, 62 - 26 * up); c.lineTo(98, 68); c.closePath(); c.fill(); c.stroke()
                c.fillStyle = Theme.accentText; c.beginPath(); c.arc(44, 60, 2.6, 0, Math.PI * 2); c.fill()
            }
        }
    }
    SequentialAnimation {
        id: flight
        ScriptAction { script: { raven.x = win.width + 40; raven.y = win.height * 0.62 } }
        ParallelAnimation {
            NumberAnimation { target: raven; property: "x"; to: -240; duration: 4200; easing.type: Easing.InOutSine }
            SequentialAnimation {
                NumberAnimation { target: raven; property: "y"; to: win.height * 0.3; duration: 2100; easing.type: Easing.OutSine }
                NumberAnimation { target: raven; property: "y"; to: win.height * 0.18; duration: 2100; easing.type: Easing.InSine }
            }
        }
        ScriptAction { script: win.playing = "" }
    }

    // ---- charging splash ----------------------------------------------------------------------------
    Item {
        id: batt
        anchors.centerIn: parent; width: 120; height: 200; visible: win.playing === "charging"; opacity: 0; scale: 0.9
        property real level: 0
        Rectangle { anchors.horizontalCenter: parent.horizontalCenter; y: -12; width: 40; height: 14; radius: Theme.r(4); color: Theme.alpha(Theme.primary, 0.5) }
        Rectangle {
            id: shell; anchors.fill: parent; radius: Theme.r(26); color: Theme.alpha("#000000", 0.45); border.width: 3; border.color: Theme.alpha(Theme.primary, 0.55); clip: true
            Rectangle {
                anchors.bottom: parent.bottom; width: parent.width; height: parent.height * batt.level
                gradient: Gradient { GradientStop { position: 0; color: Theme.accentText } GradientStop { position: 1; color: Theme.accent } }
                Rectangle {   // the liquid's wavy top
                    width: parent.width * 1.6; height: 30; radius: 15; y: -12; color: Theme.accentText; opacity: 0.6
                    SequentialAnimation on x { running: batt.visible; loops: Animation.Infinite
                        NumberAnimation { from: -batt.width * 0.6; to: 0; duration: 900; easing.type: Easing.InOutSine }
                        NumberAnimation { to: -batt.width * 0.6; duration: 900; easing.type: Easing.InOutSine } }
                }
            }
            Text { anchors.centerIn: parent; text: Math.round(Stats.batteryPercent) + "%"; font.family: Theme.display; font.pixelSize: 30; color: "white" }
        }
    }
    SequentialAnimation {
        id: charge
        ScriptAction { script: batt.level = 0 }
        ParallelAnimation {
            NumberAnimation { target: batt; property: "opacity"; to: 1; duration: 220 }
            NumberAnimation { target: batt; property: "scale"; to: 1; duration: 320; easing.type: Easing.OutBack }
        }
        NumberAnimation { target: batt; property: "level"; to: Math.max(0.08, Stats.batteryPercent / 100); duration: 1000; easing.type: Easing.OutCubic }
        PauseAnimation { duration: 600 }
        NumberAnimation { target: batt; property: "opacity"; to: 0; duration: 350 }
        ScriptAction { script: win.playing = "" }
    }

    // ---- confetti -------------------------------------------------------------------------------------
    ParticleSystem { id: cps; running: false }
    Emitter {
        id: cem; system: cps; enabled: false
        x: win.width * 0.5 - 100; y: win.height * 0.35; width: 200; height: 10
        lifeSpan: 3000; lifeSpanVariation: 700; size: 10; sizeVariation: 5
        velocity: AngleDirection { angle: 270; angleVariation: 75; magnitude: 760; magnitudeVariation: 300 }
        acceleration: PointDirection { y: 900 }
    }
    ItemParticle {
        system: cps; fade: true
        delegate: Rectangle { width: 10; height: 6; radius: Theme.r(1.5); rotation: Math.random() * 360
                              color: ["#A879FF", "#713BDE", "#E8E5F0", "#4FD1A1", "#E6C26A", "#7AA7FF"][Math.floor(Math.random() * 6)] }
    }

    // ---- the Leviathan (Leviathan.qml): the buddy (B.2) and the Konami splash (B.3) ------------------------------
    // Buddy: Settings leviathanBuddy (off by default), primary screen only. One long wait timer (7-13 min) is all that
    // runs while it is away. Never over a full-screen app, in game mode, on a locked screen, or without motion; if one
    // of those starts while it swims, it is gone at once. While it swims the overlay takes clicks on its body only
    // (a few rectangles along it, refreshed 10x a second); everywhere else stays click-through.
    readonly property bool buddyMotion: Theme.motion && !Theme.performance
    readonly property bool buddyOn: isPrimary && !!Settings.values.leviathanBuddy && buddyMotion
    readonly property bool buddyBlocked: !buddyMotion || Tasks.fullscreenActive || !!Settings.values.gameMode || Shell.screenLocked
    readonly property real dockRoom: Settings.values.dockAutoHide ? 14
                                     : Math.round(54 * Math.max(0.8, Math.min(1.35, (Number(Settings.values.dockIconSize) || 44) / 44))) + 12
    function playBuddy() {
        if (!isPrimary || buddyBlocked || lev.out) return
        playing = "leviathan"
        Qt.callLater(clickThrough)
        lev.swim()
    }
    function buddyGone() { if (lev.out) lev.stop(); if (playing === "leviathan") playing = "" }
    onBuddyBlockedChanged: if (buddyBlocked && playing === "leviathan") buddyGone()
    onBuddyOnChanged: if (!buddyOn && playing === "leviathan") buddyGone()
    onPlayingChanged: if (playing !== "leviathan" && playing !== "splash" && lev.out) lev.stop()
    Timer {
        id: buddyWait
        running: win.buddyOn
        repeat: true
        interval: 420000 + Math.floor(Math.random() * 360000)
        onTriggered: {
            const busy = win.buddyBlocked || win.playing !== "" || Shell.openPanel !== ""
            interval = busy ? 60000 + Math.floor(Math.random() * 120000) : 420000 + Math.floor(Math.random() * 360000)
            if (!busy) win.playBuddy()
        }
    }
    Timer {
        interval: 100; repeat: true; triggeredOnStart: true
        running: lev.mode === "swim"
        onTriggered: Shell.setInputRegion(win, lev.inputRects())
    }
    Leviathan {
        id: lev
        anchors.fill: parent
        dockTop: win.dockRoom
        onModeChanged: if (mode !== "swim") win.clickThrough()
        onFinished: if (win.playing === "leviathan" || win.playing === "splash") win.playing = ""
    }
}
