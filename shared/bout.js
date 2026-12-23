// The referee of Super fight. An attack takes time to arrive; what the other one is doing at that very moment decides what it does.
// Only move names come in. Cooldowns, energy, distance and damage are all worked out here, so nobody can claim a hit.
import { Match } from './match.js';
/**
 * wind: ms until it lands. rest: ms before you can do something else. gd: how much guard it eats. stun: ms the other one reels. push: metres it shoves.
 * beat: what avoids it completely (duck, step, jump). best: what we tell beginners to do. reach: metres; from further away you dash in first, which takes longer.
 */
export const PUNCH = {
  jab: { name: 'Jab', wind: 540, rest: 110, dmg: 4, gd: 9, stun: 640, push: 0.1, reach: 2.5, beat: ['duck', 'step'], best: 'block' },
  cross: { name: 'Cross', wind: 590, rest: 170, dmg: 6, gd: 12, stun: 700, push: 0.2, reach: 2.5, beat: ['duck', 'step'], best: 'block' },
  hook: { name: 'Hook', wind: 700, rest: 230, dmg: 8, gd: 18, stun: 760, push: 0.3, reach: 2.4, beat: ['duck'], best: 'duck' },
  knee: { name: 'Knee', wind: 700, rest: 240, dmg: 8, gd: 26, stun: 740, push: 0.3, reach: 2.1, beat: ['step'], best: 'step' },
  kick: { name: 'Kick', wind: 760, rest: 280, dmg: 9, gd: 20, stun: 700, push: 0.9, reach: 2.8, beat: ['jump'], best: 'jump' },
  upper: { name: 'Uppercut', wind: 840, rest: 340, dmg: 11, gd: 60, stun: 700, push: 0.2, reach: 2.2, beat: ['step'], best: 'step', launch: true },
  high: { name: 'High kick', wind: 900, rest: 380, dmg: 13, gd: 38, stun: 700, push: 0.6, reach: 2.8, beat: ['duck'], best: 'duck', launch: true },
  blast: { name: 'Blast', wind: 1020, rest: 420, dmg: 17, gd: 44, stun: 900, push: 1.4, reach: 99, beat: ['duck', 'step', 'jump'], best: 'step', ki: 40, beam: true },
  final: { name: 'Finisher', wind: 1900, rest: 500, dmg: 36, gd: 55, stun: 1200, push: 2.4, reach: 99, beat: ['step'], best: 'step', ki: 100, beam: true },
};
export const DODGE = { duck: 480, step: 460, jump: 560 }, DODGE_REST = 680, PARRY = 260;
export const HP = 150, KI = 100, ROUND_MS = 55000, ROUNDS = 2, EDGE = 4.6, CLOSE = 2, CLASH_MS = 2300, PUMP_GAP = 140, CHARGE = 27, QUICK = 0.5, LOW = 45;
/** Everybody's special belongs to one of these. The side effects are small, so no look is stronger than another. */
export const STYLES = [
  { id: 'toast', name: 'Toast', blast: 'Hot Crumb Cannon', final: 'Breakfast of Doom', col: ['#ff5a1f', '#ffc91f', '#fff3b0'], word: 'Burning!' },
  { id: 'bath', name: 'Bath', blast: 'Bubble Bath Blaster', final: 'Rubber Duck Tsunami', col: ['#1f9bff', '#7fe3ff', '#ffffff'], word: 'Soaked!' },
  { id: 'zap', name: 'Zap', blast: 'Static Sock Shock', final: 'Angry Cloud Nine', col: ['#ffd60a', '#fff9b0', '#ffffff'], word: 'Zapped!' },
  { id: 'salad', name: 'Salad', blast: 'Broccoli Bazooka', final: 'Salad of Destiny', col: ['#3fc24a', '#c9ff5e', '#fbffe0'], word: 'Yum!' },
  { id: 'lolly', name: 'Lolly', blast: 'Brain Freeze Beam', final: 'The Last Lolly', col: ['#37d8e8', '#ff8fd0', '#ffffff'], word: 'Brrr!' },
  { id: 'star', name: 'Star', blast: 'Glitter Sneeze', final: 'Bedtime for Planets', col: ['#a05aff', '#ff6ad5', '#fff1b0'], word: 'Dazzled!' },
];
/** Which one is yours: worked out from how you look, the same on every screen. */
export const styleOf = (l) => ((l?.species || 0) * 5 + (l?.c2 || 0) * 3 + (l?.hat || 0) + (l?.top || 0) * 2) % STYLES.length;
/** How long until it lands. The page uses the same sum, so your own move starts on your screen at once and still arrives on time. */
export function windOf(m, { gap = CLOSE, open = false, power = false, cold = false } = {}) { const k = PUNCH[m]; let t = k.wind * (power ? 0.88 : 1) * (cold ? 1.25 : 1); if (open && !k.beam) t *= QUICK; if (gap > k.reach) t += Math.min(380, (gap - k.reach) * 170); return Math.round(t); }
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), FRESH = { hp: HP, g: 100, free: 0, guard: false, charging: false, guardAt: -1e9, guardOff: -1e9, dodge: null, dodged: -1e9, sweet: 0, same: 0, stun: 0, air: 0, safe: 0, juggle: 0, combo: 0, act: null, next: null, power: false, burn: 0, cold: 0, hot: 0 };

export class Bout extends Match {
  constructor(o) { super(o); this.rand = o.rand || Math.random; this.round = 0; this.fight = false; this.gen = 0; this.p.forEach((p, i) => Object.assign(p, FRESH, { i, ki: 25, style: 0, lag: 0, x: i ? 1.1 : -1.1 })); }
  bot(i) { const p = this.p[i]; p.bot = true; p.style = Math.floor(this.rand() * STYLES.length); this.ready[i] = true; }
  /** Every message carries where things stand, so a screen that missed something is right again at once. */
  ev(m) { const P = this.p, r = (v) => Math.round(v * 10) / 10; this.all({ t: 'ev', ...m, s: { hp: P.map((p) => r(p.hp)), ki: P.map((p) => r(p.ki)), g: P.map((p) => r(p.g)), x: P.map((p) => Math.round(p.x * 100) / 100) } }); }
  get gap() { return this.p[1].x - this.p[0].x; }
  start() { if (this.started) return; this.started = true; this.t0 = this.now() + 3800; this.all({ t: 'start', at: this.t0 }); this.after(3800, () => this.bell()); }
  bell() {
    this.round++; const g = ++this.gen; for (const p of this.p) Object.assign(p, FRESH, { ki: Math.max(25, p.ki * 0.5), x: p.i ? 1.6 : -1.6 }); this.clash = null;
    this.ev({ k: 'round', n: this.round, wins: this.p.map((p) => p.score), last: this.p.every((p) => p.score === ROUNDS - 1) ? 1 : 0 });
    this.after(2600, () => { if (g !== this.gen) return; this.fight = true; this.till = this.now() + ROUND_MS; this.began = this.now(); this.ev({ k: 'go', ms: ROUND_MS }); this.tick(g); for (const p of this.p) if (p.bot) this.spar(p, g); });
  }
  /** Four times a second: charging, guard growing back, burning, the clock. */
  tick(g) {
    this.after(250, () => {
      if (g !== this.gen) return; const now = this.now(); if (this.fight) {
        for (const p of this.p) { if (p.charging && now >= p.stun) { p.ki = Math.min(KI, p.ki + CHARGE / 4); } if (!p.guard && now > (p.gHit || 0) + 900) p.g = Math.min(100, p.g + 4.5); if (p.burn > 0 && p.hp > 1) { p.burn--; p.hp = Math.max(1, p.hp - 0.5); } }
        if (now >= this.till) return this.count(); if (this.p.some((p) => p.charging || p.burn) && (this.n4 = (this.n4 || 0) + 1) % 2) this.ev({ k: 'st' });
      } this.tick(g);
    });
  }
  /** Time is up: whoever has more left takes the round. */
  count() { const [a, b] = this.p; this.won(a.hp === b.hp ? (this.rand() < 0.5 ? 0 : 1) : a.hp > b.hp ? 0 : 1, { time: 1 }); }
  won(w, how = {}) { this.fight = false; this.clash = null; this.gen++; this.p[w].score++; const done = this.p[w].score >= ROUNDS; this.ev({ k: 'won', who: w, wins: this.p.map((p) => p.score), done: done ? 1 : 0, ...how }); this.after(done ? 4600 : 4000, () => (done ? this.end() : this.bell())); }
  /** Everything stops for something dramatic, and the clock waits too. */
  pause(ms, then) { const g = this.gen; this.fight = false; this.till += ms; for (const p of this.p) Object.assign(p, { act: null, next: null, dodge: null, charging: false, stun: 0, air: 0, juggle: 0, combo: 0, free: 0 }); this.after(ms, () => { if (g !== this.gen) return; this.fight = true; then?.(); }); }
  /** When did they really do it? Their message took a while to get here; up to a quarter of a second is forgiven, once we know their line is that slow. */
  when(p, e, now) { if (!Number.isFinite(e.at)) return now; const d = cl(now - e.at, 0, 250); p.lag = p.met ? p.lag + (d - p.lag) * 0.2 : d; p.met = true; return now - Math.min(d, p.lag + 60); }
  no(p, m) { this.send(p.i, { t: 'ev', k: 'no', m }); }

  event(i, e) {
    if (!e || this.over || typeof e !== 'object') return; const p = this.p[i], o = this.p[1 - i], now = this.now();
    if (e.k === 'style') { const ok = (v) => Number.isInteger(v) && v >= 0 && v < STYLES.length; if (!this.started && ok(e.me)) { p.style = e.me; if (o.bot && ok(e.foe)) o.style = e.foe; } return; }
    if (e.k === 'pump') return this.pump(p, now);
    // a held guard or a held charge is remembered through a pause, so nobody has to let go and grab it again
    if (e.k === 'guard') { const on = e.on === true; if (on === p.guard) return; const at = this.when(p, e, now); if (on && now < p.stun) return; p.guard = on; if (on) { p.parry = e.fresh === true && at - p.guardOff > 420; p.guardAt = at; p.charging = false; } else p.guardOff = at; return this.ev({ k: 'guard', who: i, on: on ? 1 : 0 }); }
    if (!this.fight) return;
    if (e.k === 'charge') { const on = e.on === true; if (on === p.charging || (on && (now < p.free - 80 || now < p.stun || now < p.air))) return; p.charging = on; if (on) p.guard = false; return this.ev({ k: 'charge', who: i, on: on ? 1 : 0 }); }
    if (e.k === 'dodge') {
      if (typeof e.m !== 'string' || !Object.hasOwn(DODGE, e.m)) return; const at = this.when(p, e, now); if (at < p.free - 80 || at < p.stun || now < p.air || at - p.dodged < DODGE_REST) return;
      p.dodge = { m: e.m, at, till: at + DODGE[e.m] }; p.dodged = at; p.charging = false; p.guard = false; p.guardOff = at; p.free = at + DODGE[e.m] - 60; return this.ev({ k: 'dodge', who: i, m: e.m, side: e.side === -1 ? -1 : 1 });
    }
    if (e.k !== 'm' || typeof e.m !== 'string' || !Object.hasOwn(PUNCH, e.m)) return; this.when(p, e, now); this.strike(p, e.m, e.side === -1 ? -1 : 1);
  }
  strike(p, m, side) {
    const o = this.p[1 - p.i], now = this.now(), k = PUNCH[m], g = this.gen; if (now < p.stun || now < p.air) return this.no(p, m); if (k.ki && p.ki < k.ki) return this.no(p, m);
    if (now < p.free - 80) { if (p.free - now > 340) return this.no(p, m); const nx = p.next = { m, side }; return void this.after(p.free - now, () => { if (g === this.gen && this.fight && p.next === nx) { p.next = null; this.strike(p, m, side); } }); } // a little early is fine: it waits its turn
    const open = now < o.stun || now < o.air, dash = this.gap > k.reach && !k.beam, T = windOf(m, { gap: this.gap, open, power: p.power, cold: now < p.cold });
    if (k.ki) { p.ki -= k.ki; p.supers++; } if (dash) p.x = o.x + (p.i ? 1 : -1) * CLOSE; p.guard = false; p.guardOff = now; p.charging = false; p.next = null; p.free = now + T + k.rest; const a = p.act = { m, k, side, at: now, hit: now + T };
    if (k.beam && o.act?.k.beam && o.act.hit > now + 80) return this.lock(p, o, m); // two beams in the air: they meet
    this.ev({ k: 'm', who: p.i, m, side, at: now, T, dash: dash ? 1 : 0, open: open ? 1 : 0 }); this.after(T + o.lag, () => { if (g === this.gen && this.fight && p.act === a) { p.act = null; this.land(p, o, a); } });
  }
  land(p, o, a) {
    const now = this.now(), { m, k, side, hit } = a, out = (res, x = {}) => this.ev({ k: 'land', who: p.i, m, side, res, dmg: 0, combo: p.combo, ...x }), S = p.style, air = now < o.air;
    if (hit < o.safe) { p.combo = 0; return out('miss'); }
    const d = o.dodge, away = !air && d && d.at <= hit && hit <= d.till && now >= o.stun;
    if (away && k.beat.includes(d.m)) { p.combo = 0; p.free = Math.max(p.free, now + 520); o.sweet = now + 1500; o.free = now; o.ki = Math.min(KI, o.ki + 12); o.dodged = -1e9; return out(d.m); }
    const up = !air && o.guard && o.guardAt <= hit && now >= o.free - 80 && now >= o.stun;
    if (up && o.parry && hit - o.guardAt <= PARRY) { p.combo = 0; p.act = null; p.stun = now + 950; p.charging = false; p.next = null; o.sweet = now + 1500; o.ki = Math.min(KI, o.ki + 22); o.perfect++; o.parry = false; return out('parry'); }
    if (up) {
      p.combo = 0; o.g -= k.gd * (p.power ? 1.2 : 1) + (S === 1 && k.beam ? 20 : 0); o.gHit = now; if (o.g > 0) { const dmg = Math.min(o.hp - 1, k.beam ? k.dmg * 0.3 : 0.5); o.hp -= dmg; o.ki = Math.min(KI, o.ki + 4); p.free = Math.max(p.free, now + 430); p.next = null; o.free = Math.min(o.free, now); this.shove(p, o, k.push * 0.7); return out('block', { dmg }); }
      o.g = 60; o.guard = false; o.parry = false; o.guardOff = now; o.stun = now + 1350; o.act = o.next = null; o.free = 0; this.shove(p, o, 0.3); const dmg = Math.min(o.hp - 1, k.dmg * 0.5); o.hp -= dmg; p.ki = Math.min(KI, p.ki + 10); return out('break', { dmg });
    }
    // ---- a clean hit ----
    const chain = air || now < o.stun + 140, sweet = now < p.sweet, caught = !!o.act && !(o.act.k.beam && o.act.m === 'final' && !k.beam), low = away && d.m === 'duck' && m === 'upper'; p.combo = chain && p.combo ? p.combo + 1 : 1; o.combo = 0; p.same = p.combo > 1 && p.last === m ? p.same + 1 : 0; p.last = m; /* the same trick over and over works less and less */ p.best++; p.top = Math.max(p.top || 0, p.combo); if (sweet || caught) p.perfect++;
    let dmg = k.dmg * Math.max(0.45, 1 - (p.combo - 1) * 0.09) * 0.85 ** p.same * (sweet ? 1.5 : caught ? 1.25 : 1) * (p.power ? 1.15 : 1) * (o.charging ? 1.2 : 1) * (low ? 1.3 : 1); dmg = Math.round(dmg * 10) / 10; p.sweet = 0; o.hp = Math.max(0, o.hp - dmg); if (o.hp < 0.5) o.hp = 0;
    p.ki = Math.min(KI, p.ki + (k.beam ? 0 : 3 + dmg * 0.7)); o.ki = Math.min(KI, o.ki + dmg * 0.8); o.charging = false; o.dodge = null; o.guard = false; o.guardOff = now; if (caught || !o.act) { o.act = null; o.next = null; o.free = 0; } let launch = 0, wall = 0, burst = 0; const x = {};
    if (o.act) { /* a finisher on its way does not stop for a jab */ } else if (air) { o.juggle++; if (m === 'kick' || m === 'high' || k.beam || o.juggle > 3) { wall = 1; o.air = 0; o.juggle = 0; o.stun = now + 1250; this.shove(p, o, 3); } else { o.air = now + 860 - o.juggle * 70; o.stun = o.air + 260; } }
    else if (k.launch && o.juggle < 1) { launch = 1; o.air = now + 1250; o.stun = o.air + 260; o.juggle = 0; this.shove(p, o, k.push); }
    else { o.stun = now + k.stun * 0.93 ** (p.combo - 1) * 0.72 ** p.same; if (k.beam || (m === 'kick' && sweet)) { wall = 1; o.stun = now + 1250; } this.shove(p, o, wall ? 3 : k.push); }
    if (k.beam) { if (S === 0) o.burn = 6; if (S === 2) o.stun += 260; if (S === 3) p.hp = Math.min(HP, p.hp + 4); if (S === 4) o.cold = now + 3500; if (S === 5) p.ki = Math.min(KI, p.ki + 14); }
    if (p.combo >= 6 && !wall && o.hp > 0) { burst = 1; o.stun = o.air = 0; o.safe = now + 1100; p.combo = 0; p.free = Math.max(p.free, now + 700); o.sweet = now + 1600; }
    if (wall) { o.x = p.x + (p.i ? -1 : 1) * 3; this.keep(); }
    if (wall || launch) o.safe = 0; this.settle(o, now); out(sweet ? 'counter' : caught ? 'caught' : 'hit', { dmg, launch, wall, burst, chain: chain ? 1 : 0, stun: Math.round(Math.max(o.stun, o.air) - now), ...x });
    if (!o.hp) return this.won(p.i, { m, top: p.top }); if (o.hp <= LOW && !o.power) this.rise(o);
  }
  /** Whoever was thrown gets a short moment to stand up in peace. */
  settle(o, now) { const s = Math.max(o.stun, o.air), g = this.gen; if (s - now < 1100) return; const id = o.up = {}; this.after(s - now + 10, () => { if (g === this.gen && o.up === id && this.now() >= Math.max(o.stun, o.air)) { o.safe = this.now() + 550; o.juggle = 0; } }); }
  shove(p, o, d) { const s = o.i ? 1 : -1; o.x += s * d; const over = Math.abs(o.x) - EDGE; if (over > 0) o.x = s * EDGE; this.keep(); }
  keep() { const [a, b] = this.p; a.x = cl(a.x, -EDGE, EDGE - CLOSE); b.x = cl(b.x, -EDGE + CLOSE, EDGE); if (b.x - a.x < CLOSE) { const c = cl((a.x + b.x) / 2, -EDGE + CLOSE / 2, EDGE - CLOSE / 2); a.x = c - CLOSE / 2; b.x = c + CLOSE / 2; } }
  /** Nearly beaten: hair up, aura on, everybody else is blown away. Once a round. */
  rise(o) { const p = this.p[1 - o.i], c = (this.p[0].x + this.p[1].x) / 2; this.pause(2100); o.power = true; o.ki = Math.max(o.ki, 70); o.g = 100; o.burn = 0; this.p[0].x = c - 1.7; this.p[1].x = c + 1.7; this.keep(); o.safe = this.now() + 2500; p.sweet = o.sweet = 0; this.ev({ k: 'power', who: o.i, ms: 2100 }); }
  // ---- two beams at once ----
  lock(p, o, m) {
    const head = (q, w) => (w === 'final' ? 4 : 0); this.clash = { n: [0, 0], last: [0, 0], left: [1, 1], big: m === 'final' || o.act.m === 'final' }; this.clash.n[p.i] = head(p, m); this.clash.n[o.i] = head(o, o.act.m); const g = this.gen, C = this.clash, now = this.now(); C.end = now + 900 + CLASH_MS; C.from = now + 700; const ms = 900 + CLASH_MS + Math.max(p.lag, o.lag);
    this.pause(ms + 60); this.ev({ k: 'clash', at: now + 900, ms: CLASH_MS, big: C.big ? 1 : 0 }); const say = () => this.after(180, () => { if (this.clash === C && g === this.gen) { this.ev({ k: 'tug', n: [...C.n] }); say(); } }); say(); for (const q of this.p) if (q.bot) this.shake(q, C);
    this.after(ms, () => { if (this.clash !== C || g !== this.gen) return; this.clash = null; const [a, b] = C.n, tie = a === b, w = tie ? -1 : a > b ? 0 : 1, hurt = C.big ? 34 : 24; if (tie) this.p.forEach((q) => { q.hp = Math.max(1, q.hp - 10); }); else { const l = this.p[1 - w]; l.hp = Math.max(0, l.hp - hurt); this.p[w].best++; this.p[w].perfect++; l.x = this.p[w].x + (w ? -1 : 1) * 3.2; this.keep(); l.safe = now + ms + 1500; } this.ev({ k: 'clashed', who: w, n: [...C.n], dmg: tie ? 10 : hurt }); if (!tie) { const l = this.p[1 - w]; l.stun = this.now() + 900; if (!l.hp) return this.won(w, { m: 'final', top: this.p[w].top }); if (l.hp <= LOW && !l.power) this.rise(l); } });
  }
  /** Every push earns its place from an allowance that refills once per PUMP_GAP and holds three: pushing faster than that never counts for less, a bumpy line loses nothing, and a script gains nothing. */
  pump(p, now) { const C = this.clash, i = p.i; if (!C || now < C.from || now > C.end + p.lag) return; C.left[i] = Math.min(3, C.left[i] + (now - (C.last[i] || now)) / PUMP_GAP); C.last[i] = now; if (C.left[i] < 1) return; C.left[i]--; C.n[i]++; }
  shake(p, C) { this.after(1000 + this.rand() * 150, () => { const go = () => { if (this.clash !== C) return; this.pump(p, this.now()); this.after(215 + this.rand() * 110, go); }; go(); }); }

  // ---- the robot: sees most things coming, forgets others, plays braver when it is losing and kinder when it is winning ----
  nerve(p) { const o = this.p[1 - p.i], warm = this.round === 1 ? cl((this.now() - this.began) / 16000, 0.3, 1) : 1; return cl(0.5 + (o.score - p.score) * 0.18 + (o.hp - p.hp) / 220, 0.15, 0.95) * warm; }
  spar(p, g) {
    const o = this.p[1 - p.i], n = this.nerve(p), busy = this.now() < o.stun || this.now() < o.air || this.now() < p.sweet; this.after(busy ? 190 + this.rand() * 260 : 420 + (1 - n) * 720 + this.rand() * 460, () => { if (g !== this.gen) return; if (this.fight) this.think(p, o); this.spar(p, g); });
  }
  think(p, o) {
    const now = this.now(), r = this.rand(), side = this.rand() < 0.5 ? 1 : -1, hit = (m) => { if (p.guard) this.event(p.i, { k: 'guard', on: false }); this.event(p.i, { k: 'm', m, side }); }; if (now < p.stun || now < p.air || now < p.free || (p.guard && now < p.hold)) return; const n = this.nerve(p);
    if (now < o.air) return void (r < 0.35 + n * 0.5 && hit(o.juggle > 1 ? 'kick' : r < 0.3 ? 'cross' : 'jab')); if (now < o.stun || now < p.sweet) return void (r < 0.4 + n * 0.45 && p.combo < 2 + n * 4 && hit(['jab', 'cross', 'hook', 'upper', 'knee'][Math.floor(this.rand() * (p.combo > 1 ? 5 : 3))]));
    if (p.charging && p.ki < 95 && r < 0.6) return; if (p.charging) this.event(p.i, { k: 'charge', on: false }); if (p.guard && r < 0.35) return;
    if (p.ki >= 100 && r < 0.5) return hit('final'); if (p.ki >= 40 && r < 0.2) return hit('blast'); const far = this.gap > 2.9; if (r > (far ? 0.66 : 0.88) && p.ki < 100) return void (p.guard && this.event(p.i, { k: 'guard', on: false }), this.event(p.i, { k: 'charge', on: true })); if (r > 0.76 && !p.guard) return this.event(p.i, { k: 'guard', on: true });
    const q = this.rand(); hit(q < 0.26 ? 'jab' : q < 0.4 ? 'cross' : q < 0.56 ? 'hook' : q < 0.7 ? 'kick' : q < 0.8 ? 'knee' : q < 0.91 ? 'upper' : 'high');
  }
  /** Called for a robot whenever something happens, so it can react like a person would: late, and not always. */
  react(p, m) {
    const g = this.gen, later = (ms, e) => this.after(ms, () => g === this.gen && this.event(p.i, e)); if (m.k === 'land' && m.who !== p.i && ['block', 'duck', 'step', 'jump', 'parry'].includes(m.res) && this.fight && this.rand() < 0.35 + this.nerve(p) * 0.4) { p.hold = 0; later(120 + this.rand() * 160, { k: 'guard', on: false }); return later(150 + this.rand() * 160, { k: 'm', m: this.rand() < 0.5 ? 'cross' : 'hook', side: 1 }); }
    if (m.k !== 'm' || m.who === p.i || m.open || !this.fight) return; const k = PUNCH[m.m], n = this.nerve(p), late = 230 + this.rand() * 210;
    if (k.beam && p.ki >= 40 && this.rand() < 0.4) return later(late, { k: 'm', m: p.ki >= 100 ? 'final' : 'blast', side: 1 }); if (this.rand() > 0.2 + n * 0.6) return; const a = this.rand() < 0.75 ? k.best : 'block';
    if (a === 'block') { p.hold = this.now() + m.T + 150; later(late, { k: 'guard', on: true, fresh: this.rand() < 0.5 }); return later(late + 600 + this.rand() * 500, { k: 'guard', on: false }); } later(Math.max(late, m.T - 120 - this.rand() * 260), { k: 'dodge', m: a, side: this.rand() < 0.5 ? 1 : -1 });
  }
  all(m) { super.all(m); if (m.t === 'ev') for (const p of this.p) if (p.bot) this.react(p, m); }
}
