// afoot.js — THE WAY FROM ANYWHERE TO ANYWHERE IN A CITY OF ANY SIZE, on foot (paths.js is Karnak's own, on a sheet as large as Karnak). Squares
// of a metre, kept in tiles that are made when a way first comes by them, so that a large city costs only where somebody goes. A search is done
// a little at a time (`search`, a generator), and nobody's picture waits for it. No page, no three: the suite walks what it finds.
const T = 32, RISE = 0.45, UNKNOWN = 0, OPEN = 1, SHUT = 2, OFF = 16384;
/** `high(x, z)`: how high a foot stands there, or null when there is no room for anybody. */
export function createWays(high, { most = 260000 } = {}) {
  const tiles = new Map(); let turn = 0;
  const tile = (i, j) => { const k = ((i >> 5) + OFF) * 65536 + (j >> 5) + OFF; let t = tiles.get(k); if (!t) tiles.set(k, t = { state: new Uint8Array(T * T), high: new Float32Array(T * T), cost: new Float32Array(T * T), from: new Int8Array(T * T), stamp: new Uint16Array(T * T), done: new Uint16Array(T * T) }); return t; }, at = (i, j) => (j & 31) * T + (i & 31);
  function open(i, j) { const t = tile(i, j), k = at(i, j); if (t.state[k] === UNKNOWN) { const h = high(i + 0.5, j + 0.5); t.state[k] = h === null ? SHUT : OPEN; t.high[k] = h ?? 0; } return t.state[k] === OPEN; }
  const up = (i, j) => tile(i, j).high[at(i, j)], room = (x, z) => open(Math.floor(x), Math.floor(z));
  /** the nearest place with room, up to `far` m off, or null */
  function nearest(x, z, far = 9) { const i = Math.floor(x), j = Math.floor(z); if (open(i, j)) return [x, z]; let best = null, d = far + 1; for (let b = -far; b <= far; b++) for (let a = -far; a <= far; a++) { const q = Math.hypot(a, b); if (q < d && open(i + a, j + b)) { d = q; best = [i + a + 0.5, j + b + 0.5]; } } return best; }
  /** can one walk straight from one place to another? */
  function straight(p, q) { const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.15)); let was = null; for (let k = 0; k <= n; k++) { const i = Math.floor(p[0] + (q[0] - p[0]) * k / n), j = Math.floor(p[1] + (q[1] - p[1]) * k / n); if (!open(i, j)) return false; const h = up(i, j); if (was !== null && Math.abs(h - was) > RISE) return false; was = h; } return true; }
  /** The way as points on the ground, without the first; null when there is none. Yields as it goes; what it returns is the way. */
  function* search(p, q) {
    p = nearest(...p); q = nearest(...q); if (!p || !q) return null; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 60 && straight(p, q)) return [q]; if (++turn > 65000) { turn = 1; for (const t of tiles.values()) { t.stamp.fill(0); t.done.fill(0); } } const mine = turn;
    const i0 = Math.floor(p[0]), j0 = Math.floor(p[1]), i1 = Math.floor(q[0]), j1 = Math.floor(q[1]), hi = [], hj = [], key = [], far = (i, j) => { const x = Math.abs(i - i1), y = Math.abs(j - j1); return (Math.max(x, y) + 0.4142 * Math.min(x, y)) * 1.08; };
    const push = (i, j, f) => { let n = key.length; hi.push(i); hj.push(j); key.push(f); while (n) { const u = (n - 1) >> 1; if (key[u] <= f) break; hi[n] = hi[u]; hj[n] = hj[u]; key[n] = key[u]; n = u; } hi[n] = i; hj[n] = j; key[n] = f; };
    const pop = () => { const a = hi[0], b = hj[0], i = hi.pop(), j = hj.pop(), f = key.pop(), m = key.length; if (m) { let n = 0; for (;;) { let u = 2 * n + 1; if (u >= m) break; if (u + 1 < m && key[u + 1] < key[u]) u++; if (key[u] >= f) break; hi[n] = hi[u]; hj[n] = hj[u]; key[n] = key[u]; n = u; } hi[n] = i; hj[n] = j; key[n] = f; } return [a, b]; };
    { const t = tile(i0, j0), k = at(i0, j0); t.cost[k] = 0; t.stamp[k] = mine; t.from[k] = 4; } push(i0, j0, far(i0, j0)); let seen = 0, found = false;
    while (key.length) {
      const [i, j] = pop(), t = tile(i, j), k = at(i, j); if (t.done[k] === mine) continue; t.done[k] = mine; if (i === i1 && j === j1) { found = true; break; } if (++seen > most) return null; if (seen % 200 === 0) { yield seen; if (turn !== mine) return null; } const c0 = t.cost[k], h0 = t.high[k];
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        if ((!x && !y) || !open(i + x, j + y) || (x && y && !(open(i + x, j) && open(i, j + y)))) continue; const u = tile(i + x, j + y), m = at(i + x, j + y); if (u.done[m] === mine || Math.abs(u.high[m] - h0) > RISE) continue; if (x && y) { const v = up(i + x, j), w = up(i, j + y); if (Math.max(Math.abs(v - h0), Math.abs(w - h0), Math.abs(v - u.high[m]), Math.abs(w - u.high[m])) > RISE) continue; }
        const wall = open(i + x + 1, j + y) && open(i + x - 1, j + y) && open(i + x, j + y + 1) && open(i + x, j + y - 1) ? 0 : 0.7, c = c0 + (x && y ? 1.4142 : 1) + wall; if (u.stamp[m] === mine && u.cost[m] <= c) continue; u.stamp[m] = mine; u.cost[m] = c; u.from[m] = (y + 1) * 3 + x + 1; push(i + x, j + y, c + far(i + x, j + y));
      }
    }
    if (!found) return null; const cells = []; let i = i1, j = j1; for (;;) { cells.push([i + 0.5, j + 0.5]); const f = tile(i, j).from[at(i, j)]; if (f === 4) break; i -= (f % 3) - 1; j -= Math.floor(f / 3) - 1; } cells.reverse(); cells[0] = p; if (cells.length > 1) cells[cells.length - 1] = q;
    const out = []; let a = 0; while (a < cells.length - 1) { let to = a + 1, hop = 1; for (;;) { const n = Math.min(cells.length - 1, to + hop); if (n > to && straight(cells[a], cells[n])) { to = n; hop = Math.min(32, hop * 2); } else if (hop > 1) hop >>= 1; else break; } out.push(cells[to]); a = to; if (out.length % 4 === 0) yield seen; } return out;
  }
  const find = (p, q) => { const g = search(p, q); for (;;) { const r = g.next(); if (r.done) return r.value; } };
  return { room, nearest, straight, search, find };
}
/** `high` for a city whose walls are boxes: `ground(x, z)`, or null over water; `near(x, z)`: the boxes about; `deck`: which kinds of them stand in water and are walked on; `inBoxed(b, x, z, more)` */
export const highOf = ({ ground, near, inBoxed, deck = [], room = 0.44 }) => (x, z) => {
  const l = near(x, z); let g = ground(x, z); if (deck.length) for (const b of l) if (deck.includes(b.of) && inBoxed(b, x, z)) g = Math.max(g ?? -99, b.y1); if (g === null) return null; let h = g; for (const b of l) if (b.y1 > h && b.y1 < g + 0.7 && inBoxed(b, x, z)) h = b.y1;
  for (const b of l) if (b.y1 > h + RISE && b.y0 < h + 1.7 && inBoxed(b, x, z, room)) return null; return h;
};
