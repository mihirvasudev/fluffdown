import * as THREE from 'three';
// The cartoon look: flat colour, one hard shadow, print dots where they meet, ink lines that "boil".
export const G = { uTime: { value: 0 }, uBeat: { value: 0 }, uKick: { value: 0 }, uHype: { value: 0 }, uShade: { value: new THREE.Color('#8a6a9c') }, uDot: { value: 7 }, uInk: { value: new THREE.Color('#1a1220') }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uPaper: { value: new THREE.Color('#fff1d6') } };
export const HASH = 'float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n';
/** o.paint: GLSL that may change `base` using vRest (rest position), o.vert: GLSL after begin_vertex */
export function ink(color, o = {}) {
  const m = new THREE.MeshLambertMaterial({ color, side: o.side ?? THREE.FrontSide, vertexColors: !!o.vertexColors });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, o.uniforms);
    const d = `uniform float uTime,uBeat,uKick,uHype,uDot;uniform vec3 uShade,uInk,uA,uB,uPaper;varying vec3 vRest,vNo;${o.decl || ''}\n`;
    s.vertexShader = d + (o.rest ? 'attribute vec3 rest;\n' : '') + (o.vdecl || '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=${o.rest ? 'rest' : 'position'};vNo=normal;${o.vert || ''}`);
    s.fragmentShader = d + HASH + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\nvec3 base=diffuseColor.rgb;float flatten_=0.;${o.paint || ''}\ndiffuseColor.rgb=base;`)
      .replace('#include <opaque_fragment>', `float lit=dot(reflectedLight.directDiffuse,vec3(1.))/max(dot(base,vec3(1.)),.02);
      vec2 hq=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot;float hd=length(fract(hq)-.5);
      float tn=max(step(.34,lit),step(hd,(lit-.1)/.24*.62));tn=max(tn,flatten_);
      float fr=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
      outgoingLight=mix(base*uShade,base,tn);${o.noRim ? '' : 'outgoingLight=mix(outgoingLight,mix(base,vec3(1.),.55),step(.74,fr)*step(.5,lit)*.8);'}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `ink|${o.key || ''}|${o.paint || ''}|${o.vert || ''}|${!!o.rest}|${!!o.noRim}`;
  return m;
}
const hulls = {};
/** Brushy outline: an inside-out copy, thicker in some places than others. */
export function hull(w = 0.022) {
  return (hulls[w] ||= new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uTime: G.uTime, uInk: G.uInk, w: { value: w } },
    vertexShader: `uniform float uTime,w;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);float b=floor(uTime*8.);
      float v=.8+.45*sin(position.x*7.+position.y*9.+b*1.7)*sin(position.z*8.+b*2.3);m.xyz+=n*w*v*clamp(-m.z*.13,.55,2.4);gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'uniform vec3 uInk;void main(){gl_FragColor=vec4(uInk,1.);}' }));
}
export function outline(o, w) { const list = []; o.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && !m.userData.noInk && !m.userData.hull) list.push(m); }); for (const m of list) { const h = new THREE.Mesh(m.geometry, hull(w)); h.userData.hull = true; h.frustumCulled = m.frustumCulled; m.add(h); } return o; }

const T = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Vector3(), REF = new THREE.Vector3(0, 0, 1);
/** Limb with a real elbow: straight, rounded bend, straight. radius(t) shapes sleeves, flares and cuffs. */
export class Limb {
  constructor(mat, radius, { n = 22, m = 16, from = 0, to = 1 } = {}) {
    Object.assign(this, { radius, n, m, from, to }); const c = (n + 1) * m + 2, g = this.geo = new THREE.BufferGeometry(), rest = new Float32Array(c * 3), idx = []; this.p = new Float32Array(c * 3); this.q = new Float32Array(c * 3);
    for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const a = j / m * 6.28319; rest.set([Math.cos(a), i / n, Math.sin(a)], (i * m + j) * 3); if (i < n) { const u = i * m + j, v = i * m + (j + 1) % m; idx.push(u, v, u + m, v, v + m, u + m); } }
    const e = (n + 1) * m; rest.set([0, 0, 0, 0, 1, 0], e * 3); for (let j = 0; j < m; j++) { const k = (j + 1) % m; idx.push(e, k, j, e + 1, n * m + j, n * m + k); }
    for (const [k, a] of [['position', this.p], ['normal', this.q], ['rest', rest]]) g.setAttribute(k, new THREE.BufferAttribute(a, 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  at(t, S, E, H, o) { if (t < 0.32) return o.lerpVectors(S, E, t * 2); if (t > 0.68) return o.lerpVectors(E, H, t * 2 - 1); const k = (t - 0.32) / 0.36, a = 1 - k; o.lerpVectors(S, E, 0.64).multiplyScalar(a * a).addScaledVector(E, 2 * a * k); Q.lerpVectors(E, H, 0.36); return o.addScaledVector(Q, k * k); }
  update(S, E, H, fat = 1) {
    const { n, m, p, q } = this;
    for (let i = 0; i <= n; i++) {
      const u = i / n, t = this.from + (this.to - this.from) * u; this.at(Math.min(1, t + 0.02), S, E, H, T); this.at(Math.max(0, t - 0.02), S, E, H, P); T.sub(P).normalize(); this.at(t, S, E, H, P);
      if (!i) A.crossVectors(T, Math.abs(T.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : REF).normalize(); else A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A); const r = this.radius(u) * fat * (this.cap && u < 0.14 ? Math.sqrt(1 - (1 - u / 0.14) ** 2 * 0.86) : 1);
      for (let j = 0; j < m; j++) { const a = j / m * 6.28319, c = Math.cos(a), s = Math.sin(a), k = (i * m + j) * 3, x = A.x * c + B.x * s, y = A.y * c + B.y * s, z = A.z * c + B.z * s; p[k] = P.x + x * r; p[k + 1] = P.y + y * r; p[k + 2] = P.z + z * r; q[k] = x; q[k + 1] = y; q[k + 2] = z; }
      if (!i || i === n) { const k = ((n + 1) * m + (i ? 1 : 0)) * 3, s = i ? 1 : -1; p.set([P.x, P.y, P.z], k); q.set([T.x * s, T.y * s, T.z * s], k); }
    }
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}
