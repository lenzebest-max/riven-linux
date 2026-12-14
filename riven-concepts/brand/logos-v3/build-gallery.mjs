// Builds index.html: every round-3 mark inline (white on obsidian, dark on white, sizes, lockups).
import fs from 'node:fs';
const here = new URL('.', import.meta.url);
const files = fs.readdirSync(here).filter(f => f.endsWith('.svg')).sort();
const marks = files.filter(f => !f.includes('lockup'));
const lockups = files.filter(f => f.includes('lockup'));
let uid = 0;
const inl = f => { const n = ++uid; return fs.readFileSync(new URL(f, here), 'utf8').replace(/id="([^"]+)"/g, (m, i) => 'id="' + i + '-' + n + '"').replace(/url\(#([A-Za-z][\w-]*)\)/g, (m, i) => 'url(#' + i + '-' + n + ')').replace(/href="#([^"]+)"/g, (m, i) => 'href="#' + i + '-' + n + '"').replace(/<\?xml[^>]*>/, '').replace(/<svg /, '<svg aria-hidden="true" '); };
const names = { 'A1-wyvern': 'Wyvern', 'A2-leviathan': 'Leviathan', 'A3-riven-skull': 'Riven skull', 'B1-wolf': 'Wolf', 'B2-raven': 'Raven', 'B3-tiger': 'Tiger', 'C1-daemon': 'Daemon', 'C2-rent-crest': 'Torn crest', 'C3-blades': 'Blades' };
const card = f => { const id = f.replace('.svg', ''); const s = inl(f); return `
<article class="card" id="${id}">
  <div class="hero">${s}</div>
  <div class="row"><div class="sz s64">${s}</div><div class="sz s32">${s}</div><div class="sz s16">${s}</div>
  <div class="light"><div class="sz s64">${s}</div><div class="sz s16">${s}</div></div><div class="sz s64 vio">${s}</div></div>
  <h2><span>${id.slice(0, 2)}</span> ${names[id] || id}</h2>
</article>`; };
const html = `<title>RIVEN Logo Round 3</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;600&display=swap">
<style>
/* Layout: a contact sheet of marks, each judged big, tiny and on light. Single dark look (RIVEN's own world). */
:root{--bg:#09090F;--card:#12121B;--line:rgba(255,255,255,.08);--fg:#E8E5F0;--muted:#8C89A0;--violet:#A879FF;color-scheme:dark;
--display:"Space Grotesk",system-ui,sans-serif;--ui:Inter,system-ui,sans-serif}
body{background:var(--bg);color:var(--fg);font-family:var(--ui);padding-block:40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}
header{max-width:1200px;margin:0 auto 28px}
h1{font-family:var(--display);font-weight:700;font-size:clamp(28px,4vw,44px);margin:0 0 8px;letter-spacing:.02em}
header p{color:var(--muted);margin:0;max-width:62ch;line-height:1.5}
.grid{max-width:1200px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--line);padding:20px;display:flex;flex-direction:column;gap:14px;min-width:0}
.hero{color:#fff;aspect-ratio:1;max-width:100%;display:grid;place-items:center}
.hero svg{width:82%;height:82%}
.row{display:flex;align-items:center;gap:14px;flex-wrap:wrap;color:#fff}
.sz svg{display:block}.s64 svg{width:64px;height:64px}.s32 svg{width:32px;height:32px}.s16 svg{width:16px;height:16px}
.light{background:#fff;color:#09090F;display:flex;align-items:center;gap:12px;padding:8px}
.vio{color:var(--violet)}
h2{font-family:var(--display);font-weight:500;font-size:20px;margin:0;display:flex;gap:10px;align-items:baseline}
h2 span{font-size:13px;color:var(--violet);letter-spacing:.12em}
.locks{max-width:1200px;margin:40px auto 0;display:grid;gap:16px}
.locks h3{font-family:var(--display);font-size:22px;margin:0}
.lock{background:var(--card);border:1px solid var(--line);padding:24px;color:#fff;overflow-x:auto}
.lock svg{height:110px;width:auto;max-width:100%}
.lock.l{background:#fff;color:#09090F}
</style>
<header><h1>RIVEN logo round 3</h1><p>Nine fierce marks from three directions: A mythic beasts, B predators, C emblems. Each is shown big, at app-icon sizes (64, 32, 16 px), on white, and in violet. Pick one by its code (for example "A3" or "B1").</p></header>
<main class="grid">${marks.map(card).join('')}</main>
<section class="locks"><h3>With the name</h3>${lockups.map(f => `<div class="lock">${inl(f)}</div><div class="lock l">${inl(f)}</div>`).join('')}</section>`;
fs.writeFileSync(new URL('index.html', here), html);
console.log('marks', marks.length, 'lockups', lockups.length);
