// time passing over what is built: how old it looks, what is sheltered, the brush, and that nothing is ever lost to it (src/game/things/age.js)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildFrom, MATTER, parseBuild, readBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { change, brush, createPast, setWhole } from '../src/game/things/change.js';
import { comesTo, DAY, daysOf, inWords, lies, older, shows, weathered } from '../src/game/things/age.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const HUT = 'a hut\noak post -1.5 0 -1.2 -1.5 2.3 -1.2 .16 .16\noak post 1.5 0 -1.2 1.5 2.3 -1.2 .16 .16\noak post -1.5 0 1.2 -1.5 2.3 1.2 .16 .16\noak post 1.5 0 1.2 1.5 2.3 1.2 .16 .16\npine box 0 1.15 -1.2 2.9 2.2 .06\nthatch box 0 2.42 0 3.8 .2 3.2\npine box 0 .3 0 .5 .5 .5';
const yard = (kept = []) => createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor: () => 0, sea: null, wind: [0, 0, 0], kept });
const run = (T, s) => { for (let i = 0; i < s * 60; i++) { T.step(1 / 60); T.events.length = 0; } };
const up = (T, d, x = 0) => { const r = T.build(readBuild(d), { p: [x, 0, 0], yaw: 0, spot: [x, 0, 0] }); assert.equal(r.did, 'up'); run(T, 2); return r.t; };
const said = (l, n = 'a hut') => buildFrom(parseBuild(`<<${'change'}: ${n}\n${l}>>`))?.change;

ok('nothing shows the first day, more each week, and it never goes past the end', () => {
  assert.equal(shows(0.9), 0); let last = 0; for (const d of [2, 7, 30, 89]) { assert.ok(shows(d) > last); last = shows(d); } assert.equal(shows(90), 1); assert.equal(shows(9e4), 1);
});
ok('every stuff there is comes to something sensible: gold and glass stay as they are', () => {
  for (const of of Object.keys(MATTER)) for (const v of Object.values(comesTo(of))) assert.ok(v >= 0 && v <= 1, of); for (const of of ['gold', 'glass', 'steel']) assert.ok(Object.values(comesTo(of)).every((v) => v === 0), of); assert.equal(comesTo('copper').green, 1); assert.equal(comesTo('iron').rust, 1);
});
ok('the roof has the weather, what stands under it has not; a wall has it on its outer side only', () => {
  const T = yard(), t = up(T, HUT), b = T.bodies(t)[0], at = (i) => weathered(T.physics, T.bodies(t).find((q) => q.parts.some((x) => x.i === i)), T.bodies(t).find((q) => q.parts.some((x) => x.i === i)).parts.findIndex((x) => x.i === i)); assert.ok(b);
  assert.equal(at(5)[2], 1, 'the top of the roof'); assert.equal(at(5)[3], 0, 'under it'); assert.equal(at(6)[2], 0, 'the box on its floor'); const wall = at(4); assert.ok(wall[5] >= 0.5, 'outside'); assert.ok(wall[4] < wall[5], `inside ${wall}`);
});
ok('old, it weighs and holds just as it did, and all of it is there', () => {
  const T = yard(), t = up(T, HUT), kg = t.kg, d = JSON.stringify(t.design), n = T.physics.pieces(); older(t, 36500); run(T, 5); assert.equal(t.kg, kg); assert.equal(JSON.stringify(t.design), d); assert.equal(T.physics.pieces(), n); assert.equal(T.how(t), 'standing');
});
ok('it goes on while nobody is there; what was kept before there was any of this begins now', () => {
  const T = yard(), t = up(T, HUT); older(t, 40); const k = JSON.parse(JSON.stringify(T.keep())), T2 = yard(k); assert.ok(Math.abs(daysOf(T2.list[0], 0) - 40) < 0.01); assert.ok(Math.abs(daysOf(T2.list[0], 0, Date.now() + 5 * DAY) - 45) < 0.01);
  delete k[0].since; assert.ok(daysOf(yard(k).list[0], 0) < 0.01); k[0].since = Date.now() + 9e9; assert.ok(daysOf(yard(k).list[0], 0) < 0.01, 'a clock set wrong makes nothing younger than new'); k[0].since = 'x'; k[0].cared = { a: 1, 2: 'x', 99999: 4 }; assert.equal(yard(k).list.length, 1);
});
ok('the brush makes fresh what is near it and no more, it is kept, and it can be taken back', () => {
  const T = yard(), t = up(T, HUT), past = createPast(); older(t, 60); let n = 0; past.of(T, 'brushed', () => (n = brush(T, t, [-1.5, 1.2, 1.2], 0.6)) > 0); assert.ok(n >= 1 && n < 7, String(n)); assert.ok(daysOf(t, 2) < 0.01); assert.ok(daysOf(t, 1) > 59);
  const T2 = yard(JSON.parse(JSON.stringify(T.keep()))); assert.ok(daysOf(T2.list[0], 2) < 0.01 && daysOf(T2.list[0], 1) > 59); past.back(T); assert.ok(daysOf(t, 2) > 59);
});
ok('moved, it is as old as it was; a copy is new; a new piece in an old house is new', () => {
  const T = yard(), t = up(T, HUT); older(t, 60); const c = setWhole(T, t, [9, 0, 0], 0, true); assert.ok(daysOf(c.t, 0) < 0.01); const m = setWhole(T, t, [-9, 0, 0], 0); assert.equal(m.did, 'up'); assert.ok(daysOf(m.t, 0) > 59);
  assert.equal(change(T, m.t, said('6: gone\nbrick box 0 .3 3 .5 .5 .5')).did, 'up'); const d = m.t.design.pieces, i = d.findIndex((p) => p.of === 'brick'), k = d.findIndex((p) => p.of === 'oak'); assert.ok(daysOf(m.t, i) < 0.01); assert.ok(daysOf(m.t, k) > 59);
});
ok('its AI says it in a line: fresh, aged 30 years; and is told how it looks', () => {
  const T = yard(), t = up(T, HUT); assert.equal(inWords(t), ''); assert.equal(change(T, t, said('aged 30 years')).did, 'up'); assert.ok(daysOf(t, 0) > 10900); assert.equal(inWords(t), 'old and weathered'); assert.equal(T.tell([0, 0, 0])[0].old, 'old and weathered'); change(T, t, said('fresh')); assert.ok(daysOf(t, 0) < 0.01); assert.equal(said('aged a lot') ?? null, null);
});
ok('snow covers a roof in some minutes, goes when it is warm, and always lies a little in a country of snow', () => {
  let s = 0; for (let i = 0; i < 300; i++) s = lies(s, { snowing: true, rain: 3, warm: -2 }, 1); assert.equal(s, 1); for (let i = 0; i < 600; i++) s = lies(s, { warm: 12 }, 1); assert.equal(s, 0); assert.equal(lies(0, { warm: -5, cold: true }, 1), 0.7); assert.equal(lies(0.5, { warm: 0 }, 60), 0.5, 'in the cold it stays');
});
ok('the page: none of it in the void or where there is no air; the brush is one of the tools', () => {
  const v = fs.readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), h = fs.readFileSync(new URL('../src/game/byhand.js', import.meta.url), 'utf8'); assert.match(v, /ages: K\.place !== 'void' && T\.physics\.here\?\.burns !== false/); assert.match(h, /care: 'brush it clean'/);
});
console.log(`age: ${passed} passed`);
