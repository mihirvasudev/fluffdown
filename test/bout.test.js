import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Bout, PUNCH, DODGE, HP, KI, STYLES, styleOf, windOf, PARRY, CLASH_MS, PUMP_GAP, CUE, LIKE, EARLY, SOFT, TIRED, SEE, HEAT, HOT, answer, RHYTHM, Rhythm, FINISH, SHOOK, FURY, FRESH_X, SHIELD, ROOM, WIND, WIND_AIR, SWAY, SWUNG, Told, Tips, COMEBACK, HEAD } from '../shared/bout.js';

/** Two people in the ring, with a clock that only moves when we say so. */
function ring(t, { go = true } = {}) {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 }); t.after(() => mock.timers.reset()); const log = [[], []], R = { log, end: null };
  const m = R.m = new Bout({ game: 'fight', now: Date.now, rand: () => 0.5, send: (i, x) => { log[i].push(x); if (x.t === 'end') R.end = x; } }); R.tick = (ms) => { for (let k = 0; k < ms; k += 10) mock.timers.tick(10); };
  R.me = (k, x) => m.event(0, { k, ...x }); R.you = (k, x) => m.event(1, { k, ...x }); R.hit = (q, n, x) => m.event(q, { k: 'm', m: n, side: 1, ...x }); R.all = (k) => log[0].filter((x) => x.k === k); R.last = (k) => R.all(k).at(-1); R.rich = (q, ki = KI) => { m.p[q].ki = ki; }; R.calm = () => { R.tick(3200); m.p.forEach((p) => Object.assign(p, { hp: HP, g: 100, breath: 100, puffed: false, sweet: 0, shy: 0, fury: 0, act: null, air: 0, stun: 0, safe: 0, free: 0 })); m.p[0].x = -1; m.p[1].x = 1; m.till = Date.now() + 5e4; };
  if (go) { m.setReady(0); m.setReady(1); R.tick(6500); assert.ok(m.fight, 'the first round is on'); m.p[0].x = -1; m.p[1].x = 1; /* close enough that nobody has to dash first */ } return R;
}
const wait = (m) => PUNCH[m].wind + 320;

test('an attack lands after its wind-up, not before', (t) => {
  const r = ring(t); r.hit(0, 'cross'); r.tick(PUNCH.cross.wind - 40); assert.equal(r.all('land').length, 0); r.tick(80); const l = r.last('land'); assert.equal(l.res, 'hit'); assert.equal(l.who, 0); assert.ok(Math.abs(HP - r.m.p[1].hp - PUNCH.cross.dmg * FRESH_X) < 0.06, 'the first one after a rest hits harder');
});

test('every attack has an answer, and what the screen recommends is always one of them', (t) => {
  const r = ring(t); for (const [m, k] of Object.entries(PUNCH)) for (const d of Object.keys(DODGE)) {
    Object.assign(r.m.p[1], { hp: HP, stun: 0, air: 0, juggle: 0, safe: 0, free: 0, dodged: -1e9, dodge: null, power: true, burn: 0 }); Object.assign(r.m.p[0], { free: 0, stun: 0, cold: 0, sweet: 0, breath: 100 }); Object.assign(r.m.p[1], { breath: 100, puffed: false, shy: 0 }); r.m.p[0].x = -1; r.m.p[1].x = 1; r.rich(0); r.m.till = Date.now() + 5e4;
    r.hit(0, m); const T = r.last('m').T; r.tick(T - 200); r.you('dodge', { m: d }); r.tick(400); const l = r.last('land'); assert.equal(l.res === d, k.beat.includes(d), `${d} against ${m}: ${l.res}`); r.tick(2600);
  }
  for (const [m, k] of Object.entries(PUNCH)) { assert.ok(k.best === 'block' || k.beat.includes(k.best)); assert.ok(k.beat.some((b) => b !== 'jump'), 'with the head alone'); const a = answer(m, false); assert.ok(a === 'block' || (a !== 'jump' && k.beat.includes(a)), 'sitting down too'); }
});

test('a dodge long before the attack or after the hit does not help', (t) => {
  const r = ring(t); r.you('dodge', { m: 'duck' }); r.tick(EARLY + 200); r.hit(0, 'hook'); r.tick(wait('hook')); assert.equal(r.last('land').res, 'hit'); r.calm(); const n = r.all('land').length; r.hit(0, 'hook'); r.tick(PUNCH.hook.wind + 20); r.you('dodge', { m: 'duck' }); r.tick(300); assert.equal(r.all('land').length, n + 1); assert.equal(r.last('land').res, 'hit');
});

test('stepping aside just before the cue saves you, but the counter is for those who saw it coming', (t) => {
  for (const early of [100, 400, -150]) { const r = ring(t); if (early > 0) { r.you('dodge', { m: 'step' }); r.tick(early); } r.hit(0, 'upper'); if (early < 0) { r.tick(-early); r.you('dodge', { m: 'step' }); } r.tick(wait('upper')); const l = r.last('land'); assert.equal(l.res, 'step', `${early} ms before`); assert.equal(r.m.p[1].hp, HP); assert.ok(!(r.m.p[1].sweet > 0)); assert.equal(l.stun, 0, 'luck saves you and does nothing else'); mock.timers.reset(); }
});

test('any time between the cue and the hit is good, the last moment is best', (t) => {
  const go = (left) => { const r = ring(t); r.hit(0, 'hook'); r.tick(CUE - left); r.you('dodge', { m: 'duck' }); r.tick(left + 20); const l = r.last('land'); assert.equal(l.res, 'duck'); r.hit(1, 'cross'); r.tick(400); const c = r.last('land'); assert.equal(c.res, 'counter'); mock.timers.reset(); return [l.stun, c.dmg, l.clean]; }, a = go(CUE - SEE - 20), b = go(250); assert.ok(b[0] > a[0] && b[1] > a[1], `${a} ${b}`); assert.deepEqual([a[2], b[2]], [0, 1]);
});

test('big ones are announced 1.2 s ahead, on the screen of the other one, whoever throws them', (t) => {
  for (const [m, k] of Object.entries(PUNCH)) { const quick = m === 'jab' || m === 'cross'; assert.equal(!!k.cue, !quick); if (quick) assert.ok(k.dmg <= 6); else for (const o of [{}, { power: true }, { gap: 9 }, { cold: true }]) assert.ok(windOf(m, o) >= CUE, `${m} ${windOf(m, o)}`); }
  const r = ring(t); r.m.p[0].power = true; r.hit(0, 'hook'); assert.ok(r.last('m').T >= CUE); r.calm(); for (const net of [60, 180]) { r.m.p[1].net = net; r.hit(0, 'hook'); assert.equal(r.last('m').T, windOf('hook', { power: true }) + net, 'the way to them comes on top'); r.calm(); } r.m.bot(1); r.m.p[1].net = 0; r.hit(1, 'high'); assert.ok(r.last('m').T >= CUE, 'robots too');
});

test('any defence helps against anything: less damage and nobody falls over', (t) => {
  const r = ring(t); for (const [m, k] of Object.entries(PUNCH)) for (const d of [['dodge', { m: 'duck' }], ['dodge', { m: 'step' }], ['dodge', { m: 'jump' }], ['dodge', { m: 'lean' }], ['dodge', { m: 'dip' }], ['dodge', { m: 'turn' }], ['dodge', { m: 'flinch' }], ['guard', { on: true }], ['guard', { on: true, as: 'cover', ms: 900 }]]) {
    r.calm(); r.rich(0); r.m.p[1].power = true; if (r.m.p[1].guard) r.you('guard', { on: false }); r.tick(600); r.m.p[0].ki = KI; r.hit(0, m); r.tick(Math.max(60, r.last('m').T - 350)); r.you(...d); r.tick(450); const l = r.last('land'), what = `${JSON.stringify(d)} against ${m}: ${l.res}`; assert.ok(['duck', 'step', 'jump', 'block', 'parry'].includes(l.res), what); assert.ok(l.dmg <= k.dmg * SOFT * FRESH_X + 0.06, `${what} ${l.dmg}`); assert.ok(!l.launch && !l.wall, what);
  }
});

test('fists up while your own punch is on its way still helps a little', (t) => {
  const r = ring(t); r.hit(0, 'hook'); r.tick(300); r.hit(1, 'hook'); r.tick(200); r.you('guard', { on: true }); r.tick(800); const l = r.last('land'); assert.equal(l.soft, 1); assert.ok(l.dmg < PUNCH.hook.dmg * FRESH_X / 2);
});

test('ducking in the middle of your own attack calls it off, but only when something is coming', (t) => {
  const r = ring(t); r.rich(1, 60); r.hit(0, 'hook'); r.tick(100); r.hit(1, 'upper'); r.tick(500); r.you('dodge', { m: 'duck' }); r.tick(700); assert.equal(r.last('land').res, 'duck'); r.tick(700); assert.ok(!r.all('land').some((l) => l.who === 1)); r.calm(); r.hit(1, 'hook'); r.tick(400); r.you('dodge', { m: 'step' }); r.tick(900); const l = r.last('land'); assert.deepEqual([l.who, l.res], [1, 'hit'], 'a body moves when it punches');
});

test('a move is never thrown away in silence', (t) => {
  const r = ring(t), last = (q, k) => r.log[q].filter((x) => x.k === k).at(-1); r.hit(0, 'cross'); r.tick(300); r.hit(0, 'hook'); let h = last(0, 'hold'); assert.equal(h.why, 'busy'); assert.ok(h.ms > 0); assert.equal(last(1, 'hold'), undefined, 'nobody else is told'); r.tick(600); assert.equal(r.last('m').m, 'hook', 'it was remembered');
  r.calm(); r.hit(0, 'cross'); r.tick(610); assert.equal(r.last('land').res, 'hit'); r.tick(200); r.hit(1, 'jab'); assert.equal(last(1, 'hold').why, 'dizzy'); r.tick(600); assert.deepEqual([r.last('m').who, r.last('m').m], [1, 'jab'], 'the moment they can again');
  r.calm(); r.m.p[0].breath = 0; r.m.p[0].puffed = true; r.hit(0, 'hook'); assert.equal(last(0, 'hold').why, 'tired'); assert.equal(r.last('m').small, 1); r.tick(wait('hook')); assert.ok(r.last('land').dmg > 0 && r.last('land').dmg < PUNCH.hook.dmg);
  r.calm(); r.m.pause(1000); r.tick(700); r.hit(0, 'cross'); assert.equal(last(0, 'hold').why, 'wait'); r.tick(400); assert.equal(r.last('m').m, 'cross');
});

test('every must-do has a way with one arm, sitting down', (t) => {
  const r = ring(t); for (const [k, v] of Object.entries(LIKE.m)) assert.ok(v === k || Object.hasOwn(PUNCH, v), k); for (const v of Object.values(LIKE.dodge)) assert.ok(Object.hasOwn(DODGE, v));
  r.rich(1); r.hit(1, 'super'); assert.equal(r.last('m').m, 'final'); r.calm(); r.rich(1, 50); r.hit(1, 'super'); assert.equal(r.last('m').m, 'blast'); r.calm(); r.rich(1, 0); const n = r.m.p[1].ki; r.tick(3000); assert.ok(r.m.p[1].ki > n + 8, 'a pause fills the energy by itself'); r.calm(); r.hit(1, 'slap', { as: 'slap' }); assert.equal(r.last('m').m, 'hook'); r.calm(); r.hit(1, 'any'); assert.ok(['jab', 'cross'].includes(r.last('m').m));
  r.calm(); r.hit(0, 'hook'); r.tick(CUE + 10); const s = r.m.p[1].stun; for (const k of [1, 2, 3, 4, 5]) { r.you('free', {}); r.tick(130); void k; } assert.ok(s - r.m.p[1].stun > 200 && s - r.m.p[1].stun < 300, 'shaking helps, up to a point');
});

test('blocking saves you, wears out, and breaks', (t) => {
  const r = ring(t); r.you('guard', { on: true }); r.tick(500); r.hit(0, 'jab'); r.tick(wait('jab')); assert.equal(r.last('land').res, 'block'); assert.ok(r.m.p[1].hp > HP - 1); r.m.p[1].g = 20; r.tick(300); r.hit(0, 'upper'); r.tick(wait('upper')); assert.equal(r.last('land').res, 'break'); assert.equal(r.m.p[1].guard, false); r.you('guard', { on: true }); r.tick(400); r.hit(0, 'cross'); r.tick(350); assert.equal(r.last('land').res, 'hit', 'dizzy people cannot block'); assert.ok(r.last('land').dmg < PUNCH.cross.dmg, 'but it helps a little');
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

test('specials cost energy, charging earns it, and too little makes a puff', (t) => {
  const r = ring(t); r.rich(0, 30); r.hit(0, 'blast'); assert.equal(r.log[0].filter((x) => x.k === 'hold').at(-1).why, 'ki'); assert.deepEqual([r.last('m').m, r.last('m').small], ['cross', 2]); r.calm(); r.rich(0, 35); r.me('charge', { on: true }); r.tick(1000); assert.ok(r.m.p[0].ki > 55 && r.m.p[0].ki < 70, `${r.m.p[0].ki}`); r.hit(0, 'blast'); assert.equal(r.last('m').m, 'blast'); assert.ok(r.m.p[0].ki < 30); r.hit(0, 'final'); r.tick(1000); assert.equal(r.all('m').length, 2);
});

test('two beams meet, and whoever punches faster wins', (t) => {
  const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.tick(200); r.hit(1, 'blast'); const c = r.last('clash'); assert.ok(c); for (let k = 0; k < 340; k++) { r.tick(10); if (k % 20 === 0) r.me('pump'); if (k % 40 === 0) r.you('pump'); } const e = r.last('clashed'); assert.equal(e.who, 0); assert.ok(r.m.p[1].hp <= HP - e.dmg); assert.equal(r.m.p[0].hp, HP);
});

test('pumping faster never counts for less, also when the pushes arrive in clumps', (t) => {
  const n = [200, 160, 130, 100, 70].map((gap) => { const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); if (k % (gap / 10) === 0) r.me('pump'); } const got = r.last('clashed').n[0]; mock.timers.reset(); return got; });
  for (let i = 1; i < n.length; i++) assert.ok(n[i] >= n[i - 1] - 0.5, `${n}`);
  const one = (clump) => { const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); if (k % (20 * clump) === 20 * clump - 1) for (let j = 0; j < clump; j++) r.me('pump'); } const got = r.last('clashed').n[0]; mock.timers.reset(); return got; };
  assert.ok(one(2) >= one(1) - 2, `${one(1)} ${one(2)}`);
});

test('pumping a thousand times a second is no better than pumping fast', (t) => {
  const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); for (let j = 0; j < 20; j++) r.me('pump'); } assert.ok(r.last('clashed').n[0] <= CLASH_MS / PUMP_GAP + 3, `${r.last('clashed').n}`);
});

test('one arm pushes a beam as well as two', (t) => {
  const go = (gap) => { const r = ring(t); r.rich(0); r.rich(1); r.hit(0, 'blast'); r.hit(1, 'blast'); for (let k = 0; k < 340; k++) { r.tick(10); if (k % (gap / 10) === 0) r.me('pump'); } const n = r.last('clashed').n[0]; mock.timers.reset(); return n; }; assert.ok(Math.abs(go(280) - go(140)) < 0.7, `${go(280)} ${go(140)}`); // 280 ms is the rest the move finder gives one arm
});

test('nearly beaten: the comeback happens once, with nobody able to hit during it', (t) => {
  const r = ring(t); r.m.p[1].hp = 47; r.hit(0, 'cross'); r.tick(wait('cross')); assert.equal(r.last('power').who, 1); assert.ok(r.m.p[1].power); assert.ok(r.m.p[1].ki >= 70); const n = r.all('m').length; r.hit(0, 'cross'); assert.equal(r.all('m').length, n); r.tick(3200); r.hit(0, 'cross'); r.tick(wait('cross') + 300); assert.equal(r.all('power').length, 1);
});

test('two rounds win it, and time decides when nobody falls', (t) => {
  const r = ring(t); r.m.p[1].hp = 3; r.hit(0, 'cross'); r.tick(wait('cross')); let w = r.last('won'); assert.equal(w.who, 0); assert.equal(w.done, 0); r.tick(4000 + 2700); assert.ok(r.m.fight); assert.equal(r.m.p[1].hp, HP); r.hit(0, 'jab'); r.tick(56000); w = r.last('won'); assert.equal(w.time, 1); assert.equal(w.done, 1); r.tick(5000); assert.equal(r.end.winner, 0); assert.deepEqual(r.end.scores ?? r.m.p.map((p) => p.score), [2, 0]);
});

test('nonsense and cheating get nowhere', (t) => {
  const r = ring(t); const before = JSON.stringify(r.m.p.map((p) => [p.hp, p.x])); const junk = [null, 7, 'jab', {}, { k: 'm' }, { k: 'm', m: 'nuke' }, { k: 'm', m: '__proto__' }, { k: 'm', m: 'constructor' }, { k: 'm', m: ['jab'] }, { k: 'm', m: { toString: () => 'jab' } }, { k: 'land', who: 0, dmg: 999 }, { k: 'won', who: 0 }, { k: 'dodge', m: 'toString' }, { k: 'dodge' }, { k: 'pump' }, { k: 'clash' }, { k: 'power' }, { k: 'charge', on: 'yes' }, { k: 'dodge', m: 'constructor', as: 'lean' }, { k: 'm', m: 'toString', as: { a: 1 } }, { k: 'guard', on: 'x', ms: 1e9 }, { k: 'guard', on: 1 }, { k: 'st', hp: 9 }];
  for (const e of junk) { r.m.event(0, e); r.m.event(1, e); } r.tick(1500); assert.equal(r.all('land').length, 0); assert.equal(JSON.stringify(r.m.p.map((p) => [p.hp, p.x])), before);
  r.hit(0, 'jab', { dmg: 500, T: 0, side: 'x' }); r.tick(900); assert.ok(r.last('land').dmg <= PUNCH.jab.dmg * FRESH_X + 0.06); assert.ok([1, -1].includes(r.last('land').side));
});

test('no rapid fire', (t) => {
  const r = ring(t); r.you('guard', { on: true }); for (let k = 0; k < 500; k++) { for (let j = 0; j < 5; j++) r.hit(0, 'jab'); r.tick(10); } const n = r.all('m').filter((x) => x.who === 0).length; assert.ok(n <= 5000 / (PUNCH.jab.wind + PUNCH.jab.rest) + 1, `${n} jabs in 5 seconds`);
});

test('dodging without a pause runs out of breath, and then it only helps a little', (t) => {
  const r = ring(t); let n = 0; for (let k = 0; k < 2500; k++) { r.you('dodge', { m: ['duck', 'step', 'jump'][k % 3] }); if (k % 150 === 0) r.hit(0, 'hook'); r.tick(10); if (r.m.p[1].puffed) n++; } assert.ok(n > 1500, `${n}`); assert.ok(r.m.p[1].hp < HP - 35, `${r.m.p[1].hp}`); assert.ok(r.log[0].filter((x) => x.k === 'dodge').length <= 2500 / 12 + 1);
});

test('dodging in a slow rhythm without looking loses against timing', (t) => {
  for (const every of [900, 1400]) { let lost = 0; const N = 8; for (let n = 0; n < N; n++) { const r = ring(t, { go: false }), m = r.m; m.rand = (() => { let s = n * 11 + 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); const P = Object.keys(PUNCH).filter((k) => !PUNCH[k].ki); let next = 0, seen = 0, back = 0, own = 0; m.setReady(0); m.setReady(1);
    for (let k = 0; k < 24000 && !r.end; k++) { const now = Date.now(); if (now - own > every) { own = now; r.me('dodge', { m: m.rand() < 0.5 ? 'step' : 'duck' }); if (m.rand() < 0.3) setTimeout(() => r.hit(0, 'hook'), 420); } const a = r.last('m'), l = r.last('land'); if (now > next) { next = now + 1100 + m.rand() * 900; r.hit(1, P[Math.floor(m.rand() * P.length)]); }
      if (a && a.who === 0 && a.at !== seen && now - a.at > 520) { seen = a.at; if (!a.open && m.rand() < 0.85) { const b = answer(a.m, false); b === 'block' ? r.you('guard', { on: true, ms: 400 }) : r.you('dodge', { m: b }); } } if (l && l !== back && l.who === 1 && ['duck', 'step'].includes(l.res)) { back = l; if (m.rand() < 0.9) setTimeout(() => r.hit(0, 'cross'), 300); } r.tick(10); }
    if (r.end?.winner === 1) lost++; mock.timers.reset(); } assert.ok(lost >= N - 1, `every ${every} ms: lost ${lost} of ${N}`); }
});

test('one careless dodge is forgiven, a habit only softens, and a seen one after a pause is whole again', (t) => {
  const r = ring(t), one = (m = 'duck') => { r.hit(0, 'hook'); r.tick(500); r.you('dodge', { m }); r.tick(1000); return r.last('land'); }; r.you('dodge', { m: 'step' }); r.tick(700); assert.equal(one().res, 'duck'); r.calm(); for (let k = 0; k < 4; k++) { r.you('dodge', { m: 'step' }); r.tick(700); } const l = one(); assert.deepEqual([l.res, l.soft], ['block', 1]); assert.ok(l.dmg < PUNCH.hook.dmg * FRESH_X * 0.5); assert.equal(r.log[1].filter((x) => x.k === 'hold').at(-1).why, 'watch'); r.m.till += 1e6; r.tick(26000); r.calm(); assert.equal(one().res, 'duck');
});

test('turning away early covers you until the blow has landed, the slow finisher too', (t) => {
  for (const [m, at] of [['turn', 100], ['flinch', 500], ['cover', 900], ['flinch', -300]]) { const r = ring(t); r.rich(0); if (at < 0) { r.you('dodge', { m }); r.tick(-at); r.hit(0, 'final'); r.tick(PUNCH.final.wind + 60); } else { r.hit(0, 'final'); r.tick(at); r.you('dodge', { m }); r.tick(PUNCH.final.wind + 60 - at); } const l = r.last('land'); assert.equal(l.res, 'block', `${m} ${at}`); assert.ok(l.dmg < PUNCH.final.dmg / 3); r.tick(400); assert.equal(r.m.p[1].guard, false, 'and lets go after that'); mock.timers.reset(); }
});

test('a camera is no advantage and no handicap: who was first lands first, and only the line itself makes cues longer', (t) => {
  const r = ring(t); r.m.p[1].lag = 200; r.hit(0, 'cross'); r.tick(60); r.hit(1, 'cross'); r.tick(900); const l = r.all('land'); assert.deepEqual([l[0].who, l[0].res], [0, 'caught'], 'the later punch of a slow camera does not overtake'); assert.equal(l.length, 1);
  r.calm(); r.m.p[1].met = false; for (let k = 0; k < 5; k++) { r.you('dodge', { m: 'duck', at: Date.now() - 200, age: 160 }); r.tick(900); } assert.ok(r.m.p[1].net <= 45 && r.m.p[1].lag > 150, `${r.m.p[1].net} ${r.m.p[1].lag}`); for (const age of [NaN, -9e9, 9e9, 'x', {}]) { r.you('dodge', { m: 'duck', at: Date.now() - 100, age }); r.tick(200); assert.ok(r.m.p[1].net >= 0 && r.m.p[1].net <= 200); }
});

test('towards the bell everything hurts more, for both', (t) => {
  const r = ring(t), hit = (q) => { r.m.p.forEach((p) => Object.assign(p, { hp: HP, stun: 0, free: 0, act: null, combo: 0, sweet: 0, breath: 100, ki: 0, swung: Date.now() })); r.m.p[0].x = -1; r.m.p[1].x = 1; r.hit(q, 'cross'); r.tick(700); return r.last('land').dmg; }; assert.equal(hit(0), PUNCH.cross.dmg); assert.equal(r.all('hot').length, 0); r.m.till = Date.now() + HEAT; r.tick(300); assert.equal(r.all('hot').length, 1); r.m.till = Date.now() + 1200; const a = hit(0); assert.ok(a > PUNCH.cross.dmg * 1.5 && a <= PUNCH.cross.dmg * HOT + 0.1, `${a}`); r.m.till = Date.now() + 1200; assert.equal(hit(1), a);
});

test('the robot is gentler with somebody who is always out of breath', (t) => {
  const r = ring(t); r.m.p[0].bot = true; r.m.p[0].hp = r.m.p[1].hp = HP; r.m.began = Date.now() - 6e4; const n = r.m.nerve(r.m.p[0]); r.m.p[1].wild = 1; assert.ok(r.m.nerve(r.m.p[0]) < n * 0.55); r.m.p[1].wild = 0; for (let k = 0; k < 8; k++) { r.calm(); r.m.p[1].breath = 0; r.m.p[1].puffed = true; r.hit(1, 'jab'); r.tick(700); } assert.ok(r.m.p[1].wild > 0.4);
});

test('waving without a pause runs out of breath, a pause brings it back', (t) => {
  const r = ring(t); let small = 0; r.you('guard', { on: true }); for (let k = 0; k < 1200; k++) { if (k % 20 === 0) r.hit(0, 'hook'); r.tick(10); } assert.ok(r.m.p[0].breath < TIRED + 20, `${r.m.p[0].breath}`); small = r.all('m').filter((x) => x.small).length; assert.ok(small >= 2, `${small}`); assert.equal(r.all('tired')[0].on, 1); r.tick(4500); assert.equal(r.last('tired').on, 0); r.hit(0, 'hook'); assert.equal(r.last('m').small, undefined);
});

test('waving loses against timing', (t) => {
  let lost = 0; const N = 8; for (let n = 0; n < N; n++) { const r = ring(t, { go: false }), m = r.m; m.rand = (() => { let s = n * 7 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); let seen = 0, back = 0; m.setReady(0); m.setReady(1);
    for (let k = 0; k < 24000 && !r.end; k++) { if (k % 25 === 0) r.hit(0, ['hook', 'jab', 'hook', 'upper'][Math.floor(m.rand() * 4)]); const a = r.last('m'), l = r.last('land'); if (a && a.who === 0 && a.at !== seen && Date.now() - a.at > 420) { seen = a.at; if (!a.open && m.rand() < 0.85) PUNCH[a.m].best === 'block' ? r.you('guard', { on: true, ms: 400 }) : r.you('dodge', { m: PUNCH[a.m].best }); } if (l && l !== back && l.who === 0 && ['duck', 'step', 'parry'].includes(l.res)) { back = l; setTimeout(() => r.hit(1, 'hook'), 350); } r.tick(10); }
    if (r.end?.winner === 1) lost++; mock.timers.reset(); } assert.ok(lost >= N - 1, `${lost} of ${N}`);
});

test('waving, in every way, loses against people who look and answer, the very good and the fairly good ones', (t) => {
  const waves = { mixed: (k, q) => k % 25 === 0 && [['hook', 'jab', 'hook', 'upper'][Math.floor(q() * 4)], 1], straight: (k) => k % 20 === 0 && ['jab', k % 40 ? 1 : -1], 'without any pause': (k) => k % 50 === 0 && [k % 100 ? 'cross' : 'jab', k % 100 ? 1 : -1] };
  for (const [name, wave] of Object.entries(waves)) for (const [sees, late] of [[0.75, 420], [0.85, 350], [0.95, 300]]) { if (name === 'mixed' && sees < 0.8) continue; /* big swings against somebody who misses one in four are an even match */ let lost = 0; const N = 8; for (let n = 0; n < N; n++) { const r = ring(t, { go: false }), m = r.m; m.rand = (() => { let s = n * 7 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); let seen = 0, back = 0; m.setReady(0); m.setReady(1);
    for (let k = 0; k < 24000 && !r.end; k++) { const w = wave(k, m.rand); if (w) r.hit(0, w[0], { side: w[1] }); const a = r.last('m'), l = r.last('land'); if (a && a.who === 0 && a.at !== seen && Date.now() - a.at > late * (a.T < 500 ? 0.6 : 1)) { seen = a.at; if (!a.open && m.rand() < sees) PUNCH[a.m].best === 'block' ? r.you('guard', { on: true, ms: 400 }) : r.you('dodge', { m: PUNCH[a.m].best }); } if (l && l !== back && l.who === 0 && ['duck', 'step', 'parry', 'block'].includes(l.res)) { back = l; setTimeout(() => r.hit(1, 'hook'), 300); } r.tick(10); }
    if (r.end?.winner === 1) lost++; mock.timers.reset(); } assert.ok(lost >= N - 2, `${name}, sees ${sees}: ${lost} of ${N}`); }
});

test('out of breath is over after about four seconds, also without a rest, and it gives only a small breath and no big finish', (t) => {
  const r = ring(t); r.m.p[1].hp = 1e5; r.m.till += 1e6; let k = 0; while (!r.last('tired') && k++ < 200) { r.hit(0, k % 2 ? 'jab' : 'cross', { side: k % 2 ? 1 : -1 }); r.tick(200); } const at = Date.now(); assert.equal(r.last('tired').on, 1); while (r.last('tired').on && Date.now() - at < 9000) { r.hit(0, k++ % 2 ? 'jab' : 'cross', { side: k % 2 ? 1 : -1 }); r.tick(200); }
  const e = r.last('tired'); assert.deepEqual([e.on, e.wind], [0, 1]); assert.ok(Date.now() - at >= WIND - 250 && Date.now() - at <= WIND + 450, `${Date.now() - at}`); assert.ok(r.m.p[0].breath <= WIND_AIR); assert.ok(r.m.p[0].rh.n <= 1); r.tick(500); r.hit(0, 'cross'); assert.equal(r.last('m').small, undefined, 'and the next one is a real punch');
  mock.timers.reset(); const q = ring(t); q.m.p[0].breath = 0; q.m.spend(q.m.p[0], 1); q.tick(1500); assert.equal(q.last('tired').on, 0, 'a real rest is much quicker'); assert.equal(q.last('tired').wind, undefined);
});

test('over a whole round punching with rhythm and pauses does clearly more than punching without any pause, at every speed', (t) => {
  const go = (gap, n, pause) => { const r = ring(t); r.m.till += 1e6; let d = 0, at = 0, c = 0; for (let k = 0; k < 5400; k++) { if (k * 10 >= at) { r.hit(0, c % 2 ? 'cross' : 'jab', { side: c % 2 ? 1 : -1 }); c++; at = k * 10 + (n && c % n === 0 ? pause : gap); } r.m.p[1].hp = 1e4; r.tick(10); } d = r.all('land').reduce((s, l) => s + (l.who ? 0 : l.dmg), 0); mock.timers.reset(); return d; };
  const good = go(500, 5, 2000), three = go(560, 3, 1200); for (const g of [200, 300, 450, 560, 700]) { const d = go(g); assert.ok(good > d * 1.15 && three > d * 1.04, `${g}: ${Math.round(d)} against ${Math.round(good)} and ${Math.round(three)}`); }
});

test('a step that is only the body going along with a punch: no breath, the punch goes on, a blow gets softer, and nobody can live on it', (t) => {
  const r = ring(t); r.hit(1, 'hook'); r.hit(0, 'cross'); const b = r.m.p[0].breath; r.me('dodge', { m: 'step', as: 'sway' }); assert.equal(r.m.p[0].breath, b); assert.ok(r.m.p[0].act, 'still punching, although something is coming'); r.tick(r.last('m').T + 40); r.me('dodge', { m: 'step', as: 'sway' }); assert.ok(r.m.p[0].breath >= b, 'right after it as well'); assert.equal(r.all('land')[0].who, 0); assert.equal(r.all('dodge').length, 0);
  const blow = (f) => { mock.timers.reset(); const q = ring(t); q.hit(1, 'hook'); const T = q.last('m').T; f?.(q, T); q.tick(T + 300); const l = q.all('land').find((x) => x.who === 1); return [l.res, l.dmg]; }, full = blow()[1];
  const swung = (q) => { q.m.p[0].rh.hit(1, Date.now()); q.me('dodge', { m: 'step', as: 'sway' }); }, [res, dmg] = blow(swung); assert.equal(res, 'hit', 'it takes something off, but it is no shield: it stops you like any other hit, or waving with the whole body would beat everybody'); assert.ok(dmg < full && dmg > full * (SOFT + 0.1), `${dmg} of ${full}`); assert.ok(SWUNG > SOFT && SWUNG < 1);
  { mock.timers.reset(); const q = ring(t); q.hit(1, 'hook'); swung(q); q.tick(q.last('m').T + 60); const l = q.last('land'); assert.deepEqual([l.by, l.stun > 500], ['sway', true]); } assert.equal(blow((q) => { q.me('guard', { on: true, ms: 300 }); q.tick(500); swung(q); })[0], 'block', 'fists that were up a moment ago still help more'); assert.equal(blow((q) => { q.me('dodge', { m: 'duck' }); swung(q); })[0], 'duck', 'a dodge that was meant stays one'); mock.timers.reset(); const q = ring(t); q.tick(SWAY + 100); const a = q.m.p[0].breath; q.me('dodge', { m: 'step', as: 'sway' }); assert.ok(q.m.p[0].breath < a, 'without a punch it is a step like any other');
});

test('a lesson is said twice in a match and then never again', () => { const T = new Told(); for (const want of [true, true, false, false]) { assert.equal(T.may('kick'), want); if (want) T.did('kick'); } assert.equal(T.may('jab'), true); });

test('lying about the time gains at most what a slow line would', (t) => {
  const r = ring(t); r.hit(0, 'hook'); r.tick(PUNCH.hook.wind + 5); r.you('dodge', { m: 'duck', at: Date.now() - 60000 }); r.tick(400); assert.notEqual(r.last('land').res, 'duck'); r.tick(1500);
  for (const at of [Infinity, NaN, '5', -1, 1e18, null, {}]) r.you('guard', { on: true, at }), r.you('guard', { on: false, at }), r.you('dodge', { m: 'duck', at }); assert.ok(Number.isFinite(r.m.p[1].lag) && r.m.p[1].lag <= 250); assert.ok(Number.isFinite(r.m.p[1].free));
});

test('250 ms away is still fair: an answer that was on time on your own screen counts', (t) => {
  const r = ring(t), D = 250; const late = (fn) => setTimeout(fn, D); for (let k = 0; k < 6; k++) { const at = Date.now(); late(() => r.you('guard', { on: k % 2 === 0, at })); r.tick(600); } if (r.m.p[1].guard) r.you('guard', { on: false }); r.tick(800); assert.ok(r.m.p[1].lag > 150, `${r.m.p[1].lag}`);
  r.hit(0, 'hook'); const T = r.last('m').T; r.tick(D + 380); /* they saw it a quarter of a second late and needed 380 ms */ const at = Date.now(); late(() => r.you('dodge', { m: 'duck', at })); r.tick(1300); assert.ok(D + 380 < T + 1); assert.ok(T >= CUE + 190, 'a slow line gets its time back'); assert.equal(r.last('land').res, 'duck');
});

test('an older page understands every word: only moves and results it knows, the rest comes beside them', (t) => {
  const r = ring(t); r.hit(0, 'upper'); r.tick(700); r.you('dodge', { m: 'step', as: 'back' }); assert.deepEqual([r.last('dodge').m, r.last('dodge').as], ['step', 'back']); r.tick(900); assert.deepEqual([r.last('land').res, r.last('land').as], ['step', 'back']); r.calm(); r.hit(0, 'hook'); r.tick(700); r.you('dodge', { m: 'lean' }); assert.deepEqual([r.last('dodge').m, r.last('dodge').as], ['step', 'lean']); r.tick(900); assert.deepEqual([r.last('land').res, r.last('land').soft], ['block', 1]); r.calm(); r.hit(0, 'hook'); r.tick(500); r.you('dodge', { m: 'turn' }); assert.deepEqual([r.last('guard').who, r.last('guard').on], [1, 1]); r.tick(1000); assert.equal(r.last('guard').on, 0, 'and lets go by itself');
});

test('styles are read from the look, and cannot be changed once it has begun', (t) => {
  assert.equal(STYLES.length, 6); const seen = new Set(); for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) seen.add(styleOf({ species: a, c2: b })); assert.equal(seen.size, 6); assert.ok(styleOf(undefined) >= 0); const r = ring(t); r.m.p[0].style = 2; r.me('style', { me: 4, foe: 1 }); assert.equal(r.m.p[0].style, 2); assert.equal(windOf('jab', { open: true }), 270);
});

test('two robots always finish, in a couple of minutes, and use everything', (t) => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 }); t.after(() => mock.timers.reset()); const N = 24, secs = [], seen = new Set(), wins = [0, 0];
  for (let n = 0; n < N; n++) { let end = null; const t0 = Date.now(), m = new Bout({ game: 'fight', now: Date.now, send: (i, x) => { if (x.t === 'end') end = x; if (x.t === 'ev') { seen.add(x.k); if (x.k === 'm') seen.add(x.m); if (x.k === 'land') seen.add(x.res); if (x.launch) seen.add('launch'); if (x.wall) seen.add('wall'); } } }); m.bot(0); m.bot(1); m.start(); while (!end && Date.now() - t0 < 4e5) mock.timers.tick(20); assert.ok(end, 'it ends'); secs.push((Date.now() - t0) / 1000); wins[end.winner]++; }
  secs.sort((a, b) => a - b); const mid = secs[N >> 1]; assert.ok(mid > 105 && mid < 200, `half of them last under ${mid} s`); assert.ok(secs[N - 1] < 235, `${secs[N - 1]}`); assert.ok(wins[0] > 1 && wins[1] > 1, `${wins}`); for (const k of [...Object.keys(PUNCH), ...Object.keys(DODGE), 'block', 'parry', 'counter', 'launch', 'wall', 'clash', 'power', 'charge', 'guard']) assert.ok(seen.has(k), `never saw ${k}`);
});

/** Punches at these times (ms after each other), hands one after the other unless told. */
function row(r, q, gaps, sides = (k) => (k % 2 ? -1 : 1), m = (k) => (k % 2 ? 'cross' : 'jab')) { gaps.forEach((g, k) => { r.tick(g); r.hit(q, m(k), { side: sides(k) }); }); }

test('left, right, left, right in a steady rhythm: every one arrives, they link, and the fifth is a big finish by itself', (t) => {
  for (const g of [360, 480, 560, 640, 780]) { const r = ring(t); r.m.p[1].hp = 1e3; row(r, 0, [0, g, g, g, g]); r.tick(900); const L = r.all('land').filter((l) => l.who === 0), M = r.all('m').filter((l) => l.who === 0); if (g >= 480) assert.equal(L.length, 5, `${g} ms: ${L.length}`); assert.equal(M.at(-1).fin, 1, `${g} ms`); assert.deepEqual([L.at(-1).fin, L.at(-1).wall], [1, 1]); const s = L.filter((l) => l.m === 'jab' && l.beat); assert.ok(L.at(-1).dmg > Math.max(...s.map((l) => l.dmg)) * 1.4); mock.timers.reset(); }
  const r = ring(t); row(r, 0, [0, 560, 560], undefined, (k) => ['jab', 'cross', 'hook'][k]); assert.equal(r.last('m').fin, 1, 'one, two, hook'); mock.timers.reset();
});

test('the rhythm forgives a camera, one hand and a punch nobody saw, but not waving', () => {
  const go = (gaps, side = (k) => (k % 2 ? -1 : 1)) => { const R = new Rhythm(); let t = 1000, n = 0; gaps.forEach((g, k) => { t += g; n = R.hit(side(k), t); }); return n; };
  assert.equal(go([0, 510, 620, 470, 600]), RHYTHM.end); assert.equal(go([0, 560, 560, 1120, 560], (k) => [1, -1, 1, 1, -1][k]), 4, 'one was missed'); assert.equal(go(Array(9).fill(560), () => 1), RHYTHM.end, 'one arm needs longer'); assert.ok(go(Array(4).fill(560), () => 1) < 3);
  assert.equal(go(Array(20).fill(200)), 0); assert.equal(go(Array(20).fill(300)), 0); assert.ok(go([0, 1500, 1500]) === 1); let s = 5, top = 0; const R = new Rhythm(); let at = 0; for (let k = 0; k < 400; k++) { s = (s * 16807) % 2147483647; at += 100 + s % 200; top = Math.max(top, R.hit(k % 2 ? 1 : -1, at)); } assert.ok(top < 3, `${top}`);
});

test('even a perfect rhythm needs a pause now and then', (t) => {
  const r = ring(t); r.m.p[1].hp = 1e5; row(r, 0, Array(40).fill(560)); assert.ok(r.all('m').slice(-20).filter((m) => m.small).length > 8); assert.equal(r.all('tired')[0].on, 1); r.tick(3500); assert.equal(r.last('tired').on, 0);
});

test('a straight punch into a long wind-up takes power away from it, and the big finish stops it', (t) => {
  const go = (n) => { const r = ring(t); r.m.p[0].swung = r.m.p[1].swung = Date.now(); r.hit(1, 'hook'); for (let k = 0; k < n; k++) { r.hit(0, 'jab', { side: 1 }); r.tick(585); r.m.p[1].hp = HP; /* or being behind would make their big one stronger */ } r.tick(1300); const mine = r.all('land').filter((l) => l.who === 0), b = r.all('land').find((l) => l.who === 1); mock.timers.reset(); return [mine, b]; };
  const [, none] = go(0), [a, one] = go(1); assert.deepEqual([a[0].steady, a[0].shook], [1, 1]); assert.ok(Math.abs(one.dmg - none.dmg * (1 - SHOOK)) < 0.11, `${one.dmg} ${none.dmg}`);
  const r = ring(t); row(r, 0, [0, 560, 560, 560]); r.tick(60); Object.assign(r.m.p[1], { stun: 0, air: 0, free: 0 }); r.hit(1, 'hook'); r.tick(500); r.hit(0, 'jab', { side: 1 }); r.tick(CUE + 300); const f = r.all('land').at(-1); assert.deepEqual([f.fin, f.res, f.broke], [1, 'caught', 1]); assert.ok(!r.all('land').some((l) => l.who === 1));
});

test('fists up or a dodge end the row, and a blocked finish leaves the puncher open', (t) => {
  const r = ring(t); r.you('guard', { on: true }); r.tick(500); row(r, 0, [0, 560, 560, 560, 560]); r.tick(700); assert.ok(!r.all('m').some((m) => m.fin)); r.you('guard', { on: false }); r.calm(); row(r, 0, [0, 560, 560, 560]); r.tick(400); Object.assign(r.m.p[1], { stun: 0, air: 0, g: 100, guard: false }); r.you('guard', { on: true }); r.tick(160); r.hit(0, 'jab', { side: 1 }); assert.equal(r.last('m').fin, 1); r.tick(500); const l = r.last('land'); assert.deepEqual([l.res, l.fin], ['block', 1]); assert.ok(l.stun > 400 && r.m.p[0].stun > Date.now());
});

test('a second punch never swallows the first one while its news is still on a slow line', (t) => {
  const r = ring(t); r.m.p[1].lag = 220; r.m.p[1].hp = 1e3; row(r, 0, [0, 660, 660], () => 1); r.tick(1200); assert.equal(r.all('land').filter((l) => l.who === 0).length, 3);
});

test('punching while you fly or while a scene is on: back on your feet sooner, and the next one pays it back', (t) => {
  const up = (n) => { const r = ring(t); r.hit(0, 'upper'); r.tick(PUNCH.upper.wind + 20); assert.equal(r.last('land').launch, 1); const t0 = Date.now(); for (let k = 0; k < n; k++) { r.hit(1, 'jab', { side: k % 2 ? 1 : -1 }); r.tick(300); } while (Date.now() < Math.max(r.m.p[1].stun, r.m.p[1].air)) r.tick(10); const ms = Date.now() - t0, f = r.m.p[1].fury; mock.timers.reset(); return [ms, f]; }, a = up(0), b = up(3); assert.ok(a[0] - b[0] > 300, `${a} ${b}`); assert.equal(b[1], 3);
  const r = ring(t); r.m.pause(2000); row(r, 1, [100, 500, 500, 500]); assert.equal(r.log[1].filter((x) => x.k === 'hold').at(-1).saved, 3); r.tick(2200); const l = r.all('land').find((x) => x.who === 1); assert.equal(l.saved, 3); assert.ok(l.dmg >= PUNCH.jab.dmg * (1 + FURY * 3) - 0.1); assert.equal(r.m.p[1].fury, 0); r.m.pause(2000); for (let k = 0; k < 150; k++) { r.hit(0, 'jab'); r.tick(10); } assert.ok(r.m.p[0].fury <= 3); assert.equal(FINISH.fin, true);
});

test('a burst and a short pause can go on for ever: only punching without any pause gets weak', (t) => {
  const go = (pause) => { const r = ring(t); r.m.p[1].hp = 1e5; r.m.till += 1e6; for (let k = 0; k < 14; k++) { row(r, 0, [pause, 560, 560, 560]); } const M = r.all('m'), n = M.filter((m) => m.small).length / M.length; mock.timers.reset(); return n; }; const a = go(2000), b = go(560); assert.ok(a < 0.15 && b > 0.6, `${a} ${b}`);
});

test('out of breath, somebody who boxes evenly still hits harder than somebody who waves, with one hand too', (t) => {
  const go = (gap, one) => { const r = ring(t); for (let i = 0; i < 6; i++) { Object.assign(r.m.p[0], { breath: 0, puffed: true, puffAt: Date.now() }); Object.assign(r.m.p[1], { hp: HP, stun: 0, safe: 0 }); r.hit(0, 'jab', { side: one || i % 2 ? 1 : -1 }); r.tick(gap); } r.tick(900); const l = r.last('land'); assert.equal(l.small, 1); mock.timers.reset(); return l.dmg; }, wave = go(200), box = go(560), one = go(560, true);
  assert.ok(box > wave * 1.5 && box < PUNCH.jab.dmg * 0.75, `${wave} ${box}`); assert.ok(one > wave, `${one}`);
});

test('a good block is saved for the next hit, once every time the fists come up', (t) => {
  const r = ring(t); r.you('guard', { on: true }); r.tick(400); r.hit(0, 'jab'); r.tick(600); assert.equal(r.last('land').res, 'block'); assert.equal(r.m.p[1].fury, 3); r.you('guard', { on: false }); r.m.p[1].swung = Date.now(); r.hit(1, 'cross'); r.tick(700); const l = r.last('land'); assert.deepEqual([l.who, l.saved], [1, 3]); assert.ok(l.dmg > PUNCH.cross.dmg * 1.6); r.you('guard', { on: true }); r.tick(700); r.hit(0, 'jab'); r.tick(900); r.m.p[1].fury = 0; r.hit(0, 'jab'); r.tick(900); assert.equal(r.last('land').res, 'block'); assert.equal(r.m.p[1].fury, 0, 'staying covered saves nothing more');
});

test('one quick cover helps fully every time, hiding wears the shield out until it bursts', (t) => {
  const r = ring(t); for (let k = 0; k < 6; k++) { r.calm(); r.m.p[1].g = 100; r.hit(0, 'cross'); r.tick(300); r.you('guard', { on: true }); r.tick(500); assert.equal(r.last('land').res, 'block'); r.you('guard', { on: false }); r.tick(1500); assert.equal(r.m.p[1].g, 100, 'whole again a moment after the hands come down'); }
  const n = r.all('land').length; r.you('guard', { on: true }); r.tick(1000); assert.equal(r.m.p[1].g, 100, 'the first second is free'); r.tick(1500); assert.ok(r.m.p[1].g < 80, `${r.m.p[1].g}`); r.tick(9000); assert.equal(r.m.p[1].g <= SHIELD.low, true); assert.ok(r.m.p[1].g > 0, 'it never bursts without a punch'); for (let k = 0; k < 3 && r.last('land').res !== 'break'; k++) { r.hit(0, 'jab'); r.tick(1000); } const l = r.last('land'); assert.equal(l.res, 'break'); assert.ok(l.dmg >= SHIELD.burst); assert.ok(r.all('land').length - n <= 3); assert.equal(r.m.p[1].g, 100, 'and a new one grows');
});

test('a poke from behind the shield does not end the hiding, hands down for a while does', (t) => {
  const r = ring(t); const poke = () => { r.hit(1, 'jab'); r.tick(150); r.you('guard', { on: true }); r.tick(750); }; r.you('guard', { on: true }); r.tick(1000); for (let k = 0; k < 4; k++) poke(); assert.ok(r.m.hides(r.m.p[1])); assert.ok(r.m.p[1].g < 90, `${r.m.p[1].g}`); r.you('guard', { on: false }); r.tick(1900); assert.ok(!r.m.hides(r.m.p[1])); r.tick(2500); assert.equal(r.m.p[1].g, 100);
});

test('covering in short turns with one punch in between is still hiding, a long rest is not, and nobody is called a hider for ever', (t) => {
  const r = ring(t); let worst = 100; for (let k = 0; k < 6; k++) { r.you('guard', { on: true }); r.tick(900); r.you('guard', { on: false }); r.tick(50); r.hit(1, 'cross'); r.tick(450); } assert.ok(r.m.hides(r.m.p[1])); r.you('guard', { on: true }); r.tick(600); worst = r.m.p[1].g; assert.ok(worst < 100, `${worst}`); r.tick(20000); assert.ok(r.m.p[1].hid <= SHIELD.most); r.you('guard', { on: false }); r.tick(3300); assert.equal(r.m.p[1].hid, 0); assert.equal(r.m.p[1].g, 100);
  r.calm(); r.you('guard', { on: true }); r.tick(900); r.you('guard', { on: false }); r.tick(1800); assert.equal(r.m.p[1].hid, 0, 'one cover against one attack is forgotten');
});

test('every message says what is still coming: a warning ends when the attack is broken off, and not because an earlier punch lands', (t) => {
  const a = (r) => r.log[0].filter((x) => x.s).at(-1).s.a; let r = ring(t); r.hit(1, 'hook'); const h = r.last('m'); assert.equal(a(r)[1], Math.round(h.at + h.T)); assert.equal(a(r)[0], 0); r.tick(300); r.you('dodge', { m: 'duck' }); r.hit(0, 'jab'); r.tick(100); assert.ok(a(r)[1] !== 0 || r.m.p[1].act === null, 'as the referee sees it'); mock.timers.reset();
  r = ring(t); r.hit(0, 'cross'); r.tick(60); r.hit(1, 'hook'); r.tick(100); r.you('dodge', { m: 'duck' }); assert.equal(a(r)[1], 0, 'they called it off to get away'); mock.timers.reset();
  r = ring(t); r.m.p[0].lag = 200; r.m.p[0].met = true; r.hit(1, 'jab'); r.tick(PUNCH.jab.wind + 40); r.hit(1, 'hook'); const k = r.last('m'); r.tick(200); const l = r.last('land'); assert.deepEqual([l.who, l.m], [1, 'jab']); assert.equal(l.s.a[1], Math.round(k.at + k.T), 'the hook is still coming');
});

test('hiding gives no extra hard first punch, its pokes do not stop a big one, and hitting the shield costs less breath', (t) => {
  const first = (hide) => { const r = ring(t); r.tick(2000); if (hide) { r.hit(1, 'jab'); r.tick(700); r.you('guard', { on: true }); r.tick(3000); } r.m.p[0].hp = HP; r.m.p[1].fury = 0; r.hit(1, 'cross'); r.tick(700); const d = r.last('land').dmg; mock.timers.reset(); return d; }; assert.ok(first(false) > first(true) * 1.3);
  const stop = (hide) => { const r = ring(t); r.m.p[1].hid = hide ? SHIELD.hide + 250 : 0; r.m.p[1].cover = Date.now(); r.hit(0, 'hook'); r.hit(1, 'cross'); r.tick(650); const l = r.all('land').find((x) => x.who === 1); mock.timers.reset(); return !!l.steady; }; assert.deepEqual([stop(false), stop(true)], [false, true]);
  const air = (hide) => { const r = ring(t); r.you('guard', { on: true }); r.tick(hide ? 2200 : 100); r.m.p[0].breath = 50; r.m.p[0].puffed = false; r.hit(0, 'jab'); r.tick(PUNCH.jab.wind + 30); assert.equal(r.last('land').res, 'block'); const b = r.m.p[0].breath; mock.timers.reset(); return b; }; assert.ok(air(true) > air(false) + SHIELD.air - 4, `${air(true)} ${air(false)}`);
});

test('hiding and poking no longer wins by itself against somebody who just boxes, and is not useless either', (t) => {
  let won = 0; const N = 60; /* it wins about one in ten of these: fewer matches would be a lottery */ for (let n = 0; n < N; n++) { const r = ring(t, { go: false }), m = r.m; let s = n * 13 + 5, na = 0, nb = 0, left = 0, side = 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; m.rand = rnd; m.setReady(0); m.setReady(1);
    for (let k = 0; k < 24000 && !r.end; k++) { const now = Date.now(); if (now >= na) { na = now + 1550; r.hit(0, 'cross'); } else if (k % 15 === 0 && now - (na - 1550) > 150) r.me('guard', { on: true }); if (now >= nb) { if (!left) left = 2 + Math.floor(rnd() * 4); side = -side; r.hit(1, side > 0 ? 'jab' : 'cross', { side }); left--; nb = now + (left ? 470 + rnd() * 190 : 900 + rnd() * 1000); } r.tick(10); }
    if (r.end?.winner === 0) won++; mock.timers.reset(); } assert.ok(won >= 1 && won <= N * 0.7, `${won} of ${N}`);
});

test('a line the server has measured cannot be claimed to be much longer, and an honest slow one loses nothing', (t) => {
  const go = (ms, back, age) => { const r = ring(t), p = r.m.p[1]; r.m.delay = (i) => (i ? ms : null); let at; for (let k = 0; k < 6; k++) { at = r.m.when(p, { at: Date.now() - back, age }, Date.now()); r.tick(100); } const got = [Date.now() - 100 - at, p.net]; mock.timers.reset(); return got; };
  const cap = 40 + ROOM; assert.deepEqual(go(80, 250, 0), [cap, cap], 'a liar on a quick line'); assert.deepEqual(go(80, 250), [cap, cap]); assert.deepEqual(go(80, 9e9, -9e9), [cap, cap]); assert.deepEqual(go(80, 200, 160), [200, 40], 'an honest camera'); for (const line of [20, 90, 150, 200]) assert.deepEqual(go(line * 2, line, 0), [line, line], 'an honest line'); for (const ms of [null, undefined, NaN, -5]) assert.deepEqual(go(ms, 200, 0), [200, 200], 'nobody has measured');
  const m = new Bout({ game: 'fight', send() {}, delay: (i) => 10 + i }); assert.equal(m.delay(1), 11); m.stop();
});
/** A whole match between two invented people who box in short bursts and look out for big ones. late: how long an arm and a camera need more than a finger on a key, slow: ms between two punches, lose: how many moves the camera misses. */
function match(seed, A, B) {
  let now = 1e6, n = 0, s = seed * 7919 + 1; const Q = [], real = [globalThis.setTimeout, Date.now], dice = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, U = (a, b) => a + (b - a) * dice(), after = (ms, f) => { Q.push({ t: now + Math.max(0, ms || 0), n: n++, f }); };
  globalThis.setTimeout = (f, ms) => after(ms, f); Date.now = () => now; let end = null; try {
    const P = [A, B].map((o) => ({ o, live: false, quiet: 0, was: 1, left: 0 })), m = new Bout({ game: 'fight', now: () => now, rand: dice, send: (i, x) => { if (x.t === 'end') end = x; else if (P[i].o) after(40, () => hear(i, x)); } });
    const did = (i, e) => { const { late, lose = 0 } = P[i].o; if (dice() < lose) return; after(late ? U(110, 210) : 0, () => { const at = now, age = late ? U(130, 210) : 0; after(age + 40, () => m.event(i, { ...e, at: Math.round(at), ...(late && { age: Math.round(age) }) })); }); }, hit = (i, k) => { P[i].was *= -1; did(i, { k: 'm', m: k || ['jab', 'cross', 'jab', 'cross', 'hook'][Math.floor(dice() * 5)], side: P[i].was }); };
    const box = (i) => { const p = P[i]; let d = U(780, 1820); if (p.live && now > p.quiet) { p.left ||= p.o.wave ? 1e9 : Math.floor(U(3, 6)); hit(i, p.o.mix ? ['jab', 'cross', 'hook', 'upper'][Math.floor(dice() * 4)] : p.o.wave && (p.was > 0 ? 'jab' : 'cross')); if (--p.left) d = U(p.o.slow * 0.85, p.o.slow * 1.15); } else p.left = 0; if (!end) after(d, () => box(i)); };
    const hear = (i, x) => { const p = P[i]; if (x.k === 'go') p.live = true; if (x.k === 'won') p.live = false; if (x.k === 'm' && x.who !== i && x.T > 700 && dice() < (p.o.wave ? 0 : 0.72)) { p.quiet = now + x.T + 100; after(U(480, 880), () => did(i, { k: 'dodge', m: dice() < 0.75 ? (PUNCH[x.m].best === 'jump' ? 'step' : PUNCH[x.m].best) : 'duck', side: 1 })); } };
    P.forEach((p, i) => { if (p.o) { m.setReady(i); after(U(0, 900), () => box(i)); } else m.bot(i); }); m.setReady(0); m.setReady(1);
    while (!end && Q.length && now < 1e6 + 9e5) { let k = 0; for (let i = 1; i < Q.length; i++) if (Q[i].t < Q[k].t || (Q[i].t === Q[k].t && Q[i].n < Q[k].n)) k = i; const e = Q.splice(k, 1)[0]; now = e.t; e.f(); } m.stop(); return end?.winner; } finally { [globalThis.setTimeout, Date.now] = real; }
}
const CAM = { late: true, slow: 590, lose: 0.14 }, KEYS = { slow: 405 }, wins = (A, B, n) => { let w = 0; for (let k = 0; k < n; k++) w += match(k + 1, k % 2 ? B : A, k % 2 ? A : B) === (k % 2) ? 1 : 0; return w / n; };
test('an arm in front of a camera and fingers on keys: equally good people win about equally often', () => { const w = wins(CAM, KEYS, 100); assert.ok(w > 0.38 && w < 0.62, `the camera wins ${Math.round(w * 100)}%`); });
test('punching steadily without ever pausing is no way to beat the robot, somebody who looks and pauses does', () => { const steady = wins({ slow: 450, wave: true }, null, 60), box = wins(CAM, null, 60); assert.ok(steady <= 0.45 && box > steady + 0.2, `${steady} ${box}`); });
test('swinging anything without a pause and without looking does not beat somebody in front of a camera who looks and pauses', () => { const w = wins({ slow: 350, wave: true, mix: true }, CAM, 100); assert.ok(w <= 0.5, `${w}`); });
test('whoever is behind hits harder, up to a limit, but tired arms and the robot do not', (t) => {
  const go = (hp, f = () => {}) => { const r = ring(t); Object.assign(r.m.p[0], { hp, swung: Date.now() }); f(r.m.p[0]); r.hit(0, 'cross'); r.tick(1200); const d = r.all('land')[0].dmg; mock.timers.reset(); return d; }, even = go(HP), most = 1 + COMEBACK.most;
  assert.ok(Math.abs(go(HP * 0.9) - even * (1 + 0.1 * COMEBACK.reach)) < 0.11); assert.ok(Math.abs(go(HP * 0.5) - even * most) < 0.11); assert.equal(go(HP * 0.5, (p) => { p.bot = true; }), even); const tired = (p) => Object.assign(p, { breath: 0, puffed: true, puffAt: Date.now() }); assert.equal(go(HP * 0.5, tired), go(HP, tired));
});
test('a plain punch counts from when it was made, a big one never comes sooner than its warning', (t) => { for (const [n, sooner] of [['jab', HEAD], ['hook', 0]]) { const T = [0, 200].map((ago) => { const r = ring(t); r.hit(0, n, { at: Date.now() - ago, age: ago }); const v = r.last('m').T - Math.round(r.m.p[0].net); mock.timers.reset(); return n === 'jab' ? r.last('m').T : v; }); assert.ok(Math.abs(T[0] - T[1] - sooner) < 2, `${n} ${T}`); } });
test('a sentence that a warning covers at once waits and comes back after it, one that was read does not', () => {
  const T = new Tips(), a = { t: 'a', secs: 2 }; assert.ok(T.say(a, 0, 0)); assert.equal(T.cover(90), true); assert.equal(T.next(1300).t, 'a'); assert.equal(T.next(1301), null); assert.ok(T.say(a, 2000, 0)); assert.equal(T.cover(2900), false); assert.equal(T.next(4000), null);
  assert.equal(T.say(a, 5000, 5080), false); assert.equal(T.next(6000).t, 'a'); assert.equal(T.say(a, 7000, 6500), false, 'the warning is up'); assert.equal(T.next(7000 + Tips.WAIT + 1), null, 'too old'); T.say(a, 9000, 9001); T.off(); assert.equal(T.next(9100), null);
});
