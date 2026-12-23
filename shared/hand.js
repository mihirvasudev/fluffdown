// When only a hand is in the picture (the other one is holding the phone): how fast it moves, and quick swipes.
// Everything is measured in palm lengths, so it works the same close up or at arm's length. x runs to the player's right, y runs up.
export class Hand {
  constructor() { this.reset(); }
  reset() { this.log = []; this.size = 0; this.cool = 0; this.seen = -1e9; this.p = null; this.v = 0; }
  /** One look at the picture. h: {x, y, s} or null, t in ms. Returns a swipe if one just happened. */
  see(h, t) {
    if (!h) { if (t - this.seen > 350) { this.p = null; this.log.length = 0; this.v = 0; } return null; }
    if (t - this.seen > 350) this.log.length = 0; this.seen = t; const s = this.size = this.size ? this.size + (Math.max(h.s, this.size * 0.75) - this.size) * 0.15 : h.s; this.p = [h.x, h.y];
    this.log.push([t, h.x, h.y]); while (this.log.length > 2 && t - this.log[0][0] > 170) this.log.shift(); const [t0, x0, y0] = this.log[0], vx = (h.x - x0) / s, vy = (h.y - y0) / s, d = Math.hypot(vx, vy); this.v = t - t0 < 30 ? 0 : d / ((t - t0) / 1000);
    if (t < this.cool || t - t0 < 30 || d < 1.05) return null; this.cool = t + 480; this.log.length = 0; return { vx, vy, v: d, side: vx < 0 ? -1 : 1, t };
  }
}
