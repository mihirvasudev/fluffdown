// A robot's solo is yours: your figure holds a wooden cross, and four cords in the colours of the four buttons run to its hands, its head and its feet. Every pull is a move of its. Too many of them, and its head jumps off on a spring.
// Only what one sees of it is in here. What a pull does and what it is worth is decided in src/dance.js, src/judge.js (Fuse) and shared/match.js (tug); the noises are made in src/dance.js.
import * as THREE from 'three';
import { mesh, box } from './avatar.js';
import { ink, outline } from './ink.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), N = 6, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Where the cords leave the cross: left, up, down, right, in the order of the buttons. */
const ENDS = [V(-0.62, 0, 0), V(0, 0, -0.42), V(0, 0, 0.42), V(0.62, 0, 0)];

export class Strings {
  /** scene: where it hangs. colors: of the four buttons. */
  constructor(scene, colors) {
    const wood = '#c98a4b'; this.cross = new THREE.Group(); this.cross.add(mesh(box(1.34, 0.09, 0.13, 0.03), wood), mesh(box(0.13, 0.09, 0.94, 0.03), '#b4753a')); outline(this.cross); this.cross.traverse((o) => { o.castShadow = false; });
    this.cords = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 7, 1, true), ink('#fff', { key: 'cord', noRim: true, paint: 'flatten_=1.;' }), 4 * N); this.cords.frustumCulled = false; const none = new THREE.Matrix4().makeScale(0, 0, 0); colors.forEach((c, k) => { for (let i = 0; i < N; i++) { this.cords.setColorAt(k * N + i, new THREE.Color(c)); this.cords.setMatrixAt(k * N + i, none); } });
    this.on = false; this.k = 0; this.tug = [0, 0, 0, 0]; this.tilt = V(); this.t = 0; this.end = [V(), V(), V(), V()]; this.a = V(); this.b = V(); this.c = V(); this.p = V(); this.q = V(); this.d = V(); this.Q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.S = V();
    this.cross.visible = false; scene.add(this.cross, this.cords); // the cords are there from the start, with no length at all, so that their colours are ready when they are needed and no picture is late
  }
  show(on) { this.want = on; if (on && !this.on) { this.on = this.cross.visible = this.cords.visible = true; this.k = this.cut = 0; this.fly = null; } }
  /** One pull at cord k, 0 to 3. */
  pull(k) { this.tug[k] = 1; }
  /** The cords let go of it and swing back. */
  drop() { this.cut = 1e-3; }
  /** Away with the cross, over the shoulder. */
  toss() { if (this.on) this.fly = V(-2.6, 6.5, -1.5); }
  /** hand: where the cross is held. to: four places on the puppet, in the order of the buttons. calm: nothing swings. */
  update(dt, hand, to, calm) {
    if (!this.on) return; this.t += dt; this.k = cl(this.k + (this.want ? dt : -dt) * 4); if (!this.k && !this.want) return this.hide(); if (this.cut) this.cut += dt; const T = this.tug, e = 1 - (1 - this.k) ** 3; for (let k = 0; k < 4; k++) T[k] *= Math.exp(-dt * 7);
    const X = this.cross, wob = calm ? 0 : 0.05 * Math.sin(this.t * 3.1); X.position.set(hand.x + 0.16, hand.y + 0.2 + (1 - e) * 2.4 + 0.06 * (T[0] + T[1] + T[2] + T[3]), hand.z - 0.1); if (this.fly) { const f = this.fly, p = (this.at ||= V()); if (!this.cut) this.cut = 1e-3; if (!f.on) { f.on = true; p.copy(X.position); } f.y -= dt * 15; p.addScaledVector(f, dt); X.position.copy(p); if (calm || p.y < -0.6) return this.hide(); } X.rotation.set(0.5 + (T[2] - T[1]) * 0.45 + wob, 0.1, (T[0] - T[3]) * 0.5 + wob + (this.fly ? (6.5 - this.fly.y) * 0.6 : 0)); X.updateMatrix();
    for (let k = 0; k < 4; k++) {
      const a = this.a.copy(ENDS[k]).applyMatrix4(X.matrix), z = this.end[k]; if (!this.cut) z.copy(to[k]); else z.set(a.x + Math.sin(this.cut * 5 + k) * 0.5 * Math.exp(-this.cut * 1.4), a.y - 1.15, a.z + 0.2); // cut: they hang down from the cross
      const sag = (0.55 - 0.5 * T[k] + (calm ? 0 : 0.05 * Math.sin(this.t * 4 + k * 2))) * e, m = this.b.addVectors(a, z).multiplyScalar(0.5); m.y -= sag; m.x += (k - 1.5) * 0.1; let p = this.p.copy(a); const w = (0.026 + 0.022 * T[k]) * e + 1e-4;
      for (let i = 1; i <= N; i++) { const u = i / N, v = 1 - u, q = this.q.copy(a).multiplyScalar(v * v).addScaledVector(m, 2 * u * v).addScaledVector(z, u * u), d = this.d.subVectors(q, p), l = d.length() || 1e-4; this.Q.setFromUnitVectors(UP, d.divideScalar(l)); this.M.compose(this.c.addVectors(p, q).multiplyScalar(0.5), this.Q, this.S.set(w, l * 1.04, w)); this.cords.setMatrixAt(k * N + i - 1, this.M); p.copy(q); }
    } this.cords.instanceMatrix.needsUpdate = true;
  }
  hide() { this.on = this.cross.visible = this.cords.visible = false; }
  dispose() { this.cross.removeFromParent(); this.cords.removeFromParent(); this.cords.dispose(); this.cords.geometry.dispose(); this.cords.material.dispose(); this.cross.traverse((o) => { if (o.isMesh && !o.userData.hull) o.geometry.dispose(); }); }
}

/** A head on a coil spring. It hangs between the neck and the head and is only there while the head is off. */
export class Coil {
  constructor(av) {
    this.av = av; this.neck = av.head.position.y; this.h = this.v = this.to = 0; const l = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283 * 5.5; l.push(V(Math.cos(a) * 0.12, i / 90, Math.sin(a) * 0.12)); }
    this.m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), 150, 0.028, 6), '#d5d9ea'); this.m.position.y = this.neck; this.m.visible = false; this.m.castShadow = false; av.torso.add(this.m);
  }
  get off() { return this.to > 0 || this.h > 0.02; }
  /** to: how long the neck gets, in metres. 0 brings the head home. v: with how much of a jump. */
  spring(to, v = 0) { this.to = to; this.v += v; }
  /** After the figure has moved. back: it is on the wrong way round. */
  update(dt, back = false) {
    if (!this.off && !back && !this.busy) return; const n = 4, d = Math.min(dt, 0.05) / n; for (let i = 0; i < n; i++) { this.v += ((this.to - this.h) * 190 - this.v * (this.to ? 3.2 : 16)) * d; this.h = Math.max(0, this.h + this.v * d); if (!this.h && this.v < 0) this.v = 0; }
    const { head } = this.av, s = this.off; this.busy = s || back; head.position.y = this.neck + this.h; head.children[0].rotation.y = back ? Math.PI : 0; this.m.visible = s; if (s) this.m.scale.y = this.h + 0.1;
  }
  dispose() { this.m.removeFromParent(); this.m.geometry.dispose(); }
}
