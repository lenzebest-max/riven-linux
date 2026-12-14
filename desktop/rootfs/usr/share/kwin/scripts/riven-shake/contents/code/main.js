// RIVEN "Shake to clear" (fun add-on C14): while you drag a window, shake it left and right
// (4 direction changes within 0.7 s) and every other window on that screen and desktop minimises.
// Shake it again and they come back.
const REVERSALS = 4, WINDOW_MS = 700, MIN_STEP = 18;
let cleared = null;      // { by: window, others: [windows we minimised] }

function track(w) {
    if (!w.normalWindow) return;
    let lastX = null, dir = 0, flips = [];
    w.interactiveMoveResizeStarted.connect(() => { lastX = null; dir = 0; flips = []; });
    w.interactiveMoveResizeStepped.connect((g) => {
        if (!w.move) return;
        if (lastX === null) { lastX = g.x; return; }
        const dx = g.x - lastX;
        if (Math.abs(dx) < MIN_STEP) return;
        const d = dx > 0 ? 1 : -1;
        lastX = g.x;
        if (dir !== 0 && d !== dir) {
            const now = Date.now();
            flips = flips.filter(t => now - t < WINDOW_MS);
            flips.push(now);
            if (flips.length >= REVERSALS) { flips = []; shake(w); }
        }
        dir = d;
    });
}

function shake(w) {
    if (cleared && cleared.by === w) {
        cleared.others.forEach(o => { try { o.minimized = false; } catch (e) {} });
        cleared = null;
        workspace.activeWindow = w;
        return;
    }
    const others = workspace.windowList().filter(o => o !== w && o.normalWindow && !o.minimized && o.output === w.output
        && o.desktops.some(d => w.desktops.indexOf(d) >= 0));
    others.forEach(o => { o.minimized = true; });
    cleared = { by: w, others: others };
}

workspace.windowList().forEach(track);
workspace.windowAdded.connect(track);
