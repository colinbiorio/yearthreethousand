// hot-air.js — WHAT RISES BY WARM AIR (physics.js): a paper lantern, a balloon. A bag is a ball of canvas, open below. It weighs its cloth;
// the air in it is warmed by the flames under its mouth and cools through its skin; warm air is thinner, and the bag is lifted by the
// weight of the air it no longer holds. It goes with the wind, since it is in it. No air, no lift. Pure numbers: metres, kilograms, kW, kelvin.
import { poured } from './fire.js';

const PAPER = 0.025, NYLON = 0.065, SMALL = 1;                // kg/m²: a lantern's paper, a balloon's cloth; m: up to where it is paper
const CP = 1.005, LOSS = 0.006, CAUGHT = 0.7, DRAG = 0.45;    // kJ/kg K; kW/m² K through the skin; how much of a flame's heat goes in; a ball in the wind
export const OUT = 288, HOTTEST = 110, BURNER = 3000, WICK = 360;                        // K outside; K above it: more would scorch the cloth; kW of a balloon's burner; seconds a lantern's wick burns
export const isBag = (d) => d.bag === true && d.form === 'ball' && d.of === 'canvas';
export const skinOf = (r) => 4 * Math.PI * r * r * (r <= SMALL ? PAPER : NYLON);
const roomOf = (r) => 4 / 3 * Math.PI * r ** 3;
/** what a bag of this size lifts (kg, itself and its load) so many degrees over the air about it */
export const liftOf = (r, over, air = 1.225) => air * roomOf(r) * (over / (OUT + over));
/** the kW that keep it so warm */
export const keeps = (r, over) => LOSS * 4 * Math.PI * r * r * over;
/** the flames under its mouth (kW): those of its own body that stand beneath it, within its breadth */
export function under(b, i) { const o = b.at[i], r = b.parts[i].d.n[3]; let kw = 0; b.parts.forEach((x, k) => { if (!x.lit) return; const p = b.at[k].p, h = o.p[1] - p[1]; if (h > r * 0.5 && h < r * 3.5 && Math.hypot(p[0] - o.p[0], p[2] - o.p[2]) < r * 0.5) kw += poured(x); }); return kw; }
/** a lantern carries its own wick, as large as keeps it well warm; `x.wick` is what is left of it, in seconds */
export function wickOf(x, dt) { if (!(x.wick > 0)) return 0; x.wick -= dt; return keeps(x.d.n[3], 95) / CAUGHT; }
/** warmer or cooler by a moment; `vent`: its top is open, and warm air goes out by it */
export function warm(over, r, kw, air, dt, vent = 0) { const m = air * roomOf(r) * OUT / (OUT + over); return Math.max(0, Math.min(HOTTEST, over + (kw * CAUGHT - keeps(r, over)) / (m * CP) * dt - vent * over * 0.03 * dt)); }
/** the push of the wind on it (N along each way), never more than would bring it to the wind's own speed in this step */
export function carried(v, wind, r, air, m, h) { const d = v.map((k, i) => wind[i] - k), s = Math.hypot(...d), k = Math.min(m / h * 0.5, 0.5 * air * DRAG * Math.PI * r * r * s); return d.map((e) => e * k); }
