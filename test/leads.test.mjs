// BEING TAKEN SOMEWHERE in the old cities (src/leads.mjs, src/game/city/lead.js, afoot.js, src/game/<city>/guide.js): each place has its words
// and its ground, there is a way to it from every other, and whoever leads goes ahead, in sight, and never through a wall.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEADERS, LEAD_PLACES, leadActs } from '../src/leads.mjs';
import { LEAD_IDS } from '../src/game/city/seshem-life.js';
import { bring, createLead } from '../src/game/city/lead.js';
import { ACTS, GOD_IDS, godAsk, homeOf, readGod } from '../src/gods.mjs';
import * as tyre from '../src/game/tyre/guide.js';
import * as babylon from '../src/game/babylon/guide.js';
import * as zhou from '../src/game/zhou/guide.js';
import { ARRIVE as TA } from '../src/game/tyre/plan.js';
import { ARRIVE as BA } from '../src/game/babylon/plan.js';
import { ARRIVE as ZA } from '../src/game/zhou/plan.js';
import { uv as uvB } from '../src/game/babylon/plan.js';
import { ASKS } from '../src/god-asks.mjs';
import { SHAPES } from '../src/shapes.mjs';
const CITIES = { tyre, babylon, zhou }, read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ok', name); };

ok('each place has its words, its ground, and somebody who may choose it', () => {
  assert.deepEqual(Object.keys(LEAD_PLACES.karnak).sort(), [...LEAD_IDS].sort()); for (const [home, C] of Object.entries(CITIES)) assert.deepEqual(Object.keys(C.LEADS), Object.keys(LEAD_PLACES[home]), home);
  for (const [home, id] of Object.entries(LEADERS)) { assert.equal(homeOf(id), home); for (const [k, v] of Object.entries(leadActs(home))) assert.equal(ACTS[id][k], v); for (const p of Object.values(LEAD_PLACES[home])) assert.ok(p.name && /^(in)?to /.test(p.to) && /^take them /.test(p.mind)); }
});
ok('there is room at each, and a way from each to every other', () => {
  for (const [home, { LEADS, ways }] of Object.entries(CITIES)) { const l = Object.entries(LEADS); for (const [k, p] of l) { const n = ways.nearest(...p.at); assert.ok(n && Math.hypot(n[0] - p.at[0], n[1] - p.at[1]) < 3, `${home}: no room at ${k}`); }
    for (const [a, p] of l) for (const [b, q] of l) { if (a === b || (a !== l[0][0] && b !== l[0][0])) continue; const w = ways.find(p.at, q.at); assert.ok(w, `${home}: no way from ${a} to ${b}`); let was = ways.nearest(...p.at); for (const x of w) { assert.ok(ways.straight(was, x), `${home}, ${a} to ${b}: ${was} to ${x}`); was = x; } assert.ok(Math.hypot(was[0] - q.at[0], was[1] - q.at[1]) < 3); } }
  // and from where the map sets somebody down
  assert.ok(tyre.ways.find([TA.x, TA.z], tyre.LEADS.market.at), 'from the quay'); assert.equal(tyre.apart([TA.x, TA.z]), false); const B = [BA.x, BA.z], Z = [ZA.x, ZA.z]; assert.equal(babylon.apart(B, babylon.LEADS.tower.at), true); assert.ok(babylon.ways.find(B, babylon.BANKS['bank w'].at)); assert.ok(babylon.ways.find([-700, 300], babylon.BANKS['bank w'].at)); assert.ok(babylon.ways.find(babylon.BANKS['bank e'].at, babylon.LEADS.gate.at)); assert.ok(zhou.ways.find(Z, zhou.LEADS.great.at));
  assert.equal(babylon.apart(babylon.LEADS.river.at, babylon.LEADS.tower.at), false); assert.equal(babylon.apart([-700, 300], babylon.LEADS.tower.at), true); assert.equal(tyre.apart([905, 190]), true);
});
// somebody who follows where it went, or stays
function trip(home, start, { follow = true, pace = 4 } = {}) {
  const { LEADS, ways, apart } = CITIES[home], p = ways.nearest(...start), who = { p: { x: p[0], y: 3, z: p[1] }, yaw: 0, speed: 0 }, o = { x: p[0] + 1, y: 3, z: p[1], yaw: 0, v: 0, home: [...p] }, said = []; let trail = [], freed = 0;
  const L = createLead({ id: 'x', places: LEADS, ways, who, tell: (e) => said.push(`${e.of} ${e.place}`), pick: () => o, home: () => o.home, free: () => { freed += 1; }, apart });
  const run = (secs, each = () => {}) => { for (let i = 0; i < secs * 30; i++) { const d = Math.hypot(o.x - who.p.x, o.z - who.p.z); who.speed = 0; if (follow && d > 3 && trail.length) { const q = trail[0], l = Math.hypot(q[0] - who.p.x, q[1] - who.p.z), s = Math.min(l, pace / 30); if (l > 0.01) { who.p.x += (q[0] - who.p.x) / l * s; who.p.z += (q[1] - who.p.z) / l * s; who.speed = pace; } if (l < 0.3) trail.shift(); } L.step(1 / 30); trail.push([o.x, o.z]); if (each(i / 30) === false) return i / 30; } return secs; };
  return { L, o, who, said, run, ways, LEADS, freed: () => freed };
}
ok('it leads somebody to every place: ahead of them, in sight, never through a wall', () => {
  for (const home of Object.keys(CITIES)) { const l = Object.entries(CITIES[home].LEADS); for (const [k, q] of l) {
    const T = trip(home, k === l[0][0] ? l[1][1].at : l[0][1].at); assert.equal(T.L.lead(k), true); let far = 0, bad = null; const secs = T.run(500, () => { if (![[0, 0], [0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].some(([a, b]) => T.ways.room(T.o.x + a, T.o.z + b))) bad = [T.o.x, T.o.z]; far = Math.max(far, Math.hypot(T.o.x - T.who.p.x, T.o.z - T.who.p.z)); return !T.said.includes(`there ${k}`); });
    assert.ok(secs < 499, `${home}: ${k}: they never arrived (${T.said}, ${T.L.g.mode})`); assert.equal(bad, null, `${home}, ${k}: in a wall`); assert.ok(far < 16, `${home}, ${k}: ${far} m off`); assert.ok(Math.hypot(T.who.p.x - q.at[0], T.who.p.z - q.at[1]) < 15); assert.equal(T.said[0], `lead ${k}`); } }
});
ok('who does not follow is waited for, fetched once, and let be; and it walks home', () => {
  const T = trip('tyre', tyre.LEADS.market.at, { follow: false }); T.L.lead('palace'); T.run(8); const d = Math.hypot(T.o.x - T.who.p.x, T.o.z - T.who.p.z); assert.ok(d > 8 && d < 20, `${d} m`); let near = 99; T.run(25, () => { near = Math.min(near, Math.hypot(T.o.x - T.who.p.x, T.o.z - T.who.p.z)); }); assert.ok(near < 5, `it came back: ${near}`); T.run(90); assert.equal(T.L.on(), false); assert.equal(T.freed(), 1); assert.ok(Math.hypot(T.o.x - T.o.home[0], T.o.z - T.o.home[1]) < 1.5);
});
ok('spoken to, it stands; asked for a place while it is, it goes', () => { const T = trip('zhou', zhou.LEADS.gate.at); T.L.lead('millet'); assert.equal(T.L.hold(true), false); T.L.heard(20); assert.equal(T.L.hold(true), true); assert.equal(T.L.step(1 / 30, true), 'wait'); assert.equal(T.L.lead('nowhere'), false); });
ok('there already, or with water between, it says so and stays', () => { const T = trip('babylon', babylon.LEADS.tower.at); T.L.lead('tower'); assert.deepEqual(T.said, ['here tower']); assert.equal(T.L.g.o, null); const W = trip('babylon', [-700, 300]); W.L.lead('tower'); assert.deepEqual(W.said, ['apart tower']); });
ok('one from far off is set down behind them, out of sight', () => { const who = { p: { x: tyre.LEADS.market.at[0], z: tyre.LEADS.market.at[1] }, yaw: 0 }, o = bring([{ x: 900, z: 900 }], who, tyre.ways), dz = o.z - who.p.z; assert.ok(tyre.ways.room(o.x, o.z)); assert.ok(dz < 0 && Math.hypot(o.x - who.p.x, dz) > 6); });
ok('a mind’s answer is read as the place it means', () => { assert.deepEqual(readGod('ji', 'do: lead foundry | go\nsay: Come.').acts, ['lead foundry']); assert.deepEqual(readGod('ji', 'do: go').acts, ['go']); assert.deepEqual(readGod('seshem', 'do: lead lake, sing').acts, ['lead lake', 'sing']);
  for (const [id, line, act] of [['argaman', 'lead market', 'lead market'], ['argaman', 'take them to the vats', 'lead purple'], ['argaman', 'lead them to the southern harbour', 'lead south'], ['libittu', 'take them to the ziggurat', 'lead tower'], ['libittu', 'lead river', 'lead river'], ['ji', 'lead them to the standing stone', 'lead stone'], ['ji', 'show them the foundry', 'lead foundry'], ['seshem', 'lead river', 'lead geru']]) assert.deepEqual(readGod(id, `do: ${line}\nsay: Come.`).acts, [act], line);
  assert.match(godAsk('ji', { say: 'hello', place: 'zhou lanes', seen: ['leading'] }), /leading them somewhere/);
});
ok('who is set down in Tyre walks straight on along a dry quay; in Babylon, straight onto the bricks’ way', () => { const go = (A, r) => [A.x + Math.sin(A.yaw) * r, A.z + Math.cos(A.yaw) * r]; for (let r = 0; r < 95; r += 1) assert.ok(tyre.ways.room(...go(TA, r)), `water or a wall after ${r} m`); for (const r of [12, 40, 78, 120]) assert.ok(Math.abs(uvB(...go(BA, r))[1] - 145) < 0.3, 'beside the way'); assert.ok(babylon.ways.room(BA.x, BA.z)); for (let r = 0; r < 600; r += 2) assert.ok(zhou.ways.room(...go(ZA, r)), `Zhouyuan, after ${r} m`); });
ok('what may be asked of a god without words, each of them can do', () => { for (const id of GOD_IDS) { assert.ok(ASKS[id]?.length >= 3, id); for (const q of ASKS[id]) { assert.ok(q.text.length < 34); assert.ok(q.act ? ACTS[id][q.act] : id === 'ashat' && SHAPES[q.draw], `${id}: ${q.text}`); assert.ok(!q.act?.startsWith('lead ')); } } });
ok('each city asks it of its own', () => { for (const c of ['tyre', 'babylon', 'zhou']) assert.match(read(`src/game/${c}/gods.js`), /lead: \(place\) =>/); assert.match(read('src/game/city/gods.js'), /G\.lead = /); assert.match(read('src/game/menu.js'), /data-lead/); });
console.log(`\n${passed} checks passed.`);
