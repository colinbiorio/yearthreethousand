// WHAT IT TURNS INTO BY ITSELF (25 December 2026). Between performances the body rippled, noticed whoever was there, and
// moved by a few lines its AI wrote (holo.mjs readLiving): the same few lines for an hour, and the same swirl at every
// thought. So its AI can write small pieces for its own body, with nothing to say and nobody to say it to, for three moments:
//
//   rest      nobody has said anything for a while
//   thinking  it has been asked something and is working it out
//   return    somebody who was away is back
//
// <<becoming: thinking, a loom that never finishes its cloth>> in a reply wishes for one (tags.mjs). It is written as a
// hologram is, on a turn of its own (/api/hologram), and kept in its library. From then on the page chooses when, and no
// model is asked. luck, luck2 and luck3 are other numbers each time, so a piece it wrote once is never seen twice the same.
//
// It is quiet: no words, no music, no other room, no flight of the eye, and the colours stay the body's own unless a line
// says one. It ends the moment they type or anybody speaks, and there is none for a person who asked for stillness.
import { readHolo } from './holo.mjs';

export const MOMENTS = ['rest', 'thinking', 'return'];
export const KEPT_EACH = 4;                  // of its own for one moment; one more, and the oldest goes
const AWAY_MS = 10 * 60000;                  // gone this long, and coming back is a return
const DREAM_S = 9;                           // how long a thing that was said stays with it (held-up.js SLOW)
const THINK_S = 1.8;                         // a thought shorter than this is not worth turning into anything for
const REST_S = [35, 100];                    // of plain quiet before one, and between two
const FRESH_MS = 20000;                      // a return is greeted while it is one

// THE HOUR, AND WHAT WAS TALKED ABOUT (26 December 2026). It had one rest for noon and for three in the morning, and nothing
// that had been said left any mark on it. Now, late, it breathes slowly and stirs less often; and in a quiet spell something
// from the conversation comes back to it: a bee, a lighthouse, faint, inside its own lights, and gone again (held-up.js).
/** 0 by day, 1 in the middle of the night. h: hours, 0 to 24 */
export function lateness(h) { h = Number.isFinite(h) ? ((h % 24) + 24) % 24 : 12; const up = (a, b) => { const v = Math.max(0, Math.min(1, (h - a) / (b - a))); return v * v * (3 - 2 * v); }; return h >= 12 ? up(20, 23.5) : 1 - up(4.5, 8); }
const inHours = (p, h) => !p.hours || (p.hours[0] <= p.hours[1] ? h >= p.hours[0] && h < p.hours[1] : h >= p.hours[0] || h < p.hours[1]);

// things a line can be about that have a small picture: plain, and good to be reminded of
const THINGS = `🐝 bee bees beehive hive|🍯 honey|🌙 moon|⭐ star stars|☀️ sun sunrise sunset sunshine|🌧️ rain rained raining rainy|❄️ snow snowed snowing snowflake|🌈 rainbow|🌊 sea ocean waves|🏖️ beach|⛰️ mountain mountains|🌲 forest pine|🌳 tree trees oak
🌻 sunflower sunflowers|🌹 rose roses|🌷 tulip tulips|🍁 autumn maple|🍄 mushroom mushrooms|🐦 bird birds|🦉 owl owls|🦋 butterfly butterflies|🐟 fish fishing|🐋 whale whales|🐬 dolphin dolphins|🐢 turtle turtles|🐙 octopus|🦊 fox foxes|🐻 bear bears
🐺 wolf wolves|🐴 horse horses|🐘 elephant elephants|🦒 giraffe|🐧 penguin penguins|🐸 frog frogs|🐈 cat cats kitten|🐕 dog dogs puppy|🍎 apple apples|🍋 lemon lemons|🍓 strawberry strawberries|🍞 bread baking|🎂 birthday cake|☕ coffee|🍵 tea|🍕 pizza
🎸 guitar|🎹 piano|🎻 violin|🥁 drum drums drummer|📖 book books novel|✉️ letter letters|🔑 key keys|🕯️ candle candles|🏮 lantern lanterns|⛵ sailing sailboat|🚂 train trains|✈️ airplane flight|🚲 bicycle bike cycling|🚀 rocket spaceship|🔭 telescope
🗿 statue|🏰 castle|⛺ camping tent|🔥 campfire bonfire|♟️ chess|⚽ soccer football|🏀 basketball|🎨 painting painted paint|📷 camera photograph|🧵 sewing thread|🧶 knitting|🪁 kite kites|⚓ anchor harbor harbour|🌍 earth planet|🪐 saturn`;
const PICTURE_OF = new Map(THINGS.split(/[|\n]/).flatMap((l) => { const [pic, ...words] = l.trim().split(' '); return words.map((w) => [w, pic]); }));
const HEAVY = /\b(?:died|dies|die|dying|dead|deaths?|kill\w*|funeral|buried|cancer|tumou?r|suicid\w*|grie[fv]\w*|passed away|lost (?:my|our|her|his|their)|miscarr\w*|abus\w*|hospital|hospice|overdose|crying|cried|heartbroken|divorce\w*|miss (?:him|her|them)|put (?:him|her|them|it) down)\b/i;
const KEEPS = 6, TWICE = 2;

/** What there is of the conversation to come back to. Kept in the page, never sent, and gone with the conversation. */
export function createRecall(random = Math.random) {
  let things = [], hushed = false, last = null;
  const add = (pic) => { if (hushed || !pic) return; things = things.filter((t) => t.pic !== pic); things.push({ pic, left: TWICE }); if (things.length > KEEPS) things.shift(); };
  return {
    /** a line of theirs. One that carries something heavy, and nothing comes back for the rest of this conversation. */
    heard(line) {
      if (typeof line !== 'string') return; if (HEAVY.test(line)) { hushed = true; things = []; return; }
      for (const w of line.slice(0, 2000).toLowerCase().match(/[a-z]+/g) || []) add(PICTURE_OF.get(w));
    },
    /** a picture its AI held up on a word */
    showed: (pic) => { if (typeof pic === 'string' && !/^\d/.test(pic)) add(pic); },
    /** one of them, not the one before when there is another; each comes twice and no more */
    next() {
      const rest = things.filter((t) => t.pic !== last), from = rest.length ? rest : things; if (!from.length) return null;
      const t = from[Math.floor(random() * from.length)]; t.left -= 1; if (t.left <= 0) things = things.filter((o) => o !== t); last = t.pic; return t.pic;
    },
    forget() { things = []; hushed = false; last = null; },
    get size() { return things.length; },
  };
}
export const luck3 = (random = Math.random) => [random(), random(), random()];

/** A piece as it is seen: only what the body itself does. null when nothing of it can be read. */
export function readQuiet(text, { colorOf, kept = {}, luck = null }) {
  const h = readHolo(text, { colorOf, kept, luck });
  if (!h?.scenes.length) return null;
  for (const s of h.scenes) Object.assign(s, { say: '', room: null, eye: null, around: [], strikes: [], sounds: [] });
  h.sounds = []; h.quiet = true;
  return h;
}

// Until its AI has written one for a moment, these. One of its own for that moment, and they are not used any more.
export const FIRST_QUIET = [
  { id: 'first-tide', when: 'rest', title: 'a slow tide', text: `hologram: a slow tide
scene 26s:
  stand body
  k = smooth(0, .3, s)*(1 - smooth(.78, 1, s))
  a = luck*tau
  u = x0*cos(a) + z0*sin(a)
  v = z0*cos(a) - x0*sin(a)
  y = mix(y0, y0*.16 + 1.1*sin(u*(.5 + .35*luck2) - t*.7) + .5*sin(v*.8 + t*.45), k)
  x *= 1 + .28*k
  z *= 1 + .3*k
  turn x .3*k
  glow = 1 + .35*k*sin(u*(.5 + .35*luck2) - t*.7)` },
  { id: 'first-flock', when: 'rest', title: 'a flock at dusk', text: `hologram: a flock at dusk
scene 24s:
  stand body
  k = smooth(0, .3, s)*(1 - smooth(.74, 1, s))
  a = t*(.24 + .16*luck) + luck2*tau
  u = (r - .5)*2
  far = 5.4*u
  lag = a - u*1.1
  wide = 1.1 + .9*sin(u*2.4 + t*.6 + luck3*tau)
  v = (q - .5)*2*wide
  h = (w - .5)*(1.2 + 1.2*noise(u*1.5, t*.3, luck*9))
  tw = u*1.6 + t*.35
  x = mix(x0, 1.6*cos(a) + far*cos(.35*sin(lag)) + h*.4, k)
  y = mix(y0, 1.5*sin(lag*2) + v*cos(tw) - h*sin(tw) + .5*noise(u*2, t*.4, luck2*9), k)
  z = mix(z0, 1.6*sin(a) + v*sin(tw) + h*cos(tw), k)
  turn z (luck3 - .5)*.6*k
  glow = 1 - .3*k + .5*k*exp(-pow(3*sin(u*1.5 - t*.5), 2))
  size = 1 - .1*k` },
  { id: 'first-rings', when: 'rest', title: 'rings of a small world', text: `hologram: rings of a small world
scene 26s:
  stand body
  k = smooth(0, .3, s)*(1 - smooth(.76, 1, s))
  ring = q > .5
  n = floor(w*(2 + floor(luck*3)))
  a = i*tau*37 + t*(.35 - .05*n)
  far = 4.2 + .75*n + .35*r
  x = mix(x0, ring ? far*cos(a) : x0*.52, k)
  y = mix(y0, ring ? .06*sin(a*3 + t) : y0*.52, k)
  z = mix(z0, ring ? far*sin(a) : z0*.52, k)
  turn x (.25 + .3*luck2)*k
  turn z (luck3 - .5)*.9*k` },
  { id: 'first-stars', when: 'rest', hours: [21, 5], title: 'its own night sky', text: `hologram: its own night sky
scene 34s:
  stand body
  k = smooth(0, .34, s)*(1 - smooth(.72, 1, s))
  a = i*tau*61 + t*.05 + luck*tau
  far = 8.5*sqrt(r)
  bright = exp(-9*w)
  x = mix(x0, far*cos(a), k)
  y = mix(y0, far*sin(a)*.75, k)
  z = mix(z0, -1.5*q, k)
  glow = 1 - .7*k + k*bright*(1.1 + .3*sin(t*(.3 + .5*q) + w*tau*40))
  size = 1 + k*(.9*bright - .3)` },
  { id: 'first-dawn', when: 'rest', hours: [5, 9], title: 'a low sun coming up', text: `hologram: a low sun coming up
scene 30s:
  stand body
  k = smooth(0, .28, s)*(1 - smooth(.78, 1, s))
  sea = q > .55
  up = mix(-2.6, 1.4 + luck, smooth(.15, .8, s))
  a = i*tau*61
  far = 7.5*sqrt(r)
  x = mix(x0, sea ? far*cos(a) : x0*.42 + (luck2 - .5)*2, k)
  y = mix(y0, sea ? -2.2 + .16*sin(x0*1.3 + t*.8 + luck3*tau) : up + y0*.42, k)
  z = mix(z0, sea ? far*sin(a)*.8 : z0*.42 - 1, k)
  glow = 1 - k*(sea ? .75 : .6 - .15*smooth(.2, .8, s))` },
  { id: 'first-knot', when: 'thinking', title: 'a thread it is following', text: `hologram: a thread it is following
scene 30s:
  stand body
  k = smooth(0, 2.5, t)
  n = 2 + floor(luck*3)
  m = n + 1
  a = i*tau + t*.22
  c = 3.1 + 1.15*cos(m*a + t*.3)
  x = mix(x0, c*cos(n*a) + .28*(r - .5), k)
  y = mix(y0, c*sin(n*a) + .28*(q - .5), k)
  z = mix(z0, 1.5*sin(m*a + t*.3) + .28*(w - .5), k)
  turn y .5*sin(t*.35 + luck2*tau)*k
  d = fract(i*3 - t*.16)
  glow = 1 + 1.1*exp(-d*d*60)*k` },
  { id: 'first-open', when: 'return', title: 'it opens, and is glad', text: `hologram: it opens, and is glad
scene 6s:
  stand body
  k = sin(pi*s)
  a = atan(y0, x0)
  petal = .5 + .5*cos(a*(5 + floor(luck*3)) + luck2*tau)
  out = 1 + k*(.02 + .3*petal*smooth(0, 5, len(x0, y0)))
  x *= out
  y *= out
  z = z0*(1 - .3*k) + 1.2*k
  turn z .35*k*(luck3 > .5 ? 1 : -1)
  glow = 1 + .5*k*petal` },
];

/** stage: body.stage · still(): nobody is talking, typing or doing anything here · free(): the body is at home and nothing
 *  else has it · thinking(): it is working something out · moves(): its library · greet(): tell the body somebody is back */
export function createQuietLife({ stage, still, free, thinking, moves = () => ({}), greet = () => {}, recall = null, dream = () => false, wake = () => {}, drowse = () => {}, hour = () => 12, colorOf, random = Math.random, now = () => performance.now() }) {
  let mine = [], ready = {}, making = null, on = null, thought = 0, quiet = 0, wait = 0, dreaming = 0, dreamt = false, back = -Infinity, came = -Infinity, was = {}, set = 0; const failed = {};
  const next = () => { wait = (REST_S[0] + random() * (REST_S[1] - REST_S[0])) * (1 + 1.2 * lateness(hour())); };
  next();
  const of = (when) => { const own = mine.filter((p) => p.when === when); return own.length ? own : FIRST_QUIET.filter((p) => p.when === when && inHours(p, hour())); };
  /** Another than the last time, when there is another. */
  function choose(when) { const all = of(when), others = all.filter((p) => p.id !== was[when]), from = others.length ? others : all; return from[Math.floor(random() * from.length)] || null; }
  const drop = (when) => { const r = ready[when]; delete ready[when]; if (r && r.kept !== stage.film) r.kept.free(); };
  // One is made ready before it is wanted, one at a time and only while the body is at home, so it begins when its moment does.
  async function prepare(when) {
    if (making || ready[when]) return;
    const p = choose(when); if (!p) return;
    making = when; const s = set;
    try {
      const holo = readQuiet(p.text, { colorOf, kept: moves(), luck: luck3(random) });
      const kept = holo && await stage.load(holo, { ...moves(), ...holo.moves });
      if (!kept) { if (s === set) was[when] = p.id; failed[when] = (failed[when] || 0) + 1; }
      else if (s !== set) kept.free(); else ready[when] = { p, kept, holo };
    } catch (e) { failed[when] = (failed[when] || 0) + 1; console.warn('[quiet]', e); }
    finally { making = null; }
  }
  function begin(when) {
    const r = ready[when]; if (!r) return false;
    delete ready[when]; was[when] = r.p.id; on = { when, kept: r.kept, last: r.holo.scenes.length - 1 };
    stage.show(r.kept, 0, (v) => {
      if (!on || on.kept !== r.kept) return;
      if (v.gone) { on = null; next(); quiet = 0; return; }
      if (v.leaving) return;
      if (on.when === 'thinking') stage.hold(v.k === on.last);      // a thought takes as long as it takes: its last scene goes on moving
      else if (v.done) stage.leave();
    });
    return true;
  }
  const leave = () => { if (on && stage.film === on.kept) { stage.hold(false); stage.leave(); } else on = null; };
  /** A few times a second. dt in seconds. */
  function tick(dt) {
    if (on && stage.film !== on.kept) on = null;       // something else took the stage
    const can = free(), calm = can && still(), t = can && thinking();
    // something of what was said, in its own lights, for a few seconds; a word or a touch, and it is let go
    if (dreaming > 0) { dreaming -= dt; if (!calm || t || on) { dreaming = 0; wake(); } else if (dreaming <= 0) { next(); quiet = 0; } }
    drowse(calm && !t && !on && quiet > 15 ? lateness(hour()) : 0);
    thought = t ? thought + dt : 0; quiet = calm && !t && !on ? quiet + dt : 0;
    if (on) {
      const stay = can && (on.when === 'thinking' ? t : on.when === 'rest' ? calm : !t);
      if (!stay && !stage.leaving) leave();
      return;
    }
    if (!can && now() - back < FRESH_MS && now() - came < 6 * FRESH_MS) back = now();      // the page is still opening, or a door is open over it: it is greeted when it is in
    if (!can || stage.on) return;
    if (now() - back < FRESH_MS && !t && ready.return) { back = -Infinity; begin('return'); return; }
    if (thought > THINK_S && ready.thinking) { begin('thinking'); return; }
    if (dreaming > 0) return;
    if (quiet > wait && !stage.moving?.()) {
      const it = !dreamt && recall?.next(); dreamt = !!it && !!dream(it);      // turn about: something said, then a piece of its own
      if (dreamt) { dreaming = DREAM_S; return; }
      if (ready.rest) { begin('rest'); return; }
    }
    const want = MOMENTS.filter((m) => !ready[m] && !(failed[m] > 3)), first = now() - back < FRESH_MS ? 'return' : 'thinking';
    if (want.length && !making) prepare(want.includes(first) ? first : want[0]);
  }
  return {
    tick,
    /** What it has written for itself (holograms.mjs), whenever that is read again. */
    learn(list) {
      const l = Array.isArray(list) ? list.filter((p) => p && MOMENTS.includes(p.when) && typeof p.text === 'string') : [];
      if (JSON.stringify(l) === JSON.stringify(mine)) return;
      mine = l; set += 1; for (const m of MOMENTS) { drop(m); delete failed[m]; }
    },
    /** Somebody is back after ms. Only this page knows how long, and it is told to nobody. */
    back(ms) { if (!(ms >= AWAY_MS)) return false; back = came = now(); greet(); return true; },
    leave,
    get on() { return on?.when || null; }, get ready() { return Object.keys(ready); },
    /** Begin one now, for looking at it. */
    now: (when) => !stage.on && begin(when),
  };
}
