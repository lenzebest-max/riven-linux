import QtQuick
import QtQuick.Shapes
import QtQuick.Window
import Riven.Core
import Riven.UI

// Wallpaper renderer. Settings.values.wallpaper:
//   living:riven | living:neon | living:aurora | living:dawn (real local time)
//   living:sunrise | living:sunset | living:night | living:grid
//   static:void | static:graphite | image:<absolute path>
// Performance-aware: capped frame rate (Settings.livingFps), paused while the
// desktop is covered or in performance mode, half resolution on software GL.
Item {
    id: root
    property bool running: true
    property real pointerX: 0.5
    property real pointerY: 0.5
    property string preview: ""            // set by Control Center thumbnails
    readonly property string mode: preview || Settings.values.wallpaper || "living:riven"
    readonly property string kind: mode.split(":")[0]
    readonly property string arg: mode.substring(kind.length + 1)
    readonly property bool living: kind === "living"
    readonly property var scenes: ({ riven: 0, neon: 1, aurora: 2, dawn: 3, sunrise: 3, sunset: 3, night: 3, grid: 4 })
    readonly property int sceneIndex: scenes[arg] !== undefined ? scenes[arg] : 0
    // In virtual machines the GPU is usually emulated on the CPU (llvmpipe): cap
    // the wallpaper at 10 fps there so it never competes with apps and KWin.
    readonly property int fps: Math.max(0, Math.min(softwareGl ? 10 : 60, Number(Settings.values.livingFps) || 30))
    readonly property bool softwareGl: Theme.softwareGL || (Stats.virtualization !== "" && Stats.virtualization !== "none")
    readonly property real renderScale: Math.min(softwareGl ? 0.5 : 1.0,
        Math.sqrt(3686400 / Math.max(1, width * height * Screen.devicePixelRatio * Screen.devicePixelRatio)))
    readonly property bool animate: living && running && visible && fps > 0 && Theme.motion && !software
                                    && !Settings.values.performanceMode && !Theme.batterySaverActive
    // Does the pointer move anything? (Background only tracks it then: every move re-renders the whole screen.)
    readonly property bool usesPointer: running && ((living && animate) || (kind === "image" && wpImage.parallax))

    function currentDayPhase() {
        if (arg === "sunrise") return 0.27
        if (arg === "sunset") return 0.735
        if (arg === "night") return 0.97
        const d = new Date()
        return (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400
    }

    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0; color: root.arg === "graphite" ? "#16171A" : "#050506" }
            GradientStop { position: 1; color: "#000000" }
        }
    }

    Image {
        id: wpImage
        anchors.fill: parent
        visible: root.kind === "image" && status === Image.Ready
        source: root.kind === "image" ? "file://" + root.arg : ""
        fillMode: Image.PreserveAspectCrop
        asynchronous: true
        sourceSize: Qt.size(root.width, root.height)
        // Gentle parallax (C12): the picture leans a little away from the pointer (desktop only, not previews).
        readonly property bool parallax: !root.preview && Theme.motion && !Theme.performance && Settings.values.parallax !== false
        scale: parallax ? 1.03 : 1
        transform: Translate {
            x: wpImage.parallax ? (0.5 - root.pointerX) * root.width * 0.015 : 0
            y: wpImage.parallax ? (0.5 - root.pointerY) * root.height * 0.015 : 0
            Behavior on x { NumberAnimation { duration: 900; easing.type: Easing.OutCubic } }
            Behavior on y { NumberAnimation { duration: 900; easing.type: Easing.OutCubic } }
        }
    }

    // Software renderer (no GPU/GL: some VMs, nomodeset): shaders cannot run, so
    // Keep the backdrop still and move only the four small satellites.
    readonly property bool software: GraphicsInfo.api === GraphicsInfo.Software
    Loader {
        anchors.fill: parent
        active: root.living && root.software
        sourceComponent: Item {
            id: orbit
            property real seconds: 0
            Timer {
                interval: 125
                repeat: true
                running: root.sceneIndex === 0 && root.running && root.visible && Theme.motion
                         && !Settings.values.performanceMode && !Theme.batterySaverActive
                onTriggered: orbit.seconds = (orbit.seconds + 0.125) % 100000
            }
            readonly property real cx: width * (width < height ? 0.52 : 0.66)
            readonly property real cy: height * 0.52
            readonly property bool warm: root.arg === "sunset" || root.arg === "sunrise" || root.arg === "dawn"
            Shape {
                anchors.fill: parent
                ShapePath {
                    strokeColor: "transparent"
                    fillGradient: RadialGradient {
                        centerX: orbit.cx; centerY: orbit.cy
                        centerRadius: Math.max(1, orbit.width * 0.55)
                        focalX: centerX; focalY: centerY
                        GradientStop { position: 0; color: Qt.rgba(Theme.accent.r, Theme.accent.g, Theme.accent.b, 0.20) }
                        GradientStop { position: 0.35; color: Qt.rgba(Theme.accent.r, Theme.accent.g, Theme.accent.b, 0.05) }
                        GradientStop { position: 1; color: "transparent" }
                    }
                    PathRectangle { x: 0; y: 0; width: root.width; height: root.height }
                }
            }
            Repeater {
                model: 4
                delegate: Shape {
                    required property int index
                    readonly property real r: Math.min(root.width, root.height) * (0.30 + index * 0.16)
                    x: parent.cx - r; y: parent.cy - r * 0.42
                    width: r * 2; height: r * 0.84
                    rotation: -12
                    ShapePath {
                        strokeColor: Qt.rgba(1, 1, 1, 0.13 - index * 0.025)
                        strokeWidth: 1.5
                        fillColor: "transparent"
                        PathAngleArc { centerX: r; centerY: r * 0.42; radiusX: r; radiusY: r * 0.42; startAngle: -20 + index * 40; sweepAngle: 330 }
                    }
                }
            }
            Repeater {
                model: 4
                delegate: Rectangle {
                    required property int index
                    readonly property real r: Math.min(root.width, root.height) * (0.30 + index * 0.16)
                    readonly property real a: (-40 + index * 75) * Math.PI / 180 + orbit.seconds * (0.19 - index * 0.031)
                    width: index === 0 ? 10 : 6; height: width; radius: width / 2
                    color: Theme.accent
                    x: parent.cx + r * Math.cos(a) * Math.cos(-12 * Math.PI / 180) - r * 0.42 * Math.sin(a) * Math.sin(-12 * Math.PI / 180) - width / 2
                    y: parent.cy + r * Math.cos(a) * Math.sin(-12 * Math.PI / 180) + r * 0.42 * Math.sin(a) * Math.cos(-12 * Math.PI / 180) - height / 2
                }
            }
            Rectangle { x: parent.cx - 9; y: parent.cy - 9; width: 18; height: 18; radius: 9; color: Theme.primary; opacity: 0.85 }
            Repeater {
                model: Settings.values.particles ? 140 : 0
                delegate: Rectangle {
                    required property int index
                    readonly property real h1: Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1
                    readonly property real h2: Math.abs(Math.sin(index * 78.233) * 12345.678) % 1
                    x: h1 * root.width; y: h2 * root.height
                    width: index % 9 === 0 ? 2 : 1; height: width
                    color: "white"
                    opacity: 0.15 + (index % 7) * 0.08
                }
            }
            Rectangle {
                visible: parent.warm
                anchors { left: parent.left; right: parent.right; bottom: parent.bottom }
                height: parent.height * 0.45
                gradient: Gradient {
                    GradientStop { position: 0; color: "transparent" }
                    GradientStop { position: 1; color: Qt.rgba(0.9, 0.42, 0.18, 0.18) }
                }
            }
        }
    }

    Item {
        id: layerHost
        anchors.fill: parent
        visible: root.living && !root.software
        layer.enabled: root.living && !root.software && root.renderScale < 1
        layer.textureSize: Qt.size(Math.round(width * root.renderScale), Math.round(height * root.renderScale))
        layer.smooth: true

        ShaderEffect {
            id: fx
            anchors.fill: parent
            property real time: 0
            property real scene: root.sceneIndex
            property real aspect: width / Math.max(1, height)
            property real intensity: Theme.performance ? 0.5 : 1.0
            property real dayPhase: root.currentDayPhase()
            property real particles: Settings.values.particles ? 1 : 0
            property real pointerX: root.pointerX
            property real pointerY: root.pointerY
            property color accent: Theme.accent
            fragmentShader: "qrc:/shaders/living.frag.qsb"
            Behavior on pointerX { NumberAnimation { duration: 1200; easing.type: Easing.OutCubic } }
            Behavior on pointerY { NumberAnimation { duration: 1200; easing.type: Easing.OutCubic } }
        }
    }

    // Frame clock, in step with the display: the scene moves once every `every` display frames (84 Hz and
    // 30 fps: every 3rd frame, i.e. 28 even steps a second), by exactly the time those frames took. A free
    // timer (as before) landed between frames and moved the scene in uneven steps. Paused while hidden; it
    // resumes where it was.
    readonly property real refreshHz: Screen.refreshRate >= 20 ? Screen.refreshRate : 60
    readonly property int every: Math.max(1, Math.round(refreshHz / Math.max(1, fps)))
    property real _t: 0
    FrameAnimation {
        running: root.animate
        property int n: 0
        onTriggered: {
            root._t = (root._t + Math.min(0.25, frameTime)) % 100000
            if (++n >= root.every) { n = 0; fx.time = root._t }
        }
    }
    // Time-of-day scenes follow the clock even when animation is off.
    Timer {
        interval: 60000; repeat: true; running: root.sceneIndex === 3
        onTriggered: fx.dayPhase = root.currentDayPhase()
    }
}
