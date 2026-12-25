// Blip is a telly, and in the middle of his best jump he gets stuck. Everything goes on, only he does not.
import { seg, ease, mix, hump, fall, spring, lump, ball, tor, INK, LEAN, TILT, HIGH } from '../gags.js';
import { pong, CORNER, MISS } from '../rivals.js';

/** Down from second a on, and up again just before second end: k in drop(). */
const down = (u, a, end) => seg(u, a, a + 0.14) ** 2 * (1 - ease(seg(u, end - 0.16, end - 0.02)));
/** His rackets fall down on both sides of him. k from 0 to 1, x: how far out, y: from how high. */
const drop = (s, k, x = 0.5, y = 1.9) => { for (let i = 0; i < 2; i++) s.put(s.racket(i), s.at((i ? -1 : 1) * mix(x, 1.02, k), mix(y, 0.07, k), 0.32), 1, i ? -0.5 : 0.5, 0, 1.45 * k); };

/** So it always begins: he winds up, leaps, and there he hangs with a ring going round on his face. */
const leap = (s, u, x = 0, h = 0.66) => {
  const w = ease(seg(u, 0.06, 0.28)); s.go(x * ease(seg(u, 0, 0.32)), 0, h * s.cut(1 - (1 - seg(u, 0.12, 0.34)) ** 2)); s.groove = 0; s.face('happy');
  s.arms(mix(40, 148, w), mix(100, 200, w), mix(40, 78, w), mix(100, 104, w)); s.p[5] = mix(0.8, -0.3, w); s.p[HIGH] = -0.9 * hump(seg(u, 0, 0.24)); s.p[LEAN] = -0.22 * w;
  if (u > 0.12) { s.foot(0, mix(0.24, 0.46, w), mix(0.08, 0.5, w), 0.12 * w, 0.4 * w); s.foot(1, mix(-0.24, -0.4, w), mix(0.08, 0.16, w), -0.16 * w, 0.9 * w); }
  if (s.once('up')) s.toy('dive'); if (u > 0.36) { s.screen('ring', u); if (s.once('stuck')) s.toy('plip'); } if (u > 0.46) s.freeze();
};

/** His body remembers that nobody can hang in the air. His head does not. Your ball flies between the two. */
const gap = {
  id: 'gap', hit: 0.86, len: 2.95, play(s, u) {
    if (u < 0.6) { leap(s, u); s.meet(s.at(0, 1.9, 0)); return; }
    const up = s.at(0.02, 2, 0.02), d = s.cut(seg(u, 0.6, 0.72) ** 2), j = s.calm ? 0 : ease(seg(u, 2.06, 2.22)) * (1 - seg(u, 2.24, 2.36) ** 2); s.groove = 0;
    s.go(0, 0, 0.66 * (1 - d) + 0.52 * j); s.screen(u < 1.3 ? 'ring' : '', u); s.watch(s.at(0, 2.2, 9)); if (u < 0.86) s.meet(s.at(0, 1.9, 0));
    if (u > 0.72 && s.once('down')) { s.toy('thump'); s.dust(s.at(0, 0, -0.3), 8); s.jolt(1.2); }
    if (u < 1.84) { // the rest of him has landed, and thinks it was wonderful
      const k = ease(seg(u, 0.66, 0.8)); s.arms(mix(148, 118, k), mix(200, 140, k), mix(78, 118, k), mix(104, 140, k)); s.p[5] = 0.2; s.neck(up); if (u > 0.86 && s.once('past')) s.snd('whoosh');
      if (u > 0.98) s.freeze(); if (u > 1.32) { s.look('wow', 1.5); if (s.once('oh')) s.toy('ooh'); } return;
    }
    if (u < 2.7) drop(s, down(u, 1.84, 2.7), 0.9, 1.5);
    if (u < 2.22) { const p = s.calm ? 0 : 12 * Math.sin(u * 30); s.arms(50 + p, 215, 50 - p, 215); s.p[5] = s.p[11] = 0.2; s.neck(up); s.face('oops'); if (s.once('where')) s.toy('flap'); return; } // where is it? Up there. He jumps for it
    if (s.once('plop')) { s.toy('pop!'); s.knock(1); } if (u > 2.36 && s.once('feet')) s.jolt(1.4); s.face('happy'); s.watch(null); const k = seg(u, 2.36, 2.56); s.arms(mix(86, 40, k), mix(176, 100, k), mix(86, 40, k), mix(176, 100, k)); s.p[TILT] = 0.5 * (1 - spring(u, 2.42, 0.12));
  },
};

/** Your ball knocks the picture over: his face is upside down. So he stands on his head, and all is well. */
const upside = {
  id: 'upside', hit: 0.8, len: 3, play(s, u) {
    if (u < 0.8) { leap(s, u); s.meet(s.on('head', 0, 0, 0.45)); return; }
    if (s.once('hit')) { s.snd('bonk'); s.stars(s.on('head', 0, 0, 0.5), 1.2); s.shake(0.5); } s.groove = 0;
    if (u < 2.44) s.ball(s.fly(s.mark('from', s.on('head', 0, 0.1, 0.5)), s.at(0, 2.42, 0), seg(u, 0.8, 2.02), 1.5)); else if (s.once('off')) s.toss(-1.4, 2.4, 2.4); // up it goes, and comes down on his feet
    if (u < 1.72) {
      const k = ease(seg(u, 0.8, 0.94)); s.go(0, 0, 0.66 * (1 - s.cut(seg(u, 0.8, 0.92) ** 2))); s.arms(mix(148, 34, k), mix(200, 56, k), mix(78, 34, k), mix(104, 56, k)); s.p[5] = s.p[11] = 0.5 * k; s.screen('upside'); if (u > 0.92 && s.once('down')) { s.toy('thump'); s.jolt(1.2); }
      if (u > 1.02) s.freeze(); if (u > 1.22) { s.look('wow'); if (s.once('oh')) s.toy('ooh'); } return;
    }
    const a = s.cut(ease(seg(u, 1.74, 1.92))), b = s.cut(ease(seg(u, 2.46, 2.64))), on = u > 1.92 && u < 2.46; s.over(Math.PI * (a + b)); s.turn(Math.PI * (a + b)); s.go(0, -1.95 * a + 0.2 * b); s.screen(u < 2.58 ? 'upgrin' : ''); s.face('happy');
    s.arms(mix(34, 100, a), mix(56, 100, a), mix(34, 100, a), mix(56, 100, a)); if (s.once('idea')) s.toy('dive'); if (u > 1.84 && u < 2.5) { s.foot(0, 0.12, 0.02, 0.02, 0); s.foot(1, -0.12, 0.02, 0.02, 0); } if (on && s.once('head')) s.toy('thump'); if (u > 2.02 && s.once('tada')) { s.toy('note', { semi: 7 }); s.jolt(0.5); } if (u > 2.58 && s.once('right')) s.toy('pop!');
  },
};

/** He skips a bit, and is where your ball is. Only much too low. So he is an aquarium now. */
const tank = {
  id: 'tank', hit: 0.8, len: 3, play(s, u) {
    if (u < 0.8) { leap(s, u, -0.7); s.meet(s.at(0.25, 0.95, 0.2)); return; }
    const out = s.cut(spring(u, 2.5, 0.12, 0.3)); s.groove = 0; s.arms(14, 8, 14, 8); s.go(0.25 * (1 - seg(u, 2.6, 2.9)), 0.2);
    if (s.once('in')) { s.av.snap = true; s.snd('bonk'); s.stars(s.at(0.25, 1.25, 0.1)); s.wear('ball'); } if (u < 1.3) s.gone();
    s.dig(1 - Math.min(1.12, out)); if (u < 1.74) { s.face('wow'); if (u > 0.9) s.freeze(); if (u > 1.24) { s.look('wow'); if (s.once('oh')) s.toy('ooh'); } return; }
    if (u < 2.62) s.screen('fish', u + 1.2); else s.face('happy'); if (u > 1.8 && s.once('fish')) s.toy('blub'); if (u > 2.15 && s.once('more')) s.toy('blub', { semi: 4 });
    if (u > 2.5) { if (s.once('cork')) { s.toy('pop!'); s.dust(s.at(0, 0, -0.3), 14); s.wear('sock'); } s.arms(100, 150, 100, 150); }
  },
};

/** He dives like a goalkeeper and gets stuck in the air, exactly where your ball comes. It bounces off him. He hears of it later. */
const keeper = {
  id: 'keeper', hit: 0.6, len: 1.8, play(s, u) {
    const k = s.cut(1 - (1 - seg(u, 0.05, 0.25)) ** 2), f = s.cut(fall(u, 0.98, 0.13)), up = s.cut(ease(seg(u, 1.44, 1.6))); s.groove = 0;
    s.board(1.5 * k * (1 - up), 1.57); s.go(-0.75 * k, 0, 0.95 * k * (1 - f)); s.arms(mix(40, 134, k), mix(100, 164, k), mix(40, 134, k), mix(100, 164, k)); s.foot(0, 0.16, 0.06, 0.02, 0.5); s.foot(1, -0.3, 0.2, -0.2, 0.9); if (u < 0.6) s.meet(s.on('head', 0.1, 0, 0.42));
    if (s.once('jump')) s.toy('dive'); if (u > 0.26 && u < 0.98) { s.screen('ring', u); if (u > 0.34) s.freeze(); } if (u > 0.6 && s.once('off')) { s.snd('bonk'); s.stars(s.on('head', 0.1, 0, 0.5)); }
    if (u > 0.98) { if (u > 1.1 && s.once('floor')) s.thud(s.at(0.3)); s.look(u < 1.16 ? 'wow' : 'happy', 1.7); s.arms(60, 100, 92, 100); if (u > 1.32 && s.once('me')) s.toy('note', { semi: 5 }); if (u > 1.5) s.wish.look = false; }
  },
};

/** A lap of honour! As far as his cable goes. */
const lap = {
  id: 'lap', len: 1.78, play(s, u) {
    const R = 1.32, b = s.cut(seg(u, 0.54, 0.7)), up = s.cut(ease(seg(u, 1.38, 1.52))), on = 1 - up; s.pos(s.at(0.02, 0, -0.3), s.rival.lies || undefined); s.groove = 0; // the plug stays where it is
    if (u < 0.54) { // the cable is over, he is not
      const pull = ease(seg(u, 0.3, 0.38)); s.go(R * seg(u, 0, 0.34)); s.turn(1.25 * ease(seg(u, 0, 0.1))); s.board(0.42 * pull, 1.57); s.run(4.5); s.party(u); s.face('happy'); if (s.once('off')) s.snd('cheer', 0.3); if (pull > 0 && s.once('tight')) s.toy('creak', { semi: 5 }); return;
    }
    if (s.once('back')) { s.toy('boing', { semi: -3 }); s.knock(1); } s.turn(1.25 * on); s.board(1.5 * (1 - (1 - b) ** 2) * on, -1.57); s.go(mix(R, 0.95, b) * on, 0, 0.75 * hump(b)); s.arms(130, 158, 130, 158); if (u < 1.38) { s.foot(0, 0.2, 0.3, 0.42, -0.9); s.foot(1, -0.2, 0.2, 0.5, -0.9); }
    if (b === 1 && s.once('floor')) s.thud(s.at(-0.4, 0, 0.2)); s.face(up ? 'happy' : 'wow'); if (u > 0.78 && u < 1.38) s.freeze(); if (u > 0.94 && u < 1.38) { s.look('wow', 1.8); if (s.once('oh')) s.toy('ooh'); }
  },
};

/** He turns round and round for joy, and his cable turns with him. */
const wrap = {
  id: 'wrap', len: 1.78, play(s, u) {
    const k = ease(seg(u, 0.06, 0.6)), out = seg(u, 1.4, 1.5), coil = s.thing('coil', () => lump([0, 1, 2, 3, 4].map((i) => [tor(0.44 - 0.012 * i, 0.055, 30).rotateX(Math.PI / 2 + 0.12), INK, 0, 0.3 + i * 0.24, 0]), 0)); s.groove = 0;
    if (u < 1.5) s.put(coil, s.at(0, mix(-1.45, 0, k) - 1.45 * out * out, 0), 1, 0, u < 0.6 ? u * 24 : 0); s.spin(u < 0.6 ? k * 4 * Math.PI : 0);
    if (u > 0.44 && u < 1.5) drop(s, down(u, 0.46, 1.5));
    if (u < 0.6) { const p = 1 - seg(u, 0.42, 0.56); s.arms(mix(6, 160, p), mix(4, 170, p), mix(6, 160, p), mix(4, 170, p)); s.face('happy'); if (s.once('yes')) s.toy('giggle'); return; }
    s.arms(6, 4, 6, 4); s.foot(0, 0.12, 0.08, 0.04); s.foot(1, -0.12, 0.08, 0.04); s.face('wow'); if (s.once('caught')) s.toy('creak');
    if (u < 1.34) { if (u > 0.7) s.freeze(); if (u > 0.92) { s.look('wow', 1.9); if (s.once('oh')) s.toy('ooh'); } return; }
    if (s.once('jump')) { s.hop(3); s.toy('boing', { semi: 5 }); } s.arms(100, 150, 100, 150); s.face('happy');
  },
};

/** What there is of him already. n: 1 his shoes, 2 his legs, too, 3 his body, 4 his arms, 5 his head, 6 everything. */
const load = (s, n) => {
  const { av, rival: r } = s; if (n < 6) for (const h of s.held) if (h) s.less(h.o); if (n < 5) s.less(av.head); if (n < 4) for (const a of av.arms) { s.less(a.base.mesh); s.less(a.slv.mesh); s.less(a.hand); } if (n < 3) { s.less(av.torso); s.less(r.cable.mesh); s.less(r.plug); }
  if (n < 2) for (const l of av.legs) { s.less(l.under.mesh); if (l.pant) s.less(l.pant.mesh); }
};
/** His head comes from above at second a, the wrong way round. At second b he turns it. */
const screwed = (s, u, a, b) => {
  const f = 1 - seg(u, a, a + 0.15) ** 2, t = Math.PI * (1 - ease(seg(u, b, b + 0.16))); if (u > a) s.neck(s.fly(s.on('body', 0, 0.27, 0), s.on('body', 0, 2.2, 0), f), t);
  if (u < a) { const p = s.calm ? 0 : 12 * Math.sin(u * 30); s.arms(54 + p, 214, 54 - p, 214); s.p[5] = s.p[11] = 0.15; } else { const k = seg(u, b - 0.12, b) * (1 - seg(u, b + 0.2, b + 0.32)); s.arms(mix(30, 58, k), mix(70, 205, k), mix(30, 58, k), mix(70, 205, k)); }
  if (u > a + 0.15 && s.once('head')) { s.toy('thump'); s.jolt(1.2); } if (u > b && s.once('turned')) s.toy('creak'); s.face('happy');
};
/** Two shoes come walking along. The rest of him takes a little longer. */
const shoes = {
  id: 'shoes', len: 2.6, cut: true, play(s, u) {
    const n = u < 0.98 ? 1 : u < 1.1 ? 2 : u < 1.22 ? 3 : u < 1.68 ? 4 : u < 2.42 ? 5 : 6; load(s, n); s.groove = 0; s.go(-2.5 * (1 - seg(u, 0, 0.7))); s.turn(1.35 * (1 - ease(seg(u, 0.66, 0.78))));
    if (u < 0.7 && s.once(`s${Math.floor(u * 7)}`)) s.snd('tap'); if (u > 0.74 && u < 0.98) s.foot(0, 0.24, 0.08 + 0.09 * Math.abs(Math.sin(u * 26)), 0.06, -0.5); // where is he?
    if (n > 1 && n < 5 && s.once(`n${n}`)) { s.toy('pop!', { semi: n * 3 }); s.jolt(1.2); } if (n === 4 && u > 1.3 && s.once('where')) s.toy('sniff'); if (n === 6 && s.once('all')) s.toy('pop!'); if (n > 3) screwed(s, u, 1.68, 2.08);
  },
};
/** For a rematch he is quicker. His head is not. */
const late = {
  id: 'late', len: 1.3, cut: true, play(s, u) { load(s, u < 0.14 ? 1 : u < 0.34 ? 4 : u < 1.08 ? 5 : 6); s.groove = 0; if (u > 0.14 && s.once('most')) { s.toy('pop!'); s.jolt(1.2); } if (u > 1.08 && s.once('all')) s.toy('pop!'); if (u > 0.14) screwed(s, u, 0.34, 0.76); },
};

/** His rackets go up and down like the two bats on his screen. l and r: how low they are, as in pong(). */
const bats = (s, l, r, k) => { const a = s.side > 0 ? r : l, b = s.side > 0 ? l : r; s.arms(mix(40, 50 - 26 * a, k), mix(70, 108 - 36 * a, k), mix(40, 50 - 26 * b, k), mix(70, 108 - 36 * b, k)); s.p[5] = s.p[11] = 0; };
/** While he waits he plays against himself, on himself. Until the ball falls out. */
const solo = {
  id: 'himself', len: 5.7, stay: true, play(s, u) {
    const P = 5.7, t = u % P, w = Math.floor(u / P), q = pong(t), d = s.side, k = t > MISS ? 1 - ease(seg(t, 4.5, 4.8)) : ease(seg(t, 0, 0.2)); s.groove = 0; bats(s, q.a, q.b, k);
    if (t < MISS) { s.look('happy', 1.5); s.screen('pong', t); if (q.n && s.once(`${w}.${q.n}`)) s.snd('tap'); s.p[TILT] = 0.14 * q.x * d; return; }
    const x = 1.05 * d, a = s.on('head', 0.52 * d, 0.1, 0.2), b = s.at(x, 0.12, 0.5); if (s.once(`${w}out`)) s.toy('pop!'); if (t > 4.1 && s.once(`${w}plip`)) s.toy('plip'); s.face('wow');
    if (t < 5.3) s.put(s.thing('pip', () => lump([[ball(0.12), '#d9fff2', 0, 0, 0]])), t < 4.1 ? s.fly(a, b, seg(t, MISS, 4.1), 0.16) : t < 5 ? s.at(x, 0.12 + 0.32 * hump(seg(t, 4.1, 4.34)), 0.5) : s.fly(b, a, seg(t, 5, 5.3), 0.2));
    if (t < 4.84) { if (t > 3.94) s.watch(s.at(1.7 * d, 0.5, 2.2)); if (t > 4.06) s.freeze(); if (t > 4.4) { s.look('wow', 1.9); if (s.once(`${w}oh`)) s.toy('ooh'); } return; }
    const kick = hump(seg(t, 4.84, 5.16)); s.foot(d > 0 ? 0 : 1, (0.3 + 0.75 * kick) * d, 0.08 + 0.5 * kick, 0.1 + 0.2 * kick, -0.5 * kick); s.p[TILT] = -0.3 * kick * d; if (t > 5 && s.once(`${w}kick`)) s.toy('boing', { semi: 7 }); if (t > 5.3) { s.face('happy'); if (s.once(`${w}in`)) s.toy('pop!'); }
  },
};

/** He has lost? Then he is off. All of him. (Nearly.) */
const off = {
  id: 'switched', len: 2.5, stay: true, play(s, u) {
    const f = s.cut(fall(u, 1.1, 0.22)); s.groove = 0; s.arms(12, 6, 12, 6); s.foot(0, 0.13, 0.08, 0.04); s.foot(1, -0.13, 0.08, 0.04); s.board(1.5 * f, 1.57); s.go(-0.95 * f);
    if (u < 0.35) { s.face('oops'); return; } if (s.once('dark')) s.toy('pop!'); if (u > 0.55 && s.once('dot')) s.toy('plip', { semi: -5 }); if (u > 1.32 && s.once('floor')) { s.thud(s.at(0.5)); s.knock(1); }
    const t = u < 2.5 ? -1 : (u - 2.5) % 3.4, w = Math.floor((u - 2.5) / 3.4); if (t < 0 || t > 1.7) s.screen('off', u < 2.5 ? u - 0.35 : 9); else { s.screen('peek', t); if (w < 3 && s.once(`${w}eye`)) s.toy('plip', { semi: 4 }); } if (u > 1.5) s.freeze();
  },
};

/** He has won, and forgets to cheer: the ball might hit the corner. It might, it might … */
const edge = {
  id: 'edge', len: 3.5, stay: true, play(s, u) {
    const P = 4.7, v = u - 0.5, t = v < 0 ? -1 : v % P, w = Math.floor(v / P), yes = t > CORNER, loud = w < 2, k = Math.max(hump(seg(t, 0.35, 1.3)), ease(seg(t, 1.9, 2.7))), f = seg(u, 0.36, 0.6) ** 2; s.groove = 0;
    if (f) drop(s, f, 0.6, 2);
    if (t < 0 || yes) {
      const a = s.calm ? 0 : 14 * Math.sin(t * 12); s.arms(122 + a, 158, 122 - a, 158); s.look('happy', yes ? 1.6 : 1.3); if (s.once('won')) s.snd('cheer', 0.4);
      if (yes && s.once(`${w}yes`)) { if (loud) { s.snd('fanfare'); s.snd('popper'); } s.hop(2.6); const c = s.on('head', -0.36 * s.side, -0.22, 0.45); s.stars(c, 1.5); s.W.sparks.emit({ at: s.pos(c), n: 26, colors: ['#ffe14a', '#ff5fa2', '#7dff5a', '#37c8f0'], size: 0.42, speed: 5, up: 3.4, life: 1.1, gravity: 5 }); } return;
    }
    s.look('wow', 1.65); s.screen('corner', t); s.arms(mix(24, 40, k), mix(60, 150, k), mix(24, 40, k), mix(60, 150, k)); s.p[5] = s.p[11] = 0.9; s.p[HIGH] = -0.9 * k; if (loud && t > 1 && s.once(`${w}aww`)) s.snd('aww'); if (loud && t > 2.1 && s.once(`${w}hush`)) s.toy('ooh', { semi: 3 }); // twice with all the noise, after that only for the eyes
  },
};
export default { trip: [gap, upside, tank], save: [keeper], cheer: [lap, wrap], enter: [shoes], again: [late], wait: [solo], lose: [off], win: [edge] };
