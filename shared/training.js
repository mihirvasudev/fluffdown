// The practice before the first zombies, blaster duel and super fight: what is taught, when it moves on, what to say, and the two kind referees that put things out to practise on.
// No drawing and no camera in here, so all of it can be tested on its own (src/training.js draws it). Nothing in this file ever runs on the server.
import { Arena, MANA } from './arena.js';
import { Bout, PUNCH, HP, KI, CLOSE } from './bout.js';
import { blocked, clear } from './fair.js';

/** What each game teaches, in this order, and how many times you do it. SHORT is for when somebody is already waiting for you. */
export const PLAN = { zombies: [['look', 2], ['hand', 3], ['walk', 1], ['punch', 1], ['magic', 1]], blast: [['look', 2], ['hand', 3], ['walk', 1]], fight: [['box', 2], ['block', 1], ['dodge', 1], ['kick', 1], ['blast', 2]] };
export const SHORT = { zombies: [['look', 1], ['hand', 1], ['walk', 1]], blast: [['look', 1], ['hand', 1], ['walk', 1]], fight: [['box', 1], ['block', 1], ['blast', 2]] };
/** Seconds: show it again bigger, help, the longest any one step may take, how long the helping lasts, the cheer after a step, the big finish. */
export const HINT = 4, GIVE = 9, MOST = 15, HELP = 1.7, PRAISE = 0.95, END = 2;
export const isTaught = (g) => Object.hasOwn(PLAN, g);

/**
 * One run through the plan. States: 'try' (your turn), 'help' (it does this one for you), 'praise', 'end', 'over'.
 * tick() returns what just happened: 'try' a step begins, 'hint', 'help', 'helped', 'end', 'over'.
 */
export class Course {
  constructor(game, short = false) { this.plan = (short ? SHORT : PLAN)[game].map(([id, n]) => ({ id, n })); this.i = -1; this.state = 'ready'; this.t = this.all = 0; this.have = this.fails = this.helped = 0; this.hint = false; }
  get id() { return this.plan[this.i]?.id || ''; }
  get n() { return this.plan[this.i]?.n || 0; }
  begin() { return this.state === 'ready' ? this.next() : []; }
  next() { this.i++; this.have = this.fails = this.t = this.all = 0; this.hint = false; if (this.i >= this.plan.length) { this.state = 'end'; return ['end']; } this.state = 'try'; return ['try']; }
  /** You did it. 'more', 'clear', or '' if nobody was asking. Doing it yourself while it is helping counts as yours. */
  good() { if (this.state !== 'try' && this.state !== 'help') return ''; this.have++; this.t = this.fails = 0; this.hint = false; if (this.have < this.n) { this.state = 'try'; return 'more'; } this.state = 'praise'; return 'clear'; }
  /** It did not work. Two in a row bring the hint at once; they never buy extra waiting time. */
  bad() { if (this.state === 'try') this.fails++; }
  /** Leave this step out: it makes no sense for this person (kicking, when only a hand is in view). */
  pass() { if (this.state !== 'try') return []; this.plan.splice(this.i, 1); this.i--; return this.next(); }
  /** Your friend is ready and waiting: finish this step, then only the most important ones, once each. True if that made it shorter. */
  hurry(game) { const was = this.plan.reduce((a, p) => a + p.n, 0); this.plan = this.plan.filter((p, i) => i <= this.i || SHORT[game].some(([id]) => id === p.id)); this.plan.forEach((p, i) => { if (i > this.i) p.n = Math.min(p.n, SHORT[game].find(([id]) => id === p.id)[1]); }); return this.plan.reduce((a, p) => a + p.n, 0) < was; }
  skip() { if (this.state !== 'over') { this.state = 'over'; this.skipped = true; } }
  tick(dt) {
    if (this.state === 'ready' || this.state === 'over') return []; this.t += dt; this.all += dt;
    if (this.state === 'praise') return this.t >= PRAISE ? this.next() : []; if (this.state === 'end') { if (this.t < END) return []; this.state = 'over'; return ['over']; }
    if (this.state === 'help') { if (this.t < HELP) return []; this.helped++; this.have = this.n; this.t = 0; this.state = 'praise'; return ['helped']; }
    if (this.t >= GIVE || this.all >= MOST) { this.state = 'help'; this.t = 0; return ['help']; } if (!this.hint && (this.t >= HINT || this.fails >= 2)) { this.hint = true; return ['hint']; } return [];
  }
}

export const LOST = 4.5, TAPPED = 5;
/**
 * How is this person playing right now? Never asked, only noticed, and it may change in the middle of a step.
 * 'cam' (head and hand), for the fight 'body' (whatever can be seen of you), otherwise 'touch' or 'key'. A tap or a key wins for a few seconds. A camera that sees nobody is waited for a little, then `lost` turns true and it goes on without.
 */
export class Eye {
  constructor(phone) { this.way = phone ? 'touch' : 'key'; this.phone = phone; this.gone = 0; this.lost = false; this.tapT = 0; this.tapWay = ''; this.new = ''; this.newT = 0; this.met = false; }
  tap(way) { this.tapT = TAPPED; this.tapWay = way; }
  /** on: the camera is running. sees: '' or 'cam', 'body'. Returns true when the way has just changed. */
  see(dt, on, sees) {
    this.tapT = Math.max(0, this.tapT - dt); if (sees) this.met = true; this.gone = on && !sees ? this.gone + dt : 0; if (!on || sees) this.lost = false; else if (this.gone > LOST) this.lost = true;
    const cam = ['cam', 'body'].includes(this.way), want = this.tapT > 0 ? this.tapWay : on && sees ? sees : on && cam && !this.lost ? this.way : this.phone ? 'touch' : 'key'; if (want === this.way) { this.new = ''; return false; }
    if (want !== this.new) { this.new = want; this.newT = 0; } this.newT += dt; if (this.tapT <= 0 && this.newT < 0.35) return false; this.way = want; this.new = ''; return true; // no flicker
  }
}

/** The big words. Four at the very most. d: 1 is to the right, -1 to the left. k: how often you have already done it. */
const say = {
  look: { cam: () => 'Turn your head!', touch: () => 'Drag to look!', key: (d) => (d > 0 ? 'Look right!' : 'Look left!') },
  hand: { cam: () => 'One hand up!', touch: () => 'Aim at them!', key: () => 'Use the mouse!' }, walk: { cam: () => 'Lean in!', touch: () => 'Push up to walk!', key: () => 'Hold W!' },
  punch: { cam: () => 'Punch it!', touch: () => 'Tap Punch!', key: () => 'Press F!' }, magic: { cam: () => 'Both hands up!', touch: () => 'Tap Magic!', key: () => 'Press G!' },
  box: { body: () => 'Punch me!', touch: () => 'Tap Punch!', key: () => 'Press J!' }, block: { body: () => 'Fists up!', touch: () => 'Hold Block!', key: () => 'Hold Space!' },
  dodge: { body: () => 'Lean away!', touch: () => 'Tap Dodge!', key: () => 'Press left!' }, kick: { body: () => 'Kick me!', touch: () => 'Tap Kick!', key: () => 'Press K!' },
  // low: hands low can be seen. Somebody sitting close shows none, so for them a rest does it
  blast: { body: (d, k, low) => (k ? 'Push both hands!' : low ? 'Fists down low!' : 'Rest a moment!'), touch: (d, k) => (k ? 'Tap Blast!' : 'Hold Power!'), key: (d, k) => (k ? 'Press Enter!' : 'Hold E!') },
};
export const words = (id, way, d = 1, k = 0, low = false) => { const s = say[id]; return s ? (s[way] || s[way === 'cam' ? 'body' : 'cam'] || s.touch)(d, k, low) : ''; };
export const CHEERS = { look: 'Pop!', hand: 'Quack!', walk: 'Yum!', punch: 'Bye bye!', magic: 'Whoosh!', box: 'Ouch!', block: 'Blocked!', dodge: 'Smooth!', kick: 'Kaboot!', blast: 'Kaboom!' };

/**
 * Why did that not count? One short line for under the mirror, or '' if all is well.
 * s: { dark, face: how high the face is in the picture (0 none, 1 all of it), turn, lean, dir, hands: [{ y }] measured from the nose in face heights (up is more), both, body: somebody is there, left: a quick hand has just gone out of the picture, low, trying }
 */
export function tip(id, way, s) {
  const H = s.hands || [], low = (h) => h.y < -2.4; if (!['cam', 'body'].includes(way)) return '';
  if (way === 'cam') {
    if (!s.face && !H.length) return s.dark ? 'More light!' : 'Where are you?'; if (s.face && s.face < 0.085) return 'Come closer!'; if (s.face > 0.62) return 'Back a bit!';
    if (id === 'look') return !s.face ? 'Show your face!' : s.turn * s.dir < -0.05 ? 'Other way!' : 'Turn more!'; if (id === 'hand') return !H.length ? 'Show your hand!' : H.every(low) ? 'Hand higher!' : 'Point at them!';
    if (id === 'walk') return !s.face ? 'Show your face!' : s.lean < -0.05 ? 'Other way! Closer!' : 'Closer! Closer!'; if (id === 'punch') return s.left ? 'Back a bit!' : !H.length ? 'Show your fist!' : 'Punch faster!'; if (id === 'magic') return H.length < 2 ? 'Show both hands!' : H.some(low) ? 'Hands higher!' : 'Hold them still!'; return '';
  }
  if (!s.body) return s.dark ? 'More light!' : 'Where are you?'; if (s.left && (id === 'box' || (id === 'blast' && s.k))) return 'Back a bit!';
  return { box: 'Bigger punch!', block: 'By your face!', dodge: 'Lean more!', kick: 'Foot higher!', blast: s.k ? 'Push, both together!' : s.low ? 'Hold it longer!' : 'Sit still!' }[id] || '';
}

// ---------- where things go ----------
export const wrap = (a) => ((a + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
/** How far to the side the balloon floats: just out of the picture, so you really have to look, but never far behind you. half: half the picture's width as an angle. */
export const aside = (half) => Math.max(0.56, Math.min(1.12, half + 0.2));
export const ahead = (p, yaw, d) => [p.x - Math.sin(yaw) * d, p.z - Math.cos(yaw) * d];
/** A spot d metres away in that direction that you can see and walk to; nearer if something is in the way. */
export function spot(p, yaw, d, open = [false, false], r = 0.6, least = 1.6) { for (let q = d; q > least; q -= 0.25) { const [x, z] = ahead(p, yaw, q); if (!blocked(x, z, r, open) && clear(p.x, p.z, x, z, open, r * 0.7)) return [x, z, q]; } const [x, z] = ahead(p, yaw, least); return [x, z, least]; }
/** The most open place to stand and the way to face: as free as possible in front and to both sides. Only the ways with the light behind you, so that the coach's face is never in the dark. */
export function stage(open = [false, false], need = 9) {
  let best = null, top = -1; for (let x = -18; x <= 18; x += 1.5) for (let z = 1.5; z <= 18; z += 1.5) {
    if (blocked(x, z, 1, open)) continue; const free = Array.from({ length: 16 }, (_, k) => { const [dx, dz] = ahead({ x: 0, z: 0 }, k * Math.PI / 8, 1); let d = 0.6; while (d < need && !blocked(x + dx * d, z + dz * d, 0.6, open)) d += 0.6; return Math.min(need, d); });
    for (let k = 0; k < 4; k++) { const f = [[0, 2.4], [1, 1.4], [15, 1.4], [2, 0.8], [14, 0.8], [3, 0.4], [13, 0.4]].reduce((a, [o, w]) => a + free[(k + o) % 16] * w, 0); if (f > top) { top = f; best = { x, z, yaw: wrap(k * Math.PI / 8) }; } }
  } return best;
}

// ---------- the kind referees ----------
/** The real funfair referee, but no waves, no shops going wrong, nobody gets hurt, and it only puts out what the lesson asks for. */
export class Lab extends Arena {
  constructor(o) { super({ ...o, train: true, wait: 2e9 }); this.calm = true; this.spells = false; this.wave = 1; Object.assign(this.p[1], { state: 2, back: Infinity, x: 19, z: 19 }); }
  start() { if (this.started) return; this.started = true; this.t0 = this.now(); this.all({ t: 'start', at: this.t0 }); this.me(0); this.live = true; this.last = this.now(); this.loop = setInterval(() => { try { const n = this.now(), dt = Math.min(0.4, (n - this.last) / 1000); this.last = n; this.step(dt); } catch (e) { console.error('practice step failed', e); this.stop(); } }, 100); }
  setReady() { this.start(); }
  waves() {} pester() {} weird() {} think() {} drop() {} warm() {} wound() {} use() {} end() {}
  step(dt) { const p = this.p[0]; p.mana = MANA; p.hp = p.max; super.step(dt); }
  /** Stand here, look there. */
  stand(p, by) { if (!Array.isArray(by)) return super.stand(p, by); p.x = by[0]; p.z = by[1]; p.room = 2; }
  /** One monster that takes its time. */
  put(kind, x, z, speed) { const m = this.spawn(kind, [x, z]); m.sp = speed; m.hp = m.max = 1; m.wait = 0.5; return m; }
  clean() { for (const id of [...this.mon.keys()]) { this.mon.delete(id); this.ev({ k: 'die', id, who: -1, head: 0, pay: 0, how: 0 }); } }
  /** Toy blasters do nothing to a monster that is waiting for your fist. */
  fire(p, e, now) { if (!this.calm) super.fire(p, e, now); }
  /** Slightly longer arms for beginners, but no more: a punch that works here has to work in the match, too. */
  front(p, a, reach, wide, most) { return super.front(p, a, reach + 0.4, wide + 0.3, most); }
  /** Whichever spell it was, the whole little crowd is blown away, one after the other. */
  cast(p, i, a, now) { if (!this.spells) return false; p.mana = MANA; p.cd = 0; const ok = super.cast(p, i, a, now); if (ok) this.blow(p); return ok; }
  blow(p) { [...this.mon.values()].forEach((m, k) => this.after(380 + k * 90, () => { this.how = 3; this.hit(m, 1e6, p, false); })); }
}

/** Slow swings you can read: how long they take, and what to do about them. */
export const SWING = { block: { m: 'jab', ms: 3000 }, dodge: { m: 'cross', ms: 3000 } };
/** The real fight referee with a coach in the other corner: no clock, no losing, and the coach only swings when the lesson says so, very slowly. */
export class Spar extends Bout {
  constructor(o) { super({ ...o, wait: 2e9 }); this.swinging = null; }
  setReady() { this.start(); }
  start() { if (this.started) return; this.started = true; this.t0 = this.now(); this.all({ t: 'start', at: this.t0 }); }
  /** Both in their corners, energy nearly enough for the first blast. */
  ring() { this.round = 1; this.gen++; this.p.forEach((p) => { p.x = p.i ? CLOSE / 2 + 0.25 : -CLOSE / 2 - 0.25; p.hp = HP; p.g = 100; p.ki = 20; }); this.fight = true; this.began = this.now(); this.till = Infinity; this.ev({ k: 'go', ms: 36e5 }); this.tick(this.gen); }
  won() {} rise() {} react() {} spar() {} count() {}
  land(p, o, a) { p.hp = o.hp = HP; p.g = o.g = 100; if (p.i) this.swinging = null; super.land(p, o, a); p.hp = o.hp = HP; p.burn = o.burn = 0; }
  /** The coach winds up. It lands in its own good time, or at once when you have done the right thing. */
  swing(id) {
    const c = this.p[1], now = this.now(), { m, ms } = SWING[id], k = PUNCH[m]; if (this.swinging || !this.fight || now < c.stun || now < c.air || now < c.safe) return false; const a = c.act = this.swinging = { m, k, side: 1, at: now, hit: now + ms, id }; c.guard = c.charging = false;
    this.ev({ k: 'm', who: 1, m, side: 1, at: now, T: ms, dash: 0, open: 0, best: id === 'dodge' ? 'step' : 'block' }); this.after(ms, () => this.arrive(a)); return true;
  }
  arrive(a) { const c = this.p[1]; if (!a || this.swinging !== a || c.act !== a) { if (this.swinging === a) this.swinging = null; return; } c.act = null; a.hit = this.now(); this.land(c, this.p[0], a); }
  event(i, e) {
    const p = this.p[0], a = this.swinging, was = p.dodge; super.event(i, e); if (i) return; if (a && a === this.swinging && this.p[1].act !== a) this.swinging = null; // you hit the coach first
    if (a && ((e?.k === 'dodge' && p.dodge !== was) || (e?.k === 'guard' && p.guard))) this.after(e.k === 'dodge' ? 150 : 320, () => (e.k === 'dodge' || p.guard) && this.arrive(a));
  }
  strike(p, m, side) { if (!p.i && PUNCH[m]?.ki) p.ki = Math.max(p.ki, Math.min(KI, PUNCH[m].ki)); super.strike(p, m, side); }
}

// ---------- only the first time ----------
const KEY = 'fd_train', mem = {};
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
/** If the browser refuses to remember, it is remembered until the page closes. */
export const seen = { needed: (g) => isTaught(g) && !mem[g] && !read()[g], done(g) { mem[g] = true; write({ ...read(), [g]: 1 }); }, reset(g) { delete mem[g]; const o = read(); delete o[g]; write(o); } };
