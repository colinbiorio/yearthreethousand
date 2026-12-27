// WHAT WAS PUT IN THE MESSAGE BOX, OVER A RELOAD (src/code/kept-files.js). Run:  node test/kept-files.test.mjs
//   Written locked as it joins, read back only with the tab's own note, taken out when sent or removed, swept when old.
import assert from 'node:assert';
import { webcrypto } from 'node:crypto';
import { createKeptFiles, sweepKept, DB, TAB, KEPT_CHARS } from '../src/code/kept-files.js';
import { noteKode, kodeWas, accountLeft } from '../src/ship.js';
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
// a database of one store, as much of one as is used
const fakeDb = () => {
  const m = new Map(), rq = (f) => { const r = {}; queueMicrotask(() => { try { r.result = f(); r.onsuccess?.(); } catch (e) { r.error = e; r.onerror?.(); } }); return r; };
  const store = { put: (x) => rq(() => { m.set(x.id, x); }), get: (id) => rq(() => m.get(id)), delete: (id) => rq(() => { m.delete(id); }), getAll: () => rq(() => [...m.values()]) };
  const live = new Set();
  return { m, open: () => rq(() => { const d = { close: () => live.delete(d), transaction: () => ({ objectStore: () => store }) }; live.add(d); return d; }), deleteDatabase: () => { for (const d of [...live]) d.onversionchange?.(); m.clear(); } };
};
const pic = { kind: 'image', name: 'a.png', mediaType: 'image/png', data: 'UElDVFVSRQ==', size: 7, seq: 1, url: 'data:x' }, file = { kind: 'file', name: 'b.txt', mediaType: 'text/plain', data: 'V09SRFM=', size: 5, seq: 2 };
const tick = () => new Promise((r) => setTimeout(r, 20));

await ok('each is there again, in its order, by the note the tab keeps', async () => {
  const db = fakeDb(), one = createKeptFiles({ db, crypto: webcrypto }); assert.equal(one.note(), null);
  one.put(pic); one.put(file); await tick();
  const box = {}, store = { setItem: (k, v) => { box[k] = v; }, getItem: (k) => box[k] ?? null, removeItem: (k) => { delete box[k]; } };
  noteKode('me', 'look at these', { store, now: 1000, kept: one.note() });
  assert.equal(kodeWas('you', { store, now: 2000 }), null);
  const was = kodeWas('me', { store, now: 2000, take: true }), two = createKeptFiles({ db, crypto: webcrypto }), back = await two.take(was.kept);
  assert.deepEqual(back.map((a) => [a.kind, a.name, a.data, a.size, a.seq]), [['image', 'a.png', pic.data, 7, 1], ['file', 'b.txt', file.data, 5, 2]]);
  assert.deepEqual(two.note(), was.kept, 'and again after the next one'); two.put(file); await tick(); assert.equal((await createKeptFiles({ db, crypto: webcrypto }).take(two.note())).length, 3);
});
await ok('what is in the database is locked, and another key reads nothing', async () => {
  const db = fakeDb(), a = createKeptFiles({ db, crypto: webcrypto }); a.put(pic); await tick();
  const row = [...db.m.values()][0]; assert.deepEqual(Object.keys(row).sort(), ['at', 'box', 'id', 'iv', 'tab']); assert.ok(!Buffer.from(row.box).toString().includes('a.png') && !Buffer.from(row.box).toString().includes(pic.data));
  assert.deepEqual(await createKeptFiles({ db, crypto: webcrypto }).take({ key: '0'.repeat(64), ids: a.note().ids }), []);
  for (const bad of [null, {}, { key: 'x', ids: [] }, { key: '0'.repeat(64) }]) assert.deepEqual(await a.take(bad), []);
});
// the locks of a browser: held by a page until it goes
const fakeLocks = () => { const held = new Set(); return { held, request: (name) => { held.add(name); return new Promise(() => {}); }, query: async () => ({ held: [...held].map((name) => ({ name })) }) }; };
await ok('sent or removed, it goes; what no open tab holds is swept, at two looks, and what one holds is not', async () => {
  let t = 1e12; const db = fakeDb(), locks = fakeLocks(), page = () => createKeptFiles({ db, crypto: webcrypto, locks, now: () => t }), a = page(), id = a.put(pic); a.drop(id); await tick(); assert.equal(db.m.size, 0); assert.equal(a.note(), null);
  const mine = a.put(pic), b = page(), theirs = b.put(file); await tick(); assert.equal(db.m.size, 2); assert.equal(locks.held.size, 2);
  const sweep = (pause = async () => {}) => sweepKept({ db, locks, now: () => t, pause }), shut = () => locks.held.delete(TAB + b.note().tab);
  t += 13 * 3600_000; assert.equal(await sweep(), 0, 'an open tab lost what it holds');
  shut(); assert.equal(await sweep(async () => { await page().take(b.note()); }), 0, 'a tab that was only loading again lost it');
  shut(); t += 60_000; assert.equal(await sweep(), 1); assert.deepEqual([...db.m.keys()], [mine]); assert.ok(!db.m.has(theirs));
  locks.held.clear(); db.m.get(mine).at = t - 60_000; assert.equal(await sweep(), 0, 'its few minutes are not over');
  assert.equal(await sweepKept({ db, locks: null, now: () => t, pause: async () => {} }), 0); t += 13 * 3600_000; assert.equal(await sweepKept({ db, locks: null, now: () => t, pause: async () => {} }), 1);
});
await ok('signed out with a file in the box: no note, no row, and the page writes none again', async () => {
  const db = fakeDb(), a = createKeptFiles({ db, crypto: webcrypto, locks: fakeLocks() }), box = new Map(), store = { setItem: (k, v) => box.set(k, v), getItem: (k) => box.get(k) ?? null, removeItem: (k) => box.delete(k) };
  a.put(file); await tick(); assert.equal(db.m.size, 1);
  const { readFileSync } = await import('node:fs'), brain = readFileSync(new URL('../src/brain.js', import.meta.url), 'utf8'), names = [];
  const forget = new Function('sessionStorage', 'globalThis', `${/\nfunction forgetWait\(\) \{.*\}\n/.exec(brain)[0]}; forgetWait();`);
  try {
    accountLeft(); forget(store, { indexedDB: { deleteDatabase: (n) => { names.push(n); db.deleteDatabase(n); } } });
    assert.deepEqual(names, [DB]); a.put(file); await tick(); noteKode('me', 'half', { store, kept: a.note() });
    assert.equal(box.size, 0); assert.equal(db.m.size, 0); assert.equal(a.note(), null);
    const late = createKeptFiles({ db, crypto: webcrypto, locks: fakeLocks() }); late.put(file); await tick(); assert.equal(db.m.size, 0, 'a page whose account has left opened it again');
  } finally { accountLeft(false); }
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'); assert.match(main, /databases\(\)\)\.some\(\(d\) => d\.name === 'y3k-kode-box'\)\) \(await import\('\.\/code\/kept-files\.js'\)\)\.sweepKept\(\)/);
});
await ok('no database, or too much: not kept, and nothing breaks', async () => {
  assert.equal(createKeptFiles({ db: null, crypto: webcrypto }).put(pic), null); assert.equal(createKeptFiles({ db: fakeDb(), crypto: {} }).put(pic), null);
  assert.equal(createKeptFiles({ db: fakeDb(), crypto: webcrypto }).put({ ...file, data: { length: KEPT_CHARS + 1 } }), null);
  const broken = createKeptFiles({ db: { open() { throw new Error('no'); } }, crypto: webcrypto }); broken.put(pic); await tick(); assert.equal(broken.note(), null); assert.equal(await sweepKept({ db: { open() { throw new Error('no'); } } }), 0);
});
console.log(`\n${passed} passed`);
