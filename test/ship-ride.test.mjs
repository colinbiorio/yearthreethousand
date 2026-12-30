// How a ship rides (src/game/ships.js RIDE, stepRide): the roll that comes before the turn, what a hard turn costs, the
// nose on a stop, the hover that wanders, each ship at its own pace; the same at 30, 60 and 120 frames a second and after
// one long frame; every ship at rest is level. The drawings import three, so they are read here as text.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SP from '../src/game/ships.js';
import * as ST from '../src/game/ships/seat.js';
import * as IN from '../src/game/input.js';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('  ✓ ' + name); };
const near = (a, b, eps, msg) => assert.ok(Math.abs(a - b) <= eps, `${msg || ''} got ${a}, wanted ${b} ± ${eps}`);
const KINDS = SP.SHIPS.map((s) => s.kind), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), deg = (r) => (r * 180) / Math.PI;
// a ship high over the water, and the hands on it: `fly(s, inp, seconds, fps, each)`
const aloft = (kind, y = 300) => { const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); s.p[1] = y; return s; };
const fly = (s, inp, secs, fps = 60, each = null, opt = {}) => { const dt = 1 / fps, steps = Math.round(secs * fps); for (let i = 0; i < steps; i++) { SP.stepShip(s, { pitch: 0, move: [0, 0], ...inp }, dt, opt); each?.((i + 1) * dt); } return s; };
const AHEAD = { move: [0, 1], yaw: Math.PI };
const drawn = (s) => { const [tilt, yaw, bank] = SP.drawnOf(s); return { tilt, yaw, bank, nod: tilt - s.tilt, swing: wrap(yaw - s.yaw), roll: bank - s.bank, bob: s.bob || 0 }; };

ok('each ship\'s numbers are one row of one table: every ship has a row, every row the same numbers; the greater the ship the slower its pace and the smaller its angles', () => {
  assert.deepEqual(Object.keys(SP.RIDE), KINDS);
  const keys = Object.keys(SP.RIDE.skiff);
  for (const k of KINDS) { assert.deepEqual(Object.keys(SP.RIDE[k]), keys, k); for (const v of Object.values(SP.RIDE[k])) assert.ok(Number.isFinite(v) && v > 0, k); assert.ok(SP.RIDE[k].ease < 1 && SP.RIDE[k].rock < 1 && SP.RIDE[k].lead <= 1, k + ': it goes a little past and comes back'); }
  for (let i = 1; i < KINDS.length; i++) { const a = SP.RIDE[KINDS[i - 1]], b = SP.RIDE[KINDS[i]]; assert.ok(b.pace < a.pace && b.nose < a.nose && b.wander <= a.wander && b.shake < a.shake && b.tail < a.tail, KINDS[i] + ' is weightier than the ' + KINDS[i - 1]); }
  // the pace against the size: between the root of the length (a real craft's) and no slowing at all
  for (const k of KINDS.slice(1)) { const by = Math.sqrt(SP.SKIFF.length / SP.KIND[k].length), is = SP.RIDE[k].pace / SP.RIDE.skiff.pace; assert.ok(is >= by * 0.99 && is < 1, `${k}: ${is.toFixed(2)} of the skiff's pace (by its length ${by.toFixed(2)})`); }
});

ok('the spring is its own answer, not a sum of pushes: one long step is the same as many short ones, and a tab that slept comes back settled', () => {
  for (const [w, z] of [[9, 0.64], [1.5, 0.55], [7, 0.42]]) {
    const whole = [...SP.sprung(0.3, -1.2, 1, w, z, 0.5)];
    for (const fps of [30, 60, 120]) { let x = 0.3, u = -1.2; for (let i = 0; i < fps / 2; i++) [x, u] = SP.sprung(x, u, 1, w, z, 1 / fps); near(x, whole[0], 1e-9, `${fps} a second`); near(u, whole[1], 1e-9); }
    const slept = SP.sprung(0.3, -1.2, 1, w, z, 600); near(slept[0], 1, 1e-9, 'after ten minutes it is where it was going'); near(slept[1], 0, 1e-9);
    let past = 0, x = 0, u = 0; for (let i = 0; i < 600; i++) { [x, u] = SP.sprung(x, u, 1, w, z, 1 / 60); past = Math.max(past, x - 1); } assert.ok(past > 0.02 && past < 0.3, 'a little past, and back: ' + past.toFixed(3));
  }
});

ok('the roll comes first and the turn of it: the eye drawn aside, the dart\'s bank builds (slowly, then quicker) before its heading has moved; it goes a little past the bank the turn needs and settles; let go, it rocks a little past level and is level', () => {
  const s = fly(aloft('dart'), AHEAD, 6), y0 = s.yaw, inp = { ...AHEAD }, rows = [];
  near(Math.hypot(...s.v), SP.DART.speed, 1e-9, 'at its speed, level'); assert.equal(s.bank, 0);
  // 0.72 radians of the eye a second for 0.7 s (the board's turn), then held
  for (let i = 1; i <= 30; i++) { fly(s, inp, 0.1, 60, () => { if (i <= 7) inp.yaw += 0.72 / 60; }); rows.push({ bank: -drawn(s).bank, head: wrap(drawn(s).yaw - y0), v: Math.hypot(...s.v), bob: s.bob }); }
  const needs = Math.atan((SP.DART.speed * 0.72) / 9.8), eye = (t) => 0.72 * Math.min(0.7, t);
  assert.ok(rows[0].bank > 0.09 && rows[0].head < 0.25 * eye(0.1), `a tenth of a second in: banked ${deg(rows[0].bank).toFixed(1)} deg, its heading ${deg(rows[0].head).toFixed(1)} of the eye's ${deg(eye(0.1)).toFixed(1)}`);
  assert.ok(rows[1].bank - rows[0].bank > 1.3 * rows[0].bank, 'the roll builds: more in the second tenth than in the first');
  assert.ok(rows[1].bank / needs > 1.25 * (rows[1].head / eye(0.2)), 'the roll ahead of the turn');
  const most = Math.max(...rows.map((r) => r.bank)), least = Math.min(...rows.map((r) => r.bank));
  assert.ok(most > needs * 1.02 && most < needs * 1.2, `a little past what the turn needs: ${deg(most).toFixed(1)} of ${deg(needs).toFixed(1)}`);
  assert.ok(least < -0.02 && least > -0.16, 'let go, a little past level: ' + deg(least).toFixed(1));
  assert.ok(Math.abs(rows[29].bank) < 0.01, 'and level'); near(rows[29].head, eye(1), 0.01, 'on the eye\'s way');
});

ok('at any speed it still comes onto the eye\'s way and not past it, and a hanging ship turns as it ever did (there is nothing to bank against)', () => {
  for (const k of KINDS) {
    const S = SP.KIND[k], s = fly(aloft(k), AHEAD, 6), want = -Math.PI / 2; let past = 0, t = 0;
    while (Math.abs(s.yaw - want) > 1e-9 && t < 30) { fly(s, { move: [0, 1], yaw: Math.PI / 2 }, 1 / 60); t += 1 / 60; past = Math.min(past, s.yaw - want); }
    near(past, 0, 1e-9, k + ': not past it'); assert.ok(t < (Math.PI / 2) / S.turn + S.turn / S.spin + 0.45, `${k}: a quarter turn at its speed in ${t.toFixed(2)} s: its roll costs it under half a second`);
    // hanging still: the turning asked is the turning it gets
    const h = fly(aloft(k), { yaw: Math.PI }, 1), was = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, k); let spin = 0;
    for (let i = 0; i < 30; i++) { fly(h, { yaw: Math.PI / 2 }, 1 / 60); spin = wrap(spin - Math.min(S.turn, Math.max(0, S.spin * (i + 1) / 60)) / 60); }
    near(h.yaw, spin, 1e-9, k + ': a hover turn comes on at its spin, as before'); assert.equal(was.roll, 0);
  }
});

ok('a hard turn costs: banked, a ship gives up a share of its speed and sags, and has both back as it levels; low over the water it sags no further than there is room under it', () => {
  for (const k of KINDS) {
    const S = SP.KIND[k], R = SP.RIDE[k], s = fly(aloft(k), AHEAD, 8), inp = { ...AHEAD }; let slow = S.speed, sag = 0, bank = 0;
    // a turn its push can hold (what it takes across its way is 0.6 of its acceleration: a harder one it cuts across,
    // and loses more, as it did before): then all it gives up is the turn's own cost, the share of its table at that bank
    fly(s, inp, 2.5 + 4 / R.pace, 60, () => { inp.yaw += (0.6 * S.accel / S.speed) / 60; slow = Math.min(slow, Math.hypot(...s.v)); sag = Math.min(sag, s.bob); bank = Math.max(bank, Math.abs(s.bank)); });
    const share = Math.sin(bank) ** 2; assert.ok(bank > 0.5 && share > 0.25, k + ': banked ' + deg(bank).toFixed(1));
    near(1 - slow / S.speed, R.drag * share, 1e-6, `${k}: ${slow.toFixed(2)} of ${S.speed} m/s in the turn`); assert.ok(1 - slow / S.speed > 0.01 && 1 - slow / S.speed < 0.09, k + ': a little');
    assert.ok(-sag > 0.9 * R.sag * share && -sag < 1.25 * R.sag * share && -sag > 0.15, `${k}: sags ${(-sag).toFixed(2)} m`);
    fly(s, inp, 14); near(Math.hypot(...s.v), S.speed, 1e-6, k + ': its speed again'); assert.ok(Math.abs(s.bob) < 0.5 * SP.BOB[k][0] + 0.05, k + ': and its height');
    // at its hover over the water, turned hard: what is drawn of it is never under what it may ride on
    const low = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, k), hard = { ...AHEAD };
    fly(low, hard, 8, 60, (t) => { if (t > 3) hard.yaw += S.turn / 60; assert.ok(low.p[1] + low.bob >= S.keel - 1e-9, k + ': its keel over the water'); assert.ok((S.beam / 2) * Math.sin(Math.abs(low.bank)) <= low.p[1] + 1e-6, k + ': its side clear of it'); });
  }
});

ok('a stop is a flare that rocks back: let go at its speed, each ship\'s nose comes up as it slows, goes a little past level the other way and settles, each at its own pace; gathering speed its nose dips', () => {
  const seen = [];
  for (const k of KINDS) {
    const R = SP.RIDE[k], s = fly(aloft(k), AHEAD, 8); let up = 0, tUp = 0, down = 0, tDown = 0;
    fly(s, { yaw: Math.PI }, 14, 60, (t) => { const nod = drawn(s).nod; if (-nod > up) { up = -nod; tUp = t; } if (nod > down && t > tUp) { down = nod; tDown = t; } });
    assert.ok(up > R.nose && up < 2.4 * R.nose, `${k}: its nose ${deg(up).toFixed(1)} deg up at ${tUp.toFixed(2)} s`);
    assert.ok(down > 0.08 * up && down < 0.5 * up && tDown > tUp, `${k}: then ${deg(down).toFixed(1)} deg down at ${tDown.toFixed(2)} s`);
    assert.ok(Math.abs(drawn(s).nod) < R.wander + 1e-3, k + ': and it is level but for its hover');
    const g = fly(aloft(k), { yaw: Math.PI }, 3); let dip = 0; fly(g, AHEAD, 0.6 * SP.KIND[k].speed / SP.KIND[k].accel, 60, () => { dip = Math.max(dip, drawn(g).nod); });
    assert.ok(dip > 0.5 * R.nose, `${k}: gathering speed, its nose ${deg(dip).toFixed(1)} deg down`);
    seen.push({ k, tUp, up });
  }
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i].tUp > seen[i - 1].tUp && seen[i].up < seen[i - 1].up, `the ${seen[i].k} flares later and less than the ${seen[i - 1].k}`);
});

ok('the tail follows: as a turn at speed comes off, what is drawn swings a little past the heading and back; a rise is lagged and floated over', () => {
  for (const k of KINDS) {
    const S = SP.KIND[k], s = fly(aloft(k), AHEAD, 8); let wide = 0, back = 0;
    fly(s, { move: [0, 1], yaw: Math.PI / 2 }, 16, 60, () => { const w = -drawn(s).swing; if (s.yaw === -Math.PI / 2) { wide = Math.max(wide, w); back = Math.min(back, w); } });
    assert.ok(wide > 0.012 && wide < 0.12 && back < 0, `${k}: its tail ${deg(wide).toFixed(1)} deg wide of the way, then ${deg(-back).toFixed(1)} back`);
    const h = fly(aloft(k), { yaw: Math.PI }, 3); let lag = 0, over = 0;
    fly(h, { yaw: Math.PI, up: true }, 1.5, 60, () => { lag = Math.min(lag, h.bob); }); fly(h, { yaw: Math.PI }, 6, 60, () => { over = Math.max(over, h.bob); });
    assert.ok(lag < -0.05 && over > 0.05 && over < 0.2 * S.climb, `${k}: lags a rise ${(-lag).toFixed(2)} m, floats ${over.toFixed(2)} m over its top`);
  }
});

ok('steady at 30, 60 and 120 frames a second, and after one long frame: the same flight comes out the same, nothing runs away, and a tab that slept comes back to a ship that has settled', () => {
  for (const k of KINDS) {
    const S = SP.KIND[k], flown = [30, 60, 120].map((fps) => {
      const s = aloft(k), m = { bank: 0, up: 0, sag: 0, wide: 0 }, each = () => { const d = drawn(s); m.bank = Math.max(m.bank, Math.abs(d.bank)); m.up = Math.max(m.up, -d.nod); m.sag = Math.min(m.sag, d.bob); m.wide = Math.max(m.wide, Math.abs(d.swing)); for (const v of [d.tilt, d.yaw, d.bank, d.bob, ...s.p, ...s.v]) assert.ok(Number.isFinite(v), k + ' at ' + fps); };
      fly(s, AHEAD, 5, fps, each); fly(s, { move: [0, 1], yaw: Math.PI / 2 }, 5, fps, each); fly(s, { yaw: Math.PI / 2 }, 6, fps, each);
      return { ...m, x: s.p[0], z: s.p[2], yaw: s.yaw, rest: drawn(s) };
    });
    const [a, b, c] = flown;
    for (const o of [a, c]) {
      near(o.bank, b.bank, 0.06, `${k}: its bank's most`); near(o.up, b.up, 0.035 + 0.1 * b.up, `${k}: its flare`); near(o.sag, b.sag, 0.05 + 0.25 * Math.abs(b.sag), `${k}: its sag`); near(o.wide, b.wide, 0.02, `${k}: its tail's swing`);
      near(o.yaw, b.yaw, 1e-9, `${k}: its heading`); assert.ok(Math.hypot(o.x - b.x, o.z - b.z) < 0.06 * S.speed * 10, `${k}: where it came to: ${Math.hypot(o.x - b.x, o.z - b.z).toFixed(1)} m apart`);
    }
    assert.ok(b.bank < (SP.BANK[k] + 0.2) && b.up < 0.45 && Math.abs(b.sag) < 4 && b.wide < 0.15, k + ': within bounds');
    // one long frame in the middle of a hard turn at speed (a tenth of a second is the most the game ever hands it; ten
    // seconds is a tab that slept and a caller that did not clamp it)
    for (const long of [0.1, 10]) {
      const s = fly(aloft(k), AHEAD, 5); fly(s, { move: [0, 1], yaw: Math.PI / 2 }, 0.5 * (Math.PI / 2) / S.turn);
      SP.stepShip(s, { move: [0, 1], yaw: Math.PI / 2, pitch: 0 }, long); const d = drawn(s);
      for (const v of [d.tilt, d.yaw, d.bank, d.bob, ...s.p, ...s.v]) assert.ok(Number.isFinite(v), k + ' after ' + long + ' s');
      assert.ok(Math.abs(d.bank) < SP.BANK[k] + 0.2 && Math.abs(d.nod) < 0.5 && Math.abs(d.swing) < 0.2 && Math.abs(d.bob) < 5, `${k}: after one frame of ${long} s it is within bounds`);
      fly(s, { yaw: Math.PI / 2 }, 20); assert.ok(Math.abs(s.bank) < 1e-6 && Math.abs(drawn(s).nod) < SP.RIDE[k].wander + 1e-3, k + ': and it settles as ever');
    }
  }
});

ok('every ship comes to rest level: on its feet it is still and level to the last hair; hanging in a still air it is level; hanging in a live one it wanders a degree or two, slowly, and never the same twice', () => {
  for (const k of KINDS) {
    const S = SP.KIND[k], R = SP.RIDE[k];
    // flown hard, then sunk onto the ground
    const s = fly(SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, k), AHEAD, 3); fly(s, { move: [0, 1], yaw: Math.PI / 2 }, 2); fly(s, { yaw: Math.PI / 2, down: true }, 12 + 60 / S.climb); fly(s, { yaw: Math.PI / 2 }, 8);
    near(s.p[1], S.keel + SP.GEAR[k].len, 1e-9, k + ': on its feet'); const d = drawn(s);
    assert.equal(s.bank, 0, k + ': its bank gone to nothing'); for (const v of [d.roll, d.nod, d.swing, d.bob + SP.SETTLE.sit * SP.SETTLE.give * SP.GEAR[k].len, ...s.ride.u]) assert.ok(Math.abs(v) < 1e-6, `${k}: level and still on its feet (a little down on its legs: SETTLE): ${v}`);
    // hanging in a still air (somebody who asked for less motion)
    const q = fly(aloft(k), AHEAD, 4, 60, null, { air: { calm: true } }); fly(q, { yaw: Math.PI }, 30, 60, null, { air: { calm: true } });
    for (const v of [drawn(q).bank, drawn(q).nod, drawn(q).swing, q.bob]) assert.ok(Math.abs(v) < 1e-6, `${k}: level in a still air: ${v}`);
    // hanging in a live air
    const h = fly(aloft(k), { yaw: Math.PI }, 5), most = [0, 0, 0, 0], sum = [0, 0, 0, 0], trace = [];
    fly(h, { yaw: Math.PI }, 120, 30, (t) => { const d = drawn(h), v = [d.bank, d.nod, d.swing, d.bob]; v.forEach((x, i) => { most[i] = Math.max(most[i], Math.abs(x)); sum[i] += x; }); if (Math.abs(t % 1) < 1e-6 || Math.abs((t % 1) - 1) < 1e-6) trace.push(d.bank); });
    assert.ok(most[0] > 0.3 * R.wander && most[0] <= 1.3 * R.wander && most[1] <= R.wander && most[2] <= R.wander && most[3] <= 1.3 * SP.BOB[k][0], `${k}: it wanders ${most.map((v) => v.toFixed(4))}`);
    assert.ok(Math.abs(sum[0] / 3600) < 0.35 * R.wander, k + ': about level');
    // never the same twice: no stretch of ten seconds comes round again in two minutes
    let same = 0; for (let lag = 10; lag < trace.length - 10; lag++) { let diff = 0; for (let i = 0; i < 10; i++) diff = Math.max(diff, Math.abs(trace[i] - trace[i + lag])); if (diff < 0.05 * R.wander) same++; } assert.equal(same, 0, k + ': never the same twice');
  }
});

ok('the wind leans a hanging ship into it and turns its nose to it, the light ones most; nothing of its ride moves where it is or what it meets: the rule alone says that', () => {
  const lean = [];
  for (const k of KINDS) {
    const wind = [20, 0, 0], a = fly(aloft(k), { yaw: Math.PI }, 30, 60, null, { air: { wind } }), b = fly(aloft(k), { yaw: Math.PI }, 30, 60, null, { air: { wind: [0, 0, 0] } }), R = SP.RIDE[k];
    // the wind blows toward its left (+X): it leans to its right, into it (a bank of + is its left side up), its nose to the right
    assert.ok(drawn(a).bank - drawn(b).bank > 0.6 * R.gust && drawn(a).swing - drawn(b).swing < -0.3 * R.gust, `${k}: leans ${deg(drawn(a).bank).toFixed(2)} deg into the wind`);
    lean.push(drawn(a).bank - drawn(b).bank);
    // the same hands, in a storm and in no air at all: the same ship in the same place
    const x = aloft(k), y = aloft(k), inp = { ...AHEAD };
    for (let i = 0; i < 600; i++) { if (i > 200 && i < 400) inp.yaw += 0.01; inp.up = i > 450; SP.stepShip(x, { pitch: 0.3, ...inp }, 1 / 60, { air: { wind: [14, 0, -19] } }); SP.stepShip(y, { pitch: 0.3, ...inp }, 1 / 60); }
    assert.deepEqual([x.p, x.v, x.yaw, x.tilt, x.bank, x.jet, x.gear], [y.p, y.v, y.yaw, y.tilt, y.bank, y.jet, y.gear], k + ': the air does not move it');
    assert.ok(Math.abs(drawn(x).bank - drawn(y).bank) > 1e-4, k + ': it only shows');
  }
  for (let i = 1; i < lean.length; i++) assert.ok(lean[i] < lean[i - 1], 'the heavier, the less');
});

ok('a ship somebody stands on holds its deck level under them (what is solid of it is level) and only rides up and down; for somebody who asked for stillness, from its seat, it answers the hands a third as far', () => {
  for (const k of KINDS) {
    const R = SP.RIDE[k], air = { wind: [20, 0, 12], level: true }, s = fly(aloft(k), { yaw: Math.PI }, 20, 60, null, { air }), most = [0, 0, 0, 0];
    fly(s, { yaw: Math.PI }, 60, 30, () => { const d = drawn(s); [d.bank, d.nod, d.swing, d.bob].forEach((x, i) => { most[i] = Math.max(most[i], Math.abs(x)); }); }, { air });
    assert.ok(most[0] < 1e-6 && most[1] < 1e-6 && most[2] < 1e-6, `${k}: its deck level in a wind: ${most.map((v) => v.toExponential(1))}`); assert.ok(most[3] > 0.3 * SP.BOB[k][0], k + ': and it rides up and down');
    const stop = (opt) => { const q = fly(aloft(k), AHEAD, 8, 60, null, opt); let up = 0; fly(q, { yaw: Math.PI }, 6, 60, () => { up = Math.max(up, -drawn(q).nod); }, opt); return up; };
    const whole = stop({ air: { calm: true } }), third = stop({ air: { calm: true, soft: 0.35 } });
    near(third, 0.35 * whole, 1e-9, k + ': a third of its flare'); assert.ok(whole > R.nose, k);
  }
});

ok('far over its own speed a ship shudders, the small ones most; at its own speed in a quiet air it does not', () => {
  for (const k of KINDS) {
    const R = SP.RIDE[k], s = fly(aloft(k, 5000), AHEAD, 6), calm = []; fly(s, AHEAD, 2, 60, () => calm.push(drawn(s).roll));
    const jit = (a) => { let m = 0; for (let i = 2; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - 2 * a[i - 1] + a[i - 2])); return m; };
    SP.setThrottle(s, 9); fly(s, { yaw: Math.PI }, 6); const fast = []; fly(s, { yaw: Math.PI }, 2, 60, () => fast.push(drawn(s).roll));
    assert.ok(jit(fast) > 0.5 * R.shake && jit(fast) < 5 * R.shake && jit(calm) < 0.05 * R.shake, `${k}: ${jit(fast).toExponential(1)} against ${jit(calm).toExponential(1)}`);
  }
});

ok('the pilot rides it: the seat is where the ship is drawn, a body aboard is carried there, and a point of it turned and turned back is itself', () => {
  for (const k of KINDS) {
    const s = fly(aloft(k), AHEAD, 4); fly(s, { move: [0, 1], yaw: Math.PI / 2, pitch: 0.4 }, 0.6);
    const d = drawn(s); assert.ok(Math.abs(d.roll) + Math.abs(d.nod) + Math.abs(d.swing) > 1e-3, k + ': riding');
    const body = { p: [0, 0, 0] }; SP.carry(s, body); assert.deepEqual(body.p, SP.seatAt(s)); assert.equal(body.yaw, s.yaw);
    const ruled = SP.posePoint({ kind: k, p: s.p, yaw: s.yaw, tilt: s.tilt, bank: s.bank, bob: s.bob }, SP.KIND[k].seat), seat = SP.seatAt(s);
    assert.ok(Math.hypot(seat[0] - ruled[0], seat[1] - ruled[1], seat[2] - ruled[2]) > 1e-4, k + ': the seat goes with what is drawn');
    for (const v of [[1, 0, 0], [0, 1, 0], [0.3, -0.5, 0.8]]) { const w = SP.posePoint(s, v).map((x, i) => x - s.p[i] - (i === 1 ? s.bob : 0)), back = SP.toPose(s, w); for (let i = 0; i < 3; i++) near(back[i], v[i], 1e-12, k); }
  }
});

ok('drawn: the hull is turned as it rides, the seated figure with it; the game says of a ship what is seen of it; the ship somebody flies has a still air when their system asks for less motion', () => {
  const hull = read('src/game/ships/hull.js'), view = read('src/game/view.js');
  assert.ok(hull.includes("import { drawnOf, JETS, JET_NECK, burn, burnOf } from '../ships.js';") && hull.includes('const d = drawnOf(s);') && hull.includes('body.rotation.set(d[0], d[1], d[2]);'));
  assert.ok(view.includes('drawn = ship ? drawnOf(ship) : null') && view.includes("SHIPE.set(drawn[0], drawn[1], drawn[2], 'YXZ')"));
  assert.ok(view.includes('const d = drawnOf(sh); return { kind: sh.kind, p: [sh.p[0], sh.p[1] + (sh.bob || 0), sh.p[2]]'));
  assert.ok(view.includes('air: shipAir(true), wet: wetAt }') && view.includes('air: sh.sub ? null : shipAir(false, K.body.on === sh), wet: wetAt }') && view.includes('SHIP_AIR[flown && calmEye() ? 1 : stood ? 2 : 0]') && view.includes('if (flown) a.soft = inSeat() ? 0.35 : 1;'));
  assert.ok(/const calmEye = \(\) => [^;]*still0\?\.matches/.test(view), 'the system\'s own setting for less motion is heard');
});
// ---- THE EYE THAT TRAILS (ships/seat.js TRAIL): a ship and the eye over it, stepped together as the view steps them
const flown = (kind, fps = 60, opt = {}) => {
  const s = aloft(kind), T = ST.newTrail(), eye = { yaw: Math.PI, pitch: 0 }, dt = 1 / fps;
  const go = (inp, secs, each = null) => { const steps = Math.round(secs * fps); for (let i = 0; i < steps; i++) { each?.((i + 1) * dt, 'before'); SP.stepShip(s, { pitch: eye.pitch, move: [0, 0], ...inp, yaw: eye.yaw }, dt); ST.trail(T, s, { yaw: eye.yaw, pitch: eye.pitch, ...opt }, dt); each?.((i + 1) * dt, 'after'); } };
  return { s, T, eye, go, dt };
};

ok('the eye trails: the hand turns the picture at once and the boom comes round after it, so the ship is left toward the picture\'s edge and swings back across it; never further than its share of the picture, and on a phone held upright a third of that', () => {
  for (const k of KINDS) {
    const F = flown(k), { T, eye } = F; F.go({ move: [0, 1] }, 6); near(T.yaw, 0, 1e-9, k + ': flown straight, it is straight behind');
    let most = 0, at = 0, back = null, over = 0;
    F.go({ move: [0, 1] }, 5, (t, when) => { if (when === 'before') { if (t <= 0.7) eye.yaw += 0.72 * F.dt; return; } if (-T.yaw > most) { most = -T.yaw; at = t; } if (t > 0.7 && back == null && Math.abs(T.yaw) < 0.02) back = t; if (t > 0.7) over = Math.max(over, T.yaw); });
    // the hand turned the eye to its left (its yaw grew): the boom is still where it was, so the ship is to the right
    assert.ok(most > 0.1 && most <= ST.TRAIL.yaw[0] && at > 0.4 && at <= 0.72, `${k}: ${deg(most).toFixed(1)} deg to the side at ${at.toFixed(2)} s`);
    assert.ok(back != null && back < 0.7 + 12 / (ST.TRAIL.pace[0] + ST.TRAIL.pace[1] * SP.RIDE[k].pace) && over < 0.03, `${k}: back behind it ${(back - 0.7).toFixed(2)} s after the hand is still, ${deg(over).toFixed(2)} deg past`);
    near(T.yaw, 0, 1e-3, k + ': and straight behind again');
    // a flick: a quarter turn in a twentieth of a second
    let flick = 0; F.go({ move: [0, 1] }, 4, (t, when) => { if (when === 'before') { if (t <= 0.05) eye.yaw += (Math.PI / 2) * F.dt / 0.05; return; } flick = Math.max(flick, Math.abs(T.yaw)); });
    assert.ok(flick > 0.15 && flick <= ST.TRAIL.yaw[0], `${k}: a flick leaves it ${deg(flick).toFixed(1)} deg aside and no further`);
    // looked up: it is under the picture's middle a moment, less far
    let low = 0; F.go({ move: [0, 1] }, 3, (t, when) => { if (when === 'before') { if (t <= 0.5) eye.pitch += 0.6 * F.dt; return; } low = Math.max(low, Math.abs(T.pitch)); });
    assert.ok(low > 0.03 && low <= ST.TRAIL.pitch[0], `${k}: ${deg(low).toFixed(1)} deg`);
  }
  const wide = flown('dart'), tall = flown('dart', 60, { half: [0.235, 0.48] }); let a = 0, b = 0;
  for (const [F, put] of [[wide, (v) => { a = Math.max(a, v); }], [tall, (v) => { b = Math.max(b, v); }]]) { F.go({ move: [0, 1] }, 4); F.go({ move: [0, 1] }, 2, (t, when) => { if (when === 'before') { if (t <= 0.5) F.eye.yaw += 2 * F.dt; return; } put(Math.abs(F.T.yaw)); }); }
  assert.ok(b <= ST.TRAIL.yaw[1] * 0.235 + 1e-9 && b < 0.4 * a, `on a phone held upright ${deg(b).toFixed(1)} deg where a wide picture has ${deg(a).toFixed(1)}`);
});

ok('it falls back as a ship gathers speed and closes in as it slows; it leans a little with the bank; the view opens a little under a push; it trembles at full thrust and not before', () => {
  const pace = [];
  for (const k of KINDS) {
    const F = flown(k), { T, s } = F; F.go({}, 2); near(T.back, 0, 1e-6, k + ': hanging still, where it stands');
    let far = 0, at = 0, wide = 0; F.go({ move: [0, 1] }, 9, (t, when) => { if (when === 'after') { if (T.back > far) { far = T.back; at = t; } wide = Math.max(wide, T.fov); } });
    assert.ok(far > 0.18 && far < 0.3 && wide > 1.5 && wide <= ST.TRAIL.fov * 1.01, `${k}: ${far.toFixed(3)} of its distance further back at ${at.toFixed(2)} s, the view ${wide.toFixed(1)} deg wider`);
    near(T.back, ST.TRAIL.back[0], 0.01, k + ': at its speed, a tenth further back'); near(T.fov, 0, 0.05, k);
    assert.ok(Math.abs(T.shake[0]) + Math.abs(T.shake[1]) < 0.1 * ST.TRAIL.tremor, k + ': at its own speed it does not tremble');
    let roll = 0; F.go({ move: [0, 1] }, 3, (t, when) => { if (when === 'before') { if (t < 1.5) F.eye.yaw += 0.6 * SP.KIND[k].accel / SP.KIND[k].speed * F.dt; return; } roll = Math.max(roll, T.roll); });
    assert.ok(roll > 0.4 * ST.TRAIL.roll * 0.5 && roll < ST.TRAIL.roll * (SP.BANK[k] + 0.15), `${k}: leans ${deg(roll).toFixed(1)} deg with it`);
    // let go, it stops: the eye comes in to where it stands and hardly past it (a ship stopping does not fill the picture),
    // and as its nose comes up the eye rises a little over it, so the way ahead is not hidden
    F.go({ move: [0, 1] }, 6); let near0 = 0, at0 = 0, lift = 0, nose = 0; F.go({}, 12, (t, when) => { if (when !== 'after') return; if (T.back < near0) { near0 = T.back; at0 = t; } lift = Math.min(lift, T.pitch); nose = Math.min(nose, s.ride.nod); });
    assert.ok(near0 < -0.01 && near0 >= -ST.TRAIL.near, `${k}: stopping, ${(-near0).toFixed(3)} nearer at ${at0.toFixed(2)} s`); near(T.back, 0, 0.004, k + ': and where it stood');
    near(lift, -ST.TRAIL.flare[2] * Math.tanh(ST.TRAIL.flare[0] * Math.max(0, -nose - ST.TRAIL.flare[1]) / ST.TRAIL.flare[2]), 1e-9, `${k}: over its lifted nose`); if (-nose > 0.08) assert.ok(lift < -0.02 && lift >= -ST.TRAIL.flare[2], `${k}: ${deg(-lift).toFixed(1)} deg over a nose ${deg(-nose).toFixed(1)} deg up`);
    near(T.pitch, 0, 0.002 + ST.TRAIL.flare[0] * 1.3 * SP.RIDE[k].wander, k + ': and level behind it again');
    pace.push(at);
    // the throttle opened to its top: it trembles, a pixel or two
    SP.setThrottle(s, 9); let tremor = 0; F.go({}, 8, (t, when) => { if (when === 'after' && t > 6) tremor = Math.max(tremor, Math.abs(T.shake[0]), Math.abs(T.shake[1])); });
    assert.ok(tremor > 0.5 * ST.TRAIL.tremor && tremor <= 2 * ST.TRAIL.tremor, `${k}: trembles ${deg(tremor).toFixed(3)} deg`);
  }
  for (let i = 1; i < pace.length; i++) assert.ok(pace[i] >= pace[i - 1], 'the greater the ship, the later');
});

ok('from the seat the head takes most of the bank and not all of it, a little late, and is carried a little late: pressed back as the ship gathers speed, forward as it stops, a hand\'s breadth at most', () => {
  for (const k of KINDS) {
    const F = flown(k), { T, s } = F, S = SP.KIND[k]; let back = 0, fore = 0, side = 0, late = 0;
    F.go({ move: [0, 1] }, 8, (t, when) => { if (when === 'after') back = Math.min(back, T.head[2]); });
    F.go({ move: [0, 1] }, 4, (t, when) => { if (when === 'before') { F.eye.yaw += 0.6 * S.accel / S.speed * F.dt; return; } side = Math.max(side, Math.abs(T.head[0])); if (t < 0.25) late = Math.max(late, Math.abs(SP.drawnOf(s)[2]) * ST.TRAIL.lean - Math.abs(T.lean)); });
    const bank = SP.drawnOf(s)[2]; assert.ok(Math.abs(bank) > 0.4, k + ': banked ' + deg(bank).toFixed(1));
    near(T.lean, -ST.TRAIL.lean * bank, 0.02, `${k}: the horizon takes ${ST.TRAIL.lean} of its bank`); assert.ok(late > 0.01, k + ': a little late');
    F.go({}, 10, (t, when) => { if (when === 'after') fore = Math.max(fore, T.head[2]); });
    assert.ok(back < -0.02 && back > -0.09 && fore > 0.03 && fore < 0.12 && side < 0.081, `${k}: ${(-back * 100).toFixed(1)} cm back, ${(fore * 100).toFixed(1)} cm forward, ${(side * 100).toFixed(1)} cm aside`);
    near(T.lean, 0, 1e-3 + ST.TRAIL.lean * 1.3 * SP.RIDE[k].wander, k + ': level again, but for its hover'); near(T.head[2], 0, 1e-3, k);
  }
});

ok('calm (the person\'s own setting, or their system\'s for less motion): none of it, and let go of, nothing jumps; and the same at 30, 60 and 120 frames a second and after one long frame', () => {
  for (const k of KINDS) {
    const F = flown(k, 60, { calm: true }), { T } = F; let any = 0;
    F.go({ move: [0, 1] }, 9, (t, when) => { if (when === 'before') { if (t > 4 && t < 6) F.eye.yaw += 1.2 * F.dt; if (t > 6 && t < 6.5) F.eye.pitch += 0.4 * F.dt; return; } any = Math.max(any, Math.abs(T.yaw), Math.abs(T.pitch), Math.abs(T.back), Math.abs(T.roll), Math.abs(T.fov), Math.abs(T.lean), Math.abs(T.shake[0]), Math.abs(T.shake[1]), ...T.head.map(Math.abs)); });
    assert.equal(any, 0, k + ': still');
    ST.trail(T, F.s, { yaw: F.eye.yaw, pitch: F.eye.pitch }, 1 / 60); assert.ok(Math.abs(T.yaw) < 1e-9 && Math.abs(T.pitch) < 1e-9, k + ': let go of, it does not jump');
    const runs = [30, 60, 120].map((fps) => { const G = flown(k, fps), m = { side: 0, far: 0, near: 0 }; G.go({ move: [0, 1] }, 8, (t, when) => { if (when === 'before') { if (t > 5 && t <= 5.7) G.eye.yaw += 0.72 * G.dt; return; } m.side = Math.max(m.side, Math.abs(G.T.yaw)); m.far = Math.max(m.far, G.T.back); }); G.go({}, 8, (t, when) => { if (when === 'after') m.near = Math.min(m.near, G.T.back); }); return m; });
    for (const o of [runs[0], runs[2]]) { near(o.side, runs[1].side, 0.012, k + ': aside'); near(o.far, runs[1].far, 0.02, k + ': back'); near(o.near, runs[1].near, 0.03, k + ': near'); }
    for (const long of [0.1, 10]) { const G = flown(k); G.go({ move: [0, 1] }, 5); G.eye.yaw += 1.4; SP.stepShip(G.s, { move: [0, 1], yaw: G.eye.yaw, pitch: 0 }, long); ST.trail(G.T, G.s, { yaw: G.eye.yaw, pitch: 0 }, long);
      for (const v of [G.T.yaw, G.T.pitch, G.T.back, G.T.roll, G.T.fov, G.T.lean, ...G.T.shake, ...G.T.head]) assert.ok(Number.isFinite(v), k);
      assert.ok(Math.abs(G.T.yaw) <= ST.TRAIL.yaw[0] && G.T.back >= -0.3 && G.T.back < 0.4 && Math.abs(G.T.roll) < 0.1 && Math.abs(G.T.head[2]) < 0.12, `${k}: within bounds after one frame of ${long} s`); }
  }
  // the setting is kept with the other ways of looking, off until somebody asks, and the view hears both it and the system's
  assert.equal(IN.defaults().look.calm, false); const st = { v: null, getItem() { return this.v; }, setItem(_, v) { this.v = v; } }, b = IN.defaults(); b.look.calm = true; IN.saveBindings(st, b); assert.equal(IN.loadBindings(st).look.calm, true);
  const view = read('src/game/view.js'), menu = read('src/game/menu.js');
  assert.ok(/const calmEye = \(\) => !!still0\?\.matches \|\| !!input\?\.bindings\?\.look\?\.calm;/.test(view) && view.includes('calm: calmEye(), still }, dt)') && view.includes('trailed(dt, !eye.has, paused)') && view.includes('lean: calmEye() ? 0 : 1 }'));
  assert.ok(menu.includes('id="game-look-calm"') && menu.includes("t.id === 'game-look-calm') { look.calm = !!t.checked; keep(); }"));
  // where the eye stands goes by the boom; the way it looks is the hand's own, with nothing between
  assert.ok(view.includes('const sy = Math.sin(eye.yaw + (T ? T.yaw : 0)), cy = Math.cos(eye.yaw + (T ? T.yaw : 0)), pitchB = pitch0 + (T ? T.pitch : 0);'));
  assert.ok(view.includes("camera.rotation.set(pitch + (T ? T.shake[0] : 0), eye.yaw + (T ? T.shake[1] : 0), T ? T.roll : 0, 'YXZ');"));
  assert.ok(view.includes("camera.rotation.set(eye.pitch + head.pitch + H.shake[0], eye.yaw + head.yaw + H.shake[1], H.lean, 'YXZ');"));
});
ok('the hand\'s turn counts in a frame that took no time (a coarse clock gives such frames: a turn lost there would be a boom that never trails); and while the game waits the eye may be turned with nothing swinging for it afterwards', () => {
  for (const k of KINDS) {
    // the same turn twice: the hand's turn inside each frame that takes its time, and in a frame of no time ahead of each
    const A = flown(k), B = flown(k); let a = 0, b = 0; A.go({ move: [0, 1] }, 5); B.go({ move: [0, 1] }, 5);
    A.go({ move: [0, 1] }, 0.7, (t, when) => { if (when === 'before') A.eye.yaw += 0.72 * A.dt; else a = Math.max(a, Math.abs(A.T.yaw)); });
    for (let i = 0; i < 42; i++) {
      B.eye.yaw += 0.72 * B.dt; const was = B.T.yaw; ST.trail(B.T, B.s, { yaw: B.eye.yaw, pitch: B.eye.pitch }, 0);
      assert.ok(B.T.yaw < was, k + ': in the frame of no time the boom is already left behind'); B.go({ move: [0, 1] }, B.dt); b = Math.max(b, Math.abs(B.T.yaw));
    }
    assert.ok(a > 0.1, k); near(b, a, 2e-3, `${k}: as far aside either way (${deg(a).toFixed(2)} and ${deg(b).toFixed(2)} deg)`);
    for (const v of [B.T.back, B.T.roll, B.T.fov, B.T.lean, ...B.T.head]) assert.ok(Number.isFinite(v), k);
    // the game waits (a sheet is open over it): the eye is turned a long way, and the boom goes with it
    const C = flown(k); C.go({ move: [0, 1] }, 5); const at = C.T.yaw, far = C.T.back; C.eye.yaw += 1.5; C.eye.pitch -= 0.3;
    ST.trail(C.T, C.s, { yaw: C.eye.yaw, pitch: C.eye.pitch, still: true }, 1 / 60); near(C.T.yaw, at, 1e-12, k); near(C.T.back, far, 1e-12, k);
    ST.trail(C.T, C.s, { yaw: C.eye.yaw, pitch: C.eye.pitch }, 1 / 60); assert.ok(Math.abs(C.T.yaw) < 1e-6 && Math.abs(C.T.pitch) < 1e-6, k + ': nothing swings for it afterwards');
  }
});

// ---- ENGINES THAT ANSWER (ships.js JETS, burn, burnOf, flameLong, HEAT)
ok('the engines\' table is the drawings\' own: every ship\'s nozzles where its drawing puts them, as wide, their flames as long; the greater the ship the slower its engines come up', () => {
  assert.deepEqual(Object.keys(SP.JETS), KINDS);
  const art = (k) => read(`src/game/ships/${k}.js`), hull = read('src/game/ships/hull.js');
  assert.ok(art('skiff').includes('const ER = 0.34, EZ = -L / 2 - 0.32, EY = 0.12;') && art('skiff').includes('const jet = jetPivot(body, 0, EY, EZ); K.nozzle(jet, ER * 0.84, { ring: true, long: 5 });'));
  assert.ok(art('dart').includes('const jets = [-1, 1].map((sd) => jetPivot(body, sd * 0.908, 0.17, -5.98));') && art('dart').includes('K.nozzle(j, 0.17, { long: 13, petals: 10 });'));
  assert.ok(art('dhow').includes('const RING = { r: 1.15, y: -0.55, z: U0 - 0.45 };') && art('dhow').includes('const jet = jetPivot(body, 0, RING.y, RING.z); K.nozzle(jet, RING.r * 0.9, { ring: true, long: 5.5 });'));
  assert.ok(art('ark').includes('for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {') && art('ark').includes('const jet = jetPivot(body, cx, cy, EN.z0 - 0.15); jets.push(jet); K.nozzle(jet, EN.r * 0.86, { long: 7 });'));
  assert.ok(art('carrier').includes('for (const x of EN.xs) {') && art('carrier').includes('const jet = jetPivot(body, x, EN.y, EN.z + 0.6); jets.push(jet); K.nozzle(jet, EN.r * 0.84, { long: 9, petals: 16 });') && art('carrier').includes('const y = T[0].y0, r = S.underR, rows = [flat(r + 1.3, y - 0.1, x, z), flat(r + 0.9, y - 0.9, x, z)'));
  const at = (k) => SP.JETS[k].nozzles.map((z) => [...z.at, z.r, z.long].map((v) => +v.toFixed(4)));
  assert.deepEqual(at('skiff'), [[0, 0.12, -2.82, 0.2856, 5]]); assert.deepEqual(at('dart'), [[-0.908, 0.17, -5.98, 0.17, 13], [0.908, 0.17, -5.98, 0.17, 13]]);
  assert.deepEqual(at('dhow'), [[0, -0.55, -14.45, 1.035, 5.5]]); assert.deepEqual(at('ark'), [[6, 0, -37.15, 1.075, 7], [-6, 0, -37.15, 1.075, 7], [0, 6, -37.15, 1.075, 7], [0, -6, -37.15, 1.075, 7]]);
  assert.deepEqual(at('carrier'), [-40, -20, 0, 20, 40].map((x) => [x, -14, -206.4, 5.04, 9])); assert.equal(SP.JETS.carrier.under.length, 8);
  for (const u of SP.JETS.carrier.under) { near(u.at[1], -20.9, 1e-9); assert.equal(u.r, SP.CARRIER.underR); }
  // the drawing draws each nozzle's flame by that nozzle's own burn, as long as the rule says it is
  assert.ok(hull.includes('const on = Math.min(1.4, burn(s)), J = JETS[kind]?.nozzles;') && hull.includes('o = J?.[i] ? Math.min(1.4, burnOf(s, J[i])) : on; m.visible = o > 0.03; m.scale.set(1, 1, l * (0.25 + 0.95 * o));') && hull.includes('plumes.push([pm, r * long]);'));
  near(SP.flameLong(SP.JETS.dart.nozzles[0], 1), 0.17 * 13 * 1.2, 1e-9);
  for (let i = 1; i < KINDS.length; i++) assert.ok(SP.JETS[KINDS[i]].spool < SP.JETS[KINDS[i - 1]].spool && SP.JETS[KINDS[i]].hold <= SP.JETS[KINDS[i - 1]].hold, KINDS[i]);
  // a ship that has not ridden (the shipyard's, the one drawn in space) burns as it is asked: as it ever did
  assert.equal(SP.burn({ kind: 'dart', thrust: 0.7 }), 0.7); assert.equal(SP.burnOf({ kind: 'dart', thrust: 0.7 }, SP.JETS.dart.nozzles[0]), 0.7);
});

ok('a small nozzle that turns far has a neck, so its turning is seen: the dart\'s (a ring 9 cm long that swings through 69 degrees) is a ball in its mount and a banded sleeve over two of its radii long, its petals, its plasma, its flame and its glow at the end of it, all turning with the pivot; the other kinds are drawn as they were', () => {
  assert.deepEqual(SP.JET_NECK, { dart: 2.2 });
  const r = SP.JETS.dart.nozzles[0].r, long = SP.JET_NECK.dart * r; assert.ok(long > 0.3 && long < 0.5, 'a neck a forearm long: ' + long);
  // as it swings from astern to as far down as it goes, the end of its neck moves by more than twice the nozzle's own width (it moved by nothing)
  assert.ok(2 * long * Math.sin(SP.SWIVEL.dart / 2) > 2 * r, 'seen to swing');
  const hull = read('src/game/ships/hull.js');
  assert.ok(hull.includes('neck = ring ? 0 : JET_NECK[kind] || 0, o = neck * r;'), 'a ring engine turns whole and has none');
  assert.ok(hull.includes('f.turned([[0.835, 0.55], [0.954, 0.3], [1, 0], [0.954, -0.3], [0.835, -0.55], [0.7, -0.714]].map(([a, z]) => [a * r, z * r]), { n: 24, stuff: D });'), 'the ball in the mount');
  assert.ok(hull.includes('[0.94, 0.1 - neck], [1, -neck]].map(([a, z, st]) => [a * r, z * r, st]), { n: 24, stuff: D });') && hull.includes('} else f.turned([[r * 0.8, 0.35 * r], [r * 0.98, 0.25 * r], [r, 0]], { n: 24, stuff: D });'), 'the sleeve; without a neck, the collar as it was');
  assert.ok(hull.includes('p = (q, z, rr) => [rr * Math.cos(q), rr * Math.sin(q), z - o];') && hull.includes("g.translate(0, 0, ring ? 0 : -0.02 * r - o);") && hull.includes('pm.position.z = -0.3 * r - o;') && hull.includes('K.glow(jet, [0, 0, -0.7 * r - o], r * 3);'), 'petals, plasma, flame and glow at its end');
  // the heat begins where the flame does; a kind without a neck as before
  const src = read('src/game/ships.js'); assert.ok(src.includes('put(s, z.at, way, (0.3 + (JET_NECK[s.kind] || 0)) * z.r + long / 2, Math.max(z.r, long / 2), on);'));
  for (const k of KINDS) if (k !== 'dart') assert.equal(SP.JET_NECK[k], undefined, k);
});

ok('its engines come up as an engine spools: later than they are asked, each ship at its own pace, a little past and back; hanging they burn low to hold it up, more as it rises, hardly as it sinks, and on its feet they are out; the same at 30, 60 and 120 frames a second', () => {
  let slower = 0;
  for (const k of KINDS) {
    const J = SP.JETS[k], runs = [30, 60, 120].map((fps) => {
      const s = aloft(k), m = { hang: 0, half: null, asked: null, most: 0 }; fly(s, { yaw: Math.PI }, 8, fps); m.hang = SP.burn(s);
      fly(s, AHEAD, 9, fps, (t) => { const b = SP.burn(s); if (m.half == null && b >= (m.hang + 1) / 2) m.half = t; m.most = Math.max(m.most, b); }); m.at = SP.burn(s);
      fly(s, { yaw: Math.PI }, 9, fps); m.back = SP.burn(s);
      fly(s, { yaw: Math.PI, up: true }, 4, fps); m.rise = SP.burn(s); fly(s, { yaw: Math.PI, down: true }, 2.5, fps); m.sink = SP.burn(s);
      return m;
    }), m = runs[1];
    near(m.hang, J.hold, 0.01, k + ': hanging'); near(m.back, J.hold, 0.02, k + ': hanging again');
    assert.ok(m.half > 0.8 / J.spool && m.half < 2.2 / J.spool, `${k}: half its burn ${m.half.toFixed(2)} s after it was asked`);
    assert.ok(m.half > slower, `${k}: later than a lighter ship's (${m.half.toFixed(2)} s)`); slower = m.half;
    assert.ok(m.most > 1.004 && m.most < 1.1, `${k}: a little past (${m.most.toFixed(3)})`); near(m.at, 1, 0.01, k + ': and back to what is asked');
    assert.ok(m.rise > m.hang + 0.05 && m.rise < 0.5, `${k}: rising ${m.rise.toFixed(2)}`); assert.ok(m.sink < 0.1 && m.sink <= m.hang + 0.061, `${k}: sinking ${m.sink.toFixed(2)}`);
    for (const o of [runs[0], runs[2]]) { near(o.half, m.half, 0.04, k + ': half'); near(o.most, m.most, 0.02, k + ': most'); near(o.rise, m.rise, 0.02, k + ': rise'); }
    // sunk onto its feet, they go out; and they come on again as it lifts
    const g = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, k); fly(g, { yaw: Math.PI, down: true }, 6 + 40 / SP.KIND[k].climb); fly(g, { yaw: Math.PI }, 6);
    near(g.p[1], SP.KIND[k].keel + SP.GEAR[k].len, 1e-9, k + ': on its feet'); assert.ok(SP.burn(g) < 1e-3, `${k}: out on its feet (${SP.burn(g)})`);
    fly(g, { yaw: Math.PI, up: true }, 1.5); assert.ok(SP.burn(g) > 0.15, k + ': on again as it lifts');
  }
});

ok('in a turn the nozzles on the outside of it burn harder and the inner ones less; as its nose goes down, the upper ones; a ship with one nozzle burns as one', () => {
  for (const k of KINDS) {
    const J = SP.JETS[k].nozzles, s = fly(aloft(k), AHEAD, 6), all = () => J.map((z) => SP.burnOf(s, z));
    for (const b of all()) near(b, SP.burn(s), 1e-9, k + ': flown straight, all alike');
    // the eye turned to its left (its yaw grows): the ship turns left, its right-hand nozzles (x under 0) are the outer ones
    fly(s, { move: [0, 1], yaw: Math.PI + 1.2 }, 0.3 + 0.6 / SP.RIDE[k].pace); assert.ok(s.spin > 0.1 * SP.KIND[k].turn, k + ': turning left');
    const b = all(), by = (f) => J.map((z, i) => [f(z), b[i]]).sort((p, q) => p[0] - q[0]);
    if (J.length === 1) near(b[0], SP.burn(s), 1e-9, k);
    else { const side = by((z) => z.at[0]); assert.ok(side[0][1] > SP.burn(s) && side.at(-1)[1] < SP.burn(s), `${k}: right ${side[0][1].toFixed(3)}, left ${side.at(-1)[1].toFixed(3)}`); assert.ok(side[0][1] <= SP.burn(s) * (1 + SP.JET_DIFF) + 1e-9); }
    near(b.reduce((a, v) => a + v, 0) / b.length, SP.burn(s), 1e-9, k + ': as hard in all');
  }
  // the ark's upper and lower: the eye tipped down, its nose goes down, the upper one works
  const s = fly(aloft('ark'), AHEAD, 6); fly(s, { move: [0, 1], yaw: Math.PI, pitch: -0.9 }, 0.5); const [, , up, low] = SP.JETS.ark.nozzles.map((z) => SP.burnOf(s, z));
  assert.ok(s.ride.turn > 0 && up > low, `nose going down: upper ${up.toFixed(3)}, lower ${low.toFixed(3)}`);
});

ok('the heat of the engines is said, and nothing more: a plain list, one entry for each nozzle that burns (where the middle of its flame is in the world, how far it reaches, how hard it burns), kept up to date by one call a frame; empty when none burns', () => {
  assert.ok(Array.isArray(SP.HEAT) && SP.HEAT.length === 0);
  const on = (k) => { const g = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, k); fly(g, { yaw: Math.PI, down: true }, 6 + 40 / SP.KIND[k].climb); return fly(g, { yaw: Math.PI }, 6); };
  assert.equal(SP.heatOf([on('skiff'), on('dart'), on('dhow'), on('ark')]).length, 0, 'ships on their feet: nothing burns'); assert.equal(SP.HEAT.length, 0);
  assert.equal(SP.heatOf(null).length, 0); assert.equal(SP.heatOf([{ kind: 'nothing', p: [0, 0, 0] }]).length, 0);
  // a skiff hanging: one entry straight under its nozzle (its nozzle points down), small
  const h = fly(aloft('skiff'), { yaw: Math.PI }, 6), z = SP.JETS.skiff.nozzles[0], list = SP.heatOf([h]); assert.equal(list, SP.HEAT); assert.equal(list.length, 1);
  const e = list[0], long = SP.flameLong(z, SP.burn(h)), foot = SP.posePoint(h, z.at); assert.deepEqual(Object.keys(e), ['p', 'r', 'k']);
  near(e.k, SP.burn(h), 1e-12); near(e.r, Math.max(z.r, long / 2), 1e-12); near(Math.hypot(e.p[0] - foot[0], e.p[1] - foot[1], e.p[2] - foot[2]), 0.3 * z.r + long / 2, 1e-9, 'half its flame from its nozzle');
  assert.ok(foot[1] - e.p[1] > 0.9 * (0.3 * z.r + long / 2), 'under it: ' + (foot[1] - e.p[1]));
  // a dart at speed: two, astern of it, a flame's half-length away; the same two entries written over the next frame
  const d = fly(aloft('dart'), AHEAD, 6), two = SP.heatOf([d]); assert.equal(two.length, 2); assert.equal(two[0], e, 'the entries are kept and written over');
  for (const [i, q] of two.entries()) { const n = SP.JETS.dart.nozzles[i], at = SP.posePoint(d, n.at), l = SP.flameLong(n, 1); near(q.k, 1, 0.01); near(q.r, l / 2, 0.02); assert.ok(q.p[2] < at[2] - 0.8 * (l / 2) && Math.abs(q.p[0] - at[0]) < 0.2, 'astern of nozzle ' + i);
    near(Math.hypot(q.p[0] - at[0], q.p[1] - at[1], q.p[2] - at[2]), (0.3 + SP.JET_NECK.dart) * n.r + SP.flameLong(n, SP.burnOf(d, n)) / 2, 1e-9, 'its flame begins at the end of its neck'); }
  // the carrier: its five astern as it flies, and the eight under it as hard as they hold it up; several ships, one list
  const c = fly(aloft('carrier', 600), AHEAD, 12), many = SP.heatOf([h, d, c]); assert.equal(many.length, 1 + 2 + 5 + 8);
  for (const q of many.slice(-8)) { near(q.k, Math.min(1.4, c.lift), 1e-12); assert.ok(q.p[1] < c.p[1] - 20 && q.r >= 5); }
  for (const q of many) for (const v of [...q.p, q.r, q.k]) assert.ok(Number.isFinite(v));
  assert.equal(SP.heatOf([]).length, 0, 'and empty again');
  // the view keeps it, once a frame, and draws nothing for it
  const view = read('src/game/view.js'); assert.ok(view.includes('heatOf(K.world.ships);') && !/HEAT\b/.test(view.replace(/\/\/[^\n]*/g, '')));
});
// ---- what a ship stirs under it (ships.js WASH, washOf; ships/wake.js draws it)
// a ship hanging at its hover over a flat floor, let be long enough for its engines and its nozzles to settle
const hung = (kind, secs = 4) => { const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); fly(s, { move: [0, 0], yaw: Math.PI }, secs, 60, null, { floorAt: () => 0 }); return s; };
ok('under a nozzle that points down the floor is stirred where its jet lands: a hanging skiff, dart and dhow stir what is under them a little, less as they go up from it; on its feet a ship stirs nothing; the carrier\'s eight under it stir the water under each', () => {
  for (const kind of ['skiff', 'dart', 'dhow']) {
    const s = hung(kind), W = SP.washOf([s], () => 0, []);
    assert.equal(W.length, SP.JETS[kind].nozzles.length, kind + ': one for each nozzle');
    for (const e of W) { assert.ok(e.jet && e.p[1] === 0 && e.k > 0.05 && e.k < 0.4, `${kind}: stirred as hard as ${e.k.toFixed(2)}`); assert.ok(Math.hypot(e.p[0] - s.p[0], e.p[2] - s.p[2]) < SP.KIND[kind].length, kind + ': under it'); assert.ok(e.r > SP.JETS[kind].nozzles[0].r, kind); }
    const k0 = W[0].k; fly(s, { move: [0, 0], yaw: Math.PI, up: true }, 0.35, 60, null, { floorAt: () => 0 });
    const up = SP.washOf([s], () => 0, []); assert.ok(!up.length || up[0].k < k0, `${kind}: going up from it, it stirs it less (${k0.toFixed(2)} -> ${up[0]?.k.toFixed(2)})`);
    // high over it: nothing
    s.p[1] = 80; assert.equal(SP.washOf([s], () => 0, []).length, 0, kind + ': nothing from high up');
    // down onto its feet: its engines go out, and nothing is stirred
    const d = hung(kind, 1); fly(d, { move: [0, 0], yaw: Math.PI, down: true }, 6, 60, null, { floorAt: () => 0 });
    assert.ok(d.ride.load > 0.95 && SP.washOf([d], () => 0, []).length === 0, kind + ': on its feet nothing is stirred');
  }
  const c = hung('carrier', 6), W = SP.washOf([c], () => 0, []);
  assert.equal(W.length, SP.JETS.carrier.under.length, 'the carrier: its eight');
  for (const e of W) assert.ok(e.jet && e.k > 0.1 && e.k < 0.6 && Math.hypot(e.v[0], e.v[1]) < 0.3, 'straight down: ' + e.k.toFixed(2));
  // the floor is the floor's own where the jet lands: over a rise it is stirred higher
  const s = hung('skiff'), hill = SP.washOf([s], () => 0.3, []); assert.ok(hill.length === 1 && hill[0].p[1] === 0.3);
});

ok('behind a hull that goes low and quick the floor is stirred under its stern: a dart three metres over the water at its own speed (a third as hard as it can be), harder lower and quicker, not at all from high up or slowly; in the light or under the water, nothing', () => {
  const low = (kind, y, v) => { const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); s.p[1] = y; s.v = [0, 0, v]; s.gear = 0; return s; };
  const hull = (s) => SP.washOf([s], () => 0, []).filter((e) => !e.jet);
  const d = low('dart', 3, 42), W = hull(d);
  assert.equal(W.length, 1); const k3 = W[0].k; near(k3, 0.33, 0.04, 'the dart at 3 m and 42 m/s');          // (the entries are written over by the next asking: their numbers are taken here)
  near(W[0].p[2], d.p[2] - SP.DART.length / 2, 1e-9, 'under its stern'); assert.ok(W[0].p[1] === 0 && W[0].v[1] === 42 && W[0].r > SP.DART.beam / 2);
  assert.ok(hull(low('dart', 1.4, 42))[0].k > k3 * 1.8, 'lower: harder'); assert.ok(hull(low('dart', 3, 20))[0].k < k3 * 0.6, 'slower: less');
  assert.equal(hull(low('dart', 8, 42)).length, 0, 'from 8 m: nothing'); assert.equal(hull(low('dart', 1.4, 3)).length, 0, 'at a walk: nothing');
  // each ship at its own hover and speed drags one (the great ones ride low for their size)
  for (const kind of KINDS) { const S = SP.KIND[kind], w = hull(low(kind, S.hover, S.speed)); assert.ok(w.length === 1 && w[0].k > 0.5 && w[0].r >= S.beam / 2, `${kind}: ${w[0]?.k.toFixed(2)}`); }
  const lit = low('dart', 1.4, 42); lit.light = { phase: 'go' }; assert.equal(SP.washOf([lit], () => 0, []).length, 0, 'in the light');
  const sub = low('dart', 1.4, 42); sub.sub = true; assert.equal(SP.washOf([sub], () => 0, []).length, 0, 'under the water');
  // the list is kept and written over: the same entries the next frame, and none left when nothing is stirred
  const a = SP.washOf([d], () => 0), first = a[0]; assert.equal(a, SP.WASH); assert.equal(SP.washOf([d], () => 0)[0], first); assert.equal(SP.washOf([], () => 0).length, 0); assert.equal(SP.WASH.length, 0);
});

ok('a tip draws the wet out of the air only in a hard turn at speed, and as the air is damp: never level, never slowly, never a ship without such tips', () => {
  assert.deepEqual(Object.keys(SP.TIPS), ['skiff', 'dart']); assert.equal(SP.TIPS.dart, SP.DART.edges);
  const s = aloft('dart'); fly(s, AHEAD, 3);
  assert.equal(SP.tipsOn(s, 1), 0, 'level at speed');
  fly(s, { move: [0, 1], yaw: Math.PI - 2.2 }, 0.7);
  const hard = SP.tipsOn(s, 1); assert.ok(Math.abs(SP.drawnOf(s)[2]) > 1 && hard > 0.8, `banked ${deg(SP.drawnOf(s)[2]).toFixed(0)}: ${hard.toFixed(2)}`);
  near(SP.tipsOn(s, 0.3), 0.3 * hard, 1e-9, 'as the air is damp'); assert.equal(SP.tipsOn(s, 0), 0);
  const slow = aloft('dart'); slow.bank = 1.2; slow.v = [0, 0, 10]; assert.equal(SP.tipsOn(slow, 1), 0, 'slowly');
  const dhow = aloft('dhow'); dhow.bank = 0.75; dhow.v = [0, 0, 30]; assert.equal(SP.tipsOn(dhow, 1), 0, 'a ship without such tips');
  const lit = aloft('dart'); lit.bank = 1.2; lit.v = [0, 0, 42]; assert.ok(SP.tipsOn(lit, 1) > 0.9); lit.light = { phase: 'go' }; assert.equal(SP.tipsOn(lit, 1), 0, 'in the light');
});

ok('the wake keeps its budget, and the view only hands it what the rule says: so many grains at most and so many begun in a frame, a third on a lighter page; a full frame begins no more', () => {
  const wake = read('src/game/ships/wake.js'), view = read('src/game/view.js');
  assert.ok(wake.includes('WAKE_MOST = { full: 900, lite: 300 }, WAKE_FRAME = { full: 28, lite: 10 }, WAKE_RATE = { full: 180, lite: 60 }, WAKE_SHARE = 0.65;'));
  // what is asked for beyond its share is thinned, every wash alike, by how long each grain lasts (as long in the drawing as in the reckoning)
  assert.ok(wake.includes('const thin = Math.min(1, (WAKE_SHARE * P) / Math.max(1e-9, alive))') && wake.includes('alive += g.n * lasts(') && wake.includes('g.n * thin * step'));
  assert.ok(wake.includes('const LONG = 1.6, lasts = (kind, big) => WAKE_KIND[kind][0] * Math.min(LONG, 0.7 + 0.3 * big);') && wake.includes('life = pick(uLife, k) * min(1.6, 0.7 + 0.3 * big)'));
  assert.ok(wake.includes('if (room <= 0) return false; room--;') && wake.includes('room = most;'), 'a frame that is full begins no more');
  assert.ok(/new THREE\.Points\(G, M\)/.test(wake) && (wake.match(/new THREE\.(Points|Mesh|Sprite)\(/g) || []).length === 1, 'one set of points for all of it');
  assert.ok(wake.includes('depthWrite: false') && !/AdditiveBlending/.test(wake), 'it is dust and water, not light');
  assert.ok(wake.includes('Math.min(dt, 0.05)'), 'a long frame begins no more than a short one');
  assert.ok(view.includes('const list = washOf(K.world.ships, floorAt)') && view.includes('createWake(V.scene, { lite: K.lite })') && view.includes('A.wash(list, groundUnder, dt, K.clock);') && view.includes('if (waterAt(x, z)) return WET_UNDER;') && view.includes('if (e.jet && waterAt(e.p[0], e.p[2])) V.drop('));
  assert.ok(view.includes('if (K.wake && K.wake.scene !== V.scene) { K.wake.dispose(); K.wake = null; }') && view.includes('kept.wake?.dispose();'), 'it goes with its place');
  assert.ok(view.includes('const k = tipsOn(sh, damp);') && view.includes('stirred(dt, V);'));
});
ok('dust is the ground\'s own: the view says the floor\'s colour where the wash lands and how loose and dry it lies (the island\'s surfaces as its rocks\' feet have them; wet sand at the water\'s edge less and darker; grass and rock hardly any), the wake makes it a little paler, throws it out in a ring that rolls up at its edge, and lights it with the place\'s own lamps', () => {
  const wake = read('src/game/ships/wake.js'), view = read('src/game/view.js');
  assert.ok(view.includes("import { blockCells, FOOT } from './island/rocks.js';") && view.includes('const k = cover(G, x, z), h = G.height(x, z);') && view.includes('c ||= FOOT[is];'), 'the floor\'s own colour, not a chosen one');
  assert.ok(view.includes('LOOSE = { sand: 1, litter: 0.3, grass: 0.12, rock: 0.06, shore: 0.1 }') && view.includes('const w = 1 - smooth(0.15, 0.4, h); dark = 1 - 0.55 * w; dry = 1 - 0.7 * w;'), 'less and darker off wet sand');
  assert.ok(wake.includes('export const WAKE_PALE = 0.25, WAKE_SKY = 1;') && wake.includes('g.tint[c] = Math.min(0.95, (on.tint || STUFF.ground)[c] * (1 + WAKE_PALE) + 0.03);') && wake.includes('Math.max(0, Math.min(1, on.dry ?? 1))'));
  assert.ok(wake.includes('aTo.y * (k < 0.5 ? s * s : 1.0)') && wake.includes('wet ? 0.55 + 0.9 * R() : 0.8 + 0.4 * R()'), 'a ring, rolling up as it slows');
  assert.ok(wake.includes('o.isDirectionalLight && o.visible') && wake.includes('o.isHemisphereLight && o.visible') && wake.includes('#include <colorspace_fragment>') && !/uDay/.test(wake), 'lit by the lamps that are there');
  assert.ok(wake.includes('smoothstep(-0.15, 0.5, vK.z - q.y * vK.w)'), 'no edge cut where it meets the floor');
  assert.ok(view.includes('windXZ[0] = W.wind[0] || 0; windXZ[1] = W.wind[2] || 0;') && wake.includes('p.xz += uWind * soft * (t - s / hold);'), 'it goes with the wind');
});
// ---- setting down (ships.js SETTLE)
ok('the flare of a landing: coming down from high its engines hardly burn; in the last metres they burn to slow it, harder the nearer the ground, and the ground under it is stirred hardest as its feet meet it; within a second of standing they are out and nothing is stirred', () => {
  for (const kind of KINDS) {
    const S = SP.KIND[kind], G = SP.GEAR[kind], stand = S.keel + G.len;
    const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); s.p[1] = stand + 60; s.gear = 0;
    const seen = { high: 0, near: 0, kNear: 0, met: null, after: 1, kAfter: 1 };
    fly(s, { move: [0, 0], yaw: Math.PI, down: true }, 16, 60, (t) => {
      const room = s.p[1] - stand, b = SP.burn(s), k = SP.washOf([s], () => 0, []).reduce((a, e) => Math.max(a, e.k), 0);
      if (t > 1.5 && room > S.climb / SP.SETTLE.rate + 2) seen.high = Math.max(seen.high, b);          // (once the burn it hung with has died down)
      if (room < 0.5) { seen.near = Math.max(seen.near, b); seen.kNear = Math.max(seen.kNear, k); }
      if (seen.met == null && room < 0.02) seen.met = t;
      if (seen.met != null && t - seen.met > (kind === 'carrier' ? 3 : 1.2)) { seen.after = Math.min(seen.after, b); seen.kAfter = Math.min(seen.kAfter, k); }
    }, { floorAt: () => 0 });
    assert.ok(seen.high < 0.1, `${kind}: from high up its engines hardly burn (${seen.high.toFixed(2)})`);
    assert.ok(seen.near > 0.6 && seen.near < 0.9, `${kind}: in the last metre they burn to slow it (${seen.near.toFixed(2)})`);
    assert.ok(seen.kNear > (kind === 'ark' ? 0.15 : 0.45), `${kind}: the ground under it is stirred as its feet meet it (${seen.kNear.toFixed(2)})`);
    assert.ok(seen.after < 0.05 && seen.kAfter === 0, `${kind}: standing, they are out and nothing is stirred (${seen.after.toFixed(2)})`);
  }
  // let go of in the cushion, there is no flare: it hangs as it hangs
  const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, 'dart'); s.p[1] = SP.DART.keel + SP.GEAR.dart.len + 3;
  fly(s, { move: [0, 0], yaw: Math.PI }, 3, 60, null, { floorAt: () => 0 }); near(SP.burn(s), SP.JETS.dart.hold, 0.03, 'hanging low it burns to hold itself, no more');
});
ok('over water there is nothing to stand on: where the view says it is wet a ship\'s legs stay folded and it comes down to its keel; over ground they come down as ever', () => {
  for (const kind of KINDS) {
    const S = SP.KIND[kind], G = SP.GEAR[kind];
    const w = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); w.p[1] = S.keel + G.len + 12;
    let legs = 0; fly(w, { move: [0, 0], yaw: Math.PI, down: true }, 14, 60, () => { legs = Math.max(legs, w.gear); }, { floorAt: () => 0, wet: () => true });
    assert.ok(w.gear === 0 && legs <= 1 && Math.abs(w.p[1] - S.keel) < 1e-6, `${kind}: on the water, on its keel, legs ${w.gear.toFixed(2)}`);
    const hang = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); fly(hang, { move: [0, 0], yaw: Math.PI }, 4, 60, null, { floorAt: () => 0, wet: () => true }); assert.equal(hang.gear, 0, kind + ': hanging low over the water, legs folded');
    const d = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); d.p[1] = S.keel + G.len + 12;
    fly(d, { move: [0, 0], yaw: Math.PI, down: true }, 14, 60, null, { floorAt: () => 0, wet: () => false }); assert.ok(d.gear === 1 && Math.abs(d.p[1] - S.keel - G.len) < 1e-6, kind + ': over ground, on its legs');
  }
  const view = read('src/game/view.js');
  assert.ok(view.includes('const waterAt = (x, z) => K.world.wet(x, z) && !(K.world.ground?.depth && !(K.world.ground.depth(x, z) > 0));') && view.includes('const wetAt = (x, z) => !!K.world.ground && waterAt(x, z);') && (view.match(/wet: wetAt/g) || []).length === 2, 'the view tells the rule where it is wet, for the ship that is flown and the ones that are not');
});
ok('setting down: the last metres of a descent slow, so its legs are down before its feet meet the ground, and it meets it gently; its legs take its weight: it goes down onto them, comes up again once and stands a little down on them; rising, it is off them; the same at 30 and 120 frames a second', () => {
  const land = (kind, fps) => {
    const S = SP.KIND[kind], G = SP.GEAR[kind], give = SP.SETTLE.give * G.len, stand = S.keel + G.len;
    const s = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, kind); s.p[1] = stand + 3 * G.len + 30; s.gear = 0;
    const seen = { met: null, sink: 0, gear: 0, most: 0, over: Infinity, dips: 0, fall: 0 }; let was = 0, low = false;
    fly(s, { move: [0, 0], yaw: Math.PI, down: true }, 16, fps, (t) => {
      seen.fall = Math.max(seen.fall, -s.v[1]);
      if (seen.met == null) { if (s.p[1] - stand < 0.02) { seen.met = t; seen.sink = was; seen.gear = s.gear; } was = -s.v[1]; return; }
      const p = s.ride.press; seen.most = Math.max(seen.most, p);
      if (t - seen.met > 0.05) { if (p > 0.6 * give && !low && t - seen.met > 0.6) seen.dips++; low = p > 0.6 * give; }          // (a second going down onto them, after the first)
      if (seen.most > 0.3 * give) seen.over = Math.min(seen.over, p);
    }, { floorAt: () => 0 });
    return { s, S, G, give, seen };
  };
  for (const kind of KINDS) {
    const { s, S, give, seen } = land(kind, 60);
    assert.ok(seen.fall > 0.9 * S.climb, kind + ': from high up it comes down as quickly as it ever did');
    assert.ok(seen.met != null && seen.gear > 0.99, `${kind}: its legs are down as it meets the ground (${seen.gear.toFixed(2)})`);
    assert.ok(seen.sink <= SP.SETTLE.least + 0.05 && seen.sink > 0.5, `${kind}: it meets it at ${seen.sink.toFixed(2)} m/s`);
    assert.ok(seen.most > 0.4 * give && seen.most <= give + 1e-9, `${kind}: it goes down onto its legs by ${seen.most.toFixed(3)} m of ${give.toFixed(3)}`);
    assert.ok(seen.over < SP.SETTLE.sit * give * 1.01 && seen.dips === 0, `${kind}: and comes up again, once (to ${seen.over.toFixed(3)}; again: ${seen.dips})`);
    near(s.ride.press, SP.SETTLE.sit * give, 0.03 * give + 1e-4, kind + ': it stands a little down on them');
    assert.ok(s.ride.load > 0.99 && SP.burn(s) < 0.02, kind + ': its weight is on them and its engines are out');
    // the same at other frame rates
    for (const fps of [30, 120]) { const o = land(kind, fps); near(o.seen.most, seen.most, 0.12 * give, `${kind} at ${fps}: down onto them as far`); near(o.s.ride.press, s.ride.press, 0.03 * give + 1e-4, `${kind} at ${fps}`); }
    // rising: off them
    fly(s, { move: [0, 0], yaw: Math.PI, up: true }, 1, 60, null, { floorAt: () => 0 }); assert.equal(s.ride.press, 0, kind + ': risen, nothing presses them');
  }
  // flown along (its legs folded), nothing gives under it; and a person who asked for stillness has a third of it from the seat
  const calm = SP.placeShip({ p: [0, 0, 0], yaw: 0 }, () => 0, 'dart'); calm.p[1] = 6; let most = 0;
  fly(calm, { move: [0, 0], yaw: Math.PI, down: true }, 8, 60, () => { most = Math.max(most, calm.ride.press || 0); }, { floorAt: () => 0, air: { calm: true, soft: 0.35 } });
  const full = land('dart', 60).seen.most; assert.ok(most < 0.75 * full && most > 0, `calm from the seat: ${most.toFixed(3)} against ${full.toFixed(3)}`);
  // the drawings: the hull notes the press on the body, the legs are drawn as much shorter
  const hull = read('src/game/ships/hull.js'), gear = read('src/game/ships/gear.js');
  assert.ok(hull.includes('body.userData.press = s.ride?.press || 0;') && gear.includes('1 - (body.userData.press || 0) / L') && gear.includes('p.scale.y = k;'));
});
console.log(`\n${n} checks passed.`);
