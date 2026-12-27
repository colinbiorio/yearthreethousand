// REMARKS ON THE LINES OF A CHANGE (27 Dec 2026). A person who read what the coder had done had to say in the message box
// which file and which line they meant, one at a time. Here a press on a line's number, or a drag over several, opens a
// place to write under it; the remarks gather at the foot of the Changes panel and go to the coder together, each with its
// file, its lines and the lines' own words, on one press of the person's. Nothing is sent before it.
//
// They belong to a conversation, and stay in this tab (sessionStorage, for the one account) over a reload: the page
// reloads itself at an update. They go with the sending, and at sign-out (brain.js forgetWait).
// A remark holds the words of its lines, so when the change is drawn anew it stands under the same words or, where they
// are gone, is kept in the list and said to be about lines that have changed since.

import { h, icon, swap } from './dom.js';

export const REMARKS_KEY = 'y3k.kode.remarks';
const MOST = 60, TEXT_MAX = 2000, QUOTED = 12;
const tab = () => { try { return globalThis.sessionStorage; } catch { return null; } };
const short = (p) => String(p || '').split('/').pop();

// `rows`: [{ sign, line, text }], the lines a remark is about. What they are called: the file's own line numbers as it now
// stands, or as it was, where every one of them was taken out.
export function linesSaid(rows) {
  const now = rows.filter((r) => r.sign !== '-'), use = now.length ? now : rows;
  const a = use[0].line, b = use.at(-1).line;
  return `${now.length ? '' : 'removed '}line${a === b ? '' : 's'} ${a === b ? a : `${a}-${b}`}`;
}
// What the coder is told: each remark under its place and the lines it is about, as they stood when it was written.
export function remarkWords(list) {
  const one = (r, i) => {
    const q = r.rows.slice(0, QUOTED).map((l) => `> ${l.sign}${l.text}`);
    if (r.rows.length > QUOTED) q.push(`> … ${r.rows.length - QUOTED} more`);
    return `${i + 1}. ${r.path}, ${linesSaid(r.rows)}${r.commit ? ` (in commit ${r.commit.slice(0, 9)})` : ''}\n${q.join('\n')}\n${r.text}`;
  };
  return `${list.length === 1 ? 'A remark' : `${list.length} remarks`} on the changes, by line:\n\n${list.map(one).join('\n\n')}`;
}
// Where a remark's lines stand among `rows` now: the same words with the same signs, the place nearest to where they were.
export function placeOf(r, rows) {
  let best = -1, far = Infinity;
  for (let i = 0; i + r.rows.length <= rows.length; i++) {
    if (!r.rows.every((l, k) => rows[i + k].text === l.text && rows[i + k].sign === l.sign)) continue;
    const d = Math.abs(rows[i].line - r.rows[0].line);
    if (d < far) { far = d; best = i; }
  }
  return best;
}

// `who()`: the account's id; `send(words)`: → whether they went; `name()`: who they go to; `go(remark)`: open its file.
export function createRemarks({ who = () => null, send, name = () => 'the coder', go = () => {}, store = tab() }) {
  let sid = null, all = {}, open = null, busy = false, views = [], uid = 0;
  try {
    const m = JSON.parse(store?.getItem(REMARKS_KEY) || 'null');
    if (m && m.who && m.who === who() && m.by && typeof m.by === 'object') all = m.by;
    else if (m) store.removeItem(REMARKS_KEY);
  } catch { all = {}; }
  for (const l of Object.values(all)) for (const r of l) uid = Math.max(uid, r.id || 0);
  const list = () => all[sid] || [];
  const keep = () => {
    for (const k of Object.keys(all)) if (!all[k].length) delete all[k];
    try { if (Object.keys(all).length && who()) store?.setItem(REMARKS_KEY, JSON.stringify({ who: who(), by: all })); else store?.removeItem(REMARKS_KEY); } catch { /* no room: they are here as long as the page */ }
  };
  const tray = h('div.rm-tray', { role: 'region', 'aria-label': 'Remarks on the changes' });
  const same = (v, x) => v.path === x.path && (v.commit || null) === (x.commit || null);

  function changed() { keep(); paint(); }
  function remove(r) { all[sid] = list().filter((x) => x !== r); if (open?.id === r.id) open = null; changed(); }
  function write(v, a, b) {
    if (a > b) [a, b] = [b, a];
    if (list().length >= MOST) return;
    open = { id: null, path: v.path, commit: v.commit, rows: v.rows.slice(a, b + 1).map(({ sign, line, text }) => ({ sign, line, text })), text: open?.id == null ? open?.text || '' : '' };
    paint(); focus();
  }
  function change(r) { open = { ...r }; paint(); focus(); }
  const focus = () => { for (const v of views) { const t = v.body.querySelector('textarea.rm-text'); if (t) { t.focus(); t.setSelectionRange?.(t.value.length, t.value.length); t.scrollIntoView?.({ block: 'nearest' }); return; } } };
  function done(v) {
    const text = String(open?.text || '').trim().slice(0, TEXT_MAX);
    if (!text) return;
    if (open.id != null) all[sid] = list().map((r) => (r.id === open.id ? { ...r, text } : r));
    else all[sid] = [...list(), { id: ++uid, path: open.path, commit: open.commit || null, rows: open.rows, text }];
    open = null; changed(); v.body.focus?.({ preventScroll: true });
  }

  function editor(v) {
    const t = h('textarea.rm-text', { rows: 2, maxlength: TEXT_MAX, placeholder: `What about ${linesSaid(open.rows)}?`, 'aria-label': `A remark on ${linesSaid(open.rows)} of ${short(open.path)}` });
    t.value = open.text;
    const add = h('button.btn.btn-allow', { type: 'button', disabled: !open.text.trim() }, open.id != null ? 'Keep' : 'Add'), no = h('button.btn', { type: 'button' }, 'Cancel');
    const stop = () => { open = null; paint(); v.body.focus?.({ preventScroll: true }); };
    t.addEventListener('input', () => { if (open) open.text = t.value; add.disabled = !t.value.trim(); });
    t.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); done(v); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); }
    });
    add.addEventListener('click', () => done(v)); no.addEventListener('click', stop);
    return h('div.rm-note.rm-write', t, h('div.rm-acts', no, add));
  }
  function note(r) {
    const edit = h('button.cv-link', { type: 'button' }, 'change'), off = h('button.cv-link', { type: 'button', 'aria-label': 'Remove this remark' }, 'remove');
    edit.addEventListener('click', () => change(r)); off.addEventListener('click', () => remove(r));
    return h('div.rm-note', h('div.rm-said', r.text), h('div.rm-acts', edit, off));
  }

  // A view's notes, put under their lines; the rows themselves are left as they are, so the reader's place is too.
  function paint() {
    views = views.filter((v) => v.body.isConnected !== false);
    for (const v of views) {
      for (const el of v.notes) el.remove();
      v.notes = [];
      const under = (at, el) => { const row = v.rows[at].el; row.parentNode.insertBefore(el, row.nextSibling); v.notes.push(el); };
      v.rows.forEach((x) => x.el.classList.remove('rm-on'));
      // (from the foot up, so that two under one line stand in the order they were written)
      for (const r of [...list()].reverse()) {
        if (!same(v, r) || r.id === open?.id) continue;
        const i = placeOf(r, v.rows); if (i < 0) continue;
        for (let k = 0; k < r.rows.length; k++) v.rows[i + k].el.classList.add('rm-on');
        under(i + r.rows.length - 1, note(r));
      }
      if (open && same(v, open)) {
        const i = placeOf(open, v.rows);
        if (i >= 0) { for (let k = 0; k < open.rows.length; k++) v.rows[i + k].el.classList.add('rm-on'); under(i + open.rows.length - 1, editor(v)); }
      }
    }
    drawTray();
  }
  function drawTray() {
    const l = list();
    tray.hidden = !l.length && !views.length;
    tray.classList.toggle('bare', !l.length);
    if (!l.length) { swap(tray, h('div.muted.cv-small', 'Press a line’s number to write a remark on it; drag for several.')); return; }
    const lost = (r) => { const at = views.filter((v) => same(v, r)); return at.length > 0 && at.every((v) => placeOf(r, v.rows) < 0); };
    const go1 = h('button.btn.btn-allow', { type: 'button', disabled: busy }, busy ? 'Sending…' : `Send to ${name()}`);
    go1.addEventListener('click', async () => {
      if (busy) return;
      const going = l.slice(), at = sid;
      busy = true; drawTray();
      let went = false; try { went = await send(remarkWords(going)); } catch { went = false; }
      busy = false;
      if (went) { all[at] = (all[at] || []).filter((r) => !going.includes(r)); changed(); } else drawTray();
    });
    swap(tray, h('div.rm-list', l.map((r) => {
      const b = h('button.rm-row', { type: 'button', title: `${r.path}, ${linesSaid(r.rows)}` }, h('span.rm-where', `${short(r.path)} ${r.rows.find((x) => x.sign !== '-')?.line ?? r.rows[0].line}`), h('span.rm-what', r.text), lost(r) ? h('span.rm-lost', 'changed since') : null);
      b.addEventListener('click', () => {
        const v = views.find((x) => same(x, r) && placeOf(r, x.rows) >= 0);
        if (v) v.rows[placeOf(r, v.rows)].el.scrollIntoView?.({ block: 'center' }); else go(r);
      });
      const x = h('button.dk-btn', { type: 'button', title: 'Remove', 'aria-label': `Remove the remark on ${short(r.path)}` }, icon('close'));
      x.addEventListener('click', () => remove(r));
      return h('div.rm-line', b, x);
    })), h('div.rm-foot', h('span.muted.cv-small', `${l.length} remark${l.length === 1 ? '' : 's'}`), h('span.cv-grow'), go1));
  }

  // One file's drawn change (render/diff.js, whose `rows` it was given) made to take remarks.
  function dress(wrap, rows, { path, commit = null }) {
    const body = wrap.querySelector('.df-body');
    if (!body || !rows.length) return wrap;
    wrap.classList.add('df-rm');
    const v = { body, rows, path, commit, notes: [] }, at = new Map(rows.map((r, i) => [r.el, i]));
    views.push(v);
    let from = -1, to = -1, held = false, cur = -1;
    const mark = () => rows.forEach((r, i) => r.el.classList.toggle('rm-sel', from >= 0 && i >= Math.min(from, to) && i <= Math.max(from, to)));
    const rowAt = (e) => { const r = e.target.closest?.('.df-row'); return r && at.has(r) ? at.get(r) : -1; };
    const gutter = (e) => (e.target.closest?.('.df-no') || e.target.closest?.('.df-sign') ? rowAt(e) : -1);
    const clear = () => { from = to = -1; mark(); };
    // the mouse: held down on the numbers and drawn over several lines
    body.addEventListener('pointerdown', (e) => {
      if (e.button || e.pointerType === 'touch') return;
      const i = gutter(e); if (i < 0) return;
      e.preventDefault(); held = true; if (!(e.shiftKey && cur >= 0)) cur = i; from = cur; to = i; mark();
      window.addEventListener('pointerup', () => { if (!held) return; held = false; const a = from, b = to; clear(); if (a >= 0) write(v, a, b); }, { once: true });
      window.addEventListener('pointercancel', () => { held = false; clear(); }, { once: true });
    });
    body.addEventListener('pointerover', (e) => { if (!held) return; const i = rowAt(e); if (i >= 0 && i !== to) { to = i; mark(); } });
    // a finger: a tap on the number (a drag is the list's own scrolling)
    body.addEventListener('click', (e) => { if (e.pointerType !== 'touch') return; const i = gutter(e); if (i >= 0) { cur = i; write(v, i, i); } });
    // the keyboard: the arrows go from line to line, with Shift over several, and Enter writes
    body.setAttribute('tabindex', '0'); body.setAttribute('role', 'group');
    body.setAttribute('aria-label', `The changes in ${short(path)}. Arrows choose a line, Shift chooses several, Enter writes a remark`);
    body.addEventListener('keydown', (e) => {
      if (e.target !== body) return;
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (by) {
        e.preventDefault();
        const next = Math.min(rows.length - 1, Math.max(0, (to < 0 ? cur < 0 ? (by > 0 ? -1 : 0) : cur : to) + by));
        if (!e.shiftKey || from < 0) from = next;
        to = cur = next; mark(); rows[to].el.scrollIntoView?.({ block: 'nearest' });
      } else if (e.key === 'Enter' && to >= 0) { e.preventDefault(); const a = from, b = to; clear(); write(v, a, b); } else if (e.key === 'Escape' && to >= 0) { e.stopPropagation(); clear(); }
    });
    return wrap;
  }

  return {
    tray, dress,
    // the panel is about to be drawn anew, for this conversation: what was drawn is gone
    begin(s) { if (s !== sid) { sid = s; open = null; } views = []; },
    ready: paint,
    get writing() { return !!open && !!open.text.trim(); },
    get list() { return list(); },
  };
}
