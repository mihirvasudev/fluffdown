import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ink, outline, Limb, hull } from './ink.js';
import { drawFace } from './face.js';
import { COLORS, FESTIVE, season } from '../shared/catalog.js';
import { XMAS } from './xmas.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { restPose, sanitize, RIG, N } from '../shared/pose.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const HIP = RIG.hipY, SH = RIG.shoulderY - HIP, NECK = 0.62, L = RIG.arm, HEAD = 0.4;
const mats = {}, flat = (c, o) => { const k = c + (o?.key || '') + (o?.side || ''); return (mats[k] ||= ink(c, o)); };
const mesh = (g, m, x = 0, y = 0, z = 0, s = 1) => { const o = new THREE.Mesh(g, typeof m === 'string' ? flat(m) : m); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; return o; };
const grp = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const ball = (r = 1, a = 24, b = 16) => new THREE.SphereGeometry(r, a, b), box = (x, y, z, r = 0.03) => new RoundedBoxGeometry(x, y, z, 4, r), tor = (r, t, a = 40, arc) => new THREE.TorusGeometry(r, t, 12, a, arc);
const lathe = (pts, n = 36) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(26), n);
const shape = (pts, d = 0.03, bev = 0.012) => { const s = new THREE.Shape(); pts.forEach((p, i) => (p.length === 2 ? s[i ? 'lineTo' : 'moveTo'](...p) : s.quadraticCurveTo(...p))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -d / 2); };
const INK = '#241c2b', PAPER = '#fff1d6', RED = '#f4402c', FUR = '#fffaf0', SNOW = '#f6fbff', GOLD = '#ffc91f', CARROT = '#ff8a1f';
season.xmas = () => XMAS;
/** What is on the head right now. At Christmas a bare head gets a Santa hat, for looking at only: the saved look, and everything worked out from it, stays as it was. `bare` says no thanks: whoever picks "None" gets it, and so do the wardrobe pictures. */
export const worn = (look, xmas = XMAS) => (xmas && !look.hat && !look.bare ? FESTIVE : look.hat);
/** How far each hat stands out over the head: whatever lands on somebody lands on the hat. In the order of LOOK.hat; a new hat counts as a high one. */
export const hatTop = (look) => [0, 0.08, 0.07, 0.17, 0.09, 0.24, 0, 0.18, 0.28, 0.2, 0.19][worn(look)] ?? 0.24;
/** Woolly: the same shape with lumps, so its ink line wobbles like fur. */
const wool = (g, k = 0.02) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = k * (Math.sin(Math.atan2(z, x) * 9) + Math.sin(x * 31 + 1) * Math.sin(y * 29 + 2)); p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d); } return g; };
/** Several bent sticks as one piece: [thickness, start, elbow, end]. */
const twigs = (l) => mergeGeometries(l.map(([r, ...q]) => { const a = new Limb(null, (t) => r * (1 - 0.35 * t) * (t > 0.88 ? Math.sqrt(1 - ((t - 0.88) / 0.12) ** 2 * 0.9) : 1), { n: 12, m: 10 }); a.update(...q.map((v) => V(...v))); return a.geo; }));
const hex = (i) => COLORS[i];

function head(look, face, hat) {
  const sp = look.species, snow = hat === 10, c1 = snow ? SNOW : hex(look.c1), c2 = hex(look.c2), g = new THREE.Group(), springs = [], skin = flat(c1), acc = flat(c2), beak = snow ? flat(CARROT) : acc;
  const spring = (o, k) => { springs.push({ g: o, x: o.rotation.x, z: o.rotation.z, k, a: 0, v: 0, b: 0, w: 0 }); return o; };
  const front = ink('#ffffff', { key: 'face', uniforms: { uFace: { value: face } }, decl: 'uniform sampler2D uFace;', paint: 'if(vRest.z>-.02)base=texture2D(uFace,vRest.xy+.5).rgb;else base=texture2D(uFace,vec2(.03,.97)).rgb;' });
  let hg; if (sp === 6) { hg = box(0.92, 0.74, 0.6, 0.12); const fm = ink('#ffffff', { key: 'tv', uniforms: { uFace: { value: face }, uCase: { value: new THREE.Color(c1) } }, decl: 'uniform sampler2D uFace;uniform vec3 uCase;', paint: 'vec2 q=abs(vRest.xy/vec2(.37,.29));float sd=pow(q.x,5.)+pow(q.y,5.);if(vRest.z>.25&&sd<1.){base=texture2D(uFace,vRest.xy*vec2(1.12,1.12)+.5+vec2(0.,.02)).rgb;flatten_=1.;}else if(vRest.z>.25&&sd<1.25)base=uInk;else base=uCase;' }); g.add(mesh(hg, fm)); }
  else { hg = ball(HEAD, 40, 30); const p = hg.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const low = ss(0.12, -0.3, y); x *= 1.1 + low * (sp === 3 ? 0.24 : sp === 1 ? -0.1 : 0.08); y *= sp === 3 ? 0.84 : sp === 7 ? 1.06 : 0.96; z *= 0.93; p.setXYZ(i, x, y, z); } hg.computeVertexNormals(); g.add(mesh(hg, front)); }
  for (const s of [-1, 1]) {
    if (sp === 0) { const e = grp(mesh(new THREE.ConeGeometry(0.17, 0.36, 4, 1).rotateY(0.785).scale(1, 1, 0.55).translate(0, 0.14, 0), skin), mesh(new THREE.ConeGeometry(0.1, 0.23, 4).rotateY(0.785).scale(1, 1, 0.4).translate(0, 0.11, 0.05), acc)); e.position.set(s * 0.27, 0.27, 0); e.rotation.z = -s * 0.32; g.add(spring(e, 0.3)); }
    if (sp === 1) { const e = grp(mesh(new THREE.ConeGeometry(0.17, 0.52, 20).scale(1, 1, 0.5).translate(0, 0.2, 0), skin), mesh(new THREE.ConeGeometry(0.071, 0.22, 20).scale(1, 1, 0.52).translate(0, 0.355, 0), INK)); e.position.set(s * 0.26, 0.27, -0.02); e.rotation.z = -s * 0.3; g.add(spring(e, 0.4)); }
    if (sp === 2) { const lop = s > 0, a = new Limb(skin, (t) => 0.075 + 0.05 * Math.sin(t * 3) - 0.05 * t * t), e = grp(a.mesh); a.update(V(), V(0, 0.32, 0), lop ? V(0.26, 0.42, 0.08) : V(0.02, 0.68, 0)); e.position.set(s * 0.16, 0.33, 0); e.rotation.z = -s * 0.14; g.add(spring(e, 1.1)); }
    if (sp === 3) g.add(mesh(ball(0.17), skin, s * 0.21, 0.27, 0.02), mesh(ball(0.05, 12, 8), acc, s * 0.42, -0.05, 0.16));
    if (sp === 4) { const f = mesh(shape([[0, 0.1], [0.3, 0, 0.34, -0.24], [0.14, -0.16, 0, -0.12]], 0.04), skin); f.scale.x = s; f.position.set(s * 0.4, -0.04, -0.06); f.rotation.y = s * 0.5; g.add(spring(f, 0.3)); }
    if (sp === 7) { const a = new Limb(acc, (t) => 0.075 * (1 - t) + 0.008), e = grp(a.mesh); a.update(V(), V(s * 0.2, 0.16, 0), V(s * 0.1, 0.42, 0)); e.position.set(s * 0.24, 0.27, 0); const er = mesh(new THREE.ConeGeometry(0.07, 0.3, 12).scale(1, 1, 0.5).translate(0, 0.1, 0), skin); er.rotation.z = -s * 1.35; er.position.set(s * 0.42, 0, 0); g.add(e, spring(er, 0.4)); }
    if (sp === 6) { const a = grp(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42).translate(0, 0.2, 0), INK), mesh(ball(0.055, 14, 10), acc, 0, 0.42)); a.position.set(s * 0.06, 0.36, 0); a.rotation.z = -s * 0.5; g.add(spring(a, 1)); }
  }
  if (sp === 1) g.add(mesh(new THREE.ConeGeometry(0.15, 0.32, 24).rotateX(Math.PI / 2).scale(1, 0.72, 1), snow ? skin : acc, 0, -0.13, 0.44)); if (sp === 1 && hat < 9) g.add(mesh(ball(0.05, 16, 12), INK, 0, -0.12, 0.6));
  if (sp === 5) { g.add(mesh(new THREE.ConeGeometry(0.14, 0.44, 5).rotateX(Math.PI / 2).scale(1, 0.8, 1), beak, 0, -0.1, 0.5)); for (const k of [-1, 0, 1]) { const f = mesh(shape([[-0.06, 0], [-0.08, 0.2, 0.05 + k * 0.04, 0.4], [0.1, 0.16, 0.06, 0]]), skin, k * 0.09, 0.3, -0.02 - Math.abs(k) * 0.05); f.rotation.z = -k * 0.5; g.add(spring(f, 0.8)); } }
  if (sp === 4) { const f = mesh(shape([[-0.2, 0], [-0.02, 0.18, 0.22, 0.42], [0.16, 0.14, 0.22, 0]], 0.05), skin, 0, 0.3, -0.06); f.rotation.y = Math.PI / 2; g.add(spring(f, 0.3)); }
  // ---- hats and specs ----
  const h = new THREE.Group(), hc = c2, y0 = sp === 6 ? 0.34 : 0.2; h.position.y = y0;
  if (hat === 1) h.add(mesh(lathe([[0.42, 0], [0.415, 0.12], [0.3, 0.29], [0.001, 0.34]]), hc), mesh(tor(0.41, 0.055).rotateX(Math.PI / 2), hc === PAPER ? INK : PAPER));
  if (hat === 2) { const c = grp(mesh(lathe([[0.425, 0], [0.42, 0.12], [0.28, 0.26], [0.001, 0.29]]), hc), mesh(ball(0.035, 10, 8), PAPER, 0, 0.29)); const b = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.035, 32, 1, false, -1.35, 2.7), hc, 0, 0.02, -0.24, [1, 1, 1.15]); b.rotation.y = Math.PI; b.rotation.x = -0.15; h.add(c, b); }
  if (hat === 3) h.position.y += 0.12, h.add(mesh(lathe([[0.62, -0.13], [0.6, -0.11], [0.41, 0.03], [0.36, 0.27], [0.001, 0.29]]), flat(hc, { side: 2, key: 'd' })), mesh(new THREE.CylinderGeometry(0.4, 0.415, 0.07, 36, 1, true), INK, 0, 0.06));
  if (hat === 4) { h.position.y = 0; h.add(mesh(tor(0.49, 0.04, 40, Math.PI), INK, 0, 0.02)); for (const s of [-1, 1]) h.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 28).rotateZ(1.5708), hc, s * 0.49), mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24).rotateZ(1.5708), PAPER, s * 0.565)); }
  if (hat === 5) { const c = []; for (let i = 0; i <= 10; i++) c.push([(i - 5) * 0.075, i % 2 ? 0.12 : 0.28]); const m = mesh(shape([[-0.375, 0], ...c, [0.375, 0]], 0.06), '#ffc91f', 0, 0.17, 0.05); m.rotation.z = -0.22; h.add(m); }
  if (hat === 6) { h.add(mesh(new THREE.CylinderGeometry(0.4, 0.435, 0.11, 40, 1, true), flat(hc, { side: 2, key: 'd' }), 0, 0.01)); for (const s of [0, 1]) { const t = mesh(shape([[0, 0.04], [0.14, 0.02, 0.32, -0.1 - s * 0.14], [0.2, -0.16, 0, -0.04]], 0.02), hc, 0.1, 0, -0.42); t.rotation.y = 2.2; h.add(spring(t, 1)); } }
  if (hat === 7) for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.36, f = mesh(new THREE.ConeGeometry(0.075, 0.34, 4).translate(0, 0.14, 0), hc, 0, -y0 + Math.cos(a) * 0.36, -Math.sin(a) * 0.36); f.rotation.x = -a; h.add(spring(f, 0.35)); }
  if (hat === 8) { // Santa hat: the long end flops over and drags its pompom about
    const f = new Limb(flat(RED), (t) => 0.3 * (1 - t) ** 0.85 + 0.05), tip = V(0.45, 0.06, 0.05), flop = grp(f.mesh), pom = grp(mesh(wool(ball(0.115, 22, 16), 0.012), FUR, 0.05, -0.05, 0)); f.update(V(), V(0.14, 0.2, -0.02), tip); flop.position.set(0, 0.15, 0); h.position.y += 0.045; pom.position.copy(tip); flop.add(spring(pom, 1.5));
    h.add(mesh(lathe([[0.43, 0], [0.42, 0.09], [0.35, 0.19], [0.2, 0.26], [0.001, 0.28]]), RED), mesh(wool(new THREE.TorusGeometry(0.425, 0.074, 14, 72).rotateX(Math.PI / 2)), FUR, 0, 0.01), spring(flop, 0.45)); h.rotation.z = 0.07; h.rotation.x = -0.05;
  }
  const nose = sp === 1 ? [0.6, -0.12] : sp === 5 ? [0.7, -0.1] : [sp === 6 ? 0.33 : 0.4, look.eyes === 5 ? -0.14 : -0.09];
  if (hat === 9) { // antlers on a headband, a bell on each, and the nose that goes with them
    h.position.y = 0; const x = sp === 2 ? 0.31 : sp === 6 ? 0.24 : 0.12, y = sp === 2 ? 0.24 : 0.35; if (sp !== 6) h.add(mesh(tor(0.445, 0.032, 40, Math.PI).scale(1, 0.9, 1.5), RED, 0, 0));
    for (const s of [-1, 1]) { const a = grp(mesh(twigs([[0.058, [0, -0.04, 0], [s * 0.2, 0.13, 0], [s * 0.18, 0.41, 0]], [0.045, [s * 0.1, 0.1, 0], [s * 0.02, 0.14, 0.02], [s * 0.03, 0.27, 0.03]], [0.045, [s * 0.17, 0.18, 0], [s * 0.3, 0.2, 0], [s * 0.34, 0.33, 0]]]), '#c98b5a')), b = grp(mesh(ball(0.066, 18, 12), GOLD, 0, -0.085), mesh(tor(0.064, 0.012, 20).rotateX(Math.PI / 2), INK, 0, -0.09), mesh(ball(0.02, 8, 6), INK, 0, -0.15)); b.position.set(s * 0.335, 0.28, 0); a.add(spring(b, 2)); a.position.set(s * x, y, -0.03); a.rotation.z = -s * (sp === 2 ? 0.35 : 0.08); h.add(spring(a, 0.35)); }
    g.add(mesh(ball(0.078, 20, 14), RED, 0, nose[1], nose[0]));
  }
  if (snow) { // the whole head has turned to snow: carrot, coal smile (face.js), a scarf and a top hat that will not sit still
    if (sp !== 5) { const c = mesh(wool(new THREE.ConeGeometry(0.072, 0.44, 14, 5).translate(0, 0.18, 0), 0.004).rotateX(Math.PI / 2), CARROT, 0, nose[1], nose[0] - 0.02); c.rotation.set(-0.12, 0.42, 0); g.add(c); } const y = sp === 6 ? 0.03 : 0.15;
    const t = grp(mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.045, 34), INK), mesh(new THREE.CylinderGeometry(0.24, 0.205, 0.28, 30), INK, 0, 0.15), mesh(new THREE.CylinderGeometry(0.218, 0.214, 0.085, 30), c2 === INK ? RED : c2, 0, 0.07), mesh(ball(0.035, 12, 8), GOLD, 0.02, 0.07, 0.21)); t.position.set(0.04, y, 0); t.rotation.z = -0.16; h.add(spring(t, 0.5));
    if (look.back !== 1) { const e = grp(mesh(box(0.13, 0.3, 0.05, 0.02), c2, 0, -0.14)); e.position.set(0.13, -0.4, 0.2); e.rotation.z = 0.14; g.add(mesh(tor(0.19, 0.075, 30).rotateX(1.5), c2, 0, -0.38, 0), spring(e, 1.2)); }
  }
  g.add(h); const z = sp === 6 ? 0.33 : 0.38, w = new THREE.Group(); w.position.set(0, 0.06, z);
  if (look.face === 1) w.add(mesh(shape([[-0.38, 0.08], [0, 0.13, 0.38, 0.08], [0.36, -0.06, 0.2, -0.08], [0, -0.05, -0.2, -0.08], [-0.36, -0.06, -0.38, 0.08]], 0.05), INK), mesh(shape([[-0.22, 0.05], [-0.1, 0.065], [-0.17, -0.03], [-0.26, -0.02]], 0.01, 0), PAPER, 0, 0, 0.05));
  if (look.face === 2) for (const s of [-1, 1]) w.add(mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.04, 32).rotateX(1.5708), INK, s * 0.15, -0.01, 0.03), mesh(tor(0.125, 0.018, 30), '#ffc91f', s * 0.15, -0.01, 0.04));
  if (look.face === 2) w.add(mesh(new THREE.CapsuleGeometry(0.012, 0.06).rotateZ(1.5708), '#ffc91f', 0, 0.02, 0.05));
  if (look.face === 3) { const p = mesh(box(0.2, 0.08, 0.03, 0.014), '#f5c79a', 0.2, -0.16, -0.05); p.rotation.set(0, 0.5, 0.4); w.add(p); }
  if (look.face === 4) for (const s of [-1, 1]) w.add(mesh(shape([[0, 0.02], [0.1, 0.08, 0.24, 0.05], [0.16, -0.06, 0, -0.05]]), INK, 0, -0.17, 0.03, [s, 1, 1]));
  g.add(w); return { g, springs, top: hat > 7 ? 0.66 : 0.5, hat: h };
}

function torso(look) {
  const g = new THREE.Group(), t = look.top, c = hex(look.c3), a = hex(look.c2), legs = hex(look.c4), big = t === 1 || t === 4;
  const prof = [[0.17, -0.04], [0.25, 0.02], [0.245, 0.2], [0.285, 0.42], [0.22, 0.545], [0.1, 0.61]].map(([r, y]) => [r * (big ? 1.13 : 1), y]);
  const hy = (HIP).toFixed(3), paint = [ // track, hoodie, varsity, tee, puffer, dungarees
    'if(abs(vRest.x)<.016&&vRest.z>0.)base=uC2;if(abs(vRest.y-.4)<.022||abs(vRest.y-.335)<.022)base=uC2;', 'if(vRest.z>0.&&vRest.y>.06&&vRest.y<.2&&abs(vRest.x)<.17-(vRest.y-.06)*.5)base*=.78;if(vRest.y<.035)base*=.72;', 'if(abs(vRest.x)<.03&&vRest.z>0.)base=uC2;if(vRest.y<.05&&vRest.y>.0&&mod(floor(vRest.y*62.),2.)<1.)base=uC2;', 'if(vRest.z>0.){vec2 q=(vRest.xy-vec2(0.,.36))/.11;float r=length(q),an=atan(q.x,q.y);if(r<.62+.38*step(.5,fract(an/6.2832*5.)))base=uC2;}', '', 'if(vRest.y<.2||(vRest.z>0.&&abs(vRest.x)<.16&&vRest.y<.42)||abs(abs(vRest.x)-.12)<.035)base=uC2;'][t]; void hy;
  const m = ink(c, { key: 'top' + t, side: 2, uniforms: { uC2: { value: new THREE.Color(t === 5 ? legs : a) } }, decl: 'uniform vec3 uC2;', paint }); const b = mesh(lathe(prof), m); b.scale.z = 0.74; g.add(b);
  if (t === 1) { const h = mesh(tor(0.2, 0.085, 30).rotateX(1.35), c, 0, 0.555, -0.05); g.add(h); for (const s of [-1, 1]) g.add(mesh(new THREE.CapsuleGeometry(0.013, 0.14), PAPER, s * 0.06, 0.4, 0.232)); }
  if (t === 0 || t === 2) g.add(mesh(tor(0.125, 0.045, 28).rotateX(1.45), t === 0 ? a : c, 0, 0.59, 0));
  if (t === 2) { const s = shape([[-0.05, 0.05], [0.05, 0.05], [0.05, 0.02], [0.018, 0.02], [0.018, -0.06], [-0.018, -0.06], [-0.018, 0.02], [-0.05, 0.02]], 0.01, 0.004); g.add(mesh(s, a, -0.13, 0.36, 0.2)); }
  if (t === 4) for (let i = 0; i < 4; i++) { const r = mesh(tor(0.235 + (i === 2 ? 0.03 : i === 3 ? -0.03 : 0), 0.085, 40).rotateX(1.5708), c, 0, 0.05 + i * 0.145, 0); r.scale.z = 0.8; g.add(r); }
  if (t === 5) for (const s of [-1, 1]) g.add(mesh(ball(0.028, 10, 8), '#ffc91f', s * 0.12, 0.4, 0.19));
  if (look.legs === 3) { const sk = new THREE.LatheGeometry([new THREE.Vector2(0.2, 0.04), new THREE.Vector2(0.27, -0.06), new THREE.Vector2(0.43, -0.3)], 48), p = sk.attributes.position; for (let i = 0; i < p.count; i++) { const an = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.sign(Math.sin(an * 12)) * ss(0.02, -0.3, p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } sk.computeVertexNormals(); g.add(mesh(sk, flat(legs, { side: 2, key: 'd' }))); }
  return g;
}

const rims = {};
/** A thick coloured edge round the whole character, like a sticker. Pushed back in depth so it only shows outside the silhouette. */
const rim = (c, w) => (rims[c + w] ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, w: { value: w } },
  vertexShader: 'uniform float w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);m.xyz+=normalize(normalMatrix*normal)*w;gl_Position=projectionMatrix*m;vec4 q=projectionMatrix*vec4(m.xy,m.z-1.1,1.);gl_Position.z=q.z/q.w*gl_Position.w;}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}' }));

export class Avatar {
  /** mode 'mirror': copies you like a mirror (dance). 'real': true left/right (tennis). */
  constructor(look, { mode = 'mirror', twos = false } = {}) {
    this.mode = mode; this.twos = twos; this.root = new THREE.Group(); this.target = restPose(); this.p = restPose(); this.pv = new Float32Array(N); this.live = false; this.face = 'smile'; this.faceT = 0; this.time = Math.random() * 9; this.fx = null; this.fxT = 0;
    this.big = this.fat = this.scale = this.len = 1; this.energy = 0; this.groove = 1; this.yaw = 0; this.look3 = 0; this.handW = [V(), V()]; this.lag = V(); this.air = 0; this.land = 0; this.held = 0;
    // for whoever plays a scene with the figure (gags.js): own: he turns the root himself. swell: the exact size of the head, 0 is as usual. eyeY: eyes up or down. drop: -1 lets the cape hang the other way. mask: a picture instead of the face, { key, draw(g) }. extra: what he has on him, moved last (rivals.js)
    this.own = false; this.swell = this.eyeY = 0; this.drop = 1; this.mask = this.extra = null;
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 512; this.cg = this.cv.getContext('2d'); this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; this.setLook(look);
  }
  setLook(look) {
    this.look = look; this.root.traverse((o) => { if (o.isMesh && !o.userData.hull) o.geometry.dispose(); }); this.root.clear(); this.key = ''; const c1 = hex(look.c1), c2 = hex(look.c2), c3 = hex(look.c3), c4 = hex(look.c4), t = look.top;
    this.bd = [[1, 1, 1], [1.22, 0.96, 1.02], [0.98, 0.8, 1.16]][look.build]; const wide = [1, 1.25, 1.04][look.build];
    const body = this.body = new THREE.Group(); this.root.add(body); this.torso = new THREE.Group(); body.add(this.torso); this.shell = torso(look); this.shell.scale.set(wide, 1, wide); this.torso.add(this.shell, mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 16), c1, 0, NECK, 0));
    this.head = new THREE.Group(); this.torso.add(this.head); const h = head(look, this.tex, worn(look)); this.top = h.top; h.g.position.y = 0.36; this.head.add(h.g); this.head.position.y = NECK; this.springs = h.springs; this.hat = h.hat;
    const sleeve = t === 3 || t === 5 ? 0.42 : 0.9, sc = t === 2 ? c2 === c3 ? PAPER : c2 : t === 5 ? PAPER : c3, puff = t === 4, armPaint = [`if(vRest.y>.9)base=uC2;if(abs(vRest.x)<.2)base=uC2;`, 'if(vRest.y>.88)base*=.72;', 'if(vRest.y>.88&&mod(floor(vRest.y*50.),2.)<1.)base=uC2;', 'if(vRest.y>.9)base=uC2;', '', ''][t];
    const sm = ink(sc, { key: 'slv' + t, rest: true, uniforms: { uC2: { value: new THREE.Color(t === 2 ? c3 : c2) } }, decl: 'uniform vec3 uC2;', paint: armPaint }), skin = ink(c1, { rest: true, key: 'sk' });
    this.arms = [1, -1].map((s, k) => {
      const base = new Limb(skin, (u) => 0.056), slv = new Limb(sm, puff ? (u) => 0.095 + 0.03 * Math.abs(Math.sin(u * 12.6)) : (u) => (sleeve < 0.5 ? 0.09 + u * 0.03 : 0.088 + 0.012 * Math.sin(u * 3) + (u > 0.9 ? -0.012 : 0)) * (t === 1 ? 1.15 : 1), { to: sleeve }); slv.cap = true; body.add(base.mesh, slv.mesh);
      const hand = new THREE.Group(); body.add(hand); const gl = PAPER; hand.add(mesh(ball(0.092, 20, 14), gl, 0, 0.05, 0, [1, 1.05, 0.72]), mesh(tor(0.055, 0.025, 20).rotateX(1.5708), gl, 0, -0.03, 0)); for (const q of [-1, 0, 1]) { const l = mesh(new THREE.CapsuleGeometry(0.007, 0.045), INK, q * 0.032, 0.05, -0.07); l.userData.noInk = true; hand.add(l); }
      const fingers = [-1, 0, 1].map((q) => { const m = mesh(new THREE.CapsuleGeometry(0.034, 0.085, 6, 12).translate(0, 0.055, 0), gl, q * 0.056, 0.1, 0); hand.add(m); return m; }), thumb = mesh(new THREE.CapsuleGeometry(0.034, 0.06, 6, 12).translate(0, 0.045, 0), gl, -s * 0.075, 0.03, 0.02); hand.add(thumb);
      return { base, slv, hand, fingers, thumb, s, k, S: V(), E: V(), H: V(), open: 0.6 };
    });
    const lg = look.legs, bare = lg === 1 || lg === 3, lm = ink(c4, { rest: true, key: 'leg' + lg, uniforms: { uC2: { value: new THREE.Color(c2) } }, decl: 'uniform vec3 uC2;', paint: lg === 0 ? 'if(abs(vRest.x)<.16)base=uC2;if(vRest.y>.93)base*=.72;' : '' });
    this.legs = [1, -1].map((s, k) => {
      const under = new Limb(skin, () => 0.068), pant = lg === 3 ? null : new Limb(lm, [(u) => (0.125 + 0.03 * Math.sin(u * 3.1) - (u > 0.93 ? 0.03 : 0)) * wide, (u) => (0.125 + u * 0.03) * wide, (u) => (0.115 - 0.03 * Math.sin(u * 3.1) + ss(0.5, 1, u) * 0.1) * wide][lg], { to: lg === 1 ? 0.48 : 0.93 }); body.add(under.mesh); if (pant) body.add(pant.mesh); if (bare) { const so = new Limb(flat(PAPER), () => 0.08, { from: 0.72, to: 0.97, n: 6 }); body.add(so.mesh); under.sock = so; }
      const f = new THREE.Group(); body.add(f); f.add(mesh(ball(1), c2, 0, 0.055, 0.06, [0.115, 0.095, 0.19]), mesh(ball(1), PAPER, 0, 0.03, 0.17, [0.105, 0.07, 0.1]), mesh(box(0.235, 0.075, 0.45, 0.035), PAPER, 0, -0.035, 0.065), mesh(tor(0.085, 0.032, 22).rotateX(1.5708), c2, 0, 0.12, -0.02), mesh(box(0.085, 0.11, 0.05, 0.02), PAPER, 0, 0.14, 0.09)); for (const q of [0, 1]) f.add(mesh(new THREE.CapsuleGeometry(0.014, 0.08).rotateZ(1.5708), INK, 0, 0.115 - q * 0.02, 0.13 + q * 0.045));
      return { under, pant, f, s, k, S: V(), E: V(), H: V(s * 0.2, 0.08, 0.03) };
    });
    // tail and back pieces
    this.tail = null; const tr = { 0: (u) => 0.045, 1: (u) => 0.05 + 0.1 * Math.sin(Math.min(1, u * 1.08) * 3.14) ** 1.2, 4: (u) => 0.13 * (1 - u) + 0.03, 7: (u) => 0.03 + (u > 0.82 ? 0.06 * Math.sin((u - 0.82) * 17) : 0) }[look.species]; if (tr) { this.tail = new Limb(ink(c1, { rest: true, key: 'tail', uniforms: { uC2: { value: new THREE.Color(look.species === 7 ? c1 : c2) } }, decl: 'uniform vec3 uC2;', paint: 'if(vRest.y>.76)base=uC2;' }), tr); this.torso.add(this.tail.mesh); }
    const b = look.back, bg = new THREE.Group(); this.cloth = null; this.wings = null; this.torso.add(bg);
    if (b === 1 || b === 4) { const geo = new THREE.PlaneGeometry(1, 1, 8, 12); this.cloth = mesh(geo, ink(c2, { side: 2, key: 'cl' + b, paint: b === 1 ? 'if(vRest.y<-.36)base=uPaper;' : '' })); this.cloth.frustumCulled = false; bg.add(this.cloth); if (b === 1) bg.add(mesh(tor(0.135, 0.062, 28).rotateX(1.45), c2, 0, 0.61, 0.01)); }
    if (b === 2) bg.add(mesh(box(0.38, 0.44, 0.2, 0.08), c2, 0, 0.32, -0.28), mesh(box(0.28, 0.18, 0.08, 0.035), PAPER, 0, 0.22, -0.39));
    if (b === 3) { const q = grp(mesh(box(0.7, 0.36, 0.2, 0.04), c2), mesh(tor(0.2, 0.022, 20, Math.PI), INK, 0, 0.17)); for (const s of [-1, 1]) q.add(mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 26).rotateX(1.5708), PAPER, s * 0.2, 0, -0.1), mesh(ball(0.05, 12, 10), INK, s * 0.2, 0, -0.11)); q.position.set(0, 0.36, -0.3); q.rotation.z = 0.12; bg.add(q); }
    if (b === 5) this.wings = [-1, 1].map((s) => { const w = grp(mesh(shape([[0, 0], [0.2, 0.42, 0.62, 0.5], [0.52, 0.3], [0.6, 0.18], [0.44, 0.1], [0.48, -0.04], [0.3, -0.08], [0.1, -0.1, 0, 0]], 0.02), PAPER, 0, 0, 0, [s, 1, 1])); w.position.set(s * 0.06, 0.38, -0.2); bg.add(w); return w; });
    outline(this.root); if (this.stick) this.sticker(...this.stick); this.setFace(this.face, 0); this.snap = true;
  }
  sticker(color, w = 0.075) { this.stick = [color, w]; const l = []; this.root.traverse((o) => { if (o.userData.rim) l.push(o); }); l.forEach((o) => o.removeFromParent()); const ms = []; this.root.traverse((o) => { if (o.isMesh && !o.userData.hull && !o.userData.noInk) ms.push(o); }); for (const o of ms) { const r = new THREE.Mesh(o.geometry, rim(color, w)); r.userData.hull = r.userData.rim = true; r.frustumCulled = false; o.add(r); } }
  setPose(p) { this.target.set(p); }
  setFace(f, secs = 1) { this.face = f; this.faceT = secs; }
  effect(fx, secs = 5) { this.fx = fx; this.fxT = secs; }
  /** A fall: 'trip' tips sideways and springs back, 'flat' goes down and stays for a while. side: where to, along his own x: for somebody who faces you 1 is the right of the picture. Without it, any side. */
  tumble(secs = 0.75, flat = false, side = 0) { this.tum = { t: 0, secs, flat, s: side ? -Math.sign(side) : Math.random() < 0.5 ? -1 : 1 }; }
  hop(v = 3) { if (!this.air) { this.air = 1e-3; this.hopV = v; } }
  /** beat: running beat count. `live` follows a real body tightly; otherwise poses snap with cartoon overshoot, held "on twos". */
  update(dt, beat = 0) {
    this.held += dt; if (this.twos && this.held < 1 / 15 && !this.snap) return; dt = Math.max(1e-3, Math.min(this.held, 0.08)); this.held = 0; this.time += dt; const p = this.p, q = this.target; let en = 0;
    for (let i = 0; i < 32; i++) { const o = p[i]; if (this.live || this.snap) p[i] += (q[i] - p[i]) * (this.snap ? 1 : 1 - Math.exp(-dt * 22)); else { const n = Math.ceil(dt / 0.012), h = dt / n; for (let j = 0; j < n; j++) { this.pv[i] += ((q[i] - p[i]) * 330 - this.pv[i] * 21) * h; p[i] += this.pv[i] * h; } } if (i < 12) en += Math.abs(p[i] - o); }
    this.snap = false; p[32] = q[32]; p[33] = q[33]; p[34] = q[34]; this.energy = lerp(this.energy, Math.min(1, en / dt / 14), 1 - Math.exp(-dt * 6)); if (this.fxT > 0 && (this.fxT -= dt) <= 0) this.fx = null; if (this.faceT > 0 && (this.faceT -= dt) <= 0) this.setFace('smile', 0);
    const s = sanitize(Float32Array.from(p));
    if (this.mode === 'real') { for (let i = 0; i < 6; i++) { const a = s[i], b = s[6 + i]; s[i] = i % 3 ? b : -b; s[6 + i] = i % 3 ? a : -a; const c = s[12 + i], d = s[18 + i]; s[12 + i] = i % 3 ? d : -d; s[18 + i] = i % 3 ? c : -c; } for (const i of [24, 26, 27, 28, 30]) s[i] *= -1; [s[32], s[33]] = [s[33], s[32]]; }
    const ph = beat % 1, bob = Math.exp(-ph * 4.5) * this.groove, sway = Math.sin(beat * Math.PI / 2) * this.groove, k = (r) => 1 - Math.exp(-dt * r);
    if (this.air) { this.air += this.hopV * dt; this.hopV -= 12 * dt; if (this.air <= 0) { this.air = 0; this.land = 1; } } this.land *= Math.exp(-dt * 8);
    const jump = Math.max(0, s[31]) * 0.8 + this.air, crouch = Math.max(0, -s[31]) * 0.62 + this.land * 0.2 + bob * 0.075, sq = 1 - (this.land * 0.13 + bob * 0.03) + Math.min(0.13, this.air * 0.3), hipY = HIP - crouch * 0.62 + jump, X = s[30] * 0.55 + sway * 0.06;
    this.torso.position.set(X, hipY, 0); this.torso.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); this.torso.rotation.set(s[25] + 0.05 + crouch * 0.35, s[26] * 0.8 + sway * 0.13, -s[24] * 0.8 - sway * 0.05);
    const on = (x) => (this.fx === x ? 1 : this.wear?.[x] || 0); /* wear: supers that add up, 0 to 1 each (dance.js) */ this.big = this.swell || lerp(this.big, (1 + on('bighead')) * (1 - 0.3 * on('tiny')), k(9)); this.fat = lerp(this.fat, 1 + 1.1 * on('balloon'), k(8)); this.scale = lerp(this.scale, 1 - 0.5 * on('tiny'), k(9)); this.len = lerp(this.len, 1 + 0.75 * on('noodle'), k(9)); const { fat, big } = this, wob = on('noodle');
    this.head.rotation.set(-s[29] * 0.7 - 0.05 + bob * 0.12 - crouch * 0.25, s[28] * 0.9, -s[27] + s[24] * 0.3 + sway * 0.1); this.head.scale.setScalar(big * this.bd[2] / (0.6 + 0.4 * sq)); const w0 = [1, 1.25, 1.04][this.look.build]; this.shell.scale.set(w0 * fat, 1 + (fat - 1) * 0.15, w0 * fat * (1 + (fat - 1) * 0.5));
    this.body.scale.set(this.bd[1] * this.scale * (this.bd[0] > 1 ? 1.02 : 1), this.bd[1] * this.scale, this.bd[1] * this.scale); this.torso.updateMatrix(); const M = this.torso.matrix, len = L * this.len, hc = V(0, NECK + 0.36 * big, 0).applyMatrix4(M);
    for (const a of this.arms) {
      const o = a.k * 6; a.S.set(a.s * (0.235 * w0 + (fat - 1) * 0.12), SH - 0.02, 0).applyMatrix4(M); a.E.set(s[o], s[o + 1], s[o + 2]).multiplyScalar(len).add(a.S); a.H.set(s[o + 3], s[o + 4], s[o + 5]).multiplyScalar(len).add(a.E);
      if (wob) { a.E.x += Math.sin(this.time * 13 + a.k) * 0.18 * wob; a.H.y += Math.sin(this.time * 11 + a.k * 2) * 0.15 * wob; }
      for (const [v, r] of [[a.E, 0.44], [a.H, 0.53]]) { const R = r * big * this.bd[2], dx = v.x - hc.x, dy = v.y - hc.y, d = Math.hypot(dx, dy, v.z); if (d < R) v.z = Math.max(v.z, Math.sqrt(Math.max(0, R * R - dx * dx - dy * dy))); const by = v.y - hipY; if (by > -0.12 && by < 0.6) { const br = 0.3 * w0 * fat + 0.04, bx = v.x - X; if (Math.hypot(bx, v.z) < br) v.z = Math.sqrt(Math.max(0.01, br * br - bx * bx)) * 0.85; } }
      a.base.update(a.S, a.E, a.H, 1 + (fat - 1) * 0.5); a.slv.update(a.S, a.E, a.H, 1 + (fat - 1) * 0.6); a.hand.position.copy(a.H); a.hand.quaternion.setFromUnitVectors(V(0, 1, 0), V().copy(a.H).sub(a.E).normalize());
      a.open = lerp(a.open, [0.5, 0, 1][s[32 + a.k]], k(16)); a.fingers.forEach((f, i) => { f.scale.y = 0.45 + a.open * 0.75; f.rotation.set((1 - a.open) * 1.25, 0, -(i - 1) * (0.04 + a.open * 0.42)); }); a.thumb.rotation.z = a.s * (0.5 + a.open * 0.55); a.hand.scale.setScalar((1.22 + a.open * 0.12) * (0.6 + 0.4 * fat));
    }
    for (const l of this.legs) {
      const o = 12 + l.k * 6, st = Math.max(0, Math.sin(beat * Math.PI + (l.k ? Math.PI : 0))) * 0.06 * this.groove; l.S.set(l.s * 0.115 * w0, 0.0, 0).applyMatrix4(M); let fx = X * 0.4 + l.s * (0.24 + crouch * 0.22), fy = 0.08 + st + jump * 0.9, fz = 0.04;
      if (s[34]) { const kx = (s[o] + s[o + 3]) * 0.4, ky = (s[o + 1] + s[o + 4]) * 0.4; fx = lerp(fx, l.S.x + kx, 0.75); fy = Math.max(fy, Math.min(0.7, 0.08 + (0.7 + ky) * 1.1)); fz += Math.max(0, fy - 0.08) * 0.35; } if (this.walk !== undefined) { const w = this.walk + (l.k ? Math.PI : 0); fz += Math.cos(w) * 0.34; fy += Math.max(0, Math.sin(w)) * 0.24; } const ft = this.feet?.[l.k]; if (ft) { fx = ft[0]; fy = ft[1]; fz = ft[2]; } const kk = k(ft ? 30 : 18); l.H.x += (fx - l.H.x) * kk; l.H.y += (fy - l.H.y) * kk; l.H.z += (fz - l.H.z) * kk;
      const an = V(l.H.x, l.H.y + 0.06, l.H.z - 0.02), d = l.S.distanceTo(an), h = Math.sqrt(Math.max(0, 0.375 ** 2 - (d / 2) ** 2)); l.E.copy(l.S).add(an).multiplyScalar(0.5); l.E.x += l.s * h * 0.72; l.E.z += h * 0.7 + 0.02;
      l.under.update(l.S, l.E, an, 1 + (fat - 1) * 0.4); l.pant?.update(l.S, l.E, an, 1 + (fat - 1) * 0.6); l.under.sock?.update(l.S, l.E, an); l.f.position.copy(l.H); l.f.rotation.set(ft ? ft[3] : jump * 0.5, l.s * 0.42, 0); l.f.scale.setScalar(1.12);
    }
    // everything loose drags behind
    const vx = (X - (this.px ?? X)) / dt, vy = (hipY - (this.py ?? hipY)) / dt, hv = (this.head.rotation.z - (this.ph ?? 0)) / dt; this.px = X; this.py = hipY; this.ph = this.head.rotation.z; this.lag.x += (cl(-vx * 0.25, -1, 1) - this.lag.x) * k(9); this.lag.y += (cl(-vy * 0.3, -1, 1) - this.lag.y) * k(9);
    for (const e of this.springs) { const n = 3, h = dt / n; for (let j = 0; j < n; j++) { e.v += (-150 * e.a - 8 * e.v - (hv * 1.2 - vx * 3) * e.k * 6) * h; e.a = cl(e.a + e.v * h, -0.8, 0.8); e.w += (-150 * e.b - 7 * e.w + vy * e.k * 26) * h; e.b = cl(e.b + e.w * h, -0.6, 0.6); } e.g.rotation.z = e.z + e.a; e.g.rotation.x = e.x + e.b; }
    if (this.tail) { const w = Math.sin(this.time * 3.6) * 0.16 - this.lag.x, sp = this.look.species, up = [0.5, 0.18, 0, 0, -0.28, 0, 0, 0.28][sp]; this.tail.update(V(0, 0.04, -0.1), V(w * 0.5, -0.12 + (sp === 4 ? -0.05 : 0), -0.42), V(w * 1.5, up + this.lag.y * 0.2, -0.62)); }
    if (this.wings) this.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.35 + 0.5 * Math.abs(Math.sin(this.time * (3 + this.energy * 8)))); });
    if (this.cloth) { const g = this.cloth.geometry.attributes.position, sc = this.look.back === 1; for (let i = 0; i < g.count; i++) { const u = (i % 9) / 8 - 0.5, v = Math.floor(i / 9) / 12, wv = Math.sin(v * 6 - this.time * 7); sc ? g.setXYZ(i, -0.1 + u * 0.17 - v * (0.35 + this.lag.x * 0.5) + wv * 0.03, 0.58 - v * (0.5 - this.energy * 0.35) + wv * 0.07 * v + this.lag.y * v * 0.2, -0.16 - v * 0.35 + u * 0.1) : g.setXYZ(i, u * (0.42 + v * 0.62) + this.lag.x * v * 0.5, 0.56 - v * 0.98 * this.drop + this.lag.y * v * v * 0.3, -0.22 - v * (0.14 + this.energy * 0.3) + Math.cos(u * 14) * 0.04 * v + wv * 0.05 * v); } g.needsUpdate = true; this.cloth.geometry.computeVertexNormals(); }
    this.paint();
    if (this.tum) { const u = this.tum, T = (u.t += dt), i = Math.min(1, T / 0.16), o = Math.max(0, T - u.secs + 0.28) / 0.28, a = o >= 1 ? 0 : (i * i + Math.sin(Math.min(1, Math.max(0, T - 0.16) / 0.2) * 3.14) * -0.14) * (1 - o * o); this.body.rotation.set(u.flat ? -1.42 * a : 0, 0, u.flat ? 0 : u.s * 1.05 * a); this.body.position.y = (u.flat ? 0.2 : 0.06) * a; if (o >= 1) { this.tum = null; this.land = 1; } }
    if (!this.own) this.root.rotation.y = lerp(this.root.rotation.y, this.yaw, k(9)); this.extra?.update(dt); this.root.updateMatrixWorld(true); this.arms.forEach((a, i) => a.hand.localToWorld(this.handW[i].set(0, 0.08, 0)));
  }
  /** Redraws the face, but only when the drawing would change. Works on its own too, for somebody who stands quite still. The face 'sleep' has its eyes shut. */
  paint() {
    const m = this.mask, nap = this.face === 'sleep', bl = nap || (this.time % 3.7 < 0.13 && this.face === 'smile') ? 1 : 0, lx = Math.round(cl(this.look3 + this.lag.x * 0.5, -1, 1) * 4) / 4, ly = Math.round(cl(this.eyeY, -1, 1) * 4) / 4, key = m ? m.key : `${this.face}${bl}${lx}${ly}`; if (key === this.key) return;
    this.key = key; if (m) m.draw(this.cg); else drawFace(this.cg, this.look, nap ? 'smile' : this.face, bl, lx, ly); this.tex.needsUpdate = true;
  }
  headWorld(out = V()) { return this.head.localToWorld(out.set(0, this.top, 0)); }
  dispose() { this.root.traverse((o) => { if (o.isMesh && !o.userData.hull) o.geometry.dispose(); }); this.tex.dispose(); }
}
export { mesh, grp, ball, box, tor, shape, lathe, flat, hull, PAPER, INK };
