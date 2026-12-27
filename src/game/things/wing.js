// wing.js — WHAT GLIDES (physics.js): a wing of cloth on a frame, under which a person hangs. It is held up by the air it meets, by how fast and at
// what angle: too slow, or tipped up too far, and it stalls. Whoever hangs there steers with their weight, runs to get it into the air, and lands
// on their feet. Wind that meets a slope goes up it, and a glider kept in that rises. Pure numbers: metres, seconds, newtons, radians.
export const isWing = (d) => d.wing === true && d.form === 'box' && d.of === 'canvas';
export const STALL = 0.3, TRIM = 0.15, RUN = 7, UNDER = 2.05;               // the angle at which it lets go; the angle it flies at by itself; m/s, a person's run under it; m, their feet under the wing
const DIVE = 0.03, FLARE = 0.21, BANK = 0.62, HANGS = 0.45;   // pulled in; pushed out; how far it leans in a turn; m², whoever hangs under it, to the wind
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** how it is held up and held back at an angle to the air: `ratio` is its span by its depth */
export function lifts(a, ratio) {
  const s = Math.min(1, Math.max(0, (Math.abs(a) - STALL) / 0.12)), slope = 2 * Math.PI / (1 + 2 / ratio), l = clamp(0.25 + slope * a, -0.9, 1.6), up = l * (1 - s) + Math.sin(2 * a) * 0.8 * s;
  return { up, back: 0.025 + up * up / (Math.PI * ratio * 0.85) * (1 - s) + 1.6 * Math.sin(a) ** 2 * s };
}
/** the air's push on it. `v`: how it goes through the air; `U` its own up, `X` its own right. Newtons, and the angle */
export function pushOn(v, U, A, ratio, air, rider = true) {
  const s = Math.hypot(...v); if (s < 0.2) return { F: [0, 0, 0], a: 0, s }; const u = v.map((k) => k / s), into = u[0] * U[0] + u[1] * U[1] + u[2] * U[2], a = Math.asin(clamp(-into, -1, 1)), { up, back } = lifts(a, ratio);
  let n = U.map((k, i) => k - u[i] * into); const l = Math.hypot(...n); n = l > 1e-3 ? n.map((k) => k / l) : [0, 0, 0]; const q = 0.5 * air * s * s; return { F: n.map((k, i) => q * (A * up * k - (A * back + (rider ? HANGS : 0)) * u[i])), a, s };
}
/** the angle its rider asks for: `ahead` -1..1, pulled in (faster) or pushed out (slower) */
export const asks = (ahead) => (ahead > 0 ? TRIM + (DIVE - TRIM) * ahead : TRIM + (FLARE - TRIM) * -ahead), leans = (side) => clamp(side, -1, 1) * BANK;
/** wind that meets rising ground goes up it, less the higher over it. Behind a hill it does not follow the ground all the way down: past a fall of
 *  about one in five it breaks away from it */
export function rises(wind, floor, x, z, high) { const d = 12, gx = (floor(x + d, z) - floor(x - d, z)) / (2 * d), gz = (floor(x, z + d) - floor(x, z - d)) / (2 * d); return clamp(Math.max(wind[0] * gx + wind[2] * gz, -0.2 * Math.hypot(wind[0], wind[2])) * Math.exp(-Math.max(0, high) / 60), -6, 6); }
/** what a hill upwind leaves of the wind, 1 to 0.4: under its crest, and for some way behind it, the air is still */
export function shelter(wind, floor, x, y, z) {
  const s = Math.hypot(wind[0], wind[2]); if (s < 0.5) return 1; let crest = -1e9; for (const r of [60, 120, 200, 300, 420]) crest = Math.max(crest, floor(x - wind[0] / s * r, z - wind[2] / s * r) - r * 0.08);
  return 1 - 0.6 * clamp((crest - y + 15) / 40, 0, 1);
}
