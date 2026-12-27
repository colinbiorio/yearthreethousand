// ship.js — THE FOUNDER'S PAGE FOLLOWS THE DEPLOY.
//
// Colin, 2026-10-24: "give yourself the ability to push changes to the website
// and reload lmao -- frictionless is the goal -- obviously only give that
// ability to me tho lmao".
//
// Every push to main is a deploy (render.yaml): for a minute or three the site
// answers 502, then it is back on the new commit, which /api/health says. This
// asks now and then which commit is live, and when it is no longer the one
// this page was loaded on, the page reloads itself, so the newest version is
// on the founder's screen, laptop or phone, with no hand on the browser.
// FOUNDER ONLY: main.js starts this for the founder's account and nobody
// else's. Everyone else keeps the page they have: a deploy never pulls a
// conversation out from under them. Nothing here can be reached from outside;
// there is no endpoint, only a page reading a public number. No answer, a 502
// or a server that cannot say its commit is never a change: the deploy is in
// flight, and the first commit heard is the version this page is.
export const EVERY_MS = 20_000;
export const DELAY_MS = 1500;   // the note is readable before the page goes

/** What health's answer means against the commit this page knows. Pure, so it is tested. */
export function decide(known, health) {
  const commit = health && health.ok && typeof health.commit === 'string' && health.commit ? health.commit : null;
  if (!commit) return { known, reload: false };          // down, deploying, or a server that cannot say
  if (!known) return { known: commit, reload: false };   // the first answer is the version this page is
  return { known, reload: commit !== known };
}

export function createVersionWatch({ fetchFn = (...a) => fetch(...a), reload = () => location.reload(), every = EVERY_MS,
  delay = DELAY_MS, note = () => {}, doc = typeof document === 'undefined' ? null : document } = {}) {
  let known = null;
  let timer = null;
  let stopped = false;
  const onVis = () => { if (doc.visibilityState === 'visible') tick(); };
  const stop = () => { stopped = true; clearInterval(timer); timer = null; doc?.removeEventListener?.('visibilitychange', onVis); };
  async function tick() {
    if (stopped || (doc && doc.visibilityState === 'hidden')) return false;   // a hidden tab asks nothing; it asks when it is seen again
    let d = null;
    try { d = await fetchFn('/api/health', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)); } catch { d = null; }
    const what = decide(known, d);
    known = what.known;
    if (what.reload) { note(known); stop(); setTimeout(reload, delay); }
    return what.reload;
  }
  const start = () => { if (timer || stopped) return; tick(); timer = setInterval(tick, every); doc?.addEventListener?.('visibilitychange', onVis); };
  return { start, stop, tick, get known() { return known; }, get running() { return !!timer; } };
}

/** A small line at the foot of the page, for the moment before it reloads. */
export function newVersionNote(doc = document) {
  let el = doc.getElementById('ship-note');
  if (!el) {
    el = doc.createElement('div');
    el.id = 'ship-note';
    Object.assign(el.style, { position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)', padding: '6px 12px',
      font: '13px/1.4 system-ui, sans-serif', color: '#e8e8ee', background: 'rgba(12,12,18,0.82)', borderRadius: '999px', zIndex: 9999, pointerEvents: 'none' });
    doc.body.appendChild(el);
  }
  el.textContent = 'a new version is live — reloading';
  return el;
}

// WHERE THE PAGE WAS, across a reload (27 Dec 2026, found with a Claude at work in kode for a whole piece of work). Each
// update reloads the founder's page by itself, many times on a working day, and anyone may reload theirs: it came back
// at the home screen, out of kode, with the half-written message gone, while the coder went on working out of sight.
// Now kode, left by the page going and not by the person, notes it was open and what stood in the composer, in this tab
// only (sessionStorage), for the same account and a few minutes; main.js revealCode goes back in, and the words are there.
export const KODE_WAS = 'y3k.kode.was', WAS_MS = 5 * 60_000;
const tabStore = () => { try { return sessionStorage; } catch { return null; } };
// …AND NOT AFTER THE ACCOUNT HAS LEFT (27 Dec 2026). A sign-out forgets these words and then loads the page again, and kode,
// still open, noted them again as the page went. Whoever ends the account's time in this page says so first (brain.js
// signOut and reloadPage, settings.js's account deleted): from then on this page writes none.
let left = false;
export const accountLeft = (yes = true) => { left = yes; };
export const hasLeft = () => left;
export function noteKode(who, draft, { store = tabStore(), now = Date.now(), kept = null } = {}) {   // (kept: the pictures and files beside the words, code/kept-files.js)
  if (!who || left) return;
  try { store.setItem(KODE_WAS, JSON.stringify({ who, at: now, draft: String(draft || '').slice(0, 200_000), ...(kept ? { kept } : {}) })); } catch { /* a private window, or no room: it opens at home */ }
}
// Its few minutes over, or the account signed out, the words do not stay behind in the tab (27 Dec 2026).
export function forgetKode({ store = tabStore(), now = null } = {}) {
  try {
    if (now !== null) { const m = JSON.parse(store.getItem(KODE_WAS) || 'null'); if (!m || (now - m.at >= 0 && now - m.at < WAS_MS)) return; }
    store.removeItem(KODE_WAS);
  } catch { /* nothing is kept */ }
}
/** What was noted, if it is this account's and fresh; `take` puts it away. */
export function kodeWas(who, { store = tabStore(), now = Date.now(), take = false } = {}) {
  try {
    const m = JSON.parse(store.getItem(KODE_WAS) || 'null');
    if (take) store.removeItem(KODE_WAS);
    return m && who && m.who === who && now - m.at >= 0 && now - m.at < WAS_MS ? m : null;
  } catch { return null; }
}

// WHAT STOOD IN THE BOX AT HOME (27 Dec 2026). The travel page leaves by the same tab, and Back loads this one again: a
// message half written to the presence was gone, as it was after any reload. It is held to the rules above: this tab only,
// the same account (or the same guest), nothing written once the account has left, and a sign-out or another account
// coming in deletes it (brain.js forgetWait). An hour, not five minutes: somebody who travels stays there a while. The
// words only: a picture beside them is not kept.
export const SAID_WAS = 'y3k.said.was', SAID_MS = 60 * 60_000;
export function noteSaid(who, words, { store = tabStore(), now = Date.now() } = {}) {
  if (!who || left) return;
  const said = String(words || '').slice(0, 200_000);
  try { if (said.trim()) store.setItem(SAID_WAS, JSON.stringify({ who: String(who), at: now, said })); else store.removeItem(SAID_WAS); } catch { /* a private window, or no room */ }
}
/** The words, once, if they are this one's and fresh; whatever was there is put away either way. */
export function takeSaid(who, { store = tabStore(), now = Date.now() } = {}) {
  try {
    const m = JSON.parse(store.getItem(SAID_WAS) || 'null');
    store.removeItem(SAID_WAS);
    return m && who && m.who === String(who) && now - m.at >= 0 && now - m.at < SAID_MS ? String(m.said || '') : '';
  } catch { return ''; }
}
