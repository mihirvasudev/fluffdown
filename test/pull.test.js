import test from 'node:test'; import assert from 'node:assert/strict';
import { PULL, spring, strain } from '../src/pots.js'; import { Wave } from '../src/waving.js'; import { THINGS, thing, clearThings } from '../src/things.js';
test('pulling: it stretches to [0.86, 1.35] by 260 ms, the hands slip once, and at 420 ms it is ready to pop', () => {
  assert.deepEqual(PULL, { slip: 0.26, pop: 0.42 }); const a = strain(0, false), b = strain(0.2599, false), c = strain(0.34, false); assert.ok(a.sy === 1 && a.sx === 1); assert.ok(Math.abs(b.sy - 1.35) < 0.01 && Math.abs(b.sx - 0.86) < 0.01, `${b.sx} ${b.sy}`); assert.ok(c.slip && c.sy < 1); assert.ok(strain(2, false).sy > 1.3, 'without an answer it goes on holding'); assert.ok(strain(0.25, true).sy < 1.13 && strain(0.25, true).lean === 0, 'calm: a third, and no leaning');
});
test('a knock is over after a while, and nothing gets flatter than half', () => { let low = 9; for (let t = 0; t < 2; t += 0.01) low = Math.min(low, spring(t, 0.46)); assert.ok(low > 0.5); assert.equal(spring(-1), 1); assert.equal(spring(3), 1); });
test('moving: two pictures over 2.5 percent are one deed, then half a second of rest; the first one that moves only squashes', () => {
  const w = new Wave(); assert.equal(w.see(0.002, 0), ''); assert.equal(w.see(0.04, 0.1), 'stir'); assert.equal(w.see(0.05, 0.13), 'go'); for (let t = 0.16; t < 0.62; t += 0.03) assert.equal(w.see(0.09, t), ''); assert.equal(w.see(0.09, 0.64), 'stir'); assert.equal(w.see(0.09, 0.67), 'go'); const v = new Wave(); assert.equal(v.see(0.015, 1), 'stir'); for (let i = 0; i < 40; i++) assert.equal(v.see(0.015, 1 + i / 30), ''); /* somebody who only sways a little sets nothing off */
});
test('all twelve things, in both coats: at most 2,200 triangles with their ink, and every trick can be played at any moment', () => {
  let sum = 0, n = 0; for (const name of Object.keys(THINGS)) for (const coat of [0, 1]) { const o = thing(name, coat); let k = 0; o.traverseVisible((m) => { if (m.isMesh) k += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); assert.ok(k <= 2200, `${name} ${coat}: ${k}`); sum += k; n++; for (const calm of [false, true]) for (let s = 0; s < 4; s += 0.07) { o.userData.play(s + 5, calm, s, s); o.traverse((m) => assert.ok([m.position.x, m.position.y, m.scale.x, m.scale.y, m.rotation.z].every(Number.isFinite), `${name} at ${s}`)); } }
  assert.ok(sum / n < 1700, `average ${sum / n}`); console.log('triangles on average', Math.round(sum / n)); clearThings();
});
