// The pictures for shared/arenatoys.js: big toys that hop about, the hand that grabs them, and what they make of you.
import * as THREE from 'three';
import { COLORS } from '../shared/catalog.js';
import { bend, blocked, clear, slide } from '../shared/fair.js';
import { POTIONS } from '../shared/arena.js';
import { BAND, CARRY, END, FOOT, HAMMER, HUGE, LOONS, MALLET, SKATES, LIE, SKATE, STALL, TIME, TOY, TOYS, kinds, marching, onGround, oven, glass, MORE } from '../shared/arenatoys.js';
import { ball, box } from './avatar.js';
import { Clay, K, P, bottle, cyl, eye, held, photo } from './fair.js';
import { ink } from './ink.js';
import { sign } from './townworld.js';

const S = Math.sin, C = Math.cos, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, wrap = (a) => Math.atan2(S(a), C(a)), O = new THREE.Object3D(), V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
/** up: how much taller Huge makes you, down: and how far you look down with it (tall screen, wide screen). wee: for a moment afterwards you are a bit too small. grab: seconds the hand is out. */
const LOOK = { up: 4.1, down: [0.54, 0.38], wee: -0.27, weeT: 1.15, grab: 0.36, calm: 0.35 }, LOON = ['#ff5a7a', '#ffd23a', '#4fc3ff', '#8be04e', '#c98bff'];
/** Two at once, as one joke. */
const PAIR = { '0,2': 'Steamroller!', '0,3': 'Giant band!', '2,3': 'Party train!' };

// ---------- shapes ----------
const legs = (k, y = 0, w = 0.2) => { for (const q of [-1, 1]) k.add(cyl(0.05, 0.06, 0.2, 8), '#ffb03a', q * w, y + 0.14, 0).add(ball(0.13, 12, 9).scale(1, 0.62, 1.45), '#ff8a1f', q * w, y + 0.06, 0.07); return k; };
const grin = (k, y, z, w = 0.1, c = K, x = 0) => k.add(new THREE.TorusGeometry(w, 0.024, 6, 12, Math.PI).rotateZ(Math.PI), c, x, y, z);
const eyes = (k, y, z, r, w, x = 0) => { eye(k, x - w, y, z, r); eye(k, x + w, y, z, r); return k; };
function boot(c = '#f4402c', sole = P, cuff = '#ffc91f', low = 0) { const k = new Clay().add(box(0.5, 0.13, 1.06, 0.06), sole, 0, 0.07, 0.12).add(ball(0.3, 18, 12).scale(0.86, 0.72, 1), c, 0, 0.25, 0.36).add(box(0.44, 0.34, 0.6, 0.1), c, 0, 0.28, 0).add(cyl(0.23, 0.24, 0.5 - low, 16), c, 0, 0.62 - low / 2, -0.16).add(new THREE.TorusGeometry(0.235, 0.075, 8, 18).rotateX(1.5708), cuff, 0, 0.88 - low, -0.16); for (const y of low ? [0, 1] : [0, 1, 2]) k.add(cyl(0.022, 0.022, 0.3, 6).rotateZ(1.5708), P, 0, low ? 0.47 : 0.49 + y * 0.12, low ? 0.32 - y * 0.13 : 0.13 - y * 0.035); return k; }
const wheel = () => new Clay().add(cyl(0.17, 0.17, 0.15, 16).rotateZ(1.5708), '#ff4f9a').add(cyl(0.08, 0.08, 0.17, 10).rotateZ(1.5708), P).done();
const WHEELS = [[-0.33, 0, 0.42], [0.33, 0, 0.42], [-0.33, 0, -0.22], [0.33, 0, -0.22]];
const balloon = () => new Clay().add(ball(0.34, 16, 12).scale(1, 1.16, 1), '#fff', 0, 1.35).add(new THREE.ConeGeometry(0.07, 0.1, 8), '#fff', 0, 0.93).add(cyl(0.012, 0.012, 0.9, 4), '#8a7f99', 0, 0.45).done();
function mallet() { const k = new Clay().add(cyl(0.3, 0.3, 0.86, 18).rotateZ(1.5708), '#e9a04a', 0, 1.02).add(cyl(0.055, 0.065, 1, 10), '#c98b4d', 0, 0.5).add(ball(0.09, 9, 7), '#f4402c', 0, 0.02); for (const q of [-1, 1]) k.add(cyl(0.33, 0.33, 0.14, 18).rotateZ(1.5708), '#f4402c', q * 0.34, 1.02).add(cyl(0.24, 0.24, 0.03, 16).rotateZ(1.5708), P, q * 0.435, 1.02); return k; }
const SHAPE = {
  [TOY + HUGE]: () => grin(eyes(boot(), 0.5, 0.5, 0.13, 0.13), 0.27, 0.66, 0.12).done(),
  [TOY + LOONS]: () => { const k = grin(eyes(legs(new Clay()).add(ball(0.25, 14, 10).scale(1, 0.86, 1), '#ff8a1f', 0, 0.36), 0.42, 0.18, 0.09, 0.09), 0.3, 0.23, 0.07); [[-0.36, 1.25, 0.06], [0.37, 1.32, -0.04], [0, 1.62, 0]].forEach(([x, y, z], i) => { const l = Math.hypot(x, y - 0.85); k.add(ball(0.29, 16, 12).scale(1, 1.16, 1), LOON[i], x, y, z).add(ball(0.06, 7, 5).scale(1, 1.5, 0.5), '#fff', x - 0.1, y + 0.13, z + 0.24).add(cyl(0.014, 0.014, l, 4).rotateZ(-Math.atan2(x, y - 0.85)), K, x / 2, 0.58 + (y - 0.85) / 2, z / 2); }); return k.done(); },
  [TOY + SKATES]: () => { const k = boot('#3aa0ff', P, '#fff'); for (const [x, y, z] of WHEELS) k.add(cyl(0.17, 0.17, 0.15, 16).rotateZ(1.5708), '#ff4f9a', x, y, z + 0.1).add(cyl(0.08, 0.08, 0.17, 10).rotateZ(1.5708), P, x, y, z + 0.1); for (const q of [-1, 1]) for (const i of [0, 1, 2]) k.add(ball(0.13, 9, 7).scale(0.4, 0.6, 1.5).rotateX(0.5 - i * 0.35), '#fff', q * 0.29, 0.72 - i * 0.12, -0.36 + i * 0.04); return grin(eyes(k, 0.5, 0.5, 0.13, 0.13), 0.27, 0.66, 0.12).done().translate(0, 0.14, 0); },
  [TOY + BAND]: () => { const k = legs(new Clay()).add(cyl(0.42, 0.42, 0.5, 20), '#f4402c', 0, 0.5).add(cyl(0.45, 0.45, 0.08, 20), '#ffc91f', 0, 0.28).add(cyl(0.45, 0.45, 0.08, 20), '#ffc91f', 0, 0.74).add(cyl(0.4, 0.4, 0.03, 20), P, 0, 0.8); for (const q of [-1, 1]) k.add(cyl(0.025, 0.025, 0.52, 6).rotateZ(q * 1.05), '#c98b4d', q * 0.28, 1.02, 0.05).add(ball(0.07, 8, 6), P, q * 0.07, 0.9, 0.05); return grin(eyes(k, 0.58, 0.38, 0.12, 0.14), 0.42, 0.44, 0.1).done(); },
  [TOY + MALLET]: () => grin(eyes(mallet(), 1.08, 0.27, 0.12, 0.13), 0.92, 0.31, 0.09).done(),
  [0]: () => { const k = new Clay(); for (const q of [-1, 1]) { k.add(cyl(0.3, 0.3, 0.13, 22).rotateX(1.5708), '#ffc91f', q * 0.34, 0.54).add(new THREE.TorusGeometry(0.29, 0.035, 7, 22), '#ff9d1f', q * 0.34, 0.54, 0.05).add(cyl(0.05, 0.06, 0.2, 8), '#ffb03a', q * 0.34, 0.14).add(ball(0.13, 12, 9).scale(1.2, 0.62, 1.45), '#ff8a1f', q * 0.34, 0.06, 0.07); grin(eyes(k, 0.6, 0.06, 0.08, 0.09, q * 0.34), 0.47, 0.08, 0.08, K, q * 0.34); } return k.done(); },
  [1]: () => { const k = legs(new Clay()).add(ball(0.38, 18, 13).scale(1.08, 0.94, 1), '#f4402c', 0, 0.54).add(cyl(0.03, 0.04, 0.16, 6), '#5fbf3f', 0, 0.96); for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.08, 0.3, 5).rotateZ(-1.25).rotateY(i * 1.257), '#5fbf3f', C(i * 1.257) * 0.13, 0.9, -S(i * 1.257) * 0.13); return eyes(k, 0.62, 0.28, 0.13, 0.14).add(ball(0.09, 9, 7).scale(1, 1.2, 0.5), K, 0, 0.4, 0.36).done(); },
  [2]: () => grin(eyes(legs(new Clay()).add(ball(0.38, 18, 13), '#4a3f66', 0, 0.56).add(cyl(0.12, 0.13, 0.12, 12), '#8a94d8', 0, 0.95).add(cyl(0.022, 0.022, 0.24, 6).rotateZ(-0.5), '#c98b4d', 0.06, 1.08).add(new THREE.OctahedronGeometry(0.13), '#ff7a2e', 0.13, 1.22).add(new THREE.OctahedronGeometry(0.07), '#ffe14a', 0.13, 1.24, 0.08), 0.62, 0.28, 0.13, 0.14), 0.44, 0.36, 0.1, P).done(),
  [3]: () => grin(eyes(legs(new Clay()).add(ball(0.26, 14, 11), '#ff4f7d', -0.18, 0.8).add(ball(0.26, 14, 11), '#ff4f7d', 0.18, 0.8).add(new THREE.ConeGeometry(0.42, 0.6, 20).rotateX(Math.PI).scale(1, 1, 0.68), '#ff4f7d', 0, 0.47).add(box(0.3, 0.1, 0.03, 0.01).rotateZ(0.5), '#ffd9b0', 0.22, 0.92, 0.23), 0.72, 0.22, 0.1, 0.12), 0.58, 0.27, 0.08).done(),
};
/** You, but small, with a tall hat and a trumpet. */
function little(lk) {
  const c = (i) => COLORS[i], c1 = c(lk.c1), c2 = c(lk.c2), c3 = c(lk.c3), k = new Clay(), sp = lk.species; for (const q of [-1, 1]) k.add(ball(0.09, 9, 7).scale(1, 0.7, 1.5), c2, q * 0.1, 0.05, 0.03).add(cyl(0.05, 0.05, 0.14, 7), c(lk.c4), q * 0.1, 0.14);
  k.add(cyl(0.13, 0.19, 0.28, 12), c3, 0, 0.32).add(ball(0.27, 16, 12).scale(1.08, 0.95, 0.95), c1, 0, 0.64).add(cyl(0.17, 0.15, 0.27, 14), '#f4402c', 0, 0.98).add(cyl(0.18, 0.18, 0.05, 14), '#ffc91f', 0, 0.88).add(ball(0.08, 8, 6).scale(0.8, 1.6, 0.8), '#4fc3ff', 0, 1.2); eyes(k, 0.69, 0.2, 0.075, 0.1);
  for (const q of [-1, 1]) { if (sp === 2) k.add(ball(0.07, 8, 6).scale(0.8, 2.6, 0.6).rotateZ(-q * 0.35), c1, q * 0.24, 0.98, -0.05); else if (sp === 3) k.add(ball(0.1, 8, 6), c1, q * 0.22, 0.86); else if (sp !== 5 && sp !== 6) k.add(new THREE.ConeGeometry(0.1, 0.22, 5).rotateZ(-q * 0.5), c1, q * 0.23, 0.86); k.add(cyl(0.035, 0.04, 0.24, 6).rotateX(1.2).rotateY(-q * 0.4), c3, q * 0.13, 0.42, 0.13).add(ball(0.06, 7, 5), P, q * 0.08, 0.47, 0.24); }
  return k.add(cyl(0.025, 0.025, 0.34, 7).rotateX(1.5708), '#ffc91f', 0, 0.51, 0.36).add(new THREE.CylinderGeometry(0.13, 0.03, 0.14, 12).rotateX(1.5708), '#ffe14a', 0, 0.51, 0.57).done();
}
/** The boot you took, two and a half metres of it. The striped sock is one metre long and gets pulled to length. */
const shoe = () => boot().done().scale(2.35, 2, 2.35), sock = () => { const k = new Clay(); for (let i = 0; i < 12; i++) k.add(cyl(0.31, 0.31, 1 / 12, 14), i % 2 ? '#ffc91f' : P, 0, (i + 0.5) / 12); return k.done(); };

const paint = () => ink('#fff', { key: 'crate', vertexColors: true, noRim: true, paint: 'flatten_=.45;' });
/** One shape, a few copies, one draw, and none at all while nobody needs it. The shape is only made when it is first wanted. */
function some(X, make, n) {
  let m = null, i = 0; return {
    put(o, c) { if (!m) { m = new THREE.InstancedMesh(make(), X.mat, n); m.frustumCulled = m.castShadow = m.receiveShadow = false; m.userData.noInk = true; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (c) m.setColorAt(0, tint.set('#fff')); X.g.g.add(m); } if (i >= n) return; o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (c) m.setColorAt(i, tint.set(c)); i++; },
    end() { if (!m) return; m.visible = i > 0; m.count = i; if (i) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } i = 0; }, off() { if (m) { m.removeFromParent(); m.geometry.dispose(); m.dispose(); } } };
}
function kit(g) {
  if (g.toys_) return g.toys_; const X = { g, mat: paint(), geo: {}, who: [0, 1].map(() => TOYS.map(() => ({ a: -99, b: -99, on: false }))), grab: null, k: 0, dy: 0, dp: 0, foot: [null, null], hit: null, cnt: {}, wordT: -9, pos: [[], []], seen: [], uses: 0, held: -1, ring: 0 };
  X.loon = some(X, balloon, 40); X.band = [0, 1].map((i) => some(X, () => little(i ? g.av[1].look : g.app.profile.look), 6)); X.shoe = some(X, shoe, 2); X.leg = some(X, sock, 2); return (g.toys_ = X);
}
const geo = (X, t) => (X.geo[t] ||= SHAPE[t] ? SHAPE[t]() : bottle(t - TOY - TOYS.length)), left = (g, w, i) => { const q = g.toys_?.who[w][i]; return q && g.T >= q.a ? Math.max(0, q.b - g.T) : 0; }, slow = (g) => (g.W.calm ? LOOK.calm : 1), snd = (g, n, o) => g.app.audio.toy?.(n, o), far = (g, x, z) => Math.hypot(x - g.me.x, z - g.me.z);

/** Something heavy comes down: rings, dust, a rumble if it is near. */
const DUST = ['#c98b4d', '#fff1d6'], land = (g, x, z, r, ms, c, n = 10, size = 0.45, loud = far(g, x, z) < 14) => { g.fx.ring(x, z, r, ms, c); g.fx.puff(x, 0.25, z, DUST, n, size, 5, 1.6); if (loud) g.snd('quake'); };
/** A picture may be in two places, so each place has its own copy. */
const copy = (c, e = document.createElement('canvas')) => { e.width = c.width; e.height = c.height; e.getContext('2d').drawImage(c, 0, 0); return e; };

// ---------- what lies there ----------
function lay(g, m, t) {
  const X = kit(g), b = new THREE.Group(), o = new THREE.Mesh(geo(X, t), X.mat); o.userData.noInk = true; b.add(o); b.position.set(m.x, 0, m.z); g.g.add(b); const u = m.by !== undefined && g.who(m.by) ? g.you.tr : null;
  g.drops.set(m.id, { id: m.id, x: m.x, z: m.z, type: t, g: b, o: { rotation: {}, position: {}, material: { dispose() {} } }, t: g.T, n: 0, yaw: 0, own: true, gold: !!m.g, no: m.no, fly: u ? { x: u.x, z: u.z } : null, X: m.x, Z: m.z }); if (m.far) { const r = new THREE.Mesh(X.ray ||= new THREE.CylinderGeometry(0.6, 0.25, 16, 10, 1, true), (X.rayM ||= [])[+!!m.g] ||= new THREE.MeshBasicMaterial({ color: m.g ? '#ffc400' : '#dff3ff', transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide })); r.userData.noInk = true; r.position.set(m.x, 8, m.z); g.g.add(r); /* and what it is floats above the roofs */ const up = new THREE.Mesh(geo(X, t), X.mat); up.userData.noInk = true; g.g.add(up); Object.assign(g.drops.get(m.id), { ray: r, up, big: t < TOY + TOYS.length ? 1 : 1.8 }); } if (u) { g.you.sw = { m: 'upper', s: 1, t: 0 }; g.pop(u.x, 2.6, u.z, 'Catch!', 'gold'); snd(g, 'whistle'); } else { g.snd('gift'); g.fx.star(m.x, 1, m.z, ['#ffc91f'], 1.7); } return true;
}
/** They hop on the spot, turn to you, and when you come near they cannot wait. */
function hop(g, d, dt) {
  const T = g.T, u = T - d.t, p = g.me, c = slow(g), x = d.X, z = d.Z; if (d.fly && u < 0.7) { const k = u / 0.7; d.g.position.set(mix(d.fly.x, x, k), 1.6 * (1 - k) + 2.4 * 4 * k * (1 - k), mix(d.fly.z, z, k)); d.g.rotation.set(k * 6.28, d.yaw, 0); d.g.scale.setScalar(0.5 + 0.7 * k); return; }
  const full = p.potion && d.type >= TOY; /* the old four never go into a pocket */ let bd = 5, n = null; if (d.no !== undefined && Math.hypot(p.x - x, p.z - z) > 2.6) d.no = undefined; for (const q of [full || d.no !== undefined ? null : p]) { if (!q || q.state) continue; const w = q.tr || q, l = Math.hypot(w.x - x, w.z - z); if (l < bd) { bd = l; n = w; } } if (n && bd > 1.7 && u > 0.35) { d.X += (n.x - x) / bd * 2.4 * dt; d.Z += (n.z - z) / bd * 2.4 * dt; } d.x = d.X; d.z = d.Z;
  const v = u / (n ? 0.5 : 0.7), k = v % 1, up = Math.min(1, k / 0.72), sq = k < 0.72 ? 1 + 0.12 * S(up * 3.14) : 1 - 0.24 * S((k - 0.72) / 0.28 * 3.14), grow = Math.min(1, u * 4), l = far(g, x, z); if (Math.floor(v) !== d.n) { d.n = Math.floor(v); if (l < 9) snd(g, 'bounce', { vol: 0.3, semi: n ? 5 : 0 }); if (d.n % 2 && l > 3) g.fx.ring(d.X, d.Z, 1, 420, '#ffe9a8'); }
  const y = (n ? 0.62 : 0.45) * 4 * up * (1 - up) * mix(0.4, 1, c), a = Math.atan2(p.x - x, p.z - z) + S(v * 3.14) * 0.3; d.yaw += wrap(a - d.yaw) * Math.min(1, dt * 7); const w = (full || d.no !== undefined) && !p.state ? cl((l - 1) / 3, 0, 1) : 1; /* with a full pocket he makes himself small, nobody stands in your picture */ d.sm = mix(d.sm ?? 1, 0.5 + 0.5 * w, Math.min(1, dt * 6)); const s = 1.22 * grow * d.sm; d.g.position.set(d.X, y, d.Z); d.g.rotation.set(0, d.yaw, S(v * 3.14) * 0.12); d.g.scale.set(s / Math.sqrt(sq), s * sq, s / Math.sqrt(sq)); if (d.ray) { const w = cl(l / 8, 0.7, 2.6); d.ray.visible = d.up.visible = l > 5; d.ray.scale.set(w, 1, w); d.up.scale.setScalar(d.big * w * 1.3); d.up.rotation.y = T * 1.3; d.up.position.set(d.X, 4.6 + 0.6 * w + 0.18 * S(T * 2) * c, d.Z); } if (u > 18 && !d.ray) d.g.visible = S(T * 8) > -0.5;
}
/** The hand goes out and gets it. */
function take(g, id, who) {
  const d = g.drops.get(id), X = kit(g); if (!d?.own) return; g.drops.delete(id); d.g.removeFromParent(); d.ray?.removeFromParent(); d.up?.removeFromParent(); if (who < 0) { g.fx.puff(d.x, 0.6, d.z, ['#fff1d6', '#ffe14a'], 8, 0.3, 2.5); snd(g, 'plip'); return; }
  if (g.who(who)) { g.fx.boom(d.x, 1, d.z, ['#ffc91f', '#ff8fb8'], 0.6); return; } X.grab?.g.removeFromParent(); d.g.visible = true; g.g.add(d.g); X.grab = { t: g.T, g: d.g, x: d.x, y: d.g.position.y + 0.5, z: d.z }; g.snd('whoosh');
}
/** The left hand, while it is out. */
function grab(g, X, h) {
  const q = X.grab, u = (g.T - q.t) / LOOK.grab, cam = g.W.cam; if (u >= 1) { q.g.removeFromParent(); X.grab = null; g.fx.star(q.g.position.x, q.g.position.y, q.g.position.z, ['#ffc91f'], 0.5, true); return; }
  const open = u < 0.4, e = open ? S(u / 0.4 * 1.57) : C((u - 0.4) / 0.6 * 1.57); cam.updateMatrixWorld(); V.set(q.x, q.y, q.z); cam.worldToLocal(V); if (V.z > -0.5) V.set(-0.1, -0.5, -1); V.multiplyScalar(1.5 / Math.max(1.5, V.length())); h.position.lerp(V, e); h.rotation.set(-0.2 * e, 0, 0.3 * e); h.scale.setScalar(h.scale.x * (1 + 0.35 * e)); h.userData.o.visible = open; h.userData.f.visible = !open;
  if (open) return q.g.scale.setScalar(mix(1.2, 0.5, u / 0.4)); V.copy(h.position); V.y += 0.1; V.z -= 0.1; q.g.position.copy(cam.localToWorld(V)); q.g.scale.setScalar(0.42 * (1.2 - u * 0.7)); q.g.rotation.y += 0.2;
}

// ---------- the pocket ----------
/** Both arms up and arrows going up. The picture for magic has two big hands that come at you (STEP.both in arena.js). */
const RAISED = '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 46V36L10 27V14M30 46V36L38 27V14" stroke="#1a1220" stroke-width="10"/><path d="M18 46V36L10 27V14M30 46V36L38 27V14" stroke="#ffd9a8" stroke-width="4.5"/><path d="M13 47V40q11-7 22 0v7z" fill="#37c8f0" stroke="#1a1220" stroke-width="3"/><circle cx="24" cy="27" r="7.5" fill="#ffd9a8" stroke="#1a1220" stroke-width="3"/><path d="M24 16V4M18.5 9L24 3l5.5 6" stroke="#f4402c" stroke-width="4.5"/></g></svg>';
/** Seconds both hands stay up until what you carry is used. */
const HOLD = 0.65, /* gap: a hand may tremble that long. down: so long they have to be down before they count again. nearer: how much bigger both hands get in a push, compared to the head */ SIGN = { gap: 0.3, down: 0.4, nearer: 1.15 }, KNOWN = 'fd_hold', can = () => { try { return !!localStorage[KNOWN]; } catch { return false; } }, X_ = (g) => g.toys_, nameOf = (i) => (i < TOYS.length ? TOYS[i].name.replace('!', '') : POTIONS[i - TOYS.length].name);
/** When is it good? Three words, the first few times you carry one. */
const WHEN = ['When they surround you', 'Good against big ones', 'Through a whole row', 'When you are busy', 'Best on dizzy ones'];
/** It is yours now, and nothing happens until you say so. */
function got(g, i, gold = false) {
  const X = kit(g), how = { hand: WHEN[i] || '', touch: 'Tap it when you need it' }[g.inp] ?? 'Press 5 when you need it', n = X.seen[i] = (X.seen[i] || 0) + 1; g.snd('gift');
  X.gild = gold; g.$.pot.classList.toggle('gild', gold); g.word(nameOf(i), gold ? 'small gold' : 'small', 1500, X.uses < 2 && !gold ? how : gold && (X.gn = (X.gn || 0) + 1) < 3 ? 'Golden: lasts longer' : n < 3 ? WHEN[i] || POTIONS[i - TOYS.length].say : '');
}
/** Pictures for the button, one at a time and only when nothing else is going on. */
function pic(g, X, i) { const P_ = g.F.pics ||= {}, k = `t${i}`; if (!P_[k]) { const r = new THREE.Group(), o = new THREE.Mesh(geo(X, TOY + i), X.mat); o.scale.setScalar(i < TOYS.length ? 1.9 : 4); r.add(o); try { P_[k] = photo(g.W, 0, { g: r }); } catch { return null; } } return P_[k]; }
/** Is this what it is for? Heavy ones about, or a crowd, or hardly any health left. */
function moment(g, i) { const p = g.me; let n = 0, big = false; for (const o of g.mon.values()) { const d = Math.hypot(o.vx - p.x, o.vz - p.z); if (d < 6.5) n++; if (d < 10 && (o.k.boss || o.size > 1.3)) big = true; } return i === LOONS || i === MALLET ? big : n > 4 || (n > 1 && p.hp < p.max * 0.4); }
/** The button with the bottle shows what you really carry, a ring runs round it while both hands are up, and it jumps when this is the moment. */
function pocket(g, X, dt) {
  const v = g.me.potion, i = v ? onGround(v - 1) : -1, $ = g.$.pot, T = g.T; if (i !== X.held) {
    if (X.held >= 0 && i < 0) X.uses++; X.held = i; if (i >= 0) { const c = pic(g, X, i); if (c) { X.cv = copy(c, X.cv); X.cv.className = 'ar-pic'; if (!X.cv.isConnected) $.prepend(X.cv); } $.classList.toggle('pic', !!c); $.setAttribute('aria-label', `Use: ${nameOf(i)}`); }
  }
  const b = X.both, k = b && !b.done ? cl((T - b.t) / HOLD, 0, 1) : 0; if (k !== X.ring) { X.ring = k; $.style.setProperty('--u', k.toFixed(2)); }
  if (i >= 0 && T > (X.askT ?? 0)) { X.askT = T + 0.3; /* a camera: somebody who holds both hands up, on the button, until it has worked once */ const how = g.inp === 'hand' && !(X.can ??= can()); if (how !== X.how) { X.how = how; if (how && !X.hands) { X.hands = document.createElement('i'); X.hands.innerHTML = RAISED; $.append(X.hands); } $.classList.toggle('how', how); } const now = moment(g, i); if (now !== X.now) { X.now = now; $.classList.toggle('now', now); } }
  // full pocket next to another one: stay and you swap
  let q = null; if (v && !g.me.state) for (const d of g.drops.values()) if (d.own && d.type >= TOY && d.no === undefined && Math.hypot(d.X - g.me.x, d.Z - g.me.z) < LIE.by) q = d; if (g.spotNow >= 0) q = null; const A = g.$; if (q) { if (X.near !== q) { X.near = q; X.nearT = 0; const n = q.type - TOY, c = pic(g, X, n); A.ai.textContent = ''; if (c) A.ai.append(copy(c)); A.an.textContent = nameOf(n); A.as.textContent = 'Stay to swap'; A.ae.textContent = ''; A.ask.dataset.k = 'ok'; A.ask.classList.add('on'); } X.nearT += dt; A.ring.style.strokeDasharray = `${cl(X.nearT / LIE.swap, 0, 1) * 100} 100`; } else if (X.near) { X.near = null; if (g.spotNow < 0) A.ask.classList.remove('on'); A.ring.style.strokeDasharray = '0 100'; }
  if (g.F.spots) prices(g, X); if (X.goods) { X.goods.rotation.y = T * 1.1; X.goods.position.y = 1.35 + 0.06 * S(T * 2.4); }
}
/** The counter of the stall. */
function shelf(g, X) {
  const s = g.F.spots.find((q) => q?.k === 'potion'), { i, c } = X.sale || {}; if (!s || i === undefined) return; X.cost0 ??= s.cost; X.say0 ??= [s.name, s.say]; const pc = pic(g, X, i); if (pc) g.F.pics[`s${s.i}`] = pc; s.cost = c; s.name = nameOf(i); s.say = i < TOYS.length ? WHEN[i] : POTIONS[i - TOYS.length].say; X.goods ||= g.g.add(new THREE.Mesh(geo(X, TOY + i), X.mat)).children.at(-1); X.goods.userData.noInk = true; X.goods.geometry = geo(X, TOY + i); X.goods.scale.setScalar(i < TOYS.length ? 0.85 : 1.5); X.goods.position.set(s.x + S(s.y) * 0.1, 1.35, s.z + C(s.y) * 0.1);
  if (s.tag) s.tag.visible = false; X.tag?.removeFromParent(); X.tag = sign(`${c}`, 1.1, 0.44, X.sale.g ? '#d99a00' : '#f4402c'); X.tag.position.set(s.x + S(s.y) * 0.5, g.W.tall ? 0.62 : 2.6, s.z + C(s.y) * 0.5); /* on a wide screen the magic button would lie on it */ X.tag.rotation.y = s.y; g.g.add(X.tag);
}

/** The oven and the drinks: what the next one costs you now stands on the sign, and a second glass has its own name. */
function prices(g, X) {
  X.shop ??= g.F.spots.filter((q) => q?.k === 'oven' || q?.k === 'perk').map((s) => ({ s, was: [s.cost, s.name, s.say], c: s.cost, t: null })); const p = g.me;
  for (const o of X.shop) if (o.s.k === 'perk' && !o.low && (o.low = true)) o.s.tag?.position.set(0, 2.5, 0.55); /* above the machine it was cut off as soon as you stood in front of it */
  for (const o of X.shop) {
    const { s } = o, more = s.k === 'perk' && g.full && p.perks.includes(s.p), c = s.k === 'oven' ? oven(p.guns || [], g.full ? p.cur : -1) : more ? glass(p, s) : o.was[0]; if (c === o.c) continue; o.c = s.cost = c;
    if (s.k === 'perk') { s.name = more ? MORE.name[s.p] : o.was[1]; s.say = more ? MORE.say[s.p] : o.was[2]; } const t = s.tag; if (!t?.parent) continue; const b = sign(`${c}`, 1.15, 0.5, s.k === 'oven' ? '#5a3fc0' : '#f4402c'); b.position.copy(t.position); t.visible = false; o.t?.removeFromParent(); t.parent.add(o.t = b);
  }
}
/** The fair is used again: everything as it was. */
function reset(X) { for (const o of X.shop || []) { [o.s.cost, o.s.name, o.s.say] = o.was; o.t?.removeFromParent(); if (o.s.tag) o.s.tag.visible = true; } X.shop = null; }

// ---------- what it makes of you ----------
function start(g, m) {
  const X = kit(g), w = g.who(m.who), q = X.who[w], T = g.T, i = m.i; let pair = ''; for (let k = 0; k < q.length; k++) if (k !== i && q[k].b > T) { q[k].b = Math.max(q[k].b, T + m.secs); pair = PAIR[[k, i].sort().join()] || pair; } const s = q[i], again = s.b > T; s.b = Math.max(s.b, T + m.secs); if (!again) s.a = T + (w ? 0 : 0.28); s.on = true;
  if (w) { g.pop(g.you.tr.x, 2.7, g.you.tr.z, TOYS[i].name, 'gold'); return; } g.word(pair || TOYS[i].name, (pair || TOYS[i].name).length > 9 ? 'gold long' : 'gold', 1300); g.snd(pair ? 'fanfare' : 'gift'); if (again) return; if (i === HUGE) { snd(g, 'boing', { semi: -5 }); g.snd('charge'); } else snd(g, { [SKATES]: 'whistle', [BAND]: 'giggle', [LOONS]: 'bubble', [MALLET]: 'groan' }[i]);
}
/** The last moment of one, never a loss. */
function finish(g, w, i) {
  const X = g.toys_, p = w ? g.you.tr : g.me; if (i === HUGE) { snd(g, w ? 'puff' : 'yip', { semi: 7 }); g.fx.puff(p.x, 0.4, p.z, ['#fff1d6'], 10, 0.35, 3); if (!w && !g.W.calm) g.small('Oops!'); }
  if (w) return; if (i === SKATES) { snd(g, 'creak'); X.stop = g.T; const a = g.me.yaw; X.roll = { x: g.me.x - S(a) * 1.2, z: g.me.z - C(a) * 1.2, a, t: g.T }; } if (i === LOONS) { X.pull = g.T; snd(g, 'whistle'); } if (i === MALLET) { X.wee = g.T; snd(g, 'yip', { semi: 12 }); }
}
function count(g, k, n, word) { const X = g.toys_, q = X.cnt[k] ||= { t: -9, n: 0 }; if (g.T - q.t > 0.9) q.n = 0; q.t = g.T; if (++q.n === n && g.T > X.wordT + 2.2) { X.wordT = g.T; g.small(word, 'gold'); } }
const NO = { lost: 0, hx: 0, hz: 0, tw: 0, foot: true, hat: 0 };
const GO = {
  /** How the first one is over. */
  [END.flat](g, d, h) {
    const t = d.t, s = d.s; if (t < 1) { const k = Math.min(1, t / 0.06); h.put(d.o.kind, d.x, d.z, d.yaw, 0, 0, 0, 1, s * mix(1, 0.56, k), 0.02, 0, mix(1, 0.1 + 0.015 * S(t * 16), k), NO); return false; }
    const u = (t - 1) / 0.42; if (!d.b) { d.b = 1; if (far(g, d.x, d.z) < 14) snd(g, 'boing', { semi: 7, vol: 0.5 }); } if (u >= 1) { g.fx.puff(d.x, d.H, d.z, d.c, 7, 0.28, 3); return true; } h.put(d.o.kind, d.x, d.z, d.yaw + u * 4, 0, 1, 0, 1, s * (1 - u * u * 0.4), 0.5 * S(u * 3.14), 0, 1 + 0.75 * S(Math.min(1, u * 1.5) * 1.57), NO); return false;
  },
  /** Lower and lower. */
  [END.nail](g, d, h) {
    const t = d.t, s = d.s, k = Math.min(1, t / 0.09), w = Math.exp(-t * 3.2); if (t > 1.35) { const u = (t - 1.35) / 0.25; if (!d.b) { d.b = 1; snd(g, 'plip', { vol: 0.5 }); g.fx.puff(d.x, 0.15, d.z, ['#c98b4d', '#fff1d6'], 6, 0.26, 2); } if (u >= 1) return true; h.put(d.o.kind, d.x, d.z, d.yaw, 0, 0, 0, 1, s, -d.H * (0.6 + 0.4 * u), 0, 1, NO); return false; }
    d.L.hx = S(t * 15) * 0.16 * w; if (t > 0.25 && Math.random() < 0.12) g.fx.puff(d.x + S(t * 6) * 0.45, d.H * 0.5, d.z + C(t * 6) * 0.45, ['#ffe14a', '#fff'], 1, 0.24, 0.5, 0.4, 1, 0, 0.5); h.put(d.o.kind, d.x, d.z, d.yaw + S(t * 5) * 0.5 * w, 0, 0, 0, 1, s, -d.H * 0.6 * k, S(t * 15) * 0.1 * w, 1, d.L); return false;
  },
  /** Up he goes, and waves. */
  [END.loon](g, d, h, dt) {
    const t = d.t, s = d.s; d.x += d.vx * dt; d.z += d.vz * dt; const sw = S(t * 2.4 + d.o.id) * 0.22, Y = d.y + 0.45 * t + 0.85 * t * t; if (t > 2.7) { g.fx.puff(d.x, Y + d.H + 0.7, d.z, [d.col, '#fff'], 8, 0.26, 3.4); if (far(g, d.x, d.z) < 15) snd(g, 'pop!', { vol: 0.35 }); g.fx.puff(d.x, Y + d.H * 0.5, d.z, d.c, 6, 0.28, 2.6); return true; }
    h.put(d.o.kind, d.x, d.z, d.yaw + S(t * 1.7) * 0.7, t * 9, 0.5 + 0.5 * S(t * 11), 0, 1, s, Y, sw, 1, NO); O.position.set(d.x, Y + d.H * 0.92, d.z); O.rotation.set(0, 0, -sw * 0.6); O.scale.setScalar(Math.min(1, t * 5) * (0.75 + 0.35 * s)); g.toys_.loon.put(O, d.col); return false;
  },
};
/** The band around you. */
function parade(g, w, dt) {
  const X = g.toys_, T = g.T, L = left(g, w, BAND), l = X.pos[w]; if (L <= 0 && !l.some(Boolean)) return; const n = marching(L), q = X.who[w][BAND], big = left(g, w, HUGE) > 0, roll = !w && left(g, w, SKATES) > 0, c = w ? g.you.tr : g.me, dir = w ? g.you.yaw : c.yaw, s0 = big ? 2.1 : 0.92, R = big ? 4 : 2.35, F = big ? 2.4 : 1.2, fx = -S(dir), fz = -C(dir);
  for (let i = 0; i < 6; i++) {
    let o = l[i]; if (i < n) {
      let x, z, yaw; if (roll) { const row = (2.5 + (i >> 1) * 1.1) * R / 2.35, sd = i % 2 ? 0.95 : -0.95; x = c.x + fx * row - fz * sd; z = c.z + fz * row + fx * sd; yaw = Math.atan2(fx, fz); } else { const a = (T - q.a) * 0.85 + i * 1.0472; x = c.x + S(a) * R + fx * F; z = c.z + C(a) * R + fz * F; yaw = a + 1.5708; }
      if (!o) o = l[i] = { x, z, yaw, t: T, go: 0 }; const k = Math.min(1, dt * 9); o.x = mix(o.x, x, k); o.z = mix(o.z, z, k); if (T < (o.sh || 0)) yaw = o.aim; o.yaw += wrap(yaw - o.yaw) * Math.min(1, dt * 12); o.go = 0;
    } else if (o) {
      if (!o.go) { o.go = T; o.last = i === 0; if (!o.last) snd(g, 'yip', { semi: i, vol: 0.5 }); } const u = T - o.go; if (o.last && u < 1.5) { o.x += S(o.yaw) * dt * 0.8; o.z += C(o.yaw) * dt * 0.8; if (u > 0.9) { o.yaw += wrap(Math.atan2(c.x - o.x, c.z - o.z) - o.yaw) * Math.min(1, dt * 14); if (!o.b) { o.b = 1; snd(g, 'hic'); } } } else { const a = Math.atan2(o.x - c.x, o.z - c.z); o.yaw += wrap(a - o.yaw) * Math.min(1, dt * 14); o.x += S(a) * dt * 6; o.z += C(a) * dt * 6; }
      if (u > (o.last ? 2.4 : 0.9)) { g.fx.puff(o.x, 0.4, o.z, ['#fff1d6', '#ffe14a'], 6, 0.24, 2.4); l[i] = null; continue; }
    } else continue;
    const v = T * 2.1 + (i % 2) * 0.5, j = Math.abs(S(v * 3.14)), wait = o.last && o.go && T - o.go > 0.9 && T - o.go < 1.5, toot = T < (o.sh || 0) ? 0.2 : 0, s = s0 * Math.min(1, (T - o.t) * 4); O.rotation.set(-toot, o.yaw, wait ? 0 : S(v * 3.14) * 0.13); O.position.set(o.x, wait ? 0 : j * 0.13 * s * mix(0.5, 1, slow(g)), o.z); O.scale.set(s * (1 + toot * 0.4), s * (1 - toot * 0.4) * (0.9 + 0.1 * j), s * (1 + toot * 0.4)); X.band[w].put(O);
  }
}
/** Your own big foot, from up there down to the ground. */
function feet(g, X) {
  const T = g.T, p = g.me; for (let i = 0; i < 2; i++) {
    const f = X.foot[i]; if (!f) continue; const u = T - f.t, sd = i ? 1 : -1, hx = p.x + C(p.yaw) * sd * 0.85, hz = p.z - S(p.yaw) * sd * 0.85; let k, y;
    if (u < FOOT.fall) { k = u / FOOT.fall; y = 2.1 * (1 - k * k); k = Math.sqrt(k); } else { if (!f.down) { f.down = true; const c = g.W.calm; g.W.shake = Math.max(g.W.shake, c ? 0 : 0.7); land(g, f.x, f.z, FOOT.r + 0.7, 380, '#fff1d6', c ? 6 : 14, 0.5, true); } const b = u - FOOT.fall - 0.36; k = b < 0 ? 1 : 1 - b / 0.34; y = b < 0 ? 0 : 2 * (1 - k); if (k <= 0) { X.foot[i] = null; continue; } }
    const x = mix(hx, f.x, k), z = mix(hz, f.z, k), a = Math.atan2(f.x - p.x, f.z - p.z), q = Math.max(0.1, X.k); O.rotation.set(u < FOOT.fall ? -0.35 * (1 - k) : 0.5 * (1 - k), a, 0, 'YXZ'); O.position.set(x, y, z); O.scale.setScalar(q); X.shoe.put(O);
    const ax = x - S(a) * 0.38 * q, az = z - C(a) * 0.38 * q, ay = y + 1.7 * q; V.set(hx - ax + S(p.yaw) * 0.7, 1.55 + LOOK.up * X.k - 1.9 - ay, hz - az + C(p.yaw) * 0.7); const L = Math.max(0.1, V.length()); O.position.set(ax, ay, az); O.quaternion.setFromUnitVectors(UP, V.divideScalar(L)); O.scale.set(q, L, q); X.leg.put(O);
  }
}
/** Skates at the lower end of the picture. */
function skates(g, X, dt) {
  const T = g.T, L = left(g, 0, SKATES); if (!(L > 0) && T - (X.stop ?? -9) >= 0.7) { if (X.sk) X.sk.visible = false; return; }
  if (!X.sk) { X.sk = new THREE.Group(); g.view.add(X.sk); const m = held(boot('#3aa0ff', P, '#ffd23a', 0.4).done()), wh = wheel(); X.two = [-1, 1].map((s, i) => { const q = new THREE.Group(), b = i ? new THREE.Mesh(m.geometry, m.material) : m; q.add(b); b.frustumCulled = false; q.w = WHEELS.map((at) => { const w = new THREE.Mesh(wh, m.material); w.position.set(...at); w.frustumCulled = false; q.add(w); return w; }); X.sk.add(q); return q; }); }
  const tan = Math.tan(g.W.cam.fov * Math.PI / 360), n = Math.ceil(cl((L - 0.3) / (TIME.secs - 1.2), 0, 1) * 8), sz = 0.42 * cl(tan * g.W.cam.aspect / 0.8, 0.8, 1.15), up = cl((T - X.who[0][SKATES].a) * 4, 0, 1), end = L > 0 ? 0 : (T - X.stop) / 0.7, c = slow(g); X.sk.visible = true;
  if (n < (X.nW ?? 0) && L > 0) { const a = g.me.yaw, s = n % 2 ? 3 : -3; g.fx.loose(0, g.me.x - S(a) * 1.4, 0.7, g.me.z - C(a) * 1.4, C(a) * s - S(a) * 6, 4, -S(a) * s - C(a) * 6, '#ff4f9a', 1.6, 1.6); snd(g, 'plip', { semi: 8 - n, vol: 0.7 }); } X.nW = n;
  X.two.forEach((q, i) => { const s = i ? 1 : -1, v = T * 4.2 + i * 3.14, out = Math.max(0, -S(v)); q.position.set(s * (0.21 + 0.1 * out) - 0.03, -tan * (g.W.tall ? 0.86 : 1.12) - 0.5 * (1 - up) - end * 0.8 + 0.06 * Math.max(0, C(v)) + (L > 0 ? S(T * 17 + i) * 0.006 * (8 - n) * c : 0), -1.55 - 0.3 * S(v) * mix(0.4, 1, c)); q.rotation.set(0.42 + 0.16 * S(v), Math.PI + s * (0.25 * out - 0.16), 0, 'YXZ'); q.scale.setScalar(sz); q.w.forEach((w, k) => { w.visible = i * 4 + k < n; w.rotation.x -= dt * 12; }); });
}
/** What the right hand holds. The mallet gets smaller with every blow, the balloons on the blaster go one by one. */
function tools(g, X) {
  const T = g.T, L = left(g, 0, MALLET), gun = g.gun, F = HAMMER.fall, ham = L > 0 || T - (X.wee ?? -9) < 0.9; if (ham) {
    if (!X.ham) { X.ham = held(mallet().done()); gun.add(X.ham); } g.toy.visible = false; g.reT = g.reN = 60; /* the blaster is away */ const k = cl(L / TIME.secs, 0, 1), s = L > 0 ? mix(0.5, 1.12, Math.ceil(k * 5) / 5) : 0.22, h = X.hit, u = h ? T - h.t : 9; X.hs = mix(X.hs ?? 0.2, s, 0.18);
    const r = u < F ? mix(0.75, -1.45, (u / F) ** 2) : u < F + 0.16 ? -1.45 : u < F + 0.5 ? mix(-1.45, -0.25, (u - F - 0.16) / 0.34) : -0.25 + 0.06 * S(T * 2.6); if (h && u >= F && !h.done) { h.done = true; snd(g, 'bell', { semi: -12 * k, vol: 0.7 }); g.W.shake = Math.max(g.W.shake, g.W.calm ? 0 : 0.8); land(g, h.x, h.z, 6, 520, '#ffc91f', 12, 0.42, true); g.fx.ring(h.x, h.z, 2.4, 300, '#fff1d6'); X.jump = T; }
    X.ham.visible = true; X.ham.position.set(-0.02, -0.12, 0.08); X.ham.rotation.set(r, 0, u < F + 0.3 ? 0.32 : 0.1); X.ham.scale.setScalar(X.hs);
  } else if (X.ham?.visible) { X.ham.visible = false; X.hs = undefined; g.toy.visible = true; g.reT = 0.01; g.swapT = 0.3; }
  const B = left(g, 0, LOONS), pull = T - (X.pull ?? -9); if (!(B > 0) && pull >= 1.1) { X.popt = false; if (X.bun) for (const b of X.bun) b.visible = false; return; }
  if (!X.bun) { const m = balloon(); X.bun = [0, 1, 2].map((i) => { const b = held(m); b.material.color.set(LOON[i]); gun.add(b); return b; }); } const n = B > 0 ? Math.ceil(B / TIME.secs * 3) : 1;
  X.bun.forEach((b, i) => { const on = i < n && !(B <= 0 && pull > 0.75); if (b.visible && !on && B > 0) snd(g, 'pop!', { vol: 0.6 }); b.visible = on && !ham; b.position.set(0, 0.24, -0.32); b.rotation.set(0.12 + 0.05 * S(T * 2 + i), 0, (i ? (i > 1 ? 0.42 : -0.42) : 0) + 0.07 * S(T * 1.7 + i * 2)); b.scale.setScalar(0.42); });
  if (!(B > 0)) { const y = pull < 0.75 ? 0.5 * S(pull / 0.75 * 1.57) : 0.5 * (1.1 - pull) / 0.35; gun.position.y += y; gun.rotation.x += 0.8 * y; if (pull > 0.75 && !X.popt) { X.popt = true; snd(g, 'pop!'); } }
}
/** Skates know the way: the view swings gently towards whoever can be bowled over, or away from a wall. Whoever turns by himself is left alone. */
function steer(g, X, dt) {
  const p = g.me, T = g.T; if (Math.abs(g.turnV) > 0.25) X.ownT = T; if (T > (X.seekT || 0)) {
    X.seekT = T + 0.12; X.want = null; let bd = 1e9; const room = (a) => { let d = 0.3; while (d < 9 && !blocked(p.x - S(a) * d, p.z - C(a) * d, 0.35, g.open)) d += 0.3; return d; }; X.room = room(p.yaw); for (const o of g.mon.values()) { const dx = o.vx - p.x, dz = o.vz - p.z, d = Math.hypot(dx, dz), a = wrap(Math.atan2(-dx, -dz) - p.yaw), q = d + Math.abs(a) * 5; if (d < 1.2 || d > 14 || o.air || g.done(o) || q > bd || !clear(p.x, p.z, o.vx, o.vz, g.open, 0.12) || room(p.yaw + a) < 2.5) continue; bd = q; X.want = p.yaw + a; }
    if (X.room >= 2.5) X.out = null; else if (X.out != null && room(X.out) > 2.5) X.want = X.out; else X.out = null; if (X.out == null && (X.room < 2.5 || (X.want === null && X.room < 7))) { let best = -1; for (let i = 0; i < 9; i++) { const a = p.yaw + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.7, q = room(a) - i * 0.4; if (q > best) { best = q; X.want = a; } } if (X.room < 2.5) X.out = X.want; }
  }
  const off = (X.want ?? null) === null || T - (X.ownT ?? -9) < (X.room < 2.5 ? 0.25 : 0.8) ? 0 : wrap(X.want - p.yaw), to = cl(off * 2.4, -1, 1) * (g.W.calm ? 0.9 : 1.7) * (X.room < 2.5 ? 2.1 : 1); X.sw = mix(X.sw || 0, to, 1 - Math.exp(-dt * 5)); p.yaw += X.sw * dt;
}
export const hooks = {
  open(g) { kit(g); },
  close(g) { const X = g.toys_; if (!X) return; reset(X); for (const q of [X.loon, ...X.band, X.shoe, X.leg]) q.off(); for (const k of Object.values(X.geo)) k.dispose(); X.whl?.geometry.dispose(); X.ray?.dispose(); for (const q of X.rayM || []) q?.dispose(); X.goods?.removeFromParent(); X.tag?.removeFromParent(); for (const s of g.F.spots) if (s?.k === 'potion') { s.cost = X.cost0 ?? s.cost; if (X.say0) { [s.name, s.say] = X.say0; delete g.F.pics?.[`s${s.i}`]; } if (s.tag) s.tag.visible = true; } X.mat.dispose(); g.toys_ = null; },
  on_drop(g, m) { return SHAPE[m.type] ? lay(g, m, m.type) : undefined; },
  /** What the stall has now stands on its counter, with its price. */
  on_stall(g, m) { const X = kit(g), c = m.c[g.app.seat ? 1 : 0] ?? STALL.cost; X.sold = !!m.g; X.sale = { i: m.i, c, g: !!m.g }; shelf(g, X); return true; },
  on_use(g, m) { const s = g.F.spots[m.i]; if (s?.k === 'perk' && g.full && !g.who(m.who) && g.me.perks.includes(s.p)) { g.fx.boom(s.x, 1.7, s.z, [s.col, '#fff'], 1.2); g.snd('buy'); g.word(MORE.name[s.p], 'good', 1500, MORE.say[s.p]); return true; } if (s?.k !== 'potion' || !X_(g)) return undefined; g.fx.boom(s.x, 1.7, s.z, [s.col, '#fff'], 0.8); if (!g.who(m.who)) { g.snd('buy'); got(g, onGround(m.won), !!X_(g).sold); g.folk('buy'); } return true; },
  on_crack(g, m) { const o = g.mon.get(m.id); if (o) { g.fx.star(o.vx, o.k.h * o.size * 0.7, o.vz, ['#7fe3ff', '#fff'], 2.2); g.small('Crack!', 'gold'); g.snd('bonk'); } return true; },
  on_bang(g, m) { land(g, m.x, m.z, 7, 520, '#ffc91f', 14, 0.5); return true; },
  on_row(g, m) { if (!g.who(m.who)) { g.small(`Strike! +${m.pay}`, 'gold'); g.snd('fanfare'); } return true; },
  on_got(g, m) { if (g.drops.get(m.id)?.own) take(g, m.id, m.who); return undefined; },
  on_toy(g, m) { if (m.i < kinds()) lay(g, m, TOY + m.i); return true; },
  on_toytook(g, m) { const d = g.drops.get(m.id); take(g, m.id, m.who); if (d?.own && m.who >= 0 && !g.who(m.who)) got(g, d.type - TOY, d.gold); return true; },
  /**
   * A camera, and something in the pocket: two signs that never do the work of each other. Both hands pushed forwards are magic, at once, also out of raised hands. Both hands held up use what you carry, and put down too early they do nothing.
   * After either of them raised hands count again when they have been down. With an empty pocket everything is as it was: both signs are magic.
   */
  both(g, up, live) {
    const X = kit(g), p = g.me, T = g.T, H = g.app?.tracker?.hands, l = (H?.all || []).filter((m) => m.up), was = g.wasBoth; if (up || l.length > 1) X.upT = T; else if (T - (X.upT ?? -9) > SIGN.down) X.still = 0;
    if (g.pushOnly) { if (live && up && H?.spent && H.pushAt !== X.pushAt) { X.pushAt = H.pushAt; g.bothT = T + 0.7; g.magicNext(); } return up; } // the lesson: only the push
    if (!live || p.state) { X.both = null; return up; } const b = X.both, f = H?.face?.s || 0;
    const push = () => { X.both = null; X.pushAt = H?.pushAt; X.still = 1; g.bothT = T + 0.7; g.magicNext(); return true; };
    if (up && H?.spent && H.pushAt !== X.pushAt) { if (p.potion || X.still === 2) return push(); X.pushAt = H.pushAt; } // the push itself, as the hands see it
    if (b) {
      if (up) b.on = T; if (l.length > 1 && !b.done) { if (!b.s || !b.f !== !f) { b.s = new Map(l.map((m) => [m, Math.min(m.s, ...(m.log || []).filter((q) => Math.abs(q[2] - m.y) < m.s * 0.6).map((q) => q[3])) / (f || 1)])); /* also a moment ago, when they were already up here */ b.f = f; } let near = 0; for (const m of l) { const s = m.s / (f || 1), v = Math.min(b.s.get(m) ?? s, s); b.s.set(m, v); if (s > v * SIGN.nearer) near++; } if (near > 1) return push(); } // raised first, and then pushed
      if (!b.done && up && T - b.t > HOLD) { b.done = X.can = true; X.still = 2; try { localStorage[KNOWN] = 1; } catch {} g.drink(); } if (T - b.on > SIGN.gap) X.both = null; g.bothT = T + 0.7; return true;
    }
    if (!up || was) return false; if (X.still === 2 || (X.still && p.potion)) return true; if (!p.potion) { X.still = 1; return false; }
    X.both = { t: T, on: T, done: false }; g.bothT = T + 0.7; return true;
  },
  on_toygot(g, m) { if (TOYS[m.i]) start(g, m); return true; },
  on_stomp(g, m) { const X = kit(g); if (!g.who(m.who)) { X.foot[m.s > 0 ? 1 : 0] = { t: g.T, x: m.x, z: m.z, down: false }; return true; } setTimeout(() => { if (!g.over) land(g, m.x, m.z, FOOT.r + 0.7, 380, '#fff1d6'); }, FOOT.fall * 1000); return true; },
  on_whack(g, m) { const X = kit(g); if (!g.who(m.who)) { const k = Math.min(1, 3 / Math.max(0.1, m.d)); X.hit = { t: g.T, x: mix(g.me.x, m.x, k), z: mix(g.me.z, m.z, k) }; g.snd('whoosh'); return true; } g.you.sw = { m: 'upper', s: 1, t: 0 }; setTimeout(() => { if (g.over) return; X.jump = g.T; g.fx.ring(m.x, m.z, 6, 520, '#ffc91f'); if (far(g, m.x, m.z) < 14) g.snd('quake'); }, HAMMER.fall * 1000); return true; },
  on_toot(g, m) {
    const X = kit(g), w = g.who(m.who), o = X.pos[w][m.n], t = g.mon.get(m.id); if (!o || !t) return true; const big = left(g, w, HUGE) > 0 ? 2.2 : 1, tune = [0, 4, 7, 12, 7, 4, 5, 9, 12, 9, 7, 4], c = LOON[m.n % 5], y = 0.5 * big, H = t.k.h * t.size * g.sizeOf() * 0.6 + (t.y || 0); o.sh = g.T + 0.2; o.aim = Math.atan2(t.vx - o.x, t.vz - o.z);
    X.tn = ((X.tn || 0) + 1) % tune.length; snd(g, 'note', { semi: tune[X.tn] - (big > 1 ? 24 : 12), vol: w ? 0.3 : 0.75 }); g.fx.beam(o.x + S(o.aim) * 0.5 * big, y, o.z + C(o.aim) * 0.5 * big, t.vx, H, t.vz, c, 0.06, 0.12); g.fx.puff(t.vx, H, t.vz, [c, '#fff'], 3, 0.24, 2.6); t.rv -= 1.2; return true;
  },
  on_lift(g, m) { const o = g.mon.get(m.id); if (!o) return true; o.loonN = m.n; o.loonT = g.T; if (m.ms) { o.upT = g.T; o.upS = m.ms / 1000; snd(g, 'whistle'); } else snd(g, 'bubble', { semi: m.n * 2 }); return true; },
  ending(g, o, m, w) {
    const f = GO[m.end]; if (!f || o.k.boss || o.k.part || o.size > 1.6 || g.dead.length > 18) { if (m.end === END.pin) { g.snd('bonk'); count(g, 'pin', 3, 'Strike!'); } return undefined; }
    const s = g.sizeOf() * o.size, n = far(g, w.x, w.z), d = { o, x: w.x, z: w.z, y: w.y, t: 0, b: 0, s, H: o.k.h * s, yaw: Math.atan2(g.me.x - w.x, g.me.z - w.z), vx: w.dx * 0.7, vz: w.dz * 0.7, col: LOON[o.id % 5], c: ['#fff1d6', '#ffe14a'], L: { ...NO }, play: null }; d.play = (q, h, dt) => f(g, q, h, dt); g.dead.push(d);
    if (m.end === END.flat) { if (n < 14) snd(g, 'puff', { vol: 0.8 }); count(g, 'flat', 3, 'Pancakes!'); } if (m.end === END.nail) { if (n < 14) snd(g, 'bonk'); count(g, 'nail', 2, 'Nailed it!'); } if (m.end === END.loon) { if (n < 16) snd(g, 'bubble', { semi: o.id % 5 * 2 }); count(g, 'loon', 3, 'Bye bye!'); } return true;
  },
  pose(g, o, Q) {
    const X = g.toys_, T = g.T; if (!X) return undefined; const j = T - (X.jump ?? -9); if (j < 0.62 && !o.air && !o.k.part) { const u = j / 0.62; Q.y += (o.k.boss || o.size > 1.6 ? 0.35 : 1.25) * 4 * u * (1 - u) * slow(g); Q.flat *= 1 + 0.16 * S(u * 6.28); } if (!o.loonN) return undefined; const s = o.size * g.sizeOf(), v = T - (o.upT || -9), S_ = o.upS || 0, up = v < S_ ? S(Math.min(1, v / 0.6) * 1.57) * Math.min(1, (S_ - v) / 0.18) : 0;
    if (up) { Q.y += (1.5 + 0.2 * S(T * 3)) * up; Q.tip += 0.12 * S(T * 2.6) * up; } else if (o.upT && v >= S_) { o.upT = o.loonN = 0; for (let i = 0; i < 3; i++) g.fx.puff(o.vx + (i - 1) * 0.5, o.k.h * s + 1, o.vz, [LOON[i], '#fff'], 6, 0.26, 3.2); snd(g, 'pop!'); g.thud(o.vx, o.vz); return undefined; } if (!o.upT && T - o.loonT > 7) { o.loonN = 0; return undefined; }
    for (let i = 0; i < o.loonN; i++) { O.position.set(o.vx, o.k.h * s * 0.8 + Q.y, o.vz); O.rotation.set(0.12 * S(T * 1.3 + i), o.yaw, (i - (o.loonN - 1) / 2) * 0.42 + 0.06 * S(T * 1.9 + i * 2), 'YXZ'); O.scale.setScalar(o.k.boss ? 1.4 : 1.15); X.loon.put(O, LOON[i % 5]); } return undefined;
  },
  begin(g, dt) {
    const X = kit(g), T = g.T, p = g.me; if (X.dy || X.dp) { g.eyeY -= X.dy; g.tilt -= X.dp; X.dy = X.dp = 0; }
    for (let w = 0; w < 2; w++) { const out = g.over || (w ? g.you : p).state; for (const [i, q] of X.who[w].entries()) { if (out && q.b > T) { q.b = T - 9; q.on = false; } if (q.on && T >= q.b) { q.on = false; finish(g, w, i); } } }
    // rolling: straight on by yourself, wherever you look, and round the corners
    const L = left(g, 0, SKATES), want = L > 0 && !p.state && !g.fly && !(g.iced > T) ? SKATE.v * (g.W.calm ? 0.65 : 1) * Math.min(1, L * 2) * cl((X.room ?? 9) / 3, 0.3, 1) : 0; /* and at the end nobody is left with his nose on a wall */ if (want || (!p.state && T - (X.stop ?? -9) < 1.5 && (X.room < 2.5 || Math.abs(X.sw) > 0.05))) steer(g, X, dt); else X.sw = 0; X.v = mix(X.v || 0, want, 1 - Math.exp(-dt * 4)); if (X.v > 0.1 && !p.state) { X.turn = bend(p.x, p.z, p.yaw, g.open, X.turn || 0); const a = p.yaw + X.turn; slide(p, -S(a) * X.v * dt, -C(a) * X.v * dt, 0.35, g.open); }
  },
  drawn(g, dt) {
    const X = g.toys_, T = g.T, r = X?.roll; if (!X) return; for (let w = 0; w < 2; w++) parade(g, w, dt); feet(g, X); if (r) { // and it is over
      const u = T - r.t, v = 5 * Math.exp(-u * 1.2); if (!X.whl) { X.whl = new THREE.Mesh(wheel(), X.mat); X.whl.userData.noInk = true; g.g.add(X.whl); } r.x -= S(r.a) * v * dt; r.z -= C(r.a) * v * dt; r.a += dt * 0.5; X.whl.visible = u < 2.2; X.whl.position.set(r.x, u < 1.7 ? 0.36 : 0.16, r.z); X.whl.rotation.set(-u * 14 * Math.exp(-u), r.a, u > 1.4 ? Math.min(1.5, (u - 1.4) * 5) : 0, 'YXZ'); X.whl.scale.setScalar(2.1); if (u > 1.7 && !r.b) { r.b = 1; snd(g, 'plip', { vol: 0.6 }); } if (u > 2.2) X.roll = null;
    }
    for (const q of [X.loon, ...X.band, X.shoe, X.leg]) q.end();
  },
  /** Your friend, if he is another person: as big as he feels, and what he has hovers above his head. */
  gesture(g, a) {
    const X = g.toys_; if (!X) return; const T = g.T, b = left(g, 1, HUGE); X.fk = mix(X.fk ?? 1, b > 1.7 ? 3 : b > 0.9 ? 2.2 : b > 0 ? 1.6 : 1, 0.1); a.root.scale.setScalar(X.fk); let n = -1, l = 0; for (let i = 0; i < TOYS.length; i++) if (i !== HUGE && left(g, 1, i) > l) { l = left(g, 1, i); n = i; } if (n < 0 || !a.root.visible) { if (X.sign) X.sign.visible = false; return; }
    if (!X.sign) { X.sign = new THREE.Mesh(geo(X, TOY + n), X.mat); X.sign.userData.noInk = true; g.g.add(X.sign); } X.sign.geometry = geo(X, TOY + n); X.sign.visible = true; X.sign.position.set(a.root.position.x, 2.3 * X.fk + 0.1 * S(T * 3), a.root.position.z); X.sign.rotation.y = T * 1.6; X.sign.scale.setScalar(mix(0.25, 0.7, cl(l / TIME.secs, 0, 1)));
  },
  hand(g, h, i) {
    const X = g.toys_, T = g.T; if (!X || i || g.arms[0]) return; if (X.grab) grab(g, X, h); else if (left(g, 0, SKATES) > 0) { h.position.y += 0.07 + 0.09 * S(T * 5.2) * slow(g); h.position.x -= 0.06; h.rotation.z += 0.5; h.userData.o.visible = true; h.userData.f.visible = false; }
  },
  screen(g, dt) { const X = g.toys_; if (!X) return; pocket(g, X, dt); for (const d of g.drops.values()) if (d.own) hop(g, d, dt); if (!g.over) { tools(g, X); skates(g, X, dt); } },
  camera(g, f, dt) {
    const X = g.toys_, p = g.me; if (!X) return; const T = g.T, L = left(g, 0, HUGE), since = T - X.who[0][HUGE].b, calm = g.W.calm, to = L > 1.7 ? 1 : L > 0.9 ? 0.72 : L > 0 ? 0.42 : !calm && since > 0 && since < LOOK.weeT && !p.state ? LOOK.wee : 0; if (L > 0 && to < (X.to ?? 0)) { snd(g, 'puff'); snd(g, 'boing', { semi: 4, vol: 0.5 }); } if (!to && X.to < 0) snd(g, 'boing', { semi: 2 }); X.to = to;
    X.k += (to - X.k) * (1 - Math.exp(-dt * (calm ? 2.6 : to < 1 ? 7 : 4.6))); if (Math.abs(X.k - to) < 0.002) X.k = to; const k = X.k; if (k) { const up = cl(k, 0, 1), dy = LOOK.up * k * (k < 0 ? 0.92 : 1), was = g.tilt || 0, dp = -was * up - LOOK.down[g.W.tall ? 0 : 1] * up; f.y += dy; f.pitch += dp; if (!calm) f.roll += S(T * 2.6) * 0.012 * up; g.eyeY += dy; g.tilt = was + dp; X.dy = dy; X.dp = dp; }
    const v = (X.v || 0) / SKATE.v; if (v > 0.02 && !calm) { f.roll += S(T * 4.2) * 0.016 * v; g.W.fov += 6 * v; }
  },
};
