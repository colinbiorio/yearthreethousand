// WHAT HAS BEEN ALLOWED FOR GOOD (y3k-code/allowed.mjs; the engine's session.allowed and session.takeBack, y3kode 0.3.80;
// src/code/allowed.js). Run:  node test/allowed.test.mjs
//
//   The folder's two files are listed, by Claude Code's own word; the person's own are counted and never said. What frees it
//   can be taken away, by an id; what holds it back cannot, and nothing can be added. A key in a rule is not shown.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, symlinkSync, chmodSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const { h } = await import('../src/code/dom.js');
const { allowedOf, takeBack, ruleId } = await import('../y3k-code/allowed.mjs');
const { createAllowed, ruleSaid, hookSaid } = await import('../src/code/allowed.js');
const base = mkdtempSync(join(tmpdir(), 'y3k-allowed-'));
const KEY = 'sk-ant-api03-' + 'a1B2c3D4'.repeat(8);
const LOCAL = { outputStyle: 'Concise', permissions: { allow: ['Bash(npm test:*)', 'WebFetch(domain:example.com)', `Bash(curl -H "x-api-key: ${KEY}" x)`], deny: ['Read(./secrets/**)'], ask: ['Bash(git push:*)'], additionalDirectories: ['../other'], defaultMode: 'plan' }, env: { A: 'b' } };
const SHARED = { permissions: { allow: ['Bash(ls:*)', 7, ''] }, hooks: { PostToolUse: [{ matcher: 'Edit|Write', hooks: [{ type: 'command', command: 'echo done' }] }], Stop: 'no' } };
let made = 0;
const folder = () => { const r = join(base, `f${++made}`); mkdirSync(join(r, '.claude'), { recursive: true }); writeFileSync(join(r, '.claude/settings.local.json'), JSON.stringify(LOCAL, null, 4)); writeFileSync(join(r, '.claude/settings.json'), JSON.stringify(SHARED)); return r; };
const read = (r, n) => JSON.parse(readFileSync(join(r, '.claude', n), 'utf8'));
const real = (await import('node:fs')).realpathSync(base);
const at = (r) => r.replace(base, real);

try {
  console.log('what is said:');
  await ok('the folder\'s two are listed, the others counted, and a key is not shown', () => {
    const a = allowedOf([{ source: 'userSettings', settings: LOCAL }, { source: 'constructor', settings: SHARED }, { source: 'projectSettings', settings: SHARED }, { source: 'localSettings', settings: LOCAL }]);
    assert.deepEqual(a.rules.filter((r) => r.from === 'shared').map((r) => r.rule), ['Bash(ls:*)']);
    assert.deepEqual(a.rules.filter((r) => r.from === 'local').map((r) => r.kind), ['allow', 'allow', 'allow', 'dir', 'ask', 'deny']);
    assert.deepEqual(a.hooks, [{ from: 'shared', on: 'PostToolUse', match: 'Edit|Write', does: 'echo done' }]);
    assert.deepEqual(a.beyond, { rules: 4, hooks: 1 }); assert.ok(!JSON.stringify(a).includes(KEY));
    assert.deepEqual(allowedOf(null), { rules: [], hooks: [], beyond: { rules: 0, hooks: 0 } });
  });
  console.log('\ntaken back:');
  await ok('one rule goes, and the rest of the file stays as it was: its words, its spaces, who may read it', async () => {
    const r = folder(), f = join(r, '.claude/settings.local.json'); chmodSync(f, 0o600);
    const x = await takeBack(at(r), ruleId('local', 'allow', LOCAL.permissions.allow[2])); assert.equal(x.ok, true); assert.ok(!x.rule.includes(KEY));
    const want = structuredClone(LOCAL); want.permissions.allow.pop(); assert.deepEqual(read(r, 'settings.local.json'), want);
    assert.match(readFileSync(f, 'utf8'), /\n {4}"permissions"/); assert.equal(statSync(f).mode & 0o777, 0o600); assert.deepEqual(readdirSync(join(r, '.claude')).sort(), ['settings.json', 'settings.local.json']);
    assert.equal((await takeBack(at(r), ruleId('local', 'dir', '../other'))).ok, true); assert.deepEqual(read(r, 'settings.local.json').permissions.additionalDirectories, []);
    assert.equal((await takeBack(at(r), ruleId('shared', 'allow', 'Bash(ls:*)'))).from, 'shared');
  });
  await ok('what denies or asks is never taken away, nor is a file outside the folder written', async () => {
    const r = folder(), was = readFileSync(join(r, '.claude/settings.local.json'), 'utf8');
    for (const [k, v] of [['deny', 'Read(./secrets/**)'], ['ask', 'Bash(git push:*)'], ['allow', 'Bash(nope)']]) assert.equal((await takeBack(at(r), ruleId('local', k, v))).code, 'gone');
    assert.equal(readFileSync(join(r, '.claude/settings.local.json'), 'utf8'), was);
    const out = join(base, `f${++made}`); mkdirSync(out); symlinkSync(join(r, '.claude'), join(out, '.claude'));
    assert.equal((await takeBack(at(out), ruleId('local', 'allow', 'Bash(npm test:*)'))).ok, false); assert.equal(readFileSync(join(r, '.claude/settings.local.json'), 'utf8'), was);
  });

  console.log('\nthe engine:');
  const { createStore } = await import('../y3k-code/store.mjs'); const { createEngine } = await import('../y3k-code/engine.mjs'); const { fixedConsent } = await import('../y3k-code/consent.mjs');
  const store = createStore(join(base, 'config')); store.setConfig({ signIn: true });
  const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_GATE: join(base, 'never') }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
  try {
    await ok('listed from Claude Code, taken back by its id, and read back', async () => {
      const repo = folder(); await engine.handle({ cmd: 'workspace.open', path: repo });
      const { sid } = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' });
      const a = await engine.handle({ cmd: 'session.allowed', sid }); assert.equal(a.ok, true); assert.deepEqual(a.beyond, { rules: 1, hooks: 1 }); assert.ok(!JSON.stringify(a).includes('mine'));
      const id = a.rules.find((r) => r.rule === 'Bash(npm test:*)').id, b = await engine.handle({ cmd: 'session.takeBack', sid, rule: id });
      assert.equal(b.ok, true, JSON.stringify(b).slice(0,300)); assert.equal(b.held, false); assert.ok(!b.now.rules.some((r) => r.id === id)); assert.equal(b.now.rules.length, a.rules.length - 1);
      const c = await engine.handle({ cmd: 'session.takeBack', sid, rule: id }); assert.equal(c.ok, false); assert.equal(c.now.rules.length, a.rules.length - 1);
      assert.equal((await engine.handle({ cmd: 'session.allowed', sid: 'nobody' })).ok, false);
    });
  } finally { await engine.stop?.(); }

  console.log('\nthe card:');
  await ok('each offer gives itself alone; a page that does not say which gets the plain yes', async () => {
    for (const [pick, scope, want, said] of [[0, 'session', ['setMode'], 'session'], [1, 'always', ['addRules'], 'always'], [undefined, 'always', [], 'once'], [7, 'always', [], 'once']]) {
      const log = join(base, `log${++made}`), seen = [], two = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_SUGGEST: 'local' }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } });
      two.subscribe((e) => seen.push(e)); const until = async (f) => { for (let i = 0; i < 400; i++) { const x = seen.find(f); if (x) return x; await new Promise((r) => setTimeout(r, 20)); } throw new Error('timed out'); };
      try {
        const repo = folder(); writeFileSync(join(repo, 'hello.txt'), 'hello\n'); await two.handle({ cmd: 'workspace.open', path: repo });
        let { sid } = await two.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' }); await two.handle({ cmd: 'session.send', sid, text: 'hello' });
        const card = await until((e) => e.type === 'permission.request'); assert.equal(card.suggestions.length, 2);
        assert.equal((await two.handle({ cmd: 'permission.answer', sid, requestId: card.requestId, decision: 'allow', scope, ...(pick === undefined ? {} : { pick }) })).ok, true);
        assert.equal((await until((e) => e.type === 'permission.resolved')).scope, said);
        let got = null; for (let i = 0; i < 200 && !got; i++) { got = readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).find((l) => l.kind === 'permission-answer'); if (!got) await new Promise((r) => setTimeout(r, 20)); }
        if (pick === 0) {   // the conversation goes on accepting edits; the folder does not begin the next one so
          await until((e) => e.type === 'mode.changed' && e.mode === 'acceptEdits');
          assert.equal((await two.handle({ cmd: 'session.allowed', sid })).begins, 'ask');
          await until((e) => e.type === 'turn.ended');
          const again = await two.handle({ cmd: 'session.rewind', sid, cut: 0 }); assert.equal(again.mode, 'acceptEdits', again.error); sid = again.sid;
          assert.equal((await two.handle({ cmd: 'session.allowed', sid })).begins, 'ask', 'nor when it goes back to an earlier message');
          assert.equal((await two.handle({ cmd: 'session.setMode', sid, mode: 'acceptEdits' })).ok, true);
          assert.equal((await two.handle({ cmd: 'session.allowed', sid })).begins, 'acceptEdits', 'the switch is the person\'s own word');
          const undone = await two.handle({ cmd: 'session.takeBack', sid, rule: 'begins' }); assert.equal(undone.now.begins, 'ask');
        }
        assert.match(JSON.stringify(got.answer), /"allow"/); assert.deepEqual([...JSON.stringify(got.answer).matchAll(/"type":"(setMode|addRules)"/g)].map((m) => m[1]), want);
      } finally { await two.stop?.(); }
    }
  });
  await ok('on the page: a button for each, or, with an older y3kode, one that names all it gives', async () => {
    const { renderItem } = await import('../src/code/render/items.js'), told = [];
    const it = { uid: 1, kind: 'permission', requestId: 'r', tool: 'Bash', tkind: 'bash', input: { command: 'ls' }, preview: { command: 'ls' }, suggestions: [{ label: 'Always allow Bash(ls)', scope: 'always' }, { label: 'Switch to acceptEdits for this session', scope: 'session' }] };
    const draw = (picks) => renderItem(it, { agentName: 'Claude', picks: () => picks, answerPermission: (_, d, scope, m, pick) => told.push([d, scope, pick]) }).querySelectorAll('.btn-always');
    const a = draw('each'); assert.equal(a.length, 2); a[1].dispatch('click');
    const b = draw('all'); assert.equal(b.length, 1); assert.equal(b[0].textContent, 'All of this: Always allow Bash(ls) · Switch to acceptEdits for this session'); b[0].dispatch('click');
    const c = draw('first'); assert.deepEqual(c.map((x) => x.textContent), ['Always allow Bash(ls)'], 'an older one that gives the first: the first alone stands there'); c[0].dispatch('click');
    assert.deepEqual(told, [['allow', 'session', 1], ['allow', 'always', undefined], ['allow', 'always', 0]]);
  });

  await ok('a thread begins no more freely than the conversation it came from, and its card says how freely', async () => {
    const { lessFree } = await import('../src/code/state.js'), { renderItem } = await import('../src/code/render/items.js');
    assert.deepEqual([['auto', 'ask'], ['ask', 'auto'], ['acceptEdits', 'plan'], ['auto', 'auto'], ['odd', 'auto']].map((x) => lessFree(...x)), ['ask', 'ask', 'plan', 'auto', 'plan']);
    const it = { uid: 2, kind: 'tool', name: 'mcp__y3k__thread', callId: 'c', status: 'ok', input: { title: 'T', brief: 'Do it.' } };
    assert.match(renderItem(it, { threadMode: () => 'Ask before every change' }).textContent, /Ask before every change/);
  });
  await ok('a line for a thread is read whole on its card and goes once, on the press', async () => {
    const { renderItem } = await import('../src/code/render/items.js'), it = { uid: 3, kind: 'tool', name: 'mcp__y3k__thread', callId: 'c2', status: 'ok', input: { title: 'T', brief: 'Look at the hinge too.', to: 't1' } };
    let went = 0; const t = { tid: 't1', title: 'Mend the door' }, press = { stopPropagation() {} };
    const card = renderItem(it, { threadBy: () => t, passedOn: () => false, passOn: async () => { went++; return { ok: true }; } });
    assert.match(card.textContent, /a line for a thread.*Mend the door.*Look at the hinge too\./); const go = card.querySelector('.btn-allow'); go.dispatch('click', press); go.dispatch('click', press); await new Promise((r) => setTimeout(r, 5));
    assert.equal(went, 1); assert.equal(go.textContent, 'Sent');
    assert.equal(renderItem(it, { threadBy: () => t, passedOn: () => true }).querySelector('.btn-allow'), null, 'sent once, it is not offered again');
    assert.equal(renderItem(it, { threadBy: () => null }).querySelector('.btn-allow').disabled, true);
  });

  console.log('\nthe panel:');
  await ok('a rule in plain words, and one it does not know as it is written', () => {
    const w = (r) => ruleSaid(r).join('|');
    assert.deepEqual(['Bash(npm test:*)', 'Bash(git *)', 'Bash(ls)', 'Bash', 'Bash(a * b:*)', 'WebFetch(domain:x.org)', 'Edit', 'Read(~/x/**)', 'mcp__clay__find_all', 'mcp__clay', 'Odd(x)', 'no good('].map(w),
      ['Run what begins|npm test', 'Run what begins|git', 'Run|ls', 'Run|any command', 'Run|a * b:*', 'Read|x.org', 'Change|any file', 'Read|~/x/**', 'clay, a connector:|find all', 'clay, a connector:|everything it offers', '|Odd(x)', '|no good(']);
    assert.equal(hookSaid({ on: 'PostToolUse', match: 'Edit|Write' }), 'after Edit, Write'); assert.equal(hookSaid({ on: 'Stop', match: '' }), 'when it finishes');
  });
  await ok('Take back stands on what frees it and nowhere else; one press asks once', async () => {
    const tick = () => new Promise((r) => setTimeout(r, 5)), full = { ok: true, ...allowedOf([{ source: 'localSettings', settings: LOCAL }, { source: 'projectSettings', settings: SHARED }]) };
    const asked = [], told = [], body = h('div'); let s = { sid: 's1', provider: 'claude' }, v = 'new';
    const p = createAllowed({ up: () => true, body: () => body, say() {}, session: () => s, version: () => v, least: () => v !== 'old', toast: (t) => told.push(t), cmd: async (m) => { asked.push(m); return m.cmd === 'session.allowed' ? full : { ok: true, held: false, now: { ...full, rules: full.rules.slice(1) } }; } });
    p.show(); await tick();
    const backs = () => body.querySelectorAll('button'); assert.equal(backs().length, 5, 'four allowed and one folder');
    assert.match(body.textContent, /It may never.*\.\/secrets/); assert.match(body.textContent, /after Edit, Write echo done/);
    backs()[0].dispatch('click'); backs()[1].dispatch('click'); await tick();
    assert.deepEqual(asked.filter((m) => m.cmd === 'session.takeBack'), [{ cmd: 'session.takeBack', sid: 's1', rule: full.rules[0].id }]); assert.equal(backs().length, 4); assert.match(told[0], /asks again/);
    assert.doesNotMatch(body.textContent, /How a new conversation/); full.begins = 'auto'; p.show(); await tick();
    assert.match(body.textContent, /How a new conversation here begins.*Auto\./); backs()[0].dispatch('click'); await tick(); assert.equal(asked.at(-1).rule, 'begins'); assert.match(told.at(-1), /asks first/);
    s = { ...s, mode: 'ask' }; p.draw(); s = { ...s, mode: 'auto' }; const looks = asked.length; p.draw(); await new Promise((r) => setTimeout(r, 450)); assert.equal(asked.length, looks + 1, 'the switch moved: it looks again');
    const kept = full.rules; Object.assign(full, { unlisted: true, rules: [] }); s = { sid: 'g', provider: 'gemini' }; p.draw(); await tick();
    assert.match(body.textContent, /begins.*Auto\..*only Claude Code/); assert.equal(backs().length, 1, 'another coder: how it begins, and the way back'); delete full.unlisted; full.rules = kept;
    for (const [x, ver, re] of [[null, 'new', /Open a conversation/], [{ sid: 'c', provider: 'codex' }, 'old', /newer y3kode/], [{ sid: 'd', provider: 'claude' }, 'old', /newer y3kode/]]) { s = x; v = ver; const n = asked.length; p.draw(); await tick(); assert.match(body.textContent, re); assert.equal(asked.length, n); }
  });
} finally { rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
