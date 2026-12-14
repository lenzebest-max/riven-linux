import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Window
import Riven.Core
import Riven.UI

// RIVEN Control Center: Settings, Task Manager, Device and Power settings in
// one window. Sidebar search filters pages by keyword.
// Speed: only the page on screen exists (loaded in the background, then faded in), the Store window
// is only created the first time it is opened, and a hidden window's page is made invisible so its
// timers and live views stop.
ApplicationWindow {
    id: win
    width: Theme.windowExtent(1180, Screen.width, 24)
    height: Theme.windowExtent(760, Screen.height, 96)
    minimumWidth: Math.min(360, Theme.windowExtent(360, Screen.width, 24))
    minimumHeight: Math.min(340, Theme.windowExtent(340, Screen.height, 96))
    // Preloaded at sign-in (riven-control --background) and only hidden when closed, so it opens at once.
    visible: (typeof startHidden === "undefined" || !startHidden) && !isStore(initialPage)
    onClosing: (close) => { close.accepted = false; win.hide() }
    title: qsTr("Control Center")
    color: Theme.surface

    // Sidebar order and sections (s). Titles stay short so they fit the sidebar.
    // i = theme icon (kept for other users of this list), li = RIVEN line icon drawn in the sidebar.
    readonly property var sections: ({ dev: qsTr("Device"), look: qsTr("Personal"), apps: qsTr("Apps"),
                                       sec: qsTr("Privacy & security"), care: qsTr("Maintenance"), start: qsTr("Get started") })
    readonly property var pages: [
        { s: "dev", id: "system", t: qsTr("System"), i: "computer", li: "cpu", k: "about hardware info cpu gpu memory specs overview", c: "SystemPage" },
        { s: "dev", id: "display", t: qsTr("Display"), i: "video-display", li: "display", k: "screen resolution refresh rate scale hdr vrr monitor rotation", c: "DisplayPage" },
        { s: "dev", id: "sound", t: qsTr("Sound"), i: "audio-volume-high", li: "volume", k: "audio volume output speaker headphones microphone input", c: "SoundPage" },
        { s: "dev", id: "network", t: qsTr("Network"), i: "network-wireless", li: "wifi", k: "wifi wi-fi wireless ethernet vpn internet airplane", c: "NetworkPage" },
        { s: "dev", id: "bluetooth", t: qsTr("Bluetooth"), i: "bluetooth", li: "bluetooth", k: "devices headphones controller", c: "BluetoothPage" },
        { s: "dev", id: "power", t: qsTr("Power"), i: "battery", li: "battery", k: "battery power profile performance brightness sleep shutdown", c: "PowerPage" },
        { s: "dev", id: "storage", t: qsTr("Storage"), i: "drive-harddisk", li: "disk", k: "disk drive space partitions usb", c: "StoragePage" },
        { s: "look", id: "appearance", t: qsTr("Appearance"), i: "preferences-desktop-theme", li: "palette", k: "accent colour color wallpaper living effects blur transparency animation dock clock theme import export", c: "AppearancePage" },
        { s: "look", id: "addons", t: qsTr("Add-ons"), i: "preferences-plugin", li: "cube", k: "addons add-ons tweaks extras effects corners accent colours themes terminal wallpapers widgets sounds shortcuts emoji bangs firefox librewolf browser", c: "AddonsPage" },
        { s: "look", id: "environments", t: qsTr("Environments"), i: "view-grid", li: "tile", k: "work gaming developer creator cyber cybersecurity mode layout", c: "EnvironmentsPage" },
        { s: "apps", id: "store", t: qsTr("App Store"), i: "system-software-install", li: "apphub", k: "store apps install software flathub debian download get", c: "StorePage" },
        { s: "apps", id: "games", t: qsTr("Gaming Center"), i: "input-gaming", li: "gaming", k: "games gaming steam proton lutris heroic epic gog gamemode game mode mangohud fps controller wine", c: "GamesPage" },
        { s: "apps", id: "processes", t: qsTr("Task Manager"), i: "utilities-system-monitor", li: "gauge", k: "processes kill end task cpu memory usage", c: "ProcessesPage" },
        { s: "apps", id: "services", t: qsTr("Startup & services"), i: "system-run", li: "sliders", k: "startup autostart services systemd daemons", c: "ServicesPage" },
        { s: "sec", id: "privacy", t: qsTr("Privacy Center"), i: "preferences-system-privacy", li: "privacy", k: "privacy firewall ports dns encrypted adblock tracker tor onion opensnitch telemetry traces vault", c: "PrivacyPage" },
        { s: "sec", id: "security", t: qsTr("Security Center"), i: "security-high", li: "security", k: "security antivirus malware virus scan scanner miner cryptominer crypto rootkit quarantine threat clamav", c: "SecurityPage" },
        { s: "sec", id: "netscope", t: qsTr("NetScope"), i: "network-connect", li: "radar", k: "netscope connections network traffic who is connecting ports listening monitor spy apps internet servers vpn", c: "NetScopePage" },
        { s: "sec", id: "toolkit", t: qsTr("Security toolkit"), i: "applications-system", li: "key", k: "tools pentest nmap john ripper wireshark hashcat hydra aircrack sqlmap nikto forensics hacking cyber lab ctf missions practice", c: "ToolkitPage" },
        { s: "care", id: "updates", t: qsTr("Update Center"), i: "system-software-update", li: "update", k: "update updates upgrade security patch firmware flatpak apt", c: "UpdatesPage" },
        { s: "care", id: "doctor", t: qsTr("System Doctor"), i: "applications-utilities", li: "doctor", k: "doctor health check problems fix disk space battery temperature services repair", c: "DoctorPage" },
        { s: "care", id: "drivers", t: qsTr("Driver Manager"), i: "video-display", li: "chip", k: "drivers nvidia amd intel wifi firmware graphics microcode broadcom", c: "DriversPage" },
        { s: "care", id: "backup", t: qsTr("Backup to a drive"), i: "drive-removable-media", li: "usb", k: "backup usb drive external copy files restore daily", c: "BackupPage" },
        { s: "care", id: "recovery", t: qsTr("Backup & recovery"), i: "document-revert", li: "restore", k: "backup restore snapshot rollback recovery undo update btrfs", c: "RecoveryPage" },
        { s: "start", id: "welcome", t: qsTr("Welcome"), i: "help-about", li: "star", k: "welcome start setup first tour begin", c: "WelcomePage" },
        { s: "start", id: "move", t: qsTr("RIVEN Move"), i: "document-send", li: "migrate", k: "move migrate migration transfer windows mac macos linux import passwords browser chrome edge files apps wifi switch old computer", c: "MovePage" }
    ]
    property string current: initialPage && pages.some(p => p.id === initialPage) ? initialPage : "system"
    // Called over D-Bus when the Control Center is opened again (single instance, main.cpp).
    // "store" opens the Store window; "store:library" / "store:<flathub app id>" (or "store." …) opens it there.
    function isStore(id) { return id === "store" || /^store[:.]/.test(String(id || "")) }
    function openPage(id) {
        if (isStore(id)) {                                     // the Store is its own window
            storeLoader.active = true
            const s = storeLoader.item, at = id.slice(6)
            s.openStore()
            if (["home", "apps", "games", "windows", "addons", "library"].indexOf(at) >= 0) s.go(at)
            else if (at) s.openApp(at)
            return
        }
        if (pages.some(p => p.id === id)) current = id
    }
    // Move through the (filtered) sidebar with the arrow keys.
    property string keyboardChoice: ""
    function step(d) {
        const list = filtered
        if (!list.length) return
        let i = list.findIndex(p => p.id === current)
        i = i < 0 ? 0 : Math.max(0, Math.min(list.length - 1, i + d))
        keyboardChoice = list[i].id
        current = keyboardChoice
        const row = navRows.findIndex(p => p.id === current)
        if (row >= 0) nav.positionViewAtIndex(row, ListView.Contain)
    }
    function acceptSearch() {
        if (!filtered.length) return
        const choice = filtered.find(p => p.id === keyboardChoice && p.id === current)
        current = (choice || filtered[0]).id
        drawer = false
    }
    // The Store window: created the first time it is needed, then kept (its install queue lives in it).
    Loader {
        id: storeLoader
        active: false
        sourceComponent: Component {
            StoreWindow { onControlPage: (page) => { win.openPage(page); win.show(); win.raise(); win.requestActivate() } }
        }
    }
    Component.onCompleted: if (isStore(initialPage)) openPage(initialPage)
    readonly property bool compact: width < 956
    property bool drawer: false
    onCompactChanged: drawer = false
    Shortcut {
        sequences: [StandardKey.Find]
        onActivated: {
            if (win.compact) win.drawer = true
            search.forceActiveFocus()
        }
    }
    Shortcut { sequence: "Escape"; enabled: win.drawer && !search.text; onActivated: win.drawer = false }
    Rectangle {
        id: toolbar
        visible: win.compact
        width: parent.width; height: 46
        color: Theme.backdrop
        PillButton {
            x: 12; anchors.verticalCenter: parent.verticalCenter
            text: qsTr("All settings")
            onClicked: win.drawer = true
        }
    }
    Rectangle {
        z: 2; anchors.fill: parent
        visible: opacity > 0; color: Theme.voidc
        opacity: win.compact && win.drawer ? 0.55 : 0
        Behavior on opacity { NumberAnimation { duration: Theme.settle } }
        MouseArea { anchors.fill: parent; onClicked: win.drawer = false }
    }

    readonly property var filtered: {
        const q = search.text.trim().toLowerCase()
        return q ? pages.filter(p => p.t.toLowerCase().indexOf(q) >= 0 || p.k.indexOf(q) >= 0) : pages
    }
    // Sidebar rows: a small section header before each group (left out while searching).
    readonly property var navRows: {
        if (search.text.trim()) return filtered
        const out = []
        let last = ""
        for (const p of pages) { if (p.s !== last) { out.push({ hdr: sections[p.s], first: last === "" }); last = p.s } out.push(p) }
        return out
    }

    // ===================================================================== sidebar
    Rectangle {
        id: sidebar
        width: win.compact ? Math.min(280, win.width - 44) : win.width < 1240 ? 232 : 256
        z: 3
        anchors { top: parent.top; bottom: parent.bottom }
        x: win.compact && !win.drawer ? -width : 0
        visible: !win.compact || win.drawer || x > -width
        enabled: !win.compact || win.drawer
        Behavior on x { enabled: win.compact; NumberAnimation { duration: Theme.enterPanel; easing.type: Easing.OutCubic } }
        MouseArea { anchors.fill: parent }
        color: Qt.tint(Theme.surface, Theme.alpha(Theme.voidc, 0.62))
        Rectangle { anchors { right: parent.right; top: parent.top; bottom: parent.bottom } width: 1; color: Theme.line }

        Row {
            x: 20; y: 22
            spacing: 12
            RivenMark { width: 28; height: 28; anchors.verticalCenter: parent.verticalCenter }
            Column {
                anchors.verticalCenter: parent.verticalCenter
                width: sidebar.width - 80
                spacing: 1
                Text { width: parent.width; elide: Text.ElideRight; text: qsTr("Control Center"); font.family: Theme.display; font.pixelSize: 16; font.weight: Font.Medium; color: Theme.primary }
                Text { width: parent.width; elide: Text.ElideRight; text: Stats.hostname; font.family: Theme.mono; font.pixelSize: 10; color: Theme.muted }
            }
        }

        Rectangle {
            id: searchBox
            x: 14; y: 72
            width: parent.width - 28; height: 34; radius: Theme.radiusControl
            color: Theme.fieldFill
            border.width: 1
            border.color: search.activeFocus ? Theme.fieldFocus : Theme.lineStrong
            Behavior on border.color { ColorAnimation { duration: Theme.fast } }
            LineIcon { name: "search"; size: 14; x: 11; anchors.verticalCenter: parent.verticalCenter; color: search.activeFocus ? Theme.accentText : Theme.secondaryText }
            TextInput {
                id: search
                anchors { left: parent.left; leftMargin: 34; right: clearKey.left; rightMargin: 4; verticalCenter: parent.verticalCenter }
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                selectionColor: Theme.accent; selectByMouse: true
                clip: true
                onTextChanged: win.keyboardChoice = ""
                onAccepted: win.acceptSearch()
                Keys.onDownPressed: win.step(1)
                Keys.onUpPressed: win.step(-1)
                Keys.onEscapePressed: text = ""
                Text { visible: !search.text; text: qsTr("Find a setting"); font: search.font; color: Theme.muted }
            }
            Item {
                id: clearKey
                visible: search.text.length > 0
                width: visible ? 26 : 0; height: parent.height
                anchors.right: parent.right
                LineIcon { anchors.centerIn: parent; name: "close"; size: 12; color: ckm.containsMouse ? Theme.primary : Theme.muted }
                MouseArea { id: ckm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: search.text = "" }
            }
        }

        ListView {
            id: nav
            anchors { top: searchBox.bottom; topMargin: 6; left: parent.left; right: parent.right; bottom: parent.bottom; leftMargin: 10; rightMargin: 10; bottomMargin: 8 }
            clip: true
            spacing: 2
            boundsBehavior: Flickable.StopAtBounds
            ScrollBar.vertical: RivenScrollBar { }
            model: win.navRows
            delegate: Item {
                id: navRow
                required property var modelData
                readonly property bool hdr: modelData.hdr !== undefined
                readonly property bool sel: !hdr && win.current === modelData.id
                readonly property bool hot: !hdr && nma.containsMouse
                width: ListView.view.width
                height: hdr ? (modelData.first ? 30 : 38) : 36

                Text { visible: navRow.hdr; x: 12; anchors { bottom: parent.bottom; bottomMargin: 7 } width: parent.width - 24; elide: Text.ElideRight
                       text: navRow.hdr ? modelData.hdr.toUpperCase() : ""
                       font.family: Theme.ui; font.pixelSize: 10; font.weight: Font.DemiBold; font.letterSpacing: 1.2; color: Theme.muted }
                Rectangle {
                    visible: !navRow.hdr
                    anchors.fill: parent
                    radius: Theme.radiusControl
                    color: navRow.sel ? Theme.accentSoft : navRow.hot ? Theme.hoverFill : "transparent"
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    border.width: 1
                    border.color: navRow.sel ? Theme.alpha(Theme.accentText, 0.22) : "transparent"
                    Behavior on border.color { ColorAnimation { duration: Theme.respond } }
                    Rectangle {
                        x: 1; width: 3; radius: Theme.r(1.5)
                        anchors.verticalCenter: parent.verticalCenter
                        height: navRow.sel ? 18 : 0
                        color: Theme.accentText
                        Behavior on height { NumberAnimation { duration: Theme.settle; easing.type: Easing.OutCubic } }
                    }
                }
                LineIcon { visible: !navRow.hdr; x: 12; anchors.verticalCenter: parent.verticalCenter; size: 16
                           name: modelData.li || "hex"; color: navRow.sel ? Theme.accentText : navRow.hot ? Theme.primary : Theme.silver }
                Text { visible: !navRow.hdr; x: 40; width: parent.width - 48; anchors.verticalCenter: parent.verticalCenter; elide: Text.ElideRight
                       text: modelData.t || ""; font.family: Theme.ui; font.pixelSize: 13
                       font.weight: navRow.sel ? Font.DemiBold : Font.Normal
                       color: navRow.sel || navRow.hot ? Theme.primary : Theme.silver }
                MouseArea { id: nma; anchors.fill: parent; enabled: !navRow.hdr; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                            onClicked: { win.current = navRow.modelData.id; win.drawer = false } }
            }
            Text { visible: nav.count === 0; y: 16; width: nav.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.Wrap
                   text: qsTr("No setting called “%1”.").arg(search.text.trim()); font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
        }
    }

    // ===================================================================== content
    // The page is built in the background (the sidebar stays responsive), then slides up 10 px and
    // fades in over ~140 ms: opacity and a translate only, nothing is laid out twice.
    Item {
        id: stage
        anchors { left: parent.left; leftMargin: win.compact ? 0 : sidebar.width; right: parent.right; top: parent.top; topMargin: win.compact ? toolbar.height : 0; bottom: parent.bottom }
        clip: true
        Flickable {
            id: pageViewport
            anchors.fill: parent
            readonly property int pageMinimum: win.current === "system" ? 0
                : win.current === "appearance" ? 430 : win.current === "display" ? 410 : 580
            contentWidth: Math.max(width, pageMinimum)
            contentHeight: height
            flickableDirection: Flickable.HorizontalFlick
            boundsBehavior: Flickable.StopAtBounds
            interactive: contentWidth > width
            ScrollBar.horizontal: RivenScrollBar { }
            Loader {
                id: content
                width: pageViewport.contentWidth; height: pageViewport.height
                asynchronous: true
                // hidden window: the page goes invisible too, so its timers and live views (NetScope,
                // Task Manager) stop until the Control Center is opened again
                visible: win.visible
                source: {
                    const p = win.pages.find(x => x.id === win.current)
                    return p ? p.c + ".qml" : "SystemPage.qml"
                }
                opacity: 0
                transform: Translate { id: slide }
                onSourceChanged: { pageViewport.contentX = 0; enter.stop(); opacity = 0 }
                onStatusChanged: if (status === Loader.Ready) enter.restart()
            }
        }
        ParallelAnimation {
            id: enter
            NumberAnimation { target: content; property: "opacity"; from: 0; to: 1; duration: Theme.settle; easing.type: Easing.OutCubic }
            NumberAnimation { target: slide; property: "y"; from: 7; to: 0; duration: Theme.enterPanel; easing.type: Easing.OutQuint }
        }
        // Only shows when a page takes unusually long to build.
        Text {
            anchors.centerIn: parent
            visible: content.status === Loader.Loading && content.progress < 1 && slowLoad.running === false && content.opacity === 0
            text: qsTr("Opening…"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
        }
        Timer { id: slowLoad; interval: 300; running: content.status === Loader.Loading }
    }
}
