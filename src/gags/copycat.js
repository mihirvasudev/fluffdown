// Copycat does what you do. Only he does it at his own time, and he thinks nobody notices.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { seg, ease, mix, hump, fall, spring, lump, PAPER, LEAN, PITCH, TWIST, TILT, NOD, HIGH } from '../gags.js';

/** His golden frame as a thing of its own. The one he carries is not there meanwhile. near: it hangs in front of his face, and then it throws no shadow. */
const frame = (s, near = false) => { s.less(s.rival.prop); const f = s.thing('mirror', () => { const m = s.rival.prop.clone(); m.traverse((o) => { o.userData.shared = true; }); return m; }); f.castShadow = !near; return f; };
/** Down with it from second a on, and up again just before the gag is over: for rackets on the floor, k in drop(). */
const down = (u, a, len) => seg(u, a, a + 0.14) ** 2 * (1 - ease(seg(u, len - 0.16, len - 0.02)));
/** Both rackets fall down beside him. k from 0 to 1. */
const drop = (s, k, x = 0.5, y = 1.5, n = 2) => { for (let i = 0; i < n; i++) s.put(s.racket(i), s.at((i ? -1 : 1) * mix(x, 1.02, k), mix(y, 0.07, k), 0.32), 1, i ? -0.5 : 0.5, 0, 1.45 * k); };

/** So it always begins: he plays your stroke, too, long before the ball is there, and it turns him once round himself. */
const swipe = (s, u) => {
  const w = ease(seg(u, 0, 0.15)), h = ease(seg(u, 0.17, 0.27)), o = ease(seg(u, 0.4, 0.5)); s.groove = 0; s.rival.front = true; s.face(u < 0.45 ? 'wow' : 'happy'); s.spin(2 * Math.PI * ease(seg(u, 0.17, 0.42)));
  s.arms(mix(mix(40, 100, w), -34, h), mix(mix(70, 120, w), -66, h), 66, 112); s.p[2] = mix(-0.7 * w, 0.9, h); s.p[5] = mix(-0.9 * w, 0.9, h); s.p[TWIST] = mix(-0.7 * w, 0.6, h) * (1 - o); s.p[HIGH] = -0.7 * w * (1 - h); s.p[LEAN] = -0.3 * w * (1 - h);
  if (u > 0.17 && s.once('stroke')) s.snd('whoosh');
};
/** And that was that, he thinks. */
const proud = (s, k = 1) => { s.groove = 0; s.rival.front = true; s.face('happy'); s.arms(mix(40, 122, k), mix(70, 150, k), mix(40, 122, k), mix(70, 150, k)); s.foot(0, 0.12, 0.08, 0.04); s.foot(1, -0.12, 0.08, 0.04); s.p[NOD] = 0.3 * k; s.p[HIGH] = 0.05; };

/** Your ball comes down on his head and stays there. Nothing has happened. Cats wash themselves when nothing has happened. */
const wash = {
  id: 'wash', hit: 0.86, len: 3, play(s, u) {
    if (u < 0.86) { if (u < 0.46) swipe(s, u); else { proud(s); if (s.once('tada')) s.toy('note', { semi: 7 }); } s.meet(s.next('ball')); return; }
    if (s.once('stick')) { s.snd('bonk'); s.wear('ball'); s.stars(s.on('head', 0, 0.75, 0.2), 1); s.jolt(1.6); } const r = down(u, 0.88, 3); s.gone(); s.put(frame(s), s.at(0, mix(1.75, 0.09, r), mix(0.62, 0.08, r)), 1 + 0.15 * r, 0, 0, 1.55 * r); if (u > 1.02 && s.once('ring')) s.toy('bell', { semi: -4 }); // his frame falls down round his feet
    if (u < 1.86) { proud(s); s.face('wow'); if (u > 1.02) s.freeze(); if (u > 1.36) { s.look('wow'); if (s.once('oh')) s.toy('ooh'); } return; }
    const k = ease(seg(u, 1.86, 2)), off = ease(seg(u, 2.66, 2.8)), on = k * (1 - off), w = 0.5 - 0.5 * Math.cos((u - 1.92) * 17); s.groove = 0; s.sit(on); drop(s, down(u, 1.86, 3), 0.9, 1.5); s.face('sleep'); // his paw goes over his ear
    s.arms(mix(mix(122, mix(74, 146, w), k), 40, off), mix(mix(150, mix(238, 204, w), k), 70, off), mix(mix(122, 16, k), 40, off), mix(mix(150, 30, k), 70, off)); s.p[5] = 0.5; s.p[11] = 0.5; s.p[TILT] = mix(0.1, 0.42, w) * on; s.p[NOD] = -0.35 * w * on; if (u > 1.98 && s.once('lick')) s.toy('purr', { secs: 0.7 });
  },
};

/** He sees it at last and pounces, straight through his own frame. As far as his belly. */
const hoop = {
  id: 'hoop', hit: 0.88, len: 3, play(s, u) {
    if (u < 0.42) { swipe(s, u); s.meet(s.at(0.3, 1.6, 0.5)); return; }
    s.groove = 0; const ring = u < 2.74 ? frame(s) : null, k = s.cut(ease(seg(u, 0.74, 0.9))), out = s.cut(ease(seg(u, 1.94, 2.12))), hang = seg(u, 0.86, 0.96); if (u > 0.7) drop(s, down(u, 0.7, 3), 0.7, 0.8); if (u < 0.88) s.meet(s.at(0.3, 1.6, 0.5));
    if (u < 0.74) { const c = ease(seg(u, 0.42, 0.52)), w = s.calm ? 0 : Math.sin(u * 46); s.put(ring, s.at(mix(0.2, 0.95, c), mix(1.7, 0.82, c), 0), 1, 0, 1.15 * c); s.turn(1.2 * c); s.face('wow'); s.p[HIGH] = -c; s.p[PITCH] = 0.25 * c; s.go(-0.5 * c, 0.06 * w * c); s.p[TILT] = 0.12 * w * c; s.arms(30, 20, 30, 20); s.p[2] = s.p[8] = 0.5; s.p[5] = s.p[11] = 0.9; if (s.once('wiggle')) s.toy('yip'); return; } // cats do this before they jump
    if (u > 0.9 && s.once('stuck')) s.toy('boing', { semi: -5 });
    if (u < 1.94) {
      s.put(ring, s.at(0.45, 0.82, 0), 1, 0, 1.15); s.turn(1.35); s.board(1.46 * k, 1.57); s.go(-0.5, 0, 0.66 * k); s.arms(mix(170, 20, hang), mix(170, 10, hang), mix(170, 20, hang), mix(170, 10, hang)); s.p[2] = s.p[8] = 1.6 * hang; s.p[5] = s.p[11] = 2 * hang; s.foot(0, 0.2, 0.3, 0.5 * hang, 0.4); s.foot(1, -0.12, 0.2, 0.4 * hang, 0.4); s.face('wow');
      if (u > 1.02) s.freeze(); if (u > 1.42) { s.look('wow', 1.8); if (s.once('oh')) s.toy('ooh'); } return;
    }
    s.board(1.46 * (1 - out), 1.57); s.turn(1.35 * (1 - out)); s.go(-0.5 * (1 - out), 0, 0.66 * (1 - out)); if (u > 2.4 && s.once('neck')) s.wear('frame'); if (u > 2.74 && s.once('on')) { s.knock(1); s.toy('plip'); } // his own one is round his neck before the one he dances with is gone
    if (u < 2.74) s.put(ring, s.at(0.45 * (1 - out), mix(0.82, 0.95, out) + 0.05 * hump(seg(u, 2.12, 2.3)) + 0.47 * seg(u, 2.6, 2.74), 0), 1 - 0.28 * seg(u, 2.6, 2.74), 0, 1.15 * (1 - out), 1.4 * out); // up again, and it is a skirt
    const w = ease(seg(u, 2.6, 2.74)); s.spin(2 * Math.PI * ease(seg(u, 2.14, 2.52))); s.arms(mix(136, 40, w), mix(172, 70, w), mix(136, 40, w), mix(172, 70, w)); s.p[HIGH] = 0.1 * (1 - w); s.foot(0, mix(0.04, 0.2, w), 0.08, 0.1); s.foot(1, mix(-0.04, -0.2, w), 0.08, 0); s.face('happy'); if (u > 2.1 && s.once('dance')) s.toy('bell');
  },
};

/** A portrait of a great player. Your ball hits it, and now the picture is upside down. So he turns the frame. */
const crooked = {
  id: 'crooked', hit: 0.8, len: 3, play(s, u) {
    if (u < 0.44) { swipe(s, u); s.meet(s.on('prop', 0.4, 0.3, 0)); return; }
    const a = s.cut(ease(seg(u, 0.8, 1))), b = s.cut(ease(seg(u, 2.6, 2.8))), t = Math.PI * (a + b), up = b > 0 || a < 1; s.groove = 0; s.rival.front = true; s.arms(16, 6, 16, 6); s.p[NOD] = 0.3 * (1 - a); s.foot(0, 0.12, 0.08, 0.04); s.foot(1, -0.12, 0.08, 0.04); s.face('smile'); drop(s, down(u, 0.44, 3), 0.6, 0.9);
    s.over(t, 1.57); s.go(-2.15 * a, 0); if (u < 0.8) { s.meet(s.on('prop', 0.4, 0.3, 0)); if (s.once('pose')) s.toy('note', { semi: 5 }); return; }
    if (s.once('hit')) { s.snd('bonk'); s.toss(-1.5, 6.5, 1.6); s.stars(s.on('prop', 0.4, 0.3, 0.1), 1.1); } if (u > 1 && s.once('clonk')) { s.toy('thump'); s.shake(0.4); }
    if (!up) { const q = ease(seg(u, 1.9, 2.06)) + ease(seg(u, 2.12, 2.28)); s.put(frame(s, true), s.at(0, 0.78 * (0.4 + 0.6 * s.big), 0.68 + 0.4 * (s.big - 1)), 0.4 + 0.6 * s.big, Math.PI / 2 * q); if (u > 1.86) { const h = 1 - seg(u, 2.3, 2.4); s.arms(mix(30, 100, h), mix(90, 160, h), mix(30, 100, h), mix(90, 160, h)); s.p[5] = s.p[11] = 0.7 * h; } if (q > 0 && s.once('turn')) s.toy('creak'); if (q > 1 && s.once('more')) s.toy('creak', { semi: 4 }); if (u > 2.28) { s.face('happy'); if (s.once('there')) s.toy('note', { semi: 5 }); } }
    if (u < 1.84) { if (u > 0.88) s.face('wow'); if (u > 1.04) s.freeze(); if (u > 1.36) { s.look('wow', 1.6); if (s.once('oh')) s.toy('ooh'); } }
  },
};
/** There is no glass in his frame. Your ball thinks there is, and then it is even broken. */
const sliver = (x, y, z, r) => new RoundedBoxGeometry(x, y, z, 1, r); // simple ones: they are made in the very moment of the crack
const CRACK = [0.1, -0.25], RAYS = [[0.12, 0.44], [0.92, 0.6], [1.86, 0.66], [2.72, 0.58], [3.6, 0.52], [4.55, 0.42], [5.5, 0.46]]; // where the ball hits, and how the cracks run from there: round his eyes
const pane = {
  id: 'pane', hit: 0.6, len: 2.1, play(s, u) {
    s.rival.front = true; s.groove = 0; if (u < 0.6) { s.echo(0.3); s.face('smile'); s.meet(s.on('prop', CRACK[0], CRACK[1], 0.1)); return; }
    if (s.once('crack')) { s.toy('bell', { semi: 7 }); s.knock(1); } // your ball is on its way back to you by now, so nobody touches it here
    const b = seg(u, 1.5, 1.72) ** 2, k = ease(seg(u, 1.36, 1.47)) * (1 - ease(seg(u, 1.64, 1.76)));
    if (u < 1.5) s.put(s.thing('star', () => lump(RAYS.flatMap(([a, l], i) => { const x = CRACK[0], y = CRACK[1], c = a + (i % 2 ? 0.5 : -0.5), to = (m) => [x + Math.cos(a) * l * m, y + Math.sin(a) * l * m], [p, q] = to(0.42), [v, w] = to(0.55); return [[sliver(l * 0.84, 0.03, 0.012, 0.004).rotateZ(a), PAPER, p, q, 0], [sliver(0.2, 0.024, 0.012, 0.004).rotateZ(c), PAPER, v + Math.cos(c) * 0.1, w + Math.sin(c) * 0.1, 0]]; }), 0)), s.on('prop', 0, 0, 0.05), s.rival.prop.scale.x);
    else s.put(s.thing('bits', () => lump([[-0.3, 0.3, 0.4], [0.1, 0.46, 1.2], [0.32, 0.2, 0.2], [-0.12, 0.04, 0.9], [0.24, -0.16, 1.9], [-0.28, -0.24, 2.4], [0.04, -0.44, 0.6]].map(([x, y, a]) => [sliver(0.22, 0.13, 0.025, 0.008).rotateZ(a), '#d5f2f7', x, y, 0]), 0.014)), s.at(0, mix(1.75, 0.06, b), mix(0.66, 0.9, b)), 1 + 0.35 * b, 0, 0, 1.5 * b);
    s.arms(mix(50, 84, k), mix(95, -108, k), 50, 95); s.p[2] = 1.3 * k; s.p[5] = mix(0.3, 2.4, k); s.p[11] = 0.3; if (u > 1.34) drop(s, down(u, 1.34, 2.1), 0.8, 1.1, 1);
    if (u < 1.34) { s.face('wow'); if (u > 0.68) s.freeze(); if (u > 0.92) { s.look('wow', 1.5); if (s.once('oh')) s.toy('ooh'); } return; } s.face(u < 1.78 ? 'wow' : 'happy'); if (b > 0 && s.once('tick')) s.toy('plip'); if (b === 1 && s.once('down')) s.toy('bell', { semi: 12 });
  },
};

/** The cup! He holds it up, and it comes down, over his arms. */
const cup = {
  id: 'cup', len: 1.78, play(s, u) {
    const k = ease(seg(u, 0, 0.16)), f = seg(u, 0.52, 0.66) ** 2, w = Math.sin((u - 1.36) * 15) * seg(u, 1.36, 1.42), j = s.calm ? 0 : 0.26 * Math.abs(Math.sin(u * 13)) * (1 - seg(u, 0.42, 0.5)); s.groove = 0; drop(s, down(u, 0, 1.78), 0.6, 1); const e = ease(seg(u, 1.64, 1.77));
    s.put(frame(s), s.at(0, mix(mix(mix(1.75, 2.42, k), 1.02, f) + j, 1.75, e), mix(mix(0.62, 0.1, k), 0.62, e)), 1.08, 0.09 * w * (1 - e), 0, mix(1.02 * k, 1.4, f) * (1 - e)); s.go(0.04 * w, 0, j); s.face('happy'); if (s.once('mine')) s.snd('cheer', 0.4);
    if (u < 0.56) { s.arms(mix(90, 142, k), mix(120, 158, k), mix(90, 142, k), mix(120, 158, k)); return; } if (f === 1 && s.once('stuck')) s.toy('boing', { semi: -4 }); s.arms(12, 62, 12, 62); s.p[5] = s.p[11] = 0.2; s.face('wow'); // now he is a penguin
    if (u < 1.36) { if (u > 0.78) s.freeze(); if (u > 0.94) { s.look('wow', 1.9); if (s.once('oh')) s.toy('ooh'); } return; } s.face('happy'); s.board(0.16 * w * (1 - e), 1.57); s.foot(0, 0.16, 0.08 + 0.16 * Math.max(0, w), 0.06); s.foot(1, -0.16, 0.08 + 0.16 * Math.max(0, -w), 0.06); if (s.once('waddle')) s.toy('flap');
  },
};

/** Hurray! But you are not cheering, so he is a serious portrait again. As far as the frame goes. His legs are not in the picture. */
const legs = {
  id: 'legs', len: 1.78, play(s, u) {
    s.rival.front = true; s.groove = 0; if (u < 0.34) { s.party(u); s.face('happy'); if (s.once('yes')) { s.snd('cheer', 0.6); s.hop(2.6); } return; }
    if (u < 0.72) { s.arms(150, 170, 150, 170); s.face('wow'); if (u > 0.4) s.freeze(); if (u > 0.42) s.look('wow', 1.5); return; }
    const B = s.calm ? 0.26 : 0.15, t = Math.max(0, u - 0.94) / B, n = Math.floor(t), k = u > 0.94 && u < 1.7 ? hump(t - n) : 0; s.arms(16, -24, 16, -24); s.p[5] = s.p[11] = -0.75; s.p[HIGH] = 0.12; s.face('sleep'); drop(s, down(u, 0.72, 1.78), 0.8, 1.5); if (s.once('stiff')) s.toy('plip');
    for (let i = 0; i < 2; i++) { const d = i ? -1 : 1, q = n % 2 === i ? k : 0; s.foot(i, d * (0.1 + 0.95 * q), 0.08 + 0.85 * q, 0.06 + 0.2 * q, 0); } if (k > 0 && s.once(`n${n}`)) s.snd('tap'); // and they are very happy
  },
};

/** An empty golden mirror. He tiptoes up behind it, and is your reflection. Almost. */
const mirrored = {
  id: 'reflection', len: 2.7, cut: true, play(s, u) {
    const w = seg(u, 0, 0.72), there = u > 0.72; s.groove = 0; s.rival.front = true; if (!there) { s.put(frame(s, true), s.at(0, 1.75, 0.62)); s.go(-2.4 * (1 - w)); s.turn(1.1); s.p[HIGH] = 0.12; s.arms(24, 40, 24, 40); s.p[2] = s.p[8] = -0.9; s.p[5] = s.p[11] = -0.5; s.p[PITCH] = 0.25; s.face('smile'); if (u < 0.7 && s.once(`t${Math.floor(u * 7)}`)) s.snd('tap'); return; }
    if (u > 1.28 && u < 2.44) drop(s, down(u, 1.28, 2.44), 0.6, 1.1, 1);
    if (u < 1.3 || u > 2.24) { s.echo(0.25); s.face('smile'); if (s.once('ping')) s.toy('bell'); if (u > 2.24 && s.once('again')) s.toy('whistle', { vol: 0.6 }); return; }
    const k = ease(seg(u, 1.3, 1.4)), a = u < 1.72 && !s.calm ? Math.sin(u * 40) : 0; s.arms(mix(40, 122 + 5 * a, k), mix(70, 200 + 12 * a, k), 14, 8); s.p[TILT] = 0.34 * k; s.face(u < 1.72 ? 'happy' : 'wow'); if (s.once('itch')) s.toy('rustle'); if (u > 1.74) { s.freeze(); if (u > 1.82) { s.look('wow', 1.5); if (s.once('oh')) s.toy('ooh'); } }
  },
};
/** For a rematch: too low. Too high. Just right. */
const lift = {
  id: 'lift', len: 1.25, cut: true, play(s, u) {
    s.groove = 0; s.rival.front = true; if (u > 0.8) { s.echo(0.2); s.face('happy'); if (s.once('fits')) s.toy('note', { semi: 7 }); return; } s.put(frame(s, true), s.at(0, 1.75, 0.62));
    const y = s.calm ? +(u > 0.3 && u < 0.74) : Math.max(0, 1 - Math.abs((u - 0.5) / 0.24) ** 3); s.dig(1 - s.cut(seg(u, 0.24, 0.32))); s.go(0, 0, 1.15 * y); s.face('wow'); if (u > 0.24 && s.once('up')) s.toy('pop!'); if (u > 0.74 && s.once('feet')) { s.toy('thump'); s.jolt(1.3); }
    s.arms(mix(20, 120, y), mix(10, 150, y), mix(20, 120, y), mix(10, 150, y)); s.watch(s.at(0, u < 0.24 ? 2.6 : 0.6, 2)); if (y > 0.2) { s.foot(0, 0.2, 0.08, 0.04, 0.5); s.foot(1, -0.2, 0.08, 0.04, 0.5); }
  },
};

/** He does what you do. Then it takes him too long, and he leans on his frame. */
const lean = {
  id: 'lean', len: 6, stay: true, play(s, u) {
    const t = (u + 1.4) % 6, w = Math.floor((u + 1.4) / 6); s.groove = 0; s.rival.front = true; if (t < 2.6 || t > 5.2) { s.echo(0.5); s.face('smile'); return; } // the first time he loses patience sooner
    const k = ease(seg(t, 2.6, 2.85)), f = s.cut(fall(t, 3.5, 0.16)), up = s.cut(ease(seg(t, 4.75, 4.95))), roll = ease(seg(t, 3.46, 3.9)), back = ease(seg(t, 4.95, 5.2));
    s.put(frame(s), s.at(mix(mix(0, 0.78, k) + 1.05 * roll, 0, back), mix(mix(1.75, 0.8 - 0.18 * roll, k), 1.75, back), mix(mix(0.62, 0, k), 0.62, back)), 1, -1.57 * roll * (1 - back)); drop(s, down(t, 2.6, 5.2), 0.7, 0.9);
    s.board((0.2 * k + 1.28 * f) * (1 - up), 1.57); s.go(-0.62 * f * (1 - up)); s.arms(mix(40, mix(80, 150, f), k), mix(70, mix(150, 170, f), k), 40, -44); s.p[11] = 0.3; if (t < 3.5) { s.foot(0, 0.16, 0.08, 0.02); s.foot(1, mix(-0.24, 0.42, k), 0.08 + 0.06 * k, 0.12, 0.7 * k); s.face('sleep'); return; }
    if (s.once(`${w}slip`)) s.toy('creak', { semi: 5 }); if (t > 3.66 && s.once(`${w}floor`)) { s.thud(s.at(0.6)); } s.face(t < 4.75 ? 'wow' : 'smile'); if (t < 4.75) { if (t > 3.8) s.freeze(); if (t > 4.2) { s.look('wow', 1.8); if (s.once(`${w}oh`)) s.toy('ooh'); } }
  },
};

/** You cheer, so he cheers. Then he remembers who has lost, and he is not speaking to you any more. */
const sulk = {
  id: 'sulk', len: 2.6, stay: true, play(s, u) {
    s.groove = 0; s.rival.front = true; if (u < 0.95) { s.party(u); s.face('happy'); if (s.once('yes')) { s.snd('cheer', 0.4); s.hop(3); } if (u > 0.5 && s.once('more')) s.hop(3); return; }
    if (u < 1.75) { s.arms(150, 170, 150, 170); s.face('wow'); if (u > 1.02) s.freeze(); if (u > 1.25) { s.look('wow', 1.5); if (s.once('oh')) s.toy('ooh'); } return; }
    const k = s.cut(ease(seg(u, 1.95, 2.2))), r = seg(u, 1.75, 1.93) ** 2, t = u < 2.6 ? -1 : (u - 2.6) % 3.6, w = Math.floor((u - 2.6) / 3.6), peep = t > 1.2 && t < 2.4; // the frame lies on the floor now, and cats sit down in everything that is round
    s.put(frame(s), s.at(0, mix(1.75, 0.09, r), mix(0.62, 0, r)), 1 + 0.35 * r, 0, 0, 1.55 * r); drop(s, r, 1.15, 1.7); s.turn(2.75 * k); s.sit(ease(seg(u, 2.05, 2.25))); s.arms(mix(150, 26, r), mix(170, -60, r), mix(150, 26, r), mix(170, -60, r)); s.p[5] = s.p[11] = 0.9 * r;
    s.face(peep ? 'oops' : 'sleep'); s.p[NOD] = peep ? 0.1 : -0.3 * k; if (r === 1 && s.once('ring')) s.toy('bell', { semi: -4 }); if (u > 2.2 && s.once('hm')) s.toy('grumble'); if (peep) { s.watch(s.you(0, 1.6, 0)); if (w < 3 && s.once(`${w}peep`)) s.toy('sniff'); }
  },
};
const REACH = [0, -0.12, 1, 0, 0.08, 1]; // an arm straight out in front of him
const both = {
  id: 'both', len: 3.3, stay: true, play(s, u) {
    s.groove = 0; if (u < 0.6) { s.rival.front = true; s.party(u); s.face('happy'); if (s.once('won')) { s.snd('cheer', 0.4); s.hop(3); } return; }
    const T = 1.35, n = Math.floor((u - 0.6) / T), t = u - 0.6 - n * T, m = n % 3, d = m ? 1 : -1, k = s.cut(ease(seg(t, 0, 0.3))), c = m === 2 ? 1 - k : m ? 1 : k, h = ease(seg(t, 0.4, 0.52)) * (1 - seg(t, 1.27, 1.35)), loud = n < 3; // left, right, and then both of them
    s.put(frame(s, m === 2), s.at(0, mix(1.75, 0.82, c), mix(0.62, 0.05, c)), 1, 0, 1.12 * c); drop(s, s.cut(seg(u, 0.6, 0.74) ** 2), 0.8, 1.7); if (loud && s.once(`run${n}`)) s.toy('flap');
    if (m === 2) { // he shakes hands with himself, and is very pleased for him
      const w = seg(t, 0.4, 0.5) * Math.sin((t - 0.4) * (s.calm ? 9 : 21)); s.go(0.78 * (1 - k)); s.arms(38, -98, 38, -98); s.p[2] = s.p[8] = 0.45; s.p[5] = s.p[11] = 0.75; s.p[4] = s.p[10] = 0.25 + 0.75 * w; s.p[NOD] = 0.14 * w; s.face('happy'); if (t > 0.4 && loud && s.once('me')) s.toy('note', { semi: 7 }); return;
    }
    const a = m ? mix(-0.78, 0.78, k) : -0.78 * k, f = ease(seg(t, 0.28, 0.42)); s.go(a, m ? -0.6 * hump(k) : 0); s.turn(m ? mix(1.3, -1.2, f) : 1.2 * k); if (t < 0.3) s.run(5);
    s.arms(8, 4, 8, 4); for (let j = 0; j < 6; j++) s.p[(m ? 0 : 6) + j] = mix(s.p[(m ? 0 : 6) + j], REACH[j], h); s.p[LEAN] = 0.14 * h; s.face(t < 0.84 ? 'happy' : 'wow'); if (t > 0.56) s.freeze(); if (t > 0.84) { s.look('wow', m ? 1.25 : 1.5); if (loud && s.once(`oh${n}`)) s.toy('ooh', { semi: m * 2 }); }
  },
};
export default { trip: [wash, hoop, crooked], save: [pane], cheer: [cup, legs], enter: [mirrored], again: [lift], wait: [lean], lose: [sulk], win: [both] };
