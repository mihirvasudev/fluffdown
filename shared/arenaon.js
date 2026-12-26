// What comes after the plan, and a robot who jumps in for somebody who has gone. Rules only, the pictures are in src/arenaon.js.
// To the page: 'bed' {ms, end} a question, with what 'end' would say; 'stay' {who} one answer; 'on' {n} the number of the wave before; 'sub' {who} a robot sits there now.
// From the page: 'bed' {n: 1 or 0}. A page that does not know the question (see KNOWS) gets what it always got.
import { KINDS, LAST_WAVE, THEMES } from './arena.js';
import { GIANT } from './arenaboss.js';
import { living } from './arenamini.js';
import { NIGHT } from './arenarun.js';
/** Numbers for it. wait, breath, second, mini: seconds. hp, secs: for the big ones. more, most: how many. big, third, alone: who comes along, and when. */
export const ON = { wait: 45, breath: 3, second: 11, mini: 5, hp: 13, secs: 44, more: 0.04, most: 85, big: 10, third: 3, alone: 15 };
/** The kinds, over and over. */
export const STRING = ['party', 'mini', 'law', 'party', 'boss'];
/** Which place, from 0, and which round, from 1. */
export const place = (w) => (w - LAST_WAVE - 1) % STRING.length, lap = (w) => Math.floor((w - LAST_WAVE - 1) / STRING.length) + 1;
export const later = (a, n) => (a.plan[a.wave] === 'boss' ? ON.big + 2 * lap(a.wave) : Math.round(Math.min(ON.most, n * (1 + ON.more * (a.wave - LAST_WAVE)))));

const mix = (a, l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(a.rand() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Dealt like cards: nothing twice before everything has been. */
function pair(a) { const D = a.duos ||= []; if (!D.length) { const l = [4, 6, 7, 8]; l.forEach((x, i) => l.slice(i + 1).forEach((y) => D.push(mix(a, [x, y])))); a.duos = mix(a, D); } return a.duos.shift(); }
function goOn(a) {
  a.dusk = null; a.went = true; a.last = Infinity; const n = a.wave, two = mix(a, Object.values(NIGHT.laws)); a.laws = { ...NIGHT.laws }; for (let w = LAST_WAVE + 1; w <= LAST_WAVE + 200; w++) { a.plan[w] = STRING[place(w)]; if (a.plan[w] === 'law') { if (a.special) a.laws[w] = two[lap(w) % two.length]; else a.plan[w] = 'party'; } }
  for (const p of a.p) { if (p.state) a.stand(p); p.hp = p.max; p.safe = a.T + ON.breath; } a.left = 0; a.next = 0; a.ev({ k: 'on', n });
}
const minis = (w) => (place(w) === 1 ? (lap(w) >= ON.third ? 3 : 2) : place(w) === 3 ? 1 : 0); // none together with the big ones

export const hooks = {
  /** The question. */
  dawn(a) { if (!a.full || a.went || a.p.every((p) => p.bot) || a.old(4)) return undefined; a.dusk = true; for (const p of a.p) p.stay = !!p.bot; a.ev({ k: 'bed', ms: ON.wait * 1000, end: a.sum() }); a.after(ON.wait * 1000, () => { if (a.dusk) a.end(); }); return true; },
  told(a, p, e) { if (e.k !== 'bed' || !a.dusk || p.bot) return; if (e.n !== 1) return void a.end(); if (p.stay) return; p.stay = true; a.ev({ k: 'stay', who: p.i }); if (a.p.every((q) => q.stay)) goOn(a); },
  /** Somebody has gone: then the question is answered for both. */
  takes(a, i) { const p = a.p[i]; if (!a.full || a.dusk || p.bot || a.p[1 - i].bot) return undefined; a.bot(i); p.mind = null; p.safe = Math.max(p.safe || 0, a.T + 2); p.sub = true; a.ev({ k: 'sub', who: i }); return true; },
  boss(a, w) { if (!a.went || w <= LAST_WAVE) return undefined; if (w % ON.alone === 0 && a.bosses.includes(GIANT)) { a.second = 0; return GIANT; } const [one, two] = pair(a); a.second = two; return one; },
  chief(a, k, w) { return a.went && w > LAST_WAVE ? { hp: ON.hp * (KINDS[k].frost ? 1.2 : 1), long: ON.secs } : {}; },
  begin(a, w) { if (!a.went || w <= LAST_WAVE) return; a.more = minis(w) - (a.plan[w] === 'mini' ? 1 : 0); a.moreT = a.T + 2; if (a.party && a.theme === THEMES[0]) a.left = Math.round(a.left * 0.85); },
  step(a) {
    if (!a.went || a.next || a.wave <= LAST_WAVE) return; const T = a.T;
    if (a.second && T > a.waveT + ON.second) { const k = a.second, l = a.real(), p = l[Math.floor(a.rand() * l.length)]; a.second = 0; a.pace = Math.max(a.pace || 0, T + 5); a.spawn(k, a.sight(p, 8, 13, 1.7), undefined, { ...hooks.chief(a, k, a.wave), wait: 3 }); }
    if (!(a.more > 0) || a.mini) return; if (living(a)) { a.moreT = T + ON.mini; if (a.left <= 1) { a.left = 1; a.pace = Math.max(a.pace || 0, T + 0.4); } return; } // never two at once, and a place is kept for the next one
    if (a.left < 1) a.left = 1; if (T > a.moreT) { a.more--; a.mini = true; } else if (a.left === 1) a.pace = Math.max(a.pace || 0, T + 0.4);
  },
  over(a) { return a.went ? { on: 1 } : {}; },
};
