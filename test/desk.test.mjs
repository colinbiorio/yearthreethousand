// KODE'S DESK (src/code/deck.js, settle.js, solids.js, finder.js, panels.js, desk.css). Run:  node test/desk.test.mjs
//
// The panels around the conversation: several at once where there is room, one at a time where there is not.
//   What is remembered on the device is read with care; anything that is not a place is the panel's own first place.
//   A panel is one element for as long as the room is open: shut and opened again, what was written in it is there.
//   Pulled out, put back, folded, moved by keys; a window is never lost off the glass.
//   One key that finds: the order what is found comes in.
//   The turning solids: each a real solid, the same one for the same thing.
//   Words settle into the words they were given, always.
//   Nothing of it is fetched at the front door, and less motion stills it.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { installDom } from './fakes/mini-dom.mjs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
{ // the window, as far as the desk asks for it
  const on = {};
  globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener: (t, f) => { (on[t] ||= []).push(f); }, removeEventListener: (t, f) => { on[t] = (on[t] || []).filter((x) => x !== f); }, matchMedia: () => ({ matches: false }) };
  globalThis.innerWidth ||= 1200; globalThis.innerHeight ||= 800;
}
const { createDeck, readDeck, keepDeck, standTo, COL_MIN, COL_MAX } = await import('../src/code/deck.js');
const { rankOf, found } = await import('../src/code/finder.js');
const { createOrrery, seatOf, rgbOf } = await import('../src/code/orrery.js');
const { lightEnd } = await import('../src/code/render/markdown.js');
const { SHAPES, KINDS, kindFor, linesOf, shapeOf, chrome } = await import('../src/code/solids.js');
const { partWay } = await import('../src/code/settle.js');
const { titleOf, groupOf } = await import('../src/code/panels.js');
const { h } = await import('../src/code/dom.js');

const kindsOf = (log) => Object.fromEntries([['a', 'left', true], ['b', 'left', true], ['c', 'right', false]].map(([id, side, first], i) => [id, { title: id.toUpperCase(), side, first, at: i * 10, show: (b) => { log.push('show ' + id); if (!b.firstChild) b.append(h('p', 'in ' + id)); }, hide: () => log.push('hide ' + id) }]));
function desk({ wide = true, kept = null } = {}) {
  const log = [], root = h('div'), main = h('div'); root.append(main); document.body.appendChild(root);
  const box = { text: kept }, st = { wide };
  const deck = createDeck({ root, main, kinds: kindsOf(log), wide: () => st.wide, less: () => true, store: { get: () => box.text, set: (v) => { box.text = v; } } });
  deck.fit();
  return { deck, log, root, main, box, st };
}

console.log('the desk:');
await ok('what is kept is read with care', () => {
  const k = kindsOf([]);
  for (const t of [null, '', 'not json', '[]', '{"v":2}', '{"v":1,"p":7}', '{"v":1,"p":{"a":{"s":"up","x":"far","g":-4}},"l":9999}']) {
    const d = readDeck(t, k);
    assert.equal(d.p.a.side, 'left', String(t)); assert.ok(Number.isFinite(d.p.a.x)); assert.ok(d.p.a.grow > 0); assert.ok(d.left >= COL_MIN && d.left <= COL_MAX);
  }
  const d = readDeck(null, k); d.p.c.open = true; d.p.c.side = 'float'; d.p.c.x = 300; d.p.a.fold = true; d.desk = false; d.left = 333;
  assert.deepEqual(readDeck(keepDeck(d), k), d, 'and comes back as it was');
});
await ok('with room: the first ones stand open, several at once, and each opens and shuts alone', () => {
  const { deck, log, root } = desk();
  assert.ok(deck.desk); assert.deepEqual(deck.shown(), ['a', 'b']); assert.deepEqual(log, ['show a', 'show b']);
  deck.open('c'); assert.deepEqual(deck.shown(), ['a', 'b', 'c']);
  const p = deck.body('a').firstChild; p.textContent = 'half written';
  deck.close('a'); assert.deepEqual(deck.shown(), ['b', 'c']); assert.equal(log.at(-1), 'hide a');
  deck.toggle('a'); assert.equal(deck.body('a').firstChild, p, 'the same element, with what was in it');
  assert.equal(root.querySelectorAll('.dk-panel').length, 3);
  deck.destroy(); assert.ok(!document.body.classList.contains('kode-desk'));
});
await ok('without room: one at a time, and nothing of the desk is lost for when there is', () => {
  const { deck, st, log } = desk({ wide: false });
  assert.ok(!deck.desk); assert.deepEqual(deck.shown(), []); assert.deepEqual(log, []);
  deck.open('a'); deck.open('c'); assert.deepEqual(deck.shown(), ['c']); assert.deepEqual(log, ['show a', 'hide a', 'show c']);
  st.wide = true; deck.fit(); assert.deepEqual(deck.shown(), ['a', 'b'], 'as it was left, not what was over the edge');
  deck.setDesk(false); assert.ok(!deck.desk && !deck.wants); deck.destroy();
});
await ok('pulled out, moved by keys, put back; and it is all there the next time', () => {
  const { deck, root, box } = desk();
  deck.float('b');
  const el = root.querySelectorAll('.dk-panel').find((x) => x.classList.contains('p-b'));
  assert.ok(el.classList.contains('floating')); assert.ok(el.parentNode.classList.contains('dk-layer'));
  const head = el.querySelector('.dk-head'), at = el.style.transform, key = (k, more = {}) => head.dispatch('keydown', { key: k, stopPropagation() {}, ...more });
  key('ArrowRight'); assert.notEqual(el.style.transform, at);
  for (let i = 0; i < 400; i++) key('ArrowRight');
  assert.ok(Number(/translate3d\((-?\d+)px/.exec(el.style.transform)[1]) < (globalThis.window.innerWidth || 1200), 'its head stays where it can be taken');
  deck.setFold('a', true); deck.flush();
  const again = desk({ kept: box.text });
  assert.ok(again.root.querySelectorAll('.dk-panel').find((x) => x.classList.contains('p-b')).classList.contains('floating'));
  assert.ok(again.root.querySelectorAll('.dk-panel').find((x) => x.classList.contains('p-a')).classList.contains('folded'));
  again.deck.float('b'); assert.ok(!again.root.querySelectorAll('.dk-panel').find((x) => x.classList.contains('p-b')).classList.contains('floating'));
  deck.destroy(); again.deck.destroy();
});
await ok('one key: what starts with it, then a word that does, then anywhere, then its letters', () => {
  const at = (t, q) => rankOf(t, q);
  assert.deepEqual([at('files', 'files'), at('files', 'fi'), at('find a file', 'file'), at('profile', 'file'), at('agents', 'ats'), at('jobs', 'zz'), at('x', '')], [0, 1, 2, 3, 4, -1, 5]);
  const items = [{ label: 'Profile' }, { label: 'Mode: plan', words: 'files' }, { label: 'Files' }];
  assert.deepEqual(found(items, 'file').map((x) => x.label), ['Files', 'Profile', 'Mode: plan']); assert.equal(found(items, 'q').length, 0);
});
await ok('the solids: every edge joins two of its points, and the same thing has the same one', () => {
  for (const k of KINDS) {
    assert.ok(SHAPES[k]);
    const l = linesOf(k, 0.7, 0.4, 60); assert.ok(l.length >= 6 && l.length < 200, k);
    for (const seg of l) for (const v of seg) assert.ok(Number.isFinite(v), k);
    for (const [x1, y1, x2, y2] of l) for (const v of [x1, y1, x2, y2]) assert.ok(v >= 0 && v <= 60, `${k} leaves its glass: ${v}`);
  }
  assert.equal(kindFor('abc'), kindFor('abc')); assert.ok(new Set(Array.from({ length: 60 }, (_, i) => kindFor('t' + i))).size >= Math.min(4, KINDS.length));
});
await ok('the solids are filled: every flat body is closed by its faces, and metal is bright above and dark at its horizon', () => {
  for (const [k, n] of Object.entries({ cube: 6, octa: 8, icosa: 20, tetra: 4, star: 24, crystal: 10, knot: 0, rings: 0 })) {
    const { v, f } = shapeOf(k); assert.equal(f.length, n, k);
    // (closed: every side of a face is the side of one other)
    const sides = new Map(); for (const face of f) face.forEach((a, i) => { const b = face[(i + 1) % face.length], s = [Math.min(a, b), Math.max(a, b)].join(); sides.set(s, (sides.get(s) || 0) + 1); });
    assert.ok([...sides.values()].every((x) => x === 2), k + ' is open'); assert.ok(f.flat().every((i) => v[i]), k);
  }
  assert.ok(chrome(-0.9) > 0.9 && chrome(0.1) < 0.2 && chrome(0.9) > chrome(0.1));
});
await ok('a window let go of near an edge stands to it, or in line with another; far from everything it stays', () => {
  const box = { left: 100, top: 50, right: 1300, bottom: 750 }, w = { x: 300, y: 300, w: 300, h: 200 };
  assert.deepEqual(standTo({ x: 118, y: 545, w: 300 }, 200, [], box), { x: 110, y: 540 });
  assert.deepEqual(standTo({ x: 604, y: 309, w: 260 }, 200, [w], box), { x: 610, y: 300 }, 'beside it, a gap away, their heads in line');
  assert.deepEqual(standTo({ x: 700, y: 400, w: 260 }, 200, [w], box), { x: 700, y: 400 });
});
await ok('the orrery: a job on an orbit of its own, one that ends well falls in, one that fails goes out, and all of it still for who asked', () => {
  const solids = (still) => ({ stage: (_el, step) => ({ go() { step(0); } }), still: () => still, dpr: () => 1 });
  const run = (...ids) => ids.map((id) => ({ id, name: id }));
  const o = createOrrery({ solids: solids(false) });
  o.say({ run: run('a', 'b', 'c'), on: true, todo: ['done', 'on', 'to'] });
  assert.deepEqual([...o.bodies.values()].map((b) => b.n), [0, 1, 2]);
  o.say({ run: run('c'), ended: new Map([['a', 'done'], ['b', 'off']]) });
  assert.deepEqual([...o.bodies.values()].map((b) => b.state), ['fall', 'out', 'run']);
  o.say({ run: run('d'), fresh: true }); assert.deepEqual([...o.bodies.keys()], ['d'], 'another conversation has its own sky');
  const s = createOrrery({ solids: solids(true) }); s.say({ run: run('a') }); s.say({ run: [], ended: new Map([['a', 'done']]) }); assert.equal(s.bodies.size, 0, 'nothing falls under less motion');
  for (let n = 0; n <= 5; n++) for (let a = 0; a < 6.3; a += 0.3) for (const l of [-1, 0, 1]) { const p = seatOf(n, a, 280, 120, l, l); assert.ok(p.x > 0 && p.x < 280 && p.y >= 4 && p.y <= 116 && p.z >= 0 && p.z <= 1); }
  assert.deepEqual(rgbOf('#ff8000'), [255, 128, 0]); assert.deepEqual(rgbOf('nonsense'), [190, 210, 255]);
});
await ok('new words are lit where they stand, and not a letter is lost or moved', () => {
  const li = h('p', 'It was ', h('b', 'very'), ' dark'), was = li.textContent;
  lightEnd([li], [[4, 0], [7, 900]], 1000);
  const lit = li.querySelectorAll('.nw'); assert.equal(li.textContent, was); assert.equal(lit.map((x) => x.textContent).sort().join('|'), ' dark|ry', 'what came half a second ago has cooled');
  assert.ok(lit.every((x) => /animation-delay:-100ms/.test(x.getAttribute('style'))));
});
await ok('words settle into the words they were given', () => {
  assert.equal(partWay('Needs you', 1, 3), 'Needs you'); assert.equal(partWay('Needs you', 0.4, 3).length, 'Needs you'.length); assert.equal(partWay('', 0.5), '');
});
await ok('a thread\'s name from its brief, and where it stands', () => {
  assert.equal(titleOf('Mend the door\nand more'), 'Mend the door'); assert.equal(titleOf('  '), 'A piece of work');
  const t = titleOf('make the watering list work on a phone and check that it does so in a browser'); assert.ok(t.length <= 58 && t.endsWith('…') && !/ …$/.test(t), t);
  assert.deepEqual([groupOf({ busy: true }, null), groupOf({}, { state: 'idle', agents: new Map([['a', { status: 'running' }]]) }), groupOf({ done: true, busy: true }, null)], ['run', 'run', 'done'], 'a job of its own still going: not at rest');
  assert.deepEqual([groupOf({ done: true }, { state: 'running' }), groupOf({}, { state: 'waiting', waiting: 1 }), groupOf({}, { state: 'running', waiting: 0 }), groupOf({}, null), groupOf({}, { state: 'ended', waiting: 1 })], ['done', 'ask', 'run', 'rest', 'rest']);
});
await ok('nothing of it at the front door; less motion stills it; the conversation is never a thread', () => {
  const view = read('src/code/code-view.js'), css = read('src/code/desk.css');
  assert.doesNotMatch(read('index.html') + read('src/main.js'), /desk\.css|code\/(deck|panels|finder|solids|orrery)\.js/);
  assert.match(view, /new URL\('\.\/desk\.css', import\.meta\.url\)/);
  assert.match(css, /:root\[data-still="yes"\] :is\(\.dk-panel/); assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /^\.dk-col > \* \{ pointer-events: auto; \}$/m, 'a panel takes a press in a narrow window too, where the page has no kode-desk');
  assert.doesNotMatch(css, /backdrop-filter: blur/, 'no live blur under a panel that moves');
  assert.match(view, /!x\.closing && !x\.hands && !x\.thread\); if \(l\.length\) S\.active/);
  assert.match(view, /!x\.live && !x\.aside && !x\.hands && !x\.thread/);
  assert.match(view, /&& !late && !e\.hands && !e\.thread\) S\.active = out\.sid;/);
});
console.log(`\n${passed} passed`);
process.exit(0);
