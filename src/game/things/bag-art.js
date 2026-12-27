// bag-art.js — HOW A BAG OF WARM AIR LOOKS (hot-air.js): cloth sewn in gores, open below, so that whoever rides sees up into it; a lantern's
// paper on its hoops. The flame under it is seen through it, most where it is nearest. Drawn by functions, one mesh and a flame each.
import * as THREE from 'three';

const DYES = [[0.86, 0.79, 0.64], [0.56, 0.16, 0.11], [0.78, 0.5, 0.16]], PAPER = [0.93, 0.85, 0.7], MOUTH = 0.3, FOOT = -0.92, TURN = -0.42;
/** how wide it is at a height, both in its radii: a ball above, drawn in to its mouth below */
export const wide = (y) => { if (y >= TURN) return Math.sqrt(Math.max(0, 1 - y * y)); const w = Math.sqrt(1 - TURN * TURN), t = Math.min(1, (TURN - y) / (TURN - FOOT)), a = TURN / w * (TURN - FOOT), b = -0.75, q = t * t, k = q * t; return (2 * k - 3 * q + 1) * w + (k - 2 * q + t) * a + (3 * q - 2 * k) * MOUTH + (k - q) * b; };      // (as steep where it leaves the ball as the ball is there)

export function createBag(r, seed = 0, lite = false) {
  const paper = r <= 1, gores = paper ? 8 : 20, per = lite ? 2 : 4, N = gores * (per + 1), M = lite ? 14 : 26, p = [], c = [], low = [], idx = [];
  for (let j = 0; j <= M; j++) { const a = j / M, y = Math.cos(a * Math.acos(FOOT)), w = wide(y); for (let i = 0; i < N; i++) {
    const g = Math.floor(i / (per + 1)), f = (i % (per + 1)) / per, u = (g + f) / gores * Math.PI * 2, puff = 1 + (paper ? 0.012 : 0.03) * Math.sin(f * Math.PI) * Math.min(1, w * 1.6); p.push(Math.cos(u) * w * puff * r, y * r, Math.sin(u) * w * puff * r);
    const d = paper ? PAPER : DYES[a > 0.86 ? 1 : (g + seed) % 4 === 0 ? 1 : (g + seed) % 2 ? 0 : 2], seam = f === 0 || f === 1 ? 0.72 : 1; c.push(d[0] * seam, d[1] * seam, d[2] * seam); low.push((1 - y) / (1 - FOOT)); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { if (i % (per + 1) === per) continue; const a = j * N + i, b = a + N; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setAttribute('aLow', new THREE.Float32BufferAttribute(low, 1)); geo.setIndex(idx); geo.computeVertexNormals(); { const n = geo.attributes.normal; for (let j = 0; j <= M; j++) for (let g = 0; g < gores; g++) { const a = j * N + g * (per + 1) + per, b = j * N + (g + 1) % gores * (per + 1), v = [0, 1, 2].map((k) => n.array[a * 3 + k] + n.array[b * 3 + k]), l = Math.hypot(...v) || 1; for (const e of [a, b]) n.setXYZ(e, v[0] / l, v[1] / l, v[2] / l); } }      // (lit as one cloth across its seams)
  const glow = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => { s.uniforms.uGlow = glow; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLow; varying float vLow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLow = aLow;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLow; uniform float uGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.56, 0.22) * uGlow * (0.1 + 0.9 * vLow * vLow * vLow);'); };
  const bag = new THREE.Mesh(geo, mat); bag.castShadow = !lite; bag.receiveShadow = false; bag.matrixAutoUpdate = false;
  const tall = paper ? 0.16 : 1.5, fg = new THREE.LatheGeometry([[0.02, 0], [0.07, 0.04], [0.105, 0.11], [0.118, 0.2], [0.11, 0.32], [0.09, 0.46], [0.064, 0.62], [0.036, 0.8], [0.013, 0.94], [0, 1]].map(([a, b]) => new THREE.Vector2(a * tall, b * tall)), 20), fire = new THREE.Mesh((fg.setAttribute('color', new THREE.Float32BufferAttribute([...fg.attributes.position.array].flatMap((_, i, a) => (i % 3 ? [] : [a[i + 1] / tall])).flatMap((y) => { const e = Math.min(1, (1 - y) * 1.3); return [1, 0.36 + 0.5 * e * e, 0.06 + 0.4 * e * e * e]; }), 3)), fg), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); fire.matrixAutoUpdate = false; fire.visible = false; fire.castShadow = false;
  for (const m of [bag, fire]) { m.userData.steps = [Infinity]; m.userData.bag = true; } let k = 0;
  return { meshes: [bag, fire], update(at, burns, dt, t) {
    k += ((burns ? 1 : 0) - k) * Math.min(1, dt * 7); const f = 0.88 + 0.08 * Math.sin(t * 17 + seed) + 0.05 * Math.sin(t * 29); glow.value = k * f * (paper ? 1.5 : 0.9);
    bag.matrix.makeTranslation(...at); fire.visible = k > 0.03; if (fire.visible) fire.matrix.makeScale(k, k * f, k).setPosition(at[0], at[1] + FOOT * r - (paper ? 0 : 0.5), at[2]);
  }, dispose() { mat.dispose(); fire.material.dispose(); } };
}
