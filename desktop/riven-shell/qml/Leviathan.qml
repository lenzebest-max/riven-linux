import QtQuick
import QtQuick.Particles
import Riven.Core
import Riven.UI

// The Leviathan on the Effects overlay (Effects.qml): the RIVEN mark, uncoiled and swimming.
//   swim()    Leviathan buddy (B.2): it swims once along the bottom of the screen, just above the dock (8-12 s, from a
//             random side). Click it: a ripple, a burst of bubbles, and it dives away.
//   splash()  Konami code (B.3): it bursts up through the middle of the screen out of a ripple, arcs over and
//             plunges back in (about 2 s).
//   stop()    gone at once (full screen, lock, motion off, another effect); finished() is only sent after a natural end.
// The body is a travelling wave along a 31-point spine drawn like the logo's tube (width profile, spines on the back,
// horned head with open jaws, lavender outline and a soft glow). Nothing runs while it is away: the Canvas only
// repaints while the wave animation runs, and that only runs while it is out. inputRects() = where it takes clicks.
Item {
    id: root
    signal finished()
    property string mode: ""            // "", swim, dive, splash
    readonly property bool out: mode !== ""
    property real dockTop: 66           // px at the bottom kept for the dock (Effects.qml)
    property real prog: 0               // 0..1 across the screen
    property real dive: 0               // 0..1 after a click
    property int dir: 1                 // 1 = swims to the right, -1 = to the left (mirrored)
    property real phase: 0              // body wave, 0..1 per beat
    property real sx: 0                 // splash: offset from the screen centre, turn, size
    property real sy: 0
    property real srot: -90
    property real sscale: 1.4
    property real headX: 0              // the head in overlay coordinates (bubbles start there)
    property real headY: 0
    property var spine: []              // last painted spine, canvas coordinates

    function stopAll() { swimAnim.stop(); diveAnim.stop(); splashAnim.stop() }
    function stop() { stopAll(); mode = ""; dive = 0 }
    function end() { stopAll(); mode = ""; dive = 0; finished() }
    function swim() {
        stopAll()
        dir = Math.random() < 0.5 ? 1 : -1
        prog = 0; dive = 0; spine = []
        swimAnim.duration = Math.max(8000, Math.min(12000, (root.width + buddy.width) / 0.28))
        mode = "swim"
        swimAnim.restart()
    }
    function poke(px, py) {
        if (mode !== "swim") return
        swimAnim.stop()
        mode = "dive"
        ripple1.start(px, py, 0.8)
        burstAt(px, py, 26)
        diveAnim.restart()
    }
    function splash() {
        stopAll()
        dir = 1; dive = 0; spine = []
        mode = "splash"
        splashAnim.restart()
    }
    function burstAt(px, py, n) { burst.x = px - 10; burst.y = py - 10; burst.burst(n) }

    // Click areas along the body (overlay coordinates), padded a little for the spines and the horn.
    function inputRects() {
        const P = spine
        if (mode !== "swim" || !P.length) return [{ x: -8, y: -8, width: 1, height: 1 }]
        const rs = []
        const box = (x1, y1, x2, y2) => {
            const a = buddy.mapToItem(root, x1, y1), b = buddy.mapToItem(root, x2, y2)
            rs.push({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) })
        }
        for (let k = 0; k < P.length - 1; k += 6) {
            let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9
            for (let i = k; i <= Math.min(P.length - 1, k + 6); ++i) {
                x1 = Math.min(x1, P[i][0]); x2 = Math.max(x2, P[i][0]); y1 = Math.min(y1, P[i][1]); y2 = Math.max(y2, P[i][1])
            }
            const pad = k < 12 ? 16 : 11
            box(x1 - 4, y1 - pad, x2 + 4, y2 + pad)
        }
        box(P[0][0] - 8, P[0][1] - 28, P[0][0] + 40, P[0][1] + 14)      // head and horn
        return rs
    }

    NumberAnimation on phase { running: root.out; from: 0; to: 1; duration: root.mode === "splash" ? 620 : 900; loops: Animation.Infinite }

    NumberAnimation {
        id: swimAnim; target: root; property: "prog"; from: 0; to: 1; duration: 9000
        onFinished: if (root.mode === "swim") root.end()
    }
    SequentialAnimation {
        id: diveAnim
        NumberAnimation { target: root; property: "dive"; from: 0; to: 1; duration: 900; easing.type: Easing.InQuad }
        PauseAnimation { duration: 300 }       // the ripple and the bubbles settle
        ScriptAction { script: root.end() }
    }
    SequentialAnimation {
        id: splashAnim
        ScriptAction { script: {
            root.sx = 0; root.sy = 300; root.srot = -90; root.sscale = 1.4
            ripple1.start(root.width / 2, root.height / 2, 1.5)
            root.burstAt(root.width / 2, root.height / 2, 30)
        } }
        ParallelAnimation {    // up out of the ripple
            NumberAnimation { target: root; property: "sy"; to: -120; duration: 650; easing.type: Easing.OutCubic }
            NumberAnimation { target: root; property: "srot"; to: -72; duration: 650 }
        }
        ParallelAnimation {    // arcs over and plunges back in, a little to the side
            NumberAnimation { target: root; property: "srot"; to: 90; duration: 900; easing.type: Easing.InOutSine }
            NumberAnimation { target: root; property: "sx"; to: 260; duration: 900; easing.type: Easing.InOutSine }
            NumberAnimation { target: root; property: "sy"; to: 360; duration: 900; easing.type: Easing.InQuad }
            SequentialAnimation {
                PauseAnimation { duration: 520 }
                ScriptAction { script: { ripple2.start(root.width / 2 + 230, root.height / 2, 1.1); root.burstAt(root.width / 2 + 230, root.height / 2, 18) } }
            }
        }
        PauseAnimation { duration: 500 }
        ScriptAction { script: root.end() }
    }

    // While it splashes, everything below the screen's middle line is "under water" (clipped away).
    Item {
        id: stage
        width: root.width
        height: root.mode === "splash" ? root.height / 2 + 4 : root.height
        clip: root.mode === "splash"

        Item {
            id: buddy
            readonly property real len: 300
            width: len + 76; height: 130
            visible: root.out
            readonly property real span: root.width + width
            x: root.mode === "splash" ? root.width / 2 - width / 2 + root.sx
               : (root.dir > 0 ? -width + span * root.prog : root.width - span * root.prog) + root.dir * root.dive * 170
            y: root.mode === "splash" ? root.height / 2 - height / 2 + root.sy
               : root.height - root.dockTop - 104 + Math.sin(root.prog * Math.PI * 3) * 7 + root.dive * 150
            rotation: root.mode === "splash" ? root.srot : root.dive * 48      // nose down when it dives (mirroring keeps it right)
            scale: root.mode === "splash" ? root.sscale : 1
            opacity: root.mode === "dive" ? 1 - 0.9 * root.dive : 1
            transform: Scale { origin.x: buddy.width / 2; xScale: root.dir }

            Canvas {
                id: body
                anchors.fill: parent
                property real ph: root.phase
                onPhChanged: if (root.out) requestPaint()
                onPaint: {
                    const c = getContext("2d"); c.reset()
                    const N = 30, L = buddy.len, x0 = width - 46, cy = height / 2 + 6, A = 15
                    const ph = root.phase, TAU = Math.PI * 2
                    const fill = Theme.accent, line = Theme.accentText
                    const P = []
                    for (let i = 0; i <= N; i++) {
                        const s = i / N
                        P.push([x0 - L * s, cy + A * (0.18 + 0.82 * s) * Math.sin(TAU * (1.25 * s - ph))])
                    }
                    const knots = [[0, 15], [0.07, 13], [0.22, 19], [0.55, 13], [0.85, 6], [1, 1.6]]
                    const wOf = (s) => {
                        for (let k = 0; k < knots.length - 1; k++) {
                            const a = knots[k], b = knots[k + 1]
                            if (s <= b[0]) { const t = Math.max(0, (s - a[0]) / (b[0] - a[0])); const e = t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * e }
                        }
                        return 1.6
                    }
                    const Nm = [], W = [], Lt = [], Rt = []
                    for (let i = 0; i <= N; i++) {
                        const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)]
                        let dx = a[0] - b[0], dy = a[1] - b[1]
                        const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l        // towards the head
                        const nx = dy, ny = -dx                                     // the back
                        const w = wOf(i / N) / 2
                        Nm.push([nx, ny, dx, dy]); W.push(w)
                        Lt.push([P[i][0] + nx * w, P[i][1] + ny * w]); Rt.push([P[i][0] - nx * w, P[i][1] - ny * w])
                    }
                    root.spine = P
                    const hm = buddy.mapToItem(root, P[0][0] + 26, P[0][1])
                    root.headX = hm.x; root.headY = hm.y

                    // head frame: a = forward, b = up (the back side)
                    const f = [Nm[0][2], Nm[0][3]], u = [Nm[0][0], Nm[0][1]]
                    const hp = (a, b) => [P[0][0] + f[0] * a + u[0] * b, P[0][1] + f[1] * a + u[1] * b]
                    const j = 0.15 + 0.3 * (0.5 + 0.5 * Math.sin(TAU * ph))
                    const head = [[-4, 7.5], [6, 10.5], [17, 9.5], [27, 6.5], [35, 3], [33, 1], [13, 0], [29, -2 - 5 * j], [27, -5 - 5 * j], [12, -8], [-4, -7.5]]
                    const poly = (pts) => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath() }
                    const outline = () => {
                        c.beginPath(); poly(Lt.concat(Rt.slice().reverse()))
                        poly(head.map(p => hp(p[0], p[1])))
                    }

                    // soft glow
                    c.lineJoin = "round"; c.strokeStyle = line
                    outline()
                    c.globalAlpha = 0.10; c.lineWidth = 12; c.stroke()
                    c.globalAlpha = 0.18; c.lineWidth = 5; c.stroke()
                    c.globalAlpha = 1

                    // spines along the back, swept towards the tail
                    c.fillStyle = fill; c.lineWidth = 1
                    c.beginPath()
                    for (let i = 3; i <= 23; i += 2) {
                        const h = 10 - 6.5 * (i / N)
                        const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]
                        const tip = [m[0] + Nm[i][0] * (W[i] + h) - Nm[i][2] * 5, m[1] + Nm[i][1] * (W[i] + h) - Nm[i][3] * 5]
                        c.moveTo(Lt[i][0], Lt[i][1]); c.lineTo(tip[0], tip[1]); c.lineTo(Lt[i + 1][0], Lt[i + 1][1]); c.closePath()
                    }
                    c.fill(); c.stroke()

                    // forked tail fin
                    const t = P[N], td = [Nm[N][2], Nm[N][3]], tn = [Nm[N][0], Nm[N][1]]
                    c.beginPath()
                    c.moveTo(P[N - 2][0], P[N - 2][1])
                    c.lineTo(t[0] - td[0] * 13 + tn[0] * 8, t[1] - td[1] * 13 + tn[1] * 8)
                    c.lineTo(t[0] - td[0] * 5, t[1] - td[1] * 5)
                    c.lineTo(t[0] - td[0] * 13 - tn[0] * 8, t[1] - td[1] * 13 - tn[1] * 8)
                    c.closePath(); c.fill(); c.stroke()

                    // body
                    c.beginPath(); poly(Lt.concat(Rt.slice().reverse()))
                    c.fill(); c.lineWidth = 1.3; c.stroke()
                    // belly line
                    c.beginPath()
                    for (let i = 2; i <= N - 4; i++) {
                        const p = [P[i][0] - Nm[i][0] * (W[i] - 3), P[i][1] - Nm[i][1] * (W[i] - 3)]
                        if (i === 2) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1])
                    }
                    c.globalAlpha = 0.45; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1

                    // horns (lavender), then the head with open jaws
                    c.fillStyle = line
                    c.beginPath()
                    let q = hp(3, 9); c.moveTo(q[0], q[1])
                    let k1 = hp(-4, 19), k2 = hp(-18, 24); c.quadraticCurveTo(k1[0], k1[1], k2[0], k2[1])
                    k1 = hp(-3, 14); k2 = hp(12, 9.5); c.quadraticCurveTo(k1[0], k1[1], k2[0], k2[1])
                    c.closePath()
                    q = hp(-3, 8); c.moveTo(q[0], q[1]); q = hp(-13, 15); c.lineTo(q[0], q[1]); q = hp(1, 7.4); c.lineTo(q[0], q[1]); c.closePath()
                    c.fill()
                    c.fillStyle = fill
                    c.beginPath(); poly(head.map(p => hp(p[0], p[1])))
                    c.fill(); c.lineWidth = 1.3; c.stroke()
                    // fang
                    c.fillStyle = "#E8E5F0"
                    c.beginPath(); q = hp(26, 1.2); c.moveTo(q[0], q[1]); q = hp(24.6, -2.6); c.lineTo(q[0], q[1]); q = hp(23, 1); c.lineTo(q[0], q[1]); c.closePath(); c.fill()
                    // eye with a little glow
                    q = hp(19, 5)
                    c.fillStyle = line; c.globalAlpha = 0.35
                    c.beginPath(); c.arc(q[0], q[1], 5, 0, TAU); c.fill()
                    c.globalAlpha = 1; c.fillStyle = "#E8E5F0"
                    c.beginPath(); c.arc(q[0], q[1], 2.2, 0, TAU); c.fill()
                }
            }
            MouseArea {
                anchors.fill: parent
                enabled: root.mode === "swim"
                cursorShape: Qt.PointingHandCursor
                onClicked: (m) => { const p = buddy.mapToItem(root, m.x, m.y); root.poke(p.x, p.y) }
            }
        }
    }

    // ---- bubbles: a few from its mouth while it swims, a burst on a click or a splash ----------------------
    ParticleSystem { id: ps; running: root.out }
    Emitter {
        system: ps; enabled: root.mode === "swim"
        x: root.headX - 4; y: root.headY - 4; width: 8; height: 8
        emitRate: 2.5; lifeSpan: 1900; lifeSpanVariation: 500; size: 7; sizeVariation: 4
        velocity: AngleDirection { angle: 270; angleVariation: 25; magnitude: 38; magnitudeVariation: 18 }
        acceleration: PointDirection { y: -22; xVariation: 12 }
    }
    Emitter {
        id: burst; system: ps; enabled: false
        width: 20; height: 20
        lifeSpan: 1500; lifeSpanVariation: 500; size: 9; sizeVariation: 6
        velocity: AngleDirection { angle: 270; angleVariation: 75; magnitude: 150; magnitudeVariation: 90 }
        acceleration: PointDirection { y: -30; xVariation: 30 }
    }
    ItemParticle {
        system: ps; fade: true
        delegate: Rectangle {
            width: 9; height: 9; radius: width / 2
            color: Theme.alpha(Theme.accentText, 0.10); border.width: 1.2; border.color: Theme.alpha(Theme.accentText, 0.75)
        }
    }

    // ---- ripples: flattened rings spreading on the "water" ----------------------------------------------------
    component Ripple: Item {
        id: rp
        property real t: 0
        property real size: 1
        visible: t > 0 && t < 1
        function start(px, py, s) { x = px; y = py; size = s; anim.restart() }
        NumberAnimation { id: anim; target: rp; property: "t"; from: 0.001; to: 1; duration: 1100; easing.type: Easing.OutCubic }
        Repeater {
            model: 3
            Rectangle {
                required property int index
                readonly property real p: Math.max(0, Math.min(1, rp.t * 1.4 - index * 0.2))
                readonly property real d: (24 + 180 * p) * rp.size
                x: -d / 2; y: -d / 2; width: d; height: d; radius: d / 2
                color: "transparent"; border.width: 2; border.color: Theme.accentText
                opacity: p > 0 ? (1 - p) * 0.85 : 0
                transform: Scale { origin.x: d / 2; origin.y: d / 2; yScale: 0.36 }
            }
        }
    }
    Ripple { id: ripple1 }
    Ripple { id: ripple2 }
}
