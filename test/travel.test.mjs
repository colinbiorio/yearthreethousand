// TRAVEL: THE THREE PLACES (Colin, 18 Nov 2026: "i want a screen that let's you
// travel between all three that is available from each!"). src/travel.js is
// the same file on yearthreethousand, univispira and airden; the three stars at
// the top bar's left end open it here. Orion's belt since 27 Dec 2026. Run: node test/travel.test.mjs
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BELT, ICON, PLACES, beltIn, hereOf, smallStars } from '../src/travel.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
let passed = 0;
const ok = (name, fn) => { fn(); passed += 1; console.log('  ✓ ' + name); };

ok('three places, left to right by the alphabet with univispira at the heart, each at its own domain', () => {
  assert.deepEqual(PLACES.map((p) => p.id), ['airden', 'univispira', 'y3k']);
  assert.deepEqual(PLACES.map((p) => p.name), PLACES.map((p) => p.name).sort());
  assert.deepEqual(PLACES.map((p) => p.url), ['https://4irden.com', 'http://univispira.org', 'https://yearthreethousand.com']);
  for (const p of PLACES) { assert.ok(p.name && p.line && p.host); assert.equal(new URL(p.url).hostname, p.host); }
});
ok('the page knows which of the three it is (www or not); anywhere else is none of them', () => {
  assert.equal(hereOf('yearthreethousand.com'), 'y3k');
  assert.equal(hereOf('www.univispira.org'), 'univispira');
  assert.equal(hereOf('4irden.com'), 'airden');
  assert.equal(hereOf('localhost', '/Users/someone/y3k-code/univispira-org/index.html'), 'univispira', 'a local copy of the univispira site');
  assert.equal(hereOf('example.com'), null);
});
ok('the belt is Orion\'s: three stars rising to the right, whole and apart in any window', () => {
  assert.ok(BELT[0][0] < 0 && BELT[0][1] < 0 && BELT[2][0] > 0 && BELT[2][1] > 0, 'Alnitak low on the left, Mintaka high on the right');
  for (const [w, h] of [[1440, 800], [2560, 1300], [820, 1180], [390, 844], [320, 568], [844, 390]]) {
    const { stars } = beltIn(w, h);
    for (const s of stars) assert.ok(s.x > 44 && s.x < w - 44 && s.y > 44 && s.y < h - 70, `a star is off a ${w}x${h} window`);
    for (const i of [0, 1]) assert.ok(Math.hypot(stars[i + 1].x - stars[i].x, stars[i + 1].y - stars[i].y) > 80, `two stars share a thumb at ${w}x${h}`);
  }
});
ok('the small stars are the same sky every time, and none is as bright or as large as the three', () => {
  const a = smallStars(1440, 800, beltIn(1440, 800)), b = smallStars(1440, 800, beltIn(1440, 800));
  assert.deepEqual(a, b); assert.equal(a.length % 8, 0); assert.ok(a.length / 8 > 2000);
  for (let i = 0; i < a.length; i += 8) assert.ok(a[i + 2] < 3 && a[i + 3] <= 1.5);
  assert.ok(smallStars(5120, 2880, beltIn(5120, 2880)).length / 8 < 21000, 'a very large window does not cost without end');
});
const t = read('src/travel.js');
ok('the screen: a dialog; a name shows only for the star you are near; Escape goes back one step; the keys stay inside', () => {
  assert.match(t, /wrap\.setAttribute\('role', 'dialog'\);\n\s+wrap\.setAttribute\('aria-modal', 'true'\);/);
  assert.match(t, /\.yt-label \{[^}]*opacity: 0;/);
  assert.match(t, /const on = at < 0 && \(i === over \|\| i === focused\);/);
  assert.match(t, /b\.setAttribute\('aria-label', p\.id === here \? p\.name \+ ', you are here' : p\.name\);/);   // a screen reader is told without coming near
  assert.match(t, /if \(at >= 0 && !card\.hidden\) home\(\); else closeTravel\(\); return;/);
  assert.match(t, /if \(e\.key !== 'Tab'\) return;/);
});
ok('nobody leaves without being asked: a star is flown into and only its card holds the link; the star you are in brings you back', () => {
  assert.equal((t.match(/location\.href = /g) || []).length, 1);
  assert.match(t, /go\.addEventListener\('click', \(e\) => \{\n\s+if \(e\.button \|\| e\.metaKey \|\| e\.ctrlKey \|\| e\.shiftKey \|\| e\.altKey\) return;/);
  assert.match(t, /if \(p\.id === here\) \{ closeTravel\(\); return; \}/);
  assert.match(t, /if \(ev\.persisted\) closeTravel\(\);/);
});
ok('self-contained, still for whoever asks for less motion, and a sky without WebGL', () => {
  const code = t.replace(/^\s*\/\/.*$/gm, '');
  assert.ok(!/https?:\/\/(?!4irden\.com|yearthreethousand\.com|univispira\.org|www\.w3\.org)[a-z]/i.test(code), 'nothing fetched from anywhere but the three');
  assert.ok(!/fetch\(|import\(|<img|url\(/.test(t), 'no fetch, no pictures, no fonts of its own');
  assert.match(t, /if \(still \|\| !sky\) \{ zoom = 1; from = 1; land\(\); \}/);
  assert.match(t, /if \(!sky\) \{ flat\(\); return; \}/);
  assert.ok(!/backdrop-filter/.test(t), 'a blur of the live page behind it is what made Firefox slow');
});
ok('the belt at the top bar\'s left end opens it, drawn as travel.js draws it (a local airden, for working on both, still goes straight there)', () => {
  const portal = read('src/portal.js'), html = read('index.html');
  assert.match(portal, /^import \{ openTravel \} from '\.\/travel\.js';$/m);
  assert.match(portal, /const open = \(\) => \(HOME === DEFAULT_HOME \? openTravel\(\) : go\(\)\);\n\s+el\.addEventListener\('click', open\);/);
  assert.match(html, /<button id="portal" class="portal" type="button" aria-label="Travel: airden, univispira, yearthreethousand" title="Travel: airden, univispira">/);
  assert.ok(html.includes(ICON.map((d) => `<path d="${d}"/>`).join('')), 'the mark on the bar is not the belt of travel.js');
});

console.log(`\n${passed} checks passed.`);
