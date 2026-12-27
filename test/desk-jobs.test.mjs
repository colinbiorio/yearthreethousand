// THE JOBS PANEL: A JOB IS STOPPED FROM ITS ROW, AND EACH SAYS HOW LONG IT TOOK (src/code/panels.js createJobs; the
// engine's session.stopTask, y3kode 0.3.73). Run:  node test/desk-jobs.test.mjs
//
//   A running job's row has a stop of its own, beside the row's button and never inside it. It asks the engine once,
//   with the conversation and the job, and the row says "stopping…" until Claude Code says the job ended.
//   No stop where it cannot be done: an older y3kode, another coding tool, a job that is over.
//   A no is said in the engine's own words, and the stop can be pressed again.
//   One that is over says how long it took, in its line: took, stopped after, failed after.
//   The engine: the stop reaches Claude Code as its own stop_task with Claude Code's id for the job, the job ends as
//   stopped and the conversation goes on; a job that is not running, another person's conversation and a tool that
//   cannot do it are each refused.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const { createJobs, jobEnded, JOBS_STOP_ENGINE } = await import('../src/code/panels.js');
const { taskTook } = await import('../src/code/render/items.js');
const { h } = await import('../src/code/dom.js');
const tick = () => new Promise((r) => setTimeout(r, 0));
const settle = async () => { for (let i = 0; i < 6; i++) await tick(); };
// (the page's rule for "this engine or a newer one": numbers, part by part)
const least = (v, min) => { const a = String(v).split('.').map(Number), b = String(min).split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return true; };
// (a press, as a browser sends it: the row's stop keeps it from the row)
const press = (b) => { let kept = false; b.dispatch('click', { stopPropagation() { kept = true; } }); return kept; };

// One conversation with jobs in hand, and a panel over it.
const T0 = Date.now();
const job = (taskId, more = {}) => ({ taskId, callId: taskId, description: 'Count the tests', agentType: 'general-purpose', kind: 'agent', background: true, status: 'running', text: 'Finding test/*.mjs', at: T0 - 5000, ...more });
function room({ version = '0.3.73', provider = 'claude', jobs = [job('toolu_a')], answer = { ok: true } } = {}) {
  const asked = [], said = [], shown = [], body = h('div');
  const s = { sid: 'sid-1', provider, todos: [], agents: new Map(jobs.map((a) => [a.taskId, a])) };
  const d = {
    say() {}, body: () => body, up: () => true, session: () => s, least, version: () => version,
    solids: { solid: () => h('span.solid') }, toast: (m) => said.push(m), reveal: (_s, a) => shown.push(a.taskId),
    cmd: async (c) => { asked.push(c); return typeof answer === 'function' ? answer(c) : answer; },
  };
  const jobs_ = createJobs(d);
  jobs_.show();
  return { s, body, asked, said, shown, panel: jobs_, close: () => jobs_.hide() };
}
const stops = (body) => [...body.querySelectorAll('.jb-stop')];
const lines = (body) => [...body.querySelectorAll('.th-line')].map((n) => n.textContent);

console.log('a job is stopped from its row:');

await ok('a running job has a stop of its own, beside the row\'s button; pressed, it asks the engine once for that job', async () => {
  const r = room();
  const [b] = stops(r.body);
  assert.ok(b, 'the stop is there');
  assert.equal(b.getAttribute('title'), 'Stop this job');
  assert.match(b.getAttribute('aria-label'), /^Stop this job: Count the tests$/);
  assert.ok(!r.body.querySelector('button button'), 'a button is never inside a button');
  assert.equal(JOBS_STOP_ENGINE, '0.3.73');
  assert.equal(press(b), true, 'the press stays with the stop');
  press(b); await settle();
  assert.deepEqual(r.asked, [{ cmd: 'session.stopTask', sid: 'sid-1', taskId: 'toolu_a' }], 'asked once, with the conversation and the job');
  assert.deepEqual(r.shown, [], 'and the press did not open the job in the conversation');
  assert.deepEqual(lines(r.body), ['stopping…'], 'it says so until Claude Code says the job ended');
  assert.equal(stops(r.body)[0].disabled, true);
  r.close();
});

await ok('the row changes when the job ends, not on the press: then it says it was stopped, and after how long', async () => {
  const r = room();
  press(stops(r.body)[0]); await settle();
  Object.assign(r.s.agents.get('toolu_a'), { status: 'stopped', summary: 'Task stopped', ms: 65_000 });
  r.panel.draw();
  assert.deepEqual(lines(r.body), ['Stopped after 1m 05s · Task stopped']);
  assert.equal(stops(r.body).length, 0, 'one that is over has no stop');
  assert.ok(r.body.querySelector('.th-row.t-off'));
  r.close();
});

await ok('no stop where it cannot be done: an older y3kode, another coding tool', () => {
  const old = room({ version: '0.3.72' }), other = room({ provider: 'codex' });
  assert.equal(stops(old.body).length, 0);
  assert.equal(stops(other.body).length, 0);
  assert.deepEqual(lines(old.body), ['Finding test/*.mjs'], 'the row itself is as it was');
  old.close(); other.close();
});

await ok('a no is said in the engine\'s own words, and the stop can be pressed again', async () => {
  const r = room({ answer: { ok: false, code: 'gone', error: 'That job is not running any more.' } });
  press(stops(r.body)[0]); await settle();
  assert.deepEqual(r.said, ['That job is not running any more.']);
  assert.deepEqual(lines(r.body), ['Finding test/*.mjs']);
  assert.equal(stops(r.body)[0].disabled, false);
  press(stops(r.body)[0]); await settle();
  assert.equal(r.asked.length, 2);
  r.close();
});

await ok('an engine that does not answer at all is said too', async () => {
  const r = room({ answer: () => { throw new Error('no engine'); } });
  press(stops(r.body)[0]); await settle();
  assert.deepEqual(r.said, ['That job could not be stopped.']);
  r.close();
});

console.log('\nhow long each took:');

await ok('one that is over says how long it took, in its line; a running one keeps its clock at the row\'s end', () => {
  const r = room({ jobs: [
    job('run', { at: T0 - 5000, tokens: 1200, tools: 2 }),
    job('fine', { status: 'completed', summary: 'There are 2 test files.', ms: 10_464, tokens: 14_123, tools: 1 }),
    job('timed', { status: 'completed', summary: '', at: T0 - 9000, end: T0 - 6000 }),
    job('bad', { status: 'failed', summary: 'It ran out of room.', ms: 2600 }),
    job('old', { status: 'completed', summary: 'From before times were kept.', at: null }),
  ] });
  const by = Object.fromEntries([...r.body.querySelectorAll('.th-row')].map((row) => [row.querySelector('.th-line').textContent, row.querySelector('.th-when').textContent]));
  const said = Object.keys(by);
  assert.ok(said.includes('Took 10.5s · There are 2 test files.'), said.join(' | '));
  assert.ok(said.includes('Took 3.0s'), 'timed by its beginning and end where the engine sent no number');
  assert.ok(said.includes('Failed after 2.6s · It ran out of room.'), said.join(' | '));
  assert.ok(said.includes('From before times were kept.'), 'one nobody timed says no time at all');
  assert.match(by['Finding test/*.mjs'], /2 tool uses · .* · \d+s$/, 'the running one counts on');
  assert.ok(!/\d+s$/.test(by['Took 10.5s · There are 2 test files.']), 'the time is said once, not twice');
  assert.match(by['Took 10.5s · There are 2 test files.'], /1 tool use/);
  r.close();
});

await ok('the words: took, stopped after, failed after; never a time that was not kept', () => {
  assert.equal(taskTook({ status: 'running', at: T0 - 5000 }), '');
  assert.equal(taskTook({ status: 'completed' }), '');
  assert.equal(jobEnded({ status: 'completed', ms: 65_000 }), 'Took 1m 05s');
  assert.equal(jobEnded({ status: 'killed', ms: 4000, summary: '' }), 'Stopped after 4.0s');
  assert.equal(jobEnded({ status: 'stopped' }), 'Stopped');
  assert.equal(jobEnded({ status: 'failed' }), 'Failed');
  assert.equal(jobEnded({ status: 'completed' }), 'Done');
});

await ok('nothing a person reads here says "directory" or "workspace"', () => {
  const src = readFileSync(join(ROOT, 'src/code/panels.js'), 'utf8');
  const part = src.slice(src.indexOf('// A JOB IS STOPPED FROM ITS ROW'), src.indexOf('// ---- FILES: the folder'));
  const words = [...part.replace(/^\s*\/\/.*$/gm, '').matchAll(/'([^'\n]*)'|`([^`\n]*)`/g)].map((m) => m[1] ?? m[2]).filter((w) => / /.test(w));
  for (const w of words) assert.ok(!/director|workspace/i.test(w), w);
  for (const f of ['y3k-code/adapters/claude.mjs', 'y3k-code/engine.mjs']) {
    const t = readFileSync(join(ROOT, f), 'utf8');
    for (const m of t.matchAll(/error: '([^'\n]*(?:job|Esc stops)[^'\n]*)'/g)) assert.ok(!/director|workspace/i.test(m[1]), m[1]);
  }
});

console.log('\nthe engine stops one job:');

const { createStore } = await import('../y3k-code/store.mjs');
const { createEngine, VERSION } = await import('../y3k-code/engine.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const engineProto = await import('../y3k-code/protocol.mjs');
const base = mkdtempSync(join(tmpdir(), 'y3k-desk-jobs-'));
const repo = join(base, 'repo');
mkdirSync(repo);
writeFileSync(join(repo, 'hello.txt'), 'hello\n');
const store = createStore(join(base, 'config'));
store.setConfig({ signIn: true });
const logFile = join(base, 'log');
const mk = (env = {}) => createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: logFile, FAKE_CLAUDE_GATE: join(base, 'never'), ...env }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
const engine = mk();
const seen = [];
engine.subscribe((e) => seen.push(e));
const until = (pred, ms = 8000) => new Promise((res, rej) => {
  if (seen.some(pred)) return res();
  const t = setTimeout(() => { un(); rej(new Error('timed out')); }, ms);
  const un = engine.subscribe((e) => { if (pred(e)) { clearTimeout(t); un(); res(); } });
});
const logged = () => { try { return readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
let st;
try {
  await engine.handle({ cmd: 'workspace.open', path: repo });
  st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
  assert.ok(st.ok, JSON.stringify(st));
  // (the fake's first turn asks leave for an edit; its background jobs begin on a later one)
  await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'hello' });
  await until((e) => e.type === 'permission.request');
  await engine.handle({ cmd: 'permission.answer', sid: st.sid, requestId: seen.find((e) => e.type === 'permission.request').requestId, decision: 'allow' });
  await until((e) => e.type === 'turn.ended');
  await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'send it off' });
  await until((e) => e.type === 'subagent.progress' && e.taskId === 'toolu_bga');
  await until((e) => e.type === 'turn.ended' && seen.filter((x) => x.type === 'turn.ended').length >= 2);

  await ok('the command is the engine\'s and the page\'s, and the engine is the one that has it', async () => {
    assert.ok(least(VERSION, JOBS_STOP_ENGINE));
    assert.ok(engineProto.COMMANDS['session.stopTask']);
    assert.equal(engineProto.validateCommand?.({ cmd: 'session.stopTask', sid: st.sid }).ok ?? false, false, 'a stop with no job named is not a command');
  });

  await ok('a job that is not running is refused, and nothing is asked of Claude Code', async () => {
    const r = await engine.handle({ cmd: 'session.stopTask', sid: st.sid, taskId: 'toolu_never' });
    assert.deepEqual([r.ok, r.code, r.error], [false, 'gone', 'That job is not running any more.']);
    assert.ok(!logged().some((l) => l.kind === 'stop-task'));
  });

  await ok('a conversation that is not there is refused', async () => {
    const r = await engine.handle({ cmd: 'session.stopTask', sid: 'x'.repeat(20), taskId: 'toolu_bgs' });
    assert.equal(r.ok, false);
    assert.ok(!logged().some((l) => l.kind === 'stop-task'));
  });

  await ok('the stop reaches Claude Code as its own stop_task, with Claude Code\'s id for the job; the job ends as stopped', async () => {
    const r = await engine.handle({ cmd: 'session.stopTask', sid: st.sid, taskId: 'toolu_bgs' });
    assert.deepEqual(r, { ok: true });
    await until((e) => e.type === 'subagent.ended' && e.taskId === 'toolu_bgs');
    const end = seen.find((e) => e.type === 'subagent.ended' && e.taskId === 'toolu_bgs');
    assert.equal(end.status, 'stopped');
    assert.deepEqual(logged().filter((l) => l.kind === 'stop-task').map((l) => l.task), ['bsh1'], 'the page names the call; Claude Code is asked by its own id');
    assert.ok(!seen.some((e) => e.type === 'subagent.ended' && e.taskId === 'toolu_bga'), 'the other job works on');
  });

  await ok('stopped once, it is not running any more: a second stop is refused without asking', async () => {
    const r = await engine.handle({ cmd: 'session.stopTask', sid: st.sid, taskId: 'toolu_bgs' });
    assert.equal(r.code, 'gone');
    assert.equal(logged().filter((l) => l.kind === 'stop-task').length, 1);
  });

  await ok('Claude Code\'s own no is said plainly, and the job is left as it is', async () => {
    await engine.handle({ cmd: 'session.stop', sid: st.sid });
    const e2 = mk({ FAKE_CLAUDE_NO_STOP: '1' }), seen2 = [];
    e2.subscribe((e) => seen2.push(e));
    const wait = (pred) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timed out')), 8000); const go = () => (seen2.some(pred) ? (clearTimeout(t), res()) : setTimeout(go, 10)); go(); });
    const s2 = await e2.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
    await e2.handle({ cmd: 'session.send', sid: s2.sid, text: 'hello' });
    await wait((e) => e.type === 'permission.request');
    await e2.handle({ cmd: 'permission.answer', sid: s2.sid, requestId: seen2.find((e) => e.type === 'permission.request').requestId, decision: 'allow' });
    await wait((e) => e.type === 'turn.ended');
    await e2.handle({ cmd: 'session.send', sid: s2.sid, text: 'send it off' });
    await wait((e) => e.type === 'subagent.progress' && e.taskId === 'toolu_bga');
    const r = await e2.handle({ cmd: 'session.stopTask', sid: s2.sid, taskId: 'toolu_bga' });
    assert.deepEqual([r.ok, r.code], [false, 'not-stopped']);
    assert.match(r.error, /did not stop that job/);
    assert.ok(!seen2.some((e) => e.type === 'subagent.ended' && e.taskId === 'toolu_bga'));
    await e2.handle({ cmd: 'session.stop', sid: s2.sid });
    await e2.stop?.();
  });
} finally {
  await engine.stop?.();
  rmSync(base, { recursive: true, force: true });
}

console.log(`\n${passed} passed`);
process.exit(0);
