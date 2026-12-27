// what rises by warm air: a paper lantern, a balloon that is ridden (src/game/things/hot-air.js, physics.js, things.js)
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { cleanBuild, parseBuild, readBuild, writeBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js'; import { advance, createBody } from '../src/game/body.js';
import { BURNER, HOTTEST, keeps, liftOf, skinOf, warm } from '../src/game/things/hot-air.js';
let passed = 0; const ok = (n, f) => { f(); passed += 1; console.log('  ✓ ' + n); };
const LANTERN = 'a paper lantern\ncanvas ball 0 .55 0 .5 bag lit';
const BALLOON = 'a balloon\ncanvas ball 0 12 0 7 bag\npine box 0 .1 0 1.4 .1 1.4\npine box 0 .6 -.7 1.4 1 .04\npine box 0 .6 .7 1.4 1 .04\npine box -.7 .6 0 .04 1 1.4\npine box .7 .6 0 .04 1 1.4\nrope log -.65 1 -.65 -2 5.5 -2 .02\nrope log .65 1 -.65 2 5.5 -2 .02\nrope log -.65 1 .65 -2 5.5 2 .02\nrope log .65 1 .65 2 5.5 2 .02';
const up = (text, { air = 1.225, wind = [2, 0, 1], floor = () => 0 } = {}) => { const T = createThings({ site: 'farm', here: { g: 9.81, air, burns: air > 0 }, floor, sea: null, wind }), t = T.build(readBuild(text), { p: [0, 0, 0], yaw: 0, spot: [0, 0, 0] }).t; return { T, t, b: () => T.bodies(t)[0] }; };
const run = (T, s, each = () => {}) => { for (let i = 0; i < s * 60; i++) { each(i / 60); T.step(1 / 60); T.events.length = 0; } };

ok('a bag is read, kept and written again; only a ball of cloth can be one', () => {
  const d = readBuild(LANTERN); assert.deepEqual([d.pieces[0].bag, d.pieces[0].lit], [true, true]); assert.equal(cleanBuild(JSON.parse(JSON.stringify(d))).pieces[0].bag, true); assert.match(writeBuild(d), /canvas ball 0 0?\.55 0 0?\.5 bag lit/);
  assert.equal(readBuild('x\noak ball 0 1 0 .5 bag').pieces[0].bag, undefined); assert.equal(cleanBuild({ name: 'x', pieces: [{ of: 'granite', form: 'ball', n: [0, 1, 0, 1], bag: true }] }).pieces[0].bag, undefined);
});
ok('the lift is the weight of the air it no longer holds, as a real balloon\'s is', () => {
  const V = 4 / 3 * Math.PI * 343; assert.ok(Math.abs(liftOf(7, 80) - 1.225 * V * (1 - 288 / 368)) < 0.01); assert.equal(liftOf(7, 0), 0); assert.equal(liftOf(7, 80, 0), 0); assert.ok(skinOf(7) < 45 && skinOf(0.5) < 0.1);
  let k = 0; for (let i = 0; i < 4000; i++) k = warm(k, 7, BURNER, 1.225, 0.25); assert.ok(k <= HOTTEST); for (let i = 0; i < 40000; i++) k = warm(k, 7, 0, 1.225, 0.25); assert.ok(k < 1, 'it cools'); assert.ok(keeps(7, 80) > 200 && keeps(7, 80) < 400);
});
ok('a paper lantern climbs with the wind while its wick burns, then cools and sinks', () => {
  const { T, t, b } = up(LANTERN); let least = 1; run(T, 60, () => { least = Math.min(least, b().R[4]); }); assert.ok(least > 0.9, 'held until it is warm, never rolled along the ground: ' + least); const y = b().p[1]; assert.ok(y > 30 && y < 120, String(y)); assert.ok(b().v[1] > 1 && b().v[1] < 3); assert.ok(b().R[4] > 0.95, 'upright'); assert.equal(T.how(t), 'aloft'); assert.ok(Math.hypot(b().p[0], b().p[2]) > 80); run(T, 340); const top = b().p[1]; run(T, 40); assert.ok(b().v[1] < -0.5); assert.ok(b().p[1] < top);
});
ok('where there is no air nothing rises', () => { const { T, b } = up(LANTERN, { air: 0 }); const y = b().p[1]; run(T, 60); assert.ok(Math.abs(b().p[1] - y) < 0.2); });
ok('a balloon stands staked in the wind until its air is warm; ridden, it goes up, along and down again with whoever is in it', () => {
  const { T, t, b } = up(BALLOON); run(T, 20); assert.ok(b().R[4] > 0.98, 'upright'); assert.ok(Math.hypot(b().p[0], b().p[2]) < 0.5); assert.equal(t.design.pieces.length, 10, 'no feet of oak');
  const me = createBody({ p: [0, 0.2, 0] }); me.world = { solve: (s) => Math.max(0, T.solve(s, 0).floor) }; let high = 0;
  const go = (s, want) => { for (let i = 0; i < s * 60; i++) { advance(me, { move: [0, 0], yaw: 0, pitch: 0 }, 1 / 60); const q = T.ballooning(); T.step(1 / 60, me, { push: [0, 0], paddle: T.paddling() ? [0, want(q)] : null, yaw: 0 }); T.events.length = 0; high = Math.max(high, q?.up || 0); } };
  go(1, () => 0); assert.ok(T.ballooning()); assert.ok(T.paddle(true, 0)); go(90, (q) => ((q?.rise ?? 0) < 1.5 ? 1 : 0)); assert.ok(high > 15, 'high ' + high); assert.ok(T.ballooning(), 'still in it'); go(120, () => -1);
  assert.ok(T.ballooning() && T.ballooning().up < 0.3, 'down again'); assert.ok(b().R[4] > 0.95); assert.ok(Math.hypot(me.p[0] - b().p[0], me.p[2] - b().p[2]) < 1.2); assert.ok(Math.hypot(me.p[0], me.p[2]) > 60, 'it went with the wind'); assert.equal(t.broke || 0, 0);
});
ok('on a hillside its basket is not given a foot of solid wood, which no balloon could lift (27 Dec 2026)', () => {
  const flat = up(BALLOON).b().m; for (const k of [0.1, 0.3]) { const { T, t, b } = up(BALLOON, { floor: (x) => k * x }); assert.ok(Math.abs(b().m - flat) < 1, `${b().m} kg, and ${flat} on the flat`); run(T, 10); assert.ok(b().R[4] > 0.9, 'it stands'); assert.equal(t.broke || 0, 0); assert.ok(b().lo - k * b().p[0] < 0.6, 'on the ground'); for (const x of b().parts) if (x.bag) x.over = 80; run(T, 8); assert.ok(b().lo > 3, 'and it goes up: ' + b().lo); }
});
ok('a drawbridge as a real Claude drew it: its gate stands, the winch raises the deck, the catch holds it', () => {
  const D = `a drawbridge\nturning about x at 0 0.3 -2 called deck\npine beam -0.9 0.3 -2 -0.9 0.3 1.95 0.2 0.06 times 10 0.2 0 0\noak beam -1 0.23 -1 1 0.23 -1 0.1 0.08\noak beam -1 0.23 0.8 1 0.23 0.8 0.1 0.08\niron log -1.35 0.3 -2 1.35 0.3 -2 0.04\nturning about x at 0 1 -3.5 called winch\niron log -0.95 1 -3.5 1.6 1 -3.5 0.04\noak log -0.6 1 -3.5 0.6 1 -3.5 0.08\noak log 1.5 0.2 -3.5 1.5 1.8 -3.5 0.03\noak log 1.5 1 -4.3 1.5 1 -2.7 0.03\nfixed\noak beam -1.3 0 -2.1 -1.3 5 -2.1 0.25 0.25\noak beam 1.3 0 -2.1 1.3 5 -2.1 0.25 0.25\noak beam -1.45 5 -2.1 1.45 5 -2.1 0.25 0.25\noak beam -1.3 0 -3.3 -1.3 3 -2.2 0.15 0.15\noak beam 1.3 0 -3.3 1.3 3 -2.2 0.15 0.15\niron pulley 0.85 4.725 -2.1 0.95 4.725 -2.1 0.15\niron pulley -0.95 4.725 -2.1 -0.85 4.725 -2.1 0.15\ngranite box 0 0.12 2 2.4 0.24 0.4\noak beam -0.8 0 -3.5 -0.8 1.2 -3.5 0.15 0.15\noak beam 0.8 0 -3.5 0.8 1.2 -3.5 0.15 0.15\ncord 0.9 0.33 1.9 over 0.9 4.725 -2.1 winds 0.5 1 -3.5\ncord -0.9 0.33 1.9 over -0.9 4.725 -2.1 winds -0.5 1 -3.5\nratchet winch\nstop deck 80`;
  const { T, t } = up(D, { wind: [2.6, 0, 4.2] }), P = T.physics, deck = () => T.bodies(t).find((b) => b.parts.length === 13), top = () => Math.max(...deck().at.flatMap((o) => o.v.map((v) => v[1]))); run(T, 3); assert.equal(T.how(t), 'standing'); assert.ok(top() < 0.6);
  const h = P.hinges.find((k) => k.work), v = h.B.at.flatMap((o) => o.v).filter((q) => q[1] < 1.2).reduce((a, c) => (Math.hypot(c[0], c[2]) > Math.hypot(a[0], a[2]) ? c : a)), me = { p: [v[0] + 0.4, 0, v[2]], v: [0, 0, 0], yaw: 0, grounded: true }; assert.ok(T.takeWheel(me.p));
  for (let i = 0; i < 1500; i++) { T.step(1 / 60, me, { paddle: [0, 1], yaw: 0 }); T.events.length = 0; } assert.ok(top() > 3, String(top())); T.paddle(false); run(T, 5); assert.ok(top() > 3, 'the catch holds'); assert.equal(T.how(t), 'standing');
});
ok('its AI is told how, and the page gives the burner to the board key', () => { assert.match(readFileSync(new URL('../src/build.mjs', import.meta.url), 'utf8'), /What FLIES BY WARM AIR/); assert.match(readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), /T\?\.ballooning\(\)/); });
console.log(`hot-air: ${passed} passed`);
