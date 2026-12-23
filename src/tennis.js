import * as THREE from 'three';
import { Avatar, mesh, grp, ball, tor, PAPER } from './avatar.js';
import { outline } from './ink.js';
import { buzz, isPhone } from './phone.js';
import { Ribbon } from './fx.js';
import { verdict, pointSplash } from './drama.js';
import { restPose, setArm } from '../shared/pose.js';
import { shotTime, WIN_POINTS } from '../shared/match.js';

const Z = 6, V = (x, y, z) => new THREE.Vector3(x, y, z), APEX = [1.35, 0.78, 3], FB = 0.72, WIN = 0.31;
function paddle(c1, c2) {
  const g = grp(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 40).rotateX(Math.PI / 2), c1, 0, 0.6), mesh(tor(0.33, 0.055, 44), c2, 0, 0.6), mesh(new THREE.CapsuleGeometry(0.05, 0.2, 6, 14), PAPER, 0, 0.16));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 28).rotateX(Math.PI / 2), c2, 0, 0.6, s * 0.045)); return outline(g);
}
const ready = (t) => { const p = restPose(); setArm(p, 0, 40, 100 + 6 * Math.sin(t * 3)); setArm(p, 6, 40, 100 - 6 * Math.sin(t * 3)); p[5] = p[11] = 0.8; p[31] = -0.12; return p; };
export class TennisGame {
  constructor(app, { rival, link }) {
    Object.assign(this, { app, link, rivalP: rival }); const W = this.W = app.world; W.setMode('tennis'); W.setPalette('court'); W.hype = 0.2; W.lines = 0; this.g = new THREE.Group(); W.scene.add(this.g);
    this.av = [new Avatar(app.profile.look, { mode: 'real' }), new Avatar(rival.look, { mode: 'real' })]; this.x = [0, 0]; this.av.forEach((a, i) => { a.root.position.set(0, 0, i ? -Z - 0.35 : Z + 0.35); a.yaw = a.root.rotation.y = i ? 0 : Math.PI; a.root.scale.setScalar(i ? 1.3 : 0.92); a.groove = 0.7; this.g.add(a.root); a.arms.forEach((r, k) => r.hand.add(k ? paddle('#2466c9', '#fff1d6') : paddle('#f4402c', '#ffc91f'))); });
    this.ball = grp(mesh(ball(0.2, 28, 20), '#ffe14a')); const seam = mesh(tor(0.198, 0.014, 40), PAPER); seam.rotation.x = 0.7; seam.userData.noInk = true; this.ball.add(seam); outline(this.ball, 0.03); this.g.add(this.ball);
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); this.mark.position.y = 0.06; this.g.add(this.mark);
    this.trail = new Ribbon('#eaff5a', 0.2, 30); this.g.add(this.trail.mesh); this.score = [0, 0]; this.sw = [null, null]; this.t = 0; this.phase = 'wait';
    app.hud.innerHTML = `<div class="top">${app.plate(0, app.profile)}<div class="mid"><div class="sect">First to ${WIN_POINTS}</div></div>${app.plate(1, rival)}</div><div class="combo"></div><div class="bigmsg"></div><div class="tip low"></div>`;
    this.$ = Object.fromEntries(['combo', 'bigmsg', 'tip'].map((k) => [k, app.hud.querySelector('.' + k)])); this.sc = [...app.hud.querySelectorAll('.plate b')]; this.sc.forEach((b) => { b.textContent = '0'; });
    this.onKey = (e) => { if (e.repeat || app.input === 'camera') return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ' ': [0, 0.01] }[e.key]; if (d) { e.preventDefault(); this.swing({ vx: d[0], vy: d[1], v: 1, side: d[0] < 0 ? -1 : 1, t: performance.now() }); } }; addEventListener('keydown', this.onKey);
    this.dn = (e) => { if (e.target === app.world.r.domElement) this.p0 = [e.clientX, e.clientY]; }; this.upp = (e) => { if (!this.p0 || app.input === 'camera') return; const dx = e.clientX - this.p0[0], dy = this.p0[1] - e.clientY; this.p0 = null; const l = Math.hypot(dx, dy); this.swing({ vx: l < 20 ? 0 : dx / l, vy: l < 20 ? 0.01 : dy / l, v: 1, side: dx < 0 ? -1 : 1, t: performance.now() }); }; addEventListener('pointerdown', this.dn); addEventListener('pointerup', this.upp);
    app.tracker.onSwing = (s) => app.input === 'camera' && this.swing({ ...s, t: s.t - 40 }); this.flip = app.seat ? -1 : 1; W.aim([0, 3.5, 11.4], [0, 1, 0], 2.4, 46); link.send({ t: 'ready' });
  }
  say(t, cls = '', ms = 1300) { const b = this.$.bigmsg; b.textContent = t; b.className = 'bigmsg'; void b.offsetWidth; b.className = `bigmsg show ${cls}`; clearTimeout(this.sayT); this.sayT = setTimeout(() => { b.className = 'bigmsg'; }, ms); }
  msg(m) {
    const { app, W } = this;
    if (m.t === 'start') { this.t0 = performance.now() + m.at - this.link.now(); app.audio.play('court', this.t0 - 1900, 'court'); app.closeVersus(1700); }
    if (m.t !== 'ev') return; const me = (w) => (w === app.seat ? 0 : 1);
    if (m.k === 'serve') { this.phase = 'serve'; this.server = me(m.who); this.shot = null; this.$.combo.textContent = ''; const mp = this.score.indexOf(WIN_POINTS - 1), both = this.score.every((v) => v === WIN_POINTS - 1); this.say(both ? 'Next point wins!' : mp === 0 ? 'Match point!' : mp === 1 ? 'Save it or lose!' : this.server ? 'Get ready!' : 'Your serve: swing!', mp >= 0 ? 'hot' : '', 1500); if (mp >= 0) { app.audio.fx('roll'); app.audio.say('matchpt', true); } else if (!this.greeted) app.audio.say('tennis', true); this.greeted = true; this.sc.forEach((b, i) => b.parentElement.classList.toggle('ahead', this.score[i] > this.score[1 - i])); }
    if (m.k === 'shot') this.fly({ who: me(m.by), at: performance.now() + m.at - this.link.now(), T: m.T, fx: m.fx * this.flip, tx: m.tx * this.flip, style: m.style, q: m.q, rally: m.rally });
    if (m.k === 'point') {
      const w = me(m.who); this.score = [m.scores[app.seat], m.scores[1 - app.seat]]; this.score.forEach((s, i) => { this.sc[i].textContent = s; }); this.phase = 'point'; this.$.combo.textContent = ''; const a = this.av[w]; a.hop(4); a.setFace('happy', 2.4); this.av[1 - w].setFace('oops', 2); this.av[1 - w].tumble(1.7, true); this.sc[w].parentElement.classList.add('bumped'); setTimeout(() => this.sc[w].parentElement.classList.remove('bumped'), 700); this.cheer = { w, t: 2.2 };
      const last = Math.max(...this.score) >= WIN_POINTS; pointSplash(!w, this.score[0], this.score[1], last ? (w ? 'That was the last one…' : 'That’s the match!') : m.rally > 9 ? `${m.rally} shot rally!` : w ? 'They got that one' : 'They couldn’t reach it!'); if (w) { app.audio.fx('grade', 0); app.audio.fx('aww'); app.audio.say('lost', true); W.shake = 1.4; if (app.input !== 'camera') buzz(120); } else { app.audio.fx('point'); app.audio.say('point', true); W.flash(); W.punch = 1.6; } W.burst(a.headWorld(), 1.6); if (!w) W.cannon(-5, 3), W.cannon(5, 3); W.hype = 0.8;
    }
  }
  fly(s) {
    const { app, W } = this, dup = this.shot?.pred && this.shot.who === s.who; this.shot = { ...s, bounced: false }; this.phase = 'rally'; this.tried = false; if (dup) return;
    const p = this.pos(0, V()), a = this.av[s.who]; app.audio.fx('hit', s.style === 1 ? 1 : s.q * 0.7); if (!s.who && app.input !== 'camera') buzz(20); W.burst(p, 0.4 + s.q * 0.5 + (s.style === 1 ? 0.6 : 0), [0, 1]); if (s.style === 1) { W.shake = 0.9; W.punch = 0.9; s.who ? app.pop(a, 'Smash!', 'them') : verdict(3, 'Boom!', 'Smash!'); } else if (s.style === 2) s.who ? app.pop(a, 'Moonball!', 'them') : verdict(2, 'Way up high', 'Moonball!'); else if (!s.who && s.rally > 1) s.q > 0.75 ? verdict(3, 'Right in the middle') : verdict(s.q > 0.4 ? 2 : 1, s.q > 0.4 ? 'Good hit' : 'Just got it');
    if (s.who === 1) this.anim(1, s.tx > s.fx ? 1 : -1, s.style); if (s.rally > 3) this.$.combo.textContent = `${s.rally} shot rally`; W.hype = Math.min(1, 0.25 + s.rally * 0.05);
  }
  pos(u, o = V()) { const s = this.shot, z0 = s.who ? -Z : Z; const x = s.fx + (s.tx - s.fx) * u, z = z0 * (1 - 2 * u); let y; if (u < FB) { const k = u / FB; y = 1.05 + (0.2 - 1.05) * k + 4 * APEX[s.style] * k * (1 - k); } else { const k = (u - FB) / (1 - FB); y = k < 1.6 ? 0.2 + 0.85 * k + 4 * 0.42 * k * (1 - k) : 0.2; } return o.set(x, Math.max(0.2, y), z); }
  anim(i, side, style) { this.sw[i] = { t: 0, side, style }; }
  animPose(s) { const p = ready(this.t), k = s.t / 0.42, o = s.side > 0 ? 0 : 6, e = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7, a = s.style === 1 ? [170, 40] : s.style === 2 ? [20, 165] : [100, -40], q = Math.min(1, Math.max(0, (k - 0.12) / 0.4)), an = a[0] + (a[1] - a[0]) * q; if (k < 0.85) { setArm(p, o, an, an); p[o + 2] = p[o + 5] = 0.3 + Math.sin(q * Math.PI) * 1.1; p[26] = s.side * (0.5 - q) * 0.9; p[24] = s.side * e * 0.18; } return p; }
  swing({ vx, vy, side, t }) {
    const { app } = this; if (this.phase !== 'serve' && this.phase !== 'rally') return; const l = Math.hypot(vx, vy) || 1, ux = vx / l, uy = vy / l; app.audio.fx('whoosh'); const style = uy > 0.72 ? 2 : uy < -0.72 ? 1 : 0; if (app.input !== 'camera') this.anim(0, side, style);
    const now = performance.now(); if (this.phase === 'serve') { if (this.server === 0) { this.send(ux * 0.7, style === 1 ? 0 : style, 0.6, now, true); } return; }
    const s = this.shot; if (!s || s.who === 0 || this.tried) return; const err = (t - s.at - s.T) / 1000; if (err < -WIN) { if (err > -0.62) verdict(0, 'Wait for the green ring', 'Too soon!'); return; } if (err > WIN) return; this.send(Math.abs(uy) > 0.95 ? (Math.random() - 0.5) : ux, style, 1 - Math.abs(err) / WIN, now, false);
  }
  send(x, style, q, now, serve) { const r = (this.shot?.rally || 0) + 1, fx = this.shot && !serve ? this.shot.tx : 0; this.tried = true; this.link.send({ t: 'ev', e: { k: 'hit', x: x * this.flip, style, q, at: Math.round(this.link.now()) } }); if (!this.link.local) { this.fly({ who: 0, at: now, T: shotTime(style, q, serve ? 1 : r, serve), fx, tx: x * 3, style, q, rally: serve ? 1 : r }); this.shot.pred = true; } }
  update(dt) {
    const { app, W } = this, now = performance.now(); this.t += dt; const beat = this.t * 2.03, s = this.shot, b = this.ball, k = (r) => 1 - Math.exp(-dt * r);
    // feet are automatic: you only swing
    for (const i of [0, 1]) { let gx = 0; if (s && s.who !== i && this.phase === 'rally') { const sd = Math.abs(s.tx) < 0.5 ? 1 : Math.sign(s.tx); gx = s.tx - sd * 0.6; } if (this.phase === 'serve' && this.server === i) gx = -0.5; const o = this.x[i]; this.x[i] += (gx - o) * k(4.4); this.av[i].root.position.x = this.x[i]; const v = (this.x[i] - o) / Math.max(dt, 1e-3); this.av[i].root.rotation.z = -v * 0.035; this.av[i].groove = 0.6 + Math.min(1.6, Math.abs(v) * 0.5); }
    const cam = app.input === 'camera'; let p = cam ? (app.tracker.ok ? app.tracker.pose : ready(this.t)) : ready(this.t);
    this.sw.forEach((w, i) => { if (w && (w.t += dt) > 0.42) this.sw[i] = null; }); if (this.sw[0]) p = this.animPose(this.sw[0]); if (this.cheer && (this.cheer.t -= dt) > 0) { const c = restPose(); setArm(c, 0, 150 + 20 * Math.sin(this.t * 12), 160); setArm(c, 6, 150 - 20 * Math.sin(this.t * 12), 160); if (this.cheer.w === 0 && !cam) p = c; if (this.cheer.w === 1) this.av[1].setPose(c); } else this.av[1].setPose(this.sw[1] ? this.animPose(this.sw[1]) : ready(this.t + 1));
    if (cam) { p = Float32Array.from(p); p[30] = 0; } this.av[0].setPose(p); // your rival only ever sees ready, swing and cheer: no body data is sent
    this.av.forEach((a) => { a.look3 = s ? Math.max(-1, Math.min(1, b.position.x - a.root.position.x)) * (a === this.av[0] ? -0.6 : 0.6) : 0; a.update(dt, beat); });
    this.mark.visible = false;
    if (this.phase === 'serve') { const a = this.av[this.server], z = this.server ? -Z + 0.35 : Z - 0.4; b.position.lerp(V(a.root.position.x + (this.server ? -0.5 : 0.5), 1.45 + Math.abs(Math.sin(this.t * 4)) * 0.5, z), k(12)); }
    else if (s) {
      const u = (now - s.at) / s.T; this.pos(u, b.position); if (!s.bounced && u > FB) { s.bounced = true; app.audio.fx('bounce'); W.wave(b.position.x, b.position.z); W.sparks.emit({ at: b.position, n: 10, colors: ['#fff', '#ffe28a'], size: 0.16, speed: 2, life: 0.5, up: 1 }); }
      if (s.who === 1 && this.phase === 'rally') { const left = (s.T - (now - s.at)) / 1000; this.mark.visible = left > -0.2; this.mark.position.set(s.tx, 0.06, Z - 0.1); this.mark.scale.setScalar(1 + Math.max(0, left) * 2.4); this.mark.material.color.set(Math.abs(left) < 0.16 ? '#b7f03a' : '#fff1d6'); if (left < -WIN - 0.05 && !this.tried) { this.tried = true; this.link.send({ t: 'ev', e: { k: 'miss' } });  } }
      this.trail.w = s.style === 1 ? 0.3 : 0.17; this.trail.mat.uniforms.c.value.set(s.style === 1 ? '#ff6a2e' : s.style === 2 ? '#7fd8ff' : '#eaff5a'); if (s.style === 1 && u < 1) W.sparks.emit({ at: b.position, n: 2, colors: ['#ff6a2e', '#ffd23f'], size: 0.4, speed: 0.8, life: 0.4 });
    }
    b.rotation.x += dt * 9; b.rotation.y += dt * 5; const sq = s && s.bounced && this.phase === 'rally' ? Math.max(0, 1 - Math.abs((now - s.at) / s.T - FB) * 22) : 0; b.scale.set(1 + sq * 0.4, 1 - sq * 0.45, 1 + sq * 0.4); this.trail.update(b.position, this.phase === 'rally' ? 1 : 0, W.cam, dt);
    W.tall ? W.aim([this.x[0] * 0.62, 8, 15.6], [this.x[0] * 0.5 + b.position.x * 0.1, 0.9, 1.6], 3.4, 50) : W.aim([this.x[0] * 0.5, 4.9, 12.4], [this.x[0] * 0.3 + b.position.x * 0.12, 0.75, 0], 3, 44); W.update(dt, beat, app.audio.kickNow() * 0.6, app.audio.levels());
    const tip = cam && !app.tracker.ok ? 'Step back into view so your avatar can copy you' : !cam && this.score[0] + this.score[1] === 0 ? isPhone ? 'Swipe to swing: sideways to aim, up to lob, down to smash' : 'Arrow keys or a swipe: sideways to aim, up to lob, down to smash' : cam && this.score[0] + this.score[1] === 0 ? 'Swing either arm when the ring turns green' : ''; if (this.$.tip.textContent !== tip) this.$.tip.textContent = tip;
  }
  finish(win) { this.over = true; this.phase = 'end'; const w = win === this.app.seat ? 0 : 1; this.av[w].setFace('happy', 99); this.av[w].hop(4); this.av[1 - w].setFace('oops', 99); this.av[1 - w].tumble(9, true); this.cheer = { w, t: 99 }; }
  dispose() { removeEventListener('keydown', this.onKey); removeEventListener('pointerdown', this.dn); removeEventListener('pointerup', this.upp); this.app.tracker.onSwing = null; this.W.scene.remove(this.g); this.av.forEach((a) => a.dispose()); this.app.audio.stop(); this.app.hud.innerHTML = ''; clearTimeout(this.sayT); }
}
