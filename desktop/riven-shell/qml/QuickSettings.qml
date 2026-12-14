import QtQuick
import QtQuick.Window
import QtQuick.Controls.Basic
import Riven.Core
import Riven.UI

// Quick Settings (the Prime design, .pr-quick): a 3-wide grid of tiles, volume/output, brightness,
// media, battery and power. Every control drives the real service (NetworkManager, BlueZ, rfkill,
// PipeWire, power-profiles-daemon, KWin) and shows the state the service reports back.
// Opens with a short fade + lift (transforms only); sub-pages swap instantly.
Window {
    id: win
    property var shellScreen
    property bool isPrimary: true
    color: "transparent"
    title: "RIVEN Quick Settings"
    width: shellScreen ? shellScreen.geometry.width : 1280
    height: shellScreen ? shellScreen.geometry.height : 800
    readonly property bool open: Shell.openPanel === "quick"
    visible: open || fade.running
    property string page: "main"   // main | wifi | audio
    onOpenChanged: if (open) { page = "main"; Network.refresh(); Audio.refresh(); Bluetooth.refresh(); Power.refresh(); Qt.callLater(updateBlur); keys.forceActiveFocus() }
                   else powerMenu.close()
    readonly property color hair: Theme.ink(0.07)

    function updateBlur() {
        Blur.setRegions(win, [{ x: panel.x, y: panel.y, width: panel.width, height: panel.height, radius: panel.radius }], Theme.blur)
    }

    Item { id: keys; focus: true; Keys.onEscapePressed: Shell.closePanels() }
    // Escape closes the panel wherever the focus is (a password field, a button); an open power menu closes first
    Shortcut { sequence: "Escape"; enabled: win.open && !powerMenu.visible; onActivated: Shell.closePanels() }

    RivenMenu {
        id: powerMenu
        model: [
            { text: qsTr("Lock"), icon: "system-lock-screen", action: () => { Shell.closePanels(); Power.lock() } },
            { text: qsTr("Sleep"), icon: "moon", enabled: Power.canSuspend, action: () => { Shell.closePanels(); Power.suspend() } },
            { text: qsTr("Restart"), icon: "system-reboot", action: () => { Shell.closePanels(); Power.reboot() } },
            { text: qsTr("Shut down"), icon: "system-shutdown", danger: true, action: () => { Shell.closePanels(); Power.powerOff() } },
            { separator: true },
            { text: qsTr("Sign out"), icon: "system-log-out", action: () => { Shell.closePanels(); Shell.logout() } }
        ]
    }

    MouseArea { anchors.fill: parent; onClicked: Shell.closePanels() }

    Glass {
        id: panel
        width: Theme.panelWidth(win.width, 380)
        height: Math.min(body.implicitHeight + 32, win.height - Theme.dockClearance(win.height) - 12)
        x: win.width - width - (win.width < 480 ? 8 : 12)
        y: win.height - height - Theme.dockClearance(win.height)
        radius: Theme.r(18)
        elevation: 3
        chamfer: true
        cutSize: 16
        highlight: true
        tint: Theme.backdrop
        // without blur behind it, a see-through panel shows the desktop widgets as clutter
        alpha: Theme.blur ? -1 : 1
        border: Theme.panelEdge
        opacity: win.open ? 1 : 0
        transform: Translate { y: win.open ? 0 : 10; Behavior on y { NumberAnimation { duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } } }
        Behavior on opacity { NumberAnimation { id: fade; duration: win.open ? Theme.enterPanel : Theme.exitPanel; easing.type: Easing.OutCubic } }
        onHeightChanged: Qt.callLater(win.updateBlur)
        onWidthChanged: Qt.callLater(win.updateBlur)
        onXChanged: Qt.callLater(win.updateBlur)
        onYChanged: Qt.callLater(win.updateBlur)
        MouseArea { anchors.fill: parent }

        Flickable {
            anchors { fill: parent; margins: 16 }
            contentHeight: body.implicitHeight
            ScrollBar.vertical: RivenScrollBar { }
            clip: true
            boundsBehavior: Flickable.StopAtBounds

            Column {
                id: body
                width: parent.width
                spacing: 12

                // ======================================================= main
                Grid {
                    visible: win.page === "main"
                    columns: body.width < 306 ? 2 : 3
                    columnSpacing: 6; rowSpacing: 6
                    width: parent.width
                    readonly property real tileW: (body.width - columnSpacing * (columns - 1)) / columns
                    Toggle {
                        width: parent.tileW
                        icon: "wifi"
                        label: qsTr("Wi-Fi")
                        sublabel: !Network.wifiHardware ? qsTr("No adapter") : Network.primaryType === "wifi" ? Network.primaryName : (Network.wifiEnabled ? qsTr("Not connected") : qsTr("Off"))
                        checked: Network.wifiEnabled && Network.wifiHardware
                        available: Network.available && Network.wifiHardware
                        hasMore: true
                        onToggled: Network.setWifiEnabled(!Network.wifiEnabled)
                        onMore: { win.page = "wifi"; Network.scan() }
                    }
                    Toggle {
                        width: parent.tileW
                        icon: Network.primaryType === "ethernet" ? "network" : "lock"
                        label: Network.primaryType === "ethernet" ? qsTr("Ethernet") : qsTr("VPN")
                        sublabel: Network.primaryType === "ethernet" ? Network.primaryName
                                  : Network.vpns.length ? (Network.vpns.some(v => v.active) ? qsTr("Connected") : Network.vpns[0].name) : qsTr("Not set up")
                        checked: Network.primaryType === "ethernet" || Network.vpns.some(v => v.active)
                        available: Network.primaryType === "ethernet" || Network.vpns.length > 0
                        // Ethernet has nothing to toggle here (it used to switch the first VPN
                        // instead, silently): open the network settings. VPN: the tile turns
                        // the active VPN off, or the first one on.
                        onToggled: {
                            if (Network.primaryType === "ethernet") { Shell.openControlCenter("network"); return }
                            const on = Network.vpns.find(v => v.active)
                            if (on) Network.setVpn(on.name, false)
                            else if (Network.vpns.length) Network.setVpn(Network.vpns[0].name, true)
                        }
                    }
                    Toggle {
                        width: parent.tileW
                        icon: "bluetooth"
                        label: qsTr("Bluetooth")
                        sublabel: !Bluetooth.available ? qsTr("No adapter") : Bluetooth.powered ? qsTr("On") : qsTr("Off")
                        checked: Bluetooth.powered
                        available: Bluetooth.available
                        onToggled: Bluetooth.setPowered(!Bluetooth.powered)
                    }
                    Toggle {
                        width: parent.tileW
                        icon: "send"
                        label: qsTr("Airplane")
                        sublabel: Network.airplaneMode ? qsTr("On") : qsTr("Off")
                        checked: Network.airplaneMode
                        onToggled: Network.setAirplaneMode(!Network.airplaneMode)
                    }
                    Toggle {
                        width: parent.tileW
                        icon: "moon"
                        label: qsTr("Focus")
                        sublabel: Settings.values.dnd ? qsTr("Urgent only") : qsTr("Off")
                        checked: !!Settings.values.dnd
                        onToggled: Settings.set("dnd", !Settings.values.dnd)
                    }
                    Toggle {
                        width: parent.tileW
                        icon: "gauge"
                        label: qsTr("Performance")
                        sublabel: Theme.performance ? qsTr("Fewer effects") : qsTr("Off")
                        checked: Theme.performance
                        onToggled: Settings.set("performanceMode", !Settings.values.performanceMode)
                    }
                    Toggle {
                        width: parent.tileW
                        icon: "sun"
                        label: qsTr("Night light")
                        sublabel: checked ? qsTr("On") : qsTr("Off")
                        checked: !!Settings.values.nightLight
                        onToggled: Settings.set("nightLight", !Settings.values.nightLight)
                    }
                    // Add-on tiles (Add-on Center → Quick settings)
                    Repeater {
                        model: (Settings.values.qsTiles || []).filter(t => ["caffeine", "micmute", "record", "picker", "snap", "clipboard", "vault"].indexOf(t) >= 0)
                        Toggle {
                            required property string modelData
                            width: parent.tileW
                            readonly property var spec: ({
                                caffeine: { i: "eye", l: qsTr("Keep awake"), s: Shell.caffeine ? qsTr("On") : qsTr("Off"), c: Shell.caffeine },
                                micmute: { i: "mic", l: qsTr("Microphone"), s: Shell.micMuted ? qsTr("Muted") : qsTr("On"), c: !Shell.micMuted },
                                record: { i: "video", l: qsTr("Record"), s: qsTr("Pick an area"), c: false },
                                picker: { i: "palette", l: qsTr("Colour"), s: qsTr("Pick a colour"), c: false },
                                snap: { i: "tile", l: qsTr("Snap"), s: "Super+Z", c: false },
                                clipboard: { i: "copy", l: qsTr("Clipboard"), s: "Super+V", c: false },
                                vault: { i: "lock", l: qsTr("Vault"), s: qsTr("Lock or open"), c: false }
                            })[modelData]
                            icon: spec.i; label: spec.l; sublabel: spec.s; checked: spec.c
                            onToggled: modelData === "snap" ? Shell.setOpenPanel("snap") : modelData === "clipboard" ? Shell.setOpenPanel("clipboard") : Shell.quickAction(modelData)
                        }
                    }
                    Toggle {
                        width: parent.tileW
                        visible: Power.profiles.length > 0
                        icon: "bolt"
                        label: qsTr("Power")
                        sublabel: Power.profile === "performance" ? qsTr("Fast") : Power.profile === "power-saver" ? qsTr("Saver") : qsTr("Balanced")
                        checked: Power.profile === "performance"
                        onToggled: {
                            const p = Power.profiles
                            Power.setProfile(p[(p.indexOf(Power.profile) + 1) % p.length])
                        }
                    }
                }

                // Sliders: volume (+ output picker) and brightness
                Column {
                    visible: win.page === "main"
                    width: parent.width
                    spacing: 2
                    topPadding: 4
                    Item {
                        width: parent.width; height: 36
                        RivenSlider {
                            anchors { left: parent.left; right: outBtn.left; rightMargin: 4; verticalCenter: parent.verticalCenter }
                            icon: Audio.muted || !Audio.available ? "mute" : "volume"
                            from: 0; to: 100; value: Audio.volume
                            muted: Audio.muted
                            showValue: true
                            enabled: Audio.available
                            opacity: Audio.available ? 1 : 0.45
                            onMoved: (v) => Audio.setVolume(v)
                            onIconClicked: Audio.toggleMute()
                        }
                        LineButton { id: outBtn; anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                            icon: "right"; enabled: Audio.sinks.length > 0; onClicked: win.page = "audio" }
                    }
                    RivenSlider {
                        visible: Power.brightness >= 0
                        width: parent.width - 36
                        icon: "sun"
                        from: 1; to: 100; value: Power.brightness
                        showValue: true
                        onMoved: (v) => Power.setBrightness(v)
                    }
                }

                // Media
                Rectangle {
                    visible: win.page === "main" && Media.available
                    width: parent.width; height: 64; radius: Theme.r(12)
                    color: Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.04)
                    border.width: 1; border.color: win.hair
                    Rectangle {
                        id: artBox
                        x: 10; anchors.verticalCenter: parent.verticalCenter
                        width: 44; height: 44; radius: Theme.r(9); clip: true
                        color: Theme.raised2
                        LineIcon { anchors.centerIn: parent; visible: !art.visible; name: "music"; size: 18; color: Theme.accentText }
                        Image {
                            id: art
                            anchors.fill: parent
                            // Local cover art only: players often give an https:// address, and
                            // loading it would contact that server every time a track changes.
                            source: /^file:/.test(Media.artUrl) ? Media.artUrl : ""
                            sourceSize: Qt.size(88, 88)
                            fillMode: Image.PreserveAspectCrop
                            asynchronous: true
                            visible: status === Image.Ready
                        }
                    }
                    Column {
                        anchors { left: artBox.right; leftMargin: 12; right: ctl.left; rightMargin: 8; verticalCenter: parent.verticalCenter }
                        spacing: 2
                        Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 1; text: Media.title || Media.player
                               font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { width: parent.width; elide: Text.ElideRight; maximumLineCount: 1; text: Media.artist || Media.player
                               font.family: Theme.ui; font.pixelSize: 11; color: Theme.secondaryText }
                    }
                    Row {
                        id: ctl
                        anchors { right: parent.right; rightMargin: 6; verticalCenter: parent.verticalCenter }
                        IconButton { size: 32; icon: "media-skip-backward"; onClicked: Media.previous() }
                        LineButton { icon: Media.playing ? "pause" : "play"; onClicked: Media.playPause() }
                        IconButton { size: 32; icon: "media-skip-forward"; onClicked: Media.next() }
                    }
                }

                // Footer: battery at the left, settings / lock / power at the right
                Item {
                    visible: win.page === "main"
                    width: parent.width; height: 44
                    Rectangle { anchors { left: parent.left; right: parent.right; top: parent.top } height: 1; color: win.hair }
                    Row {
                        anchors { left: parent.left; leftMargin: 2; verticalCenter: parent.verticalCenter; verticalCenterOffset: 4 }
                        spacing: 8
                        visible: Stats.batteryPercent >= 0
                        LineIcon { name: "battery"; size: 16; color: Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                        Text { text: Stats.batteryPercent + "%"; font.family: Theme.mono; font.pixelSize: 12; color: Theme.silver; anchors.verticalCenter: parent.verticalCenter }
                    }
                    Row {
                        anchors { right: parent.right; verticalCenter: parent.verticalCenter; verticalCenterOffset: 4 }
                        spacing: 2
                        LineButton { icon: "settings"; onClicked: Shell.openControlCenter("") }
                        LineButton { icon: "lock"; onClicked: { Shell.closePanels(); Power.lock() } }
                        LineButton {
                            id: powerBtn; icon: "power"; danger: true
                            onClicked: { const p = powerBtn.mapToItem(null, powerBtn.width / 2, 0); powerMenu.popupAbove(p.x, p.y) }
                        }
                    }
                }

                // ================================================ wifi / audio
                Item {
                    visible: win.page !== "main"
                    width: parent.width; height: 36
                    LineButton { icon: "left"; anchors.verticalCenter: parent.verticalCenter; onClicked: win.page = "main" }
                    Text {
                        x: 42; anchors.verticalCenter: parent.verticalCenter
                        text: win.page === "wifi" ? qsTr("Wi-Fi") : qsTr("Sound output")
                        width: parent.width - 42 - 40; elide: Text.ElideRight
                        font.family: Theme.display; font.pixelSize: 17; font.weight: Font.Medium; color: Theme.primary
                    }
                    LineButton { id: refreshBtn; visible: win.page === "wifi"; anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                        icon: "refresh"; onClicked: Network.scan()
                        RotationAnimation on rotation { running: Theme.fluid && Network.scanning && win.open; from: 0; to: 360; duration: 900; loops: Animation.Infinite
                                                        onStopped: refreshBtn.rotation = 0 }
                    }
                }
                Column {
                    visible: win.page === "wifi"
                    width: parent.width
                    spacing: 2
                    Text {
                        visible: Network.wifiNetworks.length === 0
                        width: parent.width; topPadding: 8; bottomPadding: 8
                        text: Network.scanning ? qsTr("Looking for networks…") : qsTr("No networks found")
                        font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                    }
                    Repeater {
                        model: Network.wifiNetworks
                        delegate: Rectangle {
                            id: netRow
                            required property var modelData
                            property bool expanded: false
                            width: body.width; height: expanded ? 94 : 44; radius: Theme.r(10)
                            color: modelData.inUse ? Theme.accentSoft : (nma.containsMouse || expanded ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.06) : "transparent")
                            border.width: modelData.inUse ? 1 : 0; border.color: Theme.alpha(Theme.accentText, 0.35)
                            clip: true
                            LineIcon { x: 12; y: 14; size: 16; name: modelData.security ? "wifi_sec" : "wifi"
                                       color: modelData.signal > 50 ? Theme.primary : Theme.muted }
                            Text { x: 40; y: 13; text: modelData.ssid; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                                   width: netState.x - 40 - 10; elide: Text.ElideRight; maximumLineCount: 1 }
                            Text { id: netState; anchors { right: parent.right; rightMargin: 12 } y: 15
                                text: (modelData.inUse ? qsTr("Connected") + " · " : modelData.saved ? qsTr("Saved") + " · " : "") + modelData.signal + "%"
                                font.family: modelData.inUse || modelData.saved ? Theme.ui : Theme.mono; font.pixelSize: 11
                                color: modelData.inUse ? Theme.accentText : Theme.muted }
                            // Open network never joined: one click joins. Everything else opens the row:
                            // password (a saved network can be joined with the field left empty), Forget, Disconnect.
                            MouseArea { id: nma; anchors { left: parent.left; right: parent.right; top: parent.top } height: 44; hoverEnabled: true
                                onClicked: {
                                    if (!modelData.inUse && !modelData.saved && !modelData.security) { Network.connectWifi(modelData.ssid, ""); return }
                                    netRow.expanded = !netRow.expanded
                                    if (netRow.expanded && !modelData.inUse) pw.forceActiveFocus()
                                }
                            }
                            Row {
                                visible: modelData.inUse
                                x: 12; y: 50; spacing: 8
                                Rectangle {
                                    width: 96; height: 32; radius: Theme.r(8)
                                    color: dma.containsMouse ? Qt.lighter(Theme.accent, 1.12) : Theme.accent
                                    Text { anchors.centerIn: parent; text: qsTr("Disconnect"); font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold; color: Theme.accentInk }
                                    MouseArea { id: dma; anchors.fill: parent; hoverEnabled: true; onClicked: { Network.disconnectWifi(modelData.ssid); netRow.expanded = false } }
                                }
                                Rectangle {
                                    visible: modelData.saved
                                    width: 72; height: 32; radius: Theme.r(8)
                                    color: ufma.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08) : "transparent"
                                    border.width: 1; border.color: Theme.lineStrong
                                    Text { anchors.centerIn: parent; text: qsTr("Forget"); font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary }
                                    MouseArea { id: ufma; anchors.fill: parent; hoverEnabled: true; onClicked: { Network.forgetWifi(modelData.ssid); netRow.expanded = false } }
                                }
                            }
                            Rectangle {
                                visible: !modelData.inUse
                                x: 12; y: 50; width: parent.width - 24 - 88 - (modelData.saved ? 72 : 0); height: 32; radius: Theme.r(8)
                                color: Theme.alpha(Theme.voidc, 0.6); border.width: 1; border.color: pw.activeFocus ? Theme.accentText : Theme.lineStrong
                                Text {
                                    id: pwShow
                                    property bool on: false
                                    anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                                    text: on ? qsTr("Hide") : qsTr("Show")
                                    font.family: Theme.ui; font.pixelSize: 11
                                    color: pwShowMa.containsMouse ? Theme.accentText : Theme.muted
                                    MouseArea { id: pwShowMa; anchors.fill: parent; anchors.margins: -6; hoverEnabled: true
                                                onClicked: { pwShow.on = !pwShow.on; pw.forceActiveFocus() } }
                                }
                                TextInput {
                                    id: pw
                                    anchors { left: parent.left; right: pwShow.left; top: parent.top; bottom: parent.bottom; leftMargin: 10; rightMargin: 8 }
                                    verticalAlignment: TextInput.AlignVCenter
                                    echoMode: pwShow.on ? TextInput.Normal : TextInput.Password
                                    clip: true
                                    font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                                    Keys.onReturnPressed: { Network.connectWifi(modelData.ssid, text); text = ""; netRow.expanded = false }
                                    Text { visible: !pw.text; anchors.verticalCenter: parent.verticalCenter
                                           text: modelData.saved ? qsTr("Saved password") : qsTr("Password")
                                           font: pw.font; color: Theme.muted }
                                }
                            }
                            Rectangle {
                                visible: modelData.saved && !modelData.inUse
                                anchors { right: parent.right; rightMargin: 12 + 80 + 8 } y: 50; width: 64; height: 32; radius: Theme.r(8)
                                color: fma.containsMouse ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08) : "transparent"
                                border.width: 1; border.color: Theme.lineStrong
                                Text { anchors.centerIn: parent; text: qsTr("Forget"); font.family: Theme.ui; font.pixelSize: 12; color: Theme.primary }
                                MouseArea { id: fma; anchors.fill: parent; hoverEnabled: true; onClicked: { Network.forgetWifi(modelData.ssid); netRow.expanded = false } }
                            }
                            Rectangle {
                                visible: !modelData.inUse
                                anchors { right: parent.right; rightMargin: 12 } y: 50; width: 80; height: 32; radius: Theme.r(8)
                                color: cma.containsMouse ? Qt.lighter(Theme.accent, 1.12) : Theme.accent
                                Text { anchors.centerIn: parent; text: qsTr("Connect"); font.family: Theme.ui; font.pixelSize: 12; font.weight: Font.DemiBold; color: Theme.accentInk }
                                MouseArea { id: cma; anchors.fill: parent; hoverEnabled: true; onClicked: { Network.connectWifi(modelData.ssid, pw.text); pw.text = ""; netRow.expanded = false } }
                            }
                        }
                    }
                    Text {
                        id: connectMsg
                        visible: text.length > 0
                        width: parent.width; wrapMode: Text.Wrap; topPadding: 6
                        font.family: Theme.ui; font.pixelSize: 12; color: Theme.warn
                        Connections { target: Network
                            function onConnectStarted(ssid) { connectMsg.color = Theme.muted; connectMsg.text = qsTr("Connecting to %1…").arg(ssid) }
                            function onConnectResult(ssid, ok, message) {
                                connectMsg.color = ok ? Theme.ok : Theme.warn
                                connectMsg.text = ok ? qsTr("Connected to %1").arg(ssid) : qsTr("Could not connect to %1: %2").arg(ssid).arg(message) }
                            function onForgetResult(name, ok, message) {
                                connectMsg.color = ok ? Theme.ok : Theme.warn
                                connectMsg.text = ok ? message : qsTr("Could not forget %1: %2").arg(name).arg(message) } }
                    }
                }

                Column {
                    visible: win.page === "audio"
                    width: parent.width
                    spacing: 2
                    Repeater {
                        model: Audio.sinks
                        delegate: Rectangle {
                            required property var modelData
                            width: body.width; height: 44; radius: Theme.r(10)
                            color: modelData.isDefault ? Theme.accentSoft : (sma.containsMouse ? Theme.hoverFill : "transparent")
                            border.width: 1; border.color: modelData.isDefault ? Theme.selectedEdge : "transparent"
                            Behavior on color { ColorAnimation { duration: Theme.respond } }
                            LineIcon { x: 12; anchors.verticalCenter: parent.verticalCenter; name: "sound"; size: 16; color: modelData.isDefault ? Theme.accentText : Theme.silver }
                            Text { x: 40; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 40 - (modelData.isDefault ? 36 : 12); elide: Text.ElideRight
                                   maximumLineCount: 1; text: modelData.description; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary }
                            LineIcon { visible: modelData.isDefault; anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                       name: "check"; size: 14; color: Theme.accentText }
                            MouseArea { id: sma; anchors.fill: parent; hoverEnabled: true; onClicked: Audio.setDefaultSink(modelData.name) }
                        }
                    }
                    Text { visible: Audio.sources.length > 0; text: qsTr("Input"); topPadding: 12; bottomPadding: 2; leftPadding: 2
                           font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.DemiBold; font.letterSpacing: 1.2; font.capitalization: Font.AllUppercase; color: Theme.muted }
                    RivenSlider {
                        visible: Audio.sources.length > 0
                        width: parent.width
                        icon: Audio.micMuted ? "mute" : "mic"
                        from: 0; to: 100; value: Audio.micVolume; muted: Audio.micMuted
                        showValue: true
                        onMoved: (v) => Audio.setMicVolume(v)
                        onIconClicked: Audio.toggleMicMute()
                    }
                }
            }
        }
    }

    // Small square button with a RIVEN line icon (footer, page headers, media).
    component LineButton: Item {
        id: lb
        property string icon: ""
        property bool danger: false
        signal clicked()
        width: 32; height: 32
        activeFocusOnTab: true
        Keys.onReturnPressed: clicked()
        Keys.onSpacePressed: clicked()
        opacity: enabled ? 1 : 0.4
        Rectangle {
            anchors.fill: parent
            radius: Theme.r(8)
            color: lbm.pressed ? Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.14)
                   : lbm.containsMouse ? (lb.danger ? Theme.alpha(Theme.danger, 0.16) : Qt.rgba(232 / 255, 229 / 255, 240 / 255, 0.08)) : "transparent"
            Behavior on color { ColorAnimation { duration: Theme.respond } }
            scale: Theme.fluid && lbm.pressed ? 0.94 : 1
            Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
            border.width: lb.activeFocus ? 1 : 0; border.color: Theme.accentText
        }
        LineIcon { anchors.centerIn: parent; name: lb.icon || "hex"; size: 16
                   color: lbm.containsMouse ? (lb.danger ? Theme.danger : Theme.primary) : Theme.silver }
        MouseArea { id: lbm; cursorShape: Qt.PointingHandCursor; anchors.fill: parent; hoverEnabled: true; onClicked: lb.clicked() }
    }
}
