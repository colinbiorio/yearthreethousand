// frame.js : THE FRAME. The world is no longer drawn straight to the screen. It is drawn into a picture that can hold light
// many times brighter than white (half floats), and ONE LAST STEP brings that picture to the screen. Between the two is THE
// CHAIN: an ordered list of passes over the whole picture (the creases where things meet, glow, shafts of light, the blur of
// motion), each with its tier and its switch, each costing nothing while it is off. This module owns all of it. It is the
// floor under the "layers of realism" (GAME.md): nothing else in the game draws to the canvas, and nothing else has to know.
//
// WHAT THE PICTURE HOLDS. The game's colours were chosen for a screen: more than half of its shaders write the screen's own
// numbers, and everything translucent is mixed in them. So the picture KEEPS THE SCREEN'S NUMBERS (three.js is told that the
// picture is the screen: every program is compiled as before but for one line, A COLOUR UNDER NOUGHT below, under the same
// cache keys, ready.js unchanged), only it no longer cuts them off at 1. What the screen can show comes out as it was drawn
// (the last step copies such a pixel, it does no sum on it); what is brighter than white is kept, as it never was. The
// passes and the curve work in LINEAR LIGHT: the last step undoes the screen's encoding, so for three's own materials the
// picture is their true light.
//
// THE CURVE (CURVES, below; `?tone=` for one load; Y3K.game.frame({ curve })). `keep`, the one in use: whatever the screen can
// show is left exactly alone, and what is brighter than white is brought back to white keeping its hue, paling as it grows (a
// flame's heart is white, its edge its own colour), where the screen alone cut each of red, green and blue off by itself and
// turned an orange fire yellow. `soft` begins its shoulder a little under white (softer lights, whites a shade greyer),
// `neutral` is Khronos's PBR Neutral as published, `agx` and `aces` are three.js's own, `none` is the screen alone. They are
// here to be compared by eye; the choice is one name in one place (frame.set, or DEFAULT below). (Where the curve is inside
// the materials, see THE TIERS, it is the one the page was born with: a program already made keeps the curve it was made with.)
//
// THE PAGE BEHIND. three.js's canvas always has an alpha of its own, and the browser lays the canvas over the page with it:
// wherever the world's drawing leaves that alpha under 1, the colour of the page behind is ADDED on top (styles.css gives the
// canvas's holder one colour per named light). The palms' fronds leave it so: their alpha is how much of a pixel they cover.
// So every frond was a little brighter than the world made it, by a colour that is not in the world: paler by day, dotted
// white on a night of the true sky (whose hour no named light follows). What is behind a frond is the world, never the page:
// THE CANVAS IS SOLID. The last step writes an alpha of 1; a page with no picture sets the canvas's alpha to 1 after each
// frame it has drawn. `behind: true` (frame.set, Y3K.game.frame({ behind: true })) is the canvas as it was, the world's own
// alpha handed on, for comparing, and for a place that shows the page through the game on purpose (none does today).
//
// HOW SOMETHING IS MADE BRIGHTER THAN WHITE. (1) A light, an emissive colour or an intensity above 1 on one of three's own
// materials: it simply is. (2) A shader of our own: write more than 1 (in the screen's numbers 2 is about five times white,
// 3 about thirteen: the encoding is steep; frame.js exports toScreen() and toLinear() for the sum). (3) Give it a soft
// edge of its own: the smoothing of edges averages the screen's numbers, so a hard edge many times brighter than white comes
// out a step wider and rough. (4) Leave what is not a light at or under 1: white paper is 1.
//
// HOW A PASS IS ADDED. frame.add({ name, order, tier, on, depth, make, draw, size, dispose }):
//   name   its switch's name: frame.set({ pass: { glow: false } }), and what frame.read() lists.
//   order  where it stands, lower first: ORDER below keeps the places (occlusion 100, shafts 200, glow 300, blur 400).
//   tier   the least tier it runs at (TIERS; `full` unless it says otherwise). A pass that says `lite` goes on when the
//          stuff is made plain. Where there is no picture at all (a page born lite) nothing of the chain runs.
//   on     its own switch (default true). The whole chain has one more: frame.set({ on: false }) shows the picture as it was
//          drawn, no pass and no curve, for comparing.
//   depth  true if it reads how far each pixel is: the picture then keeps its depth as a texture (io.depth), and only then.
//   make(io)   once, before its first draw, and again after dispose(): its materials and its own buffers. Never before:
//              a pass that is off, or at a tier too low, has made nothing and costs nothing.
//   draw(io)   every frame it runs. io.read: the picture so far (a texture). io.write: where its result goes (a target of the
//              frame's, linear half floats, the canvas's size). io.fill(material, target): the whole picture drawn with a
//              material. io.encoded: true when io.read is still in the screen's numbers (only the first pass to run sees
//              that): read it with frameLight() of LIGHT, below, and it is linear light either way. A pass WRITES LINEAR
//              LIGHT, always. io.depth, io.camera (the last camera the world was drawn with; in the pilot's seat and in
//              space that is the ship's own layer, the country's depth is gone by then), io.w, io.h, io.exposure.
//   size(w, h), dispose()   its own buffers follow the canvas; and are let go when it is switched off.
// A pass never draws to the canvas and never touches the curve. Whoever adds one measures it (the page's own frame time,
// Y3K.game.read().ms, with it on and off, in the pilot's seat over the island at the Mac's full pixels) and writes the number
// beside it: the pixel watch (fine.js) answers a slow frame by drawing fewer pixels, so a pass that costs too much is paid
// for in sharpness.
//
// THE TIERS. The chain has two: at `full` every pass that is switched on runs, at `lite` only those that say they are light
// enough (none yet). THE PICTURE is another matter, settled when the canvas is made (modeOf) and never changed after: a page
// born `full` draws into the picture, in half floats, its edges smoothed (SMOOTH, below), and has the curve in its last step,
// whatever tier its chain is at. When the pixel watch (fine.js) makes the stuff plain on such a page the chain goes to `lite`
// and nothing else changes: no program is made again, no colour moves. A page born `lite` (a phone, a person's lighter page)
// has no picture: it draws straight to the canvas as it always did, with the same curve inside three's own materials
// instead (its custom tone mapping), so at and under white the two show the same colours (test/frame.test.mjs).
// `?frame=lite` and `?frame=full` in the address ask for a birth.
//
// THE WAY BACK. This is drawn on machines nobody here has seen. (1) `?frame=off` in the page's address is the game as it was
// before this module: no picture, no curve, nothing of this file between the world and the canvas. It is what a person in
// trouble is told to try, and what the frame is measured against. (2) A machine that cannot hold the picture is given that
// by itself: createFrame() answers null where there is no second version of WebGL, where half floats cannot be drawn into,
// where the picture's buffer is not whole, and where ONE KNOWN COLOUR, brighter than white, drawn into the picture and
// brought through the last step, does not come out of the canvas as the numbers below say it must (a picture that is cut
// off at white after all, or comes out wrong, on a card that said it could). The caller then lets that canvas go, makes one
// the old way and says so in one line of the console (view.js). (3) A card that is lost and comes back: three.js makes
// itself anew, the picture is made again and proved again; if it cannot be had any more, a picture of eight bits takes its
// place, shown as it is drawn (no pass, no curve), which is the game as it was. A pass keeps only three.js's own objects,
// which come back by themselves.
//
// Numbers in, numbers out for everything above createFrame() (the test runs them without a screen).
import * as THREE from 'three';

export const TIERS = ['lite', 'full'];
/** HOW MANY TIMES THE PICTURE'S EDGES ARE SMOOTHED. A canvas itself is given four samples a pixel, and at the size of a
 *  full window on a screen with two pixels to a point that smoothing is most of what the frame costs. On an M2 Air at
 *  2940 x 1912 with the pixel watch held (29 December 2026; the page's own frame time): the island's beach and its forest
 *  25.1 and 28.1 ms drawn straight to the canvas; through the picture 27.5 and 29.8 ms at four samples, 23.7 and 25.4 ms
 *  at two. From 260 m over the island, at each step of the watch (2, 1.75, 1.5, 1.25 and 1 pixels a point): 41.6, 28.2,
 *  23.4, 19.6 and 17.5 ms straight to the canvas; 34.3, 29.8, 24.7, 21.7 and 16.7 ms through the picture at four samples;
 *  30.1, 26.8, 23.7, 17.8 and 16.7 ms at two. At four samples the step at 1.25 crosses the watch's own line (fine.js
 *  FINE.long) and the watch comes to rest a step lower than it does without the frame; at two it does not.
 *  So: on a screen with SMOOTH.dense pixels to a point or more, while the canvas is drawn with at least SMOOTH.least of
 *  them, the picture has two samples (never fewer than three samples to a point, and only where the canvas is shown on
 *  pixels as fine as its own or finer); everywhere else four, as a canvas has. Never none: the palms' fronds are cut out
 *  by how many samples they cover. frame.set({ samples: 2 | 4 }) holds one for comparing, 'fit' lets go. */
export const SAMPLES = [2, 4];
export const SMOOTH = { dense: 1.5, least: 1.25 };
/** ratio: the canvas's pixels to a point now; screen: the screen's own (a canvas by itself: its own) */
export const smoothFor = (ratio, screen = ratio) => (screen >= SMOOTH.dense && ratio >= SMOOTH.least ? 2 : 4);
/** where the passes to come stand in the chain (lower runs first); the curve is always last */
export const ORDER = { occlusion: 100, shafts: 200, glow: 300, blur: 400 };
/** the curves that can be compared, and the one in use. start: the share of white at which the shoulder begins (1: none of
 *  the screen's range is given up); desat: how fast what is past white pales (Khronos's 0.15) */
export const CURVES = {
  none: null,
  keep: { start: 1, desat: 0.15 },
  soft: { start: 0.9, desat: 0.15 },
  neutral: { start: 0.8 - 0.04, desat: 0.15, offset: true },
  agx: { three: 'AgXToneMapping' },
  aces: { three: 'ACESFilmicToneMapping' },
};
export const DEFAULT = 'keep';

// the screen's encoding and its undoing, as three.js writes them (so the two tiers agree), good above 1 too
export const toLinear = (v) => (v <= 0.04045 ? v * 0.0773993808 : (v * 0.9478672986 + 0.0521327014) ** 2.4);
export const toScreen = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** 0.41666 - 0.055);

/** THE SHOULDER, in numbers: linear light in, linear light out, never above 1. Under `start` nothing is changed. Above it the
 *  brightest of red, green and blue is bent towards 1, the others with it (the hue is kept), and the colour pales towards
 *  white by how far past it was. (Khronos's PBR Neutral, with its start as a number and without its offset.) */
export function shoulder(c, { start = 1, desat = 0.15, offset = false } = CURVES[DEFAULT]) {
  let [r, g, b] = c;
  if (offset) { const x = Math.min(r, g, b), o = x < 0.08 ? x - 6.25 * x * x : 0.04; r -= o; g -= o; b -= o; }
  const peak = Math.max(r, g, b); if (!(peak > start)) return [r, g, b];
  const d = 1 - start, to = 1 - d * d / (peak + d - start), k = to / peak, w = 1 - 1 / (desat * (peak - to) + 1);
  return [r, g, b].map((v) => v * k + (to - v * k) * w);
}
const f = (x) => { const s = String(+x); return /[.e]/.test(s) ? s : s + '.0'; };
const SHOULDER = `
vec3 frameShoulder(vec3 c, float start, float desat) {
  float peak = max(c.r, max(c.g, c.b)); if (!(peak > start)) return c;
  float d = 1.0 - start, to = 1.0 - d * d / (peak + d - start);
  c *= to / peak;
  return mix(c, vec3(to), 1.0 - 1.0 / (desat * (peak - to) + 1.0));
}
vec3 frameNeutral(vec3 c) { float x = min(c.r, min(c.g, c.b)); c -= x < 0.08 ? x - 6.25 * x * x : 0.04; return frameShoulder(c, ${f(CURVES.neutral.start)}, ${f(CURVES.neutral.desat)}); }`;
/** A PIXEL THAT IS NO NUMBER (30 December 2026). At a shape's edge what a shader is handed is carried a little past the end of
 *  its triangle, so a number that runs from one to nought can come out just under it; raised to a power it is no number at all.
 *  A canvas of whole bytes wrote that down as nothing. This picture keeps it, through all that is blended over it and through
 *  the smoothing, and the screen shows a black dot: every ship's flame had a dotted line round it. What was found doing it is
 *  mended where it is made (ships/hull.js); and whoever reads the picture reads it with frameWhole(): such a pixel is given the
 *  mean of those round it that are numbers, and one brighter than a half float can say the most it can. Told by its bits: a
 *  card may be told that there are no such numbers, and then finds none. frame.lost() counts them, for the probes. */
const WHOLE = `
bool frameLost(vec4 p) { return any(greaterThan(floatBitsToUint(p) & 0x7fffffffu, uvec4(0x7f800000u))); }
vec4 frameWhole(sampler2D t, vec2 uv) {
  vec4 p = texture2D(t, uv); if (!frameLost(p)) return clamp(p, -65504.0, 65504.0);
  ivec2 most = textureSize(t, 0) - 1, at = clamp(ivec2(uv * vec2(most + 1)), ivec2(0), most);
  p = texelFetch(t, at, 0); if (!frameLost(p)) return clamp(p, -65504.0, 65504.0);
  vec4 sum = vec4(0.0); float n = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { p = texelFetch(t, clamp(at + ivec2(x, y), ivec2(0), most), 0); if (!frameLost(p)) { sum += clamp(p, -65504.0, 65504.0); n += 1.0; } }
  return n > 0.0 ? sum / n : vec4(0.0, 0.0, 0.0, 1.0);
}`;
/** the picture's own half floats (their sixteen bits, four to a pixel): how many pixels hold what is no number, how many what
 *  is past the most a half float can say, and where the first of them stand (from the left, from the top) */
export function lostIn(bits, w, h, most = 24) {
  let none = 0, past = 0; const at = [];
  for (let i = 0; i < w * h; i++) {
    let n = false, p = false;
    for (let k = 0; k < 4; k++) { const b = bits[i * 4 + k] & 0x7fff; if (b > 0x7c00) n = true; else if (b === 0x7c00) p = true; }
    if (n) none++; else if (p) past++; else continue;
    if (at.length < most) at.push([i % w, h - 1 - Math.floor(i / w)]);
  }
  return { none, past, of: w * h, at };
}
/** for a pass's shader: the picture so far as LINEAR LIGHT, whichever numbers it is still in (io.encoded says which) */
export const LIGHT = `${WHOLE}
vec3 frameToLinear(vec3 c) { return mix(pow(c * 0.9478672986 + 0.0521327014, vec3(2.4)), c * 0.0773993808, vec3(lessThanEqual(c, vec3(0.04045)))); }
vec3 frameLight(sampler2D t, vec2 uv, bool encoded) { vec3 c = max(frameWhole(t, uv).rgb, 0.0); return encoded ? frameToLinear(c) : c; }`;
// three.js's own curves (its chunk as it is before the lite tier hooks its own into it)
const TONE = THREE.ShaderChunk.tonemapping_pars_fragment;
/** A COLOUR UNDER NOUGHT (31 December 2026). The last line of every material is three.js's own: it brings the colour to the
 *  screen's numbers by raising it to a power, and a colour under nought raised to a power is no number. Colours come out
 *  under nought more often than one would think. A sum of our own may take more than there is: where the world is pale
 *  the rainbow at the very edge of a body of light took 0.11 of a red that is 0.089 there (it is held there too now:
 *  bodies/light.js). And where a round thing turns away its triangles are seen edge on, so what a corner carries (a colour
 *  of its own, how shut in a lock of hair is, how much of the sky a hull's plate sees) is carried far past them. In the
 *  game's 23 views that was one to 26 pixels in six of them, each at an edge: a body of light, hair, a balloon's cloth
 *  against the sky, the rim of a ship's nozzle, a thread of light, far palms. So for as long as a picture lives, three's
 *  step holds each of red, green and blue at nought before the power (HELD), which is what a canvas of whole bytes made
 *  of such a pixel. What is no number already it leaves as it is, to be counted (frame.lost) and read round
 *  (frameWhole): it must not hide what makes one. Seen so: with it the five views that were left hold none, while a palm
 *  whose leaf tips had no facing (city/build.js quad, mended there) was still counted, 2,563 pixels. It is one line more
 *  in each program, under the same cache keys; and three's text is one for the whole page, so whatever else is compiled
 *  while the game is open has the line too: there a canvas of whole bytes made nought of such a pixel already. */
const STEP = THREE.ShaderChunk.colorspace_pars_fragment, POWER = 'vec4 sRGBTransferOETF( in vec4 value ) {';
export const HELD = STEP.replace(POWER, `${POWER}\n\tvalue.rgb = vec3( value.r < 0.0 ? 0.0 : value.r, value.g < 0.0 ? 0.0 : value.g, value.b < 0.0 ? 0.0 : value.b );`);
let holding = 0;                   // how many pictures live: three's text is one for the whole page, and is its own again when the last is put away
const QUAD = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
// THE LAST STEP. uCurve: 0 none, 1 a shoulder (uStart, uDesat), 2 neutral, 3 agx, 4 aces. uKnee: the screen's number under which
// a pixel goes through untouched (0: none does); uPlain: the picture as it was drawn. uBehind: the canvas is given the alpha the
// world was drawn with (tBehind: the world's picture itself, where a pass has made another of it), else it is solid.
const LAST = `
${TONE}
uniform sampler2D tPicture, tBehind; uniform int uCurve; uniform bool uLinear, uPlain, uBehind; uniform float uStart, uDesat, uKnee, uExposure;
varying vec2 vUv;
${LIGHT}${SHOULDER}
vec3 frameToScreen(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
void main() {
  vec4 p = frameWhole(tPicture, vUv); vec3 e = p.rgb;
  float a = uBehind ? clamp(uLinear ? texture2D(tBehind, vUv).a : p.a, 0.0, 1.0) : 1.0;
  if (uPlain || (!uLinear && max(e.r, max(e.g, e.b)) <= uKnee)) { gl_FragColor = vec4(e, a); return; }
  vec3 l = (uLinear ? max(e, 0.0) : frameToLinear(max(e, 0.0))) * uExposure;
  if (uCurve == 1) l = frameShoulder(l, uStart, uDesat); else if (uCurve == 2) l = frameNeutral(l); else if (uCurve == 3) l = AgXToneMapping(l); else if (uCurve == 4) l = ACESFilmicToneMapping(l);
  gl_FragColor = vec4(frameToScreen(clamp(l, 0.0, 1.0)), a);
}`;
const INDEX = { none: 0, keep: 1, soft: 1, neutral: 2, agx: 3, aces: 4 };
/** THE PROOF (the way back, above): the colour drawn into the picture, in the screen's numbers, its blue twice white; and what
 *  the canvas must then hold, 0 to 255, under `keep` (within PROOF.within levels). A picture cut off at white gives 64, 128, 255. */
export const PROOF = { colour: [0.25, 0.5, 2], within: 4 };
export const proofOf = (c = PROOF.colour) => shoulder(c.map(toLinear), CURVES.keep).map((v) => Math.round(toScreen(Math.min(1, Math.max(0, v))) * 255));

/** what the last step is told for a curve and an exposure (the test reads this too) */
export function lastOf(name, exposure = 1) {
  const c = CURVES[name] || null, bend = !!c && c.start != null && !c.offset;
  return { uCurve: INDEX[name] ?? 0, uStart: bend ? c.start : 1, uDesat: bend ? c.desat : 0.15, uKnee: bend && exposure === 1 ? toScreen(c.start) : 0 };
}
/** the lite tier's curve: what three.js's own materials are given in place of its custom tone mapping (null: three's own, or none) */
export function liteOf(name) {
  const c = CURVES[name];
  if (!c) return { toneMapping: THREE.NoToneMapping, chunk: null };
  if (c.three) return { toneMapping: THREE[c.three], chunk: null };
  return { toneMapping: THREE.CustomToneMapping, chunk: `${SHOULDER}\nvec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; return ${c.offset ? 'frameNeutral(color)' : `frameShoulder(color, ${f(c.start)}, ${f(c.desat)})`}; }` };
}
const STOCK = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
function hookLite(name) {
  const { toneMapping, chunk } = liteOf(name);
  THREE.ShaderChunk.tonemapping_pars_fragment = chunk && TONE.includes(STOCK) ? TONE.replace(STOCK, chunk) : TONE;
  return chunk && !TONE.includes(STOCK) ? THREE.NoToneMapping : toneMapping;
}

/** which frame a canvas is born with. lite: a phone, a person's lighter page, plain stuff; search: the address's own word */
export function modeOf(lite, search = '') {
  const q = /[?&]frame=(off|lite|full)\b/.exec(search)?.[1];
  return q === 'off' ? 'off' : q === 'lite' || (lite && q !== 'full') ? 'lite' : 'full';
}
/** A PHONE, told the way the island tells one (island.js): a finger for a pointer and a small screen. Its page is born `lite`:
 *  a phone's canvas smooths its own edges for next to nothing, and a second picture of the whole screen in half floats is
 *  not what its memory is for. (No real phone has been tried with a picture; `?frame=full` asks for one there.) */
export const handheld = () => !!globalThis.matchMedia?.('(pointer: coarse)')?.matches && Math.min(globalThis.screen?.width || 1e4, globalThis.screen?.height || 1e4) < 900;
export const curveOf = (search = '') => { const q = /[?&]tone=([a-z]+)\b/.exec(search)?.[1]; return q && q in CURVES ? q : DEFAULT; };
/** what the canvas itself is asked for: with a picture of its own to draw into, the canvas needs no depth and no smoothing */
export const canvasFor = (mode) => (mode === 'full' ? { antialias: false, depth: false, stencil: false } : { antialias: true });

/** THE CHAIN'S RULE, by itself: which passes run, in which order. passes: [{ name, order, tier, on }] */
export function running(passes, { tier = 'full', on = true } = {}) {
  if (!on) return [];
  return passes.filter((p) => p.on !== false && TIERS.indexOf(p.tier || 'full') <= TIERS.indexOf(tier)).sort((a, b) => a.order - b.order || (a.name < b.name ? -1 : 1));
}

/** The frame of one renderer. mode: modeOf(); curve: a name of CURVES; behind: THE PAGE BEHIND, above. NULL where a picture
 *  of its own is asked for and cannot be had, or does not prove itself (THE WAY BACK, above): the caller then makes its
 *  canvas the old way and asks again with mode 'off'. */
export function createFrame(R, { mode = 'full', curve = DEFAULT, samples = 'fit', behind = false } = {}) {
  const born = mode;
  if (born === 'full' && !(R.capabilities.isWebGL2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')))) return null;
  const own = { setRenderTarget: R.setRenderTarget, getRenderTarget: R.getRenderTarget, render: R.render, setSize: R.setSize, readRenderTargetPixels: R.readRenderTargetPixels };
  const set = (t) => own.setRenderTarget.call(R, t), bound = () => own.getRenderTarget.call(R), draw = (s, c) => own.render.call(R, s, c);
  // half: the picture holds more than white (always, at birth: only a card lost and come back poorer leaves it without).
  // inside: there is no picture, and the curve is inside the materials
  let half = born === 'full';
  const inside = () => born === 'lite';
  const S = { tier: half ? 'full' : 'lite', on: born !== 'off', curve: curve in CURVES ? curve : DEFAULT, exposure: 1, behind: !!behind, samples: SAMPLES.includes(samples) ? samples : null };          // (samples: null, by the canvas's density)
  const smooth = () => { const r = R.getPixelRatio?.() || 1; return S.samples ?? smoothFor(r, Math.max(r, globalThis.devicePixelRatio || 1)); };
  const passes = [], made = new Set(), px = new THREE.Vector2();
  let target = null, deep = false, dirty = false, flat = false, flatWas = false, seen = null, pair = null, gone = false, stale = false, hooked = false, drawn = false, holds = false;

  // the last step, and what every pass fills the picture with: one triangle over the whole of it
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const last = new THREE.ShaderMaterial({ uniforms: { tPicture: { value: null }, tBehind: { value: null }, uBehind: { value: true }, uCurve: { value: 1 }, uLinear: { value: false }, uPlain: { value: false }, uStart: { value: 1 }, uDesat: { value: 0.15 }, uKnee: { value: 0 }, uExposure: { value: 1 }, toneMappingExposure: { value: 1 } },
    vertexShader: QUAD, fragmentShader: LAST, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending });
  const quad = new THREE.Mesh(tri, last); quad.frustumCulled = false;
  const stage = new THREE.Scene(); stage.add(quad); stage.matrixWorldAutoUpdate = false;
  const eye = new THREE.Camera();
  function fill(material, to) {
    const auto = R.autoClear; R.autoClear = true;          // (cleared first: a card that draws in tiles then need not fetch what was there)
    quad.material = material; set(to); draw(stage, eye);
    R.autoClear = auto;
  }

  const now = () => (half && target ? running(passes, S) : []);
  const buffer = () => { const t = new THREE.WebGLRenderTarget(Math.max(1, px.x), Math.max(1, px.y), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }); t.texture.name = 'frame.pass'; return t; };
  // the world's picture: made once, and made again when the canvas's size or the need for depth changes
  function build() {
    const home = !target || bound() === target;
    target?.depthTexture?.dispose(); target?.dispose(); target = null;
    if (born !== 'full' || gone) return;
    R.getDrawingBufferSize(px);
    // (its numbers are stored as they are written: no second encoding by the card, which the colour space alone would ask for at eight bits)
    target = new THREE.WebGLRenderTarget(Math.max(1, px.x), Math.max(1, px.y), { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, internalFormat: half ? 'RGBA16F' : 'RGBA8', samples: smooth(), depthBuffer: true, stencilBuffer: true, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false });
    target.texture.name = 'frame';
    target.isXRRenderTarget = true;          // three.js compiles for such a picture exactly as it does for the screen (WebGLPrograms; setProgram)
    deep = now().some((p) => p.depth);
    if (deep) { target.depthTexture = new THREE.DepthTexture(target.width, target.height, THREE.UnsignedInt248Type); target.depthTexture.format = THREE.DepthStencilFormat; }
    if (home) rest();
  }
  // the world's picture is where the renderer rests: whatever is drawn "to the screen" lands in it. (Without a pass that reads
  // depth, the depth is not carried over from the smoothed picture: every second drawing into it clears its depth first.)
  function rest() { if (!target) return; R.properties.get(target).__ignoreDepthValues = !deep; set(target); }
  function fit() {
    stale = false; if (!target) return; R.getDrawingBufferSize(px);
    const w = Math.max(1, px.x), h = Math.max(1, px.y), same = target.samples === smooth();
    if (same && target.width === w && target.height === h) return;
    const home = bound() === target;
    if (same) target.setSize(w, h); else build();          // (a denser or a plainer canvas: the picture is made again with its samples)
    if (pair) for (const t of pair) t.setSize(w, h);
    for (const p of made) p.size?.(w, h);
    if (home) rest();
  }

  // THREE.JS IS TOLD THAT THE PICTURE IS THE SCREEN. Asked what it draws into it answers "the screen" (null), and told to
  // draw to the screen it draws into the picture: so every place that puts a target away and takes it back (the mirror, the
  // shadows, the sky's tables, the environment, ready.js) goes on as written, fog and the clear colour are given in the
  // screen's numbers, and no program is compiled twice. (Nothing in the game asks for a part of the screen, setViewport or
  // setScissor: whoever comes to need one must teach the picture the same.)
  build();
  if (born === 'full' && !proves()) { target?.dispose(); target = null; tri.dispose(); last.dispose(); try { set(null); } catch { /* the context is gone */ } return null; }
  if (born === 'full') {
    R.setRenderTarget = (t, face, mip) => (t == null && target ? (R.properties.get(target).__ignoreDepthValues = !deep, own.setRenderTarget.call(R, target)) : own.setRenderTarget.call(R, t ?? null, face, mip));
    R.getRenderTarget = () => { const t = bound(); return t === target ? null : t; };
    R.render = (scene, camera) => { if (target && bound() === target) { if (stale) fit(); dirty = true; seen = camera; } return draw(scene, camera); };
    R.setSize = (w, h, style) => { own.setSize.call(R, w, h, style); stale = true; };          // (the picture follows at the next drawing: a new ratio and a new size come as two calls)
    // A READ OF PIXELS. three.js ends readRenderTargetPixels by binding the plain buffer of the target the renderer rests on.
    // For the picture that is the buffer its smoothed one is resolved INTO: whatever was drawn "to the screen" next would land
    // there and be overwritten by the frame before (seen in the browser, 29 December 2026: after the sky's read of one pixel
    // on the island the renderer rested on the plain buffer). So after a read made while the picture rests, it is bound again
    R.readRenderTargetPixels = (...a) => { try { return own.readRenderTargetPixels.apply(R, a); } finally { if (target && bound() === target) rest(); } };
    // A COLOUR UNDER NOUGHT (above): whatever is compiled while this picture lives holds its colour at nought before the power
    if (HELD === STEP) console.warn('[frame] three.js\'s colour step is not the one this was written for: a colour under nought is no number in the picture');
    else { if (!holding++) THREE.ShaderChunk.colorspace_pars_fragment = HELD; holds = true; }
  }
  // a page with no picture: whether the canvas was drawn into this frame is all that is watched (THE PAGE BEHIND)
  if (born === 'lite') R.render = (scene, camera) => { if (bound() === null) drawn = true; return draw(scene, camera); };
  function tone() {
    const lit = inside() && S.on;
    if (lit || hooked) THREE.ShaderChunk.tonemapping_pars_fragment = TONE;
    hooked = lit; R.toneMapping = lit ? hookLite(S.curve) : THREE.NoToneMapping;
  }
  // THE PROOF (THE WAY BACK, above): the picture's buffer is whole, and one known colour comes through all of it as it must
  function proves() {
    if (!target) return false;
    const gl = R.getContext(), got = new Uint8Array(4), U = last.uniforms;
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return false;
    const known = new THREE.ShaderMaterial({ vertexShader: QUAD, fragmentShader: `void main() { gl_FragColor = vec4(${PROOF.colour.map(f).join(', ')}, 1.0); }`, depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending });
    try {
      fill(known, target);
      Object.entries(lastOf('keep', 1)).forEach(([k, v]) => { U[k].value = v; });
      U.tPicture.value = U.tBehind.value = target.texture; U.uLinear.value = false; U.uPlain.value = false; U.uExposure.value = 1; U.uBehind.value = false;
      fill(last, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, got);
      R.state?.buffers.color.setClear(0, 0, 0, 0); gl.clear?.(gl.COLOR_BUFFER_BIT);          // (the canvas as a new one is: nothing on it)
    } catch { got.fill(0); } finally { known.dispose(); quad.material = last; rest(); }
    return proofOf().every((v, i) => Math.abs(got[i] - v) <= PROOF.within);
  }
  // the card was lost and has come back: three.js has made itself anew; the picture is made again when it is bound, and proved again
  const back = () => {
    if (gone || !target) return;
    rest(); if (!half || proves()) return;
    half = false; S.tier = 'lite'; for (const p of made) p.dispose?.(); made.clear(); if (pair) for (const t of pair) t.dispose(); pair = null;
    build(); console.warn('[frame] the brighter picture could not be made again: the world is shown as it is drawn');
  };
  if (born === 'full') R.domElement?.addEventListener?.('webglcontextrestored', back);
  // a page with no picture: the canvas's alpha back to 1 after the world has been drawn on it (through three.js where it
  // remembers what it set, so that it is not surprised)
  function solid() {
    if (bound() !== null) return;
    const gl = R.getContext(), C = R.state.buffers.color;
    C.setMask(true); C.setClear(0, 0, 0, 1);
    gl.colorMask(false, false, false, true); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true);
  }
  tone();

  const api = {
    born, get tier() { return S.tier; }, get target() { return target; },
    /** a pass joins the chain (the header says what it is) */
    add(pass) {
      if (!pass?.name || typeof pass.draw !== 'function') throw new Error('a pass has a name and draws');
      if (passes.some((p) => p.name === pass.name)) throw new Error('the chain has a pass named ' + pass.name);
      if (!(pass.order > 0)) pass.order = ORDER[pass.name] ?? 500;
      pass.tier ||= 'full'; if (!TIERS.includes(pass.tier)) throw new Error('no tier named ' + pass.tier);
      passes.push(pass); api.set({});
      return pass;
    },
    /** the switches: on (the whole chain and its curve), curve, exposure, tier (of the chain), behind, samples (SAMPLES, above:
     *  one of them held, or 'fit'; the picture is made again), pass: { name: on } */
    set({ on, curve: c, exposure, tier, behind: b, samples: n, pass } = {}) {
      const lit = S.on, cv = S.curve;
      if (on != null) S.on = !!on && born !== 'off';
      if (c != null && c in CURVES) S.curve = c;
      if (exposure > 0) S.exposure = +exposure;
      if (b != null) S.behind = !!b;
      if (n != null && (n === 'fit' || SAMPLES.includes(n))) { S.samples = n === 'fit' ? null : n; if (target && target.samples !== smooth()) build(); }
      if (tier != null && TIERS.includes(tier)) S.tier = tier === 'full' && half ? 'full' : 'lite';
      for (const [n, v] of Object.entries(pass || {})) { const p = passes.find((x) => x.name === n); if (p) p.on = !!v; }
      const run = now();
      for (const p of [...made]) if (!run.includes(p)) { p.dispose?.(); made.delete(p); }          // off: what it made is let go
      if (!run.length && pair) { for (const t of pair) t.dispose(); pair = null; }
      if (target && deep !== run.some((p) => p.depth)) build();
      if (inside() && (lit !== S.on || cv !== S.curve)) tone();
      return api.read();
    },
    /** what was drawn this frame is already for the screen (the shipyard has a curve of its own inside its materials) */
    flat() { flat = true; },
    /** the picture takes the canvas's size now (it would at its next drawing: a canvas put away is made small at once) */
    fit() { if (stale) fit(); },
    /** THE LAST STEP: the passes that are on, then the curve, to the canvas. Nothing is done when nothing was drawn since
     *  the last one, unless it is asked again (a canvas about to be read in a later breath than it was drawn in). */
    present(again = false) {
      if (!target || gone) { if (drawn && !gone) { drawn = false; if (S.on && !S.behind) solid(); } return false; }
      if (!dirty && !again) { flat = false; return false; }
      if (dirty) flatWas = flat;
      dirty = false; flat = false; const plain = !half || !S.on || flatWas;
      let read = target.texture, linear = false;
      if (!plain) {
        const run = now();
        if (run.length && !pair) pair = [buffer(), buffer()];
        let i = 0;
        for (const p of run) {
          const io = { renderer: R, read, write: pair[i], depth: target.depthTexture || null, camera: seen, encoded: !linear, w: target.width, h: target.height, exposure: S.exposure, fill };
          if (!made.has(p)) { p.make?.(io); made.add(p); }
          if (p.draw(io) === false) continue;          // (it had nothing to do this frame: the picture goes on as it was)
          read = pair[i].texture; linear = true; i = 1 - i;
        }
      }
      const U = last.uniforms; Object.entries(lastOf(S.curve, S.exposure)).forEach(([k, v]) => { U[k].value = v; });
      U.tPicture.value = read; U.uLinear.value = linear; U.uPlain.value = plain; U.uExposure.value = S.exposure; U.tBehind.value = target.texture; U.uBehind.value = S.behind;
      fill(last, null);
      rest();
      return true;
    },
    /** the pixels of the picture that are no number (WHOLE, above): it is read back whole, so for the probes and never in a frame */
    lost() {
      if (!target || !half) return null;
      const w = target.width, h = target.height, bits = new Uint16Array(w * h * 4);
      R.readRenderTargetPixels(target, 0, 0, w, h, bits);
      return lostIn(bits, w, h);
    },
    read: () => ({ born, tier: S.tier, on: S.on, curve: S.curve, exposure: S.exposure, behind: S.behind, px: target ? [target.width, target.height] : null, half, inside: inside(), samples: target ? target.samples : 0, held: S.samples != null, depth: deep,
      passes: passes.slice().sort((a, b) => a.order - b.order).map((p) => ({ name: p.name, order: p.order, tier: p.tier, on: p.on !== false, runs: now().includes(p) })) }),
    dispose() {
      gone = true; for (const p of made) p.dispose?.(); made.clear(); if (pair) for (const t of pair) t.dispose(); pair = null;
      R.domElement?.removeEventListener?.('webglcontextrestored', back);
      Object.assign(R, own); try { set(null); } catch { /* the context is gone */ }
      target?.depthTexture?.dispose(); target?.dispose(); target = null; tri.dispose(); last.dispose();
      if (hooked) THREE.ShaderChunk.tonemapping_pars_fragment = TONE;
      hooked = false;
      if (holds && !--holding) THREE.ShaderChunk.colorspace_pars_fragment = STEP;
      holds = false;
    },
  };
  return api;
}
