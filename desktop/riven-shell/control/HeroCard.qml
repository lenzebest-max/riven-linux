import QtQuick
import Riven.UI

// Status card at the top of a page: an optional badge on the left, a title and one line of detail,
// and buttons on the right. When the page is narrow the buttons move under the text instead of
// running into it. Put the badge in `badge: [...]` and the buttons in `actions: [...]`.
Rectangle {
    id: hero
    property string title: ""
    property string detail: ""
    property color detailColor: Theme.silver
    property color tint: Theme.accent
    property real tintStrength: 0.16
    property real badgeSize: 0
    property alias badge: badgeSlot.data
    property alias actions: actSlot.data
    width: parent ? parent.width : 600

    readonly property real textX: badgeSize > 0 ? badgeSize + 22 : 0
    readonly property real aW: actSlot.childrenRect.width
    readonly property bool stacked: aW > 0 && (width - 48 - textX - aW - 20) < Math.max(240, width * 0.4)
    readonly property real blockH: Math.max(badgeSize, col.height)
    height: Math.max(104, stacked ? blockH + actSlot.childrenRect.height + 68 : blockH + 56)
    radius: Theme.radiusCard
    border.width: 1; border.color: Theme.panelEdge
    gradient: Gradient {
        orientation: Gradient.Horizontal
        GradientStop { position: 0; color: Theme.alpha(hero.tint, hero.tintStrength) }
        GradientStop { position: 0.6; color: Theme.raised }
        GradientStop { position: 1; color: Theme.surface }
    }
    // hairline of the tint along the top edge
    Rectangle { x: hero.radius + 1; y: 1; width: parent.width * 0.5; height: 1
                gradient: Gradient { orientation: Gradient.Horizontal
                    GradientStop { position: 0; color: Theme.alpha(hero.tint, 0.7) }
                    GradientStop { position: 1; color: "transparent" } } }

    Item {
        id: badgeSlot
        visible: hero.badgeSize > 0
        x: 24; y: 28 + (hero.blockH - height) / 2
        width: hero.badgeSize; height: hero.badgeSize
    }
    Column {
        id: col
        x: 24 + hero.textX
        y: 28 + (hero.blockH - height) / 2
        width: hero.width - 48 - hero.textX - (hero.stacked || hero.aW === 0 ? 0 : hero.aW + 20)
        spacing: 4
        Text { width: parent.width; text: hero.title; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
               font.family: Theme.display; font.pixelSize: 22; font.weight: Font.Medium; color: Theme.primary }
        Text { width: parent.width; visible: hero.detail.length > 0; text: hero.detail
               wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight
               font.family: Theme.ui; font.pixelSize: 13; lineHeight: 1.2; color: hero.detailColor }
    }
    Item {
        id: actSlot
        x: hero.stacked ? 24 + hero.textX : hero.width - 24 - width
        y: hero.stacked ? 28 + hero.blockH + 12 : (hero.height - height) / 2
        width: childrenRect.width; height: childrenRect.height
    }
}
