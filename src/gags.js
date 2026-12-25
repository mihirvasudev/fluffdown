// The gags of the rivals, and the stage they are played on. A gag takes two or three seconds and always has the same five beats:
// SIGN .5 to .9 s | ACCIDENT .1 to .4 | STANDSTILL .35 to .5, nothing on him moves | THE LOOK .5, he looks at you | COVER-UP .8 to 1.4
// It only shows what the referee has already decided. Points, rules and timing never change because of it.
//
// ---- FOR A GAME ----
//   const show = new Show({ av, who, W, audio, me, ball })    his figure, his id ('dozy' …, or '' for a stranger or a person: then everything here does nothing, so a game needs no ifs), the world, the sounds, your figure, the ball
//   show.play('trip', { hit, x, done })   deals the next gag of a pile: shuffled, none twice before all were seen, remembered on this device. Gives the gag, or false when there is none (or his file is not here yet): then do what you did before.
//        hit: the moment (performance.now()) at which YOUR ball, punch or pose arrives. The gag begins by itself so much earlier that the accident falls exactly on it. For a gag without an accident (an entrance) it is the moment at which it must be over. Without hit it begins now, or as soon as the last one is over.
//        x: where he will be standing by then (world), if he still has to run there. done(): called once, however it ends. id: this one and no other.
// The second time in one match sign and cover-up go nearly twice as fast.
// show.copy(pose)       Copycat only: writes the pose of half a second ago, as in a mirror, and gives true
//   show.tick(dt, now)    once per picture, after you have moved the ball and written his place into av.root. true: he belongs to the show, so leave his pose alone and do not call av.update() for him. He goes where av.root is told to be, and comes back there.
//   show.hasBall          true while the show moves the ball, too. Then make no noise for it. Draw its trail after tick().
//   show.stop()           at once on his feet where you want him. show.stop(0.25): softly, within that time
//   show.loaded           a promise: his gags are here. For something that is played right at the start: show.loaded.then(() => { if (!this.gone) show.play('enter', { hit }) }). A game never waits for it
//   show.rival            what he has on: .wear('ball') .worn .rest(pose) .vain (rivals.js)
//   show.dispose()        with the game
//   book                  for a game with piles of its own: the name of its file in src/gags/. Its default export has one entry per rival, { flump: { pile: [a, b] } }, and PILES says what its piles may take
//
// ---- FOR A GAG ----   one file per rival: src/gags/dozy.js, piles as the default export: { trip: [a, b, c], save: [d] }. Known piles and how long their gags may take: PILES.
//   { id, hit, len, play(s, u, dt), calm(s, u, dt) }     hit: the second of the accident. len: the second at which all is over. stay: true, he stays as he is until the game goes on (asleep, lying down). cut: true, he is simply there (entrances)
//   play is called for every picture. u: seconds since he began. It says how he is NOW; whatever it does not say is as usual: on his feet, at his place, looking at you, ready to play, ordinary head.
//   So it is a list of "from … to …", made with seg, ease, mix, fall and spring (below). Only what happens once (a sound, dust, a souvenir) stands behind `if (u > .7 && s.once('bonk'))`.
//   Lengths are in his own metres: he is 2.2 tall, whatever his size in the game. x goes towards the MIDDLE of the picture, y up, z towards you, so he always falls the right way. The arm on the side of the middle comes first.
// The last 0.4 s are his way home. After the accident the ball does what the game says, unless you say something else.
// calm is for people who asked for less movement: poses and cuts. Mostly play will do for them, too: spin, shake, the swelling and high jumps are left out by themselves, and a big fall or a flip becomes a cut if you write s.cut(k) instead of k. No ids and no words in once() that are names of sounds, or that sound is loaded for nothing (vite.config.js).
//
//   place     s.go(x, z, y)     s.turn(a): 0 he faces you, PI we see his back    s.spin(a): the same, but left out when it should be calm
// falling   s.board(a, to): stiff from the ankles, 1.57 lies flat. to: 0 towards you, 1.57 to the middle, 3.14 backwards      s.over(a, to): a bow that goes on, 6.28 is once round, one body further on
//             s.roll(a, to): head over heels about his belly, which stays where it is. Say the height with s.go(x, z, y)
// s.sit(k): 1 sits on the floor    s.dig(k): into the floor, 1 is all the way    s.flat(k): 1 flat, -.2 stretched    s.hop(v): once    s.jolt(v): once, a knock from above    s.hide()
//   still     s.freeze(): nothing on him moves in this picture, only a look may grow
//   face      s.look(face, size): THE LOOK    s.watch(p): looks at a point    s.face('smile' 'wow' 'happy' 'oops' 'sleep')    s.eyes(x, y)    s.screen('ring', u): Blip    s.doze(k, bubble): Dozy
// pose      s.arms(a, b, c, d): upper and lower arm on the middle's side, then the other; 0 hangs, 90 straight out, 180 up    s.move('plane'): any of MOVES in shared/pose.js    s.ready(t)    s.party(t)    s.echo(.5): your pose half a second ago
// s.ear(i, a, long): Dozy's ears, a: how far out from upright, long: how far it is stretched; 0 is the straight one, 1 the bent one, s.on('ear' or 'ear1', 0.02, 0.66) is the tip
//             s.p[NOD] …: single numbers of the pose, + is towards the middle    s.run(n): n steps a second on the spot (when he moves over the floor he walks by himself)    s.foot(0, x, y, z, turn)    s.groove: how much he bobs
//   points    s.at(x, y, z)    s.on('head' 'body' 'hand' 'far' 'prop', x, y, z): on him, from the middle of the part; 'hand' is the one on the middle's side, 'far' the other    s.next('ball'): where the next souvenir will sit    s.you(x, y, z): at your figure
//             s.fly(a, b, k, h): on the way from a to b, h high    s.mark('here', p): where p was the first time    s.X(x), s.Z(z): a place in the world in his metres (the net is s.Z(0))
//             s.edge(1, m): the x at which the picture ends on the middle's side, s.edge(-1, m) on the other, m further out: whatever comes in or goes out starts and ends there, on a phone as in a wide window
//             s.crowd(x): how high something has to be at x to pass over the people beside the tennis court; 0 over the court
//   ball      s.meet(p): there it arrives at `hit`, say it in every picture before    s.ball(p): it is there now    s.toss(x, y, z): once, from then on it flies by itself    s.gone()
//   things    s.thing('slab', () => lump([…])): made once, only there in pictures in which you ask for it; without a function it is a souvenir of that name (THINGS in rivals.js)    s.racket(0 or 1): taken out of his hand for as long as you ask for it, null if he has none    s.put(thing, p, size, roll, turn, tip)    s.wear('sock')
// parts     s.neck(p, turn): where his head hangs    s.less(s.av.torso): that part of him is not there in this picture
//   noise     s.snd('bonk')    s.toy('boing', { semi: -4 })    s.stars(p, n)    s.dust(p, n)    s.thud(p): somebody heavy lands    s.shake(k)    s.knock(k): his thing wobbles
import * as THREE from 'three';
import { outline } from './ink.js';
import { oops, safe } from './oops.js';
import { Rival } from './rivals.js';
import { restPose, setArm, movePose, N } from '../shared/pose.js';

export { lump } from './rivals.js';
export { ball, box, tor, PAPER, INK } from './avatar.js';
/** Single numbers of a pose, for s.p[…]: to the side, forwards, twisted | head: tilted, turned, up | a step to the side, down (-) or up on tiptoe | hands: 0 loose, 1 fist, 2 open. */
export const LEAN = 24, PITCH = 25, TWIST = 26, TILT = 27, YAW = 28, NOD = 29, STEP = 30, HIGH = 31, HAND = 32, FAR = 33;
/** The piles, and what their gags may take: [accident from, to, all in all from, to] in seconds. enter: before the first ball. again: the same before a rematch, there is no time then. */
export const PILES = {
  tennis: { trip: [0.4, 1.2, 1.8, 3], save: [0.3, 1.2, 0.8, 2.1], cheer: [0.2, 1.3, 1.2, 2.6], enter: [0, 3.3, 1.5, 3.7], again: [0, 1.2, 0.7, 1.4], wait: [0, 4, 1, 6], lose: [0, 2, 1.2, 3.5], win: [0, 2, 1.2, 3.5] },
};

// ---------- little helpers for scores ----------
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HALF = Math.PI / 2;
/** How far u is on its way from second a to second b, 0 to 1. */
export const seg = (u, a, b) => cl((u - a) / (b - a));
export const ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
/** Up and down again. */
export const hump = (k) => Math.sin(Math.PI * cl(k));
/** Falls faster and faster from second a on, is down after d seconds, and bounces once. 0 to 1. */
export const fall = (u, a, d) => { const k = (u - a) / d; return k <= 0 ? 0 : k < 1 ? k * k : 1 - 0.07 * hump((k - 1) / 0.55); };
/** Shoots up from second a on, a little too far, and settles. d: seconds until it is there for the first time. */
export const spring = (u, a, d, much = 0.25) => { const t = (u - a) / d; return t <= 0 ? 0 : t < 1 ? Math.sin(t * HALF) : 1 + much * Math.sin((t - 1) * 2.4) * Math.exp(-(t - 1) * 1.1); };

const UP = V(0, 1, 0), RIGHT = V(1, 0, 0), FRONT = V(0, 0, 1), TURNED = [24, 26, 27, 28, 30], BACK = 0.4, IN = 0.18, BOW = 1.35;
/** How high the top of the head is upside down, with what each of them has on it. */
const PERCH = { pardon: 0.3, clonk: 0.62 };
/** The same pose as in a mirror. */
function mirror(p, o) { for (let i = 0; i < 6; i++) { const m = i % 3 ? 1 : -1; for (const k of [0, 12]) { o[k + i] = m * p[k + 6 + i]; o[k + 6 + i] = m * p[k + i]; } } o[25] = p[25]; o[29] = p[29]; o[31] = p[31]; o[32] = p[33]; o[33] = p[32]; o[34] = p[34]; for (const i of TURNED) o[i] = -p[i]; return o; }
/** What a film shows of the moment so many seconds ago. */
function past(F, secs) { if (!F?.n) return null; const t = F.now - secs * 1000; let i = F.i; for (let j = 0; j < F.n - 1 && F.t[i] > t; j++) i = (i + F.t.length - 1) % F.t.length; return F.p[i]; }
/** The second time: faster until the accident, then time for his face, and then faster again. x: seconds since then. */
const HASTE = 1.7, after = (x, again) => (again && x > 0.95 ? 0.95 + (x - 0.95) * HASTE : x);
const ready = (t, p) => { p.fill(0); setArm(p, 0, 40, 100 + 6 * Math.sin(t * 3)); setArm(p, 6, 40, 100 - 6 * Math.sin(t * 3)); for (const o of [12, 15, 18, 21]) p[o + 1] = -1; p[5] = p[11] = 0.8; p[31] = -0.16; return p; };

/** What a gag plays with. Everything it is told holds for one picture. */
class Stage {
  constructor(o) {
    Object.assign(this, o); this.p = restPose(); this.q = restPose(); this.size = 1; this.side = -1; this.u = 0; this.jump = 0; this.loose = null; this.big = 1; this.groove = 0.25; this.steps = 0; this.did = new Set(); this.kit = new Map(); this.marks = new Map(); this.o = V(); this.f = V(0, 0, 1); this.r = V(1, 0, 0); this.wish = {};
    this.pts = Array.from({ length: 48 }, () => ({ k: 0, part: '', x: 0, y: 0, z: 0, a: null, b: null, h: 0, v: V() })); this.puts = Array.from({ length: 16 }, () => ({ o: null, p: null, size: 1, roll: 0, turn: 0, tip: 0 })); this.n = this.m = 0; this.feet = [[0, 0, 0, 0], [0, 0, 0, 0]]; this.on2 = [null, null];
    this.held = this.av.arms.map((a) => { const g = a.hand.children.find((c) => c.isGroup); return g ? { o: g, hand: a.hand, p: g.position.clone(), q: g.quaternion.clone(), s: g.scale.clone(), out: false, seen: false } : null; });
    this.v1 = V(); this.v2 = V(); this.q1 = new THREE.Quaternion(); this.q2 = new THREE.Quaternion(); this.q3 = new THREE.Quaternion(); this.m1 = new THREE.Matrix4(); this.clear(0);
  }
  get calm() { return !!this.W.calm; }
  clear(u) { const w = this.wish; this.u = u; this.n = this.m = 0; w.x = w.y = w.z = w.yaw = w.whirl = w.tilt = w.to = w.dig = w.sit = w.flat = w.run = w.ex = w.ey = 0; w.over = w.still = w.look = w.gone = w.hidden = false; w.watch = w.meet = w.ball = null; w.face = 'smile'; w.big = 2; w.screen = ''; w.st = 0; this.on2[0] = this.on2[1] = null; this.groove = 0.25; this.rival.doze = this.rival.bubble = 0; if (this.rival.wag) this.rival.wag[0].on = this.rival.wag[1].on = false; ready(u, this.p); }
  fresh() { this.did.clear(); this.marks.clear(); }
  /** k from 0 to 1. Without movement for people who asked for less: 0, and then at once 1. */
  cut(k) { return this.calm ? (k > 0 ? 1 : 0) : k; }
  // ---- once ----
  once(k, f) { if (this.did.has(k)) return false; this.did.add(k); f?.(); return true; }
  // ---- where he is ----
  go(x, z = 0, y = 0) { const w = this.wish; w.x = x; w.z = z; w.y = y; }
  turn(a) { this.wish.yaw = a; }
  spin(a) { this.wish.whirl = this.calm ? 0 : a; }
  board(a, to = 0) { const w = this.wish; w.tilt = a; w.to = to; w.over = false; }
  over(a, to = 0) { const w = this.wish; w.tilt = a; w.to = to; w.over = true; }
  /** About his belly: 3.14 upside down, and the belly stays where it is. */
  roll(a, to = 0) { this.over(a, to); this.wish.over = 'belly'; }
  sit(k) { this.wish.sit = k; for (const i of [0, 1]) this.foot(i, (i ? -1 : 1) * 0.23, 0.08 + 0.66 * k, 0.04 + 0.62 * k, -1.25 * k); this.p[HIGH] = -0.1; }
  dig(k) { this.wish.dig = k; }
  flat(k) { this.wish.flat = k; }
  hop(v = 3) { this.jump = this.calm ? Math.min(v, 2) : v; }
  jolt(v = 1.4) { this.av.land = v; }
  hide() { this.wish.hidden = true; }
  freeze() { this.wish.still = true; }
  // ---- face and pose ----
  look(f = 'wow', big = 2) { const w = this.wish; w.look = true; w.face = f; w.big = big; }
  watch(p) { this.wish.watch = p; }
  face(f) { this.wish.face = f; }
  eyes(x, y = 0) { this.wish.ex = x; this.wish.ey = y; }
  screen(n, t = this.u) { this.wish.screen = n; this.wish.st = t; }
  doze(k, b = 0) { this.rival.doze = k; this.rival.bubble = b; if (k > 0.6) this.wish.face = 'sleep'; }
  arms(a, b, c, d) { setArm(this.p, 0, a, b); setArm(this.p, 6, c, d); }
  move(k) { movePose(k, this.p); }
  ready(t = this.u) { ready(t, this.p); }
  party(t = this.u) { const a = 20 * Math.sin(t * 12); this.arms(150 + a, 160, 150 - a, 160); }
  run(n) { this.wish.run = n; }
  foot(i, x, y, z = 0, turn = 0) { const k = this.side > 0 ? i : 1 - i, f = this.feet[k]; f[0] = x * this.side; f[1] = y; f[2] = z; f[3] = turn; this.on2[k] = f; }
  /** Your pose a moment ago, as in a mirror. It is remembered in this page only, and only while he is in it. */
  echo(secs = 0.5) { const p = past(this.film, secs); if (!p) return; if (this.side > 0) this.p.set(p); else mirror(p, this.p); }
  // ---- points ---- They are only notes; the places are worked out when he has moved, so whatever sticks to him never lags behind.
  note(k, x, y, z) { const p = this.pts[this.n = (this.n + 1) % this.pts.length]; p.k = k; p.x = x; p.y = y; p.z = z; return p; }
  at(x = 0, y = 0, z = 0) { return this.note(0, x, y, z); }
  on(part, x = 0, y = 0, z = 0) { const p = this.note(1, x, y, z); p.part = part; return p; }
  you(x = 0, y = 0, z = 0) { return this.note(5, x, y, z); }
  next(thing) { const p = this.note(4, 0, 0, 0); p.part = thing; return p; }
  fly(a, b, k, h = 0) { const p = this.note(2, cl(k), 0, 0); p.a = a; p.b = b; p.h = h; return p; }
  mark(k, p) { let m = this.marks.get(k); if (!m) this.marks.set(k, (m = { k: 3, v: V(), src: p })); return m; }
  X(x) { return (x - this.o.x) * (this.r.x < 0 ? -1 : 1) * this.side / this.size; }
  Z(z) { return (z - this.o.z) * (this.f.z < 0 ? -1 : 1) / this.size; }
  edge(k, m = 0) { const { o, r, W: { cam } } = this, e = cam.matrixWorld.elements, w = k * this.side * Math.tan(cam.fov * Math.PI / 360) * cam.aspect, a = e[0] + w * e[8], b = e[1] + w * e[9], c = e[2] + w * e[10]; return k * m - this.side * (a * (o.x - e[12]) + b * (o.y - e[13]) + c * (o.z - e[14])) / (a * r.x + c * r.z) / this.size; }
  ear(i, a, long = 1) { const w = this.rival.wag?.[i]; if (w) { w.on = true; w.a = a; w.long = long; } }
  crowd(x) { const a = this.X(6.3), b = this.X(-6.3); return 0.5 * Math.max(0, x - Math.max(a, b), Math.min(a, b) - x); }
  /** Where such a point is in the world, now. */
  pos(p, out = this.v1) {
    const S = this.size;
    if (p.k === 0) return out.copy(this.o).addScaledVector(this.r, p.x * this.side * S).addScaledVector(this.f, p.z * S).setY(this.o.y + p.y * S);
    if (p.k === 1) {
      const { av, rival, side } = this, h = p.part; if (h === 'prop' && rival.prop) return rival.prop.localToWorld(out.set(p.x * side, p.y, p.z)); if (rival.ears && (h === 'ear' || h === 'ear1')) return rival.ears[h === 'ear' ? 0 : 1].e.g.localToWorld(out.set(p.x, p.y, p.z)); if (h === 'body') return av.torso.localToWorld(out.set(p.x * side, p.y + 0.35, p.z));
      if (h === 'hand' || h === 'far') return av.arms[(h === 'hand') === (side > 0) ? 0 : 1].hand.localToWorld(out.set(p.x * side, p.y + 0.08, p.z)); return av.head.localToWorld(out.set(p.x * side, p.y + 0.36, p.z));
    }
    if (p.k === 2) { this.pos(p.a, p.v); const b = this.pos(p.b, this.v2), ax = p.v.x, ay = p.v.y, az = p.v.z, k = p.x; return out.set(mix(ax, b.x, k), mix(ay, b.y, k) + 4 * p.h * S * k * (1 - k), mix(az, b.z, k)); }
    if (p.k === 3) return out.copy(p.v);
    if (p.k === 4) return this.rival.hook(p.part, out);
    const r = this.me?.root; if (!r) return out.copy(this.o); r.getWorldPosition(out); const s = r.scale.x; return out.addScaledVector(this.r, p.x * this.side * s).addScaledVector(this.f, p.z * s).setY(out.y + p.y * s);
  }
  // ---- the ball ----
  meet(p) { this.wish.meet = p; }
  ball(p) { this.wish.ball = p; this.loose = null; }
  toss(x, y, z) { this.loose = { x, y, z, n: 0, new: true }; }
  gone() { this.wish.gone = true; this.loose = null; }
  // ---- things ----
  thing(k, make) { let t = this.kit.get(k); if (!t) { const o = make ? make() : this.rival.make(k); let line = false; o.traverse((m) => { line ||= !!m.userData.hull; }); if (!line) outline(o); this.W.scene.add(o); this.kit.set(k, (t = { o, seen: false })); } t.seen = true; return t.o; }
  racket(i = 0) { const h = this.held[this.side > 0 ? i : 1 - i]; if (!h) return null; if (!h.out) { this.W.scene.attach(h.o); h.out = true; h.o.userData.world = h.o.scale.x / this.size; } h.seen = true; return h.o; }
  put(o, p, size = 1, roll = 0, turn = 0, tip = 0) { if (!o) return; const t = this.puts[this.m++ % this.puts.length]; t.o = o; t.p = p; t.size = size; t.roll = roll; t.turn = turn; t.tip = tip; }
  wear(k, c) { return this.rival.wear(k, c); }
  // ---- noise ----
  snd(n, x) { this.audio?.fx?.(n, x); }
  toy(n, o) { this.audio?.toy?.(n, o); }
  stars(p, n = 1) { const v = this.pos(p), W = this.W; W.burst(v, n); W.sparks.emit({ at: v, n: Math.round(6 * n), colors: ['#ffe14a', '#fff'], size: 0.5, speed: 4, up: 2, life: 0.55, shape: 1, gravity: 2 }); }
  dust(p, n = 12) { const v = this.pos(p); v.y = this.o.y + 0.1; this.W.sparks.emit({ at: v, n, colors: ['#fff', '#f6c64f'], size: 0.4, speed: 4, up: 1.6, life: 0.7 }); }
  thud(p = this.at()) { this.dust(p, 16); const v = this.pos(p); this.W.wave(v.x, v.z, 1); this.shake(0.7); this.toy('thump'); }
  shake(k) { if (!this.calm) this.W.shake = Math.max(this.W.shake || 0, k); }
  knock(k) { this.rival.knock(k); }
  // ---- parts of him ---- For one picture, like everything else; afterwards they are back where they belong by themselves.
  /** His head hangs at this point (the lower end of it), wherever the rest of him is. turn: PI, it looks backwards. */
  neck(p, turn = 0) { this.wish.neck = p; this.wish.twist = turn; }
  /** This part of him is not there: s.av.head, s.av.torso, s.rival.prop … */
  less(o) { this.lend(o).less = true; }
  lend(o) { const l = (this.lent ||= new Map()); let t = l.get(o); if (!t) l.set(o, (t = { p: o.position.clone(), less: false, off: false, hung: false })); return t; }
  hang(p) { const h = this.av.head, v = this.pos(p), a = this.wish.twist; this.lend(h).hung = true; h.position.copy(h.parent.worldToLocal(v)); if (a) h.rotation.y = a * this.side; h.updateMatrixWorld(true); this.wish.neck = null; }
  mend(over) { if (over) this.wish.neck = null; if (this.lent) for (const [o, t] of this.lent) { if (over || t.less !== t.off) o.visible = !(t.off = t.less && !over); if (o === this.av.head && (over || !t.hung)) o.position.copy(t.p); t.less = t.hung = false; } }

  // ================ behind the scenes ================
  /** The picture's own directions, on the floor: f towards the camera, r to the right of the screen. They stand still from the accident on. */
  aim(cam) { const f = cam.getWorldPosition(this.f).sub(this.o).setY(0); if (f.lengthSq() < 1e-4) f.set(0, 0, 1); f.normalize(); this.r.set(f.z, 0, -f.x); }
  /** How high the top of his head is, and how flat he can lie with a head like that. */
  tall() { const b = this.av.bd; return b[1] * (1.46 + 0.74 * b[2] * this.av.big); }
  lie() { const b = this.av.bd, R = 0.4 * this.av.big * b[2]; return Math.acos(cl((R - 0.28) / (1.46 + 0.36 * this.av.big * b[2]), 0, 0.6)); }
  /** Feet and turn for this picture, in the world. */
  shape(P, Q) {
    const w = this.wish, { f, r, side, size: S, q1, v1: d } = this, n = w.over ? Math.floor(w.tilt / 6.2832 + 1e-6) : 0, a = w.over ? w.tilt - n * 6.2832 : cl(w.tilt, -this.lie(), this.lie()), ct = Math.cos(w.to), st = Math.sin(w.to) * side; d.set(f.x * ct + r.x * st, 0, f.z * ct + r.z * st); // d: where he falls to
    Q.setFromAxisAngle(this.v2.set(d.z, 0, -d.x), a).multiply(q1.setFromAxisAngle(UP, Math.atan2(f.x, f.z) + side * (w.yaw + w.whirl)));
    const h1 = this.av.bd[1] * (1.46 + 0.74 * this.av.bd[2]); let along = n * h1 * Math.sin(BOW), y = w.y - w.dig * 1.4 * this.av.bd[1] - w.sit * 0.66; const s = Math.sin(a), c = Math.cos(a); // the direction his head points to is d * s + up * c
    if (w.over === 'belly') { along = -1.1 * s; y += 1.1 * (1 - c); } else
    if (w.over && a > BOW) { // from here on he turns about the top of his head, which stays where it touched the floor
      const h = this.tall(), y0 = h1 * Math.cos(BOW) + 0.26; along += h1 * Math.sin(BOW) - h * s; y += mix(mix(y0, PERCH[this.rival.id] || 0, ease(seg(a, BOW, 2.4))), h, ease(seg(a, 4, 6.283))) - h * c;
    } else y += 0.28 * Math.sin(Math.min(HALF, Math.abs(a)));
    return P.copy(this.o).addScaledVector(r, w.x * side * S).addScaledVector(f, w.z * S).addScaledVector(d, along * S).setY(this.o.y + y * S);
  }
  /** He looks at a place, k of the way, even while everything else on him stands still. */
  gaze(to, k) {
    const h = this.av.head, { v1, v2, q1, q2, q3, m1 } = this; h.parent.getWorldQuaternion(q1); h.localToWorld(v2.set(0, 0.36, 0)); const z = v1.copy(to).sub(v2).normalize(), up = v2.copy(UP).applyQuaternion(q1); if (up.y > -0.3) up.y += 0.35;
    const x = this.v3 || (this.v3 = V()), y = this.v4 || (this.v4 = V()); x.crossVectors(up, z); if (x.lengthSq() < 1e-4) return; x.normalize(); y.crossVectors(z, x); q2.setFromRotationMatrix(m1.makeBasis(x, y, z)); q3.copy(q1).invert().multiply(q2); h.quaternion.slerp(q3, k);
  }
  /** Things go to their places, and whatever nobody asked for in this picture goes away. */
  tidy(over = false) {
    this.mend(over);
    for (const m of this.marks.values()) if (m.src) { this.pos(m.src, m.v); m.src = null; }
    if (!over) for (let i = 0; i < Math.min(this.m, this.puts.length); i++) { const t = this.puts[i], o = t.o; this.pos(t.p, o.position); o.quaternion.setFromAxisAngle(UP, Math.atan2(this.f.x, this.f.z) + this.side * t.turn).multiply(this.q1.setFromAxisAngle(FRONT, -this.side * t.roll)).multiply(this.q2.setFromAxisAngle(RIGHT, t.tip)); o.scale.setScalar(t.size * this.size * (o.userData.world || 1)); }
    for (const t of this.kit.values()) { t.o.visible = t.seen && !over; t.seen = false; }
    for (const h of this.held) if (h?.out && (over || !h.seen)) { h.hand.add(h.o); h.o.position.copy(h.p); h.o.quaternion.copy(h.q); h.o.scale.copy(h.s); h.out = false; } else if (h) h.seen = false;
  }
  dispose() { this.tidy(true); for (const { o } of this.kit.values()) { o.removeFromParent(); o.traverse((m) => { if (m.isMesh && !m.userData.hull && !m.userData.shared) m.geometry.dispose(); if (m.userData.own) m.material.dispose(); }); } this.kit.clear(); }
}

// ---------- the piles ----------
const books = new Map();
/** Whose files have come. */
export const here = new Set();
/** His file is fetched when he comes, and only then. It never throws: without the file there are simply no gags. */
export const fetchGags = (id) => { if (!books.has(id)) books.set(id, import(`./gags/${id}.js`).then((m) => { here.add(id); return m.default; }, (e) => { books.delete(id); oops(e); return {}; })); return books.get(id); };
const KEY = 'fd_gags'; let seen;
/** Like a pack of cards: any one that has not been seen yet, and when all have been, all again, but not the last one first. */
export function deal(name, list, rnd = Math.random) {
  if (!seen) { let l; try { l = JSON.parse(localStorage[KEY]); } catch { /* no memory on this device: then it lasts as long as the page */ } seen = l && typeof l === 'object' && !Array.isArray(l) ? l : {}; }
  const was = (Array.isArray(seen[name]) ? seen[name] : []).filter((id) => list.some((g) => g.id === id)); let left = list.filter((g) => !was.includes(g.id)), now = was;
  if (!left.length) { left = list.length > 1 ? list.filter((g) => g.id !== was.at(-1)) : list; now = []; }
  const g = left[Math.min(left.length - 1, Math.floor(rnd() * left.length))]; seen[name] = [...now, g.id]; try { localStorage[KEY] = JSON.stringify(seen); } catch { /* as above */ } return g;
}

export class Show {
  constructor({ av, who = '', W, audio = null, me = null, ball = null, book = '', floor = 0 }) {
    Object.assign(this, { av, who, W, ball, floor, book, cur: null, next: null, out: null, piles: null, hasBall: false, held: false, soft: 0, gone: false, loaded: Promise.resolve() }); this.rival = new Rival(av, who); if (!who) return;
    this.s = new Stage({ av, rival: this.rival, W, audio, me }); if (who === 'copycat' && me) this.s.film = { p: Array.from({ length: 96 }, () => new Float32Array(N)), t: new Float64Array(96), n: 0, i: 0, now: 0, me };
    this.P = V(); this.Q = new THREE.Quaternion(); this.hp = V(); this.hq = new THREE.Quaternion(); this.hl = V(); this.mp = V(NaN); this.mq = new THREE.Quaternion(); this.last = V(); this.bp = V(); this.v = V(); this.q = new THREE.Quaternion(); this.v2 = V(); this.m = new THREE.Matrix4();
    this.loaded = fetchGags(book || who).then((b) => { if (!this.gone) this.piles = (book ? b[who] : b) || {}; });
  }
  get busy() { return !!(this.cur || this.out); }
  /** Which gag is on, or ''. */
  get now() { return this.cur?.g.id || ''; }
  play(pile, { hit, x, done, id } = {}) {
    const l = this.piles?.[pile]; if (!this.who || !l?.length) return false; const T = globalThis.__app?.trial?.gags, i = T && id === undefined ? T.findIndex((k) => l.some((q) => q.id === k)) : -1; if (i >= 0) id = T.splice(i, 1)[0]; const g = id === undefined ? deal(`${this.who}.${this.book && `${this.book}.`}${pile}`, l) : typeof id === 'number' ? l[id] : l.find((q) => q.id === id); if (!g) return false;
    const T2 = (this.times ||= {}); T2[g.id] = (T2[g.id] || 0) + 1; const old = this.next; this.next = { g, hit, x, done, again: T2[g.id] > 1 && !g.stay && !g.cut }; if (old) this.end(old); return g;
  }
  end(c) { const f = c.done; c.done = null; if (f) safe(f); }
  /** His place in the world as the game has it now: it writes av.root in every picture; what it does not write stays as it was. */
  home() {
    const { av, hp, hq, hl } = this, r = av.root; if (!r.position.equals(this.mp)) hl.copy(r.position); hp.copy(hl); hq.setFromAxisAngle(UP, av.yaw); let k = 1; const m = r.parent; if (m) { m.updateWorldMatrix(true, false); hp.applyMatrix4(m.matrixWorld); m.matrixWorld.decompose(this.v, this.q, this.v2); hq.premultiply(this.q); k = this.v2.x; } return k;
  }
  /** Writes a place and a turn of the world into his figure, whatever it hangs on. */
  set(P, Q) { const r = this.av.root, m = r.parent; if (m) { this.m.copy(m.matrixWorld).invert(); r.position.copy(P).applyMatrix4(this.m); m.matrixWorld.decompose(this.v, this.q, this.v2); r.quaternion.copy(this.q.invert()).multiply(Q); } else { r.position.copy(P); r.quaternion.copy(Q); } this.mp.copy(r.position); this.mq.copy(r.quaternion); }
  begin(now) {
    const { av, s } = this, n = this.next, g = n.g, r = av.root, was = this.busy; this.next = null; this.leave(); this.out = null; r.updateWorldMatrix(true, false);
    const c = this.cur = { g, done: n.done, hit: n.hit, again: n.again, rate: 1, from: now, u: 0, u0: 0, k: 0, sv: 0, scale: r.scale.clone(), p0: V(), q0: new THREE.Quaternion(), set: false, old: { groove: av.groove, live: av.live, walk: av.walk, feet: av.feet, twos: av.twos } }; av.twos = false;
    if (was) { c.p0.copy(this.P); c.q0.copy(this.Q); } else r.matrixWorld.decompose(c.p0, c.q0, this.v2); if (n.hit !== undefined) { const left = (n.hit - now) / 1000; const at = g.hit ?? g.len; if (left < 0.03) { c.hit = now; c.u = at; } else { c.rate = cl(at / left, 1, 1.8); c.u = Math.max(0, at - left * c.rate); } } c.u0 = c.u; // told too late: a little faster, so that the accident is still on time
    const k = this.home(); s.size = c.scale.x * k; s.o.set(this.hp.x, this.floor, this.hp.z); c.p0.sub(s.o); s.aim(this.W.cam); this.v.copy(s.o); if (n.x !== undefined) this.v.x = n.x; const sx = this.v.project(this.W.cam).x; s.side = sx > 0.03 ? -1 : sx < -0.03 ? 1 : -s.side; // the middle of the picture is on this side of him
    s.fresh(); s.loose = null; s.big = av.big; av.own = true; if (av.tum) { av.tum = null; av.body.rotation.set(0, 0, 0); av.body.position.y = 0; } this.last.copy(this.hp);
  }
  /** Everything he borrowed goes back, and he is an ordinary figure again. */
  leave() {
    const { av, s, cur: c } = this; if (!c) return; this.cur = null; s.tidy(true); s.loose = null; av.own = false; av.swell = av.eyeY = 0; av.drop = 1; av.root.visible = true; Object.assign(av, { groove: c.old.groove, live: c.old.live, walk: c.old.walk, feet: c.old.feet, twos: c.old.twos }); av.root.scale.copy(c.scale); this.rival.screen(''); av.setFace('smile', 0); this.free(); this.hasBall = false; this.end(c);
  }
  /** Back on his feet where the game wants him, now or within so many seconds. */
  stop(secs = 0) {
    if (!this.who) return; const n = this.next, c = this.cur; this.next = null; if (n) this.end(n); if (!c && !this.out) return; const p = c?.scale || this.out.scale; this.leave(); this.home();
    if (secs > 0) { this.out = { t: 0, secs, scale: p, p: this.P.clone(), q: this.Q.clone() }; this.av.own = true; } else { this.out = null; this.av.own = false; this.set(this.hp, this.hq); this.av.root.rotation.set(0, this.av.yaw, 0); this.mp.set(NaN, 0, 0); this.av.root.updateMatrixWorld(true); }
  }
  tick(dt, now = performance.now()) {
    const { av, s, W } = this; if (!this.who) return false; if (!(dt > 0)) { if (this.busy) { this.home(); this.set(this.P, this.Q); } return this.busy; } if (s.film) this.watch(now);
    const n = this.next; if (n && (n.hit === undefined ? !this.cur || (this.cur.g.stay && this.cur.u >= this.cur.g.len) : (n.hit - now) / 1000 <= (n.g.hit ?? n.g.len) / (n.again ? HASTE : 1))) this.begin(now); const c = this.cur; if (!c) return this.out ? this.homeward(dt) : (this.settle(dt), false);
    const g = c.g, u0 = c.u, at = g.hit ?? g.len, sign = c.again && c.hit === undefined ? g.hit || 0 : 0, e = (now - c.from) / 1000 - sign / HASTE, t = c.hit === undefined ? c.u0 + (e < 0 ? sign + e * HASTE : sign + after(e, c.again)) : now < c.hit ? at - (c.hit - now) / 1000 * c.rate : at + after((now - c.hit) / 1000, c.again), u = Math.max(u0, g.stay ? t : Math.min(t, g.len)); c.u = u; if (u >= g.len) { if (!g.stay) return this.over(dt); this.end(c); }
    const k = this.home(); s.size = c.scale.x * k; if (!c.set) { s.o.set(this.hp.x, this.floor, this.hp.z); s.aim(W.cam); if (g.hit !== undefined && u >= g.hit) c.set = true; } if (c.on) this.set(this.P, this.Q); c.on = true; s.clear(u); s.jump = 0; // the game has just put him on his feet: back to where the last picture had him, or a point on him would be wrong while the gag speaks
    try { (s.calm && g.calm ? g.calm : g.play).call(g, s, u, u - u0); this.act(c, u, dt); } catch (e) { oops(e); this.stop(); return false; }
    return true;
  }
  /** One picture: first his place, then his body, then his look, then whatever sticks to him. */
  act(c, u, dt) {
    const { av, s, W, P, Q } = this, w = s.wish, g = c.g, S = s.size, calm = s.calm, soft = (r) => 1 - Math.exp(-dt * r); av.tum = null;
    if (!w.still || (w.over && w.look)) { // where: from wherever the game had him, and at the end back home. Upside down he is lifted by the look, even while he is quite still
      s.shape(P, Q); const a = (u - c.u0) / IN, b = g.stay ? 0 : 1 - (g.len - u) / BACK; if (a < 1 && !g.cut) { const k = ease(cl(a)); P.addScaledVector(c.p0, 1 - k); this.q.copy(Q); Q.copy(c.q0).slerp(this.q, k); } if (b > 0) { const k = ease(cl(b)); P.lerp(this.hp, k); Q.slerp(this.hq, k); }
    }
    if (!w.still) {
      const v = this.v.copy(P).sub(this.last), on = Math.hypot(v.x, v.z) / dt / S, foot = on > 0.35 && Math.abs(w.tilt) < 0.5 && w.y < 0.05 && !w.dig; this.last.copy(P); s.steps += (w.run ? w.run * Math.PI : foot ? Math.min(on, 6) * 3.4 : 0) * dt; av.walk = w.run || foot ? s.steps : undefined; av.feet = s.on2[0] || s.on2[1] ? s.on2 : null;
      const up = this.v.copy(UP).applyQuaternion(Q).y; av.drop += ((up < -0.25 ? -1 : 1) - av.drop) * soft(12); if (!av.air) c.air = false; if (s.jump) { av.air = 0; av.hop(s.jump); c.air = true; } else if (!c.air) av.air = 0; // a hop of the game's own would shake him in the middle of it
      const p = (s.side > 0) === (av.mode !== 'real') ? s.p : mirror(s.p, s.q); av.setPose(p); av.live = false; av.groove = s.groove; const f = 1 - w.flat * 0.88, q = 1 + w.flat * (w.flat > 0 ? 0.55 : 0.3); av.root.scale.set(c.scale.x * q, c.scale.y * f, c.scale.z * q);
    }
    this.set(P, Q); av.root.visible = !w.hidden; av.look3 = w.look ? 0 : w.ex * s.side; av.eyeY = w.look ? 0 : w.ey; av.face = w.face; av.faceT = 0.3; this.rival.screen(w.screen, w.st);
    // the look: the head grows, a little too far, and settles
    const plain = (1 + (av.fx === 'bighead' ? 1 : av.wear?.bighead || 0)) * (1 - 0.3 * (av.fx === 'tiny' ? 1 : av.wear?.tiny || 0)), big = w.look ? (calm ? plain * 1.45 : Math.max(w.big, plain * 1.3)) : plain; if (calm) s.big = big; else for (let i = 0; i < 4; i++) { c.sv += ((big - s.big) * 430 - c.sv * 23) * dt / 4; s.big = cl(s.big + c.sv * dt / 4, 0.4, 3.4); } av.swell = s.big;
    if (w.still && av.big) { av.head.scale.multiplyScalar(s.big / av.big); av.big = s.big; } else av.update(dt, u * 2);
    if (w.neck) s.hang(w.neck);
    av.paint(); const to = w.look ? 1 : w.watch ? 0.9 : 0; c.k = calm ? to : c.k + (to - c.k) * soft(to ? 22 : 12); if (c.k > 0.01) { if (w.watch && !w.look) s.pos(w.watch, this.v2); else W.cam.getWorldPosition(this.v2); s.gaze(this.v2, c.k); av.head.updateMatrixWorld(true); }
    s.tidy(); this.carry(c, u, dt);
  }
  /** The ball: on its last bit of way it is bent towards him; afterwards it sticks, flies by itself, or belongs to the game again. */
  carry(c, u, dt) {
    const { ball: b, s, bp } = this, w = s.wish, g = c.g, l = s.loose; if (!b) return; this.hasBall = !!(w.ball || l || w.gone); const near = !this.hasBall && w.meet && u <= g.hit ? seg(u, g.hit - 0.45 * c.rate, g.hit) ** 2 : 0;
    if (!this.hasBall && !near) { this.free(); return this.settle(dt); }
    if (near) bp.copy(b.position).lerp(s.pos(w.meet, this.v2), near); else if (w.ball) s.pos(w.ball, bp); else if (l) {
      const S = s.size, low = this.floor + 0.2; if (l.new) { l.new = false; if (!this.held) bp.copy(b.position); } l.y -= 9 * dt; bp.addScaledVector(s.r, l.x * s.side * S * dt).addScaledVector(s.f, l.z * S * dt); bp.y += l.y * S * dt; if (bp.y < low && l.y < 0) { bp.y = low; l.y *= -0.55; l.x *= 0.7; l.z *= 0.7; if (l.n++ < 2) s.snd('bounce'); }
    }
    this.lost = false; if (this.hasBall) { this.lost = !!w.gone || l?.n > 4; b.visible = !this.lost; b.scale.setScalar(Math.cbrt(b.scale.x * b.scale.y * b.scale.z)); } this.held = true; this.soft = 0; b.position.copy(bp); // round again: a game may have stretched it along its path
  }
  /** Let go of, the ball does not jump: it slides over to where the game has it. One that was nowhere to be seen is simply there again. */
  free() { if (this.held) this.soft = this.ball.visible && !this.lost ? 1 : 0; this.held = false; }
  settle(dt) { const b = this.ball; if (!b || !(this.soft > 0)) return; this.soft = Math.max(0, this.soft - dt / 0.2); this.bp.lerp(b.position, 1 - ease(this.soft)); b.position.copy(this.bp); }
  over() { this.home(); this.leave(); this.set(this.hp, this.hq); this.av.root.rotation.set(0, this.av.yaw, 0); this.mp.set(NaN, 0, 0); return false; }
  /** The soft way out, when the game goes on earlier than he thought. */
  homeward(dt) {
    const { av, out: o, P, Q, s } = this; o.t += dt; if (o.t >= o.secs) { this.out = null; av.own = false; av.walk = undefined; this.home(); this.set(this.hp, this.hq); av.root.rotation.set(0, av.yaw, 0); this.mp.set(NaN, 0, 0); return false; }
    this.home(); const k = ease(o.t / o.secs); P.copy(o.p).lerp(this.hp, k); Q.copy(o.q).slerp(this.hq, k); s.steps += dt * 16; av.walk = o.p.distanceTo(this.hp) > 0.4 ? s.steps : undefined; av.root.scale.copy(o.scale); this.set(P, Q); av.setPose(ready(o.t, s.p)); av.update(dt, o.t * 2); this.settle(dt); return true;
  }
  /** Your pose a moment ago, for a game in which he only waits. */
  copy(p, secs = 0.4) { const f = past(this.s?.film, secs); if (f) mirror(f, p); return !!f; }
  /** For Copycat: the last second and a half of your poses. It stays here. */
  watch(now) { const F = this.s.film; F.now = now; F.i = (F.i + 1) % F.t.length; F.t[F.i] = now; F.p[F.i].set(F.me.target); F.n = Math.min(F.t.length, F.n + 1); }
  dispose() { if (this.gone) return; this.gone = true; if (this.who) { this.stop(); this.s.dispose(); } this.rival.dispose(); this.piles = null; }
}
