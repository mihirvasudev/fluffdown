import * as THREE from 'three';
import { ink, outline } from './ink.js';
import { mesh, grp, ball, tor, lathe, shape } from './avatar.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Lump } from './townworld.js';
import { PALETTES } from './world.js';
import { thing, clearThings, HOME } from './things.js';
import { spring } from './pots.js';
import { XMAS } from './xmas.js';
import { SNOW, cap, flakes, frost } from './winter.js';
/** Your own floating island at dusk: one round room in the husk of a seed, soil for four pots (src/pots.js), and far below the soft fur of the giant with the town twinkling on it. Same drawing kit, same camera as the square. */
const { sin, cos, PI, abs, max, min, exp, sqrt, floor } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), rnd = (s) => { const x = sin(s * 127.1) * 43758.5453; return x - Math.floor(x); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
/** An ink from the paint box, as GLSL. */
const c3 = (h) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(3)},${c.g.toFixed(3)},${c.b.toFixed(3)})`; };
const box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 1, r);
const DARK = '#241c2b', PAPER = '#fff1d6', GOLD = '#ffc91f', RED = '#f4402c', WOOD = '#c98b5a', PLUM = '#7b4bd1', LEAF = '#5fc05a', STEM = '#3f9e4d';
PALETTES.dusk ||= { sky: '#5b45bd', sky2: '#3a2a92', sun: '#ffe3b0', cloud: '#8f74dc', far: '#5b4bb5', near: '#2c1c5e', a: '#0fa398', b: '#f4402c', c: '#ffc91f', floor: '#ffd9a8', floor2: '#f9bd86', shade: '#7f62b4' };
/** Where the island ends, where you may not walk, and the room. */
export const RX = 4.35, RZ = 5.9, MIDZ = 0.35, ROOM = { x: 0, z: -2.35, r: 2.95 }, H = 0.14;
/** The twelve places. On the floor from left to right: step, seat, lamp, stage, nook. [x, y, z, turn, size] */
export const PLACE = { step: [-2.7, 0, 1.45, 0.35, 0.9], seat: [-1.9, H, -1.7, 0.55, 1], lamp: [-1.75, H, -3.95, 0.2, 1], stage: [0.1, H, -4.45, -0.05, 1], nook: [1.85, H, -3.0, -0.42, 0.92], table: [2.1, H, -0.95, -0.4, 0.95], rug: [-0.1, H, -2.0, 0, 1], wall: [-2.17, 1.76, -3.78, 0.82, 0.85], hang: [3.05, 2.8, -2.25, -0.25, 0.95], window: [1.25, 1.95, -4.95, -0.4, 0.8], shelf: [2.62, 1.5, -2.95, -1.0, 0.72], lawn: [2.2, 0, 1.75, -0.2, 1] };
/** Four pots in one row, so that one movement does them all. */
export const POTS = [-2.25, -0.75, 0.75, 2.25].map((x) => [x, 4.35 - x * x * 0.045]);
/** The door on the island: its foot. */
export const DOORAT = [-3.02, 0.42];
export const SOLID = [[-3.0, 0.35, 0.45], ...POTS.map(([x, z]) => [x, z, 0.52]), [2.2, 1.75, 1.05], [-1.9, -1.7, 0.75], [-1.75, -3.95, 0.5], [0.1, -4.45, 0.8], [1.85, -3.0, 1.0], [2.1, -0.95, 0.45]];
const still = (o) => { o.traverse((m) => { m.castShadow = false; }); return o; }, inked = (o, w = 0.022) => still2(outline(o, w)), still2 = (o) => { o.traverse((m) => { if (m.userData.hull) m.castShadow = false; }); return o; };
const eyes = (k, x, y, z, w = 0.16, s = 1) => { for (const q of [-1, 1]) k.add(ball(0.05 * s, 8, 7).scale(1, 1.35, 0.45), DARK, x + q * w, y, z).add(ball(0.017 * s, 5, 4), '#ffffff', x + q * w + 0.015, y + 0.03 * s, z + 0.022 * s); return k; }, nap = (k, x, y, z, w, r = 0.055, t = 0.016) => { for (const q of [-1, 1]) k.add(tor(r, t, 8, PI).rotateZ(PI), DARK, x + q * w, y, z); return k; };

/** What stands where when all twelve have come home. FIRST is a nice early evening with six. */
export const ALL = { step: 'beach-ghost', seat: 'jelly-armchair', lamp: 'disco-lamp', stage: 'puddle-piano', nook: 'tuck-in-bed', table: 'hothead-toaster', rug: 'grumble-rug', wall: 'cuckoo-chop', hang: 'yawning-moon', window: 'fish-window', shelf: 'huffy-kettle', lawn: 'trampomelon' };
export const FIRST = { seat: 'jelly-armchair', lamp: 'disco-lamp', stage: 'puddle-piano', nook: 'tuck-in-bed', hang: 'yawning-moon', lawn: 'trampomelon' };

// ---- the island itself ----
/** How high the crooked rim of the wall is, at step i of 60 round it. */
const crest = (i) => { const q = (i / 60 - 0.5) * 2; return 1.13 + 0.05 * sin(i * 1.05) + 0.045 * abs(sin(i * 0.52)) - 0.62 * abs(q) ** 7 - 0.05 * q; }, A = 1.93;
/** At Christmas: snow lies along a crooked edge like icing, w thick and h high, and drips on both sides, n times. at(0..1): the edge itself, what is up there, and what is to the side. */
function icing(at, n, w, h, drip) {
  const M = n * 4, p = [], ix = []; for (let i = 0; i <= M; i++) { const s = i / M, u = i / 4, e = sqrt(max(0, 1 - abs(2 * s - 1) ** 12)), d = (q) => -drip * (0.12 + (0.25 + 0.9 * rnd(floor(u) + q)) * sqrt(abs(sin((u + q * 0.13) * PI)))), [P, U, S] = at(s), t = h * (0.85 + 0.3 * rnd(floor(i / 4))); [[-w * 0.94, d(3)], [-w, 0.02], [-w * 0.6, t * 0.8], [0, t], [w * 0.6, t * 0.8], [w, 0.02], [w * 0.94, d(8)]].forEach(([x, y], j) => { for (let c = 0; c < 3; c++) p.push(P[c] + S[c] * x * e + U[c] * y * e); if (i && j) { const a = i * 7 + j, b = a - 7; ix.push(b - 1, b, a - 1, a - 1, b, a); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** The room: the husk of the very first seed. Warm paper inside, coral skin outside, a crooked rim where it cracked open. */
function husk() {
  const r = ROOM.r, out = [[r + 0.12, -0.05], [r + 0.34, 0.7], [r + 0.36, 1.5], [r + 0.16, 2.45]], inn = [[r - 0.1, 2.45], [r + 0.06, 1.5], [r + 0.06, 0.7], [r - 0.06, -0.05]], n = 60, prof = [...new THREE.SplineCurve(out.map((p) => new THREE.Vector2(...p))).getPoints(9), ...new THREE.SplineCurve(inn.map((p) => new THREE.Vector2(...p))).getPoints(9)], M = prof.length, pos = [], idx = [], rest = [];
  for (let i = 0; i <= n; i++) { const a = PI - A + i / n * 2 * A, top = crest(i); prof.forEach((p, j) => { pos.push(sin(a) * p.x, p.y * (p.y > 0 ? top : 1), cos(a) * p.x); rest.push(a - PI, p.y / 2.45, j < M / 2 ? 0 : 1); }); if (i < n) for (let j = 0; j < M; j++) { const u = i * M + j, v = i * M + (j + 1) % M; idx.push(u, u + M, v, v, u + M, v + M); } }
  const cap = (i, f) => { for (let j = 0; j < M / 2 - 1; j++) { const a = i * M + j, b = a + 1, c = i * M + M - 1 - j, d = c - 1; f ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); } }; cap(0, true); cap(n, false); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('rest', new THREE.Float32BufferAttribute(rest, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the empty places show their shape, so that you see at once what could go there
  return mesh(g, ink('#fff', { key: 'husk', rest: true, noRim: true, side: 2, paint: `if(vRest.z>.5){float a=vRest.x*2.95,y=vRest.y*2.45;float s=fract(a/.62);base=mix(${c3('#ffd9a0')},${c3('#ffc488')},step(.5,s));vec2 q=vec2(s*.62-.155,mod(y+floor(a/.62)*.31,.62)-.31);if(s<.5&&abs(length(q*vec2(1.,1.6))-.06)<.02)base=${c3('#f08a6a')};if(y<.34)base=${c3('#b8506a')};if(abs(y-.36)<.035)base=uPaper;
    vec2 w=vec2(a-2.35,y-1.66);vec2 k=abs(w);if(max(k.x,k.y)<.36&&max(k.x,k.y)>.31&&fract((k.x>k.y?w.y:w.x)*6.)<.6)base=${c3('#c25a5a')};if(length(w-vec2(0.,.24))<.04)base=uInk;}
    else if(vRest.z<.02){base=step(0.,sin(vRest.x*11.+sin(vRest.y*5.)*.5))>.5?${c3('#ff7d74')}:${c3('#e85c6c')};}else base=uPaper;` }), ROOM.x, 0.1, ROOM.z);
}
/** Far below: rows of soft fur like a sleeping sea, and the whole town on it, as big as it really is. */
function below(W) {
  const g = new THREE.Group(), fur = new THREE.PlaneGeometry(560, 330, 40, 26).rotateX(-1.5708), p = fur.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, sin(x * 0.035 + 1) * 2.2 + cos(z * 0.05 + x * 0.02) * 2 - (x * x + (z + 10) ** 2) * 0.00022); } fur.computeVertexNormals();
  const m = mesh(fur, ink('#fff', { key: 'fur', noRim: true, uniforms: { uHush: { value: W.calm ? 1 : 0 }, uTown: g.userData.at = { value: new THREE.Vector2() } }, decl: 'uniform float uHush;uniform vec2 uTown;', paint: `vec2 p=vRest.xz;float br=uHush>.5?0.:sin(uTime*.55+p.x*.02)*.35;float far=smoothstep(45.,-120.,p.y);
    vec3 lo=mix(${c3('#46349a')},${c3('#b45a98')},far),mi=mix(${c3('#5d49b6')},${c3('#d9799b')},far),hi=mix(${c3('#8d78dc')},${c3('#ffb09c')},far);
    // long soft locks, combed towards you, never quite the same way: every row lies on the one behind it and ends in three thin, pale tips
    float sz=mix(7.6,12.,far),turn=sin(p.x*.031+p.y*.02)*1.1+sin(p.x*.013-p.y*.037+2.)*.8;vec2 q=vec2(p.x+turn*p.y*.09+sin(p.y*.045)*7.,p.y+br*2.+sin(p.x*.07)*2.+nn(p*.13)*13.+nn(p*.31)*4.)/sz;float v=q.y*1.1,row=floor(v);base=lo;
    for(int k=0;k<2;k++){float r=row-float(k),x=q.x+mod(r,2.)*.5+(hh(vec2(r,3.))-.5)*.6,id=floor(x);float ran=hh(vec2(id,r)),t=v-r,f=x-id-.5;float sway=(ran-.5)*.42*t*t*.5;float g=f-sway*(.5-abs(f))*2.;float n3=g*3.2+ran*.4,st=1.-abs(fract(n3)-.5)*2.,L=.98+ran*.28+st*.42*(1.-abs(g)*.9);if(t<L){float u=t/L;base=mix(lo,mi,smoothstep(.2,.62,u));float tip=L-t;if(tip<.42*st+.06&&u>.45)base=mix(mi,hi,.42);if(tip<.17*st)base=mix(mi,hi,.85);if(st<.09&&u>.62)base=mix(lo,mi,.35);}}
    float d=length((p-uTown)/vec2(36.,23.));if(d<1.25&&length(fract(p*mat2(.45,-.3,.3,.45))-.5)<(1.25-d)*.75)base=mix(base,${c3('#ffb87a')},.7);flatten_=1.;` }), 0, 0, FURZ); m.castShadow = m.receiveShadow = false; g.add(m);
  const t = new Lump(), add = (geo, c, x, y, z) => t.add(geo, c, x, y, z); add(cyl(1, 1, 1.4, 44).scale(25, 1, 13.4), XMAS ? SNOW : '#4fa36a', 0, -0.3, 0); add(cyl(1, 1, 1.4, 44).scale(22.6, 1, 11.4), '#ffcf9a', 0, 0, 0); add(cyl(5.2, 5.2, 0.3, 30), XMAS ? RED : GOLD, 0, 0.75, 0); add(cyl(3.7, 3.7, 0.3, 26), PAPER, 0, 0.9, 0);
  if (XMAS) { for (const [r, y] of [[2.9, 2.6], [2.3, 4.2], [1.6, 5.6]]) add(new THREE.ConeGeometry(r, 2.6, 14), '#15a07c', 0, y); add(ball(0.75, 8, 6), '#fff0a0', 0, 7.2); } else add(cyl(2.3, 2.3, 1, 20), '#4fc3e8', 0, 0.9, 0); add(cyl(3.3, 3.3, 0.3, 22), '#ff5fae', -9.5, 0.75, -4.6); add(box(7, 0.3, 5, 0.1), '#2f7fe0', 10.2, 0.75, -4.4); add(cyl(3.6, 3.6, 0.3, 20), '#8a5fe0', -17.6, 0.75, -3.4); add(cyl(3.3, 3.3, 0.4, 8), RED, 18, 0.75, -2.6);
  for (const [x, z, w, h, a, b] of [[-23, -6, 5, 7, '#ffb84d', '#8f2438'], [-13.5, -12.4, 5.4, 6.4, '#ff8f7a', '#27307f'], [-6.5, -13.5, 6, 7.4, '#7fd6c8', '#4a2354'], [0.2, -13.2, 5, 5.6, '#b9a4f2', '#4a2354'], [6.6, -13.6, 5.6, 8.2, '#ff8f7a', '#27307f'], [13.2, -12.6, 5, 6.2, '#ffd76a', '#8f2438'], [22.6, -7, 5, 7.4, '#b9a4f2', '#4a2354']]) { add(box(w, h, 4, 0.1), a, x, h / 2, z); add(box(w + 0.8, 0.9, 4.8, 0.2), b, x, h + 0.3, z); if (XMAS) add(box(w + 1, 0.6, 5, 0.25), SNOW, x, h + 0.95, z); for (let i = -1; i < 2; i += 2) for (let j = 0; j < 2; j++) add(box(1.2, 1.5, 0.3, 0.05), '#fff0a0', x + i * w * 0.23, h * (0.36 + j * 0.32), z + 2.05); } add(tor(4.4, 0.34, 26), '#37c8f0', -21, 8, -10);
  const tm = mesh(t.done().geometry, ink('#fff', { key: 'farlump', vertexColors: true, noRim: true, paint: `if(!(base.g>.8&&base.b<.5))base=mix(base,${c3('#4a3a9c')},.36)*vec3(.86,.72,.95);` })); still(tm); g.add(tm); g.userData.town = [tm];
  // the lights of the town: each one goes its own way, slowly, never all together
  const n = 74, li = new THREE.InstancedMesh(ball(0.36, 7, 5), ink('#fff', { key: 'twink', noRim: true, uniforms: { uHush: { value: W.calm ? 1 : 0 } }, decl: 'uniform float uHush;varying float vI;', vert: 'vI=fract(float(gl_InstanceID)*.618);float s=uHush>.5?1.:.62+.48*sin(uTime*(.6+vI)+vI*40.);transformed*=s;', paint: `base=vI<.6?${c3('#ffe27a')}:vI<.8?${c3('#fff6dc')}:${c3('#ff9d6a')};flatten_=1.;` }), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 * 5, r = 0.35 + 0.72 * rnd(i + 2), ed = i < 34; o.position.set(sin(ed ? i / 34 * 6.283 : a) * 24 * (ed ? 1 : r), 1.4 + (ed ? 0.8 : rnd(i) * 3.4), cos(ed ? i / 34 * 6.283 : a) * 12.6 * (ed ? 1 : r)); o.updateMatrix(); li.setMatrixAt(i, o.matrix); } li.frustumCulled = false; li.castShadow = false; g.add(li); g.userData.town.push(li); return g;
}
const FURZ = -70, TOWN = { tall: [1, 2.5, -106], wide: [-47, 2.5, -58] }; // measured from the fur, which lies DEEP under your feet. Wide pictures have room beside the house, tall ones above it
export const DEEP = 33;

export class Island {
  /** opt.things: { place: maker or name }, opt.pots: four stages 0..3 */
  constructor(W, opt = {}) {
    this.W = W; this.g = new THREE.Group(); this.hid = [];
    const I = this.isle = new THREE.Group(); this.g.add(I); this.things = {};
    // ground: dusk grass with a wavy edge, a path, and the warm light that falls out of the room
    const fl = ink('#fff', { key: 'isle', noRim: true, paint: `vec2 p=vRest.xz;if(vNo.y>.5){vec2 e=(p-vec2(0.,${MIDZ}))/vec2(${RX},${RZ});float an=atan(e.y,e.x),k=length(e);base=nn(p*1.5)>.6?${c3('#3f9a7c')}:${c3('#4fb189')};
      float glow=1.-length((p-vec2(-.2,.9))/vec2(3.3,3.1));if(p.y>-.6&&length(fract(mat2(.8,-.6,.6,.8)*p*5.)-.5)<glow*.95)base=${c3('#c9d47e')};
      float px=p.x+.55-.5*sin(p.y*.9);vec2 st=vec2(px,(p.y-.95)/.82);float row=floor(st.y+.5);if(row>=0.&&row<3.){vec2 f=vec2(px+(mod(row,2.)-.5)*.34,(st.y-row)*.82);float w=length(f*vec2(.82,1.25));if(w<.36)base=${c3('#ffe6c4')};if(abs(w-.36)<.03)base=uInk;}
      float soil=length(vec2(max(abs(p.x)-2.35,0.),(p.y-4.35+p.x*p.x*.045)))-.66;if(soil<0.)base=nn(p*5.)>.62?${c3('#8a4d63')}:${c3('#9c5a6c')};if(abs(soil)<.032)base=uInk;
      ${XMAS ? 'float sn=k+.028*sin(an*9.+1.)+.016*sin(an*23.)+(nn(p*1.9)-.5)*.1-.3*smoothstep(.6,.1,soil);if(sn>.9){base=vec3(.9,.925,1.);if(nn(p*2.2)>.6)base=vec3(.76,.8,.97);}else if(sn>.886)base*=.62;' : `if(k>.955+.012*sin(an*26.))base=${c3('#8ed08a')};`}}else base=${XMAS ? 'vRest.y>.02+.07*sin(atan(vRest.z,vRest.x)*24.)?vec3(.9,.925,1.):' : ''}${c3('#4fb189')};` });
    const top = mesh(cyl(1, 1, 0.34, 72), fl, 0, -0.17, MIDZ), tp = top.geometry.attributes.position; top.geometry.scale(RX, 1, RZ); for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), w = 1 + 0.016 * sin(Math.atan2(z, x) * 7); tp.setXYZ(i, x * w, tp.getY(i), z * w + MIDZ); } top.position.set(0, -0.17, 0); top.castShadow = false; I.add(inked(top, 0.03));
    // the room's floor
    const ro = mesh(cyl(ROOM.r + 0.06, ROOM.r + 0.12, H, 56), ink('#fff', { key: 'roomfl', noRim: true, uniforms: { uTurn: this.turn = { value: 0.6 } }, decl: 'uniform float uTurn;', paint: `if(vNo.y>.5){vec2 p=vRest.xz;float b=floor(p.y/.42),x=p.x+hh(vec2(b,1.))*2.;base=mix(${c3('#e39a68')},${c3('#f0ab74')},step(.5,hh(vec2(b,floor(x/1.5)))));if(fract(p.y/.42)<.06||fract(x/1.5)<.018)base=${c3('#c47a55')};
      float r=length((p-vec2(0.,.42))/vec2(1.32,.92));if(abs(r-.97)<.03&&fract(atan(p.y-.42,p.x)*3.5)<.6)base=uPaper;
      for(int i=0;i<4;i++){float f=float(i),a=f*1.7+uTurn;vec2 c=vec2(-1.45+cos(a)*(.55+f*.17),-.85+sin(a)*(.35+f*.12));if(length((p-c)*vec2(1.,1.35))<.15)base=mix(base,f<1.?${c3('#ff8fc4')}:f<2.?${c3('#ffe27a')}:f<3.?${c3('#7fdcf2')}:${c3('#c9a4ff')},.72);}
      }else base=uPaper;` }), ROOM.x, H / 2, ROOM.z); ro.castShadow = false; I.add(inked(ro)); I.add(inked(husk(), 0.03));
    const D = inked(this.dress(), 0.026), S = inked(this.stalk(), 0.026); I.add(D); if (XMAS) { frost(D, true, `length(vSn.yz-vec2(${ROOM.x}.,${ROOM.z}))<${ROOM.r}`); frost(S, true, 'nn(vSn.yz*2.7+5.)>.42'); this.snow = flakes(this.g, W.small, 0.6, 22); if (W.calm) this.snow.m.geometry.setDrawRange(0, this.snow.n >> 2); }
    { const n = 17, im = new THREE.InstancedMesh(ball(0.085, 10, 7), ink('#fff', { key: 'rimlamp', noRim: true, decl: 'varying float vI;', vert: 'vI=mod(float(gl_InstanceID),3.);', paint: `base=vI<1.?${c3('#fff6dc')}:vI<2.?${c3('#ffd75e')}:${c3('#ff9d8a')};flatten_=1.;` }), n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = PI - 1.55 + i / (n - 1) * 3.1; o.position.set(ROOM.x + sin(a) * (ROOM.r - 0.02), 2.36 + 0.1 * (i % 2), ROOM.z + cos(a) * (ROOM.r - 0.02)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.frustumCulled = false; I.add(still(im)); } // lamps under the rim
    I.add(still(S));
    this.gate();
    this.fluff = this.under(); this.g.add(this.fluff);
    const down = this.down = below(W); down.position.y = -DEEP; this.g.add(down);
    for (const [at, what] of Object.entries(opt.things || FIRST)) this.put(at, what);
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).rotateX(-1.5708), new THREE.MeshBasicMaterial({ color: '#3a1f5e', transparent: true, opacity: 0.4, depthWrite: false })); I.traverse((m) => { if (m.userData.hull) m.castShadow = false; });
  }
  /** The purple door is a leaf of its own: it flies open, and behind it is the light of the town. */
  gate() {
    const k = new Lump(), arch = (w, h, d) => { const p = [[-w, 0], [-w, h - w]]; for (let i = 1; i <= 10; i++) p.push([-cos(i / 10 * PI) * w, h - w + sin(i / 10 * PI) * w]); p.push([w, 0]); return shape(p, d, 0.02); }, w = 0.43;
    k.add(arch(w, 1.55, 0.12), PLUM, w, 0.02, 0).add(arch(0.28, 1.28, 0.05).scale(1, 0.92, 1), '#9a6cf0', w, 0.14, 0.07).add(cyl(0.15, 0.15, 0.05, 18).rotateX(1.5708), '#ffe9a3', w, 1.02, 0.11).add(tor(0.15, 0.03, 18), PAPER, w, 1.02, 0.125).add(ball(0.055, 9, 7), GOLD, w + 0.27, 0.66, 0.11);
    const leaf = this.leaf = still(inked(k.done(), 0.022)), hole = mesh(arch(w - 0.02, 1.5, 0.02), ink('#fff', { key: 'way', noRim: true, paint: `float q=length((vRest.xy-vec2(0.,.75))*vec2(1.5,1.));base=mix(${c3('#fff6c9')},${c3('#ffb95e')},step(.42+.05*sin(uTime*3.),q));flatten_=1.;` })); hole.castShadow = false; hole.userData.noInk = true;
    const g = this.door = new THREE.Group(); g.position.set(DOORAT[0], 0, DOORAT[1]); g.rotation.y = 0.3; hole.position.set(0, 0.02, 0.06); leaf.position.set(-w, 0, 0.13); g.add(hole, leaf); this.isle.add(g); this.swing = 0; this.swingTo = 0; this.vel = 0;
  }
  /** 0 closed, 1 wide open. It overshoots and rattles like a real one. */
  open_(to) { this.swingTo = to; }
  /** Everything stiff that belongs to the house, in one drawing: posts, purple door, window, shelf, stalk, letterbox, fence stones. */
  dress() {
    const k = new Lump(), z = ROOM.z, r = ROOM.r, C = '#ffb09a'; for (const s of [-1, 1]) { const x = sin(PI - s * A) * (r + 0.14), pz = z + cos(PI - s * A) * (r + 0.14); k.add(ball(0.27, 14, 10).scale(1, 0.8, 1), PAPER, x, s > 0 ? 1.12 : 1.18, pz).add(cyl(0.2, 0.26, 1.1, 14), C, x, 0.55, pz); }
    const arch = (w, h, d) => { const p = [[-w, 0], [-w, h - w]]; for (let i = 1; i <= 10; i++) p.push([-cos(i / 10 * PI) * w, h - w + sin(i / 10 * PI) * w]); p.push([w, 0]); return shape(p, d, 0.02); }, at = (g, c, x, y, d) => k.add(g.rotateY(0.3).translate(x * cos(0.3) + d * sin(0.3), y, d * cos(0.3) - x * sin(0.3)), c, -3.02, 0, 0.42);
    at(arch(0.56, 1.72, 0.2), PAPER, 0, 0, 0); at(box(1.05, 0.1, 0.42, 0.04), WOOD, 0, 0.05, 0.28);
    // window: from here you see the evening on the other side
    const wall = (g, c, a, y, d) => { g.translate(0, y, d); g.rotateY(PI + a); k.add(g, c, ROOM.x, 0, z); }, R = -(r + 0.0); const win = (g, c, a, y, d) => { g.rotateY(PI); g.translate(0, y, r + 0.03 - d); g.rotateY(PI - a); k.add(g, c, ROOM.x, 0.1, z); }; void wall; void R;
    win(arch(0.48, 1.28, 0.1), PAPER, 0.62, 0.88, 0.06); win(arch(0.39, 1.12, 0.04), '#4a3bb0', 0.62, 0.96, 0.12); win(ball(0.11, 10, 8).scale(1, 1, 0.3), '#ffe9a3', 0.655, 1.72, 0.15); for (const [a, y] of [[0.54, 1.45], [0.56, 1.86], [0.7, 1.3]]) win(ball(0.028, 5, 4), '#ffffff', a, y, 0.15); win(box(0.05, 1.05, 0.04, 0.01), PAPER, 0.62, 1.5, 0.155); win(box(0.78, 0.05, 0.04, 0.01), PAPER, 0.62, 1.5, 0.155); win(box(1.12, 0.08, 0.26, 0.03), WOOD, 0.62, 0.88, 0.14);
    win(box(1.0, 0.08, 0.32, 0.03), WOOD, 1.2, 1.28, 0.18); for (const s of [-0.12, 0.12]) win(box(0.07, 0.2, 0.2, 0.02), '#8a5a34', 1.2 + s, 1.15, 0.12);
    // edge stones and tufts of grass: fewer than you think you need
    for (let i = 0; i < 15; i++) { const a = -0.35 + i / 14 * 3.84, x = cos(a) * (RX - 0.28), pz = MIDZ + sin(a) * (RZ - 0.3); if (i % 4 === 1) k.add(ball(0.16, 9, 6).scale(1.25, 0.72, 1), i % 8 === 1 ? '#c9b8f0' : '#e6dcff', x, 0.05, pz); else if (i % 4 === 3) for (const q of [-1, 0, 1]) k.add(new THREE.ConeGeometry(0.06, 0.3, 4).rotateZ(-q * 0.4), q ? '#4fb06a' : '#7fd07a', x + q * 0.09, 0.13, pz); }
    // letterbox by the path, for what others leave here
    k.add(cyl(0.045, 0.055, 0.8, 8), '#8a5a34', -3.85, 0.4, 1.7).add(box(0.42, 0.3, 0.34, 0.08), RED, -3.85, 0.92, 1.7).add(box(0.24, 0.045, 0.02, 0.006), DARK, -3.85, 0.95, 1.88).add(box(0.035, 0.24, 0.05, 0.01), GOLD, -3.61, 1.08, 1.7).add(box(0.05, 0.1, 0.13, 0.01), GOLD, -3.61, 1.16, 1.76);
    if (XMAS) { k.add(icing((s) => { const a = (2 * s - 1) * A * 0.94, S = [-sin(a), 0, -cos(a)], R = r + 0.03; return [[S[0] * R, 0.08 + 2.45 * crest((a / A + 1) * 30), S[2] * R], [0, 1, 0], S]; }, 22, 0.22, 0.2, 0.3), SNOW, ROOM.x, 0, z).add(cap(0.4, 0.28, 6, 0.08, 0.04, 2), SNOW, -3.85, 1.07, 1.7); at(icing((s) => { const a = (2 * s - 1) * 1.15, U = [sin(a), cos(a), 0]; return [[U[0] * 0.56, U[1] * 0.56, 0], U, [0, 0, 1]]; }, 5, 0.17, 0.12, 0.13), SNOW, 0, 1.16, 0); } return k.done();
  }
  /** The stalk the house grew on: up behind the wall, over the room, a hook at its tip. */
  stalk() { const k = new Lump(), z = ROOM.z, r = ROOM.r;
    // the stalk: up behind the wall, over the room, and a hook at its tip
    const st = [V(-0.95, 0.4, z - r - 0.45), V(-1.2, 1.9, z - r - 0.5), V(-0.95, 3.35, z - r + 0.15), V(-0.25, 3.95, z - r + 1.4), V(0.2, 3.72, z - 0.35), V(0.36, 3.42, z - 0.2), V(0.24, 3.3, z - 0.24)], c = new THREE.CatmullRomCurve3(st), g = new THREE.TubeGeometry(c, 40, 1, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 10) / 40, m = c.getPointAt(u), w = 0.13 * (1 - u) + 0.04; p.setXYZ(i, m.x + (p.getX(i) - m.x) * w, m.y + (p.getY(i) - m.y) * w, m.z + (p.getZ(i) - m.z) * w); } k.add(g, '#3f9e6a'); for (const [u, s, q] of [[0.42, -1, 0.26], [0.55, 1, 0.3], [0.7, -1, 0.22]]) { const m = c.getPointAt(u); k.add(ball(q, 12, 7).scale(1.4, 0.24, 0.7).rotateZ(s * -0.5).rotateY(-s * 0.4), s > 0 ? '#6fcf7a' : '#55b86a', m.x + s * q * 1.1, m.y - 0.02, m.z); }
    return k.done();
  }
  /** What carries it: one of the giant's own tufts, still curled at the tip. */
  under() {
    const k = new Lump(), n = [17, 14, 10], drop = (r, h, lean) => { const g = new THREE.LatheGeometry([[0.01, -h], [r * 0.2, -h * 0.86], [r * 0.5, -h * 0.6], [r * 0.82, -h * 0.32], [r, 0.0], [r * 0.86, r * 0.42], [0.01, r * 0.75]].map((q) => new THREE.Vector2(...q)), 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), d = max(0, -y / h) ** 2; p.setX(i, p.getX(i) + d * lean); } g.computeVertexNormals(); return g; };
    for (let l = 0; l < 3; l++) for (let i = 0; i < n[l]; i++) { const a = i / n[l] * 6.283 + l * 0.35, f = [0.87, 0.72, 0.48][l], s = [0.92, 1.05, 1.2][l] * (0.92 + rnd(i + l * 9) * 0.2); if (sin(a) < -0.5) continue; k.add(drop(s, s * (1.35 + rnd(i * 3) * 0.35), (rnd(i + 5) - 0.35) * 0.9), '#fff', cos(a) * RX * f, -0.98 - l * 0.85, MIDZ + sin(a) * RZ * f); }
    k.add(drop(2.1, 4.2, 1.7), '#fff', 0, -2.9, 0.9); const m = mesh(k.done().geometry, ink('#fff', { key: 'tuft', noRim: true, paint: `float t=clamp((-vRest.y-.3)/5.2,0.,1.);base=mix(${c3('#ffeadb')},${c3('#c3a0ea')},smoothstep(.05,.45,t));base=mix(base,${c3('#7a5cc8')},smoothstep(.45,1.,t));float an=atan(vRest.x,vRest.z);if(abs(fract(an*7.+sin(vRest.y*2.3)*.25)-.5)<.03&&fract(vRest.y*.8+hh(vec2(floor(an*7.),2.)))<.5)base*=.8;` })); m.castShadow = false; return inked(m, 0.035);
  }
  /** Put a thing in its place. what: a name from THINGS, or a function that returns an object with userData.play(t, calm). */
  put(at, what, coat = 0) { this.things[at]?.removeFromParent(); const o = typeof what === 'function' ? what() : this.make(what, coat); o.userData.at = at; this.seat(o); this.isle.add(o); this.things[at] = o; return o; }
  /** One thing at its home size, not yet in any place. */
  make(g, coat = 0) { const o = grp(thing(g, coat)), m = o.children[0]; m.scale.multiplyScalar(HOME[g]); Object.assign(o.userData, { play: m.userData.play, g, coat }); return o; }
  /** Exactly where it belongs. */
  seat(o) { const [x, y, z, r, s] = PLACE[o.userData.at]; o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.userData.free = false; }
  take(at) { this.things[at]?.removeFromParent(); delete this.things[at]; }
  /** Go in: everything else in the world is put away until close(). */
  open() { const W = this.W; W.setPalette('dusk'); for (const o of W.scene.children) if (o !== this.g && !o.isLight && o.renderOrder !== -2 && o !== W.confetti.mesh && o !== W.sparks.mesh && o.visible) { o.visible = false; this.hid.push(o); } W.scene.add(this.g); W.setMode('town'); if (W.townG) W.townG.visible = false; W.lines = 0; W.r.shadowMap.needsUpdate = true; this.g.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry.boundingSphere === null) m.geometry.computeBoundingSphere(); }); }
  close() { this.g.removeFromParent(); for (const o of this.hid) o.visible = true; this.hid = []; }
  /** The square's camera, only calmer: it leans after you instead of following you. */
  cam(me, cut) { const W = this.W, x = me.x * (W.tall ? 0.08 : 0.3), z = (me.z - 1) * 0.3 + (W.tall ? 0.5 : 0.45); W.aim([x, W.tall ? 9 : 7.6, z + (W.tall ? 15 : 12.4)], [x, 0.8, z + (W.tall ? 1.3 : 0.75)], 3.2, W.tall ? 41 : 39); if (cut) W.cut(); }
  update(t, dt = 0) {
    const calm = this.W.calm, K = calm ? 0.33 : 1; for (const o of Object.values(this.things)) this.live(o, t, calm, K);
    this.vel += ((this.swingTo - this.swing) * 190 - this.vel * 13) * min(dt, 0.03); this.swing += this.vel * min(dt, 0.03); if (this.swing < 0) { this.swing = 0; this.vel = abs(this.vel) * 0.35; } this.leaf.rotation.y = -this.swing * 1.75;
    const tw = this.W.tall ? TOWN.tall : TOWN.wide, dn = this.down.userData; if (this.sat !== tw) { this.sat = tw; for (const o of dn.town) o.position.set(...tw); dn.at.value.set(tw[0], tw[2] - FURZ); } if (this.snow) { const { m, u, n } = this.snow; u.uT.value = calm ? 0 : t * 0.55; u.at.value.set(0, -12, 2); u.H.value = this.W.rt.height; u.wide.value = this.W.tall ? 20 : 40; if (!calm && this.W.dpr < this.W.top * 0.7) m.geometry.setDrawRange(0, n >> 1); } this.turn.value = calm ? 0.6 : t * 0.16; this.down.position.y = -DEEP + (calm ? 0 : sin(t * 0.55) * 0.35); }
  /** A thing breathes, does its trick, and swings after a knock. */
  live(o, t, calm = this.W.calm, K = calm ? 0.33 : 1) {
    const u = o.userData; u.play?.(t, calm, t - (u.tap ?? -99), t - (u.silly ?? -99)); if (u.free) return; const a = t - (u.wob ?? -9), s = PLACE[u.at][4]; if (a > 1.7) { if (u.swung) { u.swung = false; this.seat(o); } return; } u.swung = true; const h = 1 + (spring(a) - 1) * K * (u.much || 1), w = 1 / Math.sqrt(max(0.3, h)); o.scale.set(s * w, s * h, s * w); o.rotation.z = calm ? 0 : sin(a * 12.5) * 0.11 * exp(-a * 3) * (u.much || 1);
  }
  /** A knock: it swings. much: how hard. */
  wob(at, t, much = 1) { const o = this.things[at]; if (o) { o.userData.wob = t; o.userData.much = much; } }
  /** The nearest spot you can stand on. */
  stand(x, z) {
    for (let n = 0; n < 12; n++) { const ox = x, oz = z, k = Math.hypot(x / (RX - 0.45), (z - MIDZ) / (RZ - 0.45)); if (k > 1) { x /= k; z = MIDZ + (z - MIDZ) / k; }
      const d = Math.hypot(x - ROOM.x, z - ROOM.z), a = Math.atan2(x - ROOM.x, z - ROOM.z), R = ROOM.r; if (abs(a) > PI - 1.95 && d > R - 0.45) { if (d < R + 0.3) { x = ROOM.x + sin(a) * (R - 0.45); z = ROOM.z + cos(a) * (R - 0.45); } else { const e = Math.sign(a) * (PI - 1.97); x = ROOM.x + sin(e) * d; z = ROOM.z + cos(e) * d; } } // the wall: stay in, or stay in front of it
      for (const [cx, cz, r] of SOLID) { const dx = x - cx, dz = z - cz, e = Math.hypot(dx, dz) || 1e-4, m = r + 0.35; if (e < m) { x = cx + dx / e * (m + 0.01); z = cz + dz / e * (m + 0.01); } } if (Math.hypot(x - ox, z - oz) < 1e-3) return [x, z]; }
    return [-0.55, 1.45]; // squeezed between things? Then the path is always free
  }
  /** Somebody taps a thing. */
  poke(at, t, silly) { const o = this.things[at]; if (!o) return; o.userData.tap = t; if (silly) o.userData.silly = t; this.wob(at, t, 0.75); }
  /** Everything back to the graphics card: shapes, inks (never the shared ink line), the lamps, the blob. */
  dispose() { this.close(); const inks = new Set(); for (const o of Object.values(this.things)) o.removeFromParent(); this.g.add(this.blob); this.g.traverse((m) => { if (!m.isMesh || m.userData.hull) return; m.geometry.dispose(); inks.add(m.material); if (m.isInstancedMesh) m.dispose(); }); if (this.snow) { this.snow.m.geometry.dispose(); inks.add(this.snow.m.material); } inks.forEach((m) => m.dispose()); clearThings(); this.g.clear(); }
}
