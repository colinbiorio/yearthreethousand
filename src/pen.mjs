// HANDWRITING (27 December 2026). A real Claude was told of somebody who had been taught to write their name with a sparkler, and
// wrote a scene in which one writes it; but nothing on the stage could write, only letters that are there already, so its sparkler was
// a ball that left a smudge. This is the line a hand makes as it writes a word: small letters joined, as they are in a hand, capitals
// and figures with the pen lifted. A way like any other (holo.mjs), so whatever follows it writes.
// Every letter in hundredths: 0 is the line it stands on, 100 the height of a small letter, 200 of a tall one. ! is a corner, | lifts the pen.
const LOW = {      // how wide · the line · what is put to it when the word is done (a dot, a cross)
  a: [115, '80 80 50 100 15 75 10 35 35 2 70 30 82 95 82 35 95 2 115 15'], b: [90, '10 50 35 150 30 200 12 170 10 60 20 5 55 10 70 55 55 90 50 70 90 80'], c: [80, '75 80 50 100 15 75 10 30 40 0 80 20'],
  d: [120, '80 80 50 100 15 75 10 35 35 2 70 30 85 120 87 200 84 100 85 30 100 2 120 15'], e: [85, '10 30 50 55 65 85 42 100 15 70 15 25 45 0 85 20'], f: [80, '10 30 45 120 55 190 35 200 28 150 28 0 25 -80 40 -100 50 -60 35 0 80 20'],
  g: [110, '80 80 50 100 15 75 10 35 35 5 70 35 82 95 80 0 70 -80 40 -100 25 -70 60 -20 110 15'], h: [110, '10 50 35 150 30 200 12 160 10 70 10 0 15 60 45 100 70 80 72 20 88 0 110 15'], i: [65, '15 40 30 100 28 30 42 0 65 15', '30 142 33 150'],
  j: [60, '15 40 35 100 33 0 25 -80 0 -100 -10 -70 20 -20 60 15', '35 142 38 150'], k: [95, '10 50 35 150 30 200 12 160 10 70 10 0 15 55 50 100 65 80 20 50 50 30 70 2 95 15'], l: [60, '10 40 40 140 35 200 15 170 13 60 25 5 60 15'],
  m: [138, '8 50 15 100 15 0 20 65 42 100 58 75 58 0 64 65 86 100 102 75 103 20 116 0 138 15'], n: [105, '8 50 15 100 15 0 20 65 48 100 67 75 68 20 82 0 105 15'], o: [100, '55 100 20 85 10 40 40 0 75 35 65 90 50 95 70 80 100 85'],
  p: [105, '10 50 20 100 20 0 18 -100 20 0 30 80 60 100 80 60 60 8 30 10 70 0 105 15'], q: [115, '80 80 50 100 15 75 10 35 35 5 70 35 82 95 80 -20 82 -100 100 -80 90 -20 115 15'], r: [90, '10 50 20 108 35 92 60 92 58 40 68 2 90 15'],
  s: [85, '15 40 42 105 50 70 65 30 40 0 12 12 45 2 85 15'], t: [70, '10 40 35 160 30 80 30 20 45 0 70 15', '5 115 60 118'], u: [108, '10 60 15 100 15 30 35 0 60 25 72 100 72 30 86 0 108 15'], v: [100, '10 70 20 100 30 50 42 2 65 60 68 100 75 82 100 85'],
  w: [130, '10 60 15 100 15 30 32 0 52 30 58 90 58 30 75 0 98 35 100 100 108 82 130 85'], x: [90, '10 70 25 100 45 50 65 2 90 15', '70 100 40 50 10 0'], y: [100, '10 60 15 100 15 35 35 5 60 30 72 100 70 0 60 -80 30 -100 15 -70 50 -20 100 15'], z: [85, '10 80 35 100 60 80 15 5 40 20 50 -30 30 -90 10 -70 40 -10 85 15'],
};
const HIGH = {
  A: [140, '0 0 65 200! 130 0|25 70 105 70'], B: [120, '10 0 10 200|10 200 80 190 95 150 70 108 10 104! 80 100 110 55 85 5 10 0'], C: [140, '125 165 80 200 25 165 5 100 25 35 80 0 130 35'], D: [135, '10 0 10 200|10 200 80 185 125 100 80 15 10 0'],
  E: [115, '100 200 10 200! 10 0! 105 0|10 104 85 104'], F: [110, '105 200 10 200! 10 0|10 104 85 104'], G: [140, '125 165 80 200 25 165 5 100 25 35 80 0 130 35 130 85! 80 85'], H: [130, '10 200 10 0|120 200 120 0|10 104 120 104'], I: [20, '10 200 10 0'],
  J: [100, '90 200 90 45 60 0 20 10 5 50'], K: [120, '10 200 10 0|110 200 10 85|40 118 115 0'], L: [105, '10 200 10 0! 100 0'], M: [150, '5 0 20 200! 75 60! 130 200! 145 0'], N: [130, '10 0 10 200! 120 0! 120 200'], O: [140, '70 200 20 165 5 100 20 35 70 0 120 35 135 100 120 165 70 200'],
  P: [115, '10 0 10 200|10 200 85 190 110 145 85 98 10 92'], Q: [145, '70 200 20 165 5 100 20 35 70 0 120 35 135 100 120 165 70 200|85 50 140 -15'], R: [120, '10 0 10 200|10 200 85 190 110 145 85 98 10 92|60 94 115 0'], S: [115, '105 170 65 200 20 175 20 130 65 105 108 70 100 20 55 0 5 30'],
  T: [130, '0 200 130 200|65 200 65 0'], U: [120, '10 200 10 60 60 0 110 60 110 200'], V: [120, '0 200 60 0! 120 200'], W: [160, '0 200 40 0! 80 140! 120 0! 160 200'], X: [120, '5 200 115 0|115 200 5 0'], Y: [120, '0 200 60 100! 60 0|120 200 60 100'], Z: [125, '5 200 115 200! 5 0! 120 0'],
  0: [120, '60 200 15 165 5 100 15 35 60 0 105 35 115 100 105 165 60 200'], 1: [60, '10 155 50 200! 50 0'], 2: [115, '8 160 55 200 100 160 85 105 5 0! 110 0'], 3: [110, '10 180 60 200 98 155 45 108! 105 60 60 0 5 25'], 4: [120, '85 0 85 200! 5 60! 115 60'], 5: [110, '100 200 20 200! 12 110! 65 125 108 70 65 0 5 20'],
  6: [110, '90 195 30 130 5 60 50 0 105 45 65 105 10 65'], 7: [115, '5 200 110 200! 40 0'], 8: [118, '60 105 20 150 60 200 100 150 60 105 10 50 60 0 110 50 60 105'], 9: [110, '100 140 50 95 8 145 55 200 100 150 90 60 50 0'],
  "'": [25, '15 200 8 160'], '.': [25, '10 0 14 6'], ',': [30, '15 8 5 -30'], '!': [30, '12 200 12 55|12 0 15 6'], '?': [100, '5 155 50 200 92 150 50 90 50 50|50 0 53 6'], '-': [80, '10 75 70 75'], '&': [130, '120 10 40 130 55 195 80 150 15 60 45 0 90 25 115 75'], '♥': [140, '70 0 8 85 12 145 42 162 70 122! 98 162 128 145 132 85 70 0'],
};
const MOST = 20, GAP = 70, STEP = 0.15, MANY = 260;      // letters · a space · how far apart its points are, a small letter being 1 · and points, at most
const bend = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
const nums = (t) => { const out = []; for (const m of t.matchAll(/(-?\d+) (-?\d+)(!?)/g)) { const p = [m[1] / 100, m[2] / 100]; out.push(p); if (m[3]) out.push(p); } return out; };
const thin = (p) => { const f = []; for (let j = 0; j + 1 < p.length; j++) for (let u = 0; u < 8; u++) f.push([0, 1].map((k) => bend((p[j - 1] || p[j])[k], p[j][k], p[j + 1][k], (p[j + 2] || p[j + 1])[k], u / 8))); f.push(p.at(-1)); return f; };
/** What of it can be written by hand: accents are let go of, and it is null when there is a letter no hand here knows. */
export function writable(text) {
  const t = String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'").replace(/[❤♡]\ufe0f?/g, '♥').replace(/\s+/g, ' ').trim();
  return t && [...t].length <= MOST && [...t].every((c) => c === ' ' || LOW[c] || HIGH[c]) ? t : null;
}
/** The line of it, x y z its middle and h how tall a tall letter is: { pts: [[x, y, z, up]], round: false, text, at }. up: 1 where the pen is off the page until the next. */
export function penWay(text, x, y, z, h) {
  const t = writable(text); if (!t || ![x, y, z, h].every(Number.isFinite) || !(h > 0)) return null;
  const strokes = []; let at = 0, open = null, after = [];
  const done = () => { if (open) strokes.push(open); open = null; strokes.push(...after); after = []; };
  const moved = (s) => nums(s).map(([a, b]) => [a + at, b]);
  for (const c of t) {
    if (c === ' ') { done(); at += GAP / 100; continue; }
    if (LOW[c]) { const [w, line, more] = LOW[c]; (open ||= []).push(...moved(line)); if (more) after.push(moved(more)); at += w / 100; } else { done(); const [w, line] = HIGH[c]; strokes.push(...line.split('|').map(moved)); at += (w + 22) / 100; }
  }
  done();
  const fine = strokes.map(thin), long = (s) => s.reduce((n, p, k) => n + (k ? Math.hypot(p[0] - s[k - 1][0], p[1] - s[k - 1][1]) : 0), 0), L = fine.map(long), step = Math.max(STEP, L.reduce((a, b) => a + b, 0) / (MANY - 5 * fine.length)), k = h / 2, pts = [];
  const put = (p, up) => pts.push([x + (p[0] - at / 2) * k, y + (p[1] - 1) * k, z, up].map((v) => Math.round(v * 1000) / 1000)), past = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  fine.forEach((s, i) => {
    const n = Math.max(2, Math.round(L[i] / step)), even = []; let j = 1, far = 0;
    for (let g = 0; g <= n; g++) { const want = L[i] * g / n; for (;;) { const d = Math.hypot(s[j][0] - s[j - 1][0], s[j][1] - s[j - 1][1]); if (far + d >= want || j === s.length - 1) { const f = d ? Math.min(1, (want - far) / d) : 1; even.push([0, 1].map((q) => s[j - 1][q] + (s[j][q] - s[j - 1][q]) * f)); break; } far += d; j++; } }
    // the pen leaves and comes down along its own line, so that neither end of a stroke is bent toward the other
    if (i) put(past(even[0], even[1]), 1);
    even.forEach((p, g) => put(p, g === n && i < fine.length - 1 ? 1 : 0)); if (i < fine.length - 1) put(past(even[n], even[n - 1]), 1);
  });
  return { pts, round: false, text: t, at: [x, y, z, h] };
}
