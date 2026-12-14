#!/usr/bin/env node
// RIVEN app icon family: one line glyph per wrapped app on a square graphite tile, in the app's colour.
//   node gen-app-icons.mjs <outdir>
// Writes <outdir>/riven-<app>.svg (scalable, 96 grid) and <outdir>/riven-<app>-small.svg (16 grid, heavier
// strokes and fewer details, rendered to the 16/24 px PNGs by generate.sh).
// Glyphs come from the RIVEN line icons (riven-concepts/shared/icons.js) where one fits; the rest are drawn
// here on the same 24 px grid. Original drawings; nothing taken from other icon sets.
// The output is committed in desktop/assets/app-icons/ (the build SDK has no Node); generate.sh regenerates
// from this file when Node is present, and tests/brand/app-icons-test.sh checks the two stay equal.
// SVG features are kept to what Qt's SVG renderer draws: paths, rects, circles, gradients, opacity.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(REPO, 'riven-concepts/shared/icons.js'), 'utf8'), ctx);
const LINE = ctx.window.RivenIcons;

// Each app: colour, glyph (stroked elements), tint (body filled at low opacity), dots (solid fills).
// `small` overrides any of glyph/tint/dots for the 16 px drawing.
const lib = (name) => { if (!LINE[name]) throw new Error(`icons.js has no "${name}"`); return LINE[name]; };
const APPS = {
  notepad: {
    color: '#E8E5F0',
    tint: '<path d="M5 3.5h14v17H5z"/>',
    glyph: lib('note'),
    small: { glyph: '<path d="M5 3.5h14v17H5z"/><path d="M8.5 8.5h7M8.5 12.5h7M8.5 16.5h4"/>' },
  },
  explorer: {
    color: '#F5BB4F',
    tint: '<path d="M3 9.5V18a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9.5z"/>',
    glyph: lib('folder') + '<path d="M3 9.5h18"/>',
  },
  photos: {
    color: '#4FD8D0',
    tint: '<path d="m3.5 16 5-5 4 4 2.5-2.5 5.5 5.5v1.5h-17z"/>',
    glyph: '<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="m3.5 16 5-5 4 4 2.5-2.5 5.5 5.5"/>',
    dots: '<circle cx="15.5" cy="9" r="1.75"/>',
  },
  paint: {
    color: '#FF8A5C',
    tint: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.4-1.9-.5-1.2.3-2.6 1.7-2.6h1.9a3.5 3.5 0 0 0 3.5-3.5C20.5 7.6 16.7 3.5 12 3.5z"/>',
    glyph: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.4-1.9-.5-1.2.3-2.6 1.7-2.6h1.9a3.5 3.5 0 0 0 3.5-3.5C20.5 7.6 16.7 3.5 12 3.5z"/>',
    dots: '<circle cx="7.5" cy="12" r="1.3"/><circle cx="9.5" cy="8" r="1.3"/><circle cx="14.5" cy="8" r="1.3"/>',
    small: { dots: '<circle cx="8" cy="12" r="1.6"/><circle cx="12.5" cy="8" r="1.6"/>' },
  },
  calculator: {
    color: '#9FE070',
    tint: '<rect x="5" y="3" width="14" height="18" rx="1.5"/>',
    glyph: '<rect x="5" y="3" width="14" height="18" rx="1.5"/>',
    dots: '<rect x="8" y="6" width="8" height="3.5" rx=".5"/><circle cx="8.75" cy="13" r="1"/><circle cx="12" cy="13" r="1"/><circle cx="15.25" cy="13" r="1"/><circle cx="8.75" cy="16.75" r="1"/><circle cx="12" cy="16.75" r="1"/><circle cx="15.25" cy="16.75" r="1"/>',
    small: { dots: '<rect x="8" y="6" width="8" height="3.5"/><circle cx="9.25" cy="13.25" r="1.4"/><circle cx="14.75" cy="13.25" r="1.4"/><circle cx="9.25" cy="17.25" r="1.4"/><circle cx="14.75" cy="17.25" r="1.4"/>' },
  },
  snipping: {
    color: '#FF72BC',
    tint: '<circle cx="7" cy="17.5" r="2.75"/><circle cx="17" cy="17.5" r="2.75"/>',
    glyph: '<circle cx="7" cy="17.5" r="2.75"/><circle cx="17" cy="17.5" r="2.75"/><path d="M8.7 15.3 17 3.5M15.3 15.3 7 3.5"/>',
  },
  player: {
    color: '#A879FF',
    tint: '<circle cx="12" cy="12" r="8.75"/>',
    glyph: '<circle cx="12" cy="12" r="8.75"/>',
    dots: '<path d="M10 8.2v7.6a.6.6 0 0 0 .9.5l6-3.8a.6.6 0 0 0 0-1l-6-3.8a.6.6 0 0 0-.9.5z"/>',
  },
  pdf: {
    color: '#FF6470',
    tint: '<path d="M6 3h8l4 4v14H6z"/>',
    glyph: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 9h3"/>',
    dots: '<rect x="3.5" y="12" width="11" height="6.5" rx="1"/>',
    cut: '<path d="M6 15.25h6"/>',
    small: { glyph: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', cut: '' },
  },
  archive: {
    color: '#D9A877',
    tint: '<path d="M5 8.5V19.5h14V8.5z"/>',
    glyph: lib('archive'),
  },
  code: {
    color: '#8B93FF',
    tint: '<rect x="2.5" y="4" width="19" height="16" rx="1.5"/>',
    glyph: '<rect x="2.5" y="4" width="19" height="16" rx="1.5"/><path d="m9 9.5-3 2.5 3 2.5M15 9.5l3 2.5-3 2.5M13 8.5l-2 7"/>',
    small: { glyph: lib('code') , tint: '' },
  },
  camera: {
    color: '#DA7CFF',
    tint: '<path d="M3.5 7.5h4l1.5-2.5h6l1.5 2.5h4v12h-17z"/>',
    glyph: lib('camera'),
    dots: '<circle cx="12" cy="13" r="1.25"/>',
    small: { dots: '' },
  },
  phone: {
    color: '#5ED69A',
    tint: '<rect x="4.5" y="3" width="9.5" height="18" rx="1.75"/>',
    glyph: '<rect x="4.5" y="3" width="9.5" height="18" rx="1.75"/><path d="M8 6h2.5M17 9a4.2 4.2 0 0 1 0 6M19.5 6.5a7.8 7.8 0 0 1 0 11"/>',
    small: { glyph: '<rect x="4.5" y="3" width="9.5" height="18" rx="1.75"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/>' },
  },
  remote: {
    color: '#5CBAF5',
    tint: '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/>',
    glyph: '<rect x="2.5" y="4" width="19" height="13" rx="1.5"/><path d="M8.5 20.5h7M12 17v3.5M8 10.5h7.5M12.5 7.5l3 3-3 3"/>',
  },
  disks: {
    color: '#B4B1C4',
    tint: '<rect x="3.5" y="4.5" width="17" height="6.5" rx="1"/><rect x="3.5" y="13" width="17" height="6.5" rx="1"/>',
    glyph: '<rect x="3.5" y="4.5" width="17" height="6.5" rx="1"/><rect x="3.5" y="13" width="17" height="6.5" rx="1"/><path d="M7 7.75h5M7 16.25h5"/>',
    dots: '<circle cx="16.75" cy="7.75" r="1.1"/><circle cx="16.75" cy="16.25" r="1.1"/>',
    small: { glyph: '<rect x="3.5" y="4.5" width="17" height="6.5" rx="1"/><rect x="3.5" y="13" width="17" height="6.5" rx="1"/>', dots: '<circle cx="16.25" cy="7.75" r="1.3"/><circle cx="16.25" cy="16.25" r="1.3"/>' },
  },
  diskusage: {
    color: '#E6DC63',
    tint: '<circle cx="12" cy="12" r="8.5"/>',
    glyph: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.5M12 12l6 6"/>',
    dots: '<path d="M12 3.5A8.5 8.5 0 0 1 18 18l-6-6z"/>',
  },
  charmap: {
    color: '#7AA7FF',
    tint: '',
    glyph: '<path d="M4.5 20H9v-2.6a6.6 6.6 0 1 1 6 0V20h4.5"/>',
  },
  cyberlab: {   // RIVEN Cyber Lab (own app, not a wrapper): a shield with a terminal prompt
    color: '#4FE0B0',
    tint: '<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/>',
    glyph: '<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="m8.5 9.5 2.75 2.5-2.75 2.5M13 15h3"/>',
    small: { glyph: '<path d="M12 3 19.5 6v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6z"/><path d="m9 9.5 2.75 2.5L9 14.5"/>' },
  },
  // Classic games (KDE games under familiar names; Gaming Center "Classic games")
  solitaire: {
    color: '#FF7A8A',
    tint: '<rect x="9.5" y="3.5" width="11" height="15" rx="1.5"/>',
    glyph: '<rect x="9.5" y="3.5" width="11" height="15" rx="1.5"/><path d="M9.5 5.5H5A1.5 1.5 0 0 0 3.5 7v12A1.5 1.5 0 0 0 5 20.5h8a1.5 1.5 0 0 0 1.5-1.5v-.5"/>',
    dots: '<path d="M15 14.2c-2.6-1.6-3.6-2.9-3.6-4.1a1.85 1.85 0 0 1 3.6-.6 1.85 1.85 0 0 1 3.6.6c0 1.2-1 2.5-3.6 4.1z"/>',
  },
  minesweeper: {
    color: '#7FD3FF',
    tint: '<circle cx="12" cy="12" r="5.5"/>',
    glyph: '<circle cx="12" cy="12" r="5.5"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18"/>',
    dots: '<circle cx="10.2" cy="10.2" r="1.3"/>',
    small: { glyph: '<circle cx="12" cy="12" r="5.5"/><path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5"/>', dots: '' },
  },
  mahjong: {
    color: '#63E0B0',
    tint: '<rect x="4.5" y="5.5" width="12" height="15" rx="1.5"/>',
    glyph: '<rect x="4.5" y="5.5" width="12" height="15" rx="1.5"/><path d="M8 5.5V5a1.5 1.5 0 0 1 1.5-1.5H18A1.5 1.5 0 0 1 19.5 5v12a1.5 1.5 0 0 1-1.5 1.5h-1.5"/><circle cx="10.5" cy="13" r="3.25"/>',
    dots: '<circle cx="10.5" cy="13" r="1.1"/>',
    small: { dots: '' },
  },
  sudoku: {
    color: '#B79CFF',
    tint: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/>',
    glyph: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17"/>',
    dots: '<rect x="10.4" y="10.4" width="3.2" height="3.2"/><rect x="4.75" y="16.05" width="3.2" height="3.2"/><rect x="16.05" y="4.75" width="3.2" height="3.2"/>',
    small: { dots: '' },
  },
  reversi: {
    color: '#C6E86A',
    tint: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/>',
    glyph: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><circle cx="15.5" cy="8.5" r="2.6"/><circle cx="8.5" cy="15.5" r="2.6"/>',
    dots: '<circle cx="8.5" cy="8.5" r="2.6"/><circle cx="15.5" cy="15.5" r="2.6"/>',
    small: {
      tint: '',
      glyph: '<circle cx="16.5" cy="7.5" r="2.7"/><circle cx="7.5" cy="16.5" r="2.7"/>',
      dots: '<circle cx="7.5" cy="7.5" r="3.6"/><circle cx="16.5" cy="16.5" r="3.6"/>',
    },
  },
  breakout: {
    color: '#FF9F43',
    tint: '',
    glyph: '',
    dots: '<rect x="3.5" y="4" width="5" height="2.75" rx=".5"/><rect x="9.5" y="4" width="5" height="2.75" rx=".5"/><rect x="15.5" y="4" width="5" height="2.75" rx=".5"/><rect x="3.5" y="8.5" width="5" height="2.75" rx=".5" fill-opacity=".45"/><rect x="15.5" y="8.5" width="5" height="2.75" rx=".5" fill-opacity=".45"/><circle cx="14" cy="13.6" r="1.7"/><rect x="5.5" y="18.5" width="9" height="2" rx=".5"/>',
    small: {
      glyph: '',
      dots: '<rect x="3.5" y="4" width="7.75" height="3.75"/><rect x="12.75" y="4" width="7.75" height="3.75"/><circle cx="14" cy="12.75" r="2.3"/><rect x="5" y="17.5" width="10" height="3"/>',
    },
  },
  blocks: {
    color: '#FFD25C',
    tint: '',
    glyph: '<rect x="3.5" y="3.5" width="5.25" height="5.25" rx=".6"/><rect x="9.375" y="3.5" width="5.25" height="5.25" rx=".6"/><rect x="9.375" y="9.375" width="5.25" height="5.25" rx=".6"/>',
    dots: '<rect x="15.25" y="9.375" width="5.25" height="5.25" rx=".6"/><rect x="3.5" y="15.25" width="5.25" height="5.25" rx=".6"/><rect x="15.25" y="15.25" width="5.25" height="5.25" rx=".6"/>',
    small: {
      glyph: '',
      dots: '<rect x="3" y="3" width="5.6" height="5.6"/><rect x="9.2" y="3" width="5.6" height="5.6"/><rect x="9.2" y="9.2" width="5.6" height="5.6"/><rect x="15.4" y="9.2" width="5.6" height="5.6"/><rect x="3" y="15.4" width="5.6" height="5.6"/><rect x="15.4" y="15.4" width="5.6" height="5.6"/>',
    },
  },
  snake: {
    color: '#6BE07A',
    tint: '',
    glyph: '<path d="M4.5 6.5h11a3 3 0 0 1 0 6h-7a3 3 0 0 0 0 6H16"/>',
    dots: '<circle cx="17.75" cy="18.5" r="2.1"/><circle cx="20" cy="5" r="1.3"/>',
    small: { dots: '<circle cx="17.75" cy="18.5" r="2.6"/><circle cx="20" cy="4.5" r="1.8"/>' },
  },
  chess: {
    color: '#E0CDA3',
    tint: '<path d="M8 20.5c.2-2.6 1.4-4.4 3.6-6.1l-2.6.5-1.8 1.6-1.7-1.7c.3-3.5 2.5-6.7 5.5-8.1L11 4.3l2.4 1.5c3.8.6 6 3.5 6 8v6.7z"/>',
    glyph: '<path d="M6.5 20.5h13M8 20.5c.2-2.6 1.4-4.4 3.6-6.1l-2.6.5-1.8 1.6-1.7-1.7c.3-3.5 2.5-6.7 5.5-8.1L11 4.3l2.4 1.5c3.8.6 6 3.5 6 8v6.7"/>',
    dots: '<circle cx="13.4" cy="9.4" r=".95"/>',
    small: { dots: '' },
  },
  fourinrow: {
    color: '#5C9DFF',
    tint: '<rect x="3" y="4" width="18" height="13.5" rx="1.5"/>',
    glyph: '<rect x="3" y="4" width="18" height="13.5" rx="1.5"/><path d="M5.5 17.5v3M18.5 17.5v3"/>',
    dots: '<circle cx="6.5" cy="13.25" r="1.6"/><circle cx="10.17" cy="13.25" r="1.6"/><circle cx="13.83" cy="13.25" r="1.6"/><circle cx="17.5" cy="13.25" r="1.6" fill-opacity=".45"/><circle cx="10.17" cy="8.25" r="1.6" fill-opacity=".45"/><circle cx="13.83" cy="8.25" r="1.6"/>',
    small: {
      glyph: '<rect x="3" y="4" width="18" height="13.5" rx="1.5"/><path d="M5.5 17.5v3M18.5 17.5v3"/>',
      dots: '<circle cx="7.5" cy="12.75" r="2"/><circle cx="12" cy="12.75" r="2"/><circle cx="16.5" cy="12.75" r="2"/><circle cx="16.5" cy="8.25" r="2"/>',
    },
  },
};

const TILE_TOP = '#1C1C29', TILE_BOTTOM = '#12121B', BORDER = '#2E2D40', EDGE = '#4A4863';

const fillAll = (els, color) => els.replace(/currentColor/g, color);
const asFill = (els, color, opacity) => els
  .replace(/ fill="[^"]*"/g, '')
  .replace(/<(path|rect|circle)\b/g, `<$1 fill="${color}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''} stroke="none"`);

function glyphLayer(a, small) {
  const o = small ? { ...a, ...(a.small || {}) } : a;
  const c = a.color;
  let s = '';
  if (o.tint) s += asFill(o.tint, c, small ? 0.2 : 0.16);
  s += `<g fill="none" stroke="${c}" stroke-width="${small ? 2.3 : 1.75}" stroke-linecap="round" stroke-linejoin="round">${fillAll(o.glyph, c)}</g>`;
  if (o.dots) s += asFill(o.dots, c, 1);
  if (o.cut) s += `<g fill="none" stroke="${TILE_BOTTOM}" stroke-width="1.6" stroke-linecap="round">${o.cut}</g>`;
  return s;
}

function bigSvg(id, a) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">` +
    `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${TILE_TOP}"/><stop offset="1" stop-color="${TILE_BOTTOM}"/></linearGradient>` +
    `<radialGradient id="g" cx="48" cy="48" r="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${a.color}" stop-opacity="0.16"/><stop offset="1" stop-color="${a.color}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="96" height="96" fill="url(#t)"/>` +
    `<rect width="96" height="96" fill="url(#g)"/>` +
    `<rect x="1" y="1" width="94" height="94" fill="none" stroke="${BORDER}" stroke-width="2"/>` +
    `<rect width="96" height="2" fill="${EDGE}"/>` +
    `<g transform="translate(48 48) scale(2.75) translate(-12 -12)">${glyphLayer(a, false)}</g>` +
    `</svg>\n`;
}

function smallSvg(id, a) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">` +
    `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${TILE_TOP}"/><stop offset="1" stop-color="${TILE_BOTTOM}"/></linearGradient></defs>` +
    `<rect width="16" height="16" fill="url(#t)"/>` +
    `<rect x=".5" y=".5" width="15" height="15" fill="none" stroke="${BORDER}"/>` +
    `<rect width="16" height="1" fill="${EDGE}"/>` +
    `<g transform="translate(8 8.25) scale(.6) translate(-12 -12)">${glyphLayer(a, true)}</g>` +
    `</svg>\n`;
}

export const APP_IDS = Object.keys(APPS);
export const APP_COLORS = Object.fromEntries(APP_IDS.map((k) => [k, APPS[k].color]));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2];
  if (!out) { console.error('usage: gen-app-icons.mjs <outdir>'); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  for (const id of APP_IDS) {
    fs.writeFileSync(path.join(out, `riven-${id}.svg`), bigSvg(id, APPS[id]));
    fs.writeFileSync(path.join(out, `riven-${id}-small.svg`), smallSvg(id, APPS[id]));
  }
  console.log(`${APP_IDS.length} app icons written to ${out}`);
}
