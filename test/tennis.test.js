import test from 'node:test'; import assert from 'node:assert/strict';
import { KINDS, ELEMENTS, DRIVE, TOPSPIN, SLICE, LOB, DROP, SMASH, WIN, WIN_POINTS, FLOOR, HALF, NET, COUNTER, BLOW, blow, green, TOSS, cleanSwing, kindOf, elementOf, makeShot, path, toss, quality, shotName, kmh, robotSwing } from '../shared/tennis.js';
import { Match } from '../shared/match.js'; import { Robot } from '../shared/robot.js';

const S = (x, y, f, c = 0) => ({ x, y, f, c }), all = []; for (const x of [-1, -0.5, 0, 0.6, 1]) for (const y of [-1, -0.8, -0.4, 0, 0.5, 1]) for (const f of [0, 0.4, 1]) for (const c of [-1, 0, 0.6]) all.push(S(x, y, f, c));
test('every kind of shot and super can be swung', () => {
  assert.equal(kindOf(S(0.8, 0, 0.9)), DRIVE); assert.equal(kindOf(S(0.7, 0.6, 0.6)), TOPSPIN); assert.equal(kindOf(S(0.7, -0.45, 0.6)), SLICE); assert.equal(kindOf(S(0.9, 0, 0.6, 0.8)), SLICE); assert.equal(kindOf(S(0, 1, 0.5)), LOB); assert.equal(kindOf(S(0, 1, 0.9)), TOPSPIN); assert.equal(kindOf(S(0, -1, 0.2)), DROP); assert.equal(kindOf(S(0, -1, 0.9)), SMASH);
  assert.equal(new Set(all.map(elementOf)).size, ELEMENTS.length - 1); assert.equal(elementOf(S(0.3, 0, 1)), 1); assert.equal(elementOf(S(0, 1, 1)), 2); assert.equal(elementOf(S(0, -1, 1)), 3); assert.equal(elementOf(S(0.5, 0, 1, 1)), 4);
});
test('whatever you swing, the ball clears the net, bounces in and arrives where it says', () => {
  const p = {}; for (const first of all) for (const sw of [null, S(1, 1, 1, 1), S(-1, -1, 0.2, -1), S(0.4, 0, 1, 1)]) for (const power of [0, 1]) {
    const a = makeShot(first, { power, q: 0.9 }), s = sw ? makeShot(sw, { prev: a, power, q: 0.9, rally: 9 }) : a, n = `${shotName(s)} ${JSON.stringify(sw || first)}`;
    path(s, s.fz / (s.fz + s.tz), p); assert.ok(p.y > NET + (s.el === 4 ? -0.05 : 0.15), `${n} net ${p.y}`);
    path(s, KINDS[s.kind].fb, p); assert.ok(Math.abs(p.x) < HALF + (s.el === 4 ? 0.3 : 0) && p.z < 0 && p.z > -7, `${n} bounce ${p.x},${p.z}`);
    path(s, 1, p); assert.ok(Math.abs(p.x - s.tx) < 1e-9 && Math.abs(p.z + s.tz) < 1e-9 && p.y > 0.5 && p.y < 1.6, `${n} end`);
    let x = null; for (let u = 0; u < 1.4; u += 0.01) { path(s, u, p); assert.ok(Number.isFinite(p.x + p.y + p.z) && p.y >= 0.2); if (x) assert.ok(Math.hypot(p.x - x.x, p.y - x.y, p.z - x.z) < 0.7, `${n} jumps at ${u}`); x = { ...p }; }
  }
});
test('there is always time to react, however hard, long or super the rally', () => {
  for (const sw of all) for (const lag of [0, 250, 600]) { let s = null; for (let r = 1; r < 40; r++) { s = makeShot(sw, { prev: s, q: 1, power: r % 5 ? 0 : 1, rally: r, lag }); assert.ok(s.T - s.rel >= FLOOR - 1 && s.rel >= lag + 200 && s.T < 5500, `${s.T - s.rel}`); if (s.el) assert.ok(s.T - s.rel >= 1000); assert.ok(s.lv <= 5 && kmh(s) > 15); } }
});
test('force, timing and curve all matter', () => {
  const a = makeShot(S(0.5, 0, 0.1)), b = makeShot(S(0.5, 0, 1)); assert.ok(a.T - b.T > 250 && kmh(b) > kmh(a) + 50); assert.ok(makeShot(S(0, -0.4, 0.6, 1)).cv > 0.5 && makeShot(S(0, -0.4, 0.6, -1)).cv < -0.5); assert.ok(makeShot(S(0, -1, 0.2)).tz < 3.5 && makeShot(S(0, 1, 0.5)).tz > 7);
  assert.equal(makeShot(S(0, 0, 1), { power: 0.99, q: 1 }).el, 0); assert.equal(makeShot(S(0, 0, 1), { power: 1, q: 0.2 }).el, 0); const sup = makeShot(S(0, 0, 1), { power: 1, q: 1 }); assert.equal(sup.el, 1);
  const back = makeShot(S(0, 1, 1), { prev: sup, q: 0.8 }); assert.equal(back.el, 2); assert.equal(back.lv, 2); assert.equal(shotName(back), 'Mega tidal wave'); assert.equal(makeShot(S(0, 1, 1), { prev: sup, q: COUNTER - 0.05 }).el, 0);
});
test('the toss comes round again until it is hit', () => { assert.ok(!toss(100).up); assert.equal(Math.round(toss(TOSS.lead + TOSS.top).h * 100), 100); assert.equal(toss(TOSS.lead + TOSS.top + TOSS.every).err, 0); assert.ok(!toss(TOSS.lead + TOSS.top * 2 + 20).up); });

const table = () => { let now = 0; const out = [], m = new Match({ game: 'tennis', now: () => now, send: (i, x) => i === 0 && out.push(x) }); m.started = true; return { m, out, go: (t) => { now = t; }, last: () => out.findLast((x) => x.k === 'shot') }; };
test('cheating is refused: junk, early, late, out of turn and invented speeds', () => {
  const { m, out, go, last } = table(); m.serve(0); go(1150); m.event(1, { k: 'hit', x: 0, at: 1150 }); assert.equal(m.rally, 0);
  m.event(0, { k: 'hit', x: NaN, y: '9', f: Infinity, c: {}, T: 1, el: 3, lv: 99, q: 1, kmh: 1e9, at: 1150 }); const s = last(); assert.equal(s.el, 0); assert.equal(s.lv, 0); assert.ok(s.T > 1000 && s.f <= 1 && s.tx === 0 && s.q === 1);
  const end = s.at + s.T; m.event(0, { k: 'hit', x: 0, at: 1150 }); assert.equal(m.rally, 1);
  go(end - 700); m.event(1, { k: 'hit', x: 1, f: 1, at: end }); assert.equal(m.rally, 1, 'claimed a moment that has not come yet'); go(end + 450); m.event(1, { k: 'hit', x: 1, f: 1, at: -5e9 }); assert.equal(m.rally, 2, 'at most half a second is believed'); assert.ok(Math.abs(last().at - (end - 50)) < 1);
  const e2 = last().at + last().T; go(e2 + 900); m.event(0, { k: 'hit', x: 0, at: e2 }); assert.equal(m.rally, 2, 'too late'); for (const junk of [null, 5, 'hit', {}, { k: 'point' }, { k: 'hit', at: 'now' }]) m.event(0, junk); assert.equal(m.rally, 2);
  m.event(0, { k: 'miss' }); assert.equal(m.p[1].score, 1); m.event(0, { k: 'miss' }); m.event(1, { k: 'miss' }); assert.equal(m.p[1].score, 1); assert.ok(JSON.stringify(out.find((x) => x.k === 'shot')).length < 600); m.stop();
});
test('timing is judged by the server, supers need a full meter, and a badly timed answer to one blows you over', () => {
  const { m, go, last, out } = table(); m.serve(0); m.p[0].power = 1; go(1150); m.event(0, { k: 'hit', x: 0, f: 1, at: 1150 }); assert.equal(last().el, 1); assert.equal(m.p[0].power, 0); const end = last().at + last().T; go(end + 260); m.event(1, { k: 'hit', x: 0, f: 1, q: 1, at: end + 260 }); const p = out.at(-1); assert.equal(p.k, 'point'); assert.equal(p.who, 0); assert.ok(p.blown); assert.ok(quality(260) < BLOW);
  m.serve(1); go(end + 260 + 1150); m.event(1, { k: 'hit', x: 0, at: end + 1410 }); const s = last(); go(s.at + s.T + 20); m.p[0].power = 1; m.event(0, { k: 'hit', y: 1, f: 1, at: s.at + s.T + 20 }); assert.equal(last().el, 2); const t = last(); go(t.at + t.T); m.event(1, { k: 'hit', y: -1, f: 1, at: t.at + t.T }); assert.equal(last().lv, 2); assert.equal(last().el, 3); m.stop();
});
test('the news of a slow line is paid for with flight time', () => { const { m, go, last } = table(); m.p[1].lag = 250; m.serve(0); go(1400); m.event(0, { k: 'hit', x: 0.3, f: 1, at: 1150 }); const s = last(), seen = 1400 + 250; assert.ok(s.at + s.rel >= seen + 200, 'the wind-up is seen'); assert.ok(s.at + s.T - seen >= FLOOR + 200); m.stop(); });

/** A whole match against the robot, on a pretend clock. skill: chance of missing a ball. */
function whole(mock, skill) {
  let r, end = null, t0 = 0, sup = 0, shots = 0, longest = 0; const m = new Match({ game: 'tennis', now: Date.now, send: (i, x) => {
    if (i) return r?.hear(x); if (x.t === 'start') t0 = x.at; if (x.t === 'end') end = x; if (x.k === 'shot') { shots++; if (x.el) sup++; longest = Math.max(longest, x.rally); } const hit = (p) => m.event(0, { k: 'hit', ...robotSwing(p, m.p[0].power), at: Date.now() });
    if (x.k === 'serve' && x.who === 0) setTimeout(() => hit(null), x.lead + TOSS.top); if (x.k === 'shot' && x.by === 1) { const left = x.at + x.T - Date.now(); Math.random() < skill + (x.el ? 0.12 : 0) ? setTimeout(() => m.event(0, { k: 'miss' }), left + 330) : setTimeout(() => hit(x), left + (Math.random() - 0.5) * 220); }
  } }); r = new Robot(m); m.setReady(0); let n = 0; while (!end && n++ < 60000) mock.timers.tick(20); r.stop(); return { secs: (Date.now() - t0) / 1000, end, sup, shots, longest };
}
test('a robot match finishes, lasts two to three minutes on average and is a fair fight', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] }); const g = Array.from({ length: 150 }, () => whole(t.mock, 0.13)), mean = (f) => g.reduce((a, x) => a + f(x), 0) / g.length, secs = mean((x) => x.secs), won = mean((x) => (x.end.winner === 0 ? 1 : 0));
  assert.ok(g.every((x) => x.end && Math.max(...x.end.scores) === WIN_POINTS)); t.diagnostic(`mean ${secs.toFixed(0)}s, longest ${Math.max(...g.map((x) => x.secs)).toFixed(0)}s, ${mean((x) => x.sup).toFixed(1)} supers, ${mean((x) => x.shots).toFixed(0)} shots, longest rally ${Math.max(...g.map((x) => x.longest))}, won ${(won * 100).toFixed(0)}%`);
  assert.ok(secs > 85 && secs < 190, `${secs}s`); assert.ok(won > 0.25 && won < 0.8, `${won}`); assert.ok(mean((x) => x.sup) >= 1.5); assert.ok(g.every((x) => x.secs < 330));
});
test('swings are cleaned', () => { assert.deepEqual(cleanSwing(null), { x: 0, y: 0, f: 0.5, c: 0 }); assert.deepEqual(cleanSwing({ x: 4, y: -4, f: 4, c: -4 }), { x: 1, y: -1, f: 1, c: -1 }); assert.ok(WIN < 0.5); });
test('a green ring always means safe, it shrinks as the counters grow, and two very good players still finish', (t) => {
  let was = 1; for (const lv of [1, 2, 3, 4, 5]) for (const rally of [2, 40]) { const s = { el: 1, lv, rally }, g = green(s); assert.ok(quality(g * 999) >= blow(s) - 1e-6); assert.ok(g > 0.075); if (rally === 2) { assert.ok(g <= was); was = g; } } assert.equal(green({ el: 0, lv: 0, rally: 99 }), 0.2);
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] }); const all = [];
  for (let k = 0; k < 60; k++) { let end = null, best = 0; const t0 = Date.now(), m = new Match({ game: 'tennis', now: Date.now, send: (i, x) => { if (x.t === 'end') end = x; if (x.k === 'shot') best = Math.max(best, x.rally); const hit = (q) => m.event(i, { k: 'hit', ...robotSwing(q, m.p[i].power), at: Date.now() }); if (x.k === 'serve' && x.who === i) setTimeout(() => hit(null), x.lead + TOSS.top); if (x.k === 'shot' && x.by !== i) setTimeout(() => hit(x), x.at + x.T - Date.now() + (Math.random() - 0.5) * 240); } }); m.setReady(0); m.setReady(1); let n = 0; while (!end && n++ < 60000) t.mock.timers.tick(20); assert.ok(end); all.push([(Date.now() - t0) / 1000, best]); }
  const mean = all.reduce((a, x) => a + x[0], 0) / all.length; t.diagnostic(`two experts: mean ${mean.toFixed(0)}s, longest ${Math.max(...all.map((x) => x[0])).toFixed(0)}s, longest rally ${Math.max(...all.map((x) => x[1]))}`); assert.ok(mean < 330, `${mean}`);
});
