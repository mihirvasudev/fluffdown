// Where the parts of an evening against the zombies meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, EVENING, KNOWS } from '../shared/arena.js';
import { LONG } from '../shared/arenahit.js';
import { SPOTS, blocked, clear } from '../shared/fair.js';
import { spot } from '../src/arenalaw2.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function night(says, seed = 7) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T || 0 }); } }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true;
  says.forEach((m, i) => (m === 'bot' ? a.bot(i) : a.event(i, { k: 'm', v: KNOWS, n: EVENING.again, ...m }))); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  return { a, log, had: (k) => log.filter((m) => m.k === k), wait(ms) { t += ms; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) due.splice(i--, 1)[0][1](); }, tick(n) { while (n-- > 0 && !a.over) { this.wait(100); a.step(0.1); } } };
}
test('a longer reach and the extra figure: state, place and peace afterwards', () => {
  const s = night([{ n: EVENING.first }, 'bot']), { a } = s, p = a.p[0]; a.waves = () => {}; a.weird = () => {}; a.think = () => {}; a.step(0.1); a.wave = 1; a.mon.clear(); Object.assign(p, { x: 7, z: 18, yaw: 0, safe: 1e9 }); Object.assign(a.p[1], { x: 7, z: 4 });
  const m = a.spawn(0, [7, 12], undefined, { wait: 1, more: { box: 1 } }); m.apart = true; m.box = { n: 1, p, go: null, rest: 0, alone: 0, safe: 0 }; s.wait(2000); a.T += 2;
  a.event(0, { k: 'p', m: 'jab', s: 1, a: 0 }); s.wait(LONG.out + 1); assert.equal(s.had('unbox').length, 1); assert.equal(s.had('punch').at(-1).tock, m.id); assert.deepEqual(s.had('punch').at(-1).ids, []); assert.ok(!m.box); assert.ok(Math.abs(m.z - 12) < 0.01, 'the same place');
  s.wait(700); a.T += 0.7; a.event(0, { k: 'p', m: 'jab', s: 1, a: 0 }); assert.equal(s.had('punch').at(-1).far, undefined, 'not yet');
});

test('the place it picks has a free view', () => {
  const r = dice(3), open = [false, false]; let n = 0, hid = 0; while (n < 400) {
    const p = { x: -20 + 40 * r(), z: -18 + 40 * r(), yaw: 6 * r() }, q = { x: p.x + 4 * r() - 2, z: p.z + 4 * r() - 2 }, x = p.x + 16 * r() - 8, z = p.z + 16 * r() - 8; if (blocked(p.x, p.z, 0.4, open) || Math.hypot(q.x - p.x, q.z - p.z) < 0.9) continue; n++;
    const s = spot({ last_: {}, me: p, you: { tr: q }, open }, x, z), off = (o) => { const dx = s.x - p.x, dz = s.z - p.z, u = Math.max(0, Math.min(1, ((o.x - p.x) * dx + (o.z - p.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(p.x + dx * u - o.x, p.z + dz * u - o.z); };
    if (!clear(p.x, p.z, s.x, s.z, open) || off(q) < 0.6 || SPOTS.some((o) => o.k !== 'gate' && off(o) < 0.6)) hid++;
  } assert.ok(hid <= 12, `${hid} of ${n}`);
});
