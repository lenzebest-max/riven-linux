// RIVEN "Snow on windows": tells RIVEN Shell where the visible windows are, so the desktop snow can settle
// on their top edges (riven-shell qml/Effects.qml). Sends the normal windows and dialogs on the current
// desktop, bottom to top, as JSON over D-Bus (org.riven.Shell setWindowRects) whenever they change:
// only rectangles and KWin's opaque window id, never titles or apps. Identical lists are not sent again,
// and while a window is dragged or resized at most one update goes out every 100 ms (the last one when
// the drag ends). RIVEN Shell asks for a fresh list after it starts through the shortcut "RIVEN Snowcap Sync".
// "Show desktop" and full-screen apps are handled by the shell itself (it hides the snow then).
// KWin 6.3 scripting API: workspace.stackingOrder / windowList(), windowAdded/windowRemoved/windowActivated,
// currentDesktopChanged, screensChanged, virtualScreenGeometryChanged; per window frameGeometry(Changed),
// stackingOrderChanged, minimizedChanged, hiddenChanged, fullScreenChanged, desktopsChanged,
// interactiveMoveResizeStarted/Finished; callDBus(), registerShortcut().
const STEP_MS = 100;
let last = "", lastAt = 0;

function on(obj, signal, fn) {
    if (obj && obj[signal] && obj[signal].connect) obj[signal].connect(fn);
}

function onCurrentDesktop(w) {
    if (w.onAllDesktops) return true;
    const ds = w.desktops, cur = workspace.currentDesktop;
    if (!ds || !ds.length || !cur) return true;
    for (let i = 0; i < ds.length; ++i) if (ds[i] === cur || (ds[i] && ds[i].id === cur.id)) return true;
    return false;
}

function shown(w, gone) {
    if (!w || w === gone || w.deleted) return false;
    if (!(w.normalWindow || w.dialog) || w.minimized || w.hidden) return false;
    return onCurrentDesktop(w);
}

function snapshot(gone) {
    const list = workspace.stackingOrder || workspace.windowList();     // bottom to top
    const out = [];
    for (let i = 0; i < list.length; ++i) {
        const w = list[i];
        if (!shown(w, gone)) continue;
        const g = w.frameGeometry;
        out.push({ id: String(w.internalId), x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.width), h: Math.round(g.height),
                   fs: !!w.fullScreen, mv: !!(w.move || w.resize) });
    }
    return out;
}

function send(force, gone) {
    const json = JSON.stringify(snapshot(gone));
    if (json === last && !force) return;
    last = json;
    lastAt = Date.now();
    callDBus("org.riven.Shell", "/Shell", "org.riven.Shell", "setWindowRects", json);
}

function changed() { send(false); }

function watch(w) {
    if (!w || !(w.normalWindow || w.dialog)) return;
    // While dragging or resizing: throttled; the drag's end always sends the final place.
    on(w, "frameGeometryChanged", () => {
        if ((w.move || w.resize) && Date.now() - lastAt < STEP_MS) return;
        send(false);
    });
    ["stackingOrderChanged", "minimizedChanged", "fullScreenChanged", "desktopsChanged", "hiddenChanged",
     "interactiveMoveResizeStarted", "interactiveMoveResizeFinished"].forEach(s => on(w, s, changed));
}

workspace.windowList().forEach(watch);
on(workspace, "windowAdded", (w) => { watch(w); send(false); });
on(workspace, "windowRemoved", (w) => send(false, w));
["windowActivated", "currentDesktopChanged", "screensChanged", "virtualScreenGeometryChanged"].forEach(s => on(workspace, s, changed));
registerShortcut("RIVEN Snowcap Sync", "RIVEN: send window positions for snow on windows again", "", () => send(true));
send(true);
