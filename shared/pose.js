// Pose = 35 numbers, used on your own device only. Rivals are sent a move number instead (see the end of this file).
// Coordinates are "mirror view": +x is screen right, +y up, +z towards the viewer.
//  0-5  right-side arm (upper dir, forearm dir)   6-11 left-side arm
// 12-17 right leg (thigh, shin)                  18-23 left leg
// 24 lean 25 pitch 26 twist | 27 head tilt 28 yaw 29 nod | 30 step x 31 height
// 32/33 hand shape right/left: 0 relaxed 1 fist 2 open  | 34 legs visible
export const N = 35;
export const HAND = { relaxed: 0, fist: 1, open: 2 };
const D = Math.PI / 180;

export function restPose() {
  const p = new Float32Array(N);
  setArm(p, 0, 22, 12); setArm(p, 6, 22, 12);
  for (const o of [12, 15, 18, 21]) p[o + 1] = -1;
  return p;
}
// Angles: 0 = down, 90 = straight out, 180 = up, negative = across the body.
export function setArm(p, o, up, fore) {
  const s = o === 0 ? 1 : -1;
  p[o] = s * Math.sin(up * D); p[o + 1] = -Math.cos(up * D); p[o + 2] = 0;
  p[o + 3] = s * Math.sin(fore * D); p[o + 4] = -Math.cos(fore * D); p[o + 5] = 0;
}

// name: [label, R upper, R fore, L upper, L fore, extras]
export const MOVES = {
  sun: ['Sunshine', 130, 130, 130, 130],
  sky: ['Touch the clouds', 172, 172, 172, 172],
  plane: ['Aeroplane', 90, 90, 90, 90],
  cactus: ['Cactus', 90, 180, 90, 180],
  scare: ['Scarecrow', 90, 0, 90, 0],
  robotR: ['Robot', 90, 180, 90, 0],
  robotL: ['Tobor', 90, 0, 90, 180],
  teapot: ['Sassy teapot', 48, -48, 48, -48],
  heart: ['Big heart', 138, 222, 138, 222],
  pokeR: ['Sky poke', 174, 174, 48, -48, { lean: 0.2 }],
  pokeL: ['Sky poke', 48, -48, 174, 174, { lean: -0.2 }],
  hug: ['Self hug', 28, 245, 28, 245],
  dabR: ['Dab', 122, 122, 98, 238, { lean: 0.15, tilt: 0.4 }],
  dabL: ['Dab', 98, 238, 122, 122, { lean: -0.15, tilt: -0.4 }],
  whooshR: ['Whoosh', 95, 95, -75, -95, { lean: 0.3, x: 0.35 }],
  whooshL: ['Hsoohw', -75, -95, 95, 95, { lean: -0.3, x: -0.35 }],
  frog: ['Froggy', 62, 200, 62, 200, { y: -0.4 }],
  muscle: ['Mega muscles', 88, 205, 88, 205],
  chicken: ['Chicken', 72, -30, 72, -30, { y: -0.15 }],
  noodle: ['Noodle', 60, 120, 120, 60, { lean: 0.15 }],
};
export function movePose(key, out = restPose()) {
  const m = MOVES[key], e = m[5] || {};
  setArm(out, 0, m[1], m[2]); setArm(out, 6, m[3], m[4]);
  // hands across the body go in front of it
  for (const o of [0, 6]) if (out[o + 3] * (o ? -1 : 1) < 0) out[o + 5] = 0.55;
  out[24] = e.lean || 0; out[27] = e.tilt || 0; out[30] = e.x || 0; out[31] = e.y || 0;
  out[32] = out[33] = ['muscle', 'chicken', 'teapot'].includes(key) ? 1 : 2;
  return out;
}

// 0..1 : how closely the arms match, judged in the flat screen plane.
export function matchPose(p, key) {
  const t = movePose(key, matchPose.tmp ||= restPose());
  let sum = 0;
  for (const o of [0, 3, 6, 9]) {
    const l = Math.hypot(p[o], p[o + 1]) || 1e-6, tl = Math.hypot(t[o], t[o + 1]) || 1e-6;
    const dot = (p[o] * t[o] + p[o + 1] * t[o + 1]) / (l * tl);
    const deg = Math.acos(Math.max(-1, Math.min(1, dot))) / D;
    sum += Math.max(0, 1 - Math.max(0, deg - 12) / 68) * Math.min(1, 0.4 + l);
  }
  return sum / 4;
}
/** One free arm against a move: either of the move's arms will do, mirrored if need be. o: 0 right, 6 left. fore: is the forearm in view too? */
export function matchArm(p, key, o, fore = true) {
  const t = movePose(key, matchArm.tmp ||= restPose()); let best = 0;
  for (const q of [0, 6]) { let sum = 0; const m = q === o ? 1 : -1, segs = fore ? [0, 3] : [0]; for (const k of segs) { const x = t[q + k] * m, y = t[q + k + 1], l = Math.hypot(p[o + k], p[o + k + 1]) || 1e-6, tl = Math.hypot(x, y) || 1e-6, deg = Math.acos(Math.max(-1, Math.min(1, (p[o + k] * x + p[o + k + 1] * y) / (l * tl)))) / D; sum += Math.max(0, 1 - Math.max(0, deg - 18) / 72) * Math.min(1, 0.4 + l); } best = Math.max(best, sum / segs.length); }
  return best;
}
/**
 * How many wrists are above the eyes, whatever the elbows do: that is how people put their hands up, on a chair too. lm: the picture's own points, 0 to 1, y down. a: its width by its height.
 * A camera that hangs crooked is put straight by the line of the shoulders; a hand that has left the picture at the top is up as well. Gives [right, left], and for an arm that cannot be seen null.
 */
export function wristsUp(lm, a = 4 / 3) {
  const [l, r] = [lm[11], lm[12]], dx = (l.x - r.x) * a, roll = dx > 0.08 ? Math.max(-0.5, Math.min(0.5, Math.atan2(l.y - r.y, dx))) : 0, th = Math.sign(roll) * Math.max(0, Math.abs(roll) - 0.15), s = Math.sin(th), c = Math.cos(th), h = (p) => p.x * a * s - p.y * c, eyes = (h(lm[2]) + h(lm[5])) / 2;
  return [16, 15].map((i) => { const w = lm[i], e = lm[i - 2], on = (p, v) => (p.visibility ?? 1) > v && p.x > -0.1 && p.x < 1.1 && p.y < 1; return on(w, 0.3) ? h(w) > eyes : on(e, 0.5) ? false : null; });
}
export const gradeOf = (s) => (s > 0.8 ? 3 : s > 0.62 ? 2 : s > 0.42 ? 1 : 0);

const LIMITS = { 24: 0.6, 25: 0.25, 26: 0.7, 27: 0.6, 28: 0.8, 29: 0.4, 30: 1, 31: 1 };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function unit(p, o) {
  const l = Math.hypot(p[o], p[o + 1], p[o + 2]);
  if (!(l > 1e-4)) { p[o] = 0; p[o + 1] = -1; p[o + 2] = 0; return; }
  p[o] /= l; p[o + 1] /= l; p[o + 2] /= l;
}
// Avatar proportions the hand-zone rule needs (shared with the avatar rig).
export const RIG = { shoulderX: 0.3, shoulderY: 1.36, arm: 0.43, hipY: 0.84 };

// Runs on every avatar, every frame, whatever the pose came from.
export function sanitize(p) {
  for (let i = 0; i < N; i++) if (!Number.isFinite(p[i])) p[i] = 0;
  for (let o = 0; o < 24; o += 3) unit(p, o);
  for (const k in LIMITS) p[k] = clamp(p[k], -LIMITS[k], LIMITS[k]); // no turning round, no bending over
  for (const k of [32, 33]) p[k] = p[k] === 1 || p[k] === 2 ? p[k] : 0; // hand SHAPES only: single fingers can't exist
  p[34] = p[34] ? 1 : 0;
  handZone(p, 0); handZone(p, 6);
  salute(p, 0, 6); salute(p, 6, 0); // last, because lowering one arm can leave the other looking like one
  return p;
}
// One stiff raised arm with the other hanging down melts into a friendly wave.
function salute(p, o, q) {
  const straight = p[o] * p[o + 3] + p[o + 1] * p[o + 4] + p[o + 2] * p[o + 5];
  const y = p[o + 4];
  const w = ss(0.6, 0.8, straight) * ss(0.02, 0.16, y) * (1 - ss(0.95, 0.985, y)) * ss(0.3, 0.5, -p[q + 1]) * ss(0.2, 0.45, -p[q + 4]);
  if (w <= 0) return;
  const s = o === 0 ? 1 : -1;
  p[o + 3] += (-s * 0.62 - p[o + 3]) * w; p[o + 4] += (0.78 - p[o + 4]) * w; p[o + 5] += (0.05 - p[o + 5]) * w;
  unit(p, o + 3);
}
// Hands slide out of the area in front of the hips.
function handZone(p, o) {
  const s = o === 0 ? 1 : -1, L = RIG.arm;
  const ex = s * RIG.shoulderX + p[o] * L, ey = RIG.shoulderY + p[o + 1] * L;
  const hx = ex + p[o + 3] * L, hy = ey + p[o + 4] * L;
  const w = 1 - ss(RIG.hipY + 0.1, RIG.hipY + 0.22, hy);
  if (w <= 0 || hx * s > 0.36) return;
  const tx = hx + (s * 0.4 - hx) * w;
  p[o + 3] = clamp((tx - ex) / L, -1, 1); p[o + 5] *= 1 - w;
  p[o + 4] += (-Math.sqrt(1 - p[o + 3] ** 2) - p[o + 4]) * w;
  unit(p, o + 3);
}

// ---- what a rival may see ----
// A body pose never leaves the device. The only thing sent is a number: 0 = just grooving, 1..n = a move from MOVES.
export const MOVE_KEYS = Object.keys(MOVES);
export const validMove = (i) => Number.isInteger(i) && i >= 0 && i <= MOVE_KEYS.length;
export const moveIndex = (key) => MOVE_KEYS.indexOf(key) + 1;
/** The library move this body is closest to, or 0. `last` sticks a little so it doesn't flicker. */
export function nearestMove(p, last = 0) {
  let best = 0, top = 0.66;
  MOVE_KEYS.forEach((k, i) => { const s = matchPose(p, k) + (i + 1 === last ? 0.06 : 0); if (s > top) { top = s; best = i + 1; } });
  return best;
}
