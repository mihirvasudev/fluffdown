// The fairground: walls, gates, machines and spawn holes. The server and the page walk by exactly the same map.
export const R = 21, BODY = 0.42; // half the fairground's width; how fat a player is
/** [x, z, width, depth, what] */
export const BOXES = [
  [-15.5, -1, 11, 1, 'wall'], [-4, -1, 8, 1, 'wall'], [4, -1, 8, 1, 'wall'], [15.5, -1, 11, 1, 'wall'], [0, -18.5, 1, 5, 'wall'], [0, -6.5, 1, 11, 'wall'],
  [-12.5, 15, 5, 3, 'stall'], [12.5, 15, 5, 3, 'stall2'], [-15, 5, 3, 5, 'stall3'], [15, 5, 3, 5, 'stall4'], [-6.5, 4, 2, 2, 'crate'], [6.5, 4, 2, 2, 'crate'],
  [-17, -15, 3, 3, 'crate'], [-5, -17, 4, 2, 'stall'], [-17, -5.5, 2, 3, 'crate'], [8, -8, 7, 2.4, 'train'], [14.5, -15.5, 7, 2.4, 'train2'], [18, -6, 3, 3, 'hut'], [5, -16.5, 2, 2, 'crate'],
  [0, 0, 1.3, 1.3, 'shop'], [-5.4, 0, 2, 1.3, 'shop'], [4, -20.3, 1.9, 1.5, 'shop'], [-4.5, -20.3, 1.8, 1.5, 'shop'], [-20.4, -10.5, 1.3, 1.3, 'shop'], [11, -20.4, 1.3, 1.3, 'shop'], // so nobody walks through a machine
];
export const ROUND = [[0, 10, 3.7, 'carousel'], [-10.5, -10.5, 2.4, 'cannon']];
/** Boarded-up ways through. Closed until somebody pays, and always open in a duel. */
export const GATES = [{ x: -9, z: -1, w: 2, d: 1, cost: 750, name: 'the Big Top' }, { x: 9, z: -1, w: 2, d: 1, cost: 1000, name: 'the Ghost Train' }];
/**
 * Blasters, and each one has a trick of its own (shared/arena.js does the tricks, src/arena.js draws them).
 * rate = shots a second, far = metres where the punch starts to fade, splash = metres, wide = how sloppy your aim may be, pierce = how many it goes through, load = seconds to reload, duel = how much of it counts against a person,
 * tier = which one you would rather keep, kick = how hard it jumps in your hands.
 * snow: covers them in more and more snow until they are a snowman.
 * float: bubbles lift them. shove: blows them back. chain: jumps to their friends. slow: they wade in goo. back: comes back for a second go. stick: sticks, wobbles, bang. bounce: hops from one to the next. charge: hold your aim and it fills up.
 */
export const GUNS = [
  { id: 'popper', name: 'Cork Popper', say: 'Never lets you down', dmg: 26, head: 2, rate: 5, mag: 14, load: 0.9, far: 34, col: '#ffc91f', auto: false, duel: 0.75, tier: 0, kick: 0.55 },
  { id: 'sprayer', name: 'Bubble Sprayer', say: 'Floats them away', dmg: 19, head: 1.6, rate: 11, mag: 40, load: 1.2, far: 26, col: '#37c8f0', auto: true, duel: 0.62, tier: 1, kick: 0.32, trick: 'float' },
  { id: 'custard', name: 'Custard Cannon', say: 'Blows them right over', dmg: 120, head: 1.3, rate: 1.5, mag: 6, load: 1.4, far: 9, col: '#ffe14a', wide: 2.2, pierce: 3, auto: false, duel: 0.55, tier: 1, kick: 1.5, trick: 'shove' },
  { id: 'zapper', name: 'Star Zapper', say: 'Zaps their friends too', dmg: 46, head: 2, rate: 7, mag: 28, load: 1.3, far: 40, col: '#7dff5a', auto: true, duel: 0.6, tier: 3, kick: 0.45, trick: 'chain' },
  { id: 'cake', name: 'Cake Launcher', say: 'Cake for everybody', dmg: 230, head: 1, rate: 1.3, mag: 5, load: 1.7, far: 30, col: '#ff8fb8', splash: 3.4, auto: false, duel: 1, tier: 3, kick: 1.5 },
  { id: 'rainbow', name: 'Rainbow Ray', say: 'Straight through the lot', dmg: 210, head: 1.5, rate: 2.6, mag: 14, load: 1.6, far: 45, col: '#ff5af0', pierce: 9, auto: true, duel: 0.3, tier: 4, kick: 0.9 },
  { id: 'hose', name: 'Goo Hose', say: 'Slows down a whole crowd', dmg: 17, head: 1, rate: 10, mag: 60, load: 1.3, far: 9.5, col: '#8bf05a', wide: 1.5, pierce: 4, auto: true, duel: 0.7, tier: 2, kick: 0.2, trick: 'slow' },
  { id: 'duck', name: 'Boomerang Duck', say: 'It always comes back', dmg: 88, head: 1.4, rate: 1.9, mag: 6, load: 1, far: 15, col: '#ffd21f', wide: 0.8, pierce: 8, auto: false, duel: 0.35, tier: 2, kick: 0.9, trick: 'back' },
  { id: 'jelly', name: 'Jelly Bomber', say: 'Sticks, wobbles, bang', dmg: 24, head: 1, rate: 2.4, mag: 8, load: 1.3, far: 26, col: '#ff5a8f', auto: false, duel: 0.8, tier: 2, kick: 1, trick: 'stick', boom: 120, area: 2.7 },
  { id: 'bouncy', name: 'Bouncy Baller', say: 'Boing from one to the next', dmg: 62, head: 1.6, rate: 3.2, mag: 12, load: 1.1, far: 30, col: '#ff7a2e', auto: false, duel: 0.4, tier: 2, kick: 0.8, trick: 'bounce', hops: 4 },
  { id: 'star', name: 'Wishing Star', say: 'Hold your aim, then wow', dmg: 330, head: 1.8, rate: 1.05, mag: 9, load: 1.3, far: 45, col: '#b48bff', wide: 0.4, pierce: 3, auto: true, duel: 0.17, tier: 3, kick: 1.6, trick: 'charge' },
  { id: 'snow', name: 'Snowball Blaster', say: 'Three hits make a snowman', dmg: 34, head: 1.4, rate: 3.8, mag: 15, load: 1.1, far: 22, col: '#dff6ff', wide: 0.8, auto: false, duel: 0.5, tier: 3, kick: 0.8, trick: 'snow', lob: true },
];
export const PERKS = [{ id: 'heart', name: 'Heart Pop', say: 'Take twice the hits', col: '#f4402c' }, { id: 'feet', name: 'Fizzy Feet', say: 'Run faster', col: '#37c8f0' }, { id: 'quick', name: 'Quick Slurp', say: 'Reload twice as fast', col: '#7dff5a' }];
/** Everything you can walk up to and use. y is which way it faces. */
export const SPOTS = [
  { k: 'gun', g: 1, x: -20.2, z: 10, y: Math.PI / 2, cost: 600 }, { k: 'gun', g: 2, x: 20.2, z: 10, y: -Math.PI / 2, cost: 900 },
  { k: 'gun', g: 3, x: -10.5, z: -20.2, y: 0, cost: 1600 }, { k: 'gun', g: 4, x: 20.2, z: -11, y: -Math.PI / 2, cost: 2400 },
  { k: 'perk', p: 0, x: 0, z: 0.2, y: 0, cost: 2000 }, { k: 'perk', p: 1, x: -20, z: -10.5, y: Math.PI / 2, cost: 1800 }, { k: 'perk', p: 2, x: 11, z: -20, y: 0, cost: 1600 },
  { k: 'box', x: 4, z: -20, y: 0, cost: 950 }, { k: 'oven', x: -4.5, z: -20, y: 0, cost: 3500 },
  { k: 'gate', i: 0, x: -9, z: -1, cost: 750 }, { k: 'gate', i: 1, x: 9, z: -1, cost: 1000 },
  { k: 'ride', r: 0, x: 3.2, z: 6.8, y: 2.6, cost: 400 }, { k: 'ride', r: 1, x: -8.1, z: -8.9, y: 0.9, cost: 250 }, { k: 'ride', r: 2, x: 1.7, z: -13.4, y: 1.2, cost: 500 },
  { k: 'potion', x: -5.4, z: 0.3, y: 0, cost: 300 },
];
/** The rides still work, sort of. secs = how long one runs, rest = how long until it can run again. */
export const RIDES = [{ id: 'whirl', name: 'Wild Carousel', say: 'Flings monsters away', secs: 10, rest: 35 }, { id: 'human', name: 'Human Cannonball', say: 'Fires YOU across the fair', secs: 1.7, rest: 14 }, { id: 'ghost', name: 'Ghost Train', say: 'Flattens everything on the track', secs: 8, rest: 35 }];
export const WARPS = [[-18.6, 14], [19.4, -14]]; // two doors that lead to each other, once the Ghost Train yard is open
export const RAIL = -11.6, LAND = [0, 2.6]; // where the ghost train runs, and where a human cannonball comes down
/** Where monsters climb out. a: which area (0 always, 1 and 2 behind their gate). */
export const HOLES = [[-18.5, 18.5, 0], [18.5, 18.5, 0], [0, 18.5, 0], [-18.5, 1.6, 0], [18.5, 1.6, 0], [-18.5, -18.8, 1], [-2.4, -3.4, 1], [-12.8, -5, 1], [18.5, -18.8, 2], [2.4, -3.4, 2], [12, -11.7, 2]];
/** STARTS: where the two friends begin. DUEL: where two rivals begin, face to face. RESPAWN: more places to come back to in a duel, if there is none in sight of the other one. */
export const STARTS = [[-2.2, 4.6], [2.2, 4.6]], DUEL = [[-3.3, 3], [3.3, 3]], RESPAWN = [[-17, 17], [19, -18.5], [-19, -12], [17, 17], [-3, -10], [3, -11], [0, 2.4]];

export const areas = (open) => [true, open[0], open[1] ];
export function blocked(x, z, r, open) {
  if (!(Math.abs(x) <= R - r && Math.abs(z) <= R - r)) return true;
  for (const b of BOXES) if (Math.abs(x - b[0]) < b[2] / 2 + r && Math.abs(z - b[1]) < b[3] / 2 + r) return true;
  for (let i = 0; i < 2; i++) { const b = GATES[i]; if (!open[i] && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return true; }
  for (const c of ROUND) if (Math.hypot(x - c[0], z - c[1]) < c[2] + r) return true; return false;
}
/** Walk with sliding along walls. Changes and returns p. */
export function slide(p, dx, dz, r, open) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.25)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) {
    if (!blocked(p.x + dx, p.z + dz, r, open)) { p.x += dx; p.z += dz; continue; }
    if (dx && !blocked(p.x + dx, p.z, r, open)) p.x += dx; else if (dz && !blocked(p.x, p.z + dz, r, open)) p.z += dz;
    else for (const c of ROUND) { const ox = p.x - c[0], oz = p.z - c[1], d = Math.hypot(ox, oz); if (d < c[2] + r + 0.4) { const s = Math.sign(ox * dz - oz * dx) || 1, l = Math.hypot(dx, dz) * 0.8, tx = p.x - oz / d * l * s + ox / d * 0.02, tz = p.z + ox / d * l * s + oz / d * 0.02; if (!blocked(tx, tz, r, open)) { p.x = tx; p.z = tz; } } }
  } return p;
}
/**
 * Somebody walking with their head and shoulders cannot fiddle their way round a corner. If the way ahead is shut, this says how far to bend the path (radians, + is to the left), or 0 if it is free.
 * keep: how it bent a moment ago, so it never dithers in front of a corner.
 */
export function bend(x, z, yaw, open, keep = 0) {
  const far = 1.5, run = (a) => { const sx = -Math.sin(a) * 0.3, sz = -Math.cos(a) * 0.3; let d = 0, px = x, pz = z; while (d < far) { px += sx; pz += sz; if (blocked(px, pz, BODY, open)) break; d += 0.3; } return d; }; const ahead = run(yaw); if (ahead >= far) return 0;
  let best = 0, bc = 1e9; for (let a = 0.35; a < 2.2; a += 0.35) for (const s of [1, -1]) { const d = run(yaw + s * a), c = a + (keep && s !== Math.sign(keep) ? 1.1 : 0) + (far - d) * 1.6; if (d > ahead + 0.2 && c < bc) { bc = c; best = s * a; } } return best;
}
/** Can you see from here to there? */
export function clear(x0, z0, x1, z1, open, pad = 0) {
  const dx = x1 - x0, dz = z1 - z0, box = (x, z, w, d) => { let a = 0, b = 1; for (const [o, v, lo, hi] of [[x0, dx, x - w / 2 - pad, x + w / 2 + pad], [z0, dz, z - d / 2 - pad, z + d / 2 + pad]]) { if (Math.abs(v) < 1e-9) { if (o < lo || o > hi) return false; } else { let s = (lo - o) / v, e = (hi - o) / v; if (s > e) [s, e] = [e, s]; a = Math.max(a, s); b = Math.min(b, e); if (a > b) return false; } } return true; };
  for (const b of BOXES) if (box(b[0], b[1], b[2], b[3])) return false;
  for (let i = 0; i < 2; i++) if (!open[i] && box(GATES[i].x, GATES[i].z, GATES[i].w, GATES[i].d)) return false;
  const l2 = dx * dx + dz * dz || 1e-9; for (const [x, z, r] of ROUND) { const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / l2)); if (Math.hypot(x0 + dx * t - x, z0 + dz * t - z) < r + pad) return false; } return true;
}
// ---- the way round obstacles: how many steps each square metre is from a goal ----
export const W = R * 2; const cell = (v) => Math.max(0, Math.min(W - 1, Math.floor(v + R))), free = new Map();
function floor(open) { const k = `${+open[0]}${+open[1]}`; if (!free.has(k)) { const f = new Uint8Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) f[j * W + i] = blocked(i - R + 0.5, j - R + 0.5, 0.36, open) ? 0 : 1; free.set(k, f); } return free.get(k); }
const Q = new Int32Array(W * W);
export function field(x, z, open, out = new Int16Array(W * W)) {
  const f = floor(open); out.fill(-1); let h = 0, t = 0; const s = cell(z) * W + cell(x); out[s] = 0; Q[t++] = s; if (!f[s]) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const n = s + a + b * W; if (n >= 0 && n < W * W && f[n] && Math.abs((n % W) - (s % W)) < 2 && !blocked((x + (n % W) - R + 0.5) / 2, (z + Math.floor(n / W) - R + 0.5) / 2, 0.3, open)) { out[n] = 1; Q[t++] = n; } } // squeezed in beside a machine: still findable
  while (h < t) { const c = Q[h++], i = c % W, d = out[c] + 1; for (const n of [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < W * W && out[n] < 0 && f[n]) { out[n] = d; Q[t++] = n; } } return out;
}
export const steps = (f, x, z) => f[cell(z) * W + cell(x)];
/** Which way to go from here: towards the neighbouring square with the fewest steps left. */
export function downhill(f, x, z) {
  const i = cell(x), j = cell(z), here = f[j * W + i]; let best = here < 0 ? 1e9 : here, bx = 0, bz = 0; const at = (a, b) => (a < 0 || b < 0 || a >= W || b >= W ? -1 : f[b * W + a]);
  for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const v = at(i + a, j + b); if (v < 0 || (a && b && (at(i + a, j) < 0 || at(i, j + b) < 0))) continue; const q = v + (a && b ? -0.4 : 0); if (q < best) { best = q; bx = i + a - R + 0.5 - x; bz = j + b - R + 0.5 - z; } }
  const l = Math.hypot(bx, bz) || 1; return [bx / l, bz / l];
}
