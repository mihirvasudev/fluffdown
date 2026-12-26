// The weather that comes with a super shot: flames, a wall of water, lightning, a tornado, and what they do to the court. Everything is built once and reused.
import * as THREE from 'three';
import { G, HASH } from './ink.js';
import { drawFace } from './face.js';
import { COLORS } from '../shared/catalog.js';

const C = (c) => new THREE.Color(c), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (k = 1) => (Math.random() - 0.5) * 2 * k;
/** light, bright, main, dark: the inks of each super, by its number in shared/tennis.js. */
export const INKS = [['#ffffff', '#eaff5a', '#ffc91f', '#234a86'], ['#fff6b0', '#ffc21f', '#ff4a1f', '#6a1020'], ['#ffffff', '#8fe9ff', '#1f9be8', '#123f8f'], ['#ffffff', '#ffe93d', '#a855ff', '#2a1260'], ['#ffffff', '#b9ffd8', '#25c39a', '#0f5257'], ['#ffffff', '#ffb3dc', '#ff4f9a', '#7a1a5a'], ['#ffffff', '#ffe14a', '#25b8f0', '#2a2f77']];
const MOODS = {
  1: { sky: '#ff7a2e', sky2: '#ee4a1c', cloud: '#ffc04a', far: '#b02a2a', near: '#4a1020', c: '#8f2a3c', floor: '#ff9a4a', floor2: '#f5803a', shade: '#a04a5a' },
  2: { sky: '#3fa8e0', sky2: '#2486c8', cloud: '#c8f2ff', far: '#1f6fb0', near: '#0f2f66', c: '#1a4fa0', floor: '#5fc8e0', floor2: '#4ab4d4', shade: '#4a78b8' },
  3: { sky: '#2a1a66', sky2: '#1a0f48', cloud: '#4a32a0', far: '#3a2688', near: '#140a34', c: '#3a2f8a', floor: '#7a5fc0', floor2: '#684eae', shade: '#4a3a90' },
  4: { sky: '#8fd0b0', sky2: '#6ab898', cloud: '#e4fff0', far: '#2f7f78', near: '#123c40', c: '#1f6f74', floor: '#b0d890', floor2: '#9ccb7c', shade: '#5f8f90' },
  5: { sky: '#ffa8d8', sky2: '#ff86c6', cloud: '#fff0fa', far: '#c050a0', near: '#5a1a5a', c: '#b04a9a', floor: '#ffd0ea', floor2: '#ffbadf', shade: '#b070a8' },
  6: { sky: '#7a8cf5', sky2: '#6274e8', cloud: '#d8e0ff', far: '#ffb02e', near: '#2a2f77', c: '#3f4fc0', floor: '#ffe27a', floor2: '#ffd552', shade: '#7a78b8' },
  dusk: { sky: '#ff9a5a', sky2: '#f5764a', cloud: '#ffd29a', far: '#b84a6a', near: '#3f1f55', c: '#3a4aa0', floor: '#ffc870', floor2: '#f7b456', shade: '#8f5a90' },
  last: { sky: '#7a2a5a', sky2: '#5c1c4c', cloud: '#c04a6a', far: '#a03060', near: '#2a0f34', c: '#4a2a7a', floor: '#f0a05a', floor2: '#e28c48', shade: '#6a3a78' },
}, KEYS = [['sky', 'uSky'], ['sky2', 'uSky2'], ['cloud', 'uCloud'], ['far', 'uFar'], ['near', 'uNear'], ['c', 'uC'], ['floor', 'uF1'], ['floor2', 'uF2'], ['shade', null]];

const sh = (u, vs, fs, o = {}) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: G.uTime, uInk: G.uInk, c0: { value: C('#fff') }, c1: { value: C('#fff') }, c2: { value: C('#fff') }, c3: { value: C('#fff') }, ...u }, vertexShader: `uniform float uTime;varying vec2 v;varying float w;${HASH}${vs}`, fragmentShader: `uniform float uTime;uniform vec3 uInk,c0,c1,c2,c3;varying vec2 v;varying float w;${HASH}${fs}`, ...o });
const paint = (m, i) => INKS[i].forEach((c, k) => m.uniforms['c' + k].value.set(c)), val = (v) => ({ value: v });

/** Jagged lightning between two points: redrawn like an animator would, a few times a second. */
class Bolt {
  constructor(n = 13) {
    this.n = n; this.t = 0; this.life = 0; this.a = V(); this.b = V(); this.p = new Float32Array(n * 6); const g = new THREE.BufferGeometry(), uv = new Float32Array(n * 4), idx = []; for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); this.g = g;
    this.mat = sh({ k: val(1) }, 'void main(){v=uv;w=0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'uniform float k;void main(){float y=abs(v.y*2.-1.);if(y>k)discard;gl_FragColor=vec4(y>.72*k?uInk:y>.4*k?c1:c0,1.);}', { depthTest: false }); paint(this.mat, 3); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; this.d = V(); this.s = V(); this.q = V();
  }
  strike(a, b, life = 0.4, w = 0.34) { this.a.copy(a); this.b.copy(b); this.life = this.full = life; this.w = w; this.t = 0; this.mesh.visible = true; }
  update(dt, cam) {
    if (!this.mesh.visible) return; if ((this.life -= dt) <= 0) { this.mesh.visible = false; return; } this.mat.uniforms.k.value = Math.min(1, this.life / this.full * 1.8); if ((this.t -= dt) > 0) return; this.t = 0.09; const { a, b, d, s, q, n } = this; d.subVectors(b, a); const len = d.length(); s.subVectors(cam.position, a).cross(d).normalize();
    for (let i = 0; i < n; i++) { const k = i / (n - 1), j = i && i < n - 1 ? R(len * 0.075) + (i % 2 ? 1 : -1) * len * 0.028 : 0, wd = this.w * (1 - k * 0.55); q.copy(a).addScaledVector(d, k).addScaledVector(s, j); this.p.set([q.x + s.x * wd, q.y + s.y * wd + wd * 0.4, q.z + s.z * wd, q.x - s.x * wd, q.y - s.y * wd - wd * 0.4, q.z - s.z * wd], i * 6); } this.g.attributes.position.needsUpdate = true;
  }
}

export class TennisFX {
  constructor(W, parent) {
    this.W = W; this.g = new THREE.Group(); parent.add(this.g); this.el = 0; this.lv = 0; this.crash = 0; this.mood = null; this.mk = 0; this.base = KEYS.map(([k]) => C(W.pal[k])); this.goal = this.base.map((c) => c.clone()); this.few = W.small ? 0.6 : 1; this.warm = 4; this.q = V(); this.look = V();
    // a flame that streams off the back of the ball; the front stays open so the ball is always in plain sight
    this.comet = new THREE.Mesh(new THREE.SphereGeometry(1, 26, 22), sh({ L: val(3) }, 'uniform float L;void main(){vec3 p=position;float b=max(0.,-p.z);w=b;v=vec2(atan(p.y,p.x),p.z);float n=nn(vec2(v.x*1.6+9.,b*5.+uTime*11.));p.xy*=(1.-b*.35)*(1.+n*.5*b);p.z=p.z>0.?p.z*.5:p.z*L*(.7+.6*n);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      'void main(){if(v.y>.12)discard;float t=floor(uTime*16.)/16.,n=nn(vec2(v.x*2.4+5.,w*4.+t*9.));float e=1.08-w*1.02-n*.55;if(e<0.)discard;gl_FragColor=vec4(e<.09?uInk:e<.3?c2:e<.58?c1:c0,1.);}'));
    // the wall of water: a curling cross-section swept across the whole court
    this.wave = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 56, 26), sh({ H: val(0), D: val(1) }, `uniform float H,D;void main(){float s=position.x,k=uv.y,t,y,z;v=vec2(s,k);float lump=nn(vec2(s*5.+3.,uTime*1.6))*.34+nn(vec2(s*13.,uTime*3.))*.12;float h=H*(.74+lump)*(1.-pow(abs(s),7.));
      if(k<.5){t=k*2.;z=.75-2.5*t+2.35*t*t;y=1.-pow(1.-t,1.7);}else{t=k*2.-1.;z=.6-2.6*t;y=pow(cos(t*1.5708),.8);}w=y;gl_Position=projectionMatrix*modelViewMatrix*vec4(s*4.35,y*h,z*D*(.35+h*.42),1.);}`,
      'void main(){float t=floor(uTime*12.)/12.,n=nn(vec2(v.x*9.,v.y*7.-t*3.));float foam=abs(v.y-.5)-.05-.09*nn(vec2(v.x*17.,t*4.));float base=v.y-.05-.05*nn(vec2(v.x*22.,t*5.));float st=fract(v.y*7.-t*2.2+sin(v.x*7.)*.5+n*.6);vec3 c=v.y<.5?(st<.3?c1:c2):mix(c2,c3,.35);if(v.y<.5&&w<.42)c=st<.26?c2:c3;if(foam<.022)c=uInk;if(foam<0.||(base<0.))c=c0;gl_FragColor=vec4(c,1.);}'));
    this.twister = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 30, 18, true).translate(0, 0.5, 0), sh({ H: val(1) }, 'uniform float H;void main(){vec3 p=position;float y=uv.y;v=uv;w=y;float r=.16+pow(y,1.35)*1.25+.1*sin(y*19.-uTime*9.);p.xz*=r;p.x+=sin(y*4.-uTime*7.)*.34*y;p.z+=cos(y*3.4-uTime*6.)*.26*y;p.y*=3.5*H;p.xz*=H;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      'void main(){float t=floor(uTime*20.)/20.,s=fract(v.x*2.+v.y*3.2-t*2.6+nn(v*vec2(9.,7.))*.18);if(s>.46)discard;gl_FragColor=vec4(s<.05||s>.41?uInk:s<.16?c0:s<.3?c1:c2,1.);}'));
    for (const m of [this.comet, this.wave, this.twister]) { m.frustumCulled = false; this.g.add(m); }
    this.auras = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 2.7, 30, 9, true).translate(0, 1.35, 0), sh({ P: val(0) }, 'void main(){v=uv;w=0.;vec3 p=position;float a=uv.x*6.2832,t=uTime*5.;p.xz*=1.-uv.y*.5+(nn(vec2(sin(a)*2.+4.,uv.y*4.-t))-.5)*.55*uv.y+sin(uv.y*9.-uTime*13.+a*2.)*.07;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}', 'uniform float P;void main(){float t=floor(uTime*14.)/14.,n=nn(vec2(v.x*15.,v.y*2.6-t*4.))*.75+nn(vec2(v.x*34.,v.y*5.-t*6.))*.25;float e=P*(.35+n*.95)-v.y;if(e<0.)discard;gl_FragColor=vec4(e<.05?uInk:e<.2?c2:e<.42?c1:c0,1.);}', { side: THREE.BackSide })); m.renderOrder = -1; this.g.add(m); m.p = 0; return m; });
    this.bolts = Array.from({ length: 6 }, () => { const b = new Bolt(); this.g.add(b.mesh); return b; }); this.bi = 0;
    // marks on the court. 0 cracks, 1 scorch, 2 puddle
    this.marks = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), sh({ K: val(0), A: val(9), S: val(0) }, 'void main(){v=uv*2.-1.;w=0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      `uniform float K,A,S;void main(){float r=length(v),a=atan(v.y,v.x)+S,g=min(1.,A*7.);
      if(K<.5){float n=9.,id=floor(a/6.2832*n),f=fract(a/6.2832*n)-.5,j=(nn(vec2(r*9.,id*7.+S))-.5)*.55,wd=(.2*(1.-r)+.02)/max(r*3.2,.2);float len=(.45+.55*hh(vec2(id,S)))*g;float br=abs(f+.22*sign(j)*step(.35,r)*(r-.35)*2.-j)*1.;if(r>.13*g&&(r>len||(abs(f-j)>wd&&(br>wd*.7||r>len*.8))))discard;gl_FragColor=vec4(uInk,1.);}
      else if(K<1.5){float n=15.,j=.5+.4*hh(vec2(floor(a/6.2832*n),S))*abs(fract(a/6.2832*n)-.5)*2.+.14*nn(vec2(a*6.,A*2.));j*=g;float hot=clamp(1.-A/3.5,0.,1.);if(r>j)discard;gl_FragColor=vec4(r>j-.11*hot?c1:r>j-.24*hot?c2:nn(v*7.+S)>.62?c3*.45:uInk,1.);}
      else{float n=nn(v*2.3+S)*.6+nn(v*6.+uTime*.4)*.25;float e=(1.-r*r)*1.25*min(1.,A*3.)-n-max(0.,A-1.2)*.45;if(e<0.)discard;float s=nn(v*vec2(4.,16.)+uTime*.8);gl_FragColor=vec4(e<.035?uInk:e<.1||s>.76?c0:s>.6?c1:c2,1.);}}`, { depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = 0.03 + i * 0.002; m.renderOrder = 1; m.age = 99; m.frustumCulled = false; this.g.add(m); return m; }); this.mi = 0;
    // loose slabs of court
    const n = 18; this.rocks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: W.pal.c }), n); this.rocks.frustumCulled = false; this.rk = Array.from({ length: n }, () => ({ p: V(0, -9, 0), v: V(), r: 0, w: 0, s: 1 })); this.ri = 0; this.o3 = new THREE.Object3D(); this.g.add(this.rocks);
  }
  /** Draw everything once behind the opening curtain, so the first super never stutters. */
  hide() { this.comet.visible = this.wave.visible = this.twister.visible = false; this.auras.forEach((a) => { a.visible = false; }); this.marks.forEach((m) => { m.visible = m.age < 90; }); }
  start(el, lv) { this.el = el; this.lv = lv; this.crash = 0; for (const r of this.rk) if (r.p.y > -1) { r.p.y = -1; r.v.set(0, -1, 0); } /* stones from the last bang would fly right past the lens of the close-up */ for (const m of [this.comet, this.wave, this.twister]) paint(m.material, el); this.setMood(el); }
  stop() { if (this.el === 2 && !this.crash) this.crash = 0.01; this.el = this.el === 2 ? 2 : 0; this.setMood(this.rest || null); }
  setMood(m, rest) { if (rest !== undefined) this.rest = rest; this.mood = m; const p = m ? MOODS[m] : null; KEYS.forEach(([k], i) => this.goal[i].copy(p ? C(p[k]) : this.base[i])); this.mk = 1; }
  bolt(a, b, life, w) { const x = this.bolts[this.bi = (this.bi + 1) % this.bolts.length]; x.strike(a, b, life, w); }
  mark(kind, x, z, size, el = 1) { const m = this.marks[this.mi = (this.mi + 1) % this.marks.length], u = m.material.uniforms; m.position.x = x; m.position.z = z; m.scale.setScalar(size); m.age = 0; m.kind = kind; u.K.value = kind; u.S.value = Math.random() * 6; paint(m.material, el); m.visible = true; }
  quake(x, z, k = 1) { const W = this.W; W.shake = Math.max(W.shake, W.calm ? 0.2 : 0.9 + k * 0.5); for (let i = 0; i < 4 + k * 3; i++) { const r = this.rk[this.ri = (this.ri + 1) % this.rk.length], a = Math.random() * 6.28; r.p.set(x + Math.cos(a) * 0.5, 0.1, z + Math.sin(a) * 0.5); r.v.set(Math.cos(a) * (1.5 + k), 3.5 + Math.random() * 2.5 + k * 0.6, Math.sin(a) * (1.5 + k)); r.w = 6 + Math.random() * 8; r.s = 0.6 + Math.random() * 0.8 + k * 0.12; } }
  /** The moment the ball leaves the racket. */
  release(p, el, lv) { const W = this.W, ink = INKS[el]; W.sparks.emit({ at: p, n: 1, colors: [ink[1]], size: 3 + lv * 0.5, speed: 0, life: 0.4, shape: 1, gravity: 0, spread: 0 }); W.sparks.emit({ at: p, n: Math.round((14 + lv * 4) * this.few), colors: ink.slice(0, 3), size: 0.55, speed: 9 + lv, life: 0.6, shape: el === 3 ? [2, 5] : [5, 0], gravity: el === 2 ? 7 : 1, drag: 2 }); if (el === 3) this.bolt(this.q.set(p.x + 2, 11, p.z - 1), p, 0.45, 0.42); }
  /** The bounce: whatever the element does to the floor. */
  land(p, el, lv) {
    const W = this.W, ink = INKS[el], k = Math.min(5, lv); this.quake(p.x, p.z, k); if (el !== 2) this.mark(0, p.x, p.z, 1.5 + k * 0.45); // no rings here: the only ring near you is the one that tells you when to swing
    if (el === 1) { this.mark(1, p.x, p.z, 1.1 + k * 0.2, 1); W.sparks.emit({ at: p, n: Math.round(26 * this.few), colors: ink.slice(0, 3), size: 0.6, speed: 3, up: 5, life: 0.9, gravity: -1, drag: 2, spread: 0.8 }); }
    if (el === 2) { this.mark(2, 0, p.z + Math.sign(p.z) * 1.2, 4.6, 2); W.sparks.emit({ at: { x: 0, y: 0.5, z: p.z }, n: Math.round(44 * this.few), colors: ['#fff', '#8fe9ff', '#1f9be8'], size: 0.42, speed: 5, up: 6.5, life: 1.1, gravity: 9, drag: 0.6, spread: 7 }); }
    if (el === 3) { for (const x of [0, 1.9, -2.1]) this.bolt(this.q.set(p.x + x * 2 + 1, 12, p.z - 2), this.look.set(p.x + x * 0.4, 0.05, p.z), 0.42 + Math.abs(x) * 0.06, 0.4); this.mark(1, p.x, p.z, 0.9 + k * 0.15, 3); W.sparks.emit({ at: p, n: Math.round(16 * this.few), colors: ink.slice(0, 3), size: 0.6, speed: 7, life: 0.6, shape: 2, gravity: 0, drag: 2 }); }
    if (el === 4) W.sparks.emit({ at: p, n: Math.round(30 * this.few), colors: [...ink.slice(0, 3), '#f6c64f'], size: 0.4, speed: 7, up: 3, life: 0.9, shape: [5, 3], gravity: 1, drag: 1.6, spread: 1 });
    if (el === 5) W.sparks.emit({ at: p, n: Math.round(22 * this.few), colors: ink.slice(0, 3), size: 0.5, speed: 7, life: 0.7, gravity: 4 });
  }
  /** pos, vel: the ball. u: how far along it is (below 0 while it is still being wound up). */
  update(dt, pos, vel, u, live) {
    const { W, el, lv } = this, k = Math.min(5, lv), on = el && live; if (this.warm > 0) { this.warm--; for (const m of [this.comet, this.wave, this.twister, ...this.auras, ...this.marks, ...this.bolts.map((b) => b.mesh)]) { m.visible = true; m.scale.setScalar(1e-4); } if (!this.warm) { this.hide(); this.bolts.forEach((b) => { b.mesh.visible = false; b.mesh.scale.setScalar(1); }); this.auras.forEach((a) => a.scale.setScalar(1)); this.wave.scale.setScalar(1); this.twister.scale.setScalar(1); this.marks.forEach((m) => { m.scale.setScalar(1); m.visible = false; }); } return; }
    this.comet.visible = !!on && el !== 6; if (this.comet.visible) { const s = [0, 0.62, 0.42, 0.5, 0.4, 0.95][el] * (1 + k * 0.1) * (u < 0 ? 0.8 : 1); this.comet.position.copy(pos); this.comet.scale.set(s, s, s); this.look.copy(pos); u < 0 ? (this.look.y -= 1, this.look.z += 0.01) : this.look.add(vel); this.comet.lookAt(this.look); this.comet.material.uniforms.L.value = u < 0 ? 1.2 : 2.4 + k * 0.35; }
    if (on && u >= 0 && u < 1.1) { this.tick = (this.tick || 0) + dt; const gap = W.small ? 0.05 : 0.03, ink = INKS[el]; while (this.tick > gap) { this.tick -= gap; if (el === 1) W.sparks.emit({ at: pos, n: 1, colors: ink.slice(0, 3), size: 0.5 + k * 0.08, speed: 1, up: 1.2, life: 0.6, gravity: -2, spread: 0.4 }); if (el === 2) W.sparks.emit({ at: { x: R(3.8), y: 1.2, z: this.wave.position.z }, n: 1, colors: ['#fff', '#8fe9ff'], size: 0.34, speed: 1.5, up: 3, life: 0.7, gravity: 8 }); if (el === 3) W.sparks.emit({ at: pos, n: 1, colors: ink.slice(0, 3), size: 0.5, speed: 3, life: 0.35, shape: 2, gravity: 0 }); if (el === 4) W.sparks.emit({ at: { x: pos.x, y: 0.3, z: pos.z }, n: 1, colors: ['#fff', '#b9ffd8', '#f6c64f'], size: 0.3, speed: 3, up: 2, life: 0.6, shape: 3, gravity: 0 }); if (el >= 5) W.sparks.emit({ at: pos, n: 1, colors: ink.slice(0, 3), size: 0.35, speed: 1.4, life: 0.6, shape: 0, gravity: 1, spread: 0.8 }); }
      if (el === 3 && (this.zap = (this.zap || 0) - dt) < 0) { this.zap = 0.16; this.bolt(this.q.copy(pos).add(this.look.set(R(1), R(0.8), R(1))), pos, 0.15, 0.1 + k * 0.015); } }
    // the wave chases just behind the ball, then breaks where it bounces
    if (el === 2) { const h = this.wave.material.uniforms.H; if (live && u >= 0 && !this.crash) { this.wave.visible = true; const d = Math.sign(vel.z) || 1; this.wave.scale.z = d; this.wave.position.set(0, 0, pos.z - d * 1.5); h.value += ((2.7 + k * 0.35) - h.value) * (1 - Math.exp(-dt * 11)); if (u > 0.7) this.crash = 0.01; } else if (this.crash) { this.crash += dt; this.wave.position.z += this.wave.scale.z * dt * 4; h.value *= Math.exp(-dt * 7); if (h.value < 0.05) { this.wave.visible = false; if (!live) this.el = 0; } } else { this.wave.visible = false; h.value = 0; } } else { this.wave.visible = false; this.wave.material.uniforms.H.value = 0; }
    { const h = this.twister.material.uniforms.H, want = el === 4 && live && u >= 0 && u < 0.84 ? 1 + k * 0.08 : 0; h.value += (want - h.value) * (1 - Math.exp(-dt * (want ? 9 : 7))); this.twister.visible = h.value > 0.04 && (el === 4 || this.twister.visible); if (want) this.twister.position.set(pos.x, 0, pos.z); }
    for (const b of this.bolts) b.update(dt, W.cam); for (const m of this.marks) if (m.visible) { m.age += dt; m.material.uniforms.A.value = m.age; if (m.age > (m.kind === 2 ? 4 : 26)) { m.visible = false; m.age = 99; } }
    { let any = false; this.rk.forEach((r, i) => { if (r.p.y < -1) return; any = true; r.v.y -= 15 * dt; r.p.addScaledVector(r.v, dt); r.r += r.w * dt; this.o3.position.copy(r.p); this.o3.rotation.set(r.r, r.r * 0.7, 0); this.o3.scale.setScalar(r.s); this.o3.updateMatrix(); this.rocks.setMatrixAt(i, this.o3.matrix); }); this.rocks.visible = any; if (any) this.rocks.instanceMatrix.needsUpdate = true; }
    if (this.mk > 0) { this.mk = Math.max(0, this.mk - dt * 0.6); const e = this.mk ? 1 - Math.exp(-dt * 6) : 1, u2 = W.u; KEYS.forEach(([, un], i) => (un ? u2[un] : G.uShade).value.lerp(this.goal[i], e)); this.rocks.material.color.copy(u2.uC.value); }
  }
  /** A fighter with a full meter burns with it. */
  aura(i, x, z, on, el, s, dt) { const a = this.auras[i]; if (this.warm) return; a.p += ((on ? 1 : 0) - a.p) * (1 - Math.exp(-dt * 6)); a.visible = a.p > 0.05; if (!a.visible) return; a.position.set(x, 0, z); a.scale.setScalar(s); a.material.uniforms.P.value = a.p; if (a.el !== el) paint(a.material, a.el = el); }
  clean() { this.marks.forEach((m) => { m.visible = false; m.age = 99; }); }
  dispose() { this.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.rocks.dispose(); this.g.removeFromParent(); this.W.setPalette('court'); }
}

/** The eyes. A strip of face with the brows down, the way every great shot begins. */
export function eyes(look, el = 0) {
  const f = document.createElement('canvas'); f.width = f.height = 512; const g = f.getContext('2d'); drawFace(g, look, 'smile', 0, 0, 0); const telly = look.species === 6, one = look.eyes === 5, skin = telly ? '#1f2c3a' : COLORS[look.c1], line = telly ? '#d9fff2' : '#1a1220';
  for (const s of [-1, 1]) { const x = 256 + s * (one ? 52 : 68), a = [x - s * (one ? 52 : 62), one ? 196 : 206], b = [x + s * 86, one ? 128 : 146]; g.fillStyle = skin; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b[0], 96); g.lineTo(a[0], 96); g.fill(); g.strokeStyle = line; g.lineCap = 'round'; g.lineWidth = 34; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  if (el) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = INKS[el][1]; g.globalAlpha = 0.9; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256 + s * 196, 100); g.lineTo(256 + s * 256, 100); g.lineTo(256 + s * 256, 330); g.lineTo(256 + s * 226, 330); g.fill(); } }
  const c = document.createElement('canvas'); c.width = 860; c.height = 340; c.getContext('2d').drawImage(f, 26, 122, 460, 182, 0, 0, 860, 340); return c;
}
