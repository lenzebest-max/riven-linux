.pragma library
// Desktop weather helpers (Ambient.qml): WMO weather codes -> desktop scene and label, and the one
// Open-Meteo URL. The weather app itself is KDE Weather (kweather); the place comes from it
// (Settings.weatherPlace()). Only that place's coordinates are sent (PRIVACY_CHARTER.md §2).

function scene(code, isDay) {
    const night = !isDay
    if (code === 0 || code === 1) return { kind: "clear", night: night, intensity: 0 }
    if (code === 2 || code === 3) return { kind: "cloudy", night: night, intensity: code === 3 ? 1 : 0.5 }
    if (code === 45 || code === 48) return { kind: "fog", night: night, intensity: 0.7 }
    if (code >= 51 && code <= 57) return { kind: "rain", night: night, intensity: code === 55 || code === 57 ? 0.5 : 0.3 }
    if (code >= 61 && code <= 67) return { kind: "rain", night: night, intensity: code === 61 || code === 66 ? 0.55 : code === 63 ? 0.75 : 0.95 }
    if (code >= 71 && code <= 77) return { kind: "snow", night: night, intensity: code === 71 ? 0.4 : code === 73 || code === 77 ? 0.65 : 0.95 }
    if (code >= 80 && code <= 82) return { kind: "rain", night: night, intensity: code === 80 ? 0.6 : code === 81 ? 0.8 : 1 }
    if (code === 85 || code === 86) return { kind: "snow", night: night, intensity: code === 85 ? 0.6 : 0.95 }
    if (code >= 95 && code <= 99) return { kind: "thunder", night: night, intensity: 1 }
    return { kind: "cloudy", night: night, intensity: 0.5 }
}

function describe(code, isDay) {
    const names = {
        0: isDay === false ? "Clear night" : "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
        45: "Fog", 48: "Freezing fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
        56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
        66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
        80: "Showers", 81: "Showers", 82: "Violent showers", 85: "Snow showers", 86: "Heavy snow showers",
        95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail"
    }
    return names[code] || "Cloudy"
}

// Current weather for one place: coordinates and the unit, nothing else.
function apiUrl(lat, lon, unit) {
    return "https://api.open-meteo.com/v1/forecast?latitude=" + Number(lat).toFixed(4) + "&longitude=" + Number(lon).toFixed(4)
        + "&current=weather_code,precipitation,temperature_2m,is_day&temperature_unit=" + (unit === "fahrenheit" ? "fahrenheit" : "celsius")
}

// Same place? (kweather stores float coordinates; a different location differs by far more than this.)
function samePlace(a, b) {
    return !!a && !!b && Math.abs((Number(a.lat) || 0) - (Number(b.lat) || 0)) < 0.001
        && Math.abs((Number(a.lon) || 0) - (Number(b.lon) || 0)) < 0.001
}

// ---- snow on windows (Effects.qml) -----------------------------------------------------------------------
// Where snow can settle: rects are the visible windows bottom to top ({ id, x, y, w, h, fs, mv } in global
// pixels, from the KWin script riven-snowcap), screen is { x, y, width, height }. Returns each top edge on this
// screen with the parts that no higher window covers within `band` px above it, in screen coordinates:
// [{ id, x, y, w, parts: [[from, to], ...] }] (parts relative to the window's left edge). No snow while a
// full-screen window is on this screen, on a window being dragged (mv), or on an edge too close to the top
// of the screen (a maximised window) to hold any.
function snowCaps(rects, screen, band) {
    const out = []
    if (!rects || !screen) return out
    const sx = screen.x, sy = screen.y, sr = screen.x + screen.width, sb = screen.y + screen.height
    for (const r of rects)
        if (r.fs && r.x + r.w / 2 >= sx && r.x + r.w / 2 < sr && r.y + r.h / 2 >= sy && r.y + r.h / 2 < sb) return []
    for (let i = 0; i < rects.length; ++i) {
        const r = rects[i]
        if (r.mv || r.w < 40 || r.y - band < sy || r.y >= sb) continue
        let parts = [[Math.max(r.x, sx), Math.min(r.x + r.w, sr)]]
        for (let j = i + 1; j < rects.length && parts.length; ++j) {
            const o = rects[j]
            if (o.y > r.y + 2 || o.y + o.h < r.y - band) continue     // does not reach the snow above this edge
            const next = []
            for (const p of parts) {
                if (o.x + o.w <= p[0] || o.x >= p[1]) { next.push(p); continue }
                if (o.x > p[0]) next.push([p[0], o.x])
                if (o.x + o.w < p[1]) next.push([o.x + o.w, p[1]])
            }
            parts = next
        }
        parts = parts.filter(p => p[1] - p[0] >= 12)
        if (parts.length)
            out.push({ id: String(r.id), x: r.x - sx, y: r.y - sy, w: r.w, parts: parts.map(p => [p[0] - r.x, p[1] - r.x]) })
    }
    return out
}

// A stable number per window id (the shape of its snow).
function seedOf(id) {
    let h = 7
    const s = String(id)
    for (let i = 0; i < s.length; ++i) h = (h * 31 + s.charCodeAt(i)) % 100003
    return h / 100003 * 6.283
}

// Particle sprites for the desktop weather, drawn white (ImageParticle tints them), as data URLs:
// flake (soft round flake), bokeh (an out-of-focus near flake), streak (rain, pointing right: autoRotation),
// drop (splash droplet).
function sprite(name) {
    const radial = (stops) => '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><radialGradient id="g" cx="32" cy="32" r="32" '
        + 'gradientUnits="userSpaceOnUse">' + stops.map(s => '<stop offset="' + s[0] + '" stop-color="#fff" stop-opacity="' + s[1] + '"/>').join('')
        + '</radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#g)"/></svg>'
    const svg = name === "bokeh" ? radial([[0, 0.62], [0.3, 0.55], [0.6, 0.3], [0.82, 0.1], [1, 0]])
        : name === "drop" ? radial([[0, 1], [0.45, 1], [0.75, 0.45], [1, 0]])
        : name === "streak" ? '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><defs><linearGradient id="g" x1="0" y1="0" x2="64" y2="0" '
            + 'gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff" stop-opacity=".6"/>'
            + '<stop offset="1" stop-color="#fff"/></linearGradient></defs><rect x="2" y="30.6" width="60" height="2.8" rx="1.4" fill="url(#g)"/></svg>'
        : radial([[0, 1], [0.34, 0.96], [0.56, 0.55], [0.78, 0.14], [1, 0]])
    return "data:image/svg+xml;base64," + Qt.btoa(svg)
}
