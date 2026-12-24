import * as THREE from 'three';
import { ink, outline } from '../ink.js';
import { Sib, Fur, coat, soft, at, pawShape, earShape, button, black, buttonShape, curveShape, mesh, ball, mergeGeometries, V, cl, mix, step, rnd, sin, cos, abs, min, max, exp, hypot, PI } from './fluff.js';
/** PEEP, the shy one. The middle of the round paving is a hat. Peep lifts it with the fountain on top, peeps out, ducks, peeps again, sees YOU, comes all the way up, waves, sneezes and hides.
 *  The lid lies on the old pattern and draws the same tiles, so asleep there is nothing to see but a few hairs in the gap. */
export const LID = 3.6, KEEP = 4.75; // KEEP: nobody stands closer than this while it is up
const RX = 3.3, RY = 1.72, RZ = 3.1, CY = 0.42, P = 2.35, TOP = CY + RY, FACE = -0.12; // a soft bun, widest near the ground
/** rise: how far the head is out (0 to 1). tip: the lid leans back, in radians. up: the face slides up the head, so that the eyes come first. gx, gy: where it looks; `you` mixes in the player. open: the eyes (above 1: wide). joy: eyes shut in happy arches (-1: asleep). grin, oh: the two open mouths. pink: the blush.
 *  paw: both paws on the edge. wave: one paw in the air. hop: the lid jumps off the head. fat: squashed flat (+) or stretched (-). lean: the head tilts. miss: the puzzled glance to the far upper left, at nobody. It is a clue: see design/world.md. missing = 0 leaves it out. */
export const WAKE = {
  secs: 12.2, sneeze: 8.6, wink: 4.8, you: 3.55, glance: [6.1, 6.9], aah: 7.2,
  rise: [[0.5, 0], [0.75, 0.2, 'out'], [1.05, 0.17], [1.35, 0.5, 'back'], [2.2, 0.48], [2.36, 0.12, 'in'], [2.95, 0.12], [3.45, 0.5], [3.7, 0.52], [3.9, 0.52], [4.25, 0.95, 'back'], [7.2, 0.95], [8.45, 1], [8.62, 0.66, 'out'], [8.9, 0.8], [9.25, 0.12, 'in'], [9.7, 0.12], [10.1, 0.46, 'out'], [10.75, 0.46], [11.1, 0, 'in']],
  tip: [[0.5, 0], [0.75, 0.08], [1.05, 0.08], [1.35, 0.17, 'back'], [2.2, 0.17], [2.36, 0.04, 'in'], [2.95, 0.04], [3.45, 0.17], [3.85, 0.17], [4.25, -0.06, 'back'], [7.2, -0.06], [8.5, 0.1], [9.2, 0.05], [9.7, 0.04], [10.1, 0.17, 'out'], [10.75, 0.17], [11.1, 0, 'in']],
  up: [[0, 0.66], [3.85, 0.64], [4.25, 0, 'out'], [8.45, 0], [8.62, 0.36, 'out'], [9.2, 0.62]],
  hop: [[0.05, 0], [0.16, 0.09, 'out'], [0.25, 0, 'in'], [0.34, 0.12, 'out'], [0.44, 0, 'in'], [4.2, 0], [4.36, 0.3, 'out'], [4.55, 0, 'in'], [8.58, 0], [8.8, 0.9, 'out'], [9.16, 0, 'in'], [11.1, 0], [11.22, 0.16, 'out'], [11.34, 0, 'in']],
  fat: [[4, 0], [4.18, -0.1], [4.38, 0.1], [4.6, -0.03], [4.8, 0], [7.2, 0], [8.45, -0.08], [8.62, 0.2, 'out'], [8.95, 0]],
  gx: [[1.35, 0], [1.5, 0], [1.58, -1, 'out'], [1.86, -1], [1.96, 1, 'out'], [3.45, 0.6], [3.55, 0, 'out']],
  gy: [[0, 0], [7.2, 0], [8.4, 0.7]],
  you: [[3.4, 0], [3.55, 1, 'out'], [7.2, 1], [7.6, 0], [9.9, 0], [10.1, 1]],
  open: [[0, 1], [1.7, 1], [1.74, 0], [1.8, 1], [2.05, 1], [2.12, 1.2, 'out'], [2.4, 1], [3.1, 0.9], [3.5, 1], [3.6, 1.2, 'back'], [4.15, 1.1], [5.95, 1.05], [7.4, 1], [7.7, 1.1]],
  joy: [[0, 0], [4.28, 0], [4.3, 1], [5.3, 1], [5.32, 0], [7.85, 0], [7.87, 1], [8.95, 1], [8.97, 0], [10.45, 0], [10.47, -1]],
  grin: [[4.25, 0], [4.4, 1, 'back'], [5.85, 1], [6, 0]],
  oh: [[3.55, 0], [3.65, 0.5, 'back'], [4.1, 0.45], [4.22, 0], [6.1, 0], [6.2, 0.35], [6.85, 0.35], [6.95, 0], [7.2, 0], [7.5, 0.5, 'out'], [7.75, 0.3], [8.1, 0.85, 'out'], [8.25, 0.6], [8.5, 1.2, 'out'], [8.56, 1.25], [8.62, 0.25], [8.9, 0]],
  pink: [[0, 0.7], [3.55, 0.7], [3.9, 1.2], [7, 1], [8.9, 1.3]],
  paw: [[0.55, 0], [0.78, 1, 'back'], [10.75, 1], [10.95, 0, 'in']],
  wave: [[4.55, 0], [4.78, 1, 'back'], [5.75, 1], [6, 0]],
  lean: [[4.5, 0], [4.8, 0.09], [5.8, 0.07], [6.1, -0.08], [6.9, -0.08], [7.2, 0]],
  miss: [[6.1, 0], [6.22, 1, 'out'], [6.78, 1], [6.9, 0, 'out']],
};
/** What the townspeople do until which second (crowd.js), and when they hop: [second, height]. */
export const BEATS = { secs: 12.2, sneeze: 8.6, open: 4.3, aah: 7.2, list: [['big', 4.25], ['you', 3.55], ['wink', 4.8], ['aah', 7.2], ['sneeze', 8.6]], acts: [[0.6, ''], [1.4, 'peer'], [2.3, 'love'], [3.4, 'where'], [4.35, 'me'], [6.2, 'wave'], [7.1, 'glance'], [7.5, 'love'], [8.6, 'nose'], [9.9, 'cheer'], [11.4, 'wave']], hops: [[1.4, 0.35], [4.3, 0.55], [4.95, 0.45], [9.6, 0.3]] };

const front = (x, y, o, n) => { const a = abs(x / RX) ** P, b = abs((y - CY) / RY) ** P, z = RZ * max(0.02, 1 - a - b) ** (1 / P); o.set(x, y, z); n.set(Math.sign(x) * abs(x / RX) ** (P - 1) / RX, Math.sign(y - CY) * abs((y - CY) / RY) ** (P - 1) / RY, (z / RZ) ** (P - 1) / RZ).normalize(); return o; };
/** The same head seen from its middle: a is the way round (0 is the front), y the height. */
const round = (a, y, o, n) => { const b = max(0.02, 1 - abs((y - CY) / RY) ** P) ** (1 / P), s = sin(a), c = cos(a), k = b / (abs(s / RX) ** P + abs(c / RZ) ** P) ** (1 / P), x = s * k, z = c * k; o.set(x, y, z); n.set(Math.sign(x) * abs(x / RX) ** (P - 1) / RX, Math.sign(y - CY) * abs((y - CY) / RY) ** (P - 1) / RY, Math.sign(z) * abs(z / RZ) ** (P - 1) / RZ).normalize(); return o; };
function head() {
  const f = new Fur((y) => step(-0.7, 0.75, y)), s = new THREE.SphereGeometry(1, 44, 26), p = s.attributes.position, q = s.attributes.normal, c = V(), n = V(), k = V();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = (abs(x / RX) ** P + abs(y / RY) ** P + abs(z / RZ) ** P) ** (-1 / P); p.setXYZ(i, x * r, CY + y * r, z * r); k.set(Math.sign(x) * abs(x * r / RX) ** (P - 1) / RX, Math.sign(y) * abs(y * r / RY) ** (P - 1) / RY, Math.sign(z) * abs(z * r / RZ) ** (P - 1) / RZ).normalize(); q.setXYZ(i, k.x, k.y, k.z); } f.body(s);
  // cheeks and back: tufts combed outwards and down
  for (const [y, N, len, from] of [[1.75, 11, 0.62, 1.05], [1.2, 13, 0.78, 1.0], [0.6, 13, 0.84, 0.98], [0, 13, 0.72, 0.95]]) for (let i = 0; i < N; i++) { const a = mix(from, 2 * PI - from, i / (N - 1)), h = i * 3.1 + y * 7; round(a, y + (rnd(h) - 0.5) * 0.16, c, n); const out = sin(a) > 0 ? 1 : -1; k.set(out * 0.55 * abs(cos(a)) + sin(a) * 0.4, y > 1 ? -0.35 : -0.75, cos(a) * 0.35 - 0.25).normalize(); f.tuft(c.clone(), n.clone(), k.clone(), len * (0.85 + 0.35 * rnd(h + 2)), 0.27, h, { up: 0.9 }); }
  return f.done();
}
/** The fringe that the hat squashes on to the forehead: swept to one side from a parting. It slips up under the hat while only the eyes peep out. */
function fringe() {
  const f = new Fur(() => 0.35), c = V(), n = V(); for (let i = 0; i < 7; i++) { const x = -1.55 + i * 0.52, s = x < -0.6 ? -1 : 1, y = 1.66 - abs(x) * 0.05; front(x, y, c, n); f.tuft(c.clone(), V(n.x * 0.3, 0.1, 1).normalize(), V(s * (0.55 + 0.25 * abs(x)), -1, 0.8).normalize(), [0.55, 0.6, 0.55, 0.8, 0.7, 0.6, 0.5][i], 0.25, i * 2.3, { K: 6, M: 6, up: 1, sink: -0.02 }); } return f.done();
}

export default class Peep extends Sib {
  constructor(W, o) {
    super(W, o, BEATS); const u = Object.assign(this.u, { uFace: { value: new THREE.Vector4(0, 0, 1, 0) }, uC: W.u.uC });
    // the hat: the same tiles as the floor, with a thick rim
    this.hatM = mesh(new THREE.LatheGeometry([[0.01, 0], [1.2, 0], [2.4, 0], [3.4, 0], [3.55, -0.03], [LID, -0.12], [LID, -0.34], [3.5, -0.44], [0.01, -0.44]].map((p) => new THREE.Vector2(...p)).reverse(), 60), ink('#fff', { key: 'hat', noRim: true, uniforms: { uC: W.u.uC }, decl: 'uniform vec3 uC;', paint: 'if(vRest.y>-.06){float R=length(vRest.xz),an=atan(vRest.z,vRest.x);base=mix(uPaper,uC,step(0.,sin(an*16.+floor(R*1.1)*1.57)));if(abs(R-3.6)<.07)base=uInk;}else base=vRest.y>-.36?mix(uPaper,vec3(.93,.66,.5),step(.5,fract(atan(vRest.z,vRest.x)*7.64))*.45+.2):vec3(.55,.3,.38);flatten_=max(flatten_,step(vRest.y,-.36));' })); this.hatM.castShadow = false; this.hatG = new THREE.Group(); this.hatG.add(outline(this.hatM, 0.034));
    // the warm hollow under it, and a shadow of its own (the town's shadows stand still)
    this.hole = mesh(new THREE.CircleGeometry(LID + 0.06, 56).rotateX(-PI / 2), ink('#fff', { key: 'hollow', noRim: true, paint: 'float r=length(vRest.xz);base=mix(vec3(.62,.3,.42),vec3(.36,.15,.32),smoothstep(3.5,2.9,r));if(r>3.56)base=uInk;flatten_=1.;' }), 0, 0.012); this.hole.castShadow = false;
    this.dim = mesh(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#5a2b5c', transparent: true, opacity: 0.3, depthWrite: false }), -0.35, 0.02, 0.1); this.dim.castShadow = this.dim.receiveShadow = false;
    // hairs in the gap: the only thing that gives it away
    const w = new Fur(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.4 * rnd(i), s = sin(a), c = cos(a); w.tuft(V(s * 3.55, 0, c * 3.55), V(0, 1, 0), V(s + c * (rnd(i + 3) - 0.5), 0.45, c - s * (rnd(i + 3) - 0.5)).normalize(), 0.34, 0.1, i, { K: 4, sink: 0.03 }); } this.hairs = coat(w.done(), u, { key: 'hairs', w: 0.018, push: 0.02 });
    this.head = new THREE.Group(); this.head.rotation.order = 'YXZ';
    this.fur = coat(head(), u, { key: 'peep', decl: 'uniform vec4 uFace;', w: 0.036, paint: `vec3 q=vRest;if(q.z>0.&&length(vNo)>0.){vec2 f=q.xy-uFace.xy;if(q.z>1.){float cr=q.y+.1*sin(q.x*5.);if(cr>1.36&&uFace.w>.5)base=mix(base,vec3(1.,.76,.72),.6);
      vec2 b=vec2((abs(f.x)-1.84)/.46,(f.y-.56)/.29);float bl=length(b);if(bl<1.)base=mix(base,vec3(1.,.36,.4),(bl<.72?.8:.45)*min(1.2,uFace.z));}
      vec2 g=q.xy*vec2(1.05,1.5)+vec2(0.,q.x*.15);vec2 id=floor(g),c=fract(g)-.5;float h=hh(id+3.);c-=vec2(h-.5,hh(id+9.)-.5)*.5;if(h>.45&&q.y<1.25&&(abs(f.x)>2.2||f.y<.0)){for(int i=-1;i<2;i++){float k=float(i),x=c.x-k*.1-k*c.y*.2;if(c.y>-.13&&c.y<.12-.05*abs(k)&&abs(x)<.02*(1.2+c.y*4.))base=vec3(.93,.6,.57);}}}` });
    this.bang = coat(fringe(), u, { key: 'peep-fringe', w: 0.026, push: 0.015 }); const eg = earShape(); this.ears = [-1, 1].map((s) => { const m = coat(eg, u, { key: 'ear', w: 0.032, push: 0.1 }); m.position.set(s * 2.55, 1.2, 0.35); m.rotation.set(0.1, s * 0.25, -s * 1.05); m.scale.setScalar(1.05); return m; }); this.head.add(this.fur, this.bang, ...this.ears);
    const dark = black(), one = (g, m) => { const o = soft(mesh(g, m)); this.head.add(o); return o; }, bg = buttonShape(), cg = curveShape(), bm = button();
    this.eyes = [-1, 1].map((s) => [one(bg, bm), one(cg, dark), s]);
    this.nose = one(ball(0.21, 16, 11).scale(1.2, 0.82, 0.62), ink('#ff7f92', { key: 'sib-nose', noRim: true, paint: 'if(length((vRest.xy-vec2(-.07,.07))*vec2(.7,1.))<.05)base=vec3(1.,.93,.92);flatten_=1.;' })); outline(this.nose, 0.014);
    const m = [-1, 1].map((s) => new THREE.TorusGeometry(0.13, 0.04, 6, 12, PI).rotateZ(PI).translate(s * 0.13, 0, 0)); this.smile = one(mergeGeometries([...m, ball(0.04, 6, 5).translate(-0.26, 0, 0), ball(0.04, 6, 5).translate(0.26, 0, 0)]), dark);
    const wet = (key, r) => ink('#fff', { key, noRim: true, side: 2, paint: `base=${r};flatten_=1.;` }), sh = new THREE.Shape(); sh.moveTo(-0.36, 0.1); sh.quadraticCurveTo(0, 0.03, 0.36, 0.1); sh.bezierCurveTo(0.4, -0.3, 0.17, -0.46, 0, -0.46); sh.bezierCurveTo(-0.17, -0.46, -0.4, -0.3, -0.36, 0.1);
    this.grin = one(new THREE.ShapeGeometry(sh, 12), wet('grin', 'length(vRest.xy-vec2(0.,-.42))<.23?vec3(1.,.5,.55):vec3(.45,.1,.24)')); this.oh = one(new THREE.CircleGeometry(0.24, 22), wet('oh', 'length(vRest.xy-vec2(0.,-.2))<.15?vec3(1.,.5,.55):vec3(.45,.1,.24)'));
    const pg = pawShape(); this.paws = [-1, 1].map((s) => { const o = coat(pg, u, { key: 'paw', w: 0.034, push: 0.1 }); o.rotation.order = 'YXZ'; o.userData.s = s; return o; });
    this.g.add(this.dim, this.hole, this.hairs, this.head, ...this.paws, this.hatG); this.solid = [this.nose, this.fur, this.hatM, ...this.paws]; this.set({}); this.jelly = 0;
  }
  tickles(x, z) { return hypot(x, z) < LID; }
  spot(h) { if (h) return h.at; if (!this.awake) { const p = this.tap, r = p ? hypot(p.x, p.z) || 1 : 1; return p ? V(p.x / r * LID, 0.2, p.z / r * LID) : V(0, 0.2, LID); } return this.nose.getWorldPosition(V()); }
  winkAt() { return V(2.6, 3, 2); }
  /** Fluff pushes softly: nobody stands in the hollow while the head is out. */
  push(x, z, o) { const r = hypot(x, z) || 1, R = max(r, mix(r, KEEP, step(0.02, 0.4, this.puff))); o.x = x / r * R; o.y = 0; o.z = z / r * R; return R > r; }
  /** Put it into one exact state. Everything the picture needs comes in here. */
  set({ rise = 0, tip = 0, up = 0, hop = 0, fat = 0, gx = 0, gy = 0, open = 1, joy = 0, grin = 0, oh = 0, pink = 0.8, paw: pw = 0, wave = 0, swing = 0, lean = 0, turn = 0, cheek = 0, shake = 0, blow = 0, drag = 0, back = 0, boop = 0, px = 0 }) {
    const out = rise > 0.004, H = this.head, a = this.a_ ||= V(), n = this.n_ ||= V(); this.puff = cl(rise); H.visible = this.dim.visible = out; this.hole.visible = out || hop > 0.02; this.u.uBlow.value.set(blow, drag);
    const full = step(0.6, 1, rise), w = mix(0.84, 1, step(0.3, 1, rise)) * (1 + fat * 0.5), h = 1 - fat; H.scale.set(w, h, w); H.position.set(shake * 0.05, (cl(rise, 0, 1.2) - 1) * TOP * h, 0); H.rotation.set((-0.06 - 0.42 * back) * full, turn, lean); this.dim.scale.setScalar(max(0.01, mix(3.3, 4.2, step(0.1, 0.9, rise)) * (1 + fat * 0.4)));
    // the hat and the fountain on it
    const y = max(0.022, H.position.y + (TOP - 0.02) * h + 0.24 * cl(rise * 5) - 0.22 * full) + hop, small = mix(1, 0.7, step(0.05, 0.7, rise)), q = this.hatG; q.position.set(-lean * 2.2 + shake * 0.04, y, -0.25 * rise - 0.9 * back * full); q.rotation.set(-tip - (0.05 + 0.5 * back) * full, 0, lean * 1.25 + shake * 0.02 + (hop > 0.02 && !out ? sin(hop * 30) * 0.012 : 0)); q.scale.set(small, 1, small);
    if (this.fountain && (this.awake || hop > 0.001 || this.moved)) { this.moved = this.awake || hop > 0.001; const f = this.fountain, sq = step(0.05, 0.7, rise), j = this.jelly; if (!this.moved) this.home(); else { f.position.copy(q.position); if (!out && hop < 0.02) f.position.y = hop; const sx = small * (1 + 0.05 * sq), sy = mix(1, 0.36, sq) * (1 + min(0.35, hop * 0.3)); f.rotation.set(q.rotation.x + j * 0.5, 0, q.rotation.z + j); f.scale.set(sx, sy, sx); if (this.star) { const k = mix(1, 0.72, sq); this.star.scale.set(k, k * sx / sy, k); this.star.position.y = mix(3.2, 2.85, sq); } } }
    // the face: things that slide over the head
    this.bang.position.set(0, up * 0.5, -up * 0.5); this.bang.scale.y = 1 - up * 0.5; this.bang.visible = up < 0.3; for (const e of this.ears) e.visible = rise > 0.72; const fx = gx * 0.34, fy = FACE + up + gy * 0.2, put = (o, x, yy, off, sx = 1, sy = 1, r = 0) => { front(x, yy, a, n); o.position.copy(a).addScaledVector(n, off); o.quaternion.setFromUnitVectors(FORE, n); o.rotateZ(r); o.scale.set(sx, sy, 1); };
    this.u.uFace.value.set(fx * 0.8, fy, pink, up < 0.3 ? 1 : 0); const wide = min(1.25, max(0.001, open)), shut = joy !== 0 || open < 0.12, seen = rise > 0.2, big = 1 + 0.12 * max(0, wide - 1) * 4;
    for (const [b, c, s] of this.eyes) { b.visible = seen && !shut; c.visible = seen && shut; if (b.visible) put(b, s * 1.24 + fx, 1.04 + fy, 0.04, big, wide * 1.02); else if (c.visible) put(c, s * 1.24 + fx, 1.04 + fy, 0.07, 1.1, joy > 0 ? 1.1 : -0.62, joy > 0 ? s * -0.12 : 0); }
    put(this.nose, fx * 1.1 + px * 0.1 * boop, 0.82 + fy + oh * 0.05, 0.07 - 0.1 * boop, 1 + oh * 0.12 + 0.55 * boop, 1 + oh * 0.12 - 0.2 * boop); const g_ = grin > 0.05, clear = H.position.y + (0.45 + fy) * h > 0.02, o_ = oh > 0.05 && !g_ && clear; this.smile.visible = seen && clear && !g_ && !o_; this.grin.visible = seen && g_; this.oh.visible = seen && o_; this.nose.visible = seen;
    if (g_) put(this.grin, fx, 0.55 + fy, 0.09, 1.1, 1.05 * grin); else if (o_) put(this.oh, fx, 0.44 + fy, 0.09, 0.55 + oh * 0.55, 0.6 + oh * 0.6); else put(this.smile, fx, 0.6 + fy, 0.05, 1.1, 1.1);
    // paws: on the edge, on the cheeks, or one in the air
    for (const o of this.paws) { const s = o.userData.s, k = s > 0 ? wave : 0, c = cheek * (1 - k); o.visible = pw > 0.03; if (!o.visible) continue; const e = mix(-1.1, 0.36, pw); o.position.set(mix(mix(s * mix(2.35, 2.1, full), s * (2.55 + 0.5 * sin(swing * 0.38)), k), s * 1.95, c) - lean * 0.6, mix(mix(e, 1.95, k), 0.75, c), mix(mix(3.4, 2.5, k), 3.1, c)); o.rotation.set(mix(mix(1.3, 0.05, k), 0.1, c), mix(mix(s * -0.1, 0, k), s * -0.3, c), mix(0, -0.22 - swing * 0.34, k) + s * 0.5 * c); o.scale.setScalar(0.98); }
  }
  /** Asleep it breathes: the hairs move, and every few seconds the lid lifts by a finger. */
  rest(t, calm) {
    const tp = this.tap, ta = tp ? t - tp.t : 9, br = calm ? 0 : max(0, sin(t * 1.15)) ** 3 * (0.012 + 0.03 * this.stir), giggle = tp ? abs(sin(ta * (calm ? 4 : 13))) * (1 - cl(ta / 1.1)) * (calm ? 0.05 : 0.17) : 0; this.jelly = calm ? 0 : sin(t * 27) * 0.02 * (this.twitch + (tp ? 1 - cl(ta) : 0));
    const hop = br + giggle + (calm ? 0 : abs(sin(this.twitch * 9)) * this.twitch * 0.1); this.set({ hop: hop < 0.002 ? 0 : hop, blow: (calm ? 0 : 0.07) * (0.6 + this.stir) });
  }
  look(a, t, calm, me) {
    const dt = this.dt, tp = this.tap?.big ? this.tap : null, ta = tp ? t - tp.t : 9, K = (n) => at(WAKE[n], a, calm), you = K('you'), miss = K('miss') * this.missing, tick = calm ? 0 : cl((a - 7.2) / 1.2) * cl((8.5 - a) * 8), shake = sin(a * 57) * (tick * 0.7 + (!calm && a > 2.4 && a < 2.95 ? 0.35 : 0)), rise = K('rise'), bk = this.back(me);
    const vel = dt > 0 ? cl((rise - (this.was ?? rise)) / dt, -6, 6) : 0; this.was = rise; this.pull = mix(this.pull || 0, vel, 1 - exp(-dt * 12)); this.jelly = calm ? 0 : sin(a * 9) * (0.018 + 0.012 * min(3, abs(this.pull)));
    const s = { rise, tip: K('tip'), up: K('up'), hop: K('hop') * (calm ? 0.25 : 1), fat: K('fat') * (calm ? 0.3 : 1), gx: mix(K('gx'), me ? cl(me.x / 5, -1, 1) : 0, you), gy: mix(K('gy'), me ? cl(-(me.z - 6) * 0.07, -0.25, 0.3) : 0, you), open: K('open'), joy: Math.sign(Math.round(K('joy'))), grin: K('grin'), oh: K('oh'), pink: K('pink'), paw: K('paw'), wave: K('wave'), swing: calm ? 0 : sin((a - 4.7) * 13), lean: K('lean'), shake, blow: calm ? 0 : 0.07, drag: calm ? 0 : cl(-this.pull * 0.05, -0.22, 0.22), back: bk };
    s.turn = s.gx * 0.13; if (miss > 0) { s.gx = mix(s.gx, -1.3, miss); s.gy = mix(s.gy, 0.4, miss); s.turn = mix(s.turn, -0.2, miss); }
    if (!calm && s.rise > 0.9 && a < 7.2) s.fat += sin(a * 3.4) * 0.012; if (a > 5.6 && a < 5.7) s.open = 0;
    if (tp) { const e = step(0, 0.1, ta) * (1 - step(0.85, 1.15, ta)); s.fat += calm ? 0 : exp(-ta * 5) * cos(ta * 19) * 0.12; s.hop += calm ? 0 : max(0, sin(cl(ta / 0.42) * PI)) * 0.22; s.boop = step(0, 0.06, ta) * (1 - step(0.16, 0.4, ta)); s.px = tp.px; if (e > 0.4) { s.joy = 1; s.grin = max(s.grin, e); s.oh = 0; } s.pink = mix(s.pink, 1.5, e); s.cheek = e; s.wave *= 1 - e; s.lean += e * 0.05 * sin(ta * 11) * (calm ? 0 : 1); }
    this.set(s);
  }
}
const FORE = V(0, 0, 1);
