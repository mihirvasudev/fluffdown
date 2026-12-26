import * as THREE from 'three';
import { HOLD, WIDE, SWEEP_GLSL, holdGLSL } from './gentle.js';
/** Watches the finished picture in a few dozen cells and says how much of its light each may show, so nothing ever flickers. The rule itself is hold() in gentle.js. */
class Grid {
  constructor(fin, rule, before = null) {
    this.rule = rule; this.before = before;
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }); this.a = rt(); this.b = rt(); this.fresh = true; const u = fin.uniforms;
    // the same colours the last pass makes, with its impact frame, but without the thin lines
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { tC: u.tC, uImpact: u.uImpact, uSweep: u.uSweep, uInk: u.uInk, uPaper: u.uPaper, uA: u.uA, tS: { value: null }, tB: { value: null }, uDt: { value: 0 }, uNew: { value: 1 }, uG: { value: new THREE.Vector2(4, 4) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tC,tS,tB;uniform float uImpact,uSweep,uDt,uNew;uniform vec2 uG;uniform vec3 uInk,uPaper,uA;varying vec2 v;${holdGLSL(rule)}${SWEEP_GLSL}
      void main(){float L=0.;for(int y=0;y<16;y++)for(int x=0;x<16;x++){vec2 p=v+((vec2(float(x),float(y))+.5)/16.-.5)/uG;vec3 k=texture2D(tC,p).rgb;if(uImpact>.01){float g=dot(k,vec3(.3,.59,.11));k=g>.3?uPaper:g>.09?uA:uInk;}L+=swept(dot(clamp(k,0.,1.),vec3(.2126,.7152,.0722)),uSweep)${before ? '*clamp(texture2D(tB,p).w,0.,1.)' : ''};}
      L/=256.;gl_FragColor=uNew>.5?vec4(L,1.,0.,1.):hold(texture2D(tS,v),L,uDt);}` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.quad.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.quad);
  }
  size(w, h) { const x = Math.max(2, Math.ceil(w / this.rule.cell)), y = Math.max(2, Math.ceil(h / this.rule.cell)); if (this.a.width === x && this.a.height === y) return; this.a.setSize(x, y); this.b.setSize(x, y); this.m.uniforms.uG.value.set(x, y); this.fresh = true; }
  /** After the scene is drawn, before the last pass. Returns the picture of what is let through. */
  look(r, cam, dt) { const u = this.m.uniforms; u.uNew.value = this.fresh ? 1 : 0; this.fresh = false; u.uDt.value = Math.min(1, dt); u.tS.value = this.a.texture; if (this.before) u.tB.value = this.before.a.texture; r.setRenderTarget(this.b); r.render(this.s, cam); const t = this.a; this.a = this.b; this.b = t; return this.a.texture; }
}
export class Steady {
  constructor(fin) { this.small = new Grid(fin, HOLD); this.wide = new Grid(fin, WIDE, this.small); this.scenes = [this.small.s, this.wide.s]; }
  size(w, h) { this.small.size(w, h); this.wide.size(w, h); }
  set fresh(v) { this.small.fresh = this.wide.fresh = v; }
  /** The small pieces first, the large ones see what those let through. */
  look(r, cam, dt) { return [this.small.look(r, cam, dt), this.wide.look(r, cam, dt)]; }
}
