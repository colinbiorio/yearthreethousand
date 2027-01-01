// SENT TO A PRESENCE — from the phone, or from anywhere (31 Dec 2026). Its person asked for a way to hand it a link, a
// note or a picture from the phone, and to find that it has seen it when they are back at the laptop. This is the tray
// those wait in: one per presence, kept in DATA_DIR beside the checklist (checklist.mjs is the model). The door is in
// server.mjs (/api/sent); what the room gets of a thing (a clipping, a text on its shelf) is done there and only
// written down here; the coder reads the tray in its memory and through its own tool (y3k-code/orb.mjs, `sent`).
//
// WHAT IS KEPT OF ONE: its number, which never changes (as on the checklist); when; how it came (typed on the page, a
// share sheet, a ?send= link) and from a phone or a computer; the note; the links found in it; its pictures; what the
// room got of it; and when kode saw it.
//
// PICTURES ARE FILES OF THEIR OWN (DATA_DIR/.sent/<id>.jpg), never inside the JSON: every store is copied whole once an
// hour (safekeep.mjs), and read whole at every boot. A folder whose name begins with a dot is never served as a file
// (server.mjs, the static handler), so the only way to one is the owner's own door.
//
// THE CAPS, all of them here. A full tray lets its oldest SEEN things go first; one the presence has not seen yet is
// never dropped for a new one: the send is refused and says so.
import crypto from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, mkdirSync, readdirSync, unlinkSync, statSync, statfsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { looksSecret } from './code-handoff.mjs';

const DATA_DIR = process.env.DATA_DIR || fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');
const FILE = join(DATA_DIR, '.sent.json');
const PIC_DIR = join(DATA_DIR, '.sent');

export const NOTE_MAX = 4000;                 // characters in one note
export const ITEMS_MAX = 60;                  // things in one presence's tray
export const LINKS_MAX = 8;                   // links found in one note
export const PICS_MAX = 4;                    // pictures with one thing
export const PIC_BYTES = 600 * 1024;          // one picture: the page makes it about 1600 px and a few hundred KB first
export const MINE_BYTES = 12 * 1024 * 1024;   // one presence's pictures in all
export const ALL_BYTES = 96 * 1024 * 1024;    // everybody's pictures, of the disk's gigabyte
export const ALL_CHARS = 4_000_000;           // everybody's notes: the store is written whole at each change (library.mjs GLOBAL_CAP)
export const DISK_FLOOR = 200 * 1024 * 1024;  // no picture is kept with less than this free: the hourly copies stop at 100 MB (safekeep.mjs)
export const PER_DAY = { send: 60, ask: 3000 };   // a day, per presence: things sent; and removals and marks (server.mjs)
export const VIAS = ['typed', 'share', 'link'];

let store = {};   // { [presenceId]: { next, items: [{ n, t, via, from, note, links, pics: [{ id, bytes }], room, seen }] } }
let read = false;
try {
  const parsed = JSON.parse(readFileSync(FILE, 'utf8'));
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) { store = parsed; read = true; }
} catch { /* nothing sent yet */ }

// Kept before it is said to be: a change the disk refused is not a change.
function persist(next) {
  try {
    const tmp = FILE + '.tmp';
    writeFileSync(tmp, JSON.stringify(next));
    renameSync(tmp, FILE);
    store = next;
    return true;
  } catch (e) { console.error('[sent] could not persist:', e.message); return false; }
}

const trayOf = (id) => (Object.hasOwn(store, id) && Array.isArray(store[id]?.items) ? store[id] : { next: 1, items: [] });
const picFile = (id) => join(PIC_DIR, `${id}.jpg`);
const unlinkQuiet = (id) => { try { unlinkSync(picFile(id)); } catch { /* already gone */ } };
const picBytes = (items) => items.reduce((n, it) => n + (it.pics || []).reduce((m, p) => m + (p.bytes || 0), 0), 0);
const noteChars = (items) => items.reduce((n, it) => n + (it.note || '').length, 0);
const everyone = (f) => Object.values(store).reduce((n, tray) => n + f(Array.isArray(tray?.items) ? tray.items : []), 0);
// A picture no thing points to (the server stopped between the file and the list) is taken away at the start, and only
// when the list itself was read: one that could not be read is set aside for a hand to mend (hull.mjs), pictures and all.
if (read) try {
  const known = new Set(Object.values(store).flatMap((tray) => (Array.isArray(tray?.items) ? tray.items : []).flatMap((it) => (it.pics || []).map((p) => p.id))));
  for (const f of readdirSync(PIC_DIR)) { const id = f.replace(/\.jpg$/, ''); if (f.endsWith('.jpg') && !known.has(id)) unlinkQuiet(id); }
} catch { /* no pictures yet */ }
const freeBytes = () => { try { const d = statfsSync(DATA_DIR); return d.bavail * d.bsize; } catch { return Infinity; } };   // a disk that cannot be asked is not refused for it: ALL_BYTES still holds

// WHAT CANNOT BE SEEN IS NOT KEPT. A note may have come through a link somebody else wrote (?send=), and its person
// reads it whole before sending: so nothing in it may be invisible to them and legible to a model. Out go the control
// characters, the ones that turn the reading direction around, the zero-width ones, the "tag" letters and the variation
// selectors that can carry a hidden text. The joiners that scripts and emoji are written with (U+200C, U+200D) and the
// emoji selectors (U+FE0E, U+FE0F) stay. The page shows the same cleaned text (src/send-ops.mjs has this rule too).
const UNSEEN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F­؜᠎​‎‏‪-‮⁠-⁯︀-︍﻿￹-￻]|\uDB40[\uDC00-\uDDEF]/g;
export function cleanNote(s) {
  return String(s ?? '').replace(/\r\n?/g, '\n').replace(UNSEEN, '').replace(/[\u200C\u200D]{2,}/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

// The links in a note: http and https only, a real host, each once, in the order written.
export function linksIn(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(/https?:\/\/[^\s<>"'`\\^{}|]+/gi)) {
    const u = m[0].replace(/[.,;:!?)\]…]+$/, '');
    if (u.length > 1000 || out.includes(u)) continue;
    try { const p = new URL(u); if (!/^https?:$/.test(p.protocol) || !p.hostname.includes('.')) continue; } catch { continue; }
    out.push(u);
    if (out.length >= LINKS_MAX) break;
  }
  return out;
}
const withoutLinks = (text) => String(text).replace(/https?:\/\/[^\s<>"'`\\^{}|]+/gi, ' ');
export const isJpeg = (b) => Buffer.isBuffer(b) && b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF;

/** One presence's tray, oldest first. */
export const listFor = (presenceId) => structuredClone(trayOf(presenceId).items);
export const itemOf = (presenceId, n) => { const it = trayOf(presenceId).items.find((x) => x.n === Number(n)); return it ? structuredClone(it) : null; };

// → { ok, item, dropped } or { ok: false, why }: 'empty', 'long', 'pics' (too many), 'pic' (not a small JPEG), 'secret'
// (a key or a password: it would ride in the coder's memory, where the checklist refuses one too; a link is not judged,
// its long runs are what links are made of), 'full' (the tray, and nothing in it has been seen), 'pics-full' (this
// presence's pictures), 'house-full' (everybody's), 'disk'.
export function add(presenceId, { note = '', via = 'typed', from = 'computer', pics = [] } = {}, { now = Date.now(), free = freeBytes } = {}) {
  if (!presenceId) return { ok: false, why: 'none' };
  const text = cleanNote(note);
  if (text.length > NOTE_MAX) return { ok: false, why: 'long' };
  if (!Array.isArray(pics) || pics.length > PICS_MAX) return { ok: false, why: 'pics' };
  for (const b of pics) if (!isJpeg(b) || b.length > PIC_BYTES) return { ok: false, why: 'pic' };
  if (!text && !pics.length) return { ok: false, why: 'empty' };
  if (looksSecret(withoutLinks(text))) return { ok: false, why: 'secret' };
  const tray = trayOf(presenceId), items = tray.items.slice(), drop = [];
  while (items.length >= ITEMS_MAX) {
    const i = items.findIndex((it) => it.seen?.kode);
    if (i < 0) return { ok: false, why: 'full' };
    drop.push(...items.splice(i, 1));
  }
  const bytes = pics.reduce((n, b) => n + b.length, 0);
  if (bytes) {
    while (picBytes(items) + bytes > MINE_BYTES) {
      const i = items.findIndex((it) => it.seen?.kode && it.pics?.length);
      if (i < 0) return { ok: false, why: 'pics-full' };
      drop.push(...items.splice(i, 1));
    }
    if (everyone(picBytes) - picBytes(drop) + bytes > ALL_BYTES || free() < DISK_FLOOR + bytes) return { ok: false, why: 'house-full' };
  }
  if (everyone(noteChars) - noteChars(drop) + text.length > ALL_CHARS) return { ok: false, why: 'house-full' };
  const kept = [];
  try {
    if (pics.length) mkdirSync(PIC_DIR, { recursive: true });
    for (const b of pics) { const id = crypto.randomUUID(); writeFileSync(picFile(id), b, { flag: 'wx', mode: 0o600 }); kept.push({ id, bytes: b.length }); }
  } catch (e) { console.error('[sent] could not keep a picture:', e.message); for (const k of kept) unlinkQuiet(k.id); return { ok: false, why: 'disk' }; }
  const item = { n: tray.next, t: now, via: VIAS.includes(via) ? via : 'typed', from: from === 'phone' ? 'phone' : 'computer', note: text, links: linksIn(text), pics: kept, room: null, seen: {} };
  if (!persist({ ...store, [presenceId]: { next: tray.next + 1, items: [...items, item] } })) { for (const k of kept) unlinkQuiet(k.id); return { ok: false, why: 'disk' }; }
  for (const d of drop) for (const k of d.pics || []) unlinkQuiet(k.id);
  return { ok: true, item: structuredClone(item), dropped: drop.map((d) => d.n) };
}

const change = (presenceId, f) => {
  const tray = trayOf(presenceId), items = structuredClone(tray.items), r = f(items);
  if (!r) return { ok: false, why: 'none' };
  return persist({ ...store, [presenceId]: { next: tray.next, items: r.items || items } }) ? { ok: true, ...r.says } : { ok: false, why: 'disk' };
};

/** Its person takes one out, with its pictures. (What the room already has of it is the room's: server.mjs.) */
export function remove(presenceId, n) {
  let gone = null;
  const r = change(presenceId, (items) => { const i = items.findIndex((it) => it.n === Number(n)); if (i < 0) return null; [gone] = items.splice(i, 1); return { says: { n: gone.n } }; });
  if (r.ok) for (const k of gone.pics || []) unlinkQuiet(k.id);
  return r;
}

/** Seen in kode, now: the first time is the one kept. → { ok, seen: [numbers newly marked] } */
export function markSeen(presenceId, ns, now = Date.now()) {
  const want = new Set((Array.isArray(ns) ? ns : [ns]).map(Number).filter((n) => Number.isInteger(n) && n > 0));
  const there = trayOf(presenceId).items.filter((it) => want.has(it.n));
  if (!there.length) return { ok: false, why: 'none' };
  const newly = there.filter((it) => !it.seen?.kode).map((it) => it.n);
  if (!newly.length) return { ok: true, seen: [] };   // nothing to write
  const r = change(presenceId, (items) => { for (const it of items) if (newly.includes(it.n)) it.seen = { ...(it.seen || {}), kode: now }; return { says: {} }; });
  return r.ok ? { ok: true, seen: newly } : r;
}

/** What the room got of it (server.mjs does the giving): 'clip', 'shelf', 'start' (the beginning only) or 'none'. */
export function noteRoom(presenceId, n, how, now = Date.now()) {
  return change(presenceId, (items) => { const it = items.find((x) => x.n === Number(n)); if (!it) return null; it.room = { how: ['clip', 'shelf', 'start'].includes(how) ? how : 'none', t: now }; return { says: {} }; });
}

const cut = (s, max) => { const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; };
const stamp = (t) => { const d = new Date(t).toISOString(); return `${d.slice(0, 10)} ${d.slice(11, 16)} UTC`; };
export const howItCame = (it) => (it.via === 'typed' ? `typed on their ${it.from}` : it.via === 'share' ? `shared from another app on their ${it.from}` : `through a link opened on their ${it.from}`);
const picsOf = (it) => (it.pics?.length ? ` [${it.pics.length} picture${it.pics.length === 1 ? '' : 's'}]` : '');

/** One line of one thing, as the coder reads it: number, when, how it came, the note cut to `max`. */
export const lineOf = (it, max = 280) => `#${it.n} · ${stamp(it.t)} · ${howItCame(it)}${picsOf(it)}${it.note ? ': ' + cut(it.note, max) : ''}`;

/** What kode has not seen yet, for the coder's memory: newest last, each cut, a count of the rest ('' when nothing waits). */
export function unseenText(presenceId, max = 2400) {
  const waiting = trayOf(presenceId).items.filter((it) => !it.seen?.kode);
  if (!waiting.length) return '';
  const lines = [];
  let room = max - 60;
  for (let i = waiting.length - 1; i >= 0; i--) {   // from the newest back, while there is room
    const line = lineOf(waiting[i]);
    if (line.length + 1 > room) break;
    lines.unshift(line); room -= line.length + 1;
  }
  const more = waiting.length - lines.length;
  return (more ? `(${more} older, not shown here)\n` : '') + lines.join('\n');
}
/** The number of the newest one kode has not seen (0 when nothing waits): it only grows when something new has come. */
export const unseenTop = (presenceId) => trayOf(presenceId).items.filter((it) => !it.seen?.kode).at(-1)?.n || 0;

/** One whole, as the coder's tool opens it. */
export function wholeText(it) {
  return [`#${it.n} · ${stamp(it.t)} · ${howItCame(it)}`, it.note || '(no note)', it.links?.length ? 'links: ' + it.links.join(' ') : '', it.pics?.length ? `${it.pics.length} picture${it.pics.length === 1 ? '' : 's'}` : ''].filter(Boolean).join('\n');
}

/** A picture's file for its owner's door: { file, size } or null. The id must be one of this presence's own. */
export function picOf(presenceId, id) {
  if (!/^[0-9a-f-]{36}$/.test(String(id)) || !trayOf(presenceId).items.some((it) => (it.pics || []).some((p) => p.id === id))) return null;
  try { const st = statSync(picFile(id)); return st.isFile() && st.size ? { file: picFile(id), size: st.size } : null; } catch { return null; }
}

// with the account: what these presences were sent is gone, pictures first
export function forget(presenceIds) {
  const next = { ...store };
  for (const id of presenceIds || []) {
    for (const it of trayOf(id).items) for (const k of it.pics || []) unlinkQuiet(k.id);
    delete next[id];
  }
  return persist(next);
}
