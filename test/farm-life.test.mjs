// The people of the villages out on Karnak's fields (src/game/city/farm-life.js, and remet-life.js, which moves them): in every village, at every part of
// the day and in every work of the year they stand on dry ground, walk round the houses, and can be spoken to as Remet.
import assert from 'node:assert/strict';
import { ERA } from '../src/game/solar/clock.js';
import { HAMLETS, RIVER, landAt, setRiver } from '../src/game/city/land.js';
import { riverOn } from '../src/game/city/year.mjs';
import { FARMERS, farmRoom, farmStops, nearVillage, rowsOf, workOn } from '../src/game/city/farm-life.js';
import { cropOf, stripAt } from '../src/game/city/strips.mjs';
import { FOLK, createRemetLife } from '../src/game/city/remet-life.js';
import { figs, palms } from '../src/game/city/town.js';
import { SEEN } from '../src/gods.mjs';
import { readFileSync } from 'node:fs';

let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ok ' + name); };
const V3 = (x = 0, y = 0, z = 0) => ({ x, y, z }), WORKS = { green: [0, 10], reap: [3, 8], thresh: [5, 6], flood: [8, 12], sow: [10, 15] }, on = (w) => Date.UTC(2026, ...WORKS[w]) - ERA, LIGHTS = { dawn: 'dawn', pale: 'day', dusk: 'dusk', night: 'night' };
function life(v, light, work) {
  setRiver(riverOn(on(work))); const [a, c, r] = HAMLETS[v], who = { here: true, p: V3(a - r - 60, 1, c), head: V3(a - r - 60, 2.6, c), speed: 0, still: 0, yaw: 0 }, said = []; let roll = 11 + v, t = 5; const D = { add: (look) => ({ look, S: { p: V3(), yaw: 0, v: 0, pose: 'stand', carry: 'none', say: 0, look: null }, group: { visible: false } }) };
  const L = createRemetLife({ D, who, seen: () => true, tell: (e) => { if (e.type === 'line') said.push(e.of); }, rand: (x = 1, b) => { roll = (roll * 16807) % 2147483647; const u = roll / 2147483647; return b === undefined ? u * x : x + (b - x) * u; } });
  return { L, who, said, farm: () => L.list.filter((p) => p.f.farm && p.stops), run(secs, each = () => {}) { for (let i = 0; i < secs * 30; i++) { t += 1 / 30; L.update(1 / 30, t, null, light, 'summer', work); each(); } return this; } };
}
ok('the work of the year goes by the fields and the river, with none left out', () => {
  const seen = new Set(); let was = '', turns = 0; for (let d = 0; d < 366; d++) { const w = workOn(Date.UTC(2026, 0, 1 + d) - ERA); assert.equal(w === 'flood', riverOn(Date.UTC(2026, 0, 1 + d) - ERA).over); seen.add(w); if (w !== was) turns++; was = w; } assert.deepEqual([...seen].sort(), Object.keys(WORKS).sort()); assert.ok(turns <= 7, `${turns} turns`); for (const w in WORKS) assert.equal(workOn(on(w)), w);
});
ok('every stop is on dry ground with room to stand, has a pose that is drawn, and words that tell a mind of it', () => {
  const poses = readFileSync(new URL('../src/game/city/remet.js', import.meta.url), 'utf8'); for (const work in WORKS) { setRiver(riverOn(on(work))); HAMLETS.forEach((_, v) => { for (const part of Object.values(LIGHTS)) for (const f of FARMERS) for (const s of farmStops(v, part, work, f.k) || []) {
    const say = `village ${v}, ${part}, ${work}, ${f.id}`; assert.ok(new RegExp(`\\n  ${s.pose}: \\(t`).test(poses), `${say}: ${s.pose}`); assert.ok(SEEN[`at ${s.does}`]?.remet, `${say}: ${s.does}`); if (s.on !== undefined) { assert.equal(work, 'flood'); continue; } assert.ok(farmRoom(v, ...s.at, 0.3), `${say} at ${s.at.map((x) => x.toFixed(1))}`); assert.ok(landAt(...s.at) > RIVER.level, say); } }); }
});
ok('they work where the picture has the crop: before standing corn, or on bare ploughed earth', () => {
  const glsl = readFileSync(new URL('../src/game/city/underfoot.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/game/city/noise.js', import.meta.url), 'utf8'); for (const w of ['34.0 * ( vec2( cN( g * 0.0052 ), cN( g * 0.0052 + 19.0 ) ) - 0.5 ) + 9.0 * ( vec2( cN( g * 0.021 + 5.0 ), cN( g * 0.021 + 41.0 ) ) - 0.5 )', 'bs = vec2( 330.0, 210.0 )', '0.43 * mod( bi.x, 2.0 )', '( cH( bi + 1.3 ) - 0.5 ) * 0.9 + ( cH( bi + 8.1 ) > 0.62 ? 1.5708 : 0.0 )', 'vec2( 118.0 + 60.0 * cH( bi + 2.9 ), 13.0 + 13.0 * cH( bi + 4.4 ) )', '0.37 * floor( e.y / wide.y )', 'cH( fi + bi * 7.13 + 3.7 )', 'fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z )', 'step( f.kind, 0.46 )', 'kind < 0.93']) assert.ok(glsl.includes(w), `strips.mjs goes by what is no longer drawn: ${w}`);
  HAMLETS.forEach((_, v) => { for (const what of ['corn', 'bare']) { const R = rowsOf(v, what); assert.ok(R, `village ${v} has no ${what}`); for (const r of R) { const z = stripAt(r.at[0] + r.into[0] * 1.2, r.at[1] + r.into[1] * 1.2); assert.equal(cropOf(z.kind), what === 'corn' ? 'corn' : 'ploughed'); assert.ok(Math.hypot(r.at[0] - HAMLETS[v][0], r.at[1] - HAMLETS[v][1]) < 200); } } });
});
ok('they are out while somebody is near, at every hour of every work, and none walks through a wall, a tree or the water', () => {
  for (let v = 0; v < HAMLETS.length; v++) for (const work in WORKS) for (const light in LIGHTS) {
    const G = life(v, light, work); let bad = null, fast = 0; const was = new Map(); G.run(v < 3 ? 70 : 25, () => { for (const p of G.farm()) { const S = p.body.S, q = was.get(p); if (q) fast = Math.max(fast, Math.hypot(S.p.x - q[0], S.p.z - q[1]) * 30); was.set(p, [S.p.x, S.p.z]); if (p.stops[p.at].on === undefined && !farmRoom(v, S.p.x, S.p.z, 0.12)) bad = `${p.id} at ${S.p.x.toFixed(1)}, ${S.p.z.toFixed(1)}`; if (p.stops[p.at].on === undefined && Math.abs(S.p.y - landAt(S.p.x, S.p.z)) > 0.25) bad = `${p.id} hangs`; } });
    assert.equal(bad, null, `village ${v}, ${work}, ${light}: ${bad}`); assert.ok(fast < 2.2, `${fast} m/s`); const many = G.farm().length; assert.ok(light === 'night' ? many === 2 : many >= 4, `village ${v}, ${work}, ${light}: ${many}`);
  }
});
ok('the boat goes to and fro in the flood, over water and clear of every tree, and is not there otherwise', () => {
  HAMLETS.forEach((_, v) => { const G = life(v, 'pale', 'flood'); let far = 0, from = null; G.run(200, () => { const b = G.L.g.boat; from ||= [...b.p]; far = Math.max(far, Math.hypot(b.p[0] - from[0], b.p[2] - from[2])); assert.ok(landAt(b.p[0], b.p[2]) < RIVER.level - 0.5, `aground at ${v}`); assert.ok(![...palms, ...figs].some((t) => Math.hypot(t.a - b.p[0], t.c - b.p[2]) < 2.6), `in a tree at ${v}`); }); assert.ok(far > 12, `${far} m`); });
  assert.equal(life(0, 'pale', 'green').run(1).L.g.boat.shown, false);
});
ok('whoever is spoken to there answers as Remet and stops for it; what is thrown is caught; and gone from, they are gone', () => {
  const G = life(0, 'pale', 'green'); G.run(1); const p = G.farm().find((q) => q.f.k === 0), S = p.body.S; G.who.p.x = S.p.x - 1.6; G.who.p.z = S.p.z; G.who.p.y = S.p.y; G.L.heed(20); G.run(2); assert.equal(G.L.g.with, p); assert.equal(G.L.doing(), 'hoer'); assert.equal(S.look, G.who.head); assert.ok(S.v < 0.1); assert.ok(G.L.marks([]).length >= 1);
  G.L.struck({ kind: 'ring', at: [S.p.x, 1, S.p.z], dir: [0, 0, 1], power: 1, thing: { mode: 'out', target: {} } }, null, null, []); assert.ok(G.said.includes('ring caught')); for (const kind of ['arrow', 'fire', 'arrow']) { G.run(1); G.L.struck({ kind, at: [S.p.x, 1, S.p.z], dir: [0, 0, 1], power: 1, thing: {} }, null, null, []); } G.run(30); assert.equal(G.L.g.ring, 0); G.run(60); assert.ok(G.farm().every((q) => Number.isFinite(q.body.S.p.x)));
  G.who.p = V3(-160, 0, 0); G.run(1); assert.equal(G.farm().length, 0); assert.equal(G.L.g.v, -1); assert.ok(G.L.list.filter((q) => q.stops).length > 20, 'the town has its people as before'); assert.equal(nearVillage(-160, 0), -1); assert.equal(FOLK.some((f) => f.farm), false);
});
setRiver(riverOn(Date.UTC(2026, 11, 26) - ERA));
console.log(`farm-life: ${n} checks passed`);
