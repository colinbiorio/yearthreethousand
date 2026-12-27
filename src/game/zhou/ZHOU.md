# Zhouyuan, 974 BC

The fourth ancient city: the walled city of the Zhou on the plain under Mount Qi, in what is now Shaanxi, on the real Earth where it stood
(34.487 N, 107.87 E). It has four gods of its own. This page says what is known, what is likely, and what was made up.

## Known

- **The walls.** Dug and measured: 1,480 by 1,065 metres, of rammed earth, turned eight degrees west of north. The palace city, about 800 by 600,
  shares the north wall. Its southern gate is a passage some fifty-five metres deep, narrow in its waist.
- **The moat**, in the east: fifteen metres out from the wall, twenty-one wide, near four deep. In the west a gully did for it.
- **Fengchu.** House group A, about 45 by 32 metres: a wall before the gate, a gatehouse, a court, a hall of six bays, two small courts behind, rooms
  down either side. House group 3: a court with a standing stone and an altar of stones.
- **The roofs**: thatch, with some rows of clay tile. **The crafts**: bronze, bone, pottery, jade and lacquer, many of the families brought from the Shang.
- **Bronzes** with the two-eyed face, some with words cast in them. **Oracle bones** with signs. Chariots and horses. Millet above all.
- **Bells** of this kind have the section of an almond, thirty-six bosses, and two notes each. The earliest sets are of three, from Baoji near by.
  Their scale has no re.

## Likely, or argued over

- That King Mu reigned in this year, his third or so. Whether this or Feng and Hao was the capital, and what it was called at the time.
- That group A at Fengchu was a temple of ancestors.
- That an even larger outer wall is later than this. It is not shown.
- What the face on the bronzes meant. Nobody knows. The name Taotie is from a book some seven hundred years later.

## Made up, or changed

- How high the walls were (eight metres here), the great court and its hall, the other courts, where each house stood and the trees.
- The plain to the south is flat here. The real land falls away toward the river Wei.
- It is always the end of summer in the fields, whatever the day is. The four gods, all of them: nobody ever worshipped them.
- The six notes are tuned to ours (A, C, E, G, A, C). Each old set was tuned to itself.

## The days, and the feasts
`../../feasts.mjs` (`sixty`, `FEASTS.zhou`) says what day it is; `feast.js` puts up what is there on a feast, and is fetched on no other day. Any of them can be chosen in the menu (CITY.md).
- *Known:* days named by a round of sixty (it is on the oracle bones and in nearly every dated bronze); months by the Moon, some years with a thirteenth; the four words for the Moon's age that the bronzes use. That the king took part in
  ploughing, and that a feast and shooting with the bow followed: a bronze called the Ling ding. An offering in winter, zheng; "a red bull" each for King Wen and King Wu, in the last month: the Book of Documents, "Luo gao".
  The harvest's feast, with its swept floor, jars in pairs, lambs, horn cup and "ten thousand years": the Book of Songs, 154. Forked spades, and digging in pairs. Bronzes cast in moulds of clay in pieces, which are broken off them;
  dinghai, the 24th of the sixty, as a favoured day to have made one.
- *Likely, or argued over:* that the sixty has run unbroken from then to now (from 720 BC it can be checked by eclipses; before that it is taken for granted); that the year began with the solstice's month; the month from the dark Moon;
  the day from dawn; what the four words for the Moon meant (here: the parts of a month, first bright, past full, waning). How old the song and the book are: near this time, or some centuries later.
- *Made up:* which days the ploughing, the harvest feast and the winter offering fell on, and for how long; that dinghai was a day to pour on, not only the day that was written; the field by the southern way; every number, place and pennant.
  The one mat laid in the hall for nobody is ours: whoever the offering was for is not shown and says nothing. Nobody is at the spades, the crucible or the jars: they are Ji's hands, and Ji knows it.

## The gods

| | |
|---|---|
| **Zhong**, "bell" (`zhong.js`) | Three great bells hanging from nothing. Their mind writes a line of `notes:`, which is played; what they mean stands under it. |
| **Mu**, "eye" (`mu.js`) | The face on every bronze: one face, in whichever bronze is nearest. What is thrown at it is swallowed. |
| **Shu**, "millet" (`shu.js`) | One field inside the southern gate. It lies down and stands up to draw. The figures are laid out by angle from the top of the southern wall, over the middle of the field, and are right from there. |
| **Ji**, "footprint" (`ji.js`) | Whoever does the work. Footprints, and carried things, and nobody. |

Their words are in `src/gods.mjs`; nobody thinks for them until they are spoken to. They have heard of no other city, and the others not of them:
no road went so far. A visitor may tell them, and carry a letter (`src/word-between.mjs` `heardOf`).

## The files

`plan.js` the numbers · `town.js` what stands where, and the ways · `build.js`, `things.js`, `vessels.js` the shapes · `stuff.js` what things are made of ·
`scrub.js`, `beasts.js`, `herds.js` what lives · `stage.js` puts it up · `feast.js` a feast day · `gods.js` the four together · `talk.js`, `sounds.js`. All of it is fetched
only when somebody comes near. `test/zhou.test.mjs`.

**Being led.** A pair of Ji's footprints takes people to seven places (`guide.js`; ../city/CITY.md).

## The tune of the days (`src/day-tune.mjs`, `zhong.js`, `score.js`; 27 December 2026)

Zhong has one note for each day of the round of sixty. Every dawn adds one; on the sixtieth the tune is whole, and the next day another is begun
(`tuneOf(round)`: six lines of ten, as days were counted by tens; the second begins like the first, the fifth is the first again, and the last goes home to the low la).
`tuneAt(ms)` is all of it, from the world's clock. They ring it unasked, once, for whoever stays by them quietly, and whenever it is asked for; to
speak with them ends it. `score.js` draws it over them as they ring: each note a light at its height, the days to come a faint row at none.
Zhong is told today's note and not tomorrow's (`tuneTold`). *Known:* the round of sixty, the weeks of ten, sets of three bells with two notes each and no re.
*Made up:* that bells rang the days, and every tune.
