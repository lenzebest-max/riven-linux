/* RIVEN installation slideshow (Calamares slideshow API 2), Prime look. Short and
 * plain: what is happening, what happens next, and what this RIVEN release really does.
 */
import QtQuick
import calamares.slideshow 1.0

Presentation {
    id: presentation
    readonly property color accent: "#713BDE"
    readonly property color lavender: "#A879FF"

    Rectangle { anchors.fill: parent; color: "#09090F"; z: -1 }

    Timer {
        interval: 9000
        running: presentation.activatedInCalamares
        repeat: true
        onTriggered: presentation.goToNextSlide()
    }

    component RivenSlide: Slide {
        property string kicker: ""
        property string heading: ""
        property string body: ""
        Column {
            anchors {
                left: parent.left; leftMargin: 56
                right: parent.right; rightMargin: 56
                verticalCenter: parent.verticalCenter; verticalCenterOffset: -16
            }
            spacing: 28
            Image {
                visible: parent.parent.height >= copyBlock.implicitHeight + 180
                source: "logo.png"
                width: 56; height: 56
                sourceSize: Qt.size(112, 112)
                opacity: 0.9
            }
            Column {
                id: copyBlock
                width: parent.width
                spacing: 12
                Text { text: kicker; color: presentation.lavender; font.family: "JetBrains Mono"; font.pixelSize: 11; font.letterSpacing: 3 }
                Text { text: heading; color: "#E8E5F0"; font.family: "Space Grotesk"; font.pixelSize: 30; font.weight: Font.Light
                       width: parent.width; wrapMode: Text.WordWrap }
                Text { text: body; color: "#B4B1C4"; font.family: "Inter"; font.pixelSize: 16; lineHeight: 1.4
                       width: Math.min(parent.width, 620); wrapMode: Text.WordWrap }
            }
        }
    }

    RivenSlide {
        kicker: "INSTALLING"
        heading: qsTr("RIVEN is being installed.")
        body: qsTr("This takes a few minutes. Keep the PC on (and a laptop plugged in). Only the changes you saw on the Check page are made.")
    }
    RivenSlide {
        kicker: "AFTER INSTALLATION"
        heading: qsTr("Starting RIVEN")
        body: qsTr("If you installed RIVEN alongside Windows, look for the system menu at startup. If you chose to use the whole disk, RIVEN replaces everything on that disk.")
    }
    RivenSlide {
        kicker: "UNDO"
        heading: qsTr("System restore points")
        body: qsTr("If an update causes problems, open Recovery in Control Center to check for an earlier restore point. Keep separate backups of your personal files.")
    }
    RivenSlide {
        kicker: "PRIVATE"
        heading: qsTr("Your local account")
        body: qsTr("You can sign in to RIVEN without an internet connection. Use the local account you set up during installation.")
    }

    // Slide marks (square)
    Row {
        anchors { left: parent.left; leftMargin: 56; bottom: parent.bottom; bottomMargin: 36 }
        spacing: 8
        Repeater {
            model: presentation.slides.length
            delegate: Rectangle {
                required property int index
                width: index === presentation.currentSlide ? 22 : 8; height: 4
                color: index === presentation.currentSlide ? presentation.accent : "#2E2D40"
                Behavior on width { NumberAnimation { duration: 240 } }
            }
        }
    }

    function onActivate() { presentation.currentSlide = 0 }
    function onLeave() { }
}
