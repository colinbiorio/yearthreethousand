// foot-art.js — WHAT GROWS AT THE FOOT OF WHAT STANDS (age.js): grass and a few small flowers along a wall that has been there a while, thicker as it
// ages, none where it was brushed, none on sand, rock or water. One instanced mesh for all of it. It is seen, and nothing is held up or hidden by it.
import * as THREE from 'three';
import { daysOf, shows } from './age.js';

const rnd = (s) => { const x = Math.sin(s * 91.7 + 4.3) * 24634.6345; return x - Math.floor(x); }, MOST = 700, NEAR = 45;
function tuft() {
  const p = [], c = [], idx = []; for (let i = 0; i < 9; i++) {
    const a = rnd(i) * 6.283, r = rnd(i + 20) * 0.05, h = 0.1 + rnd(i + 40) * 0.13, lean = 0.02 + rnd(i + 60) * 0.07, w = 0.006, x = Math.cos(a) * r, z = Math.sin(a) * r, k = p.length / 3, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
    p.push(x - sx, -0.02, z - sz, x + sx, -0.02, z + sz, x + Math.cos(a) * lean * 0.4 - sx * 0.7, h * 0.6, z + Math.sin(a) * lean * 0.4 - sz * 0.7, x + Math.cos(a) * lean * 0.4 + sx * 0.7, h * 0.6, z + Math.sin(a) * lean * 0.4 + sz * 0.7, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean);
    for (const g of [0.35, 0.35, 0.8, 0.8, 1.1]) c.push(0.27 * g, 0.4 * g, 0.1 * g); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4);
    if (i % 4 === 0) { const q = p.length / 3, X = x + Math.cos(a) * lean, Z = z + Math.sin(a) * lean; p.push(X, h + 0.012, Z); c.push(0.75, 0.55, 0.08); for (let j = 0; j < 6; j++) { p.push(X + Math.cos(j * 1.047) * 0.013, h + 0.008, Z + Math.sin(j * 1.047) * 0.013); c.push(0.85, 0.82, 0.74); idx.push(q, q + 1 + (j + 1) % 6, q + 1 + j); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}
/** where it grows, for one thing: [{ x, z, y, s, a }]. `soil(x, z)` whether anything grows there. The same every time it is asked */
export function footOf(T, t, floor, soil, now = Date.now()) {
  const out = [], P = T.physics; for (const b of T.bodies(t)) { if (!b.asleep) continue; b.parts.forEach((x, i) => {
    const o = b.at[i], old = shows(daysOf(t, x.i, now)); if (old < 0.3 || o.hull.ball || !o.v.length || o.lo - floor(o.p[0], o.p[2]) > 0.12) return;
    const low = o.v.filter((v) => v[1] < o.lo + 0.25), c = [0, 2].map((k) => low.reduce((s, v) => s + v[k], 0) / low.length), ring = low.map((v) => [v[0], v[2], Math.atan2(v[2] - c[1], v[0] - c[0])]).sort((p, q) => p[2] - q[2]);
    ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.min(60, Math.floor(l / 0.11)); for (let j = 0; j < n; j++) {
      const s = x.i * 131 + k * 17 + j * 3.1; if (rnd(s) > (old - 0.25) * 0.95) continue; const f = (j + rnd(s + 1)) / n, mx = p[0] + (q[0] - p[0]) * f, mz = p[1] + (q[1] - p[1]) * f, away = Math.hypot(mx - c[0], mz - c[1]) || 1, off = 0.02 + rnd(s + 2) * 0.09, X = mx + (mx - c[0]) / away * off, Z = mz + (mz - c[1]) / away * off, Y = floor(X, Z); if (!soil(X, Z) || (P.sea ?? -1e9) > Y) continue;
      if (P.bodies.some((g) => Math.hypot(g.p[0] - X, g.p[2] - Z) < g.r && g.at.some((e) => e.lo < Y + 0.1 && e.hi > Y + 0.02 && !e.hull.ball && e.n.every((m, w) => m[0] * X + m[1] * (Y + 0.04) + m[2] * Z < e.at[w])))) continue;
      out.push({ x: X, y: Y, z: Z, s: (0.45 + 0.75 * rnd(s + 3)) * (0.5 + 0.7 * old), a: rnd(s + 4) * 6.283 }); } });
  }); } return out;
}
export function createFootArt(scene) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, envMapIntensity: 0.6 }), mesh = new THREE.InstancedMesh(tuft(), mat, MOST), grown = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), s = new THREE.Vector3(); mesh.count = 0; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh); let i = 0, wait = 0, key = '';
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.0;'); };          // (both sides of a blade are lit from above, as the ground is)
  return {
    /** one thing a call at most, and only when something changed */
    update(T, floor, soil, eye, dt) {
      if ((wait -= dt) > 0) return; wait = 0.12; const list = T.list, t = list[i++ % Math.max(1, list.length)], hour = Math.floor(Date.now() / 36e5), ids = new Set(list.map((x) => x.id)); for (const id of grown.keys()) if (!ids.has(id)) grown.delete(id);
      if (t) { const k = `${T.physics.stamp}|${t.aged || 0}|${hour}|${T.bodies(t).every((b) => b.asleep)}`; if (grown.get(t.id)?.k !== k) grown.set(t.id, { k, at: footOf(T, t, floor, soil) }); }
      const all = [...grown.values()], now = all.map((g) => g.k + g.at.length).join() + Math.round(eye.x / 8) + ',' + Math.round(eye.z / 8); if (now === key) return; key = now; let n = 0;
      for (const g of all) for (const p of g.at) { if (n >= MOST) break; if (Math.hypot(p.x - eye.x, p.z - eye.z) > NEAR) continue; mesh.setMatrixAt(n++, m.compose(at.set(p.x, p.y, p.z), q.setFromAxisAngle(up, p.a), s.setScalar(p.s))); } mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    },
    get count() { return mesh.count; },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
