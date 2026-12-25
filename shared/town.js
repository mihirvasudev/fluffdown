// The town square: where things are, how people move, and the only things anyone can say.
import { season } from './catalog.js';
import { SPOTS } from './ring.js';
export const RX = 23, RZ = 11.5, SPEED = 4.6, BODY = 0.45;
/** The purple door to the floating islands, and its letterbox beside it, all year round. at: the door itself, r: how solid it is, near: from where it can be opened, stand: where you walk to, and where you come out again. */
export const DOOR = { at: [4.3, -5.4], r: 0.75, near: 1.9, stand: [4.3, -3.9], box: [5.75, -5.1] };
export const atDoor = (x, z) => Math.hypot(x - DOOR.stand[0], z - DOOR.stand[1]) < DOOR.near;
/** Things you walk round: x, z, radius. */
export const SOLID = [[0, 0, 2.3], [-5.9, -7.6, 0.9], [-6.2, 6.6, 1.3], [12.4, 5.6, 0.7], [-12.4, 4.4, 0.7], [-18.4, 2.6, 2.1], [21.3, 0.4, 0.8], [...DOOR.at, DOOR.r]];
/** The seven beds of the planting ring, all year round except at Christmas, when the tree stands there. Small enough to slip through between two of them, or the ring would be a wall in front of everybody who arrives. */
export const BED = 0.27, BEDS = SPOTS.map(([x, z]) => [x, z, BED]);
/** Where to stand at bed i: just outside the ring, close enough to touch it. */
export const bedside = (i) => { const [x, z] = SPOTS[i], k = 1 + 0.78 / Math.hypot(x, z); return [x * k, z * k]; };
/** What is solid today: only the beds come and go. Asked for every step of everybody, so the calendar is looked at once a second. `season` decides (on the page that is the page's own switch). */
const RINGED = [...SOLID, ...BEDS]; let list = SOLID, seen = 0, by = null;
export const solid = () => { const t = Date.now(); if (by !== season.xmas || !(t - seen < 1000) || t < seen) { seen = t; by = season.xmas; list = by() ? SOLID : RINGED; } return list; };
/** Places that do something when you stand there: centre, radius, and where to walk to when the place is tapped. */
export const PLACES = {
  dance: { at: [-9.5, -4.6], r: 3.3, say: 'Dance battle!' },
  tennis: { at: [10.2, -4.4], r: 3.4, say: 'Play tennis!' },
  ranks: { at: [0, -7.6], r: 2.2, say: 'See the ranking' },
  shop: { at: [-15.4, 4.4], r: 1.8, say: 'Dress up' },
  lolly: { at: [-6.2, 8.4], r: 1.7, say: 'Grab an ice lolly' },
  bounce: { at: [6.4, 6.4], r: 1.9 },
  zombies: { at: [-17.6, -3.4], r: 2.7, say: 'Fight zombies!' },
  fight: { at: [18, -2.6], r: 2.8, say: 'Super fight!' },
};
export const SAY = ['Hello!', 'Dance battle?', 'Tennis?', 'Follow me!', 'Yes!', 'No thanks', 'Love your outfit!', 'Nice moves!', 'Haha!', 'Wow!', 'Good game!', 'Thank you!', 'Sorry!', 'So fun!', 'Over here!', 'See you later!', 'Zombies?', 'Blaster duel?', 'Super fight?'];
export const ACTS = ['Wave', 'Dance', 'Cheer', 'Flop', 'Snowball!']; // new ones go at the end: the number is what travels
/** Christmas: 1 December to 6 January by the calendar of whoever asks. */
export const isXmas = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
/** Snowballs: which action it is, and how far one flies at whoever is nearest. */
export const SNOWBALL = 4, REACH = 9;
/** Nobody is pelted without end: after a hit a person is left alone for a while, by whoever threw it for longer, and by everybody for longer each time (4, 10, then 20 seconds) until they throw one back. Robots love it. `spare` keeps the page a little stricter than the server. */
export const canHit = (q, by, now, spare = 0) => now - (q.snowed ?? -1e9) > (q.bot ? 1200 : Math.max(q.by === by ? 10000 : 0, q.hits > 2 ? 20000 : q.hits > 1 ? 10000 : 4000)) + spare;
/** Who gets it: the chosen person, or the nearest one who may be hit. Null means it comes down on the thrower's own head. */
export function aimAt(p, folk, now, to, spare) {
  let best = null, bd = to === undefined ? REACH : REACH * 2; for (const q of folk) { if (q === p || (to !== undefined && q.id !== to)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && canHit(q, p.id, now, spare)) { bd = d; best = q; } } return best;
}
/** Remember a hit. Throwing one yourself means you are playing along. */
export function hit(p, q, now) { p.by = p.hits = 0; q.snowed = now; q.by = p.id; q.hits = (q.hits || 0) + 1; }
export const placeAt = (x, z) => Object.keys(PLACES).find((k) => Math.hypot(x - PLACES[k].at[0], z - PLACES[k].at[1]) < PLACES[k].r);

/** The nearest spot a person can really stand on. */
export function stand(x, z) {
  x = Number.isFinite(x) ? x : 0; z = Number.isFinite(z) ? z : 4;
  const k = Math.hypot(x / RX, z / RZ); if (k > 1) { x /= k; z /= k; }
  for (const [ox, oz, r] of solid()) { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz), R = r + BODY; if (d < R) { const u = d > 1e-4 ? 1 / d : 0; x = ox + (u ? dx * u : 0) * R; z = oz + (u ? dz * u : 1) * R; } }
  return [x, z];
}
/** Which way to walk from x, z: straight there, or past the side of whatever is in between, on the shorter side. */
function heading(x, z, tx, tz) {
  const d = Math.hypot(tx - x, tz - z); let gx = (tx - x) / d, gz = (tz - z) / d, far = d;
  const all = solid(); for (let i = 0; i < 2; i++) { // a second look, because the way past one thing can lead into the next
    let hit = null, near = far; for (const s of all) { const cx = s[0] - x, cz = s[1] - z, on = cx * gx + cz * gz, R = s[2] + BODY; if (on > 0 && on < near && Math.abs(cx * gz - cz * gx) < R - 0.01) { near = on; hit = s; } }
    if (!hit) break; const cx = hit[0] - x, cz = hit[1] - z, n = Math.hypot(cx, cz), side = cx * (tz - hit[1]) - cz * (tx - hit[0]) >= 0 ? 1 : -1, a = Math.asin(Math.min(1, (hit[2] + BODY) / n)) * side, c = Math.cos(a), q = Math.sin(a);
    gx = (cx * c - cz * q) / n; gz = (cx * q + cz * c) / n; far = n;
  }
  return [gx, gz];
}
/** Walk p towards p.tx, p.tz for dt seconds, round anything solid. Returns true while moving. */
export function step(p, dt) {
  let left = Math.min(dt, 1) * SPEED;
  while (left > 0) {
    const d = Math.hypot(p.tx - p.x, p.tz - p.z); if (d < 0.02) { p.x = p.tx; p.z = p.tz; return false; }
    const go = Math.min(left, d, 0.15), [gx, gz] = heading(p.x, p.z, p.tx, p.tz); left -= Math.max(go, 1e-3); [p.x, p.z] = stand(p.x + gx * go, p.z + gz * go);
  }
  return true;
}
/** The beach ball anyone can boot about. */
export function roll(b, dt) {
  const f = Math.exp(-dt * 0.75); b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= f; b.vz *= f; if (Math.hypot(b.vx, b.vz) < 0.12) b.vx = b.vz = 0;
  const bounce = (nx, nz) => { const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= 1.75 * v * nx; b.vz -= 1.75 * v * nz; } };
  const k = Math.hypot(b.x / (RX - 0.5), b.z / (RZ - 0.5)); if (k > 1) { b.x /= k; b.z /= k; let nx = -b.x / RX ** 2, nz = -b.z / RZ ** 2; const n = Math.hypot(nx, nz); bounce(nx / n, nz / n); }
  for (const [ox, oz, r] of solid()) { const dx = b.x - ox, dz = b.z - oz, d = Math.hypot(dx, dz) || 1, R = r + 0.55; if (d < R) { b.x = ox + dx / d * R; b.z = oz + dz / d * R; bounce(dx / d, dz / d); } }
}
