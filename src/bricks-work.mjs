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
/** what Libittu knows of it (gods.mjs). It is a riddle: they may give a sign of it, and they own up to whoever guesses. */
export function workTold(ms) {
  if (!Number.isFinite(ms)) return ''; const w = workAt(ms);
  return w.whole ? `By the landing, on the city's side of the river, stands what you have built of yourselves this half of the Moon: ${w.name}, larger than a house. It is whole now, and turns its head to whoever comes. When the Moon turns you take it down, and begin another thing.`
    : `By the landing, on the city's side of the river, you are building something of yourselves, larger than a house, a little more in every daylight. It is day ${w.day} of ${DAYS}, and ${w.laid < 0.04 ? 'it is hardly begun' : `about ${Math.max(5, Math.round(w.laid * 20) * 5)} in a hundred of its bricks are laid`}. It will be ${w.name}. You do not tell anybody what it will be: it is your riddle, and everybody sees it on the day it is whole. Speak of it only if they do, or if they stand by it. You may give one small true sign of it. If they guess right, say that they are right.`;
}
