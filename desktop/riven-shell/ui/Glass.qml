import QtQuick
import QtQuick.Shapes
import Riven.UI

// Glass surface: translucent graphite over KWin blur, hairline border, a light
// top edge, a soft shadow, and the RIVEN cut corner (top-right chamfer).
// No offscreen layers or shader effects, so it renders identically (and cheaply) on GPU,
// llvmpipe and the software renderer.
// Speed: a surface without the cut corner (square or rounded) is one plain Rectangle (gradient +
// border), which the scene graph batches with everything else. Only a chamfered surface loads the
// vector path (a Shape with the curve renderer: its own geometry, material and draw call).
Item {
    id: root
    property real radius: Theme.radiusPanel
    property bool chamfer: false
    property color tint: Theme.surface
    property real elevation: 1          // 0 flat, 1 panel, 2 popover, 3 launcher
    property bool highlight: true
    property real cutSize: Theme.chamfer * 2.2      // Prime: 12 on the dock island, 22 on the login card
    property color border: Theme.line
    property bool glint: true                       // violet line along the cut edge
    // Liquid glass (Add-ons: "Liquid glass taskbar"): very see-through, a bright rim and a sheen over
    // the top half, like light caught in a curved pane. alpha: fill opacity (-1 = the user's setting).
    property bool liquid: false
    property real alpha: -1
    function fill(c) { return alpha >= 0 ? Qt.rgba(c.r, c.g, c.b, alpha) : Theme.glassColor(c) }

    readonly property real r: Math.max(0, Math.min(radius, width / 2, height / 2))
    readonly property real cut: chamfer ? Math.min(cutSize, width / 3, height / 3) : 0
    readonly property bool shaped: chamfer && cut > 0.5
    // the fill's three colours (top catch, body, bottom), shared by both drawings
    readonly property color fillTop: fill(highlight ? Qt.lighter(tint, liquid ? 1.7 : 1.38) : Qt.lighter(tint, 1.12))
    readonly property color fillBody: fill(tint)
    readonly property color fillBottom: fill(Qt.darker(tint, 1.10))
    readonly property real bodyStop: Math.min(0.38, 70 / Math.max(1, height))

    // Shadow: a few rounded rectangles, each a little larger and fainter.
    Repeater {
        model: Theme.shadows && root.elevation > 0 ? 4 : 0
        delegate: Rectangle {
            required property int index
            readonly property real spread: (1 + index * index * 0.58) * (1 + root.elevation * 0.76)
            x: -spread; y: -spread + root.elevation * (1.1 + index * 0.65)
            width: root.width + spread * 2; height: root.height + spread * 2
            radius: root.r + spread
            color: "black"
            opacity: (0.105 + 0.022 * root.elevation) * Math.pow(0.58, index)
        }
    }

    // Square or rounded: one Rectangle.
    Rectangle {
        anchors.fill: parent
        visible: !root.shaped
        radius: root.r
        border.width: 1
        border.color: root.border
        gradient: Gradient {
            GradientStop { position: 0.0; color: root.fillTop }
            GradientStop { position: root.bodyStop; color: root.fillBody }
            GradientStop { position: 1.0; color: root.fillBottom }
        }
    }

    // Cut corner: the vector path, loaded only when needed.
    Loader {
        anchors.fill: parent
        active: root.shaped
        sourceComponent: Shape {
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: root.border
                strokeWidth: 1
                fillGradient: LinearGradient {
                    x1: 0; y1: 0; x2: 0; y2: root.height
                    GradientStop { position: 0.0; color: root.fillTop }
                    GradientStop { position: root.bodyStop; color: root.fillBody }
                    GradientStop { position: 1.0; color: root.fillBottom }
                }
                startX: root.r; startY: 0.5
                PathLine { x: root.width - root.cut; y: 0.5 }
                // Top-right: the cut corner (an arc with a huge radius is a straight diagonal).
                PathArc { x: root.width - 0.5; y: root.cut; radiusX: 100000; radiusY: 100000 }
                PathLine { x: root.width - 0.5; y: root.height - root.r }
                PathArc { x: root.width - root.r; y: root.height - 0.5; radiusX: root.r; radiusY: root.r }
                PathLine { x: root.r; y: root.height - 0.5 }
                PathArc { x: 0.5; y: root.height - root.r; radiusX: root.r; radiusY: root.r }
                PathLine { x: 0.5; y: root.r }
                PathArc { x: root.r; y: 0.5; radiusX: root.r; radiusY: root.r }
            }
            // Accent tick on the cut edge
            ShapePath {
                strokeColor: root.glint ? Theme.alpha(Theme.accent, 0.8) : "transparent"
                strokeWidth: 1.5
                fillColor: "transparent"
                startX: root.width - root.cut + 2; startY: 0.5
                PathLine { x: root.width - 0.5; y: root.cut - 2 }
            }
        }
    }

    // Top edge light catch
    Rectangle {
        visible: root.highlight
        anchors { left: parent.left; right: parent.right; top: parent.top; leftMargin: root.r; rightMargin: Math.max(root.r, root.cut) + 4 }
        height: 1
        gradient: Gradient {
            orientation: Gradient.Horizontal
            GradientStop { position: 0.0; color: "transparent" }
            GradientStop { position: 0.5; color: Qt.rgba(1, 1, 1, 0.16) }
            GradientStop { position: 1.0; color: "transparent" }
        }
    }

    Rectangle {
        visible: root.liquid
        anchors.fill: parent
        radius: root.r
        color: "transparent"
        border.width: 1
        border.color: Qt.rgba(1, 1, 1, 0.28)
        gradient: Gradient {
            GradientStop { position: 0.0; color: Qt.rgba(1, 1, 1, 0.20) }
            GradientStop { position: 0.45; color: Qt.rgba(1, 1, 1, 0.05) }
            GradientStop { position: 0.55; color: Qt.rgba(1, 1, 1, 0.0) }
            GradientStop { position: 1.0; color: Qt.rgba(1, 1, 1, 0.06) }
        }
    }
}
