// The six rivals. They live in town, and a robot in the other seat is one of them. Each has one flaw, the same in every game.
// Here is only what the server and the page must agree about: who they are, what they wear, who comes next and which step they are on. What it looks like is up to the page (src/rivals.js, src/gags.js).
/** name: how everybody knows him. old: his name on a page that has never heard of him (numbers into the lists in catalog.js, like everybody's). look: what he wears; `bare`: no Christmas hat on a head without one. */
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
/** Whom to meet now. beaten: who has lost against you in this game. cam: in front of a camera Copycat comes second. After all six they come in any order, but never the last one again. */
export function nextRival(beaten = [], { cam = false, last = '', rnd = Math.random } = {}) {
  const l = cam ? ['flump', 'copycat', ...ORDER.filter((x) => x !== 'flump' && x !== 'copycat')] : ORDER, r = l.find((x) => !beaten.includes(x)); if (r) return r;
  const some = l.filter((x) => x !== last); return some[Math.floor(rnd() * some.length)];
}
/**
 * The steps in tennis, 0 to 5. Everybody starts at 0; beat him and it goes one step up, or two if he did not get a single point; lose and it goes two steps back (climb).
 * trip: how likely his flaw costs him one of your balls, when he is behind, level, one ahead, two, three or more, and at his own match point.
 * save: how likely the same flaw gets back a ball he would have missed, when you are level or behind, one ahead, two or more. floor: how well he plays at least (robotLevel in tennis.js).
 * Tried with the real referee and invented players: newcomers win about 96, 82, 56, 61 and 72 of 100 first, second, third, fourth and fifth matches, good players 100 and later about 72, and hardly anybody loses three in a row.
 */
export const PRIDE = [
  { trip: [0.35, 0.78, 0.92, 1, 1, 1], save: [0, 0.2, 0.35], floor: 0 },
  { trip: [0.15, 0.55, 0.75, 0.95, 0.98, 0.97], save: [0, 0.25, 0.4], floor: 0 },
  { trip: [0.05, 0.22, 0.42, 0.7, 0.85, 0.8], save: [0.1, 0.3, 0.45], floor: 0 },
  { trip: [0, 0.06, 0.18, 0.45, 0.7, 0.5], save: [0.15, 0.4, 0.55], floor: 0.25 },
  { trip: [0, 0.02, 0.07, 0.2, 0.4, 0.22], save: [0.25, 0.55, 0.7], floor: 0.55 },
  { trip: [0, 0.01, 0.04, 0.1, 0.2, 0.1], save: [0.35, 0.7, 0.85], floor: 0.8 },
];
/**
 * The same six steps on the dance floor, where his result waits for yours.
 * after: what he gets when you got an OK, a Great or a Perfect, each as his chances in % of a miss, an OK, a Great and a Perfect.
 * show: from so many points behind on he may give up cards for a scene of his own. long: such a scene costs him the cards of so many beats, or of two beats less. care: how much he thinks of the streak he would lose with it, 1 is what it is worth.
 * pull: so many times as much a pull at his strings is worth in his solo (tug in match.js).
 * mind: [from, over]. So many points behind he begins to be careful, and so many further on nearly every move is perfect.
 * Tried in the same way, with taps judged as on the page: nearly everybody wins the first match. From the third one on newcomers win about 7 of 10; good players win nearly all of the first four, and from the fifth on about 8 of 10, like average ones. Hardly anybody loses three in a row, and most matches of newcomers are decided by less than 700 points. Only whoever gets nearly every move perfect wins nearly every match.
 */
export const DANCE = [
  { after: [[8, 62, 30, 0], [4, 10, 46, 40], [0, 4, 16, 80]], show: 1200, long: 6, care: 0.2, mind: [1000, 1200] },
  { after: [[8, 62, 30, 0], [4, 10, 46, 40], [0, 4, 16, 80]], show: 500, long: 6, care: 0.4, mind: [400, 1200] },
  { after: [[8, 62, 30, 0], [4, 10, 46, 40], [0, 4, 16, 80]], show: 300, long: 6, care: 0.6, mind: [0, 700] },
  { after: [[8, 62, 30, 0], [4, 10, 46, 40], [0, 1, 9, 90]], show: 250, long: 4, care: 2, mind: [0, 600], pull: 1.4 },
  { after: [[8, 62, 30, 0], [3, 9, 43, 45], [0, 0, 5, 95]], show: 200, long: 4, care: 3, mind: [0, 500], pull: 1.7 },
  { after: [[8, 62, 30, 0], [2, 8, 40, 50], [0, 0, 2, 98]], show: 150, long: 4, care: 4, mind: [0, 500], pull: 1.9 },
];
export const isPride = (v) => Number.isInteger(v) && v >= 0 && v < PRIDE.length;
export const climb = (step, won, easy = false) => Math.max(0, Math.min(PRIDE.length - 1, (isPride(step) ? step : 0) + (won ? 1 + !!easy : -2)));
/** Did he have no chance at all? Only in tennis, where a match without a single point of his is rare. In the ring the scores are rounds and most wins are two to nothing, so there every win is one step. */
export const tooEasy = (game, his) => game === 'tennis' && his === 0;
/**
 * And in the ring (bout.js), where he leaves himself open now and then; a hit in that time throws him. Everybody in the ring hears of it when it begins ('open').
 * lure: at the first bell, and whenever nobody has hit him for `bored` ms, he is open for so long (ms). If nobody comes it costs him `trip`. enjoy: how likely he is open after a good hit of his own, and for how long once you are on your feet again. own: how likely his giant thing fails when he is well ahead.
 * wait: ms after the first bell before he fights. nerve: how brave he is at least. sharp: how much of the pause between two of his moves is left. hurt: what being thrown adds to the blow. show: so many numbers he gives when nobody is there, before he fights again (see AWAY in bout.js).
 * Tried with the real referee and a lot of invented players, from a tap every four seconds to really good ones: 88 to 100 out of a hundred win their first match, and from the fourth on they win 62 to 79. Three lost in a row: at most two in a hundred. Doing nothing wins at the first two steps and never after that. His first hit on a newcomer comes after 14 s, one time in twenty before 9.
 */
export const FIGHT = [
  { lure: 2700, bored: 4000, trip: 13, enjoy: [0.95, 1500], own: 0.6, wait: 7700, nerve: 0, sharp: 1, hurt: 18, show: Infinity, plain: true },
  { lure: 2200, bored: 4800, trip: 10, enjoy: [0.65, 1200], own: 0.5, wait: 5000, nerve: 0.35, sharp: 0.9, hurt: 15, show: Infinity },
  { lure: 1700, bored: 6500, trip: 8, enjoy: [0.38, 1000], own: 0.35, wait: 3500, nerve: 0.65, sharp: 0.78, hurt: 12, show: 2 },
  { lure: 1200, bored: 10000, trip: 6, enjoy: [0.16, 800], own: 0.2, wait: 2400, nerve: 0.9, sharp: 0.62, hurt: 9, show: 2 },
  { lure: 900, bored: 14000, trip: 5, enjoy: [0.08, 650], own: 0.12, wait: 2000, nerve: 1, sharp: 0.5, hurt: 8, show: 1 },
  { lure: 700, bored: 20000, trip: 5, enjoy: [0.04, 500], own: 0.08, wait: 1800, nerve: 1, sharp: 0.4, hurt: 8, show: 1 },
];
/** What a page remembers about one game, whatever is in its memory. step: which step you are on. won: who has lost against you. last: whom you met, lost: and it was he who won. */
const known = (s) => ({ step: isPride(s?.step) ? s.step : 0, won: Array.isArray(s?.won) ? s.won.filter(isRival) : [], last: isRival(s?.last) ? s.last : '', lost: s?.lost === true });
/** Whom to meet next, and on which step: beat him and the next one comes, lose and it is the same one again. */
export function whom(s, how) { const { step, won, last, lost } = known(s); return { step, who: (lost && last) || nextRival(won, { ...how, last }) }; }
/** The same memory after one more match. easy: he had no chance at all. */
export function played(s, who, won, easy) { const k = known(s); return { step: climb(k.step, won, easy), won: won && !k.won.includes(who) ? [...k.won, who] : k.won, last: who, lost: !won }; }
