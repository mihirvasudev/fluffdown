import test from 'node:test';
import assert from 'node:assert/strict';
import { Lesson, PLAN, HINT, GIVE, PRAISE, END, wayOf, gradeTap, gradeBody, handsUp, swingDir, nextBeat, seen } from '../src/guidesteps.js';
import { MOVES, movePose, restPose } from '../shared/pose.js';

const run = (l, secs, dt = 1 / 60) => { const out = []; for (let t = 0; t < secs; t += dt) out.push(...l.tick(dt)); return out; };

test('a quick learner goes through every step in order and is done in under 20 seconds', () => {
  for (const g of ['dance', 'tennis']) {
    const l = new Lesson(g), ids = []; let t = 0; assert.deepEqual(l.begin(), ['try']);
    while (l.state !== 'over' && t < 60) { if (l.state === 'try') { if (ids.at(-1) !== l.id) ids.push(l.id); run(l, 1.8); t += 1.8; l.good(); } else { run(l, 0.1); t += 0.1; } }
    assert.deepEqual(ids, PLAN[g].map((s) => s.id)); assert.ok(t < 20, `${g} took ${t.toFixed(1)}s`); assert.equal(l.helped, 0);
  }
});
test('nobody gets stuck: with no input it hints after 4 seconds, moves on after 10, and always ends', () => {
  for (const g of ['dance', 'tennis']) {
    const l = new Lesson(g); l.begin(); assert.deepEqual(run(l, HINT - 0.1), []); assert.deepEqual(run(l, 0.2), ['hint']); assert.deepEqual(run(l, GIVE - HINT - 0.3), []); assert.deepEqual(run(l, 0.3), ['help']);
    const n = PLAN[g].length, rest = run(l, (n - 1) * GIVE + PLAN[g].length * PRAISE + END + 1); assert.equal(l.state, 'over'); assert.equal(rest.at(-1), 'over'); assert.equal(l.helped, n); // ten seconds a step, however many tries it wants
  }
});
test('two failed tries bring the hint early, and failing never adds waiting time', () => {
  const l = new Lesson('dance'); l.begin(); run(l, 0.5); l.bad(); assert.deepEqual(run(l, 0.1), []); l.bad(); assert.deepEqual(run(l, 0.1), ['hint']);
  for (let i = 0; i < 200 && l.state === 'try'; i++) { l.bad(); run(l, 0.1); } assert.equal(l.state, 'praise'); assert.equal(l.helped, 1);
});
test('doing it only counts while it is your turn, and a step wants all its tries', () => {
  const l = new Lesson('tennis'); assert.equal(l.good(), ''); l.begin(); assert.equal(l.good(), 'clear'); assert.equal(l.good(), ''); run(l, PRAISE + 0.05); assert.equal(l.id, 'aim'); assert.equal(l.good(), 'more'); assert.equal(l.good(), 'clear');
});
test('skip ends it at once from any state', () => {
  for (const w of [0, 0.5, 11, 30]) { const l = new Lesson('dance'); l.begin(); run(l, w); l.skip(); assert.equal(l.state, 'over'); assert.deepEqual(run(l, 20), []); }
});
test('it works out how you play, and a tap wins over the camera', () => {
  assert.equal(wayOf({ see: 'body', phone: true }), 'body'); assert.equal(wayOf({ see: 'arm', phone: true }), 'arm'); assert.equal(wayOf({ see: 'arm', palm: true, phone: true }), 'hand');
  assert.equal(wayOf({ see: '', phone: true }), 'touch'); assert.equal(wayOf({ see: '', phone: false }), 'key'); assert.equal(wayOf({ see: 'body', phone: true, tapped: 'touch' }), 'touch');
});
test('judging is the same as in the battle', () => {
  assert.deepEqual([0, 0.1, -0.1, 0.3].map((e) => gradeTap(e, true)), [3, 2, 2, 1]); assert.equal(gradeTap(0, false), 0);
  for (const k in MOVES) assert.equal(gradeBody(movePose(k), k), 3, k); assert.ok(gradeBody(restPose(), 'sun') < 2); assert.ok(handsUp(movePose('sky'))); assert.ok(!handsUp(restPose()));
});
test('swing directions', () => {
  assert.equal(swingDir({ vx: 0.2, vy: 1 }), 'up'); assert.equal(swingDir({ vx: 0.5, vy: -1 }), 'down'); assert.equal(swingDir({ vx: 1, vy: 0.2 }), 'side'); assert.equal(swingDir({ vx: 0, vy: 0.01 }), 'side'); assert.equal(swingDir({ vx: 0, vy: 0 }), 'side');
});
test('cards always land on a slow beat with time to get ready', () => { for (let b = 0; b < 40; b += 0.37) { const n = nextBeat(b); assert.equal(n % 4, 0); assert.ok(n - b >= 2.6 && n - b < 6.61); } });
test('only the first time, even when the browser refuses to remember', () => {
  assert.equal(seen.needed('zombies'), false); // no storage at all in node: remembered in memory
  assert.equal(seen.needed('dance'), true); seen.done('dance'); assert.equal(seen.needed('dance'), false); assert.equal(seen.needed('tennis'), true); seen.reset('dance'); assert.equal(seen.needed('dance'), true);
  const box = {}; Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); } } });
  seen.done('tennis'); assert.match(box.fd_guide, /tennis/); seen.reset('tennis'); assert.equal(seen.needed('tennis'), true);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('refused'); } }); seen.done('tennis'); assert.equal(seen.needed('tennis'), false); assert.doesNotThrow(() => seen.reset('tennis')); delete globalThis.localStorage;
});
test('in a room nobody is taught a game they have just played there', async (t) => {
  const { registerHooks } = await import('node:module'); registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
  const was = ['document', 'location', 'matchMedia'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]); t.after(() => { for (const [k, d] of was) d ? Object.defineProperty(globalThis, k, d) : delete globalThis[k]; }); for (const [k, value] of [['document', { title: '', addEventListener() {} }], ['location', { search: '', href: 'http://localhost/', hostname: 'localhost' }], ['matchMedia', () => ({ matches: false })]]) Object.defineProperty(globalThis, k, { configurable: true, writable: true, value });
  const { Room } = await import('../src/room.js'), sent = [], taught = [], app = { mode: 'room', song: 0 }, ui = { net: { send: (m) => sent.push(m) }, online: async () => true, decide: async () => true, needs: async () => true, camera() {}, learn: async (g) => { taught.push(g); } }; class Quiet extends Room { draw() {} }
  const room = () => { const R = new Quiet(app, ui); R.m = { me: 0, all: [{ s: 0 }, { s: 0 }] }; sent.length = taught.length = 0; return R; }, last = () => sent.filter((m) => m.t === 'rdy').at(-1)?.s;
  let R = room(); await R.ready(); assert.deepEqual(taught, ['dance'], 'the first time, and nobody is waiting'); assert.equal(last(), 2);
  R = room(); R.m.all[1].s = 2; await R.ready(); assert.deepEqual(taught, [], 'a friend is waiting'); R.played.add('dance'); R.m.all[1].s = 0; await R.ready(); assert.deepEqual(taught, [], 'Play again!'); assert.equal(last(), 2); R.game = 'tennis'; await R.ready(); assert.deepEqual(taught, ['tennis'], 'another game is new');
  const { readFileSync } = await import('node:fs'); assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /\nfunction results\(m\) \{\n  app\.room\?\.played\.add\(app\.last\);/, 'the page says so when a match is over');
});
