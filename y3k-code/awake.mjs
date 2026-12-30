// AWAKE — this computer stays awake while there is work (0.3.52).
//
// Colin, 2026-12-24: "the most harmful glitch is that i keep leaving my
// computer running and i come back to see that the work has stopped for
// whatever reason". His Mac's own log said why: plugged in, it put itself to
// sleep about ten minutes after he last touched it. Claude Code holds a Mac
// awake only while a turn is thinking or a tool runs: not while a command or a
// helper works in the background, and not while keep going waits for the
// plan's limit to lift.
//
// So the engine holds it, with macOS's own tool (caffeinate), for as long as
// there is something to hold it for:
//
//   'work'  a turn is running: awake, on battery too.
//   'wait'  something runs in the background, or the engine is to go on by
//           itself later (keep going, a line armed for a limit's reset, burn):
//           awake while it is plugged in. macOS does not count this one on
//           battery, where hours of waiting would only empty it; the page says
//           so then.
//
// The screen still goes to sleep: only the computer stays up. Closing the lid,
// or choosing Sleep, still puts it to sleep, and nothing here tries to stop
// that (but on the charger -s does more than wait out an idle hour: a Mac's own
// sleep log showed a closed lid giving a dark wake then, the screen off and the
// computer up, and sleep only once the charger was pulled; 30 Dec 2026).
// caffeinate is tied to the engine's own process (-w), so an engine that
// is killed lets go too. One switch (`awake` in config.json, on unless it says
// off), in kode's context panel. On another system nothing is held, and the
// page offers no switch.
//
// AND IT SAYS WHEN THE COMPUTER SLEPT. It looks every half minute; a look that
// comes minutes late means the computer was asleep in between (the clock it
// reads counts the time asleep). If there was something to stay awake for, the
// engine is told from when to when (onSlept), once the computer has been up
// for a minute, so the naps of one night are said as one.
//
// The person's own hold, awake because they say so, is THE CUP, further down.

import { spawn, execFile } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { uptime } from 'node:os';

export const AWAKE_LOOK_MS = 30_000;     // how often it looks again by itself, whatever it has heard
export const AWAKE_LINGER_MS = 90_000;   // less to hold it for: held as it was this much longer (the next turn often follows at once)
export const AWAKE_GAP_MS = 90_000;      // a look this late, past its half minute: the computer slept in between
export const AWAKE_SETTLE_MS = 60_000;   // up again for this long before the sleep is said
const TOOL = '/usr/bin/caffeinate';
const RANK = { work: 2, wait: 1 };

// need(): { level: 'work' | 'wait', why } or null, from the engine. onChange(status): said to every page.
// onSlept({ from, to, held, plugged, on, cup }): the computer slept from..to (ms) though there was something to stay awake for.
// cup(): whether the person's own hold is up (createCup, below), so that a sleep is not blamed on what it was holding.
export function createAwake({ able = process.platform === 'darwin', on = () => true, need = () => null, cup = () => false, onChange = () => {}, onSlept = () => {}, now = () => Date.now(),
  mono = () => performance.now(), pid = process.pid, start = (args) => spawn(TOOL, args, { stdio: 'ignore' }), power = readPower,
  lookMs = AWAKE_LOOK_MS, lingerMs = AWAKE_LINGER_MS, gapMs = AWAKE_GAP_MS, settleMs = AWAKE_SETTLE_MS } = {}) {
  let child = null;        // the caffeinate holding it now
  let held = null;         // 'work' | 'wait' | null: what it is held for
  let why = null;          // what the engine said there is to stay awake for
  let since = 0;           // when there was last as much to hold it for as it is held for (or when what holds it last changed)
  let plugged = null;      // true, false, or null when it could not be read
  let said = '';
  let over = false;
  let tick = null;         // { m, t, held, wanted }: the last look
  let gap = null;          // a sleep not yet said

  const status = () => ({ able: !!able, on: !!on(), held, why: held ? why : null, plugged: held ? plugged : null });
  const say = () => { const s = JSON.stringify(status()); if (s !== said) { said = s; try { onChange(status()); } catch { /* a page's trouble */ } } };
  function letGo() { const c = child; child = null; held = null; try { c?.kill(); } catch { /* it is gone */ } }
  function hold(level) {
    const old = child;
    let c = null;
    try { c = start(level === 'work' ? ['-i', '-s', '-w', String(pid)] : ['-s', '-w', String(pid)]); } catch { /* said as not held, below */ }
    child = c; held = c ? level : null;
    // one that ends by itself, or never began: not held, and the next look tries again
    const gone = () => { if (child === c) { child = null; held = null; say(); } };
    c?.on?.('error', gone); c?.on?.('exit', gone);
    c?.unref?.();
    try { old?.kill(); } catch { /* it is gone */ }   // (after the new one, so there is no moment with neither)
  }
  function look() {
    if (!able || over) return;
    const m = mono(), t = now();
    // a look that comes minutes late: the computer slept since the last one
    if (tick && m - tick.m > lookMs + gapMs) {
      if (gap) gap.to = t;
      else if (tick.wanted) gap = { from: tick.t, to: t, held: tick.held, plugged, on: tick.on, ...(tick.cup ? { cup: true } : {}) };
    } else if (gap && t - gap.to >= settleMs) {
      const g = gap; gap = null;
      try { onSlept(g); } catch { /* said or not, the looking goes on */ }
    }
    let want = null;
    try { want = need(); } catch { want = null; }
    const wanted = want?.level && RANK[want.level] ? want.level : null;   // (read whatever the switch says: a sleep is said when it is off too)
    const level = on() ? wanted : null;
    const more = (RANK[level] || 0) - (RANK[held] || 0);
    if (level) why = want.why || null;
    if (!on()) { if (held) letGo(); since = t; }                                  // switched off: let go at once
    else if (more > 0) { hold(level); since = t; }                                // more to hold it for: at once
    else if (more === 0) since = t;                                               // as much as it is held for
    else if (t - since >= lingerMs) { if (level) hold(level); else letGo(); since = t; }   // less: after a while
    tick = { m, t, held, wanted: !!wanted, on: !!on(), cup: !!cup() };
    say();
    if (held) power().then((p) => { if (p !== plugged) { plugged = p; if (!over) say(); } }).catch(() => {});
  }
  const timer = able ? setInterval(look, lookMs) : null;
  timer?.unref?.();
  return { status, look, dispose() { over = true; if (timer) clearInterval(timer); letGo(); } };
}

// THE CUP — awake because the person says so (0.3.86).
//
// Colin asked for macOS's own command as a button in kode, with its options (30 Dec 2026): awake now, for as long as
// he says, with the screen on if he likes, and no terminal. It is a caffeinate of its own, beside the one above and
// apart from it, tied to the engine's process the same way (-w), so nothing outlives y3kode. The page sends choices by
// their names (CUP); the letters stay here, so nothing a page says ever becomes an argument.
//
// What the real one does (its man page, Apple's IOPMLib.h, and one run of two seconds): -t ends the process by itself,
// though the process -w names is still there. No letter at all means -i, and -m alone keeps no computer awake: so one
// of WAKES is always chosen, and with the last of them taken away -i comes back. -u lasts five seconds unless -t says
// longer: without an end it is given a day, and a new day before that one is up.
//
// It is kept in config.json (`cup`): the choices for good, and the hold while it lasts, so an engine that restarts (an
// update) goes on with the time that is left. Only within the same start of the computer: after a reboot it is off, as
// a terminal's would be. A time that passed while the computer slept is over at the first look after it.
export const CUP = { screen: 'd', computer: 'i', disk: 'm', charger: 's', keys: 'u' };   // what can be chosen, in the order a line has it (-dimsu)
export const CUP_MOST = 24 * 60;         // minutes: the longest time there is (the shortest is one)
export const CUP_TRIES = 3;              // one that keeps ending by itself is started again this often; then it is off, and says so
const WAKES = ['screen', 'computer', 'charger', 'keys'];
const DAY_S = 86_400;                    // what -u is given when it has no end
const NEAR_MS = 2000;                    // it ended this near its time: its time was up
const STEADY_MS = 10 * 60_000;           // one that held this long was well: what goes wrong after it is counted anew
const SAME_START_MS = 90_000;            // two readings of when the computer started, this near: the same start (the clock is put right now and then)

// need(): as above; anything it says is work here. kept() and keep(cup): what config.json holds. started(): when the computer started (ms).
export function createCup({ able = process.platform === 'darwin', need = () => null, onChange = () => {}, now = () => Date.now(), pid = process.pid,
  start = (args) => spawn(TOOL, args, { stdio: 'ignore' }), kept = () => null, keep = () => {}, started = startedAt,
  lookMs = AWAKE_LOOK_MS, lingerMs = AWAKE_LINGER_MS } = {}) {
  const what = { screen: false, computer: true, disk: false, charger: false, keys: false };
  let hold = null;         // 'time' | 'open' (until they turn it off) | 'work' (until the work here ends) | null
  let minutes = null;      // of a time: what they asked for
  let until = null;        // and when it is over (ms)
  let child = null;        // the caffeinate holding it now
  let ran = '';            // what it was started with, without the -w
  let began = 0;           // when it was started
  let ends = 0;            // when its own -t is up (0: it has none)
  let work = false;        // whether there is work here now
  let busy = now();        // when there last was
  let tries = 0;           // how often it ended by itself, one soon after another
  let trouble = null;      // 'again': it ended by itself and is started again. 'ended': it would not stay, and is off
  let said = '';
  let over = false;

  const letters = () => '-' + Object.keys(CUP).filter((k) => what[k]).map((k) => CUP[k]).join('');
  function args() {
    const s = hold === 'time' ? Math.max(1, Math.ceil((until - now()) / 1000)) : hold && what.keys ? DAY_S : 0;
    return s ? [letters(), '-t', String(s)] : [letters()];
  }
  function choose(from) {
    for (const k of Object.keys(CUP)) if (typeof from[k] === 'boolean') what[k] = from[k];
    if (!WAKES.some((k) => what[k])) what.computer = true;
  }
  const status = () => ({ hold, minutes, until, ...what, line: 'caffeinate ' + (hold && ran ? ran : args().join(' ')), work, trouble });
  const say = () => { const s = JSON.stringify(status()); if (s !== said) { said = s; try { onChange(status()); } catch { /* a page's trouble */ } } };
  const write = () => { try { keep({ ...what, ...(hold ? { hold, minutes, until, started: started() } : {}) }); } catch { /* it holds all the same: only a restart would not know */ } };
  function letGo() { const c = child; child = null; try { c?.kill(); } catch { /* it is gone */ } }
  function off(why = null) { hold = null; minutes = null; until = null; tries = 0; trouble = why; letGo(); }

  function run() {
    const old = child, a = args(), t = now();
    let c = null;
    try { c = start([...a, '-w', String(pid)]); } catch { /* as one that ended by itself, below */ }
    child = c; ran = a.join(' '); began = t; ends = a.length > 1 ? t + Number(a[2]) * 1000 : 0;
    const gone = () => { if (child === c) { child = null; ended(); say(); } };
    c?.on?.('error', gone); c?.on?.('exit', gone);
    c?.unref?.();
    try { old?.kill(); } catch { /* it is gone */ }   // (after the new one, so there is no moment with neither)
    if (!c) ended();
  }
  // it ended, and not by our hand
  function ended() {
    const t = now();
    if (hold === 'time' && t >= until - NEAR_MS) { off(); write(); return; }   // its time was up
    if (ends && t >= ends - NEAR_MS) { run(); return; }                        // -u's day was up, and what the person said is not
    if (t - began >= STEADY_MS) tries = 0;
    tries += 1;
    if (tries > CUP_TRIES) { off('ended'); write(); } else trouble = 'again';  // the next look starts it again
  }
  function look() {
    if (!able || over) return;
    const t = now();
    try { work = !!need(); } catch { work = false; }
    if (work) busy = t;
    if ((hold === 'time' && t >= until) || (hold === 'work' && t - busy >= lingerMs)) { off(); write(); }
    else if (hold && !child) { if (t - began >= lookMs) run(); }
    else if (hold && hold !== 'time' && ends && ends - t <= 2 * lookMs) run();   // a new day for -u, before the old one is up
    else if (child && t - began >= lookMs) trouble = null;
    say();
  }
  // What the person chose: how long, what stays awake, or both. With neither it only looks again, and says how it stands.
  function set({ hold: to = null, minutes: m = null, ...more } = {}) {
    if (!able || over) return { ok: false, code: 'unable', error: 'y3kode cannot keep this computer awake.' };
    if (to != null && !['off', 'time', 'open', 'work'].includes(to)) return { ok: false, code: 'invalid', error: 'Off, for a time, until you turn it off, or until the work here ends.' };
    if (to === 'time' && !Number.isFinite(m)) return { ok: false, code: 'invalid', error: 'A number of minutes: from 1 to 1,440.' };
    look();   // (whether there is work is asked now, not remembered)
    if (to === 'work' && !work) return { ok: false, code: 'no-work', error: 'Nothing is running here now.' };
    const before = letters();
    choose(more);
    const changed = letters() !== before;
    if (to === 'off') off();
    else if (to) {
      hold = to; tries = 0; trouble = null;
      minutes = to === 'time' ? Math.min(CUP_MOST, Math.max(1, Math.round(m))) : null;
      until = minutes ? now() + minutes * 60_000 : null;
      run();
    } else if (changed && hold) { tries = 0; trouble = null; run(); }
    if (to || changed) write();
    say();
    return { ok: true };
  }

  const k = (able && kept()) || {};
  choose(k);
  if (k.hold && Math.abs(started() - k.started) < SAME_START_MS) {
    const left = k.until - now();
    if (k.hold === 'time' && left > 0 && left <= CUP_MOST * 60_000) { hold = 'time'; until = k.until; minutes = Number.isInteger(k.minutes) ? k.minutes : null; }
    else if (k.hold === 'open' || k.hold === 'work') hold = k.hold;
  }
  const timer = able ? setInterval(look, lookMs) : null;
  timer?.unref?.();
  return { status, look, set,
    // it is held by something macOS counts on battery too (-s it counts only on the charger)
    holding: () => !!child && (what.screen || what.computer || what.keys),
    dispose() { over = true; if (timer) clearInterval(timer); letGo(); } };   // (what is kept stays: the next engine goes on from it)
}

// When this computer started (ms), or NaN where that cannot be read: then no start is the same as another.
function startedAt() { try { return Date.now() - uptime() * 1000; } catch { return NaN; } }

// Whether the Mac runs on its charger: true, false, or null when it does not say.
export function readPower(run = execFile) {
  return new Promise((resolve) => {
    try {
      run('/usr/bin/pmset', ['-g', 'batt'], { timeout: 5000 }, (err, out) => {
        const m = err ? null : /drawing from '(AC|Battery)/.exec(String(out));
        resolve(m ? m[1] === 'AC' : null);
      });
    } catch { resolve(null); }
  });
}

// "2:10 am", or "Dec 23, 11:14 pm" when it was another day than `ref`.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function clockOf(ms, ref = ms) {
  const d = new Date(ms), r = new Date(ref), h12 = d.getHours() % 12 || 12;
  const clock = `${h12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;
  return d.getFullYear() === r.getFullYear() && d.getMonth() === r.getMonth() && d.getDate() === r.getDate() ? clock : `${MONTHS[d.getMonth()]} ${d.getDate()}, ${clock}`;
}
const span = (ms) => { const m = Math.max(1, Math.round(ms / 60_000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };
// What the conversation is told after a sleep, in one line.
export function sleptLine({ from, to, held, plugged, on = true, cup = false }) {
  const when = `This computer was asleep from ${clockOf(from, to)} to ${clockOf(to)} (${span(to - from)}), and nothing ran in that time.`;
  if (cup) return `${when} You had asked for it to stay awake (the cup in kode's toolbar), so the lid was closed, Sleep was chosen, or the battery ran out.`;
  if (held === 'wait' && plugged === false) return `${when} It was on battery, where y3kode keeps it awake only while a turn is running: plugged in, it stays awake for work that waits too.`;
  if (held) return `${when} y3kode was keeping it awake, so the lid was closed, Sleep was chosen, or the battery ran out.`;
  if (!on) return `${when} Staying awake while there is work is switched off (the context panel in kode has the switch).`;
  return when;
}
