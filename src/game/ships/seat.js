// ships/seat.js — FROM THE PILOT'S SEAT, as numbers (no page, no three: test/shipyard.test.mjs). Where the eye is in each
// ship, where the pane of glass with the numbers stands before it, and where the one who flies with them is. All of it in
// the ship's own frame (../ships.js: x left, y up, z ahead). Colin, 25 December 2026: "i'm excited to be able to just fly
// around the spaceship in our solar system".
import { KIND, RIDE, sprung, drawnOf } from '../ships.js';

// eye: from the seat; pane: from the eye, and how wide; mate: where its feet are, the way it faces (0 is ahead), and how it is there
export const SEATS = {
  skiff: { eye: [0, 0.74, 0.02], pane: [0, -0.18, 0.6, 0.35], mate: { p: [1.95, -0.35, 3.3], yaw: -0.12, how: 'flying' } },        // one seat: it flies at the wing
  dart: { eye: [0, 0.74, 0.05], pane: [0, -0.21, 0.72, 0.42], mate: { p: KIND.dart.rear, yaw: 0, how: 'seated' } },              // the seat behind; before the eye, its light on the pane
  dhow: { eye: [-0.95, 1.3, -1.2], pane: [0, -0.27, 0.92, 0.54], mate: { p: [0.12, -0.02, 0.65], from: 'seat', yaw: -0.2, how: 'standing' } },      // standing at the helm's right, clear of the sail
  ark: { eye: [0, 0.98, 0.1], pane: [0, -0.27, 0.92, 0.54], mate: { p: [1.35, -0.45, 2.4], from: 'seat', yaw: -0.25, how: 'standing' } },
  carrier: { eye: [0, 1.5, 0.1], pane: [0, -0.27, 0.92, 0.54], mate: { p: [1.4, -0.55, 2.55], from: 'seat', yaw: -0.2, how: 'standing' } },
};
const add = (a, b) => a.map((x, i) => x + b[i]);
export const eyeOf = (kind) => add(KIND[kind].seat, SEATS[kind].eye);
export const mateOf = (kind) => { const m = SEATS[kind].mate; return { p: m.from === 'seat' ? add(KIND[kind].seat, m.p) : [...m.p], v: [0, 0, 0], yaw: m.yaw, grounded: m.how !== 'flying', flying: m.how === 'flying', seated: m.how === 'seated' || null, dashT: 0, speaks: 0 }; };
/** where the pane stands from the eye and how wide it is drawn: [x, y, z, wide]. On a picture held upright (a phone) it is
 *  higher and narrower: all of it is seen, and the thumbs' buttons are under it. `fov` in degrees, upright */
export function paneAt(kind, aspect, fov) {
  const [x, y, z, w] = SEATS[kind].pane, tan = Math.tan((fov * Math.PI) / 360); if (aspect >= 0.9) return [x, y, z, w];
  return [x, -0.2 * tan * z, z, Math.min(w, 2 * z * tan * aspect * 0.6)];
}

// THE HEAD: held, it looks about while the ship goes on as it was; let go, it comes back to the way ahead
export const NECK = { yaw: 2.4, pitch: 1.1, back: 5 };
const hold = (v, m) => Math.min(m, Math.max(-m, v));
export function turnHead(head, look, held, dt) {
  if (held) { head.yaw = hold(head.yaw + look[0], NECK.yaw); head.pitch = hold(head.pitch + look[1], NECK.pitch); return true; }
  const k = Math.exp(-NECK.back * dt); head.yaw *= k; head.pitch *= k;
  if (Math.abs(head.yaw) + Math.abs(head.pitch) < 1e-3) head.yaw = head.pitch = 0;
  return false;
}
// THE EYE THAT TRAILS (29 December 2026: a ship under way is to look as a real one flies, and half of that is how it is
// looked at). Outside, the eye is carried behind the ship on a boom that has weight. The picture turns with the hand at
// once, as it always did, and the boom comes round after it: so the ship is left a little behind toward the picture's
// edge, rolls, and swings back across it (never further than `yaw` and `pitch`: radians at most, and that share of the
// picture's half-width, so on a phone held upright it stays well inside). It falls back as the ship gathers speed and
// closes in as it slows (`back`: of how far it stands, at the ship's own speed and under its own acceleration); it
// leans a little with the ship's bank (`roll`), opens a little under a push (`fov`, degrees) and trembles at full
// thrust, far over the ship's speed and in the light (`tremor`, radians). In the seat the head takes most of the bank
// and not all of it (`lean`), a little late, and is carried a little late (`head`: metres to a radian a second of roll,
// and under the ship's own acceleration). All at the ship's own pace (`pace`: a rate, and so much of ../ships.js RIDE's).
// calm (the person's own setting, or their system's for less motion): none of it, and the horizon level.
export const TRAIL = { pace: [1.7, 0.32], ease: 0.75, yaw: [0.3, 0.42], pitch: [0.1, 0.22], back: [0.1, 0.18], near: 0.05, flare: [0.5, 0.03, 0.1], roll: 0.06, fov: 2.5, tremor: 0.0016, lean: 0.75, head: [0.012, 0.05] };
const wrapA = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), smooth01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** what the eye keeps of it between frames, and what it says: yaw and pitch (radians the boom is from the way the eye
 *  looks), back (a share of how far the eye stands), roll (radians), fov (degrees), shake ([pitch, yaw], radians); and
 *  from the seat lean (the eye's roll, radians) and head ([x, y, z] metres in the ship's frame) */
export const newTrail = () => ({ y: 0, uy: 0, p: 0, up: 0, b: 0, ub: 0, r: 0, ur: 0, l: 0, ul: 0, hx: 0, uhx: 0, hz: 0, uhz: 0, push: 0, va: null, eye: null,
  yaw: 0, pitch: 0, back: 0, roll: 0, fov: 0, shake: [0, 0], lean: 0, head: [0, 0, 0] });
export function resetTrail(T) {
  T.y = T.uy = T.p = T.up = T.b = T.ub = T.r = T.ur = T.l = T.ul = T.hx = T.uhx = T.hz = T.uhz = T.push = 0; T.va = null; T.eye = null;
  T.yaw = T.pitch = T.back = T.roll = T.fov = T.lean = 0; T.shake[0] = T.shake[1] = 0; T.head[0] = T.head[1] = T.head[2] = 0;
  return T;
}
/** one step of it: the ship `s` (../ships.js), the way the eye looks now (yaw, pitch), the picture's half-angles
 *  (`half`: [across, upright], radians), whether it is to be calm */
export function trail(T, s, { yaw = 0, pitch = 0, half = [0.67, 0.48], calm = false, still = false } = {}, dt) {
  const S = KIND[s.kind] || KIND.skiff, R = RIDE[s.kind] || RIDE.skiff, w = TRAIL.pace[0] + TRAIL.pace[1] * R.pace, hold = (v, m) => Math.min(m, Math.max(-m, v));
  const dY = T.eye ? wrapA(yaw - T.eye[0]) : 0, dP = T.eye ? pitch - T.eye[1] : 0; if (T.eye) { T.eye[0] = yaw; T.eye[1] = pitch; } else T.eye = [yaw, pitch];
  if (calm) { const eye = T.eye; resetTrail(T); T.eye = eye; return T; }          // (it goes on knowing where the eye looks: let go of calm, nothing jumps)
  if (still) return T;          // (the game waits: where the eye looks is kept, and nothing swings for it afterwards)
  // the boom stays where it was as the hand turns the eye, and is brought round. The hand's turn counts in a frame that
  // took no time too (a browser with a coarse clock gives such frames, and a turn lost there would be a boom that
  // never trails): only the bringing round needs time.
  const my = Math.min(TRAIL.yaw[0], TRAIL.yaw[1] * half[0]), mp = Math.min(TRAIL.pitch[0], TRAIL.pitch[1] * half[1]);
  // (a ship that lifts its nose to stop would hide the way ahead: the eye rises a little over it, by TRAIL.flare: half of
  // what its nose is up past a hover's own wandering, and never more than a tenth of a radian)
  const over = TRAIL.flare[2] * Math.tanh((TRAIL.flare[0] * Math.max(0, -(s.ride?.nod || 0) - TRAIL.flare[1])) / TRAIL.flare[2]);
  T.y = hold(T.y - dY, 3 * my); T.p = hold(T.p - dP, 3 * mp);
  T.yaw = my * Math.tanh(T.y / my); T.pitch = mp * Math.tanh(T.p / mp) - over;
  if (!(dt > 0)) return T;
  let q = sprung(T.y, T.uy, 0, w, TRAIL.ease, dt); T.y = q[0]; T.uy = q[1];
  q = sprung(T.p, T.up, 0, w, TRAIL.ease, dt); T.p = q[0]; T.up = q[1];
  T.yaw = my * Math.tanh(T.y / my); T.pitch = mp * Math.tanh(T.p / mp) - over;
  // what its engines do to it along its way, in its own acceleration's measure, eased; in the light it is not pushed, it is light
  const va = s.v[0] * Math.sin(s.yaw) + s.v[2] * Math.cos(s.yaw), lit = !!s.light && s.light.phase !== 'gather';
  const a = T.va == null || lit ? 0 : hold((va - T.va) / dt / S.accel, 2); T.va = va;
  T.push += (a - T.push) * (1 - Math.exp(-6 * dt));
  // (as it slows the eye comes in to where it stands and hardly past it, TRAIL.near of its distance at most and eased:
  // nearer, a ship stopping would fill the picture)
  q = sprung(T.b, T.ub, TRAIL.back[0] * Math.min(1.5, Math.hypot(s.v[0], s.v[2]) / S.speed) + (T.push > 0 ? TRAIL.back[1] * T.push : TRAIL.near * Math.max(-1, T.push)), 0.7 * w, 0.6, dt); T.b = q[0]; T.ub = q[1];
  T.back = T.b < 0 ? -TRAIL.near * Math.tanh(-T.b / TRAIL.near) : T.b;
  const bank = drawnOf(s)[2];
  q = sprung(T.r, T.ur, -TRAIL.roll * bank, w, 0.8, dt); T.r = q[0]; T.ur = q[1]; T.roll = T.r;
  T.fov = TRAIL.fov * T.push;
  // the tremor: at full thrust, and with the ship's own shudder
  const A = TRAIL.tremor * Math.min(2, smooth01(0.95, 1.4, s.thrust || 0) + (s.ride?.shake || 0)), t = s.t || 0;
  T.shake[0] = A * Math.sin(t * 71) * (0.6 + 0.4 * Math.sin(t * 13.3 + 1)); T.shake[1] = A * Math.sin(t * 83 + 1.3) * (0.6 + 0.4 * Math.sin(t * 9.1));
  // from the seat: the head takes most of the bank, a little late, and is carried a little late
  q = sprung(T.l, T.ul, -TRAIL.lean * bank, 9, 0.8, dt); T.l = q[0]; T.ul = q[1]; T.lean = T.l;
  q = sprung(T.hx, T.uhx, hold(TRAIL.head[0] * (s.roll || 0), 0.08), 9, 0.7, dt); T.hx = q[0]; T.uhx = q[1];
  q = sprung(T.hz, T.uhz, -TRAIL.head[1] * T.push, 9, 0.7, dt); T.hz = q[0]; T.uhz = q[1];
  T.head[0] = T.hx; T.head[2] = T.hz;
  return T;
}

// in and out by the zoom: nearer than the eye stands outside is the seat; further is outside again
export const stepIn = (inside, zoom, atNearest) => (zoom < 0 && atNearest ? true : zoom > 0 ? false : inside);

/** what the pane says, from the line the place already says of the ship (space.js line(): its parts between dots), or on
 *  the island and in the void from its speed and height */
export function paneOf({ line = null, v = 0, high = 0, place = '', thr = 0 } = {}) {
  if (line) { const q = line.split(' · '), round = /^(going round it) at (.+)$/.exec(q.at(-1)); if (round) return { big: round[2], top: q[0], low: round[1], thr };
    return { big: q.length > 3 ? q[1] : q.at(-1), top: q[0], low: q.length > 3 ? [q[2], q[3]].join(' · ') : q.length > 2 ? q[1] : '', thr }; }
  const k = Math.round(v * 3.6);
  return { big: `${k.toLocaleString('en-US')} km/h`, top: place, low: `${high < 1000 ? `${Math.max(0, Math.round(high))} m` : `${(high / 1000).toFixed(1)} km`} up`, thr };
}
