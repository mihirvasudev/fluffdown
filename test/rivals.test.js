import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ORDER, PRIDE, RIVALS, climb, isPride, isRival, nextRival, played, rivalOf, rivalProfile, tooEasy, whom } from '../shared/rivals.js';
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
test('pride: one step up for a win, two if it was too easy, two back for a loss, and the further ahead he is, the sillier', () => {
  assert.deepEqual([climb(0, true), climb(0, false), climb(1, false), climb(5, true), climb(5, false), climb('x', true), climb(99, false), climb(1, true, true), climb(5, true, true), climb(3, false, true)], [1, 0, 0, 5, 3, 1, 0, 3, 5, 1]); for (const v of [-1, 6, 1.5, '1', null, NaN]) assert.equal(isPride(v), false);
  for (const [i, p] of PRIDE.entries()) { assert.equal(p.trip.length, 6); assert.equal(p.save.length, 3); for (const x of [...p.trip, ...p.save, p.floor]) assert.ok(x >= 0 && x <= 1); for (let k = 1; k < 5; k++) assert.ok(p.trip[k] >= p.trip[k - 1], `step ${i}`); if (i) for (let k = 0; k < 6; k++) assert.ok(p.trip[k] <= PRIDE[i - 1].trip[k], `step ${i} is prouder than the one before`); }
});
test('beat him and the next one comes, lose and it is the same one again, prouder or meeker', () => {
  let s; assert.deepEqual(whom(s), { step: 0, who: 'flump' }); s = played(s, 'flump', true); assert.deepEqual(whom(s), { step: 1, who: 'dozy' }); assert.equal(whom(s, { cam: true }).who, 'copycat'); s = played(s, 'dozy', false); assert.deepEqual(whom(s, { cam: true }), { step: 0, who: 'dozy' });
  assert.equal(played({ step: 1 }, 'dozy', true, true).step, 3); for (const id of ORDER) s = played(s, id, true); assert.equal(whom(s).step, 5); assert.equal(s.won.length, 6); for (let i = 0; i < 40; i++) assert.notEqual(whom(s).who, 'copycat', 'after all six never the last one again'); s = played(s, 'blip', false); assert.deepEqual(whom(s), { step: 3, who: 'blip' }, 'but he who has beaten you stays');
  for (const odd of [null, 7, 'x', [], { step: 'a', won: 'flump', last: 9 }, { step: 99, won: ['nobody', {}] }]) assert.deepEqual(whom(odd), { step: 0, who: 'flump' });
});

const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
test('a win without a single point of his is two steps in tennis, but two rounds to nothing in the ring are one', () => {
  const learnt = main.match(/\nfunction learnt\(m\) \{.*\}/)[0], after = (last, scores, winner = 0, step = 1) => { let kept; new Function('app', 'SIX', 'rivalOf', 'met', 'store', 'played', 'tooEasy', `${learnt}; return learnt`)({ rival: rivalProfile('dozy'), last, seat: 0 }, ['tennis', 'fight', 'dance'], rivalOf, () => ({ [last]: { step } }), (k, v) => { kept = v; }, played, tooEasy)({ winner, scores }); return kept[last].step; };
  assert.deepEqual([after('tennis', [5, 0]), after('tennis', [5, 1]), after('fight', [2, 0]), after('fight', [2, 1]), after('tennis', [0, 5], 1, 3), after('fight', [0, 2], 1, 3), after('dance', [9000, 0]), after('dance', [0, 9000], 1, 3)], [3, 2, 2, 2, 1, 1, 2, 1]);
});
test('without a line somebody whose jokes are here comes to the tennis court; to the ring comes whoever is next', () => {
  const line = main.match(/\n  (if \(ask && !T && [^\n]*?\|\| ask\.who;)/)[1], who = (choice, here, T) => { const ask = { who: 'pardon' }; new Function('app', 'ask', 'T', 'isRival', line)({ choice, here }, ask, T, isRival); return ask.who; }, here = new Set(['flump', 'dozy']);
  assert.deepEqual([who('tennis', here), who('fight', here), who('tennis', new Set(['pardon', 'dozy'])), who('tennis', undefined), who('tennis', here, {}), who('dance', here)], ['dozy', 'pardon', 'pardon', 'pardon', 'pardon', 'dozy']);
});
