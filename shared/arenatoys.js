// Items and power-ups: big toys that hop about in the yard, and what they make of whoever takes one. Everything is decided here; src/arenatoys.js draws it.
// You carry ONE of them, a big toy or a bottle, and use it when you want to (the button with the bottle, 5, or both hands held up). With a full pocket nothing jumps at you: whoever stays next to another one swaps.
// A toy changes you, not a number: for eight seconds you are huge, roll through everybody, or have a band with you. Two at once run on together until the second one is over.
// Each has a moment for it. Huge: when they are all round you. Balloon day: the heavy ones, they hang in the air and feel everything. Skates: a long row, or away from here. Band: when your own hands are busy. Mallet: whoever cannot move (frozen, dizzy, up in the air).
// Nothing at the top may use what it imports (see arenahooks.js).
import { KINDS, POTION, POTIONS, waveHp } from './arena.js';
import { clear, slide } from './fair.js';

/** What lies there has the number TOY + place in this list. The old four (double, splat, boom, heal) keep theirs. */
export const TOY = 40, TOYS = [
  { id: 'huge', name: 'Huge!' }, { id: 'loons', name: 'Balloon day!' }, { id: 'skates', name: 'Roller skates!' }, { id: 'band', name: 'Marching band!' }, { id: 'mallet', name: 'Mega mallet!' }];
export const HUGE = 0, LOONS = 1, SKATES = 2, BAND = 3, MALLET = 4;
/** secs: how long. grow: until the first big step. soft: nobody hurts you for so long afterwards. */
export const TIME = { secs: 8, grow: 0.7, soft: 0.8 };
/** step: seconds between two steps, fall: how long the foot takes to come down, ahead: how far in front of you, far: the longest step, r: how much is under it, near: whoever tickles your ankles has it coming, too. */
export const FOOT = { step: 0.85, fall: 0.24, ahead: 4.4, far: 6.6, r: 2.5, near: 2.2 };
export const SKATE = { v: 6.6, r: 1.35 }, HAMMER = { rest: 1.15, fall: 0.2, far: 9, near: 4.6, most: 3, yard: 15, hop: 0.75 }, TOOT = { gap: 0.26, far: 13, n: 6 }, LIFT = { n: 5, gap: 0.3, secs: 2.4, rest: 6 };
/** How somebody goes when a toy got him. */
export const END = { flat: 1, nail: 2, loon: 3, pin: 4 };
/** life: seconds one lies there, near: from here on it comes to you, v: how fast, grab: close enough. swap: stay so many seconds this near to change yours for it. trouble: the friend brings one below this much health, again: but not more often. */
export const LIE = { life: 24, stay: 95, near: 5, v: 2.4, grab: 1.9, swap: 0.9, by: 1.8, trouble: 0.3, again: 90 };
/** Places worth the walk: [x, z, part of the fair]. One in the yard, far from you, and one behind every gate that is open, never twice in a row at the same place. What lies behind a gate is golden and lasts `gold` times as long. */
export const PLACES = [[-17, 15, 0], [17, 15, 0], [0, 17, 0], [-10, 18, 0], [9, 17, 0], [-15, 9, 0], [13, 10, 0], [-16, -18, 1], [-13, -14, 1], [-3, -13, 1], [-15, -7.5, 1], [-6, -6, 1], [16, -18, 2], [8, -14, 2], [16, -12, 2], [15, -6.5, 2], [3, -7, 2]], WALK = 11, GOLDEN = 1.5;
/** What is for sale at the stall. Every one makes the next one dearer, until the next wave. gold: from this wave on it has golden toys only, for so many times the price. */
export const STALL = { cost: 400, wave: 80, most: 9000, gold: 8, times: 1.4 }, gilt = (w) => w >= STALL.gold;
/** What a splat pays grows with the waves much faster than anything here costs. From wave `from` on it is a little less each time, or tickets would mean nothing in the second half. The score does not know about it. */
export const PURSE = { from: 3, less: 0.3, law: [1, 0.25, 1] }; // law: and in the special waves
/** The oven: the first blaster, any after that, and one that has been in there once and twice before. */
export const OVEN = [3500, 5500, 7500, 9000], up = (g) => +(g?.up ?? g?.[1] ?? 0), oven = (guns, cur = -1) => OVEN[up(guns[cur]) ? Math.min(3, up(guns[cur]) + 1) : guns.some(up) ? 1 : 0];
/** In the long night there is a second glass of every drink, and a blaster goes into the oven three times: by the seventh wave everything else is yours, and tickets have to be worth a thought until the end. The second glass is drink + AGAIN in the list of what somebody has. hearts: life after the second heart, feet and quick: so much faster still. */
export const AGAIN = 3, MORE = { cost: [6000, 4500, 5000], hearts: 280, feet: 1.12, quick: 0.6, bake: [1, 1, 1.4, 1.75], name: ['Heart Pop XL', 'Fizzy Feet XL', 'Quick Slurp XL'], say: ['Take even more hits', 'Run even faster', 'Reload in no time'] };
/** Has he got everything this one sells? long: the long night. Works for the referee and for the page. */
export const yours = (p, s, long) => (s.k === 'perk' ? p.perks.includes(long ? s.p + AGAIN : s.p) : s.k === 'oven' ? up(p.guns[p.cur]) >= (long ? 3 : 1) : false);
export const glass = (p, s) => (p.perks.includes(s.p) ? MORE.cost[s.p] : s.cost);
/** One more drink. */
export function sip(p, i) { const again = p.perks.includes(i); p.perks.push(again ? i + AGAIN : i); if (!i) p.max = p.hp = again ? MORE.hearts : 200; }
/** weak: how much more somebody heavy feels while he hangs from balloons. crack: the share of him the mallet takes when he cannot move. whirl: what the running carousel does to him if he hangs next to it. */
export const MATCH = { weak: 1.6, crack: 0.1, whirl: 0.04, row: 5, pay: 150 };
/** In the pocket: bottles keep their number, toys come after CARRY. In the list of what lies there it is the other way round, toys first. */
export const CARRY = 10, inPocket = (i) => (i < TOYS.length ? CARRY + i : i - TOYS.length), onGround = (k) => (k >= CARRY ? k - CARRY : k + TOYS.length), kinds = () => TOYS.length + POTIONS.length;
const T_ = (t) => t || 0, heavy = (m) => { const k = KINDS[m.kind]; return k.boss || k.part || m.mini || m.kind > 15; };
/** How many of the band are still there. */
export const marching = (left) => (left <= 0 ? 0 : Math.max(1, Math.min(TOOT.n, Math.ceil(left / 1.05))));
export const has = (a, p, i) => !!p.toy && p.toy[i] > a.T && !p.state;
const store = (a) => (a.toyS ||= { l: new Map(), at: -99, deck: [], sent: 0, by: null, due: 0, stall: -1, sold: [0, 0], was: [] });
const r2 = (v) => Math.round(v * 100) / 100, old = (a) => a.old(4);

/** The next one: everybody meets all of them before one comes again, and Huge is always the first. */
function next(a) { const S = store(a); if (!S.deck.length) { const l = TOYS.map((_, i) => i).filter((i) => S.met || i !== HUGE); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(a.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } if (!S.met) l.unshift(HUGE); S.met = true; S.deck = l; } return S.deck.shift(); }
/** Puts one down. by: the friend throws it over from where he stands. */
function put(a, x, z, i, by, o) { const S = store(a), id = ++a.id; S.l.set(id, { x, z, i, till: a.T + LIE.life, stay: 0, ...o, from: a.T + (by ? 0.7 : 0.35) }); S.at = a.T; a.ev({ k: 'toy', id, x: r2(x), z: r2(z), i, ...(by ? { by: by.i } : {}), ...(o?.far ? { far: 1 } : {}), ...(o?.gold ? { g: 1 } : {}), ...(o?.no ? { no: o.no.i } : {}) }); return id; }
/** Which one lies at a place: big toys, and in the yard now and then a bottle. */
const some = (a, area) => (!area && store(a).met && a.rand() < 0.4 ? TOYS.length + Math.floor(a.rand() * POTIONS.length) : next(a));
/** A new wave puts one in every open part that has none, a good walk away from everybody. */
function lay(a) {
  const S = store(a), open = [true, a.open[0], a.open[1]]; for (let k = 0; k < 3; k++) { if (!open[k] || [...S.l.values()].some((d) => d.far && d.area === k)) continue; const far = ([x, z]) => Math.min(...a.real().map((p) => Math.hypot(p.x - x, p.z - z))), l = PLACES.filter((q) => q[2] === k && q !== S.was[k]).sort((v, w) => far(w) - far(v)), ok = Math.max(2, l.filter((q) => far(q) > WALK).length), q = S.was[k] = l[Math.floor(a.rand() * ok)]; put(a, q[0], q[1], some(a, k), null, { far: true, gold: k > 0, area: k, till: a.T + LIE.stay }); }
}
/** What the stall has now. The page hears the price of both. */
const price = (a, p) => Math.min(STALL.most, Math.round((STALL.cost + STALL.wave * (a.wave || 1)) * (gilt(a.wave) ? STALL.times : 1) / 50) * 50 * 2 ** store(a).sold[p.i]);
function shelf(a, fresh) { const S = store(a); const gold = gilt(a.wave); if (fresh) S.stall = Math.floor(a.rand() * (gold ? TOYS.length : kinds())); a.ev({ k: 'stall', i: S.stall, ...(gold ? { g: 1 } : {}), c: a.p.map((p) => price(a, p)) }); }
/** Into the pocket. Whatever was in it lies at your feet, and stays there until you have taken a step. */
function carry(a, p, i, at, gold = false) { const was = p.potion, had = p.gild; p.potion = inPocket(i); p.gild = gold; p.sip = a.T + 4; if (was >= 0) put(a, at ? at.x : p.x, at ? at.z : p.z, onGround(was), null, { no: p, gold: had, till: a.T + LIE.life }); }
export function give(a, p, i, gold) {
  const secs = TIME.secs * (gold ? GOLDEN : 1), t = p.toy ||= TOYS.map(() => 0), end = Math.max(a.T + secs, ...t); for (let k = 0; k < t.length; k++) if (t[k] > a.T) t[k] = end; const again = t[i] > a.T; t[i] = end; if (i === HUGE && !again) p.stepT = a.T + TIME.grow; if (i === MALLET && !again) p.whackT = a.T + 0.5;
  if (i === HUGE) p.safe = Math.max(T_(p.safe), end + TIME.soft); a.ev({ k: 'toygot', who: p.i, i, secs: r2(end - a.T) });
}
/** He cannot move: frozen, dizzy, or his feet are off the ground. */
const stuck = (a, m) => [m.ice, m.dizzy, m.flat, m.air].some((t) => t > a.T);
/** One goes the way of the toy. Whoever is too heavy for that only feels it, and not all the time. */
function gone(a, p, m, end, share = 0.05) { if (!a.mon.has(m.id)) return 0; a.how = 3; if (heavy(m)) { if (a.T < T_(m.toyT)) return 0; m.toyT = a.T + 0.5; const w = end === END.nail && stuck(a, m); if (w) a.ev({ k: 'crack', id: m.id }); a.hit(m, m.max * (w ? MATCH.crack : share), p, 0); return 1; } m.toyEnd = end; a.hit(m, 1e6, p, 0); if (a.mon.has(m.id)) { m.toyEnd = 0; return 0; } return 1; }
function under(a, p, x, z, r, end, share) { let n = 0; for (const m of [...a.mon.values()]) if (T_(m.wait) <= 0.2 && Math.hypot(m.x - x, m.z - z) < r + KINDS[m.kind].r && (end !== END.pin || clear(p.x, p.z, m.x, m.z, a.open))) n += gone(a, p, m, end, share); return n; }

/** The big foot: it comes down by itself in front of you, left and right in turn. */
function stomp(a, p) {
  const near = [...a.mon.values()].filter((m) => T_(m.wait) <= 0.2 && Math.hypot(m.x - p.x, m.z - p.z) < FOOT.far).sort((q, w) => Math.hypot(q.x - p.x, q.z - p.z) - Math.hypot(w.x - p.x, w.z - p.z)), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), t = near.find((m) => (m.x - p.x) * fx + (m.z - p.z) * fz > FOOT.ahead - 1.2 && Math.abs((m.x - p.x) * fz - (m.z - p.z) * fx) < 2.4), side = (p.foot = p.foot === 1 ? -1 : 1);
  const x = t ? t.x : p.x + fx * FOOT.ahead + -fz * side * 0.7, z = t ? t.z : p.z + fz * FOOT.ahead + fx * side * 0.7; a.ev({ k: 'stomp', who: p.i, x: r2(x), z: r2(z), s: side }); a.after(FOOT.fall * 1000, () => { if (!a.over && !p.state) { under(a, p, x, z, FOOT.r, END.flat, 0.035); under(a, p, p.x, p.z, FOOT.near, END.flat, 0.02); } });
}
function whack(a, p) {
  const l = a.front(p, p.yaw, HAMMER.far, 1.1); if (!l.length) return false; const first = l[0], x = first.x, z = first.z, d = Math.hypot(x - p.x, z - p.z); a.ev({ k: 'whack', who: p.i, x: r2(x), z: r2(z), d: r2(d) });
  a.after(HAMMER.fall * 1000, () => { if (a.over || p.state) return; let n = 0; for (const m of l) if (n < HAMMER.most && a.mon.has(m.id) && Math.hypot(m.x - p.x, m.z - p.z) < HAMMER.near + KINDS[m.kind].r) n += gone(a, p, m, END.nail, 0.03); for (const m of a.mon.values()) if (!heavy(m) && Math.hypot(m.x - p.x, m.z - p.z) < HAMMER.yard && T_(m.air) <= a.T) { m.hold = 0; m.lob = null; m.reel = a.T + HAMMER.hop; } });
  return true;
}
/** One of the little ones plays, and what comes out of his trumpet hits whoever is nearest. */
function toot(a, p) {
  let t = null, bd = TOOT.far; for (const m of a.mon.values()) { if (T_(m.wait) > 0 || T_(m.calm) > a.T) continue; const d = Math.hypot(m.x - p.x, m.z - p.z) - (m.id === p.mark ? 4 : 0); if (d < bd && clear(p.x, p.z, m.x, m.z, a.open)) { bd = d; t = m; } } if (!t) return;
  const n = p.tootN = (T_(p.tootN) + 1) % marching(p.toy[BAND] - a.T); a.ev({ k: 'toot', who: p.i, n, id: t.id }); a.how = 0; a.hit(t, heavy(t) ? t.max * 0.006 : 12 + waveHp(a.wave || 1) * 0.2, p, 0);
}
/** The friend sees that you are in trouble. */
function rescue(a) {
  const S = store(a); if (a.wave < 2 || a.T < S.due || S.l.size) return; for (const p of a.p) { const o = a.p[1 - p.i]; if (p.bot || p.state || p.hp > p.max * LIE.trouble || !a.mate(o) || o.state || p.potion >= 0 || (p.toy && p.toy.some((t) => t > a.T)) || Math.hypot(p.x - o.x, p.z - o.z) > 14) continue; const at = a.handy(p); S.by = o; a.drop(at[0], at[1], TOY + next(a)); S.by = null; S.due = a.T + LIE.again; }
}
export const hooks = {
  /** A new wave: something new lies about, and the stall has something else. */
  begin(a, w) { if (old(a)) return; const S = store(a); S.sold.fill(0); shelf(a, true); if (w < 2) return; S.due = Math.max(S.due, a.T + 6); a.after(1500, () => { if (!a.over) lay(a); }); },
  /** Bottles lie there like toys, so that one can choose. The old four and the blasters stay as they are. */
  drop(a, x, z, type) {
    if (type >= TOY) { if (!old(a) && TOYS[type - TOY]) put(a, x, z, type - TOY, store(a).by); return true; } if (old(a) || type < POTION || !POTIONS[type - POTION]) return undefined; put(a, x, z, TOYS.length + type - POTION); return true;
  },
  /** The stall and whoever else puts something straight into a pocket. */
  pocket(a, p, k) { if (old(a)) return undefined; const S = store(a), gold = S.paid; S.paid = false; carry(a, p, onGround(k), null, gold); return true; },
  price(a, p, s) { return old(a) ? undefined : s.k === 'potion' ? price(a, p) : s.k === 'oven' ? oven(p.guns, a.full ? p.cur : -1) : s.k === 'perk' && a.full ? glass(p, s) : undefined; },
  stall(a, p) { if (old(a)) return undefined; const S = store(a); if (S.stall < 0) S.stall = 0; const k = inPocket(S.stall); S.sold[p.i]++; S.paid = gilt(a.wave); a.after(50, () => { if (!a.over) shelf(a, true); }); return k; },
  pay(a, p, n) { return old(a) || !n ? undefined : Math.max(5, Math.round(n * (a.full ? PURSE.law[a.law || 0] : 1) / (1 + PURSE.less * Math.max(0, a.wave - PURSE.from)) / 5) * 5); },
  /** Only when you say so. Nobody uses it up for you, not even when you are in trouble. */
  drink(a, p) { const asked = p.asked; p.asked = false; if (old(a)) return undefined; if (!asked && !p.bot) return true; if (p.potion < CARRY) return undefined; const i = p.potion - CARRY; p.potion = -1; a.note(p, 'drunk'); give(a, p, i, p.gild); return true; },
  step(a, dt) {
    const S = store(a), T = a.T; if (old(a)) return; const l = a.p.filter((p) => !p.state && !(p.bot && a.mate(p)));
    const come = (d, ok) => { let n = null, bd = LIE.near; for (const p of l) { const q = Math.hypot(p.x - d.x, p.z - d.z); if (q < bd && ok(p)) { bd = q; n = p; } } if (n && bd > 1.2) slide(d, (n.x - d.x) / bd * LIE.v * dt, (n.z - d.z) / bd * LIE.v * dt, 0.3, a.open); return n && bd < LIE.grab ? n : null; };
    for (const d of a.drops.values()) if (d.type < 4) come(d, () => true);
    for (const [id, d] of S.l) {
      if (T < d.from) continue; if (d.no && (d.no.state || Math.hypot(d.no.x - d.x, d.no.z - d.z) > 2.6)) d.no = null; let p = come(d, (q) => q.potion < 0 && q !== d.no); const at = { x: d.x, z: d.z };
      if (!p) { const q = l.find((w) => w.potion >= 0 && !w.offer /* first things first, see arenapick.js */ && w !== d.no && Math.hypot(w.x - d.x, w.z - d.z) < LIE.by); d.stay = q ? d.stay + dt : 0; if (d.stay >= LIE.swap) p = q; }
      if (p) { S.l.delete(id); a.ev({ k: 'toytook', id, who: p.i }); a.note(p, 'gifts'); carry(a, p, d.i, at, d.gold); } else if (T > d.till) { S.l.delete(id); a.ev({ k: 'toytook', id, who: -1 }); }
    }
    if (T < a.rides[0]) for (const m of a.mon.values()) if (m.upEnd > T && T > T_(m.rideT) && Math.hypot(m.x, m.z - 10) < 8) { m.rideT = T + 0.5; a.how = 3; a.hit(m, m.max * MATCH.whirl, a.whirler, false); }
    for (const p of a.p) {
      if (!p.toy) continue; if (p.state === 3) { p.flew = true; continue; } if (p.state) { p.toy.fill(0); continue; } if (p.flew) { p.flew = false; for (const i of [HUGE, SKATES]) if (has(a, p, i)) { under(a, p, p.x, p.z, 7, i ? END.pin : END.flat, 0.08); a.ev({ k: 'bang', who: p.i, x: r2(p.x), z: r2(p.z) }); } } const roll = has(a, p, SKATES);
      if (roll) { p.room = Math.min(3.2, p.room + SKATE.v * 0.7 * dt); p.row = T_(p.row) + under(a, p, p.x, p.z, has(a, p, HUGE) ? 2.4 : SKATE.r, has(a, p, HUGE) ? END.flat : END.pin, 0.03); if (p.row >= MATCH.row) { p.row = 0; a.ev({ k: 'row', who: p.i, pay: a.pay(p, MATCH.pay) }); } } else p.row = 0;
      if (has(a, p, HUGE) && !roll && T >= p.stepT) { p.stepT = T + FOOT.step; stomp(a, p); }
      if (has(a, p, MALLET) && T >= p.whackT && whack(a, p)) p.whackT = T + HAMMER.rest;
      if (has(a, p, BAND) && T >= T_(p.tootT)) { p.tootT = T + TOOT.gap; toot(a, p); }
    }
    rescue(a);
  },
  /** On balloon day everybody you hit gets a balloon. The heavy ones need a few. */
  hurt(a, m, dmg, p) {
    if (!p) return undefined; if (dmg > 0) p.mark = m.id; if (m.upEnd > a.T && dmg > 0) return dmg * MATCH.weak; if (m.toyEnd || !has(a, p, LOONS) || KINDS[m.kind].part) return undefined; if (!heavy(m)) { m.toyEnd = END.loon; return 1e6; }
    const T = a.T; if (T > T_(m.loonT) && T > T_(m.upT)) { m.loonT = T + LIFT.gap; m.loon = T_(m.loon) + 1; const up = m.loon >= LIFT.n; if (up) { m.loon = 0; m.upT = T + LIFT.rest; m.flat = m.upEnd = T + LIFT.secs; m.hold = 0; m.lob = null; } a.ev({ k: 'lift', id: m.id, n: up ? LIFT.n : m.loon, ms: up ? LIFT.secs * 1000 : 0 }); } return undefined;
  },
  gone(a, m) { return m.toyEnd ? { end: m.toyEnd } : {}; },
  /** Whoever a toy takes with it warms you up less than one you hit yourself. */
  heat(a, p, m) { return m.toyEnd ? 0.35 : undefined; },
  bow(a) { store(a).l.clear(); },
};
