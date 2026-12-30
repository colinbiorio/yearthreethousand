// WHAT STANDS IN THE DESK'S OWN PANELS (deck.js; 27 Dec 2026): the threads, the jobs of the conversation on screen, the
// folder's files and a terminal in it. Each is { show(), hide(), draw() }: shown, it fills its body and keeps itself
// true; hidden, it holds no timer. A panel draws again only when what it says has changed (`same`), into the elements it
// has, so nothing under a hand or a caret is taken away.
//
// `d` (code-view.js): { cmd, body(id), say(id, title, note), up(id), session(), version(), least(have, want), toast,
//   solids, folderName, ago, recent(), ... } and, for each panel, what only the room can do.

import { h, s as svg, icon, swap } from './dom.js';
import { glyph } from './render/unimat.js';
import { taskName, taskStats, taskTook, todoList } from './render/items.js';
import { highlight, langOf } from './render/highlight.js';
import { copyText, markdown } from './render/markdown.js';
import { holdsSecret } from './hide.js';
import { createOrrery } from './orrery.js';

export const THREADS_ENGINE = '0.3.71';
export const PR_ENGINE = '0.3.73';
export const JOBS_STOP_ENGINE = '0.3.73';   // the first y3kode that can stop one job (session.stopTask)
const btn = (cls, title, kids, fn) => { const b = h('button.' + cls, { type: 'button', title }, kids); b.addEventListener('click', (e) => { e.stopPropagation(); fn(b); }); return b; };
// what a file can be seen as, by its name (pages.js draws it): a page, a document, a drawing, a picture, or nothing
export function kindOf(path) {
  const x = /\.([a-z0-9]+)$/i.exec(String(path || ''))?.[1]?.toLowerCase();
  return x === 'html' || x === 'htm' ? 'page' : x === 'md' || x === 'markdown' ? 'doc' : x === 'svg' ? 'drawing' : /^(png|jpe?g|gif|webp)$/.test(x || '') ? 'picture' : null;
}
const plain = (s, n) => String(s || '').replace(/[`*_#>]+/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// the first few words of what is asked: a thread's name until it is given another
export function titleOf(text, most = 56) {
  const t = String(text || '').trim().split('\n')[0].replace(/\s+/g, ' ').trim();
  if (t.length <= most) return t || 'A piece of work';
  const cut = t.slice(0, most + 1), at = cut.lastIndexOf(' ');
  return cut.slice(0, at > most * 0.5 ? at : most).replace(/[\s,.;:]+$/, '') + '…';
}

// ---- THREADS ----------------------------------------------------------------------------------------------------------
// Which of four a thread stands under, and how its solid turns.
export function groupOf(t, s) {
  if (t.done) return 'done';
  if (s && s.state !== 'ended' && s.waiting) return 'ask';
  if (s && s.state === 'running') return 'run';
  // (28 Dec 2026: a turn over with a job of its own still going is not at rest; it was said to have come back, and had nothing yet)
  if (t.busy || (s && s.state !== 'ended' && [...(s.agents?.values() || [])].some((a) => a.status === 'running'))) return 'run';
  return 'rest';
}
const GROUPS = [['ask', 'Needs you'], ['run', 'Working'], ['rest', 'At rest'], ['done', 'Done']];
export function createThreads(d) {
  let list = [], asked = 0, timer = 0, was = '', form = null, folded = true, copyDefault = false;
  const rows = new Map();   // tid → { el, solid, name, line, when, acts }
  let top = null, more = null, groups = null;
  const plus = glyph('plus');   // (one, kept through every drawing of the list: it is poured once)
  const able = () => d.least(d.version(), THREADS_ENGINE);

  async function read() {
    clearTimeout(timer); timer = 0;
    if (!able()) { draw(); return; }
    const mine = ++asked;
    const r = await d.cmd({ cmd: 'thread.list' }).catch(() => null);
    if (mine !== asked || !r?.ok) return;
    list = r.threads || [];
    draw(); d.changed();
  }
  const soon = () => { if (!timer) timer = setTimeout(read, 160); };

  function row(id, onOpen) {
    let r = rows.get(id);
    if (r) return r;
    const solid = d.solids.solid(id, 'rest', 30), name = h('b.th-name'), line = h('span.th-line'), when = h('span.th-when'), acts = h('span.th-acts');
    const open = h('button.th-open', { type: 'button' }, solid, h('span.th-what', name, line), when);
    const el = h('div.th-row', open, acts);
    r = { el, open, solid, name, line, when, acts, said: '' };
    open.addEventListener('click', () => onOpen(r));
    rows.set(id, r);
    return r;
  }
  function fill(r, { title, line, when, state, on, tip, acts }) {
    d.solids.set(r.solid, state);
    r.el.className = 'th-row t-' + state + (on ? ' on' : '');
    r.open.setAttribute('aria-current', String(!!on));
    r.open.title = tip || '';
    d.settle(r.name, title); d.settle(r.line, line);
    if (r.when.textContent !== when) r.when.textContent = when;
    const key = acts.map((a) => a[0]).join();
    if (r.said !== key) { r.said = key; swap(r.acts, acts.map(([, title2, ic, fn]) => btn('th-act', title2, icon(ic), fn))); }
  }
  const doing = (s) => (s ? d.doing(s) : '');
  function draw() {
    if (!d.up('threads')) return;
    const body = d.body('threads');
    if (!top) {
      top = h('div.th-top'); groups = h('div.th-groups'); more = h('div.th-more');
      swap(body, top, groups, more);
    }
    // the conversation, first and always: the one with everything in it
    const main = d.conversation();
    const c = row('the-conversation', () => d.openConversation());
    fill(c, { title: main?.title || 'The conversation', line: main ? doing(main) || (main.state === 'ended' ? 'at rest: say something and it goes on' : main.state === 'running' ? 'working' : 'here whenever you are') : 'pick up where you left it',
      when: main?.lastAt ? d.ago(main.lastAt) : '', state: main?.waiting ? 'ask' : main?.state === 'running' ? 'run' : 'rest', on: !!main && d.session()?.sid === main.sid, tip: 'Your one conversation with the coder', acts: [] });
    if (c.el.parentNode !== top) top.prepend(c.el);
    const live = list.map((t) => { const s = d.held(t.sid); return { t, s, g: groupOf(t, s) }; });
    const sig = JSON.stringify([live.map((x) => [x.t.tid, x.g]), folded, able(), !!form]);
    for (const x of live) {
      const { t, s, g } = x, r = row(t.tid, () => d.openThread(threadNow(t.tid)));
      const line = g === 'ask' ? 'waiting for your answer' : g === 'run' ? doing(s) || (s?.state === 'running' || !t.report ? 'working' : 'waiting for a job it started') : plain(t.report, 160) || (t.lost ? 'its record is gone from this computer' : 'nothing said yet');
      fill(r, { title: t.title, line, when: d.ago(Math.max(t.touched, s?.lastAt || 0)), state: g, on: d.session()?.sid === t.sid,
        tip: [t.title, t.branch ? `${d.folderName(t.from || t.cwd)}, in a copy of its own on ${t.branch}` : t.cwd].join('\n'),
        acts: [
          ...(g === 'run' || g === 'ask' ? [['stop', 'Stop what it is doing', 'stop', () => d.cmd({ cmd: 'session.interrupt', sid: t.sid })]] : []),
          ...(g === 'rest' ? [['done', 'It is done: put it away', 'check', () => mark(t, true)]] : []),
          ...(g === 'done' ? [['back', 'Bring it back', 'back', () => mark(t, false)], ...(t.from ? [['drop', 'Delete its copy of the files. The branch and its commits stay', 'close', () => drop(t)]] : [])] : []),
        ] });
    }
    d.say('threads', 'Threads', live.some((x) => x.g === 'ask') ? 'needs you' : live.filter((x) => x.g === 'run').length ? `${live.filter((x) => x.g === 'run').length} working` : '');
    if (sig === was) return;
    was = sig;
    const parts = [];
    for (const [g, title] of GROUPS) {
      const of = live.filter((x) => x.g === g);
      if (!of.length) continue;
      if (g === 'done') {
        const head = h('button.th-group.fold', { type: 'button', 'aria-expanded': String(!folded) }, icon('chevron'), `${title} · ${of.length}`);
        head.addEventListener('click', () => { folded = !folded; draw(); d.body('threads').querySelector?.('.th-group.fold')?.focus(); });
        parts.push(head);
        if (folded) continue;
      } else parts.push(h('div.th-group', title));
      parts.push(...of.map((x) => rows.get(x.t.tid).el));
    }
    swap(groups, parts);
    swap(more, !able() ? h('div.cv-small.muted', `Threads come with y3kode ${THREADS_ENGINE}: a piece of work with a fresh memory of its own, beside this conversation. Update y3kode to have them.`)
      : form ? form.el : [btn('th-new', 'A piece of work with a fresh memory of its own', [plus, 'New thread'], () => begin()),
        list.length ? null : h('div.cv-small.muted.th-why', 'One long conversation has to hold every job at once, and that is where a coder loses its way. Give a big piece of work a thread: it starts fresh with only what you tell it, and what it comes to is told back here.')]);
  }
  const threadNow = (tid) => list.find((t) => t.tid === tid);
  async function mark(t, done) { const r = await d.cmd({ cmd: 'thread.set', sid: t.sid, done }); if (!r?.ok) d.toast(r?.error || 'could not change it'); read(); }
  async function drop(t) {
    if (!(await d.confirm({ title: 'Delete this copy of the files?', text: `The folder made for “${t.title}” is removed from this computer. Its branch, ${t.branch}, and everything committed on it stay. If anything in it is not committed, it is kept.`, ok: 'Delete the copy', cancel: 'Keep it' }))) return;
    const r = await d.cmd({ cmd: 'thread.set', sid: t.sid, drop: true });
    d.toast(r?.ok ? 'The copy is gone. Its branch stays.' : r?.error || 'could not remove it'); read();
  }

  // a new one: what the work is, in which folder, and whether in a copy of its own
  function begin(text = '') {
    if (!able()) return;
    const s = d.session(), folders = d.recent();
    const what = h('textarea.th-brief', { rows: 5, maxlength: 12000, placeholder: 'What is the work? It knows nothing else, so say what you want, where, and what done looks like.', 'aria-label': 'What the thread is for' });
    what.value = text;
    const here = s?.cwd && folders.some((f) => f.path === s.cwd) ? s.cwd : folders[0]?.path;
    const where = h('select.th-where', { 'aria-label': 'Folder' }, folders.map((f) => h('option', { value: f.path, title: f.path }, f.name || d.folderName(f.path))));
    if (here) where.value = here;
    const copy = h('input', { type: 'checkbox' }); copy.checked = copyDefault;
    const go = btn('btn.btn-allow.th-go', 'Begin (⌘ Enter)', 'Begin', () => run());
    const no = btn('btn', 'Leave it', 'Cancel', () => { form = null; draw(); d.body('threads').querySelector?.('.th-new')?.focus(); });
    const err = h('div.cv-note.err', { hidden: true });
    async function run() {
      const said = what.value.trim();
      if (!said || go.disabled) { what.focus(); return; }
      go.disabled = true; go.textContent = copy.checked ? 'Making its copy…' : 'Beginning…'; err.hidden = true; copyDefault = copy.checked;
      const r = await start({ title: titleOf(said), brief: said, cwd: where.value || here, copy: copy.checked, open: true });
      if (r.ok) { form = null; draw(); return; }
      go.disabled = false; go.textContent = 'Begin'; err.textContent = r.error; err.hidden = false;
    }
    const free = h('div.muted.cv-small.th-free'), sayFree = () => { free.textContent = d.threadMode?.(where.value || here) || ''; };   // (how much it may do on its own)
    where.addEventListener('change', sayFree); sayFree();
    const el = h('div.th-form', what, folders.length > 1 ? h('label.th-field', icon('folder'), where) : null, free,
      h('label.th-field.th-copy', copy, h('span', 'in a copy of its own', h('i', 'a new branch, so nothing here is written over'))), err, h('div.cv-acts', no, go));
    what.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); } else if (e.key === 'Escape') { e.stopPropagation(); no.click(); } });
    form = { el }; draw(); el.scrollIntoView?.({ block: 'nearest' }); what.focus({ preventScroll: true });
  }
  async function start({ title, brief, cwd, copy = false, offer = null, open = false }) {
    if (!able()) return { ok: false, error: `Threads come with y3kode ${THREADS_ENGINE}. Update y3kode to have them.` };
    if (!cwd) return { ok: false, error: 'Choose a folder first.' };
    const r = await d.begin({ cwd, thread: { title, copy, ...(offer ? { offer } : {}) }, brief, open });
    read();
    return r;
  }
  return { show() { was = ''; draw(); read(); }, hide() {}, draw, read, soon, begin, start, able,
    get list() { return list; }, byOffer: (id) => list.find((t) => t.offer === id) || null, byId: (tid) => list.find((t) => t.tid === tid) || null,
    // what came back since the person last spoke in the conversation: at rest, with something said, and not put away
    back: (since) => (since ? list.filter((t) => !t.done && t.report && t.reportAt > since && groupOf(t, d.held(t.sid)) === 'rest') : []), by: (sid) => list.find((t) => t.sid === sid) || null };
}

// ---- JOBS: what this conversation has in hand, and what runs beside it ----------------------------------------------------
// A JOB IS STOPPED FROM ITS ROW, AND ONE THAT IS OVER SAYS HOW LONG IT TOOK (27 Dec 2026; made by a real Claude at
// work in kode, on trial). The stop is Claude Code's own for one task (the engine's
// session.stopTask, y3kode 0.3.73): the helper or the command ends and the turn goes on, where Esc ends the turn. It is
// offered only where it can be done (that engine, Claude Code, a job still running), is not asked twice of one job, and
// a no is said in the engine's own words. The row changes when Claude Code says the job ended, never on the press alone.
// How long: "Took 1m 05s" before what it came to, in the line and not only at the row's end, which a narrow panel hides.
const ENDED_WELL = new Set(['completed', 'done', 'success']), STOPPED = new Set(['stopped', 'killed', 'cancelled', 'canceled', 'interrupted']);
export function jobEnded(a) {
  const took = taskTook(a), how = ENDED_WELL.has(a.status) ? 'Took' : STOPPED.has(a.status) ? 'Stopped after' : 'Failed after';
  const head = took ? `${how} ${took}` : ENDED_WELL.has(a.status) ? '' : STOPPED.has(a.status) ? 'Stopped' : 'Failed';
  const came = plain(a.summary, 160);   // (a command's own words for it are often only its name again)
  return [head, came === plain(a.description, 160) ? '' : came].filter(Boolean).join(' · ') || 'Done';
}
export function createJobs(d) {
  let timer = 0, was = '', rows = new Map(), sky = null, skyOf = null;   // sky: the same jobs as a small system of worlds (orrery.js)
  function worlds(s, todos, run, over) {
    if (!d.solids.stage) return null;
    sky ||= createOrrery({ solids: d.solids, tints: d.tints, press: (id) => { const x = d.session(), a = x?.agents.get(id); if (a) d.reveal(x, a); } });
    sky.say({ fresh: skyOf !== (s?.sid || ''), on: s?.state === 'running', run: run.map((a) => ({ id: a.taskId, name: plain(a.description || taskName(a), 60) })),
      ended: new Map(over.map((a) => [a.taskId, ENDED_WELL.has(a.status) ? 'done' : 'off'])), todo: todos.map((t) => (t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'on' : 'to')) });
    skyOf = s?.sid || '';
    return sky.el;
  }
  const stopping = new Set();   // the jobs a stop is out for: asked once each
  const canStop = (s) => !!s && (s.provider || 'claude') === 'claude' && d.least(d.version(), JOBS_STOP_ENGINE);
  async function stop(s, a, b) {
    if (stopping.has(a.taskId)) return;
    stopping.add(a.taskId); b.disabled = true; draw();
    const r = await Promise.resolve(d.cmd({ cmd: 'session.stopTask', sid: s.sid, taskId: a.taskId })).catch(() => null);
    if (r?.ok) return;   // (it stays "stopping…" until Claude Code says it ended)
    stopping.delete(a.taskId); b.disabled = false;
    d.toast?.(r?.error || 'That job could not be stopped.');
    draw();
  }
  function draw() {
    if (!d.up('jobs')) return;
    clearTimeout(timer); timer = 0;
    const s = d.session(), body = d.body('jobs'), now = Date.now();
    const todos = s?.todos || [], all = s ? [...s.agents.values()] : [];
    const run = all.filter((a) => a.status === 'running'), over = all.filter((a) => a.status !== 'running').slice(-8).reverse();
    const done = todos.filter((t) => t.status === 'completed').length;
    for (const id of stopping) if (!run.some((a) => a.taskId === id)) stopping.delete(id);
    d.say('jobs', 'Jobs', run.length ? `${run.length} running` : todos.length ? `${done} of ${todos.length}` : '');
    const able = canStop(s);
    const sig = JSON.stringify([s?.sid, s?.state === 'running', able, todos.map((t) => [t.text || t.content, t.status]), run.map((a) => a.taskId), over.map((a) => [a.taskId, a.status])]);
    if (sig !== was) {
      was = sig; rows = new Map();
      const job = (a, live) => {
        const state = live ? 'run' : ENDED_WELL.has(a.status) ? 'done' : 'off';
        const line = h('span.th-line'), when = h('span.th-when'), name = a.description || taskName(a);
        const el = h('button.th-open.jb', { type: 'button', title: 'Show it in the conversation' }, d.solids.solid(a.taskId, state, 28), h('span.th-what', h('b.th-name', name), line), when);
        el.addEventListener('click', () => d.reveal(s, a));
        rows.set(a.taskId, { a, line, when, live });
        const halt = live && able ? btn('th-act.jb-stop', 'Stop this job', icon('stop'), (b) => stop(s, a, b)) : null;
        if (halt) { halt.setAttribute('aria-label', `Stop this job: ${plain(name, 80)}`); halt.disabled = stopping.has(a.taskId); }
        return h('div.th-row.t-' + state, el, halt ? h('span.th-acts', halt) : null);
      };
      const above = worlds(s, todos, run, over);
      swap(body, above, !s ? h('div.muted.cv-small.or-say', 'What the coder has in hand is listed here once it begins.') : [
        todos.length ? [h('div.jb-bar', { role: 'img', 'aria-label': `${done} of ${todos.length} done` }, todos.map((t) => h('i.' + (t.status === 'completed' ? 'done' : t.status === 'in_progress' ? 'on' : 'to')))),
          todoList(todos.map((t) => ({ text: t.text || t.content, status: t.status })))] : null,
        run.length ? [h('div.th-group', 'Running'), run.map((a) => job(a, true))] : null,
        over.length ? [h('div.th-group', 'Finished'), over.map((a) => job(a, false))] : null,
        !todos.length && !all.length ? h('div.muted.cv-small.or-say', 'Nothing in hand. Its steps, its helpers and what it leaves running are listed here as it works.') : null]);
    }
    for (const r of rows.values()) {
      // (one that is over: how long it took is in its line, so the row's end keeps only its tool uses and tokens)
      const line = r.live ? (stopping.has(r.a.taskId) ? 'stopping…' : r.a.text || 'working') : jobEnded(r.a), when = taskStats(r.a, now, { time: r.live });
      if (r.line.textContent !== line) r.line.textContent = line;
      if (r.when.textContent !== when) r.when.textContent = when;
    }
    if (run.length) timer = setTimeout(draw, 1000);
  }
  return { show() { was = ''; draw(); }, hide() { clearTimeout(timer); timer = 0; }, draw };
}

// ---- FILES: the folder, and a file of it to read --------------------------------------------------------------------------
// WHERE ONE WAS IN A FOLDER IS KEPT (27 Dec 2026; begun by a real Claude at work in kode, on trial). For each folder: the
// folders of it that stood open and the file that was being read. Names only, never what is in a file; on this device and
// nowhere else; the forty folders last looked in. Read with care: anything that is not such a list is nothing kept.
export const FILES_KEY = 'y3k-code:files';
const PLACES_MAX = 40, OPEN_MAX = 200;
const aPath = (x) => typeof x === 'string' && x.length > 0 && x.length <= 1024;
export function readPlaces(text) {
  let v = null; try { v = JSON.parse(text || 'null'); } catch { /* not ours */ }
  const out = new Map();
  if (!v || v.v !== 1 || !v.f || typeof v.f !== 'object' || Array.isArray(v.f)) return out;
  for (const [cwd, p] of Object.entries(v.f).slice(-PLACES_MAX)) {
    if (!aPath(cwd) || !p || typeof p !== 'object') continue;
    out.set(cwd, { open: (Array.isArray(p.o) ? p.o : []).filter(aPath).slice(0, OPEN_MAX), reading: aPath(p.r) ? p.r : null });
  }
  return out;
}
// (the one just looked in goes last, so the oldest is the one let go)
export function keepPlace(places, cwd, open, reading) {
  places.delete(cwd);
  const o = [...open].filter(aPath).slice(0, OPEN_MAX);
  if (o.length || aPath(reading)) places.set(cwd, { open: o, reading: aPath(reading) ? reading : null });
  while (places.size > PLACES_MAX) places.delete(places.keys().next().value);
  return JSON.stringify({ v: 1, f: Object.fromEntries([...places].map(([k, p]) => [k, { o: p.open, ...(p.reading ? { r: p.reading } : {}) }])) });
}

// MORE THAN ONE FOLDER (27 Dec 2026; the engine's session.folders, y3kode 0.3.82). A site and the server it speaks to are often
// two repositories, and a conversation held one: the other was reached for by its full path, asked about file by file. Here
// each folder it has is a chip, a press looks in it, and "+ folder" opens one more to this conversation and to no other.
export const FOLDERS_ENGINE = '0.3.82';
export const foldersOf = (s) => (s?.cwd ? [s.cwd, ...(s.folders || []).filter((f) => f !== s.cwd)] : []);
export function createFiles(d) {
  let sidWas = null, chosen = null, adding = null, busy = '', chipsWas = '';   // chosen: the folder looked in, when it is not the conversation's own
  const rooms = h('div.fl-rooms', { role: 'toolbar', 'aria-label': 'Folders' }), more = h('div.fl-more');
  const home = () => d.session()?.cwd || null;
  const named = (path) => (cwd && cwd !== home() ? cwd.replace(/[\\/]$/, '') + '/' + path : path);   // (its own are said from its folder, another's in full)
  const canAdd = () => { const s = d.session(); return !!s && (s.provider || 'claude') === 'claude' && !s.hands && !s.thread && d.least(d.version(), FOLDERS_ENGINE); };
  function look(c) { chosen = c === home() ? null : c; adding = null; q = ''; if (find) find.value = ''; plus(); draw(); chips(); }
  async function open(path) {
    const s = d.session(); if (!s || busy) return;
    busy = path; plus();
    const t = await Promise.resolve(d.cmd({ cmd: 'workspace.open', path })).catch(() => null);   // (trusted on the computer first, if it was not)
    const r = t?.ok ? await Promise.resolve(d.cmd({ cmd: 'session.folders', sid: s.sid, path: t.path, open: true })).catch(() => null) : t;
    busy = '';
    if (!r?.ok) { if (adding) adding.error = r?.code === 'declined' ? 'It was not trusted on the computer, so it stays shut.' : r?.error || 'No answer came.'; plus(); return; }
    if (d.session()?.sid !== s.sid) return;
    d.session().folders = r.folders;   // (the stream says it too, a moment later)
    look(t.path);
  }
  async function shut(path) {
    const s = d.session(); if (!s || busy) return;
    busy = path;
    const r = await Promise.resolve(d.cmd({ cmd: 'session.folders', sid: s.sid, path, open: false })).catch(() => null);
    busy = '';
    if (!r?.ok) { d.toast(r?.error || 'It could not be closed.'); return; }
    if (d.session()?.sid === s.sid) d.session().folders = r.folders;
    if (chosen === path) look(home()); else chips();
    d.toast(`${d.folderName(path)} is closed to this conversation. What it has read there it still knows.`);
  }
  async function step(path) {
    const r = await Promise.resolve(d.cmd({ cmd: 'workspace.browse', ...(path ? { path } : {}) })).catch(() => null);
    if (!adding) return;
    adding.at = r?.ok ? r : null; adding.error = r?.ok ? '' : r?.error || 'It could not be read.'; plus();
  }
  function plus() {
    if (!adding) { swap(more); return; }
    const have = foldersOf(d.session()), at = adding.at, sep = /[\\/]/;
    const row = (f, name, act, ic = 'folder') => { const b = h('button.fl-row', { type: 'button', title: f, disabled: !!busy }, icon(ic), h('span', name)); b.addEventListener('click', act); return b; };
    const known = d.recent().filter((f) => f.path && !have.includes(f.path)).slice(0, 8);
    const here = at?.path && !have.includes(at.path) && at.path !== at.home ? btn('btn.btn-allow', `Open ${at.path}`, busy ? 'Opening…' : `Open ${at.path.split(sep).pop()}`, () => open(at.path)) : null;
    if (here) here.disabled = !!busy;
    swap(more, h('div.fl-add', h('p.muted.cv-small', 'For this conversation alone. It reads there as it does in its own folder, and changes files there by the same rule: ', h('b', d.modeWord?.() || 'as it is set'), '.'),
      busy ? h('div.muted.cv-small', { role: 'status' }, `Opening ${d.folderName(busy)}. If it is new here, your computer asks you first.`) : null, adding.error ? h('div.cv-note.err', adding.error) : null,
      at ? [h('div.fl-at2', at.path), at.parent ? row(at.parent, '..', () => step(at.parent), 'back') : null, (at.entries || []).map((e) => row(e.path, e.name, () => step(e.path)))]
        : [known.map((f) => row(f.path, f.name || d.folderName(f.path), () => open(f.path))), row('', 'Another folder…', () => step(''), 'plus')],
      h('div.cv-acts', btn('btn', 'Leave it', 'Cancel', () => { adding = null; plus(); rooms.querySelector?.('.fl-plus')?.focus?.(); }), here)));
  }
  function chips() {
    const all = foldersOf(d.session()), can = canAdd(), on = cwd || home(), sig = JSON.stringify([all, can, on]); if (sig === chipsWas) return; chipsWas = sig;
    swap(rooms, all.length > 1 || can ? all.map((f, i) => { const b = h('button.fl-room' + (f === on ? '.on' : ''), { type: 'button', title: f, 'aria-pressed': String(f === on) }, icon('folder'), h('span', d.folderName(f))); b.addEventListener('click', () => look(f));
      return i ? h('span.fl-roomed', b, btn('fl-shut', `Close ${d.folderName(f)} to this conversation`, icon('close'), () => shut(f))) : b; }) : null,
      can ? btn('fl-room.fl-plus', 'Open another folder to this conversation', '+ folder', () => { adding = adding ? null : { at: null, error: '' }; plus(); if (adding) more.scrollIntoView?.({ block: 'nearest' }); }) : null);
  }
  let cwd = null, at = '', reading = null, q = '', asked = 0, wait = 0;
  let places = null;   // read once from the device, then held here: with no storage (a private window) it lasts as long as the room
  const place = (c) => (places ||= readPlaces(d.kept?.(FILES_KEY))).get(c) || { open: [], reading: null };
  const keep = () => { if (!cwd) return; place(cwd); d.keep?.(FILES_KEY, keepPlace(places, cwd, openDirs, reading)); };
  const kept = new Map(), openDirs = new Set();   // `${cwd}\n${path}` → its entries, for as long as the panel is this folder's
  let tree = null, find = null;
  const able = () => d.least(d.version(), THREADS_ENGINE);
  async function entries(path) {
    const k = cwd + '\n' + path;
    if (kept.has(k)) return kept.get(k);
    const r = await d.cmd({ cmd: 'workspace.tree', cwd, ...(path ? { path } : {}) });
    if (r?.ok) kept.set(k, r);
    return r;
  }
  function line(e, path, depth) {
    const full = path ? path + '/' + e.name : e.name;
    const el = h('button.fl-row', { type: 'button', title: e.shut ? 'It is likely to hold a key, so it is not shown here' : full, disabled: !!e.shut, style: { paddingLeft: 10 + depth * 14 + 'px' } }, icon(e.dir ? 'chevron' : 'file'), h('span', e.name));
    const wrap = h('div.fl-node', el);
    el.dataset.path = full;
    if (e.dir) {
      el.setAttribute('aria-expanded', String(openDirs.has(full)));
      const kids = h('div.fl-kids');
      const fill = async () => { const r = await entries(full); swap(kids, r?.ok ? [r.entries.map((x) => line(x, full, depth + 1)), r.more ? h('div.muted.cv-small', `and ${r.more} more`) : null, r.entries.length ? null : h('div.muted.cv-small', { style: { paddingLeft: 24 + depth * 14 + 'px' } }, 'empty')] : h('div.muted.cv-small', r?.error || 'could not be read')); };
      wrap.append(kids);
      if (openDirs.has(full)) fill();
      el.addEventListener('click', () => { const on = !openDirs.has(full); if (on) openDirs.add(full); else openDirs.delete(full); keep(); el.setAttribute('aria-expanded', String(on)); if (on) fill(); else swap(kids); });
    } else el.addEventListener('click', () => read(full));
    return wrap;
  }
  async function drawTree() {
    if (reading) { reading = null; keep(); }
    at = '';
    d.say('files', 'Files', d.folderName(cwd));
    const mine = ++asked;
    if (!find) {
      find = h('input.cv-keyin.fl-find', { type: 'search', placeholder: 'find a file', 'aria-label': 'Find a file', autocomplete: 'off', spellcheck: false });
      find.addEventListener('input', () => { q = find.value.trim(); clearTimeout(wait); wait = setTimeout(drawTree, 130); });
      tree = h('div.fl-tree');
    }
    const again = btn('dk-btn', 'Read the folder again', glyph('loop', 20), () => { kept.clear(); drawTree(); });
    chips();
    if (find.parentNode?.parentNode !== d.body('files')) swap(d.body('files'), rooms, more, h('div.fl-top', find, again), tree);
    d.pour?.();   // (its glyph, poured in unimat: the view's pourIn)
    if (q || !able()) {
      const r = await d.cmd({ cmd: 'workspace.files', cwd, q });
      if (mine !== asked) return;
      swap(tree, r?.ok ? (r.files || []).filter((f) => !f.endsWith('/')).map((f) => { const b = h('button.fl-row', { type: 'button', title: f }, icon('file'), h('span', f.split('/').pop()), h('i', f.split('/').slice(0, -1).join('/'))); b.addEventListener('click', () => (able() ? read(f) : d.mention(named(f)))); return b; }) : h('div.muted.cv-small', r?.error || 'could not be read'),
        r?.ok && !r.files?.length ? h('div.muted.cv-small', 'Nothing by that name.') : null, able() ? null : h('div.muted.cv-small', `With y3kode ${THREADS_ENGINE} the folder opens here and its files can be read. Now, a press writes one into your message.`));
      return;
    }
    const r = await entries('');
    if (mine !== asked) return;
    swap(tree, r?.ok ? [r.entries.map((e) => line(e, '', 0)), r.more ? h('div.muted.cv-small', `and ${r.more} more`) : null] : h('div.muted.cv-small', r?.error || 'could not be read'));
  }
  async function read(path, remembered = false, line = 0) {   // (`line`: where ⌘K found its words; it is marked and brought into sight)
    if (!able()) { d.mention(named(path)); return; }
    if (!cwd) { cwd = d.session()?.cwd || null; if (!cwd) return; }
    const mine = ++asked; reading = path;
    const r = await d.cmd({ cmd: 'workspace.read', cwd, path });
    if (mine !== asked) return;
    // (a file remembered from another day that is gone, or is now kept private: the folder, and not a complaint about it)
    if (remembered && !r?.ok) { drawTree(); return; }
    keep();
    const name = path.split('/').pop();
    d.say('files', name, path.split('/').slice(0, -1).join('/') || d.folderName(cwd));
    const back = btn('dk-btn', 'Back to the folder', glyph('back'), () => drawTree().then(() => [...tree.querySelectorAll('.fl-row')].find((x) => x.dataset.path === path)?.focus()));
    const ask = btn('btn.fl-ask', 'Write it into your message', 'mention', () => d.mention(named(path)));
    const n = r?.text ? r.text.split('\n').length - (r.text.endsWith('\n') ? 1 : 0) : 0;
    const mark = line > 0 && line <= n ? h('i.fl-at', { 'aria-hidden': 'true', style: { top: `calc(${line - 1} * 1.55em)` } }) : null;
    const code = r?.ok && r.text != null ? h('div.fl-code', mark, h('pre.fl-nums', { 'aria-hidden': 'true' }, Array.from({ length: n }, (_, i) => i + 1).join('\n')), h('pre.fl-text', { tabindex: '0', 'aria-label': name }, r.text.length < 120000 ? highlight(r.text, langOf(name)) : r.text)) : null;
    swap(d.body('files'), h('div.fl-top', back, h('span.fl-path', { title: path }, path), code ? (() => { const c = btn('btn.fl-ask', 'Copy the file', 'copy', () => copyText(r.text, c)); return c; })() : null, r?.ok && d.page && kindOf(path) ? btn('btn.fl-ask', 'Shows it in the Pages panel, as it will look', 'see it', () => d.page(cwd, path)) : null, ask),
      code || h('div.muted.cv-small', r?.ok ? (r.binary ? `Not words: ${Math.round(r.size / 1024)} KB.` : 'Empty.') : r?.error || 'could not be read'), r?.cut ? h('div.muted.cv-small', 'Only its beginning is shown: it is a long file.') : null);
    d.pour?.();
    if (code && mark) mark.scrollIntoView?.({ block: 'center' });
  }
  function draw() {
    if (!d.up('files')) return;
    const s = d.session();
    if ((s?.sid || null) !== sidWas) { sidWas = s?.sid || null; chosen = null; adding = null; plus(); }
    if (chosen && !foldersOf(s).includes(chosen)) chosen = null;   // (closed, here or on another screen)
    const c = chosen || s?.cwd || null;
    if (c === cwd && (c == null) === (at === null)) { chips(); return; }
    if (c !== cwd) { kept.clear(); openDirs.clear(); q = ''; if (find) find.value = ''; }
    cwd = c;
    if (!c) { at = null; d.say('files', 'Files', ''); swap(d.body('files'), h('div.muted.cv-small', 'The folder of the conversation on screen is shown here.')); return; }
    const was = place(c);
    for (const o of was.open) openDirs.add(o);
    if (was.reading && able()) { at = ''; read(was.reading, true); return; }
    drawTree();
  }
  // (what the coder wrote since: the folder is read again when a turn ends, if it is in sight)
  function changed() { kept.clear(); if (d.up('files') && cwd && !reading && !q) drawTree(); }
  return { show() { if (cwd === null) at = ''; const c = cwd; cwd = undefined; if (reading && c && foldersOf(d.session()).includes(c)) { cwd = c; read(reading); } else draw(); }, hide() { clearTimeout(wait); }, draw, read: (p, line = 0) => { chosen = null; cwd = d.session()?.cwd || cwd; read(p, false, line); }, lookIn: (c, p) => { chosen = c === home() ? null : c; cwd = c; chips(); read(p); }, changed };
}

// ---- A TERMINAL in the conversation's folder: a line, its answer ------------------------------------------------------------
const TERM_KEPT = 60;
// THE TERMINAL'S LINES OUTLAST A RELOAD (27 Dec 2026, the same trial). On this device only, and for the account they were
// typed under, the sixty last lines
// that finished, each answer cut to its end. Before anything is written it is looked at as hide.js looks at what is
// said: a line whose command looks as if it holds a password or a key is not written at all (it stays on screen until
// the room is closed, and no longer); a line whose answer does keeps its command, and not its answer.
export const TERM_KEY = 'y3k-code:term';
const TERM_SAY = 2000;   // of an answer, the characters kept: its end, where a test or a build says how it went
const aLine = (l) => l && typeof l.command === 'string' && l.command.trim() && l.command.length <= 4096 && typeof l.cwd === 'string' && l.cwd;
export function keepLines(lines) {
  const out = [];
  for (const l of lines) {
    if (l.busy || !aLine(l) || holdsSecret(l.command) || holdsSecret(l.cwd)) continue;
    const shut = holdsSecret([l.output, l.error].filter(Boolean).join('\n'));
    const o = shut ? '' : String(l.output || ''), cut = o.length > TERM_SAY;
    out.push({ cwd: l.cwd, command: l.command, output: cut ? o.slice(-TERM_SAY) : o, code: Number.isFinite(l.code) ? l.code : null, ms: Number.isFinite(l.ms) ? l.ms : null, error: shut || typeof l.error !== 'string' ? null : l.error.slice(0, 500), ...(cut ? { cut: true } : {}), ...(shut ? { shut: true } : {}) });
  }
  return JSON.stringify(out.slice(-TERM_KEPT));
}
export function readLines(text) {
  let v = null; try { v = JSON.parse(text || 'null'); } catch { /* not ours */ }
  if (!Array.isArray(v)) return [];
  return v.filter(aLine).slice(-TERM_KEPT).map((l) => ({ cwd: l.cwd, command: l.command, output: typeof l.output === 'string' ? l.output.slice(-TERM_SAY) : '', code: Number.isFinite(l.code) ? l.code : null, ms: Number.isFinite(l.ms) ? l.ms : null, error: typeof l.error === 'string' ? l.error.slice(0, 500) : null, cut: l.cut === true, shut: l.shut === true }))
    .filter((l) => !holdsSecret(l.command) && !holdsSecret(l.output));   // (written by an older page, or by hand: looked at again)
}

export function createTerm(d) {
  const lines = [];   // { id, cwd, command, output, code, ms, error, busy, cut, shut, el }
  const keep = () => d.keep?.(TERM_KEY, keepLines(lines));
  let input = null, list = null, at = -1, draft = '', where = null;
  function paint(l) {
    const say = l.busy ? h('div.tm-wait', h('i'), 'running… (your computer may ask you first)') : [l.cut ? h('div.muted.cv-small', 'Only the end of its answer was kept.') : null, l.output ? h('pre.tm-out', l.output) : null, l.error ? h('div.tm-err', l.error) : null,
      l.shut ? h('div.muted.cv-small', 'Its answer was not kept: it looked as if it held a password or a key.') : null];
    const acts = l.busy ? null : h('span.tm-acts', h('span', [l.code ? `exit ${l.code}` : null, l.ms != null ? `${(l.ms / 1000).toFixed(1)}s` : null].filter(Boolean).join(' · ')), l.output ? btn('cv-link', 'Put the line and its answer into your message', 'to the coder', () => d.toCoder(l)) : null, btn('cv-link', 'Run it again', 'again', () => run(l.command)));
    const el = h('div.tm-one' + (l.code || l.error ? '.bad' : ''), h('div.tm-cmd', h('b', '›'), h('span', l.command), acts), say);
    if (l.el?.parentNode) l.el.replaceWith(el); else list.append(el);
    l.el = el;
  }
  async function run(command) {
    const c = String(command || '').trim(), cwd = d.session()?.cwd;
    if (!c) return;
    if (!cwd) { d.toast('Open a conversation first: a line runs in its folder.'); return; }
    if (c === 'clear') { lines.length = 0; swap(list); input.value = ''; keep(); return; }
    const l = { cwd, command: c, busy: true }; lines.push(l);
    while (lines.length > TERM_KEPT) lines.shift().el?.remove();
    input.value = ''; at = -1; draft = '';
    paint(l); d.body('term').scrollTop = 1e7;
    const r = await d.cmd({ cmd: 'shell.run', cwd, command: c }).catch(() => null);
    Object.assign(l, { busy: false, output: r?.output || '', code: r?.code ?? null, ms: r?.ms ?? null, error: r?.ok ? r.error || null : r?.error || 'it could not be run' });
    keep();
    if (list.contains?.(l.el)) { paint(l); d.body('term').scrollTop = 1e7; }
  }
  function make() {
    list = h('div.tm-list', { role: 'log', 'aria-label': 'What was run' });
    input = h('input.tm-in', { type: 'text', autocomplete: 'off', spellcheck: false, autocapitalize: 'off', 'aria-label': 'A line for the folder’s shell', placeholder: 'git status' });
    where = h('span.tm-where');
    input.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); run(input.value); return; }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && lines.length) {
        e.preventDefault();
        const past = [...new Set(lines.map((l) => l.command).reverse())];
        if (at < 0) draft = input.value;
        at = Math.max(-1, Math.min(past.length - 1, at + (e.key === 'ArrowUp' ? 1 : -1)));
        input.value = at < 0 ? draft : past[at];
      }
    });
    const line = h('label.tm-line', where, h('b', '›'), input);
    swap(d.body('term'), list, line);
    for (const l of readLines(d.kept?.(TERM_KEY))) { lines.push(l); paint(l); }
    if (lines.length) d.body('term').scrollTop = 1e7;
    d.body('term').addEventListener('click', (e) => { if (!e.target.closest?.('button, a') && !String(globalThis.getSelection?.() || '')) input.focus(); });
  }
  function draw() { if (!d.up('term')) return; const c = d.session()?.cwd; const w = c ? d.folderName(c) : ''; d.say('term', 'Terminal', w); if (where && where.textContent !== w) where.textContent = w; }
  return { show() { if (!input) make(); draw(); }, hide() {}, draw, run, put(text) { if (!input) make(); input.value = text; at = -1; draft = ''; input.focus?.(); } };   // (put: a line laid ready, for the person to press Enter on)
}

// ---- BESIDE IT: a question asked while the coder works (27 Dec 2026) -------------------------------------------------------
// Claude Code's own side question (the engine's session.side, y3kode 0.3.74; /btw in its terminal). It is answered from
// what the conversation holds while the turn goes on, with no tools, and the conversation never knows it was asked: so
// what is worth its knowing has a button that puts it in the person's own message. One follows another. Kept by the page
// alone, while it is open: nothing is written on the device or the computer.
export const SIDE_ENGINE = '0.3.74', SIDE_KEPT = 30;
export const sideWords = (x) => `I asked beside this: ${x.q}\nThe answer was:\n${x.a}\n`;
export function createSide(d) {
  const said = new Map();   // the conversation → what was asked beside it [{ id, q, a, error, busy, el }]
  let input = null, list = null, sid = null, no = 0, held = null;
  const able = () => d.least(d.version(), SIDE_ENGINE);
  const of = (id) => { if (!said.has(id)) said.set(id, []); return said.get(id); };
  const why = (s) => (!s ? 'Open a conversation, and it can be asked something here while it works.' : (s.provider || 'claude') !== 'claude' || s.hands ? 'Only Claude Code can be asked something while it works.' : !able() ? `This comes with y3kode ${SIDE_ENGINE}: press “update y3kode”.` : '');
  function one(x) {
    const acts = x.busy ? btn('th-act', 'Stop this question', 'Stop', () => { d.cmd({ cmd: 'session.sideStop', sid: x.sid, askId: x.id }).catch(() => {}); })
      : [x.a ? btn('th-act', 'Put the question and its answer into your message: the coder has not seen them', 'Tell the coder', () => d.ask(sideWords(x))) : null, x.a ? (() => { const c = btn('th-act', 'Copy the answer', 'Copy', () => copyText(x.a, c)); return c; })() : null, x.error ? btn('th-act', 'Ask it again', 'Ask again', () => { drop(x); ask(x.q, true); }) : null];
    const el = h('div.sd-one' + (x.busy ? '.run' : ''), h('div.sd-q', x.q), x.busy ? h('div.sd-wait', d.solids.solid(x.id, 'run', 22), 'answering, while the work goes on') : x.error ? h('div.sd-err', x.error) : h('div.sd-a', markdown(x.a)), h('div.sd-acts', acts));
    if (x.el?.parentNode) x.el.replaceWith(el); else if (list && x.sid === sid) list.append(el);
    x.el = el;
  }
  function drop(x) { const all = of(x.sid), i = all.indexOf(x); if (i >= 0) all.splice(i, 1); x.el?.remove(); }
  // (the newest question at the top of what is seen, so its answer is read from its beginning)
  const low = () => { const b = d.body('side'), el = list?.lastElementChild; if (!b) return; b.scrollTop = 1e7; const r = el?.getBoundingClientRect?.(), w = b.getBoundingClientRect?.(); if (r && w && r.top < w.top + 4) b.scrollTop -= w.top + 4 - r.top; };
  function note() { if (!d.up('side')) return; const n = sid ? of(sid).length : 0; d.say('side', 'Beside it', of(sid).some((x) => x.busy) ? 'answering' : ''); list?.classList?.toggle('none', !n); }
  async function ask(text, again = false) {
    const q = String(text || '').trim(), s = d.session(), no_ = why(s);
    if (!q) return;
    if (no_) { d.toast(no_); return; }
    if (holdsSecret(q) && held !== q) { held = q; d.toast('That looks like a password or a key, and the coder\'s company would read it. Ask again if you mean to.'); return; }
    held = null;
    if (of(s.sid).filter((x) => x.busy).length >= 2) { d.toast('Two are being answered already. Ask again when one has ended.'); return; }
    const x = { id: `side-${Date.now().toString(36)}-${++no}`, sid: s.sid, q, a: '', error: '', busy: true }, all = of(s.sid);
    const history = all.filter((y) => y.a).slice(-8).map((y) => ({ question: y.q, response: y.a }));
    all.push(x); while (all.length > SIDE_KEPT) drop(all[0]);
    if (input && !again) { input.value = ''; fit(); }
    if (d.up('side') && sid === s.sid) { one(x); note(); low(); }
    const r = await Promise.resolve(d.cmd({ cmd: 'session.side', sid: s.sid, askId: x.id, text: q, history })).catch(() => null);
    x.busy = false;
    if (r?.ok) x.a = String(r.text || ''); else if (r?.code === 'stopped') { drop(x); note(); return; } else x.error = r?.error || 'No answer came.';
    if (!list || sid !== x.sid) { x.el = null; if (x.a) d.toast('A side question has its answer.'); return; }
    one(x); note(); if (d.up('side')) low(); else if (x.a) d.toast('Your side question has its answer.');
  }
  const fit = () => { if (!input?.style) return; input.style.height = 'auto'; if (input.scrollHeight) input.style.height = Math.min(input.scrollHeight, 140) + 'px'; };
  function make() {
    list = h('div.sd-list', { role: 'log', 'aria-label': 'What was asked beside it' });
    input = h('textarea.sd-in', { rows: '1', 'aria-label': 'Ask something beside the work', placeholder: 'Ask without stopping it…', spellcheck: 'true' });
    input.addEventListener('input', fit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); } });
  }
  function draw() {
    if (!d.up('side')) return;
    const s = d.session(), no_ = why(s);
    if (!input) make();
    const key = no_ || s.sid; if (sid === (s?.sid || null) && list.dataset.for === key) { note(); return; }
    sid = s?.sid || null; list.dataset.for = key;
    if (no_) { d.say('side', 'Beside it', ''); swap(d.body('side'), h('div.muted.cv-small', no_)); return; }
    swap(list, h('div.muted.cv-small.sd-first', 'Ask what it is doing, or why, without stopping it. It answers from what it already knows, and the work never hears of it. Each question counts toward your plan.'));
    swap(d.body('side'), list, h('div.sd-line', input, btn('th-act', 'Ask', icon('send'), () => ask(input.value))));
    for (const x of of(sid)) { x.el = null; one(x); }
    note(); low();
  }
  return { show() { if (list) list.dataset.for = ''; draw(); }, hide() {}, draw, ask, focus() { input?.focus?.(); } };
}

// ---- SKILLS: what it can do here, the plugins, and the style it speaks in (27 Dec 2026) -----------------------------------
// All of it is Claude Code's own word (the engine's session.kit, y3kode 0.3.77). A style is chosen by a press and kept
// for the folder, as Claude Code's /config keeps it. A skill pressed goes into the message box, for the person to finish
// and send. A plugin is code that runs on the computer, so this page turns none on or off: it lays the line in the
// Terminal panel, and the person presses Enter.
export const KIT_ENGINE = '0.3.77';
export const STYLES = { default: ['As it is', 'Claude Code as it comes'], Proactive: ['Proactive', 'gets on with it, and asks less'], Concise: ['Concise', 'says less'], Explanatory: ['Explanatory', 'explains its choices as it works'], Learning: ['Learning', 'leaves you some of the work, to learn by'] };
export function kitFind(skills, words) {
  const w = String(words || '').toLowerCase().split(/\s+/).filter(Boolean);
  // (the person's own and the folder's before what came with plugins; and while finding, a name before a description)
  const rank = (s) => (w.length && !s.name.toLowerCase().includes(w[0]) ? 2 : 0) + (s.name.includes(':') ? 1 : 0);
  return (skills || []).filter((s) => w.every((x) => `${s.name} ${s.what}`.toLowerCase().includes(x))).sort((a, b) => rank(a) - rank(b));
}
export function createKit(d) {
  let sid = null, kit = null, said = '', asked = 0, find = null, list = null, busy = '', was = '', turns = -1;
  const why = (s) => (!s ? 'Open a conversation, and its skills are listed here.' : (s.provider || 'claude') !== 'claude' || s.hands ? 'Only Claude Code lists its skills, plugins and styles.' : d.version() === '0' ? 'Looking…' : !d.least(d.version(), KIT_ENGINE) ? 'This comes with a newer y3kode: press “update y3kode”.' : '');
  async function look() {
    const s = d.session(), n = ++asked; if (!d.up('kit') || !s || why(s)) return;
    const r = await Promise.resolve(d.cmd({ cmd: 'session.kit', sid: s.sid })).catch(() => null);
    if (n !== asked || sid !== s.sid) return;
    if (r?.ok) { kit = r; said = ''; } else { kit = null; said = r?.error || 'No answer came.'; }
    was = ''; paint();
  }
  async function wear(style) {
    if (busy || !kit || kit.style === style) return;
    const of = sid; busy = style; was = ''; paint();
    const r = await Promise.resolve(d.cmd({ cmd: 'session.style', sid: of, style })).catch(() => null);
    busy = ''; was = ''; if (sid !== of) return;
    if (r?.ok) kit.style = r.style; else { if (r?.style) kit.style = r.style; d.toast(r?.error || 'The style could not be changed.'); }
    paint();
  }
  function rows() {
    const all = kitFind(kit.skills, find.value);
    swap(list, all.map((s) => btn('kt-skill', 'Puts it in the box for you to finish and send', [h('b', '/', s.name.includes(':') ? h('em', s.name.slice(0, s.name.indexOf(':') + 1)) : null, s.name.slice(s.name.indexOf(':') + 1)), s.from && !s.name.startsWith(s.from + ':') ? h('i', s.from) : null, s.what ? h('span', s.what) : null], () => d.begin2('/' + s.name + ' '))),
      all.length ? null : h('div.muted.cv-small', kit.skills.length ? 'None by that name.' : 'It has none here.'));
  }
  function paint() {
    if (!d.up('kit')) return;
    const s = d.session(), no = why(s), body = d.body('kit'), sig = JSON.stringify([sid, no, said, busy, kit]); if (sig === was) return; was = sig;
    d.say('kit', 'Skills', kit?.skills ? String(kit.skills.length) : '');
    if (no || said || !kit) { swap(body, h('div.muted.cv-small', no || said || 'Looking…')); return; }
    const typed = find?.value || '';
    if (kit.skills) { find = h('input.kt-find', { type: 'search', placeholder: 'find a skill', 'aria-label': 'Find a skill', autocomplete: 'off', spellcheck: false }); find.value = typed; find.addEventListener('input', rows); list = h('div.kt-list'); }
    const mine = kit.plugins.filter((p) => p.shop !== 'builtin'), own = kit.plugins.filter((p) => p.shop === 'builtin' && p.on);
    swap(body,
      kit.styles.length ? [h('div.kt-h', 'How it speaks'), h('div.kt-styles', { role: 'radiogroup', 'aria-label': 'How it speaks' }, kit.styles.map((x) => { const on = (busy || kit.style) === x, b = h('button.kt-style' + (on ? '.on' : '') + (busy === x ? '.busy' : ''), { type: 'button', role: 'radio', 'aria-checked': String(on), title: STYLES[x]?.[1] || 'A style of your own' }, STYLES[x]?.[0] || x); b.addEventListener('click', () => wear(x)); return b; })),
        h('div.muted.cv-small', `${STYLES[kit.style]?.[1] ? STYLES[kit.style][1][0].toUpperCase() + STYLES[kit.style][1].slice(1) : 'A style of your own'}. Kept for this folder.`)] : null,
      mine.length || own.length ? h('div.kt-h', 'Plugins') : null,
      mine.map((p) => h('div.kt-plug' + (p.on ? '' : '.off'), h('div', h('b', p.name), h('span', [p.version, p.shop, !p.on ? 'off' : kit.skills && !p.here ? 'from your next conversation' : ''].filter(Boolean).join(' · '))),
        btn('th-act', 'Puts the line in the Terminal panel. It runs when you press Enter, and counts from your next conversation.', p.on ? 'Turn off…' : 'Turn on…', () => d.line(`claude plugin ${p.on ? 'disable' : 'enable'} ${p.id}`)))),
      own.length ? h('div.muted.cv-small.kt-own', `Built in: ${own.map((p) => p.name).join(', ')}`) : null,
      h('div.kt-h', 'Skills'), kit.skills ? [kit.skills.length > 8 ? find : null, list] : h('div.muted.cv-small', 'It names them with its first reply. Say something to it, and they are listed here.'));   // (last: there may be a hundred)
    if (kit.skills) rows();
  }
  function draw() {
    if (!d.up('kit')) return;
    const s = d.session();
    if ((s?.sid || null) !== sid) { sid = s?.sid || null; kit = null; said = ''; busy = ''; asked++; was = ''; paint(); look(); return; }
    // (its first reply has begun, or it is open again: now it can say)
    if (s && !why(s) && ((!kit && !said) || (said && s.state !== 'ended' && turns !== s.usage?.turns))) { turns = s.usage?.turns; look(); }
    paint();
  }
  return { show() { was = ''; const had = sid; draw(); if (had && had === sid) look(); }, hide() { asked++; }, draw, changed() { if (d.up('kit') && kit && !kit.skills) look(); } };
}

// ---- PREVIEW: what is running from the folder, opened in a window of its own (27 Dec 2026) --------------------------------
// The site's own rule says what may stand inside its page, and a program on someone's computer is not on it; so nothing is
// framed here. The engine lists what listens (y3k-code/serving.mjs), and a press opens a window at a phone's size or a
// desk's. The window is let go of the room before it goes there (its opener is taken away), so what it shows can do
// nothing to this page. Looked at again while the panel is open, and at the end of a turn.
export const SERVING_ENGINE = '0.3.76', VIEWS = { phone: { w: 390, h: 844, said: 'Phone' }, desk: { w: 1280, h: 800, said: 'Desktop' } };
const SERVING_MS = 9000;
export function openApart(url, view, { win = globalThis, was = null } = {}) {
  const v = VIEWS[view] || VIEWS.desk;
  // (pressed again: loaded afresh where it stands. Firefox lets no page send on a window it has let go of, though it may
  // close it: there the old one is closed and a new one opened, in the same press.)
  try { if (was && !was.closed) { was.location.replace(url); was.focus?.(); return was; } } catch { try { was.close(); } catch { /* another's by now */ } }
  let w = null;
  try { w = win.open('about:blank', '_blank', `popup,width=${v.w},height=${v.h}`); } catch { return null; }
  if (!w) return null;
  try { w.opener = null; } catch { try { w.close(); } catch { /* gone */ } return null; }
  try { w.location.replace(url); w.focus?.(); } catch { return null; }
  return w;
}
export function createPreview(d, { win = globalThis } = {}) {
  let cwd = null, got = null, said = '', timer = 0, asked = 0, was = '';
  const open = new Map();   // port:view → its window
  const seen = () => globalThis.document?.visibilityState !== 'hidden';
  function later() { clearTimeout(timer); timer = d.up('preview') && cwd ? setTimeout(() => (seen() ? look() : later()), SERVING_MS) : 0; timer?.unref?.(); }
  async function look() {
    const c = cwd, n = ++asked;
    if (!c || !d.up('preview')) return;
    if (!d.least(d.version(), SERVING_ENGINE)) { said = d.version() === '0' ? 'Looking…' : 'This comes with a newer y3kode: press “update y3kode”.'; paint(); later(); return; }
    const r = await Promise.resolve(d.cmd({ cmd: 'workspace.serving', cwd: c })).catch(() => null);
    if (n !== asked || c !== cwd) return;
    said = r?.ok ? (r.able ? '' : 'What is running cannot be listed on this computer: it needs a program called lsof.') : r?.error || 'No answer came.';
    got = r?.ok && r.able ? r.list : null; paint(); later();
  }
  function go(x, view) {
    const k = `${x.port}:${view}`, w = openApart(`http://localhost:${x.port}/`, view, { win, was: open.get(k) });
    if (w) open.set(k, w); else { open.delete(k); d.toast('The browser kept the window shut. Allow pop-ups for this site, and press again.'); }
  }
  function paint() {
    if (!d.up('preview')) return;
    const sig = JSON.stringify([cwd, got, said]); if (sig === was) return; was = sig;
    const body = d.body('preview'), pages = (got || []).filter((x) => x.web), rest = (got || []).filter((x) => !x.web);
    d.say('preview', 'Preview', pages.length ? `${pages.length} running` : '');
    if (!cwd) { swap(body, h('div.muted.cv-small', 'Open a conversation, and what is running from its folder is shown here.')); return; }
    if (said || !got) { swap(body, h('div.muted.cv-small', said || 'Looking…')); return; }
    swap(body,
      pages.map((x) => h('div.pv-one', h('div.pv-top', d.solids.solid('pv' + x.port, 'run', 30), h('div.pv-what', h('b.pv-title', x.title || x.name || 'A page'), h('div.pv-at', `localhost:${x.port}`, x.dir ? ` · ${x.dir}` : ''))),
        h('div.pv-acts', Object.entries(VIEWS).map(([id, v]) => btn('th-act', `Open it in a window of its own, ${v.w} by ${v.h}. Press again to load it afresh.`, v.said, () => go(x, id)))))),
      pages.length ? null : h('div.muted.cv-small', 'Nothing with a page is running from this folder. When something is, it is listed here, and opens in a window of its own.'),
      pages.length ? null : h('div.pv-acts', btn('th-act', 'Puts the words in the box for you to send', 'Ask the coder to start it', () => d.ask('Start this project so I can look at it in the browser, leave it running in the background, and tell me when it is up.'))),
      rest.length ? h('div.muted.cv-small.pv-rest', `Also listening, with no page: ${rest.map((x) => `${x.name || 'a program'} at ${x.port}`).join(', ')}`) : null);
  }
  function draw() {
    if (!d.up('preview')) return;
    const c = d.session()?.cwd || null;
    if (c !== cwd) { cwd = c; got = null; said = ''; asked++; was = ''; paint(); if (c) look(); } else paint();
  }
  return { show() { const c = cwd; was = ''; draw(); if (c && c === cwd) look(); }, hide() { clearTimeout(timer); timer = 0; asked++; }, draw, changed() { if (d.up('preview') && cwd) look(); } };
}

// ---- PULL REQUEST: the one of the branch in hand, and its checks (27 Dec 2026) --------------------------------------------
// Each check is a bead on a ring that turns while any of them runs, and comes to rest when all have answered. Read by the
// person's own `gh` on their computer (y3k-code/github.mjs): while the panel is open and the page is looked at, every
// twelve seconds as checks run and every two minutes otherwise, and at the end of a turn. It reads and does nothing: to
// have a check mended, the words are put in the box for the person to send.
const PR_RUN_MS = 12000, PR_REST_MS = 120000;
const CHECK_SAID = { fail: 'did not pass', run: 'running', pass: 'passed', skip: 'skipped' };
const took = (ms) => (ms == null ? '' : ms < 60000 ? `${Math.max(1, Math.round(ms / 1000))}s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`);
export function sayChecks(n) {
  const all = n.pass + n.fail + n.run + n.skip;
  if (!all) return 'No checks';
  if (n.fail) return `${n.fail} did not pass` + (n.run ? `, ${n.run} still running` : '');
  if (n.run) return `${n.pass + n.skip} of ${all} done`;
  return all === 1 ? 'Its check passed' : `All ${all} checks passed`;
}
export function mendWords(pr) {
  const bad = pr.checks.filter((c) => c.state === 'fail').slice(0, 8);
  return `${bad.length === 1 ? 'A check' : 'Some checks'} on pull request ${pr.number} did not pass:\n${bad.map((c) => `- ${c.group ? c.group + ' / ' : ''}${c.name}${c.url ? ` (${c.url})` : ''}`).join('\n')}\nFind out why and mend it.`;
}
function ringOf(pr) {
  const on = pr.checks.slice(0, 40), R = 40, all = pr.count;
  const beads = on.map((c, i) => { const a = (i / on.length) * Math.PI * 2 - Math.PI / 2; return svg('circle', { class: 'pr-bead is-' + c.state, cx: (50 + R * Math.cos(a)).toFixed(2), cy: (50 + R * Math.sin(a)).toFixed(2), r: on.length > 24 ? 2.4 : 3.6 }); });
  return svg('svg', { class: 'pr-ring' + (all.run ? ' run' : all.fail ? ' bad' : on.length ? ' good' : ''), viewBox: '0 0 100 100', role: 'img', 'aria-label': sayChecks(all) },
    svg('circle', { class: 'pr-line', cx: 50, cy: 50, r: R }), svg('g', { class: 'pr-turn' }, beads), svg('text', { x: 50, y: 55, 'text-anchor': 'middle' }, '#' + pr.number));
}
export function createPr(d) {
  let cwd = null, pr = null, said = null, timer = 0, asked = 0, was = '', ran = null, heard = false;   // (heard: GitHub has answered for this folder; "none" is an answer too)
  const seen = () => globalThis.document?.visibilityState !== 'hidden';
  const out = (url, cls, ...kids) => h('a.' + cls, { href: url, target: '_blank', rel: 'noopener noreferrer' }, kids);
  function later() { clearTimeout(timer); timer = d.up('pr') && cwd ? setTimeout(() => (seen() ? look() : later()), pr?.count.run ? PR_RUN_MS : PR_REST_MS) : 0; }
  async function look() {
    const c = cwd, n = ++asked;
    if (!c || !d.up('pr')) return;
    if (!d.least(d.version(), PR_ENGINE)) { said = { text: d.version() === '0' ? 'Looking…' : 'This comes with a newer y3kode: press “update y3kode”.' }; paint(); later(); return; }
    const r = await d.cmd({ cmd: 'github.pr', cwd: c }).catch(() => null);
    if (n !== asked || c !== cwd) return;
    heard = true;
    said = r?.ok ? null : { text: r?.error || 'GitHub did not answer.', code: r?.code, install: r?.install };
    if (r?.ok) pr = r.pr || null;
    // (what one waits for: said once, when the last of them has answered)
    if (pr && ran === pr.number && !pr.count.run) d.toast(`Pull request ${pr.number}: ${sayChecks(pr.count).toLowerCase()}`);
    ran = pr?.count.run ? pr.number : null;
    paint(); later();
  }
  function paint() {
    if (!d.up('pr')) return;
    const sig = JSON.stringify([cwd, pr, said, heard]); if (sig === was) return; was = sig;
    const body = d.body('pr');
    d.say('pr', 'Pull request', pr ? (pr.state === 'open' ? (pr.draft ? 'draft' : 'open') : pr.state) : '');
    if (!cwd) { swap(body, h('div.muted.cv-small', 'Open a conversation, and the pull request of its branch is shown here.')); return; }
    if (said) { swap(body, h('div.muted.cv-small', said.text), said.install ? out(said.install, 'cv-link', 'Get it') : null, h('div.pr-acts', btn('th-act', 'Ask again', 'Try again', () => look()))); return; }
    if (!pr) { swap(body, h('div.muted.cv-small', heard ? 'This branch has no pull request yet. When it has one, its checks are shown here as they run.' : 'Looking…')); return; }
    const facts = [pr.conflicts ? h('span.pr-bad', 'conflicts with ' + pr.base) : null, pr.review === 'approved' ? h('span.pr-ok', 'approved') : pr.review === 'changes_requested' ? h('span.pr-bad', 'changes asked for') : pr.review === 'review_required' ? h('span', 'needs a review') : null].filter(Boolean);
    swap(body,
      h('div.pr-top', ringOf(pr), h('div.pr-what', h('b.pr-title', pr.title), h('div.pr-branch', `${pr.branch} into ${pr.base}`),
        h('div.pr-size', h('span.pr-ok', `+${pr.add}`), ' ', h('span.pr-bad', `−${pr.del}`), ` in ${pr.files} file${pr.files === 1 ? '' : 's'}`), facts.length ? h('div.pr-facts', facts) : null)),
      h('div.pr-say' + (pr.count.fail ? '.bad' : pr.count.run ? '.run' : ''), { role: 'status' }, sayChecks(pr.count)),
      h('div.pr-acts', pr.count.fail ? btn('th-act', 'Puts the words in the box for you to send', 'Ask the coder to mend it', () => d.ask(mendWords(pr))) : null, pr.url ? out(pr.url, 'th-act', 'Open on GitHub') : null),
      h('div.pr-list', pr.checks.map((c) => { const kids = [h('i.pr-dot.is-' + c.state), h('span.pr-name', c.group ? h('span.muted', c.group + ' / ') : null, c.name), h('span.th-when', c.state === 'pass' && c.ms != null ? took(c.ms) : CHECK_SAID[c.state])]; return c.url ? out(c.url, 'pr-check', kids) : h('div.pr-check', kids); })),
      pr.more ? h('div.muted.cv-small', `and ${pr.more} more on GitHub`) : null);
  }
  function draw() {
    if (!d.up('pr')) return;
    const c = d.session()?.cwd || null;
    if (c !== cwd) { cwd = c; pr = null; said = null; ran = null; heard = false; asked++; was = ''; paint(); if (c) look(); } else paint();
  }
  return {
    show() { const c = cwd; was = ''; draw(); if (c && c === cwd) look(); }, hide() { clearTimeout(timer); timer = 0; asked++; }, draw,
    changed() { if (d.up('pr') && cwd) look(); },   // (a turn has ended: it may have pushed)
  };
}

// ---- MEMORY: the memory files a folder keeps, which are loaded now, and one of them to read ---------------------------------
// (27 Dec 2026; made by a real Claude in a thread of its own, on trial in kode.) The engine lists them (workspace.memory, y3k-code/memory.mjs) with
// how each is loaded by Claude Code's own rules; this says what that comes to for the conversation on screen. Where
// Claude Code itself has said which files it loaded (its answer about its context names them; state.js keeps it as
// usage.context.memory), its word is taken over the rules, and the panel says which of the two it is going by. What was
// read is what stood when the conversation began, so a loaded file changed since is marked. A press reads one, through
// workspace.read and so by its rules, as plain words: nothing in a file is drawn, run or fetched. It only looks. What
// stands outside the folder is named and has no press.
export const MEMORY_ENGINE = '0.3.73', MEMORY_KEY = 'y3k-code:memory';
const TOOLS = { claude: 'Claude Code', codex: 'Codex', gemini: 'Gemini', opencode: 'OpenCode' };
export const toolOf = (s) => (!s ? 'claude' : TOOLS[s.provider] ? s.provider : 'opencode');   // (every other model here runs through OpenCode)
const MARKS = { loaded: '●', changed: '▲', later: '◌', off: '○', shut: '✕' };   // a shape for each state, never colour alone
const slash = (p) => String(p || '').replace(/\\/g, '/');
// What Claude Code said it loaded, as a set of whole paths; null when it has said nothing.
// (An empty list is taken as nothing said: one of Claude Code's own paths answers with none where it did not look.)
export function saidLoaded(s) { const m = s?.usage?.context?.memory; return Array.isArray(m) && m.length ? new Set(m.map((x) => slash(x.path))) : null; }
// One file's state for the conversation on screen → { state, words, changed }.
//   state: 'loaded' | 'later' (read when the coder comes to it) | 'off' (not loaded) | 'shut' (named, never opened)
export function memoryState(f, got, s, hop = 0) {
  const files = got?.files || [], tool = toolOf(s), name = TOOLS[tool], said = tool === 'claude' && !s?.hands ? saidLoaded(s) : null;
  const top = !f.where && f.how !== 'import';
  const since = (st) => (st.state === 'loaded' && s?.startedAt && f.at > s.startedAt ? { ...st, changed: true } : st);
  if (f.shut) return { state: 'shut', words: `named with @ by ${f.by}; it is likely to hold a key, so it is not opened here` };
  if (!s) return { state: 'later', words: f.reads === 'agents' ? (got?.bare && top ? 'read by Codex and OpenCode, and by Claude Code since no CLAUDE.md is here' : 'read by Codex and OpenCode') : f.reads === 'gemini' ? 'read by Gemini' : whenRead(f) };
  if (s.hands) return { state: 'off', words: 'not loaded: the presence’s hands work without this folder’s memory' };
  if (tool !== 'claude') {
    const theirs = tool === 'gemini' ? f.reads === 'gemini' : f.reads === 'agents';
    if (!theirs) return { state: 'off', words: `not read by ${name}, which reads ${tool === 'gemini' ? 'GEMINI.md' : 'AGENTS.md'}` };
    if (top) return since({ state: 'loaded', words: `read by ${name} as this conversation began` });
    return tool === 'gemini' ? { state: 'later', words: `further down: read by Gemini when it comes to ${f.where}` } : { state: 'off', words: `not read from here: ${name} reads the ones from the top down to the folder it works in` };
  }
  if (said) {
    if (said.has(slash(got.root) + '/' + f.path)) return since({ state: 'loaded', words: f.by ? `loaded, brought in by ${f.by}` : 'loaded' });
    if (f.reads !== 'claude' && !f.by) return { state: 'off', words: f.reads === 'gemini' ? 'not loaded: it is Gemini’s own' : 'not loaded: Claude Code reads it only where no CLAUDE.md is' };
    if (f.how === 'near' || f.how === 'paths') return { state: 'later', words: 'not read yet: ' + whenRead(f) };
    return { state: 'off', words: f.by ? `not loaded, though ${f.by} names it with @` : 'not loaded' };
  }
  // by the rules
  if (f.by) { const by = files.find((x) => x.path === f.by), of = by && by !== f && hop < 5 ? memoryState(by, got, s, hop + 1) : { state: 'later' }; return of.state === 'loaded' ? since({ state: 'loaded', words: `loaded: brought in by ${f.by}` }) : { state: of.state === 'off' ? 'off' : 'later', words: `brought in by ${f.by}, when that is read` }; }
  if (f.reads === 'gemini') return { state: 'off', words: 'not loaded: it is Gemini’s own' };
  if (f.reads === 'agents') return got?.bare && top ? since({ state: 'loaded', words: 'read as this conversation began, since no CLAUDE.md is here' }) : { state: 'off', words: 'not loaded: Claude Code reads it only where no CLAUDE.md is' };
  if (f.how === 'start') return since({ state: 'loaded', words: 'read as this conversation began' });
  return { state: 'later', words: whenRead(f) };
}
const whenRead = (f) => (f.how === 'start' ? 'read as a conversation starts' : f.how === 'near' ? `read when the coder works with files in ${f.where}` : f.how === 'paths' ? `read when the coder works with files matching ${f.paths.join(', ')}` : `brought in by ${f.by}`);
// One standing outside the folder: named, never opened.
export function outsideState(o, got, s) {
  const tool = toolOf(s), said = tool === 'claude' && !s?.hands ? saidLoaded(s) : null;
  const where = o.why === 'above' ? 'above this folder' : o.why === 'home' ? 'your own, in your home folder' : o.why === 'managed' ? 'set for this computer' : o.why === 'said' ? 'named by Claude Code' : `named with @ by ${o.by}`;
  const theirs = o.reads === tool || (o.reads === 'agents' && (tool === 'codex' || tool === 'opencode')) || (o.reads === 'agents' && tool === 'claude' && got?.bare && !o.by);
  let state = 'later';
  if (s && said && o.whole) state = said.has(slash(o.whole)) || (o.dir && [...said].some((p) => p.startsWith(slash(o.whole) + '/'))) ? 'loaded' : 'off';
  else if (s) state = !theirs ? 'off' : o.why === 'import' ? 'later' : s.hands && o.why === 'above' ? 'later' : 'loaded';
  return { state, words: `${where}: ${state === 'loaded' ? 'loaded' : state === 'off' ? 'not loaded' : !s ? `read by ${o.reads === 'agents' ? 'Codex and OpenCode' : TOOLS[o.reads] || 'Claude Code'}` : o.why === 'import' ? 'Claude Code asks you before it brings it in' : 'whether it is loaded is not known'}; not opened here` };
}
// The line over the list: what "loaded" is going by.
export function memorySource(s) {
  if (!s) return 'How each is loaded, by Claude Code’s rules. Open a conversation to see which are loaded now.';
  if (s.hands) return 'The presence’s hands work without this folder’s memory: none of these is loaded.';
  const tool = toolOf(s);
  if (tool !== 'claude') return `${TOOLS[tool]} reads ${tool === 'gemini' ? 'GEMINI.md' : 'AGENTS.md'}. Loaded now, for this conversation, by its rules.`;
  return saidLoaded(s) ? 'Loaded now, for this conversation, as Claude Code itself reports.' : 'Loaded now, for this conversation, by Claude Code’s rules: it has not said yet.';
}

export function createMemory(d) {
  let cwd, got = null, reading = null, asked = 0, was = '', list = null, note = null, places = null, usageFor = null;
  const able = () => d.least(d.version(), MEMORY_ENGINE);
  const place = (c) => (places ||= readPlaces(d.kept?.(MEMORY_KEY))).get(c) || { open: [], reading: null };
  const keep = () => { if (cwd) { place(cwd); d.keep?.(MEMORY_KEY, keepPlace(places, cwd, [], reading)); } };
  const body = () => d.body('memory');
  const kb = (n) => (n < 1024 ? `${n} B` : `${Math.round(n / 1024)} KB`);
  const stateEl = (st) => [h('span.mm-mark.s-' + (st.changed ? 'changed' : st.state), { 'aria-hidden': 'true' }, MARKS[st.changed ? 'changed' : st.state]), h('span.mm-state', st.words + (st.changed ? '; changed since this conversation began' : ''))];
  // every path Claude Code named that is neither in the folder nor already listed outside it: named too
  function outsideAll(s) {
    const out = (got.outside || []).map((o) => ({ ...o, whole: got.home && o.path.startsWith('~') ? slash(got.home) + o.path.slice(1) : o.path }));
    const said = toolOf(s) === 'claude' && !s?.hands ? saidLoaded(s) : null, root = slash(got.root) + '/';
    if (said) for (const p of said) {
      if (p.startsWith(root) || out.some((o) => slash(o.whole) === p || (o.dir && p.startsWith(slash(o.whole) + '/')))) continue;
      out.push({ path: got.home && p.startsWith(slash(got.home) + '/') ? '~' + p.slice(slash(got.home).length) : p, whole: p, why: 'said', reads: 'claude' });
    }
    return out;
  }
  function paint() {
    if (reading || !got) return;
    const s = d.session(), files = got.files || [];
    const states = files.map((f) => memoryState(f, got, s)), n = states.filter((x) => x.state === 'loaded').length;
    d.say('memory', 'Memory', s && files.length ? `${n} loaded` : d.folderName(cwd));
    const again = btn('dk-btn', 'Read the folder again', glyph('loop', 20), () => { got = null; gather(); });
    note = h('div.mm-note.cv-small.muted', { role: 'status' }, memorySource(s));
    const rows = files.map((f, i) => {
      const st = states[i], at = f.path.lastIndexOf('/');
      const b = h('button.mm-row', { type: 'button', disabled: !!f.shut, title: f.path, 'aria-label': `${f.path}: ${st.words}${st.changed ? '; changed since this conversation began' : ''}` },
        h('span.mm-name', h('b', f.path.slice(at + 1)), at > 0 ? h('i', f.path.slice(0, at)) : null, f.shut ? null : h('em', [kb(f.size), d.ago?.(f.at)].filter(Boolean).join(' · '))), h('span.mm-says', stateEl(st)));
      b.dataset.path = f.path;
      if (!f.shut) b.addEventListener('click', () => read(f.path));
      return b;
    });
    const out = outsideAll(s);
    list = h('div.mm-list', files.length ? [h('div.th-group', 'In this folder'), rows] : h('div.muted.cv-small.mm-none', 'This folder keeps no memory yet.'),
      got.more ? h('div.muted.cv-small', `and ${got.more} more`) : null,
      out.length ? [h('div.th-group', 'Outside this folder: named, not opened here'), out.map((o) => { const st = outsideState(o, got, s); return h('div.mm-row.out', { title: o.path }, h('span.mm-name', h('b', o.path.split('/').pop() + (o.dir ? '/' : '')), h('i', o.path.split('/').slice(0, -1).join('/'))), h('span.mm-says', stateEl(st))); })] : null);
    list.addEventListener('keydown', (e) => {
      const by = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!by) return;
      const all = [...list.querySelectorAll('button.mm-row')].filter((x) => !x.disabled), i = all.indexOf(e.target?.closest?.('button.mm-row') || e.target); if (i < 0) return;
      e.preventDefault(); all[(i + by + all.length) % all.length].focus();
    });
    swap(body(), h('div.fl-top', note, again), list);
    d.pour?.();
  }
  async function gather() {
    const mine = ++asked, c = cwd;
    const r = await d.cmd({ cmd: 'workspace.memory', cwd: c }).catch(() => null);
    if (mine !== asked || c !== cwd) return;
    if (!r?.ok) { got = null; if (!reading) { d.say('memory', 'Memory', d.folderName(c)); swap(body(), h('div.muted.cv-small', r?.error || 'The folder’s memory could not be read.')); } return; }
    got = r; was = sig();
    if (!reading) paint();
  }
  async function read(path, remembered = false) {
    const mine = ++asked, c = cwd; reading = path;
    const r = await d.cmd({ cmd: 'workspace.read', cwd: c, path }).catch(() => null);
    if (mine !== asked || c !== cwd) return;
    // (one remembered from another day that is gone, or is now kept private: the list, and not a complaint about it)
    if (remembered && !r?.ok) { reading = null; keep(); if (got) paint(); else gather(); return; }
    keep();
    if (!got) { const m = await d.cmd({ cmd: 'workspace.memory', cwd: c }).catch(() => null); if (mine !== asked || c !== cwd) return; if (m?.ok) { got = m; was = sig(); } }
    const f = got?.files?.find((x) => x.path === path), st = f ? memoryState(f, got, d.session()) : null;
    d.say('memory', path.split('/').pop(), path.split('/').slice(0, -1).join('/') || d.folderName(c));
    const leave = () => { reading = null; keep(); const to = () => [...body().querySelectorAll('button.mm-row')].find((x) => x.dataset.path === path)?.focus(); if (got) { paint(); to(); } else gather().then(to); };
    const back = btn('dk-btn', 'Back to the folder’s memory', glyph('back'), leave);
    const text = r?.ok && r.text != null && !r.binary ? h('pre.mm-text', { tabindex: '0', 'aria-label': path }, r.text) : null;   // (as plain words: nothing in it is drawn, run or fetched)
    const top = h('div.fl-top', back, h('span.fl-path', { title: path }, path), text ? (() => { const cp = btn('btn.fl-ask', 'Copy the file', 'copy', () => copyText(r.text, cp)); return cp; })() : null);
    const page = h('div.mm-read', top, st ? h('div.mm-says.mm-of', { role: 'status' }, stateEl(st)) : null,
      text || h('div.muted.cv-small', r?.ok ? (r.binary ? 'Not words.' : 'Empty.') : r?.error || 'could not be read'), r?.cut ? h('div.muted.cv-small', 'Only its beginning is shown: it is a long file.') : null);
    page.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); leave(); } });
    swap(body(), page);
    d.pour?.();
  }
  // what the list says depends on: the conversation, when it began, what Claude Code said it loaded
  const sig = () => { const s = d.session(); return JSON.stringify([cwd, s?.sid, s?.provider, !!s?.hands, s?.startedAt, s?.usage?.context?.memory?.map((m) => m.path)]); };
  function draw() {
    if (!d.up('memory')) return;
    if (!able()) { if (was !== 'old') { was = 'old'; d.say('memory', 'Memory', ''); swap(body(), h('div.cv-small.muted', `The Memory panel comes with y3kode ${MEMORY_ENGINE}: the memory files a folder keeps, and which of them the coder has loaded. Update y3kode to have it.`)); } return; }
    const s = d.session(), c = s?.cwd || null;
    if (c !== cwd) {
      cwd = c; got = null; reading = null; asked++;
      if (!c) { was = ''; d.say('memory', 'Memory', ''); swap(body(), h('div.muted.cv-small', 'The memory of the folder of the conversation on screen is shown here.')); return; }
      const kept = place(c).reading;
      if (kept) read(kept, true); else gather();
    } else if (c && got && !reading && sig() !== was) { was = sig(); paint(); }
    // Claude Code is asked once what it loaded, for the conversation on screen, if it is live and has not said
    if (s && s.sid !== usageFor && toolOf(s) === 'claude' && !s.hands && s.state !== 'ended' && s.ready && !saidLoaded(s)) { usageFor = s.sid; d.cmd({ cmd: 'session.contextUsage', sid: s.sid }).catch(() => {}); }
  }
  // (what the coder wrote since: read again when a turn ends, if it is in sight)
  function changed() { if (d.up('memory') && cwd && able()) gather(); else got = null; }
  return { show() { const c = cwd; cwd = undefined; was = ''; if (reading && able() && c === (d.session()?.cwd || null)) { cwd = c; read(reading); } else draw(); }, hide() {}, draw, changed, able };
}
