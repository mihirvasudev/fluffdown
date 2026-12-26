import * as THREE from 'three';
import './tennis.css';
import { Avatar, mesh, grp, ball, tor, PAPER } from './avatar.js';
import { outline } from './ink.js';
import { buzz, isPhone } from './phone.js';
import { Ribbon } from './fx.js';
import { pointSplash, pointNote, edge } from './drama.js';
import { TennisFX, INKS, eyes } from './tennisfx.js';
import { Show, deal, fetchGags, here } from './gags.js';
import { lookOf } from './rivals.js';
import { RIVALS, rivalOf } from '../shared/rivals.js';
import { restPose, setArm } from '../shared/pose.js';
import * as hic from './hic.js';
import { KINDS, ELEMENTS, DRIVE, TOPSPIN, SLICE, LOB, DROP, SMASH, WIN_POINTS, win, need, green, WOBBLE, Timing, REACH, TOSS, Z, cleanSwing, makeShot, path, toss, quality, gain, shotName, kmh, TIGHT, SURE, sure } from '../shared/tennis.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = (k) => k * k * (3 - 2 * k), YAW = [Math.PI, 0], SIZE = [0.92, 1.3], r3 = (v) => Math.round(v * 1000) / 1000;
const known = () => { try { return JSON.parse(localStorage.fd_swing) || []; } catch { return []; } }; // how late this player's swings usually reach us: [keys and touch, camera, 1]. Two numbers, kept on this device. Without the 1 the second one is from the time when a swing was timed by its start, and says nothing about the hit
function paddle(c1, c2) {
  const g = grp(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 40).rotateX(Math.PI / 2), c1, 0, 0.6), mesh(tor(0.33, 0.055, 44), c2, 0, 0.6), mesh(new THREE.CapsuleGeometry(0.05, 0.2, 6, 14), PAPER, 0, 0.16));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 28).rotateX(Math.PI / 2), c2, 0, 0.6, s * 0.045)); return outline(g);
}
const ready = (t) => { const p = restPose(); setArm(p, 0, 40, 100 + 6 * Math.sin(t * 3)); setArm(p, 6, 40, 100 - 6 * Math.sin(t * 3)); p[5] = p[11] = 0.8; p[31] = -0.16; return p; };
// ---- how each shot looks. arm: [upper, fore, upper z, fore z] pulled back and after the hit; twist, lean and height go with it, so you can read a shot before it is played ----
const STROKE = {
  [DRIVE]: { back: [92, 108, -0.7, -1], end: [-30, -62, 0.9, 0.9], y: [-0.25, -0.1, 0] }, [TOPSPIN]: { back: [28, 20, -0.7, -0.8], end: [150, 215, 0.7, 0.3], y: [-0.55, 0.15, 0.1] }, [SLICE]: { back: [142, 172, -0.5, -0.6], end: [20, -30, 0.9, 0.9], y: [-0.1, -0.4, -0.5] },
  [LOB]: { back: [14, 4, -0.4, -0.3], end: [172, 178, 0.3, 0], y: [-0.85, 0.2, 0.3] }, [DROP]: { back: [70, 128, 0.2, 0.4], end: [62, 40, 1, 1], y: [-0.3, -0.55, -0.6] }, [SMASH]: { back: [160, 205, -0.4, -0.9], end: [12, -28, 0.9, 0.9], y: [-0.7, 0.95, 0.1] },
};
/** For whoever did not move at all, and only once in a match. */
const HINT = { cam: 'Any swing counts, big or small', touch: 'Any swipe or tap counts', keys: 'Any arrow key counts' };
// ---- what is said after a point against a rival. Two by two, and the second one comes a few points later ----
const pairs = (l) => l.map((say, id) => ({ id, say })), WON = pairs([['% meant to do that.', '% meant to do that, too.'], ['% blames the wind.', 'There is no wind.'], ['% has a plan.', 'That was not the plan.'], ['% is only warming up.', '% is very warm now.'], ['Put that one in a museum!', 'The museum is full now.'], ['Even the net clapped.', 'The net wants your autograph.'], ['Nobody tell %’s mum.', 'Somebody told %’s mum.'], ['What a shot!', 'What a shot! Again!'], ['% would like that one again.', '% would like a different one.']]);
const LOST = pairs([['% can’t believe it either.', '% believes it now.'], ['% is writing a book about it.', 'Chapter two!'], ['% would like a statue, please.', 'The statue is nearly done.'], ['% asks if that was on TV.', 'It was not on TV.'], ['Quick, somebody tell %’s mum!', '%’s mum says well done.'], ['Nobody is more surprised than %.', '% is a little less surprised.']]);
/** A serve with less force than this waits a moment: it may only be the arm going back. */
const SOFT = 0.45;
/** So long after the top of the toss, in ms, a rival has swung past his own ball for sure. */
const MISS = 215;
/** k: -1 wound up, 0 contact, 1 done. aim: where the arm has to go so that the racket is on the ball. */
function stroke(kind, side, k, t, aim, serve) {
  const p = ready(t), S = STROKE[serve ? SMASH : kind], o = side > 0 ? 0 : 6, q = 6 - o, w = k < 0 ? 1 : 0, e = k < 0 ? 1 - soft(cl(-k * 1.6)) : soft(cl(k * 1.5)), [u, f, zu, zf] = k < 0 ? S.back : S.end; setArm(p, o, u, f); p[o + 2] = zu; p[o + 5] = zf;
  if (aim) { const c = w ? e * e : 1 - e; for (let i = 0; i < 6; i++) p[o + i] = mix(p[o + i], aim[i], c); } // the racket really goes to where the ball is
  p[26] = side * (k < 0 ? -0.65 * (1 - e) : 0.6 * e); p[24] = side * (k < 0 ? 0.12 : -0.14 * e); p[31] = k < 0 ? mix(S.y[0], S.y[1], e) : mix(S.y[1], S.y[2], e); p[25] = kind === SMASH || serve ? (k < 0 ? -0.2 : 0.25 * e) : 0;
  if (kind === SMASH || serve || kind === LOB) { if (k < 0.2) { setArm(p, q, 158, 172); p[q + 2] = 0.3; } } else { setArm(p, q, 62, 118); p[q + 5] = 0.4; } return p;
}
/** A rival stays on the floor when he serves: his head must not be in front of the ball. */
const low = (p, on) => { if (on) p[31] = Math.min(p[31], 0.25); return p; };
/** How far a finger or a wrist strayed from the straight line: -1..1, positive bulges to the right of a stroke going up. slack: the natural arc that does not count. */
export function curveOf(pts, slack) {
  if (pts.length < 3) return 0; const [a, b] = [pts[0], pts.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-3) return 0; let d = 0; for (const p of pts) { const h = (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / (L * L); if (Math.abs(h) > Math.abs(d)) d = h; } return cl(-Math.sign(d) * Math.max(0, Math.abs(d) - slack) * 4.5, -1, 1);
}
const arrow = (r) => `<svg viewBox="0 0 24 24" style="rotate:${r}deg"><path d="M12 2l9 11h-5.500v9h-7v-9H3z"/></svg>`, curl = '<svg viewBox="0 0 24 24"><path d="M20 3v9h-2.700A6.500 6.500 0 1 0 17 17l3.300 2.600A10.600 10.600 0 1 1 17 7.300L13 7z"/></svg>';

export class TennisGame {
  constructor(app, { rival, link }) {
    Object.assign(this, { app, link, rivalP: rival }); const W = this.W = app.world; W.setMode('tennis'); W.setPalette('court'); W.hype = 0.2; W.lines = 0; this.g = new THREE.Group(); W.scene.add(this.g); const who = this.who = rivalOf(rival); this.looks = [app.profile.look, lookOf(who, rival.look, app.profile.look)]; this.fit();
    this.av = this.looks.map((l) => new Avatar(l, { mode: 'real' })); this.av.forEach((a, i) => { a.root.position.set(0, 0, i ? -Z - 0.3 : Z + 0.3); a.yaw = a.root.rotation.y = YAW[i]; a.root.scale.setScalar(this.size[i]); a.root.rotation.order = 'ZXY'; a.groove = 0.7; this.g.add(a.root); a.arms.forEach((r, k) => r.hand.add(k ? paddle('#2466c9', '#fff1d6') : paddle('#f4402c', '#ffc91f'))); });
    this.mv = [0, 1].map((i) => ({ x: 0, z: i ? -Z - 0.3 : Z + 0.3, vx: 0, vz: 0, a: null, dive: 0, step: 0, blow: 0 }));
    this.ball = new THREE.Group(); this.spin = grp(mesh(ball(0.2, 28, 20), '#ffe14a')); const seam = mesh(tor(0.198, 0.014, 40), PAPER); seam.rotation.x = 0.7; seam.userData.noInk = true; this.spin.add(seam); outline(this.spin, 0.03); this.ball.add(this.spin); this.g.add(this.ball); this.ball.position.set(0, 1.3, 0);
    this.show = new Show({ av: this.av[1], who, W, audio: app.audio, me: this.av[0], ball: this.ball }); for (const k of app.worn?.[who] || []) this.show.rival.wear(k); // what stuck to him in the last match. For everybody who is no rival the Show does nothing at all
    this.ghosts = [0, 1].map(() => { const m = outline(mesh(ball(0.2, 20, 14), '#ffe14a'), 0.03); m.visible = false; this.g.add(m); return m; });
    // the hoop hangs in the air exactly where the ball will be; the outer ring closes on it and it turns green
    this.hoop = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { r: { value: 2 }, on: { value: 0 }, c: { value: new THREE.Color('#fff1d6') }, a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=(uv-.5)*6.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float r,on,a;uniform vec3 c;varying vec2 v;void main(){float d=length(v),t=abs(d-.46),o=abs(d-r),w=.05+on*.03;vec3 k=vec3(.012,.007,.016);float al=0.;vec3 q=c;if(o<.1){q=o<.055?c:k;al=1.;}if(t<w+.045){q=t<w?c:k;al=1.;}if(al<.5&&d<.46&&on>.5){q=c;al=.12;}if(al<.1)discard;gl_FragColor=vec4(q,al*a);}' })); this.hoop.renderOrder = 7; this.hoop.visible = false; this.g.add(this.hoop);
    this.trail = new Ribbon('#eaff5a', 0.2, 30); this.wake = new Ribbon('#ff4a1f', 0.5, 34); this.g.add(this.wake.mesh, this.trail.mesh); this.fx = new TennisFX(W, this.g); this.score = [0, 0]; this.sw = [null, null]; this.pw = [0, 0]; this.off = V(); this.vel = V(0, 0, -1); this.last = V(); this.log = []; this.t = this.turn = 0; this.grown = 1; this.told = new Set(); this.phase = 'wait'; this.tmp = V(); this.raw = {};
    const S = ([['2', 0], ['1', 90], ['3', 180]].map(([e, r]) => `<i style="--c:${INKS[e][2]}">${arrow(r)}</i>`)).join('') + `<i style="--c:${INKS[4][2]}">${curl}</i>`;
    app.hud.innerHTML = `<div class="tg${who ? ' riv' : ''}"><div class="top">${app.plate(0, app.profile)}<div class="mid"><div class="sect">First to ${WIN_POINTS}</div></div>${app.plate(1, rival)}</div><div class="rally"><b></b><span>shot rally</span></div><div class="shot them"></div><div class="shot me"></div><div class="bigmsg"></div><div class="tip low"></div><b class="now">Swing!</b><div class="meter"><div class="force"></div><div class="juice"><i></i><b>Power</b></div><div class="how">${S}</div></div><div class="cine"></div></div>`;
    const q = (s) => app.hud.querySelector(s); this.$ = { tg: q('.tg'), rally: q('.rally'), bigmsg: q('.bigmsg'), tip: q('.tip'), meter: q('.meter'), force: q('.force'), juice: q('.juice i'), label: q('.juice b'), me: q('.shot.me'), them: q('.shot.them'), cine: q('.cine'), now: q('.now') }; this.sc = [...app.hud.querySelectorAll('.plate b')]; this.sc.forEach((b) => { b.textContent = '0'; }); this.sc[1].parentElement.insertAdjacentHTML('beforeend', '<u class="mini"><i></i></u>'); this.$.mini = q('.mini i'); this.meter();
    { const [a, b, hit] = known(); this.time = [new Timing(false, a), new Timing(true, hit ? b : null)]; this.cam = app.tracker.state === 'on'; this.hold = null; this.top = 16; }
    this.controls(); this.flip = app.seat ? -1 : 1; this.view(true); link.send({ t: 'ready' });
  }
  /** How big they are. A rival is as big as the picture allows: his scenes have to be seen on a small phone too. */
  fit() { this.size = [SIZE[0], !this.who ? SIZE[1] : !this.W.tall ? 2.05 : innerHeight < 620 ? 1.7 : 1.8]; }
  // ---------- three ways to swing: keys, a finger, a body ----------
  controls() {
    const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ' ': [0, 0], Enter: [0, 0], a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1], A: [-1, 0], D: [1, 0], W: [0, 1], S: [0, -1] }; this.held = {}; const K = this.keys = { t0: 0, live: false, roll: 0, up: {} };
    // hold for power, let go to swing. A quick tap counts from the moment you pressed.
    this.onKey = (e) => { const d = DIR[e.key]; if (!d || e.ctrlKey || e.metaKey || e.altKey || (e.target.closest?.('input,select,button,.modal') && !e.key.startsWith('Arrow'))) return; this.way = 'keys'; e.preventDefault(); if (e.repeat || this.held[e.key]) return; if (!K.live) { K.live = true; K.t0 = performance.now(); K.roll = 0; K.up = {}; } if (d[0] && Object.keys(this.held).some((k) => DIR[k][0] === -d[0])) K.roll = d[0]; this.held[e.key] = true; };
    this.letGo = (now) => { let x = 0, y = 0; for (const k in this.held) if (DIR[k]) { x += DIR[k][0]; y += DIR[k][1]; } K.live = false; const ms = now - K.t0, f = cl(0.25 + ms / 800, 0.33, 1); if (K.roll) x = K.roll; x = cl(x, -1, 1); y = cl(y, -1, 1); this.swing({ x: x * (y ? 0.7 : 0.4 + 0.5 * f), y: y * (x ? 0.5 : 0.95), f, c: K.roll * 0.8 || (x && y < 0 ? x * 0.6 : 0), side: x < 0 ? -1 : 1 }, ms < 230 ? K.t0 : now); };
    this.onKeyUp = (e) => { const k = this.held[e.key] ? e.key : [e.key.toLowerCase(), e.key.toUpperCase()].find((q) => this.held[q]); if (!DIR[k] || !this.held[k]) return; if (K.live) this.letGo(performance.now()); delete this.held[k]; }; // the shift key may have come or gone in between
    this.onBlur = () => { this.held = {}; K.live = false; this.pt = null; };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKeyUp); addEventListener('blur', this.onBlur);
    this.dn = (e) => { if (e.target === this.app.world.r.domElement) this.way = 'touch', this.pt = { id: e.pointerId, p: [[e.clientX, -e.clientY, performance.now()]] }; };
    this.mvp = (e) => { const P = this.pt; if (!P || P.id !== e.pointerId) return; P.p.push([e.clientX, -e.clientY, performance.now()]); const n = P.p.at(-1), u = Math.min(innerWidth, innerHeight); while (P.p.length > 2 && n[2] - P.p[0][2] > 320) P.p.shift(); if (Math.hypot(n[0] - P.p[0][0], n[1] - P.p[0][1]) > u * 0.52) this.swipe(); }; // a long swipe swings by itself, no need to lift the finger
    this.upp = (e) => { if (this.pt?.id === e.pointerId) this.swipe(); }; addEventListener('pointerdown', this.dn); addEventListener('pointermove', this.mvp); addEventListener('pointerup', this.upp); addEventListener('pointercancel', this.upp);
    this.app.tracker.onSwing = (s) => this.body(s); this.app.tracker.onWind = (s) => this.wind(s);
  }
  /** late: the finger is still down, so only a real slide counts. */
  swipe(late) {
    const P = this.pt.p; const u = Math.min(innerWidth, innerHeight), now = performance.now(); let i = P.length - 1; while (i > 0 && P[i][2] - P[i - 1][2] < 90 && now - P[i - 1][2] < 320) i--; const l = P.slice(i), a = l[0], b = l.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), dt = Math.max(30, b[2] - a[2]) / 1000;
    if (late && L < 24) return; this.pt = null; if (L < 24) return this.swing({ x: 0, y: 0, f: 0.4, c: 0, side: 1 }, a[2]); // a tap is a simple, safe shot
    this.swing({ x: dx / L, y: dy / L, f: cl(0.2 + (L / u / dt - 0.7) / 4.5 * 0.6 + L / u * 0.45), c: L > u * 0.12 ? curveOf(l, 0.07) : 0, side: dx < 0 ? -1 : 1 }, a[2] + (b[2] - a[2]) * 0.45);
  }
  /**
   * From the camera: how fast the hand went is the force (measured against this player's own best), and the path it drew in the last moments is the curve. Any stance will do: only the way the hand went counts,
   * and what went towards the camera (vz, when it is known) is a swing straight ahead, not a lob or a smash. Forehand or backhand follows the ball.
   */
  body(s) {
    // two pictures at almost the same moment give speeds like 1738: such a number says nothing about force, and the player's own best must not learn from it
    const now = performance.now(), n = (v) => (Number.isFinite(v) ? cl(v, -1e4, 1e4) : 0), odd = !(s.v >= 0 && s.v < 45); s = { ...s, vx: n(s.vx), vy: n(s.vy), v: odd ? 11 : s.v, t: Number.isFinite(s.t) ? cl(s.t, now - 700, now) : now, from: Number.isFinite(s.from) ? cl(s.from, now - 900, now) : null, ...(odd && !Number.isFinite(s.f) && { f: 0.65 }) }; this.gust = null; this.way = 'cam';
    const l = Math.hypot(s.vx, s.vy, n(s.vz)) || 1, hand = s.v < 5.2, pts = this.log.filter((q) => q.t > (s.from ?? s.t) - 180).map((q) => (hand ? q.h : s.side < 0 ? q.l : q.r)).filter(Boolean), f = Number.isFinite(s.f) ? cl(s.f) : hand ? cl(0.25 + (s.v - 1) / 2.4) : cl(0.3 + 0.7 * (s.v - 5.2) / (this.top - 5.2)); if (!hand && !odd) this.top += (Math.max(7.5, s.v * 1.1) - this.top) * (s.v > this.top ? 0.35 : 0.12);
    const sw = { x: s.vx / l, y: s.vy / l, f, c: Number.isFinite(s.c) ? cl(s.c, -1, 1) : curveOf(pts, 0.27), side: s.side, more: s.more, raise: !!s.raise, from: s.from };
    if (s.raise && this.phase === 'rally') { this.wind(s); if (this.gust) this.gust.sw = sw; return; } // only a hand on its way up: if nothing better follows, it was the swing all the same (see due)
    this.swing(sw, s.t, true);
  }
  /** The first quick picture of a swing, before anybody knows where it goes: wind up and whoosh at once. If the hand then leaves the picture and nothing more comes, it still was a swing (see due). */
  wind(s) {
    const now = performance.now(); if (this.phase !== 'serve' && this.phase !== 'rally') return; this.gust = { t: Number.isFinite(s?.t) ? cl(s.t, now - 700, now) : now, from: Number.isFinite(s?.from) ? cl(s.from, now - 900, now) : null, at: now }; if (now - (this.swished || 0) > 400) { this.swished = now; this.app.audio.fx('whoosh'); }
    if (this.phase === 'rally' && this.shot?.who && !this.tried && !this.hold && !this.sw[0] && now > this.shot.n0 && this.shot.end - now < 700) this.sw[0] = { kind: DRIVE, side: this.reach(0), t0: now, hit: now + 260, wind: 200 };
  }
  /** Every swing is seen and heard on this very picture. Then: near the ball it is a hit, too early it waits for the ball, too late it scoops it up. A second swing may always do better than the first. */
  swing(sw, t, cam = false) {
    const { app } = this; if (this.phase !== 'serve' && this.phase !== 'rally') return this.hurry(cam); this.swung = true; if (this.shot?.who) this.shot.stir = true; const now = performance.now(), T = this.time[cam ? 1 : 0]; this.cam = cam; if (now - (this.swished || 0) > 160) { this.swished = now; app.audio.fx('whoosh'); }
    if (Math.abs(sw.x) < 0.15) sw.x = (Math.random() - 0.5) * 0.9; const e = cleanSwing({ x: r3(sw.x), y: r3(sw.y), f: r3(sw.f), c: r3(sw.c), w: cam }), air = () => { if (!this.sw[0] && !this.cine && app.tracker.see !== 'body') this.sw[0] = { kind: DRIVE, side: this.reach(0), hit: now, soft: true }; };
    if (this.phase === 'serve') {
      const h = this.hold; if (this.server || (this.served && !h)) return air(); const up = this.serveAt + this.lead; if (now < up - 900) return air();
      if (h && !(e.f > h.e.f)) return; /* a weak one never takes the place of a strong one */ if (sw.raise && !this.raised) { this.raised = true; return air(); } /* the hand goes up to be ready: the ball can wait. If it does the same again, that is how this player serves */ this.served = true;
      if (now < up - 60) { this.hold = { serve: true, e, o: -260, d: T.d, cam, at: up + TOSS.top }; return; } // the ball is not even up yet: it is hit as soon as it is
      const raw = toss(t - this.serveAt, this.lead).err; if (cam && !h && e.f < SOFT) { this.hold = { serve: true, soft: now, e, o: toss(t - T.d - this.serveAt, this.lead).err, d: T.d, cam, t, at: now + 120 }; this.sw[0] = { kind: SMASH, serve: true, side: this.reach(0), t0: now, hit: now + 120, wind: 120 }; return; } /* so weak that the real swing may be right behind it */ this.hold = null; this.serveNow(e, toss(t - T.d - this.serveAt, this.lead).err, t, T.d, cam); if (Math.abs(raw) < 400) T.learn(raw); return;
    }
    const s = this.shot; if (!s || !s.who || this.tried) { T.more(t, now); return air(); } const j = T.judge(t, s.end, now, s.n0, e.f, cam ? sw.from ?? null : null, green(s, cam) * 1000), h = this.hold; if (!j) return air(); if (h && Math.abs(h.o) <= Math.abs(j.o)) { if (sw.more) h.e = e; return; } /* the arm went back first and this is the real swing: it says where the ball goes, and the better moment of the two counts */
    this.hold = { ...j, e, cam, T, at: now + j.wait }; if (j.wait <= 0) return this.strike(now); this.sw[0] = { kind: DRIVE, side: this.reach(0), t0: now, hit: now + j.wait, wind: Math.max(120, Math.min(j.wait, 260)) }; if (!h) app.audio.fx('tap');
  }
  /** After the match a tap brings the card, but only when his last scene is over: a child that taps all the time must not lose the end. */
  hurry(cam) { if (this.over && !cam && performance.now() > this.ended + 3200) this.skip?.(); }
  serveNow(e, o, t, d, cam) { this.hit(e, Math.max(0.2, quality(o, TOSS.win)), t, null, { o, d, cam }); }
  /** A swing that waits for the ball, a key that is still held or a finger that is still sliding when the ball is here: they all count. */
  due(now) { const s = this.shot, tr = this.app.tracker; if (s?.who && Math.abs(now - s.end) < 700 && (this.gust || tr.act?.[0] > 1.1 || tr.act?.[1] > 1.1 || (tr.motion?.on && tr.motion.amount > 0.05))) s.stir = true; if (this.hold && now >= this.hold.at && !(this.gust?.at > this.hold.soft && now < this.hold.soft + 250)) return this.strike(now); if (this.gust && now - this.gust.at > 330) { const g = this.gust; this.gust = null; /* in a rally only: a serve can wait for the real swing, and an arm that was only going back must not take it away */ if (!this.hold && this.phase === 'rally') this.swing(g.sw || { x: 0, y: 0, f: 0.35, c: 0, side: 1, from: g.from }, g.t, true); } if (this.phase !== 'rally' || !s?.who || this.tried || this.hold || now < s.end + 170) return; if (this.keys.live && this.keys.t0 > s.n0 - 600) this.letGo(now); else if (this.pt) this.swipe(true); }
  /** The racket meets the ball now, with the best swing there is. */
  strike(now) {
    const h = this.hold, s = this.shot; this.hold = null; if (h.serve) return this.serveNow(h.e, h.o, h.soft ? h.t : h.at, h.d, h.cam); const t = h.wait > 0 ? Math.min(now, s.end + h.d + Math.abs(h.o)) : h.t /* waiting for a better one must not make this one worse */, q = quality(h.o, win(h.cam)); this.tried = true; this.err = h.o; h.T.learn(h.raw);
    if (h.o > win(h.cam) * 620 && !this.W.calm) { const v = this.mv[0]; v.a = null; v.dive = 1e-3; v.dv = 2; v.ds = this.reach(0); } // late: a flying scoop
    if (q < need(s)) { this.send(h.e, t, h); this.sw[0] = { kind: DRIVE, side: this.reach(0), hit: now }; return; } this.hit(h.e, q, t, s, h);
  }
  send(e, t, h) { this.link.send({ t: 'ev', e: { k: 'hit', x: e.x * this.flip, y: e.y, f: e.f, c: e.c * this.flip, w: h.cam ? 1 : 0, d: h.d, o: Math.round(h.o), at: Math.round(this.link.now() - (performance.now() - t)) } }); }
  /** My own hit shows at once. The referee works out the same shot from the same swing a moment later. */
  hit(e, q, t, prev, h) {
    this.send(e, t, h); if (this.link.local) return; const fl = { ...e, x: e.x * this.flip, c: e.c * this.flip }, rally = prev ? prev.rally + 1 : 1, s = { by: this.app.seat, at: 0, rally, ...makeShot(fl, { prev: prev && this.raw, q, o: h.o, power: this.pw[0], rally }) }; this.pw[0] = s.el && s.lv < 2 ? 0 : cl(this.pw[0] + gain(s)); this.fly(s, t, true);
  }
  // ---------- what the referee says ----------
  msg(m) {
    hic.hear(this, 'tennis', m);
    const { app, W } = this;
    if (m.t === 'start') { this.t0 = performance.now() + m.at - this.link.now(); app.audio.play('court', this.t0 - 1900, 'court'); app.closeVersus(1700); if (this.who) this.enter(); }
    if (m.t !== 'ev') return; const me = (w) => (w === app.seat ? 0 : 1), when = (at) => performance.now() + at - this.link.now();
    if (m.k === 'serve') this.serve(me(m.who), when(m.at), m.lead ?? TOSS.lead, m.mood);
    if (m.k === 'shot') { this.pw = [m.pw[app.seat], m.pw[1 - app.seat]]; this.fly(m, when(m.at), false); }
    if (m.k === 'point') this.point(me(m.who), m);
    if (m.k === 'gag' && this.who && me(m.who)) this.gag(m.yes, when(m.at));
  }
  // ---------- against a rival ----------
  /** The card with the two of you goes earlier, and he comes on, or in short when there is no time for that. */
  enter() {
    this.app.here = here; setTimeout(() => { if (!this.gone && !this.link.local) fetchGags(this.app.nextOne?.() || this.who); }, 5000); // the files of the next one come while the line is good
    this.show.loaded.then(() => {
      if (this.gone || this.phase !== 'wait') return; const left = this.t0 - performance.now(), long = left > 2600, g = left > 800 && this.show.play(long ? 'enter' : 'again', { hit: this.t0 }); if (!g) return; this.coming = true; const ms = Math.max(300, left - g.len * 1000 - 80);
      this.app.closeVersus(ms); if (long) this.soon(ms + 300, () => this.say(`First to ${WIN_POINTS}!`, 'small', 1900));
    });
  }
  /** A scene of his, set off by the ball that is on its way. The referee says so in good time. If the word is late it begins with the accident, and when the ball is long gone it is left out. */
  gag(pile, hit) { const s = this.shot; if (performance.now() > hit + 900 || !s || s.who) return; this.joke = { hit }; this.chase(1, s); if (!this.show.play(pile, { hit, x: this.mv[1].a.x })) this.joke = null; }
  /** Later, if by then nothing else has begun. */
  soon(ms, f) { const n = this.turn; setTimeout(() => { if (!this.gone && this.turn === n) f(); }, ms); }
  /** Once in every picture: after four seconds of standing he has something to do. And his step and the score change how he waits. */
  him(dt, now) {
    const { show } = this, R = show.rival; if (show.next?.hit < now - 900) show.stop(); // the page was asleep, and that ball is long gone
    if (this.coming) { const here = show.busy || !show.next; this.av[1].root.visible = here; this.coming = !here; } // the card opens a moment before he comes, and he is not standing there yet
    if (this.phase === 'serve' && !this.server && !this.served && !this.bored && now > this.serveAt + this.lead + 3500 && !this.hic?.busy) { this.bored = true; if ((this.waits = (this.waits || 0) + 1) < 3) show.play('wait'); /* he has only this one, so twice in a match is enough */ } R.vain += (cl((this.score[1] - this.score[0]) / 3) - R.vain) * (1 - Math.exp(-dt * 3));
  }
  serve(who, at, lead, mood) {
    const { app, W } = this; this.show.stop(0.25); this.turn++; this.fit(); Object.assign(this, { phase: 'serve', server: who, shot: null, serveAt: at, lead, served: false, raised: false, tried: false, hold: null, gust: null, wasUp: false, wild: false, swung: false, bored: false, joke: null, bonk: null }); { const b = this.ball.position, v = this.mv[who]; if (Math.abs(b.z) > 9 || Math.abs(b.x) > 7 || !this.ball.visible) { who && this.who ? this.juggle(-1, b) : b.set(v.x + 0.34, 1.25 * this.size[who], v.z + (who ? 0.45 : -0.45)); this.last.copy(b); } } // the old ball rolled away out of sight: a new one comes out of the pocket
    this.cutBack(); this.$.rally.classList.remove('on'); W.lines = 0; W.hype = mood ? 0.6 : 0.25; this.fx.stop(); this.fx.setMood(mood ? 'last' : null, mood ? 'last' : null); this.mv.forEach((v, i) => { v.blow = v.dive = v.shove = 0; this.run(i, i === who ? -0.5 : 0, Z + 0.3, 700); }); this.sc.forEach((b, i) => b.parentElement.classList.toggle('ahead', this.score[i] > this.score[1 - i]));
    if (lead > 1200) this.melodrama(mood, lead); else if (!this.who || !who) this.say(who ? 'Get ready!' : 'Your serve!', '', who ? 1300 : 850); if (!mood && !this.greeted) app.audio.say('tennis', true); this.greeted = true;
  }
  /** Match point and deuce stop the world for two seconds. The toss only starts when it is over. */
  melodrama(mood, lead) {
    const { app, W } = this, deuce = mood === 'deuce', mine = this.score[0] >= WIN_POINTS - 1, c = this.$.cine; c.innerHTML = `<div class="duel"><p></p><p></p></div><h3>${deuce ? 'Last ball!' : 'Match point!'}</h3><small>${deuce ? 'Next point wins it all' : mine ? 'One more and you win' : 'Stop them now!'}</small>`; c.className = 'cine on match'; c.querySelectorAll('.duel p').forEach((p, i) => p.append(eyes(this.looks[i], deuce ? 1 : i === (mine ? 0 : 1) ? 1 : 0)));
    app.audio.fx('roll'); app.audio.fx('gasp'); app.audio.say('matchpt', true); W.punch = 1; clearTimeout(this.meloT); this.meloT = setTimeout(() => { c.className = 'cine out'; }, lead - 500); }
  point(w, m) {
    const { app, W } = this, s = this.shot, lost = 1 - w, el = s?.el || m.el, last = Math.max(...m.scores) >= WIN_POINTS; this.phase = 'point'; this.hold = null; if (s) s.missed = true; this.score = [m.scores[app.seat], m.scores[1 - app.seat]]; this.score.forEach((v, i) => { this.sc[i].textContent = v; }); if (m.pw) this.pw = [m.pw[app.seat], m.pw[1 - app.seat]]; this.meter(); this.$.rally.classList.remove('on'); W.lines = 0; this.cutBack(); this.turn++;
    const a = this.av[w], swept = !!el && m.who === s?.by; this.sc[w].parentElement.classList.add('bumped'); setTimeout(() => this.sc[w].parentElement.classList.remove('bumped'), 700); if (this.who) return this.fun(w, m, swept, last); a.hop(4); a.setFace('happy', 2.6); this.cheer = { w, t: 2.6 }; this.down(lost, swept);
    // what they did, never what you did wrong; if nothing moved near the ball, one hint for the way you play
    const any = s?.stir ? 'So close!' : (!this.swung && this.once(HINT[this.playing()])) || 'Next one is yours!', name = el ? shotName(s?.el ? s : { el, lv: 1 }) : '', lower = name.toLowerCase().replace(/[?!]+$/, ''), bang = (t) => (/[?!]$/.test(t) ? t : `${t}!`);
    const why = last ? (w ? 'What a match!' : 'That’s the match!') : w ? (m.rally > 9 && !el ? `${m.rally} shots! What a rally!` : m.blown ? (el ? `A ${lower} on top of it all!` : 'What a shot from them!') : el ? `${bang(name)} ${any.split(',')[0]}` : any) : m.blown ? (el ? 'Blown right off the court!' : 'What a winner!') : el ? bang(name) : m.rally > 9 ? `${m.rally} shot rally!` : 'They couldn’t reach it!';
    const show = () => { if (this.gone) return; const d = pointSplash(!w, this.score[0], this.score[1], why); if (w && d?.children?.[1]) { d.children[1].textContent = 'Their point'; d.children[1].className = 'theirs'; } if (w) { app.audio.fx('grade', 0); app.audio.fx('aww'); app.audio.say('lost', true); if (app.tracker.see !== 'body') buzz(120); } else { app.audio.fx('point'); app.audio.say('point', true); W.flash(); W.punch = 1.6; W.cannon(-5, 3); W.cannon(5, 3); } W.burst(a.headWorld(), 1.6); };
    el ? (this.ptT = setTimeout(show, 900)) : show(); W.hype = 1; app.audio.fx('cheer', w ? 0.3 : 0.9);
  }
  /** Beaten by a super: swept off your feet and across the court. Otherwise a despairing dive. */
  down(i, swept) {
    const { app, W } = this, b = this.av[i]; b.setFace('oops', 2.4); if (!swept) return b.tumble(1.7, true);
    this.mv[i].blow = 1; this.mv[i].a = null; b.tumble(2.3, true); W.burst(b.headWorld(), 2); app.audio.fx('bonk'); app.audio.fx('gasp'); W.shake = 1.6; W.punch = 1.2; for (let k = 0; k < 3; k++) W.sparks.emit({ at: b.headWorld(), n: 5, colors: ['#ffe14a', '#fff'], size: 0.5, speed: 3.5, up: 2, life: 1.6, shape: 1, gravity: 2, delay: 0.8 });
  }
  /**
   * A point against a rival. The score is there at once, for the eye and for the ear; then the stage is his. What there is to say comes a moment later, low in the picture, and never what anybody did wrong.
   * Yours: he is still busy with your ball, or he was simply beaten. His: a short scene of yours, and then a look at him.
   */
  fun(w, m, swept, last) {
    const { app, W, show } = this, me = this.av[0], b = this.av[1], v = this.mv[0], joke = !w && this.joke, words = last ? 'What a match!' : m.rally > 9 ? `${m.rally} shots! What a rally!` : (w && !this.swung && !this.hits && this.once(HINT[this.playing()])) || this.line(w);
    W.hype = 1; app.audio.fx('cheer', w ? 0.4 : 0.9); this.soon(joke ? 750 : 400, () => { pointNote(!w, ...this.score, words); if (!w) { W.punch = 1; W.cannon(-5, 3); W.cannon(5, 3); } });
    if (!w) { app.audio.fx('point'); app.audio.say('point', true); me.hop(4); me.setFace('happy', 2.6); this.cheer = { w, t: 2.6 }; if (!joke) this.down(1, swept); if (last) this.soon(joke ? 0 : 1200, () => show.play('lose')); return; }
    this.slip = performance.now(); me.setFace('oops', 0.7); this.run(0, v.x - Math.sign(v.x || 1) * 0.5, Math.abs(v.z) + (swept ? 1.4 : 0.3), 380); this.soon(450, () => { if (show.play(last ? 'win' : 'cheer')) return; b.hop(4); b.setFace('happy', 2.6); this.cheer = { w, t: 2.6 }; });
  }
  /** The next line for this match: the first ones of two pairs, and then the second ones. */
  line(w) { const l = (this.lines ||= [WON, LOST].map((L, i) => { const p = deal(`tennis.said${i}`, L).say, q = deal(`tennis.said${i}`, L).say; return [p[0], q[0], p[1], q[1]]; }))[w]; return (l.shift() || 'What a point!').replace('%', RIVALS[this.who].name); }
  /** Something worth knowing is said once in a match, and then never again. */
  once(t) { if (this.told.has(t)) return ''; this.told.add(t); return t; }
  /** One message, or my own swing, becomes a ball in the air. t: when it was struck. guess: not confirmed yet. */
  fly(m, t, guess) {
    const { app } = this, now = performance.now(), who = m.by === app.seat ? 0 : 1, f = this.flip, s = { ...m, who, fx: m.fx * f, tx: m.tx * f, rx: m.rx * f, cv: m.cv * f, u0: 0, over: 0, guess }, old = this.shot; this.raw = m; s.end = t + m.T; const start = t + m.rel;
    if (old?.guess && old.who === who && !guess) { // the referee agrees: keep flying, only the arrival time shifts
      if (old.kind === s.kind && old.el === s.el) { s.hitDone = old.hitDone; s.landed = old.landed; s.over = old.over; if (now < old.n0) { s.n0 = old.el ? start : old.n0; if (this.cine) this.cine.t1 = s.n0; if (this.sw[0]) this.sw[0].hit = s.n0; } else { s.u0 = this.prog(old, now); s.n0 = now; } s.a = old.a; this.shot = s; this.meter(); this.off.copy(this.ball.position).sub(this.at(s, now, this.tmp)); return this.chase(1, s); }
    }
    s.n0 = !who && !s.el ? now : Math.max(now + 90, Math.min(who && this.who && s.serve && !s.el ? now + 110 : start, s.end - 700)); /* a rival's racket is at the ball already when he serves: it leaves at once and arrives when it always does */ this.shot = s; this.phase = 'rally'; this.tried = false; this.hold = this.cheer = this.joke = null; if (this.bored && !who) { this.bored = false; this.show.stop(0.2); } this.off.copy(this.ball.position).sub(this.at(s, now, this.tmp)); this.last.copy(this.ball.position);
    this.sw[who] = { kind: s.kind, serve: s.serve, side: who && this.who && s.serve ? -1 : this.reach(who), t0: now, hit: s.el ? s.n0 : who ? s.n0 : now + 20, wind: Math.max(120, Math.min(s.n0 - now, 420)), there: !!who && !!this.who && !s.el }; if (s.el) this.super(s, now); else if (who && !this.show.busy) this.stamp('them', s);
  }
  /** Which arm: the one on the ball's side. */
  reach(i, x = this.ball.position.x) { const d = x - this.mv[i].x; return (d >= -0.05 ? 1 : -1) * (i ? -1 : 1); }
  /** Progress of a shot, 0 to 1 on arrival. It leaves the racket fast and air slows it a little. If nobody has hit it yet it hangs there for a breath; it never jumps. */
  prog(s, now) { if (now <= s.n0) return s.u0; const k = Math.min(1, (now - s.n0) / Math.max(1, s.end - s.n0)); return s.u0 + (1 - s.u0) * (k + 0.16 * k * (1 - k)) + s.over; }
  at(s, now, o) { const u = this.prog(s, now); path(s, u, this.pp ||= {}); return o.set(this.pp.x, this.pp.y, s.who ? -this.pp.z : this.pp.z); }
  /** The racket meets the ball: everything loud happens here. */
  impact(s) {
    const { app, W } = this, p = this.ball.position, mine = !s.who, a = this.av[s.who], hard = s.kind === SMASH || s.f > 0.75; s.hitDone = true; W.hype = cl(0.25 + s.rally * 0.055 + (s.el ? 0.5 : 0)); this.chase(1 - s.who, s); this.run(s.who, this.mv[s.who].x * 0.35, Z + 0.3, 1000, 240); if (mine && app.tracker.see !== 'body') buzz(s.el ? 60 : 20);
    W.burst(p, 0.45 + s.q * 0.4 + (hard ? 0.5 : 0)); this.trail.mat.uniforms.c.value.set(s.el ? INKS[s.el][1] : ['#eaff5a', '#ff9a3c', '#7dffd0', '#9fdcff', '#ffb3dc', '#ff5a36'][s.kind]);
    if (s.el) { const E = ELEMENTS[s.el].id; this.wake.mat.uniforms.c.value.set(INKS[s.el][2]); this.fx.release(p, s.el, s.lv); W.flash(); W.punch = 2; W.shake = W.calm ? 0 : 1.2 + s.lv * 0.3; app.audio.fx({ fire: 'fireball', wave: 'tidal', thunder: 'thunder', twist: 'windy', giant: 'launch', split: 'teleport' }[E]); app.audio.fx('hit', 1); this.fx.quake(this.mv[s.who].x, this.mv[s.who].z, s.lv); if (s.lv > 1) this.fx.mark(0, this.mv[s.who].x, this.mv[s.who].z, 1 + s.lv * 0.3); a.setFace(mine ? 'happy' : 'smile', 1); }
    else { this.fx.stop(); app.audio.fx('hit', s.kind === SMASH ? 1 : 0.2 + s.f * 0.55); if (s.kind === SMASH) { W.punch = 1; W.shake = W.calm ? 0 : 0.9; W.sparks.emit({ at: p, n: 1, colors: ['#fff'], size: 2.6, speed: 0, life: 0.35, shape: 4, gravity: 0, spread: 0 }); } }
    if (s.bk) this.shove(s); if (mine) { this.stamp('me', s); if ((this.hits = (this.hits || 0) + 1) > 1) this.$.tip.hidden = true; /* knows how by now */ } if (s.rally > 3) this.rallying(s.rally); this.meter(); W.lines = s.el ? 0.5 : s.kind === SMASH ? 0.35 : 0; this.linesT = 0.5; if (this.shot.who === 0) this.av[1].setFace(s.el ? 'wow' : 'smile', 1.2);
  }
  /** A super held off with whatever swing there was: it pushes you back across the court, heels in the clay, and the ball floats away. */
  shove(s) {
    const { app, W } = this, i = s.who, v = this.mv[i], a = this.av[i]; this.run(i, v.x, Math.abs(v.z) + 1.3, 420); v.shove = 0.5; a.setFace('wow', 1.1); app.audio.fx('parry'); app.audio.fx('quake'); W.punch = 1.4; W.shake = W.calm ? 0 : 1.3; W.sparks.emit({ at: this.ball.position, n: 16, colors: ['#fff', '#ffe14a', '#ff9a3c'], size: 0.5, speed: 7, life: 0.55, shape: [5, 1], gravity: 2, drag: 2 }); this.fx.mark(0, v.x, v.z, 1.3); if (!i) edge('gold');
  }
  /** The long rally gets its own story: the sun goes down, the crowd gets up. */
  rallying(n) { const { app, $ } = this, r = $.rally; r.firstElementChild.textContent = n; r.classList.add('on'); r.style.setProperty('--n', cl((n - 4) / 14)); r.classList.remove('bump'); void r.offsetWidth; r.classList.add('bump'); if (n === 8) { this.fx.setMood(this.fx.el || this.fx.rest || 'dusk', this.fx.rest || 'dusk'); app.audio.fx('cheer', 0.7); } const t = { 10: 'What a rally!', 13: 'Nobody breathe!', 24: 'Legends, both!' }[n], wild = n >= TIGHT.from && !this.wild; /* said once, even right after a super: from here on the ring shrinks */ if (wild) { this.wild = true; this.say(`Wild rally!${this.W.tall ? '\n' : ' '}Tiny ring!`, 'hot small wild', 1500); app.audio.fx('cheer', 1); app.audio.say('unreal'); this.W.cannon(-5.4, 0); this.W.cannon(5.4, 0); } else if (t && !this.shot.el) { this.say(t, 'hot small', 1100); app.audio.fx('cheer', 1); app.audio.say(n > 12 ? 'unreal' : 'whoa'); this.W.cannon(-5.4, 0); this.W.cannon(5.4, 0); } }
  /** Huge for a moment: what it was, how fast, and for your own hits how clean. */
  stamp(k, s) {
    // what happened, and only when it helps one small hint
    const e = this.$[k], n = shotName(s), late = this.err > 0, q = s.q, w = k === 'them' ? (s.so ? 'Your chance!' : '') : s.bk || s.sc ? 'Saved it!' : s.serve ? (q > 0.8 ? 'Perfect toss!' : '') : q > 0.72 ? 'Perfect!' : q > 0.4 ? 'Good timing' : this.once(late ? 'Try a bit sooner' : 'Let it come closer'); e.innerHTML = `<b>${n}${n.endsWith('!') ? '' : '!'}</b><span><i>${kmh(s).toLocaleString()}</i> km/h${w ? `<em>${w}</em>` : ''}</span>`; e.className = `shot ${k}`; e.style.setProperty('--c', s.el ? INKS[s.el][1] : ['#eaff5a', '#ffb04a', '#8dffd8', '#aee4ff', '#ffc4e4', '#ff7a4a'][s.kind]); void e.offsetWidth; e.classList.add('on'); if (s.el) e.classList.add('mega'); if (k === 'me' && q > 0.72) { edge('gold'); this.app.audio.fx('grade', 3); if (s.q > 0.85 && !s.serve) this.app.audio.say('perfect'); }
  }
  // ---------- super shots ----------
  /** The show before a super. Both sides see it, the ball waits in the air, and only when it is over does the flight begin. */
  super(s, now) {
    const { app, W } = this, name = shotName(s), c = this.$.cine; if (s.who && this.show.cur?.hit === undefined) this.show.stop(); /* a ball his flaw has just saved: the scene goes on in the close-up */ clearTimeout(this.meloT); this.fx.start(s.el, s.lv); this.cine = { s, t0: now, t1: s.n0, side: this.ball.position.x > this.mv[s.who].x ? -1 : 1 }; if (!s.who && !W.calm) W.key.position.z = -7; this.$.me.className = 'shot me'; this.$.them.className = 'shot them'; document.querySelectorAll('#pops .verdict').forEach((e) => e.remove());
    c.style.cssText = `--c0:${INKS[s.el][0]};--c1:${INKS[s.el][1]};--c2:${INKS[s.el][2]};--c3:${INKS[s.el][3]};--ms:${Math.round(s.n0 - now)}ms`; c.innerHTML = `${s.lv > 1 ? `<h4>Counter${s.lv > 2 ? ` x${s.lv}` : ''}!</h4>` : ''}<div class="eyes ${s.who ? 'them' : ''}"><i></i></div><h3>${`${name}${name.endsWith('!') ? '' : '!'}`.split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h3>`; c.className = 'cine out'; /* it appears in the same picture in which the camera jumps, see direct */ this.cine.on = `cine on ${s.lv > 2 ? 'mad' : ''}`; c.querySelector('.eyes').append(eyes(this.looks[s.who], s.el));
    W.lines = 1; W.hype = 1; this.av[s.who].setFace('smile', 9); this.av[1 - s.who].setFace('wow', 2); app.audio.fx('slowmo'); app.audio.fx('charge'); if (s.lv > 1) app.audio.say('counter', true); else app.audio.say({ 1: 'fire', 2: 'whoa', 3: 'unreal', 4: 'whoa', 5: 'nojoke', 6: 'nojoke' }[s.el], true); app.audio.fx('cheer', 0.6);
  }
  cutBack() { if (!this.cine) return; this.cine = null; this.W.still = 0; this.W.key.position.z = 7; // the lamp goes round to your face for the close-up
    const c = this.$.cine; c.className = 'cine out'; if (!this.W.calm) { this.view(true); } this.W.cam.fov = this.W.fov; }
  direct(now) {
    const { W } = this, { s, t0, t1, side } = this.cine, k = cl((now - t0) / (t1 - t0)); if (now >= t1) return this.cutBack(); if (this.cine.on) { this.$.cine.className = this.cine.on; W.still = 1; this.cine.on = ''; } if (k >= 0.52 && !this.cine.named) { this.cine.named = true; W.still = 2; this.$.cine.classList.add('named'); } const v = this.mv[s.who], h = this.size[s.who], big = s.who ? h / SIZE[1] : 1, d = (s.who ? 1 : -1) * big; if (Math.random() < 0.5) W.sparks.emit({ at: { x: v.x + (Math.random() - 0.5) * 2, y: 0.2, z: v.z + (Math.random() - 0.5) * 1.4 }, n: 1, colors: INKS[s.el].slice(0, 3), size: 0.36, speed: 0.3, up: 4.5, life: 0.7, shape: [0, 5], gravity: -3 });
    if (s.who && k >= 0.52 && this.show.busy) this.show.stop(); if (W.calm) return; const tall = W.tall ? 1.5 : 1; let P, L, fov; // first the face, then from the floor with the ball in front
    if (k < 0.52) { const q = k / 0.52; P = [v.x + side * (1.5 - q * 0.4) * big, 1.75 * h, v.z + d * (3.3 - q * 0.5) * tall]; L = [v.x, (W.tall ? 1.15 : 1.35) * h, v.z]; fov = 40; } else { const q = (k - 0.52) / 0.48; P = [v.x - side * (2 - q * 0.6) * big, 0.4, v.z + d * (4 - q * 0.7) * tall]; L = [v.x + side * 0.15, 1.45 * h, v.z + d * 0.4]; fov = 50 - q * 6; } W.aim(P, L, 9, fov); W.cut(); W.cam.fov = fov;
  }
  // ---------- legs ----------
  /** Send somebody to (x, z) within ms. */
  run(i, x, z, ms, wait = 0) { const v = this.mv[i], n = performance.now() + wait; v.a = { x0: null, z0: 0, x, z: i ? -z : z, t0: n, t1: n + ms, side: 0 }; }
  /** Run down a ball: arrive just in time, sliding if it is wide and diving if it is very wide. */
  chase(i, s) { const v = this.mv[i], dx = s.tx - v.x, sd = Math.abs(dx) < 0.35 ? 1 : Math.sign(dx), now = performance.now(), x = s.tx - sd * 0.62 * this.size[i], left = Math.max(300, s.end - now); this.run(i, x, s.tz + 0.32, left * 0.94, 60); v.a.side = sd; const far = Math.abs(x - v.x); v.a.dive = far > 2.5 ? 2 : far > 1.5 ? 1 : 0; v.a.end = s.end; }
  legs(i, dt, now) {
    const v = this.mv[i], a = v.a, av = this.av[i], R = av.root, ox = v.x, oz = v.z; let tilt = 0, y = 0;
    if (v.blow) { v.blow += dt; const k = Math.exp(-v.blow * 1.7), d = i ? -1 : 1; if (Math.abs(v.z) < 8.6) v.z += d * 8.5 * k * k * dt; y = Math.max(0, Math.sin(Math.min(1, v.blow / 0.6) * Math.PI)) * 1.1; if (v.blow > 3) v.blow = 0; }
    else if (a && now >= a.t0) { if (a.x0 === null) { a.x0 = v.x; a.z0 = v.z; } const k = cl((now - a.t0) / Math.max(1, a.t1 - a.t0)), e = k * k * (3 - 2 * k) * 0.45 + (1 - (1 - k) ** 2) * 0.55; v.x = mix(a.x0, a.x, e); v.z = mix(a.z0, a.z, e); if (a.dive && now > a.end - 330 && !(i && this.joke)) v.dive = Math.max(v.dive, 1e-3), v.dv = a.dive, v.ds = a.side; if (k >= 1) v.a = null; }
    if (v.dive) { v.dive += dt; const T = v.dive, D = v.dv > 1, up = D ? 0.95 : 0.7; if (T > up) v.dive = 0; else { const k = T < 0.26 ? soft(T / 0.26) : T < up - 0.3 ? 1 : soft((up - T) / 0.3); tilt = v.ds * k * (D ? 0.95 : 0.4); y = D ? Math.sin(cl(T / 0.42) * Math.PI) * 0.42 : 0; if (T - dt < 0.3 && T >= 0.3) { this.W.sparks.emit({ at: { x: v.x + v.ds * 0.6, y: 0.1, z: v.z }, n: D ? 14 : 8, colors: ['#fff', '#f6c64f'], size: 0.3, speed: 3, up: 1.6, life: 0.6 }); if (D) this.W.wave(v.x + v.ds * 0.7, v.z); } } }
    if (v.shove > 0) { v.shove -= dt; tilt -= 0.12; this.W.sparks.emit({ at: { x: v.x + (Math.random() - 0.5) * 0.6, y: 0.08, z: v.z }, n: 1, colors: ['#fff1d6', '#f6c64f'], size: 0.4, speed: 1.2, up: 1.4, life: 0.5, gravity: 1 }); }
    // off their feet: a visible sway and dizzy stars, so both players can see that now is the time to attack
    { const h = this.phase === 'rally' && this.shot ? (this.shot.who === i ? this.shot.hv : this.shot.rv) || 0 : 0, on = h > WOBBLE && !v.dive && !v.blow; if (on) { tilt += Math.sin(this.t * 7) * 0.13; if ((v.star = (v.star || 0) - dt) < 0) { v.star = 0.3; this.W.sparks.emit({ at: av.headWorld(), n: 1, colors: ['#ffe14a', '#fff'], size: 0.42, speed: 1.6, up: 1.4, life: 0.8, shape: 1, gravity: 1 }); } } }
    const g = 1 / Math.max(dt, 1e-3), kk = 1 - Math.exp(-dt * 14); v.vx += ((v.x - ox) * g - v.vx) * kk; v.vz += ((v.z - oz) * g - v.vz) * kk; const sp = Math.hypot(v.vx, v.vz), go = sp > 0.5 && !v.blow && !v.dive; v.step += sp * dt * 2.6; av.walk = go ? v.step : undefined; let turn = 0; if (go) { const w = Math.atan2(v.vx, v.vz) - YAW[i]; turn = Math.atan2(Math.sin(w), Math.cos(w)); turn = Math.abs(turn) > 2.1 ? 0 : cl(turn, -0.95, 0.95) * cl(sp / 3); } av.yaw = YAW[i] + turn; av.groove = go ? 0.15 : 0.7; if (av.tum?.flat) av.yaw += (i ? 0.6 : -0.6) * Math.sign(v.x || 1); // whoever lies down lies towards the middle of the picture
    if (go && sp > 3.4 && (v.puff = (v.puff || 0) - dt) < 0) { v.puff = 0.13; this.W.sparks.emit({ at: { x: v.x, y: 0.08, z: v.z }, n: 1, colors: ['#fff1d6'], size: 0.34, speed: 0.6, up: 0.7, life: 0.4, gravity: 0 }); }
    v.tilt = (v.tilt || 0) + (tilt - (v.tilt || 0)) * (1 - Math.exp(-dt * 20)); if (!i || !this.show.busy) R.scale.setScalar(this.size[i]); R.position.set(v.x, y, v.z); R.rotation.z = -v.tilt - (go ? v.vx * 0.022 : 0); R.rotation.x = v.blow ? (i ? -0.25 : 0.25) * Math.exp(-v.blow) : 0;
  }
  /** Which way the upper arm and the forearm point so that the middle of the racket is exactly at p, in the avatar's own mirror view. A ball close by is met with a bent arm, the elbow out to the side. */
  aim(i, side, p) {
    const v = this.mv[i], h = this.size[i] * this.av[i].bd[1], f = i ? -1 : 1, x = (p.x - v.x) * f / h - side * 0.26, y = p.y / h - 1.31 - (i && this.who ? Math.max(0, this.av[i].p[31]) * 0.8 : 0) /* while he is in the air his shoulder is higher */, z = Math.max(-0.1, (v.z - p.z) * f / h), d = Math.hypot(x, y, z) || 1, A = 0.43, B = 1.2 /* to the elbow, and from there to the middle of the racket */, c = cl((A * A + d * d - B * B) / (2 * A * d), -1, 1), s = Math.sqrt(1 - c * c), o = this.arm ||= [0, 0, 0, 0, 0, 0];
    const q = side * x / (d * d), nx = side - q * x, ny = -q * y, nz = -q * z, n = Math.hypot(nx, ny, nz) || 1; o[0] = c * x / d + s * nx / n; o[1] = c * y / d + s * ny / n; o[2] = c * z / d + s * nz / n; const a = x - A * o[0], b = y - A * o[1], e = z - A * o[2], l = Math.hypot(a, b, e) || 1; o[3] = a / l; o[4] = b / l; o[5] = e / l; return o;
  }
  figure(i, now, cam) {
    if (!i && this.slip) { const t = (now - this.slip) / 1000; if (t < 0.85) return this.stumble(t); this.slip = 0; }
    const w = this.sw[i], s = this.shot; if (w) { const dt = now - w.hit, q = this.ball.position; if (dt > 420) this.sw[i] = null; else if (w.there && dt < 0 && s) { w.serve ? this.tmp.copy(q) : this.at(s, now, this.tmp); return low(stroke(w.kind, w.side, 0, this.t + i, this.aim(i, w.side, this.tmp), w.serve), w.serve); } else return low(stroke(w.kind, w.side, dt < 0 ? Math.max(-1, dt / (w.wind || 160)) : dt / 420, this.t + i, dt > -200 && dt < 150 && !w.soft ? this.aim(i, w.side, q) : null, w.serve), w.there && w.serve); }
    if (this.cheer?.w === i) { const c = restPose(), a = 20 * Math.sin(this.t * 12); setArm(c, 0, 150 + a, 160); setArm(c, 6, 150 - a, 160); return c; }
    if (this.phase === 'serve' && this.server === i) { const T = toss(now - this.serveAt, this.lead); if (i && this.who) return this.serves(T); const p = ready(this.t); if (T.up || now - this.serveAt > this.lead - 350) { const k = i ? 6 : 0; setArm(p, k, 150, 200); p[k + 5] = -0.6; setArm(p, 6 - k, 80 + 90 * cl(T.h * 2), 90 + 85 * cl(T.h * 2)); p[6 - k + 5] = 0.3; p[31] = -0.35 + T.h * 0.3; } return p; }
    if (s && s.who !== i && this.phase === 'rally' && s.end - now < (i && this.who === 'copycat' ? 380 : 520) && now > s.n0 && !cam) {
      const late = now - s.end + 80; if (!i || !this.who || late < -190) return stroke(DRIVE, this.reach(i), -1, this.t); // a rival is seen very well: his racket is where the ball will be before it gets there, and follows through if nothing comes of it
      return stroke(DRIVE, this.reach(i, s.tx), late < 340 ? Math.min(0, late / 300) : (late - 340) / 420, this.t, late < 420 ? this.aim(i, this.reach(i, s.tx), this.tmp.set(s.tx, KINDS[s.kind].meet, -s.tz)) : null);
    }
    const p = ready(this.t + i), long = i && s?.who && s.rally > 5 && !this.cine && this.phase === 'rally'; if (i && this.show.copy(p)) return low(p, true); // Copycat does it a moment later. The others have ways of their own to wait, in a long rally even while the ball is on its way to you
    if (long) this.show.rival.idle = Math.max(this.show.rival.idle, 3.9); this.idle = !!i && !!this.who && (long || this.phase !== 'rally') && !this.show.busy; return this.idle ? this.show.rival.rest(p) : p;
  }
  /** His serve: one hand throws the ball up and catches it again, the other one has the racket beside his head, never in front of it. If nothing has come of it a good while after the top, it goes past. */
  serves(T) {
    const late = T.err - MISS; if (T.up && late > 0) return stroke(SMASH, -1, cl(late / 260), this.t, null, true); const p = ready(this.t), c = T.up ? 0.5 * soft(cl((T.err + 230) / 150)) : 0;
    setArm(p, 6, 118, 172); p[11] = -0.3; p[31] = mix(-0.35, 0.1, T.h); if (c) this.grab(p, -1, c); setArm(p, 0, 118, 150); p[5] = 0; if (T.err < 130 - TOSS.top || !T.up) this.grab(p, 1, 1); return p;
  }
  /** One of his arms stretches for the ball. side: 1 his left hand, -1 his right one. c: 1 all the way. */
  grab(p, side, c) { const a = this.aim(1, side, this.ball.position), o = side > 0 ? 0 : 6; for (let j = 0; j < 6; j++) p[o + j] = mix(p[o + j], a[j], c); }
  /** Where the ball is while he serves, ms after it went up. First it lies on his racket. Then it goes up beside his head, where everybody can see it, and over it, and if it is not hit it comes down there and goes back. */
  juggle(ms, o) {
    const { app, W } = this, v = this.mv[1], a = this.av[1], h = this.size[1], k = cl(ms / (TOSS.top * 2)), x = v.x - 0.56 * h; o.set(x + 0.64 * h * soft(cl(k * 2)), h * (1.25 + 6.2 * k * (1 - k)), v.z + 0.45 * (1 - k)); if (ms < TOSS.top + MISS) { this.bonk = null; return o; }
    let B = this.bonk; if (!B) { B = this.bonk = { ms: 0, p: V() }; app.audio.fx('whoosh'); }
    if (!B.ms) { // it comes down where his head is by now, or on whatever is on it
      const q = this.show.rival.hook('ball', B.p), c = cl((ms - TOSS.top - MISS) / 130); q.y += 0.2; o.x = mix(o.x, q.x, c); o.z = mix(o.z, q.z, c); if (o.y > q.y && k < 1) return o; B.ms = ms;
      if (k < 0.95) { a.setFace('oops', 0.8); a.land = 1; this.show.rival.knock(1); app.audio.fx('bonk'); W.sparks.emit({ at: q, n: 5, colors: ['#ffe14a', '#fff'], size: 0.45, speed: 3, up: 2, life: 0.8, shape: 1, gravity: 2 }); }
    }
    const c = cl((ms - B.ms) / (1640 - B.ms)), p = B.p; return o.set(mix(p.x, x, c), mix(p.y, 1.25 * h, c) + 1.3 * h * c * (1 - c), mix(p.z, v.z + 0.45, c));
  }
  /** After a point for him: your scene, less than a second. t: seconds. */
  stumble(t) {
    const p = restPose(); if (t < 0.38 && !this.W.calm) { const k = t / 0.38, a = Math.sin(k * 7), b = Math.cos(k * 7); setArm(p, 0, 95 + 45 * a, 110 + 50 * b); setArm(p, 6, 95 - 45 * b, 110 + 50 * a); p[24] = 0.4 * a * (1 - k); p[31] = -0.35 * Math.sin(k * 3.14); return p; }
    const q = Math.sin(t * 34); setArm(p, 0, 24 + 9 * q, -14 + 20 * q); setArm(p, 6, 24 - 9 * q, -14 - 20 * q); p[2] = p[8] = 0.25; p[25] = 0.22; p[31] = -0.3; const n = Math.floor(t * 9); if (n !== this.pat) { this.pat = n; const v = this.mv[0]; this.W.sparks.emit({ at: { x: v.x + 0.3 * Math.sign(q), y: 0.55, z: v.z }, n: 2, colors: ['#fff1d6', '#e8d2a8'], size: 0.3, speed: 0.9, up: 0.5, life: 0.45, gravity: 0 }); } return p;
  }
  // ---------- every frame ----------
  view(cut) {
    const W = this.W, r = !!this.who, v = this.mv[0], b = this.ball.position, /* more air over a rival: he is big, and that is where it happens */ up = this.shot && this.shot.kind === LOB && this.shot.who ? Math.max(0, b.y - 3) * 0.3 : 0, back = (Math.abs(v.z) - 6.3) * 0.45;
    W.tall ? W.aim([v.x * 0.66, 7.6 + up, 15.4 + back], [v.x * 0.52 + b.x * 0.1, (!r ? 0.95 : innerHeight < 620 ? 1.4 : 1.15) + up * 0.7, 1.7 + back], 3.6, 50) : W.cam.aspect > 1.9 ? W.aim([v.x * 0.55, (r ? 5.8 : 5.2) + up * 0.5, 12.8 + back], [v.x * 0.34 + b.x * 0.12, (r ? 0.6 : 0.1) + up, 0.6], 3.4, r ? 52 : 47) : W.aim([v.x * 0.55, (r ? 5.8 : 4.8) + up * 0.6, 12.5 + back], [v.x * 0.34 + b.x * 0.12, (r ? 0.7 : 0.6) + up, 0], 3.4, r ? 52 : 45); if (cut) W.cut();
  }
  update(dt) {
    const { app, W, ball: b, hoop: H } = this, now = performance.now(); this.due(now); const s = this.shot; this.t += dt; const beat = this.t * 2.03, k = (r) => 1 - Math.exp(-dt * r), tr = app.tracker, cam = tr.see === 'body';
    if (tr.state === 'on') { const p = tr.pose; this.log.push({ t: now, r: [p[0] + p[3], p[1] + p[4]], l: [p[6] + p[9], p[7] + p[10]], h: tr.hand?.p ? [tr.hand.p[0] * 4, tr.hand.p[1] * 4] : null }); while (this.log.length > 40 || now - this.log[0].t > 500) this.log.shift(); }
    if (this.cine) this.direct(now); if (s && !s.hitDone && now >= s.n0) this.impact(s);
    // ---- the ball ----
    const u = s ? this.prog(s, now) : 0; let vis = this.who && this.phase === 'wait' ? 0 : 1, now_ = false, word = 'Swing!'; H.visible = false;
    if (this.phase === 'serve') {
      const i = this.server, v = this.mv[i], T = toss(now - this.serveAt, this.lead), f = i ? 1 : -1, h = this.size[i]; i && this.who ? this.juggle(T.err + TOSS.top, this.tmp) : this.tmp.set(v.x + 0.34, 1.25 * h + T.h * 1.75, v.z + f * 0.45); b.position.lerp(this.tmp, this.wasUp || T.up || this.bonk ? k(26) : k(7)); if (T.up && !this.wasUp) app.audio.fx('whoosh'); this.wasUp = T.up; this.off.set(0, 0, 0);
      if (!i && T.up && (!this.served || this.hold)) { const g = Math.abs(T.err) < 200, him = this.show.busy; /* he has a scene of his own over there: nothing big in front of him */ now_ = g && !him; H.scale.setScalar(W.tall ? 1.5 : 1.25); H.visible = true; H.position.set(v.x + 0.34, 1.25 * h + 1.75, v.z + f * 0.45); H.material.uniforms.r.value = 0.46 + Math.min(him ? 0.9 : 9, Math.max(0, -T.err / 1000) * 2.6); H.material.uniforms.on.value = g ? 1 : 0; H.material.uniforms.c.value.set(g ? '#7dff3a' : '#fff1d6'); }
    } else if (s) {
      if (now > s.end && u < 1.6) { const late = (now - s.end) / 1000; s.over += dt * (s.missed || this.over ? 1 : s.who ? 0.14 : late < 0.7 ? 0.3 : 0.06) * 1000 / Math.max(700, s.T - s.rel); } this.at(s, now, this.tmp); const high = this.who && s.who && s.serve && !s.el; /* a rival hits his serve up there, at the top of the toss */ if (!high || now > s.n0) this.off.multiplyScalar(Math.exp(-dt * (this.cine ? 7 : high ? 5 : 13))); b.position.copy(this.tmp).add(this.off); if (this.cine) b.position.y += Math.sin(this.t * 9) * 0.05;
      const fb = KINDS[s.kind].fb; if (!s.landed && u > fb) { s.landed = true; app.audio.fx('bounce'); W.wave(b.position.x, b.position.z); W.sparks.emit({ at: b.position, n: 10, colors: ['#fff', '#ffe28a'], size: 0.16, speed: 2, life: 0.5, up: 1 }); if (s.el) { this.fx.land(b.position, s.el, s.lv); app.audio.fx('quake'); if (s.el === 6) for (const g of this.ghosts) if (g.visible) { W.burst(g.position, 0.8); g.visible = false; } } else if (s.kind === SMASH) this.fx.mark(0, b.position.x, b.position.z, 0.9); }
      if (s.who && this.phase === 'rally' && now > s.n0) { // my turn: the hoop
        // white: coming. yellow: any moment. green: now. Solid gold: your swing is in and the racket waits for the ball.
        const left = s.end - now, sec = left / 1000, h = this.hold, g = !h && Math.abs(sec) < green(s, this.cam), more = REACH[tr.state === 'on' || this.cam ? 1 : 0].wait; H.visible = left > -more && !this.tried; H.position.set(s.tx, KINDS[s.kind].meet, s.tz); if (left < 0) H.position.lerp(b.position, 0.8); H.scale.setScalar((W.tall ? 1.5 : 1.25) * (0.6 + 0.4 * sure(s.rally) / SURE) * (g ? 1.08 + 0.08 * Math.sin(this.t * 26) * (W.calm ? 0 : 1) : 1));
        H.material.uniforms.r.value = 0.46 + (h ? 0 : Math.max(0, sec) * 1.75); H.material.uniforms.on.value = g || h ? 1 : 0; H.material.uniforms.c.value.set(h ? '#ffb01f' : g ? '#7dff3a' : sec < 0 ? '#ff9a3c' : sec < 0.45 ? '#ffd21f' : '#fff1d6'); H.material.uniforms.a.value = cl((1.5 - sec) * 2); if (g && !s.rang) { s.rang = true; app.audio.fx('tap'); }
        if (left < -more && !this.tried && !h && !(this.gust && left > -more - 350)) { this.tried = true; this.link.send({ t: 'ev', e: { k: 'miss' } }); }
        word = s.so ? 'Smash it!' : 'Swing!'; now_ = !this.tried && !h && sec < green(s, this.cam) + 0.04 && left > -more && (s.el || s.so || this.score[0] + this.score[1] < 3 || this.cam);
      }
      if (u > 1.35) vis = 0;
    }
    if (H.visible) H.quaternion.copy(W.cam.quaternion); if (now_ !== this.nowWas) { this.nowWas = now_; if (now_ && this.wordWas !== word) this.$.now.textContent = this.wordWas = word; this.$.now.classList.toggle('on', now_); } if (now_) { const [x, y] = W.project(this.tmp.copy(H.position).setY(H.position.y + (W.tall ? 0.95 : 0.8))), slot = innerWidth < 981 && y < (W.tall ? 340 : 200) && document.body.classList.contains('camslot'); /* beside what is said about the camera */ this.$.now.style.transform = `translate(${Math.round(cl(x, slot && !W.tall ? 190 : 90, innerWidth - (slot && W.tall ? 190 : 90)))}px,${Math.round(y)}px)`; } // the word sits just above the ring, never on the ball
    this.vel.subVectors(b.position, this.last).multiplyScalar(1 / Math.max(dt, 1e-3)); this.last.copy(b.position); const el = s && this.phase !== 'serve' ? s.el : 0, sp = this.vel.length(), big = mix(1.12, el === 5 ? mix(1, 4.2, cl(u * 5)) * (u > 0.85 ? mix(1, 0.72, cl((u - 0.85) * 6)) : 1) : el ? 1.35 : 1.12, this.grown), st = cl(sp / 26, 0, 0.5) * (this.phase === 'rally' ? 1 : 0), near = s && this.phase !== 'serve' ? Math.abs(u - KINDS[s.kind].fb) : 1, sq = near < 0.035 && s.landed ? 1 - near / 0.035 : 0;
    // stretched along its path in the air, flat as a pancake where it lands
    if (sp > 2 && !sq) b.lookAt(this.fx.look.copy(b.position).add(this.vel)); else if (sq) b.rotation.set(0, 0, 0); b.scale.set(big * (sq ? 1 + sq * 0.4 : 1 - st * 0.3), big * (sq ? 1 - sq * 0.45 : 1 - st * 0.3), big * (sq ? 1 + sq * 0.4 : 1 + st)); this.spin.rotation.x += dt * (4 + sp); this.spin.rotation.y += dt * 5; b.visible = vis > 0; if (el === 5 && s) b.position.y = Math.max(b.position.y, 0.2 * big);
    for (const [i, g] of this.ghosts.entries()) { const on = el === 6 && u > 0.04 && u < KINDS[s.kind].fb && now > s.n0; g.visible = on; if (on) { const d = (i ? -1 : 1) * Math.sin(cl(u / 0.74) * Math.PI * 0.62) * 1.7; g.position.set(b.position.x + d, b.position.y + Math.sin(u * 14 + i * 3) * 0.2, b.position.z); g.scale.setScalar(1.35); } }
    // ---- the players ----
    for (const i of [0, 1]) { this.legs(i, dt, now); this.fx.aura(i, this.mv[i].x, this.mv[i].z, (this.pw[i] >= 1 && (this.phase === 'serve' || this.phase === 'rally')) || this.cine?.s.who === i, this.cine?.s.who === i ? this.cine.s.el : i ? 3 : 1, this.size[i], dt); }
    if (this.cheer && (this.cheer.t -= dt) <= 0) this.cheer = null; this.av[1].setPose(this.figure(1, now)); // your rival only ever sees strokes worked out from the shot: no body data is sent
    const show = this.slip || (this.sw[0] && (!cam || this.cine || now < this.sw[0].hit + 160)); let p = cam && !show && tr.ok ? Float32Array.from(tr.pose) : this.figure(0, now, cam); if (cam && !show) { p[30] = 0; if (this.av[0].walk !== undefined || this.mv[0].dive) p[34] = 0; } this.av[0].setPose(p);
    // a rival in a scene of his own moves by himself, and what he does with the ball counts, not where the game has it
    if (this.who) this.him(dt, now); const his = this.show.tick(dt, now), got = this.show.hasBall, busy = this.show.busy; this.av.forEach((a, i) => { if (i && his) return; if (!i || !this.idle) a.look3 = cl(b.position.x - this.mv[i].x, -1, 1) * (i ? 0.6 : -0.6); a.update(dt, beat); });
    if (busy !== this.busyWas) { this.busyWas = busy; this.$.tg.classList.toggle('busy', busy); } if (got && !this.gotWas) this.fx.stop(); this.gotWas = got; this.grown += ((got ? 0 : 1) - this.grown) * k(14);
    this.trail.w = s?.kind === SMASH || el ? 0.3 : 0.12 + (s?.f || 0) * 0.12; this.trail.update(b.position, this.phase === 'rally' && !this.cine && vis && !got ? 1 : 0, W.cam, dt); this.wake.w = 0.42 + (s?.lv || 0) * 0.07; this.wake.update(b.position, el && el !== 2 && el !== 6 && this.phase === 'rally' && !this.cine && !got ? 1 : 0, W.cam, dt); this.fx.update(dt, b.position, this.vel, s ? (now < s.n0 ? -1 : u) : 0, !!(s && this.phase === 'rally' && u < 1.15));
    if (this.linesT > 0 && (this.linesT -= dt) <= 0) W.lines = 0; const f = this.keys.live ? cl(0.25 + (now - this.keys.t0) / 800) : 0; if (f !== this.fWas) { this.fWas = f; this.$.force.style.setProperty('--f', f); }
    if (W.netG) W.netG.visible = !this.cine?.s.who || W.calm; /* the camera goes right through it to his face: mesh and tape rushing past would flicker */ if (!this.cine || W.calm) this.view();
    hic.draw(this, dt);
    W.update(dt, beat, app.audio.kickNow() * 0.6, app.audio.levels());
    const first = !(this.score[0] + this.score[1]) && !this.over, way = this.playing(), tip = !first || (this.phase === 'rally' && (!s?.who || s.rally >= TIGHT.from)) /* in a wild rally not just any swing hits it */ ? '' : this.phase === 'serve' ? (this.server ? '' : { cam: 'Any swing serves the ball', touch: 'Swipe to serve', keys: 'Any arrow key serves' }[way]) : { cam: 'Any swing hits it. Green is best!', touch: 'Any swipe hits it. Green is best!', keys: 'Hold an arrow key, let go on green' }[way]; if (this.tipWas !== tip) { this.tipWas = tip; this.$.tip.textContent = tip; }
  }
  /** How this player plays just now: what they used last, or what the device suggests. */
  playing() { return this.way || (this.app.tracker.state === 'on' ? 'cam' : isPhone ? 'touch' : 'keys'); }
  meter() { const { $ } = this, full = this.pw[0] >= 1; $.juice.style.setProperty('--p', cl(this.pw[0])); $.mini.style.setProperty('--p', cl(this.pw[1])); $.meter.classList.toggle('full', full); $.mini.parentElement.classList.toggle('full', this.pw[1] >= 1); if (full && !this.wasFull) { this.app.audio.fx('aura'); this.app.audio.say('superup', true); } if (full !== this.wasFull) $.label.textContent = full ? 'Super ready!' : 'Power'; this.wasFull = full; }
  say(t, cls = '', ms = 1300) { const b = this.$.bigmsg; b.textContent = t; b.className = 'bigmsg'; void b.offsetWidth; b.className = `bigmsg show ${cls}`; clearTimeout(this.sayT); this.sayT = setTimeout(() => { b.className = 'bigmsg'; }, ms); }
  finish(win) { this.over = true; this.phase = 'end'; this.ended = performance.now(); this.turn++; this.cutBack(); this.fx.stop(); const w = win === this.app.seat ? 0 : 1; if (this.who) return this.ending(w); this.av[w].setFace('happy', 99); this.av[w].hop(4); this.av[1 - w].setFace('oops', 99); this.av[1 - w].tumble(9, true); this.cheer = { w, t: 99 }; }
  /** The end against a rival: his scene first, and the big words wait for it. He goes on with it until the match is taken away. What comes back is for main.js: when, in ms, and which words. */
  ending(w) {
    const { show } = this, pile = w ? 'win' : 'lose', l = show.piles?.[pile] || [], left = (c) => (c ? c.g.len - (c.u || 0) : 0), on = l.includes(show.cur?.g) || l.includes(show.next?.g) || !!show.play(pile), me = this.av[0], b = this.av[1]; me.setFace(w ? 'smile' : 'happy', 99); if (!w) me.hop(4);
    if (!w || !on) this.cheer = { w, t: 99 }; if (!on) { b.setFace(w ? 'happy' : 'oops', 99); w ? b.hop(4) : b.tumble(9, true); } const words = on ? cl((left(show.cur) + left(show.next)) * 1000 - 200, w ? 900 : 250, 2700) : 400; return { words, card: words + 2750, ...(w && { word: `${RIVALS[this.who].name} wins. Sort of!`, voice: 'whoa' }) };
  }
  dispose() {
    hic.end(this);
    this.gone = true; try { localStorage.fd_swing = JSON.stringify([...this.time.map((T) => T.d), 1]); } catch {} for (const [e, f] of [['keydown', this.onKey], ['keyup', this.onKeyUp], ['blur', this.onBlur], ['pointerdown', this.dn], ['pointermove', this.mvp], ['pointerup', this.upp], ['pointercancel', this.upp]]) removeEventListener(e, f); for (const t of [this.sayT, this.meloT, this.ptT]) clearTimeout(t);
    if (this.who) (this.app.worn ||= {})[this.who] = this.show.rival.worn.slice(-4); this.show.dispose(); this.cutBack(); this.app.tracker.onSwing = this.app.tracker.onWind = null; this.W.lines = 0; this.fx.dispose(); this.W.scene.remove(this.g); this.av.forEach((a) => a.dispose()); for (const r of [this.trail, this.wake]) { r.g.dispose(); r.mat.dispose(); } this.hoop.geometry.dispose(); this.hoop.material.dispose(); this.app.audio.stop(); this.app.hud.innerHTML = '';
  }
}
