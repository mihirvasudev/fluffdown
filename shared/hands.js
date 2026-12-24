// Playing with bare hands: point, make a fist, show a palm, punch. Works with the one free hand of somebody holding a phone, or with both from further back.
// Everything is measured in palm lengths, so distance does not matter. x runs to the player's right, y runs up.
import { FEEL, Calm, lens } from './head.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
class One {
  constructor(h, t) { this.x = this.rx = h.x; this.y = this.ry = h.y; this.s = h.s; this.fist = false; this.near = 0; this.at = this.born = t; this.log = []; this.cool = t + 250; this.v = 0; this.calm = 0; this.sp = 0; }
  /** Open or closed. One blurry picture changes nothing. */
  grip(h, dt) { if (h.open !== null) { const f = this.fist ? h.open < 1.48 : h.open < 1.26; this.near = f === this.fist ? 0 : this.near + dt; if (this.near > 0.09) { this.fist = f; this.near = 0; } } this.open = h.open !== null && !this.fist && h.open > 1.45; }
  see(h, t) {
    const dt = Math.max(0.008, (t - this.at) / 1000); this.at = t; this.rx = h.x; this.ry = h.y; const jump = Math.hypot(h.x - this.x, h.y - this.y) / this.s, k = 1 - Math.exp(-dt * (6 + Math.min(40, jump * 90))); this.x += (h.x - this.x) * k; this.y += (h.y - this.y) * k; // steady when still, quick when you are
    this.grip(h, dt);
    this.log.push([t, h.x, h.y, h.s]); while (this.log.length > 2 && t - this.log[0][0] > 190) this.log.shift(); const [t0, x0, y0, s0] = this.log[0], vx = (h.x - x0) / this.s, vy = (h.y - y0) / this.s, d = Math.hypot(vx, vy), g = h.s / s0; this.s += (h.s - this.s) * (1 - Math.exp(-dt * 3)); this.v = t - t0 < 30 ? 0 : d / ((t - t0) / 1000); this.calm = this.v < 2.4 && g < 1.18 ? this.calm + dt : 0;
    if (t < this.cool || t - t0 < 45) return null; let m = null; if (g > 1.3 && d < 1.5 * g) m = 'jab'; else if (d > 1.05) m = vy > 0.75 * d ? 'upper' : vy < -0.75 * d ? 'duck' : 'hook'; if (!m) return null; const w = this.was; this.log.length = 0; if (w && t - w.t < 850 && m !== 'jab' && (vx * w.vx + vy * w.vy) / (d * w.d) < -0.5) { this.was = null; this.cool = t + 120; return null; } // only bringing the hand back
    this.was = m === 'jab' ? null : { t, vx, vy, d }; this.cool = t + 430; this.calm = 0; return { m, side: m === 'hook' ? (vx < 0 ? -1 : 1) : 0 };
  }
}
export class Hands {
  constructor() { this.reset(); }
  reset() { this.all = []; this.lead = null; this.c = null; this.aim = { x: 0, y: 0 }; this.seen = -1e9; this.lost = true; }
  /** One look at the picture. list: up to two of { x, y, s, open } (open is null if fingers are too far away to tell). Returns the punches and ducks that just happened. */
  see(list, t) {
    const out = [], rest = [...list]; this.all = this.all.filter((h) => t - h.at < 320);
    // who is who: the pairing with the least movement altogether, so a flickering fist never turns into the other one. A hand that shows up far from both is a new hand
    const far = (h, r) => { const d = Math.hypot(r.x - h.rx, r.y - h.ry) / h.s; return d < 3.2 ? d : 99; }, M = this.all; let pair = M.map(() => -1);
    if (M.length === 2 && rest.length === 2) pair = far(M[0], rest[0]) + far(M[1], rest[1]) <= far(M[0], rest[1]) + far(M[1], rest[0]) ? [0, 1] : [1, 0]; else { let bd = 99; M.forEach((h, i) => rest.forEach((r, j) => { const d = far(h, r); if (d < bd) { bd = d; pair = M.map((_, k) => (k === i ? j : -1)); } })); } M.forEach((h, i) => { if (pair[i] >= 0 && far(h, rest[pair[i]]) > 90) pair[i] = -1; });
    [...M].forEach((h, i) => { if (pair[i] < 0) return; const g = h.see(rest[pair[i]], t); if (g) out.push({ ...g, side: g.side || (h.x >= this.middle ? 1 : -1), lead: h === this.lead, fist: h.fist }); }); for (const j of [...pair].filter((j) => j >= 0).sort((p, q) => q - p)) rest.splice(j, 1);
    for (const r of rest) if (this.all.length < 2) this.all.push(new One(r, t)); const n = this.all.length; this.lost = !n; if (n) this.seen = t; this.middle = n > 1 ? (this.all[0].x + this.all[1].x) / 2 : (this.middle ?? 0.5);
    if (!this.all.includes(this.lead)) { this.lead = this.all.find((h) => !h.fist) || this.all[0] || null; this.c = null; }
    const L = this.lead; if (L) { // wherever your hand first shows up is the middle; reach further and the middle comes along, so nothing needs setting up
      this.c ||= { x: L.x - this.aim.x * L.s * 1.5, y: L.y - this.aim.y * L.s * 1.2 }; const w = L.s * 1.5, h = L.s * 1.2; let x = (L.x - this.c.x) / w, y = (L.y - this.c.y) / h; if (Math.abs(x) > 1) { x = Math.sign(x); this.c.x = L.x - x * w; } if (Math.abs(y) > 1) { y = Math.sign(y); this.c.y = L.y - y * h; } this.aim.x = x; this.aim.y = y;
    } return out;
  }
  /** A fist runs. With two hands up, either one will do, so one can run while the other aims. */
  get run() { return this.all.some((h) => h.fist); }
  /** A fist held quite still is gathering strength (Super fight). */
  get charge() { return this.all.some((h) => h.fist && h.calm > 0.42); }
  /** A still, open palm blocks. (In a fight the move finder decides, and there a fist will do.) */
  get guard() { return this.all.some((h) => h.open && h.calm > 0.14); }
}

// ---------- zombies and blast: one raised hand aims, a thrust at the camera punches ----------
// HOW LIKELY IS A PUNCH? A camera cannot always tell a short thrust from quick aiming, but the game knows whether there is anybody to punch. It says so all the time: hands.expect(1) while a monster, a rival or a snowball is within reach
// (or almost) and roughly in front, or while a lesson asks for a punch, and expect(0) otherwise (src/arena.js). Expected: whatever goes quickly forwards or across is a punch, however crooked, also the free hand straight out of the lap (FEEL.near):
// a wrong one only hits somebody who is near anyway. Not expected: only what is clearly a thrust (FEEL.punch), or an arm that is stretched far out (FEEL.clear). It counts at once and is forgotten slowly, so somebody stepping in and out changes nothing.
// Two hands that come up together are a spell in both cases. Whoever never calls expect() gets the strict one.
// All numbers are in FEEL (shared/head.js). Nothing here needs a fist, and the middle never moves: a place in the air is a place on the screen.
const PALM = 9.5; // cm from the wrist to the middle knuckle: tells how far away a hand is
/** What the motion eyes say about a thrust: a hand that only seems to grow, while nothing moves in the picture, is a flicker of the model. burst null: nobody looked, so be a little careful. */
const eyes = (b) => b === null ? 0.74 : b < 0.5 ? 0.3 : b < 1.6 ? 0.3 + (b - 0.5) * 0.64 : b < 2.2 ? 1 : 1.25;
/** How far a hand has come up in the last quarter of a second. */
const rise = (m, t) => { const L = m.log, q = L.find((e) => t - e[0] < 260); return q ? L.at(-1)[2] - q[2] : 0; };
const mix = (a, b, k) => a + (b - a) * k;
/** How far it has gone in any direction in that time, in cm. */
const went = (m, t) => { const L = m.log, q = L.find((e) => t - e[0] < 260), l = L.at(-1); return q ? Math.hypot(l[1] - q[1], l[2] - q[2]) / m.s * PALM : 0; };
class Mitt extends One {
  constructor(h, t, a, like = 0) { super(h, t); this.like = like; this.log = like > 0.5 ? [[t, h.x, h.y, h.s]] : []; /* a monster is near: the first sight counts */ this.side = 0; this.kx = new Calm([FEEL.aim.still, FEEL.aim.quick]); this.ky = new Calm([FEEL.aim.still, FEEL.aim.quick]); this.hint = null; this.hit = null; this.cool = t + mix(FEEL.punch.young, FEEL.near.young, like) * 1000; this.other = 0; this.byFace = -1e9; this.turns = [-1e9, -1e9]; this.up = false; this.upT = 0; this.wob = 0.03; this.vx = this.vy = 0; this.z = lens(a) * PALM / h.s; this.gone = 0; }
  /** Returns 'jab' for a thrust, 'hook' for a big swing, or null. body: how fast the whole person is coming closer, cm a second. burst: how much more than usual moves in the picture (null: nobody knows). */
  see(h, t, a = 1.333, body = 0, burst = null, eye = null) {
    const dt = cl((t - this.at) / 1000, 0.008, 0.3), P = FEEL.punch, K = this.like, Y = FEEL.near, L = this.log, o = L.at(-1), wild = o && Math.hypot(h.x - o[1], h.y - o[2]) / this.s * PALM / (mix(6, Y.quick.jump[0], K) + mix(520, Y.quick.jump[1], K) * dt) + Math.abs(Math.log(h.s / o[3])) / 0.44 > 1; this.gone = 0; if (wild && !this.odd) { this.odd = [t, h.x, h.y, h.s]; return null; } if (this.odd && wild && Math.abs(Math.log(h.s / this.odd[3])) < 0.3) L.push(this.odd); this.odd = null; // a hand cannot jump: one wild reading is dropped, two that agree are believed, and then the first one counts too
    if (o) { this.vx = (h.x - o[1]) / dt; this.vy = (h.y - o[2]) / dt; const w = Math.abs(Math.log(h.s / o[3])); if (burst === null ? w < 0.16 : burst < 1.2) this.wob += (Math.min(0.14, w / 1.13) - this.wob) * Math.min(1, dt * 1.6); } this.at = t; this.rx = this.x = h.x; this.ry = this.y = h.y; this.s += (h.s - this.s) * (1 - Math.exp(-dt * 9)); this.grip(h, dt);
    L.push([t, h.x, h.y, h.s]); while (L.length > 2 && t - L[0][0] > 700) L.shift(); const cm = this.s / PALM, F = lens(a) * PALM; this.z = F / this.s; this.zNow = F / h.s; // zNow: without any smoothing
    // how fast it goes across the picture, over the last tenth of a second
    let b = L[0]; for (const q of L) if (t - q[0] >= 90) b = q; const d = Math.hypot(h.x - b[1], h.y - b[2]) / cm, bt = Math.max(0.03, (t - b[0]) / 1000); this.v = t - b[0] < 25 ? 0 : d / bt; this.calm = this.v < FEEL.both.pace ? this.calm + dt : 0; if (this.v < FEEL.both.pace * 1.3) this.quietAt = t;
    if (this.hit) { if (this.z > this.hit.z - this.hit.d * P.back || t - this.hit.t > P.rest * 1000 + 200) this.hit = null; return null; }
    // coming nearer: compared over time and not over a number of pictures, because a fast punch may show in only one or two. How much bigger, how many cm, how fast, and how far above this hand's own flicker
    const n = L.length, p = L[n - 2]; if (n < 2) return null; const W = P.wide, dk = cl((this.z - W.from) / (W.to - W.from), 0, 1), of = (q) => mix(q[0], q[1], dk), nk = cl((this.z - Y.from) / (Y.to - Y.from), 0, 1), on = (q) => mix(q[0], q[1], nk), seen = mix(burst === null ? eyes(burst) : Math.max(eyes(burst), of(W.seen)), Math.max(eyes(burst), Y.seen), K), N0 = burst === null ? (this.z > P.far.from ? P.far : P) : { grow: of(W.grow), cm: of(W.cm), speed: of(W.speed) }, eas = (k) => mix(N0[k], Math.min(N0[k], on(Y[k])), K) /* expecting a punch never asks for more */, N = { grow: eas('grow'), cm: eas('cm'), speed: eas('speed') }, sure_ = mix(P.sure, Y.sure, K), stray = mix(burst === null ? P.stray : of(W.stray), Y.stray, K), lean = mix(burst === null ? P.lean : of(W.lean), Y.lean, K); let best = null; this.burst = burst;
    for (let i = n - 2; i >= 0; i--) { const q = L[i], T = (t - q[0]) / 1000; if (T < 0.045) continue; if (T > P.within) break; let ls = Math.log(q[3]), m = 1; for (let j = i - 1; j >= 0 && m < 3 && q[0] - L[j][0] < 260; j--) { if (Math.abs(Math.log(L[j][3] / q[3])) > 0.12) break; ls += Math.log(L[j][3]); m++; } const s0 = Math.exp(ls / m), g = h.s / s0, z = F / s0 - F / h.s - Math.max(0, body - 25) * mix(1.5, 1.5 * Y.body, K * nk) * T, v = z / Math.max(0.09, T), sure = Math.log(g) / (Math.max(0.022, this.wob) * Math.sqrt(1 + 1 / m)); // anything thrust straight ahead also slides away from the middle of the picture: that part is no stray movement
      const mx = a / 2 + (q[1] - a / 2) * g, my = 0.5 + (q[2] - 0.5) * g, off = Math.hypot(h.x - mx, h.y - my) / (h.s / PALM), r = Math.min((g - 1) / N.grow, z / N.cm, v / N.speed, sure / sure_) * seen; if (!best || r > best.r) best = { g, z, v, T, r, off, z0: F / s0, t0: q[0], at: t, ok: off < stray + Math.min(z, 14) * lean }; }
    if (!best) return null; const B = this.fast = best, face = t - this.byFace < 450 && !(K > 0.5 && this.far - this.zNow > Y.scratch); if (B.ok && B.z > 3 && B.v > 45 && B.g > 1.06 && B.r > 0.5) this.hint ||= { t, from: B.t0 }; else if (this.hint && t - this.hint.t > 60) this.hint = null;
    if (t < this.cool) return null; const last = this.was_ && t - this.was_.t < 240 ? this.was_.r : 0, again = this.was_ && t - this.was_.t < 240 && this.was_.r > 0.55 ? this.was_.r * 0.3 : 0; this.was_ = { t, r: B.ok ? B.r : 0 }; const need = mix(this.own ? this.own.need(t, B.ok && !K ? B.r : 0) : 1, last < 0.4 && nk === 1 && burst !== null ? Y.alone : 1, K); /* from far away one bigger picture may be a flicker: it has to be clear, or two in a row */ if (B.ok && B.v < P.most && (face ? B.r > 1.5 * need && B.v > P.scratch : B.r + again >= need)) return this.struck('jab', t, B, `hand ${Math.round((B.g - 1) * 100)}% bigger`); if (B.ok && B.r > 0.6) this.near_ = { t, m: 'jab', was: `${Math.round((B.g - 1) * 100)}% at ${Math.round(B.v)} cm/s`, need: `needed ${Math.round(P.grow * 100)}% at ${P.speed}` };
    // far away a hand hardly grows. But if the picture moves a lot, and goes on moving, exactly where a hand stays in its place, that is a thrust as well: aiming would carry it away
    const G = P.place; if (eye && this.z > mix(G.from, Y.place.from, K) && burst > mix(G.b, Y.place.b, K) && t - this.byFace > 450) { const w = eye(t - P.place.ms), old = L.find((q) => t - q[0] <= P.place.ms + 60) || L[0], c = cm; if (w && w.b > mix(G.b, Y.place.b, K) * 0.8 && w.long >= mix(G.long, Y.place.long, K) && Math.abs(w.x - h.x) / c < P.gone[0] && w.y - h.y > -P.gone[1] * c && w.y - h.y < P.gone[2] * c && Math.hypot(h.x - old[1], (h.y - old[2]) * 0.8) / c < mix(G.cm, Y.place.cm, K) && h.s + p[3] > old[3] * 2 * mix(G.grow, Y.place.grow, K) && !(body > 60)) return this.struck('jab', t, { t0: old[0], z0: this.z, z: 10 }, 'moved a lot at the hand'); }
    // nobody near, but nobody aims like this either: quick, clearly nearer, and the arm stretched far out in front of the face. However crooked, that is a punch into the air
    const Z = FEEL.clear, by = this.far < Z.close; if (B.r >= Z.r[+!by] && burst >= Z.b[+!by] && !face && this.far - this.zNow > Z.cm && B.v < P.most && !(t - this.born < 450 && B.r < Z.r[+!by] * 1.5)) return this.struck('jab', t, B, `clear, ${Math.round((B.g - 1) * 100)}% bigger`);
    // somebody is near enough to be punched: then whatever goes quickly forwards or across is a punch, a slap or a push, however crooked. Not up or down (a hand that is raised or put away), not slow (aiming), not without any movement in the picture (a flicker)
    if (K > 0.5 && this.quick(t, h, B, cm, burst, face, nk)) return this.why_;
    // a swing: only sideways, only huge, and not one of many (that is waving)
    const S = { ...FEEL.swing, cm: mix(FEEL.swing.cm, Y.swing.cm, K), within: mix(FEEL.swing.within, Y.swing.within, K) }; for (const q of L) { const T = (t - q[0]) / 1000; if (T > S.within || T < 0.05) continue; const x = (h.x - q[1]) / cm, y = (h.y - q[2]) / cm; if (Math.abs(x) > S.cm && Math.abs(x) > Math.abs(y) * S.flat && !(this.turns[1] > t - S.alone * 1000)) return this.struck('hook', t, { t0: q[0], z0: this.z, z: 6 }); }
    if (o && Math.abs(this.vx / cm) > 45) { const n = Math.sign(this.vx); if (this.way && n !== this.way) this.turns = [t, this.turns[0]]; this.way = n; } return null;
  }
  quick(t, h, B, cm, burst, face, nk) {
    const Q = FEEL.near.quick, L = this.log, hard = (burst === null ? 1.3 : 1) * (face ? 1.6 : 1); if ((burst !== null && burst < Q.b) || this.turns[1] > t - FEEL.swing.alone * 1000) return false;
    for (let i = L.length - 2; i >= 0; i--) { const q = L[i], T = (t - q[0]) / 1000; if (T < 0.045) continue; if (T > Q.within) break; const x = (h.x - q[1]) / cm, y = (h.y - q[2]) / cm, z = B.z > 0 && B.t0 <= q[0] + 120 ? Math.min(B.z, 40) * cl(B.r, 0, 1) : 0, d = Math.hypot(x, y * Q.high, z), v = d / Math.max(0.07, T); const c = Q.cm[0] + (Q.cm[1] - Q.cm[0]) * nk; if (d < c * hard || v < Q.speed * hard || (y > Math.hypot(x, z) * Q.steep && !(B.r > 1 && this.far - this.zNow > FEEL.near.came.cm)) || -y > Math.hypot(x, z) * Q.down) continue; this.why_ = Math.abs(x) > z * 1.3 ? 'hook' : 'jab'; this.struck(this.why_, t, { t0: q[0], z0: this.z, z: Math.max(6, z) }, `quick ${Math.round(d)} cm`); return true; } return false;
  }
  struck(m, t, B, why = '') { this.why = why || (m === 'hook' ? 'hand swung' : 'hand gone'); this.from = B.t0; this.hit = { t, z: B.z0, d: B.z, from: B.t0 }; this.cool = t + FEEL.punch.rest * 1000; this.hint = null; this.calm = 0; return m; }
  /**
   * Close hands blur and leave the picture in the middle of a thrust. If it was already clearly one, it counts, as long as something really moved. So does a hand that stood still, vanished, and left a lot of movement behind in the same place.
   * Aiming somewhere else also blurs a hand, but then the movement goes away to the side and is soon over; a hand being put down takes it along to the bottom. eye: { x, y, b } where it moved since the hand was last seen, and how much it still does.
   */
  miss(t, burst = null, eye = null) {
    const B = this.fast, P = FEEL.punch, K = this.like, Y = FEEL.near.gone, C = burst === null ? P.blind : P.cut, gone = t - this.at; this.gone++; if (t < this.cool || this.hit || gone > 330 || (burst !== null && burst < mix(1.3, Y.b, K))) return null;
    if (eye && K > 0.5 && gone >= 60 && burst > Y.wild && Math.abs(eye.x - this.rx) / this.s * PALM > Y.side && this.at - (this.quietAt || 0) < 400) return this.struck('hook', t, { t0: this.at, z0: this.z, z: 10 }, 'hand gone, wide movement');
    if (eye) { const c = this.s / PALM, x = Math.abs(eye.x - this.rx) / c, y = (eye.y - this.ry) / c; if (gone < 60 || x > P.gone[0] || y < -P.gone[1] || y > P.gone[2]) return null; if (gone > mix(110, Y.ms, K) && eye.b > mix(P.gone[3], Y.still, K) && this.at - (this.quietAt || 0) < 160) return this.struck('jab', t, { t0: this.at, z0: this.z, z: 10 }, 'hand gone, big movement'); }
    if (B && t - B.at < 260 && (this.hint ? B.z > C.cm && B.v > C.speed && B.g > C.grow : B.ok && B.g > C.jump && B.v > C.speed * 0.75)) return this.struck('jab', t, B); return null;
  }
}
/** How lively this player's own aiming is: the strongest moment of every half second, of the last 30 seconds. A punch has to be clearly more than nine tenths of them. Somebody who only punches does not lock himself out: there is a most. */
class Own {
  constructor() { this.l = []; this.n = 1; }
  need(t, r) { const o = this.l.at(-1), P = FEEL.punch.own; if (o && t - o.t < 500) { if (r > o.r) o.r = r; } else { this.l.push({ t, r }); while (t - this.l[0].t > 30000) this.l.shift(); const q = this.l.slice(0, -1).map((e) => e.r).sort((a, b) => a - b); this.n = q.length < 8 ? P.first : cl(q[Math.floor(q.length * P.part)] * P.more, 1, P.most); } return this.n; }
}
/**
 * Is anybody close enough to be punched, or will be in a moment, and roughly in front? p { x, z }: you, yaw: where you point, reach: metres a punch goes, list: everybody { x, z, r: how thick, v: metres a second }, seen(x, z): no wall in between.
 * The referee's own rule for a hit (shared/arena.js), with a bit to spare, because an arm starts before the monster has arrived.
 */
export function inReach(p, yaw, reach, list, seen = () => true) {
  const N = FEEL.near, fx = -Math.sin(yaw), fz = -Math.cos(yaw), c = Math.cos(N.cone); for (const o of list) { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d - o.r * 0.7 - (o.v || 0) * N.soon < reach + N.spare && (d < 1.2 + o.r || (dx * fx + dz * fz) / d > c) && seen(o.x, o.z)) return true; } return false;
}
export class PlayHands {
  constructor() { this.reset(); }
  reset() { this.like = 0; this.want = 0; this.likeT = -1e9; this.own = new Own(); this.all = []; this.lead = null; this.aim = { x: 0, y: 0 }; this.lost = true; this.aiming = false; this.both = false; this.seen = -1e9; this.a = 1.333; this.face = null; this.body = 0; this.box = null; this.off = null; this.past = []; this.bothT = 0; this.bothAt = -1e9; this.boxes = {}; this.at = 0; this.held = null; this.anchor = null; this.was = null; this.pt = 0; this.slide = 0; this.restT = 0; this.low = false; this.pushAt = -1e9; this.spent = false; }
  /** The comfortable box on one side of the face, cut to what the camera can see, and as far down as this player's hand likes to rest (slide, in cm). Without a face: around the place where the hand came up. */
  place(m, dt) {
    const B = FEEL.box, a = this.a, f = this.face, lim = (c, h, lo, hi) => { h = Math.min(h, (hi - lo) / 2); return [cl(c, lo + h, hi - h), h]; };
    if (!f) { if (this.box?.free === m) { const b = this.box; for (const [k, w, v] of [['x', 'w', m.x], ['y', 'h', m.y]]) { const o = (v - b[k]) / b[w]; if (Math.abs(o) > 1.25) b[k] += (Math.abs(o) - 1.25) * Math.sign(o) * b[w] * Math.min(1, dt * 6); } return b; }
      const c = m.s / PALM, [x, w] = lim(m.x - this.aim.x * B.wide * c, B.wide * c, B.edge, a - B.edge), [y, h] = lim(m.y - this.aim.y * B.high * c, B.high * c, B.edge, 1 - B.edge); return { x, y, w, h, free: m, key: 'free' }; }
    // the body: still until it has really moved, then it glides over
    const A = (this.anchor ||= { x: f.x, y: f.y, s: f.s }), F = FEEL.follow, far = Math.hypot(f.x - A.x, f.y - A.y) / f.s, z = Math.abs(Math.log(f.s / A.s)); if (far > F.cm || z > F.size) A.go = true; if (A.go) { const k = 1 - Math.exp(-dt / F.time); A.x += (f.x - A.x) * k; A.y += (f.y - A.y) * k; A.s += (f.s - A.s) * k; if (far < 1 && z < 0.025) A.go = false; }
    const c = A.s; let w = B.wide * c, h = B.high * c, x = A.x + m.side * B.out * c, y = A.y - B.down * c; const lo = B.edge, hi = a - B.edge, min = B.least * c; // sitting close, the box would hang out of the picture: slide it in, and make it smaller before it covers the face
    if (m.side > 0 ? x + w > hi : x - w < lo) { const rim = m.side > 0 ? hi : lo, inner = A.x + m.side * 4 * c, room = Math.abs(rim - inner) / 2; w = cl(room, min, w); x = rim - m.side * w; } [x, w] = lim(x, w, lo, hi); const top = lim(y, h, lo, 1 - lo)[0]; [y, h] = lim(y - this.slide * c, h, lo, 1 - lo); return { x, y, w, h, top, c, key: m.side };
  }
  /** The game says how likely a punch is just now: 1 = somebody is close enough to be punched, 0 = nobody is near. Say it as often as you like. It counts at once, and is forgotten slowly. */
  expect(p) { this.want = cl(+p || 0, 0, 1); }
  /** One look at the picture. list: up to two of { x, y, s, open }. Returns the punches that just happened. x: { burst, eye, since }, what the motion eyes say (shared/mover.js). */
  see(list, t, x = {}) {
    const f = this.face, out = [], rest = list.filter((r) => !f || r.s / PALM > FEEL.stranger * f.s), dt = cl((t - this.at) / 1000, 0.008, 0.2), a = this.a; // a hand much smaller than the player's head belongs to somebody further back
    const Y = FEEL.near; if (this.want >= this.like) { this.like = this.want; this.likeT = t; } else if (t - this.likeT > Y.keep * 1000) this.like = Math.max(this.want, this.like - dt / Y.fade);
    this.at = t; this.all = this.all.filter((m) => t - m.at < 300); for (const m of this.all) { m.like = this.like; m.far = f ? lens(a) / f.s : 0; } // far: how far away the face is
    // who is who: the pairing with the least movement, expecting a hand to keep going the way it was going
    const far = (m, r) => { const e = Math.min(0.12, (t - m.at) / 1000) * 0.7, d = Math.min(Math.hypot(r.x - m.x - m.vx * e, r.y - m.y - m.vy * e), Math.hypot(r.x - m.x, r.y - m.y)) / m.s; return d < 3.4 + (b0 === null || b0 > Y.quick.b ? Y.quick.far * this.like : 0) ? d : 99; }, M = this.all, b0 = x.burst ?? null; let pair = M.map(() => -1);
    if (M.length === 2 && rest.length === 2) pair = far(M[0], rest[0]) + far(M[1], rest[1]) <= far(M[0], rest[1]) + far(M[1], rest[0]) ? [0, 1] : [1, 0]; else { let bd = 99; M.forEach((m, i) => rest.forEach((r, j) => { const d = far(m, r); if (d < bd) { bd = d; pair = M.map((_, k) => (k === i ? j : -1)); } })); } M.forEach((m, i) => { if (pair[i] >= 0 && far(m, rest[pair[i]]) > 90) pair[i] = -1; });
    // movement in the picture belongs to the hand it is nearest to: the other one only trembles
    const E = x.eye, mine = (m, r) => { if (b0 === null || !E) return b0; const c = m.s / PALM, d0 = Math.hypot(E.x - m.rx, E.y - m.ry) / c, d = r && this.like > 0.5 ? Math.min(d0, Math.hypot(E.x - r.x, E.y - r.y) / c, Math.hypot(E.x - (m.rx + r.x) / 2, E.y - (m.ry + r.y) / 2) / c) : d0 /* a hand that flew past: also where it is now, and half way */, o = M.find((n) => n !== m), e = o ? Math.hypot(E.x - o.rx, E.y - o.ry) / c : 99; return e < d * 0.7 ? Math.min(b0, 0.6) : b0; };
    const spell = (m) => M.some((o) => o !== m && t - o.at < 200 && ((o.hit && t - o.hit.t < 250) || (o.fast && t - o.fast.at < 200 && o.fast.ok && o.fast.z > FEEL.punch.two[0] && o.fast.v > FEEL.punch.two[1] && o.fast.r > FEEL.punch.two[2]) || rise(o, t) > FEEL.punch.rise * o.s / PALM) && (m.fast?.z > 4 || rise(m, t) > 0)) || (this.like > 0 && M.some((o) => o !== m && t - o.at < 200 && went(o, t) > Y.pair)); // two hands that come up or forward together are a spell, not a punch
    // the other hand is up already and this one was only just lifted: that is the second hand of a spell, unless the arm is really stretched out
    const front = (m) => m.far - (m.zNow ?? m.z), lift = (m) => this.like > 0 && M.some((o) => o !== m && t - o.at < 300 && (!f || (f.y - o.y) / f.s < Y.came.low)) && m.y - Math.min(...m.log.map((q) => (t - q[0] < 520 ? q[2] : 9))) > Y.came.rise * m.s / PALM && front(m) < Y.came.cm;
    M.forEach((m, i) => { const g = pair[i] >= 0 ? m.see(rest[pair[i]], t, a, this.body, mine(m, rest[pair[i]]), x.since || null) : m.miss(t, mine(m), x.since?.(m.at) ?? null); if (g && !((g === 'jab' || m.why === 'hand gone, wide movement') && (spell(m) || lift(m) || (t - this.bothAt < FEEL.both.after && m.why.startsWith('hand gone')) /* put down after a spell */))) out.push({ m: g, side: m.side, lead: m === this.lead, fist: m.fist, why: m.why, from: m.from }); }); rest.forEach((r, j) => { if (!pair.includes(j) && this.all.length < 2) { const m = new Mitt(r, t, a, this.like); m.own = this.own; m.far = f ? lens(a) / f.s : 0; this.all.push(m);
      if (this.like > 0.5 && f && b0 > Y.came.b && front(m) > Y.came.cm && (f.y - m.y) / f.s < Y.came.arm && !M.some((o) => o !== m && t - o.at < 200 && (o.hit || rise(o, t) > FEEL.punch.rise * o.s / PALM))) out.push({ m: m.struck('jab', t, { t0: t, z0: m.z, z: 10 }, 'hand came up in front'), side: Math.sign(m.x - f.x) || 1, lead: false, fist: m.fist, why: m.why, from: t }); } }); // the free hand, out of the lap and straight at a monster
    // of two open palms going forward one is always a little ahead: that is the beginning of a push and no jab
    const S = FEEL.both.push; for (let i = out.length; i--;) { const m = M.find((n) => n.side === out[i].side), o = M.find((n) => n !== m), F = o?.fast; if (out[i].m === 'jab' && m && F && F.at === t && o.up && !o.fist && !m.fist && F.z > S.with[0] && F.v > S.with[1] && F.r > S.with[2] && Math.abs(F.t0 - out[i].from) < S.apart) out.splice(i, 1); }
    for (const m of this.all) { // which side of the body it belongs to, and whether it is held up
      const c = f ? f.s : m.s / PALM, x = (m.x - (f ? f.x : a / 2)) / c; if (!m.side) { const o = this.all.find((n) => n !== m && n.side && t - n.at < 1); m.side = o ? (Math.abs(x) > 9 && Math.sign(x) !== o.side ? Math.sign(x) : -o.side) : Math.sign(x) || 1; } else if (Math.sign(x) !== m.side && Math.abs(x) > 15) { if ((m.other += dt) > 0.7 && !this.all.some((n) => n !== m && n.side === -m.side)) { m.side = -m.side; m.other = 0; } } else m.other = 0; if (f && Math.abs(x) < 14 && Math.abs(m.y - f.y) / c < 12 && !(this.like > 0.5 && front(m) > Y.scratch)) m.byFace = t; // a hand that has just scratched a nose comes back quickly, too
      const drop = f ? (f.y - m.y) / f.s : 0, lim = FEEL.up.cm + (m.up ? FEEL.up.less : 0), up = f ? drop < lim : m.y > (m.up ? 0.03 : 0.07); m.upT = up === m.up ? 0 : m.upT + dt; if (m.upT >= FEEL.up.after) { m.up = up; m.upT = 0; }
    }
    const U = this.all.filter((m) => m.up); if (!U.includes(this.lead)) { const n = U.length > 1 ? (U[0].y > U[1].y ? U[0] : U[1]) : U[0]; if (n) this.lead = n; else if (!this.all.includes(this.lead)) this.lead = null; } this.aiming = U.length > 0; this.lost = !this.aiming; if (this.aiming) this.seen = t; if (!f) this.anchor = null;
    // two raised hands, wide apart, both still
    const V = FEEL.both, two = U.length === 2 && U.every((m) => !m.fist && t - m.at < 150 && m.calm > V.time * 0.6 && (!m.hit || (this.like > 0 && m.calm > V.time)) && t - m.byFace > V.face && (!f || (f.y - m.y) / f.s < V.level)) && Math.abs(U[0].x - U[1].x) > 1.6 * (U[0].s + U[1].s) / 2; this.bothT = two ? this.bothT + dt : 0; this.both = this.bothT >= V.time; if (this.both) this.bothAt = t;
    // or both open palms pushed forward together. Keeping them up afterwards does not ask for a second one
    const sank = (m, at, z) => ((m.log.find((q) => q[0] >= at) || m.log[0])[2] - m.y) / m.s * PALM > z /* put down, more than forward */, go = (m) => { const F = m.fast; if (m.hit && t - m.hit.t < S.wait) return sank(m, m.hit.from, m.hit.d) ? null : m.hit.from; return F && !sank(m, F.t0, F.z) && t - F.at < S.wait && F.z > FEEL.punch.two[0] && F.v > FEEL.punch.two[1] && F.r > S.r ? F.t0 : null; };
    if (U.length < 2 || t - this.pushAt > S.once) this.spent = false; if (U.length === 2 && !this.spent && t - this.pushAt > S.once && t - this.bothAt > V.after /* the end of the last one */ && U.some((m) => !m.fist) && U.every((m) => t - m.at < 150 && t - m.byFace > V.face) && Math.abs(U[0].x - U[1].x) > 1.4 * (U[0].s + U[1].s) / 2) { const a0 = go(U[0]), b1 = go(U[1]); if (a0 !== null && b1 !== null && Math.abs(a0 - b1) < S.apart) { this.pushAt = t; this.spent = true; out.length = 0; } }
    if (t - this.pushAt < S.show) { this.both = true; this.bothAt = t; } else if (this.spent) this.both = false;
    const m = this.lead; if (m && m.up) this.point(m, t, dt); return out;
  }
  point(m, t, dt) {
    const b = this.place(m, dt), o = this.box, A = this.aim, fresh = !o || o.key !== b.key || this.was !== m || t - (this.pt || 0) > 260; this.box = b; this.was = m; this.pt = t; if (fresh) { m.kx.reset(); m.ky.reset(); }
    if (t - m.at > 1) { if (m.hint && !this.held) this.held = { m, ...this.then(m.hint.from) }; return; } // not in this picture: stay
    this.rest(m, b, dt); const x = m.kx.f(cl((m.x - b.x) / b.w, -1.4, 1.4), dt), y = m.ky.f(cl((m.y - b.y) / b.h, -1.4, 1.4), dt); if (fresh) this.off = { x: A.x - x, y: A.y - y, tau: FEEL.aim.blend };
    // punching moves the hand, but it must not move the crosshair: go back to where it was before, and wait there
    const p = m.hit || m.hint; if (p) this.held = this.held?.m === m && this.held.from <= p.from ? this.held : { m, from: p.from, ...this.then(p.from) }; else if (this.held) { this.held = null; this.off = { x: A.x - x, y: A.y - y, tau: FEEL.aim.glide }; }
    if (this.held) { A.x = this.held.x; A.y = this.held.y; } else { const O = this.off; if (O) { const k = fresh ? 1 : Math.exp(-dt / O.tau); O.x *= k; O.y *= k; if (Math.abs(O.x) + Math.abs(O.y) < 0.004) this.off = null; } A.x = cl(x + (this.off?.x || 0), -1, 1); A.y = cl(y + (this.off?.y || 0), -1, 1); }
    const Q = this.past; Q.push([t, A.x, A.y]); while (Q.length > 2 && t - Q[0][0] > 420) Q.shift();
  }
  /** Nobody holds a hand up for minutes: the box slides slowly down to where it really rests, and back up as soon as it is needed there. */
  rest(m, b, dt) {
    if (b.free || !b.c) { this.low = m.y < b.y + b.h * FEEL.box.low; return; } const S = FEEL.box.slide, h = b.h, o = (m.y - b.y) / h, room = Math.max(0, Math.min(S.most, (b.top - FEEL.box.edge - h) / b.c)); this.low = m.y < b.top + h * FEEL.box.low;
    this.restT = o < (this.restT > S.after ? S.rest : -1) && m.calm > 0.1 && !m.hit && !m.hint ? this.restT + dt : 0; if (this.restT > S.after) this.slide += (S.rest - o) * h / b.c * (1 - Math.exp(-dt / S.time)); else if (o > 1) this.slide -= (o - 1) * h / b.c * Math.min(1, dt * 6); this.slide = cl(this.slide, 0, room);
  }
  /** Where the crosshair was at that time. */
  then(t) { let q = this.past[0]; for (const p of this.past) if (p[0] <= t) q = p; return q ? { x: q[1], y: q[2] } : { ...this.aim }; }
  get run() { return false; }
  get charge() { return false; }
  /** A still, open palm: presses buttons from afar, and closes the old hand combos. */
  get guard() { return this.all.some((m) => m.up && m.open && m.calm > 0.14); }
}
/**
 * Whose aim counts just now, the raised hand's or the head's? It is decided by who is there, not by how high the hand is: a hand that points at somebody always has the aim, and gets it back at once. Only when it has pointed at nobody for a moment, and the head does see somebody, the head aims meanwhile.
 * hand: the hand's own crosshair is on somebody, head: the head would find somebody.
 */
export class Lend {
  constructor() { this.reset(); }
  reset() { this.on = false; this.none = 0; this.ago = 1e9; }
  see(dt, hand, head) {
    const L = FEEL.lend; if (hand) { this.none = 0; this.on = false; } else this.none = head ? this.none + dt : 0; if (this.on) this.ago = 0; else this.ago += dt;
    if (!head) this.on = false; else if (!hand && this.none >= (this.ago < L.within ? L.again : L.wait)) this.on = true; return this.on;
  }
}
