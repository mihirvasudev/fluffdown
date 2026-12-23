import { restPose, setArm } from '../shared/pose.js';
/** Everyone's resting dance: a little bounce, for menus and rooms. */
export function groove(beat, p = restPose()) { const s = Math.sin(beat * Math.PI), q = Math.abs(s); setArm(p, 0, 34 + 16 * s, 96 + 34 * s); setArm(p, 6, 34 - 16 * s, 96 - 34 * s); p[2] = p[8] = 0.25; p[5] = p[11] = 0.75; p[24] = s * 0.13; p[27] = -s * 0.12; p[31] = -0.1 * q; p[32] = p[33] = 1; return p; }
