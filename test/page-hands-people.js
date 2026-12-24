// Made-up people in front of a made-up camera, for test/page-hands.test.js. Nothing here comes from a recording. A person is a head and one hand in centimetres; a lens turns them into the numbers the tracker would send,
// and the game's own Mover (shared/mover.js) and Raise (src/page/hands.js) have to find out what was meant.
import { Mover } from '../shared/mover.js'; import { SKULL, lens } from '../shared/head.js'; import { Raise } from '../src/page/hands.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => k * k * (3 - 2 * k), rng = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
/** away: camera to face. below: how far the camera is under the face. tilt: degrees it looks up. a: width by height of the picture. point, lift: where the palm is, from the face (right, up, towards the camera). fps, drop: pictures lost, side: 1 right hand, face: is it seen */
const base = { away: 120, below: 5, tilt: 0, roll: 0, a: 4 / 3, point: [20, -24, 35], lift: [18, 15, 12], fps: 24, drop: 0.04, side: 1, face: true };
export const PLACES = {
  'standing, laptop': {}, 'left hand': { side: -1 }, 'sofa, far away': { away: 220, drop: 0.12 }, 'seated close to a laptop': { away: 55, below: 2, lift: [20, 10, 6], point: [17, -18, 14] }, 'very close, hand leaves at the top': { away: 45, below: 4, lift: [18, 20, 6], point: [15, -15, 10] },
  'phone upright': { a: 9 / 16, away: 60, below: 12, tilt: 8, point: [10, -22, 14], lift: [10, 11, 8] }, 'phone low, looking up': { a: 9 / 16, away: 60, below: 40, tilt: 32, point: [9, -20, 14], lift: [10, 12, 6] }, 'phone high, looking down': { a: 9 / 16, away: 70, below: -30, tilt: -22, point: [10, -22, 16], lift: [10, 12, 8] },
  'phone tilted by 15 degrees': { a: 9 / 16, away: 65, below: 10, tilt: 6, roll: 15, point: [8, -20, 14], lift: [8, 11, 8] }, 'phone on its side': { a: 16 / 9, away: 75, below: 6, tilt: 3, point: [22, -15, 14], lift: [22, 11, 8] },
  'only a hand, no face': { face: false, away: 80, below: 14, tilt: 4, point: [16, -22, 20], lift: [16, 12, 10] }, 'slow phone, 10 pictures a second': { a: 9 / 16, away: 65, below: 12, tilt: 8, fps: 10, drop: 0.1, point: [10, -22, 14], lift: [10, 11, 8] }, 'tracking blinks a lot': { drop: 0.3 },
};
/** One person raises the hand `times` times, points about in between, and gets counted. */
export function watch(name, seed = 1, { times = 10 } = {}) {
  const P = { ...base, ...PLACES[name] }, r = rng(seed * 7919 + 13), g = () => (r() + r() + r() + r() - 2) * 1.0, M = new Mover(), R = new Raise(), L = lens(P.a), T = P.tilt * Math.PI / 180, Z = P.roll * Math.PI / 180, out = { raises: 0, missed: 0, late: [], drops: 0, down: [], stuck: 0, false: 0, aimed: 0, seenUp: 0 }; M.reset('punch');
  const see = ([x, y, z]) => { const Y = y + P.below, D = P.away - z, c = D * Math.cos(T) + Y * Math.sin(T), v = Y * Math.cos(T) - D * Math.sin(T), X = x * Math.cos(Z) - v * Math.sin(Z), V = x * Math.sin(Z) + v * Math.cos(Z); return { x: P.a / 2 + L * X / c, y: 0.5 + L * V / c, k: L / c }; };
  let t = 1000, hand = [P.point[0] * P.side, -60, 10], from = hand, to = hand, gone = 0, blink = 0, faceT = 0; const dt = 1 / P.fps;
  const pic = (k, end) => { // one picture, k 0..1 of the present movement
    t += dt * 1000 * (0.8 + r() * 0.4); const e = ease(cl(k, 0, 1)); hand = from.map((v, i) => v + (end[i] - v) * e + g() * 0.5); const q = see(hand), s = q.k * 9.5 * (0.92 + g() * 0.05); if (blink > 0) blink -= dt; else if (r() < P.drop * dt * 6) blink = 0.08 + r() * 0.3;
    const inside = q.x > 0.03 && q.x < P.a - 0.03 && q.y > 0.04 && q.y + s * 0.7 < 1, hands = inside && blink <= 0 && r() > P.drop ? [{ x: q.x + g() * 0.004, y: q.y + g() * 0.004, s, open: 1.7 }] : []; if (!hands.length) gone += dt;
    const o = { t, now: t + 70, a: P.a, hands }; if (P.face && t - faceT > 80) { faceT = t; const p = SKULL.map(([x, y, z]) => { const w = see([x, y, z]); return { x: w.x + g() * 0.001, y: w.y + g() * 0.001 }; }); o.face = p.every((w) => w.x > 0 && w.x < P.a && w.y > 0 && w.y < 1) ? p : null; }
    M.see(o); const f = P.face && t - M.head.at < 4000 ? M.head.place : null; return R.see(t, M.hands.all, f, M.hands.both, M.head.ok ? M.head.nod : 0);
  };
  const go = (end, sec, each) => { from = hand; const t0 = t; for (let k = 0; k < 1;) { k = (t - t0) / 1000 / sec; const u = pic(k, end); each?.(u); } }, spot = () => [P.side * P.point[0] + g() * 9, P.point[1] + g() * 6, P.point[2] + g() * 3];
  go(spot(), 0.5); go(spot(), 1.2);
  for (let n = 0; n < times; n++) {
    let was = R.up; for (let i = 0; i < 4; i++) { const e = spot(), sec = 0.18 + r() * 0.5; const each = (u) => { if (u && !was) out.false++; was = u; out.aimed += dt; }; go(e, sec, each); from = hand; go(e, 0.3 + r() * 0.5, each); }
    out.raises++; const top = [P.lift[0] * P.side + g() * 3, P.lift[1] + g() * 2.5, P.lift[2]], sec = 0.25 + r() * 0.25; let at = null, t0 = t; const up = (u) => { if (u && at === null) at = (t - t0) / 1000; }; go(top, sec, up); was = R.up; go(top, 1.4 + r() * 1.6, (u) => { up(u); if (was && !u) out.drops++; was = u; }); if (at === null || at > sec + 0.6) out.missed++; else out.late.push(at - sec);
    let dn = null; t0 = t; const lap = r() < 0.3, end = lap ? [P.side * 14, -60, 10] : spot(), each = (u) => { if (!u && dn === null) dn = (t - t0) / 1000; }; const s2 = 0.22 + r() * 0.2; go(end, s2, each); go(end, 1, each); if (at !== null) { if (dn === null || dn > 0.7) out.stuck++; else out.down.push(dn); } if (R.up) go(end, 3, each);
  } return out;
}
export function rates(name, people = 30, o) { const A = { raises: 0, missed: 0, drops: 0, stuck: 0, false: 0, aimed: 0, late: [], down: [] }; for (let i = 0; i < people; i++) { const w = watch(name, i + 1, o); for (const k in A) if (Array.isArray(A[k])) A[k].push(...w[k]); else A[k] += w[k]; } const q = (l, p) => { l.sort((a, b) => a - b); return l.length ? l[Math.floor((l.length - 1) * p)] : NaN; }; return { missed: A.missed / A.raises, falsePerMin: A.false / A.aimed * 60, dropped: A.drops / A.raises, stuck: A.stuck / A.raises, up: q(A.late, 0.5), up95: q(A.late, 0.95), down: q(A.down, 0.5), down95: q(A.down, 0.95), raises: A.raises }; }
