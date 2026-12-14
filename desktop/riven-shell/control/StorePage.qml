import QtQuick
import Riven.Core
import Riven.UI

// App Store: popular apps one click away, search across Debian and Flathub, and desktop add-ons
// (liquid glass taskbar, rounded browser tabs, window effects...). Each app says where it comes from.
// Back end: riven-system store-search / store-install / store-remove; add-ons: riven-addons.
RivenPage {
    id: page
    title: qsTr("App Store")
    subtitle: qsTr("Popular apps, thousands more from Debian and Flathub, and add-ons for your desktop. Debian apps are checked by Debian; Flathub apps run in a sandbox.")
    readonly property var st: System.data.store || ({})
    property string lastQuery: ""
    property string tab: "apps"     // apps | addons
    Connections { target: System; function onFinished(domain) { if (domain === "store-change" && page.lastQuery) System.search(page.lastQuery) } }
    Component.onCompleted: if (!Addons.items.length) Addons.refresh()

    // Popular apps (Flathub ids; the icon comes from the icon theme by the same id).
    readonly property var popular: [
        { id: "com.discordapp.Discord", n: "Discord", d: qsTr("Chat, voice and streams") },
        { id: "com.spotify.Client", n: "Spotify", d: qsTr("Music and podcasts") },
        { id: "com.valvesoftware.Steam", n: "Steam", d: qsTr("PC games") },
        { id: "com.visualstudio.code", n: "Visual Studio Code", d: qsTr("Code editor") },
        { id: "com.obsproject.Studio", n: "OBS Studio", d: qsTr("Record and stream") },
        { id: "org.telegram.desktop", n: "Telegram", d: qsTr("Messages") },
        { id: "org.signal.Signal", n: "Signal", d: qsTr("Private messages") },
        { id: "com.brave.Browser", n: "Brave", d: qsTr("Web browser") },
        { id: "org.chromium.Chromium", n: "Chromium", d: qsTr("Web browser") },
        { id: "com.bitwarden.desktop", n: "Bitwarden", d: qsTr("Password manager") },
        { id: "md.obsidian.Obsidian", n: "Obsidian", d: qsTr("Notes") },
        { id: "org.libreoffice.LibreOffice", n: "LibreOffice", d: qsTr("Office suite") },
        { id: "org.gimp.GIMP", n: "GIMP", d: qsTr("Photo editor") },
        { id: "org.kde.krita", n: "Krita", d: qsTr("Painting") },
        { id: "org.blender.Blender", n: "Blender", d: qsTr("3D") },
        { id: "org.kde.kdenlive", n: "Kdenlive", d: qsTr("Video editor") },
        { id: "org.audacityteam.Audacity", n: "Audacity", d: qsTr("Audio editor") },
        { id: "org.mozilla.Thunderbird", n: "Thunderbird", d: qsTr("Email") },
        { id: "us.zoom.Zoom", n: "Zoom", d: qsTr("Video calls") },
        { id: "com.slack.Slack", n: "Slack", d: qsTr("Team chat") },
        { id: "org.prismlauncher.PrismLauncher", n: "Prism Launcher", d: qsTr("Minecraft") },
        { id: "com.heroicgameslauncher.hgl", n: "Heroic", d: qsTr("Epic and GOG games") },
        { id: "org.qbittorrent.qBittorrent", n: "qBittorrent", d: qsTr("Downloads") }
    ]
    // Desktop add-ons shown first (ids from /usr/share/riven/addons/catalog.json).
    readonly property var featuredAddons: ["taskbar-liquid", "taskbar-radius-27", "taskbar-clear", "ffcss-rounded-tabs", "ffcss-pill-tabs", "ffcss-accent-tab",
        "ffcss-round-urlbar", "ffcss-close-on-hover", "kwin-wobblywindows", "kwin-magiclamp", "taskbar-autohide", "ffcss-compact-tabs"]
    readonly property var addonCards: { Addons.items; return page.featuredAddons.map(id => Addons.items.find(i => i.id === id)).filter(i => !!i) }

    HeroCard {
        title: qsTr("The full Store")
        detail: qsTr("Top apps, games, app pages with screenshots, your library and updates.")
        badgeSize: 48
        badge: [ Rectangle { width: 48; height: 48; radius: Theme.radiusControl; color: Theme.accentSoft; border.width: 1; border.color: Theme.alpha(Theme.accentText, 0.4)
                             LineIcon { anchors.centerIn: parent; name: "apphub"; size: 24; color: Theme.accentText } } ]
        actions: [ PillButton { text: qsTr("Open the Store"); primary: true; onClicked: win.openPage("store") } ]
    }
    Flow {
        width: parent.width; spacing: 8
        PillButton { text: qsTr("Apps"); selected: page.tab === "apps"; onClicked: page.tab = "apps" }
        PillButton { text: qsTr("Desktop add-ons"); selected: page.tab === "addons"; onClicked: page.tab = "addons" }
    }

    // ------------------------------------------------------------------ apps
    Rectangle {
        visible: page.tab === "apps"
        width: parent.width; height: 44; radius: Theme.radiusControl; color: Theme.voidc; border.width: 1; border.color: q.activeFocus ? Theme.accentText : Theme.lineStrong
        LineIcon { x: 14; anchors.verticalCenter: parent.verticalCenter; name: "search"; size: 16; color: Theme.muted }
        TextInput {
            id: q
            anchors { fill: parent; leftMargin: 42; rightMargin: 14 }
            verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 14; focus: true; clip: true; selectionColor: Theme.accent
            onAccepted: if (text.trim()) { page.lastQuery = text.trim(); System.search(page.lastQuery) }
            Text { visible: !q.text; anchors.verticalCenter: parent.verticalCenter; width: parent.width; elide: Text.ElideRight
                   text: qsTr("Search apps: browser, photo editor, Discord, Blender…"); color: Theme.muted; font: q.font }
        }
    }

    Text { visible: page.tab === "apps" && (System.busy !== "" || System.message.length > 0); width: parent.width; wrapMode: Text.Wrap
           text: System.busy === "store" ? qsTr("Searching…") : System.busy !== "" ? (System.stage || qsTr("Working…")) : System.message
           font.family: Theme.ui; font.pixelSize: 13; color: System.messageIsError ? Theme.warn : Theme.silver }

    Card {
        visible: page.tab === "apps" && (page.st.results || []).length > 0
        title: qsTr("Results for “%1”").arg(page.st.query || "")
        Column {
            width: parent.width
            Repeater {
                model: page.st.results || []
                Item {
                    required property var modelData
                    width: parent.width; height: 58
                    AppIcon { id: ri; x: 4; anchors.verticalCenter: parent.verticalCenter; name: modelData.id; size: 36 }
                    Column {
                        anchors { left: ri.right; leftMargin: 14; right: rb.left; rightMargin: 12; verticalCenter: parent.verticalCenter }
                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                               text: (modelData.source === "flathub" ? qsTr("Flathub") : qsTr("Debian")) + " · " + (modelData.summary || modelData.id) }
                    }
                    PillButton {
                        id: rb
                        anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                        text: modelData.installed ? qsTr("Remove") : qsTr("Install")
                        primary: !modelData.installed; danger: !!modelData.installed; enabled: System.busy === ""
                        onClicked: modelData.installed ? System.remove(modelData.source, modelData.id) : System.install(modelData.source, modelData.id)
                    }
                }
            }
        }
    }

    Card {
        visible: page.tab === "apps" && !page.st.query
        title: qsTr("Popular")
        Grid {
            id: pop
            width: parent.width
            columns: Math.max(2, Math.floor(width / 230))
            spacing: 10
            Repeater {
                model: page.popular
                Rectangle {
                    required property var modelData
                    width: (pop.width - (pop.columns - 1) * pop.spacing) / pop.columns; height: 74; radius: Theme.r(12)
                    color: cm.containsMouse ? Theme.raised2 : Theme.raised; border.width: 1; border.color: Theme.line
                    AppIcon { id: pi; x: 12; anchors.verticalCenter: parent.verticalCenter; name: modelData.id; size: 40 }
                    Column {
                        anchors { left: pi.right; leftMargin: 12; right: getBtn.left; rightMargin: 8; verticalCenter: parent.verticalCenter }
                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.n; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.d; font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }
                    }
                    MouseArea { id: cm; anchors.fill: parent; hoverEnabled: true; onClicked: { q.text = modelData.n; page.lastQuery = modelData.n; System.search(modelData.n) } }
                    PillButton {
                        id: getBtn
                        anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                        text: qsTr("Get"); primary: true; enabled: System.busy === ""
                        onClicked: System.install("flathub", modelData.id)
                    }
                }
            }
        }
    }

    // ------------------------------------------------------------------ desktop add-ons
    Card {
        visible: page.tab === "addons"
        title: qsTr("For your desktop")
        Grid {
            id: ag
            width: parent.width
            columns: Math.max(2, Math.floor(width / 260))
            spacing: 10
            Repeater {
                model: page.addonCards
                Rectangle {
                    required property var modelData
                    width: (ag.width - (ag.columns - 1) * ag.spacing) / ag.columns; height: 84; radius: Theme.r(12)
                    color: am.containsMouse ? Theme.raised2 : Theme.raised
                    border.width: 1; border.color: modelData.on ? Theme.alpha(Theme.accentText, 0.6) : Theme.line
                    Column {
                        anchors { left: parent.left; leftMargin: 14; right: asw.left; rightMargin: 10; verticalCenter: parent.verticalCenter }
                        spacing: 3
                        Text { width: parent.width; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold; color: Theme.primary }
                        Text { width: parent.width; wrapMode: Text.Wrap; maximumLineCount: 2; elide: Text.ElideRight; text: modelData.desc
                               font.family: Theme.ui; font.pixelSize: 11; color: Theme.muted }
                    }
                    MouseArea { id: am; anchors.fill: parent; hoverEnabled: true; enabled: modelData.available; onClicked: Addons.set(modelData.id, !modelData.on) }
                    SwitchControl { id: asw; anchors { right: parent.right; rightMargin: 12; verticalCenter: parent.verticalCenter }
                                    checked: !!modelData.on; enabled: modelData.available; onToggled: Addons.set(modelData.id, !checked) }
                }
            }
        }
    }
    Text { visible: page.tab === "addons" && Addons.message.length > 0; width: parent.width; wrapMode: Text.Wrap; text: Addons.message; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }
    PillButton {
        visible: page.tab === "addons"
        text: (Addons.items.length ? qsTr("All %1 add-ons").arg(Addons.items.length) : qsTr("All add-ons"))
        onClicked: win.openPage("addons")
    }
}
