// THE PULL REQUEST PANEL (y3k-code/github.mjs, src/code/panels.js; y3kode 0.3.73). Run:  node test/pr-panel.test.mjs
//   What GitHub says of the branch's pull request, bounded and told as one of four for each check; a check run again
//   counts once, as its newest. Only in a folder that is trusted, only by the person's own gh, and reading only.
//   The panel asks while it is open and no longer; what a check is called is drawn as text; to have one mended, the
//   words are put in the box and nothing is sent.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync, chmodSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installDom } from './fakes/mini-dom.mjs';
installDom();
const ROOT = join(import.meta.dirname, '..');
const { readPr, checkState } = await import('../y3k-code/github.mjs');
const { createEngine } = await import('../y3k-code/engine.mjs');
const { createStore } = await import('../y3k-code/store.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const { createPr, sayChecks, mendWords } = await import('../src/code/panels.js');
const { h } = await import('../src/code/dom.js');
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const run = (name, conclusion, o = {}) => ({ __typename: 'CheckRun', name, workflowName: 'tests', status: conclusion ? 'COMPLETED' : 'IN_PROGRESS', conclusion: conclusion || '', startedAt: '2026-12-27T05:00:00Z', completedAt: conclusion ? '2026-12-27T05:01:24Z' : '0001-01-01T00:00:00Z', detailsUrl: 'https://github.com/o/r/actions/runs/1', ...o });
const said = (checks, o = {}) => ({ number: 7, title: 'A door that opens', state: 'OPEN', isDraft: false, url: 'https://github.com/o/r/pull/7', headRefName: 'door', baseRefName: 'main', additions: 12, deletions: 3, changedFiles: 2, mergeable: 'MERGEABLE', reviewDecision: '', statusCheckRollup: checks, ...o });

console.log('the pull request panel:');
await ok('each check is one of four, and one run again counts once, as its newest', () => {
  assert.deepEqual([{ conclusion: 'SUCCESS' }, { state: 'FAILURE' }, { state: 'PENDING' }, { status: 'QUEUED', conclusion: '' }, { conclusion: 'SKIPPED' }, {}].map(checkState), ['pass', 'fail', 'run', 'run', 'skip', 'run']);
  const p = readPr(said([run('a', 'FAILURE'), run('a', 'SUCCESS', { startedAt: '2026-12-27T06:00:00Z', completedAt: '2026-12-27T06:00:30Z' }), run('b', null), { context: 'old kind', state: 'ERROR', targetUrl: 'javascript:alert(1)' }]));
  assert.deepEqual(p.checks.map((c) => [c.name, c.state]), [['old kind', 'fail'], ['b', 'run'], ['a', 'pass']]);
  assert.equal(p.checks[0].url, null, 'an address that is no web page is not passed on'); assert.equal(p.checks[2].ms, 30000); assert.equal(p.checks[1].ms, null);
  assert.deepEqual(p.count, { pass: 1, fail: 1, run: 1, skip: 0 });
});
await ok('what GitHub says is bounded, and nonsense is no pull request', () => {
  for (const j of [null, {}, { number: 'x' }]) assert.equal(readPr(j), null);
  const p = readPr(said(Array.from({ length: 90 }, (_, i) => run('c' + i, 'SUCCESS')), { title: 'x\n'.repeat(4000), url: 'http://not-secure' }));
  assert.equal(p.checks.length, 60); assert.equal(p.more, 30); assert.equal(p.count.pass, 90); assert.ok(p.title.length <= 300 && !/\n/.test(p.title)); assert.equal(p.url, null);
});
await ok('the words for it', () => {
  assert.equal(sayChecks({ pass: 0, fail: 0, run: 0, skip: 0 }), 'No checks'); assert.equal(sayChecks({ pass: 3, fail: 0, run: 0, skip: 1 }), 'All 4 checks passed');
  assert.equal(sayChecks({ pass: 3, fail: 0, run: 2, skip: 1 }), '4 of 6 done'); assert.equal(sayChecks({ pass: 3, fail: 1, run: 2, skip: 0 }), '1 did not pass, 2 still running');
});

const base = mkdtempSync(join(tmpdir(), 'y3k-pr-')), repo = join(base, 'repo'), other = join(base, 'other'), file = join(base, 'pr.json'), log = join(base, 'gh.log'), bin = join(base, 'bin');
for (const d of [repo, other, bin]) mkdirSync(d);
chmodSync(join(ROOT, 'test', 'fakes', 'gh.mjs'), 0o755); symlinkSync(join(ROOT, 'test', 'fakes', 'gh.mjs'), join(bin, 'gh')); writeFileSync(log, '');
await ok('the engine reads it in a trusted folder only, and does nothing but read', async () => {
  const store = createStore(join(base, 'config')); store.setConfig({ signIn: true });
  const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, HOME: base, PATH: `${bin}:${process.env.PATH}`, FAKE_GH_PR: file, FAKE_GH_LOG: log } });
  assert.equal((await engine.handle({ cmd: 'github.pr', cwd: repo })).ok, false); assert.equal(readFileSync(log, 'utf8'), '', 'an untrusted folder: gh is not even asked');
  assert.ok((await engine.handle({ cmd: 'workspace.open', path: repo })).ok);
  assert.deepEqual(await engine.handle({ cmd: 'github.pr', cwd: repo }), { ok: true, pr: null }, 'a branch with none has none, and that is no failure');
  writeFileSync(file, JSON.stringify(said([run('a', 'SUCCESS')])));
  const r = await engine.handle({ cmd: 'github.pr', cwd: repo }); assert.ok(r.ok); assert.equal(r.pr.number, 7); assert.equal(r.pr.state, 'open');
  assert.equal((await engine.handle({ cmd: 'github.pr', cwd: other })).ok, false);
  for (const l of readFileSync(log, 'utf8').trim().split('\n')) assert.deepEqual(JSON.parse(l).slice(0, 2), ['pr', 'view']);
  await engine.shutdown?.();
});
await ok('open, it is drawn, says once when the last check has answered, and shut it asks no more', async () => {
  let pr = readPr(said([run('<b>one</b>', null), run('two', 'SUCCESS')])), up = true, asked = 0; const body = h('div'), toasts = [], put = [];
  const p = createPr({ cmd: async (c) => { asked++; assert.deepEqual(c, { cmd: 'github.pr', cwd: '/r' }); return { ok: true, pr }; }, body: () => body, say() {}, up: () => up, least: () => true, version: () => '1', session: () => ({ cwd: '/r' }), toast: (t) => toasts.push(t), ask: (t) => put.push(t) });
  const settle = () => new Promise((r) => setTimeout(r, 5));
  p.show(); await settle(); assert.equal(asked, 1); assert.match(body.textContent, /1 of 2 done/); assert.match(body.textContent, /<b>one<\/b>/); assert.equal(body.querySelectorAll('.pr-bead').length, 2); assert.equal(body.querySelectorAll('.pr-ring').length, 1);
  assert.deepEqual(toasts, []);
  pr = readPr(said([run('one', 'FAILURE'), run('two', 'SUCCESS')])); p.changed(); await settle();
  assert.deepEqual(toasts, ['Pull request 7: 1 did not pass']); p.changed(); await settle(); assert.equal(toasts.length, 1, 'once');
  body.querySelectorAll('.th-act').find((b) => /mend/.test(b.textContent)).dispatch('click', { stopPropagation() {} }); assert.deepEqual(put, [mendWords(pr)]); assert.match(put[0], /tests \/ one/);
  up = false; p.hide(); const was = asked; p.changed(); p.draw(); await settle(); assert.equal(asked, was);
});
await ok('a branch with none is told so, and does not stay looking', async () => {
  let free, cwd = '/r'; const body = h('div'), settle = () => new Promise((r) => setTimeout(r, 5));
  const p = createPr({ cmd: () => new Promise((r) => { free = r; }), body: () => body, say() {}, up: () => true, least: () => true, version: () => '1', session: () => ({ cwd }), toast() {}, ask() {} });
  p.show(); await settle(); assert.match(body.textContent, /Looking/);
  const old = free; cwd = '/q'; p.draw(); await settle(); old({ ok: true, pr: null }); await settle(); assert.match(body.textContent, /Looking/, 'the last folder\'s answer is not this one\'s');
  free({ ok: true, pr: null }); await settle(); assert.match(body.textContent, /no pull request yet/); p.hide();
});
rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 });
console.log(`\n${n} passed`); process.exit(0);
