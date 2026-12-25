// Nobody in the picture? Then the view swings gently round to somebody, all by itself. Only sums in here, no pictures and no page: src/arena.js feeds it and turns the view.
import { blocked, clear } from '../shared/fair.js';
/** wait: so many seconds without anybody before it begins. far: whoever is further away does not count. edge: how much of the picture counts (a sleeve at the rim is nobody). fast: radians a second, at most. cut: with reduced motion so many seconds without anybody, then the picture jumps there in one go, and rest: not again for so long. walk: so much longer while somebody walks. */
export const GAZE = { wait: 1, far: 16, edge: 0.92, fast: 1.9, soft: 5, cut: 2, rest: 3, walk: 1 };
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which way is it from (x, z) to (X, Z)? */
export const yawTo = (x, z, X, Z) => Math.atan2(x - X, z - Z);

/** Somebody lies at (x, z), flat across the picture, and is looked at from the side b. s: 1 = his head is on the left, -1 = on the right. far: how far away the view would like to be, side: from his feet to his middle, long: to his head, round: how far the view may go round him to find room. */
export const LIE = { far: 3.7, side: 0.85, long: 1.6, round: [0, 0.3, -0.3, 0.55, -0.55, 0.85, -0.85] };
/** How far away can the view be over there? */
export function roomBehind(x, z, b, s, open) { const sn = Math.sin(b), cs = Math.cos(b), X = x - cs * LIE.side * s, Z = z + sn * LIE.side * s; let r = LIE.far; while (r > 1 && (blocked(X + sn * r, Z + cs * r, 0.3, open) || !clear(x, z, X + sn * r, Z + cs * r, open, 0.1))) r -= 0.3; return r; }
/** The other one stands over there (a). Best is to look from right behind; with a wall in the way, from a little round the corner, his head on the side where the other one is. And nobody lies in a wall or behind a box. Returns [how far round, s]. */
export function cornerOf(x, z, a, open) {
  let top = -99, best = null; for (const o of LIE.round) for (const s of [1, -1]) {
    const b = a + o, sn = Math.sin(b), cs = Math.cos(b), r = roomBehind(x, z, b, s, open), hx = x - cs * LIE.long * s, hz = z + sn * LIE.long * s, X = x - cs * LIE.side * s + sn * r, Z = z + sn * LIE.side * s + cs * r;
    const v = r - Math.abs(o) * 0.8 - (o * s > 0 ? 0.8 : 0) - (blocked(hx, hz, 0.2, open) ? 1 : 0) - (clear(hx, hz, X, Z, open, 0.05) ? 0 : 1); if (v > top + 0.01) { top = v; best = [o, s]; }
  } return best;
}

export class Gaze {
  constructor() { this.v = 0; this.alone = 0; this.on = false; this.some = true; this.to = null; this.cost = 1e9; this.walks = false; }
  /** Whatever you do yourself counts more: it lets go at once, and starts waiting from the beginning. */
  stop() { this.v = this.alone = 0; this.on = false; }
  /** Look round: first begin, then see for everybody there is. half: how far the picture reaches to each side, in radians. */
  begin(x, z, yaw, half, open) { this.x = x; this.z = z; this.yaw = yaw; this.half = half; this.open = open; this.some = false; this.to = null; this.cost = 1e9; }
  /** r: how wide somebody is. Returns true if this one is in the picture. */
  see(X, Z, r = 0) {
    const d = Math.hypot(X - this.x, Z - this.z) || 0.1; if (d > GAZE.far + r * 2) return false; const to = yawTo(this.x, this.z, X, Z), a = Math.abs(wrap(to - this.yaw)), inside = a < this.half * GAZE.edge + Math.atan2(r, d) * 0.6, cost = d + a * 3;
    if ((!inside || this.some) && cost >= this.cost) return false; if (!clear(this.x, this.z, X, Z, this.open)) return false; if (cost < this.cost) { this.cost = cost; this.to = to; } if (inside) this.some = true; return inside;
  }
  /** How far to turn in this very moment. way: which way to look if nobody can be seen from here at all (or null). */
  step(dt, yaw, way = null) {
    if (!this.on) { this.alone = this.some ? 0 : this.alone + dt; if (this.alone < GAZE.wait + (this.walks ? GAZE.walk : 0)) return 0; this.on = true; this.v = 0; }
    const to = this.to ?? way; if (to === null) { this.stop(); return 0; } let off = wrap(to - yaw); if (Math.abs(this.v) > 0.25 && off * this.v < 0 && Math.abs(off) > 0.5) off += Math.sign(this.v) * Math.PI * 2; /* on the way it began, never back again in the middle */ if (Math.abs(off) < this.half * 0.35) { this.stop(); return 0; } /* once it swings, it goes on until somebody is well inside the picture */
    const want = Math.sign(off) * Math.min(GAZE.fast, Math.abs(off) * 2.6), most = GAZE.soft * dt; this.v += Math.max(-most, Math.min(most, want - this.v)); return Math.sign(this.v * dt) * Math.min(Math.abs(this.v * dt), Math.abs(off));
  }
  /** The same with reduced motion: nothing moves, but now and then the picture is a different one. */
  cut(dt, yaw, way = null) {
    this.late = (this.late || 0) - dt; this.alone = this.some ? 0 : this.alone + dt; const to = this.to ?? way; if (this.alone < GAZE.cut + (this.walks ? GAZE.walk : 0) || this.late > 0 || to === null) return 0; this.alone = 0; this.late = GAZE.rest; return wrap(to - yaw);
  }
}
