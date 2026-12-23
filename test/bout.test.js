import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Bout, PUNCH, DODGE, HP, KI, STYLES, styleOf, windOf, PARRY, CLASH_MS } from '../shared/bout.js';

/** Two people in the ring, with a clock that only moves when we say so. */
function ring(t, { go = true } = {}) {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 }); t.after(() => mock.timers.reset()); const log = [[], []], R = { log, end: null };
  const m = R.m = new Bout({ game: 'fight', now: Date.now, rand: () => 0.5, send: (i, x) => { log[i].push(x); if (x.t === 'end') R.end = x; } }); R.tick = (ms) => { for (let k = 0; k < ms; k += 10) mock.timers.tick(10); };
  R.me = (k, x) => m.event(0, { k, ...x }); R.you = (k, x) => m.event(1, { k, ...x }); R.hit = (q, n, x) => m.event(q, { k: 'm', m: n, side: 1, ...x }); R.all = (k) => log[0].filter((x) => x.k === k); R.last = (k) => R.all(k).at(-1); R.rich = (q, ki = KI) => { m.p[q].ki = ki; };
  if (go) { m.setReady(0); m.setReady(1); R.tick(6500); assert.ok(m.fight, 'the first round is on'); m.p[0].x = -1; m.p[1].x = 1; /* close enough that nobody has to dash first */ } return R;
}
const wait = (m) => PUNCH[m].wind + 320;

test('an attack lands after its wind-up, not before', (t) => {
  const r = ring(t); r.hit(0, 'cross'); r.tick(PUNCH.cross.wind - 40); assert.equal(r.all('land').length, 0); r.tick(80); const l = r.last('land'); assert.equal(l.res, 'hit'); assert.equal(l.who, 0); assert.equal(r.m.p[1].hp, HP - PUNCH.cross.dmg);
});

test('every attack has an answer, and what the screen recommends is always one of them', (t) => {
  const r = ring(t); for (const [m, k] of Object.entries(PUNCH)) for (const d of Object.keys(DODGE)) {
    Object.assign(r.m.p[1], { hp: HP, stun: 0, air: 0, juggle: 0, safe: 0, free: 0, dodged: -1e9, dodge: null, power: true, burn: 0 }); Object.assign(r.m.p[0], { free: 0, stun: 0, cold: 0, sweet: 0 }); r.m.p[0].x = -1; r.m.p[1].x = 1; r.rich(0); r.m.till = Date.now() + 5e4;
    r.hit(0, m); const T = r.last('m').T; r.tick(T - 200); r.you('dodge', { m: d }); r.tick(400); const l = r.last('land'); assert.equal(l.res === d, k.beat.includes(d), `${d} against ${m}: ${l.res}`); r.tick(2600);
  }
  for (const k of Object.values(PUNCH)) assert.ok(k.best === 'block' || k.beat.includes(k.best));
});

test('a dodge too early or too late does not help', (t) => {
  const r = ring(t); r.hit(0, 'hook'); r.you('dodge', { m: 'duck' }); r.tick(wait('hook')); assert.equal(r.last('land').res, 'hit'); r.tick(1500); const n = r.all('land').length; r.hit(0, 'hook'); r.tick(PUNCH.hook.wind + 20); r.you('dodge', { m: 'duck' }); r.tick(300); assert.equal(r.all('land').length, n + 1); assert.equal(r.last('land').res, 'hit');
});

test('blocking saves you, wears out, and breaks', (t) => {
  const r = ring(t); r.you('guard', { on: true }); r.tick(500); r.hit(0, 'jab'); r.tick(wait('jab')); assert.equal(r.last('land').res, 'block'); assert.ok(r.m.p[1].hp > HP - 1); r.m.p[1].g = 20; r.tick(300); r.hit(0, 'upper'); r.tick(wait('upper')); assert.equal(r.last('land').res, 'break'); assert.equal(r.m.p[1].guard, false); r.you('guard', { on: true }); assert.equal(r.m.p[1].guard, false, 'dizzy people cannot block');
});

test('a block raised at the last moment is a perfect one, and the answer to it hurts more', (t) => {
  const r = ring(t); r.hit(0, 'cross'); r.tick(PUNCH.cross.wind - PARRY + 60); r.you('guard', { on: true, fresh: true }); r.tick(300); assert.equal(r.last('land').res, 'parry'); r.hit(0, 'jab'); assert.equal(r.last('no').m, 'jab', 'still dizzy'); r.you('guard', { on: false }); r.hit(1, 'cross'); r.tick(700); const l = r.last('land'); assert.equal(l.res, 'counter'); assert.ok(l.dmg > PUNCH.cross.dmg * 1.4);
});

test('holding a block and calling it perfect does not work', (t) => {
  const r = ring(t); r.you('guard', { on: true }); r.tick(900); r.hit(0, 'cross'); r.tick(PUNCH.cross.wind - 120); r.you('guard', { on: true, fresh: true }); r.tick(300); assert.equal(r.last('land').res, 'block');
  r.tick(900); r.hit(0, 'cross'); r.tick(PUNCH.cross.wind - 150); r.you('guard', { on: false }); r.you('guard', { on: true, fresh: true }); r.tick(300); assert.equal(r.last('land').res, 'block', 'letting go for an instant is not a fresh block either');
});

test('up they go: launch, juggle, and out through the scenery', (t) => {
  const r = ring(t); r.hit(0, 'upper'); r.tick(PUNCH.upper.wind + 20); assert.equal(r.last('land').launch, 1); r.tick(PUNCH.upper.rest); r.hit(0, 'jab'); r.tick(320); let l = r.last('land'); assert.equal(l.m, 'jab'); assert.equal(l.chain, 1); assert.equal(l.combo, 2); r.tick(60); r.hit(0, 'kick'); r.tick(450); l = r.last('land'); assert.equal(l.wall, 1); assert.equal(l.combo, 3);
});

test('nobody can be kept helpless for ever', (t) => {
  const r = ring(t); r.m.p[1].hp = 1e5; let free = 0, run = 0, worst = 0; for (let k = 0; k < 3000; k++) { r.hit(0, ['jab', 'cross', 'hook'][k % 3]); r.tick(10); const p = r.m.p[1], now = Date.now(); if (now >= p.stun && now >= p.air) { free++; run = 0; } else worst = Math.max(worst, ++run * 10); } assert.ok(worst < 5200, `helpless for ${worst} ms`); assert.ok(free > 100);
});

test('specials cost energy, charging earns it', (t) => {
  const r = ring(t); r.rich(0, 39); r.hit(0, 'blast'); assert.equal(r.last('no').m, 'blast'); assert.equal(r.all('m').length, 0); r.me('charge', { on: true }); r.tick(1000); assert.ok(r.m.p[0].ki > 60 && r.m.p[0].ki < 70, `${r.m.p[0].ki}`); r.hit(0, 'blast'); assert.equal(r.last('m').m, 'blast'); assert.ok(r.m.p[0].ki < 30); r.hit(0, 'final'); r.tick(1500); assert.equal(r.all('m').length, 1);
});

test('two beams meet, and whoever punches faster wins', (t) => {
  const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.tick(200); r.hit(1, 'blast'); const c = r.last('clash'); assert.ok(c); for (let k = 0; k < 340; k++) { r.tick(10); if (k % 20 === 0) r.me('pump'); if (k % 40 === 0) r.you('pump'); } const e = r.last('clashed'); assert.equal(e.who, 0); assert.ok(r.m.p[1].hp <= HP - e.dmg); assert.equal(r.m.p[0].hp, HP);
});

test('pumping faster never counts for less, also when the pushes arrive in clumps', (t) => {
  const n = [200, 160, 130, 100, 70].map((gap) => { const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); if (k % (gap / 10) === 0) r.me('pump'); } const got = r.last('clashed').n[0]; mock.timers.reset(); return got; });
  for (let i = 1; i < n.length; i++) assert.ok(n[i] >= n[i - 1], `${n}`);
  const one = (clump) => { const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); if (k % (20 * clump) === 20 * clump - 1) for (let j = 0; j < clump; j++) r.me('pump'); } const got = r.last('clashed').n[0]; mock.timers.reset(); return got; };
  assert.ok(one(2) >= one(1) - 2, `${one(1)} ${one(2)}`);
});

test('pumping a thousand times a second is no better than pumping fast', (t) => {
  const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); for (let j = 0; j < 20; j++) r.me('pump'); } assert.ok(r.last('clashed').n[0] <= CLASH_MS / 140 + 3, `${r.last('clashed').n}`);
});

test('nearly beaten: the comeback happens once, with nobody able to hit during it', (t) => {
  const r = ring(t); r.m.p[1].hp = 47; r.hit(0, 'cross'); r.tick(wait('cross')); assert.equal(r.last('power').who, 1); assert.ok(r.m.p[1].power); assert.ok(r.m.p[1].ki >= 70); const n = r.all('m').length; r.hit(0, 'cross'); assert.equal(r.all('m').length, n); r.tick(3200); r.hit(0, 'cross'); r.tick(wait('cross') + 300); assert.equal(r.all('power').length, 1);
});

test('two rounds win it, and time decides when nobody falls', (t) => {
  const r = ring(t); r.m.p[1].hp = 3; r.hit(0, 'cross'); r.tick(wait('cross')); let w = r.last('won'); assert.equal(w.who, 0); assert.equal(w.done, 0); r.tick(4000 + 2700); assert.ok(r.m.fight); assert.equal(r.m.p[1].hp, HP); r.hit(0, 'jab'); r.tick(56000); w = r.last('won'); assert.equal(w.time, 1); assert.equal(w.done, 1); r.tick(5000); assert.equal(r.end.winner, 0); assert.deepEqual(r.end.scores ?? r.m.p.map((p) => p.score), [2, 0]);
});

test('nonsense and cheating get nowhere', (t) => {
  const r = ring(t); const before = JSON.stringify(r.m.p.map((p) => [p.hp, p.ki, p.x])); const junk = [null, 7, 'jab', {}, { k: 'm' }, { k: 'm', m: 'nuke' }, { k: 'm', m: '__proto__' }, { k: 'm', m: 'constructor' }, { k: 'm', m: ['jab'] }, { k: 'm', m: { toString: () => 'jab' } }, { k: 'land', who: 0, dmg: 999 }, { k: 'won', who: 0 }, { k: 'dodge', m: 'toString' }, { k: 'dodge' }, { k: 'pump' }, { k: 'clash' }, { k: 'power' }, { k: 'charge', on: 'yes' }, { k: 'guard', on: 1 }, { k: 'st', hp: 9 }];
  for (const e of junk) { r.m.event(0, e); r.m.event(1, e); } r.tick(1500); assert.equal(r.all('land').length, 0); assert.equal(JSON.stringify(r.m.p.map((p) => [p.hp, p.ki, p.x])), before);
  r.hit(0, 'jab', { dmg: 500, T: 0, side: 'x' }); r.tick(900); assert.equal(r.last('land').dmg, PUNCH.jab.dmg); assert.ok([1, -1].includes(r.last('land').side));
});

test('no rapid fire', (t) => {
  const r = ring(t); r.you('guard', { on: true }); for (let k = 0; k < 500; k++) { for (let j = 0; j < 5; j++) r.hit(0, 'jab'); r.tick(10); } const n = r.all('m').filter((x) => x.who === 0).length; assert.ok(n <= 5000 / (PUNCH.jab.wind + PUNCH.jab.rest) + 1, `${n} jabs in 5 seconds`);
});

test('no living inside a dodge', (t) => {
  const r = ring(t); let in_ = 0; for (let k = 0; k < 500; k++) { r.me('dodge', { m: ['duck', 'step', 'jump'][k % 3] }); r.tick(10); const d = r.m.p[0].dodge; if (d && Date.now() <= d.till) in_++; } assert.ok(in_ / 500 < 0.86, `${in_ / 5}% of the time`);
});

test('lying about the time gains at most what a slow line would', (t) => {
  const r = ring(t); r.hit(0, 'hook'); r.tick(PUNCH.hook.wind + 5); r.you('dodge', { m: 'duck', at: Date.now() - 60000 }); r.tick(400); assert.notEqual(r.last('land').res, 'duck'); r.tick(1500);
  for (const at of [Infinity, NaN, '5', -1, 1e18, null, {}]) r.you('guard', { on: true, at }), r.you('guard', { on: false, at }), r.you('dodge', { m: 'duck', at }); assert.ok(Number.isFinite(r.m.p[1].lag) && r.m.p[1].lag <= 250); assert.ok(Number.isFinite(r.m.p[1].free));
});

test('250 ms away is still fair: an answer that was on time on your own screen counts', (t) => {
  const r = ring(t), D = 250; const late = (fn) => setTimeout(fn, D); for (let k = 0; k < 6; k++) { const at = Date.now(); late(() => r.you('guard', { on: k % 2 === 0, at })); r.tick(600); } if (r.m.p[1].guard) r.you('guard', { on: false }); r.tick(800); assert.ok(r.m.p[1].lag > 150, `${r.m.p[1].lag}`);
  r.hit(0, 'hook'); const T = r.last('m').T; r.tick(D + 380); /* they saw it a quarter of a second late and needed 380 ms */ const at = Date.now(); late(() => r.you('dodge', { m: 'duck', at })); r.tick(900); assert.ok(D + 380 < T + 1); assert.equal(r.last('land').res, 'duck');
});

test('styles are read from the look, and cannot be changed once it has begun', (t) => {
  assert.equal(STYLES.length, 6); const seen = new Set(); for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) seen.add(styleOf({ species: a, c2: b })); assert.equal(seen.size, 6); assert.ok(styleOf(undefined) >= 0); const r = ring(t); r.m.p[0].style = 2; r.me('style', { me: 4, foe: 1 }); assert.equal(r.m.p[0].style, 2); assert.equal(windOf('jab', { open: true }), 270);
});

test('two robots always finish, in a couple of minutes, and use everything', (t) => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 }); t.after(() => mock.timers.reset()); const N = 24, secs = [], seen = new Set(), wins = [0, 0];
  for (let n = 0; n < N; n++) { let end = null; const t0 = Date.now(), m = new Bout({ game: 'fight', now: Date.now, send: (i, x) => { if (x.t === 'end') end = x; if (x.t === 'ev') { seen.add(x.k); if (x.k === 'm') seen.add(x.m); if (x.k === 'land') seen.add(x.res); if (x.launch) seen.add('launch'); if (x.wall) seen.add('wall'); } } }); m.bot(0); m.bot(1); m.start(); while (!end && Date.now() - t0 < 4e5) mock.timers.tick(20); assert.ok(end, 'it ends'); secs.push((Date.now() - t0) / 1000); wins[end.winner]++; }
  secs.sort((a, b) => a - b); const mid = secs[N >> 1]; assert.ok(mid > 105 && mid < 200, `half of them last under ${mid} s`); assert.ok(secs[N - 1] < 235, `${secs[N - 1]}`); assert.ok(wins[0] > 1 && wins[1] > 1, `${wins}`); for (const k of [...Object.keys(PUNCH), ...Object.keys(DODGE), 'block', 'parry', 'counter', 'launch', 'wall', 'clash', 'power', 'charge', 'guard']) assert.ok(seen.has(k), `never saw ${k}`);
});
