// It listens (src/notice.mjs createHeed): what the body does while somebody types or speaks, and when they stop. Run: node test/listens.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHeed, lookingAt, whatWasTyped, WAITS } from '../src/notice.mjs';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let n = 0; const ok = (what, fn) => { fn(); n++; console.log('  ✓ ' + what); };
const run = (h, seconds, s, on = true, hz = 60, each = () => {}) => { let o; for (let i = 0; i < seconds * hz; i++) { o = h.step(1 / hz, s, on); each(o); } return o; };
const typing = { typing: true, them: 0.6 };

ok('where a word ends, where a sentence does, and when it is all rubbed out', () => {
  let was = ''; const said = [...'It rained. All day'].map((c) => { const now = was + c, d = whatWasTyped(was, now); was = now; return d; });
  assert.deepEqual(said.map((d, i) => d && [i, d]).filter(Boolean), [[2, 'word'], [9, 'sentence'], [10, 'word'], [14, 'word']]);
  assert.equal(whatWasTyped('hello ', 'hello'), null); assert.equal(whatWasTyped('hello', ''), 'gone'); assert.equal(whatWasTyped('', ' '), null); assert.equal(whatWasTyped('why?', 'why??'), null); assert.equal(whatWasTyped(), null);
});
ok('it holds still while they go on, waits when they stop, and lets go slowly', () => {
  for (const hz of [20, 60, 120]) {
    const h = createHeed(); assert.equal(run(h, 1, {}, true, hz).heed, 0); assert.ok(run(h, 2, typing, true, hz).heed > 0.95); assert.equal(h.step(1 / hz, typing).waiting, false);
    const w = run(h, 2, {}, true, hz); assert.equal(w.waiting, true); assert.ok(w.heed > 0.7); assert.deepEqual(lookingAt({ waiting: true, thinking: 0 }), { x: 0, y: 0, care: 0.9 });
    let was = 1, most = 0; const e = run(h, WAITS + 8, {}, true, hz, (o) => { most = Math.max(most, (was - o.heed) * hz); was = o.heed; }); assert.equal(e.waiting, false); assert.equal(e.heed, 0);
  }
});
ok('a word runs across it once and is gone; fast typing does not make a storm of it', () => {
  const h = createHeed(); h.tell('word'); let top = 0, go = 0; run(h, 1, typing, true, 60, (o) => { top = Math.max(top, o.k[0]); assert.ok(o.go[0] >= go); go = o.go[0]; }); assert.ok(top > 0.02 && top <= 0.035);
  assert.deepEqual(run(h, 1, {}).k, [0, 0, 0]);
  const f = createHeed(); let begun = 0, was = [9, 9, 9]; for (let i = 0; i < 600; i++) { if (i % 4 === 0) f.tell('word'); const o = f.step(1 / 60, typing); o.go.forEach((g, j) => { if (g < was[j]) begun++; }); was = [...o.go]; assert.ok(o.k.reduce((a, b) => a + b) < 0.1); }
  assert.ok(begun <= 34, String(begun));
});
ok('what is sent goes into it whole, and its own turn is its own', () => {
  const h = createHeed(); run(h, 2, typing); h.tell('sent'); let top = 0; run(h, 1.2, { thinking: 1, typing: true }, true, 60, (o) => { top = Math.max(top, ...o.k); assert.equal(o.waiting, false); }); assert.ok(top > 0.09);
  assert.ok(run(h, 8, { voice: 0.5, them: 0.9 }).heed < 0.01); assert.deepEqual(h.step(1 / 60, { voice: 0.5 }).k, [0, 0, 0]);
  const g = createHeed(); run(g, 2, typing); g.tell('gone'); assert.equal(run(g, 0.1, {}).waiting, false);
});
ok('it nods where a sentence ends, typed or said, and not over and over', () => {
  const nods = (h, seconds, s, each) => { let c = 0, up = false; run(h, seconds, s, true, 60, (o) => { each?.(); if (o.nod > 0.5 && !up) c++; up = o.nod > 0.5; }); return c; };
  const h = createHeed(); h.tell('sentence'); assert.equal(nods(h, 3, typing), 1); let i = 0; assert.ok(nods(h, 6, typing, () => { if (i++ % 20 === 0) h.tell('sentence'); }) <= 4);
  const v = createHeed(); assert.equal(nods(v, 2, { them: 0.4 }), 0, 'it nodded over them'); assert.equal(v.step(1 / 60, { them: 0.4 }).below, false); assert.equal(nods(v, 2, { them: 0 }), 1); assert.equal(v.step(1 / 60, {}).waiting, true);
  const c = createHeed(); run(c, 0.2, { them: 0.4 }); assert.equal(nods(c, 2, {}), 0, 'a cough is not a sentence');
});
ok('a quiet room is not somebody speaking, and nothing that comes breaks it', () => {
  assert.equal(run(createHeed(), 4, { them: 0.05 }).heed, 0);
  const h = createHeed(); for (const s of [null, undefined, { them: NaN }, { them: Infinity, typing: 1 }]) for (const dt of [NaN, -1, 9, 0.016]) { const o = h.step(dt, s); for (const x of [o.heed, o.nod, ...o.go, ...o.k]) assert.ok(Number.isFinite(x)); }
});
ok('asked for less motion, or in somebody else’s room, it does none of it', () => {
  const h = createHeed(); h.tell('sentence'); run(h, 1, typing, false, 60, (o) => assert.deepEqual([o.heed, o.nod, ...o.k], [0, 0, 0, 0, 0]));
  assert.match(src('src/body.js'), /heeding\.step\(dt, sensed, on && !sensed\?\.away\)/);
});
ok('the dust and the web both wear it, and the line itself never leaves the box', () => {
  const b = src('src/body.js'), m = src('src/main.js'); assert.equal(b.split('uniform float uHeed; uniform vec3 uRingAt, uRingGo, uRingK;').length, 3); assert.equal(b.split('uHeed: uniforms.uHeed, uRingAt: uniforms.uRingAt').length, 3); assert.equal(b.split('dot(uRingK, exp(-off * off))').length, 3);
  assert.match(m, /if \(did\) body\.follow\(did\);/); assert.equal(m.split('body.follow(').length, 3); assert.match(m, /body\.follow\('sent'\)/); assert.doesNotMatch(src('src/notice.mjs'), /fetch\(|import /);
});
ok('what it hears reaches the lights, and is not lost inside a comment', () => {
  const said = src('src/body.js').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  for (const line of ['uniforms.uHeed.value =', 'uniforms.uRingGo.value.fromArray(h.go)', 'uniforms.uRingK.value.fromArray(h.k)', 'uniforms.uRingAt.value.set(']) assert.ok(said.includes(line), line);
});
console.log(`\n${n} checks passed.`);
