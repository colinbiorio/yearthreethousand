// THE DESK (asked for by Colin, 27 Dec 2026: y3kode as a dashboard, its panels opened and closed at will, things that float and
// turn, windows to take hold of, and all of it smooth).
//
// What stands around the conversation. Wide, the room is a desk: the conversation has the middle, and panels stand in a
// column on either side of it, several at once, each opened and closed by its glyph; the orb sits in a well at the top
// of the right column (styles: desk.css; the well is where #orb-frame is put, body.js reframe). A panel can be taken by
// its head and pulled out into a window of its own, moved, sized, folded to its head and put back in a column. What
// stands where is remembered on this device. The room around the centred orb is one press away (`setDesk(false)`), and
// there, and on a narrow screen, a panel is what it was: one at a time, over the edge.
//
// One element for each panel for as long as the room is open, hidden when it is shut: what fills it (code-view.js) keeps
// its own state. Nothing here is drawn on a frame of the conversation's: a hand on a panel moves its transform alone,
// and a size is written once a frame while the hand is down.

// WINDOWS THAT ARE GOOD TO TOUCH (the same day): a panel comes out of its own glyph on the shelf and goes back into it;
// the others slide to where they now stand; a window let go of while it moves goes on a little way, and stands to the
// edges of the glass and of the other windows when it comes near them; the light the orb throws lies on each panel from
// where the orb is, and a small light goes with the pointer. All of it by transform and opacity, and none of it under
// less motion.

import { h } from './dom.js';
import { glyph } from './render/unimat.js';
import { settle } from './settle.js';

export const DECK_KEY = 'y3k-code:deck';
const SIDES = ['left', 'right'];
export const COL_MIN = 236, COL_MAX = 620, FLOAT_MIN_W = 250, FLOAT_MIN_H = 140;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d) => (Number.isFinite(v) ? v : d);

// What was kept on the device, read with care: anything that is not a place is the panel's own first place.
export function readDeck(text, kinds) {
  let x = null;
  try { x = JSON.parse(text || 'null'); } catch { x = null; }
  const o = x && typeof x === 'object' && x.v === 1 ? x : {};
  const p = {};
  for (const [id, k] of Object.entries(kinds)) {
    const was = o.p && typeof o.p[id] === 'object' && o.p[id] ? o.p[id] : null;
    p[id] = {
      open: was ? was.o === 1 : !!k.first,
      side: was && (SIDES.includes(was.s) || was.s === 'float') ? was.s : k.floats ? 'float' : k.side || 'right',   // (floats: one that needs room comes first as a window of its own)
      home: was && SIDES.includes(was.h0) ? was.h0 : k.side || 'right',
      x: num(was?.x, k.x ?? 120), y: num(was?.y, k.y ?? 120), w: num(was?.w, k.w || 380), h: num(was?.h, k.h || 420),
      grow: clamp(num(was?.g, k.grow ?? 1), 0.2, 8), fold: was?.f === 1, at: num(was?.i, k.at ?? 50),
    };
  }
  return { desk: o.desk !== 0, left: clamp(num(o.l, 288), COL_MIN, COL_MAX), right: clamp(num(o.r, 348), COL_MIN, COL_MAX), p };
}
export function keepDeck(st) {
  const p = {};
  for (const [id, a] of Object.entries(st.p)) p[id] = { o: a.open ? 1 : 0, s: a.side, h0: a.home, x: Math.round(a.x), y: Math.round(a.y), w: Math.round(a.w), h: Math.round(a.h), g: +a.grow.toFixed(3), f: a.fold ? 1 : 0, i: a.at };
  return JSON.stringify({ v: 1, desk: st.desk ? 1 : 0, l: Math.round(st.left), r: Math.round(st.right), p });
}

// Where a window `p` (`h` tall) stands to an edge it was let go of near: the glass's, or another window's, a gap away or in
// line with it. Each way by itself, and only within `NEAR` of it. (Pure, for its test.)
const NEAR = 14, GAP = 10;
export function standTo(p, h, others, box) {
  const best = (v, at) => { let b = v, far = NEAR + 0.01; for (const a of at) if (Math.abs(a - v) < far) { far = Math.abs(a - v); b = a; } return b; };
  const by = (a0, a1, b0, b1) => a0 < b1 + 40 && b0 < a1 + 40;   // (beside one another, or nearly)
  const xs = [box.left + GAP, box.right - p.w - GAP], ys = [box.top + GAP, box.bottom - h - GAP];
  for (const o of others) {
    if (by(p.y, p.y + h, o.y, o.y + o.h)) xs.push(o.x + o.w + GAP, o.x - p.w - GAP, o.x, o.x + o.w - p.w);
    if (by(p.x, p.x + p.w, o.x, o.x + o.w)) ys.push(o.y + o.h + GAP, o.y - h - GAP, o.y, o.y + o.h - h);
  }
  return { x: best(p.x, xs), y: best(p.y, ys) };
}

// `kinds`: { id: { title, side, first, at, w, h, show(body), hide(), full } }; `wide()`: whether there is room for a desk;
// `store`: { get, set } of the one line kept; `onChange(id)`: something opened, shut or moved;
// `from(id)`: where on the glass its glyph is (a rect), to come out of and go back into.
export function createDeck({ root, main, kinds, wide = () => false, store = null, onChange = () => {}, onWell = () => {}, less = () => false, from = () => null }) {
  const st = readDeck(store?.get?.(), kinds);
  const cols = { left: h('div.dk-col.left', { hidden: true }), right: h('div.dk-col.right', { hidden: true }) };
  const well = h('div.dk-well', { 'aria-hidden': 'true' });
  const layer = h('div.dk-layer');
  const seat = h('div.dk-seat', { hidden: true, 'aria-hidden': 'true' });   // where a panel let go now would stand
  cols.right.append(well);
  main.prepend?.(cols.left);
  if (cols.left.parentNode !== main) main.appendChild(cols.left);
  main.append(cols.right);
  root.append(layer);
  const made = new Map();   // id → { el, head, title, note, body }
  let desk = false, over = null, saving = 0, top = 1, gone = false;

  const save = () => { clearTimeout(saving); saving = setTimeout(() => { try { store?.set?.(keepDeck(st)); } catch { /* it is kept for as long as the page is */ } }, 250); };
  const flush = () => { if (saving) { clearTimeout(saving); saving = 0; try { store?.set?.(keepDeck(st)); } catch { /* the same */ } } };

  function make(id) {
    if (made.has(id)) return made.get(id);
    const k = kinds[id];
    const btn = (cls, title, ic, fn) => { const b = h('button.dk-btn.' + cls, { type: 'button', title, 'aria-label': `${title}: ${k.title}` }, glyph(ic)); b.addEventListener('click', fn); return b; };
    const title = h('b.dk-title', k.title), note = h('span.dk-note');
    const acts = h('span.dk-acts');
    const out = btn('dk-out', 'Pull it out into its own window', 'popout', () => float(id));
    const fold = btn('dk-fold', 'Fold it to its name', 'chevron', () => setFold(id, !st.p[id].fold));
    const shut = btn('dk-shut', 'Close', 'close', () => close(id, true));
    const head = h('div.dk-head', { tabindex: '0', role: 'group', 'aria-label': `${k.title}. Drag to move it; with the keyboard, arrows move a window and Enter pulls it out or puts it back` }, title, note, h('span.cv-grow'), acts, out, fold, shut);
    const body = h('div.dk-body');
    const size = h('i.dk-size', { 'aria-hidden': 'true' });
    const split = h('i.dk-split', { 'aria-hidden': 'true' });
    // (.cv-drawer: what the room's keys already leave alone, code-view.js onKey, and what the glass is drawn on)
    const el = h('div.cv-drawer.dk-panel.p-' + id, { hidden: true, role: 'region', 'aria-label': k.title }, head, body, size, split);
    const m = { id, el, head, title, note, body, acts, out, fold };
    made.set(id, m);
    head.addEventListener('pointerdown', (e) => grab(m, e));
    head.addEventListener('dblclick', (e) => { if (!e.target.closest?.('button')) setFold(id, !st.p[id].fold); });
    head.addEventListener('keydown', (e) => headKey(m, e));
    size.addEventListener('pointerdown', (e) => resize(m, e));
    split.addEventListener('pointerdown', (e) => divide(m, e));
    el.addEventListener('pointerdown', () => raise(m), true);
    return m;
  }

  // ---- where everything stands ------------------------------------------------------------------------------------
  const docked = (side) => Object.keys(kinds).filter((id) => st.p[id].open && st.p[id].side === side).sort((a, b) => st.p[a].at - st.p[b].at);
  function place(id) {
    const m = make(id), p = st.p[id];
    const floating = desk && p.side === 'float';
    m.el.classList.toggle('floating', floating);
    m.el.classList.toggle('folded', desk && p.fold);
    m.fold.setAttribute('aria-expanded', String(!p.fold));
    m.out.title = floating ? 'Put it back in its column' : 'Pull it out into its own window';
    if (floating) { m.el.style.flexGrow = ''; inside(p); seatAt(m); } else { m.el.style.width = m.el.style.height = m.el.style.transform = m.el.style.zIndex = ''; m.el.style.flexGrow = desk && !p.fold ? String(p.grow) : ''; }
  }
  // a window never lost: its head stays on the glass, whatever the window has become since
  function inside(p) {
    const W = window.innerWidth || 1200, H = window.innerHeight || 800;
    p.w = clamp(p.w, FLOAT_MIN_W, Math.max(FLOAT_MIN_W, W - 24)); p.h = clamp(p.h, FLOAT_MIN_H, Math.max(FLOAT_MIN_H, H - 24));
    p.x = clamp(p.x, 60 - p.w, W - 60); p.y = clamp(p.y, 4, H - 44);
  }
  function seatAt(m, tilt = 0) {
    const p = st.p[m.id];
    m.el.style.width = Math.round(p.w) + 'px';
    m.el.style.height = p.fold ? '' : Math.round(p.h) + 'px';
    m.el.style.transform = `translate3d(${Math.round(p.x)}px, ${Math.round(p.y)}px, 0)${tilt ? ` rotate(${tilt.toFixed(2)}deg)` : ''}`;
  }
  function raise(m) { if (st.p[m.id].side === 'float' && desk) m.el.style.zIndex = String(++top); }
  // Make a column's children exactly these, moving only what is out of place (a panel kept keeps its scroll and focus).
  function order(col, els) {
    let at = col.firstChild;
    for (const el of els) { if (el === at) at = at.nextSibling; else col.insertBefore(el, at); }
  }
  function lay() {
    if (gone) return;
    for (const side of SIDES) {
      const ids = desk ? docked(side) : side === 'right' && over ? [over] : [];
      for (const id of ids) place(id);
      const col = cols[side], els = ids.map((id) => made.get(id).el);
      // (a panel shut stays in the column, hidden, after the ones shown)
      order(col, side === 'right' ? [well, ...els] : els);
      ids.forEach((id, i) => made.get(id).el.classList.toggle('last', i === ids.length - 1));
      col.hidden = !(desk ? ids.length || side === 'right' : ids.length);
      col.style.width = desk ? st[side] + 'px' : '';
      col.classList.toggle('over', !desk);
      col.classList.toggle('bare', !ids.length);
    }
    if (desk) for (const id of Object.keys(kinds)) if (st.p[id].open && st.p[id].side === 'float') { place(id); const el = made.get(id).el; if (el.parentNode !== layer) layer.appendChild(el); }
    for (const [id, m] of made) m.el.hidden = !isOpen(id) && !m.going;
    well.hidden = !desk;
    light();
    onWell(desk ? well : null);
  }

  // ---- how it moves -------------------------------------------------------------------------------------------------
  const EASE = 'cubic-bezier(0.18, 0.9, 0.22, 1)';
  const moves = (el) => !less() && typeof el?.animate === 'function' && document.visibilityState !== 'hidden';
  const rectOf = (el) => el.getBoundingClientRect?.() || { left: 0, top: 0, width: 0, height: 0 };
  // Do `fn`, and let every panel that then stands somewhere else slide there from where it was.
  function moved(fn, but = null) {
    const were = new Map();
    if (desk && !less()) for (const [id, m] of made) if (id !== but && isOpen(id) && moves(m.el)) were.set(m, rectOf(m.el));
    fn();
    for (const [m, r] of were) {
      if (m.el.hidden) continue;
      const n = rectOf(m.el), dx = r.left - n.left, dy = r.top - n.top;
      if (Math.abs(dx) + Math.abs(dy) > 2) m.el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 360, easing: EASE });
    }
  }
  // out of its glyph, or back into it: from there, small, to where it stands
  function byGlyph(m, r) {
    const g = from(m.id), k = 0.12;
    if (!g || !g.width || !r.width) return [{ opacity: 0, translate: '0 14px', scale: '0.96' }, { opacity: 1, translate: '0 0', scale: '1' }];
    // (a window turns about its head and a docked panel about its middle: desk.css transform-origin)
    const oy = m.el.classList.contains('floating') ? 20 : r.height / 2;
    const dx = g.left + g.width / 2 - (r.left + r.width / 2), dy = g.top + g.height / 2 - (r.top + oy);
    return [{ opacity: 0, translate: `${dx}px ${dy}px`, scale: String(k) }, { opacity: 1, offset: 0.45 }, { opacity: 1, translate: '0 0', scale: '1' }];
  }
  function leave(m) {
    if (!desk || !moves(m.el)) return;
    const r = rectOf(m.el), c = m.el.classList.contains('floating') ? null : rectOf(m.el.parentNode);
    if (!r.width) return;
    m.going?.();
    const s = m.el.style;
    if (c) { s.position = 'absolute'; s.left = r.left - c.left + 'px'; s.top = r.top - c.top + 'px'; s.width = r.width + 'px'; s.height = r.height + 'px'; }
    s.pointerEvents = 'none'; m.el.inert = true;
    const a = m.el.animate(byGlyph(m, r).reverse().map((f) => ('offset' in f ? { ...f, offset: 0.55 } : f)), { duration: 240, easing: 'cubic-bezier(0.5, 0, 0.8, 0.4)', fill: 'forwards' });
    const done = () => { if (m.going !== done) return; m.going = null; a.cancel(); if (c) s.position = s.left = s.top = s.width = s.height = ''; s.pointerEvents = ''; m.el.inert = false; m.el.hidden = !isOpen(m.id); };
    m.going = done;
    a.onfinish = done;
  }
  // the orb's light on each panel comes from where the orb is
  function light() {
    if (!desk) return;
    const w = rectOf(well), x = w.left + w.width / 2, y = w.top + w.height / 2;
    for (const [id, m] of made) if (isOpen(id)) { const r = rectOf(m.el); m.el.style.setProperty?.('--lx', Math.round(x - r.left) + 'px'); m.el.style.setProperty?.('--ly', Math.round(y - r.top) + 'px'); }
  }

  // ---- open and shut ------------------------------------------------------------------------------------------------
  const isOpen = (id) => (desk ? !!st.p[id]?.open : over === id);
  function open(id, { focus = false } = {}) {
    if (!kinds[id]) return;
    const was = isOpen(id);
    made.get(id)?.going?.();
    if (desk) { st.p[id].open = true; if (st.p[id].fold) st.p[id].fold = false; save(); } else { const o = over; over = id; if (o && o !== id) { kinds[o].hide?.(); onChange(o); } }
    moved(lay, id);
    const m = make(id);
    if (!was) {
      if (desk && moves(m.el)) m.el.animate(byGlyph(m, rectOf(m.el)), { duration: 420, easing: EASE });
      else { m.el.classList.remove('in'); void m.el.offsetWidth; m.el.classList.add('in'); }
      raise(m);
      settle(m.title, m.title.dataset.said || kinds[id].title, { less: less(), force: true });
    }
    kinds[id].show?.(m.body);
    if (focus) (m.body.querySelector?.('input, textarea, button') || m.head).focus?.();
    onChange(id);
  }
  function close(id, byHand = false) {
    if (!isOpen(id)) return;
    const m = make(id);
    moved(() => { leave(m); if (desk) { st.p[id].open = false; save(); } else over = null; lay(); }, id);
    kinds[id].hide?.();
    onChange(id, byHand);
  }
  const toggle = (id, o) => (isOpen(id) ? close(id) : open(id, o));
  function setFold(id, on) { if (!desk) return; st.p[id].fold = !!on; save(); moved(lay); onChange(id); }
  // (`box`: where its window is to stand, for a panel that asks for room to read; without it, beside its column)
  function float(id, box = null) {
    const p = st.p[id], m = make(id);
    if (!desk) return;
    if (p.side === 'float') p.side = p.home;
    else {
      const r = m.el.getBoundingClientRect?.() || { left: 200, top: 120, width: 380, height: 420 };
      p.home = p.side; p.side = 'float'; p.x = r.left + (p.home === 'right' ? -60 : 60); p.y = r.top + 24; p.w = Math.max(FLOAT_MIN_W, r.width); p.h = clamp(r.height, 260, 560);
      if (box) Object.assign(p, box);
    }
    moved(lay); raise(m); save(); onChange(id);
  }

  // ---- a hand on it --------------------------------------------------------------------------------------------------
  function drag(e, { move, end }) {
    let last = e, raf = 0;
    const step = () => { raf = 0; move(last); };
    const on = (ev) => { if (ev.pointerId !== e.pointerId) return; last = ev; raf ||= requestAnimationFrame(step); };
    const off = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', on); window.removeEventListener('pointerup', off); window.removeEventListener('pointercancel', off);
      if (raf) { cancelAnimationFrame(raf); raf = 0; if (ev.type === 'pointerup') { last = ev; move(ev); } }
      document.body.classList.remove('dk-moving');
      end?.(ev);
    };
    window.addEventListener('pointermove', on); window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off);
    document.body.classList.add('dk-moving');
  }
  const near = (x) => { const W = window.innerWidth || 0; const l = cols.left.hidden ? 0 : cols.left.getBoundingClientRect().right, r = cols.right.hidden ? W : cols.right.getBoundingClientRect().left; return x < Math.max(l - 30, 64) ? 'left' : x > Math.min(r + 30, W - 64) ? 'right' : null; };
  // which panel of the column it would stand before
  function before(side, y, id) {
    for (const o of docked(side)) { if (o === id) continue; const r = made.get(o).el.getBoundingClientRect(); if (y < r.top + r.height / 2) return o; }
    return null;
  }
  function showSeat(side, y, id) {
    const b = side && before(side, y, id);
    seat.hidden = !side;
    if (!side) return;
    const col = cols[side]; col.hidden = false;
    if (b) { if (seat.nextSibling !== made.get(b).el) col.insertBefore(seat, made.get(b).el); } else { const last = docked(side).filter((o) => o !== id).at(-1); const ref = last ? made.get(last).el.nextSibling : side === 'right' ? well.nextSibling : col.firstChild; if (seat.parentNode !== col || (ref !== seat && seat.nextSibling !== ref)) col.insertBefore(seat, ref); }
  }
  function grab(m, e) {
    if (!desk || e.button || e.target.closest?.('button, input, select, a')) return;
    const p = st.p[m.id], x0 = e.clientX, y0 = e.clientY;
    let at0 = null, side = null, tilt = 0, px = x0; const trail = [];
    drag(e, {
      move: (ev) => {
        if (!at0) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return;
          if (p.side !== 'float') { const r = m.el.getBoundingClientRect(); p.home = p.side; p.side = 'float'; p.w = clamp(r.width, FLOAT_MIN_W, 460); p.h = p.fold ? p.h : clamp(r.height, 220, 520); p.x = r.left + Math.max(0, x0 - r.left - p.w + 40); p.y = r.top; lay(); }
          at0 = { x: p.x, y: p.y }; raise(m); m.el.classList.add('held');
        }
        p.x = at0.x + ev.clientX - x0; p.y = Math.max(4, at0.y + ev.clientY - y0);
        trail.push([ev.timeStamp || 0, ev.clientX, ev.clientY]); if (trail.length > 6) trail.shift();
        tilt = less() ? 0 : tilt * 0.8 + clamp((ev.clientX - px) * 0.05, -2.4, 2.4) * 0.2; px = ev.clientX;
        side = near(ev.clientX); showSeat(side, ev.clientY, m.id);
        seatAt(m, tilt);
      },
      end: (ev) => {
        if (!at0) return;
        m.el.classList.remove('held');
        if (side && ev.type === 'pointerup') {
          const b = before(side, ev.clientY, m.id);
          const ids = docked(side).filter((o) => o !== m.id);
          ids.splice(b ? ids.indexOf(b) : ids.length, 0, m.id);
          p.side = p.home = side;
          ids.forEach((id, i) => { st.p[id].at = i; });
        }
        seat.hidden = true; seat.remove();
        if (p.side === 'float' && ev.type === 'pointerup') settleAt(m, p, trail, ev);
        else moved(lay);
        save(); onChange(m.id);
      },
    });
  }
  // Let go of while it moves, it goes on as far as a thing on ice would; it comes to rest whole inside the frame (what is
  // under the frame's edge is behind the bar), unless it was carried more than half out, which is a hand putting it away;
  // near an edge of the frame or of another window it stands to it. Where it will be is settled at once, and it slides there.
  function settleAt(m, p, trail, ev) {
    const [t0, x0, y0] = trail[0] || [0, 0, 0], dt = (ev.timeStamp || 0) - t0;
    const r = rectOf(main), box = r.width > 200 && r.height > 200 ? { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height } : { left: 0, top: 0, right: window.innerWidth || 1200, bottom: window.innerHeight || 800 };
    const x = p.x, y = p.y, h2 = p.fold ? 42 : p.h, idle = (ev.timeStamp || 0) - (trail.at(-2)?.[0] ?? 0) > 90;
    const way = (d) => (less() || idle || dt < 8 ? 0 : clamp((d / dt) * 170, -420, 420));
    const whole = (v, size, a, b, thrown) => (size > b - a - 2 * GAP || (!thrown && (v + size / 2 < a || v + size / 2 > b)) ? v : clamp(v, a + GAP, b - size - GAP));
    const vx = way(ev.clientX - x0), vy = way(ev.clientY - y0);
    p.x = whole(x + vx, p.w, box.left, box.right, !!vx); p.y = whole(y + vy, h2, box.top, box.bottom, !!vy);
    Object.assign(p, standTo(p, h2, Object.keys(kinds).filter((o) => o !== m.id && isOpen(o) && st.p[o].side === 'float').map((o) => ({ ...st.p[o], h: st.p[o].fold ? 42 : st.p[o].h })), box));
    lay();
    if (moves(m.el) && Math.hypot(p.x - x, p.y - y) > 1) m.el.animate([{ translate: `${x - p.x}px ${y - p.y}px` }, { translate: '0 0' }], { duration: 300 + Math.min(320, Math.hypot(p.x - x, p.y - y) * 1.4), easing: 'cubic-bezier(0.12, 0.8, 0.2, 1)' });
  }
  function resize(m, e) {
    if (!desk || e.button || st.p[m.id].side !== 'float') return;
    e.preventDefault(); e.stopPropagation();
    const p = st.p[m.id], w0 = p.w, h0 = p.h;
    m.el.classList.add('held');
    drag(e, { move: (ev) => { p.w = w0 + ev.clientX - e.clientX; p.h = h0 + ev.clientY - e.clientY; inside(p); seatAt(m); }, end: () => { m.el.classList.remove('held'); light(); save(); } });
  }
  // the line between two panels of a column: what one gives the other takes
  function divide(m, e) {
    if (!desk || e.button) return;
    const ids = docked(st.p[m.id].side), next = ids.slice(ids.indexOf(m.id) + 1).find((id) => !st.p[id].fold);
    if (!next || st.p[m.id].fold) return;
    e.preventDefault(); e.stopPropagation();
    const a = st.p[m.id], b = st.p[next], n = made.get(next);
    const ha = m.el.getBoundingClientRect().height, hb = n.el.getBoundingClientRect().height, sum = a.grow + b.grow;
    drag(e, { move: (ev) => { const f = clamp((ha + ev.clientY - e.clientY) / (ha + hb), 0.12, 0.88); a.grow = sum * f; b.grow = sum * (1 - f); m.el.style.flexGrow = String(a.grow); n.el.style.flexGrow = String(b.grow); }, end: save });
  }
  for (const side of SIDES) {
    const grip = h('i.dk-grip', { 'aria-hidden': 'true' });
    grip.addEventListener('pointerdown', (e) => {
      if (!desk || e.button) return;
      e.preventDefault();
      const w0 = st[side], dir = side === 'left' ? 1 : -1;
      // (never past what leaves the conversation its width)
      const most = Math.max(COL_MIN, Math.min(COL_MAX, main.getBoundingClientRect().width - (cols[side === 'left' ? 'right' : 'left'].hidden ? 0 : st[side === 'left' ? 'right' : 'left']) - 420));
      drag(e, { move: (ev) => { st[side] = clamp(w0 + dir * (ev.clientX - e.clientX), COL_MIN, most); cols[side].style.width = st[side] + 'px'; onWell(well); }, end: save });
    });
    cols[side].append(grip);
  }
  function headKey(m, e) {
    if (e.target !== m.head || !desk) return;
    const p = st.p[m.id], by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); float(m.id); m.head.focus?.(); return; }
    if (!by || p.side !== 'float') return;
    e.preventDefault();
    if (e.shiftKey) { p.w += by[0] * 24; p.h += by[1] * 24; } else { p.x += by[0] * 24; p.y += by[1] * 24; }
    inside(p); seatAt(m); save();
  }

  // ---- the desk, or the room around the orb ---------------------------------------------------------------------------
  function fit() {
    const want = st.desk && !!wide();
    if (want !== desk) {
      const was = over;
      desk = want; over = null;
      document.body.classList.toggle('kode-desk', desk);
      if (was) kinds[was].hide?.();
      lay();
      if (desk) {
        const shown = Object.keys(kinds).filter((id) => st.p[id].open);
        for (const id of shown) kinds[id].show?.(make(id).body);
        // (the desk comes together: one after another, from the sides they stand on)
        shown.forEach((id, i) => { const m = made.get(id), x = st.p[id].side === 'left' ? -26 : 26; if (moves(m.el)) m.el.animate([{ opacity: 0, translate: `${x}px 0`, scale: '0.985' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 520, delay: 60 + i * 55, easing: EASE, fill: 'backwards' }); });
      }
      onChange(null);
    } else lay();
  }
  function setDesk(on) { st.desk = !!on; save(); fit(); }
  // the light that goes with the pointer: one, in whichever panel it is over
  const glint = h('i.dk-glint', { 'aria-hidden': 'true' });
  let lit = null, litAt = null, litRaf = 0;
  function shine() {
    litRaf = 0;
    const el = litAt?.target?.closest?.('.dk-panel') || null;
    if (el !== lit) { lit = el; if (el) el.prepend(glint); else glint.remove(); }
    if (!lit || document.body.classList.contains('dk-moving')) return;
    const r = rectOf(lit);
    glint.style.transform = `translate3d(${Math.round(litAt.clientX - r.left - 170)}px, ${Math.round(litAt.clientY - r.top - 170)}px, 0)`;
  }
  const onPoint = (e) => { if (!desk || e.pointerType === 'touch' || less()) return; litAt = e; litRaf ||= requestAnimationFrame(shine); };
  root.addEventListener?.('pointermove', onPoint, { passive: true });
  const onSize = () => fit();
  window.addEventListener('resize', onSize);
  lay();   // (the room calls fit() once it can fill what stands open)

  return {
    open, close, toggle, isOpen, setFold, float, setDesk, fit, flush,
    light,
    floats: (id) => desk && st.p[id].side === 'float',
    get over() { return desk ? null : over; },   // the one standing over the conversation, in a narrower window
    get desk() { return desk; }, get wants() { return st.desk; },
    body: (id) => make(id).body,
    acts: (id) => make(id).acts,
    // a panel's name and what is said beside it (how many are live); a new word settles into its place
    say(id, title, note = '') { const m = make(id); if (m.title.dataset.said !== title) { m.title.dataset.said = title; settle(m.title, title, { less: less() }); } if (m.note.dataset.said !== note) { m.note.dataset.said = note; settle(m.note, note, { less: less() }); } },
    shown: () => Object.keys(kinds).filter(isOpen),
    destroy() { flush(); gone = true; root.removeEventListener?.('pointermove', onPoint); if (litRaf) cancelAnimationFrame(litRaf); window.removeEventListener('resize', onSize); document.body.classList.remove('kode-desk', 'dk-moving'); for (const id of Object.keys(kinds)) if (isOpen(id)) kinds[id].hide?.(); onWell(null); },
  };
}
