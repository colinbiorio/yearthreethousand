// changing what stands: moved, copied, made of something else, drawn out, and taken back (src/game/things/change.js)
import assert from 'node:assert/strict';
import { buildFrom, parseBuild, readBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { look } from '../src/game/things/hand.js';
import { alongTo, change, createPast, madeOf, setWhole, sideOf, stretch, wayOut, whole } from '../src/game/things/change.js';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
const TABLE = 'a table\noak beam -.7 0 -.4 -.7 .7 -.4 .08 .08 times 2 1.4 0 0\noak beam -.7 0 .4 -.7 .7 .4 .08 .08 times 2 1.4 0 0\noak box 0 .73 0 1.6 .06 1';
const MILL = 'a windmill\noak post 0 0 0 0 3 0 .2 .2\noak box 0 .05 0 1.8 .1 1.8\nturning about z at 0 2.8 .3\noak log 0 2.8 -.1 0 2.8 .6 .08\npine beam 0 1.3 .45 0 4.3 .45 .06 .06';
const yard = (floor = () => 0) => { const T = createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor, sea: null, wind: [0, 0, 0] }), past = createPast(), run = (s) => { for (let i = 0; i < s * 60; i++) { T.step(1 / 60); T.events.length = 0; } }; const up = (d, x = 0, z = 0, yaw = 0) => { const r = T.build(readBuild(d), { p: [x, 0, z], yaw, spot: [x, z, yaw] }); assert.equal(r.did, 'up'); run(2); return r.t; }; return { T, past, run, up }; };
const mid = (T, t) => T.bodies(t).reduce((a, b) => (b.m > a.m ? b : a)).p;
ok('a whole thing is moved, stands there, and one undo puts it back where it was', () => {
  const { T, past, run, up } = yard(), t = up(TABLE), was = [...mid(T, t)], r = past.of(T, 'moved', () => setWhole(T, t, [6, 0, 2], 0.8)); assert.equal(r.did, 'up'); run(2); assert.equal(T.list.length, 1); assert.equal(T.list[0].name, 'a table'); assert.ok(Math.abs(mid(T, T.list[0])[0] - 6) < 0.05); assert.equal(T.how(T.list[0]), 'standing');
  assert.equal(past.back(T), 'moved'); run(2); assert.equal(T.list.length, 1); assert.equal(T.list[0], t); mid(T, t).forEach((v, k) => assert.ok(Math.abs(v - was[k]) < 0.01)); assert.equal(T.how(t), 'standing'); assert.equal(past.back(T), null);
});
ok('a copy has its own name, and the first stays', () => {
  const { T, past, up } = yard(), t = up(TABLE); past.of(T, 'copied', () => setWhole(T, t, [4, 0, 0], 0, true)); past.of(T, 'copied', () => setWhole(T, t, [-4, 0, 0], 0, true)); assert.deepEqual(T.list.map((x) => x.name), ['a table', 'a table 2', 'a table 3']); assert.equal(T.named('a table'), t); assert.equal(T.named('the table 2').name, 'a table 2'); past.back(T); assert.equal(T.list.length, 2);
});
ok('where something stands already it is not put, and nothing has changed', () => {
  const { T, past, up } = yard(), t = up(TABLE); up('a block\ngranite box 0 6 0 16 12 16', 14, 0); const was = [...mid(T, t)], r = past.of(T, 'moved', () => setWhole(T, t, [14, 0, 0], 0)); assert.notEqual(r.did, 'up'); assert.ok(T.list.includes(t)); assert.deepEqual(mid(T, t), was); assert.equal(past.size, 0);
});
ok('made of something else: one piece, or all of it; its weight goes with it, and undo brings the oak back', () => {
  const { T, past, up } = yard(), t = up(TABLE), kg = t.kg; past.of(T, 'made', () => madeOf(T, t, 4, 'granite')); assert.equal(t.design.pieces.filter((p) => p.of === 'granite').length, 1); assert.ok(t.kg > kg * 2); past.of(T, 'made', () => madeOf(T, t, null, 'iron')); assert.ok(t.design.pieces.every((p) => p.of === 'iron')); past.back(T); past.back(T); assert.ok(t.design.pieces.every((p) => p.of === 'oak')); assert.equal(t.kg, kg);
});
ok('a side is drawn out to where they look, turned as the thing may be, and the other side stays', () => {
  for (const yaw of [0, 0.7, 2]) { const { T, past, run, up } = yard(), t = up('a wall\noak box 0 1 0 3 2 .2 30 0 0', 0, 0, yaw), o = T.bodies(t)[0].at[0], out = [o.m[0], o.m[3], o.m[6]], from = o.p.map((v, k) => v + out[k] * 4), d = out.map((v) => -v), h = look(T, from, d, () => 0), side = sideOf(h); assert.equal(side.k, 0); const w = wayOut(side); w.forEach((v, k) => assert.ok(Math.abs(v - out[k]) < 1e-6));
    const far = o.p.map((v, k) => v - out[k] * 1.5), eye = [h.p[0] + w[0] * 1.2 + w[2] * 5, 1.7, h.p[2] + w[2] * 1.2 - w[0] * 5], to = h.p.map((v, k) => v + w[k] * 1.2), l = Math.hypot(...to.map((v, k) => v - eye[k])), by = alongTo(h.p, w, eye, to.map((v, k) => (v - eye[k]) / l)); assert.ok(Math.abs(by - 1.2) < 1e-6, String(by));
    assert.equal(past.of(T, 'drawn out', () => stretch(T, t, h.i, side, by)).did, 'up'); assert.ok(Math.abs(t.design.pieces[0].n[3] - 4.2) < 0.002); const O = T.bodies(t)[0].at[0], end = O.p.map((v, k) => v - out[k] * 2.1); end.forEach((v, k) => assert.ok(Math.abs(v - far[k]) < 0.02, `${yaw} ${end} ${far}`)); run(1); assert.equal(T.how(t), 'standing'); }
});
ok('a post is drawn out by its end; a ball has no side', () => {
  const { T, up } = yard(), t = up('a post\noak post 0 0 0 0 2 0 .4 .4'), h = look(T, [0, 5, 0], [0, -1, 0], () => 0), s = sideOf(h); assert.equal(s.s, 1); assert.equal(stretch(T, t, 0, s, 1).did, 'up'); assert.ok(Math.abs(t.design.pieces[0].n[4] - 3) < 0.01); const u = up('a ball\noak ball 0 .5 0 .5', 5, 0); assert.equal(sideOf(look(T, [5, 4, 0], [0, -1, 0], () => 0)), null); assert.ok(u);
});
ok('what turns is moved whole, and undo gives it its hinge back', () => {
  const { T, past, run, up } = yard(), t = up(MILL), n = T.physics.hinges.length; assert.ok(n >= 1); past.of(T, 'moved', () => setWhole(T, t, [8, 0, 0], 0)); assert.equal(T.physics.hinges.length, n); past.back(T); assert.equal(T.physics.hinges.length, n); run(3); assert.equal(T.bodies(t).length, 2); assert.equal(T.how(t), 'standing'); assert.ok(whole(T, t).reach > 0.8);
});
ok('what its AI builds or changes is taken back the same way, and what happened elsewhere stays', () => {
  const { T, past, up } = yard(), t = up(TABLE); past.of(T, 'built', () => T.build(readBuild('a stool\npine box 0 .2 0 .4 .4 .4'), { p: [5, 0, 0], yaw: 0, spot: [5, 0, 0] })); const late = up('a crate\npine box 0 .3 0 .6 .6 .6', -5, 0); past.back(T); assert.deepEqual(T.list, [t, late]);
  past.of(T, 'taken down', () => { T.remove(t); return true; }); assert.equal(T.list.length, 1); past.back(T); assert.ok(T.list.includes(t)); assert.equal(T.how(t), 'standing');
});
const said = (l) => buildFrom(parseBuild(`<<${'change'}: a table\n${l}>>`))?.change;
ok('its AI says it in a line: all of brick, 1-2 of iron; and what is no stuff is not taken', () => {
  const { T, up } = yard(), t = up(TABLE); assert.equal(change(T, t, said('all of brick')).did, 'up'); assert.ok(t.design.pieces.every((p) => p.of === 'brick')); change(T, t, said('1-2 of iron')); assert.deepEqual(t.design.pieces.map((p) => p.of), ['iron', 'iron', 'brick', 'brick', 'brick']); assert.equal(said('all of cheese') ?? null, null);
});
ok('left, right, nearer and farther are as its person looks', () => {
  for (const [w, x, z] of [['left', 1, 0], ['right', -1, 0], ['farther', 0, 1], ['nearer', 0, -1]]) { const { T, past, up } = yard(), t = up(TABLE), r = past.of(T, 'changed', () => change(T, t, said(`move ${w} 5`), 0)); assert.equal(r.did, 'up'); const m = mid(T, r.t); assert.ok(Math.abs(m[0] - 5 * x) < 0.05 && Math.abs(m[2] - 5 * z) < 0.05, `${w} ${m}`); }
  const { T, past, up } = yard(), t = up(TABLE); past.of(T, 'changed', () => change(T, t, said('all of oak\n5: pine box 0 .73 0 2 .06 1\ncopy right 4 turn 90'), 0)); assert.equal(T.list.length, 2); past.back(T); assert.equal(T.list.length, 1); assert.equal(T.list[0].design.pieces[4].n[3], 1.6, 'all that one answer changed is one change');
});
ok('undo is a word of its own, and a village is taken back at once', () => {
  assert.deepEqual(buildFrom(parseBuild('There. <<undo>>')), { undo: true }); const { T, past } = yard(), set = {}; for (const x of [0, 4, 8]) past.of(T, 'a village', () => T.build(readBuild(TABLE), { p: [x, 0, 0], yaw: 0, spot: [x, 0, 0] }), set); assert.equal(T.list.length, 3); assert.equal(past.size, 1); past.back(T); assert.equal(T.list.length, 0);
});
console.log(`change: ${passed} passed`);
