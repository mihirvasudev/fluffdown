// A new version goes live in two steps: home, and the page on the machines near the visitors. Whole evenings of that on a made-up clock, with up to ten thousand open pages.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createHash, webcrypto } from 'node:crypto';
import { newer, twoSteps } from '../src/newer.js';
const read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), MIN = 60e3, TICK = 100;
/** What was in force at a time: [[from, what], ...]. */
const then = (list, t) => list.findLast(([from]) => from <= t)?.[1];
/** home: which version it has, null while it is starting. page: which version lies at our address. n tabs are open from the start, `late` are opened later. busy(i, t): somebody is in the middle of something. seen(v): what arrives of a page on its way to us. */
async function evening({ n, home, page, until, late = [], busy = () => false, seen = (v) => v, tells = true, memory = () => ({}) }) {
  let s = 7; const chance = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  let t = 0; const slots = [], at = (ms, f) => { const e = { f }; (slots[Math.ceil((t + ms) / TICK)] ||= []).push(e); return e; }, stop = (e) => { if (e) e.f = null; }, count = () => new Array(Math.ceil(until / 1000) + 2).fill(0), asked = count(), opened = count(), tabs = [];
  const open = (tab) => {
    const me = tab.me = { is: then(page, t) }; tab.loads.push({ t, is: me.is }); if (tab.loads.length > 1) opened[t / 1000 | 0]++; const mine = (f) => () => tab.me === me && f(); let tries = 0;
    const hear = newer({ look: () => { asked[t / 1000 | 0]++; tab.asked.push(t); return new Promise((r) => at(80 + chance() * 200, mine(() => { r(seen(then(page, t))); return true; }))); }, ours: (js) => js === `/${me.is}.js`, free: () => !busy(tab.i, t), reload: () => at(150, () => open(tab)), memory: tab.memory, wait: (f, ms) => at(ms, mine(f)), stop, now: () => t, chance });
    me.hello = () => { const v = then(home, t); if (v) for (let i = 0; i < 2; i++) hear(v, tells ? `/${v}.js` : undefined); return v; };
    me.reach = mine(() => { if (!me.hello()) at(Math.min(30000, 1500 * 1.5 ** ++tries) * (0.7 + chance() * 0.6), me.reach); else tries = 0; }); at(100 + chance() * 300, me.reach); // as src/main.js finds its way back
  };
  for (let i = 0; i < n; i++) { const tab = { i, loads: [], asked: [], memory: memory() }; tabs.push(tab); open(tab); } for (const ms of late) { const tab = { i: tabs.length, loads: [], asked: [], memory: memory(), late: ms }; tabs.push(tab); at(ms, () => open(tab)); }
  for (const [ms, v] of home) if (ms && v === null) at(ms, () => { for (const x of tabs) if (x.me) at(chance() * 300, x.me.reach); }); // the line breaks for everybody at once
  for (let k = 0; k * TICK <= until; k++) { t = k * TICK; for (let i = 0; i < (slots[k]?.length || 0); i++) if (slots[k][i].f?.() === true) { await null; await null; await null; } slots[k] = undefined; } // a slot may grow while it is worked through; true: somebody has got an answer and thinks about it
  return { tabs, asked, opened, most: Math.max(...asked), wave: Math.max(...opened) };
}
const again = (x) => x.loads.length - 1, ends = (tabs, v) => tabs.filter((x) => x.loads.at(-1).is !== v).length;

test('home first, the page five minutes later: everybody changes once, and not all at the same moment', async (t) => {
  const r = await evening({ n: 10000, home: [[0, 'A'], [10e3, null], [40e3, 'B']], page: [[0, 'A'], [340e3, 'B']], until: 12 * MIN });
  assert.equal(ends(r.tabs, 'B'), 0, 'everybody has the new page'); assert.ok(r.tabs.every((x) => again(x) === 1), 'one reload each'); assert.ok(r.tabs.every((x) => x.loads[1].t >= 340e3), 'nobody fetched the old page again');
  const when = r.tabs.map((x) => x.loads[1].t - 340e3).sort((a, b) => a - b); assert.ok(when.at(-1) <= 61e3, `the last one after ${when.at(-1) / 1000} s`);
  t.diagnostic(`10,000 open pages: at most ${r.most} looks a second when home is back, ${Math.max(...r.asked.slice(120, 330))} while they wait, ${r.wave} new pages a second at the most; ${(r.tabs.reduce((n, x) => n + x.asked.length, 0) / 1e4).toFixed(1)} looks each; half of them had it after ${when[5000] / 1000} s`);
  assert.ok(Math.max(...r.asked.slice(120, 330)) < 400 && r.wave < 500, 'spread out');
});
test('the page first, home later: it changes when home speaks of it, and whoever has it already keeps it', async () => {
  const r = await evening({ n: 500, late: Array.from({ length: 50 }, (_, i) => 90e3 + i * 1000), home: [[0, 'A'], [300e3, null], [330e3, 'B']], page: [[0, 'A'], [60e3, 'B']], until: 20 * MIN });
  assert.equal(ends(r.tabs, 'B'), 0); const [old, young] = [r.tabs.slice(0, 500), r.tabs.slice(500)]; assert.ok(old.every((x) => again(x) === 1 && x.loads[1].t >= 330e3), 'not before home is there'); assert.ok(young.every((x) => again(x) === 0), 'they came with the new page: there is nothing to change');
  assert.ok(old.every((x) => x.asked.length === 1), 'one look was enough'); assert.ok(young.every((x) => x.asked.every((t) => t < 390e3)), 'and once both agree nobody looks any more');
});
test('whoever opens the old page while home is new already gets the new one, too', async () => {
  const r = await evening({ n: 0, late: [100e3, 200e3, 299e3], home: [[0, 'A'], [10e3, null], [40e3, 'B']], page: [[0, 'A'], [300e3, 'B']], until: 10 * MIN }); assert.equal(ends(r.tabs, 'B'), 0); assert.ok(r.tabs.every((x) => again(x) === 1));
});
test('a page that never comes, or is changed on its way: nobody loops, and the looking dies down', async (t) => {
  for (const o of [{ page: [[0, 'A']] }, { page: [[0, 'A'], [100e3, 'B']], seen: (v) => `${v} and something else` }]) {
    const r = await evening({ n: 1000, home: [[0, 'A'], [10e3, null], [40e3, 'B']], until: 120 * MIN, ...o }); assert.ok(r.tabs.every((x) => again(x) === 0), 'no reload'); const last = r.asked.slice(60 * 60, 120 * 60).reduce((a, b) => a + b); t.diagnostic(`1,000 pages: ${last} looks in the second hour`);
    assert.ok(last <= 6500 && last > 3000, 'each about every 15 minutes'); assert.ok(r.tabs.every((x) => x.asked.length <= 12 + 12), 'in two hours');
  }
});
test('twenty minutes in a match: nothing is asked and nothing happens. Back in town the new page comes at once', async () => {
  const over = 22 * MIN, r = await evening({ n: 1, home: [[0, 'A'], [10e3, null], [40e3, 'B']], page: [[0, 'A'], [70e3, 'B']], busy: (i, t) => t > 5e3 && t < over, until: 30 * MIN });
  const x = r.tabs[0]; assert.ok(x.asked[0] >= over, 'not one request while they play'); assert.equal(again(x), 1); assert.ok(x.loads[1].t <= over + 61e3);
});
test('coming home from a match is the best moment to look, and a match that begins during a look is not disturbed', async () => {
  let t = 0, playing = false, there = 'A', reloads = 0, ask = null; const T = new Map(); let id = 0; const hear = newer({ look: () => new Promise((r) => { ask = () => r(there); }), ours: (js) => js === 'a', free: () => !playing, reload: () => { reloads++; }, memory: {}, wait: (f, ms) => { T.set(++id, [f, t + ms]); return id; }, stop: (x) => T.delete(x), now: () => t, chance: () => 0 });
  const flush = async () => { for (let i = 0; i < 5; i++) await null; }; hear('A', 'a'); assert.equal(ask, null, 'our own version: no question'); hear('B', 'b'); assert.ok(ask, 'another one: look at once'); there = 'B'; playing = true; ask(); await flush(); assert.equal(reloads, 0, 'the match has begun meanwhile');
  ask = null; t = 25e3; hear('B', 'b'); assert.equal(ask, null, 'in a match nobody asks'); playing = false; hear('B', 'b'); assert.ok(ask, 'back home: at once, not at the next turn of the clock'); ask(); await flush(); assert.equal(reloads, 1); assert.equal(T.size, 0, 'nothing is left ticking');
  ask = null; t = 60e3; hear('B', 'b'); await flush(); assert.equal(ask, null, 'once for each version, even if the page we got was the old one again'); hear('A', 'a'); hear('C', 'c'); assert.ok(ask, 'the next version is another story'); const old = ask; t = 85e3; hear('C', 'c'); there = 'C'; const young = ask; assert.notEqual(old, young, 'a look that hangs does not stop the others'); hear('A', 'a'); young(); old(); await flush(); assert.equal(reloads, 1, 'home went back meanwhile');
});
test('two versions within three minutes: everybody ends with the second', async () => {
  const r = await evening({ n: 2000, home: [[0, 'A'], [10e3, null], [40e3, 'B'], [130e3, null], [160e3, 'C']], page: [[0, 'A'], [100e3, 'B'], [220e3, 'C']], until: 12 * MIN }); assert.equal(ends(r.tabs, 'C'), 0); assert.ok(r.tabs.every((x) => again(x) <= 2 && new Set(x.loads.map((l) => l.is)).size === x.loads.length), 'nobody got the same page twice');
  assert.ok(r.tabs.filter((x) => x.loads[1].t > 130e3 && x.loads[1].t < 160e3).length > 100, 'many of them opened the first one while home was starting with the second, so the first version they ever heard of was not theirs');
});
test('never a loop: once for each version, whatever home and page say, and never in a browser that remembers nothing', async () => {
  let turn = 0; const mad = { n: 200, until: 60 * MIN, home: Array.from({ length: 700 }, (_, i) => [i * 5000, i % 4 === 3 ? null : i % 4 === 1 ? 'B' : 'A']), page: [[0, 'A']], seen: () => (turn++ % 2 ? 'B' : 'A') };
  const r = await evening(mad); assert.ok(r.tabs.every((x) => again(x) <= 2), `${Math.max(...r.tabs.map(again))} times`); assert.ok(r.tabs.some((x) => again(x) > 0));
  const no = () => new Proxy({}, { set() { throw new Error('full'); } }), R = await evening({ ...mad, memory: no }); assert.ok(R.tabs.every((x) => again(x) === 0)); const N = await evening({ ...mad, memory: () => null }); assert.ok(N.tabs.every((x) => again(x) === 0));
  assert.equal(new Set((await evening({ n: 50, tells: false, home: [[0, 'A'], [10e3, null], [40e3, 'B']], page: [[0, 'A'], [200e3, 'B']], until: 10 * MIN })).tabs.map(again)).size, 1, 'a home from before this rule does not say js: the first version heard is taken for ours');
});
test('in the browser: only where page and home live apart, the fingerprint is the one home uses, and it is a page that lies at /', async (t) => {
  const was = Object.fromEntries(['document', 'fetch', 'sessionStorage', 'location', 'crypto'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)])); t.after(() => { for (const k in was) was[k] ? Object.defineProperty(globalThis, k, was[k]) : delete globalThis[k]; }); const put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  const html = '<!doctype html>\n<p>Größe', v = createHash('sha1').update(html).digest('base64url').slice(0, 20), asked = []; let reloads = 0, meta = null; put('document', { querySelector: (q) => (q === 'meta[name=line]' ? meta : null), scripts: [{ getAttribute: () => '/line.js' }, { getAttribute: (k) => k === 'src' && '/assets/a.js' }] }); put('fetch', async (...a) => { asked.push(a); return new Response(html); }); put('sessionStorage', {}); put('location', { reload: () => { reloads++; } }); put('crypto', webcrypto);
  assert.equal(twoSteps(() => true), null, 'one address: the rule of always'); meta = { content: 'live.fluff.test' }; put('crypto', {}); assert.equal(twoSteps(() => true), null, 'without https a page cannot check anything'); put('crypto', webcrypto);
  const hear = twoSteps(() => true); hear('x'.repeat(20), '/assets/a.js'); hear('x'.repeat(20), '/assets/a.js'); assert.equal(asked.length, 0, 'nothing is asked as long as nothing changes'); hear(v, '/assets/b.js'); for (let i = 0; i < 100 && !reloads; i++) await new Promise((r) => setTimeout(r, 5)); assert.equal(reloads, 1); assert.deepEqual(asked, [['/', { cache: 'no-store' }]]); assert.ok(sessionStorage.fd_ver.includes(v));
});
test('nobody is disturbed who is in the middle of something', () => {
  const src = read('src/main.js'), line = /const fresh = twoSteps\(\(\) => (.*)\);\n/.exec(src)?.[1]; assert.ok(line); const free = new Function('app', '$', 'performance', `return ${line}`), now = { now: () => 5000 };
  assert.equal(free({ mode: 'town' }, () => null, now), true); for (const x of [{ game: {} }, { wait: {} }, { mode: 'guide' }, { room: {} }, { isle: {} }, { sailing: true }, { going: 9000 }]) assert.equal(free({ mode: 'town', ...x }, () => null, now), false, JSON.stringify(x)); assert.equal(free({ mode: 'town' }, () => ({}), now), false, 'an open window'); assert.equal(free({ mode: 'town', going: 4000 }, () => null, now), true);
  assert.match(src, /if \(m\.t === 'hello' && fresh\) return m\.v && fresh\(m\.v, m\.js\);\n  if \(m\.t === 'hello'\) \{ if \(m\.v && app\.build && m\.v !== app\.build && !app\.game/, 'and where page and home are one, everything is as it was');
  assert.match(read('src/boot.js'), /'vite:preloadError'.*fetch\(document\.querySelector\('meta\[name=line\]'\) \? '\/' : '\/healthz', \{ cache: 'no-store' \}\)/, 'a missing piece: the page itself has to answer, wherever it comes from');
});
