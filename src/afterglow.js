// THE LIGHT ITS LIGHTS GIVE (27 December 2026). Watched in Firefox, a performance had either its glow or sixty frames a second and
// never both: the glow is five blurs of the whole picture, so a machine that cannot keep up is taken to a mode without it, and there
// 24,000 lights were flat dots. This one is drawn from the lights themselves. Where each of them is and what colour is already in three
// small textures (holo-stage.js), so they are drawn once more, very cheaply, into a picture 288 lines high; that picture does not go
// out at once but fades, which is a trail behind everything that moves; it is softened at half that size, and laid over the scene as light.
// How long the light stays in the air is its AI's to say, a scene at a time (`trail 3s`, holo.mjs): writing with light, sparks, stars that turn.
import * as THREE from 'three';

export const HIGH = 288, USUAL_S = 0.4, STAYS = 1 / 20;      // the lines of it · how long a light stays when nothing is said · what is left of it by then
/** What is left of a light after dt, when it is to stay `trail` seconds in the air. By the clock, not by the picture: at 30 and at 120 a second it is the same trail. */
export const damping = (dt, trail) => (trail > 0.02 ? Math.pow(STAYS, dt / trail) : 0);
/** What the picture of the lights is worth on the glass: { near: itself, wide: softened }. blooms: the whole picture has a glow of its own already. */
export function worth({ trail, blooms, day = 0 }) {
  const long = Math.max(0, Math.min(1, (trail - 0.5) / 1.5)), night = 1 - 0.85 * Math.max(0, Math.min(1, day));      // by day they are colour, not light (body.js)
  return { near: (blooms ? 0.8 * long : 0.12 + 0.75 * long) * night, wide: (blooms ? 0.3 * long : 0.42) * night };
}

const QUAD = /* glsl */`out vec2 vUv; void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const MOTE_V = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
in float aRand; uniform sampler2D uGuideP, uGuideC, uGuideE; uniform float uPointK, uDown, uMuch; out vec3 vL;
void main(){
  ivec2 at = ivec2(gl_VertexID % WIDE, gl_VertexID / WIDE); vec4 p = texelFetch(uGuideP, at, 0), c = texelFetch(uGuideC, at, 0); vec2 e = texelFetch(uGuideE, at, 0).xy;
  vec4 mv = modelViewMatrix * vec4(p.xyz, 1.0); gl_Position = projectionMatrix * mv;
  // as large as it is on the glass (body.js), and twice that, for light goes past the edge of what gives it. Under two dots across it
  // would come and go as it moves, so there it stays two and gives less
  float big = 2.2 * 1.8 * uPointK * uDown / max(0.05, -mv.z) * (0.80 + aRand * 0.40) * p.w, less = min(1.0, big / 2.0); gl_PointSize = clamp(big, 2.0, 36.0);
  vL = c.rgb * (0.62 + 0.46 * smoothstep(-1.3, 1.3, mv.z - modelViewMatrix[3].z)) * pow(clamp(e.x, 0.0, 2.5), 1.4) * e.y * less * less * uMuch * mix(0.4, 1.0, c.a);      // c.a: what has no colour of its own keeps the body's, which is not known here
  if (-mv.z < 0.05 || p.w * e.y * e.x <= 0.0) { vL = vec3(0.0); gl_PointSize = 1.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }
}`;
const MOTE_F = /* glsl */`precision highp float; in vec3 vL; out vec4 o; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float r = dot(p, p); if (r > 1.0) discard; o = vec4(vL * (1.0 - r) * (1.0 - r), 1.0); }`;
// what was there, fading and spreading a very little as smoke does, or what is there now, whichever is the brighter. A thousand lights on one
// spot are one bright light, not a thousand: counted as they stood, a point of them was a disc with an edge
const STAY_F = /* glsl */`precision highp float; uniform sampler2D uWas, uNow; uniform vec2 uDot; uniform float uDamp; in vec2 vUv; out vec4 o;
void main(){ vec3 w = texture(uWas, vUv).rgb * 0.88 + 0.03 * (texture(uWas, vUv + uDot).rgb + texture(uWas, vUv - uDot).rgb + texture(uWas, vUv + vec2(uDot.x, -uDot.y)).rgb + texture(uWas, vUv + vec2(-uDot.x, uDot.y)).rgb); vec3 l = texture(uNow, vUv).rgb; l /= 1.0 + 1.1 * max(l.r, max(l.g, l.b)); o = vec4(max(w * uDamp - 0.0004, l), 1.0); }`;
const SOFT_F = /* glsl */`precision highp float; uniform sampler2D uOf; uniform vec2 uStep; in vec2 vUv; out vec4 o;
void main(){ vec3 s = texture(uOf, vUv).rgb * 0.193; for (int i = 1; i < 7; i++) { float k = float(i) * 1.6; s += (texture(uOf, vUv + uStep * k).rgb + texture(uOf, vUv - uStep * k).rgb) * 0.193 * exp(-k * k / 22.0); } o = vec4(s, 1.0); }`;
// It never burns white: the more light there is the less each adds. And a grain finer than the eye, or a wide soft light on black is rings
const OVER_F = /* glsl */`precision highp float; uniform sampler2D uNear, uWide; uniform vec2 uWorth; in vec2 vUv; out vec4 o;
void main(){ vec3 l = texture(uNear, vUv).rgb * uWorth.x + texture(uWide, vUv).rgb * uWorth.y; l = l / (1.0 + 0.8 * max(l.r, max(l.g, l.b))); float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; o = linearToOutputTexel(vec4(max(vec3(0.0), l + g * 0.004 * step(0.0005, l.r + l.g + l.b)), 1.0)); }`;

export function createAfterglow({ renderer, scene, camera, rig, geo, uniforms, wide, build }) {
  const mat = (vertexShader, fragmentShader, u, more = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: u, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...more });
  const add = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const three = new THREE.BufferGeometry(); three.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const alone = (o) => { const s = new THREE.Scene(); o.frustumCulled = false; s.add(o); return s; }, full = (m) => alone(new THREE.Mesh(three, m)), flat = new THREE.Camera();
  const down = { value: 1 }, motes = new Map();
  // one for each body on the stage: in a duet there are two (duet.js)
  function lightsOf(guide) {
    let m = motes.get(guide); if (m) return m;
    const u = { uGuideP: guide.uGuideP, uGuideC: guide.uGuideC, uGuideE: guide.uGuideE, uPointK: uniforms.uPointK, uDown: down, uMuch: { value: 0 } }, pts = new THREE.Points(geo, mat(MOTE_V.replaceAll('WIDE', String(wide)), MOTE_F, u, add)), s = alone(pts);
    pts.matrixAutoUpdate = false; m = { s, pts, u }; motes.set(guide, m); return m;
  }
  const stay = mat(QUAD, STAY_F, { uWas: { value: null }, uNow: { value: null }, uDot: { value: new THREE.Vector2() }, uDamp: { value: 0 } }), soft = mat(QUAD, SOFT_F, { uOf: { value: null }, uStep: { value: new THREE.Vector2() } });
  const over = mat(QUAD, OVER_F, { uNear: { value: null }, uWide: { value: null }, uWorth: { value: new THREE.Vector2() } }, add), stayS = full(stay), softS = full(soft), quad = new THREE.Mesh(three, over);
  quad.frustumCulled = false; quad.visible = false; quad.renderOrder = 500; scene.add(quad);      // over the body and under what is written; light only adds
  let now = null, was = null, is = null, a = null, b = null, w = 0, h = 0, lit = 0, ready = null, able = false; const v = new THREE.Vector2();
  const target = (x, y) => new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false });
  function size() {
    renderer.getDrawingBufferSize(v); const y = Math.min(HIGH, v.y), x = Math.max(2, Math.round(y * v.x / Math.max(1, v.y))); down.value = y / Math.max(1, v.y); if (x === w && y === h) return;
    w = x; h = y; const p = Math.max(2, w >> 1), q = Math.max(2, h >> 1);
    if (!now) { now = target(w, h); was = target(w, h); is = target(w, h); a = target(p, q); b = target(p, q); } else { for (const t of [now, was, is]) t.setSize(w, h); a.setSize(p, q); b.setSize(p, q); }
    wipe();
  }
  const keep = (fn) => { const t = renderer.getRenderTarget(), c = renderer.autoClear; renderer.autoClear = false; try { fn(); } finally { renderer.setRenderTarget(t); renderer.autoClear = c; } };
  const col = new THREE.Color();
  function empty(t) { renderer.getClearColor(col); const al = renderer.getClearAlpha(); renderer.setClearColor(0, 0); renderer.setRenderTarget(t); renderer.clear(true, false, false); renderer.setClearColor(col, al); }
  function wipe() { keep(() => { empty(was); empty(is); }); }
  const pass = (to, s, cam = flat) => { renderer.setRenderTarget(to); renderer.render(s, cam); };
  return {
    /** Every program of it, made before it is wanted. */
    warm() { return (ready ||= (async () => { size(); await build(lightsOf(uniforms).s, now); await build(stayS, is); await build(softS, a); quad.visible = true; await build(quad, null); quad.visible = false; able = true; })().catch((e) => console.warn('[afterglow]', e?.message))); },
    get on() { return quad.visible; },
    /** Once a picture, when every light is where it will be. bodies: [{ guide, much }], how much of each is on the stage. */
    step(dt, bodies, { trail = USUAL_S, blooms = false, day = 0 } = {}) {
      const is_ = bodies.some((o) => o.much > 0), k = worth({ trail, blooms, day }); if (is_) lit = Math.max(trail * 2.4, 0.2); else lit -= dt;
      if (!able || lit <= 0 || k.near + k.wide < 0.01) { if (quad.visible) { quad.visible = false; wipe(); } return; }
      size(); rig.updateWorldMatrix(true, false); camera.updateMatrixWorld();
      keep(() => {
        empty(now); for (const o of bodies) if (o.much > 0) { const m = lightsOf(o.guide); m.u.uMuch.value = o.much; m.pts.matrix.copy(rig.matrixWorld); pass(now, m.s, camera); }
        stay.uniforms.uWas.value = was.texture; stay.uniforms.uNow.value = now.texture; stay.uniforms.uDot.value.set(1 / w, 1 / h); stay.uniforms.uDamp.value = damping(dt, trail); pass(is, stayS);
        soft.uniforms.uOf.value = is.texture; soft.uniforms.uStep.value.set(2 / w, 0); pass(a, softS); soft.uniforms.uOf.value = a.texture; soft.uniforms.uStep.value.set(0, 2 / h); pass(b, softS);
      });
      over.uniforms.uNear.value = is.texture; over.uniforms.uWide.value = b.texture; over.uniforms.uWorth.value.set(k.near, k.wide); [was, is] = [is, was]; quad.visible = true;
    },
  };
}
