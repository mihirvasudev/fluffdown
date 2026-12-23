import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import os from 'node:os'; import path from 'node:path'; import WebSocket from 'ws';
import { PLACES, RX, RZ, SOLID, SAY, roll, stand, step } from '../shared/town.js'; import { cleanProfile } from '../shared/catalog.js';
const PORT = 5393, srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, DATA_FILE: path.join(os.tmpdir(), `fd-town-${process.pid}.json`) } }); await new Promise((r) => srv.stdout.once('data', r)); test.after(() => srv.kill());
const free = (x, z) => SOLID.every(([a, b, r]) => Math.hypot(x - a, z - b) >= r) && Math.hypot(x / RX, z / RZ) < 1.05;
test('you can walk from anywhere to anywhere without getting stuck or through things', () => {
  for (let i = 0; i < 400; i++) { const [x, z] = stand(Math.random() * 50 - 25, Math.random() * 40 - 20), [tx, tz] = stand(Math.random() * 50 - 25, Math.random() * 40 - 20), p = { x, z, tx, tz }; let n = 0; while (step(p, 0.1) && n++ < 400) assert.ok(free(p.x, p.z)); assert.ok(n < 400, `stuck going from ${x},${z} to ${tx},${tz}`); }
  for (const k in PLACES) assert.deepEqual(stand(...PLACES[k].at), PLACES[k].at, `${k} is reachable`); assert.deepEqual(stand(NaN, NaN).map(Number.isFinite), [true, true]);
  const b = { x: 3, z: 3, vx: -9, vz: 8 }; for (let i = 0; i < 200; i++) { roll(b, 0.1); assert.ok(free(b.x, b.z)); }
});
let n = 0; async function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/play`), log = []; ws.on('message', (d) => log.push(JSON.parse(d))); await new Promise((r) => ws.on('open', r)); const send = (m) => ws.send(JSON.stringify(m));
  const wait = async (t, f = () => true) => { for (let i = 0; i < 200; i++) { const k = log.findIndex((m) => m.t === t && f(m)); if (k >= 0) return log.splice(k, 1)[0]; await new Promise((r) => setTimeout(r, 20)); } throw new Error(`no ${t}`); };
  send({ t: 'hello', token: `town-token-number-${++n}-xx`, profile: { ...cleanProfile({ country: 'jp' }), email: 'secret@x.y' } }); await wait('hello'); send({ t: 'town' }); const town = await wait('town'); return { ws, log, send, wait, id: town.you, town };
}
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
test('people meet in the square, can only say listed things, and challenge each other', async () => {
  const a = await client(), b = await client(); const seen = await a.wait('in', (m) => m.p.id === b.id); assert.deepEqual(Object.keys(seen.p).sort(), ['country', 'id', 'look', 'name', 'tx', 'tz', 'x', 'z']); assert.equal(b.town.all.filter((p) => p.bot).length, 6); assert.ok(b.town.all.some((p) => p.id === a.id));
  b.send({ t: 'walk', x: 4, z: 5 }); assert.equal((await a.wait('walk', (m) => m.id === b.id)).tx, 4); b.send({ t: 'walk', x: 1e9, z: 'x' }); const far = await a.wait('walk', (m) => m.id === b.id); assert.ok(Math.abs(far.tx) <= RX);
  for (const i of ['rude words', 99, -1, 1.5, null, {}]) { b.send({ t: 'say', i }); b.send({ t: 'act', i }); } b.send({ t: 'say', i: 6 }); assert.equal(SAY[(await a.wait('say', (m) => m.id === b.id)).i], 'Love your outfit!'); assert.ok(!a.log.some((m) => ['say', 'act'].includes(m.t) && m.id === b.id));
  a.send({ t: 'ask', id: b.id, game: 'dance' }); await b.wait('ask', (m) => m.id === a.id); b.send({ t: 'answer', id: a.id, yes: false }); await a.wait('no'); await nap(1600); a.send({ t: 'ask', id: b.id, game: 'dance' }); assert.equal((await a.wait('no')).code, 'later');
  b.send({ t: 'ask', id: a.id, game: 'tennis' }); await a.wait('ask'); a.send({ t: 'answer', id: b.id, yes: true }); assert.equal((await a.wait('match')).game, 'tennis'); await b.wait('match');
  a.send({ t: 'leave' }); a.send({ t: 'town' }); await a.wait('town'); a.ws.close(); b.ws.close();
});
test('an answer nobody asked for does nothing, robots say yes, and a blocked person is gone for good', async () => {
  const a = await client(), b = await client(); b.send({ t: 'answer', id: a.id, yes: true }); await nap(100); assert.ok(!a.log.some((m) => m.t === 'match'));
  a.send({ t: 'report', id: b.id, reason: 0 }); const t2 = await a.wait('town'); assert.ok(!t2.all.some((p) => p.id === b.id)); await b.wait('out', (m) => m.id === a.id); a.send({ t: 'untown' }); a.send({ t: 'town' }); assert.ok(!(await a.wait('town')).all.some((p) => p.id === b.id));
  const bot = b.town.all.find((p) => p.bot); b.send({ t: 'ask', id: bot.id, game: 'dance' }); const m = await b.wait('match'); assert.deepEqual(m.rival.name, bot.name); assert.equal(m.rival.bot, true); a.ws.close(); b.ws.close();
});
