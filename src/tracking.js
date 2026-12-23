import { restPose, N } from '../shared/pose.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
class Euro { // smooth when still, instant when fast
  constructor(min = 1.6, beta = 0.5) { this.m = min; this.b = beta; this.d = 0; }
  f(x, dt) { if (this.x === undefined) return (this.x = x); const al = (c) => 1 / (1 + 1 / (6.283 * c * dt)); this.d += ((x - this.x) / dt - this.d) * al(1); return (this.x += (x - this.x) * al(this.m + this.b * Math.abs(this.d))); }
}
/** Webcam -> avatar pose. The video element never leaves this page; nothing here records or uploads. */
export class Tracker {
  constructor() { this.pose = restPose(); this.state = 'off'; this.ok = false; this.lm = null; this.onSwing = null; this.base = null; this.cool = [0, 0]; this.last = [null, null]; this.fps = 0; }
  async start() {
    if (this.state === 'on') return; if (this.starting) return this.starting;
    return (this.starting = this._start().finally(() => { this.starting = null; }));
  }
  async _start() {
    this.state = 'camera';
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('insecure'), { name: 'Insecure' });
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false }); this.stream.getTracks().forEach((t) => { t.onended = () => this.stop(); }); // unplugged, or taken back by the phone
    const v = this.video = document.createElement('video'); v.playsInline = v.muted = true; v.srcObject = this.stream; await v.play(); this.state = 'model';
    if (!this.w) {
      this.w = new Worker(new URL('./track-worker.js', import.meta.url), { type: 'module' });
      await new Promise((ok, no) => { const to = setTimeout(() => no(new Error('The body tracker took too long to load')), 60000); this.w.onerror = (e) => { clearTimeout(to); no(new Error(e.message || 'Tracker failed')); }; this.w.onmessage = ({ data }) => { clearTimeout(to); data.ready ? ok() : no(new Error(data.error)); }; this.w.postMessage({ init: location.origin }); }).catch((e) => { this.w.terminate(); this.w = null; this.stop(); throw e; });
    }
    this.w.onmessage = ({ data }) => { this.busy = false; if (data.t) this.result(data); };
    this.state = 'on'; this.busy = false; this.pump();
  }
  stop() { this.stream?.getTracks().forEach((t) => t.stop()); this.state = 'off'; this.ok = false; this.lm = null; this.base = null; }
  async pump() {
    if (this.state !== 'on') return;
    const v = this.video; if (!this.busy && v.readyState >= 2 && v.currentTime !== this.vt) { this.vt = v.currentTime; this.busy = true; try { const frame = await createImageBitmap(v); this.w.postMessage({ frame, t: performance.now() }, [frame]); } catch { this.busy = false; } }
    setTimeout(() => this.pump(), 8);
  }
  result({ t, lm, wl, hands }) {
    const dt = cl((t - (this.t || t - 33)) / 1000, 0.008, 0.2); this.t = t; this.fps += (1 / dt - this.fps) * 0.1;
    if (!lm) { this.ok = false; this.lm = null; this.why = 'nobody'; return; }
    this.F ||= Array.from({ length: 33 * 3 }, () => new Euro()); this.G ||= Array.from({ length: 66 }, () => new Euro(1.8, 1.2));
    const asp = this.video.videoWidth / this.video.videoHeight;
    // mirror view: x to the player's own right-hand side of the screen, y up, z towards the camera
    const W = wl.map((p, i) => [this.F[i * 3].f(-p.x, dt), this.F[i * 3 + 1].f(-p.y, dt), this.F[i * 3 + 2].f(-p.z * 0.65, dt)]);
    const I = lm.map((p, i) => [this.G[i * 2].f((1 - p.x) * asp, dt), this.G[i * 2 + 1].f(1 - p.y, dt)]); this.lm = lm;
    const vis = (...k) => k.every((i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].x > -0.02 && lm[i].x < 1.02 && lm[i].y > -0.02 && lm[i].y < 1.02);
    const top = vis(11, 12), arms = vis(13, 14), hips = vis(23, 24); this.ok = top && arms; const sw = Math.hypot(I[11][0] - I[12][0], I[11][1] - I[12][1]) || 0.2;
    this.why = !top ? 'nobody' : sw > 0.42 * asp ? 'close' : !arms || !hips ? 'arms' : 'good';
    const p = this.pose, dir = (o, a, b) => { const d = [0, 1, 2].map((k) => W[b][k] - W[a][k]), l = Math.hypot(...d) || 1; for (let k = 0; k < 3; k++) p[o + k] = d[k] / l; };
    if (top) {
      if (vis(14) || vis(16)) dir(0, 12, 14); if (vis(16)) dir(3, 14, 16); if (vis(13) || vis(15)) dir(6, 11, 13); if (vis(15)) dir(9, 13, 15);
      const legs = vis(25, 26) && hips; p[34] = legs ? 1 : 0; if (legs) { dir(12, 24, 26); dir(18, 23, 25); vis(28) ? dir(15, 26, 28) : dir(15, 24, 26); vis(27) ? dir(21, 25, 27) : dir(21, 23, 25); }
      const sx = (I[11][0] + I[12][0]) / 2, sy = (I[11][1] + I[12][1]) / 2;
      if (hips) { const hx = (I[23][0] + I[24][0]) / 2, hy = (I[23][1] + I[24][1]) / 2; p[24] = Math.atan2(sx - hx, Math.max(0.05, sy - hy)); } else p[24] *= 0.9;
      p[26] = cl((W[11][2] - W[12][2]) * 1.6, -0.7, 0.7) * 0.8;
      const er = I[8], el = I[7], ed = Math.hypot(er[0] - el[0], er[1] - el[1]) || 0.1; p[27] = -Math.atan2(er[1] - el[1], Math.abs(er[0] - el[0]) + 0.01); p[28] = cl(((I[0][0] - (er[0] + el[0]) / 2) / ed) * 1.3, -0.8, 0.8); p[29] = cl(((I[0][1] - (er[1] + el[1]) / 2) / ed + 0.25) * 0.8, -0.4, 0.4);
      // where you naturally stand is "centre"; it drifts slowly so nobody has to recalibrate
      this.base ||= { x: sx, y: sy, w: sw }; const q = this.base, k = Math.min(1, dt * 0.25); q.x += (sx - q.x) * k * 0.6; q.y += (sy - q.y) * k; q.w += (sw - q.w) * k;
      p[30] = cl((sx - q.x) / q.w * 0.7, -1, 1); const h = (sy - q.y) / q.w; p[31] = cl(Math.abs(h) < 0.12 ? 0 : (h - Math.sign(h) * 0.12) * 1.3, -1, 1);
      for (const [k2, wr] of [[32, 16], [33, 15]]) { let b = null, bd = 0.22; for (const h2 of hands || []) { const d = Math.hypot(h2.x - lm[wr].x, h2.y - lm[wr].y); if (d < bd) { bd = d; b = h2; } } p[k2] = !b ? 0 : b.open > 1.62 ? 2 : b.open < 1.2 ? 1 : 0; }
      [16, 15].forEach((wr, s) => { // swings: wrist speed in shoulder-widths per second
        const x = (I[wr][0] - sx) / sw, y = (I[wr][1] - sy) / sw, l = this.last[s]; this.last[s] = [x, y]; if (!l || !vis(wr)) return;
        const vx = (x - l[0]) / dt, vy = (y - l[1]) / dt, v = Math.hypot(vx, vy); const w = this.arc?.s === s ? this.arc : null;
        // a swing is judged on the whole arc: start when the hand gets quick, decide ~110 ms later
        if (w) { if (t - w.t > 110 || v < w.v * 0.45) { this.arc = null; const ax = x - w.x, ay = y - w.y; this.onSwing?.({ side: s ? -1 : 1, vx: ax, vy: ay * 0.85, v: w.v, t: w.t }); } else w.v = Math.max(w.v, v); }
        else if (!this.arc && v > 5.2 && t > Math.max(...this.cool)) { this.cool[s] = t + 480; this.arc = { s, x: l[0], y: l[1], v, t }; }
      });
    }
    void N;
  }
  /** Self-only preview: a doodle skeleton, drawn on this device for this player. */
  draw(cv, showVideo) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.save(); g.fillStyle = '#26202f'; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1);
    const v = this.video; if (!v?.videoWidth) { g.restore(); return; } const s = Math.max(w / v.videoWidth, h / v.videoHeight), vw = v.videoWidth * s, vh = v.videoHeight * s, ox = (w - vw) / 2, oy = (h - vh) / 2;
    if (showVideo) { g.globalAlpha = 0.55; g.drawImage(v, ox, oy, vw, vh); g.globalAlpha = 1; }
    const l = this.lm; if (l) { g.lineCap = 'round'; g.lineWidth = w * 0.028; const P = (i) => [ox + l[i].x * vw, oy + l[i].y * vh]; for (const [c, ...k] of [['#ffd23f', 11, 12, 24, 23, 11], ['#ff6f59', 12, 14, 16], ['#2fd6c3', 11, 13, 15], ['#fff3dc', 24, 26, 28], ['#fff3dc', 23, 25, 27]]) { g.strokeStyle = c; g.beginPath(); k.forEach((i, n) => g[n ? 'lineTo' : 'moveTo'](...P(i))); g.stroke(); } const [x, y] = P(0); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, w * 0.05, 0, 7); g.fill(); }
    g.restore();
  }
}
