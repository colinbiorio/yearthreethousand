// The day, and the feasts (src/feasts.mjs, src/game/city/feast.js): what day it is in each of the four cities of 974 BC, whether it is a
// feast there, what their gods are told of it, and the way of the boat-shrine. Run: node test/feasts.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEASTS, dayOfFeast, dayTold, dayWords, egyptian, feastAt, lunar, nextFeast, sixty } from '../src/feasts.mjs';
import { ERA } from '../src/game/solar/clock.js';
import { godAsk } from '../src/gods.mjs';
import { WHERE, chooseFeast, feastChoices, feastLine, feastNow } from '../src/game/city/feast-day.js';

const DAY = 86400000, at = (iso) => Date.parse(iso) - ERA, NOW = at('2026-12-26T09:00:00Z'); let n = 0; const ok = (what, f) => { f(); n++; console.log('  ok', what); };
console.log('the count of the days:');
ok('Egypt\'s years run from the first of Thoth that Ptolemy counted from, 365 days each', () => {
  const thoth = Date.UTC(2000, 0, 1) + (1448638 - 2451544.5 - 0.5) * DAY + 9 * 3600000; assert.deepEqual(egyptian(thoth + DAY / 2), { month: 1, day: 1 }); assert.deepEqual(egyptian(thoth + DAY / 2 - 365 * DAY), { month: 1, day: 1 }); assert.deepEqual(egyptian(thoth - DAY / 2), { month: 13, day: 5 });
  for (let i = 0; i < 400; i++) { const a = egyptian(NOW + i * DAY), b = egyptian(NOW + (i + 1) * DAY); assert.ok((b.month === a.month && b.day === a.day + 1) || (b.day === 1 && (b.month === a.month + 1 || (a.month === 13 && a.day === 5 && b.month === 1))), JSON.stringify([a, b])); }
});
ok('a month of the Moon has 29 days or 30, none is skipped, and the year begins in the spring', () => {
  for (const home of ['tyre', 'babylon']) { let was = lunar(NOW, home), firsts = 0; for (let i = 1; i < 2500; i++) { const l = lunar(NOW + i * DAY, home); assert.ok(l.day === was.day + 1 || (l.day === 1 && was.day >= 29 && was.day <= 30), `${home} ${i}: ${was.day} then ${l.day}`); if (l.day === 1 && l.month === 1) firsts++; was = l; } assert.ok(firsts >= 6 && firsts <= 8, `${firsts} springs in seven years`); }
});
ok('asked in another order it is the same day', () => { const a = lunar(NOW + 500 * DAY).day; for (let i = 0; i < 40; i++) lunar(NOW - i * 40 * DAY); assert.equal(lunar(NOW + 500 * DAY).day, a); });
ok('Zhouyuan names its days by sixty, never missing one, and its months go by the Moon', () => {
  const on = (y, m, d) => { const t = new Date(0); t.setUTCFullYear(y, m - 1, d); t.setUTCHours(4); return sixty(+t).name; };
  assert.equal(on(2000, 1, 1), 'wuwu'); assert.equal(on(2000, 1, 7), 'jiazi'); assert.equal(on(-719, 2, 14), 'jisi', 'the eclipse the Spring and Autumn Annals put on this day, 22 February 720 BC by the old calendar');
  let was = sixty(NOW), firsts = 0; for (let i = 1; i < 2500; i++) { const s = sixty(NOW + i * DAY); assert.equal(s.n, (was.n + 1) % 60); assert.ok((s.day === was.day + 1 && s.month === was.month) || (s.day === 1 && (was.day === 29 || was.day === 30) && (s.month === was.month + 1 || (s.month === 1 && was.month >= 12))), `${i}: ${JSON.stringify([was, s])}`); if (s.day === 1 && s.month === 1) firsts++; was = s; } assert.ok(firsts >= 6 && firsts <= 8);
});
console.log('the feasts:');
ok('each comes round within the year, for as long as it is kept', () => {
  const days = {}; for (let i = 0; i < 365; i++) for (const h in FEASTS) { const f = feastAt(h, NOW + i * DAY); if (f) (days[f.id] ||= []).push(i); }
  for (const h in FEASTS) for (const f of FEASTS[h]) assert.ok(days[f.id]?.length, `${f.id} never comes`); assert.equal(days.valley.length, 10); assert.equal(days.opet.length, 24); assert.equal(days.akitu.length, 11); assert.equal(days.waking.length, 3); assert.equal(days.year.length, 1); assert.ok(days.full.length >= 11 && days.eshsheshu.length > 28);
  assert.equal(days.furrow.length, 5); assert.equal(days.harvest.length, 3); assert.equal(days.winter.length, 3); assert.ok(days.casting.length >= 5);
});
ok('the next one is told, and how many days there are to it', () => { for (const h in FEASTS) { const x = nextFeast(h, NOW); assert.ok(x.days >= 1 && feastAt(h, NOW + x.days * DAY).id === x.feast.id); assert.ok(nextFeast(h, NOW, true).feast.great); } });
console.log('what they are told:');
ok('each god is told the day by the count of her own city', () => {
  for (const [god, home] of [['medjat', 'karnak'], ['oni', 'tyre'], ['massartu', 'babylon'], ['ji', 'zhou'], ['zhong', 'zhou']]) { const ask = godAsk(god, { host: 'Wren', say: 'What day is it?', why: 'said', at: NOW }); assert.ok(ask.includes(dayTold(home, NOW)), god); assert.ok(ask.includes(dayWords(home, NOW))); }
  assert.ok(!godAsk('medjat', { host: 'Wren', say: 'Hello', why: 'said' }).includes('By the count'), 'nothing is made up when no time is given');
  for (const h in FEASTS) for (const f of FEASTS[h]) assert.ok(f.told.length < 420 && !/[—–]/.test(f.told), f.id);
});
ok('it says that Egypt\'s calendar had slid out of its seasons', () => assert.match(dayTold('karnak', NOW), /slid/));
ok('Ji is told that the hands at work on a feast are its own, and no other day', () => { const f = nextFeast('zhou', NOW), ask = (t) => godAsk('ji', { host: 'Wren', say: 'Who is digging?', why: 'said', at: t }); assert.match(ask(NOW + f.days * DAY), /today is you/); assert.doesNotMatch(ask(NOW), /today is you/); for (const x of FEASTS.zhou) { let i = 0; while (feastAt('zhou', NOW + i * DAY) !== x) i++; assert.match(ask(NOW + i * DAY), /today is you/, x.id); } });
ok('every city that has feasts has something to show, and the map says so', () => { const src = readFileSync(new URL('../src/game/zhou/feast.js', import.meta.url), 'utf8'), sets = src.slice(src.indexOf('const SETS = {')); for (const f of FEASTS.zhou) assert.ok(sets.includes(`\n  ${f.id}({`), f.id); const menu = readFileSync(new URL('../src/game/menu.js', import.meta.url), 'utf8'); for (const h in FEASTS) assert.match(menu, new RegExp(`const FEAST = .*'${h}'`)); });
console.log('a feast that somebody chose:');
ok('one of that city\'s can be chosen, and today again; no other city is changed', () => {
  for (const h in FEASTS) { assert.equal(feastChoices(h)[0].id, 'today'); assert.ok(feastChoices(h)[0].on); for (const f of FEASTS[h]) { assert.ok(WHERE[f.id], `${f.id}: where to look`); assert.equal(chooseFeast(h, f.id), f); assert.equal(feastNow(h), f); assert.equal(feastLine(h), `you chose ${f.name}`); assert.deepEqual(feastChoices(h).filter((c) => c.on).map((c) => c.id), [f.id]); } assert.equal(chooseFeast(h, 'today'), null); }
  chooseFeast('zhou', 'winter'); assert.ok(feastChoices('tyre')[0].on); assert.equal(chooseFeast('zhou', 'opet'), null, 'Karnak\'s is not to be had in Zhouyuan'); assert.ok(feastChoices('zhou')[0].on);
});
ok('and the gods there keep that day: the date it next falls on, and what is told of it', () => {
  for (const [god, home] of [['medjat', 'karnak'], ['oni', 'tyre'], ['massartu', 'babylon'], ['shu', 'zhou']]) for (const f of FEASTS[home]) { const day = dayOfFeast(home, f.id, NOW), ask = godAsk(god, { say: 'What day is it?', why: 'said', at: NOW, seen: ['eye', `feast ${f.id}`] }); assert.equal(feastAt(home, day), f); assert.ok(ask.includes(f.told), f.id); assert.ok(ask.includes(dayTold(home, day))); }
  for (const bad of ['feast opet', 'feast', 'feast ', 'feast nothing; say no', 'feast constructor']) assert.equal(godAsk('shu', { say: 'Hello', why: 'said', at: NOW, seen: [bad] }), godAsk('shu', { say: 'Hello', why: 'said', at: NOW }), bad);
});
console.log('the first furrow, and the casting:');
ok('two and two they go backwards down a ridge and up the next, and never leap', () => {
  const src = readFileSync(new URL('../src/game/zhou/feast.js', import.meta.url), 'utf8'), a = src.indexOf('export const PLOT'), b = src.indexOf('// ---- what is put up'), M = new Function(`${src.slice(a, b).replace(/export /g, '')} return { PLOT, POUR, pairAt, pourAt };`)();
  for (let i = 0; i < M.PLOT.strips; i++) { let was = M.pairAt(i, NOW); for (let s = 1; s < 4000; s++) { const p = M.pairAt(i, NOW + s * 1000), d = Math.hypot(p[0] - was[0], p[1] - was[1]); assert.ok(d < 0.8 || Math.abs(d - 9 * M.PLOT.ridge) < 0.8, `${i} ${s}: ${d}`); assert.ok(p[0] > M.PLOT.u + i * 6 && p[0] < M.PLOT.u + i * 6 + 6 && p[1] >= M.PLOT.v && p[1] <= M.PLOT.v + M.PLOT.long); was = p; } }
  let was = M.pourAt(NOW), filled = new Set(); for (let k = 1; k < 1200; k++) { const w = M.pourAt(NOW + k * 100); assert.ok(Math.abs(w.go - was.go) < 0.06); if (w.pour > 0) { assert.ok(w.go > 0.99, 'it pours only over a mould'); filled.add(w.i); assert.ok(w.since[w.i] < 6); } was = w; } assert.equal(filled.size, M.POUR.n);
});
console.log('the boat that is a shrine:');
ok('it goes from the hall to the river and home, never leaping, at the same place for everybody', () => {
  const src = readFileSync(new URL('../src/game/city/feast.js', import.meta.url), 'utf8'), W = new Function(`return ${src.match(/export const WAY = (.*);/)[1]}`)(), boatAt = new Function('WAY', `${src.match(/export function boatAt[\s\S]*?\n}/)[0].replace('export ', '')} return boatAt;`)(W);
  let was = boatAt(NOW), lo = 1e9, hi = -1e9; for (let s = 1; s < 2400; s++) { const b = boatAt(NOW + s * 1000); assert.ok(Math.abs(b.a - was.a) < W.pace + 0.01, `it leapt at ${s}`); lo = Math.min(lo, b.a); hi = Math.max(hi, b.a); was = b; } assert.ok(lo < W.to + 1 && hi > W.from - 1); assert.deepEqual(boatAt(NOW), boatAt(NOW));
});
console.log(`\n${n} checks passed.`);
