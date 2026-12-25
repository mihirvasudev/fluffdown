// Pardon is too polite. He bows, whatever is on its way.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { seg, ease, mix, hump, fall, spring, lump, ball, tor, PAPER, INK, PITCH, NOD, TILT, LEAN, HIGH } from '../gags.js';

/** Soft edges, but coarse ones: nobody sees more, and a phone has less to do. */
const box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 1, r);
/** Made early, so that nothing stutters later, and kept under the floor: a thing without a place would stand in the middle of the court. */
const early = (s, k, make) => s.put(s.thing(k, make), s.at(0, -9));
const BOTH = [0, 1], cut1 = (v) => Math.max(-1, Math.min(1, v));

/** One hand on his belly, the other one far out: that is how he bows. k: how deep. The belly arm goes there and back past his legs, so the racket is never in front of his face. */
const bow = (s, k) => { const b = Math.min(1, k * 3); s.over(k); s.arms(mix(40, 30, b), mix(100, 62, b), 40, mix(100, -120, b)); s.p[5] = 0.8 * (1 - b); s.p[11] = mix(0.8, 0.6, b) + 1.6 * hump(b); s.p[NOD] = 0.1 * k; s.face('happy'); };
const kick = (s, u) => { for (const i of BOTH) { const a = u * 21 + i * Math.PI; s.foot(i, (i ? -1 : 1) * 0.2, 0.2 + 0.16 * Math.sin(a), 0.1 + 0.34 * Math.cos(a), 0.4); } };

/** After a whole somersault he is this much further forward. */
const roll = (s) => s.av.bd[1] * (1.46 + 0.74 * s.av.bd[2]) * Math.sin(1.35);
/** He bows to you, and your ball drives him into the court, antlers first. */
const flip = {
  id: 'flip', hit: 0.55, len: 2.95, play(s, u) {
    if (u < 0.55) { bow(s, 0.72 * ease(seg(u, 0.02, 0.28))); s.meet(s.next('ball')); if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); return; }
    if (s.once('ouch')) { s.snd('bonk'); s.stars(s.next('ball')); s.wear('ball'); s.shake(0.8); } s.gone();
    const a = s.cut(ease(seg(u, 0.55, 0.76))), z = -1.95; s.arms(mix(30, 74, a), mix(62, 106, a), mix(40, 74, a), mix(-120, 106, a)); s.p[11] = 0.6 * (1 - a);
    if (u < 2.1) { // in he goes, half a turn on the way, so that his face looks at you upside down
      s.over(mix(0.72, Math.PI, a)); s.turn(Math.PI * a); s.go(0, z * a); if (u > 0.75 && s.once('in')) s.thud(s.at(0, 0, 0.1));
      if (u > 1.24) { s.look('wow'); if (s.once('look')) s.toy('boop'); } else { s.face('wow'); if (u > 0.86) s.freeze(); } if (u > 1.7) { kick(s, u); if (s.once('flap')) s.toy('flap'); } return;
    }
    const b = s.cut(ease(seg(u, 2.1, 2.38))); s.over(mix(Math.PI, 2 * Math.PI, b)); s.turn(Math.PI * (1 + b)); s.go(0, mix(z, -roll(s), b)); if (s.once('plop')) s.toy('pop!'); // out again, onto his feet
    if (u > 2.38) { if (s.once('sorry')) { s.toy('note'); s.jolt(1.2); } bow(s, 0.42 * hump(seg(u, 2.42, 2.9))); s.go(0, 0); } // and he begs your pardon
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
/** How he holds a racket when he is ready: so it leaves his hand and comes back without a jolt. */
const ROLL = 0.877, TURN = 0.72, TIP = 1.357;
/** Down on one knee, like one who brings flowers: you may have his racket, he insists. Your ball accepts it. */
const offer = {
  id: 'offer', hit: 0.64, len: 2.1, play(s, u) {
    const down = ease(seg(u, 0.02, 0.26)), rise = ease(seg(u, 1.68, 1.94)), k = down * (1 - rise), low = 0.4 * k, sees = ease(seg(u, 1, 1.1)), t = (u - 0.64) / 0.76, back = ease(seg(u, 1.8, 2.04)), gift = s.at(0.82, 0.72, 0.9), top = s.on('prop', 0, 0.2, 0.14), wob = 0.3 * Math.sin((u - 1.4) * 30) * Math.exp((1.4 - u) * 7);
    s.go(-0.2 * k, 0.1 * k, -low); s.turn(0.85 * k * (1 - sees)); s.over(0.3 * k * (1 - sees)); s.foot(0, 0.2, 0.08 + low, 0.04 + 0.46 * k); s.foot(1, -0.18, 0.1 + low, 0.04 - 0.5 * k); s.groove = 0; s.p[NOD] = -0.35 * k * (1 - sees);
    s.arms(mix(40, 30, k), mix(100, 130, k), mix(40, 30, k), mix(100, 130, k)); s.p[2] = s.p[8] = 0.9 * k; s.p[5] = s.p[11] = mix(0.8, 1.6, k);
    s.put(s.racket(1), s.fly(s.on('far'), s.at(-1.05, 0.06, 0.1), k, 0.2), 1, -mix(ROLL, 0.4, k), -TURN * (1 - k), mix(TIP, 1.571, k)); // the other one lies beside him
    if (t < 0) { s.put(s.racket(0), s.fly(s.on('hand'), gift, down, 0.2), mix(1, 1.2, down), mix(ROLL, 0.35, down), TURN * (1 - down), TIP * (1 - down)); s.meet(s.at(1.05, 1.4, 1.1)); s.face('happy'); if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); return; }
    if (s.once('taken')) { s.toy('boing'); s.stars(s.at(1.05, 1.4, 1.2), 0.6); }
    if (t < 1) s.put(s.racket(0), s.at(mix(0.82, -0.2, t), 0.72 + 12.9 * t - 11.5 * t * t, mix(0.9, 0.2, t)), 1.2, mix(0.35, 0, t) + (s.calm ? 0 : 12.566 * t)); else s.put(s.racket(0), s.fly(top, s.on('hand'), back, 0.2), mix(1.2, 1, back), mix(wob, ROLL, back), TURN * back, TIP * back);
    if (u < 1) { s.face('happy'); s.freeze(); return; } if (u < 1.4) { s.look('happy', 1.5); if (s.once('look')) s.toy('ooh', { semi: 4 }); return; }
    if (s.once('landed')) { s.snd('bonk'); s.knock(1); s.jolt(1.6); s.stars(s.on('prop', 0, 0.5, 0.3), 0.5); } s.face(u < 1.8 ? 'wow' : 'happy'); if (u < 1.7) s.eyes(0, -1);
  },
};
/** "After you!" He steps aside and shows your ball the way. It goes, it finds the wall, it comes back, and he is just bowing to you. */
const please = {
  id: 'please', hit: 0.6, len: 3, play(s, u) {
    const net = s.Z(0), out = ease(seg(u, 0.02, 0.22)), to = ease(seg(u, 0.64, 0.82));
    if (u < 1.04) { // sign: one long step aside, and an arm like a doorman. Then he bows to you, and sees nothing of what comes back
      s.go(-0.62 * out, 0); s.turn(1.3 * out * (1 - to)); s.over(mix(0.55 * out, 0.86, to), 1.57 * (1 - to)); s.arms(mix(40, 30, out), mix(100, 62, out), mix(40, 78, out), mix(100, 84, out));
      s.p[5] = 0.8; s.p[8] = 0.9 * out * (1 - to); s.p[11] = mix(0.8, 1, out) * (1 - to); s.p[NOD] = 0.1; s.face('happy'); if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 });
      const by = s.at(0.75, 1, 0.2), w = s.at(0.55, 1.5, s.Z(-9.8)); if (u < 0.6) return s.meet(by); if (s.once('by')) s.snd('whoosh'); if (u > 0.8 && s.once('wall')) s.snd('bounce');
      s.ball(u < 0.8 ? s.fly(by, w, seg(u, 0.6, 0.8), 0.1) : s.fly(w, s.on('body', 0, -0.35, -0.35), seg(u, 0.8, 1.04), 0.25)); return;
    }
    const at = net - 1.15, go = s.cut(seg(u, 1.04, 1.2)), back = s.cut(ease(seg(u, 2.06, 2.4))); s.arms(90, 90, 90, 90); if (s.once('ouch')) { s.snd('bonk'); s.stars(s.on('body', 0, -0.2, -0.4)); s.shake(0.6); }
    if (u < 2.68) s.ball(s.fly(s.mark('b', s.on('body', 0, -0.3, -0.4)), s.next('ball'), seg(u, 1.04, 2.68), 3.4)); else { if (s.once('stick')) { s.wear('ball'); s.toy('plip'); } s.gone(); } // up it goes, and it comes down once more
    if (u < 2.06) { // through the air, and over the net like a plank
      s.go(mix(-0.62, 0, go), mix(0, at, go), 0.85 * go); s.board(mix(0.86, 1.5, go), 0); s.p[PITCH] = -0.25 * go; s.face('wow'); if (u > 1.56) { s.look('wow', 1.75); if (s.once('look')) s.toy('boop'); } else if (u > 1.2) { if (s.once('net')) s.toy('boing', { semi: -7 }); s.freeze(); } return;
    }
    if (s.once('fling')) s.toy('boing', { semi: 5 }); s.go(0, at * (1 - back), 0.85 * (1 - back) + 0.9 * hump(back)); s.board(1.5 * (1 - back), 0); s.face('wow'); if (u > 2.4) { if (s.once('floor')) s.thud(); bow(s, 0.5 * hump(seg(u, 2.44, 2.96))); }
  },
};
/** Two in a narrow corridor: he makes way to one side, to the other, back again, and your ball wants to go exactly there, too. */
const corridor = {
  id: 'corridor', hit: 0.95, len: 3, play(s, u) {
    const nose = s.on('head', 0, -0.1, 0.66);
    if (u < 0.95) { // sign: three long steps, and every time an arm that says "after you"
      const x = -0.6 * ease(seg(u, 0, 0.16)) + 1.2 * ease(seg(u, 0.3, 0.47)) - 1.2 * ease(seg(u, 0.61, 0.78)) + 0.6 * ease(seg(u, 0.86, 0.95)), k = cut1(x / 0.45), a = Math.max(0, -k), b = Math.max(0, k);
      s.go(x, 0); s.turn(-0.35 * k); s.arms(mix(38, 84, a), mix(64, 88, a), mix(38, 84, b), mix(64, 88, b)); s.p[5] = 0.7 * b; s.p[11] = 0.7 * a; s.p[LEAN] = 0.6 * k; s.p[TILT] = -0.3 * k; s.p[HIGH] = -0.25 * Math.abs(k); s.face('happy'); s.meet(nose);
      if (u > 0.03 && s.once('one')) s.toy('dive', { semi: -5, vol: 0.6 }); if (u > 0.32 && s.once('two')) s.toy('dive', { semi: -3, vol: 0.6 }); if (u > 0.63 && s.once('three')) s.toy('dive', { semi: -1, vol: 0.6 }); return;
    }
    if (s.once('plop')) { s.snd('bonk'); s.toy('blub'); s.stars(s.on('head', 0, 0.75, -0.2)); } if (u < 2.62) s.gone(); s.arms(74, 108, 74, 108);
    const aah = s.cut(ease(seg(u, 1.84, 2.12))), choo = seg(u, 2.16, 2.25), up = ease(seg(u, 2.36, 2.5));
    if (u < 2.16) { // a yellow nose. And a nose tickles
      s.put(s.thing('ball'), nose, 0.8 * s.big); s.p[NOD] = 0.6 * hump(seg(u, 0.95, 1.12)) + 0.8 * aah; s.p[PITCH] = -0.25 * aah; s.face('wow');
      if (u > 1.42) { const k = ease(seg(u, 1.42, 1.56)); s.go(0.3 * k, 0.95 * k); s.p[HIGH] = -0.36 * k * (1 - aah); } if (u > 1.08 && u < 1.42) s.freeze(); else if (u > 1.42 && u < 1.84) { s.look('wow', 1.7); if (s.once('look')) s.toy('boop'); } else if (u > 1.84) { s.flat(-0.5 * aah); s.over(-0.25 * aah); if (s.once('aah')) s.toy('aah', { secs: 0.32 }); } return;
    }
    if (s.once('choo')) { s.toy('sneeze'); s.shake(0.9); s.W.sparks.emit({ at: s.pos(s.at(0, 1.3, 1)), n: 26, colors: ['#fff', '#c4eefa'], size: 0.42, speed: 7, up: 0.5, life: 0.7 }); }
    if (u < 2.62) s.put(s.thing('ball'), s.fly(s.mark('n', s.on('head', 0, 0.3, 1)), s.next('ball'), seg(u, 2.16, 2.62), 2)); else if (s.once('stick')) { s.wear('ball'); s.toy('plip'); }
    s.go(0.3 * (1 - ease(seg(u, 2.2, 2.56))), mix(0.95, -1.1, s.cut(1 - (1 - seg(u, 2.18, 2.4)) ** 2))); s.over(mix(1.05 * Math.sqrt(choo), 0, up)); s.arms(mix(100, 40, up), mix(130, 100, up), mix(100, 40, up), mix(130, 100, up)); s.p[2] = s.p[5] = s.p[8] = s.p[11] = mix(-1, 0.6, up); s.face(u < 2.42 ? 'oops' : 'wow'); if (u > 2.62) bow(s, 0.6 * hump(seg(u, 2.62, 2.98)));
  },
};
/** He has won the point, so he applauds YOU. For that he hangs his rackets on his antlers, and they applaud, too. */
const bravo = {
  id: 'bravo', hit: 0.78, len: 1.78, play(s, u) {
    const up = ease(seg(u, 0.02, 0.18)), c = seg(u, 0.24, 0.78) * 3, open = u < 0.78 ? Math.sin(Math.PI * (c % 1)) : 0, wide = open * (0.5 + 0.45 * Math.floor(c)), on = u > 0.78, off = ease(seg(u, 1.46, 1.66));
    s.arms(mix(40, 48, up), mix(100, 252 - 62 * open, up), mix(40, 48, up), mix(100, 252 - 62 * open, up)); s.p[2] = s.p[8] = 0.5 * up; s.p[5] = s.p[11] = mix(0.8, 0.5, up); s.p[HIGH] = -0.1; s.face('happy'); if (u > 0.4 && u < 0.78 && s.once('clap')) s.snd('tap'); if (u > 0.58 && u < 0.78 && s.once('clap2')) s.snd('tap');
    if (off < 1) for (const i of BOTH) { const m = i ? -1 : 1, hang = s.on('prop', m * 0.66, 0.42, 0.12), cheek = s.on('head', m * 0.44, 0.62 / s.big, 0.1); s.put(s.racket(i), on ? s.fly(cheek, s.on(i ? 'far' : 'hand'), off) : s.fly(s.on(i ? 'far' : 'hand'), hang, up), 1, m * (on ? mix(Math.PI + 0.1, 1.4, off) : mix(1.6, Math.PI - 1.5 * wide, up)), on ? m * 1.35 * (1 - off) : 0, 0.67 * off); }
    if (!on) return; const ready = ease(seg(u, 1.44, 1.54)); s.arms(mix(76, 40, ready), mix(36, 100, ready), mix(76, 40, ready), mix(36, 100, ready)); s.p[5] = s.p[11] = mix(0.5, 0.8, ready); if (s.once('smack')) { s.snd('bonk'); s.stars(s.on('head', 0.6, 0.1, 0.2), 0.7); s.stars(s.on('head', -0.6, 0.1, 0.2), 0.7); s.shake(0.6); }
    s.flat(-0.5 * (1 - ease(seg(u, 1.06, 1.14)))); s.face('wow'); if (u > 0.86 && u < 1.06) s.freeze(); if (u > 1.06 && u < 1.46) { s.look('wow', 1.75); if (s.once('look')) s.toy('boop'); }
  },
};
/** His cape as a sheet over his head, with folds at the hem. */
const sheet = () => {
  const g = new THREE.LatheGeometry(new THREE.SplineCurve([[0.66, -1.02], [0.56, -0.62], [0.5, -0.25], [0.47, 0.1], [0.3, 0.38], [0.001, 0.47]].map((q) => new THREE.Vector2(...q))).getPoints(16), 54), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.max(0, 0.05 - y) * 0.13, f = 1 + k * Math.sin(a * 9); p.setXYZ(i, p.getX(i) * f, y - k * 0.5 * Math.cos(a * 9 + 1), p.getZ(i) * f); } g.computeVertexNormals(); return lump([[g, '#fffaf0']]);
};
const holes = () => lump([-1, 1].flatMap((i) => [[ball(0.15, 20, 14).scale(1, 1.35, 0.5), '#fffaf0', i * 0.17], [ball(0.062, 14, 10).scale(1, 1.3, 0.6), INK, i * 0.145, -0.02, 0.06]]), 0.03);
/** He bows so low that his cape comes down over his head. */
const ghost = {
  id: 'ghost', hit: 0.42, len: 1.75, play(s, u) {
    const d = ease(seg(u, 0.02, 0.24)) * (1 - ease(seg(u, 0.28, 0.42))), off = seg(u, 1.34, 1.52), e = ease(off); if (u < 0.28) { bow(s, 1.1 * d); if (s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); if (u < 0.1) early(s, 'sheet', sheet); else if (u < 0.2) early(s, 'holes', holes); return; }
    if (off < 1) { s.av.drop = 0; s.put(s.thing('sheet', sheet), s.on('head', 0, -0.2 * off, -0.9 * off), s.big * 1.04 * (1 - 0.3 * off), 0, 0, -1.2 * off); }
    s.over(1.1 * d); s.arms(mix(78, 40, e), mix(96, 100, e), mix(78, 40, e), mix(96, 100, e)); s.p[5] = s.p[11] = 0.8 * e; s.face('wow'); if (u > 0.42 && s.once('hush')) s.toy('flap');
    if (u > 0.46 && u < 0.86) s.freeze(); else if (u > 0.86 && u < 1.34) { s.look('wow', 1.5); s.put(s.thing('holes', holes), s.on('head', 0, 0.09, 0.47), s.big); if (s.once('look')) s.toy('boo'); }
  },
};
const doorway = () => lump([[box(0.16, 2.6, 0.24, 0.03), PAPER, -0.76, 1.3], [box(0.16, 2.6, 0.24, 0.03), PAPER, 0.76, 1.3], [box(1.86, 0.2, 0.28, 0.04), PAPER, 0, 2.62]]);
/** The leaf of the door hangs on its left side: that is its zero. */
const leaf = () => lump([[box(1.34, 2.5, 0.09, 0.03), '#f4402c', 0.67, 1.26], [box(0.9, 0.86, 0.13, 0.03), '#c22a1c', 0.67, 1.86], [box(0.9, 0.98, 0.13, 0.03), '#c22a1c', 0.67, 0.7], [ball(0.085, 14, 10), '#ffc91f', 1.18, 1.22, 0.1], [ball(0.085, 14, 10), '#ffc91f', 1.18, 1.22, -0.1]]);
/** The door: where it is, how far it tips, how far it is open, how big. It is never seen as in a mirror. */
const door = (s, x, y, z, roll, open, size = 1) => { const d = s.side; s.put(s.thing('doorway', doorway), s.at(x, y, z), size, roll * d); s.put(s.thing('leaf', leaf), s.at(x - 0.67 * Math.cos(roll) * d * size, y + 0.67 * Math.sin(roll) * size, z + 0.05), size, roll * d, -2 * open * d); };
/** Nobody can shake hands with a racket in it: as long as the door is there, they are away. */
const away = (s) => { s.put(s.racket(0), s.at(0, -9)); s.put(s.racket(1), s.at(0, -9)); };
/** He brings his own door along, so that he can knock. And then he bows in the doorway, with those antlers. */
const knock = {
  id: 'knock', len: 3.6, cut: true, play(s, u) {
    const y = -3.1 * (1 - spring(u, 0, 0.18, 0.05)), k = hump(seg(u, 0.46, 0.54)) + hump(seg(u, 0.62, 0.7)), open = ease(seg(u, 0.84, 1.02)) * (1 - seg(u, 2.36, 2.46) ** 2), d = ease(seg(u, 1.08, 1.3)) * (1 - ease(seg(u, 1.38, 1.5))), on = u > 1.44, x = -0.45 * ease(seg(u, 2.72, 2.9)) + 0.8 * ease(seg(u, 2.9, 3.16)), off = seg(u, 3.24, 3.36);
    if (s.once('up')) s.thud(); if (u > 0.46 && s.once('knock1')) s.toy('thump'); if (u > 0.62 && s.once('knock2')) s.toy('thump'); if (u > 0.84 && s.once('open')) s.toy('creak'); if (off < 1) away(s);
    if (off < 1) door(s, x, y + (on ? 0.34 + 0.07 * Math.sin((u - 1.44) * 9) * Math.exp((1.44 - u) * 2.4) : 0), on ? 0.3 : 0.7, 0.025 * k + (on ? 0.07 * Math.sin((u - 1.44) * 7) * Math.exp((1.44 - u) * 1.8) + 0.05 * Math.sin((u - 2.72) * 22) * (u > 2.72 ? 1 : 0) : 0), open, 1 - off); s.go(x * (1 - off), on ? 0.12 : 0, Math.min(0, y)); s.arms(20, 24, 20, 24); s.face('happy');
    if (u < 1.44) { s.over(0.8 * d); s.p[NOD] = 0.1 * d; if (u > 1.08 && s.once('swish')) s.toy('dive', { semi: -5, vol: 0.6 }); return; } s.face('wow');
    if (s.once('hooked')) { s.snd('bonk'); s.stars(s.on('prop', 0, 0.9, 0.2), 0.8); } if (u < 1.9) { if (u > 1.54) s.freeze(); return; } if (u < 2.4) { s.look('wow', 1.5); if (s.once('look')) s.toy('boop'); return; }
    if (u > 2.46 && s.once('shut')) { s.snd('bonk'); s.knock(0.6); s.shake(0.5); } if (u > 2.5 && u < 2.72) s.freeze(); if (u > 2.72 && s.once('tiptoe')) s.toy('flap'); if (off > 0) { if (s.once('gone')) s.toy('pop!'); const e = ease(seg(u, 3.28, 3.5)); s.arms(mix(20, 40, e), mix(24, 100, e), mix(20, 40, e), mix(24, 100, e)); s.p[5] = s.p[11] = 0.8 * e; }
  },
};
/** The same before a rematch, there is no time for bows then. */
const again = {
  id: 'knock2', len: 1.35, cut: true, play(s, u) {
    const y = -3.1 * (1 - spring(u, 0, 0.14, 0.05)), open = ease(seg(u, 0.2, 0.32)) * (1 - seg(u, 0.54, 0.62) ** 2), off = seg(u, 1, 1.12), e = ease(seg(u, 1.06, 1.26)); if (off < 1) { away(s); door(s, 0, y, mix(0.86, 0.3, seg(u, 0.44, 0.58)), 0, open, 1 - off); }
    s.go(0, 0.12, Math.min(0, y)); s.arms(mix(20, 40, e), mix(24, 100, e), mix(20, 40, e), mix(24, 100, e)); s.p[5] = s.p[11] = 0.8 * e; s.face(u < 0.62 ? 'happy' : 'wow'); if (s.once('up')) s.thud(); if (u > 0.2 && s.once('open')) s.toy('creak'); if (u > 0.62 && s.once('shut')) { s.snd('bonk'); s.knock(0.6); s.shake(0.5); } if (u > 0.66 && u < 1) s.freeze(); if (off > 0 && s.once('gone')) s.toy('pop!');
  },
};
const cup = () => lump([[new THREE.CylinderGeometry(0.2, 0.12, 0.22, 22), PAPER, 0, 0.13], [new THREE.CylinderGeometry(0.175, 0.175, 0.02, 20), '#a8562a', 0, 0.24], [tor(0.075, 0.026, 18), PAPER, 0.22, 0.14], [new THREE.CylinderGeometry(0.3, 0.2, 0.04, 26), '#37c8f0', 0, 0.01]]);
/** Take your time, he has his tea. The chair he sits on is not there, but nobody has told him yet. */
const tea = {
  id: 'tea', len: 5, stay: true, play(s, u) {
    const n = Math.floor(u / 5), t = u % 5, first = n ? 1 : ease(seg(u, 0, 0.3)), sit = ease(seg(t, 0.25, 0.6)), sip = ease(seg(t, 1, 1.3)) * (1 - ease(seg(t, 1.9, 2.15))), sees = ease(seg(t, 2.5, 2.65)) * (1 - seg(t, 2.95, 3)), down = seg(t, 3.56, 3.7) ** 2, up = ease(seg(t, 4.45, 4.75)), k = sit * (1 - up), side = 0.62 * sit * (1 - down), loud = n < 2; s.turn(side);
    s.arms(mix(40, 58, first), mix(100, mix(150, 236, sip), first), mix(40, 34, first), mix(100, 66, first)); s.p[5] = mix(0.8, 0.55, first); s.p[11] = 0.8; s.p[NOD] = 0.25 * sip - 0.7 * sees; s.p[HIGH] = 0; s.groove = 0;
    for (const i of BOTH) { const m = i ? -1 : 1; s.put(s.racket(i), s.fly(s.on(i ? 'far' : 'hand'), s.on('prop', m * 0.7, 0.44, -0.2), first), 1, m * mix(1.6, Math.PI + 0.06 * Math.sin(u * 2.4 + i), first), side); }
    const low = 0.34 * k + 0.3 * down * (1 - up); s.go(0, 0, -low); s.foot(0, 0.16, 0.08 + low * (1 - down) + 0.74 * down * (1 - up), 0.04 + 0.42 * k + 0.2 * down * (1 - up), -1.25 * down * (1 - up)); s.foot(1, mix(-0.24, 0.02, k * (1 - down)), 0.08 + low * (1 - down) + (0.3 * (1 - down) + 0.74 * down) * k, 0.04 + 0.6 * k, 0.3 * k * (1 - down) - 1.25 * down * k);
    if (t < 3.7) s.put(s.thing('cup', cup), s.on('hand', -0.02, 0.2, 0.1), first, 0, 0, 0.5 * sip); else { const back = ease(seg(t, 4.72, 4.98)), top = s.on('prop', -0.45, 0.66, 0); s.put(s.thing('cup', cup), back > 0 ? s.fly(top, s.on('hand', -0.02, 0.2, 0.1), back, 0.3) : s.fly(s.at(0.4, 1.2, 0.5), top, seg(t, 3.7, 4.05), 1.5), 1, 0.3 * (1 - back) + 6.283 * seg(t, 3.7, 4.05)); }
    s.face(sip > 0.5 ? 'sleep' : t < 2.5 || t > 4.5 ? 'happy' : 'oops'); if (sees > 0.5) s.eyes(0, 1); if (loud && t > 1.3 && t < 1.5 && s.once('slurp' + n)) s.toy('sniff', { semi: -9 }); if (t > 2.65 && t < 3) s.freeze(); if (t > 3 && t < 3.52) { s.look('oops', 1.7); if (loud && s.once('look' + n)) s.toy('boop'); }
    if (t > 3.7 && t < 3.9 && s.once('floor' + n)) { s.dust(s.at(), 14); s.jolt(1.6); s.toy('thump'); s.shake(0.5); } if (t > 4.05 && t < 4.2 && loud && s.once('clink' + n)) s.toy('plip');
  },
};
const rug = () => { const g = new THREE.PlaneGeometry(2.7, 1.3, 18, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.05 + 0.025 * Math.sin(p.getX(i) * 7 + p.getZ(i) * 5)); g.computeVertexNormals(); return lump([[g, '#fffaf0']], 0.03); };
/** Bravo! k: hands up, open: 1 apart, 0 together. */
const claps = (s, k, open) => { s.arms(mix(40, 48, k), mix(100, 252 - 62 * open, k), mix(40, 48, k), mix(100, 252 - 62 * open, k)); s.p[2] = s.p[8] = 0.5 * k; s.p[5] = s.p[11] = mix(0.8, 0.5, k); };
/** You have won. He applauds, and faints. But not on a floor like that. */
const faint = {
  id: 'faint', len: 3.1, stay: true, play(s, u) {
    const oh = ease(seg(u, 0.62, 0.78)) * (1 - ease(seg(u, 1.44, 1.6))) + ease(seg(u, 2, 2.14)), a = 0.62 * ease(seg(u, 0.84, 1.06)) * (1 - ease(seg(u, 1.44, 1.62))), lay = s.cut(ease(seg(u, 1.66, 1.92))), f = s.cut(fall(u, 2.2, 0.3)), t = u > 3.1 ? (u - 3.1) % 4.4 : 0, head = ease(seg(t, 0.7, 0.8)) * (1 - ease(seg(t, 2.5, 2.8))), put = ease(seg(u, 0, 0.2)), k = u < 0.8 ? ease(seg(u, 0, 0.14)) * (1 - oh) : ease(seg(t, 1.36, 1.46)) * (1 - ease(seg(t, 2.35, 2.5)));
    for (const i of BOTH) s.put(s.racket(i), s.fly(s.on(i ? 'far' : 'hand'), s.at(i ? -1.2 : -0.85, 0.07, i ? -0.1 : 0.5), put, 0.3), 1, 0, i ? 0.6 : 2.4, -Math.PI / 2 * put);
    s.arms(mix(30, 142, oh), mix(40, 246, Math.min(1, oh * 1.7)), mix(26, 14, f), mix(34, 10, f)); s.p[5] = 0.4 * (1 - oh); s.p[8] = s.p[11] = 0.4 * (1 - f); if (k > 0) claps(s, k, u < 0.66 ? Math.abs(Math.sin(u * 15)) : Math.abs(Math.sin((t - 1.36) * 12))); s.p[HIGH] = 0; s.p[NOD] = 0.4 * oh * (1 - f); s.groove = 0;
    if (u > 1.6 && u < 2.05) { const w = hump(seg(u, 1.6, 2)); s.arms(30 + 80 * w, 40 + 90 * w, 30 + 70 * w, 40 + 70 * w); } if (u > 1.66) { s.av.drop = 0; s.put(s.thing('rug', rug), s.fly(s.at(0, 1.2, -0.3), s.at(1.05, 0, 0.1), lay, 0.5), mix(0.4, 1, lay), 0, 0, 0.9 * (1 - lay)); if (s.once('cape')) s.toy('flap'); }
    s.board(u < 2.2 ? s.cut(a) : 1.57 * f, 1.57); s.go(-0.35 * f, 0.1 * f, 0.03 * f); s.face(u < 0.66 ? 'happy' : u < 1.08 || u > 2 ? 'sleep' : 'oops');
    if (u < 0.66) { if (s.once('hands')) s.snd('tap'); if (u > 0.21 && s.once('hands2')) s.snd('tap'); if (u > 0.42 && s.once('hands3')) s.snd('tap'); } else if (s.once('oh')) s.toy('ooh');
    if (u > 1.08 && u < 1.44) { s.eyes(0.8, 1); if (s.once('dirt')) s.toy('creak'); if (u > 1.12) s.freeze(); } if (u > 2 && s.once('oh2')) s.toy('ooh'); if (u > 2.5 && s.once('soft')) { s.toy('puff'); s.dust(s.at(1.2), 8); }
    if (head > 0) { if (t < 1.36) { s.look('smile', 1.5); if (u < 9 && s.once('look')) s.toy('boop'); } else { s.watch(s.you(0, 1.4)); s.face('happy'); if (u < 9 && t > 1.5 && s.once('hands4')) s.snd('tap'); if (u < 9 && t > 1.76 && s.once('hands5')) s.snd('tap'); } }
  },
};
/** The big cup. One can fall into it. */
const trophy = () => lump([[new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, 0.24], [0.4, 0.26], [0.62, 0.5], [0.74, 0.9], [0.8, 1.36]].map((q) => new THREE.Vector2(...q))).getPoints(18), 40), '#ffc91f'], [tor(0.8, 0.06, 40).rotateX(Math.PI / 2), '#ffe14a', 0, 1.37], [new THREE.CylinderGeometry(0.24, 0.34, 0.2, 26), '#e0a512', 0, 0.2], [new THREE.CylinderGeometry(0.56, 0.62, 0.12, 30), '#43364f', 0, 0.06], ...[-1, 1].map((i) => [tor(0.3, 0.065, 26).scale(0.8, 1.1, 1), '#ffc91f', i * 0.9, 0.92]), [box(0.13, 0.5, 0.1, 0.03), PAPER, 0.03, 0.88, 0.75], [box(0.13, 0.13, 0.1, 0.03).rotateZ(0.7), PAPER, -0.06, 1.04, 0.74], [box(0.3, 0.1, 0.1, 0.03), PAPER, 0.03, 0.64, 0.7]], 0.03);
/** He has won the cup, and of course he gives it to you. With a bow. */
const eggcup = {
  id: 'eggcup', len: 3.4, stay: true, play(s, u) {
    const up = ease(seg(u, 0, 0.22)), give = ease(seg(u, 0.5, 0.8)), z = 1.25, dip = ease(seg(u, 0.86, 1.02)), into = s.cut(ease(seg(u, 1.02, 1.18))), sink = seg(u, 1.84, 1.98), t = Math.max(0, u - 3.05); away(s); s.groove = 0;
    if (u < 0.86) { s.put(s.thing('trophy', trophy), s.fly(s.at(0, mix(4.6, 2.3, up), 0.1), s.at(0, 0, z), give), 1); s.arms(mix(150, 40, give), mix(166, 90, give), mix(150, 40, give), mix(166, 90, give)); s.p[5] = s.p[11] = 0.8 * give; s.p[NOD] = 0.4 * (1 - give); s.face('happy'); if (u > 0.2 && s.once('mine')) s.toy('note'); if (u > 0.78 && s.once('yours')) s.toy('thump'); return; }
    const rock = u > 3.05 ? (s.calm ? 0.12 : 0.3) * Math.sin((t % 4.8) * 5.2) * (t % 4.8 < 2.42 ? 1 : 0) : 0.05 * Math.sin((u - 1.18) * 26) * Math.exp((1.18 - u) * 5) * (u > 1.18 ? 1 : 0); s.put(s.thing('trophy', trophy), s.at(0, 0.1 * Math.abs(rock), z), 1, 0, 0, rock);
    if (u < 1.98) { // one bow too many
      const l = ease(seg(u, 1.8, 1.9)); if (into > 0.5) s.av.drop = 0.22; s.over(mix(0.8 * dip, Math.PI, into)); s.go(0, mix(0, z - 1.95, into) - 0.4 * l, 0.24 * into - 2.6 * sink * sink); s.arms(mix(mix(30, 70, into), 8, l), mix(mix(62, 110, into), 8, l), mix(mix(40, 70, into), 8, l), mix(mix(120, 110, into), 8, l)); if (sink > 0.82) s.hide(); s.face('wow');
      if (u > 1.18 && s.once('in')) { s.snd('bonk'); s.stars(s.at(0, 1.6, z)); s.shake(0.8); } if (u > 1.22 && u < 1.58) s.freeze(); else if (u > 1.58) { kick(s, u); if (s.once('flap')) s.toy('flap'); } return;
    }
    const peep = ease(seg(u, 2, 2.14)), out = spring(u, 2.36, 0.12, 0.3), cosy = ease(seg(u, 3.05, 3.25)), high = mix(mix(-2.3, -0.62, peep), 0.3, out); if (high < -1.5) s.hide(); /* down there his antlers are wider than the cup */ s.go(0, z - 0.28 + 0.22 * Math.min(1, out), high); s.board(rock, 0); s.p[HIGH] = -1; s.arms(mix(4, 112, cosy), mix(176, 52, cosy), mix(4, 112, cosy), mix(176, 52, cosy)); s.foot(0, 0.12, 0.36, -0.05); s.foot(1, -0.12, 0.36, -0.05); // first the antlers, and then he comes up like an egg
    if (u > 2.36 && s.once('out')) s.toy('pop!'); if (u > 2.5 && u < 3.05) { s.look('wow', 1.75); if (s.once('look')) s.toy('boop'); } else s.face(u < 2.5 ? 'wow' : 'happy');
  },
};
export default { trip: [flip, please, corridor], save: [antlers, offer], cheer: [bravo, ghost], enter: [knock], again: [again], wait: [tea], lose: [faint], win: [eggcup] };
