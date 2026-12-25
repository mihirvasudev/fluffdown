import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { Bout, PUNCH, HP, KI, AWAY, SLOW, UNHURRIED, PAUSE, FLIGHT, STUCK, SPRAWL, LAST, AHEAD, FALL, SHORTER, ENDINGS, PLAIN, CLASH_MS, EASY } from '../shared/bout.js';
import { PRIDE, FIGHT, climb, tooEasy } from '../shared/rivals.js';

/** You, and a rival on the step we say. The clock only moves when we say so, and the dice always show the same. */
function ring(t, pride = 0, { v = 2, go = true, rand = () => 0.5, bot = true, lead } = {}) {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e6 }); t.after(() => mock.timers.reset()); const log = [], R = { log, end: null };
  const m = R.m = new Bout({ game: 'fight', now: Date.now, rand, send: (i, x) => { if (i) return; log.push({ ...x, when: Date.now() }); if (x.t === 'end') R.end = x; } }); if (lead) m.lead = lead; R.tick = (ms) => { for (let k = 0; k < ms; k += 10) mock.timers.tick(10); };
  R.hit = (n = 'jab', x) => m.event(0, { k: 'm', m: n, side: 1, ...x }); R.foe = (n, x) => m.event(1, { k: 'm', m: n, side: 1, ...x }); R.all = (k) => log.filter((x) => x.k === k); R.last = (k) => R.all(k).at(-1); R.till = (k, ms = 20000) => { const n = R.all(k).length; for (let q = 0; q < ms && R.all(k).length === n; q += 10) mock.timers.tick(10); return R.all(k).length > n ? R.last(k) : null; };
  R.asleep = () => { m.think = () => {}; m.strut = () => {}; }; // he does only what we tell him
  if (bot) { m.bot(1, pride); m.event(0, { k: 'style', me: 0, foe: 1, ...(v && { v }) }); } else for (const i of [0, 1]) m.event(i, { k: 'style', me: i, foe: 1 - i, ...(v && { v }) });
  m.setReady(0); m.setReady(1); if (go) { R.till('go'); assert.ok(m.fight); } return R;
}

test('there is a row for every step of pride, and each is harder than the one before', () => {
  assert.equal(FIGHT.length, PRIDE.length); for (let i = 1; i < FIGHT.length; i++) { const a = FIGHT[i - 1], b = FIGHT[i]; assert.ok(b.lure < a.lure && b.bored > a.bored && b.trip <= a.trip && b.enjoy[0] < a.enjoy[0] && b.enjoy[1] < a.enjoy[1] && b.own < a.own && b.wait < a.wait && b.nerve >= a.nerve && b.sharp < a.sharp && b.hurt <= a.hurt && b.show <= a.show, `step ${i}`); }
  assert.ok(FIGHT.every((v) => v.enjoy[1] <= 1900 && v.lure >= 650)); assert.ok(FIGHT[0].plain && !FIGHT[1].plain);
});

test('without pride nothing of this happens: exactly the robot of today, for old pages', (t) => {
  for (const p of [null, 7, -1, 1.5, '0']) { const r = ring(t, p, { v: 0 }); r.tick(40000); for (const k of ['open', 'trip']) assert.equal(r.all(k).length, 0, `${p} ${k}`); assert.equal(r.m.vain(r.m.p[1]), null); mock.timers.reset(); }
});

test('at the first bell he is open, and both hear it with its length', (t) => { for (let p = 0; p < FIGHT.length; p++) { const r = ring(t, p), o = r.last('open'); assert.deepEqual([o.who, o.how, o.ms], [1, 'lure', FIGHT[p].lure]); assert.ok(o.when - r.last('go').when < 20); mock.timers.reset(); } });

test('whatever hits him while he is open throws him, the smallest punch too, and everybody knows for how long', (t) => {
  for (const x of ['jab', 'cross', 'kick', 'upper', 'tired']) { const r = ring(t, 0); r.asleep(); r.m.p[0].x = -1; r.m.p[1].x = 1; if (x === 'tired') { r.m.p[0].breath = 0; r.m.p[0].puffed = true; } r.hit(x === 'tired' ? 'jab' : x); const l = r.till('land', 1600); assert.ok(l && ['hit', 'caught', 'counter'].includes(l.res), `${x} ${l?.res}`); assert.deepEqual([l.open, l.wall, l.stun >= FLIGHT], ['lure', 1, true], x); assert.ok(HP - r.m.p[1].hp >= FIGHT[0].hurt); assert.equal(r.all('trip').length, 0); const hp = r.m.p[1].hp; r.hit('cross'); r.tick(800); assert.equal(r.m.p[1].hp, hp, 'nobody can hit him meanwhile'); r.tick(FLIGHT); assert.equal(r.all('trip').length, 0, 'and that was that'); mock.timers.reset(); }
});

test('a guard or a dodge does not help him while he is open, and a punch that left in time still counts', (t) => {
  const r = ring(t, 0); r.asleep(); r.tick(FIGHT[0].lure - 150); r.hit('cross'); const l = r.till('land', 1500); assert.equal(l.open, 'lure'); assert.equal(r.all('trip').length, 0);
});

test('nobody comes: he goes down alone, and lying there he can still be thrown', (t) => {
  const r = ring(t, 0); r.asleep(); const o = r.last('trip') || r.till('trip', 4000); assert.deepEqual([o.who, o.how, o.ms], [1, 'lure', SPRAWL]); assert.ok(o.when - r.last('open').when >= FIGHT[0].lure); assert.equal(r.m.p[1].hp, HP - o.dmg); assert.ok(o.dmg >= FIGHT[0].trip); r.hit('jab'); const l = r.till('land', 900); assert.deepEqual([l.open, l.wall], ['trip', 1]);
});

test('he is down within four seconds after the first bell at every step, whether somebody taps or not', (t) => { for (let p = 0; p < FIGHT.length; p++) { const r = ring(t, p), x = r.till('trip', 4000); assert.ok(x && x.when - r.last('go').when <= 4000, `step ${p}`); mock.timers.reset(); } });

test('after a while without a hit he is open again, sooner on the lower steps', (t) => { const at = FIGHT.map((V, p) => { const r = ring(t, p); r.m.think = () => {}; r.till('trip', 4000); const z = r.last('trip').when; r.m.p[0].did = 1e12; const o = r.till('open', 40000); mock.timers.reset(); return o.when - z; }); for (let i = 1; i < at.length; i++) assert.ok(at[i] > at[i - 1], String(at)); });

test('after a good hit of his he is open, a little longer than you need to get up', (t) => {
  const r = ring(t, 0, { rand: () => 0.3 }); r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 100); r.m.p[0].x = -1; r.m.p[1].x = 1; r.foe('hook'); r.till('land', 2000); assert.equal(r.last('land').res, 'hit'); const o = r.till('open', 1500); assert.deepEqual([o.how, o.who], ['enjoy', 1]); const up = r.m.p[0].stun; assert.ok(o.when + o.ms >= up + FIGHT[0].enjoy[1] - 350, 'there is time to hit him'); r.tick(Math.max(0, up - Date.now()) + 60); r.hit('jab'); assert.equal(r.till('land', 1200).open, 'enjoy');
});

test('well ahead, his own giant thing can fail', (t) => {
  const r = ring(t, 2, { rand: () => 0.1 }); r.m.strut = () => {}; const think = r.m.think; r.m.think = () => {}; r.till('trip', 4000); r.tick(SPRAWL + 200); r.m.p[0].hp = r.m.p[1].hp - AHEAD - 10; r.m.p[1].ki = 80; r.m.think = think; r.m.p[0].did = Date.now(); r.m.away = () => false; r.m.began = -1e9; const o = r.till('open', 9000); assert.equal(o.how, 'own'); const x = r.till('trip', 3000); assert.deepEqual([x.how, x.who], ['own', 1]); assert.ok(x.dmg >= FALL.dmg);
});

const dice = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, whole = (r) => { for (let i = 0; i < 400 && !r.end; i++) r.tick(1000); assert.ok(r.end, 'it ends'); };
test('at the first steps nobody who does nothing is hit: after four seconds he stops fighting, and in the end he loses', (t) => {
  for (const p of [0, 1]) { const r = ring(t, p, { rand: dice() }); whole(r); assert.equal(r.end.winner, 0); const n = r.all('land').filter((x) => x.who === 1 && x.dmg > 0).length; assert.ok(n <= 2, `step ${p}: hit ${n} times`); const l = r.all('trip'); assert.ok(l.length > 5 && l.length <= 2 * 6, `step ${p}: ${l.length} times`); if (!p) { const w = r.last('won').when, z = r.all('won')[0].when, how = (a, b) => l.filter((x) => x.when > a && x.when < b).map((x) => x.how); assert.deepEqual(how(0, z), ['lure', 'own', 'lure', 'own', 'lure'], 'two numbers in turn'); assert.deepEqual(how(z, w).slice(0, 3), ['own', 'lure', 'own'], 'and the second round begins with the other one'); } mock.timers.reset(); }
  assert.ok(AWAY === 4000 && PAUSE < AWAY);
});

test('on the higher steps he fights again after a number or two: doing nothing does not beat him', (t) => {
  for (const p of [2, 3, 4, 5]) for (const seed of [7, 8, 9]) { const r = ring(t, p, { rand: dice(seed) }); whole(r); assert.equal(r.end.winner, 1, `step ${p}`); assert.ok(r.all('land').some((x) => x.who === 1 && x.dmg > 0)); mock.timers.reset(); }
  const r = ring(t, 2), [me, him] = r.m.p, V = FIGHT[2]; r.asleep(); r.m.react = () => {}; r.till('trip', 4000); r.tick(SPRAWL + AWAY); assert.ok(r.m.away(me, Date.now())); him.alone = V.show; assert.ok(!r.m.away(me, Date.now())); r.hit('jab'); assert.equal(r.till('land', 1500).res, 'hit'); r.tick(AWAY + 100); assert.ok(r.m.away(me, Date.now()), 'every hit makes him forget how many it were');
});

test('for somebody who takes their time he is open longer, and the page hears how long', (t) => {
  for (const [gap, ms] of [[SLOW + 500, UNHURRIED], [SLOW - 500, FIGHT[3].lure]]) { const r = ring(t, 3); r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 100); r.hit('jab'); r.tick(gap); r.hit('jab'); r.tick(1500); r.m.p[1].stun = 0; r.m.lure(r.m.p[1]); assert.equal(r.last('open').ms, ms); mock.timers.reset(); }
  assert.ok(FIGHT[0].lure <= UNHURRIED);
});

test('when he has beaten himself everybody sees how, and only then the round is over', (t) => {
  for (const how of ['lure', 'own', 'back']) {
    const r = ring(t, 0), him = r.m.p[1]; r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 50); him.hp = 4; if (how === 'back') r.m.falls(him); else r.m[how](him);
    const x = r.till(how === 'back' ? 'back' : 'trip', 4000); assert.equal(x.s.hp[1], 0, how); assert.equal(r.all('won').length, 0); const w = r.till('won', 3000); assert.ok(w && Math.abs(w.when - x.when - LAST) <= 20, `${how} ${w?.when - x.when}`); assert.equal(w.who, 0); assert.ok(w.end >= 0 && !w.time, 'and it is a K.O. like any other'); mock.timers.reset();
  }
  const r = ring(t, 0), him = r.m.p[1]; r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 50); him.hp = 4; r.m.lure(him); r.till('trip', 4000); r.m.till = Date.now() + 300; const w = r.till('won', 1200); assert.ok(w && !w.time && w.end >= 0, 'the bell does not take it away from him'); r.tick(LAST + 200); assert.equal(r.all('won').length, 1);
});

test('the first blow of a match never comes in the first eight seconds for a newcomer, and sooner the prouder he is', (t) => {
  for (const p of [0, 2, 5]) { let seed = 11; const r = ring(t, p, { rand: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } }); const go = r.last('go').when; r.m.strut = () => {}; for (let i = 0; i < 300 && !r.all('m').some((x) => x.who === 1); i++) { r.m.p[0].did = Date.now(); r.tick(100); } const a = r.all('m').find((x) => x.who === 1); assert.ok(a.when - go >= FIGHT[p].wait, `${p}`); if (!p) assert.ok(a.when + a.T - go >= 8000); mock.timers.reset(); }
});

test('while he is open he does not strike back either, even when he has fended off a punch or sees a beam', (t) => {
  const r = ring(t, 0, { rand: () => 0.05 }), him = r.m.p[1]; r.m.think = () => {}; r.m.strut = () => {}; him.open = null; r.m.react(him, { t: 'ev', k: 'land', who: 0, m: 'jab', res: 'block' }); him.ki = KI; r.m.react(him, { t: 'ev', k: 'm', who: 0, m: 'blast', T: 700 }); r.tick(1500); assert.equal(r.all('m').filter((x) => x.who === 1).length, 0);
  r.m.began = Date.now() - FIGHT[0].wait; him.open = null; him.stun = 0; r.m.react(him, { t: 'ev', k: 'land', who: 0, m: 'jab', res: 'block' }); r.tick(700); assert.ok(r.all('m').some((x) => x.who === 1)); // after that he does
});

test('for a beginner one step to the side is the answer to every big one', (t) => {
  for (const [a, b] of Object.entries(PLAIN)) assert.ok(!PUNCH[a].beat.includes('step') && PUNCH[b].beat.includes('step')); let seed = 5; const r = ring(t, 0, { rand: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } }); r.m.strut = () => {}; for (let i = 0; i < 900 && !r.end; i++) { r.m.p[0].did = Date.now(); r.m.p[0].hp = HP; r.m.p[1].hp = HP; r.tick(100); } const l = r.all('m').filter((x) => x.who === 1); assert.ok(l.length > 12); assert.ok(l.every((x) => PUNCH[x.m].beat.includes('step')), [...new Set(l.map((x) => x.m))].join(' '));
});

test('a giant thing that hits nobody comes back: always onto him, whoever threw it, and the page knows at once whom to watch', (t) => {
  for (const by of [0, 1]) { const r = ring(t, 0); r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 1500); r.m.p[by].ki = KI; r.m.event(by, { k: 'm', m: 'final', side: 1 }); r.tick(r.last('m').T - 300); r.m.event(1 - by, { k: 'dodge', m: 'step' }); const l = r.till('land', 900); assert.equal(l.res, 'step'); assert.equal(l.up, 1); const hp = r.m.p[1].hp, b = r.till('back', 3000); assert.deepEqual([b.who, b.by, b.dmg, b.ms], [1, by, FALL.dmg, FALL.ms]); assert.ok(Math.abs(b.when - l.when - FALL.later) < 30); assert.equal(r.m.p[1].hp, hp - FALL.dmg); mock.timers.reset(); }
});

test('between two people it is only a picture: onto whoever threw it, and it costs nothing', (t) => {
  const r = ring(t, null, { bot: false }); r.m.p[0].ki = KI; r.hit('final'); r.tick(r.last('m').T - 300); r.m.event(1, { k: 'dodge', m: 'step' }); assert.equal(r.till('land', 900).up, 0); const b = r.till('back', 2000); assert.deepEqual([b.who, b.by, b.dmg], [0, 0, 0]); assert.deepEqual(r.m.p.map((p) => p.hp), [HP, HP]); assert.ok(r.m.p[0].stun <= Date.now() + 600); for (const k of ['open', 'trip']) assert.equal(r.all(k).length, 0);
});

test('the same scene is long once and then short, and both pages hear how long. With an old page it is always as long as it was', (t) => {
  for (const v of [2, 0]) { const r = ring(t, null, { bot: false, v }); assert.deepEqual([0, 1, 2, 3].map(() => r.m.brief('power')), v ? [2100, 1200, 700, 700] : [2100, 2100, 2100, 2100]); assert.deepEqual([0, 1, 2, 3].map(() => r.m.brief('clash')[1]), v ? [CLASH_MS, 1200, 700, 700] : Array(4).fill(CLASH_MS)); mock.timers.reset(); }
  const r = ring(t, null, { bot: false }); for (const ms of [2100, 1200]) { const p = r.m.p[ms === 2100 ? 1 : 0]; p.hp = 1; r.m.fight = true; r.m.rise(p); assert.equal(r.last('power').ms, ms); r.tick(ms + 50); assert.ok(r.m.fight, 'and then it goes on'); } assert.equal(SHORTER.power[0], 2100);
});

test('no second wind begins while somebody is thrown', (t) => {
  const r = ring(t, 0); r.asleep(); r.m.p[1].hp = 52; r.hit('cross'); const l = r.till('land', 1200); assert.equal(l.open, 'lure'); const p = r.till('power', 4000); assert.ok(p.when - l.when >= FLIGHT - 60, String(p.when - l.when));
  mock.timers.reset(); const q = ring(t, 0); q.asleep(); q.m.p[1].hp = 5; q.hit('cross'); const w = q.till('won', 1200); assert.equal(w.who, 0, 'but a K.O. is a K.O. at once');
});

test('against a rival breath costs half, between people as much as ever', (t) => { const use = (r) => { r.asleep(); const b = r.m.p[0].breath; r.hit('cross'); return b - r.m.p[0].breath; }, a = use(ring(t, 0)); mock.timers.reset(); const b = use(ring(t, null)); mock.timers.reset(); assert.ok(Math.abs(a - b * EASY) < 0.01, `${a} ${b}`); });

test('thrown by him you are back sooner than he would be, and nobody hits you meanwhile', (t) => {
  const r = ring(t, 0); r.asleep(); r.till('trip', 4000); r.tick(SPRAWL + 1500); r.m.p[1].ki = 60; r.foe('blast'); const l = r.till('land', 2000); assert.deepEqual([l.wall, l.stun], [1, STUCK]); assert.ok(r.m.p[0].safe >= Date.now() + STUCK - 50); assert.ok(STUCK < FLIGHT);
});

test('the endings are dealt like cards, and only a K.O. has one', (t) => {
  const r = ring(t, null, { bot: false }), m = r.m, seen = []; m.bell = () => { m.fight = true; }; m.end = () => {}; for (let i = 0; i < ENDINGS * 3; i++) { m.p[0].score = 0; m.won(0, { m: 'jab' }); seen.push(r.last('won').end); } for (let i = 0; i < 3; i++) assert.equal(new Set(seen.slice(i * ENDINGS, (i + 1) * ENDINGS)).size, ENDINGS, seen.join(' ')); m.won(0, { time: 1 }); assert.equal(r.last('won').end, undefined);
});

test('a rematch begins at once: fists may fly within three seconds after both are ready', (t) => {
  const r = ring(t, 0, { go: false, lead: 2000 }), z = Date.now(), g = r.till('go', 6000); assert.ok(g.when - z <= 2050, String(g.when - z)); assert.equal(r.all('round').length, 1); r.hit('jab'); assert.ok(r.till('land', 1000).when - z < 3000); mock.timers.reset(); const s = ring(t, null, { go: false }), y = Date.now(); assert.ok(s.till('go', 9000).when - y >= 6000, 'and the first one has its entrance');
});

test('on the higher steps the first bell rings sooner, and the page hears the right moment beforehand', (t) => {
  const r = ring(t, 0, { go: false }), z = Date.now(), bell = r.log.find((x) => x.t === 'start').go, g = r.till('go', 9000).when; assert.ok(Math.abs(g - bell) <= 20, `${g - bell}`); assert.ok(g - z > 4500 && g - z < 5200, String(g - z)); assert.equal(r.last('round').ms, 1200); assert.equal(r.last('open').how, 'lure');
  r.m.p[1].hp = 1; for (let k = 0; k < 20 && !r.all('won').length; k++) { r.hit('jab'); r.tick(1000); } r.till('round'); assert.equal(r.last('round').n, 2); assert.equal(r.last('round').ms, 2600, 'the second round has its night'); // the second round
});

/** A person in front of it: gap between two taps, how often the pause, how often they see that he is open. */
function career(P, n, rnd) {
  let step = 0; const out = []; for (let i = 0; i < n; i++) {
    let now = 0, id = 0; const q = [], at = (ms, fn) => { const e = [now + Math.max(0, ms), ++id, fn]; let k = q.length; while (k && q[k - 1][0] > e[0]) k--; q.splice(k, 0, e); }; let end = null; const m = new Bout({ game: 'fight', now: () => now, rand: rnd, send: (w, x) => { if (w) return; if (x.t === 'end') end = x; if (x.k === 'open' && rnd() < P.bait) at(P.late * (0.7 + rnd() * 0.6), () => m.event(0, { k: 'm', m: 'cross', side: 1 })); } });
    m.after = (ms, fn) => at(ms, () => m.over || fn()); m.stop = () => { m.over = true; }; m.bot(1, step); m.event(0, { k: 'style', me: 0, foe: 1, v: 2 }); m.setReady(0); m.setReady(1); let k = 0; const go = () => { if (m.fight) { if (m.clash) m.event(0, { k: 'pump' }); else m.event(0, { k: 'm', m: rnd() < 0.15 ? 'kick' : k++ % 2 ? 'cross' : 'jab', side: k % 2 ? 1 : -1 }); } at(k % P.burst ? P.gap * (0.7 + rnd() * 0.6) : P.rest, go); }; at(8000, go);
    while (!end && q.length) { const e = q.shift(); now = e[0]; e[2](); } const won = end.winner === 0; out.push(won); step = climb(step, won, tooEasy('fight', end.scores[1]));
  } return out;
}
test('first matches are won, and later on everybody wins some and loses some', () => {
  let s = 99; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, who = { newcomer: { gap: 620, burst: 4, rest: 1200, late: 950, bait: 0.4 }, slow: { gap: 1300, burst: 2, rest: 2200, late: 1000, bait: 0.3 }, quick: { gap: 330, burst: 8, rest: 800, late: 600, bait: 0.6 } };
  for (const [k, P] of Object.entries(who)) { const l = Array.from({ length: 24 }, () => career(P, 8, rnd)), part = (a, b) => { const x = l.flatMap((q) => q.slice(a, b)); return x.filter(Boolean).length / x.length; }; assert.ok(part(0, 1) >= 0.85, `${k} first ${part(0, 1)}`); const late = part(3, 8); assert.ok(late > 0.45 && late < 0.88, `${k} later ${late}`); }
});
