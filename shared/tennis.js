// Tennis: the rules of the swing. The server and the page both use this file, so a swing always becomes the same shot on both screens.
// A swing is four numbers: x (left to right, -1..1), y (down to up, -1..1), f (force, 0..1) and c (how much it curved, -1..1). When it happened decides how clean the hit is.
export const num = (v, a, b, d = 0) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const mix = (a, b, k) => a + (b - a) * k;
export const WIN_POINTS = 5;
/** Seconds either side of the perfect moment: timing still helps / the ring is green / a super knocks you over beyond this quality / a super goes back even bigger above this one. */
export const WIN = 0.36, GREEN = 0.2, BLOW = 0.3, COUNTER = 0.62;
/** The camera is a slower, rougher eye than a key or a finger, so it gets a wider window. w: swung in front of a camera. */
export const win = (w) => (w ? 0.46 : WIN);
/** Any swing gets the ball back; timing decides how well. ms: early, how long before the ball a swing is still remembered (longer than any ball flies); late, how long after it a swing still scoops the ball up; wait, how long the page waits for news of one; hang, how long after it the referee does. */
export const REACH = [{ early: 2600, late: 400, wait: 430, hang: 950, lean: [-60, 110] }, { early: 2600, late: 560, wait: 800, hang: 1300, lean: [-100, 260] }];
/** Waving without a pause is not timing. ms added to a swing that comes after this many others within RUSH ms: the arm going back is free, and so is every small wiggle and everything before the ball is on its way. HABIT: ms more for every full swing above 1.4 that somebody makes at an average ball, MOST at the most. */
export const WILD = [0, 0, 90, 170, 230], RUSH = 1200, HABIT = 260, MOST = 280;
/** Playing by camera, the news of a swing is late (NEWS ms at first, then what this player's camera really takes). After a very early movement the racket waits that long for the real swing, PATIENCE after the ball at most. Somebody who never swings twice is not kept waiting. */
export const NEWS = 230, PATIENCE = 470;
/** How far a player's own delay may move in one swing (ms). Learned slowly, so nobody can use it to make a bad swing look good. */
export const STEP = 45;
export const leanTo = (was, d, w) => { const [a, b] = REACH[w ? 1 : 0].lean, v = num(d, a, b); return was === null ? v : num(v, Math.max(a, was - STEP), Math.min(b, was + STEP)); };
/**
 * One player's sense of time, on their own page: how late their swings usually reach us (camera, screen, nerves), learned from the last few, and what each swing is worth.
 * d: the delay taken off every swing. judge() says how far off a swing was (o, ms) and how long the racket still waits for the ball.
 */
export class Timing {
  constructor(w = false, d = null) { this.offs = []; this.sw = []; this.many = 1; this.force = 0.5; this.ball = null; this.news = NEWS; this.twice = 1; this.first = null; this.d = 0; this.set(w); this.d = leanTo(null, d ?? (w ? 20 : 15), w); }
  set(w) { w = !!w; if (this.w === w) return; this.w = w; this.R = REACH[w ? 1 : 0]; this.offs.length = 0; this.d = w ? Math.max(this.d, 20) : Math.min(this.d, 40); }
  get last() { return this.R.wait; }
  /** begun, safe: when the arm set off, and how many ms either side of the ball the ring is green: whoever sets off on green is never worse than green, even if the hit itself comes a moment later. */
  /** t: when it was swung, end: when the ball arrives, now, from: when the ball left the other racket. null: a wiggle before the ball was even on its way (costs nothing), or far too late. */
  judge(t, end, now, from = -Infinity, f = 0.5, begun = null, safe = 0) {
    const at = t - this.d - end; let o = at; const wide = -win(this.w) * 1000, l = this.sw; if (o < -this.R.early || now < from - 150 || t - this.d < from - 250 || o > this.R.late) return null;
    while (l.length && (l.length > 12 || t - l[0].t > RUSH)) l.shift(); const n = l.filter((x) => x.t >= from - 250 && t - x.t > 160 && x.f > f * 0.7).length, B = this.ball?.end === end ? this.ball : null; if (!B) { if (this.ball) this.many += (this.ball.n - this.many) * 0.25; this.ball = { end, n: 0 }; }
    if (!l.length || Math.abs(t - l.at(-1).t) > 160) { l.push({ t, f }); if (f > this.force * 0.75) this.ball.n++; this.force += (f - this.force) * 0.15; } // both hands at once are one swing
    const rush = Math.min(MOST, WILD[Math.min(n, WILD.length - 1)] + Math.max(0, this.many - 1.4) * HABIT); o = o < 0 ? Math.max(-this.R.early, o - rush) : Math.min(this.R.late, o + rush); if (begun !== null && n < 2 && begun - (safe < SURE * 1000 - 1 ? Math.max(0, this.d) : 0) > end - safe && begun - Math.max(0, this.d) < end + safe) o = num(o, 1 - safe, safe - 1); // waving is not setting off on green. In a wild rally the camera's delay counts at both ends, or the narrow ring would be narrow on one side only
    this.news += (num(now - t, 0, 420) - this.news) * 0.2; const q = this.first; if (q && q.end !== end) { this.twice += ((q.two ? 1 : 0) - this.twice) * 0.35; this.first = null; } if (at < wide * 0.4) this.first ||= { end }; else if (this.first) this.first.two = true;
    // a really early one may only be the arm going back: the ball is given until the real swing would have shown up
    return { o, d: this.d, raw: t - end, t: Math.min(t, end + this.d + Math.abs(o)), rush, wait: Math.max(0, (at < wide * 0.4 ? end + (this.w && this.twice > 0.2 ? Math.min(PATIENCE, this.d + this.news + 140) : this.w && at < wide ? this.d + 70 : 0) : end - 150) - now) };
  }
  /** A swing the page heard of after the ball had been played: if it was the real one, the racket waits longer next time. */
  more(t, now) { const q = this.first; if (q && Math.abs(t - this.d - q.end) < win(this.w) * 1000) { q.two = true; this.news += (num(now - t, 0, 420) - this.news) * 0.2; } }
  learn(raw) { if (Math.abs(raw - this.d) > 480) return; const l = this.offs; l.push(raw); if (l.length > 9) l.shift(); const m = [...l].sort((a, b) => a - b), mid = (m[(m.length - 1) >> 1] + m[m.length >> 1]) / 2; this.d = Math.round(leanTo(this.d, this.d + (mid - this.d) * (l.length < 4 ? 0.6 : 0.35), this.w)); }
}
export const Z = 6, HALF = 3.6, NET = 0.95, FLOOR = 880, WIND = 230, TOP = 5;

// flight: ms at no force and full force. fb: where on the way it bounces. deep: how far back it is met. arc: height it is given. hop: bounce height. meet: contact height for the receiver. from: contact height for the hitter.
export const KINDS = [
  { id: 'drive', name: 'Drive', flight: [1500, 1080], fb: 0.74, deep: 6.1, arc: 0.7, hop: 0.42, meet: 1.05, from: 1.05, kmh: [80, 170] },
  { id: 'topspin', name: 'Topspin', flight: [1560, 1180], fb: 0.7, deep: 6.5, arc: 1.3, hop: 0.85, meet: 1.35, from: 0.9, kmh: [75, 150] },
  { id: 'slice', name: 'Slice', flight: [1780, 1360], fb: 0.77, deep: 5.4, arc: 0.85, hop: 0.12, meet: 0.75, from: 1.15, kmh: [60, 125] },
  { id: 'lob', name: 'Moonball', flight: [2250, 1950], fb: 0.78, deep: 7.1, arc: 3.7, hop: 1.0, meet: 1.45, from: 0.75, kmh: [40, 85] },
  { id: 'drop', name: 'Drop shot', flight: [1640, 1520], fb: 0.8, deep: 3.1, arc: 1.1, hop: 0.3, meet: 0.8, from: 0.95, kmh: [22, 48] },
  { id: 'smash', name: 'Smash', flight: [1180, 930], fb: 0.68, deep: 6.6, arc: 0.1, hop: 0.75, meet: 1.25, from: 2.35, kmh: [170, 260] },
];
export const [DRIVE, TOPSPIN, SLICE, LOB, DROP, SMASH] = KINDS.map((_, i) => i);
const SERVES = ['Flat serve', 'Kick serve', 'Slice serve', 'Sky serve', 'Sneaky serve', 'Cannon serve'];
/** Super shots, in the order of their numbers. 0 is an ordinary shot. */
export const ELEMENTS = [null, { id: 'fire', name: 'Fireball' }, { id: 'wave', name: 'Tidal wave' }, { id: 'thunder', name: 'Thunder smash' }, { id: 'twist', name: 'Twister' }, { id: 'giant', name: 'Big fat ball' }, { id: 'split', name: 'Which one?!' }];
const SIZE = ['', '', 'Mega ', 'Giga ', 'Cosmic ', 'Ridiculous '];
export const shotName = (s) => (s.bk ? 'Big block' : s.sc ? 'Lucky scoop' : s.so ? 'Soft one' : s.el ? SIZE[Math.min(TOP, s.lv)] + (s.lv > 1 ? ELEMENTS[s.el].name.toLowerCase() : ELEMENTS[s.el].name) : s.serve ? SERVES[s.kind] : KINDS[s.kind].name);
/** The number on the speed gun. Supers stop pretending to be sensible. */
export const kmh = (s) => (s.el ? [0, 320, 640, 1200, 4800, 9999][Math.min(TOP, s.lv)] : Math.round(mix(...KINDS[s.kind].kmh, s.f) * (0.92 + 0.16 * s.q)));

/** Whatever a page sends, only four sane numbers come out, and w if it was swung in front of a camera. */
export const cleanSwing = (e) => ({ x: num(e?.x, -1, 1), y: num(e?.y, -1, 1), f: num(e?.f, 0, 1, 0.5), c: num(e?.c, -1, 1), ...(e?.w && { w: 1 }) });
/** Which shot a swing is: gently up is a lob, up with force or rising is topspin, falling or curved is a slice, down is a smash, gently down is a drop shot. */
export function kindOf({ y, f, c }) {
  if (y > 0.75 && f < 0.6) return LOB; if (y < -0.62) return f > 0.45 ? SMASH : DROP; if (y > 0.3) return TOPSPIN; if (y < -0.25 || Math.abs(c) > 0.45) return SLICE; return DRIVE;
}
/** Which super a swing becomes: up is water, down is lightning, curved is wind, hard and flat is fire. A gentle one with a full meter does something silly. */
export function elementOf({ x, y, f, c }) {
  if (f < 0.32) return Math.abs(x) > 0.5 ? 6 : 5; if (y > 0.7) return 2; if (y < -0.6) return 3; if (Math.abs(c) > 0.35 || y < -0.25) return 4; return 1;
}
/** Clean hit or not, from how far off the perfect moment it was (ms). */
export const quality = (ms, win = WIN) => Math.max(0, 1 - Math.abs(ms) / (win * 1000));
/** Seconds either side of perfect that a camera can still tell apart. Nobody is asked for more as long as one of the two plays in front of one (w, rw), so the green ring never gets narrower than this in the first 15 shots. */
export const SURE = 0.12;
/** Then the rally goes wild, or two good players would never finish: from this shot on the ring gets this much (s) narrower with every shot, down to the least. For both players, whatever they play with. */
export const TIGHT = { from: 16, step: 0.03, least: 0.03 };
export const sure = (rally) => Math.max(TIGHT.least, SURE - Math.max(0, (rally || 0) - TIGHT.from + 1) * TIGHT.step);
const most = (s, m) => (s.w || s.rw ? (s.rally >= TIGHT.from ? 1 - sure(s.rally) / win(1) : Math.min(m, 1 - SURE / win(1))) : m);
/** How clean a hit must be to stand firm against a super. Less than that still saves it, as a block that floats back. Every counter, and a rally that refuses to end, asks for a little more. */
export const blow = (s) => Math.min(most(s, s.rally > 9 ? 0.9 : 0.84), BLOW + (s.lv - 1) * 0.12 + Math.max(0, s.rally - 6) * 0.1);
/**
 * How clean the answer to this ball must be; anything less and it is a winner. For somebody on their feet it is nothing at all in the first six shots (eight for a super): every swing gets the ball back, supers too. After that every shot asks for a little more, so that a point comes to an end.
 * What wins points is what you do next. Blocks and ragged hits cost footing (rv, see makeShot), and against somebody who has lost theirs a great shot gets through. A very long rally asks a little more of both, its balls get faster and go wider (BOLD), and from shot 16 on the ring closes (TIGHT).
 */
export const need = (s) => (s.el ? Math.min(blow(s), Math.max(0, (s.rv || 0) - 1) * 1.3 + Math.max(0, s.rally - 8) * 0.1) : Math.min(most(s, s.rally > 9 ? 0.92 : 0.86), Math.max(0, (s.rv || 0) - WOBBLE) * 1.1 * (0.1 + (s.gr || 0)) + (Math.max(0, s.rally - 6) * 0.05 + Math.max(0, s.rally - 9) * 0.1) * (0.1 + 1.6 * (s.gr || 0)) + Math.max(0, s.rally - 10) * 0.07));
/** From the ninth shot on everybody gets bolder: how much wider the balls go with every shot more, and at the most. */
export const BOLD = [0.05, 0.5];
/** Footing lost by a block, by a ragged hit, and from where on it shows. */
export const BLOCK = 0.9, STUMBLE = 0.55, WOBBLE = 0.8;
/** Seconds either side of perfect in which the ring is green: green always means safe. */
export const green = (s, w) => Math.min(w ? GREEN * 1.2 : GREEN, win(w) * (1 - (s.el ? blow(s) : need(s))));

// The serve: the ball is tossed up again and again until you hit it. Top of the toss is best.
export const TOSS = { lead: 500, top: 650, every: 1750, win: 0.55 };
/** Where the toss is, ms after the serve was called: h 0..1 height, err ms from the perfect moment, up: in the air. */
export function toss(ms, lead = TOSS.lead) { const t = ms - lead; if (t < 0) return { h: 0, err: t - TOSS.top, up: false }; const u = t % TOSS.every, k = u / (TOSS.top * 2); return { h: k < 1 ? 4 * k * (1 - k) : 0, err: u - TOSS.top, up: k < 1 }; }

/**
 * Swing in, shot out. prev: the ball being hit (null on a serve). power: the hitter's meter. lag: how long the news takes to reach the receiver.
 * T is the time from `at` until the receiver should hit it, rel the part of it before the ball leaves the racket on their screen: they first see the wind-up, or the whole super show, and after that always at least FLOOR ms of ball.
 * o: how far off the perfect moment it was (ms, early is minus). A ragged hit has less behind it and is dragged along (early) or pushed back (late); a very ragged one, or a super that was only just blocked, floats back high, slow and short (so): the other one can smash that.
 * w, rw: the hitter and the receiver play in front of a camera. hv, rv: how far the hitter and the receiver are off their feet, 0 is standing firm. Clean hits get you back on them. slow: a kind robot gives you longer.
 */
export function makeShot(sw, { prev = null, q = 0.5, power = 0, rally = 1, lag = 0, o = 0, slow = 1 } = {}) {
  let kind = kindOf(sw), { f } = sw; const serve = !prev, neat = serve ? 1 : Math.min(1, q / 0.45), bk = !!prev?.el && q < blow(prev), so = bk || (!serve && q < 0.2); f *= 0.55 + 0.45 * neat; if (so) { kind = LOB; f *= 0.6; } else if (prev?.so && q >= 0.5 && f > 0.42 && (kind === DRIVE || kind === TOPSPIN)) kind = SMASH; // a floater is there to be put away, with any good hard swing
  if (kind === SMASH && prev && q < (prev.kind === LOB || prev.kind === TOPSPIN ? 0.2 : 0.4)) kind = DRIVE; // a smash needs clean timing, off a low ball most of all
  if (prev) f *= 1 - 0.22 * Math.min(1, Math.abs(prev.tx - prev.rx) / 5); // hit at full stretch, so with less behind it
  const back = prev?.el && q >= COUNTER, el = back || (power >= 1 && q >= 0.45) ? elementOf(sw) : 0, lv = el ? (back ? Math.min(TOP, prev.lv + 1) : 1) : 0;
  if (el) kind = [0, DRIVE, LOB, SMASH, SLICE, DRIVE, DRIVE][el]; const K = KINDS[kind];
  const wide = num(sw.x * 3.1 * (0.5 + 0.5 * neat) + (1 - neat) * 0.6 * Math.sign(sw.x) * (o < 0 ? 1 : -1), -3.1, 3.1), bold = 1 + Math.min(BOLD[1], Math.max(0, rally - 8) * BOLD[0]);
  const s = { kind, el, lv, f, q, serve, fx: prev ? prev.tx : 0, fz: prev ? prev.tz : Z, tx: num(wide * bold, -3.1, 3.1), tz: Math.min(7.2, K.deep + (kind === DROP ? -0.2 : 0.5) * f), rx: prev ? prev.fx * 0.3 : 0 }; if (so) { s.so = 1; s.tz = 5.4; if (bk) s.bk = 1; else if (o > 0) s.sc = 1; }
  if (sw.w) s.w = 1; if (prev?.w) s.rw = 1; s.rv = prev?.hv || 0; s.hv = Math.round(100 * num((prev?.rv || 0) + (bk ? BLOCK + Math.max(0, rally - 6) * 0.4 : (1 - neat) * STUMBLE) - Math.max(0, q - 0.45) * (rally > 8 ? 0.4 : 1.5), 0, 2.5)) / 100;
  s.gr = Math.min(1, q * (0.1 + 0.35 * f + 0.4 * Math.min(1, Math.abs(wide - s.rx) / 3.4) + 0.3 * Math.min(1, Math.abs(s.tz - (prev ? prev.fz : Z)) / 3) + (kind === SMASH ? 0.25 : 0))); // how great a shot it is: clean first of all, then hard, wide and unexpected
  const way = Math.sign(sw.c) || Math.sign(sw.x) || 1; s.cv = el === 4 ? way * 2.2 : kind === SLICE ? way * (0.5 + 1.2 * Math.max(Math.abs(sw.c), 0.4)) : el ? 0 : sw.c * 0.8;
  const mid = (k) => s.fx + (s.tx - s.fx) * k; { const b = Math.sin(Math.PI * K.fb), x = mid(K.fb); s.cv = num(s.cv, (-HALF + 0.15 - x) / b, (HALF - 0.15 - x) / b); } // however much it bends, it lands in
  { const k = s.fz / (s.fz + s.tz) / K.fb, base = K.from + (0.2 - K.from) * k; s.ap = Math.max(el === 2 ? 2.4 : K.arc, (NET + 0.3 - base) / Math.max(0.05, 4 * k * (1 - k))); } // and it always clears the net
  let ms = mix(...K.flight, f) * (1.05 - 0.1 * q) / Math.min(1.42 + Math.min(0.28, Math.max(0, rally - 14) * 0.03), 0.92 + rally * 0.035) * slow + (serve ? 160 : 0); if (el) ms = 1380 - lv * 70; ms = Math.max(el ? 1020 : FLOOR, ms);
  s.rel = Math.round(lag + (el ? (rally > 8 ? 950 : lv < 2 ? 1550 : 1200) : WIND)); s.T = Math.round(s.rel + ms); return s;
}
/** What a hit puts in the power meter: clean timing most of all, then force and long rallies. */
export const gain = (s) => (s.el ? 0 : 0.02 + 0.1 * s.q * s.q + 0.05 * s.f * s.q + Math.min(0.05, s.rally * 0.005));
/** Where the ball is, u from 0 (racket) to 1 (the receiver's racket) and beyond if nobody hits it. z runs from the hitter's side (positive) to the receiver's (negative). */
export function path(s, u, o = {}) {
  const K = KINDS[s.kind], fb = K.fb; o.x = s.fx + (s.tx - s.fx) * u + (u < 1 ? s.cv * Math.sin(Math.PI * u) : -s.cv * Math.PI * (u - 1)); o.z = s.fz - (s.fz + s.tz) * u;
  if (u < fb) { const k = u / fb; o.y = K.from + (0.2 - K.from) * k + 4 * s.ap * k * (1 - k); } else { const k = (u - fb) / (1 - fb), h = K.meet - 0.2, y = 0.2 + h * k + 4 * K.hop * k * (1 - k), end = (h + 4 * K.hop) / (4 * K.hop); o.y = k < end ? y : 0.2 + Math.abs(Math.sin((k - end) * 1.6)) * 0.3 * Math.exp(-(k - end) * 0.5); }
  if (s.el === 4 && u < 0.86) { const e = Math.sin(u / 0.86 * Math.PI) * 0.45, a = u * 26; o.x += Math.cos(a) * e; o.y += Math.sin(a) * e * 0.6; } // the twister corkscrews, but settles before you have to hit it
  o.y = Math.max(0.2, o.y); return o;
}
/** The robot's idea of a good shot: mostly sensible, now and then cheeky. It aims away from you and puts a floater away. L 0..1: how good it is; a gentle one plays slower balls nearer the middle, and does not always see its chance. */
export function robotSwing(prev, power, rnd = Math.random, L = 1) {
  const r = rnd(), side = prev && rnd() < 0.62 ? -Math.sign(prev.fx || 1) : rnd() < 0.5 ? -1 : 1, x = side * (0.2 + 0.75 * rnd()) * (0.25 + 0.75 * L), f = (0.3 + 0.6 * rnd()) * (0.35 + 0.65 * L);
  if (power >= 1) return [{ x: x * 0.6, y: 0, f: 0.9, c: 0 }, { x: x * 0.5, y: 0.95, f: 0.8, c: 0 }, { x: x * 0.6, y: -0.9, f: 0.9, c: 0 }, { x, y: -0.1, f: 0.8, c: side * 0.7 }, { x: x * 0.4, y: 0, f: 0.15, c: 0 }, { x: side * 0.7, y: 0, f: 0.2, c: 0 }][Math.floor(rnd() * 5.5)];
  if (prev?.so && rnd() < 0.35 + 0.6 * L) return { x: -Math.sign(prev.fx || side) * (0.45 + 0.5 * L), y: -0.9, f: 0.6 + 0.15 * rnd() + 0.25 * L, c: 0 }; // somebody only just got it back: no pity
  if (rnd() > 0.25 + L) return { x, y: r < 0.7 ? 0.05 : 0.5, f, c: 0 }; const high = prev && (prev.kind === LOB || prev.kind === TOPSPIN);
  if (r < (high ? 0.45 : 0.08)) return { x, y: -0.9, f: 0.6 + 0.35 * rnd(), c: 0 }; if (r < 0.55) return { x, y: 0.05, f, c: 0 }; if (r < 0.72) return { x, y: 0.5, f, c: 0 }; if (r < 0.86) return { x, y: -0.4, f, c: side * 0.6 }; if (r < 0.94) return { x: x * 0.7, y: 0.95, f: f * 0.6, c: 0 }; return { x, y: -0.9, f: 0.25, c: 0 };
}
/** In front of a camera more balls come back, because nobody is asked for more than a camera can see (SURE). So there the robot fails less often (CALM), and only from shot 13 on a little more with every shot (LONG), so that a very long rally ends with a winner. */
const CALM = 0.6, LONG = 0.01;
/** How likely the robot is to fail against this ball. Great shots and supers beat it, most of all when it is off its feet; so do long rallies in the end. */
export const robotMiss = (s, rally, L = 1) => (0.02 - 0.016 * L + (s.gr || 0) * (0.18 - 0.155 * L) + rally * (0.004 - 0.0035 * L) + Math.max(0, (s.rv || 0) - WOBBLE) * 0.12 + (s.el ? 0.13 - 0.12 * L + 0.03 * s.lv * (1 - 0.7 * L) : 0)) * (s.w ? CALM : 1) + (s.w ? Math.max(0, rally - 12) * LONG : 0);
/** How good the robot should be against this player: it watches how clean and how hard they hit, and digs in when it is behind (lead: how far the player is ahead). It never eases off because somebody is losing: a point against it is always earned. */
export const robotLevel = (skill, lead) => num((skill - 0.48) * 2.2 + Math.max(0, lead) * 0.08, 0, 1);
