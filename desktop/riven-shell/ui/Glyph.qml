import QtQuick
import Riven.UI

// Monochrome system glyph from the icon theme (symbolic variants), sized on the
// 24 px grid. Papirus-Dark symbolic icons are already light, matching RIVEN.
Image {
    id: root
    property string name: ""
    property int size: 18
    width: size
    height: size
    sourceSize: Qt.size(size * 2, size * 2)
    source: name ? "image://icon/" + encodeURIComponent(name.endsWith("-symbolic") ? name : name + "-symbolic") : ""
    smooth: true
    fillMode: Image.PreserveAspectFit
    asynchronous: false
}
