// ITS OWN WAY THERE (src/roam.mjs, src/game/roam.js; asked for 28 Dec 2026). Run:  node test/roam.test.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { along, createRoam, flightOf, FARTHEST, LONG, tossed } from '../src/game/roam.js';
import { G } from '../src/game/body.js';
import { MOST, parseRoam, roamingFrom, stepsFrom } from '../src/roam.mjs';
import { thereFrom, thereOf, THERE_HINT } from '../src/there.mjs';
import { readsIn } from '../src/tags.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), read = (f) => readFileSync(join(ROOT, f), 'utf8');
let n = 0; const ok = async (name, fn) => { await fn(); n += 1; console.log('  ✓ ' + name); };
const near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} is not ${b}`);
const dice = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const them = () => ({ p: [0, 0, 0], v: [0, 0, 0], yaw: 0 }), DT = 1 / 60;
function out(seed = 5, opts = {}) { const R = createRoam({ rnd: dice(seed) }), P = them(); R.arrive(P, { from: [1.4, 0, 0.7], ...opts }); return { R, P, go: (s, each = () => {}) => { for (let t = 0; t < s; t += DT) { R.step(DT, P, opts.step || {}); each(t); } } }; }

console.log('its own way there:');
await ok('a mote thrown falls freely all the way, and is where it was sent when it was to be', () => {
  for (const g of [9.81, 3.7, 1.62]) {
    const T = flightOf(g), a = [1, 0.4, 2], b = [-2, 1.1, 5], v = tossed(a, b, T, g), at = along(a, v, T, g); at.forEach((x, i) => near(x, b[i], 1e-9));
    // the same arc, stepped by the pull alone
    let p = [...a], u = [...v]; const h = T / 20000; for (let i = 0; i < 20000; i++) { u[1] -= g * h; p = p.map((x, k) => x + u[k] * h); } p.forEach((x, i) => near(x, b[i], 2e-3));
    assert.ok(T <= LONG);
  }
  assert.ok(flightOf(1.62) > flightOf(9.81), 'it falls no slower on the Moon');
});
await ok('it arrives over the ground at the speed its motes fell with, lands on its feet, and then stands', () => {
  const { R, go } = out(); const seen = []; let met = null;
  go(3, () => { for (const e of R.events.splice(0)) { seen.push(e.type); if (e.type === 'met') met = [...R.v]; if (e.type === 'land') assert.ok(e.speed > 5 && e.speed < 12, `${e.speed}`); } });
  assert.deepEqual(seen, ['met', 'land']); assert.ok(met[1] < -4, `it met at ${met[1]} m/s`);
  assert.ok(R.grounded && R.p[1] === 0 && R.now() === 'stand'); assert.ok(R.fade > 0.95);
});
await ok('each thing its mind can ask is done, and is over', () => {
  const { R, go, P } = out(); go(4);
  for (const [s, test] of [[{ do: 'go', to: 'ahead', n: 20 }, (a) => near(a.moved, 20, 1.5)], [{ do: 'run', to: 'left', n: 40 }, (a) => near(a.moved, 40, 1.5)], [{ do: 'jump', n: 3 }, (a) => { assert.equal(a.jumps, 3); assert.ok(a.high > 1.5); }],
    [{ do: 'dash', to: 'back' }, (a) => assert.ok(a.moved > 5)], [{ do: 'fly', n: 20 }, (a) => assert.ok(a.high > 19)], [{ do: 'land' }, () => assert.ok(R.grounded && !R.flying)], [{ do: 'spin', n: 2 }, (a) => near(a.moved, 0, 1.5)], [{ do: 'circle' }, () => {}], [{ do: 'come' }, () => assert.ok(Math.hypot(R.p[0] - P.p[0], R.p[2] - P.p[2]) < 3)]]) {
    const from = [...R.p], a = { jumps: 0, high: 0 }; R.events.length = 0; R.order([s]); let t = 0;
    while (!R.idle() && t < 60) { go(DT); t += DT; a.high = Math.max(a.high, R.p[1]); a.jumps += R.events.splice(0).filter((e) => e.type === 'jump').length; if (!R.doing()) break; }
    assert.ok(t < 30, `${s.do} never ended`); a.moved = Math.hypot(R.p[0] - from[0], R.p[2] - from[2]); test(a);
  }
});
await ok('with nobody to say what to do it still lives: it goes about, stands still, and never wanders off', () => {
  for (const seed of [1, 7, 42]) {
    const { R, go } = out(seed), did = new Set(); let far = 0, still = 0, all = 0;
    go(400, () => { if (!R.p) return; assert.ok(R.p.every(Number.isFinite)); did.add(R.doing()); far = Math.max(far, Math.hypot(R.p[0], R.p[2])); all += 1; if (R.now() === 'stand') still += 1; });
    assert.ok(did.size >= 6, [...did].join()); assert.ok(far < 90, `${far} m`); assert.ok(still / all > 0.25 && still / all < 0.9, `${still / all}`);
  }
});
await ok('left far behind it comes; left further than it could, it arrives again', () => {
  const { R, P, go } = out(); go(4); P.p = [FARTHEST + 30, 0, 0]; go(1); assert.ok(R.doing() === 'run'); go(45); assert.ok(Math.hypot(R.p[0] - P.p[0], R.p[2]) < 40, `${R.p}`);
  P.p = [5000, 0, 5000]; go(DT * 2); assert.ok(R.coming); go(4); assert.ok(Math.hypot(R.p[0] - 5000, R.p[2] - 5000) < 30);
});
await ok('something in its way: it gets over it or lets it be, and is never held for good', () => {
  const wall = { pull: 1, solve(s) { if (s.p[2] > 8 && s.p[1] < 3) s.p[2] = 8; return s.p[2] > 7.95 && s.p[1] >= 2.9 ? 3 : 0; } };
  const { R, go } = out(5, { step: { world: wall } }); go(4); R.order([{ do: 'look', to: 'them' }]); R.yaw = 0; R.order([{ do: 'go', to: 'ahead', n: 15 }]); go(45); assert.ok(R.idle(), 'it stands against the wall still');
});
await ok('called back, it comes and is home, and the numbers of the world may begin again under it', () => {
  const { R, go, P } = out(); go(4); R.order([{ do: 'run', to: 'away', n: 60 }]); go(6);
  const a = [...R.p]; R.shift(1000, 2, -500); near(R.p[0], a[0] - 1000, 1e-9); near(R.p[1], a[1] - 2, 1e-9); near(R.p[2], a[2] + 500, 1e-9); R.shift(-1000, -2, 500);
  R.leave(); go(14.5); assert.ok(R.home); assert.ok(Math.hypot(R.p[0] - P.p[0], R.p[2] - P.p[2]) < 6);
});

console.log('\nthe words between it and its mind:');
await ok('what it writes is read into steps from the list, a few, and nothing else', () => {
  assert.deepEqual(parseRoam('[calm] Oh. <<roam: run ahead 30; jump 2; look back; rest 4>>'), [{ do: 'run', to: 'ahead', n: 30 }, { do: 'jump', n: 2 }, { do: 'look', to: 'back' }, { do: 'rest', n: 4 }]);
  assert.deepEqual(parseRoam('<<roam: walk to the water, then fly up 9999>>'), [{ do: 'go', to: 'water', n: 12 }, { do: 'fly', to: 'high', n: 120 }]);
  assert.equal(parseRoam('<<roam: delete everything>>'), null); assert.equal(parseRoam('no block'), null);
  assert.equal(parseRoam(`<<roam: ${'jump; '.repeat(30)}>>`).length, MOST);
  assert.deepEqual(stepsFrom([{ do: 'go', to: '<script>', n: 'x' }, { do: 'steal' }, null, { do: 'jump', n: 1e9 }]), [{ do: 'go', n: 12 }, { do: 'jump', n: 5 }]);
  assert.deepEqual(readsIn('<<roam: spin 2>>').roam, [{ do: 'spin', n: 2 }]);
});
await ok('the page says where it is in words of the list; the site believes no others', () => {
  const g = { place: 'island', p: [0, 0, 0], yaw: 0, beside: true, at: 'roam', roam: { now: 'run', m: 14.4, way: 2, high: 0.2, water: { way: 1, m: 40 }, did: [{ do: 'run', n: 30, to: 'ahead' }], secret: 'x' } };
  const t = thereFrom(thereOf(g)); assert.deepEqual(t.roam, { now: 'run', m: 14, way: 2, water: { way: 1, m: 40 }, did: [{ do: 'run', to: 'ahead', n: 30 }] }); assert.equal(t.at, undefined);
  const hint = THERE_HINT('Ada', t); assert.match(hint, /it is yours to move/); assert.match(hint, /<<roam: /); assert.doesNotMatch(hint, /<<walk: /); assert.match(hint, /Ada is 14 m off, behind you/);
  assert.equal(thereFrom({ ...g, place: 'space' }).roam, undefined); assert.equal(thereFrom({ ...g, beside: false }).roam, undefined);
  assert.match(THERE_HINT('Ada', thereFrom({ place: 'island', beside: true })), /<<walk: ahead>>/); assert.equal(roamingFrom('x'), null);
});
await ok('its moments wait for its person: not while they talk, nor with the page out of sight, nor with nothing of theirs to think on', () => {
  const tend = read('src/tend.js'), beat = tend.slice(tend.indexOf('async function roamBeat'), tend.indexOf('function startRoam'));
  assert.match(beat, /if \(!h \|\| !canLive\(\)\) return;/); assert.match(beat, /document\.hidden \|\| getBusy\(\) \|\| isEngaged\?\.\(\) \|\| alive \|\| playing/); assert.doesNotMatch(beat, /setBusy\(/);
  assert.match(read('src/game/view.js'), /if \(document\.body\.classList\.contains\('roaming'\)\) told\(false\);/, 'a closed world leaves its mind going');
});

console.log('\nthrough POST /api/brain:');
const freePort = () => new Promise((res) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const DATA = mkdtempSync(join(tmpdir(), 'y3k-roam-')), LOG = join(DATA, 'brain.log'), PASSWORD = 'roam-' + Math.random().toString(36).slice(2), port = await freePort(), BASE = `http://127.0.0.1:${port}`;
async function boot() {
  const child = spawn(process.execPath, ['--import', './test/fakes/brain-scripted.mjs', 'server.mjs'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, PORT: String(port), DATA_DIR: DATA, FOUNDER_PASSWORD: PASSWORD, ANTHROPIC_API_KEY: '', FAKE_BRAIN_SCRIPT: 'roam', FAKE_BRAIN_LOG: LOG, RENDER: '' } });
  for (let i = 0; i < 150; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch { /* booting */ } await new Promise((r) => setTimeout(r, 150)); }
  return child;
}
let site = await boot(); await new Promise((r) => setTimeout(r, 1500)); site.kill('SIGTERM'); await new Promise((r) => site.once('exit', r)); site = await boot();
const post = (path, body, cookie) => fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
const calls = () => { try { return readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
try {
  const login = await post('/api/auth/login', { identifier: 'colinbiorio@gmail.com', password: PASSWORD }), cookie = (login.headers.get('set-cookie') || '').split(';')[0]; assert.ok(cookie);
  const there = { place: 'void', light: 'pale', beside: true, roam: { now: 'stand', m: 4, way: 0 } };
  const beat = (more = {}) => post('/api/brain', { messages: [{ role: 'user', content: '(Another moment out there.)' }], presence: 'orion', tend: 'roam', place: 'world', key: 'sk-ant-roam-test', there, ...more }, cookie);
  await ok('no budget set, no beat; no key, no beat; no body out there, no beat', async () => {
    await post('/api/presences/orion/budget', { set: 0 }, cookie); assert.equal((await (await beat()).json()).reason, 'budget');
    await post('/api/presences/orion/budget', { set: 5 }, cookie); assert.equal((await (await beat({ key: undefined })).json()).reason, 'byok');
    assert.equal((await beat({ there: { ...there, roam: null } })).status, 400); assert.equal(calls().length, 0);
  });
  await ok('a beat comes back with where it goes, is metered, and was told it is its own moment', async () => {
    const r = await (await beat()).json(); assert.equal(r.available, true, JSON.stringify(r).slice(0, 300));
    assert.deepEqual(r.roam, [{ do: 'run', to: 'ahead', n: 30 }, { do: 'jump', n: 2 }]); assert.equal(r.world, null); assert.ok(Number(r.budget?.remaining ?? r.budget?.left ?? r.budget) < 5, JSON.stringify(r.budget)); assert.doesNotMatch(r.speech, /roam/);
    const sys = JSON.stringify(calls().at(-1).system); assert.match(sys, /THIS MOMENT IS YOURS/); assert.match(sys, /it is yours to move/); assert.doesNotMatch(sys, /You can BUILD real things/, 'told it can build in a moment that builds nothing');
  });
} finally { site.kill('SIGTERM'); await new Promise((r) => site.once('exit', r)); rmSync(DATA, { recursive: true, force: true }); }
console.log(`roam: ${n} passed`);
