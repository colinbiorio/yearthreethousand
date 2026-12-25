// Babylon's way over the river, with the real bricks: whoever is set down on the bank and walks from the first second stays dry, and
// whoever is in the water beside it is lifted out (src/game/babylon/libittu.js). three.js runs here without a screen; nothing is drawn.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({ resolve: (id, ctx, next) => (id === 'three' ? { url: new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(id, ctx)) });
const THREE = await import('three'), { createLibittu, OVER } = await import('../src/game/babylon/libittu.js'), P = await import('../src/game/babylon/plan.js'), { WALK, RUN, SPRINT } = await import('../src/game/body.js');
let n = 0; const ok = (name, f) => { f(); n++; console.log('ok', name); };
const S = { material: () => new THREE.MeshBasicMaterial(), dress: (m) => { m.onBeforeCompile = () => {}; return m; }, U: { uTime: { value: 0 } } }, STEP = 1 / 60;
function city() {
  const told = [], who = { p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, speed: 0, still: 0 }, B = createLibittu({ root: new THREE.Group(), S, lite: false, who, tell: (e) => told.push(e), rand: (a = 1, b) => (b === undefined ? a * 0.5 : (a + b) / 2) }); let t = 0;
  const step = (speed = 0) => { t += STEP; who.speed = speed; who.still = speed ? 0 : who.still + STEP; B.update(STEP, t, 0); };
  const set = (p) => { who.p.set(p.x, p.y, p.z); who.yaw = p.yaw || 0; };
  /** straight on at `speed`: how far, and whether they were ever over deep water with nothing under them */
  // (as the world asks: over water they are called a swimmer before the bricks are asked, earth/cities.js)
  const walk = (speed, far) => { for (let d = 0; d < far; d += speed * STEP) { who.p.x += Math.sin(who.yaw) * speed * STEP; who.p.z += Math.cos(who.yaw) * speed * STEP; const [u, v] = P.uv(who.p.x, who.p.z), under = P.groundAt(u, v), on = B.raft(who.p.x, who.p.y, who.p.z, { swim: under < -0.2, p: [who.p.x, who.p.y, who.p.z] }); if (on?.out) return { lifted: +d.toFixed(1) }; if (Math.max(under, on?.floor ?? -99) < -0.2) return { wet: +d.toFixed(1), u, laid: B.g.laid }; who.p.y = Math.max(under, on?.floor ?? -99); step(speed); } return { wet: null }; };
  return { B, who, told, step, set, walk };
}
const side = Math.sign(P.uv(P.ARRIVE.x, P.ARRIVE.z)[0] - P.riverAt(OVER.v)); assert.equal(side, -1);

for (const [name, v] of [['walks', WALK], ['runs', RUN], ['runs as fast as anybody can', SPRINT]]) ok(`who ${name} from the first second comes over the river dry`, () => { const c = city(); c.set(P.ARRIVE); assert.deepEqual(c.walk(v, 150), { wet: null }); });
ok('and so does who is set down there again from elsewhere in the city, whatever the bricks were just then', () => {
  for (const before of [() => {}, (c) => c.B.tower(), (c) => { c.B.over('e'); }, (c) => { c.B.over('w'); for (let i = 0; i < 1300; i++) c.step(); c.B.dissolve(); }]) { const c = city(), [x, z] = P.xz(118, 188); c.set({ x, z, y: 2.6 }); for (let i = 0; i < 600; i++) c.step(); before(c); for (let i = 0; i < 30; i++) c.step(); c.set(P.ARRIVE); assert.deepEqual(c.walk(RUN, 150), { wet: null }); }
});
ok('who is in the water by the way is lifted onto it after a moment, and not at once', () => {
  const c = city(); c.set(P.ARRIVE); for (let i = 0; i < 480; i++) c.step(); for (const off of [0, 2.4, -2.4]) { const [x, z] = P.xz(P.riverAt(OVER.v) - 20, OVER.v + off), s = { swim: true, p: [x, -0.5, z] }; let up = null, i = 0; for (; i < 180 && !up; i++) { c.step(); up = c.B.raft(x, -0.5, z, s); } assert.ok(up?.floor > 1 && i > 40, `${off}: ${i}`); assert.ok(Math.abs(P.uv(...up.out)[1] - OVER.v) < 0.01); assert.ok(s.p[1] > up.floor); }
  assert.ok(c.told.some((e) => e.of === 'up')); const [x, z] = P.xz(P.riverAt(OVER.v) - 20, OVER.v + 9); assert.equal(c.B.raft(x, -0.5, z, { swim: true, p: [x, -0.5, z] }), null);
});
ok('and both banks can be walked up out of the water, all along the city', () => { for (let v = -300; v <= 300; v += 10) { const r = P.riverAt(v); for (const s of [-1, 1]) for (let d = 40; d < 76; d += 0.5) { const a = P.groundAt(r + s * d, v), b = P.groundAt(r + s * (d + 0.5), v); assert.ok(b - a < 0.45, `${v} ${s} ${d}: ${(b - a).toFixed(2)}`); } } });
// ---- and Oni, in Tyre: asked from the quay, she waits for whoever asked
const { createOni } = await import('../src/game/tyre/oni.js');
ok('Oni, asked to sail by somebody on the quay, waits until they are aboard, and then goes; and not for ever', () => {
  const make = () => { const told = [], who = { p: new THREE.Vector3(), v: new THREE.Vector3(), yaw: Math.PI, speed: 0, still: 0 }, body = { p: [0, 0, 0], was: [0, 0, 0], yaw: 0, seated: false, grounded: true }, O = createOni({ root: new THREE.Group(), S, lite: true, who, tell: (e) => told.push(e.of || e.type), rand: (a = 1, b) => (b === undefined ? a * 0.5 : (a + b) / 2) }); let t = 0;
    const step = (secs, on) => { for (let i = 0; i < secs * 60; i++) { t += STEP; if (on) { const [x, z] = O.world(0, 1); who.p.set(x, 1.2 + O.p.bob, z); O.raft(x, who.p.y + 0.6, z, {}); } body.p = [who.p.x, who.p.y, who.p.z]; O.update(STEP, t, body, 0); } }; const [x, z] = O.world(9, 0); who.p.set(x, 1.4, z); return { O, told, step }; };
  for (const act of ['round', 'over']) { const c = make(); c.step(1); c.O.does[act](); c.step(12); assert.equal(c.O.g.mode, 'lie', act); assert.ok(c.told.includes('waits')); c.step(2.5, true); assert.equal(c.O.g.mode, 'go', act); assert.ok(c.told.includes(act)); }
  const c = make(); c.step(1); c.O.does.round(); c.step(95); assert.equal(c.O.g.mode, 'lie'); assert.ok(!(c.O.g.askT > 0));
});
console.log(`babylon-way: ${n} checks passed`);
