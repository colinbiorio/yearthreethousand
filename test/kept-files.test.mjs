// WHAT WAS PUT IN THE MESSAGE BOX, OVER A RELOAD (src/code/kept-files.js). Run:  node test/kept-files.test.mjs
//   Written locked as it joins, read back only with the tab's own note, taken out when sent or removed, swept when old.
import assert from 'node:assert';
import { webcrypto } from 'node:crypto';
import { createKeptFiles, KEPT_CHARS } from '../src/code/kept-files.js';
import { noteKode, kodeWas } from '../src/ship.js';
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
// a database of one store, as much of one as is used
const fakeDb = () => {
  const m = new Map(), rq = (f) => { const r = {}; queueMicrotask(() => { try { r.result = f(); r.onsuccess?.(); } catch (e) { r.error = e; r.onerror?.(); } }); return r; };
  const store = { put: (x) => rq(() => { m.set(x.id, x); }), get: (id) => rq(() => m.get(id)), delete: (id) => rq(() => { m.delete(id); }), getAllKeys: () => rq(() => [...m.keys()]) };
  return { m, open: () => rq(() => ({ transaction: () => ({ objectStore: () => store }) })) };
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
  const row = [...db.m.values()][0]; assert.deepEqual(Object.keys(row).sort(), ['at', 'box', 'id', 'iv']); assert.ok(!Buffer.from(row.box).toString().includes('a.png') && !Buffer.from(row.box).toString().includes(pic.data));
  assert.deepEqual(await createKeptFiles({ db, crypto: webcrypto }).take({ key: '0'.repeat(64), ids: a.note().ids }), []);
  for (const bad of [null, {}, { key: 'x', ids: [] }, { key: '0'.repeat(64) }]) assert.deepEqual(await a.take(bad), []);
});
await ok('sent or removed, it goes; old ones are swept, this page\'s own are not', async () => {
  let t = 1e12; const db = fakeDb(), a = createKeptFiles({ db, crypto: webcrypto, now: () => t }), id = a.put(pic); a.drop(id); await tick(); assert.equal(db.m.size, 0); assert.equal(a.note(), null);
  const mine = a.put(pic); createKeptFiles({ db, crypto: webcrypto, now: () => t }).put(file); await tick(); assert.equal(db.m.size, 2);
  await a.sweep(); assert.equal(db.m.size, 2, 'another tab may still want it'); t += 13 * 3600_000; await a.sweep(); assert.deepEqual([...db.m.keys()], [mine]);
});
await ok('no database, or too much: not kept, and nothing breaks', async () => {
  assert.equal(createKeptFiles({ db: null, crypto: webcrypto }).put(pic), null); assert.equal(createKeptFiles({ db: fakeDb(), crypto: {} }).put(pic), null);
  assert.equal(createKeptFiles({ db: fakeDb(), crypto: webcrypto }).put({ ...file, data: { length: KEPT_CHARS + 1 } }), null);
  const broken = createKeptFiles({ db: { open() { throw new Error('no'); } }, crypto: webcrypto }); broken.put(pic); await tick(); assert.equal(broken.note(), null); await broken.sweep();
});
console.log(`\n${passed} passed`);
