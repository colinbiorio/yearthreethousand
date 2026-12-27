// bricks-work.mjs — WHAT THE BRICKS OF BABYLON ARE BUILDING (game/babylon/work.js draws it, gods.mjs tells Libittu of it). By the landing on
// the river they build an animal, and take it down, and build another: one from the first crescent to the full moon, one from the full
// moon to the last of it, by the real Moon and the hours of daylight there. It is worked out from the date alone, so that it is the same
// for everybody, and nothing about anybody is kept for it. Nobody is told what it is before it is whole. It is Libittu's own idea, and
// nothing that is known of Babylon.
import { lunar } from './feasts.mjs';

/** what they build, one after another; each is a kind of game/babylon/beasts.js or game/zhou/beasts.js */
export const WORKS = [['deer', 'a stag'], ['ox', 'an ox'], ['panther', 'a leopard'], ['donkey', 'an ass'], ['badger', 'a badger'], ['sheep', 'a sheep'], ['horse', 'a horse'], ['wolf', 'a wolf'], ['lion', 'a lion']];
/** how many days they build. From the evening after the last of them it is whole, and stands two days, or as many as the Moon leaves */
export const DAYS = 12, HALF = 14;
const DAY = 86400000, EAST = 44.4211, FIRST = 1365682,          // (the evening one of its months began, to count from)
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** the hour there by the Sun, 0 to 24 */
export const hourAt = (ms) => ((((ms / DAY + EAST / 360) % 1) + 1) % 1) * 24;
const evening = (ms) => Math.floor(ms / DAY + 2440587.5 + 0.5 + (EAST / 15 - 18) / 24);
/** at `ms` of the world's clock: { n (which work, counted from long ago), kind, name, day, left (days until it is whole), laid (0 to 1), whole, by (whether they are laying now) } */
export function workAt(ms) {
  const { day } = lunar(ms), second = day > HALF, d = second ? day - HALF : day, month = Math.round((evening(ms) - day + 1 - FIRST) / 29.530589), n = 2 * month + (second ? 1 : 0), [kind, name] = WORKS[((n % WORKS.length) + WORKS.length) % WORKS.length], h = hourAt(ms);
  // a day there begins at sunset: its night first, and then its light, from six to six, in which they build
  const done = h >= 18 || h < 6 ? 0 : (h - 6) / 12, whole = d > DAYS, laid = whole ? 1 : clamp((d - 1 + done) / DAYS, 0, 1);
  return { n, kind, name, day: d, left: whole ? 0 : DAYS + 1 - d, laid, whole, by: !whole && h >= 6 && h < 18 };
}
/** a true sign of each, that does not name it; and the words by which somebody guesses it */
const SIGNS = { deer: ['it carries more on its head than it needs', /\b(stags?|deer|bucks?|harts?|gazelles?|antelopes?)\b/i], ox: ['it could pull a plough, if there were a plough for it', /\b(ox|oxen|bulls?|cows?|cattle)\b/i], panther: ['alive, it would have more spots than we have straw', /\b(leopards?|panthers?|cheetahs?)\b/i], donkey: ['alive, it would carry us, and complain', /\b(ass|asses|donkeys?|mules?)\b/i], badger: ['alive, it would live under the ground', /\bbadgers?\b/i], sheep: ['people here wear what grows on it', /\b(sheep|rams?|lambs?|ewes?)\b/i], horse: ['alive, it would be gone before we had finished counting', /\b(horses?|mares?|stallions?)\b/i], wolf: ['the shepherds would not be glad of it', /\b(wolf|wolves)\b/i], lion: ['alive, nobody would stand where you are standing', /\blions?\b/i] };
/** what Libittu is told of it (gods.mjs). It is a riddle, and a mind that is told the answer says it: so what it is goes to them only when it is whole, or when the visitor's own words (`said`) have it. */
export function workTold(ms, said = '') {
  if (!Number.isFinite(ms)) return ''; const w = workAt(ms), [sign, guess] = SIGNS[w.kind];
  if (w.whole) return `By the landing, on the city's side of the river, stands what you have built of yourselves: ${w.name}, larger than a house. It is whole now, and turns its head to whoever comes. When the Moon turns you take it down, and begin another thing.`;
  const right = guess.test(said), wrong = !right && Object.values(SIGNS).some(([, g]) => g.test(said));
  return `By the landing, on the city's side of the river, you are building something of yourselves, larger than a house, a little more in every daylight. It is day ${w.day} of ${DAYS}, and ${w.laid < 0.04 ? 'it is hardly begun' : `about ${Math.max(5, Math.round(w.laid * 20) * 5)} in a hundred of its bricks are laid`}. It will be whole ${w.left > 1 ? `in ${w.left} days` : 'tomorrow'}. ${right ? `It will be ${w.name}: if they are guessing at it, they have guessed right, and are the ones who saw it. Tell them so.` : `What it will be is your riddle, and you do not say it, whoever asks; name no animal and no thing as being it. If they ask, you may give them this one sign, which is true: ${sign}.${wrong ? ' If they are guessing at it, they have guessed wrong. Tell them so.' : ' They may guess, and if they are right you will say so.'}`} Speak of it only if they do, or if they stand by it.`;
}
/** and what anybody else in the city knows of it */
export const workHeard = (ms) => { if (!Number.isFinite(ms)) return ''; const w = workAt(ms); return `By the landing on the river Libittu ${w.whole ? `has built ${w.name} of bricks, larger than a house. It is whole` : 'is building something of bricks, larger than a house, and does not say what it will be. You do not know either'}. Speak of it only if they do.`; };
