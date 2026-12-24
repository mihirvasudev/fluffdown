import * as THREE from 'three';
import { ink, outline } from '../ink.js';
import { Sib, Fur, coat, soft, at, pawShape, earShape, button, black, buttonShape, curveShape, mesh, ball, V, F, cl, mix, step, rnd, sin, cos, abs, max, min, exp, hypot, PI, RAD } from './fluff.js';
/** SNUG, the sleepy one, lying on its back and looking up. Asleep its face is a pattern: two curves, a nose and a blush among the tiles.
 *  Awake the tiles in the middle turn into fluff and swell like a pillow that is higher at the back, so that it can be read from the town's low camera. It yawns, blinks, smiles at YOU, kneads the paving like a cat, nods off with both paws on its cheeks, wakes again because you are still here. The fountain is its party hat.
 *  The pillow is bent in the shader; hi() is the same sum in both places. */
export const HR = 4.05; const HAT = -1.75, TOP = 1.34, TILT = 0.62, CH = [1.95, 1.4], NZ = [0, 1.55], bump = (x, z) => exp(-(x * x + z * z) / 0.8);
/** puff: the pillow. l, r: how far each eye is open (1 is calm and round, never more). joy: a shut eye hangs like a sleeper's (-1) or arches like a laugh (1). wide, open: the mouth. ear: -1 flat, 0 floppy, 1 up. paw: 0 away, 1 on the edge. cuddle: both paws on the cheeks. knead: treading.
 *  gx, gz: where the whole face turns, `you` mixes in the player. hat: 0 the fountain is in its place, 1 on the head. scrunch: before and during the sneeze. miss: the puzzled glance to the far upper left, at nobody. A clue: design/world.md. */
export const WAKE = {
  secs: 14, you: 3.75, wink: 4.95, doze: 5.75, again: 6.95, glance: [8, 8.8], aah: 8.95, sneeze: 10.3,
  hat: [[0.5, 0], [1.25, 1], [12, 1], [12.75, 0]],
  hop: [[0.5, 0], [0.88, 1, 'out'], [1.25, 0, 'in'], [10.3, 0], [10.7, 0.8, 'out'], [11.15, 0, 'in'], [12, 0], [12.38, 0.7, 'out'], [12.75, 0, 'in']],
  puff: [[0.42, 0], [0.95, 0.62, 'back'], [1.25, 0.72], [1.9, 1.1], [2.3, 0.96], [2.6, 1], [3.7, 1], [3.95, 1.1, 'back'], [4.4, 1], [5.7, 1], [6.3, 0.9], [6.9, 0.94], [7.1, 1.12, 'back'], [7.6, 1], [8.9, 1], [10.1, 1.2], [10.3, 0.74, 'in'], [10.6, 1, 'back'], [11.4, 0.9], [13.3, 0]],
  l: [[2.6, 0], [2.74, 0.78, 'out'], [3.15, 0.8], [3.2, 0], [3.35, 0.9, 'out'], [5.75, 0.84], [5.86, 0], [6.85, 0], [7, 0.94, 'out'], [8.3, 0.86], [8.36, 0], [8.46, 0.86, 'out'], [9.1, 0.84], [9.2, 0]],
  r: [[2.3, 0], [2.44, 0.78, 'out'], [3.15, 0.8], [3.2, 0], [3.35, 0.9, 'out'], [4.85, 0.86], [4.95, 0], [5.45, 0], [5.55, 0.84, 'out'], [5.75, 0.84], [5.86, 0], [6.85, 0], [7, 0.94, 'out'], [8.3, 0.86], [8.36, 0], [8.46, 0.86, 'out'], [9.1, 0.84], [9.2, 0]],
  joy: [[0, -1], [4.6, -1], [4.7, 1], [5.6, 1], [5.7, -1], [9.1, -1], [9.11, 1], [11.3, 1], [11.6, -1]],
  wide: [[0, 0.62], [1.2, 0.62], [1.6, 0.9], [2.2, 0.85], [2.6, 0.5], [3.7, 0.5], [3.95, 1, 'back'], [5.7, 0.95], [6, 0.6], [6.85, 0.6], [7, 1.08, 'back'], [7.9, 0.95], [8.05, 0.34], [8.8, 0.34], [9.3, 0.4], [10.2, 0.55], [10.35, 0.42], [10.8, 0.42], [11, 0.9], [12, 0.62]],
  open: [[1.15, 0], [1.6, 1.15, 'out'], [2.05, 1.1], [2.35, 0], [3.7, 0], [3.95, 0.9, 'back'], [4.7, 0.8], [5.5, 0.7], [5.8, 0], [6.9, 0], [7, 0.95, 'back'], [7.8, 0.8], [7.95, 0], [9, 0], [9.9, 0.7], [10.15, 1], [10.3, 0.5], [10.7, 0.45], [10.95, 0.1], [11.1, 0]],
  ear: [[0.5, -1], [1.7, -0.6], [2.6, 0.4, 'back'], [3.7, 0.3], [3.95, 1, 'back'], [5.6, 0.7], [5.95, -0.5], [6.9, -0.6], [7.05, 1.1, 'back'], [7.9, 0.7], [8.1, 0.2], [8.85, 0.3], [10.2, 0.9], [10.35, -1, 'out'], [11, 0.2], [12.4, -1]],
  paw: [[2.45, 0], [2.85, 1, 'back'], [12, 1], [12.5, 0]],
  cuddle: [[5.65, 0], [6.05, 1], [6.86, 1], [7.05, 0, 'out'], [10.95, 0], [11.4, 1]],
  knead: [[4.1, 0], [4.4, 1], [5.4, 1], [5.6, 0], [7.2, 0], [7.4, 1], [7.8, 1], [7.95, 0]],
  gx: [[2.7, 0], [3.7, 0]],
  gz: [[1.2, 0], [1.6, -0.5], [2.1, -0.5], [2.4, 0], [5.7, 0], [6.1, 0.35], [6.85, 0.35], [7, 0, 'out'], [9, 0], [10.1, -0.8], [10.3, 0.9, 'in'], [10.8, 0.2], [11.2, 0]],
  you: [[3.2, 0], [3.4, 1, 'out'], [7.9, 1], [8.05, 0], [10.9, 0], [11.1, 1], [11.6, 0]],
  miss: [[8, 0], [8.14, 1, 'out'], [8.66, 1], [8.85, 0, 'out']],
  scrunch: [[8.95, 0], [9.9, 0.6], [10.28, 1], [10.75, 1], [11, 0]],
};
export const BEATS = { secs: 14, sneeze: 10.3, open: 2.4, aah: 8.95, list: [['big', 0.95], ['yawn', 1.2], ['you', 3.75], ['wink', 4.95], ['doze', 5.95], ['again', 6.95], ['aah', 8.95], ['sneeze', 10.3]], acts: [[0.7, ''], [2.3, 'love'], [3.6, 'peer'], [4.75, 'me'], [5.8, 'wave'], [6.95, 'shh'], [8.1, 'cheer'], [9, 'glance'], [10.3, 'nose'], [12.6, 'cheer'], [13.6, 'wave']], hops: [[0.98, 0.35], [4, 0.5], [7, 0.7], [7.4, 0.45]] };

const EYES = V(0, 0.55, 0.83); // roughly where the camera is
/** How high the pillow stands at x, z. */
export const hi = (x, z, puff) => { const q = (x * x + z * z) / HR ** 2; return q < 1 ? puff * (1 - q * q) * (TOP - TILT * z / HR + 0.3 * (bump(abs(x) - CH[0], z - CH[1]) + bump(x, z - NZ[1]))) : 0; };
const DECL = 'uniform vec4 uFa,uMo,uRip,uAs;uniform vec3 uC;', HGL = `float hi(vec2 p){float q=min(1.,dot(p,p)/${F(HR * HR)});vec2 a=vec2(abs(p.x)-${F(CH[0])},p.y-${F(CH[1])}),b=vec2(p.x,p.y-${F(NZ[1])});return uFa.x*(1.-q*q)*(${F(TOP)}-${F(TILT)}*p.y/${F(HR)}+.3*(exp(-dot(a,a)/.8)+exp(-dot(b,b)/.8)));}\n`;
/** Tufts that lie outwards all round the pillow, like the edge of a feather bed, and a forelock under the hat. */
function rim() {
  const f = new Fur(), row = (N, R, len, w, tone, inner, from = 0) => { f.tone = () => tone; for (let i = 0; i < N; i++) { const a = mix(from, 2 * PI - from, (i + 0.5) / N), h = i * 1.7 + R * 9, r = R + (rnd(h) - 0.5) * 0.16, s = sin(a), c = cos(a), t = (rnd(h + 5) - 0.5) * 0.5; f.tuft(V(s * r, 0, c * r), V(s * 0.45, 0.9, c * 0.45).normalize(), V(s + c * t, 0.2, c - s * t).normalize(), len * (0.85 + 0.35 * rnd(h + 1)), w, h, { up: 0.55, sink: 0.03, inner }); } };
  row(21, 3.74, 0.74, 0.37, 0.35, 0.15); row(19, 3.42, 0.62, 0.35, 0.9, 4); row(12, 2.95, 0.55, 0.31, 1, 5, 1.2);
  f.tone = () => 1; for (const [x, d, l] of [[-0.42, -0.55, 0.62], [0.05, 0.25, 0.85], [0.48, 0.8, 0.6]]) f.tuft(V(x, 0.02, HAT + 0.72), V(0, 0.8, 0.5).normalize(), V(d, -0.1, 1).normalize(), l, 0.23, x * 9 + 3, { K: 6, M: 6, up: 0.9, sink: 0.04 });
  return f.done();
}

export default class Snug extends Sib {
  constructor(W, o) {
    super(W, o, BEATS); this.g.position.y = 0.02; this.s = { puff: 0, l: 0, r: 0, joy: -1, wide: 0.6, open: 0, ear: 0, el: 0, er: 0, paw: 0, cuddle: 0, knead: 0, gx: 0, gz: 0, scrunch: 0, itch: 0, boop: 0, px: 0, on: 0, fl: 0, twitch: 0, t: 0 };
    // uFa: puff, awake, blush, size of the tufts. uMo: mouth x, z, half width, open. uAs: asleep: how clear the hidden face is, twitch
    const u = Object.assign(this.u, { uFa: { value: new THREE.Vector4() }, uMo: { value: new THREE.Vector4(0, 2, 0.6, 0) }, uRip: { value: new THREE.Vector4() }, uAs: { value: new THREE.Vector4() }, uC: W.u.uC });
    this.disc = mesh(new THREE.RingGeometry(0.001, RAD, 72, 28).rotateX(-PI / 2), ink('#fff', { key: 'snug', noRim: true, uniforms: u, decl: DECL, vdecl: HGL,
      vert: `{vec2 p=position.xz;transformed.y+=hi(p)+uRip.w*.12*sin((length(p-uRip.xy)-uRip.z*6.)*2.4)*exp(-abs(length(p-uRip.xy)-uRip.z*6.)*.7)*(1.-dot(p,p)/${F(RAD * RAD)});vNormal=normalize(normalMatrix*vec3(hi(p-vec2(.08,0.))-hi(p+vec2(.08,0.)),.16,hi(p-vec2(0.,.08))-hi(p+vec2(0.,.08))));}`,
      paint: `vec2 p=vRest.xz;float R=length(p),an=atan(p.y,p.x),ro=floor(R*1.1),wake=uFa.y;base=mix(uPaper,uC,step(0.,sin(an*16.+ro*1.57)));if(abs(R-5.)<.1||(abs(R-3.6)<.07&&wake<.5))base=uInk;
        float rr=length(p-uRip.xy);if(uRip.w>.01&&abs(rr-uRip.z*6.)<.16+.1*uRip.w)base=mix(base,vec3(1.,.98,.9),min(1.,uRip.w*1.4));
        if(wake<.2){ // asleep: the same face, laid in darker stone
          vec3 st=mix(uC*vec3(.74,.45,.34),uInk,uAs.x);float ax=abs(p.x),eu=(ax-3.32)/.9,ey=p.y-.3-.72*(1.-eu*eu)*(1.-2.*uAs.y)-.72*uAs.y;vec2 ld=(vec2(ax,p.y)-vec2(3.32,.55))/vec2(1.12,.86);if(dot(ld,ld)<1.)base=mix(uC,uPaper,.45);if(abs(eu)<1.&&abs(ey)<.13+.06*uAs.x)base=st;
          vec2 n=(p-vec2(0.,2.78))/vec2(.46,.3);if(dot(n,n)<1.)base=mix(vec3(.95,.45,.36),vec3(1.,.36,.38),uAs.x);float mu=p.x/(.66+.25*uAs.y);if(abs(mu)<1.&&abs(p.y-3.3-.34*(1.-mu*mu))<.11)base=st;
          vec2 b=(vec2(ax,p.y)-vec2(2.75,2.55))/vec2(.66,.46);if(dot(b,b)<1.&&length(fract(p*3.)-.5)<.22+.3*uAs.x)base=vec3(1.,.42,.36);}
        if(wake>.01&&R<${F(HR)}){float id=hh(vec2(floor(an*5.093+ro*.5),ro+2.));if(wake>id*.8+.12){ // every tile turns to fluff at its own moment
          vec3 f=mix(vec3(1.,.871,.716),vec3(1.,.66,.6),smoothstep(3.2,4.1,R)*.35);
          vec2 q=p*mat2(.96,-.28,.28,.96)*.72;vec2 ci=floor(q),cf=fract(q)-.5;float h=hh(ci+7.);cf-=vec2(h-.5,hh(ci+3.)-.5)*.3;float qx=dot((p-vec2(0.,.9))*vec2(1.,1.1),(p-vec2(0.,.9))*vec2(1.,1.1));
          if(h>.35&&qx>7.6&&p.y>-1.){float v=cf.y+.16;for(int i=-1;i<2;i++){float g=float(i),x=cf.x-g*.12-g*v*v*.9;if(v>.02*abs(g)&&v<.28-.08*abs(g)&&abs(x)<.03*(1.1-v*1.6))f=vec3(.93,.6,.57);}}
          vec2 b=(vec2(abs(p.x-uMo.x*.8),p.y-uMo.y)-vec2(2.12,-.3))/vec2(.62,.6);float bl=dot(b,b);if(bl<uFa.z)f=mix(f,vec3(1.,.36,.4),bl<uFa.z*.52?.8:.45);
          float w=uMo.z,mu=(p.x-uMo.x)/w,dy=p.y-uMo.y,ln=.085;
          if(abs(mu)<1.){float arch=.42*w*(1.-mu*mu),top=arch*(1.-.55*uMo.w),bot=top+uMo.w*1.3*w*pow(max(0.,1.-mu*mu),.62);if(dy>top-ln&&dy<bot+ln)f=uInk;if(uMo.w>.08&&dy>top+.02&&dy<bot-.04&&abs(mu)<.93){f=vec3(.42,.03,.1);vec2 t=vec2(p.x-uMo.x,dy-bot)/vec2(w*.62,w*.62);if(dot(t,t)<1.)f=vec3(1.,.36,.42);}flatten_=dy>top-ln&&dy<bot+ln?1.:0.;}
          if(abs(p.x-uMo.x)<.045&&p.y>uMo.y-.4&&p.y<uMo.y+.42*w*(1.-.55*uMo.w))f=uInk;
          base=f;}}` })); this.disc.castShadow = false; this.disc.frustumCulled = false;
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(HR + 0.72, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2354', transparent: true, opacity: 0.32, depthWrite: false })); this.shade.position.set(-0.2, 0.012, 0.16);
    this.fur = coat(rim(), u, { key: 'snug-rim', w: 0.034, push: 0.16, decl: DECL, vdecl: HGL, bend: 'transformed=vec3(root.x,hi(root.xz)+root.y,root.z)+(position-root)*uFa.w;' });
    const one = (g, m) => soft(mesh(g, m)), bg = buttonShape(), cg = curveShape(), bm = button(), dark = black(); this.eyes = [-1, 1].map((s) => [one(bg, bm), one(cg, dark), s]);
    this.nose = one(ball(0.34, 18, 12).scale(1.18, 0.86, 0.6), ink('#ff7f92', { key: 'sib-nose', noRim: true, paint: 'if(length((vRest.xy-vec2(-.12,.12))*vec2(.7,1.))<.075)base=vec3(1.,.93,.92);flatten_=1.;' })); outline(this.nose, 0.02);
    const eg = earShape(), pg = pawShape(); this.ears = [-1, 1].map(() => { const m = coat(eg, u, { key: 'ear', w: 0.032, push: 0.1 }); m.rotation.order = 'ZXY'; m.scale.setScalar(1.3); return m; }); this.paws = [-1, 1].map((s) => { const m = coat(pg, u, { key: 'paw', w: 0.034, push: 0.1 }); m.userData.s = s; return m; });
    this.up = new THREE.Group(); this.up.add(this.shade, this.fur, this.nose, ...this.eyes.flatMap((e) => [e[0], e[1]]), ...this.ears, ...this.paws); this.g.add(this.disc, this.up); this.solid = [this.nose, ...this.eyes.map((e) => e[0]), ...this.ears, ...this.paws];
    this.M = new THREE.Matrix4(); this.x_ = V(); this.y_ = V(); this.n_ = V(); this.qa = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.35, 0, 0)); this.qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.95, PI, 0, 'XYZ')); this.set(this.s);
  }
  tickles(x, z) { const r = hypot(x, z); return r < RAD - 0.1 && r > 2.4; }
  spot(h) { if (h) return h.at; const p = this.tap; return !this.awake && p ? V(p.x, 0.2, p.z) : this.nose.getWorldPosition(V()); }
  winkAt() { return V(3, 1.6, 0.8); }
  /** The pillow is bent on the graphics card, so the ray walks over the same sum here. */
  over(ray) { const h = super.over(ray); if (h) return h; const p = V(); for (let t = 4; t < 45; t += 0.08) { p.copy(ray.origin).addScaledVector(ray.direction, t); if (p.y < 0) return null; if (p.y < hi(p.x, p.z, this.s.puff)) return { at: p, nose: false, px: 0, py: 0 }; } return null; }
  push(x, z, o) { const r = hypot(x, z) || 1, R = max(r, mix(r, 4.7, step(0.05, 0.6, this.puff))); o.x = x / r * R; o.y = 0; o.z = z / r * R; return R > r; }
  /** Lay something on the pillow, its upper side towards the back of the town. */
  on(o, x, z, off, sx = 1, sy = 1, r = 0, lean = 0) { const s = this.s, e = 0.08, n = this.n_.set(hi(x - e, z, s.puff) - hi(x + e, z, s.puff), 2 * e, hi(x, z - e, s.puff) - hi(x, z + e, s.puff)).normalize().lerp(EYES, lean).normalize(), y = this.y_.set(0, 0, -1).addScaledVector(n, n.z).normalize(); this.x_.crossVectors(y, n); o.quaternion.setFromRotationMatrix(this.M.makeBasis(this.x_, y, n)); if (r) o.rotateZ(r); o.position.set(x, hi(x, z, s.puff), z).addScaledVector(n, off); o.scale.set(sx, sy, 1); }
  /** Put the face into one exact state. */
  set(q) {
    const s = q === this.s ? q : Object.assign(this.s, q), u = this.u, up = s.on > 0.02; this.puff = s.puff; u.uFa.value.set(s.puff, s.on, 0.8 + 0.4 * max(0, s.wide - 0.5) + s.boop * 0.4, s.fl); u.uMo.value.set(s.gx * 0.62, 1.86 + s.gz * 0.42, 0.7 * s.wide, max(0, s.open)); u.uAs.value.set(this.stir, s.twitch, 0, 0); this.up.visible = up; if (!up) return;
    this.shade.scale.setScalar(0.8 + 0.2 * min(1, s.on * s.puff)); const born = max(0.01, step(0.3, 0.9, s.on));
    for (const [b, c, k] of this.eyes) { const e = k < 0 ? s.l : s.r, x = k * 1.52 + s.gx * 0.5, z = 0.62 + s.gz * 0.34, shut = e < 0.55; /* no half-shut look: that is bored, not sleepy */ b.visible = !shut; c.visible = shut; if (shut) this.on(c, x, z + (s.joy > 0 ? 0.05 : 0.1), 0.05, 1.3 * born, (s.joy > 0 ? 1.55 : -1) * born, s.joy > 0 ? -k * 0.1 : 0, 0.3); else this.on(b, x, z + (1 - e) * 0.12, 0.06, 1.2 * (1 + (1 - e) * 0.12), 1.32 * e, 0, 0.5); }
    this.on(this.nose, s.gx * 0.7 + s.itch * 0.1 + s.px * 0.15 * s.boop, 1.2 + s.gz * 0.44, 0.1 - 0.12 * s.boop, born * (1 + s.boop * 0.45), born * (1.15 - s.boop * 0.15), 0, 0.4);
    this.ears.forEach((m, i) => { const k = i ? 1 : -1, E = s.ear + (i ? s.er : s.el), f = cl((E + 1) / 2, 0, 1.1); m.position.set(k * 2.12 + s.gx * 0.2, hi(2.12, -1.95, s.puff) - 0.28 - (1 - born) * 2, -1.95); m.rotation.set(mix(1.1, -0.12, f), 0, -k * mix(1.15, 0.5, f)); });
    this.paws.forEach((m, i) => { const k = i ? 1 : -1, c = s.cuddle, tr = s.knead * max(0, sin(s.t * 9 + i * PI)), p = s.paw, x = k * mix(2.0, 1.78, c), z = mix(3.15, 2.5, c); m.visible = p > 0.03; m.quaternion.copy(this.qa).slerp(this.qb, c); m.position.set(x + s.gx * 0.2 * c, mix(-0.7, mix(0.62, 0.72, c), p) + 0.28 * tr + 0.7 * sin(cl(p) * PI) * (1 - c), z + 0.12 * tr); m.scale.setScalar(0.95); });
  }
  /** Asleep: the face in the stones smiles a little when somebody plants or tickles. */
  rest(t, calm) {
    const tp = this.tap, ta = tp ? t - tp.t : 9, rip = this.u.uRip.value; if (tp) rip.set(tp.x, tp.z, calm ? 0.12 : ta, (1 - cl(ta / 1.1)) * (calm ? 0.6 : 1)); else rip.w = 0;
    const smile = max(step(0, 0.3, this.twitch), tp ? step(0, 0.12, ta) * (1 - step(0.9, 1.3, ta)) : 0), s = this.s; if (s.on || s.twitch !== smile || this.stirred !== this.stir) { this.stirred = this.stir; s.on = s.puff = s.fl = 0; s.twitch = smile; this.set(s); }
  }
  look(a, t, calm, me) {
    const tp = this.tap?.big ? this.tap : null, ta = tp ? t - tp.t : 9, S = this.s, K = (n) => at(WAKE[n], a, calm), you = K('you'), miss = K('miss') * this.missing, d = me ? hypot(me.x, me.z) || 1 : 1, scr = K('scrunch'), shiver = calm ? 0 : scr * cl((WAKE.sneeze - a) * 9), boop = tp ? step(0, 0.08, ta) * (1 - step(0.75, 1.1, ta)) : 0, jig = calm ? 0 : boop * sin(ta * 24), bk = this.back(me), doze = K('cuddle');
    this.u.uRip.value.w = 0; this.u.uBlow.value.x = calm ? 0 : 0.05; S.t = t; S.on = cl((a - 0.42) / 0.55) * cl((13.4 - a) / 0.8); S.fl = cl(K('puff') * 1.7); S.boop = boop; S.px = tp?.px ?? 0; S.itch = shiver * sin(a * 34); S.scrunch = scr;
    S.puff = (calm ? min(1, K('puff')) : K('puff') + jig * 0.04 + S.itch * 0.02) * (1 + (calm ? 0 : 0.015 * sin(t * 2.2) + 0.035 * doze * sin(t * 3))); S.l = K('l') * (1 - boop); S.r = K('r') * (1 - boop); S.joy = boop > 0.2 ? 1 : K('joy'); S.wide = mix(K('wide'), 1, boop); S.open = mix(K('open'), 0.8, boop); S.ear = K('ear') + boop * 0.3; S.el = calm ? 0 : 0.08 * sin(t * 2.6) + jig * 0.25 + miss * 0.5; S.er = calm ? 0 : 0.08 * sin(t * 2.6 + 0.8) - jig * 0.25 - miss * 0.5;
    S.paw = K('paw'); S.cuddle = doze; S.knead = calm ? 0 : K('knead'); S.gx = mix(mix(K('gx'), me ? me.x / d * 0.5 : 0, you), -1.1, miss); S.gz = mix(mix(K('gz'), 0.2, you), -1, miss) - 0.7 * bk; S.twitch = 0; this.set(S);
    const h = K('hat'), hop = calm ? 0 : K('hop'); this.hat(h, 0.12, max(0, hi(0, HAT, S.puff) * h - 0.06 * h) + hop * 1.3, HAT, -0.1, 0.14 + (calm ? 0 : 0.03 * sin(t * 2.6)) + jig * 0.05, 0.36, 0.33, !calm && a < 0.5 ? sin(a * 45) * 0.03 : 0);
  }
}
