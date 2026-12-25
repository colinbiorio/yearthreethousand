// ONE KEY THAT FINDS EVERYTHING (⌘K, Ctrl K; 27 Dec 2026): every panel, thread, mode, model, command and file, by a few of
// its letters. What it lists is made as it opens (code-view.js finds()); files are asked of this computer as they are typed.

import { h, icon, swap } from './dom.js';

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

// `items`: [{ label, note, group, icon, words, run }]; `files(q)`: a promise of more of the same.
export function openFinder({ root, items, files = null, onClose = () => {} }) {
  const from = document.activeElement;
  const input = h('input.fd-in', { type: 'text', placeholder: 'Find a panel, a thread, a file, a command…', 'aria-label': 'Find', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'fd-list' });
  const list = h('div.fd-list', { id: 'fd-list', role: 'listbox', 'aria-label': 'What was found' });
  const box = h('div.fd', { role: 'dialog', 'aria-label': 'Find anything in y3kode' }, h('div.fd-top', icon('search'), input, h('kbd', 'esc')), list);
  const wrap = h('div.fd-wrap', box);
  let rows = [], at = 0, more = [], asked = 0, timer = 0, open = true;
  function light(i) { rows[at]?.el.classList.remove('on'); rows[at]?.el.setAttribute('aria-selected', 'false'); at = rows.length ? (i + rows.length) % rows.length : 0; const r = rows[at]; if (r) { r.el.classList.add('on'); r.el.setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', r.el.id); r.el.scrollIntoView?.({ block: 'nearest' }); } }
  function draw() {
    const q = input.value;
    const got = [...found(items, q, q ? 24 : 60), ...(q ? more : [])];
    let group = null; const out = [];
    rows = got.map((it, i) => {
      if (it.group !== group && (!q || it.group === 'Files')) { group = it.group; out.push(h('div.fd-group', { role: 'presentation' }, group)); }
      const el = h('div.fd-row', { role: 'option', id: 'fd-' + i, 'aria-selected': 'false' }, it.el || icon(it.icon || 'dot'), h('span.fd-name', it.label), it.note ? h('span.fd-note', it.note) : null);
      el.addEventListener('pointermove', () => { if (at !== i) light(i); });
      el.addEventListener('click', () => go(it));
      out.push(el);
      return { el, it };
    });
    swap(list, out.length ? out : h('div.fd-none', 'Nothing by that name.'));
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
    more = []; draw();
    const q = input.value.trim(), mine = ++asked;
    clearTimeout(timer);
    if (files && q.length > 1) timer = setTimeout(async () => { const r = await Promise.resolve(files(q)).catch(() => []); if (open && mine === asked && r?.length) { const keep = rows[at]?.it; more = r.slice(0, 14); draw(); const i = rows.findIndex((x) => x.it === keep); if (i > 0) light(i); } }, 140);
  });
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
  document.addEventListener('keydown', key, true);
  root.append(wrap);
  draw(); input.focus();
  return { close };
}
