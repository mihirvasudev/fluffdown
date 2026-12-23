// What the play-along guide teaches and when it moves on. No drawing in here, so it can be tested on its own (src/guide.js draws it).
import { matchPose, gradeOf } from '../shared/pose.js';

/** n: how many times you do it before it counts as learned. */
export const PLAN = { dance: [{ id: 'pose', n: 1 }, { id: 'beat', n: 2 }, { id: 'super', n: 1 }], tennis: [{ id: 'swing', n: 1 }, { id: 'aim', n: 2 }, { id: 'rally', n: 2 }] };
export const HINT = 4, GIVE = 10, PRAISE = 1.05, END = 1.9, FAILS = 2;

/**
 * One run through the plan. States: 'try' (your turn), 'praise', 'end' (You've got it!), 'over'.
 * tick() returns what just happened: 'try' a step begins, 'hint' nothing happened for a while, 'help' it does this one for you, 'end', 'over'.
 */
export class Lesson {
  constructor(game) { this.plan = PLAN[game]; this.i = -1; this.state = 'ready'; this.t = 0; this.have = 0; this.fails = 0; this.hint = false; this.helped = 0; }
  get id() { return this.plan[this.i]?.id || ''; }
  begin() { if (this.state === 'ready') return this.next(); return []; }
  next() { this.i++; this.have = this.fails = this.t = 0; this.hint = false; if (this.i >= this.plan.length) { this.state = 'end'; return ['end']; } this.state = 'try'; return ['try']; }
  /** You did it. Returns 'more', 'clear' or '' if nobody was asking. */
  good() { if (this.state !== 'try') return ''; this.have++; this.t = this.fails = 0; this.hint = false; if (this.have < this.plan[this.i].n) return 'more'; this.state = 'praise'; return 'clear'; }
  /** You tried and it did not work. Two of those in a row bring the help straight away; they never buy extra waiting time. */
  bad() { if (this.state === 'try') this.fails++; }
  skip() { if (this.state === 'over') return; this.state = 'over'; this.skipped = true; }
  tick(dt) {
    if (this.state === 'ready' || this.state === 'over') return []; this.t += dt;
    if (this.state === 'praise') return this.t >= PRAISE ? this.next() : [];
    if (this.state === 'end') { if (this.t < END) return []; this.state = 'over'; return ['over']; }
    if (this.t >= GIVE) { this.helped++; this.have = this.plan[this.i].n - 1; this.good(); return ['help']; }
    if (!this.hint && (this.t >= HINT || this.fails >= FAILS)) { this.hint = true; return ['hint']; } return [];
  }
}

/** How this person is playing right now. The camera decides, unless they have just touched the glass or a key. */
export function wayOf({ see, palm, phone, tapped }) { if (tapped) return tapped; if (see === 'body') return 'body'; if (see === 'arm') return palm ? 'hand' : 'arm'; return phone ? 'touch' : 'key'; }

/** The same judgement the dance battle makes. err: seconds away from the beat, right: the arrow on the card. 0 miss to 3 perfect. */
export const gradeTap = (err, right) => { const e = Math.abs(err); return right ? (e < 0.09 ? 3 : e < 0.18 ? 2 : 1) : 0; };
export const TAP = 0.36;
export const gradeBody = (pose, key) => gradeOf(matchPose(pose, key));
export const handsUp = (p) => p[1] > 0.6 && p[4] > 0.7 && p[7] > 0.6 && p[10] > 0.7;

/** Which way a swing went: 'up', 'down' or 'side'. A little kinder than the match, so a wobbly "up" is still up. A plain tap goes nowhere, so it is 'side'. */
export function swingDir({ vx, vy }) { const l = Math.hypot(vx, vy), y = l < 0.05 ? 0 : vy / l; return y > 0.55 ? 'up' : y < -0.55 ? 'down' : 'side'; }
/** The first beat, `every` beats apart, that is at least `lead` beats away. */
export const nextBeat = (beat, every = 4, lead = 2.6) => Math.ceil((beat + lead) / every) * every;

const KEY = 'fd_guide', mem = {};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
/** First time only. If the browser refuses to remember, it is remembered until the page closes. */
export const seen = { needed: (g) => !!PLAN[g] && !mem[g] && !read()[g], done(g) { mem[g] = true; write({ ...read(), [g]: 1 }); }, reset(g) { delete mem[g]; const o = read(); delete o[g]; write(o); } };
