// hand.js — BUILDING WITH ONE'S OWN HANDS (GAME.md "With your own hands"). A shape is chosen, the eye says where it goes, and a press puts it
// there. What runs from here to there (a beam, a wall, a floor, a slope) is drawn with two presses, so that it fits by itself. A piece put
// against what stands becomes part of it, by the same way its AI changes a design (things.js alter), so that the AI can go on with it.
//
// While they build, what they are building is held still (`hold`), as a second pair of hands would hold it: a post stands until its beam is
// on. When they are done it is let go, and from then on it is the world's: what was not joined well comes down.
// No page and no three: the suite reads it. Looks and presses are ../byhand.js.
import { MATTER, MAX_PIECES, NAME_MAX } from '../../build.mjs';
import { add, dot, mul, mv, placed, qaxis, quatM, ray, solidOf, sub, tmv, touch } from './hull.js';
import { originOf } from './physics.js';

export const REACH = 9, NEAR = 0.04, LONG = 12;
const SNAP = 0.18, r3 = (v) => Math.round(v * 1000) / 1000, grid = (v) => Math.round(v * 10) / 10, DEG = 180 / Math.PI, quatRow = quatM;
/** what a hand can choose. `two`: drawn from here to there. `size`: small, medium, large */
export const SHAPES = {
  post: { size: [[0.1, 1], [0.15, 2.4], [0.25, 4]] }, beam: { two: true, size: [0.1, 0.15, 0.25] }, wall: { two: true, size: [1, 2.4, 3.6] },
  floor: { two: true, size: [0.06, 0.1, 0.2] }, slope: { two: true, size: [0.8, 1.6, 3] }, block: { size: [0.3, 0.5, 1] },
};
/** and of what: as many as a thumb can choose between, one or two of each kind of stuff */
export const STUFF = ['pine', 'oak', 'bamboo', 'thatch', 'limestone', 'granite', 'brick', 'glass', 'iron'];
export const SIZES = ['small', 'medium', 'large'];
export const NAME = 'my build';

const WORLD = { id: null, o: [0, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], yaw: 0 };
export const toWorld = (F, l) => add(F.o, mv(F.R, l)), toLocal = (F, w) => tmv(F.R, sub(w, F.o));
const level = (yaw, o = [0, 0, 0]) => ({ id: null, o, yaw, R: quatM(qaxis([0, 1, 0], yaw)) });
/** a thing's own frame: what its design's numbers are measured in, where it stands now */
export function frameOf(T, t) {
  const bs = T.bodies(t); if (!bs.length) return null; const fixed = bs.filter((b) => !T.physics.hinges.some((h) => h.B === b)), b = (fixed.length ? fixed : bs).reduce((x, y) => (y.m > x.m ? y : x));
  return { id: t.id, o: originOf(b), R: [...b.R], yaw: Math.atan2(b.R[2], b.R[8]) };
}
const upright = (F) => F.R[4] > 0.98;

/** what the eye rests on, from `from` along `dir`: a piece (its thing, and which it is in the design) or the ground: { p, n, m, t, i, part } or null */
export function look(T, from, dir, floor, reach = REACH, water = null, not = null) {
  let best = null;
  for (const b of T.physics.bodies) {
    if (b.thing === not) continue; const c = sub(b.p, from), k = Math.max(0, Math.min(reach, dot(c, dir))), off = sub(c, mul(dir, k)); if (dot(off, off) > b.r * b.r) continue;
    b.at.forEach((o, q) => { const h = ray(o, from, dir, best ? best.m : reach); if (h) best = { m: h.t, n: h.n, p: add(from, mul(dir, h.t)), t: T.at(b.thing), i: b.parts[q].i, part: b.parts[q], b }; });
  }
  const top = (x, z) => Math.max(floor(x, z), water ?? -Infinity); let was = 0;
  for (let m = 0.15; m <= reach; m += 0.15) { if (best && was >= best.m) break; const p = add(from, mul(dir, m)); if (p[1] <= top(p[0], p[2])) { let a = was, z = m; for (let k = 0; k < 12; k++) { const h = (a + z) / 2, q = add(from, mul(dir, h)); if (q[1] <= top(q[0], q[2])) z = h; else a = h; } if (!best || z < best.m) { const q = add(from, mul(dir, z)); best = { m: z, n: [0, 1, 0], p: [q[0], top(q[0], q[2]), q[2]], t: null, i: -1, part: null }; } break; } was = m; }
  return best;
}
/** looking past everything: the ground as far as they reach, ahead */
export function ahead(from, dir, floor, reach = 4, water = null) { const l = Math.hypot(dir[0], dir[2]) || 1, x = from[0] + dir[0] / l * reach, z = from[2] + dir[2] / l * reach; return { m: reach, n: [0, 1, 0], p: [x, Math.max(floor(x, z), water ?? -Infinity), z], t: null, i: -1, part: null }; }

/** the frame a piece is drawn in: the thing the eye rests on, or the one nearby that they are building, or level with how they stand */
export function frameFor(T, hit, yaw, mine) {
  if (hit.t) { const F = frameOf(T, hit.t); if (F && upright(F)) return F; }
  const t = mine && T.at(mine); if (t) { const F = frameOf(T, t), near = F && T.bodies(t).some((b) => Math.hypot(b.p[0] - hit.p[0], b.p[2] - hit.p[2]) < b.r + 5); if (near && upright(F)) return F; }
  return level(Math.round(yaw / (Math.PI / 8)) * (Math.PI / 8), [hit.p[0], 0, hit.p[2]]);
}
const boxOf = (F, o) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], e = o.hull.ball ? o.hull.r : 0; for (const v of o.v) { const l = toLocal(F, v); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], l[k] - e); hi[k] = Math.max(hi[k], l[k] + e); } } return { lo, hi }; };

/** the place meant, in the frame: on a piece, its middle, its edges or the nearest tenth; near the top of a post, its top; on the ground, in
 *  line with what stands there already */
export function snap(T, hit, F, flat = false) {
  const p = toLocal(F, hit.p); let n = tmv(F.R, hit.n);
  if (hit.part) {
    const o = hit.b.at[hit.b.parts.indexOf(hit.part)], { lo, hi } = boxOf(F, o); if (flat && Math.abs(n[1]) < 0.7 && hi[1] - p[1] < 0.35) { p[1] = hi[1]; n = [0, 1, 0]; }
    const side = n.findIndex((v) => Math.abs(v) > 0.9);
    if (side >= 0) for (let k = 0; k < 3; k++) {
      if (k === side) { p[k] = n[k] > 0 ? hi[k] : lo[k]; continue; } const mid = (lo[k] + hi[k]) / 2, thin = hi[k] - lo[k] < 0.5 && k !== 1, at = [mid, lo[k], hi[k]].map((v) => [Math.abs(v - p[k]), v]).sort((a, b) => a[0] - b[0])[0];
      p[k] = thin ? mid : at[0] < SNAP ? at[1] : grid(p[k]);
    }
    return { p: p.map(r3), n: side >= 0 ? n.map(Math.round) : n, F };
  }
  const t = F.id && T.at(F.id); for (const k of [0, 2]) { let to = grid(p[k]), d = SNAP; if (t) for (const b of T.bodies(t)) for (const o of b.at) { const { lo, hi } = boxOf(F, o), c = (lo[k] + hi[k]) / 2; if (lo[1] - p[1] < 1 && Math.abs(c - p[k]) < d) { d = Math.abs(c - p[k]); to = c; } } p[k] = to; }
  const w = toWorld(F, p), y = hit.p[1] + (T.ground ? T.ground(w[0], w[2]) - T.ground(hit.p[0], hit.p[2]) : 0); p[1] = toLocal(F, [w[0], y, w[2]])[1]; let level; if (t) for (const b of T.bodies(t)) b.at.forEach((o, i) => { const d = b.parts[i].d; if (d.form === 'beam' && !d.turn && Math.abs(d.n[3] - d.n[0]) + Math.abs(d.n[5] - d.n[2]) < 0.05) level = Math.max(level ?? -Infinity, boxOf(F, o).hi[1]); });
  return { p: p.map(r3), n: [0, 1, 0], F, ...(level === undefined ? {} : { level: r3(level) }) };
}

const along = (d) => { const l = Math.hypot(d[0], d[2]); if (l < 1e-6) return d; const a = Math.atan2(d[0], d[2]), to = Math.round(a / (Math.PI / 4)) * (Math.PI / 4); return Math.abs(a - to) < 0.14 ? [Math.sin(to) * l, d[1], Math.cos(to) * l] : d; };
/** the piece itself, from one place (`a`) or from here to there (`a`, `b`: what snap gives, in one frame); `turn`: eighths. null while it is too short */
export function pieceOf({ shape, size = 1, of, turn = 0, own = null }, a, b = null) {
  if (own) return setDown(own, a, turn * 45);
  const s = SHAPES[shape].size[size], [x, y, z] = a.p;
  // (a post on lower ground is cut to the height of those already there)
  if (shape === 'post') { const top = a.level !== undefined && Math.abs(a.level - y - s[1]) < 0.6 ? a.level : y + s[1]; return { of, form: 'beam', n: [x, y, z, x, top, z, s[0], s[0]].map(r3) }; }
  if (shape === 'block') { const c = add(a.p, mul(a.n, s / 2)); return { of, form: 'box', n: [...c.map(r3), s, s, s, turn * 45, 0, 0] }; }
  if (!b) return null; const near = b.on, d0 = sub(b.p, a.p), up = a.n[1] > 0.7;
  if (shape === 'floor') { const w = Math.abs(d0[0]), l = Math.abs(d0[2]); if (w < 0.3 || l < 0.3) return null; return { of, form: 'box', n: [x + d0[0] / 2, Math.max(y, near ? b.p[1] : y) + s / 2, z + d0[2] / 2, Math.min(w, LONG), s, Math.min(l, LONG), 0, 0, 0].map(r3) }; }
  let d = near ? d0 : along(d0); if (shape === 'wall') d = [d[0], 0, d[2]]; else if (shape === 'beam' && !near && Math.abs(d[1]) < 0.12) d = [d[0], 0, d[2]];
  const l = Math.hypot(...d); if (l < 0.3) return null; if (l > LONG) d = mul(d, LONG / l); const e = add(a.p, d);
  if (shape === 'wall') return { of, form: 'box', n: [(x + e[0]) / 2, Math.min(y, near ? b.p[1] : y) + s / 2, (z + e[2]) / 2, Math.min(l, LONG), s, MATTER[of].look === 'glass' ? 0.04 : 0.12, Math.atan2(-d[2], d[0]) * DEG, 0, 0].map(r3) };
  const h = shape === 'beam' ? s : 0.08, u = mul(d, 1 / Math.hypot(...d)), more = shape === 'beam' ? s / 2 : 0, lift = Math.hypot(u[0], u[2]) > 0.2 ? h / 2 : 0;
  // a beam laid on two posts reaches to their far sides, and lies on them; one that starts at a post's side starts there
  const from = up || shape === 'slope' ? add(add(a.p, mul(u, -more)), [0, lift, 0]) : a.p, to = b.n[1] > 0.7 || !near || shape === 'slope' ? add(add(e, mul(u, more)), [0, up || shape === 'slope' ? lift : 0, 0]) : e;
  return { of, form: 'beam', n: [...from, ...to, shape === 'beam' ? s : s, h].map(r3) };
}
/** a piece turned about the upright line through `c`, by degrees */
export function spun(p, deg, c = [0, 0, 0]) {
  const m = quatM(qaxis([0, 1, 0], deg / DEG)), at = (v) => add(c, mv(m, sub(v, c))), n = p.n;
  if (p.form === 'beam' || p.form === 'pole') return { ...p, n: [...at(n.slice(0, 3)), ...at(n.slice(3, 6)), ...n.slice(6)].map(r3) };
  return { ...p, n: [...at(n.slice(0, 3)), ...n.slice(3, 6), ...(p.form === 'ball' ? [] : [((n[6] || 0) + deg) % 360, n[7] || 0, n[8] || 0])].map(r3) };
}
const shifted = (p, d) => { const n = [...p.n]; for (let k = 0; k < 3; k++) n[k] += d[k]; if (p.form === 'beam' || p.form === 'pole') for (let k = 0; k < 3; k++) n[k + 3] += d[k]; return { ...p, n: n.map(r3) }; };
const spanOf = (p) => { const s = solidOf(p), o = placed(s.hull, s.p, s.q); return boxOf(WORLD, o); };
// a piece taken from somewhere is set with its foot, or its side, on the place meant
function setDown(own, a, deg) { const q = spun(own, deg), { lo, hi } = spanOf(q), to = [0, 1, 2].map((k) => (a.n[k] > 0.7 ? a.p[k] - lo[k] : a.n[k] < -0.7 ? a.p[k] - hi[k] : a.p[k] - (lo[k] + hi[k]) / 2)); if (a.n[1] <= 0.7 && a.n[1] >= -0.7) to[1] = a.p[1] - (lo[1] + hi[1]) / 2; return shifted(q, to); }

/** the piece in the world, as the art draws it and the physics asks of it */
export function solidIn(F, piece) { const s = solidOf(piece), q = quatM(s.q); return { o: placed(s.hull, toWorld(F, s.p), qOf(F, s.q)), s, q }; }
const qOf = (F, q) => { const y = qaxis([0, 1, 0], F.yaw); return [y[3] * q[0] + y[0] * q[3] + y[1] * q[2] - y[2] * q[1], y[3] * q[1] - y[0] * q[2] + y[1] * q[3] + y[2] * q[0], y[3] * q[2] + y[0] * q[1] - y[1] * q[0] + y[2] * q[3], y[3] * q[3] - y[0] * q[0] - y[1] * q[1] - y[2] * q[2]]; };
/** what it would be part of: the things it touches there */
export function touched(T, F, piece) { const { o } = solidIn(F, piece), out = []; for (const b of T.physics.bodies) { const t = T.at(b.thing); if (!t || out.includes(t)) continue; const d = sub(b.p, o.p); if (dot(d, d) < (b.r + o.r + NEAR) ** 2 && b.at.some((k) => touch(o, k, NEAR))) out.push(t); } return out; }
// a thing with nothing in it that turns, runs or is tied can become part of another
const plain = (t) => !t.design.turns?.length && !t.design.cords?.length && !t.design.works?.length && !t.design.streams?.length && !t.design.ditches?.length && t.design.on !== 'water';
export const freshName = (T) => { const used = new Set(T.list.map((t) => t.name)); let k = 1, n = NAME; while (used.has(n)) n = `${NAME} ${++k}`; return n.slice(0, NAME_MAX); };

/** Put it there: { did: 'up', t } as part of what it touches (several plain things become one by it), or by itself; else 'much', 'full', 'heavy', 'tree' */
export function place(T, F, piece) {
  const on = touched(T, F, piece), clean = { of: piece.of, form: piece.form, n: piece.n, ...(piece.hollow ? { hollow: piece.hollow } : {}) };
  if (!on.length) {
    const { lo, hi } = spanOf(clean), mid = [(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2], at = toWorld(F, mid), r = T.build({ name: freshName(T), pieces: [clean] }, { p: at, yaw: F.yaw, spot: [at[0], at[2], F.yaw], byHand: true });
    if (r.did !== 'up') return r; const b = T.bodies(r.t)[0]; if (b && Math.hypot(b.p[0] - at[0], b.p[2] - at[2]) > 0.4) { T.remove(r.t); return { did: 'tree' }; } return r;
  }
  const first = on.find((t) => t.id === F.id) || on.find((t) => !plain(t)) || on.reduce((a, b) => (b.kg > a.kg ? b : a)), H = frameOf(T, first); if (!H || !upright(H)) return { did: 'fallen', t: first };
  const into = (G, p) => { const w = spun(p, (G.yaw - H.yaw) * DEG), o = tmv(H.R, sub(G.o, H.o)); return shifted(w, o); }, rest = on.filter((t) => t !== first && plain(t) && T.bodies(t).length === 1 && upright(frameOf(T, t)));
  const pieces = [into(F, clean), ...rest.flatMap((t) => { const G = frameOf(T, t); return t.design.pieces.map((p) => into(G, p)); })]; if (first.design.pieces.length + pieces.length > MAX_PIECES) return { did: 'much', t: first };
  const P = T.physics, keep = { list: T.list, bodies: P.bodies }; if (rest.length) { T.list = T.list.filter((t) => !rest.includes(t)); P.bodies = P.bodies.filter((b) => !rest.some((t) => t.id === b.thing)); }
  const r = T.alter(first, { name: first.name, sets: [], add: { name: first.name, pieces } }); if (r.did !== 'up') { T.list = keep.list; P.bodies = keep.bodies; } return r;
}
/** Take a piece out of what it is part of, into the hand: the piece (in no place), or null. What it held up is let go of. */
export function pick(T, hit) {
  const t = hit?.t, p = t && t.design.pieces[hit.i]; if (!p || p.turn || p.wheel || p.cog) return null; const { turn, loose, ...own } = p; if (t.design.pieces.length === 1) { T.remove(t); return own; }
  const r = T.alter(t, { name: t.name, sets: [{ from: hit.i + 1, to: hit.i + 1, by: null }], add: null }); return r.did === 'up' ? own : null;
}
/** Hold still what they are building, while they build it: call before each step with the ids of it */
export function hold(T, ids) { for (const b of T.physics.bodies) if (ids.has(b.thing) && !b.held) { b.held = true; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.asleep = true; } }
/** and let it go */
export function release(T, ids) { for (const b of T.physics.bodies) if (ids.has(b.thing)) { b.held = false; b.asleep = false; b.set = 0.5; b.still = 0; } }
