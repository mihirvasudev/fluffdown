// The referee of Super fight. An attack takes time to arrive; what the other one is doing at that very moment decides what it does.
// Only move names come in. Cooldowns, energy, distance and damage are all worked out here, so nobody can claim a hit.
import { Match } from './match.js';
import { isPride } from './rivals.js';
/**
 * wind: ms until it lands. fast: the same while the other one reels, so combos stay snappy. rest: ms before you can do something else. gd: how much guard it eats. stun: ms the other one reels. push: metres it shoves. puff: how much breath it takes.
 * beat: what avoids it completely (duck, step, jump). best: what we tell beginners to do. reach: metres; from further away you dash in first, which takes longer. cue: a big one that has to be avoided. It is seen CUE ms ahead, by everybody and from everybody: people, keys, fingers and robots.
 * Every attack can be avoided with the head alone: down (duck) or aside (step, which is also leaning and swaying back). A jump is an extra for people with room, never the only way.
 */
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const CUE = 1200;
export const PUNCH = {
  jab: { name: 'Jab', wind: 540, fast: 270, rest: 110, dmg: 2.8, gd: 8, stun: 590, push: 0.1, puff: 15, reach: 2.5, beat: ['duck', 'step'], best: 'block' },
  cross: { name: 'Cross', wind: 590, fast: 295, rest: 170, dmg: 4.4, gd: 12, stun: 490, push: 0.2, puff: 17.5, reach: 2.5, beat: ['duck', 'step'], best: 'block' },
  hook: { name: 'Hook', wind: CUE, fast: 350, rest: 200, dmg: 12.5, gd: 18, stun: 750, push: 0.3, puff: 24, reach: 2.4, beat: ['duck'], best: 'duck', cue: true },
  knee: { name: 'Knee', wind: CUE, fast: 350, rest: 210, dmg: 12.5, gd: 26, stun: 740, push: 0.3, puff: 24, reach: 2.1, beat: ['step'], best: 'step', cue: true },
  kick: { name: 'Kick', wind: CUE, fast: 380, rest: 240, dmg: 13.5, gd: 20, stun: 700, push: 0.9, puff: 25, reach: 2.8, beat: ['jump', 'step'], best: 'jump', cue: true },
  upper: { name: 'Uppercut', wind: CUE + 40, fast: 420, rest: 300, dmg: 14.5, gd: 60, stun: 700, push: 0.2, puff: 27.5, reach: 2.2, beat: ['step'], best: 'step', launch: true, cue: true },
  high: { name: 'High kick', wind: CUE + 80, fast: 450, rest: 340, dmg: 17, gd: 38, stun: 700, push: 0.6, puff: 29, reach: 2.8, beat: ['duck'], best: 'duck', launch: true, cue: true },
  blast: { name: 'Blast', wind: CUE, fast: CUE, rest: 420, dmg: 17, gd: 44, stun: 900, push: 1.4, puff: 0, reach: 99, beat: ['duck', 'step', 'jump'], best: 'step', ki: 40, beam: true, cue: true },
  final: { name: 'Finisher', wind: 1950, fast: 1950, rest: 500, dmg: 36, gd: 55, stun: 1200, push: 2.4, puff: 0, reach: 99, beat: ['step'], best: 'step', ki: 100, beam: true, cue: true },
};
/** What to tell somebody to do about it. No legs in the picture, or on a chair: never a jump. */
export const answer = (m, legs = true) => (!legs && PUNCH[m].best === 'jump' ? 'step' : PUNCH[m].best);
export const DODGE = { duck: 480, step: 460, jump: 560 }, DODGE_REST = 680, PARRY = 280;
/**
 * WHAT PEOPLE DO, and which move it is. The input side sends { k: 'm' | 'dodge', m: one of the old names, as: what it really looked like }, so that an older referee understands it too; a name from this list as m works as well.
 * One arm, sitting, or only a head: every line has a way. super: the biggest special there is energy for. any: a clear hit nobody could name, the referee picks what fits the moment.
 */
export const LIKE = {
  m: { punch: 'jab', straight: 'jab', poke: 'jab', tap: 'jab', push: 'cross', shove: 'cross', throw: 'cross', slap: 'hook', swing: 'hook', backhand: 'hook', hammer: 'hook', chop: 'hook', windmill: 'hook', lift: 'upper', stomp: 'kick', palms: 'blast', palm: 'blast', slam: 'final', super: 'super', any: 'any' },
  dodge: { lean: 'step', back: 'step', sway: 'step', side: 'step', roll: 'step', dip: 'duck', bow: 'duck', squat: 'duck', sink: 'duck', hop: 'jump', stretch: 'jump' },
  hide: ['turn', 'flinch', 'cover', 'cross', 'fists', 'palm', 'shrug'], // sent as a dodge these are a guard that lets go by itself
};
/** One sentence at the bottom of the screen, and a warning that lies over it. Whatever a warning would cover before anybody can have read it (READ ms) waits, and comes back after it, if that is within WAIT ms. */
export class Tips {
  constructor() { this.off(); }
  off() { this.on = this.back = null; }
  /** May it be said now? soon: when the next warning shows (ms), or 0. If not, it is kept for later. */
  say(tip, now, soon) { if (soon && soon - now < Tips.READ) { this.back = { ...tip, by: now + Tips.WAIT }; this.on = null; return false; } this.on = { ...tip, now }; this.back = null; return true; }
  /** A warning has just appeared: was the sentence there long enough? Then it is done with. */
  cover(now) { const o = this.on; this.on = null; if (!o || now - o.now >= Tips.READ) return false; this.back = { ...o, by: now + Tips.WAIT }; return true; }
  /** No warning any more: what is still to be said, once. */
  next(now) { const b = this.back; this.back = null; return b && now < b.by ? b : null; }
}
Tips.READ = 700; Tips.WAIT = 4000;
/** What the screen has already taught: a lesson is worth saying twice in a match, never more. */
export class Told { constructor(most = 2) { this.most = most; this.n = {}; } may(k) { return (this.n[k] || 0) < this.most; } did(k) { this.n[k] = (this.n[k] || 0) + 1; } }
/** SWAY: a step or a dip called 'sway' this soon (ms) after an own punch was only the body going along with it: SWUNG gets through. EARLY: a defence made this long before the cue still counts. KEEP: a move made while you cannot move waits this long. HIDE: how long turning away covers you. TIRED, FIT: out of breath below the first, over it again above the second. GULP: rest your arms this long and breath comes back three times as fast; long enough that quick fingers gain no more from it than arms do. SOFT: what gets through a defence that does not match. SMALL, STEADY: what is left of a punch without breath, when waving and in a calm rhythm: people who box evenly for a long time are not waving. */
export const SWAY = 700, SWUNG = 0.75, EARLY = 500, KEEP = 700, HIDE = 900, BREATH = 100, TIRED = 12, FIT = 40, REGEN = 26, GULP = 500, SOFT = 0.45, SMALL = 0.39, STEADY = 0.62;
/** SECOND WIND: nobody stays out of breath for longer than this (ms), whatever they do. It is a small breath, good for one or two real punches and never for a big finish: a short pause brings back much more. More than this pays for swinging without a pause and without looking. */
export const WIND = 4000, WIND_AIR = 30;
/** SEE: nobody can see a cue, understand it and move in less time than this, so a dodge before that was luck: it saves you, and that is all. FIDGET, CALM: this many dodges at nothing, one forgotten every CALM ms, and it is no longer an answer but a habit: it only softens the blow (LUCK gets through). */
export const SEE = 250, FIDGET = 1.2, CALM = 14000, LUCK = 0.45;
/**
 * COMEBACK: whoever has less left hits harder, REACH times the part of a whole life they are behind, never more than MOST on top; waving with tired arms gets nothing of it. The game used to run away from whoever was a little slower, and with a camera one move in ten is lost or late.
 * HEAD: a plain punch counts from the moment it was made, up to this many ms, so an arm in front of a camera is as quick as a finger on a key. LEAST: it still takes this long. Big ones never come sooner, or their cue would be shorter. A page that lies about its delay gains this much and no more.
 */
export const COMEBACK = { reach: 4, most: 0.6 }, HEAD = 150, LEAST = 300, ROW = 1.44;
/** The end of a round: over the last HEAT ms everything hurts more and more, up to HOT times as much, and energy comes faster. Breath does not, or waving would pay in the end. */
export const HEAT = 20000, HOT = 2.2;
/**
 * BOXING IN RHYTHM: left, right, left, right, about as fast as people really do it. Each one links to the one before, comes quicker and hits harder, and number END is a big finish all by itself; a hook or an uppercut after two or more is that finish too.
 * LOW, HIGH: ms between two punches. Faster is waving. FURY: what a punch thrown while flying, lying down or during a scene adds to the next one that lands, three times at most. SHOOK: a straight one that lands while they wind up something big takes this much of its power, twice; the third one, or the big finish, stops it. FRESH: the first one after a pause this long hits harder; hiding is no pause.
 */
export const RHYTHM = { low: 320, high: 900, gone: 1400, end: 5, grow: 0.11 }, FURY = 0.25, SHOOK = 0.25, FRESH_MS = 1500, FRESH_X = 1.4;
export const FINISH = { name: 'Big finish', wind: 420, fast: 420, rest: 420, dmg: 11, gd: 45, stun: 900, push: 0.8, puff: 7.5, reach: 2.8, beat: ['duck', 'step'], best: 'block', fin: true };
/** Counts the punches in a row. The page and the referee use the same one. One hand alone gets there too, half as fast; a punch the camera missed does not break the row. */
export class Rhythm {
  constructor() { this.off(); }
  off() { this.n = 0; this.at = -1e9; this.side = 0; this.gap = 0; this.wild = 0; }
  hit(side, at) {
    const d = at - this.at, R = RHYTHM, even = !this.gap || Math.abs(d - this.gap) < this.gap * 0.45 + 60; if (d < 0) return this.count; this.wild = d < R.low ? Math.min(1, this.wild + 0.34) : this.wild * 0.5;
    if (d < R.low) this.n = Math.max(0, this.n - 2); else if (d <= R.high) { this.n = this.n < 1 ? 1 : !even ? this.n : side !== this.side ? this.n + 1 : d > 420 ? this.n + 0.5 : this.n; this.gap = d; } else if (!(d <= R.gone && this.n >= 2)) { this.n = 1; this.gap = 0; }
    this.at = at; this.side = side; return this.count;
  }
  get count() { return Math.min(RHYTHM.end, Math.floor(this.n)); }
  /** The speed of somebody who boxes, not of somebody who waves. One hand can do it too. */
  get calm() { return this.gap > 450 && this.wild < 0.1; }
  /** Quick enough to be ready for the next one, whatever their own speed is. */
  get wind() { return cl(this.gap - 130, 230, 400); }
}
/**
 * THE SHIELD. Fists up against one attack always helps fully, and it is whole again a moment after the hands come down. Only staying behind it wears it out: it shrinks, every blow cracks it, and in the end it bursts.
 * hide: covering up this long (ms) is hiding, and quick punches in between do not end it. shrink: lost every quarter of a second from then on, down to low. crack: what any proper blow takes at least. rest, mend: hands down this long, and it grows back this much every quarter of a second. most: hiding is forgotten as slowly as it came, so covering, one punch, covering again is still hiding; but nobody is called a hider for longer than this (ms). burst: what bursting hurts at least.
 * Against somebody who hides, hitting the shield costs less breath (air comes back), their light pokes do not stop a big attack, and a straight punch takes twice as much power out of a big one of theirs.
 */
export const SHIELD = { hide: 1200, shrink: 4, low: 20, crack: 10, rest: 400, mend: 12, most: 2400, burst: 4, air: 8 };
/** ROOM: how much more (ms) than half of what the server itself measured there and back a page may claim for its line. Its clock is set by the middle of a ping, so an honest claim is that half, however uneven the line is. */
export const ROOM = 30;
export const HP = 150, KI = 100, ROUND_MS = 55000, ROUNDS = 2, EDGE = 4.6, CLOSE = 2, CLASH_MS = 2300, PUMP_GAP = 290, CHARGE = 27, LOW = 45;
/**
 * HE LEAVES HIMSELF OPEN. A rival with pride (0 to 5, see rivals.js) fights well enough, but his flaw gets the better of him, and ANY hit while it does, the smallest too, throws him right through the scenery. Everybody in the ring hears of it when it begins ('open'), so the page can show it with his whole body.
 * lure: at the first bell, and whenever nobody has hit him for `bored` ms, he offers himself for so long (ms). If nobody comes he trips over himself, and that costs him `trip`. enjoy: how likely a good hit of his own delights him so much that he forgets you, and for how long once you are on your feet again. own: how likely he drops his giant thing on his own head when he is well ahead.
 * wait: ms after the first bell in which he only shows off. nerve: how brave he is at least. sharp: how much of the pause between two of his moves is left. hurt: what the scenery adds to the blow.
 * Tried with the real referee and a hundred invented players of every kind, from a tap every three seconds to really good ones: 97 to 100 of them win their first match (all of those who do nothing at all, because he throws himself about), from the fourth on they win 63 to 77 out of a hundred, and nobody ever lost three in a row. He is on his back 0.7 to 3.2 s after the first bell and never later than 4. His first hit on a newcomer comes after 14 s, one time in twenty before 9.
 */
export const VAIN = [
  { lure: 2700, bored: 4000, trip: 13, enjoy: [0.95, 1500], own: 0.6, wait: 7700, nerve: 0, sharp: 1, hurt: 18, plain: true },
  { lure: 2200, bored: 4800, trip: 10, enjoy: [0.65, 1200], own: 0.5, wait: 5000, nerve: 0.35, sharp: 0.9, hurt: 15 },
  { lure: 1700, bored: 6500, trip: 8, enjoy: [0.38, 1000], own: 0.35, wait: 3500, nerve: 0.65, sharp: 0.78, hurt: 12 },
  { lure: 1200, bored: 10000, trip: 6, enjoy: [0.16, 800], own: 0.2, wait: 2400, nerve: 0.9, sharp: 0.62, hurt: 9 },
  { lure: 900, bored: 14000, trip: 5, enjoy: [0.08, 650], own: 0.12, wait: 2000, nerve: 1, sharp: 0.5, hurt: 8 },
  { lure: 700, bored: 20000, trip: 5, enjoy: [0.04, 500], own: 0.08, wait: 1800, nerve: 1, sharp: 0.4, hurt: 8 },
];
/** AWAY: nobody has touched anything for this long (ms): he stops fighting and gives a show of his own, one number after the other with PAUSE between them. FLIGHT: a rival who is thrown is out of the fight for this long, so that everybody sees all of it, and STUCK the person he throws. SPRAWL: how long he lies there after tripping, or under his own giant thing. */
/** plain: these he leaves out and does the other one instead, so that for a beginner one button, a step aside, is the answer to everything. */
export const PLAIN = { hook: 'knee', high: 'upper' };
export const AWAY = 4000, PAUSE = 1300, FLIGHT = 2350, STUCK = 1900, SPRAWL = 1900, AHEAD = 25;
/** WHAT GOES UP COMES DOWN: a giant thing that hits nobody falls out of the sky again so many ms later: on a rival, whoever threw it, and otherwise on whoever threw it. Only a rival is hurt by it: between two people it is a picture and nothing else. */
export const FALL = { later: 1000, dmg: 22, ms: 1900 };
/** The same two scenes are dull the fourth time: a clash (the way there, then the pushing) and the angry scene are as long as ever once in a match, and then shorter (ms). A page goes by what the message says. Against a person whose page is older than that they stay as they were. */
export const SHORTER = { clash: [[900, CLASH_MS], [500, 1200], [500, 700]], power: [2100, 1200, 700] };
/** Against a rival all moves cost so much of the breath they cost between two people. */
export const EASY = 0.5;
/** So many ways there are for a round to end with a K.O. (ENDS in src/fightgags.js). None comes twice before all have been seen. */
export const ENDINGS = 3;
/** Everybody's special belongs to one of these. The side effects are small, so no look is stronger than another. */
export const STYLES = [
  { id: 'toast', name: 'Toast', blast: 'Hot Crumb Cannon', final: 'Breakfast of Doom', col: ['#ff5a1f', '#ffc91f', '#fff3b0'], word: 'Burning!' },
  { id: 'bath', name: 'Bath', blast: 'Bubble Bath Blaster', final: 'Rubber Duck Tsunami', col: ['#1f9bff', '#7fe3ff', '#ffffff'], word: 'Soaked!' },
  { id: 'zap', name: 'Zap', blast: 'Static Sock Shock', final: 'Angry Cloud Nine', col: ['#ffd60a', '#fff9b0', '#ffffff'], word: 'Zapped!' },
  { id: 'salad', name: 'Salad', blast: 'Broccoli Bazooka', final: 'Salad of Destiny', col: ['#3fc24a', '#c9ff5e', '#fbffe0'], word: 'Yum!' },
  { id: 'lolly', name: 'Lolly', blast: 'Brain Freeze Beam', final: 'The Last Lolly', col: ['#37d8e8', '#ff8fd0', '#ffffff'], word: 'Brrr!' },
  { id: 'star', name: 'Star', blast: 'Glitter Sneeze', final: 'Bedtime for Planets', col: ['#a05aff', '#ff6ad5', '#fff1b0'], word: 'Dazzled!' },
];
/** Which one is yours: worked out from how you look, the same on every screen. */
export const styleOf = (l) => ((l?.species || 0) * 5 + (l?.c2 || 0) * 3 + (l?.hat || 0) + (l?.top || 0) * 2) % STYLES.length;
/** How long until it lands. The page uses the same sum, so your own move starts on your screen at once and still arrives on time. Nothing makes a big one arrive sooner than its cue allows. */
export function windOf(m, { gap = CLOSE, open = false, power = false, cold = false } = {}) { const k = PUNCH[m], quick = open && !k.beam; let t = (quick ? k.fast : k.wind) * (power && (quick || !k.cue) ? 0.88 : 1) * (cold ? 1.25 : 1); if (gap > k.reach) t += Math.min(380, (gap - k.reach) * 170); return Math.round(t); }
const FRESH = { hp: HP, g: 100, free: 0, guard: false, charging: false, guardAt: -1e9, guardOff: -1e9, cover: -1e9, hid: 0, let: -1e9, dodge: null, dodged: -1e9, sweet: 0, sharp: 1, breath: BREATH, puffed: false, puffAt: 0, brace: -1e9, wrig: 0, wrigT: -1e9, swung: -1e9, early: null, hide: null, tried: null, idle: 0, idleT: 0, same: 0, stun: 0, air: 0, safe: 0, juggle: 0, combo: 0, act: null, late: null, next: null, power: false, burn: 0, cold: 0, hot: 0, fury: 0, furyT: -1e9, paid: null, open: null, row: 0, trips: 0 };

const FLOW = ['jab', 'cross', 'hook', 'upper'];
export class Bout extends Match {
  /** delay(i): how long the line to seat i takes there and back, in ms, measured by the server, or null while nobody knows. Without it a page's own word counts, within the old limits. */
  constructor(o) { super(o); this.rand = o.rand || Math.random; this.delay = o.delay || (() => null); this.round = 0; this.fight = false; this.gen = 0; this.told = { clash: 0, power: 0 }; this.p.forEach((p, i) => Object.assign(p, FRESH, { i, rh: new Rhythm(), ki: 25, style: 0, lag: 0, net: 0, wild: 0, x: i ? 1.1 : -1.1 })); }
  /** pride: 0 to 5 for a rival with a flaw. Without it he is the robot from before there were rivals, move for move. */
  bot(i, pride = null) { const p = this.p[i]; p.bot = true; p.style = Math.floor(this.rand() * STYLES.length); if (isPride(pride)) p.pride = pride; this.ready[i] = true; }
  /** His line in VAIN, if he is a rival with a flaw. */
  vain(p) { const n = p.pride ?? this.pride; return p.bot && isPride(n) ? VAIN[n] : null; }
  /** Every message carries where things stand, so a screen that missed something is right again at once. a: when the last thing they have begun will land, 0 for nothing: a warning on the screen lives exactly as long as this. */
  ev(m) { const P = this.p, r = (v) => Math.round(v * 10) / 10; this.all({ t: 'ev', ...m, s: { hp: P.map((p) => r(p.hp)), ki: P.map((p) => r(p.ki)), g: P.map((p) => r(p.g)), b: P.map((p) => Math.round(p.breath)), x: P.map((p) => Math.round(p.x * 100) / 100), a: P.map((p) => Math.round(Math.max(0, ...[p.late, p.act].map((a) => (a && !a.off && !a.done ? a.hit : 0))))) } }); }
  get gap() { return this.p[1].x - this.p[0].x; }
  /** The same two again (a short lead, see match.js): no introductions, and the bell rings when the others would only just be coming in. go: when that is. A vain robot cannot wait to show off either: there the introduction of the first round is short. */
  start() { if (this.started) return; this.started = true; const lead = this.lead ?? 3800, fast = lead < 3000, ms = this.intro = fast || this.p.some((p) => this.vain(p)) ? 1200 : 2600, go = lead + (fast ? 0 : ms); this.t0 = this.now() + lead; this.all({ t: 'start', at: this.t0, go: this.now() + go }); this.after(go - ms, () => this.bell()); }
  bell() {
    const ms = this.round ? 2600 : this.intro ?? 2600; this.round++; const g = ++this.gen; for (const p of this.p) { Object.assign(p, FRESH, { ki: Math.max(25, p.ki * 0.5), x: p.i ? 1.6 : -1.6 }); p.rh.off(); } this.clash = null;
    this.ev({ k: 'round', n: this.round, wins: this.p.map((p) => p.score), last: this.p.every((p) => p.score === ROUNDS - 1) ? 1 : 0, ms });
    this.after(ms, () => { if (g !== this.gen) return; this.fight = true; this.hot = false; this.till = this.now() + ROUND_MS; this.began = this.now(); this.first ??= this.began; this.ev({ k: 'go', ms: ROUND_MS }); this.tick(g); for (const p of this.p) if (p.bot) { p.calm = this.now(); this.spar(p, g); if (this.round === 1 && this.vain(p)) this.lure(p); } this.recall(); });
  }
  /** Breath is what makes timing beat waving: every attack takes some, and it comes back in the pauses between them. A pause also fills the energy a little, without any sign to make. */
  rest(p, now) {
    if (p.act || p.next) return; const down = now < p.stun || now < p.air; if (!down && now < p.free) return; p.breath = Math.min(BREATH, p.breath + REGEN / 4 * (!down && now > p.swung + GULP ? 3 : 1) * (p.charging ? 1.4 : down || p.guard ? 0.5 : 1)); if (!down && !p.charging && now > p.free + 600) p.ki = Math.min(KI, p.ki + this.heat);
    if (p.puffed && p.breath >= FIT) { p.puffed = false; this.ev({ k: 'tired', who: p.i, on: 0 }); }
  }
  /** Out of breath for long enough: a second wind, also in the middle of punching, so nobody is stuck with weak punches. */
  second(p, now) { if (!p.puffed || now - p.puffAt < WIND) return; p.breath = Math.max(p.breath, WIND_AIR); p.puffed = false; p.rh.n = 0; /* a new row, or the next punch would be a big finish for nothing */ this.ev({ k: 'tired', who: p.i, on: 0, wind: 1 }); }
  /** The shield shrinks while somebody hides behind it, and grows back when the hands are down. */
  shield(p, now) { if (p.guard) { p.cover = now; p.hid = Math.min(SHIELD.most, p.hid + 250); if (p.hid > SHIELD.hide && p.g > SHIELD.low) p.g = Math.max(SHIELD.low, p.g - SHIELD.shrink); } else if (now > Math.max(p.gHit || 0, p.cover) + SHIELD.rest) { p.hid = Math.max(0, p.hid - 250); p.g = Math.min(100, p.g + SHIELD.mend); } }
  hides(p) { return p.hid > SHIELD.hide; }
  spend(p, n) { if (this.vain(this.p[1 - p.i])) n *= EASY; p.breath = Math.max(0, p.breath - n); if (!p.puffed && p.breath < TIRED) { p.puffed = true; p.puffAt = this.now(); this.ev({ k: 'tired', who: p.i, on: 1 }); } }
  /** Four times a second: charging, guard growing back, burning, breath, the clock. */
  tick(g) {
    this.after(250, () => {
      if (g !== this.gen) return; const now = this.now(); if (this.fight) {
        for (const p of this.p) { this.shield(p, now); if (p.charging && now >= p.stun) { p.ki = Math.min(KI, p.ki + CHARGE / 4 * this.heat); } this.rest(p, now); this.second(p, now); if (p.burn > 0 && p.hp > 1) { p.burn--; p.hp = Math.max(1, p.hp - 0.5); } if (p.bot) this.strut(p, now); }
        if (now >= this.till) return this.count(); if (!this.hot && this.heat > 1) { this.hot = true; this.ev({ k: 'hot', ms: Math.round(this.till - now) }); } if (this.p.some((p) => p.charging || p.burn || p.breath < BREATH || p.g < 100) && (this.n4 = (this.n4 || 0) + 1) % 2) this.ev({ k: 'st' });
      } this.tick(g);
    });
  }
  /** Time is up: whoever has more left takes the round. */
  count() { const [a, b] = this.p; this.won(a.hp === b.hp ? (this.rand() < 0.5 ? 0 : 1) : a.hp > b.hp ? 0 : 1, { time: 1 }); }
  /** Harder and harder towards the bell, for both. */
  get heat() { return this.fight ? 1 + (HOT - 1) * cl((this.now() - this.till + HEAT) / HEAT, 0, 1) : 1; }
  won(w, how = {}) { this.fight = false; this.clash = null; this.gen++; this.p[w].score++; if (!how.time) how.end = (this.pile = this.pile?.length ? this.pile : Array.from({ length: ENDINGS }, (_, i) => i).sort(() => Math.random() - 0.5)).pop(); /* dealt like cards, so that both see the same */ const done = this.p[w].score >= ROUNDS; this.ev({ k: 'won', who: w, wins: this.p.map((p) => p.score), done: done ? 1 : 0, ...how }); this.after(done ? 4600 : 4000, () => (done ? this.end() : this.bell())); }
  /** Everything stops for something dramatic, and the clock waits too. */
  pause(ms, then) { const g = this.gen; this.fight = false; this.till += ms; for (const p of this.p) Object.assign(p, { act: this.halt(p), next: null, dodge: null, open: null, charging: false, stun: 0, air: 0, juggle: 0, combo: 0, free: 0, early: null }); this.after(ms, () => { if (g !== this.gen) return; this.fight = true; then?.(); this.recall(); }); }
  /** Whatever they had on its way is off, except what had already arrived by then (hit) and only waits for news from a slow line. */
  halt(p, hit = -1e9) { for (const a of [p.late, p.act]) if (a && a.hit > hit) a.off = true; return (p.act = null); }
  /** When did they really do it? Their message took a while to get here, and their camera before that; up to a quarter of a second is forgiven, once we know they are that slow. net: the quickest of it, which is the line alone. Where the server has measured the line itself, nobody can claim a much longer one. */
  when(p, e, now) { if (!Number.isFinite(e.at)) return now; const ms = this.delay(p.i), most = Number.isFinite(ms) && ms >= 0 ? ms / 2 + ROOM : 200, age = Number.isFinite(e.age) ? cl(e.age, 0, 250) : 0, d = Math.min(cl(now - e.at, 0, 250), age + most), line = cl(d - age, 0, 200); p.net = p.met ? Math.min(line, p.net + 3) : line; p.lag = p.met ? p.lag + (d - p.lag) * 0.2 : d; p.met = true; return now - Math.min(d, p.lag + 60); }
  /** Only for the one who did it: why the move is not here (yet). dizzy, busy, wait: it is remembered for ms, or too long to remember. ki, tired: a small one was done instead. watch: dodging all the time only softens a blow, looking first avoids it. Nobody is left wondering, and nobody can fill the line with it. */
  tell(p, m, why, ms = 0, x = {}) { const now = this.now(); if (p.bot || (why === p.why && now - p.told < 400)) return; p.why = why; p.told = now; this.send(p.i, { t: 'ev', k: 'hold', m, why, ms: Math.round(ms), ...x }); }
  no(p, m, why) { this.send(p.i, { t: 'ev', k: 'no', m, why }); }
  /** A move for later: the newest wins, and one that is too old is forgotten. */
  keepFor(p, m, side, ms, born = this.now()) { const g = this.gen, nx = p.next = { m, side }; this.after(ms, () => { if (g !== this.gen || !this.fight || p.next !== nx) return; p.next = null; if (this.now() - born < KEEP + 300) this.strike(p, m, side, born); }); }
  /** The bell rings or the scene is over: whatever was done just before it happens now. */
  recall() { const now = this.now(); for (const p of this.p) { const e = p.early; p.early = null; if (e && now - e.t < EARLY) this.strike(p, e.m, e.side); } }
  /** Any movement while you reel or fly gets you back on your feet a little sooner, three times at most. */
  wriggle(p, now) { if (now - p.wrigT < 120 || p.wrig >= 3 || (now >= p.stun && now >= p.air)) return; const fly = now < p.air, ms = fly ? 130 : 90; p.wrigT = now; p.wrig++; if (fly) p.air = Math.max(now, p.air - ms); p.stun = Math.max(now, p.air, p.stun - ms); this.settle(p, now, true); this.ev({ k: 'free', who: p.i, stun: Math.round(Math.max(p.stun, p.air) - now), ...(fly && { fly: 1 }) }); }
  /** A punch that cannot happen now, because you fly, lie down or a scene is on: it is saved, and the next one that lands pays it back. Waving saves nothing extra. */
  save(p, now) { if (p.puffed || now - p.furyT < 280 || p.fury >= 3) return p.fury; p.furyT = now; return ++p.fury; }
  /** Is something on its way to them? */
  threat(p, at) { const a = this.p[1 - p.i].act; return !!a && a.hit > at; }

  event(i, e) {
    if (!e || this.over || typeof e !== 'object') return; const p = this.p[i], o = this.p[1 - i], now = this.now();
    if (e.k === 'style') { const ok = (v) => Number.isInteger(v) && v >= 0 && v < STYLES.length; if (!this.started && ok(e.me)) { p.style = e.me; p.new = e.v >= 2; /* this page goes by the lengths we say (SHORTER) */ if (o.bot && ok(e.foe)) o.style = e.foe; } return; }
    p.did = now; if (p.open) return; /* a rival who is showing off has forgotten what he was about to do */ if (e.k === 'pump') return this.pump(p, now); let m = typeof e.m === 'string' ? e.m : '', as = typeof e.as === 'string' ? e.as : ''; const of = (t, n) => (Object.hasOwn(LIKE[t], n) ? LIKE[t][n] : '');
    if (e.k === 'dodge' && LIKE.hide.includes(m)) return this.guard(p, true, e, now, HIDE);
    if (e.k === 'guard') return this.guard(p, e.on === true, e, now, Number.isFinite(e.ms) ? cl(e.ms, 200, 2000) : 0);
    if (e.k === 'free') { if (this.fight) this.wriggle(p, now); return; }
    if (e.k === 'm') { if (!Object.hasOwn(PUNCH, m)) m = of('m', m); if (!m) return; if (this.clash) return this.pump(p, now); const side = e.side === -1 ? -1 : 1; if (!this.fight) { if (this.started && this.round) { p.early = { m, side, t: now }; this.tell(p, m, 'wait', 0, { saved: this.save(p, now) }); } return; } const at = this.when(p, e, now); if (!PUNCH[m]?.ki && m !== 'super') p.rh.hit(side, at); return this.strike(p, m, side, undefined, at); } // hitting while the beams push is pushing
    if (!this.fight) return;
    if (e.k === 'charge') { const on = e.on === true; if (on === p.charging || (on && (now < p.free - 80 || now < p.stun || now < p.air))) return; p.charging = on; if (on) p.guard = false; return this.ev({ k: 'charge', who: i, on: on ? 1 : 0 }); }
    if (e.k === 'dodge') { if (!Object.hasOwn(DODGE, m)) { as ||= m; m = of('dodge', m); } if (m) this.dodge(p, m, as === 'sway' || of('dodge', as) === m ? as : '', e, now); }
  }
  /** Fists, one fist, arms crossed, an open palm, turning away: all the same. One that lets go by itself stays up until what is already on its way has landed. A held one is remembered through a pause and through being dizzy, so nobody has to let go and grab it again. for_: lets go by itself. */
  guard(p, on, e, now, for_ = 0) {
    if (on && for_) { const h = p.hide = {}, off = () => { if (p.hide !== h || !p.guard) return; const a = this.p[1 - p.i].act; if (a && !h.more) { h.more = true; return this.after(Math.max(0, a.hit - this.now()) + p.lag + 60, off); } this.guard(p, false, {}, this.now()); }; this.after(for_, off); } else p.hide = null; if (on === p.guard) return; const at = this.when(p, e, now); if (on && now < p.stun) { this.wriggle(p, now); p.brace = now; } p.guard = on;
    if (on) { p.parry = e.fresh === true && !for_ && at - p.guardOff > 420 && at >= p.stun; p.guardAt = at; p.charging = false; } else { p.guardOff = p.let = at; p.cover = now; } this.ev({ k: 'guard', who: p.i, on: on ? 1 : 0 });
  }
  /**
   * Getting out of the way. It is kept and asked for when something arrives (see defence), so it may come long before the hit, even a little before the attack.
   * In the middle of your own attack it calls that off, if something is really coming: the last thing you wanted is what happens. With nothing coming your attack goes on, because throwing a punch moves the head as well.
   */
  dodge(p, m, as, e, now) {
    const at = this.when(p, e, now); if (as === 'sway' && at - p.rh.at < SWAY) { const d = p.dodge, a = this.p[1 - p.i].act; if (now < p.stun || now < p.air) p.brace = now; else if (a && !(d && !d.used && d.at >= a.at - EARLY)) p.dodge = { m, as, at, from: at, low: true }; return; } /* the body swung along with an own punch: it takes no breath, stops nothing and softens a blow. A dodge that was meant stays */ if (at - p.dodged < 120) return; const down = now < p.stun || now < p.air; if (down) { this.wriggle(p, now); p.brace = now; } let low = p.puffed; const a = p.act; p.dodged = at;
    if (a && !down) { if (!this.threat(p, at) || a.hit - at < 200) { p.dodge = { m, as, at, from: at, low: true }; return this.tell(p, m, 'busy'); } this.halt(p); p.free = now; if (a.k.ki) p.ki = Math.min(KI, p.ki + a.k.ki - 10); }
    const from = Math.max(at, p.stun, p.air); if (from - at > EARLY) low = true; p.dodge = { m, as, at, from, low }; p.charging = false; p.next = null; if (low && p.puffed) this.tell(p, m, 'tired'); p.idle = this.idle(p, now); p.idleT = now; const q = this.p[1 - p.i].tried; if (!down && !this.threat(p, at) && !(q && !q.done && at < q.hit)) { /* nothing was coming, and nothing had been: an attack that was broken off counts as something */ p.idle = Math.min(3, p.idle + 1); p.dodge.idle = true; } this.spend(p, 6 + Math.floor(p.idle) * 5); /* an answer to something is cheap, jumping about at nothing is tiring */ if (!down) p.free = Math.max(p.free, at + DODGE[m] - 60); if (now >= p.air) this.ev({ k: 'dodge', who: p.i, m, side: e.side === -1 ? -1 : 1, ...(as && { as }) });
  }
  /** How many dodges at nothing somebody has made lately. */
  idle(p, now) { return Math.max(0, p.idle - (now - p.idleT) / CALM); }
  /** What the one who is being hit has done about it. full: 'duck', 'step', 'jump' or 'block' does all it can. soft: it helps, but it was another move, too early, too late, or made while busy, dizzy or out of breath. */
  defence(o, a, now) {
    const { hit, k } = a, d = o.dodge, free = hit >= o.stun && hit >= o.air, mine = d && !d.used && d.at >= a.at - EARLY; if (mine) d.used = true; if (mine && d.idle) { d.idle = false; o.idle = Math.max(0, o.idle - 0.25); }
    if (mine && free && !d.low && d.from <= hit && k.beat.includes(d.m)) { const read = d.at >= a.at + SEE, habit = this.idle(o, now) >= FIDGET; if (habit) { this.tell(o, d.m, 'watch'); return { soft: d.as || d.m, luck: true }; } return { full: d.m, as: d.as, read, clean: read && hit - d.at <= DODGE[d.m] }; }
    const up = o.guard ? o.guardAt <= hit : hit - o.let <= 250, was = o.guard || hit - o.let <= EARLY; if (up && free && !o.act && now >= o.free - 80 || (up && free && d && o.free <= d.at + DODGE[d.m])) return { full: 'block', perfect: o.guard && o.parry && hit - o.guardAt <= PARRY };
    if (!free) return { brace: was || mine || now - o.brace < EARLY }; const swung = mine && d.as === 'sway' && !was; return { soft: swung ? '' : was && mine && d.as === 'sway' ? 'block' : mine ? d.as || d.m : was ? 'block' : '', swung }; // a body that only went along with a punch takes a little off the blow, and that is all: it still stops you, or waving would be the best defence there is
  }
  /** Which move fits: for a clear hit that nobody could name, and for a special without the energy. */
  fits(p, o, m, now) { if (m === 'super' || m === 'final') return p.ki >= KI ? 'final' : 'blast'; if (m !== 'any') return m; return now < o.air ? 'hook' : now < o.stun ? (p.last === 'cross' ? 'hook' : 'cross') : p.last === 'jab' ? 'cross' : 'jab'; }
  strike(p, m, side, born, at = this.now()) {
    const o = this.p[1 - p.i], now = this.now(), g = this.gen; const stuck = Math.max(p.stun, p.air) - now; if (stuck > 0) { const saved = stuck > 300 ? this.save(p, now) : p.fury; this.wriggle(p, now); const left = Math.max(p.stun, p.air) - now; if (left > KEEP) { this.tell(p, m, 'dizzy', 0, { saved }); return this.no(p, m, 'dizzy'); } this.tell(p, m, 'dizzy', left, { saved }); return this.keepFor(p, m, side, left + 5, born); }
    if (now < p.free - 80) { const left = p.free - now; if (left > KEEP) return this.tell(p, m, 'busy'); this.tell(p, m, 'busy', left); return this.keepFor(p, m, side, left, born); } // a little early is fine: it waits its turn
    m = this.fits(p, o, m, now); let small = 0; if (PUNCH[m].ki && p.ki < PUNCH[m].ki) { this.tell(p, m, 'ki', PUNCH[m].ki - p.ki); m = 'cross'; small = 2; /* not enough energy: a puff of air */ } const R = p.rh, n = !p.puffed && !small && now - R.at < 800 ? R.count : 0, row = n > 1 && FLOW.includes(m), fin = row && (n >= RHYTHM.end || (n > 2 && (m === 'hook' || m === 'upper'))); if (fin) { m = 'hook'; R.n = 0; } else if (row && (m === 'hook' || m === 'upper')) m = 'cross'; const k = fin ? FINISH : PUNCH[m]; if (p.puffed && !k.ki) { small ||= 1; this.tell(p, m, 'tired'); }
    const open = at < o.stun || at < o.air, dash = this.gap > k.reach && !k.beam, quick = open && !k.beam, W = row ? this.flow(p, k, now) : windOf(m, { gap: this.gap, open, power: p.power, cold: now < p.cold }), T = quick ? Math.max(150, Math.round(W - (now - at))) : k.cue || k.beam ? W + Math.round(Math.max(p.net, o.net)) : Math.round(Math.max(Math.min(W, LEAST), W - Math.min(HEAD, now - at))); // a follow-up goes by when it was made, so a camera can do combos like a key can. A big one never comes sooner: their line needs a while to show it to them: that time comes on top, so everybody SEES a big one equally early
    p.wild += ((small === 1 ? 1 : 0) - p.wild) * 0.12; if (k.ki) { p.ki -= k.ki; p.supers++; } else this.spend(p, (row ? k.puff * ROW : open ? k.puff * 0.7 : k.puff) * (1 + 0.8 * R.wild)); if (dash) p.x = o.x + (p.i ? 1 : -1) * CLOSE; if (p.guard) p.cover = now; p.guard = false; p.guardOff = now; p.charging = false; p.next = null; p.free = now + T + (row && !fin ? 40 : k.rest); if (p.act) p.late = p.act; /* it has arrived, only the news is slow: it still counts */ const a = p.act = p.tried = { m, k, side, at: now, hit: now + T, small, big: k.cue && !quick, n: row ? n : 0, fin, shook: 0, fresh: !small && !open && !k.beam && now - Math.max(p.swung, p.cover) > FRESH_MS }; p.swung = now + T;
    if (k.beam && o.act?.k.beam && o.act.hit > now + 80) return this.lock(p, o, m); // two beams in the air: they meet
    this.ev({ k: 'm', who: p.i, m, side, at: now, T, dash: dash ? 1 : 0, open: open ? 1 : 0, ...(small && { small }), ...(row && { beat: n }), ...(fin && { fin: 1, best: k.best }) }); this.after(T + (quick ? Math.max(p.lag, o.lag) : o.lag), () => { /* a big one waits for news from their line; in a combo both wait equally long, or the quicker line would have the tighter combos */ const live = () => g === this.gen && this.fight && !a.off && !a.done; if (!live()) return; for (const b of [o.late, o.act]) if (b && !b.off && !b.done && b.hit < a.hit) { if (o.act === b) o.act = null; this.land(o, p, b); if (!live()) return; } /* theirs arrived first, only the news of it is on a slow line: in the right order, please */ if (p.act === a) p.act = null; this.land(p, o, a); });
  }
  /** A punch in the rhythm leaves in time for the next one, so four quick ones really are four. */
  flow(p, k, now) { return Math.round((k.fin ? k.wind : p.rh.wind) * (now < p.cold ? 1.25 : 1) + (this.gap > k.reach ? 60 : 0)); }
  land(p, o, a) {
    a.done = true;
    const now = this.now(), { m, k, side, hit } = a, small = a.small || 0, out = (res, x = {}) => this.ev({ k: 'land', who: p.i, m, side, res, dmg: 0, combo: p.combo, ...(small && { small }), ...(a.n && { beat: a.n }), ...(a.fin && { fin: 1 }), ...x }), S = p.style, air = hit < o.air, up = () => (m === 'final' ? { up: this.falls(p) } : {});
    const bare = o.open; if (hit < o.safe && !bare) { p.combo = 0; return out('miss', up()); } const D = bare ? {} : this.defence(o, a, now), heat = this.heat, weak = (small === 1 && p.rh.calm ? STEADY : small ? SMALL : 1) * heat * (a.fresh ? FRESH_X : 1) * (1 - SHOOK * (a.shook || 0)) * (a.n > 1 && !a.fin ? 1 + RHYTHM.grow * (a.n - 1) : 1);
    // avoided. At the last moment is best, but any time since the cue is good, and so is a lucky one just before it
    if (D.full && a.n) p.rh.n = 0; if (D.full && D.full !== 'block') { const ms = D.clean ? 950 : D.read ? 500 : 0; p.combo = 0; p.next = null; if (ms) { p.stun = now + ms + o.net; p.wrig = 3; p.free = Math.max(p.free, now + 520); } if (D.read) { o.sweet = now + 1700; o.sharp = D.clean ? 1.5 : 1.2; } o.free = now; if (D.clean) o.breath = Math.min(BREATH, o.breath + 10); o.ki = Math.min(KI, o.ki + (D.clean ? 12 : D.read ? 6 : 0)); if (D.clean) o.perfect++; return out(D.full, { stun: ms && ms + o.net, clean: D.clean ? 1 : 0, ...(D.as && { as: D.as }), ...up() }); }
    if (D.perfect) { p.combo = 0; this.halt(p, hit); p.stun = now + 950; p.wrig = 3; p.charging = false; p.next = null; o.sweet = now + 1700; o.sharp = 1.5; o.ki = Math.min(KI, o.ki + 22); o.perfect++; o.parry = false; const dmg = cl(p.hp - 1, 0, 4.2); p.hp -= dmg; /* they hit something hard */ return out('parry'); }
    if (D.full) {
      if (this.hides(o) && !small) p.breath = Math.min(BREATH, p.breath + SHIELD.air); p.combo = 0; o.g -= (Math.max(SHIELD.crack, k.gd) * (p.power ? 1.2 : 1) + (S === 1 && k.beam ? 20 : 0)) * weak; o.gHit = now; if (o.g > 0) { const dmg = Math.min(o.hp - 1, small ? 0 : k.beam ? k.dmg * 0.3 * heat : k.cue ? k.dmg * 0.2 * weak : heat > 1 ? k.dmg * 0.2 * weak : 0.5); o.hp -= dmg; o.ki = Math.min(KI, o.ki + 4); if (!small && o.guardAt !== o.paid && o.guardAt > o.swung + 300) { o.paid = o.guardAt; o.fury = 3; } /* a good block is saved for your next hit, once every time the fists come up: covering up for ever, or hiding again right after every punch, saves nothing */ p.free = Math.max(p.free, now + 430); p.next = null; o.free = Math.min(o.free, now); this.shove(p, o, k.push * 0.7); if (a.fin) { p.stun = now + 700; p.wrig = 3; o.sweet = now + 1500; o.sharp = 1.3; } else if (a.n) p.rh.n = Math.min(p.rh.n, 1); if (small === 1) { p.stun = now + 700; p.wrig = 3; } /* tired arms bounce off */ return out('block', { dmg: Math.round(dmg * 10) / 10, ...((a.fin || small === 1) && { stun: 700 }) }); }
      o.g = 100; o.cover = now; o.guard = false; o.parry = false; o.guardOff = now; o.stun = now + 1350; o.wrig = 0; o.next = this.halt(o, hit); o.free = 0; this.shove(p, o, 0.3); const dmg = Math.min(o.hp - 1, Math.round(Math.max(SHIELD.burst * heat, k.dmg * 0.5) * 10) / 10); o.hp -= dmg; p.ki = Math.min(KI, p.ki + 10); return out('break', { dmg });
    }
    // a big one that is already on its way does not stop for something small
    const b = o.act, straight = !small && (m === 'jab' || m === 'cross'), hid = D.soft === 'block' && o.guard && this.hides(o), steady = !!b && !a.fin && ((b.big && straight && this.hides(p)) || (b.m === 'final' && !k.beam) || (b.big && (m === 'jab' || small || a.n > 1 || (m === 'cross' && now > (b.at + b.hit) / 2))) && !(straight && b.shook > 1)); if (steady && straight && (!D.soft || (D.soft === 'block' && o.guard))) b.shook = Math.min(2, b.shook + (hid ? 2 : 1)); /* but a straight one takes a quarter of its power away, the next one another, a third stops it */ if (b && !steady && b.k.ki) o.ki = Math.min(KI, o.ki + b.k.ki / 2); const extra = (p.power ? 1.15 : 1) * weak * this.behind(p, o, small) * (D.swung ? SWUNG : 1);
    if (D.soft) { // the wrong move, or half a one: it hurts less, and nobody falls over
      const dmg = Math.min(o.hp, Math.round(k.dmg * (D.luck ? LUCK : SOFT) * extra * 10) / 10); p.combo = 0; p.sweet = 0; o.hp -= dmg; if (o.hp < 0.5) o.hp = 0; p.ki = Math.min(KI, p.ki + (k.beam ? 0 : 2 + dmg * 0.7)); o.ki = Math.min(KI, o.ki + dmg * 0.8); p.free = Math.max(p.free, now + 300); o.charging = false; if (!steady) { this.halt(o, hit); o.stun = now + 240; o.wrig = 3; o.free = Math.min(o.free, now + 240); } this.shove(p, o, k.push * 0.7); out('block', { dmg, soft: 1, by: D.soft, ...(steady && { steady: 1 }) }); return this.down(p, o, m);
    }
    // ---- a clean hit ----
    const chain = air || hit < o.stun + 140, sweet = now < p.sweet, caught = !!o.act && !steady, low = o.dodge?.m === 'duck' && m === 'upper' && hit - o.dodge.at < DODGE.duck; p.combo = chain && p.combo ? p.combo + 1 : 1; o.combo = 0; p.same = p.combo > 1 && p.last === m ? p.same + 1 : 0; p.last = m; /* the same trick over and over works less and less, and so does a long combo without a rhythm. Straight ones grow in a steady rhythm (see Rhythm), so somebody who only throws those has a way to win too */ p.best++; p.top = Math.max(p.top || 0, p.combo); if (sweet || caught) p.perfect++;
    let dmg = k.dmg * (a.n > 1 ? 1 : Math.max(0.45, 1 - (p.combo - 1) * 0.13)) * 0.85 ** p.same * (sweet ? p.sharp : caught ? 1.25 : 1) * extra * (o.charging ? 1.2 : 1) * (low ? 1.3 : 1) * (D.brace ? 0.75 : 1) * (1 + FURY * p.fury); dmg = Math.round(dmg * 10) / 10 + (bare ? this.vain(o).hurt : 0); const saved = p.fury; p.fury = 0; p.sweet = 0; o.hp = Math.max(0, o.hp - dmg); if (o.hp < 0.5) o.hp = 0; if (!small) p.breath = Math.min(BREATH, p.breath + k.puff * 0.1); // hitting something gives some of the breath back
    p.ki = Math.min(KI, p.ki + (k.beam ? 0 : 3 + dmg * 0.7)); o.ki = Math.min(KI, o.ki + dmg * 0.8); o.charging = false; o.dodge = null; if (!steady) { this.halt(o, hit); o.next = null; o.free = 0; o.wrig = 0; } o.guard = false; o.guardOff = now; let launch = 0, wall = 0, burst = 0;
    if (bare) { /* caught showing off */ wall = 1; o.air = o.juggle = 0; o.stun = now + 1250; this.shove(p, o, 3); } else if (steady) { /* it hurts, and that is all */ } else if (air) { o.juggle++; if (m === 'kick' || m === 'high' || (m === 'hook' && o.juggle > 1) || k.beam || o.juggle > 3) { wall = 1; o.air = 0; o.juggle = 0; o.stun = now + 1250; this.shove(p, o, 3); } else { o.air = now + 860 - o.juggle * 70; o.stun = o.air + 260; } }
    else if (k.launch && o.juggle < 1 && !small) { launch = 1; o.air = now + 1250; o.stun = o.air + 260; o.juggle = 0; this.shove(p, o, k.push); }
    else { o.stun = now + p.net + k.stun * 0.93 ** (p.combo - 1) * 0.72 ** p.same * (small ? 0.5 : 1) * (D.brace ? 0.33 : 1); /* they hear of it that much later */ if (k.beam || a.fin || ((m === 'kick' || m === 'hook') && sweet && p.sharp > 1.4 && !small)) { wall = 1; o.stun = now + 1250; } this.shove(p, o, wall ? 3 : k.push); }
    if (k.beam) { if (S === 0) o.burn = 6; if (S === 2) o.stun += 260; if (S === 3) p.hp = Math.min(HP, p.hp + 4); if (S === 4) o.cold = now + 3500; if (S === 5) p.ki = Math.min(KI, p.ki + 14); }
    if (p.combo >= 6 && !wall && o.hp > 0) { burst = 1; o.stun = o.air = 0; o.safe = now + 1100; p.combo = 0; p.free = Math.max(p.free, now + 700); o.sweet = now + 1600; o.sharp = 1.5; }
    if (wall) { o.x = p.x + (p.i ? -1 : 1) * 3; this.keep(); }
    const proud = !!this.vain(o), thrown = wall && (proud || !!this.vain(p)); o.open = null; o.calm = now; o.row = 0; if (wall || launch) o.safe = 0; if (thrown) { o.calm = o.safe = o.stun = Math.max(o.stun, now + (proud ? FLIGHT : STUCK)); p.combo = 0; } if (!thrown || !proud) this.settle(o, now); out(sweet ? 'counter' : caught ? 'caught' : 'hit', { dmg, launch, wall, burst, chain: chain ? 1 : 0, stun: Math.max(0, Math.round(Math.max(o.stun, o.air) - now)), ...(steady && { steady: 1, ...(b.shook && { shook: b.shook }) }), ...(bare && { open: bare.how }), ...(saved && { saved }), ...(caught && b.big && { broke: 1 }), ...(D.brace ? { soft: 1, by: 'block' } : D.swung && { soft: 1, by: 'sway' }) });
    this.down(p, o, m, wall ? Math.max(o.stun - now, 1250) : 0); if (this.vain(p)) this.pleased(p, o, k.dmg > 7);
  }
  /** Whoever is behind hits harder. The robot does not: it has its own way of being braver. */
  behind(p, o, small) { return p.bot || small === 1 ? 1 : 1 + cl((o.hp - p.hp) / HP * COMEBACK.reach, 0, COMEBACK.most); }
  /** What a blow has left of them. wait: whoever is on the way through the scenery comes back first (and nobody can touch them meanwhile), then they get angry. */
  down(p, o, m, wait = 0) { if (!o.hp) return this.won(p.i, { m, top: p.top }); if (o.hp > LOW || o.power) return; if (!wait || !this.modern) return this.rise(o); const g = this.gen, go = () => { if (g !== this.gen || !this.fight || o.power) return; const left = o.stun - this.now(); left > 60 ? this.after(left, go) : this.rise(o); }; o.safe = Math.max(o.safe, this.now() + wait); this.after(wait, go); }
  /** Whoever was thrown gets a short moment to stand up in peace. */
  settle(o, now, again = false) { const s = Math.max(o.stun, o.air), g = this.gen; if (again ? !o.up : s - now < 1100) return; const id = o.up = {}; this.after(s - now + 10, () => { if (g !== this.gen || o.up !== id) return; o.up = null; if (this.now() >= Math.max(o.stun, o.air)) { o.safe = this.now() + 550; o.juggle = 0; } }); }
  shove(p, o, d) { const s = o.i ? 1 : -1; o.x += s * d; const over = Math.abs(o.x) - EDGE; if (over > 0) o.x = s * EDGE; this.keep(); }
  keep() { const [a, b] = this.p; a.x = cl(a.x, -EDGE, EDGE - CLOSE); b.x = cl(b.x, -EDGE + CLOSE, EDGE); if (b.x - a.x < CLOSE) { const c = cl((a.x + b.x) / 2, -EDGE + CLOSE / 2, EDGE - CLOSE / 2); a.x = c - CLOSE / 2; b.x = c + CLOSE / 2; } }
  /** Nearly beaten: hair up, aura on, everybody else is blown away. Once a round. */
  rise(o) { const p = this.p[1 - o.i], c = (this.p[0].x + this.p[1].x) / 2, ms = this.brief('power'); this.pause(ms); o.power = true; o.ki = Math.max(o.ki, 70); o.g = 100; o.burn = 0; this.p[0].x = c - 1.7; this.p[1].x = c + 1.7; this.keep(); o.safe = this.now() + ms + 400; p.sweet = o.sweet = 0; this.ev({ k: 'power', who: o.i, ms }); }
  /** How long this scene is now: shorter every time, if everybody's page knows about that. */
  brief(k) { const l = SHORTER[k], n = this.told[k]++; return l[this.modern ? Math.min(n, l.length - 1) : 0]; }
  /** Every page here goes by the lengths we say. */
  get modern() { return this.p.every((p) => p.bot || p.new); }
  // ---- two beams at once ----
  lock(p, o, m) {
    const head = (q, w) => (w === 'final' ? 4 : 0); this.clash = { n: [0, 0], last: [0, 0], left: [1, 1], big: m === 'final' || o.act.m === 'final' }; this.clash.n[p.i] = head(p, m); this.clash.n[o.i] = head(o, o.act.m); const g = this.gen, C = this.clash, now = this.now(), [way, push] = this.brief('clash'); C.way = way; C.end = now + way + push; C.from = now + way - 200; const ms = way + push + Math.max(p.lag, o.lag);
    this.pause(ms + 60); this.ev({ k: 'clash', at: now + way, ms: push, big: C.big ? 1 : 0 }); const say = () => this.after(180, () => { if (this.clash === C && g === this.gen) { this.ev({ k: 'tug', n: C.n.map((v) => Math.round(v * 10) / 10) }); say(); } }); say(); for (const q of this.p) if (q.bot) this.shake(q, C);
    this.after(ms, () => { if (this.clash !== C || g !== this.gen) return; this.clash = null; const [a, b] = C.n, tie = Math.abs(a - b) < 0.35, w = tie ? -1 : a > b ? 0 : 1, hurt = C.big ? 34 : 24; if (tie) this.p.forEach((q) => { q.hp = Math.max(1, q.hp - 10); }); else { const l = this.p[1 - w]; l.hp = Math.max(0, l.hp - hurt); this.p[w].best++; this.p[w].perfect++; l.x = this.p[w].x + (w ? -1 : 1) * 3.2; this.keep(); l.safe = now + ms + 1500; } const l = tie ? null : this.p[1 - w], rest = l && (this.vain(l) ? FLIGHT : this.vain(this.p[w]) ? STUCK : 900); this.ev({ k: 'clashed', who: w, n: C.n.map((v) => Math.round(v * 10) / 10), dmg: tie ? 10 : hurt, ...(l && { stun: Math.max(1250, rest) }) }); if (!tie) { l.stun = this.now() + rest; l.calm = this.now(); if (!l.hp) return this.won(w, { m: 'final', top: this.p[w].top }); this.down(this.p[w], l, 'final', Math.max(1250, rest)); if (this.vain(this.p[w])) this.pleased(this.p[w], l, true); } });
  }
  /** Every push earns its place from an allowance that refills once per PUMP_GAP and holds three. One arm alone can use all of it, so two arms are no better than one: what wins is starting at once and never stopping. A bumpy line loses nothing, and a script gains nothing. */
  pump(p, now) { const C = this.clash, i = p.i; if (!C || now < C.from || now > C.end + p.lag) return; C.left[i] = Math.min(3, C.left[i] + (now - (C.last[i] || now)) / PUMP_GAP); C.last[i] = now; const n = Math.min(1, C.left[i]); C.left[i] -= n; C.n[i] += n; }
  shake(p, C) { this.after(C.way + 100 + this.rand() * 150, () => { const go = () => { if (this.clash !== C) return; this.pump(p, this.now()); this.after(290 + this.rand() * 170, go); }; go(); }); }

  // ---- the robot: sees most things coming, forgets others, plays braver when it is losing and kinder when it is winning, or when the other one is out of breath all the time (wild) ----
  nerve(p) { if (this.brave !== undefined) return this.brave; const V = this.vain(p); return V ? Math.max(V.nerve, this.mood(p)) : this.mood(p); }
  mood(p) { const o = this.p[1 - p.i], warm = this.round === 1 ? cl((this.now() - this.began) / 16000, 0.3, 1) : 1; return cl(0.35 + (o.score - p.score) * 0.24 + (o.hp - p.hp) / 180, 0.12, 1) * warm * (1 - 0.5 * o.wild); }
  spar(p, g) {
    const o = this.p[1 - p.i], n = this.nerve(p), sharp = this.vain(p)?.sharp ?? 1, busy = this.now() < o.stun || this.now() < o.air || this.now() < p.sweet; this.after(busy ? 110 + (1 - n) * 220 + this.rand() * 200 : (420 + (1 - n) * 720 + this.rand() * 460) * sharp + o.wild * 2400 /* somebody who only waves gets time to see what is coming */, () => { if (g !== this.gen) return; if (this.fight) this.think(p, o); this.spar(p, g); });
  }
  think(p, o) {
    const now = this.now(), r = this.rand(), side = this.rand() < 0.5 ? 1 : -1, hit = (m) => { if (p.guard) this.event(p.i, { k: 'guard', on: false }); if (V?.plain) m = PLAIN[m] || m; this.event(p.i, { k: 'm', m, side }); }; if (now < p.stun || now < p.air || now < p.free || (p.guard && now < p.hold)) return; const V = this.vain(p); if (V && (p.open || this.away(o, now) || (this.round === 1 && now < this.began + V.wait))) return; const n = this.nerve(p); if (p.breath < 30 && now >= o.stun && r < 0.75) return; // it catches its breath like everybody else
    if (now < o.air) return void (r < 0.35 + n * 0.5 && hit(o.juggle > 1 ? 'kick' : r < 0.3 ? 'cross' : 'jab')); if (now < o.stun || now < p.sweet) return void (r < (0.3 + n * 0.65) * (1 - 0.8 * o.wild) && p.combo < 1 + n * 5 && hit(['jab', 'cross', 'hook', 'upper', 'knee'][Math.floor(this.rand() * (p.combo > 1 ? 5 : 3))]));
    if (p.charging && p.ki < 95 && r < 0.6) return; if (p.charging) this.event(p.i, { k: 'charge', on: false }); if (p.guard && r < 0.35) return;
    if (V && p.ki >= 40 && r < 0.5 && this.ahead(p, o) && this.rand() < V.own) return this.own(p); if (p.ki >= 100 && r < 0.5) return hit('final'); if (p.ki >= 40 && r < 0.2) return hit('blast'); const far = this.gap > 2.9; if (r > (far ? 0.66 : 0.88) && p.ki < 100) return void (p.guard && this.event(p.i, { k: 'guard', on: false }), this.event(p.i, { k: 'charge', on: true })); if (r > 0.76 && !p.guard) return this.event(p.i, { k: 'guard', on: true });
    const q = this.rand() ** (0.75 + n * 0.75); /* a brave one mixes in more quick ones */ hit(q < 0.26 ? 'jab' : q < 0.4 ? 'cross' : q < 0.56 ? 'hook' : q < 0.7 ? 'kick' : q < 0.8 ? 'knee' : q < 0.91 ? 'upper' : 'high');
  }
  // ---- a rival and his flaw (VAIN) ----
  /** He is showing off and sees nothing: whatever was on its way is off, the fists are down, and the next thing that lands throws him. A punch that has left in time still counts, and so does the way it takes on a slow line. then: if nobody came. */
  offer(p, how, ms, then) {
    const g = this.gen, o = this.p[1 - p.i], now = this.now(), me = { how }, end = () => { if (g !== this.gen || p.open !== me) return; const a = o.act; if (a && !a.off && !me.more) { me.more = 1; return this.after(Math.max(0, a.hit - this.now()) + p.lag + 40, end); } p.open = null; p.calm = this.now(); then?.(); };
    if (p.guard) this.guard(p, false, {}, now); if (p.charging) this.event(p.i, { k: 'charge', on: false }); this.halt(p); Object.assign(p, { open: me, next: null, dodge: null, let: -1e9, safe: 0, free: now }); this.ev({ k: 'open', who: p.i, how, ms: Math.round(ms) }); this.after(ms + o.net * 2, end);
  }
  /** Hit me here! And if nobody does, he manages alone. */
  lure(p) { this.offer(p, 'lure', this.vain(p).lure, () => this.trip(p, 'lure', this.vain(p).trip + 3 * p.trips++)); }
  /** His own giant thing, over his own head. */
  own(p) { p.ki = Math.max(0, p.ki - 60); this.offer(p, 'own', 1500, () => this.trip(p, 'own', FALL.dmg + 4)); }
  /** Down he goes, by himself. As long as he lies there a hit still throws him. */
  trip(p, how, dmg) { const o = this.p[1 - p.i], g = this.gen, me = p.open = { how: 'trip' }; dmg = Math.min(p.hp, dmg); p.hp -= dmg; if (p.hp < 0.5) p.hp = 0; p.stun = this.now() + SPRAWL; p.calm = p.stun; p.row = 0; o.ki = Math.min(KI, o.ki + 10); this.ev({ k: 'trip', who: p.i, how, dmg, ms: SPRAWL }); this.after(SPRAWL, () => { if (g === this.gen && p.open === me) p.open = null; }); this.down(o, p, 'trip', SPRAWL); }
  /** That was a good one! He forgets everything else, until you are on your feet again and a bit longer. */
  pleased(p, o, big) { const g = this.gen, [often, ms] = this.vain(p).enjoy; p.row++; if (!this.fight || p.open || !(big || p.row > 1) || this.rand() >= often) return; p.row = 0; this.after(300, () => { const now = this.now(); if (g === this.gen && this.fight && !p.open && now >= p.stun && now >= p.air) this.offer(p, 'enjoy', Math.max(0, o.stun - now, o.air - now) + ms); }); }
  /** Four times a second: is it time for a number of his own? */
  strut(p, now) { const V = this.vain(p), o = this.p[1 - p.i]; if (!V || p.open || p.act || now < p.stun || now < p.air || now < o.stun || now < o.air) return; if (now - p.calm >= (this.away(o, now) ? PAUSE : V.bored)) this.lure(p); }
  /** Nobody there? Holding a button is something, too. */
  away(o, now) { return now - (o.did ?? this.first) > AWAY && !o.guard && !o.charging; }
  ahead(p, o) { return p.hp - o.hp > AHEAD || (p.score > o.score && p.hp >= o.hp); }
  /** A giant thing has hit nobody. p: who threw it. Gives the seat it comes down on, so that everybody can look up in time. */
  falls(p) {
    const g = this.gen, v = this.p.find((q) => this.vain(q)), o = v || p, go = () => { if (g !== this.gen || !this.fight || this.clash) return; const now = this.now(), dmg = v ? Math.min(o.hp, FALL.dmg) : 0; if (v) { this.halt(o); Object.assign(o, { next: null, dodge: null, open: null, guard: false, charging: false, stun: now + FALL.ms, safe: now + FALL.ms, air: 0, calm: now + FALL.ms, row: 0 }); o.hp -= dmg; if (o.hp < 0.5) o.hp = 0; }
      this.ev({ k: 'back', who: o.i, by: p.i, dmg, ms: FALL.ms }); if (v) this.down(this.p[1 - o.i], o, 'final', FALL.ms); };
    this.after(FALL.later, () => (v && this.now() < o.safe ? this.after(o.safe - this.now() + 150, go) : go())); return o.i; // he is on his way through the scenery just now: it waits for him
  }
  /** Called for a robot whenever something happens, so it can react like a person would: late, and not always. */
  react(p, m) {
    if (p.open) return; const V = this.vain(p), shy = V && this.round === 1 && this.now() < this.began + V.wait; /* as long as he only shows off he does not strike back either */ const g = this.gen, later = (ms, e) => this.after(ms, () => g === this.gen && this.event(p.i, e)); if (m.k === 'land' && m.who !== p.i && ['block', 'duck', 'step', 'jump', 'parry'].includes(m.res) && !m.soft && !shy && this.fight && this.rand() < 0.2 + this.nerve(p) * 0.75) { p.hold = 0; later(120 + this.rand() * 160, { k: 'guard', on: false }); return later(150 + this.rand() * 160, { k: 'm', m: this.rand() < 0.5 ? 'cross' : 'hook', side: 1 }); }
    if (m.k === 'm' && m.who !== p.i && m.beat > 2 && this.fight && !p.guard && this.rand() < 0.1 + this.nerve(p) * 0.4) { p.hold = this.now() + 900; later(200 + this.rand() * 200, { k: 'guard', on: true }); return later(950 + this.rand() * 300, { k: 'guard', on: false }); } /* four in a row are heard coming: cover up */ if (m.k === 'm' && m.who !== p.i && m.small === 1 && this.fight && !p.guard && this.now() >= (p.seen || 0) && this.rand() < 0.27) { p.seen = this.now() + 2200; p.hold = this.now() + 900; later(150 + this.rand() * 200, { k: 'guard', on: true }); return later(1000 + this.rand() * 300, { k: 'guard', on: false }); } /* tired arms that never stop are easy to read, so now and then it covers up and answers. A short pause ends that */ if (m.k !== 'm' || m.who === p.i || m.open || !this.fight) return; const k = PUNCH[m.m], n = this.nerve(p), late = 380 + this.rand() * 300; // a person has to see it, understand it and move
    if (k.beam && !shy && p.ki >= 40 && this.rand() < 0.4) return later(late, { k: 'm', m: p.ki >= 100 ? 'final' : 'blast', side: 1 }); if (this.rand() > 0.1 + n * 0.86) return; const a = this.rand() < 0.58 + n * 0.38 ? k.best : 'block';
    if (a === 'block') { p.hold = this.now() + m.T + 150; later(late, { k: 'guard', on: true, fresh: this.rand() < 0.5 }); return later(late + 600 + this.rand() * 500, { k: 'guard', on: false }); } later(late + this.rand() * Math.max(0, m.T - 60 - late), { k: 'dodge', m: a, side: this.rand() < 0.5 ? 1 : -1 });
  }
  all(m) { super.all(m); if (m.t === 'ev') for (const p of this.p) if (p.bot) this.react(p, m); }
}
