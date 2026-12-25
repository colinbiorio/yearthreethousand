// guide.js — where Argaman can take somebody in Tyre, and the ground it walks on (../city/lead.js; the words are ../../leads.mjs's). No three.
import { createWays, highOf } from '../city/afoot.js';
import { BERTH, PLACES as P, at, edgeAt, from, inBoxed, inland, landAt, near } from './plan.js';
const quay = (t, d) => { const a = t * Math.PI / 180; return at(a, edgeAt(a) - d); }, k = 1 - 9 / Math.hypot(BERTH.x, BERTH.z);
export const LEADS = {
  market: { at: from(P.market, 0, -3), see: from(P.market, 0, 20) }, purple: { at: from(P.purple, 10, -13), see: from(P.purple, 0, 4) }, temple: { at: from(P.temple, 34, 0), see: from(P.temple, 0, 0) }, scribes: { at: from(P.scribes, 0, 14), see: from(P.scribes, 0, 0) },
  palace: { at: from(P.palace, 0, 28), see: from(P.palace, 0, 0) }, harbour: { at: [BERTH.x * k, BERTH.z * k], see: [BERTH.x, BERTH.z] }, south: { at: quay(54, 6), see: quay(54, -20) },
};
export const ways = createWays(highOf({ ground: (x, z) => (inland(x, z) < 0.3 ? null : landAt(x, z)), near, inBoxed, deck: ['mole', 'head'] }));
// (whoever is on the arm of a harbour is on the island)
export const apart = (p) => inland(...p) < 0.5 && !ways.nearest(...p, 4);
