// How the robot carries himself at the fair, how little the screen says in somebody's first match, and the places of the last picture. Only poses and sums, no drawing: src/arena.js does that.
import { setArm } from '../shared/pose.js';
import { KINDS } from '../shared/arena.js';
import { blocked } from '../shared/fair.js';
/** Somebody's very first match: one thing at a time on the screen, and not many of them. most: so many in the first `secs` seconds, and `big` of them are kept for a boss or real danger. After that there have to be `gap` seconds of quiet in between. twice: nothing is said more often than that. Chatter is not said at all. */
export const FEW = { most: 8, secs: 60, big: 3, gap: 4, twice: 2 };
export class Few {
  constructor() { this.n = 0; this.l = 0; this.till = -99; this.said = {}; }
  /** Has this been said often enough? */
  stale(t) { return (this.said[t] || 0) >= FEW.twice; }
  /** How often one of the little words may come. */
  pops(t) { const k = `.${t}`; return (this.said[k] = (this.said[k] || 0) + 1) <= FEW.twice + 1; }
  /** May this be said now? t: seconds since the first ones came, l: how much it matters (see ArenaGame.stage), secs: how long it stays. Answers 'now', 'wait' (it is still news in a moment), or '' (not at all). */
  ask(t, l, secs, what = '') {
    const early = t < FEW.secs; if (l < 2 || (what && this.stale(what)) || (early && this.n >= FEW.most - (l < 4 ? FEW.big : 0))) return ''; if (t < this.till ? l <= this.l : !early && l < 4 && t < this.till + FEW.gap) return 'wait'; if (early) this.n++; if (what) this.said[what] = (this.said[what] || 0) + 1; this.l = l; this.till = t + secs; return 'now';
  }
}
const S = Math.sin, both = (p, up, fore, w, h = 0) => { setArm(p, 0, up + w, fore + w * 1.6); setArm(p, 6, up - w, fore - w * 1.6); p[32] = p[33] = h; };
/** The pose while he leads the queue. near: how close they are behind him, ow: seconds since one caught up, T: time. Returns his face. */
export function flee(p, T, near, ow) {
  if (ow < 0.75) { setArm(p, 0, 24, -30); setArm(p, 6, 24, -30); p[2] = p[8] = -0.75; p[5] = p[11] = -0.35; p[25] = 0.3; p[29] = 0.45; return 'wow'; }
  if (near < 2.6) { both(p, 158, 172, 16 * S(T * 19), 2); p[25] = 0.16; p[29] = 0.25; p[24] = 0.12 * S(T * 9); return 'wow'; }
  setArm(p, 0, 142, 168 + 34 * S(T * 11)); setArm(p, 6, 38, 60 + 20 * S(T * 9)); p[32] = p[33] = 2; p[28] = 0.75 * S(T * 1.7); return 'happy';
}
/** The pose for a break. */
export function glad(p, T) { const k = T % 3.2; if (k < 1.5) both(p, 150, 170, 14 * S(T * 12), 2); else { setArm(p, 0, 92, 178); setArm(p, 6, 26, 10); p[32] = 1; p[31] = 0.05 * S(T * 9); } p[29] = 0.12; return 'happy'; }
/** The pose for picking you up. */
export function lift(p, T) { for (const o of [0, 6]) { p[o] = (o ? -1 : 1) * 0.28; p[o + 1] = -0.55 + 0.12 * S(T * 8); p[o + 2] = 0.8; p[o + 3] = (o ? 1 : -1) * 0.1; p[o + 4] = 0.05 + 0.2 * S(T * 8); p[o + 5] = 1; } p[31] = -0.35; p[25] = 0.35; p[29] = 0.3; p[32] = p[33] = 2; return 'wow'; }
/** The pose of a rival who is ahead. u: seconds into it. */
export function vain(p, u) { const k = Math.floor(u / 0.9) % 2, b = 7 * S(u * 14); if (k) { setArm(p, 0, 92, 205 + b); setArm(p, 6, 92, 205 + b); } else { setArm(p, 0, 92, 205 + b); setArm(p, 6, 48, -48); p[11] = 0.55; p[28] = 0.55; } p[32] = p[33] = 1; p[29] = 0.42; p[25] = -0.12; return 'happy'; }
/**
 * The crown of whoever is ahead. It grows with the lead (lead: 1, 2, 3 ...). proud: right after a point of his.
 * crowned(): how big it is, slip(): how far it has slid, 0 = on top. shove(): the hand at it.
 */
export const crowned = (lead, proud = false) => (lead < 1 && !proud ? 0 : Math.min(1.45, 0.55 + 0.25 * Math.max(0, lead)));
export function slip(lead, T) { if (lead < 2) return 0; const u = T % 3.6; return u < 1.5 ? 0 : u < 1.8 ? ((u - 1.5) / 0.3) ** 2 : u < 3.3 ? 1 : 1 - (u - 3.3) / 0.3; }
export const shoves = (lead, T) => lead > 1 && T % 3.6 > 3.05;
export function shove(p) { setArm(p, 0, 128, 214); p[32] = 2; p[29] = 0.2; return 'oops'; }
/** The pose of a rival who is behind. */
export function cross(p, T) { both(p, 20, 26, 5 * S(T * 34), 1); p[31] = -0.12; p[25] = 0.12; p[27] = 0.09 * S(T * 27); return 'oops'; }
/** A trip, in five beats. u: seconds since it began. trip() poses him and returns his face, tipped() says how far his body has fallen forward, beat() which of the five it is (5 = over). */
export const TRIP = [0.5, 0.28, 0.42, 0.5, 0.9];
export function beat(u) { let i = 0; while (i < 5 && u >= TRIP[i]) u -= TRIP[i++]; return i; }
const AT = TRIP.map((_, i) => TRIP.slice(0, i).reduce((a, b) => a + b, 0)), ease = (u) => u * u * (3 - 2 * u);
export function tipped(u) { const i = beat(u), v = u - AT[i]; return i === 1 ? 1.5 * (v / TRIP[1]) ** 2 : i === 2 ? 1.5 : i === 3 ? 1.5 - 1.35 * ease(Math.min(1, v / 0.16)) : i === 4 ? Math.max(0, 0.15 - v) : 0; }
export function trip(p, u) {
  const i = beat(u), v = u - AT[i]; if (i === 0) { for (const o of [0, 6]) { p[o] = (o ? -1 : 1) * 0.12; p[o + 1] = 0.1 + 0.2 * S(v * 16 + o); p[o + 2] = 0.95; p[o + 3] = 0; p[o + 4] = 0.15 * S(v * 21 + o); p[o + 5] = 1; } p[32] = p[33] = 2; p[25] = 0.12; p[24] = 0.2 * S(v * 12); return 'oops'; }
  if (i === 1) { both(p, 95, 95, 80 * S(v * 30), 2); return 'wow'; } if (i === 2) { both(p, 100, 100, 0, 2); return 'wow'; }
  if (i === 3) { both(p, 22, 30, 0, 2); p[31] = -1; p[29] = 0.25; return 'wow'; } both(p, 150, 150, 5 * S(v * 9), 2); p[25] = -0.16; p[29] = 0.3; return 'happy';
}
/** The places in the last picture: [kind, x, z, how much later, size]. at: its middle, big: a kind that needs more room, or 0, r: how far to each side the picture reaches. */
export function guests(at, big, r, open) {
  const L = [], put = (k, x, z, s = 1) => { if (!blocked(x, z, KINDS[k].r * 0.7 * s, open)) L.push([k, x, z, L.length * 0.09 + 0.25, s]); }; for (const [dx, n, l] of [[1.5, 5, [1, 0, 5, 1, 0]], [2.5, 7, [0, 5, 1, 3, 0, 1, 5]], [-0.4, 2, [1, 1]]]) for (let i = 0; i < n; i++) { const u = n === 2 ? (i ? 1 : -1) * 0.98 : (i / (n - 1) - 0.5) * 2, z = at[1] + u * r * (1 + dx * 0.12); if (dx < 0 || Math.abs(z - at[1]) > (dx < 2 ? 0.35 : 0)) put(l[i], at[0] + dx, z, 1); } if (big) put(big, at[0] + 3.4, at[1], 1); return L;
}
