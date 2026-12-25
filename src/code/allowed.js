// ALLOWED: what Claude may do in this folder without asking, to take back, and the hooks that run by themselves (27 Dec
// 2026; the engine's allowed.mjs, y3kode 0.3.80). An "always" on a card was pressed once and never seen again. The page only
// ever takes one away: to allow a thing there is the card, when it is asked for.

import { h, swap } from './dom.js';
import { MODE_INFO } from './protocol.js';

export const ALLOWED_ENGINE = '0.3.80';
export const BEGINS_ENGINE = '0.3.83';   // (for a coder that keeps no list: how a conversation in the folder begins)
const host = (r) => /^domain:(.+)$/.exec(r)?.[1];
// A rule of Claude Code's in plain words: [what, the thing itself]. One it does not know is shown as it is written.
export function ruleSaid(rule) {
  const m = /^(\w+)(?:\(([\s\S]*)\))?$/.exec(rule);
  const mcp = /^mcp__(.+?)(?:__(.+))?$/.exec(rule);
  if (mcp) return [`${mcp[1].replace(/_/g, ' ')}, a connector:`, mcp[2] && mcp[2] !== '*' ? mcp[2].replace(/_/g, ' ') : 'everything it offers'];
  if (!m) return ['', rule];
  const [, tool, what] = m, all = what === undefined || what === '*' || what === '**';
  if (tool === 'Bash' || tool === 'PowerShell') {
    if (all) return ['Run', 'any command'];
    const begins = /^([\s\S]*?)(?::\*| \*)$/.exec(what);
    return begins && !begins[1].includes('*') ? ['Run what begins', begins[1]] : ['Run', what];
  }
  if (tool === 'WebFetch') return ['Read', all ? 'any web page' : host(what) || what];
  if (tool === 'WebSearch') return ['Search', 'the web'];
  if (tool === 'Read') return ['Read', all ? 'any file' : what];
  if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(tool)) return ['Change', all ? 'any file' : what];
  if (tool === 'Skill' && !all) return ['Use the skill', what];
  return ['', rule];
}
const WHEN = { PreToolUse: 'before', PostToolUse: 'after', PostToolUseFailure: 'when one fails:', UserPromptSubmit: 'when you send a message', Stop: 'when it finishes', SubagentStop: 'when a helper finishes', SessionStart: 'when a conversation begins', SessionEnd: 'when a conversation ends', PreCompact: 'before it makes room', Notification: 'when it wants you', PermissionRequest: 'when it asks for' };
export const hookSaid = (k) => { const w = WHEN[k.on] || k.on, tools = /^(PreToolUse|PostToolUse|PostToolUseFailure|PermissionRequest)$/.test(k.on); return tools ? `${w} ${k.match ? k.match.split('|').join(', ') : 'every step'}` : w; };

export function createAllowed(d) {
  let sid = null, got = null, said = '', asked = 0, busy = '', was = '', state = '', mode = '';
  const why = (s) => (!s ? 'Open a conversation, and what it may do without asking is listed here.' : s.hands ? 'Only Claude Code keeps such a list.'
    : d.version() === '0' ? 'Looking…' : !d.least(d.version(), (s.provider || 'claude') === 'claude' ? ALLOWED_ENGINE : BEGINS_ENGINE) ? 'This comes with a newer y3kode: update it in Coding tools.' : '');
  async function look() {
    const s = d.session(), n = ++asked; if (!d.up('allowed') || !s || why(s)) return;
    const r = await Promise.resolve(d.cmd({ cmd: 'session.allowed', sid: s.sid })).catch(() => null);
    if (n !== asked || sid !== s.sid) return;
    if (r?.ok) { got = r; said = ''; } else { got = null; said = r?.error || 'No answer came.'; }
    paint();
  }
  const soon = () => { if (d.up('allowed')) for (const ms of [400, 2500]) setTimeout(look, ms); };
  async function back(x) {
    if (busy) return;
    const of = sid; busy = x.id; asked++; paint();
    const r = await Promise.resolve(d.cmd({ cmd: 'session.takeBack', sid: of, rule: x.id })).catch(() => null);
    busy = ''; if (sid !== of) return;
    if (r?.now) got = r.now;
    if (!r?.ok) d.toast(r?.error || 'It could not be taken back.');
    else if (x.kind === 'begins') d.toast('A new conversation here asks first. This one goes on as it is: its own switch is by the message box.');
    else d.toast(r.held ? 'Taken out of the folder. This conversation still holds it, and lets it go when it is opened again.' : 'Taken back. It asks again from now on.');
    paint(); if (!r?.now) look();
  }
  const row = (x) => {
    const [w, thing] = ruleSaid(x.rule), frees = x.kind === 'allow' || x.kind === 'dir';
    const b = frees ? h('button.th-act', { type: 'button', disabled: !!busy, 'aria-label': `Take back: ${x.kind === 'dir' ? '' : w} ${thing}` }, busy === x.id ? 'Taking…' : 'Take back') : null;
    b?.addEventListener('click', () => back(x));
    return h('div.al-row', h('div', { title: x.rule }, w && x.kind !== 'dir' ? h('span', w + ' ') : null, h('code', x.kind === 'dir' ? x.rule : thing), x.from === 'shared' ? h('em', 'in the settings everybody with this repository has') : null), b);
  };
  function begins(mode) {
    const b = h('button.th-act', { type: 'button', disabled: !!busy, 'aria-label': 'New conversations here ask first' }, busy === 'begins' ? 'Taking…' : 'Ask first');
    b.addEventListener('click', () => back({ id: 'begins', kind: 'begins' }));
    return h('div.al-row', h('div', h('span', `${MODE_INFO[mode].long}. `), h('em', MODE_INFO[mode].hint)), b);
  }
  function paint() {
    if (!d.up('allowed')) return;
    const no = why(d.session()), body = d.body('allowed'), sig = JSON.stringify([sid, no, said, busy, got]); if (sig === was) return; was = sig;
    const of = (k) => got.rules.filter((r) => r.kind === k).sort((a, b) => (a.from === 'shared') - (b.from === 'shared')),   // (what the person allowed here before what came with the repository)
      some = (title, kind) => { const l = of(kind); return l.length ? [h('div.kt-h', title), l.map(row)] : null; };
    d.say('allowed', 'Allowed', got ? String(of('allow').length + of('dir').length || '') : '');
    if (no || said || !got) { swap(body, h('div.muted.cv-small', no || said || 'Looking…')); return; }
    const at = body.scrollTop, n = got.beyond, free = got.begins === 'acceptEdits' || got.begins === 'auto';
    if (got.unlisted) {
      swap(body, h('div.kt-h', 'How a new conversation here begins'), free ? begins(got.begins) : h('div.muted.cv-small', `${MODE_INFO[got.begins]?.long || MODE_INFO.ask.long}.`),
        h('div.muted.cv-small.kt-own', 'What was allowed for longer than one conversation is kept by the coder itself, and only Claude Code gives y3kode a list of it.'));
      return;
    }
    swap(body,
      // (0.3.81: "for this session" on a card used to become the folder's own way, unsaid; this is where it is seen, and undone)
      free ? [h('div.kt-h', 'How a new conversation here begins'), begins(got.begins)] : null,
      h('div.kt-h', 'Without asking you'),
      of('allow').length ? of('allow').map(row) : h('div.muted.cv-small', 'Nothing has been allowed for good in this folder. When it asks and you answer “always”, that stands here, and can be taken back.'),
      of('allow').length ? h('div.muted.cv-small', 'Until y3kode 0.3.80 one “always” gave everything its card offered. If something here is not what you meant to allow, take it back.') : null,
      some('Folders it may work in besides this one', 'dir'), some('It always asks first', 'ask'), some('It may never', 'deny'),
      h('div.kt-h', 'What runs by itself'),
      got.hooks.length ? got.hooks.map((k) => h('div.al-row', h('div', h('span', hookSaid(k) + ' '), h('code', k.does), k.from === 'shared' ? h('em', 'in the settings everybody with this repository has') : null))) : h('div.muted.cv-small', 'No hooks in this folder. A hook is a command of your own that Claude Code runs at a certain moment, such as a formatter after every change.'),
      n.rules || n.hooks ? h('div.muted.cv-small.kt-own', `Besides these, ${[n.rules ? `${n.rules} allowed` : '', n.hooks ? `${n.hooks} hook${n.hooks === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')} in your own settings, for every folder. Claude Code’s /permissions and /hooks, in a terminal, show those.`) : null);
    body.scrollTop = at;
  }
  function draw() {
    if (!d.up('allowed')) return;
    const s = d.session();
    if ((s?.sid || null) !== sid) { sid = s?.sid || null; got = null; said = ''; busy = ''; asked++; state = s?.state; mode = s?.mode; paint(); look(); return; }
    if (s && said && state !== s.state) look();   // (open again: now it can say)
    if (s && mode && s.mode !== mode) soon();   // (the switch: how the folder begins may have gone with it)
    state = s?.state; mode = s?.mode;
    paint();
  }
  return { show() { was = ''; const had = sid; draw(); if (had && had === sid) look(); }, hide() { asked++; }, draw, // (Claude Code saves an "always" and then reads its file again, in its own time)
    changed: soon };
}
