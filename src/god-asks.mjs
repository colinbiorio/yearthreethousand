// god-asks.mjs — WHAT CAN BE ASKED OF A GOD WITHOUT WORDS, by somebody who has no AI connected (game/city/speak.js). A god says nothing
// then, for nobody puts words in their mouths; but they have bodies, and what each of them does is their own (gods.mjs ACTS). `act` is one
// of those; `draw`, a picture Ashat has by heart (shapes.mjs). Somebody whose AI is connected asks in words, and the god chooses.
const act = (text, act) => ({ text, act }), draw = (text, d) => ({ text, draw: d });
export const ASKS = {
  nedjem: [act('come here', 'come'), act('wash a paw', 'wash'), act('grow', 'grow'), act('be a cat again', 'shrink')],
  ashat: [draw('draw a heart', 'heart'), draw('draw a cat', 'cat'), draw('draw a boat', 'boat'), draw('draw a star', 'star'), act('come down round me', 'round')],
  medjat: [act('bow to me', 'greet'), act('write', 'write'), act('kneel', 'kneel'), act('show me the wall', 'point')],
  geru: [act('take me over the water', 'carry'), act('open your mouth', 'open'), act('hum', 'hum'), act('go under', 'sink')],
  seshem: [act('sit', 'sit'), act('play', 'play'), act('sing', 'sing')],
  remet: [act('greet me', 'greet'), act('come and stand round me', 'gather'), act('stop, all of you', 'stop')],
  argaman: [act('greet me', 'greet'), act('come and stand round me', 'gather'), act('stop, all of you', 'stop'), act('fall', 'fall')],
  oni: [act('take me round the island', 'round'), act('take me over to the shore', 'over'), act('bow', 'bow'), act('toss your head', 'toss')],
  sefer: [act('dance', 'dance'), act('stand in your order', 'stand'), act('scatter', 'scatter')],
  massartu: [act('draw the figures of the stars', 'draw'), act('come here', 'come'), act('go up on the tower', 'top')],
  libittu: [act('become a lion', 'lion'), act('become a tower', 'tower'), act('be people again', 'people'), act('greet me', 'greet'), act('fall', 'fall')],
  umamu: [act('come here', 'come'), act('lie down', 'lie'), act('bow', 'bow'), act('call', 'call')],
  // ZHOU
  zhong: [act('the tune of the days', 'tune'), act('ring', 'ring'), act('go round me', 'round'), act('follow me', 'follow')],
  mu: [act('open your eyes', 'open'), act('leave the bronze', 'large'), act('blink', 'blink')],
  shu: [act('draw an eye', 'eye'), act('draw the mountain', 'mountain'), act('open a path', 'path'), act('make the wind', 'wave')],
  ji: [act('walk with me', 'follow'), act('come and stand round me', 'gather'), act('dance', 'dance'), act('leave a great footprint', 'great')],
};
