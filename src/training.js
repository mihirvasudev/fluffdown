import * as THREE from 'three';
import { Avatar, mesh, grp, ball } from './avatar.js';
import { outline } from './ink.js';
import { FOLK } from './arenafolk.js';
import { cakeShape, toy } from './fair.js';
import { PALETTES } from './world.js';
import { buzz, isPhone } from './phone.js';
import { oops } from './oops.js';
import { FINGER, CHEVRON, keyPic, Mirror } from './trainingpics.js';
import { Course, Eye, Lab, Spar, seen, isTaught, words, tip, CHEERS, wrap, aside, ahead, spot, stage } from '../shared/training.js';
import { restPose, setArm } from '../shared/pose.js';
import { KI } from '../shared/bout.js';
import './training.css';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => 1 - (1 - u) ** 3;
const PARTY = ['#ff4f9a', '#ffc91f', '#37c8f0', '#7dff5a', '#fff6e4'];
/** Coach Flump, the frog with the moustache, teaches the fists. Granny Crumb and Professor Fizz run the funfair. */
const FLUMP = { species: 3, build: 1, c1: 3, c2: 2, pattern: 1, eyes: 0, hat: 6, face: 4, top: 0, c3: 0, legs: 1, c4: 7, back: 0 };
const COACH = { zombies: { name: 'Granny Crumb', look: FOLK.gran.look }, blast: { name: 'Professor Fizz', look: FOLK.prof.look }, fight: { name: 'Coach Flump', look: FLUMP } };
const VOICE = { look: 'whoa', hand: 'perfect', walk: 'whoa', punch: 'boom', magic: 'super', box: 'whoa', block: 'perfect', dodge: 'dodge', kick: 'boom', blast: 'blast' };
/** What to say to somebody who listens instead of looks: what it is about. How to do it comes from words(), for the way they play (see tell). */
const TOLD = { look: 'Turn until the balloon pops.', hand: 'Aim at the three targets. They pop by themselves.', walk: 'Go to the glowing cake.', punch: 'A monster is coming. Punch it.', magic: 'Now some magic.', box: 'Punch the coach.', block: 'The coach swings. Block it.', dodge: 'The coach swings. Get out of the way.', kick: 'Kick the coach.', blast: 'Power up, then blast.' };

// ---------- things to practise on ----------
function balloon() { const g = grp(mesh(ball(0.5, 26, 20).scale(1, 1.16, 1), '#ff4f9a', 0, 0), mesh(new THREE.ConeGeometry(0.1, 0.14, 12), '#ff4f9a', 0, -0.62), ...[-1, 1].flatMap((s) => [mesh(ball(0.11, 14, 10).scale(1, 1.25, 0.5), '#fff6e4', s * 0.17, 0.12, 0.45), mesh(ball(0.055, 10, 8), '#1a1220', s * 0.17, 0.12, 0.5)]), mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 18, Math.PI).rotateZ(Math.PI), '#1a1220', 0, -0.1, 0.47), mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.1, 6), '#fff6e4', 0, -1.2)); return outline(g); }
function duck() { const g = grp(mesh(ball(0.36, 22, 16).scale(1, 0.78, 1.15), '#ffd21f', 0, 0.3), mesh(ball(0.25, 20, 14), '#ffd21f', 0, 0.74, 0.16), mesh(new THREE.ConeGeometry(0.11, 0.24, 14).scale(1.3, 1, 0.6).rotateX(Math.PI / 2), '#ff7a2e', 0, 0.7, 0.47), mesh(new THREE.ConeGeometry(0.16, 0.3, 12).rotateX(-1), '#ffd21f', 0, 0.5, -0.4), ...[-1, 1].map((s) => mesh(ball(0.05, 10, 8), '#1a1220', s * 0.12, 0.82, 0.36)), mesh(new THREE.TorusGeometry(0.42, 0.1, 10, 24).rotateX(Math.PI / 2), '#f4402c', 0, 0.16)); return outline(g); }
/** A roly-poly rival made of wood and self-confidence. */
function dummy() { const g = grp(mesh(ball(0.42, 22, 16).scale(1, 1.05, 1), '#37c8f0', 0, 0.42), mesh(ball(0.3, 20, 14), '#ffe0b8', 0, 1.02), mesh(new THREE.ConeGeometry(0.2, 0.34, 16), '#7a48e0', 0, 1.42), mesh(ball(0.07, 10, 8), '#ffc91f', 0, 1.6), mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 24).rotateX(Math.PI / 2), '#ffc91f', 0, 0.5), ...[-1, 1].map((s) => mesh(ball(0.05, 10, 8), '#1a1220', s * 0.11, 1.07, 0.27)), mesh(ball(0.06, 10, 8), '#f4402c', 0, 0.98, 0.3)); return outline(g); }
/** Something shining on the floor and up into the air: here! */
function beacon() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.4, 30, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float t;void main(){float s=step(.5,fract(v.x*10.+t*.4));gl_FragColor=vec4(mix(vec3(1.,.78,.1),vec3(1.,.97,.8),s),(1.-v.y)*(1.-v.y)*.62);}' })); m.position.y = 1.7; m.userData.noInk = m.userData.own = true; return m; }

// ---------- the coach's movements ---------- (x runs to the right of the screen, as in a mirror)
const up = (p, o, a, b = a) => setArm(p, o, a, b), pulse = (t, s) => { const u = (t % s) / s; return u < 0.35 ? ease(u / 0.35) : u < 0.62 ? 1 : 1 - ease((u - 0.62) / 0.38); };
/** The body of somebody doing it, big and clear. Returns the pose; `x` gets what the whole body does: tilt towards you, sideways, bigger. */
function demo(id, t, d, n, x) {
  const p = restPose(); x.tip = x.roll = 0; x.near = 0; const k = pulse(t, 1.5); p[31] = -0.05 + 0.05 * Math.sin(t * 6);
  if (id === 'look') { p[28] = d * 0.26 * k; p[26] = d * 0.1 * k; p[27] = -d * 0.12 * k; x.roll = -d * 0.07 * k; const o = d > 0 ? 0 : 6; up(p, o, mix(25, 92, k), mix(40, 94, k)); p[o + 26] = 1; }
  if (id === 'hand') { const w = Math.sin(t * 2.6); up(p, 0, 112 + w * 10, 168 + w * 16); p[2] = 0.5; p[5] = 0.6; p[32] = 2; p[28] = w * 0.15; }
  if (id === 'walk') { x.near = k; x.tip = k * 0.42; up(p, 0, 35, 105 + 40 * Math.sin(t * 9)); up(p, 6, 35, 105 + 40 * Math.sin(t * 9 + 1)); p[5] = p[11] = 0.7; }
  if (id === 'punch' || id === 'box') { const j = (t * 1.5) % 1, e = j < 0.16 ? j / 0.16 : Math.max(0, 1 - (j - 0.16) / 0.34), o = Math.floor(t * 1.5) % 2 ? 0 : 6, q = o ? 1 : -1; for (const a of [0, 6]) { p[a] = (a ? -1 : 1) * 0.3; p[a + 1] = -0.7; p[a + 2] = 0.35; p[a + 3] = 0; p[a + 4] = 0.75; p[a + 5] = 0.6; } p[o] = mix(-q * 0.3, -q * 0.12, e); p[o + 1] = mix(-0.7, 0.02, e); p[o + 2] = mix(0.35, 1, e); p[o + 4] = mix(0.75, 0.04, e); p[o + 5] = mix(0.6, 1, e); p[26] = q * -0.5 * e; p[32] = p[33] = 1; x.near = e * 0.35; }
  if (id === 'magic') { for (const a of [0, 6]) { const q = a ? -1 : 1; up(p, a, 48, 160); for (const [j, v] of [[0, q * 0.15], [1, 0.05], [2, 1], [3, -q * 0.1], [4, 0.05], [5, 1]]) p[a + j] = mix(p[a + j], v, k); } p[32] = p[33] = 2; x.near = k * 0.3; } // beside the shoulders, and then both at you
  if (id === 'block') { for (const a of [0, 6]) { const q = a ? -1 : 1; p[a] = q * 0.25; p[a + 1] = -0.45; p[a + 2] = 0.85; p[a + 3] = -q * 0.28; p[a + 4] = 0.95; p[a + 5] = 0.2; } p[32] = p[33] = n ? 2 : 1; }
  if (id === 'dodge') { p[30] = -k; x.roll = 0.3 * k; p[31] = -0.35 * k; }
  if (id === 'blast') { if (n) { for (const a of [0, 6]) { const q = a ? -1 : 1; p[a] = q * 0.15; p[a + 1] = mix(-0.8, 0.05, k); p[a + 2] = mix(0.1, 1, k); p[a + 3] = -q * 0.1; p[a + 4] = 0.05; p[a + 5] = 1; } p[32] = p[33] = 2; } else { up(p, 0, 38, 70); up(p, 6, 38, 70); p[0] += 0.02 * Math.sin(t * 60); p[31] = -0.35; p[32] = p[33] = 1; } }
  if (id === 'joy') { up(p, 0, 150 + 20 * Math.sin(t * 12), 162); up(p, 6, 150 - 20 * Math.sin(t * 12), 162); p[32] = p[33] = 2; }
  if (id === 'rest') { up(p, 0, 30 + 4 * Math.sin(t * 3), 105); up(p, 6, 30 - 4 * Math.sin(t * 3), 105); p[5] = p[11] = 0.7; }
  return p;
}

/** Learn it inside the real game, with the real controls: the coach does it, you copy it, something silly happens. Same shape as Guide, so main.js treats them alike. */
export class Training {
  static needed(game) { return seen.needed(game); }
  static reset(game) { seen.reset(game); }
  static teaches(game) { return isTaught(game); }
  /** o.short: only the most important bits, for when somebody is waiting. */
  constructor(app, game, o = {}) { Object.assign(this, { app, W: app.world, game, C: new Course(game, !!o.short), E: new Eye(isPhone), t: 0, stepT: 0, d: 1, live: false, fair: game !== 'fight', x: { tip: 0, roll: 0, near: 0 }, off: [], timers: new Set(), bits: [], away: 0, gone: false }); }
  /** Resolves when it is finished or skipped, with everything cleared away. */
  run() { return (this.running ||= new Promise((ok) => { this.finish_ = ok; this.start().catch((e) => { oops(e); this.leave(); this.el?.remove(); ok(); }); })); }
  later(ms, f) { const id = setTimeout(() => { this.timers.delete(id); if (!this.gone) f(); }, ms); this.timers.add(id); }
  async start() {
    const calm = this.W.calm; this.layer(); this.app.audio.fx('whoosh'); this.iris(true); const [Game] = await Promise.all([this.fair ? import('./arena.js').then((m) => m.ArenaGame) : import('./fight.js').then((m) => m.FightGame), wait(calm ? 160 : 400)]); if (this.gone) return;
    this.enter(Game); await wait(calm ? 80 : 240); if (this.gone) return; this.iris(false); await wait(calm ? 300 : 1100); if (this.gone || this.C.state === 'over') return; for (let i = 0; i < (isPhone ? 8 : 40) && !(this.E.tapT > 0) && ['asking', 'waking'].includes(this.app.tracker.health?.state); i++) { if (this.gone || this.C.state === 'over') return; await wait(100); } /* a camera that is only waking up is worth a moment: nobody learns the keys first and then something else. On a phone only a blink: fingers work at once, so they are explained at once */ if (this.gone || this.C.state === 'over') return; this.live = true; this.C.begin().forEach((e) => this.on(e));
  }
  // ---------- what is on the glass ----------
  layer() {
    const d = this.el = document.createElement('div'); d.className = 'tr'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Practice');
    d.innerHTML = `<div class="tr-hud"><div class="tr-dots" aria-hidden="true">${this.C.plan.map(() => '<i></i>').join('')}</div><h2 class="tr-say" aria-hidden="true"></h2><div class="tr-dir" aria-hidden="true">${CHEVRON}${CHEVRON}</div><div class="tr-ghost" aria-hidden="true">${FINGER}</div><div class="tr-key" aria-hidden="true"></div><div class="tr-mir" aria-hidden="true"><canvas></canvas><i></i></div></div><p class="tr-sr" aria-live="assertive"></p><div class="tr-iris" aria-hidden="true"></div><button class="btn tr-skip">Skip<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7ZM13 5l8 7-8 7Z" fill="currentColor"/></svg></button>`;
    const q = (s) => d.querySelector(s); this.$ = { hud: q('.tr-hud'), dots: [...d.querySelectorAll('.tr-dots i')], say: q('.tr-say'), dir: q('.tr-dir'), ghost: q('.tr-ghost'), key: q('.tr-key'), mir: q('.tr-mir'), bar: q('.tr-mir i'), sr: q('.tr-sr'), iris: q('.tr-iris'), skip: q('.tr-skip') }; this.mirror = new Mirror(q('canvas')); document.body.append(d); document.body.classList.add('training');
    this.$.skip.onclick = () => this.skip(); const on = (t, e, f, o) => { t.addEventListener(e, f, o); this.off.push(() => t.removeEventListener(e, f, o)); };
    // The game underneath gets everything. We only look over its shoulder to see how you play.
    on(window, 'keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return this.skip(); } if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return; if (document.activeElement === this.$.skip && (e.key === ' ' || e.key === 'Enter')) { e.stopImmediatePropagation(); return; } this.E.tap('key'); this.app.audio.unlock(); }, true);
    on(window, 'pointerdown', (e) => { if (e.target.closest?.('.camsw,.camsign,.camcard')) return; if (e.target.closest?.('.tr-skip')) return e.stopPropagation(); this.E.tap(e.pointerType === 'mouse' && !isPhone ? 'key' : 'touch'); this.app.audio.unlock(); }, true); on(window, 'pointermove', (e) => { if (this.E.tapT > 0 && (e.buttons || document.pointerLockElement)) this.E.tap(this.E.tapWay); }, true);
    this.focus = document.activeElement; this.focus?.blur?.();
  }
  iris(shut) { const e = this.$.iris; if (this.W.calm) { e.style.clipPath = 'none'; e.style.opacity = shut ? 1 : 0; return; } e.animate(shut ? [{ clipPath: 'circle(0% at 50% 55%)' }, { clipPath: 'circle(80% at 50% 55%)' }] : [{ clipPath: 'circle(150% at 92% 4%)' }, { clipPath: 'circle(0% at 92% 4%)' }], { duration: shut ? 330 : 420, easing: shut ? 'cubic-bezier(.4,0,.8,.6)' : 'cubic-bezier(.3,.5,.4,1)', fill: 'forwards' }); }
  word(t, cls = '') { const s = this.$.say; if (s.textContent === t && this.sayC === cls) return; const same = s.textContent === t; this.sayC = cls; s.textContent = t; s.className = `tr-say ${cls}`; s.style.setProperty('--n', Math.max(8, t.length)); if (t && !same) { void s.offsetWidth; s.classList.add('in'); } }
  dots() { this.$.dots.forEach((s, i) => { s.classList.toggle('on', i < this.C.i + (this.C.state === 'praise' ? 1 : 0) || this.C.state === 'end'); s.classList.toggle('now', i === this.C.i && this.C.state !== 'praise'); s.hidden = i >= this.C.plan.length; }); }
  // ---------- in and out ----------
  enter(Game) {
    const { app, W } = this; this.was = { mode: W.mode, pal: W.pal, hype: W.hype, lines: W.lines, fp: W.fp, cam: [W.camPos.toArray(), W.camLook.toArray(), W.camEase, W.fov], app: app.mode, seat: app.seat, playing: document.body.classList.contains('playing') }; app.seat = 0; app.mode = 'game'; document.body.classList.add('playing');
    const who = COACH[this.game], send = (i, m) => { if (i) return; const y = structuredClone(m); queueMicrotask(() => this.hear(y)); }, R = this.R = this.fair ? new Lab({ game: this.game, send, now: () => performance.now() }) : new Spar({ game: 'fight', send, now: () => performance.now() }); if (!this.fair) R.p[1].bot = true;
    const link = this.link = { bot: true, local: true, train: true, now: () => performance.now(), send: (m) => { if (this.gone) return; if (m.t === 'ready') R.setReady(0); if (m.t === 'ev') { this.did(m.e); R.event(0, m.e); } }, close() {} };
    const G = this.G = new Game(app, { rival: { name: [0, 0, 1], look: who.look, country: 'earth', bot: true }, link, game: this.game, train: true }); app.game = this; this.g = new THREE.Group(); W.scene.add(this.g);
    if (this.fair) { this.bang = G.shoot?.bind(G); G.shoot = () => {}; /* the blaster only goes off when the lesson says so */ const s = stageOf(G.open || [false, false]); Object.assign(G.me, { x: s.x, z: s.z, yaw: s.yaw, pitch: 0 }); R.open = [...(G.open || R.open)]; R.stand(R.p[0], [s.x, s.z]); this.face = s.yaw; if (G.hintT !== undefined) G.hintT = 0; this.co = new Avatar(who.look, { mode: 'mirror' }); this.co.root.scale.setScalar(1.12); this.co.root.traverse((o) => { o.castShadow = false; }); this.g.add(this.co.root); this.coY = s.yaw; this.coD = 3.4; this.coS = this.side(); this.joy = 1; }
    else { this.co = G.f[1].av; this.joy = 1; }
  }
  /** Which side of the picture the coach stands on, as an angle. */
  side() { const a = this.half(); return Math.min(0.34, a * 0.42); }
  half() { const c = this.W.cam; return Math.atan(Math.tan(c.fov * Math.PI / 360) * c.aspect); }
  /** The referee has said something: the game hears it first, then the lesson. */
  hear(m) {
    if (this.gone || !this.G) return; this.G.msg(m); if (m.t === 'start' && this.fair) { this.G.cnt = 0; this.G.t0 = Math.min(this.G.t0 || 0, performance.now() - 1); } if (m.t === 'start' && !this.fair) this.later(500, () => { const G = this.G; G.f.forEach((f) => { f.rig.visible = true; }); this.R.ring(); }); if (m.t !== 'ev') return; const id = this.C.id, mine = m.who === 0;
    if (this.fair) { if (id === 'punch' && m.k === 'die') { this.sky(m); if (this.C.state === 'try' || this.C.state === 'help') this.good(); } if (id === 'magic' && m.k === 'cast') { this.R.spells = false; this.good(); } return; }
    if (m.k === 'land') {
      const hit = ['hit', 'counter', 'caught', 'break'].includes(m.res), beam = m.m === 'blast' || m.m === 'final', kick = m.m === 'kick' || m.m === 'high' || m.m === 'knee';
      if (mine && hit) { if (id === 'box' && !beam) this.good(); else if (id === 'kick' && kick) this.good(); else if (id === 'blast' && beam) { if (!this.C.have) this.good(); this.good(); } else this.C.bad(); }
      if (!mine) { if (id === 'block' && (m.res === 'block' || m.res === 'parry')) this.good(); else if (id === 'dodge' && ['duck', 'step', 'jump', 'miss'].includes(m.res)) this.good(); else if (hit) { this.C.bad(); if (this.C.state === 'try') this.word('Oops!', 'bad'); this.sayT = 0.7; } }
    }
  }
  /** What you just asked the game to do (it may still say no). */
  did() {}
  /** Everything goes back exactly as it was. */
  leave() {
    if (this.gone) return; this.gone = true; const { app, W, was } = this; for (const id of this.timers) clearTimeout(id); this.off.forEach((f) => f()); this.R?.stop(); try { this.G?.dispose(); } catch (e) { console.warn('training clean-up', e); } this.bits.slice().forEach((b) => this.toss(b));
    if (this.fair) this.co?.dispose(); this.g?.removeFromParent(); document.body.classList.remove('training', 'tr-big', ...[...document.body.classList].filter((c) => c.startsWith('tw-') || c.startsWith('ts-'))); if (app.game === this) app.game = null; app.tracker.play?.(false); if (this.G) app.hud.innerHTML = ''; document.querySelectorAll('#pops .verdict,#pops .edge').forEach((e) => e.remove()); document.exitPointerLock?.();
    if (was) { app.seat = was.seat; document.body.classList.toggle('playing', was.playing); if (app.mode === 'game') app.mode = was.app; W.fp = was.fp; W.hype = was.hype; W.lines = was.lines; if (!this.pushed) { W.setMode(was.mode); W.setPalette(Object.keys(PALETTES).find((k) => PALETTES[k] === was.pal) || 'peach'); W.aim(...was.cam); W.cut(); app.audio.stop(); } }
  }
  skip() { if (this.closing) return; this.C.skip(); this.app.audio.fx('back'); this.close(); }
  async close() {
    if (this.closing) return; this.closing = true; this.live = false; seen.done(this.game); const calm = this.W.calm; this.iris(true); await wait(calm ? 160 : 340); this.leave(); this.$.hud.remove(); this.$.skip.remove(); this.el.style.pointerEvents = 'none'; this.finish_(); await wait(60); this.iris(false); setTimeout(() => this.el.remove(), 480);
  }
  /** Something more important started: be gone at once. */
  stop() { if (this.closing) return; this.closing = true; this.pushed = true; this.C.skip(); this.leave(); this.el?.remove(); this.finish_?.(); }
  dispose() { this.stop(); }
  msg() {} finish() {}
  // ---------- the lesson ----------
  on(e) {
    const { C, app } = this; if (e === 'try') return this.step(); if (e === 'hint') { this.big(true); app.audio.fx('gasp'); this.co?.hop?.(3); return; } if (e === 'help') { this.big(true); this.word('Like this!', 'go'); return this.help(); }
    if (e === 'helped') { this.dots(); this.clear(); return; } if (e === 'end') return this.finale(); if (e === 'over') this.close();
  }
  big(on) { document.body.classList.toggle('tr-big', on); this.bigK = on; }
  step() {
    const { C, app } = this, id = C.id; if (id === 'kick' && !this.kicks()) return C.pass().forEach((e) => this.on(e)); this.stepT = 0; this.sayT = 0; this.held = 0; this.helping = false; this.big(false); this.dots(); this.joy = 0; for (const c of [...document.body.classList]) if (c.startsWith('ts-')) document.body.classList.remove(c); document.body.classList.add(`ts-${id}`); app.audio.fx('pop'); this.setup(); this.tell(); this.show();
  }
  /** For screen readers: the goal, and what to do or press. Said again when the way of playing or the thing to do changes. */
  tell() { const { C, $ } = this, id = C.id, s = `${TOLD[id]} ${words(id, this.E.way, this.d, id === 'blast' ? C.have : 0, !!this.G?.legs)}`; if ($.sr.textContent !== s) $.sr.textContent = s; }
  /** Somebody whose legs cannot be seen is not asked to kick. */
  kicks() { const w = this.E.way; return w === 'touch' || w === 'key' || (w === 'body' && !!this.G?.legs); }
  /** Put out whatever this step needs. */
  setup() {
    const { C, G, R } = this, id = C.id, p = G.me; if (!this.fair) { R.ring(); if (id === 'blast') R.p[0].ki = 20; this.swingT = 0.9; return; } this.clear();
    if (id === 'look') { this.d = C.have % 2 ? -1 : 1; this.base = this.base ?? p.yaw; if (Math.abs(wrap(p.yaw - this.base)) > 2.2) this.base = p.yaw; const from = p.yaw, a = Math.max(aside(this.half()), Math.min(1.2, this.d * wrap(from - this.base))), y = from - this.d * a, /* the second one brings you back to where you started */ s = spot(p, y, 5, G.open, 0.5, 2.2); this.bal = this.add(balloon(), { kind: 'balloon', y0: from - this.d * 0.12, y1: y, dist: s[2], born: this.t }); this.app.audio.fx('bounce'); }
    if (id === 'hand') { const make = this.game === 'blast' ? dummy : duck, w = Math.min(0.62, this.half()); this.ducks = [0, 1, 2].slice(0, C.n).map((i) => { const y = p.yaw - (C.n === 1 ? 0.35 : [0.28, 0.6, 0.93][i]) * w, s = spot(p, y, 5.6, G.open, 0.4, 2.6), b = this.add(make(), { kind: 'duck', i, hp: 3, born: this.t + i * 0.16, lift: this.game === 'blast' ? [0.1, 1.6, 0.1][i] : [0.55, 2.2, 0.75][i] }); b.o.position.set(s[0], 0, s[1]); return b; }); this.app.audio.fx('gift'); }
    if (id === 'walk') { const s = spot(p, p.yaw - this.half() * 0.3, 4.4, G.open, 0.8, 2.4), g = new THREE.Group(), c = toy(cakeShape()); c.userData.own = true; c.scale.setScalar(1.45); c.position.y = 0.55; g.add(c, beacon()); this.cake = this.add(g, { kind: 'cake', cake: c, born: this.t }); g.position.set(s[0], 0, s[1]); this.walk0 = Math.hypot(s[0] - p.x, s[1] - p.z); this.app.audio.fx('glow'); }
    if (id === 'punch') { R.calm = true; const s = spot(p, p.yaw, 5.6, G.open, 0.6, 3); R.put(0, s[0], s[1], 1.6); this.app.audio.fx('groan'); }
    if (id === 'magic') { R.calm = true; R.spells = true; for (let i = 0; i < 7; i++) { const s = spot(p, p.yaw + (i - 3) * 0.15, 6.2 + (i % 2) * 1.3, G.open, 0.5, 3); R.put(i % 3 === 1 ? 1 : 0, s[0], s[1], 0.75); } this.app.audio.fx('groan'); }
  }
  add(o, b) { this.g.add(o); b.o = o; b.at = V(); o.scale.setScalar(0.01); o.traverse((m) => { m.castShadow = false; }); this.bits.push(b); return b; }
  toss(b) { const i = this.bits.indexOf(b); if (i >= 0) this.bits.splice(i, 1); b.dead = true; b.o.removeFromParent(); b.o.traverse((m) => { if (m.isMesh && !m.userData.hull) { m.geometry.dispose(); if (m.userData.own) m.material.dispose(); } }); }
  clear() { this.bits.slice().forEach((b) => this.toss(b)); this.bal = this.cake = null; this.ducks = null; if (this.fair && this.C.id !== 'magic') this.R?.clean?.(); }
  /** Done it! */
  good() {
    const { C, app } = this, r = C.good(); if (!r) return; this.big(false); if (this.E.way !== 'body') buzz(25); if (r === 'more') { this.show(); if (C.id === 'look') this.later(420, () => C.id === 'look' && C.state === 'try' && this.setup()); if (C.id === 'blast') app.audio.fx('glow'); return; }
    const id = C.id; this.dots(); this.word(CHEERS[id], 'yay'); app.audio.fx('grade', 3); app.audio.fx('cheer', 0.6); app.audio.say(VOICE[id], true); this.joy = 1; this.co?.setFace?.('happy', 1.4); if (this.fair) this.co.hop(4.4); this.jolt(0.9, 1.6);
  }
  jolt(s, p) { if (this.W.calm) return; this.W.shake = Math.max(this.W.shake || 0, s); this.W.punch = p; }
  paper(at, n, colors = PARTY, o = {}) { this.W.confetti.emit({ at, n, colors, size: 0.17, speed: 5, up: 3, life: 2.2, shape: 3, gravity: 5, drag: 1.3, ...o }); }
  // ---- the silly rewards ----
  popBalloon() { const b = this.bal; if (!b || b.dead) return; const at = b.o.position.clone(); this.toss(b); this.bal = null; const A = this.app.audio; A.fx('popper'); A.fx('horn'); this.paper(at, 70); this.W.sparks.emit({ at, n: 1, colors: ['#ff4f9a'], size: 3, speed: 0, life: 0.34, shape: 1, gravity: 0, spread: 0 }); this.good(); }
  hitDuck(b) { if (b.dead || b.hop > this.t) return; b.hp--; b.hop = this.t + 0.12; b.wob = 1; const at = b.o.position.clone(); at.y += 0.5; this.W.sparks.emit({ at, n: 5, colors: ['#ffd21f', '#fff'], size: 0.3, speed: 4, life: 0.35, shape: [5, 1] }); if (b.hp > 0) return; this.app.audio.fx(this.game === 'blast' ? 'bonk' : 'cluck'); this.app.audio.fx('popper'); this.paper(at, 34, ['#ffd21f', '#fff6e4', '#ff7a2e']); this.W.burst(at, 1.4); this.toss(b); this.good(); }
  eatCake() { const c = this.cake; if (!c || c.dead) return; const at = c.o.position.clone(); at.y = 0.9; this.toss(c); this.cake = null; const A = this.app.audio; A.fx('cakeboom'); A.fx('splat'); this.paper(at, 60, ['#ff8fb8', '#fff6e4', '#f6bf74']); if (this.co) { const h = this.co.headWorld(); this.W.sparks.emit({ at: h, n: 16, colors: ['#ff8fb8', '#fff6e4'], size: 0.4, speed: 2.4, life: 0.9, shape: 0, gravity: 6 }); this.co.setFace('oops', 0.5); } this.good(); }
  /** Off it goes, over the roofs, and one little star where it was last seen. */
  sky() { const d = this.G.dead?.at?.(-1); if (d) { d.fly = true; d.vy = 19; d.vx = -Math.sin(this.G.me.yaw) * 9; d.vz = -Math.cos(this.G.me.yaw) * 9; } const p = this.G.me, a = ahead(p, p.yaw, 15); this.app.audio.fx('bonk'); this.app.audio.fx('launch'); this.later(780, () => { this.W.firework({ x: a[0], y: 8.5, z: a[1] }); this.app.audio.fx('ring'); }); }
  /** It takes too long: the coach does it for you, and on we go. */
  help() {
    this.helping = true; this.helpT = 0; const { R, G } = this, id = this.C.id; if (id === 'magic') this.later(500, () => { if (this.C.id === 'magic' && R.spells) { R.spells = false; this.wind(); R.blow(R.p[0]); } });
    if (id === 'punch') this.later(600, () => { if (this.C.id === 'punch') { R.how = 1; for (const m of [...R.mon.values()]) R.hit(m, 1e6, R.p[0], false); } });
    if (!this.fair) { const lift = (f) => { const h = G.hold; f(h); G.reconcile(true); }; if (id === 'box') G.go('punch', 1); if (id === 'kick') G.go('kick', 1); if (id === 'block') { lift((h) => h.guard.add('help')); this.later(200, () => R.arrive(R.swinging)); this.later(900, () => lift((h) => h.guard.delete('help'))); } if (id === 'dodge') G.go('step', 1); if (id === 'blast') { R.p[0].ki = 60; G.f[0].ki = 60; G.go('special', 1); } }
  }
  wind() { const p = this.G.me, [x, z] = ahead(p, p.yaw, 3); this.app.audio.fx('windy'); this.paper({ x, y: 1, z }, 90, PARTY, { speed: 9 }); }
  finale() {
    const { app, W, G } = this; this.big(false); this.clear(); this.dots(); this.word('You’re ready!', 'yay end'); this.$.sr.textContent = 'You are ready! Here comes the real match.'; this.joy = 9; app.audio.fx('fanfare'); app.audio.fx('cheer', 1); app.audio.say(this.fair ? 'saved' : 'win', true); W.flash(); W.hype = 1; this.co?.setFace?.('happy', 9);
    const p = this.fair ? G.me : { x: 0, z: 0, yaw: 0 }; for (const s of [-1, 1]) { const [x, z] = ahead(p, p.yaw + s * 0.5, 5); this.later(s > 0 ? 260 : 0, () => { this.paper({ x, y: 0.4, z }, 80, PARTY, { up: 10, speed: 3, gravity: 6 }); W.firework({ x: x * 1.0 + ahead(p, p.yaw, 8)[0] - p.x, y: 6.5, z: z + ahead(p, p.yaw, 8)[1] - p.z }); }); }
  }
  // ---------- every frame ----------
  sees() {
    const T = this.app.tracker, on = T.state === 'on'; let s = ''; if (on) { if (this.fair) s = T.head?.ok || (T.hands && !T.hands.lost) ? 'cam' : ''; else s = T.health.state === 'seeing' ? 'body' : ''; } return [on, s];
  }
  update(dt) {
    if (this.gone || !this.G) return; this.t += dt; if (!this.rush && this.live && this.app.room?.pal?.s === 2) { this.rush = true; if (this.C.hurry(this.game)) this.dots(); } // a friend is ready: the short way there
    this.slips(); const { C, E, G } = this, [on, s] = this.sees(), was = E.lost; this.seesNow = s; if (E.see(dt, on, s) || !this.wayC) { this.wayC = `tw-${E.way}`; for (const c of [...document.body.classList]) if (c.startsWith('tw-')) document.body.classList.remove(c); document.body.classList.add(this.wayC); this.picked = ''; if (C.id === 'kick' && C.state === 'try' && !this.kicks()) C.pass().forEach((e) => this.on(e)); }
    if (E.lost && !was && this.live) { this.word('I can’t see you!', 'bad'); this.sayT = 1.3; this.app.audio.fx('gasp'); } if (this.live) for (const e of C.tick(dt)) { this.on(e); if (this.gone || this.closing) break; } if (this.gone) return; this.stepT += dt; this.sayT = Math.max(0, (this.sayT || 0) - dt);
    try { this.fair ? this.fairFrame(dt) : this.ringFrame(dt); this.show(dt); } catch (e) { oops(e); return this.skip(); }
    G.update(dt); if (this.fair && G.av?.[1]) { const r = G.av[1].root; r.scale.setScalar(0.001); r.position.set(0, -20, 0); }
  }
  /** A hand that was there, then a quick movement, and it is gone: it has left the picture. The truth is then "Back a bit!", and not "Punch faster!". */
  slips() {
    const T = this.app.tracker, now = performance.now(), l = T.lm, keep = Math.max(220, 2600 / Math.max(4, T.fps || 0)), n = this.fair ? (T.hands?.all || []).filter((h) => now - h.at < keep).length : l ? [15, 16].filter((i) => (l[i].visibility ?? 1) > 0.4 && l[i].x > 0 && l[i].x < 1 && l[i].y > 0 && l[i].y < 1).length : (T.hands?.all || []).filter((h) => now - h.at < keep).length;
    if ((T.motion?.amount || 0) > 0.05) this.quickT = now; if (n < (this.handN || 0) && now - (this.quickT || -1e9) < 400) this.leftT = now; this.handN = n;
  }
  fairFrame(dt) {
    this.G.pushOnly = this.C.id === 'magic'; // here one learns the sign that always works, also with something in the pocket
    const { C, G, t } = this, p = G.me, id = C.id, trying = C.state === 'try' || C.state === 'help', helping = C.state === 'help', H = this.app.tracker.hands; if (helping) this.helpT += dt; G.hintT = 0;
    // Feet only when it is about feet: nobody should end up behind a stall while they learn to look.
    if (id === 'walk' && trying) this.home = null; else { this.home ||= [p.x, p.z]; [p.x, p.z] = this.home; }
    if (C.state === 'praise' && this.base !== undefined && id !== 'walk') p.yaw += wrap(this.base - p.yaw) * Math.min(1, dt * 4); // between two steps you are turned back to where there is room
    // balloon: starts where you can see it, floats off to the side
    const b = this.bal; if (b) { const u = cl((t - b.born) / 1.1, 0, 1), k = ease(u); let y = mix(b.y0, b.y1, k); if (helping) y += wrap(p.yaw - y) * cl(this.helpT / 1.1, 0, 1); const [x, z] = ahead(p, y, mix(3.2, b.dist, k)); b.o.position.set(x, 1.75 + 0.14 * Math.sin(t * 2.6), z); b.o.rotation.set(0.06 * Math.sin(t * 2), Math.atan2(p.x - x, p.z - z), 0.12 * Math.sin(t * 2.2)); b.o.scale.setScalar(Math.min(1.12, 0.2 + u * 2)); this.gap = wrap(p.yaw - y); const near = Math.abs(this.gap) < (u < 1 ? 0 : 0.24); this.held = near ? this.held + dt : 0; b.o.scale.multiplyScalar(1 + Math.min(0.5, this.held * 2.4)); if (trying && this.held > 0.2) this.popBalloon(); }
    if (this.ducks) { const cam = this.W.cam, c = G.cross || { x: 0, y: 0 }, asp = cam.aspect; let best = null, bd = 0.24; for (const q of this.ducks) { if (q.dead) continue; const u = cl((t - q.born) / 0.45, 0, 1); q.wob = Math.max(0, (q.wob || 0) - dt * 5); q.o.scale.setScalar(u < 1 ? ease(u) * 1.15 : 1 + 0.18 * q.wob); q.o.position.y = q.lift * ease(u) + 0.08 * Math.sin(t * 3 + q.i * 2); q.o.rotation.set(0, Math.atan2(p.x - q.o.position.x, p.z - q.o.position.z) + 0.25 * Math.sin(t * 2 + q.i), 0.5 * q.wob * Math.sin(t * 40)); q.at.copy(q.o.position); q.at.y += 0.55; q.at.project(cam); if (q.at.z > 1 || u < 1) continue; const d = Math.hypot((q.at.x - c.x) * asp, q.at.y - c.y) / Math.max(0.7, Math.min(1.2, asp)); if (d < bd) { bd = d; best = q; } }
      if (trying && this.stepT > 0.55) { const auto = helping ? this.ducks.find((q) => !q.dead) : best; if (auto && !(this.shotT > t)) { this.shotT = t + 0.13; this.app.audio.fx('popper'); this.beam(auto); this.hitDuck(auto); } } }
    if (this.cake && !this.cake.dead) { const q = this.cake, u = cl((t - q.born) / 0.5, 0, 1); q.o.scale.setScalar(ease(u)); q.cake.rotation.y = t * 1.6; q.cake.position.y = 0.55 + 0.12 * Math.sin(t * 3); q.o.children.at(-1).material.uniforms.t.value = t; const dx = q.o.position.x - p.x, dz = q.o.position.z - p.z, d = Math.hypot(dx, dz) || 1; if (helping) { const k = Math.min(1, dt * 3.4); q.o.position.x -= dx * k; q.o.position.z -= dz * k; } if (trying && d < 1.7 && this.stepT > 0.5) this.eatCake(); }
    if (id === 'magic' && C.state === 'try' && this.R.spells && H?.both && H.spent && this.stepT > 0.4) { if (!(this.castT > t)) { this.castT = t + 0.6; this.later(140, () => this.R.spells && G.magicNext?.()); } } // if the game itself does not listen for two hands yet
    if (id === 'punch' && C.state === 'try' && this.stepT > 3) { const m = [...this.R.mon.values()][0]; if (!m) this.setup(); }
    this.coach(dt);
  }
  /** Something flies from your blaster to what you aim at. */
  beam(q) { try { const n = this.G.next; this.G.next = 0; this.bang(); if (this.G.next !== n) return; } catch {} const p = this.G.me, [x, z] = ahead(p, p.yaw - 0.35, 0.8), a = q.o.position; try { this.G.fx?.beam?.(x, 1.25, z, a.x, a.y + 0.5, a.z, '#ffc91f', 0.05, 0.1); this.G.recoil = 1; } catch {} }
  /** The coach trots along so that you always see them, a little to one side. */
  coach(dt) {
    const { co, G, C, x, t } = this, p = G.me, id = C.state === 'try' || C.state === 'help' ? C.id : '', big = this.bigK ? 1 : 0, W = this.W.cam.aspect, s = id === 'look' ? this.d * this.side() * 0.35 : Math.min(0.5, this.half() * (id === 'hand' || id === 'punch' || id === 'walk' ? 0.72 : id === 'magic' ? 0.66 : 0.3)), want = p.yaw + s, turnK = 1 - Math.exp(-dt * (id === 'look' ? 2.6 : 5)); this.coY += wrap(want - this.coY) * turnK; const pose = demo(this.joy > 0 ? 'joy' : id || 'rest', t, this.d, 0, x); this.joy = Math.max(0, this.joy - dt);
    const D = (this.joy > 0 ? 4.1 : id === 'hand' || id === 'punch' || id === 'magic' || id === 'walk' ? 3.7 : 3.3) - big * 0.7 - x.near * 0.9 + (W < 0.8 ? 0.1 : 0); this.coD += (D - this.coD) * Math.min(1, dt * 7); let [cx, cz, got] = spot(p, this.coY, this.coD, G.open, 0.4, 1.5); for (let i = 1; got < 2.5 && i < 9; i++) { const q = spot(p, this.coY + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.3, this.coD, G.open, 0.4, 1.5); if (q[2] > got) [cx, cz, got] = q; } const r = co.root, ox = r.position.x, oz = r.position.z; r.position.x = this.placed ? mix(ox, cx, Math.min(1, dt * 14)) : cx; r.position.z = this.placed ? mix(oz, cz, Math.min(1, dt * 14)) : cz; this.placed = true; const v = Math.hypot(r.position.x - ox, r.position.z - oz) / Math.max(dt, 0.001); this.trot = (this.trot || 0) + (v - (this.trot || 0)) * Math.min(1, dt * 6);
    if (this.trot > 1.4 && id !== 'walk') { this.feet = (this.feet || 0) + dt * 11; co.walk = this.feet; } else co.walk = undefined; const y = Math.atan2(p.x - r.position.x, p.z - r.position.z); co.yaw = r.rotation.y + wrap(y - r.rotation.y); if (!co.tum) co.body.rotation.set(x.tip, 0, x.roll); co.groove = id ? 0 : 0.5; co.setPose(pose); co.update(dt, G.beat || t * 2);
  }
  ringFrame(dt) {
    const { C, G, R, x, t } = this, id = C.id, on = C.state === 'try', f = G.f[1], me = G.f[0], cam = this.E.way === 'body'; if (C.state === 'praise' || C.state === 'end' || !this.live) { f.show = null; return; }
    if (on && (id === 'block' || id === 'dodge')) { this.swingT -= dt; if (this.swingT <= 0 && !R.swinging) { if (R.swing(id)) this.swingT = 1.6; } f.show = null; return; }
    if (on && id === 'blast' && !C.have) { const M = this.app.tracker.mover, p = R.p[0]; if (cam && !G.legs && M.idle(performance.now()) > 500) { p.ki = Math.min(KI, p.ki + dt * 16); me.ki = Math.max(me.ki, p.ki); } /* sitting close: a rest fills it, as in the match, only quicker */ if (me.ki >= 41) this.good(); }
    // The coach does it on the spot, on and on, until you do.
    const busy = f.act || f.stunT > performance.now(); f.show = !busy && (id === 'box' || id === 'kick' || id === 'blast') ? (id === 'kick' ? null : demo(id, t, 1, id === 'blast' && C.have ? 1 : 0, x)) : null; f.showFoot = 0; if (id === 'kick') { const k = pulse(t, 1.4); f.show = busy ? null : demo('rest', t, 1, 0, x); f.showFoot = busy ? 0 : k; }
  }
  // ---------- words, mirror, fingers and keys ----------
  show(dt = 0) {
    const { C, E, app, t } = this, id = C.id, way = E.way, trying = C.state === 'try', T = app.tracker, cam = way === 'cam' || way === 'body', S = this.$; if (!this.live) return; if (trying) this.tell();
    const st = trying && cam ? this.state(id) : null, k = id === 'blast' ? C.have : 0; if (trying && !(this.sayT > 0)) { const why = st && this.stepT > 2 && this.stepT % 4 > 2.1 ? tip(id, way, st) : ''; this.word(why || words(id, way, this.d, k, !!this.G.legs), why ? 'tip' : ''); }
    S.dir.classList.toggle('on', trying && id === 'look' && !!this.bal); S.dir.classList.toggle('l', this.d < 0);
    // the mirror, only while there is a camera
    const m = T.state === 'on' && (cam || E.lost) && C.state !== 'end'; S.mir.classList.toggle('on', m); if (m && (this.mirT = (this.mirT || 0) + dt) > 0.03) { this.mirT = 0; this.mirror.draw(this.reflect(id, trying)); }
    const u = !trying ? (C.state === 'praise' ? 1 : 0) : id === 'look' ? 1 - cl(Math.abs(this.gap ?? 1) / 1, 0, 1) : id === 'hand' ? C.have / C.n : id === 'walk' && this.cake ? 1 - cl((Math.hypot(this.cake.o.position.x - this.G.me.x, this.cake.o.position.z - this.G.me.z) - 1.7) / Math.max(1, this.walk0 - 1.7), 0, 1) : id === 'blast' ? cl(this.G.f[0].ki / 40, 0, 1) : C.have / Math.max(1, C.n); S.bar.style.transform = `scaleX(${u.toFixed(2)})`;
    this.finger(id, way, trying, k); void t;
  }
  /** Is the room too dark? Eight by eight dots of the picture, on this device, thrown away at once. */
  dark() { const v = this.app.tracker.video, now = this.t; if (!v?.videoWidth || now < (this.darkT || 0)) return this.darkV || false; this.darkT = now + 1; try { const c = (this.dk ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 })).getContext('2d', { willReadFrequently: true }); c.drawImage(v, 0, 0, 8, 8); const d = c.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1; this.darkV = s / 64 < 42; } catch { this.darkV = false; } return this.darkV; }
  /** What the camera understands right now, for the tips. */
  state(id) { const T = this.app.tracker, f = T.head?.ok ? T.head.face || T.head.place : null, l = (T.hands?.all || []).filter((h) => performance.now() - h.at < 400); void id; return { dark: this.dark(), face: f ? f.s * 24 : 0, turn: T.head?.turn || 0, lean: T.head?.lean || 0, dir: this.d, hands: l.map((h) => ({ y: f ? (h.y - f.y) / (f.s * 14) : 0, fist: h.fist })), both: !!T.hands?.both, body: T.health.state === 'seeing', left: performance.now() - (this.leftT ?? -1e9) < 2500, low: !!this.G.legs, k: this.C.have, trying: true }; }
  reflect(id, trying) {
    const T = this.app.tracker, v = T.video, a = v?.videoWidth ? v.videoWidth / v.videoHeight : 1.333, f = T.head?.ok ? T.head.face || T.head.place : null, now = performance.now(), want = {}; if (trying) { if (id === 'look') want.dx = this.d; if (id === 'walk') want.near = 1; if (id === 'hand') want.hands = [[21, -8]]; if (id === 'magic') want.hands = [[-22, -8], [22, -8]]; if (id === 'dodge') want.swipe = 1; if (id === 'box' || (id === 'blast' && this.C.have)) want.near = 1; if (id === 'block' || (id === 'blast' && !this.C.have)) want.grip = 1; }
    return { a, t: this.t, big: !this.fair && !T.lm, ok: this.C.state === 'praise', body: this.E.way === 'body' && T.lm ? T.lm.map((p) => ({ x: (1 - p.x) * a, y: 1 - p.y, v: p.visibility ?? 1 })) : null, face: f ? { x: f.x, y: f.y, s: f.s, turn: cl((T.head.raw?.yaw ?? T.head.turn * 25) / 28, -1, 1), nod: cl((T.head.raw?.pitch ?? 0) / 25, -1, 1) } : null, hands: (T.hands?.all || []).filter((h) => now - h.at < 400), want };
  }
  /** A finger that does it on the glass, or the key that does it, bouncing. */
  finger(id, way, trying, k) {
    const { ghost, key } = this.$, e = key; const on = trying && way === 'key'; e.classList.toggle('on', on); if (on) { const n = `${id}${id === 'look' ? this.d : ''}${k}`; if (this.picked !== n) { this.picked = n; e.innerHTML = keyPic(id, this.d, k); } }
    const g = trying && way === 'touch' && !(this.E.tapT > TAPS && id !== 'look'); ghost.classList.toggle('on', g); const q = { punch: '.ar-b.punch,.ar-punch', magic: '.ar-b.magic,.ar-magic', box: '.ft-pad.punch', block: '.ft-pad.block', dodge: '.ft-pad.step', kick: '.ft-pad.kick', blast: '.ft-pad.power' }[id], b = q && this.app.hud.querySelector(q); if (this.lit !== b) { this.lit?.classList.remove('tr-lit'); this.lit = b; } b?.classList.toggle('tr-lit', trying); if (!g) return; const w = innerWidth, h = innerHeight, u = (this.t % 1.3) / 1.3, s = ease(cl(u / 0.6, 0, 1)), F = Math.min(110, w * 0.24); let x, y, z = 1;
    if (b) { const r = b.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; z = id === 'block' || (id === 'blast' && !k) ? (u < 0.15 ? 1.2 : 0.95) : 1 + 0.35 * Math.abs(Math.cos(u * 6.28)); } else if (id === 'walk') { x = w * 0.2; y = h * 0.82 - s * Math.min(110, h * 0.18); } else { x = w * 0.66 + (id === 'look' ? this.d * (s - 0.5) * w * 0.3 : Math.sin(this.t * 2.4) * w * 0.13); y = h * 0.7; }
    ghost.style.transform = `translate(${(x - F * 0.42).toFixed(1)}px,${(y - F * 0.12).toFixed(1)}px) scale(${z.toFixed(3)})`; ghost.style.opacity = u > 0.85 && !b ? 0 : 1;
  }
}
const TAPS = 4.2, place = {}, stageOf = (open) => { const k = open.join(); return (place[k] ||= stage(open)); };
