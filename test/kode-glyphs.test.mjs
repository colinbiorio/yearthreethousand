// KODE'S GLYPHS, EACH POURED IN UNIMAT (src/code/render/unimat.js, code-view.js pourIn). Run:  node test/kode-glyphs.test.mjs
//
//   Every glyph the room names has a drawing and a recipe: one without would stand plain among the poured.
//   A place says its own size; on the house's white button the metal is dark, or it is not seen.
//   A glyph that leaves the page is let go, and is poured again when it comes back: never a bare place.
//   A chip made anew when its words change keeps the glyph it had.
import assert from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { installDom } from './fakes/mini-dom.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
const U = await import('../src/code/render/unimat.js');
const { h, ICONS } = await import('../src/code/dom.js');

console.log('kode\'s glyphs in unimat:');
await ok('every glyph the room names has a drawing of its own and a recipe to be poured by', () => {
  const src = readdirSync(new URL('../src/code/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => read('src/code/' + f)).join('\n');
  const named = new Set([...src.matchAll(/\b(?:glyph|chipGlyph)\('([a-z]+)'/gi)].map((m) => m[1]));
  const panels = read('src/code/code-view.js').match(/const PANELS = \[.*\n([\s\S]*?)\n  \];/)[1];
  for (const m of panels.matchAll(/^    \['[a-z]+', '[^']+', '([a-z]+)'/gm)) named.add(m[1]);
  assert.ok(named.size > 28, [...named].join());
  for (const name of named) {
    const g = U.glyph(name), d = g.querySelector('path')?.getAttribute('d');
    assert.match(String(d), /^M/, name + ' has no drawing');
    assert.ok(U.POUR[name], name + ' has no recipe'); assert.equal(g.dataset.pour, name);
    const cfg = U.recipeFor(g); assert.equal(cfg.svgEl, g.querySelector('svg')); assert.ok(cfg.size >= 20, name);
  }
  assert.ok(ICONS.close && U.glyph('close').querySelector('path').getAttribute('d') === ICONS.close, 'one the room draws in line is the same drawing');
  // the standing buttons: the shelf, a panel's head and its body's own, the top box's chips, the way to the newest line, the finder
  assert.doesNotMatch(read('src/code/deck.js'), /\bicon\(/); assert.doesNotMatch(read('src/code/panels.js'), /btn\('dk-btn'[^)]*icon\(/);
  assert.match(read('src/code/finder.js'), /h\('div\.fd-top', glyph\('find', 22\)/);
});
await ok('a place says its size; on the white button the metal is dark, and a colour of its own comes first', () => {
  assert.equal(U.recipeFor(U.glyph('loop')).size, 28); assert.equal(U.recipeFor(U.glyph('loop', 20)).size, 20);
  const g = U.glyph('folder'), white = h('button.btn.btn-allow', g), dark = U.recipeFor(g).tint;
  assert.ok(white && dark.length === 3 && Math.max(...dark) < 0.5, String(dark));
  g.dataset.tint = '1,0.7,0.4'; assert.deepEqual(U.recipeFor(g).tint, [1, 0.7, 0.4]);
  assert.equal(U.recipeFor(U.glyph('folder')).tint, undefined, 'elsewhere it is the metal itself');
});

{
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => frames.push(fn); globalThis.cancelAnimationFrame = () => {};
  const settle = async (n = 8) => { for (let k = 0; k < n; k++) { for (const f of frames.splice(0)) f(0); await new Promise((r) => setTimeout(r, 0)); } };
  const poured = [];   // every pour asked for: { g, cfg, gone }
  globalThis.window = {
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    y3kCode: { cmd: async () => ({ ok: true }), onEvent: () => () => {}, since: async () => [] },
    Y3K: { liquid: { pour: (g, cfg) => { const p = { g, cfg, gone: false }; poured.push(p); return { destroy() { p.gone = true; }, setTint() {}, setSize() {} }; } } },
  };
  const proto = Object.getPrototypeOf(document.createElement('div')), one = proto.matches;
  proto.matches = function (sel) { return sel.split(',').some((s) => one.call(this, s)); };
  // (the stand-in page knows no :not(); pourIn asks for one thing by it)
  const all = proto.querySelectorAll;
  proto.querySelectorAll = function (sel) { return sel === '[data-pour]:not(.mercury)' ? [...all.call(this, '[data-pour]')].filter((g) => !g.classList.contains('mercury')) : all.call(this, sel); };
  document.body.classList.add('in-code', 'merc-sdf');
  const { createCodeView } = await import('../src/code/code-view.js');
  const cv = createCodeView({ toast() {}, link: { companion: () => ({ name: 'Orion' }), talk: () => {} } });
  const $ = (sel) => document.body.children.filter((c) => c.classList.contains('code-root')).pop().querySelector(sel);
  const held = (g) => poured.filter((p) => p.g === g && !p.gone).length;
  cv.open(); await settle();
  cv._feed({ sid: 'g1', type: 'session.started', provider: 'claude', cwd: '/tmp/tides', mode: 'ask' }); await settle();

  await ok('the top box\'s chips and the toolbar are poured, each once', () => {
    for (const sel of ['.cv-folder', '.cv-bar .cv-glyphbtn']) { const g = $(sel).querySelector('.cv-g'); assert.ok(g.classList.contains('mercury'), sel); assert.equal(held(g), 1, sel); }
  });
  await ok('a chip made anew keeps the glyph it had: not drawn plain again, nor poured twice', async () => {
    const was = $('.cv-folder'), g = was.querySelector('.cv-g'), n = poured.length;
    cv._feed({ sid: 'g1', type: 'git.status', branch: 'moon', files: [{ path: 'a.mjs', status: 'M' }] }); await settle();
    assert.notEqual($('.cv-folder'), was, 'the chip was not made anew: this proves nothing');
    assert.equal($('.cv-folder').querySelector('.cv-g'), g); assert.equal(held(g), 1); assert.ok(poured.slice(n).every((p) => p.g !== g));
    assert.ok($('.cv-gitbtn').querySelector('.cv-g').classList.contains('mercury'), 'and the branch beside it has its own');
  });
  await ok('one that leaves the page is let go, and is poured again when it comes back', async () => {
    const g = $('.cv-bar .cv-glyphbtn').querySelector('.cv-g'), home = g.parentNode, draw = async (mode) => { cv._feed({ sid: 'g1', type: 'mode.changed', mode }); await settle(); };
    home.removeChild(g); await draw('ask');
    assert.equal(held(g), 0, 'let go'); assert.ok(!g.classList.contains('mercury'), 'with .mercury left on it the page hides its drawing, and nothing pours it: a bare place');
    home.appendChild(g); await draw('plan');
    assert.equal(held(g), 1); assert.ok(g.classList.contains('mercury'));
  });
  await ok('the room closed, not one is still held', async () => { cv.close(); await settle(); assert.equal(poured.filter((p) => !p.gone).length, 0); });
}
console.log(`\n${passed} passed`);
process.exit(0);
