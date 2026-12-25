import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G, ink, outline } from './ink.js';
import { mesh, ball, shape } from './avatar.js';
import { Lump } from './townworld.js';
import { PLACES } from '../shared/town.js';
/** The town in its Christmas clothes. Everything here is only built between 1 December and 6 January (see xmas.js), and moves inside the shaders, so a phone hardly notices it. */
export const SNOW = '#f3f6ff'; const INK = '#1a1220', PAPER = '#fff1d6', PI = Math.PI, rnd = (s) => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); }, cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tor = (r, t, a = 14, arc) => new THREE.TorusGeometry(r, t, 7, a, arc), // plain shapes: the outline makes them look soft
  V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const WARM = ['#ffd23a', '#ff5a4a', '#35d6b8', '#ff8fd0', '#ffa53a', '#7fb4ff'], still = { value: 0 }, joy = { value: 0 }, phase = { value: 0 }, tickle = { value: 0 };

/** Snow settles on anything that points at the sky. It is painted by the material itself, so it costs no extra shapes. own: the pattern belongs to the thing and not to the place, for whatever turns or bobs. but: where none may lie, as GLSL (vSn.yz: x and z). */
const DRY = /^ink\|(tonetownfl|tramp|ringmat|water|bulb|fsun|gong|maw|umb|wood)\|/;
export function frost(T, own, but) {
  const made = new Map(); T.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.userData.hull || !m.material.isMeshLambertMaterial || DRY.test(m.material.customProgramCacheKey())) return; let f = made.get(m.material);
    if (!f) { const o = m.material, was = o.onBeforeCompile, key = o.customProgramCacheKey; f = o.clone(); f.onBeforeCompile = (s) => { was(s); s.vertexShader = 'varying vec3 vSn;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvSn=vec3(normalize(mat3(modelMatrix)*normal).y,${own ? 'position' : '(modelMatrix*vec4(position,1.))'}.xz);`); s.fragmentShader = 'varying vec3 vSn;\n' + s.fragmentShader.replace('diffuseColor.rgb=base;', `{float s=vSn.x+(nn(vSn.yz*2.4)-.5)*.42;${but ? `if(${but})s=0.;` : ''}if(s>.6){base=vec3(.9,.925,1.);flatten_=0.;}else if(s>.52)base*=.62;}diffuseColor.rgb=base;`); }; f.customProgramCacheKey = () => `${key()}|frost${own ? '|own' : ''}|${but || ''}`; made.set(o, f); }
    m.material = f;
  });
}
/** A thick helping of snow along an edge, with drips: a flat drawing given some depth. The middle of its underside is at 0. fine: how round its curves are. */
export function cap(w, d, seed = 1, h = 0.26, drip = 0.3, fine = 3) {
  const s = new THREE.Shape(), n = Math.max(3, Math.round(w / 0.5)), u = w / n; s.moveTo(-w / 2, 0.02); s.quadraticCurveTo(-w / 2, h * 0.9, -w / 2 + u * 0.6, h);
  const k = Math.max(2, Math.round(w / 1.3)); for (let i = 1; i <= k; i++) { const x0 = -w / 2 + u * 0.6 + (w - u * 1.2) * (i - 0.5) / k, x1 = -w / 2 + u * 0.6 + (w - u * 1.2) * i / k; s.quadraticCurveTo(x0, h * (1.15 + rnd(seed + i) * 0.4), x1, h); } s.quadraticCurveTo(w / 2, h * 0.9, w / 2, 0.02);
  for (let i = n; i > 0; i--) { const x = -w / 2 + u * i, y = -drip * (0.35 + rnd(seed * 3 + i) * 0.85); s.bezierCurveTo(x, y * 1.3, x - u * 0.72, y * 1.3, x - u * 0.74, -0.01); if (i > 1) s.quadraticCurveTo(x - u * 0.87, 0.05, x - u, -0.01); } s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 1, curveSegments: fine }).translate(0, 0, -d / 2);
}
/** A round one, for lamps, umbrellas and hats. */
const dome = (r, h, seed = 1) => { const g = new THREE.SphereGeometry(1, 22, 8, 0, PI * 2, 0, PI * 0.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), low = 1 - y; p.setXYZ(i, x * r * (1 + 0.05 * Math.sin(a * 5 + seed) * low), y * h - low ** 3 * h * 0.35 * (0.6 + 0.5 * Math.sin(a * 5 + seed) + 0.3 * Math.sin(a * 3)), z * r * (1 + 0.05 * Math.sin(a * 5 + seed) * low)); } g.computeVertexNormals(); return g; };

/** Coloured bulbs that light up in turn. They swell with the music, and hurry when people come near the tree. Each one carries a soft halo. */
const BULB = `float q=mod(vI,6.);vec3 c=${WARM.map((c, i) => { const k = new THREE.Color(c); return `${i < 5 ? `q<${i + 0.5}?` : ''}vec3(${[k.r, k.g, k.b].map((v) => v.toFixed(3))})`; }).join(':')};float on=1.-step(1.5,mod(vI+floor(uPh),3.))*.85;`;
function bulbs(at, r, small, tree) {
  const n = at.length, im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, small ? 7 : 9, small ? 5 : 7), ink('#fff', { key: 'xbulb', noRim: true, uniforms: { uPh: phase }, decl: 'uniform float uPh;varying float vI,vL;', vert: 'vI=float(gl_InstanceID);vL=normal.x*-.5+normal.y*.6+normal.z*.45;', paint: `${BULB}base=mix(c*.34,mix(c,vec3(1.,.98,.9),step(.72,vL)),on);flatten_=1.;` }), n), o = new THREE.Object3D(); at.forEach((p, i) => { o.position.copy(p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false;
  const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at.flatMap((p) => [p.x, p.y, p.z])), 3)); g.instanceCount = n;
  const halo = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPh: phase, uKick: G.uKick, uJoy: joy, R: { value: r * (tree ? 7 : 8.5) } }, vertexShader: 'attribute vec3 at;uniform float R,uKick,uJoy;varying vec2 v;varying float vI;void main(){v=position.xy*2.;vI=float(gl_InstanceID);vec4 m=modelViewMatrix*vec4(at,1.);m.xy+=position.xy*R*(1.+uKick*1.2+uJoy*.3);m.z+=.12;gl_Position=projectionMatrix*m;}', fragmentShader: `uniform float uPh;varying vec2 v;varying float vI;void main(){float r=length(v);if(r>1.)discard;${BULB}float a=(1.-r)*(1.-r);gl_FragColor=vec4(c*a*.62*on,1.);}` })); halo.frustumCulled = false; halo.renderOrder = 3; halo.userData.halo = true;
  return [im, halo];
}
/** One tier of the tree: a droopy skirt with scalloped boughs. */
function skirt(r0, r1, h, boughs, turn, droop = 0.42) {
  const N = boughs * 6, M = 7, p = [], ix = []; for (let j = 0; j <= M; j++) { const t = j / M; for (let i = 0; i <= N; i++) { const a = i / N * PI * 2, s = Math.abs(Math.cos(a * boughs / 2 + turn)) ** 0.8, r = (r0 + (r1 - r0) * t ** 0.78) * (1 + (s - 0.55) * 0.24 * t * t); p.push(Math.sin(a) * r, h * (1 - t) - droop * t ** 4 * (0.15 + s), Math.cos(a) * r); if (j < M && i < N) { const u = j * (N + 1) + i, v = u + N + 1; ix.push(u, v, u + 1, u + 1, v, v + 1); } } }
  const c = p.length / 3, l = M * (N + 1); p.push(0, h * 0.3, 0); for (let i = 0; i < N; i++) ix.push(c, l + i + 1, l + i); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** Cartoon eyes as in the rest of the town: big, white, a bit too close together. */
const eyes = (k, x, y, z, r, gap, look = [0, 0], lid) => { for (const s of [-1, 1]) { k.add(ball(r, 16, 12).scale(0.86, 1.12, 0.55), '#fffaf0', x + s * gap, y, z); if (look) k.add(ball(r * 0.46, 12, 9).scale(1, 1.15, 0.5), INK, x + s * gap + look[0] * r - s * r * 0.12, y + look[1] * r, z + r * 0.42).add(ball(r * 0.15, 7, 5), '#fffaf0', x + s * gap + look[0] * r - s * r * 0.12 + r * 0.16, y + look[1] * r + r * 0.24, z + r * 0.66); if (lid) k.add(box(r * 2, r * 0.42, r * 0.7).rotateZ(-s * lid), lid > 0 ? '#3b2563' : SNOW, x + s * gap, y + r * 1.12, z + r * 0.16); } };
const carrot = (k, x, y, z, l, up = 0, turn = 0) => { k.add(new THREE.ConeGeometry(l * 0.24, l, 10).rotateX(PI / 2 - up).rotateY(turn), '#ff8a1f', x, y, z + l * 0.4); };
const smile = (r, t, arc = PI) => tor(r, t, 16, arc).rotateZ(PI + (PI - arc) / 2);

/** The new heart of town: a big soft fool of a tree, far too pleased with itself. */
function tree(T, star, small, moves) {
  const g = new THREE.Group(), k = new Lump(), A = '#15a07c', B = '#0c7f6d', H = 0.88; T.add(g);
  k.add(cyl(1.02, 0.82, 0.95, 26), '#f4402c', 0, 0.48).add(cyl(1.14, 1.14, 0.24, 26), PAPER, 0, 0.98).add(cyl(0.42, 0.5, 0.7, 14), '#8a4a3a', 0, 1.2); for (let i = 0; i < 9; i++) k.add(box(0.16, 0.7, 0.05).rotateX(-0.2).rotateY(i / 9 * PI * 2), PAPER, Math.sin(i / 9 * PI * 2) * 0.93, 0.44, Math.cos(i / 9 * PI * 2) * 0.93);
  const tiers = [[0.7, 2.35, 1.75, 1.28, 11], [0.5, 1.95, 1.65, 2.45, 10], [0.32, 1.5, 1.5, 3.6, 9], [0.06, 1.02, 1.5, 4.62, 8]], at = [];
  tiers.forEach(([r0, r1, h, y, n], j) => {
    k.add(skirt(r0, r1, h, n, j * 0.7), j % 2 ? A : B, 0, y); k.add(skirt(r0 * 1.02, r0 + (r1 - r0) * 0.5, h * 0.5, n - 2, j * 1.9 + 1, 0.24), SNOW, 0, y + h * 0.56);
    for (let i = 0; i < n; i++) { const a = (i * PI * 2 - j * 1.4) / n, r = r1 * 1.1; if (i % 2 === j % 2) k.add(ball(0.2 + rnd(i + j * 7) * 0.08, small ? 9 : 12, small ? 6 : 9), ['#ffc91f', '#f4402c', '#ff8fd0', '#fff1d6', '#7b4bd1'][(i + j) % 5], Math.sin(a) * r, y - 0.62, Math.cos(a) * r); }
    const m = small ? [15, 12, 10, 7][j] : [22, 18, 14, 9][j]; for (let i = 0; i < m; i++) { const t = 0.72 + 0.16 * Math.sin(i / m * PI * 2 * 3 + j), a = i / m * PI * 2 + j, r = (r0 + (r1 - r0) * t ** 0.78) * 1.06; at.push(V3(Math.sin(a) * r, y + h * (1 - t) - 0.42 * t ** 4 * 0.6 + 0.05, Math.cos(a) * r)); }
  });
  // the face, on the second skirt
  const F = 1.42, y = 3.3; eyes(k, 0, y + 0.18, F, 0.46, 0.42, null); for (const s of [-1, 1]) k.add(cap(0.95, 0.2, 5 + s, 0.16, 0.1).rotateZ(-s * 0.16).rotateX(-0.12), SNOW, s * 0.48, y + 0.76, F + 0.06).add(ball(0.17, 10, 8).scale(1.25, 0.8, 0.4), '#ff9ab8', s * 0.92, y - 0.32, F - 0.02);
  k.add(ball(0.3, 18, 14), '#f4402c', 0, y - 0.24, F + 0.42).add(ball(0.08, 8, 6), '#fffaf0', -0.1, y - 0.12, F + 0.66); const mouth = new THREE.Shape(); mouth.moveTo(-0.56, 0); mouth.quadraticCurveTo(0, -0.14, 0.56, 0); mouth.quadraticCurveTo(0.46, -0.66, 0, -0.68); mouth.quadraticCurveTo(-0.46, -0.66, -0.56, 0); k.add(new THREE.ExtrudeGeometry(mouth, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 8 }).rotateX(-0.22), '#4a1230', 0, y - 0.42, F + 0.34).add(ball(0.27, 14, 8).scale(1, 0.62, 0.35), '#ff6f8f', 0, y - 0.93, F + 0.6).add(box(0.42, 0.16, 0.1).rotateX(-0.22), '#fffaf0', 0, y - 0.56, F + 0.49);
  for (const s of [-1, 1]) { const x = s * 2.05; k.add(cyl(0.09, 0.12, 1.2, 8).rotateZ(-s * 0.95), '#8a4a3a', x, 3.05, 0.55).add(ball(0.33, 14, 11).scale(1, 1.1, 0.8), '#f4402c', x + s * 0.6, 3.5, 0.6).add(ball(0.13, 9, 7), '#f4402c', x + s * 0.34, 3.62, 0.72).add(tor(0.2, 0.09, 14).rotateX(PI / 2).rotateZ(-s * 0.95), SNOW, x + s * 0.42, 3.32, 0.58); }
  const body = k.done(); g.add(body); const pk = new Lump(); for (const s of [-1, 1]) pk.add(ball(0.23, 14, 10).scale(1, 1.2, 0.45), INK, s * 0.36, y + 0.16, F + 0.21).add(ball(0.075, 8, 6), '#fffaf0', s * 0.36 + 0.08, y + 0.29, F + 0.33); const pupils = pk.done(); pupils.castShadow = false; g.add(pupils);
  star.scale.setScalar(1.12); star.position.set(0, 6.95, 0); star.removeFromParent(); g.add(star); g.scale.setScalar(H); outline(body, 0.03); outline(pupils, 0.012); g.add(...bulbs(at, 0.1, small, true));
  let duck = 0, pop = 0; moves.push((t, calm, near, me) => {
    const to = me && me.z < 0.4 && Math.abs(me.x) < 4.6 ? 1 : 0; duck += (to - duck) * (calm ? 1 : 0.12); if (Math.abs(to - duck) < 1e-3) duck = to; pop += (joy.value - pop) * 0.1; tickle.value *= 0.955; const f = calm ? 0 : t, b = calm ? 0 : tickle.value * Math.sin(t * 24) * 0.07 + G.uKick.value * 0.035 + Math.abs(Math.sin(G.uBeat.value * PI)) * 0.012 * (1 + pop * 2); // it bows politely while you are behind it
    g.scale.set(H * (1 - b * 0.6 + duck * 0.1), H * (1 + b) * (1 - duck * 0.66), H * (1 - b * 0.6 + duck * 0.1)); g.rotation.z = Math.sin(f * 1.3) * (0.012 + pop * 0.022) + (calm ? 0 : tickle.value * Math.cos(t * 17) * 0.05); star.rotation.z = Math.sin(f * 2.1) * 0.08;
    const dx = me ? me.x : 0, dz = me ? Math.max(2, me.z) : 8, q = Math.max(-1, Math.min(1, dx / dz)); const r = calm ? 0 : tickle.value * 0.17, s = 0.1 + r * 2; /* laughing, its eyes go round and round */ pupils.position.x += (q * 0.13 + Math.cos(t * 13) * r - pupils.position.x) * s; pupils.position.y += (-0.13 + Math.min(0.1, dz * 0.012) + Math.sin(t * 13) * r - pupils.position.y) * s;
  });
}
/** Three snowmen, three moods. They stand right behind a lamp or at the edge, so nobody walks into them, and they duck for anybody they would hide. */
function snowmen(T, moves) {
  const men = [], put = (k, x, z, turn, s) => { const m = k.done(); m.position.set(x, 0, z); m.rotation.y = turn; m.scale.setScalar(s); outline(m, 0.03); T.add(m); men.push(m); return m; };
  { // the hugger: in love with the street lamp
    const k = new Lump(); k.add(ball(0.78, 18, 12).scale(1.08, 0.86, 1), SNOW, 0, 0.6).add(ball(0.56, 16, 11).scale(1.04, 0.9, 1), SNOW, 0.04, 1.52).add(ball(0.48, 16, 11).scale(1.08, 1, 1), SNOW, 0.14, 2.3); eyes(k, 0.16, 2.42, 0.4, 0.15, 0.17, [0.35, 0.2]); carrot(k, 0.16, 2.24, 0.42, 0.5, 0.25, 0.3); k.add(smile(0.15, 0.03, PI * 0.8), INK, 0.17, 2.16, 0.47); for (const s of [-1, 1]) k.add(ball(0.09, 8, 6).scale(1.2, 0.8, 0.4), '#ff9ab8', 0.16 + s * 0.33, 2.2, 0.36);
    k.add(tor(0.42, 0.12, 22).rotateX(1.5), '#7b4bd1', 0.08, 1.92).add(box(0.24, 0.62, 0.1).rotateZ(0.12), '#7b4bd1', -0.2, 1.6, 0.52).add(box(0.25, 0.1, 0.12).rotateZ(0.12), '#ffc91f', -0.18, 1.44, 0.53); for (const [y, z] of [[1.62, 0.55], [1.36, 0.55]]) k.add(ball(0.06, 8, 6), INK, 0.12, y, z);
    k.add(cyl(0.04, 0.05, 0.95, 6).rotateZ(1.3), '#5a3a35', 0.62, 1.72, 0.3).add(ball(0.14, 10, 8), '#f4402c', 1.04, 1.84, 0.26).add(cyl(0.04, 0.05, 0.8, 6).rotateZ(-0.7), '#5a3a35', -0.62, 1.35, 0.16).add(ball(0.14, 10, 8), '#f4402c', -0.9, 1.05, 0.2); k.add(cyl(0.5, 0.5, 0.06, 20).rotateZ(-0.16), INK, 0.2, 2.72).add(cyl(0.32, 0.29, 0.5, 18).rotateZ(-0.16), INK, 0.25, 2.98).add(cyl(0.325, 0.325, 0.12, 18).rotateZ(-0.16), '#f4402c', 0.225, 2.82); put(k, 12.02, 5.1, 0.12, 1);
  }
  { // the acrobat: stands on his head and wants you to notice
    const k = new Lump(); k.add(ball(0.5, 16, 11).scale(1.1, 0.95, 1), SNOW, 0, 0.62).add(ball(0.6, 16, 11).scale(1.04, 0.9, 1), SNOW, 0.02, 1.5).add(ball(0.78, 18, 12).scale(1.06, 0.88, 1), SNOW, 0.06, 2.56); k.add(cyl(0.52, 0.4, 0.2, 18), '#0fa398', 0, 0.12).add(tor(0.46, 0.09, 20).rotateX(PI / 2), PAPER, 0, 0.24); eyes(k, 0, 0.56, 0.42, 0.16, 0.18, [0, 0.35]); carrot(k, 0, 0.76, 0.42, 0.52, 0.1); k.add(ball(0.15, 12, 9).scale(1.2, 0.8, 0.4), '#4a1230', 0, 0.98, 0.44).add(ball(0.08, 8, 6).scale(1.2, 0.7, 0.4), '#ff6f8f', 0, 1.03, 0.48);
    k.add(tor(0.44, 0.11, 22).rotateX(PI / 2), '#ffc91f', 0, 1.06); for (const y of [1.4, 1.66]) k.add(ball(0.06, 8, 6), INK, 0.02, y, 0.57); for (const s of [-1, 1]) k.add(cyl(0.04, 0.05, 0.95, 6).rotateZ(s * 0.9), '#5a3a35', s * 0.88, 1.12, 0.1).add(ball(0.14, 10, 8), '#f4402c', s * 1.22, 0.8, 0.1).add(cyl(0.14, 0.16, 0.4, 12), '#4a2354', 0.06 + s * 0.34, 3.36).add(ball(0.19, 12, 9).scale(1, 0.75, 1.5), '#4a2354', 0.06 + s * 0.34, 3.58, 0.1).add(tor(0.15, 0.06, 14).rotateX(PI / 2), PAPER, 0.06 + s * 0.34, 3.2); put(k, -12, 3.95, 0.3, 0.94);
  }
  { // the star of the show: shades, headphones, no idea he is made of water
    const k = new Lump(); k.add(ball(0.9, 18, 12).scale(1.05, 0.84, 1), SNOW, 0, 0.66).add(ball(0.68, 16, 11).scale(1.04, 0.86, 1), SNOW, 0, 1.72).add(ball(0.55, 16, 11).scale(1.05, 1, 1), SNOW, 0, 2.62); for (const s of [-1, 1]) k.add(box(0.44, 0.28, 0.12).rotateZ(-s * 0.14), INK, s * 0.25, 2.76, 0.5).add(box(0.12, 0.04, 0.04).rotateZ(0.7), '#7fe3ff', s * 0.25 - 0.06, 2.79, 0.57).add(cyl(0.22, 0.22, 0.18, 18).rotateZ(PI / 2), '#f4402c', s * 0.6, 2.66).add(cyl(0.05, 0.06, 1.1, 6).rotateZ(-s * (s > 0 ? 0.62 : 1.9)), '#5a3a35', s * 1, s > 0 ? 2.2 : 1.62, 0.1).add(ball(0.17, 10, 8), '#ffc91f', s * (s > 0 ? 1.34 : 1.5), s > 0 ? 2.7 : 1.42, 0.12); k.add(tor(0.62, 0.05, 26, PI), INK, 0, 2.68); carrot(k, 0, 2.56, 0.5, 0.62, 0.08, -0.35); k.add(smile(0.2, 0.035, PI * 0.6).rotateZ(0.3), INK, 0.04, 2.44, 0.54);
    k.add(shape([[-0.32, 0.18], [-0.32, -0.18], [0, -0.05], [0.32, -0.18], [0.32, 0.18], [0, 0.05]], 0.1), '#f4402c', 0, 2.12, 0.56).add(ball(0.09, 9, 7), '#ffc91f', 0, 2.12, 0.64); for (const y of [1.84, 1.56]) k.add(ball(0.07, 8, 6), INK, 0, y, 0.66); put(k, 3.2, -11.9, -0.12, 1.05);
  }
  const low = [0, 0, 0]; moves.push((t, calm, near, me) => {
    const f = calm ? 0 : Math.floor(t * 12) / 12, b = calm ? 0 : G.uBeat.value * PI; men.forEach((m, i) => { const to = me && me.z < m.position.z + 0.35 && me.z > m.position.z - 3.2 && Math.abs(me.x - m.position.x) < 1.35 ? 1 : 0; low[i] += (to - low[i]) * (calm ? 1 : 0.14); if (Math.abs(to - low[i]) < 1e-3) low[i] = to; m.scale.y = (i ? i > 1 ? 1.05 : 0.94 : 1) * (1 - low[i] * 0.72); });
    men[0].rotation.z = -0.03 + Math.sin(f * 1.2) * 0.03; men[1].rotation.z = Math.sin(f * 2.3) * 0.055; men[2].rotation.z = Math.sin(b) * 0.05; men[2].scale.y *= 1 - Math.abs(Math.sin(b)) * 0.05;
  });
}
/** Presents that cannot wait to be opened. */
function presents(T) {
  const list = []; for (let i = 0; i < 11; i++) { const a = -2.1 + i / 10 * 4.2; list.push([Math.sin(a) * (1.62 + rnd(i) * 0.3), Math.cos(a) * (1.62 + rnd(i) * 0.3), 0.42 + rnd(i + 3) * 0.34]); } for (const p of [[-3.1, -11.3, 0.8], [-3.9, -11.5, 0.55], [5.3, -11.6, 0.7], [12.9, 6.1, 0.5], [-13.2, 4.9, 0.62], [15.2, -8.2, 0.7], [6.6, -8.9, 0.75], [7.5, -9.1, 0.5], [-20.2, 5.4, 0.7]]) list.push(p);
  const paint = (g) => { g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); return g; }, g = mergeGeometries([paint(box(1, 0.86, 1).translate(0, 0.43, 0)), paint(box(1.08, 0.22, 1.08).translate(0, 0.86, 0)), ...[-1, 1].map((s) => paint(tor(0.17, 0.06, 9).scale(1.25, 1, 1).rotateZ(s * 0.5).translate(s * 0.2, 1.1, 0))), paint(ball(0.09, 8, 6).translate(0, 1.02, 0))]);
  const im = new THREE.InstancedMesh(g, ink('#fff', { key: 'gift', noRim: true, uniforms: { still }, decl: 'uniform float still;varying float vI;', vert: 'vI=float(gl_InstanceID);{float q=fract(uTime*.21+vI*.377),w=step(q,.2)*sin(q*110.)*(1.-q*5.)*(1.-still);transformed.x+=w*.13*(position.y+.2);transformed.y+=abs(w)*.14;}', paint: 'vec3 rb=mod(vI,3.)<1.?vec3(1.,.88,.68):mod(vI,3.)<2.?vec3(1.,.56,.02):vec3(1.,.3,.5);if(vRest.y>.975||abs(vRest.x)<.1||abs(vRest.z)<.1)base=rb;else if(abs(vRest.y-.75)<.025)base*=.45;else if(mod(vI,4.)<1.&&length(fract(vRest.xy*4.+vRest.z*4.)-.5)<.2)base=uPaper;' }), list.length), o = new THREE.Object3D(), c = new THREE.Color(), cols = ['#f4402c', '#7b4bd1', '#0fa398', '#ff7fb4', '#2f6df0', '#ff8a1f'];
  list.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.y = rnd(i + 9) * 1.2 - 0.6; o.scale.set(s, s * (0.8 + rnd(i) * 0.5), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(cols[i % 6])); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; T.add(im);
}
/** Strings of lights between everything that stands still, and along the roofs. */
function strings(T, small, houses) {
  const k = new Lump(), at = [], D = PLACES.dance.at, C = PLACES.tennis.at, K = PLACES.fight.at, run = (a, b, sag, gap = 0.62) => { const n = Math.max(2, Math.round(a.distanceTo(b) / (small ? gap * 1.35 : gap))), p = (t) => a.clone().lerp(b, t).add(V3(0, -sag * 4 * t * (1 - t), 0)); if (sag) k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(p)), 16, 0.025, 4), INK); for (let i = 1; i < n; i++) at.push(p(i / n).add(V3(0, sag ? -0.12 : 0, 0))); };
  const dl = V3(D[0] - 2.7, 4.7, D[1] - 3), dr = V3(D[0] + 2.7, 4.7, D[1] - 3), bl = V3(-2.6, 5, -10.2), br = V3(2.6, 5, -10.2), cl = V3(C[0] - 2.5, 4.5, C[1] - 3.4), cr = V3(C[0] + 2.5, 4.5, C[1] - 3.4), kl = V3(K[0] - 3.9, 5.1, K[1] - 3.9), lampL = V3(-12.4, 4.2, 4.4), lampR = V3(12.4, 4.2, 5.6), shop = V3(-17.05, 4.85, 1.75), gate = V3(-14.9, 5.2, -6.4);
  for (const [a, b, s] of [[dr, bl, 1.1], [br, cl, 1.1], [cr, kl, 0.7], [gate, dl, 0.6], [lampL, shop, 0.7], [dl, lampL, 1.3], [lampR, V3(K[0] + 0.2, 4.3, K[1] - 3.8), 1.5]]) run(a, b, s);
  for (const [x, z, w, h, t] of houses) { const c = Math.cos(t), s = Math.sin(t), e = w / 2 + 0.2, f = 1.86, q = (u) => V3(x + c * u + s * f, h - 0.16, z - s * u + c * f); run(q(-e), q(e), 0, 0.5); }
  const wires = k.done(); wires.castShadow = false; T.add(wires, ...bulbs(at, 0.12, small));
}
/** Falling snow in a box that follows the camera. Every flake works out its own place, near ones big and quick, far ones small and slow. much: how thick it falls, high: how high the box is. */
export function flakes(T, small, much = 1, high = 15) {
  const n = Math.round((small ? 520 : 1200) * much), p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * 46, Math.random() * high, Math.random() * 34], i * 3); k[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); const u = { uT: { value: 0 }, at: { value: V3(0, 0, 0) }, wide: { value: 46 }, H: { value: 800 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float k;uniform float uT,H,wide;uniform vec3 at;varying float vK,vF;void main(){vK=k;float s=.7+k*.9;vec3 q=position+vec3(sin(uT*.6*s+k*40.)*.7+uT*.45,-uT*1.15*s,cos(uT*.5+k*70.)*.5),B=vec3(wide,${high}.,34.);vec3 o=at-vec3(wide*.5,.6,24.);q=mod(q-o,B)+o;vec4 mv=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;float z=max(.8,-mv.z);gl_PointSize=min(H*.021,H*(.08+.17*k*k*k)*1.35/z);vF=smoothstep(1.2,3.5,z);}`, fragmentShader: 'varying float vK,vF;void main(){vec2 v=gl_PointCoord*2.-1.;float r=length(v);if(r>1.)discard;gl_FragColor=vec4(mix(vec3(.78,.84,1.),vec3(1.),step(r+v.y*.35,.62)),(.72+.28*vK)*vF*smoothstep(1.,.84,r));}' })); m.frustumCulled = false; m.renderOrder = 6; m.userData.noInk = true; T.add(m); return { m, u, n };
}
/** Snowballs, splats, breath and footprints: one pool of flat marks, one draw call. Nothing is created while playing. */
export const PUFF = 0, CHUNK = 1, SPLAT = 2, PRINT = 3, BALL = 4;
class Marks {
  constructor(T, small) {
    this.n = small ? 260 : 460; this.cut = small ? 110 : 160; this.i = 0; this.j = this.cut; const q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = this.n; const at = (s, z) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.n * z), z).setUsage(THREE.DynamicDrawUsage); g.setAttribute(s, a); return a; }; this.p = at('aP', 4); this.v = at('aV', 4); this.k = at('aK', 3); this.p.array.fill(-99); this.u = { uT: { value: 0 }, uInk: G.uInk };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aP,aV;attribute vec3 aK;uniform float uT;varying vec2 v;varying float vK,vS,vA;void main(){float t=uT-aP.w,k=t/aV.w;v=position.xy*2.;vK=k;vS=aK.x;vA=aK.z;if(k<0.||k>1.){gl_Position=vec4(9.);return;}vec2 q=position.xy*aK.y;vec4 m;
      if(vS>2.5&&vS<3.5){float c=cos(aK.z),s=sin(aK.z);q.x*=.62;m=viewMatrix*vec4(aP.x+q.x*c+q.y*s,aP.y,aP.z-q.x*s+q.y*c,1.);}
      else{vec3 p=aP.xyz+aV.xyz*t;if(vS>.5&&vS<1.5)p.y=max(.05,p.y-4.6*t*t);float s=vS<.5?.45+.75*k:vS<1.5?1.-k*k*.8:vS<2.5?.5+.6*(1.-pow(1.-min(1.,k*2.4),3.)):1.;m=viewMatrix*vec4(p,1.);m.xy+=q*s;m.z+=.35;}gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform vec3 uInk;varying vec2 v;varying float vK,vS,vA;void main(){float r=length(v),a=atan(v.y,v.x);vec3 c=vec3(.93,.95,1.);float o=1.;
      if(vS<.5){float d=min(min(length(v-vec2(-.3,-.12))-.52,length(v-vec2(.32,-.08))-.5),length(v-vec2(.02,.26))-.56);if(d>0.)discard;o=.82*(1.-smoothstep(.45,1.,vK));c=mix(vec3(.62,.6,.86),vec3(1.),step(d,-.09));}
      else if(vS<1.5){if(r>.92)discard;if(r>.66)c=uInk;else if(v.x*.5-v.y>.18)c=vec3(.6,.63,.92);}
      else if(vS<2.5){float e=.7+.13*sin(a*7.+vA)+.08*sin(a*4.+vA*3.);if(r>e||r<(vK-.42)*1.7)discard;if(r>e-.13)c=uInk;}
      else if(vS<3.5){float d=min(length((v-vec2(0.,.3))*vec2(1.,.8))-.62,length(v-vec2(0.,-.62))-.36);if(d>0.)discard;c=vec3(.33,.3,.62);o=.34*(1.-smoothstep(.55,1.,vK));}
      else{if(r>.96)discard;if(r>.8)c=uInk;else if(v.x*.55-v.y>.3)c=vec3(.55,.58,.9);else if(length(v-vec2(-.28,.34))<.16)c=vec3(1.);}
      gl_FragColor=vec4(c,o);}` })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.m.userData.noInk = true; T.add(this.m);
  }
  /** Footprints have their own share of the pool, so a snowball fight never wipes them out. */
  put(kind, x, y, z, vx, vy, vz, life, size, a = 0) { let i; if (kind === PRINT) { i = this.j; if (++this.j >= this.n) this.j = this.cut; } else { i = this.i; if (++this.i >= this.cut) this.i = 0; } const P = this.p.array, V = this.v.array, K = this.k.array, q = i * 4, r = i * 3; P[q] = x; P[q + 1] = y; P[q + 2] = z; P[q + 3] = this.u.uT.value; V[q] = vx; V[q + 1] = vy; V[q + 2] = vz; V[q + 3] = life; K[r] = kind; K[r + 1] = size; K[r + 2] = a; this.dirty = true; return i; }
  move(i, x, y, z) { const P = this.p.array, q = i * 4; P[q] = x; P[q + 1] = y; P[q + 2] = z; this.dirty = true; }
  end(i) { this.v.array[i * 4 + 3] = 1e-4; this.dirty = true; }
  update(t) { this.u.uT.value = t; if (this.dirty) { this.dirty = false; this.p.needsUpdate = this.v.needsUpdate = this.k.needsUpdate = true; } }
}

/** Dress the finished town. Returns nothing; what the town needs while it runs is in townG.userData.winter. */
export function dress(W) {
  const T = W.townG, U = T.userData, { spin, moves, at: S } = U, small = W.small, X = new THREE.Group(); still.value = W.calm ? 1 : 0; frost(T); T.add(X);
  const D = PLACES.dance.at, C = PLACES.tennis.at, R = PLACES.ranks.at, Z = PLACES.zombies.at, K = PLACES.fight.at, L = PLACES.lolly.at, k = new Lump(), top = (w, d, x, y, z, seed, h, drip, turn = 0, fine) => k.add(cap(w, d, seed, h, drip, fine).rotateY(turn), SNOW, x, y, z);
  top(5.8, 0.4, D[0], 5.29, D[1] - 3.2, 1, 0.26, 0.14); top(5.4, 0.4, C[0], 4.74, C[1] - 3.6, 2, 0.26, 0.14); top(5.7, 0.7, 0, 5.1, R[1] - 2.9, 3); top(8.6, 1, K[0], 5.52, K[1] - 4, 4, 0.24, 0.2); top(4.6, 0.34, K[0], 5.7, K[1] - 3.4, 5, 0.18, 0.1); top(4.7, 0.34, Z[0], 4.86, Z[1] - 2.5, 6, 0.18, 0.2);
  for (const [x, z, ry] of [[-5.9, -7.6, -0.35], [-14.4, -6.6, 0.6]]) top(1.5, 1.08, x, 2.6, z, x, 0.3, 0.36, ry); for (const [x, z] of [[12.4, 5.6], [-12.4, 4.4]]) k.add(dome(0.33, 0.34, x), SNOW, x, 4.02, z); k.add(dome(1, 0.42, 3), SNOW, -6.2, 3.46, L[1] - 1.9); for (const [x, z, w, h, t] of S.houses) top(w + 0.6, 3.6, x, h + 0.28, z, x, 0.34, 0.5, t, small ? 2 : 3);
  // drifts swept against the edges of town, and round the pads
  for (const [x, z, r] of [[-22.4, 1.2, 1.3], [-20.4, 6.9, 1.2], [21.6, 5, 1.4], [23.2, -2.6, 1.2], [-9, -11.4, 1.3], [1.9, -11.9, 1], [8.6, -11.3, 1.2], [14.6, -10.2, 1.4], [-3, -12, 1.1]]) k.add(ball(r, small ? 12 : 16, small ? 7 : 10).scale(1.5, 0.42, 0.9), SNOW, x, 0, z).add(ball(r * 0.6, small ? 10 : 14, small ? 6 : 9).scale(1.4, 0.5, 0.9), SNOW, x + r * 1.2, 0, z + 0.3);
  const caps = k.done(), spare = []; if (!small) outline(caps, 0.03); X.add(caps); const s = cap(4.1, 0.4, 7, 0.24, 0.08), a = new Lump(), b = cap(4.7, 1.1, 8, 0.15, 0.34); S.shop.children[3].position.y += 0.26; a.add(s, SNOW, 0, 4.88, 0.9).add(b, SNOW, 0, 3.58, 0.9); // the sign goes up a little, so the snow on the roof does not cover it
  const sm = a.done(); outline(sm, 0.03); S.shop.add(sm); // the shop ducks, so its snow ducks along
  tree(X, S.star, small, moves); spin.length = 0; spin.push(S.star); snowmen(X, moves); presents(X); strings(X, small, S.houses); X.traverse((m) => { if (m.userData.hull) m.castShadow = false; if (m.userData.halo || (m.userData.hull && m.parent === caps)) spare.push(m); });
  const F = flakes(X, small), M = new Marks(X, small), balls = Array.from({ length: 12 }, () => ({ on: false, t: 0 })); let thin = false;
  U.winter = {
    marks: M,
    /** A finger on the tree: it is ticklish, and a little snow falls off. false: that was beside it. */
    tap(x, y) {
      const P = (a, b) => W.project(V3(a, b, 0)), [cx, y0] = P(0, 0.9), [, y1] = P(0, 6.7), [rx] = P(2.1, 1.6), u = (y - y1) / (y0 - y1); if (u < 0 || u > 1 || Math.abs(x - cx) > (rx - cx) * (0.3 + 0.7 * u)) return false;
      tickle.value = 1; for (let i = 0; i < (small ? 10 : 16); i++) { const h = Math.random(), a = Math.random() * 2.6 - 1.3, r = 2.2 - h * 1.5; M.put(CHUNK, Math.sin(a) * r, 1.9 + h * 3.6, Math.cos(a) * r + 0.2, Math.sin(a) * 1.2, Math.random() * 1.2, 0.5 + Math.random(), 1.1 + Math.random() * 0.5, 0.22 + Math.random() * 0.28); } return true;
    },
    /** From one person to another (or up and down on your own head). done() is called when it lands. */
    toss(p, q, done) { const b = balls.find((o) => !o.on); if (!b) return done(); const self = p === q, d = Math.hypot(q.x - p.x, q.z - p.z); Object.assign(b, { on: true, t: 0, x: p.x + (p.face || 1) * 0.7, y: 2, z: p.z + 0.5, q, self, done, T: self ? 1.15 : 0.34 + d * 0.052, up: self ? 3.4 : 0.7 + d * 0.13 }); b.i = M.put(BALL, b.x, b.y, b.z, 0, 0, 0, 3, 0.62); },
    /** folk: how many people stand round the tree. */
    update(t, dt, folk) {
      const calm = W.calm, lv = W.u.uBands.value; joy.value += (Math.min(1, folk * 0.45) - joy.value) * Math.min(1, dt * 3); if (!calm) phase.value += dt * (1.5 + joy.value * 1.6 + Math.min(1, lv[1] + lv[4]) * 0.7);
      M.update(W.t); for (const b of balls) { if (!b.on) continue; b.t += dt; const k = Math.min(1, b.t / b.T), e = 1 - k; M.move(b.i, b.x * e + b.q.x * k, (b.self ? 2 * e + 2.2 * k : 2 * e + 1.75 * k) + b.up * 4 * k * e, b.z * e + (b.q.z + 0.7) * k); if (k === 1) { b.on = false; M.end(b.i); for (let i = 0; i < (small ? 7 : 11); i++) M.put(CHUNK, b.q.x + Math.random() * 0.5 - 0.25, 1.8 + Math.random() * 0.4, b.q.z + 0.75, Math.random() * 5 - 2.5, Math.random() * 3.4 + 0.4, Math.random() * 1.6, 0.7 + Math.random() * 0.4, 0.12 + Math.random() * 0.17); M.put(SPLAT, b.q.x, 1.85, b.q.z + 0.8, 0, 0, 0, 0.42, 1.7, Math.random() * 6); b.done(); } }
      if (!thin && W.dpr < W.top * 0.7) { thin = true; if (!calm) F.m.geometry.setDrawRange(0, F.n >> 1); for (const m of spare) m.visible = false; } // a device that had to draw less sharply twice gets half the snow and no halos
      F.u.uT.value = calm ? 0 : t; F.u.at.value.copy(W.look); F.u.H.value = W.rt.height; F.u.wide.value = W.tall ? 24 : 46;
    },
  };
  if (W.calm) F.m.geometry.setDrawRange(0, F.n >> 2);
}
