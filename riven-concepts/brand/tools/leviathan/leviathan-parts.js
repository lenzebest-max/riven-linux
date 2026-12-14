// A2 Leviathan parts (copied from LG-A/gen.js, A2 only), printed as JSON {body, head, eye} in 512 space.
//   node lev.js            -> regular mark
//   node lev.js small      -> small variant: thicker body/spines, fewer spines, bigger eye (<= 24 px)
const SMALL = process.argv[2] === 'small';
const f = n => { const r = Math.round(n * 100) / 100; return (Object.is(r, -0) ? 0 : r).toString(); };
const P = (p) => `${f(p[0])} ${f(p[1])}`;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = a => Math.hypot(a[0], a[1]);
const norm = a => mul(a, 1 / len(a));

function bez(s, t) { const [p0, p1, p2, p3] = s, m = 1 - t; return [0, 1].map(i => m * m * m * p0[i] + 3 * m * m * t * p1[i] + 3 * m * t * t * p2[i] + t * t * t * p3[i]); }
function bezD(s, t) { const [p0, p1, p2, p3] = s, m = 1 - t; return [0, 1].map(i => 3 * m * m * (p1[i] - p0[i]) + 6 * m * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i])); }
function curve(segs) {
  const n = segs.length;
  const loc = u => { u = Math.min(1, Math.max(0, u)); let i = Math.min(n - 1, Math.floor(u * n)); return [segs[i], u * n - i]; };
  return { at: u => { const [s, t] = loc(u); return bez(s, t); }, d: u => { const [s, t] = loc(u); return bezD(s, t); } };
}
function widthFn(knots) {
  return u => {
    for (let i = 0; i < knots.length - 1; i++) {
      const [a, wa] = knots[i], [b, wb] = knots[i + 1];
      if (u <= b) { const t = Math.max(0, (u - a) / (b - a)); const e = t * t * (3 - 2 * t); return wa + (wb - wa) * e; }
    }
    return knots[knots.length - 1][1];
  };
}
function tube(segs, wf, spikes = [], N = 48) {
  const c = curve(segs);
  const nrm = u => { const d = norm(c.d(u)); return [d[1], -d[0]]; };
  const side = (u, sg) => add(c.at(u), mul(nrm(u), sg * wf(u) / 2));
  const dside = (u, sg) => { const e = 1e-4; const a = Math.max(0, u - e), b = Math.min(1, u + e); return mul(sub(side(b, sg), side(a, sg)), 1 / (b - a)); };
  const tip = (sp) => { const v = sp.u + (sp.sweep || 0); return add(c.at(v), mul(nrm(v), sp.sg * (wf(v) / 2 + sp.h))); };
  function edge(sg, forward) {
    const sp = spikes.filter(s => s.sg === sg);
    let pts = [];
    for (let i = 0; i <= N; i++) pts.push(i / N);
    pts = pts.filter(u => !sp.some(s => u > s.u - s.half - 0.004 && u < s.u + s.half + 0.004));
    sp.forEach(s => pts.push(s.u - s.half, s.u + s.half));
    pts.sort((a, b) => a - b);
    if (!forward) pts.reverse();
    const cmds = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const spk = sp.find(s => Math.abs(Math.min(a, b) - (s.u - s.half)) < 1e-9 && Math.abs(Math.max(a, b) - (s.u + s.half)) < 1e-9);
      if (spk) { cmds.push(`L${P(tip(spk))}L${P(side(b, sg))}`); continue; }
      const D = b - a, p0 = side(a, sg), p3 = side(b, sg);
      const c1 = add(p0, mul(dside(a, sg), D / 3)), c2 = sub(p3, mul(dside(b, sg), D / 3));
      cmds.push(`C${P(c1)} ${P(c2)} ${P(p3)}`);
    }
    return { start: side(pts[0], sg), cmds };
  }
  const L = edge(+1, true), R = edge(-1, false);
  return `M${P(L.start)}${L.cmds.join('')}${wf(1) > 0.5 ? `L${P(R.start)}` : ''}${R.cmds.join('')}Z`;
}
function shape(cmds, map) {
  return cmds.map(c => {
    if (c[0] === 'Z') return 'Z';
    const pts = []; for (let i = 1; i < c.length; i += 2) pts.push(P(map([c[i], c[i + 1]])));
    return c[0] + pts.join(' ');
  }).join('');
}
const frame = (o, d, n, s) => p => add(o, add(mul(d, p[0] * s), mul(n, p[1] * s)));

function head({ horn, hornBase, brow = true, jawSpike = true }) {
  return [
    ['M', -16, -28],
    ['C', -14, -40, horn[0] * 0.55, horn[1] * 0.72, horn[0], horn[1]],
    ['C', horn[0] * 0.5, horn[1] * 0.74, hornBase[0] * 0.3, hornBase[1] * 1.05, hornBase[0], hornBase[1]],
    ...(brow ? [['L', 50, -68], ['L', 64, -40]] : [['C', 40, -42, 52, -40, 64, -38]]),
    ['C', 90, -34, 122, -24, 150, -8],
    ['L', 147, 1],
    ['L', 130, 1], ['L', 125, 18], ['L', 117, 2],
    ['L', 90, 3], ['L', 85, 15], ['L', 79, 4],
    ['L', 40, 8],
    ['L', 86, 29], ['L', 93, 16], ['L', 100, 34],
    ['L', 130, 45],
    ['C', 112, 60, 74, 62, 46, 52],
    ...(jawSpike ? [['L', 30, 66], ['L', 22, 40]] : [['C', 34, 48, 26, 42, 22, 40]]),
    ['C', 14, 36, 6, 30, -16, 28],
    ['Z'],
  ];
}
// small: one fang per jaw, wider mouth gap so the open jaw survives 16 px
function headSmall({ horn, hornBase }) {
  return [
    ['M', -16, -30],
    ['C', -14, -42, horn[0] * 0.55, horn[1] * 0.72, horn[0], horn[1]],
    ['C', horn[0] * 0.5, horn[1] * 0.74, hornBase[0] * 0.3, hornBase[1] * 1.05, hornBase[0], hornBase[1]],
    ['L', 50, -70], ['L', 66, -42],
    ['C', 92, -36, 124, -26, 152, -8],
    ['L', 148, 2],
    ['L', 122, 2], ['L', 114, 20], ['L', 104, 4],
    ['L', 40, 8],
    ['L', 132, 40],
    ['C', 112, 62, 74, 66, 46, 56],
    ['L', 28, 70], ['L', 20, 42],
    ['C', 12, 38, 6, 32, -16, 30],
    ['Z'],
  ];
}
const eyeLocal = [['M', 56, -30], ['L', 92, -24], ['L', 66, -18], ['Z']];
const eyeSmall = [['M', 52, -34], ['L', 96, -25], ['L', 64, -14], ['Z']];

const P0 = [380, 146], d = norm([0.62, 0.78]);
const segs = [
  [P0, sub(P0, mul(d, 64)), [330, 64], [256, 66]],
  [[256, 66], [180, 68], [124, 110], [128, 170]],
  [[128, 170], [132, 230], [200, 250], [264, 268]],
  [[264, 268], [330, 286], [392, 320], [388, 384]],
  [[388, 384], [384, 448], [320, 468], [250, 466]],
  [[250, 466], [180, 464], [130, 440], [112, 392]],
  [[112, 392], [106, 374], [104, 358], [108, 336]],
];
const K = 0.84, fit = p => [256 + K * (p[0] - 256), 256 + K * (p[1] - 262)];
const segsK = segs.map(sg => sg.map(fit));
const W = SMALL ? 1.18 : 1;
const wf0 = widthFn([[0, 60], [0.1, 70], [0.35, 64], [0.6, 48], [0.8, 30], [0.92, 16], [1, 0]]), wf = u => K * W * wf0(u);
let spikes;
if (!SMALL) {
  const sp = (u, sg, h = 40) => ({ u, sg, h: h * K, half: 0.02, sweep: 0.024 });
  spikes = [
    sp(0.12, -1, 34), sp(0.19, -1), sp(0.26, -1), sp(0.33, -1, 30),
    sp(0.58, +1), sp(0.65, +1), sp(0.72, +1, 34), sp(0.79, +1, 26),
    { u: 0.945, sg: -1, h: 24 * K, half: 0.011, sweep: -0.03 },
    { u: 0.945, sg: +1, h: 24 * K, half: 0.011, sweep: -0.03 },
  ];
} else {
  // fewer, broader spines: three per side, base twice as wide
  const sp = (u, sg, h = 40) => ({ u, sg, h: h * K, half: 0.023, sweep: 0.024 });
  spikes = [
    sp(0.12, -1, 34), sp(0.19, -1), sp(0.26, -1), sp(0.33, -1, 30),
    sp(0.58, +1), sp(0.65, +1), sp(0.72, +1, 34), sp(0.79, +1, 26),
    { u: 0.945, sg: -1, h: 26 * K, half: 0.015, sweep: -0.03 },
    { u: 0.945, sg: +1, h: 26 * K, half: 0.015, sweep: -0.03 },
  ];
}
const body = tube(segsK, wf, spikes);
const n = [-d[1], d[0]];
const hm = frame(fit(P0), d, n, 1.08 * K);
const hornArgs = { horn: [-70, -86], hornBase: [24, -44] };
const headD = shape(head(hornArgs), hm);
const eyeD = shape(eyeLocal, hm);
process.stdout.write(JSON.stringify({ body, head: headD, eye: eyeD }));
