// WHAT HAS BEEN ALLOWED FOR GOOD, AND WHAT RUNS BY ITSELF (0.3.80, 27 Dec 2026). An "always" on a permission card is saved by
// Claude Code in the folder (`.claude/settings.local.json`), and from then on it is neither asked nor seen: here it is
// listed, and taken back.
//
// The list is Claude Code's own word (its get_settings, by source), the folder's two files only. What the person keeps for
// every folder, or their organisation set, is counted and never said. Claude Code lets nobody change a permission through
// that door (2.1.332: "keys not allowed: permissions"), so a rule is taken back in the file itself, and only ever taken
// AWAY: a thing allowed, or a folder opened to it. What denies or asks is shown and left alone, as are the hooks (one may
// be a guard): nothing here can make a conversation freer than it was.
//
// A rule goes to the page with an id made of its own words, and only the id comes back. The words go through hide.mjs,
// for a command allowed for good may have had a key in it.

import { createHash, randomUUID } from 'node:crypto';
import { lstat, readFile, writeFile, rename, unlink, realpath } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { inFolder } from './threads.mjs';
import { hide } from './hide.mjs';

export const FILES = { local: '.claude/settings.local.json', shared: '.claude/settings.json' };
const FROM = { localSettings: 'local', projectSettings: 'shared' };
const KINDS = { allow: 'allow', dir: 'additionalDirectories', ask: 'ask', deny: 'deny' };
const FREES = new Set(['allow', 'dir']);   // (what may be taken away: the kinds that let it do more)
const MOST = 400, WORDS = 300, FILE_MAX = 1024 * 1024;
const said = (v) => hide(String(v)).replace(/[^\P{C}]/gu, ' ').slice(0, WORDS);
export const ruleId = (from, kind, rule) => createHash('sha256').update(JSON.stringify([from, kind, rule])).digest('hex').slice(0, 24);
const listOf = (settings, kind) => { const l = settings?.permissions?.[KINDS[kind]]; return Array.isArray(l) ? l.filter((r) => typeof r === 'string' && r) : []; };

function hooksOf(settings, from) {
  const out = [];
  if (!settings?.hooks || typeof settings.hooks !== 'object') return out;
  for (const [on, sets] of Object.entries(settings.hooks)) {
    for (const set of Array.isArray(sets) ? sets : []) {
      for (const k of Array.isArray(set?.hooks) ? set.hooks : []) {
        const does = k?.command || k?.prompt || k?.url;
        if (typeof does === 'string') out.push({ from, on: said(on), match: typeof set.matcher === 'string' && set.matcher !== '*' ? said(set.matcher) : '', does: said(does) });
      }
    }
  }
  return out;
}

// Claude Code's `sources` → { rules: [{ id, from, kind, rule }], hooks: [{ from, on, match, does }], beyond: { rules, hooks } }
export function allowedOf(sources) {
  const out = { rules: [], hooks: [], beyond: { rules: 0, hooks: 0 } };
  for (const s of Array.isArray(sources) ? sources : []) {
    const from = Object.hasOwn(FROM, s?.source) ? FROM[s.source] : null;
    const hooks = hooksOf(s?.settings, from);
    if (!from) { out.beyond.rules += listOf(s?.settings, 'allow').length; out.beyond.hooks += hooks.length; continue; }
    for (const kind of Object.keys(KINDS)) for (const rule of new Set(listOf(s.settings, kind))) out.rules.push({ id: ruleId(from, kind, rule), from, kind, rule: said(rule) });
    out.hooks.push(...hooks);
  }
  out.rules = out.rules.slice(0, MOST); out.hooks = out.hooks.slice(0, MOST);
  return out;
}

// One rule taken out of the folder's file, and the rest of the file as it was. → { ok, kind, from, rule } or { ok: false, error }
export async function takeBack(folder, id) {
  const root = await realpath(folder).catch(() => folder);   // (inFolder holds against the real path)
  for (const [from, name] of Object.entries(FILES)) {
    const full = await inFolder(root, name);
    if (!full) continue;
    const st = await lstat(full).catch(() => null);
    if (!st?.isFile() || st.size > FILE_MAX) continue;
    let text, j; try { text = await readFile(full, 'utf8'); j = JSON.parse(text); } catch { continue; }
    for (const kind of FREES) {
      const rule = listOf(j, kind).find((r) => ruleId(from, kind, r) === id);
      if (rule === undefined) continue;
      j.permissions[KINDS[kind]] = j.permissions[KINDS[kind]].filter((r) => r !== rule);
      const indent = /\n([ \t]+)"/.exec(text)?.[1] || 2, tmp = join(dirname(full), `.y3k-${randomUUID()}.tmp`);
      try {
        await writeFile(tmp, JSON.stringify(j, null, indent) + '\n', { mode: st.mode & 0o777, flag: 'wx' });
        await rename(tmp, full);
      } catch { await unlink(tmp).catch(() => {}); return { ok: false, error: `${name} could not be written.` }; }
      return { ok: true, kind, from, rule: said(rule) };
    }
  }
  return { ok: false, code: 'gone', error: 'It is not in this folder’s own settings any more. A copy of a repository may be using the ones it was made from.' };
}
