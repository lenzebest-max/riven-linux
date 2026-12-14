// LEGACY (round 1, "Fault" mark): the OLD RIVEN brand generator. It emitted the logo SVGs, the wallpaper SVGs and
// shared/brand.js from one set of geometry. RIVEN's logo is the Leviathan since dev4; its real generator is
// riven-concepts/brand/tools/leviathan/ (leviathan-brand.py etc.), which makes assets/branding/riven-mark*.svg.
// So this script would overwrite the Leviathan copies (brand/logos/riven-mark*.svg, riven-app-icon*.svg) and
// shared/brand.js (kept by hand now), it writes everything into brand/legacy-fault/ instead and refuses any
// other target. Run only to look at the old marks: node brand/tools/build-brand.mjs  (from riven-concepts/)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LEGACY = resolve(ROOT, 'brand', 'legacy-fault');
const out = (p, s) => {
  const f = resolve(LEGACY, p);
  if (!f.startsWith(LEGACY + sep)) throw new Error(`build-brand (legacy): refusing to write outside brand/legacy-fault/: ${p}`);
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s);
};

export const PALETTE = {
  obsidian: '#09090F', graphite: '#171722', violet: '#713BDE', lavender: '#A879FF', silver: '#E8E5F0',
};

// ---------- geometry helpers ----------
const r2 = (n) => Math.round(n * 100) / 100;
const pathOf = (polys) => polys.filter((p) => p.length > 2)
  .map((p) => 'M' + p.map(([x, y]) => `${r2(x)} ${r2(y)}`).join(' L') + ' Z').join(' ');
// parse "x,y x,y ..." into points
const P = (s) => s.trim().split(/\s+/).map((t) => t.split(',').map(Number));

// Sutherland-Hodgman clip of a polygon against half-plane a*x+b*y+c >= 0
function clipHalf(poly, a, b, c) {
  const res = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
    if (dp >= 0) res.push(p);
    if ((dp >= 0) !== (dq >= 0)) {
      const t = dp / (dp - dq);
      res.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return res;
}
const move = (poly, dx, dy) => poly.map(([x, y]) => [x + dx, y + dy]);

// Split polygons along a line through (x0,y0) with direction (ux,uy); gap = slit width,
// slide = how far the lower piece is displaced along the line.
function fault(polys, x0, y0, ux, uy, gap, slide) {
  const len = Math.hypot(ux, uy); ux /= len; uy /= len;
  const nx = uy, ny = -ux; // normal pointing "up" for a line rising left-to-right
  const c = -(nx * x0 + ny * y0);
  const upper = polys.map((p) => clipHalf(p, nx, ny, c - gap / 2));
  const lower = polys.map((p) => move(clipHalf(p, -nx, -ny, -c - gap / 2), ux * slide, uy * slide));
  return [...upper, ...lower];
}

// ---------- the marks (96 x 96 grid) ----------
// Base angular R used by "Fault": stem, chamfered bowl (ORBIT's cut corner lives on as the
// top-right chamfer), parallel diagonal leg.
const R_OUTER = P('18,12 64,12 80,28 80,40 70,50 84,84 66.4,84 54,54 34,54 34,84 18,84');
const R_COUNTER = P('34,27 58,27 64,33 64,35 60,39 34,39');

export const MARKS = {
  fault: {
    name: 'Fault', tag: 'Primary candidate',
    idea: 'An angular R split by one clean diagonal fracture, the lower half slid along the fault. "Riven" means split apart: the name is drawn into the mark. The top-right chamfer carries over ORBIT\'s cut-corner signature.',
    d: pathOf(fault([R_OUTER, R_COUNTER], 8, 71, 80, -33, 4, -1.8)),
    // simplified version for 16-24 px: wider slit, no counter detail loss
    dSmall: pathOf(fault([R_OUTER, P('34,28 58,28 63,33 63,35 59,39 34,39')], 8, 71, 80, -33, 7, -3)),
    evenodd: true,
  },
  prompt: {
    name: 'Prompt', tag: 'Terminal / gaming',
    idea: 'Three separate primitives: a stem, a ">" chevron and a blade. Read left to right it is "|>" (a shell prompt and a play button); together they are an R. Built for the terminal and the Gaming Center.',
    d: pathOf([
      P('16,12 31,12 31,84 16,84'),
      P('37,12 59,12 80,33 59,54 37,54 37,40 53.4,40 60.4,33 53.4,26 37,26'),
      P('51,60 67,60 82,84 66,84'),
    ]),
  },
  facet: {
    name: 'Facet', tag: 'Premium / gem',
    idea: 'A hexagonal gem cut into facets, and the cuts themselves draw the R. From across the room it is a stone; up close the facet lines spell the letter. Very strong as an app icon.',
    d: pathOf([P('48,5 85.2,26.5 85.2,69.5 48,91 10.8,69.5 10.8,26.5')]),
    cut: 'M35 96 V27 H58 L66 35 V41 L59 48 H35 M52 48 L66 92',
    cutWidth: 7,
  },
  vector: {
    name: 'Vector', tag: 'Monoline / technical',
    idea: 'One mitred line traced like an instrument path, left open at the top-left corner: the break in ORBIT\'s ring survives as a break in the R. Works at hairline weight in the terminal, status bars and docs.',
    stroke: 'M24 86 V27 M35 15 H62 L75 28 V39 L63 51 H24 M51 51 L71 86',
    strokeWidth: 9,
  },
  shard: {
    name: 'Shard', tag: 'Speed / forward lean',
    idea: 'A forward-leaning shard with the R cut out of it. The 12° lean adds motion for gaming and launch screens; the R is in the negative space.',
    d: (() => {
      const k = Math.tan(12 * Math.PI / 180);
      const sk = (poly) => poly.map(([x, y]) => [x + (48 - y) * k, y]);
      const tile = sk(P('14,8 82,8 82,88 14,88'));
      const counter = sk(P('34,24 56,24 62,30 62,36 56,42 34,42'));
      const notch = sk(P('34,58 50,58 64,88 34,88'));
      return pathOf([tile, counter, notch]);
    })(),
    evenodd: true,
  },
  gate: {
    name: 'Gate', tag: 'Tile / launcher',
    idea: 'A square tile with ORBIT\'s chamfered corner and an R carved into it, so the logo is its own app tile. Designed first for the dock, launcher button and favicon.',
    d: pathOf([
      P('10,10 72,10 86,24 86,86 10,86'),
      P('32,26 56,26 62,32 62,38 56,44 32,44'),
      P('32,58 50,58 64,86 32,86'),
    ]),
    evenodd: true,
  },
};

// ---------- wordmark (custom letterforms, cap height 24) ----------
const L = {
  R: { w: 19, d: pathOf([P('0,0 13,0 18,5 18,10.5 14.5,14 19,24 13.5,24 9.5,15 5,15 5,24 0,24'), P('5,5 11.5,5 13,6.5 13,9 11.5,10 5,10')]) },
  I: { w: 5, d: pathOf([P('0,0 5,0 5,24 0,24')]) },
  V: { w: 22, d: pathOf([P('0,0 5.6,0 11,17.5 16.4,0 22,0 14,24 8,24')]) },
  E: { w: 18, d: pathOf([P('0,0 18,0 18,5 5,5 5,9.5 15,9.5 15,14.5 5,14.5 5,19 18,19 18,24 0,24')]) },
  N: { w: 20, d: pathOf([P('0,24 0,0 5.5,0 15,14.5 15,0 20,0 20,24 14.5,24 5,9.5 5,24')]) },
};
function word(text, gap) {
  let x = 0; const parts = [];
  for (const ch of text) { const g = L[ch]; parts.push(`<path transform="translate(${r2(x)} 0)" d="${g.d}"/>`); x += g.w + gap; }
  return { svg: parts.join(''), w: x - gap, h: 24 };
}
export const WORDMARK = word('RIVEN', 9);

// ---------- SVG writers ----------
let maskSeq = 0;
function markEl(id, { fill = 'currentColor', small = false, maskId } = {}) {
  const m = MARKS[id];
  if (m.cut) {
    const mid = maskId || `rvcut${++maskSeq}`;
    const w = small ? m.cutWidth + 2.5 : m.cutWidth;
    return `<mask id="${mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="96"><path d="${m.d}" fill="#fff"/><path d="${m.cut}" fill="none" stroke="#000" stroke-width="${w}" stroke-linejoin="miter" stroke-linecap="butt"/></mask><path d="${m.d}" fill="${fill}" mask="url(#${mid})"/>`;
  }
  if (m.stroke) return `<path d="${m.stroke}" fill="none" stroke="${fill}" stroke-width="${m.strokeWidth}" stroke-linejoin="miter" stroke-miterlimit="8" stroke-linecap="square"/>`;
  const d = small && m.dSmall ? m.dSmall : m.d;
  return `<path d="${d}" fill="${fill}"${m.evenodd ? ' fill-rule="evenodd"' : ''}/>`;
}
const svg = (vb, body, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${extra}>${body}</svg>\n`;
const GRAD = `<defs><linearGradient id="rv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${PALETTE.lavender}"/><stop offset=".55" stop-color="${PALETTE.violet}"/></linearGradient></defs>`;

for (const id of Object.keys(MARKS)) {
  out(`brand/logos/variations/riven-${id}-violet.svg`, svg('0 0 96 96', markEl(id, { fill: PALETTE.violet })));
  out(`brand/logos/variations/riven-${id}-silver.svg`, svg('0 0 96 96', markEl(id, { fill: PALETTE.silver })));
  out(`brand/logos/variations/riven-${id}-black.svg`, svg('0 0 96 96', markEl(id, { fill: '#000' })));
  out(`brand/logos/variations/riven-${id}-icon.svg`, svg('0 0 96 96',
    `<rect width="96" height="96" rx="22" fill="${PALETTE.graphite}"/><rect x=".75" y=".75" width="94.5" height="94.5" rx="21.25" fill="none" stroke="#ffffff" stroke-opacity=".07" stroke-width="1.5"/><g transform="translate(19.2 19.2) scale(.6)">${markEl(id, { fill: PALETTE.lavender, small: true })}</g>`));
}

// primary set (Fault)
const P_ID = 'fault';
out('brand/logos/riven-mark.svg', svg('0 0 96 96', markEl(P_ID, { fill: PALETTE.violet })));
out('brand/logos/riven-mark-violet.svg', svg('0 0 96 96', GRAD + markEl(P_ID, { fill: 'url(#rv)' })));
out('brand/logos/riven-mark-mono-white.svg', svg('0 0 96 96', markEl(P_ID, { fill: '#fff' })));
out('brand/logos/riven-mark-mono-black.svg', svg('0 0 96 96', markEl(P_ID, { fill: '#000' })));
out('brand/logos/riven-wordmark.svg', svg(`0 0 ${WORDMARK.w} 24`, `<g fill="${PALETTE.silver}">${WORDMARK.svg}</g>`));
out('brand/logos/riven-wordmark-dark.svg', svg(`0 0 ${WORDMARK.w} 24`, `<g fill="${PALETTE.obsidian}">${WORDMARK.svg}</g>`));
{
  const s = 40 / 96; // mark height 40 next to 24-high wordmark
  const body = `<g transform="scale(${r2(s)})">${markEl(P_ID, { fill: PALETTE.violet })}</g><g transform="translate(54 8)" fill="${PALETTE.silver}">${WORDMARK.svg}</g>`;
  out('brand/logos/riven-lockup-horizontal.svg', svg(`0 0 ${r2(54 + WORDMARK.w)} 40`, body));
  const bodyD = body.replace(`fill="${PALETTE.silver}"`, `fill="${PALETTE.obsidian}"`);
  out('brand/logos/riven-lockup-horizontal-light.svg', svg(`0 0 ${r2(54 + WORDMARK.w)} 40`, bodyD));
  const st = `<g transform="translate(${r2(WORDMARK.w / 2 - 36)} 0) scale(.75)">${markEl(P_ID, { fill: PALETTE.violet })}</g><g transform="translate(0 88)" fill="${PALETTE.silver}">${WORDMARK.svg}</g>`;
  out('brand/logos/riven-lockup-stacked.svg', svg(`0 0 ${WORDMARK.w} 112`, st));
}
out('brand/logos/riven-app-icon.svg', svg('0 0 96 96',
  `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1a2c"/><stop offset="1" stop-color="${PALETTE.obsidian}"/></linearGradient></defs><rect width="96" height="96" rx="22" fill="url(#bg)"/><rect x=".75" y=".75" width="94.5" height="94.5" rx="21.25" fill="none" stroke="${PALETTE.lavender}" stroke-opacity=".18" stroke-width="1.5"/><g transform="translate(17 17) scale(.646)">${markEl(P_ID, { fill: PALETTE.lavender, small: true })}</g>`));
out('brand/logos/riven-app-icon-16.svg', svg('0 0 16 16',
  `<rect width="16" height="16" rx="3.5" fill="${PALETTE.violet}"/><g transform="translate(2 2) scale(.125)">${markEl(P_ID, { fill: '#fff', small: true })}</g>`));
out('brand/logos/riven-terminal-banner.txt', [
  '  ██████╗ ',
  '  ██╔══██╗   R I V E N',
  '  ██████╔╝   linux',
  '  ██╔══██╗',
  '  ██║  ██║',
  '  ╚═╝  ╚═╝',
].join('\n') + '\n');

// ---------- wallpapers (2560 x 1440) ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const GRAIN = (o = 0.05) => `<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 ${o} 0"/></filter>`;
const W = 2560, H = 1440;
const wall = (defs, body, grain = 0.045) => svg(`0 0 ${W} ${H}`,
  `<defs>${defs}${GRAIN(grain)}<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs><rect width="${W}" height="${H}" fill="${PALETTE.obsidian}"/>${body}<rect width="${W}" height="${H}" fill="url(#vig)"/><rect width="${W}" height="${H}" filter="url(#grain)"/>`,
  ' preserveAspectRatio="xMidYMid slice"');

const WALLS = {};
WALLS.flow = {
  name: 'Riven Flow', note: 'Default. Two broad bands of violet energy crossing a black field, with one sharp lavender crest line. Leaves the centre-left calm for windows and the emblem.',
  svg: wall(`<filter id="b1" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="70"/></filter><filter id="b2" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="22"/></filter><filter id="b3"><feGaussianBlur stdDeviation="2.2"/></filter>
    <linearGradient id="fa" x1="0" x2="1"><stop offset="0" stop-color="${PALETTE.violet}" stop-opacity="0"/><stop offset=".45" stop-color="${PALETTE.violet}" stop-opacity=".85"/><stop offset="1" stop-color="#3a1d86" stop-opacity=".5"/></linearGradient>
    <linearGradient id="fb" x1="0" x2="1"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity="0"/><stop offset=".6" stop-color="${PALETTE.lavender}" stop-opacity=".7"/><stop offset="1" stop-color="${PALETTE.lavender}" stop-opacity="0"/></linearGradient>`,
  `<path d="M-200 1250 C 500 1180, 900 700, 1500 760 S 2400 420, 2900 160" stroke="url(#fa)" stroke-width="380" fill="none" filter="url(#b1)" opacity=".75"/>
   <path d="M-100 1420 C 700 1330, 1100 980, 1650 960 S 2350 700, 2800 520" stroke="#2a1366" stroke-width="300" fill="none" filter="url(#b1)" opacity=".9"/>
   <path d="M300 1240 C 900 1150, 1150 820, 1620 830 S 2300 560, 2700 330" stroke="url(#fa)" stroke-width="90" fill="none" filter="url(#b2)" opacity=".8"/>
   <path d="M420 1225 C 960 1130, 1190 845, 1640 850 S 2310 585, 2720 360" stroke="url(#fb)" stroke-width="3" fill="none" filter="url(#b3)"/>
   <path d="M420 1225 C 960 1130, 1190 845, 1640 850 S 2310 585, 2720 360" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`),
};
WALLS.fault = {
  name: 'Fault Line', note: 'One luminous seam at the emblem\'s fault angle, splitting the screen. The most minimal and the most "RIVEN".',
  svg: wall(`<filter id="b1" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="110"/></filter><filter id="b2" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="18"/></filter>
    <linearGradient id="sl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity="0"/><stop offset=".5" stop-color="${PALETTE.lavender}"/><stop offset="1" stop-color="${PALETTE.lavender}" stop-opacity="0"/></linearGradient>
    <linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f0d1c"/><stop offset="1" stop-color="${PALETTE.obsidian}"/></linearGradient>`,
  `<path d="M0 0 H${W} V180 L0 1230 Z" fill="url(#up)"/>
   <path d="M-100 1290 L2660 130" stroke="${PALETTE.violet}" stroke-width="360" filter="url(#b1)" opacity=".55"/>
   <path d="M-100 1290 L2660 130" stroke="${PALETTE.violet}" stroke-width="40" filter="url(#b2)" opacity=".9"/>
   <path d="M-100 1290 L2660 130" stroke="url(#sl)" stroke-width="2.5"/>
   <path d="M-100 1306 L2660 146" stroke="#000" stroke-width="10" opacity=".5"/>`),
};
WALLS.nocturne = {
  name: 'Nocturne', note: 'Almost black, with two soft pools of violet light. The calmest option for long work sessions and OLED screens.',
  svg: wall(`<radialGradient id="o1" cx=".18" cy=".95" r=".55"><stop offset="0" stop-color="${PALETTE.violet}" stop-opacity=".55"/><stop offset=".6" stop-color="#2b1563" stop-opacity=".25"/><stop offset="1" stop-color="${PALETTE.obsidian}" stop-opacity="0"/></radialGradient>
    <radialGradient id="o2" cx=".88" cy=".08" r=".45"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity=".22"/><stop offset="1" stop-color="${PALETTE.obsidian}" stop-opacity="0"/></radialGradient>`,
  `<rect width="${W}" height="${H}" fill="url(#o1)"/><rect width="${W}" height="${H}" fill="url(#o2)"/>`, 0.05),
};
WALLS.silk = {
  name: 'Silk', note: 'A single sheet of fine threads folding through the frame, lit violet from below. Detailed up close, quiet from a distance.',
  svg: (() => {
    let lines = '';
    const N = 70;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const pts = [];
      for (let x = -100; x <= W + 100; x += 80) {
        const u = x / W;
        const y = 300 + t * 760 * (0.42 + 0.58 * Math.abs(Math.sin(u * 2.6 + 0.7))) + 230 * Math.sin(u * 3.1 + t * 0.8) - 180 * u;
        pts.push([x, y]);
      }
      let d = `M${pts[0][0]} ${r2(pts[0][1])}`;
      for (let k = 1; k < pts.length - 1; k++) {
        const mx = (pts[k][0] + pts[k + 1][0]) / 2, my = (pts[k][1] + pts[k + 1][1]) / 2;
        d += ` Q${pts[k][0]} ${r2(pts[k][1])} ${r2(mx)} ${r2(my)}`;
      }
      const op = 0.16 + 0.6 * Math.pow(Math.sin(t * Math.PI), 1.4);
      lines += `<path d="${d}" stroke="url(#sg)" stroke-opacity="${r2(op)}" stroke-width="2.4" fill="none"/>`;
    }
    return wall(`<linearGradient id="sg" x1="0" x2="1"><stop offset="0" stop-color="${PALETTE.violet}" stop-opacity="0"/><stop offset=".35" stop-color="${PALETTE.lavender}"/><stop offset=".8" stop-color="${PALETTE.violet}"/><stop offset="1" stop-color="${PALETTE.violet}" stop-opacity="0"/></linearGradient>
      <radialGradient id="glow" cx=".55" cy=".72" r=".6"><stop offset="0" stop-color="${PALETTE.violet}" stop-opacity=".5"/><stop offset="1" stop-color="${PALETTE.obsidian}" stop-opacity="0"/></radialGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#glow)"/>${lines}`);
  })(),
};
WALLS.prism = {
  name: 'Prism', note: 'Large dark facets catching violet light from one edge, the geometry of the Facet and Fault marks at landscape scale.',
  svg: (() => {
    const rnd = rng(7);
    const cols = 9, rows = 6, pts = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const edge = i === 0 || j === 0 || i === cols || j === rows;
      pts.push([i * W / cols + (edge ? 0 : (rnd() - 0.5) * 220), j * H / rows + (edge ? 0 : (rnd() - 0.5) * 180)]);
    }
    let tris = '';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const a = pts[j * (cols + 1) + i], b = pts[j * (cols + 1) + i + 1], c = pts[(j + 1) * (cols + 1) + i], d = pts[(j + 1) * (cols + 1) + i + 1];
      for (const [p, q, r] of (rnd() > 0.5 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]])) {
        const cx = (p[0] + q[0] + r[0]) / 3, cy = (p[1] + q[1] + r[1]) / 3;
        const light = Math.max(0, 1 - Math.hypot((cx - W * 1.02) / W, (cy - H * 0.95) / H) * 1.25);
        const l = light * light * (0.55 + rnd() * 0.45);
        const col = `rgb(${Math.round(12 + l * 100)},${Math.round(11 + l * 48)},${Math.round(20 + l * 200)})`;
        tris += `<path d="M${r2(p[0])} ${r2(p[1])} L${r2(q[0])} ${r2(q[1])} L${r2(r[0])} ${r2(r[1])} Z" fill="${col}" stroke="${col}" stroke-width="1"/>`;
      }
    }
    return wall(`<linearGradient id="edge" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity=".18"/><stop offset=".5" stop-color="${PALETTE.obsidian}" stop-opacity="0"/></linearGradient>`,
      `${tris}<rect width="${W}" height="${H}" fill="url(#edge)"/>`, 0.04);
  })(),
};
WALLS.veil = {
  name: 'Veil', note: 'Tall soft curtains of violet light drifting down the right side. Built for portrait/ultrawide crops and the login screen.',
  svg: wall(`<filter id="b1" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="90"/></filter><filter id="b2" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2960" height="1840"><feGaussianBlur stdDeviation="10"/></filter>
    <linearGradient id="cv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PALETTE.lavender}" stop-opacity=".0"/><stop offset=".35" stop-color="${PALETTE.lavender}" stop-opacity=".6"/><stop offset="1" stop-color="${PALETTE.violet}" stop-opacity="0"/></linearGradient>`,
  [[1420, 320, 0.38], [1700, 140, 0.6], [1930, 420, 0.3], [2280, 200, 0.5]].map(([x, w, o], i) =>
    `<path d="M${x + i * 40} -100 C ${x + 260} 420, ${x - 300 + i * 50} 860, ${x - 120} 1600" stroke="url(#cv)" stroke-width="${w}" fill="none" filter="url(#b1)" opacity="${o}"/>
     <path d="M${x + 14 + i * 40} -100 C ${x + 270} 420, ${x - 290 + i * 50} 860, ${x - 110} 1600" stroke="url(#cv)" stroke-width="${Math.round(w / 9)}" fill="none" filter="url(#b2)" opacity="${o * 0.9}"/>`).join(''), 0.05),
};
for (const [id, w] of Object.entries(WALLS)) out(`brand/wallpapers/riven-${id}.svg`, w.svg);

// ---------- shared/brand.js for the prototypes ----------
const js = `// Generated by brand/tools/build-brand.mjs - do not edit by hand.
window.RivenBrand = ${JSON.stringify({
  palette: PALETTE,
  marks: Object.fromEntries(Object.entries(MARKS).map(([k, m]) => [k, { name: m.name, tag: m.tag, idea: m.idea, svg: markEl(k, { maskId: '__ID__' }), svgSmall: markEl(k, { small: true, maskId: '__ID__' }) }])),
  wordmark: { w: WORDMARK.w, h: 24, svg: WORDMARK.svg },
  wallpapers: Object.fromEntries(Object.entries(WALLS).map(([k, w]) => [k, { name: w.name, note: w.note, file: `riven-${k}.svg` }])),
}, null, 1)};
(function (B) {
  var seq = 0;
  // RivenBrand.mark('fault', {size: 24, small: false, cls: ''}) -> inline <svg> string (fill = currentColor)
  B.mark = function (id, o) {
    o = o || {}; var m = B.marks[id] || B.marks.fault; var s = o.size || 24;
    var body = (o.small ? m.svgSmall : m.svg).split('__ID__').join('rvm' + (++seq));
    return '<svg class="rv-mark ' + (o.cls || '') + '" viewBox="0 0 96 96" width="' + s + '" height="' + s + '" aria-hidden="true">' + body + '</svg>';
  };
  B.wordmarkSvg = function (h, cls) {
    h = h || 14; var w = Math.round(B.wordmark.w / 24 * h);
    return '<svg class="rv-word ' + (cls || '') + '" viewBox="0 0 ' + B.wordmark.w + ' 24" width="' + w + '" height="' + h + '" fill="currentColor" role="img" aria-label="RIVEN">' + B.wordmark.svg + '</svg>';
  };
})(window.RivenBrand);
`;
out('shared/brand.js', js);
console.log('brand: marks', Object.keys(MARKS).length, 'wallpapers', Object.keys(WALLS).length, 'wordmark width', WORDMARK.w);
