// Whoever has just greeted somebody answers first (src/greeter.mjs), in all four of the old cities.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SECS, createGreeter } from '../src/greeter.mjs';

const at = { zhong: 15, ji: 1, geru: 9 }, make = () => createGreeter({ far: (id) => at[id] ?? 99, name: (id) => id.toUpperCase() }), ji = { id: 'ji', name: 'Ji', d: 1 }, met = { type: 'line', id: 'zhong', of: 'met' };

test('the bells greet from fifteen metres, footprints are at one\'s feet: the bells answer, for a few seconds', () => {
  const g = make(); assert.equal(g.first(ji, 1), ji); g.heard(met, 5); assert.deepEqual(g.first(ji, 6), { id: 'zhong', name: 'ZHONG', d: 15 }); assert.equal(g.first(null, 7).id, 'zhong'); assert.equal(g.first(ji, 5 + SECS + 0.1), ji); assert.equal(g.first(ji, 7), ji);
});
test('it holds while they speak, however long, and a little after', () => {
  const g = make(); g.heard(met, 0); for (let t = 0; t < 60; t++) assert.equal(g.first(ji, t, 'zhong').id, 'zhong'); assert.equal(g.first(ji, 62).id, 'zhong'); assert.equal(g.first(ji, 64), ji);
});
test('it takes nobody away from whom they already speak with, nor from who carries them, nor from whoever they strike, nor over a great distance', () => {
  let g = make(); g.heard(met, 0); assert.equal(g.first(ji, 1, 'ji'), ji); const on = { id: 'geru', name: 'Geru', d: 0 }; assert.equal(g.first(on, 1), on);
  g.heard({ type: 'struck', id: 'ji' }, 2); assert.equal(g.first(ji, 2), ji); g = make(); g.heard({ type: 'line', id: 'mu', of: 'met' }, 0); assert.equal(g.first(ji, 1), ji); g = make(); g.heard({ type: 'line', id: 'zhong', of: 'bell' }, 0); assert.equal(g.first(ji, 1), ji);
});
test('the page asks it', () => { const s = readFileSync(new URL('../src/game/city/speak.js', import.meta.url), 'utf8'); assert.match(s, /greeter\.heard\(e, clock\)/); assert.match(s, /greeter\.first\(gods\.near\(\)/); });
