import test from 'node:test'; import assert from 'node:assert/strict';
import { PATIENCE, KINDS, ELEMENTS, DRIVE, TOPSPIN, SLICE, LOB, DROP, SMASH, WIN, WIN_POINTS, FLOOR, HALF, NET, COUNTER, BLOW, blow, green, TOSS, cleanSwing, kindOf, elementOf, makeShot, path, toss, quality, shotName, kmh, robotSwing, Timing, REACH, STEP, win, need, leanTo, BLOCK, WOBBLE, WILD, SURE, TIGHT, sure, robotLevel, robotMiss } from '../shared/tennis.js';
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
  const e2 = last().at + last().T; go(e2 + 1200); m.event(0, { k: 'hit', x: 0, at: e2 }); assert.equal(m.rally, 2, 'too late'); for (const junk of [null, 5, 'hit', {}, { k: 'point' }, { k: 'hit', at: 'now' }]) m.event(0, junk); assert.equal(m.rally, 2);
  m.event(0, { k: 'miss' }); assert.equal(m.p[1].score, 1); m.event(0, { k: 'miss' }); m.event(1, { k: 'miss' }); assert.equal(m.p[1].score, 1); assert.ok(JSON.stringify(out.find((x) => x.k === 'shot')).length < 600); m.stop();
});
test('timing is judged by the server, supers need a full meter, and a badly timed answer to one is a block, not a lost point', () => {
  const { m, go, last, out } = table(); m.serve(0); m.p[0].power = 1; go(1150); m.event(0, { k: 'hit', x: 0, f: 1, at: 1150 }); assert.equal(last().el, 1); assert.equal(m.p[0].power, 0); const end = last().at + last().T; go(end + 260); m.event(1, { k: 'hit', x: 0, f: 1, q: 1, at: end + 260 }); const p = last(); assert.equal(out.at(-1).k, 'shot'); assert.ok(p.bk && p.so && p.kind === LOB && !p.el && p.hv >= BLOCK, 'held off: it floats back, and they are off their feet'); assert.equal(shotName(p), 'Big block'); assert.ok(quality(260) < BLOW);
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
  let was = 1; for (const lv of [1, 2, 3, 4, 5]) for (const rally of [2, 40]) { const s = { el: 1, lv, rally }, g = green(s); assert.ok(quality(g * 999) >= blow(s) - 1e-6); assert.ok(g > (rally > 18 ? 0.03 : 0.075)); if (rally === 2) { assert.ok(g <= was); was = g; } } assert.equal(green({ el: 0, lv: 0, rally: 5, gr: 1 }), 0.2); for (const w of [false, true]) for (const gr of [0, 0.5, 1]) for (let rally = 1, n = 0; rally < 80; rally++) { const s = { el: 0, rally, gr, mp: rally % 2 }; assert.ok(quality(green(s, w) * 999, win(w)) >= need(s) - 1e-6); assert.ok(need(s) - n < 0.36, `small steps: ${need(s) - n} at ${rally}`); n = need(s); if (rally < 3) assert.equal(n, 0); }
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] }); const all = [];
  for (let k = 0; k < 60; k++) { let end = null, best = 0; const t0 = Date.now(), m = new Match({ game: 'tennis', now: Date.now, send: (i, x) => { if (x.t === 'end') end = x; if (x.k === 'shot') best = Math.max(best, x.rally); const hit = (q) => m.event(i, { k: 'hit', ...robotSwing(q, m.p[i].power), at: Date.now() }); if (x.k === 'serve' && x.who === i) setTimeout(() => hit(null), x.lead + TOSS.top); if (x.k === 'shot' && x.by !== i) setTimeout(() => hit(x), x.at + x.T - Date.now() + (Math.random() - 0.5) * 240); } }); m.setReady(0); m.setReady(1); let n = 0; while (!end && n++ < 60000) t.mock.timers.tick(20); assert.ok(end); all.push([(Date.now() - t0) / 1000, best]); }
  const mean = all.reduce((a, x) => a + x[0], 0) / all.length; t.diagnostic(`two experts: mean ${mean.toFixed(0)}s, longest ${Math.max(...all.map((x) => x[0])).toFixed(0)}s, longest rally ${Math.max(...all.map((x) => x[1]))}`); assert.ok(mean < 330, `${mean}`);
});

test('any swing near the ball gets it back, whatever the timing; how clean it was decides how good it is', () => {
  const back = (w, off, x = 1) => { const { m, go, last } = table(); m.serve(0); go(1150); m.event(0, { k: 'hit', x: 0, f: 0.4, at: 1150 }); const end = last().at + last().T; go(end + Math.max(off, 0) + 30); m.event(1, { k: 'hit', x, f: 0.8, w, d: 0, o: off, at: off < -100 ? end : end + off }); const s = m.rally === 2 ? last() : null; m.stop(); return s; };
  for (const off of [-1100, -500, -200, 0, 200, 350, 500]) assert.ok(back(1, off), `camera ${off}`); for (const off of [-1500, -850, -300, 0, 300, 390]) assert.ok(back(0, off), `keys ${off}`); assert.equal(back(0, 460), null); assert.equal(back(1, 700), null);
  const good = back(1, 0), soso = back(1, -330), late = back(1, 480); assert.ok(good.f > soso.f + 0.1 && good.tx > soso.tx + 0.25 && good.gr > soso.gr * 2, 'force, aim and greatness all pay'); assert.ok(late.sc && late.kind === LOB && shotName(late) === 'Lucky scoop'); { const soft = back(1, -600); assert.ok(soft.so && !soft.sc && soft.kind === LOB && shotName(soft) === 'Soft one' && soft.T > good.T + 500, 'a very early one floats: high, slow and there to be smashed'); } assert.ok(kmh(good) > kmh(soso));
});
test('it learns how late a player is, in small steps and within limits, and the referee follows without being fooled', () => {
  const T = new Timing(true); for (let i = 0; i < 12; i++) T.learn(200 + (i % 3 - 1) * 40); assert.ok(Math.abs(T.d - 200) < 15, `${T.d}`); for (let i = 0; i < 30; i++) T.learn(420); assert.ok(T.d <= REACH[1].lean[1]); const K = new Timing(false); for (let i = 0; i < 30; i++) K.learn(300); assert.ok(K.d <= REACH[0].lean[1]); K.learn(NaN); assert.ok(Number.isFinite(K.d));
  assert.equal(leanTo(null, 9999, 1), 260); assert.equal(leanTo(0, 260, 1), STEP); assert.equal(leanTo(100, -500, 0), 100 - STEP); assert.equal(leanTo(null, 'x', 0), 0);
  const { m, go, last } = table(); m.serve(0); go(1150); m.event(0, { k: 'hit', x: 0, f: 0.3, w: 1, d: 0, at: 1150 }); let end = last().at + last().T; go(end); m.event(1, { k: 'hit', x: 0, f: 0.3, at: end }); end = last().at + last().T; go(end + 260); m.event(0, { k: 'hit', x: 0, w: 1, d: 260, o: 0, at: end + 260 }); assert.ok(last().q < quality(260 - STEP, win(1)) + 0.01, 'a delay made up on the spot is not believed'); m.stop();
});
test('an early swing waits for the ball, a better second one takes its place, and only a wild one is refused', () => {
  const T = new Timing(true, 150), end = 10000, a = T.judge(end - 450, end, end - 200, end - 1200); assert.ok(a.wait > 200 && a.o === -600); const b = T.judge(end + 170, end, end + 260, end - 1200); assert.equal(b.wait, 0); assert.equal(b.o, 20); assert.ok(200 + 260 > 0 && end - 200 + a.wait >= end + 150, 'the arm going back does not use up the ball');
  assert.equal(T.judge(end - 1500, end, end - 1300, end - 1100), null, 'a wiggle before the ball is on its way costs nothing'); assert.ok(T.judge(end - 1100, end, end - 900, end - 1100), 'any swing while the ball flies counts'); assert.equal(T.judge(end - 100, end, end - 900, end - 600), null, 'the ball has not left their racket'); assert.equal(T.judge(end + 900, end, end + 1000), null); const K = new Timing(false, 0); assert.ok(K.judge(end - 800, end, end - 800).wait >= 800); assert.equal(K.judge(end - 10, end, end - 10).wait, 0);
});

/** Somebody in front of a screen, playing by the page's own rules. lag: how old the picture is. find: how long until the stroke is recognised. sd: how evenly they swing. lost: swings nobody sees. rough: how far the measured moment of a hit is off in front of a camera (43 ms is what two real recordings showed). */
class Person {
  constructor(m, i, { cam = 1, lag = 150, find = 130, rough = 43, sd = 120, lost = 0.03, rash = 0.05, aim = 0.45, f = [0.25, 0.75] }, net = 30) { Object.assign(this, { m, i, cam, lag, find, rough, sd, lost, rash, aim, f, net, n: 0, balls: 0, back: 0 }); this.T = new Timing(!!cam); }
  g() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.283 * Math.random()); }
  hear(x) { if (x.t === 'ev') setTimeout(() => this.see(x), this.net); }
  up(e) { setTimeout(() => this.m.event(this.i, e), this.net); }
  swing() { return { x: (Math.random() < 0.5 ? -1 : 1) * this.aim, y: [0, 0, 0.5, -0.4][Math.floor(Math.random() * 4)], f: this.f[0] + (this.f[1] - this.f[0]) * Math.random(), c: 0, w: this.cam }; }
  see(x) {
    const n = ++this.n, late = this.lag + this.find, T = this.T, w = (t, fn) => setTimeout(() => n === this.n && fn(Date.now()), Math.max(1, t - Date.now())); if (x.k === 'serve' && x.who === this.i) { const t = x.at + x.lead + TOSS.top + this.g() * this.sd; return w(t + late, () => this.up({ k: 'hit', ...this.swing(), d: T.d, at: t + this.lag })); } if (x.k !== 'shot' || x.by === this.i) return;
    this.balls++; const end = x.at + x.T, off = Math.random() < this.rash ? -600 : this.g() * this.sd, hit = (h, at) => { this.n++; T.learn(h.raw); if (quality(h.o, win(this.cam)) >= need(x)) this.back++; this.up({ k: 'hit', ...this.swing(), d: h.d, o: h.o, at }); };
    if (Math.random() >= this.lost) w(end + off + late, (now) => { const h = T.judge(end + off + this.lag + (this.cam ? this.g() * this.rough : 0), end, now, x.at + x.rel); if (h) { this.has = n; h.wait ? w(now + h.wait, (t) => hit(h, t)) : hit(h, h.t); } }); w(end + T.last + 1, () => { if (this.has !== n) { this.n++; this.up({ k: 'miss' }); } });
  }
}
const GOOD = { lag: 120, find: 110, sd: 45, lost: 0.01, rash: 0, aim: 0.9, f: [0.7, 1] };
const meet = (mock, a, b, times) => Array.from({ length: times }, () => { let end = null, r; const who = [], rallies = [], t0 = Date.now(), m = new Match({ game: 'tennis', now: Date.now, send: (i, x) => { if (!i && x.t === 'end') end = x; if (!i && x.k === 'point') rallies.push(x.rally); who[i]?.hear(x); } }); who[0] = new Person(m, 0, a); m.setReady(0); if (b) { who[1] = new Person(m, 1, b); m.setReady(1); } else who[1] = r = new Robot(m); let n = 0; while (!end && n++ < 60000) mock.timers.tick(20); r?.stop(); assert.ok(end); return { won: end.winner === 0, secs: (Date.now() - t0) / 1000, rallies, back: who[0].back / who[0].balls }; });
test('a beginner in front of a camera gets nine of ten balls back; a good player still wins', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] }); const mean = (g, f) => g.reduce((s, x) => s + f(x), 0) / g.length, a = meet(t.mock, {}, null, 120), back = mean(a, (x) => x.back), rally = mean(a.flatMap((x) => x.rallies), (x) => x), won = mean(a, (x) => +x.won);
  const b = meet(t.mock, GOOD, {}, 60), over = mean(b, (x) => +x.won), c = meet(t.mock, GOOD, GOOD, 40), secs = mean(c, (x) => x.secs), longest = Math.max(...c.flatMap((x) => x.rallies)); t.diagnostic(`beginner: ${(back * 100).toFixed(0)}% back, rallies of ${rally.toFixed(1)}, beats the robot ${(won * 100).toFixed(0)}%; a good player beats the beginner ${(over * 100).toFixed(0)}%; two good players take ${secs.toFixed(0)}s, longest rally ${longest}`);
  assert.ok(back > 0.88 && rally > 5, `${back} ${rally}`); assert.ok(won > 0.3 && won < 0.7, `a first match is about even: ${won}`); assert.ok(over >= 0.9, `${over}`); assert.ok(secs < 420 && longest <= 50, `${secs} ${longest}`); // the ring closes from shot 16 on
});

test('in the first six shots of a rally no ball is taken away from somebody on their feet who swung, and long rallies still get harder', () => {
  for (const gr of [0, 0.5, 1]) { for (let rally = 1; rally <= 6; rally++) assert.equal(need({ el: 0, rally, gr }), 0, `shot ${rally}`); let was = 0; for (let rally = 7; rally < 30; rally++) { const n = need({ el: 0, rally, gr }); assert.ok(n >= was); was = n; } assert.ok(was > 0.6); }
});

test('every honest swing holds off any super of the first eight shots; what wins the point is what comes after', () => {
  const S0 = S(0.6, 0, 0.8); for (const lv of [1, 2, 3, 4, 5]) { for (const rally of [1, 6, 8]) assert.equal(need({ el: 1, lv, rally, gr: 1, rv: 0 }), 0, `level ${lv} at shot ${rally}`); for (const rally of [9, 12, 30]) assert.ok(need({ el: 1, lv, rally, gr: 1, rv: 0 }) <= blow({ lv, rally }), 'and later never more than standing firm asks'); }
  const fire = { ...makeShot(S(0.4, 0, 1), { power: 1, q: 1 }), rally: 3 }; for (const [q, o] of [[0, -900], [0, 500], [0.1, 300], [0.25, -200]]) { const b = makeShot(S0, { prev: fire, q, o, rally: 4 }); assert.ok(b.bk && !b.el && b.kind === LOB && b.hv >= BLOCK); assert.equal(need({ ...b, rally: 4 }), 0, 'the one who has to answer a floater is in no danger'); }
  const block = makeShot(S0, { prev: fire, q: 0.1, o: 200, rally: 4 }), away = makeShot(S(-0.9, 0, 0.9), { prev: { ...block, rally: 4 }, q: 0.9, rally: 5 }); assert.equal(away.kind, SMASH, 'any good hard swing puts a floater away'); const n = need({ ...away, rally: 5 }); assert.ok(n > 0.02 && n < 0.5, `beaten only if the next one is ragged too: ${n}`);
  let tired = { ...away, rv: 2 }; assert.ok(need({ ...tired, rally: 6 }) > 0.6); const clean = makeShot(S0, { prev: { ...away, rally: 5 }, q: 1, rally: 6 }); assert.ok(clean.hv < WOBBLE, 'a clean hit puts you back on your feet'); assert.ok(makeShot(S0, { prev: fire, q: COUNTER, rally: 4 }).lv === 2, 'and clean timing is the counter');
});
test('waving without a pause is no timing, a wiggle or the arm going back is free, and both hands at once are one swing', () => {
  const end = 10000, from = end - 1300, at = (l) => { const T = new Timing(true, 0); let j = null; for (const t of l) j = T.judge(end + t, end, end + t + 200, from); return j; }; assert.equal(at([0]).o, 0); assert.equal(at([-600, 0]).o, 0, 'arm back, then the swing'); assert.equal(at([-40, 0]).rush, 0, 'two hands'); assert.equal(at([-900, -600, -300, 0]).rush, WILD[3]);
  const T = new Timing(true, 0); for (let t = -9000; t < -1700; t += 300) assert.equal(T.judge(end + t, end, end + t + 200, from), null); assert.equal(T.judge(end, end, end + 100, from).o, 0, 'a wild wait costs nothing');
});
test('a wiggle or the arm going back long before the ball never spoils the good swing that comes later, however late the camera tells of it', () => {
  // the page's own order of things: each swing is judged when its news arrives, the best one waiting is played when its wait is over
  const play = (T, k, moves, news) => { const end = 10000 + k * 4000, from = end - 1300; let h = null, done = null; for (const [t, f] of moves) { const now = end + t + news; if (h && now >= h.at) { done ||= h; } if (done) { T.more(end + t, now); continue; } const j = T.judge(end + t, end, now, from, f); if (j && (!h || Math.abs(j.o) < Math.abs(h.o))) h = { ...j, at: now + j.wait }; } done ||= h; T.learn(done.raw); return done; };
  for (const news of [120, 200, 270]) for (const back of [-1050, -700, -450, -350]) { const T = new Timing(true); for (let k = 0; k < 8; k++) { const h = play(T, k, [[back, 0.3], [40, 0.6]], news); assert.ok(quality(h.o, win(1)) > 0.8, `arm back at ${back}, news after ${news}, ball ${k}: ${h.o}`); } }
  const once = new Timing(true); let first = 0, last = 0; for (let k = 0; k < 8; k++) { const end = 10000 + k * 4000, j = once.judge(end - 600, end, end - 400, end - 1300, 0.6), over = end - 400 + j.wait - end; if (!k) first = over; last = over; assert.ok(over <= PATIENCE); } assert.ok(first > 250 && last < 130, `somebody who swings only once is not kept waiting: ${first} ${last}`);
  // but a strong swing every half second is waving, however well one of them happens to fit
  const W = new Timing(true); let q = 0; for (let k = 0; k < 12; k++) { const h = play(W, k, [[-900, 0.7], [-400, 0.7], [100, 0.7]], 200); if (k > 5) q += quality(h.o, win(1)) / 6; } assert.ok(q < 0.45, `${q}`);
});
test('the robot plays at your level but is never sorry for you', () => { assert.equal(robotLevel(0.6, -4), robotLevel(0.6, 0)); assert.ok(robotLevel(0.6, 3) > robotLevel(0.6, 0) && robotLevel(0.9, 0) > 0.8); const soft = { so: 1, kind: LOB, fx: 2 }; let n = 0; for (let i = 0; i < 400; i++) { const s = robotSwing(soft, 0, Math.random, 1); if (s.y < -0.62 && s.f > 0.45) n++; } assert.ok(n > 320, `${n} of 400 floaters smashed`); });

// ---- timing by the hit, in front of a camera ----
test('as long as one of the two plays by camera, green never gets narrower than a camera can see before shot 16, for both; with keys alone nothing changes', () => {
  const by = (a, b, rally, prev = {}) => ({ ...makeShot({ ...S(0.9, 0, 1), ...(a && { w: 1 }) }, { prev: { fx: 0, fz: 6, tx: -2, tz: 6, rx: 0, kind: DRIVE, hv: 2, ...(b && { w: 1 }), ...prev }, q: 1, rally }), rally });
  for (let rally = 2; rally < TIGHT.from; rally++) { for (const [a, b] of [[0, 1], [1, 0], [1, 1]]) { const s = by(a, b, rally); assert.ok(green(s, true) >= SURE - 1e-9, `shot ${rally}: ${green(s, true)}`); assert.ok(need(s) <= 1 - SURE / win(1) + 1e-9); } assert.ok(green({ ...by(0, 1, rally), el: 1, lv: 5 }, true) >= SURE - 1e-9); }
  assert.ok(need(by(0, 0, 14)) > 0.85, 'two with keys are asked for as much as ever'); assert.equal(by(0, 1, 5).rw, 1); assert.equal(by(1, 0, 5).w, 1); assert.deepEqual(cleanSwing({ x: 0, y: 0, f: 0.5, c: 0, w: 7 }).w, 1);
});
test('from shot 16 on the ring closes in small steps, the same for both seats and every kind of control, and green still means safe', () => {
  assert.equal(TIGHT.from, 16); assert.equal(sure(15), SURE); const l = [15, 16, 17, 18, 19, 60].map((rally) => sure(rally)); for (let i = 1; i < l.length; i++) assert.ok(l[i] <= l[i - 1] && l[i - 1] - l[i] <= 0.031 && l[i] >= 0.03 - 1e-9); assert.ok(l[1] < SURE && l.at(-1) <= 0.03 + 1e-9);
  for (const rally of [16, 17, 18, 40]) for (const cam of [true, false]) { const g = [{ w: 1 }, { rw: 1 }, { w: 1, rw: 1 }].flatMap((m) => [{}, { el: 1, lv: 1 }, { el: 3, lv: 5 }].map((e) => ({ el: 0, gr: 0.6, rv: 0, rally, ...m, ...e }))).map((s) => { assert.ok(quality(green(s, cam) * 999, win(cam)) >= need(s)); return green(s, cam); }); assert.ok(Math.max(...g) - Math.min(...g) < 1e-9, 'whoever has the camera, plain ball or super'); if (cam) assert.ok(Math.abs(g[0] - sure(rally)) < 1e-9); }
});
test('in a wild rally whoever swings late by more than the narrow ring is late, however slow the camera; whoever sets off on green is safe', () => {
  const end = 10000, from = end - 1300, d = 120, g = 30, by = (hit) => new Timing(true, d).judge(end + hit + d, end, end + hit + d + 100, from, 0.6, end + hit + d - 120, g).o; // the arm sets off 120 ms before the hit
  assert.ok(by(80) > 60, `${by(80)}`); assert.ok(Math.abs(by(130)) < g, 'set off 10 ms after the perfect moment'); assert.ok(Math.abs(by(0)) < g); assert.ok(by(200) > 100);
});
test('the screen says once in a rally that it has gone wild, right after a super too', async (t) => {
  const said = [], C = await pages(t), g = C.g, n = () => said.filter((x) => /Wild rally/.test(x)).length; Object.assign(g, { $: { rally: { firstElementChild: {}, classList: { add() {}, remove() {} }, style: { setProperty() {} } } }, fx: { setMood() {} }, W: { calm: true, cannon() {} }, say: (x) => said.push(x), wild: false });
  for (const [k, el] of [[13, 0], [15, 0], [16, 3], [17, 0], [18, 1], [24, 0]]) { g.shot = { el }; g.rallying(k); assert.equal(n(), k < 16 ? 0 : 1, `shot ${k}`); }
});
test('whoever sets off while the ring is green gets the ball back, for the referee too; waving does not count as setting off', () => {
  const end = 10000, from = end - 1300; for (const w of [0.12, 0.2]) for (const d of [0, 120]) for (const begun of [-w * 990, 0, w * 990]) { const T = new Timing(true, d), j = T.judge(end + begun + 180, end, end + begun + 300, from, 0.6, end + begun, w * 1000); assert.ok(Math.abs(j.o) < w * 1000, `${begun}: ${j.o}`); assert.ok(j.t - d - end <= Math.abs(j.o) + 1, 'the moment that is sent fits'); }
  const T = new Timing(true, 0); assert.equal(T.judge(end + 330, end, end + 400, from, 0.6, end + 150, 120).o, 330, 'set off after green: judged as it was'); const W = new Timing(true, 0); let j; for (const t of [-900, -600, -300, 180]) j = W.judge(end + t, end, end + t + 100, from, 0.6, end + t - 100, 120); assert.ok(j.o > 300, `${j.o}`);
});
test('long rallies end with bolder balls: wider and faster from the ninth shot on, and always in', () => {
  const prev = { fx: 0, fz: 6, tx: 0, tz: 6, rx: 0, kind: DRIVE }, at = (rally) => makeShot(S(0.6, 0, 0.3), { prev, q: 0.9, rally }); assert.equal(at(8).tx, at(3).tx); assert.ok(at(14).tx > at(8).tx * 1.2 && at(40).tx <= 3.1); assert.ok(at(24).T - at(24).rel < at(14).T - at(14).rel); assert.equal(at(8).gr, at(20).gr, 'wider asks for no better timing');
  const s = { gr: 0.6, rally: 6 }; assert.ok(robotMiss({ ...s, w: 1 }, 6, 0.5) < robotMiss(s, 6, 0.5), 'in front of a camera the robot gives away less'); assert.ok(robotMiss({ ...s, w: 1 }, 24, 1) > robotMiss({ ...s, w: 1 }, 12, 1) + 0.1, 'but it cannot go on for ever');
});
/** The page's own game without its pictures: what the tracker tells goes in, what is sent comes out. */
const pages = async (t, extra = {}) => {
  const { registerHooks } = await import('node:module'), G = globalThis, el = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : el()), set: () => true, apply: () => el() }), was = { document: G.document, matchMedia: G.matchMedia, addEventListener: G.addEventListener, now: performance.now }; registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx)) });
  G.document = el(); G.matchMedia = () => ({ matches: false, addEventListener() {} }); G.addEventListener ??= () => {}; const { TennisGame } = await import('../src/tennis.js'), C = { now: 5000, out: [] }; performance.now = () => C.now; t.after(() => { performance.now = was.now; for (const k of ['document', 'matchMedia', 'addEventListener']) G[k] = was[k]; });
  const g = C.g = Object.assign(Object.create(TennisGame.prototype), { app: { audio: el(), tracker: { see: 'body', state: 'on', act: [0, 0, 0] }, seat: 0, hud: el() }, link: { local: true, now: () => C.now, send: (m) => C.out.push(m.e) }, W: { calm: true }, time: [new Timing(false, 0), new Timing(true, 0)], sw: [], mv: [{}, {}], flip: 1, log: [], hold: null, gust: null, top: 16, keys: { live: false }, pt: null, pw: [0, 0], raw: {}, cam: true, reach: () => 1, ...extra });
  C.go = (to, tell = []) => { for (; C.now < to; C.now += 10) { for (const [at, e, wind] of tell) if (at >= C.now && at < C.now + 10) wind ? g.wind(e) : g.body(e); g.due(C.now); } }; return C;
};
const arm = (t, v, o = {}) => ({ side: 1, vx: 1, vy: 0.1, v, t, from: t - 120, ...o });
test('a raised arm does not serve, but whoever only ever serves like that is served, and a strong swing takes the place of a weak one just before it', async (t) => {
  const serve = async (tell) => { const C = await pages(t, { phase: 'serve', server: 0, serveAt: 5000, lead: TOSS.lead, served: false, raised: false }); C.go(9000, tell); return C.out; }, raise = (at) => [at, arm(at - 100, 5.4, { vx: 0, vy: 1, raise: true })];
  assert.equal((await serve([raise(6000)])).length, 0); { const l = await serve([raise(6000), [6300, arm(6200, 14)]]); assert.equal(l.length, 1); assert.ok(l[0].f > 0.8 && l[0].x > 0.9 && l[0].w === 1); } assert.equal((await serve([raise(6000), raise(7500)])).length, 1);
  { const l = await serve([[6100, arm(6000, 5.3, { vx: -1 })], [6200, arm(6120, 15, { more: true })]]); assert.equal(l.length, 1); assert.ok(l[0].f > 0.8 && l[0].x > 0.9, 'the strong one'); } { const l = await serve([[6100, arm(6000, 5.3, { vx: -1 })]]); assert.equal(l.length, 1); assert.ok(l[0].x < -0.9 && l[0].at <= 6001, 'a weak one alone serves too, timed by its own hit'); }
});
test('in a rally a raised arm leaves the ball to the real swing, and is played itself if none comes', async (t) => {
  const rally = async (tell) => { const C = await pages(t, { phase: 'rally', shot: { who: 1, el: 0, rally: 11, gr: 0.6, rv: 0, rw: 1, n0: 5000, end: 6300, tx: 0, tz: 6 } }); C.go(7600, tell); return C.out; }, up = [6250, arm(6150, 5.4, { vx: 0, vy: 1, raise: true })];
  { const l = await rally([up, [6440, arm(6330, 14)]]); assert.equal(l.length, 1); assert.ok(l[0].f > 0.8 && Math.abs(l[0].o) < 60, `${JSON.stringify(l)}`); } { const l = await rally([up]); assert.equal(l.length, 1); assert.ok(l[0].y > 0.9); }
  { const l = await rally([[6400, arm(6310, 14)]]); assert.equal(l[0].at, 6310, 'judged by the moment of the hit, nothing taken off'); assert.equal(l[0].o, 10); }
});
test('nobody who moved is told that any swing counts, and a delay learned by the old way of timing is forgotten', async (t) => {
  const point = async (moved) => { const s = { who: 1, el: 0, rally: 3, gr: 0.5, rv: 0, n0: 5000, end: 6000, by: 1 }, C = await pages(t, { phase: 'rally', shot: s }); C.g.app.tracker.act[0] = moved ? 3 : 0; C.go(6300); return !!s.stir; }; assert.equal(await point(true), true); assert.equal(await point(false), false);
  const src = (await import('node:fs')).readFileSync(new URL('../src/tennis.js', import.meta.url), 'utf8'); assert.match(src, /any = s\?\.stir \? 'So close!'/); assert.match(src, /new Timing\(true, hit \? b : null\)/); assert.match(src, /JSON\.stringify\(\[\.\.\.this\.time\.map\(\(T\) => T\.d\), 1\]\)/);
});
