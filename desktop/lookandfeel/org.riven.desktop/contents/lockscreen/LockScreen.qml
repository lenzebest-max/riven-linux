// RIVEN lock screen (the Prime login design). kscreenlocker_greet (KWin's screen locker) loads it from the
// look-and-feel package named in kdeglobals (LookAndFeelPackage=org.riven.desktop).
//
// It uses only QtQuick and QtQuick.Shapes, which RIVEN installs. KDE's own lock screen and
// kscreenlocker's built-in fallback need Plasma modules RIVEN does not ship; without this
// file the locker fails to start and the session cannot be unlocked.
//
// Greeter contract (kscreenlocker 6.3, greeter/greeterapp.cpp): the greeter sets `locked`,
// `viewVisible`, `suspendToRamSupported`, `suspendToDiskSupported` on the root item and
// connects its `suspendToRam()` / `suspendToDisk()` signals; the context object
// `authenticator` runs PAM (startAuthenticating, respond, succeeded, failed, hadPrompt,
// promptForSecretChanged, infoMessage, errorMessage). The QML asks to finish with Qt.quit();
// the greeter only exits (and unlocks) when the authenticator reports success.
// It is installed twice: as the Plasma shell package the 6.3 greeter loads
// (/usr/share/plasma/shells/org.riven.desktop) and as the look-and-feel package.
import QtQuick
import QtQuick.Shapes
import QtCore

Rectangle {
    id: lockScreen
    color: "#000000"

    property bool locked: false
    property bool viewVisible: false
    property bool suspendToRamSupported: false
    property bool suspendToDiskSupported: false
    signal suspendToRam()
    signal suspendToDisk()
    signal unlockRequested()   // newer greeters; harmless for 6.3

    readonly property color accent: "#713BDE"
    readonly property color primary: "#E8E5F0"
    readonly property color muted: "#8C89A0"
    readonly property color line: "#2A2B2E"
    readonly property color danger: "#FF6470"
    // square corners unless the user turned "Rounded corners" on (shell.json roundedCorners, like Theme.r)
    property bool rounded: false
    function r(v) { return rounded ? v : 0 }
    property bool failed: false        // the last password was wrong (red field until you type again)
    property bool busy: false
    property bool passwordless: false   // PAM accepted without asking (account has no password)
    property string message: ""

    function userName() {
        return (typeof kscreenlocker_userName !== "undefined" && kscreenlocker_userName) ? kscreenlocker_userName : ""
    }
    function displayName() { const u = userName(); return u ? u.charAt(0).toUpperCase() + u.slice(1) : "" }
    function finish() { unlockRequested(); Qt.quit() }
    // Enter with an empty field on an account without a password: PAM may still be deciding (slow
    // machines); remember it and unlock as soon as PAM says yes. A watchdog restarts a stuck attempt.
    property bool pendingEmpty: false
    // The password is kept until PAM has actually asked for it. A reply sent while PAM is not
    // asking (the screen has sat locked for a long time, or PAM restarted) is lost, and the old
    // screen then waited on "Checking…" forever (seen in VirtualBox, 2026-12-06). Now: ask PAM
    // first, answer when it prompts, retry twice, and say so if it still does not answer.
    property string pending: ""
    property bool waitingForPrompt: false
    property int tries: 0
    function pamAsking() {
        return typeof authenticator.promptForSecret === "string" && authenticator.promptForSecret.length > 0
    }
    function submit() {
        if (passwordless) { finish(); return }
        if (busy) return
        busy = true
        failed = false
        message = ""
        pending = input.text
        pendingEmpty = pending === ""
        tries = 0
        send()
    }
    function send() {
        watchdog.restart()
        if (typeof authenticator.promptForSecret === "string" && !pamAsking()) {
            waitingForPrompt = true
            authenticator.startAuthenticating()
            return
        }
        waitingForPrompt = false
        authenticator.respond(pending)
    }
    Timer {
        id: watchdog; interval: 4000
        onTriggered: {
            if (!lockScreen.busy) return
            if (++lockScreen.tries < 3) { lockScreen.waitingForPrompt = true; authenticator.startAuthenticating() }
            else { lockScreen.busy = false; lockScreen.waitingForPrompt = false; lockScreen.message = qsTr("The password check did not answer. Press Enter to try again.") }
        }
    }

    Timer { id: restart; interval: 400; onTriggered: authenticator.startAuthenticating() }

    Connections {
        target: authenticator
        function onSucceeded() {
            watchdog.stop()
            if (authenticator.hadPrompt) {
                lockScreen.finish()
            } else {
                lockScreen.passwordless = true
                lockScreen.busy = false
                if (lockScreen.pendingEmpty) { lockScreen.finish(); return }
                input.forceActiveFocus()
            }
        }
        function onFailed(kind) {
            if (kind) return               // fingerprint / smart card, not the password
            watchdog.stop()
            lockScreen.pending = ""
            lockScreen.busy = false
            lockScreen.failed = true
            lockScreen.message = qsTr("That password did not work. Try again.")
            input.text = ""
            shake.restart()
            restart.start()
        }
        function onPromptForSecretChanged() {
            if (lockScreen.busy && lockScreen.waitingForPrompt && lockScreen.pamAsking()) {
                lockScreen.waitingForPrompt = false
                authenticator.respond(lockScreen.pending)
            }
            input.forceActiveFocus()
        }
        function onErrorMessageChanged() { if (authenticator.errorMessage) lockScreen.message = authenticator.errorMessage }
        function onInfoMessageChanged() { if (authenticator.infoMessage) lockScreen.message = authenticator.infoMessage }
    }

    Component.onCompleted: {
        authenticator.startAuthenticating()
        input.forceActiveFocus()
        loadClockStyle()
    }

    // ---------------------------------------------------------------- Prime look
    // Same design as the Prime login (riven-concepts/concepts/e-prime): the wallpaper, blurred and
    // dimmed; the time top-left; one glass card with the avatar and the password; RIVEN bottom-left.
    property date now: new Date()
    property string clockStyle: "classic"
    property string clockFont: "Space Grotesk"
    property bool clock24h: true
    property string wallpaper: "/usr/share/riven/wallpapers/riven-flow.png"
    Timer { interval: 1000; running: true; repeat: true; onTriggered: lockScreen.now = new Date() }
    function loadClockStyle() {
        const x = new XMLHttpRequest()
        x.onreadystatechange = function () {
            if (x.readyState !== XMLHttpRequest.DONE || !x.responseText) return
            try {
                const s = JSON.parse(x.responseText)
                if (s.lockClock) lockScreen.clockStyle = s.lockClock
                if (s.lockFont) lockScreen.clockFont = s.lockFont === "ui" ? "Inter" : s.lockFont === "mono" ? "JetBrains Mono" : "Space Grotesk"
                if (s.clock24h !== undefined) lockScreen.clock24h = !!s.clock24h
                lockScreen.rounded = !!s.roundedCorners
                if (typeof s.wallpaper === "string" && s.wallpaper.indexOf("image:") === 0) lockScreen.wallpaper = s.wallpaper.slice(6)
            } catch (e) {}
        }
        x.open("GET", StandardPaths.writableLocation(StandardPaths.GenericConfigLocation) + "/riven/shell.json")
        x.send()
    }
    function words(d) {
        const ones = ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"]
        const teens = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
        const tens = ["", "", "twenty", "thirty", "forty", "fifty"]
        const h = ones[d.getHours() % 12], m = d.getMinutes()
        if (m === 0) return h + "\no'clock"
        const mw = m < 10 ? "oh " + ones[m] : m < 20 ? teens[m - 10] : tens[Math.floor(m / 10)] + (m % 10 ? "-" + ones[m % 10] : "")
        return h + "\n" + mw
    }

    // Wallpaper, blurred: drawn from a tiny copy and scaled up smoothly (a cheap, dependable blur
    // that needs no effects module), then dimmed like the Prime login (brightness .55, dark fade).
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
        source: lockScreen.wallpaper ? "file://" + lockScreen.wallpaper : ""
        sourceSize: Qt.size(56, 35)
        fillMode: Image.PreserveAspectCrop
        smooth: true
        asynchronous: true
        opacity: status === Image.Ready ? 1 : 0
        Behavior on opacity { NumberAnimation { duration: 400 } }
    }
    Rectangle { anchors.fill: parent; color: "#000000"; opacity: 0.42 }
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0.0; color: Qt.rgba(9 / 255, 9 / 255, 15 / 255, 0.2) }
            GradientStop { position: 1.0; color: Qt.rgba(9 / 255, 9 / 255, 15 / 255, 0.7) }
        }
    }

    // Clock, top-left. Style and font come from the user's RIVEN settings
    // (Control Center → Appearance → Lock screen clock): classic (Prime), inverted, stacked, words, one.
    Item {
        id: clockBox
        x: Math.min(72, parent.width * 0.05)
        y: Math.min(54, parent.height * 0.055)
        visible: parent.width >= 1100 || card.y > 290
        transformOrigin: Item.TopLeft
        scale: Math.min(1, parent.width / 1350, parent.height / 700)
        readonly property int big: Math.max(56, Math.min(96, lockScreen.height * 0.095))
        readonly property string hh: Qt.formatTime(lockScreen.now, lockScreen.clock24h ? "HH" : "hh")
        readonly property string mm: Qt.formatTime(lockScreen.now, "mm")
        readonly property string timeText: Qt.formatTime(lockScreen.now, lockScreen.clock24h ? "HH:mm" : "hh:mm AP")
        readonly property string dateText: Qt.formatDate(lockScreen.now, "dddd, MMMM d")
        width: 700; height: 320
        Column {   // classic (the Prime clock) and inverted
            visible: lockScreen.clockStyle === "classic" || lockScreen.clockStyle === "inverted"
            spacing: 2
            Text { visible: lockScreen.clockStyle === "inverted"; text: clockBox.dateText; color: lockScreen.primary; font.family: lockScreen.clockFont; font.pixelSize: 17 }
            Text { text: clockBox.timeText; color: lockScreen.clockStyle === "inverted" ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.65) : lockScreen.primary
                   font.family: lockScreen.clockFont; font.weight: Font.Light; font.letterSpacing: -clockBox.big * 0.04
                   font.pixelSize: lockScreen.clockStyle === "inverted" ? clockBox.big * 0.6 : clockBox.big; font.features: { "tnum": 1 } }
            Text { visible: lockScreen.clockStyle === "classic"; text: clockBox.dateText; color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.65)
                   font.family: lockScreen.clockFont; font.pixelSize: 17 }
        }
        Column {   // stacked: hours over minutes, minutes in Lavender
            visible: lockScreen.clockStyle === "stacked"
            spacing: -clockBox.big * 0.18
            Text { text: clockBox.hh; color: lockScreen.primary; font.family: lockScreen.clockFont; font.weight: Font.Bold; font.pixelSize: clockBox.big * 1.15 }
            Text { text: clockBox.mm; color: "#A879FF"; font.family: lockScreen.clockFont; font.weight: Font.Bold; font.pixelSize: clockBox.big * 1.15 }
            Text { topPadding: clockBox.big * 0.25; text: clockBox.dateText; color: lockScreen.muted; font.family: lockScreen.clockFont; font.pixelSize: 16 }
        }
        Column {   // words: "three / thirty-three"
            visible: lockScreen.clockStyle === "words"
            spacing: 8
            Text { text: lockScreen.words(lockScreen.now); color: lockScreen.primary; font.family: lockScreen.clockFont; font.weight: Font.Medium
                   font.pixelSize: clockBox.big * 0.62; lineHeight: 0.95 }
            Text { text: clockBox.dateText; color: lockScreen.muted; font.family: lockScreen.clockFont; font.pixelSize: 16 }
        }
        Row {      // one: a single huge hour with the minutes beside it
            visible: lockScreen.clockStyle === "one"
            spacing: 10
            Text { text: clockBox.hh; color: lockScreen.primary; font.family: lockScreen.clockFont; font.weight: Font.Light; font.pixelSize: clockBox.big * 1.6 }
            Column {
                anchors.verticalCenter: parent.verticalCenter
                Text { text: clockBox.mm; color: "#A879FF"; font.family: lockScreen.clockFont; font.pixelSize: clockBox.big * 0.5 }
                Text { text: Qt.formatDate(lockScreen.now, "ddd d MMM"); color: lockScreen.muted; font.family: lockScreen.clockFont; font.pixelSize: 15 }
            }
        }
    }

    // The card (Prime .pr-login-card): 340 wide, glass, the top-right corner cut.
    Item {
        id: card
        NumberAnimation on opacity { from: 0; to: 1; duration: 220; easing.type: Easing.OutCubic }
        anchors.centerIn: parent
        width: Math.max(1, Math.min(360, parent.width - 32))
        height: cardCol.height + 60
        scale: Math.max(0.4, Math.min(1, (parent.height - 100) / height))
        transform: Translate {
            id: shakeT
            NumberAnimation on y { from: 12; to: 0; duration: 320; easing.type: Easing.OutCubic }
        }
        // soft drop shadow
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
            ShapePath {   // violet glint on the cut edge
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

            // Avatar: violet gradient disc with the first letter, a soft ring and glow
            Item {
                anchors.horizontalCenter: parent.horizontalCenter
                width: 92; height: 92
                Rectangle { anchors.centerIn: parent; width: 92; height: 92; radius: 46; color: Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.25) }
                Rectangle {
                    anchors.centerIn: parent
                    width: 84; height: 84; radius: 42
                    gradient: Gradient {
                        orientation: Gradient.Vertical
                        GradientStop { position: 0.0; color: lockScreen.accent }
                        GradientStop { position: 1.0; color: "#2A1366" }
                    }
                    Text { anchors.centerIn: parent; text: (lockScreen.displayName() || "?").charAt(0).toUpperCase()
                           color: "#FFFFFF"; font.family: "Space Grotesk"; font.pixelSize: 31; font.weight: Font.Medium }
                }
            }

            Text {
                anchors.horizontalCenter: parent.horizontalCenter
                text: lockScreen.displayName()
                visible: text.length > 0
                topPadding: 4; bottomPadding: 6
                color: lockScreen.primary
                font.family: "Space Grotesk"; font.pixelSize: 20; font.weight: Font.Medium
            }

            // Password (Prime .pr-pass): lock glyph, the field, a violet arrow key
            Rectangle {
                id: field
                width: parent.width; height: 46; radius: lockScreen.r(12)
                color: Qt.rgba(0, 0, 0, 0.35)
                border.width: 1
                // red after a wrong password (until you type again), violet while it has focus
                border.color: lockScreen.failed ? lockScreen.danger
                              : input.activeFocus || lockScreen.passwordless ? lockScreen.accent : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.12)
                Behavior on border.color { ColorAnimation { duration: 120 } }
                // soft focus ring just outside the field (Prime: 0 0 0 4px accent at .12)
                Rectangle {
                    anchors { fill: parent; margins: -4 }
                    radius: lockScreen.r(15)
                    color: "transparent"
                    border.width: 3
                    border.color: lockScreen.failed ? Qt.rgba(1, 100 / 255, 112 / 255, 0.16) : Qt.rgba(113 / 255, 59 / 255, 222 / 255, 0.2)
                    opacity: input.activeFocus || lockScreen.failed ? 1 : 0
                    Behavior on opacity { NumberAnimation { duration: 160; easing.type: Easing.OutCubic } }
                }
                Ico { id: lockIco; x: 14; anchors.verticalCenter: parent.verticalCenter; size: 15; color: lockScreen.failed ? lockScreen.danger : lockScreen.muted
                      d: "M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5z M8 10.5V7.5a4 4 0 0 1 8 0v3" }
                TextInput {
                    id: input
                    anchors { left: lockIco.right; right: go.left; verticalCenter: parent.verticalCenter; leftMargin: 10; rightMargin: 8 }
                    focus: true
                    visible: !lockScreen.passwordless
                    enabled: !lockScreen.busy
                    echoMode: TextInput.Password
                    passwordCharacter: "●"
                    color: lockScreen.primary
                    selectionColor: lockScreen.accent
                    font.family: "Inter"; font.pixelSize: 14
                    clip: true
                    onAccepted: lockScreen.submit()
                    Keys.onEnterPressed: lockScreen.submit()
                    // Typing ripple (fun add-on C13): each key sends a soft violet ring out from the newest dot.
                    onTextChanged: if (text.length > 0) { lockScreen.failed = false; ripple.x = Math.min(cursorRectangle.x, width) - 18; ripple.restartRipple() }
                    Rectangle {
                        id: ripple
                        width: 36; height: 36; radius: 18; y: (input.height - height) / 2
                        color: "transparent"; border.width: 1.5; border.color: lockScreen.accent; opacity: 0
                        function restartRipple() { rippleAnim.restart() }
                        ParallelAnimation {
                            id: rippleAnim
                            NumberAnimation { target: ripple; property: "scale"; from: 0.2; to: 1.4; duration: 520; easing.type: Easing.OutCubic }
                            NumberAnimation { target: ripple; property: "opacity"; from: 0.8; to: 0; duration: 520; easing.type: Easing.OutCubic }
                        }
                    }
                    Text {
                        anchors.verticalCenter: parent.verticalCenter
                        visible: !input.text && !lockScreen.busy
                        text: qsTr("Password")
                        color: lockScreen.muted
                        font: input.font
                    }
                }
                // Accounts without a password: PAM already accepted; Enter or a click unlocks.
                Text {
                    anchors { left: lockIco.right; leftMargin: 10; verticalCenter: parent.verticalCenter }
                    visible: lockScreen.passwordless
                    text: qsTr("Press Enter to unlock")
                    color: lockScreen.primary
                    font.family: "Inter"; font.pixelSize: 14
                }
                MouseArea {
                    anchors.fill: parent
                    onClicked: lockScreen.passwordless ? lockScreen.finish() : input.forceActiveFocus()
                }
                Rectangle {
                    id: go
                    anchors { right: parent.right; rightMargin: 6; verticalCenter: parent.verticalCenter }
                    width: 34; height: 34; radius: lockScreen.r(9)
                    color: goMa.containsMouse ? "#8452F0" : lockScreen.accent
                    Ico { anchors.centerIn: parent; size: 16; color: "#FFFFFF"; visible: !lockScreen.busy; d: "m9 5 7 7-7 7" }
                    // checking: a small turning arc (runs only while busy)
                    Ico { id: spin; anchors.centerIn: parent; size: 16; color: "#FFFFFF"; visible: lockScreen.busy; d: "M12 4a8 8 0 1 1-8 8" }
                    RotationAnimator { target: spin; from: 0; to: 360; duration: 900; loops: Animation.Infinite; running: lockScreen.busy }
                    MouseArea { id: goMa; anchors.fill: parent; hoverEnabled: true; onClicked: lockScreen.submit() }
                }
                Keys.onReturnPressed: lockScreen.submit()
            }

            Text {
                width: parent.width
                horizontalAlignment: Text.AlignHCenter
                wrapMode: Text.WordWrap
                text: lockScreen.busy ? qsTr("Checking…") : (lockScreen.message || qsTr("Type your password and press Enter."))
                color: lockScreen.message && !lockScreen.busy ? "#FF6470" : lockScreen.muted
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

    // Enter anywhere (e.g. before the field has focus) submits.
    Keys.onReturnPressed: lockScreen.submit()
    Keys.onEnterPressed: lockScreen.submit()

    // Footer: RIVEN bottom-left, Sleep bottom-right (only when the machine can sleep).
    Row {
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
    Row {
        anchors { right: parent.right; bottom: parent.bottom; rightMargin: 28; bottomMargin: 22 }
        spacing: 6
        Rectangle {
            height: 38; width: lockedRow.width + 22; radius: 0
            color: Qt.rgba(14 / 255, 14 / 255, 22 / 255, 0.5); border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)
            Row {
                id: lockedRow
                anchors.centerIn: parent
                spacing: 8
                Ico { anchors.verticalCenter: parent.verticalCenter; size: 14; color: lockScreen.muted
                      d: "M6.5 10.5h11a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5v-7a1.5 1.5 0 0 1 1.5-1.5z M8 10.5V7.5a4 4 0 0 1 8 0v3" }
                Text { anchors.verticalCenter: parent.verticalCenter; text: qsTr("Locked"); color: "#B4B1C4"; font.family: "Inter"; font.pixelSize: 12 }
            }
        }
        Rectangle {
            visible: lockScreen.suspendToRamSupported
            width: 38; height: 38; radius: 0
            color: Qt.rgba(14 / 255, 14 / 255, 22 / 255, 0.5); border.width: 1; border.color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)
            Ico { anchors.centerIn: parent; size: 16; color: sleepMa.containsMouse ? lockScreen.primary : "#B4B1C4"; d: "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" }
            MouseArea { id: sleepMa; anchors.fill: parent; hoverEnabled: true; onClicked: lockScreen.suspendToRam() }
        }
    }

    // A RIVEN line icon (24 px grid, stroked) from SVG path data.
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
