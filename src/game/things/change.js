// change.js — CHANGING WHAT STANDS (GAME.md "Changing what stands"): a whole thing moved or copied, a piece or all of it made of something
// else, one side of a piece drawn out to where the eye rests, and the last change taken back, whoever made it: the hand or its AI.
// No page and no three: the suite reads it. Looks and presses are ../byhand.js.
import { MATTER, MAX_PIECES } from '../../build.mjs';
import { add, dot, mul, mv, nearest, sub, tmv } from './hull.js';
import { carryAge, fresh, older } from './age.js';
import { frameOf } from './hand.js';

const DEEP = 24, r3 = (v) => Math.round(v * 1000) / 1000;

/** The changes made here, so that the last can be taken back. `past.of(T, what, fn)` makes one: what `fn` answers with did 'up' (or true) is kept in mind.
 *  Taking it back puts the very bodies there again that stood before, where they stood, with their fires and cords; what else happened since stays. */
export function createPast() {
  const all = [];
  const see = (T) => ({ list: [...T.list], was: new Map(T.list.map((t) => [t.id, { ...t }])), bodies: T.physics.bodies.map((b) => ({ b, p: [...b.p], q: [...b.q], thing: b.thing })), hinges: [...T.physics.hinges], cords: T.physics.cords.map((k) => ({ k, l: k.l })), links: [...T.physics.links] });
  // which things are not as they were when `s` was seen
  const other = (T, s) => { const now = new Map(T.list.map((t) => [t.id, t])), ids = new Set(); for (const [id, w] of s.was) if (!now.has(id) || now.get(id).design !== w.design || now.get(id).aged !== w.aged) ids.add(id); for (const id of now.keys()) if (!s.was.has(id)) ids.add(id); return ids; };
  function put(T, s, ids) {
    const P = T.physics; for (const t of [...T.list]) if (ids.has(t.id)) T.remove(t);
    const back = s.bodies.filter((x) => ids.has(x.thing)), parts = new Set(back.flatMap((x) => x.b.parts.map((q) => q.uid)));
    for (const t of s.list) if (ids.has(t.id)) { const w = s.was.get(t.id); for (const k of Object.keys(t)) if (!(k in w)) delete t[k]; Object.assign(t, w); }
    T.list = [...s.list.filter((t) => ids.has(t.id) || T.list.includes(t)), ...T.list.filter((t) => !s.list.includes(t))];
    for (const { b, p, q } of back) { b.held = false; b.p = [...p]; b.q = [...q]; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.asleep = false; b.still = 0; b.set = 0.5; P.place(b); P.bodies.push(b); }
    P.hinges.push(...s.hinges.filter((h) => (parts.has(h.a) || parts.has(h.b)) && !P.hinges.includes(h))); P.cords.push(...s.cords.filter((x) => ids.has(x.k.thing)).map((x) => Object.assign(x.k, { l: x.l }))); P.links.push(...s.links.filter((l) => ids.has(l.thing))); P.stamp += 1;
  }
  return {
    get size() { return all.length; }, get last() { return all.at(-1)?.what || ''; },
    /** make a change: if it does not come about, all is as it was. `set`: several that are one (a village), taken back at once */
    of(T, what, fn, set = null) {
      const s = see(T), r = fn(), ids = other(T, s); if (r !== true && r?.did !== 'up' && r?.did !== 'laid') { if (ids.size) put(T, s, ids); return r; }
      const l = all.at(-1); if (ids.size && set && l?.set === set) { for (const id of ids) l.ids.add(id); } else if (ids.size) { all.push({ T, s, ids, what, set }); if (all.length > DEEP) all.shift(); } return r;
    },
    /** take the last one back: what it was, or null */
    back(T) { while (all.length && all.at(-1).T !== T) all.pop(); const c = all.pop(); if (!c) return null; put(T, c.s, c.ids); return c.what; },
  };
}

/** all of a thing in its own frame, to be carried about: its design, and where the middle of its foot is */
export function whole(T, t) {
  const F = frameOf(T, t); if (!F || F.R[4] < 0.98) return null; const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const b of T.bodies(t)) for (const o of b.at) for (const v of o.hull.ball ? [[o.p[0], o.p[1] - o.r, o.p[2]], [o.p[0] - o.r, o.p[1], o.p[2] - o.r], [o.p[0] + o.r, o.p[1] + o.r, o.p[2] + o.r]] : o.v) { const l = tmv(F.R, sub(v, F.o)); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], l[k]); hi[k] = Math.max(hi[k], l[k]); } }
  return { F, design: t.design, foot: [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2], reach: Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2 };
}
const plainCopy = (d, name) => { const c = JSON.parse(JSON.stringify(d)); c.name = name; return c; };
const another = (T, name) => { const root = name.replace(/ \d+$/, ''), used = new Set(T.list.map((t) => t.name)); let k = 2; while (used.has(`${root} ${k}`)) k++; return `${root} ${k}`; };
/** put a whole thing where the eye rests, turned: `copy`, or it leaves where it stood. { did: 'up', t } or why not (asked through `past.of`, nothing has changed then) */
export function setWhole(T, t, at, yaw, copy = false) {
  if (!T.list.includes(t)) return { did: 'nothing' }; const d = plainCopy(t.design, copy ? another(T, t.name) : t.name); if (!copy) T.remove(t);
  const was = { ...t }, r = T.build(d, { p: [...at], yaw, spot: [at[0], at[2], yaw], byHand: /^my build\b/.test(t.name) }); if (r.did !== 'up') return r; if (!copy) carryAge(r.t, was, r.t.design.pieces.map((_, i) => i));      // (moved, it is as old as it was; a copy is new)
  const b = T.bodies(r.t).reduce((a, x) => (x.m > a.m ? x : a)); return Math.hypot(b.p[0] - at[0], b.p[2] - at[2]) > b.r + 0.8 ? { did: 'full' } : r;
}

/** made of something else: one piece (`i`, as it is in the design) or, with i null, all of it */
export function madeOf(T, t, i, of) {
  if (!MATTER[of]) return { did: 'nothing' }; const sets = []; t.design.pieces.forEach((p, k) => { if ((i === null || i === k) && p.of !== of) { const { turn, ...q } = p; sets.push({ from: k + 1, to: k + 1, by: { name: t.name, pieces: [{ ...q, of }] } }); } });
  return sets.length ? T.alter(t, { name: t.name, sets, add: null }) : { did: 'nothing' };
}
/** which side of a piece the eye is on: { k: 0 its width, 1 its height, 2 its depth, s: 1 or -1, way: the way out of it, in the world } or null for what has no sides */
export function sideOf(hit) {
  const p = hit?.part?.d, o = hit?.part && hit.b.at[hit.b.parts.indexOf(hit.part)]; if (!p || o.hull.ball || p.turn || p.wheel || p.cog || !['box', 'beam', 'pole'].includes(p.form)) return null;
  const n = tmv(o.m, hit.n), a = n.map(Math.abs), k = a.indexOf(Math.max(...a)); if (p.form !== 'box' && k !== 1) return { k: 1, s: tmv(o.m, sub(hit.p, o.p))[1] > 0 ? 1 : -1, way: null, o }; return { k, s: Math.sign(n[k]), way: null, o };
}
/** that side drawn out, or in, by `by` metres: the piece as it would be */
export function drawn(piece, side, by) {
  const n = [...piece.n], { k, s } = side;
  if (piece.form === 'box') { const m = Math.max(0.04, Math.min(20, n[3 + k] + by)), more = m - n[3 + k], q = [0, 0, 0]; n[3 + k] = m; q[k] = s * more / 2; const D = Math.PI / 180, [yw, pt, rl] = [n[6] || 0, n[7] || 0, n[8] || 0].map((v) => v * D); if (pt || rl) return null; const c = Math.cos(yw), z = Math.sin(yw); n[0] += c * q[0] + z * q[2]; n[1] += q[1]; n[2] += -z * q[0] + c * q[2]; return { ...piece, n: n.map(r3) }; }
  const a = n.slice(0, 3), b = n.slice(3, 6), d = sub(b, a), l = Math.hypot(...d), u = mul(d, 1 / l), more = Math.max(0.1 - l, Math.min(20 - l, by)), end = s > 0 ? 3 : 0; for (let j = 0; j < 3; j++) n[end + j] += u[j] * s * more; return { ...piece, n: n.map(r3) };
}
/** how far out along `way` from `from` the eye is looking: the place on that line nearest to its line of sight */
export function alongTo(from, way, eye, dir) { const w = sub(from, eye), b = dot(way, dir), D = 1 - b * b; if (D < 0.02) return 0; return (b * dot(dir, w) - dot(way, w)) / D; }
export function stretch(T, t, i, side, by) {
  const p = t.design.pieces[i], q = p && drawn(p, side, by); if (!q || t.design.pieces.length > MAX_PIECES) return { did: 'nothing' };
  return T.alter(t, { name: t.name, sets: [{ from: i + 1, to: i + 1, by: { name: t.name, pieces: [q] } }], add: null });
}
export const wayOut = (side) => mul(mv(side.o.m, [0, 1, 2].map((k) => (k === side.k ? 1 : 0))), side.s);
/** What an answer changes of a thing (../../build.mjs readChange): what it is made of, its pieces, then where it stands. `yaw`: which way its person looks.
 *  { did: 'up', t } or why not */
export function change(T, t, c, yaw = 0) {
  let r = { did: 'nothing' };
  if (c.paint) { const sets = []; t.design.pieces.forEach((p, k) => { const of = c.paint.filter((q) => k + 1 >= q.from && k + 1 <= q.to).at(-1)?.of; if (of && of !== p.of) { const { turn, ...q } = p; sets.push({ from: k + 1, to: k + 1, by: { name: t.name, pieces: [{ ...q, of }] } }); } }); if (sets.length) { r = T.alter(t, { name: t.name, sets, add: null }); if (r.did !== 'up') return r; } }
  if (c.age) { if (c.age.days) older(t, c.age.days); else fresh(t); r = { did: 'up', t }; }
  const { paint, put, age, ...rest } = c; if (rest.sets?.length || rest.add || rest.cords || rest.ditches || rest.nook || rest.works) { r = T.alter(t, rest); if (r.did !== 'up') return r; }
  if (!put) return r; const w = whole(T, t); if (!w) return { did: 'nothing' };
  const f = [Math.sin(yaw), 0, Math.cos(yaw)], side = { left: [f[2], 0, -f[0]], right: [-f[2], 0, f[0]], farther: f, nearer: mul(f, -1) }[put.way], by = side ? mul(side, put.by[0]) : mv(w.F.R, put.by), at = add(add(w.F.o, mv(w.F.R, w.foot)), by);
  return setWhole(T, t, at, w.F.yaw + put.turn * Math.PI / 180, put.copy);
}
/** brushed clean where the eye rests: every piece of it within `near` metres of there. How many */
export function brush(T, t, at, near = 1.1) { const on = []; for (const b of T.bodies(t)) b.parts.forEach((x, i) => { const n = nearest(b.at[i], at); if (Math.hypot(n.p[0] - at[0], n.p[1] - at[1], n.p[2] - at[2]) < near) on.push(x.i); }); if (on.length) fresh(t, on); return on.length; }
