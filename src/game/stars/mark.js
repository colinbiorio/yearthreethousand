// mark.js: THE RING LEFT ON THE GROUND. Where a country of another world was first lit a thin ring of gold lies on the ground, and a
// faint light stands over it that can be seen from some way off, so that whoever comes later finds the place and not only the date.
// It lies in the middle of the country (every country has one), for everyone the same. It says the day, never who.
import * as THREE from 'three';
import { dayWords } from './dawn.mjs';

export function createMark(scene, { ground, sea = false, bend = 0 }) {
  const N = 72, R = 2.4, W = 0.07, p = [], a = [], ix = [], h = (x, z) => Math.max(sea ? 0 : -1e9, ground.height(x, z)), base = h(0, 0), GLOW = 1.1;
  // laid over the ground it is on: inner glow, the ring, outer glow
  for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2; for (const [r, k] of [[R - GLOW, 0], [R - W, 0.22], [R - W, 1], [R + W, 1], [R + W, 0.22], [R + GLOW, 0]]) { const x = Math.cos(t) * r, z = Math.sin(t) * r; p.push(x, h(x, z) + 0.06, z); a.push(k); } }
  for (let i = 0; i < N; i++) for (const j of [0, 2, 4]) { const q = 6 * i + j; ix.push(q, q + 1, q + 6, q + 1, q + 7, q + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix);
  const T = 26, beam = new THREE.CylinderGeometry(R, R, T, 40, 1, true); beam.translate(0, base + T / 2 - 0.4, 0); beam.setAttribute('aK', new THREE.Float32BufferAttribute(Array.from(beam.attributes.position.array.filter((_, i) => i % 3 === 1), (y) => 1 - (y - base + 0.4) / T), 1));
  const u = { uT: { value: 0 }, uAmt: { value: 1 } }, V = `attribute float aK; varying float vK; varying vec3 vQ; void main() { vK = aK; vec4 w = modelMatrix * vec4(position, 1.0); vQ = w.xyz; w.y -= dot(w.xz - cameraPosition.xz, w.xz - cameraPosition.xz) * ${bend.toExponential(6)}; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const mat = (F) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: `varying float vK; varying vec3 vQ; uniform float uT, uAmt; void main() { float k; ${F} gl_FragColor = vec4(vec3(1.0, 0.72, 0.32) * k * uAmt, 1.0); }`, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(g, mat('k = vK * (vK > 0.5 ? 0.95 : 1.0) * (0.86 + 0.14 * sin(uT * 0.7));')), light = new THREE.Mesh(beam, mat('vec2 e = normalize(cameraPosition.xz - vQ.xz + 1e-4), c = normalize(vQ.xz + 1e-4); k = 0.2 * vK * vK * pow(abs(dot(e, c)), 2.0) * smoothstep(2.0, 14.0, distance(vQ, cameraPosition));'));          // (it breathes once in nine seconds; from within, no light stands before the eye)
  for (const m of [ring, light]) { m.frustumCulled = false; m.renderOrder = 60; m.userData.world = true; scene.add(m); }
  let said = false;
  return {
    update(t, day = 0) { u.uT.value = t % 1e4; u.uAmt.value = 0.75 + 0.6 * day; },
    /** said once, when they come to it. lit: { first, at } */
    line(q, lit) { if (said || !lit?.at || Math.hypot(q[0], q[2]) > 12 || Math.abs(q[1] - base) > 14) return ''; said = true; return lit.first ? 'your ring · whoever comes here after you will find it' : `first light · ${dayWords(lit.at)} · the ring stays, for whoever comes`; },
    dispose() { for (const m of [ring, light]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } },
  };
}
