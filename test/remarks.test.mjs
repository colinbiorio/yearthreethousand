// REMARKS ON THE LINES OF A CHANGE (src/code/remarks.js; the rows are render/diff.js's). Run:  node test/remarks.test.mjs
//
//   A remark stands under the lines it is about, goes with the others on the person's press and no sooner, holds the words
//   of its lines, and is found again by them. They outlive a reload for the same account, and nobody else reads them.
import assert from 'node:assert';
import { installDom } from './fakes/mini-dom.mjs';
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
const winOn = {};
globalThis.window = Object.assign(globalThis.window || {}, { addEventListener: (t, f) => { winOn[t] = f; }, removeEventListener() {} });
const { h, clear } = await import('../src/code/dom.js');
const { renderDiff } = await import('../src/code/render/diff.js');
const { createRemarks, remarkWords, linesSaid, placeOf, REMARKS_KEY } = await import('../src/code/remarks.js');
const D = (lines, at = 10) => ({ path: 'src/cart.js', hunks: [{ oldStart: at, oldLines: 3, newStart: at, newLines: 4, lines }] });
const LINES = [' let sum = 0;', '-return sum;', '+const n = 1;', '+return sum * n;', ' }'];
const store = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
function room({ who = 'me', st = store(), went = true } = {}) {
  const r = { sent: [], went, st, box: h('div') };
  document.body.appendChild(r.box);
  r.rm = createRemarks({ who: () => who, name: () => 'Claude', store: st, send: async (w) => { r.sent.push(w); return r.went; } });
  r.draw = (lines = LINES, sid = 's1', at = 10) => {
    r.rm.begin(sid); clear(r.box);
    const rows = [], el = renderDiff(D(lines, at), { rows }); r.rows = rows; r.box.append(r.rm.dress(el, rows, { path: 'src/cart.js' }), r.rm.tray); r.rm.ready();
    r.body = el.querySelector('.df-body');
  };
  r.key = (key, o = {}) => r.body.dispatch('keydown', { key, preventDefault() {}, stopPropagation() {}, ...o });
  r.write = (t) => { const a = r.body.querySelector('textarea'); a.value = t; a.dispatch('input'); a.dispatch('keydown', { key: 'Enter', preventDefault() {}, stopPropagation() {} }); };
  r.press = (t) => r.box.querySelectorAll('button').find((b) => b.textContent.includes(t)).dispatch('click');
  return r;
}
const tick = () => new Promise((r) => setTimeout(r, 5));

console.log('remarks on a change:');
await ok('a line is called by its number as the file stands, or as it was where it was taken out', () => {
  const r = room(); r.draw();
  assert.deepEqual(r.rows.map((x) => [x.sign, x.line]), [[' ', 10], ['-', 11], ['+', 11], ['+', 12], [' ', 13]]);
  assert.equal(linesSaid(r.rows.slice(2, 4)), 'lines 11-12'); assert.equal(linesSaid(r.rows.slice(1, 2)), 'removed line 11'); assert.equal(linesSaid(r.rows.slice(1, 3)), 'line 11');
});
await ok('written by the keyboard under its lines; sent all together, once, and gone when they went', async () => {
  const r = room(); r.draw();
  r.key('ArrowDown'); r.key('ArrowDown'); r.key('ArrowDown'); r.key('ArrowDown', { shiftKey: true }); r.key('Enter'); r.write('why n?');
  assert.equal(r.rows[3].el.nextSibling.querySelector('.rm-said').textContent, 'why n?', 'not under its last line');
  r.key('ArrowUp'); r.key('Enter'); r.write('  ');
  assert.equal(r.rm.list.length, 1, 'an empty one was kept'); r.press('Cancel');
  assert.equal(r.sent.length, 0, 'sent before it was asked for');
  r.went = false; r.press('Send to Claude'); await tick(); assert.equal(r.rm.list.length, 1, 'lost though it did not go');
  r.went = true; r.press('Send to Claude'); await tick();
  assert.deepEqual([r.sent.length, r.rm.list.length, r.st.m.size], [2, 0, 0]);
  assert.equal(r.sent[1], 'A remark on the changes, by line:\n\n1. src/cart.js, lines 11-12\n> +const n = 1;\n> +return sum * n;\nwhy n?');
});
await ok('the mouse: over several numbers, and never by a press on the code itself', () => {
  const r = room(); r.draw();
  const down = (el) => r.body.dispatch('pointerdown', { target: el, button: 0, pointerType: 'mouse', preventDefault() {} });
  down(r.rows[0].el.querySelector('.df-code')); assert.ok(!r.body.querySelector('textarea'));
  down(r.rows[3].el.querySelector('.df-no')); r.body.dispatch('pointerover', { target: r.rows[2].el }); winOn.pointerup();
  r.write('both'); assert.equal(linesSaid(r.rm.list[0].rows), 'lines 11-12');
});
await ok('drawn anew: under the same words wherever they stand now, and said to be changed where they are gone', () => {
  const r = room(); r.draw(); r.key('ArrowDown'); r.key('ArrowDown'); r.key('ArrowDown'); r.key('Enter'); r.write('x');
  r.draw(['+// new', ...LINES], 's1', 40); assert.equal(placeOf(r.rm.list[0], r.rows), 3); assert.ok(r.rows[3].el.nextSibling.querySelector('.rm-said'));
  r.draw([' let sum = 0;', '+other']); assert.equal(r.box.querySelectorAll('.rm-lost').length, 1); assert.equal(r.rm.list.length, 1);
  r.draw(LINES, 's2'); assert.equal(r.rm.list.length, 0, 'another conversation has them');
});
await ok('over a reload for the same account; another account finds none and none are left', () => {
  const a = room(); a.draw(); a.key('ArrowDown'); a.key('Enter'); a.write('mine');
  const b = room({ st: a.st }); b.draw(); assert.equal(b.rm.list[0].text, 'mine');
  const c = room({ st: a.st, who: 'you' }); c.draw(); assert.equal(c.rm.list.length, 0); assert.ok(!a.st.m.has(REMARKS_KEY));
});
await ok('many lines are quoted in part, and a commit is named', () => {
  const rows = Array.from({ length: 20 }, (_, i) => ({ sign: '+', line: i + 1, text: 'l' + i }));
  const w = remarkWords([{ path: 'a', commit: 'abcdef0123456', rows, text: 't' }, { path: 'b', rows: rows.slice(0, 1), text: 'u' }]);
  assert.match(w, /^2 remarks on the changes/); assert.match(w, /1\. a, lines 1-20 \(in commit abcdef012\)/); assert.match(w, /> … 8 more\nt\n\n2\. b, line 1\n> \+l0\nu$/);
});
console.log(`\n${passed} passed`);
process.exit(0);
