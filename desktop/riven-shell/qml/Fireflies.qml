import QtQuick
import QtQuick.Particles
import Riven.Core
import Riven.UI

// Fireflies drifting over the wallpaper at night (fun add-on C5; Settings: fireflies, off by default).
// About 24 soft points, only between 20:00 and 06:00 and only while the desktop is visible.
Item {
    id: root
    property bool active: false
    property bool night: false
    function checkNight() { const h = new Date().getHours(); night = h >= 20 || h < 6 }
    Component.onCompleted: checkNight()
    Timer { interval: 5 * 60 * 1000; running: true; repeat: true; onTriggered: root.checkNight() }
    readonly property bool on: active && night && !!Settings.values.fireflies && Theme.motion && !Theme.performance
    visible: on
    ParticleSystem { id: ps; running: root.on }
    Emitter {
        system: ps; anchors.fill: parent; enabled: root.on
        emitRate: 2.4; lifeSpan: 9000; lifeSpanVariation: 3000; size: 9; sizeVariation: 6
        velocity: AngleDirection { angleVariation: 360; magnitude: 12; magnitudeVariation: 10 }
    }
    Wander { system: ps; xVariance: 70; yVariance: 70; pace: 30 }
    ImageParticle {
        system: ps; source: "qrc:///particleresources/glowdot.png"
        color: "#f3e7a2"; colorVariation: 0.08; alpha: 0; alphaVariation: 0
        entryEffect: ImageParticle.Fade
    }
}
