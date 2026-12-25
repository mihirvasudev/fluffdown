// How a dancer goes down: always towards the middle of the picture, very fast, then nothing for a moment, then up again with a spring.
// It moves only the outside of a figure (its root and its feet), so whatever a button or a body in front of the camera makes the arms do goes on meanwhile. The noises are made by whoever starts a fall (src/dance.js).
import { restPose, setArm } from '../shared/pose.js';

const cl = (v) => Math.max(0, Math.min(1, v)), soft = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
/** Seconds: until somebody is down, for getting up again, until two heads meet, and how long they stay like that: without this moment nobody sees the joke. */
export const DOWN = 0.17, UP = 0.24, TOUCH = 0.16, HOLD = 0.3;
const arms = (p, a, b, c = a, d = b) => { setArm(p, 0, a, b); setArm(p, 6, c, d); p[2] = p[8] = 0.12; };
/**
 * Every one is a picture of its own. k: how far down, 0 to 1. u: seconds since it began. s: 1 falls to the right of the picture, -1 to the left.
 * r: what happens to the figure: x tipped back, y turned, z tipped sideways, px pushed sideways, up, wide, tall, and its feet. p: the arms and the rest of a pose, if nobody else moves them.
 */
export const FALLS = {
  /** Over the own feet. */
  tip: (k, u, s, r, p) => { r.z = -s * 1.12 * k; r.px = -s * 0.32 * k; arms(p, 120 + 20 * Math.sin(u * 30), 150); },
  /** Stiff as a board, with a hard knock. */
  plank: (k, u, s, r, p) => { r.z = -s * 1.42 * k; r.px = -s * 0.5 * k; r.up = 0.1 * k; arms(p, 6, 4); p[32] = p[33] = 1; },
  /** Down on the seat of the trousers, the feet in the air. */
  sit: (k, u, s, r, p) => { r.x = -0.34 * k; r.up = -0.1 * k; r.down = k; r.feet = [0.3, 0.42, 0.75, -1.25]; arms(p, 96 + 14 * Math.sin(u * 16) * (1 - k * 0.6), 120); },
  /** Flat as a pancake, and then too long. */
  squash: (k, u, s, r, p) => { r.tall = 1 - 0.72 * k; r.wide = 1 + 0.55 * k; arms(p, 92, 92); },
  /** The feet go their own ways. */
  split: (k, u, s, r, p) => { r.down = k; r.up = -0.2 * k; r.feet = [0.92, 0.1, 0.05, 0]; arms(p, 128, 158 + 16 * Math.sin(u * 20)); },
  /** Twice round like a top, and then the head goes on turning. Not for people who want less movement. */
  spin: (k, u, s, r, p) => { r.y = s * Math.PI * 4 * soft(cl(u / 0.55)); r.z = -s * 0.5 * k * cl((u - 0.5) / 0.2) + 0.1 * Math.sin(u * 13) * cl(u / 0.5) * k; r.wide = 1 - 0.12 * k; r.tall = 1 + 0.08 * k; arms(p, 70 + 40 * cl(u / 0.4), 80 + 60 * cl(u / 0.4)); },
};
export const KINDS = Object.keys(FALLS);

/** One dancer and the way down. side: where the middle is. size: how big the figure is on this stage. calm: for people who want less movement. */
export class Fall {
  constructor(av, side, size, calm = false) { Object.assign(this, { av, side, size, calm, kind: '', t: 0, secs: 0, k: 0, px: 0, pz: 0, gap: 0 }); this.p = restPose(); this.r = {}; this.feet = [[0, 0, 0, 0], [0, 0, 0, 0]]; }
  get on() { return !!this.kind; }
  /** gap: for two heads that meet, how far this one has to step in. */
  start(kind, secs = 0.8, gap = 0) { this.gap = gap; this.z0 = kind === 'bonk' ? this.av.root.rotation.z : 0; this.stop(); this.kind = kind; this.t = 0; this.av.own = true; this.secs = Math.max(DOWN + UP + 0.06, secs); this.hit = false; }
  /** On the feet again, now: somebody has something better to do. */
  up() { if (this.on) this.t = Math.max(this.t, this.secs - 0.12); }
  stop() { if (!this.on) return; this.kind = ''; this.k = this.px = this.pz = 0; const { root } = this.av; root.rotation.set(0, 0, 0); root.scale.setScalar(this.size); this.av.feet = null; this.av.own = false; }
  /** Once per picture, before the figure moves. True in the one picture in which it hits the floor (or the other head). own: the arms belong to somebody else. */
  tick(dt, own = false) {
    if (!this.on) return false; const u = (this.t += dt), T = this.secs, { root } = this.av, S = this.size; if (u >= T) { this.stop(); this.av.land = 1; return false; }
    const r = this.r; r.x = r.y = r.z = r.px = r.pz = r.up = r.down = 0; r.wide = r.tall = 1; r.feet = null; const i = cl(u / DOWN), o = cl((u - T + UP) / UP), down = i * i + (u > DOWN ? -0.13 * Math.sin(cl((u - DOWN) / 0.2) * Math.PI) : 0), k = (this.k = this.calm ? (u < T - 0.1 ? 1 : 0) : down * (1 - soft(o))); // for people who want less movement it is a cut: down, and up
    if (this.kind === 'bonk') { const e = TOUCH + HOLD, b = u < TOUCH ? soft(cl(u / TOUCH)) : mix(1, -1.5, soft(cl((u - e) / 0.2))) * (1 - soft(o)); r.z = u < TOUCH ? mix(this.z0, -this.side * 0.24, b) : -this.side * 0.24 * b + (u > e ? 0.07 * Math.sin(u * 17) * (1 - o) : this.calm ? 0 : 0.014 * Math.sin(u * 75)); r.px = this.side * (0.12 * (1 - o) + this.gap * soft(cl(u / TOUCH)) * (1 - soft(cl((u - e) / 0.25)))); r.pz = soft(cl(u / TOUCH)) * (1 - soft(o)); arms(this.p, 40, 30); } // heads together: both lean in until they touch, are thrown back and sway
    else FALLS[this.kind](k, u, this.side, r, this.p); const jump = o > 0 ? Math.sin(o * Math.PI) * 0.16 : 0;
    root.rotation.set(r.x, r.y, r.z); root.scale.set(S * r.wide, S * (r.tall + jump), S * r.wide); this.px = r.px; this.pz = r.pz; root.position.x += r.px; root.position.y += r.up * S; if (!own) { this.p[31] = -1.15 * r.down; this.p[24] = 0; this.av.setPose(this.p); }
    if (r.feet) { for (const n of [0, 1]) { const f = this.feet[n], a = r.feet; f[0] = (n ? -1 : 1) * mix(0.24, a[0], k); f[1] = mix(0.08, a[1], k); f[2] = mix(0.04, a[2], k); f[3] = a[3] * k; } this.av.feet = this.feet; } else this.av.feet = null;
    if (!this.hit && u >= (this.kind === 'bonk' ? TOUCH : DOWN)) return (this.hit = true); return false;
  }
}
