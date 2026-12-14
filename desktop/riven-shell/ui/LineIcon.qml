import QtQuick

// RIVEN line icon (the Prime set: 24 px grid, 1.75 stroke), drawn in one colour.
// LineIcon { name: "terminal"; size: 20; color: Theme.primary }
Image {
    id: root
    property string name: "hex"
    property int size: 18
    property color color: "#E8E5F0"
    width: size
    height: size
    sourceSize: Qt.size(size * 2, size * 2)
    source: "image://icon/line/" + name + "/" + root.color.toString().replace("#", "").slice(-6)
    smooth: true
    asynchronous: false
    cache: true
}
