// THE MOTION EYES: a second, very cheap pair of eyes beside the models. Each camera picture is shrunk to 48 x 36 grey dots, on this device and in this page only, and compared with one a moment earlier.
// That tells within one picture that something moved, how much, where and which way: in any light, for any part of a body, while the models are still loading and when they see nobody.
// The dots are overwritten by the next picture. Only the handful of numbers below goes on to the move finder (shared/mover.js).
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), W = 48, H = 36, N = W * H, KEEP = 5, AGO = 66;
/**
 * The sums, without a camera (tested in test/motion.test.js). feed(grid, t, box) returns { on, amount, x, y, dx, dy, light, dark, still, box }:
 *   on      false for the first picture, after a hole, and when the box has just moved: then there is nothing to compare with
 *   amount  part (0 to 1) of the watched dots that changed, compared with about 66 ms earlier, so 10 and 30 pictures a second give the same size of number
 *   x, y    the middle of the change, dx, dy how far that middle went since the last picture. Mirrored, y up, in picture heights: the same places as in shared/mover.js
 *   light   average brightness 0 to 255, dark: too dark to see anybody, or a covered lens, still: ms for which not one dot has changed at all (a frozen picture: a real camera always has some noise)
 * HOW BIG IS IT? Measured on 24 December through the real page with a drawn puppet (not a person), amount in %: at rest 0 to 0.4. At 70 cm / 2 m / 3 m in good light: a thrust at the camera 7 / 3 / 0.8, a wide swing 10 / 7.5 / 10,
 * a hand going up 7 / 6 / 4, swaying by 3 cm 5 / 5 / 6, turning the head 2 / 1.6 / 1, a step aside 25 / 24 / 16. In a dim room about half of that. So it is quick and sure that something happened, but sway and swings overlap:
 * the direction, how sudden it was and what the models say have to decide.
 */
export class Motion {
  constructor() { this.ring = Array.from({ length: KEEP }, () => ({ g: new Float32Array(N), t: -1e9, m: 0, id: 0 })); this.n = 0; this.sort = new Float32Array(Math.ceil(N / 7)); this.out = { on: false, amount: 0, x: 0.67, y: 0.5, dx: 0, dy: 0, light: 0, dark: false, still: 0, box: null }; this.reset(); }
  reset() { for (const r of this.ring) r.t = -1e9; this.id = 0; this.last = -1e9; this.stillAt = 0; this.wasX = null; Object.assign(this.out, { on: false, amount: 0, dx: 0, dy: 0, dark: false, still: 0 }); }
  /** grid: N grey values, top left first, as the camera gives them (not mirrored). box { x, y, w, h } is the part of the picture they show, in parts of the picture, y down; a is the shape of the whole picture. */
  feed(grid, t, box, a = 4 / 3) {
    const o = this.out, key = box ? box.id : 0; if (key !== this.id) { this.id = key; this.wasX = null; } const now = this.ring[this.n++ % KEEP]; let m = 0, dev = 0, same = true; const prev = this.ring[(this.n + KEEP - 2) % KEEP], old = prev.g;
    for (let i = 0; i < N; i++) { const v = grid[i]; m += v; if (same && v !== old[i]) same = false; } m /= N; for (let i = 0; i < N; i += 3) dev += Math.abs(grid[i] - m); dev /= N / 3;
    now.t = t; now.m = m; now.id = key; now.g.set(grid); o.light = m; o.dark = m < 20 || (m < 42 && dev < 5); o.box = box || null; if (!same || prev.id !== key || t - prev.t > 1500) this.stillAt = t; o.still = t - this.stillAt; this.last = t; o.on = false; o.amount = o.dx = o.dy = 0;
    let ref = null, bd = 1e9; for (const r of this.ring) { const d = t - r.t; if (r === now || r.id !== key || d < 24 || d > 320) continue; const e = Math.abs(d - AGO); if (e < bd) { bd = e; ref = r; } } if (!ref) { this.wasX = null; return o; } o.on = true;
    // a lamp or the camera's own brightness control changes every dot at once: that is taken off first. Then a dot has to change more than this picture's own noise
    const g = ref.g, gain = Math.max(0.5, Math.min(2, (m + 4) / (ref.m + 4))), S = this.sort; let k = 0; for (let i = 0; i < N; i += 7) S[k++] = Math.abs(grid[i] - g[i] * gain); S.sort(); const lim = 3 + m * 0.03 + S[k >> 1] * 4; let c = 0, sx = 0, sy = 0, sw = 0;
    for (let i = 0; i < N; i++) { const q = Math.abs(grid[i] - g[i] * gain); if (q > lim) { const w = Math.min(q, 60); c++; sw += w; sx += w * (i % W); sy += w * ((i / W) | 0); } }
    const gap = t - ref.t; o.amount = c / N * (gap > 90 ? Math.sqrt(90 / gap) : 1); if (c < 3) { this.wasX = null; return o; } // one or two dots are nothing
    const b = box || ALL, x = (1 - (b.x + (sx / sw + 0.5) / W * b.w)) * a, y = 1 - (b.y + (sy / sw + 0.5) / H * b.h); if (this.wasX !== null) { o.dx = x - this.wasX; o.dy = y - this.wasY; } this.wasX = x; this.wasY = y; o.x = x; o.y = y; return o;
  }
}
const ALL = { x: 0, y: 0, w: 1, h: 1 };
/** The part of the picture around the player: about five heads wide. It stays where it is until they have really moved, because after every change there is one picture with nothing to compare. */
export class Around {
  constructor() { this.reset(); } reset() { this.b = null; this.id = 0; this.at = -1e9; }
  /** x, y: the middle of the head, mirrored, y up. head: its width. All in picture heights. */
  see(x, y, head, a, t) {
    this.at = t; head = cl(head, 0.02, 0.6); const h = cl(head * 5, 0.24, 1), w = Math.min(1, h * (4 / 3) / a), b = this.b; if (b && Math.hypot(x - b.cx, y - b.cy) < head * 0.9 && Math.abs(Math.log(head / b.head)) < 0.28) return;
    if (h > 0.86 && (!b || b.w === 1)) { this.b = null; if (b) this.id++; return; } this.b = { id: ++this.id, cx: x, cy: y, head, x: cl(1 - x / a - w / 2, 0, 1 - w), y: cl(1 - y - h * 0.36, 0, 1 - h), w, h };
  }
  /** Lost for a while: watch everything again. */
  box(t) { if (this.b && t - this.at > 2500) this.b = null; return this.b; }
}
/** The part that needs a page: video in, numbers out. */
export class MotionEyes {
  constructor() { this.m = new Motion(); this.around = new Around(); this.grid = new Float32Array(N); this.cost = 0; this.at = -1e9; }
  reset() { this.m.reset(); this.around.reset(); this.at = -1e9; }
  /** One look, or null if this picture is skipped because the device is slow. */
  look(v, t) {
    if (t - this.at < (this.cost > 5 ? 90 : this.cost > 2.5 ? 60 : 28)) return null; this.at = t; const s = performance.now();
    if (!this.g) { const c = document.createElement('canvas'); c.width = W; c.height = H; this.g = c.getContext('2d', { alpha: false, willReadFrequently: true }); this.g.imageSmoothingEnabled = true; this.g.imageSmoothingQuality = 'high'; }
    const vw = v.videoWidth, vh = v.videoHeight, b = this.around.box(t); if (b) this.g.drawImage(v, b.x * vw, b.y * vh, b.w * vw, b.h * vh, 0, 0, W, H); else this.g.drawImage(v, 0, 0, W, H);
    const d = this.g.getImageData(0, 0, W, H).data, G = this.grid; for (let i = 0, j = 0; i < N; i++, j += 4) G[i] = d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11; const o = this.m.feed(G, t, b, vw / vh); this.cost += (performance.now() - s - this.cost) * 0.08; return o;
  }
}
