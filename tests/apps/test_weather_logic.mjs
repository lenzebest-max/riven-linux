// Tests for desktop/riven-shell/qml/weathercodes.js, the desktop weather helpers (run: node tests/apps/test_weather_logic.mjs).
// The Weather app itself is KDE Weather (kweather); its place reader is tested in desktop/riven-shell/tests/rivencore_test.cpp.
import fs from 'node:fs'; import assert from 'node:assert/strict'; import { fileURLToPath } from 'node:url';
const src = fs.readFileSync(fileURLToPath(new URL('../../desktop/riven-shell/qml/weathercodes.js', import.meta.url)), 'utf8').replace(/^\.pragma library\s*/, '');
const W = new Function(src + '\nreturn { scene, describe, apiUrl, samePlace, snowCaps, seedOf, sprite };')();
let n = 0; const t = (name, f) => { f(); n++; console.log('ok', name); };
t('clear day/night', () => { assert.deepEqual(W.scene(0, true), { kind: 'clear', night: false, intensity: 0 }); assert.equal(W.scene(1, false).night, true); });
t('rain intensities', () => { assert.equal(W.scene(51, true).kind, 'rain'); assert.ok(W.scene(51, true).intensity < W.scene(65, true).intensity); assert.equal(W.scene(82, true).intensity, 1); });
t('snow, fog, thunder, cloudy', () => { assert.equal(W.scene(73, true).kind, 'snow'); assert.equal(W.scene(86, true).kind, 'snow'); assert.equal(W.scene(45, true).kind, 'fog'); assert.equal(W.scene(95, true).kind, 'thunder'); assert.equal(W.scene(3, true).kind, 'cloudy'); });
t('unknown code falls back to cloudy', () => assert.equal(W.scene(999, true).kind, 'cloudy'));
t('describe', () => { assert.equal(W.describe(0, true), 'Clear'); assert.equal(W.describe(0, false), 'Clear night'); assert.equal(W.describe(63), 'Rain'); assert.equal(W.describe(75), 'Heavy snow'); });
t('url carries only the place and the unit', () => {
  const u = W.apiUrl(52.5243701934814, 13.4105300903320, 'fahrenheit');
  assert.equal(u, 'https://api.open-meteo.com/v1/forecast?latitude=52.5244&longitude=13.4105&current=weather_code,precipitation,temperature_2m,is_day&temperature_unit=fahrenheit');
  assert.ok(!/key=|user|token|city|name/.test(u)); assert.ok(W.apiUrl(1, 2, 'x').endsWith('temperature_unit=celsius'));
});
t('samePlace', () => {
  assert.ok(W.samePlace({ lat: 52.52437, lon: 13.41053 }, { lat: 52.5243701934814, lon: 13.4105300903320 }));
  assert.ok(!W.samePlace({ lat: 52.52, lon: 13.41 }, { lat: 51.5, lon: -0.12 })); assert.ok(!W.samePlace(null, { lat: 1, lon: 1 }));
});
// snow on windows: which parts of each top edge can hold snow
const scr = { x: 0, y: 0, width: 1920, height: 1080 };
t('snowCaps: a lone window gets its whole top edge', () => {
  assert.deepEqual(W.snowCaps([{ id: 'a', x: 100, y: 200, w: 600, h: 400 }], scr, 16), [{ id: 'a', x: 100, y: 200, w: 600, parts: [[0, 600]] }]);
});
t('snowCaps: a higher window over the edge leaves a gap', () => {
  const caps = W.snowCaps([{ id: 'a', x: 100, y: 200, w: 600, h: 400 }, { id: 'b', x: 300, y: 150, w: 200, h: 300 }], scr, 16);
  assert.deepEqual(caps[0].parts, [[0, 200], [400, 600]]); assert.equal(caps[1].id, 'b'); assert.deepEqual(caps[1].parts, [[0, 200]]);
});
t('snowCaps: a lower window never hides a higher one; far-away windows do not cut', () => {
  const caps = W.snowCaps([{ id: 'b', x: 300, y: 150, w: 200, h: 30 }, { id: 'a', x: 100, y: 200, w: 600, h: 400 }], scr, 16);
  assert.deepEqual(caps.find(c => c.id === 'a').parts, [[0, 600]]); assert.deepEqual(caps.find(c => c.id === 'b').parts, [[0, 200]]);
});
t('snowCaps: none on full screen, dragged, maximised or other-screen windows', () => {
  assert.deepEqual(W.snowCaps([{ id: 'a', x: 100, y: 200, w: 600, h: 400 }, { id: 'f', x: 0, y: 0, w: 1920, h: 1080, fs: true }], scr, 16), []);
  assert.deepEqual(W.snowCaps([{ id: 'a', x: 100, y: 200, w: 600, h: 400, mv: true }], scr, 16), []);
  assert.deepEqual(W.snowCaps([{ id: 'm', x: 0, y: 0, w: 1920, h: 1040 }], scr, 16), []);
  assert.deepEqual(W.snowCaps([{ id: 'o', x: 2100, y: 200, w: 600, h: 400 }], scr, 16), []);
});
t('snowCaps: a window across two screens: each screen gets its part, in its own coordinates', () => {
  const r = [{ id: 'a', x: 1700, y: 300, w: 500, h: 400 }];
  assert.deepEqual(W.snowCaps(r, scr, 16)[0].parts, [[0, 220]]);
  const right = W.snowCaps(r, { x: 1920, y: 0, width: 1920, height: 1080 }, 16)[0];
  assert.equal(right.x, -220); assert.deepEqual(right.parts, [[220, 500]]);
});
t('seedOf is stable and differs', () => { assert.equal(W.seedOf('{a}'), W.seedOf('{a}')); assert.notEqual(W.seedOf('{a}'), W.seedOf('{b}')); });
t('sprites are svg data urls', () => {
  globalThis.Qt = { btoa: (s) => Buffer.from(s, 'binary').toString('base64') };
  for (const k of ['flake', 'bokeh', 'streak', 'drop']) {
    const u = W.sprite(k); assert.ok(u.startsWith('data:image/svg+xml;base64,'));
    assert.ok(Buffer.from(u.split(',')[1], 'base64').toString().includes('<svg'));
  }
});
console.log(`${n} tests passed`);
