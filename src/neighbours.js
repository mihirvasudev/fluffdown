import * as THREE from 'three';
import { Avatar, mesh, grp, ball, box, tor, shape, lathe } from './avatar.js';
import { ink, outline, G } from './ink.js';
import { Lump } from './townworld.js';
import { restPose } from '../shared/pose.js';
/** The neighbours: Mr Nibbs, Grimsby Plume, Nan Static and Hush. Real figures that act, and a cheap way to show them in the square (see Cards). Who they are: design/world.md, chapter 4. */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), sin = Math.sin, cos = Math.cos, PI2 = Math.PI;
const DARK = '#241c2b', PAPER = '#fff1d6', GOLD = '#ffc91f', RED = '#f4402c', WOOD = '#c98b5a', PINK = '#f58ab5', TEAL = '#17a2a2', PLUM = '#7b4bd1';
/** An ink from the paint box, as GLSL. */
const c3 = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
/** Fixed homes in the square: where they stand and which way they like to look. */
export const HOMES = { nibbs: [-8.4, 6.0, 0.35], plume: [-5.4, -2.5, -0.4], nan: [9.6, 7.1, -0.1], hush: [-5.75, 6.98, 0.25, 1.5] }; // Hush sits on the counter of the lolly cart (the last number is how high)
/** His other two places. All are low, wide things: he folds over them like a towel. [x, z, turn, height] */
export const PERCHES = [HOMES.hush, [10.2, -7.9, 0.2, 1.0], [-9.6, -5.2, 0.4, 0.45]];

// ---- fewer pieces: everything stiff that hangs on the same joint becomes one drawing ----
const plain = (m) => m.isMesh && !m.userData.hull && m.frustumCulled && !m.material.map && m.material.customProgramCacheKey?.().startsWith('ink||||false|false');
/** Fewer triangles for a small card: corners that lie in the same little cube become one. */
function thin(g, cell) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, ix = g.index, N = ix ? ix.count : p.count, map = new Map(), P = [], Q = [], C = [], K = [], out = [], at = (i) => { const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)},${c.getX(i).toFixed(2)},${c.getY(i).toFixed(2)},${n.getZ(i) > 0.3 ? 1 : n.getZ(i) < -0.3 ? -1 : 0},${n.getY(i) > 0.6 ? 1 : n.getY(i) < -0.6 ? -1 : 0}`; let j = map.get(k); if (j === undefined) { map.set(k, j = K.length); K.push(0); P.push(0, 0, 0); Q.push(0, 0, 0); C.push(c.getX(i), c.getY(i), c.getZ(i)); } K[j]++; P[j * 3] += p.getX(i); P[j * 3 + 1] += p.getY(i); P[j * 3 + 2] += p.getZ(i); Q[j * 3] += n.getX(i); Q[j * 3 + 1] += n.getY(i); Q[j * 3 + 2] += n.getZ(i); return j; };
  for (let i = 0; i < N; i += 3) { const [a, b, d] = [0, 1, 2].map((q) => at(ix ? ix.getX(i + q) : i + q)); if (a !== b && b !== d && a !== d) out.push(a, b, d); } K.forEach((k, j) => { const l = Math.hypot(Q[j * 3], Q[j * 3 + 1], Q[j * 3 + 2]) || 1; for (let q = 0; q < 3; q++) { P[j * 3 + q] /= k; Q[j * 3 + q] /= l; } });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); r.setIndex(out); g.dispose(); return r;
}
/** While this is true, neighbours are built from fewer triangles (for the cards). */
let light = false;
const inked = (o) => { if (light) o.traverse((m) => { if (m.isMesh && !m.userData.hull && m.geometry.attributes.color && m.geometry.attributes.position.count > 200) m.geometry = thin(m.geometry, 0.045); }); return outline(o, light ? 0.034 : undefined); };
function pack(root, keep = new Set()) {
  const homes = []; root.traverse((o) => { if (!o.isMesh && o.children.length) homes.push(o); });
  for (const p of homes) {
    const l = p.children.filter((m) => plain(m) && !keep.has(m)); for (const m of p.children.filter((q) => q.userData.noInk && q.isMesh)) m.removeFromParent();
    const pick = l.filter((m) => !m.userData.noInk); if (pick.length < 2) continue; const k = new Lump();
    for (const m of pick) { m.updateMatrix(); k.add(m.geometry.clone().applyMatrix4(m.matrix), m.material.color); m.removeFromParent(); m.geometry.dispose(); } p.add(inked(k.done()));
  }
}

/** A picture drawn on a canvas, printed flat. */
function print(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const paint = () => { g.setTransform(1, 0, 0, 1, 0, 0); draw(g, size); t.needsUpdate = true; }; paint(); return { t, g, paint }; }
const star5 = (g, x, y, r, a = -1.571) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i * 0.628 + a, s = i % 2 ? r * 0.48 : r; g.lineTo(x + cos(q) * s, y + sin(q) * s); } g.closePath(); };

/** Their own faces, drawn on the avatar's face picture (512 by 512, the middle is 256). */
const oval = (g, x, y, a, b, fill, line, w = 12) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } }, bow = (g, w, col, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };

/** One neighbour who is built on an avatar. `act` says what the body wants; springs make it land with a wobble. */
class Actor {
  constructor(key, look, { size = 1, slim = 1, fat = 1, head = 1, foot = 1 } = {}) {
    Object.assign(this, { key, foot, t: 0, at: null, seed: 0, walking: false }); const a = this.av = new Avatar({ bare: true, hat: 0, face: 0, back: 0, pattern: 1, ...look }, { mode: 'mirror' }); a.groove = 0;
    Object.defineProperty(a, 'fat', { get: () => fat, set() {} }); Object.defineProperty(a, 'big', { get: () => head, set() {} });
    this.g = grp(a.root); this.g.scale.set(size * slim, size, size * slim); this.hold = [new THREE.Group(), new THREE.Group()]; a.arms.forEach((h, i) => { h.hand.add(this.hold[i]); for (const f of h.fingers) { f.scale.y = 0.75; f.rotation.set(0.75, 0, 0); } h.thumb.rotation.z = h.s * 0.7; h.fingers = []; h.thumb = { rotation: {} }; });
    this.s = new Float32Array(18); this.v = new Float32Array(18); this.want = new Float32Array(18); this.pose = restPose(); this.spin = [null, null]; this.fresh = true;
  }
  ready() { pack(this.av.root); return this; }
  blink(t) { return t % 3.7 < 0.13; }
  /** Something happens to them: a tap, a drip, a dance. */
  react() { if (this.at === null || this.t - this.at > this.LONG * 0.6) this.at = this.t; return this; }
  busy() { return this.at !== null && this.t - this.at < this.LONG; }
  /** calm: people who asked for less movement get the same story, slower and without hops. */
  update(dt, beat = 0, calm = false) {
    dt = Math.min(dt, 0.12); this.t += dt; const a = this.av, on = this.busy(), T = on ? this.t - this.at : this.t + this.seed, o = this.o = { R: [0.45, 0.8, 0.12], L: [-0.45, 0.8, 0.12], lean: 0, pitch: 0, twist: 0, tilt: 0, yaw: 0, nod: 0, x: 0, y: 0, turn: 0, rock: 0, face: 'smile', feet: null, Rr: null, Lr: null, look: 0 };
    if (on) this.reaction(T, o, calm, beat); else { this.at = null; this.walking ? this.stroll(this.t, o) : this.idle(T, o, calm, beat); }
    const w = this.want; w.set([...o.R, ...o.L, o.lean, o.pitch, o.twist, o.tilt, o.yaw, o.nod, o.x, o.y, o.turn, o.rock]); const s = this.s, v = this.v;
    if (this.fresh) { s.set(w); v.fill(0); this.fresh = false; a.snap = true; } else { const n = Math.ceil(dt / 0.012), h = dt / n, K = calm ? 60 : 240, D = calm ? 16 : 19; for (let j = 0; j < n; j++) for (let i = 0; i < 16; i++) { v[i] += ((w[i] - s[i]) * K - v[i] * D) * h; s[i] += v[i] * h; } }
    const p = this.pose; p[24] = s[6]; p[25] = s[7]; p[26] = s[8]; p[27] = s[9]; p[28] = s[10]; p[29] = s[11]; p[30] = s[12]; p[31] = s[13]; a.target.set(p); a.p.set(p); a.pv.fill(0); a.live = true; a.look3 = o.look; if (a.face !== o.face) a.setFace(o.face, 0); a.faceT = 0;
    a.feet = o.feet; a.walk = this.walking && !o.feet ? this.t * this.STEP : undefined; a.yaw = 0; a.root.rotation.y = 0; if (o.hop && !calm && !this.hopped) { a.hop(o.hop); this.hopped = true; } if (!on) this.hopped = false;
    a.update(dt, beat); const mood = `${o.face}${this.blink(this.t) ? 1 : 0}${Math.round(o.look * 4)}`; if (this.paint && (mood !== this.mood || a.key !== this.drawn)) { this.mood = mood; this.drawn = a.key; const g = a.cg; g.setTransform(1, 0, 0, 1, 0, 0); g.lineCap = g.lineJoin = 'round'; this.paint(g, o.face, this.blink(this.t), o.look); a.tex.needsUpdate = true; } this.reach(0, s[0], s[1], s[2], o.Rr); this.reach(1, s[3], s[4], s[5], o.Lr); for (const l of a.legs) l.f.scale.setScalar(1.12 * this.foot);
    this.g.rotation.y = (this.home || 0) + s[14]; this.after?.(T, o, on, calm, dt, beat);
  }
  /** Put a hand exactly there; the elbow finds its own place. */
  reach(k, x, y, z, turn) {
    const a = this.av.arms[k], S = a.S, H = a.H.set(x, y, z), d = H.clone().sub(S), l = Math.min(0.84, d.length()); d.normalize(); H.copy(S).addScaledVector(d, l); const out = V(a.s, -0.75, -0.25); out.addScaledVector(d, -out.dot(d)).normalize(); a.E.lerpVectors(S, H, 0.5).addScaledVector(out, Math.sqrt(Math.max(0, 0.43 ** 2 - (l / 2) ** 2)));
    a.base.update(S, a.E, H, 1.1); a.slv.update(S, a.E, H, this.sleeve || 1); a.hand.position.copy(H); if (turn) a.hand.rotation.set(...turn); else a.hand.quaternion.setFromUnitVectors(V(0, 1, 0), H.clone().sub(a.E).normalize());
  }
  dispose() { this.g.removeFromParent(); this.av.dispose(); this.pics?.forEach((p) => p.t.dispose()); }
}

/** An enormous shark on very small feet, who is afraid of a drip. */
class Nibbs extends Actor {
  LONG = 3.6; STEP = 13;
  constructor() {
    super('nibbs', { species: 4, build: 1, c1: 14, c2: 15, pattern: 5, eyes: 0, top: 5, c3: 10, legs: 0, c4: 9 }, { size: 1.24, fat: 1.62, head: 1.2, foot: 0.74 }); this.sleeve = 1.35;
    const fin = this.av.springs.at(-1).g; fin.scale.set(1.1, 0.95, 2); fin.rotation.y = 0.45; fin.position.x = -0.02; // a wardrobe with a fin
    const feather = (k, x, y, turn, len, col) => { k.add(ball(1, 9, 6).scale(0.085, len / 2, 0.03).translate(0, len / 2, 0).rotateZ(turn), col, x, y, 0).add(cyl(0.004, 0.007, len * 0.7, 4).translate(0, len * 0.4, 0.03).rotateZ(turn), '#ffffff', x, y, 0); }, PASTEL = ['#ffb3c9', '#bfe8c8', '#ffe39a', '#c9b8f0', '#ffb3c9', '#a9dcf2', '#ffe39a'];
    const d = new Lump(); d.add(cyl(0.026, 0.032, 0.98, 8), WOOD, 0, 0.42).add(cyl(0.05, 0.05, 0.12, 10), PINK, 0, 0.86); PASTEL.forEach((c, i) => feather(d, 0, 0.88, (i - 3) * -0.36, 0.44 - Math.abs(i - 3) * 0.035, c)); this.hold[0].add(inked(d.done()));
    const lf = new Lump(); feather(lf, 0, -0.15, 0, 0.32, '#ffb3c9'); this.lost = inked(lf.done()); this.lost.visible = false; this.g.add(this.lost);
    const l = new Lump(); const slab = (y0, y1, w) => shape([[-w, y0], [-w, y1 - 0.07], [-w, y1, -w + 0.09, y1], [w - 0.09, y1], [w, y1, w, y1 - 0.07], [w, y0]], 0.1, 0.02); l.add(slab(0.31, 0.47, 0.125), RED).add(box(0.27, 0.11, 0.12, 0.02), GOLD, 0, 0.26).add(box(0.27, 0.1, 0.12, 0.02), '#4fc3e8', 0, 0.165).add(box(0.06, 0.2, 0.035, 0.01), WOOD, 0, 0.06).add(box(0.025, 0.09, 0.02, 0.008), '#ffffff', -0.07, 0.37, 0.07); this.hold[1].add(inked(l.done()));
    this.drop = inked(mesh(lathe([[0.01, 0.2], [0.05, 0.1], [0.095, 0], [0.07, -0.07], [0.01, -0.09]], 14), '#4fc3e8')); this.drop.visible = false; this.g.add(this.drop); this.ready();
  }
  toes(o, up = 0, t = 0) { o.feet = [[0.2, 0.15, 0.08, 0.72], [-0.2, 0.15, 0.08, 0.72]]; if (up) { o.feet[1] = [-0.3, 0.52, 0.32, 0.2 + sin(t * 26) * 0.35]; } }
  /** Never cross, always worried: the inner ends of the brows go up, the pupils are too small, the mouth is shut and wobbles. */
  paint(g, ex, blink, look) {
    const wow = ex === 'wow', glad = ex === 'happy', C = 256; g.fillStyle = '#8f98a8'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#e9edf2'; g.beginPath(); g.ellipse(C, 452, 190, 118, 0, 0, 7); g.fill(); for (const s of [-1, 1]) for (const [x, y] of [[132, 296], [158, 282]]) oval(g, C + s * x, y, 8, 8, '#6d7688');
    for (const s of [-1, 1]) { const x = C + s * 72, y = 226; if (blink && !wow) { bow(g, 17, DARK, x - 48, y + 6, x, y + 26, x + 48, y + 6); } else { oval(g, x, y, wow ? 66 : 57, wow ? 82 : 66, '#fffaf0', DARK); const r = wow ? 13 : 19, px = x + look * 30, py = y + (glad ? 4 : 14); oval(g, px, py, r, r * 1.15, DARK); oval(g, px + 6, py - 7, 5, 6, '#fff'); } const up = wow ? -34 : 0; bow(g, 21, DARK, x - s * 40, 116 + up, x, 118 + up, x + s * 50, 152 + up); }
    const my = 366; if (wow) { oval(g, C, my + 22, 26, 34, '#5a1024', DARK, 13); } else if (glad) { bow(g, 14, DARK, C - 62, my, C, my + 42, C + 62, my); g.fillStyle = '#fffaf0'; g.lineWidth = 9; g.beginPath(); g.moveTo(C + 18, my + 20); g.lineTo(C + 32, my + 48); g.lineTo(C + 44, my + 11); g.fill(); g.stroke(); } else { g.beginPath(); g.moveTo(C - 72, my + 16); for (let i = 1; i <= 6; i++) g.quadraticCurveTo(C - 72 + i * 24 - 12, my + (i % 2 ? -12 : 40), C - 72 + i * 24, my + 12); g.lineWidth = 14; g.strokeStyle = DARK; g.stroke(); g.fillStyle = '#fffaf0'; g.lineWidth = 9; g.beginPath(); g.moveTo(C + 20, my + 12); g.lineTo(C + 32, my + 42); g.lineTo(C + 45, my + 8); g.fill(); g.stroke(); }
  }
  /** Dusting: the lolly is out at his side, the fan of feathers just over it. His chest stays free. */
  dust(o, q = 0) { o.L = [-0.86, 0.72, 0.55]; o.Lr = [0, 0.1, 0.16]; o.R = [0.34 + q * 0.05, 0.9, 0.7]; o.Rr = [0.1, 0, 0.86 + q * 0.1]; }
  idle(T, o, calm) {
    const c = T % 9; this.toes(o); o.y = -0.02; this.dust(o); o.turn = 0.1; o.look = -0.6; o.yaw = -0.3; o.face = 'smile';
    if (c < 4.3) { this.dust(o, sin(c * (calm ? 4 : 10))); o.tilt = 0.08; o.nod = -0.08; } // dusts the lolly, which is dry
    else if (c < 5.9) { o.L = [-0.78, 1.3, 0.46]; o.R = [0.66, 0.96, 0.5]; o.Rr = [0, 0, -0.35]; o.face = 'happy'; o.nod = 0.15; } // it shines
    else if (c < 6.7) { o.L = [-0.78, 1.2, 0.5]; o.R = [0.66, 0.96, 0.5]; o.Rr = [0, 0, -0.35]; o.face = 'wow'; o.nod = -0.4; o.yaw = -0.15; } // it dripped
    else { this.toes(o, 1, calm ? 0 : c); o.lean = 0.2; o.x = 0.12; o.L = [-0.8, 1.3, 0.46]; o.R = [0.7, 1.05, 0.46]; o.Rr = [0, 0, -0.55]; o.nod = -0.3; } this.c = c;
  }
  stroll(t, o) { o.R = [0.36, 1.3, 0.62]; o.L = [-0.36, 1.2, 0.62]; o.Lr = [0, 0, 0.1]; o.y = 0.02 + Math.abs(sin(t * 13)) * 0.05; o.lean = sin(t * 13) * 0.07; o.face = 'oops'; }
  reaction(T, o, calm) { // a drip! The duster is an umbrella now
    this.toes(o); o.L = [-0.72, 0.86, 0.55]; o.Lr = [0, 0.1, 0.1]; if (T < 0.16) { o.y = -0.35; o.face = 'wow'; return; } o.hop = 2.7; this.toes(o, T < 2.9 ? 1 : 0, 0); o.R = [0.72, 1.62, 0.3]; o.Rr = [0.1, 0, 0.3]; o.y = -0.16; o.face = T < 0.75 ? 'wow' : 'oops'; o.tilt = T > 1.3 ? sin(T * (calm ? 3 : 7)) * 0.08 : 0; o.nod = T > 1.1 && T < 2.2 ? 0.45 : 0; o.look = T > 2.2 ? 0.6 : -0.6; o.yaw = T > 2.2 ? 0.35 : -0.3; if (T > 2.9) { o.face = 'happy'; this.dust(o); o.yaw = -0.2; o.y = 0; }
  }
  after(T, o, on, calm) { const l = this.lost, f = on || calm ? -1 : ((this.c ?? 0) - 2.2) / 2.6; l.visible = f > 0 && f < 1; if (l.visible) { l.position.set(-0.95 + sin(f * 11) * 0.16, 1.75 * (1 - f) + 0.08, 0.95); l.rotation.z = 1.2 + sin(f * 11 + 1.2) * 0.7; } const d = this.drop, q = on ? (T - 0.55) / 0.5 : ((this.c ?? 0) - 5.75) / 0.42; d.visible = q > 0 && q < (on ? 1.9 : 1); if (!d.visible) return; const e = this.g.scale.x; if (on) { const b = q > 1 ? q - 1 : 0; d.position.set(0.15 + b * 1.1, q < 1 ? 3.6 - q * q * 1.02 : 2.58 + b * 0.8 - b * b * 2.6, 0.35).divideScalar(e); } else { d.position.set(-0.98, 1.5 - q * q * 1.42, 0.66).divideScalar(e); } }
}

/** A crow who gives everybody 4 out of 10. The 9 is a secret. */
class Plume extends Actor {
  LONG = 3.9; STEP = 6;
  constructor() {
    super('plume', { species: 5, build: 0, c1: 13, c2: 2, eyes: 0, top: 0, c3: 8, legs: 2, c4: 7, back: 1 }, { size: 1.13, slim: 0.94, fat: 0.86, head: 1.06 }); const SKIN = this.SKIN = '#a47fc4';
    this.av.root.traverse((m) => { if (m.isMesh && !m.userData.hull && m.material.color && m.material.color.getHexString() === '43364f') m.material.color.set(SKIN); if (m.isMesh && m.geometry.type === 'ConeGeometry') { m.geometry.scale(1.5, 1.45, 1.32); m.position.y += 0.05; } });
    this.av.arms.forEach((h) => { const k = new Lump(); [[-0.5, 0.34, '#8a62b0'], [-0.05, 0.42, SKIN], [0.45, 0.32, '#8a62b0']].forEach(([a, l, c]) => k.add(ball(1, 9, 6).scale(0.075, l / 2, 0.035).translate(0, l / 2, 0).rotateZ(a), c, 0, 0.02, -0.05)); h.hand.add(inked(k.done())); }); // his hands end in feathers
    const tail = new Lump(); for (const s of [-1, 1]) tail.add(shape([[0, 0], [0.2, -0.16, 0.19, -0.6], [0.12, -0.86], [0.02, -0.66, 0, 0]], 0.05), '#5b36ad').add(shape([[0.03, -0.1], [0.12, -0.2, 0.13, -0.56], [0.1, -0.7], [0.05, -0.5, 0.03, -0.1]], 0.02), GOLD, 0, 0, -0.04); // his own opinion, as coat tails
    const p = tail.l; p[0].scale(-1, 1, 1); p[1].scale(-1, 1, 1); for (const g of [p[0], p[1]]) { const a = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < a.length; i += 9) for (const q of [a, n]) for (let j = 0; j < 3; j++) { const x = q[i + 3 + j]; q[i + 3 + j] = q[i + 6 + j]; q[i + 6 + j] = x; } } const tm = inked(tail.done()); tm.position.set(0, 0.16, -0.24); tm.rotation.x = 0.16; this.av.torso.add(tm);
    const paddle = (n, on) => { const pic = print(256, (g, S) => { g.fillStyle = PAPER; g.fillRect(0, 0, S, S); g.lineJoin = 'round'; if (on > 4) for (let i = 0; i < 9; i++) { const a = i * 0.698, x = 128 + cos(a) * 104, y = 128 + sin(a) * 104; star5(g, x, y, 15, a); g.fillStyle = RED; g.fill(); } else oval(g, 128, 128, 112, 112, null, '#e3c9a4', 8); g.font = `${on > 4 ? 168 : 214}px Shrikhand`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.strokeStyle = DARK; g.strokeText(n, 124, 134); g.fillStyle = n === '4' ? PLUM : GOLD; g.fillText(n, 124, 134); }); (this.pics ||= []).push(pic); document.fonts?.load('40px Shrikhand').then(pic.paint).catch(() => {});
      const disc = mesh(cyl(0.36, 0.36, 0.06, 34).rotateX(1.5708), ink('#fff', { key: 'paddle', noRim: true, uniforms: { uPic: { value: pic.t } }, decl: 'uniform sampler2D uPic;', paint: 'base=vec3(.58,.26,.1);if(vNo.z>.5){float r=length(vRest.xy);if(r<.33)base=texture2D(uPic,vRest.xy/.68+.5).rgb;flatten_=1.;}' }), 0, 0.62), stick = mesh(cyl(0.04, 0.05, 0.42, 10), WOOD, 0, 0.12); const p = inked(grp(disc, stick)); p.scale.setScalar(1.25); return p; };
    this.nine = paddle('9', 9); this.nine.visible = false; this.four = paddle('4', 4); this.hold[0].add(this.nine, this.four); this.ready();
  }
  /** Big, round, clear eyes, so that you see at once whom he is looking at; only the lids are bored. */
  paint(g, ex, blink, look) {
    const C = 256, glad = ex === 'happy'; g.fillStyle = this.SKIN; g.fillRect(0, 0, 512, 512); for (const s of [-1, 1]) { const x = C + s * 80, y = 214; if (blink) { bow(g, 17, DARK, x - 56, y + 8, x, y + 28, x + 56, y + 8); } else { oval(g, x, y, 70, 74, '#fffaf0'); const px = x + look * 30 - s * 8; oval(g, px, y + 10, 25, 31, DARK); oval(g, px + 9, y - 3, 8, 10, '#fff'); if (!glad) { g.save(); g.beginPath(); g.ellipse(x, y, 70, 74, 0, 0, 7); g.clip(); g.fillStyle = '#8a62b0'; g.fillRect(x - 80, y - 90, 160, 62); g.lineWidth = 13; g.strokeStyle = DARK; g.beginPath(); g.moveTo(x - 80, y - 28); g.lineTo(x + 80, y - 28); g.stroke(); g.restore(); } oval(g, x, y, 70, 74, null, DARK, 12); } bow(g, 19, DARK, x - s * 40, glad ? 100 : 118, x, glad ? 84 : 106, x + s * 52, glad ? 104 : 108); }
  }
  stand(o) { o.L = [-0.12, 0.98, -0.36]; o.R = [0.8, 0.98, 0.26]; o.Rr = [-0.08, 0, -0.42]; o.nod = 0.3; o.feet = [[0.15, 0.08, 0.1, 0], [-0.13, 0.08, 0, 0]]; o.turn = -0.12; o.y = 0.03; } // the paddle is always out at his side, never in front of a face
  idle(T, o, calm, beat) {
    const c = T % 8.4; this.stand(o); const tap = c < 3.6 || (c > 7.6);
    if (tap) { o.feet[0][3] = calm ? -0.12 : -0.42 * Math.abs(sin(beat * Math.PI)); o.yaw = -0.35; } // his foot is having fun
    else if (c < 5.2) { o.nod = -0.75; o.yaw = 0.25; o.tilt = 0.12; o.look = 0.4; } // he looks at the foot. The foot stops
    else { o.nod = 0.6; o.yaw = -0.62; o.tilt = -0.08; if (c > 5.7 && c < 7.2) { o.R = [0.82, 1.4, 0.28]; o.Rr = [0, 0, -0.3]; } } // and that is a 4, too
  }
  stroll(t, o) { o.L = [-0.12, 0.98, -0.36]; o.R = [0.8, 0.98, 0.26]; o.Rr = [-0.08, 0, -0.42]; o.nod = 0.3; o.y = 0.02; }
  reaction(T, o, calm) {
    this.stand(o); if (T < 0.12) { o.R = [0.4, 0.7, 0.36]; return; } o.R = [0.78, 1.5, 0.3]; o.Rr = [0, 0, -0.3]; o.nod = 0.4; o.lean = -0.06; o.y = 0.08; if (T < 1.7) return;
    if (T < 2.05) { o.yaw = 0.75; o.nod = 0.1; o.look = 1; return; } if (T < 2.4) { o.yaw = -0.75; o.nod = 0.1; o.look = -1; return; } if (T < 3.15) { o.nod = 0; o.tilt = 0.16; o.lean = 0.08; o.pitch = 0.1; o.face = 'happy'; o.look = 0; this.peek = 1; } else o.nod = 0.55; void calm;
  }
  after(T, o, on, calm, dt) { const w = on && T > 2.42 && T < 3.1 ? 1 : 0, n = this.nine; this.out = (this.out || 0) + (w - (this.out || 0)) * Math.min(1, dt * 16); n.visible = this.out > 0.04; n.position.set(0.3 * this.out, 0.62 * this.out, -0.07 + 0.02 * this.out); n.rotation.z = -0.35 * this.out; }
}

/** A very old television who knits a scarf for somebody very large. */
class Nan extends Actor {
  LONG = 4; STEP = 7;
  constructor() {
    super('nan', { species: 6, build: 2, c1: 11, c2: 2, eyes: 0, top: 0, c3: 5, legs: 3, c4: 14 }, { size: 1.12, fat: 1.12, head: 1.02 }); const av = this.av, tors = av.shell.children[0], knit = (rest) => ink('#1ba6a2', { key: `knit${rest}`, side: rest ? 0 : 2, rest, noRim: true, paint: rest ? 'vec2 q=vec2(atan(vRest.z,vRest.x)*1.6,vRest.y*11.);if(fract(q.y+abs(fract(q.x)-.5)*.9)<.24)base*=.74;if(vRest.y>.86)base=vec3(1.,.58,.03);' : 'vec2 q=vec2(vRest.x*11.,vRest.y*13.);if(fract(q.y+abs(fract(q.x)-.5)*.9)<.24)base*=.74;if(vRest.z>0.&&abs(vRest.x)<.052)base=vec3(1.,.58,.03);if(vRest.z>0.&&length(vec2(vRest.x,fract(vRest.y*6.)/6.-.083))<.03)base=uInk;' });
    tors.material = knit(false); for (const a of av.arms) a.slv.mesh.material = knit(true); // a real cardigan, knitted by herself
    // her screen has more to say than a face
    const box0 = av.head.children[0].children[0]; this.scr = { value: av.tex }; box0.material = ink('#fff', { key: 'tv', uniforms: { uFace: this.scr, uCase: { value: new THREE.Color(WOOD) } }, decl: 'uniform sampler2D uFace;uniform vec3 uCase;', paint: 'vec2 q=abs(vRest.xy/vec2(.37,.29));float sd=pow(q.x,5.)+pow(q.y,5.);if(vRest.z>.25&&sd<1.){base=texture2D(uFace,vRest.xy*vec2(1.12,1.12)+.5+vec2(0.,.02)).rgb;flatten_=1.;}else if(vRest.z>.25&&sd<1.25)base=uInk;else{base=uCase;if(fract(vRest.y*9.+sin(vRest.x*5.+vRest.z*4.)*.25)<.12)base*=.8;}' });
    this.frame = 0; this.card = print(256, (g, S) => this.draw(g, S)); this.pics = [this.card];
    const k = new Lump(); for (const x of [-0.38, -0.19, 0, 0.19, 0.38]) k.add(new THREE.ConeGeometry(0.115, 0.13, 3).rotateX(Math.PI).scale(1, 1, 0.3), '#fffaf0', x, 0.315, 0.31); k.add(box(0.93, 0.05, 0.63, 0.02), '#fffaf0', 0, 0.375, 0); // a lace doily, or the dust gets in
    av.head.children[0].add(inked(k.done()));
    // the chair, which goes where she goes
    const c = new Lump(), M = '#a8324a', D = '#c94a5e'; c.add(box(1.16, 0.4, 0.86, 0.14), M, 0, 0.4, -0.05).add(box(1.12, 1.0, 0.26, 0.13).rotateX(-0.12), M, 0, 0.98, -0.44).add(ball(0.56, 20, 10).scale(1, 0.42, 0.24), M, 0, 1.45, -0.5); for (const s of [-1, 1]) c.add(box(0.26, 0.42, 0.88, 0.12), D, s * 0.64, 0.54, 0).add(cyl(0.15, 0.15, 0.9, 16).rotateX(1.5708), D, s * 0.64, 0.74, 0).add(ball(0.07, 8, 6), GOLD, s * 0.64, 0.74, 0.45).add(tor(1.3, 0.05, 14, 1).rotateZ(-2.07).rotateY(1.5708), WOOD, s * 0.46, 1.36, -0.05).add(cyl(0.045, 0.045, 0.2, 8), WOOD, s * 0.46, 0.18, 0.25).add(cyl(0.045, 0.045, 0.2, 8), WOOD, s * 0.46, 0.18, -0.35); this.chair = inked(c.done()); this.g.add(this.chair);
    // a blanket of squares over her knees
    const b = new THREE.PlaneGeometry(1, 1, 16, 10), q = b.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = 0.5 - q.getY(i), a = cl(v / 0.42), d = cl((v - 0.42) / 0.58), w = 0.72 + d * 0.3; q.setXYZ(i, u * w * (1 - 0.05 * d), 0.68 + 0.05 * sin(a * 3) - d * 0.44 - 0.1 * d * (Math.abs(u) * 2) ** 2 + 0.03 * cos(u * 6), 0.02 + a * 0.52 + sin(d * 1.6) * 0.14 + 0.035 * d * cos(u * 22)); } b.computeVertexNormals(); b.setAttribute('rest', new THREE.BufferAttribute(new Float32Array(Array.from({ length: q.count }, (_, i) => [(i % 17) / 16, Math.floor(i / 17) / 10, 0]).flat()), 3));
    this.blanket = inked(mesh(b, ink('#fff', { key: 'quilt', side: 2, rest: true, noRim: true, paint: `vec2 q=vRest.xy*vec2(5.,5.),i=floor(q),f=fract(q);float h=mod(i.x*2.+i.y*3.,5.);base=h<1.?${c3('#ffc94a')}:h<2.?${c3('#e8485a')}:h<3.?uPaper:h<4.?${c3('#f58ab5')}:${c3('#8a63d6')};if(min(f.x,f.y)<.07)base=uInk;` }))); this.g.add(this.blanket);
    const nd = () => { const n = new Lump(); n.add(cyl(0.02, 0.012, 0.74, 7), GOLD, 0, 0.2).add(ball(0.05, 8, 6), RED, 0, -0.18); return inked(n.done()); }; this.hold[0].add(nd()); this.hold[1].add(nd());
    // the scarf: from the needles, over her knees, down to the ground and away
    const f = this.strip(((t) => [[0, 0.98, 0.58], [0.02, 0.86, 0.66], [0.02, 0.68, 0.76], [0.05, 0.38, 0.9], [0.1, 0.09, 1.0], [0.5, 0.05, 1.06], [1.05, 0.05, 0.98], [1.5, 0.05, 0.9]][t]), 8, 0.27); this.scarf = f; this.g.add(f); this.shift = 0.72; this.ready(); // she needs room in front, for the scarf
  }
  blink(t) { return t % 4.6 < 0.42; } // slowly, like somebody who likes you
  /** Her glasses are on the screen, and behind them two large kind eyes. */
  paint(g, ex, blink, look) {
    const C = 256, LINE = '#d9fff2', wow = ex === 'wow', glad = ex === 'happy'; g.fillStyle = '#1f2c3a'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#2b4152'; for (let y = 0; y < 512; y += 26) g.fillRect(0, y, 512, 9);
    for (const s of [-1, 1]) { const x = C + s * 88, y = 226; oval(g, C + s * 142, 336, 34, 20, '#ff8fa3'); oval(g, x, y, 82, 82, '#2f5a68'); if (blink || glad) bow(g, 17, LINE, x - 40, y + (glad ? 16 : 4), x, y + (glad ? -44 : 32), x + 40, y + (glad ? 16 : 4)); else { oval(g, x, y, wow ? 56 : 50, wow ? 64 : 56, LINE); oval(g, x + look * 14, y + 6, wow ? 20 : 29, wow ? 24 : 34, '#1f2c3a'); oval(g, x + 11 + look * 14, y - 8, 11, 13, '#fff'); } oval(g, x, y, 82, 82, null, GOLD, 15); bow(g, 12, LINE, x - 34, 118 - (wow ? 14 : 0), x, 98 - (wow ? 16 : 0), x + 34, 118 - (wow ? 14 : 0)); }
    bow(g, 14, GOLD, C - 10, 218, C, 206, C + 10, 218); if (wow) oval(g, C, 372, 22, 28, null, LINE, 13); else bow(g, 14, LINE, C - 48, 352, C, 402, C + 48, 352);
  }
  strip(at, n, w) { const g = scarf(Array.from({ length: n }, (_, i) => at(i)), w); g.castShadow = false; return g; }
  sit(o, r = 0) { o.y = -0.42; o.feet = [[0.16, 0.12, 0.72, 0.1], [-0.16, 0.12, 0.72, 0.1]]; o.R = [0.24, 0.96, 0.52]; o.L = [-0.24, 0.96, 0.52]; o.Rr = [0.5, 0.3, 1.1]; o.Lr = [0.5, -0.3, -1.1]; o.rock = r; }
  idle(T, o, calm) {
    const c = T % 11; this.sit(o, calm ? 0 : sin(T * 1.7) * 0.03); const k = calm ? 4 : 11; this.show = 0;
    if (c < 7) { const s = sin(c * k); o.R[1] += s * 0.045; o.L[1] -= s * 0.045; o.R[2] += cos(c * k) * 0.03; o.Rr[2] += s * 0.2; o.Lr[2] += s * 0.2; o.nod = -0.3; o.tilt = sin(c * 1.1) * 0.06; if (c > 5 && c < 6) { o.nod = 0.1; o.face = 'happy'; } } // knits
    else if (c < 10.2) { const d = ss(7, 8, c); o.nod = -0.5 * d + sin(c * 2.4) * 0.05; o.tilt = 0.22 * d; o.R[1] -= 0.1 * d; o.L[1] -= 0.1 * d; this.show = 1; } // nods off: the test card
    else { o.y += 0.12; o.face = 'wow'; o.nod = 0.25; o.R = [0.42, 1.2, 0.5]; o.L = [-0.42, 1.2, 0.5]; o.rock = -0.06; } // who? what? not asleep
  }
  stroll(t, o) { this.sit(o, sin(t * 7) * 0.12); o.nod = 0.1; }
  reaction(T, o, calm) { // she has just seen that. Here it is again, bigger
    this.sit(o, calm ? 0.05 : 0.12 + sin(T * 9) * 0.05); this.show = T > 0.15 && T < 3.7 ? 2 : 0; o.nod = 0.12; const s = calm ? 0 : sin(T * 17); o.R = [0.2 + s * 0.13, 1.32, 0.56]; o.L = [-0.2 - s * 0.13, 1.32, 0.56]; o.Rr = [0.1, 0, 0.6 + s * 0.4]; o.Lr = [0.1, 0, -0.6 - s * 0.4]; o.tilt = calm ? 0 : sin(T * 8.5) * 0.09;
  }
  after(T, o, on, calm) { const r = this.s[15]; this.g.rotation.x = r * 0.9; const s = this.show || 0, f = s === 2 ? 2 + Math.floor(T * (calm ? 2 : 4)) % 4 : s; if (f !== this.frame) { this.frame = f; if (f) this.card.paint(); this.scr.value = f ? this.card.t : this.av.tex; } }
  draw(g, S) {
    const f = this.frame; if (!f) return; g.lineCap = g.lineJoin = 'round';
    if (f === 1) { ['#fff1d6', '#ffc91f', '#17a2a2', '#7cc04a', '#f58ab5', '#f4402c', '#7b4bd1'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * S / 7, 0, S / 7 + 1, S); }); g.fillStyle = '#1f2c3a'; g.beginPath(); g.ellipse(128, 130, 92, 62, 0, 0, 7); g.fill(); g.strokeStyle = '#d9fff2'; g.lineWidth = 10; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 36, 112, 19, 0.3, 2.84); g.stroke(); } g.beginPath(); g.ellipse(132, 160, 10, 13, 0, 0, 7); g.stroke(); return; }
    // you, last time, as she remembers it
    const n = f - 2; g.fillStyle = n % 2 ? '#ffe9a3' : PAPER; g.fillRect(0, 0, S, S); g.fillStyle = n % 2 ? '#ff8f7a' : '#ffb84d'; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i * 0.2244 + n * 0.11, r = i % 2 ? 128 : 82; g.lineTo(128 + cos(a) * r, 132 + sin(a) * r); } g.fill(); g.strokeStyle = DARK; g.lineWidth = 13; const y = [6, -10, 2, -12][n], L = (...p) => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b + y) : g.moveTo(a, b + y))); g.stroke(); };
    g.fillStyle = RED; g.beginPath(); g.moveTo(128, 112 + y); g.lineTo([60, 74, 196, 182][n], 176 + y); g.lineTo([96, 110, 160, 146][n], 190 + y); g.fill(); g.lineWidth = 7; g.stroke(); g.lineWidth = 13; L([128, 104], [128, 160]); L([128, 160], [[92, 196], [84, 190], [104, 200], [112, 168]][n], n === 3 ? [92, 200] : [[92, 210], [70, 206], [100, 212], [92, 200]][n]); L([128, 160], [[164, 196], [150, 200], [172, 190], [176, 180]][n]); L([128, 116], [[78, 84], [74, 120], [86, 72], [70, 96]][n], [[62, 54], [60, 88], [78, 40], [48, 72]][n]); L([128, 116], [[178, 84], [180, 74], [176, 120], [184, 92]][n], [[194, 54], [196, 44], [194, 88], [206, 66]][n]);
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(128, 76 + y, 27, 0, 7); g.fill(); g.stroke(); g.lineWidth = 7; g.beginPath(); g.arc(128, 78 + y, 12, 0.2, 2.94); g.stroke(); g.fillStyle = DARK; for (const s of [-1, 1]) { g.beginPath(); g.arc(128 + s * 10, 70 + y, 4, 0, 7); g.fill(); }
  }
}

/** A flat knitted strip along some points, in stripes. For Nan, for the paving, and for one very large toe. */
export function scarf(pts, w = 0.4, n = pts.length * 5) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), L = c.getLength(), pos = [], rest = [], idx = [], p = V(), t = V(), s = V(); let old = null;
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPointAt(u, p); c.getTangentAt(u, t); s.set(t.z, 0, -t.x); if (s.length() < 0.35) s.copy(old || V(1, 0, 0)); else { s.normalize(); if (old && s.dot(old) < 0) s.negate(); if (old) s.lerp(old, 0.35).normalize(); } if (Math.abs(t.y) > 0.5) s.set(1, 0, 0); old = s.clone(); for (const k of [-1, 0, 1]) { pos.push(p.x + s.x * w * 0.5 * k, p.y + (k ? 0 : 0.018), p.z + s.z * w * 0.5 * k); rest.push(k * 0.5 + 0.5, u * L, 0); } if (i < n) { const q = i * 3; for (const a of [q, q + 1]) idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rest', new THREE.Float32BufferAttribute(rest, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = mesh(g, ink('#fff', { key: 'scarf', side: 2, rest: true, noRim: true, uniforms: { uEnd: { value: L } }, decl: 'uniform float uEnd;', paint: `float k=floor(vRest.y/.17),h=mod(k,5.);base=h<1.?${c3('#f0524f')}:h<2.?uPaper:h<3.?${c3('#ffc94a')}:h<4.?uPaper:${c3('#17a2a2')};if(fract(vRest.y*14.+abs(fract(vRest.x*4.)-.5)*.9)<.2)base*=.84;if(vRest.x<.09||vRest.x>.91)base=uInk;flatten_=1.;` })); m.castShadow = false; m.userData.noInk = true; return m;
}

/** A small ghost with a plan. He lives in a pillowcase, two corners stick up like ears. Whoever looks at him sees washing: on something wide he folds over the middle like a towel, face down in front, cheeks puffed. On the ground he folds into a neat square. One shape, one drawing. */
const TALL = 1.32, NS = 30, NR = 20;
class Hush {
  LONG = 5.2;
  constructor() {
    this.key = 'hush'; this.t = 0; this.at = null; this.limp = 0; this.home = 0; this.perch = true; const A = [], B = [], C = [], idx = [], sq = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    // along the fold: s = way from the hem. Gives [y, z, normal y, normal z]
    const over = (s) => { const q = s - TALL * 0.5, r = 0.11, h = r * PI2 / 2; return q < -h ? [q + h, r, 0, 1] : q > h ? [h - q, -r, 0, -1] : [sin(q / r + PI2 / 2) * r, cos(q / r + PI2 / 2) * r, sin(q / r + PI2 / 2), cos(q / r + PI2 / 2)]; }, neat = (s) => { const u = s / TALL; if (u < 0.24) return [0.05, 0.3 - u / 0.24 * 0.6, 1, 0]; if (u < 0.46) return [0.13, -0.3 + (u - 0.24) / 0.22 * 0.6, -1, 0]; return [0.21, 0.36 - (u - 0.46) / 0.54 * 0.74, 1, 0]; };
    for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) { const a = j / NS * 2 * PI2, u = i / NR, w = 0.5 + 0.05 * (1 - u) - 0.03 * sin(u * 3.1), d = 0.33 * (1 - ss(0.74, 1, u)) + 0.022, sx = sq(sin(a), 0.62), cz = sq(cos(a), 0.62), k = Math.abs(sx) ** 5, x = sx * w * (1 + 0.05 * k * u ** 8), y = u * TALL + (i ? 0 : 0.05 * sx) + ss(0.8, 1, u) * k * 0.24 - ss(0.8, 1, u) * (1 - k) * 0.02; A.push(x + ss(0.92, 1, u) * k * Math.sign(sx) * 0.05, y, cz * d + ss(0.9, 1, u) * k * 0.05);
      for (const [f, o] of [[over, B], [neat, C]]) { const [py, pz, ny, nz] = f(y), t = cz * 0.035; o.push(sx * (f === over ? 0.52 : 0.4), py + ny * t, pz + nz * t); } }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * NS + j, b = i * NS + (j + 1) % NS; idx.push(a, b, a + NS, b, b + NS, a + NS); }
    const top = A.length / 3 - NS; for (let j = 1; j < NS - 1; j++) idx.push(top, top + j, top + j + 1);
    for (const s of [-1, 1]) { const o = A.length / 3, n = 8, rows = 4; for (let i = 0; i <= rows; i++) for (let j = 0; j < n; j++) { const a = j / n * 2 * PI2, u = i / rows, r = 0.105 * (1 - u * 0.25) * (i === rows ? 0.1 : i === rows - 1 ? 0.85 : 1), L = u * 0.32, y = 0.6 + L * 0.15 + cos(a) * r; A.push(s * (0.42 + L), y, sin(a) * r + 0.12); const [py, pz, ny, nz] = over(y - 0.25), [qy, qz] = neat(0.7); B.push(s * (0.44 + L * 0.35), py - 0.02, pz + nz * 0.03 + ny * 0); C.push(s * (0.3 + L * 0.3), qy - 0.03, qz + sin(a) * r); } for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) { const a = o + i * n + j, b = o + i * n + (j + 1) % n; s > 0 ? idx.push(a, b, a + n, b, b + n, a + n) : idx.push(a, a + n, b, b, a + n, b + n); } }
    this.A = new Float32Array(A); this.B = new Float32Array(B); this.C = new Float32Array(C); this.body0 = NS * (NR + 1); const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A), 3)); g.setAttribute('rest', new THREE.BufferAttribute(this.A.map((v, i) => (i % 3 === 2 && i / 3 >= this.body0 ? 0 : v)), 3)); g.setIndex(idx); g.computeVertexNormals();
    this.eye = { value: 0 }; this.gaze = { value: new THREE.Vector2() }; // uEye: 0 busy, 1 shut and holding his breath, 2 one eye open
    const face = `vec2 q=vRest.xy;if(abs(fract(q.x*5.5+.5)-.5)<.1)base=${c3('#b9d4f5')};if(q.y>1.13-.02&&q.y<1.13+.012&&fract(q.x*9.)<.6)base=${c3('#7f9fd0')};if(q.y<.075)base=${c3('#8fb4ea')};
      if(vRest.z>.03){vec2 pc=q-vec2(.3,.33);pc=mat2(.98,-.17,.17,.98)*pc;float pd=max(abs(pc.x),abs(pc.y));if(pd<.115)base=pd>.1?uInk:pd>.075&&fract((pc.x+pc.y)*16.)<.5?uPaper:${c3('#ffc94a')};
      float s=sign(q.x);vec2 e=vec2(abs(q.x)-.145,q.y-.86);bool shut=uEye>.5&&(uEye<1.5||s<0.);if(uEye>.5&&length((vec2(abs(q.x)-.3,q.y-.72))/vec2(1.,.85))<.1)base=${c3('#ff9db0')};if(shut){float r=length(e-vec2(0.,.05));if(abs(r-.085)<.02&&e.y<.03)base=uInk;}else{if(length(e/vec2(.95,1.05))<.098)base=uInk;if(length(e/vec2(.95,1.05))<.078)base=vec3(1.);if(length(e-vec2(uGaze.x*s,uGaze.y))<.04)base=uInk;}
      vec2 b=vec2(abs(q.x)-.145,q.y-1.0);if(uEye<.5&&abs(b.x)<.07&&abs(b.y+b.x*.4)<.018)base=uInk;
      vec2 m=q-vec2(.01,.69);if(uEye<.5){if(length((m-vec2(.055,-.022))/vec2(.8,1.))<.034&&m.y<0.)base=${c3('#ff6f86')};if(abs(m.y-.01*sin(m.x*30.))<.014&&abs(m.x)<.085)base=uInk;}else if(abs(m.y-.014*sin(m.x*70.))<.015&&abs(m.x)<.06)base=uInk;}`;
    this.body = mesh(g, ink('#fff3df', { key: 'case', rest: true, uniforms: { uEye: this.eye, uGaze: this.gaze }, decl: 'uniform float uEye;uniform vec2 uGaze;', paint: face, side: 2 })); this.body.frustumCulled = false; this.body.castShadow = false;
    const k = new Lump(); k.add(cyl(0.045, 0.04, 0.16, 8).rotateZ(-0.9), '#ffe06a', 0, 0, 0).add(cyl(0.041, 0.03, 0.04, 8).rotateZ(-0.9).translate(0.075, -0.06, 0), '#fffaf0'); this.chalk = outline(k.done(), 0.02); this.g = grp(outline(this.body), this.chalk);
  }
  react() { if (!this.busy()) this.at = this.t; return this; }
  busy() { return this.at !== null && this.t - this.at < this.LONG; }
  /** Somebody may stand here and look at washing for as long as he likes: hide() before the first episode. */
  hide() { this.at = this.t; this.LONG = 1e9; this.limp = 1; return this; }
  update(dt, beat = 0, calm = false) {
    dt = Math.min(dt, 0.12); this.t += dt; const on = this.busy(), T = on ? this.t - this.at : 0, want = on && T > 0.3 && (T < 4.6 || this.LONG > 99) ? 1 : 0, sp = calm ? 5 : want ? 12 : 8; this.lv = (this.lv || 0) + ((want - this.limp) * sp * sp - (this.lv || 0) * sp * (calm ? 2 : 1.2)) * dt; this.limp = cl(this.limp + this.lv * dt, -0.08, 1.1); const L = this.limp, l1 = cl(L), t = calm ? 0 : this.t;
    this.eye.value = !on || T < 0.3 || (T > 4.5 && this.LONG < 99) ? 0 : (this.LONG > 99 ? this.t % 6 < 0.8 : T > 3.1 && T < 4.1) ? 2 : 1; const c = this.t % 6; this.gaze.value.set(c < 2.6 ? 0.03 : c < 4 ? -0.03 : 0, c < 4 ? -0.03 : 0.015); // looks at his work, now and then at you
    const p = this.geo.attributes.position, a = p.array, A = this.A, B = this.perch ? this.B : this.C, groove = calm ? 0 : sin(beat * PI2) * 0.06 * (1 - l1), br = calm ? 0 : sin(t * 1.9) * 0.04;
    for (let i = 0; i < p.count; i++) { const j = i * 3, y = A[j + 1], low = cl(1 - y / 0.9), arm = i >= this.body0, hang = this.perch ? cl(-B[j + 1] / 0.5) : 0, ear = arm ? 0 : cl((y - TALL) / 0.24) * Math.sign(A[j]); a[j] = A[j] + (B[j] - A[j]) * L + low * -groove + ear * (1 - l1) * 0.07 * sin(t * 4 + 1) ; a[j + 1] = y + (B[j + 1] - y) * L + (arm ? (1 - l1) * sin(t * 9) * 0.03 * (A[j] > 0 ? 1 : 0) : (1 - l1) * low * sin(t * 4 + A[j] * 5) * 0.02); a[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * L + hang * br * Math.sign(B[j + 2]) * 1.5; }
    p.needsUpdate = true; this.geo.computeVertexNormals(); const E = 1 - l1;
    this.body.position.y = (0.12 + sin(t * 1.7) * 0.05 + Math.abs(sin(beat * PI2)) * (calm ? 0 : 0.05)) * E + (this.perch ? 0.03 * l1 : 0) + (on && T < 0.3 && !calm ? sin(T / 0.3 * PI2) * 0.25 : 0); this.g.rotation.set(0, (this.home || 0) + sin(t * 0.7 + 1.3) * 0.25 * E + (this.perch ? PI2 * L : 0), groove); // the half turn while he folds brings his face to the front
    this.chalk.visible = L < 0.6; this.chalk.position.set(0.8, 0.72 + this.body.position.y + sin(t * 9) * 0.03, 0.16);
  }
  dispose() { this.g.removeFromParent(); this.geo.dispose(); this.body.material.dispose(); }
}

const WHO = { nibbs: Nibbs, plume: Plume, nan: Nan, hush: Hush };
export const NEIGHBOURS = Object.keys(WHO);
/** The living figure itself, for close-ups, episodes and Hush, who is cheap enough to be real everywhere. */
export const neighbour = (key, small = false) => { light = small; const n = new WHO[key](); light = false; n.seed = { nibbs: 0, plume: 2, nan: 0.5 }[key] || 0; n.home = 0; n.update(0.016); return n; };

/** Things of theirs that stay in the square: Nan's scarf on its way to the edge, and the chair nobody may sit on. */
export function belongings() {
  const g = new THREE.Group(), [nx, nz] = HOMES.nan, k = new Lump(), S = '#b3683c'; g.add(scarf([[nx + 1.42, 0.05, nz + 1.2], [nx + 2.0, 0.05, nz + 1.05], [nx + 2.5, 0.05, nz + 1.5], [nx + 1.9, 0.05, nz + 2.1], [nx + 1.1, 0.05, nz + 2.5], [nx + 1.6, 0.05, nz + 3.3], [nx + 2.2, 0.04, nz + 4.4], [nx + 2.4, -0.5, nz + 5.3], [nx + 2.5, -3, nz + 5.5]], 0.34));
  k.add(box(0.62, 0.09, 0.58, 0.03), S, 0, 0.52, 0).add(ball(0.27, 14, 8).scale(1, 0.32, 0.92), RED, 0, 0.59, 0.01); for (const s of [-1, 1]) k.add(cyl(0.04, 0.03, 0.5, 8), S, s * 0.25, 0.25, 0.22).add(cyl(0.04, 0.03, 0.5, 8), S, s * 0.25, 0.25, -0.22).add(cyl(0.04, 0.04, 0.62, 8), S, s * 0.25, 0.85, -0.25).add(ball(0.06, 8, 6), GOLD, s * 0.25, 1.18, -0.25); k.add(box(0.5, 0.2, 0.06, 0.03), S, 0, 1.02, -0.25).add(box(0.62, 0.09, 0.1, 0.03), GOLD, 0, 0.82, -0.24); for (const s of [-1, 1]) k.add(ball(0.12, 10, 7).scale(1.2, 0.8, 0.5).rotateZ(s * 0.5), GOLD, s * 0.12, 0.88, -0.14).add(box(0.07, 0.3, 0.03, 0.01).rotateZ(s * 0.25), GOLD, s * 0.07, 0.68, -0.15); k.add(ball(0.055, 8, 6), '#e0a800', 0, 0.86, -0.1);
  const c = inked(k.done()); c.position.set(-5.9, 0, -1.7); c.rotation.y = 0.5; c.castShadow = false; g.add(c); g.userData = { chair: c }; return g;
}

/** How a neighbour stands in the square without costing a phone anything: like everybody else there, as one paper card. But this card is alive. Whoever is near you is drawn again twelve times a second from the real figure, the others now and then, and never two in one picture. */
const SPAN = 3.7, MID = 1.42, PITCH = 0.5;
export class Cards {
  constructor(W) {
    this.W = W; this.size = W.small ? 320 : 448; this.all = []; this.wait = 0; /* at least this long between two drawings, all neighbours together */ this.gap = W.small ? 1 / 10 : 1 / 20; this.last = 9; this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#fff', Math.PI); sun.position.set(4, 7, 7); this.scene.add(sun); const h = SPAN / 2; this.cam = new THREE.OrthographicCamera(-h, h, h, -h, 0.1, 40); this.cam.position.set(0, MID + sin(PITCH) * 12, cos(PITCH) * 12); this.cam.lookAt(0, MID, 0);
    this.big = new THREE.WebGLRenderTarget(this.size, this.size, { samples: 4 }); this.copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: this.big.texture } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(sqrt(c.rgb/max(c.a,.01)),c.a);}' })); this.copy.frustumCulled = false; this.cs = new THREE.Scene(); this.cs.add(this.copy); this.cc = new THREE.Camera(); this.quad = new THREE.PlaneGeometry(SPAN, SPAN).translate(0, MID * cos(PITCH), 0.55);
  }
  add(n, x, z) {
    const rt = new THREE.WebGLRenderTarget(this.size, this.size, { depthBuffer: false }), m = new THREE.Mesh(this.quad, new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture } }, side: 2, alphaToCoverage: true, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);float a=clamp((c.a-.5)/max(fwidth(c.a),.001)+.5,0.,1.);if(a<.05)discard;gl_FragColor=vec4(c.rgb*c.rgb,a);}' }));
    m.visible = false; m.frustumCulled = false; m.userData.noInk = true; const q = { n, m, rt, x, z, due: 0, late: 0 }; this.all.push(q); return q;
  }
  draw(q) { const r = this.W.r, dot = G.uDot.value, alpha = r.getClearAlpha(); G.uDot.value = 4; this.scene.add(q.n.g); q.n.g.position.set(0, 0, -(q.n.shift || 0)); r.setRenderTarget(this.big); r.setClearColor(0, 0); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(q.rt); r.render(this.cs, this.cc); r.setRenderTarget(null); r.setClearColor(0, alpha); G.uDot.value = dot; this.scene.remove(q.n.g); q.m.visible = true; }
  /** Once per screen picture. me: {x, z}. Draws at most one card. */
  update(dt, beat, me) {
    let best = null, bw = 0; this.last += dt; const open = this.last >= this.gap; for (const q of this.all) { q.late += dt; const d = Math.hypot(q.x - me.x, q.z - me.z), seen = Math.abs(q.x - me.x) < (this.W.tall ? 7 : 14), gap = !q.m.visible ? 0 : !seen ? 1e9 : d < 6 || q.n.busy() ? 1 / 12 : 0.6, w = q.late / Math.max(gap, 1e-3); if (open && w >= 1 && w > bw) { bw = w; best = q; } q.m.position.set(q.x, 0, q.z + (q.n.shift || 0)); q.m.quaternion.copy(this.W.cam.quaternion); }
    if (best) { this.last = 0; let l = Math.min(best.late, 0.4); while (l > 1e-3) { const s = Math.min(l, 0.09); best.n.update(s, beat, this.W.calm); l -= s; } best.late = 0; this.draw(best); } return best;
  }
  dispose() { for (const q of this.all) { q.m.removeFromParent(); q.m.material.dispose(); q.rt.dispose(); q.n.dispose(); } this.all = []; this.big.dispose(); this.copy.material.dispose(); this.copy.geometry.dispose(); this.quad.dispose(); }
}
