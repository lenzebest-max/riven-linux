import QtQuick
import QtQuick.Particles
import Riven.Core
import Riven.UI
import "weathercodes.js" as W

// Ambient scenes over the wallpaper (Add-on Center → Ambient scenes; Settings: ambient).
// snow, rain, stars, bubbles, matrix, leaves, sakura, embers, seasonal (picks by month).
// Light, and only while the desktop is visible (the particles pause, they are not thrown away).
// Real weather: the first place in the Weather app (KDE Weather) is shown on the desktop (rain, storm,
// snow, fog, stars on a clear night): the primary screen asks Open-Meteo every 30 minutes (only that
// place is sent) and publishes Settings.desktopWeather. Setting weatherOnDesktop (default on) switches it off.
// Snow falls in three depth layers (far: small and slow; near: big, soft and fast) and settles on the desktop
// widgets; on the windows it settles in Effects.qml, on the dock in DockWeather.qml (SnowCap below draws all three).
// Rain falls as thin angled streaks in two layers and splashes on the widgets.
// Preview without real weather: Settings desktopWeatherPreview = "snow" | "rain" | "storm", or over D-Bus:
//   busctl --user call org.riven.Shell /Shell org.riven.Shell previewWeather s snow     (s "" ends it)
Item {
    id: root
    property bool active: false
    property bool feeder: false                 // one screen refreshes the weather (the primary)
    readonly property string chosen: Settings.values.ambient || ""
    property real now: Date.now()
    Timer { interval: 60000; running: true; repeat: true; onTriggered: root.now = Date.now() }
    readonly property string preview: Shell.weatherPreview || Settings.values.desktopWeatherPreview || ""
    readonly property var wx: Settings.values.desktopWeather || null
    readonly property bool wxOn: Settings.values.weatherOnDesktop !== false && !!wx && (root.now - (wx.at || 0)) < 3 * 3600 * 1000
    readonly property string wxScene: preview === "snow" || preview === "rain" || preview === "storm" ? preview
                                      : !wxOn ? "" : wx.kind === "rain" ? "rain" : wx.kind === "thunder" ? "storm" : wx.kind === "snow" ? "snow"
                                      : wx.kind === "fog" ? "fog" : (wx.kind === "clear" && wx.night) ? "stars" : ""
    readonly property real wxI: preview ? 0.8 : wxOn ? Math.max(0.3, Math.min(1, Number(wx.intensity) || 0.6)) : 0.7
    readonly property string scene: {
        if (wxScene) return wxScene
        if (chosen !== "seasonal") return chosen
        const m = new Date().getMonth()
        return m === 11 || m <= 1 ? "snow" : m <= 4 ? "sakura" : m <= 7 ? "stars" : "leaves"
    }
    readonly property bool want: scene !== "" && Theme.motion && !Theme.performance
    readonly property bool on: active && want
    readonly property bool snowing: want && scene === "snow"
    readonly property bool raining: want && (scene === "rain" || scene === "storm")
    readonly property real k: Math.max(0.6, Math.min(2.2, width / 1920))     // density follows the screen size
    visible: on || cardSnow

    // Paused (not stopped) while windows cover the desktop, so the sky is still full when it shows again.
    ParticleSystem { id: ps; running: root.want; paused: !root.active }

    // A slow, changing breeze: new flakes and drops lean with it. Only newly emitted particles read it, so
    // four updates a second are plenty (an animation here re-evaluated every emitter on every frame).
    property real wind: 0
    property real _windT: 0
    Timer {
        interval: 250; repeat: true
        running: root.on && (root.snowing || root.raining)
        onTriggered: {
            root._windT += 0.25
            const t = root._windT
            root.wind = 9 * Math.sin(t * 2 * Math.PI / 41) + 4 * Math.sin(t * 2 * Math.PI / 13 + 1.3) + 1.5
        }
    }

    // ---- snow: three depth layers ------------------------------------------------------------------------
    // Kept light: at most about 500 flakes on a 1920x1080 screen in heavy snow, 1,000 on 3440x1440 (k scales with the
    // width), drawn by the GPU in three batches; only the middle and near layers sway (Wander), the far one falls
    // straight. startTime: when the snow starts (or the shell starts while it snows) the sky is already full.
    // far: tiny, slow, faint, no sway
    Emitter {
        system: ps; group: "snowFar"; enabled: root.snowing; startTime: lifeSpan
        x: -root.width * 0.15; y: -24; width: root.width * 1.3; height: 8
        emitRate: (2.5 + 5 * root.wxI) * root.k; maximumEmitted: 700
        lifeSpan: (root.height + 80) / 24 * 1000; size: 3.4; sizeVariation: 1.4
        velocity: PointDirection { x: root.wind * 0.35; xVariation: 4; y: 30; yVariation: 6 }
    }
    ImageParticle { system: ps; groups: ["snowFar"]; source: W.sprite("flake"); color: "#e9f0ff"; alpha: 0.55; alphaVariation: 0.2 }
    // middle: the body of the snowfall, gently swaying
    Emitter {
        system: ps; group: "snowMid"; enabled: root.snowing; startTime: lifeSpan
        x: -root.width * 0.15; y: -30; width: root.width * 1.3; height: 8
        emitRate: (1.5 + 3.5 * root.wxI) * root.k; maximumEmitted: 320
        lifeSpan: (root.height + 80) / 40 * 1000; size: 7; sizeVariation: 2.5
        velocity: PointDirection { x: root.wind * 0.7; xVariation: 6; y: 52; yVariation: 10 }
    }
    Wander { system: ps; groups: ["snowMid"]; affectedParameter: Wander.Velocity; xVariance: 24; pace: 16 }
    ImageParticle { system: ps; groups: ["snowMid"]; source: W.sprite("flake"); color: "#ffffff"; alpha: 0.85; alphaVariation: 0.15 }
    // near: few, big and out of focus, falling past quickly
    Emitter {
        system: ps; group: "snowNear"; enabled: root.snowing; startTime: lifeSpan
        x: -root.width * 0.15; y: -60; width: root.width * 1.3; height: 8
        emitRate: (0.35 + 0.9 * root.wxI) * root.k; maximumEmitted: 60
        lifeSpan: (root.height + 120) / 80 * 1000; size: 22; sizeVariation: 8
        velocity: PointDirection { x: root.wind * 1.1; xVariation: 10; y: 108; yVariation: 22 }
    }
    Wander { system: ps; groups: ["snowNear"]; affectedParameter: Wander.Velocity; xVariance: 40; pace: 22 }
    ImageParticle { system: ps; groups: ["snowNear"]; source: W.sprite("bokeh"); color: "#ffffff"; alpha: 0.45; alphaVariation: 0.15 }
    Wander { system: ps; groups: ["sakura", "leaves"]; xVariance: 80; pace: 50 }

    // ---- rain: thin angled streaks, two layers -------------------------------------------------------------
    Emitter {
        system: ps; group: "rainFar"; enabled: root.raining
        x: -root.width * 0.2; y: -60; width: root.width * 1.25; height: 10
        emitRate: (40 + 130 * root.wxI) * root.k * (root.scene === "storm" ? 1.3 : 1); maximumEmitted: 1400
        lifeSpan: (root.height + 120) / 780 * 1000; size: 24; sizeVariation: 6
        velocity: PointDirection { x: 80 + root.wind * 4; xVariation: 12; y: 980; yVariation: 140 }
    }
    ImageParticle { system: ps; groups: ["rainFar"]; source: W.sprite("streak"); autoRotation: true; color: "#cddaf5"; alpha: 0.26; alphaVariation: 0.12 }
    Emitter {
        system: ps; group: "rainNear"; enabled: root.raining
        x: -root.width * 0.2; y: -90; width: root.width * 1.25; height: 10
        emitRate: (8 + 30 * root.wxI) * root.k * (root.scene === "storm" ? 1.4 : 1); maximumEmitted: 400
        lifeSpan: (root.height + 160) / 1250 * 1000; size: 46; sizeVariation: 10
        velocity: PointDirection { x: 130 + root.wind * 6; xVariation: 20; y: 1550; yVariation: 220 }
    }
    ImageParticle { system: ps; groups: ["rainNear"]; source: W.sprite("streak"); autoRotation: true; color: "#e4ecff"; alpha: 0.34; alphaVariation: 0.12 }
    // splashes (on the widgets, below) and snow falling off a widget that moved
    ImageParticle { system: ps; groups: ["splash"]; source: W.sprite("drop"); color: "#eaf2ff"; alpha: 0.75; alphaVariation: 0.2 }
    Emitter {
        id: chunks; system: ps; group: "chunk"; enabled: false
        lifeSpan: 1100; lifeSpanVariation: 250; size: 7; sizeVariation: 3
        velocity: AngleDirection { angle: 90; angleVariation: 40; magnitude: 50; magnitudeVariation: 40 }
        acceleration: PointDirection { y: 1000 }
    }
    ImageParticle { system: ps; groups: ["chunk"]; source: W.sprite("flake"); color: "#f6f9ff"; alpha: 1 }
    function dropSnow(x, y, w, depth) {
        chunks.x = x + 6; chunks.y = y - depth; chunks.width = Math.max(4, w - 12); chunks.height = Math.max(2, depth)
        chunks.burst(Math.round(Math.max(4, w / 14)))
    }

    // ---- the desktop widgets: snow settles on their tops, rain splashes there ------------------------------
    // The widgets are drawn above this layer, so a cap that pokes out below a widget above it is simply hidden.
    property Item widgetHost: null
    property var cardTiles: []
    property var cardSaved: ({})                  // widget id -> snow level, kept while its cap is rebuilt
    property bool cardSnow: false                 // some widget still has snow (it melts after the snowfall)
    readonly property bool cardsWanted: root.want && root.feeder && (root.snowing || root.raining) || cardSnow
    function scanCards() {
        let host = null
        const kids = root.parent ? root.parent.children : []
        for (let i = 0; i < kids.length; ++i) if (kids[i] !== root && kids[i].cardWidth !== undefined) { host = kids[i]; break }
        const tiles = []
        if (host && host.visible)
            for (let i = 0; i < host.children.length; ++i) {
                const t = host.children[i]
                if (typeof t.modelData === "string" && t.placed !== undefined) tiles.push(t)
            }
        if (host !== widgetHost) widgetHost = host
        if (tiles.length !== cardTiles.length || tiles.some((t, i) => t !== cardTiles[i])) cardTiles = tiles
    }
    Timer {
        interval: root.preview ? 200 : 1000; repeat: true; triggeredOnStart: true; running: root.cardsWanted
        onTriggered: {
            root.scanCards()
            let any = false
            for (let i = 0; i < cardCaps.count; ++i) { const d = cardCaps.itemAt(i); if (d && d.advance(interval / 1000)) any = true }
            root.cardSnow = any
        }
    }
    Repeater {
        id: cardCaps
        model: root.cardsWanted ? root.cardTiles : []
        Item {
            id: card
            required property var modelData                  // a widget tile (DesktopWidgets.qml)
            readonly property string wid: modelData ? String(modelData.modelData) : ""
            readonly property real tx: (root.widgetHost ? root.widgetHost.x : 0) + (modelData ? modelData.x : 0)
            readonly property real ty: (root.widgetHost ? root.widgetHost.y : 0) + (modelData ? modelData.y : 0)
            readonly property real tw: modelData ? modelData.width : 0
            readonly property bool shown: !!modelData && modelData.visible && tw > 40 && modelData.height > 20 && ty > 16
                                          && !!root.widgetHost && root.widgetHost.visible && root.widgetHost.revealed !== false
            property real level: root.cardSaved[wid] || 0
            property real lastX: 0
            property real lastY: 0
            Component.onCompleted: { lastX = tx; lastY = ty }
            function moved() {
                if (level > 0.08 && root.on) root.dropSnow(lastX, lastY, tw, snow.maxDepth * level)
                level = 0; lastX = tx; lastY = ty
            }
            onTxChanged: if (Math.abs(tx - lastX) > 2) moved()
            onTyChanged: if (Math.abs(ty - lastY) > 2) moved()
            // one step of building up (while it snows) or melting (after); true while any snow is left
            function advance(dt) {
                const fast = !!root.preview
                if (root.snowing && shown) level = Math.min(1, level + dt / (fast ? 6 : 280 / (0.5 + 0.5 * root.wxI)))
                else if (!root.snowing) level = Math.max(0, level - dt / (fast ? 5 : root.raining ? 40 : 150))
                const saved = root.cardSaved; saved[wid] = level
                return level > 0
            }
            SnowCap {
                id: snow
                visible: card.shown && card.level > 0.01
                x: card.tx + 5; width: card.tw - 10
                y: card.ty - snow.seatY + 3
                maxDepth: 5 + 5 * root.wxI
                seed: W.seedOf(card.wid)
                level: card.level
            }
            Emitter {
                system: ps; group: "splash"; enabled: root.on && root.raining && card.shown
                x: card.tx + 10; y: card.ty - 2; width: Math.max(1, card.tw - 20); height: 2
                emitRate: Math.max(1, card.tw / 300 * (6 + 22 * root.wxI)); lifeSpan: 340; lifeSpanVariation: 120; size: 3; sizeVariation: 1.5
                velocity: AngleDirection { angle: 270; angleVariation: 55; magnitude: 75; magnitudeVariation: 40 }
                acceleration: PointDirection { y: 520 }
            }
        }
    }

    // ---- a snow cap: a soft, lumpy mound of snow sitting on a top edge (desktop widgets here, the windows in
    // Effects.qml, the dock in DockWeather.qml). Painted once at full depth (again only when its width or its
    // visible parts change) and grown from its base with `level` (0 bare .. 1 full), so building up costs nothing.
    // Place it with y = edge - seatY (+ a few px so it sits on the edge). parts: [[from, to], ...] = the
    // stretches that show (an upper window hides the rest); null = all of it.
    component SnowCap: Item {
        id: cap
        property real level: 0
        property real maxDepth: 12
        property real seed: 1
        property var parts: null
        readonly property real shadowRoom: 8                        // room below the base for its soft shadow
        readonly property real seatY: height - shadowRoom           // the edge it sits on, in its own coordinates
        height: Math.ceil(maxDepth) + shadowRoom + 3
        opacity: Math.min(1, level * 6)
        onWidthChanged: art.requestPaint()
        onPartsChanged: art.requestPaint()
        onMaxDepthChanged: art.requestPaint()
        onSeedChanged: art.requestPaint()
        Canvas {
            id: art
            anchors.fill: parent
            visible: cap.width > 10
            renderStrategy: Canvas.Immediate
            transform: Scale { origin.y: cap.seatY; yScale: Math.max(0.03, Math.min(1, cap.level)) }
            onPaint: {
                const c = getContext("2d")
                c.reset()
                const w = width, base = cap.seatY, D = cap.maxDepth, s = cap.seed
                if (w < 10 || D <= 0) return
                const r = Math.max(5, Math.min(D * 2.6, w / 3))       // the ends round off
                const hAt = (x) => {
                    const t = Math.min(x, w - x) / r
                    const env = t >= 1 ? 1 : Math.sqrt(Math.max(0, t * (2 - t)))
                    const n = 0.5 * Math.sin(x / 41 + s) + 0.32 * Math.sin(x / 15.3 + s * 2.1) + 0.18 * Math.sin(x / 97 + s * 0.6)
                    return D * env * (0.8 + 0.2 * n)
                }
                if (cap.parts) {
                    c.beginPath()
                    for (const p of cap.parts) c.rect(p[0], 0, p[1] - p[0], height)
                    c.clip()
                }
                // the mound, with a soft shadow on the edge it sits on
                c.beginPath()
                c.moveTo(0, base + 1)
                for (let x = 0; x < w; x += 3) c.lineTo(x, base - hAt(x))
                c.lineTo(w, base - hAt(w)); c.lineTo(w, base + 1); c.closePath()
                c.shadowColor = "rgba(6, 12, 30, 0.5)"; c.shadowBlur = 6; c.shadowOffsetY = 2.5
                const g = c.createLinearGradient(0, base - D, 0, base + 1)
                g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#f3f7fc"); g.addColorStop(1, "#c4d2e6")
                c.fillStyle = g
                c.fill()
                c.shadowColor = "transparent"; c.shadowBlur = 0; c.shadowOffsetY = 0
                // light catching the top
                c.beginPath()
                for (let x = 2; x < w - 1; x += 3) { const y = base - hAt(x) + 0.9; if (x === 2) c.moveTo(x, y); else c.lineTo(x, y) }
                c.strokeStyle = "rgba(255, 255, 255, 0.95)"; c.lineWidth = 1.3
                c.stroke()
                // a little grain, so it reads as snow and not as paint
                let q = Math.floor(Math.abs(Math.sin(s * 12.9898) * 43758.5453)) % 233280
                const rnd = () => { q = (q * 9301 + 49297) % 233280; return q / 233280 }
                c.fillStyle = "rgba(140, 165, 205, 0.22)"
                for (let i = 0; i < w / 5; ++i) {
                    const x = rnd() * w, h = hAt(x), y = rnd()
                    if (h > 3) c.fillRect(x, base - 1 - y * (h - 2), 1.3, 1.3)
                }
            }
        }
    }

    // ---- stars
    Emitter {
        system: ps; group: "stars"; enabled: root.on && root.scene === "stars"
        anchors.fill: parent; emitRate: 3; lifeSpan: 14000; lifeSpanVariation: 4000; size: 5; sizeVariation: 4
        velocity: PointDirection { x: 4; xVariation: 3; yVariation: 2 }
    }
    ImageParticle { system: ps; groups: ["stars"]; source: "qrc:///particleresources/star.png"; color: "#d9d2ff"; colorVariation: 0.15; alpha: 0; entryEffect: ImageParticle.Fade }

    // ---- bubbles
    Emitter {
        system: ps; group: "bubbles"; enabled: root.on && root.scene === "bubbles"
        x: 0; y: root.height + 20; width: root.width; height: 10
        emitRate: 3; lifeSpan: 12000; size: 1
        velocity: PointDirection { y: -90; yVariation: 40; xVariation: 10 }
    }
    Wander { system: ps; groups: ["bubbles"]; xVariance: 40; pace: 40 }
    ItemParticle {
        system: ps; groups: ["bubbles"]
        delegate: Rectangle { property real s: 10 + Math.random() * 30; width: s; height: s; radius: s / 2; color: "transparent"
                              border.width: 1.2; border.color: Qt.rgba(0.8, 0.9, 1, 0.45)
                              Rectangle { x: parent.s * 0.22; y: parent.s * 0.18; width: parent.s * 0.22; height: width; radius: width / 2; color: Qt.rgba(1, 1, 1, 0.35) } }
    }

    // ---- code rain
    Emitter {
        system: ps; group: "matrix"; enabled: root.on && root.scene === "matrix"
        x: 0; y: -30; width: root.width; height: 10
        emitRate: 16; lifeSpan: 6000; size: 1
        velocity: PointDirection { y: 220; yVariation: 90 }
    }
    ItemParticle {
        system: ps; groups: ["matrix"]; fade: true
        delegate: Column {
            Repeater {
                model: 6
                Text { required property int index
                       text: "ｱｲｳｴｵｶｷｸｹｺ0123456789RIVEN".charAt(Math.floor(Math.random() * 25))
                       font.family: Theme.mono; font.pixelSize: 15; color: index === 5 ? "#c8ffd4" : Qt.rgba(0.2, 0.95, 0.45, 0.25 + index * 0.12) }
            }
        }
    }

    // ---- leaves and blossoms
    Emitter {
        system: ps; group: "leaves"; enabled: root.on && (root.scene === "leaves" || root.scene === "sakura")
        x: -60; y: -30; width: root.width + 120; height: 10
        emitRate: root.scene === "sakura" ? 7 : 4; lifeSpan: 16000; size: 1
        velocity: PointDirection { x: 30; xVariation: 25; y: 60; yVariation: 25 }
    }
    Wander { system: ps; groups: ["leaves"]; xVariance: 90; pace: 60 }
    ItemParticle {
        system: ps; groups: ["leaves"]; fade: true
        delegate: Rectangle {
            readonly property bool blossom: root.scene === "sakura"
            width: blossom ? 9 : 14; height: blossom ? 7 : 8; radius: blossom ? 4 : 2
            color: blossom ? Qt.rgba(1, 0.72 + Math.random() * 0.1, 0.82, 0.85) : ["#d9822b", "#c2571a", "#e0a43a", "#a94418"][Math.floor(Math.random() * 4)]
            RotationAnimation on rotation { loops: Animation.Infinite; from: 0; to: 360 * (Math.random() > 0.5 ? 1 : -1); duration: 4000 + Math.random() * 5000 }
        }
    }

    // ---- embers
    Emitter {
        system: ps; group: "embers"; enabled: root.on && root.scene === "embers"
        x: 0; y: root.height; width: root.width; height: 10
        emitRate: 10; lifeSpan: 9000; size: 6; sizeVariation: 4
        velocity: PointDirection { y: -70; yVariation: 30; xVariation: 15 }
    }
    Wander { system: ps; groups: ["embers"]; xVariance: 50; pace: 70 }
    ImageParticle { system: ps; groups: ["embers"]; source: "qrc:///particleresources/glowdot.png"; color: "#ff8a3d"; colorVariation: 0.1; alpha: 0.9; entryEffect: ImageParticle.Fade }

    // ---- fog: two slow bands drifting across
    Repeater {
        model: root.on && root.scene === "fog" ? 2 : 0
        Rectangle {
            required property int index
            width: root.width * 1.6; height: root.height * 0.5
            y: root.height * (0.25 + index * 0.3)
            gradient: Gradient { GradientStop { position: 0; color: "transparent" } GradientStop { position: 0.5; color: Qt.rgba(0.85, 0.87, 0.92, 0.10 + 0.08 * root.wxI) } GradientStop { position: 1; color: "transparent" } }
            NumberAnimation on x { from: index ? -root.width * 0.6 : 0; to: index ? 0 : -root.width * 0.6; duration: 60000; loops: Animation.Infinite }
        }
    }

    // ---- lightning (storm): a soft flash every few seconds
    Rectangle {
        id: flash
        anchors.fill: parent; color: "#dfe6ff"; opacity: 0
        visible: root.on && root.scene === "storm"
        SequentialAnimation {
            running: flash.visible; loops: Animation.Infinite
            PauseAnimation { duration: 4000 + Math.random() * 7000 }
            NumberAnimation { target: flash; property: "opacity"; to: 0.22; duration: 60 }
            NumberAnimation { target: flash; property: "opacity"; to: 0; duration: 140 }
            NumberAnimation { target: flash; property: "opacity"; to: 0.14; duration: 50 }
            NumberAnimation { target: flash; property: "opacity"; to: 0; duration: 400 }
        }
    }

    // ---- the feeder: the first place in KDE Weather (kweather), read by Settings.weatherPlace() (falls
    // back to the old RIVEN Weather place), asked from Open-Meteo every 30 minutes and published as
    // Settings.desktopWeather for every screen and the desktop weather widget. Checked every minute, so
    // a place added, removed or reordered in KDE Weather shows on the desktop within a minute.
    function refresh(place) {
        if (!place || (!place.lat && !place.lon)) return
        const x = new XMLHttpRequest()
        x.onreadystatechange = () => {
            if (x.readyState !== XMLHttpRequest.DONE || x.status !== 200) return
            try {
                const c = JSON.parse(x.responseText).current, w = c.weather_code, day = c.is_day === 1, sc = W.scene(w, day)
                Settings.set("desktopWeather", { kind: sc.kind, night: sc.night,
                                                 intensity: Math.min(1, Math.max(sc.intensity, 0.4 + (c.precipitation || 0) / 4)), code: w,
                                                 temp: Math.round(c.temperature_2m), deg: place.unit === "fahrenheit" ? "°F" : "°",
                                                 city: place.city || "", text: W.describe(w, day), lat: place.lat, lon: place.lon, at: Date.now() })
            } catch (e) { }
        }
        x.open("GET", W.apiUrl(place.lat, place.lon, place.unit))
        x.send()
    }
    Timer {
        interval: 60 * 1000; repeat: true; triggeredOnStart: true
        // also feeds the desktop weather widget when the scenes are switched off
        running: root.feeder && (Settings.values.weatherOnDesktop !== false || (Settings.values.widgets || []).indexOf("weather") >= 0)
        onTriggered: {
            const p = Settings.weatherPlace()
            if (!p.lat && !p.lon) {
                if (root.wx) Settings.reset("desktopWeather")     // every place removed in KDE Weather
                return
            }
            const shown = !!root.wx && W.samePlace(root.wx, p) && root.wx.deg === (p.unit === "fahrenheit" ? "°F" : "°")
            const due = !shown || Date.now() - (root.wx.at || 0) > 30 * 60 * 1000
            // offline: try the same place again after 10 minutes, not every minute
            const justTried = W.samePlace(root.tried, p) && root.tried.unit === p.unit && Date.now() - root.triedAt < 10 * 60 * 1000
            if (due && !justTried) { root.tried = p; root.triedAt = Date.now(); root.refresh(p) }
        }
    }
    property var tried: null
    property real triedAt: 0
}
