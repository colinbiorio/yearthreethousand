// building with one's own hands: where a piece goes, what it joins, held while they build and let go after (src/game/things/hand.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFrom, cleanBuild, parseBuild, writeBuild } from '../src/build.mjs';
import { createThings } from '../src/game/things/things.js';
import { SHAPES, STUFF, ahead, frameFor, hold, look, pick, pieceOf, place, release, snap } from '../src/game/things/hand.js';
import { MATTER } from '../src/build.mjs';
let passed = 0; const ok = (name, f) => { f(); passed += 1; console.log('  ✓ ' + name); };
function yard(floor = () => 0, extra = {}) {
  const T = createThings({ site: 'farm', here: { g: 9.81, air: 1.225, burns: true }, floor, sea: null, wind: [0, 0, 0], ...extra }), ids = new Set(); T.ground = floor; let mine = null;
  const run = (s) => { for (let i = 0; i < s * 60; i++) { hold(T, ids); T.step(1 / 60); T.events.length = 0; } };
  // an eye above and before the place meant, looking at it
  const see = ([x, y, z], from = [1.5, 2.6, 3]) => { const e = [x + from[0], floor(x + from[0], z + from[2]) + from[1], z + from[2]], d = [x - e[0], y - e[1], z - e[2]], l = Math.hypot(...d); return look(T, e, d.map((v) => v / l), floor); };
  const put = (o, A, B = null) => { let F = null; const s = [A, B].filter(Boolean).map((q) => { const h = see(q); F ||= frameFor(T, h, 0.3, mine); return { ...snap(T, h, F, o.shape !== 'post'), on: !!h.part }; }), p = pieceOf({ of: 'pine', size: 1, ...o }, ...s); if (!p) return null; const r = place(T, F, p); if (r.t) { mine = r.t.id; ids.add(mine); } for (const id of ids) if (!T.at(id)) ids.delete(id); run(0.4); return r; };
  const g = (x, z) => [x, floor(x, z), z], tops = () => T.physics.bodies.flatMap((b) => b.at.map((o) => [o.p[0], Math.max(...o.v.map((v) => v[1])) - 0.02, o.p[2]]));
  const frame = () => { for (const [x, z] of [[0, 0], [3, 0], [3, -3], [0, -3]]) assert.equal(put({ shape: 'post' }, g(x, z))?.did, 'up'); const t = tops(); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) assert.equal(put({ shape: 'beam' }, t[i], t[j])?.did, 'up'); return t; };
  return { T, ids, run, see, put, g, tops, frame, off: () => { release(T, ids); ids.clear(); } };
}
ok('what a hand may choose is there: every stuff is one the world knows, every shape has three sizes', () => {
  for (const s of STUFF) assert.ok(MATTER[s], s); for (const [k, s] of Object.entries(SHAPES)) assert.equal(s.size.length, 3, k);
});
ok('a post stands alone while it is held, and falls when it is let go', () => {
  const Y = yard(); assert.equal(Y.put({ shape: 'post', size: 2 }, Y.g(0, 0)).did, 'up'); Y.run(3); const b = Y.T.physics.bodies[0]; assert.ok(b.R[4] > 0.999); b.w = [0.3, 0, 0.1]; Y.run(1); assert.ok(b.R[4] > 0.999, 'nothing moves what is held');
  Y.off(); b.w = [0.6, 0, 0.2]; Y.run(4); assert.ok(b.R[4] < 0.3, 'nobody holds it now');
});
ok('four posts and the beams across them are one thing, and it stands when it is let go', () => {
  const Y = yard(); Y.frame(); assert.equal(Y.T.list.length, 1); assert.equal(Y.T.list[0].design.pieces.length, 8); assert.equal(Y.T.list[0].name.startsWith('my build'), true);
  Y.off(); Y.run(6); assert.equal(Y.T.how(Y.T.list[0]), 'standing'); assert.equal(Y.T.bodies(Y.T.list[0]).length, 1); assert.equal(Y.T.list[0].broke || 0, 0);
});
ok('on a slope the posts are cut to one height, and the frame stands', () => {
  const Y = yard((x, z) => x * 0.08 + z * 0.03), t = Y.frame(); for (const q of t) assert.ok(Math.abs(q[1] - t[0][1]) < 0.04, String(q[1] - t[0][1])); Y.off(); Y.run(6); assert.equal(Y.T.how(Y.T.list[0]), 'standing');
});
ok('what it makes is a design like any other: its AI can read it and go on with it', () => {
  const Y = yard(); Y.frame(); const t = Y.T.list[0], again = buildFrom(parseBuild(`<<${'build'}: ${writeBuild(t.design)}>>`)); assert.equal(again.build.pieces.length, 8); assert.ok(cleanBuild(t.design)); assert.equal(Y.T.plans([0, 0, 0]).some((d) => d.name === t.name), true);
});
ok('a piece is taken up, and put back; the last one takes the thing with it', () => {
  const Y = yard(); Y.put({ shape: 'post' }, Y.g(0, 0)); const h = Y.see([0, 1, 0]), own = pick(Y.T, h); assert.equal(own.form, 'beam'); assert.equal(Y.T.list.length, 0);
  const r = Y.put({ shape: 'post', own, turn: 0 }, Y.g(1, 0)); assert.equal(r.did, 'up'); assert.ok(Math.abs(Y.T.physics.bodies[0].p[0] - 1) < 0.15);
  const Z = yard(); Z.frame(); assert.ok(pick(Z.T, Z.see([0, 1, 0]))); assert.equal(Z.T.list[0].design.pieces.length, 7);
});
ok('its AI goes on with it where it stands: what they put stays put, and it stands', () => {
  const Y = yard(); Y.frame(); const t = Y.T.list[0], was = t.design.pieces.slice(0, 8).map((p) => p.n.join()), at = [...Y.T.bodies(t)[0].p], F = t.design.pieces, lo = F[0].n, b = buildFrom(parseBuild(`<<${'change'}: ${t.name}\nadd\nthatch box ${lo[0] + 1.5} 2.65 ${lo[2] - 1.5} 1 0.2 3.4>>`));
  assert.ok(b?.change, 'read as a change'); const r = Y.T.alter(t, b.change); assert.equal(r.did, 'up'); assert.deepEqual(t.design.pieces.slice(0, 8).map((p) => p.n.join()), was); hold(Y.T, Y.ids); Y.off(); Y.run(5); assert.ok(Math.hypot(Y.T.bodies(t)[0].p[0] - at[0], Y.T.bodies(t)[0].p[2] - at[2]) < 1.2); assert.equal(Y.T.how(t), 'standing');
});
ok('too short a beam is nothing yet; and looking at the sky still finds a place on the ground', () => {
  const Y = yard(), h = Y.see(Y.g(0, 0)), F = frameFor(Y.T, h, 0, null), a = snap(Y.T, h, F, true); assert.equal(pieceOf({ shape: 'beam', size: 1, of: 'pine' }, a, a), null);
  assert.equal(look(Y.T, [0, 1.6, 0], [0, 0.6, -0.8], () => 0), null); assert.deepEqual(ahead([0, 1.6, 0], [0, 0.6, -0.8], () => 0, 5).p, [0, 0, -5]);
});
ok('a tree in the way is said, and nothing is left standing somewhere else', () => {
  const Y = yard(() => 0, { trunks: () => [{ x: 0, z: 0, r: 0.4 }] }), r = Y.put({ shape: 'post' }, Y.g(0, 0)); assert.equal(r.did, 'tree'); assert.equal(Y.T.list.length, 0);
});
ok('the page: chosen from the build list, fetched only then, let go when they leave; and its AI is asked only on a press', () => {
  const v = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), h = readFileSync(new URL('../src/game/byhand.js', import.meta.url), 'utf8');
  assert.ok(v.includes('data-build="hands"')); assert.ok(v.includes("import('./byhand.js')")); assert.ok(!/^import[^\n]*byhand/m.test(v)); assert.ok(/function dropGround[^\n]*handsOff\(\)/.test(v)); assert.ok(v.includes('dropGround(true)') && v.includes('hands?.move(v.scene)'), 'a slow page remakes the scene plainer: what is half built is not let go'); assert.equal(h.match(/view\.ask\?\.\(/g).length, 1); assert.ok(/function finish\(\)[^\n]*view\.ask/.test(h));
});
console.log(`hand: ${passed} passed`);
