import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { G } from './ink.js';
import { F } from './people.js';
import { coat, puffShape } from './giants/fluff.js';
import { restPose, setArm } from '../shared/pose.js';
/** The townspeople see the sleepers wake too, and they are delighted. Six more paper poses for whoever is near, a director who follows the clock and the beats of whoever is awake (BEATS in src/giants/*.js), and the flight after the sneeze, in which a thumb can do something. Nobody here is ever frightened, faints or runs away. */
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), COLS = 6, ROWS = 8, SPAN = 3.1, MID = 1.2, PITCH = 0.5, hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const arm = (p, o, a, b, z = 0) => { setArm(p, o, a, b); p[o + 5] = z; };
/** [pose, turn, face]: both hands on the cheeks for love, arms wide for a hug, points at himself, holds his nose, leans over to look, naps standing up. */
const POSES = [
  [() => { const p = restPose(); arm(p, 0, 46, 196, 0.8); arm(p, 6, 46, 196, 0.8); p[27] = 0.2; p[29] = 0.15; return p; }, 0.8, 'happy'],
  [() => { const p = restPose(); arm(p, 0, 104, 112, 0.5); arm(p, 6, 104, 112, 0.5); p[25] = 0.08; p[29] = 0.3; p[32] = p[33] = 2; return p; }, 0.7, 'happy'],
  [() => { const p = restPose(); arm(p, 0, 34, -118, 0.85); arm(p, 6, 26, 40); p[27] = 0.24; p[32] = 0; return p; }, 0.2, 'happy'],
  [() => { const p = restPose(); arm(p, 0, 62, 236, 1.0); arm(p, 6, 62, 236, 1.0); p[31] = -0.34; p[25] = 0.12; return p; }, 0.42, 'oops'],
  [() => { const p = restPose(); arm(p, 0, 34, 60, 0.3); arm(p, 6, 34, 60, 0.3); p[25] = 0.24; p[29] = 0.1; return p; }, 1.0, 'happy'],
  [() => { const p = restPose(); arm(p, 0, 58, 205, 0.7); arm(p, 6, 30, 150, 0.9); p[27] = 0.34; p[31] = 0.1; return p; }, 0.4, 'happy'],
];
const LOVE = 0, HUG = 1, ME = 2, NOSE = 3, PEER = 4, NAP = 5, two = (l) => [[-1, l[0], 0], [-1, l[1 % l.length], 0]], WAVE = two(F.wave), CHEER = two(F.cheer), OWN = POSES.map((_, i) => [i, i === HUG ? F.cheer[0] : F.stand, 0]), GLANCE = [-1, F.stand, 2];
/** What somebody does at this second. acts: [until, what]. mine: you. Returns [own pose or -1, sheet frame, way to look: 0 the face, 2 upper left], or null. */
export function cue(acts, c, mine, i = 0) {
  const a = c - hash(i) * 0.16; let what = ''; for (const [t, w] of acts) if (a < t) { what = w; break; } const odd = i % 2, w = WAVE[Math.floor(c * 7 + i) & 1];
  switch (what) { case 'peer': return OWN[PEER]; case 'where': return OWN[Math.floor(c * 1.6 + i) & 1 ? PEER : LOVE]; case 'love': return OWN[odd ? LOVE : HUG]; case 'me': return mine ? OWN[ME] : odd ? OWN[LOVE] : w; case 'wave': return w; case 'cheer': return odd ? OWN[HUG] : CHEER[Math.floor(c * 5) & 1]; case 'shh': return OWN[NAP]; case 'glance': return GLANCE; case 'nose': return OWN[NOSE]; default: return null; }
}

/** Your own flight: up with the sneeze, then down on a puff of fluff. Every tap is one more flap and a somersault. Pure numbers, so that a test can fly it. */
export class Flight {
  constructor() { Object.assign(this, { y: 0, v: 0, spin: 0, on: false, flaps: 0, again: false }); }
  start(k = 1) { Object.assign(this, { on: true, v: 7.4 * k, y: Math.max(this.y, 0.01), flaps: 0, again: true, spin: 0, turn: 0 }); }
  flap() { if (!this.on || this.flaps >= 8 || this.turn > 0.35) return false; this.flaps++; this.v = Math.max(this.v, 0) * 0.3 + 3.1; this.turn = 1; return true; }
  /** on something that grew? Then it throws you once more. Returns 'bounce', 'land' or ''. */
  step(dt, bouncy) {
    if (!this.on) return ''; for (let n = Math.ceil(dt / 0.02), h = dt / n; n > 0; n--) { this.v = this.v > 0 ? this.v - 9 * h : Math.max(-1.15, this.v - 2.6 * h); this.y = Math.min(3, this.y + this.v * h); if (this.y >= 3) this.v = Math.min(this.v, 0); } this.turn = Math.max(0, (this.turn || 0) - dt * 1.7); this.spin = this.turn > 0 ? (1 - this.turn) ** 2 * (3 - 2 * (1 - this.turn)) * 6.283 : 0;
    if (this.y > 0) return ''; this.y = 0; if (bouncy && this.again) { this.again = false; this.v = 5.4; this.y = 0.01; this.turn = 1; return 'bounce'; } this.on = false; this.v = this.spin = this.turn = 0; return 'land';
  }
}
/** A seed's own parachute to hold on to: a ball of the sleepers' own fluff on a green stalk. */
function chute(u) {
  const m = coat(puffShape(), u, { key: 'puffball', w: 0.024, push: 0.2, paint: 'flatten_=1.;' }), s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.85, 6).translate(0, -0.55, 0), new THREE.MeshBasicMaterial({ color: '#4fa552' })); m.add(s); m.traverse((o) => { o.castShadow = o.receiveShadow = false; }); return m;
}
const AT = { x: 0, y: 0, z: 0 };

export class Crowd {
  constructor(W, max = ROWS) { Object.assign(this, { W, max, row: new Map(), queue: [], own: new Map(), fly: new Flight(), air: new Map() }); this.puffs = Array.from({ length: max }, () => { const m = this.puff0 ? this.puff0.clone() : (this.puff0 = chute(this.u = { uBlow: { value: new THREE.Vector2(0.05, 0) } })); m.visible = false; return m; }); this.g = new THREE.Group(); this.g.add(...this.puffs); this.bounced = null; }
  /** Draw the extra poses of whoever is near, a few each picture. Call it when the ring is half full: folk = [{id, look, x, z, m}]. */
  prepare(folk) {
    if (!this.rt) { const s = this.size = this.W.small ? 192 : 256; this.rt = new THREE.WebGLRenderTarget(s * COLS, s * ROWS, { depthBuffer: false }); this.big = new THREE.WebGLRenderTarget(s, s, { samples: 4 }); this.scene = new THREE.Scene(); const sun = new THREE.DirectionalLight('#fff', Math.PI); sun.position.set(4, 7, 7); this.scene.add(sun); const h = SPAN / 2; this.cam = new THREE.OrthographicCamera(-h, h, h, -h, 0.1, 40); this.cam.position.set(0, MID + Math.sin(PITCH) * 12, Math.cos(PITCH) * 12); this.cam.lookAt(0, MID, 0);
      this.copy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { t: { value: this.big.texture } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);gl_FragColor=vec4(sqrt(c.rgb/max(c.a,.01)),c.a);}' })); this.copy.frustumCulled = false; this.cs = new THREE.Scene(); this.cs.add(this.copy); this.cc = new THREE.Camera(); }
    for (const p of [...folk].sort((a, b) => Math.hypot(a.x, a.z - 4) - Math.hypot(b.x, b.z - 4))) { if (this.row.has(p.id) || this.row.size >= this.max) continue; const r = [...Array(this.max).keys()].find((i) => ![...this.row.values()].some((q) => q.r === i)); this.row.set(p.id, { r, done: false }); this.queue.push({ p, r, i: 0 }); }
  }
  work(n = 1) {
    while (n-- > 0 && this.queue.length) { const q = this.queue[0], R = this.W.r, s = this.size, [pose, yaw, face] = POSES[q.i]; if (!q.i) { if (this.av) this.av.setLook(q.p.look); else { this.av = new Avatar(q.p.look, { mode: 'mirror' }); this.scene.add(this.av.root); } }
      const a = this.av; a.snap = true; a.groove = 0; a.yaw = a.root.rotation.y = yaw; a.setFace(face, 9); a.setPose(pose()); for (let k = 0; k < 4; k++) { a.time = 1; a.update(0.08, 0); }
      const dot = G.uDot.value, alpha = R.getClearAlpha(), auto = R.autoClear; G.uDot.value = 4; R.setRenderTarget(this.big); R.setClearColor(0, 0); R.clear(); R.render(this.scene, this.cam); this.rt.viewport.set(q.i * s, q.r * s, s, s); this.rt.scissor.set(q.i * s, q.r * s, s, s); this.rt.scissorTest = true; R.autoClear = false; R.setRenderTarget(this.rt); R.render(this.cs, this.cc); R.autoClear = auto; R.setRenderTarget(null); R.setClearColor(0, alpha); G.uDot.value = dot; if (++q.i === POSES.length) { this.queue.shift(); const w = this.row.get(q.p.id); if (w) w.done = true; } }
  }
  mat(r) { return new THREE.ShaderMaterial({ uniforms: { t: { value: this.rt.texture }, f: { value: 0 }, flip: { value: 1 }, glow: { value: 0 }, snow: { value: 0 } }, side: 2, alphaToCoverage: true, vertexShader: `uniform float f,flip;varying vec2 v;void main(){vec2 u=uv;if(flip<0.)u.x=1.-u.x;v=(vec2(f,${r}.)+u)/vec2(${COLS}.,${ROWS}.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: 'uniform sampler2D t;varying vec2 v;void main(){vec4 c=texture2D(t,v);float a=clamp((c.a-.5)/max(fwidth(c.a),.001)+.5,0.,1.);if(a<.05)discard;gl_FragColor=vec4(c.rgb*c.rgb,a);}' }); }
  /** Swap the paper for the page with the extra poses, or back (pose -1). */
  wear(p, pose) { const w = this.row.get(p.id), mine = this.own.get(p.id); if (pose < 0 || !w?.done) { if (mine && p.m.material === mine.m) p.m.material = mine.was; return false; } const o = mine || { was: p.m.material, m: this.mat(w.r) }; this.own.set(p.id, o); if (p.m.material !== o.m) { o.m.uniforms.flip.value = p.m.material.uniforms.flip.value; p.m.material = o.m; } o.m.uniforms.f.value = pose; return true; }
  /** Somebody leaves the square: call this before the sheet is thrown away. */
  drop(p) { this.wear(p, -1); this.own.get(p.id)?.m.dispose(); this.own.delete(p.id); this.row.delete(p.id); this.queue = this.queue.filter((q) => q.p.id !== p.id); }
  /** A tap or the space bar while you float. */
  flap() { const ok = this.fly.flap(); if (ok) this.W.sparks.emit({ at: this.at, n: 5, colors: ['#fff6e6', '#ffd9d0'], size: 0.3, speed: 1.8, life: 0.7, shape: 5, gravity: 1, drag: 2 }); return ok; }
  sneeze(folk, me) { if (this.W.calm) return; this.fly.start(); for (const p of folk) if (p !== me && Math.hypot(p.x, p.z) < 12) this.air.set(p.id, { k: 0.8 + 0.25 * hash(p.id), f: new Flight() }); for (const a of this.air.values()) a.f.start(a.k); }
  /** Once a picture, after the people have been put in their places and before the world is drawn. giant: from src/giants/index.js. on(p): is somebody standing on a grown thing? Returns true while names should stay hidden. */
  update(dt, giant, folk, me, on = () => null) {
    this.work(); const c = giant.clock, B = giant.beats, calm = this.W.calm; for (const u of this.puffs) u.visible = false; let k = 0;
    for (const p of folk) {
      const m = p.m, near = Math.hypot(p.x, p.z) < 13, q = c >= 0 && B && near ? cue(B.acts, c, p === me, p.id) : null, fl = p === me ? this.fly : this.air.get(p.id)?.f; let base = 0; if (c >= 0 && near && giant.push(p.x, p.z, AT)) { base = AT.y; m.position.x += AT.x - p.x; m.position.z += AT.z - p.z; m.position.y += base; p.s.position.x += AT.x - p.x; p.s.position.z += AT.z - p.z; p.s.position.y += base; }
      if (fl?.on) { const s = p === me ? on(p) : null, r = fl.step(dt, s); if (r === 'bounce') { s.poke(giant.now); this.bounced = s; } if (r && p !== me) this.air.delete(p.id); }
      if (!q && !fl?.on) { this.wear(p, -1); continue; } const fly = !!fl?.on, pose = fly ? -1 : q[0], f = fly ? F.cheer[0] : q[1], way = q ? q[2] : 0;
      const face = way === 2 ? -1 : p === me && pose === ME ? 1 : Math.abs(p.x) < 0.4 ? p.face : -Math.sign(p.x), own = this.wear(p, pose), U = m.material.uniforms; if (!own) U.f.value = f; U.flip.value = face;
      let r = 0, y = 0, sx = 1, sy = 1; const a = c - hash(p.id) * 0.16;
      if (!calm && !fly) { for (const [t0, h] of B.hops) { const e = (a - t0) / 0.34; if (e > 0 && e < 1) y += 4 * h * e * (1 - e); } if (pose === HUG || pose === LOVE || pose === NAP) r = Math.sin(a * (pose === NAP ? 2.4 : 6) + p.id) * 0.07; if (pose === NOSE) { const t = cl((a - B.aah) / 1.3); r = Math.sin(a * 43 + p.id) * 0.035 * t; sy = 1 - 0.09 * t; sx = 1 + 0.06 * t; } }
      if (fly) {
        // up in the air everybody drifts to the side, like a dandelion seed, so that nobody hangs in front of the face
        const side = Math.sign(p.x) || 1, e = cl(fl.y / 1.1), to = (p === me ? 2.2 : 3.2) - Math.abs(p.x), dx = (to > 0 ? side * to : 0) * e * e * (3 - 2 * e) + Math.sin(giant.now * 1.7 + p.id) * 0.14 * e; m.position.x += dx; p.s.position.x += dx; m.position.z += 0.5 * e;
        y += fl.y; r += p === me ? fl.spin * face : Math.sin(giant.now * 2.2 + p.id) * 0.18; const u = this.puffs[k++]; if (u && fl.v < 1.5 && !(fl.turn > 0.1)) { u.visible = true; const s = cl((1.5 - fl.v) / 1.6); u.position.set(m.position.x + 0.42 * face, m.position.y + y + 2.42, m.position.z + 0.15); u.scale.setScalar(0.3 + 0.45 * s); u.rotation.z = Math.sin(giant.now * 2.2 + p.id) * 0.16; } p.s.scale.multiplyScalar(1 - 0.16 * Math.min(3, fl.y));
      }
      m.position.y += y; if (r) { m.rotateZ(-r); if (fly && p === me && fl.spin) { m.position.y += 1.05 * (1 - Math.cos(r)); m.position.x -= Math.sin(r) * 1.05; } } m.scale.x *= sx; m.scale.y *= sy; if (p === me) { const l = (this.at ||= { x: 0, y: 0, z: 0 }); l.x = m.position.x; l.y = m.position.y + 0.9; l.z = m.position.z + 0.4; }
    }
    return c > 0.9 || this.fly.on;
  }
  /** After the show: give the extra page back. */
  rest(folk) { for (const p of folk) this.drop(p); this.own.forEach((o) => o.m.dispose()); this.own.clear(); this.row.clear(); this.queue = []; this.rt?.dispose(); this.big?.dispose(); this.copy?.geometry.dispose(); this.copy?.material.dispose(); this.av?.dispose(); this.rt = this.big = this.av = null; }
  dispose(folk = []) { this.rest(folk); this.puff0.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); this.g.removeFromParent(); }
}
