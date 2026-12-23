import test from 'node:test'; import assert from 'node:assert/strict'; import { Board, DAILY_CAP } from '../server/board.js'; import { Match } from '../shared/match.js'; import { Robot } from '../shared/robot.js';
const mon = Date.UTC(2026, 11, 21, 0, 0, 1), day = 864e5;
test('country points: people beat robots, one player cannot flood the table, weeks reset', () => {
  const b = new Board(); assert.equal(b.add('a', 'in', 'win', false, mon), 3); assert.equal(b.add('b', 'gb', 'lose', false, mon), 1); assert.equal(b.add('b', 'gb', 'lose', true, mon), 0); assert.equal(b.add('b', 'gb', 'win', true, mon), 1);
  assert.deepEqual(b.list('now', mon), [['in', 3], ['gb', 2]]); let sum = 0; for (let i = 0; i < 50; i++) sum += b.add('a', 'in', 'win', false, mon + 1000); assert.equal(sum, DAILY_CAP - 3); assert.equal(b.add('a', 'in', 'win', false, mon + day), 3);
  assert.equal(b.list('now', mon + 6 * day + day / 2)[0][1], DAILY_CAP + 3); assert.deepEqual(b.list('now', mon + 7 * day), []); assert.equal(b.list('all', mon + 7 * day)[0][0], 'in'); assert.equal(b.ends(mon), Date.UTC(2026, 11, 28));
});
test('the robot plays tennis against the referee', async () => {
  let r; const got = [], m = new Match({ game: 'tennis', send: (i, x) => (i ? r?.hear(x) : got.push(x)) }); r = new Robot(m); m.start = () => {}; m.started = true; m.serve(1); for (let n = 0; n < 60 && !got.some((x) => x.k === 'shot' && x.by === 1); n++) await new Promise((z) => setTimeout(z, 100)); assert.ok(got.some((x) => x.k === 'shot' && x.by === 1)); m.stop(); r.stop();
});
