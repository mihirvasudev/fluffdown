// Another evening with a rule of its own. Rules only, the pictures are in src/arenalaw2.js.
import { GUNS, blocked, clear } from './fair.js';
import { clock, over } from './arenarun.js';

/** Numbers of this evening. least, k, most, big: sizes (see bulk), row, lost, other, leap, next, show, rest, slow, tired, plan: seconds, few, blow: counts. */
export const SWELL = { least: 0.5, k: 0.74, most: 4.6, big: 1.3, row: 2, next: 1.7, show: 3.5, rest: [0.22, 0.55], slow: 2.4, few: 3, blow: 0.7, tired: [140, 170], plan: [22, 28, 32, 36], lost: 1.3, other: 4, leap: 2.2, fly: 0.7, stamp: 3.6 };
const SH = 0, IMP = 1, GHOST = 3, CLOWN = 5, T_ = (v) => v || -9, r2 = (v) => Math.round(v * 50) / 50;
/** The groups in order: kinds and how many. If two people play, two more each time. */
export const GROUPS = [[SH, SH, IMP, SH, SH, IMP, SH, SH], [IMP, SH, CLOWN, SH, IMP, GHOST, SH, CLOWN, SH, IMP, SH, IMP], [SH, GHOST, IMP, SH, GHOST, SH, CLOWN, SH, IMP, SH, GHOST, IMP, SH, SH], [SH, GHOST, IMP, SH, CLOWN, SH, GHOST, SH, IMP, SH, CLOWN, SH, IMP, SH, CLOWN, SH, IMP, SH]];
/** Evens out the heights of the kinds. */
const FIT = { 1: 1.3, 5: 0.9 }, STOUT = { 1: 0.8 };
export const fit = (kind) => FIT[kind] || 1;
/** The size for n of `of`. */
export const bulk = (n, of) => Math.min(SWELL.most, SWELL.least * (of / Math.max(1, n)) ** SWELL.k);
/** The strength for a size, in hits of the first blaster. */
export const tough = (s, kind = 0) => (s < 0.8 ? 1.6 : s < SWELL.big ? 1.6 + (s - 0.8) * 9 : 3 + 5 * s * s) * (STOUT[kind] || 1);
/** The distance for a size, in metres. */
export const room = (s) => 3.5 + 1.1 * s;

/** The state of the evening: which group, who is in it, which size. */
const sw = (a) => a.sw ||= { act: 0, t0: a.T, duo: a.p.some((q) => q.bot) ? 1 : 0.62, group: [], of: 1, runs: [], at: 0, s: SWELL.least };
const alive = (a) => sw(a).group.filter((m) => a.mon.get(m.id) === m), tired = (a) => { const u = (a.T - sw(a).t0 - SWELL.row) / (SWELL.plan[Math.max(0, sw(a).act - 1)] * sw(a).duo); return (clock(a) > SWELL.tired[1] ? 4 : clock(a) > SWELL.tired[0] ? 2 : 1) * 2 ** Math.min(6, Math.max(0, u - 0.5) * 3); };
/** Works out the sizes again. */
function swell(a, l, quiet) {
  const s = bulk(l.length, sw(a).of), T = a.T, P0 = GUNS[0].dmg, big = s >= SWELL.big; sw(a).s = s;
  for (const m of l) { const u = m.hp / m.max; m.bulk = s; m.size = s * fit(m.kind); m.max = P0 * tough(s, m.kind) * sw(a).duo; m.hp = m.max * (big ? 1 : u); m.sp = m.sp0 / Math.max(0.8, s) ** 0.6; if (big) { m.firm = Infinity; m.flat = m.reel = m.air = 0; m.hold = 0; m.lob = null; m.stampT = Math.max(m.stampT || 0, T + 2.2); } if (!quiet) m.calm = Math.max(m.calm || 0, T + SWELL.rest[s > 1.5 ? 1 : 0]); }
  if (!quiet) a.ev({ k: 'swell', s: Math.round(s * 100) / 100, l: l.map((m) => m.id) });
}
/** Places in rows in front of you. n of `of`: which place. Null: something is in the way there. */
function spot(a, p, n, of) {
  const per = of < 9 ? of : Math.ceil(of / (of > 12 ? 3 : 2)), r = Math.floor(n / per), k = Math.min(per, of - r * per), d = 5.6 + r * 1.15, s = ((n % per) - (k - 1) / 2) * Math.min(0.72, 4.2 / per), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), x = p.x + fx * d - fz * s, z = p.z + fz * d + fx * s;
  return blocked(x, z, 0.4, a.open) || !clear(p.x, p.z, x, z, a.open, 0.2) ? null : [x, z];
}
function group(a, p, T) {
  const S = sw(a), A = GROUPS[S.act++], l = a.p.some((q) => q.bot) ? A : [...A, SH, IMP], first = S.act === 1, of = S.of = l.length; S.group = []; S.t0 = T; a.ev({ k: 'act', n: S.act });
  l.forEach((kind, i) => { const at = spot(a, p, i, of) || a.sight(p, 4.6, 6 + (i % 4), 0.5, (i / of - 0.5) * 0.7) || a.hole(), m = a.spawn(kind, at, undefined, { size: SWELL.least * fit(kind), exact: GUNS[0].dmg * tough(SWELL.least, kind) * sw(a).duo, wait: first ? SWELL.row : 1.1, safe: first ? 1.2 : 0.6, hold: first ? SWELL.row : 0.8, ...(S.out ? { out: S.out } : {}) }); m.own = true; m.sp0 = m.sp; S.group.push(m); }); swell(a, S.group, true);
  if (S.act === 2) for (const q of a.p) if (!q.bot) { const g = [7, 9, 3]; S.give = true; a.drop(...a.handy(q), 20 + g[Math.floor(a.rand() * g.length)]); S.give = false; }
}
/** 1: right in the middle of what somebody sees, 0: at his side. */
const inView = (p, x, z) => (-(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw)) / (Math.hypot(x - p.x, z - p.z) || 0.01);
const far = (p, m) => Math.hypot(m.x - p.x, m.z - p.z);
/** Out of view for a while, or too near: a new place in view, never nearer than the distance for that size. */
function leaps(a, T) {
  const l = sw(a).group; for (const m of l) {
    if (!(m.bulk >= SWELL.big) || !a.mon.has(m.id) || m.wait > 0) continue; const seen = (m.seen ||= [T, T]); let lost = null;
    for (const p of a.real()) { if (inView(p, m.x, m.z) > 0.93 && far(p, m) < room(m.bulk) + 5 && far(p, m) > room(m.bulk) * 0.6 && clear(p.x, p.z, m.x, m.z, a.open, 0.2)) seen[p.i] = T; else if (T - seen[p.i] > (l.some((o) => o !== m && o.seen && T - o.seen[p.i] < 0.5) ? SWELL.other : SWELL.lost) && (!lost || seen[p.i] < seen[lost.i])) lost = p; }
    if (!lost || T < (m.leapT || 0) || T_(m.ice) > T) continue; const r = room(m.bulk), out = clear(lost.x, lost.z, m.x, m.z, a.open, 0.2) ? 0 : T - seen[lost.i], near = out > 3 ? r * 0.62 : r - 0.1, wide = out > 2.4 ? -2 : 0.8 /* in a corner anywhere will do, and the view turns there */, both = a.real().find((q) => q !== lost); let h = null; for (const s of both ? [0, 0.2, -0.2] : [0]) { const q = a.sight(lost, r, r + 2.5, 0.8, s); if (!q || Math.hypot(q[0] - lost.x, q[1] - lost.z) < near || inView(lost, q[0], q[1]) < wide) continue; h ||= q; if (both && clear(both.x, both.z, q[0], q[1], a.open)) { h = q; break; } }
    if (!h) { m.leapT = T + 0.6; continue; } m.leapT = T + SWELL.leap; seen[lost.i] = T; m.x = h[0]; m.z = h[1]; m.tr.length = 0; m.stampT = T + 2; m.hold = 0; m.wait = SWELL.fly; m.calm = Math.max(m.calm || 0, T + SWELL.fly); a.ev({ k: 'leap', id: m.id, x: r2(h[0]), z: r2(h[1]) });
  }
}

export const hooks = {
  waves(a, T) {
    if (a.next === Infinity) return true; const S = sw(a), p = a.real()[0]; a.left = 0; if (!a.full) for (const q of a.p) { if (!q.state) q.lies = T; else if (T - (q.lies ?? T) > 5) a.stand(q); } /* after a while it counts without a hit, too */ if (T < a.next || !p) return true; if (!a.full) a.wave = 5; const l = alive(a);
    if (l.length !== S.group.length) { const gone = S.group.find((m) => !l.includes(m)); S.group = l; if (l.length) swell(a, l); else { S.at = T + (S.act >= GROUPS.length ? SWELL.show : SWELL.next); S.out = [gone.x, gone.z]; } }
    if (S.group.length) { leaps(a, T); return true; } if (T < S.at) return true; if (S.act >= GROUPS.length) return a.full ? over(a, 0) : (a.bow(), true); else group(a, p, T); return true;
  },
  still() { return true; },
  drop(a) { return sw(a).give ? undefined : true; },
  /** Limits how fast strength goes down, and leaves out standing still. */
  hurt(a, m, dmg, p) {
    const T = a.T, k = tired(a); if (!(m.bulk >= SWELL.big)) return dmg * k; const long = SWELL.slow * m.bulk / Math.min(k, 2.5), u = Math.min(0.12 * Math.min(k, 8), (T - (m.hitT ?? T - 0.2)) / long); m.snow = m.snowed = 0; m.hitT = T; return Math.min(dmg * k, u * m.max) / (p.wild > T ? 2 : 1);
  },
  gone(a, m) { const S = sw(a), n = alive(a).length; return S.group.includes(m) && !n ? { fin: S.act >= GROUPS.length ? 2 : 1 } : {}; },
  /** One hit counts for a limited number at once. */
  fell(a) { const S = sw(a), T = a.T; S.runs = S.runs.filter((t) => T - t < SWELL.blow); S.runs.push(T); if (S.runs.length >= SWELL.few) for (const o of S.group) o.calm = Math.max(o.calm || 0, S.runs[0] + SWELL.blow); },
  stand(a, m) { return m.bulk >= SWELL.big ? room(m.bulk) : undefined; },
  shove(a, m) { return m.bulk >= SWELL.big ? true : undefined; },
  /** No throwing above this size. */
  move(a, m) { if (m.bulk >= SWELL.big) m.air = 0; return undefined; },
  /** An attack of its own: a warning first. */
  act(a, m, dt) {
    if (!(m.bulk >= SWELL.big)) return undefined; const T = a.T; m.cool = 9; if (m.lift > 0) { m.lift -= dt; m.hold = Math.max(0.05, m.lift); if (m.lift > 0) return true; m.lift = m.hold = 0; m.stampT = T + SWELL.stamp; a.ev({ k: 'thud', id: m.id, x: r2(m.x), z: r2(m.z) }); for (const p of a.up()) if (Math.hypot(p.x - m.x, p.z - m.z) < room(m.bulk) + 1.4 && clear(m.x, m.z, p.x, p.z, a.open)) a.wound(p, 16, m); return true; }
    const p = a.real()[0]; if (T > (m.stampT ||= T + 2.2) && p && Math.hypot(p.x - m.x, p.z - m.z) < room(m.bulk) + 1.2) { m.lift = 0.9; m.hold = 0.9; return true; } return undefined;
  },
  /** The robot friend has a rule of his own here. */
  ouch(a, p, dmg) { return p.bot ? Math.max(0, Math.min(dmg, p.hp - 30)) : dmg * (a.full ? 0.9 : 0.22); },
  /** The robot friend holds back at the start of a group, and less later on. */
  lucky(a) { return clock(a) > SWELL.tired[0] ? 1 : a.T < sw(a).t0 + 4 ? 0 : 0.3; },
  /** He also holds back with everything but the blaster. */
  mate(a, p) { if (sw(a).act >= GROUPS.length && !alive(a).length) return true; p.mana = Math.min(p.mana, 50); if (a.T < sw(a).t0 + 4) p.box = a.T + 0.5; return undefined; },
  heat() { return 0.4; },
  /** The friend stands beside you, and out of the middle of your picture. */
  beside(a, p, o) {
    const f = p.sideL ||= { s: 1 }, m = sw(a).s >= SWELL.big && sw(a).group[0]; let least = null; for (const s of [0.56, 0.9]) for (const k of [f.s, -f.s]) for (const d of [3.6, 3]) { const x = o.x - Math.sin(o.yaw + s * k) * d, z = o.z - Math.cos(o.yaw + s * k) * d; if (blocked(x, z, 0.42, a.open) || !clear(o.x, o.z, x, z, a.open)) continue; if (m && !clear(x, z, m.x, m.z, a.open)) { least ||= [x, z]; continue; } f.s = k; return [x, z]; } return least || undefined; // best with a free view
  },
};
