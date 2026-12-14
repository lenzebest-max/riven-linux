// RIVEN logo round 2: 20 original marks (ravens, a creature swoop in the spirit of distro mascots,
// and R monograms). Writes riven-concepts/brand/logos-v2/NN-name.svg and index.html (gallery).
//   node riven-concepts/brand/tools/build-logos-v2.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '..', 'logos-v2');
fs.mkdirSync(out, { recursive: true });

const V = '#713BDE', L = '#A879FF', S = '#E8E5F0', O = '#09090F', G = '#171722';
const defs = `<defs>
  <linearGradient id="gv" gradientUnits="userSpaceOnUse" x1="20" y1="20" x2="180" y2="180"><stop offset="0" stop-color="${L}"/><stop offset="1" stop-color="${V}"/></linearGradient>
  <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B4B1C4"/></linearGradient>
  <radialGradient id="gm" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${L}"/><stop offset="1" stop-color="${V}"/></radialGradient>
</defs>`;
// Bold geometric R (evenodd: the bowl's counter is a hole)
const R = 'M50 30H112C140 30 156 48 156 72C156 92 144 106 126 111L158 170H130L100 113H76V170H50ZM76 52V92H110C123 92 130 84 130 72C130 60 123 52 110 52Z';
const Rpath = (fill, extra = '') => `<path d="${R}" fill="${fill}" fill-rule="evenodd" ${extra}/>`;

const marks = [
  { id: 'raven-dive', name: 'Raven Dive', note: 'A raven diving head-first with both wings swept back like a dart: the mascot idea (like a distro creature), in RIVEN\'s own animal.',
    svg: `<g>
      <polygon points="66,124 50,58 74,26 84,56 102,32 106,66 130,50 118,88 96,106" fill="${L}"/>
      <polygon points="66,124 74,26 84,56 96,106" fill="#ffffff" opacity=".12"/>
      <polygon points="84,130 150,142 184,124 158,116 178,98 140,104 156,84 108,108" fill="${V}"/>
      <polygon points="18,172 38,142 56,134 92,104 132,66 150,40 172,50 162,62 180,76 152,82 118,112 72,150 48,160" fill="url(#gv)"/>
      <polygon points="18,172 38,142 46,152" fill="${S}"/>
      <circle cx="46" cy="146" r="3.4" fill="${S}"/>
    </g>` },
  { id: 'raven-head', name: 'Raven Head', note: 'A raven\'s head in profile with a sharp beak and violet eye. Strong as an app icon.',
    svg: `<g>
      <polygon points="52,152 46,92 68,52 112,38 148,56 194,92 150,100 128,114 116,152 104,168 92,152 80,172 68,152 58,166" fill="url(#gv)"/>
      <polygon points="148,56 194,92 150,100" fill="${S}"/>
      <polyline points="150,100 182,92" stroke="${O}" stroke-width="3" fill="none"/>
      <circle cx="114" cy="78" r="9" fill="${O}"/><circle cx="116" cy="76" r="3.5" fill="${S}"/>
      <polygon points="68,52 112,38 92,70" fill="${L}" opacity=".6"/>
    </g>` },
  { id: 'twin-wings', name: 'Twin Wings', note: 'Two angular wings rising in a V around a diamond: the swooping-creature silhouette, abstracted.',
    svg: `<g>
      <polygon points="100,150 18,62 46,64 26,34 62,46 50,18 100,104" fill="url(#gv)"/>
      <polygon points="100,150 182,62 154,64 174,34 138,46 150,18 100,104" fill="url(#gv)"/>
      <polygon points="100,112 114,138 100,176 86,138" fill="${S}"/>
    </g>` },
  { id: 'raven-moon', name: 'Raven Moon', note: 'A raven perched against a violet moon. Calm, mysterious, very recognisable at any size.',
    svg: `<g>
      <circle cx="100" cy="96" r="76" fill="url(#gm)"/>
      <path d="M40 150 Q100 140 168 152" stroke="${O}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <polygon points="66,146 70,118 84,96 96,86 108,86 116,94 132,92 116,102 120,118 132,140 120,148 102,150 88,148" fill="${O}"/>
      <polygon points="120,118 150,140 132,140" fill="${O}"/>
      <circle cx="105" cy="94" r="2.6" fill="${L}"/>
    </g>` },
  { id: 'fault-r', name: 'Fault (current)', note: 'Today\'s RIVEN mark: the R split by a fault line. Clean and quiet.',
    svg: 'FAULT' },
  { id: 'rune', name: 'Rune', note: 'The old rune ᚱ (raidō, "journey") drawn heavy, with a cut through it. RIVEN = a rift you travel through.',
    svg: `<g fill="none" stroke="url(#gv)" stroke-width="20" stroke-linejoin="miter" stroke-linecap="square">
      <path d="M66 30V172"/><path d="M66 32L132 66L66 100L138 170"/>
    </g><path d="M34 140L170 60" stroke="${O}" stroke-width="7"/>` },
  { id: 'claw-r', name: 'Claw R', note: 'An R torn by three claw marks: "riven" literally means torn apart.',
    svg: `<mask id="claw"><rect width="200" height="200" fill="#fff"/>
      <g stroke="#000" stroke-width="7" stroke-linecap="round"><path d="M40 122L150 40"/><path d="M52 146L166 62"/><path d="M66 170L178 86"/></g></mask>
      <g mask="url(#claw)">${Rpath('url(#gv)')}</g>` },
  { id: 'split-r', name: 'Split R', note: 'The R pulled apart along a diagonal rift, the halves slightly offset.',
    svg: `<clipPath id="ca"><polygon points="0,0 200,0 200,58 0,138"/></clipPath><clipPath id="cb"><polygon points="0,150 200,70 200,200 0,200"/></clipPath>
      <g clip-path="url(#ca)" transform="translate(-4,-3)">${Rpath('url(#gv)')}</g>
      <g clip-path="url(#cb)" transform="translate(5,4)">${Rpath(S)}</g>` },
  { id: 'wing-r', name: 'Wing R', note: 'The leg of the R becomes three flight feathers: letter and raven in one.',
    svg: `<path d="M50 30H112C140 30 156 48 156 72C156 96 138 112 112 112H76V170H50ZM76 52V90H110C123 90 130 82 130 71C130 60 123 52 110 52Z" fill="url(#gv)" fill-rule="evenodd"/>
      <path d="M96 116L132 176L144 168Z" fill="${S}"/><path d="M110 114L158 164L166 152Z" fill="${S}" opacity=".8"/><path d="M124 112L176 140L178 128Z" fill="${S}" opacity=".6"/>` },
  { id: 'shield-r', name: 'Shield R', note: 'An R carved out of a shield: says security and privacy first.',
    svg: `<path d="M100 18L170 42V98C170 142 142 168 100 184C58 168 30 142 30 98V42Z" fill="url(#gv)"/>
      <g transform="translate(46,44) scale(.54)">${Rpath(O)}</g>` },
  { id: 'hex-r', name: 'Hex R', note: 'R inside a hexagon outline: technical, solid, works on stickers and boot screens.',
    svg: `<polygon points="100,16 172,58 172,142 100,184 28,142 28,58" fill="none" stroke="url(#gv)" stroke-width="12" stroke-linejoin="round"/>
      <g transform="translate(46,46) scale(.54)">${Rpath(S)}</g>` },
  { id: 'eclipse', name: 'Eclipse', note: 'A dark sun with a violet corona and a small R: the moment everything goes dark and private.',
    svg: `<circle cx="100" cy="100" r="78" fill="url(#gm)"/><circle cx="112" cy="90" r="70" fill="${O}"/>
      <g transform="translate(78,64) scale(.34)">${Rpath(S)}</g>` },
  { id: 'glitch-r', name: 'Glitch R', note: 'An R sliced into shifted bands: hacker energy, matches the Security toolkit.',
    svg: `<clipPath id="g1"><rect y="0" width="200" height="72"/></clipPath><clipPath id="g2"><rect y="72" width="200" height="30"/></clipPath><clipPath id="g3"><rect y="102" width="200" height="98"/></clipPath>
      <g clip-path="url(#g1)">${Rpath('url(#gv)')}</g><g clip-path="url(#g2)" transform="translate(12,0)">${Rpath(S)}</g><g clip-path="url(#g3)" transform="translate(-6,0)">${Rpath('url(#gv)')}</g>
      <rect x="140" y="80" width="30" height="5" fill="${L}"/><rect x="22" y="118" width="20" height="4" fill="${S}" opacity=".7"/>` },
  { id: 'prism-r', name: 'Prism R', note: 'A faceted crystal R catching light on its planes.',
    svg: `<clipPath id="pr"><path d="${R}" clip-rule="evenodd"/></clipPath>
      <g clip-path="url(#pr)"><rect width="200" height="200" fill="${V}"/>
      <polygon points="40,20 170,20 100,90" fill="${L}"/><polygon points="40,20 100,90 40,180" fill="#8C5CF0"/>
      <polygon points="100,90 170,20 170,120" fill="#5A2CC0"/><polygon points="100,90 170,120 170,190 90,190" fill="${L}" opacity=".7"/>
      <polygon points="40,180 100,90 90,190" fill="${S}" opacity=".35"/></g>` },
  { id: 'feather', name: 'Feather', note: 'A single raven feather, its quill bending into an R. Light and elegant.',
    svg: `<path d="M60 176C66 120 92 60 150 22C158 66 140 120 84 160Z" fill="url(#gv)"/>
      <path d="M58 182C78 130 106 80 146 30" stroke="${S}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M100 98L120 112M90 116L108 132M114 74L134 84" stroke="${O}" stroke-width="4"/>` },
  { id: 'terminal-r', name: 'Prompt R', note: 'An R at a terminal prompt with a blinking cursor: for people who live in the shell.',
    svg: `<rect x="18" y="26" width="164" height="148" rx="26" fill="${G}" stroke="url(#gv)" stroke-width="8"/>
      <path d="M44 70L64 88L44 106" stroke="${L}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <g transform="translate(78,52) scale(.42)">${Rpath(S)}</g><rect x="136" y="112" width="26" height="9" fill="${L}"/>` },
  { id: 'rift-bolt', name: 'Rift Bolt', note: 'A ring broken by a bolt: power and speed, a good fit for Gaming mode.',
    svg: `<mask id="rb"><rect width="200" height="200" fill="#fff"/><polygon points="118,6 64,108 104,108 76,196 146,84 106,84 138,6" fill="#000" transform="translate(-6,0) scale(1.06)"/></mask>
      <circle cx="100" cy="100" r="70" fill="none" stroke="url(#gv)" stroke-width="18" mask="url(#rb)"/>
      <polygon points="118,14 68,106 104,106 80,188 144,88 108,88 136,14" fill="${S}"/>` },
  { id: 'talons', name: 'Talons', note: 'Three raven talons striking together: sharp and a little dangerous.',
    svg: `<g fill="url(#gv)"><path d="M40 40C90 60 112 110 96 172C88 120 68 80 40 40Z"/><path d="M84 26C130 52 146 104 128 170C124 116 108 72 84 26Z"/><path d="M128 20C170 50 178 100 160 158C158 110 148 66 128 20Z"/></g>` },
  { id: 'monoline-r', name: 'Monoline R', note: 'One continuous line drawing an R that ends in an arrow: moving forward, migration, flow.',
    svg: `<path d="M62 172V40H114C140 40 152 58 152 76C152 96 138 110 114 110H62M104 110L150 166" stroke="url(#gv)" stroke-width="16" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <polygon points="166,184 130,170 156,148" fill="${S}"/>` },
  { id: 'raven-r', name: 'Raven R', note: 'The bowl of the R is a raven\'s head with a beak: a monogram that is also the mascot.',
    svg: `<path d="M50 30H118C144 30 160 50 160 74L190 84L156 96C150 104 140 110 128 112L160 170H132L102 114H76V170H50Z" fill="url(#gv)"/>
      <circle cx="122" cy="66" r="9" fill="${O}"/><circle cx="124" cy="64" r="3.2" fill="${S}"/>
      <path d="M160 74L190 84L156 96Z" fill="${S}"/>` },
];

const fault = fs.readFileSync(path.join(here, '..', '..', '..', 'assets', 'branding', 'riven-mark.svg'), 'utf8');
const faultInner = fault.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const faultBox = (fault.match(/viewBox="([^"]+)"/) || [, '0 0 200 200'])[1];

const svgFor = (m) => m.svg === 'FAULT'
  ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${faultBox}">${faultInner}</svg>`
  : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${defs}${m.svg}</svg>`;

marks.forEach((m, i) => fs.writeFileSync(path.join(out, `${String(i + 1).padStart(2, '0')}-${m.id}.svg`), svgFor(m)));

// Gallery: each mark big, as an app icon, at 32 and 16 px, and with the wordmark.
const inline = (m, i, k) => {
  let s = svgFor(m).replace('<svg ', `<svg class="${k}" `);
  const tag = `${i}${k[0]}`;
  s = s.replace(/id="([A-Za-z0-9_-]+)"/g, (_, a) => `id="${a}_${tag}"`).replace(/url\(#([A-Za-z0-9_-]+)\)/g, (_, a) => `url(#${a}_${tag})`);
  return s;
};
const cards = marks.map((m, i) => `
  <article class="card">
    <div class="hero">${inline(m, i, 'big')}</div>
    <div class="row">
      <div class="tile">${inline(m, i, 'tile')}</div>
      <div class="tiny">${inline(m, i, 's32')}${inline(m, i, 's16')}</div>
      <div class="word">${inline(m, i, 'wm')}<span>RIVEN</span></div>
    </div>
    <h2><b>${String(i + 1).padStart(2, '0')}</b> ${m.name}</h2>
    <p>${m.note}</p>
  </article>`).join('');
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>RIVEN Logos</title>
<style>
:root{--bg:#09090F;--surface:#171722;--raised:#1F1F2C;--line:#2E2D40;--fg:#E8E5F0;--muted:#8C89A0;--accent:#A879FF}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 "Space Grotesk","Segoe UI",system-ui,sans-serif;padding:40px 16px}
header{max-width:1240px;margin:0 auto 28px}h1{font-size:34px;margin:0 0 6px;letter-spacing:.02em}header p{color:var(--muted);margin:0;max-width:760px}
main{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:18px}
.hero{background:radial-gradient(circle at 50% 40%,#1c1630,#0c0c14 70%);border-radius:14px;aspect-ratio:1.35;display:grid;place-items:center}
.big{width:62%;height:auto}
.row{display:flex;align-items:center;gap:14px;margin-top:14px}
.tile{width:54px;height:54px;border-radius:14px;background:#1F1F2C;display:grid;place-items:center;border:1px solid var(--line)}
.tile svg{width:38px;height:38px}.tiny{display:flex;align-items:center;gap:8px}.s32{width:32px;height:32px}.s16{width:16px;height:16px}
.word{display:flex;align-items:center;gap:6px;margin-left:auto}.wm{width:26px;height:26px}.word span{font-weight:700;letter-spacing:.32em;font-size:15px}
h2{font-size:17px;margin:14px 0 4px}h2 b{color:var(--accent);font-family:"JetBrains Mono",monospace;font-size:13px;margin-right:6px}
p{margin:0;color:var(--muted);font-size:13px}
@media (prefers-color-scheme: light){:root:not([data-theme="dark"]){--bg:#09090F}}
</style></head><body>
<header><h1>RIVEN logos · round 2</h1><p>Twenty original marks: ravens (RIVEN sounds like raven), a swooping creature in the spirit of a distro mascot, and R monograms. Each one is shown big, as an app icon, at 32 and 16 pixels, and next to the name. Pick a number, or two to combine.</p></header>
<main>${cards}</main></body></html>`);
console.log(`${marks.length} logos -> ${out}`);
