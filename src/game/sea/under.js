// under.js: UNDER THE SEA, DRAWN: what stands on the bottom, who passes, the face of the water from beneath, the snow that falls in it,
// the sparks of the deep, and the hot springs. Fetched when somebody is on the sea (../earth/land.js), never before.
import * as THREE from 'three';
import { FOLK, PIECE, WIDE, clearAt, lightAt, pieceOf, shoalsOf, ventsBy, seaWarm } from './bed.mjs';
import { SEA } from './glsl.js';
import { lump, maker, standing, swimmer } from './shapes.js';
const END = '#include <tonemapping_fragment>\n#include <colorspace_fragment>', TAU = 6.2831853, KINDS = ['stag', 'table', 'brain', 'fan', 'tube', 'kelp', 'weed', 'grass', 'stone', 'worm'];
// what colours each comes in: living coral is mostly brown and olive, and here and there it is not
const HUES = { stag: ['#b07a34', '#c89a48', '#8f9a3a', '#5f7fd0', '#d8a878'], table: ['#a8803c', '#86963f', '#c08f45', '#4f9a80', '#b56a5c'], brain: ['#a39c34', '#c09a3a', '#6f9440', '#c8a560', '#a0604a'], fan: ['#7a2f7e', '#a8332f', '#c07a22', '#8a3a6a', '#b8a03a'], tube: ['#b07a22', '#7a3f7a', '#a8a052', '#9a4a2a', '#5a6a8a'], kelp: ['#6d5a18', '#7a6a20', '#5f5a1c', '#80701f', '#665218'], weed: ['#4f4416', '#5f4a1a', '#3f4a1c', '#66501c', '#54391a'], grass: ['#3d6a22', '#4a7a2a', '#37602a', '#5a7f30', '#466f24'], stone: ['#6a6458', '#5a5a54', '#77705f', '#4f4d48', '#6f6a62'], worm: ['#d8d2c2', '#cfc9ba', '#e0dacb', '#c8c0ae', '#d8d2c2'] };
const NOISE3 = 'float s1(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float s3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(s1(i), s1(i + vec3(1,0,0)), f.x), mix(s1(i + vec3(0,1,0)), s1(i + vec3(1,1,0)), f.x), f.y), mix(mix(s1(i + vec3(0,0,1)), s1(i + vec3(1,0,1)), f.x), mix(s1(i + vec3(0,1,1)), s1(i + vec3(1,1,1)), f.x), f.y), f.z); }';

export function createUnder({ scene, ground, lite = false, S, U }) {
  const group = new THREE.Group(), geos = [], mats = [], REACH = lite ? 32 : 54, NEAR = lite ? 11 : 19, STEP = lite ? 1.5 : 1, ll = [0, 0]; group.visible = false; scene.add(group);
  const add = (g, m, order = 0) => { geos.push(g); mats.push(m); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.userData.earth = true; group.add(o); return o; }, own = { ...S, uEye: { value: new THREE.Vector3() }, uReach: { value: REACH }, uZenith: U.uZenith, uHorizon: U.uHorizon, uSunCol: U.uSunCol };
  const shader = (o) => new THREE.ShaderMaterial({ fog: false, ...o, uniforms: { ...own, ...o.uniforms } });

  // ---- the water all round, and its face from beneath: a round window of sky overhead, and past its edge a mirror of the deep
  const R = 150, all = add(new THREE.IcosahedronGeometry(1, 3), shader({ transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vD; ${SEA} void main() { gl_FragColor = vec4(waterAt(normalize(vD)), 1.0);\n${END}\n}` }), -4); all.scale.setScalar(R);
  const faceG = new THREE.CircleGeometry(R * 0.995, 40); faceG.rotateX(Math.PI / 2);
  const face = add(faceG, shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vW; uniform vec3 uEye, uZenith, uHorizon, uSunCol; ${SEA}
      void main() { vec3 v = vW - uEye; float r = length(v); v /= r; vec2 s = vec2(0.0); float a = 0.5, w = 9.0; vec2 d = vec2(0.8, 0.6), p = vW.xz; float px = length(fwidth(p));
        for (int i = 0; i < 6; i++) { float k = 6.2832 / w, f = clamp(1.6 - px * 5.0 / w, 0.0, 1.0); s += d * cos(dot(p, d) * k + sin(p.y * 0.21 + float(i) * 3.0) - uSeaT * sqrt(9.81 * k)) * 0.06 * f; w *= 0.6; d = mat2(-0.31, 0.951, -0.951, -0.31) * d; }
        vec3 n = normalize(vec3(-s.x, 1.0, -s.y)); float c = dot(v, n), k = 1.777 * (1.0 - c * c), open = c > 0.0 ? smoothstep(1.02, 0.9, k) : 0.0; vec3 up = normalize(1.333 * v - (1.333 * c - sqrt(max(1.0 - k, 0.0))) * n);
        vec3 sky = mix(uHorizon, uZenith, pow(clamp(up.y, 0.0, 1.0), 0.55)); float g = max(dot(up, normalize(vec3(uSeaSun.x * 1.333, uSeaSun.y, uSeaSun.z * 1.333))), 0.0); sky += uSunCol * (pow(g, 350.0) * 9.0 + pow(g, 24.0) * 0.5);
        vec3 back = reflect(v, -n), deep = waterAt(back) * 1.05 + uWater * 0.35 * pow(max(s.x + 0.35, 0.0), 2.0); gl_FragColor = vec4(seaFar(mix(deep, sky, open), vW, uEye), mix(1.0, 0.86, open));\n${END}\n}` }), -3);

  // ---- what stands on the bottom
  const standV = `attribute vec4 aK, iA, iB; varying vec3 vW, vN, vL; varying vec2 vS; varying float vT, vG; uniform vec3 uEye; uniform float uReach; ${SEA}
    void main() { float c = cos(iB.x), s = sin(iB.x), far = length(iA.xz - uEye.xz), size = iA.w * smoothstep(uReach, uReach * 0.82, far); vec3 q = position * size, n = normal; q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
      vec3 w = iA.xyz + q; float up = aK.w * iB.z; w.y += up; if (iB.z > 0.0 && size <= 0.0) w = iA.xyz;
      // the water moves to and fro as the swell goes over, less and less with depth
      float t = uSeaT * 0.8 + dot(iA.xz, vec2(0.11, 0.07)), deep = exp(min(iA.y, 0.0) / 22.0), give = aK.x * (iB.z > 0.0 ? up * 0.10 + 0.05 * size : 0.10 * size); w.xz += vec2(sin(t) * 0.8 + 0.5, cos(t * 0.7) * 0.45) * give * (0.35 + deep) + vec2(sin(t * 2.3 + up * 1.7 + iB.x), cos(t * 1.9 + up * 1.3)) * 0.05 * aK.x * min(up, 1.0);
      if (iB.z > 0.0 && w.y > -0.1) { float over = w.y + 0.1; w.y = -0.1 - 0.02 * fract(iB.y * 7.0) - 0.06 * fract(aK.w * 91.0); w.xz += vec2(0.9, 0.35) * over; }
      vW = w; vN = n; vL = position; vS = vec2(aK.y, iB.y); vT = aK.x; vG = aK.z; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`;
  const standF = (kind) => `varying vec3 vW, vN, vL; varying vec2 vS; varying float vT, vG; uniform vec3 uEye, uHue[5]; ${SEA} ${NOISE3}
    void main() { vec3 n = normalize(vN); ${['kelp', 'weed', 'grass'].includes(kind) ? 'float thin = 0.55; if (distance(vW, uEye) < 1.5) discard; if (!gl_FrontFacing) n = -n; n.y = abs(n.y);' : 'float thin = 0.0;'} int k = int(min(vS.y * 5.0, 4.0)); vec3 a = uHue[k] * (0.75 + 0.5 * fract(vS.y * 37.0)) * vS.x;
      ${kind === 'brain' ? 'float g = s3(vL * 16.0 + vS.y * 9.0), h = abs(fract(g * 3.0) - 0.5) * 2.0; a *= 0.55 + 0.6 * h; n = normalize(n + (g - 0.5) * 0.5);' : kind === 'stone' ? 'float g = s3(vL * 5.0 + vS.y * 9.0) * 0.6 + s3(vL * 19.0) * 0.4; a *= 0.55 + 0.8 * g; a = mix(a, vec3(0.16, 0.10, 0.09), smoothstep(0.55, 0.75, s3(vL * 4.0 + 7.0)) * 0.6);' : kind === 'worm' ? 'if (vG < -0.5) a = vec3(0.55, 0.03, 0.025) * vS.x;' : 'a *= 0.75 + 0.5 * s3(vL * 42.0);'}
      ${kind === 'stag' ? 'a = mix(a, vec3(0.75, 0.72, 0.62), smoothstep(0.98, 1.2, vS.x) * 0.55);' : ''} vec3 c = seaLit(vW, n, a) + thin * seaLit(vW, vec3(0.0, 1.0, 0.0), a) * 0.5; gl_FragColor = vec4(seaFar(c, vW, uEye), 1.0);\n${END}\n}`;
  const inst = (g, most) => { const o = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aK']) o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); const a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4), b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage); o.setAttribute('iA', a); o.setAttribute('iB', b); o.instanceCount = 0; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e7); return { g: o, a, b, most }; };
  const MOST = { near: { grass: 900, kelp: 260, weed: 600 }, far: { grass: 3000, kelp: 900, weed: 2200 } }, stands = new Map();
  function standOf(kind) {          // (made the first time one stands near)
    let s = stands.get(kind); if (s) return s; const m = shader({ side: THREE.DoubleSide, uniforms: { uHue: { value: HUES[kind].map((h) => new THREE.Color(h)) } }, vertexShader: standV, fragmentShader: standF(kind) }), near = inst(standing(kind, false), MOST.near[kind] || 700), far = inst(standing(kind, true), MOST.far[kind] || 2600);
    add(near.g, m); add(far.g, m); stands.set(kind, s = { near, far }); return s;
  }

  // ---- the hot springs: chimneys grown out of what the water brings up, and its smoke
  const vents = ventsBy(ground.frame).map((v) => ({ ...v, made: null }));
  function ventMade(v) {
    const M = maker(), [vx, vz] = v.at, n = v.white ? 9 : 7, tops = [], worms = []; let seed = 1; const r = () => { seed = (seed * 16807 + v.id.length * 31) % 2147483647; return seed / 2147483647; }; for (let i = 0; i < 5; i++) r();
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, d = i ? 5 + 5.5 * Math.sqrt(i) : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, y = ground.height(vx + x, vz + z), h = v.white ? (i ? 7 + 13 * r() : 48) : i ? 3 + 8 * r() : 14, w = v.white ? h * 0.13 + 1 : 0.7 + h * 0.06, at = M.at(), seg = 14, rows = Math.round(8 + h * 0.6), b = r() * 9;
      for (let j = 0; j <= rows; j++) for (let k = 0; k < seg; k++) { const u = j / rows, t = k / seg * TAU, q = w * (1 - 0.72 * u) * (1 + 0.28 * Math.sin(t * 3 + u * 7 + b) + 0.2 * Math.sin(t * 5 - u * 19 + b * 2) + 0.35 * Math.max(0, Math.sin(u * h * 0.9 + b + t))) * (j === rows ? 0.55 : 1), cx = x + Math.sin(u * 3 + b) * w * 0.4; M.dot(new THREE.Vector3(cx + Math.cos(t) * q, y - 0.6 + u * h, z + Math.sin(t) * q), new THREE.Vector3(Math.cos(t), 0.15 + 0.3 * Math.sin(u * h * 1.9 + b), Math.sin(t)).normalize(), [0, 0.5 + 0.5 * u, 0, 0]); }
      for (let j = 0; j < rows; j++) for (let k = 0; k < seg; k++) { const c = at + j * seg + k, e = at + j * seg + (k + 1) % seg; M.tri(c, c + seg, e, e, c + seg, e + seg); } if (!v.white && (i < 5)) tops.push([vx + x + Math.sin(3 + b) * w * 0.4, y + h - 0.7, vz + z]);
      if (v.worms) for (let k = 0; k < 16; k++) { const t = r() * TAU, e = w + 0.4 + 2.6 * r(), px = vx + x + Math.cos(t) * e, pz = vz + z + Math.sin(t) * e; worms.push(px, ground.height(px, pz) - 0.05, pz, 0.9 + 0.9 * r(), r() * 6, r(), 0); }
    }
    const g = M.done(), rock = add(g, shader({ side: THREE.DoubleSide, uniforms: { uPale: { value: v.white ? 1 : 0 } }, vertexShader: 'attribute vec4 aK; varying vec3 vW, vN; varying float vS; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; vS = aK.y; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW, vN; varying float vS; uniform vec3 uEye; uniform float uPale; ${SEA} ${NOISE3} void main() { float g = s3(vW * 1.3) * 0.5 + s3(vW * 4.7) * 0.3 + s3(vW * 15.0) * 0.2; vec3 a = mix(mix(vec3(0.05, 0.045, 0.045), vec3(0.34, 0.20, 0.09), smoothstep(0.5, 0.72, s3(vW * 0.9 + 4.0))), vec3(0.72, 0.70, 0.64), uPale) * (0.5 + 0.9 * g) * vS; vec3 n = normalize(vN + (vec3(s3(vW * 6.0), s3(vW * 6.0 + 9.0), s3(vW * 6.0 + 21.0)) - 0.5) * 0.9); gl_FragColor = vec4(seaFar(seaLit(vW, n, a), vW, uEye), 1.0);\n${END}\n}` })); rock.position.set(vx, 0, vz);
    if (tops.length) {
      const N = lite ? 20 : 36, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(N * tops.length * 4); tops.forEach((t, i) => { for (let k = 0; k < N; k++) a.set([...t, (k + 0.37 * i) / N], 4 * (i * N + k)); }); q.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); q.instanceCount = N * tops.length;
      const smoke = add(q, shader({ transparent: true, depthWrite: false, vertexShader: `attribute vec4 iA; varying vec2 vP; varying vec3 vW; varying float vU; ${SEA} void main() { float u = fract(iA.w + uSeaT * 0.045), a = iA.w * 91.0; vP = position.xy; vU = u; vec3 w = iA.xyz + vec3(sin(a + u * 5.0) * u * 2.6 + u * u * 5.0, pow(u, 0.75) * 27.0, cos(a * 1.7 + u * 4.0) * u * 2.6); float r = 0.32 + 3.4 * u, t = a + u * 3.0; vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * position.xy * r; w += vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * q.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * q.y; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
        fragmentShader: `varying vec2 vP; varying vec3 vW; varying float vU; uniform vec3 uEye; ${SEA} ${NOISE3} void main() { float r = length(vP), a = smoothstep(1.0, 0.1, r) * (0.45 + 0.8 * s3(vec3(vP * 2.4, vU * 9.0))) * 0.62 * pow(1.0 - vU, 1.3) * smoothstep(0.0, 0.03, vU); if (a < 0.004) discard; vec3 c = seaLit(vW, vec3(vP * 0.7, 0.7), vec3(0.075, 0.07, 0.068)); gl_FragColor = vec4(seaFar(c, vW, uEye), a);\n${END}\n}` }), 3); smoke.position.set(0, 0, 0);
    }
    v.worm = worms; v.made = rock; laid = '';
  }

  // the pieces near, worked out one or two a frame and kept; the lists the card draws from are made of them again as one moves
  const pieces = new Map(); let laid = '', due = [];
  function lay(p) {
    const ci = Math.floor(p.x / PIECE), cj = Math.floor(p.z / PIECE), n = Math.ceil(REACH / PIECE), key = `${Math.round(p.x / 3)},${Math.round(p.z / 3)},${ground.version}`; if (key === laid && !due.length) return;
    if (ground.version !== lay.v) { lay.v = ground.version; if (ground.waiting() < 3) pieces.clear(); } due = []; for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const k = `${i},${j}`; if (!pieces.has(k)) due.push([Math.hypot((i + 0.5) * PIECE - p.x, (j + 0.5) * PIECE - p.z), i, j, k]); } due.sort((a, b) => a[0] - b[0]); const t = performance.now(); let made = 0;
    while (due.length && (performance.now() - t < 3 || !made)) { const [, i, j, k] = due.shift(); pieces.set(k, pieceOf(ground, i, j, STEP)); made++; } if (pieces.size > 220) for (const k of pieces.keys()) { const [i, j] = k.split(','); if (Math.abs(i - ci) > n + 2 || Math.abs(j - cj) > n + 2) pieces.delete(k); }
    if (key === laid && !made) return; laid = key; const count = {}, put = (kind, L) => { const s = standOf(kind), c = count[kind] ||= [0, 0]; for (let o = 0; o < L.length; o += 7) { const dx = L[o] - p.x, dz = L[o + 2] - p.z, dy = Math.max(0, Math.abs(L[o + 1] - p.y) - L[o + 6]), d = dx * dx + dz * dz; if (d > (REACH + 3) ** 2 || dy > REACH) continue; const w = d + dy * dy < NEAR * NEAR ? 0 : 1, T = w ? s.far : s.near; if (c[w] >= T.most) continue; const q = 4 * c[w]++; T.a.array[q] = L[o]; T.a.array[q + 1] = L[o + 1]; T.a.array[q + 2] = L[o + 2]; T.a.array[q + 3] = L[o + 3]; T.b.array[q] = L[o + 4]; T.b.array[q + 1] = L[o + 5]; T.b.array[q + 2] = L[o + 6]; } };
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) { const P = pieces.get(`${i},${j}`); if (P) for (const k in P) put(k, P[k]); } for (const v of vents) if (v.worm?.length) put('worm', v.worm);
    for (const [k, s] of stands) [s.near, s.far].forEach((T, w) => { T.g.instanceCount = count[k]?.[w] || 0; if (T.g.instanceCount) for (const a of [T.a, T.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * T.g.instanceCount); a.needsUpdate = true; } });
  }

  // ---- who passes
  const swimV = (f) => `attribute vec4 aK, iA, iB; varying vec3 vW, vN, vL; varying vec2 vS; ${SEA}
    void main() { vec3 q = position, n = normal; float t = 0.5 - q.z, ph = iB.z;
      ${f.shape === 'jelly' ? 'float b = sin(ph) * 0.5 + 0.5; b *= b; q.xz *= 1.0 + 0.22 * (b - 0.4) * min(aK.x, 1.0); q.y += 0.06 * b * (1.0 - min(aK.x, 1.0)); if (aK.x > 1.05) q.xz += vec2(sin(ph * 0.5 + q.y * 4.0), cos(ph * 0.4 + q.y * 3.0)) * 0.07 * (aK.x - 1.0);'
      : f.shape === 'turtle' ? 'q.y += sin(ph) * 0.28 * aK.x; q.z -= cos(ph) * 0.10 * aK.x;'
      : ['dolphin', 'whale', 'sperm'].includes(f.shape) ? 'q.y += (0.012 + 0.075 * t * t) * sin(ph - t * 3.2);' : `q.x += (0.012 + ${f.shape === 'shark' ? '0.085' : '0.07'} * t * t) * sin(ph - t * ${f.shape === 'shark' ? '4.2' : '5.0'});`}
      float cp = cos(iB.y), sp = sin(iB.y), c = cos(iB.x), s = sin(iB.x); q = vec3(q.x, cp * q.y + sp * q.z, cp * q.z - sp * q.y); n = vec3(n.x, cp * n.y + sp * n.z, cp * n.z - sp * n.y); q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
      vW = iA.xyz + q * iA.w; vN = n; vL = position; vS = vec2(aK.y, aK.z); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
  const swimF = (f) => `varying vec3 vW, vN, vL; varying vec2 vS; uniform vec3 uEye, uHue[3], uGlow; ${SEA} ${NOISE3}
    void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float y = normalize(vN).y; vec3 a = mix(uHue[1], uHue[0], smoothstep(0.1, 0.75, y)); a = mix(a, uHue[2], smoothstep(-0.15, -0.8, y)) * vS.x; vec3 v = normalize(uEye - vW); float shine = 0.0;
      ${f.shape === 'fish' ? `float e = length((vL.yz - vec2(${(f.tall * 0.07).toFixed(3)}, 0.385)) * vec2(1.0, 1.0)); a *= mix(0.05, 1.0, smoothstep(0.012, 0.017, e)); a *= 0.86 + 0.28 * step(0.5, fract(vL.z * 34.0 + step(0.5, fract(vL.y * 40.0)) * 0.5)); shine = 0.35;` : f.shape === 'turtle' ? 'vec2 g = abs(fract(vL.xz * vec2(5.0, 4.2)) - 0.5); a *= 0.7 + 0.6 * smoothstep(0.5, 0.36, max(g.x, g.y));' : f.shape === 'sperm' || f.shape === 'whale' ? 'a *= 0.7 + 0.6 * s3(vL * vec3(30.0, 30.0, 9.0));' : ''}
      ${f.shape === 'jelly' ? 'float rim = pow(1.0 - abs(dot(n, v)), 1.6);' : ''} vec3 c = seaLit(vW, n, a); vec3 h = normalize(v + normalize(uLamp.xyz - vW)); c += seaLit(vW, h, vec3(1.0)) * pow(max(dot(n, h), 0.0), 26.0) * shine; ${f.shape === 'jelly' ? 'c *= 0.35 + 1.3 * rim;' : ''}
      ${f.glow ? `c += uGlow * vS.y * (0.65 + 0.35 * sin(uSeaT * 1.3 + vL.y * 14.0 + vW.x)) * ${f.shape === 'angler' ? '2.6' : '0.9'};` : ''} gl_FragColor = vec4(seaFar(c, vW, uEye), ${f.shape === 'jelly' ? '0.25 + 0.6 * rim' : '1.0'});\n${END}\n}`;
  const kinds = new Map(), shoals = new Map(); let squares = '';
  function kindOf(who) { let k = kinds.get(who); if (k) return k; const f = FOLK[who], most = Math.min(700, f.n[1] * 14), T = inst(swimmer(f.shape, f.tall, f.glow), most), soft = f.shape === 'jelly'; T.o = add(T.g, shader({ side: THREE.DoubleSide, transparent: soft, depthWrite: !soft, uniforms: { uHue: { value: f.hue.map((h) => new THREE.Color(...h)) }, uGlow: { value: new THREE.Color(...(f.glow || [0, 0, 0])) } }, vertexShader: swimV(f), fragmentShader: swimF(f) }), soft ? 2 : 0); kinds.set(who, k = T); return k; }
  const rand = (s, k) => { const v = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  function gather(p) {
    const ci = Math.floor(p.x / WIDE), cj = Math.floor(p.z / WIDE), key = `${ci},${cj},${Math.floor(-p.y / 60)},${ground.version}`; if (key === squares) return; squares = key; const now = new Set();
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const s of shoalsOf(ground, i, j, -p.y)) { now.add(s.id); if (shoals.has(s.id)) continue; const f = FOLK[s.who], n = lite ? Math.ceil(s.n * 0.6) : s.n, one = []; for (let k = 0; k < n; k++) { const a = rand(s.seed, k) * TAU, r = Math.cbrt(rand(s.seed, k + 500)), u = rand(s.seed, k + 900) * 2 - 1, c = Math.sqrt(1 - u * u); one.push({ x: Math.cos(a) * c * r, y: u * r, z: Math.sin(a) * c * r, a: rand(s.seed, k + 1300) * TAU, size: f.long * (0.75 + 0.4 * rand(s.seed, k + 1700)), beat: 0, fx: 0, fy: 0, fz: 0 }); }
      shoals.set(s.id, { ...s, f, one, R: Math.max(4, f.wide * 1.6, f.v * 7), a: s.seed, turn: s.seed % 1 < 0.5 ? 1 : -1, floor: null, cy: null, tick: 0 }); }
    for (const [id, s] of shoals) if (!now.has(id) && Math.hypot(s.x - p.x, s.z - p.z) > WIDE * 1.8) shoals.delete(id); else if (!now.has(id) && s.d !== null && Math.abs(s.d + p.y) > 130) shoals.delete(id);
  }
  function swim(dt, t, p, body) {
    const count = {};
    for (const s of shoals.values()) {
      const f = s.f, T = kindOf(s.who), ball = s.who === 'sardine', w = f.v / s.R * s.turn; s.a += w * dt; const cx = s.x + Math.cos(s.a) * s.R, cz = s.z + Math.sin(s.a) * s.R, vx = -Math.sin(s.a) * s.turn, vz = Math.cos(s.a) * s.turn;
      if (s.tick-- <= 0) { s.tick = 12; const h = Math.max(ground.height(cx, cz), ground.height(cx + vx * 3, cz + vz * 3)), top = -0.35 - f.long * f.tall; s.floor = h; const want = s.over !== null ? h + s.over : Math.max(-s.d, h + f.long * 0.5 + 1.2); s.ty = Math.min(top, want); if (s.over !== null && h > -1.2) s.ty = top; }
      s.cy = s.cy === null ? s.ty : s.cy + (s.ty - s.cy) * Math.min(1, dt * 0.7); if ((cx - p.x) ** 2 + (cz - p.z) ** 2 + (s.cy - p.y) ** 2 > (R + f.wide) ** 2) continue; const lead = Math.atan2(vx, vz);
      for (const q of s.one) {
        let n = count[s.who] || 0; if (n >= T.most) break; let x, y, z, yaw = lead;
        if (ball) { const a = q.a + t * (0.55 + 0.25 * q.y) * s.turn, r = (0.5 + 0.5 * Math.hypot(q.x, q.z)) * f.wide * Math.sqrt(Math.max(0.1, 1 - q.y * q.y * 0.8)); x = cx + Math.cos(a) * r; z = cz + Math.sin(a) * r; y = s.cy + q.y * f.wide * 0.8; yaw = Math.atan2(-Math.sin(a) * s.turn, Math.cos(a) * s.turn); }
        else { const wob = f.shape === 'fish' ? 0.28 : 0.12, l = s.one.length > 1 ? 1 : 0; x = cx + (q.x + wob * Math.sin(t * 0.5 + q.a)) * f.wide * l; z = cz + (q.z + wob * Math.cos(t * 0.43 + q.a * 2)) * f.wide * l; y = s.cy + (q.y * 0.4 + 0.1 * Math.sin(t * 0.6 + q.a)) * Math.min(f.wide, s.over !== null ? s.over * 0.9 : 1e3) * l; yaw = lead + 0.45 * Math.cos(t * 0.5 + q.a) * (f.long < 1 ? 1 : 0.2); }
        // from somebody who comes near, the small ones go aside, and come back
        let ex = 0, ey = 0, ez = 0; if (f.long < 2 && body) { const dx = x - body[0], dy = y - body[1] - 0.8, dz = z - body[2], d = Math.hypot(dx, dy, dz) || 1, near = 1.3 + 4 * f.long; if (d < near) { const k = (near - d) / d * 1.1; ex = dx * k; ey = dy * k * 0.4; ez = dz * k; } } const k = Math.min(1, dt * (Math.abs(ex) + Math.abs(ez) > Math.abs(q.fx) + Math.abs(q.fz) ? 7 : 0.8)); q.fx += (ex - q.fx) * k; q.fy += (ey - q.fy) * k; q.fz += (ez - q.fz) * k; x += q.fx; y = Math.min(-0.25, y + q.fy); z += q.fz;
        q.beat += dt * (f.shape === 'jelly' ? 1.5 : f.shape === 'turtle' ? 1.7 : f.shape === 'whale' || f.shape === 'sperm' ? 0.8 : Math.min(16, 3 + 5.5 * f.v / Math.sqrt(f.long)) * (1 + Math.min(1.5, Math.abs(q.fx) + Math.abs(q.fz)))); const o = 4 * n; T.a.array[o] = x; T.a.array[o + 1] = y; T.a.array[o + 2] = z; T.a.array[o + 3] = q.size; T.b.array[o] = yaw; T.b.array[o + 1] = 0.12 * Math.sin(t * 0.4 + q.a) * (f.shape === 'jelly' ? 1 : 0.6); T.b.array[o + 2] = q.beat + q.a; count[s.who] = n + 1;
      }
    }
    for (const [who, T] of kinds) { T.g.instanceCount = count[who] || 0; T.o.visible = T.g.instanceCount > 0; if (T.o.visible) for (const a of [T.a, T.b]) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * T.g.instanceCount); a.needsUpdate = true; } }
  }

  // ---- what drifts: the snow that falls in the sea, of all that lived above; and in the dark, sparks that are alive
  const dots = (n, box, seed, body) => { const p = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) p[i] = rand(seed, i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(p, 4)); geos.push(g); const m = shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 1 }, uDark: { value: 0 } }, vertexShader: `attribute vec4 aP; varying vec3 vC; uniform vec3 uEye; uniform float uPx, uDark; ${SEA} void main() { vec3 b = aP.xyz * ${box.toFixed(1)} + vec3(sin(uSeaT * 0.1 + aP.w * 40.0) * 0.6, -uSeaT * (0.03 + 0.05 * aP.w), cos(uSeaT * 0.08 + aP.w * 60.0) * 0.6), w = mod(b - uEye, ${box.toFixed(1)}) - ${(box / 2).toFixed(1)} + uEye; float r = length(w - uEye); vec4 q = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * q; ${body} if (w.y > -0.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * exp(-r * r * 3.0) * smoothstep(1.0, 0.7, r), 1.0);\n${END}\n}` }); mats.push(m); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; o.userData.earth = true; group.add(o); return m.uniforms; };
  const snow = dots(lite ? 350 : 1100, 22, 3, `float d = max(-w.y, 0.0); vC = (exp(-d * vec3(0.13, 0.026, 0.0125)) * uSeaDay * 0.10 + vec3(0.9, 0.95, 1.0) * uLamp.w * 0.16 / (1.0 + r * r * 0.07)) * smoothstep(11.0, 7.0, r) * smoothstep(0.35, 0.9, r); gl_PointSize = uPx * clamp((0.6 + 1.6 * aP.w) * 7.0 / r, 1.0, 9.0);`), sparks = dots(lite ? 90 : 260, 64, 8, `float s = 0.5 + 0.5 * sin(uSeaT * (0.35 + 0.5 * aP.w) + aP.x * 60.0); vC = mix(vec3(0.10, 0.45, 1.0), vec3(0.15, 0.95, 0.75), step(0.72, aP.w)) * pow(s, 5.0) * uDark * exp(-r / 22.0) * smoothstep(1.0, 3.0, r) * 1.5; gl_PointSize = uPx * clamp(26.0 / r, 1.5, 9.0);`);

  let warm = 20, clear = 40, spotT = 0, light = [0, 0, 0];
  return {
    vents, get clear() { return clear; }, get light() { return light; }, set on(v) { group.visible = v; }, get on() { return group.visible; },
    /** a frame under the sea: day: how bright it is above; sun: the way to it; body: whose feet are where; lamp: 0..1 */
    frame({ camera, dt, t, day, sun, body, px = 1, lamp = 1 }) {
      const p = camera.position, d = Math.max(0, -p.y); if (t > spotT) { spotT = t + 2; ground.frame.from(p.x, p.z, ll); warm = seaWarm(ll[0], ll[1]); clear = clearAt(ll[0], ll[1]); for (const v of vents) if (!v.made && Math.hypot(v.at[0] - p.x, v.at[1] - p.z) < 700 && ground.waiting() < 2) ventMade(v); }
      light = lightAt(d).map((x) => x * day); const k = Math.max(0, Math.min(1, (warm - 8) / 13)); S.uSeaT.value = t % 5000; S.uClear.value = clear * (0.55 + 0.45 * Math.max(0, 1 - d / 700)); S.uSeaDay.value.setScalar(day * 2.1);
      const h = Math.hypot(sun.x, sun.z) / 1.333, y = Math.sqrt(1 - h * h); S.uSeaSun.value.set(sun.x / 1.333, y, sun.z / 1.333); S.uWater.value.setRGB((0.03 - 0.018 * k) * light[0], (0.17 + 0.03 * k) * light[1], (0.13 + 0.17 * k) * light[2]); const on = lamp * Math.min(1, Math.max(0, 1.05 - 1.5 * light[2] / 1.0)); S.uWater.value.r += 0.0012 * on; S.uWater.value.g += 0.003 * on; S.uWater.value.b += 0.0042 * on;
      const f = body || [p.x, p.y, p.z]; S.uLamp.value.set(f[0] + (p.x - f[0]) * 0.35, f[1] + 1.7 + (p.y - f[1] - 1.7) * 0.35, f[2] + (p.z - f[2]) * 0.35, 3.2 * on);
      own.uEye.value.copy(p); all.position.copy(p); face.position.set(p.x, 0, p.z); face.visible = d < 110; snow.uPx.value = sparks.uPx.value = px; sparks.uDark.value = Math.max(0, Math.min(1, (d - 140) / 300));
      lay(p); gather(p); swim(dt, t, p, body); return on;
    },
    /** what of it can be heard (deep.js) */
    heard() { const near = {}, p = own.uEye.value; for (const s of shoals.values()) if (['whale', 'sperm', 'dolphin'].includes(s.who)) near[s.who] = Math.min(near[s.who] ?? 1e9, Math.hypot(s.x - p.x, (s.cy ?? p.y) - p.y, s.z - p.z)); let n = 0; for (const k of ['stag', 'table', 'brain']) n += stands.get(k)?.near.g.instanceCount || 0; return { near, reef: Math.min(1, n / 160) }; },
    read: () => ({ warm: Math.round(warm * 10) / 10, clear: Math.round(clear), pieces: pieces.size, due: due.length, stands: Object.fromEntries([...stands].map(([k, s]) => [k, [s.near.g.instanceCount, s.far.g.instanceCount]])), folk: Object.fromEntries([...kinds].filter(([, T]) => T.g.instanceCount).map(([k, T]) => [k, T.g.instanceCount])), vents: vents.filter((v) => v.made).map((v) => v.id) }),
    dispose() { scene.remove(group); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
}
export { KINDS, lump };
