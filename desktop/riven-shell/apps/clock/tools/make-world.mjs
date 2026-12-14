// Builds apps/clock/world.svg (equirectangular 720×360, land only) from Natural Earth 1:110m land
// (public domain, naturalearthdata.com). Usage: node make-world.mjs ne_110m_land.geojson
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const W = 720, H = 360;
const pt = ([lon, lat]) => `${((lon + 180) / 360 * W).toFixed(1)} ${((90 - lat) / 180 * H).toFixed(1)}`;
let d = '';
for (const f of src.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) for (const ring of poly) {
    d += 'M' + ring.map(pt).join('L') + 'Z';
  }
}
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'world.svg');
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
  `<!-- Land: Natural Earth 1:110m (public domain) --><path fill="#ffffff" d="${d}"/></svg>\n`);
console.log(`world.svg: ${(d.length / 1024).toFixed(0)} KB of path data`);
