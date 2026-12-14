import QtQuick
import QtQuick.Shapes

// RIVEN login (SDDM 0.21, Qt 6), the Prime design (riven-concepts/concepts/e-prime, "pr-login"):
// the wallpaper blurred and dimmed, the time top-left, one glass card with the avatar and the
// password, RIVEN bottom-left, session + power bottom-right. Same look as the lock screen.
Rectangle {
    id: root
    width: 1280
    height: 800
    color: "#09090F"

    readonly property color accent: config.stringValue("accent") || "#713BDE"
    readonly property color primary: "#E8E5F0"
    readonly property color silver: "#B4B1C4"
    readonly property color muted: "#8C89A0"
    readonly property color hair: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)
    property int sessionIndex: sessionModel.lastIndex >= 0 ? sessionModel.lastIndex : 0
    property string userName: userModel.lastUser
    property string sessionName: ""
    readonly property color danger: "#FF6470"
    property bool busy: false
    property bool failed: false        // the last password was wrong (red field until you type again)
    property bool powerOpen: false

    // First boot (and every live boot) has no "last user": preselect the first
    // account, so Enter signs in without having to pick a user first.
    Repeater {
        model: userModel
        delegate: Item {
            required property string name
            required property int index
            Component.onCompleted: if (index === 0 && !root.userName) root.userName = name
        }
    }
    // Name of the chosen session, for the session pill
    Repeater {
        model: sessionModel
        delegate: Item {
            required property string name
            required property int index
            readonly property bool chosen: index === root.sessionIndex
            onChosenChanged: if (chosen) root.sessionName = name
            Component.onCompleted: if (chosen) root.sessionName = name
        }
    }

    Connections {
        target: sddm
        function onLoginFailed() {
            root.busy = false
            root.failed = true
            password.text = ""
            shake.restart()
            err.text = qsTr("That password did not work. Try again.")
        }
        function onLoginSucceeded() { fadeOut.start() }
    }

    // Wallpaper, blurred (a tiny copy scaled up smoothly) and dimmed
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: "#1E1046" }
            GradientStop { position: 1.0; color: "#09090F" }
        }
    }
    Image {
        anchors.fill: parent
        anchors.margins: -40
        source: config.stringValue("background") ? "file://" + config.stringValue("background") : ""
        sourceSize: Qt.size(56, 35)
        fillMode: Image.PreserveAspectCrop
        smooth: true
        asynchronous: true
        opacity: status === Image.Ready ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 600 } }
    }
    Rectangle { anchors.fill: parent; color: "#000000"; opacity: 0.42 }
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: Qt.rgba(9 / 255, 9 / 255, 15 / 255, 0.2) }
            GradientStop { position: 1.0; color: Qt.rgba(9 / 255, 9 / 255, 15 / 255, 0.7) }
        }
    }

    // Clock, top-left
    Column {
        x: Math.min(72, parent.width * 0.05)
        y: Math.min(54, parent.height * 0.055)
        visible: parent.width >= 1100 || card.y > 290
        transformOrigin: Item.TopLeft
        scale: Math.min(1, parent.width / 1350, parent.height / 700)
        spacing: 2
        property date now: new Date()
        Timer { interval: 1000; running: true; repeat: true; onTriggered: parent.now = new Date() }
        Text { text: Qt.formatTime(parent.now, "HH:mm"); color: root.primary; font.family: "Space Grotesk"; font.weight: Font.Light
               font.pixelSize: Math.max(56, Math.min(96, root.height * 0.095)); font.letterSpacing: -3; font.features: { "tnum": 1 } }
        Text { text: Qt.formatDate(parent.now, "dddd, MMMM d"); color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.65); font.family: "Space Grotesk"; font.pixelSize: 17 }
    }

    // The card
    Item {
        id: card
        anchors.centerIn: parent
        width: Math.max(1, Math.min(360, parent.width - 32))
        height: cardCol.height + 60
        scale: Math.max(0.4, Math.min(1, (parent.height - 100) / height))
        opacity: 0
        NumberAnimation on opacity { to: 1; duration: 200; easing.type: Easing.OutCubic }
        transform: Translate {
            id: shakeT
            NumberAnimation on y { from: 12; to: 0; duration: 320; easing.type: Easing.OutCubic }
        }
        Repeater {
            model: 4
            Rectangle {
                required property int index
                readonly property real spread: (index + 1) * 7
                x: -spread; y: -spread + 18; width: card.width + spread * 2; height: card.height + spread * 2
                radius: spread; color: "black"; opacity: 0.16 / (index + 1)
            }
        }
        Shape {
            anchors.fill: parent
            preferredRendererType: Shape.CurveRenderer
            ShapePath {
                strokeColor: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1); strokeWidth: 1
                fillColor: "#DA100F1B"
                startX: 0.5; startY: 0.5
                PathLine { x: card.width - 22; y: 0.5 }
                PathLine { x: card.width - 0.5; y: 22 }
                PathLine { x: card.width - 0.5; y: card.height - 0.5 }
                PathLine { x: 0.5; y: card.height - 0.5 }
                PathLine { x: 0.5; y: 0.5 }
            }
            ShapePath {
                strokeColor: "#BF9AFF"; strokeWidth: 1.2; fillColor: "transparent"
                startX: card.width - 20; startY: 0.5
                PathLine { x: card.width - 0.5; y: 20 }
            }
        }

        Column {
            id: cardCol
            x: 30; y: 34
            width: card.width - 60
            spacing: 12

            Item {
                anchors.horizontalCenter: parent.horizontalCenter
                width: 92; height: 92
                Rectangle { anchors.centerIn: parent; width: 92; height: 92; radius: 46; color: Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.25) }
                Rectangle {
                    anchors.centerIn: parent
                    width: 84; height: 84; radius: 42
                    gradient: Gradient {
                        GradientStop { position: 0.0; color: root.accent }
                        GradientStop { position: 1.0; color: "#2A1366" }
                    }
                    Text { anchors.centerIn: parent; text: (root.userName || "?").charAt(0).toUpperCase(); color: "#FFFFFF"
                           font.family: "Space Grotesk"; font.pixelSize: 31; font.weight: Font.Medium }
                }
            }
            Text {
                anchors.horizontalCenter: parent.horizontalCenter
                text: root.userName ? root.userName.charAt(0).toUpperCase() + root.userName.slice(1) : ""
                topPadding: 4; bottomPadding: 6
                color: root.primary; font.family: "Space Grotesk"; font.pixelSize: 20; font.weight: Font.Medium
            }
            // Other accounts, when there are several
            Row {
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: 6
                visible: userModel.count > 1
                Repeater {
                    model: userModel
                    delegate: Rectangle {
                        required property string name
                        width: un.width + 20; height: 26; radius: 0
                        color: name === root.userName ? Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.25) : Qt.rgba(1, 1, 1, 0.04)
                        border.width: 1; border.color: root.hair
                        Text { id: un; anchors.centerIn: parent; text: name; color: root.primary; font.family: "Inter"; font.pixelSize: 12 }
                        MouseArea { anchors.fill: parent; onClicked: { root.userName = name; password.forceActiveFocus() } }
                    }
                }
            }
            Rectangle {
                width: parent.width; height: 46; radius: 0
                color: Qt.rgba(0, 0, 0, 0.35)
                border.width: 1
                // red after a wrong password (until you type again), violet while it has focus
                border.color: root.failed ? root.danger : password.activeFocus ? root.accent : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.12)
                Behavior on border.color { ColorAnimation { duration: 120 } }
                // soft focus ring just outside the field (Prime: 0 0 0 4px accent at .12)
                Rectangle {
                    anchors { fill: parent; margins: -4 }
                    color: "transparent"
                    border.width: 3
                    border.color: root.failed ? Qt.rgba(1, 100 / 255, 112 / 255, 0.16) : Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.2)
                    opacity: password.activeFocus || root.failed ? 1 : 0
                    Behavior on opacity { NumberAnimation { duration: 160; easing.type: Easing.OutCubic } }
                }
                Ico { id: lockIco; x: 14; anchors.verticalCenter: parent.verticalCenter; size: 15; color: root.failed ? root.danger : root.muted
                      d: "M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5z M8 10.5V7.5a4 4 0 0 1 8 0v3" }
                TextInput {
                    id: password
                    anchors { left: lockIco.right; right: go.left; leftMargin: 10; rightMargin: 8; verticalCenter: parent.verticalCenter }
                    echoMode: TextInput.Password
                    passwordCharacter: "●"
                    color: root.primary; font.family: "Inter"; font.pixelSize: 14
                    selectionColor: root.accent
                    clip: true
                    focus: true
                    onTextChanged: if (text.length > 0) root.failed = false
                    Keys.onReturnPressed: root.doLogin()
                    Keys.onEnterPressed: root.doLogin()
                    Text { anchors.verticalCenter: parent.verticalCenter; visible: !password.text; text: qsTr("Password"); color: root.muted; font: password.font }
                }
                Rectangle {
                    id: go
                    anchors { right: parent.right; rightMargin: 6; verticalCenter: parent.verticalCenter }
                    width: 34; height: 34; radius: 0
                    color: goMa.containsMouse ? "#8452F0" : root.accent
                    Ico { anchors.centerIn: parent; size: 16; color: "#FFFFFF"; visible: !root.busy; d: "m9 5 7 7-7 7" }
                    // signing in: a small turning arc (runs only while busy)
                    Ico { id: spin; anchors.centerIn: parent; size: 16; color: "#FFFFFF"; visible: root.busy; d: "M12 4a8 8 0 1 1-8 8" }
                    RotationAnimator { target: spin; from: 0; to: 360; duration: 900; loops: Animation.Infinite; running: root.busy }
                    MouseArea { id: goMa; anchors.fill: parent; hoverEnabled: true; onClicked: root.doLogin() }
                }
            }
            Text {
                id: err
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                lineHeight: 1.2
                property string hint: keyboard.capsLock ? qsTr("Caps Lock is on") : qsTr("Type your password and press Enter.\nNo password? Just press Enter.")
                text: hint
                color: text === hint ? (keyboard.capsLock ? "#E6C26A" : root.muted) : "#FF6470"
                font.family: "Inter"; font.pixelSize: 11
            }
        }
    }

    SequentialAnimation {
        id: shake
        NumberAnimation { target: shakeT; property: "x"; to: -12; duration: 50 }
        NumberAnimation { target: shakeT; property: "x"; to: 10; duration: 70 }
        NumberAnimation { target: shakeT; property: "x"; to: -6; duration: 60 }
        NumberAnimation { target: shakeT; property: "x"; to: 0; duration: 60 }
    }

    function doLogin() {
        if (busy) return
        busy = true
        failed = false
        err.text = err.hint
        sddm.login(root.userName, password.text, root.sessionIndex)
    }

    // Footer left: RIVEN
    Row {
        visible: parent.width >= 560
        anchors { left: parent.left; bottom: parent.bottom; leftMargin: 28; bottomMargin: 26 }
        spacing: 10
        Shape {
            width: 18; height: 18
            anchors.verticalCenter: parent.verticalCenter
            ShapePath {
                strokeColor: "transparent"; fillColor: "#A879FF"; fillRule: ShapePath.OddEvenFill
                scale: Qt.size(18 / 96, 18 / 96)
                PathSvg { path: "M61.15 33.8C60.18 32.57 59.29 31.45 58.48 30.47C57.66 29.48 56.92 28.63 56.24 27.93C55.56 27.23 54.94 26.68 54.4 26.28C53.86 25.87 53.39 25.61 52.96 25.39C52.51 25.17 52.09 24.99 51.53 24.8C50.96 24.61 50.24 24.44 49.27 24.33C48.29 24.22 46.98 24.17 45.6 24.23C44.21 24.28 42.9 24.44 41.69 24.68C40.48 24.92 39.37 25.25 38.38 25.64C37.39 26.03 36.51 26.49 35.75 26.98C35 27.47 34.37 28 33.86 28.55C33.35 29.1 32.95 29.66 32.65 30.24C32.35 30.83 32.14 31.44 32.02 32.12C31.9 32.8 31.89 33.65 31.98 34.29C32.06 34.92 32.23 35.41 32.48 35.9C32.73 36.38 33.09 36.87 33.61 37.38C34.13 37.88 34.82 38.4 35.66 38.92C36.5 39.44 37.5 39.96 38.61 40.47C39.72 40.97 40.94 41.46 42.24 41.94C43.55 42.41 44.92 42.88 46.34 43.34C47.75 43.8 49.22 44.24 50.83 44.79C52.45 45.35 54.05 45.97 55.62 46.68C57.18 47.38 58.7 48.17 60.15 49.06C61.6 49.94 62.99 50.93 64.27 52.03C65.55 53.14 66.72 54.37 67.74 55.75C68.75 57.13 69.6 58.65 70.21 60.31C70.66 61.53 70.99 62.81 71.16 64.14L74.03 79.31L68.85 75.74C67.81 77.42 66.45 78.84 64.93 79.97L55.93 90L54.96 83.8C53.82 83.97 52.67 84.08 51.51 84.15C50.75 84.19 49.98 84.21 49.21 84.21L37.12 88.26L38.3 83.06C37.79 82.94 37.29 82.82 36.79 82.69C35.59 82.37 34.44 82 33.34 81.57L22.65 79.78L25.56 76.93C24.63 76.02 23.82 75 23.15 73.9C22.47 72.78 21.93 71.57 21.53 70.3C21.22 69.33 21.24 69.04 21.25 68.75C21.26 68.65 21.26 68.56 21.26 68.45C21.23 67.98 21.22 67.52 21.19 67.06C21.17 66.61 21.15 66.16 21.1 65.71C21.07 65.43 21.05 65.14 21.08 64.84L17.06 66.38L21.72 62.86C21.91 62.45 22.12 62.03 22.31 61.61C22.51 61.16 22.68 60.69 22.77 60.18C22.68 60.69 22.71 61.19 22.81 61.67C22.89 62.11 23.04 62.53 23.2 62.92L28.11 64.86L23.91 64.62C23.98 64.86 24.01 65.09 24.05 65.33C24.11 65.69 24.22 66.05 24.36 66.4C24.51 66.74 24.7 67.08 24.9 67.42C25.11 67.76 25.16 67.72 25.64 68.6C26.13 69.49 26.68 70.27 27.3 70.98C27.91 71.68 28.58 72.32 29.3 72.92C30.03 73.52 30.81 74.1 31.69 74.6C32.58 75.11 33.56 75.54 34.63 75.9C35.7 76.26 36.87 76.54 38.11 76.75C39.35 76.96 40.68 77.09 42.08 77.15C43.47 77.21 44.98 77.2 46.46 77.12C47.94 77.03 49.36 76.88 50.71 76.65C52.06 76.42 53.32 76.12 54.47 75.75C55.61 75.38 56.64 74.94 57.52 74.47C58.41 73.99 59.14 73.47 59.74 72.92C60.34 72.38 60.81 71.82 61.2 71.2C61.58 70.58 61.88 69.9 62.07 69.06C62.25 68.21 62.32 67.11 62.23 66.2C62.14 65.28 61.91 64.49 61.57 63.76C61.23 63.03 60.77 62.35 60.19 61.68C59.6 61.02 58.88 60.38 58.02 59.77C57.17 59.16 56.19 58.58 55.11 58.04C54.02 57.5 52.83 57.01 51.57 56.55C50.3 56.1 48.97 55.7 47.6 55.33C46.22 54.97 44.71 54.62 43.18 54.23C41.66 53.84 40.1 53.42 38.55 52.94C37 52.45 35.45 51.91 33.93 51.28C32.32 50.61 30.74 49.84 29.23 48.9L26.98 53.04L21.36 40.33C20.79 39.05 20.36 37.66 20.11 36.22C19.98 35.4 19.89 34.55 19.86 33.75L13.6 34.3L23.29 22C23.69 21.43 24.11 20.89 24.56 20.36C25.49 19.28 26.52 18.3 27.64 17.41L23.54 12.64L38.91 12.21C41.11 11.7 43.42 11.41 45.81 11.33L45.33 6L57.14 13.06C58.11 13.48 59.01 13.99 59.84 14.55C61.09 15.41 62.16 16.41 63.08 17.43C63.99 18.45 64.76 19.51 65.47 20.55C66.19 21.6 66.85 22.64 67.56 23.69C67.76 24 67.97 24.3 68.18 24.61C69.42 22.73 69.65 17.78 69.54 11.96C70.26 18.97 72.4 26.41 73.88 28.88L79.82 29.8L77.58 34.61C79.52 38.7 81.57 44.01 82.4 49.41L80.89 49.97L79.1 47.71L76.31 48.84L77.59 46.09L74.61 42.61L72.49 43.21L73.31 41.25L68.67 36.49L70.73 44.82L73.2 44.38L71.55 47.21L73.25 52.35C69.36 51.55 65.08 46.71 63.45 41.93L59.91 41.29L62.51 37.48C62.29 36.43 62.2 35.27 61.44 33.57ZM75.4 34.61 74.86 37.2 78.41 40.02Z" }
            }
        }
        Text { anchors.verticalCenter: parent.verticalCenter; text: "RIVEN"; color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.6)
               font.family: "Space Grotesk"; font.pixelSize: 13; font.weight: Font.Medium; font.letterSpacing: 4 }
    }

    // Footer right: session pill (click to cycle) and power
    Row {
        anchors { right: parent.right; bottom: parent.bottom; rightMargin: 28; bottomMargin: 22 }
        spacing: 6
        Rectangle {
            visible: sessionModel.rowCount() > 0
            height: 38; width: sesRow.width + 22; radius: 0
            color: Qt.rgba(14 / 255, 14 / 255, 22 / 255, 0.5); border.width: 1; border.color: root.hair
            Row {
                id: sesRow
                anchors.centerIn: parent
                spacing: 8
                Ico { anchors.verticalCenter: parent.verticalCenter; size: 14; color: root.muted; d: "m12 3.5 9 4.5-9 4.5-9-4.5z M3 12l9 4.5 9-4.5M3 16l9 4.5 9-4.5" }
                Text { anchors.verticalCenter: parent.verticalCenter; text: root.sessionName || "RIVEN"; color: root.primary; font.family: "Inter"; font.pixelSize: 12; font.weight: Font.Medium }
                Ico { anchors.verticalCenter: parent.verticalCenter; size: 12; color: root.silver; d: "m5 9 7 7 7-7"; visible: sessionModel.rowCount() > 1 }
            }
            MouseArea { anchors.fill: parent; enabled: sessionModel.rowCount() > 1; onClicked: root.sessionIndex = (root.sessionIndex + 1) % sessionModel.rowCount() }
        }
        Rectangle {
            width: 38; height: 38; radius: 0
            color: root.powerOpen ? Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.25) : Qt.rgba(14 / 255, 14 / 255, 22 / 255, 0.5)
            border.width: 1; border.color: root.hair
            Ico { anchors.centerIn: parent; size: 16; color: pwMa.containsMouse ? root.primary : root.silver; d: "M12 3v8 M6.6 6.6a7.5 7.5 0 1 0 10.8 0" }
            MouseArea { id: pwMa; anchors.fill: parent; hoverEnabled: true; onClicked: root.powerOpen = !root.powerOpen }
        }
    }
    // Power menu
    Rectangle {
        visible: root.powerOpen
        anchors { right: parent.right; bottom: parent.bottom; rightMargin: 28; bottomMargin: 68 }
        width: 170; height: pmCol.height + 12; radius: 0
        color: Qt.rgba(14 / 255, 14 / 255, 22 / 255, 0.92); border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.1)
        Column {
            id: pmCol
            x: 6; y: 6; width: parent.width - 12
            Repeater {
                model: [{ t: qsTr("Sleep"), ok: sddm.canSuspend, f: "suspend", d: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" },
                        { t: qsTr("Restart"), ok: sddm.canReboot, f: "reboot", d: "M20 11.5a8 8 0 1 1-2.3-5.6 M20 4v4.5h-4.5" },
                        { t: qsTr("Shut down"), ok: sddm.canPowerOff, f: "powerOff", d: "M12 3v8 M6.6 6.6a7.5 7.5 0 1 0 10.8 0" }]
                delegate: Rectangle {
                    required property var modelData
                    visible: modelData.ok
                    width: pmCol.width; height: visible ? 34 : 0; radius: 0
                    color: pma.containsMouse ? Qt.rgba(1, 1, 1, 0.07) : "transparent"
                    Row {
                        x: 10; anchors.verticalCenter: parent.verticalCenter; spacing: 10
                        Ico { anchors.verticalCenter: parent.verticalCenter; size: 15; color: root.silver; d: modelData.d }
                        Text { anchors.verticalCenter: parent.verticalCenter; text: modelData.t; color: root.primary; font.family: "Inter"; font.pixelSize: 13 }
                    }
                    MouseArea { id: pma; anchors.fill: parent; hoverEnabled: true; onClicked: sddm[modelData.f]() }
                }
            }
        }
    }

    Rectangle { id: veil; anchors.fill: parent; color: "black"; opacity: 0 }
    NumberAnimation { id: fadeOut; target: veil; property: "opacity"; to: 1; duration: 200; easing.type: Easing.OutCubic }
    Component.onCompleted: password.forceActiveFocus()

    component Ico: Shape {
        id: ico
        property string d: ""
        property real size: 16
        property color color: "#E8E5F0"
        width: size; height: size
        preferredRendererType: Shape.CurveRenderer
        ShapePath {
            strokeColor: ico.color; strokeWidth: Math.max(1.2, 1.75 * ico.size / 24); fillColor: "transparent"
            capStyle: ShapePath.RoundCap; joinStyle: ShapePath.RoundJoin
            scale: Qt.size(ico.size / 24, ico.size / 24)
            PathSvg { path: ico.d }
        }
    }
}
