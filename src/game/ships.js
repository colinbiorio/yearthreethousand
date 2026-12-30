// ships.js — THE SHIPS, AS NUMBERS: where one is put, how it flies under the
// hands, where its pilot sits, how a body gets aboard and off. No page, no
// three (the suite runs it); ships/ draws them (skiff.js, dart.js, dhow.js, ark.js, carrier.js).
//
// GAME.md, stage 4: "The five ships: a skiff, a dart, a dhow, an ark, a
// carrier. From one seat to a carrier. Boarded and flown in the void, so they
// are ready when there is somewhere to go." The skiff's brief: "a one-seat open
// craft about five metres long, shaped like a slim reed canoe: a white glazed
// ceramic hull with bronze ribs, an open seat behind a low glass windscreen,
// two small outrigger fins on thin struts, one glowing plasma ring engine at
// the stern." The dart's: "a fast two-seat craft about eleven metres long,
// shaped like a spearpoint: a narrow bronze hull with fine engraved lines, a
// long clear canopy over two seats in tandem, short swept wings of pale alloy,
// two slim plasma engines." The dhow's: "a cargo ship about twenty-eight
// metres long: a wide rounded belly of timber ribs and ceramic plating, a
// raised stern cabin with round windows, two tall folding sails of golden
// solar foil rigged like a lateen sailing boat, a ring of plasma engines under
// the stern." The ark's: "an exploring ship about eighty metres long: a long
// spine of pale alloy and stone-grey ceramic, a slowly turning ring habitat
// round its middle with gardens under glass, a rounded prow with an
// observatory dome of brass and glass, four plasma engines in a cross at the
// stern." The carrier's: "a vast carrier about four hundred metres long, like a
// floating stepped temple: broad terraces of pale stone-like ceramic stacked
// into a long ziggurat, hangar mouths along its sides with tiny craft beside
// them for scale, slender towers, two enormous sails of golden solar foil, a
// row of large plasma ring engines at the stern."
//
// A ship's frame is a body's: its front is +Z, its left +X, and its yaw is
// atan2(x, z) of the way it points. Flown, it turns toward where the eye looks;
// forward drives it along its heading (and up or down as the eye looks up or
// down), back brakes and backs it, left and right slide it, jump lifts it, sink
// lowers it, sprint opens it up. Let be, it slows to a hover where it is. It
// rides no lower than its keel over the water or the ground, and what is solid
// (a building, a hill) stops it.

export const SHIPS = [
  { kind: 'skiff', label: 'skiff', ready: true }, { kind: 'dart', label: 'dart', ready: true }, { kind: 'dhow', label: 'dhow', ready: true },
  { kind: 'ark', label: 'ark', ready: true }, { kind: 'carrier', label: 'carrier', ready: true },
];
export const SKIFF = {
  length: 5.0, beam: 0.95,
  keel: 0.42,                       // m: from its middle down to its keel (it rides no lower)
  hover: 1.0,                       // m: its middle over the water where it is put
  seat: [0, 0.02, -0.55],           // where the pilot's feet are reckoned from (its hips sit a little over), in its frame
  speed: 24, boost: 46, back: 0.4, slide: 8, climb: 9,
  accel: 24, turn: 2.6,             // m/s/s toward the speed asked; rad/s toward the eye's way at most
  spin: 22,                         // rad/s/s: how quickly its turning comes on and goes off (HANDLING, below)
  board: 3.2,                       // m: within this of any part of it, the board key takes its seat (it comes down in reach)
  put: [0, 3.4],                    // m: where it is put from the body: to its left, and ahead
  edges: [[1.3, -0.18, -0.95], [-1.3, -0.18, -0.95]],   // what else of it meets what is solid (its outriggers' tips)
  view: 8.5,                        // m: the eye stands at least this far back aboard
  reach: 2.5,                       // m: how far above or below its seat a body may be and still take it
};
export const DART = {
  length: 11.0, beam: 1.3,
  keel: 0.55, hover: 1.4,
  seat: [0, -0.25, 1.7],            // the front seat of the two (the pilot's), low under the canopy; the other behind it
  rear: [0, -0.25, 0.35],
  speed: 42, boost: 96, back: 0.3, slide: 10, climb: 14,
  accel: 35, turn: 2.2, spin: 12,
  board: 3.6, put: [2.6, -1.3],     // beside the body, its cockpit at the body's shoulder
  edges: [[2.95, 0.08, -3.7], [-2.95, 0.08, -3.7]],   // its wingtips
  view: 13, reach: 2.5,
};
// the dhow's hull at u (0 the stern, 1 the prow): half its width, its sheer (the deck's edge), its depth, its deck
// (ships/dhow.js draws it from these; shipBoxes stands a body on it)
export const DHOW_HULL = {
  halfW: (u) => 3.5 * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * u)), 0.7),
  sheer: (u) => 0.9 + 2.1 * Math.max(0, (u - 0.6) / 0.4) ** 2 + 1.5 * Math.max(0, (0.25 - u) / 0.25) ** 2,
  depth: (u) => 2.6 * Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * u)), 0.5),
};
DHOW_HULL.deck = (u) => DHOW_HULL.sheer(u) - 0.18;
// its crates, as they are drawn and as they are solid: [x, z, wide, high, long]; none where a body steps off the helm
export const DHOW_CARGO = [[-1.55, -1.6, 1.5, 1.1, 2.2], [1.6, 0.4, 1.4, 0.95, 1.3], [1.75, 2.7, 1.1, 0.8, 1.2], [-1.5, 0.9, 1.0, 0.7, 1.0]];
export const DHOW = {
  length: 28, beam: 7,
  keel: 1.8, hover: 3.0,
  seat: [0, 4.75, -8.2],            // the helm: on the stern cabin's roof, at its front, looking over the deck and the sails
  speed: 30, boost: 64, back: 0.3, slide: 6, climb: 8,
  accel: 19, turn: 1.35, spin: 4.5, // heavy: longer to come up to speed and into a turn than the small ones, never sluggish
  board: 6, reach: 8.5, put: [8.5, 8], // beside the body, its stern alongside; boarded from beside it, up to the helm
  edges: [[3.4, 0.5, 0], [-3.4, 0.5, 0], [0, 15.5, 3], [0, 10.5, -4.5], [0, 2.8, 13.6], [0, 3, -13.8]],   // its sides, mastheads, prow, stern
  view: 34,
};
// the ark's ring (round the spine, its axis the ship's +Z), its dome on the prow, its four engines in a cross at the stern;
// what of them meets what is solid: the ring's rim all round (eight points), the dome's top, the engines' outer rims
const ARK_RING = { r: 12, tube: 2.2, z: -4, turn: (2 * Math.PI) / 60 }, ARK_DOME = { at: [0, 3.2, 29], r: 2.8 }, ARK_ENGINES = { off: 6, r: 1.25, z0: -37, z1: -29 };
const ARK_RIM = ARK_RING.r + ARK_RING.tube;
export const ARK = {
  length: 80, beam: 2 * ARK_RIM,
  spine: 2.6,                       // m: the spine's radius
  ring: ARK_RING,                   // the habitat: its radius to the tube's middle, the tube's, where it stands along the spine, its turn (once a minute)
  dome: ARK_DOME, engines: ARK_ENGINES,
  keel: ARK_RIM + 0.4, hover: 16,       // its ring's foot rides clear of the water
  seat: [0, 3.65, 29.4],            // the helm: inside the dome, looking out ahead over the prow
  speed: 46, boost: 110, back: 0.3, slide: 8, climb: 10,
  accel: 23, turn: 0.95, spin: 2.4, // heavier: longer still to come up to speed and into a turn
  // put ahead of the body, pointing its way, far enough off to be seen whole (its ring's top inside the eye's view); boarded
  // from anywhere near it (from where it was called too): the board key lifts the body up into the dome
  door: [0, 0, -40], board: 36, reach: 22, put: [0, 68],
  edges: [
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => [ARK_RIM * Math.cos((k * Math.PI) / 4), ARK_RIM * Math.sin((k * Math.PI) / 4), ARK_RING.z]),
    [0, ARK_DOME.at[1] + ARK_DOME.r, ARK_DOME.at[2]],
    ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [x * (ARK_ENGINES.off + ARK_ENGINES.r), y * (ARK_ENGINES.off + ARK_ENGINES.r), ARK_ENGINES.z0]),
  ],
  view: 95,
};
// the carrier: five terraces stacked into a stepped temple, each set in from the one below, the last BOW metres of each
// narrowing to its prow; two masts with their sails on the top terrace; four slender towers; five ring engines astern
const CARRIER_TERRACES = [
  { hw: 60, z0: -200, z1: 200, y0: -20, y1: -8 }, { hw: 50, z0: -188, z1: 182, y0: -8, y1: 2 }, { hw: 40, z0: -176, z1: 164, y0: 2, y1: 12 },
  { hw: 30, z0: -162, z1: 144, y0: 12, y1: 22 }, { hw: 20, z0: -148, z1: 122, y0: 22, y1: 30 },
];
const CARRIER_MASTS = [{ z: 50 }, { z: -70 }].map((m) => ({ ...m, foot: 30, top: 150, yard: 145, boom: 50, wide: 42, narrow: 32 }));
const CARRIER_TOWERS = [[24, 60, 22, 85], [-24, 60, 22, 85], [14, -130, 30, 105], [-14, -130, 30, 105]].map(([x, z, y0, y1]) => ({ x, z, y0, y1 }));
const CARRIER_ENGINES = { xs: [-40, -20, 0, 20, 40], y: -14, z: -207, r: 6 };
// …and eight under it, let into its lowest terrace's underside, that hold it up (four along each side)
const CARRIER_UNDER = [-150, -60, 30, 110].flatMap((z) => [[28, z], [-28, z]]);
export const CARRIER = {
  length: 400, beam: 120, bow: 70, bowNarrow: 0.25,
  terraces: CARRIER_TERRACES, masts: CARRIER_MASTS, towers: CARRIER_TOWERS, engines: CARRIER_ENGINES, under: CARRIER_UNDER, underR: 5,
  keel: 21, hover: 30,              // its lowest terrace's underside rides clear of the water
  seat: [0, 30.6, 108],             // the helm: in a pavilion at the front of the top terrace, looking out over the prow
  speed: 72, boost: 170, back: 0.3, slide: 12, climb: 14,
  accel: 29, turn: 0.7, spin: 1.4,  // the weightiest, a temple under way: the longest to its speed and into a turn, and quick enough for its size
  // put far ahead of the body, pointing its way, so the eye sees it whole (its sails' tops inside the view); boarded from
  // anywhere within a few hundred metres of it (from where it was called too): the board key lifts the body up to its helm
  door: [0, 0, -212], board: 260, reach: 140, put: [0, 450],
  edges: [
    ...[-200, -145, -90, -35, 20, 75, 130].flatMap((z) => [[60, -20, z], [-60, -20, z]]), [15, -20, 200], [-15, -20, 200],
    ...CARRIER_MASTS.flatMap((m) => [[0, m.top, m.z], [m.wide, m.yard, m.z], [-m.wide, m.yard, m.z]]),
    ...CARRIER_TOWERS.map((t) => [t.x, t.y1, t.z]),
    [CARRIER_ENGINES.xs[0] - CARRIER_ENGINES.r, CARRIER_ENGINES.y, CARRIER_ENGINES.z], [CARRIER_ENGINES.xs[4] + CARRIER_ENGINES.r, CARRIER_ENGINES.y, CARRIER_ENGINES.z],
  ],
  view: 540,
};
export const KIND = { skiff: SKIFF, dart: DART, dhow: DHOW, ark: ARK, carrier: CARRIER };
// HOW EACH SIZE HANDLES (Colin, 19 Nov 2026: "the larger the ship gets, the harder it is to move"). A bigger ship is
// weightier, never sluggish: faster across the ground (it has its own length to cover: the carrier crosses its 400 m in
// under six seconds), longer to come up to its speed (a second for the skiff, two and a half for the carrier) and
// longer into a turn, its turning coming on and going off at its `spin` (so it swings into a turn and out of it onto
// the way the eye looks, never past it: a quarter turn takes the skiff 0.7 s, the carrier 2.7 s). It slows harder than
// it speeds up (BRAKE): let go at its speed, every one of them is still within two seconds.
export const BRAKE = 1.6;
// how much each rides up and down on its hover, and how quickly, as it waits (none under way). It is the ship's own
// (s.bob), so its drawing and what of it a body stands on rise and fall together.
export const BOB = { skiff: [0.03, 1.6], dart: [0.03, 1.4], dhow: [0.06, 0.9], ark: [0.15, 0.4], carrier: [0.4, 0.25] };
const kindOf = (s) => KIND[s.kind] || SKIFF;
const toward = (a, b, max) => (Math.abs(b - a) <= max ? b : a + Math.sign(b - a) * max);
const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const cleanShip = (k) => (SHIPS.some((s) => s.kind === k && s.ready) ? k : 'skiff');

// its heading's way, its left, and a point of its own frame (x left, y up, z ahead) in the world, by its yaw alone
export const ahead = (s) => [Math.sin(s.yaw), 0, Math.cos(s.yaw)];
export const leftOf = (s) => [Math.cos(s.yaw), 0, -Math.sin(s.yaw)];
export function shipPoint(s, [x, y, z]) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.p[0] + c * x + n * z, s.p[1] + y, s.p[2] - n * x + c * z]; }
// …and turned as it is turned: its bank (about its length), its tilt (nose down is +: three's x), its heading: three's
// 'YXZ', as the drawings turn it (ships/*.js), riding on its bob. Where its pilot sits is this (a ship pointing straight
// up carries its helm straight up with it). It is turned as it is DRAWN: what the hands' rule says, and what its ride
// adds to that (RIDE, below: s.ride; a ship with none is turned by the rule alone, as what is solid asks of it).
export const drawnOf = (s) => { const r = s.ride; return r ? [(s.tilt || 0) + r.nod, s.yaw + r.swing, (s.bank || 0) + r.roll] : [s.tilt || 0, s.yaw, s.bank || 0]; };
export function posePoint(s, [x, y, z]) {
  const [tilt, yaw, bank] = drawnOf(s);
  const cb = Math.cos(bank), sb = Math.sin(bank), ct = Math.cos(tilt), st = Math.sin(tilt), c = Math.cos(yaw), n = Math.sin(yaw);
  const x1 = x * cb - y * sb, y1 = x * sb + y * cb, y2 = y1 * ct - z * st, z2 = y1 * st + z * ct;
  return [s.p[0] + c * x1 + n * z2, s.p[1] + (s.bob || 0) + y2, s.p[2] - n * x1 + c * z2];
}
// the way its nose points
export const noseOf = (s) => { const cp = Math.cos(s.tilt || 0); return [Math.sin(s.yaw) * cp, -Math.sin(s.tilt || 0), Math.cos(s.yaw) * cp]; };
export const seatAt = (s) => posePoint(s, kindOf(s).seat);
export const doorAt = (s) => shipPoint(s, kindOf(s).door || kindOf(s).seat);   // where it is boarded from: its seat, or (the ark) its door

// CLIMB AND DIVE, AND THE BANK (Colin, 19 Nov 2026: "ships should be able to go straight up -- the angle of
// incline/decline seems quite limited, but it would be better if they could actually go up and down. and when they
// turn, the ship should rotate with it like a plane would"). Driven, a ship's nose comes up or down toward where the eye
// looks (past a little either way), PITCH_GAIN times as steep, so the eye's furthest up or down is straight up or down;
// it comes round at its turn a second at most, and let be, it comes level. It goes the way its nose points. Turning under
// way it banks as a plane does (the tangent of its bank is its speed times its turn over g), up to its own BANK (the
// small ones steeper than the big), never so far that its side would touch the water, and it levels out of it.
export const PITCH_GAIN = 1.5;
export const BANK = { skiff: 1.1, dart: 1.3, dhow: 0.75, ark: 0.7, carrier: 0.55 };
// HOW A SHIP RIDES (29 Dec 2026: under way a ship is to look as a real one flies, not stiff). Each ship's own numbers in
// ONE table (a sixth ship is one more row), and three things done with them:
// 1. THE ROLL COMES FIRST, AND THE TURN OF IT. Its bank is a weight on a spring (`pace`, radians a second; `ease`, how
//    hard it is damped: under 1, so it goes a little past and comes back). Asked into a turn it rolls toward the bank that
//    turn needs (BANK, above), slowly at first; and where the turn is a banked one, its heading comes round only as far as
//    its roll has come (`lead`: 1 wholly, 0 not at all: the winged dart turns because it rolls; the carrier swings its
//    length round on its thrusters and heels as it goes). Hanging still it turns as it ever did, there being nothing to
//    bank against, and at any speed it still comes onto the eye's way and not past it.
// 2. A HARD TURN COSTS. Banked, it gives up a share of its speed (`drag`: at a bank of a quarter turn) and sags (`sag`,
//    metres, at the same; never into what is under it), and has both back as it levels.
// 3. THE BODY ANSWERS WHAT IS DONE TO IT (stepRide: s.ride, what is drawn over the rule; what is solid goes by the rule).
//    Its nose dips as it gathers speed and lifts as it slows (`nose`, radians at its own acceleration), so a stop is a
//    flare that rocks back; its tail swings wide as a turn comes on and goes off (`tail`), its nose carries on a moment
//    when it is pitched (`give`), it lags a rise and floats over the top of one (`float`); hanging still it wanders and is
//    brought back (`wander`, radians), never twice the same; the wind leans it and turns its nose (`gust`, radians in
//    20 m/s); far over its own speed, or in rough air, or in the light, it shudders (`shake`). All of these on springs
//    of its own pace (`rock` their damping), so each ship settles at its own weight; standing on its feet it is still.
// 4. ITS ENGINES ANSWER (JETS, below the thrusters' own rule): its flames come up as an engine spools, each ship's at
//    its own pace, burn low to hold it up as it hangs, and unevenly in a turn; and their heat is said (HEAT).
// The pace goes down with the size as a real craft's does (its quickness about as the root of its length, eased for the
// great ones so that they still answer the hand), and so do the angles: a degree at the carrier's prow is three metres.
export const RIDE = {
  skiff: { pace: 9, ease: 0.64, rock: 0.42, lead: 0.8, drag: 0.07, sag: 0.25, nose: 0.14, give: 0.45, tail: 0.4, float: 0.3, wander: 0.02, gust: 0.1, shake: 0.005 },
  dart: { pace: 7, ease: 0.64, rock: 0.44, lead: 0.9, drag: 0.08, sag: 0.6, nose: 0.09, give: 0.45, tail: 0.35, float: 0.3, wander: 0.012, gust: 0.06, shake: 0.004 },
  dhow: { pace: 3.8, ease: 0.62, rock: 0.46, lead: 0.55, drag: 0.06, sag: 0.9, nose: 0.07, give: 0.4, tail: 0.3, float: 0.3, wander: 0.01, gust: 0.05, shake: 0.002 },
  ark: { pace: 2.4, ease: 0.64, rock: 0.5, lead: 0.4, drag: 0.05, sag: 1.5, nose: 0.045, give: 0.35, tail: 0.22, float: 0.25, wander: 0.005, gust: 0.02, shake: 0.0008 },
  carrier: { pace: 1.5, ease: 0.66, rock: 0.55, lead: 0.25, drag: 0.04, sag: 3, nose: 0.025, give: 0.3, tail: 0.15, float: 0.25, wander: 0.002, gust: 0.008, shake: 0.0003 },
};
// a weight on a spring, one step of it: from x (moving at u) toward `to`, at w radians a second, damped z (under 1). The
// step is the spring's own answer, not a sum of small pushes, so it is the same at 30, 60 or 120 frames a second and
// after one long frame (a tab that slept) it has simply settled. → [x, u]
const SPRUNG = [0, 0];
export function sprung(x, u, to, w, z, dt) {
  const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), n = Math.sin(wd * dt), a = x - to, b = (u + z * w * a) / wd;
  SPRUNG[0] = to + e * (a * c + b * n); SPRUNG[1] = e * (u * c - (z * w * b + wd * a) * n);
  return SPRUNG;
}
// a slow wandering in -1..1 that never comes round (three rates with no common measure), each wave leaning: slowly
// out, quickly back, as a hand corrects a drift
const lean = (x) => Math.sin(x + 0.55 * Math.sin(x));
const wob = (x, ph) => (lean(x + ph) + 0.6 * lean(x * 1.618 + ph * 2.3 + 1.7) + 0.4 * lean(x * 2.717 + ph * 3.1 + 4.1)) / 2;
// THE THRUSTERS POINT THE WAY THE SHIP IS DRIVEN (Colin, 19 Nov 2026: "make the thrusters point in the direction that
// the ship is moving, and for the giant carrier, perhaps add some to the bottom of the craft too"). What drives a ship
// is what holds it up and what sends it the way asked of it: up, and JET_PUSH times the speed asked over its own. s.jet
// is the way its exhaust goes for that, in its own frame (astern is [0, 0, -1]): straight down as it hangs still, back
// and a little down under way, astern at its throttle's top and in the light, down and aside as it rises or slides, and
// never upward. Its nozzles turn no further from astern than its SWIVEL (the skiff's right down; the great ones' part of
// the way: the carrier has thrusters under it for the rest), and swing there at JET_RATE, not at once. s.lift is how
// hard what holds it up works (those thrusters under the carrier are as bright): most as it rises, some as it hangs
// still, less as its speed carries it, least as it sinks (until the ground is near and it burns to slow itself: SETTLE).
export const SWIVEL = { skiff: Math.PI / 2, dart: 1.2, dhow: 1.0, ark: 0.75, carrier: 0.6 };
export const JET_PUSH = 3, JET_RATE = 3.5;
// LANDING GEAR (Colin, 19 Nov 2026: "landing gear would be sick"). Each kind's legs: where they hinge under it (y, and
// each [x, z]), how far their feet reach below its keel (len), how thick (r). s.gear is how far down they are: they come
// down (GEAR_TIME s) when it is slow and low over the water or the ground, and fold away as it flies off. Down, it
// rides no lower than its feet: sunk onto the ground, it stands on them.
export const GEAR = {
  skiff: { len: 0.45, y: -0.3, r: 0.028, legs: [[0.3, 1.2], [-0.3, 1.2], [0, -1.6]] },
  dart: { len: 0.7, y: -0.3, r: 0.04, legs: [[0, 3.2], [0.5, -2.6], [-0.5, -2.6]] },
  dhow: { len: 1.0, y: -1.0, r: 0.09, legs: [[1.8, 4], [-1.8, 4], [1.8, -6], [-1.8, -6]] },
  ark: { len: 1.0, y: -2.3, r: 0.26, legs: [[1.6, 21], [-1.6, 21], [1.6, -24], [-1.6, -24]] },
  carrier: { len: 6, y: -20, r: 1.1, legs: [-170, -80, 10, 100].flatMap((z) => [[46, z], [-46, z]]) },
};
export const GEAR_TIME = 1.2;
// should its legs be down: slow, and its keel within a few leg-lengths of what is under it
export const gearWanted = (S, G, over, speed) => over < 3 * G.len + 2 && speed < 0.6 * S.speed;
// SETTING DOWN (29 Dec 2026). Close over what is under it a ship comes down no faster than SETTLE lets it: `rate` a
// second of the room it has left over where it would stand on its legs, and never slower than `least` (m/s). So the
// last metres of a descent slow as a pilot flares one (the air under it cushions it), and its legs have the time to
// come down. Then its legs take its weight (stepRide): they give `give` of their length at most; as its feet meet the
// ground it goes down onto them by about `dip` of that and comes up again, and it stands `sit` of it down while it
// stands, so that rising, its legs lengthen before its feet leave the ground. (s.ride.press: how far its legs are
// pressed, metres; ships/gear.js draws them as much shorter.) What slows it is its engines: the more of its sinking the
// cushion holds back, the harder they burn, up to `flare` of their burn at its own speed over all the rest (the flare
// of a landing: it is what throws the ground out from under it, washOf), and they are out again as its feet take it.
// Over water there is nothing to stand on: where `wet` says so its legs stay folded, and it comes down to its keel.
export const SETTLE = { rate: 2, least: 1.2, give: 0.35, dip: 0.8, sit: 0.25, flare: 0.8 };
// a way in the world (a direction, not a place) in a ship's own frame, turned as it is turned: posePoint, undone
export function toPose(s, [X, Y, Z], rule = false) {
  const [tilt, yaw, bank] = rule ? [s.tilt || 0, s.yaw, s.bank || 0] : drawnOf(s);
  const cb = Math.cos(bank), sb = Math.sin(bank), ct = Math.cos(tilt), st = Math.sin(tilt), c = Math.cos(yaw), n = Math.sin(yaw);
  const x1 = c * X - n * Z, z2 = n * X + c * Z, y1 = Y * ct + z2 * st;
  return [x1 * cb + y1 * sb, -x1 * sb + y1 * cb, -Y * st + z2 * ct];
}
// a way swung toward another by at most `max` radians (two nearly opposite: by way of astern)
function swing(a, b, max) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (d < -0.8) { b = [0, 0, -1]; d = -a[2]; }
  const ang = Math.acos(Math.max(-1, Math.min(1, d)));
  if (ang <= max) return [b[0], b[1], b[2]];
  const k = max / ang, sn = Math.sin(ang), wa = Math.sin((1 - k) * ang) / sn, wb = Math.sin(k * ang) / sn;
  return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb];
}
// the way a ship's exhaust would go to push it along `push` (the world's), kept within its swivel of astern
export function jetFor(s, push) {
  const d = toPose(s, push, true), n = Math.hypot(d[0], d[1], d[2]);   // (by the rule's pose: its nozzles do not chase its own swaying)
  if (!(n > 1e-9)) return [0, 0, -1];
  const j = [-d[0] / n, -d[1] / n, -d[2] / n], most = SWIVEL[s.kind] ?? 1, off = Math.acos(Math.max(-1, Math.min(1, -j[2])));
  if (off <= most) return j;
  const side = Math.hypot(j[0], j[1]);
  if (side < 1e-6) return [0, 0, -1];                    // asked to push it straight back: its nozzles stay astern
  const k = Math.sin(most) / side;
  return [j[0] * k, j[1] * k, -Math.cos(most)];
}

// ENGINES THAT ANSWER (RIDE, 4; 29 Dec 2026). JETS: each ship's nozzles as the drawings put them (ships/*.js: a pivot's
// place in its own frame, the nozzle's radius, how many radii long its flame is at the ship's own speed;
// test/ship-ride.test.mjs holds the two together), `spool`, how quick its engines come up to what is asked of them (a
// spring's radians a second, damped SPOOL_EASE: a small ship's answer at once and go a little past, the carrier's swell
// and are late), and `hold`, how hard its nozzles burn to hold it up as it hangs (as s.lift says: more as it rises,
// hardly at all as it sinks, nothing on its feet; the carrier's own are the eight under it). `side` and `high` are
// where a nozzle is among the others, -1 to 1: in a turn the ones on the outside of it burn harder and the inner ones
// less, and the upper ones as its nose goes down (JET_DIFF of their burn at its full turn).
const among = (list) => { const mid = (i) => list.reduce((a, n) => a + n.at[i], 0) / list.length, far = (i) => Math.max(1e-9, ...list.map((n) => Math.abs(n.at[i] - mid(i))));
  return list.map((n) => ({ ...n, side: Math.abs(n.at[0] - mid(0)) < 1e-6 ? 0 : (n.at[0] - mid(0)) / far(0), high: Math.abs(n.at[1] - mid(1)) < 1e-6 ? 0 : (n.at[1] - mid(1)) / far(1) })); };
export const JETS = {
  skiff: { spool: 7, hold: 0.3, nozzles: among([{ at: [0, 0.12, -SKIFF.length / 2 - 0.32], r: 0.34 * 0.84, long: 5 }]) },
  dart: { spool: 6, hold: 0.28, nozzles: among([-1, 1].map((sd) => ({ at: [sd * 0.908, 0.17, -5.98], r: 0.17, long: 13 }))) },
  dhow: { spool: 3.6, hold: 0.25, nozzles: among([{ at: [0, -0.55, -DHOW.length / 2 - 0.45], r: 1.15 * 0.9, long: 5.5 }]) },
  ark: { spool: 2.6, hold: 0.18, nozzles: among([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ux, uy]) => ({ at: [ux * ARK_ENGINES.off, uy * ARK_ENGINES.off, ARK_ENGINES.z0 - 0.15], r: ARK_ENGINES.r * 0.86, long: 7 }))) },
  carrier: { spool: 1.7, hold: 0, nozzles: among(CARRIER_ENGINES.xs.map((x) => ({ at: [x, CARRIER_ENGINES.y, CARRIER_ENGINES.z + 0.6], r: CARRIER_ENGINES.r * 0.84, long: 9 }))),
    under: CARRIER_UNDER.map(([x, z]) => ({ at: [x, CARRIER_TERRACES[0].y0 - 0.9, z], r: 5 })) },
};
export const SPOOL_EASE = 0.62, JET_DIFF = 0.3;
// A NECK FOR A SMALL NOZZLE (JET_NECK): a small nozzle that turns far cannot be seen to turn (the dart's is a ring a hand's breadth long, and it
// swings through 69 degrees), so it has one: so many of its own radii of ball and banded sleeve between its mount and
// its petals (ships/hull.js draws it; its flame and its heat begin that much further along its jet). The greater
// ships' nozzles are seen to turn by their size, and the skiff's and the dhow's ring engines turn whole.
export const JET_NECK = { dart: 2.2 };
// how hard a ship's engines burn (0 to about 1.4; 1 at its own speed): what its ride has spooled up (a ship that has
// not ridden yet: what is asked)…
export const burn = (s) => s.ride?.burn ?? (s.thrust || 0);
// …and nozzle `n` of them (an entry of JETS[kind].nozzles)
export function burnOf(s, n) {
  const b = burn(s); if (!(b > 0)) return 0;
  const S = kindOf(s), one = (v) => Math.max(-1, Math.min(1, v));
  return Math.max(0, b * (1 - JET_DIFF * n.side * one((s.spin || 0) / S.turn) + JET_DIFF * n.high * one((s.ride?.turn || 0) / S.turn)));
}
// how long its flame is drawn, metres (ships/hull.js draws it so)
export const flameLong = (n, on) => n.r * n.long * (0.25 + 0.95 * Math.min(1.4, on));
// THE HEAT OF THE ENGINES, for a shimmer of the air over them (nothing here draws anything). HEAT is a plain list, kept
// up to date once a frame by heatOf(the place's ships): one entry for each nozzle that burns, { p: [x, y, z], the
// middle of its flame in the world; r, metres: half the flame's length, and never less than the nozzle's own radius;
// k, how hard it burns: 0 to about 1.4, 1 at the ship's own speed }. It is empty when no engine burns. The entries
// are kept and written over the next frame: read them, do not keep them.
export const HEAT = [];
const HEAT_KEPT = [];
export function heatOf(ships, out = HEAT) {
  let n = 0;
  const put = (s, at, way, far, r, k) => {
    const e = HEAT_KEPT[n] || (HEAT_KEPT[n] = { p: [0, 0, 0], r: 0, k: 0 }), q = posePoint(s, [at[0] + way[0] * far, at[1] + way[1] * far, at[2] + way[2] * far]);
    e.p[0] = q[0]; e.p[1] = q[1]; e.p[2] = q[2]; e.r = r; e.k = k; out[n++] = e;
  };
  for (const s of ships || []) {
    const J = JETS[s.kind]; if (!J) continue;
    const way = s.jet || [0, 0, -1];
    for (const z of J.nozzles) { const on = burnOf(s, z); if (on > 0.03) { const long = flameLong(z, on); put(s, z.at, way, (0.3 + (JET_NECK[s.kind] || 0)) * z.r + long / 2, Math.max(z.r, long / 2), on); } }
    const up = Math.min(1.4, s.lift || 0);
    if (J.under && up > 0.03) for (const z of J.under) put(s, z.at, [0, -1, 0], z.r * up, z.r * (1 + up), up);
  }
  out.length = n;
  return out;
}
// WHAT A SHIP STIRS UNDER IT (29 Dec 2026; ships/wake.js draws it, nothing here does). WASH is a plain list, as HEAT
// is, kept up to date once a frame by washOf(the place's ships, floorAt): one entry for each place where a ship stirs
// the ground or the water: { p: [x, y, z], on the floor; k, how hard, 0 to 1; r, metres: half its width; v: [x, z],
// the way it is blown along the floor, m/s; jet: under a nozzle (true) or behind a hull (false) }. Two things stir it:
// 1. A NOZZLE THAT POINTS DOWN (its jet falling more than `down` of its way), where that jet meets the floor, if that
//    is within `reach` of its flame's lengths and two metres: hardest close under it, nothing at the reach's end. The
//    carrier's eight under it are such, within `under` of their radii, as hard as they hold it up.
// 2. A HULL THAT GOES LOW AND QUICK: under its stern, when its keel is within `low` metres and half its beam of the
//    floor and it goes faster than `slow`: as hard as it is quick (1 at its own speed) and low.
// A ship in the light or under the water stirs nothing, nor one on its feet (its engines are out). The entries are
// kept and written over the next frame: read them, do not keep them.
export const WASH_RULE = { reach: 4, down: 0.15, under: 8, low: 3, slow: 4, blow: 12 };
export const WASH = [];
const WASH_KEPT = [];
export function washOf(ships, floorAt = () => 0, out = WASH) {
  let n = 0; const Q = WASH_RULE;
  const put = (x, y, z, k, r, vx, vz, jet) => { const e = WASH_KEPT[n] || (WASH_KEPT[n] = { p: [0, 0, 0], k: 0, r: 0, v: [0, 0], jet: false }); e.p[0] = x; e.p[1] = y; e.p[2] = z; e.k = k; e.r = r; e.v[0] = vx; e.v[1] = vz; e.jet = jet; out[n++] = e; };
  const fall = (s, at, way, reach, r, on) => {
    const a = posePoint(s, at), b = posePoint(s, [at[0] + way[0], at[1] + way[1], at[2] + way[2]]), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    if (!(dy < -Q.down)) return;
    let far = Math.max(0, (a[1] - floorAt(a[0], a[2])) / -dy); far = Math.max(0, (a[1] - floorAt(a[0] + dx * far, a[2] + dz * far)) / -dy);   // (by the floor under it, then by the floor where that lands)
    if (!(far < reach)) return;
    const x = a[0] + dx * far, z = a[2] + dz * far, k = Math.min(1, on) * (1 - far / reach) ** 2;
    if (k > 0.01) put(x, floorAt(x, z), z, k, r * 1.5 + 0.35 * far, dx * Q.blow * Math.min(1, on), dz * Q.blow * Math.min(1, on), true);
  };
  for (const s of ships || []) {
    const J = JETS[s.kind]; if (!J || s.sub || (s.light && s.light.phase !== 'gather')) continue;
    const S = kindOf(s), way = s.jet || [0, 0, -1];
    for (const z of J.nozzles) { const on = burnOf(s, z); if (on > 0.03) fall(s, z.at, way, Q.reach * flameLong(z, on) + 2, z.r, on); }
    const up = Math.min(1.4, s.lift || 0) * (1 - (s.ride?.load || 0));
    if (J.under && up > 0.03) for (const z of J.under) fall(s, z.at, [0, -1, 0], Q.under * z.r * up, z.r, up);
    const flat = Math.hypot(s.v[0], s.v[2]);
    if (flat > Q.slow) {
      const q = shipPoint(s, [0, 0, -S.length / 2]), floor = floorAt(q[0], q[2]), over = Math.max(0, s.p[1] + (s.bob || 0) - S.keel - floor), low = Q.low + S.beam / 2;
      if (over < low) put(q[0], floor, q[2], Math.min(1, flat / S.speed) * (1 - over / low), S.beam / 2 + 0.5, s.v[0], s.v[2], false);
    }
  }
  out.length = n;
  return out;
}
// …AND IN A HARD TURN AT SPEED ITS TIPS DRAW THE WET OUT OF THE AIR. TIPS: the kinds that have such tips, and where
// they are (their `edges`: the skiff's outriggers', the dart's wings'); tipsOn(s, wet): how strongly, 0 to 1 (`wet`:
// how damp the air is, 0 to 1): nothing under the lesser bank of VAPOUR or the lesser share of its own speed, all of it
// over the greater of each.
export const TIPS = { skiff: SKIFF.edges, dart: DART.edges };
export const VAPOUR = { bank: [0.55, 1.05], speed: [0.4, 0.7] };          // (a hard turn itself costs a ship a fifth of its speed)
export function tipsOn(s, wet = 0) {
  if (!TIPS[s.kind] || s.sub || (s.light && s.light.phase !== 'gather')) return 0;
  return Math.max(0, Math.min(1, wet)) * smooth01(VAPOUR.bank[0], VAPOUR.bank[1], Math.abs(drawnOf(s)[2])) * smooth01(VAPOUR.speed[0], VAPOUR.speed[1], Math.hypot(s.v[0], s.v[2]) / kindOf(s).speed);
}

// put by the body (near enough to board), pointing the way it faces, riding at its hover over what is under it; called
// from the air (Colin, 19 Nov 2026: "remove necessity to be on the ground to call a ship"), it comes to the body's height
// instead (its seat about level with the body's feet), and waits there
export function placeShip(body, floorAt = () => 0, kind = 'skiff') {
  const k = cleanShip(kind), S = KIND[k], [side, fwd] = S.put, c = Math.cos(body.yaw), n = Math.sin(body.yaw);
  const x = body.p[0] + n * fwd + c * side, z = body.p[2] + c * fwd - n * side, low = floorAt(x, z) + S.hover;
  return { kind: k, p: [x, Math.max(low, (body.p[1] || 0) - S.seat[1]), z], v: [0, 0, 0], yaw: body.yaw, spin: 0, bank: 0, roll: 0, tilt: 0, thrust: 0, t: 0, bob: 0, thr: 0, light: null, jet: jetFor({ kind: k, yaw: body.yaw }, [0, 1, 0]), lift: 0.5, gear: 1 };
}

// THE THROTTLE (Colin, 19 Nov 2026: "for speed -- let's actually do this right. when you hold down shift, speed should
// increase, and a throttle should show up which you can control with mouse -- but also, you should be able to hit digit to
// control speed -- 0 being lightspeed and 1 being just above the non-shift speed"). s.thr runs from 0 (the ship's own
// speed, as forward drives it) through the notches 1 to 9, each the same share faster than the last (9 is TOP times its own
// speed), to 10: the light. Held, sprint opens it RISE notches a second (SLOW past 9, so the light is not come to by
// accident); let go, it stays where it is. Above nothing it flies the ship on where its nose points with no hand on
// forward; back cuts it to nothing, a brake. The digits, the wheel and the gauge set it (view.js).
export const THROTTLE = { top: 12, rise: 3, slow: 0.8, notches: 9 };
export const speedAt = (S, thr) => S.speed * Math.pow(THROTTLE.top, Math.min(THROTTLE.notches, Math.max(0, thr || 0)) / THROTTLE.notches);
// LIGHTSPEED, aboard alone (Colin, 19 Nov 2026: "for lightspeed travel i really only meant when you're in a ship"; and of
// coming out of it: "you should always continue going forward, and in front of you, there's the island. like, a globe").
// The throttle at its top (0, the wheel or the gauge to its top, sprint held past 9) gathers the light about the ship
// (GATHER s; brought down then, nothing comes of it). Then it goes where its nose points, steered as ever, its speed from
// the throttle's top doubling and doubling until RISE s in it is the speed of light: C, exactly, in real metres a real
// second, and no faster. His standing rule (13 Nov 2026) is that far journeys take the time light takes ("they'll have
// to actually wait the time it takes for light to travel ... no skipping"): so what it counts (s.light.dist) is the true
// way gone at that speed, in real time (as far as the Sun: 8.3 minutes), and nothing here shortens it.
// Brought down again (a digit, back, the wheel, the gauge) it comes OUT: on along its heading, level, its speed falling
// over OUT s to the throttle's, the veil lifting and the streaks running out ahead.
// Until there is a real globe to fly round, the ship itself goes no faster than CAP nor higher than CEIL in the light,
// and where it comes out on a small flat map is the view's and wrap.js's (the map as a globe), so no number is ever
// huge; the rest of the way is counted and drawn (light.js), not travelled.
export const LIGHT = { c: 299792458, rise: 7, gather: 0.4, out: 2.4, cap: 1500, lift: 140, ceil: 60000 };
const ease01 = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));
const smooth01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the throttle set (0 to 10; 10 is the light)
export function setThrottle(s, to) {
  const t = Math.max(0, Math.min(10, +to || 0));
  if (t >= 10) { s.thr = 10; if (!s.light || s.light.phase === 'out') s.light = { phase: 'gather', t: 0, gatherT: LIGHT.gather, v: 0, dist: s.light?.dist || 0, dir: noseOf(s), frac: 0, veil: 0, u: 0 }; return s; }
  s.thr = t;
  const L = s.light;
  if (L && L.phase === 'gather') s.light = null;
  else if (L && L.phase === 'go') { L.phase = 'out'; L.t = 0; L.vOut = L.v; L.fracOut = L.frac; L.veilOut = L.veil; L.placed = false; }
  return s;
}
function stepLight(s, S, dt) {
  const L = s.light;
  L.t += dt;
  if (L.phase === 'gather') {
    if (L.t >= L.gatherT) { L.phase = 'go'; L.t = 0; L.y0 = s.p[1]; L.v0 = Math.max(speedAt(S, THROTTLE.notches), Math.hypot(...s.v)); L.k = Math.log(LIGHT.c / L.v0) / LIGHT.rise; L.v = L.v0; }
    return;
  }
  if (L.phase === 'go') {
    L.v = Math.min(LIGHT.c, L.v0 * Math.exp(L.k * L.t));
    L.frac = Math.log(L.v / L.v0) / Math.log(LIGHT.c / L.v0); L.veil = smooth01(0.06, 0.32, L.frac);
  } else {
    const u = Math.min(1, L.t / LIGHT.out), e = ease01(u), to = speedAt(S, Math.min(s.thr || 0, THROTTLE.notches));
    L.u = u; L.v = Math.exp(Math.log(L.vOut) + (Math.log(to) - Math.log(L.vOut)) * e);
    L.frac = L.fracOut * (1 - smooth01(0, 0.8, u)); L.veil = L.veilOut * (1 - smooth01(0.1, 0.7, u));
    if (u >= 1) { s.light = null; return; }
  }
  L.dist += L.v * dt;
}
// what the light says, in a line: how fast, how far out, and the farthest thing of ours it has come as far as
const MARKS = [[4.017e16, 'as far as Proxima Centauri'], [4.5e12, 'past Neptune\'s orbit'], [7.78e11, 'as far as Jupiter\'s orbit'], [1.496e11, 'as far as the Sun'], [3.844e8, 'past the Moon']];
const num = (x, f = 1) => x.toLocaleString('en-US', { maximumFractionDigits: x < 10 ? f : 0 });
export function lightFar(d) {
  const ls = d / LIGHT.c;
  if (d < 1000) return `${Math.round(d)} m`;
  if (ls < 1) return `${num(d / 1000)} km`;
  if (ls < 60) return `${num(ls)} light-second${ls < 1.05 ? '' : 's'}`;
  if (ls < 3600) return `${num(ls / 60)} light-minute${ls < 63 ? '' : 's'}`;
  if (ls < 86400) return `${num(ls / 3600)} light-hour${ls < 3780 ? '' : 's'}`;
  if (ls < 31557600) return `${num(ls / 86400)} light-day${ls < 90720 ? '' : 's'}`;
  return `${num(ls / 31557600, 2)} light-years`;
}
export function lightLine(L, ahead = '') {
  if (!L) return '';
  if (L.phase === 'gather') return 'the light gathers';
  if (L.phase === 'out') return `out of the light · ${lightFar(L.dist)} flown${ahead ? ' · ' + ahead : ''}`;
  const v = L.v, speed = v >= LIGHT.c ? 'the speed of light' : v >= LIGHT.c * 0.01 ? `${(v / LIGHT.c).toFixed(v >= LIGHT.c * 0.1 ? 2 : 3)} c` : v >= 1000 ? `${num(v / 1000)} km/s` : `${Math.round(v)} m/s`;
  const mark = MARKS.find(([m]) => L.dist >= m);
  return `lightspeed · ${speed} · ${lightFar(L.dist)} out${mark ? ' · ' + mark[1] : ''}`;
}

// One step of a ship under the hands (inp: move [right, forward], yaw and pitch of the eye, up, down, sprint), over a
// floor (floorAt(x, z): the water's or the ground's height there) and against what is solid (solid([x, y, z])).
export function stepShip(s, inp, dt, { floorAt = () => 0, solid = () => false, air = null, wet = null } = {}) {
  const S = kindOf(s);
  s.t += dt;
  // its heading turns toward where the eye looks (the eye looks along −Z at its yaw 0: the way a body faces is that plus
  // π): as fast as its turn, but never faster than lets its spin stop it on that way, and the turning comes on and goes
  // off at its spin
  const want = wrap(inp.yaw + Math.PI), err = wrap(want - s.yaw), spin = S.spin || S.turn * 10, R = RIDE[s.kind] || RIDE.skiff;
  // …and where that turn is a banked one (RIDE, 1), no further than its roll has come toward the bank the turn needs
  const ask = Math.sign(err) * Math.min(S.turn, Math.sqrt(2 * spin * Math.abs(err)));
  const needs = Math.min(Math.atan((Math.hypot(s.v[0], s.v[2]) * Math.abs(ask)) / 9.8), BANK[s.kind] || 1, s.room ?? 2);
  const come = needs > 1e-6 ? Math.min(1, Math.max(0, (-Math.sign(ask) * (s.bank || 0)) / needs)) : 1;
  s.spin = toward(s.spin || 0, ask * (1 - R.lead * smooth01(0.05, 0.35, needs) * (1 - come)), spin * dt);
  if (Math.abs(err) <= Math.abs(s.spin * dt) + 1e-9 && s.spin * err >= 0) { s.yaw = want; s.spin = 0; }
  else s.yaw = wrap(s.yaw + s.spin * dt);
  const f = ahead(s), l = leftOf(s), mx = inp.move?.[0] || 0, mz0 = inp.move?.[1] || 0;
  // the throttle (THROTTLE, below): held, sprint opens it, slower past 9, and at its top the light gathers; back cuts it
  // (and the light) to nothing
  if (mz0 < -0.2 && ((s.thr || 0) > 0 || s.light)) setThrottle(s, 0);
  else if (inp.sprint && (!s.light || s.light.phase === 'out')) setThrottle(s, (s.thr || 0) + dt * ((s.thr || 0) < THROTTLE.notches ? THROTTLE.rise : THROTTLE.slow));
  const thr = s.thr || 0, L = s.light, cruise = thr > 0 || !!L, mz = cruise ? 1 : mz0 < 0 ? mz0 * S.back : mz0;
  // its nose: toward the eye's pitch (past the eye's own rest, a little down, which flies it level) while it is driven
  // ahead, level when it is not (and as it comes out of the light); it goes the way its nose points (backing, level)
  const p0 = inp.pitch || 0, aim = Math.sign(p0) * Math.min(Math.PI / 2, Math.max(0, Math.abs(p0) - 0.15) * PITCH_GAIN);
  s.tilt = -toward(-(s.tilt || 0), mz > 0 && L?.phase !== 'out' ? aim * Math.min(1, mz) : 0, S.turn * dt);
  const nose = noseOf(s), top = speedAt(S, thr) * (1 - R.drag * Math.sin(s.bank || 0) ** 2);   // (RIDE, 2: a hard turn costs)
  const lift = ((inp.up ? 1 : 0) - (inp.down ? 1 : 0)) * S.climb;
  const h = S.length * 0.48;
  let asked = [0, 0, 0], flare = 0;                      // the speed asked of it (its thrusters point for it, below); how much of its sinking the ground's cushion holds back
  const dry = !wet || !wet(s.p[0], s.p[2]), G = GEAR[s.kind] || GEAR.skiff;          // (over water its legs have nothing to stand on)
  if (L) stepLight(s, S, dt);
  if (L && L.phase !== 'gather') {
    // in the light: the way its nose points (coming out, level along its heading), no faster than CAP itself; through what
    // is solid (it is light), lifted clear as it goes, never under the ground
    const way = L.phase === 'go' ? nose : f, v = Math.min(L.v, LIGHT.cap);
    L.dir = way; s.v = [way[0] * v, way[1] * v, way[2] * v]; asked = s.v;
    s.p = [s.p[0] + s.v[0] * dt, s.p[1] + s.v[1] * dt, s.p[2] + s.v[2] * dt];
    if (L.phase === 'go') s.p[1] = Math.min(LIGHT.ceil, Math.max(s.p[1], L.y0 + LIGHT.lift * smooth01(0, 1.4, L.t)));
  } else {
    const go = mz > 0 ? nose : f;
    const target = [go[0] * mz * top - l[0] * mx * S.slide, go[1] * mz * top + lift, go[2] * mz * top - l[2] * mx * S.slide];
    asked = target;
    // as quick to its speed at any throttle (a faster speed asks a harder push), and as quick to slow from it
    const a = S.accel * dt * Math.max(1, top / S.speed, Math.hypot(s.v[0], s.v[1], s.v[2]) / S.speed);
    for (let i = 0; i < 3; i++) s.v[i] = toward(s.v[i], target[i], (Math.abs(target[i]) < Math.abs(s.v[i]) || target[i] * s.v[i] < 0 ? BRAKE : 1) * a);
    // (the ground's cushion, SETTLE: the last metres of a descent slow)
    if (s.v[1] < 0) { const room = s.p[1] - floorAt(s.p[0], s.p[2]) - Math.max(S.keel * Math.abs(Math.cos(s.tilt)), h * Math.abs(Math.sin(s.tilt))) - (dry ? G.len : 0), most = Math.max(SETTLE.least, SETTLE.rate * room); if (lift < 0) flare = Math.max(0, 1 - most / S.climb); s.v[1] = Math.max(s.v[1], -most); }
    // what is solid stops it: its middle, its bow and stern, its edges (outriggers', wings' tips), turned as it is turned,
    // looked at every fifth of a metre of its way, so a quick ship does not pass through a thin wall between two steps
    const pts = [[0, 0, 0], [0, 0.1, h], [0, 0.1, -h], ...S.edges];
    const n = Math.min(400, Math.max(1, Math.ceil((Math.hypot(s.v[0], s.v[1], s.v[2]) * dt) / 0.2))), from = [...s.p];
    for (let i = 1; i <= n; i++) {
      const at = { p: [from[0] + (s.v[0] * dt * i) / n, from[1] + (s.v[1] * dt * i) / n, from[2] + (s.v[2] * dt * i) / n], yaw: s.yaw, tilt: s.tilt, bank: s.bank };
      if (pts.some((q) => solid(posePoint(at, q)))) { for (let k = 0; k < 3; k++) s.v[k] *= -0.2; break; }
      s.p = at.p;
    }
  }
  // never lower than its keel over the water or the ground; nose up or down, its stern or its bow is what is lowest
  const floor = floorAt(s.p[0], s.p[2]);
  s.gear = toward(s.gear ?? 1, dry && gearWanted(S, G, s.p[1] - floor - S.keel, Math.hypot(s.v[0], s.v[1], s.v[2])) ? 1 : 0, dt / GEAR_TIME);
  const low = floor + Math.max(S.keel * Math.abs(Math.cos(s.tilt)), h * Math.abs(Math.sin(s.tilt))) + G.len * s.gear;
  if (s.p[1] < low) { s.p[1] = low; if (s.v[1] < 0) s.v[1] = 0; }
  // banked into the turn asked of it as a plane is, and out of it, on its spring (RIDE, 1), and never past the room it
  // has over what is under it; its engine as bright as it is driven
  const k = (r) => 1 - Math.exp(-r * dt);
  const room = Math.asin(Math.min(1, Math.max(0, (s.p[1] - floor) / (S.beam / 2)))), most = Math.min(BANK[s.kind] || 1, room);
  const bank = -Math.atan((Math.hypot(s.v[0], s.v[2]) * ask) / 9.8) - mx * 0.12;
  if (dt > 0) { const b = sprung(s.bank || 0, s.roll || 0, Math.max(-most, Math.min(most, bank)), R.pace, R.ease, dt); s.bank = b[0]; s.roll = b[1]; }
  if (Math.abs(s.bank) > room) { s.bank = Math.sign(s.bank) * room; s.roll = 0; }
  if (bank === 0 && Math.abs(s.bank) < 1e-9 && Math.abs(s.roll) < 1e-9) { s.bank = 0; s.roll = 0; }
  s.room = room;
  // (s.drive is what is asked of its engines this moment: rising works them, sinking hardly, until the ground is near:
  // there they burn to slow it, SETTLE's flare; and pressed down onto what it stands on, not at all; s.thrust is that,
  // eased, as it ever was; how its flames come up to it is its ride's: JETS)
  if (!(s.p[1] > low + 0.02)) flare = 0;
  s.drive = Math.min(1.4, Math.abs(mz) * (1 + 0.4 * Math.min(1, thr / THROTTLE.notches) + (L ? 0.4 : 0)) + (lift > 0 ? 0.25 : s.p[1] > low + 0.02 ? 0.06 + SETTLE.flare * flare : 0) * Math.abs(lift) / S.climb + 0.1 * Math.abs(mx));
  s.thrust += (s.drive - s.thrust) * k(4);
  // its thrusters: against what holds it up and what sends it the way asked (never pushing it down), swung there
  const push = [(JET_PUSH * asked[0]) / S.speed, Math.max(0.15, 1 + (JET_PUSH * asked[1]) / S.speed), (JET_PUSH * asked[2]) / S.speed];
  s.jet = swing(s.jet || [0, 0, -1], jetFor(s, push), JET_RATE * dt);
  const rising = Math.max(0, s.v[1]) / S.climb, under = 1 - Math.min(1, Math.hypot(s.v[0], s.v[2]) / S.speed);
  s.lift = (s.lift || 0) + (Math.min(1.4, inp.down ? 0.08 + 0.9 * flare : 0.3 + 0.25 * under + (inp.up ? 0.5 : 0) + 0.5 * Math.min(1, rising)) - (s.lift || 0)) * k(3);
  return stepRide(s, dt, { floor, low, air });
}

// HOW ITS BODY ANSWERS (RIDE, 3), one step of it: what is drawn over the rule (s.ride: roll, nod, swing, radians added to
// its bank, its tilt and its heading; s.bob, metres added to its height). `floor` and `low` are the height of what is
// under it and the lowest it may ride there; `air` is the air it is in ({ wind: [x, y, z] in m/s as the weather has it,
// calm: true for a person who asked for stillness: then nothing wanders, leans in the wind or shudders, and only what
// the hands themselves did to it is answered, and of that the share `soft` (1 where it is not said: from its seat, where
// the ship is all round the eye, a third); level: true for a ship somebody stands on: it holds its deck level under
// them (what is solid of a ship is level, so a deck that leaned would leave their feet), and only rides up and down).
export function stepRide(s, dt, { floor = null, low = null, air = null } = {}) {
  const S = kindOf(s), R = RIDE[s.kind] || RIDE.skiff;
  const r = s.ride || (s.ride = { x: [0, 0, 0, 0], u: [0, 0, 0, 0], roll: 0, nod: 0, swing: 0, shake: 0, v: [...s.v], spin: s.spin || 0, tilt: s.tilt || 0, turn: 0, load: 0, burn: s.thrust || 0, ub: 0 });
  if (!(dt > 0)) return s;
  const f = ahead(s), l = leftOf(s), flat = Math.hypot(s.v[0], s.v[2]), lit = !!s.light && s.light.phase !== 'gather';
  const cap = (x) => Math.max(-2, Math.min(2, x));
  // what was done to it since the last step: its speed's change along it (in its own acceleration's measure) and
  // upward, its turning's change, its nose's swing's change
  const along = lit ? 0 : cap(((s.v[0] - r.v[0]) * f[0] + (s.v[2] - r.v[2]) * f[2]) / dt / S.accel), up = lit ? 0 : s.v[1] - r.v[1];
  const turn = wrap((s.tilt || 0) - r.tilt) / dt, dSpin = (s.spin || 0) - r.spin, dTurn = turn - r.turn;
  r.v[0] = s.v[0]; r.v[1] = s.v[1]; r.v[2] = s.v[2]; r.spin = s.spin || 0; r.tilt = s.tilt || 0; r.turn = turn;
  // standing on its feet (or its keel) the ground has its weight (load), and it is still
  const clear = low == null ? Infinity : Math.max(0, s.p[1] - low), stood = clear < 0.02 && s.v[1] <= 0;
  r.load += ((stood ? 1 : 0) - r.load) * (1 - Math.exp(-5 * dt));
  const free = 1 - r.load, hang = 1 - Math.min(1, flat / (0.4 * S.speed)), live = air?.calm ? 0 : free, loose = air?.level ? 0 : live, ans = free * (air?.calm ? air.soft ?? 1 : 1);
  // the wind: across it and along it, in twenties of metres a second; it moves a ship most as it hangs still
  const wx = air?.wind?.[0] || 0, wz = air?.wind?.[2] || 0, blow = Math.hypot(wx, wz) / 20, held = loose / (1 + flat / S.speed);
  const across = ((wx * l[0] + wz * l[2]) / 20) * held, head = ((wx * f[0] + wz * f[2]) / 20) * held;
  const W = R.wander * loose * (0.5 + 0.5 * hang) * (1 + 2 * blow), t = s.t * R.pace;
  // its tail follows a turn as it comes on and goes off, its nose carries on, it lags a rise and floats over its top
  r.u[2] -= R.tail * dSpin * ans; r.u[1] -= R.give * dTurn * ans; r.u[3] -= R.float * Math.max(-S.climb, Math.min(S.climb, up)) * ans;
  // banked in a turn it sags, as far as there is room under it and under its low side
  const side = floor == null ? Infinity : s.p[1] - floor - (S.beam / 2) * Math.abs(Math.sin(s.bank || 0));
  const sag = Math.min(R.sag * Math.sin(s.bank || 0) ** 2 * Math.min(1, flat / S.speed), 0.5 * Math.max(0, Math.min(clear, side)));
  const [amp, rate] = BOB[s.kind] || BOB.skiff, w = R.pace * (1 + r.load);
  // its legs take its weight (SETTLE): as its feet meet the ground it goes down onto them, and it stands a little down
  const give = low == null ? 0 : SETTLE.give * (GEAR[s.kind] || GEAR.skiff).len * (s.gear ?? 1);
  if (stood && r.stood === false) r.u[3] -= SETTLE.dip * give * w * (air?.calm ? air.soft ?? 1 : 1);
  r.stood = stood;
  const to = [W * wob(t * 0.13, 0.4) + R.gust * across, R.nose * along * ans + 0.7 * W * wob(t * 0.11, 2.1) - 0.5 * R.gust * head,
    0.8 * W * wob(t * 0.09, 3.9) - 0.7 * R.gust * across, amp * live * (0.25 + 0.75 * hang) * (1 + blow) * wob(s.t * rate, 5.3) - sag * ans - SETTLE.sit * give * r.load];
  for (let i = 0; i < 4; i++) { const q = sprung(r.x[i], r.u[i], to[i], w, R.rock, dt); r.x[i] = q[0]; r.u[i] = q[1]; }
  if (r.x[3] < -clear - give) { r.x[3] = -clear - give; if (r.u[3] < 0) r.u[3] = 0; }
  // the shudder: far over its own speed, in rough air under way, in the light
  const b = R.shake * live * Math.min(1.5, smooth01(1.2, 4, flat / S.speed) + 0.6 * blow * Math.min(1, flat / S.speed) + (lit ? 1 : 0));
  r.shake = b / R.shake;                               // (how hard, 0 to 1.5: the eye trembles with it, ships/seat.js)
  r.roll = r.x[0] + b * Math.sin(s.t * 67 + 0.3); r.nod = r.x[1] + 0.6 * b * Math.sin(s.t * 59 + 1.9); r.swing = r.x[2];
  s.bob = r.x[3] + 0.3 * b * S.length * Math.sin(s.t * 73 + 3.3);
  r.press = Math.max(0, -clear - s.bob);
  // its engines (JETS): they come up to what is asked of them as an engine spools, and a little past; hanging, its
  // nozzles burn to hold it up, as hard as what holds it up works, and on its feet they are out
  const J = JETS[s.kind] || JETS.skiff, q = sprung(r.burn || 0, r.ub || 0, Math.max(s.drive ?? (s.thrust || 0), J.hold * Math.min(1.4, (s.lift || 0) / 0.55) * free), J.spool, SPOOL_EASE, dt);
  r.burn = Math.max(0, q[0]); r.ub = r.burn > 0 ? q[1] : Math.max(0, q[1]);
  return s;
}

// WHAT OF A SHIP IS SOLID (Colin, 19 Nov 2026: "ships are able to be flown through and not stood on"): boxes in its own
// frame (x left, y up, z ahead; solids.js stands a body on them and keeps it out of them): its hull with its deck on
// top, and what stands on the deck. A body stands on a deck and walks it, is carried as the ship moves (carryOn), and
// walking, flying or falling, does not go through a hull. Bank and tilt are the drawing's: a ship is solid level.
const box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 });
const sym = (hx, y0, y1, z0, z1) => box(-hx, hx, y0, y1, z0, z1);
const SOLID = {};
function slices(n, z0, z1, at) { const out = []; for (let i = 0; i < n; i++) { const a = z0 + ((z1 - z0) * i) / n, b = z0 + ((z1 - z0) * (i + 1)) / n; out.push(at((i + 0.5) / n, a, b)); } return out; }
export function shipBoxes(kind) {
  if (SOLID[kind]) return SOLID[kind];
  let B;
  if (kind === 'dart') {
    // its lozenge hull (half 0.65 wide, 0.42 high at most), the canopy over the cockpit, the two swept wings
    const hw = (u) => (u >= 0.4 ? 0.65 * (1 - ((u - 0.4) / 0.6) ** 2) : 0.65 - 0.3 * ((0.4 - u) / 0.4) ** 2);
    B = [...slices(8, -5.5, 5.5, (u, a, b) => sym(Math.max(0.12, hw(u)), -(0.62 * hw(u) + 0.02), 0.62 * hw(u) + 0.02, a, b)),
      sym(0.42, 0.2, 0.62, -0.95, 2.95),
      ...[1, -1].flatMap((sd) => [box(sd > 0 ? 0.5 : -1.7, sd > 0 ? 1.7 : -0.5, -0.04, 0.16, -3.8, -1.55), box(sd > 0 ? 1.7 : -2.95, sd > 0 ? 2.95 : -1.7, 0, 0.18, -4.15, -2.9)])];
  } else if (kind === 'dhow') {
    // its belly in slices along it, each as wide as the hull there and topped by the deck; the stern cabin, whose roof
    // holds the helm; the two masts; its crates
    const H = DHOW_HULL, L = DHOW.length, U0 = -L / 2;
    B = [...slices(40, U0, U0 + L, (u, a, b) => sym(H.halfW(u) * 0.97, H.sheer(u) - H.depth(u), H.deck(u), a, b)),
      sym(2.05, H.deck(0.05), DHOW.seat[1] - 0.04, U0 + 0.55, DHOW.seat[2] + 0.9),
      sym(0.22, 0, 16, 2.78, 3.22), sym(0.22, 0, 11, -4.72, -4.28),
      ...DHOW_CARGO.map(([x, z, w, h, d]) => { const y = H.deck((z - U0) / L); return box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2); })];
  } else if (kind === 'ark') {
    // its spine (a walk along its crest, wider below), the floor of its dome on the prow, its ring all round (a ring is the
    // same turned, so it is solid standing still), its four engines in a cross
    const R = ARK.ring, E = ARK.engines, D = ARK.dome;
    B = [sym(1.2, 1.0, ARK.spine - 0.1, -31, 32), sym(ARK.spine - 0.2, -ARK.spine + 0.2, 1.0, -31, 32),
      sym(D.r - 0.4, 1.0, ARK.seat[1] - 0.2, D.at[2] - 2.5, D.at[2] + 2.5),
      ...[...Array(16)].map((_, k) => { const a = (k * Math.PI) / 8, x = R.r * Math.cos(a), y = R.r * Math.sin(a); return box(x - 2.4, x + 2.4, y - 2.4, y + 2.4, R.z - R.tube, R.z + R.tube); }),
      ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => box(x * E.off - E.r, x * E.off + E.r, y * E.off - E.r, y * E.off + E.r, E.z0, E.z1))];
  } else if (kind === 'carrier') {
    // its five terraces, each narrowing over its last BOW metres to its prow (in four steps), its masts, its towers, its engines
    const C = CARRIER;
    B = C.terraces.flatMap((t) => [sym(t.hw, t.y0, t.y1, t.z0, t.z1 - C.bow),
      ...slices(4, t.z1 - C.bow, t.z1, (u, a, b) => sym(t.hw * (1 - (1 - C.bowNarrow) * u), t.y0, t.y1, a, b))]);
    B.push(...C.masts.map((m) => box(-1.5, 1.5, m.foot, m.top, m.z - 1.5, m.z + 1.5)), ...C.towers.map((t) => box(t.x - 2.5, t.x + 2.5, t.y0, t.y1, t.z - 2.5, t.z + 2.5)),
      ...C.engines.xs.map((x) => box(x - C.engines.r, x + C.engines.r, C.engines.y - C.engines.r, C.engines.y + C.engines.r, C.engines.z - 5, C.engines.z + 5)));
  } else {
    // the skiff: its open hull in slices, to its gunwale
    const L = SKIFF.length, hw = (u) => (SKIFF.beam / 2) * Math.pow(Math.sin(Math.PI * u), 0.6), sh = (u) => 0.15 + 0.34 * Math.abs(2 * u - 1) ** 3;
    B = slices(6, -L / 2, L / 2, (u, a, b) => sym(Math.max(0.1, hw(u)), -SKIFF.keel, sh(u), a, b));
  }
  return (SOLID[kind] = B);
}
// a world point in a ship's frame (its middle, riding on its bob), and back
export function toShip(s, p) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = p[0] - s.p[0], dz = p[2] - s.p[2]; return [c * dx - n * dz, p[1] - s.p[1] - (s.bob || 0), n * dx + c * dz]; }
export function fromShip(s, [x, y, z]) { const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return [s.p[0] + c * x + n * z, s.p[1] + (s.bob || 0) + y, s.p[2] - n * x + c * z]; }
// a body standing on a ship that has moved (from `was` and `wasYaw` to where it is) goes with it: along, round and up
export function carryOn(s, body, was, wasYaw, wasBob = 0) {
  const turn = s.yaw - wasYaw, c = Math.cos(turn), n = Math.sin(turn);
  for (const q of [body.p, body.was]) {
    if (!q) continue;
    const dx = q[0] - was[0], dz = q[2] - was[2];
    q[0] = s.p[0] + c * dx + n * dz; q[2] = s.p[2] - n * dx + c * dz; q[1] += s.p[1] + (s.bob || 0) - was[1] - wasBob;
  }
  body.yaw += turn;
  return body;
}

// BOARDING IS NEARNESS (Colin, 19 Nov 2026: "there shouldn't be any prevention 'walk to the ship's stern to board it' --
// it should always just be about proximity to the ship"): how far a point is from the nearest part of a ship (its solid
// boxes, below), and the nearest ship a body is within `board` metres of, from any side, over it, under it or on it
export function shipGap(s, p) {
  const q = toShip(s, p);
  let best = Infinity;
  for (const b of shipBoxes(s.kind)) {
    const dx = Math.max(b.x0 - q[0], 0, q[0] - b.x1), dy = Math.max(b.y0 - q[1], 0, q[1] - b.y1), dz = Math.max(b.z0 - q[2], 0, q[2] - b.z1);
    const d = dx * dx + dy * dy + dz * dz;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
export function nearShip(ships, p) {
  let best = null, bd = Infinity;
  for (const s of ships) {
    const d = shipGap(s, p);
    if (d <= kindOf(s).board && d < bd) { bd = d; best = s; }
  }
  return best;
}
// taking the seat: the body goes where the seat is and is carried with it
export function board(s, body) {
  body.seated = s; body.flying = false; body.wallrun = null; body.climbing = false; body.dashT = 0; body.rising = false;
  body.grounded = true; body.v = [0, 0, 0];
  carry(s, body);
}
// where a body aboard is: in the seat, facing the way the ship points, still
export function carry(s, body) {
  const q = seatAt(s);
  body.p = [...q]; body.was = [...q]; body.acc = 0; body.yaw = s.yaw;
}
// stepping off: to its left side, as high as the seat (the body falls from there to whatever is under it)
export function leave(s, body) {
  const l = leftOf(s), q = seatAt(s);
  body.seated = null; body.grounded = false; body.coyote = 0; s.thr = 0; s.light = null;
  body.p = [q[0] + l[0] * 1.3, q[1], q[2] + l[2] * 1.3]; body.was = [...body.p]; body.acc = 0;
  body.v = [s.v[0] * 0.5, Math.max(0, s.v[1] * 0.5), s.v[2] * 0.5];
}
