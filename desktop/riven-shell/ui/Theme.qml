pragma Singleton
import QtQuick
import Riven.Core
import "lineiconnames.js" as LineIconNames

// RIVEN design tokens (themes/riven/tokens.json, DESIGN_SYSTEM.md) plus the
// live user settings that modify them. Every shell surface renders from here.
QtObject {
    // --- colour -------------------------------------------------------------
    readonly property color voidc: "#09090F"
    readonly property color surface: "#171722"
    readonly property color raised: "#1F1F2C"
    readonly property color raised2: "#282838"
    readonly property color graphite: "#2E2D40"
    readonly property color line: Qt.rgba(1, 1, 1, 0.08)
    readonly property color lineStrong: Qt.rgba(1, 1, 1, 0.14)
    readonly property color muted: "#8C89A0"
    readonly property color silver: "#B4B1C4"
    readonly property color primary: "#E8E5F0"
    readonly property color ok: "#4FD1A1"
    readonly property color warn: "#E6C26A"
    readonly property color danger: "#FF6470"
    readonly property color cipher: "#A879FF"
    readonly property color accent: Settings.values.accent || "#713BDE"
    // Royal Violet is for fills; violet text, icons and focus lines use Lavender (5.8:1).
    // Other accents: the same hue lifted to a lightness that stays readable on the dark surfaces.
    readonly property color accentText: Qt.colorEqual(accent, "#713BDE") ? "#A879FF"
        : Qt.hsla(Math.max(0, accent.hslHue), accent.hslSaturation, Math.max(accent.hslLightness, 0.74), 1)
    readonly property color accentSoft: Qt.rgba(accent.r, accent.g, accent.b, 0.16)
    readonly property color accentGlow: Qt.rgba(accent.r, accent.g, accent.b, 0.35)
    // Text/icons on an accent fill.
    readonly property color accentInk: (accent.r * 0.299 + accent.g * 0.587 + accent.b * 0.114) > 0.6 ? "#000000" : "#FFFFFF"
    // panel/popup backdrop (the dark glass base the surfaces tint)
    readonly property color backdrop: "#0E0E16"
    readonly property color backdropDeep: "#0D0D15"
    readonly property color dockBase: "#101019"
    function ink(a) { return alpha(primary, a) }

    // Shared surface and interaction states. Keep custom accents live.
    readonly property color panelEdge: ink(0.13)
    readonly property color hoverFill: ink(0.075)
    readonly property color hoverEdge: ink(0.19)
    readonly property color selectedEdge: alpha(accentText, 0.42)
    readonly property color fieldFill: alpha(voidc, 0.64)
    readonly property color fieldFocus: alpha(accentText, 0.78)
    readonly property color secondaryText: Qt.lighter(muted, 1.13)

    // --- effects ------------------------------------------------------------
    // set by RIVEN Shell when there is no graphics driver (software rendering): effects off automatically
    property bool softwareGL: false
    // set while the battery saver runs (Effects.qml); never saved, so a restart or the charger ends it
    property bool batterySaverActive: false
    readonly property bool performance: !!Settings.values.performanceMode || softwareGL || batterySaverActive
    readonly property bool blur: !!Settings.values.blur && !performance
    readonly property bool shadows: !!Settings.values.shadows && !performance
    readonly property bool motion: !!Settings.values.animations && !Settings.values.reduceMotion
    readonly property real speed: Math.max(0.25, Number(Settings.values.animationSpeed) || 1)
    readonly property real glass: blur ? Math.min(0.95, Math.max(0.35, Number(Settings.values.transparency) || 0.9)) : 0.97
    readonly property bool cryptic: !!Settings.values.crypticDetails

    function glassColor(base) { return Qt.rgba(base.r, base.g, base.b, glass) }
    function alpha(c, a) { return Qt.rgba(c.r, c.g, c.b, a) }
    readonly property var lineIcons: LineIconNames.names     // RIVEN line icon names (image://icon/line/...)

    // --- motion (ms); 0 when motion is off ------------------------------------
    function ms(v) { return motion ? Math.round(v / speed) : 0 }
    readonly property bool fluid: motion && !performance
    function transition(v) { return fluid ? Math.min(300, ms(v)) : 0 }
    readonly property int respond: transition(95)
    readonly property int settle: transition(155)
    readonly property int enterPanel: transition(185)
    readonly property int exitPanel: transition(125)
    readonly property int fast: ms(70)
    readonly property int base: ms(120)
    readonly property int riven: ms(170)
    readonly property int slow: ms(240)
    readonly property int cinematic: ms(700)
    // "riven-out" = cubic-bezier(0.16, 1, 0.3, 1)
    readonly property var rivenCurve: [0.16, 1, 0.3, 1, 1, 1]

    // --- type -----------------------------------------------------------------
    readonly property string display: "Space Grotesk"
    readonly property string ui: "Inter"
    readonly property string mono: "JetBrains Mono"

    // --- shape ----------------------------------------------------------------
    // Square by default (owner's choice); "Rounded corners" in Appearance or the Store's desktop
    // add-ons turns the rounding back on everywhere.
    readonly property bool rounded: !!Settings.values.roundedCorners
    function r(v) { return rounded ? v : 0 }

    // Screen and window sizes are logical pixels, including on mixed-DPI setups.
    function panelWidth(available, preferred) {
        const inset = available < 480 ? 8 : 12
        return Math.max(1, Math.min(preferred, available - 2 * inset))
    }
    function dockClearance(height) {
        return height < 460 ? 64 : 80
    }
    function windowExtent(preferred, available, margin) {
        return available > 0 ? Math.min(preferred, Math.max(1, available - margin)) : preferred
    }
    readonly property int radiusControl: r(8)
    readonly property int radiusCard: r(14)
    readonly property int radiusPanel: r(20)
    readonly property int chamfer: 10

    // RIVEN line icon for an app (desktop id or Wayland app id); "" when RIVEN has none (then the theme icon is used).
    // The table is built once and every answer is remembered (the dock and launcher ask for every icon).
    property var _appLineCache: ({})
    function appLine(id) {
        const s = (id || "").toLowerCase()
        const hit = _appLineCache[s]
        if (hit !== undefined) return hit
        let icon = ""
        for (const [re, name] of _appLineTable) if (re.test(s)) { icon = name; break }
        _appLineCache[s] = icon
        return icon
    }
    readonly property var _appLineTable: [
            [/org\.riven\.(move|migrat)/, "migrate"], [/org\.riven\..*backup/, "backup"], [/org\.riven\..*doctor/, "doctor"],
            [/org\.riven\..*update/, "update"], [/org\.riven\..*driver/, "chip"], [/org\.riven\..*netscope/, "radar"],
            [/org\.riven\..*gaming/, "gaming"], [/org\.riven\..*security/, "security"], [/org\.riven\..*privacy/, "privacy"],
            [/org\.riven\..*(toolkit|tools)/, "key"], [/org\.riven\..*vault/, "lock"], [/org\.riven\..*welcome/, "star"],
            [/dolphin|nautilus|nemo|thunar|\bfiles?\b|pcmanfm/, "folder"],
            [/firefox|librewolf|chromium|chrome|brave|browser|epiphany|falkon/, "browser"],
            [/konsole|terminal|alacritty|kitty|foot|xterm|wezterm|yakuake/, "terminal"],
            [/kwrite|kate|gedit|text|editor|mousepad|notes?\b/, "note"],
            [/org\.riven\.control|systemsettings|settings/, "settings"],
            [/org\.riven\.store|discover|apphub|software|flathub/, "apphub"],
            [/org\.riven\.music|elisa|rhythmbox|spotify|amarok|strawberry|music/, "music"],
            [/org\.riven\.clock|clock|alarm/, "clock"],
            [/org\.kde\.kweather|weather/, "sun"],
            [/steam|lutris|heroic|bottles|games?\b|retroarch|minecraft|prism/, "gaming"],
            [/wireshark|nmap|zenmap/, "radar"],
            [/gwenview|image|photo|loupe|eog|krita|gimp/, "image"],
            [/haruna|vlc|mpv|video|celluloid|totem|kdenlive|obs/, "video"],
            [/code|codium|vscod|zed|neovim|nvim|kdevelop/, "code"],
            [/calendar|merkuro|korganizer/, "calendar"],
            [/kcalc|calculator|qalculate/, "grid"],
            [/monitor|ksysguard|htop|btop|resources/, "monitor"],
            [/virt-manager|virtualbox|gnome-boxes|qemu|\bvm\b/, "vm"],
            [/spectacle|screenshot|camera|kamoso/, "camera"],
            [/thunderbird|mail|kmail|geary|evolution/, "chat"],
            [/keepass|bitwarden|password|kwallet/, "key"],
            [/\bark\b|archive|file-roller/, "archive"],
            [/okular|evince|pdf|document/, "filetext"],
            [/discord|telegram|signal|element|chat|slack/, "chat"],
            [/security/, "security"], [/privacy/, "privacy"]
        ]
}
