// prints.js — MARKS IN THE GROUND (marks.mjs): prints, scratches, letters and rings, each drawn on a small canvas as the shade that lies in
// it, soft at the edge and deepest where the weight was. A mark is only ever darker than the ground, so it is right in any light.
import * as THREE from 'three';

const W = 256, INK = '#1c120a';
const spot = (c, x, y, rx, ry, turn = 0, deep = 0.6) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(rx, ry); const g = c.createRadialGradient(0.1, 0.14, 0.1, 0, 0, 1); g.addColorStop(0, `rgba(28,18,10,${deep * 0.75})`); g.addColorStop(0.7, `rgba(28,18,10,${deep})`); g.addColorStop(1, 'rgba(28,18,10,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); };
const line = (c, pts, w, deep = 0.55) => { c.save(); c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; for (const [k, a] of [[1.5, 0.3], [1, 0.45], [0.55, 0.5]]) { c.globalAlpha = deep * a; c.lineWidth = w * k; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); } c.restore(); };
/** four toes and a pad, going up the canvas; a hound's shows its claws, a cat's never does */
function paw(c, x, y, s, turn, claws = false) { c.save(); c.translate(x, y); c.rotate(turn); spot(c, 0, 0.22 * s, 0.42 * s, 0.34 * s); for (const [a, b, t] of [[-0.46, -0.16, -0.4], [-0.17, -0.45, -0.1], [0.17, -0.45, 0.1], [0.46, -0.16, 0.4]]) { spot(c, a * s, b * s, 0.16 * s, 0.23 * s, t); if (claws) spot(c, a * 1.25 * s, (b - 0.33) * s, 0.05 * s, 0.09 * s, t, 0.7); } c.restore(); }
/** a bare foot going up the canvas, `side` -1 left, 1 right */
function foot(c, x, y, s, side, turn = 0) { c.save(); c.translate(x, y); c.rotate(turn); c.scale(side, 1); spot(c, -0.02 * s, 0.36 * s, 0.17 * s, 0.2 * s); spot(c, 0.07 * s, 0.05 * s, 0.1 * s, 0.32 * s, 0.05, 0.35); spot(c, 0, -0.24 * s, 0.22 * s, 0.19 * s, -0.2); for (let i = 0; i < 5; i++) spot(c, (-0.17 + i * 0.09) * s, (-0.52 + i * i * 0.012) * s, (0.066 - i * 0.007) * s, (0.08 - i * 0.008) * s); c.restore(); }
const hoof = (c, x, y, s, turn) => { c.save(); c.translate(x, y); c.rotate(turn); spot(c, -0.2 * s, 0, 0.17 * s, 0.5 * s, 0.14, 0.7); spot(c, 0.2 * s, 0, 0.17 * s, 0.5 * s, -0.14, 0.7); c.restore(); };
/** kind: [how wide it lies on the ground in metres (n: how often), how it is drawn] */
export const PRINTS = {
  paws: [() => 0.9, (c) => { for (let i = 0; i < 6; i++) paw(c, 128 + (i % 2 ? 15 : -15) + i * 3, 228 - i * 38, 24, 0.08); }],
  paw: [(n) => Math.min(1.7, 0.8 + n * 0.12), (c) => paw(c, 128, 132, 170, 0.1)],
  hound: [() => 1.7, (c) => { for (let i = 0; i < 5; i++) { paw(c, 84 + (i % 2 ? 11 : -11), 226 - i * 46, 20, 0, true); if (i < 4) foot(c, 176 + (i % 2 ? 13 : -13), 212 - i * 56, 40, i % 2 ? 1 : -1); } }],
  steps: [() => 1.7, (c) => { for (let i = 0; i < 4; i++) { foot(c, 82 + (i % 2 ? 13 : -13), 212 - i * 56, 40, i % 2 ? 1 : -1); foot(c, 176 + (i % 2 ? 13 : -13), 206 - i * 56, 36, i % 2 ? 1 : -1, 0.06); } }],
  hooves: [() => 1.5, (c) => { for (let i = 0; i < 6; i++) hoof(c, 128 + (i % 2 ? 17 : -17), 222 - i * 38, 24, 0.05); }],
  claws: [() => 1.1, (c) => { for (let i = 0; i < 4; i++) { const x = 70 + i * 36; line(c, [[x + 14, 40 + Math.abs(i - 1.5) * 14], [x + 4, 120], [x - 14, 222 - Math.abs(i - 1.5) * 12]], 11, 0.95); } }],
  slide: [() => 2.2, (c) => { spot(c, 128, 96, 34, 78, 0, 0.42); const t = []; for (let i = 0; i <= 14; i++) t.push([128 + Math.sin(i * 0.55) * 9, 160 + i * 6]); line(c, t, 12, 0.7); for (const [x, y, s] of [[80, 66, -1], [176, 66, 1], [82, 130, -1], [174, 130, 1]]) for (let i = -2; i < 3; i++) line(c, [[x, y], [x + s * 14 + i * 2, y + i * 7]], 4, 0.8); }],
  taw: [() => 0.8, (c) => { line(c, [[62, 74], [196, 184]], 17, 1); line(c, [[190, 62], [70, 196]], 17, 1); }],
  shin: [() => 0.8, (c) => line(c, [[44, 88], [88, 176], [128, 92], [168, 176], [212, 88]], 17, 1)],
  sound: [() => 1.6, (c) => { for (let k = 1; k < 7; k++) { const p = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, r = k * 18 + Math.cos(a * 6) * k * 1.5; p.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } line(c, p, 7, 0.85 - k * 0.07); } }],
};
function lie(draw, w, d, y, size = W) {
  const el = document.createElement('canvas'); el.width = el.height = size; draw(el.getContext('2d')); const map = new THREE.CanvasTexture(el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); o.position.y = y; return o;
}
/** → a mesh that lies on the ground at 0, its top to the north (-z) */
export const print = (kind, n) => { const w = PRINTS[kind][0](n); return lie(PRINTS[kind][1], w, w, 0.025); };
/** the shade under something that stands there, `w` by `d` */
export const shade = (w, d, x, z) => { const o = lie((c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(28,18,10,0.6)'); g.addColorStop(0.62, 'rgba(28,18,10,0.42)'); g.addColorStop(1, 'rgba(28,18,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, w, d, 0.006, 64); o.position.x = x; o.position.z = z; return o; };
