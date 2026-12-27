// THE RIVER'S YEAR AT KARNAK (src/game/city/year.mjs, land.js setRiver): low in June, over the fields from August into October, gone by November, and
// the city dry on its mound all the while. No picture is drawn here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { landTold } from '../src/land-year.mjs';
import { sunAt } from '../src/game/space/events.mjs';
import { ERA } from '../src/game/solar/clock.js';
import { FIELD, cityDay, riverOn } from '../src/game/city/year.mjs';
import { TIMES, askTime, timeOfYear } from '../src/game/city/door.js';
import { HAMLETS, LAKE, RIVER, bend, hamletAt, landAt, plainAt, setRiver, waterAt } from '../src/game/city/land.js';
import { sky } from '../src/game/solar/ephemeris.js';
import { CITY, boxes, partOf, QUAY, ARRIVE } from '../src/game/city/plan.js';
import { farms, hearthsOut, palms, figs, lots } from '../src/game/city/town.js';
import { createCityWorld } from '../src/game/city/world.js';
import { PLANK, boatAt } from '../src/game/city/remet-life.js';
import { toWorld } from '../src/game/city/plan.js';
import { SEEN, godAsk } from '../src/gods.mjs';
let n = 0; const ok = (what, f) => { f(); n++; console.log(`  ok  ${what}`); }, on = (d) => riverOn(Date.parse(d) - ERA), winter = { level: -4.2, silt: 0, over: false };
ok('it is lowest in June, highest in September, over the fields from August into October, and never jumps', () => {
  const all = Array.from({ length: 365 }, (_, i) => riverOn(Date.UTC(2026, 0, 1 + i) - ERA)), low = all.reduce((m, r, i) => (r.level < all[m].level ? i : m), 0), over = all.flatMap((r, i) => (r.over ? [i] : [])), month = (i) => new Date(Date.UTC(2026, 0, 1 + i)).getUTCMonth();
  assert.equal(month(low), 5); assert.equal(on('2026-09-12').level, -0.45); assert.equal(month(over[0]), 7); assert.equal(over.length, over.at(-1) - over[0] + 1); assert.ok([9, 10].includes(month(over.at(-1)))); assert.equal(on('2026-11-20').over, false);
  all.forEach((r, i) => assert.ok(Math.abs(r.level - all[(i + 1) % 365].level) < 0.12, `day ${i}`)); for (const r of all) assert.ok(r.level < 0 && r.level > -5.4 && r.silt >= 0 && r.silt <= 1);
  assert.ok(Math.abs(on('2026-12-26').level + 4.2) < 0.05, 'midwinter is as it was');
});
ok('in the flood the city is dry and stands alone: every house, box and tree of it, and water on every side', () => {
  setRiver(on('2026-09-12')); for (const h of lots) for (const a of [h.a0, h.a1]) for (const c of [h.c0, h.c1]) assert.equal(landAt(a, c), 0, `a house at ${a}, ${c}`);
  for (const b of boxes) if (b.x0 > RIVER.shore && b.y0 >= 0) for (const a of [b.x0, b.x1]) for (const c of [b.z0, b.z1]) if (a > RIVER.shore) assert.ok(landAt(a, c) >= 0 || (a >= LAKE.a0 && a <= LAKE.a1), `${b.kind || ''} at ${a}, ${c}`);
  for (const p of [...palms, ...figs]) if (p.lod < 2 && !t.up) assert.equal(landAt(p.a, p.c), 0); assert.equal(landAt(ARRIVE.a, ARRIVE.c), 0); assert.ok(QUAY.top > RIVER.level);
  for (const [a, c] of [[520, 0], [100, -420], [100, 580], [-700, 0], [-3000, 50], [2000, -900], [500, 540], [-100, 4000]]) { assert.ok(landAt(a, c) < waterAt(a, c), `dry at ${a}, ${c}`); }
  assert.equal(partOf(700, 0, 0), 'flood'); assert.equal(partOf(-900, 0, 40), 'flood'); assert.equal(partOf(-300, 0, 0), 'river'); assert.equal(partOf(200, 0, 110), 'lake'); assert.ok(landAt(-4100, 0) > RIVER.level && landAt(3000, 0) > RIVER.level, 'the desert stays dry'); setRiver(winter);
});
ok('a body walks down the mound into the water and swims, and comes out again', () => {
  setRiver(on('2026-09-12')); const W = createCityWorld(), at = (a, c) => { const [x, z] = toWorld(a, c), s = { p: [x, 0, z], v: [0, 0, 0] }; s.was = [...s.p]; return { floor: W.solve(s), swim: s.swim }; };
  assert.deepEqual(at(436, 0), { floor: 0, swim: false }); assert.deepEqual(at(560, 0), { floor: -0.45, swim: true }); assert.equal(at(-160, 0).swim, false); setRiver(winter); assert.equal(at(560, 0).swim, false);
});
ok('at every other time the land is the very land it was', () => { for (const d of ['2026-12-26', '2026-04-08', '2026-06-06']) { setRiver(on(d)); for (const [a, c] of [[520, 0], [100, 900], [-100, -2000]]) assert.equal(plainAt(a + bend(c), c), 0); assert.ok(landAt(-700 + bend(0), 0) > 0.4); } setRiver(winter); });
ok('the ship at the landing rides with it, and the plank reaches her', () => { boatAt(-0.45); assert.ok(PLANK[2][1] > 0.9 && PLANK[2][1] < 1.4); for (let i = 1; i < 3; i++) assert.ok(Math.abs(PLANK[i][1] - PLANK[i - 1][1]) < 0.7 * Math.abs(PLANK[i][0] - PLANK[i - 1][0])); boatAt(-5.3); assert.ok(PLANK[2][1] < -3.5); boatAt(-4.2); assert.ok(Math.abs(PLANK[2][1] + 2.62) < 1e-9 && Math.abs(PLANK[1][1] + 0.16) < 1e-9); });
ok('a time of the year can be asked for, and only one of those there are', () => {
  const now = Date.UTC(2026, 11, 26, 9); assert.equal(cityDay(now), Date.UTC(2026, 11, 26)); askTime('the flood'); assert.equal(timeOfYear(), 'the flood'); assert.equal(new Date(cityDay(now, TIMES['the flood'])).getUTCMonth(), 8); assert.ok(riverOn(cityDay(now, TIMES['the flood']) - ERA).over); assert.ok(riverOn(cityDay(now, TIMES['low river']) - ERA).level < -5.1); assert.equal(askTime('constructor'), 'today'); assert.equal(timeOfYear(), 'today'); assert.equal(Object.keys(TIMES).length, 4); assert.ok(FIELD < -1);
});
ok('evening comes when the Sun is low, whenever in the year, and at midwinter when it did', () => {
  const src = readFileSync(new URL('../src/game/city/stage.js', import.meta.url), 'utf8'), low = +/EVENING = ([\d.]+)/.exec(src)[1], dusk = +/dusk: ([\d.]+)/.exec(src)[1], day = Date.parse('2026-12-26') - ERA; assert.match(src, /sunAt\(EVENING, [^;]+, undefined, true\)/);
  assert.ok(Math.abs(sunAt(low, CITY.lat, CITY.lon, day + 11 * 3600000, undefined, true) - day - dusk * 3600000) < 120000); for (const m of [1, 3, 5, 8, 10]) { const at = sunAt(low, CITY.lat, CITY.lon, Date.UTC(2026, m, 12, 11) - ERA, undefined, true), up = (x) => sky(CITY.lat, CITY.lon, x, {}, { ids: ['sun'], refraction: false }).sun.alt; assert.ok(Math.abs(up(at) - low) < 0.1 && up(at + 6e5) < up(at)); }
});
ok('the villages stand out of the flood, each on its mound, and no house or tree of theirs hangs or drowns', () => {
  for (const over of [false, true]) { setRiver(riverOn(Date.UTC(2026, over ? 8 : 11, 12) - ERA)); HAMLETS.forEach(([a, c, r, y], v) => {
    assert.ok(farms.filter((h) => h.v === v).length >= 5, `village ${v}`); assert.equal(landAt(a, c), y); assert.ok(y > -0.45 && partOf(a, y, c) === 'village'); assert.ok(landAt(a + r * 1.2 + 24, c) < (over ? -1 : 1));
    // (walked out of, and back up its side: no step too high anywhere)
    for (let w = 0; w < 6.28; w += 0.3) { let was = landAt(a, c); for (let d = 1; d < r * 1.2 + 24; d++) { const now = landAt(a + Math.cos(w) * d, c + Math.sin(w) * d); assert.ok(Math.abs(now - was) < 0.32, `village ${v}, ${d} m out`); was = now; } } });
    for (const h of farms) for (const [a, c] of [[h.a0, h.c0], [h.a1, h.c0], [h.a0, h.c1], [h.a1, h.c1]]) assert.equal(landAt(a, c), h.y); for (const [a, y, c] of hearthsOut) { assert.equal(landAt(a, c), y); assert.ok(!farms.some((h) => a > h.a0 - 1 && a < h.a1 + 1 && c > h.c0 - 1 && c < h.c1 + 1)); }
    for (const t of [...palms, ...figs]) { const v = hamletAt(t.a, t.c); if (v >= 0) { assert.ok(landAt(t.a, t.c) >= HAMLETS[v][3] - 0.01); assert.ok(!farms.some((h) => t.a > h.a0 && t.a < h.a1 && t.c > h.c0 && t.c < h.c1)); } } }
  setRiver(riverOn(Date.UTC(2026, 11, 26) - ERA));
});
ok('each god is told the month and how its land stands then, every day of the year; and by the river of the time asked for', () => {
  for (const [id, home] of [['medjat', 'karnak'], ['oni', 'tyre'], ['umamu', 'babylon'], ['shu', 'zhou']]) for (let d = 0; d < 366; d++) { const ms = Date.UTC(2026, 0, 1 + d) - ERA, t = landTold(home, ms); assert.ok(t.length > 60 && !/undefined/.test(t), `${home} ${d}`); if (home === 'karnak') assert.equal(/over the fields\. It began/.test(t), riverOn(ms).over); if (d % 90 === 0) assert.ok(godAsk(id, { say: 'x', at: ms }).includes(t)); }
  const ms = Date.UTC(2026, 11, 27) - ERA; assert.match(landTold('karnak', ms), /December.*green/); for (const t of Object.keys(TIMES).slice(1)) { const told = landTold('karnak', ms, [`time ${t}`]); assert.notEqual(told, landTold('karnak', ms), t); assert.equal(/stands over the fields/.test(told), t === 'the flood'); } assert.equal(landTold('karnak', NaN), '');
});
ok('she of the sky makes no star up when none is told', () => { assert.match(godAsk('massartu', { say: 'x', light: 'at dawn' }), /has not been told you/); assert.doesNotMatch(godAsk('ashat', { say: 'x', light: 'at dawn' }), /has not been told you/); });
ok('Karnak’s gods are told of it, each in their own words', () => { assert.deepEqual(Object.keys(SEEN['river over']).sort(), ['ashat', 'geru', 'medjat', 'nedjem', 'remet', 'seshem']); assert.match(godAsk('geru', { say: 'hello', seen: ['river over'] }), /river is in flood/); });
console.log(`city-flood: ${n} checks passed`);
