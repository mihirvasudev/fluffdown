import * as THREE from 'three';
import { POP, cl, part, soft, struck } from '../hic.js';
/** `heads`: for tennis, dance and boxing. */
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), NECK = new THREE.Vector3(0, 0.62, 0), PI = Math.PI, ARM = 0.43;
/** The path: up, past each other and towards us (metres), how big in the middle. turn: how body 0 is turned. */
const WAY = { tennis: { up: 0.45, side: 1.2, near: 2.6, turn: PI, big: 1.5 }, dance: { up: 0.3, side: 0.42, near: 0.4, turn: 0, big: 1.05 }, fight: { up: 0.4, side: 0.5, near: 0, turn: PI, big: 1 } };
/** Seconds: until they arrive, how long they stand still half way, and how long the way back takes. */
const ON = 1.1, STARE = 0.2, HOME = 0.8;
/** Seconds of the three parts in tennis. LONG: only a ball that flies at least so many ms is long enough, and all of it is over before his next one comes. */
const NET = [0.42, 0.86, 1.32], LONG = 1180;
/** Seconds of the four parts in the dance. LOST: the path, seen from his neck (metres, turns), and for how much of it he uses his hands. */
const LOSE = [0.16, 0.56, 1.55, 1.9], LOST = { on: false, at: new THREE.Vector3(), roll: 0, yaw: 0, hands: 0, u: 9, turn: 0, grip: 0 }, FRONT = new THREE.Vector3(0, 0, 1), HALF = 0.36, LOW = 1.02;
/** Seconds of the parts in boxing. BUSY: what comes first. */
const WRONG = [0.5, 1.35, 1.85], BUSY = ['show', 'wall', 'air', 'down'];
// one set of numbers for every picture: P where the necks are, S and R how big and how turned the bodies are
const P = [V(), V()], S = [V(), V()], R = [Q(), Q()], q0 = Q(), q1 = Q(), q2 = Q(), p = V(), s = V(), side = V(), near = V(), n = V(), E = V(), H = V(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), there = [true, true];
/** 0 to 1, standing still for a moment in the middle. */
export const stop = (k) => { const m = STARE / (ON - POP) / 2; return k < 0.5 - m ? soft(k / (0.5 - m)) * 0.47 : k > 0.5 + m ? 0.53 + 0.47 * soft((k - 0.5 - m) / (0.5 - m)) : 0.47 + (0.03 * (k - 0.5 + m)) / m; };
const once = (now, t0) => { const k = cl((now - t0) / 380); return k >= 1 ? 0 : 2 * PI * (1 - (1 - k) ** 3); }, ring = (t) => (t < 0 ? 0 : Math.exp(-9 * t) * Math.sin(34 * t));

export const heads = {
  quiet: true,
  ready(h) {
    const both = h.av.map(part), pick = [0, 1].find((k) => both.some((l) => l[k].children.length));
    h.s.way = WAY[h.game]; h.s.whirls = [-9e9, -9e9]; h.s.turn = [h.s.way.turn, 0]; h.s.said = h.s.off = h.s.fly = h.s.run = h.s.bump = h.s.shock = h.s.late = 0; h.s.let = 1; LOST.on = false; LOST.u = 9; LOST.turn = LOST.grip = LOST.hands = 0; h.s.shoes = pick === undefined; h.s.keep = h.av.map((a, i) => (h.s.shoes ? a.legs[0].f : both[i][pick])); // hats, or else glasses, or else shoes
    h.s.lift = h.av.map((a, i) => { const top = (x) => (x.look.species === 6 ? 0.34 : 0.2); return pick || h.s.shoes || both[i][0].position.y < 0.1 ? 0 : top(h.av[1 - i]) - top(a); });
  },
  end(h) { if (!h.dance) return; for (const e of h.g.who) e.style.visibility = ''; h.g.crown = null; }, // elsewhere `who` may be something else: in tennis it is the name of the rival
  /** The head on this body goes round once. */
  whirl(h, i, vol) { const now = performance.now(); if (h.calm || h.t < ON + 0.1 || h.u > -0.5 || now - h.s.whirls[i] < 380) return; h.s.whirls[i] = now; if (vol) h.app.audio.toy('whistle', { vol }); h.av[1 - i].setFace(['wow', 'oops', 'happy'][h.s.said++ % 3], 1); },
  hear(h, m) {
    const me = (w) => (w === h.app.seat ? 0 : 1); if (h.fight && m.k === 'land' && ['hit', 'block'].includes(m.res)) { this.whirl(h, me(m.who), 0.4); if (m.res === 'hit' && h.t > ON && h.u < 0) { h.av[me(m.who)].setFace('oops', 0.8); if (!me(m.who) && h.t > 3) h.s.shock = 1; } }
    if (h.dance && m.k === 'g') { const w = me(m.who); if (m.q === 3) this.whirl(h, w, 0); if (!w && m.q > 1 && h.t > 3) h.s.shock = 1; }
  },
  draw(h, t, u, dt) {
    const { av, calm } = h, back = u > -0.5, home = !back ? 0 : calm ? (h.step > 7 ? 1 : 0) : cl((u - POP) / HOME), k = back || calm ? 1 : cl((t - POP) / (ON - POP)), a = h.app.audio, face = (f, secs) => { for (const x of av) x.setFace(f, secs); }, pop = () => { for (const i of [0, 1]) a.toy('pop!', { semi: i * 7 }); this.puff(h, 7); };
    if (h.dance) { const on = k >= 1 && u < 0 && !!h.g.crown; h.g.who.forEach((e, i) => { e.style.visibility = u < POP + HOME && !(on && h.g.saying?.[i]) ? 'hidden' : ''; }); } /* 'You' and 'Rival' are hidden. How good a move was is still said, over the head that is there now */
    if (h.tennis) this.play(h, t, back, dt); if (h.dance) this.lose(h, t, back); if (h.fight) this.wrong(h, t, back, dt);
    if (!calm && !back) { if (!h.s.off) { h.s.off = 1; pop(); face('wow', 1.5); } else if (h.s.off === 1 && k > 0.42) { h.s.off = 2; a.toy('ooh', { vol: 0.9 }); } else if (h.s.off === 2 && k >= 1) { h.s.off = 3; a.toy('boop'); face('oops', 1.1); this.puff(h, 4); } }
    if (!calm && back && u >= POP) { if (!h.s.fly) { h.s.fly = 1; pop(); face('wow', 1); } else if (h.s.fly === 1 && home >= 1) { h.s.fly = 2; a.toy('boop', { semi: 5 }); face('happy', 1.4); } }
    if (h.dance) h.g.crown = null; if (home < 1 || (!calm && u < POP + HOME + 0.4)) this.place(h, k, home, t, u); if (home) this.stay(h, home, u);
    if (!calm && !back && t < 1.75) for (const i of [0, 1]) if (!h.g.f?.[i].act) this.feel(h, av[i], cl((t - POP) / 0.12) * cl((1.75 - t) / 0.2), t + i * 0.4, k >= 1); if (LOST.on) this.feel(h, av[1], LOST.hands, t, true, LOST.at); else if (LOST.hands) this.feel(h, av[1], LOST.hands, t, true, LOST.grip ? LOST.at : null);
  },
  /** Tennis. */
  play(h, t, back, dt) {
    const s = h.g.shot, now = performance.now(), o = h.av[1], a = h.app.audio, by = struck(h); if (!by) this.whirl(h, 0, 0.5); else if (by > 0 && !h.s.run && !h.calm && !back && t > 4 && !s.el && s.end - now > LONG && !h.acts) h.s.run = now + 140;
    const k = (now - h.s.run) / 1000; if (!(k > 0 && k < NET[2])) return; if (h.acts) h.s.let = Math.max(0, h.s.let - dt * 7); /* a scene of his own begins: this one stops */ const c = h.s.let, b = h.loan.take(o.root), z = b.position.z, size = b.scale.y; let x, y, tilt;
    if (k < NET[0]) { const q = k / NET[0]; x = q * (0.5 + 0.5 * q); y = 0.45 * Math.abs(Math.sin(q * PI * 3)); tilt = 0.4 * soft(cl(q * 4)); } else if (k < NET[1]) { const q = k - NET[0]; if (!h.s.bump) { h.s.bump = 1; a.fx('bonk'); a.toy('boing'); o.setFace('wow', 1.6); h.av[0].setFace('oops', 1.6); h.W.sparks.emit({ at: { x: b.position.x, y: 1.6, z: 0.2 }, n: 6, colors: ['#ffe14a', '#fff'], size: 0.5, speed: 3.4, up: 2, life: 0.8, shape: 1, gravity: 3 }); } tilt = 1.62 - 1.2 * Math.exp(-13 * q) * Math.cos(22 * q); x = 1; y = 0; }
    else { const q = (k - NET[1]) / (NET[2] - NET[1]); if (h.s.bump === 1) { h.s.bump = 2; a.toy('boing', { semi: 5 }); } x = 1 - q; y = Math.sin(q * PI) * 1.5; tilt = 1.6 - (1.6 + 2 * PI) * q; if (q > 0.93) o.land = 1; }
    const hang = soft(cl((k - NET[0]) / 0.1)) * (1 - soft(cl((k - NET[1]) / 0.2))), waist = 0.95 * size * c; tilt *= c; b.position.z = z + (0.1 - z) * x * c; b.position.y += y * c; b.rotation.x = tilt; b.position.z -= Math.sin(tilt) * waist * hang; b.position.y += (0.98 * c - Math.cos(tilt) * waist) * hang;
  },
  /** Dance. Once, and never while he is on the floor anyway. */
  lose(h, t, back) {
    const { s, g } = h, now = performance.now(), b = h.av[1], a = h.app.audio, busy = !!(b.tum || g.fall?.[1]?.on || h.acts); LOST.on = false; LOST.hands = 0; if (!s.run) { if (h.calm || busy || back || t < 3 || h.till - now < 3000 || !(s.shock || t > 7)) return; s.run = now; a.toy('pop!', { semi: 9 }); h.av[0].setFace('wow', 1.5); }
    let u = (now - s.run) / 1000; if ((busy || back) && u < LOSE[2]) { s.run = now - LOSE[2] * 1000; u = LOSE[2]; } LOST.u = u - LOSE[3]; if (u >= LOSE[3]) { if (s.bump === 1) { s.bump = 2; a.toy('pop!', { semi: 2 }); h.av[0].setFace('happy', 1); } return; }
    if (!s.bump && u >= LOSE[1]) { s.bump = 1; a.toy('boop', { semi: -5 }); b.land = Math.max(b.land, 0.5); h.av[0].setFace('oops', 1); }
    const up = Math.sin(PI * cl(u / LOSE[0] / 2)), f = cl((u - LOSE[0]) / (LOSE[1] - LOSE[0])), q = u - LOSE[1], lift = soft(cl((u - LOSE[2]) / (LOSE[3] - LOSE[2]))), give = q > 0 ? 0.12 * Math.exp(-8 * q) * Math.sin(20 * q) : 0, held = q > 0 ? 1 - lift : 0;
    LOST.on = true; LOST.hands = cl((u - 0.06) / 0.2); LOST.roll = 2 * PI * f * (f < 1 ? 1 : 0) + held * 0.16 * Math.sin(q * 5); LOST.yaw = held * 0.55 * Math.sin(q * 6.5) * cl(q * 3);
    LOST.at.set(-0.42 * Math.sin(PI * f) + held * 0.05 * Math.sin(q * 5), 0.2 * up * (1 - f) - LOW * f * f - give + lift * LOW + 0.34 * Math.sin(PI * lift), 0.5 * soft(f) * (1 - soft(cl(lift * 1.3 - 0.3))));
  },
  /** Boxing. Once, and he goes on boxing meanwhile, if he must. */
  wrong(h, t, back, dt) {
    const { s, g } = h, now = performance.now(), a = h.app.audio, k = g.f[1].act?.k, busy = BUSY.includes(k) || h.acts; LOST.turn = LOST.grip = LOST.hands = 0; if (!s.run) { if (h.calm || busy || back || !s.shock || h.till - now < 3500) return; s.run = now; a.toy('whistle', { semi: -7, vol: 0.6 }); }
    let u = (now - s.run) / 1000; const [stop, take, end] = WRONG; if ((busy || back) && u < end - 0.12) { s.run = now - (end - 0.12) * 1000; u = end - 0.12; } if (u >= end) return; if (k === 'hit' && u > stop && u < take && s.late < 1.5) { s.late += dt; s.run += dt * 1000; } if (!s.bump && u >= stop) { s.bump = 1; a.toy('boop', { semi: -7 }); }
    const q = (u - take) / (end - take), jerk = (from) => soft(cl((q - from) / 0.14)); LOST.turn = u < stop ? PI * 3 * (1 - (1 - u / stop) ** 3) : u < take ? PI + 0.3 * Math.sin((u - stop) * 8.5) : PI + 0.45 * jerk(0) + 0.6 * jerk(0.36) + (PI - 1.05) * jerk(0.8);
    LOST.at.set(0, 0, 0); LOST.hands = k === 'hit' ? 0 : cl((u - stop + 0.2) / 0.16) * (1 - cl((q - 0.8) / 0.2)); LOST.grip = u > take ? 0.001 + 0.45 * jerk(0) + 0.6 * jerk(0.36) : 0; if (q > 0 && s.bump === 1) { s.bump = 2; a.toy('creak', { vol: 0.7 }); } if (q > 0.36 && s.bump === 2) { s.bump = 3; a.toy('creak', { vol: 0.7, semi: 5 }); } if (q > 0.8 && s.bump === 3) { s.bump = 4; a.toy('pop!', { semi: 4 }); h.av[0].setFace('wow', 1.1); }
  },
  /** Where both heads are. k: how far on the way there, home: how far on the way back. */
  place(h, k, home, t, u) {
    const { av, W } = h, { way } = h.s, now = performance.now(), c = W.cam.position; for (const i of [0, 1]) { there[i] = h.seen(i); const b = av[i].torso; b.updateWorldMatrix(true, false); b.matrixWorld.decompose(p, R[i], S[i]); P[i].copy(NECK).applyMatrix4(b.matrixWorld); }
    side.set(1, 0, 0).applyQuaternion(W.cam.quaternion).setY(0).normalize(); near.crossVectors(side, UP); const e = home ? 1 - soft(home) : stop(k), arc = Math.sin(PI * e), on = !home && k >= 1, wob = h.calm ? 0 : 0.32 * ring(home ? u - POP - HOME : t - ON);
    for (const i of [0, 1]) {
      const a = av[i].head, o = 1 - i, d = i ? 1 : -1, up = 1 - soft(cl(Math.abs(av[o].body.rotation.x) * 0.8)), spin = h.calm ? 0 : (o && on ? LOST.turn : 0) + once(now, h.s.whirls[o]) + (on && h.s.turn[o] ? 0.3 * up * Math.sin(t * 2.1) : 0); q1.copy(R[o]).multiply(q2.setFromAxisAngle(UP, h.s.turn[o] * up + spin));
      p.lerpVectors(P[i], P[o], e).addScaledVector(UP, arc * way.up * (home ? 0.8 : 1)).addScaledVector(side, arc * way.side * d).addScaledVector(near, arc * way.near); s.lerpVectors(S[i], S[o], e).multiply(a.scale).multiplyScalar(1 + (way.big - 1) * arc); s.y *= 1 + wob; s.x *= 1 - wob * 0.6; s.z *= 1 - wob * 0.6;
      if (on && o && LOST.on) { q2.setFromAxisAngle(FRONT, LOST.roll); q1.copy(R[o]).multiply(q2.multiply(q0.setFromAxisAngle(UP, LOST.yaw))); const w = HALF * a.scale.y; n.copy(LOST.at); n.x += w * Math.sin(LOST.roll); n.y += w * (1 - Math.cos(LOST.roll)); p.add(n.multiply(S[o]).applyQuaternion(R[o])); /* it turns round its middle, not round its neck */ } else if (on && o && LOST.u < 0.5) { const y = 0.3 * ring(LOST.u); s.y *= 1 + y; s.x *= 1 - y * 0.6; s.z *= 1 - y * 0.6; }
      if (e > 0 && e < 1) { n.subVectors(c, p); q2.setFromAxisAngle(UP, Math.atan2(n.x, n.z) - d * 0.75); if (e < 0.5) q0.slerpQuaternions(R[i], q2, soft(e * 2)); else q0.slerpQuaternions(q2, q1, soft(e * 2 - 1)); } else q0.copy(e ? q1 : R[i]); h.loan.put(a, M.compose(p, q0.multiply(a.quaternion), s)); if (on) { this.show(h, i, o); const w = (h.s.crown ||= [0, 1].map(() => ({ a: null, m: new THREE.Matrix4() })))[o]; w.a = av[i]; w.m.copy(M); if (h.dance) h.g.crown = h.s.crown; }
    }
  },
  /** A head is in the picture when the body it sits on is, even if its own body is hidden just now. */
  show(h, i, o) {
    const { loan } = h; if (!there[o]) return void (loan.take(h.av[i].head).visible = false); if (there[i]) return; const top = h.fig(i);
    for (let x = h.av[i].head; x !== top; x = x.parent) { for (const c of x.parent.children) if (c !== x && c.visible) loan.take(c).visible = false; loan.take(x.parent).visible = true; }
  },
  /** What stays afterwards. */
  stay(h, home, u) {
    const { av, loan } = h, { keep } = h.s; if (h.dance && home >= 1) h.g.traded = !!av[0].hat && keep[0] === av[0].hat; const drop = u - POP - HOME; if (h.s.shoes) { for (const f of keep) f.updateWorldMatrix(true, false); T.copy(keep[0].matrixWorld); M.copy(keep[1].matrixWorld); loan.put(keep[0], M); loan.put(keep[1], T); return; }
    for (const i of [0, 1]) {
      const hat = keep[i], w = av[1].head.children[0] === hat.parent ? 1 : 0, o = 1 - w, a = av[o].head; /* not who it belongs to but who has it on: two heads that have met may have swapped their hats already (hats in src/dance.js) */ if (!hat.children.length) continue; if (!h.seen(o)) { loan.take(hat).visible = false; continue; } T.compose(p.copy(hat.position).setY(hat.position.y + (o === i ? 0 : h.s.lift[i])), hat.quaternion, hat.scale);
      if (home >= 1) { const g = a.children[0]; g.updateWorldMatrix(true, false); if (!h.calm && drop < 0.6) T.elements[13] += 0.3 * Math.exp(-7 * drop) * Math.abs(Math.cos(13 * drop)); M.copy(g.matrixWorld); }
      else { p.set(0, 0.36 * a.scale.y + 0.3 * soft(cl(home * 3)), 0).multiply(S[o]).applyQuaternion(R[o]).add(P[o]); M.compose(p, q0.copy(R[o]).multiply(q2.setFromAxisAngle(UP, h.s.turn[o] * (1 - soft(home)))), s.copy(S[o]).multiply(a.scale)); }
      loan.put(hat, M.multiply(T));
    }
  },
  puff(h, k) { for (const i of [0, 1]) h.cloud(P[i].copy(NECK).applyMatrix4(h.av[i].torso.matrixWorld), 0.1, k, 0.4); },
  /** The hands hold the head. hold: they have it, one on each side. The avatar draws its own arms again with the next picture. */
  feel(h, av, k, t, there, hold) {
    for (const a of av.arms) {
      const j = a.k * 1.9, x = there ? 0.43 + 0.03 * Math.sin(t * 17 + j) : 0.17 + 0.1 * Math.sin(t * 10 + j), y = there ? 0.94 + 0.16 * Math.sin(t * 13 + j * 2) : 0.86 + 0.2 * Math.sin(t * 8 + j * 2); H.set(a.s * x, y, 0.16 + 0.08 * Math.cos(t * 9 + j)); if (hold) H.set(a.s * 0.4 * Math.cos(LOST.grip) + hold.x, 0.95 + hold.y, hold.z + 0.04 - a.s * 0.4 * Math.sin(LOST.grip)); H.applyMatrix4(av.torso.matrix); H.lerpVectors(a.H, H, k);
      n.subVectors(H, a.S); const l = Math.min(2 * ARM - 0.01, n.length()); n.setLength(l); H.addVectors(a.S, n); E.set(a.s, -0.35, -0.1); E.addScaledVector(n, -E.dot(n) / (l * l)).normalize().multiplyScalar(Math.sqrt(ARM * ARM - l * l / 4)).add(a.S).addScaledVector(n, 0.5); E.lerpVectors(a.E, E, k);
      a.base.update(a.S, E, H, 1); a.slv.update(a.S, E, H, 1); h.loan.take(a.hand); a.hand.position.copy(H); a.hand.quaternion.setFromUnitVectors(UP, n.subVectors(H, E).normalize());
    }
  },
};
