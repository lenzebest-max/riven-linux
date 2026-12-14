import QtQuick
import QtQuick.Window
import QtQuick.Controls.Basic
import QtMultimedia
import Riven.UI
import Riven.Music.Backend

// RIVEN Music: your ~/Music library, album covers, synced lyrics from .lrc files that scroll with the
// song, shuffle, and MPRIS so the dock's now-playing pill and media keys control it.
Window {
    id: win
    width: Theme.windowExtent(1060, Screen.width, 24)
    height: Theme.windowExtent(680, Screen.height, 96)
    minimumWidth: Math.min(360, Theme.windowExtent(360, Screen.width, 24))
    minimumHeight: Math.min(340, Theme.windowExtent(340, Screen.height, 96))
    visible: true
    title: qsTr("Music")
    color: Theme.voidc
    readonly property bool compact: width < 760
    readonly property int gutter: compact || height < 530 ? 12 : 28
    property bool libraryOpen: true
    property int current: -1
    Row {
        id: tabs
        visible: win.compact
        anchors { horizontalCenter: parent.horizontalCenter; top: parent.top; topMargin: 8 }
        height: 34; spacing: 6
        Repeater {
            model: [qsTr("Library"), qsTr("Now playing")]
            Rectangle {
                required property int index
                required property string modelData
                readonly property bool selected: win.libraryOpen === (index === 0)
                width: Math.min(155, (win.width - 30) / 2); height: 34
                radius: Theme.radiusControl
                color: selected ? Theme.accentSoft : pickTab.containsMouse ? Theme.hoverFill : Theme.surface
                border.width: 1; border.color: selected ? Theme.selectedEdge : Theme.line
                Behavior on color { ColorAnimation { duration: Theme.respond } }
                Text {
                    anchors.centerIn: parent; width: parent.width - 10
                    horizontalAlignment: Text.AlignHCenter; elide: Text.ElideRight
                    text: modelData; font.family: Theme.ui; font.pixelSize: 13
                    color: parent.selected ? Theme.primary : Theme.silver
                }
                MouseArea {
                    id: pickTab; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                    onClicked: { win.libraryOpen = index === 0; shortcuts.forceActiveFocus() }
                }
            }
        }
    }
    property bool shuffle: false
    readonly property var track: current >= 0 && current < Library.tracks.length ? Library.tracks[current] : null
    property var lyrics: []
    readonly property int lyricLine: lineAt(lyrics, player.position)
    readonly property string query: search.text.trim().toLowerCase()

    function lineAt(lines, position) {
        let low = 0, high = lines.length
        while (low < high) {
            const mid = Math.floor((low + high) / 2)
            if (lines[mid].t <= position + 150) low = mid + 1
            else high = mid
        }
        return low - 1
    }

    function nextIndex(count, index, randomize) {
        if (!count) return -1
        if (!randomize || count === 1) return (index + 1) % count
        if (index < 0) return Math.floor(Math.random() * count)
        return (index + 1 + Math.floor(Math.random() * (count - 1))) % count
    }
    readonly property var shown: Library.tracks.map((t, i) => Object.assign({ index: i }, t))
                                 .filter(t => !query || (t.title + " " + t.artist + " " + t.album).toLowerCase().indexOf(query) >= 0)

    function play(i) {
        if (i < 0 || i >= Library.tracks.length) return
        const sameTrack = current === i
        current = i
        if (sameTrack) {
            if (player.mediaStatus === MediaPlayer.EndOfMedia) player.position = 0
        } else {
            player.source = track.url
            lyrics = Library.lyrics(track.path)
            Mpris.setTrack(track.title, track.artist, track.album, track.cover, player.duration)
        }
        player.play()
    }
    function next() {
        play(nextIndex(Library.tracks.length, current, shuffle))
    }
    function previous() {
        if (player.position > 3000) { player.position = 0; return }
        play(current > 0 ? current - 1 : Library.tracks.length - 1)
    }
    function toggle() {
        if (current < 0) play(0)
        else if (player.playbackState === MediaPlayer.PlayingState) player.pause()
        else player.play()
    }
    function fmt(ms) {
        const seconds = Math.max(0, Math.floor(ms / 1000))
        return Math.floor(seconds / 60) + ":" + ("0" + seconds % 60).slice(-2)
    }

    MediaPlayer {
        id: player
        audioOutput: AudioOutput { id: out; volume: 0.8 }
        onMediaStatusChanged: if (mediaStatus === MediaPlayer.EndOfMedia) win.next()
        onPlaybackStateChanged: Mpris.playing = playbackState === MediaPlayer.PlayingState
        onDurationChanged: if (win.track) Mpris.setTrack(win.track.title, win.track.artist, win.track.album, win.track.cover, duration)
    }
    Connections {
        target: Mpris
        function onPlayPauseRequested() { win.toggle() }
        function onNextRequested() { win.next() }
        function onPreviousRequested() { win.previous() }
        function onRaiseRequested() { win.raise(); win.requestActivate() }
    }

    // library
    Rectangle {
        id: side
        visible: !win.compact || win.libraryOpen
        y: win.compact ? 50 : 0
        width: win.compact ? parent.width : Math.min(460, Math.round(parent.width * 0.36))
        height: parent.height - y
        color: Theme.surface
        Column {
            anchors { fill: parent; margins: 18 }
            spacing: 12
            Row {
                spacing: 10
                Text { text: qsTr("Library"); font.family: Theme.display; font.pixelSize: 26; font.weight: Font.Medium; color: Theme.primary }
                Text { anchors.baseline: parent.children[0].baseline; text: Library.scanning ? qsTr("scanning…") : qsTr("%n song(s)", "", Library.tracks.length)
                       font.family: Theme.ui; font.pixelSize: 12; color: Theme.muted }
            }
            Rectangle {
                width: parent.width; height: 38; radius: Theme.radiusControl
                color: Theme.fieldFill; border.width: 1
                border.color: search.activeFocus ? Theme.fieldFocus : Theme.lineStrong
                Behavior on border.color { ColorAnimation { duration: Theme.respond } }
                LineIcon {
                    x: 12; anchors.verticalCenter: parent.verticalCenter
                    name: "search"; size: 15
                    color: search.activeFocus ? Theme.accentText : Theme.secondaryText
                }
                TextInput {
                    id: search
                    clip: true
                    Keys.onEscapePressed: { clear(); shortcuts.forceActiveFocus() }
                    onAccepted: {
                        if (!win.shown.length) return
                        win.play(win.shown[0].index)
                        if (win.compact) win.libraryOpen = false
                        shortcuts.forceActiveFocus()
                    }
                    anchors { fill: parent; leftMargin: 36; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter
                    color: Theme.primary; font.family: Theme.ui; font.pixelSize: 13
                    Text { visible: !search.text; anchors.verticalCenter: parent.verticalCenter; text: qsTr("Search songs, artists, albums"); color: Theme.muted; font: search.font }
                }
            }
            ListView {
                id: list
                width: parent.width; height: parent.height - 100; clip: true; spacing: 2
                model: win.shown
                section.property: "album"
                section.delegate: Text { required property string section; text: section; font.family: Theme.mono; font.pixelSize: 11; font.letterSpacing: 2
                                         color: Theme.accentText; topPadding: 12; bottomPadding: 4; width: list.width; elide: Text.ElideRight }
                delegate: Rectangle {
                    required property var modelData
                    readonly property bool playingTrack: modelData.index === win.current
                    width: list.width; height: 52; radius: Theme.r(10)
                    color: playingTrack ? Theme.accentSoft : tm.containsMouse ? Theme.hoverFill : "transparent"
                    border.width: 1; border.color: playingTrack ? Theme.selectedEdge : "transparent"
                    Behavior on color { ColorAnimation { duration: Theme.respond } }
                    Rectangle {
                        x: 9; anchors.verticalCenter: parent.verticalCenter
                        width: 34; height: 34; radius: Theme.r(6)
                        color: Theme.raised2
                        LineIcon {
                            visible: thumb.status !== Image.Ready
                            name: "music"; size: 16; anchors.centerIn: parent
                            color: playingTrack ? Theme.accentText : Theme.silver
                        }
                        Image {
                            id: thumb
                            anchors.fill: parent
                            asynchronous: true; sourceSize: Qt.size(68, 68)
                            source: modelData.cover || ""
                            fillMode: Image.PreserveAspectCrop; clip: true
                            opacity: status === Image.Ready ? 1 : 0
                            Behavior on opacity { NumberAnimation { duration: Theme.settle } }
                        }
                    }
                    Column { x: 55; spacing: 2; anchors.verticalCenter: parent.verticalCenter; width: parent.width - 67
                        Text { textFormat: Text.PlainText; text: modelData.title; width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 13
                               color: modelData.index === win.current ? Theme.accentText : Theme.primary }
                        Text { visible: !!modelData.artist; textFormat: Text.PlainText; text: modelData.artist; width: parent.width; elide: Text.ElideRight; font.family: Theme.ui; font.pixelSize: 11; color: Theme.secondaryText } }
                    MouseArea { id: tm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: { win.play(modelData.index); if (win.compact) win.libraryOpen = false; shortcuts.forceActiveFocus() } }
                }
                Text {
                    anchors.centerIn: parent
                    visible: !Library.scanning && Library.tracks.length > 0 && list.count === 0
                    text: qsTr("No matching songs")
                    color: Theme.muted; font.family: Theme.ui; font.pixelSize: 13
                }
                Text { visible: !Library.scanning && Library.tracks.length === 0; anchors.centerIn: parent; width: parent.width - 20; wrapMode: Text.Wrap
                       horizontalAlignment: Text.AlignHCenter; font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                       text: qsTr("Put songs in your Music folder (RIVEN Move brings them from your old computer) and they show up here.") }
            }
        }
    }

    // now playing
    Flickable {
        id: playerView
        visible: !win.compact || !win.libraryOpen
        readonly property real startX: win.compact ? 0 : side.width
        width: Math.min(1100, win.width - startX - 2 * win.gutter)
        x: startX + Math.round((win.width - startX - width) / 2)
        y: win.gutter + (win.compact ? 46 : 0)
        height: win.height - y - win.gutter
        contentWidth: width; contentHeight: Math.max(320, height)
        boundsBehavior: Flickable.StopAtBounds
        clip: true
        ScrollBar.vertical: RivenScrollBar { }
        Rectangle {
            id: cover
            width: Math.min(220, Math.round(parent.width * 0.42), Math.round(parent.height * 0.36)); height: width; radius: Theme.r(22); clip: true
            gradient: Gradient { GradientStop { position: 0; color: Theme.accentText } GradientStop { position: 1; color: Theme.accent } }
            Image { id: art; asynchronous: true; anchors.fill: parent; source: win.track ? win.track.cover : ""; fillMode: Image.PreserveAspectCrop; visible: status === Image.Ready }
            RivenMark { anchors.centerIn: parent; width: Math.min(90, cover.width * 0.72); height: width; visible: art.status !== Image.Ready; color: "white"; nodeColor: "white" }
        }
        Column {
            anchors { left: cover.right; leftMargin: win.compact ? 14 : 26; right: parent.right; verticalCenter: cover.verticalCenter }
            spacing: 6
            Text { textFormat: Text.PlainText; text: win.track ? win.track.title : qsTr("Nothing playing"); width: parent.width; elide: Text.ElideRight; font.family: Theme.display; font.pixelSize: playerView.width < 400 ? 20 : 30; color: Theme.primary }
            Text { textFormat: Text.PlainText; text: win.track ? [win.track.artist, win.track.album].filter(x => x).join(" · ") : qsTr("Choose a song in Library"); width: parent.width; elide: Text.ElideRight
                   font.family: Theme.ui; font.pixelSize: 14; color: Theme.silver }
            // bars: animated while playing
            Row {
                visible: cover.height > 114 && parent.width >= 158
                topPadding: 10; spacing: 4; height: 34
                Repeater {
                    model: 18
                    Rectangle {
                        required property int index
                        width: 5; radius: Theme.r(2.5); anchors.bottom: parent.bottom; color: Theme.accentText; opacity: 0.85
                        height: 6
                        SequentialAnimation on height {
                            running: Theme.fluid && playerView.visible && cover.height > 114 && win.visible && win.visibility !== Window.Minimized && player.playbackState === MediaPlayer.PlayingState; loops: Animation.Infinite
                            NumberAnimation { to: 8 + ((index * 7) % 23); duration: 180 + (index * 37) % 160; easing.type: Easing.OutQuad }
                            NumberAnimation { to: 4 + ((index * 5) % 9); duration: 200 + (index * 53) % 180; easing.type: Easing.InQuad }
                        }
                    }
                }
            }
        }
        // seek bar + controls
        Column {
            id: controls
            anchors { top: cover.bottom; topMargin: playerView.height < 400 ? 8 : 24; left: parent.left; right: parent.right }
            spacing: 10
            Item {
                width: parent.width; height: 18
                readonly property real progress: seek.pressed ? seek.fraction
                    : player.duration > 0 ? Math.min(1, Math.max(0, player.position / player.duration)) : 0
                Rectangle {
                    anchors.verticalCenter: parent.verticalCenter
                    width: parent.width; height: 6; radius: 3; color: Theme.raised2
                    Rectangle {
                        width: parent.width * parent.parent.progress
                        height: parent.height; radius: 3; color: Theme.accent
                        Rectangle {
                            visible: seek.containsMouse || seek.pressed
                            anchors { horizontalCenter: parent.right; verticalCenter: parent.verticalCenter }
                            width: 12; height: 12; radius: 6; color: Theme.accentText
                        }
                    }
                }
                MouseArea {
                    id: seek
                    anchors.fill: parent
                    enabled: player.seekable && player.duration > 0
                    hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                    readonly property real fraction: Math.max(0, Math.min(1, mouseX / Math.max(1, width)))
                    property int pressedTrack: -1
                    onPressed: pressedTrack = win.current
                    onReleased: if (pressedTrack === win.current) player.position = Math.round(player.duration * fraction)
                }
            }
            Item {
                width: parent.width; height: 52
                Text { anchors.left: parent.left; text: win.fmt(seek.pressed ? player.duration * seek.fraction : player.position); font.family: Theme.mono; font.pixelSize: 12; color: Theme.muted }
                Text { anchors.right: parent.right; text: win.fmt(player.duration); font.family: Theme.mono; font.pixelSize: 12; color: Theme.muted }
                Row {
                    anchors.centerIn: parent; spacing: playerView.width < 350 ? 6 : 14
                    Repeater {
                        model: [{ k: "shuffle", g: "media-playlist-shuffle" }, { k: "prev", g: "media-skip-backward" }, { k: "play", g: "" }, { k: "next", g: "media-skip-forward" }]
                        Rectangle {
                            required property var modelData
                            width: modelData.k === "play" ? 48 : playerView.width < 350 ? 30 : 40; height: width; radius: width / 2
                            readonly property bool chosen: modelData.k === "shuffle" && win.shuffle
                            color: modelData.k === "play" ? (controlMouse.containsMouse ? Qt.lighter(Theme.accent, 1.1) : Theme.accent)
                                  : chosen ? Theme.accentSoft : controlMouse.containsMouse ? Theme.raised2 : Theme.raised
                            border.width: 1; border.color: chosen ? Theme.selectedEdge : controlMouse.containsMouse ? Theme.hoverEdge : Theme.line
                            scale: Theme.fluid && controlMouse.pressed ? 0.95 : 1
                            Behavior on scale { NumberAnimation { duration: Theme.respond; easing.type: Easing.OutCubic } }
                            Behavior on color { ColorAnimation { duration: Theme.respond } }
                            Glyph { anchors.centerIn: parent; size: 18
                                    name: modelData.k === "play" ? (player.playbackState === MediaPlayer.PlayingState ? "media-playback-pause" : "media-playback-start") : modelData.g }
                            MouseArea { id: controlMouse; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor
                                        onClicked: modelData.k === "play" ? win.toggle() : modelData.k === "next" ? win.next() : modelData.k === "prev" ? win.previous() : (win.shuffle = !win.shuffle) }
                        }
                    }
                }
            }
        }
        // synced lyrics
        Rectangle {
            anchors { top: controls.bottom; topMargin: 14; left: parent.left; right: parent.right; bottom: parent.bottom }
            radius: Theme.r(18); color: Theme.surface
            ListView {
                id: lyr
                anchors { fill: parent; margins: 16 }
                clip: true; spacing: 8; interactive: true
                model: win.lyrics
                currentIndex: win.lyricLine
                highlightRangeMode: ListView.ApplyRange; preferredHighlightBegin: height * 0.35; preferredHighlightEnd: height * 0.45
                highlightMoveDuration: Theme.transition(260)
                delegate: Text {
                    required property var modelData
                    required property int index
                    width: lyr.width; wrapMode: Text.Wrap; horizontalAlignment: Text.AlignHCenter
                    textFormat: Text.PlainText
                    text: modelData.text || "·  ·  ·"
                    font.family: Theme.display; font.pixelSize: index === win.lyricLine ? 24 : 18
                    color: index === win.lyricLine ? Theme.primary : Theme.muted
                    opacity: index === win.lyricLine ? 1 : 0.83
                    Behavior on opacity { NumberAnimation { duration: Theme.settle } }
                    Behavior on color { ColorAnimation { duration: Theme.settle } }
                    Behavior on font.pixelSize { NumberAnimation { duration: Theme.settle } }
                }
            }
            Text { visible: win.lyrics.length === 0; anchors.centerIn: parent; width: parent.width - 40; wrapMode: Text.Wrap; horizontalAlignment: Text.AlignHCenter
                   font.family: Theme.ui; font.pixelSize: 13; color: Theme.muted
                   text: !win.track ? "" : parent.height < 110 ? qsTr("No lyrics for this song.") : qsTr("No lyrics for this song. Put a .lrc file with the same name next to it and the words scroll along.") }
        }
    }

    // keyboard: space play/pause, arrows skip
    Shortcut { sequence: "Ctrl+F"; onActivated: { win.libraryOpen = true; search.forceActiveFocus(); search.selectAll() } }
    Item { id: shortcuts; focus: true
           Keys.onSpacePressed: win.toggle()
           Keys.onRightPressed: win.next()
           Keys.onLeftPressed: win.previous() }
}
