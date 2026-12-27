// age.js — TIME PASSING OVER WHAT IS BUILT (GAME.md "Time passing"). Pure numbers; things-art.js draws them.
// It is looks and nothing else: no piece is weaker, lighter or gone for being old, so nothing anyone made is ever lost to it. Real days count,
// whether or not anyone is there, and a brush makes a piece as it was. Under a roof hardly anything happens.
import { MATTER } from '../../build.mjs';
import { dot, mv, ray } from './hull.js';
import { bare } from './rain.js';

export const DAY = 86400e3, FULL = 90;       // the most that shows, in days: by then it is as old as it will ever look
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), whole = (v) => (Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
/** how many days a piece has stood since it was put up, or last cared for */
export const daysOf = (t, i, now = Date.now()) => (t.since ? Math.max(0, (now - Math.max(t.since, t.cared?.[i] || 0)) / DAY) : 0);
/** how much of that shows, 0..1: soon at first, then ever more slowly; the first day nothing does */
export const shows = (days) => (days <= 1 ? 0 : clamp(Math.log(days) / Math.log(FULL), 0, 1));
/** what a stuff comes to in the open: `moss` where it is damp, `grey` in the sun (wood goes silver), `green` for copper and what is made of it, `rust` */
const COMES = { wood: { moss: 0.7, grey: 1 }, cane: { moss: 0.35, grey: 0.8 }, straw: { moss: 1, grey: 0.8 }, stone: { moss: 0.9, grey: 0.25 }, brick: { moss: 0.8, grey: 0.2 }, clay: { moss: 0.8, grey: 0.2 }, marble: { moss: 0.35, grey: 0.2 }, cloth: { moss: 0.15, grey: 0.6 }, cork: { moss: 0.5, grey: 0.7 }, hide: { moss: 0.2, grey: 0.5 } };
const METAL = { copper: { green: 1 }, bronze: { green: 0.7 }, iron: { rust: 1 }, lead: { grey: 0.6 } }, NONE = { moss: 0, grey: 0, green: 0, rust: 0 };
export const comesTo = (of) => ({ ...NONE, ...(METAL[of] || COMES[MATTER[of]?.look] || {}) });

/** put up now, or looked after now: all of it, or the pieces named */
export function fresh(t, only = null, now = Date.now()) { if (!only) { t.since = now; delete t.cared; } else t.cared = { ...t.cared, ...Object.fromEntries(only.map((i) => [i, now])) }; t.aged = (t.aged || 0) + 1; return true; }
/** made to look as if it had stood so many days already */
export function older(t, days, now = Date.now()) { t.since = now - clamp(days, 0, 36500) * DAY; delete t.cared; t.aged = (t.aged || 0) + 1; return true; }
/** a thing that goes on as another (moved, or altered): `from`, for each piece, which it was before, or -1 for new */
export function carryAge(t, was, from, now = Date.now()) { const c = {}; from.forEach((k, i) => { const at = k < 0 ? now : was.cared?.[k]; if (at) c[i] = at; }); t.since = was.since || now; if (Object.keys(c).length) t.cared = c; else delete t.cared; t.aged = (was.aged || 0) + 1; }
export const keepAge = (t) => (t.since ? { since: whole(t.since), ...(t.cared && Object.keys(t.cared).length ? { cared: t.cared } : {}) } : {});
/** as it was kept; what was built before there was any of this begins now */
export function readAge(t, k, now = Date.now()) { t.since = Math.min(now, whole(k?.since) || now); const c = {}; if (k?.cared && typeof k.cared === 'object') for (const [i, at] of Object.entries(k.cared).slice(0, 99)) if (/^\d{1,2}$/.test(i) && whole(at)) c[i] = Math.min(now, whole(at)); if (Object.keys(c).length) t.cared = c; }

const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
/** which sides of a piece the weather comes to, for its own six ways out: 0..1 each. A top by how much of it the sky sees; a side if, looking out and up, there is sky */
export function weathered(P, b, i) {
  const o = b.at[i], top = bare(P, o); return WAYS.map((w) => {
    const n = mv(o.m, w); if (n[1] > 0.8) return top; if (n[1] < -0.6) return 0; let far = 0; for (const v of o.v) far = Math.max(far, (v[0] - o.p[0]) * n[0] + (v[1] - o.p[1]) * n[1] + (v[2] - o.p[2]) * n[2]);
    if (!o.v.length) far = o.r; const p = o.p.map((v, k) => v + n[k] * (far + 0.03)); let seen = 0; for (const up of [0.25, 0.8]) { const d = [n[0], Math.max(0.05, n[1]) + up, n[2]], l = Math.hypot(...d); if (openTo(P, p, d.map((v) => v / l))) seen += 0.5; } return seen;
  });
}
// (nothing built in the way, some forty metres out)
const openTo = (P, p, d) => !P.bodies.some((b) => { const c = [b.p[0] - p[0], b.p[1] - p[1], b.p[2] - p[2]], a = dot(c, d); return a > -b.r && dot(c, c) - a * a < b.r * b.r && b.at.some((o) => ray(o, p, d, 40)); });

/** the snow that lies, 0..1: some four minutes of falling to cover a roof, and gone in about as long when it is warm. `cold`: in a country of snow there is always some */
export const lies = (now, { snowing = false, rain = 0, warm = 20, cold = false }, dt) => clamp(now + (snowing ? dt / 240 * clamp(rain / 3, 0.4, 2) : warm > 2 ? -dt / 240 * clamp(warm / 8, 0.4, 3) : 0), cold ? 0.7 : 0, 1);

/** in words, for its AI: '' while it is new */
export function inWords(t, now = Date.now()) { const n = t.design.pieces.length, d = t.design.pieces.reduce((s, _, i) => s + daysOf(t, i, now), 0) / Math.max(1, n); return d < 3 ? '' : d < 14 ? 'its newness worn off' : d < 45 ? 'weathered' : 'old and weathered'; }
