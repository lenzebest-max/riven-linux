import QtQuick
import QtQuick.Controls.Basic
import Riven.Core
import Riven.UI

// Add-on Center: about two thousand small extras (window effects, hot corners, accent colours,
// terminal themes, wallpapers, widgets, sounds, browser tweaks, search and text shortcuts …).
// Each one changes something real; back end /usr/lib/riven/riven-addons, catalog
// /usr/share/riven/addons/catalog.json.
//
// Layout: categories on the left, the add-ons of the chosen category on the right. A normal add-on
// is a row with a switch. An exclusive group (only one can be on) is shown as a choice: a small
// group (up to 12) is one row of option buttons, a big one (accent colours, terminal themes,
// wallpapers) is a list of rows with a radio mark.
RivenPage {
    id: page
    title: qsTr("Add-ons")
    subtitle: page.category.indexOf("Browser") === 0 ? qsTr("Browser add-ons apply when LibreWolf restarts.")
              : Addons.items.length ? qsTr("%1 extras, %2 on. Changes apply right away.").arg(Addons.items.length).arg(Addons.onCount)
              : qsTr("Small extras you can switch on and off.")
    property string category: ""
    readonly property var shown: { Addons.items; return Addons.filtered(category, search.text) }
    readonly property var groupSize: {
        const n = {}
        for (const i of Addons.items) if (i.exclusive && i.group) n[i.group] = (n[i.group] || 0) + 1
        return n
    }
    readonly property var counts: {
        const c = {}
        for (const i of Addons.items) c[i.category] = (c[i.category] || 0) + 1
        return c
    }
    readonly property var rows: buildRows(shown)
    Component.onCompleted: if (!Addons.items.length) Addons.refresh()

    // Names for the choice groups (the catalog only has ids).
    readonly property var groupTitles: ({
        "kwin-minimize": qsTr("Minimise effect"), "kwin-open": qsTr("Open effect"), "kwin-focus": qsTr("Window focus"),
        "kwin-dbl": qsTr("Double-click a title bar"), "kwin-desktops": qsTr("Virtual desktops"), "kwin-tabbox": qsTr("Alt+Tab style"),
        "kwin-border": qsTr("Window borders"), "corner-topleft": qsTr("Top-left corner"), "corner-topright": qsTr("Top-right corner"),
        "corner-bottomleft": qsTr("Bottom-left corner"), "corner-bottomright": qsTr("Bottom-right corner"),
        "anim-speed": qsTr("Animation speed"), "cursor-size": qsTr("Pointer size"), "keyrepeat": qsTr("Key repeat"),
        "dock-size": qsTr("Dock size"), "dock-pos": qsTr("Dock position"), "glass": qsTr("Panel glass"),
        "living-fps": qsTr("Living wallpaper"), "lock-clock": qsTr("Lock screen clock"), "lock-font": qsTr("Lock screen font"),
        "ambient": qsTr("Ambient scene"), "sound-pack": qsTr("Sound pack"), "ff-autoplay": qsTr("Block autoplaying videos"),
        "icons": qsTr("Icon theme"), "cursor-theme": qsTr("Pointer style"), "clock-style": qsTr("Desktop clock"),
        "notif-pos": qsTr("Notifications"), "konsole-font": qsTr("Terminal text size"), "konsole-cursor": qsTr("Terminal cursor"),
        "taskbar-style": qsTr("Taskbar style"), "taskbar-radius": qsTr("Taskbar corners"), "taskbar-size": qsTr("Taskbar size"),
        "tab-shape": qsTr("Browser tabs"), "accent": qsTr("Accent colour"), "terminal-theme": qsTr("Terminal theme"),
        "wallpaper": qsTr("Wallpaper")
    })

    // Rows for the list: {kind: "switch" | "choice" | "head" | "radio", category, it | options, group}
    function buildRows(list) {
        const out = [], at = {}
        for (const it of list) {
            const g = it.exclusive && it.group ? it.group : ""
            if (!g) { out.push({ kind: "switch", category: it.category, it: it }); continue }
            if (at[g] === undefined) {
                if ((groupSize[g] || 0) <= 12) { at[g] = out.length; out.push({ kind: "choice", category: it.category, group: g, options: [] }) }
                else { at[g] = -1; out.push({ kind: "head", category: it.category, group: g }) }
            }
            if (at[g] >= 0) out[at[g]].options.push(it)
            else out.push({ kind: "radio", category: it.category, group: g, it: it })
        }
        return out
    }
    // Option labels without the words every option of the group shares
    // ("Dock on the left / Dock on the right" -> "Left / Right").
    // Hand-picked short labels where cutting shared words would lose the meaning.
    readonly property var optionLabels: ({
        "Block autoplaying videos with sound": qsTr("With sound"), "Block all autoplaying videos": qsTr("All videos")
    })
    // The catalog's browser descriptions are pref names ("Browser setting general.smoothScroll.");
    // those mean nothing to most people, so they are left out.
    function plainDesc(s) { s = s || ""; return /^Browser setting [\w.\-]+\.?$/.test(s) ? "" : s }
    function shortLabels(opts) {
        if (opts.every(o => optionLabels[o.name] !== undefined)) return opts.map(o => optionLabels[o.name])
        const words = opts.map(o => String(o.name).split(" "))
        if (words.length < 2) return opts.map(o => o.name)
        let pre = 0, suf = 0
        const minLen = Math.min.apply(null, words.map(w => w.length))
        while (pre < minLen - 1 && words.every(w => w[pre] === words[0][pre])) ++pre
        while (suf < minLen - 1 - pre && words.every(w => w[w.length - 1 - suf] === words[0][words[0].length - 1 - suf])) ++suf
        return words.map(w => {
            const s = w.slice(pre, w.length - suf).join(" ")
            return s ? s.charAt(0).toUpperCase() + s.slice(1) : w.join(" ")
        })
    }
    function groupTitle(g, fallback) { return groupTitles[g] || fallback }
    function onIn(g) { const o = Addons.items.find(i => i.group === g && i.on); return o ? o.name : "" }

    FontMetrics { id: chipFont; font.family: Theme.ui; font.pixelSize: 13; font.weight: Font.DemiBold }

    // ---- search ---------------------------------------------------------------------------------
    Rectangle {
        width: parent.width; height: 40; radius: Theme.radiusControl; color: Theme.voidc
        border.width: 1; border.color: search.activeFocus ? Theme.accentText : Theme.lineStrong
        LineIcon { x: 13; anchors.verticalCenter: parent.verticalCenter; name: "search"; size: 15; color: Theme.muted }
        TextInput {
            id: search
            anchors { fill: parent; leftMargin: 38; rightMargin: 12 }
            clip: true
            verticalAlignment: TextInput.AlignVCenter; color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13
            selectionColor: Theme.accent
            Text { visible: !search.text; anchors.verticalCenter: parent.verticalCenter; width: parent.width; elide: Text.ElideRight
                   color: Theme.muted; font: search.font; text: qsTr("Search add-ons, e.g. wobbly, corner, snow") }
        }
    }

    Text { visible: Addons.message.length > 0; width: parent.width; elide: Text.ElideRight; text: Addons.message
           font.family: Theme.ui; font.pixelSize: 12; color: Theme.silver }

    // ---- categories | add-ons ------------------------------------------------------------------------
    Item {
        width: parent.width
        height: Math.max(360, page.height - 220 - (Addons.message.length ? 31 : 0))

        // categories
        Rectangle {
            id: cats
            width: Math.min(224, Math.max(188, parent.width * 0.26)); height: parent.height
            radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line
            ListView {
                id: catList
                anchors { fill: parent; margins: 6 }
                clip: true
                boundsBehavior: Flickable.StopAtBounds
                ScrollBar.vertical: RivenScrollBar { }
                model: [""].concat(Addons.categories)
                delegate: Rectangle {
                    required property string modelData
                    readonly property bool sel: page.category === modelData
                    width: catList.width; height: 32; radius: Theme.radiusControl
                    color: sel ? Theme.accentSoft : (cm.containsMouse ? Theme.alpha(Theme.primary, 0.05) : "transparent")
                    Rectangle { visible: parent.sel; width: 2; height: parent.height - 12; color: Theme.accentText; anchors.verticalCenter: parent.verticalCenter }
                    Text { x: 12; width: parent.width - 54; anchors.verticalCenter: parent.verticalCenter; elide: Text.ElideRight
                           text: modelData === "" ? qsTr("All") : modelData
                           font.family: Theme.ui; font.pixelSize: 13; font.weight: parent.sel ? Font.DemiBold : Font.Normal; color: parent.sel || cm.containsMouse ? Theme.primary : Theme.silver }
                    Text { anchors { right: parent.right; rightMargin: 10; verticalCenter: parent.verticalCenter }
                           text: modelData === "" ? Addons.items.length : (page.counts[modelData] || 0)
                           font.family: Theme.mono; font.pixelSize: 11; color: Theme.muted }
                    MouseArea { id: cm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: page.category = modelData }
                }
            }
        }

        // add-ons
        Rectangle {
            anchors { left: cats.right; leftMargin: 14; right: parent.right; top: parent.top; bottom: parent.bottom }
            radius: Theme.radiusCard; color: Theme.raised; border.width: 1; border.color: Theme.line; clip: true
            ListView {
                id: list
                anchors { fill: parent; margins: 4; leftMargin: 18; rightMargin: 14 }
                model: page.rows
                boundsBehavior: Flickable.StopAtBounds
                reuseItems: true
                cacheBuffer: 800
                ScrollBar.vertical: RivenScrollBar { }
                section.property: page.category === "" && !search.text ? "category" : ""
                section.delegate: Item {
                    required property string section
                    width: list.width; height: 44
                    Text { anchors { left: parent.left; bottom: parent.bottom; bottomMargin: 8 } text: section.toUpperCase()
                           font.family: Theme.ui; font.pixelSize: 11; font.weight: Font.DemiBold; font.letterSpacing: 1.2; color: Theme.accentText }
                }
                delegate: Item {
                    id: d
                    required property var modelData
                    readonly property string kind: modelData.kind
                    readonly property var it: modelData.it || ({})
                    readonly property bool isRow: kind === "switch" || kind === "radio"
                    width: list.width
                    height: kind === "head" ? 52 : kind === "choice" ? choice.height : 56

                    // ---- a switch row or a radio row ----
                    MouseArea {
                        id: hm
                        visible: d.isRow
                        anchors.fill: parent
                        hoverEnabled: true
                        enabled: d.isRow && !!d.it.available
                        cursorShape: Qt.PointingHandCursor
                        // a switch flips; a choice row only picks (the chosen one stays chosen)
                        onClicked: if (d.kind === "switch") Addons.set(d.it.id, !d.it.on); else if (!d.it.on) Addons.set(d.it.id, true)
                    }
                    Rectangle { visible: d.isRow && (hm.containsMouse || (d.kind === "radio" && !!d.it.on))
                                anchors { fill: parent; leftMargin: -10; rightMargin: -6 }
                                color: d.kind === "radio" && d.it.on ? Theme.accentSoft : Theme.alpha(Theme.primary, 0.035) }
                    Rectangle { visible: d.kind === "radio" && !!d.it.on; x: -10; width: 3; height: parent.height - 16
                                anchors.verticalCenter: parent.verticalCenter; color: Theme.accent }
                    Item {
                        visible: d.isRow
                        anchors.fill: parent
                        opacity: d.it.available ? 1 : 0.45
                        Rectangle {
                            id: swatch
                            visible: !!d.it.swatch
                            width: 18; height: 18; radius: Theme.r(9); anchors.verticalCenter: parent.verticalCenter
                            color: d.it.swatch || "transparent"; border.width: 1; border.color: Theme.lineStrong
                        }
                        Column {
                            x: swatch.visible ? 30 : 0
                            width: parent.width - x - (d.kind === "radio" ? useBtn.width + 16 : 64)
                            anchors.verticalCenter: parent.verticalCenter
                            spacing: 2
                            Text { width: parent.width; elide: Text.ElideRight; text: d.it.name || ""
                                   font.family: Theme.ui; font.pixelSize: 14; color: Theme.primary }
                            Text { visible: text.length > 0; width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                                   text: d.it.available ? page.plainDesc(d.it.desc) : qsTr("Needs an app that isn't installed") }
                        }
                        SwitchControl {
                            visible: d.kind === "switch"
                            anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                            checked: !!d.it.on; enabled: !!d.it.available
                            onToggled: Addons.set(d.it.id, !d.it.on)
                        }
                        // one of a big group: "Use" picks it, the chosen one says "In use"
                        PillButton {
                            id: useBtn
                            visible: d.kind === "radio"
                            anchors { right: parent.right; verticalCenter: parent.verticalCenter }
                            text: d.it.on ? qsTr("In use") : qsTr("Use")
                            selected: !!d.it.on; enabled: !!d.it.available
                            onClicked: if (!d.it.on) Addons.set(d.it.id, true)
                        }
                    }

                    // ---- header above a big choice group ----
                    Column {
                        visible: d.kind === "head"
                        anchors { left: parent.left; right: parent.right; verticalCenter: parent.verticalCenter }
                        spacing: 2
                        Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 14; font.weight: Font.DemiBold
                               color: Theme.primary; text: d.kind !== "head" ? "" : page.groupTitle(d.modelData.group, "") }
                        Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                               text: d.kind !== "head" ? "" : page.onIn(d.modelData.group)
                                     ? qsTr("Pick one. Now: %1").arg(page.onIn(d.modelData.group)) : qsTr("Pick one.") }
                    }

                    // ---- a small choice group: title + option buttons ----
                    Item {
                        id: choice
                        visible: d.kind === "choice"
                        width: parent.width
                        readonly property var opts: d.kind === "choice" ? d.modelData.options : []
                        readonly property var labels: page.shortLabels(opts)
                        readonly property var current: opts.find(o => o.on)
                        readonly property real chipsW: {
                            let w = 0
                            for (const l of labels) w += Math.ceil(Math.min(chipFont.advanceWidth(l), 272)) + 1 + 28 + 6
                            return w
                        }
                        readonly property bool stacked: chipsW > width * 0.58
                        height: d.kind !== "choice" ? 0 : stacked ? ctext.height + chips.height + 34 : Math.max(56, ctext.height + 24, chips.height + 24)
                        Column {
                            id: ctext
                            width: choice.stacked ? parent.width : parent.width - chips.width - 24
                            y: choice.stacked ? 12 : (choice.height - height) / 2
                            spacing: 2
                            Text { width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 14; color: Theme.primary
                                   text: choice.opts.length ? page.groupTitle(d.modelData.group, choice.opts[0].name) : "" }
                            Text { visible: text.length > 0; width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted
                                   text: choice.current ? page.plainDesc(choice.current.desc) : qsTr("Pick one.") }
                        }
                        Flow {
                            id: chips
                            width: choice.stacked ? parent.width : Math.min(choice.chipsW, parent.width)
                            x: choice.stacked ? 0 : parent.width - childrenRect.width
                            y: choice.stacked ? ctext.y + ctext.height + 10 : (choice.height - height) / 2
                            spacing: 6
                            Repeater {
                                model: choice.opts.length
                                PillButton {
                                    required property int index
                                    readonly property var o: choice.opts[index]
                                    text: choice.labels[index]; selected: !!o.on; enabled: !!o.available
                                    onClicked: if (!o.on) Addons.set(o.id, true)
                                }
                            }
                        }
                    }

                    Rectangle { visible: d.kind !== "head"; anchors { left: parent.left; right: parent.right; bottom: parent.bottom }
                                height: 1; color: Theme.line; opacity: 0.6 }
                }
                // empty / loading state
                Column {
                    visible: list.count === 0
                    anchors.centerIn: parent; width: parent.width - 40; spacing: 10
                    LineIcon { anchors.horizontalCenter: parent.horizontalCenter; size: 28; color: Theme.muted
                               name: Addons.loading ? "refresh" : Addons.items.length ? "search" : "cube" }
                    Text { width: parent.width; horizontalAlignment: Text.AlignHCenter; wrapMode: Text.Wrap
                           font.family: Theme.ui; font.pixelSize: 13; color: Theme.silver
                           text: Addons.loading ? qsTr("Loading add-ons…") : Addons.items.length ? (search.text ? qsTr("Nothing matches “%1”.").arg(search.text) : qsTr("Nothing here yet."))
                                 : qsTr("No add-ons found.") }
                }
            }
        }
    }
}
