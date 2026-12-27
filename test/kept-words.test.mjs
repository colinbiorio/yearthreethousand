// WHAT WAS HALF WRITTEN AT HOME, over a reload or a visit to another site (27 Dec 2026; src/ship.js SAID_WAS).
// Run: node test/kept-words.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { noteSaid, takeSaid, accountLeft, SAID_WAS, SAID_MS } from '../src/ship.js';

const read = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };
const tab = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };

ok('the words come back once, to the one who wrote them', () => {
  const store = tab();
  noteSaid(7, 'half a mess', { store, now: 1000 });
  assert.equal(takeSaid('7', { store, now: 2000 }), 'half a mess'); assert.equal(takeSaid(7, { store, now: 2000 }), '', 'twice');
  assert.equal(store.m.size, 0);
});
ok('another account, a guest after an account, or nobody gets nothing, and nothing stays behind', () => {
  for (const who of [8, 'guest', null, undefined]) {
    const store = tab(); noteSaid(7, 'half', { store, now: 1000 });
    assert.equal(takeSaid(who, { store, now: 2000 }), ''); assert.equal(store.m.size, 0);
  }
});
ok('an hour, and no more; a clock set back gives nothing; what cannot be read is put away', () => {
  const store = tab();
  noteSaid(7, 'half', { store, now: 1000 }); assert.equal(takeSaid(7, { store, now: 1000 + SAID_MS - 1 }), 'half');
  noteSaid(7, 'half', { store, now: 1000 }); assert.equal(takeSaid(7, { store, now: 1000 + SAID_MS }), '');
  noteSaid(7, 'half', { store, now: 1000 }); assert.equal(takeSaid(7, { store, now: 999 }), '');
  store.setItem(SAID_WAS, 'not json'); assert.equal(takeSaid(7, { store }), '');
  noteSaid(7, 'x', { store: null }); assert.equal(takeSaid(7, { store: null }), '');
});
ok('an empty box leaves nothing, and takes away what was noted before', () => {
  const store = tab(); noteSaid(7, 'half', { store }); noteSaid(7, '  ', { store }); assert.equal(store.m.size, 0);
});
ok('once the account has left, the page going notes nothing', () => {
  const store = tab();
  try { accountLeft(); noteSaid(7, 'half', { store }); assert.equal(store.m.size, 0); } finally { accountLeft(false); }
});
ok('a sign-out, a deleted account and another account coming in delete it; a page brought back whole asks whose it is', () => {
  const brain = read('brain.js');
  assert.match(brain, new RegExp(`function forgetWait\\(\\) \\{[^\\n]*removeItem\\('${SAID_WAS}'\\)`));
  assert.match(brain, /win\.addEventListener\('pageshow', \(e\) => \{\n\s+if \(!e\?\.persisted\) return;[^}]*\} catch \{ return; \}\n\s+if \(owner !== doorId\(\)\) \{ forgetWait\(\); reloadPage\(\); \}/);
});
ok('the page puts them back after the browser is claimed, and notes nothing before it has', () => {
  const main = read('main.js'), now = main.slice(main.indexOf('enterApp.now = function'));
  assert.ok(now.indexOf('claimBrowser(account);') < now.indexOf('boxBack();'));
  assert.match(main, /if \(boxIsBack\) noteSaid\(boxOf\(\), viewing\(\) \|\| b\.contains\('in-life'\) \|\| b\.contains\('in-twenty'\) \? '' : chatInput\.value\);/);
});

console.log(`\n${passed} checks passed.`);
