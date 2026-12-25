import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { G } from './ink.js';
import { MOVES, movePose, restPose, setArm } from '../shared/pose.js';
/** `snow` 1..0: a face full of snowball, eyes still looking out, melting away. */
/** A crowd a phone can carry: each person is drawn once, from the real 3D character, into a sheet of cartoon frames. After that they cost one rectangle. */
const V = THREE.Vector3, COLS = 4, ROWS = 3, SPAN = 3.1, MID = 1.2, PITCH = 0.5;
const walkPose = (s) => { const p = restPose(); setArm(p, 0, 26 + 22 * s, 40 + 40 * s); setArm(p, 6, 26 - 22 * s, 40 - 40 * s); p[2] = 0.5 * s; p[8] = -0.5 * s; p[5] = 0.5 * s + 0.2; p[11] = -0.5 * s + 0.2; p[24] = 0.08 * s; p[32] = p[33] = 1; return p; };
const wave = (a) => { const p = restPose(); setArm(p, 0, 120, 150 + a); p[32] = 2; return p; };
// [pose, turn, walking phase, face]
const FRAMES = [
  [restPose, 0.45], [() => walkPose(1), 0.8, 0.5], [() => walkPose(-1), 0.8, 3.64], [restPose, 2.6],
  [() => walkPose(1), 2.4, 0.5], [() => walkPose(-1), 2.4, 3.64], [() => wave(0), 0.3, , 'happy'], [() => wave(38), 0.3, , 'happy'],
  [() => movePose('muscle'), 0.2, , 'happy'], [() => movePose('pokeR'), 0.2, , 'happy'], [() => movePose('noodle'), -0.2, , 'happy'], [() => movePose('sky'), 0, , 'happy'],
]; void MOVES;
export const F = { stand: 0, walk: [1, 2], back: 3, walkBack: [4, 5], wave: [6, 7], dance: [8, 9, 10, 9], cheer: [11, 8] };

export class People {
  constructor(world) {
    this.W = world; this.size = world.small ? 224 : 288; this.queue = []; this.sheets = new Set();
    this.scene = new THREE.Scene(); this.sun = new THREE.DirectionalLight('#fff', Math.PI); this.sun.position.set(4, 7, 7); this.scene.add(this.sun);
    const h = SPAN / 2; this.cam = new THREE.OrthographicCamera(-h, h, h, -h, 0.1, 40); this.cam.position.set(0, MID + Math.sin(PITCH) * 12, Math.cos(PITCH) * 12); this.cam.lookAt(0, MID, 0);
    this.big = new THREE.WebGLRenderTarget(this.size, this.size, { samples: 4 });
    this.copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: this.big.texture } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(sqrt(c.rgb/max(c.a,.01)),c.a);}' })); this.copy.frustumCulled = false; this.cs = new THREE.Scene(); this.cs.add(this.copy); this.cc = new THREE.Camera();
    this.quad = new THREE.PlaneGeometry(SPAN, SPAN).translate(0, MID * Math.cos(PITCH), 0.55);
  }
  mat(tex) { return new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, f: { value: 0 }, flip: { value: 1 }, glow: { value: 0 }, snow: { value: 0 } }, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: `uniform float f,flip;varying vec2 v,w;void main(){vec2 u=uv;if(flip<0.)u.x=1.-u.x;w=u;v=(vec2(mod(f,${COLS}.),${ROWS - 1}.-floor(f/${COLS}.))+u)/vec2(${COLS}.,${ROWS}.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: 'uniform sampler2D t;uniform float glow,snow;varying vec2 v,w;void main(){vec4 c=texture2D(t,v);if(snow>0.){vec2 q=w-vec2(.5,.665);float r=length(q),a=atan(q.y,q.x),e=snow*(.15+.022*sin(a*5.+1.)+.014*sin(a*9.));if(r<e+.009){float dark=step(dot(c.rgb,vec3(.33))/max(c.a,.01),.36)*step(.5,c.a);c=vec4(r>e?vec3(.3,.25,.42):dark>.5&&r<e*.8?c.rgb:q.x-q.y>e*.75?vec3(.82,.85,1.):vec3(.97,.98,1.),1.);}}float a=clamp((c.a-.5)/max(fwidth(c.a),.001)+.5,0.,1.);if(a<.05)discard;gl_FragColor=vec4(c.rgb*c.rgb*(1.+glow),a);}' }); }
  /** Returns a mesh at once; it appears a few frames later, when its sheet has been drawn. */
  add(look, first) { const rt = new THREE.WebGLRenderTarget(this.size * COLS, this.size * ROWS, { depthBuffer: false }), m = new THREE.Mesh(this.quad, this.mat(rt.texture)); m.visible = false; m.frustumCulled = false; m.userData = { rt, look, noInk: true }; this.sheets.add(m); this.queue[first ? 'unshift' : 'push']({ m, i: 0 }); return m; }
  drop(m) { this.sheets.delete(m); this.queue = this.queue.filter((q) => q.m !== m); m.removeFromParent(); m.material.dispose(); m.userData.rt.dispose(); }
  /** Draw a few frames of whoever is waiting. Called once per screen frame so nobody ever sees a hitch. */
  work(n = 4) {
    const r = this.W.r; while (n-- > 0 && this.queue.length) {
      const q = this.queue[0], [pose, yaw, walk, face] = FRAMES[q.i]; if (!q.i) { if (this.av) this.av.setLook(q.m.userData.look); else this.av = new Avatar(q.m.userData.look, { mode: 'mirror' }); this.scene.add(this.av.root); }
      const a = this.av; a.snap = true; a.groove = 0; a.time = 1; a.walk = walk; a.yaw = a.root.rotation.y = yaw; a.setFace(face || 'smile', 9); a.setPose(pose()); for (let k = 0; k < 4; k++) { a.time = 1; a.update(0.08, 0); }
      const dot = G.uDot.value, alpha = r.getClearAlpha(), was = r.shadowMap.enabled; G.uDot.value = 4; r.setRenderTarget(this.big); r.setClearColor(0, 0); r.clear(); r.render(this.scene, this.cam);
      const rt = q.m.userData.rt, s = this.size, x = (q.i % COLS) * s, y = (ROWS - 1 - Math.floor(q.i / COLS)) * s, auto = r.autoClear; rt.viewport.set(x, y, s, s); rt.scissor.set(x, y, s, s); rt.scissorTest = true; r.autoClear = false; r.setRenderTarget(rt); r.render(this.cs, this.cc); r.autoClear = auto; r.setRenderTarget(null); r.setClearColor(0, alpha); G.uDot.value = dot; void was;
      if (++q.i === FRAMES.length) { this.queue.shift(); q.m.visible = true; q.m.userData.born = performance.now(); }
    }
  }
  dispose() { for (const m of [...this.sheets]) this.drop(m); this.av?.dispose(); this.big.dispose(); this.copy.material.dispose(); this.copy.geometry.dispose(); this.quad.dispose(); }
}
void V;
