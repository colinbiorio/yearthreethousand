// hollow.mjs: CAVES, AS NUMBERS. No three, no page: the suite reads it; cave.js draws it, ../world.js stands on it.
//
// A cave is a way through the rock: points along its middle, each with how wide and how high it is there. From them every place on
// the map has a floor and a roof (field), and where the two meet is the wall. The hillside is open wherever its own face lies
// between them: so a mouth is never cut by hand, it is where the way comes out.
// True: where each of the named caves is, what it is made in, and that it was there in 974 BC. Chosen: how its passages go, and
// which of the hills of a limestone country has one that nobody has written down.
import { clamp01, hash, noise } from '../earth/lay.mjs';
const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;

/** stone: limestone, dripstone in it. lava: a tube a flow ran out of. glow: limestone with glow-worms on its roof. pool: a sinkhole with clear water under it */
export const CAVES = [
  { id: 'mammoth', name: 'Mammoth Cave', lat: 37.1872, lon: -86.1037, kind: 'stone', big: 1.35, warm: 13, dry: true, bats: 60 },
  { id: 'skocjan', name: 'the caves of Škocjan', lat: 45.6660, lon: 13.9930, kind: 'stone', big: 1.6, warm: 12, wet: true, bats: 40 },
  { id: 'postojna', name: 'Postojna Cave', lat: 45.7827, lon: 14.2037, kind: 'stone', big: 1.2, warm: 10 },
  { id: 'reed-flute', name: 'Reed Flute Cave', lat: 25.3055, lon: 110.2707, kind: 'stone', big: 1.25, warm: 20 },
  { id: 'deer', name: 'Deer Cave', lat: 4.0240, lon: 114.8250, kind: 'stone', big: 2.1, warm: 24, bats: 260 },
  { id: 'waitomo', name: 'the glow-worm caves of Waitomo', lat: -38.2608, lon: 175.1036, kind: 'glow', big: 0.95, warm: 13, wet: true },
  { id: 'xkeken', name: 'the cenote of X\'kekén', lat: 20.6607, lon: -88.2427, kind: 'pool', big: 1.4, warm: 25, wet: true, bats: 20 },
  { id: 'raufarholshellir', name: 'the lava tube of Raufarhólshellir', lat: 63.9403, lon: -21.3972, kind: 'lava', big: 1.1, warm: 3 },
  { id: 'manjanggul', name: 'the lava tube of Manjanggul', lat: 33.5283, lon: 126.7715, kind: 'lava', big: 1.4, warm: 13 },
  { id: 'verdes', name: 'the lava tube of Los Verdes', lat: 29.1606, lon: -13.4381, kind: 'lava', big: 1.1, warm: 19 },
];
// countries whose rock is limestone and full of caves: [south, north, west, east]
const KARST = [[44.9, 46.2, 13.6, 15.4], [36.6, 38.2, -87, -84.6], [24, 26.2, 105.5, 111.2], [19.9, 21.4, -90.2, -87.6], [-38.6, -38, 174.8, 175.4], [44.2, 45.2, 0.6, 2.2], [43.2, 44.2, 3, 4.2], [20.6, 21.2, 106.8, 107.6], [3.9, 4.3, 114.6, 115.1], [42.6, 43.4, -5.5, -3.2], [36.8, 38.2, 29.5, 32.5], [17.9, 18.4, -77.9, -76.9]];
export const CELL = 2400;
export const karst = (lat, lon) => KARST.some(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e);

/** the named caves of a country of the Earth, and where they stand in its numbers */
export const named = (F, far = 60000) => CAVES.map((c) => ({ ...c, at: F.to(c.lat, c.lon) })).filter((c) => Math.hypot(...c.at) < far);
/** the one that a square of a limestone country may have: the same for everyone (the squares are the Earth's, not the frame's) */
export function wildAt(F, x, z) {
  const [lat, lon] = F.from(x, z, [0, 0]); if (!karst(lat, lon)) return null;
  const di = CELL / 111195, i = Math.floor(lat / di), dj = di / Math.cos((i + 0.5) * di * Math.PI / 180), j = Math.floor(lon / dj), r = hash(i, j); if (r > 0.6) return null;
  const la = (i + 0.2 + 0.6 * hash(i + 7, j - 3)) * di, lo = (j + 0.2 + 0.6 * hash(i - 9, j + 5)) * dj; if (CAVES.some((c) => Math.hypot((c.lat - la) * 111, (c.lon - lo) * 111 * Math.cos(la * Math.PI / 180)) < 2)) return null;
  return { id: `w${i},${j}`, name: '', lat: la, lon: lo, kind: 'stone', big: 0.8 + 0.7 * hash(i + 1, j + 1), warm: 0, bats: Math.round(50 * hash(i - 4, j + 2)), wet: r < 0.25, at: F.to(la, lo) };
}

/** where on the ground it opens: a slope to go into near where it is, or, on flat land, down through the ground */
export function mouthOf(G, [x0, z0], reach = 160) {
  let best = null; for (let k = 0; k < 90; k++) {
    const r = reach * Math.sqrt(k / 90), a = k * 2.39996, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, h = G.height(x, z); if (h < 5) continue;
    const g = G.slope(x, z, 6), m = Math.hypot(...g), up = G.height(x + g[0] / (m || 1) * 40, z + g[1] / (m || 1) * 40) - h, v = Math.min(0.6, m) + 0.02 * Math.min(20, Math.max(0, up)) - r / 900 - (m > 0.8 ? m : 0); if (!best || v > best.v) best = { x, z, h, v, m, yaw: Math.atan2(g[0], g[1]) };
  }
  return best;
}

/** what a cave's own numbers are made from: r() is the next of them */
const dice = (id) => { let seed = 1; for (const ch of id) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0; let q = 0; return () => hash(seed & 0xffff, ++q * 7 + (seed >>> 16)); };
/** its mouth, and which way one goes in */
export function doorOf(G, c) { const m = mouthOf(G, c.at); return m && { ...m, yaw: m.m > 0.06 ? m.yaw : dice(c.id)() * TAU }; }

/** a cave, worked out in the ground it is in: its way, and the floor and roof of every place. ground: { height, slope } */
export function dig(G, c) {
  const m = doorOf(G, c); if (!m) return null; const r = dice(c.id); r(); const B = c.big, lava = c.kind === 'lava', way = [], yaw0 = m.yaw;
  const put = (x, z, y, w, h, o = {}) => { way.push({ x, z, y, w, h, ...o }); return way.length - 1; }, legs = [];
  // down from the open: a little before the mouth to under the hill
  let yaw = yaw0, x = m.x - Math.sin(yaw) * 7, z = m.z - Math.cos(yaw) * 7, w = 3.6 * B, h = 4.2 * B, y = G.height(x, z) - 0.15, last = put(x, z, y, w, h); const go = (d, dy, W, H, o) => { x += Math.sin(yaw) * d; z += Math.cos(yaw) * d; y += dy; const n = put(x, z, y, W, H, o); legs.push([last, n]); last = n; return n; };
  let deep = 0; for (let k = 0; k < 24 && deep < 3; k++) { go(6, -6 * 0.33, w, h); deep = G.height(x, z) - y - h > 2.5 ? deep + 1 : 0; }
  const foot = way.length - 1, under = (d, H) => { const nx = x + Math.sin(yaw) * d, nz = z + Math.cos(yaw) * d; return Math.min(y + d * 0.07, G.height(nx, nz) - H - 3) - y; }, halls = [];
  // then on, winding, narrow and wide by turns, and three halls
  const n = Math.round(16 + 8 * r()); let turn = 0;
  for (let k = 0; k < n; k++) {
    turn = turn * 0.6 + (r() - 0.5) * (lava ? 0.35 : 0.85); if (Math.abs(Math.atan2(Math.sin(yaw + turn - yaw0), Math.cos(yaw + turn - yaw0))) > 1.15) turn = -turn; yaw += turn;
    const hall = !lava && (k % 7 === 4), W = (hall ? 9 + 5 * r() : lava ? 3.6 + 1.2 * r() : 2.1 + 2.2 * r()) * (hall ? Math.min(1.7, B) : B ** 0.7), H = (hall ? 8 + 6 * r() : lava ? 3.8 + 1.4 * r() : 2.9 + 2.6 * r()) * (hall ? Math.min(1.7, B) : B ** 0.7), d = hall ? W * 1.05 : 9;
    const to = under(d, H), i = go(d, Math.max(-d * 0.3, Math.min(d * 0.05, to < 0 ? to : (r() - 0.62) * d * 0.22)), W, H, { hall }); if (hall) { halls.push(i); go(W * 0.95, 0, 3 * B ** 0.6, 3.6 * B ** 0.6); }
  }
  // a hall's water, and where the ground has fallen in over one
  const pools = []; halls.forEach((i, k) => { const p = way[i]; if (c.wet ? k < 3 : !c.dry && k === 1) { p.dip = 1.0 + 0.4 * r(); pools.push({ x: p.x, z: p.z, y: p.y - 0.12, r: p.w * 1.05 }); } });
  if (c.kind === 'pool' && halls.length) way[halls[0]].sky = 3.2;
  if (lava) { const i = foot + Math.round((n - 2) * 0.55); if (G.height(way[i].x, way[i].z) - way[i].y - way[i].h < 11) way[i].sky = 2; }
  // the legs by squares of 8 m, so that a place asks only for those by it
  const by = new Map(), S = 8, box = [Infinity, Infinity, -Infinity, -Infinity];
  legs.forEach(([a, b], k) => { const A = way[a], C = way[b], R = Math.max(A.w, C.w) * 1.7 + 1.5; const x0 = Math.min(A.x, C.x) - R, x1 = Math.max(A.x, C.x) + R, z0 = Math.min(A.z, C.z) - R, z1 = Math.max(A.z, C.z) + R; box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], z0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], z1);
    for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(z0 / S); j <= Math.floor(z1 / S); j++) { const id = i * 65536 + j; if (!by.has(id)) by.set(id, []); by.get(id).push(k); } });
  const out = [0, 0, 0];
  /** [floor, roof, how far along the way (0 at the mouth)] ; null far from it. Past its walls the roof lies under the floor */
  function field(px, pz) {
    const l = by.get(Math.floor(px / S) * 65536 + Math.floor(pz / S)); if (!l) return null; let f = 0, t = 0, gap = -Infinity, s = 0, F = Infinity, T = -Infinity, hit = false;
    const wob = lava ? 0.05 : 0.2, e = 1 + wob * (noise(px / 3.1 + 9, pz / 3.1 - 4) + 0.5 * noise(px / 1.2 - 7, pz / 1.2 + 2) - 0.75) * 2;
    for (const k of l) {
      const A = way[legs[k][0]], C = way[legs[k][1]], dx = C.x - A.x, dz = C.z - A.z, L = dx * dx + dz * dz, v = clamp01(((px - A.x) * dx + (pz - A.z) * dz) / L), g = v * v * (3 - 2 * v), d = Math.hypot(px - A.x - dx * v, pz - A.z - dz * v), W = (A.w + (C.w - A.w) * g) * e, H = A.h + (C.h - A.h) * g, u = d / W; if (u > 1.35 && d - W > 1.3) continue;
      const y1 = A.y + (C.y - A.y) * v, dip = (A.dip || 0) * (1 - g) + (C.dip || 0) * g, arch = Math.sqrt(Math.max(0, 1 - u * u)), fl = y1 + 0.3 * H * u ** (lava ? 4 : 3.4) + 0.12 * H * ss(0.62, 0.98, u) -  dip * Math.max(0, 1 - u * u * 1.25), ro = u < 1 ? y1 + 0.3 * H + 0.7 * H * arch ** (lava ? 0.8 : 0.9) : y1 + 0.3 * H - (u - 1) * H;
      if (ro > fl) { hit = true; F = Math.min(F, fl); T = Math.max(T, ro); }
      if (ro - fl > gap) { gap = ro - fl; f = fl; t = ro; s = k + v; }
    }
    if (gap === -Infinity) return null; if (hit) { f = F; t = T; }
    // the rock's own unevenness, none where floor and roof meet
    const k = clamp01((t - f) / 3); if (k > 0) { f += k * (noise(px / 2.3, pz / 2.3 + 31) - 0.5) * (lava ? 0.18 : 0.42); t += k * ((noise(px / 3.7 + 17, pz / 3.7) - 0.5) * (lava ? 0.3 : 1.3) + (noise(px / 1.1, pz / 1.1 - 5) - 0.5) * (lava ? 0.1 : 0.35)); }
    for (const p of skies) { const d = Math.hypot(px - p.x, pz - p.z), R = p.sky * e; if (d < R * 1.5 && t > f) t = Math.max(t, t + (p.top - t) * (1 - ss(R * 0.8, R * 1.5, d))); }
    out[0] = f; out[1] = t; out[2] = s; return out;
  }
  const skies = way.filter((p) => p.sky).map((p) => ({ ...p, top: G.height(p.x, p.z) + 6 }));
  let sOpen = 0; while (sOpen < way.length - 1 && G.height(way[sOpen].x, way[sOpen].z) <= way[sOpen].y + way[sOpen].h) sOpen++; sOpen = Math.max(0, sOpen - 1);          // (the last of its points with the sky over it)
  const cave = {
    ...c, mouth: { x: m.x, z: m.z, y: m.h, yaw: yaw0 }, way, legs, foot, halls, pools, box, field, skies, long: legs.length, sOpen,
    /** the ground is open there, or by the edge of it: nothing grows in the way */
    gapes(px, pz) { for (let k = 0; k <= sOpen + 1; k++) if (Math.hypot(way[k].x - px, way[k].z - pz) < way[k].w + 3) return true; return skies.some((p) => Math.hypot(p.x - px, p.z - pz) < p.sky + 2); },
    /** is a point in the hollow of it? (`by`: m kept from floor and roof) */
    in(px, py, pz, by9 = 0) { const o = field(px, pz); if (!o || o[1] - o[0] < 0.05 || py < o[0] - 0.8 + by9 * 4) return false; const g = G.height(px, pz); return g < o[1] ? g > o[0] - 0.05 && py < g + 0.4 : py < o[1] - by9; },
    /** a body in it, or stepping into it: null where the ground's own face is what it stands on; else [floor, roof], and it is held off the walls */
    solve(p, tall, rad) {
      if (cave.posts) for (const g of cave.posts.get(Math.round(p[0] / 2) * 65536 + Math.round(p[2] / 2)) || []) { const dx = p[0] - g[0], dz = p[2] - g[2], d = Math.hypot(dx, dz), r = rad + g[4] * 0.8; if (d < r && p[1] < g[1] + g[3] * 0.8 && p[1] > g[1] - 1) { p[0] = g[0] + (d > 1e-4 ? dx / d : 1) * r; p[2] = g[2] + (d > 1e-4 ? dz / d : 0) * r; } }
      for (let k = 0; k < 5; k++) {
        const o = field(p[0], p[2]); if (!o) return null; const g = G.height(p[0], p[2]), open = g <= o[1] && g > o[0], f = o[0], t = o[1];
        if (g <= f || t - f < 0.05) { if (k === 0) return null; } else if (!open && p[1] > (t + g) / 2) return null; else if (open && p[1] > g + 0.6) return null;
        if (open || t - f >= tall + 0.1) { const wall = open ? null : t; if (!open || k) return [f, wall ?? Infinity]; return [f, Infinity]; }
        // too low to stand in: back to where it is higher
        const e = 0.25, room = (x9, z9) => { const u = field(x9, z9); return u ? u[1] - u[0] : -3; }, gx = room(p[0] + e, p[2]) - room(p[0] - e, p[2]), gz = room(p[0], p[2] + e) - room(p[0], p[2] - e), l = Math.hypot(gx, gz) || 1; p[0] += gx / l * 0.12; p[2] += gz / l * 0.12;
      }
      const o = field(p[0], p[2]); return o ? [o[0], Math.max(o[1], o[0] + tall)] : null;
    },
  };
  return cave;
}
/** those that stand and are thick enough to be walked round, by squares of 2 m */
export function postsOf(L) { const m = new Map(); for (const g of L) if (g[5] > 0 && g[4] > 0.16) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.round(g[0] / 2) + a) * 65536 + Math.round(g[2] / 2) + b; if (!m.has(k)) m.set(k, []); m.get(k).push(g); } return m; }
/** what hangs and stands in it: [x, y, z, long, thick, up (1) or down (-1), tint] each; and where the floor goes on under water */
export function growths(cave, lite = false) {
  const L = []; if (cave.kind === 'lava') return L; const S = lite ? 1.7 : 1.15, [x0, z0, x1, z1] = cave.box, start = cave.foot - 2;
  for (let i = Math.floor(x0 / S); i < x1 / S; i++) for (let j = Math.floor(z0 / S); j < z1 / S; j++) {
    const r = hash(i + 4000, j - 900), x = (i + 0.15 + 0.7 * hash(i, j + 77)) * S, z = (j + 0.15 + 0.7 * hash(i - 55, j)) * S, o = cave.field(x, z); if (!o || o[2] < start) continue; const [f, t] = o, gap = t - f; if (gap < 1.6 || cave.skies.some((p) => Math.hypot(p.x - x, p.z - z) < p.sky * 2)) continue;
    const rich = ss(0.42, 0.75, noise(x / 9 + 3, z / 9)) * (cave.dry ? 0.25 : 1), mid = cave.pools.some((p) => Math.hypot(p.x - x, p.z - z) < p.r && f < p.y - 0.2), hall = gap > 6; if (r > 0.12 + 0.75 * rich) continue;
    // (the way itself is kept clear of what stands)
    const leg = Math.min(cave.legs.length - 1, Math.floor(o[2])), clear = [-1, 0, 1].every((e) => { const g = cave.legs[leg + e]; if (!g) return true; const A = cave.way[g[0]], C = cave.way[g[1]], dx = C.x - A.x, dz = C.z - A.z, v = clamp01(((x - A.x) * dx + (z - A.z) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - A.x - dx * v, z - A.z - dz * v) > 1.5; });
    const q = hash(i + 13, j + 29), long = Math.min(gap * 0.6, (0.25 + 2.6 * q ** 3) * (hall ? 1.7 : 1)), thick = 0.035 + 0.055 * long * (0.6 + 0.8 * hash(i, j)), tint = hash(i - 3, j + 8);
    if (q > 0.955 && gap < 11 && !mid && gap > 2.4 && clear) { L.push([x, t + 0.3, z, gap * 0.56 + 0.3, 0.16 + 0.05 * gap, -1, tint], [x, f - 0.25, z, gap * 0.56 + 0.25, 0.2 + 0.055 * gap, 1, tint]); continue; }
    L.push([x, t + 0.4, z, long + 0.4, thick, -1, tint]); if (q > 0.45 && clear && !mid && gap > 2.6 && long > 0.35) L.push([x, f - 0.15, z, long * 0.55 + 0.1, thick * 1.7, 1, tint]);
  }
  return L;
}
