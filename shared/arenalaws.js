// Which evening it is, and its settings. Rules only, the pictures are in src/arenalaws.js.
import { EVENING, KINDS } from './arena.js';
import * as law1 from './arenalaw1.js';
import * as law2 from './arenalaw2.js';

/** The order of the evenings after the first one, by number. A number without a file is left out. */
export const ORDER = [1, 2, 0];
/** Settings of evening 0. end: seconds, met: length of a list, soft: a factor. */
export const LONG = { last: 12, bosses: [8, 12], rest: 2, end: 7.5, met: 3, soft: 0.6 };
export const order = () => { const has = [true, !!law1.hooks?.waves, !!law2.hooks?.waves]; return ORDER.filter((n) => has[n]); };
/** The number for q (q = 1: the first one after the first evening). */
export const lawOf = (q, l = order()) => l[(q - 1) % l.length];
/** What a page says about it: a whole number from one up. Anything else counts as the first one, silence as silence. */
export const count = (q) => (q === undefined ? undefined : Number.isInteger(q) && q > 0 && q <= 1e6 ? q : 1);

export const hooks = {
  /** An ordinary step says nothing about it, and changes nothing. */
  says(a, p, e) { if (e.q === undefined) return; p.q = count(e.q); p.met = Array.isArray(e.b) ? e.b.filter((k) => Number.isInteger(k) && KINDS[k]?.boss).slice(-LONG.met) : []; },
  /** With two people the lower number counts. */
  evening(a, l) {
    if (!l.length || l.some((p) => !p.q || p.n === undefined || p.n === EVENING.first)) return undefined; const q = Math.min(...l.map((p) => p.q)), law = lawOf(q); a.night = q + 1; if (law) { a.law = law; a.short = true; return true; }
    a.jump(); a.last = LONG.last; const D = a.bosses, met = l.map((p) => p.met || []), age = (k) => Math.max(...met.map((m) => m.lastIndexOf(k) + 1 && 4 - (m.length - m.lastIndexOf(k)))); /* 3: the last one, 2: the one before, 0 or less: never or long ago */
    const [b, c] = [...D].sort((x, y) => Math.max(0, age(x)) - Math.max(0, age(y))); a.pair = [b, c]; return true;
  },
  dealt(a) { return a.night ? { law: a.law || 0, night: a.night, ...(a.law ? {} : { last: a.last }) } : {}; },
  /** Early in the evening falling has no lasting effect. */
  rise(a) { return a.pair && a.wave <= LONG.bosses[0] ? true : undefined; },
  ouch(a, p, dmg) { return a.pair && !p.bot && p.falls && a.wave <= LONG.bosses[0] ? dmg * LONG.soft : undefined; },
  boss(a, w) { const i = a.pair ? LONG.bosses.indexOf(w) : -1; return i < 0 ? undefined : a.pair[i]; },
  /** A pause after a large one. */
  fell(a, m) { if (a.pair && KINDS[m.kind].boss) a.pace = a.restT = Math.max(a.pace || 0, a.T + LONG.rest); },
  /** After the last wave the match waits for the page. */
  waves(a, T) {
    if (!a.pair) return undefined; if (!a.paired) { a.paired = true; const rest = a.bosses.filter((k) => !a.pair.includes(k)); a.bosses = [rest[0] ?? a.pair[0], ...a.pair, rest[1] ?? a.pair[0]]; }
    if (a.wave < a.last || a.left || a.mon.size || a.next) return undefined; for (const p of a.p) if (p.state === 1) a.stand(p); a.saved = true; a.next = Infinity; a.goo.length = 0; for (const p of a.p) p.safe = Infinity; a.ev({ k: 'saved', long: 1 }); a.after(LONG.end * 1000, () => a.end()); return true;
  },
};
