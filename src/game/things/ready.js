// ready.js — THINGS READY TO MAKE, for whoever has no AI to ask, or no wish to wait: four that rise, fly or float. They are the same
// lines its AI would write (../../build.mjs), go up by the same door (view.js `make`) and hold to the same physics. Pure: no page, no three.
import { readBuild } from '../../build.mjs';
import { BROW } from '../island/brow.js';

export const SIDES = ['ahead', 'to your left', 'behind you', 'to your right'];
export const READY = [
  { id: 'glider', label: 'glider', use: '', lines: `a glider
canvas box 0 2.1 0 9 .02 2 wing
bamboo log -4.5 2.07 -1 4.5 2.07 -1 .025
bamboo log -4.5 2.07 1 4.5 2.07 1 .02
bamboo log 0 2.07 -1 0 2.07 1 .025
bamboo log -.4 .9 0 .4 .9 0 .025
bamboo log -.4 .9 0 0 2.07 0 .02
bamboo log .4 .9 0 0 2.07 0 .02` },
  { id: 'lantern', label: 'sky lantern', use: 'it is lit, and goes up as it warms', lines: `a sky lantern
canvas ball 0 .55 0 .5 bag lit` },
  { id: 'balloon', label: 'balloon', use: 'walk up to it, and climb into its basket', lines: `a balloon
canvas ball 0 12 0 7 bag
pine box 0 .05 0 1.4 .05 1.4
pine box 0 .55 -.7 1.4 1 .02
pine box 0 .55 .7 1.4 1 .02
pine box -.7 .55 0 .02 1 1.4
pine box .7 .55 0 .02 1 1.4
rope log -.65 1 -.65 -2 5.5 -2 .02
rope log .65 1 -.65 2 5.5 -2 .02
rope log -.65 1 .65 -2 5.5 2 .02
rope log .65 1 .65 2 5.5 2 .02` },
  { id: 'raft', label: 'raft', use: 'wade out and jump onto it', lines: `a raft
on water
pine log -0.9 0.15 -1.6 -0.9 0.15 1.6 0.15 times 7 0.3 0 0
oak beam -1.1 0.34 -1.1 1.1 0.34 -1.1 0.1 0.08 times 3 0 0 1.1` },
];
export const readyOf = (id) => { const r = READY.find((x) => x.id === id); return r ? readBuild(r.lines) : null; };

/** a glider is no use on a beach: on the island it is set down where one flies from (island/brow.js), its nose down the open side */
export const atBrow = () => { const yaw = Math.atan2(...BROW.way); return { p: [BROW.x, 0, BROW.z], yaw, spot: [BROW.x, BROW.z, yaw + Math.PI] }; };
export const fromBrow = (p) => Math.hypot(p[0] - BROW.x, p[2] - BROW.z);
/** the way there in words, for one at p who faces `side` (0 ahead, 1 left, 2 behind, 3 right) */
export const wayWords = (p, side) => `${BROW.name}, the grassy hill where the glider is · ${Math.max(10, Math.round(fromBrow(p) / 10) * 10)} m ${SIDES[side]}`;
