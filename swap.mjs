// THE SITE CHANGED WITHOUT BEING AWAY (27 December 2026). ON since that day: Render starts this file, and updates nothing by
// itself. `npm start` is `node server.mjs`, as ever. SWAP.md says how it is switched off, and on again.
//
// WHY. The site's data is files on one disk, and Render stops the old machine before it brings up the new one, so that two
// versions never write to them at once: 36 seconds away at an update, 27 of them before the new server had even begun
// (measured on the live site, 27 December 2026). Here the machine and the disk stay, and only the program changes.
//
// HOW. This small program holds the door (the port) and passes every connection to the site behind it. Twice a minute it
// asks GitHub two things: what is main, and what is `live`, which is moved to a commit of main by a job on GitHub when the
// whole suite has passed on it, and by nothing else (.github/workflows/live.yml). While there is no `live`, nothing changes. When the two are the same commit and it is not the one running:
//   1. it is fetched into a folder of its own, beside the old one, off the data disk;
//   2. it is TRIED on an empty folder, without a key or a secret: one that does not answer goes no further, and nobody notices;
//   3. the old one finishes the replies it is writing, five minutes at most, while everybody goes on using it (quiet, below);
//   4. it is asked to stop, and it is waited for until it is gone. Whoever arrives now is held at the door;
//   5. the new one is started on the data. If it does not answer, it is stopped, waited for, and the old one is started again.
// TWO VERSIONS NEVER HAVE THE DATA TOGETHER: start() is the only thing that starts one on it, and it refuses while another lives.
//
// It has no key, asks nothing of the site's data, and keeps one small file of its own there (STATE), which says what was running:
// a machine that is started again comes back with the version Render last built, and an older program must not open newer data.
import net from 'node:net';
import { execFile, spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { access, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const REPO = 'colinbiorio/yearthreethousand', SHA = /^[0-9a-f]{40}$/, STATE = '.swap-state', MOST = 200 * 1024 * 1024;
const run = promisify(execFile), wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- GitHub, as anybody sees it --------------------------------------------
// The two branches, asked the way git asks (its protocol's second version): there is no key in it, and it is not the API,
// whose sixty questions an hour are shared with every other site on this machine's address.
const pkt = (s) => (s.length + 4).toString(16).padStart(4, '0') + s;
export function readRefs(text) {
  const refs = {}; let i = 0;
  while (i + 4 <= text.length) { const n = parseInt(text.slice(i, i + 4), 16); if (!(n >= 0)) break; if (n < 4) { i += 4; continue; } const [sha, name] = text.slice(i + 4, i + n).trim().split(' '); if (SHA.test(sha) && name) refs[name] = sha; i += n; }
  return { main: refs['refs/heads/main'] || null, live: refs['refs/heads/live'] || null };
}
const github = {
  async refs() {
    const r = await fetch(`https://github.com/${REPO}.git/git-upload-pack`, { method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'content-type': 'application/x-git-upload-pack-request', 'git-protocol': 'version=2' },
      body: pkt('command=ls-refs\n') + '0001' + pkt('ref-prefix refs/heads/main\n') + pkt('ref-prefix refs/heads/live\n') + '0000' });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    return readRefs(await r.text());
  },
  async pack(sha) {
    const r = await fetch(`https://codeload.github.com/${REPO}/tar.gz/${sha}`, { signal: AbortSignal.timeout(120000) });
    if (!r.ok || !r.body) throw new Error('GitHub gave no copy: ' + r.status);
    return Readable.fromWeb(r.body);
  },
};

const freePort = () => new Promise((res, rej) => { const s = net.createServer().once('error', rej).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
const there = (f) => access(f).then(() => true, () => false);

export function createSwap({ root, data, built, port, env = process.env, from = github, say = (...a) => console.log('[swap]', ...a),
  versions = join(tmpdir(), 'y3k-versions'), every = 30000, tryFor = 30000, openFor = 45000, stopFor = 25000, holdFor = 60000, bootFor = 60000, proven = 10 * 60000, finishFor = 5 * 60000, hush = 1500 } = {}) {
  let child = null, ended = Promise.resolve(), inside = 0, open = false, busy = false, changing = false, stopping = false, now = null, good = null, since = 0, deaths = [];
  const bad = new Set(), told = new Set(), stateFile = join(data, STATE);
  const once = (key, ...a) => { if (!told.has(key)) { told.add(key); say(...a); } };
  const folder = (sha) => (sha === built ? root : join(versions, sha));

  // ---- the door --------------------------------------------------------------
  const door = net.createServer({ noDelay: true }, (a) => {
    const from0 = Date.now(); let b = null;
    a.on('error', () => {}); a.on('close', () => b?.destroy());
    const go = () => {
      if (a.destroyed) return;
      if (Date.now() - from0 > holdFor) return a.destroy();
      if (!open) return void setTimeout(go, 15);
      const c = b = net.connect({ port: inside, host: '127.0.0.1', noDelay: true }); let through = false;
      c.once('connect', () => { through = true; a.pipe(c); c.pipe(a); });
      c.on('error', () => {}); c.once('close', () => { if (through) a.destroySoon(); else setTimeout(go, 15); });
    };
    go();
  });

  // ---- one version, on the data ----------------------------------------------
  // the commit it says it is, or null: asked of the site itself, not of the door
  const answers = async (p) => { try { const r = await fetch(`http://127.0.0.1:${p}/api/health`, { signal: AbortSignal.timeout(4000) }); const j = await r.json(); return r.ok && j.ok ? String(j.commit || '') : null; } catch { return null; } };
  const answersWithin = async (p, sha, ms, alive) => { const end = Date.now() + ms; while (Date.now() < end && alive()) { if (await answers(p) === sha) return true; await wait(40); } return false; };
  async function start(sha) {
    const free = () => { if (child) throw new Error('one is still running'); if (stopping) throw new Error('the door is closing'); };          // never two on the data
    free(); const p = await freePort(); free();
    const c = child = spawn(process.execPath, ['server.mjs'], { cwd: folder(sha), env: { ...env, PORT: String(p), DATA_DIR: data, RENDER_GIT_COMMIT: sha }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    c.atWork = 0; c.idleSince = Date.now(); c.on('message', (m) => { if (Number.isInteger(m?.atWork)) { c.atWork = m.atWork; c.idleSince = Date.now(); } });          // (server.mjs, AT_WORK; an older one says nothing)
    ended = new Promise((r) => { const done = (why) => { if (child === c) { child = null; open = false; r(); if (!changing && !stopping) died(sha, why); } }; c.once('exit', (code, sig) => done(sig || code)); c.once('error', (e) => { if (c.pid === undefined) done(e.message); }); });
    if (!await answersWithin(p, sha, openFor, () => child === c)) return false;
    inside = p; open = true; now = sha; since = Date.now(); return true;
  }
  // NO REPLY IS CUT IF IT CAN BE HELPED: the change waits until nothing is being thought or spoken, and has not been for a
  // moment (a reply is followed by its voice). Nothing is held meanwhile and nothing stops: this one goes on as if there were no
  // update. A site that is never quiet is changed all the same when `finishFor` is up; what is cut then, the page says (brain.js, dropped).
  async function quiet() {
    const end = Date.now() + finishFor; let told = false;
    while (!stopping && Date.now() < end) {
      const c = child; if (c && !changing && !c.atWork && Date.now() - c.idleSince >= hush) return;
      if (c?.atWork && !told) { told = true; say('waiting for', c.atWork, 'to be finished'); }
      await wait(25);
    }
    if (!stopping) say('not quiet in time:', child?.atWork, 'cut');
  }
  async function stop() {
    open = false; const c = child; if (!c) return;
    if (c.asked) return void await ended;          // once: a second signal would end it in the middle of what it is saving
    c.asked = true; c.kill('SIGTERM'); const late = setTimeout(() => { say('it did not stop when asked, and was ended'); c.kill('SIGKILL'); }, stopFor);
    await ended; clearTimeout(late);
  }
  const remember = async (running) => { const f = stateFile, t = f + '.tmp'; try { await writeFile(t, JSON.stringify({ built, running, good }) + '\n', { mode: 0o600 }); await rename(t, f); } catch (e) { say('what is running could not be written down:', e.message); } };

  // ---- a version fetched, and tried --------------------------------------------
  async function fetched(sha) {
    const home = folder(sha); if (await there(join(home, 'server.mjs'))) return home;
    await mkdir(versions, { recursive: true }); const t = await mkdtemp(join(versions, 'part-'));
    try {
      let n = 0; const most = new Transform({ transform(c, _, cb) { n += c.length; cb(n > MOST ? new Error('too large') : null, c); } });
      await pipeline(await from.pack(sha), most, createWriteStream(join(t, 'pack')));
      await mkdir(join(t, 'site')); await run('tar', ['-xzf', join(t, 'pack'), '-C', join(t, 'site'), '--strip-components', '1']);
      await rename(join(t, 'site'), home); return home;
    } finally { await rm(t, { recursive: true, force: true }); }
  }
  // started on nothing, told nothing: is it a site at all? The one people are using runs on meanwhile.
  async function tried(sha) {
    const home = await fetched(sha), needs = JSON.parse(await readFile(join(home, 'package.json'), 'utf8'));
    if (Object.keys(needs.dependencies || {}).length) { say(sha.slice(0, 8), 'needs something installed: that takes an ordinary update'); return false; }
    const empty = await mkdtemp(join(tmpdir(), 'y3k-try-')), p = await freePort();
    const c = spawn(process.execPath, ['server.mjs'], { cwd: home, env: { PATH: env.PATH, HOME: empty, NODE_ENV: env.NODE_ENV || 'production', PORT: String(p), DATA_DIR: empty, RENDER_GIT_COMMIT: sha }, stdio: 'ignore' });
    let gone = false; const left = new Promise((r) => { c.once('exit', () => { gone = true; r(); }); c.once('error', () => { gone = true; r(); }); });
    try { return await answersWithin(p, sha, tryFor, () => !gone); } finally { c.kill('SIGKILL'); await left; await rm(empty, { recursive: true, force: true }).catch(() => {}); }
  }

  // ---- the change ----------------------------------------------------------------
  async function change(sha, why = 'new') {
    if (busy || stopping) return false; busy = true; let old = now, mine = false;
    try {
      if (!await tried(sha)) { bad.add(sha); say(sha.slice(0, 8), 'did not answer when it was tried: the site stays as it is'); return false; }
      await quiet(); while (changing && !stopping) await wait(20);          // (the one people use ended meanwhile, and is being started again)
      if (stopping) return false;
      changing = mine = true; old = now; const at = Date.now(); await stop(); if (stopping) return false;
      good = old; await remember(sha);
      if (await start(sha).catch(() => false)) { say(why, sha.slice(0, 8), 'is on; the site was away', Date.now() - at, 'ms'); tidy(); return true; }
      bad.add(sha); await stop(); if (stopping) return false;
      say(sha.slice(0, 8), 'did not answer on the data: back to', old.slice(0, 8)); await remember(old);
      if (!await start(old).catch(() => false)) { await stop(); leave('the one before does not answer either'); }
      return false;
    } catch (e) {
      say('not changed:', e.message);
      if (mine && !child && !stopping) { await remember(old); if (!await start(old).catch(() => false)) { await stop(); leave('the site does not start'); } }
      return false;
    } finally { if (mine) changing = false; busy = false; }
  }
  // It ended by itself. Started again; and if it is new here and does so three times, the one before it is put back.
  async function died(sha, why) {
    say(sha.slice(0, 8), 'ended by itself:', why); const t = Date.now(); deaths = deaths.filter((x) => t - x < 60000); deaths.push(t);
    changing = true;
    try {
      let next = sha;
      if (deaths.length >= 3) {
        if (good && good !== sha && since && t - since < proven + 60000) { bad.add(sha); next = good; good = null; deaths = []; say('three times: back to', next.slice(0, 8)); }
        else return leave('it ended three times in a minute');
      } else await wait(200 * deaths.length);
      if (stopping) return;
      await remember(next); if (!await start(next).catch(() => false) && !stopping) { await stop(); leave('it does not start again'); }
    } finally { changing = false; }
  }
  // Nothing here can help: the door goes too, and Render starts the machine again, as it does for a server that ends.
  let left; const over = new Promise((r) => { left = r; });
  function leave(why) { if (stopping) return; stopping = true; say('giving up:', why); clearTimeout(timer); door.close(); left(1); }
  async function tidy() { try { for (const n of await readdir(versions)) if (n !== now && n !== good && !bad.has(n)) await rm(join(versions, n), { recursive: true, force: true }); } catch { /* nothing to tidy */ } }

  let timer = 0;
  async function look() {
    if (busy || stopping) return false;
    let r; try { r = await from.refs(); } catch (e) { once('gh ' + e.message, 'GitHub could not be asked:', e.message); return false; }
    // only main as it stands, and only once the whole suite has passed on it. While they differ, something is being tested.
    if (!r.live || r.live !== r.main || r.live === now || bad.has(r.live)) return false;
    return change(r.live);
  }
  const keepLooking = () => { timer = setTimeout(async () => { await look().catch((e) => say(e.message)); if (!stopping) keepLooking(); }, every); };

  return {
    look, over, read: () => ({ now, good, changing, open, pid: child?.pid || null, port: door.address()?.port }),
    async begin() {
      await new Promise((res, rej) => door.once('error', rej).listen(port, res));
      let first = built, s = null; try { s = JSON.parse(await readFile(stateFile, 'utf8')); } catch { /* the first time */ }
      // the same build started again: what ran last, not what was built then. Another build: an ordinary update, and it is taken.
      if (s?.built === built && SHA.test(s.running) && s.running !== built) {
        const end = Date.now() + bootFor; first = null;
        while (!first && !stopping) { try { await fetched(s.running); first = s.running; } catch (e) { if (Date.now() > end) { say('what ran last cannot be fetched, so the one Render built is started:', e.message); first = built; } else await wait(Math.min(2000, every)); } }
        if (first === s.running && SHA.test(s.good) && s.good !== first && await there(join(folder(s.good), 'server.mjs'))) good = s.good;
      }
      if (stopping) return false;
      changing = true;
      try {
        await remember(first); let ok = await start(first).catch(() => false);
        if (!ok && first !== built && !stopping) { await stop(); say(first.slice(0, 8), 'does not start: the one Render built is started'); bad.add(first); await remember(built); ok = await start(built).catch(() => false); }
        if (!ok) { await stop(); leave('the site does not start'); return false; }
      } finally { changing = false; }
      say('the door is open;', now.slice(0, 8), 'is on'); keepLooking(); return true;
    },
    async end() { stopping = true; clearTimeout(timer); door.close(); await stop(); left(0); },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const built = process.env.RENDER_GIT_COMMIT || '', data = process.env.DATA_DIR, port = Number(process.env.PORT);
  if (!SHA.test(built) || !data || !port) { console.error('[swap] this is for the live site only (SWAP.md): it needs RENDER_GIT_COMMIT, DATA_DIR and PORT'); process.exit(1); }
  const swap = createSwap({ root: dirname(fileURLToPath(import.meta.url)), data, built, port });
  for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => swap.end());
  swap.over.then((code) => process.exit(code)); swap.begin().catch((e) => { console.error('[swap]', e); process.exit(1); });
}
