// Fighting with your whole body: turns what the camera sees of a skeleton into punches, kicks, blocks, dodges and power-ups.
// Everything is measured in shoulder widths, so how far away you stand does not matter. Nothing here knows about cameras or screens, so it can be tested with made-up people.
// A point is { x, y, z, v }: x to the player's own right (as in a mirror), y up, both in picture heights; z towards the camera, already in shoulder widths; v how sure the camera is.
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, SEEN = 0.5;
const NOSE = 0, SH = [12, 11], EL = [14, 13], WR = [16, 15], HI = [24, 23], KN = [26, 25], AN = [28, 27]; // index 0 is the player's right side, 1 the left
/** One arm, remembered for a third of a second. */
class Arm {
  constructor(k) { this.k = k; this.s = k ? -1 : 1; this.reset(0); }
  reset(t) { this.log = []; this.cool = t + 350; this.hung = t; this.a = null; this.fast = 0; }
  see(w, e, sh, t) {
    const l = this.a, k = l ? 1 - Math.exp(-(t - l.t) / 1000 * 42) : 1, up = hyp(e[0] - sh[0], e[1] - sh[1], e[2] - sh[2]), fo = hyp(w[0] - e[0], w[1] - e[1], w[2] - e[2]), far = hyp(w[0] - sh[0], w[1] - sh[1], w[2] - sh[2]);
    const a = this.a = { t, x: l ? l.x + (w[0] - l.x) * k : w[0], y: l ? l.y + (w[1] - l.y) * k : w[1], z: l ? l.z + (w[2] - l.z) * k : w[2], ex: e[0], ey: e[1], far, st: far / Math.max(0.2, up + fo), go: 0 }; if (l) a.go = hyp(a.x - l.x, a.y - l.y, (a.z - l.z) * 0.6); // st: 1 is a straight arm
    this.log.push(a); while (this.log.length > 2 && t - this.log[0].t > 300) this.log.shift(); if (a.y < -1.35 && a.st > 0.93) this.hung = t; const q = this.log[0], dt = Math.max(0.03, (t - q.t) / 1000); let path = 0; for (let i = 1; i < this.log.length; i++) path += this.log[i].go; this.fast = path / dt; this.net = hyp(a.x - q.x, a.y - q.y, (a.z - q.z) * 0.6); this.dx = a.x - q.x; this.dy = a.y - q.y; this.dz = a.z - q.z; this.from = q; this.len = hyp(this.dx, this.dy, this.dz);
  }
  hit(t) { const a = this.a; this.log = [a]; this.cool = t + 270; }
}
export class Body {
  constructor() { this.reset(); }
  reset() { this.u = 0; this.ok = false; this.guard = this.charge = this.low = this.raise = false; this.arms = [new Arm(0), new Arm(1)]; this.log = []; this.base = null; this.born = null; this.cool = { duck: 0, jump: 0, step: 0, leg: 0 }; this.quiet = 0; this.hold = { guard: 0, charge: 0 }; this.up = 0; this.last = null; this.leg = [null, null]; this.back = null; this.t = 0; this.ground = null; this.both = 0; }
  /** Not sure enough about shoulders and elbows: forget the movement, keep the size. */
  lose(t) { this.ok = this.guard = this.charge = this.low = this.raise = false; if (t - this.t > 700) this.reset(); }
  see(P, t) {
    const out = [], vis = (...k) => k.every((i) => (P[i].v ?? 1) > SEEN); if (!P || !vis(11, 12, 13, 14)) { this.lose(t); return out; }
    if (this.born === null || t - this.t > 700) { this.reset(); this.born = t; this.arms.forEach((a) => a.reset(t)); } const dt = cl((t - this.t) / 1000 || 0.033, 0.005, 0.2); this.t = t; this.ok = true;
    const [r, l] = [P[12], P[11]], c = [(r.x + l.x) / 2, (r.y + l.y) / 2], hips = vis(23, 24), h = hips ? [(P[24].x + P[23].x) / 2, (P[24].y + P[23].y) / 2] : null, raw = Math.max(0.03, hyp(r.x - l.x, r.y - l.y), h ? hyp(c[0] - h[0], c[1] - h[1]) * 0.6 : 0); // sideways to the camera the shoulders look narrow, the back does not
    this.u = this.u ? this.u + (raw - this.u) * (1 - Math.exp(-dt * (raw > this.u ? 7 : 1.6))) : raw; const u = this.u, R = (i) => [(P[i].x - c[0]) / u, (P[i].y - c[1]) / u, P[i].z || 0];
    // ---- where you stand ----
    this.base ||= { x: c[0], y: c[1], h: h ? h[1] : null }; const b = this.base; if (h && b.h === null) b.h = h[1]; let drop = (b.y - c[1]) / u, shift = (c[0] - b.x) / u; const hop = h ? (h[1] - b.h) / u : -drop;
    this.log.push({ t, u: raw, drop, x: c[0] / u, y: c[1] / u }); while (this.log.length > 2 && t - this.log[0].t > 520) this.log.shift(); const ago = (ms) => { let q = this.log[0]; for (const e of this.log) if (t - e.t >= ms) q = e; return q; }, half = ago(480), trek = Math.abs(raw / half.u - 1) > 0.24; if (trek) this.quiet = Math.max(this.quiet, t + 260); // walking up to the phone or away from it is not fighting
    const settled = t - this.born > 650 && t > this.quiet, still = Math.abs(drop) < 0.26, kx = Math.abs(shift) > 0.3 ? 1.6 : 0.7; b.x += (c[0] - b.x) * Math.min(1, dt * (trek ? 6 : t < (this.back?.t || 0) + 500 ? 5 : kx)); const ky = trek ? 6 : still ? 0.6 : Math.min(3, this.off = (this.off || 0) + dt * 0.55) * 0.5; if (still) this.off = 0; b.y += (c[1] - b.y) * Math.min(1, dt * ky); if (h) b.h += (h[1] - b.h) * Math.min(1, dt * ky);
    // ---- arms ----
    const [A, B] = this.arms, both = vis(15, 16); for (const a of this.arms) if (vis(WR[a.k])) a.see(R(WR[a.k]), R(EL[a.k]), R(SH[a.k]), t); else a.reset(t); const nose = vis(NOSE) ? R(NOSE)[1] : 0.75;
    const emit = (m, side) => { out.push({ m, side, t }); return true; }, pushy = (a) => a.dz > 0.42 && a.a.far - a.from.far > 0.22;
    let busy = false; if (both && A.a && B.a) {
      const p = A.a, q = B.a, gap = hyp(p.x - q.x, p.y - q.y), high = p.y > nose + 0.42 && q.y > nose + 0.42; if (high) { this.raise ||= t; this.both = t; } else if (t - this.both > 520) this.raise = false;
      if (settled) {
        if (this.raise && this.both - this.raise > 130 && p.y < 0.42 && q.y < 0.42 && A.dy < -1.05 && B.dy < -1.05) { busy = emit('final', 1); this.raise = false; } // both arms up, then down on their head
        else if (!this.raise && t > Math.min(A.cool, B.cool) && gap < 0.95 && Math.abs(p.x + q.x) < 1.5 && A.dz + B.dz > 0.84 && Math.min(A.dz, B.dz) > 0.3 && Math.min(p.y, q.y) > -1 && Math.max(p.y, q.y) < 0.8 && Math.min(p.far - A.from.far, q.far - B.from.far) > 0.15) busy = emit('blast', 1);
        if (busy) { A.hit(t); B.hit(t); A.cool = B.cool = t + 420; this.quiet2 = t + 300; this.last = null; }
      }
      const cover = (a) => a.a.y > 0.18 && a.a.y < 1.25 && Math.abs(a.a.x) < 0.85 && a.a.y - a.a.ey > 0.35 && a.fast < 3.6, g = !busy && !high && cover(A) && cover(B) && gap < 1.35; this.keep('guard', g, dt, 0.07, 0.1);
      const crouch = (a) => a.a.y < -0.5 && a.a.y > -2 && a.a.st < 0.93 && Math.abs(a.a.ex) > 0.5 && a.net < 0.34 && t - a.hung > 250, shake = (a) => a.a.y < 0.45 && (a.a.st < 0.93 || Math.abs(a.a.x) > 0.95) && a.fast > 1.8 && a.net < 0.5; this.keep('charge', !busy && ((crouch(A) && crouch(B)) || (shake(A) && shake(B))), dt, 0.3, 0.17);
    } else { this.keep('guard', false, dt, 0.07, 0.1); this.keep('charge', false, dt, 0.3, 0.17); this.raise = false; }
    // ---- feet, ducks, hops and steps ----
    const legs = hips && vis(25, 26, 27, 28); let lifted = false; if (legs && settled) lifted = this.kick(P, u, t, dt, emit); else { this.leg = [null, null]; if (!legs) this.ground = null; }
    this.low = drop > 0.34; const then = ago(320), arms = this.raise || (A.a && B.a && A.a.y > 0.6 && B.a.y > 0.6);
    if (settled && !lifted) {
      if (drop > 0.42 && drop - then.drop > 0.27 && t > this.cool.duck) { emit('duck', shift < -0.12 ? -1 : 1); this.cool.duck = t + 620; this.cool.jump = t + 420; this.quiet2 = t + 160; }
      else if (-drop > (arms ? 0.44 : 0.27) && then.drop - drop > 0.2 && hop > (h ? 0.17 : 0) && t > this.cool.jump) { emit('jump', 1); this.cool.jump = t + 750; this.cool.duck = t + 520; this.quiet2 = t + 260; }
      const s = Math.sign(shift), was = ago(380), go = c[0] / u - was.x; if (Math.abs(shift) > 0.46 && Math.abs(go) > 0.4 && Math.sign(go) === s && t > this.cool.step) { this.cool.step = t + 420; if (this.back && t - this.back.t < 1500 && this.back.s === -s) { this.back = { t: -1e9, s: 0 }; b.x = c[0]; } else { emit('step', s); this.back = { t, s }; this.quiet2 = t + 160; } } // coming back to the middle is not a second dodge
    }
    // ---- single punches ----
    if (settled && !busy && !this.raise && t > (this.quiet2 || 0)) for (const a of this.arms) {
      if (!a.a || t < a.cool || a.log.length < 2) continue; const o = this.arms[1 - a.k], p = a.a, q = a.from, s = a.s, calm = !o.a || o.len < Math.max(0.42, a.len * 0.62); if (!calm) continue; const slack = q.t - a.hung < 280; let m = null; // slack: this arm was just hanging down, so it is probably only being lifted
      if ((slack ? a.dz > 0.85 && p.far > 1.05 && p.y > -0.55 : pushy(a) && p.st > q.st + 0.03 && p.y > -0.75) && a.dz > 0.62 * Math.abs(a.dy) && a.dz > 0.5 * Math.abs(a.dx) && p.y < 0.95) { if (o.a && o.dz > 0.24 && hyp(p.x - o.a.x, p.y - o.a.y) < 0.95 && t - (this.wait ||= t) < 110) continue; m = 'jab'; }
      else if (slack) m = null; else if (a.dx * s < -0.72 && Math.abs(a.dx) > 1.15 * Math.abs(a.dy) && q.x * s > 0.3 && p.ey > -0.8 && Math.abs(p.y - p.ey) < 0.62 && p.y > -0.75 && p.y < 0.85) m = 'hook';
      else if (a.dy > 0.72 && a.dy > 1.1 * Math.abs(a.dx) && q.y < -0.4 && q.y > -1.7 && q.st < 0.95 && p.y > -0.35 && p.y < 1.3 && p.st < 0.93 && Math.abs(p.x) < 1 && p.x * s > -0.75 && p.ey < -0.12 && p.z > 0.24) m = 'upper';
      else if (a.dx * s > 0.78 && Math.abs(a.dy) < 0.45 && q.st < 0.8 && p.st > 0.9 && Math.abs(p.y) < 0.5 && Math.abs(q.y) < 0.75) m = 'jab'; // somebody standing sideways
      this.wait = 0; if (!m) continue; if (m === 'jab' && this.last?.m === 'jab' && this.last.k !== a.k && t - this.last.t < 900) m = 'cross'; this.last = { m, k: a.k, t }; emit(m, s); a.hit(t); o.log = o.a ? [o.a] : []; if (m === 'upper') { o.cool = Math.max(o.cool, t + 120); this.cool.jump = Math.max(this.cool.jump, t + 200); } break; // one-two: the other hand straight after a jab
    } return out;
  }
  /** Something you hold: it has to look right for a moment before it counts, and look wrong for a moment before it stops. */
  keep(k, on, dt, a, z) { if (on === this[k]) { this.hold[k] = 0; return; } this.hold[k] += dt; if (this.hold[k] >= (on ? a : z)) { this[k] = on; this.hold[k] = 0; } }
  /** One foot off the floor. Every kick starts like a knee, so it waits a blink to see how far the foot goes. */
  kick(P, u, t, dt, emit) {
    const ay = [P[28].y / u, P[27].y / u], low = Math.min(ay[0], ay[1]); if (this.ground === null) this.ground = low; this.ground += (low - this.ground) * Math.min(1, dt * (low < this.ground ? 9 : 0.7)); let any = false;
    for (const k of [0, 1]) {
      const rise = ay[k] - this.ground, other = ay[1 - k] - this.ground, knee = (P[KN[k]].y - P[HI[k]].y) / u, shin = (P[KN[k]].y - P[AN[k]].y) / u; let g = this.leg[k]; const up = rise > 0.4 && other < 0.34; if (!up) { if (rise < 0.32) this.leg[k] = null; if (g && !g.done && rise > 0.34) any = true; continue; } any = true;
      if (!g) g = this.leg[k] = { t, was: rise, best: rise, at: 0, kn: 0, done: false }; const v = (rise - g.was) / dt; g.was = rise; g.best = Math.max(g.best, rise); if (g.done || t < this.cool.leg) continue; let m = null;
      if (rise > 1.7) m = 'high'; else if (rise > 0.72 && shin < 0.72) { g.at ||= t; if (v < 1.4 || t - g.at > 120) m = 'kick'; } else if (knee > -0.42 && shin >= 0.72) { g.kn ||= t; if (t - g.kn > 135) m = 'knee'; }
      if (m) { g.done = true; this.cool.leg = t + 420; this.quiet2 = t + 220; emit(m, k ? -1 : 1); }
    } return any;
  }
}
