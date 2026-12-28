// THE CHAT, AT REST, IN THE WORLD (src/world-bar.js; asked for 28 Dec 2026). Run:  node test/world-bar.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catchOf, held, rubber, springStep, WAY, DRAWER } from '../src/world-bar.js';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), css = read('styles.css'), html = read('index.html'), main = read('src/main.js');
let n = 0; const ok = (name, fn) => { fn(); n += 1; console.log('  ✓ ' + name); };
console.log('the chat at rest in the world:');

ok('a drawer follows the hand between its stops, and gives less and less past them', () => {
  assert.equal(held(0, 0.4), 0.4); assert.equal(held(1, -0.25), 0.75);
  const a = held(1, 0.5) - 1, b = held(1, 5) - 1; assert.ok(a > 0 && b > a && b < 0.3, `${a} ${b}`);
  assert.ok(held(0, -1) < 0 && held(0, -100) > -0.3); assert.equal(rubber(0), 0);
});
ok('let go, it takes the nearest stop, or the next if the hand was still going', () => {
  assert.equal(catchOf(0.7, 0, 0), 1); assert.equal(catchOf(0.3, 0, 0), 0);
  assert.equal(catchOf(0.3, 0.02, 0), 1); assert.equal(catchOf(0.8, -0.02, 1), 0); assert.equal(catchOf(0.3, 0.001, 0), 0);
});
ok('the spring arrives, once and softly, within half a second', () => {
  let x = 0, v = 0, top = 0, t = 0; while (t < 0.5) { [x, v] = springStep(x, v, 1, 1 / 60); top = Math.max(top, x); t += 1 / 60; }
  assert.ok(Math.abs(x - 1) < 0.02, `${x}`); assert.ok(top < 1.1, `${top}`);
});
ok('the four arrows, and what each draws out', () => {
  assert.deepEqual(Object.keys(WAY).sort(), ['b', 'l', 'r', 't']);
  for (const s of Object.keys(WAY)) assert.ok(html.includes(`id="chat-grip-${s}"`), `no arrow ${s}`);
  for (const [id, k, x, y] of [['#chat-camera', 'l', -1, 0], ['#chat-voice', 'r', 1, 0], ['.chat-roam', 't', 0, -1], ['#chat-air', 'b', 0, 1]])
    assert.ok(css.includes(`body.in-world #chat ${id} { --wb-k: var(--wb-${k}, 0); --wb-x: ${x}; --wb-y: ${y};`), id);
  assert.ok(css.includes(`--wb-d: ${DRAWER}px`), 'the hand and the picture disagree how far a drawer goes');
});
ok('at rest, what can hear or see its person still says so', () => {
  assert.match(css, /#chat\.wb-on-l \.chat-line::before, #chat\.wb-on-r \.chat-line::after \{ opacity: 1; animation: rec-blink/);
  assert.match(main, /s === 'l' \? \$\('chat-camera'\)/); assert.match(main, /s === 'r' \? \$\('chat-voice'\)/);
});
ok('it is the same chat, reached by the Tab key: the box is never display none or hidden there', () => {
  const at = css.indexOf("THE WORLD'S BAR (src/world-bar.js"), part = css.slice(css.indexOf('/* the box, which grows out of the line */', at), css.indexOf('/* its four marks', at));
  assert.ok(at > 0 && part.length > 100); assert.doesNotMatch(part, /display: none|visibility: hidden/);
});
console.log(`world-bar: ${n} passed`);
