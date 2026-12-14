// Bundles concepts/riven-os.html (shared engine + riven-os modules) into ONE self-contained
// os-preview/index.html: all CSS and JS inline, fonts/images as data: URIs, no external requests.
// The output has no <!doctype>/<html>/<head>/<body> wrapper (the publisher adds one): it starts
// with <title> and <style>. Run: node os-preview/bundle.mjs   (Node 18+, no dependencies)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');                       // riven-concepts/
const pagePath = path.join(root, 'concepts', 'riven-os.html');
const pageDir = path.dirname(pagePath);
const outPath = path.join(here, 'index.html');

// fonts the preview uses (Theme.qml: Space Grotesk / Inter / JetBrains Mono); other faces in fonts.css are dropped
const KEEP_FONTS = ['Inter', 'Space Grotesk', 'JetBrains Mono'];
const MIME = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };

const read = (p) => fs.readFileSync(p, 'utf8');
const dataUri = (file) => {
  const mime = MIME[path.extname(file).toLowerCase()];
  if (!mime) throw new Error('No MIME type for ' + file);
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
};
const isExternal = (u) => /^(data:|#|[a-z]+:\/\/|\/\/)/i.test(u);

let assetCount = 0;
function inlineCss(file) {
  let css = read(file);
  if (path.basename(file) === 'fonts.css') {
    css = css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => {
      const fam = (rule.match(/font-family:\s*'([^']+)'/) || [])[1];
      return KEEP_FONTS.includes(fam) ? rule : '';
    });
  }
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => {
    if (isExternal(u)) return m;
    const abs = path.resolve(path.dirname(file), u);
    if (!fs.existsSync(abs)) throw new Error(`Missing asset ${u} referenced from ${file}`);
    assetCount++;
    return `url("${dataUri(abs)}")`;
  }).replace(/<\/style/gi, '<\\/style');
}
const inlineJs = (file) => read(file).replace(/<\/script/gi, '<\\/script');

const html = read(pagePath);
const title = (html.match(/<title>([^<]*)<\/title>/) || [, 'RIVEN OS Preview'])[1];

// stylesheets in page order
const cssFiles = [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"/g)].map((m) => path.resolve(pageDir, m[1]));
const style = cssFiles.map((f) => `/* ---- ${path.relative(root, f).replace(/\\/g, '/')} ---- */\n${inlineCss(f)}`).join('\n');

// favicon
const iconHref = (html.match(/<link\s+rel="icon"\s+href="([^"]+)"/) || [])[1];
const favicon = iconHref ? `<link rel="icon" href="${dataUri(path.resolve(pageDir, iconHref))}">` : '';

// wallpapers the engine loads at run time (core.js builds '../brand/wallpapers/<file>'): base.js maps them via RO_ASSETS
const wallDir = path.join(root, 'brand', 'wallpapers');
const assets = {};
for (const f of fs.readdirSync(wallDir).filter((f) => f.endsWith('.svg'))) { assets[f] = dataUri(path.join(wallDir, f)); assetCount++; }
// RIVEN app icons (dock / launcher / search show them for the wrapped apps: launcher-dock.js appIcon)
const appIconDir = path.resolve(root, '..', 'desktop', 'assets', 'app-icons');
for (const f of fs.readdirSync(appIconDir).filter((f) => /^riven-[a-z0-9]+\.svg$/.test(f))) { assets[f] = dataUri(path.join(appIconDir, f)); assetCount++; }

// body markup (without the script tags) and the scripts in page order
const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/) || [])[1];
if (!body) throw new Error('No <body> in ' + pagePath);
const markup = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\n\s*\n+/g, '\n').trim();
const jsFiles = [...body.matchAll(/<script\s+src="([^"]+)"><\/script>/g)].map((m) => path.resolve(pageDir, m[1]));
const scripts = [`<script>window.RO_ASSETS = ${JSON.stringify(assets)};</script>`]
  .concat(jsFiles.map((f) => `<script>/* ---- ${path.relative(root, f).replace(/\\/g, '/')} ---- */\n${inlineJs(f)}\n</script>`));

const out = `<title>${title}</title>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${favicon}
<style>
${style}
</style>
${markup}
${scripts.join('\n')}
`;

// guard: the static markup may not point outside the file (CSS urls are inlined above; JS builds data:/blob: urls only)
const ext = (favicon + markup).match(/\b(?:src|href)\s*=\s*"(?!data:|#)[^"]+"/g) || [];
if (ext.length) throw new Error('External references left in bundle: ' + ext.slice(0, 5).join(', '));
fs.writeFileSync(outPath, out);
console.log(`${path.relative(process.cwd(), outPath)}: ${(out.length / 1024).toFixed(0)} KB, ${cssFiles.length} stylesheets, ${jsFiles.length} scripts, ${assetCount} inlined assets`);
