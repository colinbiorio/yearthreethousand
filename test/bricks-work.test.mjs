// What the bricks of Babylon are building (src/bricks-work.mjs, src/game/babylon/work.js): it goes by the Moon, the same for everybody, and
// nobody is told what it is before it is whole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { DAYS, WORKS, workAt, workTold } from '../src/bricks-work.mjs';
import { lunar } from '../src/feasts.mjs';
import { godAsk } from '../src/gods.mjs';
import { ERA } from '../src/game/solar/clock.js';

const three = new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: three, shortCircuit: true } : next(s, c)) });
const THREE = await import('three'), { SITE, brickAnimal, createWork } = await import('../src/game/babylon/work.js'), { ABOUT } = await import('../src/game/babylon/talk.js'), { near } = await import('../src/game/babylon/town.js'), { xz } = await import('../src/game/babylon/plan.js');
const DAY = 86400000, from = Date.parse('2026-12-27T09:00:00Z') - ERA;

test('two in every month, one after another, never fewer bricks than before, and each stands whole at least two days', () => {
  let was = null, whole = 0; const kinds = new Set();
  for (let h = 0; h < 400 * 24; h++) {
    const w = workAt(from + h * DAY / 24); assert.ok(w.laid >= 0 && w.laid <= 1); kinds.add(w.kind);
    if (was && w.n === was.n) assert.ok(w.laid >= was.laid && w.left <= was.left); else if (was) { assert.equal(w.n, was.n + 1); assert.ok(was.whole); assert.equal(w.day, 1); assert.ok(whole >= 47 || h < 24 * 16, `${whole} h`); whole = 0; }
    if (w.whole) whole++; assert.equal(w.whole, w.left === 0); was = w;
  }
  assert.equal(kinds.size, WORKS.length);
  assert.equal(lunar(from).day > 14, workAt(from).n % 2 !== 0);
});

test('they lay by daylight, and rest at night', () => {
  const noon = workAt(from), night = workAt(from + 12 * DAY / 24); assert.ok(noon.by && !night.by);
  assert.equal(night.laid, workAt(from + 15 * DAY / 24).laid);
});

test('the page says what it is only when it is whole; Libittu knows, and is told to keep it', () => {
  const say = ABOUT.libittu.work; for (const [, name] of WORKS) assert.ok(!say({ whole: false, name, left: 4 }).includes(name)); assert.match(say({ whole: false, name: 'a lion', left: 1 }), /tomorrow/); assert.match(say({ whole: true, name: 'a lion', left: 2 }), /a lion/);
  const days = Array.from({ length: 280 }, (_, i) => from + i * DAY); for (const t of days) { const w = workAt(t), noun = w.name.split(' ')[1], told = workTold(t); assert.equal(new RegExp(`\\b${noun}\\b`).test(told), w.whole, `${w.kind}: ${told}`); if (!w.whole) { assert.match(workTold(t, `is it ${w.name}?`), /guessed right/); assert.match(workTold(t, w.kind === 'horse' ? 'an ox?' : 'a horse?'), /guessed wrong/); } }
  assert.equal(workTold(undefined), ''); const ask = (id, say = 'what is that by the river?', at = from) => godAsk(id, { host: 'wren', why: 'said', say, at });
  assert.match(ask('libittu'), /is your riddle/); assert.match(ask('libittu', 'is it a lion?'), /guessed right/); assert.match(ask('massartu'), /does not say what it will be/); assert.doesNotMatch(ask('remet'), /building something of bricks/);
});

test('every animal comes out in bricks: four legs, a head that can turn, two eyes laid last', () => {
  for (const [kind] of WORKS) for (const lite of [false, true]) { const a = brickAnimal(kind, lite); assert.ok(a.cells.length > 900 && a.cells.length < 9000, `${kind} ${a.cells.length}`); assert.equal(a.legs.length, 4, kind); assert.ok(a.cells.some((c) => c.head)); assert.deepEqual(a.cells.slice(-2).map((c) => c.eye), [true, true], kind); assert.ok(a.cells.every((c) => Number.isFinite(c.x + c.y + c.z))); }
});

test('it is stood up, a brick is laid while somebody watches, and its legs are in the way; whole, it turns its head', () => {
  const [x, z] = xz(...SITE), who = { p: new THREE.Vector3(x + 12, 0, z + 6) }, told = [], U = { dress: (m) => m, material: () => new THREE.MeshBasicMaterial() }; let at = from;
  const W = createWork({ root: new THREE.Group(), S: U, lite: true, who, tell: (e) => told.push(e), now: () => at }), run = (s) => { for (let i = 0; i < s * 20; i++) W.update(0.05, 0); };
  run(0.1); const first = W.now.count; run(20); assert.ok(W.now.count > first, 'laid'); assert.ok(told.some((e) => e.type === 'brick')); const line = told.filter((e) => e.type === 'line'); assert.equal(line.length, 1); assert.equal(line[0].whole, false);
  const legs = () => { const s = new Set(); for (const i of [-8, 0, 8]) for (const j of [-8, 0, 8]) for (const b of near(x + i, z + j)) if (b.of === 'work') s.add(b); return s.size; }; assert.equal(legs(), 4);
  while (!workAt(at).whole) at += DAY; run(12); assert.equal(W.now.count, W.now.of); assert.ok(Math.abs(W.now.look) > 0.2, 'looks'); W.dispose(); assert.equal(legs(), 0);
});
