// land-year.mjs — what the land about each old city is like at this time of its year, told to its gods in fixed words, so that none of them has ripe corn in January. Node reads it.
// KNOWN in its order: sowing when the Nile has gone from the fields, harvest in March and April, the river lowest about June; ships mostly in harbour for the winter; the Euphrates high in spring
// with the snow of the north, barley cut in April and May, bricks made in the dry heat after it; millet sown in spring and cut in autumn, rain mostly in summer. The edges of the months are ours.
import { riverOn } from './game/city/year.mjs';

const at = (m, ...rows) => rows.find(([months]) => months.includes(m))[1];
const LAND = {
  karnak: (m, ms) => (riverOn(ms).over ? 'the river stands over the fields. It began to rise in June, and will have gone by November; then they sow'
    : at(m, [[0, 1, 11], 'the days are mild and the nights cold. The fields are green and nothing is ripe yet. The river is back in its bed, and falling'], [[2, 3], 'the barley and the emmer are ripe, and are being cut. The river is low'],
      [[4, 5], 'it is hot, the fields are dry stubble, and the river is at its lowest. The flood is waited for'], [[6, 7], 'it is hot, and the river is rising, brown with silt. It is not over the fields yet'], [[8, 9, 10], 'the river has gone from the fields and left them black and wet, and they are being sown'])),
  tyre: (m) => at(m, [[10, 11, 0, 1, 2], 'it is the wet half of the year. The sea is rough, and most ships stay in harbour until spring'], [[3, 4], 'the rains are over, the ships go out again, and on the land across the water they cut the barley'],
    [[5, 6, 7, 8], 'it is hot and dry, and the ships are out'], [[9], 'the summer is ending. The last ships of the year are coming home, and the first rain is near']),
  babylon: (m) => at(m, [[11, 0, 1], 'it is cool, with a little rain. The barley is green and nothing is ripe'], [[2], 'it grows warm, the barley is in ear, and the river has begun to rise with the snow that melts in the north'], [[3, 4], 'the river is high with the snow that melted in the north, and the barley is being cut'],
    [[5, 6, 7], 'it is very hot and there is no rain at all. This is when most bricks are made and dried'], [[8, 9], 'the heat is going, the dates are ripe, and the river is low'], [[10], 'it is mild, and the barley is being sown']),
  zhou: (m) => at(m, [[11, 0, 1], 'it is cold and dry, with frost. The millet was cut in autumn, and the fields lie bare'], [[2, 3], 'it is spring. They mend the hoes and open the ground, and nothing is ripe'], [[4, 5], 'the millet is sown and coming up, and rain is waited for'],
    [[6, 7], 'it is hot, most of the year\'s rain falls now, and the millet stands green'], [[8, 9], 'the millet is ripe, and is being cut'], [[10], 'the millet is in, and it grows cold']),
};
/** the days a visitor can ask for in Karnak's menu (game/city/door.js TIMES), as its gods are told of them */
const ASKED = { 'time harvest': [3, 8], 'time low river': [5, 6], 'time the flood': [8, 12] };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** what a god is told of the land: the month in the visitor's words, and how things stand. '' where the day is not known */
export function landTold(home, ms, seen = []) {
  if (!LAND[home] || !Number.isFinite(ms)) return ''; const d = new Date(ms), a = home === 'karnak' && ASKED[seen.find((k) => Object.hasOwn(ASKED, k))]; if (a) d.setUTCMonth(...a); const m = d.getUTCMonth();
  return `By the sun it is ${MONTHS[m]}, as the visitor's own time names the months: ${LAND[home](m, d.getTime())}. Say nothing of the land or the weather that goes against this.`;
}
