// brow.js — TERN BROW: A PLACE TO FLY FROM (27 December 2026, when there were gliders and nowhere clear to run with one). A hill over the
// beach where a body arrives, its brow cleared of palms down the side that looks toward that beach; and over the open flats between, air that the
// day has warmed and that goes up, with terns turning in it, so that whoever looks can see where it is. The hill is the island's own and so is
// its height; the clearing and its name are ours. No page, no three: the ground is painted by this (terrain.js), the palms keep out by it
// (life.js), a glider is lifted by it (things/physics.js), the birds fly by it (creatures.js), its AI is told it (there.mjs).
export const BROW = { name: 'Tern Brow', x: 192, z: -1752, way: [-0.683, 0.7304], back: 24, on: 96, half: 23 };       // `way`: down toward the beach; m back from the brow, on down it, and to each side that are grass
export const RISING = { x: 45, z: -1500, r: 75, up: 3.4, top: 330 };       // m: its middle, how wide it goes up, m/s at its heart, where it ends

/** how much of the clearing a place is in: 1 in it, 0 out of it, between them its edge */
export function cleared(x, z) {
  const dx = x - BROW.x, dz = z - BROW.z, on = dx * BROW.way[0] + dz * BROW.way[1], over = dx * BROW.way[1] - dz * BROW.way[0], mid = (BROW.on - BROW.back) / 2, k = Math.hypot((on - mid) / ((BROW.on + BROW.back) / 2), over / BROW.half);
  return Math.max(0, Math.min(1, (1.08 - k) / 0.16));
}
/** the same for the ground's own colour (terrain.js, GLSL): `at` is the place's name there */
export const clearedGLSL = (at) => { const f = (n) => n.toFixed(4), mid = (BROW.on - BROW.back) / 2, long = (BROW.on + BROW.back) / 2; return `clamp( ( 1.08 - length( vec2( ( dot( ${at} - vec2( ${f(BROW.x)}, ${f(BROW.z)} ), vec2( ${f(BROW.way[0])}, ${f(BROW.way[1])} ) ) - ${f(mid)} ) / ${f(long)}, dot( ${at} - vec2( ${f(BROW.x)}, ${f(BROW.z)} ), vec2( ${f(BROW.way[1])}, ${f(-BROW.way[0])} ) ) / ${f(BROW.half)} ) ) ) / 0.16, 0.0, 1.0 )`; };

/** how fast the air goes up (m/s) at a place `y` over the sea; `warm` 0..1: how much the day has warmed the ground. It gathers over the flats, is
 *  strongest in the middle of its height, ends under the clouds, and sinks a little all round */
export function rising(x, y, z, warm = 1) {
  if (!(warm > 0)) return 0; const d = Math.hypot(x - RISING.x, z - RISING.z) / RISING.r; if (d > 2) return 0;
  const by = Math.max(0, Math.min(1, (y - 6) / 30)) * Math.max(0, Math.min(1, (RISING.top - y) / 90)), core = Math.exp(-(d ** 4) * 1.1), round = d > 1 ? -0.35 * Math.sin(Math.PI * (d - 1)) : 0;
  return warm * by * (RISING.up * core + round);
}
/** what the light and the sky leave of it: nothing at night or in the rain, and a hard wind (m/s) tears it apart */
export const warmth = (light, rain = 0, cloud = 0, wind = 0) => Math.max(0, Math.min(1, (8 - wind) / 1.8)) * (rain > 0 ? 0 : { pale: 1, dusk: 0.6, dawn: 0.25 }[light] || 0) * (1 - 0.5 * Math.max(0, Math.min(1, cloud)));

export const SOARING = 28;
const part = (n) => n - Math.floor(n);
/** where the k-th of its terns is at t, all turning one way as birds do that share rising air: up from the flats, and at the top out and down again */
export function soarAt(k, t) {
  const p = part(k * 0.618 + t / 170), up = p < 0.8 ? p / 0.8 : 1 - (p - 0.8) / 0.2, s = up * up * (3 - 2 * up), out = p < 0.8 ? 0 : Math.sin(Math.PI * (p - 0.8) / 0.2), R = 26 + 24 * part(k * 0.371 + 0.2) + 60 * out, w = 9 / (26 + 24 * part(k * 0.371 + 0.2)), a = k * 2.4 + w * t;
  return { x: RISING.x + R * Math.cos(a), y: 45 + (RISING.top - 110) * s, z: RISING.z + R * Math.sin(a), yaw: Math.atan2(-Math.sin(a), Math.cos(a)), bank: -0.42 };
}
