// The pictures for shared/arenafoes.js: how everybody comes in, looks at you, walks, strikes and answers to where he is hit, and the four who joined them. The bending itself is in src/arenawalk.js.
import * as THREE from 'three';
import { ink } from './ink.js';
import { Clay, K, P, bit, cube, cyl, eye } from './fair.js';
import { ball, box } from './avatar.js';
import { GUARD, PUSH } from '../shared/arenafoes.js';

const S = Math.sin, C = Math.cos, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = (a) => Math.atan2(S(a), C(a)), ease = (u) => u * u * (3 - 2 * u), pick = (l) => l[Math.floor(Math.random() * l.length)];
/** in: seconds of coming in, nose, spin, hop: seconds of an answer to a hit, wait: seconds until the next one, look: how far the head turns alone, far: beyond this nobody hears a step. */
const MOVE = { in: 1, nose: 0.62, spin: 0.5, hop: 0.75, wait: 0.55, look: 0.95, far: 10, calm: 0.4 };
export const NECK = [0.98, 1.4, 1.36, 1.06];

// ---------- figures ----------
/** What belongs to every body: two hats that only show when he wears one. at: how high, how big, where the neck is. */
export function hatsOn(k, at) {
  if (!at) return; const [y, s] = at, z = y > 2.3 ? 0.2 : 0; for (const [part, i, t] of [[9, 2, 0.12], [10, 3, -0.12]]) { const g = bit(i), n = g.getAttribute('position').count; g.scale(s, s, s).rotateZ(t).translate(0, y, z); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1)); k.l.push(g); } k.part = 0;
}
/** The same body without its hats, for a portrait. */
export function bare(g, kind) { if (kind > 3) return g; const p = g.getAttribute('part'); let n = 0; while (n < p.count && p.getX(n) < 8.5) n++; const b = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) b.setAttribute(k, g.getAttribute(k)); b.setDrawRange(0, n); return b; }
const legs = (k, x, h, r, c, shoe, w = 0.16) => { k.part = 4; for (const s of [-1, 1]) k.add(cyl(r, r * 1.1, h, 8), c, s * x, h / 2 + 0.08).add(ball(w, 10, 8).scale(1, 0.62, 1.6), shoe, s * x, 0.09, 0.08); };
const arms = (k, f) => { for (const s of [-1, 1]) { k.part = s > 0 ? 1 : 2; f(s); } }, bar = (r, l) => cyl(r, r, l, 8).rotateX(1.5708);
const SHAPES = {
  12: (k) => { // the one who hides behind somebody: a round one with enormous flat hands and a woolly hat
    legs(k, 0.17, 0.32, 0.07, '#5a4a9a', '#3a2a5a', 0.13); k.part = 0; k.add(ball(0.42, 16, 12).scale(1, 0.95, 0.88), '#b9a2ff', 0, 0.68).add(ball(0.3, 12, 9).scale(1, 0.95, 0.5), '#e4d9ff', 0, 0.62, 0.23).add(box(0.13, 0.13, 0.05, 0.02).rotateZ(0.4), '#ffc91f', 0.16, 0.5, 0.36);
    arms(k, (s) => { k.add(bar(0.055, 0.34), '#b9a2ff', s * 0.36, 0.86, 0.18).add(box(0.27, 0.34, 0.1, 0.05), '#ff8a1f', s * 0.33, 0.9, 0.44); for (const q of [-1, 0, 1]) k.add(ball(0.055, 8, 6).scale(1, 1.6, 0.8), '#ff8a1f', s * 0.33 + q * 0.085, 1.09, 0.44); });
    k.part = 3; k.add(ball(0.36, 16, 12).scale(1.05, 0.9, 0.95), '#b9a2ff', 0, 1.14); eye(k, -0.14, 1.2, 0.27, 0.125, 0.045, 0); eye(k, 0.14, 1.2, 0.27, 0.125, 0.045, 0); for (const s of [-1, 1]) k.add(box(0.2, 0.05, 0.06, 0.02).rotateZ(-s * 0.28), '#5a4a9a', s * 0.15, 1.34, 0.32);
    k.add(ball(0.385, 16, 8).scale(1.04, 0.6, 0.98), '#37c8a0', 0, 1.36, -0.03).add(new THREE.TorusGeometry(0.34, 0.065, 8, 20).rotateX(1.5708), P, 0, 1.32, -0.02).add(ball(0.12, 9, 7), P, 0, 1.63, -0.04); k.part = 5; k.add(box(0.22, 0.07, 0.08, 0.03), '#5a2a5a', 0.02, 1.0, 0.31);
  },
  13: (k) => { // the goalkeeper: long, knock-kneed, two mitts as big as he is wide
    legs(k, 0.19, 0.56, 0.075, '#fff1d6', K); for (const s of [-1, 1]) k.add(cyl(0.1, 0.1, 0.28, 9), '#ffc91f', s * 0.19, 0.27); k.part = 0; k.add(cyl(0.27, 0.32, 0.3, 12), '#f4402c', 0, 0.68).add(cyl(0.3, 0.27, 0.56, 12), '#37c8f0', 0, 1.04).add(cube(0.07, 0.3, 0.03), '#fffbe8', 0.02, 1.08, 0.3);
    arms(k, (s) => { k.add(bar(0.07, 0.42), '#37c8f0', s * 0.4, 1.3, 0.2).add(ball(0.3, 14, 11).scale(0.95, 1.08, 0.5), '#c98b4d', s * 0.42, 1.36, 0.56).add(ball(0.17, 10, 8).scale(1, 1.1, 0.4), '#7a4a2a', s * 0.42, 1.36, 0.69); for (const q of [-1.1, -0.35, 0.35, 1.1]) k.add(ball(0.09, 8, 6).scale(1, 1.7, 0.9).rotateZ(-q * 0.5), '#d9a05c', s * 0.42 + S(q * 0.5) * 0.31, 1.36 + C(q * 0.5) * 0.32, 0.56); });
    k.part = 3; k.add(ball(0.32, 15, 12).scale(0.95, 1.12, 0.92), '#ffd9a0', 0, 1.72); eye(k, -0.13, 1.8, 0.24, 0.115, 0.02); eye(k, 0.13, 1.8, 0.24, 0.115, -0.02); k.add(ball(0.09, 9, 7), '#ff8a6a', 0, 1.68, 0.32).add(ball(0.33, 15, 8).scale(1, 0.6, 0.96), '#f4402c', 0, 1.94, -0.01).add(box(0.36, 0.05, 0.28, 0.02), '#f4402c', 0, 1.94, 0.34);
    k.part = 5; k.add(box(0.26, 0.08, 0.08, 0.03), '#5a1433', 0, 1.53, 0.25).add(box(0.2, 0.05, 0.05, 0.01), '#fffbe8', 0, 1.56, 0.28);
  },
  14: (k) => { // the one with the cold: a nose, a scarf, and somebody behind them
    legs(k, 0.17, 0.5, 0.085, '#6a7fa8', '#8a4a6a'); k.part = 0; k.add(cyl(0.25, 0.4, 0.92, 14), '#a9c7e8', 0, 0.94); for (const y of [0.72, 0.95]) k.add(ball(0.05, 8, 6), '#f4402c', 0, y, 0.37 - (y - 0.7) * 0.2); k.add(new THREE.TorusGeometry(0.27, 0.12, 9, 20).rotateX(1.5708), '#ffc91f', 0, 1.36, 0.02).add(box(0.2, 0.5, 0.1, 0.04).rotateZ(-0.15), '#ffc91f', 0.2, 1.08, 0.32);
    arms(k, (s) => { k.add(bar(0.08, 0.44), '#a9c7e8', s * 0.36, 1.15, 0.2).add(ball(0.12, 10, 8), '#ffe0c8', s * 0.36, 1.15, 0.48); if (s > 0) k.add(box(0.3, 0.3, 0.03, 0.02).rotateZ(0.5), '#ffffff', 0.4, 1.02, 0.54); });
    k.part = 3; k.add(ball(0.38, 16, 12).scale(1, 0.98, 0.92), '#ffe0c8', 0, 1.7); eye(k, -0.17, 1.84, 0.27, 0.11, 0.03, -0.03); eye(k, 0.17, 1.84, 0.27, 0.11, -0.03, -0.03); for (const s of [-1, 1]) k.add(ball(0.12, 9, 7).scale(1.05, 0.5, 0.7), '#f2c4ae', s * 0.17, 1.92, 0.3).add(box(0.2, 0.05, 0.06, 0.02).rotateZ(-s * 0.4), '#8a5a3a', s * 0.19, 2.02, 0.31); for (let i = 0; i < 5; i++) k.add(ball(0.13, 8, 6), '#8a5a3a', (i - 2) * 0.13, 2.05 - Math.abs(i - 2) * 0.04, -0.08);
    k.part = 10; k.add(ball(0.17, 14, 11).scale(1.08, 1, 1), '#f4402c', 0, 1.66, 0.42).add(ball(0.045, 7, 5), '#ffd0c8', -0.06, 1.73, 0.56); k.part = 5; k.add(ball(0.11, 10, 7).scale(1.3, 0.8, 0.5), '#5a1433', 0, 1.46, 0.29);
  },
  15: (k) => { // the one with the sack
    legs(k, 0.14, 0.38, 0.06, '#3a2a5a', '#3a2a5a', 0.13); k.part = 0; k.add(cyl(0.22, 0.29, 0.56, 13), '#fff1d6', 0, 0.68); for (const y of [0.48, 0.64, 0.8]) k.add(cyl(0.287 - (y - 0.4) * 0.12, 0.297 - (y - 0.4) * 0.12, 0.08, 13), '#3a2a5a', 0, y); k.add(ball(0.3, 13, 10).scale(1, 1.1, 0.9), '#c98b4d', 0.05, 0.86, -0.38).add(box(0.14, 0.14, 0.04, 0.02).rotateY(3.14), '#ffc91f', 0.05, 0.86, -0.66);
    arms(k, (s) => k.add(bar(0.05, 0.36), '#fff1d6', s * 0.3, 0.92, 0.17).add(ball(0.1, 10, 8), '#8fd14f', s * 0.3, 0.92, 0.4));
    k.part = 3; k.add(ball(0.33, 16, 12).scale(1, 0.95, 0.94), '#8fd14f', 0, 1.24).add(ball(0.335, 16, 10).scale(1.02, 0.3, 0.97), K, 0, 1.3, 0.015); eye(k, -0.13, 1.3, 0.27, 0.1, 0.03); eye(k, 0.13, 1.3, 0.27, 0.1, 0.03); k.add(ball(0.335, 15, 8).scale(1.02, 0.6, 1), '#3a2a5a', 0, 1.44, -0.02).add(box(0.34, 0.05, 0.2, 0.02), '#3a2a5a', 0, 1.44, 0.3); k.part = 5; k.add(box(0.24, 0.07, 0.07, 0.03), '#fffbe8', 0.03, 1.07, 0.28);
  },
};
export const shape = (i, k) => SHAPES[i](k);
/** Eight more numbers for everybody: see src/arenawalk.js. */
export function joints(g, n) { const f = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; return { mo: f('mo'), mp: f('mp') }; }
/** j: the eight numbers in the order of src/arenawalk.js. Whoever has none simply walks. */
export function dress(k, i, ex) {
  const j = ex.j; if (j) { k.mo.setXYZW(i, j[0], j[1], j[2], j[3]); k.mp.setXYZW(i, j[4], j[5], j[6], j[7]); if (j[8] >= 0) k.st.setW(i, j[8]); } else { k.mo.setXYZW(i, 0, 0, 0, 1); k.mp.setXYZW(i, 0, 0, 0, 0); } if (ex.hat) k.ls.setX(i, (ex.lost || 0) + 256 * ex.hat);
}

// ---------- things they bring along ----------
const bin = () => { const k = new Clay().add(cyl(0.5, 0.42, 0.9, 16), '#8a94d8', 0, 0.45).add(new THREE.TorusGeometry(0.5, 0.05, 7, 20).rotateX(1.5708), '#c6cdfb', 0, 0.9); for (let i = 0; i < 8; i++) k.add(cube(0.06, 0.72, 0.05), '#6f7ac0', S(i * 0.785) * 0.47, 0.45, C(i * 0.785) * 0.47, i * 0.785); return k.done(); };
const lid = () => new Clay().add(ball(0.52, 16, 8).scale(1, 0.24, 1), '#c6cdfb').add(new THREE.TorusGeometry(0.11, 0.03, 6, 12), K, 0, 0.15).done();
const lift = () => { const k = new Clay().add(box(1.7, 0.3, 1.1, 0.05), '#ffc91f', 0, 2.6).add(box(1.7, 0.14, 1.1, 0.04), '#5a3fc0', 0, 0.07).add(cube(1.6, 2.4, 0.06), '#3a2a5a', 0, 1.3, -0.5); for (const s of [-1, 1]) k.add(cube(0.12, 2.4, 1.02), '#7a48e0', s * 0.79, 1.3).add(ball(0.08, 8, 6), s > 0 ? '#7dff5a' : '#f4402c', s * 0.3, 2.6, 0.57); return k.done(); };
const doors = () => { const k = new Clay().add(cube(0.74, 2.2, 0.06), '#c6cdfb', 0, 1.25); for (const y of [0.55, 1.25, 1.95]) k.add(cube(0.74, 0.05, 0.08), '#8a94d8', 0, y); return k.add(cube(0.05, 0.4, 0.1), K, 0.28, 1.3, 0.03).done(); };
const brolly = () => { const k = new Clay().add(cyl(0.025, 0.025, 1.1, 6), '#8a5a35', 0, 0.55); for (let i = 0; i < 8; i++) k.add(new THREE.SphereGeometry(0.85, 4, 6, i * 0.7854, 0.7854, 0, 1.2).scale(1, 0.75, 1), i % 2 ? '#fff1d6' : '#f4402c', 0, 0.6); return k.add(ball(0.05, 7, 5), '#ffc91f', 0, 1.27).done(); };
/** One metre long, from here to z = 1: it is stretched to fit. */
const ladder = () => { const k = new Clay(); for (const s of [-1, 1]) k.add(cube(0.08, 0.1, 1), '#ffb03a', s * 0.22, 0, 0.5); for (let i = 0; i < 9; i++) k.add(cyl(0.032, 0.032, 0.44, 6).rotateZ(1.5708), '#d9822a', 0, 0, 0.06 + i * 0.11); return k.done(); };
const loot = () => new Clay().add(box(0.46, 0.38, 0.46, 0.05), '#ff4f9a', 0, 0.19).add(cube(0.12, 0.4, 0.48), '#ffe14a', 0, 0.19).add(cube(0.48, 0.4, 0.12), '#ffe14a', 0, 0.19).add(ball(0.12, 9, 7).scale(1.3, 0.8, 0.7), '#ffe14a', -0.12, 0.46).add(ball(0.12, 9, 7).scale(1.3, 0.8, 0.7), '#ffe14a', 0.12, 0.46).done();
const shot = () => new Clay().add(ball(0.17, 13, 10), '#ffe14a').done();
/** One shape, a few copies, one draw, and none at all while nobody needs it. */
function some(g, geo, n) {
  const m = new THREE.InstancedMesh(geo, ink('#fff', { key: 'crate', vertexColors: true, noRim: true, paint: 'flatten_=.45;' }), n); m.frustumCulled = m.castShadow = m.receiveShadow = m.visible = false; m.userData.noInk = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); let i = 0;
  return { m, put: (mx) => { if (i < n) m.setMatrixAt(i++, mx); }, end: () => { m.visible = i > 0; m.count = i; if (i) m.instanceMatrix.needsUpdate = true; i = 0; } };
}
const THINGS = { bin: [bin, 8], lid: [lid, 8], lift: [lift, 4], door: [doors, 8], brolly: [brolly, 8], ladder: [ladder, 3], loot: [loot, 4], shot: [shot, 10] };
const kit = (g) => { if (g.foe_) return g.foe_; const B = g.foe_ = { o: new THREE.Object3D(), a: new THREE.Vector3(), l: [], lad: new Map(), t: {} }; B.o.rotation.order = 'YXZ'; for (const k in THINGS) B[k] = B.t[k] = some(g.g, THINGS[k][0](), THINGS[k][1]); return B; };
/** Puts one of them somewhere. */
function lay(B, what, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, sx = s, sz = s) { const o = B.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, s, sz); o.updateMatrix(); B[what].put(o.matrix); }
const calm = (g) => (g.W.calm ? MOVE.calm : 1), near = (g, o) => Math.hypot(o.vx - g.me.x, o.vz - g.me.z), hear = (g, o, n, semi = 0, v = 0.8) => { const l = cl(1.3 - near(g, o) / 13, 0, 1) * v; if (l > 0.03) g.app.audio.toy(n, { semi, vol: l }); };
/** Something funny is said: one at a time, and not by everybody. */
function says(g, o, l, ms = 1100, sure = false) { const B = g.foe_; if (!sure && g.T < (B.saidT || 0)) return; B.saidT = g.T + 2.6; g.yell(o, pick(l), ms); }

// ---------- coming in ----------
const GROUND = 1, BIN = 2, SKY = 3, LIFT = 4, WAYS = [[GROUND, BIN, LIFT, GROUND, SKY], [BIN, GROUND, SKY], [GROUND, LIFT], [SKY, GROUND], [], [SKY, LIFT, BIN], [], [], [], [], [], [], [GROUND, BIN], [LIFT, SKY], [LIFT, GROUND], [BIN]];
/** Both players see the same: it depends on his number. In a small world the things would be too large. */
const way = (g, o, m) => { const l = WAYS[o.kind]; return !l?.length || o.name || m.box || m.glad || g.law || g.dim === 4 || o.size > 1.3 ? 0 : l[o.id % l.length]; };
function enter(g, o, Q, j) {
  const E = o.way, u = g.T - o.born, B = g.foe_, T = MOVE.in, c = calm(g), s = g.sizeOf() * o.size; if (E.a === undefined) { E.a = Math.atan2(g.me.x - o.vx, g.me.z - o.vz); E.x = o.vx; E.z = o.vz; } const fx = S(E.a), fz = C(E.a), once = (n, at) => u > at && E.b < n && (E.b = n); let land = 0; j[8] = 1; o.foot = true;
  const thump = (at) => { if (once(9, at)) { hear(g, o, 'thump', o.kind === 1 ? 5 : 0, 0.6); g.fx.puff(o.vx, 0.12, o.vz, ['#c98b4d', '#fff1d6'], 5, 0.26, 2.8, 0.9); } land = u - at; };
  if (E.k === GROUND) { // two hands and two eyes first, a look round, and out
    const p = u < 0.16 ? 0.42 * ease(u / 0.16) : u < 0.5 ? 0.42 - 0.03 * S((u - 0.16) * 18) : mix(0.4, 1, ease(cl((u - 0.5) / 0.16, 0, 1))); j[8] = p; if (u < 0.5) { j[2] = 1.1 * S((u - 0.12) * 16) * c; o.at = 0.7; } else { o.at = u < 0.75 ? 0.9 : 0; const v = cl((u - 0.5) / 0.36, 0, 1); Q.y += 0.9 * 4 * v * (1 - v) * c; if (v < 1) Q.flat *= 1 + 0.2 * S(v * 3.14); } if (once(1, 0.02)) g.fx.puff(E.x, 0.1, E.z, ['#6a4a5e', '#8a6a7e'], 6, 0.26, 2.2, 2); thump(0.86);
  } else if (E.k === BIN) { // the lid goes up, he looks, the lid goes flying, and so does he
    const r = cl(u / 0.13, 0, 1), sink = cl((u - 1.5) / 0.3, 0, 1), k = 1.02 * s * (r + 0.25 * S(r * 3.14)) * (1 - sink), bx = E.x - fx * 0.95 * s, bz = E.z - fz * 0.95 * s, v = cl((u - 0.42) / 0.4, 0, 1), peep = u < 0.42 ? cl((u - 0.13) / 0.12, 0, 1) : 0, w = 0.05 * S(u * 60) * (u < 0.42 ? 1 : Math.exp(-(u - 0.42) * 8)); E.stay = 1.8;
    if (sink < 1) lay(B, 'bin', bx, 0, bz, E.a, k, 0, w * c); if (u < 0.42) { lay(B, 'lid', bx, (0.92 + 0.34 * peep) * k, bz, E.a, k, -0.25 * peep); j[8] = 0.36; o.vx = bx; o.vz = bz; Q.y += 0.38 * s * peep; } else { const q = u - 0.42; if (q < 0.9) lay(B, 'lid', bx - fx * 2.4 * q, 1.2 + 6 * q - 7 * q * q, bz - fz * 2.4 * q, E.a, s * cl((0.9 - q) * 4, 0, 1), -11 * q * c); o.vx = mix(bx, o.vx, ease(v)); o.vz = mix(bz, o.vz, ease(v)); if (v < 1) { Q.y += (1.15 * 4 * v * (1 - v) + 0.6 * (1 - v)) * s; Q.flat *= 1 + 0.22 * S(v * 3.14); Q.tip += 0.5 * S(v * 6.28) * c; o.at = o.kind === 5 ? 0.2 : 1; o.foot = false; } }
    if (once(1, 0.05)) hear(g, o, 'bonk', 0, 0.5); if (once(2, 0.42)) { hear(g, o, 'boing', 4, 0.6); g.fx.puff(bx, 1, bz, ['#8bf05a', '#fff1d6'], 5, 0.24, 2.6, 2.4); } thump(0.82);
  } else if (E.k === SKY) { // under an umbrella. The umbrella stays up there
    const v = cl(u / 0.86, 0, 1), y = 4.6 * (1 - v) ** 1.25, sw = S(u * 7 + o.id) * 0.2 * c, H = (o.k.h + 0.05) * s; E.stay = 1.7; Q.y += y; if (v < 1) { Q.tip += sw * 0.7; j[6] = -0.7; o.at = 1; o.foot = false; } const q = Math.max(0, u - 0.8); lay(B, 'brolly', o.vx - fx * q * 2, y + H + 3.4 * q * q * 2, o.vz - fz * q * 2, E.a, 1.05 * s * cl((1.7 - u) * 4, 0.01, 1), sw + q * 1.4 * c, sw); if (once(1, 0)) hear(g, o, 'whistle', 5, 0.25); thump(0.84);
  } else { // the lift stops too early
    const up = u < 0.2 ? 0.6 * ease(u / 0.2) : u < 0.85 ? 0.6 : u < 1.25 ? 0.6 + 0.4 * ease((u - 0.85) / 0.4) : Math.max(0, 1 - (u - 1.7) / 0.3), jam = u > 0.2 && u < 0.5 ? S((u - 0.2) * 40) * 0.05 * Math.exp(-(u - 0.2) * 7) : 0, open = cl((u - 0.3) / 0.12, 0, 1) * (1 - cl((u - 1.3) / 0.15, 0, 1)), v = cl((u - 0.42) / 0.42, 0, 1), k = s * 1.02, x = E.x - fx * 1.1 * s, z = E.z - fz * 1.1 * s, y = -2.85 * (1 - up) * k + jam; E.stay = 2;
    if (up > 0) { lay(B, 'lift', x, y, z, E.a, k, 0, jam * 0.7 * c); for (const q of [-1, 1]) { const w = q * (0.37 + 0.36 * open) * k; lay(B, 'door', x + fx * 0.5 * k + C(E.a) * w, y, z + fz * 0.5 * k - S(E.a) * w, E.a, k, 0, 0, k * (1 - 0.55 * open)); } }
    if (v < 1) { j[8] = 0.42 + 0.58 * ease(v); o.vx = mix(x, o.vx, ease(v)); o.vz = mix(z, o.vz, ease(v)); j[5] = 0.9 * S(cl(v * 1.2, 0, 1) * 3.14); j[3] = 1; o.ph += 0.22; } if (once(1, 0.02)) hear(g, o, 'creak', 0, 0.5); if (once(2, 0.21)) { hear(g, o, 'bonk', -3, 0.6); } if (once(3, 0.31)) g.app.audio.toy('bell', { semi: 3, vol: 0.35 * cl(1.3 - near(g, o) / 13, 0, 1) }); land = u - 0.84;
  }
  if (land > 0) { Q.flat *= 1 - 0.3 * Math.exp(-land * 9) * C(land * 24); } if (u > T) j[8] = -1; return u > (E.stay || T + 0.35);
}

// ---------- everybody, every picture ----------
/** An answer to a hit, by where it was. One at a time, so that he does something and does not only twitch. */
function answer(g, o, part, own) {
  const T = g.T; if (T < (o.ansT || 0) || o.air || o.pile || o.name || o.st === 5 || o.st === 7 || (o.way && T - o.born < MOVE.in)) { o.rv -= own ? 0 : 0.7; return; } const k = part === 1 ? 'nose' : part === 2 ? 'hop' : 'spin', A = o.ans ||= {}; A.k = k; A.t = T; A.s = o.id % 2 ? 1 : -1; o.ansT = T + MOVE[k] + MOVE.wait; if (own) hear(g, o, k === 'nose' ? 'yip' : k === 'hop' ? 'squeak' : 'whoosh', k === 'hop' ? 9 : 0, 0.3);
}
function answers(g, o, Q, j, dt) {
  const A = o.ans; if (!A?.k) return; const u = (g.T - A.t) / MOVE[A.k], c = calm(g); if (u >= 1) { A.k = ''; return; } const e = S(cl(u * 1.15, 0, 1) * 3.14), hold = cl(Math.min(u * 8, (1 - u) * 5), 0, 1);
  if (A.k === 'nose') { j[0] = hold; j[6] += 0.5 * e; Q.flat *= 1 - 0.1 * e; j[2] *= 1 - hold; if (o.kind !== 3) Q.y += Math.abs(S(u * 9.4)) * 0.09 * c; }
  else if (A.k === 'hop') { j[1] = A.s * hold; Q.y += Math.abs(S(u * 9.42)) * 0.24 * c; Q.tip += 0.1 * S(u * 9.42) * c; Q.flat *= 1 + 0.12 * S(u * 18.8) * c; }
  else { j[0] = -hold; A.y = A.s * 6.283 * ease(cl(u * 1.05, 0, 1)); if (!g.W.calm) o.yaw += A.y - (A.w || 0); A.w = u > 0.94 ? 0 : A.y; Q.flat *= 1 + 0.13 * e; }
}
const walkers = (o) => o.j && !o.box && !o.pile;
export const hooks = {
  shell,
  open(g) { kit(g); },
  close(g) { const B = g.foe_; if (!B) return; for (const q of Object.values(B.t)) { q.m.removeFromParent(); q.m.geometry.dispose(); q.m.material.dispose(); q.m.dispose(); } g.foe_ = null; },
  born(g, o, m) { if (o.k.boss || o.k.part || o.kind === 11 || o.kind > 15) return; o.j = new Float32Array(9); o.j[3] = 1; o.j[8] = -1; o.hpW = 100; const k = g.train || g.duel ? 0 : way(g, o, m); if (k) o.way = { k, b: 0, a: undefined }; if (o.kind > 11) { o.nodance = true; o.act = null; o.loot = m.loot; } },
  /** How fast he really is, and how suddenly that changes: the top of him comes a little later than his feet. */
  where(g, o, px, pz, mv, dt) { if (!o.j) return; const v = Math.min(5, mv / Math.max(dt, 1e-3)); o.v_ = (o.v_ || 0) + (v - (o.v_ || 0)) * Math.min(1, dt * 7); const lag = cl((v - o.v_) * 0.5, -1, 1), a = (lag * 1.1 - (o.lg || 0)) * 130 - (o.lw || 0) * 11; o.lw = (o.lw || 0) + a * dt; o.lg = cl((o.lg || 0) + o.lw * dt, -1.2, 1.2); },
  pose(g, o, Q, dt) {
    if (!walkers(o)) return undefined; const j = o.j, T = g.T, c = calm(g), me = g.me, B = g.foe_, A = o.act; j[0] = j[1] = j[4] = j[5] = j[7] = 0; j[8] = -1; const go = o.air || T < (o.holdT || 0) && !o.nodance ? 1 : cl((o.v_ || 0) * 1.6, 0, 1); j[3] += (go - j[3]) * Math.min(1, dt * 8); j[6] = (o.lg || 0) * c;
    { const w = wrap(Math.atan2(me.x - o.vx, me.z - o.vz) - o.yaw), to = Math.abs(w) < 2.2 && o.st !== 3 ? cl(w, -MOVE.look, MOVE.look) : 0; j[2] += (to - j[2]) * Math.min(1, dt * 11); }
    if (o.st === 1) o.wound = true; else if (o.wound) { o.wound = false; if (o.st === 0) { o.hitT = T; } } { const u = T - (o.hitT ?? -9); if (u < 0.34) { j[4] = (u < 0.07 ? u / 0.07 : 1 - ease((u - 0.07) / 0.27)); o.at *= 1 - j[4]; Q.flat *= 1 - 0.1 * j[4]; } }
    if (o.hit > (o.hitA || 0) + 0.1) answer(g, o, g.tgt.m === o ? g.tgt.part : 0, true); else if (o.hp < o.hpW - 0.5 && T - (o.lit || 0) > 0.4) answer(g, o, 0, false); o.hitA = o.hit; o.hpW = o.hp;
    if (o.way && enter(g, o, Q, j)) o.way = null; if (!o.way || T - o.born > MOVE.in) answers(g, o, Q, j, dt);
    if (o.kind === 2 && !o.air && !o.way) { const n = Math.floor(o.ph / Math.PI); if (n !== o.stepN) { o.stepN = n; if (j[3] > 0.5 && near(g, o) < MOVE.far) { hear(g, o, 'thump', -7, 0.32); g.fx.puff(o.vx, 0.08, o.vz, ['#c98b4d', '#fff1d6'], 2, 0.24, 2, 0.6); } } }
    if (o.will || o.kind === 13) stance(g, o, Q, j, A, B); if (A) ACTS[A.w]?.(g, o, Q, j, T - A.t, A, dt, B); if (o.loot !== undefined && o.st !== 7) { const s = g.sizeOf() * o.size, y = (o.k.h + 0.02) * s + Q.y + 0.07 * Math.abs(S(o.ph)); lay(B, 'loot', o.vx, y, o.vz, o.yaw, 0.95 * s, 0, 0.12 * S(o.ph) * c); }
    return undefined;
  },
  on_foe(g, m) {
    const o = g.mon.get(m.id), B = kit(g); if (!o) return true; const T = g.T; o.act = { w: m.w, t: T, ms: (m.ms || 0) / 1000, on: m.on, y: m.y, b: 0, who: m.who === undefined ? -1 : g.who(m.who) }; const f = SAY[m.w]; if (f) f(g, o, m, B); return true;
  },
  drawn(g, dt) {
    const B = g.foe_; if (!B) return; const T = g.T;
    for (const [id, L] of B.lad) { const a = g.mon.get(id), b = g.mon.get(L.on), s = g.sizeOf(); if (a && b && !L.end) { L.ax = a.vx; L.az = a.vz; L.bx = b.vx; L.bz = b.vz; L.ay = 1.42 * s + (a.y || 0); L.by = 1.42 * s + (b.y || 0); } else if (!L.end) { L.end = T; L.fa = a ? 1 : 0; g.app.audio.toy('bonk', { vol: 0.6 }); }
      if (L.end) { const u = T - L.end; if (u > 1.5) { B.lad.delete(id); continue; } const f = Math.max(0.06, 1 - 5 * u * u); L.ay = Math.min(L.ay, 1.5 * f + 0.1 * Math.abs(S(u * 14)) * Math.exp(-u * 4)); L.by = Math.min(L.by, 1.5 * f + 0.14 * Math.abs(S(u * 17)) * Math.exp(-u * 4)); }
      const dx = L.bx - L.ax, dz = L.bz - L.az, dy = L.by - L.ay, d = Math.hypot(dx, dz) || 1, e = 0.55, k = L.end ? cl((1.5 - (T - L.end)) * 4, 0.01, 1) : 1; lay(B, 'ladder', L.ax - dx / d * e, L.ay - dy / d * e, L.az - dz / d * e, Math.atan2(dx, dz), k, -Math.atan2(dy, d), 0, k, d + 2 * e); }
    for (let i = B.l.length; i--;) if (B.l[i](dt)) B.l.splice(i, 1); for (const k in B.t) B.t[k].end();
  },
};

// ---------- what they do ----------
/** Said and heard once, when it begins. */
const SAY = {
  push: (g, o) => { if (Math.random() < 0.5) says(g, o, ['After you!', 'You first!', 'Go on!']); hear(g, o, 'creak', 5, 0.4); },
  oops: (g, o) => { says(g, o, ['Oh.', 'Um. Hi.', 'Hello?'], 1000, true); hear(g, o, 'blub', 0, 0.8); },
  caught: (g, o, m) => { o.balls = m.n; o.hands = g.T; hear(g, o, 'pop!', m.n * 2); if (m.n === 1) says(g, o, ['Mine!', 'Got it!', 'Keep going!'], 900, true); },
  throw: (g, o, m) => { o.balls = 0; g.fx.ring(m.x, m.z, m.r, m.ms, '#ffc91f', true); for (let i = 0; i < Math.min(4, m.n); i++) g.fx.lob({ x: o.vx, y: 1.8, z: o.vz }, { x: m.x + (i ? S(i * 2.1) * 0.8 : 0), z: m.z + (i ? C(i * 2.1) * 0.8 : 0) }, m.ms, '#ffe14a', 0.24, 2.6, i ? undefined : () => { g.fx.puff(m.x, 0.2, m.z, ['#ffe14a', '#ffc91f', '#fff'], 9, 0.3, 3.4, 3); g.snd('smash'); }); says(g, o, ['Return to sender!', 'Yours, I think!'], 1000, true); hear(g, o, 'whoosh'); },
  open: (g, o) => { hear(g, o, 'aah', 4, 0.5); },
  tock: (g, o) => { hear(g, o, 'bonk', -4, 0.7); if (g.T > (g.foe_.tockT || 0)) { g.foe_.tockT = g.T + 7; g.pop(o.vx, o.k.h * o.size * 0.75, o.vz, 'Tock!', 'hot'); } },
  will: (g, o, m) => { o.will = m.v; if (m.v === 'sneak' || m.v === 'ring') o.nodance = true; },
  froze: (g, o) => { says(g, o, ['La la la…', 'Nobody here.', 'I am a lamp.'], 900); },
  rush: (g, o, m) => { hear(g, o, 'yip', -3, 1); if (m.v === 1) says(g, o, ['He’s loading! NOW!', 'Empty! Get him!'], 1000, true); else if (!m.v) says(g, o, ['NOW!', 'Go!'], 700); },
  leap: (g, o, m) => { o.act.fly = m.v / 1000; g.fx.ring(m.x, m.z, m.r, m.ms + m.v, '#ff3b2e', true); hear(g, o, 'squeak', -5, 0.8); },
  landed: (g, o, m) => { hear(g, o, 'thump', 3, 0.9); g.fx.puff(o.vx, 0.15, o.vz, ['#c98b4d', '#fff1d6'], 7, 0.3, 3.4, 0.9); if (!m.v) g.fx.star(o.vx, 1.3, o.vz, ['#ffe14a', '#fff'], 0.9); },
  give: (g, o, m) => { const mine = !g.who(m.who); g.fx.star(o.vx, 1.2, o.vz, ['#ffe14a', '#fff'], 1.2); says(g, o, ['You dropped this!', 'Yours, I think?'], 1300, true); if (mine) g.snd('gift'); },
  ah: (g, o) => { o.holdT = 0; says(g, o, ['Ah… aah… AAAH…'], 1500, true); hear(g, o, 'aah', 0, 0.8); },
  turn: (g, o) => { hear(g, o, 'whoosh', 5, 0.8); says(g, o, ['Not THAT way!'], 700, true); },
  choo: (g, o, m) => {
    const s = o.size * g.sizeOf(), fx = S(m.y), fz = C(m.y), n = g.W.calm ? 3 : 7; g.yell(o, '…CHOO!', 900); g.snd('whoosh'); g.app.audio.toy('sneeze', { vol: cl(1.4 - near(g, o) / 14, 0, 1) }); hear(g, o, 'puff', -5); if (!g.W.calm) g.W.shake = Math.max(g.W.shake, cl(1.5 - near(g, o) / 7, 0, 1.1));
    for (let i = 0; i < n; i++) { const a = m.y + (i - 3) * 0.16, v = 7 + Math.random() * 5; g.fx.loose(0, o.vx + S(a) * 0.5, 1.6 * s, o.vz + C(a) * 0.5, S(a) * v, 2 + Math.random() * 2, C(a) * v, i % 2 ? '#c9ff8a' : '#e9f6ff', 0.9 + Math.random() * 0.8, 1.2); } for (const d of [1.6, 3.2, 5]) g.fx.puff(o.vx + fx * d, 1.1, o.vz + fz * d, ['#ffffff', '#dff2ff'], 6, 0.3 + d * 0.1, 3, 0.6, 0, 0, 0.6);
  },
  tie: (g, o) => { if (Math.random() < 0.6) says(g, o, ['My shoe!', 'Wait, my lace.', 'One moment.']); },
  trip: (g, o) => { o.fd = 1; o.ans && (o.ans.k = ''); o.dive = g.T; hear(g, o, 'yip', o.id % 5, 0.6); g.fx.puff(o.vx, 0.15, o.vz, ['#c98b4d', '#fff1d6'], 4, 0.25, 2.6, 0.9); },
  huh: (g, o) => { says(g, o, ['Was that me?', 'Hm?', 'Lovely bow.'], 1100, true); hear(g, o, 'blub', 4, 0.6); },
  ladder: (g, o, m, B) => { B.lad.set(m.id, { on: m.on }); hear(g, o, 'creak', 0, 0.5); for (const id of [m.id, m.on]) { const q = g.mon.get(id); if (q) { q.way = null; q.born = g.T - 0.4; q.hat = 0; } } },
  let: (g, o, m, B) => { const L = B.lad.get(m.id); if (L && !L.end) { L.end = g.T; g.app.audio.toy('bonk', { vol: 0.6 }); } },
  whirl: (g, o, m) => { const q = g.mon.get(m.on); if (q) q.act = { w: 'whirl', t: g.T, ms: m.ms / 1000, b: 0 }; hear(g, o, 'whoosh', -3); says(g, o, ['What?', 'Who, me?', 'Eh?'], 800); },
  swept: (g, o) => { o.dive = g.T; o.fd = -1; hear(g, o, 'bonk', o.id % 4, 0.7); g.fx.star(o.vx, 1.5, o.vz, ['#ffe14a', '#fff'], 1); },
  grab: (g, o, m) => { o.loot = m.y; hear(g, o, 'giggle', 5); says(g, o, ['Finders keepers!', 'Yoink!'], 1000, true); },
  left: (g, o) => { g.mon.delete(o.id); const x = o.vx, z = o.vz, B = g.foe_, L = o.loot; let t = 0; g.fx.puff(x, 0.2, z, ['#6a4a5e', '#8a6a7e'], 9, 0.34, 3, 2.4); hear(g, o, 'plip', 5); if (L !== undefined) B.l.push((dt) => { t += dt; if (t > 0.4) return true; lay(B, 'loot', x, o.k.h * (1 - t * 3), z, o.yaw, 0.95 * (1 - t)); return false; }); },
};
/** How he stands and goes, so that you see what he has in mind before he does it. */
function stance(g, o, Q, j, A, B) {
  const T = g.T, w = o.will, open = A?.w === 'open' && T - A.t < A.ms, still = (o.v_ || 0) < 0.3; if (open) { j[5] = Math.max(j[5], 0.28); j[6] = 0.15 * S(T * 9); Q.flat *= 1 + 0.05 * S(T * 9); return; }
  if (w === 'sneak') { if (still && o.st === 0 && near(g, o) > 2.6) { j[3] = 0; j[2] = (o.id % 2 ? 1 : -1) * (0.75 + 0.2 * S(T * 4)); Q.tip += 0.06 * (o.id % 2 ? 1 : -1); } else if (!still) { j[5] = Math.max(j[5], 0.32); if (T > (o.tapT || 0) && near(g, o) < 8 && Math.abs(wrap(Math.atan2(-(o.vx - g.me.x), -(o.vz - g.me.z)) - g.me.yaw)) > 0.6) { o.tapT = T + 0.36; hear(g, o, 'pat', o.n_ = o.n_ ? 0 : 4, 1); } } } /* you hear him before he is there */
  else if (w === 'ring') { if (A?.w === 'rush' && T - A.t < 2.4) { j[7] = 1; o.ph += 0.09; } else if (o.st === 0) { j[7] = 0.45 + 0.15 * S(T * 7); j[5] = 0.18; Q.y += 0.05 * Math.abs(S(T * 5)) * calm(g); } }
  else if (w === 'guard') { if (o.st === 0 && !j[4]) j[0] = Math.max(j[0], 0.72); }
  else if (o.kind === 13 && o.st === 0) { const s = o.size * g.sizeOf(), k = cl(1 - (T - (o.hands || -9)) * 6, 0, 1); j[7] = 0.85; j[6] -= 0.35 * k; Q.flat *= 1 - 0.08 * k; for (let i = 0; i < Math.min(4, o.balls || 0); i++) lay(B, 'shot', o.vx + S(o.yaw) * 0.8 * s + C(o.yaw) * (i % 2 - 0.5) * 0.36, (1.35 + 0.28 * (i >> 1) + 0.04 * S(T * 9 + i)) * s + Q.y, o.vz + C(o.yaw) * 0.8 * s - S(o.yaw) * (i % 2 - 0.5) * 0.36, T * 3 + i, s); }
}
/** Shots at his hands: sparks, and a dull sound. The referee says the rest. */
function shell(g, o, x, y, z, part) {
  const A = o.act, w = o.will === 'guard'; if ((!w && o.kind !== 13) || part || o.st > 1 || g.T - o.born < 0.5 || (A?.w === 'open' && g.T - A.t < A.ms)) return undefined; if (w && Math.abs(wrap(Math.atan2(g.me.x - o.vx, g.me.z - o.vz) - o.yaw)) > GUARD.side) return undefined;
  g.fx.star(x, y, z, w ? ['#ffffff', '#ffe14a'] : ['#ffc91f'], 0.5); o.rv -= 0.6; o.hands = g.T; g.hitMark(0); g.thunk(0); return true;
}
/** And how it looks for as long as it lasts. u: seconds since it began. */
const ACTS = {
  push(g, o, Q, j) { const q = g.mon.get(o.act.on); if (!q) return; j[7] = 1; if (q.j) q.skid = g.T; o.ph += 0.12; o.yaw += wrap(Math.atan2(q.vx - o.vx, q.vz - o.vz) - o.yaw) * 0.3; j[2] = 0.55 * S(g.T * 3); },
  oops(g, o, Q, j, u) { if (u < 0.75) { j[7] = 1; j[3] = 0; o.at = 0; j[2] = u < 0.2 ? 0 : 0.9 * S((u - 0.2) * 11); Q.flat *= 1 + 0.14 * Math.exp(-u * 7) * C(u * 26); } else if (u < PUSH.shy) { j[0] = cl((u - 0.75) * 7, 0, 1); j[3] = 0; Q.tip += 0.03 * S(u * 50) * calm(g); Q.flat *= 0.93; } },
  leap(g, o, Q, j, u, A) { const c = A.ms, v = cl((u - c) / A.fly, 0, 1.4); if (u < c) { j[3] = 0; j[5] = 0.95 * ease(cl(u / 0.2, 0, 1)); Q.flat *= 1 - 0.18 * cl(u / c, 0, 1) + 0.03 * S(u * 45) * calm(g); } else if (v < 1) { Q.y += 1.7 * 4 * v * (1 - v); j[0] = -1; j[3] = 0; Q.tip += 0.5 * S(v * 3.14) * calm(g); Q.flat *= 1 + 0.25 * S(v * 3.14); o.foot = false; } },
  give(g, o, Q, j, u, A, dt, B) { const p = A.who ? g.you.tr : g.me, k = cl(u / 0.3, 0, 1), s = o.size * g.sizeOf(); if (k < 1) lay(B, 'shot', mix(o.vx + S(o.yaw) * 0.85, p.x, k), 1.4 * s + 0.7 * S(k * 3.14), mix(o.vz + C(o.yaw) * 0.85, p.z, k), u * 8, 1.1); const b = cl(Math.min((u - 0.3) * 5, (1.1 - u) * 5), 0, 1); j[5] = 0.55 * b; if (u > 1.1) o.at = 0.6 + 0.4 * S(u * 12); },
  ah(g, o, Q, j, u, A) { const k = cl(u / A.ms, 0, 1), p = 3 * k, f = p % 1; o.at = Math.min(1, (Math.floor(p) + ease(cl(f * 2.2, 0, 1)) * 1.12 - 0.12 * cl(f * 2.2, 0, 1)) / 3); j[3] = 0; Q.flat *= 1 + 0.12 * o.at; Q.tip -= 0.1 * k; if (k > 0.75) Q.y += 0.02 * S(u * 55) * calm(g); },
  turn(g, o, Q, j, u, A) { const k = ease(cl(u / 0.28, 0, 1)); A.y0 ??= o.yaw; o.yaw = A.y0 + (wrap(A.y - A.y0) || 3.1) * k; o.at = 1; j[3] = 0; Q.flat *= 1.12 + 0.12 * S(k * 3.14); },
  choo(g, o, Q, j, u, A) { if (u < 1.2) o.yaw = A.y; if (u < 0.5) { j[4] = u < 0.06 ? u / 0.06 : 1 - ease((u - 0.06) / 0.44); o.at = 0; Q.flat *= 1 - 0.2 * Math.exp(-u * 7) * C(u * 20); } o.fd = -1; if (u > 1.7) j[0] = cl((u - 1.7) * 5, 0, 1) * cl((2.4 - u) * 5, 0, 1); },
  tie(g, o, Q, j, u, A) { const k = cl(Math.min(u * 6, (A.ms - u) * 6), 0, 1); if (k <= 0) return; j[5] = k; j[3] = 0; j[2] *= 1 - k; j[6] = 0.12 * S(u * 16) * k; },
  huh(g, o, Q, j, u) { if (u > 1.2) return; j[3] = 0; const h = u < 0.65 ? S(u * 9.7) : 0; j[2] = 1.5 * h; if (u > 0.6) { j[0] = -0.75 * S((u - 0.6) * 5.2); Q.flat *= 1 - 0.06 * S((u - 0.6) * 5.2); } },
  whirl(g, o, Q, j, u, A) { if (u < A.ms) { j[7] = 0; o.at = 0.75; o.ph += 0.2; } },
  grab(g, o, Q, j, u) { if (u < 0.35) { o.at = 1; Q.y += 0.6 * S(u * 9) * calm(g); } },
};
