// THE MEMORY PANEL (y3k-code/memory.mjs, src/code/panels.js createMemory; Colin, 27 Dec 2026). Run:  node test/desk-memory.test.mjs
//
//   On a real folder: every kind of memory file is found, with how Claude Code loads it (as a conversation starts, when
//   the coder works there, when it works with matching files, brought in by an `@`).
//   Nothing outside the folder is opened: what stands above it and in the home folder is named, and that is all.
//   A folder nobody trusted is refused. A file named as one that holds keys, brought in by `@`, is named and not opened.
//   The panel draws the list with each state as a mark and in words, marks one changed since the conversation began,
//   says none is loaded for the presence's hands, takes Claude Code's own word over the rules, reads one as plain words,
//   keeps the one being read for its folder, and asks an older engine nothing.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { chmodSync, mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { installDom } from './fakes/mini-dom.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const base = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-memory-')));
// (a home of its own, so nothing of the real one is asked after or named)
process.env.HOME = base; process.env.USERPROFILE = base; delete process.env.CLAUDE_CONFIG_DIR;
const { folderMemory, memoryKind, importsOf, rulePaths } = await import('../y3k-code/memory.mjs');
const { createStore } = await import('../y3k-code/store.mjs');
const { createEngine } = await import('../y3k-code/engine.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const { validateCommand } = await import('../y3k-code/protocol.mjs');

const repo = join(base, 'work', 'repo'), put = (p, text) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, text); };
const SECRET = 'NOT-TO-BE-READ';
put(join(repo, 'CLAUDE.md'), ['# how we work', '@docs/more.md', 'and @~/own/core.md too', '@.env', 'see `@not/this.md` and', '```', '@nor/this.md', '```', '@../above-it.md and @secrets.json', '@types/node is a package, not a file', ''].join('\n'));
put(join(repo, 'docs', 'more.md'), 'more, and @deep.md\n'); put(join(repo, 'docs', 'deep.md'), 'deep\n');
put(join(repo, 'not', 'this.md'), 'x'); put(join(repo, 'nor', 'this.md'), 'x');
put(join(repo, '.claude', 'CLAUDE.md'), 'the shared one\n'); put(join(repo, 'CLAUDE.local.md'), 'mine alone\n'); put(join(repo, '.gitignore'), 'CLAUDE.local.md\n.env\nsecrets.json\n');
put(join(repo, '.claude', 'rules', 'style.md'), '# style\n'); put(join(repo, '.claude', 'rules', 'api', 'routes.md'), '---\npaths:\n  - "src/api/**"\n  - "*.sql"\n---\n# routes\n');
put(join(repo, '.claude', 'settings.md'), 'not a memory file\n');
put(join(repo, 'pkg', 'CLAUDE.md'), 'for pkg\n'); put(join(repo, 'pkg', 'src', 'a.js'), '1\n');
put(join(repo, 'AGENTS.md'), 'for agents\n'); put(join(repo, 'GEMINI.md'), 'for gemini\n');
put(join(repo, '.env'), 'KEY=' + SECRET); put(join(repo, 'secrets.json'), '{"k":"' + SECRET + '"}');
put(join(repo, 'node_modules', 'x', 'CLAUDE.md'), 'a package\'s\n');
// outside: above the folder, in the home folder, and a rule that is a link out
put(join(base, 'work', 'CLAUDE.md'), SECRET); put(join(base, 'work', 'above-it.md'), SECRET); put(join(base, 'own', 'core.md'), SECRET);
put(join(base, '.claude', 'CLAUDE.md'), SECRET); put(join(base, '.claude', 'rules', 'mine.md'), SECRET); put(join(base, '.codex', 'AGENTS.md'), SECRET);
put(join(base, 'outside-rule.md'), SECRET); symlinkSync(join(base, 'outside-rule.md'), join(repo, '.claude', 'rules', 'out.md'));
// (nobody can read these, so a reading would fail; being named needs none)
for (const f of [join(base, 'work', 'CLAUDE.md'), join(base, '.claude', 'CLAUDE.md'), join(base, 'own', 'core.md'), join(base, 'work', 'above-it.md')]) chmodSync(f, 0o000);
const sh = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' } }).toString();
sh(repo, 'init', '-q', '-b', 'main'); sh(repo, 'config', 'user.email', 'wren@example.com'); sh(repo, 'config', 'user.name', 'Wren'); sh(repo, 'add', '-A'); sh(repo, 'commit', '-qm', 'one');

const store = createStore(join(base, 'config')); store.setConfig({ signIn: true });
const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env }, bins: {}, openUrl: async () => ({ ok: true }) });
const A = 'A'.repeat(20) + 'aaaaaaaaaaaa', go = (o) => engine.handle({ ...o, owner: A });
let m;
try {
  console.log('the engine lists a folder\'s memory:');
  await ok('the small parts: which names are memory, the @ lines of a file, a rule\'s paths', () => {
    assert.deepEqual(['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md', '.claude/rules/a/b.md', 'pkg/CLAUDE.md', 'pkg/.claude/rules/x.md', 'AGENTS.md', 'GEMINI.md'].map((p) => !!memoryKind(p)), Array(8).fill(true));
    assert.deepEqual(['README.md', '.claude/settings.md', '.claude/rules/x.txt', '.git/CLAUDE.md', 'node_modules/x/CLAUDE.md', '.y3k/threads/t/CLAUDE.md', '.hidden/CLAUDE.md', 'claude.md'].map((p) => !!memoryKind(p)), Array(8).fill(false));
    assert.deepEqual(importsOf('@a.md\nx @./b/c.md, y\n`@no.md`\n```\n@no2.md\n```\nmail me@x.com\n@~/h.md @My\\ Docs/d.md#part @@x @#x'), ['a.md', './b/c.md', '~/h.md', 'My Docs/d.md']);
    assert.deepEqual(rulePaths('---\npaths: ["a/**", b.ts]\n---\n'), ['a/**', 'b.ts']); assert.equal(rulePaths('# no front\npaths: x'), null); assert.equal(rulePaths('---\ntitle: x\n---\n'), null);
  });
  await ok('a folder nobody trusted is refused, and the command takes a folder and nothing else', async () => {
    const r = await go({ cmd: 'workspace.memory', cwd: repo }); assert.equal(r.ok, false); assert.ok(r.error);
    assert.equal(validateCommand({ cmd: 'workspace.memory', cwd: repo }).ok, true); assert.equal(validateCommand({ cmd: 'workspace.memory' }).ok, false);
    assert.equal((await go({ cmd: 'workspace.memory', cwd: base })).ok, false, 'the home folder itself');
  });
  await ok('each kind is found, with how it is loaded', async () => {
    assert.ok((await go({ cmd: 'workspace.open', path: repo })).ok);
    m = await go({ cmd: 'workspace.memory', cwd: repo }); assert.ok(m.ok, m.error);
    const by = Object.fromEntries(m.files.map((f) => [f.path, f])), how = (p) => by[p] && [by[p].reads, by[p].how];
    assert.deepEqual(how('CLAUDE.md'), ['claude', 'start']); assert.deepEqual(how('.claude/CLAUDE.md'), ['claude', 'start']);
    assert.deepEqual(how('CLAUDE.local.md'), ['claude', 'start'], 'one git ignores is still found');
    assert.deepEqual(how('.claude/rules/style.md'), ['claude', 'start']);
    assert.deepEqual(how('.claude/rules/api/routes.md'), ['claude', 'paths']); assert.deepEqual(by['.claude/rules/api/routes.md'].paths, ['src/api/**', '*.sql']);
    assert.deepEqual(how('pkg/CLAUDE.md'), ['claude', 'near']); assert.equal(by['pkg/CLAUDE.md'].where, 'pkg');
    assert.deepEqual(how('AGENTS.md'), ['agents', 'start']); assert.deepEqual(how('GEMINI.md'), ['gemini', 'start']);
    assert.deepEqual([how('docs/more.md'), by['docs/more.md'].by], [['claude', 'import'], 'CLAUDE.md']);
    assert.deepEqual([how('docs/deep.md'), by['docs/deep.md'].by], [['claude', 'import'], 'docs/more.md'], 'an @ inside one brought in, relative to that one');
    for (const p of ['not/this.md', 'nor/this.md', '.claude/settings.md', 'node_modules/x/CLAUDE.md', '.claude/rules/out.md', 'types/node']) assert.equal(by[p], undefined, p);
    assert.equal(by['CLAUDE.md'].size, Buffer.byteLength(['# how we work', '@docs/more.md', 'and @~/own/core.md too', '@.env', 'see `@not/this.md` and', '```', '@nor/this.md', '```', '@../above-it.md and @secrets.json', '@types/node is a package, not a file', ''].join('\n')));
    assert.ok(by['CLAUDE.md'].at > 1e12); assert.equal(m.bare, false); assert.equal(m.more, 0); assert.equal(m.root, repo);
  });
  await ok('a file named as one that holds keys, brought in by @, is named and not opened', async () => {
    const by = Object.fromEntries(m.files.map((f) => [f.path, f]));
    for (const p of ['.env', 'secrets.json']) { assert.deepEqual(by[p], { path: p, reads: 'claude', how: 'import', by: 'CLAUDE.md', shut: true }); assert.equal((await go({ cmd: 'workspace.read', cwd: repo, path: p })).ok, false); }
  });
  await ok('what stands outside the folder is named, never opened: above it, in the home folder, and what an @ names out there', async () => {
    const out = Object.fromEntries(m.outside.map((o) => [o.path, o]));
    assert.deepEqual(out['~/work/CLAUDE.md'], { path: '~/work/CLAUDE.md', why: 'above', reads: 'claude' });
    assert.deepEqual(out['~/.claude/CLAUDE.md'], { path: '~/.claude/CLAUDE.md', why: 'home', reads: 'claude' });
    assert.deepEqual(out['~/.claude/rules'], { path: '~/.claude/rules', why: 'home', reads: 'claude', dir: true });
    assert.deepEqual(out['~/.codex/AGENTS.md'], { path: '~/.codex/AGENTS.md', why: 'home', reads: 'codex' });
    assert.deepEqual(out['~/own/core.md'], { path: '~/own/core.md', why: 'import', reads: 'claude', by: 'CLAUDE.md' });
    assert.deepEqual(out['~/work/above-it.md'], { path: '~/work/above-it.md', why: 'import', reads: 'claude', by: 'CLAUDE.md' });
    assert.ok(!JSON.stringify(m).includes(SECRET), 'none of their words came along');
    assert.ok(!m.outside.some((o) => /mine\.md|outside-rule/.test(o.path)), 'a folder outside is not looked into');
    for (const p of ['../CLAUDE.md', join(base, '.claude', 'CLAUDE.md'), '.claude/rules/out.md', '../above-it.md']) assert.equal((await go({ cmd: 'workspace.read', cwd: repo, path: p })).ok, false, p);
    for (const p of ['.claude/CLAUDE.md', '.claude/rules/api/routes.md', 'CLAUDE.local.md']) assert.equal((await go({ cmd: 'workspace.read', cwd: repo, path: p })).ok, true, p);
  });
  await ok('a folder that is no repository, with AGENTS.md alone: found by a walk, and said to be what Claude Code reads', async () => {
    const lone = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-memory-lone-'))), dir = join(lone, 'proj');
    try {
      put(join(dir, 'AGENTS.md'), 'only this\n@notes.md\n'); put(join(dir, 'notes.md'), 'n\n'); put(join(dir, 'sub', 'CLAUDE.local.md'), 'x\n'); put(join(dir, 'sub', '.claude', 'rules', 'r.md'), 'r\n');
      const r = await folderMemory(dir, { home: base, env: {}, list: async () => ['AGENTS.md', 'notes.md', 'sub/CLAUDE.local.md'] });
      assert.equal(r.bare, true);
      assert.deepEqual(r.files.map((f) => [f.path, f.how, f.by || '']).sort(), [['AGENTS.md', 'start', ''], ['notes.md', 'import', 'AGENTS.md'], ['sub/.claude/rules/r.md', 'near', ''], ['sub/CLAUDE.local.md', 'near', '']]);
      const none = await folderMemory(join(dir, 'sub', '.claude'), { home: base, env: {}, list: async () => [] }); assert.deepEqual(none.files, []);
    } finally { rmSync(lone, { recursive: true, force: true }); }
  });
  await ok('a count that is capped', async () => {
    const many = join(base, 'work', 'many'); for (let i = 0; i < 230; i++) put(join(many, 'p' + i, 'CLAUDE.md'), 'x');
    const r = await folderMemory(many, { home: base, env: {}, list: async () => Array.from({ length: 230 }, (_, i) => `p${i}/CLAUDE.md`) });
    assert.equal(r.files.length, 200); assert.equal(r.more, 30);
  });

  // ---- the panel, over what the engine answered ------------------------------------------------------------------------
  installDom();
  globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
  const { createMemory, memoryState, memorySource, MEMORY_ENGINE, MEMORY_KEY } = await import('../src/code/panels.js');
  const { h } = await import('../src/code/dom.js');
  const least = (have, want) => { const a = String(have).split('.').map(Number), b = String(want).split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return true; };
  const settle = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setTimeout(r, 2)); };
  const began = Date.now() + 60000;   // the conversation began after every file here was written…
  utimesSync(join(repo, '.claude', 'CLAUDE.md'), new Date(began + 5000), new Date(began + 5000));   // …but for this one
  function room(session, { version = MEMORY_ENGINE, device = new Map() } = {}) {
    const asked = [], body = h('div'), said = {}, at = { s: session };
    const d = { say: (id, t, n) => Object.assign(said, { t, n }), folderName: (c) => c.split('/').pop(), body: () => body, up: () => true, session: () => at.s, least, version: () => version, ago: () => 'a while ago',
      kept: (k) => device.get(k) ?? null, keep: (k, v) => device.set(k, v), cmd: async (c) => { asked.push(c); return c.cmd === 'session.contextUsage' ? { ok: true } : go(c); } };
    const panel = createMemory(d);
    return { panel, body, asked, said, at, device, open: async () => { panel.show(); await settle(); } };
  }
  const row = (body, path) => [...body.querySelectorAll('.mm-row')].find((r) => r.dataset.path === path);
  const says = (el) => el.querySelector('.mm-state').textContent, mark = (el) => el.querySelector('.mm-mark').textContent;
  const claude = () => ({ sid: 's1', provider: 'claude', cwd: repo, startedAt: began, state: 'idle', ready: true, usage: {} });

  console.log('\nthe panel:');
  await ok('it draws the list: each file, its state as a mark and in words, and what it is going by', async () => {
    const r = room(claude()); await r.open();
    assert.match(r.body.textContent, /by Claude Code’s rules: it has not said yet/);
    assert.deepEqual([mark(row(r.body, 'CLAUDE.md')), says(row(r.body, 'CLAUDE.md'))], ['●', 'read as this conversation began']);
    assert.deepEqual([mark(row(r.body, 'pkg/CLAUDE.md')), says(row(r.body, 'pkg/CLAUDE.md'))], ['◌', 'read when the coder works with files in pkg']);
    assert.match(says(row(r.body, '.claude/rules/api/routes.md')), /files matching src\/api\/\*\*, \*\.sql/);
    assert.deepEqual([mark(row(r.body, 'docs/deep.md')), says(row(r.body, 'docs/deep.md'))], ['●', 'loaded: brought in by docs/more.md']);
    assert.deepEqual([mark(row(r.body, 'AGENTS.md')), says(row(r.body, 'AGENTS.md'))], ['○', 'not loaded: Claude Code reads it only where no CLAUDE.md is']);
    assert.equal(mark(row(r.body, '.env')), '✕'); assert.equal(row(r.body, '.env').disabled, true); assert.match(says(row(r.body, '.env')), /likely to hold a key, so it is not opened here/);
    assert.match(row(r.body, 'CLAUDE.md').getAttribute('aria-label'), /^CLAUDE\.md: read as this conversation began$/);
    const out = [...r.body.querySelectorAll('.mm-row.out')]; assert.ok(out.length >= 5 && out.every((o) => o.tagName !== 'BUTTON'), 'what is outside has no press');
    assert.match(out.find((o) => o.textContent.includes('core.md')).textContent, /named with @ by CLAUDE\.md: Claude Code asks you before it brings it in; not opened here/);
    assert.match(out.find((o) => o.getAttribute('title') === '~/.claude/CLAUDE.md').textContent, /your own, in your home folder: loaded; not opened here/);
    assert.ok(r.asked.every((c) => ['workspace.memory', 'session.contextUsage'].includes(c.cmd)), 'listing opens no file from the page');
    assert.doesNotMatch(r.body.textContent, /directory|workspace/i); assert.equal(r.said.t, 'Memory'); assert.match(r.said.n, /^\d+ loaded$/);
  });
  await ok('one changed since the conversation began is marked, in words too; one not loaded is never called changed', async () => {
    const r = room(claude()); await r.open();
    assert.deepEqual([mark(row(r.body, '.claude/CLAUDE.md')), says(row(r.body, '.claude/CLAUDE.md'))], ['▲', 'read as this conversation began; changed since this conversation began']);
    assert.match(row(r.body, '.claude/CLAUDE.md').getAttribute('aria-label'), /changed since this conversation began$/);
    assert.equal([...r.body.querySelectorAll('.mm-mark')].filter((x) => x.textContent === '▲').length, 1);
  });
  await ok('for the presence\'s hands none is loaded, and it says so', async () => {
    const r = room({ ...claude(), hands: true }); await r.open();
    assert.match(r.body.textContent, /The presence’s hands work without this folder’s memory: none of these is loaded\./);
    for (const p of ['CLAUDE.md', '.claude/CLAUDE.md', 'pkg/CLAUDE.md', 'AGENTS.md']) assert.equal(mark(row(r.body, p)), '○', p);
    assert.equal(r.said.n, '0 loaded'); assert.ok(!r.asked.some((c) => c.cmd === 'session.contextUsage'));
  });
  await ok('Codex, OpenCode and Gemini: which file that tool reads', async () => {
    const c = room({ ...claude(), provider: 'codex' }); await c.open();
    assert.match(c.body.textContent, /Codex reads AGENTS\.md\./);
    assert.deepEqual([mark(row(c.body, 'AGENTS.md')), says(row(c.body, 'AGENTS.md'))], ['●', 'read by Codex as this conversation began']);
    assert.deepEqual([mark(row(c.body, 'CLAUDE.md')), says(row(c.body, 'CLAUDE.md'))], ['○', 'not read by Codex, which reads AGENTS.md']);
    const o = room({ ...claude(), provider: 'deepseek' }); await o.open(); assert.equal(says(row(o.body, 'AGENTS.md')), 'read by OpenCode as this conversation began');
    const g = room({ ...claude(), provider: 'gemini' }); await g.open();
    assert.equal(mark(row(g.body, 'GEMINI.md')), '●'); assert.equal(mark(row(g.body, 'AGENTS.md')), '○'); assert.match(g.body.textContent, /Gemini reads GEMINI\.md\./);
  });
  await ok('where Claude Code itself says what it loaded, its word is taken, and said to be', async () => {
    const s = claude(); s.usage.context = { memory: [{ path: join(repo, 'CLAUDE.md'), type: 'Project' }, { path: join(repo, 'pkg', 'CLAUDE.md'), type: 'Project' }, { path: join(base, '.claude', 'CLAUDE.md'), type: 'User' }, { path: join(base, '.claude', 'projects', 'x', 'memory', 'MEMORY.md'), type: 'AutoMem' }] };
    const r = room(s); await r.open();
    assert.match(r.body.textContent, /as Claude Code itself reports/); assert.ok(!r.asked.some((c) => c.cmd === 'session.contextUsage'));
    assert.deepEqual([mark(row(r.body, 'CLAUDE.md')), says(row(r.body, 'CLAUDE.md'))], ['●', 'loaded']);
    assert.equal(mark(row(r.body, 'pkg/CLAUDE.md')), '●', 'one further down that it has come to');
    assert.deepEqual([mark(row(r.body, 'CLAUDE.local.md')), says(row(r.body, 'CLAUDE.local.md'))], ['○', 'not loaded']);
    assert.match(says(row(r.body, '.claude/rules/api/routes.md')), /^not read yet: read when/);
    const out = [...r.body.querySelectorAll('.mm-row.out')];
    assert.match(out.find((x) => x.getAttribute('title') === '~/.claude/projects/x/memory/MEMORY.md').textContent, /named by Claude Code: loaded; not opened here/);
    assert.match(out.find((x) => x.getAttribute('title') === '~/work/CLAUDE.md').textContent, /above this folder: not loaded/);
    assert.equal(memorySource({ ...s, usage: { context: { memory: [] } } }), memorySource(claude()), 'an empty answer is nothing said');
    const live = room(claude()); await live.open(); assert.equal(live.asked.filter((c) => c.cmd === 'session.contextUsage').length, 1, 'asked once, when it has not said');
    live.panel.draw(); await settle(); assert.equal(live.asked.filter((c) => c.cmd === 'session.contextUsage').length, 1);
  });
  await ok('a press reads it in the panel as plain words; there is a way back, by key too; the one being read is kept for its folder', async () => {
    put(join(repo, 'pkg', 'CLAUDE.md'), '# pkg\n<img src="https://example.com/x.png" onerror="alert(1)">\n[a link](https://example.com)\n<script>boom()</script>\n');
    const device = new Map(), r = room(claude(), { device }); await r.open();
    row(r.body, 'pkg/CLAUDE.md').click(); await settle();
    const pre = r.body.querySelector('.mm-text');
    assert.ok(pre.textContent.includes('<script>boom()</script>'), 'its words, as words');
    assert.equal(r.body.querySelectorAll('img, a, script, iframe, link').length, 0, 'nothing in it is drawn, run or fetched');
    assert.deepEqual(r.asked.at(-1), { cmd: 'workspace.read', cwd: repo, path: 'pkg/CLAUDE.md' }); assert.equal(r.said.t, 'CLAUDE.md');
    assert.match(r.body.querySelector('.mm-of').textContent, /read when the coder works with files in pkg/);
    assert.ok(device.get(MEMORY_KEY).includes('pkg/CLAUDE.md') && !device.get(MEMORY_KEY).includes('# pkg'), 'its name is kept, never its words');
    const again = room(claude(), { device }); await again.open(); assert.ok(again.body.querySelector('.mm-text'), 'kode closed and opened again: still reading it');
    again.body.querySelector('.mm-read').dispatch('keydown', { key: 'Escape', stopPropagation() {} }); await settle();
    assert.ok(row(again.body, 'pkg/CLAUDE.md') && !again.body.querySelector('.mm-text'), 'Escape goes back to the list');
    assert.equal(globalThis.document.activeElement, row(again.body, 'pkg/CLAUDE.md'), 'and to the row it came from');
    assert.ok(!(device.get(MEMORY_KEY) || '').includes('pkg/CLAUDE.md'));
    row(again.body, 'CLAUDE.md').click(); await settle(); again.body.querySelector('.dk-btn').dispatch('click', { stopPropagation() {} }); await settle(); assert.ok(row(again.body, 'CLAUDE.md'), 'the button goes back too');
    row(again.body, 'CLAUDE.md').focus(); again.body.querySelector('.mm-list').dispatch('keydown', { key: 'ArrowDown', target: row(again.body, 'CLAUDE.md'), preventDefault() {} });
    assert.notEqual(globalThis.document.activeElement, row(again.body, 'CLAUDE.md'), 'arrow keys walk the list');
    assert.ok(again.asked.every((c) => /^(workspace\.(memory|read)|session\.contextUsage)$/.test(c.cmd)), 'it only looks');
  });
  await ok('a folder that keeps none says so; no conversation, and an untrusted folder, say what they are', async () => {
    const empty = join(base, 'work', 'empty'); put(join(empty, 'a.txt'), 'x'); assert.ok((await go({ cmd: 'workspace.open', path: empty })).ok);
    const r = room({ ...claude(), cwd: empty }); await r.open(); assert.match(r.body.textContent, /This folder keeps no memory yet\./);
    const none = room(null); await none.open(); assert.equal(none.asked.length, 0); assert.match(none.body.textContent, /folder of the conversation on screen/);
    const no = room({ ...claude(), cwd: join(base, 'own') }); await no.open(); assert.equal(no.body.querySelectorAll('.mm-row').length, 0); assert.ok(no.body.textContent.length > 10);
  });
  await ok('an older engine is asked nothing, and is told to update y3kode', async () => {
    const r = room(claude(), { version: '0.3.72' }); await r.open();
    assert.equal(r.asked.length, 0); assert.match(r.body.textContent, /comes with y3kode 0\.3\.73.*Update y3kode to have it\./);
    r.panel.changed(); r.panel.draw(); await settle(); assert.equal(r.asked.length, 0);
  });
  await ok('the desk has it: a row under Files, shut at first, a glyph, a place in ⌘K, and both lists of commands', async () => {
    const { readFileSync } = await import('node:fs'), src = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
    const cv = src('src/code/code-view.js');
    assert.match(cv, /\['files', 'Files', 'files', 'left', false, [^\]]+\],\n    \['memory', 'Memory', 'memory', 'left', false, /);
    assert.match(cv, /memory: createMemory\(d\)/); assert.match(cv, /files: 'folder', memory: 'file'/); assert.match(cv, /panels\.memory\.draw\(\)/);
    assert.match(src('src/code/render/unimat.js'), /\n  memory: \{ d: '/); assert.match(src('src/code/render/unimat.js'), /\n  memory: \{ \.\.\.SMALL, /);
    const page = await import('../src/code/protocol.js'), eng = await import('../y3k-code/protocol.mjs');
    assert.ok(page.COMMANDS.includes('workspace.memory') && Object.hasOwn(eng.COMMANDS, 'workspace.memory'));
    assert.match(src('y3k-code/adapters/claude.mjs'), /Array\.isArray\(c\.memoryFiles\) \? \{ memory: /);
    const css = src('src/code/desk.css').split('\n').filter((l) => /\.mm-/.test(l)).join('\n'); assert.doesNotMatch(css, /blur|animation|transition/, 'nothing blurs, nothing moves');
    const { apply, createState } = await import('../src/code/state.js'), S = createState();
    apply(S, { type: 'session.started', sid: 'm1', provider: 'claude', cwd: repo, t: 5 });
    apply(S, { type: 'usage.context', sid: 'm1', used: 10, limit: 100, memory: [{ path: '/x/CLAUDE.md', type: 'Project', tokens: 3 }], source: 'context' });
    apply(S, { type: 'usage.context', sid: 'm1', used: 20, limit: 100, source: 'step' });
    assert.deepEqual(S.sessions.get('m1').usage.context.memory, [{ path: '/x/CLAUDE.md', type: 'Project', tokens: 3 }]); assert.equal(S.sessions.get('m1').startedAt, 5);
  });
} finally {
  for (const f of [join(base, 'work', 'CLAUDE.md'), join(base, '.claude', 'CLAUDE.md'), join(base, 'own', 'core.md'), join(base, 'work', 'above-it.md')]) try { chmodSync(f, 0o644); } catch { /* gone */ }
  await engine.shutdown?.(); try { rmSync(base, { recursive: true, force: true, maxRetries: 8, retryDelay: 60 }); } catch { /* the store was still setting something down: the system clears its temporary folder */ }
}
console.log(`\n${passed} passed`);
process.exit(0);
