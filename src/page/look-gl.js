// From pen strokes (look-pen.js) to something a phone can draw 60 times a second.
// A drawing is two meshes: flat shapes that hide what is behind them (ordinary, solid), and ink, which darkens whatever is under it. Darkening is the same in any order, so ink never has to be sorted, and crossing lines get darker by themselves, as with a real pen.
import * as THREE from 'three';
import { EXTRA } from './look-pen.js';
export const LAYER = 0.0028, BONES = 13, LIMBS = 4;
const hex = (l) => { const a = new Float32Array(l.length * 3); l.forEach((h, i) => [1, 3, 5].forEach((k, j) => (a[i * 3 + j] = parseInt(h.slice(k, k + 2), 16) / 255))); return a; };
export const PAL = { now: hex(['#2140ad', '#0d7a45', '#d3202c', '#17161c', '#75757d']), old: hex(['#0b5c38', '#0b5c38', '#0b5c38', '#17161c', '#75757d']) };
export const PAPER = { blue: '#f8f4e8', green: '#f6f3e5', none: '#fcf9f0', old: '#eedfb8' };
function noise() { // soft paper noise, the same every time: r slow, g fine, b grain
  const n = 128, a = new Uint8Array(n * n * 4); let s = 77; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >> 8 & 1023) / 1023, lay = (m) => { const t = Array.from({ length: m * m }, rnd); return (x, y) => { x = x / n * m; y = y / n * m; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => t[(a % m) + (b % m) * m]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const A = lay(16), B = lay(64); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { a[i] = A(x, y) * 255; a[i + 1] = B(x, y) * 255; const g = rnd(); a[i + 2] = (rnd() < 0.012 ? 0.1 : 0.62 + g * 0.38) * 255; a[i + 3] = 255; }
  const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** Shared by every drawing. uPx: how big one pixel of the screen is, one metre away. */
export const U = { uPal: { value: PAL.now }, uFlat: { value: hex(['#f8f4e8', '#f8f4e8', '#fffdf6', '#fff1d6', '#1a1220', '#e2b090', '#f3e6da', '#e2766f', '#e79a94', '#8b9dbf', '#d79a94', '#3f9468']) }, uNoise: { value: null }, uPx: { value: 0.001 } };
export const paperNow = (c) => { const a = U.uFlat.value; a[0] = a[3] = c.r; a[1] = a[4] = c.g; a[2] = a[5] = c.b; };
const RIG = `
#ifdef RIG
uniform vec4 uB[${BONES * 2}]; uniform vec4 uL[${LIMBS * 2}];
#endif
void place(inout vec2 p, inout vec2 n, float bone, vec2 wob) {
#ifdef RIG
  if (bone > 15.5) { int l = int(bone - 15.5) * 2; vec4 a = uL[l], b = uL[l + 1]; float t = p.x, u = 1. - t; vec2 d = normalize(mix(a.zw - a.xy, b.xy - a.zw, t) + vec2(1e-5, 0.)); vec2 q = vec2(-d.y, d.x); p = a.xy * u * u + a.zw * 2. * u * t + b.xy * t * t + q * (p.y + wob.x) ; n = q * n.x; }
  else { int k = int(bone + .5) * 2; vec4 m = uB[k]; p += wob; p = vec2(m.x * p.x + m.z * p.y, m.y * p.x + m.w * p.y) + uB[k + 1].xy; n = vec2(m.x * n.x + m.z * n.y, m.y * n.x + m.w * n.y); }
#else
  p += wob;
#endif
}`;
const INKV = `attribute vec2 aN; attribute vec4 aS; attribute vec4 aK; attribute vec4 aR; uniform float uFr, uPx, uWild, uW; varying vec4 vS; varying vec3 vK; varying float vC;
float h(float i) { return fract(sin(mod(i, 1024.) * 127.1 + 3.) * 43758.5453) * 2. - 1.; } float N(float x) { float i = floor(x), f = x - i; return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }${RIG}
void main() { vec2 p = position.xy, n = aN * uW; float s = aS.x, sd = aS.w, fr = uFr * 41.3; vec2 w = vec2(N(s + sd), N(s + sd + 311.)) * .75 + vec2(N(s + sd + fr), N(s + sd + 523. + fr)) * .6 * uWild; float wide = 1. + .24 * N(s * .6 + sd + 700. + fr);
  place(p, n, aR.y, w * aR.x);
#ifdef USE_INSTANCING
  mat4 M = modelMatrix * instanceMatrix;
#else
  mat4 M = modelMatrix;
#endif
  vec4 mv = viewMatrix * M * vec4(p, position.z, 1.); float hw = length(n) * length(M[0].xyz), k = hw > 1e-6 ? max(1., .8 * uPx * -mv.z / hw) : 1.; n *= k * (aS.z == 0. ? wide : 1.);
  vS = vec4(s, aS.y, aS.z, sd); vK = aK.xyw; vK.z *= inversesqrt(k); vC = aK.z; gl_Position = projectionMatrix * viewMatrix * M * vec4(p + n, position.z, 1.); }`;
const INKF = `uniform vec3 uPal[5]; uniform sampler2D uNoise; uniform vec4 uShow; uniform float uGhost, uTint; varying vec4 vS; varying vec3 vK; varying float vC;
void main() { if (vK.y > uShow.x) discard; float d = floor(vK.x + 1e-4); if (d > .5 && vK.x - d > (d > 1.5 ? uShow.z : uShow.y)) discard; float c = uTint > -.5 ? uTint : vC, a = vK.z;
  if (vS.z != 0.) { if (dot(vS.yz, vS.yz) > 1.) discard; } else if (vS.w > 0.) { vec4 n = texture2D(uNoise, vec2(vS.x * .031 + vS.w * .173, vS.w * .37 + vS.y * .012)), m = texture2D(uNoise, vec2(vS.x * .31, vS.w * .11 + vS.y * .05)); a *= (.8 + .3 * n.r) * (1. - .7 * smoothstep(.76, .8, n.g)) * (.88 + .2 * m.g) * (1. - smoothstep(.7, 1., abs(vS.y) + (m.r - .5) * .4) * .75); }
  vec3 ink = c < .5 ? uPal[0] : c < 1.5 ? uPal[1] : c < 2.5 ? uPal[2] : c < 3.5 ? uPal[3] : uPal[4]; if (uGhost < 1.) ink = mix(vec3(dot(ink, vec3(.3, .5, .2)) + .12), ink, .35); gl_FragColor = vec4(mix(vec3(1.), ink, clamp(a, 0., 1.) * uGhost), 1.); }`;
const FLATV = `attribute vec3 aF; uniform vec4 uShow; varying float vC; varying vec2 vP;${RIG}
void main() { vec2 p = position.xy, n = vec2(0.); vP = p; vC = aF.x; place(p, n, aF.y, vec2(0.));
#ifdef USE_INSTANCING
  mat4 M = modelMatrix * instanceMatrix;
#else
  mat4 M = modelMatrix;
#endif
  gl_Position = projectionMatrix * viewMatrix * M * vec4(p, position.z, 1.); if (aF.z > uShow.x) gl_Position = vec4(9., 9., 9., 1.); }`;
const FLATF = `uniform vec3 uFlat[12]; uniform sampler2D uNoise; uniform float uSq; varying float vC; varying vec2 vP;
void main() { int i = int(vC + .5); vec3 c = i == 0 ? uFlat[0] : i == 1 ? uFlat[1] : i == 2 ? uFlat[2] : i == 3 ? uFlat[3] : i == 4 ? uFlat[4] : i == 5 ? uFlat[5] : i == 6 ? uFlat[6] : i == 7 ? uFlat[7] : i == 8 ? uFlat[8] : i == 9 ? uFlat[9] : i == 10 ? uFlat[10] : uFlat[11]; vec3 n = texture2D(uNoise, vP * 2.7).rgb; if (i != 3 && i != 4) c *= .972 + .03 * n.b;
  if (i == 1 && uSq > 0.) { vec2 g = vP * uSq, f = fwidth(g), l = abs(fract(g) - .5); vec2 q = 1. - smoothstep(vec2(.0), f * 1.2, .5 - l); c = mix(c, c * vec3(.62, .79, .89), max(q.x, q.y) * .42); } gl_FragColor = vec4(c, 1.); }`;
const same = (o, rig) => ({ uniforms: o, side: THREE.DoubleSide, defines: rig ? { RIG: 1 } : {} });
export const MULTIPLY = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor };
/** show: x how far it has been drawn, y how much of the pattern is there, z how far it is coloured in. */
export function materials(rig = false) {
  if (!U.uNoise.value) U.uNoise.value = noise(); const show = { value: new THREE.Vector4(1, 1, 0, 0) }, u = { uShow: show, uFr: { value: 0 }, uWild: { value: 1 }, uGhost: { value: 1 }, uW: { value: 1 }, uTint: { value: -1 }, uSq: { value: 0 }, uB: { value: new Float32Array(BONES * 8) }, uL: { value: new Float32Array(LIMBS * 8) } };
  for (let i = 0; i < BONES; i++) { u.uB.value[i * 8] = 1; u.uB.value[i * 8 + 3] = 1; }
  return { u, ink: new THREE.ShaderMaterial({ ...same({ ...U, ...u }, rig), ...MULTIPLY, vertexShader: INKV, fragmentShader: INKF }), flat: new THREE.ShaderMaterial({ ...same({ ...U, ...u }, rig), vertexShader: FLATV, fragmentShader: FLATF }) };
}
/** Geometry of a finished Rec: { ink: [lines, with pattern, with colouring], flat, way: where the pen was at which moment }. Units: 1 = rec.s pixels, y up. */
export function build(rec, omit = [[]]) {
  const S = 1 / rec.s, P = [], Nn = [], A = [], K = [], Q = [], I = omit.map(() => [[], [], []]); let nv = 0, x0 = 9, x1 = -9;
  const all = [...rec.ink, ...rec.flat].sort((a, b) => a.part - b.part || a.z - b.z), len = (k) => k.p && 'w' in k ? k.p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - k.p[i - 1][0], q[1] - k.p[i - 1][1]) : 0), 0) * (k.limb >= 0 ? 0.5 * rec.s : 1) : 1; let sum = 0; for (const k of all) if (k.part >= 0) sum += (k.L = len(k)); let at = 0; for (const k of all) { k.o0 = k.part < 0 ? 0 : at / sum; if (k.part >= 0) at += k.L; k.o1 = k.part < 0 ? 0 : at / sum; }
  for (const k of rec.flat) if (k.part >= 0) { let e = 0; for (const q of rec.ink) if (q.bone === k.bone && q.part === k.part && !q.kind && q.z === k.z + 0.5) e = Math.max(e, q.o1); if (e) k.o0 = k.o0 + (e - k.o0) * 0.8; } // the paper of a head is there when its outline is
  for (const k of rec.ink) if (k.p && k.limb < 0) for (const q of k.p) { x0 = Math.min(x0, q[0] * S); x1 = Math.max(x1, q[0] * S); }
  const when = (k, x) => k.at ? k.kind + k.at : k.kind ? k.kind + Math.max(0.015, Math.min(0.985, (x * S - x0) / (x1 - x0 || 1) + ((k.seed * 0.37) % 1 - 0.5) * 0.1)) : 0, vert = (x, y, z, nx, ny, a, b, c, d, w, o, col, al, ro, bone) => { P.push(x, y, z); Nn.push(nx, ny); A.push(a, b, c, d); K.push(w, o, col, al); Q.push(ro, bone, 0, 0); return nv++; };
  for (const k of rec.ink) { const z = k.z * LAYER, ix = omit.reduce((l, o, i) => (o.includes(k.bone) || l.push(I[i][k.kind]), l), []), tri = (...t) => { for (const l of ix) l.push(...t); };
    if (k.fill) { const c = k.fill.slice(); if (c.length > 3 && Math.hypot(c[0][0] - c[c.length - 1][0], c[0][1] - c[c.length - 1][1]) < 0.01) c.pop(); const b = nv; for (const q of c) vert(q[0] * S, -q[1] * S, z, 0, 0, 0, 0, 0, 0, when(k, q[0]), k.o0, k.col, k.a, 0, k.bone); for (const t of THREE.ShapeUtils.triangulateShape(c.map((q) => new THREE.Vector2(q[0], q[1])), [])) tri(b + t[0], b + t[1], b + t[2]); continue; }
    if (k.blob) { const w = k.w * S * 0.62, b = nv; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) vert(k.blob[0] * S, -k.blob[1] * S, z, u * w, v * w, 0, u, v * 1.0001, 0, when(k, k.blob[0]), k.o1, k.col, k.a, 0, k.bone); tri(b, b + 1, b + 2, b, b + 2, b + 3); continue; }
    const p = k.p, L = k.limb >= 0, hw = k.w * S / 2; let d = 0, prev = -1; const tot = p.reduce((s, q, i) => s + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0) || 1;
    for (let i = 0; i < p.length; i++) { const a = p[i - 1], b = p[i], c = p[i + 1]; if (a) d += Math.hypot(b[0] - a[0], b[1] - a[1]); const end = k.taper ? Math.min(1, 0.3 + Math.min(d, tot - d) / 40) : 1, s = d * k.f, o = k.o0 + (k.o1 - k.o0) * d / tot, wn = when(k, b[0]);
      const put = (nx, ny, link) => { const x = L ? b[0] : b[0] * S, y = L ? b[1] * S : -b[1] * S, m = [1, -1].map((e) => vert(x, y, z, L ? e * hw * end : nx * e * hw * end, L ? 0 : -ny * e * hw * end, s, e, 0, k.seed + 1, wn, o, k.col, k.a, k.rough * S * (k.taper && !i ? 0.3 : 1), k.bone)); if (link && prev >= 0) tri(prev, prev + 1, m[0], prev + 1, m[1], m[0]); prev = m[0]; };
      if (L) { put(0, 0, i > 0); continue; } const n = (u, v) => { const x = v[0] - u[0], y = v[1] - u[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, na = a && n(a, b), nc = c && n(b, c);
      if (na && nc) { const dt = na[0] * nc[0] + na[1] * nc[1]; if (dt < 0.35) { put(...na, true); put(...nc, false); } else { const mx = na[0] + nc[0], my = na[1] + nc[1], l = 2 / (mx * mx + my * my || 1); put(mx * l, my * l, true); } } else put(...(na || nc), !!a); } }
  const F = [], C = [], FI = []; let fv = 0; for (const k of rec.flat) { const c = k.p.slice(); if (c.length > 3 && Math.hypot(c[0][0] - c[c.length - 1][0], c[0][1] - c[c.length - 1][1]) < 0.01) c.pop(); const b = fv; for (const q of c) { F.push(q[0] * S, -q[1] * S, k.z * LAYER); C.push(k.col, k.bone, k.o0); fv++; } for (const t of THREE.ShapeUtils.triangulateShape(c.map((q) => new THREE.Vector2(q[0], q[1])), [])) FI.push(b + t[0], b + t[1], b + t[2]); }
  const way = []; for (const k of all) if (k.p && 'w' in k && k.part >= 0 && k.limb < 0 && k.bone !== 12) { let d = 0; k.p.forEach((q, i) => { if (i) d += Math.hypot(q[0] - k.p[i - 1][0], q[1] - k.p[i - 1][1]); way.push(k.o0 + (k.o1 - k.o0) * d / k.L, q[0] * S, -q[1] * S); }); } const last = all.find((k) => k.part === 3);
  const ats = { position: new THREE.Float32BufferAttribute(P, 3), aN: new THREE.Float32BufferAttribute(Nn, 2), aS: new THREE.Float32BufferAttribute(A, 4), aK: new THREE.Float32BufferAttribute(K, 4), aR: new THREE.Float32BufferAttribute(Q, 4) }, big = new THREE.Sphere(new THREE.Vector3(), 4);
  const looks = I.map((J) => [0, 1, 2].map((n) => { const l = J.slice(0, n + 1).flat(), g = new THREE.BufferGeometry(); for (const k in ats) g.setAttribute(k, ats[k]); g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(l, 1) : new THREE.Uint16BufferAttribute(l, 1)); g.boundingSphere = big; return g; })), ink = looks[0], flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.Float32BufferAttribute(F, 3)); flat.setAttribute('aF', new THREE.Float32BufferAttribute(C, 3)); flat.setIndex(FI); flat.boundingSphere = big;
  return { ink, looks, flat, way, late: last ? last.o0 : 1, tris: [...ink, flat].map((g) => g.index.count / 3) };
}
/** One drawing in the world. show(level) decides how much of it is sent to the screen at all: 0 lines, 1 pattern, 2 coloured in. */
export class Sheet extends THREE.Group {
  constructor(geo, { rig = false, parent, ghost = 0, order = 0 } = {}) { super(); this.m = materials(rig); this.u = this.m.u; this.flat = new THREE.Mesh(geo?.flat, this.m.flat); this.ink = new THREE.Mesh(geo?.ink[1], this.m.ink); this.flat.renderOrder = order; this.ink.renderOrder = order + 1; this.add(this.flat, this.ink); this.geo = geo; this.flat.frustumCulled = this.ink.frustumCulled = false; if (ghost) { this.u.uGhost.value = ghost; this.flat.visible = false; } parent?.add(this); }
  set(geo) { if (this.geo !== geo) { this.geo = geo; this.flat.geometry = geo.flat; } return this; }
  /** drawn, pattern, coloured: 0 to 1 each */
  show(d = 1, p = 1, c = 0) { this.u.uShow.value.set(d >= 1 ? 2 : d, p >= 1 ? 1 : p, c >= 1 ? 1 : c, 0); this.ink.geometry = this.geo.looks[this.look || 0][c > 0 ? EXTRA : p > 0 ? 1 : 0]; return this; }
  /** which drawing of the flip book this is, and how wildly its lines disagree with the last one */
  boil(n, wild = 1) { this.u.uFr.value = n; this.u.uWild.value = wild; return this; }
  /** Bone i: turn r about (px, py), stretch, move. */
  bone(i, px, py, r = 0, sx = 1, sy = sx, x = 0, y = 0) { const b = this.u.uB.value, k = i * 8, c = Math.cos(r), s = Math.sin(r); b[k] = c * sx; b[k + 1] = s * sx; b[k + 2] = -s * sy; b[k + 3] = c * sy; b[k + 4] = px + x - (b[k] * px + b[k + 2] * py); b[k + 5] = py + y - (b[k + 1] * px + b[k + 3] * py); }
  /** Bone i also follows bone j (set j first). */
  under(i, j) { const b = this.u.uB.value, k = i * 8, q = j * 8, a0 = b[k], a1 = b[k + 1], a2 = b[k + 2], a3 = b[k + 3], tx = b[k + 4], ty = b[k + 5], p0 = b[q], p1 = b[q + 1], p2 = b[q + 2], p3 = b[q + 3]; b[k] = p0 * a0 + p2 * a1; b[k + 1] = p1 * a0 + p3 * a1; b[k + 2] = p0 * a2 + p2 * a3; b[k + 3] = p1 * a2 + p3 * a3; b[k + 4] = p0 * tx + p2 * ty + b[q + 4]; b[k + 5] = p1 * tx + p3 * ty + b[q + 5]; }
  limb(l, ax, ay, bx, by, cx, cy) { const a = this.u.uL.value, k = l * 8; a[k] = ax; a[k + 1] = ay; a[k + 2] = bx; a[k + 3] = by; a[k + 4] = cx; a[k + 5] = cy; }
}
