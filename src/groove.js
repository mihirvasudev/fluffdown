import { restPose, setArm, movePose, MOVES } from '../shared/pose.js';
/** Everyone's resting dance: a little bounce, for menus and rooms. */
export function groove(beat, p = restPose()) { const s = Math.sin(beat * Math.PI), q = Math.abs(s); setArm(p, 0, 34 + 16 * s, 96 + 34 * s); setArm(p, 6, 34 - 16 * s, 96 - 34 * s); p[2] = p[8] = 0.25; p[5] = p[11] = 0.75; p[24] = s * 0.13; p[27] = -s * 0.12; p[31] = -0.1 * q; p[32] = p[33] = 1; return p; }
/** Winding up for move m: everything goes the other way first, down into the knees and into fists, and it trembles more and more. u: 0 to 1, how near the beat is. t: seconds, 0 for somebody who should not tremble. */
export function windUp(m, u, t, p = restPose()) {
  const M = MOVES[m], e = M[5] || {}, k = 0.35 + 0.65 * u, j = t ? Math.sin(t * 61) * 9 * u : 0;
  for (const [o, up, fore] of [[0, M[1], M[2]], [6, M[3], M[4]]]) { const high = fore > 100 || up > 100; setArm(p, o, high ? 34 + 12 * u + j : 58 - 10 * u + j, high ? -20 - 25 * u - j : 178 + 22 * u + j); p[o + 2] = 0.2; p[o + 5] = high ? 0.4 : 0.5; }
  p[24] = -(e.lean || 0) * 1.2 * k; p[27] = 0; p[29] = -0.25 * u; p[30] = -(e.x || 0) * 0.7 * k + (t ? Math.sin(t * 47) * 0.045 * u : 0); p[31] = -(0.35 + 0.6 * u); p[32] = p[33] = 1; return p;
}
/** Asleep on their feet: the arms hang, the head sinks to one side, never so far down that one cannot see the face, and every few seconds there is a small start. t: seconds. */
export function nod(t, p = restPose()) { const c = (t / 4.4) % 1, k = c < 0.86 ? (c / 0.86) ** 1.6 : 1 - (c - 0.86) / 0.14; setArm(p, 0, 9, 5 + 5 * k); setArm(p, 6, 9, 5 + 5 * k); p[24] = Math.sin(t * 0.7) * 0.2 + 0.16 * k; p[25] = 0.08 * k; p[27] = 0.18 + 0.34 * k; p[29] = -0.05 - 0.26 * k; p[31] = -0.22 - 0.3 * k; p[32] = p[33] = 0; return p; }
/** For move m written into p, without a new list every time. */
export const into = (p, m) => { p.fill(0); for (const o of [12, 15, 18, 21]) p[o + 1] = -1; return movePose(m, p); };
