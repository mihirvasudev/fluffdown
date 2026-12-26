import { piece } from './pieces.js';
import { ball } from './avatar.js';
import { GIANT } from '../shared/arenaboss.js';
// The door to the pictures of the big ones. They are a file of their own (src/arenabig.js) which comes during the second wave, long before anybody needs it, so that the page itself opens faster.
// Should it be late, the rules go on: every warning is still on the ground, whoever is known looks as always, and whoever has no picture yet is drawn as soon as the file is there.
const bring = piece(() => import('./arenabig.js')); let art = null;
/** What the drawing code moves them like. */
export const AS = { 25: 10, 26: 4, 27: 6 };
/** Number 24 to 27, until the real ones come. Nobody sees these. */
export const LOOKS = () => [0, 1, 2, 3].map(() => (k) => k.add(ball(0.1, 4, 3), '#fff'));
/** The referee waits with somebody nobody could see yet (see `seen` in shared/arenaboss.js). */
const tells = (g, v) => { if (g.artV === v) return; g.artV = v; g.link?.send({ t: 'ev', e: { k: 'art', v } }); };
const got = (g) => {
  if (g.art_ === 2) return art; if (art && !g.art_) { g.art_ = 1; let i = 0; const next = () => { if (g.over || !g.F?.horde) return; if (i < 4) { art.wear(g.F.horde, 24 + i++); setTimeout(next, 60); } else { g.art_ = 2; tells(g, 1); const o = [...g.mon.values()].find((m) => m.kind === GIANT); if (o && !g.giant_) art.hooks.enter(g, o); } }; next(); }
  return null;
};
const load = (g) => { if (art || g.artT > g.T) return; g.artT = g.T + 6; bring().then((m) => { if (m) art = m; }); };
/** Without the pictures: what one has to know all the same. */
const PLAIN = {
  on_hand(g, m) { if (m.do === 'come') g.come_ = m; if (m.r) g.fx.ring(m.x, m.z, m.r, m.ms, '#ff3b2e', true); return true; },
  on_act(g, m) { const o = g.mon.get(m.id); if (o) o.act = m.n; return true; },
  on_trick(g, m) { for (let i = 0; i < m.l.length; i += 3) g.fx.ring(m.l[i], m.l[i + 1], m.r, m.l[i + 2], '#ff3b2e', true); return true; },
  on_back() { return true; }, on_knock() { return true; }, on_sit() { return undefined; }, on_die() { return undefined; },
  look() { return undefined; }, enter(g, o) { if (o.kind !== GIANT) return undefined; tells(g, 0); load(g); return true; }, pose(g, o) { return o.kind === GIANT ? true : undefined; }, close() {},
  begin(g) { if ((g.wave || 0) >= 2 || [...g.mon.values()].some((o) => o.k.boss)) load(g); },
};
export const hooks = Object.fromEntries(Object.entries(PLAIN).map(([n, f]) => [n, (g, ...x) => { const a = got(g); return (a?.hooks[n] || f)(g, ...x); }]));
hooks.tell = (g) => (g.duel ? {} : { art: g.art_ === 2 ? 1 : 0 });
