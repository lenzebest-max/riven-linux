import QtQuick
import QtQuick.Dialogs
import QtQuick.Particles
import Riven.Core
import Riven.UI

// RIVEN Move: files, passwords, browser data, apps, Wi-Fi and settings from Windows, macOS or
// another Linux, in one go. Back end: /usr/lib/riven/riven-move (src/control/move.cpp).
RivenPage {
    id: page
    title: qsTr("RIVEN Move")
    subtitle: qsTr("Bring your files, bookmarks and apps to RIVEN. Review everything before you start.")

    property var picked: ({})          // item id -> bool
    property var modes: ({})           // item id -> "copy" | "link" (link: the folder stays on Windows, D-039)
    property var pickedApps: ({})      // app id -> bool
    property bool flathub: true
    property string lastMode: ""
    property string cmdOs: "windows"
    property bool autoMove: false       // opt-in: start the moment the other computer connects, only if it fits
    property bool showCommand: false
    readonly property var groups: [
        { id: "files", t: qsTr("Files") }, { id: "browser", t: qsTr("Browser and mail") },
        { id: "passwords", t: qsTr("Passwords") }, { id: "settings", t: qsTr("Settings and Wi-Fi") }
    ]
    property string appFilter: ""
    property bool showManual: false
    readonly property var installable: Move.apps.filter(a => a.how === "apt" || a.how === "flatpak" || a.how === "gaming")
    readonly property var manualApps: Move.apps.filter(a => a.how === "manual")
    readonly property var shownApps: installable.filter(a => (a.name + " " + a.found).toLowerCase().includes(appFilter.toLowerCase().trim()))
    readonly property var selectedApps: installable.filter(a => pickedApps[a.id] && (a.how !== "flatpak" || flathub))
    readonly property var incomplete: Move.results.filter(r => !r.ok)
    readonly property var retryApps: incomplete.filter(r => String(r.id).startsWith("app.")).map(r => r.id.slice(4))
    readonly property int fileCount: Move.items.filter(x => x.group === "files" && picked[x.id]).reduce((n,x) => n + Number(x.files || 0), 0)

    function chooseApps(all) {
        const selection = Object.assign({}, pickedApps)
        for (const a of shownApps) {
            if (!all || (a.how !== "gaming" && !a.alt && !a.unofficial && !a.installed && (a.how !== "flatpak" || flathub)))
                selection[a.id] = all
        }
        pickedApps = selection
    }
    function chooseFolders(enabled) {
        const selection = Object.assign({}, picked)
        for (const item of Move.items)
            if (item.group === "files" && (!enabled || !item.partial)) selection[item.id] = enabled
        picked = selection
    }
    readonly property var webApps: Move.apps.filter(a => a.how === "web")
    // Bytes the ticked things take on this computer (linked folders take none); riven-move measures each item's
    // "need" (size, minus big files that are linked, plus a margin) and the "room" (free space minus the reserve).
    readonly property real pickedBytes: Move.items.reduce((s, i) => s + (picked[i.id] && modes[i.id] !== "link" ? Number(i.need !== undefined ? i.need : i.bytes) : 0), 0)
    readonly property int pickedCount: Move.items.filter(i => picked[i.id]).length + selectedApps.length
    readonly property bool fits: Move.space.room === undefined || pickedBytes <= Number(Move.space.room)
    readonly property bool anyLinked: Move.items.some(i => picked[i.id] && modes[i.id] === "link")

    function initPicks() {
        showManual = false
        search.text = ""
        const p = {}, a = {}, m = {}
        for (const i of Move.items) { p[i.id] = i["default"] !== false && (i.group === "files" || ["browser.chromium", "settings.fonts", "settings.wallpaper"].includes(i.id)); m[i.id] = i.mode === "link" ? "link" : "copy" }
        for (const x of Move.apps) a[x.id] = x["default"] !== false && !x.alt && !x.installed && !x.unofficial && (x.how === "apt" || x.how === "flatpak")
        picked = p; pickedApps = a; modes = m
    }
    function setMode(id, mode) { const m = Object.assign({}, modes); m[id] = mode; modes = m }
    function toggle(map, id) { const m = Object.assign({}, map); m[id] = !m[id]; return m }
    function sizeText(b) {
        const u = ["B", "KB", "MB", "GB", "TB"]; let v = Number(b) || 0, i = 0
        while (v >= 1024 && i < 4) { v /= 1024; ++i }
        return i === 0 ? v + " B" : v.toFixed(v < 10 ? 1 : 0) + " " + u[i]
    }
    function moveNow() {
        if (!fits || !pickedCount) return
        const chosen = Move.items.filter(i => picked[i.id])
        Move.move(chosen.filter(i => modes[i.id] !== "link").map(i => i.id), selectedApps.map(a => a.id), flathub,
                  chosen.filter(i => modes[i.id] === "link").map(i => i.id))
    }
    function osName(o) { return ({ windows: "Windows", mac: "macOS", linux: "Linux", drive: qsTr("Drive"), folder: qsTr("Folder") })[o] || o }

    Connections {
        target: Move
        function onChanged() {
            if (Move.mode === "review" && page.lastMode !== "review") {
                page.initPicks()
                // network, opt-in: no second click needed, but only when everything fits on this computer
                if (page.autoMove && page.lastMode === "waiting" && page.fits) page.moveNow()
            }
            if (Move.mode === "done" && page.lastMode !== "done" && !Move.messageIsError) confetti.burst()
            page.lastMode = Move.mode
        }
    }

    Component.onCompleted: Move.detect()

    FolderDialog {
        id: folderPick
        title: qsTr("Choose the old home folder, a backup, or a drive")
        onAccepted: Move.inspectFolder(selectedFolder.toString())
    }

    Text {
        visible: Move.message.length > 0 && Move.mode !== "done"
        width: parent.width; wrapMode: Text.Wrap
        text: Move.message; font.family: Theme.ui; font.pixelSize: 13; color: Move.messageIsError ? Theme.warn : Theme.ok
    }

    // =========================================================================== start: pick a source
    Column {
        visible: Move.mode === "start"
        width: parent.width; spacing: 14
        Rectangle {
            id: detectedRow
            visible: Move.detected.length > 0
            width: parent.width; height: 60; radius: Theme.radiusCard
            color: Theme.accentSoft; border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.55)
            Row { x: 18; anchors.verticalCenter: parent.verticalCenter; spacing: 12
                Glyph { name: "computer"; size: 24; anchors.verticalCenter: parent.verticalCenter }
                Text { anchors.verticalCenter: parent.verticalCenter; width: detectedRow.width - showMeBtn.width - 90; elide: Text.ElideRight
                       font.family: Theme.ui; font.pixelSize: 14; color: Theme.primary
                       text: qsTr("%1 is on this computer too. Move from it?").arg(page.osName((Move.detected[0] || {}).kind || "")) } }
            PillButton { id: showMeBtn; anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                         text: qsTr("Show me"); primary: true; onClicked: Move.findSources() }
        }
        Row {
            width: parent.width; spacing: 14
            Repeater {
                model: [
                    { k: "net", t: qsTr("Over the network"), d: qsTr("Windows, Mac or Linux on the same Wi-Fi."), g: "wifi" },
                    { k: "disk", t: qsTr("From this disk"), d: qsTr("Windows or Linux installed next to RIVEN."), g: "disk" },
                    { k: "folder", t: qsTr("From a drive"), d: qsTr("A USB drive, external disk or backup folder."), g: "usb" }
                ]
                Rectangle {
                    required property var modelData
                    width: (parent.width - 28) / 3; height: 156; radius: Theme.radiusCard
                    color: tm.containsMouse ? Theme.raised2 : Theme.raised
                    border.width: 1; border.color: tm.containsMouse ? Theme.alpha(Theme.accentText, 0.55) : Theme.line
                    Behavior on color { ColorAnimation { duration: Theme.fast } }
                    Column {
                        x: 22; y: 22; width: parent.width - 44; spacing: 10
                        Rectangle { width: 44; height: 44; radius: Theme.r(14); color: Theme.accentSoft
                            LineIcon { anchors.centerIn: parent; name: modelData.g; size: 22; color: Theme.accentText } }
                        Text { text: modelData.t; font.family: Theme.display; font.pixelSize: 18; color: Theme.primary; width: parent.width; elide: Text.ElideRight }
                        Text { text: modelData.d; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver; width: parent.width
                               wrapMode: Text.Wrap; maximumLineCount: 3; elide: Text.ElideRight }
                    }
                    MouseArea {
                        id: tm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                        onClicked: modelData.k === "net" ? Move.startNetwork() : modelData.k === "disk" ? Move.findSources() : folderPick.open()
                    }
                }
            }
        }
        Card {
            title: qsTr("What comes along")
            Column {
                width: parent.width; spacing: 6
                Repeater {
                    model: [
                        qsTr("Documents, photos, music, downloads, projects and local game saves"),
                        qsTr("Locally available OneDrive, Dropbox and Google Drive folders"),
                        qsTr("Bookmarks, fonts and desktop wallpaper"),
                        qsTr("Linux versions of your apps, plus suggested alternatives"),
                        qsTr("Sign in through your browser to restore any synced passwords. Websites may ask you to sign in again.")
                    ]
                    Row {
                        required property string modelData
                        width: parent.width; spacing: 10
                        Rectangle { width: 6; height: 6; radius: Theme.r(3); y: 7; color: Theme.accentText }
                        Text { width: parent.width - 16; text: modelData; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                    }
                }
            }
        }
    }

    // =========================================================================== busy (looking)
    Row {
        visible: Move.busy && (Move.mode === "start" || Move.mode === "sources")
        spacing: 10
        Rectangle { width: 14; height: 14; radius: Theme.r(7); color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter
            SequentialAnimation on opacity { loops: Animation.Infinite; running: parent.visible
                NumberAnimation { to: 0.25; duration: 500 } NumberAnimation { to: 1; duration: 500 } } }
        Text { text: qsTr("Looking…"); font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
    }

    // =========================================================================== sources on this computer
    Card {
        visible: Move.mode === "sources"
        title: qsTr("Systems and drives on this computer")
        Column {
            width: parent.width; spacing: 4
            Text {
                visible: Move.sources.length === 0
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                text: qsTr("No other system found on this computer. Try “Over the network” or “From a drive”.")
            }
            Repeater {
                model: Move.sources
                Column {
                    id: srcRow
                    required property var modelData
                    width: parent.width; spacing: 2
                    SettingRow {
                        label: page.osName(modelData.kind) + (modelData.label ? " · " + modelData.label : "") + " · " + page.sizeText(modelData.bytes)
                        description: modelData.note || (modelData.device + (modelData.mountpoint ? qsTr(" · open, read-only") : ""))
                        icon: modelData.kind === "windows" ? "computer" : modelData.removable ? "drive-removable-media" : "drive-harddisk"
                        PillButton {
                            visible: !modelData.mountpoint && !modelData.note
                            text: qsTr("Open"); primary: true; enabled: !Move.busy
                            onClicked: Move.openDevice(modelData.device)
                        }
                    }
                    Repeater {
                        model: modelData.users || []
                        SettingRow {
                            required property var modelData
                            x: 30; width: parent.width - 30
                            label: qsTr("Move from %1").arg(modelData.name)
                            description: modelData.home
                            icon: "user-identity"
                            PillButton {
                                text: qsTr("Choose"); primary: true; enabled: !Move.busy
                                onClicked: Move.inspectHome(modelData.home, srcRow.modelData.kind === "drive" ? (modelData.os || "") : srcRow.modelData.kind,
                                                            srcRow.modelData.system || "", modelData.name)
                            }
                        }
                    }
                }
            }
            Row { spacing: 8; topPadding: 8
                PillButton { text: qsTr("Back"); onClicked: Move.reset() }
                PillButton { text: qsTr("Look again"); enabled: !Move.busy; onClicked: Move.findSources() } }
        }
    }

    // =========================================================================== waiting for the other computer
    Rectangle {
        visible: Move.mode === "waiting"
        width: parent.width; height: waitCol.height + 48; radius: Theme.radiusCard
        color: Theme.raised; border.width: 1; border.color: Theme.line
        gradient: Gradient { orientation: Gradient.Horizontal
            GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.14) } GradientStop { position: 0.7; color: Theme.raised } }
        Column {
            id: waitCol
            x: 24; y: 24; width: parent.width - 48; spacing: 16
            Text { width: parent.width; wrapMode: Text.Wrap; text: qsTr("On your old computer, open a browser and go to:"); font.family: Theme.display; font.pixelSize: 20; color: Theme.primary }
            Rectangle {
                width: parent.width; height: 68; radius: Theme.r(14); color: Theme.voidc; border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.55)
                Text {
                    id: linkText
                    x: 20; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 140; elide: Text.ElideRight; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 16
                    text: ((Move.session.links || [])[0] || qsTr("Connect to your home network first")).replace("http://", "")
                    font.family: Theme.mono; font.pixelSize: 26; color: Theme.primary
                }
                PillButton { anchors { right: parent.right; rightMargin: 14; verticalCenter: parent.verticalCenter }
                             text: copied.running ? qsTr("Copied") : qsTr("Copy"); icon: "edit-copy"
                             onClicked: { Move.copyText((Move.session.links || [])[0] || ""); copied.restart() }
                             Timer { id: copied; interval: 1600 } }
            }
            Text {
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                text: qsTr("Press Download there and open the file. This screen does the rest.")
                      + (Move.session.short ? "  " + qsTr("Shorter: %1 and the code %2.").arg(Move.session.short).arg(Move.session.code) : "")
            }
            Row {
                width: parent.width
                spacing: 12
                Rectangle { width: 8; height: 8; radius: Theme.r(4); anchors.verticalCenter: parent.verticalCenter
                            color: Move.session.visited ? Theme.ok : Theme.accentText
                            SequentialAnimation on opacity { loops: Animation.Infinite; running: Move.mode === "waiting"
                                NumberAnimation { to: 0.3; duration: 700 } NumberAnimation { to: 1; duration: 700 } } }
                Text { width: parent.width - 20; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                       text: Move.session.visited ? qsTr("Page opened. Waiting for the download…")
                                                  : qsTr("Waiting for your other computer…  Code %1").arg(Move.session.code || "") }
            }
            SettingRow {
                width: parent.width
                label: qsTr("Move everything automatically")
                description: qsTr("Starts when the other computer connects, if everything fits on this computer. Off: you choose first.")
                icon: "media-playback-start"
                SwitchControl { checked: page.autoMove; onToggled: page.autoMove = !page.autoMove }
            }
            Text {
                text: page.showCommand ? qsTr("Hide the terminal command") : qsTr("Prefer a terminal? Show the command")
                font.family: Theme.ui; font.pixelSize: 13; color: Theme.accentText
                MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: page.showCommand = !page.showCommand }
            }
            Row {
                visible: page.showCommand
                spacing: 8
                Repeater {
                    model: [{ k: "windows", t: "Windows" }, { k: "mac", t: "Mac" }, { k: "linux", t: "Linux" }]
                    PillButton { required property var modelData; text: modelData.t; selected: page.cmdOs === modelData.k; onClicked: page.cmdOs = modelData.k }
                }
            }
            Rectangle {
                visible: page.showCommand
                width: parent.width; height: cmdText.height + 24; radius: Theme.r(12); color: Theme.voidc; border.width: 1; border.color: Theme.line
                Text {
                    id: cmdText
                    x: 14; y: 12; width: parent.width - 120
                    text: (Move.session.commands || {})[page.cmdOs] || ""
                    wrapMode: Text.WrapAnywhere; font.family: Theme.mono; font.pixelSize: 13; color: Theme.primary
                }
                PillButton {
                    anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                    text: copied2.running ? qsTr("Copied") : qsTr("Copy"); icon: "edit-copy"
                    onClicked: { Move.copyText(cmdText.text); copied2.restart() }
                    Timer { id: copied2; interval: 1600 }
                }
            }
            Text {
                width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                text: qsTr("Data goes straight over your home network and needs this code. Don't use it on public Wi-Fi.")
            }
            PillButton { text: qsTr("Cancel"); onClicked: Move.reset() }
        }
    }

    // =========================================================================== review: one click
    Column {
        visible: Move.mode === "review"
        width: parent.width; spacing: 14
        HeroCard {
            title: qsTr("Ready to move from %1").arg(Move.sourceLabel || page.osName(Move.session.os || ""))
            detail: qsTr("%1 files in selected folders · %2 apps · %3 for data").arg(page.fileCount).arg(page.selectedApps.length).arg(page.sizeText(page.pickedBytes))
            actions: Row {
                spacing: 8
                PillButton { text: qsTr("Cancel"); onClicked: Move.reset() }
                PillButton { text: qsTr("Move selected"); icon: "document-send"; primary: true; enabled: page.pickedCount > 0 && page.fits; onClicked: page.moveNow() }
            }
        }
        Flow {
            width: parent.width; spacing: 8
            PillButton { text: qsTr("Select scanned folders"); onClicked: page.chooseFolders(true) }
            PillButton { text: qsTr("Clear folders"); onClicked: page.chooseFolders(false) }
            PillButton { text: qsTr("Files only"); onClicked: {
                const select = {}
                for (const f of Move.items) select[f.id] = f.group === "files" && !!page.picked[f.id]
                page.picked = select; page.pickedApps = ({})
            } }
        }
        Text {
            width: parent.width; wrapMode: Text.Wrap; color: Theme.silver; font.family: Theme.ui; font.pixelSize: 13
            text: qsTr("Windows programs are matched to Linux installers. Review alternatives separately. App downloads and their disk space are extra. Use browser sync for saved logins.")
        }
        // Room on this computer (D-039): nothing is copied unless it fits with a reserve left free.
        Rectangle {
            visible: Move.space.room !== undefined
            width: parent.width; height: spaceCol.height + 28; radius: Theme.radiusCard
            color: page.fits ? Theme.raised : Theme.alpha(Theme.warn, 0.12)
            border.width: 1; border.color: page.fits ? Theme.line : Theme.warn
            Column {
                id: spaceCol
                x: 18; y: 14; width: parent.width - 36; spacing: 8
                Text {
                    width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 14; color: Theme.primary
                    text: page.fits
                          ? qsTr("Needs %1. This computer has %2 free; RIVEN always keeps %3 free so it keeps working.")
                                .arg(page.sizeText(page.pickedBytes)).arg(page.sizeText(Move.space.free)).arg(page.sizeText(Move.space.reserve))
                          : qsTr("Not enough room. This needs %1, but only %2 can be used (%3 free, %4 always kept free).")
                                .arg(page.sizeText(page.pickedBytes)).arg(page.sizeText(Move.space.room))
                                .arg(page.sizeText(Move.space.free)).arg(page.sizeText(Move.space.reserve))
                }
                Rectangle {
                    width: parent.width; height: 6; radius: Theme.r(3); color: Theme.surface
                    Rectangle {
                        height: parent.height; radius: parent.radius
                        width: parent.width * Math.min(1, page.pickedBytes / Math.max(1, Number(Move.space.room)))
                        color: page.fits ? Theme.accent : Theme.warn
                    }
                }
                Text {
                    visible: !page.fits || !Move.space.fits_all || page.anyLinked
                    width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver
                    text: (!page.fits ? (Move.space.linkable ? qsTr("Untick some folders, or choose Link. ") : qsTr("Untick some things to move. "))
                                      : (!Move.space.fits_all ? qsTr("Not everything fits, so RIVEN unticked or linked some folders. ") : ""))
                          + (Move.space.linkable ? qsTr("Link: the folder stays on Windows and opens from your home folder (read-only). It takes no room here.") : "")
                }
            }
        }
        Repeater {
            model: page.groups
            Card {
                id: grpCard
                required property var modelData
                readonly property var rows: Move.items.filter(i => i.group === modelData.id)
                visible: rows.length > 0
                title: modelData.t
                Column {
                    width: parent.width
                    Repeater {
                        model: grpCard.rows
                        SettingRow {
                            id: itemRow
                            required property var modelData
                            readonly property bool linked: page.modes[modelData.id] === "link"
                            label: modelData.label
                            description: (modelData.partial ? qsTr("Incomplete scan. Size is a lower bound. ") : "") + (modelData.detail ? modelData.detail + " · " : "")
                                         + (Number(modelData.bytes) > 0 ? modelData.size : (modelData.files > 0 ? qsTr("%1 items").arg(modelData.files) : ""))
                                         + (linked ? " · " + qsTr("stays on Windows, linked")
                                            : modelData.linkable && Number(modelData.big_bytes) > 0
                                              ? " · " + qsTr("%1 of big files (disk images, games, big archives) stay on Windows, linked").arg(page.sizeText(modelData.big_bytes)) : "")
                            icon: modelData.group === "files" ? "folder" : modelData.group === "browser" ? "internet-web-browser" : modelData.group === "passwords" ? "dialog-password" : "preferences-system"
                            Row {
                                spacing: 8
                                PillButton { visible: !!itemRow.modelData.linkable; text: qsTr("Copy"); selected: !itemRow.linked
                                             anchors.verticalCenter: parent.verticalCenter; onClicked: page.setMode(itemRow.modelData.id, "copy") }
                                PillButton { visible: !!itemRow.modelData.linkable; text: qsTr("Link"); selected: itemRow.linked
                                             anchors.verticalCenter: parent.verticalCenter; onClicked: page.setMode(itemRow.modelData.id, "link") }
                                CheckMark { interactive: true; size: 20; checked: !!page.picked[itemRow.modelData.id]; anchors.verticalCenter: parent.verticalCenter
                                            onToggled: page.picked = page.toggle(page.picked, itemRow.modelData.id) }
                            }
                        }
                    }
                }
            }
        }
        Card {
            visible: page.installable.length > 0
            title: qsTr("Apps · %1 selected of %2").arg(page.selectedApps.length).arg(page.installable.length)
            Column {
                width: parent.width
                Rectangle {
                    width: parent.width; height: 44; color: Theme.surface; radius: Theme.r(9)
                    TextInput {
                        id: search
                        anchors.fill: parent; anchors.margins: 11; color: Theme.primary
                        clip: true; font.family: Theme.ui; font.pixelSize: 14; selectByMouse: true
                        onTextChanged: page.appFilter = text
                        Text { visible: !search.text && !search.activeFocus; text: qsTr("Find an app by either name"); color: Theme.muted; font: search.font }
                    }
                }
                Flow {
                    width: parent.width; spacing: 6; topPadding: 8
                    PillButton { text: qsTr("Select direct matches"); onClicked: page.chooseApps(true) }
                    PillButton { text: qsTr("Clear shown"); onClicked: page.chooseApps(false) }
                }
                Repeater {
                    model: page.shownApps
                    SettingRow {
                        required property var modelData
                        label: modelData.alt ? qsTr("%1 instead of %2").arg(modelData.name).arg(modelData.found) : modelData.name
                        description: (modelData.installed ? qsTr("Already installed · ") : "") + (modelData.how === "apt" ? qsTr("From Debian") : modelData.how === "flatpak" ? qsTr("From Flathub") : qsTr("From the Gaming Center"))
                                     + (modelData.note ? " · " + modelData.note : "")
                        icon: modelData.kind === "password-manager" ? "dialog-password" : modelData.kind === "games" ? "input-gaming" : "application-x-executable"
                        CheckMark { interactive: true; size: 20; enabled: modelData.how !== "flatpak" || page.flathub; checked: enabled && !!page.pickedApps[modelData.id]; onToggled: page.pickedApps = page.toggle(page.pickedApps, modelData.id) }
                    }
                }
                SettingRow {
                    visible: page.installable.some(a => a.how === "flatpak")
                    label: qsTr("Use Flathub")
                    description: qsTr("For apps Debian doesn't have, like Discord or Spotify.")
                    icon: "system-software-install"
                    SwitchControl { checked: page.flathub; onToggled: page.flathub = !page.flathub }
                }
            }
        }
        Card {
            visible: page.manualApps.length > 0
            title: qsTr("Needs manual setup (%1)").arg(page.manualApps.length)
            Column {
                width: parent.width; spacing: 8
                Text {
                    width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                    text: qsTr("These Start menu entries have no automatic installer. The Windows originals stay in place.")
                }
                Flow {
                    width: parent.width; spacing: 8
                    PillButton { text: page.showManual ? qsTr("Hide list") : qsTr("Show list"); onClicked: page.showManual = !page.showManual }
                    PillButton { text: qsTr("Copy checklist"); onClicked: Move.copyText(page.manualApps.map(a => a.name + " — " + a.note).join("\n")) }
                }
                Repeater {
                    model: page.showManual ? page.manualApps : []
                    Text {
                        required property var modelData
                        width: parent.width; wrapMode: Text.Wrap; textFormat: Text.PlainText
                        font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary
                        text: modelData.name + "  ·  " + modelData.note
                    }
                }
            }
        }
        Card {
            visible: page.webApps.length > 0
            title: qsTr("Use in the browser")
            Column {
                width: parent.width
                Repeater {
                    model: page.webApps
                    SettingRow {
                        required property var modelData
                        label: modelData.name; description: modelData.note; icon: "internet-web-browser"
                        PillButton { text: qsTr("Open"); onClicked: Move.openUrl(modelData.target) }
                    }
                }
            }
        }
    }

    // =========================================================================== moving + done
    Rectangle {
        visible: Move.mode === "moving" || Move.mode === "done"
        width: parent.width; height: progCol.height + 44; radius: Theme.radiusCard
        color: Theme.raised; border.width: 1; border.color: Theme.line
        Column {
            id: progCol
            x: 22; y: 22; width: parent.width - 44; spacing: 10
            Text {
                text: Move.mode === "done" ? (Move.messageIsError ? Move.message : qsTr("Move finished. Check the results below."))
                                           : (Move.stage || qsTr("Starting…"))
                font.family: Theme.display; font.pixelSize: 20; color: Theme.primary; width: parent.width; wrapMode: Text.Wrap
            }
            Rectangle {
                visible: Move.mode === "moving"
                width: parent.width; height: 6; color: Theme.surface; clip: true
                Rectangle {
                    height: parent.height; color: Theme.accent
                    width: Move.progress < 0 ? parent.width * 0.25 : parent.width * Move.progress
                    Behavior on width { NumberAnimation { duration: 250 } }
                    SequentialAnimation on x {
                        running: Move.progress < 0 && Move.mode === "moving"; loops: Animation.Infinite
                        NumberAnimation { from: -parent.width * 0.25; to: parent.width; duration: 1400; easing.type: Easing.InOutQuad }
                    }
                }
            }
            Text { visible: Move.mode === "moving"; text: Move.currentFile; font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted; elide: Text.ElideMiddle; width: parent.width }
            Repeater {
                model: Move.results
                Row {
                    required property var modelData
                    width: parent.width; spacing: 10
                    Rectangle { width: 8; height: 8; radius: Theme.r(4); y: 6; color: modelData.ok ? Theme.ok : Theme.warn }
                    Text { width: parent.width - 120; text: modelData.message; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver }
                    PillButton { visible: modelData.action === "web" && !!modelData.url; text: qsTr("Open"); onClicked: Move.openUrl(modelData.url) }
                    PillButton { visible: modelData.action === "gaming"; text: qsTr("Gaming Center"); onClicked: win.openPage("games") }
                }
            }
            Text {
                visible: Move.mode === "done"; width: parent.width; wrapMode: Text.Wrap
                color: Theme.silver; font.family: Theme.ui; font.pixelSize: 13
                text: qsTr("Next, open your browser and use its own account settings to sign in and enable sync. Check your files and open each app before removing any originals.")
            }
            Flow {
                width: parent.width
                visible: Move.mode === "done"; spacing: 8; topPadding: 6
                PillButton { text: qsTr("Copy results"); onClicked: Move.copyText(Move.results.map(r => r.message).join("\n")) }
                PillButton { visible: page.retryApps.length > 0; text: qsTr("Retry failed apps"); enabled: !Move.busy; onClicked: Move.installApps(page.retryApps, page.flathub) }
                PillButton { text: qsTr("Done"); enabled: !Move.busy; primary: true; onClicked: Move.reset() }
            }
        }
    }

    // Confetti when the move is done (C4)
    Item {
        id: confetti
        parent: page
        anchors.fill: parent
        z: 100
        function burst() { cps.running = true; em.burst(160); stopT.restart() }
        ParticleSystem { id: cps; running: false }
        Emitter {
            id: em; system: cps; enabled: false
            x: parent.width * 0.5 - 40; y: parent.height * 0.25; width: 80; height: 10
            lifeSpan: 2600; lifeSpanVariation: 600; size: 9; sizeVariation: 5
            velocity: AngleDirection { angle: 270; angleVariation: 70; magnitude: 520; magnitudeVariation: 220 }
            acceleration: PointDirection { y: 620 }
        }
        ImageParticle {
            system: cps; source: "qrc:/qt/qml/Riven/Control/control/confetti.svg"
            colorVariation: 0.0; rotationVariation: 180; rotationVelocityVariation: 360
            color: Theme.accentText; redVariation: 0.4; greenVariation: 0.3; blueVariation: 0.2
        }
        Timer { id: stopT; interval: 3500; onTriggered: cps.running = false }
    }
}
