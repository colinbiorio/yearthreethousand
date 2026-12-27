// THE ORRERY (27 Dec 2026, the desk made beautiful): what a conversation has in hand, as a small system of worlds at the
// head of the Jobs panel. The sun in the middle is the coder, in the orb's own colours, and it breathes while it works.
// Each job that runs is a body of metal on an orbit of its own; each step of its plan is a bead on the outermost ring,
// lit when it is done. A job that finishes well falls into the sun, and the sun flares; one that was stopped or failed
// goes out where it is. A pointer leans the whole of it, and a body under the pointer says its name and is pressed as its
// row is. Everything here is said in words by the rows under it, so to a screen reader it is not there at all.
//
// It is drawn by the solids' clock (solids.js `stage`), only while there is something moving: at rest it winds down to a
// still picture within a few seconds, and under less motion it is a still picture always.

import { h } from './dom.js';
import { drawSolid, kindFor, COLOUR } from './solids.js';

export const HIGH = 148, LOW = 92, ORBITS = 5;
const TAU = Math.PI * 2, TILT = 0.36;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const rgbOf = (hex) => { const m = /^#([0-9a-f]{6})$/i.exec(String(hex || '')); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : [190, 210, 255]; };
const css = (c, a) => `rgba(${c.map(Math.round).join()},${clamp(a, 0, 1).toFixed(3)})`;

// Where a body stands on the glass, `w` by `t` across: on the orbit `n` (0 the inmost), at the angle `a`, the view leaned
// by (lx, ly) from -1 to 1. `z` is how near: 0 behind the sun, 1 before it. (Pure, for its test.)
export function seatOf(n, a, w, t, lx = 0, ly = 0) {
  const most = Math.min(w / 2 - 20, 210), r = most * (0.4 + 0.12 * clamp(n, 0, ORBITS)), tilt = TILT + ly * 0.12;
  const x = Math.cos(a) * r, y = Math.sin(a) * r * tilt, lean = lx * 0.16;
  return { x: w / 2 + x * Math.cos(lean) - y * Math.sin(lean), y: clamp(t / 2 + x * Math.sin(lean) + y * Math.cos(lean), 4, t - 4), z: (Math.sin(a) + 1) / 2 };
}

// `tints()`: the orb's own colours; `press(id)`: a body was pressed.
export function createOrrery({ solids, tints = () => [], press = () => {} }) {
  const cv = h('canvas.or-sky'), tip = h('span.or-tip', { hidden: true });
  const el = h('div.or', { 'aria-hidden': 'true' }, cv, tip);
  const bodies = new Map();   // id → { id, name, kind, n, a, v, spin, come, state: run | fall | out, k }
  let steps = [], working = false, W = 0, H = 0, looked = 0, flare = 0, beat = 0, warm = 0, calm = 0, over = null, turn = 0;
  let lx = 0, ly = 0, tx = 0, ty = 0;
  const dust = Array.from({ length: 34 }, (_, i) => [(i * 0.6180339) % 1, (i * 0.7548776 + 0.13) % 1, 0.3 + ((i * 37) % 10) / 14]);
  const dpr = solids.dpr?.() || 1;

  // (as tall as leaves the rows under it their room: asked for now and then, not at every picture)
  function size() {
    if (W && looked-- > 0) return true;
    looked = 20;
    const w = Math.round(el.clientWidth || 0), t = Math.round(clamp((el.parentNode?.clientHeight || 0) * 0.42, LOW, HIGH));
    if (w > 0 && (w !== W || t !== H)) { W = w; H = t; cv.width = Math.round(w * dpr); cv.height = Math.round(t * dpr); cv.style.height = el.style.height = t + 'px'; }
    return W > 0;
  }
  function step(dt) {
    if (!size()) return false;
    const g = cv.getContext?.('2d', { willReadFrequently: true }); if (!g) return false;
    const live = working || [...bodies.values()].some((b) => b.state !== 'run' || b.come < 1) || bodies.size > 0;
    calm = live || over || flare > 0 ? 0 : calm + dt;
    // (it winds down as the solids do: what was moving comes to rest, and then nothing is drawn)
    warm += ((live ? 1 : calm > 2.5 ? 0 : 0.35) - warm) * Math.min(1, dt * 1.6);
    lx += (tx - lx) * Math.min(1, dt * 6); ly += (ty - ly) * Math.min(1, dt * 6);
    beat += dt * (1.2 + warm * 1.8); turn += dt * 0.05 * warm; flare = Math.max(0, flare - dt * 0.9);
    for (const b of bodies.values()) {
      b.a += b.v * dt * (b === over ? 0.12 : 1); b.spin += dt * 1.3; b.come = Math.min(1, b.come + dt * 1.6);
      if (b.state !== 'run') { b.k += dt * (b.state === 'fall' ? 0.95 : 1.6); if (b.state === 'fall') b.v += dt * 5; if (b.k >= 1) { if (b.state === 'fall') flare = 1; bodies.delete(b.id); } }
    }
    paint(g);
    return live || flare > 0 || warm > 0.02 || Math.abs(tx - lx) + Math.abs(ty - ly) > 0.01;
  }
  function paint(g) {
    const c1 = rgbOf(tints()[1]), c2 = rgbOf(tints()[2]), t = H, mx = W / 2, my = t / 2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, t);
    for (const [x, y, k] of dust) { g.fillStyle = css([220, 230, 250], k * 0.34); const s = k * 1.3; g.fillRect((x * W + lx * k * -7 + W) % W, y * t + ly * k * -4, s, s); }
    const used = Math.max(0, ...[...bodies.values()].map((b) => b.n));
    // the orbits, nearer lines brighter
    const line = (n, a0, a1, alpha) => { g.beginPath(); for (let i = 0; i <= 28; i++) { const p = seatOf(n, a0 + ((a1 - a0) * i) / 28, W, t, lx, ly); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); } g.strokeStyle = css([200, 216, 245], alpha); g.lineWidth = 1; g.stroke(); };
    const lanes = bodies.size ? Array.from({ length: used + 1 }, (_, i) => i) : [0, 2];
    for (const n of lanes) line(n, Math.PI, TAU, 0.1);
    if (steps.length) line(ORBITS, Math.PI, TAU, 0.13);
    const all = [...bodies.values()].map((b) => {
      const p = seatOf(b.n * (b.state === 'fall' ? 1 - b.k : 1), b.a, W, t, lx, ly), k = b.state === 'fall' ? b.k * b.k : 0;
      return Object.assign(b, { x: p.x + (mx - p.x) * k, y: p.y + (my - p.y) * k, z: p.z });
    }).sort((p, q) => p.z - q.z);
    const beads = steps.map((s, i) => ({ s, ...seatOf(ORBITS, (i / steps.length) * TAU - Math.PI / 2 + turn, W, t, lx, ly) }));
    const bead = ({ s, x, y, z }) => {
      const r = 1.7 + z * 1.5, now = s === 'on';
      g.beginPath(); g.arc(x, y, now ? r + 0.8 + Math.sin(beat * 2) * 0.7 * warm : r, 0, TAU);
      if (s === 'to') { g.strokeStyle = css([190, 204, 230], 0.3 + z * 0.35); g.lineWidth = 1; g.stroke(); return; }
      g.fillStyle = css(now ? COLOUR.run : COLOUR.done, 0.5 + z * 0.5); g.fill();
    };
    const body = (b) => {
      const s = (17 + b.z * 13) * (0.72 + 0.28 * t / HIGH) * (0.4 + 0.6 * b.come) * (b.state === 'fall' ? 1 - b.k * 0.8 : 1) * (b === over ? 1.25 : 1), al = b.come * (b.state === 'out' ? 1 - b.k : 1);
      if (b.state === 'run') { g.beginPath(); for (let i = 0; i <= 9; i++) { const p = seatOf(b.n, b.a - i * 0.075, W, t, lx, ly); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); } g.strokeStyle = css(COLOUR.run, 0.28 * al); g.lineWidth = 1.6; g.stroke(); }
      g.save(); g.translate(b.x - s / 2, b.y - s / 2); drawSolid(g, b.kind, b.spin, 0.42 + Math.sin(b.spin * 0.6) * 0.35, s, b.state === 'fall' ? COLOUR.done : b.state === 'out' ? COLOUR.off : COLOUR.run, al); g.restore();
    };
    beads.filter((p) => p.z < 0.5).forEach(bead); all.filter((p) => p.z < 0.5).forEach(body);
    // the sun: its light, then its body
    const r = 13 * (0.72 + 0.28 * t / HIGH) + Math.sin(beat) * 0.9 * warm + flare * 5, far = Math.min(my - 2, 34 + warm * 18 + flare * 46);   // (never to the glass's edge, where it would be cut straight)
    let sun = g.createRadialGradient(mx, my, r * 0.4, mx, my, far);
    sun.addColorStop(0, css(c1, 0.34 + warm * 0.2 + flare * 0.4)); sun.addColorStop(0.45, css(c2, 0.1 + warm * 0.08 + flare * 0.18)); sun.addColorStop(1, css(c2, 0));
    g.fillStyle = sun; g.fillRect(mx - far, my - far, far * 2, far * 2);
    sun = g.createRadialGradient(mx - r * 0.35 + lx * 3, my - r * 0.45 + ly * 3, r * 0.08, mx, my, r);
    sun.addColorStop(0, '#fff'); sun.addColorStop(0.42, css(c1.map((x) => x * 0.72 + 70), 1)); sun.addColorStop(0.78, css(c2.map((x) => x * (0.34 + warm * 0.2)), 1)); sun.addColorStop(1, css(c1.map((x) => x * 0.8), 1));
    g.fillStyle = sun; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill();
    if (flare > 0) { const k = 1 - flare; g.strokeStyle = css(COLOUR.done, flare * 0.7); g.lineWidth = 0.5 + 2 * flare; g.beginPath(); g.ellipse(mx, my, 16 + k * 120, (16 + k * 120) * TILT * 1.3, lx * 0.16, 0, TAU); g.stroke(); }
    for (const n of lanes) line(n, 0, Math.PI, 0.24);
    if (steps.length) line(ORBITS, 0, Math.PI, 0.28);
    beads.filter((p) => p.z >= 0.5).forEach(bead); all.filter((p) => p.z >= 0.5).forEach(body);
    if (over && !tip.hidden) tip.style.transform = `translate(${clamp(over.x, 70, Math.max(70, W - 70)).toFixed(1)}px, ${(over.y > 44 ? over.y - 40 : over.y + 18).toFixed(1)}px) translateX(-50%)`;
  }
  const clock = solids.stage(cv, step);

  function find(e) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; tx = clamp((x / (r.width || 1)) * 2 - 1, -1, 1); ty = clamp((y / (r.height || 1)) * 2 - 1, -1, 1); return [...bodies.values()].filter((b) => b.state === 'run' && Math.hypot(b.x - x, b.y - y) < 20).sort((p, q) => q.z - p.z)[0] || null; }
  function point(b) { if (b === over) return; over = b; tip.hidden = !b; tip.textContent = b?.name || ''; el.classList.toggle('on', !!b); }
  cv.addEventListener('pointermove', (e) => { point(find(e)); clock.go(); });
  cv.addEventListener('pointerleave', () => { tx = ty = 0; point(null); clock.go(); });
  cv.addEventListener('click', (e) => { const b = find(e); if (b) press(b.id); });

  return {
    el, bodies,
    // `run`: [{ id, name }]; `ended`: id → 'done' or 'off'; `todo`: 'done' | 'on' | 'to' for each step; `on`: the coder is at work
    say({ run = [], ended = new Map(), todo = [], on = false, fresh = false }) {
      if (fresh) { bodies.clear(); flare = 0; point(null); }
      const ids = new Set(run.map((x) => x.id));
      for (const b of bodies.values()) if (b.state === 'run' && !ids.has(b.id)) { if (solids.still?.()) bodies.delete(b.id); else { b.state = ended.get(b.id) === 'off' ? 'out' : 'fall'; b.k = 0; } if (b === over) point(null); }
      for (const x of run) {
        const b = bodies.get(x.id); if (b) { b.name = x.name; continue; }
        const taken = [...bodies.values()].map((o) => o.n); let n = 0; while (n < ORBITS - 1 && taken.includes(n)) n++;
        bodies.set(x.id, { id: x.id, name: x.name, kind: kindFor(x.id), n, a: (bodies.size * 2.4 + 0.6) % TAU, v: 0.62 - n * 0.085, spin: bodies.size, come: solids.still?.() ? 1 : 0, state: 'run', k: 0, x: 0, y: 0, z: 0 });
      }
      steps = todo.slice(0, 40); working = !!on;
      looked = 0; clock.go();
    },
  };
}
