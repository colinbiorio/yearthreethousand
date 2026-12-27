// A SMOOTH PAGE (27 December 2026): a place got ready a little at a time (src/game/ready.js), the bar asked whether its liquid
// stands without reading a pixel (src/game/view.js lookBar), and the liquid's atlas read once a frame where a read copies it all.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
globalThis.requestAnimationFrame = (f) => setTimeout(() => { frames++; f(performance.now()); }, 1); let frames = 0;
const { ready } = await import('../src/game/ready.js');
const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

// a scene and a renderer of nothing, that say what was done to them
const mesh = (n, map) => ({ name: n, material: { uuid: n, map }, traverse(f) { f(this); } });
const world = (n) => { const pics = [...Array(n)].map((_, i) => ({ isTexture: true, version: 1, image: { i } })), kids = pics.map((p, i) => mesh('m' + i, p)), sun = { isLight: true, castShadow: true, traverse(f) { f(this); } }; return { pics, sun, kids: [sun, ...kids], add(...l) { assert.ok(l.length && l.every(Boolean)); this.kids.push(...l); }, remove(...l) { this.kids = this.kids.filter((k) => !l.includes(k)); }, traverse(f) { f(this); for (const k of this.kids) k.traverse(f); } }; };
const drawn = (beside) => { const r = { sent: [], made: [], waited: [], target: null, seen: [], extensions: { has: () => beside }, info: { programs: [] }, initTexture: (t) => r.sent.push(t), getRenderTarget: () => r.target, setRenderTarget: (t) => { r.target = t; },
  compile(o, cam, scene) { let of = null; o.traverse((x) => { of = x; }); const key = [of.name, scene.sun.castShadow, r.target?.name || 'screen'].join(); r.seen.push(scene.kids.length); if (!r.made.includes(key)) { r.made.push(key); r.info.programs.push({ isReady: () => true, getUniforms: () => r.waited.push([key, frames]) }); } } }; return r; };

for (const beside of [true, false]) {
  const w = world(5), r = drawn(beside), light = { clone: () => ({ isLight: true, traverse() {} }) }, was = w.kids.length;
  await ready(r, w, {}, { lights: [light, light], into: [{ name: 'mirror' }] });
  assert.equal(r.sent.length, 5, 'every picture is sent');
  assert.equal(r.made.length, 5 * 2 * 2, 'made with and without a shadow, for the screen and for the mirror');
  assert.ok(r.seen.every((n) => n === was + 2), 'the lights to come are counted while a shader is made');
  assert.equal(w.kids.length, was, 'and are gone after it'); assert.equal(w.sun.castShadow, true); assert.equal(r.target, null);
  // where the shaders cannot be made beside the page, each is waited for by itself, with a picture between it and the next
  assert.equal(r.waited.length, beside ? 0 : 20);
  if (!beside) assert.equal(new Set(r.waited.map((x) => x[1])).size, 20, 'no two in one frame');
  // again: what the card has is not sent twice, and a picture that changed is
  w.pics[2].version++; await ready(r, w, {}, {}); assert.equal(r.sent.length, 6);
}
{ const w = world(4), r = drawn(true); await ready(r, w, {}, {}); assert.equal(r.made.length, 8, 'with no light to come, nothing is added'); }
{ const w = world(4), r = drawn(true); await ready(r, w, {}, { alive: () => false }); assert.equal(r.sent.length + r.made.length, 0, 'nobody waits for it: nothing is done'); }

const view = src('game/view.js'), merc = src('mercury-buttons.js');
{ const at = view.indexOf('function lookBar()'), look = view.slice(at, view.indexOf('\n  }', at)); assert.ok(at > 0 && !/getImageData|drawImage/.test(look), 'the look of every second reads no pixel'); assert.ok(look.includes('lookN === 4'), 'the one that does is made once'); }
assert.ok(merc.includes("const COPIES = typeof navigator !== 'undefined' && /firefox/i.test"));
{ const at = merc.indexOf('const flushBlits = () => {'), f = merc.slice(at, merc.indexOf('\n  };', at)); assert.equal(f.split('drawImage(r.canvas').length, 2, 'one read of the atlas a frame'); assert.ok(f.includes('b.octx.drawImage(from,')); }
assert.ok(/if \(warming\) return;/.test(view), 'the picture that stands is kept while the next is got ready');
// every place's programs carry the kind of shadow in their name: chosen once, it is never changed under a place that stands
assert.ok(view.includes('renderer.shadowMap.type = THREE.PCFSoftShadowMap;'));
for (const f of ['game/earth/land.js', 'game/worlds/land.js', 'game/road/stage.js']) for (const m of src(f).matchAll(/shadowMap\.type = ([\w.]+)/g)) assert.equal(m[1], 'THREE.PCFSoftShadowMap', f);
// what a place kept is given back when it is left
assert.ok(/function putAway\(place\) \{.*isInstancedMesh.*place\.dispose\(\);.*o\.dispose\(\)/.test(view)); assert.ok(!/K\.void\.dispose\(\);/.test(view), 'every place left goes through it');
assert.ok(src('game/figures/bones.js').includes('for (const g of worn) g.dispose();'));

// the site away for a moment, being changed: its host answers, and the same is asked again until the site does
{ const b = src('brain.js'), at = b.indexOf('const AWAY_MS'), end = b.indexOf('\n}\n', at) + 3, askSite = new Function(b.slice(at, end).replace('export ', '') + 'return askSite;')();
  const says = (status, type) => ({ status, headers: { get: () => type } }), run = async (list, o) => { let n = 0; const r = await askSite(async () => list[Math.min(n++, list.length - 1)], { step: 2, ...o }); return [n, r.status]; };
  assert.deepEqual(await run([says(502, 'text/html'), says(503, 'text/html'), says(200, 'text/event-stream')]), [3, 200]);
  assert.deepEqual(await run([says(502, 'application/json')]), [1, 502], "the site's own no is not asked again");
  assert.deepEqual(await run([says(500, 'text/html')]), [1, 500]); assert.deepEqual(await run([says(429, 'application/json')]), [1, 429]);
  const [n, st] = await run([says(502, 'text/html')], { most: 30 }); assert.ok(n > 1 && st === 502, 'and not for ever');
  const ac = new AbortController(); setTimeout(() => ac.abort(), 5); assert.equal((await run([says(502, 'text/html')], { step: 5000, signal: ac.signal }))[0], 1, 'they cut in: it stops at once'); }
// …only on the stream: the plain route answers after the whole reply is thought, so its host's error may come after a provider was paid
{ const b = src('brain.js'); assert.equal(b.split('askSite(').length, 3, 'made once, used once'); assert.ok(b.includes("askSite(() => fetch('/api/brain/stream',")); assert.ok(b.includes("const res = await fetch('/api/brain', {"));
  const srv = readFileSync(new URL('../server.mjs', import.meta.url), 'utf8'), at = srv.indexOf("'/api/brain/stream'"); assert.ok(at > 0); }
// the liquid's canvas, where a read copies it all: whole after something opened, and cut to what it holds a third of a second later
{ const at = merc.indexOf('const easeAtlas = () => {'), body = merc.slice(at, merc.indexOf('\n  };', at) + 5), r = { canvas: { width: 2560, height: 1536 } }, cuts = [];
  const at2 = new Function('r', 'cuts', `const ATLAS_W = 1024, ATLAS_H = 256; let needW = 0, needH = 0, needA = 0, calm = 0; const sizeAtlas = (w, h) => { cuts.push([w, h]); r.canvas.width = w; r.canvas.height = h; needW = needH = needA = calm = 0; }; ${body} return (w, h, a) => { needW = Math.max(needW, w); needH = Math.max(needH, h); needA = Math.max(needA, a); easeAtlas(); };`)(r, cuts);
  for (let i = 0; i < 20; i++) at2(185, 47, 185 * 47); assert.deepEqual(cuts, [[1024, 256]], 'one small label does not keep it whole');
  for (let i = 0; i < 100; i++) at2(185, 47, 185 * 47); assert.equal(cuts.length, 1, 'and it is not cut twice');
  r.canvas = { width: 2560, height: 1536 }; for (let i = 0; i < 60; i++) at2(1671, 764, 1671 * 764); assert.deepEqual([r.canvas.width, r.canvas.height], [2560, 1024], 'what needs the width keeps it'); }
// the sky wrapped round what stands in it: three.js's own backdrop, hidden by the dome, is left out of it (a shader made and thrown away each time)
for (const f of ['game/void.js', 'game/island/island.js']) assert.ok(/envScene\.add\(d2\);.*envScene\.background = \{\};[\s\S]*pmrem\.fromScene\(envScene/.test(src(f)), f);
console.log('smooth: ok');
