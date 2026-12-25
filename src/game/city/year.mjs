// year.mjs — THE RIVER'S YEAR AT KARNAK: how high it stands on any day of it.
// The order of it is known: it began to rise in June, brought red silt from July, stood over the fields from August into October, and had
// left them by November, when they sowed. How high it stood at the landing in this year nobody knows. Ours goes up and down by about five
// metres; the true river did more. No picture in here: node tests read it. (CITY.md "The flood")

// [day of the year, how high the water is (m; the city's ground is 0), how much silt it carries]
const RIVER_YEAR = [[0, -4.25, 0], [90, -5.0, 0], [152, -5.3, 0], [175, -5.0, 0], [195, -3.6, 0.6], [215, -1.6, 1], [232, -0.6, 1], [248, -0.45, 1], [285, -0.45, 0.9], [303, -1.6, 0.6], [325, -3.2, 0.15], [350, -4.2, 0], [366, -4.25, 0]];
const DAY = 86400000, dayOf = (ms) => { const d = new Date(ms); return (Date.UTC(2001, d.getUTCMonth(), d.getUTCDate()) - Date.UTC(2001, 0, 1)) / DAY; };
/** the fields lie this low, under the flood (land.js): the water comes over them when it is higher */
export const FIELD = -1.6;
export function riverOn(ms) {
  const day = dayOf(ms); let i = 0; while (RIVER_YEAR[i + 1][0] <= day) i++; const A = RIVER_YEAR[i], B = RIVER_YEAR[i + 1], k = (day - A[0]) / (B[0] - A[0]), level = A[1] + (B[1] - A[1]) * k;
  return { level: Math.round(level * 100) / 100, silt: A[2] + (B[2] - A[2]) * k, over: level > FIELD + 0.05 };
}

/** The day (UTC, its first instant) the city stands in, for a real instant of now. `on`: [month, day] of the time of the year asked for (door.js TIMES), or nothing for today. */
export function cityDay(now, on = null) { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), on ? on[0] : d.getUTCMonth(), on ? on[1] : d.getUTCDate()); }
