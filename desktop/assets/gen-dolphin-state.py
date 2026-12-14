#!/usr/bin/env python3
"""Make the window layout that File Explorer (Dolphin) opens with on a new RIVEN account.

Dolphin keeps its panel layout as a Qt "main window state" (QMainWindow::saveState, base64) in
~/.local/state/dolphinstaterc, [MainWindow] State=. There is no plain setting for "Information panel
on", so this script builds a window with Dolphin 25.04's docks (same object names, areas and order as
DolphinMainWindow::setupDockWidgets) and the main tool bar, shows Places (left) and Information
(right: preview + details of the selected file), hides Folders and Terminal, and prints the state.
riven-app-seed copies desktop/rootfs/usr/share/riven/app-seeds/dolphinstaterc into new accounts.

  QT_QPA_PLATFORM=offscreen python3 desktop/assets/gen-dolphin-state.py > desktop/rootfs/usr/share/riven/app-seeds/dolphinstaterc
  (needs PyQt6; --check restores the printed state into a fresh window and verifies the docks)
"""
import sys

from PyQt6.QtCore import Qt
from PyQt6.QtWidgets import QApplication, QDockWidget, QLabel, QMainWindow, QToolBar

DOCKS = [  # Dolphin 25.04 setupDockWidgets(): creation order and area
    ("infoDock", Qt.DockWidgetArea.RightDockWidgetArea, True),
    ("foldersDock", Qt.DockWidgetArea.LeftDockWidgetArea, False),
    ("terminalDock", Qt.DockWidgetArea.BottomDockWidgetArea, False),
    ("placesDock", Qt.DockWidgetArea.LeftDockWidgetArea, True),
]
WIDTHS = {"placesDock": 200, "infoDock": 290}


def window():
    w = QMainWindow()
    w.resize(1280, 800)
    w.setCentralWidget(QLabel("view"))
    tb = QToolBar("Main Toolbar", w)
    tb.setObjectName("mainToolBar")
    w.addToolBar(Qt.ToolBarArea.TopToolBarArea, tb)
    docks = {}
    for name, area, _ in DOCKS:
        d = QDockWidget(name, w)
        d.setObjectName(name)
        d.setWidget(QLabel(name))
        w.addDockWidget(area, d)
        docks[name] = d
    return w, docks


def main():
    app = QApplication(sys.argv[:1])
    w, docks = window()
    for name, _, visible in DOCKS:
        docks[name].setVisible(visible)
    w.show()
    app.processEvents()
    w.resizeDocks([docks[n] for n in WIDTHS], list(WIDTHS.values()), Qt.Orientation.Horizontal)
    app.processEvents()
    state = bytes(w.saveState().toBase64()).decode()
    if "--check" in sys.argv:
        w2, d2 = window()
        for d in d2.values():   # Dolphin's first run hides Information, Folders and Terminal before restoring
            d.setVisible(d.objectName() == "placesDock")
        w2.show()
        app.processEvents()
        ok = w2.restoreState(w.saveState())
        app.processEvents()
        got = {n: d.isVisible() for n, d in d2.items()}
        want = {n: v for n, _, v in DOCKS}
        print("restore:", ok, got, file=sys.stderr)
        return 0 if ok and got == want else 1
    print("# File Explorer (Dolphin) layout for new accounts: Places on the left, Information (preview and details of")
    print("# the selected file) on the right, Folders and Terminal hidden. Made by desktop/assets/gen-dolphin-state.py;")
    print("# copied to ~/.local/state/dolphinstaterc by riven-app-seed only when the account has none.")
    print("[MainWindow]")
    print(f"State={state}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
