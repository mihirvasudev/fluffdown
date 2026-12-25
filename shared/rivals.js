// The six rivals. They live in town, and a robot in the other seat is one of them. Each has one flaw, the same in every game, and it is what YOU do that sets it off.
// Here is only what the server and the page must agree about: who they are, what they wear, who comes next and how proud they are. What it looks like is up to the page (src/rivals.js, src/gags.js).
/**
 * name: how everybody knows him. old: his name on a page that has never heard of him (numbers into the lists in catalog.js, like everybody's). look: what he wears; `bare`: no Christmas hat on a head without one.
 * flump plays for the audience. dozy falls asleep. pardon is too polite. clonk is a magnet. blip gets stuck. copycat does what you do, half a second late.
 */
export const RIVALS = {
  flump: { name: 'Flump', old: [1, 5, 1], look: { species: 3, build: 1, c1: 3, c2: 2, pattern: 1, eyes: 0, hat: 6, face: 4, top: 0, c3: 0, legs: 1, c4: 7, back: 0 } },
  dozy: { name: 'Dozy', old: [37, 12, 2], look: { species: 2, build: 1, c1: 6, c2: 10, pattern: 1, eyes: 1, hat: 1, face: 0, top: 0, c3: 8, legs: 0, c4: 8, back: 0 } },
  pardon: { name: 'Pardon', old: [34, 39, 3], look: { species: 1, build: 0, c1: 12, c2: 15, pattern: 1, eyes: 0, hat: 0, face: 0, top: 2, c3: 13, legs: 0, c4: 13, back: 4, bare: true } },
  clonk: { name: 'Clonk', old: [35, 38, 4], look: { species: 7, build: 2, c1: 5, c2: 1, pattern: 1, eyes: 0, hat: 0, face: 0, top: 1, c3: 2, legs: 1, c4: 7, back: 0, bare: true } },
  blip: { name: 'Blip', old: [9, 34, 5], look: { species: 6, build: 0, c1: 6, c2: 2, pattern: 1, eyes: 3, hat: 0, face: 0, top: 1, c3: 5, legs: 0, c4: 7, back: 0, bare: true } },
  copycat: { name: 'Copycat', old: [39, 17, 6], look: { species: 0, build: 0, c1: 1, c2: 15, pattern: 3, eyes: 0, hat: 0, face: 0, top: 1, c3: 0, legs: 0, c4: 7, back: 0, bare: true } },
};
/** The order in which one meets them. */
export const ORDER = Object.keys(RIVALS);
export const isRival = (id) => typeof id === 'string' && Object.hasOwn(RIVALS, id);
/** A rival as everybody sees him. His id stands behind the three numbers of the name: a person's name never has a fourth part (cleanName in catalog.js), so nobody can pretend to be one. */
export const rivalProfile = (id) => ({ name: [...RIVALS[id].old, id], country: 'earth', look: { ...RIVALS[id].look } });
/** Which rival is this, or '' for everybody else. */
export const rivalOf = (p) => (isRival(p?.name?.[3]) ? p.name[3] : '');
/** Whom to meet now. beaten: who has lost against you in this game. cam: in front of a camera Copycat comes second, he is at his best when he can copy a real body. After all six they come in any order, but never the last one again. */
export function nextRival(beaten = [], { cam = false, last = '', rnd = Math.random } = {}) {
  const l = cam ? ['flump', 'copycat', ...ORDER.filter((x) => x !== 'flump' && x !== 'copycat')] : ORDER, r = l.find((x) => !beaten.includes(x)); if (r) return r;
  const some = l.filter((x) => x !== last); return some[Math.floor(rnd() * some.length)];
}
/**
 * How proud he is, 0 to 5. Everybody starts at 0; beat him and it goes one step up, lose and it goes two steps back (climb). Pride comes before the fall:
 * trip: how likely his flaw trips him up at one of your balls, when he is behind, level, one ahead, two, three or more, and at his own match point. The further ahead he is, the sillier he gets, so nobody is ever let win.
 * save: how likely the same flaw gets back a ball he would have missed, when you are level or behind, one ahead, two or more. floor: how well he plays at least (robotLevel in tennis.js).
 * Tried with the real referee and invented players: newcomers win about 97, 87, 58, 60 and 74 of 100 first, second, third, fourth and fifth matches, good players 100 and later about 75, and hardly anybody loses three in a row.
 */
export const PRIDE = [
  { trip: [0.35, 0.78, 0.92, 1, 1, 1], save: [0, 0, 0], floor: 0 },
  { trip: [0.15, 0.55, 0.75, 0.95, 0.98, 0.97], save: [0, 0, 0], floor: 0 },
  { trip: [0.05, 0.22, 0.42, 0.7, 0.85, 0.8], save: [0, 0.1, 0.2], floor: 0 },
  { trip: [0, 0.06, 0.18, 0.45, 0.7, 0.5], save: [0.1, 0.3, 0.45], floor: 0.25 },
  { trip: [0, 0.02, 0.07, 0.2, 0.4, 0.22], save: [0.25, 0.55, 0.7], floor: 0.55 },
  { trip: [0, 0.01, 0.04, 0.1, 0.2, 0.1], save: [0.35, 0.7, 0.85], floor: 0.8 },
];
export const isPride = (v) => Number.isInteger(v) && v >= 0 && v < PRIDE.length;
export const climb = (step, won) => Math.max(0, Math.min(PRIDE.length - 1, (isPride(step) ? step : 0) + (won ? 1 : -2)));
/**
 * And in the ring (bout.js), where he leaves himself open. He fights well enough, but his flaw gets the better of him, and ANY hit while it does, the smallest too, throws him right through the scenery. Everybody in the ring hears of it when it begins ('open'), so the page can show it with his whole body.
 * lure: at the first bell, and whenever nobody has hit him for `bored` ms, he offers himself for so long (ms). If nobody comes he trips over himself, and that costs him `trip`. enjoy: how likely a good hit of his own delights him so much that he forgets you, and for how long once you are on your feet again. own: how likely he drops his giant thing on his own head when he is well ahead.
 * wait: ms after the first bell in which he only shows off. nerve: how brave he is at least. sharp: how much of the pause between two of his moves is left. hurt: what the scenery adds to the blow.
 * Tried with the real referee and a hundred invented players of every kind, from a tap every three seconds to really good ones: 97 to 100 of them win their first match (all of those who do nothing at all, because he throws himself about), from the fourth on they win 63 to 77 out of a hundred, and nobody ever lost three in a row. He is on his back 0.7 to 3.2 s after the first bell and never later than 4. His first hit on a newcomer comes after 14 s, one time in twenty before 9.
 */
export const FIGHT = [
  { lure: 2700, bored: 4000, trip: 13, enjoy: [0.95, 1500], own: 0.6, wait: 7700, nerve: 0, sharp: 1, hurt: 18, plain: true },
  { lure: 2200, bored: 4800, trip: 10, enjoy: [0.65, 1200], own: 0.5, wait: 5000, nerve: 0.35, sharp: 0.9, hurt: 15 },
  { lure: 1700, bored: 6500, trip: 8, enjoy: [0.38, 1000], own: 0.35, wait: 3500, nerve: 0.65, sharp: 0.78, hurt: 12 },
  { lure: 1200, bored: 10000, trip: 6, enjoy: [0.16, 800], own: 0.2, wait: 2400, nerve: 0.9, sharp: 0.62, hurt: 9 },
  { lure: 900, bored: 14000, trip: 5, enjoy: [0.08, 650], own: 0.12, wait: 2000, nerve: 1, sharp: 0.5, hurt: 8 },
  { lure: 700, bored: 20000, trip: 5, enjoy: [0.04, 500], own: 0.08, wait: 1800, nerve: 1, sharp: 0.4, hurt: 8 },
];
