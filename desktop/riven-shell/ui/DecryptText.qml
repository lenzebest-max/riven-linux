import QtQuick
import Riven.UI

// "Decrypt reveal" (DESIGN_SYSTEM.md §6): text resolves from glyph noise to the
// final string. Plays when `text` changes or reveal() is called; instant when
// motion is off or cryptic details are disabled.
Text {
    id: root
    property string target: ""
    property int duration: 420
    property string glyphs: "▓▒░<>/\\|=+*#%01ΣΔΞ"
    property int _frame: 0
    property int _frames: Math.max(1, Math.round(duration / 30))
    text: target

    function reveal() {
        if (!Theme.motion || !Theme.cryptic || target.length === 0) { text = target; return }
        _frame = 0
        timer.restart()
    }
    onTargetChanged: reveal()
    Component.onCompleted: reveal()

    Timer {
        id: timer
        interval: 30
        repeat: true
        onTriggered: {
            root._frame++
            const solved = Math.floor(root.target.length * root._frame / root._frames)
            let s = root.target.substring(0, solved)
            for (let i = solved; i < root.target.length; ++i)
                s += root.target[i] === " " ? " " : root.glyphs[Math.floor(Math.random() * root.glyphs.length)]
            root.text = s
            if (root._frame >= root._frames) { stop(); root.text = root.target }
        }
    }
}
