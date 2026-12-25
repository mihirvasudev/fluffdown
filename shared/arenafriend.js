// The robot friend against the monsters: where he stands, how he moves in front of you, and the queue behind him. Only rules, no pictures; shared/arena.js asks for them.
import { BODY, blocked, clear, slide } from './fair.js';
/**
 * His place. d: metres in front of you, side: radians to the left or right. That is inside the picture of an upright phone (which shows 0.37 to each side) and still out of your line of fire.
 * run: how fast he gets there, dash: and how fast while you cannot see him anyway. wave: up to this one he leads the queue, from the next one on he fights.
 */
export const POST = { d: 4.6, near: 3.3, far: 5.9, side: 0.27, run: 5.6, dash: 8.5, wave: 4 };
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
/**
 * Round and round in front of o, always in the picture. gap: how far behind him the first one of the queue is; it sets his speed.
 * When there is a wall in front of you the round gets smaller, and with a long queue (n) behind him it gets longer, or he would run into its end.
 */
export function lap(p, o, dt, open, gap, n = 0, most = POST.far) {
  const f = mind(p, o); follow(f, o, dt); if ((f.roomT = (f.roomT ?? 0) - dt) <= 0) { f.roomT = 0.4; f.room = room(o, f.base, open); } const [mid, wide, r] = f.room, far = cl(r - 0.1, 1.9, most + Math.max(0, n - 5) * 0.4), near = Math.min(POST.near, far - 0.5), C = (far + near) / 2, B = (far - near) / 2, side = wide + 0.1 * Math.max(0, 3 - C);
  const place = (u) => { const a = f.base + mid + side * Math.sin(u), d = C + B * Math.cos(u); return [o.x - Math.sin(a) * d, o.z - Math.cos(a) * d]; }, slope = Math.hypot(C * side * Math.cos(f.u), B * Math.sin(f.u)) + 0.25, v = gap < 1.1 ? 3.9 : gap < 2.2 ? 2.9 : gap < 5 ? 1.9 : 2.4;
  let [x, z] = place(f.u); if (Math.hypot(x - p.x, z - p.z) < 0.9) { f.u = wrap(f.u + f.dir * v * dt / slope); [x, z] = place(f.u); } const away = lost(p, o, open); if (away) { f.base = o.yaw; [x, z] = place(f.u = f.dir > 0 ? Math.PI : -Math.PI); } const d = Math.hypot(x - p.x, z - p.z), got = run(p, f, x, z, away ? POST.dash : d > 1.1 ? POST.run : v * 1.25, dt, open);
  f.stuck = d > 0.35 && got < 0.3 * Math.min(d, v * dt) ? f.stuck + dt : 0; if (f.stuck > 0.4) { f.stuck = 0; f.dir = -f.dir; f.u = wrap(f.u + f.dir * 0.8); }
}
/** The fighter: still in front of you and at the side, wherever there is most air round him. foes: [x, z, how much room it needs]. With nobody about he stands nearly in the middle. Returns the place, or null if there is none. */
export function post(p, o, T, open, foes) {
  const f = mind(p, o); if (T < f.pick && f.goal) return f.goal; f.pick = T + 0.5; let top = -1e9; f.goal = null; const s0 = foes.length ? 1 : 0.4;
  for (const a of [-0.52, -0.3, -0.2, 0.2, 0.3, 0.52]) for (const d of Math.abs(a) > 0.4 ? [2.4, 3.4] : [3.2, POST.d, POST.far]) { /* next to a big one there is only room at the rim */
    const x = o.x - Math.sin(f.base + a * s0) * d, z = o.z - Math.cos(f.base + a * s0) * d; if (blocked(x, z, BODY + 0.05, open) || !clear(o.x, o.z, x, z, open)) continue; let air = 4; for (const q of foes) air = Math.min(air, Math.hypot(q[0] - x, q[1] - z) - q[2]);
    const s = air - 0.3 * Math.hypot(x - p.x, z - p.z) - Math.abs(d - POST.d) * 0.15 - (Math.abs(a) > 0.4 ? 0.7 : 0) - (foes.some((q) => q[2] > 1 && Math.hypot(q[0] - o.x, q[1] - o.z) > d && Math.abs(wrap(Math.atan2(o.x - q[0], o.z - q[1]) - f.base - a * s0)) < 0.15) ? 3 : 0) /* not between you and a big one */; if (s > top) { top = s; f.goal = [x, z]; }
  } if (!f.goal) for (const a of ELSE) for (const d of [2.6, 3.4]) { const x = o.x - Math.sin(f.base + a) * d, z = o.z - Math.cos(f.base + a) * d; if (!f.goal && !blocked(x, z, BODY + 0.05, open) && clear(o.x, o.z, x, z, open)) f.goal = [x, z]; } return f.goal;
}
/** The place s metres behind him, on the very way he has run. */
export function behind(path, s) {
  for (let i = path.length - 2; i > 1; i -= 2) { const dx = path[i] - path[i - 2], dz = path[i + 1] - path[i - 1], l = Math.hypot(dx, dz); if (s <= l && l) return [path[i] - dx * s / l, path[i + 1] - dz * s / l]; s -= l; } return [path[0], path[1]];
}
