import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ink, G } from '../ink.js';
import { mesh, ball } from '../avatar.js';
/** What the three siblings under the town share: one coat of fluff, one paw, one ear, one kind of eye, one ink line, one way to wear a fountain. */
export { mesh, ball, mergeGeometries };
export const RAD = 5.1, CREAM = '#fff0dc', MILK = '#fff8ec', ROSE = '#ffcfc6', PINK = '#ff9aa6', DARK = '#2b1730';
export const { sin, cos, abs, min, max, exp, hypot, sqrt, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), F = (v) => v.toFixed(3);
export const cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, rnd = (s) => { const x = sin(s * 91.7 + 1.3) * 43758.5453; return x - Math.floor(x); };
const EASE = { io: (k) => k * k * (3 - 2 * k), out: (k) => 1 - (1 - k) ** 3, in: (k) => k * k * k, back: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, lin: (k) => k };
/** A track is [second, value, easing towards it]. The same second always gives the same picture. */
export const at = (l, t, soft) => { let a = l[0]; if (t <= a[0]) return a[1]; for (const b of l) { if (t < b[0]) return a[1] + (b[1] - a[1]) * EASE[soft ? 'io' : b[2] || 'io']((t - a[0]) / (b[0] - a[0])); a = b; } return a[1]; };

// ---- round things that melt into each other, one skin, no seams ----
const sd = (p, [c, r]) => { const x = (p.x - c[0]) / r[0], y = (p.y - c[1]) / r[1], z = (p.z - c[2]) / r[2], a = hypot(x, y, z), b = hypot(x / r[0], y / r[1], z / r[2]); return b ? a * (a - 1) / b : -min(r[0], r[1], r[2]); };
export const melt = (l, k) => (p) => { let d = 9; for (const q of l) { const e = sd(p, q), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
const Q = V();
export const slope = (f, p, n = V()) => { const e = 0.01, g = (a) => { Q.copy(p); Q[a] += e; const u = f(Q); Q[a] -= 2 * e; return u - f(Q); }; return n.set(g('x'), g('y'), g('z')).normalize(); };
export const hitFrom = (f, o, d, far = 5) => { let t = far; const p = V(); for (let i = 0; i < 70; i++) { const v = f(p.copy(o).addScaledVector(d, t)); if (v < 0.003) break; t -= v * 0.85; } return p.copy(o).addScaledVector(d, max(0, t)); };
export function skin(f, mid, a, b) { const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position, n = g.attributes.normal, o = V(...mid), d = V(), m = V(); for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const h = hitFrom(f, o, d); slope(f, h, m); p.setXYZ(i, h.x, h.y, h.z); n.setXYZ(i, m.x, m.y, m.z); } g.deleteAttribute('uv'); return g; }

// ---- the coat ----
const K1 = new THREE.Color(), K2 = new THREE.Color(), HI = new THREE.Color(CREAM), LO = new THREE.Color(ROSE), C1 = V(), C2 = V(), C3 = V(), C4 = V(), C5 = V();
/** Bodies and curls in one drawing. A curl is shaded like the body it grows on, so the coat stays one soft thing, and only its edge is ragged. */
export class Fur {
  /** tone(y): 0 pink to 1 cream, for a height. */
  constructor(tone = () => 1) { Object.assign(this, { pos: [], nor: [], out: [], col: [], sway: [], root: [], idx: [], v: 0, tone }); }
  body(g, color) { const p = g.attributes.position, n = g.attributes.normal, c = color && new THREE.Color(color); for (let i = 0; i < p.count; i++) { const k = c || K1.copy(LO).lerp(HI, this.tone(p.getY(i))); this.pos.push(p.getX(i), p.getY(i), p.getZ(i)); this.nor.push(n.getX(i), n.getY(i), n.getZ(i)); this.out.push(n.getX(i), n.getY(i), n.getZ(i)); this.col.push(k.r, k.g, k.b); this.sway.push(0, 0, 1); this.root.push(p.getX(i), p.getY(i), p.getZ(i)); } for (const i of g.index.array) this.idx.push(i + this.v); this.v += p.count; g.dispose(); return this; }
  /** c: root. d, e: which way it starts and ends. s: across. n: how the body is turned here. inner: how deep its ink line lies, 0 round this curl, 1 round the whole coat. */
  curl(c, d, e, s, n, len, w, { K = 5, M = 4, flat = 0.6, pale = 0.25, inner = 1 } = {}) {
    const p = C1.copy(c), v0 = this.v, ph = c.x * 1.7 + c.y * 3 + c.z, t = this.tone(c.y); K1.copy(LO).lerp(HI, t);
    for (let i = 0; i <= K; i++) {
      const u = i / K; C2.copy(d).lerp(e, u ** 1.3).normalize(); if (i) p.addScaledVector(C2, len / K); C3.copy(s).addScaledVector(C2, -s.dot(C2)).normalize(); C4.crossVectors(C3, C2); const r = i === K ? 0.012 : w * (1 - u ** 2.3) * (0.82 + 0.4 * sin(PI * min(1, u * 1.1))); K2.copy(K1).lerp(HI, u * pale);
      for (let j = 0; j < M; j++) { const q = j / M * 2 * PI, x = cos(q), y = sin(q); this.pos.push(p.x + C3.x * x * r + C4.x * y * r * flat, p.y + C3.y * x * r + C4.y * y * r * flat, p.z + C3.z * x * r + C4.z * y * r * flat); C5.copy(C3).multiplyScalar(x * flat).addScaledVector(C4, y).normalize(); if (i === K) C5.lerp(C2, 0.7).normalize(); this.out.push(C5.x, C5.y, C5.z); this.nor.push(n.x, n.y, n.z); this.col.push(K2.r, K2.g, K2.b); this.sway.push(u * u, ph, inner); this.root.push(c.x, c.y, c.z); this.v++; }
    }
    for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) { const a = v0 + i * M + j, b = v0 + i * M + (j + 1) % M; this.idx.push(a, a + M, b, b, a + M, b + M); }
  }
  /** Three curls that belong together: a big one with a small one on each side. n: out of the body. flow: the way the coat is combed. */
  tuft(c, n, flow, len, w, seed = 0, o = {}) {
    const a = V().crossVectors(n, flow).normalize(), up = o.up ?? 0.75, d = V().copy(n).multiplyScalar(up).add(flow).normalize(), hook = (rnd(seed) - 0.5) * 1.1, c0 = c.clone().addScaledVector(n, -(o.sink ?? 0.14));
    for (const [k, l, q] of [[-1, 0.66 + 0.16 * rnd(seed + 1), 0.72], [1, 0.62 + 0.2 * rnd(seed + 2), 0.7], [0, 1, 1]]) { const r = c0.clone().addScaledVector(a, k * w * 0.85), e = V().copy(flow).addScaledVector(n, 0.3 * up).addScaledVector(a, k * 0.5 + hook).normalize(); this.curl(r, d.clone().addScaledVector(a, k * 0.25).normalize(), e, a, n, len * l, w * q, o); }
    return this;
  }
  done() { const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['out_', this.out, 3], ['color', this.col, 3], ['sway', this.sway, 3], ['root', this.root, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(this.idx); return g; }
}
const BLOW = 'float bw=sway.x;transformed+=(vec3(sin(uTime*1.7+sway.y),.6*sin(uTime*2.1+sway.y*1.7),.4*cos(uTime*1.3+sway.y))*uBlow.x+vec3(0.,uBlow.y,0.))*bw;', ATT = 'attribute vec3 sway;attribute vec3 out_,root;\n';
/** The line runs round the whole coat and not round every curl: it lies `push` metres behind it, so curls that touch cover it. */
const line = (u, w, push, bend, decl) => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uTime: G.uTime, uInk: G.uInk, ...u }, vertexShader: `uniform float uTime;uniform vec2 uBlow;${decl}${ATT}void main(){vec3 transformed=position;${bend}${BLOW}vec4 m=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize(normalMatrix*out_);float b=floor(uTime*8.),v=.85+.3*sin(position.x*7.+position.y*9.+b*1.7)*sin(position.z*8.+b*2.3);m.xyz+=n*${F(w)}*v*(1.-.45*bw)*clamp(-m.z*.13,.55,2.4);gl_Position=projectionMatrix*m;vec4 q=projectionMatrix*vec4(m.xyz*(1.+sway.z*${F(push)}/length(m.xyz)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`, fragmentShader: 'uniform vec3 uInk;void main(){gl_FragColor=vec4(uInk,1.);}' });
/** A coat, ready to be put into the world. u needs uBlow. bend: extra GLSL that moves `transformed`. */
export function coat(g, u, { key, paint = '', w = 0.034, push = 0.3, decl = '', vdecl = '', bend = '' }) {
  const m = mesh(g, ink('#fff', { key: `coat-${key}`, vertexColors: true, noRim: true, uniforms: u, decl: `uniform vec2 uBlow;${decl}`, vdecl: 'attribute vec3 sway;attribute vec3 root;\n' + vdecl, vert: bend + BLOW, paint })), h = new THREE.Mesh(g, line(u, w, push, bend, decl + vdecl)); h.userData.hull = true; h.frustumCulled = m.frustumCulled = m.castShadow = m.receiveShadow = false; m.add(h); return m;
}

/** THE paw: toes up, palm and pink beans to the front, a stubby arm with a fluffy cuff. */
export function pawShape() {
  const f = new Fur(), P = melt([[[0, 0, 0], [0.62, 0.56, 0.42]], [[-0.4, 0.5, 0.05], [0.27, 0.3, 0.29]], [[0, 0.63, 0.05], [0.28, 0.32, 0.3]], [[0.4, 0.5, 0.05], [0.27, 0.3, 0.29]], [[0, -0.85, -0.04], [0.44, 0.8, 0.38]]], 0.16);
  f.body(skin(P, [0, 0, 0], 22, 16)); const pad = (x, y, r, sx, sy) => { const g = ball(r, 10, 7).scale(sx, sy, 0.35), p = hitFrom(P, V(x, y, 0), V(0, 0, 1), 2); f.body(g.translate(p.x, p.y, p.z - 0.015), PINK); }; pad(0, -0.08, 0.25, 1.15, 0.9); pad(-0.41, 0.53, 0.11, 1, 1.15); pad(0, 0.68, 0.115, 1, 1.15); pad(0.41, 0.53, 0.11, 1, 1.15);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + 0.2, d = V(sin(a), 0, cos(a)); f.tuft(hitFrom(P, V(0, -0.62, 0), d, 2), d, V(0, -1, 0), 0.42, 0.17, i, { K: 4, up: 0.5, sink: 0.06 }); }
  return f.done();
}
/** THE ear: round and thick, pink inside, a wisp of fluff in the corner. It stands on 0, 0, 0. */
export function earShape() {
  const f = new Fur(); f.body(ball(0.62, 18, 12).scale(1, 1.02, 0.42).translate(0, 0.5, 0)); f.body(ball(0.42, 14, 9).scale(1, 1.05, 0.3).translate(0, 0.47, 0.17), '#ffb3b8');
  for (const s of [-1, 1]) f.tuft(V(s * 0.36, 0.12, 0.16), V(s * 0.3, 0, 1).normalize(), V(-s * 0.35, 1, 0).normalize(), 0.42, 0.13, s + 4, { K: 4, up: 0.2, sink: 0.02 }); return f.done();
}
/** The eyes of the family: a dark shiny button, and a thick soft curve when it is shut. */
export const button = () => ink(DARK, { key: 'sib-button', noRim: true, paint: 'vec2 e=vRest.xy;if(vRest.z>0.&&(length(e-vec2(-.12,.17))<.13||length(e-vec2(.12,-.15))<.055))base=vec3(1.,.98,.95);else if(length(e-vec2(0.,-.62))<.4)base=vec3(.4,.2,.36);flatten_=1.;' }), black = () => ink(DARK, { key: 'sib-dark', noRim: true, paint: 'flatten_=1.;' });
export const buttonShape = () => ball(0.44, 20, 14).scale(0.88, 1.06, 0.38);
export const curveShape = () => { const g = mergeGeometries([new THREE.TorusGeometry(0.33, 0.075, 8, 18, PI), ...[-1, 1].map((s) => ball(0.075, 8, 6).translate(s * 0.33, 0, 0))]); g.translate(0, -0.12, 0); return g; };
/** A ball of fluff with rays, for whoever floats down after the sneeze. */
export function puffShape() { const f = new Fur((y) => step(-0.35, 0.15, y)); f.body(ball(0.3, 12, 8).scale(1, 0.75, 1)); const n = V(); for (let i = 0; i < 17; i++) { const y = 0.95 - i / 16 * 1.25, a = i * 2.4, r = sqrt(max(0, 1 - y * y)); n.set(sin(a) * r, y, cos(a) * r).normalize(); const t = V(sin(a + 0.7), 0.25, cos(a + 0.7)).normalize(); f.tuft(n.clone().multiplyScalar(0.26), n.clone(), t.multiplyScalar(0.35).add(n).normalize(), 0.46, 0.13, i, { K: 4, up: 1, sink: 0.05 }); } return f.done(); }

/** Everything the town needs from whoever is awake. The siblings fill in look(a, t, calm, me), rest(t, calm), and their numbers. */
export class Sib {
  /** o.fountain: it belongs to the town. A sibling only borrows it as a hat, and only from waking to the end. */
  constructor(W, { fountain = null } = {}, beats) {
    Object.assign(this, { W, fountain, beats, g: new THREE.Group(), t0: null, now: 0, puff: 0, stir: 0, twitch: 0, missing: 1, tap: null, boops: 0, low: 0, said: new Set(), onSneeze: null, onSniff: null, onBeat: null }); this.star = fountain?.children.filter((m) => m.isMesh).at(-1); this.u = { uBlow: { value: new THREE.Vector2() } }; this.cast = new THREE.Raycaster();
  }
  get awake() { return this.t0 !== null; }
  /** Seconds since it woke, or -1. */
  get clock() { return this.t0 === null ? -1 : this.now - this.t0; }
  /** Somebody planted: it stirs, more with every bed that is full (n of 7). */
  nudge(n) { this.stir = n / 7; this.twitch = 1; this.tell('stir'); }
  /** ago: seconds of the show that are already over. Too late for the sneeze? Then it stays asleep for this page. */
  wake(ago = 0) { if (this.t0 !== null || ago >= this.beats.sneeze) return false; this.t0 = this.now - ago; this.said.clear(); for (const [k, s] of this.beats.list) if (s < ago - 0.2) this.said.add(k); this.tap = null; this.boops = 0; this.shadow(false); this.onWake?.(); return true; }
  /** The town's shadows are drawn once. A fountain that leaves takes its shadow along, and brings it back. */
  shadow(on) { this.fountain?.traverse((m) => { if (m.isMesh && !m.userData.hull && m !== this.star) m.castShadow = on; }); this.W.r.shadowMap.needsUpdate = true; }
  /** The one way to touch it. ray: from a thumb (town.ray), or null for a key; x, z: where the ray meets the ground, or where you stand. Returns true if it was meant for it. */
  poke(ray, x, z) {
    const c = this.clock, up = this.awake; if (up && (c < this.beats.open || c > this.beats.aah)) return !!(ray && this.over(ray)); let h = null;
    if (!up) { if (ray ? !this.tickles(x, z, ray) : false) return false; } else if (ray && !(h = this.over(ray))) return false; if (this.tap && this.now - this.tap.t < 0.2) return true;
    this.tap = { t: this.now, x, z, big: up, nose: !up || !h || !!h.nose, px: h?.px ?? 0, py: h?.py ?? 0 }; this.boops++; const p = this.spot(h); this.fx(up ? 'boop' : 'giggle', p); this.tell(up ? 'boop' : 'giggle', p); return true;
  }
  /** Which of its solid parts is under the ray? */
  over(ray) { this.cast.ray.copy(ray); const l = this.cast.intersectObjects(this.solid, false)[0]; if (!l) return null; const n = l.object === this.nose; if (n) this.nose.worldToLocal(l.q = l.point.clone()); return { at: l.point, nose: n, px: n ? l.q.x : 0, py: n ? l.q.y : 0 }; }
  spot(h) { return h?.at || this.nose.getWorldPosition(V()); }
  /** Writes where somebody at x, z is standing while it is up: o.x, o.y (higher), o.z. True if that is somewhere else. */
  push(x, z, o) { o.x = x; o.y = 0; o.z = z; return false; }
  /** Where the fountain's drops come from: true, and o is filled, while it is a hat. */
  spout(o) { if (!this.awake || !this.fountain) return false; const p = this.fountain.position; o.x = p.x; o.z = p.z; o.y = p.y + 1.9 * this.fountain.scale.y; return true; }
  /** The fountain as a hat. k: 0 in its place, 1 worn. s: size, sy: height, both when worn. */
  hat(k, x, y, z, rx, rz, s, sy = s, jig = 0) { const f = this.fountain; if (!f) return; f.position.set(x * k, y, z * k); f.rotation.set(rx * k, 0, rz * k + jig); const a = mix(1, s, k), b = mix(1, sy, k); f.scale.set(a, b, a); if (this.star) { this.star.scale.set(1, a / b, 1); this.star.position.y = 3.2 + 0.5 * (a / b - 1); } }
  home() { const f = this.fountain; if (!f) return; f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); f.scale.set(1, 1, 1); if (this.star) { this.star.position.y = 3.2; this.star.scale.set(1, 1, 1); } }
  tell(name, p) { this.onBeat?.(name, p); }
  /** Little clouds, stars and confetti. Nothing of it in calm mode. */
  fx(name, p) {
    const W = this.W, e = (at, n, o) => W.sparks.emit({ at, n, colors: [MILK, '#ffd9d0', '#ffb3c6'], size: 0.3, speed: 2.4, up: 2, life: 0.9, shape: 1, gravity: 2.5, drag: 2, ...o }); if (W.calm) return;
    if (name === 'giggle') e({ x: p.x, y: p.y + 0.3, z: p.z }, 6, { size: 0.26, speed: 1.5, up: 2.2 }); if (name === 'boop') { e(p, 1, { colors: ['#ffffff'], size: 1.3, speed: 0, up: 0, life: 0.28, shape: 4, gravity: 0 }); e(p, 9, { speed: 3.6 }); }
    if (name === 'wink') e(p, 1, { colors: ['#ffc91f'], size: 0.9, speed: 0, up: 0, life: 0.45, gravity: 0 }); if (name === 'pop') e(p, 4, { colors: ['#dff4ff', '#ffffff'], size: 0.14, speed: 1.6, up: 0.6, life: 0.4, shape: 0 });
    if (name === 'big') { for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; e({ x: sin(a) * 3.6, y: 0.6, z: cos(a) * 3.6 }, 2, { size: 0.42 }); } W.shake = 0.7; }
    if (name === 'sneeze') { W.shake = 1.6; e(p, 30, { colors: [MILK, '#ffd9d0', '#ffe9d2'], size: 0.5, speed: 7, up: 5, life: 2, gravity: 2.4, drag: 1.5, spread: 5 }); e(p, 40, { colors: ['#f58ab5', '#d8ee4a', '#8a5bd6', '#ff8a1f', '#fff6e6'], size: 0.2, speed: 8, up: 5, life: 2.6, shape: 3, gravity: 3, drag: 1.4, spread: 5 }); }
  }
  /** Once a frame. me: whom it turns to. */
  update(t, calm, me) {
    const dt = cl(t - this.now, 0, 0.1); this.dt = dt; this.now = t; this.twitch = max(0, this.twitch - dt * 1.4); if (this.tap && t - this.tap.t > 1.4) this.tap = null; if (this.t0 === null) { this.puff = this.low = 0; this.rest(t, calm); return; }
    const a = t - this.t0, B = this.beats; this.low = cl((a - B.open) * 4) * (a < B.sneeze ? 1 : 0); if (a >= B.secs) { this.t0 = null; this.stir = 0; this.tap = null; this.puff = this.low = 0; this.home(); this.shadow(true); this.rest(t, calm); this.tell('home'); return; }
    this.look(a, t, calm, me); for (const [k, s] of B.list) if (a >= s && !this.said.has(k)) { this.said.add(k); const p = k === 'big' ? null : k === 'wink' && this.winkAt ? this.winkAt() : this.spot(null); this.fx(k, p); this.tell(k, p); if (k === 'sneeze') this.onSneeze?.(); if (k[0] === '#') this.onSniff?.(+k[1]); }
  }
  /** How far you stand behind it, 0 to 1: then it tips its face up to you. */
  back(me) { return me ? step(-1.2, -4, me.z) : 0; }
  dispose() { const up = this.awake; this.t0 = null; if (up || this.moved) this.home(); if (up) this.shadow(true); const s = new Set(); this.g.traverse((m) => { if (m.isMesh) { s.add(m.geometry); if (m.userData.hull ? m.material.uniforms.uBlow : true) s.add(m.material); } }); for (const x of s) x.dispose(); this.g.removeFromParent(); }
}
export const soft = (m) => { m.traverse((o) => { o.castShadow = o.receiveShadow = o.frustumCulled = false; }); return m; };
