// hours.js — what Argaman does as the light goes (argaman.js does it): `hoursOf(job, n, part, season, stops)` gives { now, stops }, the places of one
// garment for that part of the day, `now` the word for it (../../gods.mjs SEEN, `cloth now …`), or null when it goes on with its day's work.
// A stop is [x, z, which way, what its sleeves do, how long, whether it takes up a jar].
// KNOWN: most ships stayed in for the winter, though never all; murex dye was kept warm for days; the air goes out from the land by night and in the early morning, which helps a ship out. IMAGINED: all that empty clothes do with their evening.
import { FRAMES, PLACES, at, edgeAt, from } from './plan.js';

const PI = Math.PI, D = PI / 180, M = PLACES.market;
/** the four lit bowls at the corners of the market */
const BOWLS = [[-27, -31], [27, -31], [-27, 31], [27, 31]].map(([u, v]) => from(M, u * 0.94, v * 0.94));
/** four to a frame, two on either side of the bar, their sleeves over it */
export const hangAt = (k) => { const f = FRAMES[Math.floor(k / 4) % FRAMES.length], s = k % 2 ? 1 : -1, [x, z] = from(f, [-2.1, -0.7, 0.7, 2.1][k % 4], s * 0.41); return [x, z, f.yaw + (s > 0 ? PI : 0), 'hung', 999]; };
export const LIFT = 1.1;          // how high a hung one is off the ground
const quay = (deg, d) => at(deg * D, edgeAt(deg * D) - d), out = (deg) => PI / 2 - deg * D, QUAYS = [-70, -66, -54, -50, 48, 54, 60];
const FIRST = { stall: 0, carry: 7, walk: 14, dye: 19 };          // where each trade's pegs begin

export function hoursOf(job, n, part, season, stops) {
  const go = (now, ...l) => ({ now, stops: l });
  if (part === 'day') return job === 'carry' && season === 'winter' && n % 3 ? go('mend', [...quay(QUAYS[n], 6), out(QUAYS[n]) + PI, 'fold', 70], [...quay(QUAYS[n] + 1.2, 5), out(QUAYS[n]), 'idle', 14]) : { now: null, stops };
  if (part === 'dawn') {
    if (job === 'stall') { const [a, b] = stops; return go('open', [b[0], b[1], b[2], 'fold', 25], [a[0], a[1], a[2], 'fold', 45]); }
    if (job === 'carry') return season === 'winter' ? hoursOf(job, n, 'day', season, stops) : { now: 'load', stops };
    if (job === 'dye') return n < 2 ? go('early', [...stops[0].slice(0, 3), 'stir', 60], [...stops[1].slice(0, 3), 'stir', 40]) : { now: null, stops };
    const t = 43 + n * 3; return go('rise', [...quay(t, 4), out(t), 'idle', 90], [...quay(t, 4), out(t), 'fold', 12]);
  }
  if (part === 'dusk') {
    if (job === 'stall') { const [a, b] = stops, q = BOWLS.map((p) => [Math.hypot(p[0] - a[0], p[1] - a[1]), p]).sort((i, j) => i[0] - j[0])[0][1], w = Math.atan2(M.x - q[0], M.z - q[1]) + (n - 3) * 0.42, x = q[0] + Math.sin(w) * 1.9, z = q[1] + Math.cos(w) * 1.9; return go('pack', [a[0], a[1], a[2], 'fold', 45], [b[0], b[1], b[2], 'fold', 25], [x, z, w + PI, 'idle', 90]); }
    if (job === 'carry') return go('sea', [...quay(QUAYS[n], 2.4), out(QUAYS[n]), 'idle', 90], [...quay(QUAYS[n] + 2, 2.4), out(QUAYS[n] + 2), 'idle', 60]);
    if (job === 'dye' && n > 1) return go('in', [...stops[2].slice(0, 3), 'hang', 50], [stops[2][0] + 1.6, stops[2][1], stops[2][2], 'fold', 30]);
    return { now: null, stops };
  }
  if (job === 'dye' && n < 2) return go('warm', [...stops[0].slice(0, 3), 'stir', 70], [...stops[1].slice(0, 3), 'stir', 50]);
  if (job === 'walk' && n < 2) return go('watch', ...[[-79, -46], [48, 71]][n].map((t) => [...quay(t, 7), out(t), 'idle', 30]));
  return go('hung', hangAt(FIRST[job] + n - (job === 'walk' || job === 'dye' ? 2 : 0)));
}
