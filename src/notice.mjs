// notice.mjs — IT NOTICES YOU (24 Dec 2026).
//
// Colin, 24 Dec: "same with the form ... we can always make it even better". Looked at as somebody new would, the
// body rippled and never took notice of anyone: a pointer came right up to it and nothing changed, and its light
// sat dead in the middle. What makes a thing look alive is that it attends. So its light goes to where its mind
// is, and its surface swells a little on that side.
//
// Where it looks, first that holds: your pointer or finger; your face, while it is face to face; down at what you
// are typing; up and aside while it thinks; straight at you while it speaks. With none of those it glances about,
// and comes back to you between glances. No model is asked and nothing is sent: it is arithmetic on what the page
// already knows (body.js senses). Pure, so a test can run it without a screen.
export const EDGE = 9;            // the stage's own numbers: nine is the edge of the frame (holo-stage.js)
const STIFF = 46, DAMP = 9.5;     // a spring a little under critical: it arrives, and settles
const MAX_DT = 0.05;

// where a sense says to look: x right, y up, both -1 to 1, and how much it cares, 0 to 1; null when none does
export function lookingAt(s = {}) {
  const n = (v) => (Number.isFinite(v) ? v : 0);
  if (s.near > 0) {
    const x = n(s.nx) / EDGE, y = n(s.ny) / EDGE, d = Math.hypot(x, y) || 1, far = Math.min(1, d) / d;
    return { x: x * far, y: y * far, care: 1 };
  }
  if (s.face > 0) return { x: Math.max(-1, Math.min(1, n(s.facex) / EDGE)), y: Math.max(-1, Math.min(1, n(s.facey) / EDGE)), care: 0.9 };
  if (s.typing) return { x: 0, y: -0.62, care: 0.8 };
  if (s.them > 0.05) return { x: 0, y: 0, care: 0.9 };         // they are speaking: it looks at them
  if (s.waiting) return { x: 0, y: 0, care: 0.9 };             // they have stopped, and it waits for the rest (createHeed, below)
  if (s.thinking > 0) return { x: 0.42, y: 0.56, care: 0.55 };
  if (s.voice > 0) return { x: 0, y: 0, care: 0.7 };
  return null;
}

// → notice(dt, senses, on): { x, y, z, care }, eased. z is toward whoever is looking at the screen.
export function createNotice(random = Math.random) {
  const at = { x: 0, y: 0, z: 1, care: 0 }, v = { x: 0, y: 0 };
  let glance = { x: 0, y: 0 }, left = 2, aside = false;
  return (dt, s, on = true) => {
    dt = Math.max(0, Math.min(MAX_DT, Number.isFinite(dt) ? dt : 0));
    let to = on ? lookingAt(s || {}) : { x: 0, y: 0, care: 0 };
    if (!to) {
      left -= dt;
      if (left <= 0) {
        aside = !aside;      // one glance away, then back to you
        const a = random() * Math.PI * 2, r = 0.3 + random() * 0.45;
        glance = aside ? { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 } : { x: 0, y: 0 };
        left = aside ? 0.9 + random() * 1.6 : 2.5 + random() * 4;
      }
      to = { ...glance, care: 0.4 };
    } else { left = 1.6; aside = false; glance = { x: 0, y: 0 }; }
    for (const a of ['x', 'y']) { v[a] += ((to[a] - at[a]) * STIFF - v[a] * DAMP) * dt; at[a] += v[a] * dt; }
    at.care += (to.care - at.care) * (1 - Math.exp(-dt * 3));
    at.z = Math.sqrt(Math.max(0.04, 1 - Math.min(1, at.x * at.x + at.y * at.y)));
    return at;
  };
}

// IT LISTENS (26 Dec 2026). It looked down while somebody typed, and the moment they stopped it looked about the room. A
// listener does more, and all of it can be seen: while you go on it holds still and comes a little nearer; each word you
// finish runs across it, from where it came; it nods where a sentence ends; when you stop it looks up and waits, and only
// then lets go; and what you send goes into it whole. Out loud it is the same, from the loudness its surface moved to
// already. What was typed is looked at here for where a word ends and goes nowhere; no model is asked, nothing is sent.
export const WAITS = 5;                    // seconds it goes on waiting, when you have stopped and sent nothing
const RINGS = 3, ACROSS = 1.15, APART = 0.3, NOD = 0.6, NODS_APART = 1.8, LOUD = 0.13, QUIET = 0.06;

// what a change to the line in the box was: a word or a sentence finished, all of it rubbed out, or neither
export function whatWasTyped(was = '', now = '') {
  if (!now.trim()) return was.trim() ? 'gone' : null;
  if (now.length <= was.length) return null;                           // mending it is not saying more
  if (/[.!?…。！？]["'”’)]*$/.test(now.trimEnd()) && !/[.!?…。！？]["'”’)]*$/.test(was.trimEnd())) return 'sentence';
  return /\s$/.test(now) && !/\s$/.test(was) ? 'word' : null;
}

// → { tell(kind), step(dt, s, on) }: step gives { heed 0..1, nod 0..1, waiting, below, go: how far round each ring is, k: how high }
export function createHeed() {
  const out = { heed: 0, nod: 0, waiting: false, below: true, go: [0, 0, 0], k: [0, 0, 0] }, ring = Array.from({ length: RINGS }, () => ({ t: 9, high: 0, whole: false }));
  let next = 0, since = 99, last = 99, nodAt = 9, nodded = 99, spoke = 0, hush = 99, loud = false, aloud = false;
  const run = (high, below, whole = false) => {
    if (last < APART && !whole) return;
    out.below = below; ring[next] = { t: 0, high, whole }; next = (next + 1) % RINGS; last = 0;
  };
  const nod = () => { if (nodded >= NODS_APART) { nodAt = 0; nodded = 0; } };
  return {
    tell(kind) {
      if (kind === 'gone') { since = 99; return; }
      if (kind === 'sent') { since = 99; run(0.1, true, true); return; }
      if (kind === 'word' || kind === 'sentence') { aloud = false; since = 0; run(0.035, true); if (kind === 'sentence') nod(); }
    },
    step(dt, s, on = true) {
      dt = Math.max(0, Math.min(MAX_DT, Number.isFinite(dt) ? dt : 0)); s ||= {};
      since += dt; last += dt; nodAt += dt; nodded += dt; hush += dt;
      const mine = s.voice > 0 || s.thinking > 0, level = mine || s.typing || !Number.isFinite(s.them) ? 0 : s.them;
      if (mine) { since = 99; spoke = 0; }                             // its own turn
      if (s.typing && !mine) { since = 0; aloud = false; }
      if (level > LOUD) { if (!loud) { loud = true; aloud = true; run(0.03, false); } since = 0; hush = 0; spoke += dt; }
      else if (level < QUIET) { loud = false; if (hush > 0.5 && spoke) { if (spoke > 0.5 && !mine) nod(); spoke = 0; } }
      const going = since < (aloud ? 0.9 : 0.1);
      out.waiting = on && !going && since < WAITS;
      const to = !on ? 0 : going ? 1 : out.waiting ? 0.75 : 0;
      out.heed += (to - out.heed) * (1 - Math.exp(-dt / (to > out.heed ? 0.5 : 1.3)));      // it comes at once and lets go slowly
      if (out.heed < 0.001 && !to) out.heed = 0;
      out.nod = on && nodAt < NOD ? Math.sin(Math.PI * nodAt / NOD) ** 2 : 0;
      ring.forEach((r, i) => {
        r.t += dt; const at = r.t / ACROSS;
        out.go[i] = Math.min(1, at) * Math.PI;
        out.k[i] = on && at < 1 ? r.high * Math.min(1, at * 6) * (r.whole ? Math.min(1, (1 - at) * 5) : (1 - at)) : 0;
      });
      return out;
    },
  };
}
