// roads.mjs: THE ROADS OF THE WANDERERS. A planet stands a little further on among the stars each night, and now and then it stops,
// goes back, stops again and goes on: a loop, for the Earth has overtaken it (or it the Earth). Whoever looks up once sees none of it.
// Here is where each stood on the nights before, and when it next turns, from the clockwork alone. No three, no page (test/roads.test.mjs).
//
// "The same hour" is by the stars: a bead is where it stood when the stars had come round to where they stand now (23 h 56 min apart), so
// a road lies still among them, and the Moon, near enough to shift as the Earth turns us about, is seen from the same side each time.
import { apparent, horizonMatrix, position, velocity, eclipticToEquatorial, equatorialToEcliptic } from '../solar/ephemeris.js';
import { DAY, nextMoon } from './events.mjs';

export const ROUND = 86164090.5;          // ms: the stars once round
/** back: nights a road is long; on: nights shown ahead (as rings, and faint moons) */
export const ROADS = { moon: { back: 13, on: 13 }, mercury: { back: 60, on: 1 }, venus: { back: 100, on: 1 }, mars: { back: 160, on: 1 }, jupiter: { back: 200, on: 0 }, saturn: { back: 240, on: 0 } };
const NAMES = { moon: 'the Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn' };
const E = [0, 0, 0], V = [0, 0, 0], A = [0, 0, 0, 0], H = new Array(9), O = [0, 0, 0], P = [0, 0, 0], Q = [0, 0, 0];

/** where it stood or will stand, one bead a night, the oldest first: { n: nights from now, way: J2000 [x, y, z], sun: toward the Sun from it } */
export function road(id, lat, lon, ms, { back, on } = ROADS[id]) {
  horizonMatrix(lat, lon, ms, H); equatorialToEcliptic([H[6] * 6371, H[7] * 6371, H[8] * 6371], O);          // where one stands, from the Earth's middle
  const out = [];
  for (let n = -back; n <= on; n += 1) {
    const t = ms + n * ROUND; position('earth', t, E); velocity('earth', t, V); apparent([E[0] + O[0], E[1] + O[1], E[2] + O[2]], id, t, A, V);
    position(id, t, P); const l = Math.hypot(...P); eclipticToEquatorial([-P[0] / l, -P[1] / l, -P[2] / l], Q); out.push({ n, way: eclipticToEquatorial([A[0], A[1], A[2]]), sun: [...Q] });
  }
  return out;
}
const along = (id, ms) => { apparent(position('earth', ms, E), id, ms, A); return Math.atan2(A[1], A[0]); };
/** how fast it goes among the stars, degrees a day: under nought while it goes back */
export const pace = (id, ms) => { let d = along(id, ms + DAY / 4) - along(id, ms - DAY / 4); d -= 2 * Math.PI * Math.round(d / (2 * Math.PI)); return d * 360 / Math.PI; };
/** when it next stands still and turns (`way`: 1 forward, -1 back), and which way it goes until then */
export function turns(id, ms, way = 1) {
  const s = Math.sign(pace(id, ms)); let a = ms;
  for (let k = 1; k < 420; k += 1) { const b = ms + way * k * 2 * DAY; if (Math.sign(pace(id, b)) !== s) { let c = b; for (let i = 0; i < 20; i += 1) { const m = (a + c) / 2; if (Math.sign(pace(id, m)) === s) a = m; else c = m; } return { at: (a + c) / 2, back: s < 0 }; } a = b; }
  return null;
}
const nights = (n) => (n < 1 ? 'tonight' : n === 1 ? 'tomorrow night' : `in ${n} nights`);
/** a road in numbers, for its AI: does it go back, and the minutes till it turns (the Moon: till it is full) */
export function roadNews(id, ms) { const t = id === 'moon' ? { at: nextMoon(ms, 180), back: false } : turns(id, ms); return { k: 'road', by: id, much: t?.back ? 1 : 0, from: 0, at: t ? Math.round((t.at - ms) / 60000) : 0, to: 60 }; }
/** where to look for one of them, by somebody whose eye goes along f: ways are [east, up, south] */
export function inviteTo(ways, f) {
  const up = Object.entries(ways).filter(([, w]) => w[1] > 0.12); if (!up.length) return '';
  const id = ['mars', 'jupiter', 'saturn', 'venus', 'mercury', 'moon'].find((k) => up.some(([x]) => x === k)), w = ways[id], a = (Math.atan2(f[0] * w[2] - f[2] * w[0], f[0] * w[0] + f[2] * w[2]) * 180) / Math.PI;
  return `${id === 'moon' ? 'the Moon' : NAMES[id]} is up, ${w[1] > 0.85 ? 'overhead' : `${w[1] > 0.5 ? 'high ' : ''}${Math.abs(a) < 30 ? 'ahead of you' : Math.abs(a) > 140 ? 'behind you' : a > 0 ? 'to your right' : 'to your left'}`} · rest your eye on it, and see where it stood on the nights before`;
}
/** what is said when somebody looks to where one of them is, and cloud is over it */
export const hiddenWords = (id) => `${id === 'moon' ? 'the Moon' : NAMES[id]} is up there, behind the cloud · look again when the sky has cleared`;
/** what is said of a road */
export function roadWords(id, ms) {
  if (id === 'moon') { const f = Math.round((nextMoon(ms, 180) - ms) / DAY), n = Math.round((nextMoon(ms, 0) - ms) / DAY); return `The Moon, at this hour on the nights gone by, and fainter where it will be · ${f <= n ? `full ${nights(f)}` : `new ${nights(n)}`}`; }
  const t = turns(id, ms), n = t ? Math.round((t.at - ms) / DAY) : 0, inner = id === 'mercury' || id === 'venus', name = NAMES[id];
  const now = !t ? '' : n < 1 ? ' · tonight it stands still, and turns' : t.back ? ` · it is going back, for ${inner ? 'it is overtaking the Earth' : 'the Earth is overtaking it'}, and turns ${nights(n)}` : ` · it turns back ${nights(n)}`;
  return `${name}, where it stood on each of the last ${ROADS[id].back} nights · tomorrow there is one bead more${now}`;
}
