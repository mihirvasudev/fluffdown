// The music follows the danger, and the phone in your hands does too. Nothing here knows anything the screen does not show.
import { buzz } from './phone.js';
import { S as run } from './arenarun.js';
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
/** far: whoever is nearer counts. full: so many right in front of you are as bad as it gets. up, down: how fast it follows. before: seconds before a big one that belong to the silence. longest: it never lasts longer. */
export const BEAT = { far: 9, full: 5, up: 1.6, down: 0.45, before: 4.5, longest: 9 };
/** One pattern each: somebody splatted, a hit you took is in on_ouch, somebody big falls. */
export const FEEL = { splat: 12, boss: [70, 50, 70, 50, 220], pick: [20, 40, 30] };
/** 0: nothing to fear, 1: as bad as it gets. l: how far away they are. */
export function danger(l, hp, boss, wave) { let n = 0; for (const d of l) n += cl((BEAT.far - d) / 7, 0, 1); return cl(0.12 + 0.55 * Math.min(1, n / BEAT.full) + (hp < 0.4 ? 0.25 : 0) + (boss ? 0.3 : 0) + Math.min(0.12, wave * 0.008), 0, 1); }
export const hooks = {
  open(g) { g.beat_ = { v: 0.2, t: 0, hush: -99 }; },
  did_wave(g, m) { if (m.boss) g.beat_.hush = g.T; },
  born(g, o) { if (o.k.boss) g.beat_.hush = -99; },
  on_die(g, m) { if (g.who(m.who) || m.who < 0) { if (g.mon.get(m.id)?.k.boss) buzz(FEEL.boss); return undefined; } buzz(g.mon.get(m.id)?.k.boss ? FEEL.boss : FEEL.splat); return undefined; },
  screen(g, dt) {
    const b = g.beat_, T = g.T; if (!b || g.over) return; if ((b.t -= dt) > 0) return; b.t = 0.2; const l = []; let boss = false; for (const o of g.mon.values()) { if (o.k.boss) boss = true; l.push(Math.hypot(o.vx - g.me.x, o.vz - g.me.z)); }
    const s = run(g), rest = !!s.till, big = rest && s.till - T < BEAT.before && s.l?.[g.wave - (s.from || 0)]?.className.includes('b'), quiet = big || T - b.hush < BEAT.longest, want = rest ? 0 : danger(l, g.me.hp / g.me.max, boss, g.wave); b.v += (want - b.v) * (1 - Math.exp(-0.2 * (want > b.v ? BEAT.up : BEAT.down))); g.app.audio.mood?.(quiet ? -1 : b.v);
  },
  curtain(g) { g.app.audio.mood?.(null); },
  close(g) { g.app.audio.mood?.(null); },
};
