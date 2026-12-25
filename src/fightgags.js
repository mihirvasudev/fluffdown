// Super fight, the silly half: how each rival leaves himself open, what becomes of him then, how flat somebody can be, and how a round ends.
// The referee (shared/bout.js) has decided everything before any of this begins. Here are only poses, faces and timing. Everything can be understood without a sound and without a word.
//
// A gag is a function (q, t, d, f, G): q is the body for this moment (see `still`), t the seconds since it began, d how long the referee says it lasts, f the Fighter it happens to, G the game.
// Every accident has the same five beats: one sees it coming, it happens, nobody moves, THE LOOK at you, and then nothing has happened at all.
import { movePose } from '../shared/pose.js';
import { drawFace } from './face.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); }, seg = (t, a, b) => cl((t - a) / (b - a)), out3 = (k) => 1 - (1 - cl(k)) ** 3, sin = Math.sin, PI = Math.PI, HALF = PI / 2;

// ---------- poses ----------
/** Puts a hand somewhere and works out the elbow. x: away from the body, y: up, z: forward, in half arm lengths from the shoulder. */
export function reach(p, o, [x, y, z]) {
  const s = o ? -1 : 1, d = Math.hypot(x, y, z) || 0.01, f = Math.min(1, 1.97 / d); x *= f; y *= f; z *= f; const l = Math.min(1.97, d), h = Math.sqrt(1 - (l / 2) ** 2), n = [x / l, y / l, z / l]; let q = [0.62, -0.75, -0.25]; const k = q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; q = q.map((v, i) => v - k * n[i]); const m = Math.hypot(...q) || 1;
  p[o] = s * (x / 2 + q[0] / m * h); p[o + 1] = y / 2 + q[1] / m * h; p[o + 2] = z / 2 + q[2] / m * h; p[o + 3] = s * (x / 2 - q[0] / m * h); p[o + 4] = y / 2 - q[1] / m * h; p[o + 5] = z / 2 - q[2] / m * h;
}
/** r, l: hands. t: twist, b: lean sideways, f: lean forward, c: crouch. open: palms. */
export const put = ({ r = [-0.2, 0.1, 0.85], l = [-0.2, 0.15, 0.95], t = 0, b = 0, f = 0, c = -0.12, x = 0, nod = 0, open = 0 }, side = 1, p = new Float32Array(35)) => { reach(p, 0, side > 0 ? r : l); reach(p, 6, side > 0 ? l : r); for (const o of [13, 16, 19, 22]) p[o] = -1; p[24] = b * side; p[25] = f; p[26] = t * side; p[27] = p[28] = 0; p[29] = nod; p[30] = x * side; p[31] = c; p[32] = p[33] = open ? 2 : 1; p[34] = 0; return p; };
export const blend = (a, b, k, o) => { for (let i = 0; i < 32; i++) o[i] = a[i] + (b[i] - a[i]) * k; o[32] = b[32]; o[33] = b[33]; o[34] = 0; return o; };
const HERO = ['muscle', 'pokeR', 'whooshL', 'dabR', 'pokeL'].map((k) => movePose(k)), FLEX = ['robotR', 'robotL'].map((k) => movePose(k)), SKY = movePose('sky'), HIPS = movePose('teapot');
const FLY = put({ r: [1.1, 0.9, 1.1], l: [1.1, 0.9, 1.1], f: 0.25, c: 0, open: 1 }), SPLAT = put({ r: [1.55, 1.05, 0.15], l: [1.55, 1.05, 0.15], c: 0.05, nod: 0.1, open: 1 }), TUCK = put({ r: [-0.3, -0.4, 0.9], l: [-0.3, -0.4, 0.9], c: -0.3, f: 0.25 }), LIMP = put({ r: [0.35, -1.9, 0.1], l: [0.35, -1.9, 0.1], c: 0, open: 1 }), NAP = put({ r: [0.3, -1.9, 0.05], l: [0.3, -1.9, 0.05], c: -0.04, nod: -0.4, open: 1 });
const BOW = put({ r: [-0.5, -0.5, 0.7], l: [1.5, 0.4, -0.5], c: 0, f: 0.25, nod: -0.3, open: 1 }), PLEASE = put({ r: [-0.5, -0.5, 0.7], l: [1.45, -0.15, 0.7], c: 0, nod: 0.1, open: 1 }), CHEEKS = put({ r: [-0.35, 0.75, 0.75], l: [-0.35, 0.75, 0.75], c: -0.1, open: 1 }), YAWN = put({ r: [1, 1.6, 0], l: [1.4, 1.1, 0], c: 0.02, f: -0.2, nod: 0.4, open: 1 }), TUG = put({ r: [0.42, 1.82, 0.62], l: [0.5, 0.95, 0.45], c: -0.1, b: -0.2, nod: 0.05 }), PROP = put({ r: [0.5, -1.2, 1], l: [0.5, -1.2, 1], c: 0, f: -0.2, nod: 0.4, open: 1 });
const LIFT = put({ r: [0.45, 1.85, 0], l: [0.45, 1.85, 0], c: -0.05, open: 1 }), WAVE = [0, 1].map((i) => put({ r: [0.2, 1.93, 0], l: [i ? 1.35 : 0.75, i ? 1.1 : 1.6, 0.2], c: 0, nod: 0.1, open: 1 })), SHOW = put({ r: [0.2, 1.93, 0], l: [1, 0, 0], c: 0, nod: 0.1 }); SHOW.set(FLEX[0].subarray(6, 12), 6);
const SWING = put({ r: [0.9, 0.35, 0.95], l: [0.5, 0.4, 0.8], t: 0.35, b: 0.25, c: -0.2 }), WIND = put({ r: [1.6, 0.45, -0.35], l: [-0.2, 0.15, 0.95], t: 0.95, b: 0.4, c: -0.3 }), MAD = [WIND, put({ r: [-0.3, 0.1, 1.95], l: [1.2, 0.8, -0.4], t: -0.7 }), put({ r: [1.4, 1.2, 0], l: [-0.3, 0.1, 1.95], t: 0.7 }), put({ r: [-0.3, 1.75, 0.65], l: [0.6, -1.2, -0.2], c: 0.3 }), FLEX[0], put({ r: [0.2, -0.5, 0.5], l: [1.5, 0.6, -0.2], b: 0.4 })], DIZZY = put({ r: [0.5, -1.7, 0.3], l: [0.5, -1.7, 0.3], f: 0.2, nod: -0.2, open: 1 });

// ---------- a body, and what it can do ----------
/** pitch: + forwards. roll: sideways, spin: round himself. x y z: how far from his place, z towards the other one. w h d: wide, high, deep, 1 is as usual. face: '' leaves it as it is, 'sleep' shuts the eyes. foot: one foot up. toes: both feet wiggle. nap: how big the bubble at his nose is, 0 to 1 (Dozy). eye: how much of the way the face turns to you, 1 is all of it. */
export const still = () => clear({ p: put({}) });
export const clear = (q) => { q.pitch = q.roll = q.spin = q.x = q.y = q.z = q.foot = q.toes = 0; q.nap = 0; q.w = q.h = q.d = 1; q.face = ''; q.sharp = 22; q.ring = false; q.glass = -1; q.eye = 0; return q; };
const MID = 0.95, THICK = 0.24;
/** Stiff as a board, about his feet: forwards, or backwards with a minus. */
const plank = (q, a) => { q.pitch = a; q.y += MID * (Math.cos(a) - 1) + THICK * Math.abs(sin(a)); q.z += MID * sin(a); };
/** The same to one side. So one sees his face all the time. */
const tip = (q, a) => { q.roll = a; q.y += MID * (Math.cos(a) - 1) + THICK * Math.abs(sin(a)); q.x -= MID * sin(a); };
/** From a deep bow on over his own head, until he stands on it. top: how high he is with everything he has on it. */
const over = (q, a, top) => { if (a < HALF) return plank(q, a); q.pitch = a; q.y += -MID - (top - MID) * Math.cos(a) + THICK * sin(a); q.z += top - (top - MID) * sin(a); };
/** Something inside a gag that happens once, at `when`. n: its number, 0 to 30. */
const once = (f, n, t, when = 0) => t >= when && !(f.act.did & (1 << n)) && ((f.act.did |= 1 << n), true);
/** One pose after the other, each with a little hop. Gives the number of the pose, and says when a new one begins. */
const poses = (q, l, t, every, G) => { const i = Math.floor(t / every), u = t / every - i; q.p.set(l[i % l.length]); if (!G.W.calm) q.y += 0.15 * sin(PI * cl(u / 0.45)); q.sharp = 30; return i; };
/** Turns from one side to the other along with the poses. */
const swing = (l, t, every) => { const i = Math.floor(t / every), u = t / every - i; return mix(i ? l[(i - 1) % l.length] : 0, l[i % l.length], ease(u / 0.35)); };
/** THE LOOK: a head twice as big, and eyes wide at you. */
const look = (q, f) => { f.av.effect('bighead', 0.12); q.face = 'wow'; q.eye = 1; };
/** ... and nothing has happened at all: up he jumps, hands on his hips, whistling. from: how he was lying, laid by `lie`. */
const cover = (q, t, f, G, from, lie = plank) => { const u = ease(t / 0.2); lie(q, from * (1 - u)); if (!G.W.calm) q.y += 0.45 * sin(PI * cl(t / 0.24)); q.p.set(HIPS); q.face = t > 0.16 ? 'sleep' : ''; if (t > 0.24) q.p[27] = 0.18 * sin(t * 9); if (once(f, 9, t, 0.22)) G.app.audio.toy('whistle', { vol: 0.8 }); };
/** Bump: he has arrived on the floor. */
const thud = (f, G, p = 1) => { G.thud(f, p); G.app.audio.toy('thump'); };

// ---------- the six flaws ----------
/** Backwards: both feet in the air, and down. */
const slip = (q, t, d, f, G) => {
  if (t < 1.25) { const u = cl(t / 0.34), up = seg(t, 0.8, 0.9); plank(q, -1.5 * u * u + 0.75 * up); if (!G.W.calm) q.y += 0.75 * sin(PI * u); q.p.set(up ? PROP : u < 1 ? FLY : LIMP); q.toes = u < 1 ? 1 : 0; q.face = up ? 'wow' : 'oops'; if (up) look(q, f); if (once(f, 0, t, 0.34)) thud(f, G); } else cover(q, t - 1.25, f, G, -0.75);
};
/** On his nose, from as far as he had already leaned. */
const nose = (from) => (q, t, d, f, G) => { if (t < 1.25) { const u = cl(t / 0.24), up = seg(t, 0.8, 0.9); plank(q, mix(from, 1.52, u * u) - 0.85 * up); q.p.set(up ? PROP : FLY); q.face = up ? 'wow' : 'oops'; if (up) look(q, f); if (once(f, 0, t, 0.24)) thud(f, G); } else cover(q, t - 1.25, f, G, 0.67); };
/** He lifts his giant thing. How high it hangs and how much it leans is what the gags change. */
const lift = (q, t, f, G, lean = 0, sink = 0) => { const b = G.fx.big[f.i], s = 2.6 * out3(t / 0.5); f.holds = f.i + 1; b.visible = true; b.scale.setScalar(Math.max(0.02, s)); b.position.set(f.at.x - lean * 0.9, 2.05 + s * 0.5 - sink, f.at.z); b.rotation.set(0, f.face > 0 ? 0 : PI, lean); if (once(f, 1, t)) G.app.audio.toy('creak', { vol: 0.8 }); };
/** Out of the sky, or out of his own hands, and onto somebody. Only the shoes stick out, they wiggle, and then he jumps out like a spring. by: whose thing it is. */
const EDGE = [0.45, 1.3, 0.9, 1.5, 0.45, 1.3]; // how far each of the six giant things reaches forward, near the floor
export const under = (by) => (q, t, d, f, G) => {
  const b = G.fx.big[by], kind = G.st[by].i, S = 2.7, s = f.act.way ||= f.i || G.shot?.k === 'solo' ? -1 : 1, /* the feet towards the camera */ F = 0.14, U = d - 0.42, edge = EDGE[kind] + 0.32, lie = (k) => { q.pitch = s * 1.5 * k; q.y += (THICK + 0.1 - MID) * k; q.z += (s * MID - s * edge) * k; }; f.holds = by + 1; b.visible = true; b.rotation.set(0, f.i || s > 0 ? 0 : PI, kind === 3 ? PI : 0); q.toes = 1; q.sharp = 40;
  if (t < F) { const u = t / F; q.p.set(LIFT); q.face = 'wow'; q.h = 1 - 0.3 * u; b.scale.setScalar(S); b.position.set(f.at.x, mix(f.act.from || 5.5, S * 0.46, u * u), f.z); return; }
  if (once(f, 0, t)) { const A = G.app.audio; G.W.shake = Math.max(G.W.shake, 2); A.fx('cakeboom'); A.toy('blub', { semi: -5 }); G.thud(f, 1.4); G.W.burst(G.fx.behind(b.position, 1.4), 1.5); G.slowmo(0.5, 0.2); f.wear(G.st[by].i); }
  if (t < U) { const w = 0.22 * sin((t - F) * 26) * Math.exp(-(t - F) * 6); q.p.set(LIMP); lie(1); b.scale.set(S * (1 + w), S * (1 - w), S * (1 + w)); b.position.set(f.at.x, S * 0.46 * (1 - w), f.z); if (once(f, 1, t, 0.75)) G.app.audio.toy('giggle', { vol: 0.5 }); return; }
  const u = seg(t, U, d), k = out3(u * 2.2); q.p.set(u < 0.5 ? SKY : DIZZY); q.face = 'oops'; q.eye = 1; q.toes = 0; lie(1 - k); q.y += G.W.calm ? 0 : 0.8 * sin(PI * cl(u * 1.6)); q.h = 1 + 0.4 * sin(u * 14) * Math.exp(-u * 4); q.w = q.d = 1 / Math.sqrt(q.h); b.scale.setScalar(S * (1 - ease(u * 1.3))); b.position.set(f.at.x + u * 4.5, S * 0.46 + 7 * u * (1 - u * 0.4), f.z); b.rotation.z += u * 5; if (once(f, 2, t, U)) G.app.audio.toy('boing');
};
/** You, half a second ago and the other way round, like a mirror. He copies what you do; nothing of it ever leaves this page. */
class Echo {
  constructor() { this.l = Array.from({ length: 24 }, () => new Float32Array(35)); this.i = 0; this.t = 0; }
  note(p, dt) { this.t += dt; if (this.t < 0.025) return; this.t = 0; this.l[this.i = (this.i + 1) % this.l.length].set(p); }
  read(o) { const p = this.l[(this.i + 1) % this.l.length]; for (let k = 0; k < 24; k++) { const a = (k % 12 < 6 ? k + 6 : k - 6); o[k] = k % 3 ? p[a] : -p[a]; } for (const k of [24, 26, 27, 28, 30]) o[k] = -p[k]; for (const k of [25, 29, 31]) o[k] = p[k]; o[32] = p[33] || 1; o[33] = p[32] || 1; o[34] = 0; return o; }
}
const said = (G) => G.app.audio;
/**
 * One line for each rival. lure: he offers himself, for all to see. enjoy: a hit of his has landed and he forgets you over it. own: how he holds his giant thing, for as long as he does. trip: what comes of a lure when nobody hits him. '' is for a robot without a flaw: he shows his muscles.
 */
export const FLAWS = {
  '': {
    lure(q, t, d, f, G) { const i = poses(q, FLEX, t, 0.55, G); q.spin = swing([0.75, -0.75], t, 0.55); q.roll = 0.12 * (i % 2 ? 1 : -1); q.face = 'sleep'; if (once(f, i, t)) said(G).toy('creak', { vol: 0.5 }); },
    enjoy(q, t, d, f, G) { const i = poses(q, FLEX, t, 0.42, G); q.spin = swing([1.25, -1.25], t, 0.42); q.face = 'sleep'; if (once(f, 0, t)) said(G).fx('cheer', 0.6); void i; },
    own(q, t, d, f, G) { q.p.set(SHOW); q.spin = 0.35 * ease(t / 0.4); q.p[28] = -0.6; q.face = 'sleep'; lift(q, t, f, G, 0.4 * ease((t - 0.5) / 0.9)); }, trip: slip,
  },
  // He plays for the audience: one pose more heroic than the other, with his eyes shut
  flump: {
    lure(q, t, d, f, G) { const i = poses(q, HERO, t, 0.52, G); q.spin = swing([0.4, -0.75, 0.55, -0.35, 0.75], t, 0.52); q.face = 'sleep'; if (once(f, i, t)) { G.W.hype = 0.9; i ? said(G).toy('ooh', { vol: 0.5, semi: i * 2 }) : said(G).fx('cheer', 0.5); G.fx.ring(f.chest, { c: '#ffc91f', d: '#fff1d6', s: 1.8, secs: 0.35, on: f }); } },
    enjoy(q, t, d, f, G) { const i = Math.floor(t / 0.4); q.p.set(i % 4 === 3 ? BOW : SKY); q.p[24] = 0.3 * (i % 2 ? 1 : -1); q.spin = 2.75 * ease(t / 0.28); if (!G.W.calm) q.y += 0.32 * Math.abs(sin(t * PI / 0.4)); q.face = 'happy'; if (once(f, 0, t)) { said(G).fx('cheer', 1); G.W.hype = 1; } if (once(f, 1, t, 0.7)) said(G).toy('ooh'); },
    own(q, t, d, f, G) { q.p.set(WAVE[Math.floor(t * 6) % 2]); q.spin = -0.55 * ease(t / 0.3); q.face = 'sleep'; lift(q, t, f, G, 0.5 * ease((t - 0.4) / 1)); if (once(f, 2, t, 0.3)) said(G).fx('cheer', 0.6); }, trip: slip,
  },
  // He falls asleep where he stands: leaning like a tree, catching himself, leaning further
  dozy: {
    lure(q, t, d, f, G) { const n = Math.max(1, Math.round(d / 0.95)), w = d / n, i = Math.min(n - 1, Math.floor(t / w)), u = (t - i * w) / w, last = i === n - 1; tip(q, (0.26 + 0.3 * (i + 1) / n) * (last ? ease(u) : u > 0.88 ? 1 - ease((u - 0.88) / 0.12) : ease(u / 0.88))); q.p.set(NAP); q.sharp = 9; q.face = 'sleep'; q.nap = 0.4 + 0.6 * sin(PI * u); q.p[29] = -0.4 + 0.08 * sin(t * 5); if (once(f, i, t)) said(G).toy('snore'); },
    enjoy(q, t, d, f, G) { if (t < 0.95) { q.p.set(YAWN); q.h = 1 + 0.07 * sin(PI * seg(t, 0, 0.95)); q.face = t < 0.75 ? 'wow' : 'sleep'; if (once(f, 0, t)) said(G).toy('yawn', { secs: 0.9 }); } else { q.p.set(NAP); q.sharp = 9; tip(q, -0.42 * ease((t - 0.95) / Math.max(0.5, d - 0.95))); q.face = 'sleep'; q.nap = ease((t - 0.95) / 0.6); if (once(f, 1, t)) said(G).toy('snore'); } },
    own(q, t, d, f, G) { const u = ease((t - 0.35) / 1.1); q.p.set(LIFT); q.p[31] = -0.95 * u; q.p[29] = -0.35 * u; q.face = t > 0.35 ? 'sleep' : ''; q.nap = ease((t - 0.45) / 0.7); q.sharp = 14; lift(q, t, f, G, 0.12 * u, 0.55 * u); if (once(f, 2, t, 0.5)) said(G).toy('snore'); },
    trip(q, t, d, f, G) { if (t < 1.3) { const u = cl(t / 0.3), awake = t > 0.88; tip(q, mix(0.56, 1.52, u * u)); q.p.set(NAP); if (awake) look(q, f); else { q.face = 'sleep'; q.nap = 0.5 + 0.5 * sin(PI * seg(t, 0.3, 0.88)); } if (once(f, 2, t, 0.88)) said(G).toy('plip'); /* his bubble bursts, and that wakes him */ if (once(f, 0, t, 0.3)) thud(f, G, 1.1); if (once(f, 1, t, 0.45)) said(G).toy('snore', { vol: 0.8 }); } else cover(q, t - 1.3, f, G, 1.52, tip); },
  },
  // He is far too polite: a bow, please, after you, and a deeper bow
  pardon: {
    lure(q, t, d, f, G) { const n = Math.max(1, Math.round(d / 1.35)), w = d / n, i = Math.min(n - 1, Math.floor(t / w)), u = t - i * w, last = i === n - 1, a = last ? 0.95 * ease(u / 0.3) + 0.35 * seg(u, 0.3, w) : 0.95 * ease(u / 0.3) * (1 - ease((u - 0.8) / 0.22)); plank(q, a); q.p.set(!last && u > 0.85 ? PLEASE : BOW); q.spin = 0.45; q.face = 'sleep'; if (once(f, i, t)) said(G).toy('aah', { secs: 0.4, vol: 0.6 }); },
    enjoy(q, t, d, f, G) { if (t < 0.45) { q.p.set(CHEEKS); q.face = 'wow'; if (!G.W.calm) q.y += 0.2 * sin(PI * cl(t / 0.25)); if (once(f, 0, t)) said(G).toy('ooh', { semi: 4 }); } else { const u = ((t - 0.45) % 0.5) / 0.5, i = Math.floor((t - 0.45) / 0.5); plank(q, 0.85 * sin(PI * u)); q.p.set(BOW); q.spin = i % 2 ? -0.5 : 0.5; q.face = 'sleep'; if (once(f, 1 + i, t)) said(G).toy('boop', { vol: 0.6 }); } },
    own(q, t, d, f, G) { const u = ease((t - 0.45) / 0.85); q.p.set(LIFT); plank(q, 0.7 * u); q.face = 'sleep'; lift(q, t, f, G, 0, 0.75 * u); G.fx.big[f.i].rotation.x = 0.5 * u * f.face; },
    trip(q, t, d, f, G) { if (t < 1.35) { const u = cl(t / 0.32), top = 2.2; over(q, mix(1.3, PI, u * u), top); q.z -= 1.1 * u; q.spin = mix(0.45, PI, u); q.p.set(u < 1 ? BOW : LIMP); q.toes = 2; q.face = 'oops'; if (t > 0.86) look(q, f); if (u >= 1) q.roll = 0.1 * sin(t * 13) * Math.exp(-(t - 0.32) * 2); if (once(f, 0, t, 0.3)) thud(f, G); } else { const u = t - 1.35; if (once(f, 1, t)) { said(G).toy('pop!'); G.puff(f.at, 8); } q.y += G.W.calm ? 0 : 0.9 * sin(PI * cl(u / 0.3)); q.pitch = PI * (1 - cl(u / 0.24)); q.spin = PI * (1 - cl(u / 0.24)); q.p.set(u < 0.24 ? TUCK : PLEASE); q.face = u > 0.24 ? 'sleep' : ''; } },
  },
  // A magnet for a head: he feels great, and behind him something very big is on its way
  clonk: {
    lure(q, t, d, f, G) { q.p.set(HIPS); q.p[28] = 0.55 * sin(t * 1.9); q.p[29] = 0.15; q.y += 0.03 * Math.abs(sin(t * 5)); q.face = 'sleep'; G.pan(f, t / d); if (once(f, 0, t)) said(G).toy('grumble', { vol: 0.5 }); if (once(f, 1, t, d * 0.35)) said(G).toy('creak'); if (once(f, 2, t, d * 0.7)) said(G).toy('whistle'); },
    enjoy(q, t, d, f, G) { if (t < 0.3) { q.p.set(FLEX[0]); q.face = 'happy'; return; } q.p.set(TUG); const w = sin(t * 14); /* his fist is stuck to his own magnet, and he pulls and pulls */ q.roll = 0.08 * w; q.p[27] = 0.5 + 0.12 * w; q.h = 1 + 0.05 * w; q.p[31] = -0.3 + 0.22 * w; q.sharp = 40; q.face = 'oops'; if (once(f, 0, t)) said(G).fx('bonk'); for (const n of [1, 2, 3]) if (once(f, n, t, 0.3 + n * 0.45)) said(G).toy('creak', { vol: 0.6 }); },
    own(q, t, d, f, G) { const u = ease((t - 0.4) / 0.9); q.p.set(LIFT); q.p[31] = -0.7 * u; q.x += 0.03 * sin(t * 50) * u; q.face = u > 0.2 ? 'oops' : ''; lift(q, t, f, G, 0.1 * sin(t * 21) * u, 0.6 * u); if (once(f, 2, t, 0.5)) said(G).toy('grumble'); },
    trip(q, t, d, f, G) { const B = 0.1; if (t < B) { q.p.set(HIPS); q.face = 'sleep'; G.pan(f, 1 + t / B); return; } if (once(f, 0, t)) { const A = said(G); A.fx('bonk'); A.toy('bell', { semi: -12 }); A.toy('bell', { semi: -5 }); G.W.shake = Math.max(G.W.shake, 1.2); G.W.burst(G.fx.behind(f.chest, 1), 1.2); f.wear(6); } if (t < 1.42) { const u = seg(t, 0.5, 0.72), up = seg(t, 0.95, 1.03), r = Math.exp(-(t - B) * 5) * (G.W.calm ? 0.2 : 1); q.p.set(up ? PROP : LIMP); q.roll = 0.22 * sin(t * 48) * r; q.h = 1 - 0.3 * Math.exp(-(t - B) * 16); plank(q, 1.52 * u * u - 0.85 * up); q.face = 'oops'; if (up) look(q, f); if (once(f, 1, t, 0.72)) thud(f, G); } else cover(q, t - 1.42, f, G, 0.67); },
  },
  // He gets stuck, in the middle of a punch. Then he starts again, and gets stuck in the very same place
  blip: {
    lure(q, t, d, f, G) { const again = d > 1.6 ? d * 0.52 : 9, u = t > again ? t - again : t; blend(WIND, SWING, cl(u / 0.2), q.p); q.sharp = 60; q.z += 0.35 * ease(u / 0.2); q.foot = 0.8 * ease(u / 0.2); q.ring = u > 0.2; if (once(f, 0, t)) said(G).fx('whoosh'); if (once(f, 1, t, 0.25)) said(G).toy('boop', { vol: 0.7 }); if (once(f, 2, t, again)) said(G).fx('whoosh'); if (once(f, 3, t, again + 0.25)) said(G).toy('boop', { vol: 0.7, semi: -3 }); },
    enjoy(q, t, d, f, G) { const L = 0.46, u = t % L; q.p.set(u < 0.2 ? SKY : FLEX[0]); q.sharp = 60; q.spin = 0.7 * ease(u / 0.3); if (!G.W.calm) q.y += 0.45 * sin(PI * cl(u / 0.4)); q.face = 'happy'; const i = Math.floor(t / L); if (once(f, i, t)) said(G).toy('yip', { vol: 0.6 }); },
    own(q, t, d, f, G) { q.p.set(LIFT); q.sharp = 40; q.ring = t > 0.35; q.foot = 0.5 * ease(t / 0.3); lift(q, t, f, G, 0.45 * ease((t - 0.6) / 0.85)); if (once(f, 2, t, 0.35)) said(G).toy('boop', { vol: 0.7 }); },
    trip(q, t, d, f, G) { const S = 0.6; if (t < S) { const calm = G.W.calm, i = Math.floor(t / (calm ? 0.19 : 0.06)); q.p.set(MAD[i % MAD.length]); q.sharp = 90; q.spin = calm ? 0 : t * 34; q.y += calm ? 0 : 0.25 * Math.abs(sin(t * 20)); q.z += 0.3 * sin(t * 15); q.face = 'wow'; if (once(f, 2 + (i % 6), t)) said(G).fx('whoosh'); } else if (t < 1.45) { const u = seg(t, S, S + 0.22); plank(q, -1.5 * u * u + 0.75 * seg(t, 1, 1.08)); q.p.set(t > 1 ? PROP : SWING); q.ring = t < 1; if (t > 1) look(q, f); if (once(f, 1, t, S + 0.22)) thud(f, G); } else cover(q, t - 1.45, f, G, -0.75); },
  },
  // Whatever you do, he does it too, half a second later. To see it better he leans further, and further
  copycat: {
    lure(q, t, d, f, G) { f.echo.read(q.p); const u = t / d; q.p[27] = 0.35 * sin(t * 4.2); q.p[29] = 0.35 * u; plank(q, 0.08 + 0.72 * u * u); q.sharp = 30; q.face = t < 0.3 ? '' : 'wow'; for (const n of [0, 1, 2]) if (once(f, n, t, 0.2 + n * 0.8)) said(G).toy('ooh', { vol: 0.5, semi: n * 3 }); },
    enjoy(q, t, d, f, G) { const w = 0.16 * sin(t * 26) * Math.exp(-t * 5); if (t < 0.18) { f.echo.read(q.p); q.z -= 0.5 * ease(t / 0.18); return; } if (once(f, 0, t)) { said(G).fx('shove'); G.puff(f.at, 6); } if (t < Math.max(1, d - 0.5)) { q.p.set(SPLAT); q.z -= 0.5; q.d = 0.2; q.w = 1.15 + w; q.h = 1.05 - w; q.face = 'happy'; } else { const u = t - Math.max(1, d - 0.5); q.p.set(HIPS); q.z -= 0.5 * (1 - ease(u / 0.3)); q.h = 1 + 0.2 * sin(u * 22) * Math.exp(-u * 6); if (once(f, 1, t)) said(G).toy('giggle'); } },
    own(q, t, d, f, G) { const u = ease((t - 0.45) / 0.8); if (t < 0.45) q.p.set(LIFT); else f.echo.read(q.p); q.p[29] = 0.4 * u; q.face = t > 0.9 ? 'wow' : ''; lift(q, t, f, G, 0.16 * sin(t * 9) * u, 0.08 * u); }, trip: nose(0.8),
  },
};

// ---------- flat as a pancake ----------
/**
 * Out through the scenery. A stone cat sees them coming, opens its arms, shuts its eyes, and there they stick, flat, face to you, until they come off like a sticker.
 * a.far, a.x: how far behind and beside their place. a.cat: who catches them. a.way: how they come off: top first, sliding down squeaking, or hanging by one hand.
 */
export const STICK = (d) => { const A = Math.min(0.48, d * 0.23), C = d - Math.min(0.4, d * 0.21); return [A, Math.max(A + 0.2, C - 0.42), C]; }; // when they arrive, begin to come off, and are off
export function stick(q, t, d, f, G) {
  const a = f.act, cat = a.cat, calm = G.W.calm, [A, B, C] = STICK(d), s = cat.s, y0 = 0.42, back = a.far + 0.7 * s + 0.1; q.sharp = 40;
  // the cat: towards them in one hop, a good shake when they arrive, and home again afterwards
  { const u = ease(t / A), h = seg(t, C, d), z = f.z - f.face * back, hit = t > A ? Math.exp(-(t - A) * 5) : 0; cat.fly = true; cat.g.position.x = mix(mix(cat.x, a.x + f.side0, u), cat.x, ease(h)); cat.g.position.z = mix(mix(cat.z, z, u), cat.z, ease(h)) - f.face * 0.35 * hit * sin(PI * cl((t - A) / 0.5)); cat.hop = 0.35 * u * (1 - h) + 1.1 * sin(PI * cl(t / A)) + 0.8 * sin(PI * h); cat.g.rotation.x = calm ? 0 : -f.face * (0.2 * hit * Math.cos((t - A) * 15)); G.R.brace(cat, t < A ? ease(t / A * 1.6) : 1, t < A ? 0 : ease((t - A) / 0.12) * (1 - seg(t, B, C)), h < 1 && t < d - 0.25); }
  if (t < A) { const u = t / A; q.p.set(FLY); q.z = -a.far * u; q.y = mix(a.y0, y0, u) + 0.85 * sin(PI * u); q.x = a.x * u; q.pitch = calm ? -0.9 * sin(PI * u) : -6.283 * u; q.face = 'wow'; return; }
  if (once(f, 0, t)) G.smash(f, a);
  if (t < C) {
    const e = t - A, w = 0.2 * sin(e * 30) * Math.exp(-e * 6) + 0.12 * sin((t - (f.poked || -9)) * 34) * Math.exp(-Math.max(0, t - (f.poked || -9)) * 7), p = ease((t - B) / (C - B)); q.p.set(SPLAT); q.x = a.x; q.z = -a.far; q.y = y0 - 0.12 * seg(t, A, B); q.w = 1.16 + w; q.h = 1.06 - w; q.d = 0.16; q.face = 'oops'; q.roll = a.lean;
    if (p > 0) {
      if (once(f, 1, t)) G.app.audio.toy('creak', { vol: 0.9 });
      if (a.way === 1) { q.y -= (y0 + 0.25) * p * p; q.h = 1.06 + 0.3 * sin(PI * p); q.p[29] = 0.3; } // like a snail down a window
      else if (a.way === 2) { q.roll = a.lean + mix(0, 2.6 * sin(p * 9) * (1 - p) + 0.9, cl(p * 3)); q.x += 0.35 * sin(p * 9); q.y -= 0.3 * p; q.p.set(SPLAT); } // one hand still holds
      else { q.pitch = 1.45 * p * p; q.y += MID * (Math.cos(q.pitch) - 1) * 0.8 - (y0 - 0.1) * p * p; q.z += MID * sin(q.pitch); } // like a sticker, from the top
    }
    return;
  }
  const u = seg(t, C, d), k = a.way ? 0 : 1; if (once(f, 2, t)) G.app.audio.toy('pop!'); q.p.set(TUCK); q.x = a.x * (1 - u); q.z = -(a.far - k * MID) * (1 - u); q.y = 1.5 * sin(PI * u) - 0.4 * (1 - u) * k; q.pitch = calm ? 0 : mix(k * 1.45, 6.283, u); q.d = mix(0.16, 1, out3(u * 3)); q.w = 1 + 0.16 * (1 - cl(u * 3)); if (once(f, 3, t, d - 0.06)) G.thud(f, 0.9);
}

// ---------- how a round ends ----------
/** GLASS: the cat throws him back, straight at you, and there he is, flat on the inside of your screen. He slides down squeaking, and behind him you appear, cheering. */
function glass(q, t, d, f, G) {
  const A = 0.85, B = A + 0.3, H = 0.45, S = 1.25, calm = G.W.calm, A_ = G.app.audio, near = 1.09 / Math.tan(G.W.cam.fov * 0.0087266);
  if (t < A) { const u = t / A; q.p.set(FLY); q.sharp = 40; q.z = -3.4 * out3(u * 1.15); q.y = f.act.y0 * (1 - u) + 1.25 * sin(PI * Math.min(1, u * 1.1)); q.pitch = calm ? -0.6 * u : -6.283 * u * 1.5; q.face = 'wow'; return; }
  const u = seg(t, A, B), e = t - B, sl = Math.max(0, e - H); q.glass = Math.max(0.01, u); q.x = 0; q.z = -near; q.y = -0.86; q.p.set(u < 1 ? FLY : SPLAT); q.sharp = 60; q.face = 'oops'; if (once(f, 0, t)) { A_.toy('boing'); A_.fx('whoosh'); } if (u < 1) { q.roll = calm ? 0 : -6.283 * (1 - u); return; }
  const w = 0.16 * sin(e * 30) * Math.exp(-e * 7); q.w = 1.14 + w; q.h = 1 - w + 0.1 * cl(sl * 2); q.d = 0.25; q.y -= 2 * (sl / S) ** 1.8; q.roll = 0.16 + 0.05 * sin(sl * 11); if (once(f, 1, t)) { A_.fx('shove'); A_.fx('bounce'); G.W.shake = calm ? 0 : 2; G.onGlass(f); } if (sl > 0 && once(f, 2, t)) A_.toy('creak', { semi: 7 }); if (sl > 0.4 && once(f, 3, t)) A_.toy('creak', { semi: 4 }); if (sl > 0.8 && once(f, 4, t)) A_.toy('creak', { semi: 1 }); if (sl > S) { f.gone = true; if (once(f, 5, t)) A_.toy('plip'); }
}
/** BALLOON: he swells and swells, somebody lets go of the end, and off he goes, round and round, until there is only a star left of him. */
function balloon(q, t, d, f, G) {
  const S = 1.15, Z = S + 1.5, A = G.app.audio, calm = G.W.calm; if (t < S) { const u = t / S, k = 1 + 1.05 * ease(u) + 0.12 * sin(u * 18.85) * (1 - u); q.p.set(SPLAT); q.p[24] = 0; q.sharp = 14; q.w = q.d = k; q.h = 1 + 0.4 * ease(u); q.y = 0.25 * u + (q.h - 1) * MID; q.x = u > 0.8 ? 0.05 * sin(t * 70) : 0; q.face = 'wow'; if (once(f, 0, t)) A.toy('aah', { secs: 1.1 }); return; }
  if (t < Z) { const u = (t - S) / (Z - S), a = u * (calm ? 6 : 15), far = 2.1, hh = far * Math.tan(G.W.cam.fov * 0.0087266), hw = Math.min(hh * G.W.cam.aspect, hh * 1.1); /* half the height and width of the picture, there where he flies */ if (once(f, 1, t)) { A.fx('launch'); A.toy('whistle', { semi: 5 }); G.onGlass(f); } q.p.set(FLY); q.glass = cl(u * 7, 0.01); q.face = 'oops'; q.sharp = 40; q.x = hw * 0.72 * sin(a); q.y = hh * (mix(-0.25, 0.5, u) + 0.34 * Math.cos(a * 1.37)); q.z = -far; const k = mix(1, 0.1, u ** 0.7) * Math.min(1, hw * 1.5); q.w = q.d = k * mix(1.3, 1, u); q.h = k; q.roll = calm ? 0.4 * sin(a) : a; G.trail(f); return; }
  if (once(f, 2, t)) { A.toy('bell', { semi: 12 }); G.twinkle(f); } f.gone = true;
}
/** NOTHING: he just stands there. Everybody waits. Then you touch him with one finger. */
const TOUCH = 1.35, BOARD = 0.46;
function nothing(q, t, d, f, G) {
  const A = G.app.audio, u = seg(t, TOUCH + 0.22, TOUCH + 0.22 + BOARD); q.p.set(LIMP); q.p[33] = q.p[32] = 0; q.sharp = 30; q.face = t < TOUCH ? 'oops' : 'wow'; if (once(f, 0, t)) A.flinch?.(); if (t < TOUCH) { q.y = f.act.y0 * Math.exp(-t * 9); return; } if (once(f, 1, t)) { A.toy('note', { semi: 24 }); G.poke(f); }
  plank(q, -1.52 * u ** 3); if (u >= 1) { q.toes = t < TOUCH + 1.5 ? 2 : 0; q.face = 'sleep'; if (once(f, 2, t)) { G.thud(f, 1.8); A.toy('thump'); A.fx('cheer', 0.7); G.W.hype = 1; } }
}
/** ... and this is you: on tiptoe up to him, one finger, and quickly back. */
const POINT = [-1, 1].map((s) => [put({ r: [0.35, -0.3, 0.6], l: [0.5, -1.5, 0.2], c: -0.05 }, s), put({ r: [0.1, 0.12, 1.97], l: [0.5, -1.4, -0.5], c: 0, f: 0.1, t: -0.35 }, s)]); // with the arm that one can see
function poking(q, t, d, f, G) { const gap = Math.abs(f.foe.z - f.z), go = ease((t - 0.35) / 0.75), back = ease((t - TOUCH - 0.5) / 0.5), on = t > TOUCH - 0.14 && t < TOUCH + 0.4; q.p.set(POINT[G.cam?.az > 0 ? 1 : 0][on ? 1 : 0]); q.sharp = on ? 50 : 16; q.z = (gap - 1.22) * go * (1 - back); q.x = -0.25 * go * (1 - back); if (!G.W.calm && t > 0.35 && t < 1.1) q.y = 0.09 * Math.abs(sin((t - 0.35) * 16.75)); q.face = on ? 'wow' : 'smile'; }
/** How a round ends with a K.O. d: seconds. cut: the first picture. word: when it says so. win: when the winner has the stage. me: what the winner does meanwhile. */
export const ENDS = [{ f: glass, d: 2.95, cut: 'chase', word: 380, win: 2850 }, { f: balloon, d: 2.75, cut: 'solo', word: 1600, win: 2700 }, { f: nothing, d: 3, cut: 'poke', word: 2150, win: 2900, me: poking }];
/** The next ending. Dealt like cards, none comes twice before all have been seen, and the best one is the very first. alone: he has beaten himself, nobody has touched him. Then nothing can throw him either, and glass waits for a better moment. */
export const deal = (alone = false) => { const all = ENDS.map((_, i) => i), mixed = (l) => l.sort(() => Math.random() - 0.5); let l; try { l = JSON.parse(localStorage.fd_ko); } catch {} if (!Array.isArray(l) || !l.every((x) => ENDS[x])) l = [...mixed(all.slice(1)), 0]; else if (!l.length) l = mixed(all); const last = l.length - 1, [n] = l.splice(alone && last && !l[last] ? last - 1 : last, 1); try { localStorage.fd_ko = JSON.stringify(l); } catch {} return n; };
/** You lost? He is so pleased with himself that the floor gives way. One hop, one bigger hop, and he is through it, both arms still up. */
export function through(q, t, d, f, G) {
  const L = [0.34, 0.76, 1.2], n = L.findIndex((x) => t < x), i = n < 0 ? 3 : n, from = i ? L[i - 1] : 0, u = i < 3 ? (t - from) / (L[i] - from) : 0, A = G.app.audio; q.face = 'happy'; q.sharp = 26;
  if (i < 3) { q.p.set(i % 2 ? SKY : HERO[i]); q.y = (G.W.calm ? 0.12 : 0.35 + i * 0.4) * sin(PI * u); q.spin = 0; for (const k of [0, 1]) if (once(f, k, t, L[k])) { G.thud(f, 0.9 + k * 0.7); G.R.crack.value = Math.min(1, G.R.crack.value + 0.35); G.R.want = Math.max(G.R.want, G.R.crack.value); } return; }
  const e = t - L[2]; if (once(f, 2, t)) { A.fx('quake'); A.fx('cakeboom'); G.hole(f); } q.p.set(e < 0.1 ? SKY : SPLAT); const s = 0.62, h = 0.66, y = e < h ? -s * ease(e / 0.12) : -s - 16 * (e - h) ** 2; q.y = y; if (e > 0.12) { q.face = e < h ? 'wow' : 'oops'; if (e < h && e > 0.22) look(q, f); } if (e > h && once(f, 3, t)) A.toy('dive'); if (y < -3) { f.gone = e < 1.3; if (!f.gone) f.rig.visible = true; if (once(f, 4, t)) { A.toy('thump', { vol: 0.6 }); G.puff(f.at, 10); } }
  if (e >= 1.3) { q.y = -2.7 + 1.36 * ease((e - 1.3) / 0.22) - 1.5 * ease((e - 2.6) / 0.16); q.face = 'wow'; q.eye = 1; if (once(f, 5, t)) A.toy('pop!', { vol: 0.5 }); if (e > 1.45) look(q, f); } // and has another look at you over the edge
}

// ---------- faces ----------
/** Blip's screen while he is stuck: a ring that goes round. t in steps of an eighth of a second, so it never flickers. */
const ring = (g, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1f2c3a'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#2b4152'; for (let y = 0; y < 512; y += 26) g.fillRect(0, y, 512, 9); g.lineCap = 'round'; g.lineWidth = 34; for (let i = 0; i < 8; i++) { const a = i * 0.7854, k = ((i - Math.round(t * 8)) % 8 + 8) % 8 / 8; g.strokeStyle = `rgba(217,255,242,${0.15 + 0.85 * k})`; g.beginPath(); g.moveTo(256 + Math.cos(a) * 62, 256 + sin(a) * 62); g.lineTo(256 + Math.cos(a) * 112, 256 + sin(a) * 112); g.stroke(); } };
/** Shut eyes, or the ring on a telly, over the face the figure has just drawn itself. Draws only when something has changed. */
export function faceOf(av, q, t) {
  if (q?.ring && av.look.species === 6) { const s = Math.floor(t * 8), k = `ring${s}`; if (av.cover === k && av.key === av.under) return; ring(av.cg, s / 8); av.tex.needsUpdate = true; av.cover = k; av.under = av.key; return; }
  if (av.face === 'sleep') { if (av.cover === 'sleep' && av.key === av.under) return; drawFace(av.cg, av.look, 'smile', 1, 0, 0); av.tex.needsUpdate = true; av.cover = 'sleep'; av.under = av.key; return; }
  if (av.cover) { if (av.key === av.under) av.key = ''; av.cover = ''; }
}

/** What has hit him sticks to him until the end of the match: where on the head, how it is turned, how big. */
export const SPOTS = [[0.34, 0.8, 0.05, -0.5, 0.34], [-0.36, 0.76, 0.1, 0.5, 0.32], [0.52, 0.36, 0.12, -1.3, 0.3], [-0.52, 0.34, 0.12, 1.3, 0.3], [0, 1.02, 0, 0.1, 0.4], [0.2, 0.16, 0.42, 0.3, 0.22]];
export const newEcho = () => new Echo();
export const flawOf = (id) => FLAWS[id] || FLAWS[''];
