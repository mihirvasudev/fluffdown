// The robot friend against the monsters: where he stands, how he moves in front of you, and the queue behind him. Only rules, no pictures; shared/arena.js asks for them.
import { BODY, blocked, clear, slide } from './fair.js';
/**
 * His place. The middle of the picture belongs to the monsters: he is always at one side of it. An upright phone shows 0.37 radians to each side, so at 0.36 he is cut in half at most and his face stays in.
 * d: so many metres of free floor are enough to run about in, near and far: how close and how far away he runs, over: from there on he may cross the middle, mid: this near to it he is in the way, stay: seconds he keeps to his side, room: never nearer than this to your eyes.
 * run: how fast he gets there, dash: and how fast while you cannot see him anyway. wave: up to this one he leads the queue, from the next one on he fights.
 */
export const POST = { d: 4.6, near: 3.4, far: 6.6, over: 6, mid: 0.17, stay: 4, room: 2.9, run: 5.6, dash: 8.5, wave: 4 };
/** Up to which wave he does that in this match: in the long night he fights from the start, and they come for both of you. */
export const leads = (a) => (a.full ? 0 : POST.wave);
/** The queue. first: metres from him to the first one, gap: between two of them, join: how near somebody must come to join in, most: how many fit, bite: seconds until the first one catches up, you: whoever is this near to you goes for you instead, brave: and so does this share of them from the start. fun: for so many seconds of a wave he only runs, help: from then on he sees to it that so many a second are splatted. */
export const QUEUE = { first: 1.3, gap: 0.95, join: 2.4, most: 12, bite: 3.2, you: 2.2, brave: 0.25, fun: 5, help: 0.5 };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v, a, b) => Math.max(a, Math.min(b, v));

/** How far somebody can walk from o in this direction. */
export function depth(o, a, open, max = 6.4) { let d = 0.8; for (; d < max; d += 0.35) if (blocked(o.x - Math.sin(a) * d, o.z - Math.cos(a) * d, BODY + 0.08, open)) break; return d - 0.35; }
/** Where in front of o there is room to run about: [where its middle is, how wide to each side (both in radians), how far away one gets]. The whole picture if possible, otherwise one half of it. */
const ROOMS = [[0, 0.31], [0.16, 0.16], [-0.16, 0.16], [0, 0.14], [0.27, 0.08], [-0.27, 0.08]], ELSE = [0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2]; // ELSE: with a wall close in front of you he waits where there is some air
export function room(o, base, open) { let top = null; for (const [m, s] of ROOMS) { const r = Math.min(...[m - s, m, m + s].map((a) => depth(o, base + a, open, 8.6))); if (r >= POST.d) return [m, s, r]; if (!top || r > top[2] + 0.5) top = [m, s, r]; } if (top[2] < 2.3) for (const m of ELSE) { const r = depth(o, base + m, open, 4); if (r > top[2] + 0.5) top = [m, 0.05, r]; } return top; }
/** What he remembers between two steps. base: where in front of you is, a little late. path: where he has been, the newest place last. */
export const mind = (p, o) => (p.mind ||= { base: o.yaw, u: Math.PI, dir: 1, stuck: 0, path: [p.x, p.z], pick: 0, goal: null, v: 0 });
export function follow(f, o, dt) { const off = wrap(o.yaw - f.base), most = Math.max(1.6, Math.abs(off) * 4) * dt; f.base = wrap(f.base + cl(off, -most, most)); }
/** Where he stands when the evening begins: in front of you, so that you see each other. */
export function meets(o, open) { for (const d of [4.2, 3.6, 3]) for (const a of [0.14, -0.14, 0]) { const x = o.x - Math.sin(o.yaw + a) * d, z = o.z - Math.cos(o.yaw + a) * d; if (!blocked(x, z, BODY + 0.05, open) && clear(o.x, o.z, x, z, open)) return [x, z]; } return null; }
/** Is p out of o's picture? */
export const lost = (p, o, open) => Math.abs(wrap(Math.atan2(o.x - p.x, o.z - p.z) - o.yaw)) > 0.42 || !clear(o.x, o.z, p.x, p.z, open);
/** Take a step towards (x, z), and remember the way. Returns how far it was. */
export function run(p, f, x, z, v, dt, open) {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), l = Math.min(d, v * dt), x0 = p.x, z0 = p.z; if (d > 0.02) slide(p, dx / d * l, dz / d * l, BODY, open); const got = Math.hypot(p.x - x0, p.z - z0); f.v = got / dt; if (got > 0.02) p.yaw = Math.atan2(-(p.x - x0), -(p.z - z0));
  const w = f.path, n = w.length; if (Math.hypot(p.x - w[n - 2], p.z - w[n - 1]) > 0.18) { if (Math.hypot(p.x - w[n - 2], p.z - w[n - 1]) > 3) w.length = 0; w.push(p.x, p.z); if (w.length > 180) w.splice(0, 40); } return got;
}
/** Which angle he is at, seen from o. + is to the left. */
const at = (p, o) => wrap(Math.atan2(o.x - p.x, o.z - p.z) - o.yaw);
/** His side of the picture, 1 is left. If you turn past him he is on the other one, and does not come back across your aim for that. */
function sided(f, p, o, T) { const q = at(p, o); if (!f.side) { f.side = q < 0 ? -1 : 1; f.sideT = T; } if (!f.over && q * f.side < -0.03) { f.side = -f.side; f.sideT = T; f.leg = 0; f.goal = null; } return q; }
/** So close that he fills your picture: he steps back, and to his side. */
export function roomy(p, o, dt, open) {
  const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d >= POST.room || d < 0.01) return; const s = p.mind?.side || 1, l = Math.min(POST.room - d + 0.1, 6.5 * dt); for (const k of [0.5, 1.2, 0, -0.5, -1.2]) { const a = Math.atan2(-dx, -dz) + k * s, x = p.x, z = p.z; slide(p, -Math.sin(a) * l, -Math.cos(a) * l, BODY, open); if (Math.hypot(p.x - o.x, p.z - o.z) > d + l * 0.3) return; p.x = x; p.z = z; }
}
/** One round of the bait on his side: [radians from the middle, 0 = near you, 1 = as far away as he goes]. The outer edge first, then towards you, and away again beside the middle. */
const LEGS = [[0.34, 1], [0.38, 0.45], [0.31, 0], [0.21, 0.4], [0.19, 1]];
/**
 * Round and round on one side of the picture, then across at the far end, and the same on the other side. So the queue behind him crosses the middle again and again, and he himself is only there when he is small. gap: how far behind him the first one of the queue is; it sets his speed.
 * most: how far away he may go. If that is too near to cross (a wall, a boss) he stays where he is and goes round there.
 */
export function lap(p, o, dt, open, gap, n = 0, most = POST.far) {
  const f = mind(p, o); follow(f, o, dt); f.t = (f.t ?? 0) + dt; const q = sided(f, p, o, f.t), away = lost(p, o, open), d0 = Math.hypot(o.x - p.x, o.z - p.z), deep = (a) => depth(o, f.base + a, open, 7.4);
  if (away) { f.base = o.yaw; f.over = false; f.leg = 2; } f.leg ||= 0; let s = f.side, a, r = 0, v = gap < 1.1 ? 4.6 : gap < 2.2 ? 3.4 : gap < 5 ? 2.3 : 2.9;
  if ((f.roomT = (f.roomT ?? 0) - dt) <= 0) { f.roomT = 0.4; const l = Math.min(deep(0.16 * s), deep(0.34 * s)), m = Math.min(deep(-0.16 * s), deep(-0.34 * s)); f.air = Math.max(l, m); f.tight = null; if (f.air < 2.6) f.tight = room(o, f.base, open); else if (l < 2.9 && m > l + 0.8) { f.side = s = -s; f.over = true; f.leg = 0; f.sideT = f.t; } }
  if (f.tight) { a = f.tight[0]; r = Math.max(1.2, Math.min(f.tight[2] - 0.1, 3.4)); }
  else if (!f.over && !away && Math.abs(q) < POST.mid && d0 < POST.over) { a = wrap(o.yaw - f.base) + 0.32 * s; r = Math.min(Math.max(d0, POST.near), deep(a) - 0.1); v = 7; } // in the way: out of it, by the short way
  else { const [b, u] = LEGS[f.leg], top = deep(b * s) - 0.1, w = Math.min(top, most); a = b * s; r = Math.max(Math.min(top, POST.near), POST.near + (w - POST.near) * u); if (f.over || Math.abs(q) > 0.44) v = Math.max(v, 5); }
  const x = o.x - Math.sin(f.base + a) * r, z = o.z - Math.cos(f.base + a) * r, d = Math.hypot(x - p.x, z - p.z), got = run(p, f, x, z, away ? POST.dash : v, dt, open);
  f.stuck = d > 0.35 && got < 0.3 * Math.min(d, v * dt) ? f.stuck + dt : 0; if ((d > 0.55 && f.stuck < 0.4) || f.tight) return; f.stuck = 0; f.over = false;
  if (++f.leg < LEGS.length) return; f.leg = 0; if (most > POST.over && deep(0.16 * s) > POST.over + 0.3 && deep(0) > POST.over + 0.3 && deep(-0.34 * s) > POST.over + 0.3) { f.side = -s; f.sideT = f.t; f.over = true; }
}
/** The fighter: in front of you and at one side, wherever there is most air round him. He keeps to his side for a while, and changes it behind everybody's back. foes: [x, z, how much room it needs]. Returns the place, or null if there is none. */
export function post(p, o, T, open, foes) {
  const f = mind(p, o), q = sided(f, p, o, T), spot = (a, d) => [o.x - Math.sin(f.base + a) * d, o.z - Math.cos(f.base + a) * d], free = (x, z) => !blocked(x, z, BODY + 0.05, open) && clear(o.x, o.z, x, z, open), gone = lost(p, o, open);
  if (Array.isArray(f.over)) { const g = spot(...f.over[0]); if (gone || !free(...g)) f.over = false; else if (Math.hypot(g[0] - p.x, g[1] - p.z) > 0.7 || f.over.shift() && f.over.length) return spot(...f.over[0]); f.over = false; f.pick = 0; } f.over = false;
  if (T < f.pick && f.goal && Math.abs(q) > POST.mid) return f.goal; f.pick = T + 0.5; const top = [null, null], big = foes.filter((k) => k[2] > 1);
  for (const s of [f.side, -f.side]) for (const a of [0.33, 0.3, 0.36, 0.52]) for (const d of a > 0.4 ? [2.7, 3.4] : [3.6, 4.2, 4.8, 2.9]) { /* next to a big one there is only room at the rim */
    const [x, z] = spot(a * s, d); if (!free(x, z)) continue; let air = 3; for (const k of foes) air = Math.min(air, Math.hypot(k[0] - x, k[1] - z) - k[2]); const hides = big.some((k) => Math.hypot(k[0] - o.x, k[1] - o.z) > d && Math.abs(wrap(Math.atan2(o.x - k[0], o.z - k[1]) - f.base - a * s)) < 0.15);
    const w = air - 0.3 * Math.hypot(x - p.x, z - p.z) - Math.abs(d - 4.2) * 0.2 - (d < 3 ? 1.5 : 0) - (a > 0.4 ? 0.7 : 0) - (hides ? 3 : 0) /* not between you and a big one */, i = s === f.side ? 0 : 1; if (!top[i] || w > top[i][0]) top[i] = [w, x, z, a * s, d];
  }
  let k = top[0]; const [m, l] = top; if (l && (!m || l[0] > m[0] + (gone ? 0 : 1.2)) && (!m || gone || f.fresh === undefined || T > f.sideT + POST.stay)) {
    const behind_ = [[0.24 * f.side, 6.9], [-0.24 * f.side, 6.9]]; if (gone || !m || f.fresh === undefined) k = l; else if (behind_.every((b) => free(...spot(...b)))) { k = l; f.over = behind_; } if (k === l) { f.side = -f.side; f.sideT = T; }
  } f.fresh = 1; f.goal = k ? [k[1], k[2]] : null; if (Array.isArray(f.over)) return spot(...f.over[0]);
  if (!f.goal) for (const a of ELSE) for (const d of [2.6, 3.4]) { const [x, z] = spot(a, d); if (!f.goal && free(x, z)) f.goal = [x, z]; } return f.goal;
}
/** The place s metres behind him, on the very way he has run. */
export function behind(path, s) {
  for (let i = path.length - 2; i > 1; i -= 2) { const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1], l = Math.hypot(dx, dz); if (s <= l && l) return [path[i] - dx * s / l, path[i + 1] - dz * s / l]; s -= l; } return [path[0], path[1]];
}
