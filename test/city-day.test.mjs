// A DAY IN THE OLD CITIES (src/game/city/day.mjs, tyre/hours.js, babylon/hours.js, zhou/ji.js): who works by day does something else at dusk and
// at night, stands somewhere they can stand, and says so truly when asked. No picture is drawn here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS_OF_DAY, partOfDay, seasonOf } from '../src/game/city/day.mjs';
import { ERA } from '../src/game/solar/clock.js';
import * as TP from '../src/game/tyre/plan.js';
import { hangAt, hoursOf as tyre } from '../src/game/tyre/hours.js';
import * as BP from '../src/game/babylon/plan.js';
import * as BT from '../src/game/babylon/town.js';
import { hoursOf as babylon } from '../src/game/babylon/hours.js';
import { SEEN, godAsk } from '../src/gods.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(ROOT, p), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n += 1; console.log('  ok', name); };
const SEASONS = ['winter', 'spring', 'summer', 'autumn'], TRADES = { stall: 7, dye: 4, carry: 7, walk: 7 }, BRICK = { mould: 4, mix: 3, haul: 3, stall: 6, water: 2, scribe: 2, walk: 2, west: 2 };

ok('the game has three lights, and each is its own part of the day', () => { assert.deepEqual([0, 0.55, 1].map(partOfDay), PARTS_OF_DAY); });
ok('the season is that of the game’s own date', () => { assert.equal(seasonOf(Date.UTC(2026, 11, 26) - ERA), 'winter'); assert.equal(seasonOf(Date.UTC(2026, 5, 20) - ERA), 'summer'); assert.equal(seasonOf(Date.UTC(2027, 3, 1) - ERA), 'spring'); assert.equal(seasonOf(Date.UTC(2027, 9, 1) - ERA), 'autumn'); });
const home = [[92, 8, 0, 'sell', 60], [92.7, 8, 0, 'fold', 18], [-8, 245, 0, 'hang', 20]];
ok('Tyre: everybody has somewhere to be at every hour, on dry land, and a word for it that Argaman knows', () => {
  for (const [job, m] of Object.entries(TRADES)) for (let i = 0; i < m; i++) for (const p of PARTS_OF_DAY) for (const s of SEASONS) { const h = tyre(job, i, p, s, home); assert.ok(h.stops.length); if (h.now) assert.ok(SEEN[`cloth now ${h.now}`]?.argaman, h.now); else assert.equal(h.stops, home); for (const q of h.stops) { assert.ok(q.slice(0, 3).every(Number.isFinite)); assert.ok(TP.onLand(q[0], q[1]), `${job} ${i} ${p} ${q}`); } }
});
ok('Tyre at night: no two garments hang on one peg, and all but four are hung up', () => { const all = Object.entries(TRADES).flatMap(([j, m]) => Array.from({ length: m }, (_, i) => tyre(j, i, 'night', 'winter', home))), hung = all.filter((h) => h.now === 'hung').map((h) => h.stops[0].slice(0, 2).map((v) => v.toFixed(2)).join()); assert.equal(hung.length, all.length - 4); assert.equal(new Set(hung).size, hung.length); assert.ok(hung.length <= TP.FRAMES.length * 4); assert.equal(hangAt(0)[3], 'hung'); });
ok('Tyre in winter: most who carry from the ships do something else, and not all', () => { const w = Array.from({ length: 7 }, (_, i) => tyre('carry', i, 'day', 'winter', home).now); assert.ok(w.includes('mend') && w.includes(null)); assert.ok(Array.from({ length: 7 }, (_, i) => tyre('carry', i, 'day', 'summer', home).now).every((v) => v === null)); });
ok('Babylon: everybody has somewhere to be at every hour, in no wall and on dry ground, and a word for it that Libittu knows', () => {
  for (const [job, m] of Object.entries(BRICK)) for (let i = 0; i < m; i++) for (const p of PARTS_OF_DAY) for (const s of SEASONS) { const own = [[118, 188, 0, 'write', 70]], h = babylon(job, i, p, s, own); if (h.now) assert.ok(SEEN[`brick now ${h.now}`]?.libittu, h.now); if (h.stops === own) continue; for (const [u, v] of h.stops) { const [x, z] = BP.xz(u, v), y = BP.groundAt(u, v); assert.ok(y > 0.4); assert.ok(!BT.inRock(x, y + 0.6, z, 0.2), `${job} ${i} ${p} ${u} ${v}`); } }
});
ok('Babylon: bricks are moulded in the warm months and not in winter; no two sit or sleep in one place', () => {
  assert.equal(babylon('mould', 0, 'day', 'summer', home).now, null); assert.equal(babylon('mould', 0, 'day', 'winter', home).now, 'store');
  for (const p of ['dusk', 'night']) { const l = ['mould', 'mix', 'haul'].flatMap((j) => Array.from({ length: BRICK[j] }, (_, i) => babylon(j, i, p, 'winter', home).stops[0])); for (let a = 0; a < l.length; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(l[a][0] - l[b][0], l[a][1] - l[b][1]) > 0.7, `${p} ${a} ${b}`); }
});
ok('each god is told what the one they speak to is doing now, and nobody else’s', () => { assert.match(godAsk('argaman', { say: 'hello', place: 'purple', seen: ['cloth now hung'] }), /hanging by its sleeves/); assert.match(godAsk('libittu', { say: 'hello', place: 'brickyard', seen: ['brick now stack'] }), /neat stack/); assert.match(godAsk('ji', { say: 'hello', place: 'zhou lanes', seen: ['trace rope'] }), /twisting rope/); assert.ok(!/neat stack/.test(godAsk('umamu', { say: 'hello', seen: ['brick now stack'] }))); });
ok('what Ji carries and works with are things it has', () => { const s = read('src/game/zhou/ji.js'), have = ['basket', 'jar', 'hoe', 'bundle', 'cloth', 'lamp', 'hammer', 'pestle', 'shuttle', 'rope']; for (const l of [...s.matchAll(/(?:winter|spring|summer|autumn): \[([^\]]+)\]/g)]) for (const k of l[1].replace(/['\s]/g, '').split(',')) assert.ok(have.includes(k), k); for (const k of have) assert.match(s, new RegExp(`\\b${k}: \\[\\(K\\)`)); for (const k of ['rope', 'lamp', 'thatch', 'work', 'walk']) assert.ok(SEEN[`trace ${k}`].ji); });
console.log(`city-day: ${n} checks passed`);
