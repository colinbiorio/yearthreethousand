// leads.mjs — WHERE SOMEBODY CAN BE TAKEN IN EACH OLD CITY, and by whom: Seshem in Karnak, one cloth of Argaman's in Tyre, one person of
// Libittu's in Babylon, Ji's footprints in Zhouyuan. Only the words: `to` and `at` for the page (game/menu.js, game/city/speak.js), `mind` for
// the one who chooses it (gods.mjs). Where each is stands with its city's own plan (LEADS in game/city/seshem-life.js, game/<city>/guide.js).
const place = (name, to, mind = `take them ${to}`) => ({ name, to, mind });
export const LEADERS = { karnak: 'seshem', tyre: 'argaman', babylon: 'libittu', zhou: 'ji' };
export const LEAD_PLACES = {
  karnak: {
    gate: place('the great gate', 'to the great gate'), hall: place('the hall of columns', 'to the hall of columns', 'take them to the hall of columns, where Medjat is'), obelisks: place('the obelisks', 'to the obelisks', 'take them to where the tall obelisks can be seen, over the wall'),
    lake: place('the sacred lake', 'to the sacred lake'), south: place('the southern gates', 'to the southern gates'), khonsu: place('the temple of Khonsu', 'to the temple of Khonsu'), garden: place('the garden', 'to the garden', 'take them to the garden by the way of the rams'),
    town: place('the town', 'into the town', 'take them into the lanes of the town'), landing: place('the landing', 'to the landing', 'take them back to the landing'), geru: place('the stair by the river', 'to the stair by the river', 'take them to the stair by the river, where Geru lies'),
  },
  tyre: {
    market: place('the market', 'to the market'), purple: place('the purple works', 'to the purple works', 'take them to the vats, where the purple is made'), temple: place('the temple', 'to the temple', 'take them to the front of the temple'), scribes: place('the scribes', 'to the scribes', 'take them to the scribes, where Sefer is'),
    palace: place('the palace', 'to the palace', 'take them to the front of the palace'), harbour: place('the northern harbour', 'to the northern harbour', 'take them to the northern harbour, where Oni lies'), south: place('the southern harbour', 'to the southern harbour'),
  },
  babylon: {
    tower: place('the tower', 'to the foot of the tower', 'take them to the foot of the tower of steps'), temple: place('the temple court', 'to the court of the great temple', 'take them to the court before the great temple, where the scribes sit'), gate: place('the great gate', 'to the great gate in the north', 'take them to Ishtar\'s gate, in the north'),
    yard: place('the brickyard', 'to the brickyard', 'take them to the brickyard, where you are made'), river: place('the river', 'to the river', 'take them down to the landing on the river'),
  },
  zhou: {
    gate: place('the southern gate', 'to the southern gate'), millet: place('the millet', 'to the millet', 'take them to the field of millet, where Shu is'), foundry: place('the foundry', 'to the foundry', 'take them to the foundry, where bronze is cast'), bone: place('the bone workers', 'to the bone workers', 'take them to the yard where bone is worked'),
    deep: place('the palace gate', 'to the gate of the palace city'), great: place('the great court', 'to the great court', 'take them to the great court in the palace city'), stone: place('the standing stone', 'to the standing stone', 'take them to the court with the standing stone'),
  },
};
/** the acts of whoever leads in a city, as gods.mjs lists them */
export const leadActs = (home) => Object.fromEntries(Object.entries(LEAD_PLACES[home]).map(([k, p]) => [`lead ${k}`, p.mind]));
