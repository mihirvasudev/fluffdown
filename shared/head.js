// Steering with your head: turn it a little and the view turns, tip it and you look up or down, lean in and you walk. Six points of a face go in, three calm numbers come out.
// x runs to the player's right on the mirrored picture, y runs up, both in picture heights. Nothing here ever sees the picture itself, and nothing is kept.
/**
 * HOW IT FEELS. Every angle, speed and threshold of head, aim and punch is in this one table, so that "too twitchy" or "too lazy" is a change of one number here.
 * Angles in degrees, distances in centimetres, times in seconds, unless it says otherwise.
 */
export const FEEL = {
  // Turning the view. A smaller `start` reacts to less, a smaller `full` reaches top speed sooner, a bigger `curve` is gentler near the start.
  turn: { start: 8, stop: 6, full: 24, curve: 1.4 },
  // Looking up and down.
  nod: { start: 7.5, stop: 5.5, full: 21, curve: 1.3 },
  // Walking. How much bigger (in) or smaller (out) the face looks than at rest: 0.07 is about 4 cm for somebody sitting 60 cm away. `least` is the walking speed right at the start, so a step is a step and never a creep.
  lean: { in: { start: 0.07, stop: 0.045, full: 0.2 }, out: { start: 0.07, stop: 0.045, full: 0.18 }, least: 0.4, back: 0.62, sure: 0.35 }, // sure: a face that was just hidden, or has a hand at it, has to be clear for this long before leaning starts to walk // back: once the lean has shrunk to this part of its deepest and is still shrinking, stop at once
  // Coming back to the middle people swing a little past it: for `time` seconds the other side needs this many degrees more.
  rebound: { time: 0.4, extra: 5 },
  ahead: 0.06, // on the way back to the middle, look this far ahead, so the view stops when you face the screen and not after
  sideways: 0.5, // sliding sideways on a chair also shows the camera another side of the face: this part of it is taken off (0 = none, 1 = as if the head never follows the screen)
  unsure: 0.3, // and this much of it widens the resting zone
  smooth: { angle: [1.7, 0.05], size: [1.3, 9] }, // steadiness at rest, and how quickly that gives way when you move
  ease: 0.045, // the last softening of the three numbers
  hold: 0.2, wait: 0.45, fade: 0.11, gone: 0.6, // face lost: hold, then ease to nothing, then say that there is no head. wait: a busy computer has just not looked yet, that is no reason to stop
  learn: { time: 0.8, least: 5, steadyAngle: 3, steadySize: 0.03, atMost: 2.6 }, // finding out how you sit
  settle: { angle: 9, size: 14, part: 0.75 }, // while you rest, "the middle" follows this slowly, and only within this part of the resting zone
  // Nobody means to spin or walk for ever. After this long without a change the middle creeps over; the old middle is kept and comes back the moment you do.
  stuck: { turn: 4.5, lean: 12, pace: 0.9, early: 1.3, soon: 2.6, young: 12, sat: 2.8 }, // sat: leaning back this long means that you sat back in your chair: that is the new middle, at once // early: if you were looking away while it learned your middle, it notices this soon, or `soon` if that is not certain, as long as it learned less than `young` seconds ago
  // ---- the hand ----
  // Where the hand is comfortable: this far to its own side of the face and below it, and this far each way to reach the edges of the screen.
  box: { out: 24, down: 13.5, wide: 16, high: 11, least: 7.5, edge: 0.07, low: -0.85, slide: { after: 0.5, time: 1.5, rest: -0.35, most: 16 } }, // least: never smaller than this; edge: this part of the picture's height at its rim is too close to the rim to track a hand. low: below this part of the box a hand rests and hardly points. slide: a hand that rests below the box for so long takes the box down with it, this slowly, until it is a little below the middle, at most so many cm; a hand above the box pushes it back up
  lend: { wait: 0.3, again: 0.15, within: 1 }, // the raised hand points at nobody, but somebody is in sight: after so many seconds the head aims (again: when it did so only a moment ago, within so many seconds). The hand has the aim back at once when it points at somebody
  follow: { cm: 4, size: 0.12, time: 0.45 }, // the box stays where it is until the body has really moved this far
  aim: { still: 1.1, quick: 2.6, blend: 0.16, glide: 0.09 }, // still: lower is steadier; quick: higher follows a fast hand more closely; blend: a new hand or a new box takes over this softly
  up: { cm: 34, less: 5, after: 0.1 }, // a hand counts as raised if it is less than this far below the face
  both: { time: 0.25, pace: 34, level: 26, face: 300, after: 600, push: { r: 0.9, apart: 170, wait: 200, show: 260, once: 2500, with: [3, 40, 0.4] } }, // push: two open hands thrust forward together are the sign as well: each as clear as this part of a punch, started at most so many ms apart, the later one seen at most so many ms after the other; it shows for so long, and holding them up afterwards is not a second one for so long. with: while the other hand comes along by so many cm, so fast, as this part of a punch, the first one is no jab // after: for so many ms after a spell a hand that vanishes has only been put down, and is no punch // both hands up, this still (cm a second), this long, and not at the face for this many ms: glasses, hair and a yawn are no spell
  stranger: 0.62, // a hand smaller than this part of what fits the player's head belongs to somebody walking past behind
  // A thrust at the camera: this much nearer, this fast, in one go. Whatever else moved with it must be small.
  // Seen from close by the hand gets bigger by a lot (`near`), from far away only by a little, so there it has to come further and faster (`far`).
  punch: { grow: 0.12, cm: 7, speed: 95, sure: 3.1, far: { from: 120, grow: 0.15, cm: 11, speed: 130 }, gone: [7, 7, 14, 2.3], place: { from: 100, ms: 210, long: 70, b: 1.7, cm: 7, grow: 1.03 }, cut: { grow: 1.1, cm: 3.5, speed: 60, jump: 1.18 }, blind: { grow: 1.15, cm: 5, speed: 90, jump: 1.3 }, wide: { from: 85, to: 140, grow: [0.25, 0.12], cm: [11, 7], speed: [120, 95], stray: [2, 3], lean: [0.12, 0.35], seen: [0.3, 0.4] }, rise: 5, two: [5, 60, 0.9], own: { part: 0.9, more: 1.1, first: 1, most: 1.3 }, most: 700, scratch: 165, stray: 3, lean: 0.35, within: 0.36, young: 0.28, rest: 0.42, back: 0.45 }, // wide: how much bigger, how many cm nearer, how fast and how straight a thrust has to be, from close to the camera (from, cm) to further away (to): close by, a hand that only aims already grows by a fifth. own: and clearly more than this player's own aiming (more times the strongest tenth, part, of its last half minute; first: before that is known; most: never more than this). rise, two: if the other hand comes up so many cm, or forward so many cm and so fast, both together are a spell and nobody punches. place: from this distance on, so long, and within so many cm, a lot moves at a hand that stays (and looks a little bigger); gone: the hand vanished, and it still moves this much there: at most this many cm to the side, below and above, and this many times more than usual; scratch: the speed it takes straight after touching the face; cut: the hand left the picture in the middle of it, and something moved there; blind: the same when no motion eyes can tell; noise: how many times the hand's usual flicker it must beat; stray: cm it may wander meanwhile
  // The same while there is somebody to punch (hands.expect(1), see shared/hands.js): these numbers take over from the ones above. Pairs are [close to the camera, further away], between `from` and `to` cm.
  near: {
    spare: 0.6, soon: 0.35, cone: 1.25, // who counts: within a punch's reach and this many metres more, or there in this many seconds, this far (radians) to either side
    keep: 0.9, fade: 0.5, // remembered for this long after the last one has left, then fading
    from: 70, to: 105, grow: [0.2, 0.11], cm: [8, 5], speed: [100, 70], sure: 2.2, stray: 4, lean: 0.4, seen: 0.5, young: 0.12, // as in punch
    body: 0.4, // from further away, only this part of "the whole person is coming closer" is taken off: a small face flickers
    alone: 1.5, // from further away, one single bigger picture has to be this clear
    scratch: 18, // a hand this many cm in front of the face is not touching it
    pair: 9, // the other hand went this many cm at the same time: a spell
    place: { from: 100, b: 1.5, long: 40, cm: 8, grow: 1 }, gone: { b: 1.2, ms: 60, still: 1.7, wild: 4, side: 0 }, // wild: the hand vanished while so many times more than usual moved, going sideways
    swing: { cm: 28, within: 0.2 },
    quick: { cm: [20, 20], speed: 110, within: 0.3, b: 1.6, high: 0.8, steep: 1.2, down: 0.6, jump: [12, 900], far: 3.6 }, // a hand that went so many cm, forwards and across together, at this many cm a second. high: up and down counts less; steep, down: mostly up or down is no punch; jump: how far a hand may go between two pictures (cm, and cm a second); far: the same in hand lengths
    came: { b: 2, cm: 42, low: 26, arm: 45, rise: 13 }, // a hand that shows up this far in front of the face, at most `arm` cm below it, is a punch out of the lap. One that has just come up by `rise` cm while the other is up is the second hand of a spell
  },
  // Nobody near, and still a clear punch: r times what a thrust needs, the picture moves b times more than usual, and the hand is this many cm in front of the face. First number: the face is closer than `close` cm.
  clear: { close: 130, r: [1.5, 1], b: [3, 2], cm: 40 },
  // A swing: far more than any re-aiming.
  swing: { cm: 37, within: 0.17, flat: 1.6, alone: 0.9 }, // alone: two changes of direction within this time are waving
};
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), D = Math.PI / 180, mid = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length >> 1; return s.length % 2 ? s[n] : (s[n - 1] + s[n]) / 2; };
/** Where the six points sit on an ordinary head, in cm from the middle between the ears: right eye, left eye, nose, mouth, right ear, left ear (the order of MediaPipe's face detector). */
export const SKULL = [[3.15, 2.6, 8.2], [-3.15, 2.6, 8.2], [0, -1.8, 12], [0, -5.4, 10], [7.2, 0, 0], [-7.2, 0, 0]];
const TRUST = [1, 1, 1.1, 0.8, 0.8, 0.8];
// The best fit of that head to six points is a fixed matrix, worked out once.
const { C, Q } = (() => {
  const w = TRUST.reduce((a, b) => a + b), C = [0, 1, 2].map((k) => SKULL.reduce((s, p, i) => s + p[k] * TRUST[i], 0) / w), X = SKULL.map((p) => p.map((v, k) => v - C[k])), S = [0, 1, 2].map((a) => [0, 1, 2].map((b) => X.reduce((s, p, i) => s + p[a] * p[b] * TRUST[i], 0)));
  const [[a, b, c], [d, e, f], [g, h, i]] = S, det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), I = [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map((r) => r.map((v) => v / det));
  return { C, Q: X.map((p, n) => I.map((r) => (r[0] * p[0] + r[1] * p[1] + r[2] * p[2]) * TRUST[n])) };
})();
const W = TRUST.reduce((a, b) => a + b), unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-9; return [v[0] / l, v[1] / l, v[2] / l]; };
/** The nearest proper set of right-angled axes to a measured right and up. */
function axes(a, b) { const u = unit(a), v = unit(b), p = unit(u.map((q, k) => q + v[k])), q = unit(u.map((r, k) => r - v[k])), X = p.map((r, k) => (r + q[k]) * Math.SQRT1_2), Y = p.map((r, k) => (r - q[k]) * Math.SQRT1_2); return [X, Y, [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]]; }
/**
 * Six points -> a head: x, y (the middle between the ears, so turning hardly moves it), s (picture heights for one cm), yaw (+ to the player's right), pitch (+ up), roll, and the turned axes R.
 * Using all six at once keeps size and turning apart, and a wild guess for a hidden ear does little harm. Returns null for something that cannot be a face.
 */
export function readFace(P) {
  if (!P || P.length < 6) return null; if (P[0].x < P[1].x && P[4].x < P[5].x) P = [P[1], P[0], P[2], P[3], P[5], P[4]]; // somebody else's idea of left and right
  let mx = 0, my = 0; for (let i = 0; i < 6; i++) { if (!(Math.abs(P[i].x) < 9 && Math.abs(P[i].y) < 9)) return null; mx += P[i].x * TRUST[i]; my += P[i].y * TRUST[i]; } mx /= W; my /= W;
  const a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { a[k] += (P[i].x - mx) * Q[i][k]; b[k] += (P[i].y - my) * Q[i][k]; }
  const la = Math.hypot(...a), lb = Math.hypot(...b), s = (la + lb) / 2; if (!(s > 0.0008) || la > lb * 2.2 || lb > la * 2.2) return null;
  const R = axes(a, b), [X, Y, Z] = R;   if (Z[2] < 0.2) return null; return { x: mx - s * (X[0] * C[0] + X[1] * C[1] + X[2] * C[2]), y: my - s * (Y[0] * C[0] + Y[1] * C[1] + Y[2] * C[2]), s, yaw: Math.atan2(X[2], Z[2]) / D, pitch: Math.asin(cl(Y[2], -1, 1)) / D, roll: Math.atan2(-X[1], Y[1]) / D, R };
}
/** The same six points out of a whole body's 33. */
export const faceOf = (l) => [l[5], l[2], l[0], { x: (l[9].x + l[10].x) / 2, y: (l[9].y + l[10].y) / 2 }, l[8], l[7]];
/** Which way head A looks, seen from head B's own middle: [right, up] in degrees. Tipping an ear to the shoulder changes neither, and a camera far above or below does not matter. */
export function between(A, B) { const f = [A.R[0][2], A.R[1][2], A.R[2][2]], d = (k) => B.R[0][k] * f[0] + B.R[1][k] * f[1] + B.R[2][k] * f[2]; return [Math.atan2(d(0), d(2)) / D, Math.asin(cl(d(1), -1, 1)) / D]; }
/** How far the picture reaches: one cm at a distance of one cm, in picture heights. Laptops and phones see about 55 to 60 degrees along the long side. */
export const lens = (a) => 0.9 * Math.max(a || 1.333, 1);
/** Very steady when still, very quick when moving. */
export class Calm { constructor([min, beta]) { this.m = min; this.b = beta; this.d = 0; } reset() { this.x = undefined; this.d = 0; } f(x, dt) { if (this.x === undefined) return (this.x = x); const al = (c) => 1 / (1 + 1 / (6.283 * c * dt)); this.d += ((x - this.x) / dt - this.d) * al(1.4); return (this.x += (x - this.x) * al(this.m + this.b * Math.abs(this.d))); } }
const blend = (A, B, k) => axes(...[0, 1].map((i) => A[i].map((v, n) => v + (B[i][n] - v) * k)));

export class Head {
  constructor() { this.raw = { yaw: 0, pitch: 0, roll: 0, size: 0, x: 0, y: 0, cm: 0, learned: 0 }; this.reset(); }
  /** Forget how this person sits, and learn it again within a second. */
  reset() {
    Object.assign(this, { ok: false, turn: 0, nod: 0, lean: 0, to: [0, 0, 0], face: null, place: null, at: -1e9, tickAt: 0, odd: null, first: null, look: [], homes: {}, src: 'face', a: 1.333, gap: 0.07, best: 0, pace: 0, blind: false, wasTurn: [0, -1e9], turnT: 0, leanT: 0, steady: null, still: null, r1: undefined, clearT: -1e9, handT: -1e9, backT: 0, sizes: [] }); Object.assign(this.raw, { yaw: 0, pitch: 0, roll: 0, size: 0, learned: 0 });
    this.fy = new Calm(FEEL.smooth.angle); this.fp = new Calm(FEEL.smooth.angle); this.fs = new Calm(FEEL.smooth.size);
  }
  /** The middle: how this person's head is when it faces the screen. Each way of finding a face has its own, because no two of them put the points in quite the same place. */
  get home() { return this.homes[this.src]; }
  /** One look. P: six points in the mirrored picture, or null when nobody was found. a: how wide the picture is for its height. src: who found them. */
  see(P, t, a = 1.333, src = 'face') {
    const f = readFace(P); this.a = a; this.blind = !f; if (!f) return this.tick(t); const dt = cl((t - this.at) / 1000, 0.01, 0.4), away = t - this.at, old = this.face;
    // A head cannot jump. One wild reading is dropped; if the next one agrees with it, it was true after all.
    const wild = (p, q) => Math.hypot(p.x - q.x, p.y - q.y) / q.s > 9 + 130 * dt || Math.abs(Math.log(p.s / q.s)) > 0.12 + 1.3 * dt || Math.hypot(p.yaw - q.yaw, p.pitch - q.pitch) > 12 + 190 * dt;
    if (old && away < 700 && src === this.src && wild(f, old) && !(this.odd && !wild(f, this.odd))) { this.odd = f; return this.tick(t); } const jumped = !!this.odd; this.odd = null;
    if (src !== this.src) { this.src = src; this.fy.reset(); this.fp.reset(); this.fs.reset(); this.look = []; }
    if (away > Math.max(260, this.gap * 2600)) this.clearT = t; if (away < 900) this.gap += (away / 1000 - this.gap) * 0.2; this.face = f; this.at = t; this.place = f; const R = this.raw; Object.assign(R, { x: f.x, y: f.y, roll: f.roll, cm: lens(a) / f.s });
    if (away > 1500 && this.home && Math.abs(Math.log(f.s / this.home.s)) > 0.3) { this.homes = {}; this.look = []; } // somebody else sat down, or the phone was put somewhere else
    if (!this.home) { this.learn(f, t); if (!this.home) return this.tick(t); } if (away > 500 || jumped) { this.fy.reset(); this.fp.reset(); this.fs.reset(); }
    this.ok = true; const n = this.home, [y0, p0] = between(f, n), L = lens(a), ray = (v, o) => (Math.atan2(v, L) - Math.atan2(o, L)) / D, ax = ray(f.x - a / 2, n.x - a / 2), ay = ray(f.y - 0.5, n.y - 0.5), yr = y0 - ax * FEEL.sideways, pr = p0 - ay * FEEL.sideways, lr = Math.log(f.s / n.s);
    const y = this.fy.f(yr, dt), p = this.fp.f(pr, dt), l = this.fs.f(lr, dt), rate = [this.r1 === undefined ? 0 : (yr - this.r1) / dt, (pr - this.r2) / dt, (lr - this.r3) / dt]; this.r1 = yr; this.r2 = pr; this.r3 = lr; this.pace += (rate[2] * R.cm - this.pace) * (1 - Math.exp(-dt / (rate[2] * R.cm > this.pace ? 0.09 : 0.2))); R.yaw = y; R.pitch = p; R.size = l;
    const [T, N, E] = [FEEL.turn, FEEL.nod, FEEL.lean], [t0, n0, e0] = this.to, lk = Math.abs(l);
    // ---- turn ---- leaning in also makes every wobble a little bigger, sliding sideways makes us less sure
    const recent = t - this.wasTurn[1] < FEEL.rebound.time * 1000 ? this.wasTurn[0] : 0, more = Math.abs(ax) * FEEL.unsure + lk * 6; if (t0) this.wasTurn = [Math.sign(t0), t];
    this.to[0] = curve(back(y, yr, rate[0]), T, t0, more + (recent && Math.sign(y) === -recent ? FEEL.rebound.extra : 0)); this.to[1] = curve(back(p, pr, rate[1]), N, n0, Math.abs(ay) * FEEL.unsure + lk * 22 + Math.abs(y) * 0.12);
    // ---- lean ---- a turned head looks a little smaller or bigger, so that counts for less
    const side = l > 0 ? E.in : E.out, un = Math.max(0, Math.abs(y) - 8) * 0.0022; if (Math.sign(l) !== Math.sign(this.best) || lk > Math.abs(this.best)) this.best = l; else this.best *= Math.exp(-dt / 4);
    const home = rate[2] * Math.sign(l) < -0.1, near = Math.min(lk, home ? Math.max(0, lr * Math.sign(l)) : lk), going = e0 && Math.sign(e0) === Math.sign(l), left = home && near < Math.abs(this.best) * E.back;
    this.to[2] = near > (going ? side.stop : side.start) + un && !left && !(home && !going) && (going || t - Math.max(this.clearT, this.handT) > E.sure * 1000) ? Math.sign(l) * (E.least + (1 - E.least) * cl((near - side.start) / (side.full - side.start), 0, 1)) : 0;
    this.middle(f, t, dt, y, p, l); this.tick(t);
  }
  /** The first second: wait for a quiet moment and take the middle of it. */
  learn(f, t) {
    const G = FEEL.learn, q = this.look; if (!q.length) this.first = t; q.push([t, f]); const need = Math.abs(f.yaw) > 22 ? G.time * 1.8 : G.time; while (q.length > G.least && t - q[1][0] > need * 1000) q.shift(); this.raw.learned = cl((t - this.first) / 1000 / G.time, 0, 0.95);
    if (q.length < G.least || t - q[0][0] < need * 850) return; const of = (k) => mid(q.map((e) => e[1][k])), off = (k, m) => mid(q.map((e) => Math.abs(e[1][k] - m))), yaw = of('yaw'), pitch = of('pitch'), s = of('s');
    if ((off('yaw', yaw) > G.steadyAngle || off('pitch', pitch) > G.steadyAngle || off('s', s) / s > G.steadySize || Math.abs(q[0][1].yaw - f.yaw) > G.steadyAngle * 2.5) && t - this.first < G.atMost * 1000) return;
    this.homes[this.src] = { R: axes(...[0, 1].map((i) => [0, 1, 2].map((n) => mid(q.map((e) => e[1].R[i][n]))))), x: of('x'), y: of('y'), s, t, off: Math.hypot(yaw, pitch) }; this.raw.learned = 1; this.r1 = undefined; this.r2 = this.r3 = 0; this.best = 0; this.fy.reset(); this.fp.reset(); this.fs.reset();
  }
  /** The middle follows how you sit, slowly, and never while you are steering. */
  middle(f, t, dt, y, p, l) {
    const h = this.home, S = FEEL.settle, K = FEEL.stuck, step = (k, ks) => { h.R = blend(h.R, f.R, k); h.x += (f.x - h.x) * k; h.y += (f.y - h.y) * k; h.s += (f.s - h.s) * (ks ?? k); };
    if (h.old) { const [a, b] = between(f, h.old), c = Math.abs(Math.log(f.s / h.old.s)); const [a2, b2] = between(f, h), w = Math.hypot(a, b) + c * 60, w2 = Math.hypot(a2, b2) + Math.abs(Math.log(f.s / h.s)) * 60; if (Math.hypot(a, b) < FEEL.turn.start && c < FEEL.lean.in.start && w < w2 * 0.7) { if ((h.oldT = (h.oldT || 0) + dt) > 0.12) { this.homes[this.src] = h.old; this.fy.reset(); this.fp.reset(); this.fs.reset(); this.r1 = undefined; this.r2 = this.r3 = 0; this.to.fill(0); this.best = 0; return; } } else h.oldT = 0; }
    const [a, b, c] = this.to, keep = () => { h.old ||= { R: h.R, x: h.x, y: h.y, s: h.s, t: h.t, off: h.off }; };
    // steady means: the head itself has not moved since
    const A = a || b, st = this.steady; if (!st || (!st.on && Math.hypot(st.y - y, st.p - p) > 4.5) || Math.sign(A) !== st.a) this.steady = { y, p, a: Math.sign(A), t }; const sl = this.still; if (!sl || (!sl.on && Math.abs(sl.l - l) > 0.03) || Math.sign(c) !== sl.c) this.still = { l, c: Math.sign(c), t };
    // looking away while it learned: now the face is clearly straighter to the camera than the middle is
    const straight = Math.hypot(f.yaw, f.pitch), wrong = A && !h.old && t - h.t < K.young * 1000 && straight < h.off - 8; if (wrong && t - this.steady.t > K.early * 1000) { this.homes[this.src] = null; this.look = []; this.to.fill(0); this.steady = null; return; }
    // sitting back in the chair: nobody walks backwards for this long, so take over the new place in one go. Coming forward again brings the old middle back
    if (c < 0) { this.backT += dt; this.sizes.push(f.s); if (this.sizes.length > 9) this.sizes.shift(); if (this.backT > K.sat) { keep(); h.s = mid(this.sizes); h.x = f.x; h.y = f.y; this.fs.reset(); this.r3 = 0; this.best = 0; this.to[2] = 0; this.backT = 0; this.sizes = []; return; } } else { this.backT = 0; this.sizes = []; }
    if (A && t - this.steady.t > (t - h.t < K.young * 1000 ? K.soon : K.turn) * 1000) { this.steady.on = true; keep(); step(1 - Math.exp(-dt / K.pace), 0); return; } if (c && t - this.still.t > K.lean * 1000) { this.still.on = true; keep(); h.s += (f.s - h.s) * (1 - Math.exp(-dt / K.pace)); return; }
    if (a || b || c) return; const zone = (v, k) => Math.abs(v) < k * S.part; if (zone(y, FEEL.turn.start) && zone(p, FEEL.nod.start) && zone(l, FEEL.lean.in.start)) step(1 - Math.exp(-dt / S.angle), 1 - Math.exp(-dt / S.size));
  }
  /** Call as often as you like: it only moves time along. */
  tick(t) {
    const dt = cl((t - this.tickAt) / 1000, 0, 0.1); this.tickAt = t; const away = (t - this.at) / 1000, late = this.blind ? FEEL.hold + Math.min(0.15, this.gap) : cl(this.gap * 2.2, FEEL.wait, 0.9), k = away > late ? 1 - Math.exp(-dt / FEEL.fade) : 1 - Math.exp(-dt / FEEL.ease); if (away > late) this.to.fill(0);
    if (away > late) this.pace = 0; if (away > Math.max(FEEL.gone, this.gap * 2.6)) { this.ok = false; this.place = null; this.odd = null; }
    const go = (v, w) => { const n = v + (w - v) * k; return Math.abs(n) < 0.02 && !w ? 0 : n; }; this.turn = go(this.turn, this.to[0]); this.nod = go(this.nod, this.to[1]); this.lean = !this.to[2] && away <= late ? 0 : go(this.lean, this.to[2]);
  }
}
/** On the way back to the middle: believe the newest reading, and look a little ahead. */
function back(v, raw, rate) { const s = Math.sign(v); if (rate * s >= -25) return v; return s * Math.max(0, Math.min(v * s, raw * s + rate * s * FEEL.ahead * 0.6)); }
function curve(v, F, was, more) { const s = Math.sign(v), z = (was && Math.sign(was) === s ? F.stop : F.start) + more, m = Math.abs(v); return m <= z ? 0 : s * Math.min(1, (m - z) / Math.max(4, F.full - z)) ** F.curve; }
