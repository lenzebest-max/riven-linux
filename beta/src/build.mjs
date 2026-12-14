// Builds the beta launch pages as single self-contained files (fonts, logo and icon inlined, nothing
// loaded from the internet):
//   beta/src/site.html         -> beta/site/index.html
//   beta/src/for-parents.html  -> beta/for-parents.html  (+ beta/for-parents.pdf with --pdf, via Microsoft Edge)
// Run from anywhere:  node beta/src/build.mjs [--pdf]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const SRC = dirname(fileURLToPath(import.meta.url));
const BETA = resolve(SRC, '..');
const BRAND = resolve(BETA, '..', 'assets', 'branding');

const b64 = (f) => readFileSync(join(SRC, 'fonts', f)).toString('base64');
const fontsCss = [
  ['Inter', 'Inter-var.woff2', '100 900'],
  ['Space Grotesk', 'SpaceGrotesk-Medium.woff2', '500'],
  ['Space Grotesk', 'SpaceGrotesk-Bold.woff2', '600 700'],
].map(([family, file, weight]) =>
  `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${b64(file)}) format("woff2");font-weight:${weight};font-style:normal;font-display:swap}`
).join('\n') + '\n/* Fonts: Inter (c) The Inter Project Authors; Space Grotesk (c) The Space Grotesk Project Authors. SIL Open Font License 1.1, see beta/src/fonts/OFL-*.txt */';

const markPath = (file) => {
  const m = readFileSync(join(BRAND, file), 'utf8').match(/<path d="([^"]+)"/);
  if (!m) throw new Error(`no path in ${file}`);
  return m[1];
};
const MARK = markPath('riven-mark.svg');
const MARK_SMALL = markPath('riven-mark-small.svg');
const wordInner = readFileSync(join(BRAND, 'riven-wordmark.svg'), 'utf8').match(/<g[\s\S]*<\/g>/)[0];

const mark = (cls, color = '#713BDE', d = MARK) =>
  `<svg class="${cls}" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><path d="${d}" fill="${color}" fill-rule="evenodd"/></svg>`;
const wordmark = (cls, color = '#E8E5F0') =>
  `<svg class="${cls}" viewBox="0 0 120 24" role="img" aria-label="RIVEN" focusable="false">${wordInner.replace('#E8E5F0', color)}</svg>`;

const favicon = 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#09090F"/><path d="${MARK_SMALL}" fill="#A879FF" fill-rule="evenodd"/></svg>`);

function render(src) {
  let html = readFileSync(join(SRC, src), 'utf8');
  html = html
    .replaceAll('{{FONTS_CSS}}', fontsCss)
    .replaceAll('{{FAVICON}}', favicon)
    .replace(/\{\{MARK:([\w-]+)(?::(#[0-9A-Fa-f]{6}))?\}\}/g, (_, c, col) =>
      mark(c, col || (/^(mark)$/.test(c) ? '#A879FF' : '#713BDE'), c === 'mark' ? MARK_SMALL : MARK))
    .replace(/\{\{WORDMARK:([\w-]+)(?::(#[0-9A-Fa-f]{6}))?\}\}/g, (_, c, col) => wordmark(c, col));
  if (src === 'site.html') {
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1].replaceAll('\r\n', '\n');
    html = html.replace('{{REPORT_HASH}}', createHash('sha256').update(script).digest('base64'));
  }
  const left = html.match(/\{\{[^}]*\}\}/);
  if (left) throw new Error(`${src}: unreplaced ${left[0]}`);
  if (new RegExp(['or', 'bit'].join(''), 'i').test(html)) throw new Error(`${src}: contains the old project name`);
  if (/(src|href)=["']https?:/i.test(html.replace(/<a [^>]*>/g, ''))) throw new Error(`${src}: loads something from the internet`);
  return html;
}

mkdirSync(join(BETA, 'site'), { recursive: true });
const out = [
  ['site.html', join(BETA, 'site', 'index.html')],
  ['for-parents.html', join(BETA, 'for-parents.html')],
];
for (const [src, dst] of out) {
  if (!existsSync(join(SRC, src))) continue;
  const html = render(src);
  writeFileSync(dst, html);
  console.log(`${dst}  ${(html.length / 1024).toFixed(0)} KB`);
}

if (existsSync(join(BETA, 'for-parents.html')) && process.argv.includes('--pdf')) {
  const edge = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].find(existsSync);
  if (!edge) throw new Error('Microsoft Edge not found');
  const pdf = join(BETA, 'for-parents.pdf');
  execFileSync(edge, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`,
    pathToFileURL(join(BETA, 'for-parents.html')).href], { stdio: 'inherit' });
  console.log(`${pdf}  ${(readFileSync(pdf).length / 1024).toFixed(0)} KB`);
}
