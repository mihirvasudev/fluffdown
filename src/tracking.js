import { restPose, matchArm } from '../shared/pose.js';
import { Hand } from '../shared/hand.js';
import { Hands } from '../shared/hands.js';
import { Body } from '../shared/body.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
class Euro { // smooth when still, instant when fast
  constructor(min = 1.6, beta = 0.5) { this.m = min; this.b = beta; this.d = 0; }
  f(x, dt) { if (this.x === undefined) return (this.x = x); const al = (c) => 1 / (1 + 1 / (6.283 * c * dt)); this.d += ((x - this.x) / dt - this.d) * al(1); return (this.x += (x - this.x) * al(this.m + this.b * Math.abs(this.d))); }
}
/** Webcam -> avatar pose. The video element never leaves this page; nothing here records or uploads. */
export class Tracker {
  constructor() { this.pose = restPose(); this.state = 'off'; this.ok = false; this.lm = null; this.onSwing = null; this.base = null; this.cool = [0, 0]; this.last = [null, null]; this.fps = 0; this.hand = new Hand(); this.see = ''; this.cand = ''; this.act = [0, 0, 0]; this.fore = [false, false]; this.hands = new Hands(); this.bare = false; this.onHand = null; this.body = new Body(); this.mixed = false; this.onMove = null; }
  /** Bare hands only (blasters and boxing), or the whole body (dance and tennis). */
  hold(on) { this.mixed = false; this.bare = on; this.hands.reset(); this.hand.reset(); this.see = this.cand = ''; this.ok = false; this.lm = null; }
  /**
   * Super fight: a whole body and a bare hand both work, and it finds out by itself which one is there. Bodies report to onMove({ m, side, t }) and hold tracker.body.guard / .charge / .raise;
   * hands report to onHand and hold tracker.hands.guard / .charge, exactly as with hold(true). tracker.see says 'body', 'hand', 'arm' or ''.
   */
  brawl(on) { this.hold(false); this.mixed = on; this.body.reset(); this.near = false; this.shots = 0; }
  start() { if (this.state === 'on') return Promise.resolve(); return (this.starting ||= this._start().finally(() => { this.starting = null; })); }
  async _start() {
    this.state = 'camera';
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('insecure'), { name: 'Insecure' });
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false }); this.stream.getTracks().forEach((t) => { t.onended = () => this.stop(); }); // unplugged, or taken back by the phone
    const v = this.video = document.createElement('video'); v.playsInline = v.muted = true; v.srcObject = this.stream; await v.play(); this.state = 'model';
    if (!this.w) {
      this.w = new Worker(new URL('./track-worker.js', import.meta.url), { type: 'module' });
      await new Promise((ok, no) => { const to = setTimeout(() => no(new Error('The body tracker took too long to load')), 60000); this.w.onerror = (e) => { clearTimeout(to); no(new Error(e.message || 'Tracker failed')); }; this.w.onmessage = ({ data }) => { if (!data.ready && !data.error) return; clearTimeout(to); data.ready ? ok() : no(new Error(data.error)); }; this.w.postMessage({ init: location.origin, hands: this.bare }); }).catch((e) => { this.w?.terminate(); this.w = null; this.stop(); throw e; });
    }
    this.w.onmessage = ({ data }) => { this.busy = false; if (data.t && !data.soft && this.state === 'on') this.result(data); };
    if (this.state === 'off') return; this.hand.reset(); this.state = 'on'; this.busy = false; this.pump(this.run = {});
  }
  stop() { this.stream?.getTracks().forEach((t) => t.stop()); this.state = 'off'; this.ok = false; this.lm = null; this.base = null; this.see = this.cand = ''; this.act.fill(0); this.hand.reset(); this.hands.reset(); this.body.reset(); }
  async pump(run) {
    if (this.state !== 'on' || run !== this.run) return;
    const v = this.video; if (!this.busy && v.readyState >= 2 && v.currentTime !== this.vt) { this.vt = v.currentTime; this.busy = true; try { const frame = await createImageBitmap(v); this.w.postMessage({ frame, hands: this.bare || (this.mixed && this.near && ++this.shots % 7 !== 0), t: performance.now() }, [frame]); } catch { this.busy = false; } }
    setTimeout(() => this.pump(run), 8);
  }
  /**
   * Works out by itself how this person is playing: 'body' (standing back, both arms in view), 'arm' (phone in one hand, so whatever is free) or '' (nobody, or only tapping).
   * It has to look the same for a moment before it switches, so it never flickers.
   */
  watch(what, dt) { if (what === this.see) { this.cand = what; this.candT = 0; return; } if (what !== this.cand) { this.cand = what; this.candT = 0; } this.candT += dt; if (this.candT > (what === 'body' ? 0.5 : this.see === 'body' ? 1.6 : 0.35)) this.see = what; }
  /** How well a free arm or hand did this move just now: 0 not moving, 1 to 3. */
  arm(key) { let q = 0; for (const s of [0, 1]) if (this.act[s] > 1.1) { const m = matchArm(this.pose, key, s * 6, this.fore[s]); q = Math.max(q, m > 0.78 ? 3 : m > 0.58 ? 2 : 1); } return q || (this.act[2] > 5 ? 2 : this.act[2] > 2.2 ? 1 : 0); }
  /** Only a hand in view: the one nearest to where it was. Mirrored, so your right is the screen's right. */
  palm(t, hands) { const v = this.video, a = v.videoWidth / v.videoHeight, H = this.hand, l = (hands || []).map((h) => ({ x: (1 - h.x) * a, y: 1 - h.y, s: h.s })).sort((p, q) => (H.p ? Math.hypot(p.x - H.p[0], p.y - H.p[1]) - Math.hypot(q.x - H.p[0], q.y - H.p[1]) : q.s - p.s)), w = H.see(l[0] || null, t); if (w) this.onSwing?.(w); this.act[2] = Math.max(this.act[2], H.v); return !!H.p; }
  /** One hand close to the phone, while fighting. */
  fists(t, hands, dt) { const v = this.video, a = v.videoWidth / v.videoHeight; for (const g of this.hands.see((hands || []).map((h) => ({ x: (1 - h.px) * a, y: 1 - h.py, s: h.s, open: h.open })), t)) this.onHand?.(g); const on = !this.hands.lost; this.near = on; this.watch(on ? 'hand' : '', dt); }
  /** The skeleton in the player's own mirror view, depth in shoulder widths. */
  skeleton(lm, wl) { const v = this.video, a = v.videoWidth / v.videoHeight, w = Math.max(0.12, Math.hypot(wl[11].x - wl[12].x, wl[11].y - wl[12].y, wl[11].z - wl[12].z)), z = (wl[11].z + wl[12].z) / 2, P = (this.P ||= Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, v: 0 }))); for (let i = 0; i < 33; i++) { const l = lm[i], q = P[i], out = l.x < -0.02 || l.x > 1.02 || l.y < -0.02 || l.y > 1.02; q.x = (1 - l.x) * a; q.y = 1 - l.y; q.z = (z - wl[i].z) / w; q.v = out ? 0 : (l.visibility ?? 1); } return P; }
  /** Bare hands. From too far away to see fingers, the wrists still point. */
  bareHands({ t, lm, hands, only }) {
    const v = this.video, a = v.videoWidth / v.videoHeight, dt = cl((t - (this.t || t - 33)) / 1000, 0.008, 0.2); this.t = t; this.fps += (1 / dt - this.fps) * 0.1; let l = (only ? hands : []).map((h) => ({ x: (1 - h.px) * a, y: 1 - h.py, s: h.s, open: h.open })); this.ok = false; this.lm = null;
    if (!only && lm) { const sw = Math.max(0.08, Math.hypot((lm[11].x - lm[12].x) * a, lm[11].y - lm[12].y)); l = [16, 15].filter((i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].y < Math.max(lm[23].y, lm[24].y) - 0.03 && lm[i].y < 1 && lm[i].x > 0 && lm[i].x < 1).map((i) => ({ x: (1 - lm[i].x) * a, y: 1 - lm[i].y, s: sw * 0.5, open: null })); }
    for (const g of this.hands.see(l, t)) this.onHand?.(g); this.watch(this.hands.lost ? '' : 'hand', dt);
  }
  result({ t, lm, wl, hands, only }) {
    if (this.bare) return this.bareHands({ t, lm, hands, only }); if (only && !this.mixed) return;
    const dt = cl((t - (this.t || t - 33)) / 1000, 0.008, 0.2); this.t = t; this.fps += (1 / dt - this.fps) * 0.1; for (let i = 0; i < 3; i++) this.act[i] *= Math.exp(-dt / 0.3);
    if (only) { this.ok = false; this.lm = null; return this.fists(t, hands, dt); }
    if (!lm) { this.ok = false; this.lm = null; this.last = [null, null]; if (this.mixed) { this.body.lose(t); return this.fists(t, hands, dt); } this.watch(this.palm(t, hands) ? 'arm' : '', dt); return; }
    this.F ||= Array.from({ length: 33 * 3 }, () => new Euro()); this.G ||= Array.from({ length: 66 }, () => new Euro(1.8, 1.2));
    const asp = this.video.videoWidth / this.video.videoHeight;
    // mirror view: x to the player's own right-hand side of the screen, y up, z towards the camera
    const W = wl.map((p, i) => [this.F[i * 3].f(-p.x, dt), this.F[i * 3 + 1].f(-p.y, dt), this.F[i * 3 + 2].f(-p.z * 0.65, dt)]);
    const I = lm.map((p, i) => [this.G[i * 2].f((1 - p.x) * asp, dt), this.G[i * 2 + 1].f(1 - p.y, dt)]); this.lm = lm;
    const vis = (...k) => k.every((i) => (lm[i].visibility ?? 1) > 0.5 && lm[i].x > -0.02 && lm[i].x < 1.02 && lm[i].y > -0.02 && lm[i].y < 1.02);
    const near = (i) => (lm[i].visibility ?? 1) > 0.35 && Math.abs(lm[i].x - 0.5) < 0.85 && Math.abs(lm[i].y - 0.5) < 0.85, top = near(11) || near(12), hips = vis(23, 24), sw = Math.hypot(I[11][0] - I[12][0], I[11][1] - I[12][1]) || 0.2;
    this.ok = vis(11, 12, 13, 14); this.fore = [vis(16), vis(15)]; const wrist = this.fore[0] || this.fore[1], free = top && (wrist || vis(13) || vis(14)), whole = this.ok && (hips || (sw < 0.4 * asp && wrist)), palm = !this.mixed && !wrist && this.palm(t, hands);
    if (this.mixed) { if (whole) { this.near = false; this.watch('body', dt); for (const m of this.body.see(this.skeleton(lm, wl), t)) this.onMove?.(m); } else { this.body.lose(t); hands?.length || !free ? this.fists(t, hands, dt) : this.watch('arm', dt); } }
    else this.watch(whole ? 'body' : free || palm ? 'arm' : '', dt);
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
      [[16, 14], [15, 13]].forEach(([w1, el], s) => { const j = vis(w1) ? w1 : vis(el) ? el : 0, o = this.was?.[s], q = j && [(I[j][0] - sx) / sw, (I[j][1] - sy) / sw, j]; (this.was ||= [])[s] = q; if (q && o && o[2] === j) this.act[s] = Math.max(this.act[s], Math.hypot(q[0] - o[0], q[1] - o[1]) / dt * (j === el ? 1.6 : 1)); }); // how much each arm is moving
      [16, 15].forEach((wr, s) => { // swings: wrist speed in shoulder-widths per second
        const x = (I[wr][0] - sx) / sw, y = (I[wr][1] - sy) / sw, l = this.last[s]; this.last[s] = [x, y]; if (!l || !vis(wr)) return;
        const vx = (x - l[0]) / dt, vy = (y - l[1]) / dt, v = Math.hypot(vx, vy); const w = this.arc?.s === s ? this.arc : null;
        // a swing is judged on the whole arc: start when the hand gets quick, decide ~110 ms later
        if (w) { if (t - w.t > 110 || v < w.v * 0.45) { this.arc = null; const ax = x - w.x, ay = y - w.y; this.onSwing?.({ side: s ? -1 : 1, vx: ax, vy: ay * 0.85, v: w.v, t: w.t }); } else w.v = Math.max(w.v, v); }
        else if (!this.arc && v > 5.2 && t > Math.max(...this.cool)) { this.cool[s] = t + 480; this.arc = { s, x: l[0], y: l[1], v, t }; }
      });
    }
  }
  /** Self-only preview: a doodle skeleton, drawn on this device for this player. */
  draw(cv, showVideo) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.save(); g.fillStyle = '#26202f'; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1);
    const v = this.video; if (!v?.videoWidth) { g.restore(); return; } const s = Math.max(w / v.videoWidth, h / v.videoHeight), vw = v.videoWidth * s, vh = v.videoHeight * s, ox = (w - vw) / 2, oy = (h - vh) / 2;
    if (showVideo) { g.globalAlpha = 0.55; g.drawImage(v, ox, oy, vw, vh); g.globalAlpha = 1; }
    if (this.bare || (this.mixed && this.see === 'hand')) for (const q of this.hands.all) { g.fillStyle = q.fist ? '#ff6f59' : '#4be08c'; g.beginPath(); g.arc(ox + (1 - q.x / (v.videoWidth / v.videoHeight)) * vw, oy + (1 - q.y) * vh, w * (q.fist ? 0.075 : 0.11), 0, 7); g.fill(); }
    { const H = this.hand; if (H.p && this.see === 'arm') { g.fillStyle = '#4be08c'; g.beginPath(); g.arc(ox + (1 - H.p[0] / (v.videoWidth / v.videoHeight)) * vw, oy + (1 - H.p[1]) * vh, w * 0.08, 0, 7); g.fill(); } }
    const l = this.lm; if (l) { g.lineCap = 'round'; g.lineWidth = w * 0.028; const P = (i) => [ox + l[i].x * vw, oy + l[i].y * vh]; for (const [c, ...k] of [['#ffd23f', 11, 12, 24, 23, 11], ['#ff6f59', 12, 14, 16], ['#2fd6c3', 11, 13, 15], ['#fff3dc', 24, 26, 28], ['#fff3dc', 23, 25, 27]]) { g.strokeStyle = c; g.beginPath(); k.filter((i) => (l[i].visibility ?? 1) > 0.4).forEach((i, n) => g[n ? 'lineTo' : 'moveTo'](...P(i))); g.stroke(); } const [x, y] = P(0); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, w * 0.05, 0, 7); g.fill(); }
    g.restore();
  }
}
