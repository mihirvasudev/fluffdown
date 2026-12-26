// Where the parts of a zombie night join the referee (shared/arena.js). Each part is a file of its own with `export const hooks = { name(a, ...) {} }`; a is the referee. A part that has nothing to say about something leaves the name out.
// Everything is looked up when it is first asked for, never while the files are loading: the parts import from shared/arena.js and are imported by it. So nothing at the top of a part may use what it imports from there.
import * as laws from './arenalaws.js';
import * as law1 from './arenalaw1.js';
import * as law2 from './arenalaw2.js';
import * as view from './arenaview.js';
import * as hit from './arenahit.js';
import * as run from './arenarun.js';

/** Builds the two askers. nights: the parts that only count in their own night (number in `law`), parts: the ones that always count. The night is asked first. */
export function askers(nights, parts) {
  const by = {}, list = (n) => (by[n] ||= { p: parts.map((m) => m.hooks?.[n]).filter(Boolean), l: nights.map((m) => m?.hooks?.[n]) }), off = (a) => a.duel || a.train;
  /** The first answer that is not undefined. */
  const first = (n, a, ...x) => { if (off(a)) return undefined; const q = list(n), f = a.law && q.l[a.law]; if (f) { const r = f(a, ...x); if (r !== undefined) return r; } for (const g of q.p) { const r = g(a, ...x); if (r !== undefined) return r; } return undefined; };
  /** Tell everybody. */
  const all = (n, a, ...x) => { if (off(a)) return; const q = list(n), f = a.law && q.l[a.law]; if (f) f(a, ...x); for (const g of q.p) g(a, ...x); };
  /** Everybody may add fields to a message. */
  const gather = (n, a, ...x) => { if (off(a)) return {}; const q = list(n), f = a.law && q.l[a.law]; return Object.assign({}, f && f(a, ...x), ...q.p.map((g) => g(a, ...x))); };
  return { first, all, gather };
}
let ask = null; const A = () => ask ||= askers([null, law1, law2], [laws, view, hit, run]);
export const first = (...x) => A().first(...x), all = (...x) => A().all(...x), gather = (...x) => A().gather(...x);
