// WHAT WAS PUT IN THE MESSAGE BOX, over a reload (27 Dec 2026; test/kept-files.test.mjs). The words came back (ship.js, WHERE
// THE PAGE WAS), and the pictures and files beside them did not. They are too large for the tab's own small store and too
// slow to write as a page goes, so each is written as it joins the message, in this browser's database, and taken out as
// it is sent or removed.
//
// THEY DO NOT STAY BEHIND. Each is written locked (AES-GCM), and the key is in the page alone until it goes, and then only in
// the note the tab keeps: a few minutes, for the same account, gone with the tab. A sign-out, or another account coming in,
// deletes the whole database (brain.js forgetWait), and a page whose account has left opens it no more (ship.js hasLeft).
// What a closed tab leaves nobody can read, and it is swept (sweepKept): as kode is opened, and five minutes after any page
// of the site is, if there is such a database at all (main.js). Nothing is sent anywhere.
import { hasLeft } from '../ship.js';
export const DB = 'y3k-kode-box', TAB = 'y3k-kode-box:';
const ROWS = 'rows', OLD_MS = 12 * 3600_000, SOON_MS = 5 * 60_000;
export const KEPT_CHARS = 60 * 1024 * 1024;   // all of them together; past it one is in the message as ever, and only not kept
const done = (rq) => new Promise((yes, no) => { rq.onsuccess = () => yes(rq.result); rq.onerror = () => no(rq.error); });
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(''), unhex = (s) => Uint8Array.from(s.match(/../g) || [], (x) => parseInt(x, 16));

// …opened, and let go of the moment somebody deletes it: `gone` is then told, and it is not opened again from there
const opening = (db, gone) => new Promise((yes, no) => {
  const rq = db.open(DB, 1);
  rq.onupgradeneeded = () => rq.result.createObjectStore(ROWS, { keyPath: 'id' });
  rq.onsuccess = () => { rq.result.onversionchange = () => { rq.result.close(); gone(); }; yes(rq.result); };
  rq.onerror = () => no(rq.error); rq.onblocked = () => no(new Error('blocked'));
});
// What no open tab holds any more is taken out. A tab that has something kept holds a lock by its name for as long as its
// page stands (`tab`, in each row), and a page loading again lets go of it for a moment: so a row goes only when it was
// nobody's at two looks a minute apart. A browser that cannot say what is held waits twelve hours instead.
export async function sweepKept({ db = globalThis.indexedDB, locks = globalThis.navigator?.locks, now = () => Date.now(), pause = () => new Promise((r) => setTimeout(r, 60_000)) } = {}) {
  let d = null, gone = false;
  try {
    const all = async () => { d = await opening(db, () => { gone = true; }); try { return await done(d.transaction(ROWS).objectStore(ROWS).getAll()); } finally { if (!gone) d.close(); } };
    const free = async () => { const held = locks?.query ? new Set((await locks.query()).held.map((l) => l.name)) : null; return (await all()).filter((x) => { const age = now() - x.at; return age < 0 || age >= OLD_MS ? !held?.has(TAB + x.tab) : held && age >= SOON_MS && !held.has(TAB + x.tab); }).map((x) => x.id); };
    const first = await free(); if (!first.length || gone) return 0;
    await pause(); if (gone || hasLeft()) return 0;
    const still = new Set(await free()), out = first.filter((id) => still.has(id)); if (!out.length || gone) return 0;
    d = await opening(db, () => { gone = true; });
    try { const r = d.transaction(ROWS, 'readwrite').objectStore(ROWS); for (const id of out) await done(r.delete(id)); } finally { d.close(); }
    return out.length;
  } catch { return 0; }   // (nothing is kept)
}

export function createKeptFiles({ db = globalThis.indexedDB, crypto = globalThis.crypto, locks = globalThis.navigator?.locks, now = () => Date.now() } = {}) {
  let opened = null, raw = null, key = null, n = 0, tab = '', gone = false;
  const held = new Map();   // id → its size, in the order they joined
  const open = () => { if (gone || hasLeft()) return Promise.reject(new Error('over')); return (opened ||= opening(db, () => { gone = true; held.clear(); }).catch((e) => { opened = null; throw e; })); };
  const hold = (name) => { if (tab) return; tab = name; try { locks?.request?.(TAB + tab, () => new Promise(() => {}))?.catch?.(() => {}); } catch { /* the twelve hours, then */ } };
  const rows = async (mode = 'readonly') => (await open()).transaction(ROWS, mode).objectStore(ROWS);
  const lockOf = () => (key ||= crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']));
  return {
    // One joins the message: its id now, and its writing after. (No database, no room, a private window: it is only not kept.)
    put(a) {
      const size = (a.data || '').length; let sum = size; for (const s of held.values()) sum += s;
      if (gone || !db || !crypto?.subtle || sum > KEPT_CHARS) return null;
      hold(hex(crypto.getRandomValues(new Uint8Array(8))));
      raw ||= crypto.getRandomValues(new Uint8Array(32));
      const id = `${hex(crypto.getRandomValues(new Uint8Array(8)))}-${++n}`; held.set(id, size);
      const { kind, name, mediaType, data, seq } = a, words = new TextEncoder().encode(JSON.stringify({ kind, name, mediaType, data, size: a.size, seq }));
      this.last = (async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lockOf(), words);
        if (!held.has(id)) return;   // (sent or removed meanwhile)
        await done((await rows('readwrite')).put({ id, tab, at: now(), iv, box }));
        if (!held.has(id)) await done((await rows('readwrite')).delete(id));
      })().catch(() => { held.delete(id); });
      return id;
    },
    drop(id) { if (id && held.delete(id)) rows('readwrite').then((r) => r.delete(id)).catch(() => {}); },
    // what the tab's note says of them, as the page goes: { key, tab, ids }, or null when there are none
    note: () => (raw && held.size ? { key: hex(raw), tab, ids: [...held.keys()] } : null),
    // back from a reload: those of the note, which stay kept for the next one
    async take(note) {
      if (!db || !crypto?.subtle || !/^[0-9a-f]{64}$/.test(note?.key || '') || !Array.isArray(note.ids)) return [];
      if (/^[0-9a-f]{16}$/.test(note.tab || '')) hold(note.tab);   // (the same tab, by the same name)
      if (!raw) { raw = unhex(note.key); key = null; }
      const lock = await crypto.subtle.importKey('raw', unhex(note.key), 'AES-GCM', false, ['decrypt']).catch(() => null), out = [];
      for (const id of lock ? note.ids.slice(0, 2000) : []) {
        try {
          const r = await done((await rows()).get(String(id))); if (!r) continue;
          const a = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.iv }, lock, r.box)));
          held.set(id, (a.data || '').length); out.push({ ...a, kept: id });
        } catch { /* not this tab's, or gone */ }
      }
      return out;
    },
  };
}
