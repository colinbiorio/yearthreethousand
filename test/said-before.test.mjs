// WHAT WAS SAID BEFORE (y3k-code/earlier.mjs searchPast; the engine's session.search, y3kode 0.3.75; src/code/finder.js
// pastRows). Run:  node test/said-before.test.mjs
//
//   What the person said and what the coder answered is found, in any conversation of theirs, newest first; never what a
//   command gave, what a helper said, or a line the room sent. A few from each, every word asked for.
//   A long history is read a while and then says where it had come to, and asking on from there reaches the end.
//   A newer question ends an older one. Only the account's own; never the presence's hands or a second opinion's.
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
const { h } = await import('../src/code/dom.js');
const { searchPast, PAST_EACH } = await import('../y3k-code/earlier.mjs');
const { openFinder, few, FEW } = await import('../src/code/finder.js');

console.log('what was said before:');
const dir = mkdtempSync(join(tmpdir(), 'y3k-past-')), fileOf = (sid) => join(dir, sid + '.jsonl');
const write = (sid, ev) => writeFileSync(fileOf(sid), ev.map((e, i) => JSON.stringify({ sid, seq: i + 1, t: 1000 + i, ...e })).join('\n') + '\n');
const you = (text, m = {}) => ({ type: 'message.user', text, ...m }), it = (text, m = {}) => ({ type: 'message.block', kind: 'text', text, ...m });
write('new', [you('the lantern is too bright'), it('Dimmed.\nThe lantern now glows at half of what it did.'), { type: 'tool.result', callId: 'c', output: 'lantern lantern lantern' }, it('lantern, says a helper', { parentCallId: 'x' }), you('lantern, from the room', { by: 'room' }), you('lantern, sent on', { auto: 'keep' }), { type: 'message.block', kind: 'thinking', text: 'lantern' }]);
write('mid', [it('nothing of that here')]); write('old', Array.from({ length: 9 }, (_, i) => you(`lantern number ${i}`)));
const rows = [{ sid: 'new', title: 'Lights', started: 30 }, { sid: 'mid', started: 20 }, { sid: 'gone', started: 15 }, { sid: 'old', started: 10 }];
await ok('what either said is found, newest conversation first, and nothing else', async () => {
  const r = await searchPast(rows, 'Lantern', { fileOf }); assert.equal(r.next, null);
  assert.deepEqual(r.hits.filter((x) => x.sid === 'new').map((x) => [x.mine, x.text]).sort(), [[false, 'The lantern now glows at half of what it did.'], [true, 'the lantern is too bright']].sort());
  assert.equal(r.hits.filter((x) => x.sid === 'old').length, PAST_EACH); assert.equal(r.hits[0].sid, 'new'); assert.equal(r.hits[0].title, 'Lights');
  assert.equal((await searchPast(rows, 'lantern bright', { fileOf })).hits.length, 1, 'every word'); assert.deepEqual((await searchPast(rows, 'la', { fileOf })).hits, []);
});
await ok('out of time, it says where it had come to, and asking on reaches the end', async () => {
  let r = await searchPast(rows, 'lantern', { fileOf, ms: 0 }), n = 1; const all = [...r.hits]; assert.ok(r.next > 0 && !all.some((x) => x.sid === 'old'));
  while (r.next && n < 9) { r = await searchPast(rows, 'lantern', { fileOf, ms: 0, before: r.next }); all.push(...r.hits); n++; }
  assert.ok(n < 9); assert.equal(all.filter((x) => x.sid === 'old').length, PAST_EACH); assert.equal(all.filter((x) => x.sid === 'new').length, 2, 'none twice');
});
await ok('a newer question from the same page ends the older', async () => {
  const [a, b] = await Promise.all([searchPast(rows, 'lantern', { fileOf, who: 'p' }), searchPast(rows, 'nothing here', { fileOf, who: 'p' })]);
  assert.deepEqual(a.hits, []); assert.equal(b.hits.length, 1);
});
await ok('the finder asks on by itself, and a row goes to where it was said', async () => {
  const root = h('div'), asked = [], went = [];
  const f = openFinder({ root, items: [], past: async (q, before) => { asked.push(before); return { hits: [{ sid: 's' + asked.length, mine: true, text: 'a <b>lantern</b>', t: 1 }], next: asked.length < 3 ? 9 - asked.length : null }; }, reopen: (x) => went.push(x.sid), ago: () => 'long ago' });
  const input = root.querySelector('.fd-in'); input.value = 'lantern'; input.dispatch('input', {}); await new Promise((r) => setTimeout(r, 260));
  assert.deepEqual(asked, [null, 8, 7]); const rows = root.querySelectorAll('.fd-row'); assert.equal(rows.length, 3); assert.match(root.textContent, /Said before/); assert.match(root.textContent, /a <b>lantern<\/b>/); assert.match(root.textContent, /You, long ago/);
  rows[1].dispatch('click', {}); assert.deepEqual(went, ['s2']);
});

await ok('where both have some, the files give way to what was said', () => {
  const r = few(Array.from({ length: 20 }, (_, i) => ({ i }))); assert.equal(r.length, FEW); assert.match(r.at(-1).last, /15 more/); assert.equal(few([1, 2, 3]).length, 3);
});

console.log('\nthe engine:');
const { createStore } = await import('../y3k-code/store.mjs');
const { createEngine, ownerHash } = await import('../y3k-code/engine.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const engineProto = await import('../y3k-code/protocol.mjs');
const base = mkdtempSync(join(tmpdir(), 'y3k-said-before-'));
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
  const TAG = 'wren-wren-wren-wren', ME = ownerHash(TAG);
  const mineOnly = join(base, 'config', 'sessions'); mkdirSync(mineOnly, { recursive: true });
  const put = (sid, row, text) => { writeFileSync(join(mineOnly, sid + '.jsonl'), JSON.stringify({ type: 'message.user', sid, seq: 1, t: 5, text }) + '\n'); return JSON.stringify({ sid, provider: 'claude', cwd: repo, started: 5, ...row }); };
  writeFileSync(join(mineOnly, 'index.jsonl'), [put('s-mine0001', { ownerH: ME }, 'a comet of mine'), put('s-open0001', {}, 'a comet of nobody'), put('s-their001', { ownerH: 'them' }, 'a comet of theirs'), put('s-hands001', { ownerH: ME, hands: true }, 'a comet of the hands'), put('s-aside001', { ownerH: ME, aside: true }, 'a comet of a second opinion')].join('\n') + '\n');
  await ok('only the account\'s own, and never the hands\' or a second opinion\'s', async () => {
    const r = await engine.handle({ cmd: 'session.search', q: 'comet', owner: TAG });
    assert.deepEqual(r.hits.map((x) => x.text).sort(), ['a comet of mine', 'a comet of nobody']);
    assert.ok(engineProto.COMMANDS['session.search']);
  });
} finally { await engine.stop?.(); for (const d of [base, dir]) rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
