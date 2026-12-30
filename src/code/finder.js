// ONE KEY THAT FINDS EVERYTHING (⌘K, Ctrl K; 27 Dec 2026): every panel, thread, mode, model, command and file, by a few of
// its letters. What it lists is made as it opens (code-view.js finds()); files are asked of this computer as they are typed.

import { h, icon, swap } from './dom.js';
import { glyph } from './render/unimat.js';

// How well `q` names `text`: 0 is best, -1 not at all. Its start, a word's start, anywhere, then its letters in order.
export function rankOf(text, q) {
  const t = String(text || '').toLowerCase(), k = String(q || '').trim().toLowerCase();
  if (!k) return 5;
  if (t === k) return 0;
  if (t.startsWith(k)) return 1;
  const at = t.indexOf(k);
  if (at > 0) return /[\s/._-]/.test(t[at - 1]) ? 2 : 3;
  let i = 0; for (const c of t) if (c === k[i]) i++;
  return i === k.length && k.length > 1 ? 4 : -1;
}
export function found(items, q, most = 40) {
  return items.map((it, i) => { const r = rankOf(it.label, q), w = r < 0 && it.words ? rankOf(it.words, q) : -1; return { it, i, r: r >= 0 ? r : w >= 0 && w < 4 ? w + 3 : -1 }; })
    .filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, most).map((x) => x.it);
}

// WORDS INSIDE FILES (27 Dec 2026). `inside(q)` answers
// { hits: [{ path, line, text }], more } (the engine's workspace.search); each hit is a row under "In files": the path and
// its line, the line itself as the note. Asked for INSIDE_MIN letters or more, after the same pause as the names, and
// an answer to an older question is never drawn. `open(path, line)` is what a row does.
export const INSIDE_MIN = 3, INSIDE_SHOWN = 24;
export function insideRows(r, open) {
  const hits = Array.isArray(r?.hits) ? r.hits.filter((x) => x && typeof x.path === 'string' && x.path) : [];
  const rows = hits.slice(0, INSIDE_SHOWN).map((x) => ({ group: 'In files', label: x.path + ':' + (x.line | 0), note: String(x.text || '').trim(), icon: 'file', deep: true, run: () => open(x.path, x.line | 0) }));
  if (rows.length && (r.more || hits.length > rows.length)) rows[rows.length - 1].last = 'There is more: type more of it.';
  return rows;
}

// WHAT WAS SAID BEFORE (27 Dec 2026). `past(q, before)` answers { hits: [{ sid, title, t, mine, text, find }], next } (the
// engine's session.search), newest conversation first; while there is `next` it is asked on from there, PAST_ROUNDS times
// at most, and the rows grow as it goes further back. `reopen(hit)` is what a row does.
export const PAST_ROUNDS = 12, PAST_SHOWN = 18;
export function pastRows(hits, run, ago = () => '') {
  return hits.slice(0, PAST_SHOWN).map((x) => ({ group: 'Said before', label: [x.mine ? 'You' : 'The coder', ago(x.t || x.started)].filter(Boolean).join(', '), note: String(x.text || '').trim(), icon: 'history', deep: true, run: () => run(x) }));
}

// (a common word is in many files, and what was said stood far below them: where both have some, the files give way)
export const FEW = 5;
export const few = (rows) => (rows.length <= FEW + 1 ? rows : [...rows.slice(0, FEW - 1), { ...rows[FEW - 1], last: `and ${rows.length - FEW} more in files: type more of it.` }]);

// `items`: [{ label, note, group, icon, words, run }]; `files(q)`: a promise of more of the same; `inside(q)`: as above.
export function openFinder({ root, items, files = null, inside = null, open: openAt = () => {}, past = null, reopen = () => {}, ago = () => '', onClose = () => {} }) {
  const from = document.activeElement;
  const input = h('input.fd-in', { type: 'text', placeholder: inside ? 'Find a panel, a file, words in a file, what was said before…' : 'Find a panel, a thread, a file, a command…', 'aria-label': 'Find', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'fd-list' });
  const list = h('div.fd-list', { id: 'fd-list', role: 'listbox', 'aria-label': 'What was found' });
  const box = h('div.fd', { role: 'dialog', 'aria-label': 'Find anything in y3kode' }, h('div.fd-top', glyph('find', 22), input, h('kbd', 'esc')), list);
  const wrap = h('div.fd-wrap', box);
  let rows = [], at = 0, more = [], deep = [], said = [], asked = 0, timer = 0, open = true;
  function light(i) { rows[at]?.el.classList.remove('on'); rows[at]?.el.setAttribute('aria-selected', 'false'); at = rows.length ? (i + rows.length) % rows.length : 0; const r = rows[at]; if (r) { r.el.classList.add('on'); r.el.setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', r.el.id); r.el.scrollIntoView?.({ block: 'nearest' }); } }
  function draw() {
    const q = input.value;
    const got = [...found(items, q, q ? 24 : 60), ...(q ? more : []), ...(q ? (said.length ? few(deep) : deep) : []), ...(q ? said : [])];
    let group = null; const out = [];
    rows = got.map((it, i) => {
      if (it.group !== group && (!q || it.group === 'Files' || it.group === 'In files' || it.group === 'Said before')) { group = it.group; out.push(h('div.fd-group', { role: 'presentation' }, group)); }
      const el = h(it.deep ? 'div.fd-row.deep' : 'div.fd-row', { role: 'option', id: 'fd-' + i, 'aria-selected': 'false' }, it.el || icon(it.icon || 'dot'), h('span.fd-name', it.label), it.note ? h('span.fd-note', it.note) : null);
      el.addEventListener('pointermove', () => { if (at !== i) light(i); });
      el.addEventListener('click', () => go(it));
      out.push(el);
      if (it.last) out.push(h('div.fd-more', { role: 'presentation' }, it.last));
      return { el, it };
    });
    swap(list, out.length ? out : h('div.fd-none', past ? 'Nothing by that name. What was said before is looked through as you type.' : 'Nothing by that name.'));
    at = 0; light(0);
  }
  function go(it) { close(false); it.run(); }
  function close(back = true) { if (!open) return; open = false; clearTimeout(timer); wrap.remove(); document.removeEventListener('keydown', key, true); onClose(); if (back && from?.isConnected) from.focus?.(); }
  function key(e) {
    if (e.isComposing) return;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { stop(); close(); return; }
    if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) { stop(); light(at + 1); return; }
    if (e.key === 'ArrowUp' || e.key === 'Tab') { stop(); light(at - 1); return; }
    if (e.key === 'Enter') { stop(); if (rows[at]) go(rows[at].it); return; }
    e.stopPropagation();   // (what is typed here is this box's: the room's keys never see it)
  }
  input.addEventListener('input', () => {
    more = []; deep = []; said = []; draw();
    const q = input.value.trim(), mine = ++asked;
    clearTimeout(timer);
    // (each answer is drawn as it comes, the row that was lit stays lit, and neither is drawn over a newer question)
    const put = (set) => { if (!open || mine !== asked) return; const keep = rows[at]?.it; set(); draw(); const i = rows.findIndex((x) => x.it === keep); if (i > 0) light(i); };
    if ((files && q.length > 1) || ((inside || past) && q.length >= INSIDE_MIN)) timer = setTimeout(() => {
      if (files) Promise.resolve().then(() => files(q)).catch(() => []).then((r) => { if (r?.length) put(() => { more = r.slice(0, 14); }); });
      if (inside && q.length >= INSIDE_MIN) Promise.resolve().then(() => inside(q)).catch(() => null).then((r) => { const got = insideRows(r, openAt); if (got.length) put(() => { deep = got; }); });
      if (past && q.length >= INSIDE_MIN) (async () => {
        const hits = []; let before = null;
        for (let n = 0; n < PAST_ROUNDS && open && mine === asked && hits.length < PAST_SHOWN; n++) {
          const r = await Promise.resolve().then(() => past(q, before)).catch(() => null);
          if (r?.hits?.length) { hits.push(...r.hits); put(() => { said = pastRows(hits, reopen, ago); }); }
          if (!(r?.next > 0)) break;
          before = r.next;
        }
      })();
    }, 140);
  });
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
  document.addEventListener('keydown', key, true);
  root.append(wrap);
  draw(); input.focus();
  return { close };
}
