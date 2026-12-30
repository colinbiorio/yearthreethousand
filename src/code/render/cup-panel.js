// ============================================================================
// THE CUP'S SHEET — caffeinate, as buttons (y3kode 0.3.86, 30 Dec 2026). It
// opens under the cup on y3kode's toolbar, in the context panel's glass. Colin
// asked for macOS's own command as a button in kode, with its options: awake
// because the person says so, for as long as they say, and no terminal.
//
//   Caffeinate
//   Awake until 5:20 pm.
//   How long
//   [ Off ][ 30 min ][ 1 h ][ 2 h ][ 5 h ]
//   [ until I turn it off ][ until the work ends ]
//   What stays awake
//   The computer -i                          (on)
//   It does not go to sleep by itself.
//   … the screen, the disk, on the charger, as if you were at the keys
//   caffeinate -di -t 3600
//   ──────────────────────────────────────────────
//   By itself, while there is work           (on)
//
// Nothing here decides or remembers anything: what is drawn is what the engine
// says (state.js S.awake; y3k-code/awake.mjs), a press sends a choice by its
// name, and what moves is moved by the engine's answer. So the last thing kept
// awake cannot be switched off: the answer to that press is how it stood.
//
// It is built once each time it opens, and after that only changed: the
// keyboard stays where it is, and a switch slides.
// ============================================================================

import { h, swap } from '../dom.js';
import { awakeSays } from './context-panel.js';

export const CUP_ENGINE = '0.3.86';   // the first y3kode with a cup

const TIMES = [[30, '30 min'], [60, '1 h'], [120, '2 h'], [300, '5 h']];
// WHAT CAN BE KEPT AWAKE: caffeinate's own switches, plain words first and the letter beside them. Each sentence was
// held against its man page and Apple's IOPMLib.h, and says no more than they do. -d keeps a lit screen lit and does
// not light a dark one: that is -u's. A screen that does not go dark does not lock for having gone dark; a computer
// told to lock after so many minutes may do it all the same. -m is every drive, not only one outside. -s is counted
// only on the charger.
const KINDS = [
  ['computer', '-i', 'The computer', 'It does not go to sleep by itself.'],
  ['screen', '-d', 'The screen', 'It stays lit, so it does not go dark and lock.'],
  ['disk', '-m', 'The disk', 'Drives do not spin down when they are idle.'],
  ['charger', '-s', 'On the charger', 'A stronger hold, only while it is plugged in.'],
  ['keys', '-u', 'As if you were at the keys', 'It lights the screen if it is dark, and keeps it lit.'],
];

// whether it holds the computer awake at this moment (a time that is over is over, before the engine has looked)
export const cupOn = (cup, now = Date.now()) => !!cup?.hold && cup.trouble !== 'again' && !(cup.hold === 'time' && cup.until <= now);

// How it stands, in one line. `when(ms)`: a time of day as the room says it.
export function cupSays(cup, when, now = Date.now()) {
  if (cup?.trouble === 'again') return 'caffeinate stopped by itself. y3kode is starting it again.';
  if (!cupOn(cup, now)) return cup?.trouble === 'ended' ? 'Off: caffeinate would not stay running.' : 'Off.';
  const end = cup.hold === 'time' ? 'until ' + when(cup.until) : cup.hold === 'work' ? 'until the work here ends' : 'until you turn it off';
  // (with nothing chosen but -s, it holds nothing on battery)
  return `Awake ${end}${cup.charger && !cup.computer && !cup.screen && !cup.keys ? ', while it is plugged in' : ''}.`;
}
// whether it will still hold the computer awake at `ms` (`plugged`: null where nobody has said)
export const cupHolds = (cup, ms, plugged = null) => cupOn(cup) && (cup.computer || cup.screen || cup.keys || plugged !== false)
  && (cup.hold !== 'time' || cup.until >= (ms || 0));

// `when(ms)`, as above. onHold({ hold, minutes }): how long, or off. onWhat({ screen: true }): one of the switches.
// onAuto(on): the hold y3kode has by itself. onUpdate(): "update y3kode", where there is one to press.
export function cupPanel({ when, onHold, onWhat, onAuto, onUpdate } = {}) {
  const button = (spec, props, kids, fn) => { const b = h(spec, { type: 'button', ...props }, kids); b.addEventListener('click', fn); return b; };
  let cup = null;

  const says = h('div.cup-says', { role: 'status' });

  // HOW LONG. Pressing one starts it; a time pressed again starts that time anew.
  const NO_WORK = 'cv-cup-nowork';
  const pill = (hold, word, minutes = 0) => ({ hold, minutes, lit: () => (hold === 'off' ? !cup?.hold : cup?.hold === hold && (!minutes || cup.minutes === minutes)),
    b: button('button.cx-roomopt', { 'aria-pressed': 'false', ...(hold === 'work' ? { 'aria-describedby': NO_WORK } : {}) }, word,
      () => { if (minutes) onHold?.({ hold, minutes }); else if (hold !== (cup?.hold || 'off')) onHold?.({ hold }); }) });
  const pills = [pill('off', 'Off'), ...TIMES.map(([m, word]) => pill('time', word, m)), pill('open', 'until I turn it off'), pill('work', 'until the work ends')];
  const work = pills.at(-1).b;
  const noWork = h('div.cx-muted.cx-roomnote', { id: NO_WORK });
  const long = h('div.cx-room.cup-long', h('div.cx-roomhead', 'How long'),
    h('div.cup-pills', { role: 'group', 'aria-label': 'How long to keep this computer awake' }, pills.map((p) => p.b)), noWork);

  // WHAT STAYS AWAKE: each a row that is a switch, its whole width
  const row = (name, flag, note, fn) => {
    const said = h('span.cup-note', note);
    const b = button('button.cup-row', { role: 'switch', 'aria-checked': 'false' },
      [h('span.cup-text', h('span.cup-name', name, flag ? [' ', h('span.cup-flag', flag)] : null), said), h('span.tog-sw', { 'aria-hidden': 'true' })],
      () => fn(b.getAttribute('aria-checked') !== 'true'));
    return { b, said };
  };
  const kinds = KINDS.map(([k, flag, name, note]) => ({ k, ...row(name, flag, note, (on) => onWhat?.({ [k]: on })) }));
  const line = h('code.cup-line', { title: 'The same, in a terminal' });
  const what = h('div.cx-room.cup-what', h('div.cx-roomhead', 'What stays awake'), h('div.cup-rows', kinds.map((x) => x.b)), line);

  // THE HOLD y3kode HAS BY ITSELF (0.3.52): the context panel's switch, here too
  const auto = row('By itself, while there is work', '', '', (on) => onAuto?.(on));
  const rule = h('div.cx-rule');
  const foot = h('div.cx-muted.cup-foot', 'Closing the lid can still put it to sleep. It holds only while y3kode is open. ', h('span.cup-flag', '-w'));

  // AN OLDER y3kode: which one brings it, and the way there
  const how = h('span');
  const older = h('div.cup-older', `The cup comes with y3kode ${CUP_ENGINE}: this computer stays awake for as long as you say, with the screen lit if you like. `, how);
  const go = button('button.cv-link', {}, 'update y3kode', () => onUpdate?.());
  let press = null;

  const el = h('div.cx-panel.cup-panel', { role: 'dialog', 'aria-label': 'Caffeinate: keep this computer awake' },
    h('div.cx-title', 'Caffeinate'), says, older, long, what, rule, auto.b, foot);

  // `awake`: as the engine says it (`awake.cup` absent on an older one). `offer`: whether an update can be pressed.
  // An attribute or a word is written only when it changes, so nothing is said twice to somebody who listens.
  const put = (n, name, v) => { if (n.getAttribute(name) !== v) n.setAttribute(name, v); };
  const text = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  function draw({ awake = null, offer = false } = {}) {
    cup = awake?.cup || null;
    const on = cupOn(cup);
    for (const part of [says, long, what, foot]) part.hidden = !cup;
    older.hidden = !!cup;
    if (cup) {
      text(says, cupSays(cup, when));
      says.classList.toggle('on', on);
      for (const p of pills) { const lit = p.lit(); p.b.classList.toggle('on', lit); put(p.b, 'aria-pressed', String(lit)); }
      const none = !cup.work && cup.hold !== 'work';
      if (none && document.activeElement === work) pills[0].b.focus();   // (what cannot be pressed keeps no keyboard)
      work.disabled = none;
      noWork.hidden = !none;
      text(noWork, none ? 'Nothing is running here now, so there is no work to wait for.' : '');
      const last = !cup.screen && !cup.charger && !cup.keys;
      for (const x of kinds) {
        put(x.b, 'aria-checked', String(!!cup[x.k]));
        // (the last one stays on: said to somebody who listens, and cannot see that nothing moved)
        if (x.k === 'computer') put(x.b, 'aria-disabled', String(last));
      }
      text(line, cup.line || '');
    } else if (press !== !!offer) { press = !!offer; swap(how, press ? go : 'Update y3kode to have it.'); }
    rule.hidden = auto.b.hidden = !awake;
    put(auto.b, 'aria-checked', String(!!awake?.on));
    text(auto.said, awakeSays(awake, on));
  }
  // where the keyboard goes when it opened this: the choice that is lit, or the first thing there is to press
  const first = () => (cup ? (pills.find((p) => p.lit()) || pills[0]).b : press ? go : auto.b.hidden ? el : auto.b);
  return { el, draw, first };
}
