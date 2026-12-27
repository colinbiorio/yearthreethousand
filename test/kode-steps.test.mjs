// A LONG RUN OF SMALL STEPS IS ONE LINE (src/code/steps.js), and the words that say what a coder is at (state.js nowDoing).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { rankOf, runsOf, saysOf } from '../src/code/steps.js';
import { noteKode, kodeWas, forgetKode, accountLeft, KODE_WAS, WAS_MS } from '../src/ship.js';
let passed = 0; const ok = (n, f) => { f(); passed += 1; console.log('  ✓ ' + n); };
let uid = 0;
const tool = (tkind, o = {}) => ({ uid: ++uid, kind: 'tool', tkind, status: 'ok', input: {}, children: [], ms: 1000, ...o });
const say = (text, done = true) => ({ uid: ++uid, kind: 'assistant', done, blocks: [{ kind: 'text', text }] });
const thought = () => ({ uid: ++uid, kind: 'assistant', done: true, blocks: [{ kind: 'thinking', text: 'hm' }] });
console.log('\nkode\'s small steps:');
ok('put away only what is over, went well and changed nothing', () => {
  assert.equal(rankOf(tool('read')), 'step'); assert.equal(rankOf(tool('bash')), 'step'); assert.equal(rankOf(thought()), 'thin');
  assert.equal(rankOf(tool('bash', { agent: { text: '' } })), 'step', 'a command long enough to be listed as a job');
  for (const it of [tool('edit'), tool('write'), tool('task'), tool('bash', { status: 'error' }), tool('bash', { status: 'denied' }), tool('bash', { status: 'running' }), tool('bash', { background: true }), tool('bash', { diff: [{}] }), tool('bash', { children: [{}] }), say('I found it.'), say('', false), { kind: 'user', text: 'x' }, { kind: 'permission' }, undefined]) assert.equal(rankOf(it), null, JSON.stringify(it));
});
ok('a run ends at anything said or changed; fewer than three are left; a thought goes with them and never ends one', () => {
  const a = [tool('read'), thought(), tool('read'), tool('bash')], b = [tool('bash'), tool('bash')], c = [tool('search'), tool('search'), tool('search')];
  const runs = runsOf([...a, thought(), say('Here is why.'), ...b, tool('edit'), ...c]);
  assert.deepEqual(runs.map((r) => r.map((x) => x.uid)), [a.map((x) => x.uid), c.map((x) => x.uid)]);
});
ok('while it works its newest three steps stay in sight', () => {
  const s = Array.from({ length: 7 }, () => tool('bash'));
  assert.deepEqual(runsOf(s, true).map((r) => r.length), [4]); assert.deepEqual(runsOf(s, false).map((r) => r.length), [7]); assert.deepEqual(runsOf(s.slice(0, 5), true), []);
});
ok('the line says what they were: files once each, and how long', () => {
  const f = { input: { file_path: '/a' } };
  assert.equal(saysOf([tool('read', f), tool('read', f), tool('bash'), tool('bash', { ms: 62000 })]), 'Read a file · ran 2 commands · 1m 05s');
  assert.equal(saysOf([tool('read', { ms: null }), tool('mcp', { ms: 1, name: 'mcp__y3k__orb' }), tool('other', { ms: 0 })]), 'Read a file · moved the orb · one other step');
});
ok('nothing leaves the page, and never while somebody reads further up; a row gone to is laid out first', () => {
  const view = readFileSync(new URL('../src/code/code-view.js', import.meta.url), 'utf8');
  assert.match(view, /if \(atBottom && \[\.\.\.dirty\]\.some\(\(it\) => it\.kind !== 'assistant' \|\| it\.done\)\) part\(\(\) => stepsAway\(s\)\);/);
  assert.match(view, /if \(place\) steps\.show\(place\.uid\);/); assert.match(view, /steps\?\.show\(t\.uid\);/);
  assert.match(readFileSync(new URL('../src/code/desk.css', import.meta.url), 'utf8'), /\.cv-list > \.cv-away \{ display: none !important; \}/);
});
ok('sending a long message does not leave the view standing on it', () => {
  const view = readFileSync(new URL('../src/code/code-view.js', import.meta.url), 'utf8');
  assert.match(view, /else if \(d > 0\.5\) \{ if \(atBottom && !handUp\) \{ if \(gap >= 48\) pin\(\); \} else atBottom = gap < \(handUp \? 4 : 48\); \}/);
});
ok('a reload in kode comes back to kode, with what was being written; never for another account, nor after five minutes', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  noteKode('me', 'half a mess', { store, now: 1000 });
  assert.equal(kodeWas('you', { store, now: 2000 }), null); assert.equal(kodeWas(null, { store, now: 2000 }), null);
  assert.equal(kodeWas('me', { store, now: 1000 + WAS_MS }), null); assert.equal(kodeWas('me', { store, now: 2000 }).draft, 'half a mess');
  kodeWas('me', { store, now: 2000, take: true }); assert.equal(kodeWas('me', { store, now: 2000 }), null, 'once');
  noteKode(null, 'x', { store }); assert.equal(m.size, 0); noteKode('me', 'x', { store: null }); assert.equal(kodeWas('me', { store: null }), null);
});
ok('those words do not stay in the tab: gone after their minutes, and with the account', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  noteKode('me', 'half', { store, now: 1000 });
  forgetKode({ store, now: 2000 }); assert.equal(m.size, 1, 'fresh words were thrown away');
  forgetKode({ store, now: 1000 + WAS_MS }); assert.equal(m.size, 0);
  m.set(KODE_WAS, 'not json'); forgetKode({ store }); assert.equal(m.size, 0);
  const brain = readFileSync(new URL('../src/brain.js', import.meta.url), 'utf8');
  assert.match(brain, new RegExp(`function forgetWait\\(\\) \\{[^\\n]*removeItem\\('${KODE_WAS}'\\)`), 'a sign-out leaves them');
});
ok('signed out with kode open: the page going notes nothing again', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  try {
    noteKode('me', 'half', { store }); assert.equal(m.size, 1); forgetKode({ store }); accountLeft();
    noteKode('me', 'half', { store }); assert.equal(m.size, 0, 'written again after the sign-out');
  } finally { accountLeft(false); }
  // each way an account's time in a page ends says so before the page loads again
  const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), brain = read('brain.js');
  const out = brain.slice(brain.indexOf('export async function signOut('), brain.indexOf('// Called at the door'));
  assert.ok(out.indexOf('accountLeft();') > out.indexOf('catch { return false; }'), 'a sign-out with no yes from the site stops the notes');
  assert.match(brain, /export const reloadPage = \(\) => \{ accountLeft\(\); try/); assert.match(read('settings.js'), /accountLeft\(\); forgetAccount\(\);/);
});
console.log(`\n${passed} passed`);
