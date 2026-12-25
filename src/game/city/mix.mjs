// mix.mjs — THE LIGHT IN KARNAK'S STONE, ADDED UP A LITTLE IN EACH PICTURE. Each of the two boxes of light (light.js) is some thirty thousand cells, and each cell the sum of the
// lights that are on: the sky's, the Sun's come back off the stone, the fires'. By night the fires flicker, so it is added up anew several times a second; done in one breath that held
// the picture up each time. So it is done in pieces, one to a picture, into arrays of its own, and shown when it is whole: what is shown is never half of one light and half of another.
// No page, no three: test/city-smooth.test.mjs holds what comes out to what the plain sum gives.
import { unlog } from './light-code.js';

const LR = 0.2126, LG = 0.7152, LB = 0.0722;
/** Cells `from` up to `to` of one box. `src`: [part { e, d }, strength [r, g, b], a share for each cell or null]; `flat`: what is the same in every cell, and `up` how much of it comes from above. */
export function add(E, D, H, src, flat, up, from, to) {
  const w0 = LR * flat[0] + LG * flat[1] + LB * flat[2];
  for (let c = from; c < to; c++) {
    let r = flat[0], g = flat[1], b = flat[2], x = 0, y = w0 * up, z = 0, w = w0; const j = 3 * c, q = 4 * c;
    for (let i = 0; i < src.length; i++) { const s = src[i], e = s[0].e, d = s[0].d, v = s[1], f = s[2] ? s[2][c] : 1; if (f === 0) continue; const er = unlog[e[j]] * v[0] * f, eg = unlog[e[j + 1]] * v[1] * f, eb = unlog[e[j + 2]] * v[2] * f, l = LR * er + LG * eg + LB * eb; r += er; g += eg; b += eb; w += l; x += l * d[j]; y += l * d[j + 1]; z += l * d[j + 2]; }
    E[q] = H(Math.min(65000, r)); E[q + 1] = H(Math.min(65000, g)); E[q + 2] = H(Math.min(65000, b)); E[q + 3] = 15360; const k = w > 0 ? 1 / w : 0; D[q] = 128 + x * k; D[q + 1] = 128 + y * k; D[q + 2] = 128 + z * k; D[q + 3] = 255;
  }
}
/** How many pictures one light is spread over. */
export const PIECES = 6;
/** `show(i, E, D)`: box `i` is whole. begin(jobs): [{ i, cells, src, flat, up }], begun now, or when the one in hand is done (only the last asked for is kept). step(): a piece. whole(): all of it, now. */
export function createMixer({ H, show }) {
  let now = null, next = null, box = 0, cell = 0; const kept = [];
  const room = (i, cells) => (kept[i]?.cells === cells ? kept[i] : (kept[i] = { cells, E: new Uint16Array(4 * cells), D: new Uint8Array(4 * cells) }));
  function work(most) {
    while (now && most > 0) { const j = now[box], k = room(j.i, j.cells), to = Math.min(j.cells, cell + most); add(k.E, k.D, H, j.src, j.flat, j.up, cell, to); most -= to - cell; cell = to; if (cell < j.cells) return; cell = 0; if (++box < now.length) continue; for (const q of now) show(q.i, kept[q.i].E, kept[q.i].D); now = next; next = null; box = 0; if (now) return; }
  }
  const all = (jobs) => jobs.reduce((n, j) => n + j.cells, 0);
  return { begin(jobs) { if (now) next = jobs; else { now = jobs; box = cell = 0; } }, step() { if (now) work(Math.ceil(all(now) / PIECES)); }, whole() { if (next) { now = next; next = null; box = cell = 0; } while (now) work(1e9); }, get busy() { return !!now; } };
}
