// visited.mjs: THE WORLDS ONE HAS BEEN TO, and the quick way back to them. The first way to a world takes the time it truly takes: light's own
// between worlds, the making of its worlds to another star. Whoever has been there once may be back in a few seconds. Been there means by this
// traveller, not lit by somebody else: it is kept in this browser and sent nowhere. Pure (test/visited.test.mjs).
export const WORLDS_KEY = 'y3k.worlds', MOST = 200, BACK = 4500;          // ms: how long a quick way back takes, once the ship has turned
const ID = /^[a-z0-9-]{1,40}\/[a-z0-9-]{1,40}$/i, num = (x, a, b) => Number.isFinite(x) && x >= a && x <= b, text = (s) => String(typeof s === 'string' ? s : '').replace(/[<>\u0000-\u001f\u007f]/g, '').slice(0, 60);
/** the name one world goes by here: its star, and its own */
export const worldKey = (star, id) => `${star}/${id}`;
/** of a ground (../worlds/): 'mars' is of our Sun, 'hr1084/l5' says its star */
export const groundWorld = (body) => (!body ? 'sol/earth' : body.includes('/') ? body : `sol/${body}`);
export const bodyIn = (key) => (key.startsWith('sol/') ? key.slice(4) : key);
/** what was kept, made safe: { slow, list: { key: { t, name, star, g? } } }. t: when last (ms); g: where one last stood there [lat, lon, yaw] */
export function readWorlds(raw) {
  let k = null; try { k = JSON.parse(raw || 'null'); } catch { /* nothing kept */ } const list = {};
  if (k && typeof k === 'object' && k.list && typeof k.list === 'object') for (const [id, w] of Object.entries(k.list).slice(0, MOST)) {
    if (!ID.test(id) || !w || !num(w.t, 1, 1e14) || !text(w.name)) continue; const g = Array.isArray(w.g) && w.g.length === 3 && num(w.g[0], -90, 90) && num(w.g[1], -360, 360) && num(w.g[2], -1e4, 1e4) ? w.g : null;
    list[id] = { t: w.t, name: text(w.name), star: text(w.star), ...(g ? { g } : {}) };
  }
  return { slow: k?.slow === true, list };
}
/** been there now. Answers what is kept from here on */
export function beenTo(W, key, { t, name, star = '', g = null }) {
  if (!ID.test(key)) return W; const was = W.list[key], list = { ...W.list, [key]: { t, name: text(name), star: text(star) || was?.star || '', ...(g || was?.g ? { g: g || was.g } : {}) } }, ids = Object.keys(list);
  if (ids.length > MOST) delete list[ids.sort((a, b) => list[a].t - list[b].t)[0]]; return { ...W, list };
}
/** has one been there? The Earth is where everybody comes from */
export const knows = (W, key) => key === 'sol/earth' || Object.hasOwn(W.list, key);
export const knowsStar = (W, star) => star === 'sol' || Object.keys(W.list).some((k) => k.startsWith(`${star}/`));
/** the quick way is there: one has been, and has not asked for the long ways */
export const quickTo = (W, key) => !W.slow && knows(W, key);
/** the newest first: [{ key, star id, id, name, star, g }] */
export const visitedList = (W) => Object.entries(W.list).sort((a, b) => b[1].t - a[1].t).map(([key, w]) => ({ key, of: key.split('/')[0], id: key.split('/')[1], ...w }));
/** what older flights left behind in this browser: the ways among our own worlds that were flown to their end (voyage.mjs). ms: the game's clock */
export function fromLog(W, log, ms, now, sols) {
  for (const v of log) if (v.star === 'sol') for (const id of [v.from, !v.off && v.arrives <= ms ? v.to : '']) if (sols[id] && !knows(W, `sol/${id}`)) W = beenTo(W, `sol/${id}`, { t: Math.max(1, Math.round(now - Math.max(0, ms - v.arrives))), name: sols[id].name });
  return W;
}
