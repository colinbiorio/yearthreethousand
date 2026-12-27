// tone.mjs — HOW IT SAYS SOMETHING (24 Dec 2026). A voice service is sent words, so every reply came out in one manner,
// whatever it had just heard. Its mind may now write ~softly~, ~slowly~, ~quickly~, ~whisper~ or ~plainly~ where the way it
// speaks should change, and ~pause~ where it should stop a moment (tags.mjs takes them out of the words; main.js hands them on).
//
// Two things the page does itself, the same for every voice: how loud (a gain on the sound) and the silence before a piece.
// How fast, and a real whisper, are asked of each voice in the one way it documents (read 24 Dec 2026):
//   ElevenLabs v3, v4, v4 Turbo   no speed setting; a tag in square brackets before the words
//   ElevenLabs, its others        a speed, 0.7 to 1.2
//   OpenAI gpt-4o-mini-tts        `instructions`; its tts-1 models take no instructions, only a speed
//   Cartesia, Kokoro, the browser a speed
// A voice that cannot whisper speaks slower and quieter instead.
export const TONES = {
  softly:  { pace: 0.93, gain: 0.6, tag: '[speaking softly]', ask: 'Speak softly and gently, a little slower than usual.' },
  slowly:  { pace: 0.82, gain: 1, tag: '[speaking slowly]', ask: 'Speak slowly and calmly, with room between the phrases.' },
  quickly: { pace: 1.15, gain: 1, tag: '[speaking quickly]', ask: 'Speak quickly and lightly.' },
  whisper: { pace: 0.88, gain: 0.45, tag: '[whispers]', ask: 'Whisper.' },
};
export const TONE_NAMES = [...Object.keys(TONES), 'plainly'];   // plainly: its usual way again
export const MAX_TONES = 40;                                    // marks in one reply; the rest are silent (a breathing exercise used 13)
export const toneOf = (t) => (typeof t === 'string' && Object.hasOwn(TONES, t) ? TONES[t] : null);
/** seconds of silence for ~pause N~: 0.15 to 1.5, and 0.9 with no digit */
export const gapOf = (n) => 0.15 * (n == null ? 6 : Math.max(1, Math.min(9, +n) + 1));
/** the person's own speed (Settings, Voice), moved by the tone */
export const paceOf = (speed, tone) => (Number(speed) || 1) * (toneOf(tone)?.pace ?? 1);
/** which ElevenLabs models read a tag as a manner; any other might say it aloud */
export const readsTags = (model) => /^eleven_v(?:3|4|4_turbo)$/.test(model);

/** Words, as a voice says them: whatever has a letter or a digit in it. */
export const wordsIn = (s) => (String(s || '').match(/\S*[\p{L}\p{N}]\S*/gu) || []).length;

// ON THE WORD (26 Dec 2026). A ~flare~ or a ~nod~ was done as its text arrived, which is seconds before the voice comes to
// it: the body had finished with a sentence before it was said. Now a mark waits for the word it was written beside. It is
// done as the word before it is begun, for that is how people do it: the hand sets off a little ahead of what it means.
//   reached(): how many words the voice has begun, null while there is no sound. play(mark): does it.
// Where there is no voice (none on this device, or none that comes) they are done one after another, with room between them.
const NO_VOICE_MS = 7000, APART_MS = 1100;
export function createOnTheWord({ reached, play, now = () => performance.now(), every = (f) => setInterval(f, 50), stop = (t) => clearInterval(t) }) {
  let marks = [], timer = null, since = null, silent = false, last = -Infinity, over = false;
  const rest = () => { if (timer !== null) { stop(timer); timer = null; } };
  function tick() {
    if (!marks.length) { rest(); return; }
    const t = now(); let n = reached(); if (n !== null) { since = null; silent = false; }
    if (n === null && !silent && t - since > NO_VOICE_MS) silent = true;
    if (silent) { if (t - last >= APART_MS) { last = t; play(marks.shift().mark); } return; }
    while (marks.length && n !== null && marks[0].at <= n) play(marks.shift().mark);
  }
  return {
    /** at: how many words were written before it */
    add(mark, at) { if (over) return; if (since === null) since = now(); marks.push({ mark, at }); if (timer === null) timer = every(tick); },
    /** The voice has stopped. all: it said everything, or there never was one, so what is left is still done. */
    end(all) { over = true; if (!all) { marks = []; rest(); } else silent = true; },
    get waiting() { return marks.length; }, tick,
  };
}

// what its mind is told, with a line that was said aloud (address.mjs HEARD_HINT)
export const TONE_HINT = ' HOW YOU SAY IT. They will hear you, and you can shape that. ~softly~, ~slowly~, ~quickly~ or ~whisper~ in your words changes how you speak from there on, and ~plainly~ is your usual way again. ~pause~ is a breath of silence, and a digit from 0 to 9 makes it shorter or longer: ~pause 8~. Put them between sentences. They are never said or shown. Your usual voice is right for most things, so most replies need none; use one when the moment asks for it, such as quiet for someone who is whispering or has had a hard day.';
