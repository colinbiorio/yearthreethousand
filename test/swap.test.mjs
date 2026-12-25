// THE SITE CHANGED WITHOUT BEING AWAY (swap.mjs, 27 December 2026), tried with small stand-ins for the site and for GitHub:
// what is taken and what is not, whoever arrives in the middle, a version that is broken in each way it can be, a machine
// started again, and above all that no two versions ever have the data together.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSwap, readRefs } from '../swap.mjs';

const home = mkdtempSync(join(tmpdir(), 'y3k-swap-test-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0; const ok = async (what, f) => { await f(); n++; console.log('  ✓ ' + what); };
const until = async (f, ms = 15000) => { const end = Date.now() + ms; while (!await f()) { if (Date.now() > end) throw new Error('waited for ' + f); await wait(20); } };
const sha = (c) => c.repeat(40);

// A site: it writes down when it has the data and when it lets go of it, and says so if it finds another there.
const SITE = (how) => `
import http from 'node:http'; import fs from 'node:fs'; import { join } from 'node:path';
const how = ${JSON.stringify(how)}, dir = process.env.DATA_DIR, me = process.env.RENDER_GIT_COMMIT, real = fs.existsSync(join(dir, 'people')), lock = join(dir, 'held'), log = (x) => { if (real) fs.appendFileSync(join(dir, 'log'), x + ' ' + me[0] + '\\n'); };
if (how === 'broken') process.exit(1);
if (how === 'broken on the data' && real) process.exit(1);
if (!real && process.env.SECRET) fs.writeFileSync(process.env.TOLD_TO, 'a secret was told');
if (real) { try { fs.writeFileSync(lock, me, { flag: 'wx' }); } catch { log('TWO'); } }
log('on');
const s = http.createServer((q, r) => { if (q.url === '/die') { process.exit(3); } if (q.url === '/slow') { setTimeout(() => r.end('slow ' + me[0]), 150); return; }
  r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ ok: !(how === 'dumb'), commit: me })); });
process.once('SIGTERM', () => { if (how === 'stubborn') return; setTimeout(() => { log('off'); if (real) fs.rmSync(lock, { force: true }); process.exit(0); }, 60); });
process.once('exit', (c) => { if (c && real) { log('died'); fs.rmSync(lock, { force: true }); } });
setTimeout(() => s.listen(process.env.PORT, '127.0.0.1', () => { if (how === 'falls' && real) setTimeout(() => process.exit(4), 120); }), 60);
`;
const make = (c, how = 'well', pkg = {}) => { const top = join(home, 'src-' + c, 'site-' + c); mkdirSync(top, { recursive: true }); writeFileSync(join(top, 'server.mjs'), SITE(how)); writeFileSync(join(top, 'package.json'), JSON.stringify({ type: 'module', ...pkg })); execFileSync('tar', ['-czf', join(home, c + '.tgz'), '-C', join(home, 'src-' + c), 'site-' + c]); return top; };
const root = make('a'); make('b'); make('c'); make('d', 'broken'); make('e', 'broken on the data'); make('f', 'falls'); make('1', 'dumb'); make('2', 'well', { dependencies: { something: '1' } }); make('3', 'stubborn');

let k = 0; const all = [];
function rig(o = {}) {
  const data = o.data || join(home, 'data' + ++k), hub = o.hub || { main: sha('a'), live: sha('a'), asked: 0 }; mkdirSync(data, { recursive: true }); writeFileSync(join(data, 'people'), 'everybody');
  const from = { refs: async () => { hub.asked++; if (hub.down) throw new Error('no line'); return { main: hub.main, live: hub.live }; }, pack: async (s) => { if (hub.down) throw new Error('no line'); return createReadStream(join(home, s[0] + '.tgz')); } };
  const said = [], swap = createSwap({ root, data, built: sha('a'), port: 0, from, say: (...a) => said.push(a.join(' ')), versions: join(home, 'versions-of-' + all.length) /* (a machine started again has none) */, every: 1e6, tryFor: 1500, openFor: 1500, stopFor: 500, holdFor: 8000, bootFor: 300, env: { PATH: process.env.PATH, SECRET: 'x', TOLD_TO: join(home, 'told') }, ...o.with });
  const r = { data, hub, said, swap, log: () => { try { return readFileSync(join(data, 'log'), 'utf8').trim().split('\n'); } catch { return []; } },
    ask: async (path = '/') => { const x = await fetch(`http://127.0.0.1:${swap.read().port}${path}`, { headers: { connection: 'close' }, signal: AbortSignal.timeout(9000) }); return x.text(); }, who: async () => JSON.parse(await r.ask()).commit[0],
    take: async (c) => { hub.main = hub.live = sha(c); return swap.look(); } };
  all.push(r); return r;
}
const never2 = (r) => { let on = 0; for (const l of r.log()) { assert.ok(!l.startsWith('TWO'), 'two had the data together: ' + r.log().join(', ')); on += l.startsWith('on') ? 1 : -1; assert.ok(on === 0 || on === 1, r.log().join(', ')); } };

try {
  console.log('as Render has it:');
  await ok('Render starts it and updates nothing by itself, and npm start is still the server alone', () => {
    const at = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.equal(JSON.parse(at('package.json')).scripts.start, 'node server.mjs'); assert.match(at('render.yaml'), /startCommand: node swap\.mjs\b/); assert.match(at('render.yaml'), /autoDeploy: false\b/);
    assert.ok(!/swap\.mjs/.test(at('server.mjs')));
  });

  await ok('and `live` is moved only after all four parts have passed, only from main, and only forward', () => {
    const w = readFileSync(new URL('../.github/workflows/live.yml', import.meta.url), 'utf8');
    assert.match(w, /on:\n {2}push:\n {4}branches: \[main\]\n\npermissions:\n {2}contents: read/); assert.match(w, /passed:\n {4}needs: part\n/); assert.match(w, /-F force=false/); assert.ok(!/pull_request|secrets\./.test(w)); assert.equal(w.split('contents: write').length, 2);
    const parts = (f) => readFileSync(new URL('../.github/workflows/' + f, import.meta.url), 'utf8').match(/  part:\n[\s\S]*?test-part\.mjs[^\n]*\n/)[0]; assert.equal(parts('live.yml'), parts('tests.yml'), 'the same tests as before a landing');
  });

  console.log('at work:');
  await ok('GitHub\'s own answer is read, and one with no `live` in it', () => {
    const p = (s) => (s.length + 4).toString(16).padStart(4, '0') + s;
    assert.deepEqual(readRefs(p(sha('a') + ' refs/heads/live\n') + p(sha('b') + ' refs/heads/main\n') + '0000'), { main: sha('b'), live: sha('a') });
    assert.deepEqual(readRefs(p(sha('b') + ' refs/heads/main\n') + '0000'), { main: sha('b'), live: null }); assert.deepEqual(readRefs('<html>'), { main: null, live: null });
  });

  const r = rig(); assert.equal(await r.swap.begin(), true); assert.equal(await r.who(), 'a');
  await ok('what has not passed, or is not main any more, is left alone', async () => {
    r.hub.main = sha('b'); assert.equal(await r.swap.look(), false); r.hub.live = null; assert.equal(await r.swap.look(), false);
    r.hub.main = sha('a'); r.hub.live = sha('b'); assert.equal(await r.swap.look(), false); r.hub.down = true; assert.equal(await r.swap.look(), false); r.hub.down = false; assert.equal(await r.who(), 'a'); assert.deepEqual(r.log(), ['on a']);
  });
  await ok('a new version is put on, and nobody who arrives meanwhile is turned away', async () => {
    let on = true; const got = [], asks = [];
    const crowd = (async () => { while (on) { asks.push(r.who().then((x) => got.push(x), (e) => got.push('no ' + (e.cause?.code || e.name)))); await wait(12); } })();
    await wait(60); assert.equal(await r.take('b'), true); await wait(60); on = false; await crowd; await Promise.all(asks);
    // (one that was being answered in the very moment it stopped may be cut, as at any update)
    const no = got.filter((x) => x.startsWith('no')); assert.ok(no.length <= 2, no.join()); assert.ok(got.includes('a') && got.at(-1) === 'b'); assert.ok(got.length > 15);
    assert.deepEqual(r.log(), ['on a', 'off a', 'on b']); never2(r);
  });
  await ok('one that does not start, answers wrongly, or needs something installed is found out while the old one runs on', async () => {
    const pid = r.swap.read().pid, was = r.log().length; for (const c of ['d', '1', '2']) assert.equal(await r.take(c), false);
    assert.equal(r.swap.read().pid, pid, 'the one people use was never stopped'); assert.equal(r.log().length, was);
    const asked = r.said.length; assert.equal(await r.take('d'), false); assert.equal(r.said.length, asked, 'and it is not tried again'); assert.ok(r.said.some((x) => /installed/.test(x)));
  });
  await ok('the trial is told no secret, and never sees the data', () => assert.ok(!existsSync(join(home, 'told'))));
  await ok('one that fails only on the data is taken off, and the one before it comes back', async () => { assert.equal(await r.take('e'), false); assert.equal(await r.who(), 'b'); never2(r); assert.ok(r.said.some((x) => /back to b/.test(x))); });
  await ok('one that keeps falling once it is on is taken off too', async () => { assert.equal(await r.take('f'), true); await until(async () => r.said.some((x) => /three times: back to b/.test(x)) && r.swap.read().open); assert.equal(r.swap.read().now, sha('b')); assert.equal(await r.who(), 'b'); never2(r); assert.equal(await r.take('f'), false); });
  await ok('one that ends once by itself is started again, and whoever asked meanwhile waits', async () => { await r.ask('/die').catch(() => {}); assert.equal(await r.who(), 'b'); never2(r); });
  await ok('a machine started again comes back with what ran last, not with what was built', async () => {
    assert.equal(await r.take('c'), true); await r.swap.end(); assert.equal(await r.swap.over, 0); assert.equal(r.log().at(-1), 'off c');
    const again = rig({ data: r.data, hub: r.hub }); await again.swap.begin(); assert.equal(await again.who(), 'c'); never2(again); await again.swap.end();
    // …unless GitHub cannot be reached: the site is there, as it was built
    const dark = rig({ data: r.data, hub: { down: true } }); await dark.swap.begin(); assert.equal(await dark.who(), 'a'); assert.ok(dark.said.some((x) => /cannot be fetched/.test(x))); await dark.swap.end();
  });
  await ok('an ordinary update by Render is taken as it is', async () => {
    const x = rig(); await x.swap.begin(); await x.take('b'); await x.swap.end();
    const y = rig({ data: x.data, hub: { main: sha('b'), live: sha('a') }, with: { built: sha('9') } }); await y.swap.begin(); assert.equal(await y.who(), '9'); await y.swap.end(); never2(y);
  });
  await ok('one that will not stop when asked is ended before the next begins', async () => { const x = rig(); await x.swap.begin(); await x.take('3'); assert.equal(await x.who(), '3'); assert.equal(await x.take('b'), true); assert.equal(await x.who(), 'b'); const l = x.log(); assert.equal(l.at(-1), 'on b'); assert.ok(x.said.some((y) => /did not stop/.test(y))); await x.swap.end(); });
  await ok('told to stop in the middle of a change, it leaves nothing running', async () => { for (const ms of [5, 120, 150, 180, 260, 330, 400]) { const x = rig(); await x.swap.begin(); const t = x.take('b'); await wait(ms); await x.swap.end(); await t; await wait(150); assert.equal(x.swap.read().pid, null); const l = x.log(); assert.ok(l.at(-1).startsWith('off'), ms + ', it had not finished: ' + l.join()); never2(x); } });
  await ok('the one people use ends while the next is being tried: it is started again, and then changed', async () => { const x = rig(); await x.swap.begin(); const t = x.take('b'); await wait(30); await x.ask('/die').catch(() => {}); assert.equal(await t, true); assert.equal(await x.who(), 'b'); never2(x); await x.swap.end(); });
  await ok('when nothing starts, it goes, and Render starts the machine again', async () => { const x = rig({ with: { root: join(home, 'src-d', 'site-d') } }); assert.equal(await x.swap.begin(), false); assert.equal(await x.swap.over, 1); });
  console.log(`\n${n} checks passed.`);
} finally { for (const x of all) await x.swap.end().catch(() => {}); rmSync(home, { recursive: true, force: true }); }
process.exit(0);
