import QtQuick
import Riven.UI

// Application icon from the theme (or a window's own icon via "window/<uuid>").
Image {
    property string name: ""
    property int size: 40
    width: size
    height: size
    sourceSize: Qt.size(size * 2, size * 2)
    source: name ? "image://icon/" + encodeURIComponent(name) : "image://icon/application-x-executable"
    smooth: true
    mipmap: true
    fillMode: Image.PreserveAspectFit
    asynchronous: true
    // when the icon name changes, keep showing the old icon until the new one is ready (no blank flash)
    retainWhileLoading: true
}
