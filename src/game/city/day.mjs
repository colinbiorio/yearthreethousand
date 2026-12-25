// day.mjs — the parts of a day and the seasons, as whoever lives in the old cities goes by them. The game has four lights and so a day here has
// four parts: dawn, day, dusk and night. The season is the true one of the game's own date (../solar/clock.js). No picture in here: node tests read it.
export const PARTS_OF_DAY = ['dawn', 'day', 'dusk', 'night'];
/** how dark each light is, for the lamps and for whoever lives by it (../earth/cities.js): at dawn the lamps burn yet, a little less than at dusk */
export const DARK = { dawn: 0.45, pale: 0, dusk: 0.55, night: 1 };
/** which part of the day it is, from how dark it is (DARK) */
export const partOfDay = (dark) => (dark > 0.8 ? 'night' : dark > 0.5 ? 'dusk' : dark > 0.2 ? 'dawn' : 'day');
/** north of the equator, as all four cities are */
export const seasonOf = (ms) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][new Date(ms).getUTCMonth()];
