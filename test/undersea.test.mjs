// Under the sea, and the northern lights: what stands where, the same for everyone; going down and coming up; the floor the survey leaves out.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../src/game/sea/bed.mjs';
import * as A from '../src/game/earth/aurora.mjs';
import { createBody, stepBody, DIVE } from '../src/game/body.js';
import { createWorld } from '../src/game/world.js';
import { blanksOf, createEarthGround, frozen, SEAZ, sewn } from '../src/game/earth/ground.js';
import { HEAD, SIDE, frameOf, packRaw, stepAt, unpackRaw } from '../src/game/earth/lay.mjs';
import { createDeep } from '../src/game/sea/deep.js';
const IDLE = { move: [0, 0], yaw: 0, pitch: 0 }; let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓', name); };
const bottom = (lat, lon, h) => ({ frame: frameOf(lat, lon), height: (x, z) => (typeof h === 'function' ? h(x, z) : h), slope: () => [0, 0], deep: true });
const all = (g, m = 4) => { const c = {}; for (let i = -m; i < m; i++) for (let j = -m; j < m; j++) for (const [k, L] of Object.entries(B.pieceOf(g, i, j))) c[k] = (c[k] || 0) + L.length / 7; return c; };

await ok('coral where the sea is warm and light, kelp where it is cold, nothing that grows by light in the deep', () => {
  const reef = all(bottom(-16.4, 146, -10)), kelp = all(bottom(36.6, -121.9, -12)), deep = all(bottom(25, -60, -5000)), ice = all(bottom(70, -30, -10));
  assert.ok(reef.stag > 100 && reef.brain > 50 && !reef.kelp, JSON.stringify(reef)); assert.ok(kelp.kelp > 50 && !kelp.stag, JSON.stringify(kelp)); assert.deepEqual(Object.keys(deep).filter((k) => k !== 'stone'), []); assert.ok(!ice.stag);
  assert.deepEqual(B.pieceOf(bottom(-16.4, 146, -10), 3, -2), B.pieceOf(bottom(-16.4, 146, -10), 3, -2)); assert.deepEqual(B.pieceOf(bottom(-16.4, 146, 4), 3, -2), {}, 'dry land');
  for (const L of Object.values(B.pieceOf(bottom(-16.4, 146, -10), 0, 0))) assert.ok(L.length % 7 === 0 && L.every(Number.isFinite));
});
await ok('who passes belongs to that depth, and never swims in the ground or out of the water', () => {
  const g = bottom(9, -104, -2500), who = (deep) => { const s = new Set(); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) for (const o of B.shoalsOf(g, i, j, deep)) { s.add(o.who); if (o.d !== null) assert.ok(o.d > 1 && o.d < 2500, `${o.who} ${o.d}`); } return s; };
  const up = who(10), mid = who(600), low = who(2450); assert.ok(up.has('sardine') && !up.has('angler')); assert.ok(mid.has('lantern') && !mid.has('sardine')); assert.ok(low.has('angler') && !low.has('whale'), [...low].join());
  assert.deepEqual(B.shoalsOf(bottom(9, -104, -1), 0, 0, 0), []); for (const f of Object.values(B.FOLK)) assert.ok(f.long > 0 && f.n[0] <= f.n[1] && (f.over || f.deep));
});
await ok('the light goes, red first; it grows cold; and it is said once on the way', () => {
  const [r, , b] = B.lightAt(20); assert.ok(r < 0.15 && b > 0.5); assert.ok(B.lightAt(1000).every((v) => v < 1e-4)); assert.ok(B.warmAt(10, -100, 0) > 20 && B.warmAt(10, -100, 2500) < 4); assert.match(B.depthLine(12, -16, 146), /^12 m under the sea · \d+ °C$/); assert.equal(B.depthLine(0.2, 0, 0), '');
  const D = createDeep(); assert.equal(D.line(20), ''); assert.match(D.line(45), /red/); assert.equal(D.line(46), ''); assert.match(D.line(250), /light/);
  assert.equal(B.ventsBy(frameOf(26, -45)).map((v) => v.id).join(), 'tag'); assert.equal(B.ventsBy(frameOf(40, 0)).length, 0);
});
await ok('down from the face of the water, where the eye looks, to the floor and no further; and up again', () => {
  const G = { ...bottom(-16, 146, -12), floor: () => -1.35, depth: () => 12, wall: () => null, step: (a, b) => b }, w = createWorld(); w.ground = G; const s = createBody({}); s.world = w; s.p = [0, -1.35, 0]; s.grounded = true; const go = (inp, k) => { for (let i = 0; i < k; i++) stepBody(s, { ...IDLE, ...inp }, 1 / 60); };
  go({}, 5); assert.ok(s.swim && !s.under, 'it swims'); go({ down: true }, 30); assert.ok(s.under && s.p[1] < -1.6, String(s.p[1])); assert.equal(s.mode, 'survival', 'anyone may dive'); go({ down: true }, 600); assert.ok(Math.abs(s.p[1] + 12) < 0.02, String(s.p[1]));
  go({}, 60); assert.ok(s.under && Math.hypot(...s.v) < 0.01, 'it hangs there'); go({ up: true, jump: true }, 600); assert.ok(!s.under && !s.flying && Math.abs(s.p[1] + DIVE.float) < 0.02, String(s.p[1]));
  G.deep = false; go({ down: true }, 60); assert.ok(!s.under, 'water that cannot be gone into');
});
const packed = (rule, z) => { const h = new Float32Array(SIDE * SIDE); for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) h[j * SIDE + i] = rule(i, j); const step = stepAt(z), head = new Uint8Array(HEAD); head[0] = 89; head[1] = 51; new DataView(head.buffer).setFloat32(4, step, true); const raw = packRaw(h, new Uint8Array(SIDE * SIDE), step), o = new Uint8Array(HEAD + raw.length); o.set(head); o.set(raw, HEAD); return o; };
const groundOf = async (rule) => { const G = createEarthGround({ lat: 25, lon: -60, open: async (u) => u, get: async (key) => { const z = +key.split('/').slice(-3)[0], b = packed((i, j) => rule(z, i, j), z); return { ok: true, status: 200, arrayBuffer: async () => b.buffer }; } }); await G.ready(0, 0); return G; };
await ok('where the fine survey knows nothing of the sea, its floor is the coarser one\'s; land is as it was', async () => {
  const sea = await groundOf((z) => (z >= 10 ? 0 : -3000)); assert.ok(Math.abs(sea.height(0, 0) + 3000) < 80, String(sea.height(0, 0)));
  const face = await groundOf((z) => (z >= 10 ? 1.1 : -40)); assert.ok(face.height(0, 0) < -20, `the face of the sea written as land: ${face.height(0, 0)}`);
  const land = await groundOf(() => 640), low = await groundOf(() => 1.5); assert.ok(Math.abs(land.height(0, 0) - 640) < 20); assert.ok(low.height(0, 0) > 0.5, 'a low shore stays land');
  assert.equal(blanksOf(new Float32Array(SIDE * SIDE), 9), null); assert.equal(blanksOf(new Float32Array(SIDE * SIDE).fill(5), 14), null); assert.equal(SEAZ, 9);
});
await ok('the northern lights stand in a ring round the old pole, and nobody sees them from Egypt', () => {
  const m = A.magnetic(A.POLE.lat, A.POLE.lon); assert.ok(m.lat > 89.99); assert.ok(A.magnetic(-A.POLE.lat, A.POLE.lon - 180).lat < -89.99, 'and the southern across from it');
  for (const [lat, lon] of [[64.13, -17], [62, 129.7], [64.8, -147.7]]) assert.ok(A.everOver(lat, lon) && A.arcsOver(lat, lon, 0.5), `${lat}`); for (const [lat, lon] of [[25.7, 32.6], [40, -74], [0, 0], [-33, 151]]) assert.ok(!A.everOver(lat, lon) && !A.arcsOver(lat, lon, 1));
  let least = 9, most = 0; for (let i = 0; i < 4000; i++) { const r = A.restless(-9e13 + i * 9e5); least = Math.min(least, r); most = Math.max(most, r); assert.ok(Math.abs(r - A.restless(-9e13 + i * 9e5 + 1000)) < 0.01, 'it never jumps'); } assert.ok(least >= 0.25 && most <= 1 && most > 0.7);
});
await ok('nothing of it is fetched before it is wanted, and nothing of it flickers', () => {
  const land = readFileSync(new URL('../src/game/earth/land.js', import.meta.url), 'utf8'), view = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), a = readFileSync(new URL('../src/game/earth/aurora.js', import.meta.url), 'utf8');
  assert.ok(!/^import .*(under|aurora)\.js'/m.test(land) && /import\('\.\/aurora\.js'\)/.test(land) && /import\('\.\.\/sea\/under\.js'\)/.test(land)); assert.ok(!/^import .*sea\//m.test(view) && /import\('\.\/sea\/deep\.js'\)/.test(view));
  for (const [, k] of a.matchAll(/(?:[+-]|\*) ?t \* ([\d.]+)/g)) assert.ok(+k < 1, `a pattern goes by ${k} times a second`);
});
await ok('the ice of Antarctica has no torn strip in it, and its flat shelves are no lakes; a true cliff elsewhere stands', () => {
  const torn = () => { const h = new Float32Array(SIDE * SIDE).fill(2880); for (let j = 0; j < SIDE; j++) for (const [i, v] of [[100, 700], [101, -3900], [102, -8400], [103, -8400], [104, -3900], [105, 700]]) h[j * SIDE + i] = v; return h; };
  const mid = sewn(torn(), 12, 3369); assert.ok(Math.min(...mid) > 2879 && Math.max(...mid) < 2881); assert.ok(Math.min(...sewn(torn(), 12, 1089)) < -8000, 'only down there');
  const edge = new Float32Array(SIDE * SIDE).fill(2880); for (let j = 0; j < SIDE; j++) for (let i = SIDE - 6; i < SIDE; i++) edge[j * SIDE + i] = 2880 - 2200 * (i - SIDE + 7); assert.ok(Math.min(...sewn(edge, 12, 3369)) > 2879, 'at the edge of a square');
  const slope = Float32Array.from({ length: SIDE * SIDE }, (_, k) => (k % SIDE) * 30); assert.deepEqual([...sewn(slope.slice(), 12, 3369)], [...slope], 'a mountain is left as it is');
  assert.ok(frozen(-80, 50) && frozen(72, 3000)); assert.ok(!frozen(46.5, 372) && !frozen(61, 5) && !frozen(-16, 3812));
});
console.log(`sea: ${n} checks passed`);
