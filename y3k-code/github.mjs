// GitHub, through the person's own `gh` sign-in: list their repositories and
// clone one onto this computer. y3kode never holds a GitHub token — `gh`
// does, the way it always has — and a cloned folder is not trusted until the
// person says so on the trust card, like any other.

import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, sep } from 'node:path';
import { resolveBin, run } from './proc.mjs';

export const REPO_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/(?!\.\.?$)[A-Za-z0-9._-]{1,100}$/;
export const cloneBase = () => join(homedir(), 'y3k-code');

export async function ghStatus(env = process.env) {
  const bin = resolveBin('gh', { env });
  if (!bin) return { installed: false, signedIn: false };
  const r = await run(bin, ['auth', 'status', '--hostname', 'github.com'], { env, timeout: 15000 });
  return { installed: true, signedIn: r.code === 0, bin };
}

// Their own repositories (newest first), or a search across GitHub.
export async function listRepos({ env = process.env, q } = {}) {
  const st = await ghStatus(env);
  if (!st.installed) return { error: 'GitHub CLI (gh) is not installed.', code: 'no-gh', install: 'https://cli.github.com' };
  if (!st.signedIn) return { error: 'Sign in to GitHub with `gh auth login` in a terminal.', code: 'gh-signed-out' };
  const query = String(q || '').trim().slice(0, 200);
  const args = query
    ? ['search', 'repos', query, '--json', 'fullName,description,visibility,updatedAt', '--limit', '50']
    : ['repo', 'list', '--json', 'nameWithOwner,description,isPrivate,updatedAt,primaryLanguage', '--limit', '100'];
  const r = await run(st.bin, args, { env, timeout: 30000 });
  if (r.code !== 0) return { error: r.stderr.trim().split('\n').pop()?.slice(0, 300) || 'gh failed' };
  let rows;
  try { rows = JSON.parse(r.stdout); } catch { return { error: 'gh answered in a way y3kode could not read.' }; }
  return {
    repos: (Array.isArray(rows) ? rows : []).map((x) => ({
      repo: x.nameWithOwner || x.fullName,
      description: String(x.description || '').slice(0, 300),
      private: x.isPrivate ?? (x.visibility ? x.visibility !== 'public' : false),
      updated: x.updatedAt ? Date.parse(x.updatedAt) : null,
      language: x.primaryLanguage?.name || null,
    })).filter((x) => REPO_RE.test(x.repo || '')),
  };
}

// THE PULL REQUEST OF THE BRANCH IN HAND (0.3.72, 27 Dec 2026): what it is and how its checks stand, for the desk's panel.
// Read only, through the person's own `gh`, in a folder they trusted, and only while the panel is open. Every word of it is
// somebody's: bounded here, and drawn as text there. An address is passed on only when it is a web page's.
const PR_FIELDS = 'number,title,state,isDraft,url,headRefName,baseRefName,additions,deletions,changedFiles,mergeable,reviewDecision,statusCheckRollup,updatedAt';
export const CHECKS_MAX = 60;
const words = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);
const web = (u) => (/^https:\/\/[^\s"'<>]{1,500}$/.test(String(u || '')) ? String(u) : null);
// one check as GitHub says it (a check run's status and conclusion, or a commit status's one state), as one of four
export function checkState(c) {
  const s = String(c?.conclusion || c?.state || c?.status || '').toUpperCase();
  if (['SUCCESS'].includes(s)) return 'pass';
  if (['NEUTRAL', 'SKIPPED', 'STALE'].includes(s)) return 'skip';
  if (['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED', 'STARTUP_FAILURE'].includes(s)) return 'fail';
  return 'run';
}
export function readPr(j) {
  if (!j || !Number.isInteger(j.number)) return null;
  const rank = { fail: 0, run: 1, pass: 2, skip: 3 };
  const all = (Array.isArray(j.statusCheckRollup) ? j.statusCheckRollup : []).map((c) => {
    const from = Date.parse(c?.startedAt || ''), to = Date.parse(c?.completedAt || '');
    return { name: words(c?.name || c?.context || 'a check', 120), group: words(c?.workflowName, 80), state: checkState(c), url: web(c?.detailsUrl || c?.targetUrl), at: from > 0 ? from : null, ms: from > 0 && to >= from ? to - from : null };
  });
  // (a check that was run again is listed once more by GitHub: its newest run is the one that counts)
  const newest = new Map();
  for (const c of all) { const k = `${c.group}\n${c.name}`, o = newest.get(k); if (!o || (c.at || 0) >= (o.at || 0)) newest.set(k, c); }
  const checks = [...newest.values()].sort((a, b) => rank[a.state] - rank[b.state]);
  const count = { pass: 0, fail: 0, run: 0, skip: 0 };
  for (const c of checks) count[c.state]++;
  return {
    number: j.number, title: words(j.title, 300), state: words(j.state, 20).toLowerCase(), draft: !!j.isDraft, url: web(j.url), branch: words(j.headRefName, 200), base: words(j.baseRefName, 200),
    add: j.additions | 0, del: j.deletions | 0, files: j.changedFiles | 0, conflicts: j.mergeable === 'CONFLICTING', review: words(j.reviewDecision, 40).toLowerCase(), count, checks: checks.slice(0, CHECKS_MAX), more: Math.max(0, checks.length - CHECKS_MAX),
  };
}
export async function pullRequest(cwd, { env = process.env } = {}) {
  const bin = resolveBin('gh', { env });
  if (!bin) return { error: 'GitHub\u2019s own tool (gh) is not installed on this computer.', code: 'no-gh', install: 'https://cli.github.com' };
  const r = await run(bin, ['pr', 'view', '--json', PR_FIELDS], { cwd, env: { ...env, GH_PROMPT_DISABLED: '1', NO_COLOR: '1' }, timeout: 20000 });
  if (r.code !== 0) {
    const e = String(r.stderr || '');
    if (/no pull requests? found|no open pull requests?|no git remotes|not a git repository|none of the git remotes|no commits between|not on any branch/i.test(e)) return { pr: null };
    if (/gh auth login|not logged in|authentication|HTTP 401/i.test(e)) return { error: 'Sign in to GitHub with `gh auth login` in a terminal.', code: 'gh-signed-out' };
    return { error: words(e.trim().split('\n').pop(), 300) || 'GitHub did not answer.' };
  }
  try { return { pr: readPr(JSON.parse(r.stdout)) }; } catch { return { error: 'gh answered in a way y3kode could not read.' }; }
}

// A free folder under ~/y3k-code for this repository.
export function cloneDest(repo, base = cloneBase()) {
  const name = repo.split('/')[1].replace(/\.git$/, '');
  let d = join(base, name);
  for (let i = 2; existsSync(d); i++) d = join(base, `${name}-${i}`);
  return d;
}

export async function clone({ env = process.env, repo, dest } = {}) {
  if (!REPO_RE.test(String(repo || ''))) return { error: 'That is not a GitHub repository name (owner/name).' };
  const st = await ghStatus(env);
  if (!st.installed) return { error: 'GitHub CLI (gh) is not installed.', code: 'no-gh' };
  const base = cloneBase();
  const target = dest || cloneDest(repo, base);
  if (!(target === base || target.startsWith(base + sep)) || existsSync(target)) return { error: 'Clones go into a new folder inside ~/y3k-code.' };
  mkdirSync(base, { recursive: true });
  const r = await run(st.bin, ['repo', 'clone', repo, target], { env, timeout: 15 * 60 * 1000 });
  if (r.code !== 0) return { error: r.stderr.trim().split('\n').pop()?.slice(0, 300) || 'The clone failed.' };
  return { path: target };
}
