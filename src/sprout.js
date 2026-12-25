import * as THREE from 'three';
import { ink, outline } from './ink.js';
import { mesh, grp } from './avatar.js';
import { Lump } from './townworld.js';
import { SPOTS, stone } from '../shared/ring.js';
import { thing } from './things.js';
export { SPOTS };
/** Everything grows. Four small characters who cannot wait to be planted, seven beds, and the POP. */
const { sin, cos, PI, abs, max, min, exp } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, out = (k) => 1 - (1 - k) ** 3, back = (k) => 1 + 2.9 * (k - 1) ** 3 + 1.9 * (k - 1) ** 2;
const B = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), D = (r, n = 10) => new THREE.CircleGeometry(r, n), T = (r, t, n = 14, arc) => new THREE.TorusGeometry(r, t, 5, n, arc), C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), lathe = (pts, n) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(11), n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const FLUFF = '#fff6e6', DARK = '#241c2b', LEAF = '#5fc05a', LEAF2 = '#4fae54', SOIL = '#8a4a3c';
/** Four kinds, by colour, pattern AND outline, so nobody needs to tell colours apart. [body, second colour, dark] */
export const KINDS = { dance: ['#f58ab5', '#ffc4dc', '#e0487f'], tennis: ['#d8ee4a', '#fbffd8', '#1f8f86'], zombies: ['#8a5bd6', '#b99af0', '#54309c'], fight: ['#ff8a1f', '#ffc163', '#d8530c'] };
const NUM = { dance: 0, tennis: 1, zombies: 2, fight: 3 };
/** One shader for all seeds and buds; the kind is a number in it. So the first POP never waits for a new one. */
const skin = (kind) => ink('#fff', { key: 'seed', uniforms: { uKind: { value: NUM[kind] }, uOne: { value: new THREE.Color(KINDS[kind][0]) }, uTwo: { value: new THREE.Color(KINDS[kind][1]) }, uDeep: { value: new THREE.Color(KINDS[kind][2]) } }, decl: 'uniform float uKind;uniform vec3 uOne,uTwo,uDeep;', paint: `base=uOne;float a=atan(vRest.x,vRest.z),y=vRest.y;
  if(uKind<.5){if(length(vec2(vRest.x*.9,y-.3))<.17&&vRest.z>0.)base=uTwo;if(abs(fract(a*1.273+y*1.4)-.5)<.1&&vRest.z<.12)base=uTwo;}
  else if(uKind<1.5){float s=abs(sin(a*1.5)*.13+.34-y);if(s<.035)base=uDeep;else if(s<.075)base=uTwo;}
  else if(uKind<2.5){vec2 q=vec2(a*1.6,y*6.);q.x+=mod(floor(q.y),2.)*.5;if(length(fract(q)-.5)<.24)base=uTwo;}
  else if(y<.17+.07*abs(fract(a*1.273)-.5)*2.)base=uTwo;` });
const quiet = (m) => { m.traverse((o) => { o.castShadow = false; }); return m; }, big = (o, w = 0.022) => quiet(outline(o, w)), small = (k) => { const m = k.done(); m.userData.noInk = true; return quiet(m); };
const KIT = new Map(); // built once, then every copy shares the same shapes and inks
const kit = (k, make) => { if (!KIT.has(k)) KIT.set(k, make()); const c = KIT.get(k).clone(); return c; };
/** Give everything back to the graphics card. Only when no sprout is left. */
export const clearKit = () => { for (const o of KIT.values()) o.traverse((m) => { if (m.isMesh && !m.userData.hull) { m.geometry.dispose(); m.material.dispose(); } }); KIT.clear(); };
const tuft = (k, y, z = 0, s = 1) => { for (const [a, l] of [[-0.75, 0.15], [0.05, 0.21], [0.8, 0.16]]) k.add(new THREE.ConeGeometry(0.06 * s, l * s, 5).translate(0, l * s * 0.45, 0).rotateZ(-a), FLUFF, sin(a) * 0.03, y, z); return k; };
/** Names of the parts that move by themselves, found again after copying. */
const part = (o, n) => { o.name = n; return o; }, find = (g, n) => g.getObjectByName(n);

/** A seed, awake and looking at you. dance: a bean on a spring. tennis: a ball whose eyes stay level. zombies: a dome under a picnic cloth that is much too small. fight: a chestnut with a headband. */
export const seed = (kind) => kit(`seed ${kind}`, () => {
  const g = new THREE.Group(), k = new Lump(), f = new Lump(), eyes = new Lump(), eye = (x, y, z, r = 0.075, ry = 0) => { eyes.add(D(r, 12).scale(1, 1.2, 1).rotateY(ry), '#fffaf0', x, y, z).add(D(r * 0.62, 10).scale(1, 1.25, 1).rotateY(ry), DARK, x + ry * 0.01, y - 0.004, z + 0.012).add(D(r * 0.24, 6), '#ffffff', x + r * 0.2, y + r * 0.34, z + 0.022); }; let body;
  if (kind === 'dance') {
    body = lathe([[0.01, 0.14], [0.2, 0.17], [0.27, 0.32], [0.235, 0.5], [0.255, 0.68], [0.2, 0.81], [0.01, 0.86]], 16).scale(1.12, 1, 1); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.75 * (p.getY(i) - 0.5) ** 2 - 0.05); body.computeVertexNormals(); } // bent like a real bean
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 6.283 * 2.25; return new THREE.Vector3(cos(a) * 0.13, 0.03 + i / 14 * 0.17, sin(a) * 0.13); })); k.add(new THREE.TubeGeometry(c, 22, 0.024, 4), '#c9b8f0'); { const n = new Lump(); tuft(n, 0); k.add(n.done().geometry.rotateZ(-0.35), '#fff6e6', 0.05, 0.84); }
    for (const s of [-1, 1]) { eye(s * 0.1, 0.66, 0.243, 0.068, s * 0.3); f.add(D(0.04, 8).scale(1.4, 0.85, 1).rotateY(s * 0.75), '#f4402c', s * 0.19, 0.55, 0.19); } f.add(new THREE.CircleGeometry(0.075, 12, PI, PI), '#8f1a3a', 0, 0.545, 0.252).add(new THREE.CircleGeometry(0.04, 9, PI, PI), '#ff8a9a', 0.012, 0.512, 0.258);
  } else if (kind === 'tennis') {
    body = B(0.34, 20, 14).translate(0, 0.34, 0); tuft(k, 0.67); for (const s of [-1, 1]) eye(s * 0.115, 0.42, 0.325, 0.095, s * 0.3); f.add(T(0.05, 0.013, 7, PI).rotateZ(PI), DARK, 0, 0.27, 0.34);
  } else if (kind === 'zombies') {
    body = lathe([[0.01, 0.06], [0.3, 0.07], [0.36, 0.24], [0.33, 0.45], [0.19, 0.62], [0.01, 0.66]], 18); const p = new THREE.PlaneGeometry(0.86, 0.86, 8, 8).rotateX(-PI / 2).rotateY(0.72), q = p.attributes.position; // the cloth: a square, thrown over, its corners stick out
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), r = Math.hypot(x, z), fl = r > 0.36 ? (r - 0.36) : 0; q.setXYZ(i, x * (1 - 0.1 * min(1, r * 2)), 0.69 - 1.05 * r * r + fl * 0.95, z * (1 - 0.1 * min(1, r * 2)) - 0.05); } p.computeVertexNormals();
    const cloth = mesh(p, ink('#fff', { key: 'cloth', side: 2, noRim: true, rest: true, paint: 'vec2 c=floor(vRest.xy*5.);float h=mod(c.x+c.y,2.);base=h<.5?vec3(.42,.85,.62):vec3(1.,.96,.86);if(min(min(vRest.x,vRest.y),min(1.-vRest.x,1.-vRest.y))<.035)base=vec3(.96,.3,.35);' })); p.setAttribute('rest', new THREE.Float32BufferAttribute(Array.from({ length: q.count }, (_, i) => [(i % 9) / 8, Math.floor(i / 9) / 8, 0]).flat(), 3)); g.add(big(cloth, 0.02));
    for (const s of [-1, 1]) k.add(B(0.095, 8, 5).scale(1, 0.62, 1.5), '#8fe04a', s * 0.15, 0.05, 0.13); eye(-0.115, 0.38, 0.335, 0.1, -0.3); eye(0.125, 0.365, 0.33, 0.066, 0.34); f.add(box(0.16, 0.022, 0.012), DARK, 0.0, 0.225, 0.352).add(D(0.045, 3).rotateZ(-PI / 2), '#ffffff', 0.04, 0.198, 0.36);
  } else {
    body = lathe([[0.01, 0.03], [0.22, 0.05], [0.37, 0.2], [0.38, 0.33], [0.26, 0.51], [0.08, 0.6], [0.01, 0.65]], 18); k.add(T(0.362, 0.05, 18).rotateX(PI / 2).scale(1, 1.1, 1), '#e8322a', 0, 0.4); const fl = new Lump(); for (const q of [0, 1]) fl.add(box(0.22, 0.075, 0.03).translate(0.11, 0, 0).rotateZ(q ? -0.5 : 0.25), '#e8322a'); const ends = big(fl.done(), 0.018); ends.position.set(0.35, 0.4, -0.08); g.add(part(ends, 'ends'));
    k.add(B(0.05, 7, 5), FLUFF, 0.02, 0.72).add(B(0.075, 8, 5), FLUFF, -0.03, 0.82).add(B(0.045, 7, 5), FLUFF, 0.05, 0.92); for (const s of [-1, 1]) { eye(s * 0.115, 0.255, 0.372, 0.062, s * 0.3); f.add(box(0.13, 0.032, 0.02).rotateZ(s * 0.42), DARK, s * 0.115, 0.345, 0.385); } f.add(box(0.06, 0.02, 0.01), DARK, 0, 0.15, 0.37);
  }
  const b = big(mesh(body, skin(kind)), 0.024); g.add(part(b, 'body'), big(k.done(), 0.018), small(f), part(small(eyes), 'eyes')); return g;
});
/** How a waiting seed behaves. g: from seed(). at: [x, z]. me: whom it looks at. Hops, rolls, peeps or boxes, and every few seconds jumps a little higher to be seen. Returns its height. */
export function wait(g, kind, t, calm, at, me) {
  const e = find(g, 'eyes'), b = find(g, 'body'), up = { dance: 0.12, tennis: 0.3, zombies: 0.42, fight: 0.5 }[kind], dx = me ? cl((me.x - at[0]) * 0.5, -1, 1) : 0; let y = 0, s = 1, x = 0; g.rotation.set(-up, dx * 0.45, 0); // leans back a little: it has to look up at you
   if (e) e.position.x = dx * 0.018;
  if (calm) s = 1 + sin(t * 2) * 0.015;
  else if (kind === 'dance') { const q = (t / 0.62) % 1, a = cl((q - 0.14) / 0.76), h = Math.floor(t / 0.62) % 5 === 4 ? 1.5 : 1; y = 2.2 * h * a * (1 - a); s = q < 0.14 ? 1 - 0.3 * sin(q / 0.14 * PI) : 1 + 0.12 * abs(1 - 2 * a); g.rotation.z = sin(t * 5.07) * 0.09; }
  else if (kind === 'tennis') { const q = sin(t * 3.49); x = q * 0.25; b.rotation.order = 'ZXY'; b.position.set(0, 0.34, 0); b.rotation.z = -q * 0.73; b.position.set(sin(b.rotation.z) * 0.34, 0.34 - cos(b.rotation.z) * 0.34, 0); s = 1 + 0.03 * sin(t * 7); }
  else if (kind === 'zombies') { const q = t % 2.6; s = q < 1 ? 0.7 : 0.7 + 0.42 * back(cl((q - 1) / 0.25)) - 0.12 * ss(1.4, 1.7, q); y = q > 1 && q < 1.35 ? sin((q - 1) / 0.35 * PI) * 0.3 : 0; g.rotation.z = q > 1.7 && q < 2.4 ? sin(q * 40) * 0.05 : 0; }
  else { const q = t % 1.6, p = q < 0.8 ? abs(sin(q / 0.4 * PI)) : 0; g.rotation.y += (q < 0.4 ? -0.35 : 0.35) * p; g.rotation.x = -up + (q > 1 ? 0.4 * sin(cl((q - 1) / 0.5) * PI) : 0); y = p * 0.12; find(g, 'ends').rotation.z = sin(t * 11) * 0.25; }
  g.position.set(at[0] + x, y + up * 0.1, at[1]); const w = 1 / Math.sqrt(s); g.scale.set(w, s, w); return y;
}

/** The bud of a seed: a pumpkin with a sleepy face in its collar. Its parts, in this order: skin, collar, face. */
export const bud = (kind) => kit(`bud ${kind}`, () => { const g = new THREE.Group(), c = new Lump(), f = new Lump(), b = B(0.42, 22, 12).scale(1.18, 0.82, 1).translate(0, 0.36, 0), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 - 0.06 * abs(sin(a * 3)) ** 0.5 + 0.03; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } b.computeVertexNormals(); for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * 6.283; c.add(new THREE.ConeGeometry(0.17, 0.42, 4).scale(1, 1, 0.4).translate(0, 0.14, 0).rotateX(0.9).rotateY(a), i % 2 ? LEAF : LEAF2, sin(a) * 0.27, 0.08, cos(a) * 0.24); } tuft(c, 0.7, 0, 1.5); for (const s of [-1, 1]) f.add(T(0.06, 0.017, 7, PI).rotateZ(PI).rotateY(s * 0.3), DARK, s * 0.14, 0.44, 0.425).add(D(0.045, 8).scale(1.4, 0.8, 1).rotateY(s * 0.5), '#f4566a', s * 0.25, 0.33, 0.39); f.add(D(0.03, 9), '#8f1a3a', 0, 0.31, 0.437); g.add(big(mesh(b, skin(kind))), big(c.done(), 0.02), small(f)); return g; });
/** The seven empty beds: little stones, soft soil, a dent for the seed. The stone at the front carries a sun, a moon or a drop and glows softly when it is your turn. One drawing for the beds, one for the signs. */
export function beds(eyes = 0) {
  const k = new Lump(), m = new Lump(), S = SPOTS; S.forEach(([x, z]) => { k.add(B(0.42, 14, 5).scale(1, 0.2, 1), '#a8683f', x, 0, z); for (let i = 0; i < 7; i++) { const a = (i + 1) / 8 * 6.283; k.add(B(0.155, 9, 6).scale(1.12, 0.5, 0.86).rotateY(a), i % 3 ? '#fff1d6' : '#ffd0a8', x + sin(a) * 0.42, 0.03, z + cos(a) * 0.42); } for (const s of [-1, 1]) k.add(B(0.085, 8, 5).scale(1.35, 0.42, 0.75).rotateZ(s * 0.5), s > 0 ? LEAF : LEAF2, x + s * 0.085, 0.17, z - 0.05); k.add(C(0.2, 0.23, 0.09, 9).scale(1, 1, 0.8), '#fff6e6', x, 0.05, z + 0.46); m.add(D(0.13, 8).rotateX(-PI / 2), '#8a4f35', x, 0.086, z); });
  const g = grp(big(k.done(), 0.011), small(m)), signs = [0, 1, 2].map((w) => { const l = new Lump(); if (w === 0) { l.add(D(0.075, 10), '#ff9d1f'); for (let i = 0; i < 6; i++) l.add(D(0.035, 3).rotateZ(i * 1.047 + 0.52), '#ff9d1f', sin(-i * 1.047) * 0.115, cos(i * 1.047) * 0.115, 0); } if (w === 1) l.add(D(0.105, 12), '#7b4bd1').add(D(0.085, 10), '#fff6e6', 0.05, 0.03, 0.004); if (w === 2) l.add(D(0.08, 10), '#1fa3dd', 0, -0.03).add(D(0.075, 3).rotateZ(PI / 2), '#1fa3dd', 0, 0.055, 0); return l.done().geometry.rotateX(-1.1); });
  const mat = ink('#fff', { key: 'lump', vertexColors: true }), show = S.map(([x, z]) => { const o = new THREE.Mesh(signs[0], mat); o.position.set(x, 0.15, z + 0.49); o.castShadow = false; o.userData.noInk = true; g.add(o); return o; });
  g.userData.turn = (n) => show.forEach((o, i) => { o.geometry = signs[stone(i, n)]; }); g.userData.turn(eyes); g.userData.free = () => { for (const s of signs) s.dispose(); mat.dispose(); g.traverse((o) => { if (o.isMesh && !o.userData.hull) o.geometry.dispose(); }); g.removeFromParent(); }; return g;
}

/** Beats of one growth, in seconds after the thumb. `long` is the very first plant of a player, `short` every other one. */
export const BEAT = {
  long: { dive: 0.07, hit: 0.26, gone: 0.34, hush: 0.52, gulp: 0.82, gulp2: 1.14, leaves: 1.32, bud: 1.7, hold: 2.18, pop: 2.4, over: 2.5, land: 2.62, eyes: 3.15 },
  short: { dive: 0.05, hit: 0.24, gone: 0.32, hush: 0.4, gulp: 0.52, gulp2: 0.66, leaves: 0.8, bud: 1.02, hold: 1.4, pop: 1.5, over: 1.6, land: 1.72, eyes: 2.1 },
};
const M = new THREE.Matrix4(), SH = new THREE.Matrix4();
export class Sprout {
  /** at: [x, z]. what: a name from src/things.js. first: the long timing. */
  constructor(W, [x, z], kind, what, first = false) {
    Object.assign(this, { W, x, z, kind, what, t0: null, popped: false, B: first ? BEAT.long : BEAT.short, wob: -99, low: 0, onPop: null, onBeat: null }); const g = this.g = new THREE.Group(); g.position.set(x, 0, z); this.seed = seed(kind);
    // the arms: two wide leaves, always broader than the bud is high
    this.leaf = [-1, 1].map((q) => kit(`leaf ${q}`, () => big(new Lump().add(B(0.36, 12, 6).scale(1.25, 0.16, 0.72).translate(0.4, 0, 0).rotateY(q < 0 ? PI : 0), q > 0 ? LEAF : LEAF2).add(B(0.26, 10, 5).scale(1.2, 0.17, 0.6).translate(0.24, 0.02, 0.24).rotateY(q < 0 ? PI + 0.35 : 0), q > 0 ? LEAF2 : LEAF).done())));
    // the bud: a pumpkin with a sleepy face, sitting in its collar from the first moment
    this.bud = bud(kind);
    this.mound = kit('mound', () => big(mesh(B(0.38, 16, 8).scale(1, 0.4, 1), SOIL, 0, 0.03, 0))); this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2354', transparent: true, opacity: 0.36, depthWrite: false })); this.shade.position.y = 0.03;
    this.thing = grp(thing(what)); this.thing.matrixAutoUpdate = false; g.add(this.shade, this.seed, ...this.leaf, this.bud, this.mound, this.thing); this.show('');
  }
  show(s) { this.seed.visible = s.includes('s'); this.mound.visible = s.includes('m'); this.bud.visible = s.includes('b'); for (const l of this.leaf) l.visible = s.includes('l'); this.thing.visible = this.shade.visible = s.includes('t'); }
  /** from: where the seed jumps from. */
  plant(t, from) { this.t0 = t; this.from = from || [this.x, this.z + 1.2]; this.popped = false; return this; }
  /** Already grown long ago. */
  grown(t = -99) { this.t0 = t - 9; this.popped = true; this.wob = -99; return this; }
  /** Somebody taps it, sits down on it, or it is new. */
  poke(t) { this.wob = this.tap = t; }
  get ready() { return this.popped; }
  /** Goodbye: it waves, then slips back into the soil. `left` when it is over and may be thrown away. */
  sink(t) { this.end ??= t; }
  get left() { return this.over === true; }
  update(t, calm) {
    if (this.end !== undefined) {
      const e = t - this.end, k = ss(0.55, 1.05, e); if (e > 1.1) { this.over = true; this.g.visible = false; return; } if (e < 0) return; if (!this.popped) { this.popped = true; } this.show('t'); this.shade.scale.setScalar(1 - k);
      if (calm) this.mould(1, 1 - k, 0, 0); else this.mould(1 + 0.25 * k * (1 - k) * 4, (1 - 0.12 * ss(0.4, 0.55, e)) * (1 - k), sin(e * 15) * 0.2 * (1 - ss(0.35, 0.6, e)), -0.25 * k); return;
    }
    if (this.t0 === null) return; const a = t - this.t0, B = this.B, th = this.thing.children[0];
    if (calm) { const e = ss(0.5, 1.3, a); if (a < 0.5) { this.show('s'); this.seed.position.set(0, 0, 0); this.seed.scale.setScalar(1 - a); } else { this.show('t'); this.mould(e, e * (1 - 0.38 * this.low), 0, 0); this.shade.scale.setScalar(e); th.userData.play?.(t, true, t - (this.tap ?? -99)); if (!this.popped) { this.popped = true; this.onPop?.(); } } return; }
    if (a < B.gone) { // looks at you, dives in head first
      const k = ss(B.dive, B.hit, a), q = ss(B.hit, B.gone, a), pre = a < B.dive ? a / B.dive : 1; this.show('sm'); this.mound.scale.set(1, 0.5 + 0.5 * q, 1); this.seed.position.set((this.from[0] - this.x) * (1 - k), 4.2 * k * (1 - k) + 0.5 * k * (1 - q) - 0.6 * q, (this.from[1] - this.z) * (1 - k)); this.seed.rotation.set(-k * 3.0, 0, 0); const s = 1 + 0.2 * sin(k * PI) + 0.1 * pre * (1 - k); this.seed.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)).multiplyScalar(1 - 0.5 * q); return; }
    if (a < B.pop) {
      const g1 = sin(cl((a - B.gulp) / (B.gulp2 - B.gulp) * 1.05) * PI), g2 = sin(cl((a - B.gulp2) / (B.leaves - B.gulp2)) * PI), sm = a < B.hush ? 1 - (a - B.gone) / (B.hush - B.gone) : 0, up = cl((a - B.leaves) / (B.bud - B.leaves)), sw = ss(B.bud, B.hold, a), tr = a > B.hold ? 1 : 0; // mound: dough, silence, gulp, bigger gulp
      const w = g1 * 0.55 + g2 * 1.1 - sm * 0.3; this.mound.scale.set(1 - w * 0.05 + sm * 0.16, 1 + w, 1 - w * 0.05 + sm * 0.16); if (!up) { this.show('m'); return; } this.show('mlb');
      const lf = back(cl(up * 1.7)), sway = sin((a - B.leaves) * 15) * 0.22 * exp(-(a - B.leaves) * 4); this.leaf.forEach((l, i) => { const q = i ? 1 : -1; l.position.set(q * 0.05, 0.1, 0.02); l.scale.setScalar(max(0.01, lf * (1 + 0.32 * sw))); l.rotation.z = q * (1.25 * (1 - cl(up * 1.5)) + 0.38 - 0.24 * sw + sway * q + (tr ? sin(a * 75 + i) * 0.03 : 0)); });
      const b0 = 0.3 + 0.24 * back(up), s = b0 + (1.16 - b0) * sw + 0.05 * sin(a * 19) * sw * (1 - tr), tall = 1 - 0.1 * sw + 0.13 * (1 - up); this.bud.position.set(tr ? sin(a * 75) * 0.025 : 0, 0.05 + 0.17 * up, 0.05); this.bud.scale.set(s, s * tall * (tr ? 0.92 : 1), s); this.bud.rotation.z = sway * 0.8; return;
    }
    if (!this.popped) { this.popped = true; this.wob = this.t0 + B.land; const p = { x: this.x, y: 0.75, z: this.z + 0.3 }, S = this.W.sparks, [c, l] = KINDS[this.kind]; S.emit({ at: { ...p, z: this.z - 0.9 }, n: 1, colors: [l], size: 2.4, speed: 0, life: 0.3, shape: 1, gravity: 0, spread: 0 }); S.emit({ at: p, n: 14, colors: [c, l, LEAF, '#ffc91f'], size: 0.2, speed: 4.6, up: 2.2, life: 1.1, shape: 3, gravity: 5, drag: 1.4 }); S.emit({ at: p, n: 5, colors: [c, l], size: 0.3, speed: 5.5, life: 0.4, shape: 5, gravity: 0, drag: 2 }); this.onPop?.(); }
    this.show('t');
    if (a < B.land) { const k = (a - B.pop) / (B.land - B.pop), s = k < 0.45 ? 0.3 + 1.0 * out(k / 0.45) : 1.3 - 0.2 * (k - 0.45) / 0.55; this.mould(s, s * (1 + 0.1 * k), 0, 0.75 * (1 - k * k)); this.shade.scale.setScalar(0.4 + 0.6 * k); th.userData.play?.(t, false, 99); return; }
    this.shade.scale.setScalar(1); if (this.tap === undefined && a > B.eyes) this.tap = t; const since = t - (this.tap ?? t + 1); th.userData.play?.(t, false, since); const d = t - this.wob, e = d < 1.9 ? exp(-d * 2.5) : 0, s = 1 - 0.36 * cos(d * 17) * e;
    if (!e && this.still && !this.low && !this.hopY) return; this.still = !e && !this.low; this.mould((s < 1 ? 1 + (1 - s) * 0.6 : 1 + (1 - s) * 0.4) * (1 + 0.12 * this.low), s * (1 - 0.42 * this.low), sin(d * 12.5) * 0.2 * e, this.hopY || 0);
  }
  /** Squash, stretch and lean, all in one matrix, so the ink line around it wobbles along. */
  mould(w, h, lean, y) { SH.set(1, lean, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); M.makeScale(w, max(1e-3, h), w).premultiply(SH); M.setPosition(0, y + 0.03, 0); this.thing.matrix.copy(M); this.thing.matrixWorldNeedsUpdate = true; }
  dispose() { this.shade.geometry.dispose(); this.shade.material.dispose(); this.g.removeFromParent(); }
}
/** Have every shape and shader ready before the first seed hops. Returns a promise. */
export function prepare(W, more = []) { const g = new THREE.Group(); for (const k of Object.keys(KINDS)) { const s = new Sprout(W, [0, 0], k, 'jelly-armchair'); s.show('smblt'); g.add(s.g); } g.add(...['disco-lamp', 'trampomelon', 'yawning-moon', 'fish-window'].map(thing), ...more); return W.compile([g]).then(() => { g.clear(); }, () => { g.clear(); }); }
