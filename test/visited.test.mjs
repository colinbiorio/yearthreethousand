// WORLDS ONE HAS BEEN TO (src/game/space/visited.mjs): the first way takes the time it takes, the way back a few seconds
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as V from '../src/game/space/visited.mjs';
import { C, createSol } from '../src/game/space/sol.mjs';
import { along, cleanFlight, createFlight, depart, GATHER, keepFlight, standOff } from '../src/game/space/flight.mjs';
import { createCross, stepCross } from '../src/game/stars/cross.mjs';
import { waysFrom } from '../src/game/space/lead.mjs';
let n = 0; const ok = (name, f) => { f(); n += 1; console.log(`  ✓ ${name}`); }, read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), MS = Date.parse('-000973-03-01T00:00:00Z'), none = V.readWorlds(null);
const sol = createSol(); sol.update(MS); const place = (id, t) => { sol.update(t); const q = [...sol.by[id].at]; sol.update(MS); return q; }, from = [sol.by.earth.at[0] + 20000, sol.by.earth.at[1], sol.by.earth.at[2]];

ok('nobody has been anywhere but the Earth, until they have', () => {
  assert.ok(V.quickTo(none, 'sol/earth')); assert.ok(!V.quickTo(none, 'sol/mars')); assert.ok(!V.knowsStar(none, 'hr1084')); assert.ok(V.knowsStar(none, 'sol'));
  const a = V.beenTo(none, 'sol/mars', { t: 5, name: 'Mars' }); assert.ok(V.quickTo(a, 'sol/mars')); assert.ok(!V.quickTo(a, 'sol/moon')); assert.ok(!V.quickTo({ ...a, slow: true }, 'sol/mars')); assert.ok(!V.quickTo(none, 'sol/mars'));
  assert.ok(!V.knows(a, 'constructor')); assert.ok(!V.knows(a, 'sol/constructor'));
});
ok('where one stood is kept when one is back in orbit, and its star\'s name too', () => {
  let w = V.beenTo(none, 'hr1084/b5', { t: 1, name: 'Ran b V', star: 'Ran' }); w = V.beenTo(w, V.groundWorld('hr1084/b5'), { t: 2, name: 'Ran b V', g: [1, 2, 3] }); w = V.beenTo(w, 'hr1084/b5', { t: 3, name: 'Ran b V', star: 'Ran' });
  assert.deepEqual(w.list['hr1084/b5'], { t: 3, name: 'Ran b V', star: 'Ran', g: [1, 2, 3] }); assert.ok(V.knowsStar(w, 'hr1084')); assert.deepEqual(V.readWorlds(JSON.stringify(w)), w);
  assert.equal(V.groundWorld('mars'), 'sol/mars'); assert.equal(V.bodyIn('sol/mars'), 'mars'); assert.equal(V.bodyIn('hr1084/b5'), 'hr1084/b5'); assert.equal(V.visitedList(V.beenTo(w, 'sol/moon', { t: 9, name: 'Moon' }))[0].key, 'sol/moon');
});
ok('what is kept is not believed when it is not what it should be, and does not grow without end', () => {
  for (const bad of ['', '{', '[]', '7', '{"list":[]}', '{"list":{"sol/mars":null,"../x":{"t":1,"name":"x"},"sol/a":{"t":"1","name":"x"},"sol/b":{"t":1}}}']) assert.deepEqual(V.readWorlds(bad).list, {}, bad);
  const r = V.readWorlds('{"list":{"sol/mars":{"t":1,"name":"<b>Mars","g":[99,0,0]}}}').list['sol/mars']; assert.equal(r.name, 'bMars'); assert.equal(r.g, undefined);
  let w = none; for (let i = 0; i < V.MOST + 5; i += 1) w = V.beenTo(w, `sol/x${i}`, { t: i + 1, name: 'x' }); assert.equal(Object.keys(w.list).length, V.MOST); assert.ok(!w.list['sol/x0']);
});
ok('ways flown before this was made count: those that were flown to their end', () => {
  const w = V.fromLog(none, [{ star: 'sol', from: 'earth', to: 'mars', left: MS - 9e6, arrives: MS - 8e6 }, { star: 'sol', from: 'moon', to: 'neptune', left: MS - 5, arrives: MS + 1e7 }, { star: 'sol', from: 'mars', to: 'venus', left: MS - 9e6, arrives: MS - 8e6, off: true }, { star: 'hr1084', from: '', to: 'b', left: 1, arrives: 2 }], MS, 1e12, sol.by);
  assert.deepEqual(Object.keys(w.list).sort(), ['sol/mars', 'sol/moon']);
});
ok('the first way to a far world is light\'s own; the way back is the same few seconds, however far', () => {
  for (const id of ['moon', 'mars', 'neptune']) {
    const slow = depart(place, sol, from, id, MS), J = depart(place, sol, from, id, MS, V.BACK); assert.ok(slow.arrives - slow.left >= 1000 * slow.long / C); assert.equal(J.arrives - J.left, V.BACK); assert.equal(J.left, MS + GATHER);
    let was = -1; for (let t = J.left; t <= J.arrives; t += 25) { const a = along(J, t); assert.ok(a.gone >= was && a.gone <= J.long * (1 + 1e-9), id); was = a.gone; } assert.ok(along(J, J.arrives).done);
    assert.ok(along(J, J.left + 60).gone < standOff(sol.by.earth) * 2, 'it draws away gently'); assert.ok(along(J, J.arrives - 60).rest < standOff(sol.by[id]) * 3, 'and comes in gently');
  }
});
ok('a quick way is no way of light: left in the middle of one, it is not taken up again as if it were', () => { const F = createFlight({}); F.journey = depart(place, sol, from, 'neptune', MS, V.BACK); assert.equal(cleanFlight(JSON.parse(JSON.stringify(keepFlight(F))), sol).journey, null); });
ok('back to another star in some seconds; the first way there still waits for its worlds', () => {
  const run = (o, made) => { const c = createCross([0, 0, 0], [3, 0, 0], o); let t = 0; while (stepCross(c, 1 / 30, made(t), made(t) >= 1) !== 'there' && t < 200) t += 1 / 30; return t; };
  assert.ok(run({ quick: true, swift: true }, () => 1) < 8); assert.ok(run({ quick: true }, () => 1) > 13); assert.ok(run({}, (t) => Math.min(1, t / 40)) > 40);
});
ok('their AI knows that the way back is short', () => { const a = waysFrom('earth', MS), b = waysFrom('earth', MS, ['saturn', 'nonsense']); assert.ok(a.way.saturn > 30); assert.ok(b.way.saturn < 1); assert.equal(b.way.neptune, a.way.neptune); });
ok('it is kept in this browser and sent nowhere; the front door\'s own word is left alone', () => {
  assert.doesNotMatch(read('src/game/space/visited.mjs'), /fetch\(/); assert.doesNotMatch(read('server.mjs'), /y3k\.worlds/); assert.match(read('src/doorstep.js'), /BEEN = 'y3k\.been'/); assert.match(read('src/show.mjs'), /BEEN_KEY = 'y3k\.shown'/);
});
console.log(`visited: ${n} checks passed`);
