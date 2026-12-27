// Nobody is left waiting for a ground that never comes: each thing waited for has its time, and what is under way can be given up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { givenUp, orElse, outOfDate, within } from '../src/game/earth/patience.mjs';
import { deedIn } from '../src/game/thumbs.mjs';
let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓', name); }, never = () => new Promise(() => {}), read = (f) => readFileSync(new URL('../src/game/' + f, import.meta.url), 'utf8');
await ok('what never comes ends in an error, or in something else', async () => {
  await assert.rejects(within(never(), 20, 'the ground'), (e) => e.late && /the ground did not come/.test(e.message)); assert.equal(await within(Promise.resolve(3), 1000), 3);
  assert.equal(await orElse(never(), 10, 'plain'), 'plain'); assert.equal(await orElse(Promise.reject(new Error('x')), 1000), null); await assert.rejects(within(Promise.reject(new Error('its own')), 1000), /its own/);
});
await ok('a way under way can be given up, and what comes too late is put away', async () => {
  let land, asked; const spare = [], w = givenUp((on) => { asked = on; return new Promise((r) => { land = r; }); }, (x) => spare.push(x)); await Promise.resolve(); await Promise.resolve(); assert.equal(asked(), true);
  w.stop(); assert.equal(await w.done, null); assert.equal(asked(), false); land('late'); await new Promise((r) => setTimeout(r, 5)); assert.deepEqual(spare, ['late']);
  const v = givenUp(async () => 'there', (x) => spare.push(x)); assert.equal(await v.done, 'there'); assert.equal(spare.length, 1); await assert.rejects(givenUp(async () => { throw new Error('no'); }).done, /no/);
});
await ok('a page older than the site is told so, and only then', () => {
  assert.ok(outOfDate(new TypeError('Failed to fetch dynamically imported module: x'))); assert.ok(outOfDate(new SyntaxError('no such export'))); assert.ok(!outOfDate(new Error('the ground did not come')));
});
await ok('while the ground is lit a thumb has a way back up', () => { assert.deepEqual(deedIn({ lighting: true, busy: true }), { id: 'up', text: 'back up' }); assert.equal(deedIn({ busy: true }), null); });
await ok('no request on that way is without its time', () => {
  for (const f of ['earth/door.js', 'earth/ground.js']) for (const m of read(f).matchAll(/fetch\([^\n]{0,90}/g)) assert.match(m[0], /AbortSignal\.timeout/, f + ': ' + m[0]);
  for (const f of ['earth/door.js', 'worlds/door.js']) assert.doesNotMatch(read(f), /await (lit|note)\b/, f);
});
console.log(`patience: ${n} checks passed`);
