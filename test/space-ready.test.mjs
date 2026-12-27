// space opens without a stop: what it is seen with is made while the ship still climbs, a little of it in a frame
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let n = 0; const ok = (name, f) => { f(); n += 1; console.log('ok', name); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), view = read('src/game/view.js'), space = read('src/game/space/space.js'), draw = read('src/game/space/draw.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };

ok('it is made in steps, and all at once only where nobody made it beforehand', () => {
  const g = cut(space, 'export function* fitting(', '\nfunction fitted('); assert.ok(g.match(/yield;/g).length >= 4); assert.match(g, /createSky3\(/); assert.match(g, /PMREMGenerator/); assert.match(g, /arts\[kind\]\(/);
  assert.match(space, /const kit = K9 \|\| fitted\(\{/); assert.equal(space.match(/createSky3\(\{/g).length, 1);
});
ok('a ship other than the one got ready, or one that looks otherwise, is made again', () => {
  assert.match(space, /kit\.kind !== sh\.kind \|\| kit\.look !== JSON\.stringify\(look\(sh\.kind\) \?\? null\)/);
});
ok('the ship, the suit and the sky have their programs before space is opened', () => {
  const o = cut(view, 'function outfit(kind)', '\n  async function leaveAir('), l = cut(view, 'async function leaveAir(', '\n  // out of space:');
  assert.match(o, /sealed: true/); assert.match(o, /ready\(K\.renderer, f\.kit\.scene, f\.kit\.camera, \{ others: \[\(f\.body \|\| K\.figure\)\.group\]/); assert.match(o, /ready\(K\.renderer, f\.kit\.sky\.scene, f\.kit\.sky\.cam/);
  assert.ok(l.indexOf('await outfit(') < l.indexOf('make({ kit')); assert.ok(l.indexOf('await outfit(') < l.indexOf('const from = '), 'where the ship is, is read when space opens, not before');
});
ok('what was got ready is let go when they stay down, or leave the game', () => {
  assert.match(view, /\(fitIdle \+= dt\) > 30\) unfit\(\)/); assert.match(view, /endSpace\(true\); unfit\(\);/); assert.match(view, /if \(!alive\(\)\) unfit\(f\);/);
});
ok('the rings of lit stars have their program before the first star is lit', () => assert.match(draw, /\n {2}lights\(\[\]\);\n/));
ok('asked for from the map after flying home, it stays in space', () => {
  assert.match(space, /low9 = !from && F && !F\.journey && kept\?\.in === false && sys\.by\[F\.near\]\.solid && len\(F\.rel\) - sys\.by\[F\.near\]\.r < 22 \?/); assert.match(space, /if \(!F \|\| low9\) \{ const b = low9 \|\| earth/);
});
console.log(`space ready: ${n} checks`);
