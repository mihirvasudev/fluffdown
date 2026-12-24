import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import net from 'node:net'; import os from 'node:os'; import path from 'node:path'; import WebSocket from 'ws';
import { ACTS, PLACES, REACH, RX, RZ, SNOWBALL, SOLID, SAY, aimAt, canHit, hit, isXmas, roll, stand, step } from '../shared/town.js'; import { Square } from '../shared/square.js'; import { XMAS } from '../src/xmas.js'; import { cleanProfile } from '../shared/catalog.js';
const PORT = await new Promise((r) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); }), srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, DATA_FILE: path.join(os.tmpdir(), `fd-town-${process.pid}.json`) } }); await new Promise((r) => srv.stdout.once('data', r)); test.after(() => srv.kill());
const free = (x, z) => SOLID.every(([a, b, r]) => Math.hypot(x - a, z - b) >= r) && Math.hypot(x / RX, z / RZ) < 1.05;
test('a walk always ends, without shuffling, also on a fast screen and right up against a stall', () => { // it used to go on for ever 98 times out of 100
  for (const hz of [60, 120, 10]) for (let i = 0; i < 600; i++) {
    const [x, z] = stand(Math.random() * 46 - 23, Math.random() * 23 - 11.5), o = SOLID[i % SOLID.length], [tx, tz] = stand(...(i % 3 ? [o[0] + (Math.random() - 0.5) * o[2] * 2, o[1] + (Math.random() - 0.5) * o[2] * 2] : [Math.random() * 46 - 23, Math.random() * 23 - 11.5])), p = { x, z, tx, tz }; let t = 0, turns = 0, px = 0, pz = 0;
    while (t < 20) { const a = p.x, b = p.z, on = step(p, 1 / hz); t += 1 / hz; const dx = p.x - a, dz = p.z - b; if (dx * px + dz * pz < -1e-6) turns++; assert.ok(Math.hypot(dx, dz) * hz < 5, 'nobody is faster than walking'); if (dx || dz) { px = dx; pz = dz; } if (!on) break; }
    assert.ok(t < 14, `never arrived: ${[x, z, tx, tz]}`); assert.ok(turns < 3, `shuffled ${turns} times: ${[x, z, tx, tz]}`);
  }
});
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

test('Christmas comes on 1 December and goes after 6 January, by itself', () => {
  for (const [d, yes] of [['2026-11-30T23:59', false], ['2026-12-01T00:00', true], ['2026-12-24T18:00', true], ['2027-01-01T00:00', true], ['2027-01-06T23:59', true], ['2027-01-07T00:00', false], ['2027-07-01T12:00', false], ['2031-12-05T12:00', true]]) assert.equal(isXmas(new Date(d)), yes, d); assert.equal(XMAS, isXmas());
});
test('old actions keep their numbers, and nobody can be pelted without end', () => {
  assert.deepEqual(ACTS.slice(0, 5), ['Wave', 'Dance', 'Cheer', 'Flop', 'Snowball!']); assert.equal(ACTS[SNOWBALL], 'Snowball!');
  const p = { id: 1, x: 0, z: 0 }, a = { id: 2, x: 2, z: 0 }, b = { id: 3, x: 4, z: 0 }, bot = { id: 4, x: 0, z: 5, bot: true }, far = { id: 5, x: REACH + 1, z: 0 }, all = [p, a, b, bot, far]; let t = 1e5;
  assert.equal(aimAt(p, all, t), a); hit(p, a, t); assert.equal(aimAt(p, all, t + 100), b, 'the next nearest while the first shakes it off'); assert.equal(aimAt(p, all, t + 100, 2), null, 'not even on purpose'); assert.ok(!canHit(a, 1, t + 9000) && canHit(a, 3, t + 4100), 'the same thrower waits longer'); assert.ok(canHit(a, 1, t + 10100));
  const c = { id: 6, x: 1, z: 1 }, waits = []; for (let i = 0, at = t; i < 5; i++) { hit([a, b][i % 2], c, at); let w = 0; while (!canHit(c, 99, at + w)) w += 500; waits.push(w); at += w; } assert.deepEqual(waits, [4500, 10500, 20500, 20500, 20500], 'a gang has to wait longer each time'); hit(c, a, t); assert.ok(canHit(c, 99, t + 2e5) && c.hits === 0, 'joining in starts it afresh');
  hit(a, b, t); assert.ok(canHit(a, 1, t + 4100), 'throwing back means you are playing'); assert.equal(aimAt(p, all, t + 100, 5), far, 'a chosen person may stand further away'); assert.equal(aimAt(p, all, t, 1), null); assert.equal(aimAt(p, all, t, 'x'), null);
});
test('a snowball travels as its own news, within the limits of every action, and robots throw back', () => {
  let t = 1e6; const sq = new Square({ now: () => t }), got = [[], []], P = got.map((l, i) => sq.join({ name: 'x', country: 'jp', look: {} }, (m) => l.push(m), [i * 1.5, 7])); clearInterval(sq.timer); const [a, b] = P; for (const q of sq.who.values()) if (q.bot) { q.x = q.tx = 20; q.z = q.tz = 0; q.next = Infinity; } const snow = () => got.map((l) => l.splice(0).filter((m) => m.t === 'snow'));
  snow(); sq.act(a, SNOWBALL); assert.deepEqual(snow(), [[], [{ t: 'snow', id: a.id, to: a.id }]], 'somebody who has only just arrived is left alone, so it lands on the thrower'); t += 5000; sq.act(a, SNOWBALL); sq.act(a, SNOWBALL); sq.act(a, 0); assert.deepEqual(snow(), [[], [{ t: 'snow', id: a.id, to: b.id }]], 'one action at a time');
  for (let i = 0; i < 8; i++) { t += 950; sq.act(a, [SNOWBALL, b.id]); } assert.equal(snow()[1].filter((m) => m.to === b.id).length, 0); for (const bad of [[SNOWBALL], [SNOWBALL, 'x'], [SNOWBALL, null], [0, b.id], [SNOWBALL, 1e9], {}, '4', 4.5]) { t += 950; sq.act(b, bad); } assert.ok(snow()[0].every((m) => m.to === b.id), 'nonsense hits nobody');
  const bot = [...sq.who.values()].find((q) => q.bot); Object.assign(bot, { x: 1, z: 8, tx: 1, tz: 8 }); let back = 0; for (let i = 0; i < 40; i++) { t += 11000; sq.act(a, [SNOWBALL, bot.id]); t += 3000; sq.last = t; sq.tick(); back += snow()[1].filter((m) => m.id === bot.id && m.to === a.id).length; } assert.ok(back > 5 && back < 36, `thrown back ${back} times`); sq.stop();
});
test('a snowball reaches the other people in the square, and the thrower only once', async () => {
  const a = await client(), b = await client(), far = b.town.all.find((p) => p.bot); a.send({ t: 'act', i: [SNOWBALL, far.id] }); const m = await b.wait('snow', (k) => k.id === a.id); assert.deepEqual(Object.keys(m).sort(), ['id', 't', 'to']); a.send({ t: 'act', i: 0 }); await nap(150); assert.ok(!a.log.some((k) => k.t === 'snow' && k.id === a.id)); assert.ok(!b.log.some((k) => k.t === 'act' && k.id === a.id)); a.ws.close(); b.ws.close();
});
test('a question card that is thrown away takes its timer along', async (t) => {
  const { registerHooks } = await import('node:module'); registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) }); const el = () => ({ setAttribute() {}, append() {}, remove() {}, style: {} }), was = globalThis.document; globalThis.document = { createElement: el, querySelector: el, addEventListener() {} }; t.after(() => { globalThis.document = was; }); const { Town } = await import('../src/town.js');
  t.mock.timers.enable({ apis: ['setTimeout'] }); const sent = [], T = Object.assign(Object.create(Town.prototype), { ui: { flag: () => '' }, app: { audio: { fx() {} } }, send: (m) => sent.push(m), speak() {}, ps: new Map(), cam() {}, count() {}, ball: {} }), p = (id) => ({ id, name: [1, 1, 1], country: 'jp' });
  T.asked(p(7), 'dance'); T.msg({ t: 'town', you: 1, all: [], ball: {} }); assert.equal(T.inv, null); t.mock.timers.tick(20000); assert.deepEqual(sent, [], 'it does not say no by itself later'); T.asked(p(7), 'dance'); T.asked(p(7), 'fight'); t.mock.timers.tick(14000); assert.deepEqual(sent, []); T.asked(p(8), 'fight'); assert.deepEqual(sent.splice(0), [{ t: 'answer', id: 7, yes: false }], 'somebody else asks: the first one hears it at once'); t.mock.timers.tick(15000); assert.deepEqual(sent, [{ t: 'answer', id: 8, yes: false }]);
});
