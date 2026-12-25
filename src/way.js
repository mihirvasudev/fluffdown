import { BODY, solid } from '../shared/town.js';
/** A short way across the square that does not end at the fountain: the corners to turn at, and last where you want to go. People walk in straight lines (shared/town.js), so this is only for walks that a tap has started and that should arrive. */
const POSTS = [[4.6, 12], [6.2, 12], [9, 16]].flatMap(([r, n]) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * 2 * Math.PI) * r, Math.cos(i / n * 2 * Math.PI) * r])).concat([[-21.8, -1.5], [-21.8, 6], [-15, 7], [-15, -1.5]]), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Is the straight line between two places free? Whoever already leans on something may still walk away from it. */
export const free = (a, b) => solid().every(([x, z, r]) => { const l = d(a, b) || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l / l)); return d([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [x, z]) > Math.min(r + BODY + 0.05, d(a, [x, z]) - 0.01); });
export function wayTo(from, to) {
  const P = [from, ...POSTS, to], cost = P.map((_, i) => (i ? Infinity : 0)), back = [], left = new Set(P.keys()), end = P.length - 1;
  while (left.size) { let i = -1; for (const k of left) if (i < 0 || cost[k] < cost[i]) i = k; if (cost[i] === Infinity || i === end) break; left.delete(i); for (const k of left) { const c = cost[i] + d(P[i], P[k]) + 0.4; if (c < cost[k] && free(P[i], P[k])) { cost[k] = c; back[k] = i; } } }
  if (cost[end] === Infinity) return [to]; const l = []; for (let i = end; i; i = back[i]) l.unshift(P[i]); return l;
}
