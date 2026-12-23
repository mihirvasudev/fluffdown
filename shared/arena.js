// The fairground referee: monster waves for two (zombies) and a blaster duel (blast). It decides where every monster is, what every shot does and who gets paid.
// The page only says "I walked here" and "I fired that way at these"; both are checked.
import { Match } from './match.js';
import { GUNS, PERKS, SPOTS, RIDES, RAIL, LAND, WARPS, HOLES, STARTS, RESPAWN, BODY, areas, blocked, slide, clear, field, steps, downhill } from './fair.js';

export const KINDS = [
  { id: 'shambler', name: 'Shambler', hp: 1, speed: 1.35, r: 0.5, h: 2, dmg: 24, reach: 1.35, wind: 0.5, pay: 60 },
  { id: 'imp', name: 'Pumpkin Imp', hp: 0.5, speed: 3.3, r: 0.42, h: 1.25, dmg: 13, reach: 1.15, wind: 0.32, pay: 70 },
  { id: 'brute', name: 'Big Bruiser', hp: 5.5, speed: 1.25, r: 0.95, h: 2.9, dmg: 42, reach: 1.9, wind: 0.75, pay: 200 },
  { id: 'ghost', name: 'Spitty Ghost', hp: 0.8, speed: 1.9, r: 0.5, h: 2, dmg: 18, reach: 9, wind: 0.7, pay: 90, spit: true },
  { id: 'boss', name: 'King Gloop', hp: 12, speed: 1.35, r: 1.6, h: 4.4, dmg: 40, reach: 2.8, wind: 0.9, pay: 1500, spit: true, boss: true },
  { id: 'boomer', name: 'Balloon Clown', hp: 0.7, speed: 1.7, r: 0.6, h: 2.3, dmg: 34, reach: 1.4, wind: 0.55, pay: 80, boom: 3.6 },
  { id: 'cluck', name: 'Count Cluck', hp: 22, speed: 2.3, r: 1.5, h: 4.6, dmg: 36, reach: 2.7, wind: 0.6, pay: 2500, spit: true, boss: true, eggs: 4 },
  { id: 'jack', name: 'Jack in the Doom', hp: 24, speed: 1.6, r: 1.5, h: 5, dmg: 42, reach: 2.8, wind: 0.8, pay: 5000, spit: true, boss: true, eggs: 2, hopper: true },
];
export const MINIS = ['Big Kev', 'Auntie Splat', 'Lord Wobble', 'Sir Bites-a-Lot', 'Tiny Tim', 'Grandma Doom', 'Captain Soggy', 'DJ Drool'];
/** Where the portals go. sp monster speed, hp their health, pay tickets, push how far things fly, hurt what hits do to you, size how big they are. */
const DIM = { sp: 1, hp: 1, pay: 1, push: 1, hurt: 1, size: 1 };
export const DIMS = [
  { ...DIM, name: 'Funfair', say: 'Home sweet home' }, { ...DIM, name: 'Candy Land', say: 'Double tickets, sugar-rush monsters', pay: 2, sp: 1.18 }, { ...DIM, name: 'The Moon', say: 'No gravity: punch them into space!', sp: 0.7, push: 2.6 },
  { ...DIM, name: 'Lava Disco', say: 'Everything hurts twice as much', sp: 1.1, hurt: 1.5, hp: 0.5 }, { ...DIM, name: 'Tiny Town', say: 'Small, fast and very annoying', size: 0.55, sp: 1.3, hp: 0.5 },
];
/** Things that just happen. */
export const CHAOS = [{ id: 'disco', name: 'Disco fever!', say: 'They can’t stop dancing', secs: 7 }, { id: 'heads', name: 'Big heads!', say: 'You can’t miss', secs: 14 }, { id: 'cakes', name: 'It’s raining cake!', say: 'Look up', secs: 8 }, { id: 'rush', name: 'Ticket rush!', say: 'Triple tickets', secs: 12 }];
export const FRENZY = 12, FRENZY_SECS = 9;
/** Bare hands. reach = metres, wide = radians to each side, push = metres they fly, most = how many one punch can hit, hp = share of a monster's health on top, rest = seconds until the next one. */
export const PUNCH = {
  jab: { reach: 3.1, wide: 0.7, push: 2.4, dmg: 24, hp: 0.16, most: 2, rest: 0.27 }, hook: { reach: 3.4, wide: 1.25, push: 2.8, dmg: 28, hp: 0.2, most: 5, rest: 0.4, dizzy: 1.8 },
  upper: { reach: 3, wide: 0.85, push: 0.8, dmg: 30, hp: 0.22, most: 3, rest: 0.6, air: 1.35 }, duck: { rest: 0.7, safe: 0.75 }, palm: { rest: 0.4 },
};
export const STRING = 6, STRING_GAP = 2.2; // this many hits in a row and a giant hand comes down
/** Spells are little dances of the hands. The same list lights up the pictures on the screen. */
export const SPELLS = [
  { id: 'fire', name: 'Fluff Fireball', seq: ['jab', 'jab', 'hook'], cost: 30, col: '#ff7a2e' }, { id: 'twist', name: 'Tornado', seq: ['hook', 'hook'], cost: 40, col: '#7dff5a' },
  { id: 'ice', name: 'Ice Palm', seq: ['upper', 'palm'], cost: 35, col: '#7fe3ff' }, { id: 'bolt', name: 'Thunder Clap', seq: ['duck', 'upper'], cost: 55, col: '#ffe14a' },
];
export const MANA = 100, SEQ_GAP = 1500, SPELL_REST = 900;
/** How many steps of spell i the last moves already are. seq: [move, side, time]. Two hooks must go opposite ways. */
export function stepsOf(seq, i) { const want = SPELLS[i].seq; for (let n = Math.min(want.length, seq.length); n > 0; n--) { let ok = true; for (let k = 0; k < n && ok; k++) { const g = seq[seq.length - n + k]; ok = g[0] === want[k] && !(i === 1 && k && g[1] === seq[seq.length - n][1]); } if (ok) return n; } return 0; }
export const spellOf = (seq) => SPELLS.findIndex((x, i) => stepsOf(seq, i) === x.seq.length);
/** Add a move to the row; an old one is forgotten after a moment. */
export const addMove = (seq, m, side, t) => { if (seq.length && t - seq.at(-1)[2] > SEQ_GAP) seq.length = 0; seq.push([m, side, t]); if (seq.length > 4) seq.shift(); return seq; };
export const POTIONS = [
  { id: 'giant', name: 'Giant Fists', say: 'Punch everything', secs: 14, col: '#f4402c' }, { id: 'slow', name: 'Slow Soda', say: 'They go slow, you don’t', secs: 9, col: '#37c8f0' }, { id: 'hide', name: 'Invisible Ink', say: 'Nobody can see you', secs: 10, col: '#c6b8ff' },
  { id: 'bounce', name: 'Bounce Juice', say: 'Land on their heads', secs: 12, col: '#7dff5a' }, { id: 'rainbow', name: 'Rainbow Fizz', say: 'Never reload', secs: 12, col: '#ff5af0' },
];
export const POTION = 10; // things on the ground from number 10 up are potions
export const LAST_WAVE = 15, SPLATS = 8, DUEL_MS = 300000, RUN = 4.7, FEET = 5.9, BLEED = 30, HELP = 3, DROPS = ['dbl', 'insta', 'boom', 'heal'];
const T_ = (v) => v || -9, turn = (a, b) => Math.abs(((((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI); // how far apart two directions are
const TICK = 100, CROWD = 18, num = (v) => typeof v === 'number' && Number.isFinite(v), r2 = (v) => Math.round(v * 50) / 50;
export const waveSize = (w) => (w % 5 === 0 ? 6 + w : Math.min(44, 4 + Math.round(w * 2.3)));
export const waveHp = (w) => Math.round((48 + 20 * (w - 1)) * 1.1 ** Math.max(0, w - 6));

export class Arena extends Match {
  constructor(o) {
    super(o); this.duel = this.game === 'blast'; this.open = this.duel ? [true, true] : [false, false]; this.mon = new Map(); this.id = 0; this.wave = 0; this.left = 0; this.T = 0; this.drops = new Map(); this.goo = []; this.dbl = this.insta = 0; this.fields = []; this.pads = {}; this.rides = [0, 0, 0]; this.dim = 0; this.chaos = -1; this.chaosEnd = 0; this.portal = null; this.twist = null; this.how = 0; this.rand = o.rand || Math.random;
    this.p.forEach((p, i) => { Object.assign(p, { i, x: (this.duel ? RESPAWN[i] : STARTS[i])[0], z: (this.duel ? RESPAWN[i] : STARTS[i])[1], yaw: 0, hp: 100, max: 100, state: 0, cash: this.duel ? 0 : 500, guns: [{ g: 0, up: false, mag: GUNS[0].mag }], cur: 0, perks: [], room: 1.5, seen: 0, shot: 0, fire: -9, hurtAt: -9, bleed: 0, help: 0, loaded: 0, saves: 0, falls: 0, heat: 0, wild: 0, warp: 0, mana: this.duel ? 30 : 60, seq: [], fist: 0, duck: -9, str: 0, strAt: -9, potion: -1, fx: [0, 0, 0, 0, 0], cd: 0, tr: [] }); });
  }
  bot(i) { this.p[i].bot = true; this.ready[i] = true; }
  setReady(i) { super.setReady(i); }
  start() {
    if (this.started) return; this.started = true; this.t0 = this.now() + 3800; this.all({ t: 'start', at: this.t0 }); this.p.forEach((_, i) => this.me(i));
    this.after(3800, () => { this.live = true; this.next = this.duel ? 0 : 1; this.last = this.now(); this.loop = setInterval(() => { try { const n = this.now(), dt = Math.min(0.4, (n - this.last) / 1000); this.last = n; this.step(dt); } catch (e) { console.error('arena step failed', e); this.stop(); } }, TICK); });
  }
  stop() { clearInterval(this.loop); super.stop(); }
  ev(m) { this.all({ t: 'ev', ...m }); }
  /** What only this player needs to know: their tickets, blasters and drinks. */
  me(i) { const p = this.p[i]; if (!p.bot) this.send(i, { t: 'ev', k: 'me', cash: p.cash, guns: p.guns.map((g) => [g.g, g.up ? 1 : 0]), cur: p.cur, perks: p.perks, max: p.max }); }
  pay(p, n) { if (this.duel) return 0; n *= (this.dbl > this.T ? 2 : 1) * DIMS[this.dim].pay * (this.on(3) ? 3 : 1); p.cash += n; p.score += n; p.dirty = true; return n; }
  on(c) { return this.chaos === c && this.T < this.chaosEnd; }
  up() { return this.p.filter((p) => p.state === 0); }
  has(p, k) { return p.fx[k] > this.T; }

  // ---- what players say ----
  event(i, e) {
    if (!this.live || this.over || !e || typeof e !== 'object') return; const p = this.p[i], now = this.now();
    if (e.k === 'm') {
      if (!num(e.x) || !num(e.z) || !num(e.y)) return; p.yaw = e.y % (Math.PI * 2); if (p.state || now < (p.iced || 0)) return;
      const fast = (p.perks.includes(1) ? FEET : RUN) * 1.25; p.room = Math.min(2.4, p.room + fast * Math.max(0, now - p.seen) / 1000); p.seen = now; const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d > p.room + 0.05 || blocked(e.x, e.z, BODY - 0.1, this.open)) return this.send(i, { t: 'ev', k: 'fix', x: r2(p.x), z: r2(p.z) }); p.room -= d; p.x = e.x; p.z = e.z;
    } else if (e.k === 'f') this.fire(p, e, now);
    else if (e.k === 'r') this.reload(p, now); else if (e.k === 'w') { if (p.guns[e.i] && Number.isInteger(e.i) && e.i !== p.cur) { p.cur = e.i; p.loaded = 0; this.me(i); } }
    else if (e.k === 'u') this.use(p, e.i); else if (e.k === 'p') this.punch(p, e, now); else if (e.k === 'c') { if (Number.isInteger(e.i)) this.cast(p, e.i, e.a, now); } else if (e.k === 'd') this.drink(p);
  }
  gun(p) { return GUNS[p.guns[p.cur].g]; }
  reload(p, now) { const s = p.guns[p.cur], g = this.gun(p); if (now < p.loaded || s.mag === g.mag) return; s.mag = g.mag; p.loaded = now + g.load * 1000 * (p.perks.includes(2) ? 0.5 : 1); }
  /** One shot. e.a is where it was aimed, e.h lists what it touched: [monster number, head] (or 'p' for the rival). */
  fire(p, e, now) {
    const s = p.guns[p.cur], g = this.gun(p); if (p.state === 2 || !num(e.a) || !Array.isArray(e.h) || now < p.loaded - 180 || s.mag <= 0) return; p.shot = Math.max(p.shot, now - 160); if (p.shot > now + 40) return; p.shot += 1000 / g.rate; if (!this.has(p, 4)) s.mag--; p.fire = this.T; this.how = 0; p.yaw = e.a;
    if (g.splash) { if (!num(e.x) || !num(e.z)) return; const d = Math.hypot(e.x - p.x, e.z - p.z); if (d > g.far + 2) return; this.ev({ k: 'bang', who: p.i, x: r2(e.x), z: r2(e.z) }); this.splash(p, e.x, e.z, g.splash, g.dmg * (s.up ? 2.4 : 1) * (this.has(p, 4) ? 1.6 : 1)); return; }
    const seen = new Set(); for (const h of e.h.slice(0, g.pierce || 1)) {
      if (!Array.isArray(h) || seen.has(h[0])) continue; seen.add(h[0]); const foe = h[0] === 'p', m = foe ? this.duel && this.p[1 - p.i] : this.mon.get(h[0]); if (!m || (foe && m.state)) continue;
      const k = foe ? { r: 0.5 } : KINDS[m.kind], d = Math.hypot(m.x - p.x, m.z - p.z); if (d > g.far * 1.5 + 2) continue;
      if (!this.past(m, (x, z) => { const q = Math.hypot(x - p.x, z - p.z); return turn(Math.atan2(-(x - p.x), -(z - p.z)), e.a) <= Math.atan2(k.r + (g.wide || 0.5) + 0.7, Math.max(0.6, q)) + 0.12 && clear(p.x, p.z, x, z, this.open); })) continue;
      const dmg = g.dmg * (s.up ? 2.4 : 1) * (this.has(p, 4) ? 1.6 : 1) * (h[1] === 1 || this.on(1) ? g.head : 1) * (d > g.far ? Math.max(0.25, 1 - (d - g.far) / g.far) : 1); foe ? this.wound(m, dmg * [0.75, 0.62, 0.55, 0.6, 1, 0.3][g.i ?? GUNS.indexOf(g)], p) : this.hit(m, dmg, p, h[1] === 1);
    }
  }
  /** Was it there at any time in the last half second? Somebody far away sees everything a little late, and still deserves the hit. */
  past(m, ok) { if (ok(m.x, m.z)) return true; const l = m.tr; if (l) for (let i = l.length - 2; i >= 0; i -= 2) if (ok(l[i], l[i + 1])) return true; return false; }
  /** Which monsters are in front, nearest first. */
  front(p, a, reach, wide, most = 99) {
    const fx = -Math.sin(a), fz = -Math.cos(a), cw = Math.cos(Math.min(3.1, wide)), l = [];
    for (const m of this.mon.values()) { if (T_(m.air) > this.T) continue; const r = KINDS[m.kind].r * 0.7; let bd = 1e9; this.past(m, (x, z) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 0.01; if (d - r < reach && (d < 1.2 + r || (dx * fx + dz * fz) / d > cw) && clear(p.x, p.z, x, z, this.open)) bd = Math.min(bd, d); return false; }); if (bd < 1e9) l.push([bd, m]); }
    return l.sort((q, w) => q[0] - w[0]).slice(0, most).map((q) => q[1]);
  }
  shoveOff(m, ux, uz, far) { if (KINDS[m.kind].boss) return; far *= DIMS[this.dim].push * (m.kind === 2 ? 0.5 : 1); slide(m, ux * far, uz * far, 0.36, this.open); m.hold = 0; m.lob = null; m.cool = Math.max(m.cool, 0.8); }
  launch(m, secs) { if (KINDS[m.kind].boss) return false; secs *= 0.6 + 0.4 * DIMS[this.dim].push; m.air = this.T + secs; m.hold = 0; m.lob = null; return true; }
  /** Bare hands. e.m says which move, e.s which side, e.a which way you face. Hits in a row are counted, and every few of them a giant hand helps out. */
  punch(p, e, now) {
    const k = typeof e.m === 'string' && Object.hasOwn(PUNCH, e.m) ? PUNCH[e.m] : null, side = e.s < 0 ? -1 : 1; if (!k || p.state || !num(e.a) || now < (p.iced || 0)) return;
    p.fist = Math.max(p.fist, now - 130); if (p.fist > now + 40) return; p.fist += k.rest * 1000; p.yaw = e.a; const T = this.T, ids = [], ups = []; this.how = 1;
    if (e.m === 'duck') { p.duck = T + k.safe; if (p.ow && T - p.hurtAt < 0.35 && T > (p.late || 0)) { p.hp = Math.min(p.max, p.hp + p.ow); p.ow = 0; p.late = T + 4; this.dodge(p); } } // a duck that arrived a blink too late over a long line still counts
    if (k.reach) {
      const big = this.has(p, 0), w = waveHp(this.wave || 1), push = k.push * (big ? 2 : 1), hits = this.front(p, e.a, k.reach * (big ? 1.6 : 1), k.wide * (big ? 1.2 : 1), k.most * (big ? 3 : 1)); if (T - p.strAt > STRING_GAP) p.str = 0;
      for (const m of hits) {
        const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.01, ux = dx / d, uz = dz / d; ids.push(m.id); m.dir = [ux, uz]; if (e.m === 'hook') { this.shoveOff(m, ux * 0.5 + uz * side * 0.8, uz * 0.5 - ux * side * 0.8, push); if (!KINDS[m.kind].boss) m.dizzy = T + k.dizzy; } else this.shoveOff(m, ux, uz, push);
        if (e.m === 'upper' && this.launch(m, k.air)) { ups.push(m.id); m.by = p; } this.hit(m, (k.dmg + w * k.hp) * (big ? 3 : 1) * (T_(m.ice) > T ? 2.2 : 1), p, false);
      }
      if (hits.length) { p.str++; p.strAt = T; p.mana = Math.min(MANA, p.mana + 3); }
      if (this.duel) { const o = this.p[1 - p.i], a = e.a; if (!o.state && this.past(o, (x, z) => { const d = Math.hypot(x - p.x, z - p.z); return d < k.reach * (big ? 1.5 : 1) && (d < 1 || turn(Math.atan2(-(x - p.x), -(z - p.z)), a) < k.wide) && clear(p.x, p.z, x, z, this.open); })) { ids.push('p'); p.str++; p.strAt = T; p.mana = Math.min(MANA, p.mana + 8); this.wound(o, { jab: 15, hook: 20, upper: 26 }[e.m] * (big ? 1.7 : 1), p); } }
    }
    this.ev({ k: 'punch', who: p.i, m: e.m, s: side, a: r2(e.a), ids, ups, c: p.str });
    if (k.reach && ids.length && p.str >= STRING) { p.str = 0; this.slap(p, e.a, side); }
    addMove(p.seq, e.m, side, now); const sp = spellOf(p.seq); if (sp >= 0 && this.cast(p, sp, e.a, now)) p.seq.length = 0;
  }
  /** The end of a good string of punches: a hand the size of a bus. */
  slap(p, a, side) { const w = waveHp(this.wave || 1), l = this.front(p, a, 7, 1.15); this.how = 1; this.ev({ k: 'slap', who: p.i, a: r2(a), s: side, n: l.length }); for (const m of l) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.01; m.dir = [dx / d, dz / d]; this.shoveOff(m, dx / d, dz / d, 4); m.dizzy = this.T + 2.2; this.hit(m, 70 + w * 0.9, p, false); } if (this.duel) this.zapFoe(p, a, 6.5, 1.1, 34); }
  zapFoe(p, a, reach, wide, dmg) { const o = this.p[1 - p.i]; if (o.state) return false; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > reach || (d > 1 && turn(Math.atan2(-(o.x - p.x), -(o.z - p.z)), a) > wide) || !clear(p.x, p.z, o.x, o.z, this.open)) return false; this.wound(o, dmg, p); return true; }
  dodge(p, by) { this.ev({ k: 'dodge', who: p.i }); p.mana = Math.min(MANA, p.mana + 14); if (by && this.mon.has(by.id) && !KINDS[by.kind].boss) by.dizzy = this.T + 1.6; }
  /** Magic. It costs mana, however it was asked for: with the hands, a button or a key. */
  cast(p, i, a, now) {
    const s = SPELLS[i]; if (!s || p.state || !num(a) || now < p.cd || now < (p.iced || 0)) return false; const free = p.wild > this.T; if (!free && p.mana < s.cost) { if (!p.bot) this.send(p.i, { t: 'ev', k: 'nomana', i }); return false; }
    if (!free) p.mana -= s.cost; p.cd = now + SPELL_REST; p.yaw = a; const T = this.T, w = waveHp(this.wave || 1), fx = -Math.sin(a), fz = -Math.cos(a), out = { k: 'cast', who: p.i, i, a: r2(a), x: r2(p.x), z: r2(p.z) }; this.how = 2;
    if (i === 0) { // flies straight until it meets somebody or something
      let d = 0.6; const o = this.p[1 - p.i]; for (; d < 16; d += 0.4) { const x = p.x + fx * d, z = p.z + fz * d; if (blocked(x, z, 0.1, this.open)) break; let on = this.duel && !o.state && Math.hypot(o.x - x, o.z - z) < 1; for (const m of this.mon.values()) if (Math.hypot(m.x - x, m.z - z) < KINDS[m.kind].r + 0.45) { on = true; break; } if (on) break; }
      const x = p.x + fx * d, z = p.z + fz * d, ms = Math.round(d / 17 * 1000); this.ev({ ...out, tx: r2(x), tz: r2(z), ms }); this.after(ms, () => { this.how = 2; this.splash(p, x, z, 3.6, 110 + w * 1.5, 48); });
    }
    if (i === 1) { this.twist = { x: p.x + fx * 1.2, z: p.z + fz * 1.2, vx: fx * 4.2, vz: fz * 4.2, till: T + 4.6, p }; if (blocked(this.twist.x, this.twist.z, 0.36, this.open)) Object.assign(this.twist, { x: p.x, z: p.z }); this.ev({ ...out, x: r2(this.twist.x), z: r2(this.twist.z) }); }
    if (i === 2) { const l = this.front(p, a, 8.5, 0.85); for (const m of l) { m.ice = T + (KINDS[m.kind].boss ? 1.3 : 4.5); m.hold = 0; m.lob = null; } this.ev({ ...out, ids: l.map((m) => m.id) }); for (const m of l) this.hit(m, 14 + w * 0.15, p, false); if (this.duel) { const o = this.p[1 - p.i]; if (this.zapFoe(p, a, 9, 0.6, 14) && !o.state) { o.iced = now + 1300; this.ev({ k: 'iced', who: o.i, ms: 1300 }); } } }
    if (i === 3) { const l = [...this.mon.values()].map((m) => [Math.hypot(m.x - p.x, m.z - p.z), m]).filter(([d, m]) => d < 14 && clear(p.x, p.z, m.x, m.z, this.open)).sort((q, r) => q[0] - r[0]).slice(0, 7).map((q) => q[1]); this.ev({ ...out, ids: l.map((m) => m.id) }); for (const m of l) { m.dizzy = T + 1; this.hit(m, 80 + w * 1.25, p, false); } if (this.duel) this.zapFoe(p, a, 11, 3.2, 30); }
    return true;
  }
  drink(p) { if (p.potion < 0 || p.state) return; const k = p.potion; p.potion = -1; if (k === 1) this.p.forEach((q) => { q.fx[1] = this.T + POTIONS[1].secs; }); else p.fx[k] = this.T + POTIONS[k].secs; this.ev({ k: 'gulp', who: p.i, type: k, secs: POTIONS[k].secs }); }
  pocket(p, k) { if (p.potion >= 0) this.drink(p); p.potion = k; p.sip = this.T + 4; }
  /** Everything that keeps going by itself: the tornado, and people who bounce. */
  magic(dt) {
    const T = this.T, w = this.twist, h = waveHp(this.wave || 1); this.how = 2;
    if (w) { if (T > w.till) this.twist = null; else { const x = w.x, z = w.z; slide(w, w.vx * dt, w.vz * dt, 0.36, this.open); if (Math.abs(w.x - x) < Math.abs(w.vx * dt) * 0.3) w.vx *= -1; if (Math.abs(w.z - z) < Math.abs(w.vz * dt) * 0.3) w.vz *= -1; for (const m of [...this.mon.values()]) { const dx = w.x - m.x, dz = w.z - m.z, d = Math.hypot(dx, dz) || 0.01; if (d > 3.8 || m.wait > 0) continue; if (!KINDS[m.kind].boss) { const q = Math.min(d, 7 * dt); slide(m, (dx * 0.8 - dz * 0.6) / d * q, (dz * 0.8 + dx * 0.6) / d * q, 0.36, this.open); m.dizzy = T + 0.6; m.hold = 0; } this.hit(m, (34 + h * 0.75) * dt, w.p, false); } if (this.duel) { const o = this.p[1 - w.p.i]; if (!o.state && Math.hypot(o.x - w.x, o.z - w.z) < 2.4 && T > (w.bite || 0)) { w.bite = T + 0.5; this.wound(o, 13, w.p); } } } }
    for (const p of this.p) if (!p.state && this.has(p, 3) && T > (p.hop || 0)) { p.hop = T + 0.9; this.how = 1; this.ev({ k: 'stomp', who: p.i }); this.splash(p, p.x, p.z, 2.7, 42 + h * 0.42, 22); }
  }
  ride(p, r) {
    const T = this.T, d = RIDES[r]; this.rides[r] = T + d.secs; this.pads['r' + r] = T + d.secs + d.rest; this.ev({ k: 'ride', r, who: p.i, secs: d.secs, rest: d.secs + d.rest }); if (r === 0) this.whirler = p; if (r === 2) this.driver = p;
    if (r === 1) { p.state = 3; p.fly = T + d.secs; p.from = [p.x, p.z]; }
  }
  /** What the rides do to anything in their way. */
  runRides(dt) {
    const T = this.T; this.how = 3; for (const p of this.p) if (p.state === 3 && T >= p.fly) { p.state = 0; p.x = LAND[0]; p.z = LAND[1]; p.room = 1.5; p.safe = T + 1; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z, thud: 1 }); this.splash(p, p.x, p.z, 5.5, 150 + waveHp(this.wave || 1) * 1.5); }
    if (T < this.rides[0]) for (const m of [...this.mon.values()]) { const dx = m.x, dz = m.z - 10, d = Math.hypot(dx, dz); if (d < 6.6 && m.wait <= 0) { if (!KINDS[m.kind].boss) slide(m, (dx / d - dz / d) * 9 * dt, (dz / d + dx / d) * 9 * dt, 0.36, this.open); this.hit(m, (60 + waveHp(this.wave || 1) * 1.6) * dt, this.whirler, false); } }
    if (T < this.rides[2]) { const u = 1 - (this.rides[2] - T) / RIDES[2].secs, x = 0.6 + ((u * 4) % 1) * 24 - 2; for (const m of [...this.mon.values()]) if (Math.abs(m.z - RAIL) < 1.5 + KINDS[m.kind].r * 0.5 && m.x > 0.4 && Math.abs(m.x - x) < 2.6) this.hit(m, 130 + waveHp(this.wave || 1) * (KINDS[m.kind].boss ? 0.5 : 6), this.driver, false); }
  }
  splash(p, x, z, R, dmg, foe = 75) { for (const m of [...this.mon.values()]) { const d = Math.hypot(m.x - x, m.z - z) - KINDS[m.kind].r; if (d < R) this.hit(m, dmg * (1 - Math.max(0, d) / R * 0.6), p, false); } if (this.duel) { const o = this.p[1 - p.i], d = Math.hypot(o.x - x, o.z - z); if (d < R && !o.state) this.wound(o, foe * (1 - d / R * 0.6), p); } }
  hit(m, dmg, p, head) {
    if (!this.mon.has(m.id)) return; if (this.insta > this.T && !KINDS[m.kind].boss) dmg = 1e6; if (p.wild > this.T) dmg *= 2; const juggle = T_(m.air) > this.T; if (juggle) dmg *= 1.5; m.last = p; m.hp -= dmg; if (m.hp > 0) { if (this.T > (m.tip || 0)) { m.tip = this.T + 0.12; this.pay(p, 10); } return; }
    this.mon.delete(m.id); const k = KINDS[m.kind]; p.best++; this.warm(p, m); if (head) p.perfect++; p.mana = Math.min(MANA, p.mana + (m.mini || k.boss ? 40 : 6)); const pay = this.pay(p, k.pay + (head ? 40 : 0) + (juggle ? 40 : 0) + (this.how === 1 ? 20 : 0)); this.ev({ k: 'die', id: m.id, who: p.i, head: head ? 1 : 0, pay, how: this.how, up: juggle ? 1 : 0 });
    if (k.boom) { this.ev({ k: 'pop', x: r2(m.x), z: r2(m.z) }); const { x, z } = m; this.after(130, () => { this.how = 3; if (!this.over) this.splash(p, x, z, k.boom, 90 + waveHp(this.wave || 1) * 0.9); }); } // popping one clown can pop the next
    if (m.mini) { this.drop(m.x, m.z); this.drop(m.x + 0.9, m.z, POTION + Math.floor(this.rand() * POTIONS.length)); this.pay(p, 400); }
    if (this.duel) { p.hp = Math.min(p.max, p.hp + 30); return; } if (KINDS[m.kind].boss || (this.rand() < 0.045 && this.drops.size < 3)) this.drop(m.x, m.z); else if (this.rand() < 0.05 && this.drops.size < 3) this.drop(m.x, m.z, POTION + Math.floor(this.rand() * POTIONS.length));
  }
  /** Splats in a row heat you up. Hot enough, and you go completely wild for a while. */
  warm(p, m) { if (p.wild > this.T) { if (!this.inWild) { this.inWild = true; this.ev({ k: 'fizz', x: r2(m.x), z: r2(m.z) }); this.splash(p, m.x, m.z, 2.6, 40 + waveHp(this.wave || 1) * 0.5); this.inWild = false; } return; } p.heat = Math.min(FRENZY, p.heat + 1); if (p.heat >= FRENZY) { p.heat = 0; p.wild = this.T + FRENZY_SECS; p.hp = p.max; this.ev({ k: 'wild', who: p.i, secs: FRENZY_SECS }); } }
  shift(d, how) { if (d === this.dim) return; this.dim = d; this.portal = null; this.ev({ k: 'dim', d, how }); if (!this.duel) for (const p of this.p) this.pay(p, 150); }
  /** Doors to elsewhere, and whatever the fair feels like doing next. */
  weird(dt) {
    const T = this.T; for (const p of this.p) { if (p.wild < T) p.heat = Math.max(0, p.heat - dt * 0.35); if (p.state) continue;
      if (this.open[1] && T > p.warp) for (const i of [0, 1]) if (Math.hypot(p.x - WARPS[i][0], p.z - WARPS[i][1]) < 0.95) { const o = WARPS[1 - i]; p.warp = T + 4; p.x = o[0]; p.z = o[1]; p.room = 1.5; p.safe = T + 1; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z, warp: 1 }); break; }
      if (this.portal && Math.hypot(p.x - this.portal.x, p.z - this.portal.z) < 1.4) this.shift(this.portal.d, 1); }
    if (this.portal && T > this.portal.till) { const q = this.portal; this.rand() < 0.5 ? this.shift(q.d, 2) : ((this.portal = null), this.ev({ k: 'shut' })); }
    if (T > (this.odd ||= this.duel ? 22 : 40) && (this.duel || this.mon.size > 3)) { this.odd = T + 34 + this.rand() * 22; if (this.duel && this.rand() < 0.45) return this.shift((this.dim + 1 + Math.floor(this.rand() * (DIMS.length - 1))) % DIMS.length, 2); this.chaos = this.duel ? [0, 2][Math.floor(this.rand() * 2)] : Math.floor(this.rand() * CHAOS.length); this.chaosEnd = T + CHAOS[this.chaos].secs; this.ev({ k: 'chaos', c: this.chaos, secs: CHAOS[this.chaos].secs }); }
    if (this.on(2) && T > (this.cakeAt || 0)) { this.cakeAt = T + 0.45; const l = [...this.mon.values()], m = l[Math.floor(this.rand() * l.length)], who = this.p[Math.floor(this.rand() * 2)], x = m ? m.x : this.rand() * 30 - 15, z = m ? m.z : this.rand() * 30 - 15; this.ev({ k: 'cake', x: r2(x), z: r2(z) }); this.after(900, () => { this.how = 3; if (!this.over) for (const q of [...this.mon.values()]) { const d = Math.hypot(q.x - x, q.z - z); if (d < 2.8) this.hit(q, 70 + waveHp(this.wave || 1) * 0.7, who, false); } }); }
  }
  drop(x, z, type = Math.floor(this.rand() * 4)) { const id = ++this.id; this.drops.set(id, { x, z, type, till: this.T + 22 }); this.ev({ k: 'drop', id, x: r2(x), z: r2(z), type }); }
  take(p, id, d) {
    this.drops.delete(id); this.ev({ k: 'got', id, who: p.i, type: d.type }); const T = this.T; if (d.type >= POTION) return this.pocket(p, d.type - POTION); this.how = 3;
    if (d.type === 0) this.dbl = T + 25; if (d.type === 1) this.insta = T + 18; if (d.type === 3) for (const q of this.duel ? [p] : this.p) { if (q.state === 1) this.stand(q); if (!q.state) q.hp = q.max; }
    if (d.type === 2) for (const m of [...this.mon.values()]) if (KINDS[m.kind].boss) m.hp -= m.max * 0.2, m.hp <= 0 && this.hit(m, 1, p, false); else { this.mon.delete(m.id); this.ev({ k: 'die', id: m.id, who: p.i, head: 0, pay: 0 }); for (const q of this.p) this.pay(q, 25); }
  }
  /** Shops, gates and machines. In a duel the blasters on the walls are free, but take a while to come back. */
  use(p, i) {
    const s = Number.isInteger(i) && SPOTS[i]; if (!s || p.state || Math.hypot(p.x - s.x, p.z - s.z) > 3.2) return;
    if (s.k === 'ride') { if (this.pads['r' + s.r] > this.T || (!this.duel && p.cash < s.cost)) return; if (!this.duel) p.cash -= s.cost; this.ride(p, s.r); return this.me(p.i); }
    if (this.duel) { if (s.k !== 'gun' || this.pads[i] > this.T) return; this.pads[i] = this.T + 20; this.arm(p, s.g); return this.ev({ k: 'use', i, who: p.i, for: 20 }); }
    const own = p.guns.find((g) => g.g === s.g), cur = p.guns[p.cur]; if (p.cash < s.cost || (s.k === 'gun' && own) || (s.k === 'perk' && p.perks.includes(s.p)) || (s.k === 'gate' && this.open[s.i]) || (s.k === 'oven' && cur.up)) return;
    p.cash -= s.cost; let won; if (s.k === 'gun') this.arm(p, s.g); if (s.k === 'perk') { p.perks.push(s.p); if (s.p === 0) p.max = p.hp = 200; } if (s.k === 'gate') { this.open[s.i] = true; this.fields = []; } if (s.k === 'oven') cur.up = true;
    if (s.k === 'box') { const l = [1, 2, 3, 4, 5, 5].filter((g) => !p.guns.some((x) => x.g === g)); won = l[Math.floor(this.rand() * l.length)]; this.arm(p, won); } if (s.k === 'potion') { won = Math.floor(this.rand() * POTIONS.length); this.pocket(p, won); } this.ev({ k: 'use', i, who: p.i, won }); this.me(p.i);
  }
  arm(p, g) { const n = { g, up: false, mag: GUNS[g].mag }; if (p.guns.some((x) => x.g === g)) { p.guns.find((x) => x.g === g).mag = GUNS[g].mag; return; } if (p.guns.length < 2) { p.guns.push(n); p.cur = 1; } else p.guns[p.cur] = n; p.loaded = 0; this.me(p.i); }

  // ---- getting hurt ----
  wound(p, dmg, by) {
    if (p.state || this.T < (p.safe || 0)) return; if (this.T < p.duck) { if (this.T > (p.dod || 0)) { p.dod = this.T + 0.5; this.dodge(p, by); } return; } const was = p.hp; p.hp -= dmg * (this.duel || p.wild > this.T ? (p.wild > this.T ? 0.5 : 1) : DIMS[this.dim].hurt * (this.wave < 6 ? 0.7 : 1 + Math.max(0, this.wave - 8) * 0.05)); p.hurtAt = this.T; p.ow = p.hp > 0 ? was - p.hp : 0; if (p.potion >= 0 && p.hp > 0 && p.hp < 38) this.drink(p); this.ev({ k: 'ouch', who: p.i, x: r2(by?.x ?? p.x), z: r2(by?.z ?? p.z) }); if (p.hp > 0) return; p.hp = 0;
    if (this.duel) { p.state = 2; p.back = this.T + 2.6; const o = by && this.p.includes(by) ? by : null; if (o) { o.score++; o.best++; } this.ev({ k: 'splat', who: p.i, by: o ? o.i : -1, scores: this.p.map((q) => q.score) }); if (o && o.score >= SPLATS) this.after(1500, () => this.end()); return; }
    p.state = 1; p.bleed = BLEED; p.help = 0; p.falls++; p.str = 0; p.fx.fill(0, 0, 1); p.fx.fill(0, 2); this.ev({ k: 'down', who: p.i }); if (!this.up().length) this.after(1800, () => !this.up().length && this.end());
  }
  stand(p, by) { p.state = 0; p.hp = p.max; p.safe = this.T + 2.5; p.help = 0; if (by) { by.saves++; this.pay(by, 100); } this.ev({ k: 'stand', who: p.i }); }

  // ---- one step of the world ----
  step(dt) {
    if (this.over) return; this.T += dt; const T = this.T;
    for (const p of this.p) {
      if (p.state === 0) { if (T - p.hurtAt > 4 && p.hp < p.max) p.hp = Math.min(p.max, p.hp + 32 * dt); for (const [id, d] of this.drops) if (Math.hypot(d.x - p.x, d.z - p.z) < 1.5) this.take(p, id, d); }
      if (p.state === 1) { const h = this.up().find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 2.1); p.help = h ? p.help + dt : Math.max(0, p.help - dt * 2); if (p.help >= HELP) this.stand(p, h); else if (!h && (p.bleed -= dt) <= 0) { p.state = 2; this.ev({ k: 'out', who: p.i }); } }
      if (this.duel && p.state === 2 && T > p.back) { const o = this.p[1 - p.i], s = [...RESPAWN].sort((a, b) => Math.hypot(b[0] - o.x, b[1] - o.z) - Math.hypot(a[0] - o.x, a[1] - o.z))[Math.floor(this.rand() * 3)]; Object.assign(p, { x: s[0], z: s[1], hp: p.max, state: 0, safe: T + 2, room: 1.5 }); p.guns = [{ g: 0, up: false, mag: 12 }]; p.cur = 0; this.me(p.i); this.ev({ k: 'back', who: p.i, x: p.x, z: p.z }); }
      p.tr.push(p.x, p.z); if (p.tr.length > 10) p.tr.splice(0, 2); p.mana = Math.min(MANA, p.mana + dt * (this.duel ? 3.5 : 1.2)); if (p.bot) { this.think(p, dt); if (p.potion >= 0 && T > p.sip) this.drink(p); } if (p.dirty) { p.dirty = false; this.me(p.i); }
    }
    for (const [id, d] of this.drops) if (T > d.till) { this.drops.delete(id); this.ev({ k: 'got', id, who: -1 }); }
    this.goo = this.goo.filter((g) => { if (T < g.at) return true; for (const p of this.p) if (!p.state && Math.hypot(p.x - g.x, p.z - g.z) < g.r && !this.has(p, 3)) this.wound(p, g.dmg, g); return false; });
    this.duel ? this.pester(T) : this.waves(T); this.runRides(dt); this.magic(dt); this.weird(dt); this.walk(dt); this.shout();
  }
  /** Send everyone where everything is, in small whole numbers. */
  shout() { const m = []; for (const o of this.mon.values()) m.push(o.id, Math.round(o.x * 50), Math.round(o.z * 50), Math.max(1, Math.round(o.hp / o.max * 100)), T_(o.air) > this.T ? 4 : T_(o.ice) > this.T ? 2 : T_(o.dizzy) > this.T ? 3 : o.hold > 0 ? 1 : 0); this.all({ t: 'ev', k: 's', at: Math.round(this.now()), m, p: this.p.map((p) => [Math.round(p.x * 50), Math.round(p.z * 50), Math.round(p.yaw * 100), Math.ceil(p.hp), p.state, this.T - p.fire < 0.2 ? 1 : 0, p.guns[p.cur].g, p.state === 1 ? Math.round(p.help / HELP * 100) : 0, Math.ceil(p.bleed), p.wild > this.T ? 100 : Math.round(p.heat / FRENZY * 100), Math.floor(p.mana), p.potion + 1, p.fx.reduce((a, t, k) => a + (t > this.T ? 1 << k : 0), 0), p.state === 0 && T_(p.duck) > this.T ? 1 : 0]), n: this.left + this.mon.size }); }
  /** A hole in the ground not far from somebody, but never right under their feet. */
  hole() { const a = areas(this.open), near = (h) => Math.min(...this.p.filter((p) => p.state < 2).map((p) => Math.hypot(p.x - h[0], p.z - h[1])), 99); let l = HOLES.filter((h) => a[h[2]] && near(h) > 6); if (!l.length) l = HOLES.filter((h) => a[h[2]]); l.sort((x, y) => near(x) - near(y)); return l[Math.floor(this.rand() * Math.min(5, l.length))]; }
  spawn(kind, hole, mini) {
    const h = hole || this.hole();
    const id = ++this.id, k = KINDS[kind], D = DIMS[this.dim], hp = waveHp(Math.max(1, this.wave)) * k.hp * D.hp * (mini === undefined ? 1 : 7), m = { id, kind, x: h[0], z: h[1], hp, max: hp, sp: k.speed * (1 + Math.min(0.9, this.wave * 0.045)) * (0.88 + this.rand() * 0.24), wait: 1.1, hold: 0, cool: 0, mini: mini !== undefined }; this.mon.set(id, m); m.tr = []; this.ev({ k: 'new', id, kind, x: h[0], z: h[1], mini }); return m;
  }
  waves(T) {
    if (this.next && T >= this.next) {
      this.next = 0; this.wave++; this.left = waveSize(this.wave); this.pace = 0; for (const p of this.p) if (p.state) { p.state = 0; p.hp = p.max; p.safe = T + 3; const s = STARTS[p.i]; p.x = s[0]; p.z = s[1]; p.room = 1.5; this.ev({ k: 'back', who: p.i, x: p.x, z: p.z }); }
      this.boss = this.wave % 5 === 0; this.party = this.wave % 5 === 3; this.mini = this.wave > 3 && !this.boss && !this.party; if (this.party) this.left = Math.round(this.left * 1.4); this.ev({ k: 'wave', n: this.wave, boss: this.boss ? 1 : 0, party: this.party ? 1 : 0, of: this.left });
    }
    if (this.left > 0 && this.mon.size < CROWD && T >= (this.pace || 0)) {
      this.pace = T + Math.max(0.35, 1.9 - this.wave * 0.13) * (this.party ? 0.5 : 1); this.left--; const w = this.wave, r = this.rand(); let k = 0; if (this.boss) { this.boss = false; k = [4, 6, 7][Math.min(2, w / 5 - 1)]; } else if (this.mini) { this.mini = false; return void this.spawn([0, 1, 2, 5][Math.floor(r * 4)], null, Math.floor(this.rand() * MINIS.length)); } else if (this.party) k = r < 0.12 && w > 3 ? 5 : 1; else if (w >= 2 && r > 0.88) k = 5; else if (w >= 6 && r < 0.05 + w * 0.008) k = 2; else if (w >= 4 && r < 0.22) k = 3; else if (w >= 2 && r < 0.42 + w * 0.01) k = 1; this.spawn(k);
    }
    if (!this.left && !this.mon.size && !this.next && this.wave) { if (this.wave >= LAST_WAVE) { this.saved = true; this.ev({ k: 'saved' }); this.next = Infinity; return this.after(2500, () => this.end()); } this.next = T + 9; this.ev({ k: 'clear', n: this.wave }); { const d = (this.dim + 1 + Math.floor(this.rand() * (DIMS.length - 1))) % DIMS.length; this.portal = { x: this.rand() < 0.5 ? -3 : 3, z: 1.9, d, till: T + 8 }; this.ev({ k: 'portal', ...this.portal }); } if (this.party || this.wave === 1) this.drop(0, 3.2); for (const p of this.p) this.pay(p, 100); }
  }
  /** A duel has a few monsters wandering in, and a present now and then, so nobody hides in a corner. */
  pester(T) { this.wave = 2; if (T > (this.pest || 9)) { this.pest = T + 9; if (this.mon.size < 4) this.spawn([0, 1, 5][Math.floor(this.rand() * 3)]); } if (T > (this.present || 15)) { this.present = T + 24; if (!this.drops.size) this.drop(...[[0, -14], [0, 2.6], [-12, 9], [12, 9]][Math.floor(this.rand() * 4)], [3, POTION, POTION + 2, POTION + 3, POTION + 4][Math.floor(this.rand() * 5)]); } if (T * 1000 > DUEL_MS) this.end(); }
  maps() { if (this.T < (this.mapAt || 0) && this.fields.length) return; this.mapAt = this.T + 0.35; this.fields = this.p.map((p, i) => field(p.x, p.z, this.open, this.fields[i])); }
  walk(dt) {
    this.maps(); if (this.has(this.p[0], 1) && !this.duel) dt *= 0.35; const T = this.T, D = DIMS[this.dim], dance = this.on(0), alive = this.up().filter((p) => !this.has(p, 2)), all = [...this.mon.values()]; for (const m of all) {
      const k = KINDS[m.kind]; m.tr.push(m.x, m.z); if (m.tr.length > 10) m.tr.splice(0, 2);
      if (m.air) { if (T < m.air) continue; m.air = 0; m.dizzy = T + 0.9; this.how = 1; const by = m.by || this.p[0], w = waveHp(this.wave || 1); this.ev({ k: 'flop', id: m.id, x: r2(m.x), z: r2(m.z) }); for (const q of all) if (q !== m && this.mon.has(q.id) && Math.hypot(q.x - m.x, q.z - m.z) < 2.1) { this.shoveOff(q, (q.x - m.x) || 0.1, q.z - m.z, 0.7); this.hit(q, 24 + w * 0.3, by, false); } this.hit(m, 34 + w * 0.5, by, false); continue; }
      if (T_(m.ice) > T || (T_(m.dizzy) > T && !k.boss)) continue; if (m.wait > 0) { m.wait -= dt; continue; } if (m.cool > 0) m.cool -= dt; if (dance && !KINDS[m.kind].boss) { m.hold = 0; m.lob = null; continue; } if (k.boss && !m.mad && m.hp < m.max / 2) { m.mad = true; m.sp *= 1.35; this.ev({ k: 'mad', id: m.id }); m.slam = T + 2.5; for (let q = 0; q < 3 && this.mon.size < CROWD; q++) this.spawn(1); }
      if (m.mad && T > m.slam && m.hold <= 0) { m.slam = T + 8.5; m.cool = 1.6; const g = { x: m.x, z: m.z, r: 9.5, dmg: 24, at: T + 1.25, slam: true }; this.goo.push(g); this.ev({ k: 'slam', id: m.id, x: r2(m.x), z: r2(m.z), r: g.r, ms: 1250 }); continue; } // half beaten bosses jump: duck when they land
      let best = null, bd = 1e9; for (const p of alive) { let d = steps(this.fields[p.i], m.x, m.z); if (d < 0) d = 200 + Math.hypot(p.x - m.x, p.z - m.z); if (d < bd) { bd = d; best = p; } } if (!best) continue;
      const dx = best.x - m.x, dz = best.z - m.z, d = Math.hypot(dx, dz) || 0.01, see = clear(m.x, m.z, best.x, best.z, this.open, 0.35), sting = KINDS[m.kind].boss ? 2.8 : k.spit ? 0 : k.reach;
      if (m.hold > 0) { m.hold -= dt; if (m.hold <= 0) { if (m.lob) { const g = { x: m.lob.x, z: m.lob.z, r: KINDS[m.kind].boss ? 2.3 : 1.35, dmg: k.dmg * (KINDS[m.kind].boss ? 0.7 : 1), at: this.T + 0.75 + d * 0.035 }; this.goo.push(g); this.ev({ k: 'goo', id: m.id, x: r2(g.x), z: r2(g.z), r: g.r, ms: Math.round((g.at - this.T) * 1000) }); for (let e = 1; e < (k.eggs || 1) + (m.mad ? 1 : 0); e++) { const q = { ...g, x: g.x + (this.rand() - 0.5) * 9, z: g.z + (this.rand() - 0.5) * 9, r: 1.8, at: g.at + e * 0.18 }; this.goo.push(q); this.ev({ k: 'goo', id: m.id, x: r2(q.x), z: r2(q.z), r: q.r, ms: Math.round((q.at - this.T) * 1000) }); } if (k.hopper && this.rand() < 0.6) { const l = HOLES.filter((h) => areas(this.open)[h[2]]), h = l[Math.floor(this.rand() * l.length)]; this.ev({ k: 'blink', id: m.id, x: h[0], z: h[1] }); m.x = h[0]; m.z = h[1]; m.wait = 0.8; if (this.mon.size < CROWD) this.spawn(5, h); } m.cool = KINDS[m.kind].boss ? 3.2 : 2.6; } else if (k.boom) { if (d < k.boom) this.wound(best, k.dmg * (1 - d / k.boom * 0.5), m); this.mon.delete(m.id); this.ev({ k: 'pop', x: r2(m.x), z: r2(m.z) }); this.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0 }); } else { if (d < k.reach + 0.55) this.wound(best, k.dmg, m); m.cool = 0.55; } m.lob = null; } continue; }
      if (m.cool <= 0 && see && sting && d < sting) { m.hold = k.wind; continue; } if (m.cool <= 0 && see && k.spit && d < (KINDS[m.kind].boss ? 14 : 10) && d > 2) { m.hold = k.wind; m.lob = { x: best.x, z: best.z }; continue; } if (k.spit && m.kind === 3 && see && d < 6) continue; if (see && d < sting * 0.8) continue;
      const [ux, uz] = see ? [dx / d, dz / d] : downhill(this.fields[best.i], m.x, m.z); if (Math.hypot(m.x - (m.sx ?? 99), m.z - (m.sz ?? 99)) > 0.6 || dance) { m.sx = m.x; m.sz = m.z; m.st = T; } else if (T - m.st > 6) { const h = this.hole(); m.st = T; m.wait = 0.8; m.x = h[0]; m.z = h[1]; this.ev({ k: 'blink', id: m.id, x: h[0], z: h[1] }); continue; } slide(m, ux * m.sp * D.sp * dt, uz * m.sp * D.sp * dt, 0.36, this.open);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j], w = KINDS[a.kind].r + KINDS[b.kind].r, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d < w) { const f = (w - d) * 0.3 / d; slide(a, -dx * f, -dz * f, 0.36, this.open); slide(b, dx * f, dz * f, 0.36, this.open); } }
  }
  // ---- the robot: a teammate who covers you and picks you up, or a rival who hunts you ----
  think(p, dt) {
    const T = this.T, now = this.now(), o = this.p[1 - p.i]; if (p.state === 2) return; this.maps(); let foe = null, fd = 1e9; if (this.duel && !o.state && !this.has(o, 2) && clear(p.x, p.z, o.x, o.z, this.open)) { foe = o; fd = Math.hypot(o.x - p.x, o.z - p.z); }
    for (const m of this.mon.values()) { const d = Math.hypot(m.x - p.x, m.z - p.z); if (m.wait < 0.4 && d < fd * (this.duel ? 0.4 : 1) && d < 24 && clear(p.x, p.z, m.x, m.z, this.open)) { fd = d; foe = m; } }
    if (p.state === 0) {
      let ux = 0, uz = 0; const goto = (f) => { [ux, uz] = downhill(f, p.x, p.z); }, d = Math.hypot(o.x - p.x, o.z - p.z), help = !this.duel && o.state === 1; let near = 0;
      for (const m of this.mon.values()) { const q = Math.hypot(m.x - p.x, m.z - p.z); const far = KINDS[m.kind].boss ? 8.5 : 4.5; if (q < far) { const w = (far - q) / q; ux -= (m.x - p.x) * w; uz -= (m.z - p.z) * w; near++; } }
      if (help) { if (d > 1.3) goto(this.fields[o.i]); else ux = uz = 0; } else if (this.duel ? !foe || (foe === o && fd > 11) : !near && d > 5.5) { if (!o.state) goto(this.fields[o.i]); } else if (this.duel && foe === o) { const s = Math.sin(T * 1.3 + 1) > 0 ? 1 : -1; ux = -(o.z - p.z) / d * s; uz = (o.x - p.x) / d * s; if (d < 4) { ux -= (o.x - p.x) / d; uz -= (o.z - p.z) / d; } }
      const l = Math.hypot(ux, uz); if (l > 0.05) { slide(p, ux / l * RUN * 0.8 * dt, uz / l * RUN * 0.8 * dt, BODY, this.open); if (!foe) p.yaw = Math.atan2(-ux, -uz); }
    }
    if (p.state === 0 && T > (p.box || 0)) { p.box = T + 0.7; let n = 0, close = null; for (const m of this.mon.values()) { const q = Math.hypot(m.x - p.x, m.z - p.z); if (q < 2.3 && T_(m.air) < T) close = m; if (q < 7 && m.wait <= 0) n++; } if (this.duel && !o.state && Math.hypot(o.x - p.x, o.z - p.z) < 2.4) close = o; const face = close || foe; if (close && this.rand() < 0.5) { p.box = T + 1.3; this.punch(p, { m: ['jab', 'hook', 'upper'][Math.floor(this.rand() * 3)], s: this.rand() < 0.5 ? -1 : 1, a: Math.atan2(-(close.x - p.x), -(close.z - p.z)) }, now); } else if (face && p.mana > (this.duel ? 70 : 85) && (n > 3 || this.duel) && this.rand() < (this.duel ? 0.12 : 0.35)) this.cast(p, Math.floor(this.rand() * 4), Math.atan2(-(face.x - p.x), -(face.z - p.z)), now); }
    const s = p.guns[0]; if (!this.duel) { const best = [0, 0, 0, 1, 1, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3][this.wave] || 0; if (s.g !== best) { s.g = best; s.mag = GUNS[best].mag; } s.up = this.wave > 10; } if (!s.mag) this.reload(p, now); if (foe !== p.eye) { p.eye = foe; p.look = T + (this.duel ? 0.55 : 0.35); }
    if (!foe || T < p.look || T < (p.pull || 0)) return; p.yaw = Math.atan2(-(foe.x - p.x), -(foe.z - p.z)); p.pull = T + (this.duel ? 0.34 : 0.26); const human = foe === o, lucky = this.rand() < (human ? 0.42 : 0.75); this.fire(p, { a: p.yaw, h: lucky ? [[human ? 'p' : foe.id, this.rand() < 0.12 ? 1 : 0]] : [] }, now);
  }
  /** For the country ranking: holding out for five waves together counts as a win. */
  outcome(i) { return this.duel ? null : this.wave >= 5 ? 'win' : 'lose'; }
  end() {
    if (this.over) return; const [a, b] = this.p;
    this.all({ t: 'end', scores: [a.score, b.score], winner: this.duel ? (a.score === b.score ? -1 : a.score > b.score ? 0 : 1) : -2, wave: this.wave, saved: !!this.saved, stats: this.p.map((p) => ({ best: p.best, perfect: p.perfect, supers: p.saves, falls: p.falls })) }); this.stop(); this.onEnd();
  }
}
void PERKS;
