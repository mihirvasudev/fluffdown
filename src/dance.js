import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { Ribbon } from './fx.js';
import { Lane, HUE } from './lane.js';
import { buzz, isPhone } from './phone.js';
import { verdict, edge } from './drama.js';
import { groove } from './groove.js';
import { Judge, Raise, Solo, why } from './judge.js';
import { SONGS, sectionAt, END } from '../shared/songs.js';
import { worth } from '../shared/match.js';
import './dance.css';
import { MOVES, MOVE_KEYS, movePose, wristsUp, moveIndex, nearestMove, validMove } from '../shared/pose.js';

/** One colour each, everywhere: outline, floor, name tag, score, trails. */
export const SIDE = ['#ffd21f', '#35c8ff'];
const KEYS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'], ARROW = { ArrowLeft: 0, ArrowUp: 90, ArrowRight: 180, ArrowDown: 270 };
const keyOf = (i, m) => KEYS[(i * 5 + m.length * 3 + m.charCodeAt(0)) % 4];
export const arrowSvg = (k) => `<svg viewBox="0 0 24 24" style="transform:rotate(${ARROW[k]}deg)"><path d="M10.5 4.5 3.5 12l7 7.5M4.5 12H20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export class DanceGame {
  constructor(app, { song, rival, link }) {
    Object.assign(this, { app, link, S: SONGS[song], rivalP: rival }); const W = app.world; this.W = W; W.setMode('dance'); W.setPalette(this.S.id); W.hype = 0.1; W.lines = 0;
    this.g = new THREE.Group(); W.scene.add(this.g);
    this.av = [new Avatar(app.profile.look), new Avatar(rival.look)]; this.av.forEach((a, i) => { a.sticker(SIDE[i], i ? 0.055 : 0.08); a.root.scale.setScalar(i ? 0.95 : 1.12); this.g.add(a.root); });
    this.pads = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(i ? 0.95 : 1.2, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(SIDE[i]) } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(r>.92||(r<.74&&r>.68)?vec3(.01,.006,.014):c*(r<.68?.72:1.),1.);}' })); this.g.add(m); return m; }); W.calmStage(true); app.hud.classList.add('dg');
    this.rib = [0, 1].map((i) => [0, 1].map((h) => { const r = new Ribbon(h ? '#fff1d6' : SIDE[i], i ? 0.1 : 0.17); this.g.add(r.mesh); return r; }));
    this.spot = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.35, 9, 40, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color('#fff4cf') }, a: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=position.y/9.;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;varying vec3 n,w;void main(){if(h>.02+a*.98)discard;gl_FragColor=vec4(c,.3*step(.02,a));}' })); this.g.add(m); return m; });
    this.score = [0, 0]; this.shown = [0, 0]; this.combo = [0, 0]; this.charge = [0, 0]; this.J = new Judge(this.S.chart, 60 / this.S.bpm); this.raise = new Raise(); this.solo = new Solo(app.seat); this.told = [0, 1].map(() => ({ solo: 0, supers: 0, run: 0 })); this.bodyAt = -9e9; this.sec = ''; this.sendT = 0; this.sent = this.cand = this.rivalMove = 0; this.want = ''; this.upT = 0; this.keyPose = null; this.hist = [];
    this.hud(); link.send({ t: 'ready' }); this.beat = -99; W.aim([0, 2.4, 9.4], [0, 1.7, 0], 2.2);
    this.onKey = (e) => { if (e.repeat) return; if (KEYS.includes(e.key)) { e.preventDefault(); this.press(e.key); } if (e.key === ' ') { e.preventDefault(); this.superMe(); } }; addEventListener('keydown', this.onKey);
  }
  /** You are always in front and big; your rival is always behind you on the right. The places never change. */
  at(i) { return this.W.tall ? (i ? [0.98, -1.5] : [-0.6, 1.5]) : i ? [3, -1.3] : [0.35, 1.7]; }
  hud() {
    const h = this.app.hud; h.innerHTML = `<div class="top">${this.app.plate(0, this.app.profile)}<div class="mid"><div class="tug"><i></i></div><div class="sect"></div></div>${this.app.plate(1, this.rivalP)}</div>
      <div class="lane hide"></div><div class="who me">You</div><div class="who them">Rival</div><div class="bigmsg"></div>
      <div class="charge"><i></i><span>Super</span></div><div class="tip"></div><div class="pad">${['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].map((k) => `<button data-k="${k}" aria-label="${k.slice(5)}" style="--c:${HUE[k]}"><i></i>${arrowSvg(k)}</button>`).join('')}</div>`;
    this.$ = Object.fromEntries(['tug i', 'sect', 'bigmsg', 'charge', 'tip', 'lane'].map((k) => [k.split(' ')[0], h.querySelector('.' + k)])); this.sc = [...h.querySelectorAll('.plate b')]; this.who = [...h.querySelectorAll('.who')]; this.keys = Object.fromEntries([...h.querySelectorAll('.pad button')].map((b) => [b.dataset.k, b]));
    h.querySelectorAll('.pad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(b.dataset.k); })); this.$.charge.addEventListener('click', () => this.superMe());
    this.cards = this.S.chart.map(([b, m], i) => ({ b, m, i, k: keyOf(i, m) })); this.parade = new Lane(this.app, this.$.lane, this.cards, arrowSvg);
  }
  say(t, cls = '', ms = 1300) { const b = this.$.bigmsg; b.textContent = t; b.className = 'bigmsg'; void b.offsetWidth; b.className = `bigmsg show ${cls}`; clearTimeout(this.sayT); this.sayT = setTimeout(() => { b.className = 'bigmsg'; }, ms); }
  msg(m) {
    const { app, W } = this;
    if (m.t === 'start') { this.t0 = performance.now() + m.at - this.link.now(); app.audio.play(this.S.id, this.t0); app.closeVersus(this.t0 - performance.now() - 2100); this.counts = [3, 2, 1, 0]; }
    if (m.t === 'pose' && validMove(m.m)) this.rivalMove = m.m;
    if (m.t !== 'ev') return; const who = m.who === app.seat ? 0 : 1, a = this.av[who]; if (m.score !== undefined) this.score[who] = m.score;
    if (m.k === 'g') {
      this.told[who].run = Math.max(this.told[who].run, m.combo);
      this.charge[who] = m.charge; if (!who) { this.pend = Math.max(0, (this.pend || 0) - 1); return; } this.combo[1] = m.combo; this.react(1, m.q);
    }
    if (m.k === 'f') { const early = this.sec !== `solo${app.seat}` || this.beat - this.solo.from < 2 * this.S.bpm / 60; this.told[who].solo += m.pts; if (m.v > 0.45) { for (const h of a.handW) W.burst(h, 0.3 + m.v * 0.5); W.wave(a.root.position.x, 0.6, 2); } if (who) app.pop(a, `+${m.pts}`, 'them'); else { const q = m.v > 0.55 ? 3 : m.v > 0.3 ? 2 : 1; verdict(q, `+${m.pts}`, ['', early ? 'Go wild!' : 'Move more!', 'Yes!', 'Wild!'][q]); if (q > 1) app.audio.fx('grade', q); } }
    if (m.k === 'super') { this.told[who].supers++; this.charge[who] = 0; const o = this.av[1 - who]; o.effect(m.fx, 6); o.setFace('wow', 2.5); a.setFace('happy', 3); a.hop(4.6); app.audio.fx('super'); app.audio.say('super', !who); W.flash(); W.shake = 1.6; W.punch = 2; this.lineT = 1.4; W.burst(a.headWorld(), 2.2); W.wave(a.root.position.x, 0.6, 1); W.cannon(-5); W.cannon(5); this.say({ bighead: 'Big head beam!', noodle: 'Noodle arms!', balloon: 'Balloon belly!', tiny: 'Shrink ray!' }[m.fx], 'super', 1700); }
  }
  time() { return (performance.now() - this.t0) / 1000; }
  press(k) {
    this.tapAt = performance.now(); this.app.audio.unlock(); const s = 60 / this.S.bpm, i = this.J.i, c = this.S.chart[i], err = c ? Math.abs(this.time() - c[0] * s) : 9; if (this.sec.startsWith('solo') && err > 0.36) { const ks = Object.keys(MOVES); this.strike(ks[Math.floor(Math.random() * ks.length)], 0.7); return; }
    if (this.over || err > 0.36) return;
    const right = keyOf(i, c[1]) === k; this.strike(right ? c[1] : 'noodle', 1.1); this.grade(this.J.done(right ? (err < 0.09 ? 3 : err < 0.18 ? 2 : 1) : 0, this.time()));
  }
  strike(m, beats) { this.keyPose = { p: movePose(m), i: moveIndex(m), until: this.beat + beats }; }
  /** The body reacts: stars for a good one, flat on your face for a bad one. left: seconds until the next move. With little time it only staggers, because the character is your mirror and has to be up again. */
  react(who, q, left = 9) { const a = this.av[who], W = this.W; a.setFace(['oops', 'smile', 'happy', 'happy'][q], 0.9); if (!q) { a.tumble(who ? 0.55 : left > 0.95 ? 0.75 : 0.26); return; } if (q >= 2) { for (const h of a.handW) W.burst(h, (q === 3 ? 0.8 : 0.45) * (who ? 0.6 : 1)); W.wave(a.root.position.x, 0.6, q - 2 + who); } if (q === 3) { a.hop(2.1); if (!who) W.punch = 0.7; } }
  /** Judged here and shown at once; the referee's score follows a moment later. */
  grade({ i, q, late }) {
    const { app, W } = this, c = this.cards[i], had = this.combo[0], { combo: n, pts } = worth(q, c.b, had, late); this.combo[0] = n;
    this.parade.hit(i, q, n); this.link.send({ t: 'ev', e: { k: 'g', i, q, ...(late && { l: 1 }) } }); this.react(0, q, (this.cards[i + 1]?.b * 60 || 9e9) / this.S.bpm - this.time()); app.audio.fx('grade', q);
    verdict(q, q ? `+${pts}` : '', late ? 'Late, but nice!' : q === 3 && n > 9 ? 'Unreal!' : '')?.classList.toggle('late', !!late);
    if (app.tracker.see !== 'body') buzz(q ? (q === 3 ? 25 : 10) : 90); if (!q) { app.audio.flinch(); W.shake = 1.1; if (had > 4) { app.audio.fx('aww'); app.audio.say('miss', true); } else if (Math.random() < 0.35) app.audio.say('miss'); } else if (q === 3 && Math.random() < 0.5) app.audio.say('perfect');
    if (n && n !== had && n % 10 === 0) { this.say(['', 'On fire!', 'Unstoppable!', 'Legendary!'][Math.min(3, n / 10)], 'hot'); W.cannon(-5); W.cannon(5); app.audio.fx('cheer', 0.6); app.audio.say(n >= 30 ? 'legend' : 'fire', true); }
  }
  /** Who is ahead is always on screen, and taking or losing the lead is an event. */
  standing(beat) {
    const d = this.score[0] - this.score[1], up = Math.abs(d) < 60 ? 0 : Math.sign(d), now = performance.now(); this.sc.forEach((b, i) => b.parentElement.classList.toggle('ahead', up === (i ? -1 : 1)));
    const t = beat < 0 ? this.S.title : beat >= END - 2 ? '' : !up ? 'Neck and neck!' : `${up > 0 ? 'Winning by' : 'Losing by'} ${Math.abs(d).toLocaleString()}`; if (this.$.sect.textContent !== t) this.$.sect.textContent = t; this.$.sect.classList.toggle('down', up < 0);
    if (up && Math.abs(d) > 250 && up !== this.led) { const flip = this.led !== undefined; this.led = up; if (flip && now - (this.ledAt || 0) > 6000 && beat < END - 6) { this.ledAt = now; this.say(up > 0 ? 'You take the lead!' : 'They’re ahead!', up > 0 ? 'hot' : 'bad', 1300); this.app.audio.fx(up > 0 ? 'lead' : 'aww'); this.app.audio.say(up > 0 ? 'lead' : 'behind', true); edge(up > 0 ? 'gold' : 'bad'); } }
  }
  superMe() { if (this.charge[0] >= 1 && !this.over) { this.charge[0] = 0; this.link.send({ t: 'ev', e: { k: 'super' } }); } }
  pose(beat, dt) {
    const app = this.app, me = this.av[0]; let p;
    const T = app.tracker, see = T.see; if (this.keyPose && beat < this.keyPose.until) p = this.keyPose.p; else if (see === 'body' && T.ok) p = T.pose; else { p = groove(beat); if (see === 'arm' && !this.tapping()) for (const s of [0, 1]) if (T.act[s] > 0.6) for (let k = 0; k < (T.fore[s] ? 6 : 3); k++) p[s * 6 + k] = T.pose[s * 6 + k]; } // one free arm moves your character's arm, and the rest of it grooves
    me.setPose(p); if (!this.link.bot) this.share(p, beat, dt);
    return p;
  }
  /** Someone who is tapping is not judged by the camera as well. */
  tapping() { return performance.now() - (this.tapAt || -9e9) < 6000; }
  /** Your rival is told the number of a library move, never how your body really moves. It must be held a moment to count. */
  share(p, beat, dt) {
    const T = this.app.tracker, i = this.keyPose && beat < this.keyPose.until ? this.keyPose.i : T.see === 'body' && T.ok ? nearestMove(p, this.sent) : 0;
    if (i !== this.cand) { this.cand = i; this.sendT = 0; } else this.sendT += dt; if (i !== this.sent && this.sendT > 0.1) { this.sent = i; this.link.send({ t: 'pose', m: i }); }
  }
  /** The parade of moves, and the button to press for it filling up until the beat. */
  lane(beat, live, cam) {
    const S = this.solo, wild = beat >= S.from - 4 && beat < S.from + 16 && !(beat > 124) ? S.from - beat : null; this.parade.update(beat, live, this.J.i, this.J.big(this.time(), cam), wild); const c = live ? this.cards[this.J.i] : null, d = c ? c.b - beat : 9, k = c && d < 1.9 ? c.k : '';
    if (k !== this.want) { this.keys[this.want]?.classList.remove('want'); this.keys[k]?.classList.add('want'); this.want = k; } this.keys[k]?.style.setProperty('--p', Math.max(0, Math.min(1, 1 - d / 1.9)).toFixed(3));
  }
  tags() { this.av.forEach((a, i) => { const [x, y] = this.W.project(a.headWorld()); const up = this.W.tall ? 34 : 26, dy = a.look.species === 6 || a.look.species === 2 || a.look.hat === 7 ? up + 16 : up; this.who[i].style.transform = `translate(${x.toFixed(1)}px,${(y - dy).toFixed(1)}px) translate(-50%,-100%)`; }); }
  update(dt) {
    const { app, W } = this, spb = 60 / this.S.bpm, t = this.t0 ? this.time() : -9, beat = this.beat = t / spb, dance = Math.max(0, beat) || performance.now() / 600;
    if (this.counts?.length && beat >= -this.counts[0]) { const c = this.counts.shift(); if (c) { this.say(String(c), 'count', 420); app.audio.fx('count', c); } else { this.say('Dance!', 'hot'); app.audio.say('dance', true); W.rain(160); app.audio.fx('cheer', 0.4); } }
    this.av.forEach((a, i) => { const [x, z] = this.at(i); a.root.position.set(x, 0, z); this.spot[i].position.set(x, 0, z); this.pads[i].position.set(x, 0.02, z); });
    const sec = beat < 0 ? 'intro' : sectionAt(beat); if (sec !== this.sec) this.section(sec);
    const p = this.pose(dance, dt), T = app.tracker, body = T.see === 'body', arm = T.see === 'arm' && !this.tapping(); if (body !== this.body) { this.body = body; document.body.classList.toggle('cammode', body); app.hud.classList.toggle('body', body); this.parade.layout(); }
    // ---- judge ---- Everything counts at once: a tap or key (in press), your whole body, or whatever one free arm manages.
    const tap = this.tapping(), how = tap ? '' : body ? 'body' : arm ? 'arm' : ''; if (T.lm) this.bodyAt = performance.now();
    if (this.t0 && !this.over) { const g = this.J.see({ t, how, tap, ok: T.ok, pose: T.pose, fore: T.fore, pic: T.t, bare: !T.lm, arm: (m) => T.arm(m) }); if (g) { if (g.q && how === 'arm') this.strike(this.S.chart[g.i][1], 1.1); this.grade(g); } }
    { const L = this.solo.over(beat); if (L.length) { const old = this.hist[0], me = this.av[0]; let va = 0; if (old) for (let i = 0; i < 12; i++) va += Math.abs(old[i] - p[i]); const v = Math.min(1, me.energy * 0.85 + Math.min(0.35, va * 0.05)); for (const b of L) this.link.send({ t: 'ev', e: { k: 'f', b, v } }); } const b = Math.floor(beat); if (sec === `solo${app.seat}` && b !== this.free) { this.free = b; this.hist.push(Float32Array.from(p)); if (this.hist.length > 3) this.hist.shift(); } }
    if (this.charge[0] >= 1 && T.lm && T.see) { if (this.raise.see(wristsUp(T.lm, T.video.videoWidth / T.video.videoHeight), T.t)) this.superMe(); } else this.raise.stop();
    // ---- robots follow the chart; people show the library move they were nearest to ----
    const lead = (off) => { let k = null; for (const x of this.S.chart) if (beat > x[0] - off && beat < x[0] + 1.1) k = x[1]; return k; };
    if (this.over && this.party !== undefined) { const b = Math.floor(dance), ks = MOVE_KEYS; this.av[this.party].setPose(movePose(ks[(b * 7) % ks.length])); } else if (this.link.bot) { const k = sec === 'solo1' ? Object.keys(MOVES)[(Math.floor(beat) * 7) % 20] : lead(0.35); this.av[1].setPose(k ? movePose(k) : groove(dance)); if (k) for (let i = 0; i < 12; i++) this.av[1].target[i] += Math.sin(beat * 3 + i) * 0.1; } else this.av[1].setPose(this.rivalMove ? movePose(MOVE_KEYS[this.rivalMove - 1]) : groove(dance));
    for (const a of this.av) a.update(dt, dance); this.av[0].look3 = 0.5; this.av[1].look3 = -0.5;
    this.av.forEach((a, i) => a.handW.forEach((h, k) => this.rib[i][k].update(h, sec === 'intro' ? 0 : Math.min(1, a.energy * 1.3) * (0.35 + Math.min(1, this.combo[i] / 8)), W.cam, dt)));
    const kick = app.audio.kickNow(), solo = sec.startsWith('solo') ? (+sec[4] === app.seat ? 0 : 1) : -1; this.spot.forEach((m, i) => { m.material.uniforms.a.value += ((solo === i ? 1 : 0) - m.material.uniforms.a.value) * Math.min(1, dt * 5); });
    W.hype = { intro: 0.05, groove: 0.1, build: 0.2, drop: 0.35, solo0: 0.2, solo1: 0.2, final: 0.42, end: 0.6 }[sec] || 0; this.lineT = Math.max(0, (this.lineT || 0) - dt); W.lines = this.lineT ? 1 : 0;
    this.camera(sec, solo); { const d = W.cam.position.distanceTo(W.look); W.calmStage(true, d + 1.6, d + 3.8); } W.update(dt, dance, kick * 0.5, app.audio.levels()); this.tags();
    // ---- hud ----
    this.soon(beat, tap); this.lane(beat, !this.over && beat > -1 && (!sec.startsWith('solo') || beat >= 124) && sec !== 'end', !!how);
    for (const i of [0, 1]) { this.shown[i] += (this.score[i] - this.shown[i]) * Math.min(1, dt * 9); const v = Math.round(this.shown[i]).toLocaleString(); if (this.sc[i].textContent !== v) this.sc[i].textContent = v; }
    this.standing(beat); const sum = this.shown[0] + this.shown[1]; this.$.tug.style.width = `${sum < 1 ? 50 : 50 + Math.max(-38, Math.min(38, (this.shown[0] - this.shown[1]) / (sum * 0.5 + 900) * 60))}%`;
    this.$.charge.style.setProperty('--c', this.charge[0]); this.$.charge.classList.toggle('full', this.charge[0] >= 1); { const w = this.charge[0] >= 1 ? (!tap && performance.now() - this.bodyAt < 30000 ? (this.raise.one(T.t) ? 'Hand up!' : 'Hands up!') : isPhone ? 'Tap me!' : 'Press space!') : 'Super'; if (this.superWas !== w) this.$.charge.lastElementChild.textContent = this.superWas = w; }
    const tip = beat > 1 && beat < 15.5 && !this.over ? (T.state === 'on' ? `Strike the pose, or ${isPhone ? 'tap' : 'press'} the arrow` : `${isPhone ? 'Tap' : 'Press'} the arrow when you land!`) : ''; if (this.$.tip.textContent !== tip) this.$.tip.textContent = tip;
  }
  /** What is coming is said four beats before it comes, while there is still time to lift your hands. */
  soon(beat, tap) {
    const n = beat >= 150.4 ? 3 : beat >= 124 ? 2 : beat >= this.solo.from - 4 && beat < this.solo.from ? 1 : 0; if (n === this.soonWas) return; this.soonWas = n;
    if (n === 1) this.say(`Your solo next: ${tap || performance.now() - this.bodyAt > 30000 ? `${isPhone ? 'tap' : 'press'} away!` : 'go wild!'}`, 'hot long', 1700); if (n === 2) this.say('Get ready: double points!', 'hot long', 1700); if (n === 3 && !this.over) this.say('Last four moves!', 'hot long', 1100);
  }
  section(s) {
    this.sec = s; const { W, app } = this, mine = s === `solo${app.seat}`, L = { groove: 'Copy mini you!', final: 'Double points!' }[s];
    if (L) this.say(L, s === 'final' ? 'hot' : ''); if (s.startsWith('solo')) this.say(mine ? 'Your solo!' : 'Their solo!', mine ? 'hot' : '', 1900); const V = mine && s.startsWith('solo') ? 'solo' : { drop: 'drop', final: 'final' }[s]; if (V) app.audio.say(V, true);
    if (s === 'drop' || s === 'final') { W.flash(); W.shake = 2; W.punch = 2.4; W.cannon(-5); W.cannon(5); app.audio.fx('cheer', 1); }
    if (s === 'end') { this.say('And the winner is…', '', 1600); app.audio.say('who', true); app.audio.fx('roll'); }
  }
  /** The camera barely moves: you must always be where you last looked. */
  camera(s, solo) {
    const W = this.W, end = s === 'end', in_ = solo >= 0 ? 0.6 : 0;
    if (W.tall) W.aim([end ? 0 : 0.2, 2.1, 9.3 - in_], [0.2, end ? 0.6 : 0.24, 0], 2, 42); else W.aim([0.7, 2.1, 9 - in_], [0.7, 1.35, 0], 2, 42);
  }
  finish(win) { this.over = true;
    if (win === 1 - this.app.seat) { const line = why(...[0, 1].map((i) => ({ ...this.told[i], score: this.score[i] }))); if (line) setTimeout(() => { const s = document.querySelector('#pops .finale small'); if (s) s.textContent = line; }, 260); } // the big words come from src/main.js a quarter of a second after this
    this.av.forEach((a, i) => { const w = win === -1 || (win === app0(this) ? i === 0 : i === 1); a.setFace(w ? 'happy' : 'oops', 99); if (w) { a.hop(4.4); this.party = i; } else a.tumble(9, true); }); }
  dispose() { removeEventListener('keydown', this.onKey); this.parade.dispose(); this.W.scene.remove(this.g); this.av.forEach((a) => a.dispose()); this.W.calmStage(false); this.app.hud.classList.remove('dg'); this.rib.flat().forEach((r) => r.g.dispose()); for (const m of [...this.pads, ...this.spot]) { m.geometry.dispose(); m.material.dispose(); } this.app.audio.stop(); this.app.hud.innerHTML = ''; this.W.lines = 0; clearTimeout(this.sayT); }
}
const app0 = (g) => g.app.seat;
