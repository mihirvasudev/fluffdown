// Playing with bare hands: point, make a fist, show a palm, punch. Works with the one free hand of somebody holding a phone, or with both from further back.
// Everything is measured in palm lengths, so distance does not matter. x runs to the player's right, y runs up.
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
class One {
  constructor(h, t) { this.x = this.rx = h.x; this.y = this.ry = h.y; this.s = h.s; this.fist = false; this.near = 0; this.at = this.born = t; this.log = []; this.cool = t + 250; this.v = 0; this.calm = 0; this.sp = 0; }
  see(h, t) {
    const dt = Math.max(0.008, (t - this.at) / 1000); this.at = t; this.rx = h.x; this.ry = h.y; const jump = Math.hypot(h.x - this.x, h.y - this.y) / this.s, k = 1 - Math.exp(-dt * (6 + Math.min(40, jump * 90))); this.x += (h.x - this.x) * k; this.y += (h.y - this.y) * k; // steady when still, quick when you are
    if (h.open !== null) { const f = this.fist ? h.open < 1.48 : h.open < 1.26; this.near = f === this.fist ? 0 : this.near + dt; if (this.near > 0.09) { this.fist = f; this.near = 0; } } this.open = h.open !== null && !this.fist && h.open > 1.45;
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
    for (const h of [...this.all].sort((a, b) => (b === this.lead) - (a === this.lead))) { let i = -1, bd = 3.2; rest.forEach((r, j) => { const d = Math.hypot(r.x - h.rx, r.y - h.ry) / h.s; if (d < bd) { bd = d; i = j; } }); if (i >= 0) { const g = h.see(rest.splice(i, 1)[0], t); if (g) out.push({ ...g, side: g.side || (h.x >= this.middle ? 1 : -1), lead: h === this.lead, fist: h.fist }); } }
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
  /** A still, open palm blocks. */
  get guard() { return this.all.some((h) => h.open && h.calm > 0.14); }
}
