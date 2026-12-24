import './picks.css';
import { GAMES } from '../shared/games.js';
/** Dance and tennis for fingers and for keys. Here and not in shared/games.js, because it is only for the eyes: every match server compares the rules in shared/ with its own, and refuses to work together over a changed word. */
export const HOW = {
  dance: { touch: ['Tap the arrow on the big picture', 'Tap it when the picture reaches the frame', 'Super full? Tap Super'], keys: ['Press the arrow key on the big picture', 'Press it when the picture reaches the frame', 'Super full? Press Space'] },
  tennis: { touch: ['Swipe when the ball gets to you', 'Swipe left or right to aim', 'First to 5 points wins'], keys: ['Press an arrow key when the ball gets to you', 'Left or right aims', 'First to 5 points wins'] },
};
/** The explanation for this way of playing: 'touch', 'keys', or anything else for the camera. */
export const howFor = (g, w) => (w === 'touch' || w === 'keys' ? GAMES[g][w] || HOW[g]?.[w] : 0) || GAMES[g].how;
/** The games as pictures: the same little cartoons on the front page, in rooms and on the card of someone you tapped. */
export const act = (g) => `<span class="act" aria-hidden="true">${GAMES[g].art.map((n) => `<img src="/art/${n}.png" alt="" draggable="false">`).join('')}</span>`;
/** One small picture button per game. `key` is the data name the click handler looks for. */
export const picks = (key, now) => `<div class="picks" role="group" aria-label="Games">${Object.keys(GAMES).map((g) => `<button data-${key}="${g}" style="--n:${Object.keys(GAMES).indexOf(g)}" class="${g}"${now ? ` aria-pressed="${g === now}"` : ''} aria-label="${GAMES[g].name}">${act(g)}<b>${GAMES[g].tab}</b></button>`).join('')}</div>`;
// A picture that does not arrive (a dropped line) leaves its colour behind, never a broken-image mark.
document.addEventListener('error', (e) => { if (e.target.matches?.('.act img,.horde img')) e.target.style.visibility = 'hidden'; }, true);
