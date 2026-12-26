// The fairground referee: monster waves for two (zombies) and a blaster duel (blast). It decides where every monster is, what every shot does and who gets paid.
// The page only says "I walked here" and "I fired that way at these"; both are checked.
import { Match } from './match.js';
import { GUNS, PERKS, SPOTS, RIDES, RAIL, LAND, WARPS, HOLES, STARTS, RESPAWN, DUEL, BODY, areas, blocked, slide, clear, field, steps, downhill } from './fair.js';
import { POST, leads, QUEUE, behind, follow, lap, lost, meets, mind, post, run } from './arenafriend.js';
import { danger, many, tough } from './arenarun.js';
import { all, first, gather } from './arenahooks.js';
import { AGAIN, MORE, sip, yours } from './arenatoys.js';

/** weak: the glowing spot on a boss, [across, up, out in front, how big] in its own metres. */
export const KINDS = [
  { id: 'shambler', name: 'Shambler', hp: 1, speed: 1.35, r: 0.5, h: 2, dmg: 24, reach: 1.35, wind: 0.5, pay: 60 },
  { id: 'imp', name: 'Pumpkin Imp', hp: 0.5, speed: 3.3, r: 0.42, h: 1.25, dmg: 13, reach: 1.15, wind: 0.32, pay: 70 },
  { id: 'brute', name: 'Big Bruiser', hp: 5.5, speed: 1.25, r: 0.95, h: 2.9, dmg: 42, reach: 1.9, wind: 0.75, pay: 200 },
  { id: 'ghost', name: 'Spitty Ghost', hp: 0.8, speed: 1.9, r: 0.5, h: 2, dmg: 18, reach: 9, wind: 0.7, pay: 90, spit: true },
  { id: 'boss', name: 'King Gloop', hp: 15, speed: 1.35, r: 1.6, h: 4.4, dmg: 40, reach: 2.8, wind: 0.9, pay: 1500, spit: true, boss: true, weak: [0, 2.62, 1.05, 0.55] },
  { id: 'boomer', name: 'Balloon Clown', hp: 0.7, speed: 1.7, r: 0.6, h: 2.3, dmg: 34, reach: 1.4, wind: 0.55, pay: 80, boom: 3.6 },
  { id: 'cluck', name: 'Count Cluck', hp: 27, speed: 2.3, r: 1.5, h: 4.6, dmg: 36, reach: 2.7, wind: 0.6, pay: 2500, spit: true, boss: true, eggs: 4, weak: [0, 2.5, 1.35, 0.5] },
  { id: 'jack', name: 'Jack in the Doom', hp: 29, speed: 1.6, r: 1.5, h: 5, dmg: 42, reach: 2.8, wind: 0.8, pay: 5000, spit: true, boss: true, eggs: 2, hopper: true, weak: [0, 4.16, 0.98, 0.45] },
  { id: 'snowman', name: 'Grumpy Frost', hp: 21, speed: 1.15, r: 1.5, h: 5, dmg: 34, reach: 3, wind: 1.1, pay: 3000, boss: true, frost: true, weak: [0, 4.15, 1.25, 0.5], heart: [0, 2.35, 1.35, 0.55] },
  { id: 'frosthead', name: 'Grumpy Frost’s head', hp: 1, speed: 3.4, r: 0.8, h: 1.7, dmg: 14, reach: 1.5, wind: 0.6, pay: 0, part: true, weak: [0, 0.85, 0.95, 0.4] },
  { id: 'bigball', name: 'Giant snowball', hp: 0.5, speed: 5.2, r: 0.9, h: 1.8, dmg: 26, reach: 1.3, wind: 0, pay: 30, part: true },
  { id: 'glob', name: 'Glob', hp: 1, speed: 1.9, r: 0.75, h: 2.2, dmg: 18, reach: 1.4, wind: 0.5, pay: 80 },
  { id: 'pusher', name: 'After You', hp: 1.2, speed: 1.9, r: 0.45, h: 1.6, dmg: 12, reach: 1.2, wind: 0.5, pay: 100 },
  { id: 'catcher', name: 'Butterfingers', hp: 1.5, speed: 1.5, r: 0.55, h: 2, dmg: 16, reach: 1.35, wind: 0.5, pay: 100 },
  { id: 'sneezer', name: 'Sniffles', hp: 2, speed: 1.35, r: 0.55, h: 2.1, dmg: 16, reach: 1.35, wind: 0.5, pay: 110 },
  { id: 'thief', name: 'Mister Swipe', hp: 1, speed: 3, r: 0.5, h: 1.6, dmg: 0, reach: 0, wind: 0.5, pay: 120 },
  // the mini bosses, 16 to 23 (shared/arenamini.js)
  { id: 'kev', name: 'Big Kev', hp: 5, speed: 1.5, r: 0.95, h: 3.1, dmg: 38, reach: 2, wind: 0.9, pay: 500 },
  { id: 'auntie', name: 'Auntie Splat', hp: 5, speed: 1.5, r: 0.85, h: 2.6, dmg: 40, reach: 2, wind: 0.7, pay: 500 },
  { id: 'pie', name: 'Pie', hp: 1, speed: 3, r: 0.5, h: 0.6, dmg: 30, reach: 1, wind: 0, pay: 0, part: true },
  { id: 'bites', name: 'Sir Bites-a-Lot', hp: 5, speed: 1.5, r: 0.8, h: 2.7, dmg: 38, reach: 2, wind: 0.9, pay: 500 },
  { id: 'tim', name: 'Tiny Tim', hp: 5, speed: 3, r: 0.55, h: 1, dmg: 34, reach: 2, wind: 0.9, pay: 500 },
  { id: 'grandma', name: 'Grandma Doom', hp: 5, speed: 4, r: 0.8, h: 2.1, dmg: 40, reach: 2, wind: 0.9, pay: 500 },
  { id: 'soggy', name: 'Captain Soggy', hp: 5, speed: 1.5, r: 0.8, h: 2.6, dmg: 15, reach: 2, wind: 0.9, pay: 500 },
  { id: 'drool', name: 'DJ Drool', hp: 5, speed: 1.2, r: 1, h: 2.8, dmg: 34, reach: 2, wind: 0.9, pay: 500, weak: [-1.25, 1.35, 0.55, 0.5] },
  { id: 'giant', name: 'Little Bob', hp: 28, speed: 3, r: 1.5, h: 2.2, dmg: 20, reach: 3, wind: 1, pay: 6000, boss: true, weak: [0, 0.95, 0, 0.9] },
  { id: 'jackbox', name: 'Box', hp: 1, speed: 0, r: 1.3, h: 2.2, dmg: 0, reach: 0, wind: 0, pay: 40, part: true },
  ...['King Gloop', 'Count Cluck'].map((name, i) => ({ id: `act${i}`, name, hp: 1, speed: 1, r: 1.5, h: 4.4, dmg: 0, reach: 0, wind: 0, pay: 0, boss: true })), // 26, 27: further looks of numbers that are there already
];
/**
 * Grumpy Frost, and what the page hears about him. His head (once it is off) and his giant snowballs are ordinary entries in the list of monsters, so aiming, punching and spells work on them like on anybody else; `of` in their 'new' message is his number.
 * 'phase' {id, n: 2 or 3, head}: 2 = angry, the coal heart is open (KINDS[].heart, it counts as part 3 like the nose); 3 = his head (number `head`, kind 9) hops about by itself and the body (still kind 8, now without a head) swings its arms blindly.
 * 'new' kind 10 with vx, vz: a giant snowball rolls that way. It ends with 'puff' {id, x, z, hit: player or -1, on: his number if it came back and hit him} or, when it was shot apart, with the usual 'die'. 'bounce' {id, who, vx, vz}: somebody punched it back at him.
 * 'stamp' {id, x, z}: his foot comes down now. 'icicle' {id, x, z, r, ms}: a shadow there, and in ms an icicle lands in it. 'flail' {id, ms, r}: the headless body whirls its arms, stay further away than r. 'shout' {id: the head, n: 0-7, ms}: it stands still and shouts (and can be hit well). 'die' of the boss also takes his head and snowballs along, each with its own 'die'.
 * The other bosses keep 5 to 6 m away and strike with 'lunge' {id, x, z, ms}: a jump at you, which lands there.
 * 'new' may carry safe and hold (ms): somebody who is still making an entrance. safe: nothing hurts it yet; hold: a blaster that shoots by itself waits this long, so that everybody gets to see it. Mini bosses who are tall also strike with a 'lunge'.
 * 'dealt' {boss, dim, odd, gift, pack}: what this match begins with. The page remembers it and says it back with its first step when the next match starts ({k: 'm', had: the five numbers in this order}), so that nobody gets the same beginning twice, whoever else played in between.
 * The first step also says which evening it is for this player ({k: 'm', n}, see EVENING). 'dealt' answers with short: 1 or late: 1, and so does 'end'; 'saved' has short: 1 if it was the short one.
 * In a duel: 'point' {who: 0, 1 or -1 for both} is match point, and the splat that wins it has last: 1. 'back' says which way you look (y). 'trip' {who, ms}: the robot falls over his own feet and does nothing for so long.
 * Snowball Blaster: 'snow' {id, n, of} how covered it is (n of `of`: three hits do it, five for the big ones), 'snowman' {id, secs}, 'flakes' {id, x, z, who} a snowman bursts. State 7 in the snapshot = is a snowman. In a duel 'snow' has `foe` (the player's number) instead of id, and 'iced' has snow: 1.
 */
export const FROST = { roll: 2.4, stamp: 2.8, warn: 1600, ice: 1.35, flail: 3.1, whirl: 1.4, balls: 3, stand: 6.5, keep: 5.4 };
const BOSS = 8, HEAD = 9, BALL = 10, STAND = 5.6, LUNGE = 3.4, FAR = { 0: 3.5, 2: 4.5 }; // FAR: the same for tall mini bosses, by kind. // bosses keep far enough away that you can see their face, and lunge at you
/** Which waves bring a boss, and how tough the first, second, third and last one is, whoever it happens to be. */
export const BOSS_WAVES = [4, 8, 12, 15], BOSS_HP = [19, 23, 26, 30];
/** A boss is a show, so it takes about this many seconds (after his entrance) however good you are, and every act of it at least ACT. Whoever is ahead of the show hits softer and softer, whoever is not hits with full force, and once the time is up he gets tired: every hit counts for more and more. */
export const BOSS_SECS = [40, 46, 52, 60], ACT = 9, NAME = 3;
/**
 * Which evening is it for a player? The page says so with its first step: 0 = has not finished one yet, 1 = has, 2 = has, and wants to start later (this one also counts in the first seconds of a match).
 * If anybody here is new, it is a short evening: SHORT.waves waves, `pause` seconds in between, no shops and no doors to elsewhere. many: how many come in each wave, on top of a little pack at the start. secs: how long the boss takes. bow, cheer: ms, the timing of the end.
 * LATE: from which wave the late ones start, in which wave that counts as won, and what they get so that they are as strong as if they had played the waves before.
 */
export const EVENING = { first: 0, again: 1, late: 2 }, SHORT = { waves: 4, pause: 3, secs: 28, many: [0, 6, 7, 8, 7], bow: 3200, cheer: 4200 }, LATE = { wave: 5, win: 7, cash: 1200, guns: [3, 7, 8, 9, 11], until: 9 };
/** The robot in a duel: how often he hits, at the same score, and for every splat he is behind (or ahead: then less); between least and most. trip: how long a trip takes, vain: how likely one is after a point of his, land: its last part. mood: after every point he plays so much better or worse. safe: whoever comes back cannot be hurt for so many seconds. */
export const RIVAL = { hit: 0.46, more: 0.1, least: 0.12, most: 0.92, trip: 2600, mood: 0.6, safe: 1, vain: 0.25, land: 0.9 };
export const aimOf = (gap, mood = 1) => Math.max(RIVAL.least, Math.min(RIVAL.most, (RIVAL.hit + RIVAL.more * gap) * mood));
/** Christmas on the server's calendar: 1 December to 6 January. */
export function isXmas(d = new Date()) { const m = d.getMonth(), n = d.getDate(); return m === 11 || (m === 0 && n <= 6); }
export const MINIS = ['Big Kev', 'Auntie Splat', 'Lord Wobble', 'Sir Bites-a-Lot', 'Tiny Tim', 'Grandma Doom', 'Captain Soggy', 'DJ Drool'];
/** Where the portals go. duel: what is different there in a duel ('dim' carries the right line as `say`). sp monster speed, hp their health, pay tickets, push how far things fly, hurt what hits do to you, size how big they are. */
const DIM = { sp: 1, hp: 1, pay: 1, push: 1, hurt: 1, size: 1 };
export const DIMS = [
  { ...DIM, name: 'Funfair', say: 'Home sweet home' }, { ...DIM, name: 'Candy Land', say: 'Double tickets, sugar-rush monsters', duel: 'Presents everywhere', pay: 2, sp: 1.18 }, { ...DIM, name: 'The Moon', say: 'No gravity: punch them into space!', duel: 'Magic fills up in no time', sp: 0.7, push: 2.6 },
  { ...DIM, name: 'Lava Disco', say: 'Everything hurts more', duel: 'Everything hurts more', sp: 1.1, hurt: 1.5, hp: 0.5 }, { ...DIM, name: 'Tiny Town', say: 'Small, fast and very annoying', duel: 'Little monsters everywhere', size: 0.55, sp: 1.3, hp: 0.5 },
];
/** Waves with a theme of their own. kinds: who comes, many: how big the crowd is. 'wave' names it in `theme` (a number in this list) and `say`. */
export const THEMES = [{ id: 'pumpkins', say: 'Pumpkin party!', kinds: [1, 1, 1, 5], many: 1.4 }, { id: 'clowns', say: 'Balloon parade!', kinds: [5, 5, 0], many: 1.1 }, { id: 'ghosts', say: 'Ghost night!', kinds: [3, 3, 0], many: 0.9 }, { id: 'stampede', say: 'Stampede!', kinds: [2, 1, 1, 1], many: 0.9 }];
/** Things that just happen. */
export const CHAOS = [{ id: 'disco', name: 'Disco fever!', say: 'They can’t stop dancing', secs: 7 }, { id: 'heads', name: 'Big heads!', say: 'You can’t miss', secs: 14 }, { id: 'cakes', name: 'It’s raining cake!', say: 'Look up', secs: 8 }, { id: 'rush', name: 'Ticket rush!', say: 'Triple tickets', secs: 12 }];
export const FRENZY = 12, FRENZY_SECS = 9;
/** Bare hands. reach = metres, wide = radians to each side, push = metres they fly, most = how many one punch can hit, hp = share of a monster's health on top, rest = seconds until the next one. */
export const PUNCH = {
  jab: { reach: 3.1, wide: 0.7, push: 2.4, dmg: 24, hp: 0.16, most: 2, rest: 0.27 }, hook: { reach: 3.4, wide: 1.25, push: 2.8, dmg: 28, hp: 0.2, most: 5, rest: 0.4, dizzy: 1.8 },
  upper: { reach: 3, wide: 0.85, push: 0.8, dmg: 30, hp: 0.22, most: 3, rest: 0.6, air: 1.35 }, duck: { rest: 0.7, safe: 0.75, again: 1.9 }, palm: { reach: 3.1, wide: 0.8, push: 2.6, dmg: 6, hp: 0.03, most: 4, rest: 0.4 }, // palm: both hands pushed forward without the power for a spell. It makes room and hardly hurts
};
export const STRING = 6, STRING_GAP = 2.2; // this many hits in a row and a giant hand comes down
/**
 * Spells. Both hands up casts the one that is ready. For show-offs there is also a little dance of punches for each (seq): half the price and a style bonus, but only thrown at thin air, briskly, and out of nowhere,
 * so a real punch-up never sets one off by accident. They are made of thrusts and swings only, because that is what a camera sees of one hand: somebody with one hand free can do all four. Never two swings in one dance: the camera takes that for waving.
 */
export const SPELLS = [
  { id: 'fire', name: 'Fluff Fireball', seq: ['jab', 'jab', 'hook'], cost: 30, col: '#ff7a2e' }, { id: 'twist', name: 'Tornado', seq: ['hook', 'jab', 'jab'], cost: 40, col: '#7dff5a' },
  { id: 'ice', name: 'Ice Palm', seq: ['jab', 'hook', 'jab'], cost: 35, col: '#7fe3ff' }, { id: 'bolt', name: 'Thunder Clap', seq: ['jab', 'jab', 'jab', 'hook'], cost: 55, col: '#ffe14a' },
];
export const MANA = 100, SEQ_GAP = 1400, SEQ_CALM = 1500, SEQ_REST = 0.7, STYLE = 100, SPELL_REST = 900;
/** How many steps of spell i the last moves already are. seq: [move, side, time]. */
export function stepsOf(seq, i) { const want = SPELLS[i].seq; for (let n = Math.min(want.length, seq.length); n > 0; n--) { let ok = true; for (let k = 0; k < n && ok; k++) { const g = seq[seq.length - n + k]; ok = g[0] === want[k]; } if (ok) return n; } return 0; }
export const spellOf = (seq) => SPELLS.findIndex((x, i) => stepsOf(seq, i) === x.seq.length);
/** Add a move to the row; an old one is forgotten after a moment. */
export const addMove = (seq, m, side, t) => { if (seq.length && t - seq.at(-1)[2] > SEQ_GAP) seq.length = 0; seq.push([m, side, t]); if (seq.length > 6) seq.shift(); return seq; };
/** Hits in a row without a pause warm up your blaster: four levels, each a bit stronger. Slow blasters count for more, so all of them get there in the same time. */
export const FLOW = [1, 1.12, 1.25, 1.4], FLOW_AT = [0, 6, 15, 28], FLOW_GAP = 2.6;
export const flowOf = (n) => (n >= FLOW_AT[3] ? 3 : n >= FLOW_AT[2] ? 2 : n >= FLOW_AT[1] ? 1 : 0), beatOf = (g) => Math.max(0.35, Math.min(2, 4 / g.rate));
/** While the blaster reloads there is one perfect moment (a share of the way through). Give it a slap just then and it is ready at once, with a golden load. */
export const SWEET = [0.4, 0.74], GOLD = 1.35;
/**
 * Aim help, and its limits. reach: how near the crosshair must be to a target before it feels anything (half screens). pull: how much of the way it gives you, at most.
 * It bends the crosshair, never the shot: what the referee gets is the honest direction, and it only counts within `slack` metres of the monster.
 */
export const AIM = { hand: { reach: 0.34, pull: 0.82 }, head: { reach: 9, pull: 1 }, touch: { reach: 0.2, pull: 0 }, keys: { reach: 0.1, pull: 0 }, rival: 0.6, slack: 0.7 };
/** Where the crosshair ends up when you point (dx, dy) away from a target: at the edge nothing happens, near the middle it sticks, and it never jumps on the way. */
export function magnet(dx, dy, reach, pull) { const q = Math.hypot(dx, dy * 0.7) / reach; if (!(q < 1)) return [dx, dy]; const k = 1 - Math.min(0.95, pull) * (1 - q * q) ** 1.5; return [dx * k, dy * k]; }
/**
 * The hand rests, so the head aims, and resting is a move of its own. The page only says that it rests (`l: 1` with a step or a shot); when and how much is decided here, by the same rules for everybody. Somebody without a camera rests while the blaster is quiet.
 * after: seconds until it counts, load: a reload out of the pocket takes this share of the time (after `calm` seconds of rest, so nobody gains anything by just saying it). charge: this long makes a surprise shot ready, again: seconds between two of them, shot: how much it is worth, in seconds of ordinary shooting, on top of the shot itself.
 * What it costs: the head finds the middle of a monster, never its head, and hits a glowing spot less well (weak). Blasters that never care about heads lose a little instead (dull), or saying "I rest" would be free with them. After `fresh` seconds without the hand ever coming up, shots get slowly weaker; pointing once makes them strong again. But never below `least`, whatever the blaster: some people can only show their head, and they must stay nearly as strong as everybody else.
 * To the page, only its own player: 'charge' {ms} the surprise is ready in so many ms, 'pocket' {ms} this reload takes only so long. To both: 'bonk' {who, id, s}, 'surprise' {who, x, z}. Older pages never say `l`, and nothing changes for them; an older referee never answers, and the page then shows nothing of it.
 */
export const REST = { after: 0.3, calm: 0.5, load: 0.7, charge: 2, again: 6, shot: 0.3, weak: 2, dull: 0.8, fresh: 10, fade: 20, least: 0.8, bonk: { every: 1.2, reach: 2.5, wide: 0.9, dmg: 10, hp: 0.07, push: 0.7 } };
/** How strong shots still are after so many seconds of rest. */
export const drowsy = (secs) => 1 - (1 - REST.least) * Math.max(0, Math.min(1, (secs - REST.fresh) / REST.fade));
/** What a shot is worth while the hand rests. Nobody gets tired in a duel: there resting brings only the reload. */
export const lazily = (g, secs, duel) => { const k = g.head > 1 ? 1 : REST.dull; return duel ? k : Math.max(REST.least, k * drowsy(secs)); };
/** How many times as strong a surprise shot is. Slow blasters are strong already. */
export const surprise = (g) => 1 + REST.shot * g.rate;
export const POTIONS = [
  { id: 'giant', name: 'Giant Fists', say: 'Punch everything', secs: 14, col: '#f4402c' }, { id: 'slow', name: 'Slow Soda', say: 'They go slow, you don’t', secs: 9, col: '#37c8f0' }, { id: 'hide', name: 'Invisible Ink', say: 'Nobody can see you', secs: 10, col: '#c6b8ff' },
  { id: 'bounce', name: 'Bounce Juice', say: 'Land on their heads', secs: 12, col: '#7dff5a' }, { id: 'rainbow', name: 'Rainbow Fizz', say: 'Never reload', secs: 12, col: '#ff5af0' },
];
/**
 * A page that was opened before a new version came out goes on playing with the new referee, and falls over things it has never heard of. So the page says what it knows (`v` with its first step), and OLD is all that a page knows which says nothing: the first so many blasters and kinds of monsters, and no blasters in presents.
 * If one of the two plays with such a page, the rest is held back in that match, for both. Whoever adds something that an open page could not draw: add 1 to KNOWS and hold it back from everybody below.
 */
export const PUSHER = 12, CATCHER = 13, SNEEZER = 14, THIEF = 15;
export const KNOWS = 4, OLD = { guns: 6, kinds: 8 };
export const POTION = 10, GIFT = 20; // things on the ground from number 10 up are potions, from 20 up they are blasters
/** The first ones of all, each a different little joke. [kind, metres away, radians to the side]: weak, slow, and right in front of you. */
const PACKS = [[[0, 6, -0.16], [0, 6.6, 0.2], [5, 7.2, 0.02]], [[5, 6.6, 0], [1, 7.4, -0.24], [1, 7.4, 0.24]], [[2, 6.6, 0], [0, 7.4, 0.26], [0, 7.4, -0.26]], [[5, 6.4, -0.12], [5, 7.2, 0.14], [0, 7.6, 0]]];
export const LAST_WAVE = 15, SPLATS = 8, DUEL_MS = 300000, RUN = 4.7, FEET = 5.9, BLEED = 30, HELP = 3, HELP_AT = 2.1, LEAN = { secs: 2, at: 3.5 }, DROPS = ['dbl', 'insta', 'boom', 'heal'];
// HELP: seconds next to a friend who is down, HELP_AT: how near, in metres. LEAN: the same for somebody who walks by leaning in front of a camera: finding the way there is hard enough
const DEALT = ['boss', 'dim', 'odd', 'gift', 'pack'];
const T_ = (v) => v || -9, turn = (a, b) => Math.abs(((((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI); // how far apart two directions are
const TICK = 100, PAST = 8, SLAM = { r: 6.5, secs: 1.8 }, CROWD = 18, num = (v) => typeof v === 'number' && Number.isFinite(v), r2 = (v) => Math.round(v * 50) / 50;
export const waveSize = (w) => (BOSS_WAVES.includes(w) ? 3 + w : Math.min(44, 4 + Math.round(w * 2.3)));
export const waveHp = (w) => Math.round((48 + 20 * (w - 1)) * 1.1 ** Math.max(0, w - 6));

const big = (m) => KINDS[m.kind].boss || KINDS[m.kind].part || m.star; // too heavy to throw about

export class Arena extends Match {
  constructor(o) {
    super(o); this.duel = this.game === 'blast'; this.train = o.train === true; this.open = this.duel ? [true, true] : [false, false]; this.mon = new Map(); this.splats = new Map(); this.id = 0; this.wave = 0; this.last = LAST_WAVE; this.left = 0; this.T = 0; this.drops = new Map(); this.goo = []; this.dbl = this.insta = 0; this.fields = []; this.pads = {}; this.rides = [0, 0, 0]; this.dim = 0; this.chaos = -1; this.chaosEnd = 0; this.portal = null; this.twist = null; this.how = 0; this.rand = o.rand || Math.random;
    this.p.forEach((p, i) => { Object.assign(p, { i, x: (this.duel ? DUEL : STARTS)[i][0], z: (this.duel ? DUEL : STARTS)[i][1], yaw: this.duel ? (i ? 1 : -1) * Math.PI / 2 : i ? -2.42 : 2.42, hp: 100, max: 100, state: 0, cash: this.duel ? 0 : 500, guns: [{ g: 0, up: false, mag: GUNS[0].mag }], cur: 0, perks: [], room: 1.5, lean: false, seen: 0, shot: 0, fire: -9, hurtAt: -9, bleed: 0, help: 0, loaded: 0, saves: 0, falls: 0, heat: 0, wild: 0, warp: 0, mana: this.duel ? 30 : 60, seq: [], fist: 0, duck: -9, str: 0, strAt: -9, potion: -1, fx: [0, 0, 0, 0, 0], cd: 0, tr: [], flow: 0, flowAt: -9, lo: 0, tried: true, eye_: 0.5, did: {}, v: 0, low: false, lowAt: 0, told: false, ripe: false, wowAt: -1e9, bonkT: 0, busyT: -9 }); }); this.deal(o);
  }
  /** Every match is dealt like a hand of cards: the bosses, the worlds behind the portals, the surprises, the mini bosses, the themes and the first present, all in another order, and never beginning like the match before. */
  deal(o) {
    const mix = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }, all = (n, from = 0) => Array.from({ length: n - from }, (_, i) => i + from), xmas = isXmas(o.day);
    const D = this.cards = { boss: mix([4, 6, 7, BOSS]), dim: mix(all(DIMS.length, 1)), odd: mix(this.duel ? [0, 2] : all(CHAOS.length)), mini: mix(all(MINIS.length)), theme: mix(all(THEMES.length - 1)), gift: mix([1, 6, 7, 8, 9, 11]), pack: mix(all(PACKS.length)) };
    if (xmas) D.boss = [BOSS, ...D.boss.filter((b) => b !== BOSS)]; D.theme.splice(1, 0, THEMES.length - 1); this.bosses = [...D.boss]; const early = this.rand() < 0.5;
    this.plan = Array.from({ length: LAST_WAVE + 1 }, (_, w) => (w < 2 ? '' : BOSS_WAVES.includes(w) ? 'boss' : w === (early ? 3 : 5) || w === 7 || w === 11 ? 'party' : w === 2 && !early ? '' : 'mini'));
  }
  /** What the two of them had at the start of their last match goes down the pack, whoever else has played here in between. */
  fresh() {
    const D = this.cards, had = this.had || [], keys = DEALT.slice(1), old = this.old(); if (old) this.bosses = this.bosses.filter((b) => b < OLD.kinds); for (const k of keys) { const l = D[k], n = l.findIndex((c) => !had.some((h) => h?.[k] === c)); if (n > 0) l.unshift(l.splice(n, 1)[0]); }
    const n = this.bosses.findIndex((b) => !had.some((h) => h?.boss === b)); if (n > 0) this.bosses.unshift(this.bosses.splice(n, 1)[0]); if (old) this.bosses.push(this.bosses[0]); this.ev({ k: 'dealt', boss: this.bosses[0], ...Object.fromEntries(keys.map((k) => [k, D[k][0]])), ...(this.short ? { short: 1 } : {}), ...(this.late ? { late: 1 } : {}), ...gather('dealt', this) });
  }
  /** Short, long or late? (see EVENING) A page from before says nothing about it: there it counts whether it has ever played at all. */
  evening() {
    if (this.duel || this.train) return; const l = this.p.filter((p) => !p.bot); if (l.some((p) => p.run)) return all('full', this, l); /* the one long night, see shared/arenarun.js */ if (!this.old(2) && first('evening', this, l)) return; this.short = l.some((p) => (p.n === undefined ? !this.had?.[p.i] : p.n === EVENING.first)); if (this.short) this.plan = ['', '', 'party', 'mini', 'boss']; else if (l.some((p) => p.n === EVENING.late)) this.jump();
  }
  /** Straight to a later wave: the field is cleared, and a good blaster lies in front of everybody. */
  jump() { this.late = this.fun = true; for (const m of [...this.mon.values()]) { this.mon.delete(m.id); this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0, how: 3 }); } this.wave = LATE.wave - 1; this.left = 0; this.next = this.T + 0.4; for (const p of this.p) if (!p.bot) { p.cash += LATE.cash; p.dirty = true; } }
  /** What a player says about the evening. After the start only one thing still counts: to go on at a later wave. */
  tells(p, n) { if (!this.live) p.n = n; else if (n === EVENING.late && this.wave === 1 && this.T < LATE.until && !this.short && !this.duel && !this.train) this.jump(); }
  /** Is somebody here with a page from before? (see KNOWS) */
  old(n = 1) { return !this.train && this.p.some((p) => !p.bot && !(p.v >= n)); }
  /** The next card of that kind; used ones go to the back, so everything comes round before anything comes twice. */
  card(k) { const l = this.cards[k], c = l.shift(); l.push(c); return c; }
  bot(i) { this.p[i].bot = true; this.ready[i] = true; }
  setReady(i) { super.setReady(i); }
  start() {
    if (this.started) return; this.started = true; this.places(); const wait = this.train ? 500 : 3800; this.t0 = this.now() + wait; this.all({ t: 'start', at: this.t0 }); this.p.forEach((_, i) => this.me(i));
    this.after(wait, () => { this.live = true; this.evening(); if (!this.train) this.fresh(); if (this.duel) for (const p of this.p) p.safe = 2; this.next = this.duel || this.train ? 0 : 0.4; this.lastT = this.now(); this.loop = setInterval(() => { try { const n = this.now(), dt = Math.min(0.4, (n - this.lastT) / 1000); this.lastT = n; this.step(dt); } catch (e) { console.error('arena step failed', e); this.stop(); } }, TICK); });
  }
  /** The robot friend begins where the two of you can see each other. */
  places() { if (!this.duel && !this.train) for (const p of this.p) { const o = this.p[1 - p.i], at = p.bot && !o.bot ? meets(o, this.open) : null; if (at) { p.x = at[0]; p.z = at[1]; p.yaw = Math.atan2(p.x - o.x, p.z - o.z); } } }
  stop() { clearInterval(this.loop); super.stop(); }
  ev(m) { this.all({ t: 'ev', ...m }); }
  /** What only this player needs to know: their tickets, blasters and drinks. */
  me(i) { const p = this.p[i]; if (!p.bot) this.send(i, { t: 'ev', k: 'me', cash: p.cash, guns: p.guns.map((g) => [g.g, +g.up || 0]), cur: p.cur, perks: p.perks, max: p.max }); }
  pay(p, n) { if (this.duel) return 0; n *= (this.dbl > this.T ? 2 : 1) * DIMS[this.dim].pay * (this.on(3) ? 3 : 1); p.score += n; n = first('pay', this, p, n) ?? n; p.cash += n; p.dirty = true; return n; }
  on(c) { return this.chaos === c && this.T < this.chaosEnd; }
  /** Only while practising: keep count of what the player has managed. */
  note(p, k, n = 1) { if (this.train) p.did[k] = (p.did[k] || 0) + n; }
  up() { return this.p.filter((p) => p.state === 0); }
  has(p, k) { return p.fx[k] > this.T; }

  // ---- what players say ----
  event(i, e) {
    if (e?.k === 'm' && this.started && Number.isInteger(e.v)) this.p[i].v = e.v; if (e?.k === 'm' && this.started && !this.live) all('says', this, this.p[i], e); if (e?.k === 'm' && this.started && !this.over && Number.isInteger(e.n)) this.tells(this.p[i], e.n);
    if (e?.k === 'm' && Array.isArray(e.had) && this.started && !this.live) { (this.had ||= [])[i] = Object.fromEntries(DEALT.map((k, n) => [k, Number.isInteger(e.had[n]) ? e.had[n] : -1])); return; }
    if (e?.k === 'art') return all('art', this, this.p[i], e.v === 1);
    if (!this.live || this.over || !e || typeof e !== 'object') return; const p = this.p[i], now = this.now(); p.asked = e.k === 'd';
    if (e.k === 'm') {
      if (!num(e.x) || !num(e.z) || !num(e.y)) return; p.lean = e.c === 1; this.rests(p, e.l === 1, now); p.yaw = e.y % (Math.PI * 2); if (!this.tread(p, e.x, e.z, now)) this.send(i, { t: 'ev', k: 'fix', x: r2(p.x), z: r2(p.z) });
    } else if (e.k === 'f') this.fire(p, e, now);
    else if (e.k === 'r') this.reload(p, now, e.q === 1); else if (e.k === 'w') { if (Number.isInteger(e.i) && p.guns[e.i] && e.i !== p.cur) { this.hold(p, e.i); this.me(i); } }
    else if (e.k === 'go') all('ready', this, p); else if (e.k === 'u') this.use(p, e.i); else if (e.k === 'p') this.punch(p, e, now); else if (e.k === 'c') { if (Number.isInteger(e.i)) this.cast(p, e.i, e.a, now); } else if (e.k === 'd') this.drink(p); else all('told', this, p, e);
  }
  /** The hand goes to rest, or comes up again (see REST). */
  rests(p, on, now) { if (this.train || p.low === on) return; if (!on && p.told && !p.state && now >= this.due(p) - 120) p.ripe = true; /* lifted right when it was ready, between two of our steps: the page has shown it, so it counts */ p.low = on; p.told = false; if (on) p.lowAt = now; }
  /** When the next surprise is ready, if the hand goes on resting. */
  due(p) { return Math.max(p.lowAt + REST.charge * 1000, p.wowAt + REST.again * 1000); }
  /** Seconds this hand has been resting. */
  idle(p, now) { return p.low ? (now - p.lowAt) / 1000 : 0; }
  /** What a resting hand does by itself: it charges a surprise, and the free glove bonks whoever stands too close. In a duel it only reloads faster. */
  lazy(p) {
    const now = this.now(), u = this.idle(p, now), B = REST.bonk, T = this.T; if (this.duel || this.train || p.state || u < REST.after || now < (p.iced || 0)) return;
    const at = this.due(p); if (!p.told) { p.told = true; this.send(p.i, { t: 'ev', k: 'charge', ms: p.ripe ? 0 : Math.max(0, Math.round(at - now)) }); } if (now >= at) p.ripe = true;
    if (T < p.bonkT || T - p.busyT < 1) return; const m = this.front(p, p.yaw, B.reach, B.wide).find((o) => o.kind !== BALL && o.wait <= 0 && !(o.calm > T)); if (!m) return; p.bonkT = T + B.every;
    const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.01; m.dir = [dx / d, dz / d]; if (!big(m)) slide(m, dx / d * B.push, dz / d * B.push, 0.36, this.open); this.how = 1; this.ev({ k: 'bonk', who: p.i, id: m.id, s: -1 }); this.hit(m, B.dmg + waveHp(this.wave || 1) * B.hp, p, false); // a real punch does more, sends them flying, stops what they are about to do, and counts in a row
  }
  /** Is there a way from here to there without going through anything? Straight, or round one corner (a slow line swallows a few steps). Whoever is stuck inside something may always get out. */
  path(x0, z0, x1, z1) { const o = this.open, ok = (a, b, c, d) => clear(a, b, c, d, o); return ok(x0, z0, x1, z1) || (ok(x0, z0, x0, z1) && ok(x0, z1, x1, z1)) || (ok(x0, z0, x1, z0) && ok(x1, z0, x1, z1)) || blocked(x0, z0, 0, o); }
  /** Does a bang at (x, z) get to somebody there, or is there a wall between? r: how fat they are. */
  feels(x, z, m, r = 0.4) { const d = Math.hypot(m.x - x, m.z - z); if (d <= r || clear(x, z, m.x, m.z, this.open)) return true; const k = (d - r) / d; return clear(x, z, x + (m.x - x) * k, z + (m.z - z) * k, this.open); }
  /** One step. False if nobody could have got there: too far, or through a wall. */
  tread(p, x, z, now) {
    if (p.state || now < (p.iced || 0)) return true; const fast = (p.perks.includes(1) ? FEET : RUN) * (p.perks.includes(1 + AGAIN) ? MORE.feet : 1) * 1.25; p.room = Math.min(3.2, p.room + fast * Math.max(0, now - p.seen) / 1000); p.seen = now; const d = Math.hypot(x - p.x, z - p.z);
    if (d > p.room + 0.05 || blocked(x, z, BODY - 0.1, this.open) || !this.path(p.x, p.z, x, z)) return false; p.room -= d; p.x = x; p.z = z; this.note(p, 'walked', d); return true;
  }
  /** Take the other blaster. A reload belongs to its blaster: it goes on in your pocket, and it is not over before its time. */
  hold(p, i) { const a = p.guns[p.cur], b = p.guns[i]; if (a) { a.till = p.loaded; a.lo = p.lo; } p.cur = i; p.loaded = b.till || 0; p.lo = b.lo || 0; p.tried = true; }
  gun(p) { return GUNS[p.guns[p.cur].g]; }
  /** q: a slap while it is still reloading. In the perfect moment that finishes it at once and turns the load golden. One try each time. */
  reload(p, now, q = false) {
    const s = p.guns[p.cur], g = this.gun(p); if (now < p.loaded) { if (!q || p.tried) return; p.tried = true; const L = p.loaded - p.lo, u = (now - p.lo) / L, slack = 170 / L; if (u < SWEET[0] - slack || u > SWEET[1] + slack) return; p.loaded = now; s.gold = g.mag; this.note(p, 'perfect'); return this.ev({ k: 'sweet', who: p.i }); }
    if (s.mag === g.mag) return; s.mag = g.mag; s.gold = 0; p.lo = now; p.tried = false; const quick = this.idle(p, now) >= REST.calm - 0.05, ms = Math.round(g.load * 1000 * (p.perks.includes(2) ? 0.5 : 1) * (p.perks.includes(2 + AGAIN) ? MORE.quick : 1) * (quick ? REST.load : 1)); p.loaded = now + ms; if (quick) this.send(p.i, { t: 'ev', k: 'pocket', ms }); this.note(p, 'reloads');
  }
  /** As far as a shot from here to there really gets before a wall stops it. */
  upto(p, x, z) { if (clear(p.x, p.z, x, z, this.open)) return [x, z]; let u = 1; while (u > 0 && !clear(p.x, p.z, p.x + (x - p.x) * u, p.z + (z - p.z) * u, this.open)) u -= 0.05; u = Math.max(0, u); return [p.x + (x - p.x) * u, p.z + (z - p.z) * u]; }
  /**
   * One shot. e.a is where it was aimed, e.p where it was fired from (checked like any other step), e.h lists what it touched: [monster number, part] with part 0 body, 1 head, 2 legs, 3 the glowing spot of a boss (or 'p' for the rival).
   * Shots that arrive in a clump after a hiccup on the line all count, as long as there are never more of them than the blaster can fire.
   */
  fire(p, e, now) {
    if (now < (p.iced || 0)) return; const s = p.guns[p.cur], g = this.gun(p), T = this.T; if (Array.isArray(e.p) && num(e.p[0]) && num(e.p[1])) this.tread(p, e.p[0], e.p[1], now);
    if (p.state === 2 || !num(e.a) || !Array.isArray(e.h) || now < p.loaded - 260 || (s.mag <= 0 && !(p.fx[4] && T - p.fx[4] < 1))) return; p.shot = Math.max(p.shot, now - 420); if (p.shot > now + 60) return; p.shot += 1000 / g.rate; if (!this.has(p, 4)) s.mag--; p.fire = T; this.how = 0; p.yaw = e.a; this.rests(p, e.l === 1, now); const low = p.low, wow = !low && e.b === 1 && p.ripe && !this.duel && !this.train; if (!low) p.busyT = T;
    const gold = s.gold > 0 ? GOLD : 1, pow = g.dmg * (s.up ? 2.4 : 1) * (MORE.bake[+s.up] || 1) * (this.has(p, 4) ? 1.6 : 1) * gold * FLOW[flowOf(p.flow)] * (low ? lazily(g, this.idle(p, now), this.duel) : 1) * (wow ? surprise(g) : 1); if (s.gold > 0) s.gold--; this.note(p, 'shots'); let got = 0, late = 0, spot = null, one = null; const load = !s.mag && !this.has(p, 4);
    if (wow) { p.ripe = false; p.told = false; p.wowAt = now; const m = Array.isArray(e.h[0]) && this.mon.get(e.h[0][0]), at = m || { x: p.x - Math.sin(e.a) * 5, z: p.z - Math.cos(e.a) * 5 }; this.ev({ k: 'surprise', who: p.i, x: r2(at.x), z: r2(at.z) }); }
    if (g.splash || g.boom) { if (!num(e.x) || !num(e.z) || Math.hypot(e.x - p.x, e.z - p.z) > g.far + 2) return; spot = this.upto(p, e.x, e.z); if (g.splash) { this.ev({ k: 'bang', who: p.i, x: r2(spot[0]), z: r2(spot[1]) }); got = this.splash(p, spot[0], spot[1], g.splash, pow); all('shot', this, p, { g, up: s.up, pow, spot, load }); return this.keep(p, g, got); } }
    const seen = new Set(), dirx = -Math.sin(e.a), dirz = -Math.cos(e.a); for (const h of e.h.slice(0, g.pierce || 1)) {
      if (!Array.isArray(h) || seen.has(h[0])) continue; seen.add(h[0]); const foe = h[0] === 'p', m = foe ? this.duel && this.p[1 - p.i] : this.mon.get(h[0]); if (!m || (foe && m.state)) { if (!m && this.ghost(p, h[0], e.a)) late++; continue; }
      const k = foe ? { r: 0.5 } : KINDS[m.kind], d = Math.hypot(m.x - p.x, m.z - p.z); if (d > g.far * 1.5 + 2) continue;
      if (!this.past(m, (x, z) => { const q = Math.hypot(x - p.x, z - p.z); return turn(Math.atan2(-(x - p.x), -(z - p.z)), e.a) <= Math.atan2(k.r * (m.mini ? 1.45 : m.size || 1) + (g.wide || 0.5) + AIM.slack, Math.max(0.6, q)) + 0.1 && clear(p.x, p.z, x, z, this.open); })) continue;
      if (m.calm > T) { got++; continue; } const part = h[1] === 1 || h[1] === 2 || (h[1] === 3 && k.weak) ? h[1] : 0, dmg = pow * (part === 3 ? (low ? REST.weak : 2.4) : (part === 1 && !low) || this.on(1) ? g.head : 1) * (d > g.far ? Math.max(0.25, 1 - (d - g.far) / g.far) : 1) * (foe ? 1 : first('sharp', this, p, d) ?? 1); got++; one ||= m; if (part === 1 || part === 3) this.note(p, 'heads');
      if (foe) { if (g.trick === 'snow' && this.T >= (m.duck || 0) && this.T >= (m.safe || 0)) this.freeze(m, now); this.wound(m, dmg * g.duel, p); if (g.boom) this.wobble(p, m, spot, pow / g.dmg, g); continue; }
      m.dir = [dirx, dirz]; const share = dmg / m.max, white = g.trick === 'snow' && !big(m) && !(m.snowed > this.T); if (g.trick) this.trick(p, g, m, dmg, d); this.hit(m, white ? Math.max(0.01, Math.min(dmg, m.hp - 1)) : dmg, p, low && part === 1 ? 0 : part, g.trick === 'charge' || wow ? 2 : 0); this.reel(m, part, share); if (g.boom) this.wobble(p, m, spot, pow / g.dmg, g);
    }
    if (g.boom && !got) this.wobble(p, null, spot, pow / g.dmg, g);
    if (g.trick === 'back') this.after(560, () => { if (this.over) return; this.how = 0; const near = (o, r) => { const dx = o.x - x0, dz = o.z - z0, q = dx * dirx + dz * dirz; return q > -0.5 && q < g.far && Math.abs(dx * dirz - dz * dirx) < r && clear(x0, z0, o.x, o.z, this.open); }; for (const m of [...this.mon.values()]) if (m.wait <= 0 && near(m, KINDS[m.kind].r + 0.9)) this.hit(m, pow * 0.8, p, 0); if (this.duel) { const o = this.p[1 - p.i]; if (!o.state && near(o, 1.2)) this.wound(o, pow * 0.8 * g.duel, p); } }); const x0 = p.x, z0 = p.z;
    if (!this.duel) all('shot', this, p, { g, up: s.up, pow, m: one, load }); this.keep(p, g, got || late);
  }
  /** It popped a moment ago, but on a slow line you still saw it standing. That shot hurts nobody and pays nothing, it only does not count as a miss. */
  ghost(p, id, a) { const q = this.splats.get(id); return !!q && this.T - q[0] < 0.6 && turn(Math.atan2(-(q[1] - p.x), -(q[2] - p.z)), a) <= Math.atan2(1.6, Math.max(0.6, Math.hypot(q[1] - p.x, q[2] - p.z))); }
  /** Hits in a row. A miss costs a little, a long pause costs all of it. */
  keep(p, g, got) { p.eye_ += ((got ? 1 : 0) - p.eye_) * Math.min(0.3, beatOf(g) * 0.08); if (got) { p.flow = Math.min(FLOW_AT[3] + 8, p.flow + beatOf(g)); p.flowAt = this.T; this.note(p, 'hits'); } else p.flow = Math.max(0, p.flow - beatOf(g) * 2); }
  /** The same for a person: a short freeze, and then a good while in which it cannot happen again. */
  freeze(o, now) { const T = this.T; if (now < (o.iced || 0) || T < (o.warmT || 0)) return; o.snow = T - (o.snowAt ?? -9) > 1.6 ? 1 : (o.snow || 0) + 1; o.snowAt = T; if (o.snow < 3) return this.ev({ k: 'snow', foe: o.i, n: o.snow, of: 3 }); o.snow = 0; o.warmT = T + 6; o.iced = now + 1000; this.ev({ k: 'iced', who: o.i, ms: 1000, snow: 1 }); }
  /** Jelly sticks to whoever it hit (or to the floor), thinks about it, and goes off. */
  wobble(p, m, spot, k, g) { this.after(750, () => { if (this.over) return; const on = m && (this.p.includes(m) || this.mon.has(m.id)) ? m : null, x = on ? on.x : spot[0], z = on ? on.z : spot[1]; this.how = 0; this.ev({ k: 'jelly', who: p.i, x: r2(x), z: r2(z) }); this.splash(p, x, z, g.area, g.boom * k, 34); }); }
  /** What makes each blaster special. */
  trick(p, g, m, dmg, d) {
    const T = this.T, boss = KINDS[m.kind].boss, next = (from, far, not) => { let b = null, bd = far; for (const o of this.mon.values()) { const q = Math.hypot(o.x - from.x, o.z - from.z); if (!not.has(o) && o.wait <= 0 && q < bd && clear(from.x, from.z, o.x, o.z, this.open)) { bd = q; b = o; } } return b; };
    if (g.trick === 'float' && !big(m) && m.kind !== 2 && !m.mini && T_(m.air) < T && (m.bub = (m.bub || 0) + 1) >= 7) { m.bub = 0; this.launch(m, 1.2); m.by = p; this.ev({ k: 'float', id: m.id }); }
    if (g.trick === 'shove') { const w = 1.9 * Math.max(0, 1 - d / 11); if (w > 0.2) this.shoveOff(m, m.dir[0], m.dir[1], w); }
    if (g.trick === 'slow') m.slow = T + 1.5; if (g.trick === 'snow') this.cover(m);
    if (g.trick === 'chain' || g.trick === 'bounce') { const hops = g.hops || 2, not = new Set([m]), ids = [m.id]; let at = m; for (let i = 0; i < hops; i++) { const o = next(at, g.hops ? 7 : 4.5, not); if (!o) break; not.add(o); ids.push(o.id); at = o; const w = dmg * (g.hops ? 0.85 ** (i + 1) : 0.45); g.hops ? this.after(150 * (i + 1), () => { this.how = 0; if (!this.over) this.hit(o, w, p, 0); }) : this.hit(o, w, p, 0); } if (ids.length > 1) this.ev({ k: 'zip', who: p.i, b: g.hops ? 1 : 0, ids }); }
  }
  /** One more layer of snow. Three quick ones and it is a snowman, five for somebody big. */
  cover(m) {
    const T = this.T; if (KINDS[m.kind].part || T_(m.snowed) > T) return; m.slow = T + 1.2; if (KINDS[m.kind].boss || m.star) return; const of = m.mini || m.kind === 2 ? 5 : 3; m.snow = T - (m.snowAt ?? -9) > 1.6 ? 1 : (m.snow || 0) + 1; m.snowAt = T;
    if (m.snow < of) return this.ev({ k: 'snow', id: m.id, n: m.snow, of }); m.snow = 0; m.snowed = T + 3; m.snowT = T; m.hold = 0; m.lob = null; this.ev({ k: 'snowman', id: m.id, secs: 3 });
  }
  /** Somebody hits a snowman: pop, flakes everywhere, and whoever stands next to it gets a layer too. Returns how much that hurts it on top. */
  flakes(m, p) { m.snowed = 0; const { x, z } = m; this.ev({ k: 'flakes', id: m.id, x: r2(x), z: r2(z), who: p.i }); this.after(90, () => { this.how = 0; for (const o of [...this.mon.values()]) if (o !== m && !(o.snowed > this.T) && Math.hypot(o.x - x, o.z - z) < 2.8 && this.feels(x, z, o)) { this.cover(o); this.hit(o, waveHp(this.wave || 1) * 0.3, p, 0); } }); return m.max * 0.55; }
  /** Knocked off balance, by where it was hit: a good knock makes them stagger (and forget what they were about to do), enough of it round the ankles and over they go. A boss only sits down when its glowing spot has had enough. */
  reel(m, part, share) {
    const k = KINDS[m.kind], T = this.T; if (!this.mon.has(m.id) || T_(m.air) > T || T < (m.firm || 0) || m.calm > T) return; const stop = () => { m.hold = 0; m.lob = null; m.cool = Math.max(m.cool, 0.4); };
    if (m.kind === BALL) return; if (k.boss || k.part) { if (part === 3 && (m.sore = (m.sore || 0) + share) >= 0.085) { m.sore = 0; m.firm = T + 11; m.flat = T + 2.6; stop(); this.ev({ k: 'sit', id: m.id }); } return; }
    if (part === 2) { if ((m.leg = (m.leg || 0) + share) >= (m.kind === 2 || m.mini ? 0.45 : 0.3)) { m.leg = 0; m.flat = T + 1.5; m.firm = T + 3.2; stop(); } } else if ((m.sore = (m.sore || 0) + share) >= (m.mini ? 0.2 : 0.34)) { m.sore = 0; m.reel = T + 0.42; m.firm = T + 0.7; stop(); }
  }
  /** Was it there at any time in the last half second? Somebody far away sees everything a little late, and still deserves the hit. */
  past(m, ok) { if (ok(m.x, m.z)) return true; const l = m.tr; if (l) for (let i = l.length - 2; i >= 0; i -= 2) if (ok(l[i], l[i + 1])) return true; return false; }
  /** Which monsters are in front, nearest first. */
  front(p, a, reach, wide, most = 99) {
    const fx = -Math.sin(a), fz = -Math.cos(a), cw = Math.cos(Math.min(3.1, wide)), l = [];
    for (const m of this.mon.values()) { if (T_(m.air) > this.T) continue; const r = KINDS[m.kind].r * 0.7; let bd = 1e9; this.past(m, (x, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d - r < reach && (d < 1.2 + r || (dx * fx + dz * fz) / d > cw) && clear(p.x, p.z, x, z, this.open)) bd = Math.min(bd, d); return false; }); if (bd < 1e9) l.push([bd, m]); }
    return l.sort((q, w) => q[0] - w[0]).slice(0, most).map((q) => q[1]);
  }
  shoveOff(m, ux, uz, far) { if (big(m) || first('shove', this, m, ux, uz, far)) return; m.dash = null; far *= DIMS[this.dim].push * (m.kind === 2 ? 0.5 : 1); slide(m, ux * far, uz * far, 0.36, this.open); m.hold = 0; m.lob = null; m.cool = Math.max(m.cool, 0.8); }
  launch(m, secs) { if (big(m)) return false; secs *= 0.6 + 0.4 * DIMS[this.dim].push; m.air = this.T + secs; m.hold = 0; m.lob = null; return true; }
  /** Bare hands. e.m says which move, e.s which side, e.a which way you face. Hits in a row are counted, and every few of them a giant hand helps out. */
  punch(p, e, now) {
    const k = typeof e.m === 'string' && Object.hasOwn(PUNCH, e.m) ? PUNCH[e.m] : null, side = e.s < 0 ? -1 : 1; if (!k || p.state || !num(e.a) || now < (p.iced || 0)) return;
    p.fist = Math.max(p.fist, now - 130); if (p.fist > now + 40) return; p.fist += k.rest * 1000; p.yaw = e.a; const T = this.T, ids = [], ups = []; this.how = 1; p.busyT = T;
    let safe = 0; if (e.m === 'duck' && T >= (p.nod || 0)) { safe = 1; p.nod = T + k.again; p.duck = T + k.safe; if (p.ow && T - p.hurtAt < 0.35 && T > (p.late || 0)) { p.hp = Math.min(p.max, p.hp + p.ow); p.ow = 0; p.late = T + 4; this.dodge(p); } } // a duck that arrived a blink too late over a long line still counts
    if (k.reach) {
      const big = this.has(p, 0), w = waveHp(this.wave || 1), push = k.push * (big ? 2 : 1), hits = this.front(p, e.a, k.reach * (big ? 1.6 : 1) * (first('arm', this, p) ?? 1), k.wide * (big ? 1.2 : 1), k.most * (big ? 3 : 1)); if (T - p.strAt > STRING_GAP) p.str = 0;
      for (const m of hits) {
        const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d; ids.push(m.id); if (m.kind === BALL) { this.bounce(p, m); continue; } m.dir = [ux, uz]; if (e.m === 'hook') { this.shoveOff(m, ux * 0.5 + uz * side * 0.8, uz * 0.5 - ux * side * 0.8, push); if (!KINDS[m.kind].boss) m.dizzy = T + k.dizzy; } else this.shoveOff(m, ux, uz, push);
        if (e.m === 'upper' && this.launch(m, k.air)) { ups.push(m.id); m.by = p; } this.hit(m, (k.dmg + w * k.hp) * (big ? 3 : 1) * (T_(m.ice) > T ? 2.2 : 1), p, false);
      }
      if (hits.length && e.m !== 'palm') { p.str++; p.strAt = T; p.mana = Math.min(MANA, p.mana + 3); }
      if (this.duel && e.m !== 'palm') { const o = this.p[1 - p.i], a = e.a; if (!o.state && this.past(o, (x, z) => { const d = Math.hypot(x - p.x, z - p.z); return d < k.reach * (big ? 1.5 : 1) && (d < 1 || turn(Math.atan2(-(x - p.x), -(z - p.z)), a) < k.wide) && clear(p.x, p.z, x, z, this.open); })) { ids.push('p'); p.str++; p.strAt = T; p.mana = Math.min(MANA, p.mana + 8); this.wound(o, { jab: 15, hook: 20, upper: 26 }[e.m] * (big ? 1.7 : 1), p); } }
    }
    const far = k.reach && !ids.length && !this.duel && !this.train ? first('reach', this, p, e, k, ids) : null;
    this.ev({ k: 'punch', who: p.i, m: e.m, s: side, a: r2(e.a), ids, ups, c: p.str, ...(e.m === 'duck' ? { safe } : {}), ...(far || {}) }); // safe: 0 = too soon after the last one, it was only a bob
    if (k.reach && ids.length && e.m !== 'palm' && p.str >= STRING) { p.str = 0; this.slap(p, e.a, side); }
    if (ids.length) this.note(p, 'punched'); this.note(p, 'punches'); this.style(p, e.m, side, e.a, now, ids.length > 0);
  }
  /** The secret dances: every move thrown at thin air, one briskly after the other, after a moment of calm, and then nothing for a moment. Somebody who simply keeps punching never casts anything. */
  style(p, m, side, a, now, hit) {
    const calm = now - (p.moved ?? -1e9); p.moved = now; p.ends = null; if (hit) { p.seq.length = 0; p.fresh = false; return; } if (calm > SEQ_CALM) { p.seq.length = 0; p.fresh = true; } if (!p.fresh || (p.seq.length && calm > SEQ_GAP)) { p.fresh = false; return; }
    addMove(p.seq, m, side, now); const i = SPELLS.findIndex((_, k) => p.seq.length === SPELLS[k].seq.length && stepsOf(p.seq, k) === p.seq.length); if (i < 0) return; p.fresh = false; p.ends = { i, a, at: this.T + SEQ_REST };
  }
  finale(p) { const { i, a } = p.ends; p.ends = null; if (this.cast(p, i, a, this.now(), 0.5)) { p.seq.length = 0; const pay = this.pay(p, STYLE); this.note(p, 'combos'); this.ev({ k: 'style', who: p.i, i, pay }); } }
  /** The end of a good string of punches: a hand the size of a bus. */
  slap(p, a, side) { const w = waveHp(this.wave || 1), l = this.front(p, a, 7, 1.15); this.how = 1; this.ev({ k: 'slap', who: p.i, a: r2(a), s: side, n: l.length }); for (const m of l) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.01; m.dir = [dx / d, dz / d]; this.shoveOff(m, dx / d, dz / d, 4); m.dizzy = this.T + 2.2; this.hit(m, 70 + w * 0.9, p, false); } if (this.duel) this.zapFoe(p, a, 6.5, 1.1, 34); }
  zapFoe(p, a, reach, wide, dmg) { const o = this.p[1 - p.i]; if (o.state) return false; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > reach || (d > 1 && turn(Math.atan2(-(o.x - p.x), -(o.z - p.z)), a) > wide) || !clear(p.x, p.z, o.x, o.z, this.open)) return false; this.wound(o, dmg, p); return true; }
  dodge(p, by) { this.ev({ k: 'dodge', who: p.i }); all('dodged', this, p); p.mana = Math.min(MANA, p.mana + 14); if (by && this.mon.has(by.id) && !KINDS[by.kind].boss) by.dizzy = this.T + 1.6; }
  /** Magic. It costs mana, however it was asked for: with the hands, a button or a key. */
  cast(p, i, a, now, price = 1) {
    const s = SPELLS[i]; if (!s || p.state || !num(a) || now < p.cd || now < (p.iced || 0)) return false; const free = p.wild > this.T, cost = s.cost * price; if (!free && p.mana < cost) { if (!p.bot) this.send(p.i, { t: 'ev', k: 'nomana', i }); return false; }
    if (!free) p.mana -= cost; this.note(p, 'casts'); p.cd = now + SPELL_REST; p.yaw = a; const T = this.T, w = waveHp(this.wave || 1), fx = -Math.sin(a), fz = -Math.cos(a), out = { k: 'cast', who: p.i, i, a: r2(a), x: r2(p.x), z: r2(p.z) }; this.how = 2;
    if (i === 0) { // flies straight until it meets somebody or something
      let d = 0.6; const o = this.p[1 - p.i]; for (; d < 16; d += 0.4) { const x = p.x + fx * d, z = p.z + fz * d; if (blocked(x, z, 0.1, this.open)) { d = Math.max(0, d - 0.4); break; } let on = this.duel && !o.state && Math.hypot(o.x - x, o.z - z) < 1; for (const m of this.mon.values()) if (Math.hypot(m.x - x, m.z - z) < KINDS[m.kind].r + 0.45) { on = true; break; } if (on) break; }
      const x = p.x + fx * d, z = p.z + fz * d, ms = Math.round(d / 17 * 1000); this.ev({ ...out, tx: r2(x), tz: r2(z), ms }); this.after(ms, () => { this.how = 2; this.hot = true; this.splash(p, x, z, 3.6, 110 + w * 1.5, 48); this.hot = false; });
    }
    if (i === 1) { this.twist = { x: p.x + fx * 1.2, z: p.z + fz * 1.2, vx: fx * 4.2, vz: fz * 4.2, till: T + 4.6, p }; if (blocked(this.twist.x, this.twist.z, 0.36, this.open)) Object.assign(this.twist, { x: p.x, z: p.z }); this.ev({ ...out, x: r2(this.twist.x), z: r2(this.twist.z) }); }
    if (i === 2) { const l = this.front(p, a, 8.5, 0.85); for (const m of l) { m.ice = T + (KINDS[m.kind].boss || m.kind === HEAD ? 1.3 : 4.5); m.hold = 0; m.lob = null; } this.ev({ ...out, ids: l.map((m) => m.id) }); for (const m of l) this.hit(m, 14 + w * 0.15, p, false); if (this.duel) { const o = this.p[1 - p.i]; if (this.zapFoe(p, a, 9, 0.6, 14) && !o.state) { o.iced = now + 1300; this.ev({ k: 'iced', who: o.i, ms: 1300 }); } } }
    if (i === 3) { const l = [...this.mon.values()].map((m) => [Math.hypot(m.x - p.x, m.z - p.z), m]).filter(([d, m]) => d < 14 && clear(p.x, p.z, m.x, m.z, this.open)).sort((q, r) => q[0] - r[0]).slice(0, 7).map((q) => q[1]); this.ev({ ...out, ids: l.map((m) => m.id) }); for (const m of l) { m.dizzy = T + 1; this.hit(m, 80 + w * 1.25, p, false); } if (this.duel) this.zapFoe(p, a, 11, 3.2, 30); }
    return true;
  }
  drink(p) { if (p.potion < 0 || p.state || first('drink', this, p)) return; this.note(p, 'drunk'); const k = p.potion; p.potion = -1; if (k === 1) this.p.forEach((q) => { q.fx[1] = this.T + POTIONS[1].secs; }); else p.fx[k] = this.T + POTIONS[k].secs; this.ev({ k: 'gulp', who: p.i, type: k, secs: POTIONS[k].secs }); }
  pocket(p, k) { if (first('pocket', this, p, k)) return; if (p.potion >= 0) this.drink(p); p.potion = k; p.sip = this.T + 4; }
  /** Everything that keeps going by itself: the tornado, and people who bounce. */
  magic(dt) {
    const T = this.T, w = this.twist, h = waveHp(this.wave || 1); this.how = 2;
    if (w) { if (T > w.till) this.twist = null; else { const x = w.x, z = w.z; slide(w, w.vx * dt, w.vz * dt, 0.36, this.open); if (Math.abs(w.x - x) < Math.abs(w.vx * dt) * 0.3) w.vx *= -1; if (Math.abs(w.z - z) < Math.abs(w.vz * dt) * 0.3) w.vz *= -1; for (const m of [...this.mon.values()]) { const dx = w.x - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz) || 0.01; if (d > 3.8 || m.wait > 0) continue; if (!big(m)) { const q = Math.min(d, 7 * dt); slide(m, (dx * 0.8 - dz * 0.6) / d * q, (dz * 0.8 + dx * 0.6) / d * q, 0.36, this.open); m.dizzy = T + 0.6; m.hold = 0; } this.hit(m, (34 + h * 0.75) * dt, w.p, false); } if (this.duel) { const o = this.p[1 - w.p.i]; if (!o.state && Math.hypot(o.x - w.x, o.z - w.z) < 2.4 && T > (w.bite || 0)) { w.bite = T + 0.5; this.wound(o, 13, w.p); } } } }
    for (const p of this.p) if (!p.state && this.has(p, 3) && T > (p.hop || 0)) { p.hop = T + 0.9; this.how = 1; this.ev({ k: 'stomp', who: p.i }); this.splash(p, p.x, p.z, 2.7, 42 + h * 0.42, 22); }
  }
  ride(p, r) {
    const T = this.T, d = RIDES[r]; this.rides[r] = T + d.secs; this.pads['r' + r] = T + d.secs + d.rest; this.ev({ k: 'ride', r, who: p.i, secs: d.secs, rest: d.secs + d.rest }); if (r === 0) this.whirler = p; if (r === 2) this.driver = p;
    if (r === 1) { p.state = 3; p.fly = T + d.secs; p.from = [p.x, p.z]; }
  }
  /** What the rides do to anything in their way. */
  runRides(dt) {
    const T = this.T; this.how = 3; for (const p of this.p) if (p.state === 3 && T >= p.fly) { p.state = 0; p.x = LAND[0]; p.z = LAND[1]; p.room = 1.5; p.safe = T + 1; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z, thud: 1 }); this.splash(p, p.x, p.z, 5.5, 150 + waveHp(this.wave || 1) * 1.5); }
    if (T < this.rides[0]) for (const m of [...this.mon.values()]) { const dx = m.x, dz = m.z - 10, d = Math.hypot(dx, dz); if (d < 6.6 && m.wait <= 0) { if (!big(m)) slide(m, (dx / d - dz / d) * 9 * dt, (dz / d + dx / d) * 9 * dt, 0.36, this.open); this.hit(m, (60 + waveHp(this.wave || 1) * 1.6) * dt, this.whirler, false); } }
    if (T < this.rides[2]) { const u = 1 - (this.rides[2] - T) / RIDES[2].secs, x = 0.6 + ((u * 4) % 1) * 24 - 2; for (const m of [...this.mon.values()]) if (Math.abs(m.z - RAIL) < 1.5 + KINDS[m.kind].r * 0.5 && m.x > 0.4 && Math.abs(m.x - x) < 2.6) this.hit(m, 130 + waveHp(this.wave || 1) * (KINDS[m.kind].boss ? 0.5 : 6), this.driver, false); }
  }
  splash(p, x, z, R, dmg, foe = 75) { let n = 0; for (const m of [...this.mon.values()]) { const d = Math.hypot(m.x - x, m.z - z) - KINDS[m.kind].r; if (d < R && this.feels(x, z, m, KINDS[m.kind].r)) { n++; m.dir = [(m.x - x) || 0.1, m.z - z]; const w = dmg * (1 - Math.max(0, d) / R * 0.6), share = w / m.max; this.hit(m, w, p, 0, 2); this.reel(m, 0, share * 0.8); } } if (this.duel) { const o = this.p[1 - p.i], d = Math.hypot(o.x - x, o.z - z); if (d < R && !o.state && this.feels(x, z, o)) { n++; this.wound(o, foe * (1 - d / R * 0.6), p); } } return n; }
  /** part: where (see fire). big: 2 if it should send them flying. */
  hit(m, dmg, p, part, big = 0) {
    if (!this.mon.has(m.id) || m.calm > this.T) return; const own = first('hurt', this, m, dmg, p, part); if (own === false) return; if (own !== undefined) dmg = own; const f = KINDS[m.kind].frost; if (m.kind === HEAD) { const b = this.mon.get(m.of); if (b) this.hit(b, dmg * (m.yell > this.T ? 3.2 : 2), p, part, big); return; } if (this.hot && (f || m.kind === BALL)) dmg *= 1.6; if (f && m.n === 3) dmg *= 0.5; // only his head really minds now
    if (m.snowed > this.T && this.T - m.snowT > 0.15) dmg += this.flakes(m, p); if (this.insta > this.T && !KINDS[m.kind].boss) dmg = 1e6; if (p.wild > this.T) dmg *= 2; const head = part === 1 || part === 3, juggle = T_(m.air) > this.T; if (juggle) dmg *= 1.5; m.last = p; m.hp -= m.long ? this.paced(m, dmg, p) : dmg; if (f) { if (m.n < 3) m.hp = Math.max(m.hp, m.max * (m.n === 2 ? 0.3 : 0.64)); const h = this.mon.get(m.head); if (h) h.hp = Math.max(1, h.max * m.hp / m.max); } if (m.hp > 0) { if (this.T > (m.tip || 0)) { m.tip = this.T + 0.12; this.pay(p, 10); } return; }
    this.mon.delete(m.id); this.splats.set(m.id, [this.T, m.x, m.z]); if (this.splats.size > 40) this.splats.delete(this.splats.keys().next().value); const k = KINDS[m.kind]; if (m.kind === BALL) return this.ev({ k: 'die', id: m.id, who: p.i, head: 0, pay: this.pay(p, k.pay), how: this.how, up: 0, part: 0, big: 0 }); p.best++; this.warm(p, m); if (head) p.perfect++; p.mana = Math.min(MANA, p.mana + (m.mini || k.boss ? 40 : 6)); const pay = this.pay(p, k.pay + (head ? 40 : 0) + (juggle ? 40 : 0) + (this.how === 1 ? 20 : 0)); this.ev({ k: 'die', id: m.id, who: p.i, head: head ? 1 : 0, pay, how: this.how, up: juggle ? 1 : 0, part: +part || 0, big, ...gather('gone', this, m, p, part, big) }); this.note(p, 'kills'); if (f) for (const o of [...this.mon.values()]) if (o.of === m.id) { this.mon.delete(o.id); this.ev({ k: 'die', id: o.id, who: -1, head: 0, pay: 0 }); } if (this.train) return; all('fell', this, m, p);
    if (this.wave === 1 && !this.duel && !this.gift && this.p[0].best + this.p[1].best > 2) { this.gift = true; this.drop(...this.handy(p, m), this.old() ? this.toy() : GIFT + this.card('gift')); } // the first present comes early: it is what makes people stay
    if (k.boom) { this.ev({ k: 'pop', x: r2(m.x), z: r2(m.z) }); const { x, z } = m; this.after(130, () => { this.how = 3; if (!this.over) this.splash(p, x, z, k.boom, 90 + waveHp(this.wave || 1) * 0.9); }); } // popping one clown can pop the next
    if (this.short && k.boss) return; if (m.mini) { this.drop(m.x, m.z); this.drop(m.x + 0.9, m.z, this.rand() < 0.5 ? this.toy() : POTION + Math.floor(this.rand() * POTIONS.length)); this.pay(p, 400); }
    if (this.duel) { p.hp = Math.min(p.max, p.hp + 30); return; } if (KINDS[m.kind].boss || (this.rand() < 0.045 && this.drops.size < 3)) this.drop(m.x, m.z); else if (this.rand() < 0.05 && this.drops.size < 3) this.drop(m.x, m.z, POTION + Math.floor(this.rand() * POTIONS.length)); else if (this.wave > 1 && this.rand() < 0.014 && this.drops.size < 3) this.drop(m.x, m.z, this.toy());
  }
  /** How much of a hit a boss of the waves really feels (see BOSS_SECS). A robot friend only helps out, and the last hit is yours. */
  paced(m, dmg, p) {
    const own = first('pace', this, m, dmg, p); if (own !== undefined) return own;
    const T = this.T, t = T - m.t0, act = T - (m.actT ?? m.t0) < ACT, us = p.bot && this.p.some((q) => !q.bot), ahead = 1 - t / m.long - m.hp / m.max; if (us) dmg *= 1 - 0.65 * this.good(this.p[1 - p.i]); if (t > m.long) dmg *= 1 + (t - m.long) / m.long * (this.short ? 10 : 3); if (ahead > 0) dmg *= Math.max(T_(m.flat) > T ? 0.2 : 0.06, 1 - ahead * 8);
    const low = KINDS[m.kind].frost ? (m.n === 1 ? (act ? 0.67 : 0) : m.n === 2 ? (act ? 0.34 : 0) : act ? 0.02 : 0) : m.mad ? (act ? 0.02 : 0) : act ? 0.51 : 0.49; return Math.max(0, Math.min(dmg, m.max * 0.12, m.hp - m.max * Math.max(low, us && t < 90 ? 0.04 : 0)));
  }
  toy() { return this.old() ? POTION + Math.floor(this.rand() * POTIONS.length) : GIFT + 1 + Math.floor(this.rand() * (GUNS.length - 1)); }
  /** Splats in a row heat you up. Hot enough, and you go completely wild for a while. */
  warm(p, m) { if (p.wild > this.T) { if (!this.inWild) { this.inWild = true; this.ev({ k: 'fizz', x: r2(m.x), z: r2(m.z) }); this.splash(p, m.x, m.z, 2.6, 40 + waveHp(this.wave || 1) * 0.5); this.inWild = false; } return; } p.heat = Math.min(FRENZY, p.heat + (first('heat', this, p, m) ?? 1)); if (p.heat >= FRENZY) { p.heat = 0; p.wild = this.T + FRENZY_SECS; p.hp = p.max; this.ev({ k: 'wild', who: p.i, secs: FRENZY_SECS }); } }
  world() { const d = this.card('dim'); return d === this.dim ? this.card('dim') : d; }
  shift(d, how) { if (d === this.dim) return; this.dim = d; this.portal = null; this.ev({ k: 'dim', d, how, say: (this.duel && DIMS[d].duel) || DIMS[d].say }); for (const p of this.p) this.note(p, 'portals'); if (!this.duel) for (const p of this.p) this.pay(p, 150); }
  /** Doors to elsewhere, and whatever the fair feels like doing next. */
  weird(dt) {
    const T = this.T; for (const p of this.p) { if (p.wild < T) p.heat = Math.max(0, p.heat - dt * 0.35); if (p.state) continue;
      if (T <= p.warp && WARPS.some((w) => Math.hypot(p.x - w[0], p.z - w[1]) < 1.4)) p.warp = Math.max(p.warp, T + 0.5); // whoever stays on it stays here: first step off, then it takes you again
      if (this.open[1] && T > p.warp) for (const i of [0, 1]) if (Math.hypot(p.x - WARPS[i][0], p.z - WARPS[i][1]) < 0.95) { const o = WARPS[1 - i]; p.warp = T + 4; p.x = o[0]; p.z = o[1]; p.room = 1.5; p.safe = T + 1; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z, warp: 1 }); break; }
      if (this.portal && Math.hypot(p.x - this.portal.x, p.z - this.portal.z) < 1.4) this.shift(this.portal.d, 1); }
    if (this.train || first('still', this)) return; if (this.portal && T > this.portal.till) { const q = this.portal; this.rand() < 0.5 ? this.shift(q.d, 2) : ((this.portal = null), this.ev({ k: 'shut' })); }
    const boss = this.boss || [...this.mon.values()].some((m) => KINDS[m.kind].boss); if (boss) this.bossT = T; // one thing at a time: no surprise while a boss is about, just after a new wave or a mini boss, or just before the next wave
    if (!this.duel && (boss || T - (this.bossT ?? -9) < 4 || T - (this.waveT ?? -9) < 5 || T - (this.miniT ?? -9) < 4 || (this.next && this.next - T < 3))) return this.cakes();
    if (T > (this.odd ||= this.duel ? 16 : 11 + this.rand() * 6) && (this.duel || this.mon.size > (T < 30 ? 0 : 3))) { this.odd = T + 30 + this.rand() * 18; if (this.duel && this.rand() < 0.45) return this.shift(this.world(), 2); this.chaos = this.card('odd'); if (this.short && this.chaos === 3) this.chaos = this.card('odd'); this.chaosEnd = T + CHAOS[this.chaos].secs; this.ev({ k: 'chaos', c: this.chaos, secs: CHAOS[this.chaos].secs }); }
    this.cakes();
  }
  cakes() {
    const T = this.T; if (this.on(2) && T > (this.cakeAt || 0)) { this.cakeAt = T + 0.45; const l = [...this.mon.values()], m = l[Math.floor(this.rand() * l.length)], who = this.p[Math.floor(this.rand() * 2)], x = m ? m.x : this.rand() * 30 - 15, z = m ? m.z : this.rand() * 30 - 15; this.ev({ k: 'cake', x: r2(x), z: r2(z) }); this.after(900, () => { this.how = 3; if (!this.over) for (const q of [...this.mon.values()]) { const d = Math.hypot(q.x - x, q.z - z); if (d < 2.8) this.hit(q, (70 + waveHp(this.wave || 1) * 0.7) * (big(q) ? 0.3 : 1), who, false); } }); }
  }
  drop(x, z, type = Math.floor(this.rand() * 4)) { if (first('drop', this, x, z, type)) return; if (this.short && !type) type = 3; const id = ++this.id; this.drops.set(id, { x, z, type, till: this.T + 22 }); this.ev({ k: 'drop', id, x: r2(x), z: r2(z), type }); }
  take(p, id, d) {
    if (this.mate(p)) { if (this.T < d.till - 20.4) return; if (!this.p[1 - p.i].state) p = this.p[1 - p.i]; } this.drops.delete(id); this.ev({ k: 'got', id, who: p.i, type: d.type }); const T = this.T; this.note(p, 'gifts'); if (d.type >= GIFT) { for (const q of this.duel ? [p] : this.p) if (!q.bot && q.state < 2) this.gain(q, d.type - GIFT); return; } if (d.type >= POTION) return this.pocket(p, d.type - POTION); this.how = 3;
    if (d.type === 0) this.dbl = T + 25; if (d.type === 1) this.insta = T + 18; if (d.type === 3) for (const q of this.duel ? [p] : this.p) { if (q.state === 1) this.stand(q); if (!q.state) q.hp = q.max; }
    if (d.type === 2) for (const m of [...this.mon.values()]) if (KINDS[m.kind].boss || m.star) this.hit(m, m.max * 0.2, p, false); else if (m.kind !== HEAD) { this.mon.delete(m.id); this.ev({ k: 'die', id: m.id, who: p.i, head: 0, pay: 0 }); for (const q of this.p) this.pay(q, 25); }
  }
  /** Shops, gates and machines. In a duel the blasters on the walls are free, but take a while to come back. */
  use(p, i) {
    const s = Number.isInteger(i) && SPOTS[i]; if (!s || p.state || Math.hypot(p.x - s.x, p.z - s.z) > 3.2) return;
    if (s.k === 'ride') { if (this.pads['r' + s.r] > this.T || (!this.duel && p.cash < s.cost)) return; if (!this.duel) p.cash -= s.cost; this.ride(p, s.r); return this.me(p.i); }
    if (this.duel) { if (s.k !== 'gun' || this.pads[i] > this.T) return; this.pads[i] = this.T + 20; this.arm(p, s.g); return this.ev({ k: 'use', i, who: p.i, for: 20 }); }
    const own = p.guns.find((g) => g.g === s.g), cur = p.guns[p.cur], cost = first('price', this, p, s) ?? s.cost; if (p.cash < cost || (s.k === 'gun' && own) || yours(p, s, this.full) || (s.k === 'gate' && this.open[s.i])) return;
    p.cash -= cost; let won; if (s.k === 'gun') this.arm(p, s.g); if (s.k === 'perk') sip(p, s.p); if (s.k === 'gate') { this.open[s.i] = true; this.fields = []; } if (s.k === 'oven') cur.up = cur.up ? +cur.up + 1 : true;
    if (s.k === 'box') { const l = [...GUNS.keys()].slice(1, this.old() ? OLD.guns : undefined).filter((g) => !p.guns.some((x) => x.g === g)); won = l[Math.floor(this.rand() * l.length)]; this.arm(p, won); } if (s.k === 'potion') { won = first('stall', this, p) ?? Math.floor(this.rand() * POTIONS.length); this.pocket(p, won); } p.bought = true; this.note(p, 'used'); this.ev({ k: 'use', i, who: p.i, won }); this.me(p.i);
  }
  /** Which of your two blasters you would miss the least: the plain old one goes first, a super-sized one last. */
  worst(p) { let i = 0, w = 1e9; p.guns.forEach((q, k) => { const v = GUNS[q.g].tier + (q.up ? 10 : 0) - (k === p.cur ? 0.1 : 0); if (v < w) { w = v; i = k; } }); return i; }
  arm(p, g) { const n = { g, up: false, mag: GUNS[g].mag, gold: 0 }, own = p.guns.findIndex((x) => x.g === g); if (own >= 0) { p.guns[own].mag = GUNS[g].mag; return; } const i = p.guns.length < 2 ? p.guns.length : this.worst(p); if (i === p.cur) p.loaded = 0; p.guns[i] = n; if (i !== p.cur) this.hold(p, i); this.me(p.i); }
  /** A present is never worse than what you had: if it would be, it is tickets instead. */
  gain(p, g) { const w = p.guns[this.worst(p)]; if (p.guns.some((x) => x.g === g) || (p.guns.length > 1 && (w.up || GUNS[w.g].tier > GUNS[g].tier))) { this.arm(p, p.guns[p.cur].g); this.pay(p, 250); return this.me(p.i); } this.arm(p, g); }

  // ---- getting hurt ----
  /** Kind to somebody whose camera is not great, or who keeps falling over: up to 45% less hurt. Nobody is told, and it goes away as their aim gets better. Somebody who never misses and never falls gets a bit more to worry about from wave six on. */
  kind(p) { if (this.full) return p.bot || !p.lean ? 1 : 0.85; /* in the long night nobody is hit harder for playing well, and only who walks by leaning gets a little help */ const k = Math.min(1, Math.max(0, (0.6 - p.eye_) / 0.4) * 0.8 + p.falls * 0.2); return p.bot ? 1 : k ? 1 - 0.45 * k : 1 + Math.min(0.4, Math.max(0, this.wave - 5) * 0.08); }
  /** 0: having a hard time. 1: doing fine. */
  good(p) { return p.bot ? 0 : Math.max(0, Math.min(1, (this.kind(p) - 0.55) / 0.45)); }
  /** The robot friend cannot fall before the fourth wave is over. Later on he can take more than others, most of all while he picks you up. And a boss is a bit kinder to whoever plays with the robot. */
  wound(p, dmg, by) {
    if (p.state || this.T < (p.safe || 0)) return; dmg = first('ouch', this, p, dmg, by) ?? dmg; if (this.chief && !this.full && !p.bot && this.mon.has(this.chief.id) && this.mate(this.p[1 - p.i])) dmg *= 0.6; if (this.mate(p) && this.wave <= leads(this)) { p.hp = Math.max(30, p.hp - 5); p.hurtAt = this.T; return this.ev({ k: 'ouch', who: p.i, x: r2(by?.x ?? p.x), z: r2(by?.z ?? p.z) }); } if (this.mate(p)) dmg *= this.p[1 - p.i].state === 1 ? 0.3 : 0.75; if (this.T < p.duck) { if (this.T > (p.dod || 0)) { p.dod = this.T + 0.5; this.dodge(p, by); } return; } const was = p.hp; p.hp -= dmg * (this.duel || p.wild > this.T ? (p.wild > this.T ? 0.5 : 1) * (this.duel && this.dim === 3 ? 1.3 : 1) : this.kind(p) * DIMS[this.dim].hurt * (this.short ? 0.45 : this.full ? danger(this.wave) : this.wave < 6 ? 0.7 : 1 + Math.max(0, this.wave - 8) * 0.05)); if (this.train && !this.duel) p.hp = Math.max(p.hp, 30); if (this.T < (p.trip || 0) - RIVAL.land) p.hp = Math.max(p.hp, 1); this.note(p, 'hurt'); p.hurtAt = this.T; p.ow = p.hp > 0 ? was - p.hp : 0; if (p.potion >= 0 && p.hp > 0 && p.hp < 38) this.drink(p); this.ev({ k: 'ouch', who: p.i, x: r2(by?.x ?? p.x), z: r2(by?.z ?? p.z) }); if (p.hp > 0) return; p.hp = 0;
    if (this.duel) { p.state = 2; p.back = this.T + 2.6; const o = by && this.p.includes(by) ? by : null; p.proud = false; if (o) { o.score++; o.best++; o.tripAt = 0; o.proud = o.bot && (!o.fell || this.rand() < RIVAL.vain); } this.ev({ k: 'splat', who: p.i, by: o ? o.i : -1, scores: this.p.map((q) => q.score), ...(o && o.score >= SPLATS ? { last: 1 } : {}) }); if (o && o.score === SPLATS - 1) this.ev({ k: 'point', who: this.p[1 - o.i].score === SPLATS - 1 ? -1 : o.i }); if (o && o.score >= SPLATS) this.after(1500, () => this.end()); return; }
    p.state = 1; p.bleed = BLEED; p.help = 0; p.falls++; p.str = 0; p.fx.fill(0, 0, 1); p.fx.fill(0, 2); this.ev({ k: 'down', who: p.i, ...gather('felled', this, p, by) }); if (!this.up().length) this.after(1800, () => { if (this.up().length) return; if (!this.short && !first('rise', this)) return this.end(); for (const q of this.p) this.stand(q); /* the first evening always gets to its end */ });
  }
  stand(p, by) { p.state = 0; p.hp = p.max; p.safe = this.T + 2.5; p.help = 0; if (by) { by.saves++; this.pay(by, 100); this.note(by, 'saved'); } this.ev({ k: 'stand', who: p.i }); }

  // ---- one step of the world ----
  step(dt) {
    if (this.over) return; this.T += dt; const T = this.T;
    for (const p of this.p) {
      if (p.state === 0) { if (T - p.hurtAt > 4 && p.hp < p.max) p.hp = Math.min(p.max, p.hp + 32 * dt); for (const [id, d] of this.drops) if (Math.hypot(d.x - p.x, d.z - p.z) < 1.5) this.take(p, id, d); }
      if (p.state === 1) { const h = this.up().find((q) => Math.hypot(q.x - p.x, q.z - p.z) < (q.lean ? LEAN.at : HELP_AT)); p.help = h ? p.help + dt * (h.lean ? HELP / LEAN.secs : 1) : Math.max(0, p.help - dt * 2); if (p.help >= HELP) this.stand(p, h); else if (!h && (p.bleed -= dt) <= 0) { p.state = 2; this.ev({ k: 'out', who: p.i }); } }
      if (this.duel && p.state === 2 && T > p.back) { const o = this.p[1 - p.i], s = this.meet(p, o); Object.assign(p, { x: s[0], z: s[1], yaw: Math.atan2(-(o.x - s[0]), -(o.z - s[1])), hp: p.max, state: 0, safe: T + RIVAL.safe, room: 1.5 }); for (const q of this.p) if (q.bot) q.mood = 1 + (this.rand() < 0.5 ? -1 : 1) * RIVAL.mood; p.guns = [{ g: 0, up: false, mag: GUNS[0].mag }]; p.cur = 0; p.loaded = 0; this.me(p.i); this.ev({ k: 'back', who: p.i, x: r2(p.x), z: r2(p.z), y: r2(p.yaw) }); }
      if (p.low) this.lazy(p); if (p.ends && T >= p.ends.at) this.finale(p); if (T - p.flowAt > FLOW_GAP) p.flow = 0; p.tr.push(p.x, p.z); if (p.tr.length > PAST * 2) p.tr.splice(0, 2); p.mana = Math.min(MANA, p.mana + dt * (this.duel ? (this.dim === 2 ? 10 : 3.5) : 1.2)); if (p.bot && !this.train) { this.think(p, dt); if (p.potion >= 0 && T > p.sip) this.drink(p); } if (p.dirty) { p.dirty = false; this.me(p.i); }
    }
    for (const [id, d] of this.drops) if (T > d.till) { this.drops.delete(id); this.ev({ k: 'got', id, who: -1 }); }
    this.goo = this.goo.filter((g) => { if (T < g.at) return true; for (const p of this.p) if (!p.state && Math.hypot(p.x - g.x, p.z - g.z) < g.r && !this.has(p, 3) && (!g.slam || this.feels(g.x, g.z, p))) this.wound(p, g.dmg, g); if (g.ice) for (const m of [...this.mon.values()]) if (!big(m) && Math.hypot(m.x - g.x, m.z - g.z) < g.r + 0.3) { this.how = 3; this.hit(m, waveHp(this.wave || 1) * 0.8, m.last || this.p[0], 0); } return false; });
    this.train ? (this.wave = 1) : this.duel ? this.pester(T) : first('waves', this, T) || this.waves(T); this.runRides(dt); this.magic(dt); this.weird(dt); this.walk(dt); if (!this.duel && !this.train) all('step', this, dt); this.shout();
  }
  /** Send everyone where everything is, in small whole numbers. */
  shout() { const m = []; for (const o of this.mon.values()) m.push(o.id, Math.round(o.x * 50), Math.round(o.z * 50), Math.max(1, Math.round(o.hp / o.max * 100)), T_(o.air) > this.T ? 4 : T_(o.snowed) > this.T ? 7 : T_(o.flat) > this.T ? 5 : T_(o.reel) > this.T ? 6 : T_(o.ice) > this.T ? 2 : T_(o.dizzy) > this.T ? 3 : o.hold > 0 ? 1 : 0); this.all({ t: 'ev', k: 's', at: Math.round(this.now()), m, p: this.p.map((p) => [Math.round(p.x * 50), Math.round(p.z * 50), Math.round(p.yaw * 100), Math.ceil(p.hp), p.state, this.T - p.fire < 0.2 ? 1 : 0, p.guns[p.cur].g, p.state === 1 ? Math.round(p.help / HELP * 100) : 0, Math.ceil(p.bleed), p.wild > this.T ? 100 : Math.round(p.heat / FRENZY * 100), Math.floor(p.mana), p.potion + 1, p.fx.reduce((a, t, k) => a + (t > this.T ? 1 << k : 0), 0), p.state === 0 && T_(p.duck) > this.T ? 1 : 0, flowOf(p.flow)]), n: this.left + [...this.mon.values()].filter((o) => !KINDS[o.kind].part).length }); }
  /** A hole in the ground not far from somebody, but never right under their feet. */
  hole() { const own = first('hole', this); if (own) return own; const a = areas(this.open), near = (h) => Math.min(...this.p.filter((p) => p.state < 2).map((p) => Math.hypot(p.x - h[0], p.z - h[1])), 99); let l = HOLES.filter((h) => a[h[2]] && near(h) > 6); if (!l.length) l = HOLES.filter((h) => a[h[2]]); l.sort((x, y) => near(x) - near(y)); return l[Math.floor(this.rand() * Math.min(5, l.length))]; }
  /** Where the one from the box pops up next: the first time you meet him it is always somewhere in your picture, later it can be anywhere. */
  elsewhere(p) { const s = this.wave <= (this.full ? 8 : POST.wave) && p && this.sight(p, 6.5, 7 + this.rand() * 4, 1.4, (this.rand() - 0.5) * 1.1), l = HOLES.filter((h) => areas(this.open)[h[2]]); return s || l[Math.floor(this.rand() * l.length)]; }
  /** People playing here themselves, and on their feet. */
  real() { const l = this.up().filter((p) => !p.bot); return l.length ? l : this.up(); }
  /** A free place in plain sight, as straight ahead of somebody as it gets. r: how much room it needs. */
  sight(p, lo, hi, r = 0.6, side = 0) { let far = null, fd = 0; for (let i = 0; i < 26; i++) { const a = p.yaw + side + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.24; for (let d = hi; d >= 3.4; d -= 0.5) { const x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (blocked(x, z, r, this.open) || !clear(p.x, p.z, x, z, this.open, 0.25)) continue; if (d >= lo) return [x, z]; if (d > fd) { fd = d; far = [x, z]; } } } return far; }
  /** Where somebody comes back in a duel: 6 to 9 m in front of the other one, so that they see each other at once. While the other one lies there, too, it is the place where it all began. */
  meet(p, o) { if (o.state === 2) return DUEL[p.i]; const l = [this.sight(o, 6, 6.5 + this.rand() * 2.5, BODY + 0.1, (this.rand() - 0.5) * 0.5), ...DUEL, ...RESPAWN].filter(Boolean), d = (s) => Math.hypot(s[0] - o.x, s[1] - o.z); return l.find((s) => d(s) >= 5 && d(s) <= 9.5 && clear(o.x, o.z, s[0], s[1], this.open)) || l.sort((a, b) => Math.abs(d(a) - 7.5) - Math.abs(d(b) - 7.5))[0]; }
  /** Somewhere between the two of them, s metres to the side: whatever runs there runs across the picture. */
  between(p, m, s, share = 0.55) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1, u = Math.max(2.6, Math.min(4, d * share)); for (const k of [s, s * 0.5, 0]) { const x = p.x + dx / d * u - dz / d * k, z = p.z + dz / d * u + dx / d * k; if (!blocked(x, z, 0.4, this.open) && clear(p.x, p.z, x, z, this.open)) return [x, z]; } return null; }
  /** Two steps in front of a player, on the way to m: a present nobody has to look for. */
  handy(p, m) { const a = m ? Math.atan2(-(m.x - p.x), -(m.z - p.z)) : p.yaw; for (const d of [2.4, 1.9]) { const x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (!blocked(x, z, BODY, this.open) && clear(p.x, p.z, x, z, this.open)) return [x, z]; } return [p.x, p.z]; }
  spawn(kind, hole, mini, o = {}) {
    const h = hole || this.hole();
    const id = ++this.id, k = KINDS[kind], D = DIMS[this.dim], hp = o.exact || waveHp(Math.max(1, this.wave)) * (this.full && !k.boss ? tough(this.wave) : 1) * (o.hp || k.hp) * (k.boss ? Math.max(0.8, D.hp) : D.hp) * (mini === undefined ? 1 : this.wave < 4 ? 4 : 7), m = { id, kind, x: h[0], z: h[1], hp, max: hp, sp: k.speed * (1 + Math.min(0.9, this.wave * 0.045)) * (0.88 + this.rand() * 0.24), wait: o.wait ?? 1.1, hold: 0, cool: 0, mini: mini !== undefined, ...(o.size ? { size: o.size } : {}), ...(o.of ? { of: o.of } : {}) }, safe = o.safe ?? (k.boss && o.wait ? o.wait : 0); m.t0 = this.T + safe; if (safe) m.calm = m.t0; if (o.long) m.long = o.long; if (o.slow) m.sp *= o.slow; if (k.frost) m.n = 1; this.mon.set(id, m); m.tr = []; this.ev({ k: 'new', id, kind, x: r2(h[0]), z: r2(h[1]), mini, hp: Math.round(hp), ...(o.size ? { size: r2(o.size) } : {}), ...(o.name ? { nm: o.name } : {}), ...(o.out ? { out: o.out.map(r2) } : {}), ...(o.more || {}), ...(o.of ? { of: o.of } : {}), ...(safe ? { safe: Math.round(safe * 1000), hold: Math.round((o.hold ?? safe) * 1000) } : {}), ...(o.v ? { vx: r2(o.v[0]), vz: r2(o.v[1]) } : {}) }); return m;
  }
  /** The very first ones climb out of the ground right in front of you, and everybody far away is in a hurry: nobody waits for the fun to start. */
  waves(T) {
    if (this.next && T >= this.next) {
      this.next = 0; this.wave++; this.left = this.short ? SHORT.many[this.wave] || 7 : many(this, waveSize(this.wave)); this.pace = 0; this.waveT = T; for (const p of this.p) if (p.state) { p.state = 0; p.hp = p.max; p.safe = T + 3; const s = STARTS[p.i]; p.x = s[0]; p.z = s[1]; p.room = 1.5; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z }); }
      if (this.wave === 1) this.left += 3 * (this.real().length - 1); const how = this.plan[this.wave] ?? this.plan[LAST_WAVE], t = how === 'party' ? this.card('theme') : -1, B = how === 'boss' ? first('boss', this, this.wave) ?? this.bosses[BOSS_WAVES.indexOf(this.wave)] : 0; this.boss = B; if (B) this.pace = T + (this.short ? 0.6 : 1.5); this.theme = THEMES[t] || null; this.party = !!this.theme; this.mini = how === 'mini'; const hello = this.wave === 1 || (this.short && !B) || (this.late && this.wave === LATE.wave); if (this.theme) this.left = Math.round(this.left * this.theme.many); this.ev({ k: 'wave', n: this.wave, boss: B, party: t === 0 ? 1 : 0, of: this.left + (hello ? this.real().length * 3 : 0), ...(t >= 0 ? { theme: t, say: this.theme.say } : {}) }); if (hello) this.greet(); all('begin', this, this.wave); this.sent = this.left + this.mon.size;
    }
    const w = this.wave, duo = this.plan[w] === 'boss', crowd = duo ? 3 + (w >> 1) : w < 3 ? 7 : CROWD; if (this.left > 0 && this.mon.size < crowd && T >= (this.pace || 0)) {
      this.pace = T + (w <= leads(this) && !duo && this.mon.size < 3 ? 0.6 : Math.max(0.35, 1.7 - w * 0.13) * (this.party ? 0.6 : duo ? 1.9 : 1)); this.left--; const r = this.rand(), l = this.real(), p = l[Math.floor(this.rand() * l.length)]; let k = 0;
      if (this.boss) { k = this.boss; this.boss = 0; this.pace = T + 6; return void (this.chief = this.spawn(k, first('place', this, p, k, 'boss') || (p && this.sight(p, 8, 13, 1.7)), undefined, { hp: BOSS_HP[BOSS_WAVES.indexOf(w)] * (k === BOSS ? 1.45 : 1), long: this.short ? SHORT.secs : BOSS_SECS[BOSS_WAVES.indexOf(w)], ...first('chief', this, k, w), wait: NAME })); } // in plain sight, and he waits while his name is up
      if (this.mini && (T - this.waveT > 3.5 || !this.left) && first('mini', this, p)) { this.mini = false; this.miniT = T; return; }
      if (this.mini && (T - this.waveT > 3.5 || !this.left)) { this.mini = false; this.miniT = T; return void this.spawn([0, 1, 2, 5][Math.floor(r * (w < 4 ? 2 : 4))], first('place', this, p, 0, 'mini') || (p && this.sight(p, 7, 11, 1)), this.card('mini'), { wait: 1.6 }); }
      if (this.theme) k = this.theme.kinds[Math.floor(r * this.theme.kinds.length)]; else if (w >= 2 && r > 0.88) k = 5; else if (w >= 6 && r < 0.05 + w * 0.008) k = 2; else if (w >= 4 && r < 0.22) k = 3; else if (w >= 2 && r < 0.42 + w * 0.01) k = 1; this.spawn(k, first('place', this, p, k, 'one') || p && (w === 1 || this.rand() < (w <= POST.wave ? 0.8 : 0.6)) && this.sight(p, 7, 7.5 + this.rand() * 4.5, 0.6, (this.rand() - 0.5) * 0.6)); // most of them climb out where you are looking
    }
    if (this.short && this.chief && this.next !== Infinity && !this.mon.has(this.chief.id)) return this.bow();
    if (!this.left && !this.mon.size && !this.next && this.wave) { for (const p of this.p) if (p.state === 1) this.stand(p); /* the danger is over: whoever lies there gets up */ if (this.wave >= this.last) { this.saved = true; this.ev({ k: 'saved' }); this.next = Infinity; return this.after(2500, () => this.end()); } this.next = T + (first('pause', this, w) ?? (this.short ? SHORT.pause : w === 1 ? 4.5 : 9)); this.ev({ k: 'clear', n: this.wave, ms: Math.round((this.next - T) * 1000) }); if (w > 1 && !this.short) { const d = this.world(); const at = first('door', this) || [this.rand() < 0.5 ? -3 : 3, 1.9]; this.portal = { x: r2(at[0]), z: r2(at[1]), d, till: T + 8 }; this.ev({ k: 'portal', ...this.portal }); } if (this.party || w === 1) this.drop(...(w === 1 && this.real()[0] ? this.handy(this.real()[0]) : [0, 3.2])); if (this.party) this.drop(1.4, 3.2, this.toy()); for (const p of this.p) this.pay(p, 100); all('clear', this, w); }
  }
  /** The end of the short evening. Timing: SHORT. */
  bow() {
    this.next = Infinity; this.left = 0; for (const p of this.p) { if (p.state) this.stand(p); p.safe = Infinity; } this.goo.length = 0; [...this.mon.values()].forEach((m, i) => this.after(700 + i * 130, () => { if (this.mon.delete(m.id)) this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0, how: 3 }); })); all('bow', this);
    this.after(SHORT.bow, () => { this.saved = true; this.ev({ k: 'saved', short: 1 }); }); this.after(SHORT.bow + SHORT.cheer, () => this.end());
  }
  /** The first seconds: a little pack of clowns in front of everybody who plays, close, slow, and two or three shots from falling over. They come on top of the wave, and they get a moment to be looked at. */
  greet() { if (this.late) for (const p of this.p) if (!p.bot && !p.state) { const g = this.old() ? this.toy() : GIFT + LATE.guns[Math.floor(this.rand() * LATE.guns.length)], x = p.x - Math.sin(p.yaw), z = p.z - Math.cos(p.yaw); this.drop(blocked(x, z, BODY, this.open) ? p.x : x, blocked(x, z, BODY, this.open) ? p.z : z, g); } const l = this.real(); l.forEach((p, i) => { for (const [kind, d, a] of PACKS[this.cards.pack[i % PACKS.length]]) this.spawn(kind, this.sight(p, d - 0.6, d, 0.5, a), undefined, { wait: 2.4, slow: 0.7, safe: 1.2, hold: 2.5, exact: GUNS[0].dmg * (kind === 2 ? 4 : 2.2) }); }); this.pace = this.T + 4; }
  /** A duel has a few monsters wandering in, and a present now and then, so nobody hides in a corner. */
  pester(T) { this.wave = 2; if (T > (this.pest || 9)) { this.pest = T + (this.dim === 4 ? 3 : 9); if (this.mon.size < (this.dim === 4 ? 6 : 4)) this.spawn([0, 1, 5][Math.floor(this.rand() * 3)]); } if (T > (this.present || 15)) { this.present = T + (this.dim === 1 ? 8 : 24); if (!this.drops.size) this.drop(...[[0, -14], [0, 2.6], [-12, 9], [12, 9]][Math.floor(this.rand() * 4)], [3, POTION, POTION + 2, POTION + 3, POTION + 4, this.toy(), this.toy(), this.toy()][Math.floor(this.rand() * 8)]); } if (T * 1000 > DUEL_MS) this.end(); }
  maps() { if (this.T < (this.mapAt || 0) && this.fields.length) return; this.mapAt = this.T + 0.35; this.fields = this.p.map((p, i) => field(p.x, p.z, this.open, this.fields[i])); }
  /** The robot friend of somebody who plays. For his part in the first waves see shared/arenafriend.js. Whatever he picks up is for you. */
  mate(p) { return !!p.bot && !this.duel && !this.train && !this.p[1 - p.i].bot; }
  bait() { const p = this.p.find((q) => this.mate(q)); return p && !p.state && !this.p[1 - p.i].state && this.wave <= leads(this) ? p : null; }
  /** The queue behind the friend: whoever comes near him or its end joins in and follows his path. Whoever passes close to you goes for you. */
  queue(b, all, dt) {
    const T = this.T, o = this.p[1 - b.i], f = mind(b, o), l = (f.line ||= []), out = (m) => this.mon.get(m.id) !== m || m.own || m.apart || T_(m.air) > T || T_(m.ice) > T || T_(m.flat) > T || T_(m.snowed) > T || T_(m.dizzy) > T || m.dash;
    for (let i = l.length - 1; i >= 0; i--) { const m = l[i]; if (Math.hypot(m.x - o.x, m.z - o.z) < QUEUE.you) m.own = true; if (out(m)) l.splice(i, 1); }
    for (const m of all) { const k = KINDS[m.kind]; if (l.length >= QUEUE.most || k.boss || k.part || k.spit || m.wait > 0 || m.hold > 0 || l.includes(m) || out(m)) continue; const e = l.at(-1) || b; if (Math.hypot(m.x - b.x, m.z - b.z) < QUEUE.join || Math.hypot(m.x - e.x, m.z - e.z) < QUEUE.join) { l.push(m); if (l.length === 1) f.bite = T + QUEUE.bite * 0.6; } }
    l.forEach((m, i) => { m.q = T; if (T_(m.reel) > T) return; const [x, z] = behind(f.path, QUEUE.first + i * QUEUE.gap), dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), v = Math.min(d, Math.min(6.3, 2 + 3 * d) * dt); if (d > 0.05) slide(m, dx / d * v, dz / d * v, 0.36, this.open); m.sx = m.x; m.sz = m.z; m.st = T; });
    const m = l[0]; if (!m || T < (f.bite || 0) || T_(m.reel) > T || Math.hypot(m.x - b.x, m.z - b.z) > QUEUE.first + 0.5) return; f.bite = T + QUEUE.bite * (0.8 + this.rand() * 0.6); f.ow = T + 0.7; if (KINDS[m.kind].boom) { this.mon.delete(m.id); this.ev({ k: 'pop', x: r2(m.x), z: r2(m.z) }); this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); } this.wound(b, 5, m);
  }
  walk(dt) {
    this.maps(); if (this.has(this.p[0], 1) && !this.duel) dt *= 0.35; const T = this.T, D = DIMS[this.dim], dance = this.on(0), alive = this.up().filter((p) => !this.has(p, 2)), list = [...this.mon.values()], bait = this.bait(); all('walk', this, dt, list); if (bait && !dance) this.queue(bait, list, dt); for (const m of list) {
      const k = KINDS[m.kind]; m.tr.push(m.x, m.z); if (m.tr.length > PAST * 2) m.tr.splice(0, 2); if (k.boss && m.calm) { if (m.calm > T) { m.wait = m.calm - T; continue; } m.calm = m.wait = m.ice = m.dizzy = 0; }
      if (first('move', this, m, dt)) continue;
      if (m.air) { if (T < m.air) continue; m.air = 0; m.dizzy = T + 0.9; this.how = 1; const by = m.by || this.p[0], w = waveHp(this.wave || 1); this.ev({ k: 'flop', id: m.id, x: r2(m.x), z: r2(m.z) }); if (first('land', this, m)) continue; for (const q of list) if (q !== m && this.mon.has(q.id) && Math.hypot(q.x - m.x, q.z - m.z) < 2.1) { this.shoveOff(q, (q.x - m.x) || 0.1, q.z - m.z, 0.7); this.hit(q, 24 + w * 0.3, by, false); } this.hit(m, 34 + w * 0.5, by, false); continue; }
      if (T_(m.ice) > T || T_(m.flat) > T || T_(m.reel) > T || T_(m.snowed) > T || m.still || (T_(m.dizzy) > T && !k.boss)) continue; if (m.snowed) { m.snowed = 0; m.dizzy = T + 0.7; continue; } if (m.wait > 0) { m.wait -= dt; continue; } if (first('act', this, m, dt)) continue; if (m.cool > 0) m.cool -= dt; if (m.kind === BALL) { this.roll(m, dt); continue; } if (dance && !KINDS[m.kind].boss) { m.hold = 0; m.lob = null; continue; } if (k.boss && !k.frost && !m.mad && m.hp < m.max / 2) { m.mad = true; m.actT = T; m.sp *= 1.35; this.ev({ k: 'mad', id: m.id }); m.slam = T + 2.5; const l = this.real()[0]; for (let q = 0; q < 3 && this.mon.size < CROWD; q++) this.spawn(1, l && this.between(l, m, (q - 1) * 1.7)); } if (m.q === T) continue;
      if (m.dash) { slide(m, m.dash.vx * dt, m.dash.vz * dt, 0.36, this.open); if (T >= m.dash.till) { const j = m.dash; m.dash = null; if (j.back) continue; if (k.boss) { m.dash = { vx: -j.vx * 0.9, vz: -j.vz * 0.9, till: T + 0.6, back: true }; m.wait = 0.25; } for (const p of alive) if (Math.hypot(p.x - m.x, p.z - m.z) < k.reach + 0.55 && clear(m.x, m.z, p.x, p.z, this.open)) this.wound(p, k.dmg, m); } continue; }
      if (m.mad && T > m.slam && m.hold <= 0) { m.slam = T + 8.5; m.cool = 1.6; const g = { x: m.x, z: m.z, r: SLAM.r, dmg: 24, at: T + SLAM.secs, slam: true }; this.goo.push(g); this.ev({ k: 'slam', id: m.id, x: r2(m.x), z: r2(m.z), r: g.r, ms: SLAM.secs * 1000 }); continue; } // half beaten bosses jump: get out of the ring, or duck when they land
      m.own ??= !bait || this.rand() < QUEUE.brave; const after = k.boss || k.part ? alive.filter((p) => !p.bot) : bait && !m.own && alive.includes(bait) ? [bait] : alive; let best = null, bd = 1e9; for (const p of after.length ? after : alive) { let d = steps(this.fields[p.i], m.x, m.z); if (d < 0) d = 200 + Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; best = p; } } if (!best) continue;
      const dx = best.x - m.x, dz = best.z - m.z, d = Math.hypot(dx, dz) || 0.01, see = clear(m.x, m.z, best.x, best.z, this.open, 0.35); if (k.frost || m.kind === HEAD) { (k.frost ? this.frost : this.noggin).call(this, m, dt, best, dx / d, dz / d, d, see, alive); continue; } const stand = k.boss ? STAND : first('stand', this, m) || (m.mini && FAR[m.kind]) || 0, sting = stand ? stand + 0.6 : k.spit ? 0 : k.reach;
      if (m.hold > 0) { m.hold -= dt; if (m.hold <= 0) { if (m.lob) { const g = { x: m.lob.x, z: m.lob.z, r: KINDS[m.kind].boss ? 2.3 : 1.35, dmg: k.dmg * (KINDS[m.kind].boss ? 0.7 : 1), at: this.T + 0.75 + d * 0.035 }; this.goo.push(g); this.ev({ k: 'goo', id: m.id, x: r2(g.x), z: r2(g.z), r: g.r, ms: Math.round((g.at - this.T) * 1000) }); for (let e = 1; e < (k.eggs || 1) + (m.mad ? 1 : 0); e++) { const q = { ...g, x: g.x + (this.rand() - 0.5) * 9, z: g.z + (this.rand() - 0.5) * 9, r: 1.8, at: g.at + e * 0.18 }; this.goo.push(q); this.ev({ k: 'goo', id: m.id, x: r2(q.x), z: r2(q.z), r: q.r, ms: Math.round((q.at - this.T) * 1000) }); } if (k.hopper && this.rand() < 0.6) { const h = this.elsewhere(best); this.ev({ k: 'blink', id: m.id, x: h[0], z: h[1] }); m.x = h[0]; m.z = h[1]; m.wait = 0.8; if (this.mon.size < CROWD) this.spawn(5, h); } m.cool = KINDS[m.kind].boss ? 3.2 : 2.6; } else if (k.boom) { if (d < k.boom && see) this.wound(best, k.dmg * (1 - d / k.boom * 0.5), m); this.mon.delete(m.id); this.ev({ k: 'pop', x: r2(m.x), z: r2(m.z) }); this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); } else if (stand) { const far = Math.min(LUNGE, Math.max(0, d - (k.boss ? 2.7 : k.reach + 0.2))) / 0.3; m.dash = { vx: dx / d * far, vz: dz / d * far, till: T + 0.3 }; m.cool = 1.8; this.ev({ k: 'lunge', id: m.id, x: r2(m.x + m.dash.vx * 0.3), z: r2(m.z + m.dash.vz * 0.3), ms: 300 }); } else { if (d < k.reach + 0.55 && see) { this.wound(best, k.dmg, m); all('struck', this, m, best); } m.cool = 0.55; } m.lob = null; } continue; }
      if (m.cool <= 0 && see && sting && d < sting && (k.boss ? this.rand() < 0.5 : this.turn(m, best, list))) { m.hold = k.wind; m.at = best; continue; } if (m.cool <= 0 && see && k.spit && d < (KINDS[m.kind].boss ? 14 : 10) && d > 2) { m.hold = k.wind; m.lob = { x: best.x, z: best.z }; continue; } if (k.spit && m.kind === 3 && see && d < 6) continue; if (stand && see && d < stand + 0.4) { if (d < stand - 0.4) this.retreat(m, dx / d, dz / d, Math.max(3.4, m.sp) * dt, 0.36); continue; } if (k.boss && !see && d < stand + 0.4) { const g = this.aside(best, m, stand + 0.2, d < stand - 0.4 ? 1 : 0.3) || (d < stand - 0.4 ? [-dx / d, -dz / d] : null); if (g) { slide(m, g[0] * m.sp * 1.4 * dt, g[1] * m.sp * 1.4 * dt, 0.36, this.open); if (T - (m.st ?? T) < 6) continue; } } if (see && d < sting * 0.8) continue;
      const [ux, uz] = see ? [dx / d, dz / d] : downhill(this.fields[best.i], m.x, m.z); if (Math.hypot(m.x - (m.sx ?? 99), m.z - (m.sz ?? 99)) > 0.6 || dance) { m.sx = m.x; m.sz = m.z; m.st = T; } else if (T - m.st > 6) { const h = this.hole(); m.st = T; m.wait = 0.8; m.x = h[0]; m.z = h[1]; this.ev({ k: 'blink', id: m.id, x: h[0], z: h[1] }); continue; } const v = m.sp * D.sp * dt * (T_(m.slow) > T ? 0.45 : 1) * (d > 9 && !k.boss && this.wave < 6 ? 1.6 : 1); slide(m, ux * v, uz * v, 0.36, this.open);
    }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.kind === BALL || b.kind === BALL || a.apart || b.apart || (a.pile && a.pile === b.pile)) continue; const w = KINDS[a.kind].r * (a.size || 1) + KINDS[b.kind].r * (b.size || 1), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d < w) { const f = (w - d) * 0.3 / d; slide(a, -dx * f, -dz * f, 0.36, this.open); slide(b, dx * f, dz * f, 0.36, this.open); } }
  }
  /** Not all at once: early on only one or two may swing at the same person at the same time, the others wait and pull faces. */
  turn(m, p, all) { const f = first('turn', this, m, p, all); if (f !== undefined) return f; const w = this.wave, most = w < 2 ? 1 : w < 4 ? 2 : w < 7 ? 3 : 99; if (this.duel || most > 9) return true; let n = 0; for (const o of all) if (o !== m && o.hold > 0 && o.at === p && this.mon.has(o.id)) n++; return n < most; }
  // ---- Grumpy Frost ----
  /** The boss himself. First he rolls snowballs, then he also stamps (icicles), and in the end he has lost his head. */
  frost(m, dt, best, ux, uz, d, see, alive) {
    const T = this.T, go = (x, z, v) => { if (T_(m.slow) > T) v *= 0.6; slide(m, x * v * dt, z * v * dt, 0.5, this.open); };
    if (m.n === 1 && m.hp <= m.max * 0.66) { m.n = 2; m.actT = T; m.hold = 0; m.cool = 0.9; m.turn = 0; this.ev({ k: 'phase', id: m.id, n: 2 }); for (let i = 0; i < 2 && this.mon.size < CROWD; i++) this.spawn(1); return; }
    if (m.n === 2 && m.hp <= m.max * 0.33) { m.n = 3; m.actT = T; m.hold = 0; m.whirl = T + 2; const h = this.spawn(HEAD, this.between(best, m, 1.2) || this.sight(best, 3.6, 5.5) || [m.x, m.z], undefined, { of: m.id, wait: 0.9 }); h.max = m.max; h.hp = m.hp; h.yellAt = T + 2.4; m.head = h.id; this.ev({ k: 'phase', id: m.id, n: 3, head: h.id }); return; }
    if (m.n === 3) { // he moves without a target, and hits whatever is in the way, his own people too
      if (T < m.spin) { for (const p of alive) if (!m.met.has(p) && Math.hypot(p.x - m.x, p.z - m.z) < FROST.flail) { m.met.add(p); this.wound(p, 20, m); } for (const q of this.mon.values()) if (!big(q) && !m.met.has(q) && Math.hypot(q.x - m.x, q.z - m.z) < FROST.flail + 0.3) { m.met.add(q); this.launch(q, 1.1); } }
      if (m.hold > 0) { m.hold -= dt; if (m.hold <= 0) { m.spin = T + FROST.whirl; m.met = new Set(); m.whirl = T + 4.2; this.ev({ k: 'flail', id: m.id, ms: FROST.whirl * 1000, r: FROST.flail }); } return; } if (T > m.whirl) { m.hold = 1; return; }
      if (d < 4.6) return this.retreat(m, ux, uz, 2.6 * dt, 0.5); if (T > (m.wayT || 0)) { m.wayT = T + 1.8 + this.rand(); m.way = this.sight(best, 6, 8, 1, (this.rand() - 0.5) * 0.7) || this.sight(best, 5, 7, 0.5) || [m.x - ux * 2.5, m.z - uz * 2.5]; } const gx = m.way[0] - m.x, gz = m.way[1] - m.z, l = Math.hypot(gx, gz); return void (l > 0.3 && go(gx / l, gz / l, 1.8));
    }
    if (m.hold > 0) {
      m.hold -= dt; if (m.hold > 0) return; const act = m.act; m.cool = act === 'bonk' ? 1.6 : act === 'stamp' ? FROST.stamp : FROST.roll; if (act === 'bonk') { if (d < 3.6 && see) this.wound(best, KINDS[BOSS].dmg, m); return; } if (act === 'stamp') return this.stamp(m, alive);
      const x = m.x + ux * 1.9, z = m.z + uz * 1.9; if (see && !blocked(x, z, 0.5, this.open)) { const v = KINDS[BALL].speed, b = this.spawn(BALL, [x, z], undefined, { of: m.id, wait: 0, v: [ux * v, uz * v] }); b.v = [ux * v, uz * v]; b.met = new Set(); } return;
    }
    if (m.cool <= 0) { if (d < 3.3 && see) { m.act = 'bonk'; m.hold = 0.9; return; } const balls = [...this.mon.values()].filter((q) => q.kind === BALL).length; m.turn = (m.turn || 0) + 1; if (m.n === 2 && m.turn % 2) { m.act = 'stamp'; m.hold = 1; return; } if (see && d < 17 && balls < FROST.balls) { m.act = 'ball'; m.hold = KINDS[BOSS].wind; return; } }
    if (d < FROST.stand && !see) { const g = this.aside(best, m, FROST.stand + 0.3, d < FROST.keep ? 1 : 0.3); if (g) return void go(...g, Math.max(2.4, m.sp * 1.4)); }
    if (d < FROST.keep) return this.retreat(m, ux, uz, Math.max(2.4, m.sp * 1.4) * (T_(m.slow) > T ? 0.6 : 1) * dt, 0.5); if (d < FROST.stand && see) return; const [ax, az] = see ? [ux, uz] : downhill(this.fields[best.i], m.x, m.z); go(ax, az, m.sp * (d > 12 ? 1.6 : 1));
    if (Math.hypot(m.x - (m.sx ?? 99), m.z - (m.sz ?? 99)) > 0.6 || see) { m.sx = m.x; m.sz = m.z; m.st = T; } else if (T - m.st > 5) { const h = this.sight(best, 8, 12, 1.5) || this.hole(); m.st = T; m.wait = 0.8; m.x = h[0]; m.z = h[1]; this.ev({ k: 'blink', id: m.id, x: r2(h[0]), z: r2(h[1]) }); }
  }
  /** A big one who is near enough, but there is something in between: he goes round it instead of coming closer. r: how far away he wants to stand, out: how much he backs off on the way. Which way to go, or null. */
  aside(p, m, r, out = 0) {
    const b = Math.atan2(m.x - p.x, m.z - p.z); for (const d of [r, r - 1.2]) for (const k of [0.25, 0.5, 0.75, 1, 1.3, 1.7]) for (const s of m.id % 2 ? [k, -k] : [-k, k]) {
      const x = p.x + Math.sin(b + s) * d, z = p.z + Math.cos(b + s) * d, l = Math.hypot(x - m.x, z - m.z); if (l < 0.1 || blocked(x, z, 0.5, this.open) || !clear(p.x, p.z, x, z, this.open, 0.35)) continue; const X = (x - m.x) / l + Math.sin(b) * out, Z = (z - m.z) / l + Math.cos(b) * out, n = Math.hypot(X, Z) || 1; return [X / n, Z / n];
    } return null;
  }
  /** Back off, and if there is a wall behind him, along it. (ux, uz): which way p is, l: how far, r: how fat he is. */
  retreat(m, ux, uz, l, r) {
    const a = Math.atan2(-ux, -uz), s = m.flank ||= m.id % 2 ? 1 : -1; for (const k of [0, 0.5, 1, 1.5, 1.9]) for (const q of k ? [s, -s] : [1]) { const x = Math.sin(a + k * q), z = Math.cos(a + k * q); if (blocked(m.x + x * (l + 0.2), m.z + z * (l + 0.2), r, this.open)) continue; if (k) m.flank = q; m.x += x * l; m.z += z * l; return; }
  }
  /** One stamp, and the sky comes down in pieces: one where each of you stands now, the rest round about. The shadow is there long before the icicle. */
  stamp(m, alive) {
    this.ev({ k: 'stamp', id: m.id, x: r2(m.x), z: r2(m.z) }); const l = alive.map((p) => [p.x, p.z]); for (let i = 0; i < 5; i++) { const p = alive[i % alive.length], a = this.rand() * 6.28, d = 2.8 + this.rand() * 4; l.push([p.x + Math.sin(a) * d, p.z + Math.cos(a) * d]); }
    l.forEach(([x, z], i) => { if (blocked(x, z, 0.2, this.open)) return; const ms = FROST.warn + Math.max(0, i - alive.length + 1) * 130; this.goo.push({ x, z, r: FROST.ice, dmg: 17, at: this.T + ms / 1000, ice: true }); this.ev({ k: 'icicle', id: m.id, x: r2(x), z: r2(z), r: FROST.ice, ms }); });
  }
  /** The head: moves between you and the body, and stops now and then. */
  noggin(m, dt, best, ux, uz, d, see) {
    const T = this.T; if (m.yell > T) return; if (m.hold > 0) { m.hold -= dt; if (m.hold <= 0) { m.cool = 2.4; if (d < 2 && see) this.wound(best, KINDS[HEAD].dmg, m); } return; }
    if (T > m.yellAt) { m.yellAt = T + 4.2; m.yell = T + 1.8; return this.ev({ k: 'shout', id: m.id, n: Math.floor(this.rand() * 8), ms: 1800 }); } if (d < KINDS[HEAD].reach && see && m.cool <= 0) { m.hold = KINDS[HEAD].wind; return; }
    if (d < 2.7) return this.retreat(m, ux, uz, m.sp * 1.3 * dt, 0.36);
    if (T > (m.hopT || 0)) { m.hopT = T + 0.9 + this.rand() * 0.4; const b = this.mon.get(m.of); m.side = -(m.side || 1); m.goal = (b && this.between(best, b, m.side * (0.8 + this.rand() * 0.7))) || this.sight(best, 3.4, 4 + this.rand() * 2, 0.5, m.side * 0.3) || [best.x, best.z]; m.off = T + 0.6; } if (T > m.off) return; const gx = m.goal[0] - m.x, gz = m.goal[1] - m.z, l = Math.hypot(gx, gz); if (l < 0.2) return;
    const [ax, az] = clear(m.x, m.z, m.goal[0], m.goal[1], this.open, 0.3) ? [gx / l, gz / l] : downhill(this.fields[best.i], m.x, m.z), v = Math.min(l, m.sp * 1.4 * dt); slide(m, ax * v, az * v, 0.36, this.open);
  }
  /** A giant snowball: straight on until something stops it. It bowls his own people over, and whoever punches it sends it straight back to him. */
  roll(m, dt) {
    const n = Math.ceil(Math.hypot(...m.v) * dt / 0.25) || 1, puff = (hit, more) => { this.mon.delete(m.id); this.ev({ k: 'puff', id: m.id, x: r2(m.x), z: r2(m.z), hit, ...more }); };
    for (let i = 0; i < n; i++) {
      m.x += m.v[0] * dt / n; m.z += m.v[1] * dt / n; if (blocked(m.x, m.z, 0.3, this.open)) return puff(-1);
      if (m.back) { const b = this.mon.get(m.of); if (b && Math.hypot(b.x - m.x, b.z - m.z) < KINDS[BOSS].r + 0.9) { puff(-1, { on: b.id }); this.how = 1; this.hit(b, b.max * 0.05, m.back, 3, 2); this.reel(b, 3, 0.05); return; } }
      else for (const p of this.p) if (!p.state && !m.met.has(p) && Math.hypot(p.x - m.x, p.z - m.z) < KINDS[BALL].r + 0.35) { m.met.add(p); const miss = this.T < p.duck || this.T < (p.safe || 0); this.wound(p, KINDS[BALL].dmg, m); if (!miss) return puff(p.i); }
      for (const q of this.mon.values()) if (!big(q) && !m.met.has(q) && T_(q.air) < this.T && Math.hypot(q.x - m.x, q.z - m.z) < KINDS[BALL].r + KINDS[q.kind].r) { m.met.add(q); q.by = m.back || null; this.launch(q, 1); this.ev({ k: 'float', id: q.id }); }
    }
  }
  bounce(p, m) { if (m.back) return; const b = this.mon.get(m.of), dx = b ? b.x - m.x : -m.v[0], dz = b ? b.z - m.z : -m.v[1], l = Math.hypot(dx, dz) || 1; m.back = p; m.met = new Set(); m.v = [dx / l * 10, dz / l * 10]; this.ev({ k: 'bounce', id: m.id, who: p.i, vx: r2(m.v[0]), vz: r2(m.v[1]) }); }
  // ---- practice: only ever in your own page, never on the server ----
  /** A free place `d` metres ahead of the player, `side` radians to the left. */
  ahead(d, side = 0) { const p = this.p[0], a = p.yaw + side; for (; d > 1.2; d -= 0.3) { const x = p.x - Math.sin(a) * d, z = p.z - Math.cos(a) * d; if (!blocked(x, z, 0.6, this.open) && clear(p.x, p.z, x, z, this.open)) return [x, z]; } return [p.x - Math.sin(a) * 1.2, p.z - Math.cos(a) * 1.2]; }
  /**
   * Put something out to practise with. what: 'target' (stands still, hurts nobody), 'slow' (a slow shambler that nibbles), 'portal', 'potion', 'gun', 'friend' (down, needs help), 'rival' (stands there), 'bite' (somebody bites you from o.side), 'give' (o: mana, cash, hp, gun) or 'clear'.
   * o: d metres ahead, side radians to the left, or x and z; hp, kind, type. Returns the number of the monster or the thing on the ground.
   */
  teach(what, o = {}) {
    if (!this.train) return null; const p = this.p[0], q = this.p[1], [x, z] = num(o.x) && num(o.z) ? [o.x, o.z] : this.ahead(o.d || 6, o.side || 0);
    if (what === 'target' || what === 'slow') { const m = this.spawn(o.kind || 0, [x, z]); m.hp = m.max = o.hp || (what === 'target' ? 52 : 78); m.still = what === 'target'; m.sp = o.speed || 0.6; m.wait = 0.7; return m.id; }
    if (what === 'portal') { this.portal = { x, z, d: o.type || 1, till: Infinity }; this.ev({ k: 'portal', x, z, d: this.portal.d }); return 0; }
    if (what === 'potion' || what === 'gun') { this.drop(x, z, what === 'gun' ? GIFT + (o.type ?? 9) : POTION + (o.type ?? 0)); this.drops.get(this.id).till = Infinity; return this.id; }
    if (what === 'friend') { Object.assign(q, { x, z, hp: 0, state: 1, bleed: 999, help: 0 }); q.tr.length = 0; this.ev({ k: 'back', who: 1, x: r2(x), z: r2(z) }); this.ev({ k: 'down', who: 1 }); return 1; }
    if (what === 'rival') { Object.assign(q, { x, z, hp: o.hp || 100, state: 0, safe: 0 }); q.tr.length = 0; this.ev({ k: 'back', who: 1, x: r2(x), z: r2(z) }); return 1; }
    if (what === 'bite') { const a = p.yaw + (o.side ?? Math.PI), b = { x: p.x - Math.sin(a) * 1.8, z: p.z - Math.cos(a) * 1.8 }; this.wound(p, 8, b); return 0; }
    if (what === 'give') { if (num(o.mana)) p.mana = Math.min(MANA, o.mana); if (num(o.cash)) p.cash = o.cash; if (num(o.hp)) p.hp = o.hp; if (Number.isInteger(o.gun) && GUNS[o.gun]) { p.guns = [{ g: o.gun, up: false, mag: num(o.mag) ? o.mag : GUNS[o.gun].mag }]; p.cur = 0; p.loaded = 0; } this.me(0); return 0; }
    if (what === 'clear') { for (const m of this.mon.values()) this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); this.mon.clear(); for (const id of this.drops.keys()) this.ev({ k: 'got', id, who: -1 }); this.drops.clear(); this.goo.length = 0; if (this.portal) { this.portal = null; this.ev({ k: 'shut' }); } return 0; } return null;
  }
  // ---- the robot: a teammate who covers you and picks you up, or a rival who hunts you ----
  think(p, dt) {
    const T = this.T, now = this.now(), o = this.p[1 - p.i]; if (p.state === 2 || now < (p.iced || 0) || T < (p.trip || 0)) return; this.maps(); let foe = null, fd = 1e9; if (this.duel && !o.state && !this.has(o, 2) && clear(p.x, p.z, o.x, o.z, this.open)) { foe = o; fd = Math.hypot(o.x - p.x, o.z - p.z); }
    const mate = this.mate(p), shy = !this.duel && this.wave === 1 && !o.bot && o.best < 3 && T < 18; // the first splats are yours: until then it shoots wide and cheers
    for (const m of this.mon.values()) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (!m.glad && m.wait < 0.4 && d < fd * (this.duel ? 0.4 : 1) && d < 24 && clear(p.x, p.z, m.x, m.z, this.open)) { fd = d; foe = m; } }
    const c = this.chief; if (mate && this.short && c && this.mon.has(c.id) && T > c.t0 + c.long && clear(p.x, p.z, c.x, c.z, this.open)) foe = c; // it is getting late: the two of you against him, whoever else is about
    if (this.duel && !o.bot && foe === o && this.stumble(p, o, fd)) return; if (mate && first('mate', this, p, o, foe, dt)) return;
    if (p.state === 0 && mate) this.friend(p, o, dt);
    else if (p.state === 0) {
      let ux = 0, uz = 0; const goto = (f) => { [ux, uz] = downhill(f, p.x, p.z); }, d = Math.hypot(o.x - p.x, o.z - p.z), help = !this.duel && o.state === 1; let near = 0;
      for (const m of this.mon.values()) { const q = Math.hypot(m.x - p.x, m.z - p.z); const far = KINDS[m.kind].boss ? 8.5 : 4.5; if (q < far) { const w = (far - q) / q; ux -= (m.x - p.x) * w; uz -= (m.z - p.z) * w; near++; } }
      if (help) { if (d > 1.3) goto(this.fields[o.i]); else ux = uz = 0; } else if (this.duel ? !foe || (foe === o && fd > (o.bot ? 11 : 9)) : !near && d > 5.5) { if (!o.state) goto(this.fields[o.i]); } else if (this.duel && foe === o) { const s = o.bot ? (Math.sin(T * 1.3 + 1) > 0 ? 1 : -1) : this.sidle(p, o); ux = -(o.z - p.z) / d * s; uz = (o.x - p.x) / d * s; if (d < 4) { ux -= (o.x - p.x) / d; uz -= (o.z - p.z) / d; } }
      const l = Math.hypot(ux, uz), v = RUN * (this.duel && foe === o && !o.bot && p.seen_ ? 0.55 : 0.8) * dt; if (l > 0.05) { slide(p, ux / l * v, uz / l * v, BODY, this.open); if (!foe) p.yaw = Math.atan2(-ux, -uz); }
    }
    const idle = mate && this.lets(p);
    if (p.state === 0 && T > (p.box || 0) && !idle) { p.box = T + 0.7; let n = 0, close = null; for (const m of this.mon.values()) { const q = Math.hypot(m.x - p.x, m.z - p.z); if (q < 2.3 && !m.glad && T_(m.air) < T) close = m; if (q < 7 && m.wait <= 0) n++; } if (this.duel && !o.state && Math.hypot(o.x - p.x, o.z - p.z) < 2.4) close = o; const face = close || foe; if (close && !shy && this.rand() < 0.5) { p.box = T + 1.3; this.punch(p, { m: ['jab', 'hook', 'upper'][Math.floor(this.rand() * 3)], s: this.rand() < 0.5 ? -1 : 1, a: Math.atan2(-(close.x - p.x), -(close.z - p.z)) }, now); } else if (face && p.mana > (this.duel ? 70 : 85) && (n > 3 || this.duel) && this.rand() < (this.duel ? 0.12 : 0.35)) this.cast(p, Math.floor(this.rand() * 4), Math.atan2(-(face.x - p.x), -(face.z - p.z)), now); }
    const s = p.guns[0]; if (!this.duel) { const best = [0, 0, 0, 1, 1, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3][Math.min(15, this.wave)] || 0; if (s.g !== best) { s.g = best; s.mag = GUNS[best].mag; } s.up = this.wave > 10; } if (!p.guns[p.cur].mag) this.reload(p, now); /* the one in his hand: it may be a present */ if (foe !== p.eye) { p.eye = foe; p.look = T + (this.duel ? 0.55 : 0.35); }
    if (!foe || idle || T < p.look || T < (p.pull || 0)) return; p.yaw = Math.atan2(-(foe.x - p.x), -(foe.z - p.z)); const human = foe === o, gap = this.duel && !o.bot ? o.score - p.score : 0; p.pull = T + (this.duel ? (o.bot ? 0.34 : Math.max(0.2, Math.min(0.5, 0.36 - 0.04 * gap))) : 0.26);
    const lucky = !shy && this.rand() < (mate ? first('lucky', this, p) ?? 1 : 1) * (human ? (o.bot ? 0.42 : aimOf(gap, p.mood)) : 0.75 - 0.45 * Math.min(1, Math.max(0, this.wave - 4) / 3) * this.good(o)); // once you are good at it, the friend leaves most of it to you
    this.fire(p, { a: p.yaw, x: foe.x, z: foe.z, h: lucky ? [[human ? 'p' : foe.id, this.rand() < 0.12 ? 1 : 0]] : [] }, now);
  }
  /** Which way the rival steps aside: to and fro, and never out of your picture for long. 1 = to your left. */
  sidle(p, o) {
    const T = this.T, a = Math.atan2(o.x - p.x, o.z - p.z) - o.yaw, off = Math.atan2(Math.sin(a), Math.cos(a)); p.seen_ = Math.abs(off) < 0.3; if (!p.seen_) return (p.side = off > 0 ? -1 : 1); if (T > (p.flip || 0)) { p.flip = T + 0.7 + this.rand() * 1.5; p.side = -(p.side || 1); } return p.side;
  }
  /** When the rival trips (`trip` and `vain` above): the further ahead, the more often. Hits count meanwhile, but the last one only near the end of it. */
  stumble(p, o, d) {
    const T = this.T, lead = p.score - o.score; if (!p.proud && (lead < 1 || T < (o.safe || 0))) { p.tripAt = 0; return false; } p.tripAt ||= T + (p.proud ? 0.3 : 1.5 + this.rand() * 2); if (T < p.tripAt || d < 3 || d > 10 || Math.abs(turn(Math.atan2(-(p.x - o.x), -(p.z - o.z)), o.yaw)) > (p.proud ? 0.3 : 0.17)) return false;
    p.fell = true; p.proud = false; p.trip = T + RIVAL.trip / 1000; p.tripAt = p.trip + Math.max(2.5, 9 - 2.2 * lead) + this.rand() * 2; this.ev({ k: 'trip', who: p.i, ms: RIVAL.trip }); return true;
  }
  /** Where the friend goes: to you if you lie there, round and round in front of you in the first waves, and later to wherever in front of you there is most air. */
  friend(p, o, dt) {
    const T = this.T, f = mind(p, o), to = (x, z, v = POST.run) => { const n = Math.hypot(o.x - p.x, o.z - p.z), see = n < 1.3 || clear(p.x, p.z, x, z, this.open, n < 2.6 ? 0.05 : 0.3) /* the way round leads past you, but he does not stay in your shoes */, [ux, uz] = see ? [x - p.x, z - p.z] : downhill(this.fields[o.i], p.x, p.z); return see ? run(p, f, x, z, v, dt, this.open) : run(p, f, p.x + ux * 2, p.z + uz * 2, v, dt, this.open); }, look = () => { p.yaw = Math.atan2(-(o.x - p.x), -(o.z - p.z)); };
    if (o.state === 1) { let x = o.x, z = o.z; for (const r of [1.8, 1.35]) { const X = o.x - Math.sin(o.yaw) * r, Z = o.z - Math.cos(o.yaw) * r; if (x === o.x && z === o.z && !blocked(X, Z, BODY, this.open) && clear(o.x, o.z, X, Z, this.open)) { x = X; z = Z; } } /* in your picture, and far enough away to be seen well */ if (Math.hypot(x - p.x, z - p.z) > 0.2 && !(x === o.x && Math.hypot(x - p.x, z - p.z) < 1.3)) to(x, z); else look(); return; }
    if (o.state) return; const own = first('beside', this, p, o, dt); if (own) { follow(f, o, dt); const q = Math.hypot(own[0] - p.x, own[1] - p.z); if (q > 0.3) to(own[0], own[1], lost(p, o, this.open) ? POST.dash : q > 2 ? POST.run : 3.4); else if (!this.mon.size) look(); return; } const small = [...this.mon.values()].filter((m) => !KINDS[m.kind].boss && !KINDS[m.kind].part && T_(m.air) < T), l = f.line?.[0], boss = [...this.mon.values()].some((m) => KINDS[m.kind].boss);
    if (this.wave <= leads(this) && small.length) { let gap = l ? Math.hypot(l.x - p.x, l.z - p.z) : 9; if (!l) for (const m of small) gap = Math.min(gap, Math.hypot(m.x - p.x, m.z - p.z)); if (Math.hypot(o.x - p.x, o.z - p.z) > 9 || !clear(p.x, p.z, o.x, o.z, this.open)) { follow(f, o, dt); return void to(o.x, o.z); } return lap(p, o, dt, this.open, T < (f.ow || 0) ? 0 : gap, f.line?.length || 0, boss ? 4.7 : POST.far); }
    follow(f, o, dt); const g = post(p, o, T, this.open, [...this.mon.values()].map((m) => [m.x, m.z, KINDS[m.kind].boss ? 2.6 : KINDS[m.kind].part ? 1.2 : 0.8])); if (!g) return void (Math.hypot(o.x - p.x, o.z - p.z) > 3 ? to(o.x, o.z) : look()); const d = Math.hypot(g[0] - p.x, g[1] - p.z); if (d > 0.3) to(g[0], g[1], lost(p, o, this.open) ? POST.dash : d > 2 ? POST.run : 3.4); else if (!this.mon.size) look();
  }
  /** Does the friend leave the splats to you just now? As long as they go fast enough: whoever is slow gets more and more help. A boss is work for two. */
  lets(p) { if (this.wave > leads(this) || p.state) return false; if ([...this.mon.values()].some((m) => KINDS[m.kind].boss)) return false; return this.sent - this.left - this.mon.size >= (this.T - this.waveT - QUEUE.fun) * QUEUE.help; }
  /** For the country ranking: a finished short evening counts as a win, and so does holding out for five waves together (or seven, for those who start later). */
  outcome(i) { return this.duel ? null : this.saved || this.wave >= (this.late ? LATE.win : 5) ? 'win' : 'lose'; }
  /** What you nearly got to see: the next boss, and how many waves away. */
  ahead_() { const i = BOSS_WAVES.findIndex((w) => w >= this.wave); return i < 0 ? null : { boss: this.bosses[i], name: KINDS[this.bosses[i]].name, in: BOSS_WAVES[i] - this.wave }; }
  /** How it stands: what the card says. */
  sum() {
    const [a, b] = this.p; return { t: 'end', scores: [a.score, b.score], winner: this.duel ? (a.score === b.score ? -1 : a.score > b.score ? 0 : 1) : -2, wave: this.wave, saved: !!this.saved, ...(this.short ? { short: 1 } : {}), ...(this.late ? { late: 1 } : {}), ...(this.duel || this.saved ? {} : { next: this.ahead_() }), ...gather('over', this), stats: this.p.map((p) => ({ best: p.best, perfect: p.perfect, supers: p.saves, falls: p.falls })) };
  }
  /** Is the result settled already? */
  get banked() { return !!this.full && !!this.saved && !this.over; }
  /** Somebody has gone for good: may a robot take their place, and the night goes on? True: it does. */
  takes(i) { return this.live && !this.over && first('takes', this, i) === true; }
  end() {
    if (this.over) return; this.all(this.sum()); this.stop(); this.onEnd();
  }
}
void PERKS;
