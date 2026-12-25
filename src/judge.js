// The rules of the dance floor that the page itself applies: which card a pose belongs to, which solo beats are still owed, what to say at the end. No drawing in here, so it can be tested on its own (src/dance.js shows it).
import { matchPose, gradeOf, movePose } from '../shared/pose.js';
/** Seconds. lag: the camera sees you a moment late. from, to: when a pose is on time. late: until then the right pose is still OK, and no more than OK. up: so long after its beat a card is the big one, then the next one takes its place.
    lit: so many beats before its own beat a card is open and its button lights up; from then on nothing right comes too early. open: at most so many beats before its beat it can be seen big. good, best: how close a tap must be for a Great and a Perfect. echo: so long after a beat its button may still be tapped without harm to the next card. */
export const TIME = { lag: 0.1, from: -0.24, to: 0.34, arm: [-0.26, 0.3], late: 0.8, up: 0.16, tap: 0.37, hold: 0.06, rest: 0.4, lit: 1.9, open: 4, good: 0.18, best: 0.09, echo: 0.7 };
/** A late pose must look like the card at least this much, and more like it than like its neighbours. */
const LATE = 0.45, CLEAR = 0.62, MOVED = 20, TOWARDS = 0.12, D = 180 / Math.PI;
/** How far the arms are apart in two poses, in degrees, seen flat. fore: 1 the right forearm can be seen, 2 the left one; what cannot be seen is left out. */
export function apart(p, q, fore = 3) { let s = 0, n = 0; for (const o of [0, 3, 6, 9]) { if ((o === 3 && !(fore & 1)) || (o === 9 && !(fore & 2))) continue; const a = Math.hypot(p[o], p[o + 1]) || 1e-6, b = Math.hypot(q[o], q[o + 1]) || 1e-6; s += Math.acos(Math.max(-1, Math.min(1, (p[o] * q[o] + p[o + 1] * q[o + 1]) / (a * b)))) * D; n++; } return s / n; }
/**
 * One card after the other. see() is asked on every drawn picture and answers { i, q, late } when a card is decided, or null.
 * A pose that comes late still counts, but one stretch of movement serves one card only: whoever simply keeps standing there has not done the next one.
 */
export class Judge {
  constructor(chart, spb) { Object.assign(this, { chart, spb, i: 0, used: null, camT: -9, hush: -9, lay: [], kept: [] }); this.clear(); }
  clear() { this.best = this.arm = this.wound = 0; this.shape = this.at = this.ahead = null; this.since = -1; this.shut = this.soon = false; }
  /** Is the next card open, and its button lit? */
  lit(t) { const c = this.chart[this.i]; return !!c && t > (c[0] - TIME.lit) * this.spb; }
  /**
   * A tap or a key. right: it was the button of this card, old: it was the button of the card before. Answers what it was:
   * 'free' (no card is open, so it is just dancing), 'wind' (early: the figure winds up and lands on the beat, see() says when), 'echo' (meant for the card before) or the decision { i, q }.
   * No right tap is ever too early. Once wound up nothing can spoil it any more, and a second tap close to the beat makes a Great of it.
   * open: the card can already be seen, only its button is not lit yet. Then a right tap is dancing and a promise at once: the last one before the light counts, see due().
   */
  tap(t, right, old = false, open = false) {
    if (!this.lit(t)) { this.soon = right && open; return 'free'; } this.due(t); const d = t - this.chart[this.i][0] * this.spb, off = Math.abs(d); if (this.wound) { if (right && off < TIME.good) this.wound = 2; return 'wind'; }
    if (right && d < -TIME.good) { this.wound = 1; return 'wind'; } if (!right && old && this.i && t - this.chart[this.i - 1][0] * this.spb < TIME.echo) return 'echo';
    return this.done(right ? (off < TIME.best ? 3 : off < TIME.good ? 2 : 1) : 0, t);
  }
  /** The light comes on for a card whose button was tapped before: true once, and from then on it is wound up. */
  due(t) { if (!this.soon || !this.lit(t)) return false; this.soon = false; if (this.wound) return false; this.wound = 1; return true; }
  /** A card is decided, here or by a tap. */
  done(q, t, late = false) { const r = { i: this.i, q, late }, k = this.kept[this.i]; if (q) this.used = this.shape ? { p: this.shape, f: this.seen, m: this.chart[this.i][1] } : k?.p ? { ...k, m: this.chart[this.i][1] } : null; if (late) this.hush = t + TIME.rest; this.i++; const a = this.ahead; this.clear(); if (a && this.chart[this.i] && this.moved(a.p, this.chart[this.i][1], a.s, a.f)) { this.best = a.s; this.shape = this.at = a.p; this.seen = a.f; } return r; }
  /** The card to show big: it moves up on the beat, whether the one before is decided or not. */
  big(t, cam) { let i = this.i; if (cam) while (this.chart[i] && t > this.chart[i][0] * this.spb + TIME.up) i++; return i; }
  /** Has this body moved since the card before? A hand that comes into the picture or leaves it has moved. Two moves that look alike need no moving, and a pose that is clearly right never does. */
  moved(p, m, s, f = this.fore) { const u = this.used; return !u || s > CLEAR || f !== u.f || apart(p, u.p, f) > (s > 0.52 ? MOVED * 0.6 : MOVED) || apart(movePose(u.m), movePose(m)) < 30; }
  /** t: seconds since the music began. how: 'body', 'arm' or '' (nobody to be seen, or somebody tapping). ok: both arms are seen. fore: is each forearm seen, too? pose, pic: the body, and the time of its picture in ms. arm(m): what a free arm made of it, 0 to 3. bare: only a hand is seen, no arm. */
  see({ t, how, ok, pose, fore = [true, true], pic = 0, arm, bare = false, tap = false }) {
    const c = this.chart[this.i]; if (!c) return null; if (this.wound && t >= c[0] * this.spb) return { ...this.done(this.wound, t), wound: true }; this.fore = (fore[0] ? 1 : 0) + (fore[1] ? 2 : 0); const m = c[1], d = t - c[0] * this.spb, seen = d - TIME.lag; if (how) this.camT = t; const cam = how || (!tap && t - this.camT < 2);
    if (!cam) return d > TIME.tap ? this.done(this.got(), t) : null; const body = how === 'body', [from, end] = body ? [TIME.from, TIME.to] : TIME.arm;
    if (body ? ok : how && !bare && t > this.hush) for (const k of [this.i, this.i + 1]) this.keep(k, t - TIME.lag, from, body && pose, arm);
    if (how && seen > from && !this.shut) {
      if (body && ok) { if (!this.at) this.at = Float32Array.from(pose); const s = matchPose(pose, m); if (s > this.best && this.moved(pose, m, s)) { this.best = s; this.shape = Float32Array.from(pose); this.seen = this.fore; } } else if (t > this.hush) this.arm = Math.max(this.arm, arm(m)); // turned sideways one shoulder hides the other: then the arm that can be seen is judged
      if (seen > 0.02 && (this.best > 0.86 || (!body && this.arm === 3))) return this.done(this.got(), t);
    } if (seen <= end) return null; this.shut = true; const q = this.got(); if (q) return this.done(q, t); if (seen > TIME.late) return this.done(0, t);
    if (body && ok) {
      const n = this.chart[this.i + 1]; if (n && t - n[0] * this.spb - TIME.lag > TIME.from) { const s = matchPose(pose, n[1]); if (s > (this.ahead?.s || 0)) this.ahead = { s, p: Float32Array.from(pose), f: this.fore }; } // the next one is already open as well
      const s = matchPose(pose, m), was = this.chart[this.i - 1]?.[1], next = this.chart[this.i + 1]?.[1], go = this.at ? s - matchPose(this.at, m) : 0, left = this.at && was ? matchPose(this.at, was) - matchPose(pose, was) : 0;
      const near = (was && was !== m && matchPose(pose, was) > s && !((left > TOWARDS && go > TOWARDS) || (s > CLEAR && go > TOWARDS * 2))) || (next && next !== m && next !== was && matchPose(pose, next) > s);
      if (s < LATE || near || !this.moved(pose, m, s, this.used?.f)) { this.since = -1; return null; } if (this.since < 0) this.since = pic; if (s < CLEAR && pic - this.since < TIME.hold * 1000) return null; this.shape = Float32Array.from(pose); this.seen = this.fore; return this.done(1, t, true);
    } if (how && !bare && arm(m) > 1 && ![-1, 1].some((k) => { const x = this.chart[this.i + k]; return x && x[1] !== m && arm(x[1]) >= arm(m); })) return this.done(1, t, true); return null;
  }
  /** When card k moves up and can be seen big, in seconds: on the beat of the one before it. */
  up(k) { const b = this.chart[k][0]; return Math.min(b - TIME.lit, Math.max(b - TIME.open, (this.chart[k - 1]?.[0] ?? -9) + TIME.up / this.spb)) * this.spb; }
  /** With a body, too, the right thing never comes too early: struck while the card can be seen, long before its beat, it is an OK at least. Standing there already when it came up is not striking it. */
  keep(k, t, from, pose, arm) {
    const c = this.chart[k], d = c ? t - c[0] * this.spb : 9; if (d > from || t < this.up(k) || this.kept[k]) return; const was = (this.lay[k] ??= pose ? Float32Array.from(pose) : arm(c[1]));
    if (pose ? was.length && matchPose(pose, c[1]) > CLEAR && apart(pose, was, this.fore) > MOVED : !(was > 1) && arm(c[1]) > 1) this.kept[k] = { p: pose && Float32Array.from(pose), f: this.fore };
  }
  got() { return Math.max(gradeOf(this.best), this.arm, this.kept[this.i] ? 1 : 0); }
}
/** Hands up for the super: held for a quarter of a second, in two pictures at least. One hand is enough when the other arm has not been seen for a while. */
export class Raise {
  constructor() { this.seen = [-9e9, -9e9]; this.stop(); }
  stop() { this.from = this.pic = this.last = 0; }
  /** up: what wristsUp() says about the newest picture, pic: its time in ms. True as soon as it counts. */
  see(up, pic) {
    if (pic === this.pic) return false; this.pic = pic; up.forEach((u, k) => { if (u !== null) this.seen[k] = pic; }); const alone = (k) => up[k] && pic - this.seen[1 - k] > 1500;
    if ((up[0] && up[1]) || alone(0) || alone(1)) { this.last = pic; if (!this.from) { this.from = pic; return false; } return pic - this.from >= 230; } if (pic - this.last > 120) this.from = 0; return false;
  }
  one(pic) { return Math.abs(this.seen[0] - this.seen[1]) > 1500 && pic - Math.max(...this.seen) < 1500; }
}
/** Your sixteen beats in the spotlight. Every one of them is sent, the last one too: it is over when the next section begins. */
export class Solo {
  constructor(seat) { this.from = seat ? 112 : 96; this.next = this.from; }
  /** The beats that are over by now and have not been sent. After a long hole the referee takes only the newest. */
  over(beat) { const to = Math.min(Math.floor(beat), this.from + 16), l = []; if (beat >= this.from + 20) return l; for (let b = Math.max(this.next, to - 4); b < to; b++) l.push(b); this.next = Math.max(this.next, to); return l; }
}
/** One kind and true sentence for whoever lost. me, them: { score, solo, supers, run }: everything both pages know from the referee. */
export function why(me, them) {
  const d = them.score - me.score, n = d.toLocaleString('en'); if (!(d > 0)) return '';
  if (d < 500) return `Only ${n} short! One more super wins it.`; if (them.solo - me.solo >= d) return 'Their solo won it. Go bigger in yours!'; if ((them.supers - me.supers) * 500 >= d) return 'Their supers won it. Fill yours to win!';
  return me.run > 4 ? `${me.run} good moves in a row! Do that again.` : 'Go for the finale: it counts double!';
}

// ---------- the stage ----------
/** Out of a bag: nothing comes twice before everything was there, and never the same twice running. */
export class Bag {
  constructor(all, rnd = Math.random) { Object.assign(this, { all, rnd, left: [], last: null }); }
  next() { if (!this.left.length) this.left = [...this.all]; const l = this.left.filter((x) => x !== this.last || this.all.length < 2), x = l[Math.floor(this.rnd() * l.length)] ?? this.left[0]; this.left.splice(this.left.indexOf(x), 1); return (this.last = x); }
}
/**
 * What a miss looks like, by how many there were in a row.
 * miss() gives { kind, secs, reach }. left: seconds until the next move, body: this figure is somebody's mirror and has to be up again in time. reach: how far the crowd falls, in metres from the middle.
 */
export class Slips {
  constructor(kinds, rnd) { this.bag = new Bag(kinds, rnd); this.run = 0; }
  hit() { this.run = 0; }
  miss(left = 9, body = false) { this.run++; return { kind: this.bag.next(), secs: body ? Math.max(0.42, Math.min(0.75, left - 0.55)) : Math.max(0.55, Math.min(1.15, left - 0.1)), reach: this.run < 2 ? 0 : this.run < 3 ? 4 : 99 }; }
}
/**
 * The stage plays whenever nobody has to read a card, and when there is something to celebrate; while a card is due the picture is quiet.
 * see() gives how quiet, 0 to 1. A change takes FADE seconds, and then it stays that way for STAY, so nothing ever flickers.
 */
export const FADE = 0.3, STAY = 1.2;
export class Lights {
  constructor() { this.calm = this.want = 0; this.at = this.till = this.high = -9; }
  /** Something to celebrate: so many seconds of stage, or of stage with fireworks. */
  party(t, secs, high = false) { this.till = Math.max(this.till, t + secs); if (high) this.high = Math.max(this.high, t + secs); }
  see(t, dt, free) { const want = free || t < this.till ? 0 : 1; if (want !== this.want && t - this.at >= STAY) { this.want = want; this.at = t; } const d = this.want - this.calm, s = dt / FADE; this.calm = Math.abs(d) <= s ? this.want : this.calm + Math.sign(d) * s; return this.calm; }
}
/** When everybody dozes off: nobody has stirred for NAP seconds, and at least two moves went by like that. Before the first move ever it takes just as long. */
export const NAP = 5;
export class Doze {
  constructor() { this.on = false; this.last = 0; this.by = 0; }
  /** Somebody did something. True if that woke everybody up. */
  stir(t) { const was = this.on; this.on = false; this.last = t; this.by = 0; return was; }
  /** A move went by. */
  miss() { this.by++; }
  see(t) { if (!this.on && this.by > 1 && t - this.last > NAP) return (this.on = true); return false; }
}
/** Does somebody in front of the camera move? This asks the body and not its figure, because the figure may be asleep. */
export class Alive {
  constructor() { this.p = null; this.at = 0; }
  /** pose: what the camera sees, or nothing. True if the arms have turned by 14 degrees on average, or the whole body went somewhere, within a third of a second. */
  see(t, pose) { if (!pose) { this.p = null; return false; } const q = this.p, yes = !!q && (apart(pose, q) > 14 || Math.abs(pose[30] - q[30]) + Math.abs(pose[31] - q[31]) > 0.5); if (!q || yes || t - this.at > 0.33) { (this.p ||= new Float32Array(pose.length)).set(pose); this.at = t; } return yes; }
}
/** The strings of a robot. Every pull is a move of its. More than about six in a second, or, once half of its solo is over, the first one after ENOUGH, end the solo early. */
export const ENOUGH = 4;
export class Fuse {
  constructor(rnd = Math.random) { this.most = 6 + Math.floor(rnd() * 3); this.l = []; this.n = 0; this.blown = false; }
  fast(t) { while (this.l.length && t - this.l[0] > 1) this.l.shift(); return this.l.length / this.most; }
  /** 0 to 1: how fast somebody pulls, and how often it has been pulled so far. */
  heat(t) { return Math.min(1, this.fast(t) + this.n * 0.07); }
  /** One pull. half: the first half of the solo is over. True if that was one too many. */
  pull(t, half = false) { if (this.blown) return false; this.l.push(t); this.n++; return (this.blown = (this.fast(t) >= 1 && this.n > 9) || (half && this.n > ENOUGH)); }
}
