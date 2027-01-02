// SEND IT SOMETHING: THE SHEET (31 Dec 2026). Its person asked for a way to hand their presence a link, a note or a
// picture from the phone, and to find that it has seen it when they are back at the laptop. This is the sheet that
// does it, the same on a phone and on a laptop: a box, pictures, send, and what was sent lately with whether kode has
// seen it. The tray is the site's (sent.mjs, /api/sent); the rules both sides share are in send-ops.mjs.
//
// A SEND IS THE PERSON'S OWN PRESS. What is sent reaches a coder with hands on their computer, and the box may have
// been filled by a link on somebody else's page (/?send=…) or by a share. So: nothing here is a form; no key in the box
// sends; one listener, on the send button, sends, and only for a click the browser itself vouches for, after the sheet
// has been drawn in front of the person (send-ops.mjs mayPress); and a box filled from outside is shown whole, under a
// line that says so, with the button asleep for a moment more. The box grows to what it holds instead of scrolling
// inside itself, so the send button comes after every line of it.
import { cleanNote, mayPress, whereItWent, rowWords, LIST_FOOT, NOTE_MAX, PICS_MAX, PIC_SIDE, PIC_AIM, ARM_MS } from './send-ops.mjs';
import { shrinkPicture } from './picture.js';

const SHOWN = 4;   // things in the list before "show all"

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const lower = (s) => (typeof s === 'string' && s ? s[0].toLowerCase() + s.slice(1) : '');
async function base64Of(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// The steps that put y3k in a phone's share sheet, by the phone. An iPhone's share sheet takes no web app: the road
// there is a Shortcut its person makes once (REACH.md has the same steps). Where y3k is installed on Android it is in
// the share sheet by itself (manifest.webmanifest share_target).
export function shareSteps(platform, origin) {
  if (platform === 'iphone') return [
    ['open the Shortcuts app, tap +, and name the new shortcut ', ['b', 'send to y3k'], '.'],
    ['tap the ⓘ at the bottom, turn on ', ['b', 'Show in Share Sheet'], ', then at the top set it to receive ', ['b', 'URLs'], ' and ', ['b', 'Text'], ' only.'],
    ['add the action ', ['b', 'URL Encode'], ' (it takes the Shortcut Input).'],
    ['add the action ', ['b', 'Open URLs'], ' with ', ['code', `${origin}/?send=`], ' and, right after it, the ', ['b', 'URL Encoded Text'], '.'],
    ['now, on a reel or a post: share, ', ['b', 'Share to…'], ' (or ', ['b', 'More'], '), then ', ['b', 'send to y3k'], '. y3k opens in Safari with the box filled in (stay signed in there), and you press send.'],
  ];
  if (platform === 'android') return [
    ['install y3k: in the browser\'s menu, ', ['b', 'Add to Home screen'], ' (or ', ['b', 'Install app'], ').'],
    ['now, on a reel or a post: share, then ', ['b', 'y3k'], '. it opens with the box filled in, and you press send.'],
  ];
  return [];
}
export function platformOf(nav = globalThis.navigator) {
  const ua = String(nav?.userAgent || '');
  if (/iPhone|iPad|iPod/.test(ua) || (nav?.platform === 'MacIntel' && nav?.maxTouchPoints > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return '';
}

// $(id): the page's elements. road(body | null): the site's door (main.js codeLink.sent): the tray with no body, or one
// thing done to it; null when the site did not answer. who(): { id, name, handle } of the account and its presence, or
// null. touch: a phone, where the box is not focused for them (the keyboard would cover the sheet). now, frame, later,
// shrink, platform, origin: the browser's own, given in so the sheet is tried without one.
export function createSend({ $, road, who, touch = false, now = () => performance.now(), frame = (f) => requestAnimationFrame(f), later = (f, ms) => setTimeout(f, ms), shrink = shrinkPicture, platform = platformOf(), origin = globalThis.location?.origin || '' }) {
  const modal = $('send-modal'), note = $('send-note'), go = $('send-go'), came = $('send-came'), status = $('send-status');
  const count = $('send-count'), picsEl = $('send-pics'), file = $('send-file'), list = $('send-list'), share = $('send-share');
  let via = 'typed';         // how the box was filled: typed here, or from outside ('link', 'share')
  // WHAT THE SHEET SAW (2 Jan 2027, the second reading). `seen` is the box's text as the sheet last knew it: what was
  // typed, pasted, cut or undone in front of it (every one of those is an input it hears), or what it put there itself.
  // Text in the box that is not that was written by nobody here: a browser that puts a box's words back after a
  // reload or in a restored tab, or something else on the page. It is never taken as the person's note: found at an
  // opening it is emptied, and found at a press it is told as what came from outside, and waits (send, below).
  //   AND ONCE A BOX HAS BEEN FILLED FROM OUTSIDE IT STAYS TOLD AS THAT, with its line shown and its wait in force,
  // whatever is deleted, typed over or undone in it: until it is sent, or the sheet is closed with nothing left in it.
  let seen = '';
  let armedAt = Infinity;    // from when a press may send: set from a drawn frame at each opening
  let heldKey = false;       // a key is down on the button that went down before that, or is repeating
  let busy = false, opening = 0, all = false;
  let pics = [];             // { blob, url }
  let items = [];
  const VIA_OUT = new Set(['link', 'share']);

  const say = (text, bad = false) => { status.textContent = text || ''; status.classList.toggle('bad', !!bad); };
  const armed = () => now() >= armedAt;
  function sync() {
    const n = cleanNote(note.value).length;
    go.disabled = busy || !armed() || (!n && !pics.length) || n > NOTE_MAX;
    count.textContent = n > NOTE_MAX * 0.8 ? `${n} / ${NOTE_MAX}` : '';
    count.classList.toggle('over', n > NOTE_MAX);
    $('send-add').disabled = busy || pics.length >= PICS_MAX;
  }
  // the box is as tall as what it holds: nothing in it is below an edge of its own
  function grow() { note.style.height = 'auto'; note.style.height = `${Math.max(84, note.scrollHeight || 0)}px`; }

  function paintPics() {
    picsEl.replaceChildren(...pics.map((p) => {
      const box = el('span', 'send-pic'), img = el('img'), x = el('button', null, '×');
      img.src = p.url; img.alt = '';
      x.type = 'button'; x.setAttribute('aria-label', 'take this picture out');
      x.addEventListener('click', () => { URL.revokeObjectURL(p.url); pics = pics.filter((q) => q !== p); paintPics(); sync(); });
      box.append(img, x);
      return box;
    }));
    picsEl.hidden = !pics.length;
  }
  function clearPics() { for (const p of pics) URL.revokeObjectURL(p.url); pics = []; file.value = ''; paintPics(); }
  async function addFiles(files) {
    let skipped = '';
    for (const f of [...(files || [])]) {
      if (!/^image\//.test(f.type || '')) { skipped = /^video\//.test(f.type || '') ? 'no video yet: a screenshot of it goes through.' : 'only pictures go with a note.'; continue; }
      if (pics.length >= PICS_MAX) { skipped = `up to ${PICS_MAX} pictures go with one thing.`; break; }
      const blob = await shrink(f, { side: PIC_SIDE, maxBytes: PIC_AIM });   // about 1600 px and a few hundred KB (picture.js)
      if (!blob) { skipped = 'that picture could not be read here. a screenshot of it goes through.'; continue; }
      pics.push({ blob, url: URL.createObjectURL(blob) });
    }
    file.value = '';
    paintPics(); sync();
    say(skipped, !!skipped);
  }

  function paint(next) {
    if (Array.isArray(next)) items = next;
    const me = who(), t = Date.now();
    const newest = items.slice().reverse(), shown = all ? newest : newest.slice(0, SHOWN);
    const rows = shown.map((it) => {
      const w = rowWords(it, t), row = el('div', 'send-item');
      const rm = el('button', 'login-alt send-item-rm', 'remove');
      rm.type = 'button';
      // two presses: the first asks, the second (within a few seconds) takes it out
      rm.addEventListener('click', async () => {
        if (!rm.classList.contains('sure')) { rm.classList.add('sure'); rm.textContent = 'remove?'; later(() => { rm.classList.remove('sure'); rm.textContent = 'remove'; }, 4000); return; }
        rm.disabled = true;
        const r = await road({ do: 'remove', n: it.n });
        if (r?.items) paint(r.items); else rm.disabled = false;
        if (!r) say('it did not reach y3k: nothing was taken out.', true);
      });
      row.append(el('span', 'send-item-head', w.head), rm);
      if (it.note) row.append(el('span', 'send-item-note', it.note.length > 400 ? it.note.slice(0, 399) + '…' : it.note));
      if (it.pics?.length && me) {
        const strip = el('span', 'send-item-pics');
        for (const p of it.pics) { const img = el('img'); img.loading = 'lazy'; img.alt = ''; img.src = `/api/sent/pic?as=${encodeURIComponent(me.id)}&id=${encodeURIComponent(p.id)}`; strip.append(img); }
        row.append(strip);
      }
      const state = el('span', 'send-item-state');
      state.append(it.seen?.kode ? el('b', null, w.seen) : w.seen);
      if (w.room) state.append(' · ' + w.room);
      row.append(state);
      return row;
    });
    const more = newest.length - shown.length;
    const head = el('h3', null, 'sent lately');
    const foot = el('p', 'send-list-foot', LIST_FOOT);
    const kids = [head, ...rows];
    if (more > 0) { const b = el('button', 'login-alt send-more', `show all ${newest.length}`); b.type = 'button'; b.addEventListener('click', () => { all = true; paint(); }); kids.push(b); }
    kids.push(foot);
    list.replaceChildren(...kids);
    list.hidden = !items.length;
  }

  async function refresh() {
    const r = await road(null);
    if (r?.items) paint(r.items);
  }

  // THE ONE WAY ANYTHING IS SENT: called from the send button's click below, and from nowhere else.
  async function send() {
    const me = who();
    if (!me || busy) return;
    if (note.value !== seen) { seen = note.value; if (seen.trim()) { outside('link'); rearm(ARM_MS); return; } }   // (not seen typed: told, and it waits)
    const text = cleanNote(note.value);
    if (!text && !pics.length) return;
    busy = true; sync(); say('sending…');
    let r = null;
    try { r = await road({ do: 'send', note: text, via: text ? via : 'typed', pics: await Promise.all(pics.map((p) => base64Of(p.blob))) }); } catch { r = null; }
    busy = false;
    if (!r) { say('it did not reach y3k. nothing was sent: try again.', true); sync(); return; }
    if (!r.ok) { say(lower(r.error) || 'it was not sent.', true); if (r.items) paint(r.items); sync(); return; }
    const sentPics = pics.length;
    note.value = ''; seen = ''; clearPics(); via = 'typed'; came.hidden = true;
    say(whereItWent(r.room, me.name, sentPics));
    all = false; paint(r.items); grow(); sync();
  }
  go.addEventListener('keydown', (e) => { heldKey = !!e.repeat || !armed(); });
  go.addEventListener('keyup', () => { later(() => { heldKey = false; }, 0); });   // (after the click a Space's release makes)
  go.addEventListener('click', (e) => { if (mayPress(e, { now: now(), armedAt, heldKey })) send(); });

  note.addEventListener('input', () => {
    seen = note.value;   // (heard: what is in the box now was put there in front of the sheet. How it was FILLED stays as it was.)
    grow(); sync();
  });
  // a picture pasted into the box (a screenshot, on a laptop) goes with the note
  note.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])].filter((f) => /^image\//.test(f.type || ''));
    if (files.length) { e.preventDefault(); addFiles(files); }
  });
  $('send-add').addEventListener('click', () => file.click());
  file.addEventListener('change', () => addFiles(file.files));
  // how the box is told once something from outside is in it, and the wait from now
  const outside = (how) => { via = VIA_OUT.has(how) ? how : 'link'; came.hidden = false; };
  const rearm = (wait) => { const mine = ++opening; armedAt = now() + wait; sync(); later(() => { if (mine === opening) sync(); }, wait + 30); };
  const close = () => {
    opening += 1; armedAt = Infinity; modal.classList.remove('open');
    // closed with nothing left in the box: it is cleared, and what is written at the next opening is their own
    if (!note.value.trim()) { note.value = ''; seen = ''; via = 'typed'; came.hidden = true; }
    sync();
  };
  $('send-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });   // outside the sheet: what was written stays for the next opening
  // (Escape closes it by this same button: inert-hidden.js, as for every sheet)

  // Open the sheet. `door`: what a link or a share carried in ({ text, via, cut }, send-ops.mjs fromDoor), which fills
  // the box and is told as what it is. Nothing is sent from here, whatever came in.
  function open(door = null) {
    const me = who();
    if (!me) return false;
    const mine = ++opening;
    $('send-heading').textContent = `send to ${me.name}`;
    say('');
    if (note.value !== seen) { note.value = ''; seen = ''; }   // (words the sheet did not see arrive: nobody wrote them here)
    if (door?.text) {
      note.value = door.text; seen = note.value; outside(door.via);
      if (door.cut) say(`it was longer than a note holds: the first ${NOTE_MAX} characters are here.`, true);
    }
    const steps = shareSteps(platform, origin);
    $('send-steps').replaceChildren(...steps.map((parts) => { const li = el('li'); li.append(...parts.map((p) => (Array.isArray(p) ? el(p[0], null, p[1]) : p))); return li; }));
    share.hidden = !steps.length;
    // not armed until it has been drawn, and a while longer when the box was filled from outside; no key is left in hand
    armedAt = Infinity; heldKey = false;
    modal.classList.add('open');
    // The keyboard goes to the box when they came to write, on a laptop; otherwise to the sheet itself, where no key
    // does anything. (A sheet that takes no focus is given its first button, the close: inert-hidden.js. A key that
    // came with the page would then close what a link had just filled in.)
    if (via === 'typed' && !door && !touch) note.focus?.(); else $('send-sheet').focus?.();
    grow(); sync(); paint();
    const wait = via === 'typed' ? 0 : ARM_MS;
    frame(() => frame(() => { if (mine !== opening) return; armedAt = now() + wait; grow(); sync(); later(() => { if (mine === opening) sync(); }, wait + 30); }));
    refresh();
    return true;
  }

  // back in front of them (the phone picked up again, the tab returned to): whether kode has seen it since
  globalThis.document?.addEventListener?.('visibilitychange', () => { if (!globalThis.document.hidden && modal.classList.contains('open')) refresh(); });

  return { open, close, refresh, isOpen: () => modal.classList.contains('open') };
}
