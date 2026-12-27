// guide.js — where Libittu can take somebody in Babylon, and the ground they walk on (../city/lead.js; the words are ../../leads.mjs's). No three.
import { createWays, highOf } from '../city/afoot.js';
import { groundAt, offRiver, riverAt, uv, xz } from './plan.js';
import { inBoxed, near } from './town.js';
const P = (a, see) => ({ at: xz(...a), see: xz(...see) });
export const LEADS = { tower: P([0, 34], [-4, -28]), temple: P([124, 218], [-20, 218]), gate: P([230, -680], [230, -740]), yard: P([268, -522], [330, -505]), river: P([-300, 145], [-400, 145]) };
/** where one waits for a way over the water, on this side and on that */
export const BANKS = { 'bank e': P([-320, 145], [-400, 145]), 'bank w': P([-460, 145], [-400, 145]) };
export const ways = createWays(highOf({ ground: (x, z) => { const [u, v] = uv(x, z), g = groundAt(u, v); return g < 0.35 || offRiver(u, v) < 1 ? null : g; }, near, inBoxed, deck: ['bridge'] }));
export const apart = (p, q) => { const [u, v] = uv(...p), [a, b] = uv(...q); return (u > riverAt(v)) !== (a > riverAt(b)); };
