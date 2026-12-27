// WHAT IS RUNNING FROM A FOLDER, IN A WINDOW OF ITS OWN (y3k-code/serving.mjs, the engine's workspace.serving, y3kode
// 0.3.76; src/code/panels.js createPreview). Run:  node test/preview.test.mjs
//
//   Listed: the person's own programs that listen on this computer and were started inside the folder, with a page's
//   title. Not listed: one started elsewhere (a folder whose name merely begins the same), one bound to the network
//   alone, y3kode's ports. A page is asked for once.
//   A press opens a window that has been let go of this room before it goes anywhere; pressed again, the same window is
//   loaded afresh. The site's rule about what may stand inside its page is as it was.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './fakes/mini-dom.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), read = (p) => readFileSync(join(root, p), 'utf8');
let passed = 0; const ok = async (name, fn) => { await fn(); passed++; console.log('  ✓ ' + name); };
installDom();
const { h } = await import('../src/code/dom.js');
const { createServing, readLsof, portOf, askPage } = await import('../y3k-code/serving.mjs');
const { createPreview, openApart, VIEWS } = await import('../src/code/panels.js');
const { appShellCsp } = await import('../security.mjs');

console.log('what is running from a folder:');
await ok('what lsof says is read, and only an address of this computer\'s own counts', () => {
  assert.deepEqual(readLsof('p12\ncnode\nf20\nn*:3000\nf21\nn[::1]:3001\np13\ncpython3\nf3\nn192.168.1.4:80\n'), [{ pid: 12, name: 'node', at: ['*:3000', '[::1]:3001'] }, { pid: 13, name: 'python3', at: ['192.168.1.4:80'] }]);
  assert.deepEqual(portOf('*:3000'), { port: 3000, host: '127.0.0.1' }); assert.deepEqual(portOf('[::1]:8080'), { port: 8080, host: '::1' });
  for (const a of ['192.168.1.4:80', '*:0', '*:99999', 'evil.example:80', '', null]) assert.equal(portOf(a), null);
});
await ok('only what stands in the folder, never y3kode\'s own ports, and a page is asked for once', async () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'y3k-pv-'))), asked = [];
  const exec = async (_b, a) => ({ stdout: a.includes('cwd') ? `p1\nfcwd\nn${dir}\np2\nfcwd\nn${dir}/web app\np3\nfcwd\nn${dir}-other\np4\nfcwd\nn${dir}\n` : 'p1\ncnode\nf1\nn*:5173\nf2\nn[::]:5173\np2\ncruby\nf1\nn127.0.0.1:4000\np3\ncnode\nf1\nn*:6000\np4\ncnode\nf1\nn*:47821\n' });
  const serving = createServing({ bin: () => 'lsof', exec, uid: 501, not: (p) => p === 47821, ask: async (x) => { asked.push(x.port); return { web: x.port === 5173, title: 'Tides' }; } });
  const r = await serving(dir);
  assert.deepEqual(r, { able: true, list: [{ port: 4000, name: 'ruby', dir: 'web app', web: false, title: 'Tides' }, { port: 5173, name: 'node', dir: '', web: true, title: 'Tides' }] });
  await serving(dir); assert.deepEqual(asked.sort(), [4000, 4000, 5173], 'the page once; what had not answered, again');
  assert.deepEqual(await createServing({ bin: () => null, uid: 501 })(dir), { able: false, list: [] });
  rmSync(dir, { recursive: true });
});
if (process.platform !== 'win32' && (existsSync('/usr/sbin/lsof') || existsSync('/usr/bin/lsof'))) await ok('a real one is found, with its title made plain', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'y3k-pv-')); mkdirSync(join(dir, 'site'));
  writeFileSync(join(dir, 's.mjs'), `import { createServer } from 'node:http'; createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<html><title>Tides &amp; <b>x</b></title>'); }).listen(0, '127.0.0.1', function () { console.log(this.address().port); });`);
  const child = spawn(process.execPath, [join(dir, 's.mjs')], { cwd: join(dir, 'site') });
  try {
    const port = Number(await new Promise((r) => child.stdout.once('data', (d) => r(String(d)))));
    const x = (await createServing()(dir)).list.find((y) => y.port === port);
    assert.ok(x, 'it is there'); assert.equal(x.dir, 'site'); assert.equal(x.web, true); assert.equal(x.title, 'Tides &');
    assert.deepEqual((await createServing()(root)).list.filter((y) => y.port === port), [], 'and in no other folder');
  } finally { child.kill(); rmSync(dir, { recursive: true, force: true }); }
  assert.deepEqual(await askPage({ port: 1, host: '127.0.0.1' }), { web: false, title: '' });
});

console.log('\nthe panel:');
const windows = () => { const all = []; return { all, open(u, name, how) { const w = { u, name, how, opener: 'the room', closed: false, went: [], focus() {} }; w.location = { replace(x) { assert.equal(w.opener, null, 'let go of the room first'); w.went.push(x); } }; all.push(w); return w; } }; };
await ok('a press opens a window of its own, let go of the room first; again, the same one afresh', async () => {
  const body = h('div'), win = windows(), said = []; let list = [{ port: 5173, name: 'node', dir: 'web', web: true, title: '<b>Tides</b>' }, { port: 9, name: 'redis', dir: '', web: false, title: '' }];
  const d = { body: () => body, up: () => true, say: (...a) => said.push(a), session: () => ({ cwd: '/w' }), version: () => '1', least: () => true, toast: (t) => said.push([t]), ask: (t) => said.push([t]), solids: { solid: () => h('i') }, cmd: async (c) => { assert.deepEqual(c, { cmd: 'workspace.serving', cwd: '/w' }); return { ok: true, able: true, list }; } };
  const p = createPreview(d, { win }); p.draw(); await new Promise((r) => setTimeout(r, 5));
  assert.match(body.textContent, /<b>Tides<\/b>/); assert.match(body.textContent, /redis at 9/);
  const press = (t) => body.querySelectorAll('button').find((b) => b.textContent === t).dispatch('click', { stopPropagation() {} });
  press('Phone'); press('Phone'); press('Desktop');
  assert.equal(win.all.length, 2); assert.deepEqual(win.all[0].went, ['http://localhost:5173/', 'http://localhost:5173/']); assert.match(win.all[0].how, /width=390,height=844/); assert.match(win.all[1].how, /width=1280/);
  win.all[0].closed = true; press('Phone'); assert.equal(win.all.length, 3);
  win.open = () => null; win.all[2].closed = true; press('Phone'); assert.match(said.at(-1)[0], /Allow pop-ups/);
  list = []; p.changed(); await new Promise((r) => setTimeout(r, 5)); assert.match(body.textContent, /Nothing with a page/); press('Ask the coder to start it'); assert.match(said.at(-1)[0], /Start this project/);
  p.hide();
});
await ok('a window that will not be let go is not sent anywhere', () => {
  const w = { closed: false, close() { this.closed = true; }, location: { replace() { assert.fail('went'); } } }; Object.defineProperty(w, 'opener', { set() { throw new Error('no'); } });
  assert.equal(openApart('http://localhost:1/', 'phone', { win: { open: () => w } }), null); assert.equal(w.closed, true); assert.ok(VIEWS.phone && VIEWS.desk);
});
await ok('where a window let go of may not be sent on (Firefox), it is closed and a new one opened', () => {
  const win = windows(), a = openApart('http://localhost:1/', 'phone', { win }); a.close = function () { this.closed = true; }; a.location = { replace() { throw new Error('denied'); } };
  const b = openApart('http://localhost:1/', 'phone', { win, was: a }); assert.equal(a.closed, true); assert.notEqual(b, a); assert.deepEqual(b.went, ['http://localhost:1/']);
});
await ok('and the site still lets no program of this computer stand inside its page', () => {
  const frames = appShellCsp([]).split(';').find((x) => /frame-src/.test(x)); assert.doesNotMatch(frames, /localhost|127\.0\.0\.1/);
  assert.doesNotMatch(read('src/code/panels.js'), /h\('iframe/);
});
console.log(`\n${passed} passed`); process.exit(0);
