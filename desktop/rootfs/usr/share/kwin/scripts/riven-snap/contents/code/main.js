// RIVEN Snap layouts (B17). Each zone is a KWin shortcut named "RIVEN Snap <zone>"; the RIVEN Shell
// panel (Super+Z) invokes them through kglobalaccel, and a few have keys of their own.
// Zones are fractions of the screen's work area: [x, y, w, h].
const GAP = 8;
const ZONES = {
    "Left Half": [0, 0, 1 / 2, 1], "Right Half": [1 / 2, 0, 1 / 2, 1],
    "Left Third": [0, 0, 1 / 3, 1], "Center Third": [1 / 3, 0, 1 / 3, 1], "Right Third": [2 / 3, 0, 1 / 3, 1],
    "Left Two Thirds": [0, 0, 2 / 3, 1], "Right Two Thirds": [1 / 3, 0, 2 / 3, 1],
    "Top Left": [0, 0, 1 / 2, 1 / 2], "Top Right": [1 / 2, 0, 1 / 2, 1 / 2],
    "Bottom Left": [0, 1 / 2, 1 / 2, 1 / 2], "Bottom Right": [1 / 2, 1 / 2, 1 / 2, 1 / 2],
    "Center": [0.15, 0.1, 0.7, 0.8], "Full": [0, 0, 1, 1],
    "Left Quarter": [0, 0, 1 / 4, 1], "Right Three Quarters": [1 / 4, 0, 3 / 4, 1],
};
// Win+Ctrl+Left/Right switch desktops (as on Windows), so the thirds live in the Super+Z panel only.
const KEYS = { "Center Third": "Meta+Ctrl+Up", "Center": "Meta+Ctrl+Down" };

function place(z) {
    const w = workspace.activeWindow;
    if (!w || !w.normalWindow || !w.resizeable) return;
    const a = workspace.clientArea(KWin.MaximizeArea, w);
    if (w.maximizable) w.setMaximize(false, false);
    const g = GAP / 2;
    w.frameGeometry = {
        x: Math.round(a.x + a.width * z[0] + g), y: Math.round(a.y + a.height * z[1] + g),
        width: Math.round(a.width * z[2] - 2 * g), height: Math.round(a.height * z[3] - 2 * g)
    };
}

for (const name in ZONES) {
    const z = ZONES[name];
    registerShortcut("RIVEN Snap " + name, "RIVEN Snap: " + name, KEYS[name] || "", () => place(z));
}
