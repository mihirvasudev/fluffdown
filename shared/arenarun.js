// The one long night: everybody gets all the waves, with everything in them, and the two special kinds of night are waves of it. Rules only, the pictures are in src/arenarun.js.
// From the page: 'm' with w: 1 = this page knows the long night (one that does not say so gets what it always got), 'go' = I am ready for the next wave.
// To the page: 'dealt' has full: 1, bosses: their waves, last: the last wave. 'clear' carries ms until the next wave, 'ready' {who, ms}: somebody is ready, so long it takes now. 'law' {n}: from here on this is that special kind (0: no longer).
import { BOSS_WAVES, EVENING, KINDS, LAST_WAVE } from './arena.js';
import { LONG } from './arenalaws.js';
import { first } from './arenahooks.js';
import { later } from './arenaon.js';
import { clear } from './fair.js';
/**
 * laws: which wave is which special kind. first, usual, boss: seconds until the next wave after the first one, an ordinary one and a boss. soon: so long after everybody is ready.
 * fall: seconds that belong to whoever fell last, before the last picture; still: after the other bosses nobody new comes for so long. stand: the ordinary ones wait for their turn so far away and strike with a leap, so that you see their faces and not their buttons. near, most, ring: not nearer to you than that, and never more than so many within the ring. long: if nobody of the last few has gone for so many seconds, they stop hiding and guarding. mate: how much of a hit reaches the robot friend: he is there to get you up again, and a fall is a scare and not the end. most1: one single hit never takes more than this share of a whole life, so nobody falls out of the blue. alone: everybody who plays is out and only the friend still stands: so many seconds until the night is over, with a boss about (he leaves the last blow to you) and otherwise. up: whoever lies out in a special wave gets up after so many seconds.
 */
export const NIGHT = { laws: { 6: 1, 10: 2 }, first: 15, usual: 18, boss: 24, soon: 1.2, fall: 4.5, still: 2.5, long: 35, mate: 0.06, most1: 0.95, alone: [6, 90], stand: 2.3, near: 2, most: 3, ring: 3.2, wide: 1.4, up: 7 };
/** How much a hit hurts in which wave: gently while everything is new, and from the middle of the night on so hard that nobody can afford to be hit twice in a row (one hit alone is never the end, see most1). The same for everybody, however well they play. */
export const HURT = [[4, 0.7], [7, 1.3], [9, 2.1], [10, 2.6], [12, 7], [13, 10], [15, 28]], danger = (w) => (w > LAST_WAVE ? AFTER.hurt + AFTER.more * (w - LAST_WAVE) : slope(HURT, w));
/** The later numbers. hurt, more: how much a hit hurts, and so much more each wave; tough, up: the same for how much they take; many: how many come. */
export const AFTER = { hurt: 4, more: 0.7, tough: 2, up: 0.12, many: 1.6 };
/** How much more the ordinary ones take, and how many more there are, [wave, times], in between it slides. Most in the middle: by then everybody has a good blaster, and a wave of a quarter of a minute is over before anybody in it has done what he came for. */
export const TOUGH = [[3, 1], [5, 1.4], [7, 1.6], [9, 1.8], [11, 2.7], [13, 3.5], [15, 5.6]], MANY = [[2, 1], [4, 1.6], [7, 2], [9, 1.8], [11, 2.8], [13, 2], [14, 3.4], [15, 3.6]];
export function slope(l, w) { const i = l.findIndex(([n]) => n >= w); if (i < 0) return l.at(-1)[1]; if (!i) return l[0][1]; const [a, b] = l[i - 1], [c, d] = l[i]; return b + (d - b) * (w - a) / (c - a); }
export const tough = (w) => (w > LAST_WAVE ? AFTER.tough + AFTER.up * (w - LAST_WAVE) : slope(TOUGH, w)), many = (a, n) => (!a.full ? n : a.wave > LAST_WAVE ? later(a, n * AFTER.many) : a.plan[a.wave] !== 'boss' ? Math.round(n * slope(MANY, a.wave)) : n);
/** So many are about at least while a wave still has some to send: a few to begin with, later you have to choose whom to take first. In a boss wave he is enough. */
export const about = (a) => (a.wave < 4 || a.plan[a.wave] === 'boss' ? 2 : Math.min(5, a.wave - 1));
/** Seconds since this special wave (or, outside the long night, the match) began. */
export const clock = (a) => a.T - (a.lawT || 0);
/** The special wave is won: after so many seconds the ordinary rules are back. Outside the long night that is the end. */
export function over(a, secs) { if (!a.full) { a.bow(); return true; } a.lawEnd ??= a.T + secs; if (a.T < a.lawEnd) return true; plain(a); return undefined; }
function plain(a) { sweep(a); a.law = 0; a.pl = a.sw = a.lawEnd = null; a.lawT = 0; a.left = 0; a.ev({ k: 'law', n: 0 }); }
/** Whoever is still about goes, too. */
function sweep(a) { a.goo.length = 0; for (const m of [...a.mon.values()]) { a.mon.delete(m.id); a.ev({ k: 'die', id: m.id, who: -1, head: 0, pay: 0, how: 3 }); } }
/** An arm's length is as near as they come, and behind the first few the others wait their turn: there is always a gap to walk through, and a picture to look at. */
function elbow(a) {
  const more = a.on(1) ? NIGHT.wide : 0; // with big heads they need more room, or nobody sees anything
  for (const p of a.p) {
    if (p.bot || p.state) continue; const l = []; for (const m of a.mon.values()) { const k = KINDS[m.kind]; if (k.boss || k.part || m.star || m.pile || m.bulk || m.box || m.dash || m.jump_ || m.air || m.hold > 0 || m.wait > 0) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < NIGHT.ring + more) l.push([d, m]); }
    l.sort((x, y) => x[0] - y[0]).forEach(([d, m], i) => { const want = more + (i < NIGHT.most ? (KINDS[m.kind].boom ? 1.3 : NIGHT.near) : NIGHT.ring); if (d < want) a.retreat(m, (p.x - m.x) / (d || 1), (p.z - m.z) / (d || 1), Math.min(0.35, want - d), 0.36); });
  }
}
/** No wave ever gets stuck: the last ones put their guard down and come to where you can see them. */
function hurry(a) {
  const T = a.T, l = [...a.mon.values()]; if (a.left || a.law || !l.length || l.length > 4 || l.length !== a.hurryN || l.some((m) => KINDS[m.kind].boss || m.star)) { a.hurryN = l.length; a.hurryT = T; return; } if (T < a.hurryT + NIGHT.long) return; a.hurryT = T; const p = a.real()[0]; if (!p) return;
  for (const m of l) { m.free = T + 12; if (clear(p.x, p.z, m.x, m.z, a.open) && Math.hypot(p.x - m.x, p.z - m.z) < 14) continue; const at = a.sight(p, 6, 9); if (at) { m.x = at[0]; m.z = at[1]; m.wait = 0.8; a.ev({ k: 'blink', id: m.id, x: Math.round(m.x * 100) / 100, z: Math.round(m.z * 100) / 100 }); } }
}
export const hooks = {
  ouch(a, p, dmg) { return !a.full ? undefined : p.bot && a.mate(p) ? dmg * NIGHT.mate : Math.min(dmg, NIGHT.most1 * p.max / danger(a.wave)); },
  says(a, p, e) { if (e.w === 1) p.run = true; },
  full(a, l) { a.full = true; a.short = false; a.last = LAST_WAVE; a.special = l.every((p) => p.run); if (a.special) for (const w in NIGHT.laws) a.plan[w] = 'law'; if (l.some((p) => p.n === EVENING.late)) a.jump(); },
  dealt(a) { return a.full ? { full: 1, bosses: BOSS_WAVES, last: a.last } : {}; },
  begin(a, w) { if (!a.full) return; for (const p of a.p) p.go = 0; if (a.plan[w] === 'law') { a.law = (a.laws || NIGHT.laws)[w]; a.lawT = a.T; a.pl = a.sw = a.lawEnd = null; a.left = 1; a.pace = a.T + 9; a.ev({ k: 'law', n: a.law }); } },
  pause(a, w) { return !a.full ? undefined : w === 1 ? NIGHT.first : a.plan[w] === 'boss' ? (a.old(4) ? NIGHT.usual + 2 : NIGHT.boss) : NIGHT.usual; },
  ready(a, p) { if (!a.full || !a.next || a.next === Infinity || p.bot || p.go === a.wave) return; p.go = a.wave; if (a.p.every((q) => q.bot || q.go === a.wave)) a.next = Math.min(a.next, a.T + NIGHT.soon); a.ev({ k: 'ready', who: p.i, ms: Math.round((a.next - a.T) * 1000) }); },
  fell(a, m) {
    if (!a.full || !KINDS[m.kind].boss) return; a.pace = a.restT = Math.max(a.pace || 0, a.T + NIGHT.still); if (a.wave < a.last || [...a.mon.values()].some((o) => KINDS[o.kind].boss)) return; a.left = 0; a.fallT = a.T; sweep(a); // the last one of all: this moment is his alone
  },
  waves(a, T) {
    if (!a.full || a.wave < a.last || a.left || a.mon.size || a.next) return undefined; for (const p of a.p) { if (p.state) a.stand(p); p.safe = Infinity; } a.next = Infinity; a.goo.length = 0; const ms = Math.max(0.8, (a.fallT ?? -99) + NIGHT.fall - T) * 1000; a.saved = true; a.after(ms, () => a.ev({ k: 'saved', long: 1 })); a.after(ms + LONG.end * 1000, () => first('dawn', a) || a.end()); return true;
  },
  step(a) {
    if (!a.full) return; elbow(a); hurry(a); if (a.law || (a.saved && !a.went) || a.p.some((p) => !p.bot && p.state !== 2)) a.outT = a.T; else if (a.T - (a.outT ?? a.T) > NIGHT.alone[[...a.mon.values()].some((m) => KINDS[m.kind].boss) ? 0 : 1]) return a.end();
    if (a.law) for (const p of a.p) { if (p.state !== 2) p.lies = a.T; else if (a.T - (p.lies ?? a.T) > NIGHT.up) a.stand(p); } },
  stand(a, m) { const k = KINDS[m.kind]; return a.full && !k.boss && !k.part && !k.spit && !k.boom && !m.mini ? NIGHT.stand + (a.on(1) ? NIGHT.wide : 0) : undefined; },
  over(a) { if (a.full && a.law) { a.law = 0; a.ev({ k: 'law', n: 0 }); } return {}; },
};
