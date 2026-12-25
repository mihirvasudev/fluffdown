/** The seed in the window after a match. It is in your bag already, so there is nothing to press; but a tap on the row takes you straight to your garden. */
import { doorPic } from './doorpic.js';
import { SEED_NAME, seedPic } from './seedpics.js';
/** m: { k, n, full?, grew?, ripe? } from the server. go: may we leave from here? Not out of a friend's room. */
export function giftRow(m, go) {
  const say = m.ripe ? 'Something is ripe at home!' : m.grew ? 'Your garden grew, too!' : 'It’s for your garden.', html = `${seedPic(m.k)}<span>${m.full ? 'Your bag is full of these. Plant some!' : `You won ${SEED_NAME[m.k]}! ${say}`}</span>`;
  return go ? `<button class="award gift go_" id="togarden">${html}<em>${doorPic}Go!</em></button>` : `<p class="award gift">${html}</p>`;
}
