// the first flight of somebody with a keyboard and no AI: the next thing is told, one key does it, and the ground asked for is reached
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deedIn, thumbs, LOW } from '../src/game/thumbs.mjs';
let n = 0; const ok = (name, f) => { f(); n += 1; console.log('ok', name); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), view = read('src/game/view.js'), space = read('src/game/space/space.js');

ok('what the key does in a ship is what the button would do', () => {
  assert.equal(thumbs({ aboard: true, sky: true, high: 2 }).deed.text, 'up to space'); const up = thumbs({ aboard: true, sky: true, high: LOW + 1, under: 'the island' });
  assert.deepEqual([up.deed.text, up.off.id], ['down to the island', 'climb']);
  assert.match(view, /if \(K\.aboard && \(inp\.whirl \|\| inp\.dash\)\) \{ const T = offers\(\), d = inp\.whirl \? T\.deed : T\.off\?\.id === 'climb' \? T\.off : null;/);
  assert.match(view, /T = offers\(\);\s+const key = /);          // (the buttons ask the same)
});
ok('it is said first in the standing line, there and among the worlds', () => {
  assert.match(view, /return nextWords\(\) \+ \(input\.device === 'pad'/); assert.match(space, /\$\{next\}\$\{key\('forward'\)\} flies/);
  assert.equal(deedIn({ high: 50, stand: 100, by: 'the Moon', ground: true }).text, 'land on the Moon');
});
ok('among the worlds the key never stops a way or turns it: that has a key of its own', () => {
  const keyed = space.match(/const KEYED = \[([^\]]*)\]/)[1]; for (const id of ['stop', 'back', 'up']) assert.ok(!keyed.includes(`'${id}'`), id); for (const id of ['go', 'land', 'home', 'down']) assert.ok(keyed.includes(`'${id}'`), id);
});
ok('asked for the ground, it is set down on it; flown at it, or taken there by an AI, it is not', () => {
  assert.equal(space.match(/set: true, say|, set: true \}/g).length, 3);          // home, a world's ground, a ring somebody left
  assert.match(space, /let letDown = false/); assert.match(space, /\}\); letDown = false;/);
  assert.match(view, /if \(h\.set && !s && root[^;]*\) settle\(\);/); assert.match(view, /if \(h\.led\) ledTo\(h\.led\); else if \(h\.set\) settle\(\);/);
});
ok('a ship out of reach says what brings it', () => assert.match(view, /or \$\{actKey\('call_' \+ far\.kind\)\} brings it to you/));
console.log(`first flight: ${n} checks`);
