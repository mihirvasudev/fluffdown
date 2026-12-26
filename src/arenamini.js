// The mini bosses on the page (rules: shared/arenamini.js). Each one is a little puppet of a few painted pieces. There is only ever one of them at a time, so they may move better than the crowd.
import * as THREE from 'three';
import { PIE, PIES, STAR, titleOf } from '../shared/arenamini.js';
import { box } from './avatar.js';
import { GUNS, PERKS } from '../shared/fair.js';
import { Clay, K, P, cube, cyl, eye, toy } from './fair.js';
import { sign } from './townworld.js';
const rnd = Math.random, abs = Math.abs, S = Math.sin, C = Math.cos, PI = Math.PI, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = (u) => 1 - (1 - cl(u)) ** 3, wrap = (a) => Math.atan2(S(a), C(a)), ball = (r, n = r < 0.13 ? 8 : r < 0.3 ? 11 : 16) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.72)), tor = (r, t, w = PI * 2) => new THREE.TorusGeometry(r, t, 7, 20, w), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10), cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
const SKIN = '#8fd14f', RED = '#e8321f', GOLD = '#ffc91f', WHITE = '#fffbe8';
/** Up and down again in half a sine. */
const hop = (u) => (u > 0 && u < 1 ? 4 * u * (1 - u) : 0);
/** A number on a spring: it swings past its goal and comes back. */
function spr(A, k, to, dt, f = 190, c = 13) { const s = A.s[k] ||= [to, 0]; for (let n = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), d = Math.min(dt, 0.05) / n; n--;) { s[1] += ((to - s[0]) * f - s[1] * c) * d; s[0] += s[1] * d; } return s[0]; }
const kick = (A, k, v) => { (A.s[k] ||= [0, 0])[1] += v; };
/** Builds a puppet. parts: name: [what it hangs on, x, y, z, how it is made (or a finished mesh)]. */
function puppet(parts, mat) {
  const G = new THREE.Group(), q = {}, l = []; G.visible = false; for (const [n, [up, x, y, z, f]] of Object.entries(parts)) { let m; if (!f) m = new THREE.Group(); else { const k = new Clay(), r = f(k); if (r && r !== k) { m = new THREE.Group(); m.add(r); } else m = new THREE.Mesh(k.done(), mat); } m.traverse((w) => { w.userData.noInk = true; w.castShadow = w.receiveShadow = false; w.frustumCulled = false; }); m.home = [x, y, z]; (up ? q[up] : G).add(m); q[n] = m; l.push(m); } return { G, q, l };
}
/** Everything back to where it belongs; then whoever is on moves what he wants to move. */
const rest = (u) => { for (const m of u.l) { m.position.set(m.home[0], m.home[1], m.home[2]); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.visible = true; } };
const loud = (g, o) => cl(1.35 - Math.hypot(o.vx - g.me.x, o.vz - g.me.z) / 14), sing = (g, o, n, semi = 0, vol = 1) => g.app.audio.toy?.(n, { semi, vol: vol * loud(g, o) });
/** What he says, in a bubble over his head. */
const talk = (g, o, t, ms = 1500) => { const A = o.m; if (!A.gone && g.T < (A.card || Infinity) + 1.1) { A.later = [t, ms]; return; } if (g.T - (A.said ?? -99) < 6 && !A.gone) return; A.said = g.T; g.yell(o.m.lips, t, ms); }, one = (o, l) => l[(o.m.n + (o.m.line = (o.m.line || 0) + 1)) % l.length];
const shake = (g, o, k) => { g.W.shake = Math.max(g.W.shake, k * loud(g, o) * (g.W.calm ? 0.3 : 1)); };
const stars = (g, o, y, dt) => { if (rnd() < dt * 9) g.fx.puff(o.vx + S(g.T * 6) * 0.45, y, o.vz + C(g.T * 6) * 0.45, ['#ffe14a', '#fff'], 1, 0.34, 0.5, 0.4, 1, 0, 0.6); };

const SPK = [[1.38, 0.75, 0.55, 0.5], [-1.38, 0.75, 0.55, 0.5]], LEGS = [[0, 0.6, 0.1, 0.5]], WHEEL = [[0, 0.32, 0.9, 0.5]], NONE = [];
/** A pie: tin, cream, cherry. */
const pieShape = (k, x = 0, y = 0, z = 0) => { k.add(cyl(0.27, 0.2, 0.12), '#e0a562', x, y + 0.06, z).add(ball(0.25).scale(1, 0.55, 1), WHITE, x, y + 0.12, z).add(ball(0.07), RED, x, y + 0.29, z); };
const CAST = {
  // ---------- Big Kev ----------
  '16': {
    face: [2.72, 1.25, 0.1], off: ['door', 'armL', 'armR', 'list'],
    parts: (() => {
      const leg = (k) => { k.add(cyl(0.3, 0.2, 0.75), '#2c2a4a', 0, -0.38).add(box(0.36, 0.24, 0.62, 0.1), K, 0, -0.73, 0.12); }, arm = (k) => { k.add(cap(0.25, 0.75), '#3d3a68', 0, -0.4).add(cyl(0.2, 0.2, 0.12), P, 0, -0.92).add(ball(0.27), SKIN, 0, -1.1); };
      return {
        legL: [0, 0.38, 0.85, 0, leg], legR: [0, -0.38, 0.85, 0, leg],
        body: [0, 0, 0.8, 0, (k) => { k.add(ball(0.98).scale(1.05, 0.98, 0.74), '#3d3a68', 0, 0.85).add(ball(0.52), '#3d3a68', -0.78, 1.35).add(ball(0.52), '#3d3a68', 0.78, 1.35).add(ball(0.6).scale(0.8, 1.2, 0.4), P, 0, 0.98, 0.55).add(cyl(0.19, 0.24, 0.24), SKIN, 0, 1.72, 0.08); for (const s of [-1, 1]) k.add(cone(0.15, 0.26, 4).rotateZ(s * PI / 2), RED, s * 0.13, 1.52, 0.7); k.add(ball(0.07), RED, 0, 1.52, 0.72); for (const y of [0.7, 0.98, 1.25]) k.add(ball(0.05), K, 0, y, 0.8); }],
        note: ['body', 0, 1.05, -0.78, () => { const s = sign('KICK ME', 0.95, 0.62, '#fff36b', '#f4402c'); s.rotation.set(0.05, PI, 0.12); return s; }],
        head: ['body', 0, 1.84, 0.12, (k) => { k.add(ball(0.3).scale(1, 0.95, 0.95), SKIN, 0, 0.2).add(box(0.5, 0.24, 0.42, 0.1), SKIN, 0, 0.06, 0.05).add(box(0.62, 0.16, 0.12, 0.05), K, 0, 0.28, 0.28).add(box(0.12, 0.04, 0.02, 0.01), '#ffffff', -0.14, 0.31, 0.35).add(ball(0.11).scale(1.2, 0.6, 1), SKIN, 0, 0.17, 0.35); for (const s of [-1, 1]) k.add(ball(0.1).scale(0.5, 1, 0.8), SKIN, s * 0.31, 0.2); k.add(tor(0.05, 0.025), P, 0.36, 0.1, 0.04).add(tor(0.05, 0.025), P, 0.36, 0, 0.04); for (const s of [-1, 0, 1]) k.add(cone(0.05, 0.2, 5).rotateZ(-s * 0.5), K, s * 0.1, 0.52); }],
        jaw: ['head', 0, 0.03, 0.27, (k) => k.add(ball(0.13).scale(1.2, 0.8, 0.5), '#3a1230').add(box(0.07, 0.08, 0.03, 0.01), GOLD, 0.05, 0.05, 0.07)],
        armL: ['body', 0.98, 1.3, 0.1, arm], armR: ['body', -0.98, 1.3, 0.1, arm],
        list: ['body', -0.55, 0.95, 1.1, (k) => { k.add(box(0.5, 0.66, 0.05, 0.02), '#c98b4d').add(box(0.42, 0.56, 0.04, 0.01), WHITE, 0, -0.02, 0.03).add(box(0.2, 0.08, 0.06, 0.02), '#8a94d8', 0, 0.31, 0.03); for (let i = 0; i < 4; i++) k.add(cube(0.3, 0.035, 0.02), i === 2 ? RED : K, 0, 0.16 - i * 0.12, 0.055); }],
        door: [0, 0, 1.45, 1.12, (k) => { for (const s of [-1, 1]) k.add(box(0.2, 2.75, 0.26, 0.04), P, s * 0.98, 0); k.add(box(2.3, 0.24, 0.3, 0.04), P, 0, 1.45).add(box(1.05, 0.4, 0.12, 0.04), K, 0, 1.73); for (const s of [-1, 1]) k.add(ball(0.27).scale(0.8, 1, 1), SKIN, s * 1.13, 0.05, 0.02); }],
        plate: ['door', 0, 1.73, 0.03, () => sign('NOPE', 0.95, 0.32, '#241c2b', GOLD)],
        leaf: ['door', 0.88, 0, 0, (k) => { k.add(box(1.76, 2.6, 0.16, 0.04), RED, -0.88, 0); for (const y of [-0.72, 0.86]) for (const x of [-0.46, -1.3]) k.add(box(0.62, y < 0 ? 0.85 : 0.5, 0.08, 0.05), '#b3202c', x, y, 0.08); k.add(ball(0.13), GOLD, -1.55, -0.12, 0.2).add(box(1.06, 0.38, 0.1, 0.05), GOLD, -0.88, 0.3, 0.07).add(box(0.9, 0.24, 0.1, 0.04), K, -0.88, 0.3, 0.1); }],
        eyes: ['leaf', -0.88, 0.3, 0.13, (k) => { for (const s of [-1, 1]) eye(k, s * 0.2, 0, 0, 0.115); }],
      };
    })(),
    /** A knock on the door, or a kick in the back. */
    hit(g, o, A) { kick(A, 'jolt', 5); if (A.do === 'spin' || A.do === 'peek') { sing(g, o, A.do === 'spin' ? 'boing' : 'bonk', (A.hits % 5) * 2); kick(A, 'bum', 6); } else { sing(g, o, 'knock', 0, 0.8); if (A.hits % 9 === 6) talk(g, o, one(o, ['Closed!', 'Nobody’s home!', 'Password?']), 1000); } },
    act(g, o, A) {
      if (A.do === 'peek') { sing(g, o, 'creak'); talk(g, o, one(o, ['Not on the list!', 'Who is it?', 'No trainers!']), 1700); } if (A.do === 'spin') { g.snd('mega'); sing(g, o, 'whistle'); talk(g, o, one(o, ['Hey! Who’s that?', 'Where did you go?']), 2300); }
      if (A.do === 'slam') { const e = A.e; sing(g, o, 'grumble'); talk(g, o, one(o, ['OUT!', 'We are full!']), 900); g.fx.ring(e.x, e.z, e.r, e.ms, '#ff3b2e', true); setTimeout(() => { if (g.over || o.gone) return; g.snd('quake'); sing(g, o, 'knock'); shake(g, o, 1.8); g.fx.ring(e.x, e.z, e.r * 1.3, 320, P); g.fx.puff(e.x, 0.2, e.z, ['#c98b4d', P], 12, 0.4, 5, 1.4); }, e.ms); } if (A.do === 'back' && A.was === 'peek') sing(g, o, 'thump');
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, w = S(o.ph), k = A.do, in_ = T - o.born, slam = k === 'slam', up = slam && v < 0.92 ? 1 : 0, flat = slam && v >= 0.92 && v < 1.65 ? 1 : 0;
      const lift = spr(A, 'lift', up, dt, 160, 15), smack = spr(A, 'smack', flat, dt, 420, 24), ajar = spr(A, 'ajar', k === 'peek' ? 1 : 0, dt, 120, 8), lean = spr(A, 'lean', k === 'peek' ? 1 : 0, dt, 130, 10), jolt = spr(A, 'jolt', 0, dt, 500, 11), bum = spr(A, 'bum', 0, dt, 240, 9);
      q.legL.rotation.x = w * 0.5 * go; q.legR.rotation.x = -w * 0.5 * go; q.body.rotation.z = w * 0.07 * (0.4 + go); q.body.position.y += abs(w) * 0.05; q.body.rotation.x = lean * 0.42 - lift * 0.16 + smack * 0.35; q.body.scale.set(1 + 0.015 * S(T * 3), 1 - bum * 0.1, 1);
      q.head.rotation.z = -w * 0.1; q.head.position.z += lean * 0.32; q.jaw.scale.y = 0.35 + (T - (A.said ?? -9) < 1.3 ? abs(S(T * 17)) : 0); q.list.visible = lean > 0.2 && k === 'peek'; q.list.position.y += 0.1 * lean; q.list.rotation.z = 0.2 + 0.1 * S(T * 9);
      const D = q.door; D.position.set(jolt * 0.1, 1.45 + lift * 1.25 - smack * 1.25, 1.12 - lift * 0.35 + smack * 1.35); D.rotation.set(-lift * 0.35 + smack * 1.5, 0, w * 0.03 + jolt * 0.14); q.leaf.rotation.y = ajar * 2.05 + 0.03 * jolt; q.eyes.scale.y = Math.min(cl(1 - o.hit * 1.4, 0.1), S(T * 0.9) > 0.985 ? 0.1 : 1); q.eyes.position.x += 0.1 * S(T * 1.3); q.eyes.visible = lean < 0.4;
      const r = -1.5 - lift * 1.1 + smack * 0.5; q.armL.rotation.set(r, 0, -0.1); q.armR.rotation.set(k === 'peek' ? -0.9 : r, 0, 0.1);
      let turn = 0; if (k === 'spin') { turn = ease(v / 0.75) * PI * 5; q.head.rotation.y = v > 0.8 ? 1.25 * S((v - 0.8) * 4.2) : 0; q.body.rotation.z += bum * 0.3; if (v < 0.75) q.legL.rotation.x = 0.9; stars(g, o, 3.2, dt); } else if (A.was === 'spin' && k === 'back') turn = PI * (1 - ease(v / 0.35)); u.G.rotation.y += turn;
      if (in_ < 1.8) { /* how he comes */
        const a = in_ / 0.35; if (A.b < 1 && a > 1) { A.b = 1; g.snd('quake'); shake(g, o, 2); g.fx.puff(o.vx, 0.2, o.vz, ['#c98b4d', P], 14, 0.5, 6, 1.6); } if (A.b > 0 && A.b < 4 && in_ > 0.35 + A.b * 0.17) { A.b++; sing(g, o, 'knock'); kick(A, 'jolt', 5); } if (A.b < 5 && in_ > 1.2) { A.b = 5; sing(g, o, 'pop!'); }
        const out = in_ < 1.2 ? 0 : ease((in_ - 1.2) / 0.3); D.position.y = 1.45 + 9 * (1 - Math.min(1, a)) ** 1.4; q.leaf.rotation.y = 2 * S(cl((in_ - 1.12) / 0.48) * PI); for (const n of ['body', 'legL', 'legR']) q[n].visible = out > 0; q.body.scale.x = mix(0.35, 1, out) * (1 + 0.25 * hop(out)); q.body.position.z = q.legL.position.z = q.legR.position.z = -0.2 * (1 - out); q.eyes.visible = in_ > 0.45;
      }
      return [3.05, 0];
    },
    /** The last part. */
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, D = q.door, A = d.o.m; if (A.b2 < 1) { A.b2 = 1; talk(g, d.o, 'Closing time!', 1100); } const a = ease((t - 0.35) / 0.3), shut = ease((t - 0.85) / 0.2), th = Math.max(0, t - 1.25), f = Math.min(PI / 2, th * th * 4.5), in_ = ease((t - 0.5) / 0.35); q.leaf.rotation.y = 2.1 * a * (1 - shut); q.list.visible = q.eyes.visible = false;
      q.body.scale.set(mix(1, 0.3, in_), mix(1, 0.9, in_), 0.5); q.body.position.z = -0.2 + in_ * 0.9; q.body.position.y += 0.2 * hop(in_); u.G.rotation.y += 0; for (const n of ['body', 'legL', 'legR']) q[n].visible = shut < 0.5; q.armL.rotation.set(-0.3, 0, 0.3); q.armR.rotation.set(-0.3, 0, -0.3);
      D.position.set(0, mix(1.45, 0.25, f / 1.571), 0.9 + S(f) * 1.35); D.rotation.x = f; if (A.b2 < 2 && t > 1.02) { A.b2 = 2; g.snd('gate'); shake(g, d.o, 0.8); } if (A.b2 < 3 && f >= 1.57) { A.b2 = 3; g.snd('quake'); shake(g, d.o, 1.6); g.fx.puff(d.x, 0.2, d.z, ['#c98b4d', P, RED], 16, 0.5, 6, 1.6); } if (t > 2.6) u.G.scale.multiplyScalar(1 - ease((t - 2.6) / 0.25) * 0.98); return t > 2.85;
    },
  },
  // ---------- Tiny Tim ----------
  '20': {
    face: [0.62, 1.7, 0], off: ['tower'],
    parts: (() => {
      const stilt = (k) => { k.add(cyl(0.06, 0.06, 1.3), '#c98b4d', 0, -0.62).add(box(0.3, 0.2, 0.75, 0.1), RED, 0, -1.2, 0.16).add(ball(0.11), GOLD, 0, -1.1, 0.52); }, sleeve = (k) => { k.add(cap(0.2, 0.85), '#7a48e0', 0, -0.5).add(cyl(0.24, 0.24, 0.14), GOLD, 0, -1.02).add(ball(0.24), WHITE, 0, -1.2); }, foot = (k) => { k.add(ball(0.09).scale(1, 0.7, 1.5), K); }, hand = (k) => { k.add(cap(0.045, 0.12), RED, 0, 0.08).add(ball(0.07), SKIN, 0, 0.2); };
      return {
        tower: [0, 0, 0, 0], stL: ['tower', 0.3, 1.3, 0, stilt], stR: ['tower', -0.3, 1.3, 0, stilt],
        coat: ['tower', 0, 1.1, 0, (k) => { k.add(cyl(0.46, 0.92, 2), '#7a48e0', 0, 1).add(cyl(0.95, 0.95, 0.1), GOLD, 0, 0.04).add(ball(0.62).scale(1.25, 0.5, 0.85), '#7a48e0', 0, 1.98).add(cyl(0.3, 0.42, 0.22), GOLD, 0, 2.24); for (const s of [-1, 1]) k.add(ball(0.32).scale(1.1, 0.5, 1), GOLD, s * 0.72, 2.08); for (let i = 0; i < 4; i++) k.add(ball(0.085), GOLD, 0, 0.45 + i * 0.4, 0.86 - i * 0.105); k.add(box(0.05, 1.8, 0.05, 0.02).rotateX(-0.22), K, 0.13, 1, 0.74); }],
        slL: ['coat', 0.8, 1.95, 0, sleeve], slR: ['coat', -0.8, 1.95, 0, sleeve],
        tim: [0, 0, 0.16, 0, (k) => k.add(ball(0.19).scale(1, 1.1, 0.9), RED, 0, 0.12).add(ball(0.04), GOLD, 0, 0.13, 0.17).add(ball(0.04), GOLD, 0, 0.03, 0.17)],
        ftL: ['tim', 0.1, -0.06, 0.03, foot], ftR: ['tim', -0.1, -0.06, 0.03, foot], haL: ['tim', 0.17, 0.2, 0.02, hand], haR: ['tim', -0.17, 0.2, 0.02, hand],
        head: ['tim', 0, 0.3, 0, (k) => { k.add(ball(0.27).scale(1.12, 0.92, 1), SKIN, 0, 0.18); for (const s of [-1, 1]) { eye(k, s * 0.115, 0.23, 0.2, 0.105, -s * 0.02, 0.02); k.add(ball(0.09), SKIN, s * 0.31, 0.18).add(cone(0.06, 0.2).rotateZ(-s * 1.9), K, s * 0.1, 0.09, 0.28); } k.add(ball(0.055), RED, 0, 0.14, 0.3); }],
        hat: ['head', 0, 0.38, -0.01, (k) => k.add(cyl(0.33, 0.33, 0.045), '#3a2a5a').add(cyl(0.21, 0.19, 0.38), '#3a2a5a', 0, 0.2).add(cyl(0.2, 0.2, 0.09), GOLD, 0, 0.07)],
      };
    })(),
    hit(g, o, A) { if (A.do === 'climb') { sing(g, o, 'creak', 0, 0.5); kick(A, 'sway', (A.hits % 2 ? 1 : -1) * 1.6); } else sing(g, o, 'squeak', (A.hits % 5) * 2, 0.8); kick(A, 'pop', 5); },
    act(g, o, A) {
      if (A.do === 'stomp') { const e = A.e; A.do = 'climb'; A.t = A.t0; A.kick = g.T; A.ke = e.ms; g.fx.ring(e.x, e.z, e.r, e.ms, '#ff3b2e', true); setTimeout(() => { if (g.over || o.gone || A.do === 'fall') return; sing(g, o, 'boing', -9); g.snd('quake'); shake(g, o, 1.2); g.fx.puff(e.x, 0.2, e.z, ['#c98b4d', P], 10, 0.4, 4, 1.4); }, e.ms); return; }
      if (A.do === 'climb') { A.t0 = A.t; A.kick = -9; A.s.sway = null; sing(g, o, 'boing', -5); talk(g, o, one(o, ['FEAR ME!', 'I am BIG Tim!', 'Much bigger now!']), 1900); } if (A.do === 'fall') { A.dir = A.n % 2 ? 1 : -1; g.snd('gasp'); talk(g, o, one(o, ['Uh-oh.', 'Mummy?', 'Timber …']), 1000); }
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, k = A.do, in_ = T - o.born, X = g.fx, tw = q.tower, w = S(o.ph * 1.6), pop = spr(A, 'pop', 0, dt, 300, 10); let H = 0.95; tw.visible = false; q.ftL.position.z += w * 0.09 * go; q.ftR.position.z -= w * 0.09 * go; q.tim.position.y += abs(w) * 0.09 * go; q.head.rotation.z = 0.12 * S(T * 5); q.hat.position.y += abs(pop) * 0.5; q.hat.rotation.z = pop * 0.6;
      const wave = (a) => { q.haL.rotation.z = -0.5 - a * S(T * 13); q.haR.rotation.z = 0.5 - a * S(T * 13 + 1); }; wave(go > 0.3 ? 0.7 : 0.3);
      if (in_ < 2) { /* how he comes */
        const n = in_ < 0.3 ? 0 : in_ < 0.65 ? 1 : in_ < 1 ? 2 : 3, f = cl((in_ - 1.45) / 0.4); A.s.big ||= [0.02, 0]; if (A.b < n) { A.b = n; g.snd('quake'); sing(g, o, 'thump'); shake(g, o, 0.8 + n * 0.5); X.ring(o.vx, o.vz, 2 + n, 400, n > 2 ? GOLD : P); kick(A, 'big', 4); } let z = spr(A, 'big', [0.02, 1.7, 3, 4.6][n], dt, 260, 15);
        if (f > 0) { if (A.b < 4) { A.b = 4; sing(g, o, 'puff'); sing(g, o, 'squeak', 9); } z = mix(4.6, 1, ease(f)); u.G.position.x += S(f * 16) * 0.7 * (1 - f); u.G.rotation.y += f * 2 * PI; u.G.rotation.z = S(f * 19) * 0.5 * (1 - f); if (f < 1 && rnd() < dt * 40) X.puff(u.G.position.x, 1.4 * z, u.G.position.z, [P, '#c8b8ff'], 1, 0.4, 3, 1); if (A.b < 5 && f >= 1) { A.b = 5; sing(g, o, 'boop', 7); talk(g, o, 'TREMBLE!', 1200); } } u.G.scale.multiplyScalar(Math.max(0.02, z)); return [Math.min(4.3, 0.95 * z), 0];
      }
      if (k === 'climb' || (k === 'fall' && v < 0.5)) {
        const a = k === 'fall' ? 1 : ease(v / 0.7), b = S(T * 2.6) * 0.05 + spr(A, 'sway', 0, dt, 26, 1.6) * 0.16, st = S(o.ph * 0.7) * go, e = T - (A.kick ?? -9), te = (A.ke || 1100) / 1000, up = e < te ? Math.min(1, e * 2.2) : e < te + 0.15 ? 1 - (e - te) / 0.15 : 0, y = 3.36 * a; tw.visible = true; tw.scale.set(1, Math.max(0.05, a), 1); q.stL.rotation.x = st * 0.35 - up; q.stR.rotation.x = -st * 0.35; q.coat.rotation.y = 0.08 * st; q.slL.rotation.set(-up * 1.4, 0, 0.35 + 0.15 * S(T * 3)); q.slR.rotation.z = -0.35 - 0.15 * S(T * 3 + 1);
        const lean = b + (k === 'fall' ? A.dir * 0.25 * ease(v / 0.5) : 0); tw.rotation.z = lean; q.tim.position.set(-S(b) * y, C(b) * y + 0.16, 0); q.tim.rotation.z = -b * 0.6; q.ftL.visible = q.ftR.visible = k === 'fall'; if (k === 'fall') { /* a moment first */ wave(2); q.head.rotation.set(0.35, 0, 0); q.ftL.position.z += S(T * 30) * 0.12; q.ftR.position.z -= S(T * 30) * 0.12; } else wave(0.9); H = 0.95 + y;
      } else if (k === 'fall') {
        const f = v - 0.5, th = Math.min(PI / 2 - 0.12, 0.25 + f * f * 9), d = cl(f / 0.42), j = th > 1.44 ? Math.exp(-(f - 0.38) * 6) * abs(S((f - 0.38) * 16)) * 0.3 : 0; tw.visible = v < 2.5; tw.rotation.z = A.dir * th; tw.position.y = j + 0.1; tw.scale.setScalar(v > 2.2 ? Math.max(0.05, 1 - (v - 2.2) / 0.3) : 1); q.tim.position.y = 0.16 + 3.36 * (1 - d * d); H = 0.95 + 3.3 * (1 - d * d);
        if (d < 1) { q.tim.rotation.y = f * 16; wave(2.4); } else {
          if (A.land !== A.n) { A.land = A.n; g.snd('quake'); sing(g, o, 'pop!'); sing(g, o, 'boing', 4); shake(g, o, 1.5); X.puff(o.vx, 0.2, o.vz, ['#c98b4d', P, '#7a48e0'], 14, 0.45, 5.5, 1.5); }
          const s = 1 + 0.35 * Math.exp(-(f - 0.42) * 7) * C((f - 0.42) * 22); q.tim.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); q.head.rotation.z = 0.35 * S(T * 7); q.head.position.x = 0.05 * C(T * 7); stars(g, o, 1.25, dt);
        }
      }
      q.tim.scale.y *= 1 + pop * 0.25; return [H, 0];
    },
    /** The last part. */
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, A = d.o.m, y = d.y0 ??= Math.max(0, (A.top || 1) - 0.95), a = ease((t - 0.3) / 0.25), fall = Math.max(0, y - t * t * 14); q.tower.visible = fall > 0 && y > 1; q.tower.rotation.z = t * 2; if (A.b2 < 1) { A.b2 = 1; talk(g, d.o, 'I’ll be back. BIGGER!', 1500); } q.tim.position.y = 0.16 + fall; q.hat.scale.setScalar(1 + a * 0.75); q.hat.position.y = mix(0.38, 1.1, hop(cl(t / 0.5))) - ease((t - 0.45) / 0.18) * 0.86;
      if (t > 0.65) { if (A.b2 < 2) { A.b2 = 2; sing(g, d.o, 'pop!'); } q.tim.position.y = 0.05 + fall + abs(S(t * 13)) * 0.13; const r = t - 0.8; if (r > 0) { u.G.position.x += C(d.yaw) * r * r * 5; u.G.position.z -= S(d.yaw) * r * r * 5; u.G.rotation.z = 0.2 * S(t * 26); if (rnd() < dt * 14) sing(g, d.o, 'pat', 6, 0.4); } q.haL.visible = q.haR.visible = false; } return t > 1.9;
    },
  },
  // ---------- Auntie Splat ----------
  '17': {
    face: [2, 1.05, 0], off: ['cart', 'armL', 'armR', 'cr1', 'cr2', 'cr3', 'mask'],
    parts: (() => {
      const cream = '#fffbe8', arm = (k) => { k.add(cap(0.12, 0.5), '#ff8fb8', 0, -0.28).add(tor(0.13, 0.04).rotateX(PI / 2), P, 0, -0.55).add(ball(0.15), SKIN, 0, -0.68); };
      return {
        body: [0, 0, 0.12, 0, (k) => { k.add(cyl(0.34, 0.78, 1.15), '#ff8fb8', 0, 0.55).add(ball(0.46).scale(1.1, 0.9, 0.85), '#ff8fb8', 0, 1.2).add(cyl(0.3, 0.55, 0.85).scale(1, 1, 0.5), P, 0, 0.55, 0.5).add(ball(0.32).scale(1, 0.8, 0.4), P, 0, 1.15, 0.34); for (let i = 0; i < 9; i++) k.add(ball(0.13), P, S(i * 0.698) * 0.74, 0.02, C(i * 0.698) * 0.74); for (const w of [-1, 1]) k.add(ball(0.2).scale(1, 0.6, 1.5), RED, w * 0.25, -0.05, 0.5); }],
        head: ['body', 0, 1.56, 0.05, (k) => { k.add(ball(0.46).scale(1.08, 0.95, 0.95), SKIN, 0, 0.3).add(ball(0.5).scale(1.06, 0.8, 0.9), '#c9c2e8', 0, 0.5, -0.12).add(ball(0.27), '#c9c2e8', 0, 0.98, -0.08).add(cap(0.025, 0.6).rotateZ(1.2), GOLD, 0, 1, -0.08); for (const w of [-1, 1]) { eye(k, w * 0.18, 0.34, 0.4, 0.12, 0, -0.02); k.add(tor(0.16, 0.028), RED, w * 0.18, 0.34, 0.47).add(cone(0.05, 0.18, 4).rotateZ(-w * 0.9), RED, w * 0.38, 0.45, 0.46).add(ball(0.07), GOLD, w * 0.5, 0.14, 0.02).add(ball(0.09).scale(1, 0.7, 0.4), '#ff8fb8', w * 0.32, 0.12, 0.38); } k.add(ball(0.08), SKIN, 0, 0.22, 0.48); }],
        jaw: ['head', 0, 0.07, 0.42, (k) => k.add(ball(0.13).scale(1.3, 0.7, 0.5), RED).add(ball(0.08).scale(1.3, 0.5, 0.5), '#3a1230', 0, 0, 0.045)],
        cr1: ['head', 0, 0.02, 0.3, (k) => { for (const w of [-1, 0, 1]) k.add(ball(0.17), cream, w * 0.2, -abs(w) * -0.05, 0.05 - abs(w) * 0.05); k.add(ball(0.14), cream, 0, -0.17, 0.02); }], cr2: ['head', 0, 0.85, 0, (k) => { for (let i = 0; i < 6; i++) k.add(ball(0.2), cream, S(i * 1.047) * 0.3, 0, C(i * 1.047) * 0.3); k.add(ball(0.3), cream, 0, 0.18); }], cr3: ['head', 0, 1.2, 0, (k) => k.add(cone(0.24, 0.42), cream, 0, 0.12).add(ball(0.13), RED, 0, 0.4).add(cap(0.015, 0.16).rotateZ(-0.4), '#3b8f3f', 0.04, 0.56)],
        mask: ['head', 0, 0.28, 0.42, (k) => { k.add(ball(0.4).scale(1.15, 1, 0.45), cream); for (let i = 0; i < 7; i++) k.add(ball(0.12 + (i % 3) * 0.03, 8, 6), cream, S(i * 0.9) * 0.4, C(i * 0.9) * 0.34, 0.03); k.add(ball(0.09), RED, 0.05, 0.1, 0.2); for (const w of [-1, 1]) k.add(ball(0.055), K, w * 0.16, 0.05, 0.17); }],
        armL: ['body', 0.44, 1.3, 0.08, arm], armR: ['body', -0.44, 1.3, 0.08, arm], pie: ['armR', 0, -0.9, 0, (k) => pieShape(k)],
        cart: [0, 0, 0, 1.05, (k) => { for (const y of [0.42, 0.95]) k.add(box(1.7, 0.08, 0.72, 0.03), GOLD, 0, y).add(box(1.55, 0.05, 0.62, 0.02), P, 0, y + 0.05); for (const w of [-1, 1]) for (const z of [-1, 1]) k.add(cyl(0.035, 0.035, 1.05, 6), GOLD, w * 0.8, 0.65, z * 0.3).add(cyl(0.16, 0.16, 0.07).rotateX(PI / 2), K, w * 0.72, 0.16, z * 0.36); k.add(ball(0.2), '#37c8f0', 0.55, 1.18).add(cone(0.05, 0.26).rotateZ(-1), '#37c8f0', 0.8, 1.22).add(ball(0.06), GOLD, 0.55, 1.4); for (const x of [-0.5, 0, 0.5]) pieShape(k, x, 0.52); pieShape(k, -0.45, 1.05); }],
      };
    })(),
    hit(g, o, A) { sing(g, o, A.do === 'pied' || A.do === 'oops' ? 'bonk' : 'squeak', (A.hits % 5) * 2 - 4, 0.8); kick(A, 'pop', 5); },
    act(g, o, A) {
      const X = g.fx, h = 2.2 * g.sizeOf(), splat = () => { A.cream = Math.min(4, (A.cream || 0) + 1); g.snd('splat'); sing(g, o, 'slip'); X.puff(o.vx, h, o.vz, [WHITE, '#ffd9ea'], 14, 0.34, 5, 2); X.lumps(o.vx, h, o.vz, 0, 0, [WHITE], 5, 4); kick(A, 'pop', 9); };
      if (A.do === 'wind') { sing(g, o, 'steam'); if (A.hits % 2) talk(g, o, one(o, ['Try some pie!', 'Open wide!', 'More pie, dear?']), 1100); } if (A.do === 'pied') { splat(); talk(g, o, one(o, ['MY RECIPE!', 'Who did that?', 'Tasty, though!']), 1500); } if (A.do === 'oops') { splat(); sing(g, o, 'pop!'); talk(g, o, one(o, ['Oh, crumbs!', 'Wrong way up!']), 1300); } if (A.do === 'more') { splat(); A.do = A.was; A.t = g.T; }
      if (A.do === 'return') { A.do = A.was; const q = g.mon.get(A.e.of); if (q?.pie) { q.pie.back = { t: g.T, x: q.vx, y: q.y, z: q.vz }; q.noAim = true; g.snd('bounce'); X.star(q.vx, q.y, q.vz, [GOLD, '#ffffff'], 1.5); if (!g.who(A.e.who)) g.pop(q.vx, q.y + 0.5, q.vz, 'Return to sender!', 'gold'); } }
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, k = A.do, in_ = T - o.born, w = S(o.ph), pop = spr(A, 'pop', 0, dt, 300, 10), wet = k === 'pied' || k === 'oops', up = spr(A, 'up', k === 'wind' && v < 0.62 ? 1 : 0, dt, 200, 14), n = A.cream || 0; q.pie.visible = k === 'wind' && v < 0.6 && up > 0.1; q.mask.visible = wet; q.cr1.visible = n > 0 && !wet; q.cr2.visible = n > 1; q.cr3.visible = n > 2;
      q.body.rotation.z = w * 0.06 * (0.5 + go); q.body.position.y += abs(w) * 0.05; q.body.scale.y = 1 - pop * 0.12; q.head.rotation.z = -w * 0.08 + pop * 0.15; q.jaw.scale.y = 0.6 + (T - (A.said ?? -9) < 1.2 ? abs(S(T * 16)) * 1.3 : 0); q.armL.rotation.x = -1.15; q.armR.rotation.x = -1.15 - up * 2; q.armL.rotation.z = 0.25; q.armR.rotation.z = -0.25; q.cart.rotation.z = w * 0.015 * go;
      if (wet) { const e = v < 0.25 ? 1 - v / 0.25 : 0; q.body.rotation.x = -0.35 * e; q.body.rotation.y = 0.5 * S(v * 3.2); q.armL.rotation.set(-1.7, 0, 0.7 + 0.5 * S(v * 11)); q.armR.rotation.set(-1.7, 0, -0.7 - 0.5 * S(v * 11 + 1.5)); q.body.position.x = 0.35 * S(v * 3.2); stars(g, o, 2.7, dt); q.mask.scale.y = 1 + 0.1 * pop; if (k === 'oops' && v < 0.5) { q.cr2.visible = true; } }
      if (in_ < 1.8) { /* how she comes */ const a = ease(in_ / 1.25), c = C(A.yaw), s = S(A.yaw), x = -7 * (1 - a) * g.sizeOf(); u.G.position.x += c * x; u.G.position.z -= s * x; u.G.rotation.y += (PI / 2) * (1 - ease((in_ - 0.8) / 0.45)); q.cart.rotation.z += 0.03 * S(in_ * 50) * (1 - a); if (A.b < 4 && in_ > A.b * 0.24) { sing(g, o, 'note', [0, 4, 7, 12][A.b]); A.b++; } if (A.b < 5 && in_ > 1.3) { A.b = 5; sing(g, o, 'bell'); talk(g, o, 'Tea time!', 1300); } }
      return [2.75, 0];
    },
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, A = d.o.m; q.pie.visible = false; q.mask.visible = t < 0.9; q.cr1.visible = q.cr2.visible = q.cr3.visible = true; q.armL.rotation.x = -1.15; q.armR.rotation.x = t < 0.9 ? -0.6 : -2.2 - 0.2 * S(t * 16); q.armR.rotation.z = -0.1; if (A.b2 < 1) { A.b2 = 1; kick(A, 'pop', 8); } if (A.b2 < 2 && t > 0.75) { A.b2 = 2; sing(g, d.o, 'slip'); talk(g, d.o, 'Mmm. Needs salt.', 1300); } q.head.rotation.x = t > 0.6 && t < 1.2 ? 0.2 * S(t * 14) : 0;
      const r = Math.max(0, t - 1.6); if (r) { q.body.position.y += 0.55; q.body.position.z = 0.9; u.G.rotation.y += PI / 2 * ease(r / 0.3); const x = r * r * 9; u.G.position.x += C(d.yaw) * x; u.G.position.z -= S(d.yaw) * x; u.G.rotation.z = -0.12; if (A.b2 < 3) { A.b2 = 3; g.snd('whoosh'); } } return t > 2.6;
    },
  },
  // ---------- Grandma Doom ----------
  '21': {
    face: [1.62, 1.25, 0], off: ['ride', 'armL', 'armR'], drives: true,
    parts: (() => { const wheel = (r) => (k) => { k.add(cyl(r, r, 0.22, 18).rotateZ(PI / 2), K).add(cyl(r * 0.62, r * 0.62, 0.25, 14).rotateZ(PI / 2), GOLD).add(box(0.27, r * 1.1, 0.08, 0.02), RED).add(box(0.27, 0.08, r * 1.1, 0.02), RED); }, arm = (k) => { k.add(cap(0.1, 0.42), '#7a48e0', 0, -0.24).add(ball(0.12), SKIN, 0, -0.55); }; return {
      ride: [0, 0, 0.1, 0, (k) => { k.add(box(0.85, 0.2, 1.8, 0.09), RED, 0, 0.32).add(box(0.72, 0.62, 0.16, 0.08), RED, 0, 0.98, -0.62).add(box(0.72, 0.16, 0.6, 0.07), K, 0, 0.7, -0.35).add(cyl(0.05, 0.05, 1.05).rotateX(-0.25), P, 0, 0.82, 0.72).add(cap(0.045, 0.75).rotateZ(PI / 2), K, 0, 1.3, 0.6).add(box(0.7, 0.4, 0.42, 0.06), '#c98b4d', 0, 0.98, 1.02).add(ball(0.13).scale(1, 1, 0.6), '#fff36b', 0, 0.62, 0.98).add(cyl(0.02, 0.02, 1.7, 5), P, -0.38, 1.5, -0.66).add(cone(0.16, 0.42, 3).rotateZ(-PI / 2), GOLD, -0.6, 2.22, -0.66); k.add(ball(0.2), '#ff8a1f', 0, 1.28, 1.02); for (const w of [-1, 1]) k.add(cone(0.07, 0.16, 5), '#ff8a1f', w * 0.11, 1.48, 1.02).add(ball(0.05), WHITE, w * 0.075, 1.31, 1.18).add(ball(0.025), K, w * 0.075, 1.31, 1.22); }],
      wL: [0, 0.52, 0.34, -0.55, wheel(0.34)], wR: [0, -0.52, 0.34, -0.55, wheel(0.34)], wF: [0, 0, 0.28, 0.85, wheel(0.28)],
      body: [0, 0, 0.75, -0.3, (k) => k.add(ball(0.42).scale(1, 1.1, 0.85), '#7a48e0', 0, 0.35).add(cap(0.13, 0.4).rotateX(PI / 2), '#7a48e0', 0.17, 0.12, 0.35).add(cap(0.13, 0.4).rotateX(PI / 2), '#7a48e0', -0.17, 0.12, 0.35).add(ball(0.14).scale(1, 0.7, 1.4), '#ff8fb8', 0.17, 0.02, 0.72).add(ball(0.14).scale(1, 0.7, 1.4), '#ff8fb8', -0.17, 0.02, 0.72).add(tor(0.26, 0.08).rotateX(PI / 2), '#39e07a', 0, 0.72, 0.05)],
      head: ['body', 0, 0.8, 0.1, (k) => { k.add(ball(0.36).scale(1.05, 0.95, 0.95), SKIN, 0, 0.22).add(ball(0.06), SKIN, 0, 0.16, 0.37).add(box(0.66, 0.2, 0.16, 0.08), K, 0, 0.3, 0.27); for (const w of [-1, 1]) { k.add(ball(0.12).scale(1, 1, 0.5), '#8fe0ff', w * 0.15, 0.3, 0.35).add(ball(0.05), K, w * 0.13, 0.29, 0.41); } for (let i = 0; i < 9; i++) { const a = i * 0.698; k.add(cap(0.085, 0.13).rotateZ(PI / 2).rotateY(a), i % 2 ? '#ff5af0' : '#ff8fb8', S(a) * 0.27, 0.5 + (i % 2) * 0.05, C(a) * 0.25 - 0.06); } k.add(ball(0.17), '#ff8fb8', 0, 0.62, -0.05); }],
      jaw: ['head', 0, 0.02, 0.28, (k) => { k.add(ball(0.15).scale(1.15, 0.75, 0.6), '#3a1230'); for (const w of [-1, 0, 1]) k.add(box(0.07, 0.08, 0.05, 0.02), WHITE, w * 0.08, 0.05, 0.08).add(box(0.07, 0.07, 0.05, 0.02), WHITE, w * 0.08, -0.06, 0.08); }],
      armL: ['body', 0.38, 0.55, 0.1, arm], armR: ['body', -0.38, 0.55, 0.1, arm], bag: ['armR', 0, -0.72, 0, (k) => k.add(box(0.5, 0.36, 0.2, 0.08), '#37c8f0', 0, -0.18).add(tor(0.14, 0.03), GOLD, 0, 0.04).add(ball(0.05), GOLD, 0, -0.05, 0.12)],
    }; })(),
    hit(g, o, A) { sing(g, o, A.do === 'spin' ? 'boing' : 'yip', (A.hits % 5) * 2 - 3, 0.8); kick(A, 'pop', 5); },
    act(g, o, A) {
      if (A.do === 'spin') { g.snd('mega'); sing(g, o, 'squeak', -8); talk(g, o, one(o, ['WHEEEE!', 'Do it again!', 'I’m FLYING!']), 1900); } if (A.do === 'horn') { const e = A.e; g.snd('horn'); g.fx.lane(e.x, e.z, e.dx, e.dz, e.l, 0.9, '#ff3b2e', e.ms / 1000); talk(g, o, one(o, ['Out of my way!', 'No brakes!', 'Mind your toes!']), 1100); g.word(g.inp === 'hand' ? 'Duck!' : 'Step aside!', 'hot small', 900); } if (A.do === 'dash') g.snd('whoosh'); if (A.do === 'beep') { shake(g, o, 1.2); sing(g, o, 'bonk'); A.bp = 0; }
      if (A.do === 'bowl') { A.do = A.was; const c = A.e.c, q = g.mon.get(A.e.of); if (q) { g.launch(q); q.hit = 1; } g.snd('smash'); g.fx.star(o.vx, 1, o.vz, [GOLD, '#fff'], 1.6); g.pop(o.vx, 2.4, o.vz, c > 2 ? 'Strike!' : ['', 'Oops!', 'Sorry, dear!'][c], 'gold'); }
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, k = A.do, in_ = T - o.born, pop = spr(A, 'pop', 0, dt, 300, 10), roll = (A.roll = (A.roll || 0) + dt * (k === 'beep' ? -5 : 11 * Math.max(go, k === 'spin' || k === 'horn' ? 1 : 0))), jig = (k === 'horn' ? 0.03 : 0.012) * S(T * 44); q.wL.rotation.x = q.wR.rotation.x = q.wF.rotation.x = roll; q.ride.position.y += jig; q.body.position.y += jig * 2 + abs(pop) * 0.2; q.body.scale.y = 1 - pop * 0.1; q.jaw.scale.y = 0.6 + 0.6 * abs(S(T * (k === 'spin' ? 12 : 7))); q.head.rotation.y = cl(wrap(A.look - A.yaw), -1.25, 1.25); q.head.rotation.z = 0.05 * S(T * 8);
      q.armL.rotation.set(-1.35, 0, 0.1); q.armR.rotation.set(-1.35, 0, -0.1); q.bag.visible = k === 'dash' || k === 'spin' || (k === 'beep' && v < 0.5); if (k === 'dash') { q.armR.rotation.x = -2.9; u.G.rotation.x = -0.12; } if (k === 'beep') { q.armR.rotation.x = -2.9 + 2.2 * ease(v / 0.2); if (v > 0.5 && v > 0.5 + A.bp * 0.5) { A.bp++; sing(g, o, 'cuckoo', 9, 0.7); g.pop(o.vx, 2.5, o.vz, 'Beep!'); } }
      if (k === 'spin') { u.G.rotation.y += v * 8.5; u.G.rotation.z = 0.16; q.armL.rotation.x = q.armR.rotation.x = -3 + 0.3 * S(T * 15); q.wL.position.y += 0.1; if (rnd() < dt * 22) g.fx.puff(o.vx + S(v * 8.5) * 0.7, 0.2, o.vz + C(v * 8.5) * 0.7, [P, '#c8b8ff'], 1, 0.45, 2, 1); } else if (A.was === 'spin' && v < 0.4) u.G.rotation.y += (2.7 * 8.5 % (2 * PI)) * (1 - ease(v / 0.4));
      if (go > 0.7 && k !== 'spin' && rnd() < dt * 12) g.fx.puff(o.vx - S(A.yaw), 0.4, o.vz - C(A.yaw), ['#8a94d8', P], 1, 0.35, 1.5, 1);
      if (in_ < 1.7) { /* how she comes */ const a = in_ / 0.6, c = C(A.look), s = S(A.look), x = in_ < 0.6 ? mix(-10, 3, a) : mix(3, 0, ease((in_ - 0.75) / 0.7)); u.G.position.x += c * x; u.G.position.z -= s * x; u.G.rotation.y = A.look + PI / 2 - (in_ > 0.6 && in_ < 0.9 ? 0.5 * S((in_ - 0.6) / 0.3 * PI) : 0); q.head.rotation.y = -1.2; if (A.b < 1) { A.b = 1; g.snd('horn'); g.snd('whoosh'); } if (A.b < 2 && in_ > 0.6) { A.b = 2; g.snd('smash'); shake(g, o, 1.5); sing(g, o, 'squeak', -9); } if (A.b < 5 && in_ > 0.8 + A.b * 0.14) { A.b++; sing(g, o, 'cuckoo', 9, 0.7); } }
      return [2.2, 0];
    },
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, A = d.o.m, r = Math.max(0, t - 0.55), y = r * r * 9; if (A.b2 < 1) { A.b2 = 1; talk(g, d.o, 'AGAIN! AGAIN!', 1700); } if (A.b2 < 2 && r) { A.b2 = 2; g.snd('launch'); shake(g, d.o, 1.2); g.fx.boom(d.x, 0.4, d.z, [P, RED, GOLD], 1); } u.G.position.y = y; u.G.rotation.y += t * 8.5; u.G.rotation.z = 0.16 + 0.1 * S(t * 9); q.armL.rotation.x = q.armR.rotation.x = -3; q.jaw.scale.y = 1.4; g.flyAt = { x: d.x, y: y + 1.2, z: d.z, t: g.T }; if (r && rnd() < dt * 50) g.fx.puff(d.x, y, d.z, [P, '#ffb35a', '#ffffff'], 1, 0.5, 2, 0, 0, 1, 0.7); return t > 1.75;
    },
  },
  // ---------- DJ Drool ----------
  '23': {
    face: [2.12, 1.05, 0], off: ['desk', 'spL', 'spR', 'armL', 'armR'],
    parts: (() => { const box_ = (k) => { k.add(box(0.95, 1.9, 0.8, 0.07), '#2c2a4a', 0, 0.95).add(tor(0.33, 0.05), '#ff5af0', 0, 0.55, 0.42).add(tor(0.22, 0.04), '#37c8f0', 0, 1.42, 0.42); }, arm = (k) => { k.add(cap(0.12, 0.5), '#37c8f0', 0, -0.28).add(ball(0.17), WHITE, 0, -0.66); }, cone_ = (r, c) => (k) => { k.add(ball(r).scale(1, 1, 0.35), c).add(ball(r * 0.4), K, 0, 0, r * 0.25); }, disc = (k) => { k.add(cyl(0.36, 0.36, 0.05), K).add(cyl(0.13, 0.13, 0.06), RED).add(box(0.1, 0.07, 0.3, 0.02), WHITE, 0.18, 0, 0); }; return {
      desk: [0, 0, 0, 0.45, (k) => { k.add(box(1.75, 0.95, 0.75, 0.08), '#7a48e0', 0, 0.55).add(box(1.95, 0.12, 0.95, 0.04), P, 0, 1.06).add(box(1.4, 0.6, 0.06, 0.03), K, 0, 0.56, 0.38); for (const w of [-1, 1]) k.add(cyl(0.12, 0.12, 0.12).rotateX(PI / 2), GOLD, w * 0.7, 0.1, 0.3); }],
      ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`e${i}`, ['desk', (i - 2) * 0.25, 0.3, 0.42, (k) => k.add(box(0.17, 0.5, 0.03, 0.01), ['#ff5af0', GOLD, '#7dff5a', '#37c8f0', RED][i], 0, 0.25)]])),
      dL: ['desk', 0.48, 1.16, 0, disc], dR: ['desk', -0.48, 1.16, 0, disc],
      spL: [0, 1.38, 0, 0.1, box_], loL: ['spL', 0, 0.55, 0.4, cone_(0.29, '#c8b8ff')], hiL: ['spL', 0, 1.42, 0.4, cone_(0.18, '#c8b8ff')], spR: [0, -1.38, 0, 0.1, box_], loR: ['spR', 0, 0.55, 0.4, cone_(0.29, '#c8b8ff')], hiR: ['spR', 0, 1.42, 0.4, cone_(0.18, '#c8b8ff')],
      body: [0, 0, 0.9, -0.25, (k) => k.add(ball(0.5).scale(1, 1.1, 0.8), '#37c8f0', 0, 0.25).add(tor(0.27, 0.05).rotateX(1.2), GOLD, 0, 0.52, 0.2).add(ball(0.13).scale(1, 1, 0.4), GOLD, 0, 0.28, 0.44)],
      head: ['body', 0, 0.72, 0.05, (k) => { k.add(ball(0.5).scale(1.1, 0.9, 0.95), '#b06cf0', 0, 0.38); for (const w of [-1, 1]) k.add(cyl(0.24, 0.24, 0.2).rotateZ(PI / 2), '#ff5af0', w * 0.58, 0.4).add(cone(0.22, 0.12, 3).rotateX(PI / 2).rotateZ(w * 0.2), GOLD, w * 0.2, 0.5, 0.48).add(box(0.36, 0.26, 0.06, 0.03), '#ff5af0', w * 0.21, 0.5, 0.45).add(box(0.27, 0.17, 0.07, 0.03), K, w * 0.21, 0.5, 0.47); k.add(tor(0.6, 0.06, PI), '#ff5af0', 0, 0.42).add(cap(0.05, 0.3).rotateX(-0.5), '#7dff5a', 0, 1, -0.05).add(cap(0.05, 0.25).rotateZ(0.5), '#7dff5a', 0.13, 0.95, -0.05).add(cap(0.05, 0.25).rotateZ(-0.5), '#7dff5a', -0.13, 0.95, -0.05); }],
      jaw: ['head', 0, 0.15, 0.36, (k) => k.add(ball(0.22).scale(1.3, 0.6, 0.6), '#3a1230').add(box(0.17, 0.42, 0.08, 0.04), '#ff4f9a', 0.03, -0.18, 0.13).add(ball(0.07).scale(0.8, 1.7, 0.8), '#8fe0ff', 0.05, -0.48, 0.15)],
      armL: ['body', 0.5, 0.55, 0.1, arm], armR: ['body', -0.5, 0.55, 0.1, arm],
    }; })(),
    hit(g, o, A) { sing(g, o, A.do === 'stuck' ? 'bonk' : 'knock', (A.hits % 5) * 2, 0.8); kick(A, A.n % 2 ? 'pR' : 'pL', 5); },
    act(g, o, A) {
      if (A.do === 'stuck') { A.side = A.n % 2 ? 1 : -1; g.snd('smash'); sing(g, o, 'wring'); sing(g, o, 'burp', -5); talk(g, o, one(o, ['Wi-wi-wi-wicked!', 'My t-t-t-tune!', 'Dro-dro-dro-drop!']), 2100); const r = 1.38 * A.side * g.sizeOf(); g.fx.puff(o.vx + C(A.yaw) * r, 1.4, o.vz - S(A.yaw) * r, ['#ffffff', '#ffb35a', K], 14, 0.4, 4, 2); } if (A.do === 'back') { sing(g, o, 'note', 12); if (A.hits % 2) talk(g, o, one(o, ['Louder!', 'Remix!', 'Hands up!']), 1000); }
      if (A.do === 'bass') { const e = A.e; A.do = A.was; g.fx.ring(e.x, e.z, e.r, e.ms, '#ff3b2e', true); if (A.bass === g.T) return; talk(g, o, 'Drop the bass!', 1000); A.bass = g.T; setTimeout(() => { if (g.over || o.gone) return; g.snd('quake'); sing(g, o, 'burp', -9); shake(g, o, 1.4); g.fx.ring(e.x, e.z, e.r * 1.6, 380, '#ff5af0'); }, e.ms); }
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, stuck = A.do === 'stuck', in_ = T - o.born, b = g.beat * (1 + 0.0 * A.n), pulse = stuck ? 0 : Math.exp(-(b % 1) * 5), pL = spr(A, 'pL', 0, dt, 300, 9), pR = spr(A, 'pR', 0, dt, 300, 9), tick = stuck ? Math.floor(v * 5) % 2 : 0, w = S(b * PI); A.music = !stuck; o.spots = stuck ? [] : A.n % 2 ? [SPK[1], SPK[0]] : SPK;
      for (let i = 0; i < 5; i++) q[`e${i}`].scale.y = stuck ? 0.12 : 0.25 + 0.75 * abs(S(b * PI * (i % 2 ? 1 : 0.5) + i * 1.3)); q.dL.rotation.y = q.dR.rotation.y = stuck ? tick * 0.35 : T * 5; for (const n of ['loL', 'loR', 'hiL', 'hiR']) q[n].scale.setScalar(1 + 0.22 * pulse); q.body.position.y += stuck ? tick * 0.05 : 0.16 * abs(w); q.head.rotation.z = stuck ? 0.3 + tick * 0.12 : 0.2 * w; q.head.rotation.x = stuck ? 0.1 : 0.2 * pulse; q.jaw.scale.y = stuck ? 0.8 + tick * 0.5 : 0.8 + 0.4 * pulse;
      const big = T - (A.bass ?? -9) < 1.15; q.armL.rotation.set(big ? -3 : stuck ? -2.6 + tick * 0.3 : -1.1 - 0.35 * S(T * 9), 0, 0.2); q.armR.rotation.set(big ? -3 : w > 0 && !stuck ? -2.8 : -1.1, 0, -0.2); for (const [n, s, p] of [['spL', 1, pL], ['spR', -1, pR]]) { const out = A.n > (s > 0 ? 1 : 0); q[n].rotation.z = p * 0.12 - (out ? s * 0.22 : 0); q[n].position.y = 0.12 * pulse * (out ? 0.3 : 1); q[n].scale.y = 1 - 0.05 * pulse; if (out && rnd() < dt * 5) g.fx.puff(o.vx + C(A.yaw) * 1.38 * s, 2, o.vz - S(A.yaw) * 1.38 * s, ['#8a94d8', '#c8b8ff'], 1, 0.4, 0.8, 1.5, 0, -1, 1); }
      if (!stuck && rnd() < dt * 4) g.fx.puff(o.vx, 2.7, o.vz, ['#ff5af0', '#7dff5a', '#37c8f0'], 1, 0.3, 3, 2, 3, 1, 1); if (stuck) stars(g, o, 2.9, dt);
      if (in_ < 1.8) { /* how he comes */ const a = (t) => { const x = cl((in_ - t) / 0.35); return -3 * (1 - x) + 0.5 * hop(x); }; q.desk.position.y = a(0.1); q.spL.position.y = a(0.45); q.spR.position.y = a(0.75); q.body.position.y += a(1.1); if (A.b < 4 && in_ > 0.3 + A.b * 0.33) { A.b++; sing(g, o, A.b > 3 ? 'boop' : 'thump'); shake(g, o, 0.9); g.fx.ring(o.vx, o.vz, 1.5 + A.b * 0.5, 300, '#ff5af0'); if (A.b > 3) talk(g, o, 'Make some noise!', 1300); } }
      return [2.75, 0];
    },
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, A = d.o.m, r = Math.max(0, t - 0.9); if (A.b2 < 1) { A.b2 = 1; talk(g, d.o, 'Thank you! Good ni-ni-ni …', 1800); } if (A.b2 < 2 + Math.floor(t * 6)) { A.b2++; if (t < 1) sing(g, d.o, 'note', 12 - A.b2 * 3); } q.body.rotation.x = 0.7 * hop(t / 0.8); q.dL.rotation.y = q.dR.rotation.y = -t * 6; for (let i = 0; i < 5; i++) q[`e${i}`].scale.y = Math.max(0.05, 1 - t); q.spL.rotation.z = -Math.min(1.5, t * t * 3); q.spR.rotation.z = Math.min(1.5, Math.max(0, t - 0.2) ** 2 * 3); q.desk.position.y = q.body.position.y = 0; q.body.position.y = 0.9; for (const n of ['desk', 'spL', 'spR', 'body']) q[n].position.y -= r * r * 4.5; if (r) q.armL.rotation.x = q.armR.rotation.x = -3 + 0.3 * S(t * 14); return t > 1.8;
    },
  },
  // ---------- Sir Bites-a-Lot ----------
  '19': {
    face: [2.06, 1.1, 0], off: ['armL', 'armR', 'teddy'],
    parts: (() => { const pj = '#ff9ccf', st = '#c9d3e6', sd = '#8a94b8', leg = (k) => k.add(cap(0.13, 0.4), pj, 0, -0.32), slip = (k) => { k.add(ball(0.2).scale(1, 0.75, 1.4), '#ffffff', 0, -0.68, 0.1); for (const w of [-1, 1]) k.add(cap(0.045, 0.2), '#ffffff', w * 0.07, -0.45, 0.24).add(cap(0.025, 0.15), '#ff8fb8', w * 0.07, -0.45, 0.275); k.add(ball(0.03), K, 0.06, -0.66, 0.38).add(ball(0.03), K, -0.06, -0.66, 0.38); }, plate = (k) => k.add(cyl(0.24, 0.2, 0.62), st, 0, -0.32).add(ball(0.24), sd, 0, -0.08).add(box(0.36, 0.24, 0.6, 0.08), sd, 0, -0.7, 0.12), arm = (k) => { k.add(cap(0.11, 0.5), pj, 0, -0.28).add(ball(0.15), SKIN, 0, -0.64); }, pad = (k) => k.add(ball(0.32).scale(1.1, 0.8, 1), sd, 0, 0.02).add(cyl(0.17, 0.17, 0.42), st, 0, -0.38).add(cone(0.07, 0.24), GOLD, 0, 0.36); return {
      legL: [0, 0.27, 0.8, 0, leg], legR: [0, -0.27, 0.8, 0, leg], slL: ['legL', 0, 0, 0, slip], slR: ['legR', 0, 0, 0, slip], plL: ['legL', 0, 0, 0, plate], plR: ['legR', 0, 0, 0, plate],
      body: [0, 0, 0.8, 0, (k) => { k.add(ball(0.42).scale(1, 1.25, 0.8), pj, 0, 0.42); for (const [x, y] of [[-0.18, 0.3], [0.17, 0.45], [-0.08, 0.62], [0.12, 0.15]]) k.add(ball(0.075).scale(1.2, 0.9, 0.5), '#ffd21f', x, y, 0.32).add(ball(0.05), '#ffd21f', x + 0.06, y + 0.08, 0.33).add(cone(0.02, 0.06, 5).rotateZ(-PI / 2), '#ff7a2e', x + 0.13, y + 0.08, 0.34); k.add(tor(0.2, 0.05).rotateX(PI / 2), WHITE, 0, 0.9); }],
      chest: ['body', 0, 0, 0, (k) => k.add(ball(0.6).scale(1.05, 1, 0.8), st, 0, 0.5).add(cyl(0.5, 0.58, 0.25).scale(1, 1, 0.8), sd, 0, 0.05).add(box(0.12, 0.7, 0.1, 0.03), RED, 0, 0.5, 0.47).add(box(0.5, 0.12, 0.1, 0.03), RED, 0, 0.6, 0.46)],
      head: ['body', 0, 0.98, 0.04, (k) => { k.add(ball(0.32).scale(1.05, 1, 0.95), SKIN, 0, 0.25); for (const w of [-1, 1]) { eye(k, w * 0.13, 0.3, 0.25, 0.115, 0, -0.02); k.add(ball(0.1).scale(0.5, 1, 0.8), SKIN, w * 0.34, 0.24); } k.add(ball(0.07), RED, 0, 0.2, 0.34); }],
      cap: ['head', 0, 0.45, 0, (k) => k.add(ball(0.33).scale(1.05, 0.7, 1), '#8fb6ff', 0, 0.03).add(tor(0.31, 0.06).rotateX(PI / 2), WHITE).add(cone(0.22, 0.55).rotateZ(-0.9), '#8fb6ff', 0.24, 0.27).add(ball(0.1), WHITE, 0.52, 0.36)],
      jaw: ['head', 0, 0.06, 0.24, (k) => { k.add(ball(0.13).scale(1.3, 0.7, 0.6), '#3a1230'); for (const w of [-1, 1]) k.add(cone(0.035, 0.12, 5).rotateX(PI), WHITE, w * 0.08, 0.03, 0.07); }],
      helm: ['head', 0, 0.26, 0, (k) => { k.add(cyl(0.46, 0.5, 0.75), st).add(ball(0.46).scale(1, 0.6, 1), st, 0, 0.36).add(tor(0.49, 0.05).rotateX(PI / 2), GOLD, 0, -0.32).add(box(0.72, 0.12, 0.2, 0.03), K, 0, 0.08, 0.4); for (const w of [-1, 0, 1]) k.add(box(0.05, 0.24, 0.06, 0.02), K, w * 0.16, -0.18, 0.47); for (let i = 0; i < 5; i++) k.add(ball(0.16 - i * 0.012, 8, 6), RED, 0, 0.72 + S(i * 0.7) * 0.16, 0.12 - i * 0.17); }],
      armL: ['body', 0.45, 0.76, 0.05, arm], armR: ['body', -0.45, 0.76, 0.05, arm], paL: ['armL', 0, 0, 0, pad], paR: ['armR', 0, 0, 0, pad],
      shield: ['armL', 0.02, -0.62, 0.16, (k) => k.add(cyl(0.52, 0.52, 0.1).rotateX(PI / 2), RED).add(tor(0.5, 0.06), GOLD).add(ball(0.14).scale(1, 1, 0.6), GOLD, 0, 0, 0.07).add(box(0.12, 0.86, 0.06, 0.02), WHITE, 0, 0, 0.04)],
      teddy: ['armL', 0, -0.78, 0.18, (k) => { k.add(ball(0.19), '#c98b4d').add(ball(0.17), '#c98b4d', 0, 0.27); for (const w of [-1, 1]) k.add(ball(0.07), '#c98b4d', w * 0.13, 0.4).add(ball(0.08), '#c98b4d', w * 0.18, 0.05, 0.05).add(ball(0.025), K, w * 0.06, 0.3, 0.15); }],
      sword: ['armR', 0, -0.66, 0.02, (k) => k.add(cyl(0.05, 0.05, 0.35), '#8a5a35').add(ball(0.09), GOLD, 0, 0.2).add(box(0.62, 0.1, 0.14, 0.03), GOLD, 0, -0.2).add(box(0.3, 1.55, 0.08, 0.02), '#eef4ff', 0, -1).add(cone(0.21, 0.3, 4).rotateX(PI), '#eef4ff', 0, -1.9)],
    }; })(),
    hit(g, o, A) { const bare = A.n > 1; sing(g, o, bare ? 'squeak' : 'bell', bare ? (A.hits % 5) * 2 : 7 + (A.hits % 3) * 2, bare ? 0.8 : 0.5); kick(A, 'pop', 5); },
    act(g, o, A) {
      if (A.do === 'clank' || A.do === 'jam') { A.off = g.T; g.snd('parry'); sing(g, o, 'pop!'); if (A.n < 5) g.fx.star(o.vx, 2, o.vz, ['#c9d3e6', GOLD], 1.6); talk(g, o, one(o, A.do === 'jam' ? ['It’s stuck!', 'Give it back!', 'Stupid sword!'] : [['My helmet!', 'Don’t look!'], ['My helmet!', 'Don’t look!'], ['Those are DUCKS.', 'It’s laundry day!'], ['My slippers!', 'So cosy.'], ['Teddy stays!', 'Shoo!']][Math.min(4, A.n)]), 1500); }
      if (A.do === 'swing') { const e = A.e; g.snd('whoosh'); talk(g, o, one(o, ['Have at thee!', 'Prepare to … oof!', 'En garde!']), 1000); g.fx.ring(e.x, e.z, e.r, e.ms, '#ff3b2e', true); setTimeout(() => { if (g.over || o.gone) return; g.snd('quake'); shake(g, o, 1.7); g.fx.ring(e.x, e.z, e.r * 1.3, 320, P); g.fx.puff(e.x, 0.2, e.z, ['#c98b4d', P], 12, 0.4, 5, 1.4); }, e.ms); }
    },
    pose(g, o, u, A, dt, go) {
      const q = u.q, T = g.T, v = T - A.t, k = A.do, in_ = T - o.born, w = S(o.ph), n = A.n, pop = spr(A, 'pop', 0, dt, 300, 10), up = spr(A, 'up', k === 'swing' && v < A.e.ms / 1000 - 0.2 ? 1 : 0, dt, 60, 10), down = spr(A, 'down', k === 'jam' || (k === 'swing' && v >= A.e.ms / 1000 - 0.2) ? 1 : 0, dt, 260, 20), f = T - (A.off ?? -9);
      q.legL.rotation.x = w * 0.6 * go; q.legR.rotation.x = -w * 0.6 * go; q.body.rotation.z = w * 0.06 * (0.4 + go) - up * 0.12 * S(T * 9); q.body.rotation.x = -up * 0.2 + down * 0.3; q.body.position.y += abs(w) * 0.05 * go; q.body.scale.y = 1 - pop * 0.1; q.head.rotation.z = 0.07 * S(T * 4) + pop * 0.2; q.jaw.scale.y = 0.6 + (T - (A.said ?? -9) < 1.3 ? abs(S(T * 15)) : 0); q.armL.rotation.set(-1.25, 0, 0.25); q.armR.rotation.set(mix(-0.9, -2.9, up) - down * 0.35, 0, -0.15); q.sword.rotation.x = mix(-0.9, 0, up) + down * 0.35; q.teddy.visible = false; q.slL.visible = q.slR.visible = n > 2; q.shield.rotation.x = 1.25;
      if (k === 'jam') { const y = abs(S(v * 7)); q.legL.rotation.x = -0.5 - y * 0.4; q.legR.rotation.x = 0.4 + y * 0.3; q.body.position.y += y * 0.14; q.body.rotation.x -= y * 0.25; stars(g, o, 2.5, dt); }
      const drop = (i, m, s) => { if (n < i) return; if (n === i && f < 0.75) { const z = f / 0.75; m.position.x += s * z * 1.9; m.position.y += 2.2 * hop(z * 0.62) - z * z * 1.6; m.position.z += z * 0.8; m.rotation.x += z * 7; m.rotation.z += s * z * 5; } else m.visible = false; }; drop(1, q.helm, 1); drop(2, q.chest, -1); drop(2, q.paL, 1); drop(2, q.paR, -1); drop(3, q.plL, 1); drop(3, q.plR, -1); drop(4, q.shield, 1); q.cap.visible = n > 0; if (n > 3) { q.teddy.visible = f > 0.3; } if (n > 2 && !k.length) q.body.rotation.y = 0.3 * S(T * 9);
      if (in_ < 1.8) { /* how he comes */ const a = ease(in_ / 1.1); u.G.position.x -= S(A.yaw) * 5 * (1 - a); u.G.position.z -= C(A.yaw) * 5 * (1 - a); q.legL.rotation.x = 0.9 * S(in_ * 14) * (1 - a); q.legR.rotation.x = -q.legL.rotation.x; q.armR.rotation.x = -2.6 * ease((in_ - 0.9) / 0.2) - 0.4; q.sword.rotation.x = 0; q.helm.position.y += in_ < 1.3 ? 0.42 : 0.42 * (1 - ease((in_ - 1.3) / 0.1)); q.helm.rotation.x = in_ < 1.3 ? -0.45 : 0; if (A.b < 1) { A.b = 1; g.snd('fanfare'); } if (A.b < 6 && in_ > A.b * 0.2) { A.b++; sing(g, o, 'thump', 0, 0.6); } if (A.b < 7 && in_ > 1.35) { A.b = 7; g.snd('parry'); kick(A, 'pop', 9); talk(g, o, 'I bite … a lot!', 1300); } }
      return [2.6, 0];
    },
    bye(g, d, u, dt) {
      const q = u.q, t = d.t, A = d.o.m, a = ease((t - 0.5) / 0.4); for (const n of ['helm', 'chest', 'paL', 'paR', 'plL', 'plR', 'shield', 'sword']) q[n].visible = false; q.armL.rotation.x = -1.3; q.armR.rotation.x = -2.4 * hop(cl(t / 0.9)) - 0.3; q.jaw.scale.y = 0.6 + 2 * hop(cl(t / 0.8)); if (A.b2 < 1) { A.b2 = 1; g.app.audio.toy?.('yawn', { vol: 0.8, secs: 0.8 }); talk(g, d.o, 'Past my bedtime.', 1300); } if (A.b2 < 2 && t > 0.85) { A.b2 = 2; sing(g, d.o, 'thump'); sing(g, d.o, 'snore'); }
      u.G.rotation.order = 'YXZ'; u.G.rotation.x = 0; q.body.rotation.x = 0; u.G.rotation.z = a * 1.45; u.G.position.y = a * 0.25; q.legL.rotation.x = -0.9 * a; q.legR.rotation.x = -0.7 * a; q.body.scale.setScalar(1 + (t > 0.9 ? 0.06 * S(t * 5) : 0)); if (t > 1 && rnd() < dt * 4) g.pop(d.x, 1.4, d.z, 'Zzz'); return t > 2.3;
    },
  },
};

const mine = (o) => o.m && CAST[o.kind];
function build(g, kind) { const B = g.mini_; if (B.u[kind]) return B.u[kind]; const u = B.u[kind] = puppet(CAST[kind].parts, B.mat); B.grp.add(u.G); return u; }
/** His portrait for the bar with his name. */
function face(g, kind) {
  const l = g.F.pics ||= {}, u = build(g, kind); if (l[`f${kind}`]) return; const [y, s, x] = CAST[kind].face, r = new THREE.Group(); rest(u); u.G.visible = true; for (const n of CAST[kind].off || []) u.q[n].visible = false; u.G.position.set(-(x || 0), 1.84 - y * s, 0); u.G.rotation.set(0, 0.2, 0); u.G.scale.setScalar(s); r.add(u.G);
  try { l[`f${kind}`] = g.W.portrait({ root: r }, 'head', 176); } catch {} u.G.visible = false; g.mini_.grp.add(u.G);
}

/** A pie in the air: high and slow on the way out, flat and fast on the way back. */
function flying(g, o, h, dt) {
  const B = g.mini_, l = B.pies ||= [0, 1, 2].map(() => { const k = new Clay(); pieShape(k); const m = new THREE.Mesh(k.done(), B.mat); m.userData.noInk = true; m.castShadow = m.receiveShadow = m.frustumCulled = false; B.grp.add(m); return m; }), Q = o.pie, m = l.find((w) => !w.visible), s = g.sizeOf(); let y; if (Q.back) { const D = g.star_, u = cl((g.T - Q.back.t) / PIES.back); o.vx = mix(Q.back.x, D ? D.vx : Q.x, u); o.vz = mix(Q.back.z, D ? D.vz : Q.z, u); y = mix(Q.back.y, 2 * s, u) + 0.5 * hop(u); } else { const u = cl((g.T - Q.t) / Q.T); o.vx = mix(Q.x, Q.ax, u); o.vz = mix(Q.z, Q.az, u); y = mix(2.2 * s, 0.7, u) + 1.7 * hop(u); }
  o.y = y; if (m) { m.visible = true; m.position.set(o.vx, y, o.vz); m.rotation.set(Q.back ? g.T * 9 : 0.45 + 0.2 * S(g.T * 6), g.T * 4, 0.15); m.scale.setScalar(1.7 * s); } h.shade(o.vx, o.vz, 0.5); return true;
}

/** Now! */
const WEAK = new Set(['peek', 'spin', 'fall', 'pied', 'oops', 'beep', 'stuck', 'jam', 'clank']);
export const hooks = {
  open(g) {
    const grp = new THREE.Group(), B = g.mini_ = { grp, mat: toy(new THREE.BufferGeometry()).material, u: {} }; g.g.add(grp); if (g.duel || g.train) return;
    /* one after the other, whenever there is nothing else to do */ const l = Object.keys(CAST).map(Number), idle = window.requestIdleCallback || ((f) => setTimeout(f, 250)), next = () => { if (g.gone || g.mini_ !== B || !l.length) return; face(g, l.shift()); idle(next, { timeout: 5000 }); }; idle(next, { timeout: 5000 });
  },
  close(g) { const B = g.mini_; if (!B) return; B.grp.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material !== B.mat) o.material.dispose(); } }); B.mat.dispose(); B.grp.removeFromParent(); g.mini_ = null; },
  born(g, o, m) { if (o.kind === PIE && g.mini_) { o.pie = { t: g.T, x: m.x, z: m.z, ax: m.ax, az: m.az, T: m.ms / 1000 }; o.nodance = true; g.snd('whoosh'); g.fx.ring(m.ax, m.az, PIES.r, m.ms, '#ff3b2e', true); return; } if (!CAST[o.kind] || o.kind < STAR || !g.mini_) return; g.star_ = o; face(g, o.kind); o.k = { ...o.k }; o.m = { do: '', was: '', t: g.T, n: 0, b: 0, b2: 0, hits: 0, s: {}, e: null, top: o.k.h, yaw: Math.atan2(g.me.x - m.x, g.me.z - m.z), lips: { id: o.id, talks: true, vx: m.x, vz: m.z, y: 0 } }; o.nodance = true; },
  /** His name comes when he is here, not over his entrance. And while he says something, nobody else does. */
  hush(g, t, cls, l) { if (cls === 'folk') { /* one line about him, and it is his */ const D = g.star_, on = D?.m && g.mon.get(D.id) === D; if (on ? t !== `mini${D.kind}` : /^mini\d/.test(t)) return true; } const o = g.bossO, A = o?.m; if (cls === 'card mini' && g.star_?.m && !g.star_.m.card) return true; return A && g.T - (A.said ?? -9) < 1.2 && l > 0 && l < 3 && (/^(Warm|On f|Unst)/.test(t) || !/hot|bad|gold|folk|good/.test(cls)) ? true : undefined; },
  on_mini(g, m) {
    if (m.do === 'keep') { if (!g.who(m.who)) g.keep_ = m.what; return; } const o = g.mon.get(m.id), A = o?.m; if (!A) return; A.was = A.do; A.do = m.do; A.t = g.T; A.e = m; if (m.n !== undefined) A.n = m.n;
    if (m.do === 'fury') { A.fury = true; A.do = ''; g.snd('mega'); sing(g, o, 'steam'); sing(g, o, 'grumble', -6); shake(g, o, 1.6); kick(A, 'pop', 9); g.fx.ring(o.vx, o.vz, 2.6, 420, '#ff3b2e'); return; }
    if (m.do === 'rush' || m.do === 'horn') { A.lane = Math.atan2(m.dx, m.dz); if (m.do === 'rush') { sing(g, o, 'steam'); g.fx.lane(m.x, m.z, m.dx, m.dz, m.l, 1, '#ff3b2e', m.ms / 1000 + 0.3); g.word(g.inp === 'hand' ? 'Duck!' : 'Step aside!', 'hot small', 900); } } if (m.do === 'go') { g.snd('whoosh'); return; }
    if (m.r && !A.told) { A.told = 1; g.word(g.inp === 'hand' ? 'Duck!' : 'Step aside!', 'hot small', 900); }
    if (WEAK.has(m.do)) g.fx.ring(o.vx, o.vz, 1.7, 420, GOLD); CAST[o.kind].act(g, o, A);
  },
  begin(g) { const B = g.mini_; if (!B) return; for (const k in B.u) B.u[k].G.visible = false; if (B.pies) for (const m of B.pies) m.visible = false; },
  /** The camera tips back a little for tall ones. */
  look(g, o, K_) { return mine(o) && o.m.top > 2.4 ? [o.m.top * g.sizeOf(), K_, 0.4] : undefined; },
  pose(g, o, P_, dt, h) {
    if (o.pie) return flying(g, o, h, dt); if (!mine(o)) { const D = g.star_; if (D?.kind === 23 && D.m.music && g.mon.get(D.id) === D && !o.k.boss && !o.k.part && !o.air && !o.box) { /* while he plays, everybody dances */ const b = g.beat; P_.y += abs(S(b * PI)) * 0.35; P_.tip += S(b * PI) * 0.22; } return undefined; } const A = o.m, u = build(g, o.kind), s = g.sizeOf(), cast = CAST[o.kind], X = g.fx; o.pend.length = 0; /* only the referee knows how much he still has in him */ if (o.hit > (A.hw || 0) + 0.1) { A.hits++; if (!(o.safeT > g.T)) cast.hit(g, o, A); } A.hw = o.hit;
    const mv = Math.hypot(o.vx - (A.x ?? o.vx), o.vz - (A.z ?? o.vz)) / Math.max(dt, 1e-3); A.go = mix(A.go || 0, cl(mv / 1.4), Math.min(1, dt * 7)); A.look = Math.atan2(g.me.x - o.vx, g.me.z - o.vz); A.yaw += wrap((cast.drives && mv > 1 && A.do !== 'beep' && A.do !== 'spin' ? Math.atan2(o.vx - A.x, o.vz - A.z) : A.look) - A.yaw) * Math.min(1, dt * (cast.drives ? 9 : 6)); if (A.do === 'rush' || A.do === 'go' || A.do === 'horn' || A.do === 'dash') A.yaw = A.lane ?? A.yaw;
    A.x = o.vx; A.z = o.vz; if (A.later && A.card && g.T >= A.card + 1.1) { const l = A.later; A.later = null; talk(g, o, ...l); } if (!A.card && g.T > o.safeT - 0.25) { A.card = g.T; g.card(titleOf(o.kind), 'Mini boss', 'mini', 1150); } rest(u); u.G.visible = true; u.G.position.set(o.vx, P_.y, o.vz); u.G.rotation.set(0, A.yaw, 0); u.G.scale.setScalar(s); const [H, y] = cast.pose(g, o, u, A, dt, A.go), f = 1 - o.hit * 0.05, tilt = (o.kind === 20 ? o.spots = A.do === 'climb' && g.T - A.t > 0.7 ? LEGS : NONE : o.kind === 21 ? o.spots = A.do === 'horn' ? WHEEL : NONE : 0, spr(A, 'tilt', A.do === 'go' ? 0.3 : A.do === 'rush' ? -0.16 : 0, dt)); u.G.rotation.x += tilt; if (A.do === 'rush') u.G.position.x += 0.05 * S(g.T * 45); if ((A.fury || A.do === 'rush') && rnd() < dt * 4) X.puff(o.vx, H * 0.95 * s, o.vz, ['#ffffff', '#ffb35a'], 1, 0.32, 1, 2.2, 0, -1, 0.8); if (A.do === 'go' && rnd() < dt * 26) X.puff(o.vx, 0.2, o.vz, ['#c98b4d', P], 1, 0.42, 2.4, 1); if ((A.do === 'peek' || A.do === 'spin' || A.do === 'beep') && o.kind !== 23) stars(g, o, H * s + 0.1, dt); u.G.scale.x /= f; u.G.scale.y *= f; if (o.st === 2) { u.G.rotation.z += S(g.T * 40) * 0.015; if (rnd() < dt * 14) X.puff(o.vx, H * 0.6, o.vz, ['#bdf3ff', '#fff'], 1, 0.3, 1.4); }
    o.yaw = A.yaw; o.y = P_.y + y * s; o.k.h = A.top = H; A.lips.vx = o.vx; A.lips.vz = o.vz; A.lips.y = Math.max(0, H * s - 2.2); if (o.spots[0]) { /* the thin ring on what he does not like */ const w = g.weakAt(o), r = X.sore.visible ? X.sore2 : X.sore; if (w.seen && !r.visible) { r.visible = true; r.position.set(w.x, w.y, w.z); r.scale.setScalar(w.r * (0.9 + g.soreK * 0.2)); r.material.uniforms.k.value = g.soreK; r.material.uniforms.f.value = 1; } } h.shade(o.vx, o.vz, (H > 2 ? 1.25 : 0.55) * s); return true;
  },
  /** The last part of each one. */
  ending(g, o, m, w) {
    if (!mine(o)) return undefined; const u = build(g, o.kind), cast = CAST[o.kind], s = g.sizeOf(), d = { o, x: o.vx, z: o.vz, t: 0, yaw: o.m.yaw, play: null }; g.snd('fanfare'); g.star_ = null; o.m.gone = true; g.slowmo(0.35); g.W.confetti.emit({ at: { x: d.x, y: 1.6, z: d.z }, n: 40, colors: [GOLD, '#ff4f9a', '#37c8f0', '#7dff5a'], size: 0.17, speed: 5, up: 5, life: 1.6, shape: 3, gravity: 7, drag: 1 });
    d.play = (q, h, dt) => { rest(u); u.G.visible = true; u.G.position.set(d.x, 0, d.z); u.G.rotation.set(0, d.yaw, 0); u.G.scale.setScalar(s); const end = cast.bye(g, d, u, dt); if (!d.said && (end || d.t > 1.9)) { d.said = true; const [w, i] = g.keep_ || []; g.keep_ = null; if (w === 'gun') g.newGun(i); else if (w === 'perk') g.word(PERKS[i].name, 'gold', 1700, PERKS[i].say); else if (w === 'up') { g.snd('mega'); g.word('Super-sized!', 'gold', 1700, `Your ${GUNS[i].name} is mega now`); } else g.word(`Bye, ${titleOf(o.kind)}!`, 'gold', 1300, w ? `+${i}` : ''); } h.shade(u.G.position.x, u.G.position.z, 0.8 * s); if (end) { u.G.visible = false; g.fx.puff(u.G.position.x, 0.4, u.G.position.z, [P, GOLD, '#ffffff'], 9, 0.35, 4); sing(g, o, 'pop!'); } return end; }; g.dead.push(d); return true;
  },
};
