// Made-up players for YOUR TURN. Used by test/page.test.js and by tools/page-film.mjs. Pure: (state, memory, dt) gives the input.
import { input } from '../shared/page.js';
// Made-up players. Each gets the state, a memory of its own and dt, and answers with the input. None of them may ever get stuck.
const lift = (m, S, dt, { wait = 0.45, hold = 1.3 } = {}) => { // puts the hand up when something asks for it, and takes it down again
  const I = S.it, ask = S.folk.some((f) => f.s === 'ask' && f.ring > 0.1), want = (S.phase === 'open' && S.pt > 5) || (S.phase === 'play' && (I.mode === 'come' ? I.ring > 0.2 : I.mode === 'air' || ask || S.pt > 3)) || (S.phase === 'vista' && S.pt > 2.3) || S.phase === 'empty';
  if (m.up) { m.t += dt; if (S.phase === 'empty') return true; if (S.it.mode !== 'come' && (m.after = (m.after || 0) + dt) > hold) { m.up = false; m.t = 0; m.after = 0; m.rest = 0.5; } } else { m.rest = Math.max(0, (m.rest || 0) - dt); m.t = want && !m.rest && !S.fall.on ? (m.t || 0) + dt : 0; if (m.t > wait) { m.up = true; m.t = 0; m.after = 0; } } return !!m.up;
};
const wander = (S) => ({ yaw: Math.sin(S.t * 0.7) * 0.3, pitch: -0.15 + Math.sin(S.t * 0.5) * 0.08 });
/** Somebody who has never seen it: looks at one person after the other, waits to see what happens, understands the hand on the second page, is greedy with the parachute, is too late once, and on the empty page tries the old trick first. For the films. */
const human = (S, m, dt) => {
  const I = S.it, say = (x) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); }; m.n ??= 0; m.yaw ??= 0; m.pitch ??= -0.12; m.next = (m.next ?? 0) - dt; m.at = (m.at ?? 0) + dt; if (m.key !== `${S.phase}${S.step}`) { m.key = `${S.phase}${S.step}`; m.at = 0; m.did = 0; }
  if (m.next <= 0) { m.n++; m.next = 0.55 + say(m.n) * 0.7; let b = null, bd = 9; for (const f of S.folk) if (f.s === 'walk' || (f.s === 'ask' && f.ring)) { const d = Math.abs(Math.atan2(f.x - S.me.x, S.me.z - f.z) - m.yaw) + say(f.id + m.n) * 0.3 - (f.s === 'ask' ? 1 : 0); if (d < bd) { bd = d; b = f; } } m.ty = S.hush || !b ? 0 : Math.max(-0.42, Math.min(0.42, Math.atan2(b.x - S.me.x, S.me.z - b.z) + (say(m.n + 9) - 0.5) * 0.06)); m.tp = -0.13 + say(m.n + 4) * 0.05; }
  if (S.me.up && S.phase === 'play' && I.mode !== 'come') m.ty = m.ty * 0.97; const k = 1 - Math.exp(-dt * 7); m.yaw += ((m.ty ?? 0) - m.yaw) * k; m.pitch += ((m.tp ?? -0.12) - m.pitch) * k;
  const full = S.drop.gather >= 1, n = S.drop.n, up = () => { m.up = true; m.held = 0; }, off = () => { m.up = false; m.rest = 0.6; }; m.rest = Math.max(0, (m.rest || 0) - dt); m.held = (m.held || 0) + dt; const long = [0.35, 0.5, 0.45, 0.8, 1.3, 0.4, 0.7, 0.6, 0.5, 0.9][S.step] ?? 0.5;
  if (m.up) { if (S.phase === 'open' || S.phase === 'play') { if (S.me.tired || (full && I.mode !== 'come' && (m.over = (m.over || 0) + dt) > long)) { off(); m.over = 0; } } else if (S.phase === 'vista') { if (m.held > 2) off(); } else if (S.phase === 'empty') { if (!m.did && m.held > 1.1) { m.did = 1; off(); m.rest = 2.9; } } else if (S.phase !== 'land' || S.pt > 1.2) off(); }
  else if (!m.rest && !S.fall.on) {
    if (S.phase === 'open' && S.pt > 5.7) up(); else if (S.phase === 'play' && I.mode === 'come') { if (S.step !== 5 && I.ring > [0, 0.5, 0, 0.62, 0, 0, 0, 0.55, 0, 0.42][S.step]) up(); }
    else if (S.phase === 'play' && S.ink === 'blue' && (S.folk.some((f) => f.s === 'ask' && f.ring > 0.3) || (S.pt > 4.2 && n >= 4) || (I.mode === 'air' && I.t > 0.7))) up(); else if (S.phase === 'vista' && S.pt > 3.1) up(); else if (S.phase === 'empty' && S.pt > 3.1) up();
  }
  return { look: { yaw: m.yaw, pitch: m.pitch }, hand: !!m.up, shoot: false, clap: false };
};
export const PLAYERS = {
  human,
  normal: (S, m, dt) => ({ look: wander(S), hand: lift(m, S, dt) }),
  quick: (S, m, dt) => ({ look: wander(S), hand: lift(m, S, dt, { wait: 0.15, hold: 0.4 }), shoot: true }),
  slow: (S, m, dt) => ({ look: { yaw: Math.sin(S.t * 0.2) * 0.3, pitch: -0.1 }, hand: lift(m, S, dt, { wait: 1.6, hold: 2.8 }) }),
  nothing: () => input(),
  shooter: (S) => ({ look: wander(S), hand: false, shoot: true }),
  handup: (S) => ({ look: wander(S), hand: true }),
  thumb: (S, m, dt) => ({ look: null, hand: lift(m, S, dt, { wait: 0.6, hold: 1.1 }) }), // the thumb is on the button and never steers
  snail: (S, m, dt) => ({ look: null, hand: lift(m, S, dt, { wait: S.phase === 'play' && S.it.mode !== 'come' ? 5 : 1.8, hold: 4.6 }) }),
  fidget: (S) => ({ look: wander(S), hand: (S.t * 1.7) % 1 < 0.5, shoot: true, clap: true }),
};
