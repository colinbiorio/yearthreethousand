// ITS SKILLS, PLUGINS AND STYLE (y3k-code/adapters/claude.mjs kit and setStyle; the engine's session.kit and session.style,
// y3kode 0.3.77; src/code/panels.js createKit). Run:  node test/kit.test.mjs
//
//   Listed as Claude Code itself says them, with no path of this computer's. A style is one it listed, kept for the folder
//   by its own writer, and what is in effect is read back. A skill goes into the message box; a plugin's line is laid in
//   the Terminal panel and never run by the page.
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
const { h } = await import('../src/code/dom.js');
const { createKit, kitFind } = await import('../src/code/panels.js');
const { skillsOf, pluginsOf, stylesOf } = await import('../y3k-code/adapters/claude.mjs');

console.log('its skills, plugins and style:');
await ok('what Claude Code says is read strictly', () => {
  assert.equal(skillsOf(null, []), null, 'not said yet is not none');
  assert.deepEqual(skillsOf(['a', 'clay:b', 'c', '__x', 'no good'], [{ name: 'a', description: 'Does a (user)' }, { name: 'clay:b', description: '(clay) Does b' }, { name: 'c', description: 'Does c (project)' }]),
    [{ name: 'a', from: 'yours', what: 'Does a' }, { name: 'clay:b', from: 'clay', what: 'Does b' }, { name: 'c', from: 'this folder', what: 'Does c' }]);
  assert.deepEqual(pluginsOf(null, [{ name: 'q', source: 'q@shop', version: '1' }]), [{ id: 'q@shop', name: 'q', shop: 'shop', version: '1', on: true, here: true }]);
  assert.deepEqual(pluginsOf([{ id: 'a b@c' }, { id: '$(x)@y' }, { id: 'a@b;c' }], []), [], 'nothing a shell would read');
  assert.deepEqual(stylesOf({ available_output_styles: ['default', 'a\nb', ''] }), ['default']); assert.deepEqual(stylesOf(null), []);
});

console.log('\nthe panel:');
const tick = () => new Promise((r) => setTimeout(r, 5));
const kit = () => ({ ok: true, style: 'default', styles: ['default', 'Concise', '<i>Mine'], skills: [{ name: 'tides', from: 'yours', what: 'a <b>table</b>' }, { name: 'clay:cli', from: 'clay', what: 'line' }], plugins: [{ id: 'clay@s', name: 'clay', shop: 's', version: '2', on: true, here: true }, { id: 'tidy@s', name: 'tidy', shop: 's', version: '', on: false, here: false }, { id: 'e@builtin', name: 'easel', shop: 'builtin', on: true }] });
function room(answer = {}) {
  const r = { body: h('div'), asked: [], box: [], line: [], said: [], s: { sid: 's1', provider: 'claude', usage: {} } };
  r.panel = createKit({ body: () => r.body, up: () => true, say() {}, session: () => r.s, version: () => r.v || '1', least: () => r.v !== 'old', toast: (t) => r.said.push(t), begin2: (t) => r.box.push(t), line: (t) => r.line.push(t), cmd: async (c) => { r.asked.push(c); return c.cmd === 'session.kit' ? kit() : answer.style || { ok: true, style: c.style }; } });
  r.press = (t) => r.body.querySelectorAll('button').find((b) => b.textContent.includes(t)).dispatch('click', { stopPropagation() {} }); return r;
}
await ok('a style is worn by a press, and the one in effect is the one lit', async () => {
  const r = room(); r.panel.draw(); await tick(); r.press('Concise'); await tick();
  assert.deepEqual(r.asked.at(-1), { cmd: 'session.style', sid: 's1', style: 'Concise' }); assert.equal(r.body.querySelector('.kt-style.on').textContent, 'Concise'); assert.match(r.body.textContent, /Kept for this folder/); assert.match(r.body.textContent, /<i>Mine/);
  const n = r.asked.length; r.press('Concise'); assert.equal(r.asked.length, n, 'worn already');
  const no = room({ style: { ok: false, style: 'default', error: 'Another of your settings keeps it at default.' } }); no.panel.draw(); await tick(); no.press('Concise'); await tick();
  assert.equal(no.body.querySelector('.kt-style.on').textContent, 'As it is'); assert.match(no.said[0], /Another of your settings/);
});
await ok('a skill goes into the box, and a plugin\'s line to the terminal, run by nobody', async () => {
  const r = room(); r.panel.draw(); await tick(); r.press('/tides'); assert.deepEqual(r.box, ['/tides ']); assert.match(r.body.textContent, /a <b>table<\/b>/);
  const n = r.asked.length; r.press('Turn off'); r.press('Turn on'); assert.deepEqual(r.line, ['claude plugin disable clay@s', 'claude plugin enable tidy@s']); assert.equal(r.asked.length, n); assert.match(r.body.textContent, /Built in: easel/);
  assert.deepEqual(kitFind(kit().skills, 'LINE').map((s) => s.name), ['clay:cli']); assert.deepEqual(kitFind(kit().skills, 'zzz'), []);
  const cv = readFileSync(new URL('../src/code/code-view.js', import.meta.url), 'utf8'); assert.match(cv, /line: \(text\) => \{ deck\.open\('term'\); panels\.term\.put\(text\); \}/);
});
await ok('where it cannot be known, that is said, and nothing is asked', async () => {
  for (const [s, v, re] of [[null, '1', /Open a conversation/], [{ sid: 'x', provider: 'codex' }, '1', /Only Claude Code/], [{ sid: 'x', provider: 'claude' }, 'old', /newer y3kode/]]) { const r = room(); r.s = s; r.v = v; r.panel.draw(); await tick(); assert.match(r.body.textContent, re); assert.equal(r.asked.length, 0); }
});

console.log('\nthe engine:');
const { createStore } = await import('../y3k-code/store.mjs');
const { createEngine, VERSION } = await import('../y3k-code/engine.mjs');
const { fixedConsent } = await import('../y3k-code/consent.mjs');
const engineProto = await import('../y3k-code/protocol.mjs');
const base = mkdtempSync(join(tmpdir(), 'y3k-kit-'));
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
try {
  await engine.handle({ cmd: 'workspace.open', path: repo });
  const st = await engine.handle({ cmd: 'session.start', provider: 'claude', cwd: repo, mode: 'ask' }), ask = () => engine.handle({ cmd: 'session.kit', sid: st.sid });
  await until((e) => e.type === 'provider.status' && e.commands);
  await ok('before its first reply the skills are not known; then they are, and no path goes with them', async () => {
    const a = await ask(); assert.equal(a.ok, true); assert.equal(a.skills, null); assert.deepEqual(a.styles, ['default', 'Concise', 'Mine']); assert.equal(a.style, 'default');
    await engine.handle({ cmd: 'session.send', sid: st.sid, text: 'hello' }); await until((e) => e.type === 'permission.request');
    const b = await ask(); assert.deepEqual(b.skills.map((s) => [s.name, s.from, s.what]), [['tides', 'yours', 'Reads a tide table'], ['clay:cli', 'clay', 'The command line']]);
    assert.deepEqual(b.plugins.map((p) => [p.id, p.on, p.here]), [['clay@clay-plugins', true, true], ['tidy@shop', false, false], ['cc-plugin-easel@builtin', true, false]]); assert.ok(!JSON.stringify(b).includes('/private'));
  });
  await ok('a style it listed is set by its own writer, for the folder, and read back; another is never sent', async () => {
    assert.deepEqual(await engine.handle({ cmd: 'session.style', sid: st.sid, style: 'Mine' }), { ok: true, style: 'Mine' }); assert.equal((await ask()).style, 'Mine');
    assert.equal((await engine.handle({ cmd: 'session.style', sid: st.sid, style: 'Nope' })).ok, false);
    assert.deepEqual(logged().filter((l) => l.kind === 'settings').map((l) => [l.source, l.settings]), [['localSettings', { outputStyle: 'Mine' }]]);
  });
} finally { await engine.stop?.(); rmSync(base, { recursive: true, force: true, maxRetries: 10, retryDelay: 60 }); }
console.log(`\n${passed} passed`); process.exit(0);
