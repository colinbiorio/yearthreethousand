// THE MEMORY A FOLDER KEEPS, for the Memory panel (27 Dec 2026; written by a real Claude in a
// thread of its own, on trial in kode).
//
// What is said here of HOW each file is loaded is Claude Code's own account, read on 27 Dec 2026 from its documentation
// (code.claude.com/docs/en/memory) and held against the `claude` on this Mac (2.1.332), and nothing guessed:
//   - CLAUDE.md, .claude/CLAUDE.md and CLAUDE.local.md of the folder it starts in, and of every folder above it, are
//     read as a conversation starts; so is each .md under .claude/rules (found at any depth) that names no `paths:`.
//   - A rule that names `paths:` is read when the coder reads or writes a file those patterns match.
//   - A CLAUDE.md or CLAUDE.local.md further down is read once the coder reads or writes a file in that folder.
//   - A line `@path` in one brings another file in: relative to the file that says it, `~/` for the home folder, not
//     inside a code span or a fenced block, four hops deep at most.
//   - AGENTS.md is read by Claude Code only where no CLAUDE.md, .claude/CLAUDE.md or CLAUDE.local.md stands in the
//     folder or above it (2.1.277 and newer; a setting of the person's may say otherwise). It is Codex's and
//     OpenCode's own file, as GEMINI.md is Gemini's.
//
// It only looks, and only inside the trusted folder, by the Files panel's own rules (threads.mjs inFolder: never .git,
// never through a link out of the folder, never a file named as one that holds keys). What stands OUTSIDE the folder
// (the files above it, the person's own in their home folder, a file an `@` names out there) is named, since it is
// loaded, and never opened or read: only whether it is there is asked, and of an `@` not even that.

import { stat, readdir } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { join, dirname, resolve, relative, sep, isAbsolute, parse as parsePath } from 'node:path';
import { listFiles } from './workspace.mjs';
import { inFolder, readText, isPrivate } from './threads.mjs';

export const MEMORY_MAX = 200, IMPORT_HOPS = 4, RULES_DEPTH = 6;
const CLAUDE_NAMES = ['CLAUDE.md', '.claude/CLAUDE.md', 'CLAUDE.local.md'];
const OTHER_NAMES = { 'AGENTS.md': 'agents', 'GEMINI.md': 'gemini' };

// which memory file a path inside the folder is, if any: { reads, where (the folder it speaks for), rule }
export function memoryKind(path) {
  const parts = String(path || '').split('/');
  if (parts.some((s) => !s || s === '.git' || s === 'node_modules' || s === '.y3k' || isPrivate(s))) return null;   // (.y3k: threads' own copies of the repository, each a folder of its own)
  const name = parts.at(-1), at = parts.indexOf('.claude');
  if (at >= 0) {
    if (parts.slice(0, at).some((s) => s.startsWith('.'))) return null;
    const where = parts.slice(0, at).join('/'), rest = parts.slice(at + 1);
    if (rest.length === 1 && rest[0] === 'CLAUDE.md') return { reads: 'claude', where };
    if (rest[0] === 'rules' && rest.length > 1 && /\.md$/i.test(name)) return { reads: 'claude', where, rule: true };
    return null;
  }
  if (parts.slice(0, -1).some((s) => s.startsWith('.'))) return null;
  const where = parts.slice(0, -1).join('/');
  if (name === 'CLAUDE.md' || name === 'CLAUDE.local.md') return { reads: 'claude', where };
  if (OTHER_NAMES[name]) return { reads: OTHER_NAMES[name], where };
  return null;
}

// The `@path`s of a memory file's words, as Claude Code finds them: after a space or at a line's start, never inside a
// code span or a fenced block; `\ ` is a space in a name, a `#part` after it is let go.
export function importsOf(text) {
  const out = [];
  let fence = null;
  for (const line of String(text || '').split('\n')) {
    const f = /^\s{0,3}(```+|~~~+)/.exec(line);
    if (f) { if (!fence) fence = f[1][0]; else if (f[1][0] === fence) fence = null; continue; }
    if (fence) continue;
    const bare = line.replace(/(`+)[^`]*?\1/g, ' ');
    for (const m of bare.matchAll(/(?:^|\s)@((?:[^\s\\]|\\ )+)/g)) {
      let p = m[1].replace(/\\ /g, ' ').replace(/#.*$/, '').replace(/[),;:!?'"]+$/, '');
      if (!p || p.length > 1024 || p.startsWith('@') || /^[#%^&*()]/.test(p) || !/^(?:\.{0,2}\/|~\/|[A-Za-z0-9._-])/.test(p) || p === '/') continue;
      if (!out.includes(p)) out.push(p);
    }
  }
  return out.slice(0, 64);
}

// a rule's `paths:` (its first lines, between two `---`), as a short list; null when it names none
export function rulePaths(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(String(text || '').slice(0, 4000));
  if (!m) return null;
  const lines = m[1].split(/\r?\n/), at = lines.findIndex((l) => /^paths\s*:/.test(l));
  if (at < 0) return null;
  const clean = (s) => s.trim().replace(/^["']|["']$/g, '').slice(0, 120);
  const inline = lines[at].replace(/^paths\s*:/, '').trim();
  let got = [];
  if (inline) got = inline.replace(/^\[|\]$/g, '').split(',').map(clean);
  else for (const l of lines.slice(at + 1)) { const x = /^\s*-\s+(.+)$/.exec(l); if (!x) break; got.push(clean(x[1])); }
  got = got.filter(Boolean).slice(0, 8);
  return got.length ? got : null;
}

const tilde = (p, home) => (p === home ? '~' : p.startsWith(home + sep) ? '~/' + relative(home, p).split(sep).join('/') : p);
const isFile = async (p) => { try { return (await stat(p)).isFile(); } catch { return false; } };
const isDir = async (p) => { try { return (await stat(p)).isDirectory(); } catch { return false; } };

// .claude/rules, walked for itself: the one place inside a dot-folder this looks, and only for .md
async function rulesIn(root, where) {
  const out = [], base = [where, '.claude/rules'].filter(Boolean).join('/');
  let level = [base];
  for (let depth = 0; level.length && depth < RULES_DEPTH && out.length < MEMORY_MAX; depth++) {
    const next = [];
    for (const rel of level) {
      const full = await inFolder(root, rel);
      if (!full) continue;
      const ents = await readdir(full, { withFileTypes: true }).catch(() => []);
      for (const e of ents.sort((a, b) => a.name.localeCompare(b.name))) {
        if (e.name.startsWith('.') || isPrivate(e.name)) continue;
        const p = rel + '/' + e.name;
        if (/\.md$/i.test(e.name)) out.push(p); else if (e.isDirectory() || e.isSymbolicLink()) next.push(p);
      }
    }
    level = next;
  }
  return out;
}

// What stands outside the folder and is loaded all the same: named, never opened. `exists` is only ever asked whether
// a file of one of these few names is there.
async function outsideOf(root, { home, env }) {
  const out = [], seen = new Set();
  const put = (path, why, reads, more = {}) => { if (!seen.has(path)) { seen.add(path); out.push({ path: tilde(path, home), why, reads, ...more }); } };
  let aboveClaude = false;
  const top = parsePath(root).root;
  // (asked first: under the home folder, the person's own file is also "a .claude/CLAUDE.md above", and is theirs)
  const own = env.CLAUDE_CONFIG_DIR && isAbsolute(env.CLAUDE_CONFIG_DIR) ? env.CLAUDE_CONFIG_DIR : join(home, '.claude');
  if (await isFile(join(own, 'CLAUDE.md'))) put(join(own, 'CLAUDE.md'), 'home', 'claude');
  for (let dir = dirname(root), n = 0; dir && dir !== top && n < 40; dir = dirname(dir), n++) {
    for (const f of CLAUDE_NAMES) if (await isFile(join(dir, f))) { aboveClaude = true; put(join(dir, f), 'above', 'claude'); }
    for (const f of Object.keys(OTHER_NAMES)) if (await isFile(join(dir, f))) put(join(dir, f), 'above', OTHER_NAMES[f]);
    if (dirname(dir) === dir) break;
  }
  if (await isDir(join(own, 'rules'))) put(join(own, 'rules'), 'home', 'claude', { dir: true });
  for (const [p, reads] of [[join(home, '.codex', 'AGENTS.md'), 'codex'], [join(home, '.gemini', 'GEMINI.md'), 'gemini'], [join(home, '.config', 'opencode', 'AGENTS.md'), 'opencode']]) if (await isFile(p)) put(p, 'home', reads);
  const managed = platform() === 'darwin' ? '/Library/Application Support/ClaudeCode/CLAUDE.md' : platform() === 'win32' ? 'C:\\Program Files\\ClaudeCode\\CLAUDE.md' : '/etc/claude-code/CLAUDE.md';
  if (await isFile(managed)) put(managed, 'managed', 'claude');
  return { out, aboveClaude, put };
}

// → { root, home (so the page can match a whole path Claude Code names against one said here as ~/…), files: [{ path, size, at, reads, how, where?, paths?, by?, shut? }], outside: [{ path, why, reads, by?, dir? }], more, bare }
//   reads: 'claude' | 'agents' (AGENTS.md) | 'gemini' (GEMINI.md)
//   how:   'start' (as a conversation starts) | 'near' (when the coder works with files in `where`) | 'paths' (a rule,
//          when it works with files matching `paths`) | 'import' (brought in by `by`, when that one is read)
//   bare:  no CLAUDE.md of any kind in the folder or above it, which is when Claude Code reads AGENTS.md
export async function folderMemory(root, { home = homedir(), env = process.env, list = listFiles } = {}) {
  const found = new Map();   // path → its row
  const names = new Set();
  for (const f of await list(root).catch(() => [])) if (memoryKind(f)) names.add(f);
  // the ones a listing leaves out (git lists nothing .gitignore names, as CLAUDE.local.md is; a walk skips dot-folders):
  // exactly these names at the top, and .claude/rules under every folder that has a memory file
  for (const f of [...CLAUDE_NAMES, ...Object.keys(OTHER_NAMES)]) names.add(f);
  const wheres = new Set(['']);
  for (const f of names) wheres.add(memoryKind(f).where);
  for (const w of [...wheres].slice(0, 60)) { if (w) for (const f of ['.claude/CLAUDE.md', 'CLAUDE.local.md']) names.add(w + '/' + f); for (const f of await rulesIn(root, w)) names.add(f); }

  const texts = new Map();
  const look = async (path) => {   // a file inside the folder, by the Files panel's rules: its size and time, or null
    const full = await inFolder(root, path);
    if (!full || full === root) return null;
    const st = await stat(full).catch(() => null);
    return st?.isFile() ? { size: st.size, at: Math.round(st.mtimeMs) } : null;
  };
  const words = async (path) => { if (!texts.has(path)) { const r = await readText(root, path); texts.set(path, r.error || r.binary ? '' : r.text || ''); } return texts.get(path); };
  let more = 0;
  for (const path of [...names].sort()) {
    const kind = memoryKind(path);
    if (!kind) continue;
    const st = await look(path);
    if (!st) continue;
    if (found.size >= MEMORY_MAX) { more++; continue; }
    const row = { path, ...st, reads: kind.reads, how: kind.where ? 'near' : 'start', ...(kind.where ? { where: kind.where } : {}) };
    if (kind.rule) { const p = rulePaths(await words(path)); if (p) { row.how = 'paths'; row.paths = p; } }
    found.set(path, row);
  }

  const outside = await outsideOf(root, { home, env });
  const bare = !outside.aboveClaude && !CLAUDE_NAMES.some((f) => found.has(f));

  // what each of Claude Code's own brings in with `@`, four hops deep
  let level = [...found.values()].filter((r) => r.reads === 'claude' || (r.path === 'AGENTS.md' && bare)).map((r) => r.path);
  const done = new Set(level);
  for (let hop = 0; hop < IMPORT_HOPS && level.length; hop++) {
    const next = [];
    for (const from of level) {
      for (const named of importsOf(await words(from))) {
        const abs = named.startsWith('~/') ? join(home, named.slice(2)) : isAbsolute(named) ? named : resolve(root, dirname(from), named);
        if (abs !== root && !abs.startsWith(root + sep)) { if (named.startsWith('~/') || isAbsolute(named) || named.startsWith('../')) outside.put(abs, 'import', 'claude', { by: from }); continue; }
        const path = relative(root, abs).split(sep).join('/');
        if (!path || path.split('/').some((s) => s === '.git')) continue;
        const had = found.get(path);
        if (had) { if (!had.by && had.path !== from) had.by = from; if (!done.has(path)) { done.add(path); next.push(path); } continue; }
        if (found.size >= MEMORY_MAX) { more++; continue; }
        // one named as holding keys: said, and never opened (only whether it is there is asked)
        if (path.split('/').some(isPrivate)) { if (await stat(abs).then((s) => s.isFile(), () => false)) found.set(path, { path, reads: 'claude', how: 'import', by: from, shut: true }); continue; }
        const st = await look(path);
        if (!st) continue;   // (not there, a folder, or through a link out of the folder: Claude Code brings nothing in, or asks first)
        found.set(path, { path, ...st, reads: 'claude', how: 'import', by: from });
        if (!done.has(path)) { done.add(path); next.push(path); }
      }
    }
    level = next;
  }
  return { root, home, files: [...found.values()], outside: outside.out.slice(0, 60), more, bare };
}
