import QtQuick
import QtQuick.Shapes
import Riven.UI

// Live history line (0..max) with a soft accent fill. Values are real samples
// from Stats; nothing is interpolated beyond what was measured.
Item {
    id: root
    property var values: []
    property real max: 100
    property color color: Theme.accent
    property real lineWidth: 1.5

    function pathFor(vals, close) {
        if (!vals || vals.length < 2) return ""
        const n = vals.length
        const stepX = width / Math.max(1, 59)
        const x0 = width - (n - 1) * stepX
        let d = ""
        for (let i = 0; i < n; ++i) {
            const v = Math.max(0, Math.min(root.max, vals[i]))
            const x = x0 + i * stepX
            const y = height - (v / root.max) * (height - 2) - 1
            d += (i === 0 ? "M " : " L ") + x.toFixed(1) + " " + y.toFixed(1)
        }
        if (close) d += " L " + width.toFixed(1) + " " + height + " L " + x0.toFixed(1) + " " + height + " Z"
        return d
    }

    // hairline baseline across the full width, so a fresh history (a few samples at the right) or a
    // quiet one (all zero) still reads as a chart rather than a stray dash
    Rectangle {
        anchors { left: parent.left; right: parent.right; bottom: parent.bottom }
        height: 1
        color: Theme.alpha(root.color, 0.22)
    }

    Shape {
        anchors.fill: parent
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: "transparent"
            fillGradient: LinearGradient {
                x1: 0; y1: 0; x2: 0; y2: root.height
                GradientStop { position: 0; color: Theme.alpha(root.color, 0.28) }
                GradientStop { position: 1; color: Theme.alpha(root.color, 0.0) }
            }
            PathSvg { path: root.pathFor(root.values, true) }
        }
        ShapePath {
            strokeColor: root.color
            strokeWidth: root.lineWidth
            fillColor: "transparent"
            joinStyle: ShapePath.RoundJoin
            PathSvg { path: root.pathFor(root.values, false) }
        }
    }
}
