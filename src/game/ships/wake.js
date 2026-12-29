// wake.js — WHAT A SHIP STIRS UNDER IT, DRAWN (three.js). ../ships.js says where a ship's wash meets the ground or the
// water and how hard (WASH, washOf: under a nozzle that points down, and behind a hull that goes low and quick), and
// when its tips draw the wet out of the air (TIPS, tipsOn). This draws it: sand blown out along the ground and hanging
// a moment, water thrown up in drops that fall back with a mist over them, a thread of vapour off a tip.
// THE BUDGET: one set of points for all of it, WAKE_MOST of them at most (a third as many on a lighter page), and at
// most WAKE_FRAME begin in one frame. What is stirred may have WAKE_SHARE of them alive at once: when the ships ask
// for more (WAKE_RATE grains a second for the hardest wash of a small ship), every wash is thinned alike, so none of
// them is ever written over while it is still seen; the rest are the tips'. A grain is written once (where it starts,
// how it is thrown, when, what it is) and its whole flight is reckoned where it is drawn, so a frame costs the grains
// that begin in it and nothing for the rest; with nothing stirred for a few seconds, nothing is drawn at all.
import * as THREE from 'three';

export const WAKE_MOST = { full: 900, lite: 300 }, WAKE_FRAME = { full: 28, lite: 10 }, WAKE_RATE = { full: 180, lite: 60 }, WAKE_SHARE = 0.65;
// kinds: 0 dust, 1 drops, 2 mist, 3 vapour: [seconds it lasts, metres across at first, at last, how it falls (g's), how the air holds it (1/s), how much of it is seen]
export const WAKE_KIND = [[1.7, 0.5, 2.4, 0.03, 2.2, 0.42], [0.95, 0.1, 0.2, 1, 0.5, 0.85], [1.6, 0.5, 2.2, 0.02, 2.6, 0.34], [0.6, 0.14, 0.55, 0, 3, 0.38]];
// (dust is seen against the ground it came from by being a little darker than it in the sun, as a cloud of it is)
const TINT = { sand: [0.745, 0.714, 0.647], soil: [0.6, 0.54, 0.44], drops: [0.92, 0.96, 1], mist: [0.88, 0.93, 0.97], vapour: [1, 1, 1] };
const LONG = 1.6, lasts = (kind, big) => WAKE_KIND[kind][0] * Math.min(LONG, 0.7 + 0.3 * big);

export function createWake(scene, { lite = false } = {}) {
  const P = lite ? WAKE_MOST.lite : WAKE_MOST.full, most = lite ? WAKE_FRAME.lite : WAKE_FRAME.full, rate = lite ? WAKE_RATE.lite : WAKE_RATE.full;
  const G = new THREE.BufferGeometry(), at = new Float32Array(3 * P), to = new Float32Array(3 * P), born = new Float32Array(P).fill(-1e9), kind = new Float32Array(2 * P), tint = new Float32Array(3 * P);
  G.setAttribute('position', new THREE.BufferAttribute(at, 3)); G.setAttribute('aTo', new THREE.BufferAttribute(to, 3)); G.setAttribute('aBorn', new THREE.BufferAttribute(born, 1));
  G.setAttribute('aKind', new THREE.BufferAttribute(kind, 2)); G.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
  const NAMES = ['position', 'aTo', 'aBorn', 'aKind', 'aTint'];
  for (const k of NAMES) G.attributes[k].setUsage(THREE.DynamicDrawUsage);
  const K4 = (i) => new THREE.Vector4(...WAKE_KIND.map((k) => k[i]));
  const M = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPx: { value: 700 }, uDay: { value: 1 }, uLife: { value: K4(0) }, uSize0: { value: K4(1) }, uSize1: { value: K4(2) }, uFall: { value: K4(3) }, uHold: { value: K4(4) }, uSeen: { value: K4(5) } },
    vertexShader: `attribute vec3 aTo; attribute float aBorn; attribute vec2 aKind; attribute vec3 aTint;
      uniform float uT, uPx; uniform vec4 uLife, uSize0, uSize1, uFall, uHold, uSeen; varying float vA; varying vec3 vC; varying float vSoft;
      float pick(vec4 v, float k) { return k < 0.5 ? v.x : k < 1.5 ? v.y : k < 2.5 ? v.z : v.w; }
      void main() {
        float k = aKind.x, big = aKind.y, t = uT - aBorn, life = pick(uLife, k) * min(1.6, 0.7 + 0.3 * big), hold = pick(uHold, k), u = clamp(t / life, 0.0, 1.0);
        // thrown, and the air takes its speed from it; it falls as its kind falls, and never under where it began
        vec3 p = position + aTo * (1.0 - exp(-hold * t)) / hold; p.y = max(position.y - 0.04, p.y - 4.9 * pick(uFall, k) * t * t);
        vSoft = k > 0.5 && k < 1.5 ? 0.0 : 1.0; vC = aTint;
        vA = t < 0.0 || t > life ? 0.0 : pick(uSeen, k) * (vSoft > 0.5 ? smoothstep(0.0, 0.1, u) * (1.0 - u) * (1.0 - u) : 1.0 - u * u);
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = vA > 0.0 ? projectionMatrix * v : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = clamp(big * mix(pick(uSize0, k), pick(uSize1, k), sqrt(u)) * uPx / max(0.5, -v.z), 1.0, 240.0);
      }`,
    fragmentShader: `uniform float uDay; varying float vA; varying vec3 vC; varying float vSoft;
      void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = vSoft > 0.5 ? (1.0 - r * r) * (1.0 - r * r) : 1.0 - r * r * r;
        gl_FragColor = vec4(vC * (0.12 + 0.88 * uDay), vA * a); }`,
  });
  const points = new THREE.Points(G, M); points.frustumCulled = false; points.renderOrder = 3; scene.add(points);
  let q = 0, fresh = false, room = most, thrown = 0, last = -1e9, drawn = 0;
  const owed = [], tips = [], ask = [];
  const put = (k, big, x, y, z, vx, vy, vz, c, t) => {
    if (room <= 0) return false; room--; thrown++;
    at[3 * q] = x; at[3 * q + 1] = y; at[3 * q + 2] = z; to[3 * q] = vx; to[3 * q + 1] = vy; to[3 * q + 2] = vz; born[q] = t; kind[2 * q] = k; kind[2 * q + 1] = big; tint[3 * q] = c[0]; tint[3 * q + 1] = c[1]; tint[3 * q + 2] = c[2];
    fresh = true; last = t; q = (q + 1) % P; return true;
  };
  const R = Math.random;
  return {
    scene, most: P,
    /** a grain begins: its kind (0 dust, 1 drops, 2 mist, 3 vapour), how great (1: a small ship's), where, how it is thrown (m/s), its colour, the clock. False: this frame is full. */
    put,
    /** what ../ships.js WASH says is stirred (the whole list), for `dt` seconds: `groundOf(x, z)` says what is there: 'water', 'sand' or 'soil' */
    wash(list, groundOf, dt, t) {
      if (!(dt > 0) || !list.length) return;
      // what each asks for (grains a second), and what all of them together would keep alive: thinned alike to the share
      let alive = 0;
      for (let i = 0; i < list.length; i++) {
        const e = list[i], g = ask[i] || (ask[i] = { ground: '', big: 1, n: 0 }); g.ground = e.k > 0.02 ? groundOf(e.p[0], e.p[2]) : ''; g.big = Math.max(1, Math.min(6, e.r / 1.6));
        g.n = g.ground ? rate * e.k * Math.min(3, 0.6 + e.r) * (g.ground === 'soil' ? 0.35 : 1) : 0; alive += g.n * lasts(g.ground === 'water' ? 2 : 0, g.big);
      }
      const thin = Math.min(1, (WAKE_SHARE * P) / Math.max(1e-9, alive)), step = Math.min(dt, 0.05);
      for (let i = 0; i < list.length; i++) {
        const e = list[i], g = ask[i]; if (!g.n) continue;
        const big = g.big, wet = g.ground === 'water', up = Math.sqrt(big);
        let n = (owed[i] = Math.min(12, (owed[i] || 0) + g.n * thin * step)) | 0; owed[i] -= n;
        const sp = Math.hypot(e.v[0], e.v[1]) || 1, ax = -e.v[1] / sp, az = e.v[0] / sp;      // (across the way it is blown)
        for (let j = 0; j < n; j++) {
          let x, z, vx, vz;
          if (e.jet) { const a = R() * 6.2832, c = Math.cos(a), s = Math.sin(a), far = e.r * (0.25 + 0.75 * R()), out = (2.5 + 7 * e.k) * (0.55 + 0.9 * R()) * up; x = e.p[0] + c * far; z = e.p[2] + s * far; vx = c * out + 0.5 * e.v[0]; vz = s * out + 0.5 * e.v[1]; }   // out from under it, all round, and on along its jet
          else { const side = R() < 0.5 ? -1 : 1, far = side * e.r * R(), out = side * (1.2 + 4.5 * e.k) * (0.4 + R()) * up, on = 0.22 + 0.2 * R(), back = R() * step; x = e.p[0] + ax * far - e.v[0] * back; z = e.p[2] + az * far - e.v[1] * back; vx = ax * out + on * e.v[0]; vz = az * out + on * e.v[1]; }   // to both sides of its way, all along where it has been since the last frame, and drawn on after it
          const y = e.p[1] + 0.05;
          if (!wet) { if (!put(0, big, x, y, z, vx, (0.2 + 1.6 * e.k * R()) * up, vz, TINT[g.ground] || TINT.sand, t)) return; }
          else if (R() < 0.22) { if (!put(1, big, x, y, z, 0.6 * vx, (1.5 + 4.5 * e.k) * (0.4 + 0.6 * R()) * up, 0.6 * vz, TINT.drops, t)) return; }
          else if (!put(2, big, x, y, z, vx, (0.3 + 1.2 * R()) * up, vz, TINT.mist, t)) return;
        }
      }
    },
    /** a tip (the `i`th of all of them) is at [x, y, z] and draws the wet out of the air as strongly as `k` (0: it does not; it is only noted): a thread along where it has been since the last frame */
    tip(i, x, y, z, k, dt, t) {
      const was = tips[i] || (tips[i] = [x, y, z, -1]), gone = Math.hypot(x - was[0], y - was[1], z - was[2]), fresh1 = was[3] < 0 || gone > 4;
      if (k > 0.02 && dt > 0 && !fresh1) { const n = Math.min(lite ? 2 : 4, Math.ceil(gone / (lite ? 0.5 : 0.25))); for (let j = 1; j <= n; j++) { const f = j / n, w = 0.25; if (R() <= k + 0.25 && !put(3, 1, was[0] + (x - was[0]) * f, was[1] + (y - was[1]) * f, was[2] + (z - was[2]) * f, (R() - 0.5) * w, (R() - 0.3) * w, (R() - 0.5) * w, TINT.vapour, t)) break; } }
      was[0] = x; was[1] = y; was[2] = z; was[3] = 1;
    },
    /** once a frame, after the grains: the clock, the picture's height in pixels over twice the tangent of half its view, how much day there is */
    update(t, px, day) {
      M.uniforms.uT.value = t; M.uniforms.uPx.value = px; M.uniforms.uDay.value = day; room = most;
      // (nothing has begun for longer than any of them lasts: nothing is drawn; but its first two frames it is, with
      // nothing in it, so that how it is drawn is made ready as the ship comes and not as its first grain flies)
      points.visible = drawn++ < 2 || (t - last < 5 && t >= last);
      if (fresh) { for (const k of NAMES) G.attributes[k].needsUpdate = true; fresh = false; }
    },
    read: () => ({ most: P, frame: most, thrown, seen: points.visible }),
    dispose() { scene.remove(points); G.dispose(); M.dispose(); },
  };
}
