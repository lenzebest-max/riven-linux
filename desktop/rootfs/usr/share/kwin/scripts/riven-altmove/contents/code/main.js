// RIVEN Alt move: tap Alt on its own and the window under the mouse pointer follows the mouse;
// click to put it down (Esc puts it back where it was). Holding Alt in a key combination
// (Alt+Tab, Alt+F4, ...) does not trigger it: only a lone tap counts. RIVEN Shell registers Alt alone
// as a global shortcut and invokes this one through kglobalaccel.
registerShortcut("RIVEN Move Window Under Pointer", "RIVEN: move the window under the pointer (tap Alt)", "", function () {
    const found = workspace.windowAt(workspace.cursorPos, 1);
    const w = found && found.length ? found[0] : null;
    if (!w || !w.normalWindow || !w.moveable || w.fullScreen) return;
    if (w.maximizeMode !== 0 && w.maximizable) w.setMaximize(false, false);
    workspace.activeWindow = w;
    workspace.slotWindowMove();
});
