// marks.mjs — WHAT SOMEBODY DID IN A CITY, AND WHAT IS LEFT OF IT THERE: for each god one small thing where they met, and another where
// a blow was struck. Kept on that person's own device, never sent anywhere, seen by nobody else, and forgotten with "forget me" (speak.js).
// How the things look: left.js.
import { GOD_IDS, godName } from '../../god-names.mjs';
import { homeOfGod } from '../../word-between.mjs';

export const MARKS_KEY = 'y3k.gods.marks', VISIT = 30 * 60e3, APART = 1.5;
// god: [what is left where they met, the words for it], [where a blow was struck, the words]. `n`: on how many visits; or how many blows
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export const MARKS = {
  nedjem: { met: ['paws', () => 'Nedjem\'s paw prints, where you stood together'], struck: ['paw', () => 'a paw print far too large for a cat · you know why'] },
  ashat: { met: ['feathers', (n) => (n === 1 ? 'a swallow\'s feather · Ashat came down to you here' : `${n} swallows' feathers, one for each time Ashat came down to you`)], struck: ['ring', () => 'feathers in a ring · something went through a thousand swallows here, and touched none'] },
  medjat: { met: ['sherd', (n) => `a potsherd, and ${n === 1 ? 'one stroke' : `${n} strokes`} on it · Medjat writes down that you came`], struck: ['tally', (n) => `a potsherd in red ink · Medjat has written down ${n === 1 ? 'a blow' : `${n} blows`}`] },
  geru: { met: ['slide', () => 'Geru lay here, by you'], struck: ['stones', () => 'wet stones, put down in a row · Geru gives back what is thrown into him'] },
  seshem: { met: ['hound', () => 'a hound\'s prints, and yours beside them'], struck: ['arrow', () => 'an arrow, laid down with care · Seshem thought it was a game'] },
  remet: { met: ['loaves', (n) => (n === 1 ? 'a loaf on a mat · Remet has put it by for you' : 'loaves on a mat · Remet puts one by each time you come')], struck: ['linen', () => 'a cloth, folded · nobody was hurt here, and somebody has tidied up'] },
  argaman: { met: ['cloth', () => 'a strip of purple, folded · Argaman was here with you'], struck: ['shells', () => 'crushed shells, the kind purple is made of · a garment fell here, and got up'] },
  oni: { met: ['rope', () => 'a rope, coiled and ready · Oni will have you aboard again'], struck: ['plank', () => 'a plank with new pegs in it · Oni has mended herself'] },
  sefer: { met: ['taw', () => 'taw, the last of the letters · its name means a mark'], struck: ['shin', () => 'shin · its name means a tooth'] },
  massartu: { met: ['tablet', (n) => `a tablet, and ${n === 1 ? 'one star' : `${n} stars`} pressed in it · a night watch keeps count of who came`], struck: ['iron', () => 'a black stone, heavier than it looks · it fell from Massartu\'s robe'] },
  libittu: { met: ['foot', () => 'a brick with your footprint in it · it was still wet when you met'], struck: ['bricks', () => 'bricks, set one on another again · you knocked them down here'] },
  umamu: { met: ['hooves', () => 'hoof prints, that begin nowhere and end nowhere'], struck: ['claws', () => 'four long scratches in the ground · Umamu went from here'] },
  zhong: { met: ['sound', () => 'rings in the dust · it lies as Zhong\'s note left it'], struck: ['bell', () => 'a small bell · Zhong rang when you struck, and this is what was left over'] },
  mu: { met: ['cup', () => 'a bronze cup · it is looking at you'], struck: ['green', () => 'a bronze cup, gone green · its eyes are shut'] },
  shu: { met: ['stalks', () => 'millet stalks, laid in a ring · Shu had you in mind'], struck: ['sheaf', () => 'a sheaf, tied · it lay down before the blow came'] },
  ji: { met: ['steps', () => 'your footprints, and somebody\'s beside them'], struck: ['spade', () => 'a wooden spade, put down · Ji let it fall here, and will want it'] },
};
const OF = ['met', 'struck'], num = Number.isFinite, one = (m) => (m && Object.hasOwn(MARKS, m.id) && OF.includes(m.of) && Array.isArray(m.at) && m.at.length === 4 && m.at.every((v) => num(v) && Math.abs(v) < 5000)
  ? { id: m.id, of: m.of, at: m.at.map((v) => Math.round(v * 100) / 100), n: Math.max(1, Math.min(999, m.n | 0)), last: num(m.last) ? m.last : 0 } : null);
/** What is in the device's memory, none of it trusted to be whole: one of a kind for each god. */
export function readMarks(text) { let o = null; try { o = JSON.parse(text || 'null'); } catch { /* it begins empty */ } const by = new Map(); for (const m of (Array.isArray(o) ? o : []).slice(0, 200).map(one)) if (m) by.set(`${m.id} ${m.of}`, m); return [...by.values()]; }

export function createMarks(storage, now = () => Date.now()) {
  let L = []; try { L = readMarks(storage?.getItem(MARKS_KEY)); } catch { /* no storage: they last as long as the page */ }
  const known = new Map(L.map((m) => [`${m.id} ${m.of}`, m.n])), keep = () => { try { storage?.setItem(MARKS_KEY, JSON.stringify(L)); } catch { /* the same */ } };
  const get = (id, of) => L.find((m) => m.id === id && m.of === of) || null;
  return {
    get, all: (home) => L.filter((m) => homeOfGod(m.id) === home),
    /** it was here before this page was opened */
    old: (m) => known.has(`${m.id} ${m.of}`),
    /** it happened again: a visit counts once in half an hour, a blow every time. → true if the mark is there already, false if it has still to be given a place */
    again(id, of, n = 1) { const m = get(id, of); if (!m) return false; const t = now(); if (of === 'struck') m.n = Math.min(999, m.n + n); else if (t - m.last > VISIT) m.n = Math.min(999, m.n + 1); if (of === 'struck' || t - m.last > 60e3) { m.last = t; keep(); } return true; },
    put(id, of, at, n = 1) { const m = one({ id, of, at, n, last: now() }); if (!m) return null; L = [...L.filter((x) => x.id !== id || x.of !== of), m]; keep(); return m; },
    forget(id) { L = L.filter((m) => m.id !== id); for (const of of OF) known.delete(`${id} ${of}`); keep(); },
    /** two marks do not lie on one another */
    free: (home, x, z) => !L.some((m) => homeOfGod(m.id) === home && Math.hypot(m.at[0] - x, m.at[2] - z) < APART),
    /** how often somebody had been with a god before this page was opened, or 0 */
    before: (id) => known.get(`${id} met`) || 0,
  };
}
export const wordsOf = (m) => MARKS[m.id][m.of][1](m.n), kindOf = (m) => MARKS[m.id][m.of][0];
/** as it stands in the list of what a god remembers */
export const lineOf = (m) => (m.of === 'met' ? `you have been with ${godName(m.id)} here ${times(m.n)}` : `you have struck ${godName(m.id)} ${times(m.n)}`);
export const KINDS = GOD_IDS.flatMap((id) => OF.map((of) => MARKS[id][of][0]));
