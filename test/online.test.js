import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
const PORT = 5391, DATA = path.join(os.tmpdir(), `fd-${process.pid}.json`);
const srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, DATA_FILE: DATA } });
await new Promise((r) => srv.stdout.once('data', r)); test.after(() => srv.kill());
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
