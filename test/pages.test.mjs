// THE PAGES AND DOCUMENTS A CODER MAKES (src/code/pages.js; y3k-code/threads.mjs readPicture, workspace.picture, y3kode
// 0.3.84). Run:  node test/pages.test.mjs
//
//   What was made is listed newest first; a page is shown shut in (its frame, its own policy, and a copy with nothing in it
//   that acts or points outward); its own sheets and pictures are its folder's and no other's; a picture is told by its bytes.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installDom } from './fakes/mini-dom.mjs';
import { appShellCsp } from '../security.mjs';
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const { h } = await import('../src/code/dom.js');
const { madeIn, placeOf, besideIt, kindOf, shutIn, shutFrame, createPages, LOCK, FIRST } = await import('../src/code/pages.js');
const { readPicture } = await import('../y3k-code/threads.mjs');
const tick = (ms = 15) => new Promise((r) => setTimeout(r, ms));
const base = mkdtempSync(join(tmpdir(), 'y3k-pages-'));
const wrote = (path, more = {}) => ({ kind: 'tool', tkind: 'write', status: 'ok', input: { file_path: path }, diff: [{ path }], ...more });
// a page as a parser would hand it over: made by hand, since node has none
const el = (tag, at = {}, ...kids) => { const e = h(tag, null, ...kids); for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
const paged = (head, body) => { const hd = el('head', {}, ...head), all = el('html', {}, hd, el('body', {}, ...body)); return { head: hd, documentElement: all, createElement: (t) => el(t), querySelectorAll: () => { const out = []; const walk = (n) => { for (const c of n.childNodes) if (c.nodeType === 1) { out.push(c); walk(c); } }; walk(all); return out; } }; };
// (node has no browser's functions to take: the made page's own, by the same names)
const own = { all: (d, q) => d.querySelectorAll(q), make: (d, t) => el(t), root: (d) => d.documentElement, written: () => '<html>the page</html>', tag: (e) => e.localName, names: (e) => [...e.attributes].map((a) => a.name), get: (e, k) => e.getAttribute(k), set: (e, k, v) => e.setAttribute(k, v), cut: (e, k) => e.removeAttribute(k), remove: (e) => e.remove(), swap: (e, n) => e.replaceWith(n), text: (e) => e.textContent, say: (e, t) => { e.textContent = t; } };
const shut = async (head, body, files = {}, asked = []) => {
  const doc = paged(head, body), r = await shutIn('', 'site/index.html', { own, parse: () => doc, read: async (p) => { asked.push(p); return files[p] ?? null; }, picture: async (p) => { asked.push(p); return files[p] ?? null; } }).catch((e) => { throw e; });
  return { ...r, doc, at: (t) => doc.querySelectorAll('*').filter((e) => e.localName === t) };
};

try {
  await ok('what was made, newest first: once each, by an edit that was done, in a folder of the conversation', () => {
    const s = { cwd: '/w/shop', folders: ['/w/api'], items: [wrote('/w/shop/a.html'), wrote('/w/shop/notes.md'), { kind: 'tool', tkind: 'task', children: [wrote('/w/api/docs/x.svg')] }, wrote('/w/shop/a.html'), wrote('/w/shop/no.html', { status: 'denied' }), wrote('/w/shop/run.js'), wrote('/etc/else.html'), wrote('/w/shopping/b.html')] };
    assert.deepEqual(madeIn(s).map((x) => [x.cwd, x.path, x.kind, x.n]), [['/w/shop', 'a.html', 'page', 2], ['/w/api', 'docs/x.svg', 'drawing', 1], ['/w/shop', 'notes.md', 'doc', 1]]);
    assert.deepEqual(placeOf('sub/c.htm', s), { cwd: '/w/shop', path: 'sub/c.htm' }); assert.equal(kindOf('x.PNG'), 'picture'); assert.equal(kindOf('html'), null);
  });
  await ok('an address in a page: a file of its folder, or nothing', () => {
    for (const [ref, to] of [['css/a.css?v=2', 'site/css/a.css'], ['../logo.png', 'logo.png'], ['/logo.png', 'logo.png'], ['../../x', null], ['..%2f..%2fx', null], ['//evil.test/a', null], ['https://evil.test/a', null], ['file:///etc/passwd', null], ['javascript:x', null], ['a\\b', null], ['', null], ['%', null]]) assert.equal(besideIt('site/index.html', ref), to, ref);
  });
  await ok('what acts or points outward is taken out, and its own policy comes first', async () => {
    const r = await shut([el('meta', { 'http-equiv': 'refresh', content: '0;url=http://127.0.0.1:47821/' }), el('link', { rel: 'preconnect', href: 'https://evil.test' }), el('link', { rel: 'stylesheet', href: 'https://evil.test/a.css' }), el('base', { href: 'https://evil.test/' }), el('script', {}, 'x')],
      [el('a', { href: 'https://evil.test/go', ping: 'https://evil.test/p' }, 'go'), el('img', { src: 'https://evil.test/a.png', srcset: 'https://evil.test/b.png 2x', onerror: 'x()' }), el('iframe', { src: '/' }), el('object', { data: '/' }), el('form', { action: '/api' }), el('video', { poster: 'https://evil.test/p.png' }), el('set', { attributeName: 'href', to: 'https://evil.test' }), el('template'), el('div', { style: 'background:url(https://evil.test/c.png)' })]);
    assert.deepEqual(['script', 'base', 'link', 'iframe', 'object', 'set', 'template'].flatMap(r.at), []);
    assert.equal(r.at('meta').length, 0); assert.equal(r.html, FIRST + '<html>the page</html>');
    for (const e of r.doc.querySelectorAll('*')) for (const { name, value } of [...e.attributes]) assert.ok(name === 'title' || !/evil|47821/.test(value), `${e.localName} ${name}=${value}`);
    assert.equal(r.at('a')[0].getAttribute('title'), 'https://evil.test/go'); assert.equal(r.scripts, 2); assert.ok(r.out >= 4);
  });
  await ok('its own sheet and pictures are written in; a sheet cannot end its own element', async () => {
    const asked = [], pic = 'data:image/png;base64,AAAA';
    const r = await shut([el('link', { rel: 'stylesheet', href: 'css/a.css' }), el('style', {}, '@import "https://evil.test/i.css"; b{background:url(../logo.png)}')], [el('img', { src: '../logo.png' }), el('img', { src: 'gone.png' })],
      { 'site/css/a.css': 'i{background:url("p.png")}</style><link rel=preconnect href=//evil.test>', 'site/css/p.png': pic, 'logo.png': pic }, asked);
    const css = r.at('style').map((x) => x.textContent);
    assert.ok(css.some((t) => t.includes(`i{background:url("${pic}")}`))); assert.ok(css.some((t) => t.includes(`b{background:url("${pic}")}`))); assert.ok(css.every((t) => !/<\/style|@import|evil\.test\/i/i.test(t) || /@gone-import/.test(t)));
    assert.equal(r.at('img')[0].getAttribute('src'), pic); assert.ok(!r.at('img')[1].getAttribute('src')); assert.equal(asked.filter((p) => p === 'logo.png').length, 1, 'each read once');
  });
  await ok('nothing in a page stands in for its policy, and no spelling of an address gets by', async () => {
    assert.ok(FIRST.startsWith(`<!doctype html><meta http-equiv="Content-Security-Policy" content="${LOCK}">`));
    const r = await shut([el('style', {}, 'body{background:\\75rl(https://evil.test/1)} p{background:image-set("https://evil.test/2" 1x)} i{background:u\\72 l("https://evil.test/3")} @\\69mport "https://evil.test/4"; b{background:-webkit-image-set(url(https://evil.test/5) 1x)} u{fill:url(#own)} s{background:url(https://evil.test/6')], [el('img', { name: 'head' }), el('form', { name: 'documentElement' }), el('rect', { fill: 'url(https://evil.test/7#a)', mask: 'url(#own)' })]);
    assert.ok(r.html.startsWith(FIRST)); const css = r.at('style')[0].textContent;
    assert.doesNotMatch(css, /url\((?!"(#|data:))|\\|(^|[^-])image-set|@import/i); assert.match(css, /u\{fill:url\("#own"\)\}/); assert.match(css, /gone\("https:\/\/evil\.test\/2"/);
    assert.equal(r.at('rect')[0].getAttribute('fill'), 'none'); assert.equal(r.at('rect')[0].getAttribute('mask'), 'url("#own")');
    // the page is read through the browser's own functions alone: each name of a document or an element it uses is in ownDom
    const src = (await import('node:fs')).readFileSync(new URL('../src/code/pages.js', import.meta.url), 'utf8'), body = src.slice(src.indexOf('export async function shutIn('), src.indexOf('// The frame it is shown in.'));
    assert.doesNotMatch(body.replace(/\/\/.*$/gm, ''), /\b(doc|el|st)\./);
  });
  await ok('the frame: no leave given, no address, its words last; the site frames nothing it did not', () => {
    const f = shutFrame('<p>x', 'x.html'); assert.equal(f.getAttribute('sandbox'), ''); assert.equal(f.getAttribute('allow'), ''); assert.equal(f.getAttribute('src'), null); assert.equal(f.getAttribute('srcdoc'), '<p>x');
    assert.match(LOCK, /^default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'$/);
    assert.equal(appShellCsp([]).split('; ').find((x) => x.startsWith('frame-src')), "frame-src 'self' https://4irden.com y3k:");
  });
  await ok('the panel: the newest is shown, one chosen is held to, a change is drawn again', async () => {
    const body = h('div'), asked = [], went = []; const s = { sid: 's', cwd: '/w/shop', items: [wrote('/w/shop/a.md')] };
    const p = createPages({ up: () => true, body: () => body, say() {}, session: () => s, version: () => '9.9.9', least: () => true, words: (...a) => went.push(a), ask() {}, cmd: async (m) => { asked.push(m.path); return { ok: true, text: `# About ${m.path}` }; } });
    p.show(); await tick(); assert.match(body.textContent, /About a\.md/);
    s.items.push(wrote('/w/shop/b.md')); p.draw(); await tick(); assert.match(body.textContent, /About b\.md/);
    p.open({ cwd: '/w/shop', path: 'a.md' }); await tick(); assert.match(body.textContent, /About a\.md/);
    s.items.push(wrote('/w/shop/c.md')); p.draw(); await tick(); assert.match(body.textContent, /About a\.md/, 'not taken from under the reader');
    const n = asked.length; s.items.push(wrote('/w/shop/a.md')); p.draw(); await tick(320); assert.equal(asked.length, n + 1);
    body.querySelectorAll('button').find((b) => b.textContent === 'its words').dispatch('click', { stopPropagation() {} }); assert.deepEqual(went, [['/w/shop', 'a.md']]);
    s.sid = 't'; s.items = []; p.draw(); await tick(); assert.match(body.textContent, /When a page, a document/);
  });
  await ok('a picture of the folder: by its bytes, inside it, through no link', async () => {
    const root = join(base, 'f'); mkdirSync(root); const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(40)]);
    writeFileSync(join(root, 'a.png'), png); writeFileSync(join(root, 'words.png'), 'these are words and no picture'); writeFileSync(join(base, 'out.png'), png); symlinkSync(join(base, 'out.png'), join(root, 'l.png'));
    const real = (await import('node:fs')).realpathSync(root), r = await readPicture(real, 'a.png'); assert.equal(r.type, 'image/png'); assert.equal(Buffer.from(r.data, 'base64').length, png.length);
    for (const p of ['words.png', '../out.png', 'l.png', 'none.png', '.', '']) assert.match((await readPicture(real, p)).error, /not a picture in this folder/, p);
  });
} finally { rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
