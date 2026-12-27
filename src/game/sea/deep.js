// deep.js: BEING UNDER THE SEA, for view.js: the way down for a ship, where the eye stands, what is said on the way, what is heard.
// Fetched the first time somebody goes under (the body's own way of swimming down there is body.js, which is always at hand).
import { DOWN, depthLine } from './bed.mjs';
const PARTS = {
  whale: [['sine', 96, 148, 3.4, 0.2, 0, 1, true], ['sine', 193, 288, 3.2, 0.05, 0.1, 1, true], ['sine', 210, 84, 2.9, 0.16, 3.9, 1, true], ['sine', 122, 118, 1.6, 0.1, 7.4, 1, true]],
  clicks: [0, 0.13, 0.25, 0.36, 0.46, 0.55, 0.63, 0.7].map((t) => ['hiss', 2600, 1900, 0.012, 0.13, t, 1.2]), knock: [0, 0.5, 1, 1.5, 2].map((t) => ['hiss', 1100, 700, 0.02, 0.24, t, 0.9]),
  whistle: [['sine', 5200, 9200, 0.5, 0.02, 0, 1, true], ['sine', 8200, 6100, 0.35, 0.016, 0.7, 1, true]], crackle: [['hiss', 5200, 3600, 0.007, 0.035, 0, 2]], bubbles: [0, 0.06, 0.11, 0.19, 0.3, 0.42].map((t, i) => ['sine', 330 + 90 * i, 700 + 120 * i, 0.06, 0.05, t]),
};
export const EAR = { rho: 1, carry: 1, loud: 1, top: 950, felt: 1 };
export function createDeep() {
  let said = new Set(), low = 0, next = { whale: 3, dolphin: 5, sperm: 4 };
  return {
    parts: PARTS, ear: EAR,
    /** a line, once each on the way down; again after they have been up in the air a while */
    line(d) { if (d < 0.5) { if (++low > 900) said = new Set(); return ''; } low = 0; let out = ''; for (const [m, words] of DOWN) if (d >= m && !said.has(m)) { said.add(m); out = words; } return out; },
    gauge: depthLine,
    /** what is heard just now. near: { whale: m, dolphin: m, sperm: m }, reef: 0..1 ; play(name, where, loud, parts) */
    hear(dt, { near = {}, reef = 0, chance = Math.random }, play) {
      if (reef > 0.05 && chance() < dt * 26 * reef) play('crackle', { pan: chance() * 1.8 - 0.9, near: 0.3 + 0.7 * chance() ** 3, dull: 0 }, 1, PARTS.crackle);
      for (const who of ['whale', 'dolphin', 'sperm']) { if (!(near[who] < 220)) continue; next[who] -= dt; if (next[who] > 0) continue; next[who] = (who === 'whale' ? 15 : 8) + 14 * chance(); const w = { pan: chance() - 0.5, near: Math.max(0.25, 1 - near[who] / 230), dull: 0.1 }; const n = who === 'dolphin' ? (chance() < 0.5 ? 'clicks' : 'whistle') : who === 'sperm' ? 'knock' : 'whale'; play(n, w, 1, PARTS[n]); }
    },
  };
}
