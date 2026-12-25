// Clonk is a magnet. Everything flies to him, and he is the last one to find out.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { seg, ease, mix, hump, spring, lump, ball, tor, PAPER, INK, LEAN, PITCH, TWIST, TILT, YAW, NOD, HIGH, HAND, FAR } from '../gags.js';

/** Soft edges, but coarse ones: nobody sees more, and a phone has less to do. */
const box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 1, r);
/** Arms back, for the stroke of his life. k: how far. */
const wind = (s, k) => { s.arms(mix(40, 118, k), mix(100, 150, k), mix(40, 64, k), mix(100, 120, k)); s.p[2] = -0.7 * k; s.p[5] = mix(0.8, -0.9, k); s.p[11] = mix(0.8, 0.4, k); s.p[TWIST] = -0.6 * k; s.p[HIGH] = -0.16 - 0.3 * k; };
/** And the stroke itself, always too late. k: how far. */
const stroke = (s, k) => { s.arms(mix(118, 6, k), mix(150, 24, k), 62, 118); s.p[2] = mix(-0.7, 0.9, k); s.p[5] = mix(-0.9, 1.2, k); s.p[11] = 0.4; s.p[TWIST] = mix(-0.6, 0.6, k); };
const BOTH = [0, 1];
/** Whoever needs both hands puts his rackets away. */
const away = (s) => { s.put(s.racket(0), s.at(0, -9)); s.put(s.racket(1), s.at(0, -9)); };
/** Made early, so that nothing stutters later, and kept under the floor: a thing without a place would stand in the middle of the court. */
const early = (s, k, make) => s.put(s.thing(k, make), s.at(0, -9));
/** The x at which the picture ends on the middle's side (1) or on the other (-1), m further out: on a phone as in a wide window. */
const edge = (s, k, m = 0) => { const { o, r, W: { cam } } = s, e = cam.matrixWorld.elements, w = k * s.side * Math.tan(cam.fov * Math.PI / 360) * cam.aspect, a = e[0] + w * e[8], b = e[1] + w * e[9], c = e[2] + w * e[10]; return k * m - s.side * (a * (o.x - e[12]) + b * (o.y - e[13]) + c * (o.z - e[14])) / (a * r.x + c * r.z) / s.size; };
/** How high something has to be at x to pass over the people beside the court; 0 over the court. */
const crowd = (s, x) => { const a = s.X(6.3), b = s.X(-6.3); return 0.5 * Math.max(0, x - Math.max(a, b), Math.min(a, b) - x); };
/** Out there, y high, and above the heads of the people. */
const out = (s, k, m, y, z = 0) => { const x = edge(s, k, m); return s.at(x, y + crowd(s, x), z); };
/** After a whole somersault he is this much further forward. */
const roll = (s) => s.av.bd[1] * (1.46 + 0.74 * s.av.bd[2]) * Math.sin(1.35);
/** The ball sits on his head, where everybody can see it. He cannot. */
const where = {
  id: 'where', hit: 0.55, len: 3, play(s, u) {
    if (u < 0.55) { const k = ease(seg(u, 0.02, 0.26)); wind(s, k); s.p[LEAN] = -0.2 * k; s.face('happy'); s.meet(s.next('ball')); if (u > 0.05 && s.once('swish')) s.toy('dive', { semi: 2, vol: 0.6 }); if (u > 0.25) s.knock(0.02 * Math.sin(u * 90)); return; }
    if (s.once('clonk')) { s.snd('bonk'); s.stars(s.next('ball')); if (!s.wear('ball')) s.once('full'); s.jolt(2.2); s.shake(0.5); } s.gone(); if (s.did.has('full')) s.put(s.thing('one', one), s.on('prop', 0, 1.3, 0.12));
    const sw = ease(seg(u, 0.94, 1.04)); if (u < 1.2) { stroke(s, sw); s.face('wow'); if (u > 0.58 && u < 0.94) s.freeze(); if (u > 0.94 && s.once('air')) s.snd('whoosh'); return; }
    const l = u < 1.42 ? 1 : u < 1.66 ? -1 : 0, k = ease(seg(u, 1.2, 1.28)); s.arms(mix(40, 58, k), mix(100, 150, k), mix(40, 58, k), mix(100, 150, k)); s.p[YAW] = 0.7 * l; s.p[TWIST] = 0.35 * l; s.eyes(l, 0.3); s.face('oops'); if (s.once('here')) s.toy('sniff'); if (u > 1.42 && s.once('there')) s.toy('sniff');
    const back = ease(seg(u, 2.62, 2.82)); if (back < 1) for (const i of BOTH) { // his own rackets, one after the other: two big round ears
      const d = i ? -1 : 1, k = ease(seg(u, 1.72 + 0.18 * i, 1.84 + 0.18 * i)), h = s.on(i ? 'far' : 'hand', 0, 0, 0); if (k <= 0) continue; s.put(s.racket(i), s.fly(s.fly(h, s.on('head', d * 0.17, 0.12, 0.05), k, 0.3), h, back), mix(mix(1, 0.8 * s.big, k), 1, back), d * (mix(mix(0.5, 1.3, k), 0.877, back) + 6.283 * (k + back)), d * 0.72 * back, 1.357 * back); // and back as he always holds them
      if (s.once('up' + i)) s.toy('dive', { semi: 5 }); if (k === 1 && s.once('clonk' + i)) { s.snd('bonk', 0.7); s.knock(d); s.jolt(1.4); }
    }
    if (u > 2.06) { s.arms(70, 60, 70, 60); s.p[HIGH] = -0.34 * (1 - seg(u, 2.56, 2.7)); s.go(0.3 * ease(seg(u, 2.06, 2.2)), 0); if (u < 2.56) { s.look('wow', 1.65); if (s.once('look')) s.toy('boop'); } else { const e = ease(seg(u, 2.6, 2.84)); s.arms(mix(70, 40, e), mix(60, 100, e), mix(70, 40, e), mix(60, 100, e)); s.p[5] = s.p[11] = 0.8 * e; s.face('happy'); } }
  },
};
/** Half of a big ball made of balls, d: which half. There is a hole for his face, and none where his feet are. */
const heap = (d) => () => { const l = []; for (let i = 0; i < 58; i++) { const y = 1 - (2 * i + 1) / 58, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = r * Math.sin(a), z = r * Math.cos(a); if (x * d < 0 || y < -0.66 || (z > 0 && Math.abs(x) < 0.42 && y > 0.1 && y < 0.72)) continue; const q = [x * 0.98, 1.12 + y * 0.98, z * 0.86]; l.push([ball(0.235, 10, 7), i % 5 ? '#ffe14a' : '#ffd02e', ...q]); if (i % 3 === 0) l.push([tor(0.232, 0.018, 11).rotateX(i).rotateY(i * 2), PAPER, ...q]); } return lump(l, 0.026); };
const one = () => lump([[ball(0.21, 14, 10), '#ffe14a'], [tor(0.207, 0.017, 20).rotateX(0.7), PAPER]]);
/** Three of them are left over and roll away: name, where to, how fast it bounces, how far towards you. */
const LOOSE = [['b0', 1.9, 5.5, 0.4], ['b1', -2.4, 6.4, 1], ['b2', 0.5, 7.2, 3]];
/** One ball comes, and he is glad. Then come the others. */
const heaps = {
  id: 'heap', hit: 0.8, len: 3, play(s, u) {
    const first = ease(seg(u, 0.12, 0.32)), all = seg(u, 0.66, 0.8) ** 2, off = seg(u, 2.3, 2.34), walk = ease(seg(u, 1.72, 2.24)), sway = u > 1.72 && u < 2.3 ? Math.sin((u - 1.72) * 24) : 0, x = 0.7 * walk;
    if (u < 0.8) { const b = s.fly(out(s, 1, 0.4, 0.4, 0.6), s.next('ball'), first, 0.5); s.put(s.thing('one', one), b, 1, u * 9); s.arms(mix(40, 74, first), mix(100, 128, first), mix(40, 74, first), mix(100, 128, first)); s.meet(s.at(0, 1.3, 0.9)); if (u > 0.32) { s.eyes(0, -1); s.p[NOD] = 0.5; s.face('happy'); if (s.once('plip1')) { s.toy('plip', { semi: 5 }); s.knock(0.7); } if (u > 0.44 && s.once('coming')) s.toy('rumble'); if (u > 0.5) { s.face('oops'); s.eyes(Math.sin(u * 40), 0); s.p[NOD] = 0; } } if (u < 0.28) s.watch(b); }
    if (u < 0.1) early(s, 'left', heap(-1)); else if (u < 0.2) early(s, 'right', heap(1)); else if (u < 0.35) early(s, LOOSE[Math.floor((u - 0.2) * 19.9)][0], one); // one after the other
    if (u > 0.62 && u < 2.32) { const g = 0.3 * ease(seg(u, 1.18, 1.3)) * (1 - ease(seg(u, 1.62, 1.74))), w = 0.07 * sway, d = s.side; s.put(s.thing('left', heap(-1)), s.fly(out(s, -d, 1.4, 1.4, -0.4), s.at(x - g * d, 0, 0), all, 0.2), 1, -1.2 * (1 - all) + w); s.put(s.thing('right', heap(1)), s.fly(out(s, d, 1.4, 1.8, 0.6), s.at(x + g * d, 0, 0), all, 0.2), 1, 1.2 * (1 - all) + w); } // a thing is never mirrored, only its place is
    if (u < 0.8) return; s.gone(); if (s.once('whump')) { s.snd('smash'); s.stars(s.at(0, 0.7, 1.1), 1.2); s.shake(1); s.wear('ball'); s.jolt(1.2); s.dust(s.at(), 20); }
    if (u < 2.3) { s.arms(90, 90, 90, 90); s.p[HIGH] = -0.06; s.go(x, 0); s.board(0.07 * sway, 1.57); s.face(u < 1.62 ? 'wow' : 'oops'); if (u > 0.86 && u < 1.2) s.freeze(); else if (u > 1.2 && u < 1.66) { s.look('wow', 1.5); if (s.once('look')) s.toy('boop'); } if (u > 1.72) { s.run(5); if (s.once('steps')) s.toy('flap'); } return; }
    if (s.once('burst')) { s.toy('pop!'); s.snd('whoosh'); const v = s.pos(s.at(x, 1.1, 0.3)); s.W.sparks.emit({ at: v, n: 30, colors: ['#ffe14a', '#ffd02e'], size: 0.5, speed: 9, up: 3, life: 0.9, shape: 0, gravity: 11, spread: 3.2 }); }
    for (let i = 0; i < LOOSE.length; i++) { const t = u - 2.3, b = LOOSE[i]; s.put(s.thing(b[0], one), s.at(x + b[1] * (0.3 + t * 2.2), 0.21 + 1.3 * Math.abs(Math.cos(t * b[2])) * Math.exp(-2.2 * t), 0.4 + t * b[3]), 1 - ease(seg(t, 0.5, 0.68)), t * 9); }
    const e = ease(seg(u, 2.32, 2.55)); s.go(x, 0); s.arms(mix(90, 40, e), mix(90, 100, e), mix(90, 40, e), mix(90, 100, e)); s.p[5] = s.p[11] = 0.8 * e; s.face('happy');
  },
};
/** A teaspoon on the floor is stronger than he is. And once one stands on one's head, it is of course for one's health. */
const yoga = {
  id: 'yoga', hit: 0.72, len: 3, play(s, u) {
    const tug = 0.55 * hump(seg(u, 0.1, 0.32)) + 0.95 * ease(seg(u, 0.38, 0.5)) + (u > 0.5 && u < 0.72 ? 0.05 * Math.sin(u * 70) : 0), k = s.cut(ease(seg(u, 0.72, 0.86))), calmly = ease(seg(u, 1.8, 2.02)), home = s.cut(ease(seg(u, 2.5, 2.72)));
    if (u < 0.86) s.put(s.thing('spoon'), s.at(0.1, u < 0.1 ? mix(6, 0.06, (u / 0.1) ** 2) : 0.06 + 0.05 * Math.abs(Math.sin((u - 0.1) * 34)), 1.02), 1.35, 1.25, 0, 0.25); // it falls from the sky
    if (u < 0.72) { // it pulls, he pulls
      s.over(tug); s.arms(30 + 50 * tug, 50 + 90 * tug, 30 + 50 * tug, 50 + 90 * tug); s.p[2] = s.p[8] = -0.9 * tug; s.p[5] = s.p[11] = -0.4 * tug; s.p[NOD] = 0.5 * tug; s.go(0, -0.25 * ease(seg(u, 0.32, 0.5))); s.face(u < 0.1 ? 'smile' : 'oops'); s.watch(s.at(0.1, 0, 1)); s.meet(s.at(0, 1.35, 0.1)); if (u > 0.1 && s.once('gleam')) { s.stars(s.at(0.1, 0.2, 1), 0.45); s.toy('note', { semi: 7 }); } if (u > 0.16 && s.once('pull')) s.toy('creak'); if (u > 0.4 && s.once('pull2')) s.toy('creak', { semi: 4 }); return;
    }
    if (s.once('push')) s.toss(0.3, 4.4, -3.4); if (u > 0.86 && s.once('clonk')) { s.snd('bonk'); s.stars(s.at(0, 0.3, 0.7), 1.3); s.wear('spoon'); s.shake(1); s.dust(s.at(), 16); } if (u > 1.1) s.gone();
    if (u < 2.72) { s.over(mix(0.95, Math.PI, k) + Math.PI * home); s.turn(Math.PI * k * (1 - home)); s.go(0, -mix(1.95 * k, roll(s), home)); } const w = (1 - calmly) * (u > 1.72 ? 0.13 * Math.sin((u - 1.72) * 30) : 0);
    s.foot(0, mix(0.16 + w, -0.2, calmly) * (1 - home) + 0.16 * home, mix(0.06 + 0.3 * Math.abs(w), 0.42, calmly * (1 - home)), 0.04 + 0.42 * calmly * (1 - home)); s.foot(1, mix(-0.16 + w, 0.2, calmly) * (1 - home) - 0.16 * home, mix(0.06 + 0.3 * Math.abs(w), 0.42, calmly * (1 - home)), 0.04 + 0.34 * calmly * (1 - home));
    const a = calmly * (1 - home); s.arms(mix(mix(118, 64, a), 40, home), mix(mix(112, 152, a), 100, home), mix(mix(118, 64, a), 40, home), mix(mix(112, 152, a), 100, home)); s.p[5] = s.p[11] = mix(0.5 * a, 0.8, home); if (u > 0.9 && u < 1.26) { s.face('wow'); s.freeze(); } else if (u > 1.26 && u < 1.72) { s.look('wow', 1.6); if (s.once('look')) s.toy('boop'); } else s.face(u < 1.8 ? 'wow' : u < 2.5 ? 'sleep' : 'happy');
    if (u > 1.95 && s.once('om')) s.toy('ooh', { vol: 0.8 }); if (u > 2.5 && s.once('up')) s.toy('dive', { semi: 4 });
  },
};
const dizzy = () => lump(Array.from({ length: 5 }, (_, i) => [new THREE.OctahedronGeometry(0.13), i % 2 ? PAPER : '#ffe14a', 0.62 * Math.cos(i * 1.2566), 0, 0.62 * Math.sin(i * 1.2566)]));
/** The ball turns him round like a top. He makes a ballet of it. */
const ballet = {
  id: 'ballet', hit: 0.5, len: 2.1, play(s, u) {
    if (u < 0.5) { const k = ease(seg(u, 0.1, 0.4)); wind(s, k); s.meet(s.on('prop', 0.34, 0.7, 0.2)); s.face('smile'); return; }
    if (s.once('clonk')) { s.snd('bonk'); s.stars(s.on('prop', 0.2, 0.7, 0.3), 0.9); s.toy('whistle', { semi: 3 }); s.jolt(1); } if (u < 0.64) s.ball(s.on('prop', 0.34, 0.7, 0.1));
    const t = seg(u, 0.5, 1.2), up = ease(seg(u, 0.86, 1.14)), ends = ease(seg(u, 1.6, 1.74)), tip = u > 1.6 ? 0.42 * Math.sin((u - 1.6) * 13) * Math.exp((1.6 - u) * 2.6) : 0; s.spin(25.133 * (1 - (1 - t) ** 1.7)); s.p[TWIST] = -0.6 * (1 - t);
    const l = up * (1 - ends); s.arms(mix(92, 98, l), mix(92, 128, l), mix(92, 116, l), mix(92, 188, l)); s.p[HIGH] = 0.3 * l; s.p[TILT] = 0.2 * l; s.foot(0, mix(0.16, 0.8, l), mix(0.08, 0.72, l), 0.05, -0.5 * l); s.foot(1, mix(-0.16, -0.02, l), 0.08 + 0.1 * l, 0.04, 0.7 * l); s.board(tip - 0.1 * l, 1.57);
    if (u > 1.2 && u < 1.6) { s.face('sleep'); if (u > 1.24) s.freeze(); if (s.once('grace')) s.toy('note', { semi: 9 }); return; } if (u > 1.6) { s.put(s.thing('dizzy', dizzy), s.on('prop', 0, 0.55, 0), ease(seg(u, 1.6, 1.7)), 0, u * (s.calm ? 1 : 7)); s.face('oops'); s.eyes(Math.sin(u * 19), Math.cos(u * 19)); if (s.once('round')) s.toy('cuckoo'); } else s.face('wow');
  },
};
/** A frying pan is just flying past his face, to his magnet, when your ball arrives. He is sure it was his racket. */
const skillet = {
  id: 'skillet', hit: 0.62, len: 2, play(s, u) {
    const near = ease(seg(u, 0.02, 0.2)), k = seg(u, 0.48, 0.62) ** 2, up = ease(seg(u, 1, 1.14)), sw = ease(seg(u, 1.06, 1.16)), e = ease(seg(u, 1.68, 1.9)), d = s.side, face = s.on('head', 0, 0.02, 0.62), a = d > 0 ? 0 : Math.PI, ring = u < 0.62 ? 0.16 * Math.sin(u * 46) * near * (1 - k) : 0.16 * Math.sin((u - 0.62) * 75) * (1 - seg(u, 0.62, 0.92)) * (s.calm ? 0 : 1);
    if (u < 1.14) s.put(s.thing('pan'), up > 0 ? s.fly(face, s.next('pan'), up, 0.3) : s.fly(s.fly(out(s, 1, 0.8, 1.1, 0.6), s.at(2, 1.3, 0.6), near), face, k), mix(mix(1.4, 1.9, k), 1, up), -d * (a + ring) * (1 - up), 0, -1.571 * (1 - up));
    if (u < 0.62) { wind(s, ease(seg(u, 0.06, 0.36))); s.face('happy'); s.meet(s.on('head', 0, 0.02, 0.9)); if (u > 0.46 && s.once('coming')) s.toy('dive', { semi: 6, vol: 0.7 }); return; }
    if (s.once('gong')) { s.snd('bonk'); s.toy('note', { semi: -10 }); s.stars(s.on('head', 0, 0.02, 0.95), 0.6); s.shake(0.6); } if (u < 1.2) { stroke(s, sw); s.p[HIGH] = -0.46; s.face('happy'); if (u < 1) s.freeze(); }
    if (u > 1.06 && s.once('air')) s.snd('whoosh'); if (u > 1.14 && s.once('clonk')) { s.snd('bonk', 0.6); if (!s.wear('pan')) s.once('full'); s.jolt(1.2); } if (u > 1.14 && s.did.has('full')) s.put(s.thing('pan'), s.on('prop', 0, 1.3, 0.1), 1 - e);
    if (u > 1.2) { s.arms(mix(98, 40, e), mix(150, 100, e), mix(44, 40, e), mix(74, 100, e)); s.p[5] = s.p[11] = 0.8 * e; if (u < 1.66) { s.look('smile', 1.5); if (s.once('look')) s.toy('yip'); } else s.face('happy'); }
  },
};
/** Two legs of cloth, r: how wide at the top and at the hem, h: how long, c: the colour. The middle of the waist is at 0. */
const cloth = (r, q, h, c) => [[new THREE.CylinderGeometry(r * 1.35, r * 1.5, 0.14, 20).scale(1, 1, 0.78), c, 0, -0.05, 0], ...[-1, 1].map((i) => [new THREE.CylinderGeometry(r, q, h, 18).rotateX(-0.2).rotateZ(0.3 * i), c, i * 0.17, -0.07 - h / 2, 0.05])];
const heart = () => { const h = new THREE.Shape(); h.moveTo(0, -0.1); h.bezierCurveTo(-0.19, 0.03, -0.08, 0.13, 0, 0.045); h.bezierCurveTo(0.08, 0.13, 0.19, 0.03, 0, -0.1); return new THREE.ExtrudeGeometry(h, { depth: 0.05, bevelEnabled: false, curveSegments: 7 }); };
/** His shorts, and the belt with the big buckle he should not have bought. */
const shorts = () => lump([...cloth(0.15, 0.175, 0.3, '#27307f'), [new THREE.CylinderGeometry(0.225, 0.225, 0.07, 22).scale(1, 1, 0.8), '#c98b5a', 0, 0.02, 0], [box(0.19, 0.15, 0.06), '#c9ced8', 0, 0.01, 0.19], [box(0.1, 0.07, 0.07, 0.015), INK, 0, 0.01, 0.195]]);
/** What he has on underneath. */
const pants = () => lump([...cloth(0.17, 0.225, 0.33, '#fffaf0'), ...[[-0.23, -0.25, 0.27, 1.55], [0.23, -0.25, 0.27, 1.55], [0, -0.06, 0.2, 0.75]].map(([x, y, z, k]) => [heart().scale(k, k, 1).rotateX(-0.2).rotateZ(x * 0.8), '#ff4f9a', x, y, z])]);
const glint = () => lump([[new THREE.OctahedronGeometry(0.1).scale(0.4, 1.5, 0.4), '#ffffff'], [new THREE.OctahedronGeometry(0.1).scale(1.5, 0.4, 0.4), '#ffffff']]);
/** He lifts up his arms, and his belt goes with them. */
const belt = {
  id: 'belt', hit: 0.52, len: 1.78, play(s, u) {
    const pull = ease(seg(u, 0.14, 0.4)), off = seg(u, 0.43, 0.52), back = seg(u, 1.45, 1.62), tuck = 1 - ease(seg(u, 0, 0.1)) + ease(seg(u, 1.64, 1.76)), hip = s.on('body', 0, -0.35 + 0.1 * tuck, 0), top = s.on('prop', 0, 0.2, 0); s.groove = 0;
    s.party(u); s.face('happy'); if (s.once('yes')) s.toy('yip'); s.p[HIGH] = 0.2 * pull * (1 - off) + 0.08 * off;
    s.put(s.thing('shorts', shorts), back > 0 ? s.fly(s.fly(top, s.on('body', 0, 0.12, 0.6), seg(back, 0, 0.55)), hip, seg(back, 0.55, 1)) : s.fly(pull > 0 ? s.on('body', 0, -0.35 + 0.4 * pull, 0) : hip, top, off, 0.1), mix(mix(1 + 0.55 * pull, 1.28 * s.big, off), 1, back) - 0.28 * tuck, Math.PI * (off - ease(back))); if (off > 0 && back < 1) s.put(s.thing('pants', pants), s.on('body', 0, -0.35, 0), 1 - 0.3 * seg(back, 0.6, 0.9)); else if (u < 0.1) early(s, 'pants', pants);
    if (u < 0.36) s.put(s.thing('glint', glint), s.on('body', 0.05, -0.32 + 0.4 * pull, 0.3), 1.6 * hump(seg(u, 0.04, 0.34)), u * 5); if (s.once('gleam')) s.toy('note', { semi: 12 }); if (u > 0.16 && s.once('pull')) s.toy('creak', { semi: 5 }); if (u < 0.52) return;
    if (s.once('clonk')) { s.snd('bonk'); s.stars(s.on('prop', 0, 0.75, 0.2), 0.5); s.knock(1); } if (u < 0.84) { s.freeze(); return; } if (u > 1.44) { if (s.once('home')) s.toy('flap'); return; }
    if (u < 1.02) { s.arms(140, 164, 140, 164); s.eyes(0, 1); s.p[NOD] = -0.9; s.face('smile'); } else { s.arms(102, 168, 102, 168); s.look('oops', 1.45); if (s.once('look')) s.toy('boop'); }
  },
};
/** One jaw, d: 1 the upper, -1 the lower one. */
const jaw = (d) => () => lump([[new THREE.TorusGeometry(0.3, 0.085, 10, 26, Math.PI).rotateX(-Math.PI / 2).scale(1, 1, 1.1).rotateY(Math.PI), '#ff7f9f', 0, 0.12 * d, 0], ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * Math.PI; return [box(0.115, 0.15, 0.09, 0.025).rotateY(Math.PI / 2 - a), '#fffdf5', 0.31 * Math.cos(a), 0.035 * d, 0.34 * Math.sin(a)]; })]);
/** Somebody in the audience has laughed too hard. In a wide window one can see where he sits. */
const teeth = {
  id: 'teeth', hit: 0.46, len: 1.78, play(s, u) {
    const up = ease(seg(u, 0.02, 0.18)), k = seg(u, 0.12, 0.46), back = ease(seg(u, 1.44, 1.76)), e = ease(seg(u, 1.44, 1.66)), clack = u < 0.46 ? Math.abs(Math.sin(u * 30)) : u < 0.62 ? 0 : u < 0.98 ? Math.abs(Math.sin((u - 0.62) * 17.5)) : u < 1.44 ? 0 : Math.abs(Math.sin(u * 34)), bite = ease(seg(u, 0.9, 0.97)), seat = s.fly(s.on('prop', 0, 1.02, 0.12), s.on('head', 0, -0.2, 0.42), bite), size = mix(u < 0.46 ? 1.1 : 1.25, 0.86 * s.big, bite), x = Math.max(edge(s, -1, 0.8), -4.6), owner = s.at(x, 1.2 + crowd(s, x), 0.2);
    s.party(u); if (up < 1) s.arms(mix(40, 150, up), mix(100, 160, up), mix(40, 150, up), mix(100, 160, up)); if (e > 0) s.arms(mix(88, 40, e), mix(122, 100, e), mix(88, 40, e), mix(122, 100, e)); if (u > 0.46 && e === 0) s.arms(mix(150, 88, bite), mix(160, 122, bite), mix(150, 88, bite), mix(160, 122, bite));
    if (back < 1) { const p = back > 0 ? s.fly(seat, owner, back, 0.5) : s.fly(owner, seat, k, 0.35), roll = k < 1 ? 6.283 * k : -6.283 * back; s.put(s.thing('upper', jaw(1)), p, size, roll, 0, -0.42 * clack); if (u > 0.05) s.put(s.thing('lower', jaw(-1)), p, size, roll, 0, 0.42 * clack); }
    s.face('happy'); if (u < 0.46) { if (s.once('yes')) s.toy('yip'); return; } if (s.once('clonk')) { s.snd('bonk'); s.stars(s.on('prop', 0, 0.9, 0.3), 0.7); s.knock(1); s.jolt(1); }
    if (u < 0.6) { s.freeze(); return; } if (u > 0.62 && s.once('clack1')) s.snd('tap'); if (u > 0.8 && s.once('clack2')) s.snd('tap'); if (u > 0.68 && u < 0.98) { s.eyes(0, -1); s.p[NOD] = 0.6; s.face('smile'); } else if (u > 0.98 && u < 1.44) { s.look('oops', 1.55); if (s.once('look')) s.toy('boop'); } if (u > 1.44 && s.once('home')) s.toy('flap'); if (e > 0) s.p[5] = s.p[11] = 0.8 * e;
  },
};
/** The whole kitchen: thing, where it hangs behind him, where it sits on his magnet, size, how it is turned there, and a word for its clonk. */
const KITCHEN = [['bucket', -1.95, 0.72, 0, 0.62, 1.15, 0, 'c0'], ['pan', -1.6, 1.72, 0.12, 1.3, 1.25, 0.12, 'c1'], ['lamp', -2.45, 1.95, 0.5, 1.22, 1.15, -0.5, 'c2'], ['spoon', -1.3, 0.72, -0.5, 1.05, 1.35, 0.7, 'c3']];
/** k: how far behind him (0 there, 1 close by), hit: seconds since the first one clonked onto him, away: 0 to 1, still: nothing moves. */
function kitchen(s, u, x, k, hit, away, still) {
  for (let i = 0; i < 4; i++) {
    const K = KITCHEN[i], t = i * 0.08, q = ease(seg(hit, t - 0.12, t)), far = x + K[1] * (1 - 0.42 * k), seat = s.on('prop', K[3], K[4], 0.05), p = away > 0 ? s.fly(seat, out(s, -1, 0.9, 0.6 + i * 0.6, 0.6), ease(seg(away, t, 0.72 + t)), 0.35) : s.fly(s.at(far, K[2] + crowd(s, far) + (still ? 0 : 0.09 * Math.sin(u * 17 + i * 2)), -0.25), seat, q, 0.25);
    s.put(s.thing(K[0]), p, K[5], mix(still ? 0.2 : 0.2 + 0.25 * Math.sin(u * 13 + i), K[6], q) - 6 * away); if (hit > t && s.once(K[7])) { s.snd('bonk', 0.5 + 0.12 * i); s.jolt(1.5); if (i % 3 === 0) s.stars(seat, 0.4); }
  }
}
/** Grandmother's footsteps, with a bucket, a pan, a lamp and a spoon. As long as he looks they do not stir. */
const statues = {
  id: 'statues', len: 3.65, cut: true, play(s, u) {
    const x = -3.4 * (1 - ease(seg(u, 0, 0.66))) + 0.18 * hump(seg(u, 0.6, 0.86)), first = seg(u, 0.8, 0.92) * (1 - seg(u, 1.22, 1.34)), again = seg(u, 1.74, 1.8) * (1 - seg(u, 2.02, 2.14)), look = Math.max(first, again), still = (u > 0.84 && u < 1.3) || (u > 1.76 && u < 2.1), near = 0.45 * ease(seg(u, 1.36, 1.7)) + 0.4 * ease(seg(u, 2.14, 2.3)), hit = u - 2.36, squash = u > 2.36 && u < 3.2 ? 0.24 * Math.min(1, spring(u, 2.4, 0.2, 0.2)) : 0, shoo = seg(u, 3.2, 3.62);
    s.go(x, 0); s.flat(squash * (1 - seg(u, 3.12, 3.2))); if (shoo < 1) kitchen(s, u, x, near, hit, shoo, still); if (u < 0.7) { s.run(7); s.turn(0.9 * (1 - seg(u, 0.5, 0.7))); s.p[PITCH] = 0.2; s.p[YAW] = u > 0.2 && u < 0.45 ? -0.9 : 0; s.face('oops'); if (s.once('rattle')) s.toy('rumble', { vol: 0.6 }); return; }
    if (s.once('stops')) { s.toy('flap'); s.dust(s.at(x), 10); } s.p[YAW] = -0.8 * look; s.p[TWIST] = -0.4 * look; s.eyes(-look, 0);
    if (u < 2.36) { s.face(look > 0.4 ? 'oops' : 'happy'); if (still && u > 0.95) s.freeze(); if (u > 1.3 && s.once('phew')) s.toy('aah', { secs: 0.35 }); if (u > 1.4 && s.once('tiptoe')) s.toy('plip', { semi: -3 }); if (u > 1.55 && s.once('tiptoe2')) s.toy('plip'); return; }
    if (u < 2.68) { s.face('wow'); return; } if (u < 3.2) { if (u < 2.88) s.freeze(); s.look('oops', 1.5); if (s.once('look')) s.toy('boop'); return; }
    const w = Math.sin(shoo * 25); s.arms(mix(150 - 40 * w, 40, seg(u, 3.4, 3.62)), mix(120, 100, seg(u, 3.4, 3.62)), mix(110 + 40 * w, 40, seg(u, 3.4, 3.62)), mix(120, 100, seg(u, 3.4, 3.62))); s.face('oops'); s.eyes(-1, 0); if (s.once('shoo')) s.toy('grumble', { semi: 7 });
  },
};
/** No time for games before a rematch: he looks to the wrong side. */
const statues2 = {
  id: 'statues2', len: 1.38, cut: true, play(s, u) {
    const look = seg(u, 0.26, 0.34) * (1 - seg(u, 0.52, 0.6)), hit = u - 0.66, shoo = seg(u, 1.08, 1.36), still = u > 0.3 && u < 0.56; if (shoo < 1) kitchen(s, u, Math.min(0, edge(s, -1, -0.8)) * (1 - ease(seg(u, 0, 0.26))), 0.5 * ease(seg(u, 0, 0.24)) + 0.4 * ease(seg(u, 0.56, 0.64)), hit, shoo, still); s.p[YAW] = -0.8 * look; s.eyes(-look, 0); s.flat(u > 0.66 && u < 1.08 ? 0.24 * Math.min(1, spring(u, 0.7, 0.16, 0.2)) : 0);
    if (u < 0.66) { s.face(look > 0.4 ? 'oops' : 'happy'); if (still && u > 0.36) s.freeze(); if (s.once('tiptoe')) s.toy('plip'); } else if (u < 1.08) { s.look('oops', 1.4); if (u > 0.94) s.freeze(); } else { s.face('oops'); if (s.once('shoo')) s.toy('flap'); }
  },
};
/** A spoon that will not come off: hand, other hand, shoe, nose, and then hand again. The rackets have given up long ago. */
const stuck = {
  id: 'stuck', len: 5.2, stay: true, play(s, u) {
    const t = u % 5.2, n = Math.floor(u / 5.2), loud = n < 2, first = n ? 1 : ease(seg(u, 0, 0.25)), m = s.calm ? 0.35 : 1, w = Math.sin(u * 34) * m; s.groove = 0; s.p[HIGH] = -0.06;
    for (const i of BOTH) { const d = i ? -1 : 1; s.put(s.racket(i), s.fly(s.on(i ? 'far' : 'hand', 0, 0, 0), s.on('prop', d * 0.32, 0.84, 0.02), first, 0.2), 1, d * mix(1.6, 0.62, first)); }
    const spoon = s.thing('spoon'), hand = s.on('hand', 0, 0.12, 0.06), far = s.on('far', 0, 0.12, 0.06), shoe = s.at(0.28, 0.28, 0.34);
    if (t < 1.1) { const k = t > 0.35 && t < 0.95 ? 1 : 0, g = ease(seg(t, 0.95, 1.1)); s.arms(mix(58, 50, g) + 16 * w * k, mix(150, 236, g) + 34 * w * k, mix(30, 50, g), mix(84, 236, g)); s.p[5] = s.p[11] = 0.5 * g; s.put(spoon, hand, 1.45, 0.3 + 0.5 * w * k); s.p[YAW] = 0.45; s.p[TILT] = 0.15 * w * k; s.eyes(1, 0.3); s.face(k ? 'oops' : 'wow'); if (loud && k && s.once('shake1' + n)) s.toy('flap'); return; }
    if (t < 2.2) { const k = t > 1.5 && t < 2.05 ? 1 : 0, g = 1 - ease(seg(t, 1.2, 1.34)), q = seg(t, 1.1, 1.2); s.arms(mix(30, 50, g), mix(84, 236, g), mix(58, 50, g) + 16 * w * k, mix(150, 236, g) + 34 * w * k); s.p[5] = s.p[11] = 0.5 * g; s.put(spoon, q < 1 ? s.fly(hand, far, ease(q), 0.12) : far, 1.45, mix(0.3, -0.3, q) + 0.5 * w * k); s.p[YAW] = mix(0.45, -0.45, ease(q)); s.p[TILT] = 0.15 * w * k; s.eyes(-1, 0.3); s.face(t < 1.5 ? 'happy' : 'oops'); if (loud && q === 1 && s.once('over1' + n)) s.toy('plip'); if (loud && k && s.once('shake2' + n)) s.toy('flap'); return; }
    if (t < 3.4) { // now the foot
      const k = t > 2.55 ? 1 : 0, l = ease(seg(t, 2.2, 2.35)) * (1 - ease(seg(t, 3.24, 3.4))), fx = mix(0.16, 0.78 + 0.1 * w * k, l), fy = mix(0.08, 0.5 + 0.16 * w * k, l), q = seg(t, 2.2, 2.38), foot = s.at(fx + 0.12, fy + 0.2, 0.34); s.foot(0, fx, fy, 0.12, -0.4 * l); s.board(-0.16 * l, 1.57); s.arms(96 + 8 * w * k, 92, 104 - 8 * w * k, 100); s.put(spoon, q < 1 ? s.fly(far, foot, q, 0.45) : foot, 1.45, mix(-0.3, 0.5, q) - (s.calm ? 0 : 6.283 * q) + 0.4 * w * k); s.p[YAW] = 0.4 * l; s.p[NOD] = -0.3 * l; s.eyes(1, 1); s.face(k ? 'oops' : 'happy'); if (loud && q === 1 && s.once('over2' + n)) s.toy('plip', { semi: 3 }); if (loud && k && s.once('shake3' + n)) s.toy('flap'); return;
    }
    const d = hump(seg(t, 3.4, 3.72)), nose = s.on('head', 0, -0.52, 0.5), up = seg(t, 3.5, 3.58), off = seg(t, 4.84, 4.94), take = ease(seg(t, 4.62, 4.8)) * (1 - ease(seg(t, 4.94, 5.16))); s.over(0.95 * d); s.arms(mix(34, 56, take) + 40 * d, mix(50, 238, take) + 40 * d, 30, 84); s.p[2] = 0.4 * take; s.p[5] = 0.5 * take; if (loud && up === 1 && s.once('over3' + n)) s.toy('plip', { semi: 6 });
    s.put(spoon, off > 0 ? s.fly(nose, hand, off) : up < 1 ? s.fly(shoe, nose, up) : nose, mix(mix(1.45, 1.12 * s.big, up), 1.45, off), mix(mix(0.5, 0.06, up), 0.3, off)); s.face('oops'); if (t > 3.72 && t < 4.02) { s.eyes(0, 0.6); s.freeze(); } else if (t > 4.02 && t < 4.6) { s.look('oops', 1.6); if (loud && s.once('look' + n)) s.toy('boop'); }
  },
};
const lid = () => lump([[new THREE.SphereGeometry(0.62, 30, 7, 0, 6.2832, 0, 0.95).translate(0, -0.36, 0), '#c9ced8'], [tor(0.5, 0.045, 34).rotateX(Math.PI / 2), '#eef2f7'], [ball(0.1, 14, 10), INK, 0, 0.33, 0]]), fell = [];
/** When it rings on the floor: faster and faster. */
const RINGS = [0.62, 1.02, 1.36, 1.62, 1.82, 1.97, 2.08, 2.16, 2.22].map((u, i) => [u, `ring${i}`]);
/** Even his things leave him. One of them comes back. */
const leftovers = {
  id: 'leftovers', len: 3.4, stay: true, play(s, u) {
    if (s.once('empty')) { fell.length = 0; } const sat = ease(seg(u, 0.28, 0.42)), t = u < 3.4 ? -1 : (u - 3.4) % 4.4, n = Math.floor((u - 3.4) / 4.4), loud = n < 2; s.sit(0.8 * sat); s.foot(0, 0.24, 0.08 + 0.7 * sat, 0.04 + 0.56 * sat, -1.25 * sat); s.foot(1, -0.24, 0.08 + 0.7 * sat, 0.04 + 0.56 * sat, -1.25 * sat); s.groove = 0; s.arms(mix(40, 56, sat), mix(100, 52, sat), mix(40, 56, sat), mix(100, 52, sat)); s.p[5] = s.p[11] = 0.8;
    for (const i of BOTH) { const d = i ? -1 : 1, q = ease(seg(u, 0.02, 0.36)); s.put(s.racket(i), s.fly(s.on(i ? 'far' : 'hand', 0, 0, 0), s.at(d * 1.25, 0.07, 0.6 + 0.3 * i), q, 0.15), 1, 0, 0.7 * d, -1.5708 * q); }
    if (u > 0.42 && s.once('bump')) { s.jolt(2); s.dust(s.at(), 14); s.toy('thump'); s.shake(0.5); for (let k = s.rival.drop(); k; k = s.rival.drop()) { const w = `${k}${fell.length}`; s.thing(w, () => s.rival.make(k)); fell.push(w); } if (fell.length) s.snd('smash', 0.6); }
    for (let i = 0; i < fell.length; i++) { const a = 0.6 + i * 2.4, q = seg(u, 0.44 + i * 0.025, 0.8 + i * 0.025), r = 1 + 0.16 * (i % 3), x = r * Math.sin(a); s.put(s.thing(fell[i]), s.fly(s.on('prop', 0.3 * Math.sin(a), 0.9, 0), s.at(x, 0.16 + 0.22 * hump(seg(u, 0.8 + i * 0.025, 1.02 + i * 0.025)), 0.2 - 0.55 * Math.cos(a)), q, 0.2), 1, 5 * q * (i % 2 ? 1 : -1) + 1.4); }
    const spin = seg(u, 0.5, 2.3), lies = u > 2.3, seat = s.on('prop', 0, 0.94, 0.05), spot = s.at(0.34, 0.12, 1.3), tip = 0.95 * (1 - spin) ** 0.8, jump = u < 3.4 ? seg(u, 3.12, 3.26) : seg(t, 2.72, 2.86), take = t < 0 ? 0 : ease(seg(t, 0.5, 0.72)) * (1 - ease(seg(t, 1.4, 1.6))), away = t < 0 ? 0 : ease(seg(t, 0.8, 1.24)); // the last one, like a coin
    if (u < 0.36) early(s, 'lid', lid); else if (u < 3.4) { const a = (s.calm ? 6 : 34 + 48 * spin * spin) * spin; s.put(s.thing('lid', lid), jump > 0 ? s.fly(spot, seat, jump, 0.4) : u < 0.62 ? s.fly(s.at(0.2, 5.6, 0), spot, seg(u, 0.36, 0.62)) : spot, 1, tip * Math.sin(a) + 6.283 * jump, 0, tip * Math.cos(a)); }
    else { const shiver = t > 1.9 && t < 2.72 ? 0.06 * Math.sin(u * 60) * seg(t, 1.9, 2.72) : 0; s.put(s.thing('lid', lid), jump > 0 ? s.fly(s.at(0.95, 0.12, 0.75), seat, jump, 0.4) : s.fly(seat, s.at(0.95, 0.12, 0.75), away, 0.15), 1, shiver + 6.283 * jump); }
    if (u < 0.42) { s.face('oops'); return; } if (u < 2.3) { s.watch(spot); s.face(u < 0.9 ? 'wow' : 'smile'); for (let i = 0; i < RINGS.length; i++) if (u > RINGS[i][0] && s.once(RINGS[i][1])) { s.toy('note', { semi: i - 8, vol: 0.9 - i * 0.08 }); if (!i) { s.snd('bonk', 0.6); s.stars(spot, 0.4); } } return; }
    if (u < 3.4) { if (u < 2.62) { s.watch(spot); s.freeze(); } else if (u < 3.12) { s.look('oops', 1.5); if (s.once('look')) s.toy('boop'); } else { s.face(jump < 1 ? 'oops' : 'wow'); if (jump === 1 && s.once('back')) { s.snd('bonk'); s.jolt(2); s.stars(seat, 0.8); } } return; }
    { const lean = ease(seg(t, 0.28, 0.46)) * (1 - ease(seg(t, 1.6, 1.8))); s.arms(mix(mix(56, 140, take), 70, away * take), mix(mix(52, 190, Math.min(1, take * 1.7)), 60, away * take), 56, mix(52, 86, lean)); } s.face(t < 0.5 ? 'oops' : t < 1.9 ? 'happy' : 'oops'); if (t > 0.6 && t < 1.4) s.watch(s.at(0.95, 0.3, 0.75)); if (t > 1.9 && t < 2.72) { s.eyes(1, 1); if (loud && s.once('shiver' + n)) s.toy('creak'); } if (jump === 1) { if (loud && s.once('back' + n)) { s.snd('bonk'); s.jolt(2); s.stars(seat, 0.7); } if (t < 3.2) { s.face('wow'); if (t > 2.92) s.freeze(); } else if (t < 3.8) s.look('oops', 1.5); }
  },
};
/** The golden cup, as big as he is. */
const cup = () => lump([[new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, 0.24], [0.42, 0.26], [0.6, 0.52], [0.7, 0.95], [0.8, 1.5]].map((q) => new THREE.Vector2(...q))).getPoints(18), 40), '#ffc91f'], [tor(0.8, 0.055, 40).rotateX(Math.PI / 2), '#ffe14a', 0, 1.5], [new THREE.CylinderGeometry(0.22, 0.32, 0.2, 26), '#e0a512', 0, 0.2], [new THREE.CylinderGeometry(0.5, 0.56, 0.12, 30), '#43364f', 0, 0.06], ...[-1, 1].map((i) => [tor(0.3, 0.065, 26).scale(0.8, 1.1, 1), '#ffc91f', i * 0.86, 1])], 0.03);
const hops = (t, a, b) => (t > a && t < b ? Math.abs(Math.sin((t - a) * 9.5)) : 0);
/** The cup is his! Or he is the cup's. Where is everybody? */
const blindcup = {
  id: 'blindcup', len: 3.3, stay: true, play(s, u) {
    const n = Math.max(0, Math.floor((u - 0.7) / 4.6)), t = u - 4.6 * n, loud = n < 2, k = seg(u, 0.12, 0.5), q = Math.PI, y1 = t < 1.02 ? 0 : t < 1.86 ? q * ease(seg(t, 1.02, 1.2)) : mix(q, q * 1.5, ease(seg(t, 1.86, 2.02))), back = ease(seg(t, 2.6, 2.8)), yaw = n && t < 1.02 ? 0 : mix(y1, 2 * q, back), h = Math.max(hops(t, 1.2, 1.86), hops(t, 2.02, 2.6)), lift = 0.8 * ease(seg(t, 2.84, 3)) * (1 - seg(t, 3.9, 3.98) ** 2);
    away(s); s.groove = 0; s.turn(yaw); s.go(0, 0, s.calm ? 0 : h * 0.16); if (u < 0.5) { const up = ease(seg(u, 0, 0.16)); s.arms(mix(40, 130, up), mix(100, 160, up), mix(40, 130, up), mix(100, 160, up)); s.watch(s.at(-1.8 * (1 - k), 3, 2.6)); s.face('happy'); if (s.once('yes')) s.toy('yip'); }
    s.put(s.thing('cup', cup), k < 1 ? s.fly(out(s, -1, 1.2, 1.4, 0.6), s.on('head', 0, 1.12, 0.1), k, 0.55) : s.on('head', 0, 1.12 + lift, 0.1 - 0.75 * lift), 1.06, q * (1 + 2 * (1 - k)), yaw, 0.62 * lift); if (k < 1) return;
    if (s.once('clonk')) { s.snd('bonk'); s.stars(s.on('head', 0, 0.9, 0.7), 1.2); s.jolt(2); s.shake(0.6); } if (t < 1.02) { s.arms(130, 160, 130, 160); if (u > 0.56) s.freeze(); return; }
    if (h) { const a = 14 * Math.sin(t * 19); s.arms(142 + a, 162, 142 - a, 162); if (loud && t < 1.86 && s.once('there' + n)) s.toy('yip', { semi: -7, vol: 0.6 }); if (loud && t > 2.02 && s.once('here' + n)) s.toy('yip', { semi: -5, vol: 0.6 }); return; }
    if (t < 2.8) { s.arms(100, 90, 100, 90); if (loud && t > 2.66 && s.once('hm' + n)) s.toy('ooh', { semi: 5 }); return; }
    const up = seg(t, 2.8, 2.96) * (1 - seg(t, 3.74, 3.86)); s.arms(mix(60, 128, up), mix(70, 196, up), mix(60, 128, up), mix(70, 196, up)); s.p[5] = s.p[11] = 0.4 * up; s.face(t < 3.4 ? 'wow' : 'happy'); if (lift > 0) s.watch(s.you(0, 1.4)); if (loud && t > 2.96 && s.once('peep' + n)) s.toy('boop'); if (loud && t > 3.98 && s.once('under' + n)) { s.snd('bonk', 0.7); s.jolt(1.6); }
  },
};
export default { trip: [where, heaps, yoga], save: [ballet, skillet], cheer: [belt, teeth], enter: [statues], again: [statues2], wait: [stuck], lose: [leftovers], win: [blindcup] };
