// feast-day.js — KEEPS THE DAY IN A CITY: asks ../../feasts.mjs now and then whether it is a feast there, and has feast.js put it up, or
// take it down. Whoever cannot wait till February chooses one in the menu (menu.js "a feast"): it is there until they choose today again, or the
// page is opened anew; nobody else sees it, and the gods there go by that day for them. `?feast=valley` in the page's address does as much.
import { clock, ERA } from '../solar/clock.js';
import { FEASTS, feastAt, nextFeast } from '../../feasts.mjs';

// (Karnak holds the clock at an hour of its own, stage.js: the day is asked of the real one)
export const today = () => clock.pinned ?? Date.now() - ERA;
const asked = (home) => { if (typeof location === 'undefined') return null; const id = new URLSearchParams(location.search).get('feast'); return (id && FEASTS[home]?.find((f) => f.id === id)) || null; };
const chosen = {}; let turned = 0;          // home -> the id of a feast, or 'today'
export const feastChosen = (home) => (chosen[home] === 'today' ? null : FEASTS[home]?.find((f) => f.id === chosen[home]) || asked(home));
export function chooseFeast(home, id) { chosen[home] = FEASTS[home]?.some((f) => f.id === id) ? id : 'today'; turned++; return feastChosen(home); }
/** where there is something to see on it */
export const WHERE = {
  valley: 'the boat-shrine goes from the great hall to the river and home', opet: 'the boat-shrine goes from the great hall to the river and home', year: 'flowers and bread between the rams, before the great gate', ten: 'flowers and bread between the rams, before the great gate',
  waking: 'a great fire before the temple, lamps along both harbours', new: 'lamps along both harbours, cloths over the market', full: 'lamps along both harbours, cloths over the market',
  akitu: 'the great street, the landing, and the temple\'s court', eshsheshu: 'the temple\'s court, and the landing',
  furrow: 'a field outside the southern gate, by the way', harvest: 'the way up from the southern gate, and the great court', winter: 'the great court, before the hall and in it', casting: 'the foundry, in the south-west of the city',
};
/** for the menu: today first, then each feast. { id, name, where, on } */
export const feastChoices = (home) => { const f = feastChosen(home), now = feastAt(home, today()); return [{ id: 'today', name: 'today, as it is', where: now ? now.name : 'an ordinary day', on: !f }, ...(FEASTS[home] || []).map((x) => ({ id: x.id, name: x.name, where: WHERE[x.id], on: x.id === f?.id }))]; };
export const feastNow = (home) => feastChosen(home) || feastAt(home, today());
/** a few words for the map: what is kept there today, or what comes next */
export function feastLine(home) { const c = feastChosen(home); if (c) return `you chose ${c.name}`; const f = feastNow(home); if (f) return `today: ${f.name}`; const n = nextFeast(home, today()); return n ? `${n.feast.name}, in ${n.days === 1 ? 'one day' : `${n.days} days`}` : ''; }

/** `made`: what feast.js's createFeast is given, but the feast; `make()`: another file to have it from (../zhou/feast.js); `people()`: Remet's bodies once they are there (Karnak) */
export function keepFeasts({ home, people = null, ...made }) {
  let on = null, coming = false, gone = false, t = 99, tries = 0, turn = turned;
  async function look() {
    const f = feastNow(home); if (f?.id === on?.feast.id || coming) return; if (on) { on.dispose(); on = null; made.again?.(); } if (!f) return; const who = people?.(); if (people && !who && tries++ < 6) return;          // (Remet comes a little after the stone)
    coming = true; try { const { createFeast } = await (made.make || (() => import('./feast.js')))(); const e = await createFeast({ ...made, home, feast: f, people: who, when: today }); if (gone) e.dispose(); else on = e; } catch (e) { console.error('[feast] could not be put up', e); t = -300; } finally { coming = false; }
  }
  return { step(dt, time, eye, night) { if (turn !== turned && !coming) { turn = turned; t = 99; tries = 0; } if ((t += dt) > (on ? 20 : 3)) { t = on || !feastNow(home) ? -10 : 0; look(); } on?.update(dt, time, eye, night); }, get on() { return on; }, dispose() { gone = true; on?.dispose(); on = null; } };
}
