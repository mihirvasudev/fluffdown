import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as THREE from 'three'; import { plan as packs } from '../vite.config.js'; import { WIN_POINTS } from '../shared/tennis.js'; import { SONGS } from '../shared/songs.js'; import { Bout } from '../shared/bout.js'; import { Match } from '../shared/match.js'; import { Arena, KNOWS } from '../shared/arena.js';
// a pretend drawing board and a pretend page: node has neither
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } }), El = () => ({ style: {}, dataset: {}, children: [], firstChild: {}, parentNode: null, getContext: () => pen, toDataURL: () => 'data:', append() {}, after(e) { e.parentNode = this; }, remove() { this.parentNode = null; }, animate: () => ({ cancel() {} }), matches: () => false, closest: () => null });
globalThis.document = { createElement: El, createElementNS: El, querySelector: El, querySelectorAll: () => [] }; globalThis.Image = function () { return El(); }; globalThis.innerWidth = 390; globalThis.innerHeight = 844; let T = 50000; performance.now = () => T; const told = []; globalThis.reportError = (e) => told.push(e);
globalThis.__FAIR__ = fs.existsSync(new URL('../src/hic/fair.js', import.meta.url)); // may be missing, see vite.config.js
const { Avatar } = await import('../src/avatar.js'), hic = await import('../src/hic.js'), { GAGS, FORCE, Hic, Loan, luck, plan, hopAt, BREATH, POP, LAND } = hic, files = { heads: await import('../src/hic/heads.js'), tennis: await import('../src/hic/tennis.js'), dance: await import('../src/hic/dance.js'), fight: await import('../src/hic/fight.js'), ...(__FAIR__ ? { zombies: await import('../src/hic/fair.js') } : {}) }, GAMES = ['tennis', 'dance', 'fight', ...(__FAIR__ ? ['zombies'] : [])], DAY = Date.UTC(2026, 11, 25, 18);
const look = (n) => ({ species: n, build: n % 3, c1: 1, c2: 10, pattern: 0, eyes: 0, hat: n === 6 ? 5 : 4, face: 1, top: 0, c3: 6, legs: 0, c4: 13, back: 1 }), quiet = { hush() {}, toy() {}, say() {}, fx() {}, clip() {} }, wait = () => new Promise((r) => setTimeout(r, 0));

test('two people get the same one at the same chance, from the start time alone', () => {
  for (const g of GAMES) { const seen = new Set(), nth = new Set(); for (let i = 0; i < 4000; i++) { const at = DAY + i * 977, a = plan(g, at, { seen: ['moon', 'heads'], rnd: () => 0.9 }), b = plan(g, at, { rnd: () => 0.1 }); assert.deepEqual(a, b); seen.add(a.id); nth.add(a.nth); } assert.deepEqual([...seen].sort(), GAGS.filter((x) => x[g]).map((x) => x.id).sort(), `${g}: every one of them turns up`); assert.deepEqual([...nth].sort(), [1, 2, 3]); }
  const l = Array.from({ length: 20000 }, (_, i) => luck(DAY + i)); assert.ok(l.every((x) => x >= 0 && x < 1)); assert.ok(Math.abs(l.reduce((s, x) => s + x, 0) / l.length - 0.5) < 0.02, 'fair, even for starts one millisecond apart'); assert.equal(plan('chess', DAY), null); assert.equal(plan('blast', DAY), null);
});
test('a newer one is only drawn in matches between two people that begin after its day', () => {
  GAGS.push({ id: 'later', tennis: 1, since: DAY }); try { const has = (at, o) => { for (let i = 0; i < 3000; i++) if (plan('tennis', at + i * 311, o).id === 'later') return true; return false; }; assert.ok(!has(DAY - 86400000)); assert.ok(has(DAY)); } finally { GAGS.pop(); }
});
test('against a robot: which one comes first, after the second point, and nothing twice before everything was there', () => {
  for (const g of ['tennis', 'dance', 'fight']) { const all = GAGS.filter((x) => x[g]).map((x) => x.id); for (let r = 0; r < 60; r++) { const seen = []; for (let i = 0; i < all.length * 3; i++) seen.push(plan(g, 0, { bot: true, seen }).id); assert.equal(seen[0], 'heads'); for (let k = 0; k < 3; k++) assert.deepEqual(seen.slice(k * all.length, (k + 1) * all.length).sort(), [...all].sort(), g); for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]); } }
  assert.equal(plan('tennis', 0, { bot: true }).nth, 2); assert.equal(plan('dance', 0, { bot: true, seen: ['heads', 'accordion', 'moon'] }).id === 'heads', false); if (__FAIR__) assert.equal(plan('zombies', 0, { bot: true, seen: ['fair'] }).id, 'fair', 'the only one there is may come again'); else assert.equal(plan('zombies', 0, { bot: true }), null);
});
test('only a page on this computer can ask for one', async () => {
  assert.equal(FORCE, null); const with_ = async (hostname, search, n) => { globalThis.location = { hostname, search }; try { return (await import(`../src/hic.js?${n}`)).FORCE; } finally { delete globalThis.location; } };
  assert.equal(await with_('fluffdown.com', '?hic=moon,4', 1), null); assert.equal(await with_('localhost.evil.com', '?hic=moon,4', 2), null); assert.deepEqual(await with_('localhost', '?hic=moon,4', 3), { id: 'moon', secs: 4 }); assert.deepEqual(await with_('127.0.0.1', '?hic=no', 4), { id: 'no', secs: 0 });
});
test('every one has its file, a picture and an end, and its sounds are in the pack of its game', () => {
  const src = fs.readFileSync('vite.config.js', 'utf8'); for (const g of GAGS) for (const k of GAMES) if (g[k]) { const x = files[g.id === 'heads' ? 'heads' : k][g.id]; assert.equal(typeof x?.draw, 'function', g.id); assert.equal(typeof files[k].when, 'function'); }
  for (const [k, f] of [['dance', 'hic/dance'], ['tennis', 'hic/tennis'], ['fight', 'hic/fight'], ['arena', 'hic/fair']]) { const l = new RegExp(`\\b${k}: \\[([^\\]]*)\\]`).exec(src)[1]; assert.ok(l.includes("'hic'") && l.includes(`'${f}'`), k); }
  const man = JSON.parse(fs.readFileSync('public/audio/manifest.json')), { need, home } = packs(man), has = (g, name) => [name, `${name}a`].some((k) => need[g].includes(k) || home[k] === 'menu'); for (const f of fs.readdirSync('src/hic')) for (const m of fs.readFileSync(`src/hic/${f}`, 'utf8').matchAll(/\.fx\('(\w+)'/g)) { const g = { 'tennis.js': 'tennis', 'dance.js': 'dance', 'fight.js': 'fight', 'fair.js': 'arena' }[f]; if (g) assert.ok(has(g, m[1]), `${f} plays ${m[1]}`); } for (const m of fs.readFileSync('src/hic/heads.js', 'utf8').matchAll(/\.fx\('(\w+)'/g)) assert.ok(has('tennis', m[1]), m[1]);
});

// ---- when it comes ----
/** Two pages with clocks of their own and lines of their own hear the same referee. Returns, in the referee's time, when it comes and goes on each. */
const CARDS = SONGS[0].chart.map(([b, m]) => ({ b, m }));
function pages(game, news, { lag = [20, 160], shake = 0, nth = 1, secs = 60, bot = false } = {}) {
  return lag.map((l, k) => { const off = [913, -77000][k], h = { g: { link: { now: () => T + off, bot }, S: { bpm: 112 }, cards: CARDS, app: {} }, app: { seat: k, audio: quiet }, start: 1000, nth, at: 0, till: 0, step: 0, s: {}, mute() {}, page(at) { return T + at - (T + off); } }, f = files[game], q = []; for (const [i, m] of [...news].sort((x, y) => x.sent - y.sent).entries()) q.push({ m, at: Math.max(q.at(-1)?.at ?? 0, m.sent + l + (k && ((i * 37) % 11) * shake / 10)) }); const was = T; try { for (let t = 0; t < secs * 1000; t += 5) { T = t - off; while (q.length && q[0].at <= t) f.when(h, q.shift().m, T); f.tick?.(h, T); if (h.at && T >= h.at - BREATH * 1000) h.step = 1; /* from the breath on nothing moves it any more */ } } finally { T = was; } return { at: h.at ? h.at + off : 0, till: h.till ? h.till + off : 0 }; });
}
const point = (sent, a, b, el = 0) => ({ k: 'point', sent, scores: [a, b], el }), serve = (sent) => ({ k: 'serve', sent, at: sent });
test('tennis: one second after a point, over after 10 to 20 seconds, and the same on both pages', () => {
  const news = [serve(1000), point(6000, 1, 0), serve(8800), point(15000, 1, 1), serve(17800), point(24000, 2, 1), serve(26800)], [a, b] = pages('tennis', news); assert.ok(Math.abs(a.at - 7000) < 12, `${a.at}`); assert.ok(Math.abs(a.at - b.at) < 15, `${a.at} ${b.at}`); assert.ok(Math.abs(a.till - 25000) < 12, `${a.till}`); assert.ok(Math.abs(a.till - b.till) < 15); assert.ok(a.till - a.at >= 10000 && a.till - a.at <= 20500);
  for (const nth of [1, 2, 3]) { const at = pages('tennis', news, { nth })[0].at; assert.ok(Math.abs(at - [7000, 16000, 25000][nth - 1]) < 12, `chance ${nth}: ${at}`); }
  const rally = pages('tennis', [serve(1000), point(3000, 0, 1), serve(5800), ...Array.from({ length: 40 }, (_, i) => ({ k: 'shot', sent: 6700 + i * 1100, at: 6700 + i * 1100, rel: 80 }))]); for (const p of rally) assert.ok(p.till - p.at > 16500 && p.till - p.at < 20000, 'a rally without an end'); assert.ok(Math.abs(rally[0].till - rally[1].till) < 15);
  const big = pages('tennis', [serve(1000), point(3000, 0, 1), serve(5800), { k: 'shot', sent: 21000, at: 21000, rel: 1400, el: 1 }, { k: 'shot', sent: 23000, at: 23000, rel: 80 }]); for (const p of big) assert.ok(Math.abs(p.till - 23280) < 15, `never in the middle of a super: ${p.till}`);
});
test('tennis: never after a super shot, and always over before somebody can win', () => {
  const { mayStart } = files.tennis; assert.ok(!mayStart([1, 0], 1, 1)); assert.ok(!mayStart([WIN_POINTS - 1, 0], 0, 1)); assert.ok(mayStart([WIN_POINTS - 3, 0], 0, 3), 'two in a row do not wait for the third'); assert.ok(!mayStart([1, 0], 0, 2));
  assert.equal(pages('tennis', [serve(1000), point(6000, 1, 0, 1)])[0].at, 0); assert.ok(pages('tennis', [serve(1000), point(6000, 1, 0, 1), serve(9700), point(12000, 1, 1)])[0].at > 12900);
  for (let r = 0; r < 300; r++) { let t = 1000, s = [0, 0]; const news = []; while (Math.max(...s) < WIN_POINTS) { news.push(serve(t)); t += 1500 + Math.random() * 9000; const s2 = [...s]; s2[Math.random() < 0.5 ? 0 : 1]++; s = s2; const el = Math.random() < 0.2 ? 1 : 0; news.push(point(t, ...s, el)); t += 2800 + el * 900; } const four = news.find((m) => m.k === 'point' && Math.max(...m.scores) === WIN_POINTS - 1).sent, [p] = pages('tennis', news, { nth: 1 + (r % 3), secs: (t + 2000) / 1000 }); if (p.at) assert.ok(p.till && p.till <= four + 2700, `ends ${p.till}, somebody can win from ${four}`); }
});
/** Two people at the net. skill: how often each of them gets the ball. cam: who plays in front of a camera, where a ball may be hit later and is given up later. */
function rally(seed, skill, cam) {
  return referee(Match, 'tennis', seed, (a, t, heard, rand, soon) => {
    if (!t) { a.setReady(0); a.setReady(1); return; } const sw = () => ({ x: rand() - 0.5, y: rand(), f: rand(), c: 0, w: cam[1] }); for (const m of heard) {
      if (m.k === 'serve') soon(m.lead + 700 + rand() * 2000, () => a.event(m.who, { k: 'hit', ...sw(), at: a.now() })); if (m.k !== 'shot') continue; const i = 1 - m.by, left = m.at + m.T - t;
      if (rand() < skill[i]) soon(Math.max(5, left + (rand() - 0.4) * 260), () => a.event(i, { k: 'hit', ...sw(), w: cam[i], at: a.now() })); else soon(left + (cam[i] ? 800 : 430) + 30 + rand() * 60, () => a.event(i, { k: 'miss' }));
    }
  });
}
test('tennis: two people get it at the same moment and lose it at the same moment, however slow and uneven one of the lines is', () => {
  let n = 0, all = 0; for (const [skill, cam] of [[[0.8, 0.8], [false, false]], [[0.9, 0.7], [true, false]], [[0.5, 0.5], [false, true]], [[0.95, 0.93], [true, true]]]) for (let i = 0; i < 14; i++) { const g = rally(5 + i * 17, skill, cam), nth = 1 + (i % 3), a = together(g, 'tennis', `${skill}, ${cam}, ${i}`, { nth }); all++; if (!a.at) continue; n++;
    const points = g.news.filter((m) => m.k === 'point'), before = points.filter((m) => m.sent < a.at).at(-1), serve_ = g.news.find((m) => m.k === 'serve' && m.sent > a.at); assert.ok(a.at - before.sent > 500 && a.at - before.sent < 1500, `${a.at - before.sent} ms after the point`); if (serve_) assert.ok(serve_.sent - a.at > 1250, `the next ball comes ${serve_.sent - a.at} ms after the hic, and the heads need 1100`); assert.ok(!before.el);
    const four = points.find((m) => Math.max(...m.scores) === WIN_POINTS - 1); assert.ok(a.till && (!four || a.till < four.sent + 2800 + 900), 'over before somebody can win'); }
  assert.ok(n >= all * 0.9, `it comes in ${n} of ${all}`);
});
test('dance: they land on the drop, a little later if a super is at work, and it is over before the solos', () => {
  const { DROP, OVER, FINAL, LAST, landing } = files.dance, beat = (b) => 1000 + (b * 60000) / 112; assert.equal(landing(0), DROP); assert.equal(landing(DROP - 1), DROP + 2); assert.equal(landing(DROP + 5), DROP + 8); assert.equal(landing(DROP + 15), FINAL, 'no room before the solos: in the final'); assert.equal(landing(FINAL + 20), 0, 'no room at all: none');
  const [a, b] = pages('dance', [], { secs: 45 }); assert.ok(Math.abs(a.at + LAND * 1000 - beat(DROP)) < 2); assert.ok(Math.abs(a.at - b.at) < 2); assert.ok(a.till < beat(96) && a.till - a.at > 10000); const danced = (to) => CARDS.filter((c) => c.b <= to).flatMap((c) => [0, 1].map((who) => ({ k: 'g', who, q: 2, sent: beat(c.b) + who * 60 }))), s = pages('dance', [...danced(76), { k: 'super', who: 0, sent: beat(DROP - 4.7) }], { secs: 45 }); assert.ok(s[0].at > beat(DROP + 1) && Math.abs(s[0].at - s[1].at) < 2 && s[0].till < beat(96) && s[0].till >= beat(OVER) - 500);
  for (let r = 0; r < 60; r++) { // supers whenever they like, and one page hears of everything a second later than the other
    const sup = []; for (let b = 20 + Math.random() * 20; b < 156; b += 9 + Math.random() * 16) if (b < 107 || b > 128) sup.push(b); /* a full one goes off by itself after 8 seconds, and in the solos nobody can fill one */ const p = pages('dance', [...danced(160), ...sup.map((b) => ({ k: 'super', who: r % 2, sent: beat(b) }))], { lag: [15, 15 + (r % 5) * 40], shake: 30, secs: 92 }); for (const x of p) if (x.at) { const hic = x.at - 500, on = sup.find((b) => beat(b) + 200 < hic && beat(b) + files.dance.SUPER > hic); assert.equal(on, undefined, `a super of beat ${on} is still at work`); assert.ok(x.till < beat(96) || x.at > beat(FINAL - 2)); assert.ok(x.till <= beat(LAST) + 1); assert.ok(x.till - x.at > 7000); }
    const near = sup.some((b) => p.some((x) => Math.abs(beat(b) - (x.at - 500)) < 400)); if (!near) assert.ok(Math.abs(p[0].at - p[1].at) < 2, `${p[0].at} and ${p[1].at}, supers ${sup.map((b) => b.toFixed(1))}`); // only news that come at the very moment they breathe in can still tell the two apart
  }
});
test('dance: against a robot a super at the very moment they breathe in is waited for, too', () => {
  const at = (...l) => pages('dance', l.map((sent) => ({ k: 'super', who: 1, sent })), { secs: 92, bot: true, shake: 0 })[0], usual = at().at; for (const ms of [480, 300, 60]) { const x = at(usual - ms); assert.ok(x.at > usual - ms + files.dance.SUPER, `${ms} ms before: ${x.at - usual}`); assert.ok(x.till - x.at > 7000); }
});
const hit = (sent, o = {}) => ({ k: 'm', who: 0, sent, at: sent, m: 'jab', T: 500, s: { hp: [150, 150] }, ...o }), land = (sent, o = {}) => ({ k: 'land', who: 0, m: 'jab', res: 'hit', sent, s: { hp: [150, 150] }, ...o });
test('fight: with the first ordinary punch that lands after 14.6 seconds, never into something bigger, and gone when somebody is knocked out', () => {
  const [a, b] = pages('fight', [hit(9000), hit(15500), hit(16200), hit(17000)]); assert.ok(Math.abs(a.at - 16820) < 8, `${a.at}`); assert.ok(Math.abs(a.at - b.at) < 8); assert.ok(Math.abs(a.till - a.at - 15000) < 8); const at = (...l) => pages('fight', l)[0].at;
  assert.ok(at(hit(16000, { fin: 1 }), hit(17000)) > 17400, 'a finisher is no ordinary punch'); assert.ok(at(hit(15000, { m: 'blast', T: 900 }), hit(16000), hit(18500)) > 18900); assert.equal(at(hit(16000, { m: 'blast', T: 900 })), 0); assert.ok(at({ k: 'clash', sent: 15700, at: 16600, ms: 2300 }, { k: 'clashed', who: 0, sent: 18950 }, hit(20000), hit(21000), hit(22000)) > 22400, 'they catch their breath after that');
  assert.ok(at(hit(15000), land(15500), { k: 'power', who: 1, sent: 15500, ms: 2100 }, ...[18000, 18800, 19600, 20400].map((t) => hit(t))) > 20000, 'not at once after a second wind');
  const again = at(hit(11400), land(11900), { k: 'won', who: 0, sent: 11900 }, { k: 'go', sent: 18500 }, ...[19300, 20100, 20900, 21700, 22500].map((t) => hit(t))); assert.ok(Math.abs(again - 22320) < 25, `in the next round with the fourth punch: ${again}`);
  const [k] = pages('fight', [hit(16000), hit(19500), land(20000), { k: 'won', who: 0, sent: 20000 }, { k: 'guard', who: 1, on: 0, sent: 21500 }]); assert.ok(Math.abs(k.till - 22000) < 25, `${k.till}`); assert.equal(at(hit(9000), { k: 'won', who: 0, sent: 12000 }, hit(16500)), 0);
});
test('fight: with little strength left it waits for the next round', () => {
  const at = (hp, o) => pages('fight', [hit(16000, { s: { hp }, ...o })])[0].at; assert.ok(at([150, 80])); assert.equal(at([150, 62]), 0); assert.equal(at([50, 150]), 0); assert.equal(at([150, 80], { m: 'high' }), 0, 'a kick hurts more'); assert.ok(at([150, 110], { m: 'high' }));
  assert.ok(pages('fight', [hit(9000), land(9500), { k: 'power', who: 1, sent: 9500, ms: 2100 }, ...[12000, 13000, 16000].map((t) => hit(t, { s: { hp: [150, 40] } }))])[0].at, 'with a second wind there is some left');
});
/** Always the same luck for the same seed. */
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A real referee, but his hours are over in a moment. live(a, t, heard, rand, soon): what the two people do, called every step ms. Returns everything he says and when, with the start at 1000. */
function referee(Kind, game, seed, live, { step = 10, secs = 200, more = {} } = {}) {
  const rand = dice(seed), due = [], news = [], chance = Math.random; let t = 1000, end = 0, seen = 0; Math.random = rand; try { const a = new Kind({ game, now: () => t, rand, send: (i, m) => { if (!i) news.push({ ...m, sent: t }); if (m.t === 'end') end = t; }, ...more }), after = (ms, f) => { const x = { at: t + ms, f }; due.push(x); return x; }, soon = (ms, f) => after(ms, f);
    for (const x of a.timers || []) clearTimeout(x); a.timers?.clear?.(); a.after = after; a.guard = (ms, f) => { const k = due.indexOf(a.g); if (k >= 0) due.splice(k, 1); a.g = after(ms, f); };
    live(a, 0, [], rand, soon); for (let n = 0; n < (secs * 1000) / step && !end; n++) { t += step; for (let i = 0; i < due.length; i++) if (due[i].at <= t) due.splice(i--, 1)[0].f(); const heard = news.slice(seen); seen = news.length; live(a, t, heard, rand, soon); } } finally { Math.random = chance; }
  const start = news.find((m) => m.t === 'start')?.at ?? 1000, on = (x) => x - start + 1000; return { news: news.filter((m) => m.t === 'ev').map((m) => ({ ...m, sent: on(m.sent), ...(m.at && { at: on(m.at) }) })), secs: ((end || t) - start) / 1000 + 1 };
}
/** Both pages hear the same referee, one of them late and unevenly: they must come to the same moment, to the millisecond. */
const together = ({ news, secs }, game, say, o = {}) => { const [a, b] = pages(game, news, { lag: [5, 90], shake: 110, secs, ...o }); assert.ok(Math.abs(a.at - b.at) < 1 && Math.abs(a.till - b.till) < 1, `${say}: ${a.at} and ${b.at}, ${a.till} and ${b.till}`); return a; };
/** Two people who punch, block, step aside and use their supers. */
function bout(seed, gaps) {
  const next = [0, 0]; return referee(Bout, 'fight', seed, (a, t, heard, rand, soon) => {
    if (!t) { a.setReady(0); a.setReady(1); return; } if (!a.fight) return void next.fill(t + 800); for (const m of heard) if (m.k === 'm' && rand() < 0.4) soon(m.T * 0.6, () => a.event(1 - m.who, { k: 'duck', side: 1, at: a.now() }));
    for (const i of [0, 1]) if (t >= next[i]) { next[i] = t + gaps[i] * (0.6 + 0.8 * rand()); const r = rand(); if (r < 0.08) { a.event(i, { k: 'charge', on: true }); soon(900, () => a.event(i, { k: 'charge', on: false })); } else a.event(i, { k: 'm', m: r > 0.9 ? 'blast' : ['jab', 'cross', 'hook', 'upper', 'kick'][Math.floor(rand() * 5)], side: r < 0.5 ? 1 : -1, at: t }); }
  });
}
test('fight: two people get it at the same moment and lose it at the same moment, however slow and uneven one of the lines is', () => {
  let n = 0, all = 0; for (const gaps of [[650, 700], [950, 900], [2000, 2400], [900, 1e9]]) for (let i = 0; i < 12; i++) { all++; if (together(bout(7 + i * 31, gaps), 'fight', `${gaps}, ${i}`).at) n++; } assert.ok(n >= all * 0.9, `it comes in ${n} of ${all}`);
});
test('fight: a rival is back from his own scene when it happens', () => {
  const at = (...news) => Math.round(pages('fight', news, { bot: true, lag: [0] })[0].at), fly = { m: 'hook', wall: 1, stun: 2350 }; assert.ok(Math.abs(at(hit(15200, { m: 'hook' }), land(15700, fly), hit(18600)) - 18350) < 25, 'he is thrown and comes back'); assert.ok(Math.abs(at({ k: 'trip', who: 1, sent: 14500, ms: 1900 }) - 16700) < 25, 'nobody touches him');
  assert.ok(at({ k: 'trip', who: 1, sent: 12000, ms: 1900 }, hit(16000), hit(22000), hit(24000)) > 24500, 'he does such things, so it waits for the next one, but not for ever'); assert.ok(Math.abs(at(hit(16000), land(16500, { wall: 1, stun: 900 })) - 16620) < 25, 'that was only a knock'); assert.equal(at({ k: 'open', who: 1, sent: 16000, ms: 2200 }, hit(17000)), 0, 'he is open'); assert.ok(Math.abs(at(hit(16000), { k: 'open', who: 1, sent: 16400, ms: 2200 }) - 16620) < 25, 'too late to change its mind'); assert.equal(at(hit(16000), hit(16300, { who: 1, m: 'final', T: 1950 })), 0, 'something bigger comes first');
  const [a] = pages('fight', [hit(16000), hit(30500, { m: 'hook' }), land(31000, fly)], { bot: true, lag: [0] }); assert.ok(a.till > 33600 && a.till < 33800, `and when it goes, too: ${a.till}`); const l = [hit(16000)]; for (let t = 18000; t < 60000; t += 1500) l.push({ k: 'open', who: 1, sent: t, ms: 2700 }); const [b] = pages('fight', l, { bot: true, lag: [0] }); assert.ok(b.till - b.at <= 21000, `but not for ever: ${b.till - b.at}`);
});
const guest = (sent, kind = 0) => ({ k: 'new', id: sent, sent, kind }), gone = (sent, id) => ({ k: 'die', sent, id }), wave = (sent, n) => ({ k: 'wave', sent, n }), odd = (sent, secs) => ({ k: 'chaos', sent, c: 0, secs }), clock = Array.from({ length: 600 }, (_, i) => ({ k: 's', sent: 1000 + i * 100, at: 1000 + i * 100 }));
test('what the referee has in mind always comes first', { skip: !__FAIR__ }, () => {
  const go = (news) => { const [a, b] = pages('zombies', [...news, ...clock], { lag: [20, 60], shake: 60 }); assert.ok(Math.abs(a.at - b.at) < 1 && Math.abs(a.till - b.till) < 1, `${a.at} ${b.at} ${a.till} ${b.till}`); return a; }, about = (x, at, say) => assert.ok(Math.abs(x - at) < 110, `${say}: ${x}, not ${at}`);
  const a = go([wave(1000, 1), guest(2000), guest(3000), guest(4000), gone(5000, 2000), gone(5000, 3000), gone(5000, 4000), wave(32000, 2), guest(33000), guest(34000, 4), guest(35000), gone(35500, 33000), guest(36000), guest(37000), guest(38000)]); about(a.at, 37950, 'three at once'); assert.equal(Math.round(a.till - a.at), 15000);
  const early = [wave(1000, 2), guest(2000), guest(3000), guest(4000)]; about(go(early).at, 31900, 'not at the very start'); about(go([...early, odd(12000, 7)]).at, 21400, 'when it is over'); about(go([...early, odd(31150, 7)]).at, 40600, 'it was just about to come'); about(go([...early, odd(31750, 7)]).at, 31900, 'too late, the other page may have begun already'); about(go([...early, odd(12000, 7), odd(30000, 14)]).till, 30300, 'it goes at once'); about(go([...early, odd(31850, 7)]).till, 33400, 'but not twice in a second');
  about(go([wave(1000, 2), odd(12000, 7), guest(36000), guest(37000), guest(38000)]).at, 58950, 'the next one could come any moment');
});
/** Two people at the funfair, played by the robot that knows how. */
const fairground = (seed, evening = 0) => referee(Arena, 'zombies', seed, (a, t) => { if (t) return void (a.over || a.step(0.1)); a.started = a.live = true; a.next = 0.5; for (const p of a.p) { p.v = KNOWS; p.n = evening; } a.bot(1); a.evening?.(); a.bot(0); a.p[0].bot = a.p[1].bot = true; }, { step: 100, secs: 110 });
test('one more: two people get it at the same moment and lose it at the same moment', { skip: !__FAIR__ }, () => {
  let n = 0; for (let i = 0; i < 16; i++) { const g = fairground(100 + i * 7), a = together(g, 'zombies', `game ${i}`); if (a.at) { n++; assert.ok(a.till - a.at >= 1400 && a.till - a.at <= 15001, `${a.till - a.at}`); assert.ok(!g.news.some((m) => m.k === 'chaos' && m.sent < a.at - 700 && m.sent + m.secs * 1000 > a.at), 'not while he has a surprise of his own'); } } assert.ok(n >= 14, `it comes in ${n} of 16`);
});
// ---- what it does ----
/** The same numbers. A turn is kept twice in three.js, and working out one from the other costs the last digit. */
const same = (a, b, say) => { assert.equal(a.length, b.length, say); for (let i = 0; i < a.length; i++) for (let k = 0; k < a[i].length; k++) if (a[i][k] !== b[i][k] && !(Math.abs(a[i][k] - b[i][k]) < 1e-9)) assert.fail(`${say}: thing ${i}, number ${k} is ${a[i][k]} and was ${b[i][k]}`); };
/** Everything about every thing in the scene that anybody could have changed. */
const facts = (g) => { const l = []; g.scene.traverse((o) => l.push([o.uuid, o.parent?.uuid, ...o.position.toArray(), ...o.quaternion.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray(), o.visible, o.matrixAutoUpdate])); return l; };
/** A match without a referee: bodies, a ball now and then, and a picture every 16 ms. */
function match(game, { calm = false, hit = 900 } = {}) {
  const scene = new THREE.Scene(), g = { scene, av: [new Avatar(look(0), { mode: 'real' }), new Avatar(look(6), { mode: 'real' })], app: { seat: 0, audio: quiet, profile: { look: look(0) }, world: null }, link: { now: () => T, bot: true }, rivalP: { look: look(6) }, phase: 'rally', $: { me: El() }, over: false }, cam = new THREE.PerspectiveCamera(40, 0.5, 0.1, 100); cam.position.set(0, 4, 9); cam.updateMatrixWorld();
  g.W = { calm, tall: true, scene, cam, camPos: cam.position, shake: 0, sparks: { emit() {} }, project: (v) => [195 + v.x * 60, 600 - v.y * 90], r: { domElement: El() }, portrait: () => El() }; g.app.world = g.W; g.g = scene; const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry().setAttribute('ph', new THREE.InstancedBufferAttribute(new Float32Array(4), 1)), new THREE.MeshBasicMaterial(), 4); scene.add(crowd);
  if (game === 'fight') g.f = g.av.map((av, i) => { const rig = new THREE.Group(), hub = new THREE.Group(); hub.position.y = 0.95; av.root.position.y = -0.95; hub.add(av.root); rig.add(hub); scene.add(rig); rig.position.z = i ? -1.6 : 1.6; return { rig, hub, av, act: null, i }; }); else g.av.forEach((a, i) => { scene.add(a.root); a.root.position.set(i ? 1 : -0.6, 0, i ? -5 : 5); a.root.scale.setScalar(i ? 1.3 : 0.92); }); g.phase = game === 'fight' ? 'fight' : 'rally';
  if (game === 'dance') Object.assign(g, { S: { bpm: 112 }, beat: 0, at: (i) => (i ? [1, -1.5] : [-0.6, 1.5]), pads: [0, 1].map(() => { const p = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); scene.add(p); return p; }), who: [El(), El()], cards: Array.from({ length: 40 }, (_, i) => ({ i, b: 4 + i * 4, m: ['sun', 'plane', 'sky'][i % 3] })), parade: { art: { sun: 'a', plane: 'b', sky: 'c' } } });
  if (game === 'zombies') { const im = () => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 24); scene.add(m); return m; }; g.you = { tr: { x: 1, z: 1 }, state: 0 }; g.pop = () => {}; g.F = { horde: new (class { constructor() { this.k = Array.from({ length: 11 }, () => ({ im: im() })); this.hats = [{ im: im(), n: 0 }]; } begin() { this.n = new Array(11).fill(0); } put(kind, x, z) { this.k[kind].im.setMatrixAt(this.n[kind]++, new THREE.Matrix4().makeTranslation(x, 0, z)); } })() }; }
  const guests = []; let n = 0; g.t0 = T; g.step = () => { // what the game itself does before a picture
    T += 16; const dt = 0.016, k = Math.floor((T - g.t0) / hit), who = k % 2; if (k !== n) { n = k; g.fresh = who; if (game === 'tennis') g.shot = { who, n0: g.t0 + k * hit, end: g.t0 + (k + 1) * hit, hitDone: false }; if (game === 'fight') g.f[who].act = { k: 'hit', m: ['jab', 'hook', 'kick'][k % 3], side: k % 3 ? 1 : -1, hit: T + 400, T: 400, st: 0, s: 0 }; } else g.fresh = -1; if (g.shot && T >= g.shot.n0) g.shot.hitDone = true;
    if (g.f) for (const f of g.f) { const a = f.act; if (a) { if (!a.st && T >= a.hit) { a.st = 1; g.landed = f.i; } if (a.st) a.s += dt; if (a.s > 0.45) f.act = null; } f.hub.scale.set(1, 1, 1); f.hub.rotation.set(0, 0, 0); f.rig.position.set(0, 0, f.i ? -1.6 : 1.6); } if (g.beat !== undefined) g.beat = ((T - g.t0) * 112) / 60000; if (g.F) { g.F.horde.begin(); for (let i = 0; i < 6; i++) g.F.horde.put(i % 4, i - 3, -4, 0, T / 300, 0, 0, 1, 1, 0, 0, 1, (guests[i] ||= { id: i, lost: 0 })); }
    g.av.forEach((a) => a.update(dt, T / 500)); scene.updateMatrixWorld(true); };
  return g;
}
/** Plays one from the start. each: called with the picture as it is drawn, before everything is put back. */
async function play(game, id, { calm = false, stop = Infinity, long = 11000, hit, each } = {}) {
  const g = match(game, { calm, hit }), before = facts(g), ids = new Set(before.map((x) => x[0])); hic.hear(g, game, { t: 'start', at: T }); const h = g.hic; h.id = id; const f = files[id === 'heads' ? 'heads' : game]; await wait(); await wait(); h.end(); g.hic = null; // the one it has chosen itself
  const me = (g.hic = new Hic(g, game)); Object.assign(me, { id, start: T, at: T + 900, till: T + 900 + long, forced: true }); f[id].ready?.(me); me.gag = f[id]; me.when = files[game].when; let most = 0;
  for (let i = 0; i < stop && T < me.till + 2600; i++) { g.step(); if (g.fresh >= 0 && game === 'dance') f[id].hear?.(me, { t: 'ev', k: 'g', who: g.fresh, q: 3 - (i % 4) }, T); if (g.landed >= 0) { f[id].hear?.(me, { t: 'ev', k: 'land', who: g.landed, m: 'jab', res: 'hit' }, T); g.landed = -1; } const was = facts(g), hands = g.av.map((a) => a.arms.map((x) => x.hand.matrixWorld.clone())); hic.draw(g, 0.016); assert.equal(g.hic.id, id, `it has broken: ${told.at(-1)?.stack}`); g.scene.updateMatrixWorld(true); const now = facts(g); if (g.scene.onAfterRender) { most = Math.max(most, now.filter((x, k) => was[k] && x.some((v, j) => typeof v === 'number' && Math.abs(v - was[k][j]) > 0.02)).length); each?.(g, me, hands, was); g.scene.onAfterRender(); } await null; const a = facts(g), own = (l) => l.filter((x) => ids.has(x[0])); assert.equal(own(a).length, ids.size, 'nobody is missing'); same(own(a), own(was), `${game} ${id}, picture ${i}`); g.scene.updateMatrixWorld(true); }
  hic.end(g); await wait(); const after = facts(g); assert.deepEqual(after.map((x) => x.slice(0, 2)), before.map((x) => x.slice(0, 2)), `${game} ${id}: everything hangs where it hung`); assert.equal(after.length, ids.size); g.av.forEach((a) => a.dispose()); return { most, me };
}
for (const { id, ...games } of GAGS) for (const game of Object.keys(games).filter((k) => GAMES.includes(k))) {
  const name = game === 'zombies' ? 'one more' : `${game}, ${id}`;
  test(`${name}: something happens, and after every picture everybody is exactly as before`, async () => {
    const other = new Set(); let stays = 0, mine = 0; const { most, me } = await play(game, id, { each: (g, h, _, was) => { if (!(h.u > 1.2)) return; g.av[1].root.traverse((o) => other.add(o.uuid)); const now = facts(g); for (const x of now) { const w = was.find((y) => y[0] === x[0]); if (w && !other.has(x[0]) && id !== 'heads' && id !== 'trampoline' && x.some((v, k) => typeof v === 'number' && Math.abs(v - w[k]) > 1e-6)) mine++; if (other.has(x[0]) && (!w || x.some((v, k) => (typeof v === 'number' ? Math.abs(v - w[k]) > 0.02 : v !== w[k])))) stays++; } if (id === 'ducklings' && h.s.ducks.filter((d) => +d.e.style.opacity).length === 1) stays++; if (id === 'fair' && h.s.m.count === 1) stays++; } });
    assert.ok(most > 0 || ['ducklings', 'fair'].includes(id), 'nothing has moved'); assert.equal(me.step, 9, 'it came, and it went'); assert.ok(stays > 10, 'one small thing stays'); assert.equal(mine, 0, 'and it stays with the other one');
  });
  test(`${name}: taken away in the middle, and with reduced motion`, async () => { await play(game, id, { stop: 260 }); const { me } = await play(game, id, { calm: true, long: 5000, each: (g, h, _, was) => { if (h.step === 1) for (const [i, a] of g.av.entries()) assert.deepEqual(a.root.position.toArray(), was.find((x) => x[0] === a.root.uuid).slice(2, 5), `nobody hops: ${i}`); } }); assert.equal(me.step, 9); });
}
test('a head is in the picture exactly when the body it sits on is', async () => {
  const there = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, root = (g, i) => (g.f ? g.f[i].rig : g.av[i].root);
  for (const game of ['tennis', 'dance', 'fight']) for (const gone of [0, 1]) { let n = 0, step; await play(game, 'heads', { long: 5000, each: (g, h) => {
    if (!step) { step = g.step; g.step = () => { step(); root(g, gone).visible = !(h.t > 1.6 && h.t < 3.4); }; } if (h.t < 1.7 || h.t > 4) return; const away = h.t < 3.35, [his, mine] = [g.av[gone], g.av[1 - gone]]; if (!away && h.t < 3.5) return; n++;
    assert.equal(there(his.head), true, 'one is still there'); assert.equal(there(mine.head), !away, 'and the other one went with him'); assert.equal(there(his.arms[0].hand), !away); assert.equal(there(mine.arms[0].hand), true); } }); assert.ok(n > 100, `${game}: ${n}`); }
});
test('heads, in the dance: once, and all is in place again', async () => {
  const C = new THREE.Vector3(), N = new THREE.Vector3(), H = new THREE.Vector3(); for (const calm of [false, true]) { let off = 0, held = 0, times = 0, was = false, last = 9, mine = 0, after = 0; await play('dance', 'heads', { calm, each: (g, h, hands) => {
    if (h.step !== 4 || h.t < 1.8) return; const size = 1.3, head = g.av[0].head, away = C.set(0, 0.36, 0).applyMatrix4(head.matrixWorld).distanceTo(N.set(0, 0.98, 0).applyMatrix4(g.av[1].torso.matrixWorld)) / size; mine = Math.max(mine, C.set(0, 0.36, 0).applyMatrix4(g.av[1].head.matrixWorld).distanceTo(N.set(0, 0.98, 0).applyMatrix4(g.av[0].torso.matrixWorld))); C.set(0, 0.36, 0).applyMatrix4(head.matrixWorld);
    const gone = away > 0.45; if (gone && !was) times++; was = gone; last = away; if (h.s.bump === 2) { after++; g.av[1].arms.forEach((x, k) => assert.ok(N.setFromMatrixPosition(x.hand.matrixWorld).distanceTo(H.setFromMatrixPosition(hands[1][k])) < 1e-6, 'and afterwards his hands dance again')); } if (!gone) return; off++; if (g.av[1].arms.every((x) => { const d = H.setFromMatrixPosition(x.hand.matrixWorld).distanceTo(C) / size; return d > 0.3 && d < 0.55; })) held++; } });
    assert.equal(times, calm ? 0 : 1, 'once'); if (!calm) { assert.ok(off > 50 && off < 130, `${off}`); assert.ok(held > off * 0.7, `held in ${held} of ${off} pictures`); assert.ok(after > 60); } assert.ok(last < 0.12, `and on it is again: ${last}`); assert.ok(mine < 0.2, `mine does not move: ${mine}`); }
});
test('trampoline: whoever is big just now jumps lower, and so does a giant head', () => {
  const { low, tall } = files.dance; for (const l of [0.5, 1]) assert.equal(low(l), 1); assert.ok(low(1.3) < 0.4 && low(1.6) < 0.2);
  for (let n = 0; n < 9; n++) { const a = new Avatar(look(n)); for (let i = 0; i < 40; i++) a.update(0.03, 0); assert.ok(low(tall(a)) > 0.8, `ordinary people jump as ever: ${tall(a)}`); a.scale = 1.7; assert.ok(low(tall(a)) < 0.2); a.scale = 1; a.big = 2; assert.ok(low(tall(a)) < 0.4); a.dispose(); }
});
test('trampoline: what a perfect move does, whoever made it, and that it happens once', () => {
  const { trampoline } = files.dance, go = (l, { seat = 0, left = 9000, step = 4 } = {}) => { const h = { step, t: 0, till: T + left, app: { seat }, g: { beat: 70.3 }, s: { q: [1, 1], fly: 0 } }; for (const [t, who, q, beat] of l) { h.t = t; if (beat) h.g.beat = beat; trampoline.hear(h, { t: 'ev', k: 'g', who, q }); } return h.s.fly; };
  assert.equal(go([[3, 0, 3]]), 72, 'mine'); assert.equal(go([[3, 1, 3]]), 72, 'his'); assert.equal(go([[3, 1, 3]], { seat: 1 }), 72); assert.equal(go([[3, 0, 3], [6, 1, 3, 76]]), 72, 'only once');
  assert.equal(go([[1, 0, 3]]), 0, 'not at the very beginning'); assert.equal(go([[3, 0, 2], [3.9, 1, 1], [5, 0, 0]]), 0); assert.equal(go([[4.5, 0, 1]]), 72, 'nobody is perfect'); assert.equal(go([[7, 0, 0]]), 0, 'not after a miss'); assert.equal(go([[3, 0, 3]], { left: 4000 }), 0, 'there is no time left for it'); assert.equal(go([[3, 0, 3]], { step: 5 }), 0);
});
test('heads, in boxing: once after a good punch, and all is in place again', async () => {
  const A = new THREE.Vector3(), B = new THREE.Vector3(), H = new THREE.Vector3(); for (const calm of [false, true]) { let off = 0, held = 0, free = 0, times = 0, was = false, last = 0; await play('fight', 'heads', { calm, each: (g, h) => {
    if (h.step !== 4 || h.t < 1.8) return; const e = g.av[0].head.matrixWorld, b = g.av[1].torso.matrixWorld, look = A.setFromMatrixColumn(e, 2).normalize().dot(B.setFromMatrixColumn(b, 2).normalize()), gone = look < -0.5; if (gone && !was && !h.s.said) times++; if (gone) off++; was = gone; last = look; H.set(0, 0.36, 0).applyMatrix4(e); assert.ok(H.distanceTo(B.set(0, 0.98, 0).applyMatrix4(b)) < 0.35, 'it never leaves his neck');
    if (h.s.bump === 1 && g.f[1].act?.k !== 'hit') { free++; if (g.av[1].arms.every((x) => { const d = A.setFromMatrixPosition(x.hand.matrixWorld).distanceTo(H); return d > 0.25 && d < 0.75; })) held++; } } });
    if (calm) assert.ok(off < 5, `nothing goes round: ${off}`); else { assert.ok(off > 45, `back to front in ${off} pictures`); assert.ok(held > free * 0.6, `his hands are there in ${held} of ${free}`); } assert.ok(last > 0.5, `and in place again: ${last}`); }
});
test('a scene of his own comes first, and the other one waits for the next chance', async () => {
  const first = async (game, id, key, busy, hit) => { let step, at = 0; await play(game, id, { hit, each: (g, h) => { if (!step) { step = g.step; g.step = () => { step(); const on = busy(h.t); if (game === 'tennis') g.show = { busy: on, stop() {} }; else if (on) g.f[1].act ||= { k: 'show', s: 0 }; else if (g.f[1].act?.k === 'show') g.f[1].act = null; }; } if (!at && h.s[key] > 0) at = h.t; } }); return at; };
  assert.equal(await first('tennis', 'heads', 'run', () => false, 1100), 0, 'this ball is back too soon'); for (const [game, id, key, hit] of [['tennis', 'heads', 'run', 1300], ['fight', 'dough', 'heavy']]) { const free = await first(game, id, key, () => false, hit), late = await first(game, id, key, (t) => t < free + 0.1, hit), never = await first(game, id, key, () => true, hit); assert.ok(free > 4, `${id}: ${free}`); assert.ok(late > free + 0.1 && late < free + 4, `${id}: ${late}`); assert.equal(never, 0, id); }
});
test('as long as he plays a scene of his own nothing here moves his body, and mine goes on', async () => {
  for (const [game, id] of [['tennis', 'accordion'], ['tennis', 'moon'], ['tennis', 'what'], ['dance', 'trampoline']]) { let step, n = 0, silly = 0, mine = 0; await play(game, id, { each: (g, h, _, was) => {
    if (!step) { step = g.step; g.show = { busy: false, stop() {} }; g.step = () => { step(); g.show.busy = h.t > 4 && h.t < 7; }; } const moved = (i, big) => { let l = 0; g.av[i].root.traverse((o) => { const w = was.find((x) => x[0] === o.uuid), x = [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()], y = w && [...w.slice(2, 9), ...w.slice(12, 15)]; if (!w || (w[15] !== o.visible) || (o === g.av[i].root && x.some((v, k) => Math.abs(v - y[k]) > big))) l++; }); return l; };
    if (h.t > 5 && h.t < 6.9) { n++; assert.equal(moved(1, 0.02), 0, `${id} at ${h.t.toFixed(2)}`); if (moved(0, 0.05)) mine++; } if (h.t > 8 && h.t < 10.5 && moved(1, 0.05)) silly++; } }); assert.ok(n > 80); assert.ok(mine > 20, `${id}: mine moves in ${mine} pictures`); assert.ok(silly > 20, `${id}: and his again afterwards: ${silly}`); }
});
test('when the match is over this is over too, and the big words belong to the winner', async () => {
  for (const [game, id] of [['tennis', 'heads'], ['dance', 'ducklings'], ['fight', 'dough']]) { let at = 0; const { me } = await play(game, id, { long: 60000, each: (g, h) => { if (h.t > 3 && !at) { at = T; g.over = true; } } }); assert.ok(at && me.till - at < 40, `${id} goes on for ${me.till - at} ms`); assert.equal(me.step, 9); assert.ok(me.mum); }
});
test('tennis: when a ball meets a racket, the racket is where the game thinks it is', async () => {
  const P = new THREE.Vector3(), Q = new THREE.Vector3(); for (const { id } of GAGS.filter((x) => x.tennis)) { let n = 0, worst = 0; await play('tennis', id, { each: (g, h, hands) => { const s = g.shot; if (h.step !== 4 || !s || h.t < 1.8) return; /* so long is the pause before a serve */ for (const [t, who] of [[s.n0, s.who], [s.end, 1 - s.who]]) if (Math.abs(T - t) < 90) { n++; for (const k of [0, 1]) worst = Math.max(worst, P.setFromMatrixPosition(g.av[who].arms[k].hand.matrixWorld).distanceTo(Q.setFromMatrixPosition(hands[who][k]))); } } }); assert.ok(n > 30, `${id}: ${n}`); assert.ok(worst < 0.02, `${id}: ${worst.toFixed(3)} metres away`); }
});
test('what: the same on both pages', () => {
  const [a, b] = [0, 1].map((seat) => { const g = match('tennis'); g.app.seat = seat; const h = new Hic(g, 'tennis'); files.tennis.what.ready(h); return h.s.arms.map((l) => l.map((x) => x.n)); }); assert.deepEqual(a[0], b[1]); assert.deepEqual(a[1], b[0]); assert.notDeepEqual(a[0], a[1]);
});
test('the hop starts and ends on the ground', () => { assert.equal(hopAt(-0.1), 0); assert.equal(hopAt(0), 0); assert.ok(hopAt(LAND / 2) > 0.3); assert.equal(hopAt(LAND), 0); assert.ok(BREATH > 0 && POP < LAND); });
test('what is lent for one picture comes back exactly, also when it was taken twice', () => {
  const l = new Loan(), a = new THREE.Group(), b = new THREE.Group(); a.add(b); a.position.set(1, 2, 3); b.rotation.set(0.3, 0.2, 0.1); b.scale.set(1, 2, 1); const was = [a, b].map((o) => [...o.position, ...o.quaternion.toArray(), o.rotation.x, ...o.scale]), box = { v: 1 }; for (let i = 0; i < 3; i++) { l.take(a).position.x += 4; l.take(a).position.x += 4; l.put(b, new THREE.Matrix4().makeRotationX(1)); l.fix(box, 'v', 2); l.fix(box, 'v', 3); l.back(); assert.deepEqual([a, b].map((o) => [...o.position, ...o.quaternion.toArray(), o.rotation.x, ...o.scale]), was); assert.ok(b.matrixAutoUpdate); assert.equal(box.v, 1); }
});
test('a gag that breaks is over, and the match goes on', () => {
  const g = match('tennis'), h = (g.hic = new Hic(g, 'tennis')); let ended = 0; Object.assign(h, { id: 'moon', at: T - 5000, step: 4, gag: { draw() { h.loan.take(g.av[0].root).position.y = 9; throw new Error('oh'); }, end() { ended++; } }, when() {} }); const was = g.av[0].root.position.y, n = told.length; hic.draw(g, 0.016); assert.equal(told.length, n + 1, 'and we hear of it'); assert.equal(g.av[0].root.position.y, was); assert.equal(ended, 1); assert.equal(h.id, ''); hic.draw(g, 0.016); hic.hear(g, 'tennis', { t: 'ev', k: 'point' }); hic.end(g);
});
/** A match in the middle of it, begun as a real one: from the start message, with everything that decides about the end. */
async function middle(game, id, { calm = false, forced = false } = {}) {
  const g = match(game, { calm }); hic.hear(g, game, { t: 'start', at: T }); await wait(); await wait(); g.hic.end(); const h = (g.hic = new Hic(g, game)), f = files[id === 'heads' ? 'heads' : game]; Object.assign(h, { id, start: T, forced, at: T + 900 }); f[id].ready?.(h); Object.assign(h, { gag: f[id], when: files[game].when, tick: files[game].tick });
  return { g, h, go: async (ms, each) => { for (const to = T + ms; T < to;) { g.step(); hic.draw(g, 0.016); each?.(); g.scene.onAfterRender(); await wait(); } } };
}
test('when the match is over in the middle of it, so is this, within a second', async () => {
  for (const { id, ...games } of GAGS) for (const game of ['tennis', 'dance', 'fight'].filter((k) => games[k])) for (const calm of [false, true]) {
    const { g, h, go } = await middle(game, id, { calm, forced: true }); await go(3000); assert.equal(h.step, 4, `${game} ${id}: in the middle`); if (game === 'tennis') assert.equal(h.till, 0, 'nobody has said yet when it ends'); g.over = true; await go(1000); assert.equal(h.step, 9, `${game} ${id}, calm ${calm}: step ${h.step}`); const { till } = h; await go(200); assert.equal(h.till, till, 'and the end stays where it is'); hic.end(g); g.av.forEach((a) => a.dispose());
  }
  const { g, h, go } = await middle('dance', 'heads'); h.start = T - files.dance.DROP * 60000 / 112 + 1500; await go(4000); assert.equal(h.step, 4); g.over = true; await go(1000); assert.equal(h.step, 9, 'at its usual moment, too'); hic.end(g);
  const b = await middle('dance', 'heads', { forced: true }); b.g.over = true; await b.go(1500); assert.equal(b.h.step, 0, 'and after the end none begins'); hic.end(b.g);
});
test('heads, in the dance: the names are hidden meanwhile', async () => {
  for (const calm of [false, true]) { const { g, h, go } = await middle('dance', 'heads', { calm, forced: true }); let n = 0; await go(16500, () => { if (h.step > 2 && h.u < 0.9) { n++; for (const e of g.who) assert.equal(e.style.visibility, 'hidden'); } }); assert.ok(n > 500); assert.equal(h.step, 9); for (const e of g.who) assert.equal(e.style.visibility, '', 'and then they are back'); hic.end(g); }
  const { g, go } = await middle('dance', 'heads', { forced: true }); await go(3000); hic.end(g); for (const e of g.who) assert.equal(e.style.visibility, '');
});
test('moon: at the very beginning nobody moves who serves or has a ball coming', async () => {
  for (const [phase, server, calm, who] of [['point', 0, false, [1, 1]], ['serve', 0, false, [0, 1]], ['serve', 1, false, [1, 0]], ['rally', 0, false, [0, 0]], ['point', 0, true, [0, 0]]]) {
    const { g, h, go } = await middle('tennis', 'moon', { calm }), step = g.step, over = [0, 0]; g.step = () => { step(); g.shot = null; g.phase = phase; g.server = server; }; await go(3000, () => g.av.forEach((a, i) => { if (Math.cos(a.root.rotation.x) < -0.9) over[i] = 1; })); assert.deepEqual(over, who, `${phase}, server ${server}, calm ${calm}`); assert.ok(h.t > 1.7); hic.end(g);
  }
});
test('ducklings: three on a phone, five on a big screen', () => {
  for (const [tall, n] of [[true, 3], [false, 5]]) { const h = { s: {}, W: { tall }, g: { cards: [] } }; files.dance.ducklings.ready(h); assert.deepEqual([0, 1].map((w) => h.s.ducks.filter((d) => d.w === w).length), [5, n]); }
});
test('what: nothing yellow while somebody serves', async () => {
  const { g, h, go } = await middle('tennis', 'what', { forced: true }), step = g.step; let serve = false; g.step = () => { step(); g.phase = serve ? 'serve' : 'point'; g.server = 0; if (serve) g.shot = null; }; await go(2500); const [mine, his] = h.s.arms; for (const l of [mine, his]) { l[1].n = 4; l[1].o.geometry = h.s.shapes[4]; } h.s.swap = [0, 0];
  await go(100); assert.equal(mine[1].n, 4, 'in the pause it may stay'); serve = true; await go(100); assert.equal(mine[1].n, 5); assert.equal(mine[1].o.geometry, h.s.shapes[5]); assert.equal(his[1].n, 4, 'he does not serve'); hic.end(g);
});
test('heads: only the dance has names over its heads, and in another game `who` may be a word', async () => {
  const { g, go } = await middle('tennis', 'heads', { forced: true }), n = told.length; g.who = 'clonk'; await go(3000); hic.end(g); assert.equal(told.length, n, String(told.at(-1)?.stack)); assert.equal(g.who, 'clonk'); assert.equal(g.crown, undefined);
});
