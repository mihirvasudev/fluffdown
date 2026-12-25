// For tests with open lines and clocks. A test that fails halfway leaves its lines open, a line asks for ever whether it is still alive, and then the file never ends: once it hung for hours with every test done.
import test from 'node:test';
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), open = new Set(); let now = '', T = 0;
const stop = (why) => { const left = process.getActiveResourcesInfo().filter((x) => !/^(TTY|Pipe|FSReq)/.test(x)), n = {}; for (const x of left) n[x] = (n[x] || 0) + 1; console.error(`STOPPED: ${why}${open.size ? `. It was waiting for: ${[...open].join(', ')}` : ''}. Still open: ${JSON.stringify(n)}`); process.exit(1); };
/** Every test in this file has `one` ms, and once all are done the file has `last` ms to end by itself. After that it is stopped, says why, and counts as failed. Neither timer keeps the file alive. */
export function ends({ one = 60000, last = 10000 } = {}) {
  test.beforeEach((t) => { now = t.name; clearTimeout(T); T = setTimeout(() => stop(`"${now}" has not ended after ${one / 1000} s`), one); T.unref(); }); test.afterEach(() => clearTimeout(T));
  test.after(() => setTimeout(() => stop(`every test is done, but ${last / 1000} s later something they left behind still runs. The last one was "${now}"`), last).unref());
}
/** Waits until f() is true, however slow the computer is today. If it never is, the error says what was missing. */
export async function until(what, f, ms = 15000) {
  const end = performance.now() + ms; open.add(what); try { for (let v; ; await nap(4)) { if ((v = f())) return v; if (performance.now() > end) throw new Error(`after ${ms / 1000} s this was still missing: ${what}`); } } finally { open.delete(what); }
}
/** The same for a promise. */
export async function within(what, p, ms = 15000) { let t; open.add(what); try { return await Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(`after ${ms / 1000} s this was still missing: ${what}`)), ms); })]); } finally { clearTimeout(t); open.delete(what); } }
