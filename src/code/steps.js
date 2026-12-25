// A LONG RUN OF SMALL STEPS IS ONE LINE (27 Dec 2026, made while a real Claude lived in y3kode for a whole piece of work).
// A coder at work reads forty files and runs sixty commands, and each stood in the conversation as a row of its own: what
// it said, what it changed and what went wrong were somewhere among them, a screen or two apart. So a run of steps that
// are over and went well is put away behind one line that says what they were ("Read 12 files · ran 9 commands · 3m 20s"),
// and a press lays them out again. Never put away: anything it said, a change to a file, a helper, a question, a step
// that failed or was refused, a step still under way, and the newest few while it works, which are what one watches.
//
// Nothing is taken out of the page: the rows are there, not shown, so whatever finds a row by its number still does.

import { h, icon } from './dom.js';

export const NEWEST = 3, LEAST = 3;   // how many stay in sight at the end while it works; fewer than LEAST are left as they are
const LOUD = new Set(['edit', 'write', 'task']);

// 'step': one that may be put away; 'thin': draws little or nothing between two steps and goes with them (a thought, an
// empty reply); null: it stays, and the run ends at it.
// (Claude Code lists a command as a job after a few seconds, so having been one says nothing; one sent to the background does.)
export function rankOf(it) {
  if (!it) return null;
  if (it.kind === 'tool') return it.status === 'ok' && !LOUD.has(it.tkind) && !it.diff && !(it.children || []).length && !it.background ? 'step' : null;
  if (it.kind === 'assistant') return it.done && !(it.blocks || []).some((b) => b.kind !== 'thinking' && String(b.text || '').trim()) ? 'thin' : null;
  return null;
}
// The runs among `items`, each a list of them. `live`: the coder is at work, and the newest steps stay out.
export function runsOf(items, live = false) {
  const runs = []; let run = [];
  const end = () => { while (run.length && rankOf(run.at(-1)) === 'thin') run.pop(); if (run.filter((x) => rankOf(x) === 'step').length >= LEAST) runs.push(run); run = []; };
  let to = items.length;
  if (live) { let n = 0; while (to > 0 && n < NEWEST) { to--; if (items[to].kind === 'tool') n++; } }
  for (let i = 0; i < to; i++) { const r = rankOf(items[i]); if (!r) end(); else if (r === 'step' || run.length) run.push(items[i]); }
  end();
  return runs;
}
const span = (ms) => { const s = Math.round(ms / 1000); return s < 1 ? '' : s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
const many = (n, one, more) => (n === 1 ? one : more.replace('#', n));
// What a run was, in a line.
export function saysOf(run) {
  const of = (k) => run.filter((x) => x.kind === 'tool' && x.tkind === k), steps = run.filter((x) => x.kind === 'tool');
  const files = new Set(of('read').map((x) => x.input?.file_path || x.input?.path || x.uid)).size, found = of('search').length, ran = of('bash').length, web = of('web').length, orb = steps.filter((x) => /__orb$/.test(x.name || '')).length;
  const rest = steps.length - of('read').length - found - ran - web - orb;
  const said = [files && many(files, 'read a file', 'read # files'), found && many(found, 'searched once', 'searched # times'), ran && many(ran, 'ran a command', 'ran # commands'),
    web && many(web, 'looked on the web', 'looked on the web # times'), orb && many(orb, 'moved the orb', 'moved the orb # times'), rest && many(rest, 'one other step', '# other steps')].filter(Boolean);
  const t = span(steps.reduce((n, x) => n + (x.ms > 0 ? x.ms : 0), 0));
  const line = said.join(' · ');
  return line.charAt(0).toUpperCase() + line.slice(1) + (t ? ` · ${t}` : '');
}

// `list`: the conversation's element, its rows its children (dataset.uid); `find(uid)`: the item of a row.
export function createSteps({ list, find }) {
  const open = new Set();   // the steps laid out by hand: a run with one of them stays out
  const lines = new Map();  // the first row's uid → its line
  function put(live) {
    const rows = [...list.children].filter((el) => el.dataset?.uid), items = rows.map((el) => find(Number(el.dataset.uid)));
    const at = new Map(items.map((it, i) => [it, rows[i]])), away = new Set(), kept = new Set();
    for (const run of runsOf(items.map((it) => it || {}), live)) {
      const out = run.some((it) => open.has(it.uid)), first = run[0].uid, head = at.get(run[0]);
      if (out) for (const it of run) open.add(it.uid); else for (const it of run) away.add(at.get(it));
      let l = lines.get(first);
      if (!l) {
        // (one that grew at its head, as older lines came in, keeps its line)
        const old = [...lines].find(([uid, x]) => !kept.has(uid) && x.run.some((it) => it.uid === first) || (!kept.has(uid) && run.some((it) => it.uid === uid)));
        if (old) { l = old[1]; lines.delete(old[0]); } else {
          const text = h('span.cv-steps-say'), el = h('button.cv-steps', { type: 'button' }, icon('chevron'), text);
          l = { el, text, run };
          el.addEventListener('click', () => { const on = l.run.some((it) => open.has(it.uid)); for (const it of l.run) if (on) open.delete(it.uid); else open.add(it.uid); put(l.live); });
        }
        lines.set(first, l);
      }
      kept.add(first); l.run = run; l.live = live;
      const said = saysOf(run); if (l.text.textContent !== said) l.text.textContent = said;
      if (l.el.getAttribute('aria-expanded') !== String(out)) { l.el.setAttribute('aria-expanded', String(out)); l.el.title = out ? 'Put these steps away' : 'Show these steps'; }
      if (l.el.nextSibling !== head) list.insertBefore(l.el, head);
    }
    for (const [uid, l] of lines) if (!kept.has(uid)) { l.el.remove(); lines.delete(uid); }
    for (const el of rows) { const w = away.has(el); if (el.classList.contains('cv-away') !== w) el.classList.toggle('cv-away', w); }
  }
  return {
    put,
    // a row about to be gone to is laid out first, with its run
    show(uid) { const l = [...lines.values()].find((x) => x.run.some((it) => it.uid === uid)); if (!l || l.run.some((it) => open.has(it.uid))) return false; for (const it of l.run) open.add(it.uid); put(l.live); return true; },
    clear() { lines.clear(); },
    get open() { return open; },
  };
}
