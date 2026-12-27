// THE SOLIDS (asked for by Colin, 27 Dec 2026: glyphs, and things that float and turn). A small body for each piece of
// work, always the same one for the same piece: a cube, a crystal, a star, a knot. It turns while its coder works, leans
// and beats while it waits on the person, and rests when there is nothing to do, so a list can be read without a word of
// it. One that was at work and is done spins off what it had and rings once.
//
// LIQUID METAL (the same day, the desk made beautiful): their faces are filled now, each lit as chrome is, by a bright
// sky above it, a dark line at the horizon and the floor's light from under, in the colour of what it is doing. They
// were lines, and beside the metal the room is made of they read as sketches. On small canvases of their own, drawn by
// one clock for all of them (thirty times a second at most) and only the ones that are turning and on the glass: with
// none turning there is no clock at all. orrery.js is drawn by the same clock (`stage`).

const P = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
const cubeV = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));
const near = (v, d) => { const e = []; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs(Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) - d) < 0.02) e.push([i, j]); return e; };
const unit = (v) => { const m = Math.max(...v.map((p) => Math.hypot(...p))); return v.map((p) => p.map((c) => c / m)); };
const make = (v, d) => { const e = near(v, d); return { v: unit(v), e }; };
const octa = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const icosa = signs.flatMap((a) => signs.flatMap((b) => [[0, a, b * P], [a, b * P, 0], [b * P, 0, a]]));
const tetra = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
// eight points standing on the eight faces of an octahedron: what two pyramids through one another come to
const star = () => { const v = [...octa, ...cubeV.map((p) => p.map((c) => c * 0.86))], e = near(octa, Math.SQRT2), f = []; cubeV.forEach(([x, y, z], i) => { const c = 6 + i, b = [x > 0 ? 0 : 1, y > 0 ? 2 : 3, z > 0 ? 4 : 5]; for (let k = 0; k < 3; k++) { e.push([b[k], c]); f.push([b[k], b[(k + 1) % 3], c]); } }); return { v: unit(v), e, f }; };
const loop = (n, at) => { const v = []; for (let i = 0; i < n; i++) v.push(at((i / n) * Math.PI * 2)); return { v: unit(v), e: v.map((_, i) => [i, (i + 1) % n]) }; };
const knot = () => loop(54, (t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t) * 1.2]);
const rings = () => { const parts = [0, 1, 2].map((k) => loop(26, (t) => { const a = Math.cos(t), b = Math.sin(t); return k === 0 ? [a, b, 0] : k === 1 ? [a, 0, b] : [0, a, b]; })); let n = 0; const v = [], e = []; for (const p of parts) { v.push(...p.v); e.push(...p.e.map(([i, j]) => [i + n, j + n])); n += p.v.length; } return { v, e }; };
const prism = () => { const v = [], e = []; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; v.push([Math.cos(a) * 0.75, 0.25, Math.sin(a) * 0.75]); e.push([i, (i + 1) % 5], [i, 5], [i, 6]); } v.push([0, 1, 0], [0, -1, 0]); return { v, e }; };
// the flat faces of a body: three points all joined, or a cube's four; a ring and a knot have none and are drawn as tubes
function facesFor(kind, { v, e, f }) {
  if (f) return f;
  if (kind === 'cube') return [0, 1, 2].flatMap((k) => signs.map((s) => { const of = v.map((p, i) => i).filter((i) => Math.sign(v[i][k]) === s); return [of[0], of[1], of[3], of[2]]; }));
  if (kind === 'knot' || kind === 'rings') return [];
  const on = new Set(e.flatMap(([i, j]) => [i * 99 + j, j * 99 + i])), out = [];
  for (const [i, j] of e) for (let k = Math.max(i, j) + 1; k < v.length; k++) if (on.has(i * 99 + k) && on.has(j * 99 + k)) out.push([i, j, k]);
  return out;
}
export const SHAPES = { cube: () => make(cubeV, 2), octa: () => make(octa, Math.SQRT2), icosa: () => make(icosa, 2), tetra: () => make(tetra, Math.SQRT2 * 2), star, knot, rings, crystal: prism };
export const KINDS = Object.keys(SHAPES);
const built = new Map();
export const shapeOf = (kind) => { if (!built.has(kind)) { const s = (SHAPES[kind] || SHAPES.cube)(); s.f = facesFor(SHAPES[kind] ? kind : 'cube', s); built.set(kind, s); }; return built.get(kind); };
// the same piece of work, the same body
export function kindFor(id) { let n = 7; for (const c of String(id || '')) n = (n * 31 + c.charCodeAt(0)) >>> 0; return KINDS[n % KINDS.length]; }

export const COLOUR = { run: [150, 205, 255], ask: [255, 196, 84], rest: [206, 212, 222], done: [140, 232, 160], off: [120, 126, 138] };
// its points at the turn (a, b), `s` across: [x, y, how near (0 far, 1 near)], and where each stands from its middle
function turned(v, a, b, s) {
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), r = s * 0.4;
  return v.map(([x, y, z]) => { const x1 = x * ca + z * sa, z1 = z * ca - x * sa, y1 = y * cb - z1 * sb, z2 = z1 * cb + y * sb, k = 1 / (1 - z2 * 0.22); return [s / 2 + x1 * r * k, s / 2 + y1 * r * k, (z2 + 1) / 2, x1, y1, z2]; });
}
// each line's ends on a canvas `s` across, and how near it is
export function linesOf(kind, a, b, s) {
  const { v, e } = shapeOf(kind), at = turned(v, a, b, s);
  return e.map(([i, j]) => [at[i][0], at[i][1], at[j][0], at[j][1], (at[i][2] + at[j][2]) / 2]);
}
// How bright metal is where it faces `y` (-1 up, 1 down) and `z` (1 at the eye): the sky, the dark at the horizon, the
// floor. The horizon is what makes it read as metal and not as grey card.
export function chrome(y, z = 0) {
  const up = -y;
  const sky = up > 0.06 ? 0.46 + 0.54 * Math.min(1, (up - 0.06) / 0.7) : up > -0.1 ? 0.13 + 0.33 * ((up + 0.1) / 0.16) : 0.13 + 0.42 * Math.min(1, (-0.1 - up) / 0.9);
  return Math.min(1, sky + 0.16 * Math.max(0, z) ** 6);
}
// (metal takes little of a colour where it is brightest and most of it in its middle tones)
const ink = (c, l, a = 1) => { const w = l * l * 0.75; return `rgba(${c.map((x) => Math.round((x * (1 - w) + 255 * w) * (0.12 + 0.88 * l))).join()},${a.toFixed(3)})`; };
// One body, `s` across, its corner at the pen's own place. `alpha` for one that comes or goes.
export function drawSolid(g, kind, a, b, s, c, alpha = 1) {
  const { v, e, f } = shapeOf(kind), at = turned(v, a, b, s);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (!f.length) {   // a tube: its dark, its body, and the light along its top
    const segs = e.map(([i, j]) => [at[i], at[j], (at[i][2] + at[j][2]) / 2]).sort((p, q) => p[2] - q[2]);
    const w = s * (kind === 'knot' ? 0.1 : 0.062);
    for (const [p, q, z] of segs) {
      const l = chrome((p[4] + q[4]) * 0.55, z), up = w * 0.2, near2 = 0.45 + 0.55 * z;
      g.strokeStyle = ink(c, 0.06, alpha); g.lineWidth = w * (0.8 + 0.4 * z) + s * 0.02; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      g.strokeStyle = ink(c, l * near2, alpha); g.lineWidth = w * (0.8 + 0.4 * z); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      g.strokeStyle = ink(c, near2, alpha * 0.8 * z); g.lineWidth = w * 0.26; g.beginPath(); g.moveTo(p[0], p[1] - up); g.lineTo(q[0], q[1] - up); g.stroke();
    }
    return;
  }
  const seen = [];
  for (const face of f) {
    const [p, q, r] = face.map((i) => at[i]);
    let n = [(q[4] - p[4]) * (r[5] - p[5]) - (q[5] - p[5]) * (r[4] - p[4]), (q[5] - p[5]) * (r[3] - p[3]) - (q[3] - p[3]) * (r[5] - p[5]), (q[3] - p[3]) * (r[4] - p[4]) - (q[4] - p[4]) * (r[3] - p[3])];
    const m = Math.hypot(...n) || 1, mid = [3, 4, 5].map((k) => face.reduce((t, i) => t + at[i][k], 0) / face.length);
    const out = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0 ? -1 : 1;
    n = n.map((x) => (x * out) / m);
    if (n[2] > -0.12) seen.push([face, n, mid[2]]);
  }
  seen.sort((p, q) => p[2] - q[2]);
  for (const [face, n] of seen) {
    const pts = face.map((i) => at[i]).sort((p, q) => p[1] - q[1]), hi = pts[0], lo = pts.at(-1);
    // (each corner lit partly as the face is and partly as a round thing would be there: the light runs, as on a pour)
    const l = (p) => chrome(n[1] * 0.62 + p[4] * 0.5, n[2]);
    const pour = g.createLinearGradient(hi[0], hi[1], lo[0] + 0.01, lo[1] + 0.01);
    pour.addColorStop(0, ink(c, l(hi), alpha)); pour.addColorStop(0.5, ink(c, chrome(n[1] * 0.62 + (hi[4] + lo[4]) * 0.25, n[2]), alpha)); pour.addColorStop(1, ink(c, l(lo), alpha));
    g.fillStyle = pour;
    g.beginPath(); face.forEach((i, k) => (k ? g.lineTo(at[i][0], at[i][1]) : g.moveTo(at[i][0], at[i][1]))); g.closePath(); g.fill();
    g.strokeStyle = ink(c, 1, alpha * (0.2 + 0.5 * Math.max(0, n[2]))); g.lineWidth = Math.max(0.6, s * 0.012); g.stroke();
  }
}

export function createSolids({ still = () => false, dpr = () => Math.min(2, globalThis.devicePixelRatio || 1) } = {}) {
  const stages = new Map();   // canvas → { step, seen }: a bigger picture on the same clock (orrery.js)
  const had = new Map();   // id → how it was last drawn, for one whose row is made anew: it goes on from where it was turned to
  const all = new Map();   // canvas → { kind, state, a, b, v, seen }
  let timer = 0, last = 0;
  const seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { for (const e of es) { const o = all.get(e.target) || stages.get(e.target); if (o) o.seen = e.isIntersecting; } wake(); }) : null;
  // (willReadFrequently: a picture this small is kept in plain memory. On the graphics card, each was a surface of its own
  // to lay down again for every frame of a drag: a window with ten of them went at 28 to 39 frames a second for 45 to 50.)
  function draw(el, o) {
    const g = el.getContext?.('2d', { willReadFrequently: true }); if (!g) return;
    const s = el.width, c = COLOUR[o.state] || COLOUR.rest;
    g.clearRect(0, 0, s, s);
    drawSolid(g, o.kind, o.a, o.b, s, c, o.state === 'ask' ? 0.75 + 0.25 * Math.sin(o.t * 4.2) : o.state === 'off' ? 0.75 : 1);
    if (o.ring > 0) { const k = 1 - o.ring; g.strokeStyle = ink(c, 1, o.ring * 0.8); g.lineWidth = s * 0.05 * o.ring; g.beginPath(); g.arc(s / 2, s / 2, s * (0.16 + 0.32 * k), 0, 7); g.stroke(); }
  }
  const turns = (o) => (o.state === 'run' || o.state === 'ask' || o.v > 0.02 || o.ring > 0);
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
      o.v += (want - o.v) * Math.min(1, dt * 2.2); if (want === 0 && Math.abs(o.v) < 0.02) o.v = 0;
      o.t += dt; if (o.ring > 0) o.ring = Math.max(0, o.ring - dt * 1.1); o.a += o.v * dt; o.b = o.b0 + Math.sin(o.a * 0.6) * 0.35;
      draw(el, o);
    }
    for (const [el, o] of stages) {
      if (!el.isConnected) { seen?.unobserve(el); stages.delete(el); continue; }
      if (o.on && o.seen) o.on = !!o.step(dt);
      if (o.on) more = true;
    }
    if (more && !still() && document.visibilityState !== 'hidden') timer = setTimeout(() => requestAnimationFrame(tick), 24);
  }
  function wake() { if (!timer && !still() && document.visibilityState !== 'hidden' && ([...all.values()].some(turns) || [...stages.values()].some((o) => o.on))) { last = performance.now(); timer = setTimeout(() => requestAnimationFrame(tick), 16); } }
  document.addEventListener?.('visibilitychange', wake);
  // a body for `id`, `size` across on the page, in `state`: run, ask, rest, done or off
  function solid(id, state = 'rest', size = 30, kind = kindFor(id)) {
    const el = document.createElement('canvas');
    el.className = 'dk-solid';
    el.setAttribute('aria-hidden', 'true');
    el.width = el.height = Math.round(size * dpr());
    el.style.width = el.style.height = size + 'px';
    let n = 0; for (const c of String(id)) n = (n * 17 + c.charCodeAt(0)) % 628;
    const o = { kind, state, a: n / 100, b0: 0.42, b: 0.42, v: state === 'run' ? 1 : 0, t: 0, ring: 0, seen: !seen };
    const was = had.get(id); if (was) { o.a = was.a; o.v = was.v; o.ring = was.ring; if (state === 'done' && was.state === 'run' && !still()) { o.v = 9; o.ring = 1; } }
    had.set(id, o);
    all.set(el, o); seen?.observe(el);
    draw(el, o); wake();
    return el;
  }
  function set(el, state) { const o = all.get(el); if (!o || o.state === state) return; if (state === 'done' && o.state === 'run') { o.v = 9; o.ring = 1; } o.state = state; if (still()) o.v = o.ring = 0; draw(el, o); wake(); }
  // a push: under a pointer it turns a little and comes to rest again
  function push(el, by = 3.2) { const o = all.get(el); if (!o || still()) return; o.v = Math.max(o.v, by); wake(); }
  // `step(dt)` draws, and answers whether it has more to draw; `go()` starts it again
  function stage(el, step) { const o = { step, seen: !seen, on: true }; stages.set(el, o); seen?.observe(el); wake(); if (still()) requestAnimationFrame?.(() => step(0)); return { go() { o.on = true; if (still()) step(0); else { if (!stages.has(el)) { stages.set(el, o); seen?.observe(el); } wake(); } } }; }
  return { solid, set, push, stage, still, dpr, get size() { return all.size; }, get running() { return !!timer; },
    destroy() { clearTimeout(timer); timer = 0; seen?.disconnect(); all.clear(); stages.clear(); had.clear(); document.removeEventListener?.('visibilitychange', wake); } };
}
