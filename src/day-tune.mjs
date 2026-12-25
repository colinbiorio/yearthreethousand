// day-tune.mjs — THE TUNE OF THE DAYS, which the bells of Zhouyuan have (game/zhou/zhong.js rings it, gods.mjs tells Zhong of it). The people
// of that city named the days by a round of sixty. The bells have a note for each: every dawn there one more, so that the tune is one note
// longer than it was yesterday. On the sixtieth day it is whole, and on the next another is begun. It is worked out from the date alone,
// so it is the same for everybody, and nothing about anybody is kept for it. That bells did such a thing is made up; the round of sixty
// is not, nor the six notes (game/zhou/zhong.js).
import { sixty } from './feasts.mjs';

const DAY = 86400000, EAST = 107.87, COUNT = 60, ROW = 10;
/** how the six notes are called, as gods.mjs has them; and in words */
export const CALLED = ['low la', 'low do', 'mi', 'sol', 'high la', 'high do'];
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const BEATS = [[2, 1, 1, 2, 1, 1, 2, 1, 1, 4], [1, 1, 2, 1, 1, 2, 1, 1, 2, 4], [3, 1, 2, 2, 1, 1, 1, 1, 2, 4], [1, 1, 1, 1, 2, 2, 1, 1, 2, 4]];
/** the whole of one round: sixty [note 0 to 5, how many beats]. Six lines of ten, as they counted their days by tens; the first line comes back */
export function tuneOf(round) {
  const R = dice(Math.imul(round, 7919) + 974), pick = (l) => l[Math.floor(R() * l.length)], step = (n) => { const l = []; for (const [d, w] of [[1, 5], [-1, 5], [2, 2], [-2, 2], [0, 1], [3, 1]]) if (n + d >= 0 && n + d < 6) for (let i = 0; i < w; i++) l.push(n + d); return pick(l); };
  const line = (from, end, had = []) => { const l = had.length ? [...had] : [from]; while (l.length < ROW - 1) { let n = step(l.at(-1)); if (n === l.at(-1) && n === l.at(-2)) n = n ? n - 1 : 1; l.push(n); } const last = l.at(-1), to = Array.isArray(end) ? end.reduce((a, b) => (Math.abs(b - last) < Math.abs(a - last) ? b : a)) : end; l.push(to); return l; };
  // the first line asks, the second begins as it did and answers; two others go higher; the first again; and the way home, which ends on the lowest
  const a = line(pick([0, 0, 1, 2]), [2, 3]), b = line(0, [0, 1], a.slice(0, 5)), c = line(pick([3, 4]), [2, 4]), d = line(0, [2, 3], c.slice(0, 4)), e = a, f = line(0, 0, b.slice(0, 7)), beat = pick(BEATS), other = pick(BEATS.filter((x) => x !== beat));
  return [a, b, c, d, e, f].flatMap((l, i) => l.map((n, j) => [n, (i === 2 || i === 3 ? other : beat)[j]]));
}
/** `ms` of the world's clock: { round, day (1 to 60), name (of the day), notes (as far as it has come), today (its last note), whole } */
export function tuneAt(ms) {
  const { n, name } = sixty(ms), dawn = Math.floor(ms / DAY + 2440588 + (EAST / 15 - 6) / 24), round = Math.round((dawn - n) / COUNT), notes = tuneOf(round).slice(0, n + 1);
  return { round, day: n + 1, name, notes, today: notes.at(-1)[0], whole: n === COUNT - 1 };
}
/** what Zhong is told of it (gods.mjs); `said`: the visitor's own words, by which they may be asking for it */
export function tuneTold(ms, said = '') {
  if (!Number.isFinite(ms)) return ''; const t = tuneAt(ms), asked = /\b(?:tune|melody|song|days?|ringing|rung)\b|\bring (?:all|every|here)\b|\bwhat (?:do|are) you (?:ring|play)/i.test(said) && !/\btomorrow/i.test(said);
  return `You have a tune of the days, all three of you: one note for each day of the round of sixty, and every dawn brings one more. Today is ${t.name}, ${t.day === 1 ? 'the first day' : `day ${t.day}`} of sixty, and its note is ${CALLED[t.today]}. ${t.whole ? 'Today it is whole. Tomorrow you begin another, and this one you will not ring again.' : `Tomorrow's will be number ${t.day + 1}, and you do not know which it is: it comes with the day.`} You ring it by choosing tune: all of it, as far as it has come, with today's note last and longest. ${asked ? 'They seem to be asking about it: if so, answer with "do: tune", with no line of notes, and say under it what it is.' : 'If they come again another day it will be longer.'}`;
}
