// Every word YOUR TURN shows, and why. Pure, no DOM: createWords().wordFor(e) says what to draw when an event comes, look.js draws it in the pen of the page.
// The law: nothing here has to be read. Each word is the sound of something, short enough for somebody who is still learning to read, and it is gone before one is done with it.

export const TITLE = 'YOUR TURN'; // the sign on the way in, where it only sounds like a button; on the way out it is the answer, thirty years late. Therefore exactly the same words, and nothing beside them
/** Ways of playing: one word each, on the first picture only. */
export const WAYS = { thumb: 'Thumb', mouse: 'Mouse', camera: 'Camera' };
/** Never seen, only read out by a screen reader. */
export const SPOKEN = { go: 'Play', again: 'Again', hand: 'Hand up', mute: 'Sound off', back: 'Back to Fluffdown', sure: 'Press again to leave' };

/** What is written on the paper: [word, seconds, size (1 = as wide as a third of a phone), why]. */
export const WORDS = {
  er: ['er', 0.9, 0.6, 'He hangs in the air for the first time and has no idea either. It says: this is not a mistake, this is embarrassing. Small letters, because he is.'],
  sorry: ['sorry.', 0.9, 0.55, 'Once, when only people come down: whoever lands on somebody apologises first. The full stop is the joke.'],
  whump: ['WHUMP', 0.5, 1, 'The sound everybody plays for, also with the sound off. It gets bigger with each page, so one can see that the game grows.'],
  achoo: ['ACHOO', 0.6, 0.9, 'Without sound nobody would know why it all comes down by itself. It puts the blame on somebody up there and not on the player.'],
  ow: ['ow.', 1.6, 0.4, 'The smallest word after the greatest landing. The last one of the visit, alone on an empty page.'],
};
/**
 * Thought of and left out, so that nobody puts them back by accident:
 *   TK        the perfect landing needs a perfect silence; "ow." is only funny if it is the first word there
 *   SNAP      comes in the same moment as the biggest WHUMP, and the mouth shows it
 *   bonk      one sees it, and it would laugh at somebody who missed a high five
 *   HANDS UP  the dotted hand says it, in every language
 *   counts, points, "well done", "too late"   nobody is marked here, although it is a maths book
 */
export const LEFT_OUT = ['TK', 'SNAP', 'bonk', 'HANDS UP'];

/** One visit's memory. A new one with each start: const words = createWords(). */
export function createWords() {
  let sorry = false; const give = (k, size = 1) => ({ text: WORDS[k][0], secs: WORDS[k][1], size: WORDS[k][2] * size, key: k });
  return { /** The word for this event, or null: then whatever stands there stays its time. */ wordFor(e) {
    if (e.k === 'er' || e.k === 'ow') return give(e.k); if (e.k === 'sneeze') return give('achoo'); if (e.k === 'plop') return sorry || !(e.n > 1) ? null : ((sorry = true), give('sorry'));
    if (e.k === 'thump') return give('whump', e.by === 'flat' ? 0.6 : e.by === 'you' ? 1.5 : 0.75 + 0.06 * e.step); return null;
  } };
}
