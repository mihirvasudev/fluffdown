// After somebody big is gone everybody chooses one of three. Each of them changes what you do, not only a number. Rules only, the pictures are in src/arenapick.js.
// To the page: 'pick' {of: three numbers, ms} only to whoever chooses, 'picked' {who, n, by: 1 if chance had to}, 'feat' {n, who, x, z, id} one of them has just done something. From the page: 'pick' {n}.
import { KINDS, waveHp } from './arena.js';
import { BOX } from './arenaboss.js';
/** secs: so long there is to choose. The numbers of each one are where it is used; the boots reach as far as the arm's length everybody keeps (NIGHT.near). */
export const PICK = { secs: 20, hop: { far: 5, share: 0.5, every: 0.25 }, pop: { r: 2.6, dmg: 22, hp: 0.3 }, boots: { reach: 1.75, push: 3.2, v: 2.2, again: 1.6, dmg: 14, hp: 0.12 }, boom: { r: 4.4, push: 4, dmg: 24, hp: 0.35 }, last: { r: 2.7, secs: 0.8 }, arm: 2, near: 3.8, sharp: 2, up: { r: 5, push: 4.2 } };
/** The order is the number the page hears. */
export const PICKS = [
  { id: 'hop', name: 'Bouncy shots', say: 'Your shots hop on to a second one' }, { id: 'pop', name: 'Popcorn', say: 'Splat one and it pops, right among the others' },
  { id: 'boots', name: 'Big boots', say: 'Run into them and they fly' }, { id: 'boom', name: 'Duck and boom', say: 'Duck a blow and all around you are blown away' },
  { id: 'last', name: 'Grand finale', say: 'The last shot of every load is a giant one' }, { id: 'arm', name: 'Long arms', say: 'Your punch reaches twice as far' },
  { id: 'near', name: 'Nose to nose', say: 'Shots from close up count double' }, { id: 'up', name: 'Rubber legs', say: 'Once a wave you bounce straight back up' },
];
export const HOP = 0, POP = 1, BOOTS = 2, BOOM = 3, LAST = 4, ARM = 5, NEAR = 6, UP = 7;
const has = (p, n) => !p.bot && !!p.picks?.includes(n), r2 = (v) => Math.round(v * 50) / 50, w = (a) => waveHp(a.wave || 1), small = (m) => !KINDS[m.kind].boss && !KINDS[m.kind].part && !m.pile && !m.bulk && !m.box;
/** Whoever hides in a box has to be found: nothing that jumps on by itself gives him away. */
const hides = (m) => m.hide > 0 || m.kind === BOX;
const trick = (a, n, p, x = p.x, z = p.z) => a.ev({ k: 'feat', n, who: p.i, x: r2(x), z: r2(z) });
/** Everybody small within r flies away from p. */
function blow(a, p, r, push, dmg) { for (const m of [...a.mon.values()]) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.1; if (d > r || m.wait > 0 || !a.feels(p.x, p.z, m)) continue; if (small(m)) { a.shoveOff(m, dx / d, dz / d, push); m.dizzy = a.T + 1.5; } m.dir = [dx / d, dz / d]; if (dmg) a.hit(m, dmg, p, false); } }
function take(a, p, n, by) { p.offer = null; (p.picks ||= []).push(n); a.ev({ k: 'picked', who: p.i, n, ...(by ? { by: 1 } : {}) }); }
/** Three he does not have yet. */
export function three(a, p) { const l = PICKS.map((_, i) => i).filter((n) => !p.picks?.includes(n)); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(a.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, 3); }
const chance = (a, p) => take(a, p, p.offer.of[Math.floor(a.rand() * p.offer.of.length)], true);

export const hooks = {
  clear(a, n) { if (!a.full || a.old(4) || a.plan[n] !== 'boss') return; for (const p of a.p) { if (p.bot) continue; const of = three(a, p); if (!of.length) continue; p.offer = { of, till: a.T + PICK.secs }; a.send(p.i, { t: 'ev', k: 'pick', of, ms: PICK.secs * 1000 }); } },
  told(a, p, e) { if (e.k === 'pick' && p.offer?.of.includes(e.n)) take(a, p, e.n); },
  begin(a) { for (const p of a.p) if (p.offer) p.bot ? (p.offer = null) : chance(a, p); },
  step(a, dt) {
    if (!a.full) return; const T = a.T; for (const p of a.p) {
      if (p.bot) { p.offer = null; continue; } if (p.offer && T >= p.offer.till) chance(a, p); if (!p.picks) continue;
      if (p.state === 1 && has(p, UP) && p.upW !== a.wave && T - (p.hurtAt ?? T) > 0.7) { p.upW = a.wave; a.stand(p); a.how = 1; trick(a, UP, p); blow(a, p, PICK.up.r, PICK.up.push, 0); }
      if (has(p, BOOTS)) { const B = PICK.boots, [x, z] = p.boot || [p.x, p.z], v = Math.hypot(p.x - x, p.z - z) / (dt || 0.1); p.boot = [p.x, p.z]; if (p.state || v < B.v) continue; const ux = (p.x - x) / (v * dt), uz = (p.z - z) / (v * dt);
        for (const m of [...a.mon.values()]) { const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 0.1; if (d > B.reach + KINDS[m.kind].r || !small(m) || m.wait > 0 || T < (m.bootT || 0) || (dx * ux + dz * uz) / d < 0.2) continue; m.bootT = T + B.again; a.how = 1; a.shoveOff(m, dx / d, dz / d, B.push); m.dizzy = T + 1; m.dir = [dx / d, dz / d]; trick(a, BOOTS, p, m.x, m.z); a.hit(m, B.dmg + w(a) * B.hp, p, false); } }
    }
  },
  /** What a shot from this near counts. */
  sharp(a, p, d) { return has(p, NEAR) && d < PICK.near ? PICK.sharp : undefined; },
  arm(a, p) { return has(p, ARM) ? PICK.arm : undefined; },
  dodged(a, p) { if (!has(p, BOOM)) return; trick(a, BOOM, p); a.how = 1; blow(a, p, PICK.boom.r, PICK.boom.push, PICK.boom.dmg + w(a) * PICK.boom.hp); },
  shot(a, p, s) {
    if (p.bot || !p.picks) return; const T = a.T, at = s.m ? [s.m.x, s.m.z] : s.spot;
    if (s.load && at && has(p, LAST)) { trick(a, LAST, p, at[0], at[1]); a.how = 0; a.splash(p, at[0], at[1], PICK.last.r, s.g.dmg * s.g.rate * PICK.last.secs * (s.up ? 2.4 : 1)); }
    if (s.m && has(p, HOP) && T >= (p.hopT || 0)) { let b = null, bd = PICK.hop.far; for (const o of a.mon.values()) { const d = Math.hypot(o.x - s.m.x, o.z - s.m.z); if (o !== s.m && !hides(o) && o.wait <= 0 && d < bd && a.feels(s.m.x, s.m.z, o)) { bd = d; b = o; } } if (!b) return; p.hopT = T + PICK.hop.every; const n = Math.max(1, s.g.rate * PICK.hop.every); a.ev({ k: 'zip', who: p.i, b: 0, ids: [s.m.id, b.id] }); a.how = 0; a.hit(b, s.pow * PICK.hop.share * n, p, 0); }
  },
  fell(a, m, p) { if (!p || !has(p, POP) || KINDS[m.kind].part || a.law) return; const { x, z } = m; a.after(120, () => { if (a.over || [...a.mon.values()].some(hides)) return; a.how = 3; trick(a, POP, p, x, z); a.splash(p, x, z, PICK.pop.r, PICK.pop.dmg + w(a) * PICK.pop.hp); }); },
};
