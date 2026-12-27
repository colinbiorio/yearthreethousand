// farm-life.js — WHO LIVES IN THE VILLAGES OUT ON KARNAK'S FIELDS (land.js HAMLETS), and what they do there: more of Remet, who is everybody here
// (remet-life.js moves them, answers for them and keeps them safe; this file only says where each is and what with).
// There are eight bodies for all the villages: they are in whichever one a visitor is near, and the villages lie too far apart for two to be seen into.
//
// KNOWN, from pictures in tombs of this country some centuries older (Paheri's, Menna's, Nakht's, Sennedjem's): the ground broken with short hoes, seed thrown by hand from
// a basket, corn cut with sickles high on the stalk while others go behind and gather what fell, and grain thrown up for the wind to clean; and boats and nets on the water.
// IMAGINED: who does which here, and where they stand. No page, no three: the suite walks them (test/farm-life.test.mjs). The frame is plan.js's.
import { HAMLETS, RIVER, hamletEdge, landAt } from './land.js';
import { farms, figs, hearthsOut, palms } from './town.js';
import { cropOf, stripAt } from './strips.mjs';
import { riverOn } from './year.mjs';

const PI = Math.PI, wrap = (v) => v - 2 * PI * Math.round(v / (2 * PI));
/** What there is to do on the land on a day, by how the crops (land.js YEAR) and the river stand: sow, green, reap, thresh or flood. */
export function workOn(ms) { if (riverOn(ms).over) return 'flood'; const d = new Date(ms), day = (Date.UTC(2001, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2001, 0, 1)) / 86400000; return day < 78 || day >= 334 ? 'green' : day < 119 ? 'reap' : day < 280 ? 'thresh' : 'sow'; }

/** The eight: how each looks. Remet-life.js takes them in among its own. */
export const FARMERS = [
  { look: { hair: 'short', tone: 3, beard: 0.5 } }, { look: { hair: 'bound', tone: 1 } }, { look: { woman: 1, hair: 'bound', tone: 4 } }, { look: { woman: 1, hair: 'wig', tone: 1 } },
  { look: { woman: 1, hair: 'bound', tone: 2, grey: 1, flour: 1 } }, { look: { woman: 1, hair: 'short', tone: 3 } }, { look: { hair: 'bare', long: 1, tone: 0, grey: 1, beard: 0.6 } }, { look: { hair: 'short', tone: 1, tall: 0.88 } },
].map((f, k) => ({ ...f, id: `farm${k}`, farm: true, k }));

const at = (v, way, out) => { const [a, c] = HAMLETS[v], d = hamletEdge(v, way) + out; return [a + Math.cos(way) * d, c + Math.sin(way) * d]; };
const trees = HAMLETS.map(([a, c]) => [...palms, ...figs].filter((t) => Math.hypot(t.a - a, t.c - c) < 130)), homes = HAMLETS.map((_, v) => farms.filter((h) => h.v === v));
/** Is there room for a body there, in and round a village? (dry ground, no wall, no trunk) */
export const farmRoom = (v, a, c, m = 0.42) => landAt(a, c) > RIVER.level && !homes[v].some((h) => a > h.a0 - m && a < h.a1 + m && c > h.c0 - m && c < h.c1 + m) && !trees[v].some((t) => Math.hypot(a - t.a, c - t.c) < m + 0.5) && Math.hypot(a - hearthsOut[v][0], c - hearthsOut[v][2]) > 0.5;
const clear = (v, p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.3)); for (let i = 1; i <= n; i++) if (!farmRoom(v, p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n)) return false; return true; };
const RING = 1.2;          // m outside the mound's edge: the path that goes round every village, past the last tree
/** The way from one place to another, without the first: straight, or by the path round the village. */
export function farmWay(v, p, q) {
  if (clear(v, p, q)) return [q]; const [a, c] = HAMLETS[v], w0 = Math.atan2(p[1] - c, p[0] - a), turn = wrap(Math.atan2(q[1] - c, q[0] - a) - w0), n = Math.max(1, Math.ceil(Math.abs(turn) / 0.15)), out = [];
  for (let i = 0; i <= n; i++) out.push(at(v, w0 + (turn * i) / n, RING)); return [...out, q];
}

// where things are in a village: on the side toward the city, because that is where whoever comes, comes from. Each at the first free place from where it was wished
const PLACED = HAMLETS.map(([a, c], v) => {
  const F = Math.atan2(-c, -a), taken = [[hearthsOut[v][0], hearthsOut[v][2]]], P = { way: F };
  const put = (name, off, out) => { for (let i = 0; i < 90; i++) { const w = F + off + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.035, p = at(v, w, out); if (taken.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 2.5) || !farms.every((h) => h.v !== v || p[0] < h.a0 - 1 || p[0] > h.a1 + 1 || p[1] < h.c0 - 1 || p[1] > h.c1 + 1) || trees[v].some((t) => Math.hypot(p[0] - t.a, p[1] - t.c) < 1.6)) continue; const r = at(v, w, RING); let ok = true; for (let k = 0; k <= 12; k++) if (trees[v].some((t) => Math.hypot(p[0] + ((r[0] - p[0]) * k) / 12 - t.a, p[1] + ((r[1] - p[1]) * k) / 12 - t.c) < 0.95)) ok = false; if (!ok) continue; taken.push(p); P[name] = { at: p, yaw: Math.atan2(Math.cos(w), Math.sin(w)), way: w }; return; } throw new Error(`no room for ${name} in village ${v}`); };
  put('quern', 0.42, -3.4); put('trough', 0.62, -3.4); put('seat', -0.5, -3.2); put('net', -0.26, -3.2); put('door', -0.74, -3.4); put('floor', 0.1, 8.5); put('floor2', 0.16, 8.5);
  return P;
});
/** where a village's quern and trough stand, for remet-things.js: [the place of whoever works there, the way they face] */
export const farmTools = PLACED.map((P, v) => ({ y: HAMLETS[v][3], quern: P.quern, trough: P.trough, net: P.net, floor: P.floor, hearth: hearthsOut[v] }));

/** Where a village works in its fields: four beside one another at the edge of a strip of corn, before what stands there (`corn`), or out on a strip that is ploughed and bare (`bare`).
 *  Each: { at, yaw the way they face, along: the way of the strip }. The nearest there is to the village's door, on the side toward the city if it can be. */
const found = new Map();
export function rowsOf(v, what) {
  const key = `${v}${what}`; if (found.has(key)) return found.get(key); const want = what === 'corn' ? 'corn' : 'ploughed', P = PLACED[v], free = (p) => !trees[v].some((t) => Math.hypot(p[0] - t.a, p[1] - t.c) < 2);
  let best = null, least = 1e9; for (let out = 19; out < 150; out += 3) for (let w = -PI; w < PI; w += 2.5 / (HAMLETS[v][2] + out)) {
    const cost = out + 26 * Math.abs(w); if (cost >= least) continue; const p = at(v, P.way + w, out), s = stripAt(...p); if (cropOf(s.kind) !== want || s.edge < 1 || s.dike < 12) continue;
    // which way is in from the strip's edge; and back to the edge along it
    const h = 0.4, e = (q) => { const z = stripAt(...q); return z.kind === s.kind ? z.edge : -z.edge; }, gx = e([p[0] + h, p[1]]) - e([p[0] - h, p[1]]), gz = e([p[0], p[1] + h]) - e([p[0], p[1] - h]), g = Math.hypot(gx, gz); if (g < 0.4) continue; const nx = gx / g, nz = gz / g, deep = want === 'corn' ? 0.1 : 2.6;
    const rows = []; for (let i = 0; i < 4; i++) { const k = (i - 1.5) * 4.2; let q = [p[0] - nz * k, p[1] + nx * k]; for (let n = 0; n < 6; n++) { const d = e(q) - deep; q = [q[0] - nx * d, q[1] - nz * d]; } rows.push({ at: q, yaw: want === 'corn' ? Math.atan2(nx, nz) : Math.atan2(-nz, nx), along: [-nz, nx], into: [nx, nz] }); }
    const good = rows.every((R) => [-1.3, 0, 1.3].every((k) => { const q = [R.at[0] + R.along[0] * k, R.at[1] + R.along[1] * k], z = stripAt(q[0] + nx * 1.1, q[1] + nz * 1.1); return free(q) && Math.abs(e(q) - deep) < 0.45 && cropOf(z.kind) === want && z.edge > 0.6 && z.dike > 8.5 && HAMLETS.every(([a, c, r]) => Math.hypot(q[0] - a, q[1] - c) > r + 16); }));
    if (good) { best = rows; least = cost; }
  }
  found.set(key, best); return best;
}

// (the river's edge in the flood, before a door: as far out as one can stand dry)
const shoreOf = (v, way) => { let out = RING; while (out < 22 && landAt(...at(v, way, out + 0.4)) > RIVER.level + 0.08) out += 0.2; return at(v, way, out); };
const round = (v, k, of, pose) => { const [a, , c] = hearthsOut[v], w = (k / of) * 2 * PI + 0.5; return { at: [a + Math.sin(w) * 1.12, c + Math.cos(w) * 1.12], yaw: wrap(w + PI), pose, does: 'embers' }; };
const FIRE = ['warm', 'heat', 'heat', 'sit', 'fan', 'warm'];

/** What one of the eight does in village `v`, at a part of the day, by the work there is: stops, as remet-life.js has them (`does`: which words tell a mind of it), or null, indoors. */
export function farmStops(v, part, work, k) {
  const P = PLACED[v], stop = (n, pose, does, more = {}) => ({ at: P[n].at, yaw: P[n].yaw, pose, does, ...more });
  if (part === 'night') return k === 6 ? [round(v, 3, 6, 'sit')] : k === 4 ? [round(v, 1, 6, 'heat')] : null;
  if (part === 'dusk') return k < 6 ? [round(v, k, 6, FIRE[k])] : k === 6 ? [stop('seat', 'sit', 'watch')] : null;
  // water is drawn from the river when the river is at the door, and otherwise from the ditch at the field's edge
  const flood = work === 'flood', water = [{ at: flood ? shoreOf(v, P.door.way) : at(v, P.door.way, 14), yaw: P.door.yaw, pose: 'stand', secs: [5, 8], does: 'water' }, stop('door', 'stand', 'water', { secs: [7, 12], carry: 'jar' })];
  if (k === 3) return water; if (k === 4) return [stop('quern', 'grind', 'grinder')]; if (part === 'dawn') return k === 5 ? [stop('trough', 'knead', 'kneader')] : k === 6 ? [round(v, 3, 6, 'warm')] : k === 2 ? [round(v, 4, 6, 'fan')] : null;
  if (k === 6) return [stop('seat', 'sit', 'watch')];
  if (flood) return k < 2 ? [{ on: k ? -0.7 : 1.55, yaw: k ? PI / 2 : PI, pose: k ? 'haul' : 'pole', does: k ? 'netman' : 'poler' }] : k === 2 ? [stop('net', 'mend', 'mend')] : k === 5 ? [stop('trough', 'knead', 'kneader')] : [stop('floor2', 'arms', 'watch')].map((s) => ({ ...s, at: at(v, P.door.way + 0.09, RING), yaw: P.door.yaw }));
  // along the edge of the corn, or over the ploughed ground, and back
  const rows = rowsOf(v, work === 'green' ? 'bare' : 'corn'), row = (i, pose, does) => [-1.2, 0, 1.2, 0].map((n) => ({ at: [rows[i].at[0] + rows[i].along[0] * n, rows[i].at[1] + rows[i].along[1] * n], yaw: rows[i].yaw, pose, secs: [14, 26], does }));
  if (work === 'thresh') return k < 2 ? [stop(k ? 'floor2' : 'floor', 'winnow', 'winnow')] : k === 2 ? [stop('net', 'mend', 'mend')] : k === 5 ? [{ ...stop('floor', 'talk', 'gleaner', { secs: [8, 13] }), at: at(v, P.floor.way - 0.05, 10) }, { ...stop('door', 'stand', 'gleaner', { secs: [8, 13], carry: 'grain' }), at: at(v, P.trough.way + 0.09, RING) }] : null;
  const how = { green: ['hoe', 'hoer'], sow: ['sow', 'sower'], reap: ['reap', 'reaper'] }[work];
  // behind the reapers go two who gather what fell, and carry it to the threshing floor
  if (k === 5 || k === 7) { if (work !== 'reap') return k === 7 ? row(3, ...how) : [stop('trough', 'knead', 'kneader')]; const R = rows[k === 5 ? 2 : 0]; return [{ at: [R.at[0] - R.into[0] * 2.4 + R.along[0] * 1.6, R.at[1] - R.into[1] * 2.4 + R.along[1] * 1.6], yaw: R.yaw + 0.5, pose: 'glean', secs: [16, 28], does: 'gleaner' }, { at: at(v, P.floor.way + (k === 5 ? 0 : 0.07), 8.5), yaw: P.floor.yaw, pose: 'stand', secs: [5, 8], carry: 'grain', does: 'gleaner' }]; }
  return row(k, ...how);
}
/** The village a visitor is near enough to for it to have its people out, or -1. */
export const nearVillage = (a, c) => HAMLETS.findIndex(([x, z]) => Math.hypot(a - x, c - z) < 250);

/** The village's own boat of reeds, out with a net in the flood: it goes to and fro along the side toward the city, and lies by the bank toward evening. */
export function farmBoat(v) {
  const [a, c, r] = HAMLETS[v], F = PLACED[v].way, R = r * 1.12 + 25, k = { p: [0, 0, 0], yaw: 0, out: true, w: F, dir: 1, v: 0 };
  k.lay = (part, work) => { k.out = work === 'flood' && part === 'day'; k.shown = work === 'flood'; k.w = F; if (!k.out && k.shown) { const w = PLACED[v].net.way, [x, z] = shoreOf(v, w), f = [Math.cos(w), Math.sin(w)]; k.p = [x + f[0] * 1.5, RIVER.level + 0.08, z + f[1] * 1.5]; k.yaw = Math.atan2(-f[1], f[0]); } else k.go(0, 0, false); };
  k.go = (dt, t, still) => { k.p[1] = RIVER.level + 0.08 + 0.025 * Math.sin(t * 1.1); if (!k.out) return; if (Math.abs(wrap(k.w - F)) > 0.6 && Math.sign(wrap(k.w - F)) === k.dir) k.dir *= -1; k.v += ((still ? 0 : 0.5 * k.dir) - k.v) * (1 - Math.exp(-dt / 2.5)); k.w += (k.v / R) * dt; k.p[0] = a + Math.cos(k.w) * R; k.p[2] = c + Math.sin(k.w) * R; const to = Math.atan2(-Math.sin(k.w) * k.dir, Math.cos(k.w) * k.dir), d = wrap(to - k.yaw); k.yaw = dt ? wrap(k.yaw + Math.max(-0.35 * dt, Math.min(0.35 * dt, d))) : to; };
  return k;
}
