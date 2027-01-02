// IT KEEPS WORKING WHILE YOU ARE AWAY (y3kode 0.3.52). Run: node test/awake.test.mjs
//
// Colin, 24 Dec 2026: "the most harmful glitch is that i keep leaving my computer running and i come back to see
// that the work has stopped for whatever reason", and "there's definitely an issue with timestamps btw -- hundreds
// of messages in a row read 12:07 am". His Mac's own log said why the work stopped: plugged in, it went to sleep
// ten minutes after he left it; and a turn of his cut off by the connection was left where it fell.
//
// Four things, each tested where it lives: the computer is held awake while there is work, and a sleep is said
// (y3k-code/awake.mjs, with a stand-in for caffeinate: nothing here holds this computer); keep going tries again
// after a dropped connection and takes the checklist first (y3k-code/keep.mjs); every row of a conversation's file
// keeps its time (y3k-code/engine.mjs, against the stand-in `claude`); and the page never makes a time up
// (src/code/state.js).
//
// And the cup (0.3.86): the person's own hold, with macOS's own switches (y3k-code/awake.mjs createCup), the same
// stand-in for caffeinate. The page's half of it, the button and its sheet, is in test/code-client.test.mjs.
import assert from 'node:assert';
import { mkdtempSync, writeFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { createAwake, createCup, CUP, CUP_MOST, CUP_TRIES, readPower, sleptLine, clockOf, AWAKE_LOOK_MS, AWAKE_LINGER_MS, AWAKE_GAP_MS, AWAKE_SETTLE_MS } from '../y3k-code/awake.mjs';
import { createKeeper, FREE_REIGN, GO_ON, RESTARTED, NET_GO_ON, NET_TEXT, LIMIT_TEXT, KEEP_NET_STEPS, SAYS } from '../y3k-code/keep.mjs';
import { createStore } from '../y3k-code/store.mjs';
import { validateCommand, EVENTS } from '../y3k-code/protocol.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';
import { createState, apply } from '../src/code/state.js';
import * as pageProtocol from '../src/code/protocol.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const FAKE = join(ROOT, 'test', 'fakes', 'claude.mjs');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const base = mkdtempSync(join(tmpdir(), 'y3k-awake-'));
const S = 1000, M = 60 * S, H = 60 * M;

// --- the module on its own: a clock of ours, and a stand-in for caffeinate -------------------------------------------
function rig(over = {}) {
  const r = { t: new Date(2026, 11, 24, 1, 0).getTime(), m: 5000, want: null, on: true, plugged: true, starts: [], said: [], slept: [], fail: false };
  r.awake = createAwake({ able: true, on: () => r.on, need: () => r.want, now: () => r.t, mono: () => r.m, pid: 4242,
    start: (args) => {
      if (r.fail) throw new Error('no such tool');
      const c = { args, killed: false, fns: {}, on(ev, fn) { c.fns[ev] = fn; }, unref() {}, kill() { c.killed = true; } };
      r.starts.push(c); return c;
    },
    power: async () => r.plugged, onChange: (st) => r.said.push(st), onSlept: (g) => r.slept.push(g), ...over });
  // time passes (asleep or not, both clocks count it), then it looks
  r.pass = (ms) => { r.t += ms; r.m += ms; r.awake.look(); };
  r.held = () => r.awake.status().held;
  r.live = () => r.starts.filter((c) => !c.killed).map((c) => c.args.join(' '));
  return r;
}
const WORK = { level: 'work', why: 'turn' }, WAIT = { level: 'wait', why: 'keep' };

console.log('the computer is held awake while there is work (y3k-code/awake.mjs):');
await ok('a turn holds it awake on battery too; work that waits holds it only where macOS counts it, plugged in', async () => {
  const r = rig();
  r.awake.look();
  assert.deepEqual([r.starts.length, r.held()], [0, null], 'nothing to stay awake for: nothing held');
  r.want = WORK; r.pass(S);
  assert.deepEqual(r.starts[0].args, ['-i', '-s', '-w', '4242'], 'idle sleep held off, tied to the engine\'s own process');
  assert.deepEqual([r.held(), r.awake.status().why], ['work', 'turn']);
  const w = rig();
  w.want = WAIT; w.pass(S);
  assert.deepEqual(w.starts[0].args, ['-s', '-w', '4242'], 'the one macOS honours only on the charger');
  assert.deepEqual([w.held(), w.awake.status().why], ['wait', 'keep']);
  for (const args of [...r.starts, ...w.starts].map((c) => c.args)) assert.ok(!args.includes('-d') && !args.includes('-u'), 'the screen is left to sleep');
  r.awake.dispose(); w.awake.dispose();
});

await ok('more to stay awake for is held at once; less, only after a while, and never with a moment of neither', async () => {
  const r = rig();
  r.want = WAIT; r.pass(S);
  r.want = WORK; r.pass(S);
  assert.deepEqual(r.live(), ['-i -s -w 4242'], 'the stronger one took its place at once');
  assert.equal(r.starts[0].killed, true);
  // the turn ends, keep going waits: held as it was for a while (the next turn often follows at once)
  r.want = WAIT; r.pass(30 * S); r.pass(30 * S);
  assert.deepEqual([r.held(), r.starts.length], ['work', 2]);
  r.pass(AWAKE_LINGER_MS - 60 * S);
  assert.deepEqual([r.held(), r.live()], ['wait', ['-s -w 4242']]);
  // a turn in between puts the clock back
  r.want = WORK; r.pass(S); r.want = null; r.pass(AWAKE_LINGER_MS - S);
  assert.equal(r.held(), 'work');
  r.pass(S);
  assert.deepEqual([r.held(), r.live()], [null, []], 'nothing left to stay awake for: let go');
  // and each step down waits its own while: from a turn to waiting, then from waiting to nothing
  const d = rig();
  d.want = WORK; d.pass(S); d.want = WAIT; d.pass(AWAKE_LINGER_MS);
  assert.equal(d.held(), 'wait');
  d.want = null; d.pass(AWAKE_LINGER_MS - S);
  assert.equal(d.held(), 'wait', 'the second step down began its own while');
  d.pass(S);
  assert.equal(d.held(), null);
  r.awake.dispose(); d.awake.dispose();
});

await ok('switched off, it lets go at once and holds nothing; on again, it holds', async () => {
  const r = rig();
  r.want = WORK; r.pass(S);
  r.on = false; r.awake.look();
  assert.deepEqual([r.held(), r.live(), r.awake.status().on], [null, [], false]);
  r.pass(M); r.pass(M);
  assert.equal(r.starts.length, 1, 'nothing started while it is off');
  r.on = true; r.awake.look();
  assert.equal(r.held(), 'work');
  r.awake.dispose();
  assert.deepEqual(r.live(), [], 'an engine going down lets go');
  r.pass(M);
  assert.equal(r.starts.length, 2, 'and takes nothing after');
});

await ok('where it cannot (another system, a test\'s engine), nothing is ever held and it says so', async () => {
  const r = rig({ able: false });
  r.want = WORK; r.pass(S); r.pass(10 * M);
  assert.deepEqual([r.starts.length, r.said.length, r.slept.length], [0, 0, 0]);
  assert.deepEqual(r.awake.status(), { able: false, on: true, held: null, why: null, plugged: null });
  r.awake.dispose();
});

await ok('a caffeinate that ends by itself, or cannot be started, is not counted as holding; the next look tries again', async () => {
  const r = rig();
  r.want = WORK; r.pass(S);
  r.starts[0].fns.exit();
  assert.equal(r.held(), null);
  assert.equal(r.said.at(-1).held, null, 'and the page is told');
  r.pass(S);
  assert.deepEqual([r.held(), r.starts.length], ['work', 2]);
  // one that ended after another took its place changes nothing
  r.want = WAIT; r.pass(AWAKE_LINGER_MS);
  r.starts[1].fns.exit();
  assert.equal(r.held(), 'wait');
  const f = rig(); f.fail = true;
  f.want = WORK; f.pass(S);
  assert.deepEqual([f.held(), f.awake.status().why], [null, null], 'said as not held, not as awake');
  f.fail = false; f.pass(S);
  assert.equal(f.held(), 'work');
  r.awake.dispose(); f.awake.dispose();
});

await ok('the page is told when something changed, not at every look; whether it is plugged in, only while it is held', async () => {
  const r = rig();
  r.awake.look(); r.pass(S); r.pass(S);
  assert.equal(r.said.length, 1, 'three looks with nothing new: said once');
  r.plugged = false; r.want = WAIT; r.pass(S);
  await tick();
  assert.deepEqual(r.said.at(-1), { able: true, on: true, held: 'wait', why: 'keep', plugged: false });
  r.plugged = true; r.pass(S); await tick();
  assert.equal(r.said.at(-1).plugged, true, 'plugged in since: said');
  const n = r.said.length;
  r.pass(S); await tick();
  assert.equal(r.said.length, n);
  r.want = null; r.pass(AWAKE_LINGER_MS + S);
  assert.deepEqual(r.said.at(-1), { able: true, on: true, held: null, why: null, plugged: null });
  r.awake.dispose();
});

await ok('how it reads the charger: macOS\'s own words, and nothing made of an answer it cannot read', async () => {
  const run = (out, err = null) => (cmd, args, opts, cb) => { assert.deepEqual([cmd, args], ['/usr/bin/pmset', ['-g', 'batt']]); cb(err, out); };
  assert.equal(await readPower(run("Now drawing from 'AC Power'\n -InternalBattery-0 (id=1)\t100%; charged; 0:00 remaining present: true\n")), true);
  assert.equal(await readPower(run("Now drawing from 'Battery Power'\n -InternalBattery-0 (id=1)\t88%; discharging; 1:53 remaining present: true\n")), false);
  assert.equal(await readPower(run('something else')), null);
  assert.equal(await readPower(run("Now drawing from 'AC Power'", new Error('timed out'))), null);
  assert.equal(await readPower(() => { throw new Error('no pmset'); }), null);
});

console.log('a sleep is said (y3k-code/awake.mjs):');
await ok('a look that comes hours late, with something to stay awake for: said once it has been up a minute, from when to when', async () => {
  const r = rig();
  r.want = WAIT; r.pass(S); r.pass(AWAKE_LOOK_MS);
  const from = r.t;
  r.pass(3 * H);
  assert.equal(r.slept.length, 0, 'not at the first look after it');
  r.pass(AWAKE_LOOK_MS);
  assert.equal(r.slept.length, 0);
  r.pass(AWAKE_SETTLE_MS - AWAKE_LOOK_MS);
  assert.deepEqual(r.slept, [{ from, to: from + 3 * H, held: 'wait', plugged: null, on: true }]);
  r.pass(AWAKE_LOOK_MS); r.pass(AWAKE_LOOK_MS);
  assert.equal(r.slept.length, 1, 'once');
  r.awake.dispose();
});

await ok('the naps of one night are one sleep; a look a little late is none; nor is a clock someone set', async () => {
  const r = rig();
  r.want = WORK; r.pass(S);
  const from = r.t;
  r.pass(2 * H); r.pass(20 * S); r.pass(H); r.pass(AWAKE_LOOK_MS); r.pass(45 * M);
  assert.equal(r.slept.length, 0, 'it never stayed up a minute between them');
  r.pass(AWAKE_LOOK_MS); r.pass(AWAKE_LOOK_MS);
  assert.equal(r.slept.length, 1);
  assert.deepEqual([r.slept[0].from, r.slept[0].to, r.slept[0].held], [from, from + 2 * H + 20 * S + H + AWAKE_LOOK_MS + 45 * M, 'work']);
  // late, but under what a sleep would be
  const l = rig();
  l.want = WORK; l.pass(S); l.pass(AWAKE_LOOK_MS + AWAKE_GAP_MS); l.pass(M); l.pass(M);
  assert.equal(l.slept.length, 0);
  // the wall clock jumps, the one that counts time asleep does not: nobody slept
  l.t += 6 * H; l.awake.look(); l.pass(M); l.pass(M);
  assert.equal(l.slept.length, 0);
  r.awake.dispose(); l.awake.dispose();
});

await ok('with nothing to stay awake for a sleep is nobody\'s business; switched off with work waiting, it is said as that', async () => {
  const r = rig();
  r.awake.look(); r.pass(5 * H); r.pass(M); r.pass(M);
  assert.equal(r.slept.length, 0);
  r.on = false; r.want = WAIT; r.pass(S);
  const from = r.t;
  r.pass(4 * H); r.pass(M); r.pass(M);
  assert.deepEqual(r.slept, [{ from, to: from + 4 * H, held: null, plugged: null, on: false }]);
  assert.equal(r.starts.length, 0);
  r.awake.dispose();
});

await ok('what the conversation is told: the times, how long, and why it could sleep at all', async () => {
  const at = (d, h, m) => new Date(2026, 11, d, h, m).getTime();
  const night = { from: at(24, 2, 10), to: at(24, 9, 31) };
  assert.equal(sleptLine({ ...night, held: 'work', plugged: true }),
    'This computer was asleep from 2:10 am to 9:31 am (7 h 21 min), and nothing ran in that time. y3kode was keeping it awake, so the lid was closed, Sleep was chosen, or the battery ran out.');
  assert.match(sleptLine({ ...night, held: 'wait', plugged: false }), /nothing ran in that time\. It was on battery, where y3kode keeps it awake only while a turn is running: plugged in, it stays awake for work that waits too\.$/);
  assert.match(sleptLine({ ...night, held: 'wait', plugged: true }), /y3kode was keeping it awake, so the lid was closed/);
  assert.match(sleptLine({ ...night, held: null, plugged: null, on: false }), /Staying awake while there is work is switched off \(the context panel in kode has the switch\)\.$/);
  assert.equal(sleptLine({ ...night, held: null, plugged: null, on: true }), 'This computer was asleep from 2:10 am to 9:31 am (7 h 21 min), and nothing ran in that time.', 'it could not be held, and no reason is made up');
  assert.match(sleptLine({ from: at(23, 23, 14), to: at(24, 9, 31), held: 'work' }), /^This computer was asleep from Dec 23, 11:14 pm to 9:31 am \(10 h 17 min\)/);
  assert.match(sleptLine({ from: at(24, 12, 0), to: at(24, 12, 4), held: 'work' }), /from 12:00 pm to 12:04 pm \(4 min\)/);
  assert.equal(clockOf(at(24, 0, 5)), '12:05 am');
});

// --- the cup: awake because the person says so -----------------------------------------------------------------------
function cupRig(over = {}) {
  const r = { t: new Date(2026, 11, 30, 16, 20).getTime(), boot: 7 * H, want: null, starts: [], said: [], cfg: null, fail: false };
  r.make = (more = {}) => {
    r.cup = createCup({ able: true, need: () => r.want, now: () => r.t, pid: 4242, started: () => r.boot, kept: () => r.cfg, keep: (c) => { r.cfg = c; },
      start: (args) => {
        if (r.fail) throw new Error('no such tool');
        const c = { args, at: r.t, killed: false, fns: {}, on(ev, fn) { c.fns[ev] = fn; }, unref() {}, kill() { c.killed = r.starts.length; } };
        r.starts.push(c); return c;
      },
      onChange: (st) => r.said.push(st), ...over, ...more });
    return r.cup;
  };
  r.make();
  r.pass = (ms) => { r.t += ms; r.cup.look(); };
  r.up = () => r.starts.filter((c) => !c.killed && !c.gone).map((c) => c.args.join(' '));
  r.dies = () => { const c = r.starts.filter((x) => !x.killed && !x.gone).at(-1); c.gone = true; c.fns.exit(); };
  r.st = () => r.cup.status();
  return r;
}

console.log('the cup: awake because the person says so (y3k-code/awake.mjs createCup):');
await ok('off until they press; a time, or until they turn it off: caffeinate\'s own line, tied to the engine\'s process', async () => {
  const r = cupRig();
  assert.deepEqual(r.st(), { hold: null, minutes: null, until: null, screen: false, computer: true, disk: false, charger: false, keys: false, line: 'caffeinate -i', work: false, trouble: null });
  r.pass(M);
  assert.equal(r.starts.length, 0, 'nothing is held until they say so');
  assert.deepEqual(r.cup.set({ hold: 'time', minutes: 60 }), { ok: true });
  assert.deepEqual(r.starts[0].args, ['-i', '-t', '3600', '-w', '4242']);
  assert.deepEqual([r.st().hold, r.st().minutes, r.st().until - r.t, r.st().line], ['time', 60, H, 'caffeinate -i -t 3600']);
  assert.equal(r.said.at(-1).hold, 'time', 'and the page is told');
  r.cup.set({ hold: 'open' });
  assert.deepEqual([r.up(), r.st().until, r.st().minutes, r.st().line], [['-i -w 4242'], null, null, 'caffeinate -i']);
  r.pass(20 * H);
  assert.equal(r.up().length, 1, 'until they turn it off is until they turn it off');
  r.cup.set({ hold: 'off' });
  assert.deepEqual([r.up(), r.st().hold], [[], null]);
  r.cup.dispose();
});

await ok('each switch is one of caffeinate\'s letters, and the line said is the line run, but for the -w', async () => {
  assert.deepEqual(CUP, { screen: 'd', computer: 'i', disk: 'm', charger: 's', keys: 'u' });
  for (const [name, letters] of [['screen', '-di'], ['disk', '-im'], ['charger', '-is'], ['keys', '-iu']]) {
    const r = cupRig();
    r.cup.set({ [name]: true });
    assert.equal(r.starts.length, 0, 'a switch alone holds nothing');
    assert.equal(r.st().line, `caffeinate ${letters}`, 'the line follows the choices while it is off too');
    r.cup.set({ hold: 'time', minutes: 30 });
    assert.deepEqual(r.starts[0].args, [letters, '-t', '1800', '-w', '4242']);
    r.cup.dispose();
  }
  const all = cupRig();
  all.cup.set({ screen: true, disk: true, charger: true, keys: true, hold: 'time', minutes: 120 });
  assert.deepEqual([all.up(), all.st().line], [['-dimsu -t 7200 -w 4242'], 'caffeinate -dimsu -t 7200']);
  // what is not a choice is nothing: never an argument
  all.cup.set({ flags: '-x', mode: 'rm', '-d': true, hold: 'open', keys: false });
  assert.deepEqual(all.up(), ['-dims -w 4242']);
  all.cup.dispose();
});

await ok('a time is whole minutes, from one to a day; anything else is refused and changes nothing', async () => {
  const r = cupRig();
  for (const [asked, given] of [[0, 1], [-5, 1], [0.4, 1], [90.4, 90], [CUP_MOST, 1440], [1e9, 1440]]) {
    r.cup.set({ hold: 'time', minutes: asked });
    assert.deepEqual([r.st().minutes, r.starts.at(-1).args[2]], [given, String(given * 60)]);
  }
  const n = r.starts.length;
  for (const bad of [{ hold: 'time' }, { hold: 'time', minutes: NaN }, { hold: 'time', minutes: Infinity }, { hold: 'forever' }, { hold: '-t 5', screen: true }]) assert.equal(r.cup.set(bad).code, 'invalid');
  assert.deepEqual([r.starts.length, r.st().screen, r.st().minutes], [n, false, 1440]);
  r.cup.dispose();
});

await ok('its time up, it is off: when the tool ends, at the next look, or at the first look after a sleep', async () => {
  const r = cupRig();
  r.cup.set({ hold: 'time', minutes: 30 });
  r.pass(29 * M);
  assert.equal(r.st().hold, 'time');
  r.t += M; r.dies();
  assert.deepEqual([r.st().hold, r.st().trouble, r.starts.length, r.said.at(-1).hold], [null, null, 1, null], 'it ended as it should: off, said at once, and no trouble');
  assert.equal(r.cfg.hold, undefined, 'and nothing of it is kept');
  // the tool's own clock may stand still while the computer sleeps: the time they were told is what counts
  const s = cupRig();
  s.cup.set({ hold: 'time', minutes: 60 });
  s.pass(5 * H);
  assert.deepEqual([s.st().hold, s.up()], [null, []]);
  r.cup.dispose(); s.cup.dispose();
});

await ok('a choice changed while it is on: the new one first, then the old let go, with the time that is left', async () => {
  const r = cupRig();
  r.cup.set({ hold: 'time', minutes: 60 });
  r.t += 10 * M;
  r.cup.set({ screen: true });
  assert.deepEqual(r.up(), ['-di -t 3000 -w 4242']);
  assert.equal(r.starts[0].killed, 2, 'the old one was let go before the new one was up');
  assert.deepEqual([r.st().minutes, r.st().until - r.t, r.st().line], [60, 50 * M, 'caffeinate -di -t 3000']);
  r.starts[0].fns.exit();
  assert.equal(r.st().trouble, null, 'the old one\'s end is not this one\'s');
  r.cup.set({ screen: true });
  assert.equal(r.starts.length, 2, 'the same again changes nothing');
  r.cup.set({});
  assert.equal(r.starts.length, 2, 'and asking how it stands starts nothing');
  r.cup.dispose();
});

await ok('one that keeps the computer awake is always chosen: the last of them stays, and the disk alone brings the computer back', async () => {
  const r = cupRig();
  r.cup.set({ computer: false });
  assert.deepEqual([r.st().computer, r.st().line], [true, 'caffeinate -i'], 'with none, caffeinate means -i');
  r.cup.set({ screen: true }); r.cup.set({ computer: false });
  assert.equal(r.st().line, 'caffeinate -d', 'a lit screen keeps the computer awake by itself');
  r.cup.set({ disk: true }); r.cup.set({ screen: false });
  assert.deepEqual([r.st().line, r.st().computer], ['caffeinate -im', true], 'the disk alone keeps no computer awake');
  r.cup.dispose();
});

await ok('until the work here ends: only with work running, on battery too, and let go a while after the last of it', async () => {
  const r = cupRig();
  assert.equal(r.cup.set({ hold: 'work' }).code, 'no-work');
  assert.deepEqual([r.starts.length, r.st().hold, r.st().work], [0, null, false]);
  r.want = WAIT;
  assert.equal(r.cup.set({ hold: 'work' }).ok, true, 'what waits is work here too, as it is for the hold above');
  assert.deepEqual([r.up(), r.st().hold, r.st().work, r.st().line], [['-i -w 4242'], 'work', true, 'caffeinate -i']);
  r.pass(9 * H);
  r.want = null; r.pass(AWAKE_LINGER_MS - S);
  assert.deepEqual([r.st().hold, r.st().work], ['work', false], 'the next turn often follows at once');
  r.want = WORK; r.pass(S); r.want = null; r.pass(AWAKE_LINGER_MS - S);
  assert.equal(r.st().hold, 'work');
  r.pass(S);
  assert.deepEqual([r.st().hold, r.up()], [null, []]);
  r.cup.dispose();
});

await ok('-u lasts five seconds by itself: with no end it is given a day, and a new one before that one is up', async () => {
  const r = cupRig();
  r.cup.set({ keys: true, hold: 'open' });
  assert.deepEqual([r.up(), r.st().line], [['-iu -t 86400 -w 4242'], 'caffeinate -iu -t 86400']);
  r.pass(23 * H);
  assert.equal(r.starts.length, 1);
  r.pass(H - M);
  assert.deepEqual([r.starts.length, r.up().length, r.starts[0].killed, r.st().hold], [2, 1, 2, 'open'], 'a new day, first the new one and then the old let go');
  // a day that was up before anybody looked: started again at once, and no trouble
  r.t += 24 * H; r.dies();
  assert.deepEqual([r.starts.length, r.up().length, r.st().trouble, r.st().hold], [3, 1, null, 'open']);
  r.cup.dispose();
});

await ok('one that ends by itself or cannot start is said, tried a few times, and then it is off and says so', async () => {
  const r = cupRig();
  r.cup.set({ hold: 'time', minutes: 60 });
  r.dies();
  assert.deepEqual([r.st().hold, r.st().trouble, r.said.at(-1).trouble], ['time', 'again', 'again'], 'said at once');
  r.pass(S);
  assert.equal(r.starts.length, 1, 'not again in the same breath');
  r.pass(AWAKE_LOOK_MS);
  assert.deepEqual(r.up(), [`-i -t ${3600 - 31} -w 4242`], 'the time that is left, not a new hour');
  r.pass(AWAKE_LOOK_MS);
  assert.equal(r.st().trouble, null, 'it held: nothing more to say');
  for (let i = 1; i < CUP_TRIES; i++) { r.dies(); assert.equal(r.st().trouble, 'again'); r.pass(AWAKE_LOOK_MS); }
  r.dies();
  assert.deepEqual([r.starts.length, r.st().hold, r.st().trouble, r.up()], [1 + CUP_TRIES, null, 'ended', []]);
  r.pass(H); r.pass(H);
  assert.equal(r.starts.length, 1 + CUP_TRIES, 'and it is not tried for ever');
  r.cup.set({ hold: 'open' });
  assert.deepEqual([r.st().trouble, r.up().length], [null, 1], 'their press begins anew');
  // one that held for a while and then ended is not one of a row
  for (let i = 0; i < 6; i++) { r.pass(H); r.dies(); r.pass(AWAKE_LOOK_MS); assert.equal(r.st().hold, 'open'); }
  // one that cannot be started at all
  const f = cupRig(); f.fail = true;
  f.cup.set({ hold: 'open' });
  assert.deepEqual([f.st().hold, f.st().trouble], ['open', 'again'], 'not said as awake');
  for (let i = 0; i < 9; i++) f.pass(AWAKE_LOOK_MS);
  assert.deepEqual([f.st().hold, f.st().trouble, f.cfg.hold], [null, 'ended', undefined]);
  r.cup.dispose(); f.cup.dispose();
});

await ok('an engine that restarts goes on with the time that is left; after a reboot it is off, and the choices are still theirs', async () => {
  const r = cupRig();
  r.cup.set({ screen: true, hold: 'time', minutes: 120 });
  const until = r.st().until;
  r.cup.dispose();
  assert.deepEqual([r.up(), r.cfg.hold], [[], 'time'], 'the engine lets go as it goes down, and what they asked for is kept');
  r.t += 5 * M; r.boot += 900;   // (the clock was put right by a second: the same start)
  r.make().look();
  assert.deepEqual([r.up(), r.st().until, r.st().minutes], [[`-di -t ${115 * 60} -w 4242`], until, 120]);
  r.cup.dispose();
  // its time was up while no engine ran
  r.t += 2 * H; r.make().look();
  assert.deepEqual([r.up(), r.st().hold, r.st().screen], [[], null, true]);
  // until they turn it off goes on too, and until the work ends has its while for the work to come back
  for (const hold of ['open', 'work']) {
    r.want = WORK; r.cup.set({ hold }); r.cup.dispose();
    r.want = null; r.t += M; r.make().look();
    assert.deepEqual([r.st().hold, r.up().length], [hold, 1]);
  }
  r.pass(AWAKE_LINGER_MS);
  assert.equal(r.st().hold, null);
  // another start of the computer
  r.cup.set({ hold: 'open' }); r.cup.dispose();
  r.t += H; r.boot += 50 * M; r.make().look();
  assert.deepEqual([r.up(), r.st().hold, r.st().screen], [[], null, true]);
  // and a file somebody wrote in holds nothing it should not
  for (const cfg of [{ hold: 'time', until: r.t + 90 * H, started: r.boot }, { hold: 'time', started: r.boot }, { hold: 'rm -rf', started: r.boot }, { hold: 'open' }, 'open', { computer: false, screen: 'yes' }]) {
    r.cup.dispose(); r.cfg = cfg; r.make().look();
    assert.deepEqual([r.up(), r.st().hold, r.st().computer, r.st().screen], [[], null, true, false], JSON.stringify(cfg));
  }
  r.cup.dispose();
});

await ok('where it cannot, it holds nothing and says so; a sleep under the cup is put down to the lid', async () => {
  const r = cupRig({ able: false });
  assert.equal(r.cup.set({ hold: 'open' }).code, 'unable');
  r.pass(H);
  assert.deepEqual([r.starts.length, r.said.length], [0, 0]);
  // on battery with the hold above switched off, what waits would have been said to sleep for that: but the cup held it
  let held = true;
  const a = rig({ cup: () => held });
  a.on = false; a.want = WAIT; a.pass(S);
  const from = a.t;
  a.pass(4 * H); a.pass(M);
  assert.deepEqual(a.slept, [{ from, to: from + 4 * H, held: null, plugged: null, on: false, cup: true }]);
  assert.match(sleptLine(a.slept[0]), /You had asked for it to stay awake \(the cup in kode's toolbar\), so the lid was closed, Sleep was chosen, or the battery ran out\.$/);
  held = false; a.pass(S); a.pass(4 * H); a.pass(M);
  assert.equal(a.slept[1].cup, undefined);
  a.awake.dispose();
});

// --- keep going ---------------------------------------------------------------------------------------------------
const GONE = 'API Error: Can\'t reach the API server — check your internet or DNS (ENOTFOUND)';
const ASLEEP = 'API Error: Your computer went to sleep mid-response. The response above may be incomplete.';
function keeper(over = {}) {
  const s1 = { sid: 's1', cwd: '/x', provider: 'claude', adapter: { state: 'idle' } };
  const t = { sent: [], notes: [], cfg: {}, s: s1 };
  t.k = createKeeper({ config: () => t.cfg, setConfig: (x) => { t.cfg = { ...t.cfg, keep: x }; }, emit: () => {}, sessions: new Map([['s1', s1]]), revive: async () => ({ ok: false }),
    send: async (s, line) => { t.sent.push(line); }, notice: (text) => { t.notes.push(text); },
    idleMs: 5000, busyMs: 60, restartMs: 40, graceMs: 10, retryMs: 400, netSteps: [40, 120, 200], ...over });
  assert.equal(t.k.set({ on: true, sid: 's1' }).ok, true);
  t.says = () => t.k.onEvent(s1, { type: 'message.user', text: 'do the thing' });
  t.ends = (status, error = null, more = {}) => t.k.onEvent(s1, { type: 'turn.ended', status, error, ...more });
  t.waits = () => { const w = t.k.status().waiting; return w ? [w.reason, Math.round((w.until - Date.now()) / 20) * 20] : null; };
  t.off = () => t.k.set({ on: false });
  return t;
}

console.log('keep going does not stop at a dropped connection (y3k-code/keep.mjs):');
await ok('the person\'s own turn, cut off by the connection: tried again by itself, with a line that says why', async () => {
  const t = keeper();
  t.says(); t.ends('error', GONE);
  assert.deepEqual(t.waits(), ['net', 40]);
  assert.equal(t.k.status().paused, null);
  await tick(70);
  assert.deepEqual(t.sent, [NET_GO_ON]);
  assert.match(NET_GO_ON, /^\[keep going\] The connection dropped and the last turn was cut off\. Go on from where you stopped/);
  assert.equal(SAYS.net, NET_GO_ON);
  t.off();
});

await ok('its own turns cut off, again and again: never counted towards the three, each try later than the last, the last over and over', async () => {
  const t = keeper();
  t.says(); t.ends('error', ASLEEP);
  const steps = [];
  for (let i = 0; i < 5; i++) {
    steps.push(t.waits()?.[1]);
    const n = t.sent.length;
    for (let j = 0; j < 40 && t.sent.length === n; j++) await tick(10);
    assert.equal(t.sent.length, n + 1, `try ${i + 1} was not sent`);
    t.ends('error', i % 2 ? GONE : ASLEEP);
  }
  assert.deepEqual(steps, [40, 120, 200, 200, 200]);
  assert.deepEqual([t.k.status().paused, t.k.status().fails, t.notes.length], [null, 0, 0], 'five in a row, and it is not paused');
  assert.ok(t.sent.every((l) => l === NET_GO_ON));
  assert.deepEqual(KEEP_NET_STEPS.map((ms) => ms / M), [1, 2, 5, 10, 15, 30]);
  t.off();
});

await ok('a turn that gets through starts the count again; the person speaking takes the retry back', async () => {
  const t = keeper();
  t.says(); t.ends('error', GONE);
  await tick(70);
  t.ends('error', GONE);
  assert.deepEqual(t.waits(), ['net', 120]);
  t.says();
  assert.equal(t.waits(), null, 'their word: nothing is sent over it');
  await tick(160);
  assert.equal(t.sent.length, 1);
  t.ends('success');
  assert.equal(t.waits()[0], 'idle');
  t.says(); t.ends('error', GONE);
  assert.deepEqual(t.waits(), ['net', 40], 'from the first step again');
  t.off();
  await tick(70);
  assert.equal(t.sent.length, 1, 'switched off: nothing more');
});

await ok('what is not the connection is left as it was: a sign-in that lapsed, a limit, their stop, any other failure', async () => {
  const t = keeper();
  t.says(); t.ends('error', 'API Error: 401 OAuth access token has expired. Re-authenticate to continue.', { auth: true });
  assert.equal(t.waits(), null, 'theirs to see to');
  t.says(); t.ends('error', 'API Error: Connection error. 401 OAuth access token has expired.', { auth: true });
  assert.equal(t.waits(), null, 'a lapsed sign-in is not waited out, whatever else it says');
  t.says(); t.ends('interrupted', null);
  assert.equal(t.waits(), null);
  t.says(); t.ends('error', 'You\'ve hit your limit · resets 4pm (America/New_York)');
  assert.equal(t.waits()[0], 'limit');
  t.says(); t.ends('error', 'Prompt is too long');
  assert.equal(t.waits(), null);
  // its own turn failing for another reason still counts, and three still pause it
  const o = keeper({ idleMs: 30 });
  o.says(); o.ends('success');
  for (let i = 0; i < 3; i++) { const n = o.sent.length; for (let j = 0; j < 60 && o.sent.length === n; j++) await tick(10); o.ends('error', 'Something else broke'); }
  assert.equal(o.k.status().paused, 'errors');
  t.off(); o.off();
});

await ok('which words mean the connection: what Claude Code really says, and nothing that is a limit or a refusal', async () => {
  for (const said of [GONE, ASLEEP, 'API Error: Connection dropped (ECONNRESET). A VPN, firewall, or security software may be interfering.', 'API Error: Connection error.',
    'API Error: 529 {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}', 'API Error: 500 Internal server error', 'TypeError: fetch failed', 'socket hang up',
    'API Error: Can’t reach the API server', 'request timed out', 'getaddrinfo EAI_AGAIN api.anthropic.com']) assert.ok(NET_TEXT.test(said), said);
  for (const said of ['You\'ve hit your limit · resets 4pm', 'API Error: 429 rate_limit_error', 'API Error: 401 OAuth access token has expired. Re-authenticate to continue.',
    'API Error: 400 {"type":"invalid_request_error"}', 'error_during_execution', 'Prompt is too long', 'Claude AI usage limit reached', 'error_max_turns', '']) assert.ok(!NET_TEXT.test(said), said);
  assert.ok(LIMIT_TEXT.test('API Error: 429 rate_limit_error'), 'a limit is still a limit');
});

console.log('the checklist first (y3k-code/keep.mjs):');
await ok('with nothing asked it is told to take the first thing open on the list, and what to say when it is done; free reign only with none', async () => {
  assert.match(FREE_REIGN, /^\[keep going\] Nothing is waiting from me\. Take the first thing still open on the checklist we keep \(your checklist tool, if you have it: do show\) and do one session's worth of it/);
  assert.match(FREE_REIGN, /Mark it done only when it is done, and say in one line what I can do now that I could not before\./);
  assert.ok(FREE_REIGN.indexOf('checklist') < FREE_REIGN.indexOf('If nothing is open on it, or you have no such tool, you have free reign'), 'the list comes before its own choice');
  assert.match(GO_ON, /^\[keep going\] The plan's limit has lifted\. Go on from where you stopped, as if nothing had interrupted you: if a task was in the middle, finish it/);
  for (const line of [GO_ON, NET_GO_ON, RESTARTED]) assert.match(line, /If nothing is left, take the first thing still open on the checklist we keep|if nothing is left, take the first thing still open on the checklist we keep/);
  for (const line of [FREE_REIGN, GO_ON, NET_GO_ON, RESTARTED]) assert.match(line, /Stop short of what only I decide: outward posts, sharing the life, keys\.$|keys\. When the limit is near, stop at a clean point\.$/);
  // and the sheet that asks for the switch says all of it, in the page's own words
  const page = read('src/code/code-view.js');
  const note = page.slice(page.indexOf('const KEEP_NOTE = '), page.indexOf('const at = (ms)'));
  for (const words of ['take the next thing on your checklist', 'that it has free reign', 'when a dropped connection cuts a turn off', 'keeps the computer from going to sleep', 'plugged in', 'One press switches it off']) {
    assert.ok(note.includes(words), `the sheet does not say: ${words}`);
  }
});

// --- the engine, against the stand-in claude -------------------------------------------------------------------------
async function room(name, opts = {}) {
  const repo = realpathSync(mkdtempSync(join(base, name + '-')));
  writeFileSync(join(repo, 'hello.txt'), 'hello\n');
  const { CLAUDE_CODE_AUTO_COMPACT_WINDOW: _room, ...outer } = process.env;
  const env = { ...outer, CLAUDE_CONFIG_DIR: join(base, name + '-claude'), FAKE_CLAUDE_LOG: join(base, name + '.log') };
  const none = join(base, 'not-installed');
  const store = createStore(join(base, 'cfg-' + name));
  const engine = createEngine({ store, consent: fixedConsent(true), env, bins: { claude: FAKE, codex: none, gemini: none, opencode: none }, ...opts });
  const live = [];
  engine.subscribe((e) => { live.push(e); if (e.type === 'permission.request') engine.handle({ cmd: 'permission.answer', sid: e.sid, requestId: e.requestId, decision: 'allow' }); });
  assert.equal((await engine.handle({ cmd: 'workspace.open', path: repo })).ok, true);
  const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'auto' });
  assert.equal(st.ok, true, st.error);
  const until = async (fn, ms = 8000) => { for (let i = 0; i < ms / 20 && !fn(); i++) await tick(20); assert.ok(fn(), 'timed out waiting; last: ' + live.slice(-6).map((e) => e.type).join(', ')); };
  const mine = (type) => live.filter((e) => e.type === type && e.sid === st.sid);
  const cmd = (c) => engine.handle(c);
  const say = async (text, n) => { await cmd({ cmd: 'session.send', sid: st.sid, text }); await until(() => mine('turn.ended').length >= n); };
  return { engine, store, st, live, until, mine, cmd, say, done: () => engine.shutdown() };
}
// a stand-in for caffeinate, and clocks short enough to watch
function standIn() {
  const c = { starts: [], skew: 0 };
  c.with = { start: (args) => { const p = { args, killed: false, on() {}, unref() {}, kill() { p.killed = true; } }; c.starts.push(p); return p; },
    power: async () => true, mono: () => performance.now() + c.skew, lookMs: 25, lingerMs: 80, gapMs: 400, settleMs: 60 };
  c.live = () => c.starts.filter((p) => !p.killed).map((p) => p.args[0]);
  return c;
}

console.log('the engine holds it, and says so (y3k-code/engine.mjs):');
await ok('a turn running holds the computer awake, and it is let go a while after; the page is told, and the switch is the person\'s', async () => {
  const c = standIn();
  const a = await room('held', { awake: c.with, system: 'darwin' });
  const { cup, ...hold } = (await a.cmd({ cmd: 'engine.hello' })).awake;
  assert.deepEqual(hold, { able: true, on: true, held: null, why: null, plugged: null });
  assert.deepEqual([cup.hold, cup.line, cup.work], [null, 'caffeinate -i', false], 'the cup is off until they press it');
  await a.say('hello', 1);
  assert.ok(c.starts.some((p) => p.args.join(' ') === `-i -s -w ${process.pid}`), 'held from the turn\'s start, tied to this process');
  assert.ok(a.live.some((e) => e.type === 'awake.changed' && e.held === 'work' && e.why === 'turn' && e.sid == null), 'said to every page');
  await a.until(() => !c.live().length);
  assert.equal((await a.cmd({ cmd: 'engine.hello' })).awake.held, null, 'the turn is over: let go');
  // switched off: said, kept, and nothing is held for the next turn
  for (const bad of [{ cmd: 'awake.set' }, { cmd: 'awake.set', on: 'yes' }, { cmd: 'awake.set', on: true, more: 1 }]) assert.equal(validateCommand(bad).ok, false);
  const off = await a.cmd({ cmd: 'awake.set', on: false });
  assert.deepEqual([off.ok, off.able, off.on, off.held], [true, true, false, null]);
  assert.ok(a.live.some((e) => e.type === 'awake.changed' && e.on === false));
  assert.deepEqual(a.store.config().awake, { on: false });
  const n = c.starts.length;
  await a.say('again', 2);
  assert.equal(c.starts.length, n, 'off is off');
  assert.ok((await a.cmd({ cmd: 'audit.tail', n: 30 })).entries.some((x) => x.kind === 'awake.set' && x.on === false));
  assert.equal((await a.cmd({ cmd: 'awake.set', on: true })).on, true);
  a.done();
  assert.deepEqual(c.live(), [], 'an engine going down holds nothing');
});

await ok('keep going due to go on holds it too, and a sleep is said in the conversation and kept in its file', async () => {
  const c = standIn();
  const a = await room('slept', { awake: c.with, system: 'darwin' });
  assert.equal((await a.cmd({ cmd: 'keep.set', on: true, sid: a.st.sid })).ok, true);
  await a.say('hello', 1);
  await a.until(() => c.live().join() === '-s', 4000);
  const { cup, ...hold } = (await a.cmd({ cmd: 'engine.hello' })).awake;
  assert.deepEqual(hold, { able: true, on: true, held: 'wait', why: 'keep', plugged: true });
  assert.equal(cup.work, true, 'what waits to go on is work here: the cup may be held until it ends');
  // the clock that counts time asleep jumps ten minutes: the computer slept
  c.skew += 10 * M;
  await a.until(() => a.mine('notice').some((e) => e.code === 'slept'), 4000);
  const said = a.mine('notice').filter((e) => e.code === 'slept');
  assert.equal(said.length, 1);
  assert.match(said[0].text, /^This computer was asleep from \d+:\d\d [ap]m to \d+:\d\d [ap]m \(\d+ min\), and nothing ran in that time\. y3kode was keeping it awake, so the lid was closed/);
  const file = (await a.cmd({ cmd: 'session.load', sid: a.st.sid })).events;
  assert.ok(file.some((e) => e.type === 'notice' && e.code === 'slept' && e.text === said[0].text), 'still there when the conversation is read again');
  assert.ok((await a.cmd({ cmd: 'audit.tail', n: 30 })).entries.some((x) => x.kind === 'awake.slept' && x.held === 'wait'));
  await a.cmd({ cmd: 'keep.set', on: false });
  a.done();
});

await ok('the cup: one command, by name; said to every page, kept, written in the audit, and gone on with by the engine after this one', async () => {
  const c = standIn();
  const a = await room('cup', { awake: c.with, system: 'darwin' });
  for (const bad of [{ hold: 1 }, { minutes: '60' }, { screen: 'yes' }, { flags: '-x' }, { hold: 'until I say so' }, { mode: 'open' }]) assert.equal(validateCommand({ cmd: 'awake.cup', ...bad }).ok, false, JSON.stringify(bad));
  const on = await a.cmd({ cmd: 'awake.cup', hold: 'time', minutes: 60, screen: true });
  assert.deepEqual([on.ok, on.able, on.on, on.cup.hold, on.cup.minutes, on.cup.line], [true, true, true, 'time', 60, 'caffeinate -di -t 3600']);
  assert.ok(Math.abs(on.cup.until - Date.now() - H) < 5 * S);
  const cups = () => c.starts.filter((p) => p.args[0] === '-di');
  assert.deepEqual(cups().map((p) => p.args), [['-di', '-t', '3600', '-w', String(process.pid)]], 'a caffeinate of its own');
  assert.ok(a.live.some((e) => e.type === 'awake.changed' && e.cup?.hold === 'time' && e.on === true && e.sid == null), 'said to every page');
  assert.equal((await a.cmd({ cmd: 'awake.cup', hold: 'work' })).code, 'no-work');
  assert.ok((await a.cmd({ cmd: 'audit.tail', n: 30 })).entries.some((x) => x.kind === 'awake.cup' && x.hold === 'time' && x.line === 'caffeinate -di -t 3600'));
  // the other switch, and a turn that comes and goes, leave it as it is
  assert.equal((await a.cmd({ cmd: 'awake.set', on: false })).cup.hold, 'time');
  await a.say('hello', 1);
  assert.ok(a.live.some((e) => e.type === 'awake.changed' && e.cup?.work === true) && !cups()[0].killed);
  a.done();
  assert.deepEqual(c.live(), [], 'an engine going down holds nothing');
  // the engine after it, on the same folder: the time that is left
  const none = join(base, 'not-installed');
  const next = createEngine({ store: createStore(join(base, 'cfg-cup')), consent: fixedConsent(true), env: { ...process.env, CLAUDE_CONFIG_DIR: join(base, 'cup-claude') }, bins: { claude: FAKE, codex: none, gemini: none, opencode: none }, awake: c.with, system: 'darwin' });
  const st = (await next.handle({ cmd: 'engine.hello' })).awake;
  assert.deepEqual([st.on, st.cup.hold, st.cup.until, st.cup.screen], [false, 'time', on.cup.until, true]);
  assert.equal(cups().length, 2);
  assert.ok(Number(cups()[1].args[2]) <= 3600 && Number(cups()[1].args[2]) > 3500);
  assert.equal((await next.handle({ cmd: 'awake.cup', hold: 'off' })).cup.hold, null);
  assert.deepEqual([c.live(), next.shutdown()], [[], undefined]);
});

await ok('an engine nobody told to hold the computer (a test\'s, another system\'s) holds nothing and offers no switch', async () => {
  const a = await room('plain');
  assert.deepEqual((await a.cmd({ cmd: 'engine.hello' })).awake, { able: false, on: true, held: null, why: null, plugged: null });
  assert.equal((await a.cmd({ cmd: 'awake.set', on: false })).code, 'unable');
  assert.equal((await a.cmd({ cmd: 'awake.cup', hold: 'open' })).code, 'unable');
  const c = standIn();
  const b = await room('linux', { awake: c.with, system: 'linux' });
  await b.say('hello', 1);
  assert.deepEqual([(await b.cmd({ cmd: 'engine.hello' })).awake.able, c.starts.length], [false, 0]);
  assert.ok(!b.live.some((e) => e.type === 'awake.changed'));
  // the two that people run say so; nothing else does
  assert.match(read('y3k-code/bin/y3k-code.mjs'), /restart: restartInto \}, awake: \{\} \}\);/);
  assert.match(read('y3k-code/ipc-host.mjs'), /update, awake: \{\} \}\);/);
  a.done(); b.done();
});

console.log('every message keeps its time (y3k-code/engine.mjs, src/code/state.js):');
await ok('each row of a conversation\'s file has the time it was said, the same one the page was told', async () => {
  const a = await room('times');
  const before = Date.now();
  await a.say('hello', 1);
  const rows = (await a.cmd({ cmd: 'session.load', sid: a.st.sid })).events;
  assert.ok(rows.length >= 4 && rows.some((e) => e.type === 'message.user') && rows.some((e) => e.type === 'turn.ended'));
  for (const row of rows) {
    assert.ok(Number.isFinite(row.t) && row.t >= before - 5000 && row.t <= Date.now(), `${row.type} has no time`);
    const told = a.live.find((e) => e.seq === row.seq);
    assert.ok(told && told.t === row.t, `${row.type}: the file says ${row.t}, the page was told ${told?.t}`);
  }
  // a name given to a conversation that is not up is written with its time too
  a.done();
  await tick(50);
  assert.equal((await a.cmd({ cmd: 'session.rename', sid: a.st.sid, name: 'the night shift' })).ok, true);
  const named = (await a.cmd({ cmd: 'session.load', sid: a.st.sid })).events.filter((e) => e.type === 'session.title').at(-1);
  assert.ok(named && Number.isFinite(named.t), 'the new name has no time');
});

await ok('the page never makes a time up: what is read back says when it was, or says nothing', async () => {
  const P = createState();
  apply(P, { sid: 's', type: 'session.started', provider: 'claude', cwd: '/x', mode: 'auto' }, { replay: true });
  const card = (id, e, how) => { apply(P, { sid: 's', type: 'tool.call', callId: id, name: 'Bash', kind: 'bash', title: 'ls', input: {}, ...e }, how); return P.sessions.get('s').byKey.get('t:' + id); };
  assert.equal(card('old', {}, { replay: true }).at, null, 'a card from a file written before 0.3.52 took the moment the page read it');
  assert.equal(card('kept', { t: 1766556420000 }, { replay: true }).at, 1766556420000);
  const live = card('live', {}, {}).at;
  assert.ok(Math.abs(live - Date.now()) < 2000, 'one heard as it happens still has its moment');
  assert.equal(card('stamped', { t: 1766556420000 }, {}).at, 1766556420000);
  // the plan's refusal, the same
  const limit = (e, how) => { apply(P, { sid: 's', type: 'usage.limits', status: 'rejected', windows: [{ kind: 'five_hour', utilization: 1, resetsAt: Date.now() + H }], ...e }, how); return P.sessions.get('s').items.filter((i) => i.kind === 'limit').at(-1); };
  assert.equal(limit({}, { replay: true }).at, null);
  apply(P, { sid: 's', type: 'message.user', text: 'x', t: 5 }, { replay: true });
  assert.equal(limit({ t: 1766556420000 }, { replay: true }).at, 1766556420000);
});

await ok('the page hears whether the computer is held awake, and both lists of the engine\'s words agree', async () => {
  const P = createState();
  assert.equal(P.awake, null);
  assert.equal(apply(P, { type: 'awake.changed', able: true, on: true, held: 'work', why: 'turn', plugged: false }).engine, true);
  assert.deepEqual(P.awake, { able: true, on: true, held: 'work', why: 'turn', plugged: false });
  apply(P, { type: 'awake.changed', able: true, on: false, held: null });
  assert.deepEqual(P.awake, { able: true, on: false, held: null, why: null, plugged: null });
  // the person's own hold goes with it, as the engine has it; an engine older than the cup says nothing of one
  const cup = { hold: 'time', minutes: 60, until: 1766556420000, screen: true, computer: true, line: 'caffeinate -di -t 3600' };
  apply(P, { type: 'awake.changed', able: true, on: true, held: null, cup });
  assert.deepEqual(P.awake.cup, cup);
  apply(P, { type: 'awake.changed', able: true, on: true, held: null });
  assert.ok(!('cup' in P.awake), 'an older engine was given a cup');
  apply(P, { type: 'awake.changed', able: false, on: true });
  assert.equal(P.awake, null, 'one that cannot is not offered');
  assert.ok(EVENTS.includes('awake.changed') && pageProtocol.EVENTS.includes('awake.changed'));
  assert.ok(pageProtocol.COMMANDS.includes('awake.set') && validateCommand({ cmd: 'awake.set', on: true }).ok);
  assert.ok(pageProtocol.COMMANDS.includes('awake.cup') && validateCommand({ cmd: 'awake.cup', hold: 'time', minutes: 60, screen: true }).ok);
});

console.log('what goes with it (legal.html, package.json):');
await ok('the terms say what it does, and this file is in npm test', async () => {
  const terms = /<li id="terms-awake">.*?<\/li>/s.exec(read('legal.html'))?.[0] || '';
  for (const words of ['While a coder\'s turn is running, y3kode keeps your Mac from going to sleep', 'only while the Mac is plugged in', 'The screen still sleeps',
    'closing the lid or choosing Sleep still puts the computer to sleep', 'the conversation says from when to when', 'It is on unless you switch it off, in the context panel in kode',
    'with the cup in kode\'s toolbar', 'on battery too, and keeps the screen lit as well if you choose that']) {
    assert.ok(terms.includes(words), `the terms do not say: ${words}`);
  }
  assert.match(read('package.json'), / && node test\/awake\.test\.mjs(?: && |")/, 'this file is not in npm test');
});

rmSync(base, { recursive: true, force: true });
console.log(`\nawake.test: ${passed} checks passed`);
