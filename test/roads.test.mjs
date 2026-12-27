// THE ROADS OF THE WANDERERS (src/game/space/roads.mjs, roads.js): where a planet stood on the nights before, one bead more each night
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../src/game/space/roads.mjs';
import { horizonMatrix, sky } from '../src/game/solar/ephemeris.js';
import * as T from '../src/there.mjs';
let n = 0; const ok = (name, f) => { f(); n += 1; console.log(`  ✓ ${name}`); }, at = (s) => Date.parse(s), read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], apart = (a, b) => (Math.acos(Math.min(1, dot(a, b))) * 180) / Math.PI, LAT = -31.55, LON = 159.08, NOW = at('2025-01-12T11:00:00Z');

ok('they turn when the almanacs say they turned', () => {
  for (const [id, from, when, back] of [['mars', '2024-11-20', '2024-12-06T23:33Z', false], ['mars', '2025-01-05', '2025-02-24T02:00Z', true], ['jupiter', '2024-09-01', '2024-10-09T07:05Z', false], ['jupiter', '2024-11-01', '2025-02-04T09:40Z', true],
    ['saturn', '2025-06-01', '2025-07-13T04:07Z', false], ['venus', '2025-02-01', '2025-03-02T00:36Z', false], ['venus', '2025-03-20', '2025-04-13T01:02Z', true], ['mercury', '2025-03-01', '2025-03-15T06:46Z', false]]) {
    const t = R.turns(id, at(from)); assert.equal(t.back, back, id); assert.ok(Math.abs(t.at - at(when)) < 3 * 3600000, `${id}: ${new Date(t.at).toISOString()}`);
  }
});
ok('tonight\'s bead is where the planet itself is drawn, the Moon\'s too', () => {
  const S = sky(LAT, LON, NOW, {}, { refraction: false }), H = horizonMatrix(LAT, LON, NOW);
  for (const id of Object.keys(R.ROADS)) { const b = R.road(id, LAT, LON, NOW).find((x) => x.n === 0).way, e = [0, 3, 6].map((k) => H[k] * b[0] + H[k + 1] * b[1] + H[k + 2] * b[2]); assert.ok(apart(e, [S[id].east, S[id].north, S[id].up]) < 0.02, id); }
});
ok('tomorrow the road is one bead longer, and none of the others has moved', () => {
  for (const id of Object.keys(R.ROADS)) { const a = R.road(id, LAT, LON, NOW), b = R.road(id, LAT, LON, NOW + R.ROUND); assert.equal(a.length, R.ROADS[id].back + R.ROADS[id].on + 1); for (let i = 1; i < a.length; i += 1) assert.ok(apart(a[i].way, b[i - 1].way) < 0.01, `${id} ${i}`); }
});
ok('the Moon\'s beads are lit as they were: near full at the full, dark at the new', () => {
  const lit = (b) => (1 - dot(b.way, b.sun)) / 2, r = R.road('moon', LAT, LON, at('2025-01-13T22:00:00Z')); assert.ok(lit(r.find((b) => b.n === 0)) > 0.99); assert.ok(lit(r[0]) < 0.05); assert.ok(lit(r.find((b) => b.n === -7)) > 0.3 && lit(r.find((b) => b.n === -7)) < 0.75);
});
ok('what is said of them is so', () => {
  assert.match(R.roadWords('mars', NOW), /^Mars, .* last 160 nights .* one bead more · it is going back, for the Earth is overtaking it, and turns in 43 nights$/); assert.match(R.roadWords('venus', at('2025-03-10')), /it is overtaking the Earth/); assert.match(R.roadWords('moon', NOW), /full tomorrow night/);
  assert.match(R.inviteTo({ mars: [0, 0.4, -0.9], moon: [1, 0.3, 0] }, [0, 0, -1]), /^Mars is up, ahead of you/); assert.match(R.inviteTo({ moon: [0.95, 0.3, 0] }, [0, 0, -1]), /to your right/); assert.match(R.inviteTo({ saturn: [-0.8, 0.55, 0] }, [0, 0, -1]), /high to your left/); assert.equal(R.inviteTo({ mars: [0, 0.05, -1] }, [0, 0, -1]), '');
});
ok('its AI is told which one they look at, in our words only, and nothing of it is kept', () => {
  const w = T.skyWords(R.roadNews('mars', NOW)); assert.match(w, /they are looking at Mars.*going backward now.*turns forward again in 4\d days/); assert.match(T.skyWords(R.roadNews('moon', NOW)), /full in 2\d* (days|hours)|full in \d+ hours/); assert.equal(T.skyLine(R.roadNews('mars', NOW)), '');
  for (const f of ['src/game/space/roads.js', 'src/game/space/roads.mjs']) assert.doesNotMatch(read(f), /storage|fetch\(|Date\.now|Math\.random/);
});
ok('nobody is told to look at a planet behind cloud', () => { assert.match(read('src/game/space/roads.js'), /!invited && !over/); assert.match(read('src/game/view.js'), /T\.over = \(weatherHere\(\)\?\.cloud/); });
ok('only by night, on the Earth, and a city that names a planet does not talk over its road', () => { assert.match(read('src/game/space/heavens.js'), /roads = abroad \? null : createRoads/); assert.match(read('src/game/space/heavens.js'), /if \(name !== 'night' \|\| !points\.visible\) roads\.stand\(null\)/); assert.match(read('src/game/city/night.js'), /H\.roads\?\.id !== o\.id/); });
console.log(`roads: ${n} checks passed`);
