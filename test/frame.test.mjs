// THE FRAME (src/game/frame.js; 29 December 2026): the picture the world is drawn into, the chain of passes over it and
// the last step that brings it to the canvas. What can be known without a screen: the chain's order, switches and tiers; which
// frame a canvas is born with; the curve's numbers; that a lighter page shows the same colours; and that three.js is told
// the picture is the screen, by a renderer that only writes down what it is asked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (id, ctx, next) => (id === 'three' ? { url: new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(id, ctx)) });
const THREE = await import('three');
const { TIERS, ORDER, CURVES, DEFAULT, SAMPLES, SMOOTH, smoothFor, PROOF, proofOf, toLinear, toScreen, shoulder, LIGHT, HELD, lostIn, lastOf, liteOf, modeOf, handheld, curveOf, canvasFor, running, createFrame } = await import('../src/game/frame.js');

let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const near = (a, b, e, why = '') => assert.ok(Math.abs(a - b) <= e, `${why} ${a} is not within ${e} of ${b}`);
const names = (l) => l.map((p) => p.name).join();
// a renderer that draws nothing: it writes down where each drawing went, and with what; what was asked of the card itself (gl);
// and it can be a poorer card (card.halves: half floats cannot be drawn into; card.proof: what the canvas gives back for the
// known colour), at birth or after its canvas was lost (heard: what the canvas was asked to tell); card.back: what a read of
// a whole target gives back
function fake({ two = true, floats = true, halves = true, proof = null, w = 300, h = 200, ratio = 1 } = {}) {
  const props = new WeakMap(), log = [], gl = [], heard = {}, card = { halves, proof, ratio }; let cur = null, into = null;
  const R = {
    capabilities: { isWebGL2: two }, extensions: { has: (n) => floats && n === 'EXT_color_buffer_float' },
    properties: { get: (o) => { let p = props.get(o); if (!p) props.set(o, p = {}); return p; } },
    getDrawingBufferSize: (v) => v.set(w, h), getPixelRatio: () => card.ratio,
    domElement: { addEventListener: (n, fn) => { heard[n] = fn; }, removeEventListener: (n, fn) => { if (heard[n] === fn) delete heard[n]; } },
    state: { buffers: { color: { setClear: (...a) => gl.push(['clear colour', ...a]), setMask: (m) => gl.push(['mask', m]) } } },
    getContext: () => ({ FRAMEBUFFER: 1, FRAMEBUFFER_COMPLETE: 2, COLOR_BUFFER_BIT: 16384, RGBA: 3, UNSIGNED_BYTE: 4,
      checkFramebufferStatus: () => (!card.halves && cur?.texture.type === THREE.HalfFloatType ? 3 : 2),
      readPixels: (x, y, a, b, f, t, into) => { gl.push(['read', cur]); into.set([...(card.proof || proofOf()), 255]); },
      clear: (bits) => gl.push(['clear', bits, cur]), colorMask: (...a) => gl.push(['colorMask', ...a]) }),
    autoClear: false, toneMapping: -1,
    // (as three.js: a smoothed target is drawn into its smoothed buffer; a read of pixels ends with the resting target's PLAIN buffer bound)
    setRenderTarget(t) { cur = t ?? null; into = cur ? (cur.samples > 0 ? 'smoothed' : 'plain') : null; }, getRenderTarget() { return cur; },
    readRenderTargetPixels(t, x, y, a, b, buffer) { gl.push(['read back', t]); into = cur ? 'plain' : null; if (card.broken) throw new Error('the read broke'); buffer?.fill?.(7); card.back?.(buffer, a, b); },
    render(scene, camera) { const m = scene.children?.[0]?.material, u = m?.uniforms || {}; log.push({ to: cur, scene, camera, clear: R.autoClear, shader: m?.fragmentShader || '', u: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v.value])) }); },
    setSize(nw, nh) { w = nw; h = nh; },
  };
  return { R, log, gl, card, heard, real: () => cur, into: () => into };
}
const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera();
const pass = (name, more = {}) => { const p = { name, made: 0, drawn: [], gone: 0, sized: [], make() { p.made += 1; }, draw(io) { p.drawn.push({ read: io.read, write: io.write, encoded: io.encoded, depth: io.depth, camera: io.camera }); return more.idle ? false : undefined; }, size(a, b) { p.sized.push([a, b]); }, dispose() { p.gone += 1; }, ...more }; delete p.idle; return p; };

await ok('the chain runs its passes lowest first, and each has its switch and its tier', () => {
  const l = [{ name: 'blur', order: ORDER.blur }, { name: 'glow', order: ORDER.glow }, { name: 'occlusion', order: ORDER.occlusion, on: false }, { name: 'shafts', order: ORDER.shafts }, { name: 'haze', order: ORDER.glow, tier: 'lite' }];
  assert.equal(names(running(l)), 'shafts,glow,haze,blur');
  assert.equal(names(running(l, { tier: 'lite' })), 'haze', 'at the lighter tier only what says it is light enough');
  assert.equal(names(running(l, { on: false })), '', 'one switch for the whole of it');
  l[2].on = true; assert.equal(names(running(l)), 'occlusion,shafts,glow,haze,blur');
  assert.deepEqual(TIERS, ['lite', 'full']); assert.ok(ORDER.occlusion < ORDER.shafts && ORDER.shafts < ORDER.glow && ORDER.glow < ORDER.blur);
  assert.equal(names(running([{ name: 'b', order: 5 }, { name: 'a', order: 5 }])), 'a,b', 'the same place: by name, so the order never depends on who came first');
});

await ok('a canvas is born with a picture, or without one on a lighter page, and the address can ask', () => {
  assert.equal(modeOf(false), 'full'); assert.equal(modeOf(true), 'lite');
  assert.equal(modeOf(false, '?frame=off'), 'off'); assert.equal(modeOf(true, '?a=1&frame=off'), 'off');
  assert.equal(modeOf(false, '?frame=lite'), 'lite'); assert.equal(modeOf(true, '?frame=full'), 'full'); assert.equal(modeOf(false, '?frame=fuller'), 'full'); assert.equal(modeOf(true, '?reframe=full'), 'lite');
  // a phone is told as the island tells one, a finger for a pointer and a small screen, and is born without a picture
  assert.equal(handheld(), false, 'no page at all: not a phone');
  try {
    const page = (coarse, width, height) => { globalThis.matchMedia = (q) => ({ matches: coarse && q === '(pointer: coarse)' }); globalThis.screen = { width, height }; return handheld(); };
    assert.equal(page(true, 390, 844), true); assert.equal(page(true, 844, 390), true, 'held either way');
    assert.equal(page(true, 1024, 1366), false, 'a large tablet keeps the picture'); assert.equal(page(false, 390, 844), false, 'a small window with a mouse is not a phone');
    assert.equal(modeOf(page(true, 390, 844)), 'lite'); assert.equal(modeOf(page(true, 390, 844), '?frame=full'), 'full', 'and the address can still ask');
  } finally { delete globalThis.matchMedia; delete globalThis.screen; }
  assert.equal(curveOf(''), DEFAULT); assert.equal(curveOf('?tone=agx'), 'agx'); assert.equal(curveOf('?x=1&tone=none'), 'none'); assert.equal(curveOf('?tone=purple'), DEFAULT); assert.equal(curveOf('?curve=aces'), DEFAULT, 'that word is the true sky\'s own');
  assert.deepEqual(canvasFor('full'), { antialias: false, depth: false, stencil: false }, 'the picture has the depth and the smoothing: the canvas needs neither');
  assert.deepEqual(canvasFor('lite'), { antialias: true }); assert.deepEqual(canvasFor('off'), { antialias: true });
});

await ok('the curve in use leaves alone whatever the screen can show', () => {
  assert.equal(DEFAULT, 'keep'); assert.equal(CURVES.keep.start, 1);
  for (const c of [[0, 0, 0], [1, 1, 1], [0.2, 0.5, 0.9], [1, 0, 0.3], [0.999, 1, 0.5]]) assert.deepEqual(shoulder(c), c);
  for (const c of [[0.2, 0.5, 0.89], [0.9, 0.1, 0]]) assert.deepEqual(shoulder(c, CURVES.soft), c, 'the softer one, under its start');
});

await ok('what is brighter than white comes back to white keeping its hue, paler the brighter it was', () => {
  let was = 0;
  for (const k of [1.01, 1.5, 2, 5, 14, 100, 1e4]) {
    const c = [k, k * 0.5, k * 0.1], [r, g, b] = shoulder(c);
    near(r, 1, 1e-9, 'the brightest of the three is white\'s'); assert.ok(g <= 1 && b <= 1 && g > b);
    near((r - g) / (r - b), (c[0] - c[1]) / (c[0] - c[2]), 1e-9, 'the hue is the same');
    assert.ok(b > was, 'and it pales'); was = b;
  }
  const [r, g, b] = shoulder([2, 1, 0.2]); assert.ok(g < 0.6 && b < 0.25, 'an orange fire stays orange (cut off by the screen alone it was yellow: 1, 1, 0.2)');
  // the softer one bends before white, without a step where it starts, and never reaches past white
  near(shoulder([0.9 + 1e-9, 0.2, 0.2], CURVES.soft)[0], 0.9, 1e-6); let last = 0;
  for (let v = 0.9; v < 40; v *= 1.07) { const x = shoulder([v, v, v], CURVES.soft)[0]; assert.ok(x > last && x <= 1, String(v)); last = x; }
  assert.ok(shoulder([1, 1, 1], CURVES.soft)[0] < 1, 'its whites are a shade under white: that is its price');
  for (const c of [[3, 3, 3], [0.5, 0.5, 0.5], [9, 0.1, 0.1]]) for (const v of shoulder(c, CURVES.neutral)) assert.ok(v >= 0 && v <= 1);
});

await ok('the screen\'s encoding and its undoing are three.js\'s own, above white too', () => {
  for (const v of [0, 0.001, 0.0031308, 0.02, 0.2, 0.5, 1, 2, 5, 13, 40]) near(toLinear(toScreen(v)), v, v * 2e-4 + 1e-7, 'there and back');
  near(toScreen(1), 1, 1e-12); near(toScreen(0.214), 0.5, 2e-3); near(toLinear(2), 4.95, 0.02, 'twice white on the screen\'s scale is five times its light'); near(toLinear(3), 12.83, 0.05);
  assert.ok(LIGHT.includes('frameLight(sampler2D t, vec2 uv, bool encoded)'), 'what a pass reads the picture with');
});

await ok('a colour under nought is held at nought before three.js raises it to a power, for as long as a picture lives', async () => {
  // three.js's own step, the last line of every material: the screen's numbers by a power, and its straight piece chosen by a
  // sum. A colour under nought raised to a power is no number, and a sum keeps it, whatever it is weighed by
  const text = () => THREE.ShaderChunk.colorspace_pars_fragment, step = text(), head = 'vec4 sRGBTransferOETF( in vec4 value ) {\n';
  const own = '\treturn vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );\n}';
  assert.ok(step.includes(head + own), 'three.js\'s step is the one this was written for');
  const mix = (a, b, t) => a * (1 - t) + b * t, three = (v) => mix(Math.pow(v, 0.41666) * 1.055 - 0.055, v * 12.92, v <= 0.0031308 ? 1 : 0), held = (v) => three(v < 0 ? 0 : v);
  for (const v of [-0.0213, -1e-6, -3]) { assert.ok(Number.isNaN(three(v)), `${v}: no number`); assert.equal(held(v), 0, `${v}: nought, which is what a canvas of whole bytes made of it`); }
  for (const v of [0, 1e-5, 0.0031308, 0.0887, 0.5, 1, 7.5]) { assert.equal(held(v), three(v), 'and nothing else is changed'); near(three(v), toScreen(v), 1e-4 * (1 + v)); }
  assert.ok(Number.isNaN(held(NaN)), 'what is no number already is left so: it is counted, and read round, not hidden');
  // held: three's text with one line more, before the power. Each of the three by itself, and by asking, not by taking the
  // greater of it and nought: what a card makes of the greater of no number and nought is its own affair
  const line = '\tvalue.rgb = vec3( value.r < 0.0 ? 0.0 : value.r, value.g < 0.0 ? 0.0 : value.g, value.b < 0.0 ? 0.0 : value.b );\n';
  assert.equal(HELD, step.replace(head + own, head + line + own)); assert.equal(HELD.length, step.length + line.length); assert.ok(HELD.indexOf(line) > 0 && HELD.indexOf(line) < HELD.indexOf('pow(')); assert.ok(!line.includes('max('));
  // it is three's text while a picture lives, for whatever is compiled then, and three's own is back when the last is put away
  const A = createFrame(fake().R, { mode: 'full' }); assert.equal(text(), HELD);
  const B = createFrame(fake().R, { mode: 'full' }); A.dispose(); assert.equal(text(), HELD, 'another picture lives');
  A.dispose(); assert.equal(text(), HELD, 'put away twice, counted once'); B.dispose(); assert.equal(text(), step); B.dispose(); assert.equal(text(), step);
  const C = createFrame(fake().R, { mode: 'full' }); assert.equal(text(), HELD); C.dispose(); assert.equal(text(), step);
  // where there is no picture of half floats nothing is changed: a lighter page, the frame switched off, a machine that is given none
  for (const mode of ['lite', 'off']) { const L = createFrame(fake().R, { mode }); assert.equal(text(), step, mode); L.dispose(); assert.equal(text(), step, mode); }
  assert.equal(createFrame(fake({ halves: false }).R, { mode: 'full' }), null); assert.equal(text(), step);
  // another three.js, whose step is written another way: its text is left alone, and the console is told
  const other = step.replace('sRGBTransferOETF( in vec4 value )', 'sRGBTransferOETF( vec4 value )'), said = [], warn = console.warn; assert.notEqual(other, step);
  THREE.ShaderChunk.colorspace_pars_fragment = other; console.warn = (...a) => said.push(a.join(' '));
  try { const M = await import('../src/game/frame.js?another-three'); assert.equal(M.HELD, other); const F = M.createFrame(fake().R, { mode: 'full' }); assert.ok(F.target); assert.equal(text(), other); F.dispose(); assert.equal(text(), other); }
  finally { console.warn = warn; THREE.ShaderChunk.colorspace_pars_fragment = step; }
  assert.equal(said.length, 1); assert.ok(said[0].startsWith('[frame] three.js\'s colour step is not the one this was written for'));
});

await ok('the last step is told the curve, and under its knee it does no sum at all', () => {
  const k = lastOf('keep'); assert.equal(k.uCurve, 1); assert.equal(k.uStart, 1); assert.equal(k.uDesat, 0.15); near(k.uKnee, 1, 1e-12, 'everything the screen can show goes through untouched');
  assert.equal(lastOf('keep', 1.5).uKnee, 0, 'a picture made brighter or darker is bent everywhere');
  const s = lastOf('soft'); assert.equal(s.uCurve, 1); near(s.uKnee, toScreen(0.9), 1e-12);
  assert.deepEqual([lastOf('none').uCurve, lastOf('neutral').uCurve, lastOf('agx').uCurve, lastOf('aces').uCurve], [0, 2, 3, 4]);
  for (const n of ['none', 'neutral', 'agx', 'aces']) assert.equal(lastOf(n).uKnee, 0, n);
  assert.equal(lastOf('nothing').uCurve, 0);
});

await ok('a lighter page has the same curve inside three.js\'s own materials, and shows the same colours', () => {
  // (three.js's chunk still has the line the curve is put in place of: a newer three.js that words it otherwise fails here, not on a phone)
  assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes('vec3 CustomToneMapping( vec3 color ) { return color; }'));
  const k = liteOf('keep'); assert.equal(k.toneMapping, THREE.CustomToneMapping); assert.ok(k.chunk.includes('vec3 frameShoulder(vec3 c, float start, float desat)') && k.chunk.includes('return frameShoulder(color, 1.0, 0.15);'));
  assert.ok(liteOf('soft').chunk.includes('frameShoulder(color, 0.9, 0.15)')); assert.ok(liteOf('neutral').chunk.includes('return frameNeutral(color);'));
  assert.deepEqual(liteOf('none'), { toneMapping: THREE.NoToneMapping, chunk: null }); assert.equal(liteOf('aces').toneMapping, THREE.ACESFilmicToneMapping); assert.equal(liteOf('agx').toneMapping, THREE.AgXToneMapping);
  // the two ways, in numbers. full: the material writes the screen's number, the last step leaves it or undoes it, bends and
  // writes it again. lite: the material bends its light, then writes the screen's number.
  for (const name of ['keep', 'soft']) {
    const c = CURVES[name], { uKnee } = lastOf(name);
    const full = (l) => { const e = l.map(toScreen); return Math.max(...e) <= uKnee ? e : shoulder(e.map(toLinear), c).map(toScreen); };
    const lite = (l) => shoulder(l, c).map(toScreen);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4000; i++) {
      const top = i % 2 ? c.start : 30, l = [rnd() * top, rnd() * top, rnd() * top], a = full(l), b = lite(l);
      for (let j = 0; j < 3; j++) near(a[j], b[j], 0.25 / 255, `${name} ${l}`);
      if (i % 2) for (let j = 0; j < 3; j++) near(b[j], toScreen(l[j]), 1e-12, 'at and under the knee: as it was drawn');
    }
  }
});

await ok('three.js is told that the picture is the screen', () => {
  const { R, log, real } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target; log.length = 0;
  assert.ok(pic?.isWebGLRenderTarget && pic.isXRRenderTarget, 'three.js makes its programs for such a picture as for the screen');
  assert.equal(pic.texture.type, THREE.HalfFloatType); assert.equal(pic.texture.internalFormat, 'RGBA16F'); assert.equal(pic.texture.colorSpace, THREE.SRGBColorSpace); assert.equal(pic.samples, 4); assert.ok(pic.depthBuffer && pic.stencilBuffer);
  assert.deepEqual([pic.width, pic.height], [300, 200]); assert.equal(pic.depthTexture, null);
  assert.equal(real(), pic, 'the renderer rests on the picture'); assert.equal(R.getRenderTarget(), null, 'and says it is on the screen');
  assert.equal(R.properties.get(pic).__ignoreDepthValues, true, 'no pass reads depth: it is not carried over');
  const other = new THREE.WebGLRenderTarget(8, 8);
  R.setRenderTarget(other); assert.equal(real(), other); assert.equal(R.getRenderTarget(), other);
  R.setRenderTarget(null); assert.equal(real(), pic); R.setRenderTarget(other); R.setRenderTarget(undefined); assert.equal(real(), pic);
  assert.equal(R.toneMapping, THREE.NoToneMapping, 'the curve is in the last step, not in the materials');
  assert.equal(F.present(), false, 'nothing was drawn: nothing is done'); assert.equal(log.length, 0);
  R.setRenderTarget(other); R.render(world, cam); R.setRenderTarget(null); assert.equal(F.present(), false, 'a drawing into something else is not the picture\'s');
  log.length = 0; R.render(world, cam); assert.equal(log[0].to, pic); assert.equal(F.present(), true);
  assert.equal(log.length, 2); assert.equal(log[1].to, null, 'the last step, and only it, draws to the canvas'); assert.equal(log[1].clear, true);
  assert.equal(log[1].u.tPicture, pic.texture); assert.equal(log[1].u.uPlain, false); assert.equal(log[1].u.uLinear, false); assert.equal(log[1].u.uCurve, 1); near(log[1].u.uKnee, 1, 1e-12);
  assert.equal(log[1].u.uBehind, false, 'the canvas is solid: the page behind it adds nothing'); assert.equal(log[1].u.tBehind, pic.texture);
  assert.equal(real(), pic, 'and the renderer rests on the picture again'); assert.equal(R.autoClear, false, 'as the game left it');
  assert.equal(F.present(), false); assert.equal(F.present(true), true, 'asked again, for a canvas read in a later breath'); assert.equal(log.length, 3);
  const r = F.read(); assert.deepEqual({ born: r.born, tier: r.tier, on: r.on, curve: r.curve, half: r.half, inside: r.inside, px: r.px, depth: r.depth }, { born: 'full', tier: 'full', on: true, curve: 'keep', half: true, inside: false, px: [300, 200], depth: false });
  F.dispose(); assert.equal(real(), null); R.setRenderTarget(null); assert.equal(real(), null, 'put away: the renderer is its own again'); assert.equal(F.present(), false);
});

await ok('a pass is made when it first runs, runs in its place, and costs nothing while it is off', () => {
  const { R, log } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target;
  const glow = F.add(pass('glow')), occ = F.add(pass('occlusion')), idle = F.add(pass('shafts', { idle: true })), off = F.add(pass('blur', { on: false }));
  assert.deepEqual([occ.order, idle.order, glow.order, off.order], [ORDER.occlusion, ORDER.shafts, ORDER.glow, ORDER.blur]); assert.equal(F.add(pass('other')).order, 500);
  assert.throws(() => F.add(pass('glow')), /named glow/); assert.throws(() => F.add({ name: 'x' }), /draws/); assert.throws(() => F.add(pass('y', { tier: 'grand' })), /tier/);
  F.set({ pass: { other: false } });
  assert.equal(glow.made + occ.made + idle.made + off.made, 0, 'nothing is made before a picture is drawn');
  R.render(world, cam); F.present();
  assert.deepEqual([occ.made, idle.made, glow.made, off.made], [1, 1, 1, 0]);
  assert.equal(occ.drawn[0].read, pic.texture); assert.equal(occ.drawn[0].encoded, true, 'the first to run reads the screen\'s numbers'); assert.equal(occ.drawn[0].camera, cam);
  assert.equal(idle.drawn[0].read, occ.drawn[0].write.texture); assert.equal(idle.drawn[0].encoded, false);
  assert.equal(glow.drawn[0].read, occ.drawn[0].write.texture, 'a pass with nothing to do leaves the picture as it was'); assert.notEqual(glow.drawn[0].write, occ.drawn[0].write);
  assert.equal(glow.drawn[0].write.texture.type, THREE.HalfFloatType);
  const end = log.at(-1); assert.equal(end.to, null); assert.equal(end.u.tPicture, glow.drawn[0].write.texture); assert.equal(end.u.uLinear, true, 'a pass writes linear light: the last step is told');
  assert.equal(end.u.tBehind, pic.texture, 'and the canvas\'s alpha is still the world\'s own picture\'s: no pass has to carry it');
  R.render(world, cam); F.present(); assert.deepEqual([occ.made, occ.drawn.length], [1, 2], 'made once');
  // its own switch
  F.set({ pass: { occlusion: false } }); assert.equal(occ.gone, 1, 'off: what it made is let go'); R.render(world, cam); F.present(); assert.equal(occ.drawn.length, 2); assert.equal(glow.drawn.at(-1).read, pic.texture); assert.equal(glow.drawn.at(-1).encoded, true);
  F.set({ pass: { occlusion: true } }); R.render(world, cam); F.present(); assert.deepEqual([occ.made, occ.drawn.length], [2, 3], 'on again: made again');
  // the one switch for the whole chain: the picture as it was drawn
  const n = glow.drawn.length; assert.equal(F.set({ on: false }).on, false); assert.equal(glow.gone, 1);
  R.render(world, cam); F.present(); assert.equal(glow.drawn.length, n); assert.equal(log.at(-1).u.uPlain, true); assert.equal(log.at(-1).u.tPicture, pic.texture);
  F.set({ on: true }); R.render(world, cam); F.present(); assert.equal(glow.drawn.length, n + 1); assert.equal(log.at(-1).u.uPlain, false);
  // the tiers: plain stuff, and only what is light enough goes on; the picture and the curve stay
  const light = F.add(pass('haze', { tier: 'lite', order: 250 }));
  assert.equal(F.set({ tier: 'lite' }).tier, 'lite'); assert.equal(F.target, pic, 'the picture is not made again'); assert.equal(R.toneMapping, THREE.NoToneMapping);
  const m = glow.drawn.length; R.render(world, cam); F.present(); assert.equal(glow.drawn.length, m); assert.equal(light.drawn.length, 1); assert.equal(log.at(-1).u.uPlain, false, 'the curve is still the last step\'s');
  assert.deepEqual(F.read().passes.filter((p) => p.runs).map((p) => p.name), ['haze']);
  F.set({ tier: 'full' }); assert.deepEqual(F.read().passes.filter((p) => p.runs).map((p) => p.name), ['occlusion', 'shafts', 'haze', 'glow']);
});

await ok('the canvas is solid: the page behind it adds nothing to the world, unless it is asked to', () => {
  const { R, log } = fake(), F = createFrame(R, { mode: 'full' });
  assert.equal(F.read().behind, false, 'what is behind a frond is the world, never the page');
  R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uBehind, false);
  R.render(world, cam); F.flat(); F.present(); assert.equal(log.at(-1).u.uPlain, true); assert.equal(log.at(-1).u.uBehind, false, 'the shipyard\'s picture too');
  assert.equal(F.set({ behind: true }).behind, true); R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uBehind, true, 'as it was: the canvas is given the alpha the world was drawn with');
  assert.equal(createFrame(fake().R, { mode: 'full', behind: true }).read().behind, true, 'or born so');
  // a page with no picture: the canvas's alpha is set to 1 after a frame that drew on it, and only then
  { const { R, gl } = fake(), other = new THREE.WebGLRenderTarget(8, 8), L = createFrame(R, { mode: 'lite' });
    assert.equal(L.present(), false); assert.equal(gl.length, 0, 'nothing was drawn: the canvas is left alone (touched, it would be shown empty)');
    R.setRenderTarget(other); R.render(world, cam); R.setRenderTarget(null); L.present(); assert.equal(gl.length, 0, 'a drawing into something else is not the canvas\'s');
    R.render(world, cam); L.present();
    assert.deepEqual(gl, [['mask', true], ['clear colour', 0, 0, 0, 1], ['colorMask', false, false, false, true], ['clear', 16384, null], ['colorMask', true, true, true, true]], 'only the alpha is written, and three.js is left knowing what was set');
    gl.length = 0; L.present(); assert.equal(gl.length, 0, 'once for a frame');
    L.set({ behind: true }); R.render(world, cam); L.present(); assert.equal(gl.length, 0, 'asked to be as it was');
    L.set({ behind: false, on: false }); R.render(world, cam); L.present(); assert.equal(gl.length, 0, 'the one switch: as it was before');
    L.dispose(); }
  const src = readFileSync(new URL('../src/game/frame.js', import.meta.url), 'utf8');
  assert.ok(src.includes('float a = uBehind ? clamp(uLinear ? texture2D(tBehind, vUv).a : p.a, 0.0, 1.0) : 1.0;'), 'the alpha is the world\'s picture\'s, or 1');
  assert.ok(src.includes('gl_FragColor = vec4(e, a); return;') && src.includes('gl_FragColor = vec4(frameToScreen(clamp(l, 0.0, 1.0)), a);'), 'and both ways out of the last step write it');
});

await ok('a pass that reads depth is given it, and only then is depth kept', () => {
  const { R } = fake(), F = createFrame(R, { mode: 'full' }), first = F.target;
  const occ = F.add(pass('occlusion', { depth: true })), pic = F.target;
  assert.notEqual(pic, first, 'the picture is made again, with its depth to be read'); assert.ok(pic.depthTexture?.isDepthTexture); assert.equal(pic.depthTexture.format, THREE.DepthStencilFormat);
  assert.equal(R.properties.get(pic).__ignoreDepthValues, false); assert.equal(R.getRenderTarget(), null);
  R.render(world, cam); F.present(); assert.equal(occ.drawn[0].depth, pic.depthTexture);
  F.set({ pass: { occlusion: false } }); assert.equal(F.target.depthTexture, null); assert.equal(R.properties.get(F.target).__ignoreDepthValues, true);
});

await ok('the picture follows the canvas at its next drawing, and at once when the canvas is put away', () => {
  const { R } = fake(), F = createFrame(R, { mode: 'full' }), glow = F.add(pass('glow')), pic = F.target;
  R.render(world, cam); F.present();
  R.setSize(150, 100); R.setSize(600, 400); assert.deepEqual([pic.width, pic.height], [300, 200], 'a new ratio and a new size come as two calls: one making, not two');
  R.render(world, cam); assert.deepEqual([pic.width, pic.height], [600, 400]); assert.deepEqual(glow.sized, [[600, 400]]); assert.equal(R.getRenderTarget(), null);
  F.present(); assert.deepEqual([glow.drawn.at(-1).write.width, glow.drawn.at(-1).write.height], [600, 400]);
  R.setSize(1, 1); F.fit(); assert.deepEqual([F.target.width, F.target.height], [1, 1]);
});

await ok('the picture\'s edges are smoothed by how dense the canvas is: twice where it has pixels to spare, else four times', () => {
  assert.deepEqual(SAMPLES, [2, 4], 'never none: the palms\' fronds are cut out by the samples they cover'); assert.deepEqual(SMOOTH, { dense: 1.5, least: 1.25 });
  // a canvas at its screen's own pixels: two samples from one and a half pixels a point
  assert.deepEqual([1, 1.25, 1.49, 1.5, 1.75, 2, 3].map((r) => smoothFor(r)), [4, 4, 4, 2, 2, 2, 2]);
  for (const r of [1, 1.25, 1.5, 1.75, 2, 3]) assert.ok(smoothFor(r) * r * r >= 4, 'at least the four samples a point of a plain screen\'s canvas: ' + r);
  // a dense screen whose canvas the pixel watch has turned down: two while it keeps one and a quarter pixels a point, four under that
  assert.deepEqual([2, 1.75, 1.5, 1.25, 1.24, 1, 0.75].map((r) => smoothFor(r, 2)), [2, 2, 2, 2, 4, 4, 4]);
  for (const r of [2, 1.75, 1.5, 1.25, 1, 0.75]) assert.ok(smoothFor(r, 2) * r * r >= (r >= 1 ? 3 : 2.25), 'never under three samples a point where there is a pixel a point: ' + r);
  // a screen of one and a quarter pixels a point shows its canvas pixel for pixel: four, as today
  assert.deepEqual([1.25, 1.1, 0.94].map((r) => smoothFor(r, 1.25)), [4, 4, 4]);
  assert.equal(createFrame(fake().R, { mode: 'full' }).target.samples, 4);
  const { R, card } = fake({ ratio: 2 }), F = createFrame(R, { mode: 'full' }), glow = F.add(pass('glow')), dense = F.target;
  assert.equal(dense.samples, 2); assert.deepEqual({ samples: F.read().samples, held: F.read().held }, { samples: 2, held: false });
  R.render(world, cam); F.present();
  // the pixel watch turns the pixels down: the picture is made again with four, at the canvas's new size, and the renderer rests on it
  card.ratio = 1.25; R.setSize(184, 120); assert.equal(F.target, dense, 'at its next drawing, not before'); R.render(world, cam);
  const plain = F.target; assert.notEqual(plain, dense); assert.equal(plain.samples, 4); assert.deepEqual([plain.width, plain.height], [184, 120]); assert.equal(R.getRenderTarget(), null); assert.deepEqual(glow.sized, [[184, 120]]);
  F.present(); assert.deepEqual([glow.drawn.at(-1).write.width, glow.drawn.at(-1).write.height], [184, 120]);
  card.ratio = 1; R.setSize(150, 100); R.render(world, cam); assert.equal(F.target, plain, 'the same samples: only its size changes'); assert.deepEqual([plain.width, plain.height], [150, 100]);
  // one held, for comparing; and let go
  card.ratio = 2; assert.equal(F.set({ samples: 4 }).samples, 4); assert.equal(F.read().held, true); R.setSize(300, 200); R.render(world, cam); assert.equal(F.target.samples, 4);
  assert.equal(F.set({ samples: 0 }).samples, 4, 'none is not offered'); assert.equal(F.set({ samples: 'fit' }).samples, 2); assert.equal(F.read().held, false);
  assert.equal(createFrame(fake({ ratio: 2 }).R, { mode: 'full', samples: 4 }).target.samples, 4);
  // the page's own screen is asked: on one of two pixels a point the watch's step at one and a quarter keeps two samples, its last step has four
  globalThis.devicePixelRatio = 2;
  try {
    const d = fake({ ratio: 2 }), G = createFrame(d.R, { mode: 'full' }); assert.equal(G.target.samples, 2);
    d.card.ratio = 1.25; d.R.setSize(184, 120); d.R.render(world, cam); assert.equal(G.target.samples, 2); assert.deepEqual([G.target.width, G.target.height], [184, 120]);
    d.card.ratio = 1; d.R.setSize(150, 100); d.R.render(world, cam); assert.equal(G.target.samples, 4);
    d.card.ratio = 1.5; d.R.setSize(220, 140); d.R.render(world, cam); assert.equal(G.target.samples, 2);
  } finally { delete globalThis.devicePixelRatio; }
});

await ok('a picture that has its own curve in it already is shown as it is, once', () => {
  const { R, log } = fake(), F = createFrame(R, { mode: 'full' }), glow = F.add(pass('glow'));
  R.render(world, cam); F.flat(); F.present(); assert.equal(log.at(-1).u.uPlain, true); assert.equal(glow.drawn.length, 0, 'the shipyard\'s picture: no pass, no curve');
  F.present(true); assert.equal(log.at(-1).u.uPlain, true, 'asked again, it is the same picture');
  R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uPlain, false); assert.equal(glow.drawn.length, 1);
  F.flat(); assert.equal(F.present(), false); R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uPlain, false, 'a word about a frame that was never drawn is not kept for the next');
});

await ok('a lighter page draws straight to its canvas, with the curve inside the materials', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment, { R, log, real } = fake(), own = R.setRenderTarget, F = createFrame(R, { mode: 'lite' });
  assert.equal(F.target, null); assert.equal(R.setRenderTarget, own, 'nothing stands between it and the canvas (only whether it was drawn into is watched)'); assert.equal(real(), null);
  assert.equal(R.toneMapping, THREE.CustomToneMapping); assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes('return frameShoulder(color, 1.0, 0.15);')); assert.ok(!THREE.ShaderChunk.tonemapping_pars_fragment.includes('{ return color; }'));
  const p = F.add(pass('glow', { tier: 'lite' })); R.render(world, cam); assert.equal(F.present(), false); assert.equal(log.length, 1); assert.equal(p.made, 0, 'no picture: no chain');
  assert.deepEqual({ tier: F.read().tier, half: F.read().half, inside: F.read().inside, px: F.read().px }, { tier: 'lite', half: false, inside: true, px: null }); assert.equal(F.set({ tier: 'full' }).tier, 'lite');
  F.set({ on: false }); assert.equal(R.toneMapping, THREE.NoToneMapping, 'the one switch: as it was before'); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock);
  F.set({ on: true }); assert.equal(R.toneMapping, THREE.CustomToneMapping);
  F.dispose(); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock, 'three.js\'s chunk is its own again');
  const a = fake(), A = createFrame(a.R, { mode: 'lite', curve: 'aces' }); assert.equal(a.R.toneMapping, THREE.ACESFilmicToneMapping); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock); A.dispose();
  const n = fake(), N = createFrame(n.R, { mode: 'lite', curve: 'none' }); assert.equal(n.R.toneMapping, THREE.NoToneMapping); N.dispose();
});

await ok('a read of pixels leaves the renderer drawing into the smoothed picture, not into the buffer it is resolved into', () => {
  const d = fake(), raw = d.R.readRenderTargetPixels, F = createFrame(d.R, { mode: 'full' }), other = new THREE.WebGLRenderTarget(4, 4), px = new Uint8Array(4);
  assert.equal(d.real(), F.target); assert.equal(d.into(), 'smoothed'); assert.notEqual(d.R.readRenderTargetPixels, raw);
  d.R.readRenderTargetPixels(other, 0, 0, 1, 1, px);
  assert.deepEqual(d.gl.at(-1), ['read back', other]); assert.equal(px[0], 7, 'the read is three.js\'s own, with what it was given');
  assert.equal(d.real(), F.target); assert.equal(d.into(), 'smoothed', 'three.js by itself leaves the plain buffer bound: the next drawing would be overwritten by the frame before');
  assert.equal(d.R.getRenderTarget(), null, 'and the game still sees the screen');
  // a read that throws puts the picture back too
  d.card.broken = true; assert.throws(() => d.R.readRenderTargetPixels(other, 0, 0, 1, 1, px), /the read broke/); assert.equal(d.into(), 'smoothed'); d.card.broken = false;
  // while another target is the resting place the read is left as three.js leaves it
  d.R.setRenderTarget(other); d.R.readRenderTargetPixels(other, 0, 0, 1, 1, px); assert.equal(d.real(), other); assert.equal(d.into(), 'plain');
  d.R.setRenderTarget(null); assert.equal(d.real(), F.target); assert.equal(d.into(), 'smoothed');
  F.dispose(); assert.equal(d.R.readRenderTargetPixels, raw, 'given back with the rest');
  // a page with no picture: the read is never touched
  for (const mode of ['lite', 'off']) { const e = fake(), was = e.R.readRenderTargetPixels; createFrame(e.R, { mode }); assert.equal(e.R.readRenderTargetPixels, was, mode); }
  other.dispose();
});

await ok('switched off, the game is as it was before there was a frame', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment, { R, log, real } = fake(), own = [R.setRenderTarget, R.getRenderTarget, R.render, R.setSize, R.readRenderTargetPixels], F = createFrame(R, { mode: 'off' });
  assert.deepEqual([R.setRenderTarget, R.getRenderTarget, R.render, R.setSize, R.readRenderTargetPixels], own); assert.equal(F.target, null); assert.equal(R.toneMapping, THREE.NoToneMapping); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock);
  R.render(world, cam); assert.equal(F.present(), false); assert.equal(real(), null); assert.equal(log.length, 1); assert.equal(F.set({ on: true }).on, false); assert.equal(R.toneMapping, THREE.NoToneMapping);
  F.flat(); F.fit(); F.dispose();
});

await ok('the way back: a machine that cannot hold the picture, or does not bring a known colour through it, is given none', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment;
  // the proof itself: one colour, its blue twice white, into the picture, through the last step, read back from the canvas
  assert.deepEqual(PROOF.colour, [0.25, 0.5, 2]); assert.deepEqual(proofOf(), [165, 170, 255]);
  assert.deepEqual(proofOf([0.25, 0.5, 1]), [64, 128, 255], 'what a picture cut off at white would give: far from it'); assert.ok(PROOF.within < 20);
  { const { R, log, gl, real } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target;
    assert.equal(log.length, 2); assert.equal(log[0].to, pic); assert.ok(log[0].shader.includes('gl_FragColor = vec4(0.25, 0.5, 2.0, 1.0);'), 'the known colour is drawn into the picture');
    assert.equal(log[1].to, null); assert.equal(log[1].u.tPicture, pic.texture); assert.deepEqual([log[1].u.uCurve, log[1].u.uPlain, log[1].u.uLinear, log[1].u.uExposure, log[1].u.uBehind], [1, false, false, 1, false], 'and brought to the canvas by the last step, under the curve the numbers are for');
    assert.deepEqual(gl[0], ['read', null], 'read from the canvas'); assert.deepEqual(gl.slice(1), [['clear colour', 0, 0, 0, 0], ['clear', 16384, null]], 'which is then left with nothing on it');
    assert.equal(real(), pic); F.dispose(); }
  // no picture to give
  for (const card of [{ two: false }, { floats: false }, { halves: false }, { proof: [64, 128, 255] }, { proof: [0, 0, 0] }]) {
    const { R, real } = fake(card), own = [R.setRenderTarget, R.getRenderTarget, R.render, R.setSize];
    assert.equal(createFrame(R, { mode: 'full' }), null, JSON.stringify(card) + ': the caller makes its canvas the old way');
    assert.deepEqual([R.setRenderTarget, R.getRenderTarget, R.render, R.setSize], own, 'and the renderer was left its own'); assert.equal(real(), null); assert.equal(R.toneMapping, -1);
    const O = createFrame(fake(card).R, { mode: 'off' }); assert.equal(O.read().on, false); assert.equal(O.present(), false); O.dispose();
  }
  assert.ok(createFrame(fake({ two: false }).R, { mode: 'lite' }), 'a lighter page needs no picture');
  THREE.ShaderChunk.tonemapping_pars_fragment = stock;
  // (view.js: one line in the console, the canvas made again the old way, the frame switched off)
  const view = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8');
  assert.ok(view.includes("if (!frame) { console.warn('[frame] this machine cannot hold the brighter picture: the world is drawn straight to the screen, as before'); renderer.dispose(); renderer.forceContextLoss(); renderer = new THREE.WebGLRenderer({ ...canvasFor('off'), powerPreference: 'high-performance' }); frame = createFrame(renderer, { mode: 'off' }); }"));
});

await ok('a card that is lost and comes back: the picture is made and proved again, or eight bits take its place', () => {
  const warn = console.warn, said = []; console.warn = (...a) => said.push(a.join(' '));
  try {
    const { R, log, card, heard, real } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target, glow = F.add(pass('glow'));
    assert.equal(typeof heard.webglcontextrestored, 'function', 'the canvas is asked to tell');
    R.render(world, cam); F.present(); assert.equal(glow.made, 1);
    log.length = 0; heard.webglcontextrestored(); assert.equal(F.target, pic); assert.equal(real(), pic, 'bound again: three.js makes it anew'); assert.equal(log.length, 2, 'and proved again'); assert.equal(F.read().half, true); assert.equal(said.length, 0);
    R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uPlain, false); assert.equal(glow.drawn.length, 2);
    // …and comes back poorer
    card.proof = [64, 128, 255]; heard.webglcontextrestored();
    const low = F.target; assert.notEqual(low, pic); assert.equal(low.texture.type, THREE.UnsignedByteType); assert.equal(low.texture.internalFormat, 'RGBA8', 'its numbers stored as written: not encoded a second time by the card');
    assert.ok(low.isXRRenderTarget); assert.equal(real(), low); assert.equal(R.getRenderTarget(), null); assert.equal(glow.gone, 1, 'what the passes made is let go');
    assert.deepEqual({ half: F.read().half, tier: F.read().tier, inside: F.read().inside }, { half: false, tier: 'lite', inside: false }); assert.equal(R.toneMapping, THREE.NoToneMapping, 'no curve anywhere: the game as it was');
    assert.equal(said.length, 1); assert.match(said[0], /^\[frame\] /);
    R.render(world, cam); assert.equal(F.present(), true); assert.equal(log.at(-1).u.uPlain, true, 'shown as it is drawn'); assert.equal(glow.drawn.length, 2); assert.equal(F.set({ tier: 'full' }).tier, 'lite');
    heard.webglcontextrestored(); assert.equal(F.target, low, 'it does not climb back by itself'); assert.equal(said.length, 1);
    F.dispose(); assert.equal(heard.webglcontextrestored, undefined, 'put away: the canvas is no longer listened to');
  } finally { console.warn = warn; }
});

// A PIXEL THAT IS NO NUMBER (30 December 2026; frame.js WHOLE): every ship's flame had a dotted black line round it
await ok('a pixel that is no number is told by its bits and counted, each once, with where the first of them stand', () => {
  // every half float there is, one by one: what its bits are taken for is what the number is
  let none = 0, past = 0;
  for (let b = 0; b < 65536; b++) {
    const v = THREE.DataUtils.fromHalfFloat(b), r = lostIn(Uint16Array.of(0x3c00, b, 0, 0x3c00), 1, 1);
    assert.deepEqual([r.none, r.past], [Number.isNaN(v) ? 1 : 0, Math.abs(v) === Infinity ? 1 : 0], 'the half float ' + b.toString(16)); none += r.none; past += r.past;
  }
  assert.deepEqual([none, past], [2046, 2]); assert.equal(THREE.DataUtils.toHalfFloat(NaN), 0x7e00, 'what a failed sum is written down as is one of them');
  // a picture of six by four as it is read back: four half floats to a pixel, the bottom row first
  const w = 6, h = 4, ones = () => new Uint16Array(w * h * 4).fill(0x3c00), put = (bits, x, y, k, b) => { bits[((h - 1 - y) * w + x) * 4 + k] = b; };          // (x from the left, y from the top)
  assert.deepEqual(lostIn(ones(), w, h), { none: 0, past: 0, of: 24, at: [] }, 'a picture of ones');
  const edge = ones(); [0x7bff, 0xfbff, 0x8000, 0x0001].forEach((b, k) => put(edge, 2, 1, k, b));
  assert.deepEqual(lostIn(edge, w, h), { none: 0, past: 0, of: 24, at: [] }, 'the most a half float can say, above and below, minus nought and the least there is: all numbers');
  const some = ones();
  put(some, 1, 3, 0, 0x7e00); put(some, 4, 2, 2, 0xfe00); put(some, 5, 0, 3, 0x7c01);          // no number: as a failed sum leaves it, with its sign set, and in the alpha alone
  put(some, 0, 1, 1, 0x7c00); put(some, 2, 0, 0, 0xfc00);                                          // past the most, above and below
  put(some, 3, 3, 0, 0x7c00); put(some, 3, 3, 1, 0x7fff); put(some, 3, 3, 2, 0x7e00);          // both in one pixel: it is no number, once
  assert.deepEqual(lostIn(some, w, h), { none: 4, past: 2, of: 24, at: [[1, 3], [3, 3], [4, 2], [0, 1], [2, 0], [5, 0]] }, 'from the left and from the top, in the order they are read');
  // more of them than are listed: all are counted, the first two dozen are placed (or as many as are asked for)
  const all = new Uint16Array(40 * 30 * 4).fill(0x7e00), r = lostIn(all, 40, 30);
  assert.deepEqual([r.none, r.past, r.of, r.at.length], [1200, 0, 1200, 24]); assert.deepEqual([r.at[0], r.at[23]], [[0, 29], [23, 29]]);
  assert.equal(lostIn(all, 40, 30, 5).at.length, 5); assert.deepEqual([lostIn(all, 40, 30, 0).none, lostIn(all, 40, 30, 0).at.length], [1200, 0]);
  all.fill(0xfc00); assert.deepEqual([lostIn(all, 40, 30).none, lostIn(all, 40, 30).past], [0, 1200]);
});

await ok('whoever reads the picture reads round such a pixel: a pass, the last step, and the probes\' own count of them', () => {
  // told by its bits: a card may be told that there are no such numbers, and then a question put to the number finds none
  assert.ok(LIGHT.includes('bool frameLost(vec4 p) { return any(greaterThan(floatBitsToUint(p) & 0x7fffffffu, uvec4(0x7f800000u))); }')); assert.ok(!/isnan|isinf/.test(LIGHT));
  // a number goes through as it is, by the one read there was before; a pixel that is none is given the mean of the numbers
  // among the nine round it; and nothing comes out greater than a half float can say
  const whole = LIGHT.slice(LIGHT.indexOf('vec4 frameWhole(sampler2D t, vec2 uv) {'), LIGHT.indexOf('vec3 frameToLinear('));
  assert.ok(whole.startsWith('vec4 frameWhole(sampler2D t, vec2 uv) {\n  vec4 p = texture2D(t, uv); if (!frameLost(p)) return clamp(p, -65504.0, 65504.0);'));
  assert.ok(whole.includes('p = texelFetch(t, at, 0); if (!frameLost(p)) return clamp(p, -65504.0, 65504.0);'), 'the pixel by itself, where only its blend with a neighbour was lost');
  assert.ok(whole.includes('for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { p = texelFetch(t, clamp(at + ivec2(x, y), ivec2(0), most), 0); if (!frameLost(p)) { sum += clamp(p, -65504.0, 65504.0); n += 1.0; } }'));
  assert.ok(whole.includes('return n > 0.0 ? sum / n : vec4(0.0, 0.0, 0.0, 1.0);'), 'nine of them together: black, and solid');
  assert.equal(THREE.DataUtils.fromHalfFloat(0x7bff), 65504, 'the most a half float can say');
  // a pass reads the picture with frameLight, which reads through it
  assert.ok(LIGHT.includes('vec3 frameLight(sampler2D t, vec2 uv, bool encoded) { vec3 c = max(frameWhole(t, uv).rgb, 0.0); return encoded ? frameToLinear(c) : c; }'));
  assert.ok(LIGHT.indexOf('bool frameLost(') < LIGHT.indexOf('vec4 frameWhole(') && LIGHT.indexOf('vec4 frameWhole(') < LIGHT.indexOf('vec3 frameLight('), 'each written before it is used');
  // the last step's own shader, as the renderer is handed it
  const { R, log, gl, card, heard, into } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target;
  R.render(world, cam); F.present(); const last = log.at(-1).shader; assert.equal(log.at(-1).to, null);
  assert.ok(last.includes('vec4 p = frameWhole(tPicture, vUv); vec3 e = p.rgb;')); assert.ok(!/texture2D\(\s*tPicture/.test(last), 'the picture is read no other way in it');
  assert.ok(last.indexOf('vec4 frameWhole(') > 0 && last.indexOf('vec4 frameWhole(') < last.indexOf('void main()')); assert.equal(last.split('bool frameLost(').length, 2, 'written once');
  // the count: the whole picture read back as its own half floats, and the renderer left drawing into the smoothed picture
  card.back = (bits, w, h) => { bits.fill(0x3c00); bits[(2 * w + 5) * 4 + 1] = 0x7e00; bits[((h - 1) * w + w - 1) * 4] = 0x7c00; }; gl.length = 0;
  assert.deepEqual(F.lost(), { none: 1, past: 1, of: 60000, at: [[5, 197], [299, 0]] });
  assert.deepEqual(gl, [['read back', pic]], 'one read, of the picture'); assert.equal(into(), 'smoothed'); assert.equal(R.getRenderTarget(), null);
  card.back = null; assert.deepEqual(F.lost(), { none: 0, past: 0, of: 60000, at: [] });
  // where there is no picture of half floats there is nothing to count, and nothing is read: a card come back poorer, a frame
  // put away, a lighter page, the frame switched off
  const warn = console.warn; console.warn = () => {};
  try { card.proof = [64, 128, 255]; heard.webglcontextrestored(); } finally { console.warn = warn; }
  assert.equal(F.read().half, false); gl.length = 0; assert.equal(F.lost(), null); assert.equal(gl.length, 0);
  F.dispose(); assert.equal(F.lost(), null);
  for (const mode of ['lite', 'off']) { const L = createFrame(fake().R, { mode }); assert.equal(L.lost(), null, mode); L.dispose(); }
  // the probes ask the game for the count (view.js); and what was found making such pixels is mended where it is made: a ship's
  // flame raised to a power two numbers that run from one to nought, and are carried a little under nought at its edge
  const view = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), hull = readFileSync(new URL('../src/game/ships/hull.js', import.meta.url), 'utf8');
  assert.ok(view.includes("globalThis.Y3K.game.frame = (o) => (o === 'lost' ? K?.frame.lost?.() : o ? K?.frame.set(o) : K?.frame.read()) || null;"));
  const plume = hull.slice(hull.indexOf('const PLUME = `'), hull.indexOf("// WHAT EVERY SHIP'S DRAWING BEGINS WITH")); assert.ok(plume.length > 200 && plume.length < 1200);
  assert.ok(plume.includes('float full = max(vF, 0.0), left = max(1.0 - vA, 0.0);'), 'both are held at nought');
  assert.deepEqual([...plume.matchAll(/pow\(([^,]+),/g)].map((m) => m[1]), ['full', 'left', 'left'], 'and only what is held is raised to a power');
});
console.log(`${passed} checks passed.`);
