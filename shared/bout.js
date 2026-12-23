// The boxing referee. A punch takes time to arrive; what the other one is doing at that very moment decides what it does.
import { Match } from './match.js';
/** wind = ms until it lands, rest = ms before you can do something else. */
export const PUNCH = {
  jab: { name: 'Jab', wind: 300, rest: 210, dmg: 7 }, hook: { name: 'Hook', wind: 470, rest: 380, dmg: 13 }, upper: { name: 'Uppercut', wind: 640, rest: 560, dmg: 20, breaks: true }, mega: { name: 'MEGA BONK', wind: 820, rest: 700, dmg: 34, breaks: true },
};
export const DUCK = 520, DUCK_REST = 780, ROUND_MS = 60000, ROUNDS = 2;
export class Bout extends Match {
  constructor(o) { super(o); this.rand = o.rand || Math.random; this.round = 0; this.fight = false; this.p.forEach((p, i) => Object.assign(p, { i, hp: 100, free: 0, guard: false, duck: -1e9, sweet: 0, side: 1 })); }
  bot(i) { this.p[i].bot = true; this.ready[i] = true; }
  ev(m) { this.all({ t: 'ev', ...m }); }
  start() { if (this.started) return; this.started = true; this.t0 = this.now() + 3800; this.all({ t: 'start', at: this.t0 }); this.after(3800, () => this.bell()); }
  bell() { this.round++; this.gen = (this.gen || 0) + 1; for (const p of this.p) Object.assign(p, { hp: 100, free: 0, guard: false, sweet: 0, duck: -1e9 }); this.ev({ k: 'round', n: this.round, wins: this.p.map((p) => p.score), last: this.p.every((p) => p.score === ROUNDS - 1) }); this.after(2200, () => { this.fight = true; this.till = this.now() + ROUND_MS; this.ev({ k: 'go', ms: ROUND_MS }); const g = this.gen; this.after(ROUND_MS, () => g === this.gen && this.fight && this.count()); this.p.forEach((p) => p.bot && this.spar(p, g)); }); }
  /** Time is up: whoever has more left takes the round. */
  count() { const [a, b] = this.p; this.won(a.hp === b.hp ? (this.rand() < 0.5 ? 0 : 1) : a.hp > b.hp ? 0 : 1, true); }
  won(w, time) { this.fight = false; this.gen++; this.p[w].score++; const done = this.p[w].score >= ROUNDS; this.ev({ k: 'won', who: w, time: time ? 1 : 0, wins: this.p.map((p) => p.score), done: done ? 1 : 0 }); this.after(done ? 2600 : 3400, () => (done ? this.end() : this.bell())); }
  event(i, e) {
    if (!this.fight || this.over || !e) return; const p = this.p[i], now = this.now();
    if (e.k === 'guard') { const on = e.on === true; if (on === p.guard) return; p.guard = on; return this.ev({ k: 'guard', who: i, on: on ? 1 : 0 }); }
    if (e.k === 'duck') { if (now < p.free - 60 || now - p.duck < DUCK_REST) return; p.duck = now; p.guard = false; p.free = now + 330; return this.ev({ k: 'duck', who: i, side: e.side === -1 ? -1 : 1 }); }
    if (e.k !== 'punch' || typeof e.m !== 'string' || !Object.hasOwn(PUNCH, e.m) || now < p.free - 60) return; if (e.m === 'mega') { if (p.charge < 1) return; p.charge = 0; p.supers++; }
    const k = PUNCH[e.m], g = this.gen; p.guard = false; p.free = now + k.wind + k.rest; p.side = e.side === -1 ? -1 : 1; p.punch = g + ':' + now; const mark = p.punch; this.ev({ k: 'punch', who: i, m: e.m, side: p.side, charge: p.charge }); this.after(k.wind, () => { if (g === this.gen && this.fight && p.punch === mark) this.land(p, k, e.m); });
  }
  land(p, k, m) {
    const o = this.p[1 - p.i], now = this.now(); let res = 'hit', dmg = k.dmg;
    if (now - o.duck < DUCK) { res = 'duck'; dmg = 0; o.sweet = now + 1300; o.charge = Math.min(1, o.charge + 0.18); p.free = Math.max(p.free, now + 520); p.combo = 0; }
    else if (o.guard && !k.breaks) { res = 'block'; dmg = 1; o.charge = Math.min(1, o.charge + 0.07); p.combo = 0; }
    else { if (o.guard) { res = 'break'; o.guard = false; } if (now < p.sweet) { res = 'counter'; dmg *= 2; p.sweet = 0; p.perfect++; } p.combo++; p.best++; dmg = Math.round(dmg * (1 + Math.min(4, p.combo - 1) * 0.08)); p.charge = Math.min(1, p.charge + (m === 'mega' ? 0 : dmg / 75)); o.charge = Math.min(1, o.charge + dmg / 160); o.combo = 0; if (m !== 'jab') { o.punch = 0; o.free = Math.max(o.free, now + 260); } }
    o.hp = Math.max(0, o.hp - dmg); this.ev({ k: 'land', who: p.i, m, side: p.side, res, dmg, combo: p.combo, hp: this.p.map((q) => q.hp), charge: this.p.map((q) => q.charge) }); if (!o.hp) this.won(p.i, false);
  }
  /** The robot boxer: sees some punches coming, forgets others, and gets a little braver when it is losing. */
  spar(p, g) {
    const o = this.p[1 - p.i]; this.after(420 + this.rand() * (p.hp < 40 ? 500 : 900), () => { if (g !== this.gen || !this.fight) return; const r = this.rand(); if (p.guard && r < 0.6) this.event(p.i, { k: 'guard', on: false }); if (p.charge >= 1 && r < 0.6) this.event(p.i, { k: 'punch', m: 'mega', side: 1 }); else if (this.now() < p.sweet) this.event(p.i, { k: 'punch', m: 'hook', side: r < 0.5 ? 1 : -1 }); else if (r < 0.42) this.event(p.i, { k: 'punch', m: 'jab', side: r < 0.2 ? 1 : -1 }); else if (r < 0.64) this.event(p.i, { k: 'punch', m: 'hook', side: r < 0.53 ? 1 : -1 }); else if (r < 0.78) this.event(p.i, { k: 'punch', m: 'upper', side: 1 }); else if (r < 0.9 && !p.guard) this.event(p.i, { k: 'guard', on: true }); this.spar(p, g); }); void o;
  }
  /** Called for a robot whenever something happens, so it can react like a person would: late, and not always. */
  react(p, m) { if (m.k !== 'punch' || m.who === p.i || !this.fight) return; const g = this.gen, r = this.rand(), slow = PUNCH[m.m].wind > 450; if (r < (slow ? 0.42 : 0.2)) this.after(170 + this.rand() * 130, () => g === this.gen && this.event(p.i, r < (slow ? 0.24 : 0.07) || PUNCH[m.m].breaks ? { k: 'duck', side: r < 0.1 ? -1 : 1 } : { k: 'guard', on: true })); }
  all(m) { super.all(m); if (m.t === 'ev') for (const p of this.p) if (p.bot) this.react(p, m); }
}
