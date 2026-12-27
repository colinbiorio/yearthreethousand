// hours.js — what Libittu does as the light goes (libittu.js does it): `hoursOf(job, n, part, season, stops)` gives { now, stops } for one of the people
// of brick, `now` the word for it (../../gods.mjs SEEN, `brick now …`), or null when it goes on with its day's work.
// KNOWN: the third month, about June, was called the month of the brick mould, and mud brick needs the sun to dry; the sky was watched every night, and what came up just before the sun was written down.
// IMAGINED: all that people of brick do with their evening, and that they sleep as a stack.
import { PLACES } from './plan.js';

const PI = Math.PI, Y = PLACES.brickyard;
/** the fires they sit round: [u, v, the way it is open to (0 is south), how wide the ring, how many can sit] */
export const ROUND = { yard: [300, -470, 0, PI * 1.5, 10], s1: [221, -450, PI / 2, 1.9, 2], s2: [221, -300, PI / 2, 1.9, 2], s3: [221, -150, PI / 2, 1.9, 2], court: [60, 205, PI / 2, 2.4, 4] };
const sit = (k, i) => { const [u, v, a, w, n] = ROUND[k], t = a + ((i + 0.5) / n - 0.5) * w; return [u + Math.sin(t) * 1.75, v + Math.cos(t) * 1.75, t + PI, 'sit', 999]; };

export function hoursOf(job, n, part, season, stops) {
  const go = (now, ...l) => ({ now, stops: l }), yard = job === 'mould' ? n : job === 'mix' ? 4 + n : job === 'haul' ? 7 + n : -1;
  if (part === 'day') {
    if (season !== 'winter' || (job !== 'mould' && job !== 'mix')) return { now: null, stops };
    const u = Y.u + 46 + (yard % 3) * 9, v = Y.v - 18 + Math.floor(yard / 3) * 12; return go('store', [u - 1.3, v, PI, 'lift', 14], [u + 1.3, v, PI, 'lift', 14], [u, v + 0.8, 0, 'look', 9]);          // (beside the stacks: town.js)
  }
  if (part === 'dawn') { if (yard >= 0) return season === 'winter' || yard % 2 ? go('wake', sit('yard', yard)) : { now: null, stops }; if (job === 'stall') return go('open', ...stops.map((s) => [...s.slice(0, 3), 'lift', 12])); if (job === 'scribe') return go('first', [...stops[0].slice(0, 2), PI / 2, 'look', 34], [...stops[0].slice(0, 3), 'write', 12]); return { now: null, stops }; }
  if (part === 'dusk') { if (yard >= 0) return go('fire', sit('yard', yard)); if (job === 'stall' && n < 6) return go('fire', sit(['s1', 's2', 's3'][n >> 1], n % 2)); if (job === 'scribe') return go('fire', sit('court', n + 1)); return { now: null, stops }; }
  if (job === 'scribe') return go('sky', [...stops[0].slice(0, 3), 'look', 26], [...stops[0].slice(0, 3), 'write', 14]);
  if (job === 'walk') return go('round', ...stops);
  if (job === 'west') return { now: null, stops };
  const s = stops[0]; return go('stack', yard >= 0 ? [Y.u - 60 + yard * 13, Y.v + 7, 0.12 * (yard % 3 - 1), 'stack', 999] : [s[0], s[1], s[2], 'stack', 999]);
}
