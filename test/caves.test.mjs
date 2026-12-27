// Caves: the same for everyone; every one can be walked from its mouth to its end and back; nobody in one is lifted through the rock.
import assert from 'node:assert/strict';
import { CAVES, dig, doorOf, growths, postsOf, karst, wildAt, named } from '../src/game/caves/hollow.mjs';
import { frameOf } from '../src/game/earth/lay.mjs';
import { createWorld } from '../src/game/world.js';
import { SHOWS } from '../src/show.mjs';
import { THERE_HINT, thereFrom } from '../src/there.mjs';
let n = 0; const ok = (name, f) => { f(); n++; console.log('  ✓', name); };
const lands = { slope: (x) => 60 + x * 0.35, flat: () => 30, hills: (x, z) => 80 + 25 * Math.sin(x / 70) + 20 * Math.cos(z / 90) };
const groundOf = (h) => ({ height: h, slope: (x, z, e = 0.5) => [(h(x + e, z) - h(x - e, z)) / (2 * e), (h(x, z + e) - h(x, z - e)) / (2 * e)] });

ok('every named cave can be walked to its end and out again, on a slope, on flat land and among hills', () => {
  for (const [name, h] of Object.entries(lands)) for (const c of CAVES) {
    const G = groundOf(h), k = dig(G, { ...c, at: [0, 0] }); k.posts = postsOf(growths(k)); assert.ok(k, `${name} ${c.id}`); const m = k.mouth, back = (d) => ({ x: k.way[0].x - Math.sin(m.yaw) * d, z: k.way[0].z - Math.cos(m.yaw) * d }), out = back(14 + k.way[0].w), p = [out.x, h(out.x, out.z), out.z], all = [k.way[0], ...k.way.slice(1), ...k.way.slice(0, -1).reverse(), out];
    for (const w of all) { let s = 0; for (; s < 400; s++) { const d = [w.x - p[0], w.z - p[2]], l = Math.hypot(...d); if (l < 0.5) break; p[0] += d[0] / l * 0.1; p[2] += d[1] / l * 0.1; const r = k.solve(p, 1.7, 0.3); if (r) { assert.ok(r[1] - r[0] >= 1.7, `${name} ${c.id} low`); assert.ok(Math.abs(r[0] - p[1]) < 1, `${name} ${c.id} a step of ${(r[0] - p[1]).toFixed(2)}`); p[1] = r[0]; } else { assert.ok(Math.abs(h(p[0], p[2]) - p[1]) < 1, `${name} ${c.id} over the rim ${(h(p[0], p[2]) - p[1]).toFixed(2)}`); p[1] = h(p[0], p[2]); } } assert.ok(s < 400, `${name} ${c.id} stuck`); } assert.equal(k.solve(p, 1.7, 0.3), null, 'out in the open');
  }
});
ok('the same for everyone, and nothing grows where one walks in water', () => {
  const G = groundOf(lands.hills); for (const c of CAVES) { const a = dig(G, { ...c, at: [0, 0] }), b = dig(G, { ...c, at: [0, 0] }); assert.deepEqual(a.way, b.way); assert.deepEqual(growths(a), growths(b)); assert.equal(growths(a).length > 0, c.kind !== 'lava', c.id); for (const g of growths(a)) assert.ok(g.every(Number.isFinite)); const d = doorOf(G, { ...c, at: [0, 0] }); assert.equal(d.yaw, a.mouth.yaw); }
});
ok('in the world: under the hill, not lifted out of it, and out in the open as before', () => {
  const h = lands.slope, G = { ...groundOf(h), floor: (x) => h(x), depth: () => 0, wall() {}, step: (a, b) => b, wet: () => false, lakeAt: () => false, clear: () => 1, hollows: [] }, k = dig(groundOf(h), { ...CAVES[2], at: [0, 0] }); G.hollows.push(k); const w = createWorld(), q = k.way.at(-3);
  w.ground = G; const s = { p: [q.x, k.field(q.x, q.z)[0], q.z], v: [0, 0, 0] }; s.was = [...s.p]; const y = s.p[1]; let r = w.solve(s); assert.ok(s.inCave && Math.abs(r - y) < 0.3, String(r)); s.p[1] = k.field(q.x, q.z)[1] - 0.5; w.solve(s); assert.ok(s.p[1] + 1.7 <= k.field(s.p[0], s.p[2])[1] + 0.01, 'a head kept under the roof'); s.p[1] = y;
  const field = k.solve; k.solve = () => null; r = w.solve(s); assert.ok(s.inCave && r < h(q.x) - 5, 'whatever fails, they stay where they stood'); k.solve = field;
  const o = { p: [q.x, h(q.x), q.z], v: [0, 0, 0] }; o.was = [...o.p]; r = w.solve(o); assert.ok(!o.inCave && Math.abs(r - h(q.x)) < 0.01, 'on the hill over it');
});
ok('the unnamed ones are only in countries known for them, one to a square at most', () => {
  assert.ok(karst(45.8, 14.2) && !karst(60, 10) && !karst(0, -140)); const F = frameOf(45.5, 14.5), ids = new Set(); let some = 0; for (let x = -20000; x < 20000; x += 1200) for (let z = -20000; z < 20000; z += 1200) { const c = wildAt(F, x, z); if (c) { some++; ids.add(c.id); assert.ok(karst(c.lat, c.lon)); } } assert.ok(ids.size > 40 && some > ids.size, String(ids.size));
  assert.equal(wildAt(frameOf(60, 10), 0, 0), null); assert.ok(named(F).some((c) => c.id === 'postojna'));
});
ok('its AI can take them to two, and is told truly what is real there', () => {
  for (const s of Object.values(SHOWS)) if (s.cave) { const c = CAVES.find((x) => x.id === s.cave); assert.ok(c && c.lat === s.lat && c.lon === s.lon); }
  const t = (cave) => thereFrom({ place: 'earth', light: 'pale', body: 'human', doing: 'walk', spot: { lat: -38.26, lon: 175.1, up: 60, is: 'wood', cave } }), inside = THERE_HINT('Ann', t({ id: 'waitomo', kind: 'glow', in: true }));
  assert.match(inside, /they are inside a limestone cave whose roof is alive/); assert.match(inside, /Waitomo: the place is real, how its passages go was made here/); assert.equal(t({ id: 'constructor', kind: '__proto__' }).spot.cave, undefined); assert.equal(t({ id: '<<x>>', kind: 'stone' }).spot.cave.id, '');
});
console.log(`caves: ${n} checks passed`);
