// shared.mjs: WHAT OTHERS HAVE LIT, as one traveller comes to know of it. Pure numbers and words. The server tells which stars have been
// reached and on which day (../../universe.mjs), and where on the ground of their worlds somebody has stood (../earth/light.mjs), never who.
// What this browser has already heard of is kept in this browser only, so that what is new since then can be said once.
import { star } from './star.mjs';
import { dayWords } from './dawn.mjs';

export const HEARD_KEY = 'y3k.heard', EVERY = 120;          // s between two askings, while somebody flies
export function readHeard(raw) { try { const k = JSON.parse(raw); return Array.isArray(k) ? new Set(k.filter((x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)).slice(0, 12000)) : null; } catch { return null; } }
/** the server's answer, made safe: { lit: Set (the oldest first), day: Map, near: Set } */
export function toldFrom(k) {
  const ids = (Array.isArray(k?.lit) ? k.lit : []), day = new Map(), lit = new Set(); ids.forEach((id, i) => { if (!star(id) || id === 'sol') return; lit.add(id); const d = +k.days?.[i]; if (d > 1e6) day.set(id, d); });
  return { lit, day, near: new Set((Array.isArray(k?.near) ? k.near : []).filter((id) => star(id))) };
}
/** those others lit that this browser has not heard of */
export const newsOf = (told, heard, mine = {}) => [...told.lit].filter((id) => !heard?.has(id) && !mine[id]);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`), name = (id) => star(id).name;
/** the one line there is to say, or ''. heard: null for whoever has never been told before; here: they have been flying since they last heard */
export function newsWords(told, heard, mine = {}, here = false) {
  const n = told.lit.size, own = [...told.lit].filter((id) => mine[id]).length;
  if (!heard) return !n ? 'no star has been lit yet: the first one waits for somebody to fly there' : own === n ? '' : `${n === 1 ? 'one star has' : `${n} stars have`} been lit so far, each by somebody who flew there: a ring of gold is round ${n === 1 ? 'it' : 'them'} in the sky`;
  const l = newsOf(told, heard, mine); if (!l.length) return ''; const some = l.slice(-3).reverse().map(name), more = l.length - some.length;
  return here ? `somebody has lit ${list([...some, ...(more ? [`${more} more`] : [])])} · ${l.length === 1 ? 'its worlds are' : 'their worlds are'} there for everyone now` : `since you were last here, ${list([...some, ...(more ? [`${more} more`] : [])])} ${l.length === 1 ? 'has' : 'have'} been lit`;
}
/** how a row or a line puts it: 'lit by you, 25 December 2026' */
export const litWords = (id, told, mine = {}) => (mine[id] ? `lit by you, ${dayWords(mine[id])}` : told.lit.has(id) ? `lit by somebody${told.day.has(id) ? `, ${dayWords(told.day.get(id))}` : ''}` : '');
/** the grounds of one star's worlds, made safe: { world: [{ lat, lon, day }] }, the newest first */
export const MOST_SHOWN = 160;
export function groundsFrom(k) {
  const o = {}; for (const [w, l] of Object.entries(k && typeof k === 'object' && !Array.isArray(k) ? k : {})) if (/^[a-z][a-z0-9]{0,11}$/.test(w) && Array.isArray(l)) o[w] = l.filter((x) => Array.isArray(x) && x.length === 3 && x.every(Number.isFinite) && Math.abs(x[0]) <= 90 && Math.abs(x[1]) <= 180).slice(0, MOST_SHOWN).map(([lat, lon, day]) => ({ lat, lon, day })); return o;
}
export const spotWords = (g) => `${Math.abs(g.lat).toFixed(1)}° ${g.lat < 0 ? 'S' : 'N'}, ${Math.abs(g.lon).toFixed(1)}° ${g.lon < 0 ? 'W' : 'E'}`;
