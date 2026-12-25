// WHAT A REAL CLAUDE AT WORK IN KODE SHOWED (27 Dec 2026, y3kode 0.3.72), on the page. Run:  node test/kode-moves-in.test.mjs
//   Its memory's meter moves as it works; making room is said while it happens; the room's own ask to make room is not
//   drawn as the person's words; and there is a way back to the newest line. (The engine's half: test/threads.test.mjs.)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installDom } from './fakes/mini-dom.mjs';
installDom();
const { createState, apply, nowDoing, grown } = await import('../src/code/state.js');
const { renderItem } = await import('../src/code/render/items.js');
let n = 0; const ok = async (name, fn) => { await fn(); n++; console.log('  ✓ ' + name); };
const view = readFileSync(new URL('../src/code/code-view.js', import.meta.url), 'utf8');
const begun = () => { const S = createState(); let seq = 0; const go = (e) => apply(S, { sid: 's1', seq: ++seq, t: 1000 + seq, ...e }); go({ type: 'session.started', provider: 'claude', cwd: '/r' }); go({ type: 'turn.started', turnId: 1 }); go({ type: 'session.state', state: 'running' }); return { S, go, s: () => S.sessions.get('s1') }; };

console.log('kode, moved into:');
await ok('a step\'s own count goes to the conversation\'s part, and comes off what is left', () => {
  const { go, s } = begun();
  go({ type: 'usage.context', used: 50000, limit: 200000, percent: 25, threshold: 167000, breakdown: [{ name: 'System prompt', tokens: 4000 }, { name: 'Messages', tokens: 46000 }, { name: 'Free space', tokens: 117000, kind: 'free' }] });
  go({ type: 'usage.context', used: 150000, limit: 200000, percent: 75, source: 'step' });
  const c = s().usage.context; assert.deepEqual([c.used, c.percent, c.threshold], [150000, 75, 167000]); assert.deepEqual(c.breakdown.map((p) => p.tokens), [4000, 146000, 17000]);
  assert.equal(grown({ used: 10, breakdown: [{ name: 'x', kind: 'free', tokens: 5 }] }, { used: 100, limit: 200, percent: 50 }).breakdown[0].tokens, 0, 'never under nothing');
  assert.equal(grown(null, { used: 100, limit: 200, percent: 50 }).used, 100, 'before anything was asked');
});
await ok('making room is said from its beginning to its end, and not after a turn is over', () => {
  const { go, s } = begun();
  go({ type: 'compact.started' }); assert.equal(nowDoing(s()), 'Making room in its memory');
  go({ type: 'compact', trigger: 'auto', preTokens: 160000 }); assert.notEqual(nowDoing(s()), 'Making room in its memory');
  go({ type: 'compact.started' }); go({ type: 'turn.ended', turnId: 1 }); assert.equal(s().makingRoom, 0);
});
await ok('the room\'s own ask to make room is a note, and what a person types is their words', () => {
  const focus = /const COMPACT_FOCUS = '((?:[^'\\]|\\.)*)'/.exec(view)?.[1] || /COMPACT_FOCUS = `([^`]*)`/.exec(view)?.[1]; assert.ok(focus);
  const el = (text) => renderItem({ kind: 'user', uid: 1, text, at: 1 }, { companionName: 'Orion', agentName: 'Claude' });
  const note = el('/compact ' + focus); assert.match(note.className, /\bsys\b/); assert.ok(!note.textContent.includes(focus.slice(0, 40)));
  assert.match(el('/compact the garden').className, /\bus\b/);
});
await ok('away from the newest line there is a way back, and the layout moving the view is not a reader going up', () => {
  assert.match(view, /ui\.below\.addEventListener\('click', \(\) => \{ pin\(\); ui\.below\.hidden = true; \}\);/);
  assert.match(view, /if \(d < -0\.5 && atBottom && sized && !handUp && Date\.now\(\) - handAt > 1500\) \{ if \(gap >= 2\) pin\(\); return; \}/);
});
console.log(`\n${n} passed`);
