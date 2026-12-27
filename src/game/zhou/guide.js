// guide.js — where Ji can take somebody in Zhouyuan, and the ground they walk on (../city/lead.js; the words are ../../leads.mjs's). No three.
import { createWays, highOf } from '../city/afoot.js';
import { groundAt, offWater, uv, xz } from './plan.js';
import { inBoxed, near } from './town.js';
const P = (a, see) => ({ at: xz(...a), see: xz(...see) });
export const LEADS = { gate: P([0, 552], [0, 515]), millet: P([13, 486], [53, 486]), foundry: P([-425, 322], [-425, 272]), bone: P([425, 298], [425, 262]), deep: P([0, 64], [0, 10]), great: P([6, -372], [0, -420]), stone: P([-148, -184], [-148, -214]) };
export const ways = createWays(highOf({ ground: (x, z) => { const [u, v] = uv(x, z); return offWater(u, v) < 0.6 ? null : groundAt(u, v); }, near, inBoxed }));
