// a glider: a wing that is held up by the air it meets, and a person under it (src/game/things/wing.js, physics.js, things.js)
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { cleanBuild, readBuild, writeBuild } from '../src/build.mjs'; import { createThings } from '../src/game/things/things.js'; import { advance, createBody } from '../src/game/body.js';
import { STALL, lifts, rises } from '../src/game/things/wing.js';
let passed = 0; const ok = (n, f) => { f(); passed += 1; console.log('  ✓ ' + n); };
const GLIDER = 'a hang glider\ncanvas box 0 2.1 0 9 .02 2 wing\nbamboo log -4.5 2.07 -.9 4.5 2.07 -.9 .025\nbamboo log -4.5 2.07 .9 4.5 2.07 .9 .025\nbamboo log 0 2.07 -1 0 2.07 1 .025\nbamboo log -.35 .9 -.3 0 2.05 0 .02\nbamboo log .35 .9 -.3 0 2.05 0 .02\nbamboo log -.4 .9 -.3 .4 .9 -.3 .02';
const hill = (x, z) => (z > 0 ? 60 : z > -150 ? 60 + z * 0.4 : 0);
const fly = ({ wind = [0, 0, 0], air = 1.225, floor = hill, secs = 60, design = GLIDER, ask = (s) => (s < 4 ? [0, 1] : [0, 0]) } = {}) => {
  const T = createThings({ site: 'farm', here: { g: 9.81, air, burns: air > 0 }, floor, sea: null, wind }), t = T.build(readBuild(design), { p: [0, 60, 3], yaw: 0, spot: [0, 3, 0] }).t; for (let i = 0; i < 180; i++) T.step(1 / 60); T.events.length = 0;
  const me = createBody({ p: [0, floor(0, 4), 4] }), log = []; me.world = { solve: (s) => Math.max(floor(s.p[0], s.p[2]), T.solve(s, floor(s.p[0], s.p[2])).floor) }; const took = T.takeGlider(me.p);
  for (let i = 0; i < secs * 60; i++) { advance(me, { move: [0, 0], yaw: 0, pitch: 0 }, 1 / 60); const q = T.gliding(); T.step(1 / 60, me, { push: [0, 0], paddle: ask(i / 60, q), yaw: 0 }); T.events.length = 0; const g = T.gliding(); if (g) log.push({ s: i / 60, p: [...me.p], high: g.high, speed: g.speed, on: g.on, rise: g.rise, how: T.how(t) }); } return { T, t, me, log, took };
};
const mean = (l, k) => l.reduce((n, x) => n + x[k], 0) / l.length;

ok('a wing is read, kept and written again; only a sheet of cloth can be one', () => { const d = readBuild(GLIDER); assert.equal(d.pieces[0].wing, true); assert.equal(cleanBuild(JSON.parse(JSON.stringify(d))).pieces[0].wing, true); assert.match(writeBuild(d), /canvas box 0 2\.1 0 9 0?\.02 2 wing/); assert.equal(readBuild('x\noak box 0 2 0 9 .1 2 wing').pieces[0].wing, undefined); });
ok('a wing lifts more the more it is tipped, until it stalls; a long narrow one is held back less', () => { assert.ok(lifts(0.15, 5).up > lifts(0.05, 5).up); assert.ok(lifts(STALL + 0.15, 5).up < lifts(STALL - 0.05, 5).up); assert.ok(lifts(STALL + 0.15, 5).back > 3 * lifts(0.15, 5).back); assert.ok(lifts(0.15, 8).up / lifts(0.15, 8).back > lifts(0.15, 3).up / lifts(0.15, 3).back); });
ok('run off a hill in still air it glides about as a real one does, and is landed on its feet', () => {
  const { log, took, t, me } = fly(); assert.ok(took); const air = log.filter((x) => x.s > 20 && x.s < 38 && !x.on); assert.ok(air.length > 900); const v = mean(air, 'speed'), sink = -mean(air, 'rise'); assert.ok(v > 8 && v < 13, 'speed ' + v); assert.ok(sink > 0.7 && sink < 1.8, 'sink ' + sink); assert.ok(v / sink > 6 && v / sink < 14, 'glide ' + v / sink); assert.equal(air[0].how, 'gliding');
  assert.ok(log.at(-1).on); assert.ok(me.p[2] < -350, 'far from the hill'); assert.ok(Math.abs(me.p[1]) < 0.3); assert.equal(t.broke || 0, 0);
});
ok('pulled in it goes faster and down sooner; pushed out it goes slower, and is not dropped', () => {
  const at = (a) => fly({ secs: 26, ask: (s) => (s < 4 ? [0, 1] : s < 10 ? [0, 0] : [0, a]) }).log.filter((x) => x.s > 13 && !x.on), fast = at(1), slow = at(-1), trim = at(0); assert.ok(mean(fast, 'speed') > mean(trim, 'speed') + 2); assert.ok(mean(slow, 'speed') < mean(trim, 'speed') - 0.3); assert.ok(-mean(slow, 'rise') < 3, 'sinks ' + -mean(slow, 'rise')); assert.ok(-mean(fast, 'rise') > -mean(trim, 'rise'));
});
ok('it settles to an even glide, and a long narrow wing goes further than a short one from the same hill', () => {
  const LONG = GLIDER.replace('9 .02 2 wing', '12 .02 1.5 wing').replaceAll('4.5', '6').replaceAll(' .9 4.5', ' .75 4.5').replace('2.07 -.9 6 2.07 -.9', '2.07 -.7 6 2.07 -.7').replace('2.07 .9 6 2.07 .9', '2.07 .7 6 2.07 .7').replace('0 2.07 -1 0 2.07 1', '0 2.07 -.75 0 2.07 .75'), far = (design) => { const { log } = fly({ design, secs: 90 }), air = log.filter((x) => !x.on && x.s > 24 && x.high > 3), v = air.map((x) => x.speed); assert.ok(Math.max(...v) - Math.min(...v) < 3, 'even: ' + Math.min(...v) + ' to ' + Math.max(...v)); return -log.at(-1).p[2]; };
  const a = far(GLIDER), b = far(LONG); assert.ok(b > a + 25, `${a} ${b}`);
});
ok('leaned to the right it turns to the right, and to the left the other way', () => { const x = (side) => fly({ secs: 19, ask: (s) => (s < 4 ? [0, 1] : s < 14 ? [0, 0] : [side, 0]) }).me.p[0]; assert.ok(x(1) > 8); assert.ok(x(-1) < -8); });
ok('wind goes up a slope, and a glider in it rises over the hill it left; behind the hill it goes down', () => { assert.ok(rises([0, 0, 7], hill, 0, -50, 5) > 2); assert.ok(rises([0, 0, -7], hill, 0, -50, 5) < -2); assert.ok(rises([0, 0, 7], hill, 0, -50, 200) < 0.2); const { log } = fly({ wind: [0, 0, 7], secs: 30 }); assert.ok(log.at(-1).p[1] > 70, String(log.at(-1).p[1])); });
ok('on flat ground without wind nobody flies, and where there is no air it cannot be taken up', () => { const { log } = fly({ floor: () => 0, secs: 15, ask: () => [0, 1] }); assert.ok(Math.max(...log.map((x) => x.high)) < 0.6); assert.equal(fly({ air: 0, secs: 1 }).took, false); });
ok('set down on a hillside it lies as the ground does, and is taken up level, its nose the way they look', () => {
  for (const k of [0.15, 0.3, 0.45]) for (const across of [false, true]) { const floor = (x, z) => 40 + (across ? x : z) * k, T = createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor, sea: null, wind: [2, 0, 3] }), t = T.build(readBuild(GLIDER), { p: [0, 40, 3], yaw: 0, spot: [0, 0, 0] }).t; for (let i = 0; i < 600; i++) T.step(1 / 60); const b = T.bodies(t)[0]; assert.ok(b.R[4] > 0.85, `${k} ${across}: ${b.R[4]}`); assert.equal(T.how(t), 'standing'); assert.ok(Math.hypot(b.p[0], b.p[2]) < 1.5, 'where it was set'); assert.ok(b.m < 45, 'no foot of wood'); assert.ok(T.takeGlider([0, floor(0, 1), 1], 1)); const n = [-b.R[2], -b.R[8]]; assert.ok(Math.hypot(n[0] - Math.sin(1), n[1] - Math.cos(1)) < 0.01); }
});
ok('let go of in the air, they fall with the speed they had', () => { const { T, me } = fly({ secs: 12 }); assert.ok(T.gliding()); T.paddle(false); T.step(1 / 60, me, {}); assert.equal(T.gliding(), null); assert.ok(Math.hypot(...me.v) > 5); });
ok('its AI is told how, and the board key takes it up', () => { assert.match(readFileSync(new URL('../src/build.mjs', import.meta.url), 'utf8'), /A GLIDER \$\{hostName\} flies/); assert.match(readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), /T\?\.takeGlider\(K\.body\.p, K\.eye\.yaw \+ Math\.PI\)/); });
console.log(`glider: ${passed} passed`);
