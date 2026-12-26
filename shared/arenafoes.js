// What the everyday monsters want, each in a way of its own, and what helps against it. Rules only, the pictures are in src/arenafoes.js and src/arenawalk.js.
//   sneak: comes from the side and from behind, fast, and stands still while you look at him      -> look round
//   ring:  keeps his distance until you load, look away or lose a heart, then he runs             -> load early, or far away
//   leap:  crouches, and lands where you stood                                                    -> step aside, he is dizzy then
//   guard: his hands are in front of him, only head, feet, fists, splashes and the other player get through -> aim, punch, or wait until he has struck
//   ghosts throw from far away and go back when you come                                          -> keep moving, or catch them against a wall
import { CATCHER, KINDS, POTION, POTIONS, PUSHER, SNEEZER, THIEF } from './arena.js';
import { clear, slide } from './fair.js';
import { NIGHT } from './arenarun.js';
import { fresh, lesson, may, taught } from './arenafeel.js';
/** When they come. first: seconds into a wave, again: until the next of them in it, most: so many in one wave (short evening, long evening), in a party wave one is enough; mate: so much of a robot friend's shots counts, or you would never see what they do. */
export const WHEN = { first: 2, again: 6, most: [2, 3], mate: 0.4 };
/** From which wave on somebody may have a will of his own, one new thing at a time, and how many of his kind do. */
export const WILL = { leap: [2, 0.6], sneak: [3, 0.45], ring: [4, 0.5], guard: [5, 1], ghost: [4, 1], sides: 3 };
/** seen: so far beside the middle of your picture (radians) he believes you see him, fast: times his speed, stare: seconds he can bear it, bite: from here on he is like all the others. */
export const SNEAK = { seen: 0.5, fast: 1.7, stare: 5, bite: 2.2 };
/** in, out: metres to you, side: metres a second round you, bored: seconds until he runs anyway, away: radians beside your picture, run: metres a second, rush: seconds, together: seconds before the next one runs without a reason. */
export const RING = { in: 5, out: 6.4, side: 1.1, bored: [7, 13], away: 1.25, run: 4.3, rush: 2.6, together: 1.6, most: 5 };
/** near, far: metres, crouch and fly: seconds, r: how close is a hit, down: seconds he is dizzy when he missed, again: seconds, most: so many at once. */
/** In the long night: ahead: from this wave on they land where you are going, if you just keep walking, at most `lead` metres further on. packs: so many may be in the air at once, [from this wave on, how many], quick: seconds until the same one leaps again. rush: so many run together, too. */
export const HUNT = { ahead: 6, lead: 2.6, packs: [[1, 1], [5, 2], [7, 4], [12, 6]], quick: 2.4, rush: [[1, 1], [6, 3], [9, 4], [12, 6]] };
const step = (l, w) => l.findLast(([n]) => w >= n)?.[1] ?? 1;
export const LEAP = { near: 3, far: 7, crouch: 0.65, fly: 0.55, r: 1.15, dmg: 15, down: 1.3, again: 4.5, most: 2 };
/** left: so much of a shot at his hands counts, side: radians from which somebody else shoots past them, open: seconds after he has struck, punch: after a fist. */
export const GUARD = { left: 0.2, side: 1.1, open: 1.6, punch: 3 };
/** back: closer than this he floats away, side: metres a second round you. */
/** In the long night: seen: so many seconds in your picture before anybody may strike you, half: radians beside its middle, far: metres. round, run: so far away and so fast he goes round you until then. most: so many may strike at once, [from this wave on, how many]. */
/** From here on they strike in the long night: where they stand (NIGHT.stand, further away with big heads), and an arm. */
const near = (a) => NIGHT.stand + 0.6 + (a.on(1) ? NIGHT.wide : 0);
export const STRIKE = { seen: 0.5, half: 0.37, far: 16, round: 2.4, run: 4, most: [[1, 1], [3, 2], [5, 3], [9, 5], [12, 10]] };
export const GHOST = { back: 6, away: 2.3, side: 1.2, far: 11 };
/** One who hides behind somebody. seek: how far he looks, near: he stops pushing so far from you, push: metres a second on top, shy: seconds he stands there when nobody is in front of him any more. */
export const PUSH = { seek: 11, near: 1.6, push: 1.7, fast: 4.6, shy: 1.9 };
/** One who catches every shot at his chest and throws them back in one go. most: so many, wait: seconds after the last one, warn: seconds until it lands where you are, r: metres, dmg: for the first and for each more, open: seconds with empty hands, bored: seconds without a shot until he shows you that they are empty, in and out: metres to you. */
export const CATCH = { most: 6, wait: 0.9, warn: 1, r: 1.5, dmg: [9, 3], open: 2.8, bored: 5, in: 5, out: 7.5 };
/** One with a cold. far, near: metres to you when it begins, ah: seconds of warning, turn: seconds from a hit on the nose, or a fist, to the sneeze, wide and long: what it blows away, stop: nobody is blown nearer to you than this, dmg: for you, unless you duck. */
export const SNEEZE = { far: 11, near: 3, ah: 2, turn: 0.45, wide: 0.75, long: 7.5, blow: 3.4, stop: 2.6, down: 2.4, again: 7, dmg: 18 };
/** One who runs across with a present. lies: only what has been on the ground so long, stay: seconds until he is gone, side and far: where he runs to in your picture. */
export const LOOT = { lies: 4, stay: 10, side: 0.42, far: 7.5, reach: 0.9 };
/** Somebody ties his shoe. again: seconds until the next one, near and far: metres from you, tie: how long, over: so close behind him you fall over him, down: how long. */
export const SHOE = { first: 7, again: 20, near: 4.2, far: 8.5, back: 3.2, tie: 1.8, over: 1.0, slide: 1.3, down: 1.3, huh: 1.2 };
/** Two with a ladder. wave: from this one on, long: metres, whirl: seconds of half a turn, down: how long those lie there whom it meets, drop: so near you they put it down. */
export const LADDER = { wave: 2, long: 3, whirl: 0.9, down: 1.4, wide: 0.75, drop: 3.4 };

const T_ = (v) => v || -9, r2 = (v) => Math.round(v * 50) / 50, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const off = (a, m) => [m.air, m.flat, m.reel, m.snowed, m.ice, m.dizzy, m.calm].some((v) => T_(v) > a.T), plain = (m) => !(m.mini || m.pile || m.box || m.apart || m.still || m.lad || m.of || (m.size || 1) > 1.3), small = (m) => plain(m) && [0, 1, 5].includes(m.kind);
/** The player who is nearest to m and on his feet. */
const who = (a, m) => { let b = null, d = 1e9; for (const p of a.p) { const q = far(p, m) + (p.bot ? 3 : 0); if (!p.state && q < d) { d = q; b = p; } } return b; };
/** What this part remembers of a night. */
const mind = (a) => (a.foes ||= { bag: null, lad: null });
const say = (a, w, m, o) => a.ev({ k: 'foe', w, id: m.id, ...o });
/** One step to a place. The distance before it, or -1 if something is in the way. */
const go = (a, m, x, z, v, dt) => { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d < 0.05) return d; const l = Math.min(d, v * dt), ox = m.x, oz = m.z; slide(m, dx / d * l, dz / d * l, 0.36, a.open); m.st = a.T; return Math.hypot(m.x - ox, m.z - oz) < l * 0.25 ? -1 : d; };
const down = (a, m, secs, w) => { m.flat = a.T + secs; m.firm = m.flat + 1.5; m.hold = 0; m.lob = m.dash = null; m.cool = Math.max(m.cool, 0.8); say(a, w, m); };
/** Nobody whom it does not concern: bosses, boxes, those in the air. */
const heavy = (a, q) => KINDS[q.kind].boss || KINDS[q.kind].part || q.box || T_(q.calm) > a.T || T_(q.air) > a.T;

const act = {
  pusher(a, m, dt) {
    const T = a.T, p = who(a, m); if (m.blush > T) return true; if (!p) return undefined; let q = m.mate && a.mon.get(m.mate); if (m.mate && !q) { m.mate = 0; if (m.pushed) { m.pushed = false; m.blush = T + PUSH.shy; say(a, 'oops', m); return true; } }
    if (!q) { let b = PUSH.seek; for (const o of a.mon.values()) if (o !== m && plain(o) && [0, 1, 2, 5].includes(o.kind) && !a.mon.has(o.behind) && !(o.wait > 0) && !(o.tie > T) && far(o, p) > PUSH.near + 0.6 && far(o, m) < b) { b = far(o, m); q = o; } if (!q) return undefined; m.mate = q.id; q.behind = m.id; }
    const d = far(q, p) || 1, ux = (p.x - q.x) / d, uz = (p.z - q.z) / d, gap = KINDS[q.kind].r * (q.size || 1) + 0.5, e = go(a, m, q.x - ux * gap, q.z - uz * gap, m.pushed ? 4.5 : PUSH.fast, dt); m.hold = 0;
    if (e < 0 && (m.stuck = (m.stuck || 0) + dt) > 2) { m.stuck = 0; m.mate = q.behind = 0; m.pushed = false; return undefined; }
    if (e >= 0 && e < 0.35 && !m.pushed && !off(a, q)) { m.pushed = true; say(a, 'push', m, { on: q.id }); } if (m.pushed && d > PUSH.near && !off(a, q) && !(q.hold > 0) && !(q.tie > T)) slide(q, ux * PUSH.push * dt, uz * PUSH.push * dt, 0.36, a.open); return true;
  },
  catcher(a, m, dt) {
    const T = a.T, p = who(a, m); if (!p) return undefined; const d = far(p, m), see = clear(m.x, m.z, p.x, p.z, a.open); m.hold = 0; m.lastT ??= T; if (T < (m.free || 0)) return true;
    if (m.n && (m.n >= CATCH.most || T > m.lastT + CATCH.wait)) { const q = a.p[m.of_] && !a.p[m.of_].state ? a.p[m.of_] : p; if (clear(m.x, m.z, q.x, q.z, a.open)) { const at = T + CATCH.warn; a.goo.push({ x: q.x, z: q.z, r: CATCH.r, dmg: CATCH.dmg[0] + CATCH.dmg[1] * m.n, at }); say(a, 'throw', m, { n: m.n, x: r2(q.x), z: r2(q.z), r: CATCH.r, ms: CATCH.warn * 1000 }); } m.n = 0; loose(a, m, CATCH.open); return true; }
    if (see && T > m.lastT + CATCH.bored) { m.lastT = T; loose(a, m, CATCH.open); return true; } if (see) return round(a, m, p, d, CATCH.in, CATCH.out, 1.3, dt); return undefined;
  },
  sneezer(a, m) {
    const T = a.T, p = who(a, m), n = m.ah; if (n) { if (T < n.at) return true; m.ah = null; m.sn = T + SNEEZE.again; choo(a, m, n); return true; }
    if (!p || m.hold > 0 || T < (m.sn ??= T + 0.2)) return undefined; const d = far(p, m); if (d > SNEEZE.far || d < SNEEZE.near || !clear(m.x, m.z, p.x, p.z, a.open)) return undefined; m.ah = { at: T + SNEEZE.ah, y: Math.atan2(p.x - m.x, p.z - m.z), by: p }; say(a, 'ah', m, { ms: SNEEZE.ah * 1000 }); return true;
  },
  thief(a, m, dt) {
    const T = a.T, p = who(a, m); if (T > m.end) { a.mon.delete(m.id); say(a, 'left', m); return true; } if (!p) return true;
    const d = m.loot === undefined && a.drops.get(m.want); if (d) { if (far(d, m) < LOOT.reach) { a.drops.delete(m.want); a.ev({ k: 'got', id: m.want, who: -1 }); m.loot = d.type; m.end = T + LOOT.stay * 0.8; say(a, 'grab', m, { y: d.type }); } else if (go(a, m, d.x, d.z, m.sp * 1.1, dt) < 0) { m.want = 0; m.end = Math.min(m.end, T + 3); } return true; }
    const w = p.yaw + m.side * LOOT.side, e = go(a, m, p.x - Math.sin(w) * LOOT.far, p.z - Math.cos(w) * LOOT.far, m.sp, dt); if (e < 0.4) m.side = -m.side; return true;
  },
};
/** Goes round p, never nearer than lo and never further than hi. */
function round(a, m, p, d, lo, hi, v, dt) { const ux = (p.x - m.x) / d, uz = (p.z - m.z) / d, k = d < lo ? -1.4 : d > hi ? 1 : 0, s = m.way_ ||= a.rand() < 0.5 ? 1 : -1; if (k > 0) return undefined; if (go(a, m, m.x + ux * k * 3 - uz * s * 2, m.z + uz * k * 3 + ux * s * 2, v, dt) < 0) m.way_ = -s; m.cool = Math.max(m.cool, 0.2); return true; }
/** His hands are down for a while: now everything counts. */
function loose(a, m, secs) { if (T_(m.free) < a.T) say(a, 'open', m, { ms: secs * 1000 }); m.free = Math.max(m.free || 0, a.T + secs); }
const sees = (p, m, w) => Math.abs(turn(Math.atan2(-(m.x - p.x), -(m.z - p.z)) - p.yaw)) < w;
/** Where p will be when somebody who leaps now comes down. */
function ahead(a, p) { const v = p.go_; if (!a.full || a.wave < HUNT.ahead || !v) return [p.x, p.z]; const t = LEAP.crouch + LEAP.fly * 0.6, q = { x: p.x, z: p.z }, l = Math.hypot(v[2], v[3]) * t, k = l > HUNT.lead ? HUNT.lead / l : 1; slide(q, v[2] * t * k, v[3] * t * k, 0.36, a.open); return [q.x, q.z]; }
const wills = {
  sneak(a, m, dt, p, d, see) {
    if (d < (a.full ? near(a) : SNEAK.bite)) return undefined; if (see && sees(p, m, SNEAK.seen)) { if ((m.stare = (m.stare || 0) + dt) > SNEAK.stare) { m.will = ''; say(a, 'will', m, { v: '' }); return undefined; } if (!m.frozen) { m.frozen = true; say(a, 'froze', m); } m.st = a.T; return true; }
    m.frozen = false; m.cool = Math.max(m.cool, 0.1); if (see) { const v = m.sp * SNEAK.fast * dt; slide(m, (p.x - m.x) / d * v, (p.z - m.z) / d * v, 0.36, a.open); m.st = a.T; return true; } return undefined;
  },
  ring(a, m, dt, p, d, see) {
    const T = a.T, F = mind(a); if (T < (m.rush || 0)) { if (d < (a.full ? near(a) : 1.7)) { m.rush = 0; m.ringT = T + 3; return undefined; } return see && go(a, m, p.x, p.z, RING.run, dt) >= 0 ? true : undefined; }
    if (!see || d > RING.out || T < (m.ringT || 0)) return undefined; m.bored ??= T + RING.bored[0] + a.rand() * (RING.bored[1] - RING.bored[0]);
    const empty = p.loaded > a.now() + 250, away = !sees(p, m, RING.away), hurt = T - p.hurtAt < 0.4; if (empty || hurt || ((away || T > m.bored) && T > (F.rushT || 0))) { F.rushT = T + RING.together; m.bored = undefined; m.rush = T + RING.rush; say(a, 'rush', m, { v: empty ? 1 : 0 }); if (a.full) { let n = step(HUNT.rush, a.wave) - 1; for (const o of a.mon.values()) if (n > 0 && o !== m && o.will === 'ring' && !(T < (o.rush || 0)) && !off(a, o) && far(p, o) < RING.out + 1) { o.rush = T + 0.35 * n + RING.rush; o.bored = undefined; n--; say(a, 'rush', o, { v: 2 }); } } return true; } return round(a, m, p, d, RING.in, RING.out, RING.side, dt);
  },
  leap(a, m, dt, p, d, see) {
    const T = a.T, F = mind(a), L = m.jump_; if (L) { if (T < L.t0) return true; const u = Math.min(1, (T - L.t0) / LEAP.fly); m.x = L.x + (L.X - L.x) * u; m.z = L.z + (L.Z - L.z) * u; m.st = T; if (u < 1) return true; m.jump_ = null; m.apart = false; m.leapT = T + (a.full ? HUNT.quick : LEAP.again); let got = false; for (const q of a.p) if (!q.state && Math.hypot(q.x - m.x, q.z - m.z) < LEAP.r) { got = true; a.wound(q, LEAP.dmg, m); } if (!got) { m.dizzy = T + LEAP.down; } m.cool = 1.2; say(a, 'landed', m, { v: got ? 1 : 0 }); return true; }
    if (!see || (a.full && (!known(m, p) || busy(a, m, p))) || d < LEAP.near || d > LEAP.far || T < (m.leapT ??= T + a.rand() * 0.7) || T < (F.leapT || 0) || a.p.some((q) => q.state === 1)) return undefined; let n = 0; for (const o of a.mon.values()) if (o.jump_) n++; if (n >= (a.full ? step(HUNT.packs, a.wave) : a.wave < 5 ? 1 : LEAP.most)) return undefined; const [X, Z] = ahead(a, p);
    F.leapT = T + 0.5; m.jump_ = { t0: T + LEAP.crouch, x: m.x, z: m.z, X, Z }; m.apart = true; m.hold = 0; say(a, 'leap', m, { x: r2(X), z: r2(Z), r: LEAP.r, ms: LEAP.crouch * 1000, v: LEAP.fly * 1000 }); return true;
  },
  guard(a, m) { if (m.hold > 0) m.hit_ = true; else if (m.hit_) { m.hit_ = false; loose(a, m, GUARD.open); } return undefined; },
  ghost(a, m, dt, p, d, see) { if (!see || m.hold > 0 || d > GHOST.far) return undefined; if (d < GHOST.back && m.cool > 0.4) { a.retreat(m, (p.x - m.x) / d, (p.z - m.z) / d, GHOST.away * dt, 0.36); m.st = a.T; return true; } if (m.cool > 0.4) return round(a, m, p, d, GHOST.back, GHOST.far, GHOST.side, dt); return undefined; },
};
/** Whoever has climbed out gets a will of his own, and everybody is told. */
function will(a, m) {
  const w = a.wave, can = (n) => w >= WILL[n][0] && may(a, n, m) && (fresh(a, n) || a.rand() < WILL[n][1]), p = who(a, m); m.will = ''; if (m.mini || m.pile || m.box || m.lad || m.of || KINDS[m.kind].boss || KINDS[m.kind].part || m.kind > 5 || (a.plan[w] === 'boss' && w < 8)) return;
  if (m.kind === 1) m.will = can('leap') ? 'leap' : can('sneak') ? 'sneak' : ''; else if (m.kind === 0) m.will = p && !sees(p, m, 0.7) && w >= WILL.sneak[0] && may(a, 'sneak', m) ? 'sneak' : can('ring') ? 'ring' : can('sneak') ? 'sneak' : ''; else if (m.kind === 5) m.will = can('sneak') ? 'sneak' : ''; else if (m.kind === 2) m.will = can('guard') ? 'guard' : ''; else if (m.kind === 3) m.will = can('ghost') ? 'ghost' : '';
  if (m.will === 'ring') { let n = 0; for (const o of a.mon.values()) if (o.will === 'ring') n++; if (n > RING.most) m.will = may(a, 'sneak', m) ? 'sneak' : ''; } if (m.will) { taught(a, m.will, m); m.own = true; if (m.will !== 'ghost') say(a, 'will', m, { v: m.will }); }
}
/** Whether as many as may strike p at the same time are doing it already. */
function busy(a, m, p) { if (lesson(a, m)) return true; let n = 0; for (const o of a.mon.values()) if (o !== m && (((o.hold > 0 || o.dash) && o.at === p) || o.jump_)) n++; return n >= step(STRIKE.most, a.wave); }
/** Whether p has had him in the picture for long enough to know about him. */
const known = (m, p) => p.bot || (m.look?.[p.i] || 0) >= STRIKE.seen;
/** Everybody who is in somebody's picture now. */
function looks(a, dt, list) { for (const p of a.p) { const v = p.go_ ||= [p.x, p.z, 0, 0], k = Math.min(1, dt * 4), x = (p.x - v[0]) / dt, z = (p.z - v[1]) / dt; if (Math.hypot(x, z) < 9) { v[2] += (x - v[2]) * k; v[3] += (z - v[3]) * k; } else v[2] = v[3] = 0; v[0] = p.x; v[1] = p.z; } for (const p of a.p) if (!p.bot && !p.state) for (const m of list) if (!(m.wait > 0) && (m.look?.[p.i] || 0) < STRIKE.seen && far(p, m) < STRIKE.far && sees(p, m, STRIKE.half) && clear(p.x, p.z, m.x, m.z, a.open)) (m.look ||= [0, 0])[p.i] += dt; }
/** He is near and you do not know it: he goes round you, into your picture. */
function show(a, m, dt, p, d) { const t = turn(p.yaw - Math.atan2(-(m.x - p.x), -(m.z - p.z))), s = m.show ||= Math.sign(t) || 1, y = Math.atan2(-(m.x - p.x), -(m.z - p.z)) + s * 0.6, r = Math.max(d, STRIKE.round + (a.on(1) ? NIGHT.wide : 0)); m.hold = 0; m.lob = null; m.st = a.T; if (go(a, m, p.x - Math.sin(y) * r, p.z - Math.cos(y) * r, STRIKE.run, dt) < 0) m.show = -s; return true; }
const ACT = (kind) => (kind === PUSHER ? act.pusher : kind === CATCHER ? act.catcher : kind === SNEEZER ? act.sneezer : kind === THIEF ? act.thief : null);
/** Everybody in front of him flies, whoever's side they are on. Turned round by a hit, it is worth something, too. */
function choo(a, m, n) {
  const T = a.T, ux = Math.sin(n.y), uz = Math.cos(n.y); say(a, 'choo', m, { y: r2(n.y) });
  for (const q of [...a.mon.values()]) { if (q === m || heavy(a, q)) continue; const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz); if (d > SNEEZE.long || Math.abs(turn(Math.atan2(dx, dz) - n.y)) > SNEEZE.wide + 0.5 / (d + 0.1) || !clear(m.x, m.z, q.x, q.z, a.open)) continue;
    const room = Math.min(...a.p.map((p) => (p.state ? 99 : far(p, q) - SNEEZE.stop))); a.shoveOff(q, ux, uz, n.turned ? SNEEZE.blow : Math.max(0, Math.min(SNEEZE.blow, room))); q.by = n.by; if (!n.turned || !a.launch(q, 0.8)) down(a, q, 1.5, 'swept'); }
  for (const p of a.p) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 0.01; if (!p.state && d < SNEEZE.long && Math.abs(turn(Math.atan2(dx, dz) - n.y)) < SNEEZE.wide && clear(m.x, m.z, p.x, p.z, a.open)) a.wound(p, SNEEZE.dmg, m); }
  slide(m, -ux * 1.2, -uz * 1.2, 0.36, a.open); m.flat = T + SNEEZE.down; m.firm = m.flat + 1; m.cool = 1;
}
const other = (a, L, m) => a.mon.get(L.a === m.id ? L.b : L.a);
/** One of the two with the ladder is hit: he turns round to see who that was. */
function whirl(a, m) { const L = m.lad, o = other(a, L, m); if (!o || L.t || a.T < (L.next || 0)) return; L.t = a.T; L.c = m.id; L.y = Math.atan2(o.x - m.x, o.z - m.z); L.s = a.rand() < 0.5 ? 1 : -1; L.hit = new Set(); say(a, 'whirl', m, { on: o.id, ms: LADDER.whirl * 1000 }); }
function carry(a, F) {
  const T = a.T, L = F.lad, m = a.mon.get(L.a), o = a.mon.get(L.b), end = () => { for (const q of [m, o]) if (q) { q.lad = null; q.apart = false; } F.lad = null; if (m && o) say(a, 'let', m); }; if (!m || !o) return end(); if (m.wait > 0 || o.wait > 0) return undefined;
  if (L.t) {
    const c = L.c === m.id ? m : o, q = c === m ? o : m, u = (T - L.t) / LADDER.whirl, y = L.y + L.s * Math.PI * Math.min(1, u); m.cool = o.cool = 0.5; slide(q, c.x + Math.sin(y) * LADDER.long - q.x, c.z + Math.cos(y) * LADDER.long - q.z, 0.36, a.open);
    for (const n of a.mon.values()) { if (n === m || n === o || L.hit.has(n.id) || heavy(a, n)) continue; const dx = n.x - c.x, dz = n.z - c.z, d = Math.hypot(dx, dz); if (d > LADDER.long + 0.8 || d < 0.4 || Math.abs(turn(Math.atan2(dx, dz) - y)) * d > LADDER.wide + 0.4) continue; L.hit.add(n.id); a.shoveOff(n, dx / d, dz / d, 1); down(a, n, LADDER.down, 'swept'); }
    if (u >= 1) { L.t = 0; L.next = T + 0.8; } return undefined;
  }
  if (off(a, m) || off(a, o)) return undefined; const p = who(a, m); if (far(m, o) > LADDER.long * 1.7 || T > L.end || (p && Math.min(far(p, m), far(p, o)) < LADDER.drop)) return end(); return undefined;
}
/** Side by side towards you, always so far apart. */
function pace(a, m, dt) { const L = m.lad, o = other(a, L, m); if (L.t || !o || off(a, o)) return true; const p = who(a, m); if (!p) return undefined; const mx = (m.x + o.x) / 2, mz = (m.z + o.z) / 2, d = Math.hypot(p.x - mx, p.z - mz) || 1, ux = (p.x - mx) / d, uz = (p.z - mz) / d, h = (L.a === m.id ? 1 : -1) * LADDER.long / 2; m.cool = 0.5; go(a, m, mx + ux * 0.8 - uz * h, mz + uz * 0.8 + ux * h, Math.min(m.sp, o.sp) * 1.15, dt); return true; }
/** Somebody kneels down in front of the others. */
function shoe(a, F, list) {
  const T = a.T, m = F.tie && a.mon.get(F.tie); if (m) {
    if (off(a, m)) { m.tie = 0; F.tie = 0; return; } if (T > m.tie) { F.tie = 0; if (F.fell) { m.wait = SHOE.huh; say(a, 'huh', m); } return; } const p = who(a, m); if (!p || T < F.tieT + 0.25) return;
    for (const q of list) if (q !== m && a.mon.has(q.id) && small(q) && !off(a, q) && !(q.wait > 0) && far(q, m) < SHOE.over && far(q, p) > far(m, p) - 0.2) { const d = far(q, p) || 1; slide(q, (p.x - q.x) / d * SHOE.slide, (p.z - q.z) / d * SHOE.slide, 0.3, a.open); F.fell++; down(a, q, SHOE.down, 'trip'); } return;
  }
  F.tie = 0; if (T < F.shoe) return;
  for (const o of list) { if (!a.mon.has(o.id) || !small(o) || off(a, o) || o.wait > 0 || o.hold > 0 || a.mon.has(o.behind)) continue; const p = who(a, o); if (!p) return; const d = far(o, p); if (d < SHOE.near || d > SHOE.far || !clear(o.x, o.z, p.x, p.z, a.open)) continue; if (!list.some((q) => q !== o && a.mon.has(q.id) && small(q) && !off(a, q) && far(q, o) < SHOE.back && far(q, p) > d + 0.5)) continue; F.shoe = T + SHOE.again; F.tie = o.id; F.tieT = T; F.fell = 0; o.tie = T + SHOE.tie; say(a, 'tie', o, { ms: SHOE.tie * 1000 }); return; }
}
/** The next of the four. He counts as one of the wave, so it does not get longer. */
function send(a, F) {
  const T = a.T, l = a.real(), p = l[Math.floor(a.rand() * l.length)]; if (!p) return; const at = (lo, hi, side) => a.sight(p, lo, hi, 0.7, side) || undefined; a.left--; const kind = F.bag.shift(); F.bag.push(kind); F.n--; F.at = T + WHEN.again; if (kind !== THIEF) { a.spawn(kind, at(7.5, 11, (a.rand() - 0.5) * 0.5)); return; }
  let want = 0; for (const [id, d] of a.drops) if (d.till - T < 22 - LOOT.lies && far(d, p) > 2) want = id; const loot = want ? undefined : a.rand() < 0.5 ? 1 + Math.floor(a.rand() * 3) : POTION + Math.floor(a.rand() * POTIONS.length), s = a.rand() < 0.5 ? 1 : -1, m = a.spawn(THIEF, at(6.5, 9, s * 0.35), undefined, want ? {} : { more: { loot } }); Object.assign(m, { loot, want, side: -s, end: T + LOOT.stay + 1 });
}
function ladder(a, F) {
  F.two = false; const p = a.real()[0], s = p && a.sight(p, 8, 11, 0.8); if (!s) return; const d = far(p, { x: s[0], z: s[1] }) || 1, ux = (p.x - s[0]) / d, uz = (p.z - s[1]) / d;
  for (const k of [1, -1]) { const x = s[0] - uz * k * LADDER.long, z = s[1] + ux * k * LADDER.long; if (!clear(s[0], s[1], x, z, a.open, 0.6) || !clear(p.x, p.z, x, z, a.open)) continue; a.left -= 2; const m = a.spawn(0, s), o = a.spawn(0, [x, z]); F.lad = m.lad = o.lad = { a: k > 0 ? o.id : m.id, b: k > 0 ? m.id : o.id, end: a.T + 25 }; m.apart = o.apart = true; say(a, 'ladder', m, { on: o.id }); return; }
}

export const hooks = {
  begin(a, w) {
    const F = mind(a); Object.assign(F, { at: a.T + WHEN.first, n: 0, shoe: a.T + SHOE.first, tie: 0, two: false }); if (a.plan[w] === 'boss') { F.shoe = Infinity; return; } /* that evening belongs to somebody else */ if (w < 2 || a.law || a.old(4)) return;
    if (!F.bag) { F.bag = [PUSHER, CATCHER, SNEEZER, THIEF]; for (let i = 3; i; i--) { const j = Math.floor(a.rand() * (i + 1)); [F.bag[i], F.bag[j]] = [F.bag[j], F.bag[i]]; } } F.n = a.theme ? 1 : WHEN.most[a.short ? 0 : 1]; F.two = !a.theme && w >= LADDER.wave && w % 2 === (a.short ? 1 : 0);
  },
  walk(a, dt, list) { if (a.full && !a.law) looks(a, dt, list); const F = a.foes; if (!F || a.law || a.old(4)) return; if (F.lad) carry(a, F); if (a.on(0)) return; shoe(a, F, list); if (a.left > 0 && F.n > 0 && a.T > F.at && a.mon.size < 14) send(a, F); else if (F.two && a.left > 2 && a.T > F.at - 2 && a.mon.size < 12) ladder(a, F); },
  turn(a, m, p) { if (!a.full || a.old(4)) return undefined; return known(m, p) && !busy(a, m, p); },
  act(a, m, dt) { if (a.law || a.old(4)) return undefined; if (m.tie > a.T) return true; if (a.on(0) && m.kind !== THIEF) return undefined; if (m.lad) return pace(a, m, dt); if (m.kind > 5) return ACT(m.kind)?.(a, m, dt); if (m.will === undefined) will(a, m); if (a.full && !KINDS[m.kind].boss && !KINDS[m.kind].part) { const p = who(a, m), d = p && far(p, m); if (p && !known(m, p) && d < (KINDS[m.kind].spit ? 10 : near(a)) && clear(m.x, m.z, p.x, p.z, a.open)) return show(a, m, dt, p, d); } if (!m.will || (m.behind && a.mon.get(m.behind)?.pushed)) return undefined; const p = who(a, m); if (!p) return undefined; const d = far(p, m) || 0.01; return wills[m.will](a, m, dt, p, d, clear(m.x, m.z, p.x, p.z, a.open, 0.35)); },
  hurt(a, m, dmg, p, part) {
    const T = a.T, bare = off(a, m) || T < (m.free || 0) || T < m.t0 + 0.35 || a.insta > T, w = who(a, m), front = a.how === 0 && !part && (p === w || !w || Math.abs(turn(Math.atan2(p.x - m.x, p.z - m.z) - Math.atan2(w.x - m.x, w.z - m.z))) < GUARD.side);
    if (T - T_(m.got) < 1.2) return undefined; /* the glove has him, that is somebody else's rule */
    if (m.jump_ && a.how === 1) { m.jump_ = null; m.apart = false; m.leapT = T + LEAP.again; } if (a.how === 1 && (m.will === 'guard' || m.kind === CATCHER)) { if (m.n) { m.n = 0; const g = p.guns[p.cur]; if (!p.bot) { g.mag = g.gold = a.gun(p).mag; p.loaded = 0; } say(a, 'give', m, { who: p.i }); } loose(a, m, GUARD.punch); }
    if (m.kind === CATCHER && front && !bare) { m.lastT = T; m.of_ = p.i; if ((m.n = (m.n || 0) + 1) <= CATCH.most) say(a, 'caught', m, { n: m.n }); return false; }
    if (m.will === 'guard' && front && !bare) { if (T > (m.tockT || 0)) { m.tockT = T + 0.3; say(a, 'tock', m); } return dmg * GUARD.left; }
    if (m.kind === SNEEZER && m.ah && !m.ah.turned && (part === 1 || a.how)) { Object.assign(m.ah, { turned: true, by: p, y: Math.atan2(m.x - p.x, m.z - p.z), at: T + SNEEZE.turn }); say(a, 'turn', m, { y: r2(m.ah.y) }); }
    if (m.lad) whirl(a, m); const q = a.how === 1 && a.mon.get(m.behind); if (q && q.pushed && far(q, m) < 1.6 && !off(a, q)) down(a, q, 1.4, 'swept'); return p.bot && m.kind >= PUSHER && m.kind <= THIEF ? dmg * WHEN.mate : undefined;
  },
  /** Once you know the first waves: every other pack of three climbs out beside or behind you. There is an arrow to each of them, and they need a second to get out. */
  place(a, p, kind, what) { if (what !== 'one' || !p || a.law || a.old(4) || a.wave < WILL.sides || (a.boss && a.wave < 8)) return undefined; const F = a.foes; if (!F) return undefined; const n = (F.pack = (F.pack ?? -1) + 1), k = Math.floor(n / 3); if (n % 3 === 0) F.side = k % 2 ? (a.rand() < 0.5 ? 1 : -1) * (1.3 + a.rand() * 1.8) : 0; if (!F.side) return undefined; const at = a.sight(p, 7.5, 12, 0.6, F.side), ok = (q) => q && !sees(p, { x: q[0], z: q[1] }, 0.9) && Math.hypot(q[0] - p.x, q[1] - p.z) > 5; if (ok(at)) return at; for (let i = 0; i < 6; i++) { const q = a.hole(); if (ok(q)) return q; } return undefined; },
  fell(a, m) { if (m.kind === THIEF && m.loot !== undefined) a.drop(m.x, m.z, m.loot); },
};
