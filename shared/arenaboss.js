// The big ones of a zombie night. Rules only, the pictures are in src/arenaboss.js.
// In the full run nothing is timed: he is on his guard, and what you do decides. An opening is worth three times as much, and there are four ways to one: hit the glowing spot, step aside so that he runs into something hard,
// hit something back in the last moment, or have him where a ride is running. Whoever just holds the trigger gets there slowly and is hurt all the way. Each boss wave is harder than the one before.
// In a short night: every act lasts at least ACT seconds and the whole show `long` (see BOSS_SECS): whoever is ahead of it hits softer and softer. Between two acts he is dizzy, and everything counts double.
import { ACT, BOSS_WAVES, KINDS } from './arena.js';
import { danger } from './arenarun.js';
import { blocked, clear, LAND, R, RAIL, RIDES, ROUND } from './fair.js';

export const GIANT = 24, BOX = 25, BLIND = 26, BARE = 27;
/** rest: how long somebody is dizzy between two acts, warn: how long everything he does shows itself before, r: how wide it is, keep, nose: distances to you, wait: how long he waits for his pictures, over: seconds of the last part. */
export const BIG = { rest: 3, warn: 1.35, r: 2.5, dmg: 20, keep: 6, nose: 7.2, over: 9.5, feel: [0, 3.2, 2.4, 0], open: 4.2, take: 6.5, lean: 3, sniff: 1.9, crowd: 9, wait: 40 };
/** A place for him, seen from p, straight ahead when p looks that way (f, 0 is along z). Returns [x, z, how far from p]. */
export const post = (p, f) => { const u = Math.sin(f), w = Math.cos(f), out = Math.min(u ? (Math.sign(u) * R - p.x) / u : 99, w ? (Math.sign(w) * R - p.z) / w : 99), d = Math.max(22, out + 7 / Math.max(Math.abs(u), Math.abs(w))); return [p.x + u * d, p.z + w * d, d]; };
/** Who it is this time. A page that does not know him gets another one. */
const comes = (a) => !!a.pair && !a.old(4) && Math.round((a.night - 1) / 3) % 2 === 1;

const T_ = (v) => v || -9;
const seen = (a) => a.p.every((p) => p.bot || p.art !== false);
/** guard, open: how much of a hit counts when he stands and when he is down. crash: how long he is down after running into something, back: the same after a counter, late: how early before it lands a counter works, ride: after a ride; each also costs him that share of his strength. before: the same for a page that does not know the one long night. bite: what a blow takes from somebody (never more than NIGHT.most1 of him), per boss wave; rest: how long he waits between two tricks, compared with the first. hp: strength, compared with the table in arena.js. */
export const FULL = { guard: 0.5, open: 1.3, act: 7, crash: [3.6, 0.05], back: [2.6, 0.04], ride: [3.6, 0.06], late: 0.5, lost: 5, room: 5.2, bite: [22, 38, 60, 220], before: [22, 24, 30, 58], rest: [1, 1, 0.85, 0.4], hp: [2.0, 1.4, 1.5, 1.6] };
export const full = (a) => !a.short && !a.law && !a.duel && !a.train && !a.old(4);
export const level = (a) => Math.max(0, BOSS_WAVES.findLastIndex((w) => w <= a.wave));
const mated = (a) => a.p.some((p) => p.bot), hurts = (a) => (a.full ? danger(a.wave) : (mated(a) ? 0.6 : 1) * (a.wave < 6 ? 0.7 : 1 + Math.max(0, a.wave - 8) * 0.05)); // what the referee makes of it afterwards
const bite = (a, old) => (full(a) ? (a.full ? FULL.bite : FULL.before)[level(a)] * (1 + Math.max(0, a.wave - 15) * 0.05) / hurts(a) : old);
/** Down he goes, and whatever he was about to do does not happen. */
function knock(a, m, [secs, share], how, p) { if (a.T < (m.knockT || 0) || m.bye || a.T < T_(m.dizzyT)) return; m.knockT = a.T + 1; m.way = m.end = m.dash = m.lob = null; m.wayT = 0; m.skid = null; m.hide = 0; m.hold = 0; gone(a, m); m.next = a.T + secs + 1; m.flat = a.T + secs; m.firm = a.T + secs + 4; m.rep = 0; a.goo = a.goo.filter((g) => g.by !== m.id); a.ev({ k: 'knock', id: m.id, how, x: r2(m.x), z: r2(m.z), ms: secs * 1000, who: p ? p.i : -1 }); a.hit(m, m.max * share / FULL.open * FULL.hp[level(a)], p || m.last || a.p[0], 0); }
/** A punch in the last moment, towards him: it goes back where it came from. wide: how far away from the place it may be. */
function counter(a, p, yaw, wide = 0.5) {
  if (!full(a) || p.state) return false; const T = a.T; for (const g of a.goo) { if (!g.back && !(g.r === 2.3 && !g.slam && !g.ice) || g.at - T > FULL.late || Math.hypot(g.x - p.x, g.z - p.z) > g.r + wide) continue; const m = g.by ? a.mon.get(g.by) : [...a.mon.values()].find((o) => KINDS[o.kind].boss); if (!m || Math.abs(wrap(Math.atan2(-(m.x - p.x), -(m.z - p.z)) - yaw)) > 1) continue;
    a.goo = a.goo.filter((o) => o !== g && !(o.by === m.id && o.at < T + 0.3)); a.ev({ k: 'back', id: m.id, who: p.i, x: r2(g.x), z: r2(g.z), ms: 350, thrown: g.back === 2 || !g.by ? 1 : 0 }); a.after(350, () => { if (a.mon.has(m.id) && !a.over) knock(a, m, FULL.back, 'back', p); }); return true; } return false;
}
/** The rides count for everybody. */
function fair(a) {
  if (!full(a)) return; const T = a.T; for (const p of a.p) { if (a.bosses_flew?.[p.i] && p.state === 0) for (const m of [...a.mon.values()]) if (KINDS[m.kind].boss && Math.hypot(m.x - LAND[0], m.z - LAND[1]) < 6) knock(a, m, FULL.ride, 'ride', p); (a.bosses_flew ||= [])[p.i] = p.state === 3; }
  for (const m of [...a.mon.values()]) { if (!KINDS[m.kind].boss || m.calm > T) continue; if (T < a.rides[0] && m.rode !== a.rides[0] && !m.hat && Math.hypot(m.x - ROUND[0][0], m.z - ROUND[0][1]) < 6.6) { m.rode = a.rides[0]; knock(a, m, FULL.ride, 'ride', a.whirler); }
    if (T < a.rides[2] && m.rode !== a.rides[2] && m.x > 0.4 && Math.abs(m.z - RAIL) < 1.5 + KINDS[m.kind].r) { const u = 1 - (a.rides[2] - T) / RIDES[2].secs, x = 0.6 + ((u * 4) % 1) * 24 - 2; if (Math.abs(m.x - x) < 2.8) { m.rode = a.rides[2]; knock(a, m, FULL.ride, 'ride', a.driver); } } 
    if (T_(m.flat) > T) a.goo = a.goo.filter((g) => g.by !== m.id);
    if (m.kind !== GIANT && !m.of && !m.way && !m.skid && !m.dash && !(m.wait > 0) && T_(m.flat) < T) for (const p of a.real()) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1; if (d < FULL.room && clear(p.x, p.z, m.x, m.z, a.open)) a.retreat(m, (p.x - m.x) / d, (p.z - m.z) / d, Math.min(0.3, FULL.room - d), 0.5); }
    if (m.kind !== GIANT && !m.of && !(m.wait > 0) && T_(m.flat) < T) { const l = a.real(); if (!l.length || l.some((p) => clear(p.x, p.z, m.x, m.z, a.open))) m.outT = T; else if (T - (m.outT ??= T) > FULL.lost) { const at = a.sight(l[0], 6, 8.5, 1.2); if (at) { m.outT = T; m.way = m.end = m.dash = m.lob = m.skid = null; m.wayT = 0; m.hold = 0; m.x = at[0]; m.z = at[1]; m.wait = 0.8; a.ev({ k: 'blink', id: m.id, x: r2(at[0]), z: r2(at[1]) }); } } } // nobody plays hide and seek behind a stall
    if (m.taught !== true && !a.taught) { const b = a.p.find((p) => p.bot && !p.state), g = b && a.goo.find((o) => (o.back || (o.r === 2.3 && !o.slam && !o.ice)) && o.at - T < 0.25 && Math.hypot(o.x - b.x, o.z - b.z) < 6); if (g && clear(b.x, b.z, m.x, m.z, a.open)) { a.taught = true; const y = Math.atan2(-(m.x - b.x), -(m.z - b.z)); b.yaw = y; if (counter(a, b, y, 5)) a.punch(b, { m: 'hook', s: 1, a: y }, a.now()); } } }
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), free = (a, p, q, d, r) => { const x = p.x + Math.sin(q) * d, z = p.z + Math.cos(q) * d; return !blocked(x, z, r, a.open) && clear(p.x, p.z, x, z, a.open, 0.2) ? [x, z] : null; };
/** Which way p has to look: near `now`, with room in front and nothing tall in between. */
function facing(a, p, now, had) {
  let best = now, bc = 1e9; for (let i = 0; i < 24; i++) { const q = i * Math.PI / 12, out = post(p, q)[2] - 9; let c = Math.abs(wrap(q - now)) * (had ? 1.6 : 1) + out * 0.035 + (Math.cos(q) < -0.3 ? 1.6 : 0); if (!free(a, p, q, BIG.keep, 1.1)) c += 3; if (!free(a, p, q, BIG.nose, 1.1)) c += 0.5; const [cx, cz, cr] = ROUND[0], u = (cx - p.x) * Math.sin(q) + (cz - p.z) * Math.cos(q), off = Math.abs((cx - p.x) * Math.cos(q) - (cz - p.z) * Math.sin(q)); if (u > 0 && off < cr + 1.5) c += had > 1 ? 0.3 : 1.6; if (c < bc) { bc = c; best = q; } }
  return best;
}
/** A free place d metres in front of p, as near as possible to the straight line. */
function spot(a, m, p, d, r, side = 0) { for (const k of [1, 0.85, 1.2, 0.7]) for (let i = 0; i < 13; i++) { const s = free(a, p, m.front_ + side + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.17, d * k, r); if (s) return s; } return a.sight(p, d * 0.7, d, 0.8) || [p.x, p.z + 3]; }
const next = (a, m) => { const l = a.real(); if (!l.length) return null; m.turn = (m.turn || 0) + 1; return l[m.turn % l.length]; };
const r2 = (v) => Math.round(v * 50) / 50;
const go = (a, m, what, secs, more = {}) => { m.do = what; m.doT = a.T; m.till = a.T + secs; a.ev({ k: 'hand', id: m.id, do: what, ms: Math.round(secs * 1000), f: r2(m.front_), to: m.at?.i ?? 0, ...more }); };
const near = (a, m, x, z, sp, dt) => { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz), s = Math.min(1, sp * dt / (d || 1)); m.x += dx * s; m.z += dz * s; return d; };
/** Something comes down at a place in front of p, and shows it long before. */
function strike(a, m, p, what) {
  const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1, u = Math.min(1.5, d * 0.5), x = p.x + dx / d * u, z = p.z + dz / d * u, at = a.T + BIG.warn; m.tx = x; m.tz = z; m.at = p; a.goo.push({ x, z, r: BIG.r, dmg: bite(a, BIG.dmg), at, slam: true, by: m.id, back: 1 }); go(a, m, what, BIG.warn, { x: r2(x), z: r2(z), r: BIG.r }); shake(a, m, p);
}
/** A few small ones, in between. */
const crowd = (a, m, n, x, z) => { for (let i = 0; i < n && a.mon.size < 9; i++) { const q = i * 6.283 / n + 0.5; a.spawn(1, x === undefined ? null : [x + Math.sin(q) * 4.7, z + Math.cos(q) * 4.7]); } };

function giant(a, m, dt) {
  const T = a.T; if (m.bye) { if (T > m.bye) { m.bye = 0; m.gone = true; a.hit(m, 1e9, m.last || a.p[0], 0); } return true; }
  if (a.left < m.left0) { m.left0 = a.left; a.pace = Math.max(a.pace || 0, T + (full(a) ? BIG.crowd * 0.5 : BIG.crowd)); } if (m.left0 === undefined) { m.left0 = a.left = Math.min(a.left, full(a) ? 10 : 3); a.theme = { id: 'big', kinds: full(a) ? [1, 0, 2, 5] : [1, 0] }; }
  if (!m.n) { m.n = 1; m.apart = true; m.at = a.giant?.p || next(a, m); m.front_ = a.giant?.f ?? facing(a, m.at || a.p[0], 0, 0); go(a, m, 'feel', BIG.feel[1]); }
  if (T_(m.ice) > T) { m.till += dt; m.doT += dt; return true; }
  const n = m.hp > m.max * 2 / 3 ? 1 : m.hp > m.max / 3 ? 2 : 3; if (n > m.n) { m.n = n; m.actT = T + BIG.rest; m.flat = 0; m.dizzyT = m.firm = T + BIG.rest; m.goT = 0; go(a, m, 'dizzy', BIG.rest, { n }); return true; }
  if (T_(m.flat) > T) { m.till = 0; m.do = 'sit'; return true; }
  const p = m.at && !m.at.state ? m.at : (m.at = next(a, m)); if (!p) return true; const over = T >= m.till;
  if (m.n < 3) {
    if (m.do === 'feel') { if (T > (m.lookT || 0)) { m.lookT = T + 0.35; m.to = spot(a, m, p, BIG.keep, 1.1, 0.14 + 0.2 * Math.sin(T * 1.3)); } near(a, m, ...m.to, 3.6, dt); if (over && Math.hypot(p.x - m.x, p.z - m.z) < 8.5) strike(a, m, p, m.n === 2 && m.took++ % 2 ? 'clap' : 'pat'); return true; }
    if (m.do === 'pat' || m.do === 'clap') { near(a, m, m.tx, m.tz, 3.2, dt); if (over) { if (full(a) && again(a, m, m.n + 1) && Math.hypot(p.x - m.x, p.z - m.z) < 8.5) strike(a, m, p, m.n === 2 && m.rep === 2 ? 'clap' : 'pat'); else { m.rep = 0; go(a, m, 'lie', 0.8); } } return true; }
    if (m.do === 'lie') { if (over) go(a, m, 'open', BIG.open); return true; }
    if (m.do === 'open') { if (T - m.doT < 1.4) { const s = spot(a, m, p, BIG.keep, 1.1, 0.08); near(a, m, ...s, 3.4, dt); } if (over) { m.at = next(a, m) || p; m.front_ = facing(a, m.at, m.front_, m.n); go(a, m, 'feel', BIG.feel[m.n] * (full(a) ? 0.7 : 1)); } return true; }
    if (m.do === 'dizzy') { if (over) { m.took = 0; const [x, z, r] = ROUND[0], d = Math.hypot(p.x - x, p.z - z) || 1; m.tx = x + (p.x - x) / d * (r + 1.2); m.tz = z + (p.z - z) / d * (r + 1.2); if (blocked(m.tx, m.tz, 0.8, a.open)) { m.tx = m.x; m.tz = m.z; } go(a, m, 'take', BIG.take); } return true; }
    if (m.do === 'take') { const u = T - m.doT; if (u < 1.6) near(a, m, m.tx, m.tz, 9, dt); else { const s = spot(a, m, p, BIG.keep, 1.1); near(a, m, ...s, 2.4, dt); } if (u > 1.5) m.hat = true; if (u > 2.6 && !m.imps) { m.imps = true; crowd(a, m, full(a) ? 5 : 3, ...ROUND[0]); } if (over) go(a, m, 'feel', 1.6); return true; }
  } else {
    const s = m.do === 'sneeze' ? null : spot(a, m, p, BIG.nose, 1.6, m.do === 'rest' ? 0.12 * Math.sin(T) : 0); if (m.do === 'dizzy') { if (over) { m.front_ = facing(a, p, m.front_, 3); go(a, m, 'lean', BIG.lean); } return true; }
    if (s) near(a, m, ...s, m.do === 'lean' ? 7 : 2, dt); if (!over) return true;
    if (m.do === 'sniff') { go(a, m, 'sneeze', 1.1, { x: r2(m.tx), z: r2(m.tz) }); return true; }
    if (m.do === 'lean' || m.do === 'rest') { m.at = next(a, m) || p; const q = m.at, at = T + BIG.sniff; m.tx = q.x; m.tz = q.z; a.goo.push({ x: q.x, z: q.z, r: BIG.r, dmg: bite(a, BIG.dmg), at, slam: true, by: m.id }); const more = []; if (full(a)) for (let i = 0, b = a.rand() * 6.283; i < 3; i++) { const x = q.x + Math.sin(b + i * 2.094) * 5, z = q.z + Math.cos(b + i * 2.094) * 5; more.push([x, z, BIG.sniff + 0.45 + i * 0.35]); } if (more.length) places(a, m, more, 2.2, 'drops'); go(a, m, 'sniff', BIG.sniff, { x: r2(q.x), z: r2(q.z), r: BIG.r }); return true; }
    go(a, m, 'rest', full(a) ? 2.6 : 4);
  }
  if (over && !['feel', 'open', 'lie', 'pat', 'clap', 'take', 'rest', 'sniff', 'sneeze', 'lean', 'dizzy'].includes(m.do)) go(a, m, m.n < 3 ? 'feel' : 'rest', 2);
  return true;
}
/**
 * The four who have always come, in three acts. What is new shows itself `warn` seconds before, with a ring where it comes down; everything else they do as ever.
 * 'act' {id, n}: another act begins, he is dizzy for BIG.rest seconds. 'trick' {id, do, l: [x, z, ms, ...] the places and when, r}.
 */
const OLD = [4, 6, 7], places = (a, m, l, r, what, dmg = 22, back = 0) => { for (const [x, z, t] of l) a.goo.push({ x, z, r, dmg: bite(a, dmg), at: a.T + t, slam: true, by: m.id, back }); a.ev({ k: 'trick', id: m.id, do: what, r, l: l.flatMap(([x, z, t]) => [r2(x), r2(z), Math.round(t * 1000)]) }); };
/** More places, a moment after the blow, on one side of p. */
const shake = (a, m, p) => { if (!full(a)) return; const n = [0, 1, 3, 4][level(a)], b = a.rand() * 6.283, l = []; for (let i = 0; i < n; i++) l.push([p.x + Math.sin(b + i * 1.7) * 3, p.z + Math.cos(b + i * 1.7) * 3, BIG.warn + 0.4 + i * 0.25]); if (n) places(a, m, l, 1.8, 'lamps'); };
/** A straight way through p, or as far as there is room. */
const through = (a, m, p, far) => { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1; let q = d + far; const at = (v) => [m.x + dx / d * v, m.z + dz / d * v]; while (q > 0.5 && (blocked(...at(q), 0.8, a.open) || !clear(m.x, m.z, ...at(q), a.open, 0.3))) q -= 0.4; m.wall = q < d + far - 0.7; return at(Math.max(0, q)); };
/** Again, straight away? How often in a row depends on how late it is. */
const again = (a, m, n) => { m.rep = (m.rep || 0) + 1; if (full(a) && m.rep < n) return true; m.rep = 0; return false; };
const travel = (m, x, z, secs, up = 0, r = 0.5) => { m.way = { x0: m.x, z0: m.z, x, z, t: 0, secs, wait: up, r }; };
const TRICK = {
  /** To the last place where p was heard. */
  rush(a, m, p) { const [x, z] = through(a, m, p, full(a) ? 6 : 4), d = Math.hypot(x - m.x, z - m.z), n = Math.max(2, Math.ceil(d / 2.4)), secs = d / 11; places(a, m, Array.from({ length: n }, (_, i) => { const u = (i + 1) / n; return [m.x + (x - m.x) * u, m.z + (z - m.z) * u, BIG.warn + secs * u]; }), 1.9, 'rush'); travel(m, x, z, secs, BIG.warn); return () => { if (full(a)) { if (m.wall) { knock(a, m, FULL.crash, 'crash', p); return 5; } if (again(a, m, [1, 2, 2, 3][level(a)])) return 0.15; m.flat = a.T + 0.9; return 4.5; } m.flat = a.T + 1.8; return 5; }; },
  /** Several, one after the other. */
  hop(a, m, p) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1, k = Math.max(0, d - (full(a) ? 4.2 : 2.9)) / d, x = m.x + (p.x - m.x) * k, z = m.z + (p.z - m.z) * k; { const u = full(a) ? Math.min(1.6, d) / d : 0; places(a, m, [[x + (p.x - m.x) * u, z + (p.z - m.z) * u, BIG.warn]], 3.2, 'hop', 16, 1); } if (!((m.hops || 0) % 3)) shake(a, m, p); travel(m, x, z, 0.75, BIG.warn - 0.75); m.hops = (m.hops || 0) + 1; return () => { if (m.hops % (full(a) && level(a) > 1 ? 4 : 3)) return 0.35; if (full(a)) m.flat = a.T + 1.4; return 4; }; },
  /** To and fro in front of p, with places on the way. */
  panic(a, m, p) { const l = []; for (let i = 0; i < 4 + (full(a) ? level(a) : 0); i++) { const q = a.rand() * 6.283, d = i ? 1.6 + a.rand() * 2 : 0; l.push([p.x + Math.sin(q) * d, p.z + Math.cos(q) * d, BIG.warn + i * 0.45]); } places(a, m, l, 1.7, 'panic', 18, 2); const b = Math.atan2(m.x - p.x, m.z - p.z) + (m.side = -(m.side || 1)) * 0.45, s = free(a, p, b, 6.5, 1) || [m.x, m.z]; travel(m, ...s, 1.7); return () => 1.2; },
  /** The same way, twice. */
  roll(a, m, p) { const [x, z] = through(a, m, p, full(a) ? 6 : 5), d = Math.hypot(x - m.x, z - m.z), n = Math.max(2, Math.ceil(d / 2.4)), secs = d / 9; places(a, m, Array.from({ length: n }, (_, i) => { const u = (i + 1) / n; return [m.x + (x - m.x) * u, m.z + (z - m.z) * u, BIG.warn + secs * u]; }), 1.9, 'roll'); travel(m, x, z, secs, BIG.warn); m.rolls = (m.rolls || 0) + 1; return () => { if (full(a)) { if (m.wall) { knock(a, m, FULL.crash, 'crash', p); return 4; } if (again(a, m, level(a) > 1 ? 3 : 2)) return 0.15; m.flat = a.T + 1; return 3.5; } if (m.rolls % 2) return 0.5; m.flat = a.T + 2.2; return 4; }; },
  /** One place, from above. */
  whip(a, m, p) { const d = Math.hypot(p.x - m.x, p.z - m.z) || 1, k = Math.min(7, d) / d; places(a, m, [[m.x + (p.x - m.x) * k, m.z + (p.z - m.z) * k, BIG.warn]], 2.1, 'whip', 22, 1); shake(a, m, p); const s = d < 5.5 && free(a, p, Math.atan2(m.x - p.x, m.z - p.z), 6.3, 1); if (s) travel(m, ...s, 0.6); else travel(m, m.x, m.z, 0.6); m.way.stay = BIG.warn - 0.2; return () => { if (again(a, m, level(a) > 1 ? 2 : 1)) return 0.1; m.flat = a.T + 1.6; return 3.5; }; },
  /** Three places, and one of them is the right one. */
  shell(a, m, p) {
    gone(a, m); const b = Math.atan2(m.x - p.x, m.z - p.z), l = [6.3, 5.6, 7.4].flatMap((d) => [0, 0.4, -0.4, 0.8, -0.8, 1.4, -1.4].map((w) => [-0.44, 0, 0.44].map((q) => free(a, p, b + w + q, d, 1.05)).filter(Boolean))).find((o) => o.length > 2) || []; if (l.length < 3) return TRICK.whip(a, m, p); const mix = l.map((_, i) => i); for (let i = 2; i > 0; i--) { const j = Math.floor(a.rand() * (i + 1)); [mix[i], mix[j]] = [mix[j], mix[i]]; }
    m.x = l[1][0]; m.z = l[1][1]; const all = [m, ...[0, 2].map((i) => { const q = a.spawn(BOX, l[i], undefined, { of: m.id, wait: 0, exact: Math.max(1, m.max * 0.012) }); q.apart = true; return q; })]; a.ev({ k: 'trick', id: m.id, do: 'shell', r: 0, l: [] }); all.forEach((o, i) => { const [x, z] = l[mix[i]]; travel(o, x, z, 1.8, 0.7); }); m.way.stay = 4.2; m.hide = a.T + 2.5; return () => { const found = m.found; m.hide = m.found = 0; gone(a, m); if (full(a)) { a.ev({ k: 'trick', id: m.id, do: 'boo', r: 0, l: [] }); if (found) { knock(a, m, FULL.crash, 'found', found); return 4; } m.next2 = 'whip'; return 0.3; } a.ev({ k: 'trick', id: m.id, do: 'boo', r: 0, l: [] }); m.flat = a.T + 1.2; return 3; };
  },
};
/**
 * A way with one bend. All of it is shown before he starts, both parts; the bend is a good place to be out of.
 */
function skid(a, m, p) {
  const l = [], leg = (x, z, ux, uz, len, t0) => { let q = len; const at = (v) => [x + ux * v, z + uz * v]; while (q > 0.4 && (blocked(...at(q), 0.8, a.open) || !clear(x, z, ...at(q), a.open, 0.3))) q -= 0.3; q = Math.max(0, q); const n = Math.max(1, Math.ceil(q / 2.2)), secs = q / 9.5; for (let i = 1; i <= n; i++) l.push([...at(q * i / n), t0 + secs * i / n]); return { x: at(q)[0], z: at(q)[1], secs, hit: q < len - 0.6 }; };
  const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, A = leg(m.x, m.z, ux, uz, d + 5, BIG.warn), side = (x, z) => blocked(A.x + x * 1.4, A.z + z * 1.4, 0.8, a.open); // the new direction after the bend
  let vx = side(Math.sign(ux), 0) ? -ux : ux, vz = side(0, Math.sign(uz)) ? -uz : uz; if (!A.hit || (vx === ux && vz === uz)) { const w = Math.atan2(p.x - A.x, p.z - A.z); vx = Math.sin(w); vz = Math.cos(w); } const B = leg(A.x, A.z, vx, vz, 8, BIG.warn + A.secs + 0.15);
  places(a, m, l, 1.8, 'skid'); m.skid = [{ x0: m.x, z0: m.z, x: A.x, z: A.z, t: 0, wait: BIG.warn, secs: Math.max(0.05, A.secs) }, { x0: A.x, z0: A.z, x: B.x, z: B.z, t: 0, wait: 0.15, secs: Math.max(0.05, B.secs) }]; m.hard = B.hit; m.hold = 0; m.seen = p;
}
const SHOW = { 4: [0, 0, 'rush', 'hop'], 6: [0, 0, 'panic', 'roll'], 7: [0, 0, 'whip', 'shell'] };
const gone = (a, m) => { for (const o of [...a.mon.values()]) if (o.kind === BOX && o.of === m.id) { a.mon.delete(o.id); a.ev({ k: 'die', id: o.id, who: -1, head: 0, pay: 0 }); } };
const along = (a, w, o, dt) => { w.t += dt; const u = Math.max(0, Math.min(1, (w.t - w.wait) / w.secs)); o.x = w.x0 + (w.x - w.x0) * u; o.z = w.z0 + (w.z - w.z0) * u; return w.t >= w.wait + w.secs + (w.stay || 0); };
function trio(a, m, dt) {
  const T = a.T; if (m.kind === BOX) { if (m.way && along(a, m.way, m, dt)) m.way = null; return true; } if (!m.long || a.old(4)) return undefined;
  if (KINDS[m.kind].frost) { m.was ??= m.n; if (m.n !== m.was && m.hp > m.max * (m.n === 2 ? 0.34 : 0)) { m.was = m.n; m.actT = m.flat = m.dizzyT = T + BIG.rest; m.firm = T + BIG.rest + 4; m.hold = 0; m.whirl = T + BIG.rest + 2; m.skid = null; m.next = T + BIG.rest + 2; return true; } if (!full(a) || m.n > 2) return undefined; if (m.skid) { if (along(a, m.skid[0], m, dt)) { m.skid.shift(); if (!m.skid.length) { m.skid = null; m.next = T + 8 * FULL.rest[level(a)]; m.cool = 1; if (m.hard) knock(a, m, FULL.crash, 'crash', m.seen); else m.flat = T + 1.6; } } return true; } if (T < (m.next ??= T + 4) || m.hold > 0) return undefined; const p = a.real().find((q) => clear(m.x, m.z, q.x, q.z, a.open, 0.3) && Math.hypot(q.x - m.x, q.z - m.z) < 13); if (!p) return undefined; skid(a, m, p); return true; }
  if (!OLD.includes(m.kind)) return undefined; m.n ||= 1; const n = m.hp > m.max * 2 / 3 ? 1 : m.hp > m.max / 3 ? 2 : 3;
  if (n > m.n) { m.n = n; m.actT = m.flat = m.dizzyT = T + BIG.rest; m.firm = T + BIG.rest + 3; m.hold = 0; m.lob = m.dash = m.way = m.end = null; m.mad = true; m.slam = Infinity; m.rep = m.hops = 0; m.next = T + BIG.rest + 0.5; if (n === 2) a.ev({ k: 'mad', id: m.id }); if (m.kind === 4 && n === 3) { m.size = 0.62; m.sp *= 1.5; } a.ev({ k: 'act', id: m.id, n, ...(m.size ? { size: m.size } : {}) }); return true; }
  if (m.way) { if (along(a, m.way, m, dt)) { m.way = null; const w = m.end?.() ?? 4; if (a.T >= T_(m.knockT) - 0.9) m.next = T + (full(a) && w > 1 ? w * FULL.rest[level(a)] : w); m.cool = 0.8; } return true; }
  if (m.n < (full(a) && level(a) > 1 ? 1 : 2) || T < (m.next ??= T + 3) || m.hold > 0 || m.dash) return undefined; const l = a.real().filter((p) => clear(m.x, m.z, p.x, p.z, a.open, 0.3)).sort((p, q) => Math.hypot(p.x - m.x, p.z - m.z) - Math.hypot(q.x - m.x, q.z - m.z)), p = l[0]; if (!p || Math.hypot(p.x - m.x, p.z - m.z) > 13) return undefined; const L = SHOW[m.kind], q = m.next2 || (full(a) && m.n === 3 && (m.odd = !m.odd) && level(a) > 0 && !m.rep && !(m.hops % (level(a) > 1 ? 4 : 3)) ? L[2] : L[Math.max(2, m.n)]); m.next2 = 0; m.trick = m.rep || (m.trick === 'hop' && m.hops % (level(a) > 1 ? 4 : 3)) ? m.trick : q; m.end = TRICK[m.trick](a, m, p); return true;
}
/** The last part: nothing can happen to anybody. */
function finale(a, m, p) {
  m.last = p; m.bye = a.T + BIG.over; a.left = 0; a.goo.length = 0; for (const o of [...a.mon.values()]) if (o !== m) { a.mon.delete(o.id); a.ev({ k: 'die', id: o.id, who: -1, head: 0, pay: 0 }); } for (const q of a.p) { q.safe = Math.max(q.safe || 0, a.T + BIG.over + 1); if (q.state === 1) a.stand(q); } go(a, m, 'bye', BIG.over);
}

export const hooks = {
  /** Before anybody hears what this night brings. */
  dealt(a) { if (comes(a)) a.pair[1] = GIANT; else if (full(a) && !a.pair) a.bosses[3] = GIANT; return {}; },
  place(a, p, k, how) { if (how !== 'boss' || k !== GIANT || !p) return undefined; const f = facing(a, p, p.yaw + Math.PI, 0); a.giant = { p, f }; a.ev({ k: 'hand', id: a.id + 1, do: 'come', f: r2(f), to: p.i, ms: 3000 }); return spot(a, { front_: f }, p, BIG.keep, 1.1, 0.14); },
  move(a, m, dt) { return m.kind === GIANT ? giant(a, m, dt) : undefined; },
  act(a, m, dt) { return trio(a, m, dt); },
  /** A page says with its first step whether it can draw him yet, and later when it can. Until every page can, he does not come; if it takes too long, another one comes instead. Nobody is hit by, or can hit, somebody they cannot see. */
  says(a, p, e) { p.art = e.art === 0 ? false : undefined; },
  art(a, p, on) { p.art = on; },
  step(a) { fair(a); if (a.boss !== GIANT) return void (a.artT = 0); if (seen(a)) return; a.artT ||= a.T; if (a.T > a.artT + BIG.wait) a.boss = OLD[2]; else a.pace = Math.max(a.pace || 0, a.T + 0.3); },
  reach(a, p, e) { return counter(a, p, e.a) ? {} : undefined; },
  hurt(a, m, dmg, p) {
    if (m.kind === GIANT && (m.bye || p.art === false)) return false; if (a.how === 1 && p.busyT === a.T && !p.bot) counter(a, p, p.yaw); if (full(a) && (m.kind === BOX || m.hide)) { const b = m.kind === BOX ? a.mon.get(m.of) : m; if (p.bot || !b || a.T < b.hide) return false; if (m === b && m.way) { m.found = p; m.way.t = 99; return false; } }
    return KINDS[m.kind].frost && a.T < T_(m.dizzyT) ? dmg * 2 : undefined;
  },
  fell(a, m, p) { if (m.kind === BOX && full(a) && p && !p.bot) { const b = a.mon.get(m.of); if (b) places(a, b, [[p.x, p.z, BIG.warn]], 2.3, 'wrong', 22); } if (KINDS[m.kind].boss) gone(a, m); },
  /** How much of a hit counts. The same rule for everybody with three acts. */
  pace(a, m, dmg, p) {
    if (full(a) && KINDS[m.kind].boss) {
      if (m.gone) return m.hp; const T = a.T, n = m.n || 1, us = p.bot && a.p.some((q) => !q.bot), act = T - (m.actT ?? m.t0) < FULL.act, open = T_(m.flat) > T || T_(m.dizzyT) > T; if (us) dmg *= 0.35; dmg *= (open ? FULL.open : FULL.guard) / FULL.hp[level(a)] / (KINDS[m.kind].frost ? 0.6 : 1);
      const low = Math.max((KINDS[m.kind].frost ? [0, act ? 0.67 : 0, act ? 0.34 : 0, 0] : [0, 0.66, 0.33, 0])[n], act ? 0.02 : 0, us ? 0.03 : 0), d = Math.max(0, Math.min(dmg, m.max * (open ? 0.12 : 0.05), m.hp - m.max * low)); if (m.kind === GIANT && m.hp - d <= m.max * 0.004) { finale(a, m, p); return Math.max(0, m.hp - m.max * 0.01); } return d;
    }
    if (!(m.n > 0) || !(m.kind === GIANT || OLD.includes(m.kind))) return undefined; if (m.gone) return m.hp; const T = a.T, t = T - m.t0, act = T - (m.actT ?? m.t0) < Math.min(ACT, m.long / 4), us = p.bot && a.p.some((q) => !q.bot), ahead = 1 - t / m.long - m.hp / m.max; if (us) dmg *= 1 - 0.65 * a.good(a.p[1 - p.i]); if (t > m.long) dmg *= 1 + (t - m.long) / m.long * (a.short ? 10 : 3); if (ahead > 0) dmg *= Math.max(T_(m.flat) > T ? 0.2 : 0.06, 1 - ahead * 8); if (T < T_(m.dizzyT)) dmg *= 2;
    const low = Math.max([0, 0.66, 0.33, 0][m.n] + (act ? 0.012 : 0), us && t < 90 ? 0.04 : 0), d = Math.max(0, Math.min(dmg, m.max * 0.12, m.hp - m.max * low)); if (m.kind === GIANT && m.hp - d <= m.max * 0.004) { finale(a, m, p); return Math.max(0, m.hp - m.max * 0.01); } return d;
  },
};
