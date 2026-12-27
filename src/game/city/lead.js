// lead.js — ONE OF MANY TAKES SOMEBODY SOMEWHERE, in the cities whose god is many (../tyre/argaman.js, ../babylon/libittu.js, ../zhou/ji.js), as
// Seshem does in Karnak: ahead of them, no farther than can be seen; it waits; once it comes back for them; then it lets them be, and walks home.
// No page, no three: the suite follows each of them through its city (test/leads.test.mjs).
const wrap = (v) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), FAST = 7.5;
/** `id`: whose it is. `places`: { market: { at: [x, z], see: [x, z] }, … }. `ways`: afoot.js createWays. `pick()`: which of them it will be; `home(o)`: where
 *  it goes afterwards; `free(o)`: it is there, or out of sight. `apart(p, q)`: water lies between. `ms`: how long a frame may look for a way. */
export function createLead({ id, places, ways, who, tell, pick, home, free, apart = () => false, ms = 3, now = () => performance.now() }) {
  const g = { o: null, place: null, mode: null, way: [], wait: 0, back: false, look: null, stay: 0, stuck: 0 }, line = (of, place) => tell({ type: 'line', id, of, place }), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), me = () => [who.p.x, who.p.z], spot = (o) => [o.x, o.z];
  let hunt = null, then = null; const seek = (from, to, next) => { hunt = ways.search(from, to); then = next; g.way = []; };
  const long = (p, w) => { let l = 0; for (const q of w) { l += far(p, q); p = q; } return l; };
  function off() { const o = g.o; g.o = g.place = g.mode = null; g.way = []; hunt = null; if (o) free(o); }
  function homeward() { g.mode = 'home'; g.place = null; const h = home(g.o); if (!h) { off(); return; } seek(spot(g.o), h, (w) => { if (w) g.way = w; else off(); }); }
  /** to a place. Says whether it can be done; the way itself is found over the next frames */
  function lead(place) {
    const L = places[place]; if (!L || Math.abs(who.p.y) > 60) return false; if (far(me(), L.at) < 8) { line('here', place); return true; } if (apart(me(), L.at)) { line('apart', place); return true; }
    if (g.o && g.mode === 'home') off(); const o = g.o || pick(); if (!o) return false; g.o = o; g.place = place; g.mode = 'lead'; g.wait = 0; g.stay = 0; g.back = false; g.look = null; g.eager = true;
    // one that stands a way off comes to them first
    if (far(spot(o), me()) > 7) { g.mode = 'fetch'; const m = me(); seek(spot(o), m, (w) => { if (w) g.way = w; else if (ways.nearest(...m)) { [o.x, o.z] = ways.nearest(...m); } else off(); }); } else set(); line('lead', place); return true;
  }
  function set() { g.mode = 'lead'; g.wait = 0; const place = g.place; seek(spot(g.o), places[place].at, (w) => { if (w) g.way = w; else { line('none', place); homeward(); } }); }
  /** along the way at a speed; true at its end */
  function go(o, dt, top) {
    const p = g.way[0]; if (!p) { o.v = 0; return true; } const d = far(p, spot(o)), turn = wrap(Math.atan2(p[0] - o.x, p[1] - o.z) - o.yaw); o.yaw += clamp(turn, -6 * dt, 6 * dt); o.v += (Math.min(top, 0.6 + (g.way.length > 1 ? d + 3 : d) * 2) * (Math.abs(turn) > 1.1 ? 0.25 : 1) - o.v) * (1 - Math.exp(-dt / 0.25)); const s = Math.min(d, o.v * dt); if (d > 1e-4) { o.x += (p[0] - o.x) / d * s; o.z += (p[1] - o.z) / d * s; } if (d - s < 0.12) g.way.shift(); return !g.way.length;
  }
  const face = (o, dt, x, z) => { o.v = 0; o.yaw += clamp(wrap(Math.atan2(x - o.x, z - o.z) - o.yaw), -3 * dt, 3 * dt); };
  /** a frame of it. `held`: it is being spoken to. Returns what its body does: 'walk', 'wait', 'show', or null when it is not leading */
  function step(dt, held = false, night = 0) {
    if (!g.o) return null; const o = g.o; if (hunt) { const t0 = now(); do { const r = hunt.next(); if (r.done) { const f = then; hunt = null; f(r.value); break; } } while (now() - t0 < ms); if (!g.o) return null; }
    const d = far(spot(o), me()); if (held) { face(o, dt, ...me()); return 'wait'; } if (hunt) { if (g.mode !== 'home') face(o, dt, ...me()); return 'wait'; }
    if (g.mode === 'home') { if (d > 70 || go(o, dt, 1.4)) off(); return 'walk'; }
    if (g.mode === 'show') { if (g.look) face(o, dt, ...g.look); if ((g.stay -= dt) < 0 || d > 14) homeward(); return 'show'; }
    if (g.mode === 'fetch') { if (d < 3) { set(); return 'wait'; } const end = g.way[g.way.length - 1]; if (!end || far(end, me()) > 9) { seek(spot(o), me(), (w) => { if (w && w.length) g.way = w; else homeward(); }); return 'wait'; } go(o, dt, d > 14 ? FAST : 3.4); return 'walk'; }
    const L = places[g.place]; if (!g.way.length) { if (d > 11) return waiting(o, dt, d); const place = g.place; g.mode = 'show'; g.stay = 9; g.look = L.see; line('there', place); return 'show'; }
    const past = long(spot(o), g.way) > far(me(), g.way[0]) + long(g.way[0], g.way.slice(1)) + 2; if (d > (night > 0.5 ? 9 : 12) && !past) return waiting(o, dt, d); g.wait = Math.max(0, g.wait - dt * 3);
    go(o, dt, clamp(d < 5 || past ? Math.max(2.4, who.speed + 1.8) : Math.max(1.3, who.speed + 0.4), 1.3, FAST)); return 'walk';
  }
  function waiting(o, dt, d) { face(o, dt, ...me()); g.wait += who.speed > 0.8 && d < 60 ? dt * 0.4 : dt; if (g.wait > 9 && !g.back && d < 120) { g.back = true; g.mode = 'fetch'; g.way = []; } else if (g.wait > 14 || d > 150) homeward(); return 'wait'; }
  // (asked while it is spoken to, it goes at once, and does not first hear itself out; spoken to again, it stands)
  return { g, lead, step, hold: (on) => on && !g.eager, heard: (secs) => { if (secs > 0) g.eager = false; }, stop: homeward, off, on: () => !!g.o && g.mode !== 'home',
    /** how far off it is while it leads: it can be spoken to a little farther away than the others */
    near: () => (g.o && g.mode !== 'home' ? far(spot(g.o), me()) : Infinity), is: (o) => g.o === o, does: Object.fromEntries(Object.keys(places).map((k) => [`lead ${k}`, () => lead(k)])) };
}
/** Whichever of `list` is near, or else one that is brought to stand a little way behind somebody, where nobody is looking. */
export function bring(list, who, ways, { near = 45, behind = 20 } = {}) {
  let o = null, d = Infinity; for (const q of list) { const l = Math.hypot(q.x - who.p.x, q.z - who.p.z); if (l < d) { d = l; o = q; } } if (!o || d < near) return o;
  for (const k of [Math.PI, 2.6, -2.6, 2.1, -2.1]) for (const r of [behind, behind * 0.6, behind * 1.4]) { const p = ways.nearest(who.p.x + Math.sin(who.yaw + k) * r, who.p.z + Math.cos(who.yaw + k) * r, 4); if (p) { [o.x, o.z] = p; return o; } } return null;
}
