// WHAT WAS PUT IN THE MESSAGE BOX, over a reload (27 Dec 2026; test/kept-files.test.mjs). The words came back (ship.js, WHERE
// THE PAGE WAS), and the pictures and files beside them did not. They are too large for the tab's own small store and too
// slow to write as a page goes, so each is written as it joins the message, in this browser's database, and taken out as
// it is sent or removed.
//
// THEY DO NOT STAY BEHIND. Each is written locked (AES-GCM), and the key is in the page alone until it goes, and then only in
// the note the tab keeps: a few minutes, for the same account, gone with the tab or a sign-out. What a closed tab leaves in
// the database nobody can read, and it is swept the next time kode is opened. Nothing is sent anywhere.
const DB = 'y3k-kode-box', ROWS = 'rows', SWEEP_MS = 12 * 3600_000;
export const KEPT_CHARS = 60 * 1024 * 1024;   // all of them together; past it one is in the message as ever, and only not kept
const done = (rq) => new Promise((yes, no) => { rq.onsuccess = () => yes(rq.result); rq.onerror = () => no(rq.error); });
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join(''), unhex = (s) => Uint8Array.from(s.match(/../g) || [], (x) => parseInt(x, 16));

export function createKeptFiles({ db = globalThis.indexedDB, crypto = globalThis.crypto, now = () => Date.now() } = {}) {
  let opened = null, raw = null, key = null, n = 0;
  const held = new Map();   // id → its size, in the order they joined
  const open = () => (opened ||= new Promise((yes, no) => {
    const rq = db.open(DB, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(ROWS, { keyPath: 'id' });
    rq.onsuccess = () => { rq.result.onversionchange = () => { rq.result.close(); opened = null; }; yes(rq.result); };
    rq.onerror = () => no(rq.error); rq.onblocked = () => no(new Error('blocked'));
  }).catch((e) => { opened = null; throw e; }));
  const rows = async (mode = 'readonly') => (await open()).transaction(ROWS, mode).objectStore(ROWS);
  const lockOf = () => (key ||= crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']));
  return {
    // One joins the message: its id now, and its writing after. (No database, no room, a private window: it is only not kept.)
    put(a) {
      const size = (a.data || '').length; let sum = size; for (const s of held.values()) sum += s;
      if (!db || !crypto?.subtle || sum > KEPT_CHARS) return null;
      raw ||= crypto.getRandomValues(new Uint8Array(32));
      const id = `${hex(crypto.getRandomValues(new Uint8Array(8)))}-${++n}`; held.set(id, size);
      const { kind, name, mediaType, data, seq } = a, words = new TextEncoder().encode(JSON.stringify({ kind, name, mediaType, data, size: a.size, seq }));
      this.last = (async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12)), box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lockOf(), words);
        if (!held.has(id)) return;   // (sent or removed meanwhile)
        await done((await rows('readwrite')).put({ id, at: now(), iv, box }));
        if (!held.has(id)) await done((await rows('readwrite')).delete(id));
      })().catch(() => { held.delete(id); });
      return id;
    },
    drop(id) { if (id && held.delete(id)) rows('readwrite').then((r) => r.delete(id)).catch(() => {}); },
    // what the tab's note says of them, as the page goes: { key, ids }, or null when there are none
    note: () => (raw && held.size ? { key: hex(raw), ids: [...held.keys()] } : null),
    // back from a reload: those of the note, which stay kept for the next one
    async take(note) {
      if (!db || !crypto?.subtle || !/^[0-9a-f]{64}$/.test(note?.key || '') || !Array.isArray(note.ids)) return [];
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
    async sweep() { try { for (const r of await done((await rows()).getAllKeys())) { if (held.has(r)) continue; const x = await done((await rows()).get(r)); if (x && !(now() - x.at < SWEEP_MS && x.at <= now())) await done((await rows('readwrite')).delete(r)); } } catch { /* nothing is kept */ } },
  };
}
