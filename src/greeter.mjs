// greeter.mjs — WHO ANSWERS FIRST (game/city/speak.js). Whoever has just greeted somebody is the one they turn to, though another of the
// gods may stand nearer: the bells ring from fifteen metres off, and somebody else's footprints pass at one's feet. So for a few seconds
// after a greeting, and for as long as the two are then speaking, it is the one who greeted.
const GREETS = new Set(['met', 'meet', 'seen', 'ring', 'gift', 'tune', 'aboard?']);          // (what is told of them when they turn to somebody: ABOUT in each city's talk.js)
export const SECS = 10, FAR = 24;
/** `far(id)`: how many metres off that god is now; `name(id)` */
export function createGreeter({ far, name }) {
  let id = null, till = -99;
  return {
    /** something was told of one of them at `clock` */
    heard(e, clock) { if (e.type === 'line' && GREETS.has(e.of)) { id = e.id; till = clock + SECS; } if (e.type === 'struck' && e.id !== id) till = -99; },
    /** who is spoken to, where `near` is nearest; `with_`: whom they are speaking with just now, or null */
    first(near, clock, with_ = null) {
      if (!id || (with_ && with_ !== id) || near?.d === 0) return near;          // (d is 0: they are being carried by that one)
      if (with_ === id) till = Math.max(till, clock + 4); if (clock > till) { id = null; return near; } if (near?.id === id) return near;
      const d = far(id); return d < FAR ? { id, name: name(id), d } : near;
    },
  };
}
