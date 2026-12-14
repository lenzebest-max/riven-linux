#version 440
// RIVEN living wallpaper. One procedural shader, five scenes, all tinted by the
// user's accent colour. Driven at a capped frame rate by LivingWallpaper.qml,
// paused while the desktop is covered, rendered at reduced resolution on
// software GL. Scenes: 0 riven · 1 neon city · 2 aurora · 3 dawn/dusk (real
// local time) · 4 tactical grid.

layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;        // seconds
    float scene;       // 0..4
    float aspect;      // width / height
    float intensity;   // 0..1, overall motion/brightness of effects
    float dayPhase;    // 0..1 local time of day (0 = midnight)
    float particles;   // 0 or 1
    float pointerX;    // 0..1, interactive parallax
    float pointerY;
    vec4 accent;
};

const float PI = 3.14159265;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; ++i) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
}
float stars(vec2 uv, float density, float t) {
    vec2 g = uv * density;
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = hash(id);
    if (h < 0.93) return 0.0;
    vec2 o = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
    float d = length(f - o * 0.7);
    float tw = 0.55 + 0.45 * sin(t * (1.0 + h * 3.0) + h * 40.0);
    return (1.0 - smoothstep(0.0, 0.075, d)) * tw * (h - 0.93) * 14.0;
}
float ring(vec2 p, float r, float w) { return 1.0 - smoothstep(0.0, w, abs(length(p) - r)); }
float grain(vec2 uv, float t) { return hash(uv * 900.0 + fract(t * 7.0)) - 0.5; }

vec3 sceneRiven(vec2 uv, vec2 p, float t) {
    vec3 a = accent.rgb;
    vec3 lavender = mix(a, vec3(0.83, 0.81, 1.0), 0.48);
    float wide = smoothstep(0.8, 1.8, aspect);
    float radius = clamp(aspect * 0.78, 0.48, 1.18);
    vec2 center = vec2(mix(0.02, 0.16, wide) * aspect, 0.045);
    vec2 c = (p - center - (vec2(pointerX, 1.0 - pointerY) - 0.5) * 0.035) / radius;
    float d = length(c);
    float cloud = fbm(p * 1.32 + vec2(t * 0.009, -t * 0.006));
    vec3 col = mix(vec3(0.018, 0.017, 0.038), vec3(0.055, 0.050, 0.093), uv.y);
    col += a * (0.10 + cloud * 0.36) * exp(-d * 2.8);
    col += a * 0.18 * smoothstep(0.28, 0.88, cloud) * (1.0 - uv.y);
    if (particles > 0.5) {
        col += stars(p + vec2(t * 0.001, 0.0), 54.0, t * 0.45) * 0.58;
        col += stars(p + 4.0, 108.0, t * 0.4) * 0.26;
    }

    // Tilt the orbital plane before projecting it. The center and gaps drift independently.
    float tilt = 0.22 + 0.045 * sin(t * 0.095);
    vec2 q = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * c;
    q.y /= 0.39 + 0.045 * sin(t * 0.12);
    float dist = length(q);
    float aa = max(0.00065, fwidth(dist));
    float angle = atan(q.y, q.x + 0.000001);
    for (int i = 0; i < 4; ++i) {
        float k = float(i);
        float r = 0.24 + k * 0.168;
        float delta = abs(dist - r);
        float gap = smoothstep(0.02, 0.10, 1.0 - cos(angle - 0.9 - k * 1.6 + t * 0.042));
        float arc = 1.0 - smoothstep(0.0, 0.0013 + aa, delta);
        float phase = t * (0.19 - k * 0.031) + k * 1.7;
        vec2 satellite = vec2(cos(phase), sin(phase)) * r;
        float sd = length(q - satellite);
        col += lavender * arc * gap * (0.36 - k * 0.05);
        col += a * gap * 0.085 * exp(-delta * 52.0);
        col += intensity * (lavender * (1.0 - smoothstep(0.004, 0.011, sd))
                         + a * 0.58 * exp(-sd * 38.0));
    }
    float pulse = 0.94 + 0.06 * sin(t * 0.65);
    col += a * exp(-d * 13.0) * 0.66 * pulse;
    col += vec3(0.93, 0.88, 1.0) * (1.0 - smoothstep(0.006, 0.015, d));
    return col;
}

vec3 sceneNeon(vec2 uv, vec2 p, float t) {
    vec3 a = accent.rgb;
    vec3 magenta = vec3(1.0, 0.16, 0.55), cyan = vec3(0.1, 0.9, 1.0);
    float horizon = 0.42;
    vec3 col = vec3(0.0);
    // Sky glow
    float sky = smoothstep(horizon - 0.02, 1.0, uv.y);
    col += mix(magenta * 0.35, vec3(0.02, 0.0, 0.05), sky) * (1.0 - sky * 0.6);
    col += a * exp(-abs(uv.y - horizon) * 18.0) * 0.5;
    // Skyline silhouettes with lit windows
    float x = uv.x * aspect * 6.0;
    float bid = floor(x);
    float bh = horizon + 0.05 + hash(vec2(bid, 2.0)) * 0.28;
    if (uv.y > horizon && uv.y < bh) {
        col = vec3(0.01, 0.0, 0.02);
        vec2 w = vec2(fract(x) * 8.0, uv.y * 140.0);
        float lit = step(0.78, hash(floor(w) + bid)) * step(0.15, fract(w.x)) * step(0.3, fract(w.y));
        float flicker = step(0.02, fract(sin(dot(floor(w) + bid, vec2(12.9, 78.2)) + floor(t * 0.5)) * 437.5));
        col += mix(cyan, magenta, hash(vec2(bid, 9.0))) * lit * flicker * 0.55;
    }
    // Perspective grid floor
    if (uv.y < horizon) {
        float d = (horizon - uv.y);
        vec2 g = vec2((uv.x - 0.5) * aspect / d, 1.0 / d + t * 1.2);
        vec2 gl = abs(fract(g * vec2(1.6, 0.6)) - 0.5);
        float line = smoothstep(0.03 * (1.0 + d * 6.0), 0.0, min(gl.x, gl.y));
        col = mix(vec3(0.0), mix(magenta, a, 0.5), line * smoothstep(0.0, 0.25, d) * 0.9);
        col += a * exp(-d * 20.0) * 0.4;
    }
    // Rain
    if (particles > 0.5) {
        vec2 r = vec2(uv.x * aspect * 80.0, uv.y * 3.0 + t * 2.6);
        float drop = step(0.985, hash(vec2(floor(r.x), floor(r.y)))) * smoothstep(0.0, 0.6, fract(r.y));
        col += vec3(0.5, 0.7, 1.0) * drop * 0.25;
    }
    return col;
}

vec3 sceneAurora(vec2 uv, vec2 p, float t) {
    vec3 a = accent.rgb;
    vec3 col = mix(vec3(0.0, 0.01, 0.02), vec3(0.0), uv.y);
    col += stars(uv, 120.0, t) * 0.9;
    for (int i = 0; i < 3; ++i) {
        float fi = float(i);
        float y = 0.62 + fi * 0.07 + 0.05 * sin(uv.x * 3.0 + t * 0.08 + fi) + 0.04 * fbm(vec2(uv.x * 2.0 + t * 0.03, fi));
        float band = exp(-pow((uv.y - y) * 9.0, 2.0)) * (0.5 + 0.5 * fbm(vec2(uv.x * 8.0 + t * 0.1, fi * 3.0)));
        float curtain = smoothstep(y + 0.25, y, uv.y) * smoothstep(y - 0.02, y + 0.1, uv.y);
        vec3 c = mix(vec3(0.2, 1.0, 0.7), a, 0.45 + 0.2 * fi);
        col += c * (band * 0.45 + curtain * 0.08) * intensity;
    }
    // Mountains
    float m = 0.18 + 0.08 * fbm(vec2(uv.x * 3.0, 1.0)) + 0.05 * sin(uv.x * 5.0);
    col = mix(col, vec3(0.0), smoothstep(m + 0.003, m, uv.y));
    return col;
}

vec3 sceneDawn(vec2 uv, vec2 p, float t) {
    // dayPhase: 0 midnight, .25 sunrise, .5 noon, .75 sunset.
    float sunH = sin((dayPhase - 0.25) * 2.0 * PI);            // -1..1, >0 above horizon
    float golden = exp(-sunH * sunH * 18.0);                     // near horizon
    vec3 night = vec3(0.0, 0.005, 0.02), day = vec3(0.10, 0.18, 0.32);
    vec3 top = mix(night, day, smoothstep(-0.2, 0.6, sunH));
    vec3 bottom = mix(night * 2.0, vec3(0.9, 0.42, 0.18), golden * 0.85) + day * smoothstep(0.0, 0.8, sunH) * 0.6;
    vec3 col = mix(bottom, top, smoothstep(0.15, 0.95, uv.y));
    col = mix(col, col + accent.rgb * 0.15, 0.5);
    vec2 sun = vec2(0.68 * aspect, 0.22 + sunH * 0.55);
    float sd = length(vec2(p.x + 0.5 * aspect, p.y + 0.5) - sun);
    col += vec3(1.0, 0.75, 0.45) * (smoothstep(0.045, 0.04, sd) + exp(-sd * 9.0) * 0.35) * smoothstep(-0.1, 0.05, sunH);
    col += stars(uv, 110.0, t) * smoothstep(0.1, -0.3, sunH);
    // Drifting fog and three mountain layers
    for (int i = 0; i < 3; ++i) {
        float fi = float(i);
        float h = 0.12 + fi * 0.07 + 0.07 * fbm(vec2(uv.x * (2.0 + fi) + fi * 10.0, fi));
        vec3 mc = mix(vec3(0.0), col * 0.5, 0.25 - fi * 0.08);
        col = mix(col, mc, smoothstep(h + 0.004, h, uv.y));
    }
    float fog = fbm(vec2(uv.x * 3.0 - t * 0.02, uv.y * 6.0)) * smoothstep(0.35, 0.05, uv.y);
    col += vec3(0.6, 0.6, 0.65) * fog * 0.08 * (0.3 + golden);
    return col;
}

vec3 sceneGrid(vec2 uv, vec2 p, float t) {
    vec3 a = accent.rgb;
    vec3 col = vec3(0.0);
    vec2 g = abs(fract(p * 9.0) - 0.5);
    col += vec3(0.12) * smoothstep(0.015, 0.0, min(g.x, g.y)) * 0.35;
    vec2 g2 = abs(fract(p * 1.8) - 0.5);
    col += vec3(0.25) * smoothstep(0.004, 0.0, min(g2.x, g2.y)) * 0.4;
    // Radar sweep centred right of middle
    vec2 c = p - vec2(0.3 * aspect * 0.5, 0.0);
    float r = length(c);
    float ang = atan(c.y, c.x);
    float sweep = mod(ang - t * 0.6, 2.0 * PI);
    col += a * smoothstep(1.2, 0.0, sweep) * smoothstep(0.62, 0.0, r) * 0.18 * intensity;
    col += mix(vec3(0.5), a, 0.5) * (ring(c, 0.2, 0.0015) + ring(c, 0.4, 0.0015) + ring(c, 0.6, 0.0015)) * 0.35;
    // Contacts revealed by the sweep
    for (int i = 0; i < 7; ++i) {
        float fi = float(i);
        vec2 cp = vec2(cos(fi * 2.4 + 1.0), sin(fi * 1.7)) * (0.15 + 0.06 * fi);
        float ca = mod(atan(cp.y, cp.x) - t * 0.6, 2.0 * PI);
        float fade = smoothstep(2.5, 0.0, 2.0 * PI - ca);
        col += a * smoothstep(0.009, 0.0, length(c - cp)) * fade * 1.4;
    }
    // Scan line
    col += a * smoothstep(0.004, 0.0, abs(uv.y - fract(t * 0.05))) * 0.15;
    return col;
}

void main() {
    vec2 uv = qt_TexCoord0;
    uv.y = 1.0 - uv.y;                                  // y up
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    float t = time;
    int s = int(scene + 0.5);
    vec3 col;
    if (s == 1) col = sceneNeon(uv, p, t);
    else if (s == 2) col = sceneAurora(uv, p, t);
    else if (s == 3) col = sceneDawn(uv, p, t);
    else if (s == 4) col = sceneGrid(uv, p, t);
    else col = sceneRiven(uv, p, t);
    // Vignette, film grain, faint scanlines: the underground layer, kept subtle.
    float vig = 1.0 - smoothstep(0.35, 1.25, length(p * vec2(0.9 / max(aspect, 1.0), 1.1)));
    col *= mix(0.55, 1.0, vig);
    col += grain(uv, s == 0 ? 0.0 : t) * 0.012;
    if (s != 0) col *= 0.97 + 0.03 * sin(uv.y * 900.0);
    fragColor = vec4(max(col, 0.0), 1.0) * qt_Opacity;
}
