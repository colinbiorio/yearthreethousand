// wake.js — WHAT A SHIP STIRS UNDER IT, DRAWN (three.js). ../ships.js says where a ship's wash meets the ground or the
// water and how hard (WASH, washOf: under a nozzle that points down, and behind a hull that goes low and quick), and
// when its tips draw the wet out of the air (TIPS, tipsOn). This draws it: the ground's own dust thrown out along it
// from under a jet in a ring that rolls up at its edge, water thrown up in drops that fall back with a mist over them,
// a thread of vapour off a tip.
// THE BUDGET: one set of points for all of it, WAKE_MOST of them at most (a third as many on a lighter page), and at
// most WAKE_FRAME begin in one frame. What is stirred may have WAKE_SHARE of them alive at once: when the ships ask
// for more (WAKE_RATE grains a second for the hardest wash of a small ship), every wash is thinned alike, so none of
// them is ever written over while it is still seen; the rest are the tips'. A grain is written once (where it starts,
// how it is thrown, when, what it is) and its whole flight is reckoned where it is drawn, so a frame costs the grains
// that begin in it and nothing for the rest; with nothing stirred for a few seconds, nothing is drawn at all.
// ITS COLOUR AND ITS LIGHT: dust is what the ground is made of where it rises (the view says the floor's own colour
// there, and how loose and dry it lies: less comes off wet sand, hardly any off grass or rock), a little paler
// (WAKE_PALE), and all of it is lit by the place's own lamps as they are that frame (the sun from its side, some of it
// through the cloud; the sky over it and the ground under it; and the sky from all round, WAKE_SKY, as the place's
// mirror of its sky lights the ground), so it is pale in the sun, grey in shade and dark at night.
import * as THREE from 'three';

export const WAKE_MOST = { full: 900, lite: 300 }, WAKE_FRAME = { full: 28, lite: 10 }, WAKE_RATE = { full: 180, lite: 60 }, WAKE_SHARE = 0.65;
// kinds: 0 dust, 1 drops, 2 mist, 3 vapour: [seconds it lasts, metres across at first, at last, how it falls (g's), how the air holds it (1/s), how much of it is seen]
export const WAKE_KIND = [[2.6, 0.6, 3, 0.01, 2.2, 0.8], [0.95, 0.1, 0.2, 1, 0.5, 0.85], [1.6, 0.5, 2.2, 0.02, 2.6, 0.34], [0.6, 0.14, 0.55, 0, 3, 0.38]];
// how much of the light on it each gives back (linear); dust: the ground's own, paler by WAKE_PALE. WAKE_SKY: the
// sky's light from all round, in the sky lamp's own measure. The ground has it from the place's mirror of its sky,
// which no lamp says: in a picture of the island's dry sand on a clear day (29 Dec 2026) it showed 0.45, 0.44, 0.41
// where its two lamps alone would give 0.40, 0.37, 0.32. With 1 a cloud of dust is lit about as that ground is.
export const WAKE_PALE = 0.25, WAKE_SKY = 1;
const STUFF = { drops: [0.9, 0.95, 1], mist: [0.8, 0.87, 0.93], vapour: [0.95, 0.95, 0.95], ground: [0.55, 0.5, 0.41] };
const LONG = 1.6, lasts = (kind, big) => WAKE_KIND[kind][0] * Math.min(LONG, 0.7 + 0.3 * big);

export function createWake(scene, { lite = false } = {}) {
  const P = lite ? WAKE_MOST.lite : WAKE_MOST.full, most = lite ? WAKE_FRAME.lite : WAKE_FRAME.full, rate = lite ? WAKE_RATE.lite : WAKE_RATE.full;
  const G = new THREE.BufferGeometry(), at = new Float32Array(3 * P), to = new Float32Array(3 * P), born = new Float32Array(P).fill(-1e9), kind = new Float32Array(2 * P), tint = new Float32Array(3 * P);
  G.setAttribute('position', new THREE.BufferAttribute(at, 3)); G.setAttribute('aTo', new THREE.BufferAttribute(to, 3)); G.setAttribute('aBorn', new THREE.BufferAttribute(born, 1));
  G.setAttribute('aKind', new THREE.BufferAttribute(kind, 2)); G.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
  const NAMES = ['position', 'aTo', 'aBorn', 'aKind', 'aTint'];
  for (const k of NAMES) G.attributes[k].setUsage(THREE.DynamicDrawUsage);
  const K4 = (i) => new THREE.Vector4(...WAKE_KIND.map((k) => k[i])), V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });
  const U = { uT: { value: 0 }, uPx: { value: 700 }, uWind: { value: new THREE.Vector2() }, uLife: { value: K4(0) }, uSize0: { value: K4(1) }, uSize1: { value: K4(2) }, uFall: { value: K4(3) }, uHold: { value: K4(4) }, uSeen: { value: K4(5) },
    uSun: V3(0.4, 0.8, 0.4), uSunCol: V3(), uSky: V3(1.6, 1.6, 1.6), uGround: V3(1.6, 1.6, 1.6), uAll: { value: WAKE_SKY } };
  const M = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec3 aTo; attribute float aBorn; attribute vec2 aKind; attribute vec3 aTint;
      uniform float uT, uPx; uniform vec2 uWind; uniform vec3 uSun; uniform vec4 uLife, uSize0, uSize1, uFall, uHold, uSeen;
      varying float vA; varying vec3 vC; varying vec4 vK; varying vec3 vSun; varying vec3 vUp;
      float pick(vec4 v, float k) { return k < 0.5 ? v.x : k < 1.5 ? v.y : k < 2.5 ? v.z : v.w; }
      void main() {
        float k = aKind.x, big = aKind.y, t = uT - aBorn, life = pick(uLife, k) * min(1.6, 0.7 + 0.3 * big), hold = pick(uHold, k), u = clamp(t / life, 0.0, 1.0);
        float soft = k > 0.5 && k < 1.5 ? 0.0 : 1.0, s = 1.0 - exp(-hold * t);
        // thrown, and the air takes its speed from it and gives it its own (the wind); dust keeps low while it is blown
        // out and rolls up as it slows; it falls as its kind falls, and never under where it began
        vec3 p = position + vec3(aTo.x, aTo.y * (k < 0.5 ? s * s : 1.0), aTo.z) * s / hold; p.xz += uWind * soft * (t - s / hold);
        p.y = max(position.y - 0.04, p.y - 4.9 * pick(uFall, k) * t * t);
        vC = aTint; vSun = (viewMatrix * vec4(uSun, 0.0)).xyz; vUp = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
        vA = t < 0.0 || t > life ? 0.0 : pick(uSeen, k) * (soft > 0.5 ? smoothstep(0.0, 0.08, u) * pow(1.0 - u, 1.3) : 1.0 - u * u);
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
        float far = max(0.5, -v.z), px = clamp(big * mix(pick(uSize0, k), pick(uSize1, k), sqrt(u)) * uPx / far, 1.0, 240.0); gl_PointSize = px;
        // (soft or not; its own number; how high its middle is over the floor it rose from, in its own half-widths: what
        // of it would be under that floor fades, so no edge is cut where it meets the ground or the water; how upright the picture is)
        vK = vec4(soft, fract(aBorn * 7.31 + position.x * 0.731 + position.z * 0.377), k > 2.5 ? 9.0 : (p.y - position.y + 0.05) / max(0.01, 0.5 * px * far / uPx), vUp.y);
      }`,
    fragmentShader: `uniform vec3 uSunCol, uSky, uGround; uniform float uAll; varying float vA; varying vec3 vC; varying vec4 vK; varying vec3 vSun; varying vec3 vUp;
      float wh(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float wn(vec2 p) { vec2 i = floor(p), f = fract(p), w = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), w.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), w.x), w.y); }
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0) discard;
        float a = 1.0 - r * r * r;
        if (vK.x > 0.5) {
          // a billow and not a round blur: its edge and its thickness broken by a noise of its own
          float b = 0.6 * wn(q * 1.7 + vK.y * 91.0) + 0.4 * wn(q * 4.3 + vK.y * 37.0);
          a = smoothstep(1.0, 0.3, r + 0.6 * (b - 0.45)) * (0.5 + 0.7 * b) * smoothstep(-0.15, 0.5, vK.z - q.y * vK.w);
        }
        // lit as what is round it is lit: the sun from its side (some of it comes through), the sky over it, the ground under it
        vec3 n = vec3(q.x, -q.y, sqrt(max(0.0, 1.0 - r * r)));
        vec3 lit = uSunCol * (0.3 + 0.7 * smoothstep(-0.7, 0.9, dot(n, vSun))) + mix(uGround, uSky, 0.5 + 0.5 * dot(n, vUp)) + uSky * uAll;
        gl_FragColor = vec4(vC * lit * 0.3183, vA * a);
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(G, M); points.frustumCulled = false; points.renderOrder = 3; scene.add(points);
  let q = 0, fresh = false, room = most, thrown = 0, last = -1e9, drawn = 0, key = null, fill = null, found = -1e9;
  const owed = [], tips = [], ask = [];
  const put = (k, big, x, y, z, vx, vy, vz, c, t) => {
    if (room <= 0) return false; room--; thrown++;
    at[3 * q] = x; at[3 * q + 1] = y; at[3 * q + 2] = z; to[3 * q] = vx; to[3 * q + 1] = vy; to[3 * q + 2] = vz; born[q] = t; kind[2 * q] = k; kind[2 * q + 1] = big; tint[3 * q] = c[0]; tint[3 * q + 1] = c[1]; tint[3 * q + 2] = c[2];
    fresh = true; last = t; q = (q + 1) % P; return true;
  };
  const R = Math.random, dim = new THREE.Vector3();
  // the place's lamps, as they are: its sun (the strongest lamp that shines one way) and its sky (looked for again now and then)
  const lamps = (t) => {
    if (Math.abs(t - found) > 2 || (key && !key.parent) || (fill && !fill.parent)) { found = t; key = null; fill = null; for (const o of scene.children) { if (o.isDirectionalLight && o.visible && (!key || o.intensity > key.intensity)) key = o; else if (o.isHemisphereLight && o.visible && (!fill || o.intensity > fill.intensity)) fill = o; } }
    if (key) { U.uSun.value.copy(key.position).sub(key.target.position); if (U.uSun.value.lengthSq() > 1e-12) U.uSun.value.normalize(); else U.uSun.value.set(0, 1, 0); U.uSunCol.value.set(key.color.r, key.color.g, key.color.b).multiplyScalar(key.intensity); } else U.uSunCol.value.set(0, 0, 0);
    if (fill) { U.uSky.value.set(fill.color.r, fill.color.g, fill.color.b).multiplyScalar(fill.intensity); U.uGround.value.set(fill.groundColor.r, fill.groundColor.g, fill.groundColor.b).multiplyScalar(fill.intensity); }
    else { U.uSky.value.set(0, 0, 0); U.uGround.value.set(0, 0, 0); }
    // (a place whose sky lamp is out or dim still has a sky: an eighth of its sun's light at the least; with no lamp at all, a plain grey day)
    if (key) U.uSky.value.max(dim.copy(U.uSunCol.value).multiplyScalar(0.12)); else if (!fill) { U.uSky.value.set(0.5, 0.5, 0.5); U.uGround.value.set(0.3, 0.3, 0.3); }
  };
  return {
    scene, most: P,
    /** a grain begins: its kind (0 dust, 1 drops, 2 mist, 3 vapour), how great (1: a small ship's), where, how it is thrown (m/s), what it is made of (the share of the light it gives back, linear), the clock. False: this frame is full. */
    put,
    /** what ../ships.js WASH says is stirred (the whole list), for `dt` seconds. `groundOf(x, z)` says what is there: null (nothing that can be stirred), { wet: true } (water), or { tint: the floor's own colour there (linear), dry: how loose and dry it lies, 0 to 1 } */
    wash(list, groundOf, dt, t) {
      if (!(dt > 0) || !list.length) return;
      // what each asks for (grains a second), and what all of them together would keep alive: thinned alike to the share
      let alive = 0;
      for (let i = 0; i < list.length; i++) {
        const e = list[i], g = ask[i] || (ask[i] = { wet: false, big: 1, n: 0, tint: [0, 0, 0] }), on = e.k > 0.02 ? groundOf(e.p[0], e.p[2]) : null;
        g.wet = !!on?.wet; g.big = Math.max(1, Math.min(6, e.r / 1.6));
        g.n = on ? rate * e.k * Math.min(3, 0.6 + e.r) * (g.wet ? 1 : Math.max(0, Math.min(1, on.dry ?? 1))) : 0; alive += g.n * lasts(g.wet ? 2 : 0, g.big);
        if (on && !g.wet) for (let c = 0; c < 3; c++) g.tint[c] = Math.min(0.95, (on.tint || STUFF.ground)[c] * (1 + WAKE_PALE) + 0.03);
      }
      const thin = Math.min(1, (WAKE_SHARE * P) / Math.max(1e-9, alive)), step = Math.min(dt, 0.05);
      for (let i = 0; i < list.length; i++) {
        const e = list[i], g = ask[i]; if (!g.n) continue;
        const big = g.big, wet = g.wet, up = Math.sqrt(big);
        let n = (owed[i] = Math.min(12, (owed[i] || 0) + g.n * thin * step)) | 0; owed[i] -= n;
        const sp = Math.hypot(e.v[0], e.v[1]) || 1, ax = -e.v[1] / sp, az = e.v[0] / sp;      // (across the way it is blown)
        for (let j = 0; j < n; j++) {
          let x, z, vx, vz;
          if (e.jet) { const a = R() * 6.2832, c = Math.cos(a), s = Math.sin(a), far = e.r * (0.25 + 0.75 * R()), out = (2.5 + 7 * e.k) * (wet ? 0.55 + 0.9 * R() : 0.8 + 0.4 * R()) * up; x = e.p[0] + c * far; z = e.p[2] + s * far; vx = c * out + 0.5 * e.v[0]; vz = s * out + 0.5 * e.v[1]; }   // out from under it, all round (dust: as far each way, a ring), and on along its jet
          else { const side = R() < 0.5 ? -1 : 1, far = side * e.r * R(), out = side * (1.2 + 4.5 * e.k) * (0.4 + R()) * up, on = 0.22 + 0.2 * R(), back = R() * step; x = e.p[0] + ax * far - e.v[0] * back; z = e.p[2] + az * far - e.v[1] * back; vx = ax * out + on * e.v[0]; vz = az * out + on * e.v[1]; }   // to both sides of its way, all along where it has been since the last frame, and drawn on after it
          const y = e.p[1] + 0.05;
          if (!wet) { if (!put(0, big, x, y, z, vx, (1.4 + 4.5 * e.k) * (0.4 + 0.6 * R()) * up, vz, g.tint, t)) return; }          // (how high it rolls up at the end of its way)
          else if (R() < 0.22) { if (!put(1, big, x, y, z, 0.6 * vx, (1.5 + 4.5 * e.k) * (0.4 + 0.6 * R()) * up, 0.6 * vz, STUFF.drops, t)) return; }
          else if (!put(2, big, x, y, z, vx, (0.3 + 1.2 * R()) * up, vz, STUFF.mist, t)) return;
        }
      }
    },
    /** a tip (the `i`th of all of them) is at [x, y, z] and draws the wet out of the air as strongly as `k` (0: it does not; it is only noted): a thread along where it has been since the last frame */
    tip(i, x, y, z, k, dt, t) {
      const was = tips[i] || (tips[i] = [x, y, z, -1]), gone = Math.hypot(x - was[0], y - was[1], z - was[2]), fresh1 = was[3] < 0 || gone > 4;
      if (k > 0.02 && dt > 0 && !fresh1) { const n = Math.min(lite ? 2 : 4, Math.ceil(gone / (lite ? 0.5 : 0.25))); for (let j = 1; j <= n; j++) { const f = j / n, w = 0.25; if (R() <= k + 0.25 && !put(3, 1, was[0] + (x - was[0]) * f, was[1] + (y - was[1]) * f, was[2] + (z - was[2]) * f, (R() - 0.5) * w, (R() - 0.3) * w, (R() - 0.5) * w, STUFF.vapour, t)) break; } }
      was[0] = x; was[1] = y; was[2] = z; was[3] = 1;
    },
    /** once a frame, after the grains: the clock, the picture's height in pixels over twice the tangent of half its view, the wind along the ground ([x, z], m/s; none: still air) */
    update(t, px, wind = null) {
      U.uT.value = t; U.uPx.value = px; U.uWind.value.set(wind?.[0] || 0, wind?.[1] || 0); room = most;
      // (nothing has begun for longer than any of them lasts: nothing is drawn; but its first two frames it is, with
      // nothing in it, so that how it is drawn is made ready as the ship comes and not as its first grain flies)
      points.visible = drawn++ < 2 || (t - last < 5 && t >= last);
      if (points.visible) lamps(t);
      if (fresh) { for (const k of NAMES) G.attributes[k].needsUpdate = true; fresh = false; }
    },
    read: () => ({ most: P, frame: most, thrown, seen: points.visible, lamps: [key ? 1 : 0, fill ? 1 : 0], sun: U.uSunCol.value.toArray(), way: U.uSun.value.toArray(), sky: U.uSky.value.toArray(), ground: U.uGround.value.toArray() }),
    dispose() { scene.remove(points); G.dispose(); M.dispose(); },
  };
}
