import QtQuick
import QtQuick.Particles
import Riven.Core
import Riven.UI
import "weathercodes.js" as W

// Weather on the dock. Whenever it snows on the desktop (the real weather of the first place in Weather,
// Settings.desktopWeather, or a desktop preview), snow settles on top of the dock's islands like on the windows
// and widgets (the same Ambient.SnowCap), and melts after. The fun add-on C1 (dockWeather, off by default) adds the
// weather around the dock: drops fall onto it, splash on its top edge and run down the glass; flakes drift down onto
// it. The add-on asks Open-Meteo every 20 minutes, only while switched on and only with that place
// (PRIVACY_CHARTER.md §2). Settings: dockWeather, dockWeatherPreview (the dock only), desktopWeatherPreview (all).
Item {
    id: root
    property Item bar                         // the dock's islands (a Row), in this item's coordinates
    property bool paused: false               // the dock is auto-hidden: particles and drops stop
    readonly property bool allowed: Theme.motion && !Theme.performance
    readonly property bool on: !!Settings.values.dockWeather && allowed
    readonly property string preview: Settings.values.dockWeatherPreview || ""
    readonly property string desktopPreview: Shell.weatherPreview || Settings.values.desktopWeatherPreview || ""
    property string live: "clear"
    property real liveIntensity: 0
    property real now: Date.now()
    Timer { interval: 60000; repeat: true; running: root.allowed && !!root.wx && Settings.values.weatherOnDesktop !== false; onRunningChanged: if (running) root.now = Date.now(); onTriggered: root.now = Date.now() }
    readonly property var wx: Settings.values.desktopWeather || null
    readonly property bool wxOn: Settings.values.weatherOnDesktop !== false && !!wx && (now - (wx.at || 0)) < 3 * 3600 * 1000
    // the desktop's weather: snow on the dock follows it, as on the windows
    readonly property string desktopKind: desktopPreview ? (desktopPreview === "storm" ? "rain" : desktopPreview)
                                          : wxOn ? (wx.kind === "thunder" ? "rain" : String(wx.kind)) : "clear"
    // the falling weather around the dock: the add-on or its preview (a desktop preview already snows behind the dock;
    // a second snowfall here would only bunch up the flakes above it)
    readonly property string kind: !allowed ? "clear" : preview || (on ? live : "clear")
    readonly property real intensity: preview || desktopPreview ? 0.8 : on ? liveIntensity : wxOn ? Math.max(0.3, Math.min(1, Number(wx.intensity) || 0.6)) : 0.6
    readonly property bool raining: kind === "rain"
    readonly property bool snowing: kind === "snow"
    readonly property bool settling: allowed && (snowing || desktopKind === "snow")
    readonly property bool fast: !!(preview || desktopPreview)
    readonly property real barTop: bar ? bar.y : height
    property real level: 0                    // snow on the dock: 0 bare .. 1 full
    visible: allowed && (raining || snowing || level > 0.005)

    property int refreshId: 0
    function clearForecast() {
        root.live = "clear"
        root.liveIntensity = 0
    }
    onOnChanged: if (!on) {
        ++root.refreshId
        root.clearForecast()
    }
    function load() {
        const requestId = ++root.refreshId
        const place = Settings.weatherPlace()       // first place in KDE Weather (else the old RIVEN Weather place)
        if (!place.lat && !place.lon) { root.clearForecast(); return }
        const x = new XMLHttpRequest()
        x.onreadystatechange = () => {
            if (x.readyState !== XMLHttpRequest.DONE || requestId !== root.refreshId || !root.on) return
            if (x.status !== 200) { root.clearForecast(); return }
            try {
                const c = JSON.parse(x.responseText).current, w = c.weather_code
                if (typeof w !== "number" || w < 0 || w > 99) { root.clearForecast(); return }
                root.live = (w >= 71 && w <= 77) || w === 85 || w === 86 ? "snow" : (w >= 51 && w <= 67) || (w >= 80 && w <= 82) || w >= 95 ? "rain" : "clear"
                root.liveIntensity = Math.min(1, 0.35 + (c.precipitation || 0) / 4)
            } catch (e) { root.clearForecast() }
        }
        x.open("GET", "https://api.open-meteo.com/v1/forecast?latitude=" + Number(place.lat).toFixed(4) + "&longitude=" + Number(place.lon).toFixed(4)
               + "&current=weather_code,precipitation")
        x.send()
    }
    Timer { interval: 20 * 60 * 1000; repeat: true; triggeredOnStart: true; running: root.on && !root.preview; onTriggered: root.load() }

    // snow builds up over a few minutes while it snows (seconds in a preview) and melts after it stops
    Timer {
        interval: root.fast ? 200 : 1000; repeat: true; running: root.settling || root.level > 0
        onTriggered: {
            const dt = interval / 1000
            if (root.settling) root.level = Math.min(1, root.level + dt / (root.fast ? 6 : 280 / (0.5 + 0.5 * root.intensity)))
            else root.level = Math.max(0, root.level - dt / (root.fast ? 5 : root.raining || root.desktopKind === "rain" ? 40 : 150))
        }
    }

    // ---- falling rain and snow in the band just above the dock ------------------------------------
    ParticleSystem { id: ps; running: root.visible && (root.raining || root.snowing); paused: Tasks.fullscreenActive || root.paused }
    Emitter {
        system: ps; group: "rain"; enabled: root.raining
        x: root.bar ? root.bar.x - 30 : 0; y: root.barTop - 130; width: root.bar ? root.bar.width + 40 : 0; height: 4
        emitRate: 14 + 40 * root.intensity; lifeSpan: 400; size: 22; sizeVariation: 6
        velocity: PointDirection { x: 70; xVariation: 10; y: 640; yVariation: 80 }
    }
    ImageParticle { system: ps; groups: ["rain"]; source: W.sprite("streak"); autoRotation: true; color: "#dbe6ff"; alpha: 0.55; alphaVariation: 0.15 }
    Emitter {
        system: ps; group: "snow"; enabled: root.snowing
        x: root.bar ? root.bar.x - 20 : 0; y: root.barTop - 150; width: root.bar ? root.bar.width + 40 : 0; height: 4
        emitRate: 5 + 12 * root.intensity; lifeSpan: 3400; size: 5; sizeVariation: 2.5
        velocity: PointDirection { y: 46; yVariation: 12; xVariation: 8 }
    }
    Emitter {
        system: ps; group: "snowBig"; enabled: root.snowing
        x: root.bar ? root.bar.x - 20 : 0; y: root.barTop - 150; width: root.bar ? root.bar.width + 40 : 0; height: 4
        emitRate: 1 + 3 * root.intensity; lifeSpan: 2200; size: 11; sizeVariation: 4
        velocity: PointDirection { y: 75; yVariation: 15; xVariation: 10 }
    }
    Wander { system: ps; groups: ["snow", "snowBig"]; affectedParameter: Wander.Velocity; xVariance: 22; pace: 18 }
    ImageParticle { system: ps; groups: ["snow"]; source: W.sprite("flake"); color: "#ffffff"; alpha: 0.85; alphaVariation: 0.15 }
    ImageParticle { system: ps; groups: ["snowBig"]; source: W.sprite("bokeh"); color: "#ffffff"; alpha: 0.6 }
    // drops and flakes end on the glass
    Age { system: ps; groups: ["rain", "snow", "snowBig"]; x: root.bar ? root.bar.x : 0; y: root.barTop; width: root.bar ? root.bar.width : 0; height: 60; lifeLeft: 0; once: true }
    Emitter {
        system: ps; group: "splash"; enabled: root.raining
        x: root.bar ? root.bar.x + 14 : 0; y: root.barTop - 2; width: root.bar ? Math.max(1, root.bar.width - 28) : 1; height: 2
        emitRate: 10 + 30 * root.intensity; lifeSpan: 360; lifeSpanVariation: 120; size: 3; sizeVariation: 1.5
        velocity: AngleDirection { angle: 270; angleVariation: 60; magnitude: 70; magnitudeVariation: 40 }
        acceleration: PointDirection { y: 480 }
    }
    ImageParticle { system: ps; groups: ["splash"]; source: W.sprite("drop"); color: "#eaf2ff"; alpha: 0.8 }

    // ---- droplets running down the dock's glass ------------------------------------------------------
    Item {
        x: root.bar ? root.bar.x : 0; y: root.barTop; width: root.bar ? root.bar.width : 0; height: root.bar ? root.bar.height : 0
        clip: true
        visible: root.raining && !root.paused
        Repeater {
            model: root.raining ? Math.round(4 + 6 * root.intensity) : 0
            Item {
                id: drop
                required property int index
                width: 3 + (index % 2); height: width * 2.4; opacity: 0
                Rectangle { anchors.fill: parent; radius: width / 2
                    gradient: Gradient { GradientStop { position: 0; color: Qt.rgba(1, 1, 1, 0.12) } GradientStop { position: 1; color: Qt.rgba(1, 1, 1, 0.8) } } }
                Rectangle { anchors { horizontalCenter: parent.horizontalCenter; bottom: parent.top }
                    width: 1.2; height: Math.max(0, drop.y - 1); color: Qt.rgba(1, 1, 1, 0.1) }
                SequentialAnimation {
                    loops: Animation.Infinite; running: drop.visible && root.raining
                    PauseAnimation { duration: 400 + ((drop.index * 911) % 3000) }
                    ScriptAction { script: { drop.x = 10 + Math.random() * (drop.parent.width - 20); drop.y = 0 } }
                    NumberAnimation { target: drop; property: "opacity"; to: 0.9; duration: 120 }
                    PauseAnimation { duration: 300 + Math.random() * 700 }
                    NumberAnimation { target: drop; property: "y"; to: drop.parent.height * (0.5 + Math.random() * 0.45); duration: 1000 + Math.random() * 1200; easing.type: Easing.InQuad }
                    NumberAnimation { target: drop; property: "opacity"; to: 0; duration: 300 }
                }
            }
        }
    }

    // ---- snow settled on top of each island ----------------------------------------------------------
    property var islands: []
    function scanIslands() {
        const out = []
        if (bar)
            for (let i = 0; i < bar.children.length; ++i) {
                const c = bar.children[i]
                if (c.visible && c.width > 30 && c.height > 20) out.push(c)
            }
        if (out.length !== islands.length || out.some((c, i) => c !== islands[i])) islands = out
    }
    onBarChanged: Qt.callLater(scanIslands)
    Connections { target: root.bar; function onWidthChanged() { Qt.callLater(root.scanIslands) } }
    onSettlingChanged: if (settling) scanIslands()
    Repeater {
        model: root.level > 0 ? root.islands : []
        Ambient.SnowCap {
            required property var modelData                  // an island (Glass)
            // the prime style cuts the top-right corner off: keep the snow clear of the cut
            readonly property real cut: modelData.chamfer ? (Number(modelData.cutSize) || 0) : 0
            x: (root.bar ? root.bar.x : 0) + modelData.x + 6
            width: modelData.width - 12 - cut
            y: root.barTop + modelData.y - seatY + 3
            maxDepth: 6 + 5 * root.intensity
            seed: 2.4 + modelData.x / 97
            level: root.level
        }
    }
}
