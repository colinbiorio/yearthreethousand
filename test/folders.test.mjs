// MORE THAN ONE FOLDER IN A CONVERSATION (the engine's session.folders, y3kode 0.3.82; the Files panel, src/code/panels.js).
// Run:  node test/folders.test.mjs
//
//   A folder is opened to one conversation only if it was trusted on the computer; the coder is told once, in its next line;
//   it is still open when the conversation is picked up again; and a Claude Code that does not take it is not said to have.
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const base = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-folders-')));
const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));
try {
  console.log('\nthe engine:');
  const { createStore } = await import('../y3k-code/store.mjs'), { createEngine } = await import('../y3k-code/engine.mjs'), { fixedConsent } = await import('../y3k-code/consent.mjs');
  const dir = (n) => { const d = join(base, n); mkdirSync(join(d, 'src'), { recursive: true }); writeFileSync(join(d, 'hello.txt'), 'hello\n'); return d; };
  const [shop, api, notes] = ['shop', 'api', 'notes'].map(dir), log = join(base, 'log');
  const store = createStore(join(base, 'config')); store.setConfig({ signIn: true });
  const make = (env = {}) => { const e = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_GATE: join(base, 'never'), CLAUDE_CONFIG_DIR: join(base, 'claude'), ...env }, bins: { claude: join(ROOT, 'test', 'fakes', 'claude.mjs') } }); e.seen = []; e.subscribe((x) => e.seen.push(x)); return e; };
  const lines = () => readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const flagged = () => lines().filter((l) => l.kind === 'flag-permissions').map((l) => l.permissions.additionalDirectories);
  const said = () => lines().filter((l) => l.kind === 'in' && l.msg?.type === 'user').map((l) => JSON.stringify(l.msg.message.content));
  const one = make(); let sid;
  try {
    for (const f of [shop, api]) await one.handle({ cmd: 'workspace.open', path: f });
    sid = (await one.handle({ cmd: 'session.start', provider: 'claude', cwd: shop, mode: 'ask' })).sid;
    const set = (path, open = true) => one.handle({ cmd: 'session.folders', sid, path, open });
    await ok('one that was trusted opens; one that was not, or that it has already, does not', async () => {
      assert.deepEqual((await set(api)).folders, [api]); assert.deepEqual(flagged().at(-1), [api]);
      assert.equal((await set(notes)).ok, false); assert.equal((await set(shop)).ok, false); assert.equal((await set(join(shop, 'src'))).ok, false);
      assert.deepEqual(flagged(), [[api]], 'nothing more was asked of Claude Code');
      assert.deepEqual(one.seen.filter((e) => e.type === 'session.folders').map((e) => e.folders), [[api]]);
    });
    await ok('the coder is told once, with the next line, and the page shows only what was typed', async () => {
      await one.handle({ cmd: 'session.send', sid, text: 'look at both' }); for (let i = 0; i < 100 && !said().length; i++) await tick();
      assert.match(said()[0], new RegExp(`opened these folders to you for this conversation: ${api}`));
      assert.equal(one.seen.find((e) => e.type === 'message.user').text, 'look at both');
      await one.handle({ cmd: 'session.interrupt', sid }); await tick(200);
      await one.handle({ cmd: 'session.send', sid, text: 'and again' }); for (let i = 0; i < 100 && said().length < 2; i++) await tick();
      assert.doesNotMatch(said()[1], /opened these folders/);
    });
  } finally { await one.stop?.(); }
  const two = make();
  try {
    await ok('picked up again it has them still; closed, none is left', async () => {
      const { projectDirName } = await import('../y3k-code/adapters/claude.mjs'), id = one.seen.find((e) => e.type === 'session.ready' && e.providerSessionId).providerSessionId, kept = join(base, 'claude', 'projects', projectDirName(shop));
      mkdirSync(kept, { recursive: true }); writeFileSync(join(kept, `${id}.jsonl`), '{"type":"user"}\n');   // (Claude Code's own record of it, which the stand-in does not write)
      const r = await two.handle({ cmd: 'session.resume', provider: 'claude', cwd: shop, sid, providerSessionId: id }); assert.equal(r.ok, true, r.error);
      for (let i = 0; i < 100 && !two.seen.some((e) => e.type === 'session.folders'); i++) await tick();
      assert.deepEqual(two.seen.find((e) => e.type === 'session.folders').folders, [api]);
      assert.deepEqual((await two.handle({ cmd: 'session.folders', sid: r.sid, path: api, open: false })).folders, []); assert.deepEqual(flagged().at(-1), []);
    });
  } finally { await two.stop?.(); }
  const old = make({ FAKE_CLAUDE_ONE_FOLDER: '1' });
  try {
    await ok('a Claude Code that does not take it: said, and not shown as open', async () => {
      const r = await old.handle({ cmd: 'session.start', provider: 'claude', cwd: shop });
      const x = await old.handle({ cmd: 'session.folders', sid: r.sid, path: api, open: true }); assert.equal(x.ok, false); assert.match(x.error, /claude update/);
      assert.ok(!old.seen.some((e) => e.type === 'session.folders'));
    });
  } finally { await old.stop?.(); }

  console.log('\nthe panel:');
  const { h } = await import('../src/code/dom.js'), { createFiles } = await import('../src/code/panels.js');
  await ok('a chip for each folder; another is opened from here, looked in, named in full, and closed', async () => {
    const body = h('div'), asked = [], told = [], named = [], s = { sid: 's', provider: 'claude', cwd: '/w/shop' }; let v = '9.9.9';
    const p = createFiles({ up: () => true, body: () => body, say() {}, session: () => s, version: () => v, least: (a, b) => a >= b, toast: (t) => told.push(t), folderName: (f) => f.split('/').pop(), mention: (f) => named.push(f),
      recent: () => [{ path: '/w/shop', name: 'shop' }, { path: '/w/api', name: 'api' }], modeWord: () => 'ask before every change',
      cmd: async (m) => { asked.push(m); return m.cmd === 'workspace.tree' ? { ok: true, entries: [{ name: `in-${m.cwd.split('/').pop()}.js` }] } : m.cmd === 'workspace.read' ? { ok: true, text: 'x\n' } : m.cmd === 'workspace.open' ? { ok: true, path: m.path } : m.cmd === 'session.folders' ? { ok: true, folders: m.open ? [m.path] : [] } : { ok: false, error: 'no' }; } });
    const press = async (re) => { const b = body.querySelectorAll('button').find((x) => re.test(x.textContent) || re.test(x.getAttribute('title') || '')); assert.ok(b, String(re)); b.dispatch('click', { stopPropagation() {} }); await tick(); };
    p.show(); await tick(); assert.match(body.textContent, /shop\+ folder.*in-shop\.js/);
    await press(/^\+ folder/); assert.match(body.textContent, /by the same rule: ask before every change/);
    await press(/^api$/); assert.deepEqual(s.folders, ['/w/api']); assert.match(body.textContent, /in-api\.js/); assert.doesNotMatch(body.textContent, /by the same rule/);
    await press(/^in-api/); await press(/^mention/); assert.deepEqual(named, ['/w/api/in-api.js']);
    await press(/Back to the folder/); await press(/^shop$/); await press(/^in-shop/); await press(/^mention/); assert.equal(named[1], 'in-shop.js');
    await press(/Back to the folder/); await press(/Close api to this/); assert.deepEqual(s.folders, []); assert.match(told[0], /still knows/); assert.doesNotMatch(body.textContent, /api/);
    v = '0.3.81'; s.sid = 't'; p.draw(); await tick(); assert.doesNotMatch(body.textContent, /\+ folder/, 'an older y3kode offers none');
  });
} finally { rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
