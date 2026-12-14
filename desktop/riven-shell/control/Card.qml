import QtQuick
import Riven.UI

Rectangle {
    id: card
    property string title: ""
    default property alias content: inner.data
    width: parent ? parent.width : 600
    height: inner.childrenRect.height + (title ? 56 + 16 : 32)
    radius: Theme.radiusCard
    color: Theme.raised
    border.width: 1
    border.color: Theme.ink(0.095)
    gradient: Gradient {
        GradientStop { position: 0; color: Qt.lighter(card.color, 1.075) }
        GradientStop { position: 1; color: card.color }
    }

    Text {
        visible: card.title.length > 0
        x: 24; y: 20
        width: card.width - 48
        elide: Text.ElideRight
        text: card.title
        font.family: Theme.display; font.pixelSize: 16; font.weight: Font.DemiBold; color: Theme.primary
    }
    Item {
        id: inner
        x: 24
        y: card.title ? 52 : 16
        width: card.width - 48
        height: childrenRect.height
    }
}
