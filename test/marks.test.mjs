// What somebody did in an ancient city stays there, for their eyes only (src/game/city/marks.mjs, left.js, prints.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GOD_IDS } from '../src/god-names.mjs';
import { KINDS, MARKS, MARKS_KEY, createMarks, lineOf, readMarks, wordsOf } from '../src/game/city/marks.mjs';

let n = 0; const ok = (name, f) => { f(); n++; console.log('ok -', name); }, read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); } }; };

ok('every god leaves two things, no two alike, each with words and a look', () => {
  assert.deepEqual(Object.keys(MARKS), GOD_IDS); assert.equal(new Set(KINDS).size, KINDS.length); const made = read('src/game/city/left.js') + read('src/game/city/prints.js');
  for (const k of KINDS) assert.match(made, new RegExp(`(^|[\\s,{])${k}: [\\[(]`, 'm'), k);
  for (const id of GOD_IDS) for (const of of ['met', 'struck']) for (const c of [1, 2, 9]) { const w = wordsOf({ id, of, n: c }); assert.ok(w.length > 8 && w.length < 110 && !/undefined|—/.test(w), w); }
});
ok('a visit counts once in half an hour, a blow each time; the place stays where it was', () => {
  let t = 1e6; const s = store(), m = createMarks(s, () => t); assert.equal(m.again('remet', 'met'), false); m.put('remet', 'met', [1, 2, 3, 0.5]); m.put('remet', 'struck', [5, 2, 3, 0]);
  t += 6e4; m.again('remet', 'met'); m.again('remet', 'struck'); m.again('remet', 'struck'); assert.equal(m.get('remet', 'met').n, 1); assert.equal(m.get('remet', 'struck').n, 3); assert.equal(m.before('remet'), 0);
  t += 40 * 6e4; const b = createMarks(s, () => t); assert.equal(b.before('remet'), 1); assert.ok(b.old(b.get('remet', 'met'))); b.again('remet', 'met'); assert.equal(b.get('remet', 'met').n, 2); assert.equal(b.before('remet'), 1); assert.deepEqual(b.get('remet', 'met').at, [1, 2, 3, 0.5]);
  assert.equal(lineOf(b.get('remet', 'met')), 'you have been with Remet here twice');
});
ok('each city keeps its own, two never lie on one another, and "forget me" takes both', () => {
  const m = createMarks(store()); m.put('mu', 'met', [0, 0, 0, 0]); m.put('mu', 'struck', [4, 0, 0, 0]); m.put('oni', 'met', [0, 0, 0, 0]); assert.equal(m.all('zhou').length, 2); assert.equal(m.all('tyre').length, 1);
  assert.equal(m.free('zhou', 1, 0), false); assert.equal(m.free('zhou', 2, 0), true); assert.equal(m.free('karnak', 0, 0), true); m.forget('mu'); assert.equal(m.all('zhou').length, 0); assert.equal(m.all('tyre').length, 1);
});
ok('what is on the device is not trusted, and a private window is no error', () => {
  for (const t of [null, '', '{', '{}', '[1,null,{"id":"zeus"}]', '[{"id":"mu","of":"met","at":[1,2,null,4]}]', '[{"id":"__proto__","of":"met","at":[0,0,0,0]}]']) assert.deepEqual(readMarks(t), []);
  assert.equal(readMarks('[{"id":"mu","of":"met","at":[1,2,3,4],"n":1e9}]')[0].n, 999); const m = createMarks({ getItem() { throw 1; }, setItem() { throw 1; } }); assert.ok(m.put('mu', 'met', [0, 0, 0, 0]));
});
ok('nothing of it is part of an ask, and it leaves with the account', () => {
  const s = read('src/game/city/speak.js'), body = s.slice(s.indexOf('const body = {'), s.indexOf('let r = null')); assert.ok(body.length > 200 && !/marks|left\b|leaving/.test(body)); assert.doesNotMatch(read('server.mjs') + read('src/gods.mjs'), /gods\.marks|marks\.mjs/);
  assert.match(read('src/game/view.js'), /afoot: \(\) => K\.body\.grounded && !K\.body\.flying && !K\.body\.swim/, 'nothing is left in the air or in the water');
  assert.ok(read('src/brain.js').includes(`'${MARKS_KEY}'`)); assert.doesNotMatch(read('src/game/city/left.js') + read('src/game/city/marks.mjs'), /fetch\(|beacon/i); assert.match(s, /import\('\.\/left\.js'\)/, 'the things are fetched only when there is one');
});
console.log(`marks: ${n} checks passed`);
