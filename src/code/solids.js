// THE SOLIDS (Colin, 27 Dec 2026: "y3kode glyphs, floating, rotating objects"). A small body for each piece of work, always
// the same one for the same piece: a cube, a crystal, a star of two pyramids, a knot. It turns while its coder works,
// leans and beats while it waits on the person, and rests when there is nothing to do, so a list can be read without a
// word of it. Lines of light on a small canvas of its own, drawn by one clock for all of them, twenty times a second at
// most, and only the ones that are turning and on the glass: with none turning there is no clock at all.

const P = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
const cubeV = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));
const near = (v, d) => { const e = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) - d) < 0.02) e.push([i, j]); return e; };
const unit = (v) => { const m = Math.max(...v.map((p) => Math.hypot(...p))); return v.map((p) => p.map((c) => c / m)); };
const make = (v, d) => { const e = near(v, d); return { v: unit(v), e }; };
const octa = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const icosa = signs.flatMap((a) => signs.flatMap((b) => [[0, a, b * P], [a, b * P, 0], [b * P, 0, a]]));
const tetra = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
const star = () => { const a = make(tetra, Math.SQRT2 * 2), b = make(tetra.map((p) => p.map((c) => -c)), Math.SQRT2 * 2); return { v: [...a.v, ...b.v], e: [...a.e, ...b.e.map(([i, j]) => [i + 4, j + 4])] }; };
const loop = (n, at) => { const v = []; for (let i = 0; i < n; i++) v.push(at((i / n) * Math.PI * 2)); return { v: unit(v), e: v.map((_, i) => [i, (i + 1) % n]) }; };
const knot = () => loop(54, (t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t) * 1.2]);
const rings = () => { const parts = [0, 1, 2].map((k) => loop(26, (t) => { const a = Math.cos(t), b = Math.sin(t); return k === 0 ? [a, b, 0] : k === 1 ? [a, 0, b] : [0, a, b]; })); let n = 0; const v = [], e = []; for (const p of parts) { v.push(...p.v); e.push(...p.e.map(([i, j]) => [i + n, j + n])); n += p.v.length; } return { v, e }; };
const prism = () => { const v = [], e = []; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; v.push([Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75]); e.push([i, (i + 1) % 5], [i, 5], [i, 6]); } v.push([0, 1, 0], [0, -1, 0]); return { v, e }; };
export const SHAPES = { cube: () => make(cubeV, 2), octa: () => make(octa, Math.SQRT2), icosa: () => make(icosa, 2), tetra: () => make(tetra, Math.SQRT2 * 2), star, knot, rings, crystal: prism };
export const KINDS = Object.keys(SHAPES);
const built = new Map();
export const shapeOf = (kind) => { if (!built.has(kind)) built.set(kind, (SHAPES[kind] || SHAPES.cube)()); return built.get(kind); };
// the same piece of work, the same body
export function kindFor(id) { let n = 7; for (const c of String(id || '')) n = (n * 31 + c.charCodeAt(0)) >>> 0; return KINDS[n % KINDS.length]; }

const COLOUR = { run: [190, 222, 255], ask: [255, 196, 84], rest: [206, 212, 222], done: [140, 232, 160], off: [120, 126, 138] };
// each line's ends on a canvas `s` across, and how near it is (0 far, 1 near), at the turn (a, b)
export function linesOf(kind, a, b, s) {
  const { v, e } = shapeOf(kind);
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), r = s * 0.4;
  const at = v.map(([x, y, z]) => { const x1 = x * ca + z * sa, z1 = z * ca - x * sa, y1 = y * cb - z1 * sb, z2 = z1 * cb + y * sb, k = 1 / (1 - z2 * 0.22); return [s / 2 + x1 * r * k, s / 2 + y1 * r * k, (z2 + 1) / 2]; });
  return e.map(([i, j]) => [at[i][0], at[i][1], at[j][0], at[j][1], (at[i][2] + at[j][2]) / 2]);
}

export function createSolids({ still = () => false, dpr = () => Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
  const all = new Map();   // canvas → { kind, state, a, b, v, seen }
  let timer = 0, last = 0;
  const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { for (const e of es) { const o = all.get(e.target); if (o) o.seen = e.isIntersecting; } wake(); }) : null;
  function draw(el, o) {
    const g = el.getContext?.('2d'); if (!g) return;
    const s = el.width, c = COLOUR[o.state] || COLOUR.rest;
    g.clearRect(0, 0, s, s);
    g.lineCap = 'round';
    const beat = o.state === 'ask' ? 0.75 + 0.25 * Math.sin(o.t * 4.2) : 1;
    for (const [x1, y1, x2, y2, z] of linesOf(o.kind, o.a, o.b, s).sort((p, q) => p[4] - q[4])) {
      g.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${((0.16 + 0.84 * z * z) * beat).toFixed(3)})`;
      g.lineWidth = s * (0.018 + 0.03 * z);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  }
  const turns = (o) => (o.state === 'run' || o.state === 'ask' || o.v > 0.02);
  function tick() {
    timer = 0;
    const now = performance.now(), dt = Math.min(0.12, (now - last) / 1000 || 0.05); last = now;
    let more = false;
    for (const [el, o] of all) {
      if (!el.isConnected) { seen?.unobserve(el); all.delete(el); continue; }
      if (!turns(o)) continue;
      more = true;
      if (!o.seen) continue;
      // it winds up and winds down: a body at rest was turning a moment ago, and stops as one would
      const want = o.state === 'run' ? 1.15 : o.state === 'ask' ? 0.35 : 0;
      o.v += (want - o.v) * Math.min(1, dt * 2.2); if (want === 0 && o.v < 0.02) o.v = 0;
      o.t += dt; o.a += o.v * dt; o.b = o.b0 + Math.sin(o.a * 0.6) * 0.35;
      draw(el, o);
    }
    if (more && !still() && document.visibilityState !== 'hidden') timer = setTimeout(() => requestAnimationFrame(tick), 50);
  }
  function wake() { if (!timer && !still() && document.visibilityState !== 'hidden' && [...all.values()].some(turns)) { last = performance.now(); timer = setTimeout(() => requestAnimationFrame(tick), 16); } }
  document.addEventListener?.('visibilitychange', wake);
  // a body for `id`, `size` across on the page, in `state`: run, ask, rest, done or off
  function solid(id, state = 'rest', size = 30, kind = kindFor(id)) {
    const el = document.createElement('canvas');
    el.className = 'dk-solid';
    el.setAttribute('aria-hidden', 'true');
    el.width = el.height = Math.round(size * dpr());
    el.style.width = el.style.height = size + 'px';
    let n = 0; for (const c of String(id)) n = (n * 17 + c.charCodeAt(0)) % 628;
    const o = { kind, state, a: n / 100, b0: 0.42, b: 0.42, v: state === 'run' ? 1 : 0, t: 0, seen: !seen };
    all.set(el, o); seen?.observe(el);
    draw(el, o); wake();
    return el;
  }
  function set(el, state) { const o = all.get(el); if (!o || o.state === state) return; o.state = state; if (still()) o.v = 0; draw(el, o); wake(); }
  return { solid, set, get size() { return all.size; }, get running() { return !!timer; },
    destroy() { clearTimeout(timer); timer = 0; seen?.disconnect(); all.clear(); document.removeEventListener?.('visibilitychange', wake); } };
}
