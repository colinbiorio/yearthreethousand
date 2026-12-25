// WORDS THAT SETTLE IN (27 Dec 2026, for the desk): a word that changes comes through y3k's small marks, from its first
// letter to its last, in a third of a second. For names and states only, never for what the coder says. Still under less
// motion, with the page out of sight, and wherever there is no frame to draw on: the word is simply the new one.

const MARKS = '◇△○▽◦⟡⌁·∴⋄▫∷';
const MS = 340, LONG = 48;
const going = new WeakMap();   // element → the settling under way

// the word part way: `t` from 0 to 1 (pure, for its test)
export function partWay(text, t, seed = 0) {
  if (t >= 1) return text;
  const sure = Math.floor(text.length * Math.max(0, t));
  let out = text.slice(0, sure);
  for (let i = sure; i < text.length; i++) out += /\s/.test(text[i]) ? text[i] : MARKS[(i * 7 + seed) % MARKS.length];
  return out;
}

export function settle(el, text, { less = false, force = false, now = () => performance.now() } = {}) {
  if (!el) return;
  going.get(el)?.();
  const said = String(text ?? '');
  const raf = globalThis.requestAnimationFrame;
  if (less || !said || said.length > LONG || typeof raf !== 'function' || (!force && el.textContent === said) || globalThis.document?.visibilityState === 'hidden' || !el.isConnected) { if (el.textContent !== said) el.textContent = said; return; }
  const t0 = now();
  let on = true, step = 0;
  // (whoever cannot see it is told the word, once, and not the marks on the way)
  el.setAttribute('aria-label', said);
  const stop = () => { on = false; going.delete(el); el.textContent = said; el.removeAttribute('aria-label'); };
  going.set(el, stop);
  const frame = () => {
    if (!on) return;
    const t = (now() - t0) / MS;
    if (t >= 1 || !el.isConnected) { stop(); return; }
    el.textContent = partWay(said, t, (step++ >> 2) * 5);
    raf(frame);
  };
  frame();
}
