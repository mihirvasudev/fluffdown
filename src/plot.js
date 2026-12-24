import * as THREE from 'three';
import { mesh } from './avatar.js';
import { ink, outline } from './ink.js';
import { seed, wait, beds, prepare, clearKit, Sprout } from './sprout.js';
import { clearThings } from './things.js';
import { Crowd } from './crowd.js';
import { F } from './people.js';
import { giant, ahead, drop, fetchAll } from './giants/index.js';
import { seedPic, sibPic } from './seedpics.js';
import { buzz } from './phone.js';
import { ALONE, EACH, GROWS, REST, SEEDS, SIBS, SPOTS, TALL, sibAt, stone } from '../shared/ring.js';
import { bedside, stand } from '../shared/town.js';
/** The planting ring in the square, on the page: the seed at your feet, seven beds, what grows in them, and whoever wakes when all seven are full.
 *  The rules live in shared/square.js; here is only what you see, hear and touch. src/town.js owns one of these (never at Christmas) and calls msg, update, tap, press, say, gone and dispose. */
const { sin, cos, PI, abs, max, min, hypot } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v));
/** Half tones of the seven notes: with every plant the chord gets one longer. */
const CHORD = [0, 4, 7, 12, 16, 19, 24], NEAR = 9;
/** What is heard at which beat of a growth (BEAT in src/sprout.js). Between `gone` and `gulp` there is nothing, on purpose. */
const HEAR = [['dive', 'dive'], ['hit', 'puff'], ['gone', 'plip'], ['gulp', 'blub'], ['gulp2', 'blub', 5], ['leaves', 'boing', 5], ['bud', 'creak'], ['pop', 'pop!'], ['land', 'thump'], ['eyes', '']];
/** The voice of each thing: [sound, half tones] one after the other, 110 ms apart. */
const VOICE = { 'jelly-armchair': [['boing', -4]], 'disco-lamp': [['note', 12], ['note', 7], ['note', 16], ['note', 19]], 'puddle-piano': [['note', 0], ['note', 4], ['note', 7], ['note', 12], ['blub', 3]], trampomelon: [['boing', 3]], 'yawning-moon': [['yawn', 0, 1.1]], 'fish-window': [['blub', 7], ['blub', 12]], 'beach-ghost': [['boo', 0]], 'tuck-in-bed': [['purr', 0]], 'grumble-rug': [['grumble', 0]], 'hothead-toaster': [['yip', 0], ['steam', 0]], 'cuckoo-chop': [['cuckoo', 0]], 'huffy-kettle': [['steam', 0]] };
/** How high somebody sits on it, in metres. */
const SEAT = { 'jelly-armchair': 0.5, 'puddle-piano': 0.75, trampomelon: 0.5, 'yawning-moon': 0.7, 'fish-window': 0.8, 'tuck-in-bed': 0.55, 'grumble-rug': 0.2, 'hothead-toaster': 0.75, 'cuckoo-chop': 0.8, 'huffy-kettle': 0.7 };
/** What the sleepers sound like, by the beats they report. */
const SAYS = { stir: ['rustle', 0.7], giggle: ['giggle'], boop: ['boop'], pop: ['plip'], big: ['rumble'], yawn: ['yawn'], you: ['ooh'], wink: ['bell', 1, 12], doze: ['purr'], again: ['ooh', 0.8], aah: ['aah'], sneeze: ['sneeze'], home: ['thump'] }, SNORE = ['snore', 'purr', 'whistle'];
/** The words over the games: a key, and how to write it. DOTS: how many of the seven are full, for whoever has nothing to plant just now. */
const FLAP = ['flap', () => '<button class="btn go flappy">Flap!</button>'], BOOP = ['boop', () => '<button class="btn sun">Boop!</button>'], PLAY = ['rest play', () => '<span class="nap">Play a game, get a seed!</span>'];
const PLANT = Object.fromEntries(SEEDS.map((k) => [k, [`plant ${k}`, () => `<button class="btn go seedy">${seedPic(k)}<span>Plant it!</span></button>`]])), DOTS = Array.from({ length: 8 }, (_, n) => [`dots ${n}`, () => `<span class="nap seven" role="img" aria-label="${n} of 7 planted">${Array.from({ length: 7 }, (_, i) => `<i class="${i < n ? 'on' : ''}${i === n - 1 ? ' new' : ''}"></i>`).join('')}</span>`]);
const secs = () => performance.now() / 1000;

export class Plot {
  constructor(town) {
    const W = town.W, app = town.app; Object.assign(this, { T: town, W, app, A: app.audio, F: W.townG.userData.at.fountain, sprouts: [], going: [], ring: null, state: 'grow', eyes: 0, until: 0, seeds: {}, kind: null, did: 0, refused: 0, hold: 0, ask: null, goal: null, sib: null, ready: false, dead: false, rides: new Map(), full: 0, hand: new Map(), at: [0, 8], fall: 1, here: 0, label: '', p: { x: 0, y: 0, z: 0 }, voices: [], snoreAt: secs() + 5, was: false });
    this.g = new THREE.Group(); this.g.visible = false; this.bed = beds(0); this.crowd = new Crowd(W); W.townG.add(this.g); this.g.add(this.bed, this.crowd.g);
    this.dot = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#4a2354', transparent: true, opacity: 0.4, depthWrite: false })); this.dot.position.y = 0.035; this.dot.visible = false;
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.76, 28).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc91f' })); this.aim.position.y = 0.05; this.aim.visible = false; this.g.add(this.dot, this.aim);
    const go = () => { this.ready = true; }; prepare(W).then(go, go); setTimeout(go, 2500); // the first POP may not wait for a shader, but nobody waits for the seed either
    setTimeout(() => { if (!this.dead) fetchAll(); }, 5000);
  }
  // ---- what the square says ----
  /** late: how many ms ago this message came (this file is fetched while the town is already there). */
  msg(m, late = 0) {
    if (m.t === 'ring' && m.off) { if (this.ring) this.off(); return true; } if (m.t === 'town') this.load(m, late); else if (!this.ring) return m.t === 'plant' || m.t === 'noplant' || m.t === 'wake' || m.t === 'ring' || m.t === 'seed';
    else if (m.t === 'plant') this.plant(m); else if (m.t === 'noplant') this.no(); else if (m.t === 'wake') this.wake(m.s, m.ms + late); else if (m.t === 'ring') this.fresh(m, late);
    else if (m.t === 'seed') { this.seeds[m.k] = m.n; if (!m.full) this.gain(m.k); } else return false; return true;
  }
  /** Christmas begins while the page is open: beds, seeds and sleeper go. */
  off() { this.wipe(); this.ring = this.goal = this.ask = null; this.state = 'grow'; this.full = 0; this.g.visible = false; this.rides.clear(); this.setSib(null); this.peep(null); this.loud(); this.T.badges?.({}); }
  /** The music comes back, and a breath that was still to be held is forgotten. */
  loud() { this.voices = this.voices.filter((v) => !v.hush); this.A.hush(false); }
  /** The whole picture: we have just come, or come back. */
  load(m, late) {
    this.wipe(); this.loud(); this.ring = m.ring || null; this.g.visible = !!m.ring; this.goal = this.ask = null; this.rides.clear(); this.pot(false); if (!m.ring) return this.setSib(null);
    const r = m.ring; Object.assign(this, { eyes: r.eyes, state: r.state, until: secs() + (r.left - late) / 1000, seeds: { ...m.seeds }, did: m.did || 0, refused: 0, first: true, here: secs(), full: 0, fall: 1, sayAt: 0 }); this.bed.userData.turn(r.eyes); for (const [i, k, g] of r.l) this.put(i, k, g).grown(secs());
    this.pick(); const me = this.T.me; if (me) this.follow(me, 9, true); if (this.app.gift) { const { k, full } = this.app.gift; this.app.gift = null; if (this.seeds[k] && !full) this.gain(k); }
    if (!(this.sib?.awake && r.state === 'eye' && this.sib.s === r.s)) { this.setSib(r.s); if (r.state === 'eye') this.wake(r.s, (r.ms || 0) + late); } this.still(r.l.length);
  }
  /** A new ring, or one in which the oldest thing has gone home. What is no longer in it waves and sinks. */
  fresh(m, late) {
    const now = secs(), old = m.eyes === this.eyes && m.state === 'grow' && this.state === 'grow'; let n = 0; for (const s of [...this.sprouts]) if (!m.l.some(([i, , g]) => i === s.spot && g === s.what)) { this.sprouts.splice(this.sprouts.indexOf(s), 1); s.sink(now + n++ * 0.09); this.going.push(s); } if (n) this.toy('rustle', 0.8);
    for (const [i, k, g] of m.l) if (!this.sprouts.some((s) => s.spot === i)) this.put(i, k, g).grown(now); Object.assign(this, { eyes: m.eyes, state: m.state, until: now + (m.left - late) / 1000, full: 0, goal: null }); this.bed.userData.turn(m.eyes); this.loud();
    if (!old) { this.did = this.refused = 0; this.hold = now + 0.9; this.pot(false); this.toy('bell', 0.7); } if (!this.sib?.awake && this.sib?.s !== m.s) this.setSib(m.s); this.still(m.l.length); this.pick();
  }
  put(i, k, what, first) { const s = new Sprout(this.W, SPOTS[i], k, what, first); s.spot = i; s.heard = 0; this.sprouts.push(s); this.g.add(s.g); return s; }
  plant(m) {
    const mine = m.id === this.T.meId, p = this.T.ps.get(m.id), now = secs(), first = mine && !this.app.planted, s = this.put(m.i, m.k, m.g, first), n = this.sprouts.length; s.heard = HEAR.length; let from = p ? [p.x, p.z + 0.3] : undefined;
    if (mine) { from = [this.at[0], this.at[1]]; this.seeds[m.k] = max(0, (this.seeds[m.k] || 0) - 1); this.did++; this.first = false; this.app.planted = true; this.ask = this.goal = null; this.pick(); buzz(12); }
    s.plant(now, from); s.heard = 0; s.mine = mine; s.n = n; s.onPop = () => { this.sib?.nudge(n); this.chord(n, s); if (mine) buzz(25); if (n >= 4) this.crowd.prepare(this.folk()); if (!this.sib?.awake) for (const q of this.T.ps.values()) if (q.bot && !q.act && hypot(q.x - s.x, q.z - s.z) < 5) this.T.act(q, 2); };
    if (n === 7) { this.full = now; this.goal = null; this.crowd.prepare(this.folk()); }
  }
  /** Not this time: the seed bounces back into the hand. */
  no() { const m = this.T.me; this.ask = null; if (!m || hypot(m.tx - m.x, m.tz - m.z) < 0.1) this.refused++; /* still walking: the square only sees it a little later */ this.hold = secs() + 1.4; this.fall = 0.55; this.toy('boing', 0.7, { semi: -5 }); this.pick(); }
  /** Everybody plays the same show. The page may have been asleep itself, so its clock is asked and not the last picture. */
  wake(s, ms) {
    this.state = 'eye'; this.goal = this.ask = null; this.until = secs() + max(0, SIBS[s].ms - ms) / 1000; this.pot(false); this.loud(); this.aside(); if (!this.sib || this.sib.s !== s || this.sib.failed) this.setSib(s); this.sib.wake(ms / 1000 + this.sib.now - secs()); this.crowd.prepare(this.folk()); this.rides.clear();
  }
  /** The best moment belongs to the face. Whoever stands right in front of it takes a few steps to the side: the left half of them to the left, the right half to the right, side by side. Not while you are steering yourself. */
  aside() {
    const T = this.T, me = T.me, there = (p) => !p.bot && p.tz > 1.5 && p.tz < 9.3 && abs(p.tx) < 4.4; if (!me || T.held || T.keys.size || !there(me)) return; const l = this.folk().filter(there).sort((a, b) => a.tx - b.tx || a.id - b.id), i = l.indexOf(me), left = l.length === 1 ? +(me.tx < 0) : (l.length >> 1) + (l.length % 2 && l[l.length >> 1].tx < 0 ? 1 : 0), n = i < left ? left - 1 - i : i - left; if (l.length === 1 && abs(me.tx) > 1.6 && me.tz > 7.2) return;
    T.go((i < left ? -1 : 1) * min(4.6, 1.95 + n * 0.95), 7.9 - 0.25 * (n % 2)); T.markT = 0;
  }
  /** Too far away to see who is awake? Then a round picture of it at the edge of the screen shows the way; a tap on it, or the space bar, walks you there. */
  get away() { const m = this.T.me; return !!(m && this.state === 'eye' && this.sib?.awake && this.sib.clock < this.sib.beats?.sneeze + 1 && hypot(m.x, m.z - 2) > 8.5); }
  come() { const m = this.T.me; this.T.go(m.x < 0 ? -1.95 : 1.95, 7.9); }
  peep(me) {
    if (!me) { if (this.tip) { this.tip.remove(); this.tip = null; } return; } const dx = -me.x, dz = (2 - me.z) * 0.75, d = hypot(dx, dz) || 1;
    if (!this.tip) { const b = this.tip = document.createElement('button'); b.className = 'peekb'; b.setAttribute('aria-label', 'Somebody woke up! Go and look'); b.innerHTML = `<i></i>${sibPic(this.sib.s)}`; b.onclick = () => this.come(); document.querySelector('#game-ui').append(b); this.toy('bell', 0.8, { semi: 12 }); }
    const w = innerWidth, h = innerHeight, side = h < 560 && w > h, X = w / 2 - 52, up = h / 2 - (side ? 92 : 172), down = h * (side ? 0.4 : 0.6) - h / 2, far = X / max(0.01, abs(dx / d)), x = cl(dx / d * far, -X, X), y = cl(dz / d * far, -up, down); this.tip.style.transform = `translate(${(w / 2 + x).toFixed(0)}px,${(h / 2 + y).toFixed(0)}px) translate(-50%,-50%)`; this.tip.firstChild.style.rotate = `${Math.atan2(dz, dx).toFixed(2)}rad`;
  }
  /** Seen from far away, the sneeze still arrives: a gust of fluff from its side. */
  gust(me) { const d = hypot(me.x, me.z - 2) || 1, ux = -me.x / d, uz = (2 - me.z) / d; if (this.W.calm || d < 8.5) return; for (let i = 0; i < 5; i++) this.W.sparks.emit({ at: { x: me.x + ux * (4 + i * 1.4), y: 1.2 + (i % 3) * 0.7, z: me.z + uz * (4 + i * 1.4) }, n: 7, colors: ['#fff8ec', '#ffd9d0', '#ffe9d2'], size: 0.42, speed: 1.6, up: 1, life: 2, shape: 1, gravity: 0.6, drag: 0.7, spread: 2.2, dir: { x: -ux * 9, y: 0.6, z: -uz * 9 } }); }
  /** Back to sleep. The things stay until the next ring; meanwhile the next sleeper is made ready while nothing else happens. */
  rest() {
    const now = secs(), s = sibAt(this.eyes + 1); if (this.T.local) this.app.eyes = this.eyes + 1; // on its own the page remembers whose turn it is
    this.state = 'rest'; this.full = 0; this.until = now + REST / 1000;
    setTimeout(() => { if (this.dead) return; if (!this.crowd.fly.on && !this.sib?.awake) this.crowd.rest(this.folk()); ahead(s, this.W, { fountain: this.F }).then(() => setTimeout(() => { if (!this.dead && !this.sib?.awake && this.state !== 'eye') this.setSib(s); }, 400), () => {}); }, 3000);
  }
  /** So many stand already: the sleeper knows, but does not stir. */
  still(n) { this.mum = true; this.sib?.nudge(n); this.mum = false; }
  setSib(s) {
    if (this.sib && this.sib.s === s && !this.sib.failed) return; this.sib?.dispose(); this.sib = null; if (s === null) return; const B = this.sib = giant(s, this.W, { fountain: this.F }); B.t = secs(); this.g.add(B.g); B.ready.catch(() => { B.failed = true; B.due = null; });
    B.onSneeze = () => { this.crowd.sneeze(this.folk(), this.T.me); if (this.T.me) this.gust(this.T.me); this.sayAt = 0; for (const p of this.sprouts) p.poke(secs()); buzz(30); }; B.onSniff = (i) => { this.sprouts.find((p) => p.spot === i)?.poke(secs()); this.toy('sniff', this.far(), { semi: CHORD[i] }); };
    B.onBeat = (name) => { const v = SAYS[name]; if (name === 'home') this.rest(); if (v && !(name === 'stir' && (this.mum || this.state !== 'grow'))) this.toy(v[0], this.far() * (v[1] ?? 1), { semi: v[2] || 0, secs: name === 'aah' ? B.beats.sneeze - B.beats.aah : 1.5 }); };
  }
  // ---- the seed in your hand ----
  folk() { return [...this.T.ps.values()]; }
  far() { const m = this.T.me; return m ? cl(1.35 - hypot(m.x, m.z - 3) / 15, 0.12, 1) : 0.5; }
  toy(n, vol = 1, o) { this.A.toy(n, { vol, ...o }); }
  /** One more note with every plant; the seventh completes the chord, and then the music holds its breath. */
  chord(n, s) { const v = this.ear(s); for (let i = 0; i < n; i++) this.later(i * 0.075 + 0.1, 'bell', v * (i === n - 1 ? 1 : 0.5), { semi: CHORD[i] }); if (n === 7) this.voices.push({ at: secs() + 0.75, hush: true }); }
  ear(s) { const m = this.T.me; return m ? cl(1.3 - hypot(m.x - s.x, m.z - s.z) / 11, 0, 1) * (s.mine ? 1 : 0.62) : 0; }
  later(t, n, vol, o) { this.voices.push({ at: secs() + t, n, vol, o }); }
  voice(s, vol = 1) { VOICE[s.what]?.forEach(([n, semi, d], i) => this.later(i * 0.11, n, vol, { semi, secs: d || 1 })); }
  /** Which seed is next: the one that came last, or any other that is left. */
  pick() { if (!(this.seeds[this.kind] > 0)) this.kind = SEEDS.find((k) => this.seeds[k] > 0) || null; this.T.badges?.(this.seeds); }
  gain(k) { this.kind = k; this.fall = 0; this.hold = max(this.hold, secs() + 0.7); this.T.badges?.(this.seeds, k); this.later(0.45, 'thump', 0.6); [0, 4, 7].forEach((n, i) => this.later(0.5 + i * 0.08, 'note', 0.8, { semi: 12 + n })); }
  /** How many I may plant in this ring: fewer when there are others who want to. */
  get left_() { let n = 0; for (const p of this.T.ps.values()) if (!p.bot) n++; return (n > 1 ? EACH : ALONE) - this.did; }
  get can() { return !!(this.ring && this.kind && this.state === 'grow' && !this.full && !this.ask && this.sprouts.length < 7 && this.left_ > 0 && this.refused < 3 && this.ready && this.T.me); }
  /** The pot: whoever comes for the first time while the ring sleeps may plant one just for themselves. */
  get pots() { return !!(this.ring && this.kind && this.state === 'rest' && !this.app.planted && !this.potted && this.ready && this.until - secs() > 6); }
  taken(i) { return this.sprouts.some((s) => s.spot === i); }
  /** The nearest free bed; rather one beside you than one behind your own back, or you would miss the best part. */
  free(x, z) { let b = -1, d = 1e9; for (let i = 0; i < 7; i++) if (!this.taken(i)) { const e = hypot(SPOTS[i][0] - x, SPOTS[i][1] - z) + (z > SPOTS[i][1] && abs(SPOTS[i][0] - x) < 0.8 ? 1.8 : 0); if (e < d) { d = e; b = i; } } return b; }
  /** Where to stand for it: in front, but a step to the side. */
  beside(i) { const [x, z] = bedside(i), d = this.T.me.x - SPOTS[i][0] || -SPOTS[i][0] || 1; return stand(x + Math.sign(d) * 0.7, z + 0.1); }
  /** The seed goes in: here, or over there as soon as you have walked over. */
  sow(i) {
    const me = this.T.me; if (this.pots) return this.potUp(); if (!this.can) return false; if (i === undefined) i = this.free(me.x, me.z); if (i < 0) return false; const [x, z] = SPOTS[i], d = hypot(me.x - x, me.z - z);
    if (d > (this.first ? 4.5 : 1.7)) { this.T.go(...this.beside(i)); this.goal = { i }; return true; } this.goal = null; this.ask = { k: this.kind, at: secs() }; this.A.fx('pop'); buzz(8); this.T.send({ t: 'plant', i, k: this.kind }); return true;
  }
  potUp() {
    const s = this.jar; if (!s || s.t0 !== null) return false; this.potted = true; this.app.planted = true; s.plant(secs(), [...this.at]); s.heard = 0; s.mine = true; s.onPop = () => { buzz(25); this.chord(3, s); for (const q of this.T.ps.values()) if (q.bot && hypot(q.x - s.x, q.z - s.z) < 6) this.T.act(q, 2); }; this.A.fx('pop'); buzz(8); return true;
  }
  /** A cracked flower pot at your feet that only you can see. */
  pot(on) {
    if (!on) { if (this.jar) { this.jar.sink(secs()); this.jar.pot = this.jarM; this.going.push(this.jar); this.jar = this.jarM = null; } return; } if (this.jar) return; const me = this.T.me, [x, z] = stand(me.x + (me.x > 0.2 ? 1.15 : -1.15), max(7.5, me.z - 0.1));
    if (!this.clay) { this.clay = mesh(new THREE.LatheGeometry([[0.01, 0], [0.33, 0], [0.42, 0.34], [0.5, 0.34], [0.5, 0.46], [0.42, 0.46], [0.4, 0.4], [0.01, 0.4]].map((p) => new THREE.Vector2(...p)), 22), ink('#fff', { key: 'pot', side: 2, paint: 'base=vRest.y>.345?vec3(.9,.46,.3):vec3(.82,.36,.24);if(length(vRest.xz)<.41&&vRest.y>.38)base=vec3(.36,.19,.16);float zz=abs(fract(vRest.y*7.)-.5)*.13;if(vRest.z>0.&&vRest.y>.06&&vRest.y<.3&&abs(vRest.x-.1-zz)<.014)base=uInk;' })); outline(this.clay, 0.024); this.clay.traverse((o) => { o.castShadow = false; }); }
    this.jarM = this.clay; this.clay.position.set(x, 0, z); this.clay.scale.setScalar(1); this.g.add(this.clay); const s = this.jar = new Sprout(this.W, [x, z], this.kind, GROWS[this.kind][stone(3, this.eyes)], true); s.g.position.y = 0.36; s.shade.material.opacity = 0; s.spot = -1; s.heard = 0; this.g.add(s.g);
  }
  /** Things you throw yourself on: you hop up, it throws you twice, you hop down. Only a picture; the square knows nothing of it. */
  ride(p, s) { if (this.W.calm || !p || this.rides.has(p.id) || TALL.has(s.what) || this.state === 'eye' || this.full) { if (p && p === this.T.me && !p.act) this.T.act(p, 2); return; } this.rides.set(p.id, { s, t: secs(), n: 0, x: p.tx, z: p.tz }); }
  touch(s) {
    const me = this.T.me, now = secs(); s.poke(now); this.voice(s, 0.9); buzz(10); if (this.state === 'eye' || this.full || s === this.jar) return true; if (hypot(me.x - s.x, me.z - s.z) < 1.9) { this.ride(me, s); return true; } this.T.go(...this.beside(s.spot)); this.goal = { s }; return true;
  }
  // ---- thumb, mouse and keys ----
  /** Which grown thing (or free bed, or the seed) is under this thumb? */
  over(x, y) {
    const W = this.W, v = (this.v ||= new THREE.Vector3()), test = (a, b, h, r) => { const [X, Y] = W.project(v.set(a, 0, b)), [, Q] = W.project(v.set(a, h, b)), H = max(8, Y - Q), R = max(26, H / h * r); return abs(x - X) < R && y < Y + max(14, H * 0.25) && y > Q - 12 ? abs(x - X) / R : 9; }; let best = null, d = 1;
    for (const s of this.jar?.ready ? [...this.sprouts, this.jar] : this.sprouts) if (s.ready) { const e = test(s.x, s.z, TALL.has(s.what) ? 1.5 : 1, 0.55); if (e < d) { d = e; best = { s, z: s.z }; } }
    if ((this.can || this.pots) && !best) { if (test(this.at[0], this.at[1], 0.9, 0.5) < 1) return { seed: true, z: this.at[1] }; if (this.jar && test(this.jar.x, this.jar.z, 0.5, 0.5) < 1) return { seed: true, z: this.jar.z }; if (this.can) { const p = this.T.ground(x, y); for (let i = 0; p && i < 7; i++) if (!this.taken(i) && hypot(p.x - SPOTS[i][0], p.z - SPOTS[i][1]) < 0.62) return { bed: i, z: SPOTS[i][1] }; } } return best;
  }
  /** A thumb on the picture. person: who is under it, if anybody. True: it is dealt with; nobody walks. */
  tap(x, y, person) {
    if (!this.ring || !this.T.me) return false; if (this.flap()) return true; const o = this.over(x, y);
    if (o && !(person && person.z > o.z + 0.1)) return o.s ? this.touch(o.s) : this.sow(o.bed); if (person) return false;
    const g = this.T.ground(x, y); if (this.sib && g && this.sib.poke(this.T.ray(x, y).clone(), g.x, g.z)) { this.T.did.add('tickle'); buzz(12); return this.sib.awake; } return false; // asleep it giggles, and you still walk there
  }
  flap() { if (!this.crowd.fly.on) return false; if (this.crowd.flap()) { this.T.did.add('flap'); this.toy('flap'); this.toy('boing', 0.35, { semi: 5 + 2 * this.crowd.fly.flaps }); buzz(8); } return true; }
  /** The one button, and the space bar. True if there was something to do. */
  press(key) {
    if (!this.ring || !this.T.me) return false; if (this.flap()) return true; const me = this.T.me; if (this.away) { this.come(); return true; } if (this.state === 'eye') { if (this.boopable() && this.sib.poke(null, me.x, me.z)) { this.T.did.add('tickle'); buzz(12); } return true; }
    if ((this.can && this.close(NEAR)) || this.pots) return this.sow(); if (!key) return false; let b = null, d = 2; for (const s of this.sprouts) if (s.ready) { const e = hypot(s.x - me.x, s.z - me.z); if (e < d) { d = e; b = s; } } if (b) return this.touch(b);
    if (this.jar?.ready && hypot(this.jar.x - me.x, this.jar.z - me.z) < 2) return this.touch(this.jar); if (this.sib && hypot(me.x, me.z) < 4.4 && this.sib.poke(null, me.x, me.z)) { this.T.did.add('tickle'); return true; } return false;
  }
  /** You stand inside the ring while it grows: on a wide screen the camera then goes back a little, or the free beds would lie under the buttons. */
  get inside() { const m = this.T.me; return !!(this.ring && m && this.state === 'grow' && hypot(m.x, m.z) < 5.6); }
  /** Your own first plant is growing: nothing may lie over it. */
  get debut() { const s = this.sprouts.at(-1); return !!(s?.mine && this.did === 1 && s.t0 !== null && secs() - s.t0 < 4.5); }
  close(d) { const m = this.T.me; return hypot(m.x, m.z - 5) < d; }
  /** How much the camera should look at the sleeper instead of you: only while it is awake, you stand near and in front of it. */
  watch() { const m = this.T.me; return this.state === 'eye' && this.sib?.awake && m && m.z > 2.5 && m.z < 10 && abs(m.x) < 5 ? 1 : 0; }
  boopable() { const s = this.sib; return !!(s?.awake && s.beats && s.clock > s.beats.open && s.clock < s.beats.aah); }
  /** What stands on the button now: [key, a function that gives its html], or null. src/town.js asks for the html only when the key changes. */
  say() {
    const now = secs(), me = this.T.me; if (!this.ring || !me) return null; if (this.crowd.fly.on) return this.crowd.fly.flaps < 8 ? FLAP : null; if (this.boopable() && !this.away) return BOOP; if (this.state === 'eye' || this.full) return null;
    if (this.goal?.i !== undefined || now < this.hold || now - this.here < 1.2) return null; if ((this.can && this.close(NEAR)) || this.pots) return PLANT[this.kind];
    if (this.state === 'grow' && this.close(NEAR)) return this.sprouts.length ? DOTS[min(7, this.sprouts.length)] : null;
    if (this.state === 'rest' && this.close(NEAR - 2)) { if (!this.kind) return PLAY; const n = Math.ceil((this.until - now) / 5) * 5; if (n > 0) return [`rest ${n}`, () => `<span class="nap">${n > 60 ? 'Shh. New beds soon' : `New beds in ${n} seconds`}</span>`]; } return null;
  }
  // ---- every picture ----
  /** The seed hops along at your feet. */
  follow(me, dt, cut) {
    const side = me.x > 0.2 ? -1 : 1, [x, z] = stand(me.x + side * 0.95, me.z + (me.z > 8.3 ? -0.3 : 0.25)), dx = x - this.at[0], dz = z - this.at[1], d = hypot(dx, dz), go = cut || d > 6 ? d : min(d, max(0.2, d - 0.35) * 5 * dt); this.run = !cut && d > 0.5; if (d > 0.35 || cut) { this.at[0] += dx / (d || 1) * go; this.at[1] += dz / (d || 1) * go; }
  }
  seedUp(now, dt, me) {
    const k = this.ask?.k || this.kind, pots = this.pots, show = !!(k && this.ready && !this.potted && this.state !== 'eye' && me?.m.visible); for (const [n, g] of this.hand) if (n !== k || !show) g.visible = false; this.dot.visible = show; this.aim.visible = false; if (!show) return;
    let g = this.hand.get(k); if (!g) { g = seed(k); this.hand.set(k, g); this.g.add(g); } g.visible = true; this.follow(me, dt); const calm = this.W.calm, awake = this.can || pots || this.ask; this.fall = min(1, this.fall + dt * 1.7); let y;
    if (this.ask) { const e = now - this.ask.at; wait(g, k, now, true, this.at, me); g.scale.set(0.94 - 0.1 * min(1, e * 8), 1.12, 0.94); y = 0; if (e > 4) this.no(); } // it stops in mid-hop and looks at you
    else if (awake) y = wait(g, k, now, calm, this.at, me); else { wait(g, k, now * 0.5, true, this.at, me); g.scale.multiplyScalar(0.86); y = 0; } // not its turn: it waits quietly
    if (this.run && !calm && k !== 'dance') { y = abs(sin(now * 9)) * 0.28; g.position.y += y; } if (this.fall < 1 && !calm) { const f = this.fall, h = f < 0.55 ? 3.4 * (1 - (f / 0.55) ** 2) : abs(sin((f - 0.55) / 0.45 * PI)) * 0.4; g.position.y += h; y += h; } this.dot.position.x = g.position.x; this.dot.position.z = this.at[1]; this.dot.scale.setScalar(max(0.4, 1 - y * 0.35));
    if (this.can && !this.ask) { const i = this.goal?.i ?? this.free(me.x, me.z); if (i >= 0 && hypot(me.x - SPOTS[i][0], me.z - SPOTS[i][1]) < NEAR) { this.aim.visible = true; this.aim.position.x = SPOTS[i][0]; this.aim.position.z = SPOTS[i][1]; this.aim.scale.setScalar(calm ? 1 : 1 + 0.09 * sin(now * 5)); } }
  }
  hear(s, now) {
    if (s.t0 === null) return; const a = now - s.t0; while (s.heard < HEAR.length && a >= s.B[HEAR[s.heard][0]]) { const [b, n, semi] = HEAR[s.heard++], v = a - s.B[b] < 0.4 ? this.ear(s) : 0; if (!v) continue; if (n) this.toy(n, v * (this.sib?.awake ? 0.5 : 1), { semi: semi || 0 }); if (b === 'gone') this.toy('plip', v, { semi: CHORD[(s.n || 1) - 1] }); if (b === 'leaves' && s.mine) buzz(10); if (b === 'land' && s.mine) buzz(15); if (b === 'eyes' && !this.full) { this.voice(s, v); if (s.mine) s.hop = now + 0.45; } }
    if (s.hop && now > s.hop) { s.hop = 0; const me = this.T.me; if (me && s !== this.jar && !this.full && this.state === 'grow' && hypot(me.x - s.x, me.z - s.z) < 4.2 && hypot(me.tx - me.x, me.tz - me.z) < 0.1) { this.ride(me, s); } }
  }
  /** Puts the riders where they belong in this picture; the people have just been placed by the town. */
  riders(now) {
    for (const [id, r] of this.rides) {
      const p = this.T.ps.get(id), a = now - r.t, s = r.s; if (!p || s.left || hypot(p.tx - r.x, p.tz - r.z) > 0.05 || a > 2.5 || this.state === 'eye') { this.rides.delete(id); continue; }
      const h = SEAT[s.what] ?? 0.6, A = 0.4, B = 0.85, C = 0.6, n = a < A ? 0 : a < A + B ? 1 : a < A + B + C ? 2 : 3; let k, y; if (n === 0) { k = a / A; y = h * k + 3.2 * k * (1 - k); } else if (n === 1) { const q = (a - A) / B; k = 1; y = h + 5.6 * q * (1 - q); } else if (n === 2) { const q = (a - A - B) / C; k = 1; y = h + 2.8 * q * (1 - q); } else { const q = cl((a - A - B - C) / A); k = 1 - q; y = h * k + 2.4 * q * (1 - q); if (a > 2.25) y = 0; }
      if (n > r.n) { r.n = n; if (n < 3 || this.T.seen(p)) { s.poke(now); this.toy('boing', n === 3 ? 0.4 : 0.8, { semi: n * 3 - 3 }); if (p === this.T.me) buzz(15); } } const m = p.m, e = k * k * (3 - 2 * k), dx = (s.x - p.x) * e, dz = (s.z + 0.3 - p.z) * e, up = m.position.y; m.position.x += dx; m.position.z += dz; m.position.y = max(up, y); p.s.position.x += dx; p.s.position.z += dz; p.s.scale.multiplyScalar(max(0.45, 1 - y * 0.25)); p.el.style.display = 'none'; if (y > h + 0.2 || n === 0) m.material.uniforms.f.value = F.cheer[0];
    }
  }
  /** Once a picture, after the people are in their places and before the camera moves. True: the name labels stay hidden. */
  update(dt) {
    if (!this.ring) return false; const now = secs(), W = this.W, calm = W.calm, me = this.T.me, B = this.sib; if (B) B.update(now, calm, me); if (this.state === 'eye' && now > this.until && !B?.awake) this.rest();
    const low = B?.low || 0; for (const s of this.sprouts) { s.low = abs(s.x) < 3 ? low : low * 0.4; s.update(now, calm); this.hear(s, now); }
    if (this.pots) this.pot(true); if (this.jar) { this.jar.update(now, calm); this.hear(this.jar, now); if (this.jar.t0 === null) this.jar.show('m'); }
    for (let i = this.going.length; i--;) { const s = this.going[i]; s.update(now, calm); if (s.pot) s.pot.scale.setScalar(max(0.001, 1 - cl((now - s.end - 0.5) / 0.5))); if (s.left) { if (s.pot && s.pot !== this.jarM) s.pot.removeFromParent(); s.dispose(); this.going.splice(i, 1); } }
    for (let i = this.voices.length; i--;) { const v = this.voices[i]; if (now < v.at) continue; this.voices.splice(i, 1); if (now - v.at > 0.3) continue; if (v.hush) { if (this.full && this.state === 'grow') this.A.hush(true); } else this.toy(v.n, v.vol, v.o); }
    this.seedUp(now, dt, me); const G = this.goal; if (G && me) { const at = G.s || (this.taken(G.i) ? null : { x: SPOTS[G.i][0], z: SPOTS[G.i][1] }); if (!at) { const i = this.can ? this.free(me.x, me.z) : -1; if (i >= 0) this.sow(i); else this.goal = null; } else if (((d) => d < 1.5 || (d < 2.2 && hypot(me.tx - me.x, me.tz - me.z) < 0.03))(hypot(me.x - at.x, me.z - at.z))) { /* close enough, or as close as the way there leads */ this.goal = null; if (G.s) this.ride(me, G.s); else this.sow(G.i); } }
    if (now > this.snoreAt) { this.snoreAt = now + 6 + Math.random() * 5; if (B && !B.awake && !this.full && me && hypot(me.x, me.z) < 9) this.toy(SNORE[B.s], 0.35 * this.far()); }
    this.peep(this.away ? me : null); if (this.app.hint && me && now - this.here > 3 && (this.state === 'rest' || (now - this.here > 45 && this.state === 'grow' && !this.full))) { this.T.ui.toast(this.app.hint, 5000, 'low'); this.app.hint = null; }
    this.riders(now); const quiet = B ? this.crowd.update(dt, B, this.folkNow(), me, this.under) : false; return quiet;
  }
  /** The people without a new list for every picture. */
  folkNow() { const l = (this.list ||= []); l.length = 0; for (const p of this.T.ps.values()) l.push(p); return l; }
  under = (p) => { for (const s of this.sprouts) if (hypot(s.x - p.x, s.z - p.z) < 1.1) return s; return null; };
  /** Somebody leaves: before their sheet is thrown away. */
  gone(p) { this.crowd.drop(p); this.rides.delete(p.id); }
  wipe() { for (const s of [...this.sprouts, ...this.going, ...(this.jar ? [this.jar] : [])]) s.dispose(); this.clay?.removeFromParent(); this.sprouts = []; this.going = []; this.jar = this.jarM = null; }
  dispose() {
    this.dead = true; this.wipe(); this.peep(null); this.sib?.dispose(); this.sib = null; drop(); this.crowd.dispose(this.folk()); this.bed.userData.free(); for (const g of this.hand.values()) g.removeFromParent(); clearKit(); clearThings(); for (const m of [this.dot, this.aim, this.clay]) if (m) { m.geometry.dispose(); m.material.dispose(); } this.g.removeFromParent(); this.A.hush(false);
  }
}
