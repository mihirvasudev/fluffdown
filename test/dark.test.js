// A dark room, and a tracker that sees nobody: what the player is told, and what is tried again and when.
import test from 'node:test'; import assert from 'node:assert/strict';
let now = 1e6; Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => now } }); const { Tracker } = await import('../src/tracking.js'), { cardOf } = await import('../src/camcard.js');
/** A tracker whose camera and models run, and whose answers we make up. */
function rig(light) {
  const T = new Tracker(), told = [], video = { readyState: 4, videoWidth: 640, videoHeight: 480, currentTime: 0, paused: false }; T.hold(false); Object.assign(T, { video, state: 'on', wanted: true, run: {}, picAt: now, ansAt: now, emptyAt: now, busy: false }); T.heal = (why) => { T.hurt++; told.push([why, now, T.hurt > 1 ? 'processor' : 'chip']); T.emptyAt = now; };
  const go = (ms, { move = 0.05, seen = false } = {}) => { for (const end = now + ms; now < end;) { now += 33; T.picAt = T.newAt = T.ansAt = now; if (seen) T.sawAt = now; T.stir({ on: true, amount: move, light, dark: light < 20, still: 0, x: 0.6, y: 0.5, dx: 0, dy: 0 }, now, now); if (now % 500 < 33) T.check(); T.mark(); } }; T.tickAt = now; return { T, told, go };
}
test('in a dark room the card says so within two seconds, and is gone as soon as somebody is seen', () => {
  for (const light of [8, 29, 45]) { const { T, go } = rig(light); go(1900); assert.equal(cardOf(T.health, now), 'dark', `light ${light}`); go(400, { seen: true }); assert.equal(T.health.state, 'seeing'); if (light > 20) /* almost black: it stays for a while, even so */ assert.equal(cardOf(T.health, now), ''); }
  const { T, go } = rig(120); go(2500); assert.equal(T.health.state, 'nobody');
});
test('nobody seen where much moves: other models after six seconds, back to the quick ones if that was no help, and then peace', () => {
  const a = rig(120), t0 = now; a.go(40000); assert.deepEqual(a.told.map((x) => x[2]), ['processor', 'chip']); assert.ok(a.told[0][1] - t0 < 7500, `${a.told[0][1] - t0}`);
  const b = rig(120); b.go(8000); b.go(3000, { seen: true }); b.go(20000); assert.deepEqual(b.told.map((x) => x[2]), ['processor'], 'what helped stays'); const c = rig(29); c.go(30000); assert.equal(c.told.length, 0, 'darkness is not the fault of the chip'); const d = rig(120); d.go(30000, { move: 0.001 }); assert.equal(d.told.length, 0, 'an empty room');
});
test('the models are told when it is dark', async () => { for (const [light, dim] of [[29, true], [120, false]]) { const { T, go } = rig(light), sent = []; globalThis.createImageBitmap = async () => ({ close() {} }); T.w = { postMessage: (m) => sent.push(m) }; go(40); T.fresh = now; T.busy = false; await T.ship(); assert.equal(sent.at(-1).dim, dim); } });
