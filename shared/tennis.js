// Tennis: the rules of the swing. The server and the page both use this file, so a swing always becomes the same shot on both screens.
// A swing is four numbers: x (left to right, -1..1), y (down to up, -1..1), f (force, 0..1) and c (how much it curved, -1..1). When it happened decides how clean the hit is.
export const num = (v, a, b, d = 0) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const mix = (a, b, k) => a + (b - a) * k;
export const WIN_POINTS = 5;
/** Seconds either side of the perfect moment: still a hit / the ring is green / a super knocks you over beyond this quality / a super goes back even bigger above this one. */
export const WIN = 0.31, GREEN = 0.2, BLOW = 0.3, COUNTER = 0.62;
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
export const shotName = (s) => (s.el ? SIZE[Math.min(TOP, s.lv)] + (s.lv > 1 ? ELEMENTS[s.el].name.toLowerCase() : ELEMENTS[s.el].name) : s.serve ? SERVES[s.kind] : KINDS[s.kind].name);
/** The number on the speed gun. Supers stop pretending to be sensible. */
export const kmh = (s) => (s.el ? [0, 320, 640, 1200, 4800, 9999][Math.min(TOP, s.lv)] : Math.round(mix(...KINDS[s.kind].kmh, s.f) * (0.92 + 0.16 * s.q)));

/** Whatever a page sends, only four sane numbers come out. */
export const cleanSwing = (e) => ({ x: num(e?.x, -1, 1), y: num(e?.y, -1, 1), f: num(e?.f, 0, 1, 0.5), c: num(e?.c, -1, 1) });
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
/** How clean a hit must be to send a super back. Every counter, and a rally that refuses to end, asks for a little more, so even two perfect players finish. */
export const blow = (s) => Math.min(0.74, BLOW + (s.lv - 1) * 0.09 + Math.max(0, s.rally - 9) * 0.03);
/** Seconds either side of perfect in which the ring is green: green always means safe. */
export const green = (s) => (s.el ? Math.min(GREEN, WIN * (1 - blow(s))) : GREEN);

// The serve: the ball is tossed up again and again until you hit it. Top of the toss is best.
export const TOSS = { lead: 500, top: 650, every: 1750, win: 0.55 };
/** Where the toss is, ms after the serve was called: h 0..1 height, err ms from the perfect moment, up: in the air. */
export function toss(ms, lead = TOSS.lead) { const t = ms - lead; if (t < 0) return { h: 0, err: t - TOSS.top, up: false }; const u = t % TOSS.every, k = u / (TOSS.top * 2); return { h: k < 1 ? 4 * k * (1 - k) : 0, err: u - TOSS.top, up: k < 1 }; }

/**
 * Swing in, shot out. prev: the ball being hit (null on a serve). power: the hitter's meter. lag: how long the news takes to reach the receiver.
 * T is the time from `at` until the receiver should hit it, rel the part of it before the ball leaves the racket on their screen: they first see the wind-up, or the whole super show, and after that always at least FLOOR ms of ball.
 */
export function makeShot(sw, { prev = null, q = 0.5, power = 0, rally = 1, lag = 0 } = {}) {
  let kind = kindOf(sw), { f } = sw; const serve = !prev;
  if (kind === SMASH && prev && prev.kind !== LOB && prev.kind !== TOPSPIN && q < 0.4) kind = DRIVE; // a smash off a low ball needs clean timing
  if (prev) f *= 1 - 0.22 * Math.min(1, Math.abs(prev.tx - prev.rx) / 5); // hit at full stretch, so with less behind it
  const back = prev?.el && q >= COUNTER, el = back || (power >= 1 && q >= 0.45) ? elementOf(sw) : 0, lv = el ? (back ? Math.min(TOP, prev.lv + 1) : 1) : 0;
  if (el) kind = [0, DRIVE, LOB, SMASH, SLICE, DRIVE, DRIVE][el]; const K = KINDS[kind];
  const s = { kind, el, lv, f, q, serve, fx: prev ? prev.tx : 0, fz: prev ? prev.tz : Z, tx: sw.x * 3.1, tz: Math.min(7.2, K.deep + (kind === DROP ? -0.2 : 0.5) * f), rx: prev ? prev.fx * 0.3 : 0 };
  const way = Math.sign(sw.c) || Math.sign(sw.x) || 1; s.cv = el === 4 ? way * 2.2 : kind === SLICE ? way * (0.5 + 1.2 * Math.max(Math.abs(sw.c), 0.4)) : el ? 0 : sw.c * 0.8;
  const mid = (k) => s.fx + (s.tx - s.fx) * k; { const b = Math.sin(Math.PI * K.fb), x = mid(K.fb); s.cv = num(s.cv, (-HALF + 0.15 - x) / b, (HALF - 0.15 - x) / b); } // however much it bends, it lands in
  { const k = s.fz / (s.fz + s.tz) / K.fb, base = K.from + (0.2 - K.from) * k; s.ap = Math.max(el === 2 ? 2.4 : K.arc, (NET + 0.3 - base) / Math.max(0.05, 4 * k * (1 - k))); } // and it always clears the net
  let ms = mix(...K.flight, f) * (1.05 - 0.1 * q) / Math.min(1.35, 1 + rally * 0.018) + (serve ? 160 : 0); if (el) ms = 1380 - lv * 70; ms = Math.max(el ? 1020 : FLOOR, ms);
  s.rel = Math.round(lag + (el ? (lv > 1 ? 1200 : 1550) : WIND)); s.T = Math.round(s.rel + ms); return s;
}
/** What a hit puts in the power meter: clean timing most of all, then force and long rallies. */
export const gain = (s) => (s.el ? 0 : 0.045 + 0.075 * s.q + 0.035 * s.f + Math.min(0.06, s.rally * 0.006));
/** Where the ball is, u from 0 (racket) to 1 (the receiver's racket) and beyond if nobody hits it. z runs from the hitter's side (positive) to the receiver's (negative). */
export function path(s, u, o = {}) {
  const K = KINDS[s.kind], fb = K.fb; o.x = s.fx + (s.tx - s.fx) * u + (u < 1 ? s.cv * Math.sin(Math.PI * u) : -s.cv * Math.PI * (u - 1)); o.z = s.fz - (s.fz + s.tz) * u;
  if (u < fb) { const k = u / fb; o.y = K.from + (0.2 - K.from) * k + 4 * s.ap * k * (1 - k); } else { const k = (u - fb) / (1 - fb), h = K.meet - 0.2, y = 0.2 + h * k + 4 * K.hop * k * (1 - k), end = (h + 4 * K.hop) / (4 * K.hop); o.y = k < end ? y : 0.2 + Math.abs(Math.sin((k - end) * 1.6)) * 0.3 * Math.exp(-(k - end) * 0.5); }
  if (s.el === 4 && u < 0.86) { const e = Math.sin(u / 0.86 * Math.PI) * 0.45, a = u * 26; o.x += Math.cos(a) * e; o.y += Math.sin(a) * e * 0.6; } // the twister corkscrews, but settles before you have to hit it
  o.y = Math.max(0.2, o.y); return o;
}
/** The robot's idea of a good shot: mostly sensible, now and then cheeky. It aims away from you and lobs when it is in trouble. */
export function robotSwing(prev, power, rnd = Math.random) {
  const r = rnd(), side = prev && rnd() < 0.62 ? -Math.sign(prev.fx || 1) : rnd() < 0.5 ? -1 : 1, x = side * (0.2 + 0.75 * rnd()), f = 0.3 + 0.6 * rnd();
  if (power >= 1) return [{ x: x * 0.6, y: 0, f: 0.9, c: 0 }, { x: x * 0.5, y: 0.95, f: 0.8, c: 0 }, { x: x * 0.6, y: -0.9, f: 0.9, c: 0 }, { x, y: -0.1, f: 0.8, c: side * 0.7 }, { x: x * 0.4, y: 0, f: 0.15, c: 0 }, { x: side * 0.7, y: 0, f: 0.2, c: 0 }][Math.floor(rnd() * 5.5)];
  const high = prev && (prev.kind === LOB || prev.kind === TOPSPIN);
  if (r < (high ? 0.45 : 0.08)) return { x, y: -0.9, f: 0.6 + 0.35 * rnd(), c: 0 }; if (r < 0.55) return { x, y: 0.05, f, c: 0 }; if (r < 0.72) return { x, y: 0.5, f, c: 0 }; if (r < 0.86) return { x, y: -0.4, f, c: side * 0.6 }; if (r < 0.94) return { x: x * 0.7, y: 0.95, f: f * 0.6, c: 0 }; return { x, y: -0.9, f: 0.25, c: 0 };
}
/** How likely the robot is to fail against this ball. Good shots, wide shots and supers beat it; so do long rallies in the end. */
export const robotMiss = (s, rally) => 0.05 * s.f * s.q + [0, 0.02, 0.03, 0, 0.07, 0.1][s.kind] * (0.4 + 0.6 * s.q) + Math.min(0.09, Math.abs(s.tx - s.fx * 0.3) * 0.022) + rally * 0.005 + (s.el ? 0.12 + 0.06 * s.lv : 0);
