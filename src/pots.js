import * as THREE from 'three';
import { ink, outline } from './ink.js';
import { mesh, grp, ball, tor, lathe } from './avatar.js';
import { Lump } from './townworld.js';
import { bud, seed } from './sprout.js';
/** The actors of the garden: four pots with faces, what sits in them, the grumpy cloud, and the little things that fly from one toy to the next in a chain. Pictures only: src/garden.js tells them what to do. */
const { sin, cos, PI, abs, max, min, exp, floor } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), V = (x, y, z) => new THREE.Vector3(x, y, z);
const DARK = '#241c2b', PAPER = '#fff1d6', WHITE = '#fffaf0', GOLD = '#ffc91f', RED = '#f4402c', PLUM = '#7b4bd1', LEAF = '#5fc05a', LEAF2 = '#4fae54', SOIL = '#8f4f58', FLUFF = '#fff6e6', TONGUE = '#ff7a8e', MOUTH = '#8f1a3a';
const D = (r, n = 10) => new THREE.CircleGeometry(r, n), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), arc = (r, t, up) => tor(r, t, 8, PI).rotateZ(up ? 0 : PI);
const still = (o) => { o.traverse((m) => { m.castShadow = false; }); return o; }, big = (k, w = 0.02) => still(outline(k.done(), w)), small = (k) => { const m = k.done(); m.userData.noInk = true; return still(m); };
export const back = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2;
/** The swing of something soft after a knock: 1 is its own height, and it is 1 again after about a second. a: seconds since the knock. */
export const spring = (a, by = 0.34) => (a < 0 || a > 1.6 ? 1 : 1 - by * cos(a * 17) * exp(-a * 3.4));
/** Pulling, in seconds: it stretches, the hands slip once, POP. */
export const PULL = { slip: 0.26, pop: 0.42 };
/** How the plant looks while somebody pulls at it. a: seconds since the tap. Without an answer from the server it goes on holding tight. */
export function strain(a, calm) {
  const K = calm ? 0.33 : 1; if (a < PULL.slip) { const u = 1 - (1 - a / PULL.slip) ** 2; return { sx: 1 - 0.14 * u * K, sy: 1 + 0.35 * u * K, y: 0, x: 0, lean: calm ? 0 : sin(a * 60) * 0.03 * u, pull: u, slip: 0, wave: 0 }; }
  if (a < PULL.pop) { const u = (a - PULL.slip) / (PULL.pop - PULL.slip), d = sin(u * PI); return { sx: 1 - 0.14 * K + 0.24 * d * K, sy: 1 + 0.35 * K - 0.5 * d * K, y: 0, x: calm ? 0 : d * 0.09, lean: calm ? 0 : -0.3 * d, pull: 1 - d, slip: 1, wave: sin(a * 70) }; }
  const w = sin(a * 26); return { sx: 1 - 0.15 * K, sy: 1 + (0.38 + 0.05 * w) * K, y: 0, x: 0, lean: calm ? 0 : w * 0.07, pull: 1, slip: Math.floor(a * 4) % 2 ? 1 : -1, wave: sin(a * 50) };
}
const POTCOL = [['#ff5d8f', '#ffd0dc'], ['#a6d93a', '#f2ffc4'], ['#8a5fe0', '#dccbff'], ['#ff8a1f', '#ffe08a']];

/** What goes with a weather, on the head of a plant and of the cloud: sunglasses, a night cap, an umbrella. */
export function wearing(w, s = 1) {
  const k = new Lump(); if (w === 0) { for (const q of [-1, 1]) k.add(D(0.115, 12).scale(1.2, 0.9, 1), DARK, q * 0.15, 0, 0).add(D(0.03, 6).scale(1.7, 0.7, 1).rotateZ(0.6), '#ffffff', q * 0.15 - 0.035, 0.03, 0.006); k.add(new THREE.BoxGeometry(0.12, 0.035, 0.02), DARK, 0, 0.025, 0).add(new THREE.BoxGeometry(0.62, 0.03, 0.02), DARK, 0, 0.075, -0.012); return still(((m) => { m.userData.noInk = true; m.scale.setScalar(s); return m; })(k.done())); }
  if (w === 1) { const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.03, 0.26, 0), V(0.22, 0.36, 0.02), V(0.36, 0.2, 0.06)]), g = new THREE.TubeGeometry(c, 7, 1, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = floor(i / 10) / 7, m = c.getPointAt(u), r = 0.25 * (1 - u) ** 0.8 + 0.02; p.setXYZ(i, m.x + (p.getX(i) - m.x) * r, m.y + (p.getY(i) - m.y) * r, m.z + (p.getZ(i) - m.z) * r); } g.computeVertexNormals(); k.add(g, PLUM).add(tor(0.25, 0.055, 14).rotateX(PI / 2), WHITE).add(ball(0.075, 8, 6), GOLD, 0.38, 0.17, 0.06); }
  else { for (let i = 0; i < 6; i++) k.add(new THREE.SphereGeometry(0.42, 3, 4, i * 1.0472, 1.0472, 0, 1.3).scale(1, 0.72, 1), i % 2 ? PAPER : '#4fc3e8', 0, 0.26); k.add(cyl(0.018, 0.018, 0.5, 5), DARK, 0, 0.22).add(ball(0.035, 6, 5), RED, 0, 0.58); }
  const m = big(k, 0.018); m.scale.setScalar(s); return m;
}
/** The faces a pot can pull. sleep: empty. smile: busy growing. aah: thirsty, like a baby bird. hold: a ripe one is pulling at it. burp: that was good. */
const faces = () => {
  const f = {}, eye = (k, q, y = 0.4) => k.add(D(0.05, 10).scale(1, 1.3, 1), DARK, q * 0.135, y, 0.475).add(D(0.019, 6), '#ffffff', q * 0.135 + 0.015, y + 0.025, 0.482), nap = (k, q, y, up) => k.add(arc(0.055, 0.016, up), DARK, q * 0.135, y, 0.465), make = (n, fn) => { const k = new Lump(); for (const q of [-1, 1]) fn(k, q); fn(k, 0); f[n] = small(k); };
  make('sleep', (k, q) => (q ? nap(k, q, 0.4) : k.add(D(0.02, 7), DARK, 0, 0.32, 0.465))); make('smile', (k, q) => (q ? eye(k, q).add(D(0.036, 8).scale(1.4, 0.8, 1), '#ff9a9a', q * 0.235, 0.335, 0.44) : k.add(arc(0.038, 0.014), DARK, 0, 0.345, 0.465)));
  make('aah', (k, q) => (q ? nap(k, q, 0.475, true) : k.add(D(0.125, 16).scale(1.05, 1, 1), DARK, 0, 0.34, 0.468).add(D(0.1, 14), MOUTH, 0, 0.34, 0.474).add(D(0.066, 12).scale(1.1, 0.75, 1), TONGUE, 0, 0.292, 0.48)));
  make('hold', (k, q) => (q ? k.add(D(0.075, 12).scale(1, 1.15, 1), '#ffffff', q * 0.14, 0.41, 0.468).add(D(0.03, 8), DARK, q * 0.14, 0.44, 0.476).add(D(0.045, 8).scale(1.3, 0.9, 1), '#ff7f7f', q * 0.27, 0.32, 0.425) : k.add(new THREE.BoxGeometry(0.13, 0.026, 0.01), DARK, 0, 0.31, 0.468)));
  make('burp', (k, q) => (q ? nap(k, q, 0.42, true) : k.add(D(0.048, 10).scale(1, 1.2, 1), DARK, 0, 0.32, 0.47))); return f;
};
/** The ripe one: wide awake, and it has seen you. */
const awake = () => { const k = new Lump(); for (const s of [-1, 1]) k.add(D(0.095, 12).scale(1, 1.18, 1).rotateY(s * 0.3), WHITE, s * 0.145, 0.47, 0.425).add(D(0.052, 10).scale(1, 1.2, 1).rotateY(s * 0.3), DARK, s * 0.14, 0.465, 0.44).add(D(0.02, 6), '#ffffff', s * 0.14 + 0.018, 0.495, 0.452).add(D(0.045, 8).scale(1.4, 0.8, 1).rotateY(s * 0.6), '#f4566a', s * 0.29, 0.35, 0.375); k.add(new THREE.CircleGeometry(0.1, 14, PI, PI), DARK, 0, 0.335, 0.438).add(new THREE.CircleGeometry(0.078, 12, PI, PI), MOUTH, 0, 0.327, 0.444).add(new THREE.CircleGeometry(0.045, 10, PI, PI).scale(1, 0.6, 1), TONGUE, 0, 0.278, 0.45); return small(k); };
/** A copycat fluff: a ball of the giant's own fluff, two dots for eyes, no mouth. */
let FLUFFY = null; const fluffy = () => (FLUFFY ||= tuft()).clone(), tuft = () => { const k = new Lump(), f = new Lump(); k.add(ball(0.3, 14, 9), FLUFF, 0, 0.3); for (let i = 0; i < 9; i++) { const a = i * 2.4, b = -0.5 + i * 0.17; k.add(new THREE.ConeGeometry(0.085, 0.2, 5).translate(0, 0.32, 0).rotateX(PI / 2 - b).rotateY(a), i % 3 ? FLUFF : '#ffe0d8', 0, 0.3, 0); } for (const s of [-1, 1]) f.add(D(0.034, 8).scale(1, 1.25, 1), DARK, s * 0.09, 0.34, 0.33); return grp(big(k), small(f)); };
export const handful = (k) => (k === 'fluff' ? fluffy() : seed(k));

const UP = V(0, 1, 0), A = V(0, 0, 0), B = V(0, 0, 0);
export class Pot {
  constructor(i, [x, z], kit) {
    Object.assign(this, { i, x, z, key: '-', knock: -9, born: -9, plump: 0, busy: 0, sought: -9, held: null, say: '', sayTill: 0, kit }); const [c, l] = POTCOL[i], k = new Lump(), g = this.g = new THREE.Group(); g.position.set(x, 0, z);
    k.add(lathe([[0.01, 0.06], [0.3, 0.07], [0.42, 0.26], [0.45, 0.5], [0.42, 0.62], [0.36, 0.6]], 20), c).add(tor(0.43, 0.07, 22).rotateX(PI / 2), l, 0, 0.62).add(ball(0.4, 14, 5).scale(1, 0.24, 1), '#7a3f4a', 0, 0.6); for (const s of [-1, 1]) k.add(ball(0.12, 8, 6).scale(1, 0.6, 1.3), l, s * 0.2, 0.07, 0.24);
    this.body = outline(k.done(), 0.022); this.body.children[0].castShadow = false; this.face = {}; for (const [n, m] of Object.entries(kit.faces)) { const q = this.face[n] = m.clone(); q.visible = n === 'sleep'; this.body.add(q); } this.soil = V(0, 0.64, 0); this.plant = new THREE.Group(); this.plant.position.copy(this.soil); g.add(this.body, this.plant);
  }
  /** A lone seed looks left and right for its friend. */
  seek(t) { this.sought = t; }
  /** What stands in it. p: as in `home.pots`. grow: it has just changed, so it pops up. */
  set(p, t, grow) {
    this.p = p; this.key = JSON.stringify(p); this.plant.clear(); this.arms = null; this.pet = null; this.hat = null; this.born = grow ? t : -9; if (grow) this.knock = t; const P = this.plant, K = this.kit, kind = p?.l.find((k) => k !== 'fluff'); if (!p) return;
    if (p.l.length < 2) { this.pet = handful(p.l[0]); this.pet.scale.setScalar(0.56); this.seat = new THREE.Group(); if (kind) this.seat.add(K.ghost(kind).clone()); this.seat.add(K.ring.clone()); P.add(this.pet, K.crumb.clone(), this.seat); return; }
    if (!p.s) { P.add(K.mound.clone()); return; } if (p.s === 1) { const n = K.nose[kind].clone(), l = K.leaves.clone(); this.pet = grp(l, n); P.add(this.pet); return; }
    const b = this.pet = bud(kind), ripe = p.s === 3; b.children[2].visible = !ripe; if (ripe) b.add(K.awake.clone()); this.hat = K.wear[p.w].clone(); b.add(this.hat); if (p.w === 0) this.hat.position.set(0, 0.47, 0.5); else if (p.w === 1) { this.hat.position.set(0.03, 0.66, 0); this.hat.rotation.z = -0.12; } else { this.hat.position.set(0.3, 0.42, 0.12); this.hat.rotation.z = -0.35; } P.add(b, K.crumb.clone()); this.size = ripe ? 0.92 : 0.6;
    this.arms = [-1, 1].map((q) => { const a = K.arm.clone(), h = K.mitt.clone(); P.add(a, h); return { q, a, h, off: 0 }; });
  }
  mood(n, t = 0, till = 0) { this.say = n; this.sayTill = t + till; }
  /** dt: seconds. aah: it is waiting for water. look: where somebody is, -1 to 1. */
  update(t, calm, dt, aah, look = 0) {
    const p = this.p, K = calm ? 0.33 : 1, s = p?.s ?? 0, grows = p?.l.length === 2, h = this.held, e = t - this.knock; this.plump = max(0, this.plump - dt * (t < this.busy ? 0 : 1.6));
    const mood = t < this.sayTill ? this.say : h ? 'hold' : !p ? 'sleep' : grows && s < 3 && aah ? 'aah' : 'smile'; if (mood !== this.now) { this.now = mood; for (const [n, m] of Object.entries(this.face)) m.visible = n === mood; }
    let q = 1 + (spring(e) - 1) * K, w = 1 / Math.sqrt(q); if (!calm && mood === 'aah') q *= 1 + 0.035 * sin(t * 6 + this.i * 1.3); const fat = 1 + this.plump * 0.3; if (h) { q *= 1 + 0.1 * h.pull; w *= 1 - 0.05 * h.pull; } this.body.scale.set(w * fat, q * (1 - this.plump * 0.06), w * fat); this.body.rotation.z = calm ? 0 : h ? h.lean * 0.12 : mood === 'aah' ? sin(t * 3.1 + this.i) * 0.035 : 0; this.plant.position.y = 0.64 * q * (1 - this.plump * 0.06);
    const pet = this.pet, u = cl((t - this.born) / 0.42), b = u < 1 ? (calm ? u : back(u) * (1 + 0.25 * sin(u * PI))) : 1; if (!pet) { const m = this.plant.children[0]; if (m && grows) { const g = calm ? 0 : max(0, sin(t * 1.7 + this.i * 2)) ** 8 * 0.35; m.scale.set(b * (1 - g * 0.2), b * (1 + g), b * (1 - g * 0.2)); } return; }
    if (!grows) { // alone. Beside it is an empty place, dotted, and in it a pale picture of whom it waits for: the same again
      const a = t - this.sought, go = a < 1.5, f = calm ? 0 : sin(t * 1.9 + this.i), turn = go ? (a < 0.6 ? -0.95 : a < 1.2 ? 0.95 : 0) : max(look * 0.2, 0) + 0.32 + f * 0.12, up = go && !calm ? abs(sin(a / 0.3 * PI)) * 0.16 : calm ? 0 : abs(sin(t * 3.8)) * 0.05; pet.position.set(-0.27, -0.1 + up, 0.06); pet.rotation.set(-0.3, turn, f * 0.06); pet.scale.setScalar(0.56 * max(0.01, b)); const w = calm ? 0 : go ? 0.2 * sin(a * 9) * exp(-a) : 0.045 * sin(t * 3.2 + this.i); this.seat.position.set(0.33, 0.27, 0.12); this.seat.scale.setScalar(max(0.01, b) * (1 + w)); this.seat.children.at(-1).rotation.z = calm ? 0 : t * 0.4; return;
    }
    if (s === 1) { const sn = calm ? 0 : max(0, sin(t * 9)) * +(t % 3 < 0.9); pet.scale.setScalar(max(0.01, b)); pet.rotation.z = calm ? 0 : sin(t * 1.6 + this.i) * 0.09; pet.children[1].scale.set(1 + sn * 0.14, 1 - sn * 0.1, 1); return; }
    // up to its elbows, or ripe and hardly able to wait
    const ripe = s === 3, beat = (t + this.i * 0.9) % 2.7, hop = calm || h || !ripe ? 0 : beat < 0.7 ? abs(sin(beat / 0.35 * PI)) * 0.16 : 0, z = this.size * max(0.01, b); let sx = 1, sy = 1 + (calm ? 0 : sin(t * (ripe ? 5.4 : 2.2) + this.i) * 0.035), y = hop, lean = calm ? 0 : sin(t * (ripe ? 3.4 : 1.5) + this.i) * (ripe ? 0.09 : 0.05), x = 0; if (h) ({ sx, sy, y, lean, x } = h);
    pet.position.set(x, y - (ripe ? 0.02 : 0.12), 0.02); pet.scale.set(z * sx, z * sy, z * sx); pet.rotation.z = lean; const eyes = pet.children[3]; if (ripe && eyes?.isMesh) eyes.scale.y = !calm && t % 3.7 < 0.12 ? 0.15 : 1, eyes.position.set(look * 0.03, eyes.scale.y < 1 ? 0.4 : 0, 0); if (this.hat && p.w === 0 && ripe) this.hat.position.y = 0.47 + (h ? 0.2 : hop > 0.06 ? 0.17 : 0); // the sunglasses jump up, and you see its eyes
    for (const a of this.arms) { const free = h && h.slip * a.q > 0, up = ripe && !h && !calm && beat < 0.7 && a.q === (this.i % 2 ? 1 : -1); A.set(a.q * 0.33 * z * sx + x - lean * 0.4 * z, y + 0.42 * z * sy, 0.16); B.set(a.q * 0.4, 0.03, 0.2); if (free || up) { const k = free ? h.wave : sin(beat * 20) * 0.3; B.set(a.q * 0.6 + k * 0.1, y + 0.75 * z * sy + abs(k) * 0.25, 0.25); } a.h.position.copy(B); const L = A.distanceTo(B); a.a.position.copy(A); a.a.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); a.a.scale.set(1, max(0.01, L), 1); }
  }
}
/** Everything four pots share: shapes and inks are made once. */
export function potKit(kinds) {
  const leaf = () => { const k = new Lump(); for (const q of [-1, 1]) k.add(ball(0.17, 10, 6).scale(1.45, 0.28, 0.7).rotateZ(q * 0.8), q > 0 ? LEAF : LEAF2, q * 0.19, 0.16, 0.0); return big(k); }, nose = {}; for (const [k, c] of Object.entries(kinds)) { const l = new Lump(), n = new Lump(); l.add(ball(0.13, 12, 8).scale(1.15, 0.9, 1), c[0], 0, 0.1, 0.1); n.add(D(0.03, 7).scale(1.3, 0.8, 1), '#ffffff', -0.04, 0.155, 0.225); for (const q of [-1, 1]) n.add(D(0.018, 6).scale(0.8, 1.2, 1), DARK, q * 0.045, 0.08, 0.232); nose[k] = grp(big(l), small(n)); }
  const ring = new Lump(); for (let i = 0; i < 10; i++) { const a = i / 5 * PI; ring.add(D(0.052, 10), WHITE, cos(a) * 0.37, sin(a) * 0.37, 0.16); } const GHOSTS = {}, pale = ink('#fff', { key: 'pale', vertexColors: true, noRim: true, paint: 'base=mix(base,vec3(1.,.95,.86),.55);flatten_=1.;if(fract((gl_FragCoord.x+gl_FragCoord.y)/6.)>.72)discard;' });
  /** The same seed once more, but only a pale, striped picture of it. */
  const ghost = (k) => (GHOSTS[k] ||= (() => { const o = seed(k).clone(), hulls = []; o.traverse((m) => { if (m.userData.hull) hulls.push(m); else if (m.isMesh) { const c = m.geometry.attributes.color; m.material = c ? pale : new THREE.MeshBasicMaterial({ color: kinds[k][1] }); m.castShadow = false; m.geometry = m.geometry.clone(); } }); hulls.forEach((m) => m.removeFromParent()); o.position.set(0, -0.21, 0); o.scale.setScalar(0.52); return grp(o); })());
  return { ring: small(ring), ghost, GHOSTS, faces: faces(), awake: awake(), wear: [wearing(0), wearing(1), wearing(2, 0.8)], nose, leaves: leaf(), mound: big(new Lump().add(ball(0.24, 12, 7).scale(1, 0.6, 1), SOIL, 0, 0)), crumb: small(new Lump().add(tor(0.31, 0.055, 12).rotateX(PI / 2).scale(1, 0.8, 1), SOIL, 0, -0.02)), arm: small(new Lump().add(cyl(0.05, 0.05, 1, 6).translate(0, 0.5, 0), LEAF2)), mitt: big(new Lump().add(ball(0.095, 9, 6).scale(1.1, 0.85, 1.1), LEAF).add(ball(0.045, 6, 5), LEAF, 0.02, 0.05, 0.07), 0.016) };
}

/** The grumpy cloud. It never wants to, and it is always proud afterwards. It carries the cord: pull it and it puts on another weather. */
export class Cloud {
  constructor(kit) {
    const k = new Lump(), g = this.g = new THREE.Group(), C = '#c3ccff', L = '#e6eaff'; for (const [x, y, z, r, c] of [[0, 0, 0, 0.36, L], [-0.36, -0.06, 0, 0.26, C], [0.36, -0.05, 0, 0.27, C], [-0.17, 0.2, -0.06, 0.25, L], [0.2, 0.17, -0.06, 0.22, L], [0, -0.13, 0.1, 0.25, C]]) k.add(ball(r, 12, 8).scale(1.08, 0.86, 0.86), c, x, y, z); this.skin = big(k, 0.024);
    const F = {}, make = (n, fn) => { const l = new Lump(); for (const q of [-1, 1]) fn(l, q); fn(l, 0); F[n] = small(l); }, brow = (l, q, a) => l.add(new THREE.BoxGeometry(0.15, 0.04, 0.01).rotateZ(q * a), DARK, q * 0.13, 0.14, 0.355), eye = (l, q) => l.add(D(0.042, 9).scale(1, 1.25, 1), DARK, q * 0.125, 0.045, 0.35).add(D(0.016, 6), '#ffffff', q * 0.125 + 0.012, 0.066, 0.357);
    make('grump', (l, q) => (q ? (eye(l, q), brow(l, q, 0.45)) : l.add(arc(0.06, 0.018, true), DARK, 0, -0.1, 0.362))); make('squeeze', (l, q) => (q ? l.add(new THREE.BoxGeometry(0.11, 0.032, 0.01).rotateZ(-q * 0.5), DARK, q * 0.13, 0.07, 0.352).add(new THREE.BoxGeometry(0.11, 0.032, 0.01).rotateZ(q * 0.5), DARK, q * 0.13, 0.02, 0.352).add(D(0.07, 10), '#ff9fb4', q * 0.27, -0.06, 0.3) : l.add(D(0.03, 8), DARK, 0, -0.09, 0.366)));
    make('proud', (l, q) => (q ? l.add(arc(0.052, 0.017, true), DARK, q * 0.125, 0.04, 0.35).add(D(0.045, 8).scale(1.4, 0.8, 1), '#ff9fb4', q * 0.24, -0.04, 0.315) : l.add(arc(0.055, 0.017), DARK, 0, -0.06, 0.362))); make('sleep', (l, q) => (q ? l.add(arc(0.055, 0.017), DARK, q * 0.13, 0.06, 0.35) : l.add(D(0.028, 8), DARK, 0, -0.07, 0.366))); make('peek', (l, q) => (q < 0 ? l.add(arc(0.055, 0.017), DARK, q * 0.13, 0.06, 0.35) : q ? (eye(l, q), brow(l, q, 0.4)) : l.add(new THREE.BoxGeometry(0.1, 0.024, 0.01), DARK, 0, -0.09, 0.366)));
    this.face = F; this.skin.add(...Object.values(F)); this.wear = kit.wear.map((m) => m.clone()); this.wear[0].position.set(0, 0.05, 0.4); this.wear[1].position.set(-0.02, 0.34, 0); this.wear[2].scale.setScalar(1.05); this.wear[2].position.set(0.02, 0.3, 0); this.skin.add(...this.wear);
    const c = new Lump(); c.add(cyl(0.017, 0.017, 0.42, 5), DARK, 0, -0.21).add(ball(0.085, 10, 7), RED, 0, -0.47).add(tor(0.05, 0.02, 9), GOLD, 0, -0.39); this.cord = big(c, 0.016); this.cord.position.set(0.4, -0.16, 0.12); const z = new Lump(); z.add(ball(0.09, 9, 7), '#d8f1ff'); this.bub = small(z); this.bub.position.set(0.02, -0.08, 0.4); g.add(this.skin, this.cord, this.bub);
    Object.assign(this, { at: V(-3, 2.6, 0.5), to: V(-3, 2.6, 0.5), pulled: -9, knock: -9, mood: '', w: -1, wring: 0, lean: 0 }); this.set('grump', null); g.position.copy(this.at);
  }
  /** mood: grump, squeeze, proud, sleep, peek. w: which weather it wears, or null. cord: may it be pulled? */
  set(mood, w, cord = false) { if (mood !== this.mood) { this.mood = mood; for (const [n, m] of Object.entries(this.face)) m.visible = n === mood; } if (w !== this.w) { this.w = w; this.wear.forEach((m, i) => { m.visible = i === w; }); } this.cord.visible = cord; }
  pull(t) { this.pulled = t; this.knock = t; }
  update(t, dt, calm) {
    const p = this.at, k = 1 - exp(-dt * (this.quick ? 16 : 5)), vx = this.to.x - p.x; p.lerp(this.to, k); const sl = this.mood === 'sleep', bob = calm ? 0 : sin(t * (sl ? 1.1 : 1.7)) * (sl ? 0.03 : 0.07); this.g.position.set(p.x, p.y + bob, p.z); this.lean += (cl(-vx * 0.35, -0.35, 0.35) - this.lean) * min(1, dt * 9); this.skin.rotation.z = calm ? 0 : this.lean + (this.wring ? sin(t * 38) * 0.05 : 0);
    const e = spring(t - this.knock, calm ? 0.1 : 0.26), w = this.wring; this.skin.scale.set((1 - 0.32 * w) / Math.sqrt(e), (1 + 0.22 * w) * e * (sl ? 0.86 + (calm ? 0 : sin(t * 1.1) * 0.04) : 1), 1 / Math.sqrt(e)); const c = t - this.pulled; this.cord.position.y = -0.16 - (c < 0.5 ? 0.22 * exp(-c * 6) * abs(cos(c * 14)) : 0); this.cord.rotation.z = calm ? 0 : sin(t * 2.3) * 0.1 + this.lean; this.bub.visible = sl; if (sl) { const q = calm ? 0.7 : (t % 3.2) / 3.2; this.bub.scale.setScalar(q > 0.94 ? 0.01 : 0.35 + q * 1.15); }
  }
}

/** What flies from one thing to the next in a chain. */
export const SIGNAL = {
  beat: () => { const k = new Lump(); for (const q of [-1, 1]) k.add(ball(0.11, 9, 6).scale(1.25, 0.9, 0.7), DARK, q * 0.17, 0, 0).add(new THREE.BoxGeometry(0.045, 0.46, 0.05), DARK, q * 0.17 + 0.1, 0.22, 0); return k.add(new THREE.BoxGeometry(0.39, 0.1, 0.05), DARK, 0.1, 0.45, 0); },
  light: () => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 + PI / 2, r = i % 2 ? 0.13 : 0.3; s[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } return new Lump().add(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }), '#ffe03a'); },
  puff: () => { const k = new Lump(); for (const [x, y, r] of [[-0.15, 0, 0.15], [0.14, 0, 0.17], [0, 0.11, 0.17]]) k.add(ball(r, 9, 6), '#ffffff', x, y, 0); return k; },
  ball: () => new Lump().add(ball(0.22, 14, 9), RED).add(tor(0.215, 0.03, 16), WHITE), drip: () => new Lump().add(ball(0.17, 12, 8), '#4fc3e8').add(new THREE.ConeGeometry(0.15, 0.3, 10), '#4fc3e8', 0, 0.2).add(ball(0.04, 6, 5), '#ffffff', -0.06, 0.05, 0.14),
  boo: () => { const k = new Lump().add(ball(0.21, 12, 8), '#c9a4ff').add(cyl(0.21, 0.24, 0.2, 10), '#c9a4ff', 0, -0.1); for (const q of [-1, 1]) k.add(D(0.036, 8).scale(1, 1.4, 1), DARK, q * 0.075, 0.04, 0.216); return k.add(D(0.045, 9).scale(1, 1.3, 1), MOUTH, 0, -0.07, 0.24); },
};
export const signal = (n) => big(SIGNAL[n](), 0.02);
export { mesh };
