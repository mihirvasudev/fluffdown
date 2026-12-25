import * as THREE from 'three';
import { Avatar, mesh, grp, ball, tor, PAPER } from './avatar.js';
import { outline } from './ink.js';
import { Ribbon } from './fx.js';
import { Lane, HUE } from './lane.js';
import { groove, windUp } from './groove.js';
import { buzz, isPhone } from './phone.js';
import { oops } from './oops.js';
import { verdict } from './drama.js';
import { PALETTES } from './world.js';
import { Pic } from './guidepics.js';
import { Lesson, wayOf, gradeTap, gradeBody, handsUp, swingDir, nextBeat, seen, TAP } from './guidesteps.js';
import { SONGS } from '../shared/songs.js';
import { movePose, restPose, setArm } from '../shared/pose.js';
import './dance.css'; import './guide.css';

const V = (x, y, z) => new THREE.Vector3(x, y, z), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), mix = (a, b, k) => a + (b - a) * k, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const KEYS = { ArrowLeft: ['left', 0], ArrowUp: ['up', 90], ArrowDown: ['down', 270], ArrowRight: ['right', 180] }, MINE = '#ffd21f', FLUMP = '#ff7ab8';
const arrowSvg = (k) => `<svg viewBox="0 0 24 24" style="transform:rotate(${KEYS[k][1]}deg)"><path d="M10.5 4.5 3.5 12l7 7.5M4.5 12H20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** Coach Flump: a frog with a moustache, a headband and far too much confidence. */
const COACH = { species: 3, build: 1, c1: 3, c2: 2, pattern: 1, eyes: 0, hat: 6, face: 4, top: 0, c3: 0, legs: 1, c4: 7, back: 0 };
const PRAISE = { pose: 'Whoa!', beat: 'Perfect!', super: 'Boom!', swing: 'Whoa!', aim: 'Boom!', rally: 'Unreal!' }, CHEER = { pose: 'whoa', beat: 'perfect', super: 'super', swing: 'whoa', aim: 'boom', rally: 'unreal' };
const MOVES_ = [['sun', 'ArrowUp'], ['plane', 'ArrowLeft'], ['cactus', 'ArrowRight'], ['sky', 'ArrowUp'], ['frog', 'ArrowDown'], ['plane', 'ArrowLeft'], ['cactus', 'ArrowRight'], ['sky', 'ArrowUp']];

function paddle(c1, c2) { const g = grp(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 40).rotateX(Math.PI / 2), c1, 0, 0.6), mesh(tor(0.33, 0.055, 44), c2, 0, 0.6), mesh(new THREE.CapsuleGeometry(0.05, 0.2, 6, 14), PAPER, 0, 0.16)); return outline(g); }
/** The whistle he never stops wearing. */
function whistle() { const g = grp(mesh(tor(0.2, 0.022, 26).rotateX(1.2), '#2f6df0', 0, 0.5, 0.05), mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 20).rotateZ(Math.PI / 2), '#ffc91f', 0, 0.27, 0.3), mesh(new THREE.BoxGeometry(0.07, 0.055, 0.14), '#ffc91f', 0, 0.31, 0.38)); return outline(g); }
const ready = (t) => { const p = restPose(); setArm(p, 0, 40, 100 + 6 * Math.sin(t * 3)); setArm(p, 6, 40, 100 - 6 * Math.sin(t * 3)); p[5] = p[11] = 0.8; p[31] = -0.12; return p; };
const party = (t) => { const p = restPose(); setArm(p, 0, 150 + 20 * Math.sin(t * 12), 160); setArm(p, 6, 150 - 20 * Math.sin(t * 12), 160); p[32] = p[33] = 2; return p; };

/** Learn by doing: Coach Flump shows one thing, you copy it, everything explodes, next. Runs on top of whatever was on screen and puts it all back. */
export class Guide {
  static needed(game) { return seen.needed(game); }
  static reset(game) { seen.reset(game); }
  constructor(app, game) { Object.assign(this, { app, W: app.world, game, L: new Lesson(game), t: 0, live: false, way: '', tapAt: -9e9, link: { local: true, bot: true, send() {}, now: () => performance.now() }, over: false }); }
  /** Resolves when the lesson is finished or skipped, with the old scene back in place. */
  run() { return (this.running ||= new Promise((ok) => { this.finish_ = ok; this.start(); })); }
  async start() {
    const calm = this.W.calm; this.layer(); this.app.audio.fx('whoosh'); this.iris(true); await wait(calm ? 160 : 400); if (this.gone) return;
    try { this.enter(); } catch (e) { oops(e); return this.leave(true); } await wait(90); if (this.gone) return; this.iris(false); await wait(calm ? 100 : 250); if (this.gone) return; this.dropIn = 0; await wait(1250); if (this.gone || this.L.state === 'over') return; this.live = true; this.on(this.L.begin()[0]);
  }
  // ---------- what is on the glass ----------
  layer() {
    const d = this.el = document.createElement('div'); d.className = `guide dg g-${this.game}`; d.tabIndex = -1; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', `How to play ${this.game}`);
    d.innerHTML = `<div class="g-hud"><svg class="g-lead" aria-hidden="true"><path class="o"/><path class="i"/><path class="h"/></svg><div class="lane hide" aria-hidden="true"></div><div class="g-tag" aria-hidden="true">Coach Flump</div><div class="g-stars" aria-hidden="true">${this.L.plan.map(() => '<i></i>').join('')}</div><h2 class="g-say" aria-hidden="true"></h2><div class="g-pic" aria-hidden="true"></div>
      <button class="charge" tabindex="-1"><i></i><span>Super</span></button><div class="pad">${Object.keys(KEYS).map((k) => `<button data-k="${k}" tabindex="-1" aria-label="${KEYS[k][0]}" style="--c:${HUE[k]}"><i></i>${arrowSvg(k)}</button>`).join('')}</div>
      <svg class="g-arrow" viewBox="-40 -100 80 104" aria-hidden="true"><path d="M-14-94h28v48h22L0 0l-36-46h22Z"/></svg><div class="g-end" aria-hidden="true"></div></div><p class="g-sr" aria-live="assertive"></p><div class="g-iris" aria-hidden="true"></div><button class="btn g-skip">Skip<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7ZM13 5l8 7-8 7Z" fill="currentColor"/></svg></button>`;
    const q = (s) => d.querySelector(s); this.$ = { hud: q('.g-hud'), lane: q('.lane'), tag: q('.g-tag'), stars: [...d.querySelectorAll('.g-stars i')], say: q('.g-say'), pic: q('.g-pic'), charge: q('.charge'), arrow: q('.g-arrow'), end: q('.g-end'), sr: q('.g-sr'), iris: q('.g-iris'), lead: [...d.querySelectorAll('.g-lead path')] }; this.keys = Object.fromEntries([...d.querySelectorAll('.pad button')].map((b) => [b.dataset.k, b]));
    this.focus = document.activeElement; document.body.append(d); this.shut = ['#ui', '#hud', '#game-ui'].map((s) => document.querySelector(s)).filter((e) => e && !e.inert); this.shut.forEach((e) => { e.inert = true; }); d.focus({ preventScroll: true }); this.pic = new Pic(this.$.pic);
    q('.g-skip').onclick = () => this.skip(); this.$.charge.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.touched(e); this.super(); });
    d.querySelectorAll('.pad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); this.touched(e); this.press(b.dataset.k); }));
    // Everything below the guide is asleep: keys and swipes stop here.
    this.ev = { kd: (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; const on = document.activeElement, onSkip = on === q('.g-skip'); e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); return this.skip(); } if (e.key === 'Tab') { e.preventDefault(); const l = [d, ...document.querySelectorAll('.camcard button,.camsign,.camsw.less'), q('.g-skip')]; l[(l.indexOf(on) + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); return; } if (onSkip && (e.key === ' ' || e.key === 'Enter')) return; if (!KEYS[e.key] && e.key !== ' ') return; e.preventDefault(); if (!e.repeat) this.key(e.key); }, ku: (e) => { if (KEYS[e.key]) e.stopImmediatePropagation(); },
      dn: (e) => { e.stopPropagation(); this.p0 = e.target.closest('button') ? null : [e.clientX, e.clientY]; }, up: (e) => { e.stopPropagation(); const p = this.p0; this.p0 = null; if (!p) return; const dx = e.clientX - p[0], dy = p[1] - e.clientY, l = Math.hypot(dx, dy); if (this.game !== 'tennis') return; this.touched(e); this.swing({ vx: l < 20 ? 0 : dx / l, vy: l < 20 ? 0.01 : dy / l }); } };
    addEventListener('keydown', this.ev.kd, true); addEventListener('keyup', this.ev.ku, true); d.addEventListener('pointerdown', this.ev.dn); d.addEventListener('pointerup', this.ev.up);
  }
  touched(e) { this.tapAt = performance.now(); this.tapWay = !e || e.pointerType === 'mouse' && !isPhone ? 'key' : 'touch'; this.app.audio.unlock(); }
  key(k) { this.touched(); if (this.game === 'tennis') return this.swing(k === ' ' ? { vx: 0, vy: 0.01 } : { vx: k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, vy: k === 'ArrowUp' ? 1 : k === 'ArrowDown' ? -1 : 0 }); if (k === ' ') this.super(); else this.press(k); }
  /** A big round of sunshine closes over the screen, and opens again on the next scene. */
  iris(shut) { const e = this.$.iris; if (this.W.calm) { e.style.clipPath = 'none'; e.style.opacity = shut ? 1 : 0; return; } const at = shut ? '50% 55%' : '92% 4%'; e.animate(shut ? [{ clipPath: `circle(0% at ${at})` }, { clipPath: `circle(80% at ${at})` }] : [{ clipPath: `circle(150% at ${at})` }, { clipPath: `circle(0% at ${at})` }], { duration: shut ? 330 : 420, easing: shut ? 'cubic-bezier(.4,0,.8,.6)' : 'cubic-bezier(.3,.5,.4,1)', fill: 'forwards' }); }
  // ---------- moving in and out ----------
  enter() {
    const { app, W } = this, base = new Set([W.dance, W.court, W.train, W.townG, W.fair?.T, W.ringG]), host = this.host = app.town || app.game || null; this.audioWas = app.audio.playing && { id: app.audio.playing.id, mode: app.audio.playing.mode, at: performance.now() - (app.audio.c.currentTime - app.audio.playing.t0) * 1000 };
    this.was = { mode: W.mode, pal: Object.keys(PALETTES).find((k) => PALETTES[k] === W.pal) || 'peach', hype: W.hype, lines: W.lines, fp: W.fp, cam: [W.camPos.toArray(), W.camLook.toArray(), W.camEase, W.fov], calm: W.u.uCalm.value, app: app.mode, swing: app.tracker.onSwing, bare: app.tracker.bare, playing: document.body.classList.contains('playing'), cam_: document.body.classList.contains('cammode'), awake: app.town };
    this.hid = W.scene.children.filter((o) => o.isGroup && o.visible && !base.has(o)); this.hid.forEach((o) => { o.visible = false; });
    // Whatever drives the picture now hands over the wheel, and gets it back afterwards.
    this.mine = (dt) => this.update(dt); if (host) host.update = this.mine; else app.game = this; app.mode = 'game'; document.body.classList.add('guiding', 'playing'); document.body.classList.remove('cammode'); if (this.was.bare) app.tracker.hold(false);
    const D = this.game === 'dance'; W.setMode(D ? 'dance' : 'tennis'); W.hype = 0.15; W.lines = 0; this.g = new THREE.Group(); W.scene.add(this.g); const o = { mode: D ? 'mirror' : 'real' }; this.av = [new Avatar(app.profile.look, o), new Avatar(COACH, o)]; this.av.forEach((a) => this.g.add(a.root)); this.av[1].torso.add(whistle()); this.kick = 0; this.face = 0; this.dropIn = -1; this.pops = 0; this.picks = null;
    D ? this.danceIn() : this.tennisIn(); this.place(); W.cut(); this.sees();
  }
  /** Put everything back exactly as it was. `quick`: something else took the screen over, so leave the world alone. */
  leave(quick) {
    if (this.gone) return; this.gone = true; const { app, W, was } = this; clearTimeout(this.sayT); this.lane?.dispose(); if (this.ev) { removeEventListener('keydown', this.ev.kd, true); removeEventListener('keyup', this.ev.ku, true); } this.shut?.forEach((e) => { e.inert = false; });
    if (this.g) { W.scene.remove(this.g); this.av?.forEach((a) => a.dispose()); for (const r of this.rib || []) { r.g.dispose(); r.mat.dispose(); } this.g.traverse((o) => { if (o.isMesh && !o.userData.hull) { o.geometry.dispose(); if (o.userData.own) o.material.dispose(); } }); }
    if (this.host && this.host.update === this.mine) delete this.host.update; this.hid?.forEach((o) => { o.visible = true; });
    if (was) {
      if (app.game === this) app.game = null; document.body.classList.remove('guiding'); if (app.tracker.onSwing === this.onSwing) app.tracker.onSwing = was.swing; if (this.game === 'dance') W.calmStage(false);
      if (!quick) { document.body.classList.toggle('playing', was.playing); document.body.classList.toggle('cammode', was.cam_); app.mode = was.app; W.setPalette(was.pal); W.setMode(was.mode); W.fp = was.fp; W.hype = was.hype; W.lines = was.lines; W.u.uCalm.value = was.calm; W.aim(...was.cam); W.cut(); if (was.bare) app.tracker.hold(true); const A = this.audioWas; if (A) app.audio.play(A.id, A.at, A.mode); else app.audio.stop(); }
    }
    document.querySelectorAll('#pops .verdict,#pops .edge').forEach((e) => e.remove());
  }
  skip() { if (this.L.state === 'over') return; this.L.skip(); this.app.audio.fx('back'); this.close(); }
  async close() {
    if (this.closing) return; this.closing = true; this.live = false; seen.done(this.game); const calm = this.W.calm; this.iris(true); await wait(calm ? 160 : 340); if (!this.gone) this.leave(); this.$.hud.remove(); this.el.querySelector('.g-skip').remove(); this.el.style.pointerEvents = 'none'; try { this.focus?.focus?.({ preventScroll: true }); } catch {} this.finish_(); await wait(60); this.iris(false); setTimeout(() => this.el.remove(), 480);
  }
  /** A match or another screen started by itself: get out of the way at once. */
  bail() { if (this.closing) return; this.closing = true; this.L.skip(); this.leave(true); this.el.remove(); this.finish_(); }
  dispose() { if (!this.gone) this.bail(); }
  stop() { this.dispose(); }
  // The app may talk to us as if we were a match (when nothing else was running): nothing to do.
  msg() {} finish() {}
  // ---------- the lesson ----------
  on(e) {
    const { L, app } = this; if (e === 'try') { this.stars(); this.card = 0; this.big(false); this.game === 'dance' ? this.danceStep() : this.tennisStep(); this.words(); }
    if (e === 'hint') { this.big(true); app.audio.fx('gasp'); this.av[1].hop(3.4); this.words(); }
    if (e === 'help') { this.helped = true; this.show(); this.done(L.state === 'praise' ? 'clear' : 'more', 2); this.helped = false; }
    if (e === 'end') { this.stars(); this.finale(); } if (e === 'over') this.close();
  }
  /** Did it! `q` 1 to 3. */
  win(q = 3) { const r = this.L.good(); if (r) this.done(r, q); }
  done(r, q) {
    const { app, W } = this, id = this.L.id, me = this.av[0], co = this.av[1], end = r === 'clear'; clearTimeout(this.sayT); this.sayT = 0; this.big(false); if (end) this.stars(this.L.i + 1); if (app.tracker.see !== 'body') buzz(25); this.pops++;
    if (this.helped) { if (end) { this.word('Like that!'); app.audio.fx('grade', 2); } else this.words(); return; }
    if (end) { this.word(''); verdict(3, '', PRAISE[id]); app.audio.fx('grade', 3); app.audio.fx('cheer', 0.7); app.audio.say(CHEER[id], true); W.cannon(-4, me.root.position.z); W.cannon(4, me.root.position.z); W.flash(); this.jolt(1.3, 1.8); } else { verdict(q, '', id === 'aim' ? 'Moonball!' : ['', 'Yes!', 'Great!', 'Perfect!'][q]); app.audio.fx('grade', q); this.jolt(0.3, 0.8); if (this.game === 'tennis') this.word(''); }
    me.setFace('happy', 1.4); co.setFace('happy', 1.4); me.hop(end ? 4 : 2.2); if (end) this.joy = 1; for (const h of me.handW) W.burst(h, end ? 1 : 0.6);
  }
  oops(word) { const { L, app } = this; if (L.state !== 'try' || performance.now() - (this.oopsAt || 0) < 500) return; this.oopsAt = performance.now(); L.bad(); if (this.game === 'dance') { this.word(word); clearTimeout(this.sayT); this.sayT = setTimeout(() => { this.sayT = 0; this.words(); }, 900); } /* nothing red: it takes the place of the line at the top for a moment */ else verdict(0, '', word); app.audio.fx('grade', 0); this.av[1].setFace('oops', 0.9); }
  jolt(shake, punch) { if (this.W.calm) return; this.W.shake = shake; this.W.punch = punch; }
  /** Three words at the very most, and they change with the way you play. */
  words() {
    const { L, way, app } = this, id = L.id, up = L.have ? 'down' : 'up', n = { body: 0, arm: 0, hand: 0, touch: 1, key: 2 }[way], cards = this.cards?.[this.next], k = KEYS[cards?.k]?.[0]; if (L.state !== 'try') return;
    const say = { pose: ['Copy me!', 'Tap it!', 'Press it!'], beat: ['On the beat!', 'On the beat!', 'On the beat!'], super: [way === 'body' ? 'Hands up!' : 'Go super!', 'Go super!', 'Go super!'], swing: ['Green? Swing!', 'Green? Swipe!', 'Green? Press!'], aim: [`Swing ${up}!`, `Swipe ${up}!`, `Press ${up}!`], rally: ['Keep going!', 'Keep going!', 'Keep going!'] }[id][n];
    const sr = { pose: ['Copy the coach’s pose.', `Tap the ${k} arrow.`, `Press the ${k} arrow key.`], beat: ['Strike the pose when the ring closes on the card.', `Tap the ${k} arrow when the ring closes.`, `Press the ${k} arrow key when the ring closes.`], super: [way === 'body' ? 'Put both hands up for your super.' : 'Tap the super button.', 'Tap the super button.', 'Press space for your super.'], swing: ['Swing your arm when the ring turns green.', 'Swipe when the ring turns green.', 'Press an arrow key when the ring turns green.'], aim: [`Swing ${up} when the ring is green.`, `Swipe ${up} when the ring is green.`, `Press the ${up} arrow when the ring is green.`], rally: ['Hit it every time the ring turns green.', 'Swipe every time the ring turns green.', 'Press an arrow every time the ring turns green.'] }[id][n];
    if (!this.sayT) this.word(say); if (this.$.sr.textContent !== sr) this.$.sr.textContent = sr; void app;
  }
  word(t) { const s = this.$.say; if (s.textContent === t) return; s.textContent = t; s.style.setProperty('--n', Math.max(9, t.length)); s.classList.remove('in'); void s.offsetWidth; if (t) s.classList.add('in'); }
  big(on) { this.el.classList.toggle('g-big', on); this.bigNow = on; }
  stars(n = this.L.i) { this.$.stars.forEach((s, i) => { const on = i < n; if (on && !s.classList.contains('on')) this.app.audio.fx('pop'); s.classList.toggle('on', on); s.classList.toggle('now', i === n); }); }
  finale() {
    const { app, W } = this; this.word(''); this.el.classList.add('end'); this.$.sr.textContent = 'You’ve got it! Here comes the match.'; let i = 0; this.$.end.innerHTML = `<i></i><b>${'You’ve got it!'.split(' ').map((w) => `<u>${[...w].map((c) => `<span style="--i:${i++}">${c}</span>`).join('')}</u>`).join(' ')}</b>`;
    app.audio.fx('fanfare'); app.audio.fx('cheer', 1); W.rain(300); W.cannon(-4); W.cannon(4); W.flash(); W.hype = 1; this.jolt(1.4, 2); this.av.forEach((a) => { a.setFace('happy', 9); a.hop(4.6); }); this.$.lane.classList.add('hide'); this.av[0].yaw = 0; // turn round and take a bow
  }
  /** Which way are they playing? Never asked, only noticed. */
  sees() {
    const T = this.app.tracker, tap = performance.now() - this.tapAt < 6000 ? this.tapWay : '', way = wayOf({ see: T.see, palm: !!T.hand?.p, phone: isPhone, tapped: tap }); if (way === this.way) return; this.way = way; for (const w of ['body', 'arm', 'hand', 'touch', 'key']) this.el.classList.toggle(`w-${w}`, w === way);
    this.el.classList.toggle('body', way === 'body'); document.body.classList.toggle('cammode', T.see === 'body'); this.lane?.layout(); if (this.live) this.words();
  }
  // ---------- dance ----------
  danceIn() {
    const { app, W } = this, S = this.S = SONGS[app.song] || SONGS[0]; W.setPalette(S.id); W.calmStage(true); this.av.forEach((a, i) => a.sticker(i ? FLUMP : MINE, i ? 0.06 : 0.075));
    this.pads = [MINE, FLUMP].map((c, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(i ? 1.05 : 1.15, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(r>.92||(r<.74&&r>.68)?vec3(.01,.006,.014):c*(r<.68?.72:1.),1.);}' })); m.userData.own = true; this.g.add(m); return m; });
    this.rib = [MINE, FLUMP].flatMap((c, i) => [0, 1].map((h) => { const r = new Ribbon(h ? '#fff1d6' : c, 0.15); this.g.add(r.mesh); return r; }));
    this.spb = 60 / S.bpm; this.t0 = performance.now() - 15.5 * this.spb * 1000; app.audio.play(S.id, this.t0); // straight to where the drums come in
    this.cards = MOVES_.map(([m, k], i) => ({ b: i ? 1e6 + i * 40 : 0, m, k, i })); this.next = 0; this.lane = new Lane(app, this.$.lane, this.cards, arrowSvg); this.key_ = null; this.charge = 0; this.bestS = this.bestA = 0;
  }
  beat() { return (performance.now() - this.t0) / 1000 / this.spb; }
  danceStep() {
    const id = this.L.id; this.stepT = 0; this.held = 0; if (id === 'pose') { this.next = 0; this.cards[0].b = this.beat(); }
    if (id === 'beat') this.deal(1); if (id === 'super') { this.charge = 0.01; this.app.audio.say('superup', true); }
  }
  /** The next card, on a beat you have time to get ready for. */
  deal(i) { if (i >= this.cards.length) i = 1; this.next = i; this.bestS = this.bestA = 0; this.cards[i].b = nextBeat(this.beat()); if (this.cards[i + 1]) this.cards[i + 1].b = 1e6; this.words(); }
  strike(m, beats = 1.3) { this.key_ = { p: movePose(m), until: this.beat() + beats }; }
  press(k) {
    if (this.game !== 'dance' || !this.live || this.L.state !== 'try') return; const c = this.cards[this.next], id = this.L.id; if (id === 'super') return this.strike('noodle', 0.7);
    if (id === 'pose') { this.strike(k === c.k ? c.m : 'noodle', 1.6); if (k === c.k) { this.lane.hit(0, 3, 0); this.off = true; this.win(); } else this.oops('Not that one!'); return; }
    const err = (this.beat() - c.b) * this.spb; if (Math.abs(err) > TAP) { if (k === c.k && err < 0) { this.early = c; this.app.audio.toy('creak', { vol: 0.35 }); } return; } /* too early is never wrong: wound up now, done on the beat */ this.strike(k === c.k ? c.m : 'noodle'); this.judge(gradeTap(err, k === c.k));
  }
  judge(q) { const i = this.next; this.lane.hit(i, q, 0); if (!q) { this.av[0].tumble(0.6, false, 1); this.oops('Whoops!'); this.app.audio.flinch(); } else this.win(q); if (this.L.state === 'try') this.deal(i + 1); else this.off = true; }
  super() {
    if (this.game !== 'dance' || !this.live || this.L.id !== 'super' || this.L.state !== 'try' || this.charge < 1) return; this.boom(); this.win();
  }
  boom() { const { app, W } = this, co = this.av[1]; this.charge = 0; this.strike('sky', 2); app.audio.fx('super'); co.effect(['bighead', 'balloon', 'noodle'][Math.floor(Math.random() * 3)], 4); co.setFace('wow', 2); W.wave(this.av[0].root.position.x, 1, 1); W.lines = 1; this.lineT = 0.8; W.burst(co.headWorld(), 2); }
  danceTick(dt) {
    const { app, L, W } = this, T = app.tracker, beat = this.beat(), [me, co] = this.av, tapping = performance.now() - this.tapAt < 6000, body = T.see === 'body' && !tapping, arm = T.see === 'arm' && !tapping, c = this.cards[this.next], on = this.live && L.state === 'try', id = L.id; this.stepT += dt;
    // you: exactly what the battle shows
    let p; if (id === 'beat' && this.early === c) p = windUp(c.m, cl(1 - (c.b - beat) / 1.9, 0, 1), W.calm ? 0 : this.t); else if (this.key_ && beat < this.key_.until) p = this.key_.p; else if (L.state === 'end') p = party(this.t); else if (T.see === 'body' && T.ok) p = T.pose; else { p = groove(beat); if (arm) for (const s of [0, 1]) if (T.act[s] > 0.6) for (let k = 0; k < (T.fore[s] ? 6 : 3); k++) p[s * 6 + k] = T.pose[s * 6 + k]; } me.setPose(p);
    // Coach Flump: shows the move again and again, then waits for you, not very patiently
    let q = groove(beat); if (this.dropIn >= 0) q = party(this.t); else if (L.state !== 'try') q = party(this.t + 0.3); else if (id === 'pose' && (beat % 4 < 2.9 || this.bigNow)) q = movePose(c.m); else if (id === 'beat' && beat > c.b - 0.45 && beat < c.b + 1.2) q = movePose(c.m); else if (id === 'super' && (this.way === 'body' || this.bigNow) && beat % 2 < 1.4) q = movePose('sky'); co.setPose(q);
    if (on && id === 'pose') {
      if (body && T.ok) { this.held = gradeBody(T.pose, c.m) >= 2 ? this.held + dt : 0; if (this.held > 0.16 && this.stepT > 0.5) { this.lane.hit(0, 3, 0); this.off = true; this.win(); } }
      else if (arm && this.stepT > 0.9) { const a = T.arm(c.m); if (a >= 2 || (a && this.stepT > 2.4)) { this.strike(c.m, 1.6); this.lane.hit(0, 3, 0); this.off = true; this.win(); } }
    }
    if (on && id === 'beat') { const d = (beat - c.b) * this.spb, s = d - 0.1; // the camera sees you a moment late
      if (this.early === c) { if (d >= 0) { this.early = null; this.strike(c.m); this.judge(1); } }
      else if (body) { if (s > -0.24) this.bestS = Math.max(this.bestS, T.ok ? gradeBody(T.pose, c.m) : 0); if ((s > 0.02 && this.bestS === 3) || s > 0.34) this.judge(this.bestS); }
      else if (arm) { if (s > -0.26) this.bestA = Math.max(this.bestA, T.arm(c.m)); if ((s > 0.02 && this.bestA === 3) || s > 0.3) { if (this.bestA) this.strike(c.m); this.judge(this.bestA); } }
      else if (d > TAP + 0.01) this.judge(0); }
    if (on && id === 'super') { this.charge = Math.min(1, this.charge + dt * 1.7); if (this.charge >= 1 && body && handsUp(p)) { if ((this.held += dt) > 0.3) this.super(); } else this.held = 0; }
    this.$.charge.style.setProperty('--c', this.charge); this.$.charge.classList.toggle('full', this.charge > 0); this.$.charge.classList.toggle('hot', this.charge >= 1); const w = this.charge < 1 ? 'Super' : this.way === 'body' ? 'Hands up!' : isPhone && this.way !== 'key' ? 'Tap me!' : 'Press space!'; if (this.chT !== w) this.chT = this.$.charge.lastElementChild.textContent = w; this.lineT = Math.max(0, (this.lineT || 0) - dt); W.lines = this.lineT ? 1 : 0;
    const lane = on && (id === 'pose' || id === 'beat'); if (lane) this.off = false; this.lane.update(id === 'pose' ? Math.max(beat, c.b + 0.01) : beat, lane && !this.off, this.next);
    const d = c.b - beat, k = lane && (id === 'pose' || d < 1.9) ? c.k : ''; if (k !== this.want) { this.keys[this.want]?.classList.remove('want'); this.keys[k]?.classList.add('want'); this.want = k; } this.keys[k]?.style.setProperty('--p', id === 'pose' ? 0.5 + 0.5 * Math.sin(this.t * 7) : cl(1 - d / 1.9, 0, 1).toFixed(3));
    this.av.forEach((a, i) => { [0, 1].forEach((h) => this.rib[i * 2 + h].update(a.handW[h], Math.min(1, a.energy * 1.3), W.cam, dt)); }); this.pads.forEach((m, i) => m.position.set(this.av[i].root.position.x, 0.02, this.av[i].root.position.z));
    return beat;
  }
  // ---------- tennis ----------
  tennisIn() {
    const { app, W } = this; W.setPalette('court'); this.av.forEach((a, i) => { a.yaw = a.root.rotation.y = i ? 0 : Math.PI; a.groove = 0.7; a.arms.forEach((r, k) => r.hand.add(k ? paddle('#2466c9', '#fff1d6') : paddle('#f4402c', '#ffc91f'))); });
    this.ball = grp(mesh(ball(0.2, 28, 20), '#ffe14a')); const seam = mesh(tor(0.198, 0.014, 40), PAPER); seam.rotation.x = 0.7; seam.userData.noInk = true; this.ball.add(seam); outline(this.ball, 0.03); this.g.add(this.ball); this.ball.visible = false;
    const ring = (r0, r1, flat) => { const g = new THREE.RingGeometry(r0, r1, 48), m = new THREE.Mesh(flat ? g.rotateX(-Math.PI / 2) : g, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, depthTest: flat, side: THREE.DoubleSide })); m.userData.own = true; m.visible = false; this.g.add(m); return m; }; this.ring = [ring(0.42, 0.52, true), ring(0.36, 0.45), ring(0.335, 0.475)]; this.ring[2].material.color.set('#1a1220'); this.ring[2].renderOrder = 6; this.ring[1].renderOrder = 7;
    this.rib = [new Ribbon('#eaff5a', 0.22, 30)]; this.g.add(this.rib[0].mesh); this.b = null; this.sw = [null, null]; this.pos_ = V(); app.audio.play('court', performance.now(), 'court'); this.onSwing = (s) => { if (this.live) this.swing(s); }; app.tracker.onSwing = this.onSwing;
  }
  tennisStep() { this.toss = 0.45; }
  hitAt() { const p = this.av[0].root.position; return V(p.x + 0.72, 1.08, p.z - 0.62); }
  from() { const p = this.av[1].root.position; return V(p.x - 0.7, 1.5, p.z + 0.5); }
  /** A slow ball from the coach. It bounces once and arrives right where you can reach it. */
  serve() { this.b = { by: 1, u: 0, T: this.L.id === 'rally' ? 1.15 : 1.35, a: this.from(), z: this.hitAt(), h: 1.5, s: 0 }; this.sw[1] = { t: 0, side: -1, dir: 'side' }; this.av[1].setFace('happy', 0.6); this.app.audio.fx('hit', 0.4); this.words(); }
  at(b, o) { const { a, z, h, u } = b; if (b.by) { const F = 0.66; let y; if (u < F) { const k = u / F; y = mix(a.y, 0.2, k) + 4 * h * k * (1 - k); } else { const k = (u - F) / (1 - F); y = mix(0.2, z.y, k) + 1.6 * k * (1 - k); } return o.set(mix(a.x, z.x, u), Math.max(0.2, y), mix(a.z, z.z, u)); } return o.set(mix(a.x, z.x, u), Math.max(0.2, mix(a.y, z.y, u) + 4 * h * u * (1 - u)), mix(a.z, z.z, u)); }
  /** Up, down or across: the same three things the match listens for. */
  swing(s) {
    if (!this.live || this.L.state !== 'try') return; const dir = swingDir(s), b = this.b, id = this.L.id; this.app.audio.fx('whoosh'); this.anim(0, s.vx < 0 ? -1 : 1, dir);
    const want = id === 'aim' ? (this.L.have ? 'down' : 'up') : ''; if (!b || !b.by || b.u < 0.3) return;
    if (b.u < (id === 'rally' ? 0.74 : 0.85)) { if (!want || dir === want) b.early = { dir, side: s.vx < 0 ? -1 : 1 }; return this.word('Wait for green!'); } // as in the match, an early swing is kept and meets the ball when it is there; nobody has failed at anything
    if (want && dir !== want) { b.boing = 0.6; this.app.audio.fx('bonk'); this.W.burst(this.pos_, 0.5); return this.oops('Other way!'); }
    this.strikeBall(id === 'swing' ? 'side' : dir); this.win(b.u > 0.9 ? 3 : 2);
  }
  /** The good bit. Up: into the clouds. Down: a burning smash. Across: right past his moustache. */
  strikeBall(dir) {
    const { app, W } = this, co = this.av[1], c = co.root.position, a = this.at(this.b, V()), last = this.L.id === 'rally' && !this.L.have, S = { up: { z: V(c.x + 0.3, 0.2, c.z - 1.2), h: 7, T: 1.5 }, down: { z: V(c.x - 0.1, 0.25, c.z + 0.35), h: 0.1, T: 0.34 }, side: last ? { z: this.from(), h: 1.3, T: 0.85 } : { z: V(c.x + 1.5, 0.9, c.z - 5), h: 0.7, T: 0.6 } }[dir], back = last && dir === 'side';
    if (last && !back) { S.z = this.from(); S.T = Math.min(S.T, 1.2); } this.b = { by: 0, u: 0, a, ...S, dir, back: last }; app.audio.fx('hit', dir === 'down' ? 1 : 0.7); W.burst(a, dir === 'down' ? 1.7 : 1); if (dir === 'down') { app.audio.fx('fireball'); W.flash(); this.jolt(1.8, 2.4); W.lines = 1; this.lineT = 0.55; } if (dir === 'up') { app.audio.fx('windy'); this.sky = 1.1; }
    this.rib[0].mat.uniforms.c.value.set(dir === 'down' ? '#ff6a2e' : dir === 'up' ? '#7fd8ff' : '#eaff5a'); this.rib[0].w = dir === 'side' ? 0.22 : 0.36; if (!last) co.setFace('wow', 1.4);
  }
  anim(i, side, dir) { this.sw[i] = { t: 0, side, dir }; }
  swingPose(s) { const p = ready(this.t), k = s.t / 0.42, o = s.side > 0 ? 0 : 6, e = k < 0.3 ? k / 0.3 : 1 - (k - 0.3) / 0.7, a = s.dir === 'down' ? [170, 40] : s.dir === 'up' ? [20, 165] : [100, -40], q = cl((k - 0.12) / 0.4, 0, 1), an = mix(a[0], a[1], q); if (k < 0.85) { setArm(p, o, an, an); p[o + 2] = p[o + 5] = 0.3 + Math.sin(q * Math.PI) * 1.1; p[26] = s.side * (0.5 - q) * 0.9; p[24] = s.side * e * 0.18; } return p; }
  tennisTick(dt) {
    const { app, L, W } = this, T = app.tracker, [me, co] = this.av, on = this.live && L.state === 'try', id = L.id, m = this.ball; let b = this.b; let green = false;
    if (on && !b && (this.toss -= dt) <= 0) this.serve();
    if (b) {
      if (b.by) { // time itself waits for you: the ball slows to a hover at the green ring (in the rally it only slows down)
        const left = 1 - b.u, slow = id === 'rally' ? (left < 0.2 && left > -0.12 ? 0.42 : 1) : cl(left * 6 + 0.02, 0, 1), was = b.u; b.u += dt / b.T * slow; if (id !== 'rally') b.u = Math.min(b.u, 0.995); green = left < (id === 'rally' ? 0.2 : 0.1) && on; if (green && !b.told) { b.told = true; app.audio.fx(id === 'rally' ? 'count' : 'slowmo'); }
        if (was < 0.66 && b.u >= 0.66) { app.audio.fx('bounce'); this.at(b, this.pos_); W.wave(this.pos_.x, this.pos_.z); } if (b.u > 1.28) { this.b = null; this.toss = 0.35; if (on) { this.oops('Whoops!'); me.tumble(0.6); } }
      } else { b.u += dt / b.T; if (b.u >= 1 && !b.hit) { b.hit = true; this.land(b); } if (b.u > 1.5) { this.b = null; this.toss = 0.25; } }
      if (green && this.b?.early) { const e = this.b.early; green = false; this.anim(0, e.side, e.dir); this.strikeBall(id === 'swing' ? 'side' : e.dir); this.win(2); }
      if (!L.state.match(/try|praise/)) this.b = null;
    }
    b = this.b; m.visible = !!b; if (b) { this.at(this.b, this.pos_); if (b.by && green && id !== 'rally') this.pos_.y += Math.sin(this.t * 9) * 0.05; if (b.boing > 0) { b.boing -= dt; this.pos_.y += Math.abs(Math.sin(b.boing * 5.2)) * 1.1; } m.position.copy(this.pos_); if (b.hit) m.position.y += (b.u - 1) * 3; m.rotation.x += dt * 9; m.rotation.y += dt * 5; if (b.dir === 'down' && !b.hit) W.sparks.emit({ at: m.position, n: 3, colors: ['#ff6a2e', '#ffd23f', '#f4402c'], size: 0.5, speed: 1.2, life: 0.45 }); if (b.dir === 'up' && !b.hit) W.sparks.emit({ at: m.position, n: 1, colors: ['#7fd8ff', '#ffffff', '#ff8fb8'], size: 0.35, speed: 0.8, life: 0.6 }); }
    this.rib[0].update(m.position, this.b && !(b.by && green && id !== 'rally') ? 1 : 0, W.cam, dt); if (!this.b) this.rib[0].fresh = true;
    const show = !!(this.b?.by && on), left = show ? Math.max(0, 1 - this.b.u) : 0; this.ring.forEach((r, i) => { r.visible = show && (i === 0 || this.b.u > 0.25); if (!show) return; const z = this.b.z, s = (green ? 1.12 + Math.sin(this.t * 12) * 0.07 : 1) + left * 2.6; if (i) { r.position.set(z.x, z.y, z.z); r.quaternion.copy(W.cam.quaternion); r.scale.setScalar(s); } else { r.position.set(z.x, 0.06, z.z); r.scale.setScalar(s); } if (i < 2) r.material.color.set(green ? '#3dff7a' : '#fff1d6'); }); this.green = green;
    const cam = T.see === 'body'; let p = cam && T.ok ? T.pose : ready(this.t); this.sw.forEach((w, i) => { if (w && (w.t += dt) > 0.42) this.sw[i] = null; }); if (this.sw[0]) p = this.swingPose(this.sw[0]); else if (L.state === 'end' || (this.joy > 0 && !cam)) p = party(this.t); if (cam) { p = Float32Array.from(p); p[30] = 0; } me.setPose(p);
    // while the ball hangs there he mimes it for you
    let q = ready(this.t + 1); if (this.sw[1]) q = this.swingPose(this.sw[1]); else if (L.state !== 'try' || !this.live) q = party(this.t + 0.4); else if (green && this.t % 1.1 < 0.5) q = this.swingPose({ t: this.t % 1.1, side: -1, dir: id === 'aim' ? (L.have ? 'down' : 'up') : 'side' }); co.setPose(q); co.look3 = this.b ? cl((m.position.x - co.root.position.x) * 0.4, -1, 1) : 0;
    this.lineT = Math.max(0, (this.lineT || 0) - dt); W.lines = this.lineT ? 1 : 0; this.sky = Math.max(0, (this.sky || 0) - dt); return this.t * 2.03;
  }
  /** What your shot does to Coach Flump. */
  land(b) {
    const { app, W, L } = this, co = this.av[1]; W.wave(b.z.x, b.z.z); if (b.back) { co.setFace('happy', 0.5); this.b = null; if (L.state === 'try') return this.serve(); return; }
    if (b.dir === 'down') { co.tumble(1.1, true); co.setFace('oops', 1.6); W.burst(co.headWorld(), 2); app.audio.fx('bonk'); W.sparks.emit({ at: b.z, n: 26, colors: ['#ff6a2e', '#ffd23f', '#fff1d6'], size: 0.5, speed: 6, life: 0.7, shape: [5, 1] }); } else if (b.dir === 'up') { co.setFace('wow', 1.2); app.audio.fx('bounce'); } else { co.tumble(L.id === 'rally' ? 1.4 : 0.7, L.id === 'rally'); app.audio.fx('groan'); }
  }
  /** Ten seconds and nothing? Your own character simply does it, and on we go. */
  show() { const id = this.L.id, c = this.cards?.[this.next]; if (this.game === 'dance') { if (id === 'super') this.boom(); else { this.strike(c.m, 1.8); this.lane.hit(this.next, 2, 0); if (id === 'beat' && this.L.state === 'try') this.deal(this.next + 1); else this.off = true; } } else { const dir = id === 'aim' ? (this.L.state === 'try' ? 'up' : 'down') : 'side'; this.anim(0, 1, dir); if (this.b?.by) this.strikeBall(dir); } }
  // ---------- every frame ----------
  /** Where everybody stands and how the camera looks at them, for upright, sideways and wide screens. */
  place() {
    const W = this.W, tall = W.tall, [me, co] = this.av, big = this.bigNow ? 1 : 0; this.zoom = mix(this.zoom || 0, big, 0.08);
    if (this.game === 'dance') { const z = this.zoom, A = tall ? [-0.92, 1.3] : [0.15, 1.5], B = tall ? [1.0, 1.0 + z * 0.5] : [2.75, 1.1 + z * 0.6]; me.root.position.set(A[0], 0, A[1]); co.root.position.set(B[0], 0, B[1]); me.root.scale.setScalar(1.08); co.root.scale.setScalar(1.02 + z * 0.16); if (tall) W.aim([0.05, 2.1, 9.4], [0.05, 0.3, 0], 2.4, 42); else W.aim([0.7, 2.1, 9], [0.7, 1.35, 0], 2.4, 42); const d = W.cam.position.distanceTo(W.look); W.calmStage(true, d + 1.6, d + 3.8); return; }
    const up = this.sky > 0 && !W.calm ? Math.min(1, this.sky * 2) : 0; me.root.position.set(tall ? -0.75 : -1.1, 0, 4.7); co.root.position.set((tall ? 0.75 : 1.5) + (this.L.state === 'end' && tall ? 0.35 : 0), 0, -1.7); me.root.scale.setScalar(1); co.root.scale.setScalar(1.28 + this.zoom * 0.12); if (tall) W.aim([0.1, 3.6 + up, 11.6], [0.12, 1.0 + up * 2.6, 0], 3.4, 48); else W.aim([0.4, 2.8 + up, 10.4], [0.4, 1.25 + up * 2.2, 0], 3.4, 42);
  }
  /** Which little picture, and how it moves. */
  picture() {
    const { L, way } = this, id = L.id, c = this.cards?.[this.next], on = this.live && L.state === 'try'; this.$.pic.classList.toggle('on', on && !(id === 'super' && way === 'touch')); if (!on) return;
    if (id === 'super') this.pic.set(way === 'arm' || way === 'hand' ? (isPhone ? 'touch' : 'key') : way, 'star'); else if (this.game === 'dance') this.pic.set(way, 'pose', { move: c.m, dir: KEYS[c.k][0], hue: HUE[c.k] }); else this.pic.set(way, 'swing', { dir: id === 'aim' ? (L.have ? 'down' : 'up') : 'side' }); this.pic.tick(this.t);
  }
  put(e, x, y, turn = 0) { const s = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) rotate(${turn}deg)`; if (e.at !== s) { e.at = s; e.style.transform = s; } }
  /** The arrow to the thing you should look at, the line from the card to the coach, and his name. */
  marks() {
    const { L, W, $, way } = this, [me, co] = this.av, id = L.id, on = this.live && L.state === 'try', hop = W.calm ? 0 : Math.abs(Math.sin(this.t * 6)) * 14; void me;
    const arrow = on && (this.bigNow || (id === 'super' && this.charge >= 1 && way !== 'body')); $.arrow.classList.toggle('on', !!arrow);
    if (arrow) { let x, y; const el = id === 'super' ? (way === 'body' ? null : $.charge) : this.game === 'dance' && way === 'touch' ? this.keys[this.cards[this.next].k] : way === 'key' ? $.pic : null; if (el) { const r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top - 8; } else { [x, y] = W.project(this.game === 'tennis' && this.b ? this.pos_ : co.headWorld()); y -= this.game === 'tennis' && this.b ? 52 : 22; } this.put($.arrow, cl(x, 44, innerWidth - 44), Math.max(120, y) - hop); }
    if (this.dropIn >= 0) { const [x, y] = W.project(co.headWorld()); this.put($.tag, cl(x, 96, innerWidth - 96), Math.max(54, y - 14)); }
    const lead = on && id === 'pose' && this.lane.live.size && !(this.bigNow && innerWidth > innerHeight && !['touch', 'key'].includes(way)); if (!!lead !== this.led) { this.led = !!lead; $.lead[0].parentElement.classList.toggle('on', this.led); } if (lead) {
      const k = this.lane, r = k.live.get(0)?.d.getBoundingClientRect(); if (!r) return; const up = innerWidth > innerHeight ? 0 : 1, [cx, cy] = W.project(up ? this.chest ||= V(0, 0, 0) : co.headWorld()), low = innerHeight < 561, x0 = r.left + r.width * (up || !low ? 0.8 : 1), y0 = up || !low ? r.top - 6 : r.top + r.height * 0.3, dx = cx - x0, dy = cy - y0, n = Math.hypot(dx, dy) || 1, x1 = cx - dx / n * 34, y1 = up ? cy - dy / n * 34 : cy - 30, mx = (x0 + x1) / 2 + (up ? dy * 0.22 : low ? dx * 0.1 : -dx * 0.25), my = up ? (y0 + y1) / 2 - Math.abs(dx) * 0.28 : Math.min(y0, y1) - Math.abs(dx) * (low ? 0.2 : 0.4) /* wide screens: over your own head, not through your face */, a = Math.atan2(y1 - my, x1 - mx), f = (v) => v.toFixed(0), key = `M${f(x0)} ${f(y0)}Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`;
      if (key !== this.leadKey) { this.leadKey = key; $.lead[0].setAttribute('d', key); $.lead[1].setAttribute('d', key); const P = (r_, t) => `${f(x1 + Math.cos(a + t) * r_)} ${f(y1 + Math.sin(a + t) * r_)}`; $.lead[2].setAttribute('d', `M${P(26, 0)}L${P(24, 2.3)}L${P(24, -2.3)}Z`); } }
  }
  update(dt) {
    const { app, W, L } = this; if (this.gone) return; if ((app.town || app.game) !== (this.host || this)) { W.update(dt, this.t, 0, null); return this.bail(); } this.t += dt; this.sees(); if (this.live) for (const e of L.tick(dt)) { this.on(e); if (this.gone) return; } this.joy = Math.max(0, (this.joy || 0) - dt);
    this.place(); const co = this.av[1], me = this.av[0];
    if (this.dropIn >= 0) { const was = this.dropIn, u = (this.dropIn += dt); co.root.visible = true; co.root.position.y = u < 0.38 ? 9 * (1 - (u / 0.38) ** 2) : 0; if (was < 0.38 && u >= 0.38) { co.land = 1.6; co.setFace('happy', 1.2); app.audio.fx('horn'); app.audio.fx('splat'); W.burst(co.headWorld(), 1.6); W.wave(co.root.position.x, co.root.position.z, 1); this.jolt(1.2, 1); this.$.tag.classList.add('on'); me.setFace('wow', 0.9); me.hop(1.8); } if (u > 1.3) { this.dropIn = -2; this.$.tag.classList.remove('on'); } } else if (this.dropIn === -1) co.root.visible = false;
    const beat = this.game === 'dance' ? this.danceTick(dt) : this.tennisTick(dt); this.av.forEach((a) => a.update(dt, beat)); if (this.game === 'dance') { me.look3 = 0.5; co.look3 = -0.5; } (this.chest ||= V()).copy(co.root.position).y = 1.2;
    this.picture(); this.marks(); W.update(dt, beat, app.audio.kickNow() * 0.5, app.audio.levels());
  }
}
