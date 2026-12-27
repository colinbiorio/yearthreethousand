// BESIDE IT: A QUESTION ASKED WHILE THE CODER WORKS (src/code/panels.js createSide; the engine's session.side, y3kode
// 0.3.74). Run:  node test/desk-side.test.mjs
//
//   It is asked with what was asked beside it before, and its answer is drawn under it; what a model wrote stays words.
//   No question where it cannot be done (an older y3kode, another tool, no conversation), and why is said.
//   One can be stopped; one that failed says why and can be asked again; two at a time and no more.
//   Each conversation has its own. A password is held once.
//   The engine: Claude Code is asked mid-turn, the turn goes on, and nothing of it is in the conversation's record.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const { createSide, sideWords, SIDE_ENGINE } = await import('../src/code/panels.js');
const { h } = await import('../src/code/dom.js');
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r, 0)); };
const least = (v, min) => { const a = String(v).split('.').map(Number), b = String(min).split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return true; };
function room({ version = SIDE_ENGINE, answer = async (c) => ({ ok: true, text: 'About ' + c.text }) } = {}) {
  const r = { asked: [], said: [], put: [], body: h('div'), s: { sid: 'one', provider: 'claude' }, up: true };
  r.panel = createSide({ say() {}, body: () => r.body, up: () => r.up, session: () => r.s, least, version: () => version, solids: { solid: () => h('span.solid') }, toast: (m) => r.said.push(m), ask: (t) => r.put.push(t),
    cmd: async (c) => { r.asked.push(c); return c.cmd === 'session.side' ? answer(c) : { ok: true }; } });
  r.press = (re) => [...r.body.querySelectorAll('.th-act')].filter((b) => re.test(b.textContent) || re.test(b.getAttribute('title') || '')).at(-1).dispatch('click', { stopPropagation() {} });
  r.panel.show(); return r;
}

console.log('a question asked beside the work:');
await ok('it is asked, its answer stands under it, and the next one takes it along', async () => {
  const r = room(); await r.panel.ask('why <b>that</b> file?'); await settle();
  assert.match(r.body.textContent, /About why <b>that<\/b> file\?/); assert.equal(r.body.querySelectorAll('.sd-one').length, 1); assert.deepEqual(r.asked[0].history, []);
  await r.panel.ask('and then?'); assert.deepEqual(r.asked[1].history, [{ question: 'why <b>that</b> file?', response: 'About why <b>that</b> file?' }]);
  assert.equal(r.asked[1].sid, 'one'); assert.notEqual(r.asked[0].askId, r.asked[1].askId);
  r.press(/Tell the coder/); assert.deepEqual(r.put, [sideWords({ q: 'and then?', a: 'About and then?' })], 'put in the box, for the person to send');
});
await ok('nothing is asked where it cannot be, and why is said', async () => {
  for (const [o, s, re] of [[{ version: '0.3.73' }, { sid: 'a', provider: 'claude' }, /update y3kode/], [{}, { sid: 'a', provider: 'codex' }, /Only Claude Code/], [{}, { sid: 'a', provider: 'claude', hands: true }, /Only Claude Code/], [{}, null, /Open a conversation/]]) {
    const r = room(o); r.s = s; r.panel.show(); assert.match(r.body.textContent, re); await r.panel.ask('hm?'); assert.match(r.said[0], re); assert.equal(r.asked.length, 0);
  }
});
await ok('one is stopped, one that failed says why and is asked again, and two at once are the most', async () => {
  const waits = []; const r = room({ answer: () => new Promise((f) => waits.push(f)) });
  const a = r.panel.ask('one?'); r.panel.ask('two?'); await settle(); await r.panel.ask('three?');
  assert.equal(r.asked.length, 2); assert.match(r.said[0], /Two are being answered/); assert.match(r.body.textContent, /while the work goes on/);
  r.press(/Stop/); assert.deepEqual([r.asked[2].cmd, r.asked[2].askId], ['session.sideStop', r.asked[1].askId]);
  waits[1]({ ok: false, code: 'stopped', error: 'Stopped.' }); await settle(); assert.equal(r.body.querySelectorAll('.sd-one').length, 1, 'a stopped one is gone');
  waits[0]({ ok: false, error: 'You have reached your limit.' }); await a; assert.match(r.body.textContent, /reached your limit/);
  r.press(/Ask again|Ask it again/); await settle(); assert.equal(r.asked.filter((c) => c.text === 'one?').length, 2); assert.equal(r.body.querySelectorAll('.sd-one').length, 1);
});
await ok('each conversation has its own, and an answer that comes while another is on screen waits there', async () => {
  let free; const r = room({ answer: () => new Promise((f) => { free = f; }) }); r.panel.ask('here?'); await settle();
  r.s = { sid: 'two', provider: 'claude' }; r.panel.draw(); assert.doesNotMatch(r.body.textContent, /here\?/);
  free({ ok: true, text: 'Yes, here.' }); await settle(); assert.doesNotMatch(r.body.textContent, /Yes, here/); assert.match(r.said[0], /has its answer/);
  r.s = { sid: 'one', provider: 'claude' }; r.panel.draw(); assert.match(r.body.textContent, /Yes, here/); assert.equal(r.body.querySelectorAll('.sd-one').length, 1);
});
await ok('what looks like a password is held once', async () => {
  const r = room(), q = 'is ghp_' + 'a1B2c3D4e5'.repeat(4) + ' right?'; await r.panel.ask(q); assert.equal(r.asked.length, 0); assert.match(r.said[0], /password or a key/);
  await r.panel.ask(q); assert.equal(r.asked.length, 1);
});

console.log('\nthe engine asks it:');
const { createStore } = await import('../y3k-code/store.mjs');
const { createEngine, VERSION } = await import('../y3k-code/engine.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const engineProto = await import('../y3k-code/protocol.mjs');
const base = mkdtempSync(join(tmpdir(), 'y3k-desk-side-'));
const repo = join(base, 'repo');
mkdirSync(repo);
writeFileSync(join(repo, 'hello.txt'), 'hello\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
const logFile = join(base, 'log');
const mk = (env = {}) => createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: logFile, FAKE_CLAUDE_GATE: join(base, 'never'), ...env }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
const engine = mk();
const seen = [];
engine.subscribe((e) => seen.push(e));
const until = (pred, ms = 8000) => new Promise((res, rej) => {
  if (seen.some(pred)) return res();
  const t = setTimeout(() => { un(); rej(new Error('timed out')); }, ms);
  const un = engine.subscribe((e) => { if (pred(e)) { clearTimeout(t); un(); res(); } });
});
const logged = () => { try { return readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
try {
  await engine.handle({ cmd: 'workspace.open', path: repo });
  const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' }), side = (text, more = {}) => engine.handle({ cmd: 'session.side', sid: st.sid, askId: 'a1', text, ...more });
  await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'hello' });
  await until((e) => e.type === 'permission.request');   // (mid-turn: it waits on its card)
  await ok('Claude Code is asked mid-turn, with what came before, and nothing of it is an event', async () => {
    const was = seen.length, r = await side('the shape', { history: [{ question: 'q', response: 'a' }, { question: 7 }, 'x'] });
    assert.ok(r.ok); assert.match(r.text, /^About \*\*the shape/); assert.deepEqual(logged().filter((l) => l.kind === 'side').map((l) => [l.question, l.history]), [[ 'the shape\n\n[From the room, not the person: you are in the middle of a turn, and this is asked beside it. What you were last asked, and are working on or about to begin: "hello"]', [{ question: 'q', response: 'a' }]]]);
    assert.ok(!JSON.stringify(seen.slice(was)).includes('the shape'));
    assert.ok(!seen.some((e) => e.type === 'turn.ended'), 'the turn is where it was');
  });
  await ok('one is called off; its own words about a limit are a no, and so is silence', async () => {
    const w = side('wait here'); await new Promise((r) => setTimeout(r, 60));
    assert.equal((await side('again')).code, 'busy', 'one id, one question'); assert.equal((await engine.handle({ cmd: 'session.sideStop', sid: st.sid, askId: 'a1' })).ok, true); assert.equal((await w).code, 'stopped');
    assert.equal((await engine.handle({ cmd: 'session.sideStop', sid: st.sid, askId: 'a1' })).code, 'gone');
    const l = await side('limit?'); assert.deepEqual([l.ok, l.error], [false, 'You have reached your limit.']); assert.equal((await side('nothing')).ok, false);
  });
  await ok('one not open is refused, a password in an answer is dotted out, and the turn ends as it would have', async () => {
    assert.equal((await engine.handle({ cmd: 'session.side', sid: 'x'.repeat(20), askId: 'b', text: 'hm' })).code, 'not-running');
    const key = 'ghp_' + 'a1B2c3D4e5'.repeat(4); assert.ok(!(await side(key)).text.includes(key));
    await engine.handle({ cmd: 'permission.answer', sid: st.sid, requestId: seen.find((e) => e.type === 'permission.request').requestId, decision: 'allow' }); await until((e) => e.type === 'turn.ended');
  });
} finally { await engine.stop?.(); rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
