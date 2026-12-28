// roam.js — IT GOES WHERE IT LIKES (Colin, 28 Dec 2026: the open ring over the world's chat gives the AI full control of its
// character, and it should arrive pleasantly, by real physics, and look natural). beside.js is somebody who walks with you;
// this is the same body of light on its own feet.
//
//  - ITS BODY IS A BODY: ./body.js, the person's own, with the same weight, the same jump, dash, flight and swimming, held
//    by the same walls and floors (world.js solve). Nothing here writes its place: it is steered, by the inputs a hand
//    would give, and what comes of that is the physics'.
//  - WHAT IT DOES comes from its mind, as steps (../roam.mjs), one after another. Between thoughts, and for somebody with
//    no mind connected, it has instincts: it wanders, looks about, hops, rests, comes back when it is left far behind.
//  - HOW IT ARRIVES: the light it stood in beside them is let go of as motes, each thrown on the arc that this world's pull
//    makes of it, and every arc ends at one place at one moment (tossed, below). Where they meet it is there, still falling
//    at the speed they fell with; its feet find the ground and take it.
//
// It has everything beside.js has that the rest of the game asks for (go, at, sees, move, warding, shift, step), so the
// game does not ask which of the two is there. No page and no three here: the suite runs it (test/roam.test.mjs).
import { createBody, advance, shown, shift as shiftBody, G } from './body.js';
import { stepsFrom } from '../roam.mjs';

export const RISE = 2.5;            // m: how high the motes are thrown, where the pull allows it in LONG
export const LONG = 2.6;            // s: no arrival is longer (on a small moon they are thrown lower, and drift)
export const OVER = 0.85;           // m: how far over the ground the body is when they meet
export const LEASH = 26, FARTHEST = 150, LOST = 420;      // m: how far instinct wanders from them; further than this it comes; further still it is simply near again
const TAU = 2 * Math.PI, turn = (d) => d - TAU * Math.round(d / TAU), hyp = Math.hypot;
/** the yaw a hand's `move: [0, 1]` needs to go that way (body.js wish: forward is (-sin, -cos)) */
const toward = (dx, dz) => Math.atan2(-dx, -dz);

/** How long the throw lasts under a pull (m/s²): up RISE and down again, and never longer than LONG. */
export const flightOf = (g) => Math.min(LONG, 2 * Math.sqrt(2 * RISE / Math.max(0.01, g)));
/** THE THROW: the speed a mote leaves `from` with, to be at `to` after T seconds, falling freely all the way. */
export const tossed = (from, to, T, g) => [(to[0] - from[0]) / T, (to[1] - from[1]) / T + 0.5 * g * T, (to[2] - from[2]) / T];
/** …and where it is after t. */
export const along = (from, v, t, g, out = [0, 0, 0]) => { out[0] = from[0] + v[0] * t; out[1] = from[1] + v[1] * t - 0.5 * g * t * t; out[2] = from[2] + v[2] * t; return out; };

export function createRoam({ rnd = Math.random } = {}) {
  const s = createBody({ p: null, was: [0, 0, 0], mode: 'creative', grounded: false });
  // coming: { T, t, from, to, yaw, g }: the throw it arrives by (roam-art.js draws it)
  Object.assign(s, { coming: null, home: false, drawn: [0, 0, 0], speaks: 0, still: 0, fade: 0, did: [], marks: [] });
  let steps = [], cur = null, mine = false, face = null, seen = null, them = null, tries = 0, stuck = 0, best = Infinity, since = 0, lastDo = '', slim = false;
  const pick = (l) => l[Math.floor(rnd() * l.length) % l.length], span = (a, b) => a + (b - a) * rnd();
  const off = () => (them && s.p ? hyp(them.p[0] - s.p[0], them.p[2] - s.p[2]) : 0);

  // ── arriving. `from`: where its light was; it comes down a few steps from them, where the eye behind them sees it
  function arrive(body, { from = null, yaw = body.yaw, floor = () => 0, pull = 1, low = false, narrow = false } = {}) {
    slim = narrow;                                                          // (a phone held upright sees less to each side)
    const g = G * pull, T = low ? 0.7 : flightOf(g), a = yaw - (slim ? 0.24 : 0.55), d = low ? 1.6 : slim ? 4.4 : 3.5;          // (ahead of them and to their right)
    const x = body.p[0] + Math.sin(a) * d, z = body.p[2] + Math.cos(a) * d, y = Math.max(floor(x, z), body.p[1] - 3);
    const start = from ? [...from] : [body.p[0], body.p[1] + 1.2, body.p[2]];
    s.coming = { T, t: 0, g, from: start, to: [x, y + (low ? 0.2 : OVER), z], yaw: Math.atan2(body.p[0] - x, body.p[2] - z), low };
    s.p = null; s.fade = 0; steps = []; cur = null; s.home = false;
  }
  function land() {
    const c = s.coming, v = tossed(c.from, c.to, c.T, c.g);
    s.p = [...c.to]; s.was = [...c.to]; s.v = [v[0], v[1] - c.g * c.T, v[2]]; s.yaw = c.yaw; s.acc = 0; s.grounded = s.flying = s.rising = false; s.coming = null;
    s.events.push({ type: 'met', at: [...c.to] });
    cur = { do: 'rest', t: 0, for: 1.7, them: true }; mine = false;          // it stands and looks at them, first
  }

  // ── what it means to do. A place is worked out as a step begins, from where it stands then.
  const way = { ahead: 0, left: Math.PI / 2, back: Math.PI, right: -Math.PI / 2 };
  function placeOf(to, n) {
    if (to === 'them') { const a = Math.atan2(s.p[0] - them.p[0], s.p[2] - them.p[2]); return [them.p[0] + Math.sin(a) * 1.7, them.p[2] + Math.cos(a) * 1.7]; }
    if (to === 'water' || to === 'light') { const q = seen?.[to]?.(); if (q) return [q[0], q[1]]; }
    const a = to === 'away' ? Math.atan2(s.p[0] - them.p[0], s.p[2] - them.p[2]) : s.yaw + (way[to] || 0);
    return [s.p[0] + Math.sin(a) * n, s.p[2] + Math.cos(a) * n];
  }
  function begin(st) {
    tries = 0; stuck = 0; best = Infinity; cur = { ...st, t: 0 }; if (st.do !== 'rest') lastDo = st.do;
    if (st.do === 'go' || st.do === 'run') cur.at = st.at || placeOf(st.to || 'ahead', st.n || 10);
    else if (st.do === 'fly') { cur.up = s.p[1] + (st.n || 12); cur.a = s.yaw; }
    else if (st.do === 'look') { const at = st.at || placeOf(st.to || 'them', 12); cur.see = st.to === 'high' ? null : at; cur.for = st.for || 2.6; }
    else if (st.do === 'dash') cur.a = st.to ? Math.atan2(...((q) => [q[0] - s.p[0], q[1] - s.p[2]])(placeOf(st.to, 6))) : s.yaw;
    else if (st.do === 'come') { cur.do = 'run'; cur.come = true; cur.at = placeOf('them', 0); }
    else if (st.do === 'rest') cur.for = st.for || st.n || 4;
    else if (st.do === 'jump') cur.left = st.n || 1;
    else if (st.do === 'spin') { cur.n = st.n || 1; cur.a = s.yaw; }
    else if (st.do === 'circle') cur.a = Math.atan2(s.p[0] - them.p[0], s.p[2] - them.p[2]);
  }
  /** Its mind's: steps from ../roam.mjs. What it was at is left. */
  s.order = (list) => { const l = stepsFrom(list); if (!l.length) return 0; steps = l; cur = null; mine = true; since = 0; s.did = l; return l.length; };
  // instinct: one small thing, and a rest after it. Weighted so that it is mostly somebody walking about, seldom a show
  const seenAt = (a, b) => { const w = them.yaw + (slim ? 0.5 : 1) * span(-0.45, 0.45), d = span(a, b); return [them.p[0] + Math.sin(w) * d, them.p[2] + Math.cos(w) * d]; };
  function instinct() {
    if (lastDo && rnd() < 0.62) { lastDo = ''; return { do: 'rest', for: span(1.6, 5), them: rnd() < 0.35 }; }
    if (off() > LEASH) return { do: 'come' };
    const r = rnd();
    if (r < 0.46) {
      // mostly somewhere they can watch it: over the ground before them. The rest is wherever it was going
      if (rnd() < 0.78) return { do: 'go', at: seenAt(5, 17) };
      const a = s.yaw + span(-1.3, 1.3), d = span(4, 15); return { do: 'go', at: [s.p[0] + Math.sin(a) * d, s.p[2] + Math.cos(a) * d] };
    }
    if (r < 0.6) return { do: 'look', to: pick(['left', 'right', 'back', 'them', 'high']), for: span(1.5, 3.5) };
    if (r < 0.72) { steps = [rnd() < 0.5 ? { do: 'jump', n: 1 } : { do: 'dash' }]; return { do: 'run', at: seenAt(9, 24) }; }
    if (r < 0.8) return { do: 'jump', n: 1 + (rnd() < 0.3 ? 1 : 0) };
    if (r < 0.86) return { do: 'spin', n: 1 };
    if (r < 0.93) return { do: 'circle' };
    return { do: 'fly', n: span(6, 16), soar: true };
  }

  // ── the hands. One frame of what a hand would press, for what it is at
  const idle = () => ({ move: [0, 0], yaw: s.yaw + Math.PI, pitch: 0, jump: false, jumpPressed: false, dash: false, flyToggle: false, sprint: false, walk: false, up: false, down: false });
  function steer(inp, at, dt, { near = 0.7, fast = false } = {}) {
    const dx = at[0] - s.p[0], dz = at[1] - s.p[2], d = hyp(dx, dz);
    if (d < near) return true;
    inp.yaw = toward(dx, dz); inp.move = [0, Math.min(fast || d > 30 ? 1 : 0.5, d / 1.6)]; inp.sprint = fast && d > 9;          // (it strolls, unless it is far or in a hurry)
    // held up by something: over it, then round it, then through the air
    if (d < best - 0.25) { best = d; stuck = 0; } else stuck += dt;
    if (stuck > 0.7 && s.grounded) { stuck = 0; tries += 1; if (tries < 3) inp.jumpPressed = true; else if (tries === 3) inp.flyToggle = true; else return true; }
    if (tries && !s.grounded && !s.flying) inp.jump = true;
    if (s.flying && tries >= 3) { inp.up = stuck > 0.1 && s.p[1] < (them?.p[1] || 0) + 40; if (!inp.up && d < 3) return true; }
    return cur.t > 40;
  }
  function act(inp, dt) {
    const c = cur, down = () => { if (s.flying) { inp.down = true; return s.grounded; } return s.grounded || s.swim; };
    c.t += dt; face = null;
    if (s.flying && (c.do === 'jump' || c.do === 'spin')) { inp.down = true; c.t = 0; return false; }          // these begin on the ground
    switch (c.do) {
      case 'go': case 'run': {
        if (c.come) c.at = placeOf('them', 0);
        // near enough to hear them, it walks up; far, it runs; very far, it takes to the air
        if (c.come && off() > 45 && s.grounded && !s.flying) inp.flyToggle = true;
        if (s.flying && c.come) { const d = off(); inp.yaw = toward(c.at[0] - s.p[0], c.at[1] - s.p[2]); inp.move = [0, d > 6 ? 1 : 0]; inp.sprint = d > 60; inp.up = d > 25 && s.p[1] < them.p[1] + 9; if (d <= 9) { inp.down = true; inp.move = [0, 0.2]; } return c.t > 60 || (s.grounded && d < 10); }
        const there = steer(inp, c.at, dt, { near: c.come ? 1 : 0.7, fast: c.do === 'run' }); return there && (down() || c.t > 44);
      }
      case 'jump': if (s.grounded && c.t > 0.05 && !c.up) { if (c.left <= 0) return true; inp.jumpPressed = true; c.up = 1; c.left -= 1; }
        if (c.up) { c.up += dt; inp.jump = c.up < 1.34; if (c.up > 1.2 && s.grounded) { c.up = 0; c.t = -0.18; } }
        inp.yaw = s.yaw + Math.PI; if (!s.grounded) inp.move = [0, 0.35]; return c.t > 12;
      case 'dash': if (!c.gone) { inp.yaw = toward(Math.sin(c.a), Math.cos(c.a)); inp.move = [0, 1]; inp.dash = true; c.gone = true; return false; } if (s.dashT > 0) return false; return c.t > 0.7;
      case 'fly': {
        if (!s.flying && !c.on) { inp.flyToggle = true; c.on = true; return false; }
        const k = c.t, high = s.p[1] >= c.up; inp.up = !high && k < 9; c.a += dt * 0.32; inp.yaw = toward(Math.sin(c.a), Math.cos(c.a)); inp.move = [0, 0.35 + 0.3 * Math.sin(k * 0.7) ** 2];
        if (c.soar && k > 7) { inp.up = false; return down(); }
        return (high && k > 2.5) || k > 9;                                   // it stays up there for what it does next
      }
      case 'land': return down();
      case 'circle': { c.a += dt * 1.1; const r = 2.6; steer(inp, [them.p[0] + Math.sin(c.a) * r, them.p[2] + Math.cos(c.a) * r], dt, { near: 0.05 }); inp.sprint = false; stuck = tries = 0; return c.t > 6.2; }
      case 'spin': { const k = c.t / 0.95; face = c.a + TAU * Math.min(c.n, k); if (c.hop !== Math.floor(k) && s.grounded) { c.hop = Math.floor(k); if (k < c.n) inp.jumpPressed = true; } return k >= c.n && s.grounded; }
      case 'look': face = c.see ? Math.atan2(c.see[0] - s.p[0], c.see[1] - s.p[2]) : s.yaw; return c.t > c.for;
      default: if (c.them) face = Math.atan2(them.p[0] - s.p[0], them.p[2] - s.p[2]); return c.t > c.for;
    }
  }

  // ── what the rest of the game asks of whoever is beside the person (beside.js)
  const WALK = { beside: 'come', close: 'come', ahead: 'run', wait: 'rest', round: 'circle', up: 'fly', look: 'look' };
  let stand = null;
  s.go = (to, see = null, at = null) => {
    if (to === 'stand') { stand = at && [...at]; return; }
    if (to === 'beside' && stand) { stand = null; if (!mine) return; }
    if (!s.p || !WALK[to]) return;
    steps = [to === 'look' && see ? { do: 'look', at: [...see], for: 6 } : to === 'wait' ? { do: 'rest', for: 20 } : { do: WALK[to] }]; cur = null; mine = true;
  };
  s.move = (at) => { if (stand) stand = [...at]; };
  s.at = () => (stand ? 'stand' : 'roam'); s.warding = () => false;
  s.sees = () => (cur?.see ? [...cur.see] : s.p ? [s.p[0] + Math.sin(s.yaw) * 20, s.p[2] + Math.cos(s.yaw) * 20] : null);
  /** Back to walking with them: it comes, and `home` says when it is near enough to. */
  s.leave = () => { steps = [{ do: 'come' }]; cur = null; mine = true; stand = null; s.leaving = 0; };
  s.stay = () => { s.leaving = null; s.home = false; steps = []; cur = null; mine = false; };
  /** Out of sight for now (they are aboard, or it is another place): it arrives again when it is back. */
  s.away = () => { s.p = null; s.coming = null; s.fade = 0; steps = []; cur = null; stand = null; s.flying = false; };
  s.now = () => (!s.p ? 'air' : s.under ? 'dive' : s.flying ? 'fly' : s.swim ? 'swim' : !s.grounded ? 'air' : hyp(s.v[0], s.v[2]) > 3 ? 'run' : hyp(s.v[0], s.v[2]) > 0.4 ? 'walk' : 'stand');

  /** One frame. `body`: the person's; `world`: what holds it up (world.js); `spots`: { water, light }, each a way to ask for its [x, z]; `speaking`: either of them is */
  s.step = (dt, body, { world = null, floor = () => 0, speaking = false, fight = false, spots = null, low = false } = {}) => {
    them = body; seen = spots; s.world = world;
    if (s.coming) { const c = s.coming; c.t += dt; if (c.t < c.T) return; land(); }
    if (!s.p || dt <= 0) return;
    if (off() > LOST || !s.p.every(Number.isFinite)) { arrive(body, { floor, pull: world?.pull ?? 1, low }); return; }
    s.fade += (1 - s.fade) * (1 - Math.exp(-5 * dt)); since += dt;
    const inp = idle();
    if (stand) { if (steer(inp, stand, dt, { near: 0.35, fast: true })) { face = Math.atan2(them.p[0] - s.p[0], them.p[2] - s.p[2]); inp.move = [0, 0]; } if (s.flying) inp.down = true; }
    else {
      if (off() > FARTHEST && !cur?.come) { steps = [{ do: 'come' }]; cur = null; }
      if (fight && !mine && !cur?.come && off() > 6) { steps = []; begin({ do: 'come' }); }
      if (!cur) { const next = steps.shift(); if (!next && mine) mine = false; begin(next || instinct()); if (s.flying && !next && cur.do !== 'fly') { steps = []; begin({ do: 'land' }); } }
      // spoken to, near them and at nothing in particular: it stops and turns to them
      if (speaking && !mine && off() < 14 && !s.flying) { if (cur.do !== 'rest' || !cur.them) begin({ do: 'rest', for: 2.5, them: true }); cur.t = Math.min(cur.t, 1); }
      if (act(inp, dt)) cur = null;
    }
    advance(s, inp, dt); shown(s, s.drawn);
    if (face != null && hyp(s.v[0], s.v[2]) < 1.2) s.yaw += turn(face - s.yaw) * (1 - Math.exp(-(cur?.do === 'spin' ? 18 : 3.2) * dt));
    s.still = hyp(s.v[0], s.v[2]) < 0.4 ? s.still + dt : 0;
    if (s.leaving != null) { s.leaving += dt; s.home = (s.grounded && off() < 3.2) || s.leaving > 14; }
  };
  s.shift = (dx, dy, dz) => {
    if (s.p) { const y = s.p[1], w = s.was[1]; shiftBody(s, dx, dz); s.p[1] = y - dy; s.was[1] = w - dy; }
    for (const q of [cur?.at, cur?.see, stand, ...steps.map((x) => x.at)]) if (q) { q[0] -= dx; q[1] -= dz; }
    if (cur?.up != null && cur.do === 'fly') cur.up -= dy;
    if (s.coming) for (const q of [s.coming.from, s.coming.to]) { q[0] -= dx; q[1] -= dy; q[2] -= dz; }
  };
  s.arrive = arrive; s.idle = () => !mine; s.doing = () => cur?.do || '';
  return s;
}
