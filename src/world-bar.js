// world-bar.js — THE CHAT, AT REST, IN THE WORLD (Colin, 28 Dec 2026: the world page's chat bar should be only a small
// straight line of the same metal; a pointer over it opens it into the plain box with the +, with four arrows round it
// that work as the frame's four do: the camera to the left, the microphone to the right, air below, and above it a ring
// that lets the AI go about in its body as it likes).
//
//  - It is the same #chat, with the same buttons and the same handlers; only where they stand is new (styles.css THE
//    WORLD'S BAR). The komputer and the dance are the home screen's, and are not shown here.
//  - An arrow is a grip on a drawer. A TAP moves all four, a HOLD-AND-DRAG only that one, following the hand and giving a
//    little past its stops, and a spring takes it to the nearest one, or on to the next if the hand was still moving
//    (main.js THE COLLAPSE ARROWS, whose numbers these are).
//  - It rests as soon as nobody is at it: no pointer, no finger's tap, nothing written, nothing being dragged. What can
//    hear or see its person shows by the line while it rests (a red light at that end), so rest never hides it.
//
// The numbers are pure (test/world-bar.test.mjs); createWorldBar wires the page.
export const DRAWER = 48;                       // px: how far a drawer comes out (styles.css --wb-d)
export const TAP_PX = 10;
export const WAY = { l: ['x', -1], r: ['x', 1], t: ['y', -1], b: ['y', 1] };          // which way a drag opens each
const K = 260, C = 2 * Math.sqrt(K) * 0.92;     // the frame's spring: one soft overshoot, a third of a second
export const REST_MS = 420;                     // gone this long, it rests: a pointer crossing a gap between two marks is not leaving

/** Past a stop it still gives, less and less. In drawers. */
export const rubber = (over) => 0.3 * (1 - 1 / (1 + over / 0.7));
export const held = (start, d) => { const v = start + d; return v < 0 ? -rubber(-v) : v > 1 ? 1 + rubber(v - 1) : v; };
/** Where a hand's letting go leaves it: the nearest stop, or the next if it was still moving. `vel` in drawers a ms. */
export function catchOf(v, vel, from) { const near = v > 0.5 ? 1 : 0; return Math.abs(vel) > 0.01 && near === from ? (vel > 0 ? 1 : 0) : near; }
/** One step of the spring: [x, v] */
export function springStep(x, v, to, dt) { v += (K * (to - x) - C * v) * dt; return [x + v * dt, v]; }

export function createWorldBar({ chat, input, line, grips, changed = () => {}, isOn = () => false, doc = document }) {
  if (!chat || !line || !input) return { rest() {}, isOpen: () => false };
  const at = { l: 0, r: 0, t: 0, b: 0 }, to = { l: 0, r: 0, t: 0, b: 0 }, springs = {};
  let open = false, over = false, tapped = false, dragging = 0, timer = 0;
  const here = () => doc.body.classList.contains('in-world') && !doc.body.classList.contains('chat-typing');
  const put = (s, v) => { at[s] = v; chat.style.setProperty(`--wb-${s}`, v.toFixed(3)); };
  const say = (s) => {
    chat.classList.toggle(`wb-${s}`, to[s] === 1);
    const g = grips[s]; if (!g) return;
    g.setAttribute('aria-expanded', String(to[s] === 1)); g.setAttribute('aria-label', to[s] ? 'Fold the marks round the chat' : 'Open the marks round the chat');
  };
  const land = (s, v) => { to[s] = v; put(s, v); say(s); };
  function set(on) {
    if (open === on) return;
    open = on; chat.classList.toggle('wb-open', on); doc.body.classList.toggle('wb-open', on);
    changed(on);
  }
  // the box being written in, or the Tab key on one of its marks (one that was only pressed keeps focus, and is no reason to stay)
  const keyed = () => { const a = doc.activeElement; return !!a && chat.contains(a) && (a === input || a.matches(':focus-visible')); };
  // what keeps it: a pointer over it, words in it, a hand on a grip, the keyboard in it
  const wanted = () => over || tapped || dragging > 0 || !!input.value || keyed() || chat.classList.contains('drag') || !!chat.querySelector('#chat-thumb:not([hidden])');
  function think() {
    clearTimeout(timer);
    if (!here()) { set(false); return; }
    if (wanted()) { set(true); return; }
    timer = setTimeout(() => { if (!here() || !wanted()) set(false); }, REST_MS);
  }
  chat.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch' || e.buttons || !here()) return; over = true; think(); });
  chat.addEventListener('pointerleave', (e) => { if (e.pointerType === 'touch') return; over = false; think(); });
  chat.addEventListener('focusin', think);
  chat.addEventListener('focusout', () => { clearTimeout(timer); timer = setTimeout(think, 0); });
  input.addEventListener('input', think);
  chat.addEventListener('click', (e) => { if (!open && here() && (e.target === chat || line.contains(e.target))) { tapped = true; think(); } });
  doc.addEventListener('pointerdown', (e) => { if (!tapped || chat.contains(e.target)) return; tapped = false; think(); });

  function spring(s, x, target) {
    if (springs[s]) springs[s].stop = true;
    const tok = springs[s] = { stop: false }; let v = 0, last = performance.now();
    to[s] = target; say(s);
    const step = (now) => {
      if (tok.stop) return;
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
      [x, v] = springStep(x, v, target, dt);
      if (Math.abs(target - x) < 0.005 && Math.abs(v) < 0.08) { springs[s] = null; land(s, target); letGo(); return; }
      put(s, x); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const take = () => { dragging++; chat.classList.add('wb-held'); };
  const letGo = () => { dragging = Math.max(0, dragging - 1); if (!dragging) { void chat.offsetWidth; chat.classList.remove('wb-held'); } changed(open); think(); };
  const tapAll = (s) => { const v = to[s] ? 0 : 1; for (const k of Object.keys(WAY)) land(k, v); changed(open); };

  for (const [s, [axis, sign]] of Object.entries(WAY)) {
    const g = grips[s]; if (!g) continue;
    const along = (e) => (axis === 'x' ? e.clientX : e.clientY);
    let down = null, far = 0, start = 0, cur = 0, seen = [], done = false, touch = false;
    g.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      touch = e.pointerType === 'touch';
      if (springs[s]) { springs[s].stop = true; springs[s] = null; } else take();          // caught on its way: the hand has it from there
      start = cur = at[s]; down = along(e); far = 0; seen = []; done = false; put(s, start);
      try { g.setPointerCapture(e.pointerId); } catch { /* it still follows */ }
    });
    g.addEventListener('pointermove', (e) => {
      if (down == null) return;
      const d = along(e) - down; far = Math.max(far, Math.abs(d));
      cur = held(start, (sign * d) / DRAWER); put(s, cur);
      seen.push([performance.now(), cur]); if (seen.length > 6) seen.shift();
    });
    g.addEventListener('pointerup', () => {
      if (down == null) return;
      down = null; done = true;
      if (far < TAP_PX) { put(s, start); tapped = tapped || touch; letGo(); tapAll(s); return; }
      const [t0, v0] = seen[0] || [0, cur], [t1, v1] = seen[seen.length - 1] || [0, cur];
      spring(s, cur, catchOf(cur, t1 > t0 ? (v1 - v0) / (t1 - t0) : 0, to[s]));
    });
    g.addEventListener('pointercancel', () => { if (down == null) return; down = null; spring(s, cur, to[s]); });
    g.addEventListener('click', () => { if (done) { done = false; return; } tapAll(s); });          // the keyboard's
  }
  // a mark whose mode is on keeps its drawer out while the bar is open: it is how it is switched off
  function on() { for (const s of ['l', 'r', 't', 'b']) { const v = !!isOn(s); chat.classList.toggle(`wb-on-${s}`, v); if (v && !to[s] && !springs[s]) land(s, 1); } }
  new MutationObserver(() => { on(); if (!here()) { tapped = over = false; } think(); }).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  for (const el of chat.querySelectorAll('#chat-camera, #chat-voice, #chat-roam, #chat-air')) new MutationObserver(on).observe(el, { attributes: true, attributeFilter: ['class', 'aria-pressed'] });
  new MutationObserver(on).observe(chat, { attributes: true, attributeFilter: ['class'] });
  for (const s of Object.keys(WAY)) land(s, 0);
  return { isOpen: () => open, rest() { tapped = over = false; think(); }, read: () => ({ open, ...to }) };
}
