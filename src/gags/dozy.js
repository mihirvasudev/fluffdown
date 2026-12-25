// Dozy falls asleep, wherever he is.
import * as THREE from 'three';
import { seg, ease, mix, hump, fall, spring, lump, ball, box, tor, PAPER, INK, LEAN, PITCH, NOD, TILT, YAW, HIGH, HAND, FAR } from '../gags.js';
import { cup, bubble as glass } from '../rivals.js';

const PINK = '#ff4f9a', GOLD = '#ffc91f', COURT = '#2466c9', HALF = Math.PI / 2;
/** A box with sharp corners, for what is thin or small: a round one has a thousand triangles. */
const flat = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/** Everything on him sinks. k: how fast asleep. */
const nod = (s, u, k) => { s.arms(mix(40, 18, k), mix(100, 72, k), mix(40, 18, k), mix(100, 66, k)); s.p[5] = s.p[11] = 0.8; s.p[LEAN] = 0.16 * k; s.p[TILT] = 0.5 * k; s.p[NOD] = 0.3 * k; s.p[HIGH] = -0.16 - 0.18 * k; s.groove = 0.25 * (1 - k); };
/** Out of his hands with the rackets: i goes to the floor at x, z, k of the way. */
const lay = (s, i, x, z, k) => s.put(s.racket(i), s.fly(s.mark(i ? 'r1' : 'r0', s.on(i ? 'far' : 'hand')), s.at(x, 0.05, z), k, 0.1), 1, 0, 0, -HALF * k);
const away = (s) => { for (let i = 0; i < 2; i++) s.put(s.racket(i), s.at(0, -4, 0)); };

/** The bubble at his nose grows and grows, and your ball bursts it. The ball goes up very high, and when it comes down he is asleep again. */
const bubble = {
  id: 'bubble', hit: 0.9, len: 2.9, play(s, u) {
    if (u < 0.9) { const k = ease(seg(u, 0.04, 0.36)), b = 0.62 * ease(seg(u, 0.14, 0.84)); nod(s, u, k); s.doze(k, b); if (u > 0.12 && s.once('zzz')) s.toy('snore'); s.meet(s.on('head', 0.1, -0.14 - b * 0.45, 0.42 + b * 0.7)); return; }
    if (s.once('burst')) { s.toy('pop!'); s.toy('boing', { semi: 7 }); s.stars(s.on('head', 0.1, -0.4, 0.8), 1.3); }
    if (u < 2.6) s.ball(s.fly(s.mark('from', s.on('head', 0.1, -0.3, 0.9)), s.next('ball'), seg(u, 0.9, 2.6), 4.4)); else { s.gone(); if (s.once('stays')) { s.wear('ball'); s.toy('plip', { semi: -3 }); s.jolt(0.9); } }
    const high = s.calm ? 0.16 : 0.42, up = 1 - (1 - seg(u, 0.9, 1.04)) ** 3, down = seg(u, 1.92, 2.04) ** 2;
    if (u < 2.04) { // up in the air, stiff as a poker, and there he stays until he has understood
      s.doze(-1); s.go(0, 0, high * up * (1 - down)); s.arms(mix(16, 74, up), mix(54, 112, up), mix(16, 74, up), mix(54, 112, up)); s.p[HIGH] = 0; s.groove = 0; s.foot(0, 0.2, 0.04, 0.08, 0.7); s.foot(1, -0.2, 0.04, 0.08, 0.7); s.face('wow');
      if (u > 1.42) { s.look('wow', 1.75); if (s.once('look')) s.toy('ooh'); } else if (u > 1.08) s.freeze(); return;
    }
    if (s.once('floor')) { s.thud(); s.jolt(1.6); } const k = ease(seg(u, 2.08, 2.16)), l = u < 2.32 ? -1 : 1, z = ease(seg(u, 2.52, 2.72)); // did anybody see that? No? Then good night
    nod(s, u, z); s.arms(mix(74, 24, k), mix(112, 64, k), mix(74, 24, k), mix(112, 64, k)); s.p[5] = s.p[11] = 0.8 * k; s.p[YAW] = 0.75 * l * k * (1 - z); s.eyes(l * (1 - z), 0.4); if (z > 0) s.doze(z, 0.16 * z); if (s.once('who?')) s.toy('sniff');
  },
};

/** He leans on his racket as if it were a broom. Your ball takes the broom away, and nobody tells him. It comes back, though. */
const lean = {
  id: 'lean', hit: 0.8, len: 3, play(s, u) {
    const k = ease(seg(u, 0, 0.24)), f = s.cut(fall(u, 1.88, 0.16)), up = s.cut(Math.min(1.12, spring(u, 2.4, 0.13))), d = f * (1 - up), z = u < 1.2 ? k : u < 2.12 ? 0 : 1 - seg(u, 2.62, 2.66), down = seg(u, 2.62, 2.7); s.groove = 0;
    s.board((0.42 * k + 1.15 * f) * (1 - up), 1.57); s.go((-0.2 * k - 0.75 * f) * (1 - up)); s.turn(-0.8 * d); nod(s, u, k * z); s.p[LEAN] = 0; s.p[TILT] = 0.4 * k * (1 - f); s.arms(mix(mix(40, 65, k), 24, f), mix(mix(100, 150, k), 60, f), mix(40, 12, k), mix(100, 34, k)); s.p[5] = 0.3; s.p[HAND] = 1; s.doze(z, u < 1.2 ? 0.34 * ease(seg(u, 0.2, 0.7)) : u > 2.16 ? 0.24 * z : 0);
    if (u < 0.8) { s.put(s.racket(0), s.fly(s.mark('r', s.on('hand')), s.at(1.2, 1.18, 0.1), seg(u, 0, 0.16)), 1, mix(1.2, Math.PI + 0.05, seg(u, 0, 0.16))); if (u > 0.2 && s.once('zzz')) s.toy('snore'); s.meet(s.at(1.24, 0.5, 0.2)); return; }
    if (s.once('gone')) { s.snd('hitb', 0.8); s.toy('dive', { semi: 5 }); s.stars(s.at(1.24, 0.5, 0.2), 0.8); s.toss(-0.6, 3, 2.4); } if (u < 2.44) s.put(s.racket(0), s.at(1.2 + 3 * (u - 0.8), 1.18 + 13 * (u - 0.8), 0.1), 1, Math.PI + 20 * (u - 0.8)); else if (u < 2.62) s.put(s.racket(0), s.fly(s.at(0.8, 6, 0), s.on('head', 0, 0.45, 0), seg(u, 2.44, 2.62) ** 1.5), 1, 0, 0, HALF); else if (u < 2.8) s.put(s.racket(0), s.at(0, -4, 0));
    if (u < 1.2) return s.freeze(); if (u < 1.88) { s.doze(-1); if (u < 1.7) { s.look('wow', 1.55); if (s.once('look')) s.toy('boop'); } else { s.face('oops'); s.watch(s.fly(s.at(0, 2.1, 2.9), s.at(1.3, 0.1, 0.5), ease(seg(u, 1.7, 1.8)))); if (s.once('oh')) s.toy('sniff'); } return; }
    if (s.once('timber')) s.toy('creak'); if (u > 2.03 && s.once('floor')) { s.snd('bonk', 0.4); s.thud(s.at(0.4)); } if (u > 2.18 && s.once('on')) s.toy('snore', { vol: 0.7 }); if (u > 2.4 && s.once('up')) s.toy('boing');
    if (u > 2.62) { if (s.once('ouch')) { s.snd('bonk', 0.6); s.stars(s.on('head', 0, 0.4, 0.2), 0.6); s.jolt(1.4); } if (down < 1) s.put(s.thing('collar'), s.fly(s.on('head', 0, 0.45, 0), s.next('collar'), down), 1, 0, 0, 1.35); else if (s.once('stays')) s.wear('collar'); s.face(u < 2.8 ? 'wow' : 'smile'); }
  },
};

/** A bubble so big that he floats in it. It rolls, he rolls. He sleeps. */
const globe = {
  id: 'globe', hit: 0.95, len: 3, play(s, u) {
    const k = ease(seg(u, 0, 0.24)), q = ease(seg(u, 0.26, 0.8)), r = 1 - (1 - seg(u, 0.95, 1.5)) ** 2, y = 0.24 * q, a = s.calm ? (r > 0 ? Math.PI : 0) : 3 * Math.PI * r, x = 0.9 * r; for (let i = 0; i < 2; i++) lay(s, i, i ? -1 : 1, -0.5, seg(u, 0.1, 0.28));
    if (u < 2.3) {
      nod(s, u, k); s.doze(k, q > 0 ? 0 : 0.2 * k); s.roll(a, 1.57); s.go(x, 0, y); if (q > 0) { s.arms(mix(18, 44, q), mix(72, 78, q), mix(18, 44, q), mix(66, 74, q)); s.p[HIGH] = -0.1; s.foot(0, 0.2, 0.02, 0.05, 0.6 * q); s.foot(1, -0.2, 0.05, 0.02, 0.5 * q); } const b = mix(0.2, 1.24, q);
      if (q > 0) { const g = s.thing('globe', glass); g.material.uniforms.w.value = Math.sqrt(1 - (1 - 0.03 / b) ** 2); g.material.uniforms.a.value = mix(0.38, 0.13, q); s.put(g, s.fly(s.on('head', 0.1, -0.23, 0.56), s.at(x, 1.1 + y, 0), q), b); }
      if (u > 0.1 && s.once('zzz')) s.toy('snore'); if (u < 0.95) return s.meet(s.at(0, 1.3, 1.24)); if (s.once('bump')) { s.toy('boing', { semi: -5 }); s.toss(0.4, 3.2, 2.4); } if (u > 1.5 && u < 1.86) s.freeze(); if (u > 1.86) { s.look('wow', 1.5); s.doze(-1); if (s.once('look')) s.toy('ooh'); } return;
    }
    if (s.once('burst')) { s.toy('pop!'); s.stars(s.at(0.9, 1.2, 0.8)); } const f = seg(u, 2.3, 2.37) ** 2, o = s.cut(ease(seg(u, 2.62, 2.86))); s.roll(Math.PI * (1 + o), 1.57); s.go(0.9 * (1 - o), 0, mix(0.24, -0.07, f) * (1 - o) + 0.5 * hump(o)); s.face('wow'); s.doze(-1); s.arms(44, 78, 44, 74); s.p[HIGH] = 0;
    if (u > 2.37 && s.once('floor')) { s.snd('bonk'); s.thud(s.at(0.9)); } if (u > 2.4 && u < 2.62) { s.doze(1, 0.14); s.face('sleep'); } if (u > 2.62) s.face('smile');
  },
};

const airbag = () => { const g = new THREE.Group(), m = glass(); m.visible = true; g.add(m); return g; };
/** The same bubble, but this time it holds. Your ball bounces off it. He tips back, he tips over, falls on his nose, and it throws him back on his feet, too. He has slept through it all. */
const trampoline = {
  id: 'trampoline', hit: 0.8, len: 2.1, play(s, u) {
    const k = ease(seg(u, 0.03, 0.3)) * (1 - ease(seg(u, 1.82, 1.95))), b = 0.62 * ease(seg(u, 0.1, 0.72)), t = u - 0.8, d = t > 0 && t < 0.15 ? hump(t / 0.15) : 0, up = spring(u, 1.62, 0.12, 0.3), S = 0.84, C = 0.54, low = u > (s.calm ? 1.18 : 1.38) && u < 1.64, in2 = seg(u, 1.38, 1.46), q = s.calm ? 0.8 : 1 - 0.4 * Math.sin(in2 * HALF) * (1 - seg(u, 1.58, 1.64)) + 0.06 * Math.sin((u - 1.46) * 30) * in2;
    const a = s.calm ? (u < 0.8 ? 0 : u < 1.18 ? -0.35 : u < 1.62 ? 0.95 : 0) : mix(mix(-0.8 * ease(seg(u, 0.8, 0.96)), 0.7, seg(u, 1.18, 1.38) ** 2) + 0.3 * in2, 0, up); nod(s, u, k); s.p[TILT] = 0.2 * k; s.p[YAW] = -0.35 * k; s.turn(k); s.board(a, 1); s.p[2] = s.p[8] = 0.8 * Math.max(0, a) * k; if (t > 0) s.groove = 0; if (u < 1.8) for (let i = 0; i < 2; i++) lay(s, i, i ? -1.1 : 0.9, i ? -0.3 : -1, seg(u, 0.08, 0.26));
    s.doze(k); if (u > 0.1 && s.once('zzz')) s.toy('snore'); const h = b * (1 - 0.6 * d), p = s.on('head', 0.1 - 0.6 * h, -0.14 - b * 0.45, 0.42 + 0.7 * b + 0.8 * h);
    if (u < 1.8 && b > 0.02) { const g = s.thing('airbag', airbag), m = g.children[0], r = b * (1 - 0.25 * d) + (t > 0.15 && !s.calm ? 0.07 * Math.sin((t - 0.15) * 26) * Math.exp(-(t - 0.15) * 6) : 0); m.scale.set(low ? 2 - q : 1, low ? q : 1, low ? 2 - q : 1); m.material.uniforms.w.value = Math.sqrt(1 - (1 - Math.min(0.3, 0.03 / Math.max(0.05, b))) ** 2); s.put(g, low ? s.at(1.5 * S, b * q, 1.5 * C) : s.on('head', 0.1, -0.14 - b * 0.45, 0.42 + b * 0.7), r); }
    if (t < 0) return s.meet(p); if (t < 0.15) s.ball(p); if (s.once('in')) s.toy('blub', { semi: 4 }); if (t > 0.15 && s.once('back!')) { s.toy('boing', { semi: 3 }); s.shake(0.3); }
    if (low && s.once('nose')) s.toy('blub', { semi: -5 }); if (u > 1.62 && s.once('up')) { s.toy('boing', { semi: -4 }); s.dust(s.at(1.3, 0, 0.8), 10); } if (u > 1.8 && s.once('plop')) s.toy('plip', { semi: 5 }); if (u > 1.88) { s.face('smile'); s.eyes(0.8, 0.3); }
  },
};

/** He sleeps, but one of his ears is awake, and it can play. */
const ears = {
  id: 'ears', hit: 0.85, len: 2.1, play(s, u) {
    const mine = s.side > 0 ? 1 : 0, DOWN = 2.04, k = ease(seg(u, 0, 0.24)) * (1 - ease(seg(u, 1.44, 1.5))), dip = Math.max(hump(seg(u, 0.48, 0.62)), hump(seg(u, 1.12, 1.26))); // mine: the hand beside the straight ear
    nod(s, u, k); s.p[TILT] = 0.4 * k - 0.3 * hump(seg(u, 0.8, 1.05)); s.groove = 0; const h = s.side * (0.5 * s.p[LEAN] + s.p[TILT]); // h: how far his head hangs to one side, and the ear with it
    // the ear: up, a look round, down to the hand for the racket, take aim, and
    const w = mix(u < 0.48 ? 0.4 * Math.sin(seg(u, 0.38, 0.48) * 6.28) : u < 0.79 ? 1.82 * ease(seg(u, 0.5, 0.6)) + 0.14 * Math.sin((u - 0.66) * 36) * seg(u, 0.66, 0.68) * (1 - seg(u, 0.76, 0.79)) : u < 0.96 ? mix(1.82, 0.37, seg(u, 0.79, 0.93)) : mix(0.37, 1.82, ease(seg(u, 0.98, 1.12))), 2.25, dip);
    let a = u < 0.48 ? mix(DOWN, h + w, spring(u, 0.3, 0.07, 0.3)) : h + w, long = 1 + 0.1 * seg(u, 0.3, 0.34) + 0.8 * dip;
    if (u > 1.2) { // one for you, one for me. Oh! He is awake. Down, and nobody has seen anything
      const v = ease(seg(u, 1.2, 1.3)), five = ease(seg(u, 1.33, 1.37)), drop = ease(seg(u, 1.72, 1.82)); a = mix(mix(mix(h + 2.25, 0.7, v), -0.04, five), DOWN, drop); long = mix(mix(long, 1.02, v), 1, drop); if (u < 1.86) s.ear(1, mix(mix(mix(DOWN, 0.45, v), -0.52, five), DOWN, drop), mix(1 + 0.6 * v, 1, drop));
    }
    s.doze(u < 1.44 ? k : u < 1.82 ? 0.3 : 1 - ease(seg(u, 1.92, 2.05))); if (u > 0.3 && u < 1.86) s.ear(0, a, long); if (u > 0.54 && u < 1.2) s.put(s.racket(mine), s.on('ear', 0.02, 0.62), 1, -s.side * w);
    if (u > 0.06 && s.once('zzz')) s.toy('snore', { vol: 0.7 }); if (u > 0.32 && s.once('hello')) s.toy('boop', { semi: 7 }); if (u < 0.85) return s.meet(s.on('ear', 0.02, 1.2)); if (s.once('back!')) { s.toy('boing', { semi: 5 }); s.stars(s.on('ear', 0.02, 1.2)); s.shake(0.3); }
    if (u > 1.36 && s.once('five')) { s.toy('pop!', { semi: 7 }); s.stars(s.on('ear', 0.02, 0.6), 0.5); }
    if (u > 1.46 && u < 1.72) { s.face('wow'); s.eyes(0, 1); s.p[NOD] = 0.3; if (u > 1.54) s.freeze(); } else if (u >= 1.72 && u < 1.98) { s.face('smile'); s.eyes(0.9 * Math.sign(1.86 - u), 0.2); if (s.once('innocent')) s.toy('whistle', { vol: 0.6 }); }
  },
};

/** He jumps for joy. It is so nice up there that he lies down, and sleeps. */
const hover = {
  id: 'hover', hit: 0.98, len: 1.8, play(s, u) {
    const j = 1 - (1 - seg(u, 0.03, 0.2)) ** 3, k = ease(seg(u, 0.24, 0.42)), f = seg(u, 0.98, 1.09) ** 2, up = s.cut(ease(seg(u, 1.48, 1.66))), h = s.calm ? 0.6 : 0.42 * j + 0.62 * k, l = s.cut(k) * (1 - up); s.groove = 0;
    s.board(1.52 * l, 1.57); s.turn(-0.55 * l); s.go(-0.9 * l, 0, h * (1 - f) + (u < 1 ? 0.03 * Math.sin(u * 9) * k : 0)); const r = ease(seg(u, 1.44, 1.6)); const o = k * (1 - r), A = mix(mix(40, 140, j), 40, r), B = mix(mix(100, 168, j), 100, r); s.arms(mix(A, 26, o), mix(B, -84, o), mix(A, 26, o), mix(B, -84, o)); s.p[HIGH] = 0; s.p[5] = s.p[11] = 0.8 * Math.max(k, r);
    if (u < 0.98) { away(s); s.p[HAND] = s.p[FAR] = 2; s.foot(0, 0.2, 0.06 + 0.12 * k, 0.05 + 0.26 * k, 0.5); s.foot(1, -0.2, 0.05, 0.05, 0.5); s.face('happy'); s.doze(k, 0.34 * k); if (s.once('yippee')) s.toy('ooh', { semi: 5 }); if (u > 0.4 && s.once('zzz')) s.toy('snore'); return; }
    if (u < 1.66) away(s); s.doze(u < 1.48 ? -1 : 0); if (u > 1.08 && s.once('floor')) { s.snd('bonk', 0.4); s.thud(s.at(0.3)); } s.face('wow'); if (u > 1.12 && u < 1.48) { s.look('wow', 1.6); if (s.once('look')) s.toy('boop'); } else if (u > 1.48) { s.face('smile'); if (s.once('up')) s.toy('boing', { vol: 0.7 }); }
  },
};

const cushion = () => lump([[box(1, 0.72, 0.3, 0.14), PAPER], ...[-0.24, 0, 0.24].map((x) => [flat(0.07, 0.6, 0.312), PINK, x])], 0.035);
/** The people throw him something. It is the best thing they could have thrown. */
const pillow = {
  id: 'pillow', hit: 0.46, len: 1.8, play(s, u) {
    const k = ease(seg(u, 0, 0.14)), d = ease(seg(u, 0.8, 0.94)), h = ease(seg(u, 1.2, 1.3)), z = ease(seg(u, 1.56, 1.74)), off = seg(u, 1.56, 1.76), w = 12 * Math.sin(u * 24) * (1 - seg(u, 0.4, 0.46)); if (u < 1.76) away(s); s.groove = 0;
    s.arms(mix(mix(mix(40, 142, k) + w, 48, d), 40, z), mix(mix(mix(100, 166, k) + w, -112, d), -260, z), mix(mix(mix(40, 142, k) - w, 48, d), 40, z), mix(mix(mix(100, 166, k) - w, -112, d), -260, z)); s.p[5] = s.p[11] = mix(mix(0, 1.5, d), 0.8, z); s.p[2] = s.p[8] = 1.5 * d * (1 - z); s.p[HAND] = s.p[FAR] = 2; s.face('happy');
    if (u < 0.46) { if (s.once('yes')) s.toy('ooh', { semi: 5 }); if (u > 0.24) s.put(s.thing('pillow', cushion), s.fly(s.at(3, 5, 2.4), s.on('head', 0, 0, 0.55), seg(u, 0.24, 0.46), 0.1), 1.1, 5 * (1 - seg(u, 0.24, 0.46))); return; }
    if (s.once('flop')) { s.toy('puff'); s.snd('bonk', 0.25); s.shake(0.4); for (let i = -1; i < 2; i += 2) s.W.sparks.emit({ at: s.pos(s.on('head', 0.62 * i, 0.1, 0.5)), n: 7, colors: ['#fff'], size: 0.45, speed: 3, up: 2, life: 0.9, gravity: 2 }); }
    s.p[PITCH] = -0.22 * (1 - d); s.p[NOD] = 0.5 * (1 - d) - 0.1 * h * (1 - z); const low = s.on('body', 0, 0.12 - 0.1 * h, 0.36); if (off < 1) s.put(s.thing('pillow', cushion), off > 0 ? s.fly(low, s.at(s.edge(-1, 1.6), 2, -1), off, 0.4) : s.fly(s.on('head', 0, 0, 0.55), low, d), 1.05, 5 * off);
    if (u > 0.56 && u < 0.8) return s.freeze(); if (u > 0.94 && u < 1.22) { s.look(u < 1.07 ? 'wow' : 'happy', 1.7); if (s.once('look')) s.toy('ooh'); } else if (u >= 1.22 && z < 0.4) { s.doze(1); s.p[TILT] = 0.42 * h; if (s.once('zzz')) s.toy('snore', { vol: 0.6 }); } else if (z >= 0.4) s.face('smile');
  },
};

/** For things with a head end: made with it to the right. Put with turn HALF it points to the middle, wherever that is. */
const headed = (make) => () => { const g = new THREE.Group(), o = make(); o.rotation.y = -HALF; g.add(o); return g; };
const cot = headed(() => { const wheel = (x, z) => [[ball(0.15, 14, 10).scale(1, 1, 0.5), INK, x, 0.15, z], [ball(0.06, 10, 8), GOLD, x, 0.15, z * 1.16]]; return lump([[box(2.5, 0.16, 1.06, 0.05), '#7a48e0', 0, 0.4, 0], [box(0.14, 1.15, 1.12, 0.06), '#7a48e0', 1.28, 0.72, 0], [box(0.14, 0.72, 1.12, 0.06), '#7a48e0', -1.28, 0.5, 0], [ball(0.12, 14, 10), GOLD, 1.28, 1.36, 0.44], [ball(0.12, 14, 10), GOLD, 1.28, 1.36, -0.44], [ball(0.12, 14, 10), GOLD, -1.28, 0.93, 0.44], [ball(0.12, 14, 10), GOLD, -1.28, 0.93, -0.44], [box(2.4, 0.2, 1, 0.08), PAPER, 0, 0.55, 0], [box(0.5, 0.2, 0.86, 0.1), '#fffaf0', 0.92, 0.7, 0], ...wheel(-1, 0.5), ...wheel(1, 0.5), ...wheel(-1, -0.5), ...wheel(1, -0.5)], 0.035); });
const quilt = headed(() => lump([[box(1.7, 0.66, 1.16, 0.24), PINK], [box(0.22, 0.68, 1.18, 0.1), PAPER, 0.78], ...[-0.57, 0.57].flatMap((z) => [[-0.5, 0.12], [-0.05, -0.12], [0.4, 0.12]].map(([x, y]) => [ball(0.14, 14, 10).scale(1, 1, 0.3), '#ffe14a', x, y, z]))], 0.035));
/** In bed, with his head to the middle, at x. */
const abed = (s, x, y = 0, z = 0) => { s.board(1.5, 1.57); s.turn(-0.75); s.go(x - 0.98, z, y + 0.46); s.arms(6, 4, 6, 4); s.p[HIGH] = 0; s.groove = 0; s.p[TILT] = 0; away(s); };
/** His bed comes to work with him. */
const bed = {
  id: 'bed', len: 3.4, cut: true, play(s, u) {
    const far = s.edge(-1, 2.2), x = u < 1.8 ? far * (1 - seg(u, 0, 1.35)) ** 2 : 0, kick = seg(u, 2.5, 2.86) ** 1.5, out = far * kick, b = kick < 1 && s.thing('cot', cot), q = kick < 1 && s.thing('quilt', quilt), y = s.crowd(x);
    if (u < 2.28) {
      const br = u < 1.8 ? 0.04 * Math.sin(u * 3.4) : 0; abed(s, x, y); s.put(b, s.at(x, y, 0), 1, 0, HALF); s.put(q, s.at(x - 0.36, y + 0.97 + br, 0), 1, 0, HALF); if (u < 1.62) { s.doze(1, 0.36 + 0.1 * Math.sin(u * 3.4)); if (s.once('in')) s.toy('creak'); if (u > 0.7 && s.once('zzz')) s.toy('snore'); return; }
      if (s.once('burst')) s.toy('pop!'); s.doze(-1); s.face('wow'); if (u < 1.78) s.freeze(); else { s.look('wow', 1.6); if (s.once('look')) s.toy('ooh'); } return;
    }
    const j = seg(u, 2.28, 2.5), h = hump(seg(u, 2.5, 2.66)); if (s.once('out')) s.toy('boing'); s.board(1.5 * (1 - s.cut(j)), 1.57); s.turn(-0.75 * (1 - s.cut(j))); s.go(mix(-0.98, 0, j), 0.9 * j * (1 - seg(u, 2.7, 3)), 0.46 * (1 - j) + (s.calm ? 0 : 0.5) * hump(j)); s.doze(u < 2.9 ? -1 : 0); s.face(u < 2.86 ? 'wow' : 'smile'); s.p[LEAN] = 0.3 * h;
    if (kick < 1) { const y = s.crowd(out) + 0.3 * hump(kick), t = 0.16 * hump(kick); s.put(b, s.at(out, y, 0), 1, 0, HALF, t); s.put(q, s.at(out - 0.36 * Math.cos(t) - 0.97 * Math.sin(t), y + 0.97 * Math.cos(t) - 0.36 * Math.sin(t), 0), 1, 0, HALF, t); } if (u > 2.5) s.foot(1, -0.24 - 0.5 * h, 0.08 + 0.5 * h, 0.05 - 0.3 * h, 0); if (u > 2.52 && s.once('kick!')) { s.toy('thump'); s.toy('dive'); } if (u > 2.92 && s.once('crash')) { s.snd('smash', 0.5); s.shake(0.5); } if (u > 2.94 && u < 3.3) { s.eyes(-1, 0.2); s.p[YAW] = -0.4; }
  },
};
/** Once more, and quick: it does not even stop. */
const bed2 = {
  id: 'bed2', len: 1.25, cut: true, play(s, u) {
    const x = u < 0.4 ? s.edge(-1, 2.2) * (1 - u / 0.4) : s.edge(1, 2.2) * seg(u, 0.4, 0.86), out = seg(u, 0.4, 0.62), w = 1 - ease(seg(u, 0.95, 1.12)), y = s.crowd(x); if (u < 0.86) { s.put(s.thing('cot', cot), s.at(x, y, -0.7), 1, 0, HALF); s.put(s.thing('quilt', quilt), s.at(x - 0.36, y + 0.97, -0.7), 1, 0, HALF); } if (s.once('in')) s.toy('creak');
    if (u < 0.4) { abed(s, x, y, -0.7); s.doze(1, 0.3); return; } if (s.once('out')) s.toy('boing'); s.board(1.5 * (1 - s.cut(out)), 1.57); s.turn(-0.75 * (1 - s.cut(out))); s.go(mix(-0.98, 0, out), -0.7 * (1 - out), 0.46 * (1 - out) + (s.calm ? 0 : 0.7) * hump(out)); if (u > 0.62 && s.once('floor')) { s.toy('thump'); s.jolt(1.3); } nod(s, u, w * seg(u, 0.6, 0.66)); s.doze(w, 0.2 * w); if (w < 0.5) s.face('smile');
  },
};

const leg = () => new THREE.CylinderGeometry(0.05, 0.05, 0.26, 10), wool = (i) => [ball(0.15, 12, 9), '#ffffff', 0.24 * Math.cos(i * 2.4), 0.1 + 0.16 * Math.sin(i * 1.7), 0.3 * Math.sin(i * 2.4)], lids = (x) => [[tor(0.066, 0.012, 18, Math.PI).rotateZ(Math.PI).scale(1, 0.42, 1).rotateZ(-0.32 * x), '#ffffff', x * 0.088, 0.24, 0.645]], stare = (x) => [[ball(0.066, 12, 9), '#ffffff', x * 0.08, 0.25, 0.58], [ball(0.03, 8, 6), INK, x * 0.08, 0.25, 0.636]];
const lamb = (eye) => lump([[ball(0.3, 18, 12).scale(1, 0.86, 1.2), '#ffffff'], ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(wool), [ball(0.17, 14, 10).scale(0.95, 1, 1.1), INK, 0, 0.18, 0.44], [ball(0.13, 12, 9), '#ffffff', 0, 0.36, 0.38], ...[-1, 1].flatMap((x) => [...eye(x), [ball(0.07, 10, 8).scale(1.6, 0.6, 1), INK, x * 0.2, 0.22, 0.38], [leg(), INK, x * 0.14, -0.32, 0.18], [leg(), INK, x * 0.14, -0.32, -0.18]])], 0.025), awake = () => lamb(stare), asleep = () => lamb(lids);
/** You take your time? He counts sheep. They come, too: it is always the same one, but he is asleep. */
const sheep = {
  id: 'sheep', len: 5, stay: true, play(s, u) {
    const k = ease(seg(u, 0.1, 0.7)), z = Math.sin(u * 2.4); lay(s, 0, 1, 0.5, ease(seg(u, 0.1, 0.4))); lay(s, 1, -1, 0.5, ease(seg(u, 0.1, 0.4))); nod(s, u, k); s.sit(k); s.arms(mix(40, 14, k), mix(100, 50, k), mix(40, 14, k), mix(100, 46, k)); s.p[LEAN] = 0.05 * z * k; s.p[TILT] = 0.1 * k; s.p[NOD] = 0.1 * k; s.doze(k, k > 0.9 ? 0.3 + 0.09 * z : 0); if (u > 0.5 && s.once('zzz')) s.toy('snore');
    for (let i = 0; i < 3; i++) { const t = u - 0.9 - i * 1.3, last = i === 2, zz = last && t > 1.05; if (t < 0 || (t >= 1.3 && !last)) continue; const m = s.thing(zz ? 'zz' : 'baa', zz ? asleep : awake), top = s.on('head', 0, 0.86, 0.02); if (t < 0.65) s.put(m, s.fly(s.at(s.edge(-1, 0.6), 0.45, 0), top, seg(t, 0, 0.6), 0.55), 1, 0.3 - 0.6 * seg(t, 0, 0.6), HALF); else if (last) { const c = ease(seg(t, 0.8, 1.05)); s.put(m, top, 1, 0.1 * c, HALF - 1.05 * c); if (t > 1.3) { const g = s.thing('snot', glass), q = 0.13 - 0.05 * z; g.material.uniforms.w.value = 0.5; s.put(g, s.on('head', 0.3, 0.92 - q * 0.4, 0.66 + q), q); } } else s.put(m, s.fly(top, s.at(s.edge(1, 0.6), 0.45, 0), seg(t, 0.65, 1.3), 0.55), 1, 0.3 - 0.6 * seg(t, 0.65, 1.3), HALF); if (t > 0.6 && s.once(i)) { s.toy('boing', { semi: 3 * i, vol: 0.7 }); s.jolt(1.1); } }
    const n = Math.floor((u - 5) / 4); if (n >= 0 && n < 4 && s.once(n + 10)) s.toy('snore', { vol: 0.5 });
  },
};

const cover = headed(() => lump([[box(2.1, 0.96, 1.3, 0.3), COURT], [box(0.13, 0.98, 1.32, 0.06), PAPER, 0.62], [box(1.5, 0.98, 0.13, 0.06), PAPER, -0.2]], 0.035)), bare = () => lump([[flat(2.3, 0.02, 1.3), '#f6c64f'], [flat(2.3, 0.024, 0.05), '#c98a10', 0, 0, -0.2], [flat(2.3, 0.024, 0.05), '#c98a10', 0, 0, 0.24]], 0.03);
/** He has lost? Then he can go to bed at last. A blanket is there, too: he just takes the court. */
const tuck = {
  id: 'tuck', hit: 1, len: 3.2, stay: true, play(s, u) {
    const y = hump(seg(u, 0, 0.66)) ** 0.6, d = s.cut(ease(seg(u, 0.62, 0.95))), c = ease(seg(u, 1.08, 1.4)), z = seg(u, 2.1, 2.3), b = Math.sin(u * 2.2); lay(s, 0, 1.9, -0.8, ease(seg(u, 0, 0.2))); lay(s, 1, -1.1, -0.8, ease(seg(u, 0, 0.2))); s.groove = 0;
    s.board(1.5 * d + 0.14 * y * (1 - d), 1.57); s.turn(-0.5 * d); s.go(-0.95 * d); s.arms(mix(mix(40, 140, y), 8, d), mix(mix(100, 176, y), 4, d), mix(mix(40, 74, y), 8, d), mix(mix(100, 224, y), 4, d)); s.p[HAND] = 1; s.p[FAR] = 2; s.p[PITCH] = -0.2 * y; s.p[NOD] = 0.4 * y; s.p[HIGH] = 0; if (s.once('uaah')) s.toy('yawn', { secs: 0.7 });
    s.doze(u < 0.62 ? 0.5 * y : 0.4 + 0.6 * z, u > 2.4 ? 0.34 + 0.1 * b : 0); s.face(u < 0.7 || z > 0.5 ? 'sleep' : 'smile'); if (u > 0.92 && s.once('floor')) { s.toy('puff'); s.dust(s.at(0.3)); }
    if (u > 1) { if (s.once('mine')) s.toy('rustle'); s.put(s.thing('bare', bare), s.at(-0.3, 0.015, 1.12)); const o = s.thing('cover', cover); o.children[0].scale.y = mix(0.06, 1 + 0.03 * b, c); s.put(o, s.at(-0.4, mix(0.03, 0.46, c) + 0.5 * hump(c), mix(1.12, 0.14, c)), 1, 0, HALF, 0.12 * hump(c)); } if (u > 1.5 && u < 2.1) { s.look('smile', 1.4); if (s.once('look')) s.toy('boop', { vol: 0.6 }); }
    const n = Math.floor((u - 2.4) / 3.6); if (n >= 0 && n < 4 && s.once(n)) s.toy('snore', { vol: n ? 0.4 : 0.8 });
  },
};

/** He has won? Hurray! Hurr… */
const nest = {
  id: 'nest', hit: 0.4, len: 3.2, stay: true, play(s, u) {
    const g = s.thing('cup', cup), k = ease(seg(u, 1.02, 1.14)), z = ease(seg(u, 1.36, 1.56)), o = s.cut(ease(seg(u, 1.66, 1.96))), land = seg(u, 0.24, 0.4) ** 2, w = u > 2 ? Math.sin(u * 1.9) : 0; if (u > 0.9) away(s); s.groove = 0;
    s.put(g, s.at(1.45, mix(5, 0, land) + 0.1 * hump(seg(u, 1.96, 2.1)), 0.1), 1.75, 0.1 * hump(seg(u, 1.94, 2.2)) * Math.sin(u * 30)); s.doze(u < 0.24 ? 0.8 : u < 1.36 ? -1 : z); s.face(u < 1.02 ? 'wow' : 'happy'); if (u < 0.4) { nod(s, u, 0.8); return; }
    if (s.once('clonk')) { s.snd('bonk'); s.thud(s.at(1.45)); s.shake(0.7); } s.go(-0.22 * ease(seg(u, 0.4, 0.5))); if (u < 0.62) { s.arms(60, 110, 60, 110); s.p[LEAN] = -0.3; s.watch(s.at(1.45, 1.2, 0.2)); return; } if (u < 1.02) { s.look('wow', 1.7); s.p[HIGH] = -0.4; if (s.once('look')) s.toy('ooh'); s.arms(60, 110, 60, 110); return; }
    if (s.once('hurray')) s.snd('fanfare', 0.5); const c = 14 * Math.sin(u * 22) * (1 - z); s.arms(mix(mix(60, 146, k) + c, 40, o), mix(mix(110, 170, k) + c, -100, o), mix(mix(60, 146, k) - c, 40, o), mix(mix(110, 170, k) - c, -100, o)); s.roll(Math.PI * o + 0.35 * z * (1 - o), 1.57); s.go(mix(-0.22, 1.45, o), 0.1 * o, mix(0, 0.42, o) + 0.8 * hump(o)); if (z > 0.5) { s.face('sleep'); if (s.once('zzz')) s.toy('snore'); }
    if (o >= 1) { if (s.once('in')) { s.toy('blub', { semi: -5 }); s.shake(0.4); } s.foot(0, 0.2, 0.05 + 0.05 * w, 0.06 + 0.16 * w, -0.4); s.foot(1, -0.2, 0.06 - 0.05 * w, 0.06 - 0.16 * w, -0.2); const t = (u - 2.1) % 3, n = Math.floor((u - 2.1) / 3), q = 0.1 + 0.16 * seg(t, 0, 1); if (u > 2.1 && t < 2.2) { const e = s.thing('snot', glass); e.material.uniforms.w.value = Math.sqrt(1 - (1 - Math.min(0.3, 0.03 / q)) ** 2); s.put(e, s.at(1.45 + 0.4 * seg(t, 0, 2.2) + 0.07 * Math.sin(t * 5), 1.35 + 1.05 * t * 0.7, 0.55), q); } else if (u > 2.1 && n < 4 && s.once(n)) s.toy('plip', { semi: 5, vol: 0.5 }); }
  },
};
export default { trip: [bubble, lean, globe], save: [trampoline, ears], cheer: [hover, pillow], enter: [bed], again: [bed2], wait: [sheep], lose: [tuck], win: [nest] };
