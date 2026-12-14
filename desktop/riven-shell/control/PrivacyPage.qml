import QtQuick
import Riven.Core
import Riven.UI

// Privacy Center: firewall and port rules, encrypted DNS (with optional ad and tracker
// blocking for every app), Tor and the official Tor Browser, OpenSnitch app firewall,
// clearing traces. Back end: /usr/lib/riven/riven-privacy.
RivenPage {
    id: page
    title: qsTr("Privacy Center")
    subtitle: qsTr("RIVEN collects nothing about you. Choose what can reach this computer.")
    Component.onCompleted: Privacy.refresh()
    readonly property var st: Privacy.status
    readonly property var vlt: st.vault || ({})
    readonly property bool dnsEncrypted: !!st.dns && st.dns !== "system"
    readonly property int score: 40 + (st.firewall ? 20 : 0) + (dnsEncrypted ? 20 : 0) + (st.macPrivacy ? 10 : 0) + (st.appFirewall && st.appFirewall.active ? 10 : 0)

    Rectangle {
        width: parent.width; height: Math.max(120, heroRow.height + 40); radius: Theme.radiusCard
        color: Theme.raised; border.width: 1; border.color: Theme.line
        gradient: Gradient { orientation: Gradient.Horizontal
            GradientStop { position: 0; color: Theme.alpha(Theme.accent, 0.18) } GradientStop { position: 0.6; color: Theme.raised } }
        Row {
            id: heroRow
            x: 24; width: parent.width - 48; anchors.verticalCenter: parent.verticalCenter; spacing: 22
            // score tile: the number out of 100 and a bar that fills with it
            Rectangle {
                id: scoreTile
                readonly property color tone: page.score >= 70 ? Theme.ok : Theme.warn
                width: 84; height: 84; radius: Theme.radiusControl; clip: true
                color: Theme.alpha(Theme.voidc, 0.45); border.width: 1; border.color: Theme.alpha(tone, 0.35)
                Column {
                    anchors { horizontalCenter: parent.horizontalCenter; verticalCenter: parent.verticalCenter; verticalCenterOffset: -3 }
                    Text { anchors.horizontalCenter: parent.horizontalCenter; text: page.score; font.family: Theme.display; font.pixelSize: 30; font.weight: Font.Medium
                           font.features: { "tnum": 1 }; color: Theme.primary }
                    Text { anchors.horizontalCenter: parent.horizontalCenter; text: qsTr("of 100"); font.family: Theme.ui; font.pixelSize: 10; color: Theme.muted }
                }
                Rectangle { x: 1; anchors { bottom: parent.bottom; bottomMargin: 1 } width: parent.width - 2; height: 4; color: Theme.alpha(Theme.primary, 0.08)
                    Rectangle { width: parent.width * page.score / 100; height: parent.height; color: scoreTile.tone
                                Behavior on width { NumberAnimation { duration: Theme.slow; easing.type: Easing.OutCubic } } } }
            }
            Column {
                anchors.verticalCenter: parent.verticalCenter; spacing: 8
                width: parent.width - 106
                Text { width: parent.width; elide: Text.ElideRight; text: page.score >= 90 ? qsTr("Very well protected") : page.score >= 70 ? qsTr("Well protected") : qsTr("Can be improved"); font.family: Theme.display; font.pixelSize: 24; color: Theme.primary }
                Flow {
                    width: parent.width
                    spacing: 14
                    Repeater {
                        model: [
                            { t: qsTr("No telemetry"), ok: true }, { t: qsTr("Firewall"), ok: !!page.st.firewall },
                            { t: qsTr("Encrypted DNS"), ok: page.dnsEncrypted }, { t: qsTr("Private Wi-Fi address"), ok: !!page.st.macPrivacy },
                            { t: qsTr("App firewall"), ok: !!(page.st.appFirewall && page.st.appFirewall.active) }
                        ]
                        Row { required property var modelData; spacing: 5
                            Rectangle { width: 8; height: 8; radius: Theme.r(4); anchors.verticalCenter: parent.verticalCenter; color: modelData.ok ? Theme.ok : Theme.warn }
                            Text { text: modelData.t; font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver } }
                    }
                }
            }
        }
    }

    Text {
        visible: Privacy.message.length > 0
        width: parent.width; wrapMode: Text.Wrap
        text: Privacy.message; font.family: Theme.ui; font.pixelSize: 13; color: Privacy.messageIsError ? Theme.warn : Theme.ok
    }

    // ---- firewall -----------------------------------------------------------------------------
    Card {
        title: qsTr("Firewall")
        Column {
            width: parent.width; spacing: 4
            SettingRow {
                label: qsTr("Block incoming connections")
                description: qsTr("Nothing can connect in unless you allow it below.")
                icon: "security-high"
                SwitchControl { checked: !!page.st.firewall; enabled: Privacy.busy === ""; onToggled: Privacy.setFirewall(!checked) }
            }
            Repeater {
                model: page.st.rules || []
                SettingRow {
                    required property var modelData
                    label: modelData.name; description: qsTr("Allowed: port %1/%2").arg(modelData.port).arg(modelData.proto); icon: "network-connect"
                    PillButton { text: qsTr("Close"); danger: true; onClicked: Privacy.denyPort(modelData.port + "/" + modelData.proto) }
                }
            }
            Flow {
                width: parent.width
                spacing: 8; topPadding: 10
                Rectangle { width: 130; height: 32; radius: Theme.radiusControl; color: Theme.voidc; border.width: 1; border.color: portIn.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput { id: portIn; anchors { fill: parent; leftMargin: 10 } verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.mono; font.pixelSize: 13
                                validator: RegularExpressionValidator { regularExpression: /\d{1,5}\/(tcp|udp)/ }
                                Text { visible: !portIn.text; text: "25565/tcp"; color: Theme.muted; font: portIn.font; anchors.verticalCenter: parent.verticalCenter } } }
                Rectangle { width: 200; height: 32; radius: Theme.radiusControl; color: Theme.voidc; border.width: 1; border.color: nameIn.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput { id: nameIn; anchors { fill: parent; leftMargin: 10; rightMargin: 10 } clip: true; verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13; maximumLength: 40
                                Text { visible: !nameIn.text; text: qsTr("Name, e.g. Minecraft"); color: Theme.muted; font: nameIn.font; anchors.verticalCenter: parent.verticalCenter } } }
                PillButton { text: qsTr("Allow"); primary: true; enabled: portIn.acceptableInput && Privacy.busy === ""
                             onClicked: { Privacy.allowPort(portIn.text, nameIn.text || qsTr("Allowed")); portIn.text = ""; nameIn.text = "" } }
            }
        }
    }

    // ---- DNS ------------------------------------------------------------------------------------
    Card {
        title: qsTr("Encrypted DNS")
        Column {
            width: parent.width; spacing: 6
            Text { width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                   text: qsTr("Hides the sites you look up from your network. Some also block ads in every app.") }
            Repeater {
                model: page.st.dnsProviders || []
                Rectangle {
                    required property var modelData
                    readonly property bool sel: page.st.dns === modelData.id
                    width: parent.width; height: 40; radius: Theme.r(10)
                    color: sel ? Theme.accentSoft : (dm.containsMouse ? Theme.raised2 : "transparent")
                    border.width: sel ? 1 : 0; border.color: Theme.alpha(Theme.accentText, 0.55)
                    Behavior on color { ColorAnimation { duration: Theme.fast } }
                    Row { x: 14; anchors.verticalCenter: parent.verticalCenter; spacing: 12
                        CheckMark { radio: true; size: 16; checked: parent.parent.sel; hovered: dm.containsMouse; anchors.verticalCenter: parent.verticalCenter }
                        Text { width: parent.parent.width - 60; elide: Text.ElideRight; text: modelData.name; font.family: Theme.ui; font.pixelSize: 13; color: Theme.primary; anchors.verticalCenter: parent.verticalCenter } }
                    MouseArea { id: dm; anchors.fill: parent; hoverEnabled: true; enabled: !parent.sel && Privacy.busy === ""; onClicked: Privacy.setDns(modelData.id) }
                }
            }
        }
    }

    // ---- encrypted Vault -----------------------------------------------------------------------------
    Card {
        title: qsTr("Encrypted Vault")
        Column {
            width: parent.width; spacing: 10
            SettingRow {
                label: !page.vlt.exists ? qsTr("Create a Vault") : page.vlt.unlocked ? qsTr("Vault is open") : qsTr("Vault is locked")
                description: !page.vlt.exists
                             ? qsTr("A folder locked with its own password.")
                             : page.vlt.unlocked ? qsTr("Locks itself after 15 minutes without use.")
                                                         : qsTr("Type the password to open it.")
                icon: page.vlt.unlocked ? "folder-unlocked" : "folder-locked"
                Row { spacing: 8
                    PillButton { visible: !!page.vlt.unlocked; text: qsTr("Open folder"); onClicked: Privacy.openVault() }
                    PillButton { visible: !!page.vlt.unlocked; text: qsTr("Lock"); primary: true; enabled: Privacy.busy === ""; onClicked: Privacy.vault("lock") } }
            }
            Flow {
                visible: !page.vlt.unlocked
                width: parent.width
                spacing: 8
                Rectangle { width: 260; height: 32; radius: Theme.radiusControl; color: Theme.voidc; border.width: 1; border.color: vaultPw.activeFocus ? Theme.accentText : Theme.lineStrong
                    TextInput { id: vaultPw; anchors { fill: parent; leftMargin: 12; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter
                                echoMode: TextInput.Password; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13
                                onAccepted: unlockBtn.clicked()
                                Text { visible: !vaultPw.text; anchors.verticalCenter: parent.verticalCenter; color: Theme.muted; font: vaultPw.font
                                       text: page.vlt.exists ? qsTr("Vault password") : qsTr("New password (8+ characters)") } } }
                PillButton {
                    id: unlockBtn
                    text: page.vlt.exists ? qsTr("Unlock") : qsTr("Create Vault"); primary: true
                    enabled: Privacy.busy === "" && vaultPw.text.length > 0
                    onClicked: { Privacy.vault(page.vlt.exists ? "unlock" : "create", vaultPw.text); vaultPw.text = "" }
                }
            }
            Text { visible: !page.vlt.exists; width: parent.width; wrapMode: Text.Wrap; font.family: Theme.ui; font.pixelSize: 12; color: Theme.warn
                   text: qsTr("A forgotten Vault password can't be recovered. Write it down.") }
        }
    }

    // ---- Tor + app firewall ----------------------------------------------------------------------------
    Card {
        title: qsTr("Anonymity and app control")
        Column {
            width: parent.width
            SettingRow {
                label: qsTr("Tor Browser")
                description: qsTr("Browse anonymously and open .onion sites. The official version; the first start downloads it.")
                icon: "preferences-system-privacy"
                Row { spacing: 8
                    PillButton { visible: !(page.st.tor && page.st.tor.browser); text: Privacy.busy === "tor" ? qsTr("Installing…") : qsTr("Install"); primary: true; enabled: Privacy.busy === ""; onClicked: Privacy.install("tor") }
                    PillButton { visible: !!(page.st.tor && page.st.tor.browser); text: qsTr("Open"); onClicked: Privacy.openTorBrowser() } }
            }
            SettingRow {
                // Tor Browser ships with RIVEN (it brings its own Tor); the system Tor service is installed on request.
                visible: !!(page.st.tor && (page.st.tor.installed || page.st.tor.browser))
                label: qsTr("Tor for other apps")
                description: qsTr("Lets other apps go through Tor (127.0.0.1:9050).")
                icon: "network-vpn"
                Row { spacing: 8
                    PillButton { visible: !(page.st.tor && page.st.tor.installed); text: Privacy.busy === "tor" ? qsTr("Installing…") : qsTr("Install"); enabled: Privacy.busy === ""; onClicked: Privacy.install("tor") }
                    SwitchControl { visible: !!(page.st.tor && page.st.tor.installed); checked: !!(page.st.tor && page.st.tor.active); enabled: Privacy.busy === ""; onToggled: Privacy.setService("tor", !checked) } }
            }
            SettingRow {
                label: qsTr("App firewall")
                description: qsTr("Asks before an app goes online for the first time.")
                icon: "network-workgroup"
                Row { spacing: 8
                    PillButton { visible: !(page.st.appFirewall && page.st.appFirewall.installed); text: Privacy.busy === "appfirewall" ? qsTr("Installing…") : qsTr("Install"); enabled: Privacy.busy === ""; onClicked: Privacy.install("appfirewall") }
                    SwitchControl { visible: !!(page.st.appFirewall && page.st.appFirewall.installed); checked: !!(page.st.appFirewall && page.st.appFirewall.active); onToggled: Privacy.setService("appfirewall", !checked) } }
            }
        }
    }

    // ---- data -----------------------------------------------------------------------------------------------
    Card {
        title: qsTr("Your data")
        Column {
            width: parent.width
            SettingRow { label: qsTr("Usage data"); description: qsTr("Never collected."); icon: "dialog-ok-apply" }
            SettingRow { label: qsTr("Wi-Fi address"); description: page.st.macPrivacy ? qsTr("Changes per network, so you can't be tracked.") : qsTr("Not hidden"); icon: "network-wireless" }
            SettingRow { label: qsTr("Browser"); description: qsTr("LibreWolf blocks ads and trackers. HTTPS only."); icon: "librewolf" }
            SettingRow {
                label: qsTr("Clear recent files"); description: qsTr("Forgets recently opened files and picture previews.")
                icon: "edit-clear-history"
                PillButton { text: qsTr("Clear now"); enabled: Privacy.busy === ""; onClicked: Privacy.clearTraces() }
            }
        }
    }
}
