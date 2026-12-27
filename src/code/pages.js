// THE PAGES AND DOCUMENTS A CODER MAKES, SEEN AS THEMSELVES (27 Dec 2026; test/pages.test.mjs). A page it had written was
// code to read here, and to see it one left for another window. The Pages panel lists what was made in the conversation on
// screen, newest first, draws the one in hand as it will look, and draws it again when it changes.
//
// A PAGE IS CODE NOBODY HAS READ YET, SO IT IS SHOWN SHUT IN, by four things that do not lean on one another:
//   - its frame is `sandbox=""`: an origin of its own, no scripts, no forms, no windows, nothing of this page in reach;
//   - it is written into the frame (srcdoc), so this site's own policy holds in it as well, and frame-src is as it was;
//   - the first words in it are a policy of its own (LOCK): styles written in it, pictures and letters written in it, and
//     nothing from anywhere, this site and this computer included;
//   - what could act or point outward is taken out of a copy first (shutIn), among it what a policy does not cover: a
//     link that only makes a connection ready, a refresh, a base, the address of a link a hand might press.
// NOTHING IN THE PAGE MAY STAND IN FOR WHAT SHUTS IT IN (27 Dec 2026, found by a second reader in Safari's engine). An
// element's name can take the place of a document's or a form's own property: <img name="head"> answered for doc.head, and
// the policy, put in there, was lost without a word. So the policy is text, ahead of everything the page says; and the copy
// is read and changed through the browser's own functions (own), never through a name the page could have taken.
// Its own stylesheets and pictures come from its folder by the engine, under the Files panel's rule, and are written in.
// A page that needs its scripts has to be served from the folder and opened by the Preview panel, in a window of its own.
// Nothing here leaves the computer: the engine reads the file, and this page draws it.
import { h, swap } from './dom.js';
import { markdown } from './render/markdown.js';
import { foldersOf, kindOf } from './panels.js';
export { kindOf };

const btn = (cls, title, kids, fn) => { const b = h('button.' + cls, { type: 'button', title }, kids); b.addEventListener('click', () => fn(b)); return b; };
export const PICTURE_ENGINE = '0.3.84', READ_ENGINE = '0.3.71';
export const LOCK = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'";
const VIEWS = { desk: { said: 'Desk', w: 1180 }, phone: { said: 'Phone', w: 390 } };
const MADE_MOST = 24, SHEETS_MOST = 12, PICS_MOST = 40, PIC_CHARS = 16 * 1024 * 1024;

// a path as the coder said it → the folder of the conversation it is in, and the rest; null when it is in none of them
export function placeOf(path, s) {
  const p = String(path || '').replace(/\\/g, '/');
  const inIt = foldersOf(s).map((f) => [f, f.replace(/\\/g, '/').replace(/\/$/, '')]).filter(([, f]) => p.startsWith(f + '/')).sort((a, b) => b[1].length - a[1].length)[0];
  if (inIt) return { cwd: inIt[0], path: p.slice(inIt[1].length + 1) };
  return !p || /^(\/|[a-z]:)/i.test(p) || !s?.cwd ? null : { cwd: s.cwd, path: p.replace(/^\.\//, '') };
}
// What was made or changed in it that can be seen, newest first: { cwd, path, kind, n } (n: which change of it this is)
export function madeIn(s) {
  const out = new Map();
  const walk = (items) => {
    for (const it of items || []) {
      if (it.children?.length) walk(it.children);
      if (it.kind !== 'tool' || (it.tkind !== 'edit' && it.tkind !== 'write') || it.status !== 'ok') continue;
      const paths = (it.diff || []).map((x) => x?.path).filter(Boolean);
      for (const said of new Set(paths.length ? paths : [it.input?.file_path || it.input?.path || it.preview?.path])) {
        const kind = kindOf(said), at = kind && placeOf(said, s); if (!at) continue;
        const k = at.cwd + '\n' + at.path, was = out.get(k); out.delete(k); out.set(k, { ...at, kind, n: (was?.n || 0) + 1 });
      }
    }
  };
  walk(s?.items);
  return [...out.values()].reverse().slice(0, MADE_MOST);
}

// an address written in a file → the file of the same folder it means, or null when it is anywhere else
export function besideIt(from, ref) {
  const r = String(ref || '').trim().replace(/[?#].*$/, '');
  if (!r || r.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(r) || r.includes('\\')) return null;
  let said; try { said = decodeURIComponent(r); } catch { return null; }
  const at = said.startsWith('/') ? [] : from.split('/').slice(0, -1);
  for (const part of said.split('/')) { if (part === '..') { if (!at.length) return null; at.pop(); } else if (part && part !== '.') at.push(part); }
  return at.length ? at.join('/') : null;
}
const isOut = (ref) => /^\s*(?:https?:)?\/\//i.test(String(ref || ''));
const URLS = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi;
// CSS may spell a letter by its number (\75rl is url). Letters, digits and hyphens are written out before anything is looked for.
const spelled = (css) => String(css).replace(/\\(?:([0-9a-f]{1,6})(?:\r\n|[ \t\r\n\f])?|([\s\S]))/gi, (m, n, c) => { const x = n ? String.fromCodePoint(Math.min(parseInt(n, 16), 0x10ffff)) : c; return /^[a-z0-9-]$/i.test(x) ? x : m; });
// What is left that could name a thing elsewhere, once each url() has been answered: made a word that means nothing, so that
// the line it is in is dropped. (url() left open to the end, image-set("…"), an import however it is written.)
const dulled = (css) => css.replace(/@(?=import|namespace|charset)/gi, '@gone-').replace(/(?:-webkit-|-moz-)?(?:image-set|cross-fade|image|src|element|paint)(?=\()/gi, 'gone')
  .replace(/url(?:-prefix)?\((?!"(?:data:(?:image|font)\/|#))/gi, 'gone(').replace(/<\/(?=style)/gi, '<\\/');   // (raw in its element: words in it must not end it)

const GONE = new Set(['script', 'base', 'meta', 'link', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'portal', 'fencedframe', 'template']);
const POINTS = new Set(['href', 'xlink:href', 'src', 'srcset', 'imagesrcset', 'data', 'action', 'formaction', 'ping', 'background', 'poster', 'manifest', 'cite', 'longdesc', 'lowsrc', 'dynsrc', 'target', 'attributionsrc']);
// The browser's own functions for reading and changing a document, taken from where a page cannot reach.
function ownDom() {
  const call = (P, k) => { const f = P.prototype[k]; return (o, ...a) => f.apply(o, a); }, read = (P, k) => { const { get } = Object.getOwnPropertyDescriptor(P.prototype, k); return (o) => get.call(o); };
  const words = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  return { all: call(Document, 'querySelectorAll'), make: call(Document, 'createElement'), root: read(Document, 'documentElement'), written: read(Element, 'outerHTML'), tag: read(Element, 'localName'),
    names: call(Element, 'getAttributeNames'), get: call(Element, 'getAttribute'), set: call(Element, 'setAttribute'), cut: call(Element, 'removeAttribute'), remove: call(Element, 'remove'), swap: call(Element, 'replaceWith'),
    text: (o) => words.get.call(o), say: (o, t) => words.set.call(o, t) };
}
export const FIRST = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${LOCK}"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><style>:where(a[data-was-link]){cursor:pointer;color:LinkText;text-decoration:underline}</style>`;
const SAID = new Set(['alt', 'title', 'placeholder', 'value', 'content', 'summary', 'label', 'id', 'class']);   // (words, never looked at as style)
// A page's words → the same page with nothing in it that acts or points outward: { html, scripts, out }.
//   read(path) → its text or null; picture(path) → a data: address or null; both for a file of its own folder only.
export async function shutIn(text, path, { read, picture, parse = (t) => new DOMParser().parseFromString(t, 'text/html'), own = ownDom() }) {
  const doc = parse(String(text)), all = [...own.all(doc, '*')];   // (a parsed document runs nothing and fetches nothing)
  let scripts = 0, out = 0, sheets = 0;
  const pics = new Map();
  const pic = (from, ref) => {
    if (/^\s*data:(image|font)\//i.test(ref)) return ref.trim();
    const p = besideIt(from, ref); if (!p) { if (isOut(ref)) out++; return null; }
    if (!pics.has(p)) { if (pics.size >= PICS_MOST) return null; pics.set(p, Promise.resolve(picture(p)).catch(() => null)); }
    return pics.get(p);
  };
  const style = async (raw, from) => {
    const css = spelled(raw), got = new Map();
    for (const m of css.matchAll(URLS)) { const ref = m[1] ?? m[2] ?? m[3] ?? ''; if (!got.has(m[0])) got.set(m[0], /^#[\w.-]+$/.test(ref) ? ref : await pic(from, ref)); }
    return dulled(css.replace(URLS, (m) => (got.get(m) ? `url("${got.get(m).replace(/["\\\n\r\f]/g, '')}")` : 'none')));
  };
  for (const el of all) {
    const tag = own.tag(el);
    if (tag === 'link' && /(^|\s)stylesheet(\s|$)/i.test(own.get(el, 'rel') || '')) {
      const ref = own.get(el, 'href') || '', p = besideIt(path, ref), css = p && sheets < SHEETS_MOST ? (sheets++, await Promise.resolve(read(p)).catch(() => null)) : null;
      if (css != null) { const st = own.make(doc, 'style'); own.say(st, await style(css, p)); if (own.get(el, 'media')) own.set(st, 'media', own.get(el, 'media')); own.swap(el, st); continue; }
      if (isOut(ref)) out++;
    }
    if (tag === 'script' && !/^(application\/(ld\+)?json|text\/(plain|template))$/i.test(own.get(el, 'type') || '')) scripts++;
    if (GONE.has(tag) || (/^(set|animate)/i.test(tag) && /href$/i.test((own.get(el, 'attributeName') || '').trim()))) { own.remove(el); continue; }
    if (tag === 'style') own.say(el, await style(own.text(el), path));
    for (const name of own.names(el)) {
      const n = name.toLowerCase(), value = own.get(el, name) || '';
      if (n.startsWith('on')) { scripts++; own.cut(el, name); continue; }
      if (!POINTS.has(n)) { if (!SAID.has(n) && /[(\\]/.test(value)) own.set(el, name, await style(value, path)); continue; }   // (a style, and a drawing's fill, mask or filter)
      own.cut(el, name);
      if ((n === 'href' || n === 'xlink:href') && /^#/.test(value) && tag !== 'a') own.set(el, name, value);   // (a drawing's own parts)
      else if (tag === 'a' && n === 'href') { if (!own.get(el, 'title')) own.set(el, 'title', value.slice(0, 200)); own.set(el, 'data-was-link', ''); }
      else if ((tag === 'img' && n === 'src') || (tag === 'image' && (n === 'href' || n === 'xlink:href'))) { const d = await pic(path, value); if (d) own.set(el, name, d); }
      else if (isOut(value) && n !== 'cite') out++;
    }
  }
  return { html: FIRST + own.written(own.root(doc)), scripts, out };   // (the policy ahead of the page's first word)
}
// The frame it is shown in. What shuts it in is set before it is given a word to show.
export function shutFrame(html, title) {
  const f = h('iframe.pg-frame');
  f.setAttribute('sandbox', ''); f.setAttribute('allow', ''); f.setAttribute('referrerpolicy', 'no-referrer'); f.setAttribute('title', title); f.setAttribute('srcdoc', html);
  return f;
}

export function createPages(d) {
  let sid = null, made = [], on = null, shown = '', drew = '', view = 'desk', asked = 0, timer = 0, listWas = '', eye = null;
  let picked = null;   // one chosen by hand is held to; else the newest is shown
  const list = h('div.pg-list', { role: 'toolbar', 'aria-label': 'Pages and documents' }), stage = h('div.pg-stage'), notes = h('div.pg-notes'), bar = h('div.pg-bar');
  const key = (x) => (x ? x.cwd + '\n' + x.path : '');
  const name = (x) => x.path.split('/').pop();
  const able = () => d.least(d.version(), READ_ENGINE);
  const words = async (cwd, path) => { const r = await Promise.resolve(d.cmd({ cmd: 'workspace.read', cwd, path })).catch(() => null); return r?.ok ? r : { error: r?.error || 'No answer came.' }; };
  const drawn = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);   // (drawn as a picture, a drawing runs nothing and fetches nothing)
  async function picture(cwd, path) {
    if (kindOf(path) === 'drawing') { const r = await words(cwd, path); return r.text ? drawn(r.text) : null; }
    if (!d.least(d.version(), PICTURE_ENGINE)) return null;
    const r = await Promise.resolve(d.cmd({ cmd: 'workspace.picture', cwd, path })).catch(() => null);
    return r?.ok && /^image\/(png|jpeg|gif|webp)$/.test(r.type) ? `data:${r.type};base64,${r.data}` : null;
  }
  // the page is laid out as wide as a desk or a phone, and brought to the width there is
  function fit() {
    const f = [...stage.children].find((x) => x.classList.contains('pg-frame') && !x.classList.contains('going')), W = stage.clientWidth, H = stage.clientHeight; if (!f || !W || !H) return;
    const w = VIEWS[view].w, k = Math.min(1, W / w);
    Object.assign(f.style, { width: w + 'px', height: Math.round(H / k) + 'px', transform: `translateX(${Math.max(0, Math.round((W - w * k) / 2))}px) scale(${k.toFixed(4)})` });
  }
  async function look() {
    const x = on, n = ++asked; if (!x || !d.up('pages')) return;
    const late = () => n !== asked || !d.up('pages');
    let el = null, note = [], bad = '', words0 = '';
    if (!able()) bad = d.version() === '0' ? 'Looking…' : 'This comes with a newer y3kode: press “update y3kode”.';
    else if (x.kind === 'picture') { const src = await picture(x.cwd, x.path); if (src) el = h('img.pg-pic', { src, alt: name(x) }); else bad = d.least(d.version(), PICTURE_ENGINE) ? 'That picture could not be read.' : 'Pictures come with a newer y3kode: press “update y3kode”.'; }
    else {
      const r = await words(x.cwd, x.path); if (late()) return;
      if (r.error || r.text == null) bad = r.error || 'That file is not words.';
      else if (x.kind === 'doc') el = h('div.pg-doc', { tabindex: '0', role: 'document', 'aria-label': name(x) }, markdown(r.text));
      else if (x.kind === 'drawing') el = h('img.pg-pic', { src: drawn(r.text), alt: name(x) });
      else {
        let room = PIC_CHARS;
        const got = await shutIn(r.text, x.path, { read: async (p) => (await words(x.cwd, p)).text ?? null, picture: async (p) => { const s = await picture(x.cwd, p); return s && (room -= s.length) > 0 ? s : null; } }).catch(() => null);
        if (got) { words0 = got.html; el = shutFrame(got.html, name(x)); if (got.scripts) note.push('scripts'); if (got.out) note.push('out'); } else bad = 'That page could not be drawn.';
      }
      if (r.cut) note.push('cut');
    }
    if (late()) return;
    // the one before stays until the new one has come, so that a change is seen as a change and not as a blink
    const was = [...stage.children];
    const same = !bad && shown === key(x) && was.length === 1 && el.classList.contains('pg-frame') && words0 === drew;   // (nothing in it changed: it stays, and where it was read to with it)
    if (same) el = was[0];
    else if (bad) swap(stage, h('div.muted.cv-small', bad));
    else if (shown === key(x) && was.length && el.classList.contains('pg-frame')) {
      was.forEach((o) => o.classList.add('going')); el.classList.add('new'); stage.append(el);
      const done = () => { el.classList.remove('new'); was.forEach((o) => o.remove()); };
      el.addEventListener('load', done, { once: true }); setTimeout(done, 1500);
    } else { const top = shown === key(x) ? stage.scrollTop : 0; swap(stage, el); stage.scrollTop = top; }
    drew = words0; shown = bad ? '' : key(x);
    stage.classList.toggle('is-page', !bad && x.kind === 'page');
    swap(notes, note.includes('scripts') ? h('div.pg-note', h('span', 'Its scripts do not run here. To use it as it is meant, have it served, and open it from Preview.'),
      btn('btn', 'Puts the words in the box for you to send', 'Ask the coder to serve it', () => d.ask(`Serve ${x.cwd === d.session()?.cwd ? x.path : x.cwd.replace(/[\\/]$/, '') + '/' + x.path} on localhost only, leave it running in the background, and tell me when it is up.`))) : null,
      note.includes('out') ? h('div.pg-note', h('span', 'What it takes from the network is left out here.')) : null,
      note.includes('cut') ? h('div.pg-note', h('span', 'Only its beginning is shown: it is a long file.')) : null);
    fit();
  }
  function paint() {
    const sig = JSON.stringify([made, key(on), view]); if (sig === listWas) return; listWas = sig;
    d.say('pages', 'Pages', on ? name(on) : '');
    const rows = on && !made.some((x) => key(x) === key(on)) ? [on, ...made] : made;
    swap(list, rows.length > 1 ? rows.map((x) => { const b = h('button.fl-room' + (key(x) === key(on) ? '.on' : ''), { type: 'button', title: x.path, 'aria-pressed': String(key(x) === key(on)) }, h('span', name(x))); b.addEventListener('click', () => { picked = key(x); see(x); }); return b; }) : null);
    swap(bar, on ? [on.kind === 'page' ? h('div.pg-views', { role: 'group', 'aria-label': 'How wide' }, Object.entries(VIEWS).map(([id, v]) => { const b = h('button.fl-room' + (id === view ? '.on' : ''), { type: 'button', 'aria-pressed': String(id === view) }, v.said); b.addEventListener('click', () => { view = id; paint(); fit(); }); return b; })) : null,
      h('span.pg-at', { title: on.path }, on.path), btn('btn.fl-ask', 'Read it as it is written', 'its words', () => d.words(on.cwd, on.path))] : null);
    if (!on) { shown = ''; asked++; swap(notes); stage.classList.remove('is-page'); swap(stage, h('div.muted.cv-small', d.session() ? 'When a page, a document or a drawing is made in this conversation, it is shown here as it will look.' : 'Open a conversation, and the pages and documents made in it are shown here.')); }
  }
  function see(x) { on = x; paint(); look(); }
  function draw() {
    if (!d.up('pages')) return;
    const body = d.body('pages');
    if (stage.parentNode !== body) { swap(body, list, bar, stage, notes); if (globalThis.ResizeObserver) { eye?.disconnect(); eye = new ResizeObserver(fit); eye.observe(stage); } }
    const s = d.session();
    if ((s?.sid || null) !== sid) { sid = s?.sid || null; if (!opening) { on = null; picked = null; } }
    opening = false;
    made = madeIn(s);
    const now = made.find((x) => key(x) === picked) || (picked && on ? on : made[0]) || null;
    if (key(now) !== key(on)) { see(now); return; }
    const again = now && now.n !== on.n; on = now; paint();
    if (again) { clearTimeout(timer); timer = setTimeout(look, 250); timer?.unref?.(); }
  }
  let opening = false;
  return {
    show() { listWas = ''; const had = on; draw(); if (had && on === had) look(); }, hide() { asked++; clearTimeout(timer); }, draw,
    // one asked for by hand, from the Files panel or an edit's card
    open(at) { const kind = kindOf(at?.path); if (!kind) return; sid = d.session()?.sid || null; picked = key(at); opening = true; on = { ...at, kind, n: madeIn(d.session()).find((x) => key(x) === picked)?.n || 0 }; listWas = ''; if (d.up('pages')) { draw(); look(); } },
    changed() { if (d.up('pages') && on) look(); },   // (a turn has ended: a program it ran may have written it)
  };
}
