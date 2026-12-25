// Flump plays for the audience. He looks at the people, not at the ball.
import * as THREE from 'three';
import { seg, ease, mix, hump, fall, spring, lump, ball, box, tor, PAPER, INK, PITCH, NOD, LEAN, TILT, YAW, HIGH, HAND, FAR } from '../gags.js';
import { shape } from '../avatar.js';
import { cup } from '../rivals.js';

const RED = '#f4402c', GOLD = '#ffc91f', PINK = '#ff4f9a', HALF = Math.PI / 2;

/** Your ball goes up, out of the picture, and comes down on him once more. */
const back = (s, u) => s.ball(s.fly(s.mark('from', s.on('head', 0, 0.3, -0.4)), s.on('head', 0, 0.5, 0.15), seg(u, 0.72, 2.3), 3.8));

/** He turns his back on you and waves to the people. Your ball finds the back of his head. */
const crowd = {
  id: 'crowd', hit: 0.72, len: 2.95, play(s, u) {
    const w = 24 * Math.sin(u * 17); s.turn(2.7 * ease(seg(u, 0, 0.24)));
    if (u < 0.8) { // sign, accident
      const k = ease(seg(u, 0.04, 0.24)), b = hump(seg(u, 0.72, 0.9)); s.groove = 0.8; s.arms(mix(40, 148 + w, k), mix(100, 170 + w, k), mix(40, 148 - w, k), mix(100, 170 - w, k)); s.p[LEAN] = 0.2 * k * Math.sin(u * 8.5); s.p[PITCH] = 0.4 * b; s.p[NOD] = -1 * b; s.face('happy'); s.meet(s.on('head', 0, 0.05, -0.5));
      if (u > 0.05 && s.once('people')) s.snd('cheer', 0.5); if (u >= 0.72 && s.once('ouch')) { s.snd('bonk'); s.stars(s.on('head', 0, 0.1, -0.4)); s.jolt(1.2); s.shake(0.4); } if (u >= 0.72) back(s, u); return;
    }
    if (u < 2.3) back(s, u); else if (s.once('again')) { s.snd('bonk', 0.3); s.stars(s.on('head', 0, 0.4, 0.2), 0.6); s.jolt(0.8); s.toss(-1.1, 2.6, 1.6); }
    if (u < 1.66) { s.arms(150, 172, 150, 172); s.freeze(); if (u > 1.2) { s.look('smile'); if (s.once('look')) s.toy('boop'); } return; } // standstill, then only the head comes round, like an owl
    const f = fall(u, 1.66, 0.3), up = spring(u, 2.5, 0.16), k = s.cut(f) * (1 - s.cut(Math.min(1, up))); s.board(1.57 * k, 1.57); s.go(-0.95 * k); if (s.once('timber')) s.toy('creak'); if (u > 1.96 && s.once('floor')) { s.snd('bonk', 0.4); s.thud(s.at(0.4)); }
    if (u < 2.5) { const h = seg(u, 1.66, 1.8), v = u > 2 ? Math.sin((u - 2) * 16) : 0; s.turn(mix(2.7, 3.4, h)); s.look('smile'); s.arms(mix(150, 62, h) + 16 * v, mix(172, 84, h) + 34 * v, mix(150, 20, h), mix(172, 30, h)); s.p[8] = s.p[11] = 3 * h; return; } // down like a tree, one hand goes on waving
    s.turn(3.4 * (1 - ease(seg(u, 2.5, 2.72)))); if (s.once('up')) { s.toy('boing'); s.hop(2.4); } const t = 1 - ease(seg(u, 2.75, 2.95)); s.arms(mix(40, 128, t), mix(100, 150, t), mix(40, 128, t), mix(100, 150, t)); s.p[TILT] = 0.2 * t; s.face('happy');
  },
};

/** A headstand for the people. Your ball comes down on his soles and drives him in like a nail. */
const nail = {
  id: 'nail', hit: 0.8, len: 3, play(s, u) {
    if (u < 1.62) {
      const k = s.cut(ease(seg(u, 0.02, 0.32))), dig = 0.9 * s.cut(fall(u, 0.8, 0.09)), gone = seg(u, 1.5, 1.6) ** 2, top = 2.24 - 1.34 * dig - 1.1 * gone; s.over(Math.PI * k); s.turn(Math.PI * k); s.go(0, -1.95 * k, 0.08 * k); s.dig(dig + 0.9 * gone); s.arms(mix(40, 98, k), mix(100, 86, k), mix(40, 98, k), mix(100, 86, k)); s.p[HIGH] = -0.16 * (1 - k); s.face('happy'); s.groove = 0;
      const clap = u < 0.8 ? 0.12 + 0.24 * Math.abs(Math.sin(u * 13)) : 0.12, feel = u > 1.3 ? Math.sin((u - 1.3) * 34) : 0; if (k > 0.5) for (let i = 0; i < 2; i++) s.foot(i, (i ? -1 : 1) * (clap + 0.03 * Math.abs(feel)), 0.04 + 0.12 * Math.max(0, i ? feel : -feel), 0.02, 0);
      if (u > 0.05 && s.once('people')) s.snd('cheer', 0.5);
      if (u < 0.8) return s.meet(s.at(0, 2.36, 0.1)); if (s.once('ouch')) { s.snd('bonk'); s.stars(s.at(0, 2, 0.2), 1.3); s.thud(s.at()); s.shake(0.9); }
      s.ball(s.at(0, Math.max(0.11, top + 0.11 + 0.5 * hump(seg(u, 0.84, 1.16))), 0.08)); if (u > 0.92 && u < 1.3) s.freeze(); if (u > 1.5 && s.once('in')) s.toy('blub', { semi: -5 }); return;
    }
    if (s.once('out')) { s.toy('pop!'); s.dust(s.at(), 14); s.wear('ball'); } s.gone(); const up = s.cut(Math.min(1.12, spring(u, 1.62, 0.1, 0.3))), out = ease(seg(u, 2.62, 2.74)), v = 24 * Math.sin((u - 2.15) * 19), w = ease(seg(u, 2.12, 2.24)) * (1 - ease(seg(u, 2.8, 2.95)));
    s.dig(mix(1.9, 1, up) * (1 - s.cut(out))); s.go(0, 0, (s.calm ? 0 : 0.34) * hump(seg(u, 2.64, 2.92))); s.arms(mix(40, 158 + v * 0.4, w), mix(100, 172 + v, w), 40, 100); s.p[HAND] = 2; if (u < 2.62) s.put(s.racket(0), s.at(0, -4, 0));
    if (u < 2.15) { s.look('wow'); if (s.once('look')) s.toy('boop'); s.arms(10, 10, 10, 10); } else s.face('happy'); if (u > 2.62 && s.once('up')) { s.toy('boing'); s.dust(s.at(), 14); }
  },
};

const maw = () => lump([[ball(0.25, 22, 14).scale(1.12, 0.92, 0.3), '#5a1024'], [box(0.36, 0.07, 0.08, 0.03), PAPER, 0, 0.17, 0.05]], 0.03);
const note = () => lump([[ball(0.12, 14, 10).scale(1.25, 0.85, 0.6), INK], [box(0.045, 0.52, 0.045, 0.01), INK, 0.13, 0.27, 0], [box(0.2, 0.08, 0.045, 0.01).rotateZ(-0.6), INK, 0.21, 0.47, 0]], 0.03), NOTES = ['n0', 'n1', 'n2'];
/** He sings for them, with his mouth wide open. Too wide. */
const opera = {
  id: 'opera', hit: 0.88, len: 2.95, play(s, u) {
    const k = ease(seg(u, 0.02, 0.24)), q = Math.sin(u * 8), sing = u < 0.88; for (let i = 0; i < 2; i++) s.put(s.racket(i), s.fly(s.mark(i ? 'r1' : 'r0', s.on(i ? 'far' : 'hand', 0, 0, 0)), s.at(i ? -0.75 : 0.75, 0.05, 0.35), seg(u, 0, 0.16), 0.1), 1, 0, 0, -HALF * seg(u, 0, 0.16));
    if (u < 1.86) {
      s.groove = 0; s.arms(mix(40, 112, k) + (sing ? 7 * q : 0), mix(100, 118, k) + (sing ? 9 * q : 0), mix(40, 58, k), mix(100, -112, k)); s.p[HAND] = 2; s.p[5] = 0.8 * (1 - k); s.p[11] = mix(0.8, 0.7, k); s.p[PITCH] = -0.22 * k; s.p[NOD] = 0.4 * k; s.p[LEAN] = sing ? 0.1 * q : 0; s.p[HIGH] = mix(-0.16, 0.08, k); s.face(sing ? 'happy' : 'wow');
      for (let i = 0; i < 3; i++) { const a = u - 0.12 - i * 0.23, t = Math.max(0, u - 0.88), b = Math.min(a, 0.76 - i * 0.23); if (a > 0 && t < 0.75) s.put(s.thing(NOTES[i], note), s.at(0.35 + (1.9 - 0.5 * i) * b, 1.65 + (0.5 + 0.75 * i) * b + 0.1 * Math.sin(b * 12) - 6 * t * t, 0.7), 1.15, 0.3 * Math.sin(b * 9) + 3 * t); }
      if (sing) { if (u > 0.08 && s.once('aria')) s.toy('aah', { secs: 0.85 }); return s.meet(s.on('head', 0, -0.2, 0.4)); }
      if (s.once('gulp')) { s.toy('pop!', { semi: -7 }); s.jolt(1.1); s.shake(0.4); } s.gone(); s.put(s.thing('maw', maw), s.on('head', 0, -0.21, 0.27), s.big); s.put(s.thing('ball'), s.on('head', 0, -0.22, 0.35), s.big * 0.92); if (u > 1.3) { s.look('wow'); if (s.once('look')) s.toy('boop'); } else if (u > 0.94) s.freeze(); return;
    }
    s.gone(); if (s.once('swallow')) { s.toy('blub', { semi: -7 }); s.av.effect('balloon', 0.78); } const p = 1 - ease(seg(u, 2.6, 2.86)), r = Math.sin(u * 15); s.arms(mix(40, 64, p), mix(100, -78 + 12 * r, p), mix(40, 64, p), mix(100, -78 - 12 * r, p)); s.p[5] = s.p[11] = 0.9; s.p[HAND] = s.p[FAR] = 2; s.p[PITCH] = -0.15 * p; s.face('happy'); s.groove = 0.3; if (u > 2.62 && s.once('burp')) s.toy('grumble', { vol: 0.7 });
  },
};

/** With his back to you he waves his racket at the people, and your ball flies into it. Was that him? Of course that was him! */
const blind = {
  id: 'blind', hit: 0.62, len: 2.1, play(s, u) {
    const k = ease(seg(u, 0, 0.2)), w = u < 0.62 ? 22 * Math.sin(u * 17) : 0; if (u > 0.04 && s.once('people')) s.snd('cheer', 0.5);
    if (u < 0.68) { s.turn(2.8 * k); s.arms(mix(40, 100 + w, k), mix(100, 128 + w, k), mix(40, 150 - w, k), mix(100, 172 - w, k)); s.face('happy'); s.p[LEAN] = 0.2 * k * Math.sin(u * 8.5); s.groove = 0.8; s.meet(s.on('hand', 0, 0.6, 0)); if (u >= 0.62 && s.once('clap')) { s.toy('boing'); s.stars(s.on('hand', 0, 0.6, 0)); s.shake(0.4); } return; }
    const t = seg(u, 0.68, 1.02), e = 1 - ease(seg(u, 1.82, 2)), b = s.cut(ease(seg(u, 1.4, 1.56))) * e, c = ease(seg(u, 1.34, 1.42)) * e, z = ease(seg(u, 1.86, 2.06)); s.turn(1.05 * b + (s.calm ? 0 : 2.8 + (4 * Math.PI - 2.8) * (1 - (1 - t) ** 2))); s.arms(mix(mix(92, 40, z), 52, c), mix(mix(92, 100, z), -110, c), mix(mix(92, 40, z), 118, c), mix(mix(92, 100, z), 146, c)); s.groove = 0; s.p[HIGH] = mix(-0.42, -0.16, z); s.face(u < 1.38 ? 'wow' : 'happy');
    if (u > 1.02 && u < 1.36) { s.look('wow'); if (s.once('look')) s.toy('ooh'); } if (b > 0) { s.over(0.9 * b, 1.05); s.p[PITCH] = 0.4 * b; s.p[NOD] = 0.5 * b; s.p[YAW] = -0.5 * b; s.p[5] = 0.8; s.p[8] = s.p[11] = -0.5 * b; s.p[HIGH] = mix(s.p[HIGH], 0, b); if (s.once('bravo')) s.snd('cheer', 0.6); }
  },
};

const print = (rim, ring) => () => lump([[tor(0.33, 0.035, 40).scale(1.12, 0.84, 1), rim], [tor(0.24, 0.03, 36).scale(1.12, 0.84, 1), ring], [ball(0.075, 16, 12), RED, 0, 0.02, 0.13]], 0.02), RACKET = print(GOLD, RED), BLUE = print(PAPER, '#2466c9');
/** A racket is a hand mirror, too. How beautiful he is! Then your ball comes, and the mirror gives him a kiss. */
const mirror = {
  id: 'mirror', hit: 0.85, len: 2.1, play(s, u) {
    const n = u < 0.4 ? 0 : u < 0.62 ? 1 : 2, q = ease(seg(u, 0.02, 0.18)), on = seg(u, 0.85, 0.91) ** 2, off = ease(seg(u, 1.1, 1.18)), l = ease(seg(u, 1.46, 1.56)), z = ease(seg(u, 1.9, 2.05)), k = (u < 0.85 ? q : l) * (1 - z), turn = 0.85 * (u < 0.85 ? q : u < 1.46 ? 1 - on : l * (1 - z));
    s.turn(turn); s.groove = 0; s.arms(mix(40, 62, k), mix(100, 122, k), mix(40, [46, 132, 100][n], k), mix(100, [208, 236, 190][n], k)); s.p[2] = 1.3 * k; s.p[5] = mix(0.8, 1.2, k); s.p[8] = n === 2 ? 0.5 * k : 0; s.p[11] = mix(0.8, n ? 0 : 0.5, k); s.p[HAND] = 1;
    s.put(s.racket(1), s.fly(s.mark('far', s.on('far')), s.at(-1.05, 0.05, 0.2), seg(u, 0, 0.16), 0.1), 1, 0, 0, -HALF * seg(u, 0, 0.16)); const glass = s.on('hand'), nose = s.on('head', 0, -0.6, 0.48);
    if (u < 0.85) { // three poses for the mirror
      s.p[TILT] = [-0.3, 0.35, -0.1][n] * k; s.p[NOD] = [0.15, 0.3, -0.05][n] * k; s.p[LEAN] = [-0.12, 0.12, 0.2][n] * k; s.face(['smile', 'happy', 'wow'][n]); if (s.once(n)) { s.toy('plip', { semi: 4 * n }); s.stars(s.on('hand', 0.1, 0.9, 0.1), 0.35); } s.put(s.racket(0), glass, 1, 0, turn); return s.meet(s.on('hand', 0, 0.6, 0));
    }
    if (s.once('kiss')) { s.snd('bonk'); s.stars(s.on('head', 0, 0, 0.5)); s.shake(0.5); s.jolt(1); } if (on >= 1) s.put(s.side > 0 ? s.thing('print', RACKET) : s.thing('print2', BLUE), s.on('head', 0, 0, 0.27), s.big * (1 - z), 0, turn);
    if (u < 1.18) { s.put(s.racket(0), u < 1.1 ? s.fly(glass, nose, on) : s.fly(nose, glass, off), 1.12, 0.35 * off, turn); s.arms(62, mix(74, 110, off), 62, 74); s.p[HAND] = 2 - Math.round(off); s.p[FAR] = 2; s.p[PITCH] = -0.22 * on * (1 - off); s.p[HIGH] = -0.05; if (u > 0.93 && u < 1.1) s.freeze(); return; }
    if (u < 1.46) { s.look('wow', 1.8); s.arms(40, 100, 40, 60); if (s.once('look')) s.toy('boop'); return; }
    s.put(s.racket(0), glass, 1, 0, turn); s.face('happy'); s.p[TILT] = 0.3 * k; s.p[LEAN] = 0.12 * k; if (u > 1.56 && s.once('gorgeous')) { s.toy('ooh', { semi: 5 }); s.stars(s.on('hand', 0.1, 0.9, 0.1), 0.5); }
  },
};

/** Up goes his racket, for joy. It comes down again, and his head goes right through it. */
const collar = {
  id: 'collar', hit: 0.74, len: 1.8, play(s, u) {
    const k = ease(seg(u, 0, 0.16)), f = seg(u, 0.18, 0.74), through = seg(u, 0.74, 0.82), z = ease(seg(u, 1.5, 1.72)); if (s.once('yes')) { s.hop(2.6); s.toy('dive', { semi: 4 }); }
    s.arms(mix(mix(40, 138, k), 40, z), mix(mix(100, 146, k), 100, z), mix(mix(40, 138, k), 40, z), mix(mix(100, 146, k), 100, z)); s.groove = 0; s.face('happy'); s.p[NOD] = 0.3 * k * (1 - f); s.p[HIGH] = -0.16 * z - 0.42 * seg(u, 0.74, 0.8) * (1 - z);
    if (u < 0.18) return; if (u < 0.74) { s.p[LEAN] = 0.14 * Math.sin(u * 14); s.put(s.racket(0), s.fly(s.mark('from', s.on('hand', 0, 0, 0)), s.on('head', 0, 0.42, -0.55), f, 2.3), 1, 0, 0, HALF + 4 * Math.PI * (1 - f)); return; }
    if (s.once('ouch')) { s.snd('bonk'); s.stars(s.on('head', 0, 0.4, 0.2)); s.jolt(1.6); s.shake(0.5); } if (u < 1.5) s.put(s.racket(0), s.at(0, -4, 0));
    if (through < 1) s.put(s.thing('collar'), s.fly(s.on('head', 0, 0.45, 0), s.next('collar'), through), 1, 0, 0, 1.35); else if (s.once('on')) s.wear('collar');
    s.face('wow'); if (u > 1.1 && u < 1.52) { s.look('wow'); if (s.once('look')) s.toy('boop'); } else if (u > 0.84 && u < 1.1) s.freeze(); if (u > 1.52) s.face('happy');
  },
};

const heart = () => lump([[shape([[0, -0.62], [-0.62, -0.16, -0.66, 0.2], [-0.64, 0.56, -0.32, 0.56], [-0.06, 0.56, 0, 0.26], [0.06, 0.56, 0.32, 0.56], [0.64, 0.56, 0.66, 0.2], [0.62, -0.16, 0, -0.62]], 0.3, 0.09), PINK]], 0.035);
/** He blows them a kiss. They love him, too, and more than he can carry. */
const kiss = {
  id: 'kiss', hit: 0.72, len: 1.8, play(s, u) {
    const a = ease(seg(u, 0, 0.12)), b = ease(seg(u, 0.16, 0.32)), up = s.cut(Math.min(1.15, spring(u, 1.06, 0.1, 0.3))); if (u < 1.5) s.put(s.racket(0), s.at(0, -4, 0));
    if (u < 0.72) {
      s.arms(mix(mix(40, 74, a), 112, b), mix(mix(100, 222, a), 118, b), 40, 100); s.p[5] = mix(0.8, 0.5, b); s.p[HAND] = 2; s.p[LEAN] = 0.2 * b; s.p[HIGH] = -0.16 * (1 - b); s.face('happy'); s.groove = 0.1; if (u > 0.14 && s.once('mwah')) s.toy('plip', { semi: 7 });
      if (u > 0.14 && u < 0.54) s.put(s.thing('kiss', heart), s.fly(s.mark('lips', s.on('head', 0, -0.2, 0.5)), s.at(1.9, 5, 0), seg(u, 0.14, 0.54)), 0.36, 0.3 * Math.sin(u * 20)); else if (u > 0.56) s.put(s.thing('kiss', heart), s.at(0, mix(5.6, 0.95, seg(u, 0.56, 0.72) ** 2), 0.2), 1.5, -0.1); return;
    }
    if (s.once('splat')) { s.snd('splat'); s.thud(s.at()); s.shake(1); } s.arms(90, 92, 90, 92); s.p[HAND] = s.p[FAR] = 2; s.p[HIGH] = -0.42; s.groove = 0; s.flat(1 - up); s.face('wow');
    if (u < 1.06) { s.put(s.thing('kiss', heart), s.at(0, 1.02 + 0.14 * hump(seg(u, 0.72, 0.84)), 0.2), 1.5, -0.1); if (u > 0.86) s.freeze(); return; }
    if (s.once('burst')) { s.toy('pop!'); s.wear('paint', PINK); s.W.sparks.emit({ at: s.pos(s.at(0, 0.7, 0.4)), n: 16, colors: [PINK, '#fff'], size: 0.5, speed: 6, up: 0.5, life: 0.6, shape: 1, gravity: 4 }); }
    const z = ease(seg(u, 1.48, 1.72)); if (u < 1.5) { s.look(u < 1.32 ? 'wow' : 'happy'); if (s.once('look')) s.toy('ooh'); } else s.face('happy'); s.arms(mix(74, 40, z), mix(128, 100, z), mix(74, 40, z), mix(128, 100, z)); s.p[HIGH] = mix(-0.42, -0.16, z);
  },
};

/** A red carpet that can be rolled up: one strip, one roll. from, to: where the strip lies, at: where the roll is, r: how thick it still is. */
const cyl = (r, h) => new THREE.CylinderGeometry(r, r, h, 30).rotateZ(HALF), rug = () => { const g = new THREE.Group(); g.add(lump([[new THREE.BoxGeometry(1.3, 0.03, 1), RED, 0, 0, 0.5], ...[-0.58, 0.58].map((x) => [new THREE.BoxGeometry(0.08, 0.036, 1), GOLD, x, 0, 0.5])]), lump([[cyl(0.5, 1.3), RED], [cyl(0.51, 0.1), GOLD, -0.58], [cyl(0.51, 0.1), GOLD, 0.58]])); return g; };
const carpet = (s, from, to, at, r) => { const g = s.thing('rug', rug), [strip, roll] = g.children; strip.visible = to - from > 0.02; strip.scale.z = Math.max(0.02, to - from); roll.visible = r > 0.02; roll.position.set(0, r, at - from); roll.scale.set(1, r * 2, r * 2); s.put(g, s.at(0, 0.02, from)); };
const THICK = 0.53; // he is .47 with his hands on his belly: nothing of him may stick out of the roll, whichever way up he is
/** Rolled up in it, lying across: a frog in a sausage roll. k: how far down, z: where, a: how far it has rolled. */
const wrapped = (s, k, z, a) => { s.board(1.5 * k, 1.57); s.go(-0.76 * k, z, 0.22 * k); s.turn(a); s.arms(mix(40, -10, k), mix(100, -100, k), mix(40, -10, k), mix(100, -100, k)); s.p[5] = s.p[11] = mix(0.8, 0.4, k); if (k > 0.5) s.p[HAND] = s.p[FAR] = 1; s.p[HIGH] = -0.16 * (1 - k); s.groove = 0; for (let i = 0; i < 2; i++) s.put(s.racket(i), s.at(0, -4, 0)); };
/** Tadah! Waves to the left, waves to the right. */
const tadah = (s, u, w) => { const q = Math.sin(u * 6.5), v = 20 * Math.sin(u * 17); s.turn(0.7 * q * w); s.arms(mix(14, 140, w) + v * 0.5, mix(20, 164, w) + v, mix(14, 140, w) - v * 0.5, mix(20, 164, w) - v); s.p[HAND] = s.p[FAR] = 2; s.p[LEAN] = 0.14 * q; s.face('happy'); s.groove = 0.6; };
/** A star has a red carpet, and it rolls out all by itself. It also rolls up all by itself. */
const star = {
  id: 'star', len: 3.4, cut: true, play(s, u) {
    if (u < 0.5) { const k = 1 - (1 - seg(u, 0, 0.5)) ** 1.6, z = mix(-1.7, 0.75, k); carpet(s, -1.7, z, z, mix(0.62, THICK, k)); wrapped(s, 1, z, s.calm ? 0 : -2 * Math.PI * (1 - k)); s.face('happy'); if (s.once('in')) s.toy('rumble'); return; }
    if (u < 1.72) {
      const k = 1 - ease(seg(u, 0.5, 0.62)), b = ease(seg(u, 1.2, 1.72)); wrapped(s, s.cut(k), mix(0.35, 0.75, k), 0); tadah(s, u - 0.6, ease(seg(u, 0.54, 0.68))); carpet(s, mix(-1.7, -0.25, b), 1, mix(-1.7, -0.25, b), THICK * Math.sqrt(b));
      if (s.once('tadah')) { s.toy('pop!'); s.snd('fanfare', 0.5); s.snd('cheer', 0.5); s.hop(2.6); } if (b > 0.02 && s.once('creep')) s.toy('rustle'); return;
    }
    if (u < 3) { // it has got him
      const k = s.cut(ease(seg(u, 1.72, 1.86))), r = 1 - (1 - seg(u, 1.72, 2.08)) ** 2, z = mix(-0.25, 1, r); wrapped(s, k, z, s.calm ? 0 : -2 * Math.PI * r); carpet(s, z, z, z, THICK + 0.14 * hump(seg(u, 1.7, 1.94)) + 0.09 * ease(seg(u, 2.42, 2.5))); s.face('wow'); if (s.once('gotcha')) { s.toy('dive', { semi: -5 }); s.snd('bonk', 0.4); s.shake(0.5); } if (u > 2.1 && u < 2.42) s.freeze(); if (u > 2.42) { s.look('wow'); if (s.once('look')) s.toy('boop'); } return;
    }
    if (s.once('out')) { s.toy('pop!'); s.hop(2.4); } const k = 1 - ease(seg(u, 3, 3.12)), o = seg(u, 3, 3.3); wrapped(s, s.cut(k), k, 0); if (o < 1) { carpet(s, 1, 1, 1, THICK); const x = s.edge(-1, 1) * o; s.put(s.thing('rug'), s.at(x, 0.02 + s.crowd(x), 1)); } if (u > 3.1) s.ready();
  },
};
/** Once more, and quick: it throws him out, runs away and gets smaller and smaller, as they do. */
const again = {
  id: 'star2', len: 1.2, cut: true, play(s, u) {
    const k = 1 - (1 - seg(u, 0, 0.42)) ** 1.6, z = mix(-1.7, 0.6, k), o = seg(u, 0.42, 0.8) ** 2, h = s.cut(1 - ease(seg(u, 0.42, 0.54))); if (o < 1) carpet(s, z + 2.4 * o - 2.3 * k * (1 - o), z + 2.4 * o, z + 2.4 * o, mix(0.62, THICK, k) * (1 - o)); wrapped(s, h, z * h, s.calm ? 0 : -2 * Math.PI * (1 - k)); if (s.once('in')) s.toy('rumble'); s.face('happy'); if (u < 0.42) return;
    if (s.once('tadah')) { s.toy('pop!'); s.snd('cheer', 0.5); s.hop(2.8); } const w = (1 - h) * ease(seg(u, 0.46, 0.58)) * (1 - ease(seg(u, 0.92, 1.14))); if (u < 0.92) tadah(s, u - 0.5, w); else s.arms(mix(40, 140, w), mix(100, 164, w), mix(40, 140, w), mix(100, 164, w));
  },
};

const UPS = ['ball', 'pan', 'bucket'], TOP = [0.34, 0.34, 0.42];
/** You take your time? Then he shows the people how one juggles. What he throws up is never what comes down. */
const juggler = {
  id: 'juggler', len: 5.4, stay: true, play(s, u) {
    const T = 1.8, n = Math.floor(u / T), t = u - n * T, a = UPS[n % 3], b = UPS[(n + 1) % 3], k = ease(seg(u, 0, 0.2)), show = ease(seg(t, 0.02, 0.2)), up = seg(t, 0.4, 0.62), hit = 1.12, on = t >= hit, off = ease(seg(t, 1.6, 1.8)), i = n * 10; s.put(s.racket(0), s.fly(s.mark('r', s.on('hand')), s.at(0.8, 0.05, 0.3), k, 0.1), 1, 0, 0, -HALF * k); s.groove = 0;
    const high = t < 0.34 ? 62 * show : t < 0.44 ? 20 : on ? mix(66, 120, off) : 84; s.arms(mix(40, 40 + high * 0.6, k), mix(100, 88 + high * 0.9, k), 40, 100); s.p[HAND] = 2; s.p[5] = 0.4; s.p[TILT] = 0.12 * Math.sin(t * 5); s.face('happy');
    const palm = s.on('hand', 0, 0.12, 0.12), top = TOP[(n + 1) % 3], roll = b === 'pan' ? 2.95 : 0; if (t < 0.4) s.put(s.thing(a), palm, 1, a === 'pan' ? 0.3 : 0); else if (up < 1) s.put(s.thing(a), s.fly(s.mark(i, palm), s.at(0.5, 5.4, 0), up ** 0.7), 1, 6 * up);
    if (t > 0.34 && s.once(i + 1)) s.toy('dive', { semi: 3, vol: 0.7 });
    if (!on) { if (t > 0.42) { s.face('smile'); s.p[NOD] = 0.7; s.eyes(t > 0.8 ? 0 : 0.6, -1); } if (t > hit - 0.2) s.put(s.thing(b), s.at(0, mix(5.4, 2.3, seg(t, hit - 0.2, hit) ** 2), 0), 1, roll); return; }
    if (s.once(i + 2)) { s.snd('bonk', 0.6); s.stars(s.on('head', 0, 0.45, 0.2), 0.7); s.jolt(1.5); } const from = s.on('head', 0, top, 0.02); s.put(s.thing(b), off > 0 ? s.fly(from, palm, off, 0.2) : from, off > 0 ? 1 : s.big, roll * (1 - off) + 0.3 * off); if (t < 1.3) { s.face('wow'); s.freeze(); } else if (t < 1.6) s.look('wow', 1.5);
  },
};
const flower = () => lump([[box(0.045, 0.62, 0.045, 0.015), '#2fa84f', 0, -0.32, 0], [ball(0.1, 12, 8).scale(1.5, 0.5, 0.5).rotateZ(0.6), '#2fa84f', 0.13, -0.36, 0], ...Array.from({ length: 6 }, (_, i) => [ball(0.11, 12, 9).scale(1, 1, 0.6), PINK, 0.15 * Math.cos(i * 1.047), 0.15 * Math.sin(i * 1.047), 0]), [ball(0.1, 12, 9), GOLD, 0, 0, 0.05]], 0.03), BUNCH = ['f0', 'f1', 'f2'];
/** He has lost? Then at least a beautiful end. Half way down he has to see whether anybody is watching. */
const swan = {
  id: 'swan', hit: 0.95, len: 3.4, stay: true, play(s, u) {
    const k = ease(seg(u, 0, 0.22)), a = 0.8 * ease(seg(u, 0.74, 0.95)), f = s.cut(fall(u, 1.72, 0.18)), sway = u < 0.8 ? 0.17 * Math.sin(u * 9) * k : 0, T = 2.6, v = u - 2.5, l = v > 0 ? v % T : 0, n = v > 0 ? Math.floor(v / T) : 0; s.groove = 0;
    s.put(s.racket(0), s.fly(s.mark('r0', s.on('hand')), s.at(1.7, 0.05, -0.7), k, 0.3), 1, 0, 0, -HALF * k); s.put(s.racket(1), s.fly(s.mark('r1', s.on('far')), s.at(-1.1, 0.05, -0.6), k, 0.3), 1, 0, 0, -HALF * k);
    s.board(sway + s.cut(a) + (1.57 - 0.8) * f, 1.57); s.go(-0.5 * sway - 0.2 * s.cut(a) - 0.75 * f, 0.1); s.turn(-1.15 * f); s.arms(mix(40, mix(150, 26, f), k), mix(100, mix(228, -84, f), k), mix(40, mix(58, 26, f), k), mix(100, mix(-112, -84, f), k)); s.p[5] = 0.75; s.p[11] = 0.8; s.p[HAND] = s.p[FAR] = 2; s.p[PITCH] = -0.2 * k; s.p[TILT] = -0.3 * k * (1 - f); s.face('sleep'); s.p[HIGH] = -0.16 * (1 - k);
    if (u > 0.1 && s.once('oh')) s.toy('aah', { secs: 0.6 }); if (u < 0.95) { if (u > 0.74 && s.once('timber')) s.toy('creak'); return; }
    if (u < 1.72) { if (u > 1.1 && u < 1.58) { s.look('smile', 1.7); if (s.once('look')) s.toy('boop'); } if (u < 1.58) s.freeze(); return; }
    if (u > 1.9 && s.once('floor')) { s.snd('bonk', 0.4); s.thud(s.at(0.4)); } const leg = u < 2.5 ? hump(seg(u, 1.92, 2.24)) : 0; s.foot(0, 0.2, 0.08, 0.05 + 0.8 * leg, -1.1 * leg); s.foot(1, -0.2, 0.08, 0.05 + 0.6 * hump(seg(u, 1.98, 2.34)), 0); if (u > 2.3 && s.once('plop')) s.toy('thump', { vol: 0.5 });
    for (let i = 0; i < 3; i++) { const t = v - i * T; if (t > 0) s.put(s.thing(BUNCH[i], flower), s.fly(s.at(1.6 - i, 4.4, 1), s.on('body', 0.1 * (1 - i), -0.1 - 0.22 * (i - 1), 0.95), seg(t, 0, 0.5), 0.2), 1, mix(5, 0.42 * (1 - i), seg(t, 0, 0.5))); if (t > 0.5 && s.once(i)) s.toy('plip', { semi: 2 * i }); }
    if (v > 0 && l > 0.62 && l < 1.5) { s.look('happy', 1.5); if (n < 3 && s.once(n + 5)) s.toy('boop', { vol: 0.4 }); }
  },
};

/** The biggest gold cup in the world, for him! It is a little too big, and it comes the wrong way up. */
const winner = {
  id: 'winner', hit: 0.62, len: 3.4, stay: true, play(s, u) {
    for (let i = 0; i < 2; i++) s.put(s.racket(i), s.at(0, -4, 0)); const g = s.thing('cup', cup), l = u < 1.2 ? 0 : (u - 1.2) % 5; s.groove = 0;
    if (u < 0.62) { const k = ease(seg(u, 0, 0.16)), c = Math.sin(u * 20); s.arms(mix(40, 128, k) + 10 * c, mix(100, 156, k) + 24 * c, mix(40, 128, k) + 10 * c, mix(100, 156, k) + 24 * c); s.p[HAND] = s.p[FAR] = 2; s.p[NOD] = 0.4 * k; s.face('happy'); s.put(g, s.at(0, s.calm ? 9 : mix(9, 2.5, seg(u, 0.42, 0.62) ** 2), 0), 2.1, Math.PI); if (s.once('mine')) s.snd('fanfare', 0.6); return; }
    if (s.once('clonk')) { s.snd('bonk'); s.shake(0.9); s.dust(s.at(), 16); s.stars(s.at(0, 2.5, 0.6), 1.2); }
    const lift = ease(seg(l, 0.1, 0.24)) * (1 - seg(l, 1.05, 1.15) ** 2), walk = u < 1.2 ? 0 : seg(l, 1.6, 1.7) * (1 - seg(l, 4.8, 4.9)), w = Math.max(0, l - 1.6), x = 0.72 * Math.sin(w * 1.96) * walk, step = Math.sin(w * 16) * walk; s.go(x, 0.1); s.flat(0.46 * seg(u, 0.62, 0.68)); s.arms(mix(8, 130, lift), mix(8, 172, lift), mix(8, 130, lift), mix(8, 172, lift)); s.p[5] = s.p[11] = 0.1; s.p[HIGH] = 0; s.run(walk > 0 ? 3 : 0);
    s.put(g, s.at(x, 2.5 + 1.3 * lift + 0.2 * hump(seg(u, 0.66, 0.8)) + 0.06 * Math.abs(step), 0.1), 2.1, Math.PI + 0.07 * step); if (u > 0.76 && u < 1.2) s.freeze(); if (lift > 0.5) { s.look('wow', 1.4); if (u < 7 && s.once(Math.floor((u - 1.2) / 5))) s.toy('boop'); } if (l > 1.15 && l < 1.2 && u < 7) s.knock(0.5);
  },
};
export default { trip: [crowd, nail, opera], save: [blind, mirror], cheer: [collar, kiss], enter: [star], again: [again], wait: [juggler], lose: [swan], win: [winner] };
