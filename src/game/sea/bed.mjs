// bed.mjs: WHAT LIVES WHERE UNDER THE SEA, as numbers. No three, no page: the suite reads it; under.js draws it.
//
// Coral reefs stand where the water is warm the whole year and light comes to the bottom; forests of kelp where it is cold and
// there is rock to hold; meadows of sea grass in the Mediterranean. The light goes with depth, the red of it first: by two hundred
// metres nothing can grow by it, by a thousand there is none, and what light there is down there is made by what lives there.
// The hot springs of the deep are where they have been found. True: where each stands and how deep. Chosen: which coral stands
// on which stone, and which shoal passes.
import { clamp01, hash, noise, warmth } from '../earth/lay.mjs';

const ss = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }, within = (l, lat, lon) => l.find(([s, n, w, e]) => lat > s && lat < n && lon > w && lon < e);
// where a cold current runs up a coast, and where a warm one keeps the north open: [south, north, west, east, by how much]
const RUNS = [[-32, -4, -86, -70, -7], [-34, -10, 5, 18.6, -7], [14, 33, -22, -8.5, -4], [22.5, 48, -135, -110, -5], [50, 72, -25, 32, 7.5], [30, 46, -6, 36.5, 3]];
const MED = [[30, 46, -6, 36.5]], RED = [[12.6, 30, 32, 43.4]], TALL = [[22, 61, -172, -110], [-56, -28, -180, 180]];
/** how warm the sea's face is over the year (C) */
export function seaWarm(lat, lon) { const r = within(RUNS, lat, lon); return Math.max(-1.6, Math.min(29, warmth(lat, 0) + 0.6 + (r ? r[4] : 0))); }
/** and `d` m down: by a thousand it is near freezing everywhere, but where the sea has a sill at its door */
export function warmAt(lat, lon, d) { const top = seaWarm(lat, lon), low = within(MED, lat, lon) ? 13 : within(RED, lat, lon) ? 21.5 : 2; return top <= low ? top : low + (top - low) * Math.exp(-Math.max(0, d - 40) / 260); }

/** what grows on the bottom `d` m down, 0..1 each. steep: rise over run */
export function bedAt(lat, lon, d, steep = 0) {
  const warm = seaWarm(lat, lon), rock = ss(0.05, 0.3, steep);
  return { warm, reef: ss(20.6, 22.4, warm) * ss(0.9, 2.4, d) * (1 - ss(28, 62, d)), kelp: ss(2, 5, warm) * (1 - ss(16.5, 19, warm)) * ss(2.2, 5, d) * (1 - ss(20, 32, d)) * (0.45 + 0.55 * rock), tall: !!within(TALL, lat, lon),
    grass: (within(MED, lat, lon) ? 1 : ss(17, 20, warm) * (1 - ss(20.4, 21.4, warm)) * 0.5) * ss(1.2, 3, d) * (1 - ss(24, 38, d)) * (1 - rock) };
}
/** the light of the day that comes `d` m down, by its colours, to an eye that gets used to the dark */
export const FADE = [0.13, 0.026, 0.0125];
export const lightAt = (d) => FADE.map((k) => Math.exp(-k * Math.max(0, d)));
export const zoneOf = (d) => (d < 200 ? 'sunlit' : d < 1000 ? 'twilight' : 'midnight');
/** how far one sees down there (m) */
export const clearAt = (lat, lon) => { const w = seaWarm(lat, lon); return 20 + 26 * ss(12, 24, w); };

/** the hot springs of the deep, where they are known to be: black smokers, and one city of white towers that is far older than 974 BC */
export const VENTS = [
  { id: 'lost-city', name: 'the Lost City', lat: 30.124, lon: -42.12, white: true }, { id: 'tag', name: 'the smokers of the Mid-Atlantic Ridge', lat: 26.137, lon: -44.826 }, { id: 'rainbow', name: 'the Rainbow field', lat: 36.23, lon: -33.9 },
  { id: 'east-pacific', name: 'the smokers of the East Pacific Rise', lat: 9.84, lon: -104.29, worms: true }, { id: 'endeavour', name: 'the Endeavour field', lat: 47.95, lon: -129.1, worms: true }, { id: 'kairei', name: 'the Kairei field', lat: -25.32, lon: 70.04 }, { id: 'loki', name: 'Loki\'s Castle', lat: 73.55, lon: 8.16 }];
/** those in a country of the Earth: with where they stand in its numbers */
export const ventsBy = (F, far = 90000) => VENTS.map((v) => ({ ...v, at: F.to(v.lat, v.lon) })).filter((v) => Math.hypot(...v.at) < far);

// ---- the bottom, a piece at a time: the same for everyone
export const PIECE = 16, KINDS = ['stag', 'table', 'brain', 'fan', 'tube', 'kelp', 'weed', 'grass', 'stone'];
/** what stands in piece (i, j): { kind: [x, y, z, size, turn, tint, long, ...] }; ground: { height, slope, frame } */
export function pieceOf(ground, i, j, step = 1) {
  const out = {}, S = PIECE, x0 = i * S, z0 = j * S, ll = ground.frame.from(x0 + S / 2, z0 + S / 2, [0, 0]), mid = -ground.height(x0 + S / 2, z0 + S / 2); if (mid < -6) return out;
  const put = (k, ...v) => (out[k] ||= []).push(...v), b0 = bedAt(ll[0], ll[1], Math.max(3, Math.min(25, mid)), 0.2), shallow = mid < 90;
  const cell = (b0.reef > 0.05 ? 0.92 : b0.kelp > 0.05 ? 1.5 : 1.1) * step, n = shallow ? Math.floor(S / cell) : 0;
  for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) {
    const gi = i * 97 + a, gj = j * 97 + c, r = hash(gi, gj), x = x0 + (a + hash(gi, gj + 7e5)) * cell, z = z0 + (c + hash(gi + 7e5, gj)) * cell, y = ground.height(x, z), d = -y; if (d < 0.9) continue;
    const g = ground.slope(x, z, 1), steep = Math.hypot(...g), b = bedAt(ll[0], ll[1], d, steep), q = hash(gi + 31, gj - 77), turn = q * 6.2832, tint = hash(gi - 5, gj + 13);
    // a reef stands in heads and ridges with sand between them
    const head = ss(0.33, 0.56, noise(x / 13 + 40.5, z / 13 - 8.2) * 0.65 + noise(x / 4.3, z / 4.3 + 71) * 0.35 + 0.12 * ss(0.1, 0.5, steep));
    if (r < b.reef * head * 0.95) { const w = hash(gi + 900, gj + 41), k = d > 26 ? (w < 0.4 ? 'fan' : w < 0.7 ? 'tube' : w < 0.88 ? 'brain' : 'table') : w < 0.36 ? 'stag' : w < 0.52 ? 'table' : w < 0.74 ? 'brain' : w < 0.88 ? 'fan' : 'tube', size = (0.5 + 1.1 * q * q) * (k === 'table' ? 1.25 : 1) * Math.min(1, 0.35 + d * 0.16); put(k, x, y - 0.05, z, size, turn, tint, 0); }
    else if (r < b.kelp * ss(0.3, 0.6, noise(x / 24 + 3, z / 24) + 0.16) * 0.8) { if (b.tall) put('kelp', x, y, z, 0.9 + 0.5 * q, turn, tint, d < 32 ? d + 1.5 + 5 * q : d * 0.8); else put('weed', x, y, z, 1, turn, tint, Math.min(d - 0.3, 1.1 + 1.6 * q)); }
    else if (r < b.grass * ss(0.3, 0.55, noise(x / 19 + 9, z / 19) + 0.1)) { put('grass', x, y, z, 1, turn, tint, 0.5 + 0.55 * q); }
    else if (r > 0.985 - 0.05 * ss(0.15, 0.6, steep)) put('stone', x, y - 0.1, z, 0.25 + 0.9 * q * q, turn, tint, 0);
  }
  if (!shallow) for (let a = 0; a < 3; a++) { const r = hash(i * 7 + a, j * 13 + 5), x = x0 + r * S, z = z0 + hash(i * 7 + a, j * 13 + 90) * S; if (r < 0.55) put('stone', x, ground.height(x, z) - 0.1, z, 0.2 + 1.4 * r * r, r * 40, r, 0); }
  return out;
}

// ---- who passes. Each: how long (m), how many, how it is made, how fast (m/s), its colours (back, side, belly), how deep
export const FOLK = {
  chromis: { long: 0.13, n: [26, 46], shape: 'fish', tall: 0.42, v: 0.35, hue: [[0.10, 0.50, 0.46], [0.24, 0.72, 0.62], [0.5, 0.8, 0.7]], over: [0.5, 1.6], wide: 1.5 }, anthias: { long: 0.13, n: [24, 44], shape: 'fish', tall: 0.36, v: 0.4, hue: [[0.85, 0.28, 0.10], [0.95, 0.42, 0.18], [0.95, 0.6, 0.5]], over: [0.4, 2.2], wide: 1.8 },
  tang: { long: 0.22, n: [7, 16], shape: 'fish', tall: 0.6, v: 0.6, hue: [[0.9, 0.72, 0.05], [0.95, 0.8, 0.10], [0.95, 0.85, 0.3]], over: [0.6, 2.5], wide: 2.4 }, surgeon: { long: 0.28, n: [5, 14], shape: 'fish', tall: 0.52, v: 0.6, hue: [[0.02, 0.06, 0.24], [0.04, 0.16, 0.6], [0.1, 0.25, 0.6]], over: [0.7, 3], wide: 3 },
  parrot: { long: 0.5, n: [2, 6], shape: 'fish', tall: 0.36, v: 0.6, hue: [[0.05, 0.36, 0.36], [0.12, 0.52, 0.5], [0.6, 0.35, 0.4]], over: [0.5, 1.4], wide: 3 }, wrasse: { long: 0.24, n: [4, 9], shape: 'fish', tall: 0.3, v: 0.5, hue: [[0.32, 0.14, 0.05], [0.72, 0.30, 0.07], [0.8, 0.5, 0.25]], over: [0.6, 3], wide: 3 },
  sardine: { long: 0.2, n: [110, 170], shape: 'fish', tall: 0.24, v: 1.1, hue: [[0.03, 0.10, 0.14], [0.5, 0.58, 0.62], [0.85, 0.88, 0.9]], deep: [4, 34], wide: 3.4 }, tuna: { long: 1.7, n: [4, 10], shape: 'fish', tall: 0.27, v: 3, hue: [[0.02, 0.05, 0.12], [0.35, 0.42, 0.48], [0.75, 0.78, 0.8]], deep: [8, 80], wide: 6 },
  reefshark: { long: 1.6, n: [1, 2], shape: 'shark', tall: 0.17, v: 0.9, hue: [[0.20, 0.19, 0.16], [0.30, 0.29, 0.25], [0.7, 0.7, 0.66]], over: [1.2, 4], wide: 4 }, turtle: { long: 1.1, n: [1, 1], shape: 'turtle', tall: 0.3, v: 0.5, hue: [[0.16, 0.13, 0.05], [0.24, 0.20, 0.09], [0.6, 0.55, 0.36]], over: [1, 5], wide: 2 },
  dolphin: { long: 2.4, n: [4, 9], shape: 'dolphin', tall: 0.2, v: 3.4, hue: [[0.08, 0.10, 0.13], [0.24, 0.27, 0.30], [0.62, 0.62, 0.62]], deep: [3, 22], wide: 5 }, whale: { long: 25, n: [1, 2], shape: 'whale', tall: 0.16, v: 2, hue: [[0.07, 0.11, 0.15], [0.12, 0.17, 0.22], [0.2, 0.25, 0.29]], deep: [16, 70], wide: 26 },
  sperm: { long: 15, n: [1, 1], shape: 'sperm', tall: 0.2, v: 1.8, hue: [[0.05, 0.05, 0.055], [0.09, 0.09, 0.10], [0.16, 0.16, 0.17]], deep: [250, 900], wide: 10 }, jelly: { long: 0.5, n: [6, 16], shape: 'jelly', tall: 0.8, v: 0.12, hue: [[0.55, 0.62, 0.72], [0.62, 0.7, 0.8], [0.7, 0.75, 0.85]], deep: [12, 300], wide: 12 },
  lantern: { long: 0.09, n: [50, 90], shape: 'fish', tall: 0.26, v: 0.5, glow: [0.25, 0.65, 1.0], hue: [[0.02, 0.02, 0.03], [0.10, 0.12, 0.15], [0.12, 0.14, 0.18]], deep: [220, 1300], wide: 6 }, comb: { long: 0.3, n: [4, 10], shape: 'jelly', tall: 0.9, v: 0.1, glow: [0.2, 0.9, 0.75], hue: [[0.03, 0.05, 0.08], [0.05, 0.07, 0.10], [0.05, 0.07, 0.10]], deep: [350, 6000], wide: 13 },
  angler: { long: 0.35, n: [1, 1], shape: 'angler', tall: 0.7, v: 0.12, glow: [0.45, 1.0, 0.8], hue: [[0.03, 0.022, 0.02], [0.045, 0.034, 0.03], [0.05, 0.04, 0.035]], deep: [900, 4500], wide: 2 }, rattail: { long: 0.7, n: [1, 3], shape: 'fish', tall: 0.16, v: 0.35, hue: [[0.10, 0.09, 0.09], [0.17, 0.15, 0.15], [0.2, 0.18, 0.18]], over: [0.4, 1.4], wide: 3 },
};
/** the shoals of a wide square of the sea (WIDE m a side): [{ id, who, x, z, d (how deep, or null: `over` m over the bottom), over, n, seed }] ; eye: how deep the one who looks is */
export const WIDE = 56;
const REEF = ['chromis', 'anthias', 'tang', 'chromis', 'surgeon', 'parrot', 'wrasse', 'anthias', 'chromis', 'tang', 'anthias', 'surgeon', 'chromis', 'parrot', 'wrasse', 'anthias', 'tang', 'chromis', 'anthias', 'surgeon'];
export function shoalsOf(ground, i, j, deep = 0) {
  const cx = (i + 0.5) * WIDE, cz = (j + 0.5) * WIDE, ll = ground.frame.from(cx, cz, [0, 0]), D = -ground.height(cx, cz); if (D < 1.6) return [];
  const b = bedAt(ll[0], ll[1], D, 0.1), out = [], low = Math.max(0, Math.floor(deep / 60));
  const add = (who, k, u) => { const f = FOLK[who], x = i * WIDE + hash(i * 31 + k, j + 5e4) * WIDE, z = j * WIDE + hash(i + 5e4, j * 31 + k) * WIDE, here = -ground.height(x, z); if (here < 1.4 || (f.long > 1 && here < f.long * 1.3 + 3)) return; const o = { id: `${who}${i},${j},${k}`, who, x, z, n: Math.round(f.n[0] + (f.n[1] - f.n[0]) * u), seed: u * 1000 + k, over: null, d: null };
    if (f.over) o.over = f.over[0] + (f.over[1] - f.over[0]) * u; else { const a = Math.max(f.deep[0], low * 60 - 25), z1 = Math.min(f.deep[1], here - 2 - f.long * 0.4, low * 60 + 85); if (z1 <= a) return; o.d = a + (z1 - a) * hash(i + k * 17, j - low * 3); } out.push(o); };
  const r = (k) => hash(i * 113 + k * 7, j * 59 - k * 3);
  if (deep < 90 && b.reef > 0.12) REEF.forEach((w, k) => { if (r(k + 60) < 0.4 + 0.5 * b.reef) add(w, k + 60, r(k + 100)); });
  if (deep < 90 && b.reef > 0.12) { if (r(20) < 0.2) add('reefshark', 20, r(21)); if (r(22) < 0.18) add('turtle', 22, r(23)); }
  if (deep < 90 && b.reef <= 0.12 && b.warm > 3) { if (r(1) < 0.4) add('wrasse', 1, r(2)); }
  if (deep < 110 && D > 9) { if (r(3) < 0.3) add('sardine', 3, r(4)); if (D > 25 && r(5) < 0.1) add('tuna', 5, r(6)); if (D > 12 && b.warm > 8 && r(7) < 0.07) add('dolphin', 7, r(8)); if (D > 60 && r(9) < 0.035) add('whale', 9, r(10)); if (D > 14 && r(11) < 0.18) add('jelly', 11, r(12)); }
  if (deep >= 110 && deep < 330 && r(11) < 0.3) add('jelly', 11, r(12));
  if (deep > 160) { if (deep < 1400 && r(13 + low) < 0.42) add('lantern', 13 + low, r(14)); if (deep > 300 && r(15 + low) < 0.45) add('comb', 15 + low, r(16)); if (deep > 850 && deep < 4600 && r(17 + low) < 0.16) add('angler', 17 + low, r(18)); if (deep < 1000 && r(19 + low) < 0.03) add('sperm', 19 + low, r(24)); if (D - deep < 60 && r(25) < 0.4) add('rattail', 25, r(26)); }
  return out;
}

/** what is said on the way down, each once: [m, words] */
export const DOWN = [[40, 'forty metres · red is gone from the light'], [200, 'two hundred metres · too little light for anything to grow by'], [1000, 'a thousand metres · no daylight has ever come here · what shines is alive'], [4000, 'four kilometres down · the floor of most of the sea is about here']];
export function depthLine(d, lat, lon) { return d < 1 ? '' : `${d < 100 ? Math.round(d) : Math.round(d / 5) * 5} m under the sea · ${Math.round(warmAt(lat, lon, d))} °C`; }
