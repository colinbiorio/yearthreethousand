// day.mjs — the parts of a day and the seasons, as whoever lives in the old cities goes by them. The game has three lights and so a day here has
// three parts: day, dusk and night. The season is the true one of the game's own date (../solar/clock.js). No picture in here: node tests read it.
export const PARTS_OF_DAY = ['day', 'dusk', 'night'];
/** which part of the day it is, from how dark it is (earth/cities.js: 0, 0.55, 1) */
export const partOfDay = (dark) => (dark > 0.8 ? 'night' : dark > 0.3 ? 'dusk' : 'day');
/** north of the equator, as all four cities are */
export const seasonOf = (ms) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][new Date(ms).getUTCMonth()];
