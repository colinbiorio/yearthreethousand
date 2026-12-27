// The light its lights give, and how long it stays in the air (src/afterglow.js; 27 December 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { TRAIL_MAX, moteAt, publicHolo, readHolo } from '../src/holo.mjs';
import { colorOf, roomOf } from '../src/tags.mjs';
import { penWay, writable } from '../src/pen.mjs';
import { composerSystem } from '../holograms.mjs';
registerHooks({ resolve: (id, ctx, next) => (id === 'three' ? { url: new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(id, ctx)) });
const { STAYS, USUAL_S, damping, worth } = await import('../src/afterglow.js');

let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const read = (t) => readHolo(t, { colorOf, roomOf }), first = (l) => { const h = read(`scene 6s\n${l}\nx += 1`); assert.deepEqual(h.odd, [], l); return h.scenes[0]; };
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

await ok('a scene says how long its light stays, and it is held to what can be looked at', () => {
  assert.equal(first('trail 3s').trail, 3); assert.equal(first('trail: .5').trail, 0.5); assert.equal(first('trails 2 s').trail, 2);
  assert.equal(first('trail none').trail, 0); assert.equal(first('trail 60s').trail, TRAIL_MAX); assert.equal('trail' in first('y += 0'), false);
});
await ok('a name of its own called trail is still a name of its own', () => { const s = first('trail = 2*r\nx += trail'); assert.equal('trail' in s, false); assert.equal(s.lines.length, 3); });
await ok('it goes with the film when that is shared, and comes back the same', () => {
  for (const l of ['trail 3s', 'trail none', '']) { const t = `hologram: a\nscene 6s: one\nstand orb\n${l}\nx += 1`, h = read(t), p = publicHolo(t, { colorOf, roomOf }), back = read(p.text); assert.deepEqual(back.odd, []); assert.equal(back.scenes[0].trail, h.scenes[0].trail, l); }
});
await ok('it fades by the clock: thirty pictures a second or a hundred and twenty, the same trail', () => {
  const after = (hz, s) => damping(1 / hz, 3) ** (hz * s);
  assert.ok(Math.abs(after(30, 3) - STAYS) < 1e-9); assert.ok(Math.abs(after(30, 1) - after(120, 1)) < 1e-9); assert.equal(damping(1 / 60, 0), 0);
});
await ok('full quality keeps its own glow and is given nothing more until a trail is asked for', () => {
  assert.deepEqual(worth({ trail: USUAL_S, blooms: true }), { near: 0, wide: 0 }); assert.ok(worth({ trail: 3, blooms: true }).near > 0.5);
  assert.ok(worth({ trail: USUAL_S, blooms: false }).wide > 0.3); assert.ok(worth({ trail: 3, blooms: false, day: 1 }).near < 0.2);
});
await ok('somebody who asked for less motion has the glow and no trail', () => assert.ok(src('src/body.js').includes('trail: askedStill() ? 0 : stage.trail')));
await ok('both of the minds that write for the stage are told of it', () => { for (const t of [composerSystem({ name: 'Odile', handle: 'odile' }), src('flow.mjs')]) assert.ok(/trail 3s/.test(t)); });
await ok('what its room sounds like is made before the press, and all of it, at any rate a card has', async () => {
  const { createHoloSound, warmNoise } = await import('../src/holo-sound.mjs'); await warmNoise();
  for (const rate of [44100, 48000, 96000]) {
    const bufs = [], param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, cancelAndHoldAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (t[k] = /^(connect|disconnect|start|stop)$/.test(k) ? () => {} : param())), set: (t, k, v) => { t[k] = v; return true; } });
    const ctx = new Proxy({ currentTime: 0, sampleRate: rate, state: 'running', destination: {}, resume: async () => {}, suspend: async () => {}, createBuffer: (c, n) => { const ch = Array.from({ length: c }, () => new Float32Array(n)); bufs.push(ch); return { getChannelData: (i) => ch[i] }; } }, { get: (t, k) => (k in t ? t[k] : /^create/.test(k) ? node : undefined) });
    createHoloSound({ make: () => ctx }).start(); const loud = (d, a, b) => { let s = 0; for (let i = Math.floor(a * d.length); i < Math.floor(b * d.length); i++) s += d[i] * d[i]; return Math.sqrt(s / ((b - a) * d.length)); };
    const [room, wind] = bufs; assert.equal(room.length, 2); assert.equal(room[0].length, Math.floor(rate * 2.6)); assert.notEqual(room[0][500], room[1][500]);
    assert.ok(loud(room[0], 0, 0.1) > 5 * loud(room[0], 0.5, 0.6)); assert.ok(loud(room[0], 0.9, 1) < 0.001); assert.ok(Math.abs(loud(wind[0], 0.8, 1) - 0.577) < 0.02);
  }
});
await ok('a hand writes: from left to right, every letter of the alphabet, as tall as it was asked and with its middle where it was said', () => {
  for (const c of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789\'.,!?-&') assert.ok(penWay(c, 0, 0, 0, 2), c);
  const w = penWay('Wren', 1, 2, 3, 6), xs = w.pts.map((p) => p[0]), ys = w.pts.filter((p, k) => !p[3] && !w.pts[k - 1]?.[3]).map((p) => p[1]);
  assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 1) < 0.6); assert.ok(Math.max(...ys) > 4.7 && Math.max(...ys) < 5.4); assert.ok(Math.min(...ys) > -1.7); assert.ok(w.pts.every((p) => p[2] === 3 && p.every(Number.isFinite)));
  assert.ok(xs[0] < xs.at(-1)); assert.ok(w.pts.some((p) => p[3])); assert.ok(penWay('abcdefghijklmnopqrst', 0, 0, 0, 2).pts.length <= 300);
  assert.equal(writable('Zoë’s ❤️'), "Zoe's ♥"); assert.equal(writable('日本'), null); assert.equal(writable('a word far too long to write'), null); assert.equal(penWay('', 0, 0, 0, 2), null);
});
await ok('a scene that writes a word: ink that stays on the line, nothing where the pen is off the page, and the word is told before it is shared', () => {
  const t = 'hologram: a\nscene 8s: one\nway pen: write "Hi Rosa" 0 1 0 5\nmake ink: ball 0 0 0 .1 gold | tip: ball 0 0 0 .1 white\nfollow pen at s*q if part == ink\nfollow pen at s if part == tip', h = read(t), s = h.scenes[0]; assert.deepEqual(h.odd, []);
  let hid = 0; for (let id = 0; id < 400; id++) { const m = moteAt(s.lines, h.moves, { id, count: 400, t: 8, seconds: 8, at: { x: 0, y: 0, z: 0, part: s.parts[0], c: [1, 1, 1] } }); if (!m.show) hid += 1; assert.ok(m.y > -5 && m.y < 5); }
  assert.ok(hid > 4 && hid < 160, String(hid)); const p = publicHolo(t, { colorOf, roomOf }); assert.ok(p.words.includes('Hi Rosa')); assert.ok(/write "Hi Rosa" 0 1 0 5/.test(p.text)); assert.equal(read(p.text).scenes[0].lines.length, s.lines.length);
  assert.ok(read('scene 6s\nway pen: write "日本" 0 1 0 5\nx += 1').odd[0]);
});
console.log(`${passed} checks passed.`);
