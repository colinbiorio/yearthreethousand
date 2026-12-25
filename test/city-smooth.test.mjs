// THE OLD CITIES WITHOUT A HITCH (src/game/city/mix.mjs, aside.mjs; the ground of babylon/plan.js and zhou/plan.js): what was done in one breath is done in
// pieces, and comes to the same. No picture is drawn here.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { unlog } from '../src/game/city/light-code.js';
import { add, createMixer, PIECES } from '../src/game/city/mix.mjs';
import { aside } from '../src/game/city/aside.mjs';
import * as B from '../src/game/babylon/plan.js';
import * as Z from '../src/game/zhou/plan.js';

let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ok', name); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, H = (v) => Math.round(v * 8);
const part = (cells) => ({ e: Uint8Array.from({ length: 3 * cells }, () => rnd() * 256), d: Int8Array.from({ length: 3 * cells }, () => rnd() * 254 - 127) });
const job = (i, cells, k = 1) => ({ i, cells, src: [[part(cells), [0.6 * k, 0.7, 0.9], null], [part(cells), [1, 0.5, 0.2], Float32Array.from({ length: cells }, () => (rnd() < 0.3 ? 0 : rnd()))]], flat: [0.01, 0.02, 0.03], up: 40 });

await ok('a cell is the sum of the lights that are on, and its direction their middle, each by how strong it is', () => {
  const j = job(0, 50), E = new Uint16Array(200), D = new Uint8Array(200); add(E, D, H, j.src, j.flat, j.up, 0, 50);
  for (let c = 0; c < 50; c++) {
    const s = [...j.flat], w0 = 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2], d = [0, w0 * j.up, 0]; let w = w0;
    for (const [p, v, m] of j.src) { const e = [0, 1, 2].map((q) => unlog[p.e[3 * c + q]] * v[q] * (m ? m[c] : 1)), l = 0.2126 * e[0] + 0.7152 * e[1] + 0.0722 * e[2]; e.forEach((x, q) => { s[q] += x; d[q] += l * p.d[3 * c + q]; }); w += l; }
    s.forEach((x, q) => assert.ok(Math.abs(E[4 * c + q] - H(x)) <= 1)); d.forEach((x, q) => assert.ok(Math.abs(D[4 * c + q] - Math.floor(128 + x / w)) <= 1));
  }
});
await ok('added up in pieces it comes to the same, and nothing is shown until it is whole', () => {
  const jobs = [job(0, 700), job(1, 1300)], got = [], M = createMixer({ H, show: (i, E, D) => got.push([i, E.slice(), D.slice()]) }); M.begin(jobs);
  for (let k = 1; k < PIECES; k++) { M.step(); assert.equal(got.length, 0); } M.step(); assert.equal(got.length, 2); assert.ok(!M.busy); M.step(); assert.equal(got.length, 2);
  for (const [i, E, D] of got) { const e = new Uint16Array(E.length), d = new Uint8Array(D.length), j = jobs[i]; add(e, d, H, j.src, j.flat, j.up, 0, j.cells); assert.deepEqual(E, e); assert.deepEqual(D, d); }
});
await ok('asked again before it is done, it finishes, then does only the last; and at once when it must', () => {
  const got = [], M = createMixer({ H, show: (i, E) => got.push(E[0]) }), l = [1, 5, 9].map((k) => [job(0, 60, k)]), first = l.map(([j]) => { const E = new Uint16Array(240), D = new Uint8Array(240); add(E, D, H, j.src, j.flat, j.up, 0, 60); return E[0]; });
  M.begin(l[0]); M.step(); M.begin(l[1]); M.begin(l[2]); for (let k = 0; k < 20; k++) M.step(); assert.deepEqual(got, [first[0], first[2]]);
  M.begin(l[1]); M.whole(); assert.equal(got.at(-1), first[1]); assert.ok(!M.busy);
});

const thing = (...uuids) => { const o = uuids.map((uuid) => ({ material: { uuid } })); return { traverse: (f) => o.forEach(f) }; };
await ok('where programs cannot be made beside the page, each is waited for by itself, with a picture between', async () => {
  const said = [], programs = []; globalThis.requestAnimationFrame = (f) => setTimeout(() => { said.push('picture'); f(); }, 1);
  const r = { info: { programs }, extensions: { has: () => false }, compile(x) { x.traverse((o) => { const u = o.material.uuid; programs.push({ getUniforms: () => said.push(u) }); }); } };
  await aside(r, thing('a', 'b', 'a', 'c'), {}, {}); assert.deepEqual(said, ['a', 'picture', 'b', 'picture', 'c', 'picture']);
  said.length = 0; await aside(r, thing('d', 'e'), {}, {}, { gone: () => said.length > 0 }); assert.deepEqual(said, ['d', 'picture']); delete globalThis.requestAnimationFrame;
});
await ok('where they can, the browser is asked once, and one that never answers is not waited for', async () => {
  let asked = 0; const r = { extensions: { has: () => true }, compileAsync: () => { asked++; return new Promise(() => {}); } }; await aside(r, thing('a'), {}, {}, { most: 20 }); assert.equal(asked, 1);
});

const KNOWN = [[Z, 0, 0, 6.55], [Z, 120, -300, 8.288353820745032], [Z, -700, 200, 5.620089916695505], [Z, 640, 455, 3.141310428181321], [Z, -148, -342, 8.825865525929368], [Z, 230, -560, 9.666810610583207], [Z, -400, 40, 6.57772237023679], [Z, 330, -505, 9.123031124533632], [Z, -760, 335, 5.103360467914556], [Z, 900, 600, 2.878849576348362], [Z, 0, 540, 3.320674368705003], [Z, 742, 10, 6.050119856088586], [B, 0, 0, 4.124311329582511], [B, 120, -300, 4.391315202471001], [B, -700, 200, 4.222173231980527], [B, 640, 455, 2.687719249810801], [B, -148, -342, 2.606674661052968], [B, 230, -560, 3.4], [B, -400, 40, -3.6], [B, 330, -505, 3.25877184759169], [B, -760, 335, 4.302696862000966], [B, 900, 600, 2.722708523446616], [B, 0, 540, 2.4573918950340863], [B, 742, 10, 3.6033631031752487]];
// what is passed over as too far off must truly be too far off to matter
await ok('the ground of Zhouyuan and of Babylon is what the long way of finding it gives', () => {
  for (let i = 0; i < 40000; i++) {
    const u = (rnd() * 2 - 1) * 1300, v = (rnd() * 2 - 1) * 1100, w = Z.offWay(u, v), q = Z.offWay(u, v, 3); assert.ok(w < 3 ? q === w : q >= 3, `a way at ${u}, ${v}`);
    if (!(u > 480 && v > 330)) assert.ok(Z.offPool(u, v) >= 26, `a pool at ${u}, ${v}`);
    const a = (rnd() * 2 - 1) * 3200, b = (rnd() * 2 - 1) * 1200; if (!((b > -606 && b < -540) || (b > 314 && b < 376))) assert.ok(B.offCanal(a, b) >= 5, `a canal at ${a}, ${b}`);
  }
  // heights taken from the grounds as they were before
  for (const [M, x, z, h] of KNOWN) assert.ok(Math.abs(M.landAt(x, z) - h) < 1e-9, `${x}, ${z}`);
});
// (a program made ready before a thing wears the air and the city's light is thrown away, and made again in the picture it is first seen in)
await ok('what comes into Karnak is dressed before its programs are made ready', () => {
  const read = (f) => readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8'), warm = read('city/stage.js').match(/warm = async \(o\) => \{(.*?)\};/s)[1];
  const at = ['await begun', 'air?.dress(o)', 'o.traverse(lightOn)', 'await aside('].map((k) => warm.indexOf(k)); assert.ok(at.every((x, i) => x >= 0 && (!i || x > at[i - 1])), at.join());
  assert.match(read('sky.js'), /\bupdate, dress, peek\b/);
});
console.log(`city-smooth: ${n} checks passed`);
