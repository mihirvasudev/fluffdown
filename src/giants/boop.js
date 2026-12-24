import * as THREE from 'three';
import { ink, outline } from '../ink.js';
import { Sib, Fur, coat, soft, at, melt, slope, hitFrom, skin, pawShape, earShape, mesh, ball, mergeGeometries, V, F, cl, mix, step, rnd, sin, cos, abs, max, min, exp, hypot, PI, RAD } from './fluff.js';
/** BOOP, the nosy one. The round paving lies on him like a blanket. Asleep only his snout looks out in front of the fountain, with whiskers and a ruff of fluff: it breathes and blows a bubble. The bare nose is never seen alone, neither coming nor going: a pink lump in a hole is not cute.
 *  Awake, the paving stretches open like the neck of a jumper and a gigantic muzzle comes through. His fringe is always over his eyes: he knows you by your smell. The fountain lands on his head, a little to one side. */
export const HOLE = 2.95, TIP = [0, 3.3], MID = [0, 0.35], KEEP = 4.3;
/** When he sniffs the grown thing in bed i. */
export const sniffAt = (i) => 2.95 + i * 0.23;
/** tip: the small nose. rise: the big one. hole: opening in the paving, move: where its middle is (0 the tip, 1 the square). gx: along the seven things. you: turns to the player. miss: the puzzled sniff at the far left, at nobody: a clue (design/world.md); missing = 0 leaves it out.
 *  pitch: nose up is minus. sq: height of the whole head. open, smile: the mouth. hat, hop: the fountain. */
export const WAKE = {
  secs: 14, big: 1.6, you: 4.7, wink: 5.5, glance: [7.8, 8.8], aah: 9, sneeze: 11,
  tip: [[0.19, 0], [0.38, 1, 'back'], [1.31, 1], [1.43, -0.5, 'in']],
  hole: [[0.19, 0.1], [0.38, 0.16, 'back'], [1.31, 0.16], [1.45, 0.07], [1.6, 0.07], [1.98, 1.05, 'out'], [2.19, 1], [12.5, 1], [12.98, 0.14]],
  move: [[1.58, 0], [1.94, 1, 'out'], [12.5, 1], [12.95, 0]],
  rise: [[1.6, 0], [2.04, 1, 'back'], [11.95, 1], [12.62, 0, 'in']],
  hat: [[1.6, 0], [2.3, 1], [12.35, 1], [13.1, 0]],
  hop: [[1.6, 0], [1.98, 1, 'out'], [2.4, 0, 'in'], [11, 0], [11.3, 0.7, 'out'], [11.68, 0, 'in'], [12.35, 0], [12.72, 0.8, 'out'], [13.1, 0, 'in'], [13.22, 0.08, 'out'], [13.34, 0, 'in']],
  sq: [[1.6, 1.35], [1.94, 1.14], [2.09, 0.86], [2.26, 1.05], [2.45, 0.96], [2.6, 1], [5.47, 1], [5.58, 0.84, 'out'], [5.78, 1.1, 'out'], [5.97, 0.97], [6.16, 1], [9, 1], [9.32, 1.04, 'out'], [9.53, 1], [9.91, 1.07, 'out'], [10.09, 1.03], [10.61, 1.1, 'out'], [10.75, 1.1], [10.86, 0.9, 'out'], [10.96, 0.88], [11.04, 0.8, 'out'], [11.27, 1.08], [11.49, 0.95], [11.76, 1]],
  gx: [[2.7, 0], [2.93, -1, 'out'], [3.07, -1], [3.16, -0.667, 'out'], [3.3, -0.667], [3.39, -0.333, 'out'], [3.53, -0.333], [3.62, 0, 'out'], [3.76, 0], [3.85, 0.333, 'out'], [3.99, 0.333], [4.08, 0.667, 'out'], [4.22, 0.667], [4.31, 1, 'out'], [4.5, 1], [4.7, 0]],
  thing: [[2.7, 0], [2.93, 1], [4.46, 1], [4.7, 0]],
  you_: [[4.5, 0], [4.74, 1, 'back'], [7.66, 1], [7.8, 0]],
  miss: [[7.77, 0], [7.94, 1, 'out'], [8.66, 1], [8.87, 0]],
  sniff: [[2.32, 0], [2.45, 0.7], [2.62, 0.2], [2.89, 1], [4.5, 1], [4.6, 0], [4.74, 1.25], [5.37, 1.25], [5.46, 0], [7.94, 0], [8.03, 1.1], [8.66, 1.1], [8.75, 0]],
  pitch: [[1.6, -0.5], [2.02, -0.12], [2.7, 0], [2.89, 0.14], [4.46, 0.14], [4.65, -0.1], [4.78, 0.12, 'out'], [5.37, 0.12], [5.55, -0.06], [9, 0], [9.32, -0.08, 'out'], [9.53, 0], [9.91, -0.13, 'out'], [10.09, -0.05], [10.61, -0.2, 'out'], [10.75, -0.2], [10.86, -0.1], [10.96, -0.12], [11.04, -0.04, 'out'], [11.4, -0.04], [11.76, 0], [12.2, 0.72, 'out'], [12.75, 0.8]], // home he goes nose first: ears, mop and paws are the last one sees
  open: [[5.47, 0], [5.64, 0.8, 'back'], [6.82, 0.72], [7.1, 0.3], [7.66, 0.3], [7.8, 0], [9, 0], [9.28, 0.6, 'out'], [9.53, 0.3], [9.91, 0.85, 'out'], [10.09, 0.5], [10.61, 1.1, 'out'], [10.75, 1.1], [10.84, 0, 'in'], [10.98, 0], [11.04, 1.1, 'out'], [11.27, 0]],
  smile: [[2.02, 0.15], [5.42, 0.2], [5.59, 1, 'back'], [7.66, 0.9], [7.85, -0.2], [8.8, -0.2], [9, 0], [10.75, 0], [10.84, -0.9], [10.99, -0.9], [11.04, 0.3], [11.22, 0.3], [11.49, 1], [12.93, 0.8]],
  blep: [[7.01, 0], [7.17, 1, 'back'], [7.59, 1], [7.66, 0, 'in']],
  pawL: [[2.18, 0], [2.36, 1, 'back'], [12.42, 1], [12.66, 0, 'in']], pawR: [[2.34, 0], [2.53, 1, 'back'], [12.52, 1], [12.76, 0, 'in']],
  wave: [[5.55, 0], [5.74, 1, 'back'], [7.01, 1], [7.21, 0, 'in']],
};
export const BEATS = { secs: 14, sneeze: 11, open: 2.3, aah: 9, list: [['pop', 0.02], ['big', 1.65], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [`#${i}`, sniffAt(i)]), ['you', 4.7], ['wink', 5.5], ['aah', 9], ['sneeze', 11]], acts: [[0.4, ''], [1.7, 'peer'], [2.7, 'love'], [4.5, 'peer'], [5.45, 'me'], [7.9, 'wave'], [9, 'glance'], [11, 'nose'], [13.2, 'cheer'], [13.8, 'wave']], hops: [[1.7, 0.6], [5.65, 0.5], [6.07, 0.45], [6.5, 0.45]] };

const HEAD = melt([[[0, 0.5, -0.3], [2.72, 1.72, 2.4]], [[-1.05, 0.84, 1.42], [1.4, 0.95, 1.2]], [[1.05, 0.84, 1.42], [1.4, 0.95, 1.2]], [[0, 0.05, 1.56], [0.94, 0.7, 0.94]]], 0.45), NOSE = melt([[[-0.46, 0.18, 0], [0.7, 0.58, 0.62]], [[0.46, 0.18, 0], [0.7, 0.58, 0.62]], [[0, -0.36, 0.04], [0.52, 0.5, 0.52]]], 0.42);
const front = (x, y) => hitFrom(HEAD, V(x, y, 0), V(0, 0, 1)), O = V(0, 0.5, 0);
/** The mouth, painted: a sleepy w that opens into a big soft laugh. uMo: open, smile, blush, puffed cheeks. */
const FACE = `vec2 p=vRest.xy/.93+vec2(0.,.02);float ax=abs(p.x);if(vRest.z>.4&&uMo.z>0.){
  float bl=length((vec2(ax,p.y)-vec2(1.98,1.0+.12*uMo.y))*vec2(1.,1.35));if(bl<.52)base=mix(base,vec3(1.,.36,.4),bl<.36?.8:.45);
  for(int i=0;i<3;i++){float f=float(i);if(length(vec2(ax,p.y)-vec2(1.0+.3*f,1.16-.2*abs(f-1.)+.06*f))<.05)base=vec3(.93,.6,.57);}
  float W=.94+.16*uMo.y,u=min(ax/W,1.),top=.94-.34*sin(3.1416*pow(u,.8))*(1.-.25*uMo.y)+.24*uMo.y*u*u,wd=.62+.14*uMo.x,lo=top-uMo.x*1.*sqrt(max(0.,1.-ax*ax/(wd*wd)));
  if(uMo.x>.02&&ax<wd+.06){float d=max(p.y-top,lo-p.y);float e=length(vec2(ax/(wd+.07),(p.y-top)/(uMo.x+.07)));if(p.y<top&&e<1.){base=uInk;flatten_=1.;}if(ax<wd&&d<0.){base=vec3(.42,.03,.1);if(length((p-vec2(0.,lo+.02))*vec2(1.,1.25))<.46)base=ax<.02?vec3(.8,.2,.3):vec3(1.,.36,.42);}}
  if(ax<W&&abs(p.y-top)<.058*(1.-.45*u*u))base=uInk;if(length(vec2(ax-W,p.y-(.94+.24*uMo.y)))<.068)base=uInk;if(ax<.045&&p.y>.92&&p.y<1.5)base=uInk;}`;
/** Where the edge of the paving is, seen from the middle of the hole. */
const edge = (cx, cz, dx, dz) => { const b = cx * dx + cz * dz; return -b + Math.sqrt(max(0, b * b - (cx * cx + cz * cz - RAD * RAD))); };
const NS = 1.12, LIP = 0.48, bump = (s) => sin(PI * (0.1 + 0.9 * s) ** 0.62);

function muzzle() {
  const f = new Fur((y) => step(-0.35, 0.85, y)); f.body(skin(HEAD, [0, 0.5, 0], 44, 28));
  const put = (x, y, z, flow, len, w, h, o) => { const c = hitFrom(HEAD, O, V(x, y - 0.5, z).normalize()); f.tuft(c, slope(HEAD, c), flow, len, w, h, o); };
  // cheeks and back, combed outwards and down
  for (const [y, N, len, from] of [[1.75, 11, 0.6, 1.25], [1.15, 13, 0.78, 1.15], [0.5, 13, 0.8, 1.05], [-0.05, 13, 0.7, 0.95]]) for (let i = 0; i < N; i++) { const a = mix(from, 2 * PI - from, i / (N - 1)), h = i * 2.7 + y * 5, s = sin(a), c = cos(a); put(s * 2.6, y + (rnd(h) - 0.5) * 0.2, c * 2.4 - 0.3, V(Math.sign(s) * 0.55 * abs(c) + s * 0.4, y > 1.4 ? -0.3 : -0.75, c * 0.35 - 0.25).normalize(), len * (0.85 + 0.35 * rnd(h + 2)), 0.27, h, { up: 0.9 }); }
  return f.done();
}
/** A mop over the eyes. Nobody has ever seen them, not even Snug and Peep. */
function mop() {
  const f = new Fur(); f.tone = () => 0.3; const put = (x, y, z, flow, len, w, h, o) => { const c = hitFrom(HEAD, O, V(x, y - 0.5, z).normalize()); f.tuft(c, slope(HEAD, c), flow, len, w, h, { K: 7, M: 5, up: 1, sink: 0, pale: 0.9, ...o }); };
  for (const s of [-1, 1]) for (const [x, y, z, dx, len, w] of [[0.35, 2.15, 0.7, 0.9, 1.05, 0.27], [0.85, 2.05, 0.85, 0.5, 1.35, 0.31], [1.35, 1.95, 0.85, 0.22, 1.4, 0.31], [1.8, 1.7, 0.7, 0.2, 1.15, 0.28]]) put(s * x, y, z, V(s * dx, -0.62, 0.72).normalize(), len * (0.95 + 0.12 * rnd(x + s)), w, x * 7 + s * 3);
  for (const [x, dx, n] of [[-0.45, -0.7, 0.55], [0, 0.25, 0.7], [0.42, 0.8, 0.5]]) put(x, 2.3, -0.1, V(dx, 0.35, 0.55).normalize(), n, 0.22, x * 5 + 2, { up: 1.2 });
  return f.done();
}

/** The fluff round the sleeping snout, in the measure of the nose: two soft cheeks and a ruff that lies outwards. */
function snout() {
  const f = new Fur(); f.tone = () => 1; for (const s of [-1, 1]) f.body(ball(0.62, 16, 10).scale(1, 0.86, 0.6).translate(s * 0.46, -0.42, -0.12)); f.body(ball(0.95, 18, 10).scale(1.12, 0.95, 0.5).translate(0, 0, -0.42)); f.tone = () => 0.75;
  for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI, d = V(sin(a), cos(a), 0); f.tuft(V(d.x * 0.9, d.y * 0.76, -0.36), V(d.x * 0.5, d.y * 0.5, 0.75).normalize(), V(d.x, d.y, 0.1).normalize(), 0.62 * (0.85 + 0.35 * rnd(i + 3)), 0.24, i, { up: 0.5, sink: 0.05 }); } return f.done();
}
export default class Boop extends Sib {
  constructor(W, o) {
    super(W, o, BEATS); Object.assign(this, { c: [...TIP], h: 0, popped: false });
    const u = Object.assign(this.u, { uHo: { value: new THREE.Vector4(0, 3.3, 0, 0) }, uMo: { value: new THREE.Vector4(0, 0, 1, 0) }, uNo: { value: new THREE.Vector4() }, uPo: { value: new THREE.Vector3() }, uC: W.u.uC });
    // the blanket: s runs from the hole (0) to the rim (1); below 0 is the warm dark inside
    { const N = 80, S = [-1, -0.02, 0, 0.05, 0.1, 0.17, 0.25, 0.35, 0.46, 0.6, 0.75, 0.88, 1], pos = [], idx = []; S.forEach((s, r) => { for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI; pos.push(sin(a), s, cos(a)); if (r && i < N) { const p = (r - 1) * (N + 1) + i, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
      this.disc = mesh(g, ink('#fff', { key: 'blanket', noRim: true, side: 2, uniforms: u, decl: 'uniform vec4 uHo;uniform vec3 uC;varying float vS;',
        vert: `{vec2 d=position.xz;float s=position.y,b=dot(uHo.xy,d),L=-b+sqrt(max(0.,b*b-(dot(uHo.xy,uHo.xy)-${F(RAD * RAD)}))),q=max(s,0.),w=L-uHo.z,y=uHo.w*sin(3.1416*pow(.1+.9*q,.62)),y2=uHo.w*sin(3.1416*pow(min(1.,.1+.9*(q+.03)),.62));vec2 o=uHo.xy+d*(s<0.?uHo.z*(1.+s):uHo.z+w*s);transformed=vec3(o.x,y,o.y);vec2 r=uHo.xy+d*L*q;vRest=vec3(r.x,0.,r.y);vS=s;float k=(y2-y)/(.03*w);vNormal=normalize(normalMatrix*normalize(vec3(-d.x*k,1.,-d.y*k)));}`,
        paint: `if(vS<-.004){base=mix(vec3(.98,.62,.62),vec3(.5,.18,.32),smoothstep(-.02,-.35,vS));flatten_=1.;}else{vec2 p=vRest.xz;float R=length(p),an=atan(p.y,p.x);base=mix(uPaper,uC,step(0.,sin(an*16.+floor(R*1.1)*1.57)));if(abs(R-5.)<.1||abs(R-3.6)<.07)base=uInk;if(vS<.045)base=uInk;}` })); soft(this.disc); this.disc.receiveShadow = true; this.disc.visible = false; }
    this.fur = coat(muzzle(), u, { key: 'boop', w: 0.036, decl: 'uniform vec4 uMo;', paint: FACE, bend: '{float ck=smoothstep(.5,1.6,abs(position.x))*smoothstep(.2,1.5,position.z);transformed+=normal*uMo.w*.38*ck;}' }); this.mop = coat(mop(), u, { key: 'boop-mop', w: 0.028, push: 0.03 });
    // the nose: a cushion. uNo: nostrils; uPo: the thumb
    const ng = skin(NOSE, [0, 0, 0], 32, 20), nm = ink('#ff7f92', { key: 'boop-nose', uniforms: u, decl: 'uniform vec4 uNo;uniform vec3 uPo;', vert: '{float d=length((position.xy-uPo.xy)*vec2(1.,1.2));transformed.z-=uPo.z*.3*exp(-d*d*2.2)*step(-.1,position.z);transformed.xy+=normalize(position.xy-uPo.xy+.001)*uPo.z*.16*smoothstep(.2,.9,d);}',
      paint: `if(vRest.z>0.){vec2 p=vRest.xy,q=vec2(abs(p.x)-.36,p.y+.2);q=mat2(.82,.57,-.57,.82)*q;float n=length(q*vec2(1.,1.9-.6*uNo.x));if(n<.135+.055*uNo.x){base=vec3(.45,.1,.24);flatten_=1.;}
        if(length((p-vec2(-.52,.42))*mat2(.95,-.3,.3,.95)*vec2(.62,1.25))<.17||length(p-vec2(-.05,.5))<.055){base=vec3(1.,.95,.95);flatten_=1.;}}` });
    const ns = front(0, 1.7), N = this.nose = soft(outline(mesh(ng, nm), 0.03)); this.np = V(0, 1.72, ns.z + 0.1); N.position.copy(this.np); N.rotation.x = -0.38;
    // whiskers in two short soft fans, below the waving paw
    this.wh = [-1, 1].map((s) => { const k = []; for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.26 - 0.12, r = [1.15, 1.3, 1.1][i], c = new THREE.QuadraticBezierCurve3(V(), V(s * r * 0.55 * cos(a), sin(a) * r * 0.55 + 0.14, 0.22), V(s * r * cos(a), sin(a) * r - 0.1, -0.1)), g = new THREE.TubeGeometry(c, 8, 0.034, 5), p = g.attributes.position, q = V(); for (let j = 0; j < p.count; j++) { const t = Math.floor(j / 6) / 8; c.getPoint(t, q); const e = 1.15 - t; p.setXYZ(j, q.x + (p.getX(j) - q.x) * e, q.y + (p.getY(j) - q.y) * e, q.z + (p.getZ(j) - q.z) * e); } g.translate(s * 0.08 * i, (i - 1) * 0.17, 0); k.push(g); } const g = mergeGeometries(k); k.forEach((x) => x.dispose()); const m = soft(mesh(g, ink('#4a2354', { key: 'whisker', noRim: true, paint: 'flatten_=1.;' }))); m.position.copy(front(s * 1.55, 0.9)); return m; });
    this.tongue = soft(outline(mesh(new THREE.SphereGeometry(1, 14, 10).scale(0.33, 0.4, 0.15), ink('#ff7d92', { key: 'blep', noRim: true, paint: 'if(abs(vRest.x)<.03&&vRest.y>-.2)base=vec3(.85,.25,.4);' })), 0.022)); this.tp = front(0, 0.64);
    const eg = earShape(); this.ears = [-1, 1].map((s) => { const m = coat(eg, u, { key: 'ear', w: 0.032, push: 0.1 }), c = hitFrom(HEAD, O, V(s * 1.9, 1.35, -0.55).normalize()); m.position.copy(c).multiplyScalar(0.95); m.rotation.set(-0.1, s * 0.2, -s * 0.72); m.scale.setScalar(1.15); return m; });
    this.head = new THREE.Group(); this.head.rotation.order = 'YXZ'; this.head.add(this.fur, this.mop, N, ...this.wh, this.tongue, ...this.ears);
    // a collar of fluff between the stones and the muzzle
    { const f = new Fur(); f.tone = () => 0.55; for (let i = 0; i < 26; i++) { const a = (i + 0.5) / 26 * 2 * PI, s = sin(a), c = cos(a), t = (rnd(i) - 0.5) * 0.8; f.tuft(V(s * 2.72, 0.42, c * 2.72), V(s * 0.3, 1, c * 0.3).normalize(), V(s + c * t, -0.25, c - s * t).normalize(), 0.85 * (0.85 + 0.35 * rnd(i + 9)), 0.27, i, { up: 0.6 }); } this.ruff = coat(f.done(), u, { key: 'ruff', w: 0.028, push: 0.14 }); }
    const pg = pawShape(); this.paws = [-1, 1].map((s) => { const m = coat(pg, u, { key: 'paw', w: 0.034, push: 0.1 }); m.rotation.order = 'YXZ'; m.userData.s = s; return m; });
    // asleep: only the tip, and the bubble
    this.tip = new THREE.Group(); this.tn = soft(outline(mesh(ng, nm), 0.02)); this.tn.scale.setScalar(0.72); this.tn.position.set(0, 0.16, 0.12); this.tip.add(this.tn, coat(snout(), u, { key: 'boop-snout', w: 0.024, push: 0.12 }), ...this.wh.map((m, i) => { const c = m.clone(); c.scale.setScalar(0.85); c.position.set((i ? 1 : -1) * 0.8, -0.42, 0.22); return c; })); soft(this.tip); this.bub = soft(mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-max(0.,dot(normalize(n),normalize(v)));vec3 c=vec3(.72,.92,1.);float a=.3;if(f>.55){c=vec3(.95,.99,1.);a=.75;}if(f>.86){c=vec3(.1,.07,.13);a=1.;}if(length(n.xy-vec2(-.42,.45))<.2){c=vec3(1.);a=1.;}gl_FragColor=vec4(c,a);}' })));
    this.g.add(this.disc, this.head, this.ruff, ...this.paws, this.tip, this.bub); this.solid = [this.nose, this.fur, this.mop, ...this.ears, ...this.paws]; this.hatAt = V(); this.rest(0, false);
  }
  tickles(x, z, ray) { this.cast.ray.copy(ray); return this.cast.intersectObject(this.tip, true).length > 0 || hypot(x - TIP[0], z - TIP[1]) < 0.6; }
  spot(h) { return h ? h.at : (this.awake && this.head.visible ? this.nose : this.tn).getWorldPosition(V()); }
  /** The stones slide aside, and whoever stands on them slides along and is lifted a little. */
  push(x, z, o) {
    o.x = x; o.y = 0; o.z = z; if (this.h < 0.4) return false; const [cx, cz] = this.c, dx = x - cx, dz = z - cz, d = hypot(dx, dz) || 1, L = edge(cx, cz, dx / d, dz / d); if (d >= L) return false;
    const q = max(this.h + (L - this.h) * d / L, KEEP * step(1, 2.9, this.h)); o.x = cx + dx / d * q; o.z = cz + dz / d * q; o.y = LIP * this.puff * bump(cl((q - this.h) / max(0.1, L - this.h))); return true; }
  rest(t, calm) {
    const br = sin(t * 1.9), tp = this.tap, a = tp ? t - tp.t : 9, w = this.twitch * (calm ? 0 : abs(sin(this.twitch * 14))), m = this.tip, sq = tp ? sin(min(1, a / 0.16) * PI / 2) * exp(-a * 3) * cos(a * 14) : 0; for (const o of [this.head, this.disc, this.ruff, ...this.paws]) o.visible = false; m.visible = true; this.h = 0;
    m.position.set(0, 0.05 + 0.05 * w, TIP[1]); m.rotation.set(-0.95, 0, calm ? 0 : 0.09 * w * sin(t * 40)); const s = 0.44 + 0.05 * this.stir + 0.012 * br; m.scale.set(s * (1 + 0.2 * sq), s * (1 + 0.2 * sq), s * (0.62 + 0.06 * br - 0.35 * sq + 0.25 * w)); this.u.uNo.value.set(0.35 + 0.3 * br, 0, 0, 0); this.u.uPo.value.set(0, 0, 0);
    const c = (t / 6.6) % 1, k = c < 0.86 ? cl(c / 0.8) : 0, b = 0.1 + 0.42 * k ** 0.7 + 0.05 * br * k; if (c >= 0.86 && !this.popped) { this.popped = true; this.fx('pop', this.bub.position); } if (c < 0.1) this.popped = false; this.bub.visible = c < 0.86 && a > 1.2; this.bub.scale.set(b, b * (1 + 0.04 * br), b); this.bub.position.set(0.24 + b * 0.35, 0.22 + b * 0.95, TIP[1] + 0.08);
  }
  /** Put the big nose into one exact state. */
  set({ hole = 1, move = 1, rise = 1, sq = 1, yaw = 0, pitch = 0, roll = 0, x = 0, y = 0, z = 0, open = 0, smile = 0.2, blep = 0, cheeks = 0, flare = 0.2, nsx = 1, nsy = 1, nz = 0, nr = 0, press = 0, px = 0, py = 0, pawL = 1, pawR = 1, wave = 0, wag = 0, whisk = 0, tip = 0, tipx = 0, ear = 0, hide = 0, tuck = 0 }) {
    const u = this.u, h = this.h = HOLE * hole, cx = this.c[0] = mix(TIP[0], MID[0], move), cz = this.c[1] = mix(TIP[1], MID[1], move), on = rise > 0.02, lip = this.puff = min(1.1, hole); u.uHo.value.set(cx, cz, h, LIP * lip * (0.35 + 0.65 * min(1, lip))); this.disc.visible = true; this.bub.visible = false; this.head.visible = this.ruff.visible = on; const H = this.head;
    H.position.set(cx + x, 0.12 - 3.6 * (1 - rise) + y, cz + z); const w = 1 / Math.sqrt(sq); H.scale.set(w, sq, w); H.rotation.set(pitch, yaw, roll); u.uMo.value.set(max(0, open), smile, tuck > 0.3 ? 0 : 1, cheeks); u.uNo.value.set(flare, 0, 0, 0); u.uPo.value.set(px, py, press);
    const N = this.nose; N.position.set(this.np.x, this.np.y + nz * 0.5, this.np.z + nz + press * 0.04); N.scale.set(NS * nsx * (1 + 0.1 * press), NS * nsy * (1 + 0.04 * press), NS * (nsx + nsy) / 2 * (1 - 0.28 * press)).multiplyScalar(1 - 0.5 * tuck); N.rotation.z = nr; this.wh.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.set(0, -s * whisk * 0.35, s * whisk * 0.25); }); this.tongue.visible = blep > 0.02; this.tongue.position.set(0, this.tp.y - 0.24 * blep, this.tp.z + 0.06); this.tongue.scale.set(1, max(0.05, blep), 1); this.tongue.rotation.x = 0.35; this.ears.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * (0.72 + 0.3 * ear); });
    const rf = min(1.03, hole) * (1 + 0.015 * sin(this.now * 2)); this.ruff.position.set(cx, -0.5 * (1 - min(1, hole)), cz); this.ruff.scale.set(rf, rf * (0.75 + 0.25 * sq), rf);
    this.paws.forEach((m, i) => { const s = i ? 1 : -1, k = i ? pawR : pawL, wv = i ? wave : 0; m.visible = k > 0.02; m.position.set(cx + s * mix(mix(mix(1.7, 2.12, k), 2.62, wv), 1.42 + 0.16 * s, hide) + 0.42 * wag * wv, mix(mix(-0.6, 0.72, k), 2.0, wv) + 0.7 * sin(cl(k) * PI) + (0.2 + 0.16 * s) * hide, cz + mix(mix(1.2, 3.05, k), 2.35, wv)); m.rotation.set(mix(1.32, 0.05, wv), s * 0.22 * (1 - wv), -wag * wv * 0.36 - 0.2 * wv); m.scale.setScalar(0.98 * (0.9 + 0.1 * k)); });
    const T = this.tip; T.visible = tip > -0.45; T.position.set(tipx * 0.18, 0.02 + 0.42 * tip, TIP[1]); T.rotation.set(-0.95 + 0.5 * cl(tip), tipx * 0.6, 0); T.scale.setScalar(0.46 + 0.12 * cl(tip));
  }
  look(a, t, calm, me) {
    this.u.uBlow.value.x = calm ? 0 : 0.06; const K = (n) => at(WAKE[n], a, calm), tp = this.tap?.big ? this.tap : null, ta = tp ? t - tp.t : 9, SN = WAKE.sneeze;
    const sn = K('sniff'), wv = calm ? 0.3 : abs(sin(a * 15)), th = K('thing'), you = K('you_'), miss = K('miss') * this.missing, gx = K('gx'), sh = calm ? 0 : cl((a - SN + 0.4) / 0.25) * (a < SN ? 1 : 0), aah = cl((a - 9) / 1.7) * (a < SN ? 1 : 0), buzz = calm ? 0 : sin(a * 63) * (sh + aah * 0.25), post = a > SN ? exp(-(a - SN) * 2.6) : 0, bk = this.back(me) * step(2.2, 3, a) * (1 - step(11.8, 12.4, a));
    const yawYou = me ? cl(Math.atan2(me.x, max(2, me.z - MID[1])), -0.6, 0.6) : 0, happy = a > WAKE.wink && a < 7.7 ? 1 : 0, bob = happy && !calm ? sin((a - WAKE.wink) * 9.5) * exp(-(a - WAKE.wink) * 0.5) : 0, br = calm ? 0 : sin(a * 2.2) * 0.012;
    let press = 0, jel = 0, laugh = 0; if (tp) { press = ta < 0.07 ? ta / 0.07 : ta < 0.14 ? 1 : cl(1 - (ta - 0.14) / 0.09); jel = calm || ta < 0.14 ? 0 : exp(-(ta - 0.14) * 4.2) * sin((ta - 0.14) * 24); laugh = step(0.12, 0.25, ta) * (1 - step(0.9, 1.3, ta)); }
    const s = K('sq') + br + jel * 0.05 - press * 0.05 + bob * 0.03;
    this.set({ hole: K('hole'), move: K('move'), rise: K('rise'), sq: calm ? 1 + (s - 1) * 0.3 : s, yaw: gx * th * 0.55 + yawYou * you - 0.5 * miss, pitch: (calm ? 0.4 + 0.6 * step(11.6, 11.9, a) : 1) * K('pitch') + wv * sn * 0.035 - 0.16 * miss + press * -0.06 - 0.5 * bk, roll: -gx * th * 0.1 + bob * 0.07 + miss * 0.14 + buzz * 0.012 + jel * 0.03, x: gx * th * 0.35 - miss * 0.3 + buzz * 0.03, y: aah * 0.1 + 0.06 * bob, z: 0.2 * you + 0.12 * th - press * 0.15 - 0.4 * bk,
      open: max(K('open'), laugh * 0.75), smile: max(K('smile'), laugh), blep: K('blep') * (1 - laugh), cheeks: sh * 0.9 + 0.25 * aah + 0.3 * laugh, flare: cl(0.2 + sn * wv + aah * 0.8 - sh * 1.1 + post * 0.5, -0.4, 1.1), nsx: 1 - 0.06 * sn * wv + jel * 0.13 + press * 0.1 - sh * 0.1, nsy: 1 + 0.14 * sn * wv - jel * 0.13 - press * 0.04 + 0.08 * aah - 0.2 * post * cos((a - SN) * 26), nz: 0.13 * sn * wv + jel * 0.16 - 1.7 * step(11.98, 12.16, a), hide: step(11.6, 11.95, a), tuck: step(11.98, 12.16, a), // the face stays whole until he has bent down; then the nose tucks in, both paws hold on to the edge, and down he goes
      nr: calm ? 0 : sn * 0.09 * sin(a * 7.5) + buzz * 0.07 + jel * 0.1, press, px: tp?.px ?? 0, py: tp?.py ?? 0,
      pawL: K('pawL'), pawR: K('pawR'), wave: K('wave'), wag: calm ? 0 : sin(a * 12.5), whisk: 0.4 * sn * wv - aah * 0.5 + buzz * 0.3 + post * 1.4 * cos((a - SN) * 20) + jel * 1.1 + bob * 0.4, ear: aah * 0.8 - post + jel, tip: a < 1.5 ? K('tip') + 0.12 * cl(a - 0.38) * abs(sin(a * 15)) * (a < 1.3 ? 1 : 0) : a > 12.95 ? 0 : -1, tipx: a > 0.55 && a < 1.3 ? (a < 0.88 ? -1 : 1) * min(1, abs(a - 0.88) * 9) : 0 });
    if (a > 13.02) { this.rest(t, calm); this.puff = 0; this.bub.visible = false; }
    // the fountain jumps when he comes up under it, and lands on his head, a little to one side
    const f = this.fountain; if (f) { const k = K('hat'), hop = (calm ? 0.12 : 1) * K('hop'), H = this.head, p = this.hatAt.set(0.62, 2.12, -0.55); H.updateMatrix(); p.applyMatrix4(H.matrix); this.hat(k, p.x, max(0, p.y) * k + hop * 1.5, p.z, H.rotation.x * 0.6 - 0.05, H.rotation.z - 0.3 + 0.04 * post * sin(a * 17), 0.34, 0.31); }
  }
}
