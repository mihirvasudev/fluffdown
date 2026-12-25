// One broken part (a sound, a picture, a word) must never stop the whole game. Whatever may break by itself runs inside safe(): the error is told, and the game goes on without that part.
const told = new Map(), PLACE = /[\w.-]+\.js[^\s()]*:\d+/;
/** Some errors of the browser's own do not say where they happened (a sound machine that is refused). Then the place where we caught it has to do: whoever called `by`. */
const placed = (e, by) => { if (PLACE.test(String(e?.stack || ''))) return e; const x = new Error(String(e?.message ?? e)); x.name = e?.name || 'Error'; Error.captureStackTrace?.(x, by); return x; };
/** Hands an error to the browser as if nobody had caught it: it shows up in the console, and the private counting (src/stats.js) hears of it. The same place three times at most, because it may come back with every single picture. */
export function oops(e, by = oops) {
  const x = placed(e, by), k = `${x.name} ${PLACE.exec(String(x.stack))?.[0] || x.message}`, n = told.get(k) || 0; if (n > 2 || (!n && told.size > 40)) return; told.set(k, n + 1);
  if (typeof reportError === 'function') reportError(x); else setTimeout(() => { throw x; });
}
/** Do it. If it breaks, say so and carry on with `or`. */
export function safe(f, or) { try { return f(); } catch (e) { oops(e, safe); return or; } }
