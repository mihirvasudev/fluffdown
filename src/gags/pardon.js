// Pardon is too polite. He bows, whatever is on its way.
import { seg, ease, mix, hump, spring, PITCH, NOD, TILT } from '../gags.js';

/** One hand on his belly, the other one far out: that is how he bows. k: how deep. The belly arm goes there and back past his legs, so the racket is never in front of his face. */
const bow = (s, k) => { const b = Math.min(1, k * 3); s.over(k); s.arms(mix(40, 30, b), mix(100, 62, b), 40, mix(100, -120, b)); s.p[5] = 0.8 * (1 - b); s.p[11] = mix(0.8, 0.6, b) + 1.6 * hump(b); s.p[NOD] = 0.1 * k; s.face('happy'); };
const kick = (s, u) => { for (const i of [0, 1]) { const a = u * 21 + i * Math.PI; s.foot(i, (i ? -1 : 1) * 0.2, 0.2 + 0.16 * Math.sin(a), 0.1 + 0.34 * Math.cos(a), 0.4); } };

/** He bows to you, and your ball drives him into the court, antlers first. */
const flip = {
  id: 'flip', hit: 0.55, len: 2.95, play(s, u) {
    if (u < 0.55) { bow(s, 0.72 * ease(seg(u, 0.02, 0.28))); s.meet(s.next('ball')); if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); return; }
    if (s.once('ouch')) { s.snd('bonk'); s.stars(s.next('ball')); s.wear('ball'); s.shake(0.8); } s.gone();
    const a = s.cut(ease(seg(u, 0.55, 0.76))), z = -1.95; s.arms(mix(30, 74, a), mix(62, 106, a), mix(40, 74, a), mix(-120, 106, a)); s.p[11] = 0.6 * (1 - a);
    if (u < 2.1) { // in he goes, half a turn on the way, so that his face looks at you upside down
      s.over(mix(0.72, Math.PI, a)); s.turn(Math.PI * a); s.go(0, z * a); if (u > 0.75 && s.once('in')) s.thud(s.at(0, 0, 0.1));
      if (u > 1.24) { s.look('wow'); s.once('boop', () => s.toy('boop')); } else { s.face('wow'); if (u > 0.86) s.freeze(); } if (u > 1.7) { kick(s, u); if (s.once('flap')) s.toy('flap'); } return;
    }
    const b = s.cut(ease(seg(u, 2.1, 2.38))); s.over(mix(Math.PI, 2 * Math.PI, b)); s.turn(Math.PI * (1 + b)); s.go(0, z * (1 - 0.1 * b)); if (s.once('plop')) s.toy('pop!'); // out again, onto his feet
    if (u > 2.38) { if (s.once('sorry')) { s.toy('note'); s.jolt(1.2); } bow(s, 0.42 * hump(seg(u, 2.42, 2.9))); s.go(0, z * 0); } // and he begs your pardon
  },
};

/** He bows just in time: the ball is caught in his antlers, and they spring back. */
const antlers = {
  id: 'antlers', hit: 0.72, len: 1.5, play(s, u) {
    const d = ease(seg(u, 0.02, 0.3)), press = seg(u, 0.72, 0.84), up = spring(u, 0.86, 0.12, 0.35);
    if (u < 0.86) { bow(s, 0.82 * d + 0.16 * press); if (u < 0.72) s.meet(s.next('ball')); else { s.ball(s.next('ball')); if (s.once('caught')) { s.snd('bonk', 0.4); s.knock(1); } } if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); return; }
    if (s.once('flung')) { s.toy('boing'); s.knock(-1.6); } const k = ease(seg(u, 1.02, 1.3)); s.over(0.98 * (1 - up)); s.p[NOD] = 0.5 * (1 - k); s.p[PITCH] = -0.1; s.p[TILT] = 0.3 * hump(k); const o = ease(seg(u, 0.88, 1.16)); s.arms(mix(84, 40, k), mix(88, 100, k), 40, mix(-120, 100, o)); s.p[11] = 0.7 + hump(o); s.face(u < 1.12 ? 'wow' : 'happy');
  },
};
export default { trip: [flip], save: [antlers] };
