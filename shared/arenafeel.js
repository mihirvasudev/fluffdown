// How the long night feels: the friend walks to the first shop and waits there, new ideas come alone first, who got you down, and a risk that pays. Rules only, the pictures are in src/arenafeel.js.
// To the page: 'lead' {who, i} the friend is on his way to shop i (-1: he is done), 'down' has by: {kind, x, z} (kind is missing if it was something on the ground), 'die' has heal: so much life came back.
import { KINDS, THIEF } from './arena.js';
import { SPOTS, blocked, clear, downhill, field } from './fair.js';
import { mind, run } from './arenafriend.js';
/** ahead: so far in front of you he waits for you to follow, back: and goes on when you are this near, v: metres a second, side: he stands so far beside the counter, till: up to this wave he offers it. */
export const LEAD = { ahead: 6, back: 4.5, v: 4.4, side: 1.7, off: 1.3, till: 3 };
/** The first one with a new idea: so much of his damage counts, and for so many seconds he has you to himself. mixed: from the wave after that on he is one of many; until then at most this many of them. */
export const LESSON = { hurts: 0.4, secs: 7, mixed: 2 };
/** Little life (share of all) and somebody splatted this near to you (metres): so much comes back, and never above `top`. */
export const RISK = { life: 0.4, near: 3.2, heal: 9, top: 0.5 };
const r2 = (v) => Math.round(v * 50) / 50;

/** The shop he shows: the nearest blaster on the wall that you can pay and reach. */
export function shop(a, o) { let b = -1, bd = 1e9; SPOTS.forEach((s, i) => { if (s.k !== 'gun' || s.cost > o.cash || o.guns.some((g) => g.g === s.g) || (s.z < -0.9 && !(s.x < 0 ? a.open[0] : a.open[1]))) return; const d = Math.hypot(s.x - o.x, s.z - o.z); if (d < bd) { bd = d; b = i; } }); return b; }
/** Where he stands there: beside the counter, never in front of it. */
function beside(a, i) { const s = SPOTS[i], ux = -Math.sign(Math.abs(s.x) > Math.abs(s.z) ? s.x : 0), uz = -Math.sign(Math.abs(s.x) > Math.abs(s.z) ? 0 : s.z); for (const k of [1, -1]) for (const off of [LEAD.off, 1.8, 2.4]) { const x = s.x + ux * off + uz * k * LEAD.side, z = s.z + uz * off + ux * k * LEAD.side; if (!blocked(x, z, 0.45, a.open)) return [x, z]; } return null; }
function done(a, p) { if (!a.guide) return; a.guide = null; p.mind = null; a.ev({ k: 'lead', who: p.i, i: -1 }); }

/** May m be one with idea n now? The first one is alone with it, and in his wave there are only a few. */
export function may(a, n, m) { if (!a.full) return true; const s = (a.school ||= {})[n]; if (!s) return true; if (a.mon.has(s.id) && a.T < s.t + LESSON.secs) return false; if (a.wave > s.w) return true; let k = 0; for (const o of a.mon.values()) if (o !== m && o.will === n) k++; return k < LESSON.mixed; }
/** Nobody has shown this idea yet tonight. */
export const fresh = (a, n) => !!a.full && !a.school?.[n];
export function taught(a, n, m) { if (!a.full || a.school?.[n]) return; (a.school ||= {})[n] = { id: m.id, t: a.T, w: a.wave }; m.easy = true; }
/** Somebody is just showing something new: the others let him. */
export function lesson(a, m) { if (!a.full || m.easy || !a.school) return false; for (const n in a.school) { const s = a.school[n]; if (a.wave === s.w && a.T < s.t + LESSON.secs && a.mon.has(s.id)) return true; } return false; }

export const hooks = {
  mate(a, p, o, foe, dt) {
    if (!a.full || a.old(4)) return undefined; const brk = a.next && a.next !== Infinity && a.wave <= LEAD.till && ![...a.mon.values()].some((m) => m.kind !== THIEF && !m.box) /* a thief or a parcel is no reason to stop */, own = o.bought; /* a present does not count */ if (own) a.guided = true;
    if (!brk || own || p.state || o.state || (a.guided && !a.guide)) { done(a, p); return undefined; }
    if (!a.guide) { const i = shop(a, o), to = i < 0 ? null : beside(a, i); if (!to) return undefined; a.guide = { i, to, f: field(to[0], to[1], a.open) }; a.ev({ k: 'lead', who: p.i, i }); }
    const L = a.guide, f = mind(p, o), d = Math.hypot(L.to[0] - p.x, L.to[1] - p.z), gap = Math.hypot(o.x - p.x, o.z - p.z), mine = Math.hypot(L.to[0] - o.x, L.to[1] - o.z);
    if (L.wait ? gap > LEAD.back && d < mine : gap > LEAD.ahead && d < mine) L.wait = true; else L.wait = false;
    if (L.wait && gap > LEAD.ahead + 0.6) { const [ux, uz] = downhill(a.fields[o.i], p.x, p.z); run(p, f, p.x + ux, p.z + uz, LEAD.v, dt, a.open); return true; } // too far away to be followed: he comes and gets you
    if (d > 0.35 && !L.wait) {
      let [ux, uz] = d < 1.6 && clear(p.x, p.z, ...L.to, a.open) ? [(L.to[0] - p.x) / d, (L.to[1] - p.z) / d] : downhill(L.f, p.x, p.z);
      if (gap < 2.4 && mine > 2.4 && (ux * (o.x - p.x) + uz * (o.z - p.z)) / gap > 0.5) { const s = ux * (o.z - p.z) - uz * (o.x - p.x) > 0 ? -1.1 : 1.1, c = Math.cos(s), k = Math.sin(s); [ux, uz] = [ux * c - uz * k, ux * k + uz * c]; } // you stand in his way: round you, not through your picture
      run(p, f, p.x + ux, p.z + uz, LEAD.v, dt, a.open);
    } else p.yaw = Math.atan2(-(o.x - p.x), -(o.z - p.z)); // he waits, and looks at you
    return true;
  },
  ouch(a, p, dmg, by) { return a.full && by?.easy ? dmg * LESSON.hurts : undefined; },
  felled(a, p, by) { return a.full && by ? { by: { ...(KINDS[by.kind] ? { kind: by.kind, id: by.id } : {}), x: r2(by.x ?? p.x), z: r2(by.z ?? p.z) } } : {}; },
  gone(a, m, p) {
    if (!a.full || p.bot || p.state || p.hp >= p.max * RISK.life || Math.hypot(m.x - p.x, m.z - p.z) > RISK.near) return {}; const was = p.hp; p.hp = Math.min(p.max * RISK.top, p.hp + RISK.heal); return { heal: Math.round(p.hp - was) };
  },
};
