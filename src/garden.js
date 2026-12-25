import * as THREE from 'three';
import { POTS } from './island.js';
import { Cloud, PULL, Pot, handful, potKit, strain } from './pots.js';
import { KINDS } from './sprout.js';
import { seedPic, SEED_NAME } from './seedpics.js';
import { skyPic, SKY } from './skypic.js';
import { thingPic } from './thingpic.js';
import { doorPic } from './doorpic.js';
import { chain, cordAt, lonely, model, pairs, plan, want } from '../shared/garden.js';
import { GROWS, SEEDS } from '../shared/ring.js';
import { buzz } from './phone.js';
/** The garden: four pots that show what they need, a grumpy cloud, and one big button that always says the next thing to do. A thumb, a key or a movement all end in press() or tap(). The rules are in shared/garden.js; this file only asks for things with play.ui.send, and begins the small movement at once, never the result. */
const { sin, PI, abs, max, min } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), $ = (s) => document.querySelector(s);
const SOIL = ['#8f4f58', '#7a3f4a', '#a8646a'], WET = ['#4fc3e8', '#a9e6ff', '#ffffff'], NOTE = [0, 4, 7, 12], FLUFF = 'fluff';
export class Garden {
  constructor(play) {
    this.P = play; this.W = play.W; this.kit = potKit(KINDS); this.pots = POTS.map((p, i) => new Pot(i, p, this.kit)); this.cloud = new Cloud(this.kit); play.isle.isle.add(...this.pots.map((p) => p.g), this.cloud.g); this.home = null; this.pick = null; this.until = 0; this.rain = 0; this.last = -9; this.key = '';
    this.el = document.createElement('div'); this.el.className = 'ido'; this.el.onclick = (e) => { if (e.target.closest('button')) this.press(); }; this.pt = document.createElement('div'); this.pt.className = 'ipoint'; this.pt.innerHTML = '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M12 3h16v19h10L20 41 2 22h10z" fill="#ffd21f" stroke="#241c2b" stroke-width="4" stroke-linejoin="round"/></svg>'; $('#game-ui').append(this.el); play.lay.prepend(this.pt); this.rest(true);
  }
  get asleep() { return this.P.t < this.until; }
  get thirsty() { return !!this.home && !this.asleep && this.home.pots.some((p, i) => p?.l.length === 2 && p.s < 3 && !(this.pots[i].lock > this.P.t)); }
  /** home: the view of the last message. all: we have only just come in. */
  show(home, mine, all) { this.home = home; this.mine = mine; if (mine) this.until = this.P.t + (home.cloud || 0) / 1000; if (all) { this.close(); this.wet = false; for (const p of this.pots) { p.lock = 0; p.held = null; p.src = undefined; } } this.sync(all); }
  /** The pots catch up with the rules, unless something is still happening to one. */
  sync(all) { const t = this.P.t; for (const p of this.pots) { if (p.lock > t) continue; const h = this.home.pots[p.i]; if (h === p.src) continue; p.src = h; if (JSON.stringify(h) !== p.key) { p.held = null; p.set(h, t, !all); if (!all && h?.s) { this.P.toy(h.s === 3 ? 'giggle' : 'boop', { semi: NOTE[p.i] }); this.leaves(p); } } } }
  at(i, y = 0.75) { const p = this.pots[i]; return { x: p.x, y, z: p.z }; }
  leaves(p) { this.W.sparks.emit({ at: this.at(p.i, 1), n: 6, colors: ['#5fc05a', '#d9ff9a', '#ffc91f'], size: 0.16, speed: 2.4, up: 2, life: 0.5, shape: 0, gravity: 5 }); }
  puff(at, n = 5) { this.W.sparks.emit({ at, n, colors: SOIL, size: 0.2, speed: 2.6, up: 3.2, life: 0.6, shape: 0, gravity: 9 }); }

  // ---------- what comes next ----------
  /** { k: name of the deed, html, at: where the arrow points, go: is it the red one, do } or null. */
  deed() {
    const h = this.home, P = this.P; if (!h || P.arriving) return null; const top = (i) => [this.pots[i].x, this.pots[i].src?.l.length === 2 ? 1.72 : 1.15, this.pots[i].z];
    if (this.mine) {
      if (this.pick) return { k: 'dig', html: 'Plant!', at: null, go: true, do: () => this.dig() };
      const r = this.pots.find((p) => p.src?.s === 3 && !p.held && !(p.lock > P.t)); if (r) return { k: `pull${r.i}`, html: 'Pull it up!', at: top(r.i), go: true, do: () => this.pull(r.i) };
      if (this.pots.some((p) => p.held)) return null;
      if (this.planned !== h) { this.planned = h; const m = model(h); this.plan = plan(m); this.two = pairs(m, this.plan); this.lone = lonely(m); } const wait = P.blowing || this.rain > P.t; // the wind is still bringing the seed for it, or it rains and we look at that
      const n = this.plan, sow = n && !wait && !(this.pots[n.i].lock > P.t) ? { k: `sow${n.i}`, html: `${this.face(n.l.find((k) => k !== FLUFF) || 'dance')}Plant`, at: top(n.i), go: true, do: () => this.choose(n.i) } : null; if (sow && this.two) return sow; // first whatever can grow now, so that the rain is for it, too
      if (this.thirsty && !(P.blowing && this.two)) return { k: 'water', html: 'Make it rain!', at: [this.cloud.at.x, this.cloud.at.y + 0.75, this.cloud.at.z], go: true, do: () => this.water() };
      if (wait) return null; if (sow) return sow;
    } else if (!this.wet && h.pots.some((p) => p?.l.length === 2 && p.s < 3)) return { k: 'water', html: 'Water it!', at: [this.cloud.at.x, this.cloud.at.y + 0.75, this.cloud.at.z], go: true, do: () => this.water() };
    if (this.rain > P.t || P.air.some((a) => !a.chain) || P.hats.some((q) => q.o.userData.g) || this.pots.some((p) => p.held || p.lock > P.t)) this.stir = P.t; if (P.t - (this.stir ?? 0) < 0.5) return null; // while something is still happening, that is what you look at
    const b = this.best(); if (b && P.boops < (P.app.silly ? 1 : 3)) { /* the laugh comes first: three quick ones, and it shows what else it can do. Once you have seen that, one is enough */ const o = P.isle.things[b]; return { k: 'boop', html: 'Boop it!', at: [o.position.x, o.position.y + 1.45, o.position.z], go: true, do: () => P.boop(b) }; }
    const pal = [...P.ps.values()].find((p) => p !== P.me && (this.mine || p.host)); if (this.mine) return pal ? this.both(pal) : this.match(this.lone); const g = P.app.gate; if (g && (g.ripe || g.gift)) return { k: 'home', html: `${doorPic}My island`, at: null, go: false, away: true, do: () => P.ui.visit() };
    return pal ? this.both(pal) : this.match();
  }
  face(k) { return `<span class="iseed">${seedPic(k)}</span>`; }
  /** A friend is here: off to a match with exactly them. */
  both(p) { return { k: `friend ${p.id}`, html: `<img class="dface" src="${this.P.ui.face(p.look)}" alt="">Play together`, at: null, go: false, away: true, do: () => this.P.ui.together(p) }; }
  /** k: a seed is waiting for this game's seed. Then it is on the button, and in the square that game jumps. Else all four look over its edge: that is what a match is good for. */
  match(k) { return { k: `match ${k || ''}`, html: `${k ? this.face(k) : `<span class="iwin">${SEEDS.map(seedPic).join('')}</span>`}Play a match`, at: null, go: false, away: true, do: () => this.P.ui.play(k) }; }
  /** The thing that sets off the longest chain. */
  best() { if (this.bestOf !== this.home.things) { this.bestOf = this.home.things; this.b = Object.keys(this.home.things).map((at) => [at, chain(this.home.things, at).length]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; } return this.P.isle.things[this.b] ? this.b : null; }
  /** The one button, the space bar, a movement. */
  press() { const P = this.P, d = this.deed(); if (!d) return; P.app.audio.unlock(); if (P.t - this.last < 0.3 && this.did !== d.k.replace(/\d/, '')) return this.jolt(); if (d.away && P.t - this.since < 1) { this.nudge(); return this.jolt(); } /* it has only just taken the place of another button: that tap was not for leaving */ this.last = P.t; this.did = d.k.replace(/\d/, ''); buzz(12); d.do(); }
  /** A movement in front of the camera: like the button, but it never leaves the island. */
  wave() { const d = this.deed(); if (!d || d.away) return this.jolt(); this.press(); }
  /** Something moved, or a tap came too soon for the next deed: everything bobs, at least. */
  jolt() { const t = this.P.t; for (const p of this.pots) if (t - p.knock > 0.5) p.knock = t; this.cloud.knock = t; }

  // ---------- by hand ----------
  /** Pot i was touched, by a thumb or its number. It gives way at once, and then does what it needs. */
  tap(i) {
    const p = this.pots[i], h = this.home?.pots[i], P = this.P; if (!this.home || P.arriving) return; p.knock = P.t; buzz(10); if (p.held) return; const w = want(h, +this.asleep);
    if (!this.mine) { P.toy('thump', { vol: 0.5 }); return h?.l.length === 2 && h.s < 3 && !this.wet ? this.water() : p.mood('burp', P.t, 0.5); }
    if (w === 'pull') return this.pull(i); if (w === 'water' || w === 'match') return this.water(); if (this.pick?.i === i) return this.dig(); if (!this.choose(i)) { if (h?.l.length === 1) { p.seek(P.t); P.toy('sniff', { semi: NOTE[i] }); P.after(0.6, () => P.toy('sniff', { semi: NOTE[i] + 3 })); return this.nudge(); } p.mood('burp', P.t, 0.6); P.toy('burp', { semi: NOTE[i] }); this.puff(this.at(i), 3); this.nudge(); }
  }
  nudge() { const b = this.el.querySelector('button'); if (!b) return; b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); }
  /** Which seeds could go into this pot: a list of [what goes in now, its kind]. */
  options(i) {
    const { seeds, fluff } = this.home, p = this.home.pots[i], l = []; if (p) { if (p.l.length > 1) return l; if (p.l[0] === FLUFF) for (const k of SEEDS) { if (seeds[k]) l.push([[k], k]); } else if (seeds[p.l[0]]) l.push([[p.l[0]], p.l[0]]); else if (fluff) l.push([[FLUFF], p.l[0]]); return l; }
    for (const k of SEEDS) if (seeds[k]) l.push([seeds[k] > 1 ? [k, k] : fluff ? [k, FLUFF] : [k], k]); return l;
  }
  /** The seeds hop over the pot, and the cloud hangs above it with its cord. false: there is nothing to plant. */
  choose(i) {
    const l = this.options(i), P = this.P; if (!l.length || this.pots[i].lock > P.t) return false; this.close(); const m = model(this.home), b = plan(m), k = b?.i === i ? b.l.find((q) => q !== FLUFF) ?? this.home.pots[i]?.l[0] : null, o = max(0, l.findIndex((q) => q[1] === k));
    this.pick = { i, l, o, w: cordAt(m, l[o][1]), el: null, up: [] }; this.panel(); this.hover(); P.toy('pop!', { semi: 5 }); P.come(this.pots[i].x + (this.pots[i].x > 0 ? -0.8 : 0.8), 3.1); return true;
  }
  close() { const p = this.pick; if (!p) return; p.el?.remove(); p.up.forEach((o) => o.removeFromParent()); this.pick = null; }
  hover() { const p = this.pick; p.up.forEach((o) => o.removeFromParent()); p.at = this.P.t; p.up = p.l[p.o][0].map((k) => { const o = handful(k); this.P.isle.isle.add(o); return o; }); }
  /** What the cord can do: three skies, and the grey shape of what would come out of the ground: a new thing, or one tick and its second coat. Two ticks: both are found. */
  panel() {
    const p = this.pick, [, k] = p.l[p.o], got = this.home.got; p.el ||= (() => { const d = document.createElement('div'); d.className = `ipick panel${p.i > 1 ? ' left' : ''}`; d.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.w) this.sky(+b.dataset.w); else { p.o = +b.dataset.o; p.w = cordAt(model(this.home), p.l[p.o][1]); this.hover(); this.P.toy('pop!', { semi: p.o * 2 }); this.panel(); } }; $('#game-ui').append(d); return d; })();
    p.el.innerHTML = `${p.l.length > 1 ? `<div class="iseeds">${p.l.map(([, q], j) => `<button data-o="${j}" class="${j === p.o ? 'on' : ''}" aria-label="${SEED_NAME[q]}" aria-pressed="${j === p.o}">${seedPic(q)}</button>`).join('')}</div>` : ''}<div class="iskies">${SKY.map((s, w) => `<button data-w="${w}" class="${w === p.w ? 'on' : ''}" aria-label="${['Sun', 'Moon', 'Rain'][w]}" aria-pressed="${w === p.w}"><i></i>${skyPic(w)}${got[GROWS[k][w]] ? `<em aria-hidden="true">${got[GROWS[k][w]] === 3 ? '✓✓' : '✓'}</em>` : ''}</button>`).join('')}</div>`;
    p.el.querySelectorAll('.iskies i').forEach((n, w) => { const g = GROWS[k][w]; try { n.append(thingPic(this.W, g, { size: 160, coat: got[g] === 1 ? 1 : 0, shape: got[g] !== 3 })); } catch { /* the sky alone says enough */ } });
  }
  /** Pull the cord: another weather. */
  sky(w) { const p = this.pick; if (!p) return; w = (w + 3) % 3; p.w = w; this.cloud.pull(this.P.t); this.P.toy('squeak', { semi: w * 4 }); this.P.toy(['bell', 'yawn', 'blub'][w], { semi: 5, secs: 0.6, vol: 0.6 }); buzz(8); p.el.querySelectorAll('.iskies button').forEach((b, i) => { b.classList.toggle('on', i === w); b.setAttribute('aria-pressed', i === w); }); }
  /** In they go. */
  dig() {
    const p = this.pick, P = this.P, t = P.t; if (!p) return; const [l] = p.l[p.o], pot = this.pots[p.i], { i, w } = p; p.el.remove(); this.pick = null; pot.lock = t + 6; pot.knock = t; P.ui.send({ t: 'sow', i, l, w });
    p.up.forEach((o, j) => P.fly(o, { to: [pot.x, 0.7, pot.z], secs: 0.2 + j * 0.1, up: 0.5, turn: 7, scale: [0.55, 0.4], land: () => { o.removeFromParent(); pot.knock = P.t; P.toy('dive', { semi: j * 4 }); P.toy('puff'); this.puff(this.at(i), 5); buzz(18); } }));
    P.after(0.2, () => this.clod(i)); P.after(0.42, () => { P.toy('pat', { semi: NOTE[i] }); if (pot.lock) pot.lock = min(pot.lock, max(P.t, pot.free || P.t + 4)); });
  }
  /** One clod always lands on somebody's head, and stays there for three seconds. */
  clod(i) { const p = this.P.nearest(this.pots[i].x, this.pots[i].z); if (!p) return; const o = this.kit.mound.clone(); this.P.isle.isle.add(o); this.P.fly(o, { from: [this.pots[i].x, 0.8, this.pots[i].z], to: () => this.P.head(p), secs: 0.5, up: 1.3, turn: 9, scale: [0.6, 1], land: () => { this.P.wear(p, o, 3); this.P.bonk(p); } }); }

  /** Squeeze the cloud. The server is asked at once; the drops fall meanwhile. */
  water(quiet) {
    const P = this.P, t = P.t, sleepy = this.mine && this.asleep; if (this.rain > t) return void (this.cloud.knock = t); if (!quiet) P.ui.send({ t: 'water' }); this.pour(sleepy || (!this.mine && this.wet)); if (!this.mine) this.wet = true;
  }
  /** The rain itself. weak: only a sprinkle, half asleep. */
  pour(weak) {
    const P = this.P, t = P.t, C = this.cloud; this.weak = weak; this.rain = t + (weak ? 1.1 : 1.35); C.knock = t; if (weak) { P.toy('snore', { vol: 0.7 }); for (let j = 0; j < 4; j++) P.after(0.25 + j * 0.16, () => this.drop(C.at.x - 0.2 + j * 0.13, j)); P.after(0.95, () => P.toy('grumble', { vol: 0.5 })); return; }
    P.toy('wring'); this.pots.forEach((p, i) => { const grows = p.src?.l.length === 2 && p.src.s < 3; if (grows) p.lock = max(p.lock || 0, t + 0.2 + i * 0.12 + 0.72); for (let j = 0; j < 9; j++) P.after(0.2 + i * 0.12 + j * 0.07, () => { this.drop(p.x + (Math.random() - 0.5) * 0.36, i * 2 + j, j % 2 === i % 2, p); }); if (grows) P.after(0.2 + i * 0.12 + 0.68, () => { p.knock = P.t; p.mood('burp', P.t, 0.5); P.toy('burp', { semi: NOTE[i] }); }); }); P.after(1.3, () => { C.proud = P.t + 1.4; });
  }
  drop(x, n, heard = true, p) { const C = this.cloud, P = this.P; this.W.sparks.emit({ at: { x, y: C.at.y - 0.3, z: C.at.z + 0.15 }, n: 1, colors: WET, size: 0.42, speed: 0.1, life: 0.42, shape: 0, gravity: 17, spread: 0 }); P.after(0.36, () => { if (p) { p.plump = min(1, p.plump + 0.13); p.busy = P.t + 0.2; } if (heard) P.toy('plip', { semi: n, vol: 0.7 }); this.W.sparks.emit({ at: { x, y: 0.78, z: C.at.z + 0.2 }, n: 2, colors: WET, size: 0.1, speed: 1.6, up: 1.4, life: 0.3, shape: 0, gravity: 8 }); }); }
  /** A finger on the cloud: squeeze it and rub along the row. */
  hold(x, y) { if (!this.home || this.P.arriving) return false; const c = this.cloud.g.position, [a, b] = this.W.project(new THREE.Vector3(c.x, c.y, c.z)); if (Math.hypot(a - x, b - y) > innerHeight / 17) return false; if (this.pick) { this.sky(this.pick.w + 1); return true; } this.rub = { x, y, n: 0 }; this.water(); return true; }
  move(x, y) { const r = this.rub; if (!r) return; r.moved ||= Math.hypot(x - r.x, y - r.y) > 12; const [a] = this.W.project(new THREE.Vector3(-2.25, 2, 4.1)), [b] = this.W.project(new THREE.Vector3(2.25, 2, 4.1)); r.to = cl((x - a) / (b - a), -0.05, 1.05) * 4.5 - 2.25; }
  release() { this.rub = null; }

  /** It holds on, slips, and POP. The tap starts it; what it is comes with the answer. */
  pull(i) { const P = this.P, p = this.pots[i]; if (p.held) return; this.close(); p.t0 = P.t; p.lock = P.t + 8; p.out = null; p.held = strain(0, this.W.calm); P.ui.send({ t: 'pull', i }); P.toy('creak', { semi: NOTE[i] }); P.after(PULL.slip, () => P.toy('slip')); buzz([10, 60, 10, 60, 10]); P.come(p.x + (p.x > 0 ? -0.55 : 0.55), 3.35, true); }
  pop(p) {
    const P = this.P, e = p.out, i = p.i, at = this.at(i, 0.7); p.held = null; p.out = null; p.lock = P.t + 0.5; p.src = undefined; p.set(null, P.t, true); p.mood('burp', P.t, 0.7); P.toy('pop!', { semi: NOTE[i] }); P.toy('thump', { vol: 0.8 }); buzz(45); this.puff(at, 9); this.W.burst(at, 1.2); this.W.punch = this.W.calm ? 0 : 0.5; P.born(e, at);
  }

  // ---------- what the rules answered ----------
  /** One event of a `grow` message. id: who did it. */
  event(e, id) {
    const P = this.P, t = P.t, p = this.pots[e.i], me = id === P.you; if (e.e === 'pull') { if (!p.held) { p.t0 = t - 0.1; p.held = strain(0.1, this.W.calm); p.lock = t + 8; P.toy('creak', { semi: NOTE[e.i], vol: 0.7 }); } p.out = e; }
    else if (e.e === 'sown') { p.lock = t; p.free = t; if (!me) { p.knock = t; this.puff(this.at(e.i)); P.toy('puff'); } if (e.alone && me) P.after(0.7, () => { p.seek(P.t); P.toy('sniff', { semi: 4 }); }); }
    else if (e.e === 'water' || e.e === 'sprinkle') { if (!me && this.rain <= t) this.pour(e.e === 'sprinkle'); }
    else if (e.e === 'match') { this.until = 0; this.cloud.proud = t + 1; }
    else if (e.e === 'coat') P.dress(e);
  }
  /** Not possible: things go back to how they really are. */
  no(m) { if (m.why === 'busy' || m.why === 'slow') this.jolt(); const p = this.pots[m.i]; for (const q of p ? [p] : this.pots) { q.held = null; q.lock = 0; q.src = undefined; q.key = '-'; } if (p) { p.knock = this.P.t; this.P.toy('boop', { semi: -5 }); } }

  update(dt) {
    const P = this.P, t = P.t, calm = this.W.calm, C = this.cloud; if (!this.home) return; this.sync();
    for (const p of this.pots) { if (p.held) { const a = t - p.t0; if (p.out && a >= PULL.pop) this.pop(p); else if (a > 5) { p.held = null; p.lock = 0; p.src = undefined; p.key = '-'; } else { p.held = strain(a, calm); if (a > PULL.pop && Math.floor(a * 2) !== Math.floor((a - dt) * 2)) P.toy('creak', { semi: NOTE[p.i] + 3, vol: 0.6 }); } } p.update(t, calm, dt, this.mine ? !this.asleep : !this.wet, P.me ? cl((P.me.x - p.x) / 2.5, -1, 1) : 0); }
    // the cloud: at work over the row, over the pot that is being planted, or sulking at the end of the fence
    const on = this.rain > t, k = this.pick; C.quick = on || !!this.rub; if (k) C.to.set(this.pots[k.i].x, 2.45, this.pots[k.i].z - 0.25); else if (this.rub?.to !== undefined && this.rub.moved) { C.to.set(this.rub.to, 2.15, 4.05); if (!this.weak && t - (this.rub.t || 0) > 0.07) { this.rub.t = t; const near = this.pots.find((p) => abs(p.x - C.at.x) < 0.6); this.drop(C.at.x + (Math.random() - 0.5) * 0.4, ++this.rub.n % 14, this.rub.n % 2 === 0, near); } } else if (on && !this.weak) C.to.set(-2.25 + cl((1.35 - this.rain + t - 0.1) / 0.75) * 4.5, 2.15, 4.05); else C.to.set(this.W.tall ? -2.85 : -3.95, (this.W.tall ? 2.7 : 2.5) - (this.asleep ? 0.15 : 0), 0.5); // over its own door, where it is in nobody's way
    C.wring += ((on || this.rub ? (this.weak ? 0.3 : 1) : 0) - C.wring) * min(1, dt * 14); const s = this.asleep && this.mine; C.set(k ? 'grump' : on || this.rub ? (this.weak ? 'peek' : 'squeeze') : C.proud > t ? 'proud' : s ? 'sleep' : 'grump', k ? k.w : null, !!k); C.update(t, dt, calm);
    if (k) k.up.forEach((o, j) => { const u = cl((t - k.at - j * 0.08) / 0.3), n = k.up.length; o.position.set(this.pots[k.i].x + (j - (n - 1) / 2) * 0.62, 1.2 + sin(u * PI) * 0.5 + (calm ? 0 : abs(sin(t * 4 + j * 1.6)) * 0.12), this.pots[k.i].z + 0.25); o.rotation.set(0, calm ? 0 : sin(t * 2 + j) * 0.4, calm ? 0 : sin(t * 4 + j * 1.6) * 0.12); o.scale.setScalar(max(0.01, 0.55 * u)); });
    this.rest();
  }
  /** The button and the arrow. */
  rest(first) {
    const d = first ? null : this.deed(), k = d?.k || ''; if (k !== this.key) { this.key = k; this.since = this.P.t; const has = this.el.contains(document.activeElement); this.el.innerHTML = d ? `<button class="btn${d.go ? ' go' : ' sun'}">${d.html}</button>` : ''; if (has) this.el.querySelector('button')?.focus({ preventScroll: true }); }
    const a = this.P.air.some((q) => q.o.userData.g) || this.P.hats.some((h) => h.o.userData.g) ? null : d?.at; /* a thing on its way home is what you look at; the button is there for whoever is in a hurry */ this.pt.style.display = a && !document.querySelector('.modal') ? '' : 'none'; if (a) { const [x, y] = this.W.project(new THREE.Vector3(...a)), b = this.W.calm ? 0 : abs(sin(this.P.t * 5)) * 12; this.pt.style.transform = `translate(${cl(x, 26, innerWidth - 26).toFixed(1)}px,${(max(innerHeight < 560 ? 70 : 150, y) - b).toFixed(1)}px) translate(-50%,-100%)`; }
  }
  dispose() {
    this.close(); this.el.remove(); this.pt.remove(); const seen = new Set(), l = [...this.pots.map((p) => p.g), this.cloud.g, ...Object.values(this.kit.faces), this.kit.awake, ...this.kit.wear, ...Object.values(this.kit.nose), this.kit.leaves, this.kit.mound, this.kit.crumb, this.kit.arm, this.kit.mitt, this.kit.ring, ...Object.values(this.kit.GHOSTS)]; for (const o of l) { o.removeFromParent(); o.traverse((m) => { if (!m.isMesh || seen.has(m.geometry)) return; seen.add(m.geometry); m.geometry.dispose(); if (!m.userData.hull) m.material.dispose(); }); }
  }
}
