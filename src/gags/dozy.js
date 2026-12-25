// Dozy falls asleep, wherever he is.
import { seg, ease, mix, hump, LEAN, NOD, TILT, YAW, HIGH } from '../gags.js';

/** Everything on him sinks. k: how fast asleep. */
const nod = (s, u, k) => { s.arms(mix(40, 18, k), mix(100, 72, k), mix(40, 18, k), mix(100, 66, k)); s.p[5] = s.p[11] = 0.8; s.p[LEAN] = 0.16 * k; s.p[TILT] = 0.5 * k; s.p[NOD] = 0.3 * k; s.p[HIGH] = -0.16 - 0.18 * k; s.groove = 0.25 * (1 - k); };

/** The bubble at his nose grows and grows, and your ball bursts it. */
const bubble = {
  id: 'bubble', hit: 0.9, len: 2.9, play(s, u) {
    if (u < 0.9) { const k = ease(seg(u, 0.04, 0.36)), b = 0.62 * ease(seg(u, 0.14, 0.84)); nod(s, u, k); s.doze(k, b); if (u > 0.12 && s.once('zzz')) s.toy('snore'); s.meet(s.on('head', 0.1, -0.14 - b * 0.45, 0.42 + b * 0.7)); return; }
    if (s.once('burst')) { s.toy('pop!'); s.toy('boing', { semi: 7 }); s.stars(s.on('head', 0.1, -0.4, 0.8), 1.3); s.toss(0.5, 3.4, 2.2); }
    const high = s.calm ? 0.16 : 0.42, up = 1 - (1 - seg(u, 0.9, 1.04)) ** 3, down = seg(u, 1.92, 2.04) ** 2;
    if (u < 2.04) { // up in the air, stiff as a poker, and there he stays until he has understood
      s.doze(-1); s.go(0, 0, high * up * (1 - down)); s.arms(mix(16, 74, up), mix(54, 112, up), mix(16, 74, up), mix(54, 112, up)); s.p[HIGH] = 0; s.groove = 0; s.foot(0, 0.2, 0.04, 0.08, 0.7); s.foot(1, -0.2, 0.04, 0.08, 0.7); s.face('wow');
      if (u > 1.42) { s.look('wow', 1.75); s.once('ooh', () => s.toy('ooh')); } else if (u > 1.08) s.freeze(); return;
    }
    if (s.once('floor')) { s.thud(); s.jolt(1.6); } const k = ease(seg(u, 2.08, 2.16)), l = u < 2.32 ? -1 : 1, z = ease(seg(u, 2.52, 2.72)); // did anybody see that? No? Then good night
    nod(s, u, z); s.arms(mix(74, 24, k), mix(112, 64, k), mix(74, 24, k), mix(112, 64, k)); s.p[5] = s.p[11] = 0.8 * k; s.p[YAW] = 0.75 * l * k * (1 - z); s.eyes(l * (1 - z), 0.4); if (z > 0) s.doze(z, 0.16 * z); if (s.once('who?')) s.toy('sniff');
  },
};
export default { trip: [bubble] };
