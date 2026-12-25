import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Clock, Net, dial } from '../src/net.js'; import { nextSound } from '../src/audio.js'; import { files } from '../server/files.js'; import { plan, usesOf } from '../vite.config.js'; import { ends, until, within } from './ends.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** A line to the other side of the world: 250 ms there and back, give or take 60, and now and then a lost packet that costs a second trip. The same pings a page really sends. */
function far(seed, secs, { rtt = 250, jit = 60, loss = 0.02, skew = 0, each } = {}) {
  let t = 0, at = 0, last = 0; const r = rng(seed), TRUE = 1.7e12, c = new Clock(() => t), way = () => (rtt + (r() * 2 - 1) * jit) / 2 + (r() < loss ? rtt : 0), ev = [], srv = (x) => TRUE + x * (1 + skew);
  for (let n = 0; at < secs * 1000; n++) { const up = way(), down = way(), got = Math.max(last, at + up + down); last = got; ev.push([got, at, Math.floor(srv(at + up))]); at += n < 7 ? 150 : n < 10 ? 900 : 4000; }
  ev.sort((a, b) => a[0] - b[0]); let i = 0, prev = null; for (; t < secs * 1000; t += 16) { while (i < ev.length && ev[i][0] <= t) { const [g, s, v] = ev[i++]; const was = t; t = g; c.add(s, v); t = was; } const now = c.now(t); each?.(t, now - srv(t), prev === null ? 16 : now - prev, c); prev = now; } return c;
}
test('the shared clock is right within a few hundredths of a second, from 250 ms away', () => {
  const start = [], later = []; for (let s = 1; s <= 200; s++) far(s * 7919, 60, { each: (t, e) => { if (t === 3008) start.push(Math.abs(e)); if (t === 59200) later.push(Math.abs(e)); } });
  const q = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(l.length * p)];
  assert.ok(q(start, 0.5) < 15 && q(start, 0.95) < 35, `after 3 s: half within ${q(start, 0.5).toFixed(1)} ms, 95% within ${q(start, 0.95).toFixed(1)} ms`); assert.ok(q(later, 0.5) < 12 && q(later, 0.95) < 30, `after a minute: ${q(later, 0.5).toFixed(1)} and ${q(later, 0.95).toFixed(1)} ms`);
});
test('once settled it never jumps and never runs backwards', () => {
  for (let s = 1; s < 40; s++) far(s * 104729, 120, { skew: 4e-5, each: (t, e, step) => { if (t > 2500) assert.ok(step > 15.7 && step < 16.3, `a 16 ms frame moved the clock ${step.toFixed(2)} ms at ${t}`); } });
});
test('a computer that slept, or a server that changed its watch, is noticed at once', () => {
  let t = 0; const c = new Clock(() => t); for (let i = 0; i < 10; i++) { t += 300; c.add(t - 100, 5e6 + t - 50); } assert.ok(Math.abs(c.now() - 5e6 - t) < 1); t += 1000; c.add(t - 100, 9e6 + t - 50); assert.ok(Math.abs(c.now() - 5e6 - t) < 1, 'one odd answer is not believed'); t += 300; c.add(t - 100, 9e6 + t - 50); assert.ok(Math.abs(c.now() - 9e6 - t) < 1, 'two are'); c.add(NaN, 1); c.add(t + 50, 1); c.add(t, undefined); assert.ok(Math.abs(c.now() - 9e6 - t) < 1, 'nonsense is ignored');
});

// ---------- sound ----------
test('sounds come in order of need, and other games wait their turn', () => {
  const man = { fx: Object.fromEntries(['v_ko', 'odd', 'smash', 'grade3', 'tap'].map((k) => [k, {}])), need: { menu: ['tap'], dance: ['grade3', 'tap'], tennis: ['smash'], fight: ['v_ko'] } }, order = (o) => { const have = new Set(), l = []; for (let k; (k = nextSound(man, have, o)); have.add(k)) l.push(k); return l; };
  assert.deepEqual(order({ game: 'tennis' }), ['tap', 'smash', 'odd']); assert.deepEqual(order({ game: 'dance', all: false }), ['tap', 'grade3'], 'in a match nothing else'); assert.deepEqual(order({ game: 'dance', missed: ['v_ko', 'gone'], all: false }), ['v_ko', 'tap', 'grade3'], 'someone asked for it: straight to the front'); assert.deepEqual(order.call(0, { game: '' }).length, 2); delete man.need; assert.equal(order({}).length, 5, 'an old list still loads everything');
});
test('every sound is in exactly one pack, and the first pack is small', () => {
  const man = JSON.parse(fs.readFileSync('public/audio/manifest.json')), { need, home } = plan(man); assert.deepEqual(Object.keys(home).sort(), Object.keys(man.fx).sort()); assert.deepEqual(Object.keys(need), ['menu', 'dance', 'tennis', 'arena', 'fight']);
  const kb = (p) => Object.keys(home).filter((k) => home[k] === p).reduce((s, k) => s + (fs.statSync(`public/audio/${k}.mp3`, { throwIfNoEntry: false })?.size || 0), 0) / 1024; assert.ok(kb('menu') < 260, `the menu pack is ${kb('menu').toFixed(0)} KB`); for (const k of ['tap', 'shut', 'super']) assert.equal(home[k], 'menu'); for (const g of ['dance', 'tennis', 'arena', 'fight']) for (const k of ['win', 'lose', 'v_win', 'v_tie']) assert.ok(need[g].includes(k), `${g} needs ${k}`); assert.ok(need.dance.includes('grade3a') && need.tennis.includes('bounce'));
  assert.deepEqual(usesOf(['round1', 'round2', 'v_fire', 'kicka', 'odd'], "fx(`round${n}`); say('fire'); fx(x ? 'kick' : 0)"), ['round1', 'round2', 'v_fire', 'kicka']);
});
test('files with their content in the name are kept for good, the page never', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-speed-')), put = (f, b = 'x') => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), b); }; for (const f of ['index.html', 'assets/a-123.js', 'assets/audio/menu-1.bin', 'mp/1.5.0/v.wasm', 'art/a.png']) put(f); put('assets/a-123.js.br', 'z');
  const send = files(d, 'fluff.test', ['https://us.fluff.test', 'nonsense', 'javascript:alert(1)']), ask = (p, h = {}) => within(`an answer for ${p}`, new Promise((ok) => { let o; const res = { writeHead: (code, x) => { o = { code, h: x }; return res; }, end: () => ok(o) }; send({ method: 'HEAD', headers: h }, res, p); }));
  for (const f of ['/assets/a-123.js', '/assets/audio/menu-1.bin', '/mp/1.5.0/v.wasm']) assert.match((await ask(f)).h['cache-control'], /31536000,immutable/, f); assert.equal((await ask('/')).h['cache-control'], 'no-cache'); assert.match((await ask('/art/a.png')).h['cache-control'], /s-maxage=86400/); assert.equal((await ask('/assets/old-9.js')).h['cache-control'], 'no-store');
  const csp = (await ask('/')).h['content-security-policy']; assert.match(csp, /connect-src 'self' wss:\/\/fluff\.test wss:\/\/us\.fluff\.test https:\/\/storage/); assert.ok(!csp.includes('nonsense') && !csp.includes('alert'));
  const a = await ask('/assets/a-123.js', { 'accept-encoding': 'gzip, br' }); assert.equal(a.h['content-encoding'], 'br'); assert.equal((await ask('/assets/a-123.js', { 'if-none-match': `W/${a.h.etag}` })).code, 304, 'a CDN may weaken the tag'); assert.equal((await ask('/assets/a-123.js', { 'accept-encoding': 'gzip, br;q=0' })).h['content-encoding'], undefined); fs.rmSync(d, { recursive: true });
});

// ---------- the line ----------
/** Made-up sockets: `plan(url)` says what each new one does. took: how long each answer to a ping really took, because a busy computer is a slow line too. */
class Fake { constructor(url) { this.url = url; this.took = []; this.readyState = 0; this.sent = []; this.bufferedAmount = 0; Fake.all.push(this); Fake.plan?.(this); } open() { this.readyState = 1; this.onopen?.(); } get(m) { this.onmessage?.({ data: JSON.stringify(m) }); } send(s) { const m = JSON.parse(s); if (m.t === 'ping') { this.pings = (this.pings || 0) + 1; if (this.answer !== false) setTimeout(() => { this.took.push(performance.now() - m.c); this.get({ t: 'pong', c: m.c, s: Date.now() + (this.ahead || 0) }); }, 1); return; } this.sent.push(m); this.on?.(m); } die(code) { this.readyState = 3; this.onclose?.({ code }); } close() { this.readyState = 3; this.shut = true; } types() { return this.sent.map((m) => m.t); } }
const fresh = () => { Fake.all = []; Fake.plan = null; globalThis.WebSocket = Fake; globalThis.location = { protocol: 'https:', host: 'fluff.test' }; };
/** Whatever a test opened is put down after it, also when it failed halfway: a line that nobody puts down asks for ever whether it is alive, and this file would never end. */
const nets = new Set(), page = (hear = () => {}) => { const net = new Net(hear); nets.add(net); return net; };
test.afterEach(() => { for (const net of nets) { net.far?.close(); net.missed = net.room = false; net.line?.end(); net.missed = false; clearTimeout(net.S); clearTimeout(net.H); } nets.clear(); }); ends();
test('when the first knock is lost, a second one gets in', async () => {
  fresh(); setTimeout(() => Fake.all[1]?.open(), 80); const ws = await dial('wss://x', { ms: 500, again: 40 }); assert.equal(ws, Fake.all[1]); assert.ok(Fake.all[0].shut, 'the slow one is put down'); fresh(); await assert.rejects(dial('wss://x', { ms: 60, again: 20 })); assert.ok(Fake.all.every((w) => w.shut)); const early = new Fake('early'); early.readyState = 1; assert.equal(await dial('wss://x', { first: early }), early);
});
async function online(got = []) { fresh(); Fake.plan = (w) => { if (w.url.endsWith('/play')) { w.on = (m) => m.t === 'hello' && w.get({ t: 'hello', v: 1 }); setTimeout(() => w.open(), 1); } }; const net = page((m) => got.push(m)); await within('hello from home', net.connect({})); return { net, home: Fake.all[0], got }; }
test('old poses never queue up behind a slow line', async () => {
  const { net, home } = await online(); home.sent.length = 0; home.bufferedAmount = 5000; for (let i = 0; i < 30; i++) net.send({ t: 'pose', m: i }); net.send({ t: 'ev', e: 1 }); assert.deepEqual(home.types(), ['ev'], 'what counts goes at once'); home.bufferedAmount = 0; await nap(90); assert.deepEqual(home.sent.filter((m) => m.t === 'pose'), [{ t: 'pose', m: 29 }], 'then only the newest pose'); home.die();
});
test('a match goes to the match server, keeps its own time, and comes home when it ends', async () => {
  const { net, home, got } = await online(); home.sent.length = 0; Fake.plan = (w) => { w.ahead = 5000; w.on = (m) => m.t === 'ticket' && setTimeout(() => w.get({ t: 'in' }), 1); setTimeout(() => w.open(), 5); };
  const link = net.matchLink({ rival: {}, at: { url: 'https://us.fluff.test', ticket: 'T' } }); link.send({ t: 'ready' }); const w = Fake.all[1]; assert.equal(w.url, 'wss://us.fluff.test/match'); await until('the seat on the match server, and then ready', () => w.sent.length > 1); await until('one answer to a ping on each line', () => w.took.length && home.took.length); assert.deepEqual(w.sent, [{ t: 'ticket', ticket: 'T' }, { t: 'ready' }], 'ready waited for the seat'); 
  const out = (f, by) => Math.min(...Array.from({ length: 9 }, () => Math.abs(f() - Date.now() - by))), may = (x) => Math.max(...x.took) / 2 + 5, off = [out(() => link.now(), 5000), may(w), out(() => net.now(), 0), may(home)]; assert.ok(off[0] < off[1] && off[2] < off[3], `each has its own clock, wrong by at most half a round trip: match server ${off[0].toFixed(1)} of ${off[1].toFixed(1)} ms, home ${off[2].toFixed(1)} of ${off[3].toFixed(1)}`);
  w.get({ t: 'start', at: 1 }); link.send({ t: 'ev', e: 2 }); link.send({ t: 'befriend' }); assert.equal(got.at(-1).t, 'start'); assert.deepEqual(home.types(), ['befriend'], 'everything else stays at home'); w.get({ t: 'end' }); w.die(4000); assert.equal(link.where, 'home'); assert.deepEqual(home.types(), ['befriend'], 'a normal ending is not a breakdown'); link.send({ t: 'leave' }); assert.equal(home.types().at(-1), 'leave'); home.die();
});
test('a match server that cannot be reached, or is lost, is never the player’s problem', async () => {
  const { net, home } = await online(), m = { rival: {}, at: { url: 'https://us.fluff.test', ticket: 'T' } }; let a = net.matchLink(m); a.send({ t: 'ready' }); home.sent.length = 0; Fake.all[1].die(); assert.equal((await nap(5), a.where), 'home'); assert.deepEqual(home.types(), ['ready'], 'ready, once, at home'); home.get({ t: 'home' }); assert.deepEqual(home.types(), ['ready']); a.close();
  Fake.plan = (w) => { w.on = (x) => x.t === 'ticket' && setTimeout(() => w.get({ t: 'in' }), 1); setTimeout(() => w.open(), 1); }; a = net.matchLink(m); a.send({ t: 'ready' }); await until('the seat on the match server', () => a.where === 'in'); home.sent.length = 0; Fake.all.at(-1).die(1006); assert.deepEqual(home.types(), ['ready'], 'lost in the middle'); a.send({ t: 'ev', e: 1 }); assert.equal(home.types().at(-1), 'ev');
  a = net.matchLink(m); a.send({ t: 'ready' }); await until('the seat on the match server', () => a.where === 'in'); home.sent.length = 0; home.get({ t: 'home' }); assert.deepEqual(home.types(), ['ready'], 'home asked for it back'); a = net.matchLink(m); await until('the seat on the match server', () => a.where === 'in'); home.sent.length = 0; a.close(); assert.equal(home.sent.length, 0, 'closing is quiet'); assert.equal(net.matchLink({ rival: { bot: 1 } }).where, 'home'); home.die();
});
test('delay to each match server is measured and told to home', async () => {
  fresh(); Fake.plan = (w) => { if (w.url.endsWith('/play')) { w.on = (m) => m.t === 'hello' && w.get({ t: 'hello', relays: [{ id: 'us', url: 'https://us.t' }, { id: 'eu', url: 'https://eu.t' }] }); setTimeout(() => w.open(), 1); } else if (w.url.includes('us.')) setTimeout(() => w.open(), 1); else setTimeout(() => w.die(), 1); };
  const net = page(); await within('hello from home', net.connect({})); const near = await until('the page tells home how far the match servers are', () => Fake.all[0].sent.find((m) => m.t === 'near')), us = Fake.all.find((w) => w.url.includes('us.')); assert.ok(near.ms.us > 0 && near.ms.us < Math.min(...us.took) + 60, JSON.stringify([near, us.took])); assert.ok(!('eu' in near.ms)); Fake.all[0].die();
});
test('a dead line is noticed when you come back, a slow one is left alone', async () => {
  const { home, net, got } = await online(); home.answer = true; net.poke(); await nap(2600); assert.ok(net.up); home.answer = false; net.poke(); await until('the dead line is given up', () => !net.up); assert.equal(got.at(-1).t, 'offline');
});
test('a server that answers pings and nothing else keeps nobody waiting', async () => { // a line that is alive says nothing about the match on it
  const { net, home } = await online(); Fake.plan = (w) => setTimeout(() => w.open(), 1); const link = net.matchLink({ rival: {}, at: { url: 'https://us.fluff.test', ticket: 'T' } }); link.send({ t: 'ready' }); home.sent.length = 0;
  globalThis.location = { protocol: 'https:', host: 'mute.test' }; const other = page(), no = assert.rejects(within('the page gives up on a home that never says hello', other.connect({})), /offline/); await until('the page gives up on a match server without a seat', () => link.where === 'home'); assert.deepEqual(home.types(), ['ready'], 'and plays at home'); assert.ok(net.up); await no; assert.ok(!other.up && !other.line);
});
