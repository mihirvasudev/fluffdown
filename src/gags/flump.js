// Flump plays for the audience. He looks at the people, not at the ball.
import { seg, ease, mix, hump, fall, spring, PITCH, NOD, LEAN, TILT } from '../gags.js';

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
    if (u < 1.66) { s.arms(150, 172, 150, 172); s.freeze(); if (u > 1.2) { s.look('smile'); s.once('boop', () => s.toy('boop')); } return; } // standstill, then only the head comes round, like an owl
    const f = fall(u, 1.66, 0.3), up = spring(u, 2.5, 0.16), k = s.cut(f) * (1 - s.cut(Math.min(1, up))); s.board(1.57 * k, 1.57); s.go(-0.95 * k); if (s.once('timber')) s.toy('creak'); if (u > 1.96 && s.once('floor')) { s.snd('bonk', 0.4); s.thud(s.at(0.4)); }
    if (u < 2.5) { const h = seg(u, 1.66, 1.8), v = u > 2 ? Math.sin((u - 2) * 16) : 0; s.turn(mix(2.7, 3.4, h)); s.look('smile'); s.arms(mix(150, 62, h) + 16 * v, mix(172, 84, h) + 34 * v, mix(150, 20, h), mix(172, 30, h)); s.p[8] = s.p[11] = 3 * h; return; } // down like a tree, one hand goes on waving
    s.turn(3.4 * (1 - ease(seg(u, 2.5, 2.72)))); if (s.once('up')) { s.toy('boing'); s.hop(2.4); } const t = 1 - ease(seg(u, 2.75, 2.95)); s.arms(mix(40, 128, t), mix(100, 150, t), mix(40, 128, t), mix(100, 150, t)); s.p[TILT] = 0.2 * t; s.face('happy');
  },
};
export default { trip: [crowd] };
