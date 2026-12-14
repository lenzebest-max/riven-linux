/*
 * RIVEN stand-in for Plasma's org.kde.plasma.workspace.dialogs SystemDialog (same API).
 *
 * xdg-desktop-portal-kde builds its dialogs (screenshot, screen sharing, remote desktop, access
 * requests) on this type, which only plasma-workspace ships. RIVEN runs KWin without Plasma
 * (D-016), so the portal's QML failed to load and the portal crashed (SIGSEGV) on the first
 * screenshot request. This module is only on the portal's QML_IMPORT_PATH (systemd drop-in
 * plasma-xdg-desktop-portal-kde.service.d/60-riven-kde.conf), so it never clashes with Plasma.
 */
import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import QtQuick.Templates as T
import org.kde.kirigami as Kirigami

QQC2.ApplicationWindow {
    id: root

    title: mainText
    property string mainText: title
    property string subtitle: ""
    property string iconName: ""
    property list<T.Action> actions
    default property Item mainItem
    readonly property QQC2.DialogButtonBox dialogButtonBox: buttonBox
    property int standardButtons: root.actions.length > 0 ? QQC2.DialogButtonBox.NoButton
                                                          : (QQC2.DialogButtonBox.Ok | QQC2.DialogButtonBox.Cancel)
    property bool acceptable: true
    property int layout: actions.length > 3 ? Qt.Vertical : Qt.Horizontal
    property bool accepted: false

    signal accept()
    signal reject()

    function present() {
        root.show()
        root.raise()
        root.requestActivate()
    }

    flags: Qt.Dialog
    visible: false
    color: Kirigami.Theme.backgroundColor
    width: Math.max(420, body.implicitWidth + 48)
    height: body.implicitHeight + 48
    minimumWidth: 360

    onAccept: { accepted = true; close() }
    onReject: close()
    onVisibleChanged: if (!visible && !accepted) root.reject()

    Binding {
        target: buttonBox.standardButton(QQC2.DialogButtonBox.Ok)
        property: "enabled"
        when: buttonBox.standardButtons & QQC2.DialogButtonBox.Ok
        value: root.acceptable
    }

    ColumnLayout {
        id: body
        anchors.fill: parent
        anchors.margins: 24
        spacing: 16
        focus: true
        Keys.onEnterPressed: tryAccept()
        Keys.onReturnPressed: tryAccept()
        Keys.onEscapePressed: root.reject()
        function tryAccept() {
            const b = buttonBox.standardButton(QQC2.DialogButtonBox.Ok)
            if (b && b.enabled) root.accept()
        }

        RowLayout {
            spacing: 12
            Kirigami.Icon {
                source: root.iconName
                visible: root.iconName.length > 0
                implicitWidth: 40; implicitHeight: 40
            }
            ColumnLayout {
                spacing: 4
                Kirigami.Heading {
                    level: 2
                    text: root.mainText
                    wrapMode: Text.Wrap
                    Layout.fillWidth: true
                }
                QQC2.Label {
                    text: root.subtitle
                    visible: text.length > 0
                    wrapMode: Text.Wrap
                    Layout.fillWidth: true
                }
            }
        }

        Item {
            id: holder
            Layout.fillWidth: true
            Layout.fillHeight: true
            implicitWidth: root.mainItem ? root.mainItem.implicitWidth : 0
            implicitHeight: root.mainItem ? root.mainItem.implicitHeight : 0
            visible: root.mainItem !== null
            Component.onCompleted: if (root.mainItem) { root.mainItem.parent = holder; root.mainItem.anchors.fill = holder }
        }

        RowLayout {
            Layout.alignment: Qt.AlignRight
            spacing: 8
            Repeater {
                model: root.actions
                delegate: QQC2.Button { action: modelData }
            }
            QQC2.DialogButtonBox {
                id: buttonBox
                standardButtons: root.standardButtons
                visible: standardButtons !== QQC2.DialogButtonBox.NoButton
                onAccepted: root.accept()
                onRejected: root.reject()
            }
        }
    }
}
