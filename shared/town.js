// The town square: where things are, how people move, and the only things anyone can say.
export const RX = 23, RZ = 11.5, SPEED = 4.6, BODY = 0.45;
/** Things you walk round: x, z, radius. */
export const SOLID = [[0, 0, 2.3], [-5.9, -7.6, 0.9], [-6.2, 6.6, 1.3], [12.4, 5.6, 0.7], [-12.4, 4.4, 0.7], [-18.4, 2.6, 2.1], [21.3, 0.4, 0.8]];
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
export const ACTS = ['Wave', 'Dance', 'Cheer', 'Flop'];
export const placeAt = (x, z) => Object.keys(PLACES).find((k) => Math.hypot(x - PLACES[k].at[0], z - PLACES[k].at[1]) < PLACES[k].r);

/** The nearest spot a person can really stand on. */
export function stand(x, z) {
  x = Number.isFinite(x) ? x : 0; z = Number.isFinite(z) ? z : 4;
  const k = Math.hypot(x / RX, z / RZ); if (k > 1) { x /= k; z /= k; }
  for (const [ox, oz, r] of SOLID) { const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz), R = r + BODY; if (d < R) { const u = d > 1e-4 ? 1 / d : 0; x = ox + (u ? dx * u : 0) * R; z = oz + (u ? dz * u : 1) * R; } }
  return [x, z];
}
/** Walk p towards p.tx, p.tz for dt seconds, sliding round anything solid. Returns true while moving. */
export function step(p, dt) {
  let left = Math.min(dt, 1) * SPEED;
  while (left > 0) {
    let dx = p.tx - p.x, dz = p.tz - p.z; const d = Math.hypot(dx, dz); if (d < 0.02) { p.x = p.tx; p.z = p.tz; return false; }
    const go = Math.min(left, d, 0.15); left -= Math.max(go, 1e-3); dx /= d; dz /= d;
    for (const [ox, oz, r] of SOLID) {
      const nx = p.x - ox, nz = p.z - oz, n = Math.hypot(nx, nz); if (n > r + BODY + 0.12 || n < 1e-4) continue;
      const into = (dx * nx + dz * nz) / n; if (into >= 0) continue;
      let sx = dx - nx / n * into, sz = dz - nz / n * into; const s = Math.hypot(sx, sz); if (s < 0.05) { sx = -nz / n; sz = nx / n; } else { sx /= s; sz /= s; } dx = sx; dz = sz;
    }
    const q = stand(p.x + dx * go, p.z + dz * go); p.x = q[0]; p.z = q[1];
  }
  return true;
}
/** The beach ball anyone can boot about. */
export function roll(b, dt) {
  const f = Math.exp(-dt * 0.75); b.x += b.vx * dt; b.z += b.vz * dt; b.vx *= f; b.vz *= f; if (Math.hypot(b.vx, b.vz) < 0.12) b.vx = b.vz = 0;
  const bounce = (nx, nz) => { const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= 1.75 * v * nx; b.vz -= 1.75 * v * nz; } };
  const k = Math.hypot(b.x / (RX - 0.5), b.z / (RZ - 0.5)); if (k > 1) { b.x /= k; b.z /= k; let nx = -b.x / RX ** 2, nz = -b.z / RZ ** 2; const n = Math.hypot(nx, nz); bounce(nx / n, nz / n); }
  for (const [ox, oz, r] of SOLID) { const dx = b.x - ox, dz = b.z - oz, d = Math.hypot(dx, dz) || 1, R = r + 0.55; if (d < R) { b.x = ox + dx / d * R; b.z = oz + dz / d * R; bounce(dx / d, dz / d); } }
}
