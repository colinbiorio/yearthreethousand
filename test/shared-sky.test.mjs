// What others have lit: seen by the next traveller, with the day and never who; and nothing of it about the Earth.
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createUniverse, LEAST } from '../src/universe.mjs';
import { createEarthLight } from '../src/game/earth/light.mjs';
import { groundsFrom, litWords, newsOf, newsWords, readHeard, spotWords, toldFrom } from '../src/game/stars/shared.mjs';
let n = 0; const ok = async (name, f) => { await f(); n++; console.log('  ✓', name); };
const dir = mkdtempSync(join(tmpdir(), 'shared-')), DAY = 86400000; let t = Date.UTC(2026, 11, 27, 13, 5);

await ok('one lights a star, and the next is told which and on what day, and no more', async () => {
  const U = createUniverse({ dir, now: () => t, seed: () => 7 }); assert.deepEqual(U.list(), { lit: [], days: [], near: [] });
  const w = await U.cross('hr7001', '', 'here'); t += LEAST.forming + 1; assert.ok((await U.arrive('hr7001', w.ticket, 'here')).first); const l = U.list(); assert.deepEqual(l, { lit: ['hr7001'], days: [Date.UTC(2026, 11, 27) / 1000], near: [] });
  const k = toldFrom(l); assert.ok(k.lit.has('hr7001')); assert.equal(litWords('hr7001', k), 'lit by somebody, 27 December 2026'); assert.equal(litWords('hr7001', k, { hr7001: l.days[0] }), 'lit by you, 27 December 2026'); assert.equal(litWords('hr5459', k), ''); await U.save();
});
await ok('news is said once, and never of one\'s own', () => {
  const k = toldFrom({ lit: ['hr7001', 'hr5459', 'hr8728', 'hr7557', 'hr7924'], days: [], near: [] }), h = new Set(['hr7001']);
  assert.match(newsWords(k, null), /^5 stars have been lit so far/); assert.match(newsWords(toldFrom({}), null), /no star has been lit yet/); assert.equal(newsWords(toldFrom({ lit: ['hr7001'] }), null, { hr7001: 1 }), '');
  assert.equal(newsWords(k, new Set(k.lit)), ''); assert.deepEqual(newsOf(k, h, { hr5459: 1 }), ['hr8728', 'hr7557', 'hr7924']); assert.match(newsWords(k, h), /^since you were last here, .+, .+, .+ and 1 more have been lit$/); assert.match(newsWords(toldFrom({ lit: ['hr7001'] }), new Set(), {}, true), /^somebody has lit Vega · its worlds are there/);
});
await ok('where somebody has stood on a world is told, to the day; on the Earth never', async () => {
  const L = createEarthLight({ dir }), at = Date.UTC(2026, 11, 27, 9, 41, 7); L.arrive(40, 10, 'earth', at); L.arrive(0.7, 23.5, 'moon', at); L.arrive(26, 4, 'moon', at + DAY); L.arrive(10, 5, 'mars', at); L.arrive(3, 4, 'hr7001/b', at, 6e6);
  const g = L.grounds('sol'); assert.deepEqual(Object.keys(g).sort(), ['mars', 'moon']); assert.equal(g.moon.length, 2); assert.ok(g.moon[0][2] > g.moon[1][2], 'the newest first'); for (const x of g.moon) assert.equal(x[2] % 86400, 0);
  assert.deepEqual(Object.keys(L.grounds('hr7001')), ['b']); assert.deepEqual(L.grounds('hr700'), {}); assert.equal(L.grounds('sol', 1).moon.length, 1); const o = groundsFrom(g); assert.equal(o.moon.length, 2); assert.match(spotWords(o.moon[0]), /^26\.0° N, \d+\.\d° E$/); await L.save();
});
await ok('what comes back broken is let go of', () => {
  assert.equal(toldFrom({ lit: ['<b>', 7, 'sol', 'constructor'], days: 'x', near: [null, '__proto__'] }).lit.size, 0); assert.deepEqual(groundsFrom({ moon: [['a', 1, 2], [95, 0, 1], [1, 2]], '<i>': [[1, 2, 3]] }), { moon: [] }); assert.deepEqual(groundsFrom(null), {});
  assert.equal(readHeard('{'), null); assert.equal(readHeard(null), null); assert.deepEqual([...readHeard('["hr7001","<x>",3]')], ['hr7001']);
});
await ok('an old city, whose tell is for its gods, is never written out as a notice', () => {
  const view = readFileSync(new URL('../src/game/view.js', import.meta.url), 'utf8'), line = view.split('\n').find((l) => l.includes('V.tell(K.body.p)')); assert.ok(line, 'the ring is not told of');
  const said = [], run = new Function('V', 'K', 'paused', 'say', line); for (const back of [{ at: 'way', gods: [] }, null, '', 'first lit']) run({ tell: () => back }, { body: { p: [0, 0, 0] } }, false, (t) => said.push(t)); assert.deepEqual(said, ['first lit']);
});
rmSync(dir, { recursive: true, force: true }); console.log(`shared sky: ${n} checks passed`); process.exit(0);
