// How a ship rides (src/game/ships.js RIDE, stepRide): the roll that comes before the turn, what a hard turn costs, the
// nose on a stop, the hover that wanders, each ship at its own pace; the same at 30, 60 and 120 frames a second and after
// one long frame; every ship at rest is level. The drawings import three, so they are read here as text.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as SP from '../src/game/ships.js';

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
    assert.equal(s.bank, 0, k + ': its bank gone to nothing'); for (const v of [d.roll, d.nod, d.swing, d.bob]) assert.ok(Math.abs(v) < 1e-6, `${k}: level and still on its feet: ${v}`);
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
  assert.ok(hull.includes("import { drawnOf } from '../ships.js';") && hull.includes('const d = drawnOf(s);') && hull.includes('body.rotation.set(d[0], d[1], d[2]);'));
  assert.ok(view.includes('drawn = ship ? drawnOf(ship) : null') && view.includes("SHIPE.set(drawn[0], drawn[1], drawn[2], 'YXZ')"));
  assert.ok(view.includes('const d = drawnOf(sh); return { kind: sh.kind, p: [sh.p[0], sh.p[1] + (sh.bob || 0), sh.p[2]]'));
  assert.ok(view.includes('air: shipAir(true) }') && view.includes('air: sh.sub ? null : shipAir(false, K.body.on === sh) }') && view.includes('SHIP_AIR[flown && calmEye() ? 1 : stood ? 2 : 0]') && view.includes('if (flown) a.soft = inSeat() ? 0.35 : 1;'));
  assert.ok(/const calmEye = \(\) => [^;]*still0\?\.matches/.test(view), 'the system\'s own setting for less motion is heard');
});
console.log(`\n${n} checks passed.`);
