// The liquid glyphs (src/mercury-*.js) — what the smooth work promised and must
// keep. Run: node test/mercury.test.mjs
//
// Most of mercury lives behind WebGL and the DOM, so most of what can go wrong
// is caught in a browser (scripts/code-smoke.mjs). What CAN run here runs as
// behaviour: the startup bake against shapes whose distance is known; the
// quality profile's mapping; the pixels a mark is drawn at; the border's hover
// band; the bake height. The rest are guards on source text for promises that are one line
// each and easy to undo by accident (the pacer's order, dt never negative,
// the prime pass owning no clock, the depth buffer, no polling).

import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const MB = read('src/mercury-buttons.js');
const MOUNT = read('src/mercury-mount.js');
const CSS = read('styles.css');

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };

// A slice of the module's source, from one marker up to (not including) the next.
const slice = (src, from, to) => {
  const a = src.indexOf(from), z = src.indexOf(to, a + 1);
  assert.ok(a >= 0 && z > a, `markers not found: ${from} … ${to}`);
  return src.slice(a, z);
};

// The quality profile reaches the module through a sink and through the y3k:gfx
// event. A stand-in window catches the listener and the console handle.
const heard = {};
globalThis.window = { addEventListener: (t, f) => { heard[t] = f; } };
const merc = await import('../src/mercury-buttons.js');
const Q = () => ({ ...window.__merc.quality });

console.log('\nthe startup bake:');

// SHAPES WHOSE DISTANCE IS KNOWN, in a picture H tall (30 Dec 2026). The metal reads its shine from how fast the distance
// changes from one texel to the next, so a transform that is a texel out beside an outline is a glyph that looks
// pixelated: until then it was, by up to 1.5, and its slope by a half.
const rot = (x, y, t) => [x * Math.cos(t) + y * Math.sin(t), y * Math.cos(t) - x * Math.sin(t)];
const cap = (u, v, l, r) => Math.hypot(Math.max(Math.abs(u) - l, 0), v) - r;
const SHAPES = (H) => {
  const c = H / 2 - 0.37, m = H / 3.4;   // one unit of the drawing, in texels
  return {
    'a slanted stroke': (x, y) => cap(...rot(x - c, y - c, 0.19), 0.7 * m, 0.1 * m),
    'an upright stroke': (x, y) => cap(y - c, x - c, 0.7 * m, 0.1 * m),
    'a ring': (x, y) => Math.abs(Math.hypot(x - c, y - c) - 0.7 * m) - 0.1 * m,
    'a dot': (x, y) => Math.hypot(x - c, y - c) - 0.5 * m,
    'a hairline': (x, y) => cap(...rot(x - c, y - c, 0.6), 0.8 * m, 0.02 * m),
  };
};
// what a browser hands over: how much of each texel the shape covers
function drawn(f, W, H, S = 16) {
  const a = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = f(x, y);
    if (d > 1.2) continue;
    if (d < -1.2) { a[y * W + x] = 255; continue; }
    let k = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (f(x + (i + 0.5) / S - 0.5, y + (j + 0.5) / S - 0.5) < 0) k++;
    a[y * W + x] = Math.round(255 * k / (S * S));
  }
  return a;
}
// the same drawn softly, as a picture shown smaller than it is
function softly(a, W, H) {
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : a[y * W + x]), o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) t += at(x + i, y + j) * (2 - Math.abs(i)) * (2 - Math.abs(j));
    o[y * W + x] = Math.round(t / 16);
  }
  return o;
}
// and as a cut-out: its body not quite solid and its ground not quite clear, which is how real pictures come
function cutOut(a) {
  let s = 5;
  return a.map((v) => { s = (s * 1103515245 + 12345) >>> 0; const r = (s >>> 16) % 5; return v === 255 ? 254 - r : v === 0 ? r : v; });
}
// how far out the distance is (texels) and its slope (a texel), from a texel and a half outside to the middle
function judge(d, f, W, H) {
  let n = 0, e2 = 0, g2 = 0, gn = 0;
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    const t = f(x, y);
    if (t > 1.5) continue;
    n++; e2 += (d[y * W + x] - t) ** 2;
    const tx = (f(x + 1, y) - f(x - 1, y)) / 2, ty = (f(x, y + 1) - f(x, y - 1)) / 2;
    if (Math.hypot(tx, ty) < 0.985) continue;   // not across a crease
    g2 += ((d[y * W + x + 1] - d[y * W + x - 1]) / 2 - tx) ** 2 + ((d[(y + 1) * W + x] - d[(y - 1) * W + x]) / 2 - ty) ** 2;
    gn++;
  }
  return { far: Math.sqrt(e2 / n), slope: Math.sqrt(g2 / gn) };
}
// a half float, read back
const half = (h) => { const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023; return e ? s * (1 + m / 1024) * 2 ** (e - 15) : s * m * 2 ** -24; };

// The transform, lifted out of the module as it stands. MessageChannel is
// shadowed so its slices yield through setTimeout (an open port would keep
// node alive after the last test).
const SDF_RANGE = Number(/const SDF_RANGE = ([\d.]+);/.exec(MB)[1]);
const { encodeSDF } = new Function('SDF_RANGE', 'MessageChannel',
  slice(MB, 'const EDT_FAR', '// THE BAKES RUN ONE AT A TIME') + '\nreturn { encodeSDF };')(SDF_RANGE, undefined);

const texels = (px, H) => Float32Array.from(px, (h) => half(h) * SDF_RANGE * H / 3.4);

await ok('a baked outline is where the drawing has it, and its slope is true', async () => {
  for (const H of [128, 256]) for (const [name, f] of Object.entries(SHAPES(H))) {
    const crisp = drawn(f, H, H), thin = name === 'a hairline';
    for (const [how, a, far, slope] of [
      ['crisp', crisp, 0.06, 0.06],
      ['a cut-out', cutOut(crisp), 0.06, 0.06],
      ['drawn softly', softly(crisp, H, H), thin ? 0.35 : 0.08, thin ? 0.2 : 0.06],   // a hairline drawn softly never fills a texel
    ]) {
      if (H === 128 && how === 'drawn softly') continue;
      const { px } = await encodeSDF(a, H, H, 1.7);
      assert.ok(px instanceof Uint16Array && px.length === H * H, 'one half float a texel');
      const j = judge(texels(px, H), f, H, H);
      assert.ok(j.far < far, `${name}, ${how}, ${H}: ${j.far.toFixed(3)} texels out`);
      assert.ok(j.slope < slope, `${name}, ${how}, ${H}: its slope is ${j.slope.toFixed(3)} out`);
    }
  }
});

await ok('a drawing made thicker is the same outline, moved', async () => {
  const H = 256, f = SHAPES(H)['a slanted stroke'], a = drawn(f, H, H), grow = 2.5;
  const { px } = await encodeSDF(a, H, H, 1.7, { grow });
  const j = judge(texels(px, H), (x, y) => f(x, y) - grow, H, H);
  assert.ok(j.far < 0.06, `${j.far.toFixed(3)} texels out`);
});

await ok('a picture whose outline is asked smoother loses its wavers and keeps its place', async () => {
  // a dot whose rim wavers by a texel every few texels round, as an enlarged picture's does
  const H = 256, dot = SHAPES(H)['a dot'], c = H / 2 - 0.37;
  const waver = (x, y) => dot(x, y) + 0.6 * Math.sin(48 * Math.atan2(y - c, x - c));
  const a = drawn(waver, H, H);
  const rough = judge(texels((await encodeSDF(a, H, H, 1.7)).px, H), dot, H, H);
  const smooth = judge(texels((await encodeSDF(a, H, H, 1.7, { soft: 4 })).px, H), dot, H, H);
  assert.ok(smooth.slope < rough.slope / 3, `its slope ${rough.slope.toFixed(3)} -> ${smooth.slope.toFixed(3)}`);
  assert.ok(smooth.far < 0.4, `${smooth.far.toFixed(3)} texels out`);   // a bend this tight draws in by a quarter of a texel
});

await ok('nothing, everything, one texel and noise all come back within range', async () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  for (const [W, H] of [[64, 48], [119, 119], [301, 97], [1, 1], [3, 40]]) {
    for (const kind of ['empty', 'full', 'speckle']) {
      const a = new Uint8Array(W * H);
      if (kind === 'full') a.fill(255);
      if (kind === 'speckle') for (let i = 0; i < a.length; i++) a[i] = rnd() < 0.3 ? Math.floor(rnd() * 256) : 0;
      const { px } = await encodeSDF(a, W, H, 1.7);
      assert.equal(px.length, W * H);
      const v = Array.from(px, half);
      assert.ok(v.every((x) => x >= -1 && x <= 1), `${W}x${H} ${kind}: out of range`);
      if (kind === 'empty') assert.ok(v.every((x) => x === 1), 'nothing drawn is all outside');
      if (kind === 'full') assert.ok(v.every((x) => x === -1), 'all drawn is all inside');
    }
  }
});

await ok('bakes follow the drawn size on desktop, except the hairline marks', () => {
  const bakeHeightFor = new Function('BAKE_H', 'COARSE',
    slice(MB, 'function bakeHeightFor', 'function bakeKeyFor') + '\nreturn bakeHeightFor;')(512, false);
  assert.equal(bakeHeightFor(238), 333, 'a 70px rail glyph at dpr 2: 1.4x its 238 device px');
  assert.equal(bakeHeightFor(60), 128, 'never under 128');
  assert.equal(bakeHeightFor(900), 512, 'never over BAKE_H');
  assert.equal(bakeHeightFor(238, true), 512, 'the cursive and the univispira keep the full bake');
  for (const m of ["['brain-toggle'", 'imageEl: loginLogo', 'imageEl: enterUnivi']) {
    const at = MOUNT.indexOf(m);
    assert.ok(at > 0 && /fullBake: true/.test(MOUNT.slice(at, at + 400)), `${m} keeps fullBake`);
  }
});

await ok('baked bytes are cached across visits under a versioned key, and kept for a context restore', () => {
  assert.ok(/const BAKE_VERSION = \d+;/.test(MB));
  assert.ok(MB.includes("'v' + BAKE_VERSION + '|'"), 'the IndexedDB key carries the version');
  assert.ok(/gl\.texImage2D\(gl\.TEXTURE_2D, 0, gl\.R16F, W, H, 0, gl\.RED, gl\.HALF_FLOAT, px\)/.test(MB), 'uploaded as half floats');
  assert.ok(/instanceof Uint16Array/.test(MB), 'bytes an older visit kept are not taken for a new bake');
  const restored = slice(MB, "addEventListener('webglcontextrestored'", 'return R;');
  assert.ok(!/bakeBytes|encodeSDF|rasterize/.test(restored), 'a restore re-uploads, it never re-bakes');
  const code = (MB + MOUNT + read('src/mercury.js') + read('src/mercury-gl.js')).replace(/\/\/.*$/gm, '');
  assert.ok(!/requestIdleCallback/.test(code), 'no requestIdleCallback (APPSTORE)');
});

console.log('\nthe quality profile:');

await ok('no call is today: flowing, uncapped, the governor free, borders swell', () => {
  const q = Q();
  assert.deepEqual([q.still, q.cap, q.ssMax, q.octPin, q.ringHover], [false, Infinity, Infinity, 0, true]);
});

await ok('smooth holds the liquid, caps the pixels, pins one octave, stills the borders', () => {
  merc.setMercuryQuality({ tier: 'smooth', liquid: 'still', maxDpr: 1.5, motion: 'less' });
  const q = Q();
  assert.deepEqual([q.still, q.cap, q.ssMax, q.octPin, q.ringHover], [true, 1.5, 1, 1, false]);
});

await ok('low only holds the liquid still; mid and high are today', () => {
  merc.setMercuryQuality({ tier: 'low', liquid: 'still', maxDpr: 1.5 });
  let q = Q();
  assert.deepEqual([q.still, q.cap, q.ssMax, q.octPin, q.ringHover], [true, Infinity, Infinity, 0, true]);
  merc.setMercuryQuality({ tier: 'mid', liquid: 'flow', maxDpr: 2 });
  q = Q();
  assert.deepEqual([q.still, q.cap, q.ssMax, q.octPin, q.ringHover], [false, Infinity, Infinity, 0, true]);
});

await ok('a mark is drawn at the screen\'s own pixels in every tier, a small one twice as fine', () => {
  const num = (name) => new Function(`return ${new RegExp(`const ${name} = ([^;]+);`).exec(MB)[1]}`)();
  const scale = (screen, coarse, ssMax, cfg, css) => new Function('R', 'COARSE', 'FINE', 'FINE_PX', 'SS', 'Q', 'resScale',
    slice(MB, 'function markScale', '// ONTO WHOLE PIXELS') + '\nreturn markScale;')({ screen }, coarse, num('FINE'), num('FINE_PX'), num('SS'), { ssMax }, (want) => want)(cfg, css, css);
  assert.equal(scale(2, false, Infinity, {}, 44), 4, 'a glyph on a Retina screen: two samples a pixel each way');
  assert.equal(scale(2, false, 1, {}, 44), 4, 'and the same in the smooth tier, where it was drawn at 1.5 and stretched');
  assert.equal(scale(1, false, 1, {}, 44), 2, 'on a plain screen too');
  assert.equal(scale(2, false, 1, { ss: 2 }, 170), 2, 'the name in the smooth tier: the screen\'s own pixels, once');
  assert.equal(scale(3, true, Infinity, {}, 44), 3, 'a phone: its own pixels, where it was drawn at 1.5');
  assert.equal(scale(2, true, Infinity, { ss: 2 }, 44), 2, 'and never more than 3 a CSS px there');
});

await ok('the y3k:gfx event reaches it too, and a bad profile never throws', () => {
  assert.equal(typeof heard['y3k:gfx'], 'function');
  heard['y3k:gfx']({ detail: { tier: 'smooth', liquid: 'still', maxDpr: 1.25 } });
  assert.equal(Q().cap, 1.25);
  heard['y3k:gfx']({ detail: null });
  merc.setMercuryQuality(undefined);
  assert.equal(Q().still, false, 'no profile is the default profile');
  assert.ok(/export \{ setMercuryQuality \} from '\.\/mercury-buttons\.js';/.test(MOUNT), 're-exported for main.js');
});

console.log('\nthe loop:');

await ok('the pacer is asked after re-scheduling; dt is between drawn frames and never negative', () => {
  const frame = slice(MB, 'const frame = (now, schedule = true) => {', 'r.renderNow = () => {');
  assert.ok(/import \{ due \} from '\.\/pace\.js';/.test(MB));
  assert.ok(/requestAnimationFrame\(frame\);[\s\S]{0,400}if \(!due\(now\)\) return;/.test(frame), 'schedule first, then ask');
  assert.ok(frame.includes('Math.max(0, Math.min(0.05, (now - last) / 1000))'), 'dt clamped to [0, 0.05]');
  for (const f of ['src/mercury.js', 'src/mercury-gl.js']) {
    const s = read(f);
    assert.ok(/import \{ due \} from '\.\/pace\.js';/.test(s) && /requestAnimationFrame\((flow|frame)\);\s*if \(!due\(now\)\) return;/.test(s), f);
  }
});

await ok('the prime pass owns no clock and draws only new arrivals', () => {
  const prime = slice(MB, 'r.renderNow = () => {', 'requestAnimationFrame(frame);');
  assert.ok(!/frame\(|r\.fc|last =|frameMs|advanceLiquid|advanceTide/.test(prime.replace(/\/\/.*$/gm, '')), 'no counters, no clocks');
  assert.ok(/pass\(performance\.now\(\), 0, 0, true\)/.test(prime));
  assert.ok(MB.includes('if (prime && (b.drawn || b.stagger < r.primeFrom)) continue;'));
});

await ok('no depth or stencil buffer beside the shared canvas', () => {
  assert.ok(/getContext\('webgl2', \{ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false \}\)/.test(MB));
});

await ok('frozen means frozen: every body under the still tier, and a tide only while it turns', () => {
  assert.ok(MB.includes('if ((b.still || Q.still) && b.drawn && !active && !b.wasActive && !(MAT_EASE && b.matLive) && !tideWake) continue;'));
  assert.ok(MB.includes('const tideWake = TIDE.moving && !Q.still;'));
  assert.ok(MB.includes('if (active || !Q.still) b.clock += flowMs;'), 'the flow clock runs only while touched');
});

console.log('\nthe border under the hand:');

// nearBand, lifted out of mount() with a body wrapped round a 1000x600 box.
const nearBandSrc = slice(MB, 'const nearBand = (e, rect) => {', 'const onMoveSoft');
const ringBody = (w, h, framePx, shape) => {
  const unit = 40, M = shape === 10 ? Math.max(10, framePx * 2.6) : Math.max(10, Math.min(18, h * 0.22));
  const cw = w + M, ch = h + M, frameT = (framePx / 2) / unit;
  const b = { shapeId: shape, rangeX: cw / (2 * unit), frameT, radius: 16 / unit,
    frameVec: shape === 10 ? [(w / 2) / unit, frameT] : [(w / 2) / unit, (h / 2) / unit] };
  const near = new Function('b', 'cfg', 'SHAPES', nearBandSrc + '\nreturn nearBand;')(b, { framePx }, { frame: 8, line: 10 });
  const rect = { left: 0, top: 0, width: cw, height: ch };
  return (x, y) => near({ clientX: cw / 2 + x, clientY: ch / 2 + y }, rect);
};

await ok('a frame wakes only near its metal, never over the room it frames', () => {
  const near = ringBody(1000, 600, 6, 8);
  assert.equal(near(0, 0), false, 'the middle of the room');
  assert.equal(near(200, -100), false, 'over the orb');
  assert.equal(near(500, 0), true, 'on the right edge');
  assert.equal(near(488, 0), true, 'just inside it');
  assert.equal(near(508, 0), true, 'just outside it');
  assert.equal(near(460, 0), false, '40px in');
  assert.equal(near(0, -300), true, 'on the top edge');
});

await ok('a divider wakes along its line, not across the section', () => {
  const near = ringBody(400, 1, 3, 10);
  assert.equal(near(0, 0), true);
  assert.equal(near(150, 8), true);
  assert.equal(near(0, 40), false);
});

console.log('\nthe sweep and the chrome:');

await ok('the sweep looks at what was added, skips the churn, and draws only when it mounted', () => {
  assert.ok(/const SKIP_WITHIN = '\.code-root, #chat-history';/.test(MOUNT));
  assert.ok(/const SKIP_SELF = 'canvas\.mercury-blob, i\.liq-div, ' \+ SKIP_WITHIN;/.test(MOUNT));
  assert.ok(/if \(!covered\) made \+= ringAll\(n\);/.test(MOUNT) && /if \(made\) renderNow\(\);/.test(MOUNT));
  assert.ok(!/querySelectorAll\('\.liquid-ringed'\)\.length/.test(MOUNT), 'no recount over the document');
  assert.ok(/const LIVE = new Set\(\);/.test(MOUNT));
});

await ok('no polling, no giant data URLs, folded rails draw nothing', () => {
  assert.ok(!/setInterval\(/.test(MOUNT), 'the slider bead has no interval');
  assert.ok(/c\.toBlob\(/.test(MOUNT) && /URL\.createObjectURL\(blob\)/.test(MOUNT), 'grain as a blob: URL');
  assert.ok(/'home-nav': railGate\('nav-collapsed'\), 'home-nav-right': railGate\('nav-collapsed-right'\)/.test(MOUNT));
});

console.log('\nwhat nobody can see draws nothing:');

// A gate, lifted out of mountAppMercury and run against a stand-in body and
// clock. Anything else the slice reads is handed in by name.
const gateRig = (src, ret, extra = {}) => {
  const cls = new Set(), clock = { t: 0 };
  const fn = new Function('document', 'performance', ...Object.keys(extra), src + '\nreturn ' + ret + ';')(
    { body: { classList: { contains: (c) => cls.has(c) } } }, { now: () => clock.t }, ...Object.values(extra));
  return { fn, cls, clock };
};

await ok('the wordmark draws only while the stylesheet shows it, and outlasts its fade', () => {
  // The classes and the fade are read out of the stylesheet, so the gate and
  // the rule that hides the name cannot drift apart.
  const rule = /\n(body[^{\n]*\.home-brand[^{\n]*)\{ opacity: 0; \}/.exec(CSS);
  assert.ok(rule, 'the stylesheet no longer hides the name by opacity');
  const sels = rule[1].split(',').map((s) => s.trim());
  const need = sels.map((s) => /^body:not\(\.([a-z-]+)\) \.home-brand$/.exec(s)).filter(Boolean).map((m) => m[1]);
  const veto = sels.map((s) => /^body\.([a-z-]+) \.home-brand$/.exec(s)).filter(Boolean).map((m) => m[1]);
  assert.equal(need.length + veto.length, sels.length, 'a selector this cannot read: ' + rule[1]);
  const fades = [...CSS.matchAll(/\.home-brand \{[^}]*?transition: opacity ([\d.]+)s/g)].map((m) => +m[1] * 1000);
  assert.ok(fades.length >= 2, 'the name\'s fade (and Smooth\'s) is not where this looks');
  const fade = Math.max(...fades);
  const { fn: shown, cls, clock } = gateRig(slice(MOUNT, 'let brandHideAt = 0;', 'const brandH = mount('), 'brandShown');
  const home = () => { cls.clear(); for (const c of need) cls.add(c); };
  const hides = [...need.map((c) => () => cls.delete(c)), ...veto.map((c) => () => cls.add(c)),
    // no exceptions: chess and the world keep the chat through a panel, not the name
    () => { cls.add('panel-open'); cls.add('in-chess'); }, () => { cls.add('panel-open'); cls.add('in-world'); }];
  for (const hide of hides) {
    home(); clock.t += 5000;
    assert.equal(shown(), true, 'the name does not draw at home');
    hide();
    const t0 = clock.t, under = [...cls].join(' ');
    assert.equal(shown(), true, 'the liquid leaves ahead of the fade under ' + under);
    clock.t = t0 + fade - 1;
    assert.equal(shown(), true, `gone before the ${fade}ms fade ends under ${under}`);
    clock.t = t0 + fade + 200;
    assert.equal(shown(), false, 'still pouring, unseen, under ' + under);
    home();
    assert.equal(shown(), true, 'the way back is not instant');
  }
  assert.ok(/visibleWhen: brandShown,/.test(slice(MOUNT, 'const brandH = mount(brand, {', '});')), 'the mount is not on the gate');
});

await ok('the chat row is on the shown-gate on a desktop too', () => {
  const src = slice(MOUNT, 'let hideAt = 0;', 'const $ = (id)');
  for (const coarse of [true, false]) {
    const { fn: when, cls, clock } = gateRig(src, 'whenChat', { coarse });
    const who = coarse ? 'touch' : 'a desktop';
    assert.equal(typeof when, 'function', who + ' pours the chat row behind every panel and all of y3kode');
    cls.add('in-home');
    assert.equal(when(), true, who + ' hides the row at home');
    cls.add('panel-open'); clock.t = 1; when(); clock.t = 1000;
    assert.equal(when(), false, who + ' pours the row under a panel');
    cls.add('in-world');
    assert.equal(when(), true, who + ' hides the row the world keeps');
  }
});

console.log('\nthe liquid marks under a thumb:');

await ok('a sheet\'s X and a window\'s lights are 44px targets on touch, without moving the sheet head', () => {
  // Layout cannot run here, so the geometry is done from the stylesheet's own
  // numbers: every box, padding and reach the targets are made of.
  const i = CSS.indexOf('@media (pointer: coarse), (hover: none) {');
  assert.ok(i > 0, 'the coarse-pointer block is gone');
  const blk = CSS.slice(i, CSS.indexOf('\n}', i));
  const num = (re, src, what) => { const m = re.exec(src); assert.ok(m, what + ' is gone'); return +m[1]; };
  // the X: a reach round its box, never a bigger box (the head would grow 14px)
  const xBox = num(/\n\.x \{[^}]*width: (\d+)px; height: \1px;/, CSS, 'the X\'s box');
  assert.ok(/\.x \{ position: relative; \}/.test(blk), 'the X\'s reach has no anchor');
  assert.ok(!/\.x \{[^}]*(width|height)/.test(blk), 'the X box grows on touch, and every sheet head with it');
  const xReach = num(/\.x::before \{ content: ''; position: absolute; inset: -(\d+)px;/, blk, 'the X\'s reach');
  assert.ok(xBox + 2 * xReach >= 44, `the X is ${xBox + 2 * xReach}px under a thumb`);
  const headPad = num(/\n\.sheet-head \{[^}]*padding: (\d+)px/, CSS, 'the sheet head\'s padding');
  assert.ok(xReach <= headPad, 'the X\'s reach leaves the sheet head, where the sheet clips it');
  // the lights: each reach meets the next and never covers it (the later light
  // would win the overlap), and the outer two have room at the ends of the row
  const light = num(/\n\.win-light \{[^}]*width: (\d+)px; height: \1px;/, CSS, 'a light\'s box');
  const gap = num(/\.win-lights \{ gap: (\d+)px;/, blk, 'the lights\' touch gap');
  const pad = num(/\.win-lights \{[^}]*padding: 0 (\d+)px;/, blk, 'the room at the row\'s ends');
  const reach = num(/\.win-light::before \{ content: ''; position: absolute; inset: -(\d+)px;/, blk, 'a light\'s reach');
  assert.ok(light + 2 * reach >= 44, `a light is ${light + 2 * reach}px under a thumb`);
  assert.ok(2 * reach <= gap, 'two lights\' reaches overlap: a tap can close a window it meant to minimize');
  const bar = /\n\.win-bar \{[^}]*gap: (\d+)px;[^}]*padding: \d+px (\d+)px/.exec(CSS);
  assert.ok(bar, 'the window bar\'s gap and padding are not where this looks');
  assert.ok(pad + +bar[1] >= reach && pad + +bar[2] >= reach, 'an outer light\'s reach runs into the title or off the window');
});

console.log(`\n${passed} checks passed.`);
