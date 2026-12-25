import * as THREE from 'three';
import './island.css';
import { Island, DOORAT, H, PLACE, ROOM } from './island.js';
import { People, F } from './people.js';
import { hatTop } from './avatar.js';
import { doorPic } from './doorpic.js';
import { Garden } from './garden.js';
import { MoveKey } from './waving.js';
import { VOICE, thing } from './things.js';
import { SIGNAL, handful, signal, spring } from './pots.js';
import { bud, clearKit, KINDS } from './sprout.js';
import { openBook } from './book.js';
import { guestText, personCard } from './visit.js';
import { nameOf, lineOf } from './thingwords.js';
import { between } from './crossing.js';
import { unkept } from './homeset.js';
import { buzz } from './phone.js';
import { GAP, THINGS, chain } from '../shared/garden.js';
import { ACTS, SAY, SNOWBALL } from '../shared/town.js';
import { nameText } from '../shared/catalog.js';
/** You on a floating island, yours or a friend's: who is there, how a thing gets from the pot over somebody's head to its place, and the chain through the home. The garden itself is src/garden.js, the pictures are src/island.js, src/things.js and src/pots.js. Made by landed() in src/main.js. */
const { sin, PI, abs, max, min, exp, hypot, random } = Math, cl = (v, a = 0, b = 1) => max(a, min(b, v)), $ = (s) => document.querySelector(s), SPEED = 3.4, BACK = '#fff1d6';
/** What sparkles when a thing does its trick: [colours, how many, shape, how fast upwards]. */
const GLITTER = { 'jelly-armchair': [['#ff5a4a', '#ffc0d6'], 5, 0, 3], 'disco-lamp': [['#ff4f9a', '#ffe03a', '#4fc3e8', '#a6d93a'], 16, 0, 3.4], 'puddle-piano': [['#4fc3e8', '#a9e6ff', '#ffffff'], 8, 0, 4], trampomelon: [['#241c2b'], 8, 0, 6], 'yawning-moon': [['#ffe27a', '#ffffff'], 4, 1, 1], 'fish-window': [['#a9e6ff', '#ffffff'], 7, 4, 2.6], 'beach-ghost': [['#ffd76a', '#ffffff'], 6, 0, 3], 'tuck-in-bed': [['#b99af0', '#ffffff'], 4, 0, 1.6], 'grumble-rug': [['#6cc06f', '#b9f08a'], 9, 0, 2.6], 'hothead-toaster': [['#ffb14a', '#ffe08a'], 7, 0, 4.4], 'cuckoo-chop': [['#f0c08a', '#c98b5a'], 7, 0, 3.4], 'huffy-kettle': [['#ffffff', '#dff4ff'], 7, 0, 3] };
export class IslandPlay {
  constructor(app, ui) {
    Object.assign(this, { app, ui, W: app.world, t: 0, ps: new Map(), me: null, sent: 0, keys: new Set(), due: [], air: [], hats: [], run: null, taps: [], boops: 0, arriving: false, body: false, touched: 0 }); this.isle = new Island(this.W, { things: {} }); this.isle.open(); this.people = new People(this.W);
    $('#game-ui').innerHTML = `<div class="tbar ibar"><button class="btn small" id="ib">${doorPic}Town</button><button class="btn small sun" id="ibk">Book</button><button class="btn small" id="iset">Settings</button></div><div class="isay"><button class="btn small" id="is">Say</button><button class="btn small" id="im">Move</button></div>`; this.lay = document.createElement('div'); this.lay.className = 'folk'; $('#pops').append(this.lay); this.garden = new Garden(this); this.wave = new MoveKey(this);
    $('#ib').onclick = () => ui.home(); $('#iset').onclick = () => ui.settings(); $('#ibk').onclick = () => this.mine && openBook(ui, this.home); $('#is').onclick = () => this.list(SAY, (i) => { ui.send({ t: 'say', i }); this.speak(this.me, i); }); $('#im').onclick = () => this.list(ACTS.slice(0, SNOWBALL), (i) => { ui.send({ t: 'act', i }); this.act(this.me, i); });
    this.cast = new THREE.Raycaster(); this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const c = $('#c'), typing = (e) => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('.modal');
    this.on = {
      pointerdown: (e) => { if (e.target !== c || e.isPrimary === false) return; app.audio.unlock(); this.menu?.remove(); this.menu = null; document.activeElement?.blur?.(); this.tap(e.clientX, e.clientY); },
      pointermove: (e) => { if (e.isPrimary === false) return; this.garden.move(e.clientX, e.clientY); const h = this.long; if (h && hypot(e.clientX - h.x, e.clientY - h.y) > 14) this.long = null; if (this.held && performance.now() - this.sent > 160) this.ground(e.clientX, e.clientY); },
      pointerup: () => this.lift(), pointercancel: () => this.lift(), keydown: (e) => this.key(e), keyup: (e) => this.keys.delete(e.key), blur: () => { this.keys.clear(); this.lift(); },
    }; this.typing = typing; for (const [k, f] of Object.entries(this.on)) addEventListener(k, f);
  }
  lift() { this.held = false; this.long = null; this.garden.release(); }
  key(e) {
    if (e.key === 'Escape') { const b = $('.modal [data-back]'); if (b) return void b.click(); }
    if (this.typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const g = this.garden, k = e.key; if (/^[1-4]$/.test(k)) { if (!e.repeat) { this.app.audio.unlock(); g.tap(+k - 1); } return; } if (k === 'Escape') { g.close(); this.menu?.remove(); this.menu = null; return; }
    if (k === ' ') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (!e.repeat) { this.app.audio.unlock(); g.press(); } return; } if (!k.startsWith('Arrow')) return; e.preventDefault(); if (g.pick) { if (!e.repeat) g.sky(g.pick.w + (/Right|Down/.test(k) ? 1 : -1)); return; } this.keys.add(k);
  }
  list(words, fn) { const was = this.menu; was?.remove(); this.menu = null; if (was?.words === words) return; this.garden.close(); const d = document.createElement('div'); d.className = 'saylist panel'; d.words = words; d.innerHTML = words.map((w, i) => `<button data-i="${i}">${w}</button>`).join(''); d.onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i === undefined) return; fn(+i); d.remove(); this.menu = null; }; $('#game-ui').append(d); this.menu = d; }

  // ---------- time, sound, and everything that flies ---------- No timers: when the island goes, all of this simply stops.
  after(s, fn) { this.due.push([this.t + s, fn]); }
  toy(n, o) { this.app.audio.toy(n, o); }
  /** o flies in an arc. to: a point or a function that says where it is now. scale: [from, to]. turn: how far it rolls over, in radians. */
  fly(o, { from, to, secs, up = 1, turn = 0, spin = 0, scale, land }) { const p = from || o.position.toArray(); o.position.set(...p); this.air = this.air.filter((a) => a.o !== o); this.air.push({ o, from: [...p], to, secs, up, turn, spin, scale, land, a: 0, rx: o.rotation.x, ry: o.rotation.y }); }
  /** o goes to a point in hops, like something with very short legs. */
  hops(o, to, scale, done, n = 0) {
    const a = o.position, d = hypot(to[0] - a.x, to[2] - a.z), left = max(1, min(4, Math.round(d / 1.5))), f = 1 / left, last = left === 1, q = [a.x + (to[0] - a.x) * f, last ? to[1] : hypot(a.x + (to[0] - a.x) * f - ROOM.x, a.z + (to[2] - a.z) * f - ROOM.z) < ROOM.r ? H : 0, a.z + (to[2] - a.z) * f], s0 = o.scale.x;
    this.fly(o, { to: q, secs: last ? 0.42 : 0.3, up: 0.75 + n * 0.12 + (last ? max(0, to[1] - a.y) * 0.4 : 0), scale: [s0, s0 + (scale - s0) * f], spin: last ? 0 : (n % 2 ? -1 : 1) * 0.5, land: () => { this.toy(last ? 'thump' : 'boing', { semi: n * 3, vol: 0.75 }); this.dust(q); if (last) done?.(); else this.hops(o, to, scale, done, n + 1); } }); this.toy('plip', { semi: n * 3, vol: 0.4 });
  }
  dust([x, y, z], n = 5) { this.W.sparks.emit({ at: { x, y: y + 0.08, z: z + 0.2 }, n, colors: [BACK, '#ffe08a'], size: 0.17, speed: 2, up: 0.5, life: 0.35, shape: 0, gravity: 1, drag: 3 }); }

  // ---------- messages ----------
  /** true: that was for us. */
  msg(m) {
    const p = this.ps.get(m.id); if (m.t === 'isle') this.enter(m);
    else if (m.t === 'in') { this.add(m.p); this.step(this.ps.get(m.p.id), 0); } else if (m.t === 'out') { if (p) { this.isle.swingTo = 1; this.after(0.5, () => { this.isle.swingTo = 0; }); } this.gone(m.id); } else if (m.t === 'walk') { const go = () => { p.tx = m.x; p.tz = m.z; }; if (p?.hide || p?.out) this.after(0.8, go); /* still tumbling out of the door: then it goes on from there */ else if (p) go(); } else if (m.t === 'say') this.speak(p, m.i); else if (m.t === 'act') this.act(p, m.i); else if (m.t === 'touch') this.play(m.at, p);
    else if (m.t === 'grow') { for (const e of m.e) this.garden.event(e, m.id); this.show(m.home); } else if (m.t === 'nogrow') { this.show(m.home); this.garden.no(m); } else return ['gate', 'came', 'fluff', 'bag'].includes(m.t); return true;
  }
  /** Out of the door. Everything that can move waits until the picture has opened. */
  enter(m) {
    for (const id of [...this.ps.keys()]) this.gone(id); for (const a of this.air) a.o.removeFromParent(); this.air = []; this.due = []; this.blowing = 0; this.boops = 0; this.run = this.off = null; this.bye = false; this.mine = m.mine; this.you = m.you; for (const at of Object.keys(this.isle.things)) this.isle.take(at); this.gift?.removeFromParent(); this.gift = null;
    for (const c of m.all) this.add(c); this.me = this.ps.get(m.you); this.show(m.home, true); $('#ibk').style.display = m.mine ? '' : 'none'; const came = m.news.find((n) => n.e === 'came' && m.home.things[THINGS[n.g].place]?.g === n.g);
    if (came) { const at = THINGS[came.g].place, o = this.gift = this.isle.things[at]; o.userData.free = true; o.position.set(DOORAT[0] + 1.95, 0, DOORAT[1] + 1.45); o.rotation.set(0, -0.5, 0); o.scale.setScalar(PLACE[at][4] * 0.8); }
    this.arriving = true; this.waiting = { came, news: m.news, kept: m.kept, things: Object.keys(m.home.things).length }; if (this.me) { this.me.x = DOORAT[0] + 0.35; this.me.z = DOORAT[1] + 0.75; this.me.hide = true; } this.isle.cam(this.me || { x: 0, z: 2 }, true);
    if (this.W.compile) { const g = this.spare = new THREE.Group(); for (const k of Object.keys(KINDS)) g.add(handful(k), bud(k)); this.sig ||= Object.fromEntries(Object.keys(SIGNAL).map((k) => [k, [signal(k)]])); for (const [o] of Object.values(this.sig)) g.add(o); this.isle.g.add(g); this.after(0.4, () => { for (const [o] of Object.values(this.sig)) { o.visible = false; this.isle.isle.add(o); } g.removeFromParent(); this.spare = null; }); g.position.y = -20; }
  }
  /** The line was gone for a moment, and this is the island again: we stay where we stand, and only what has changed meanwhile changes. false: too much has happened, so better come in afresh. */
  renew(m) {
    const me = this.me, who = (p) => JSON.stringify([p.name, p.country, p.look]); if (!me || this.waiting || this.arriving || m.mine !== this.mine || m.news.some((n) => n.e === 'came')) return false;
    for (const p of [...this.ps.values()]) if (p !== me && !m.all.some((c) => c.id === p.id && who(c) === who(p))) this.gone(p.id); this.ps.delete(me.id); me.id = this.you = m.you; this.ps.set(me.id, me);
    for (const c of m.all) { const p = this.ps.get(c.id); if (!p) this.add(c); else if (p !== me) { p.tx = c.x; p.tz = c.z; } } for (const p of this.garden.pots) if (!p.out) { if (p.held || p.lock > this.t) p.key = '-'; p.lock = 0; p.held = null; p.src = undefined; } this.show(m.home); this.tell(m.news, 0.6); this.sent = 0; this.go(me.tx, me.tz); return true;
  }
  /** The hall of doors has let us out. */
  begin() {
    const { came, news, kept, things } = this.waiting, me = this.me; this.waiting = null; if (me) this.step(me, 0.05); let s = 1.1;
    if (came) { this.greet(came); s = 5.2; } else this.after(0.75, () => { this.arriving = false; });
    s = this.tell(news.filter((n) => n !== came), s);
    if (this.mine && !this.ui.local && kept === false && things > 1) this.after(s, () => unkept(this.ui.toast));
  }
  /** What happened while we were away, one after the other, from s seconds on. Returns when the last one is over. */
  tell(news, s) {
    for (const n of news) { const f = { night: () => { this.garden.pots[n.i].knock = this.t; this.garden.leaves(this.garden.pots[n.i]); this.toy('yip', { semi: 3 }); this.speakAt(this.garden.pots[n.i].g, 'A fluff moved in!', 2.6); }, ripe: () => { const p = this.garden.pots[n.i]; p.knock = this.t; this.toy('giggle'); this.garden.leaves(p); }, wind: () => this.blow(n.k), blown: () => this.blow(n.k, n.i), guest: () => { for (const i of n.n) this.garden.pots[i].knock = this.t; this.toy('blub'); this.speakAt(this.garden.pots[1].g, guestText(n), 3); } }[n.e]; if (f) { if (n.e === 'wind') this.blowing = (this.blowing || 0) + 1; this.after(s, f); s += n.e === 'ripe' ? 0.35 : 2.9; } } return s;
  }
  /** Somebody comes through the purple door: it flies open, out they tumble, and it slams behind them. */
  step(p, wait) {
    if (!p) return; const [x, z] = [p.tx, p.tz]; p.x = DOORAT[0] + 0.35; p.z = DOORAT[1] + 0.75; p.tx = p.x; p.tz = p.z; p.hide = true; this.after(wait, () => { this.isle.swingTo = 1; this.toy('creak', { semi: 9, vol: 0.6 }); }); this.after(wait + 0.16, () => { p.hide = false; p.out = { a: 0, x0: p.x, z0: p.z, x, z }; this.toy('boing', { semi: 2 }); }); this.after(wait + 0.62, () => { this.isle.swingTo = 0; }); this.after(wait + 0.78, () => { this.toy('knock'); this.dust([DOORAT[0] + 0.3, 0, DOORAT[1] + 0.5]); if (p === this.me) this.W.punch = this.W.calm ? 0 : 0.25; });
  }
  /** The first thing you ever grew has waited beside the door. It sees you, cannot believe it, and hops in by itself. */
  greet({ g }) {
    const o = this.gift, at = THINGS[g].place, u = o.userData, [x, y, z, r, s] = PLACE[at], T = (a, f) => this.after(a, () => this.gift === o && f()); T(0.95, () => { u.tap = this.t; this.toy('gasp'); this.hop(o, 0.9); }); T(1.5, () => { this.toy('giggle'); this.hop(o, 0.5); }); T(1.85, () => this.hop(o, 0.5)); T(1.9, () => this.name(g, 0));
    T(2.5, () => this.hops(o, [x, y, z], s, () => { this.gift = null; this.settle(o, at, r); this.after(0.45, () => this.play(at)); this.arriving = false; }));
  }
  hop(o, h) { const p = o.position.toArray(), s = o.scale.x; this.fly(o, { to: p, secs: 0.3, up: h, scale: [s, s], land: () => { this.toy('boing', { semi: 4, vol: 0.6 }); this.dust(p, 3); } }); }
  /** It stands where it belongs, and everything around it jumps. */
  settle(o, at, r) { o.rotation.y = r; this.isle.seat(o); this.isle.wob(at, this.t, 1.5); const p = PLACE[at]; for (const [k, q] of Object.entries(PLACE)) if (k !== at && hypot(q[0] - p[0], q[2] - p[2]) < 2.7) this.isle.wob(k, this.t + 0.06, 0.5); this.W.sparks.emit({ at: { x: p[0], y: p[1] + 0.7, z: p[2] + 0.4 }, n: 12, colors: ['#ffd21f', '#ff5fae', '#4fc3e8', BACK], size: 0.2, speed: 4, up: 2, life: 0.6, shape: 0, gravity: 5 }); if (!this.W.calm) this.W.punch = 0.4; this.W.r.shadowMap.needsUpdate = true; buzz(25); }
  /** The wind brings a seed over the fence. It lands on your head, or in the pot it was meant for. */
  blow(k, i) { const o = handful(k), p = this.me; this.isle.isle.add(o); this.toy('whistle'); const pot = i === undefined ? null : this.garden.pots[i]; this.fly(o, { from: [5.5, 3.4, 1], to: () => (pot ? [pot.x, 0.8, pot.z] : this.head(p)), secs: 1.1, up: 1.4, turn: 13, scale: [0.6, 0.6], land: () => { if (!pot) this.blowing--; if (pot) { o.removeFromParent(); pot.knock = this.t; this.garden.leaves(pot); this.toy('boop'); return; } this.wear(p, o, 1.1, () => this.pocket(o)); this.bonk(p); } }); }
  /** Into the bag. */
  pocket(o) { const a = o.position; this.fly(o, { to: [a.x * 0.4, 1.2, 6.6], secs: 0.45, up: 1, turn: 6, scale: [o.scale.x, 0.12], land: () => { o.removeFromParent(); this.toy('note', { semi: 12 }); this.garden.nudge(); } }); }
  /** What stands in the pots and in the room now. Things that are still in the air come down by themselves. */
  show(home, all) {
    this.home = home; const T = this.isle.things, flying = new Set(this.air.map((a) => a.o.userData.g).concat(this.hats.map((h) => h.o.userData.g), this.garden.pots.filter((p) => p.out).map((p) => p.out.g)));
    for (const at of Object.keys(T)) if (!home.things[at]) this.isle.take(at); for (const [at, { g, coat }] of Object.entries(home.things)) { const o = T[at]; if (o ? o.userData.g !== g || (o.userData.coat !== coat && !flying.has(g)) : !flying.has(g)) this.isle.put(at, g, coat); } this.garden.show(home, this.mine, all); if (this.mine) this.ready();
  }

  // ---------- a present ----------
  head(p) { return p ? [p.x, 1.96 + hatTop(p.look) + (p.y || 0), p.z + 0.12] : [0, 1.7, 2]; }
  nearest(x, z, not) { let b = this.me && !this.me.hide && hypot(this.me.x - x, this.me.z - z) < 4.5 ? this.me : null, d = 9; if (!b) for (const p of this.ps.values()) { const q = hypot(p.x - x, p.z - z); if (p !== not && !p.hide && q < d) { d = q; b = p; } } return b; }
  /** Something hits a head: it goes flat, and comes back up again. */
  bonk(p, hard = 1) { p.sq = this.t; p.hard = hard; this.toy('bonk', { vol: 0.7 + 0.3 * hard }); this.W.sparks.emit({ at: { x: p.x, y: 2, z: p.z + 0.3 }, n: 5, colors: ['#ffd21f', '#ffffff'], size: 0.2, speed: 3, up: 1.5, life: 0.4, shape: 1, gravity: 0 }); }
  /** o sits on somebody's head for a while. */
  wear(p, o, secs, then) { for (const h of this.hats) if (h.p === p && !h.then) h.end = 0; this.hats.push({ p, o, end: this.t + secs, then, s: o.scale.x, at: this.t }); }
  /** What stands in a pot is built and compiled long before it is pulled, so the POP never waits. */
  ready() {
    this.soon ||= new Map(); for (const p of this.home.pots) { if (!p?.g || p.l.length < 2) continue; const got = this.home.got?.[p.g], coat = got === 1 ? 1 : got === 3 ? this.home.things[THINGS[p.g].place]?.coat || 0 : 0, k = `${p.g}${coat}`; if (this.soon.has(k)) continue; this.soon.set(k, null); this.after(this.soon.size * 0.35, () => { const o = this.isle.make(p.g, coat); this.soon.set(k, o); this.W.compile([o]).catch(() => {}); }); }
  }
  fetch(g, coat) { const k = `${g}${coat}`, o = this.soon?.get(k); this.soon?.delete(k); return o || this.isle.make(g, coat); }
  /** Out of the pot. e: { g, place, first | coat, back | over, back }. */
  born(e, at) {
    const { g } = e, o = this.fetch(g, e.coat ? 1 : e.over ? this.home.things[e.place]?.coat || 0 : 0), s = PLACE[e.place][4], p = this.nearest(at.x, at.z), small = min(1, 1.15 / (this.wide(o) || 1)); o.userData.at = e.place; o.userData.free = true; this.isle.isle.add(o); o.scale.setScalar(0.3);
    this.fly(o, { from: [at.x, at.y, at.z], to: () => (p ? this.head(p) : [at.x, 0, at.z - 1]), secs: 0.8, up: 1.9, spin: 6.283, scale: [0.3, small, 1.25 * small], land: () => { if (p) { this.bonk(p, 1.4); this.wear(p, o, e.over ? 0.9 : 1.25, () => this.send(o, e, s)); } else this.send(o, e, s); buzz(20); } }); this.name(g, 0.3, e); if (e.first || e.coat) this.after(0.1, () => { this.W.confetti.emit({ at: { x: at.x, y: 1.2, z: at.z }, n: this.W.small ? 26 : 44, colors: ['#ffd21f', '#ff5fae', '#4fc3e8', '#a6d93a'], size: 0.13, speed: 3, up: 6, life: 2, shape: 3, gravity: 6, drag: 1 }); [0, 4, 7, 12].forEach((n, i) => this.after(i * 0.08, () => this.toy('note', { semi: n }))); }); if (e.back) this.after(0.25, () => { const q = handful(e.back); this.isle.isle.add(q); this.fly(q, { from: [at.x, at.y, at.z], to: [at.x * 0.7, 0.35, at.z + 0.75], secs: 0.45, up: 1, turn: 7, scale: [0.3, 0.6], land: () => { this.toy('plip', { semi: 7 }); this.after(1.2, () => this.pocket(q)); } }); });
  }
  wide(o) { const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); return max(s.x, s.y) / (o.scale.x || 1); }
  /** Down from the head and home, or away. */
  send(o, e, s) {
    const [x, y, z, r] = PLACE[e.place], old = this.isle.things[e.place]; if (e.over) { o.userData.tap = this.t; this.sing(e.g); this.after(0.7, () => this.hops(o, [-1.5, 0, 5.15], 0.55, () => { this.speakAt(o, 'Bye!'); this.hop(o, 0.4); this.after(0.75, () => { this.toy('whistle'); this.fly(o, { to: [-2.5, -11, 12], secs: 1.5, up: 5, turn: 9, scale: [0.55, 0.2], land: () => o.removeFromParent() }); }); })); return; }
    this.hops(o, [x, y, z], s, () => { if (old && old !== o) { this.poof(e.place); } const now = this.isle.things[e.place]; if (now && now !== o) now.removeFromParent(); this.isle.things[e.place] = o; this.settle(o, e.place, r); const c = this.home.things[e.place]?.coat; if (c !== undefined && c !== o.userData.coat) this.isle.put(e.place, e.g, c); this.after(0.5, () => this.play(e.place)); });
  }
  poof(at) { const [x, y, z] = PLACE[at]; this.W.sparks.emit({ at: { x, y: y + 0.5, z: z + 0.4 }, n: 14, colors: ['#ffffff', '#ffe27a', '#ff9fc4'], size: 0.3, speed: 3, up: 1.5, life: 0.5, shape: 0, gravity: 0, drag: 2 }); this.toy('puff'); }
  /** The other coat: a quick turn behind a puff. */
  dress(e) { this.isle.put(e.place, e.g, e.coat); this.isle.poke(e.place, this.t); this.isle.wob(e.place, this.t, 1.6); this.poof(e.place); this.toy('squeak', { semi: e.coat ? 7 : 0 }); }
  /** Its name, big, for two seconds. */
  name(g, wait, e = {}) { this.after(wait, () => { this.tag?.remove(); const d = this.tag = document.createElement('div'); d.className = 'iname'; d.setAttribute('role', 'status'); d.innerHTML = `<b>${nameOf(g)}!</b><i>${e.over ? 'It says hello, and off it goes!' : e.coat ? 'In a brand new coat!' : lineOf(g)}</i>`; this.lay.append(d); this.after(2.6, () => d.remove()); }); }

  // ---------- the chain ----------
  /** A finger, a key or the button on a thing. Three quick ones, and it shows what else it can do. */
  boop(at) { if (!this.isle.things[at] || this.gift === this.isle.things[at]) return; this.boops++; const now = performance.now(); if (now - this.touched > 260) { this.touched = now; this.ui.send({ t: 'touch', at }); } buzz(12); this.play(at, this.me); }
  /** Somebody touched a thing: it answers at once, and the others one after the other, the same on every page. */
  play(at, who) {
    const T = this.isle.things; if (!T[at] || !this.home.things[at] || T[at].userData.free) return; const t = this.t; this.taps = this.taps.filter((q) => t - q[1] < 2 && q[0] === at); this.taps.push([at, t]); const silly = this.taps.length >= 3; if (silly) { this.taps = []; if (who === this.me) this.app.silly = true; } this.trick(at, silly, 0); if (who) this.look(at, 1.2); if (this.run && t - this.run.t < 1.4 && this.run.at === at) return; const l = chain(this.home.things, at); this.run = { at, t };
    l.forEach((c, i) => { if (!c.by) return; const s = c.ms / 1000; this.after(s - GAP / 1000, () => this.pass(c.by, c.at)); this.after(s, () => { if (!T[c.at] || T[c.at].userData.free) return; this.trick(c.at, false, i); this.look(c.at, 0.6); }); });
    if (l.length > 2) this.after(l.at(-1).ms / 1000 + 0.55, () => { for (const p of this.ps.values()) if (!p.act && p.tx === p.x) this.jump(p, random() * 0.15, 0.55, 2); this.toy('giggle', { semi: 3 }); [0, 4, 7, 12].slice(0, l.length - 1).forEach((n, i) => this.after(i * 0.07, () => this.toy('note', { semi: 12 + n, vol: 0.6 }))); });
  }
  /** What one gives flies over to the next, which hears it. */
  pass(a, b) {
    const A = this.isle.things[a], B = this.isle.things[b]; if (!A || !B) return; const k = THINGS[A.userData.g].gives, pool = (this.sig ||= {}), o = (pool[k] ||= []).find((m) => !m.visible) || pool[k][pool[k].push(signal(k)) - 1], p = (q) => { const [x, y, z] = PLACE[q]; return [x, y + 0.75, z + 0.3]; }; if (!o.parent) this.isle.isle.add(o); o.visible = true; this.fly(o, { from: p(a), to: p(b), secs: GAP / 1000, up: 0.9, turn: k === 'ball' || k === 'light' ? 5 : 0, scale: [0.6, 1.5], land: () => { o.visible = false; } }); this.air.at(-1).chain = true;
  }
  /** A thing shows what it can do. n: which link of the chain it is; every link sounds a little higher. */
  trick(at, silly, n) {
    const o = this.isle.things[at], g = o.userData.g, [c, q, shape, up] = GLITTER[g], [x, y, z] = PLACE[at]; this.isle.poke(at, this.t, silly); this.sing(g, n * 2, silly); this.W.sparks.emit({ at: { x, y: y + 0.8, z: z + 0.35 }, n: silly ? q * 2 : q, colors: c, size: silly ? 0.24 : 0.18, speed: 3, up, life: 0.7, shape, gravity: 7 }); this.react(g, silly, x, z);
  }
  sing(g, semi = 0, silly) { (VOICE[g] || []).forEach(([v, s, secs], i) => this.after(i * 0.11, () => this.toy(v, { semi: s + semi + (silly ? 5 : 0), secs: secs || 1, vol: 0.85 }))); if (silly) this.after(0.25, () => this.toy({ 'jelly-armchair': 'hic', 'yawning-moon': 'snore', 'cuckoo-chop': 'bonk', 'hothead-toaster': 'boing', 'huffy-kettle': 'burp', 'grumble-rug': 'giggle', 'tuck-in-bed': 'purr', trampomelon: 'whistle' }[g] || 'squeak')); }
  /** People cannot help joining in. */
  react(g, silly, x, z) {
    const all = [...this.ps.values()].filter((p) => !p.hide), idle = (p) => !p.out && abs(p.tx - p.x) + abs(p.tz - p.z) < 0.1; all.forEach((p, i) => { const near = hypot(p.x - x, p.z - z) < 3.2, w = i * 0.28;
      if (g === 'disco-lamp' && idle(p)) this.after(w * 0.3, () => { p.act = { i: 1, t: silly ? -1.4 : -0.2 }; }); else if (g === 'yawning-moon') this.after(0.5 + w, () => { p.yawn = this.t; this.toy('yawn', { semi: i * 3, secs: 0.8, vol: 0.55 }); }); else if (g === 'beach-ghost') this.jump(p, w * 0.3, silly ? 1.1 : 0.6); else if (g === 'trampomelon' && (near || silly)) this.jump(p, w * 0.3, silly ? 2.3 : 1.3); else if (g === 'jelly-armchair' && silly) [0, 0.45, 0.9].forEach((s) => this.jump(p, s + w * 0.2, 0.3)); else if (g === 'grumble-rug' && near) { p.sq = this.t + 0.1; p.hard = 0.5; } else if (g === 'huffy-kettle' && (near || silly)) this.after(0.7, () => { this.W.sparks.emit({ at: { x: p.x, y: 2.9, z: p.z + 0.2 }, n: silly ? 9 : 5, colors: ['#4fc3e8', '#a9e6ff'], size: 0.2, speed: 0.5, life: 0.4, shape: 0, gravity: 16, spread: 0.3 }); this.after(0.3, () => { p.sq = this.t; p.hard = 0.5; this.toy('plip', { semi: 5 }); }); }); });
    if (g === 'hothead-toaster' && silly) { const p = this.nearest(x, z), o = this.toast(); if (p) { this.isle.isle.add(o); this.fly(o, { from: [x, 1.3, z], to: () => this.head(p), secs: 0.75, up: 1.8, turn: 13, scale: [0.9, 1.3], land: () => { this.bonk(p, 0.8); this.wear(p, o, 3); } }); } }
  }
  toast() { if (!this.slice) { const t = thing('hothead-toaster'); this.slice = t.children[2].clone(); } const o = this.slice.clone(); o.position.set(0, 0, 0); o.rotation.set(1.4, 0, 0); o.visible = true; const g = new THREE.Group(); g.add(o); return g; }
  jump(p, wait, h, act) { this.after(wait, () => { if (p.hide || p.hop) return; p.hop = { a: 0, h: this.W.calm ? h * 0.3 : h, d: 0.3 + h * 0.22 }; if (act !== undefined && !p.act) p.act = { i: act, t: 0.9 }; }); }
  look(at, secs) { const [x] = PLACE[at]; for (const p of this.ps.values()) { p.see = x; p.seeT = this.t + secs; } }

  // ---------- people ----------
  add(c) { this.gone(c.id); const me = c.id === this.you, p = { ...c, tx: c.x, tz: c.z, face: 1, y: 0, sq: -9, yawn: -9, m: this.people.add(c.look, me), s: this.isle.blob.clone(), el: document.createElement('div') }; p.el.className = `nm${me ? ' me' : ''}`; p.el.innerHTML = `<img src="${this.ui.flag(c.country)}" alt="">${me ? 'You' : nameText(c.name)}`; this.lay.append(p.el); this.isle.g.add(p.m, p.s); this.ps.set(c.id, p); }
  gone(id) { const p = this.ps.get(id); if (!p) return; for (const h of this.hats) if (h.p === p) h.end = 0; this.people.drop(p.m); p.s.removeFromParent(); p.el.remove(); p.bub?.remove(); this.ps.delete(id); if (this.me === p) this.me = null; }
  speak(p, i) { if (!p || !SAY[i] || (p !== this.me && this.app.muted)) return; p.bub?.remove(); const b = p.bub = document.createElement('div'); b.className = 'bubble tb'; b.textContent = SAY[i]; this.lay.append(b); this.after(3.2, () => b.remove()); this.app.audio.fx('emote'); }
  /** A thing or a pot says something: goodbye, or what happened while you were away. */
  speakAt(o, w, secs = 1.2) { const [x, y] = this.W.project(o.position.clone().add(new THREE.Vector3(0, 1.3, 0))), b = document.createElement('div'); b.className = 'bubble tb news'; b.textContent = w; this.lay.append(b); const q = b.offsetWidth / 2 + 12; b.style.left = `${cl(x, q, innerWidth - q)}px`; b.style.top = `${max(150, y)}px`; this.after(secs, () => b.remove()); }
  act(p, i) { if (p) { p.act = { i, t: 0 }; if (i === 2) this.jump(p, 0, 0.5); } }
  go(x, z) { if (!this.me || this.me.out || this.me.hide) return; this.me.rush = false; [this.me.tx, this.me.tz] = this.isle.stand(x, z); const now = performance.now(); if (now - this.sent < 125) return void (this.late = true); this.sent = now; this.late = false; this.ui.send({ t: 'walk', x: this.me.tx, z: this.me.tz }); }
  /** Come here, there is something to do. */
  come(x, z, rush) { if (!this.me || hypot(this.me.x - x, this.me.z - z) < 0.5) return; this.go(x, z); this.me.rush = rush; }

  // ---------- fingers ----------
  ground(x, y) { this.cast.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.W.cam); const q = this.cast.ray.intersectPlane(this.plane, new THREE.Vector3()); if (q) this.go(q.x, q.z); }
  /** A finger: the cloud, a pot, somebody, a thing, or the ground. */
  tap(x, y) {
    if (!this.home || this.arriving) return; const at = (X, Y, Z) => this.W.project(new THREE.Vector3(X, Y, Z)), u = innerHeight / 20, far = ([a, b]) => hypot(a - x, b - y), G = this.garden; if (G.hold(x, y)) return;
    let pot = -1, pd = u * 1.25; for (const p of G.pots) { const d = min(far(at(p.x, 0.45, p.z)), p.src?.s > 1 ? far(at(p.x, 1.15, p.z)) : 1e9); if (d < pd) { pd = d; pot = p.i; } } if (pot >= 0) return G.tap(pot); if (G.pick) return G.close(); for (const p of this.ps.values()) if (p !== this.me && far(at(p.x, 1.1, p.z)) < u) return personCard(this.ui, p);
    let best = null, bd = far(at(DOORAT[0] + 0.08, 1.2, DOORAT[1] + 0.2)) / 1.5, door = bd < u; if (!door) bd = u * 1.25; for (const [k, o] of Object.entries(this.isle.things)) { if (o.userData.free) continue; const d = far(at(o.position.x, o.position.y + 0.5, o.position.z)); if (d < bd) { bd = d; best = k; } } if (best) { this.long = { x, y, at: best, t: this.t }; return this.boop(best); } if (door) return this.leave(); this.held = true; this.ground(x, y);
  }
  /** Back through the purple door: you walk up to it, and it opens. */
  leave() { if (!this.me || this.bye) return; this.toy('knock', { vol: 0.6 }); buzz(8); this.isle.swingTo = 0.25; this.go(DOORAT[0] + 0.55, DOORAT[1] + 1); this.me.rush = true; this.off = [this.me.tx, this.me.tz]; }
  /** On the way there. Whoever walks somewhere else meanwhile has changed their mind. */
  going() { const [x, z] = this.off, p = this.me; if (!p || p.tx !== x || p.tz !== z) { this.off = null; this.isle.swingTo = 0; } else if (hypot(p.x - x, p.z - z) < 0.15) { this.off = null; this.bye = true; this.isle.swingTo = 1; this.toy('creak', { semi: 9, vol: 0.6 }); this.ui.home(); } }
  /** A thing that is held for a moment changes its coat, if it has two. */
  press() { const h = this.long; if (!h || this.t - h.t < 0.55) return; this.long = null; const o = this.home.things[h.at]; if (this.mine && o && this.home.got[o.g] === 3) { buzz(30); this.ui.send({ t: 'coat', g: o.g, n: o.coat ? 0 : 1 }); } }

  update(dt) {
    const real = dt; dt = min(dt, 0.05); if (this.waiting && !between()) this.begin(); this.t += dt; const t = this.t, calm = this.W.calm; this.people.work(3); if (this.due.length) { const now = this.due.filter((d) => d[0] <= t).sort((a, b) => a[0] - b[0]); if (now.length) { this.due = this.due.filter((d) => d[0] > t); for (const [, f] of now) f(); } }
    const k = this.keys, m = this.me, q = m ? m.z - DOORAT[1] : 0; if (!this.off && !this.arriving && k.has('ArrowUp') && q > 0.4 && q < 1.2 && abs(m.x - DOORAT[0]) < 0.6) this.leave(); /* with the arrows you simply walk into it */ if (this.off) this.going(); else if (k.size && this.me && performance.now() - this.sent > 130) this.go(this.me.x + (k.has('ArrowRight') - k.has('ArrowLeft')) * 0.7, this.me.z + (k.has('ArrowDown') - k.has('ArrowUp')) * 0.7); else if (this.late && performance.now() - this.sent > 130 && this.me) this.go(this.me.tx, this.me.tz); this.press();
    for (const p of this.ps.values()) this.move(p, dt, t, calm);
    for (const a of [...this.air]) { a.a += dt; const u = cl(a.a / a.secs), to = typeof a.to === 'function' ? a.to() : a.to, o = a.o, s = a.scale; o.position.set(a.from[0] + (to[0] - a.from[0]) * u, a.from[1] + (to[1] - a.from[1]) * u + 4 * u * (1 - u) * a.up, a.from[2] + (to[2] - a.from[2]) * u); if (!calm) { o.rotation.x = a.rx + a.turn * u; o.rotation.y = a.ry + a.spin * u; } if (s) { const v = s[2] ? (a.a < 0.1 ? s[0] + (s[2] - s[0]) * (a.a / 0.1) : s[1] + (s[2] - s[1]) * exp(-(a.a - 0.1) * 9)) : s[0] + (s[1] - s[0]) * u, q = u < 1 && !calm && !a.turn ? 1 + 0.16 * abs(1 - 2 * u) : 1; o.scale.set(v / Math.sqrt(q), v * q, v / Math.sqrt(q)); } if (o.userData.free) this.isle.live(o, t); if (u === 1) { this.air.splice(this.air.indexOf(a), 1); o.rotation.x = a.rx; o.rotation.y = a.ry; if (s) o.scale.setScalar(s[1]); a.land?.(); } }
    for (const h of [...this.hats]) { const { p, o } = h, y = this.head(p), e = calm ? 1 : spring(t - h.at, 0.3); o.position.set(y[0], y[1] - 0.05 - (1 - (p.flat || 1)) * 1.1, y[2]); o.rotation.z = calm ? 0 : sin((t - h.at) * 9) * 0.16 * exp(-(t - h.at)) ; o.scale.set(h.s / Math.sqrt(e), h.s * e, h.s / Math.sqrt(e)); if (o.userData.free) this.isle.live(o, t); if (t > h.end) { this.hats.splice(this.hats.indexOf(h), 1); o.rotation.z = 0; o.scale.setScalar(h.s); if (h.then && h.end) h.then(); else o.removeFromParent(); } }
    if (this.gift && !this.air.some((a) => a.o === this.gift)) this.isle.live(this.gift, t); this.wave.update(dt); this.garden.update(dt); this.isle.update(t, dt); if (this.me) this.isle.cam(this.me); const A = this.app.audio; this.W.update(real, t * 1.6, 0, A.on ? A.levels() : null);
  }
  /** One person, one step. */
  move(p, dt, t, calm) {
    let mv = false, dz = 0; if (p.out) { const o = p.out; o.a += dt; const u = cl(o.a / 0.5); p.x = o.x0 + (o.x - o.x0) * u; p.z = o.z0 + (o.z - o.z0) * u; p.y = 4 * u * (1 - u) * 0.9; p.face = 1; if (u === 1) { p.out = null; p.tx = p.x; p.tz = p.z; p.y = 0; p.sq = t; p.hard = 0.9; this.toy('thump', { vol: 0.6 }); this.dust([p.x, 0, p.z]); } }
    else { const dx = p.tx - p.x; dz = p.tz - p.z; const d = hypot(dx, dz); mv = d > 0.05; if (mv) { const s = min(d, SPEED * (p.rush ? 1.9 : 1) * dt), was = d; [p.x, p.z] = this.isle.stand(p.x + dx / d * s, p.z + dz / d * s); if (abs(dx) > 0.02) p.face = Math.sign(dx); if (hypot(p.tx - p.x, p.tz - p.z) > was - s * 0.2) { p.tx = p.x; p.tz = p.z; } dz = abs(dx) * 0.6 < -dz ? -1 : 0; } else p.rush = false; if (p.hop) { p.hop.a += dt; const u = p.hop.a / p.hop.d; p.y = u < 1 ? 4 * u * (1 - u) * p.hop.h : 0; if (u >= 1) { p.sq = t; p.hard = min(1, 0.4 + p.hop.h * 0.4); p.hop = null; if (p === this.me) this.toy('thump', { vol: 0.4 }); } } }
    if (p.act && ((p.act.t += dt) > 1.8 || mv)) p.act = null; if (!mv && p.see !== undefined && t < p.seeT) p.face = Math.sign(p.see - p.x) || 1; const inn = hypot(p.x - ROOM.x, p.z - ROOM.z) < ROOM.r + 0.05 ? H : 0, a = p.act?.i, y = t - p.yawn, U = p.m.material.uniforms; U.f.value = p.out || p.hop ? F.cheer[0] : mv ? (dz < 0 ? F.walkBack : F.walk)[Math.floor(t * (p.rush ? 14 : 9)) % 2] : a === 0 ? F.wave[Math.floor(t * 7) % 2] : a === 1 ? F.dance[Math.floor(t * 4) % 4] : a === 2 ? F.cheer[0] : F.stand; U.flip.value = p.face;
    const e = 1 + (spring(t - p.sq, 0.46) - 1) * (p.hard || 1) * (calm ? 0.33 : 1) + (y < 1.1 && y > 0 ? sin(y / 1.1 * PI) * 0.17 : 0); p.flat = e; p.m.scale.set(1 / Math.sqrt(max(0.4, e)), e, 1); if (p.hide) p.m.scale.setScalar(0.001); p.m.position.set(p.x, inn + p.y + (mv ? abs(sin(t * 14)) * 0.1 : 0), p.z); p.m.quaternion.copy(this.W.cam.quaternion); if (a === 3) p.m.rotateZ(-1.5); p.s.position.set(p.x, inn + 0.03, p.z); p.s.visible = !p.hide; p.s.scale.setScalar(1 / (1 + p.y * 0.6)); p.y0 = inn;
    const low = p.z > 2.3, [X, Y] = this.W.project(low ? TMP.set(p.x, 2.15 + p.y, p.z) : TMP.set(p.x, 0, p.z + 0.35)); /* beside the pots a name goes over the head, and your own away */ p.el.style.display = p.hide || (low && p === this.me) ? 'none' : ''; p.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,${low ? '-100%' : '4px'})`; if (p.bub) { const [bx, by] = this.W.project(TMP.set(p.x, 2.35 + p.y, p.z)); p.bub.style.left = `${cl(bx, 80, innerWidth - 80)}px`; p.bub.style.top = `${max(120, by)}px`; }
  }
  /** Name or flag have changed in the settings: come in again with the new ones. */
  redress() { if (!this.ui.local) this.app.net.connect(this.app.profile).then(() => this.ui.visit(this.app.code || undefined)).catch(() => {}); }
  dispose() {
    for (const [k, f] of Object.entries(this.on)) removeEventListener(k, f); this.wave.dispose(); this.due = []; this.air = []; for (const id of [...this.ps.keys()]) this.gone(id); this.hats = []; const own = new Set(); for (const l of Object.values(this.sig || {})) for (const o of l) { o.removeFromParent(); o.traverse((m) => { if (m.isMesh && !m.userData.hull) { own.add(m.geometry); own.add(m.material); } }); } own.forEach((x) => x.dispose()); this.garden.dispose(); clearKit(); this.people.dispose(); this.people.copy.geometry.dispose(); this.isle.dispose(); this.lay.remove(); this.menu?.remove();
  }
}
const TMP = new THREE.Vector3();
