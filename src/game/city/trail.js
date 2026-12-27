// trail.js — THE LIGHTS LEFT ON THE GROUND by whoever leads somebody (lead.js), so that nobody loses the way: one at every other step, going
// out one by one. Three.js's plainest material, for the picture not to wait on a new one.
import * as THREE from 'three';
export function createTrail({ root, lite, colour = 0xffd27a }) {
  const N = lite ? 12 : 20, LAST = 22, g = new THREE.SphereGeometry(0.058, 8, 5), m = new THREE.MeshBasicMaterial({ color: colour }), o = new THREE.InstancedMesh(g, m, N), M = new THREE.Matrix4(), l = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, t: 99 })); let at = 0, was = null; o.frustumCulled = false; for (let i = 0; i < N; i++) o.setMatrixAt(i, M.makeScale(1e-4, 1e-4, 1e-4)); root.add(o);
  let first = 30; // it is drawn too small to see while the city comes in, for the first light not to hold a picture up
  return {
    /** where they are now, on the ground */
    add(x, y, z) { if (was && Math.hypot(x - was[0], z - was[1]) < 1.5) return; was = [x, z]; Object.assign(l[at], { x, y: y + 0.05, z, t: 0 }); at = (at + 1) % N; o.visible = true; },
    step(dt) { if (!o.visible) return; let some = false; l.forEach((q, i) => { q.t += dt; const k = q.t > LAST ? 0 : Math.min(1, q.t * 3) * Math.min(1, (LAST - q.t) / 6); if (k > 0) some = true; o.setMatrixAt(i, M.makeScale(k || 1e-4, (k || 1e-4) * 0.45, k || 1e-4).setPosition(q.x, q.y, q.z)); }); o.instanceMatrix.needsUpdate = true; if (first > 0) first--; else if (!some) { o.visible = false; was = null; } },
    dispose() { root.remove(o); g.dispose(); m.dispose(); o.dispose(); },
  };
}
