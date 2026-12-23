import './picks.css';
import { GAMES } from '../shared/games.js';
/** The games as pictures: the same little cartoons on the front page, in rooms and on the card of someone you tapped. */
export const act = (g) => `<span class="act" aria-hidden="true">${GAMES[g].art.map((n) => `<img src="/art/${n}.png" alt="" draggable="false">`).join('')}</span>`;
/** One small picture button per game. `key` is the data name the click handler looks for. */
export const picks = (key, now) => `<div class="picks" role="group" aria-label="Games">${Object.keys(GAMES).map((g) => `<button data-${key}="${g}" style="--n:${Object.keys(GAMES).indexOf(g)}" class="${g}"${now ? ` aria-pressed="${g === now}"` : ''} aria-label="${GAMES[g].name}">${act(g)}<b>${GAMES[g].tab}</b></button>`).join('')}</div>`;
// A picture that does not arrive (a dropped line) leaves its colour behind, never a broken-image mark.
document.addEventListener('error', (e) => { if (e.target.matches?.('.act img,.horde img')) e.target.style.visibility = 'hidden'; }, true);
