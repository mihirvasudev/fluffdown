import test from 'node:test';
import assert from 'node:assert/strict';
import { restPose, setArm, sanitize, movePose, matchPose, gradeOf, MOVES, MOVE_KEYS, moveIndex, nearestMove, validMove, RIG } from '../shared/pose.js';
import { SONGS, shuffled } from '../shared/songs.js';
import { Match, WIN_POINTS } from '../shared/match.js';
import { cleanProfile } from '../shared/catalog.js';

const straight = (p, o) => p[o] * p[o + 3] + p[o + 1] * p[o + 4] + p[o + 2] * p[o + 5];
test('a stiff raised arm can never reach another player', () => {
  for (const o of [0, 6]) for (let a = 105; a <= 155; a += 5) for (const z of [0, 0.5, 1, 2]) {
    const p = restPose(); setArm(p, o, a, a); p[o + 2] = p[o + 5] = z;
    if (p[o + 1] / Math.hypot(p[o], p[o + 1], z) < 0.17) continue;
    sanitize(p); assert.ok(straight(p, o) < 0.75, `arm ${o} angle ${a} z ${z}: ${straight(p, o)}`);
  }
});
test('hands stay out of the hip area', () => {
  for (const o of [0, 6]) for (let u = 0; u < 50; u += 5) for (let f = -90; f < 20; f += 10) {
    const s = o ? -1 : 1, p = restPose(); setArm(p, o, u, f); sanitize(p);
    const x = s * RIG.shoulderX + (p[o] + p[o + 3]) * RIG.arm, y = RIG.shoulderY + (p[o + 1] + p[o + 4]) * RIG.arm;
    assert.ok(y > RIG.hipY || x * s > 0.17, `u${u} f${f}: hand at ${x.toFixed(2)},${y.toFixed(2)}`);
  }
});
test('no finger data, no turning round, no junk', () => {
  const p = restPose(); p[32] = 7; p[26] = 3; p[25] = -2; p[0] = NaN; sanitize(p);
  assert.equal(p[32], 0); assert.ok(p[26] <= 0.71 && p[25] >= -0.26); assert.ok(p.every(Number.isFinite));
});
test('the safety filter leaves every dance move intact, and moves are distinct', () => {
  for (const k in MOVES) {
    assert.ok(matchPose(sanitize(movePose(k)), k) > 0.8, k);
    assert.ok(gradeOf(matchPose(restPose(), k)) < 2, `${k} scores while standing still`);
  }
  for (const s of SONGS) { let l = -1; for (const [b, m] of s.chart) { assert.ok(MOVES[m] && b > l, `${s.id} ${m}`); l = b; } }
});
test('a body becomes a library move number, and nothing else', () => {
  for (const k of MOVE_KEYS) { const i = nearestMove(movePose(k)); assert.ok(matchPose(movePose(k), MOVE_KEYS[i - 1]) > 0.95, k); assert.ok(validMove(moveIndex(k))); }
  assert.equal(nearestMove(restPose()), 0);
  // straight arms straight out in front, one stiff raised arm, hands in front of the hips: none has a move of its own
  const salute = restPose(); setArm(salute, 0, 135, 135); assert.equal(nearestMove(salute), 0); const low = restPose(); setArm(low, 0, 20, -30); setArm(low, 6, 20, -30); assert.ok([0, moveIndex('teapot')].includes(nearestMove(low)), 'at most hands on hips');
  for (const bad of [-1, 21, 1.5, '1', null, undefined, [1], { m: 1 }, NaN]) assert.equal(validMove(bad), false);
});
test('profiles cannot carry text', () => {
  const p = cleanProfile({ name: ['<b>', 999, -1], country: '<x>', look: { hat: 'x', evil: 'hi' }, bio: 'hi' });
  assert.deepEqual(p.name, [0, 0, 0]); assert.equal(p.country, 'earth'); assert.equal(JSON.stringify(p).includes('hi'), false);
});
test('dance referee rejects replays, bad timing and early supers', () => {
  let now = 0; const out = []; const m = new Match({ game: 'dance', song: 0, now: () => now, send: (i, x) => i === 0 && out.push(x) });
  m.setReady(0); m.setReady(1); const ms = 60000 / SONGS[0].bpm;
  now = m.t0 + SONGS[0].chart[0][0] * ms;
  m.event(0, { k: 'g', i: 0, q: 3 }); m.event(0, { k: 'g', i: 0, q: 3 }); m.event(0, { k: 'g', i: 30, q: 3 }); m.event(0, { k: 'g', i: 1, q: 99 }); m.event(0, { k: 'super' });
  assert.equal(out.filter((x) => x.t === 'ev').length, 1); assert.equal(m.p[0].score, 315); m.stop();
});
test('tennis referee enforces turns and finishes a game', () => {
  let now = 0, end; const m = new Match({ game: 'tennis', now: () => now, send: (i, x) => { if (x.t === 'end') end = x; } });
  m.setReady(0); m.setReady(1);
  for (let n = 0; n < WIN_POINTS; n++) {
    m.serve(0); m.event(1, { k: 'hit', x: 0, style: 0, q: 1, at: now }); assert.equal(m.rally, 0);
    m.event(0, { k: 'hit', x: 9, style: 1, q: 1, at: now }); assert.equal(m.ball.tx, 3);
    m.event(0, { k: 'miss' }); assert.equal(m.p[1].score, 0);
    m.event(1, { k: 'miss' }); assert.equal(m.p[0].score, n + 1);
  }
  m.end(); assert.equal(end.winner, 0);
});
test('songs are shuffled: every one is played before any comes back, and never twice running', () => { const heard = [], out = []; for (let i = 0; i < SONGS.length * 20; i++) out.push(shuffled(heard)); for (let k = 0; k < 20; k++) assert.equal(new Set(out.slice(k * SONGS.length, (k + 1) * SONGS.length)).size, SONGS.length); out.forEach((x, i) => i && assert.notEqual(x, out[i - 1])); assert.notDeepEqual(out.slice(0, SONGS.length), SONGS.map((_, i) => i)); });
