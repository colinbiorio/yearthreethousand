// IT TALKS WITH ITS HANDS (26 December 2026). In ordinary conversation its AI may write ~show 🌙~ beside a word, and some of
// the body's own lights leave it, come together next to it as that picture, in its colours, and go home when the word is past.
// Nothing is asked of any model: the picture is the emoji (or the number) as this device draws it, read off a small canvas.
//
// Which lights: the first PICTURE by rank (body.js aRank), which is a random share of the body, so it loses no limb, and the
// share that is still drawn when a slow machine draws fewer. The shader does the flying (body.js VERT, "held up"); this keeps
// two pictures, the one there was and the one there is, so a second thing shown is the first one turning into it.
const ACROSS = 64, DOWN = 40;
export const PICTURE = ACROSS * DOWN;
const STAY_S = 2.4, COME_S = 0.7, TURN_S = 0.8, SLOW = { stay: 6, come: 2.4, dim: 0.62 };      // SLOW: a thing that comes back to it by itself, in a quiet spell (quiet-life.mjs)

/** Places on a picture: x and y from -0.5 to 0.5, its colour in one number, a size. d: rgba bytes, w by h. null: there is nothing on it. */
export function placesOn(d, w, h, n = PICTURE) {
  let x0 = w, x1 = 0, y0 = h, y1 = 0; const ink = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (ink(x, y) > 110) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < x0) return null;
  // more of them where one thing ends and another begins: that is what a small picture is read by
  const at = [], upTo = []; let all = 0;
  const far = (i, j) => Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (ink(x, y) <= 110) continue;
    const i = (y * w + x) * 4; let edge = 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) edge = Math.max(edge, ink(x + a, y + b) <= 110 ? 1 : Math.min(1, far(i, ((y + b) * w + x + a) * 4) / 160));
    all += 1 + 2.5 * edge; at.push(x, y); upTo.push(all);
  }
  const out = new Float32Array(n * 4), size = Math.max(x1 - x0, y1 - y0, 1); let j = 0;
  // as many lights for a bee as for "$20", which is a third as much to cover: so the more there is to cover the larger each is,
  // or the bee is a faint one (27 Dec 2026, a real Claude's own picture, looked at on a phone's glass)
  const grain = Math.max(1, Math.min(1.8, Math.sqrt(at.length / 2 / (size * size) / 0.18)));
  for (let k = 0; k < n; k++) {
    const want = ((k + 0.5) / n) * all; while (upTo[j] < want) j++;
    const x = at[j * 2], y = at[j * 2 + 1], i = (y * w + x) * 4, jx = (k * 0.7548777) % 1 - 0.5, jy = (k * 0.5698403) % 1 - 0.5;
    // these are lights: what is black on paper is a dim one here
    const c = [d[i], d[i + 1], d[i + 2]], lum = (0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2]) / 255, up = Math.max(0, 0.3 - lum) * 255;
    const [r, g, b] = c.map((v) => Math.min(255, Math.round(v + up)));
    const o = ((k * 1597) % n) * 4;      // told out of order, so that it fills everywhere at once
    out[o] = (x + jx - (x0 + x1) / 2) / size; out[o + 1] = -(y + jy - (y0 + y1) / 2) / size; out[o + 2] = r * 65536 + g * 256 + b; out[o + 3] = grain;
  }
  return out;
}

/** What is written, drawn once, small. */
function drawnHere(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), font = '700 88px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  g.font = font; c.width = Math.min(640, Math.max(8, Math.ceil(g.measureText(text).width) + 16)); c.height = 128;
  g.font = font; g.textBaseline = 'middle'; g.fillStyle = '#ffe6b8'; g.fillText(text, 8, 66);
  return placesOn(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
}

export function createHeldUp({ THREE, u, still = () => false, draw = drawnHere }) {
  const data = new Float32Array(PICTURE * 2 * 4), tex = new THREE.DataTexture(data, ACROSS, DOWN * 2, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true; u.uHoldP.value = tex;
  let here = 0, turn = 1, left = 0, side = -1, age = 0, next = null, slow = false;
  const kept = new Map(), ease = (v) => v * v * (3 - 2 * v);
  const put = (p) => { data.copyWithin(PICTURE * 4, 0, PICTURE * 4); data.set(p, 0); tex.needsUpdate = true; };
  return {
    get on() { return here > 0 || left > 0; },
    /** → false when this device has no picture for it */
    show(text, dream = false) {
      let p = kept.get(text); if (p === undefined) { p = draw(text); if (kept.size > 40) kept.clear(); kept.set(text, p); }
      if (!p) return false;
      if (dream) { if (here > 0.02) return false; p = p.slice(); for (let i = 2; i < p.length; i += 4) { const c = p[i], f = (v) => Math.floor(v * SLOW.dim); p[i] = f(Math.floor(c / 65536)) * 65536 + f(Math.floor(c / 256) % 256) * 256 + f(c % 256); } }
      if (here <= 0.02) slow = dream;      // one that comes while a remembered thing is still going takes its place, inside
      if (here > 0.02 && turn < 1) { next = p; return true; }      // one is still becoming another: this one after it
      const fresh = here <= 0.02; put(p); if (fresh) { data.set(p, PICTURE * 4); side = -side; age = 0; }
      turn = fresh ? 1 : 0; left = slow ? SLOW.stay : STAY_S + COME_S; return true;
    },
    away() { left = 0; next = null; },
    /** Once a frame. where: the body on the glass, seen from the eye: { x, y, z, r, halfW, halfH } */
    step(dt, where) {
      age += dt; left = Math.max(0, left - dt); here = Math.max(0, Math.min(1, here + (left > 0 ? dt : -dt) / (slow && left > 0 ? SLOW.come : slow ? 1.6 : COME_S)));
      if (turn < 1) { turn = Math.min(1, turn + dt / TURN_S); if (turn === 1 && next) { put(next); next = null; turn = 0; left = STAY_S + COME_S; } }
      u.uHold.value = ease(here); u.uHoldGo.value = ease(turn); if (!here) return;
      const { x, y, z, r, halfW, halfH } = where, calm = still(), wide = !slow && halfW - r > r * 0.75, s = r * (wide ? 0.95 : 1);
      // beside it where there is room, one hand and then the other. On a phone its words are above it and theirs below, so there
      // it opens in the middle (uHoldIn), and what it shows is inside it
      const hx = wide ? x + side * Math.min(r * 1.45, halfW - s * 0.6 - side * x) : x;
      const hy = wide ? y + Math.min(r * 0.5, halfH - s * 0.6) : y;
      u.uHoldAt.value.set(hx, hy + (calm ? 0 : 0.03 * r * Math.sin(age * 1.7)), z + r * 0.35, s);
      u.uHoldTurn.value = calm ? 0 : 0.28 * Math.sin(age * 1.3) * -side; u.uHoldStill.value = calm ? 1 : 0; u.uHoldIn.value = wide ? 0 : ease(here);
    },
  };
}
