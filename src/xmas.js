import { isXmas } from '../shared/town.js';
/** Christmas in Fluffdown: 1 December to 6 January by the player's own date. It switches itself on and off, no release needed. On this computer only, ?xmas=1 or ?xmas=0 decides instead. */
const here = typeof location === 'undefined' ? null : location, say = here && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(here.hostname) ? new URLSearchParams(here.search).get('xmas') : null;
export const XMAS = say === '1' ? true : say === '0' ? false : isXmas();
