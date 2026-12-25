import * as THREE from 'three';
import { ball, box, tor } from '../avatar.js';
import { outline } from '../ink.js';
import { WIN_POINTS } from '../../shared/tennis.js';
import { POP, cl, part, soft, struck } from '../hic.js';
import { clay, paint, warm } from './clay.js';
/**
 * Tennis: it comes in the pause after a point, one second later, and goes in the pause after another one, 10 to 20 seconds after that. Never after a super shot, and it is always over before there is a match point.
 * A point does not say when it was. Between two people we go by the last ball, because both pages know exactly when it arrived: whoever misses it says so about half a second later (BALL is what comes on top of that).
 */
export const PAUSE = 1000, BALL = 1600, LEAST = 10500, MOST = 16500;
/** scores: after this point. nth: the chance it waits for. */
export const mayStart = (scores, el, nth) => { const top = Math.max(...scores), n = scores[0] + scores[1]; return !el && top < WIN_POINTS - 1 && (n >= nth || top >= WIN_POINTS - 3); };
export function when(h, m, now) {
  if (m.k === 'serve') { h.lag = Math.max(0, Math.min(400, h.g.link.now() - (performance.now() - now) - m.at)); return; } // how long this message took says how long the next one will take, more or less
  if (m.k === 'shot') h.ball = h.page(m.at) + m.T;
  if (m.k === 'point') { const heard = now - (h.lag || 0) + PAUSE, ball = h.ball + BALL, at = !h.g.link.bot && ball > heard - 500 && ball < heard + 1000 ? ball : heard; if (!h.at) { if (mayStart(m.scores, m.el, h.nth)) h.at = at; } else if (!h.till && (at - h.at > LEAST || Math.max(...m.scores) >= WIN_POINTS - 1)) h.till = Math.max(at + (m.el ? 900 : 0), h.at + 2500); }
  if (m.k === 'shot' && !m.el && h.at && !h.till && h.page(m.at) - h.at > MOST) h.till = h.page(m.at) + m.rel + 200; // a very long rally: just after a racket has hit an ordinary ball, and the ball is still far from the other one
}

const SIZE = [0.92, 1.3], PI = Math.PI;
/**
 * How free each body is, 0 to 1, in h.s.free: 0 as long as its racket meets the ball or serves it, because then it stands exactly where the game thinks it stands, and as long as he plays a scene of his own. h.s.hit: when it last hit (page time), h.s.shots: how often.
 * Returns who has just hit, or -1.
 */
export function loose(h, dt) {
  const g = h.g, s = g.shot, now = performance.now(), by = struck(h), f = (h.s.free ||= [0, 0]), hit = (h.s.hit ||= [-9e9, -9e9]), n = (h.s.shots ||= [0, 0]); if (by >= 0) { hit[by] = now; n[by]++; }
  for (const i of [0, 1]) {
    let to = 1, now_ = false; if (g.phase === 'serve') { if (g.server === i) { to = 0; f[i] = Math.max(0, f[i] - dt * 4); } } else if (g.phase === 'rally' && s) { now_ = true; to = s.who === i ? (s.hitDone ? cl((now - hit[i] - 130) / 170) : 0) : cl((s.end - 130 - now) / 300); }
    if (i && h.acts) { f[i] = Math.max(0, f[i] - dt * 8); continue; } f[i] = to < f[i] && now_ ? to : f[i] + (to - f[i]) * (1 - Math.exp(-dt * 12));
  }
  return by;
}
const coming = (g, i, now) => (g.phase === 'rally' && g.shot?.who === 1 - i ? cl((now - g.shot.n0) / Math.max(1, g.shot.end - 140 - g.shot.n0)) : 0);

/** `accordion` */
const TALL = [1.6, 2.1], FLAT = [0.42, 0.4], LEAST_K = 0.32;
export const accordion = {
  ready(h) { h.s.k = [1, 1]; h.s.v = [0, 0]; h.s.top = [0, 0]; },
  draw(h, t, u, dt) {
    const g = h.g, now = performance.now(), by = loose(h, dt), much = h.much(), a = h.app.audio, bob = h.calm ? 0 : 1; if (by >= 0 && much === 1) h.s.top[by] = 1;
    for (const i of [0, 1]) {
      const since = now - h.s.hit[i]; let to; if (g.phase === 'rally') to = g.shot?.who === i ? (since < 460 ? TALL[i] : FLAT[i] * (1 + bob * 0.12 * Math.sin(now / 90))) : FLAT[i] + (1 - FLAT[i]) * soft(coming(g, i, now)); else if (g.phase === 'serve') to = g.server === i ? 1 : 0.8 + bob * 0.4 * Math.sin(now / 240); else to = g.cheer?.w === i ? 1.25 + bob * 0.45 * Math.sin(now / 110) : 0.3; if (!bob) to = 1 + (to - 1) * 0.6;
      if (h.s.top[i] && since > 130) { h.s.top[i] = 0; for (const n of [0, 4, 7]) a.toy('note', { semi: n - i * 5, vol: 0.5 }); }
      for (let q = 0; q < 3; q++) { const d = Math.min(dt, 0.05) / 3; h.s.v[i] += ((to - h.s.k[i]) * 520 - h.s.v[i] * (bob ? 24 : 46)) * d; h.s.k[i] = cl(h.s.k[i] + h.s.v[i] * d, LEAST_K, 2.6); }
      const k = 1 + (h.s.k[i] - 1) * h.s.free[i] * much, w = Math.min(1.5, 1 / Math.sqrt(k)), r = h.loan.take(h.av[i].root); r.scale.y *= k; r.scale.x *= w; r.scale.z *= w;
    }
    if (h.left) { const e = h.loan.take(h.av[1].head), k = h.left; e.scale.y *= 1 - 0.24 * k; e.scale.x *= 1 + 0.26 * k; }
    const low = h.W.tall && much > 0.5; if (low !== h.s.low) { h.s.low = low; g.$.me.style.translate = low ? '0 46px' : ''; } // on a phone the name of the shot would lie right on top of him
  },
  end(h) { h.g.$.me.style.translate = ''; },
};

/** `moon` */
const FIRST = 1500;
export const moon = {
  ready(h) { h.s.turnAt = [-9e9, -9e9]; h.s.first = [0, 0]; h.s.hang = 0; h.s.hat = part(h.av[1])[1]; },
  draw(h, t, u, dt) {
    const g = h.g, now = performance.now(), by = loose(h, dt), much = h.much(0.3), a = h.app.audio; if (!h.s.heard) { h.s.heard = 1; a.fx('slowmo'); } const over = t > 6 && u < -0.5 && !h.calm; h.s.hang += ((over ? 1 : 0) - h.s.hang) * (1 - Math.exp(-dt * 3)); if (h.acts) h.s.turnAt[1] -= dt * 3000; /* quickly, he has a scene of his own */ else if (by > 0 && much === 1 && !over) { h.s.turnAt[1] = now + 140; a.toy('dive', { vol: 0.5 }); } if (!by && much === 1) { h.s.turnAt[0] = now + 140; a.toy('dive', { vol: 0.5 }); }
    if (!h.s.up && t >= POP) { h.s.up = 1; if (!h.calm) for (const i of [0, 1]) if (g.phase !== 'rally' && !(g.phase === 'serve' && g.server === i) && !(i && h.acts)) h.s.first[i] = h.s.turnAt[i] = now; } /* never while a ball is on its way */
    for (const i of [0, 1]) {
      const f = h.s.free[i] * much, r = h.loan.take(h.av[i].root), c = 0.95 * (g.size?.[i] || SIZE[i]), first = h.s.first[i] && h.s.turnAt[i] <= h.s.first[i], q = h.calm ? 0 : cl((now - h.s.turnAt[i]) / (first ? FIRST : 950)), up = f * (i ? 1.05 : 0.8) * (1 + (first ? Math.sin(PI * q) : 0)) * (1 - 0.55 * coming(g, i, now)) * (1 + (h.calm ? 0 : 0.16) * Math.sin(now / 420 + i * 2)), turn = q > 0 && q < 1 ? 2 * PI * soft(q) : 0, roll = i ? PI * soft(f) * h.s.hang * (1 - soft(cl(coming(g, 1, now) * 1.3))) : 0; if (roll > 2.6 && !h.s.stuck) { h.s.stuck = 1; h.av[1].setFace('wow', 1.4); a.toy('ooh', { vol: 0.5 }); } else if (roll < 1) h.s.stuck = 0;
      r.position.y += up + c * (2 - Math.cos(turn) - Math.cos(roll)); r.position.z -= c * Math.sin(turn); r.position.x += c * Math.sin(roll); r.rotation.x += turn; r.rotation.z += roll + (h.calm ? 0 : f * 0.12 * Math.sin(now / 610 + i * 3)); /* round his middle, not round his feet */
    }
    if (h.left && h.s.hat) { const o = h.loan.take(h.s.hat), b = h.calm ? 0 : 1; o.position.y += h.left * (0.34 + b * 0.06 * Math.sin(now / 520)); o.rotation.z += h.left * b * 0.16 * Math.sin(now / 830); }
  },
};

const DARK = '#241c2b', rod = (r, y0, y1) => new THREE.CapsuleGeometry(r, y1 - y0, 5, 12).translate(0, (y0 + y1) / 2, 0), disc = (r, d, n = 32) => new THREE.CylinderGeometry(r, r, d, n).rotateX(PI / 2);
/** Things made to lie in the hand like the paddle, with their middle where the paddle has it. Each with a sound of its own. */
const THINGS = [
  { say: (a) => a.fx('bonk'), make: () => clay([[rod(0.05, 0, 0.3), DARK], [disc(0.38, 0.1), '#57506b', 0, 0.62, 0], [tor(0.38, 0.045, 36), '#3b3549', 0, 0.62, 0.04], [ball(0.24, 20, 12).scale(1.1, 0.9, 0.22), '#fffdf4', 0.02, 0.6, 0.06], [ball(0.24, 20, 12).scale(1.1, 0.9, 0.22), '#fffdf4', 0.02, 0.6, -0.06], [ball(0.105, 16, 12).scale(1, 1, 0.7), '#ffb71f', 0.05, 0.62, 0.11], [ball(0.105, 16, 12).scale(1, 1, 0.7), '#ffb71f', 0.05, 0.62, -0.11]]) },
  { say: (a) => a.fx('splat', 1), make: () => { const tail = new THREE.ConeGeometry(0.25, 0.34, 4).rotateY(PI / 4).scale(1, 1, 0.3), fin = new THREE.ConeGeometry(0.16, 0.3, 4).rotateY(PI / 4).scale(0.35, 1, 0.8), eye = []; for (const s of [-1, 1]) eye.push([ball(0.085, 14, 10), '#ffffff', 0.05, 0.86, s * 0.1], [ball(0.045, 10, 8), DARK, 0.06, 0.88, s * 0.165]); return clay([[tail, '#ff9433', 0, 0.12, 0], [ball(0.3, 26, 18).scale(0.86, 1.5, 0.5), '#3fb6ff', 0, 0.64, 0], [ball(0.24, 20, 14).scale(0.6, 1.4, 0.7), '#e6f7ff', -0.12, 0.62, 0], [fin.rotateZ(-1.2), '#ff9433', 0.27, 0.6, 0], [tor(0.07, 0.035, 16).rotateX(PI / 2), '#ff9433', 0, 1.08, 0], ...eye]); } },
  { say: (a) => { for (const s of [0, 4, 7]) a.toy('note', { semi: s }); }, make: () => clay([[box(0.09, 0.42, 0.06, 0.02), '#7a4a22', 0, 0.12, 0], [ball(0.27, 24, 16).scale(1, 0.85, 0.42), '#ff9433', 0, 0.45, 0], [ball(0.36, 26, 18).scale(1, 0.85, 0.36), '#ff9433', 0, 0.8, 0], [disc(0.11, 0.3), DARK, 0, 0.6, 0], [box(0.2, 0.045, 0.3, 0.015), '#fff1d6', 0, 0.86, 0], [box(0.018, 0.66, 0.31, 0.004), '#fff1d6', 0, 0.55, 0]]) },
  { say: (a) => a.toy('plip', { semi: -4 }), make: () => clay([[rod(0.1, 0, 0.36), '#c5e88a'], [rod(0.06, 0, 0.2).rotateZ(-0.8), '#c5e88a', 0.02, 0.32, 0], [rod(0.06, 0, 0.2).rotateZ(0.8), '#c5e88a', -0.02, 0.32, 0], ...[[0, 0.82, 0, 0.25], [0.24, 0.64, 0.03, 0.2], [-0.24, 0.64, -0.03, 0.2], [0.04, 0.6, 0.19, 0.18], [-0.04, 0.6, -0.19, 0.18], [0.16, 0.84, 0.1, 0.15], [-0.16, 0.84, -0.08, 0.16]].map(([x, y, z, r], i) => [ball(r, 14, 10), i % 2 ? '#3fae4a' : '#56c95c', x, y, z])]) },
  { say: (a) => a.toy('boop', { semi: 0 }), make: () => { const eye = []; for (const s of [-1, 1]) eye.push([ball(0.05, 10, 8), DARK, 0.09, 0.95, s * 0.16]); return clay([[ball(0.33, 26, 18).scale(1.1, 0.8, 0.85), '#ffd21f', 0, 0.42, 0], [new THREE.ConeGeometry(0.15, 0.32, 12).rotateZ(0.9), '#ffd21f', -0.36, 0.55, 0], [ball(0.23, 22, 16), '#ffd21f', 0.06, 0.9, 0], [new THREE.ConeGeometry(0.1, 0.22, 12).rotateZ(-PI / 2).scale(1, 0.7, 1.3), '#ff7a1f', 0.34, 0.88, 0], ...eye]); } },
  { say: (a) => a.toy('flap'), make: () => { const l = [[rod(0.03, 0, 0.9), '#7a4a22'], [ball(0.05, 10, 8), '#ffd21f', 0, 0.96, 0], [new THREE.CircleGeometry(0.46, 32).rotateX(PI / 2), '#c43a78', 0, 0.58, 0]]; for (let i = 0; i < 8; i++) l.push([new THREE.SphereGeometry(0.46, 6, 10, (i * PI) / 4, PI / 4, 0, PI / 2).scale(1, 0.72, 1), i % 2 ? '#ffffff' : '#ff4f9a', 0, 0.58, 0]); return clay(l); } },
  { say: (a) => a.toy('pop!'), make: () => clay([[box(0.62, 0.56, 0.14, 0.07), '#c98242', 0, 0.56, 0], [ball(0.2, 18, 12).scale(1, 0.8, 0.35), '#c98242', -0.17, 0.82, 0], [ball(0.2, 18, 12).scale(1, 0.8, 0.35), '#c98242', 0.17, 0.82, 0], [box(0.5, 0.5, 0.16, 0.06), '#ffe3a6', 0, 0.56, 0], [box(0.19, 0.17, 0.24, 0.03), '#ffd21f', 0.02, 0.6, 0]]) },
];
const DUCK = 4;
/** `what` */
export const what = {
  ready(h) {
    h.s.shapes = THINGS.map((x) => x.make()); const m = (h.s.mat = paint());
    h.s.arms = h.av.map((a, i) => a.arms.map((r, k) => { const n = ((i ? 1 - h.app.seat : h.app.seat) * 3 + k * 2) % 7 /* by the seat: the same on both pages */, g = new THREE.Group(), o = new THREE.Mesh(h.s.shapes[n], m); o.castShadow = true; g.add(o); outline(g, 0.03); g.visible = false; g.scale.setScalar(i ? 1.35 : 1.15); return { hand: r.hand, bat: r.hand.children.at(-1), g, o, n }; })); h.s.swap = [0, 0]; warm(h, h.s.arms[0][0].g);
  },
  draw(h, t, u, dt) {
    const now = performance.now(), by = loose(h, dt), on = h.much() > 0.5, a = h.app.audio; if (by >= 0 && on) { const l = h.s.arms[by]; THINGS[l[0].n].say(a); h.s.swap[by] = 1; h.av[by].setFace(['wow', 'oops', 'happy'][h.s.shots[by] % 3], 1.1); }
    for (const i of [0, 1]) for (const [k, x] of h.s.arms[i].entries()) {
      const duck = x.n === DUCK && h.g.phase === 'serve' && h.g.server === i; /* this one is as yellow as the ball, so not while he serves */ if (duck || (h.s.swap[i] && now - h.s.hit[i] > 420)) { x.n = (x.n + 1) % 7; const s = h.s.shapes[x.n]; x.o.geometry = s; for (const c of x.o.children) c.geometry = s; h.cloud(h.av[i].handW[k], 0.3, 3, 0.4); if (k || duck) { if (!duck) h.s.swap[i] = 0; a.toy('pop!', { semi: i * 5, vol: 0.6 }); } }
      const his = !(i && h.acts) && (on || (i && !k && h.left)); /* in a scene of his own he may need his paddles */ if (his && x.g.parent !== x.hand) x.hand.add(x.g); if (!his && x.g.parent) x.g.removeFromParent(); if (his) { h.loan.take(x.bat).visible = false; x.g.visible = true; const b = h.calm ? 0 : Math.exp((-(now - h.s.hit[i] - 420) / 1000) * 9) * Math.sin(cl((now - h.s.hit[i] - 420) / 900) * 40); x.o.scale.setScalar(1 + (Math.abs(b) < 1 ? b * 0.3 : 0)); x.o.rotation.z = i && !h.calm ? 0.12 * Math.sin(now / 90) : 0; }
    }
  },
  end(h) { for (const l of h.s.arms) for (const x of l) x.g.removeFromParent(); h.s.shapes.forEach((g) => g.dispose()); h.s.mat.dispose(); },
};
