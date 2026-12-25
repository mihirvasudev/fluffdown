import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { Ribbon } from './fx.js';
import { Lane, HUE } from './lane.js';
import { buzz, isPhone } from './phone.js';
import { groove, windUp, nod, into } from './groove.js';
import { Judge, Raise, Solo, Lights, Slips, Doze, Alive, Fuse, why } from './judge.js';
import { Fall, KINDS } from './falls.js';
import { Strings, Coil } from './strings.js';
import { SONGS, sectionAt, END } from '../shared/songs.js';
import { worth } from '../shared/match.js';
import { rivalOf, RIVALS } from '../shared/rivals.js';
import './dance.css';
import { MOVES, MOVE_KEYS, movePose, restPose, setArm, wristsUp, moveIndex, nearestMove, validMove } from '../shared/pose.js';
import { Show, fetchGags, here } from './gags.js';
import { lookOf } from './rivals.js';
import * as hic from './hic.js';

/** One colour each, everywhere: outline, floor, name tag, score, trails. */
export const SIDE = ['#ffd21f', '#35c8ff'];
const KEYS = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'], ARROW = { ArrowLeft: 0, ArrowUp: 90, ArrowRight: 180, ArrowDown: 270 }, SIZE = [1.12, 0.95];
const keyOf = (i, m) => KEYS[(i * 5 + m.length * 3 + m.charCodeAt(0)) % 4];
export const arrowSvg = (k) => `<svg viewBox="0 0 24 24" style="transform:rotate(${ARROW[k]}deg)"><path d="M10.5 4.5 3.5 12l7 7.5M4.5 12H20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** What the four buttons do when no card is due: each has a handful of poses and its own note of the song's chord, in half tones. */
const FREE = [[0, 'whooshL', 'dabL', 'pokeL', 'robotL'], [4, 'sky', 'sun', 'heart', 'muscle'], [7, 'frog', 'chicken', 'teapot', 'scare'], [12, 'whooshR', 'dabR', 'pokeR', 'robotR']];
/** The sounds of the falls (falls.js): a recorded sound and a toy (audio.js), each when somebody hits the floor. */
const NOISE = { tip: ['splat', 'boing'], plank: ['bonk', 'thump'], sit: ['', 'boop'], squash: ['splat', 'steam'], split: ['gasp', 'creak'], spin: ['groan', 'whistle'], bonk: ['bonk', 'boing'] };
/** The four supers as pictures on the button. */
const face = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf4"/><path d="M${x - r * 0.4} ${y - r * 0.15}v${r * 0.2}M${x + r * 0.4} ${y - r * 0.15}v${r * 0.2}M${x - r * 0.45} ${y + r * 0.35}q${r * 0.45} ${r * 0.45} ${r * 0.9} 0"/>`;
const ICON = { bighead: `${face(24, 18, 15)}<path d="M24 33v7M24 40l-5 6M24 40l5 6M24 35l-7 3M24 35l7 3"/>`, noodle: `${face(24, 11, 7)}<path d="M24 18v18M24 36l-6 9M24 36l6 9M24 23q-6-8-10 0t-9-3M24 23q6 8 10 0t9 3"/>`, balloon: `<circle cx="24" cy="29" r="14" fill="#fffdf4"/>${face(24, 9, 6.5)}<path d="M10 26l-6-3M38 26l6-3M19 43v4M29 43v4"/>`, tiny: `${face(24, 20, 5)}<path d="M24 25v7M24 32l-3 5M24 32l3 5M24 28l-4 2M24 28l4 2M5 5l9 8M14 7v6h-6M43 5l-9 8M34 7v6h6M5 45l9-8M14 43v-6h-6M43 45l-9-8M34 43v-6h6"/>` };
const icon = (fx) => `<svg viewBox="0 0 48 48" fill="none" stroke="#1a1220" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${ICON[fx] || ICON.bighead}</svg>`;
/** Beats: the first card comes up this long before it is due, you let go of a robot's strings, the scores are covered. */
const FIRST = 5.5, PULL = 124.5, COVER = 144;
/** Seconds after the result: the light has found the winner, a tap may skip the rest, the words come (src/main.js), the result card comes (SCENE: with one of the six, whose last scene is a little longer). PAUSE: only a tap after so many ms of quiet skips anything, because many are still tapping when the music ends. */
const SHOWN = 1.35, SKIP = 2.3, WORDS = 3, CARD = 4.6, SCENE = 5.2, PAUSE = 600;

/** Where the two stand, on a wide picture and on an upright phone, and how wild the crowd is while cards are being danced. */
const PLACE = [[[0.35, 1.7], [3, -1.3]], [[-0.6, 1.5], [0.98, -1.5]]], MOOD = { intro: 0.05, groove: 0.1, build: 0.2, drop: 0.35, final: 0.42 };

/** How high the things reach that some of the six have on their heads, from the middle of the head: a word stands above them. */
const HIGH = { pardon: 1.35, clonk: 1.4 };

export class DanceGame {
  constructor(app, { song, rival, link }) {
    Object.assign(this, { app, link, S: SONGS[song], rivalP: rival }); const W = app.world; this.W = W; W.setMode('dance'); W.setPalette(this.S.id); W.hype = 0.1; W.lines = 0;
    this.g = new THREE.Group(); W.scene.add(this.g);
    const six = (this.six = link.bot ? rivalOf(rival) : ''); this.looks = [app.profile.look, lookOf(six, rival.look, app.profile.look)]; this.av = this.looks.map((l) => new Avatar(l)); this.av.forEach((a, i) => { a.sticker(SIDE[i], i ? 0.055 : 0.08); a.root.scale.setScalar(SIZE[i]); this.g.add(a.root); });
    this.pads = [0, 1].map((i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(i ? 0.95 : 1.2, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(SIDE[i]) } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(r>.92||(r<.74&&r>.68)?vec3(.01,.006,.014):c*(r<.68?.72:1.),1.);}' })); this.g.add(m); return m; }); W.calmStage(0); app.hud.classList.add('dg');
    this.rib = [0, 1].map((i) => [0, 1].map((h) => { const r = new Ribbon(h ? '#fff1d6' : SIDE[i], i ? 0.1 : 0.17); this.g.add(r.mesh); return r; }));
    this.spot = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.35, 9, 40, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color('#fff4cf') }, a: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=position.y/9.;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);w=normalize(-m.xyz);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform vec3 c;uniform float a;varying float h;varying vec3 n,w;void main(){if(h>.02+a*.98)discard;gl_FragColor=vec4(c,.3*step(.02,a));}' })); this.g.add(m); return m; });
    this.score = [0, 0]; this.shown = [0, 0]; this.wrote = [0, 0]; this.combo = [0, 0]; this.charge = [0, 0]; this.J = new Judge(this.S.chart, 60 / this.S.bpm); this.raise = new Raise(); this.solo = new Solo(app.seat); this.told = [0, 1].map(() => ({ solo: 0, supers: 0, run: 0 })); this.bodyAt = -9e9; this.sec = ''; this.sendT = 0; this.sent = this.cand = this.rivalMove = 0; this.want = ''; this.upT = 0; this.keyPose = null; this.hist = [];
    // the light, the falls, sleep, what the supers did to whom, and a few poses to write into
    this.lights = new Lights(); this.fall = [0, 1].map((i) => new Fall(this.av[i], i ? -1 : 1, SIZE[i], W.calm)); this.slips = [0, 1].map(() => new Slips(W.calm ? KINDS.filter((k) => k !== 'spin') : KINDS)); this.doze = new Doze(); this.life = new Alive(); this.worn = [{}, {}]; this.av.forEach((a) => { a.wear = {}; }); this.hush = [0, 0]; this.guest = [0, 0]; this.saying = [false, false]; this.turns = [0, 0, 0, 0]; this.wp = restPose(); this.np = restPose(); this.rp = restPose(); this.names = ['You', RIVALS[rivalOf(rival)]?.name || 'Rival']; this.wordT = [0, 0]; this.wide = [0, 0]; this.edge = [0, 0]; this.nose = new THREE.Vector3(); this.peak = new THREE.Vector3(); this.tail = [];
    if (link.bot) { this.puppet = new Strings(this.g, KEYS.map((k) => HUE[k])); this.neck = new Coil(this.av[1]); }
    // one of the six: he has scenes of his own. plain: his scenes for a missed ball need a ball, so a missed card is an ordinary fall
    if (six) { this.plain = true; this.show = new Show({ av: this.av[1], who: six, W, audio: app.audio, me: this.av[0] }); for (const k of app.worn?.[six] || []) this.show.rival.wear(k); app.here = here; setTimeout(() => { if (!this.gone && !link.local) fetchGags(app.nextOne?.() || six); }, 5000); /* the files of the next one come while the line is good */ }
    this.hud(); link.send({ t: 'ready' }); this.beat = -99; W.aim([0, 2.4, 9.4], [0, 1.7, 0], 2.2);
    this.onKey = (e) => { if (e.repeat) return; if (KEYS.includes(e.key)) { e.preventDefault(); this.press(e.key); } if (e.key === ' ') { e.preventDefault(); this.superMe(); } }; addEventListener('keydown', this.onKey);
  }
  /** You are always in front and big; your rival is always behind you on the right. The places never change. */
  at(i) { return PLACE[this.W.tall ? 1 : 0][i]; }
  hud() {
    const h = this.app.hud; h.innerHTML = `<div class="top">${this.app.plate(0, this.app.profile)}<div class="mid"><div class="tug"><i></i></div><div class="sect"></div></div>${this.app.plate(1, this.rivalP)}</div>
      <div class="lane hide"></div><div class="who me"><b>${this.names[0]}</b></div><div class="who them"><b>${this.names[1]}</b></div><div class="bigmsg"></div>
      <div class="charge"><i></i><span></span></div><div class="pad">${KEYS.map((k) => `<button data-k="${k}" aria-label="${k.slice(5)}" style="--c:${HUE[k]}"><i></i>${arrowSvg(k)}</button>`).join('')}</div>`;
    this.$ = Object.fromEntries(['tug i', 'sect', 'bigmsg', 'charge', 'lane', 'pad'].map((k) => [k.split(' ')[0], h.querySelector('.' + k)])); this.sc = [...h.querySelectorAll('.plate b')]; this.who = [...h.querySelectorAll('.who')]; this.lab = [...h.querySelectorAll('.who b')]; this.keys = Object.fromEntries([...h.querySelectorAll('.pad button')].map((b) => [b.dataset.k, b]));
    h.querySelectorAll('.pad button').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.press(b.dataset.k); })); this.$.charge.addEventListener('click', () => this.superMe()); this.label = this.$.charge.lastElementChild;
    this.cards = this.S.chart.map(([b, m], i) => ({ b, m, i, k: keyOf(i, m) })); this.parade = new Lane(this.app, this.$.lane, this.cards, arrowSvg); this.parade.first = FIRST;
  }
  // ---------- words ---------- Big ones stand in the free floor below the dancers, small ones above a head or under the bar. Never one on a face, and none while a body changes.
  /** A big one, only when no card lies there. */
  say(t, cls = '', ms = 1300) { const b = this.$.bigmsg; b.textContent = t; b.className = 'bigmsg'; void b.offsetWidth; b.className = `bigmsg show ${cls}`; clearTimeout(this.sayT); this.sayT = setTimeout(() => { b.className = 'bigmsg'; }, ms); }
  /** A small one under the bar, while cards are being danced. */
  note(t, ms = 2600) { this.$.sect.textContent = t; clearTimeout(this.noteT); this.noteT = setTimeout(() => { this.$.sect.textContent = ''; }, ms); }
  /** One in the place of somebody's name. cls: q1 to q3, how good it was. */
  tell(i, text, cls = '', ms = 950) {
    const b = this.lab[i], put = (t, c) => { this.saying[i] = t !== this.names[i]; b.textContent = t; this.who[i].className = `who ${i ? 'them' : 'me'} ${c}`; this.wide[i] = 0; }; clearTimeout(this.wordT[i]); put(text, cls); b.animate([{ scale: 0.5 }, { scale: 1.16 }, { scale: 1 }], { duration: 200, easing: 'ease-out' });
    this.wordT[i] = setTimeout(() => put(this.names[i], ''), ms);
  }
  /** How high a bubble may climb: up to the bar, or up to the line under it while that says something. Phones with and without an address bar differ a lot, so it is measured. */
  roof(now) { if (now > (this.roofAt || 0)) { this.roofAt = now + 1000; this.bar = this.$.tug.parentElement.getBoundingClientRect().bottom; this.line = Math.max(30, 10 + (this.$.sect.offsetHeight || 0)); this.round = [...document.querySelectorAll('.gbar button')].map((b) => b.getBoundingClientRect()).filter((r) => r.width); } return this.bar + 54 + (this.$.sect.textContent ? this.line : 0); }
  /** How far to the right a bubble may reach that stands at this height: up to the edge, or up to the round buttons in the corner. */
  brink(y) { let x = innerWidth; for (const r of this.round) if (r.top < y + 12 && r.bottom > y - 40) x = Math.min(x, r.left - 4); return x; }
  /** What stands over a head goes by the head and the hat that are really there: hats change owners (hats(), src/hic/heads.js), and crown says which head sits here just now, and where. */
  tags(now) {
    this.av.forEach((a, i) => {
      const d = this.who[i], off = this.fall[i].on || now < this.hush[i] || (i && !!this.show?.busy) /* in a scene of his own there is no room for a name */ || (this.over && now > this.endAt + SHOWN * 1000); if (off !== d.off) { d.off = off; d.style.opacity = off ? 0 : 1; } if (!i) this.edge[0] = 0; if (off) return; const c = this.crown?.[i], b = c ? c.a : a, worn = !!this.mixed !== !!this.traded ? this.av[1 - this.av.indexOf(b)] : b, { hat } = worn.look, at = (v) => this.W.project(c ? v.applyMatrix4(c.m) : b.head.localToWorld(v)), [x, y] = at(this.peak.set(0, Math.max(b.top, worn.top, b === this.av[1] ? HIGH[this.six] || 0 : 0), 0)), up = this.W.tall ? 30 : 26, dy = b.look.species === 6 || b.look.species === 2 || hat === 7 ? up + 16 : up, w = (this.wide[i] ||= d.offsetWidth || 1) / 2 + 6;
      const Y = Math.max(this.roof(now), y - dy), E = this.edge, from = i && E[0] && Math.abs(E[1] - Y) < 44 ? E[0] + w - 8 : w, X = Math.max(from, Math.min((i ? this.brink(Y) : innerWidth * (this.W.tall ? 0.62 : 1)) - w, x)); if (!i) { E[0] = X + w; E[1] = Y; } // theirs makes room for yours
      if (i && X + w > this.brink(Y) + 9) this.hush[1] = now + 500; // no room left between yours and the buttons: his points stand at the top as well
      d.room = Math.max(0, Y - this.roof(now)); if (Y > y) { const f = at(this.nose.set(0, 0.36, 0.45))[1]; if (Y + 6 > f - (f - y) * 0.2) this.hush[i] = now + 500; } // a giant head on a short phone: no room left above it, so rather no word than one on a face
      d.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`;
    });
  }
  // ---------- news from the referee ----------
  msg(m) {
    hic.hear(this, 'dance', m);
    const { app, W } = this;
    if (m.t === 'start') { this.t0 = performance.now() + m.at - this.link.now(); app.audio.play(this.S.id, this.t0); app.closeVersus(this.t0 - performance.now() - (this.show ? 3100 : 2100)); /* an entrance wants to be seen */ this.counts = [3, 2, 1, 0]; this.doze.stir(this.t0 / 1000); this.entrance(); }
    if (m.t === 'pose' && validMove(m.m)) { this.rivalMove = m.m; if (m.m && this.sec === `solo${app.seat}`) this.visit(1); }
    if (m.t !== 'ev') return; const who = m.who === app.seat ? 0 : 1, a = this.av[who]; if (m.score !== undefined) this.score[who] = m.score;
    if (m.k === 'gag' && m.yes === 'trip' && this.cards[m.i]) this.idea = this.joke('trip', { hit: this.t0 + this.cards[m.i].b * 60000 / this.S.bpm }) ? m.i + m.n : 0; // he says beforehand which cards a scene of his own will cost him
    if (m.k === 'g') {
      this.told[who].run = Math.max(this.told[who].run, m.combo); if (m.fx && !who) this.loaded = m.fx;
      this.charge[who] = m.charge; if (!who) return; this.combo[1] = m.combo; this.his = (this.his || 0) + 1; if ((this.doze.on || this.pulling) && this.link.bot) return; this.react(1, m.q); if (m.q) this.tell(1, `+${m.pts}`, 'pts', 800);
    }
    if (m.k === 'f') {
      this.told[who].solo += m.pts; if (m.v > 0.45) { for (const h of a.handW) W.burst(h, 0.3 + m.v * 0.5); W.wave(a.root.position.x, 0.6, 2); } if (who ? m.pts > 9 : m.v > 0.12) this.tell(who, `+${m.pts}`, who ? 'pts' : m.v > 0.55 ? 'q3' : m.v > 0.3 ? 'q2' : 'q1', 420); if (!who) { if (m.v > 0.3) app.audio.fx('grade', m.v > 0.55 ? 3 : 2); else if (m.v < 0.12) this.doze.miss(); }
    }
    if (m.k === 'super') {
      this.told[who].supers++; this.charge[who] = 0; const o = 1 - who, b = this.av[o], now = performance.now(); if (!this.fall[o].on) b.hop(2.6); b.setFace('wow', 2.5); a.setFace('happy', 3); a.hop(4.6); this.worn[o][m.fx] = now; b.effect(m.fx, 6); this.hush[o] = now + 900; this.lights.party(now / 1000, 1.5);
      app.audio.fx('super'); app.audio.say('super', !who); app.audio.toy(m.fx === 'tiny' ? 'blub' : 'boing', { semi: m.fx === 'balloon' ? -5 : 0 }); W.flash(); if (!W.calm) W.shake = 1; W.punch = 2; this.lineT = 1.4; W.burst(a.headWorld(), 2.2); W.wave(a.root.position.x, 0.6, 1); W.cannon(-5); W.cannon(5);
    }
  }
  /**
   * A place where a rival plays a scene of his own (this.show, a Show from gags.js, if there is one). Every kind has its moment here:
   * 'enter' from the start of the match, over by the first beat, or 'again' for a rematch, when there are only two seconds
   * 'trip' when he misses a card, or when he says beforehand that he will
   * 'wait' as soon as everybody is asleep
   * 'lose' (you have won) and 'win' (he has) when the light has found the winner.
   * As long as show.tick() says true he belongs to the show, and nothing in here moves him.
   */
  joke(kind, how) { if (this.plain && kind === 'trip') return false; if (this.hic?.busy && (kind === 'trip' || kind === 'wait')) return false; /* one thing at a time */ const g = this.show?.play(kind, how) || false; if (g) this.fall[1].stop(); return g; } // a scene begins with him on his feet
  /** He comes on. His files may still be on their way; if they come too late there is no entrance. */
  entrance() { const S = this.show, go = () => { const left = this.t0 - performance.now(); if (!this.gone && left > 700) this.joke(left > 2600 ? 'enter' : 'again', { hit: this.t0 }); }; if (S?.loaded) S.loaded.then(go); else if (S) go(); }
  time() { return (performance.now() - this.t0) / 1000; }
  /** For looking at something late in a song: __app.game.to(111). Only this page jumps there; the referee does not, and counts nothing from then on. */
  to(b) { const i = this.S.chart.findIndex(([x]) => x > b); this.t0 -= (b - this.beat) * 60000 / this.S.bpm; this.J.i = i < 0 ? this.S.chart.length : i; this.J.clear(); this.solo.next = Math.max(this.solo.from, Math.floor(b)); this.stir(); }
  // ---------- your buttons ----------
  /** No tap is ever lost: it hits, it winds up, it wakes everybody, or it is simply dancing. Only the wrong button of a card that is due is a miss. */
  press(k) {
    const was = this.tapAt || -9e9, now = this.tapAt = performance.now(), J = this.J, t = this.time(), c = this.cards[J.i], right = c?.k === k; this.app.audio.unlock(); if (this.over) { if (now > this.endAt + SKIP * 1000 && now - was > PAUSE) this.skip?.(); return; } const slept = this.stir();
    if (!this.t0) return this.free(k); const open = !this.parade.bare; if (this.pulling) { if (open && !J.lit(t)) J.tap(t, right, false, true); return this.pull(KEYS.indexOf(k)); } if (this.sec.startsWith('solo') && !(right && (open || J.lit(t)))) return this.free(k);
    if (slept && !right) return this.free(k); const g = J.tap(t, right, this.cards[J.i - 1]?.k === k, open); if (g === 'free') return this.free(k, right && c.m); if (g === 'wind') return this.wind(c, right); if (g === 'echo') return this.strike(this.cards[J.i - 1].m, 0.6);
    this.strike(g.q ? c.m : 'noodle', 1.1); this.grade(g);
  }
  strike(m, beats) { this.coil = null; if (this.fall[0].on && !(this.spent && this.fall[0].t < 0.8)) this.fall[0].up(); this.keyPose = { p: movePose(m), i: moveIndex(m), until: performance.now() + beats * 60000 / this.S.bpm }; }
  /** Just dancing. A robot does the same thing a moment later. */
  free(k, m) {
    const n = KEYS.indexOf(k), F = FREE[n], a = this.av[0]; m ||= F[1 + (this.turns[n]++ % 4)]; this.strike(m, 1.3); a.hop(this.W.calm ? 0.8 : 1.9); a.setFace('happy', 0.6); this.app.audio.toy('note', { semi: F[0] }); buzz(8); this.W.wave(a.root.position.x, 1.4, 2); for (const h of a.handW) this.W.burst(h, 0.32);
    if (this.link.bot) this.follow(m, n);
  }
  /** It does the same thing 0.3 s later. Whoever taps fast is followed just as fast: every move has its own moment. */
  follow(m, n) { const T = this.tail; if (T.length > 5) T.shift(); T.push({ m, n, at: performance.now() + 300 }); }
  /** Nobody has touched anything yet, so a robot begins: a move on every second beat, and the button for it hops. The last one is your first card, much too early. No words. */
  invite(beat, now) {
    const n = beat < 1.9 ? 0 : beat < 9 ? Math.floor((beat + 0.1) / 2) : 5; if (n === this.asked) return; this.asked = n; if (!n || n > 4 || now - (this.tapAt || -9e9) < 2600 || this.copy || this.tail.length) return; const c = n < 4 ? null : this.cards[0], b = c ? KEYS.indexOf(c.k) : [3, 0, 1][n - 1];
    this.copy = { m: c ? c.m : FREE[b][1 + Math.floor(Math.random() * 4)], n: b, at: now }; this.nudge(KEYS[b], 16);
  }
  /** In front of a camera it copies the moves you make when no card is near: only the nearest one from the list, and only here in your own page. */
  mimic(p, now) { if (now < (this.seeAt || 0)) return; this.seeAt = now + 90; const m = nearestMove(p, this.seen); if (m === this.seen) return; this.seen = m; const d = this.cards[this.J.i]; if (m && !(d && d.b - this.beat < 1.6)) this.follow(MOVE_KEYS[m - 1], m % 4); }
  /** A button hops: here, this one. */
  nudge(k, high = 6) { this.keys[k]?.animate([{ translate: '0 0' }, { translate: `0 ${-(this.W.calm ? Math.min(4, high) : high)}px` }, { translate: '0 0' }], { duration: high > 9 ? 420 : 180, easing: 'ease-out' }); }
  /** Too early is never wrong: it winds up, and on the beat it goes off by itself (see Judge). */
  wind(c, right = true) {
    if (this.coil?.c === c) { this.app.audio.toy('plip', { semi: right ? 12 : 5, vol: 0.4 }); if (right) { this.nudge(c.k); this.av[0].land = 0.7; } return; } if (this.fall[0].on) this.fall[0].up(); this.keyPose = null; this.coil = { c, from: this.beat }; this.app.audio.toy('creak', { vol: 0.35 }); this.app.audio.toy('plip', { semi: FREE[KEYS.indexOf(c.k)][0], vol: 0.6 }); buzz(12); this.av[0].setFace('smile', 2); this.held(c.k); this.parade.hold(c.i);
  }
  /** The button that is loaded stays pressed. */
  held(k = '') { if (k !== this.heldK) { this.keys[this.heldK]?.classList.remove('held'); this.keys[k]?.classList.add('held'); this.heldK = k; } }
  // ---------- hits and misses ----------
  /** The body reacts to a hit or a miss. left: seconds until the next move. */
  react(who, q, left = 9) { if (this.spent) return; const a = this.av[who], W = this.W; if (!q) return this.slip(who, left); this.slips[who].hit(); a.setFace(q > 1 ? 'happy' : 'smile', 0.9); if (who && this.fall[1].on) this.fall[1].up(); if (q >= 2) { for (const h of a.handW) W.burst(h, (q === 3 ? 0.8 : 0.45) * (who ? 0.6 : 1)); W.wave(a.root.position.x, 0.6, q - 2 + who); } if (q === 3) { a.hop(2.1); if (!who && !W.calm) W.punch = 0.7; } }
  /** A fall, always towards the middle, and every time another kind. If the other one is still on the way down as well, the two meet. From the second miss in a row the crowd joins in. */
  slip(who, left) {
    if (this.doze.on || this.over) return; if (!who) this.slipAt = performance.now() / 1000; const F = this.fall, me = F[who], o = F[1 - who], { app, W } = this, body = !who && app.tracker.see === 'body', s = this.slips[who].miss(left, body); if (who && (this.his <= this.idea || this.joke('trip', { hit: performance.now() }))) return;
    this.av[who].setFace('oops', s.secs + 0.2); if (o.on && !this.hic?.s.away && o.kind !== 'bonk' && o.t < 0.6 && this.next() > 0.6 && (this.both = (this.both || 0) + 1) % 3 === 1) { const secs = app.tracker.see === 'body' ? 0.8 : Math.max(0.8, Math.min(1.2, this.next())); const gap = Math.max(0, Math.abs(this.at(1)[0] - this.at(0)[0]) - 1.6) / 2; me.start('bonk', secs, gap); o.start('bonk', secs, gap); this.av[1 - who].setFace('oops', secs); } else me.start(s.kind, s.secs); if (s.kind === 'spin' && me.kind === 'spin') app.audio.fx('whoosh');
    if (!who && s.reach) this.dominoes(s.reach);
  }
  /** The crowd falls from the middle outwards, as far as `reach`. */
  dominoes(reach) { const { audio } = this.app; this.W.topple(0, reach); for (let i = 0; i < 5; i++) setTimeout(() => audio.toy('plip', { semi: 9 - i * 4, vol: 0.55 }), 150 + i * 110); if (reach > 9) setTimeout(() => audio.toy('giggle', { vol: 0.5 }), 900); }
  /** After the last move, until the winner is called. It costs nobody a point. */
  collapse() {
    this.spent = true; if (this.doze.on) return; const secs = (END - 0.8 - this.beat) * 60 / this.S.bpm, n = Math.floor(Math.random() * 3), L = ['plank', 'squash', 'split']; this.fall.forEach((f, i) => { if (i && this.show?.busy) return; if (f.on) f.secs = f.t + secs; else f.start(L[(n + i) % 3], secs); this.av[i].setFace('oops', secs + 0.2); }); this.dominoes(99);
  }
  /** Seconds until the next card is due. */
  next() { const n = this.cards[this.J.i]; return n ? (n.b - this.beat) * 60 / this.S.bpm : 9; }
  /** The moment somebody hits the floor. */
  thud(i, kind) {
    const { app, W } = this, a = this.av[i], [snd, toy] = NOISE[kind], h = a.headWorld(); if (kind === 'bonk') { if (i) return; const b = this.av[1].headWorld(); h.add(b).multiplyScalar(0.5); h.y -= 0.35; h.z += 0.5; W.burst(h, 1.5); this.hats(true); if (!W.calm) W.punch = 0.9; } else { this.hats(false); W.burst(h, 0.75); W.wave(h.x, h.z, 2); }
    if (snd) app.audio.fx(snd); app.audio.toy(toy, { semi: i ? -5 : 0, vol: 0.8 }); if (!i && !this.shouted) { this.shouted = true; app.audio.say('splat', true); }
  }
  /** Two falls have met (falls.js). */
  hats(on) { if (on === !!this.mixed) return; this.mixed = on; const [a, b] = this.av.map((x) => x.hat), A = a.parent, B = b.parent; A.add(b); B.add(a); this.app.audio.toy('pop!', { vol: 0.6 }); }
  /** Judged here and shown at once; the referee's score follows a moment later. */
  grade({ i, q, late, wound }) {
    const { app } = this, c = this.cards[i], had = this.combo[0], { combo: n, pts } = worth(q, c.b, had, late), now = performance.now() / 1000; this.combo[0] = n; this.held(); this.coil = null; if (!q) this.doze.miss(); else if (!this.doze.on && !this.tapping()) this.stir(); /* somebody asleep can be right by accident, and sleeps on */
    this.parade.hit(i, q, n, this.doze.on); this.link.send({ t: 'ev', e: { k: 'g', i, q, ...(late && { l: 1 }) } }); this.react(0, q, (this.cards[i + 1]?.b * 60 || 9e9) / this.S.bpm - this.time()); if (q) app.audio.fx('grade', q); if (wound) this.av[0].hop(this.W.calm ? 1.2 : 2.9);
    if (q) this.tell(0, late ? `Phew! +${pts}` : n > 9 ? `+${pts}` : `${['', 'Nice!', 'Great!', 'Perfect!'][q]} +${pts}`, `q${q}`); if (app.tracker.see !== 'body' && !this.doze.on) buzz(q ? (q === 3 ? 25 : 10) : 30); if (q === 3 && n < 10 && Math.random() < 0.5) app.audio.say('perfect');
    if (n && n !== had && n % 5 === 0) this.streak(n, now); if (i === this.cards.length - 1) this.lights.party(now, 99, true); // the last card: from here on it is all party
  }
  /** Every five in a row the crowd gets louder. The first five set off a cannon (a rival has scenes of his own instead). From ten on the stage answers, too: light and paper. */
  streak(n, now) {
    const { app, W } = this; app.audio.fx('cheer', Math.min(1, 0.3 + n / 50)); if (n === 5) { this.lights.party(now, 2); W.cannon(5); app.audio.toy('pop!'); if (this.link.bot && (!this.show || this.plain) && !this.show?.busy && !this.fall[1].on && !this.hic?.busy) { this.av[1].setFace('wow', 1.4); this.fall[1].start('sit', 1.1); } } if (n % 10) return; W.cannon(-5); W.cannon(5); W.punch = W.calm ? 0 : 1.2; app.audio.say(n >= 30 ? 'legend' : 'fire', true); if (n % 20 === 0) this.lights.party(now, 3, true);
  }
  // ---------- nobody does anything ----------
  /** Somebody stirs. True if everybody was asleep. */
  stir() {
    if (!this.doze.stir(performance.now() / 1000)) return false; const { app, W } = this; this.show?.stop?.(0.25); app.audio.hush(false); W.doze(false); this.av.forEach((a, i) => { a.setFace('wow', 0.9); a.hop(i ? 3.2 : 2.6); W.burst(a.headWorld(), 0.9); }); app.audio.toy('cuckoo'); setTimeout(() => app.audio.fx('cheer', 0.5), 250); this.lights.party(performance.now() / 1000, 1.6); return true;
  }
  /** Everybody sleeps, the crowd too. Between two people only you doze: the other one is wide awake. */
  sleepy(now) {
    if (!(now - this.slipAt < 1.3) && this.doze.see(now)) { const { app, W } = this; this.dozeT = now; this.snores = 0; app.audio.hush(true); if (this.link.bot) { W.doze(true); this.joke('wait'); } this.held(); this.coil = null; }
    if (!this.doze.on) return; const n = Math.floor((now - this.dozeT) / 1.7); if (n !== this.snores) { this.snores = n; this.app.audio.toy(n % 2 ? 'snore' : 'whistle', { vol: n % 2 ? 0.8 : 0.35 }); if (n % 2) this.tell(this.link.bot && n % 4 === 3 && !this.show?.busy ? 1 : 0, 'Zzz…', 'zzz', 1500); else if (this.cards[this.J.i]) this.nudge(this.cards[this.J.i].k, 16); /* the button is still awake */ } for (const i of this.link.bot ? [0, 1] : [0]) if (this.av[i].face !== 'sleep') this.av[i].setFace('sleep', 99);
  }
  // ---------- its solo: you hold the strings ----------
  /** From here to there a robot hangs on your four buttons. */
  strings(on) {
    if (on === !!this.pulling) return; const { app } = this, now = performance.now(); this.pulling = on ? { fuse: new Fuse(), n: 0, at: now, m: 0 } : null; this.$.pad.classList.toggle('strings', on);
    if (on) { this.tail.length = 0; this.copy = null; this.puppet.show(true); this.say('Pull the strings!', 'hot', 1900); app.audio.toy('creak'); } else this.puppet?.show(false);
  }
  /** One pull at one cord. */
  pull(n) {
    const P = this.pulling, { app, W } = this, a = this.av[1], now = performance.now(); if (P.blown) { this.free(KEYS[n]); this.tail.length = 0; if (!W.calm && this.neck.v < 3) this.neck.spring(this.neck.to, 4.5); app.audio.toy('boing', { semi: FREE[n][0], vol: 0.4 }); return; } P.n++; P.m = FREE[n][1 + (this.turns[n]++ % 4)]; P.at = now; this.puppet.pull(n); this.link.send({ t: 'ev', e: { k: 'pull', m: n } }); app.audio.toy('note', { semi: FREE[n][0] - 12 }); app.audio.toy('plip', { semi: FREE[n][0] + 12, vol: 0.4 }); buzz(8); a.hop(W.calm ? 0.8 : 1.7); W.wave(a.root.position.x, a.root.position.z, 0); a.setFace(P.fuse.heat(now / 1000) > 0.6 ? 'wow' : 'happy', 0.9);
    if (P.fuse.pull(now / 1000, this.beat % 16 >= 8)) this.blow(now);
  }
  /** One pull too many: the solo is over early. */
  blow(now) {
    const { app, W } = this, a = this.av[1]; this.pulling.blown = now; this.link.send({ t: 'ev', e: { k: 'pull', m: 5 } }); this.puppet.drop(); this.neck.spring(W.tall ? 0.75 : 1.15, W.calm ? 0 : W.tall ? 5 : 9); /* on a phone the round buttons hang not far above it */ a.setFace('wow', 9); W.burst(a.headWorld(), 1.7); W.wave(a.root.position.x, a.root.position.z, 1); if (!W.calm) W.punch = 1.4; app.audio.toy('boing', { semi: 5 }); app.audio.fx('gasp'); buzz(40);
    setTimeout(() => { if (this.over || this.gone) return; app.audio.fx('cheer', 0.9); this.puppet.toss(); app.audio.fx('whoosh'); this.av[0].setFace('happy', 2.5); this.av[0].hop(3.4); W.cannon(-5); W.cannon(5); }, 1000);
  }
  /** How it moves on its strings. */
  dangle(now, dt) {
    const P = this.pulling, a = this.av[1], p = this.rp, t = now / 1000, dtB = (now - P.at) * this.S.bpm / 60000; if (P.blown) { const b = (now - P.blown) * this.S.bpm / 60000; if (b > 1.6 && !this.fall[1].on && !P.sat) { P.sat = true; this.fall[1].start('sit', 99); this.app.audio.toy('thump', { semi: -5 }); } return a.setPose(into(p, b < 0.5 ? 'plane' : b < 1.1 ? 'frog' : b < 1.6 ? 'plane' : 'scare')); }
    const h = P.fuse.heat(t); if (P.m && dtB < 1.6) into(p, P.m); else { nod(0, p); p[24] = Math.sin(t * 2.3) * 0.16; p[28] = -0.6; p[29] = Math.sin(t * 2.3) > 0.7 ? -0.3 : 0.1; p[31] = -0.12; setArm(p, 0, 26, 40); setArm(p, 6, 26, 40); if (!P.n && Math.floor(t / 1.9) !== P.hum) { P.hum = Math.floor(t / 1.9); this.app.audio.toy('whistle', { vol: 0.5 }); } } // nobody pulls
    if (h > 0.4 && !this.W.calm) { p[24] += Math.sin(t * 52) * 0.14 * h; p[27] += Math.sin(t * 43) * 0.3 * h; } a.setPose(p); if (h > 0.55 && (P.steam = (P.steam || 0) + dt) > 0.13) { P.steam = 0; const q = a.headWorld(); this.W.confetti.emit({ at: q, n: 3, colors: ['#fffdf4', '#d9e4f2'], size: 0.34, speed: 0.8, up: 1.6, life: 0.6, shape: 0, gravity: -1.5, spread: 0.3 }); if (h > 0.75 && !P.hot) { P.hot = true; this.app.audio.toy('steam'); } }
  }
  /** Between two people their solo stays theirs, but whoever taps jumps into the light with them for a moment. */
  visit(i) { const now = performance.now(); if (now > this.guest[i] - 250) { this.app.audio.toy('boing', { semi: i ? -5 : 4, vol: 0.6 }); this.av[i].hop(2.6); } this.guest[i] = now + 900; }
  // ----------
  superMe() { if (this.charge[0] >= 1 && !this.over) { this.stir(); this.charge[0] = 0; this.link.send({ t: 'ev', e: { k: 'super' } }); } }
  pose(beat, dt) {
    const app = this.app, me = this.av[0], now = performance.now(); let p;
    const T = app.tracker, see = T.see, key = this.keyPose && now < this.keyPose.until; if (this.coil) p = windUp(this.coil.c.m, Math.min(1, Math.max(0, 1 - (this.coil.c.b - this.beat) / 1.9)), this.W.calm ? 0 : now / 1000, this.wp); else if (key) p = this.keyPose.p; else if (this.doze.on) p = nod(now / 1000, this.np); else if (see === 'body' && T.ok) p = T.pose; else { p = groove(beat, this.wp); if (see === 'arm' && !this.tapping()) for (const s of [0, 1]) if (T.act[s] > 0.6) for (let k = 0; k < (T.fore[s] ? 6 : 3); k++) p[s * 6 + k] = T.pose[s * 6 + k]; } // one free arm moves your character's arm, and the rest of it grooves
    if (this.pulling && this.puppet.on && !key && !(see === 'body' && T.ok)) { setArm(p, 0, 152 + 8 * Math.sin(now / 160), 172); p[2] = p[5] = 0.2; p[32] = 1; p[28] = 0.4; }
    me.setPose(p); if (!this.link.bot) this.share(p, beat, dt);
    return p;
  }
  /** Someone who is tapping is not judged by the camera as well. */
  tapping() { return performance.now() - (this.tapAt || -9e9) < 6000; }
  /** Your rival is told the number of a library move, never how your body really moves. It must be held a moment to count. */
  share(p, beat, dt) {
    const T = this.app.tracker, i = this.keyPose && performance.now() < this.keyPose.until ? this.keyPose.i : T.see === 'body' && T.ok && !this.doze.on ? nearestMove(p, this.sent) : 0;
    if (i !== this.cand) { this.cand = i; this.sendT = 0; } else this.sendT += dt; if (i !== this.sent && this.sendT > 0.1) { this.sent = i; this.link.send({ t: 'pose', m: i }); if (i && this.sec === `solo${1 - this.app.seat}`) this.visit(0); }
  }
  /** The parade of moves, and the button to press for it filling up until the beat. */
  lane(beat, live, cam) {
    const S = this.solo, wild = !this.over && beat >= S.from - 4 && beat < S.from + 16 && !(beat > 124) ? S.from - beat : null; const big = this.J.big(this.time(), cam); this.parade.update(beat, live, this.J.i, big, wild, this.J.soon || !!this.J.kept[big]); const c = live ? this.cards[this.J.i] : null, d = c ? c.b - beat : 9, k = c && d < 1.9 ? c.k : '';
    if (k !== this.want) { this.keys[this.want]?.classList.remove('want'); this.keys[k]?.classList.add('want'); this.want = k; } this.keys[k]?.style.setProperty('--p', Math.max(0, Math.min(1, 1 - d / 1.9)).toFixed(3));
  }
  // ---------- one picture ----------
  update(dt) {
    const { app, W } = this, spb = 60 / this.S.bpm, t = this.t0 ? this.time() : -9, beat = this.beat = t / spb, dance = Math.max(0, beat) || performance.now() / 600, now = performance.now(), secs = now / 1000;
    if (this.counts?.length && beat >= -this.counts[0]) { const c = this.counts.shift(); if (c) { this.say(String(c), 'count', 420); app.audio.fx('count', c); } else { this.say('Dance!', 'hot'); this.note(this.S.title, 4200); app.audio.say('dance', true); W.rain(160); app.audio.fx('cheer', 0.4); } }
    this.av.forEach((a, i) => { const [x, z] = this.at(i), [X, Z] = this.at(1 - i), v = now < this.guest[i] ? 1 : 0, g = (this.came ||= [0, 0]); g[i] += (v - g[i]) * Math.min(1, dt * 12); const k = g[i], pz = this.fall[i].pz * (i ? 1 : -1); a.root.position.set(x + (X - x) * k * 0.62, this.lift(a, i, dance), z + (Z - z) * k * 0.7 + pz); this.spot[i].position.set(x, 0, z); this.pads[i].position.set(x, 0.02, z); });
    const sec = this.over ? this.sec : beat < 0 ? 'intro' : sectionAt(beat); if (sec !== this.sec) this.section(sec); /* the music may play on after somebody has left, but nothing more is announced */ const theirs = `solo${1 - app.seat}`; if (this.link.bot && !this.over) this.strings(sec === theirs && beat < PULL && !this.doze.on);
    const p = this.pose(dance, dt), T = app.tracker, body = T.see === 'body', arm = T.see === 'arm' && !this.tapping(); if (body !== this.body) { this.body = body; document.body.classList.toggle('cammode', body); app.hud.classList.toggle('body', body); this.parade.layout(); }
    if (this.t0 && !this.over) { if (this.life.see(secs, body && T.ok && T.pose) || (arm && Math.max(...T.act) > 0.6)) this.stir(); this.sleepy(secs); } // a body that moves is awake
    if (!this.spent && !this.over && this.J.i >= this.cards.length && beat > this.cards.at(-1).b + 0.8) this.collapse();
    // ---- judge ---- Everything counts at once: a tap or key (in press), your whole body, or whatever one free arm manages.
    const tap = this.tapping(), how = tap ? '' : body ? 'body' : arm ? 'arm' : ''; if (T.lm) this.bodyAt = now;
    if (this.t0 && !this.over) { if (this.J.due(t)) this.wind(this.cards[this.J.i]); const g = this.J.see({ t, how, tap, ok: T.ok, pose: T.pose, fore: T.fore, pic: T.t, bare: !T.lm, arm: (m) => T.arm(m) }); if (g) { if (g.q && (how === 'arm' || g.wound)) this.strike(this.S.chart[g.i][1], 1.1); this.grade(g); } }
    { const L = this.over ? [] : this.solo.over(beat); if (L.length) { const old = this.hist[0], me = this.av[0]; let va = 0; if (old) for (let i = 0; i < 12; i++) va += Math.abs(old[i] - p[i]); const v = this.doze.on ? 0.03 : Math.min(1, me.energy * 0.85 + Math.min(0.35, va * 0.05)); for (const b of L) this.link.send({ t: 'ev', e: { k: 'f', b, v } }); } const b = Math.floor(beat); if (sec === `solo${app.seat}` && b !== this.freeB) { this.freeB = b; this.hist.push(Float32Array.from(p)); if (this.hist.length > 3) this.hist.shift(); } }
    if (this.charge[0] >= 1 && T.lm && T.see) { if (this.raise.see(wristsUp(T.lm, T.video.videoWidth / T.video.videoHeight), T.t)) this.superMe(); } else this.raise.stop();
    if (this.pulling && body && !tap && !this.pulling.blown) { const m = nearestMove(T.pose, this.bodyM), wild = this.av[0].energy > 0.8 && now - this.pulling.at > 125; if ((m && m !== this.bodyM) || wild) { this.bodyM = m; const at = this.tapAt; this.pull(m ? m % 4 : this.pulling.n % 4); this.tapAt = at; } } // in front of a camera your own moves pull the cords
    if (this.six) { const R = this.show.rival, v = this.over ? 0 : Math.max(0, Math.min(1, (this.shown[1] - this.shown[0]) / 1500)); R.vain += (v - R.vain) * (1 - Math.exp(-dt * 3)); } if (this.show?.busy && this.fall[1].on) this.fall[1].stop(); const his = !!this.show?.tick(dt, now); if (this.link.bot && !this.over && !his) { this.invite(beat, now); if (body && T.ok && !tap) this.mimic(T.pose, now); } if (!his) this.other(beat, dance, sec, now, dt);
    this.fall.forEach((f, i) => { const kind = f.kind; if (f.tick(dt, !i && body && !this.over)) this.thud(i, kind); }); this.dress(now);
    this.av.forEach((a, i) => { if (!i || !his) a.update(dt, dance); }); this.av[0].look3 = 0.5; this.av[1].look3 = -0.5; if (this.backwards && beat > 133) { this.backwards = false; app.audio.toy('creak'); this.av[1].setFace('wow', 0.8); } this.neck?.update(dt, this.backwards); if (this.puppet?.on) { const [h, a] = [this.av[0].handW[0], this.av[1]]; this.hang ||= [0, 1, 2, 3].map(() => new THREE.Vector3()); this.hang[0].copy(a.handW[1]); a.headWorld(this.hang[1]); a.legs[1].f.getWorldPosition(this.hang[2]); this.hang[3].copy(a.handW[0]); this.puppet.update(dt, h, this.hang, W.calm); }
    this.av.forEach((a, i) => a.handW.forEach((h, k) => this.rib[i][k].update(h, sec === 'intro' && !this.keyPose ? 0 : Math.min(1, a.energy * 1.3) * (0.35 + Math.min(1, this.combo[i] / 8)), W.cam, dt)));
    const kick = app.audio.kickNow(), solo = sec.startsWith('solo') ? (+sec[4] === app.seat ? 0 : 1) : -1, lit = this.over ? this.reveal(now, dt) : solo; this.spot.forEach((m, i) => { m.material.uniforms.a.value += ((lit === i ? 1 : 0) - m.material.uniforms.a.value) * Math.min(1, dt * (this.over ? 14 : 5)); });
    // ---- the stage ---- It plays while nobody has to read a card, and when there is something to celebrate (Lights).
    const calm = this.lights.see(secs, dt, !this.doze.on && (beat < this.cards[0].b - 2.5 || (beat > 95.5 && beat < 125) || this.combo[0] >= 10 || this.J.i >= this.cards.length || this.over)); W.hype = secs < this.lights.high || this.over ? 1 : this.doze.on ? 0 : calm < 0.5 ? 0.55 : MOOD[sec] || 0.2; this.lineT = Math.max(0, (this.lineT || 0) - dt); W.lines = this.lineT ? 1 : 0;
    this.camera(sec, solo); { const d = W.cam.position.distanceTo(W.look); W.calmStage(W.calm ? Math.max(0.5, calm) : calm, d + 1.6, d + 3.8); } hic.draw(this, dt); W.update(dt, dance, kick * 0.5, app.audio.levels()); this.tags(now);
    // ---- hud ----
    this.soon(beat); this.lane(beat, !this.over && beat > -1 && (!sec.startsWith('solo') || beat >= 124) && sec !== 'end', !!how); this.scores(beat, dt);
    this.$.charge.style.setProperty('--c', this.charge[0]); this.$.charge.classList.toggle('full', this.charge[0] >= 1); { const w = this.charge[0] >= 1 ? `${icon(this.loaded)}<b>${!tap && now - this.bodyAt < 30000 ? (this.raise.one(T.t) ? 'Hand up!' : 'Hands up!') : isPhone ? 'Tap me!' : 'Space!'}</b>` : ''; if (this.superWas !== w) this.label.innerHTML = this.superWas = w; }
  }
  /** The other one. Robots follow the chart, copy you when there is no card, sleep when everybody sleeps, and hang on your strings in their solo; people show the library move they were nearest to. */
  other(beat, dance, sec, now, dt) {
    const a = this.av[1], lead = (off) => { let k = null; for (const x of this.S.chart) if (beat > x[0] - off && beat < x[0] + 1.1) k = x[1]; return k; };
    if (this.over) return this.ending(dance, now); if (!this.link.bot) return a.setPose(this.rivalMove ? movePose(MOVE_KEYS[this.rivalMove - 1]) : groove(dance, this.rp)); if (this.doze.on) return a.setPose(nod(now / 1000 + 1.6, this.rp)); if (this.pulling) return this.dangle(now, dt);
    const T = this.tail; while (T.length && now >= T[0].at) this.copy = T.shift(); const c = this.copy; if (c && now >= c.at) { if (!c.done) { c.done = true; a.hop(this.W.calm ? 0.8 : 1.9); a.setFace('happy', 0.7); this.app.audio.toy('boop', { semi: FREE[c.n][0], vol: 0.6 }); } if (now > c.at + 78000 / this.S.bpm) this.copy = null; } const k = lead(0.35) || (c?.done && this.copy ? c.m : null); if (!k) return a.setPose(groove(dance, this.rp)); into(this.rp, k); for (let i = 0; i < 12; i++) this.rp[i] += Math.sin(beat * 3 + i) * 0.1; a.setPose(this.rp);
  }
  /** How the balloon super moves a body, until the next fall. */
  lift(a, i, dance) { return Math.max(0, a.fat - 1) * (this.W.calm ? 0.16 : 0.27 + 0.07 * Math.sin(dance * Math.PI / 2 + i)) * (1 - this.fall[i].k); }
  /** What the supers did to a body stays on it, a little smaller, until that dancer's own solo. */
  dress(now) { this.av.forEach((a, i) => { const w = this.worn[i]; let last = 0; for (const k in w) last = Math.max(last, w[k]); for (const k in w) a.wear[k] = now - last < 6000 ? 1 : 0.5; }); }
  shake(i) { const a = this.av[i], l = Object.keys(this.worn[i]); if (!l.length) return; this.worn[i] = {}; a.wear = {}; a.fx = null; this.app.audio.toy('pop!'); this.app.audio.toy('flap'); this.W.burst(a.headWorld(), 1.4); for (const h of a.handW) this.W.burst(h, 0.7); if (!this.W.calm && !this.fall[i].on) this.fall[i].start('spin', 0.8); this.hush[i] = performance.now() + 700; }
  /** Both numbers, and the bar between them. All three are covered for the last sixteen beats. */
  scores(beat, dt) {
    const hide = beat >= COVER && !this.open && !(this.over && this.champ === undefined); if (hide !== !!this.hidden) { this.hidden = hide; this.app.hud.classList.toggle('cloth', hide); if (hide) this.app.audio.toy('flap'); }
    for (const i of [0, 1]) { this.shown[i] += (this.score[i] - this.shown[i]) * Math.min(1, dt * 9); const v = hide ? -1 : Math.round(this.shown[i]); if (v !== this.wrote[i]) { this.wrote[i] = v; this.sc[i].textContent = hide ? '???' : v.toLocaleString(); } }
    const sum = this.shown[0] + this.shown[1]; const bar = (sum < 1 || hide ? 50 : 50 + Math.max(-38, Math.min(38, (this.shown[0] - this.shown[1]) / (sum * 0.5 + 900) * 60))).toFixed(1); if (bar !== this.barWas) this.$.tug.style.width = `${this.barWas = bar}%`; const d = this.score[0] - this.score[1], up = Math.abs(d) < 250 ? 0 : Math.sign(d); if (up && up !== this.led) { if (up > 0 && this.led && !hide && beat < COVER) this.app.audio.fx('lead'); this.led = up; }
  }
  /** What is coming is said four beats before it comes, while there is still time to lift your hands. */
  soon(beat) {
    if (this.over) return; const n = beat >= 150.4 ? 3 : beat >= 124 ? 2 : beat >= this.solo.from - 4 && beat < this.solo.from ? 1 : 0; if (n === this.soonWas) return; this.soonWas = n;
    if (n === 1) this.note('Your solo next!'); if (n === 2) this.note('Double points next!'); if (n === 3) this.note('Last four moves!');
  }
  section(s) {
    this.sec = s; const { W, app } = this, mine = s === `solo${app.seat}`; if (s.startsWith('solo')) { this.shake(mine ? 0 : 1); if (mine) this.note('Your solo!'); /* the card says the rest */ else if (!this.link.bot) this.say('Their solo!', '', 1900); else this.link.send({ t: 'ev', e: { k: 'pull', m: 4 } }); } if (s === 'final') { this.shake(0); this.shake(1); this.backwards = !!this.neck?.off; this.neck?.spring(0); if (this.backwards) { this.fall[1].stop(); app.audio.toy('pop!'); } this.note('Double points!'); }
    const V = mine ? 'solo' : { drop: 'drop', final: 'final' }[s]; if (V && !this.doze.on) app.audio.say(V, true); // no big words while everybody sleeps
    if ((s === 'drop' || s === 'final') && !this.doze.on) { W.flash(); if (!W.calm) W.shake = 1.4; W.punch = 2.4; W.cannon(-5); W.cannon(5); app.audio.fx('cheer', 1); this.lights.party(performance.now() / 1000, 1.2); }
    if (s === 'end') { this.say('And the winner is…', '', 2000); app.audio.say('who', true); app.audio.fx('roll'); }
  }
  /** The camera barely moves: you must always be where you last looked. */
  camera(s, solo) {
    const W = this.W, end = s === 'end', in_ = solo >= 0 ? 0.6 : 0;
    if (W.tall) W.aim([end ? 0 : 0.2, 2.1, 9.3 - in_], [0.2, end ? 0.6 : 0.24, 0], 2, 42); else W.aim([0.7, 2.1, 9 - in_], [0.7, 1.35, 0], 2, 42);
  }
  // ---------- the end ----------
  /** The end: figures first, words later and lower. Says when: words and card, in ms from now, and what to say if somebody else has won: one kind and true line, and nobody is told that they have lost (src/main.js). */
  finish(win) {
    const now = performance.now(), { app } = this; this.over = true; this.endAt = now; this.champ = win === -1 ? -1 : win === app.seat ? 0 : 1; this.coil = this.keyPose = null; this.held(); this.strings(false); this.doze.stir(now / 1000); this.W.doze(false); app.audio.hush(false); this.neck?.spring(0); this.show?.stop?.(0.25); this.fall.forEach((f) => f.stop()); this.guest.fill(0); this.av.forEach((a) => a.setFace('wow', 2)); app.audio.fx('roll');
    const end = { words: WORDS * 1000, card: (this.six ? SCENE : CARD) * 1000 }; if (this.champ !== 1) return end; const line = why(...[0, 1].map((i) => ({ ...this.told[i], score: this.score[i] }))), it = rivalOf(this.rivalP) ? this.names[1] : ''; return { ...end, ...(line && { line }), word: this.link.bot ? `${it || 'They'} win${it ? 's' : ''}. Sort of!` : 'They win this one!', voice: this.link.bot ? 'whoa' : 'legend' };
  }
  /** The light looks for the winner. Gives who is lit: 0, 1, or 2 for both. */
  reveal(now) {
    if (this.champ === undefined) return -1; /* the other one has left and there is no result (src/main.js): nothing is shown */ const u = (now - this.endAt) / 1000, tie = this.champ < 0; if (u < SHOWN) { const n = u < 0.42 ? 0 : u < 0.8 ? 1 : u < 1.1 ? 0 : 1; if (n !== this.lamp) { this.lamp = n; this.app.audio.toy('note', { semi: n ? 7 : 4 }); } return n; }
    if (!this.open) { this.open = true; const { app, W } = this; W.cannon(-5); W.cannon(5); W.rain(160); app.audio.fx('cheer', 1); app.audio.fx('fanfare'); this.av.forEach((a, i) => { if (tie || i === this.champ) { a.setFace('happy', 99); a.hop(W.calm ? 1.5 : 4.4); } }); const scene = !tie && this.joke(this.champ ? 'win' : 'lose'); if (!tie && (this.champ || !scene)) setTimeout(() => this.flop(1 - this.champ), 380); if (this.champ === 1 && this.link.bot && !scene) setTimeout(() => { if (this.gone) return; this.flop(1, 'tip'); app.audio.fx('horn'); }, 1750); } return tie ? 2 : this.champ;
  }
  /** What the two do at the end. */
  flop(i, kind = this.W.calm ? 'plank' : ['plank', 'squash', 'split'][Math.floor(Math.random() * 3)]) { if (this.gone) return; this.av[i].setFace('oops', 99); this.fall[i].start(kind, 99); }
  /** Dancing on after it is decided. */
  ending(dance, now) { if (this.champ === undefined) return this.av[1].setPose(groove(dance, this.rp)); const u = (now - this.endAt) / 1000, k = MOVE_KEYS[(Math.floor(dance) * 7) % MOVE_KEYS.length]; this.av.forEach((a, i) => { if (u < SHOWN) { nod(0, this.rp); this.rp[29] = 0.2; this.rp[31] = -0.3; this.rp[28] = i ? -0.5 : 0.5; setArm(this.rp, 0, 30, 150); setArm(this.rp, 6, 30, 150); a.setPose(this.rp); } else if (this.champ < 0 || i === this.champ) a.setPose(into(this.rp, k)); }); }
  dispose() { hic.end(this); this.gone = true; if (this.six) (this.app.worn ||= {})[this.six] = this.show.rival.worn.slice(-4); this.show?.dispose?.(); removeEventListener('keydown', this.onKey); this.parade.dispose(); this.puppet?.dispose(); this.neck?.dispose(); this.W.scene.remove(this.g); this.av.forEach((a) => a.dispose()); this.W.calmStage(false); this.W.doze(false); this.app.hud.classList.remove('dg', 'cloth'); this.rib.flat().forEach((r) => r.g.dispose()); for (const m of [...this.pads, ...this.spot]) { m.geometry.dispose(); m.material.dispose(); } this.app.audio.hush(false); this.app.audio.stop(); this.app.hud.innerHTML = ''; this.W.lines = 0; for (const x of [this.sayT, this.noteT, ...this.wordT]) clearTimeout(x); }
}
