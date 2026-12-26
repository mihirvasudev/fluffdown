// Rules for hits: reach, timing and what follows. Rules only, the pictures are in src/arenahit.js.
import { KINDS, SEQ_CALM, SEQ_GAP, SPELLS, addMove } from './arena.js';
import { BODY, blocked, clear, slide } from './fair.js';
import { lost } from './arenafriend.js';
/** Numbers for one kind of hit. reach, to: metres, wide: radians to each side, out, fly: ms, all others: seconds, but heavy: a size. */
export const LONG = { reach: 9.5, wide: 0.2, to: 2.1, out: 130, fly: 240, dizzy: 1.5, turn: 1.5, empty: 0.6, short: 3, heavy: 1.6, seen: 0.4, keep: 1.2, tired: 2, down: 1.4 };
/** Numbers for a rare variant. first, again: seconds, near, far, empty: metres, size: at most. */
export const GLASS = { first: 12, again: 35, near: 2.4, far: 15, empty: 5, size: 1.2 };
/** Numbers for the robot friend's part in it. near, far, close, side, gap, room: metres, view: radians in your picture (an upright phone shows 0.37 to each side), splats: a count, all others: seconds. */
export const SHOW = { splats: 2, near: 3.6, close: 2.6, late: 2, far: 9, view: 0.36, again: 8, soon: 2, walk: 3.6, side: 0.25, gap: 0.2, room: 2.6, hold: 0.4, up: 0.6, end: 1.5, hid: 0.35 };
const r2 = (v) => Math.round(v * 50) / 50, T_ = (v) => v || -9, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), yaw = (p, m) => Math.atan2(-(m.x - p.x), -(m.z - p.z)), far = (p, m) => Math.hypot(m.x - p.x, m.z - p.z);
/** Above the size limit? */
export const heavy = (kind, size = 1, mini = false) => !!(KINDS[kind].boss || KINDS[kind].part || kind === 2 || mini || size > LONG.heavy);
/** Could this thrust still belong to a row of moves? Then it stays an ordinary one. s: { seq, moved, fresh }, as the referee keeps them (Arena.style). */
export function free(s, now) {
    const calm = now - (s.moved ?? -1e9); if (calm > SEQ_CALM || !s.fresh || (s.seq.length && calm > SEQ_GAP)) return true;
    return !SPELLS.some((q) => q.seq.length > s.seq.length && q.seq[s.seq.length] === 'jab' && s.seq.every((x, i) => x[0] === q.seq[i]));
}
/** The page keeps the same row of moves for itself. */
export function row(s, m, side, now, hit) {
    const calm = now - (s.moved ?? -1e9); s.moved = now; if (hit) { s.seq.length = 0; s.fresh = false; return; } if (calm > SEQ_CALM) { s.seq.length = 0; s.fresh = true; } if (!s.fresh || (s.seq.length && calm > SEQ_GAP)) { s.fresh = false; return; } addMove(s.seq, m, side, now);
}
/** The first one in line. */
export const meets = (a, p, dir) => a.front(p, dir, LONG.reach, LONG.wide, 9).find((m) => (m.box ? true : m.late && T_(m.calm) > a.T ? false : heavy(m.kind, m.size, m.mini) ? !(T_(m.calm) > a.T) : a.T > (T_(m.calm) === m.t0 ? m.t0 - 1.2 : m.t0) + LONG.seen));
/** A free place in front of p for m, or null: never in a wall. */
export function landing(a, p, m) { const d = far(p, m), r = 0.36 * Math.max(1, m.size || 1); for (let u = LONG.to; u < d; u += 0.2) { const x = p.x + (m.x - p.x) * u / d, z = p.z + (m.z - p.z) * u / d; if (!blocked(x, z, r, a.open) && clear(p.x, p.z, x, z, a.open)) return [x, z]; } return null; }
/** Notes the hit at once; the place changes a moment later. */
function grab(a, p, m) {
    const T = a.T; m.got = T; m.hold = m.wait = m.calm = 0; m.lob = m.dash = null; m.dizzy = Math.max(T_(m.dizzy), T + LONG.dizzy); if (!p.bot) { m.own = true; p.longs = (p.longs || 0) + 1; }
    a.after(LONG.out, () => { if (!a.mon.has(m.id) || T_(m.air) > a.T) return; const at = landing(a, p, m); if (at) { [m.x, m.z] = [m.sx, m.sz] = at; m.st = a.T; } }); a.after(LONG.tired * 1000, () => { if (a.mon.has(m.id) && m.got === T && !(T_(m.air) > a.T)) m.flat = a.T + LONG.down; }); return { far: r2(far(p, m)) };
}
/** Does o see both of them, with nothing between? */
function plain(a, p, o, m, soon) { const see = (q, w) => Math.abs(wrap(yaw(o, q) - o.yaw)) < w && clear(o.x, o.z, q.x, q.z, a.open); if (far(o, p) < SHOW.room || !see(p, 0.36) || !see(m, 0.38)) return false; if (soon) return true; for (const n of a.mon.values()) if (n !== m && [p, m].some((q) => far(o, n) < far(o, q) && Math.abs(wrap(yaw(o, n) - yaw(o, q))) < (0.35 + KINDS[n.kind].r * (n.size || 1)) / Math.max(1, far(o, n)))) return false; return true; }
const boss = (a) => !!a.boss || [...a.mon.values()].some((m) => KINDS[m.kind].boss);

export const hooks = {
  /** Nobody near: looks for the first one in line, further out. */
  reach(a, p, e, k, ids) {
    if (e.m !== 'jab' || !(p.bot || p.v >= 2) || !free(p, a.now())) return undefined; const m = meets(a, p, e.a); if (!m) return undefined; if (m.box) { a.hit(m, 1, p, 0, 0); return { far: r2(far(p, m)), tock: m.id }; } /* this kind keeps its place */ if (heavy(m.kind, m.size, m.mini)) return { far: r2(far(p, m)), tock: m.id };
    if (a.T - T_(m.got) < 0.6) return undefined; /* taken by somebody else already */ ids.push(m.id); return grab(a, p, m);
  },
  /** Whoever is held can only be hurt by the one who holds him, for a while. */
  hurt(a, m, dmg, p) { if (m.shown > a.T) return a.how === 1 && p.bot ? undefined : false; return m.got && a.T - m.got < LONG.keep && !(T_(m.air) > a.T) && !(a.how === 1 && !p.bot) ? false : undefined; },
  /** When the rare variant applies. */
  gone(a, m, p, part, big) {
    const T = a.T; if (a.how || big || !p || p.bot || p.state || T < (p.glassT ?? GLASS.first) || m.mini || (m.size || 1) > GLASS.size || ![0, 1, 3].includes(m.kind) || m.pile || [m.air, m.snowed, m.ice].some((v) => T_(v) > T) || a.old(2) || (a.short && a.wave >= a.last) || boss(a) || a.p.some((q) => q.show?.id)) return undefined;
    const d = far(p, m); if (d < GLASS.near || d > GLASS.far || !clear(p.x, p.z, m.x, m.z, a.open)) return undefined; for (const o of a.mon.values()) if (o !== m && far(p, o) < GLASS.empty) return undefined; p.glassT = T + GLASS.again; return { glass: 1 };
  },
  /** The robot friend's turn, step by step. It only counts if the view was free all the time. */
  mate(a, p, o, foe, dt) {
    const T = a.T, s = p.show ||= { n: 0, t: -99, id: 0 }, m = s.id && a.mon.get(s.id), over = (ok) => { if (ok) s.n++; else s.t = T - SHOW.again + SHOW.soon; s.id = 0; if (m) { m.shown = 0; m.apart = false; } a.ev({ k: 'shown', who: p.i, ok: ok ? 1 : 0 }); };
    if (s.id) {
      if (!m || p.state || o.state) { over(!!s.up && s.hid < SHOW.hid); return undefined; }
      if (!s.got) {
        m.wait = Math.max(m.wait, 0.3); m.shown = T + 0.5; m.st = T; { const w = o.yaw + s.k * SHOW.side, x = o.x - Math.sin(w) * s.r, z = o.z - Math.cos(w) * s.r; if (!blocked(x, z, BODY, a.open) && clear(p.x, p.z, x, z, a.open)) s.to = [x, z]; } /* the place follows your view */
        { const [x, z] = s.to, d = Math.hypot(x - p.x, z - p.z), l = Math.min(d, 6.5 * dt); if (d > 0.3) slide(p, (x - p.x) / d * l, (z - p.z) / d * l, BODY, a.open); } p.yaw = yaw(p, m); const ok = meets(a, p, p.yaw) === m && plain(a, p, o, m); s.at = ok ? s.at + dt : Math.max(0, s.at - dt);
        if (T - s.t > SHOW.walk) { over(false); return undefined; } if (s.at < SHOW.hold) return true; s.got = T; m.shown = T + SHOW.end; a.ev({ k: 'punch', who: p.i, m: 'jab', s: 1, a: r2(p.yaw), ids: [m.id], ups: [], c: 0, ...grab(a, p, m) }); return true;
      }
      const u = T - s.got; if (!plain(a, p, o, m)) s.hid += dt; if (!s.up) p.yaw = yaw(p, m); if (u >= SHOW.up && !s.up) { s.up = true; a.punch(p, { m: 'upper', s: 1, a: p.yaw }, a.now()); } if (u > SHOW.end) over(s.hid < SHOW.hid); return true;
    }
    if (s.n > 1 || a.law || p.state || o.state || a.wave < s.n + 1 || a.wave > 3 || o.best < SHOW.splats || (s.n && o.longs) || T < s.t + SHOW.again || a.old(2) || boss(a) || lost(p, o, a.open) || a.p.some((q) => q.glassT - GLASS.again > T - 2.2)) return undefined;
    for (const m of a.mon.values()) {
      if (m.box || heavy(m.kind, m.size, m.mini) || m.wait > 0 || m.shy > T || T - T_(m.got) < 2 || [m.air, m.snowed, m.ice, m.flat, m.calm].some((v) => T_(v) > T) || far(o, m) > 14 || Math.abs(wrap(yaw(o, m) - o.yaw)) > SHOW.view) continue; const q = Math.sign(wrap(yaw(o, p) - o.yaw)) || 1;
      for (const k of [q, -q]) for (const r of [4.8, 4.2, 5.4]) { const w = o.yaw + k * SHOW.side; if (Math.abs(wrap(yaw(o, m) - w)) < SHOW.gap) continue; const x = o.x - Math.sin(w) * r, z = o.z - Math.cos(w) * r, at = { x, z }, d = far(at, m); if (d < (T - a.waveT > SHOW.late ? SHOW.close : SHOW.near) || d > SHOW.far || blocked(x, z, BODY, a.open) || !clear(p.x, p.z, x, z, a.open) || !clear(x, z, m.x, m.z, a.open) || !plain(a, at, o, m, true) || [...a.mon.values()].some((n) => n !== m && far(at, n) < d && Math.abs(wrap(yaw(at, n) - yaw(at, m))) < 0.15)) continue;
        Object.assign(s, { t: T, id: m.id, to: [x, z], k, r, at: 0, got: 0, up: false, hid: 0 }); m.own = m.apart = true; m.shown = T + 0.5; a.ev({ k: 'show', who: p.i, id: m.id }); return true; }
    }
    return undefined;
  },
};
