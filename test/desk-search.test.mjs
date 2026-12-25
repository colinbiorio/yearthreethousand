// WORDS INSIDE FILES, FROM ⌘K (y3k-code/threads.mjs searchText, 'workspace.search'; src/code/finder.js "In files").
// Run:  node test/desk-search.test.mjs
//
// The one key finds what is written in a trusted folder's files.
//   It finds a word, in any case, with its path and line; what git would not add is not looked in.
//   Never from a file the engine keeps private: .env, a key, a folder named as one, .git, a link (out of the folder or
//   inside it), a dot-folder, a dependency tree, a binary file. They are not opened.
//   A password in an ordinary file is dots, and cannot be found by its own letters.
//   Bounded: a long line is cut, a long file is looked in as far as the panel shows it, sixty hits and four of a file,
//   a time, and a newer question from the same page ends the older one.
//   What is asked is only text: a leading "-" is no option, a pattern is no pattern.
//   Only in a folder the person trusts; the audit never holds the words.
//   The page: a group "In files" under the names, three letters or more, never an older answer, never an older engine.
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { searchText, isPrivate, READ_MAX, SEARCH_HITS, SEARCH_PER_FILE, SEARCH_LINE, SEARCH_MS } from '../y3k-code/threads.mjs';
import { createStore } from '../y3k-code/store.mjs';
import { createEngine } from '../y3k-code/engine.mjs';
import { fixedConsent } from '../y3k-code/consent.mjs';
import { validateCommand, COMMANDS } from '../y3k-code/protocol.mjs';
import { installDom } from './fakes/mini-dom.mjs';

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ✓ ' + name); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const base = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-search-')));
const repo = join(base, 'repo'), plain = join(base, 'plain'), put = (root, f, text) => { mkdirSync(join(root, f, '..'), { recursive: true }); writeFileSync(join(root, f), text); };
const sh = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'pipe', env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' } }).toString();
const W = 'marigold';   // the word looked for: it is written in every file below, the private ones too
const KEY = 'ghp_' + 'Zx9'.repeat(12);   // (the shape of a key, made here)

put(repo, 'README.md', `# hello\n\nA ${W} grows here.\n`);
put(repo, 'src/a.js', `export const a = 1;\n    // the Marigold field\nexport const b = '${W.toUpperCase()}';\n`);
put(repo, 'src/deep/b.txt', `one\ntwo\n${W} three\n`);
put(repo, '.env', `FLOWER=${W}\n`); put(repo, '.env.local', `${W}\n`); put(repo, '.env.example', `FLOWER=${W}\n`);
put(repo, 'id_ed25519', `${W}\n`); put(repo, 'certs/site.pem', `${W}\n`); put(repo, 'conf/secrets.json', `{"f":"${W}"}\n`); put(repo, 'credentials/note.txt', `${W}\n`);
put(repo, '.github/flow.yml', `name: ${W}\n`); put(repo, 'vendor/lib.js', `// ${W}\n`); put(repo, 'node_modules/x/i.js', `// ${W}\n`);
put(repo, 'pic.bin', Buffer.concat([Buffer.from([1, 0, 2]), Buffer.from(W)]));
put(repo, 'ignored.log', `${W}\n`); put(repo, '.gitignore', 'ignored.log\nnode_modules\n');
put(base, 'outside.txt', `${W} outside\n`); put(base, 'outdir/in.txt', `${W} outside too\n`);
symlinkSync(join(base, 'outside.txt'), join(repo, 'way-out.txt')); symlinkSync(join(base, 'outdir'), join(repo, 'way-dir')); symlinkSync(join(repo, 'src', 'a.js'), join(repo, 'alias.js')); symlinkSync(join(repo, 'src'), join(repo, 'src-too'));
put(repo, 'conf.txt', `token = "${KEY}"\nflower ${W}\n`);
put(repo, 'min.js', 'x'.repeat(300000) + W + 'y'.repeat(300000) + '\n');
put(repo, 'long.txt', 'line\n'.repeat(Math.ceil(READ_MAX / 5) + 10) + 'peony at the far end\n');
put(repo, 'odd.txt', 'run it with --untracked -e here\nand a.c (x|y) [z]* \\d+\n');
sh(repo, 'init', '-q', '-b', 'main'); sh(repo, 'config', 'user.email', 'wren@example.com'); sh(repo, 'config', 'user.name', 'Wren'); sh(repo, 'add', '-A'); sh(repo, 'commit', '-qm', 'one');
put(repo, '.git/description', `${W} in git's own folder\n`);
put(repo, 'new.txt', `not added yet: ${W}\n`);
// a folder that is no repository
put(plain, 'notes/a.md', `the ${W}\n`); put(plain, '.hidden/a.md', `${W}\n`); put(plain, 'node_modules/p/a.js', `${W}\n`); put(plain, 'key.pem', `${W}\n`); put(plain, '.env', `${W}\n`);

console.log('words inside files:');
let n = 0; const fresh = () => ({ who: 'test-' + (n += 1) });
const paths = (r) => [...new Set(r.hits.map((h) => h.path))].sort();
try {
  await ok('a word is found, in any case, with its path, its line and the line itself', async () => {
    const r = await searchText(repo, W, fresh());
    assert.equal(r.more, false);
    assert.deepEqual(r.hits.filter((h) => h.path === 'src/a.js'), [{ path: 'src/a.js', line: 2, text: '// the Marigold field' }, { path: 'src/a.js', line: 3, text: "export const b = 'MARIGOLD';" }]);
    assert.deepEqual(r.hits.find((h) => h.path === 'src/deep/b.txt'), { path: 'src/deep/b.txt', line: 3, text: W + ' three' });
    assert.ok(paths(r).includes('new.txt'), 'a file not added yet is looked in');
    assert.ok(paths(r).includes('.env.example'), 'an example of a .env is no secret');
    assert.deepEqual((await searchText(repo, 'MARIGOLD FIELD', fresh())).hits.map((h) => h.path + ':' + h.line), ['src/a.js:2']);
    assert.deepEqual((await searchText(repo, 'no such words anywhere', fresh())), { hits: [], more: false });
  });
  await ok('no hit from .env, a key, a folder named as one, .git, a link, a dot-folder, a dependency tree, a binary or an ignored file', async () => {
    const r = await searchText(repo, W, fresh());
    assert.deepEqual(paths(r), ['.env.example', 'README.md', 'conf.txt', 'min.js', 'new.txt', 'src/a.js', 'src/deep/b.txt']);
    for (const h of r.hits) assert.ok(!h.path.split('/').some((s) => isPrivate(s) || s === '.git'), h.path);
    assert.doesNotMatch(JSON.stringify(r), /outside/);
  });
  await ok('they are not opened: a listing that names them is still not believed', async () => {
    const named = ['.env', '.env.local', 'id_ed25519', 'certs/site.pem', 'conf/secrets.json', 'credentials/note.txt', '.git/description', '.git/config', 'way-out.txt', 'way-dir/in.txt', 'alias.js', 'src-too/a.js', '.github/flow.yml', 'vendor/lib.js', 'node_modules/x/i.js', 'pic.bin', '../outside.txt', join(base, 'outside.txt'), 'src/../../outside.txt', 'src/../.env', 'src//a.js', '', 'src/', 'src\\a.js'];
    const r = await searchText(repo, W, { ...fresh(), list: async () => named });
    assert.deepEqual(r, { hits: [], more: false });
    assert.equal((await searchText(repo, W, { ...fresh(), list: async () => [...named, 'src/a.js'] })).hits.length, 2);
  });
  await ok('a folder that is no repository: the same, by a walk', async () => {
    assert.deepEqual((await searchText(plain, W, fresh())).hits, [{ path: 'notes/a.md', line: 1, text: 'the ' + W }]);
  });
  await ok('a password in an ordinary file is dots, and is not found by its own letters', async () => {
    const r = await searchText(repo, 'token', fresh());
    assert.deepEqual(r.hits.filter((h) => h.path === 'conf.txt'), [{ path: 'conf.txt', line: 1, text: 'token = "••••••••"' }]);
    assert.deepEqual((await searchText(repo, KEY.slice(0, 12), fresh())).hits, []);
    assert.deepEqual((await searchText(repo, 'Zx9Zx9', fresh())).hits, []);
  });
  await ok('a long line is cut about the word; a long file is looked in as far as the panel shows it', async () => {
    const h = (await searchText(repo, W, fresh())).hits.find((x) => x.path === 'min.js');
    assert.equal(h.line, 1); assert.ok(h.text.includes(W)); assert.ok(h.text.length <= SEARCH_LINE + 2, String(h.text.length));
    assert.ok(h.text.startsWith('…') && h.text.endsWith('…'));
    assert.ok(statSync(join(repo, 'long.txt')).size > READ_MAX);
    assert.deepEqual((await searchText(repo, 'peony at the far end', fresh())).hits, []);
  });
  await ok('the bounds: sixty hits, four of one file, and "more" said', async () => {
    const many = join(base, 'many');
    for (let i = 0; i < 90; i++) put(many, `f${String(i).padStart(2, '0')}.txt`, `${W}\n`);
    put(many, 'a-lot.txt', `${W}\n`.repeat(50));
    const r = await searchText(many, W, fresh());
    assert.equal(r.hits.length, SEARCH_HITS); assert.equal(SEARCH_HITS, 60); assert.equal(r.more, true);
    assert.equal(r.hits.filter((h) => h.path === 'a-lot.txt').length, SEARCH_PER_FILE);
    assert.equal((await searchText(many, W, { ...fresh(), most: 5 })).hits.length, 5);
    assert.ok(JSON.stringify(r).length < SEARCH_HITS * (SEARCH_LINE * 3 + 4200), 'an answer has a size it cannot pass');
  });
  await ok('the time: what was found by then, with "more"; a listing that never comes is not waited for', async () => {
    assert.ok(SEARCH_MS <= 1500);
    let t = Date.now();
    assert.deepEqual(await searchText(repo, W, { ...fresh(), ms: 0 }), { hits: [], more: true });
    assert.deepEqual(await searchText(repo, W, { ...fresh(), ms: 120, list: () => new Promise(() => {}) }), { hits: [], more: true });
    assert.ok(Date.now() - t < 1500, 'answered in its time');
    t = Date.now();
    const slow = await searchText(repo, W, { ...fresh(), ms: 150, list: async () => { await wait(60); return Array.from({ length: 4000 }, () => 'src/a.js'); } });
    assert.equal(slow.more, true); assert.ok(Date.now() - t < 1400, 'ended by its time, not by its files: ' + (Date.now() - t));
  });
  await ok('a newer question from the same page ends the older one; another page\'s does not', async () => {
    const lots = async () => { await wait(40); return Array.from({ length: 3000 }, () => 'src/a.js'); };
    const older = searchText(repo, W, { who: 'page-1', list: lots, most: 1e9 });
    const other = searchText(repo, W, { who: 'page-2', list: async () => ['src/a.js'] });
    await wait(60);
    const newer = await searchText(repo, 'hello', { who: 'page-1' });
    const was = await older;
    assert.equal(was.more, true); assert.ok(was.hits.length < 6000, 'it stopped where it was');
    assert.deepEqual(newer.hits.map((h) => h.path), ['README.md']);
    assert.equal((await other).hits.length, 2);
  });
  await ok('what is asked is only text: a leading "-", a pattern, a path; too short or with a line break is nothing', async () => {
    assert.deepEqual((await searchText(repo, '--untracked', fresh())).hits, [{ path: 'odd.txt', line: 1, text: 'run it with --untracked -e here' }]);
    assert.deepEqual((await searchText(repo, '-e here', fresh())).hits.map((h) => h.path), ['odd.txt']);
    assert.deepEqual((await searchText(repo, '(x|y) [z]* \\d+', fresh())).hits.map((h) => h.line), [2]);
    for (const q of ['.*', 'a.c$', '^and', '../outside.txt', '-- .env', 'mari.old']) assert.deepEqual((await searchText(repo, q, fresh())).hits.filter((h) => h.path !== 'test'), [], q);
    for (const q of ['', '  ', 'ma', ' ma ', 'hello\nworld', 'a\0bc', null, undefined]) assert.deepEqual(await searchText(repo, q, fresh()), { hits: [], more: false }, JSON.stringify(q));
  });

  const store = createStore(join(base, 'config')); store.setConfig({ signIn: true });
  const engine = createEngine({ store, consent: fixedConsent(true), env: { ...process.env, HOME: base }, openUrl: async () => ({ ok: true }) });
  await ok('the command: a trusted folder only, and the audit never holds the words', async () => {
    const no = await engine.handle({ cmd: 'workspace.search', cwd: repo, q: W });
    assert.equal(no.ok, false); assert.equal(no.hits, undefined); assert.doesNotMatch(JSON.stringify(no), new RegExp(W));
    assert.ok((await engine.handle({ cmd: 'workspace.open', path: repo })).ok);
    const r = await engine.handle({ cmd: 'workspace.search', cwd: repo, q: W, id: 'q7' });
    assert.equal(r.ok, true, r.error); assert.equal(r.id, 'q7'); assert.equal(r.more, false);
    assert.deepEqual(paths(r), ['.env.example', 'README.md', 'conf.txt', 'min.js', 'new.txt', 'src/a.js', 'src/deep/b.txt']);
    assert.deepEqual(Object.keys(r.hits[0]).sort(), ['line', 'path', 'text']);
    for (const cwd of [plain, base, join(repo, '..', 'plain'), '/', join(repo, '.git')]) assert.equal((await engine.handle({ cmd: 'workspace.search', cwd, q: W })).ok, false, cwd);
    assert.equal((await engine.handle({ cmd: 'workspace.search', cwd: repo, q: '--help' })).hits.length, 0);
    // its shape: both said, both strings, the words no longer than any question's
    assert.deepEqual(COMMANDS['workspace.search'], { cwd: { type: 'string', max: 4096, required: true }, q: { type: 'string', max: 200, required: true } });
    for (const bad of [{ cwd: repo }, { q: W }, { cwd: repo, q: 'x'.repeat(201) }, { cwd: repo, q: ['a'] }, { cwd: repo, q: W, glob: '*' }]) assert.equal((await engine.handle({ cmd: 'workspace.search', ...bad })).ok, false, JSON.stringify(bad).slice(0, 60));
    assert.equal(validateCommand({ cmd: 'workspace.search', cwd: repo, q: W }).ok, true);
    const said = 'quince-and-medlar';
    await engine.handle({ cmd: 'workspace.search', cwd: repo, q: said });
    const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(join(d, e.name)) : [join(d, e.name)]));
    const kept = all(join(base, 'config')).map((f) => readFileSync(f, 'utf8')).join('\n');
    assert.match(kept, /workspace\.search/, 'that it was asked is kept, as of a file read');
    assert.doesNotMatch(kept, new RegExp(said + '|' + W));
  });
  await engine.shutdown?.();

  // ---- the page ----
  installDom();
  const { openFinder, insideRows, INSIDE_MIN, INSIDE_SHOWN } = await import('../src/code/finder.js');
  const { h } = await import('../src/code/dom.js');
  await ok('the page: each hit a row, the path and its line, the line as its note', async () => {
    const went = [];
    const rows = insideRows({ hits: [{ path: 'src/a.js', line: 3, text: '  the marigold  ' }, { path: 'b.txt', line: 1, text: 'x' }, null, { line: 2 }], more: false }, (p, l) => went.push([p, l]));
    assert.deepEqual(rows.map((r) => [r.group, r.label, r.note, r.deep]), [['In files', 'src/a.js:3', 'the marigold', true], ['In files', 'b.txt:1', 'x', true]]);
    rows[0].run(); assert.deepEqual(went, [['src/a.js', 3]]);
    assert.equal(rows.at(-1).last, undefined);
    const full = insideRows({ hits: Array.from({ length: 60 }, (_, i) => ({ path: 'f' + i, line: 1, text: 't' })), more: true }, () => {});
    assert.equal(full.length, INSIDE_SHOWN); assert.match(full.at(-1).last, /more/);
    for (const bad of [null, undefined, {}, { hits: 'x' }, { ok: false, error: 'no' }]) assert.deepEqual(insideRows(bad, () => {}), []);
  });
  await ok('the page: "In files" is drawn under "Files", for three letters or more, and a row opens the file at its line', async () => {
    const root = h('div'); document.body.appendChild(root);
    const asked = [], went = [];
    const f = openFinder({ root, items: [{ group: 'Panels', label: 'Files', run: () => {} }],
      files: async (q) => [{ group: 'Files', label: 'src/mari.js', icon: 'file', run: () => {} }],
      inside: async (q) => { asked.push(q); return { ok: true, hits: [{ path: 'src/a.js', line: 2, text: '// the Marigold field' }], more: true }; },
      open: (p, l) => went.push([p, l]) });
    const input = root.querySelector('.fd-in'), type = async (v, ms = 220) => { input.value = v; input.dispatch('input'); await wait(ms); };
    assert.match(input.getAttribute('placeholder'), /words in a file/);
    assert.equal(INSIDE_MIN, 3);
    await type('ma'); assert.deepEqual(asked, [], 'two letters: the names only');
    assert.deepEqual(root.querySelectorAll('.fd-group').map((g) => g.textContent), ['Files']);
    await type('mar'); assert.deepEqual(asked, ['mar']);
    assert.deepEqual(root.querySelectorAll('.fd-group').map((g) => g.textContent), ['Files', 'In files']);
    const row = root.querySelectorAll('.fd-row.deep');
    assert.equal(row.length, 1);
    assert.equal(row[0].querySelector('.fd-name').textContent, 'src/a.js:2'); assert.equal(row[0].querySelector('.fd-note').textContent, '// the Marigold field');
    assert.match(root.querySelector('.fd-more').textContent, /more/);
    row[0].click();
    assert.deepEqual(went, [['src/a.js', 2]]); assert.equal(root.querySelector('.fd'), null, 'and the finder is shut');
    f.close();
  });
  await ok('the page: typing on is one question, and an older question\'s answer is never drawn over a newer one', async () => {
    const root = h('div'); document.body.appendChild(root);
    const asked = [], give = {};
    const f = openFinder({ root, items: [], inside: (q) => { asked.push(q); return new Promise((r) => { give[q] = r; }); } });
    const input = root.querySelector('.fd-in'), type = async (v, ms) => { input.value = v; input.dispatch('input'); await wait(ms); };
    await type('mar', 30); await type('mari', 30); await type('marig', 220);
    assert.deepEqual(asked, ['marig'], 'asked once, when the typing stopped');
    await type('marigo', 220); assert.deepEqual(asked, ['marig', 'marigo']);
    give.marig({ hits: [{ path: 'old.txt', line: 1, text: 'old' }] }); await wait(10);
    assert.equal(root.querySelectorAll('.fd-row.deep').length, 0, 'the older answer is dropped');
    give.marigo({ hits: [{ path: 'new.txt', line: 4, text: 'new' }] }); await wait(10);
    assert.deepEqual(root.querySelectorAll('.fd-row.deep .fd-name').map((x) => x.textContent), ['new.txt:4']);
    await type('m', 220); assert.equal(root.querySelectorAll('.fd-row.deep').length, 0, 'fewer letters: the rows go');
    // one that fails, or is refused, draws nothing and breaks nothing
    const g = openFinder({ root: h('div'), items: [] }); g.close();
    f.close();
    const root2 = h('div'); document.body.appendChild(root2);
    const f2 = openFinder({ root: root2, items: [], inside: async () => { throw new Error('gone'); } });
    const in2 = root2.querySelector('.fd-in'); in2.value = 'marigold'; in2.dispatch('input'); await wait(220);
    assert.equal(root2.querySelectorAll('.fd-row').length, 0); assert.match(in2.getAttribute('placeholder'), /words in a file/);
    f2.close();
    const root3 = h('div'); const f3 = openFinder({ root: root3, items: [] });
    assert.doesNotMatch(root3.querySelector('.fd-in').getAttribute('placeholder'), /words in a file/, 'not promised where it cannot be asked');
    f3.close();
  });
  await ok('the page asks only an engine that has it, the two lists of commands agree, and a person reads "folder"', async () => {
    const view = read('src/code/code-view.js'), page = read('src/code/protocol.js'), finder = read('src/code/finder.js'), panels = read('src/code/panels.js'), css = read('src/code/desk.css');
    assert.match(view, /const deep = s\?\.cwd && versionAtLeast\(hello\?\.version, '0\.3\.73'\) && panels\.threads\.able\(\);/);
    assert.match(view, /inside: deep \? async \(q\) => \{ const r = await cmd\(\{ cmd: 'workspace\.search', cwd: s\.cwd, q \}\); return r\?\.ok \? r : null; \} : null, open: \(path, line\) => \{ deck\.open\('files'\); panels\.files\.read\(path, line\); \}/);
    assert.equal(view.split("'workspace.search'").length, 2, 'asked in one place');
    assert.match(page, /'workspace\.read', 'workspace\.picture', 'workspace\.search', /);
    assert.match(panels, /read: \(p, line = 0\) => \{ chosen = null; cwd = d\.session\(\)\?\.cwd \|\| cwd; read\(p, false, line\); \}/);
    assert.match(css, /\.fl-at \{/); assert.match(css, /\.fd-row\.deep \.fd-note \{/);
    const said = [...finder.matchAll(/'([^'\n]*)'/g)].map((m) => m[1]).join('\n') + [...read('y3k-code/threads.mjs').split('words inside a trusted folder')[1].matchAll(/error: '([^']*)'/g)].join('\n');
    assert.doesNotMatch(said, /director|workspace/i);
  });
} finally { rmSync(base, { recursive: true, force: true }); }
console.log(`\n${passed} passed`);
