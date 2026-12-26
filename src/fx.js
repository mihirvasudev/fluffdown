import * as THREE from 'three';
import { G, HASH } from './ink.js';
/** Comic marks: flat shapes with an ink edge, drawn "on twos". shape: 0 dot 1 burst (1.2: a coloured one, without the white heart) 2 bolt 3 paper 4 ring 5 dash */
export class Particles {
  constructor(n) {
    this.n = n; this.i = 0; const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
    const at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; }; this.p = at('aP', 4); this.v = at('aV', 4); this.c = at('aC', 4); this.e = at('aE', 3); this.p.fill(-99);
    this.u = { uT: { value: 0 }, uInk: G.uInk };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, blending: THREE.NoBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aP,aV,aC;attribute vec3 aE;uniform float uT;varying vec2 vU;varying vec4 vC;varying float vK,vS,vR;
      void main(){float T=aE.x>2.5&&aE.x<3.5?uT:floor(uT*24.)/24.;float t=T-aP.w,k=t/aV.w;vU=uv*2.-1.;vK=k;vC=aC;vS=aE.x;vR=fract(aP.x*7.3+aP.y*3.1);if(k<0.||k>1.){gl_Position=vec4(9.);return;}
      float d=aE.z,e=(1.-exp(-d*t))/d;vec3 p=aP.xyz+aV.xyz*e+vec3(0.,-aE.y*t*t*.5/(1.+d*t*.6),0.);vec2 q=position.xy;vec4 mv;
      if(vS>2.5&&vS<3.5){float a=t*(3.+vR*6.)+vR*9.;vec3 o=vec3(q.x*cos(a),q.y*cos(a*.7),q.x*sin(a)+q.y*sin(a*.7));p.x+=sin(t*4.+vR*20.)*.12*t;/* the same for paper that flies right past the camera */float w=aC.w*(1.-pow(k,8.)),z=-(modelViewMatrix*vec4(p,1.)).z;mv=modelViewMatrix*vec4(p+o*min(w,max(0.,.14*z/projectionMatrix[1][1])),1.);}
      else{float s=vS>.5&&vS<1.5||vS>3.5&&vS<4.5?(.55+.6*(1.-pow(1.-min(1.,k*2.2),3.))):1.-k*k;float r=vR*6.28;if(vS>4.5){vec3 w=(viewMatrix*vec4(aV.xyz,0.)).xyz;r=atan(w.y,w.x);q.x*=1.8;}mat2 R=mat2(cos(r),sin(r),-sin(r),cos(r));mv=modelViewMatrix*vec4(p,1.);float w=aC.w*s;/* a dot is small when it is made; if the camera then jumps right up to it, it must not fill the picture */if(vS<.5)w=min(w,.26*-mv.z/projectionMatrix[1][1]);mv.xy+=R*q*w;mv.z+=.3;}
      gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 uInk;varying vec2 vU;varying vec4 vC;varying float vK,vS,vR;${HASH}
      void main(){float r=length(vU),a=atan(vU.y,vU.x),d,b=.16;vec3 c=vC.rgb;
      if(vS<.5)d=r-.8;else if(vS<1.5){float n=11.,h=abs(fract(a/6.2832*n+vR)-.5)*2.;float sp=.5+.42*h*(.65+.5*hh(vec2(floor(a/6.2832*n+vR),floor(vR*50.))));d=r-sp;if(r<sp*.58)c=mix(c,vec3(1.,.97,.88),vS>1.1?.3:.92);if(vK>.45&&r<(vK-.45)*1.9)discard;b=.07;}
      else if(vS<2.5){vec2 p=vU;p.x+=p.y*.45;float z=max(abs(p.x+(p.y>0.?.2:-.2))-.3+abs(p.y)*.18,abs(p.y)-.92);d=z;b=.12;}
      else if(vS<3.5){d=max(abs(vU.x),abs(vU.y)*1.7)-.9;b=0.;}else if(vS<4.5){d=abs(r-.78)-.17*(1.-vK);b=.04;}else{d=abs(vU.y)-.28*(1.-abs(vU.x));b=.09;}
      if(d>0.)discard;gl_FragColor=vec4(d>-b?uInk:c,0.);/* nothing is see-through here: 0 tells the last pass to draw no veil over it (fin in world.js) */}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.col = new THREE.Color();
  }
  emit(o) {
    const { at, n = 20, colors = ['#fff'], size = 0.12, speed = 3, up = 0, life = 1.2, shape = 0, gravity = 3, drag = 1.5, spread = 0.1, dir, mild } = o;
    for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = speed * (0.35 + Math.random() * 0.65), h = Array.isArray(shape) ? shape[k % shape.length] : shape, R = () => (Math.random() - 0.5) * spread, sz = h > 2 && h < 5 || !this.fit ? size : size * this.fit(at, size, h >= 1 && h < 2, mild || n > 1);
      this.p.set([at.x + R(), at.y + R(), at.z + R(), this.u.uT.value + (o.delay || 0) * Math.random()], i * 4); this.v.set([r * Math.cos(a) * s + (dir?.x || 0), z * s + up + (dir?.y || 0), r * Math.sin(a) * s + (dir?.z || 0), life * (0.6 + Math.random() * 0.4)], i * 4);
      this.col.set(colors[Math.floor(Math.random() * colors.length)]); this.c.set([this.col.r, this.col.g, this.col.b, sz * (0.7 + Math.random() * 0.6)], i * 4); this.e.set([h, gravity, drag], i * 3); }
    this.dirty = true;
  }
  update(t) { this.u.uT.value = t; if (this.dirty) { this.dirty = false; for (const k of ['aP', 'aV', 'aC', 'aE']) this.g.attributes[k].needsUpdate = true; } }
}
/** Brush stroke that chases a hand or the ball. */
export class Ribbon {
  constructor(color, width = 0.16, n = 16) {
    this.n = n; this.w = width; this.pts = Array.from({ length: n }, () => new THREE.Vector3()); this.power = 0; this.fresh = true; const g = this.g = new THREE.BufferGeometry(); this.a = new Float32Array(n * 6); const u = new Float32Array(n * 4), idx = [];
    for (let i = 0; i < n; i++) { u.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(this.a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) }, p: { value: 0 }, t: G.uTime, uInk: G.uInk }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 c,uInk;uniform float p,t;varying vec2 v;${HASH}void main(){float y=abs(v.y*2.-1.),br=nn(vec2(v.x*5.+floor(t*12.),v.y*13.));if(br<v.x*1.25+(1.-p)*.9-.12||y>.96)discard;gl_FragColor=vec4(y>.8&&v.x<.7?uInk:c,1.);}` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.t = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  update(pos, power, cam, dt) {
    if (this.fresh) { this.pts.forEach((p) => p.copy(pos)); this.fresh = false; } this.acc = Math.min(0.2, (this.acc || 0) + dt); while (this.acc > 1 / 60) { this.acc -= 1 / 60; const l = this.pts.pop(); l.copy(this.pts[0]); this.pts.unshift(l); }
    this.pts[0].copy(pos); this.power += (power - this.power) * Math.min(1, dt * 10); this.mat.uniforms.p.value = Math.min(1, this.power); this.mesh.visible = this.power > 0.08;
    for (let i = 0; i < this.n; i++) { const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(this.n - 1, i + 1)], p = this.pts[i]; this.t.subVectors(b, a); this.s.subVectors(cam.position, p).cross(this.t); const l = this.s.length(); if (l > 1e-6) this.s.multiplyScalar(this.w * (1 - i / this.n * 0.8) / l); else this.s.set(0, 0, 0); this.a.set([p.x + this.s.x, p.y + this.s.y, p.z + this.s.z, p.x - this.s.x, p.y - this.s.y, p.z - this.s.z], i * 6); }
    this.g.attributes.position.needsUpdate = true;
  }
}
