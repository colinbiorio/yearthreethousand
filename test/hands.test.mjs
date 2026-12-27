// Its body talks with its hands: a mark is done on the word it was written beside, as the voice says it (tone.mjs), and
// ~show 🌙~ holds a picture up made of some of its own lights (held-up.js). Run: node test/hands.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/vendor/three@0.160.0/build/three.module.min.js';
import { beatSplitter, stripBeats, scrubTags, MAX_BEATS } from '../src/tags.mjs';
import { createOnTheWord, wordsIn } from '../src/tone.mjs';
import { createHeldUp, placesOn, PICTURE } from '../src/held-up.js';
const src = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let passed = 0; const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };
const run = (chunks) => { const s = beatSplitter(); let text = '', beats = []; for (const c of chunks) { const r = s.push(c); beats.push(...r.beats.map((b) => [b.beat, b.n, text.length + b.at])); text += r.text; } const e = s.end(); beats.push(...e.beats.map((b) => [b.beat, b.n, text.length + b.at])); return { text: text + e.text, beats }; };

ok('a picture is a mark: never said, never shown, wherever the stream is cut', () => {
  const line = 'The key ~show 🗝️~ was there, ~show 👩‍🚀~ and in ~show 1969~ too ~show 🇯🇵~.', whole = run([line]);
  assert.equal(whole.text, 'The key was there, and in too .'); assert.deepEqual(whole.beats.map((b) => b.slice(0, 2)), [['show', '🗝️'], ['show', '👩‍🚀'], ['show', '1969'], ['show', '🇯🇵']]);
  assert.deepEqual(run(line.split('')), whole, 'cut inside an emoji, it was something else'); assert.ok(!/[~🗝]/u.test(scrubTags(line)));
});
ok('words are not pictures, so speech that looks like one is still speech', () => {
  for (const n of ['4:12', '$20', '£5', '½', '2/3', '-40°', '3×', '26.2']) { const r = run([`it was ~show ${n}~ then`]); assert.equal(r.text, 'it was then', n); assert.deepEqual(r.beats[0].slice(0, 2), ['show', n]); assert.ok(!stripBeats(`a ~show ${n}~ b`).includes('~'), n); }
  for (const s of ['~show me~ how', '~show -~ x', '~show $~ x', 'a ~show~ of hands', '~show +~ x', 'then ~show 🌙']) { assert.equal(run([s]).text, s); assert.equal(stripBeats(s), s); }
  assert.equal(run(['~show 🌙~ '.repeat(40)]).beats.length, MAX_BEATS);
  const t = Date.now(); stripBeats('~show ' + ' '.repeat(40000)); stripBeats('~show 1'.repeat(8000)); run(['~show ' + ' '.repeat(40000)]); assert.ok(Date.now() - t < 500);
});
const clock = () => { const c = { t: 0, n: null, did: [], on: false }; c.w = createOnTheWord({ reached: () => c.n, play: (m) => c.did.push([m, c.t]), now: () => c.t, every: () => { c.on = true; return 1; }, stop: () => { c.on = false; } }); c.go = (ms) => { for (let i = 0; i < ms / 50; i++) { c.t += 50; if (c.on) c.w.tick(); } }; return c; };
ok('a mark waits for its word, and is done as the word before it begins', () => {
  const c = clock(); c.w.add('a', 3); c.w.add('b', 9); c.go(2000); assert.equal(c.did.length, 0, 'the text had come, and nothing had been said');
  c.n = 2; c.go(200); assert.equal(c.did.length, 0); c.n = 3; c.go(200); assert.deepEqual(c.did.map((d) => d[0]), ['a']); c.n = 9; c.go(100); assert.equal(c.did.length, 2); assert.equal(c.on, false, 'nothing left, and it went on looking');
});
ok('with no voice they are still done, one after another; cut in on, they are not', () => {
  const c = clock(); c.w.add('a', 3); c.w.add('b', 5); c.go(6500); assert.equal(c.did.length, 0); c.go(2500); assert.equal(c.did.length, 2); assert.ok(c.did[1][1] - c.did[0][1] >= 1100);
  const d = clock(); d.w.add('a', 1); d.w.end(true); d.go(200); assert.equal(d.did.length, 1);
  const e = clock(); e.w.add('a', 1); e.w.end(false); e.w.add('b', 1); e.n = 50; e.go(9000); assert.equal(e.did.length, 0);
});
ok('its place is counted in words as a voice says them', () => { assert.equal(wordsIn('Well — it was, 3 o’clock … yes!'), 6); assert.equal(wordsIn(''), 0); });

const paper = (w, h, f) => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) d.set(f(x, y), (y * w + x) * 4); return d; };
ok('a picture is read in its own colours and shape, and its dark parts are dim lights', () => {
  const p = placesOn(paper(40, 20, (x, y) => (y < 4 || y > 15 ? [0, 0, 0, 0] : x < 20 ? [255, 0, 0, 255] : [0, 0, 0, 255])), 40, 20);
  assert.equal(p.length, PICTURE * 4); let left = 0;
  for (let k = 0; k < PICTURE; k++) { const [x, y, c] = p.slice(k * 4, k * 4 + 3); assert.ok(Math.abs(x) <= 0.53 && Math.abs(y) <= 0.2, `${x} ${y}`); const r = Math.floor(c / 65536), g = Math.floor(c / 256) % 256; if (r > 200) left++; else assert.ok(g > 60, 'a black mote, on a dark sky'); if (Math.abs(x) > 0.05) assert.equal(r > 200, x < 0); }
  const g = (ink) => placesOn(paper(40, 40, ink), 40, 40)[3], thin = g((x) => (x % 10 ? [0, 0, 0, 0] : [255, 255, 255, 255])), full = g(() => [255, 200, 0, 255]);
  assert.equal(thin, 1); assert.ok(full > 1.6 && full <= 1.8, 'what is solid gets larger lights, or it is a faint one'); assert.match(src('src/body.js'), /1\.9 \* mix\(hWas\.w, hNow\.w, hg\)/);
  assert.ok(left > PICTURE * 0.4 && left < PICTURE * 0.6); assert.equal(placesOn(paper(9, 9, () => [0, 0, 0, 0]), 9, 9), null);
});
const uni = () => Object.fromEntries(['uHoldP', 'uHold', 'uHoldGo', 'uHoldTurn', 'uHoldStill', 'uHoldIn'].map((n) => [n, { value: 0 }]).concat([['uHoldAt', { value: new THREE.Vector4() }]]));
const flat = (v) => new Float32Array(PICTURE * 4).fill(v), desk = { x: 0, y: 0, z: -5, r: 1, halfW: 3, halfH: 1.7 }, phone = { x: 0, y: 0, z: -5, r: 1, halfW: 1.2, halfH: 2.6 };
ok('it comes, stays, goes home, and one turns into the next', () => {
  const u = uni(), h = createHeldUp({ THREE, u, draw: (t) => (t === 'none' ? null : flat(+t)) }), go = (s, w = desk) => { for (let i = 0; i < s * 60; i++) h.step(1 / 60, w); };
  assert.equal(h.show('none'), false); assert.equal(h.on, false); h.show('1'); go(1); assert.equal(u.uHold.value, 1); const x = u.uHoldAt.value.x; assert.ok(Math.abs(x) > 1);
  h.show('2'); assert.equal(u.uHoldP.value.image.data[0], 2); assert.equal(u.uHoldP.value.image.data[PICTURE * 4], 1); h.step(1 / 60, desk); assert.ok(u.uHoldGo.value < 0.1); go(1); assert.equal(u.uHoldGo.value, 1);
  go(4); assert.equal(u.uHold.value, 0); assert.equal(h.on, false); h.show('3'); go(1); assert.ok(u.uHoldAt.value.x * x < 0, 'always the same hand');
  for (const w of [desk, phone]) for (let i = 0; i < 2; i++) { go(5, w); h.show('1'); go(1, w); const at = u.uHoldAt.value; assert.ok(Math.abs(at.x) + at.w / 2 <= w.halfW + 0.01, 'off the side'); assert.ok(Math.abs(at.y) + at.w / 2 <= w.halfH + 0.05, 'off the top'); assert.equal(u.uHoldIn.value, w === phone ? 1 : 0); if (w === phone) assert.ok(at.x === 0 && Math.abs(at.y) < 0.1, 'over its words'); }
});
ok('for less motion it does not fly or sway', () => {
  const u = uni(), h = createHeldUp({ THREE, u, still: () => true, draw: () => flat(1) }); h.show('1'); for (let i = 0; i < 40; i++) h.step(1 / 60, desk); assert.equal(u.uHoldStill.value, 1); assert.equal(u.uHoldTurn.value, 0);
  assert.match(src('src/body.js'), /if \(uHoldStill > 0\.5\) \{ seen = .*hk = step\(0\.5, hk\)/);
});
ok('it is fetched when it is wanted, asks no mind, and keeps out of a performance', () => {
  const b = src('src/body.js'), m = src('src/main.js'); assert.match(b, /import\('\.\/held-up\.js'\)/); assert.doesNotMatch(b, /^import .*held-up/m); assert.doesNotMatch(src('src/held-up.js'), /fetch\(/);
  assert.match(b, /if \(stage\.on \|\| uniforms\.uKeep\.value < 0\.5\) return false;/); assert.equal(PICTURE, 2560); assert.match(b, /if \(hn < 2560\)/);
  assert.match(m, /onWord\.end\(false\); speaker\.stop\(\); finish\(\);/); assert.match(m, /moveOn\(r\);\s+hear\(r\);/); assert.match(src('server.mjs'), /grandmother's ~show 🗝️~ key was/, 'the example puts it after its word, and every mind did the same'); assert.match(src('server.mjs'), /YOU CAN HOLD SOMETHING UP/);
});
console.log(`\n${passed} passed\n`);
