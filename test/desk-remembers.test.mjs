// WHAT KODE'S DESK REMEMBERS ON THE DEVICE (src/code/panels.js). Run:  node test/desk-remembers.test.mjs
//
//   Each folder keeps its own open folders and the file being read; kode closed and opened again, they are there.
//   What is kept is read with care, is bounded, and holds names only, never what is in a file.
//   A remembered file that is gone opens the folder, quietly, and is let go.
//   The lines that finished come back after a reload, with their answers' ends; up-arrow walks them.
//   A line whose command looks as if it holds a password or a key is not written at all; one whose answer does keeps
//   only its command, and says so. (The made-up keys here are assembled as the test runs, and are no one's.)
import assert from 'node:assert';
import { installDom } from './fakes/mini-dom.mjs';

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
installDom();
globalThis.window ||= { innerWidth: 1200, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }) };
const { createFiles, readPlaces, keepPlace, FILES_KEY, createTerm, keepLines, readLines, TERM_KEY } = await import('../src/code/panels.js');
const { h } = await import('../src/code/dom.js');
const tick = () => new Promise((r) => setTimeout(r, 0));

// A folder of two projects, as the engine would answer for it.
const TREES = {
  '/p/one': { '': [{ name: 'src', dir: true }, { name: 'README.md' }], src: [{ name: 'lib', dir: true }, { name: 'a.js' }], 'src/lib': [{ name: 'b.js' }] },
  '/p/two': { '': [{ name: 'notes.txt' }] },
};
// One room of kode: a fresh panel over the same device (`device` is what localStorage would hold).
function room(device, cwd) {
  const asked = [], body = h('div'), at = { cwd };
  const d = {
    say() {}, folderName: (c) => c.split('/').pop(), body: () => body, up: () => true, session: () => (at.cwd ? { cwd: at.cwd } : null),
    least: () => true, version: () => '0.3.72', mention() {},
    kept: (k) => device.get(k) ?? null, keep: (k, v) => device.set(k, v),
    cmd: async (c) => {
      asked.push(c);
      const t = TREES[c.cwd] || {};
      if (c.cmd === 'workspace.tree') return t[c.path || ''] ? { ok: true, entries: t[c.path || ''] } : { ok: false, error: 'That is not a folder in this folder.' };
      if (c.cmd === 'workspace.read') return /\.(js|md|txt)$/.test(c.path) && (t[c.path.split('/').slice(0, -1).join('/')] || []).some((e) => c.path.endsWith(e.name)) ? { ok: true, text: 'the words of ' + c.path + '\n' } : { ok: false, error: 'That is not a file in this folder.' };
      return { ok: false };
    },
  };
  const files = createFiles(d);
  return { files, body, asked, at, open: async () => { files.show(); for (let i = 0; i < 6; i++) await tick(); } };
}
const rows = (body) => [...body.querySelectorAll('.fl-row')];
const row = (body, path) => rows(body).find((r) => r.dataset.path === path);
const settle = async () => { for (let i = 0; i < 6; i++) await tick(); };

console.log('the files panel remembers:');

await ok('folders opened, then kode closed and opened again: they are open, and only in their own project', async () => {
  const device = new Map();
  const a = room(device, '/p/one'); await a.open();
  row(a.body, 'src').click(); await settle();
  row(a.body, 'src/lib').click(); await settle();
  assert.ok(row(a.body, 'src/lib/b.js'), 'the folder opened, here');
  const b = room(device, '/p/one'); await b.open();
  assert.strictEqual(row(b.body, 'src').getAttribute('aria-expanded'), 'true');
  assert.ok(row(b.body, 'src/lib/b.js'), 'and the folder inside it, after kode was closed');
  const c = room(device, '/p/two'); await c.open();
  assert.ok(row(c.body, 'notes.txt') && !row(c.body, 'src'), "another project's panel is its own");
  row(b.body, 'src').click(); await settle();
  const e = room(device, '/p/one'); await e.open();
  assert.strictEqual(row(e.body, 'src').getAttribute('aria-expanded'), 'false', 'a folder shut stays shut');
});

await ok('the file being read is open again when kode comes back, and the folder after Back', async () => {
  const device = new Map();
  const a = room(device, '/p/one'); await a.open();
  row(a.body, 'src').click(); await settle();
  row(a.body, 'src/a.js').click(); await settle();
  assert.match(a.body.textContent, /the words of src\/a\.js/);
  const b = room(device, '/p/one'); await b.open();
  assert.match(b.body.textContent, /the words of src\/a\.js/, 'the same file, read again');
  b.body.querySelector('.dk-btn').dispatch('click', { stopPropagation() {}, preventDefault() {} }); await settle();   // Back to the folder
  const c = room(device, '/p/one'); await c.open();
  assert.ok(!/the words of/.test(c.body.textContent) && row(c.body, 'src/a.js'), 'Back is remembered too: the folder, its folder still open');
});

await ok('a remembered file that is gone opens the folder, without a word against it, and is let go', async () => {
  const device = new Map([[FILES_KEY, JSON.stringify({ v: 1, f: { '/p/one': { o: ['src'], r: 'src/gone.js' } } })]]);
  const a = room(device, '/p/one'); await a.open();
  assert.ok(row(a.body, 'src/a.js'), 'the folder, with its open folder');
  assert.ok(!/not a file/.test(a.body.textContent), 'no complaint');
  assert.strictEqual(readPlaces(device.get(FILES_KEY)).get('/p/one').reading, null);
});

await ok('what is kept is read with care: anything else is nothing kept, and the panel opens as new', async () => {
  for (const bad of [null, '', 'not json', '[]', '{"v":2,"f":{}}', '{"v":1,"f":[]}', '{"v":1,"f":{"/p/one":"x"}}', '{"v":1,"f":{"/p/one":{"o":"src","r":7}}}']) {
    const m = readPlaces(bad);
    assert.ok(m.size === 0 || (m.get('/p/one').open.length === 0 && m.get('/p/one').reading === null), String(bad));
    const device = new Map([[FILES_KEY, bad]]);
    const a = room(device, '/p/one'); await a.open();
    assert.ok(row(a.body, 'src') && row(a.body, 'src').getAttribute('aria-expanded') === 'false', 'opens as new: ' + bad);
  }
  assert.deepStrictEqual([...readPlaces('{"v":1,"f":{"/x":{"o":["a", 3, "", "b"]}}}').get('/x').open], ['a', 'b']);
});

await ok('bounded: the forty projects last looked in, two hundred open folders each, names only', () => {
  const places = new Map();
  let text = '';
  for (let i = 0; i < 50; i++) text = keepPlace(places, '/p/' + i, ['src'], 'a.js');
  const back = readPlaces(text);
  assert.strictEqual(back.size, 40);
  assert.ok(!back.has('/p/0') && back.has('/p/49') && back.has('/p/10'), 'the oldest are the ones let go');
  const many = readPlaces(keepPlace(new Map(), '/q', Array.from({ length: 500 }, (_, i) => 'd' + i), null));
  assert.strictEqual(many.get('/q').open.length, 200);
  assert.deepStrictEqual(Object.keys(JSON.parse(text).f['/p/49']).sort(), ['o', 'r'], 'only names: the open folders and the file');
  assert.ok(!keepPlace(new Map(), '/z', [], null).includes('/z'), 'a project with nothing open is not written down');
});

await ok('with no storage on the device (a private window) the panel works, and remembers for as long as the room', async () => {
  const device = { get() { throw new Error('no storage'); }, set() { throw new Error('no storage'); } };
  const safe = { get: (k) => { try { return device.get(k); } catch { return null; } }, set: (k, v) => { try { device.set(k, v); } catch { /* private mode */ } } };
  const a = room(safe, '/p/one'); await a.open();
  row(a.body, 'src').click(); await settle();
  a.at.cwd = '/p/two'; a.files.draw(); await settle();
  a.at.cwd = '/p/one'; a.files.draw(); await settle();
  assert.ok(row(a.body, 'src/a.js'), 'back in the first project, its folder still open');
});

console.log('the terminal remembers:');
const FAKE_KEY = ['sk', 'ant', 'FAKEfakeFAKEfakeFAKEfake00'].join('-');   // no one's: the shape hide.js knows
const FAKE_PASS = ['not', 'Real', '42', '!x'].join('');
function term(device, cwd = '/p/one') {
  const body = h('div'), ran = [];
  const answers = { 'git status': 'On branch main\nnothing to commit', 'cat .env.local': 'API_KEY=' + FAKE_KEY, 'npm test': 'x'.repeat(5000) + '\n12 passed' };
  const d = {
    say() {}, folderName: (c) => c.split('/').pop(), body: () => body, up: () => true, session: () => ({ cwd }), toast() {}, toCoder() {},
    kept: (k) => device.get(k) ?? null, keep: (k, v) => device.set(k, v),
    cmd: async (c) => { ran.push(c.command); return { ok: true, output: answers[c.command] ?? '', code: 0, ms: 120 }; },
  };
  const t = createTerm(d); t.show();
  return { t, body, ran, input: body.querySelector('.tm-in') };
}
const said = (body) => [...body.querySelectorAll('.tm-one')].map((x) => x.textContent);

await ok('the lines run, and their answers, are there after a reload; up-arrow walks them', async () => {
  const device = new Map();
  const a = term(device);
  await a.t.run('git status'); await a.t.run('ls');
  const b = term(device);
  const back = said(b.body);
  assert.strictEqual(back.length, 2);
  assert.match(back[0], /git status/); assert.match(back[0], /nothing to commit/);
  const keys = []; b.input.dispatch('keydown', { key: 'ArrowUp', preventDefault() {} }); keys.push(b.input.value);
  b.input.dispatch('keydown', { key: 'ArrowUp', preventDefault() {} }); keys.push(b.input.value);
  assert.deepStrictEqual(keys, ['ls', 'git status']);
});

await ok('a line that looks as if it holds a password or a key is never written down', async () => {
  const device = new Map();
  const a = term(device);
  await a.t.run('export API_KEY=' + FAKE_KEY);
  await a.t.run('mysql -u me --password=' + FAKE_PASS);
  await a.t.run(FAKE_PASS);
  await a.t.run('git status');
  assert.strictEqual(said(a.body).length, 4, 'all four are on screen while the room is open');
  const text = device.get(TERM_KEY);
  assert.ok(!text.includes(FAKE_KEY) && !text.includes(FAKE_PASS), 'neither is on the device');
  assert.deepStrictEqual(readLines(text).map((l) => l.command), ['git status']);
  assert.strictEqual(said(term(device).body).length, 1, 'after a reload, only the line with nothing in it');
});

await ok('a line whose answer holds a key keeps its command and not its answer, and says so', async () => {
  const device = new Map();
  await term(device).t.run('cat .env.local');
  const text = device.get(TERM_KEY);
  assert.ok(!text.includes(FAKE_KEY));
  const back = said(term(device).body)[0];
  assert.match(back, /cat \.env\.local/);
  assert.match(back, /Its answer was not kept: it looked as if it held a password or a key\./);
});

await ok("a long answer keeps its end; sixty lines at most; 'clear' clears what is kept too", async () => {
  const device = new Map();
  const a = term(device);
  await a.t.run('npm test');
  const one = readLines(device.get(TERM_KEY))[0];
  assert.ok(one.cut && one.output.length === 2000 && one.output.endsWith('12 passed'), 'the end, where it says how it went');
  assert.match(said(term(device).body)[0], /Only the end of its answer was kept\./);
  for (let i = 0; i < 70; i++) await a.t.run('echo ' + i);
  const kept = readLines(device.get(TERM_KEY));
  assert.strictEqual(kept.length, 60); assert.strictEqual(kept.at(-1).command, 'echo 69');
  await a.t.run('clear');
  assert.deepStrictEqual(readLines(device.get(TERM_KEY)), []);
  assert.strictEqual(said(term(device).body).length, 0);
});

await ok('what is kept is read with care, and looked at again for keys', () => {
  for (const bad of [null, '', 'nope', '{}', '[1,"x",{"command":""},{"command":"ls"}]']) assert.deepStrictEqual(readLines(bad), [], String(bad));
  const old = JSON.stringify([{ cwd: '/p', command: 'ls', output: 'a' }, { cwd: '/p', command: 'echo ' + FAKE_KEY, output: '' }, { cwd: '/p', command: 'cat x', output: 'token: ' + FAKE_KEY }]);
  assert.deepStrictEqual(readLines(old).map((l) => l.command), ['ls'], 'written by hand or by an older page: a key in it is not shown back');
  assert.strictEqual(keepLines([{ cwd: '/p', command: 'sleep 9', busy: true }]), '[]', 'a line still running is not written');
});

console.log(`\n${passed} passed`);
process.exit(0);
