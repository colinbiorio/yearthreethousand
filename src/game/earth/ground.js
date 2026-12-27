// ground.js: THE EARTH'S GROUND ABOUT AN ANCHOR, as numbers, from the squares the server lit (light.mjs). No three, no page but `fetch`
// and the browser's own inflate: the suite hands it both. land.js draws the very heights a foot stands on.
//
// height(x, z): the finest grid, 4 m apart, cut in the same two triangles it is drawn as; each corner is the survey's height there
// (a smooth reading of the deepest square come so far), and the grain of the ground under it.
import { depthOf, HEAD, LIFT, SIDE, clamp01, dryAt, frameOf, noise, pxOf, pyOf, unpackRaw, warmth } from './lay.mjs';
import { STEEP, SWIM } from '../island/ground.js';
import { levelled } from '../plinth.js';
import { seaWarm } from '../sea/bed.mjs';
import { cityBy } from './cities.mjs';          // TYRE: a city that stands on this ground; BABYLON: one by a river far over the sea is let down (`lift`) until its water lies at nought

export const FINE = 4;
// WHERE THE SURVEY SAYS NOTHING OF THE SEA. Its finer squares (depth 10 and on) mostly know the land alone: over the sea they are nought, or stripes
// of nonsense. The shallower ones have the sea's true floor (ETOPO1 and what was sounded since). So a fine square says which of its points
// it knows nothing of, and there the floor is read from depth 9.
export const SEAZ = 9;
export function blanksOf(h, z) { if (z < 10) return null; let n = 0; for (let k = 0; k < h.length; k++) if (h[k] === 0) n++; if (n < 24) return null; const o = new Uint8Array(h.length), wild = n > h.length * 0.2; for (let k = 0; k < h.length; k++) o[k] = h[k] === 0 || (wild && h[k] < -40) ? 1 : 0; return o; }
// what lies level and is no lake: the shelves of ice about Antarctica, and the ice inland, where no water stands open the whole year
export const frozen = (la, up) => la < -62 || warmth(la, up) < -17;
// WHERE THE SURVEY IS TORN. Down the meridian of nought through Antarctica its pictures were sewn together badly, and a strip a hundred metres
// wide falls eight kilometres into the ice. No ice stands so steep: what lies between two such falls is laid level from the one side to the other.
export function sewn(h, z, y) {
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / 2 ** z))) * 180 / Math.PI; if (lat > -60 || z < 6) return h; const m = 40075017 * Math.cos(lat * Math.PI / 180) / 2 ** z / SIDE, T = Math.min(450, 5 * m + 60);
  for (let j = 0; j < SIDE; j++) {
    const o = j * SIDE; for (let i = 1; i < SIDE; i++) {
      if (Math.abs(h[o + i] - h[o + i - 1]) <= T) continue; let b = i; for (let k = i + 1; k < Math.min(SIDE, b + 14); k++) if (Math.abs(h[o + k] - h[o + k - 1]) > T) b = k;          // from the first fall to the last of the climb
      let p = Math.max(0, i - 4), q = Math.min(SIDE - 1, b + 3); if (p < 12) p = -1; if (q > SIDE - 13) q = SIDE; if (p < 0 && q >= SIDE) break; const u = p < 0 ? h[o + q] : h[o + p], v = q >= SIDE ? u : h[o + q];
      for (let k = Math.max(0, p); k < q; k++) h[o + k] = u + (v - u) * (k - p) / (q - p); i = q;
    }
  }
  return h;
}
const inflate = async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());

export function createEarthGround({ lat, lon, get = (key) => fetch(`/api/earth/${key}`, { signal: AbortSignal.timeout(15000) }), open = inflate, onCome = () => {} }) {
  const F = frameOf(lat, lon), deep = depthOf(0, lat), dry = dryAt(lat, lon), town = cityBy(F), lift = dry ? LIFT : town?.lift || 0, squares = new Map(), asked = new Map(), ll = [0, 0]; let failed = 0, version = 0;
  const id = (z, x, y) => z * 1e10 + x * 1e5 + y;
  // a square, or null (it is asked for, and onCome says when it is there)
  function square(z, x, y, ask = true) {
    const n = 2 ** z, xx = ((x % n) + n) % n; if (y < 0 || y >= n) return null; const k = id(z, xx, y), s = squares.get(k);
    if (s) { s.t = version; return s; }
    if (ask && !asked.has(k)) {
      const job = { tries: 0 }; asked.set(k, job);
      const go = async () => {
        try {
          const r = await get(`${z}/${xx}/${y}`); if (!r.ok) throw new Error(String(r.status)); const b = new Uint8Array(await r.arrayBuffer()); if (b[0] !== 89 || b[1] !== 51) throw new Error('not a square');
          const q = unpackRaw(await open(b.subarray(HEAD)), new DataView(b.buffer, b.byteOffset, HEAD).getFloat32(4, true)); q.t = version; sewn(q.h, z, y); if (!dry) q.none = blanksOf(q.h, z); squares.set(k, q); asked.delete(k); version++;
          if (squares.size > 160) { const old = [...squares].sort((a, c) => a[1].t - c[1].t).slice(0, 40); for (const [o] of old) squares.delete(o); }
          onCome(z, xx, y);
        } catch (e) { failed++; if (++job.tries < 6) setTimeout(go, 700 * 2 ** job.tries); else setTimeout(() => asked.delete(k), 30000); }
      };
      go();
    }
    return null;
  }
  /** asked for again and again, and it does not come: a shallower one is read there */
  const lost = (z, x, y) => { const n = 2 ** z; return (asked.get(id(z, ((x % n) + n) % n, y))?.tries || 0) > 3; };
  // one height of a depth's great map, by its pixel; NaN where it has not come
  let ls = null, lz = -1, lx = 0, ly = 0;
  const at = (z, i, j) => { const x = Math.floor(i / SIDE), y = Math.floor(j / SIDE); if (z !== lz || x !== lx || y !== ly || !ls) { ls = square(z, x, y, false); lz = z; lx = x; ly = y; } return ls ? ls.h[(j - y * SIDE) * SIDE + i - x * SIDE] : NaN; };
  const lakeIn = (z, i, j) => { at(z, i, j); return ls ? ls.lake[(j - ly * SIDE) * SIDE + i - lx * SIDE] : 0; };
  // how much of what is round a point the survey knows nothing of there: 0 land .. 1 open sea
  function blank(z, la, lo) {
    const X = pxOf(z, lo) - 0.5, Y = pyOf(z, la) - 0.5, i = Math.round(X), j = Math.round(Y), f = X - i, g = Y - j, a = [0.5 * (0.5 - f) ** 2, 0, 0.5 * (0.5 + f) ** 2], b = [0.5 * (0.5 - g) ** 2, 0, 0.5 * (0.5 + g) ** 2]; a[1] = 1 - a[0] - a[2]; b[1] = 1 - b[0] - b[2]; let m = 0;
    for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const v = at(z, i + p - 1, j + q - 1); if (v !== v) { square(z, lx, ly); m += a[p] * b[q]; } else if (ls.none && ls.none[(j + q - 1 - ly * SIDE) * SIDE + i + p - 1 - lx * SIDE]) m += a[p] * b[q]; }
    return m;
  }
  /** the floor of the sea there, from the shallower squares */
  function floorOf(la, lo) {
    for (let z = SEAZ; z >= 0; z--) {
      const X = pxOf(z, lo) - 0.5, Y = pyOf(z, la) - 0.5, i = Math.round(X), j = Math.round(Y), f = X - i, g = Y - j, a0 = 0.5 * (0.5 - f) ** 2, a2 = 0.5 * (0.5 + f) ** 2, a1 = 1 - a0 - a2, b0 = 0.5 * (0.5 - g) ** 2, b2 = 0.5 * (0.5 + g) ** 2, b1 = 1 - b0 - b2;
      const s = b0 * (a0 * at(z, i - 1, j - 1) + a1 * at(z, i, j - 1) + a2 * at(z, i + 1, j - 1)) + b1 * (a0 * at(z, i - 1, j) + a1 * at(z, i, j) + a2 * at(z, i + 1, j)) + b2 * (a0 * at(z, i - 1, j + 1) + a1 * at(z, i, j + 1) + a2 * at(z, i + 1, j + 1));
      if (s === s) return s; if (z === SEAZ) square(z, Math.floor(i / SIDE), Math.floor(j / SIDE));
    }
    return -30;
  }
  /** the survey's height at a place, read smoothly (a quadratic B-spline over 3 x 3) at a depth, or a shallower one where that has not come; out[1]: still water there */
  const out = [0, 0, 0];
  function survey(la, lo, z) {
    for (; z >= 0; z--) {
      const X = pxOf(z, lo) - 0.5, Y = pyOf(z, la) - 0.5, i = Math.round(X), j = Math.round(Y), f = X - i, g = Y - j; let s = 0;
      const a0 = 0.5 * (0.5 - f) ** 2, a2 = 0.5 * (0.5 + f) ** 2, a1 = 1 - a0 - a2, b0 = 0.5 * (0.5 - g) ** 2, b2 = 0.5 * (0.5 + g) ** 2, b1 = 1 - b0 - b2;
      s += b0 * (a0 * at(z, i - 1, j - 1) + a1 * at(z, i, j - 1) + a2 * at(z, i + 1, j - 1)); s += b1 * (a0 * at(z, i - 1, j) + a1 * at(z, i, j) + a2 * at(z, i + 1, j)); s += b2 * (a0 * at(z, i - 1, j + 1) + a1 * at(z, i, j + 1) + a2 * at(z, i + 1, j + 1));
      if (s === s && z >= 10 && !dry) {
        const m = blank(z, la, lo); if (m > 0) {
          // the land's own points round it, and the sea's floor; from the shore the bottom goes down over a hundred metres or so, as far as the coarser squares know of land
          let l = 0, w = 0; if (m < 0.999) for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const v = at(z, i + p, j + q); if (!(ls.none && ls.none[(j + q - ly * SIDE) * SIDE + i + p - lx * SIDE])) { const k = (p < 0 ? a0 : p ? a2 : a1) * (q < 0 ? b0 : q ? b2 : b1); l += v * k; w += k; } }
          let f = m; for (const y of [12, 11]) if (y < z) f *= blank(y, la, lo) ** 0.7; const bed = floorOf(la, lo); out[0] = l + Math.min(bed, -1.6 - 1.4 * f) * f; out[1] = 0; out[2] = z; return out;
        }
      }
      // some coasts were measured from the air, with the sea's own face written down as a metre or two of land: where the coarser squares know deep water, it is water
      if (s > 0 && s < 2.8 && z >= 11 && !dry) { const bed = floorOf(la, lo), k = clamp01((-bed - 2) / 2.5) * clamp01((2.8 - s) / 0.6); if (k > 0) { out[0] = s + (Math.min(bed, -1.6) - s) * k; out[1] = 0; out[2] = z; return out; } }
      if (s === s) { out[0] = s; out[1] = z >= 9 && !frozen(la, s) ? lakeIn(z, i, j) : 0; out[2] = z; return out; }
    }
    out[0] = -30; out[1] = 0; out[2] = -1; return out;
  }
  /** a corner of a grid `S` apart at (x, z): [height, still water, how deep the reading went] */
  function corner(x, z, S, depth) {
    F.from(x, z, ll); survey(ll[0], ll[1], depth); let h = out[0];
    if (!out[1]) {
      // the grain: rises and hollows finer than the survey, as much as the ground is broken there; none under the tide's reach
      let g = 0, a = 1; for (let w = 150; w > S * 2.2; w *= 0.46) { g += a * (noise(x / w + 71.3, z / w - 12.7) - 0.5) * w * 0.042; a *= 0.92; }
      const land = clamp01((Math.abs(h) - 0.4) / 5); h += g * land * (h < 0 ? 0.5 : 1);
    }
    // warm shallows: the reef builds knolls and ridges up toward the light
    if (!dry && h < -3 && h > -60 && S < 60 && seaWarm(ll[0], ll[1]) > 21) { const r = (S < 30 ? noise(x / 67 + 8.2, z / 67 + 1.1) : 0.5) * 0.62 + (S < 10 ? noise(x / 25 - 3.3, z / 25 + 6.6) : 0.5) * 0.38, k = clamp01((r - 0.5) / 0.2); h += k * k * (3 - 2 * k) * Math.min(9, -h * 0.55) * clamp01((60 + h) / 25); }
    if (town) { const [q, was] = [out[1], h]; h = town.lay(x, z, h); if (h !== was) out[1] = 0; else out[1] = q; }          // TYRE
    out[0] = h + lift; return out;
  }
  // the finest corners, kept (a foot asks for the same few again and again)
  const memo = new Map(); let memoV = -1;
  const fine = (i, j) => { if (memoV !== version || memo.size > 60000) { memo.clear(); memoV = version; } const k = i * 1048576 + j; let h = memo.get(k); if (h === undefined) { h = corner(i * FINE, j * FINE, FINE, deep)[0]; memo.set(k, h); } return h; };
  const g = {
    frame: F, lift, dry, town, deep: !dry && !lift,          // (deep: its sea can be gone down into, ../sea/)
    /** CAVES (../caves/): the hollows of this ground come so far; is a point in one; and the floor there, or undefined */
    hollows: [], dug(c) { g.hollows.push(c); version++; }, gapes(x, z) { return g.hollows.some((c) => c.gapes(x, z)); }, hollow(x, y, z, by = 0) { for (const c of g.hollows) if (x > c.box[0] && z > c.box[1] && x < c.box[2] && z < c.box[3] && c.in(x, y, z, by)) return c; return null; }, stand(x, y, z) { return g.hollow(x, y + 0.4, z)?.field(x, z)[0]; },
    flats: [], corner, square, lost, earth: true,
    get version() { return version; }, get failed() { return failed; }, waiting: () => asked.size, squares: () => squares.size,
    base(x, z) {
      const gx = x / FINE, gz = z / FINE, i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, h10 = fine(i + 1, j), h01 = fine(i, j + 1);
      return fx + fz <= 1 ? ((h) => h + (h10 - h) * fx + (h01 - h) * fz)(fine(i, j)) : ((h) => h + (h01 - h) * (1 - fx) + (h10 - h) * (1 - fz))(fine(i + 1, j + 1));
    },
    height(x, z) { let h = town?.on(x, z) ? town.height(x, z) : g.base(x, z); for (const f of g.flats) h = levelled(f, x, z, h); return h; },
    slope(x, z, e = 0.5) { return [(g.height(x + e, z) - g.height(x - e, z)) / (2 * e), (g.height(x, z + e) - g.height(x, z - e)) / (2 * e)]; },
    depth(x, z) { return Math.max(0, -g.height(x, z)); },
    floor(x, z) { const h = g.height(x, z); return h < -SWIM ? -SWIM : h; },
    lakeAt(x, z) { F.from(x, z, ll); survey(ll[0], ll[1], deep); return !!out[1]; },
    warm(x, z) { return warmth(F.from(x, z, ll)[0], g.height(x, z) - lift); },
    wall(p, rad = 0.3, reach = 0.22) {
      const top = p[1] + 1.2; let best = null;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, ux = Math.cos(a), uz = Math.sin(a); for (const d of [rad, rad + reach]) if (g.height(p[0] + ux * d, p[2] + uz * d) > top) { if (!best || d < best.d) best = { d, n: [-ux, -uz] }; break; } }
      return best;
    },
    step(was, to) {
      const [sx, sz] = g.slope(to[0], to[2]), m = Math.hypot(sx, sz); if (m <= STEEP) return to;
      const ux = sx / m, uz = sz / m, up = (to[0] - was[0]) * ux + (to[2] - was[2]) * uz; return up > 0 ? [to[0] - ux * up, to[1], to[2] - uz * up] : to;
    },
    clear(from, to, above = 0.35, n = 24) { for (let i = 1; i <= n; i++) { const t = i / n; const x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t, z = from[2] + (to[2] - from[2]) * t; if (y < g.height(x, z) + above && !(g.hollows.length && g.hollow(x, y, z, 0.3))) return (i - 1) / n; } return 1; },
    /** everything under a point has come, down to the deepest: it may be stood on */
    async ready(x, z, ms = 25000) {
      F.from(x, z, ll); const [la, lo] = ll, end = Date.now() + ms;
      for (;;) { let miss = 0; for (const d of dry ? [deep, deep - 2, deep - 4] : [...new Set([deep, deep - 2, deep - 4, 12, 11, SEAZ])].filter((d) => d <= deep)) { const X = pxOf(d, lo) - 0.5, Y = pyOf(d, la) - 0.5; for (const a of [-60, 60]) for (const b of [-60, 60]) if (!square(d, Math.floor((X + a) / SIDE), Math.floor((Y + b) / SIDE))) miss++; } if (!miss) return true; if (Date.now() > end) return false; await new Promise((r) => setTimeout(r, 60)); }
    },
  };
  return g;
}
