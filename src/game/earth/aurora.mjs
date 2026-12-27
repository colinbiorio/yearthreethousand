// aurora.mjs: WHERE THE NORTHERN LIGHTS STAND, and how strong they are tonight. Numbers only; aurora.js draws them.
//
// They stand in a ring round each magnetic pole, some 23 degrees from it, and wider when the Sun has been restless. What decides
// who sees them is where that pole is, and it wanders. In 974 BC it was not where it is now: the models of the old field (made from
// fired clay, lava and lake mud) have it close to the pole of the Earth and mostly on the side of Asia. How close, and just where,
// is only roughly known, so POLE is our choice within what they say, and not a measured place. With it the ring lies further
// north over America than it does today, and further south over Siberia.
//
// How restless the Sun was on a night 3,000 years ago nobody knows: `restless` is made up, and the same for everyone at one time.
const D = Math.PI / 180, clamp01 = (v) => Math.max(0, Math.min(1, v));
export const POLE = { lat: 86, lon: 90 }, RING = 67, KM = 111.2;
/** the magnetic latitude of a place (degrees, south below nought), and which way its pole is (radians, from north toward east) */
export function magnetic(lat, lon) {
  const a = lat * D, p = POLE.lat * D, l = (POLE.lon - lon) * D, s = Math.sin(a) * Math.sin(p) + Math.cos(a) * Math.cos(p) * Math.cos(l);
  return { lat: Math.asin(Math.max(-1, Math.min(1, s))) / D, way: Math.atan2(Math.sin(l) * Math.cos(p), Math.cos(a) * Math.sin(p) - Math.sin(a) * Math.cos(p) * Math.cos(l)) };
}
/** 0.25 a quiet night .. 1 a great one, which is rare. ms: the time there */
export function restless(ms) {
  const h = ms / 3.6e6, w = (p, q) => 0.5 + 0.5 * Math.sin(h * 2 * Math.PI / p + q); return 0.25 + 0.75 * clamp01(0.45 * w(2.7, 0.4) + 0.35 * w(11.3, 2.1) + 0.3 * w(61, 4.4)) ** 2.2;
}
/** the arcs that hang over a country, or null where none can be seen: [{ off (km toward the pole from there), high (km, its foot), much }] */
export function arcsOver(lat, lon, r) {
  const m = Math.abs(magnetic(lat, lon).lat), mid = RING + 1.5 - 5 * r, arcs = [];
  for (let k = 0; k < 5; k++) { const at = mid + (k - 1.6) * (0.9 + 1.1 * r), much = clamp01(r * 1.7 - k * 0.17) * [0.7, 1, 0.8, 0.6, 0.5][k], off = (at - m) * KM; if (much > 0.03 && Math.abs(off) < 1150) arcs.push({ off, high: 100, much }); }
  return arcs.length ? arcs : null;
}
/** can they ever be seen from there? (what decides whether the drawing is fetched) */
export const everOver = (lat, lon) => { const m = Math.abs(magnetic(lat, lon).lat); return m > 52 && m < 81; };
