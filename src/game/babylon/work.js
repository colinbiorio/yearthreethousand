// work.js — WHAT THE BRICKS ARE BUILDING by the landing, on the city's side of the river: an animal larger than a house, a few hundred
// bricks more in every daylight, and nobody says which it is until it is whole. How far they are is ../../bricks-work.mjs, from the date
// alone. Here it is stood up: the animal's own shape, filled with bricks course by course, from the feet up. The last hour's bricks are
// laid while you watch. Whole, it has eyes, and turns its head to whoever comes.
import * as THREE from 'three';
import { workAt } from '../../bricks-work.mjs';
import { when } from '../solar/clock.js';
import { KINDS, beast } from '../zhou/beasts.js';
import { brickLook } from './libittu.js';
import { dice, groundAt, riverAt, xz } from './plan.js';
import { putThere } from './town.js';

const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (v) => v - PI * 2 * Math.round(v / (PI * 2)), smooth = (k) => k * k * (3 - 2 * k);
/** where it stands [u, v]: beside the road up from the landing */
export const SITE = [riverAt(145) + 97, 170], HIGH = 6.4;          // (HIGH: m at the shoulder)
const PILE = 48, LATE = 26, EVERY = 3.2;          // (the bricks that wait beside it; how many of the last hour's are laid while somebody watches; how many seconds to each)
/** the animal in bricks, feet first: { cells: [{ x, y, z, head, eye, dark }], neck: [y, z], legs: [boxes under it] }. Facing +z, its feet at 0 */
export function brickAnimal(kind, lite = false) {
  const b = beast(kind, true), P = b.attributes.position, C = b.attributes.color, T = b.attributes.aPart, I = b.index, k = HIGH / b.userData.tall, w = lite ? 0.42 : 0.33, h = lite ? 0.24 : 0.19, seen = new Map(), R = dice(11), at = (i) => (I ? I.getX(i) : i), n = (I ? I.count : P.count) / 3, areas = new Float64Array(n), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(); let sum = 0, neck = [0, 0];
  for (let f = 0; f < n; f++) { A.fromBufferAttribute(P, at(3 * f)); B.fromBufferAttribute(P, at(3 * f + 1)).sub(A); D.fromBufferAttribute(P, at(3 * f + 2)).sub(A); areas[f] = sum += B.cross(D).length(); }
  const many = lite ? 50000 : 110000; let f = 0; for (let s = 0; s < many; s++) {
    const want = (s + R()) / many * sum; while (f < n - 1 && areas[f] < want) f++; const [i, j, l] = [at(3 * f), at(3 * f + 1), at(3 * f + 2)]; let p = R(), q = R(); if (p + q > 1) { p = 1 - p; q = 1 - q; } const o = 1 - p - q, x = (P.getX(i) * o + P.getX(j) * p + P.getX(l) * q) * k, y = (P.getY(i) * o + P.getY(j) * p + P.getY(l) * q) * k, z = (P.getZ(i) * o + P.getZ(j) * p + P.getZ(l) * q) * k, part = Math.round(T.getX(i)), r = C.getX(i), head = part === 5;
    if (head) neck = [T.getY(i) * k, T.getZ(i) * k]; if (y < 0) continue; const row = Math.floor(y / h), off = row % 2 ? 0.5 : 0, key = `${Math.floor(x / w + off)},${row},${Math.floor(z / w + off)},${head ? 1 : 0}`; let c = seen.get(key); if (!c) seen.set(key, c = { x: 0, z: 0, y: (row + 0.5) * h, n: 0, dark: 0, head, part }); c.x += x; c.z += z; c.n++; c.dark += Math.min(1, r);
  }
  const cells = [...seen.values()].filter((c) => c.n > 1).map((c) => ({ x: c.x / c.n, y: c.y, z: c.z / c.n, head: c.head, part: c.part, eye: false, dark: clamp(c.dark / c.n / 0.45, 0.45, 1.25), o: c.y + R() * h * 5 }));
  // its eyes, one brick each, where the animal has them: the last to be laid
  { const [hl, hh, hw] = KINDS[kind].head, [ey, ez] = b.userData.eye; for (const e of [-1, 1]) { const x = e * hw * 0.8 * k, y = (ey + hh * 0.4) * k, z = (ez + hl * 0.02) * k; let near = null, bd = 9; for (const c of cells) { if (!c.head || c.eye || c.x * e <= 0) continue; const d = Math.hypot(c.x - x, c.y - y, c.z - z); if (d < bd) { bd = d; near = c; } } if (near) { near.eye = true; near.x += e * 0.05; } } }
  cells.sort((a, c) => a.eye - c.eye || a.o - c.o); const legs = []; for (const s of [1, 2, 3, 4]) { const l = cells.filter((c) => c.part === s && c.y < 1.9); if (!l.length) continue; const xs = l.map((c) => c.x), zs = l.map((c) => c.z), x0 = Math.min(...xs) - w / 2, x1 = Math.max(...xs) + w / 2, z0 = Math.min(...zs) - w / 2, z1 = Math.max(...zs) + w / 2; legs.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, part: s, top: Math.max(...cells.filter((c) => c.part === s).map((c) => c.y)) + h / 2 }); }
  b.dispose(); return { cells, neck, legs, size: [w * 0.49, h * 0.47, w * 0.49] };
}
export function createWork({ root, S, lite, who, tell, now = when }) {
  const { geo, mat } = brickLook(S), [sx, sz] = xz(...SITE), ground = groundAt(...SITE), [rx, rz] = xz(riverAt(145), 128), yaw = Math.atan2(rx - sx, rz - sz) + 0.35, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const group = new THREE.Group(), head = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), W = new THREE.Vector3(), Z = new THREE.Vector3(), C = new THREE.Color(); group.position.set(sx, ground, sz); group.rotation.y = yaw; group.add(head); root.add(group); group.visible = false;
  let made = null, w = null, count = 0, clock = 0, ask = 0, t = 0, fly = null, told = false, look = 0, nod = 0, legs = [], owns = [];
  const far = () => Math.hypot(who.p.x - sx, who.p.z - sz), clear = () => { for (const l of legs) l.away?.(); legs = []; for (const m of made?.meshes || []) { m.parent.remove(m); m.dispose(); } for (const g of owns) g.dispose(); owns = []; made = null; fly = null; };
  function instanced(n, to) { const g = geo.clone(), own = new Float32Array(n * 2), R = dice(n + 7); for (let i = 0; i < n; i++) own[2 * i] = R(); g.setAttribute('aOwn', new THREE.InstancedBufferAttribute(own, 2)); owns.push(g); const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; to.add(m); return m; }
  // where the waiting ones lie: a low stack at its side
  const pile = (i) => { const L = i >> 3, a = i % 8; return V.set(3.7 + (a >> 2) * 0.42 + (L % 2) * 0.03, 0.1 + L * 0.2, 1.4 + (a % 4) * 0.42); };
  function make() {
    clear(); const a = brickAnimal(w.kind, lite), R = dice(w.n + 3), [hy, hz] = a.neck, size = a.size; head.position.set(0, hy, hz); head.rotation.set(0, 0, 0); const list = [a.cells.filter((c) => !c.head), a.cells.filter((c) => c.head)], meshes = [instanced(list[0].length, group), instanced(Math.max(1, list[1].length), head), instanced(PILE + 1, group)];
    list.forEach((l, j) => l.forEach((c, i) => { c.i = i; c.m = j; const k = (0.84 + 0.3 * R()) * (0.62 + 0.38 * c.dark); meshes[j].setColorAt(i, c.eye ? C.setRGB(2.2, 1.5, 0.45) : C.setRGB(0.47 * k, 0.36 * k, 0.24 * k)); if (j) { c.lx = c.x; c.ly = c.y - hy; c.lz = c.z - hz; } else { c.lx = c.x; c.ly = c.y; c.lz = c.z; } c.turn = (R() - 0.5) * 0.12; meshes[j].setMatrixAt(i, M.compose(V.set(c.lx, c.ly, c.lz), Q.setFromEuler(E.set(0, c.turn, 0)), Z.set(...size))); }));
    for (let i = 0; i <= PILE; i++) { const k = 0.84 + 0.3 * R(); meshes[2].setColorAt(i, C.setRGB(0.47 * k, 0.36 * k, 0.24 * k)); meshes[2].setMatrixAt(i, M.compose(pile(i), Q.setFromEuler(E.set(0, (R() - 0.5) * 0.1, 0)), Z.set(...size))); }
    made = { ...a, meshes, size, n: a.cells.length }; legs = a.legs.map((l) => ({ ...l, box: null })); show(0);
  }
  const aim = () => (w.whole ? made.n : Math.floor(w.laid * (made.n - made.cells.filter((c) => c.eye).length)));
  function show(n) {
    count = n; const got = [0, 0]; for (let i = 0; i < n; i++) got[made.cells[i].m]++; made.meshes[0].count = got[0]; made.meshes[1].count = got[1]; made.meshes[2].count = w.whole ? 0 : Math.min(PILE, made.n - n); made.meshes[2].instanceMatrix.needsUpdate = true;
    // its legs are in the way of whoever walks there, as high as they are
    const top = n ? made.cells[Math.min(n, made.n) - 1].y + 0.1 : 0; for (const l of legs) { const y1 = ground + Math.min(l.top, w.whole ? 99 : top); if (y1 < ground + 0.15) continue; if (l.box) { l.box.y1 = y1; continue; } l.box = { x: sx + l.x * cs + l.z * sn, z: sz - l.x * sn + l.z * cs, yaw, hx: l.hx, hz: l.hz, y0: ground - 1, y1, of: 'work' }; l.away = putThere(l.box); }
  }
  // one is taken from the stack, goes up in a curve, and is laid
  function flying(dt) {
    const m = made.meshes[2]; if (!fly) return; fly.t += dt; const c = fly.c, k = smooth(clamp(fly.t / 1.5, 0, 1)); W.copy(fly.from).lerp(V.set(c.x, c.y, c.z), k); W.y += (1.2 + c.y * 0.25) * 4 * k * (1 - k); m.count = PILE + 1; for (let i = made.n - count; i < PILE; i++) m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setMatrixAt(PILE, M.compose(W, Q.setFromEuler(E.set((1 - k) * 5, (1 - k) * 3 + c.turn, 0)), Z.set(...made.size))); m.instanceMatrix.needsUpdate = true;
    if (k >= 1) { fly = null; show(count + 1); tell({ type: 'brick', of: 'lay', at: { x: sx + c.x * cs + c.z * sn, y: ground + c.y, z: sz - c.x * sn + c.z * cs } }); }
  }
  return {
    group, get now() { return w && { ...w, count, of: made?.n || 0, look }; },
    update(dt) {
      clock += dt; const d = far(); if (d > 900) { if (made && d > 1100) { clear(); group.visible = false; w = null; } ask = 0; return; }
      if ((ask -= dt) < 0) { ask = 5; const n = workAt(now()), other = !w || w.n !== n.n; if (other || n.whole !== w.whole) told = false; w = n; if (other || !made) { make(); show(Math.max(0, aim() - (w.by ? LATE : 0))); } else if (d > 140 || (w.whole && count < made.n) || aim() - count > LATE + 4) { fly = null; show(Math.max(0, aim() - (w.by ? LATE : 0))); } }
      group.visible = true; flying(dt); if (w.by && !fly && count < aim() && d < 140 && (t -= dt) < 0) { t = EVERY; fly = { c: made.cells[count], t: 0, from: pile(Math.min(PILE - 1, made.n - count - 1)).clone() }; }
      // whole, it looks at whoever is there
      const lx = who.p.x - sx, lz = who.p.z - sz, fx = lx * cs - lz * sn, fz = lx * sn + lz * cs - (made.neck[1] || 0), near = w.whole && d < 60, to = near ? clamp(wrap(Math.atan2(fx, fz)), -0.95, 0.95) : 0, down = near ? clamp(1.1 - Math.hypot(fx, fz) / 14, 0, 0.5) : 0; look += (to - look) * (1 - Math.exp(-dt / 1.4)); nod += (down - nod) * (1 - Math.exp(-dt / 1.8)); head.rotation.set(nod, look, 0, 'YXZ');
      if (d > 90) told = false; else if (d < 40 && !told && clock > 10) { told = true; tell({ type: 'line', id: 'libittu', of: 'work', secs: 8, whole: w.whole, name: w.name, left: w.whole ? 14 - w.day + 1 : w.left }); }
    },
    dispose() { clear(); root.remove(group); geo.dispose(); mat.dispose(); },
  };
}
