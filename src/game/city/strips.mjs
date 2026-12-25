// strips.mjs — WHAT GROWS WHERE IN KARNAK'S FIELDS, for whoever works in them (farm-life.js): the same strips as the picture has, reckoned here in the same steps and to the
// same number of places (underfoot.js cityStrip, noise.js; test/farm-life.test.mjs holds the two together). No page, no three. The frame is plan.js's.
const F = Math.fround, fract = (v) => F(v - Math.floor(v)), mod = (a, b) => a - b * Math.floor(a / b);
function H(x, y) { let a = fract(F(x * F(0.1031))), b = fract(F(y * F(0.1031))), c = a; const d = F(F(F(a * F(b + F(33.33))) + F(b * F(c + F(33.33)))) + F(c * F(a + F(33.33)))); a = F(a + d); b = F(b + d); c = F(c + d); return fract(F(F(a + b) * c)); }
function N(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const p = H(i, j) + (H(i + 1, j) - H(i, j)) * u, q = H(i, j + 1) + (H(i + 1, j + 1) - H(i, j + 1)) * u; return p + (q - p) * v; }
/** The strip a place is in: `kind` what is in it (KINDS), `edge` m from its nearest edge, `dike` m from the edge of its basin. */
export function stripAt(a, c) {
  const x = a + 34 * (N(a * 0.0052, c * 0.0052) - 0.5) + 9 * (N(a * 0.021 + 5, c * 0.021 + 5) - 0.5), y = c + 34 * (N(a * 0.0052 + 19, c * 0.0052 + 19) - 0.5) + 9 * (N(a * 0.021 + 41, c * 0.021 + 41) - 0.5);
  const qx = x / 330, qy = y / 210 + 0.43 * mod(Math.floor(x / 330), 2), i = Math.floor(qx), j = Math.floor(qy), bx = (qx - i - 0.5) * 330, by = (qy - j - 0.5) * 210, turn = (H(i + 1.3, j + 1.3) - 0.5) * 0.9 + (H(i + 8.1, j + 8.1) > 0.62 ? 1.5708 : 0), ct = Math.cos(turn), st = Math.sin(turn);
  const ex = ct * bx - st * by, ey = st * bx + ct * by, wx = 118 + 60 * H(i + 2.9, j + 2.9), wy = 13 + 13 * H(i + 4.4, j + 4.4), px = ex / wx + 0.37 * Math.floor(ey / wy), py = ey / wy, fi = Math.floor(px), fj = Math.floor(py), u = px - fi, v = py - fj;
  return { kind: H(fi + i * 7.13 + 3.7, fj + j * 7.13 + 3.7), edge: Math.min(Math.min(u, 1 - u) * wx, Math.min(v, 1 - v) * wy), dike: Math.min(165 - Math.abs(bx), 105 - Math.abs(by)) };
}
/** what a strip has in it, by its number: up to 0.46 corn, to 0.66 clover and beans, to 0.80 flax, to 0.93 ploughed and waiting, and last year's stubble */
export const cropOf = (kind) => (kind < 0.46 ? 'corn' : kind < 0.66 ? 'clover' : kind < 0.8 ? 'flax' : kind < 0.93 ? 'ploughed' : 'stubble');
