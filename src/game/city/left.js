// left.js — THE MARKS OF MARKS.MJS, IN THE CITY: finds where each may lie (where somebody stood, on dry ground, clear of the others), makes the
// thing, and lets it be found. One made just now is not seen to appear: it is there once they have gone a little way off, or come again.
import * as THREE from 'three';
import { M, join, pillow } from './shelf.js';
import { PRINTS, print, shade } from './prints.js';
import { MARKS, kindOf, wordsOf } from './marks.mjs';
import { homeOfGod } from '../../word-between.mjs';

const dim = (c, k) => c.map((v) => v * k), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (r, l, k = r) => new THREE.CylinderGeometry(r, k, l, 10), Q = Math.PI / 2, few = (n, k) => Math.min(n, k);
const CLAY = [0.55, 0.33, 0.20], MUD = [0.46, 0.35, 0.22], WOOD = [0.36, 0.23, 0.13], STRAW = [0.66, 0.53, 0.26], BRONZE = [0.62, 0.40, 0.15], GREEN = [0.27, 0.36, 0.22], BLACK = [0.07, 0.05, 0.04], RED = [0.45, 0.07, 0.04], LINEN = [0.80, 0.76, 0.66], PURPLE = [0.17, 0.035, 0.085];
const feather = (x, z, turn) => [[pillow(0.046, 0.008, 0.18, 2), M(x, 0.012, z, turn), [0.05, 0.07, 0.13]], [rod(0.0022, 0.21), new THREE.Matrix4().multiplyMatrices(M(x, 0.017, z, turn), new THREE.Matrix4().makeRotationX(Q)), LINEN]];
function sherd(n, ink) { const out = [[new THREE.CylinderGeometry(0.17, 0.15, 0.022, 7), M(0, 0.016, 0, 0.3), CLAY]]; for (let i = 0; i < few(n, 20); i++) out.push([box(0.008, 0.003, 0.045), M(-0.085 + (i % 10) * 0.019, 0.028, i < 10 ? -0.04 : 0.035, ((i * 7) % 5 - 2) * 0.05), ink]); return out; }
function cup(c, shut) {
  const g = new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.06, 0.03], [0.035, 0.07], [0.05, 0.11], [0.075, 0.17], [0.12, 0.25], [0.105, 0.25], [0.06, 0.16], [0, 0.13]].map(([r, y]) => new THREE.Vector2(r, y)), 28), out = [[g, M(0, 0, 0), c]];
  for (const s of [-1, 1]) { out.push([pillow(0.05, shut ? 0.01 : 0.03, 0.02), M(s * 0.032, 0.155, -0.064), dim(c, shut ? 0.45 : 1.35)]); if (!shut) out.push([pillow(0.018, 0.018, 0.014), M(s * 0.032, 0.155, -0.074), BLACK]); } return out;
}
const brick = (x, y, z, turn = 0, k = 1) => [box(0.33, 0.085, 0.33), M(x, y + 0.0425, z, turn), dim(MUD, k)];
const loaf = (x, y, z, turn) => [[pillow(0.21, 0.09, 0.15, 3), M(x, y + 0.045, z, turn), [0.52, 0.30, 0.12]], ...[-0.05, 0, 0.05].map((d) => [box(0.008, 0.004, 0.09), new THREE.Matrix4().multiplyMatrices(M(x, y + 0.087, z, turn), M(d, 0, 0)), [0.70, 0.52, 0.30]])];
const mat = () => { const o = []; for (let i = 0; i < 9; i++) o.push([box(0.78, 0.012, 0.052), M(0, 0.008, -0.232 + i * 0.058), dim(STRAW, i % 2 ? 0.86 : 1)]); return o; };
const stalk = (x, y, z, turn, l = 0.6) => [[rod(0.005, l), new THREE.Matrix4().multiplyMatrices(M(x, y, z, turn), new THREE.Matrix4().makeRotationX(Q)), STRAW], [pillow(0.026, 0.026, 0.13, 2), new THREE.Matrix4().multiplyMatrices(M(x, y, z, turn), M(0, 0, -l / 2)), [0.60, 0.38, 0.11]]];
const THINGS = {
  feathers: (n) => { const o = []; for (let i = 0; i < few(n, 7); i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i); o.push(...feather(Math.sin(a) * r, Math.cos(a) * r, a * 1.7 + 0.5)); } return o; },
  ring: () => { const o = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; o.push(...feather(Math.sin(a) * 0.42, Math.cos(a) * 0.42, a + Q + ((i * 5) % 3 - 1) * 0.12)); } return o; },
  sherd: (n) => sherd(n, BLACK), tally: (n) => sherd(n, RED),
  stones: (n) => { const o = []; for (let i = 0; i < 2 + few(n, 5); i++) { const s = 0.13 + ((i * 5) % 4) * 0.022; o.push([pillow(s * 1.25, s * 0.6, s, 2.4), M((i - 2) * 0.21, s * 0.28, ((i * 3) % 3 - 1) * 0.02, i * 1.3), dim([0.17, 0.18, 0.19], 0.8 + ((i * 7) % 4) * 0.12)]); } return o; },
  arrow: () => [[rod(0.006, 0.78), M(0, 0.014, 0, 0, Q), STRAW], [new THREE.ConeGeometry(0.016, 0.06, 6), M(-0.42, 0.016, 0, 0, Q), BRONZE], ...[0, 2.09, 4.19].map((a) => [box(0.13, 0.03, 0.002), new THREE.Matrix4().multiplyMatrices(M(0.31, 0.02, 0), new THREE.Matrix4().makeRotationX(a).multiply(M(0, 0.017, 0))), LINEN])],
  loaves: (n) => [...mat(), ...[[-0.2, 0, 0.02], [0.05, -0.08, 0.5], [0.08, 0.12, -0.4], [0.28, 0, 1.2]].slice(0, few(n, 4)).flatMap(([x, z, t]) => loaf(x, 0.014, z, t))],
  linen: () => [0, 1, 2, 3].map((i) => [pillow(0.42 - i * 0.012, 0.028, 0.30 - i * 0.01, 7), M(i * 0.004, 0.014 + i * 0.023, 0, i * 0.02), dim(LINEN, 1 - (i % 2) * 0.08)]),
  cloth: () => [...[0, 1, 2].map((i) => [pillow(0.34 - i * 0.02, 0.03, 0.17, 7), M(0, 0.015 + i * 0.024, 0, i * 0.05), dim(PURPLE, 1 + i * 0.12)]), [pillow(0.13, 0.014, 0.30, 7), M(0.09, 0.008, 0.2, 0.2), PURPLE], [box(0.125, 0.004, 0.012), M(0.117, 0.017, 0.33, 0.2), [0.72, 0.52, 0.18]]],
  shells: () => { const o = []; for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 0.055 * Math.sqrt(i), s = 0.045 + ((i * 7) % 5) * 0.009; o.push([i % 3 ? pillow(s, s * 0.45, s * 0.8, 2) : new THREE.ConeGeometry(s * 0.42, s * 1.6, 7), M(Math.sin(a) * r, 0.018 + Math.max(0, 0.05 - r * 0.2), Math.cos(a) * r, a, i % 3 ? 0.3 : 1.45), i % 6 ? [0.66 - (i % 4) * 0.05, 0.58 - (i % 4) * 0.05, 0.48] : dim(PURPLE, 1.6)]); } return o; },
  rope: () => { const o = []; for (let k = 0; k < 5; k++) { const g = new THREE.TorusGeometry(0.25 - (k > 2 ? 0.045 : 0) - k * 0.004, 0.022, 7, 34); g.rotateX(Q); o.push([g, M((k % 2) * 0.008, 0.022 + (k % 3) * 0.038, 0, k), dim(STRAW, 0.78 + (k % 3) * 0.08)]); } o.push([rod(0.021, 0.34), M(0.36, 0.022, 0.1, 0.5, Q), dim(STRAW, 0.8)]); return o; },
  plank: () => [[box(1.1, 0.045, 0.2), M(0, 0.0225, 0), WOOD], ...[-0.45, -0.38, -0.05, 0.05, 0.38, 0.45].map((x, i) => [rod(0.014, 0.02), M(x, 0.05, i % 2 ? 0.05 : -0.05), dim(WOOD, 2)]), [box(0.16, 0.012, 0.204), M(0, 0.041, 0), dim(WOOD, 1.5)]],
  tablet: (n) => { const o = [[pillow(0.20, 0.05, 0.26, 6), M(0, 0.025, 0), dim(MUD, 1.12)]]; for (let i = 0; i < few(n, 20); i++) for (let k = 0; k < 4; k++) o.push([box(0.022, 0.003, 0.004), M(-0.058 + (i % 4) * 0.039, 0.0495, -0.085 + Math.floor(i / 4) * 0.042, k * Math.PI / 4), dim(MUD, 0.3)]); return o; },
  iron: () => { const g = new THREE.IcosahedronGeometry(0.13, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 41 + z * 23) * Math.cos(y * 37 - x * 19); p.setXYZ(i, x * k * 1.2, y * k * 0.8, z * k); } g.computeVertexNormals(); return [[g, M(0, 0.075, 0), [0.055, 0.05, 0.055]]]; },
  foot: () => [brick(0, 0, 0), ...[[0, 0.1, 0.06, 0.075], [0.012, 0.03, 0.05, 0.11], [-0.004, -0.05, 0.08, 0.07], ...[0, 1, 2, 3, 4].map((i) => [-0.036 + i * 0.018, -0.104 + i * i * 0.0028, 0.02 - i * 0.0015, 0.024 - i * 0.002])].map(([x, z, w, d]) => [pillow(w, 0.006, d, 2), M(x, 0.0855, z), dim(MUD, 0.5)])],
  bricks: (n) => { const o = []; for (let i = 0; i < 3 + few(n, 6); i++) { const row = Math.floor(i / 3), c = i % 3; o.push(brick((c - 1) * 0.35 + ((i * 5) % 3 - 1) * 0.008, row * 0.09, 0, ((i * 7) % 5 - 2) * 0.012, 0.92 + ((i * 3) % 4) * 0.05)); } return o; },
  bell: () => { const p = [[0.055, 0.17], [0.085, 0.02], [0.088, 0], [0.076, 0.004], [0.047, 0.155], [0, 0.158]].map(([r, y]) => new THREE.Vector2(r, y)), g = new THREE.LatheGeometry(p, 28); g.scale(1.25, 1, 0.8); const o = [[g, M(0, 0.004, 0), BRONZE], [pillow(0.135, 0.012, 0.088, 3), M(0, 0.176, 0), BRONZE], [new THREE.TorusGeometry(0.022, 0.006, 7, 16), M(0, 0.2, 0), dim(BRONZE, 0.8)]]; for (let i = 0; i < 3; i++) for (const x of [-0.045, 0, 0.045]) o.push([pillow(0.016, 0.016, 0.02), M(x, 0.145 - i * 0.032, -0.056 - i * 0.004), dim(BRONZE, 1.25)]); return o; },
  cup: () => cup(BRONZE, false), green: () => cup(GREEN, true),
  stalks: () => { const o = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 0.62 + ((i * 7) % 5 - 2) * 0.025; o.push(...stalk(Math.sin(a) * r, 0.014 + (i % 3) * 0.008, Math.cos(a) * r, a + Q + ((i * 3) % 5 - 2) * 0.05, 0.5)); } return o; },
  sheaf: () => { const o = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.017 * Math.sqrt(i); o.push(...stalk(Math.sin(a) * r, 0.085 + Math.cos(a) * r, 0, Math.sin(a) * r * 2.4, 0.7 - (i % 4) * 0.03)); } o.push([new THREE.TorusGeometry(0.083, 0.012, 7, 20), M(0, 0.085, 0.06), dim(STRAW, 0.7)]); return o; },
  spade: () => [[rod(0.016, 0.95), M(0.2, 0.024, 0, 0, Q), WOOD], [pillow(0.34, 0.026, 0.17, 5), M(-0.42, 0.018, 0), dim(WOOD, 1.15)], [rod(0.013, 0.2), new THREE.Matrix4().multiplyMatrices(M(-0.23, 0.036, 0), new THREE.Matrix4().makeRotationX(Q)), WOOD]],
};
/** the thing itself, at 0 on the ground; one that stands on it has its shade under it */
export function make(kind, n, mat = new THREE.MeshLambertMaterial({ vertexColors: true })) {
  if (PRINTS[kind]) return print(kind, n); const g = join(THINGS[kind](n)), o = new THREE.Mesh(g, mat); g.computeBoundingBox(); const b = g.boundingBox; if (!/^(feathers|ring|stalks)$/.test(kind)) o.add(shade((b.max.x - b.min.x) * 1.25 + 0.04, (b.max.z - b.min.z) * 1.25 + 0.04, (b.max.x + b.min.x) / 2, (b.max.z + b.min.z) / 2)); return o;
}
const drop = (o, mat) => o.traverse((x) => { x.geometry?.dispose(); if (x.material !== mat) { x.material.map?.dispose(); x.material.dispose(); } });
const WET = /river|lake|sea|pool|moat|canal|euphrates|over|above|^air$|^north$|^south$|^ferry$/;

/** `bench`: [x, y, z, yaw], where letters lie: what cannot lie where it happened is put down beside it. `part(x, y, z)`: the city's name for a place. */
export function createLeft({ root, home, bench, marks, who, part, afoot = () => true, seen = () => [], again = () => {}, say = () => {} }) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), up = new Map(), wait = [], told = new Set(); let t = 0;
  const key = (m) => `${m.id} ${m.of}`, down = (k) => { const e = up.get(k); if (!e) return; root.remove(e.o); drop(e.o, mat); up.delete(k); };
  const dry = () => who.still > 0.5 && afoot() && !WET.test(part(who.p.x, who.p.y, who.p.z)) && !seen().some((w) => /^(deck|sailing|back|bricks over|in millet)$/.test(w)) && marks.free(home, who.p.x, who.p.z);
  const beside = () => { for (let i = 0; i < 16; i++) { const a = (i % 2 ? -1 : 1) * (2 + Math.floor(i / 4) * 1.6), b = i & 2 ? 1.7 : 0, s = Math.sin(bench[3]), c = Math.cos(bench[3]), x = bench[0] + a * c + b * s, z = bench[2] - a * s + b * c; if (marks.free(home, x, z)) return [x, bench[1], z, bench[3]]; } return [...bench]; };
  function draw(m) {
    const k = key(m), had = up.get(k); if (had?.n === m.n) return; down(k); const kind = kindOf(m), o = make(kind, m.n, mat), low = o.position.y;
    o.position.set(m.at[0], m.at[1] + low, m.at[2]); o.rotation.y = m.at[3]; o.castShadow = o.material === mat; o.name = `left ${kind}`; root.add(o); up.set(k, { o, n: m.n }); again();
  }
  function look() {
    for (const w of [...wait]) if (homeOfGod(w.id) !== home) wait.splice(wait.indexOf(w), 1); else if (dry()) { marks.put(w.id, w.of, [who.p.x, who.p.y, who.p.z, who.yaw || 0], w.n); wait.splice(wait.indexOf(w), 1); } else if ((w.t += 0.5) > 60) { marks.put(w.id, w.of, beside(), w.n); wait.splice(wait.indexOf(w), 1); }
    const all = marks.all(home), keys = new Set(all.map(key)); for (const k of [...up.keys()]) if (!keys.has(k)) down(k);
    let near = null; for (const m of all) { const d = Math.hypot(m.at[0] - who.p.x, m.at[2] - who.p.z), k = key(m); if (!up.has(k) ? marks.old(m) || d > 14 : d > 14) draw(m); if (up.has(k) && d < 2.6 && Math.abs(m.at[1] - who.p.y) < 1.5 && !told.has(k) && (!near || d < near.d)) near = { m, d, k }; }
    if (near && who.speed < 5 && say(wordsOf(near.m))) told.add(near.k);
  }
  return {
    /** something happened between them and a god: `of` 'met' or 'struck' */
    note(id, of) { if (!MARKS[id] || homeOfGod(id) !== home || marks.again(id, of)) return; const w = wait.find((x) => x.id === id && x.of === of); if (w) { if (of === 'struck') w.n++; } else wait.push({ id, of, n: 1, t: 0 }); },
    forget(id) { for (let i = wait.length - 1; i >= 0; i--) if (wait[i].id === id) wait.splice(i, 1); marks.forget(id); look(); },
    step(dt) { if ((t += dt) > 0.5) { t = 0; look(); } }, get up() { return up; },
    dispose() { for (const w of wait.splice(0)) marks.put(w.id, w.of, beside(), w.n); for (const k of [...up.keys()]) down(k); mat.dispose(); },
  };
}
