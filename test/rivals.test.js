import test from 'node:test'; import assert from 'node:assert/strict';
import { ORDER, PRIDE, RIVALS, climb, isPride, isRival, nextRival, rivalOf, rivalProfile } from '../shared/rivals.js';
import { ADJ, LOOK, NOUN, cleanLook, cleanProfile, nameText } from '../shared/catalog.js';

test('six rivals, each with a short name, a look from the wardrobe and an old name for old pages', () => {
  assert.equal(ORDER.length, 6); assert.equal(new Set(ORDER.map((id) => RIVALS[id].name)).size, 6);
  for (const id of ORDER) {
    const p = rivalProfile(id), { name, look } = RIVALS[id]; assert.match(name, /^[A-Z][a-z]{3,7}$/); assert.equal(nameText(p.name), name); assert.equal(rivalOf(p), id); assert.deepEqual(cleanLook(look), look, id);
    const [a, n, k] = p.name; assert.ok(ADJ[a] && NOUN[n] && k > 0 && k < 100); assert.equal(`${ADJ[a]} ${NOUN[n]} ${k}`, nameText([a, n, k])); assert.ok(look.species < LOOK.species.length);
    p.look.hat = 5; assert.notEqual(RIVALS[id].look.hat, 5, 'everybody gets a copy');
  }
});
test('nobody can pretend to be a rival', () => {
  const p = cleanProfile({ ...rivalProfile('flump'), rival: 'flump' }); assert.equal(rivalOf(p), ''); assert.equal(p.name.length, 3); assert.notEqual(nameText(p.name), 'Flump');
  for (const x of [undefined, null, 1, 'toString', '__proto__', 'constructor', ['flump'], {}]) { assert.equal(isRival(x), false); assert.equal(rivalOf({ name: [0, 0, 0, x] }), ''); } assert.equal(rivalOf(null), ''); assert.equal(nameText([0, 0, 0, 'constructor']), nameText([0, 0, 0]));
});
test('you meet them one after the other, and after all six in any order', () => {
  const met = []; for (let i = 0; i < 6; i++) met.push(nextRival(met)); assert.deepEqual(met, ORDER); assert.deepEqual([nextRival([], { cam: true }), nextRival(['flump'], { cam: true }), nextRival(['flump', 'copycat'], { cam: true })], ['flump', 'copycat', 'dozy']);
  assert.equal(nextRival(['dozy', 'nobody']), 'flump'); for (let i = 0; i < 200; i++) assert.notEqual(nextRival(ORDER, { last: 'blip' }), 'blip'); assert.ok(isRival(nextRival(ORDER, { rnd: () => 0.999999 })));
});
test('pride: one step up for a win, two back for a loss, and the further ahead he is, the sillier', () => {
  assert.deepEqual([climb(0, true), climb(0, false), climb(1, false), climb(5, true), climb(5, false), climb('x', true), climb(99, false)], [1, 0, 0, 5, 3, 1, 0]); for (const v of [-1, 6, 1.5, '1', null, NaN]) assert.equal(isPride(v), false);
  for (const [i, p] of PRIDE.entries()) { assert.equal(p.trip.length, 6); assert.equal(p.save.length, 3); for (const x of [...p.trip, ...p.save, p.floor]) assert.ok(x >= 0 && x <= 1); for (let k = 1; k < 5; k++) assert.ok(p.trip[k] >= p.trip[k - 1], `step ${i}`); if (i) for (let k = 0; k < 6; k++) assert.ok(p.trip[k] <= PRIDE[i - 1].trip[k], `step ${i} is prouder than the one before`); }
});
