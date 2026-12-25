import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import tcp from 'node:net';
import os from 'node:os';
import path from 'node:path';
import WebSocket, { WebSocketServer } from 'ws';
import { Net } from '../src/net.js';
import { FAST, LEAD } from '../shared/match.js'; import { rivalOf } from '../shared/rivals.js'; import { TOSS } from '../shared/tennis.js';
const PORT = await new Promise((r) => { const s = tcp.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); }), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fd-online-')), DATA = path.join(dir, 'm.json'); // a folder of its own: process ids come back, and then a test would begin with the people of an old one
const srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, DATA_FILE: DATA } });
await new Promise((r) => srv.stdout.once('data', r)); test.after(async () => { srv.kill(); await new Promise((r) => srv.on('exit', r)); fs.rmSync(dir, { recursive: true, force: true }); });
let id = 0;
async function client(origin) {
  const ws = new WebSocket(`ws://localhost:${PORT}/play`, origin ? { origin } : {}), log = [], tok = `token-number-${String(++id).padStart(8, '0')}`; ws.on('message', (d) => log.push(JSON.parse(d)));
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  const c = { log, ws, send: (m) => ws.send(JSON.stringify(m)), wait: async (t, f = () => true) => { for (let i = 0; i < 300; i++) { const k = log.findIndex((m) => m.t === t && f(m)); if (k >= 0) return log.splice(k, 1)[0]; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`no ${t}`); } };
  c.send({ t: 'hello', token: tok, profile: { name: [id, id, id], country: 'jp', look: {}, email: 'secret@x.y' } }); await c.wait('hello'); return c;
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
test('strangers are paired, see only public fields, and exchange only library moves', async () => {
  const a = await client(), b = await client(); a.send({ t: 'queue', game: 'dance' }); await a.wait('queued'); b.send({ t: 'queue', game: 'dance' });
  const m = await a.wait('match'); await b.wait('match'); assert.deepEqual(Object.keys(m.rival).sort(), ['country', 'look', 'name']); assert.ok(!JSON.stringify(m).includes('secret') && !JSON.stringify(m).includes('token'));
  a.send({ t: 'pose', p: Array(35).fill(50) }); a.send({ t: 'pose', m: 99 }); a.send({ t: 'pose', m: -1 }); a.send({ t: 'pose', m: '3' }); a.send({ t: 'pose', m: [3] }); a.send({ t: 'pose', m: 3, p: Array(35).fill(50), note: 'hi' });
  assert.deepEqual(await b.wait('pose'), { t: 'pose', m: 3 }, 'only the move number arrives'); assert.equal(b.log.some((x) => x.t === 'pose'), false, 'raw body data and bad numbers never do');
  a.send({ t: 'pose', p: [1, 2, 3] }); a.send({ t: 'emote', i: 'you smell' }); a.send({ t: 'emote', i: 99 }); a.send({ t: 'constructor' }); a.ws.send('{bad'); a.send({ t: 'emote', i: 1 }); assert.equal((await b.wait('emote')).i, 1); assert.equal(b.log.some((x) => x.t === 'pose'), false);
  a.send({ t: 'ready' }); b.send({ t: 'ready' }); await a.wait('start'); await b.wait('start');
  b.send({ t: 'report', reason: 0 }); await b.wait('notice', (x) => x.code === 'reported'); await a.wait('left');
  a.send({ t: 'queue', game: 'dance' }); await a.wait('queued'); b.send({ t: 'queue', game: 'dance' }); await b.wait('queued'); await nap(150); assert.ok(!a.log.some((x) => x.t === 'match'), 'never re-matched after a report'); a.ws.close(); b.ws.close();
});
test('friends play from a room, and other sites cannot connect', async () => {
  const a = await client(), b = await client(), c = await client(); a.send({ t: 'create', game: 'tennis' }); const { code } = await a.wait('room'); b.send({ t: 'join', code: code.toLowerCase() }); await b.wait('room'); c.send({ t: 'join', code }); assert.equal((await c.wait('notice')).code, 'full'); a.send({ t: 'rdy', s: 2 }); b.send({ t: 'rdy', s: 2 }); assert.equal((await b.wait('match')).game, 'tennis');
  a.send({ t: 'pose', m: 3 }); a.send({ t: 'ready' }); b.send({ t: 'ready' }); const s = await a.wait('ev', (x) => x.k === 'serve'); const [h, o, seat] = s.who === 0 ? [a, b, 0] : [b, a, 1]; o.send({ t: 'ev', e: { k: 'hit', x: 0, style: 0, q: 1, at: Date.now() } }); h.send({ t: 'ev', e: { k: 'hit', x: 0.5, style: 1, q: 1, at: Date.now() } }); assert.equal((await o.wait('ev', (x) => x.k === 'shot')).by, seat); assert.equal(b.log.some((x) => x.t === 'pose'), false, 'tennis shares no pose at all');
  await assert.rejects(client('https://evil.example')); for (const x of [a, b, c]) x.ws.close();
});
test('the page measures its way to the match servers again after some minutes, and one slow time does not count', async (t) => {
  const srv = new WebSocketServer({ port: 0 }), got = []; let slow = 0; await new Promise((r) => srv.on('listening', r)); srv.on('connection', (ws) => ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'hello') ws.send(JSON.stringify({ t: 'hello', relays: [{ id: 'us', url: `http://localhost:${srv.address().port}` }] })); if (m.t === 'ping') setTimeout(() => ws.send(JSON.stringify({ t: 'pong', c: m.c, s: Date.now() })), slow); if (m.t === 'near') got.push(m.ms.us); }));
  const was = globalThis.location; globalThis.location = { protocol: 'http:', host: `localhost:${srv.address().port}` }; const net = new Net(() => {}); t.after(() => { globalThis.location = was; net.line?.end(); clearTimeout(net.S); srv.clients.forEach((c) => c.terminate()); srv.close(); }); const some = async (n) => { for (let i = 0; i < 400 && got.length < n; i++) await nap(10); assert.equal(got.length, n); };
  await net.connect({}); await some(1); const first = got[0]; assert.ok(net.S, 'it will look again'); const real = performance.now.bind(performance); let on = 0; t.mock.method(performance, 'now', () => real() + on); slow = 250; on = 6 * 60000; net.scout(1); await some(2); assert.equal(got[1], first, 'the best of the last few'); for (let i = 3; i < 5; i++) { on += 6 * 60000; net.scout(1); await some(i); } assert.ok(got[3] > 200, 'slow for a quarter of an hour is slow'); const link = net.matchLink({ rival: {} }); slow = 0; on += 6 * 60000; net.scout(1); await nap(300); assert.equal(got.length, 4, 'never during a match'); link.close();
});

// ---------- the six robots ----------
const mine = (l) => l.filter((m) => m.k === 'shot' && m.by === 0).length, gag = (m) => m.k === 'gag';
/** Somebody who asks for a match and gives every ball back in time, until `enough` says so. Gives who came, how long it took to the first ball, and everything they heard. */
async function returns(ask, enough, c) {
  c ||= await client(); const heard = [], r = { heard }, hit = (at) => setTimeout(() => c.ws.readyState === 1 && c.send({ t: 'ev', e: { k: 'hit', at: Date.now() } }), at - Date.now()); let me = 0;
  c.ws.on('message', (d) => { const m = JSON.parse(d); heard.push(m); if (m.t === 'match') { r.rival = m.rival; me = m.you; c.send({ t: 'ready' }); } if (m.t === 'start') r.lead = m.at - Date.now(); if (m.k === 'serve' && m.who === me) hit(m.at + m.lead + TOSS.top); if (m.k === 'shot' && m.by !== me) hit(m.at + m.T); });
  c.send(ask); for (let i = 0; i < 9000 && !enough(heard); i++) await nap(10); assert.ok(enough(heard), JSON.stringify(heard.slice(-5))); c.ws.close(); return r;
}
test('an old page meets a stranger who plays as ever, a new page gets the robot it asks for, and two people never see a mishap', async () => {
  const robot = { t: 'robot', game: 'tennis' }, words = { who: 'dozy', pride: 0, fast: true }, four = (l) => mine(l) >= 4, told = (l) => { const i = l.findIndex(gag); return i >= 0 && l.slice(i).some((m) => m.k === 'point'); }, walker = await client(); walker.send({ t: 'town' }); const { all } = await walker.wait('town'), bot = all.find((p) => p.bot), a = await client(), b = await client(); a.send({ t: 'queue', game: 'tennis', ...words }); await a.wait('queued');
  const [old, plain, odd, proud, tapped, ...two] = await Promise.all([returns(robot, four), returns({ ...robot, who: 'dozy', pride: 99, fast: 'yes' }, four), returns({ ...robot, who: '__proto__', pride: 0, fast: 1 }, four), returns({ ...robot, ...words }, told), returns({ t: 'ask', id: bot.id, game: 'tennis', pride: 0, fast: true }, told, walker), returns({ t: 'near' }, (l) => l.filter((m) => m.k === 'shot').length >= 8, a), returns({ t: 'queue', game: 'tennis', ...words }, (l) => l.filter((m) => m.k === 'shot').length >= 8, b)]);
  const soon = (r, ms) => assert.ok(r.lead <= ms && r.lead > ms - 900, `${r.lead} ms to the first ball`); for (const r of [old, plain, odd, ...two]) { soon(r, LEAD); assert.ok(!r.heard.some(gag)); } for (const r of [proud, tapped]) soon(r, FAST);
  for (const r of [old, odd]) { assert.equal(r.rival.name.length, 3); assert.equal(rivalOf(r.rival), ''); assert.equal(r.rival.bot, true); } assert.deepEqual([rivalOf(plain.rival), rivalOf(proud.rival), proud.rival.bot], ['dozy', 'dozy', true]); assert.deepEqual(tapped.rival.name, bot.name); assert.ok(two.every((r) => r.rival && !r.rival.bot && rivalOf(r.rival) === ''));
  for (const { heard } of [proud, tapped]) { const i = heard.findIndex(gag), g = heard[i], s = heard[i - 1], p = heard.slice(i).find((m) => m.k === 'point'); assert.deepEqual([s.k, s.by, s.at + s.T], ['shot', 0, g.at], 'right behind your stroke'); assert.deepEqual(g, { t: 'ev', k: 'gag', who: 1, yes: 'trip', at: g.at }); assert.equal(p.who, 0); }
});
