// WHAT IS SENT TO A PRESENCE, AS BOTH SIDES READ IT (31 Dec 2026). The rules the page (src/send.js) and the site
// (sent.mjs) must agree on, in one file that both run, as src/checklist-ops.mjs is for the checklist: how a note is
// cleaned, what a link is, what a link or a share carried in, and when a press may send. No DOM and no node here.

export const NOTE_MAX = 4000;          // characters in one note
export const LINKS_MAX = 8;            // links found in one note
export const PICS_MAX = 4;             // pictures with one thing
export const PIC_BYTES = 600 * 1024;   // one picture, at the most the site keeps
export const PIC_SIDE = 1600;          // the page redraws a picture to this on its long side (src/picture.js)…
export const PIC_AIM = 450 * 1024;     // …and to about this size, before it is sent
export const VIAS = ['typed', 'share', 'link'];
export const ARM_MS = 1200;            // a box filled from outside cannot be sent before it has been in front of the person this long

// WHAT CANNOT BE SEEN IS NOT KEPT. A note may have been filled in by a link somebody else wrote (?send=), and its person
// reads it whole before sending: so nothing in it may be invisible to them and legible to a model. Out go the control
// characters, the format characters (the ones that turn the reading direction around, the zero-width ones, the "tag"
// letters that spell a hidden text), private-use and broken characters, the fillers that draw as nothing, and the
// variation selectors that can carry hidden bytes. What stays of those: the line break and the tab, one joiner between
// letters (U+200C, U+200D: scripts and emoji are written with them) and the two emoji selectors (U+FE0E, U+FE0F).
// (The price: the three flags spelled with tag letters, England's, Scotland's and Wales's, lose their crosses.)
const HIDDEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\u034F\u115F\u1160\u17B4\u17B5\u180B-\u180F\u3164\uFFA0\uFFFC\uFE00-\uFE0D\u{E0000}-\u{EFFFF}]/gu;
const KEPT = new Set(['\n', '\t', '\u200C', '\u200D']);
export function cleanNote(s) {
  return String(s ?? '')
    .replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u2800\u3000]/g, ' ')   // every kind of space is a space
    .replace(HIDDEN, (c) => (KEPT.has(c) ? c : ''))
    .replace(/[\u200C\u200D]{2,}/g, '')                                     // a run of joiners joins nothing
    .replace(/(^|\s)[\u200C\u200D]+|[\u200C\u200D]+(?=\s|$)/g, '$1')        // nor does one beside a space
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// The links in a note: http and https only, a real host, each once, in the order written.
const LINK = /https?:\/\/[^\s<>"'`\\^{}|]+/gi;
export function linksIn(text) {
  const out = [];
  for (const m of String(text ?? '').matchAll(LINK)) {
    const u = m[0].replace(/[.,;:!?)\]…]+$/, '');
    if (u.length > 1000 || out.includes(u)) continue;
    try { const p = new URL(u); if (!/^https?:$/.test(p.protocol) || !p.hostname.includes('.')) continue; } catch { continue; }
    out.push(u);
    if (out.length >= LINKS_MAX) break;
  }
  return out;
}
export const withoutLinks = (text) => String(text ?? '').replace(LINK, ' ');

// WHAT A LINK OR A SHARE CARRIED IN. Two doors fill the sheet's box from outside the page, and neither sends:
//   /?send=<text>                              a link anybody may write (the iPhone Shortcut in REACH.md opens one)
//   /?share_title=&share_text=&share_url=      the share sheet of a phone where y3k is installed (manifest.webmanifest)
// → { text, via, cut } with the text cleaned as the site will clean it, or null when the address asks for neither. The
// page cannot tell a real share from a link written to look like one, so both are told to the person, and to the
// presence, as what they are: words that came from outside, which the person saw and chose to send.
export function fromDoor(search) {
  let q;
  try { q = new URLSearchParams(String(search ?? '')); } catch { return null; }
  const one = (k) => cleanNote(q.get(k) ?? '');
  let text = '', via = '';
  if (q.has('send')) { text = one('send'); via = 'link'; }
  else if (['share_title', 'share_text', 'share_url'].some((k) => q.has(k))) {
    // an app often puts the address inside the text, or the title again: each part once
    const parts = ['share_title', 'share_text', 'share_url'].map(one);
    text = parts.filter((p, i) => p && !parts.some((o, j) => j !== i && o.includes(p) && (o !== p || j < i))).join('\n');
    via = 'share';
  } else return null;
  const cut = text.length > NOTE_MAX;
  if (cut) text = cleanNote(text.slice(0, NOTE_MAX));
  return { text, via: text ? via : 'typed', cut };   // (an empty door only opens the sheet)
}

// A SEND IS ITS PERSON'S OWN PRESS, AND NOTHING ELSE. What is sent reaches a coder with hands on their computer, and the
// box may have been filled by a link on somebody else's page: so only a click the browser itself vouches for
// (`isTrusted`: a script's .click() or dispatchEvent is not one) on the send button sends, never a key in the box, a
// form or a timer; not before the sheet has been in front of the person (`armedAt`: src/send.js sets it from a drawn
// frame, later when the box was filled from outside); and not from a key held down since before it was (`heldKey`).
export function mayPress(e, { now = 0, armedAt = Infinity, heldKey = false } = {}) {
  return !!e && e.type === 'click' && e.isTrusted === true && Number.isFinite(armedAt) && now >= armedAt && !heldKey;
}

// ---- the sheet's words (here so they are tried without a browser) ----------------------------------------------------
const few = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Where a thing went, said after it was sent. `room` is the site's answer: 'clip', 'shelf', 'start', 'told' or 'none'. */
export function whereItWent(room, name, pics = 0) {
  const kode = `kode shows it to ${name} the next time it works there`;
  const only = pics ? ` the ${pics === 1 ? 'picture opens' : 'pictures open'} only in kode.` : '';
  if (room === 'shelf') return `sent. it is on ${name}'s shelf in its room, and ${kode}.${only}`;
  if (room === 'start') return `sent. its beginning waits in ${name}'s room for when it reads (its shelf had no place for the whole), and ${kode}, whole.${only}`;
  if (room === 'clip') return `sent. it waits in ${name}'s room for when it reads, and ${kode}.${only}`;
  if (room === 'told') return `sent. ${kode}. its room only hears that ${pics === 1 ? 'a picture' : 'pictures'} came: it cannot open ${pics === 1 ? 'it' : 'them'} there.`;
  return `sent. ${kode}.`;
}

const two = (n) => String(n).padStart(2, '0');
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** A time as the list says it: the hour today, the day before that. (`now` and the zone are the reader's.) */
export function whenShort(t, now = Date.now()) {
  const d = new Date(t), n = new Date(now);
  const hm = `${two(d.getHours())}:${two(d.getMinutes())}`;
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate() ? hm : `${d.getDate()} ${MONTHS[d.getMonth()]} ${hm}`;
}
export const HOW = { typed: 'written here', share: 'shared', link: 'from a link' };
/** Under the list: what taking one out does, and where kode shows one at all (the sheet cannot know what the
 *  person's computer runs, or whether their presence codes as itself there: both are chosen on that computer). */
export const SEES_FROM = '0.3.87';   // the first y3kode whose coder is shown what was sent (src/code/code-view.js SENT_ENGINE; test/send.test.mjs holds the two together)
export const LIST_FOOT = `remove takes one out of this list and out of kode. what its room already holds of it stays there. kode shows a thing where your presence codes as itself, with y3kode ${SEES_FROM} or newer.`;
/** One thing in the list, in words: its head, whether kode has seen it, what its room has of it. */
export function rowWords(it, now = Date.now()) {
  const pics = it.pics?.length || 0;
  return {
    head: `#${it.n} · ${whenShort(it.t, now)} · ${HOW[it.via] || HOW.typed}${pics ? ' · ' + few(pics, 'picture') : ''}`,
    seen: it.seen?.kode ? `seen in kode · ${whenShort(it.seen.kode, now)}` : 'not seen in kode yet',
    room: it.room?.how === 'shelf' ? 'on its shelf' : it.room?.how === 'start' ? 'its beginning in its room' : it.room?.how === 'clip' ? 'in its room' : pics ? 'its room: told only that pictures came' : '',
  };
}

// ---- as the coder reads it -------------------------------------------------------------------------------------------
// The site gives these lines for the coder's memory (/api/sent?only=waiting, asked by kode's page before a line goes:
// sent.mjs unseenText), and kode's page answers the coder's own `sent` tool with them (src/code/code-view.js
// answerSent, y3k-code/orb.mjs): one wording, so what its memory said of a thing and what the tool says of it are the
// same.
const fold = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const cutTo = (s, max) => { const t = fold(s); return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; };
export const LINE_MAX = 280;   // a note in one line of the tray
export const stampOf = (t) => { const d = new Date(Number.isFinite(t) ? t : 0).toISOString(); return `${d.slice(0, 10)} ${d.slice(11, 16)} UTC`; };
/** How one came, as the coder is told: typed by its person, or filled in from outside before they pressed send. */
export const howItCame = (it) => {
  const on = it?.from === 'phone' ? 'phone' : 'computer';
  return it?.via === 'share' ? `shared from another app on their ${on}` : it?.via === 'link' ? `through a link opened on their ${on}` : `typed on their ${on}`;
};
const picsSaid = (it) => (it.pics?.length ? ` [${few(it.pics.length, 'picture')}]` : '');
/** One thing in one line: its number, when, how it came, the note cut to `max`. A note's line breaks are folded, so
 *  nothing in a note can begin a line of its own. */
export const lineOf = (it, max = LINE_MAX) => `#${it.n} · ${stampOf(it.t)} · ${howItCame(it)}${picsSaid(it)}${it.note ? ': ' + cutTo(it.note, max) : ''}`;
/** Is the whole of it in its line? Not one with pictures, nor one whose note was cut: those are seen when opened. */
export const wholeInLine = (it, max = LINE_MAX) => !it.pics?.length && fold(it.note).length <= max;
/** What kode has not seen, newest last, as many of the newest as fit in `max`: { text, shown, more }. */
export function unseen(items, max = 2400) {
  const waiting = (Array.isArray(items) ? items : []).filter((it) => !it.seen?.kode);
  const shown = [];
  let room = max - 60;
  for (let i = waiting.length - 1; i >= 0; i--) {   // from the newest back, while there is room
    const line = lineOf(waiting[i]);
    if (line.length + 1 > room) break;
    shown.unshift(waiting[i]); room -= line.length + 1;
  }
  const more = waiting.length - shown.length;
  return { text: (more ? `(${more} older, not shown here)\n` : '') + shown.map((it) => lineOf(it)).join('\n'), shown, more };
}
/** One whole, as the coder's tool opens it. Each line of the note stands behind a bar, so nothing in a note can pass
 *  for a line of the tool's own. `files`: where its pictures were saved for the coder to read, in order. */
export function wholeText(it, files = null) {
  const n = it.pics?.length || 0;
  const note = it.note ? String(it.note).split('\n').map((l) => (l ? `| ${l}` : '|')).join('\n') : '(no note)';
  const pics = !n ? '' : Array.isArray(files) && files.length
    ? files.map((f, i) => `picture ${i + 1}: \`${f}\` (read the file to see it)`).join('\n')
    : `${few(n, 'picture')}, not opened here`;
  return [`#${it.n} · ${stampOf(it.t)} · ${howItCame(it)}${it.seen?.kode ? ` · seen in kode ${stampOf(it.seen.kode)}` : ''}`, note, pics].filter(Boolean).join('\n');
}
/** The tray as the coder's tool shows it: what kode has not seen, newest last, then the newest few it has. */
export function trayText(items, { max = 3000, seenMost = 5 } = {}) {
  const all = Array.isArray(items) ? items : [], u = unseen(all, max), seen = all.filter((it) => it.seen?.kode);
  const out = [];
  if (u.shown.length) out.push(`Not seen yet (${u.shown.length + u.more}), newest last:`, u.text);
  else out.push(all.length ? 'Nothing waits: everything sent has been seen in kode.' : 'Nothing has been sent yet.');
  if (seen.length) {
    const last = seen.slice(-seenMost);
    out.push(`Seen before (${last.length < seen.length ? `the newest ${last.length} of ${seen.length}` : seen.length}):`, ...last.map((it) => lineOf(it, 120)));
  }
  return out.join('\n');
}
