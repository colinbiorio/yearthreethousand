// The tune of the days, which the bells of Zhouyuan have (src/day-tune.mjs, src/game/zhou/zhong.js, score.js): one note longer every dawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { CALLED, tuneAt, tuneOf, tuneTold } from '../src/day-tune.mjs';
import { ACTS, godAsk, readGod } from '../src/gods.mjs';
import { ERA } from '../src/game/solar/clock.js';

const three = new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => (s === 'three' ? { url: three, shortCircuit: true } : next(s, c)) });
const THREE = await import('three'), { createZhong } = await import('../src/game/zhou/zhong.js'), { ABOUT } = await import('../src/game/zhou/talk.js');
const DAY = 86400000, from = Date.parse('2026-12-27T05:00:00Z') - ERA;

test('every day one note is added, and those before it stay as they were; after sixty another is begun', () => {
  let was = tuneAt(from); assert.equal(was.day, 4); let begun = 0;
  for (let i = 1; i < 400; i++) { const t = tuneAt(from + i * DAY); if (t.round === was.round) { assert.equal(t.day, was.day + 1); assert.deepEqual(t.notes.slice(0, -1), was.notes); } else { begun++; assert.ok(was.whole); assert.equal(t.day, 1); assert.equal(t.round, was.round + 1); assert.notDeepEqual(tuneOf(t.round), tuneOf(was.round)); } assert.equal(t.notes.length, t.day); was = t; }
  assert.equal(begun, 6);
});

test('it changes at dawn there, not at midnight, and once a day', () => {
  let changes = 0, hour = 0; for (let h = 1; h <= 24; h++) if (tuneAt(from + h * DAY / 24).day !== tuneAt(from + (h - 1) * DAY / 24).day) { changes++; hour = h; }
  assert.equal(changes, 1); const there = (5 + hour + 107.87 / 15) % 24; assert.ok(there >= 6 && there < 7.1, `${there}`);
});

test('a tune is sixty notes that a voice could follow, ends low, and its first line comes back', () => {
  for (let r = 0; r < 300; r++) { const t = tuneOf(r); assert.equal(t.length, 60); assert.ok(t.every(([n, b]) => n >= 0 && n < 6 && b >= 1 && b <= 4)); assert.equal(t[59][0], 0); assert.deepEqual(t.slice(0, 10), t.slice(40, 50)); let leaps = 0; for (let i = 1; i < 60; i++) if (Math.abs(t[i][0] - t[i - 1][0]) > 3) leaps++; assert.ok(leaps < 6, `${r}: ${leaps}`); assert.ok(new Set(t.map(([n]) => n)).size >= 4); }
});

test('Zhong is told of it, and not of tomorrow', () => {
  const told = tuneTold(from), t = tuneAt(from); assert.match(told, /dingmao, day 4 of sixty/); assert.ok(told.includes(`its note is ${CALLED[t.today]}`)); assert.match(told, /number 5, and you do not know/); assert.equal(tuneTold(undefined), ''); assert.match(tuneTold(from, 'what do you ring all day?'), /do: tune/); assert.doesNotMatch(tuneTold(from, 'hello'), /do: tune/); assert.ok(ACTS.zhong.tune);
  const read = readGod('zhong', 'notes: mi, sol\ndo: tune\nmeans: here it is'); assert.deepEqual([read.acts, read.shapes], [['tune'], []]); assert.equal(readGod('zhong', 'notes: mi, sol\ndo: ring').shapes.length, 1);
  assert.match(godAsk('zhong', { host: 'wren', why: 'said', say: 'hello', at: from }), /tune of the days/); assert.doesNotMatch(godAsk('mu', { host: 'wren', why: 'said', say: 'hello', at: from }), /tune of the days/);
});

test('they ring it when asked, today\'s note last; each leaves its light; a word from them, or going away, ends it', () => {
  const S = { U: {}, dress: (m) => m, material: () => new THREE.MeshBasicMaterial() }, make = () => { const who = { p: new THREE.Vector3(), still: 0 }, told = [], Z = createZhong({ root: new THREE.Group(), S, lite: true, who, tell: (e) => told.push(e), rand: (a = 1, b = null) => (b === null ? a * 0.5 : (a + b) / 2) }); who.p.set(Z.p.x + 6, Z.p.y, Z.p.z); let t = 0; return { who, told, Z, run: (s) => { for (let i = 0; i < s * 30; i++) Z.update(1 / 30, t += 1 / 30); } }; };
  const a = make(); a.run(4); a.told.length = 0; a.Z.does.tune(); const n = a.Z.g.tune.notes, secs = n.reduce((s, q) => s + q[1], 0) * 0.34 + 3; a.run(secs); assert.deepEqual(a.told.filter((e) => e.type === 'bell').slice(0, n.length).map((e) => e.of), n.map((q) => q[0])); const line = a.told.find((e) => e.of === 'tune'); assert.equal(line.day, n.length); assert.match(ABOUT.zhong.tune(line), /tomorrow/); assert.equal([...a.Z.score.lit].filter(Boolean).length, n.length); a.run(14); assert.ok(!a.Z.score.on);
  const b = make(); b.run(4); b.Z.does.tune(); b.run(0.5); b.Z.speak(4); assert.ok(!b.Z.g.tune && !b.Z.g.queue.length); b.Z.does.tune(); b.who.p.x += 200; b.run(0.2); assert.ok(!b.Z.g.tune);
  const c = make(); c.who.still = 9; c.run(8); assert.ok(c.Z.g.heard, 'unasked, for whoever stays'); a.Z.dispose();
});
