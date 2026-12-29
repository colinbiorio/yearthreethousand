// THE FRAME (src/game/frame.js; 29 December 2026): the picture the world is drawn into, the chain of passes over it and
// the last step that brings it to the canvas. What can be known without a screen: the chain's order, switches and tiers; which
// frame a canvas is born with; the curve's numbers; that a lighter page shows the same colours; and that three.js is told
// the picture is the screen, by a renderer that only writes down what it is asked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (id, ctx, next) => (id === 'three' ? { url: new URL('../src/vendor/three@0.160.0/build/three.module.min.js', import.meta.url).href, shortCircuit: true } : next(id, ctx)) });
const THREE = await import('three');
const { TIERS, ORDER, CURVES, DEFAULT, toLinear, toScreen, shoulder, LIGHT, lastOf, liteOf, modeOf, curveOf, canvasFor, running, createFrame } = await import('../src/game/frame.js');

let passed = 0; const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const near = (a, b, e, why = '') => assert.ok(Math.abs(a - b) <= e, `${why} ${a} is not within ${e} of ${b}`);
const names = (l) => l.map((p) => p.name).join();
// a renderer that draws nothing: it writes down where each drawing went, and with what
function fake({ two = true, floats = true, halves = true, w = 300, h = 200 } = {}) {
  const props = new WeakMap(), log = []; let cur = null;
  const R = {
    capabilities: { isWebGL2: two }, extensions: { has: (n) => floats && n === 'EXT_color_buffer_float' },
    properties: { get: (o) => { let p = props.get(o); if (!p) props.set(o, p = {}); return p; } },
    getDrawingBufferSize: (v) => v.set(w, h),
    getContext: () => ({ FRAMEBUFFER: 1, FRAMEBUFFER_COMPLETE: 2, checkFramebufferStatus: () => (!halves && cur?.texture.type === THREE.HalfFloatType ? 3 : 2) }),
    autoClear: false, toneMapping: -1,
    setRenderTarget(t) { cur = t ?? null; }, getRenderTarget() { return cur; },
    render(scene, camera) { const m = scene.children?.[0]?.material, u = m?.uniforms || {}; log.push({ to: cur, scene, camera, clear: R.autoClear, u: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v.value])) }); },
    setSize(nw, nh) { w = nw; h = nh; },
  };
  return { R, log, real: () => cur };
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
  const { R, log, real } = fake(), F = createFrame(R, { mode: 'full' }), pic = F.target;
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
  assert.equal(log[1].u.uBehind, true, 'the canvas is given the alpha the world was drawn with: the page behind it shows as it did'); assert.equal(log[1].u.tBehind, pic.texture);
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

await ok('the page behind the canvas shows through as it did, until the canvas is made solid', () => {
  const { R, log } = fake(), F = createFrame(R, { mode: 'full' });
  assert.equal(F.read().behind, true, 'as it was before there was a frame');
  R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uBehind, true);
  assert.equal(F.set({ behind: false }).behind, false); R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uBehind, false, 'solid: only the world\'s own light');
  R.render(world, cam); F.flat(); F.present(); assert.equal(log.at(-1).u.uPlain, true); assert.equal(log.at(-1).u.uBehind, false, 'the shipyard\'s picture too');
  assert.equal(createFrame(fake().R, { mode: 'full', behind: false }).read().behind, false, 'or born solid');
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

await ok('a picture that has its own curve in it already is shown as it is, once', () => {
  const { R, log } = fake(), F = createFrame(R, { mode: 'full' }), glow = F.add(pass('glow'));
  R.render(world, cam); F.flat(); F.present(); assert.equal(log.at(-1).u.uPlain, true); assert.equal(glow.drawn.length, 0, 'the shipyard\'s picture: no pass, no curve');
  F.present(true); assert.equal(log.at(-1).u.uPlain, true, 'asked again, it is the same picture');
  R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uPlain, false); assert.equal(glow.drawn.length, 1);
  F.flat(); assert.equal(F.present(), false); R.render(world, cam); F.present(); assert.equal(log.at(-1).u.uPlain, false, 'a word about a frame that was never drawn is not kept for the next');
});

await ok('a lighter page draws straight to its canvas, with the curve inside the materials', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment, { R, log, real } = fake(), own = R.setRenderTarget, F = createFrame(R, { mode: 'lite' });
  assert.equal(F.target, null); assert.equal(R.setRenderTarget, own, 'nothing stands between it and the canvas'); assert.equal(real(), null);
  assert.equal(R.toneMapping, THREE.CustomToneMapping); assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes('return frameShoulder(color, 1.0, 0.15);')); assert.ok(!THREE.ShaderChunk.tonemapping_pars_fragment.includes('{ return color; }'));
  const p = F.add(pass('glow', { tier: 'lite' })); R.render(world, cam); assert.equal(F.present(), false); assert.equal(log.length, 1); assert.equal(p.made, 0, 'no picture: no chain');
  assert.deepEqual({ tier: F.read().tier, half: F.read().half, inside: F.read().inside, px: F.read().px }, { tier: 'lite', half: false, inside: true, px: null }); assert.equal(F.set({ tier: 'full' }).tier, 'lite');
  F.set({ on: false }); assert.equal(R.toneMapping, THREE.NoToneMapping, 'the one switch: as it was before'); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock);
  F.set({ on: true }); assert.equal(R.toneMapping, THREE.CustomToneMapping);
  F.dispose(); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock, 'three.js\'s chunk is its own again');
  const a = fake(), A = createFrame(a.R, { mode: 'lite', curve: 'aces' }); assert.equal(a.R.toneMapping, THREE.ACESFilmicToneMapping); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock); A.dispose();
  const n = fake(), N = createFrame(n.R, { mode: 'lite', curve: 'none' }); assert.equal(n.R.toneMapping, THREE.NoToneMapping); N.dispose();
});

await ok('switched off, the game is as it was before there was a frame', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment, { R, log, real } = fake(), own = [R.setRenderTarget, R.getRenderTarget, R.render, R.setSize], F = createFrame(R, { mode: 'off' });
  assert.deepEqual([R.setRenderTarget, R.getRenderTarget, R.render, R.setSize], own); assert.equal(F.target, null); assert.equal(R.toneMapping, THREE.NoToneMapping); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock);
  R.render(world, cam); assert.equal(F.present(), false); assert.equal(real(), null); assert.equal(log.length, 1); assert.equal(F.set({ on: true }).on, false); assert.equal(R.toneMapping, THREE.NoToneMapping);
  F.flat(); F.fit(); F.dispose();
});

await ok('a card with no picture to give: the old canvas, or eight bits with the curve inside the materials', () => {
  const stock = THREE.ShaderChunk.tonemapping_pars_fragment;
  assert.equal(createFrame(fake({ two: false }).R, { mode: 'full' }), null, 'the caller makes its canvas the old way');
  assert.ok(createFrame(fake({ two: false }).R, { mode: 'lite' }));
  THREE.ShaderChunk.tonemapping_pars_fragment = stock;
  for (const card of [{ floats: false }, { halves: false }]) {
    const { R, log } = fake(card), F = createFrame(R, { mode: 'full' }), pic = F.target;
    assert.equal(pic.texture.type, THREE.UnsignedByteType); assert.equal(pic.texture.internalFormat, 'RGBA8', 'its numbers stored as written: not encoded a second time by the card');
    assert.ok(pic.isXRRenderTarget); assert.equal(R.getRenderTarget(), null); assert.equal(R.toneMapping, THREE.CustomToneMapping); assert.equal(F.read().tier, 'lite'); assert.equal(F.read().inside, true);
    const p = F.add(pass('glow', { tier: 'lite' })); R.render(world, cam); assert.equal(F.present(), true); assert.equal(log.at(-1).u.uPlain, true); assert.equal(p.made, 0); assert.equal(F.set({ tier: 'full' }).tier, 'lite');
    F.dispose(); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, stock);
  }
});
console.log(`${passed} checks passed.`);
