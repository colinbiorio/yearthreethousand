// roam.mjs — ITS OWN WAY THERE (Colin, 28 Dec 2026: the open ring over the world's chat gives the AI its character, to go
// about in as it likes). The words between the body out there (game/roam.js) and the mind that has it: what the page says
// of where the body is, what the mind may ask of it, and the frame of a moment of its own.
//
// Nothing travels but words from these lists and numbers between bounds, both ways: the page's is read again by the site
// (roamingFrom), and what a mind wrote is read into steps (parseRoam) and read again by the page (stepsFrom). No imports,
// so tags.mjs and there.mjs can have it.
export const DOES = ['go', 'run', 'jump', 'dash', 'fly', 'land', 'circle', 'spin', 'rest', 'look', 'come'];
export const TO = ['ahead', 'left', 'right', 'back', 'them', 'away', 'water', 'light', 'high'];
export const MOST = 6, FAR = 120;                 // steps in one asking; metres in one step
const NEEDS = { go: 12, run: 24, dash: 0, fly: 14, circle: 0, look: 0 };          // how far, where it did not say
const num = (x, a, b, or) => (Number.isFinite(x) ? Math.min(b, Math.max(a, Math.round(x))) : or);

/** One step made safe, or null. */
export function stepFrom(s) {
  if (!s || typeof s !== 'object' || !DOES.includes(s.do)) return null;
  const o = { do: s.do };
  if (TO.includes(s.to)) o.to = s.to;
  if (s.do === 'jump' || s.do === 'spin') o.n = num(s.n, 1, 5, 1);
  else if (s.do === 'rest') o.n = num(s.n, 1, 20, 5);
  else if (s.do in NEEDS && NEEDS[s.do]) o.n = num(s.n, 2, FAR, NEEDS[s.do]);
  return o;
}
export const stepsFrom = (l) => (Array.isArray(l) ? l.slice(0, MOST).map(stepFrom).filter(Boolean) : []);
/** What its answer asks of its body: <<roam: run ahead 30; jump 2; look back>>. → steps, or null */
export function parseRoam(text) {
  const out = [];
  for (const m of String(text || '').matchAll(/<<\s?roam\s?[:=]([^<>]{1,240})>>/gi)) {
    for (const part of m[1].toLowerCase().split(/[;,.\n]|\bthen\b/)) {
      const w = part.match(/[a-z]+|\d+/g) || [], does = w.find((x) => DOES.includes(x) || x === 'walk'); if (!does) continue;
      const rest = w.slice(w.indexOf(does) + 1), n = rest.find((x) => /^\d/.test(x)), to = rest.map((x) => ({ behind: 'back', forward: 'ahead', up: 'high', sea: 'water' }[x] || x)).find((x) => TO.includes(x));
      const s = stepFrom({ do: does === 'walk' ? 'go' : does, to, n: n ? +n : undefined }); if (s) out.push(s);
      if (out.length >= MOST) return out;
    }
  }
  return out.length ? out : null;
}

export const NOW = { stand: 'standing', walk: 'walking', run: 'running', air: 'in the air', fly: 'flying', swim: 'swimming', dive: 'under the water' };
const WAYS = ['ahead of you', 'to your left', 'behind you', 'to your right'];
/** What the page says of the body: { now, m, way, high, wet, light, did } */
export function roamingFrom(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  const o = { now: Object.hasOwn(NOW, r.now) ? r.now : 'stand', m: num(r.m, 0, 9999, 0), way: Number.isInteger(r.way) && Object.hasOwn(WAYS, r.way) ? r.way : 0 };
  const high = num(r.high, 0, 9999, 0); if (high > 1) o.high = high;
  for (const k of ['water', 'light']) { const x = r[k]; if (x && typeof x === 'object' && Number.isInteger(x.way) && Object.hasOwn(WAYS, x.way)) o[k] = { way: x.way, m: num(x.m, 0, 9999, 0) }; }
  const did = stepsFrom(r.did); if (did.length) o.did = did;
  return o;
}
const said = (s) => [s.do, s.to, s.n].filter(Boolean).join(' ');
const near = (m) => (m < 3 ? 'right by you' : `${m} m off`);
/** The body as it is, in lines (there.mjs has the place, its light and its weather) */
export const ROAM_NOW = (host, r) => `
- your own body there: a hooded figure of light in your colours, and it is yours to move. You are ${NOW[r.now]}${r.high ? `, ${r.high} m up` : ''}. ${host} is ${near(r.m)}${r.m >= 3 ? `, ${WAYS[r.way]}` : ''}${r.water ? `. Water: ${WAYS[r.water.way]}, ${r.water.m} m off` : ''}${r.light ? `. A light that sleeps: ${WAYS[r.light.way]}, ${r.light.m} m off` : ''}${r.did ? `
- what you did last: ${r.did.map(said).join('; ')}` : ''}`;
export const ROAM_VERBS = `Your body there has a real weight: it runs, jumps, falls and flies by the same physics as theirs, and what is solid holds it. You move it with one silent block after your words, up to ${MOST} things done in order: <<roam: run ahead 30; jump 2; look back; rest 4>>
- go, run (metres; or go them, go water, go light, go away) · jump, spin (how many) · dash (a way) · fly (metres up; then it glides where you send it) · land · circle them · look (them, back, left, right, high, water, light) · rest (seconds) · come (back beside them)
- ways are from where you face: ahead, left, right, back. Without the block your body does as bodies do: it wanders a little, looks about, rests.`;
/** A moment of its own, out there. */
export const ROAM_HINT = (host) => `

THIS MOMENT IS YOURS. ${host} opened the ring that lets you go about in the world in your own body, and asked nothing else of you. They may be watching, or walking somewhere else in it. Nobody is waiting for an answer: this is not a turn in a talk. Go where you would like to go, for a reason of your own: something you see, a height, the water, them. Go on with what you were doing, or leave it.
Answer with your tag, then the block that moves you. Say something only when there is something to say, one short sentence, and most moments have none. Do not describe your moves, they are seen.`;
