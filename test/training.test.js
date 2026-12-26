import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, SHORT, HINT, GIVE, MOST, HELP, PRAISE, END, Course, Eye, LOST, words, tip, CHEERS, wrap, aside, ahead, spot, stage, Lab, Spar, SWING, seen, isTaught } from '../shared/training.js';
import { blocked, clear } from '../shared/fair.js';
import { SKULL } from '../shared/head.js';
import { HP } from '../shared/bout.js';
void SKULL;
const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), WAYS = { zombies: ['cam', 'touch', 'key'], blast: ['cam', 'touch', 'key'], fight: ['body', 'touch', 'key'] };
/** Plays a course with somebody who does the right thing `after` seconds into every go. Infinity: never. */
function play(c, after) { const log = [], dt = 0.05; let t = 0, since = 0, had = -1, step = -1; log.push(...c.begin()); while (c.state !== 'over' && t < 200) { t += dt; since += dt; if (c.i !== step || c.have !== had) { step = c.i; had = c.have; since = 0; } if (c.state === 'try' && since >= after) c.good(); log.push(...c.tick(dt)); } return { t, log }; }

test('the plans teach what was asked, in that order', () => {
  assert.deepEqual(PLAN.zombies.map((s) => s[0]), ['look', 'hand', 'walk', 'punch', 'magic']); assert.deepEqual(PLAN.blast.map((s) => s[0]), ['look', 'hand', 'walk']); assert.deepEqual(PLAN.fight.map((s) => s[0]), ['box', 'block', 'dodge', 'kick', 'blast']);
  for (const g of Object.keys(PLAN)) { assert.ok(SHORT[g].length <= 3); for (const [id] of SHORT[g]) assert.ok(PLAN[g].some((s) => s[0] === id)); } assert.ok(isTaught('fight') && !isTaught('dance') && !isTaught('toString'));
});
test('somebody who gets it is through in half a minute', () => { for (const g of Object.keys(PLAN)) { const { t } = play(new Course(g), 2.2); assert.ok(t < 36, `${g} took ${t}`); } assert.ok(play(new Course('zombies', true), 2).t < 16); });
test('somebody who does nothing at all is never stuck', () => {
  for (const g of Object.keys(PLAN)) { const c = new Course(g), { t, log } = play(c, Infinity), n = PLAN[g].length; assert.equal(c.state, 'over'); assert.equal(c.helped, n); assert.ok(t < n * (GIVE + HELP + PRAISE + 0.3) + END + 0.5); assert.equal(log.filter((e) => e === 'hint').length, n); assert.equal(log.filter((e) => e === 'help').length, n); assert.equal(log.at(-1), 'over'); }
});
test('the hint comes after four seconds, the help after nine, and no step outstays its welcome', () => {
  const c = new Course('zombies'); c.begin(); let t = 0; const at = {}; while (!at.help) { t += 0.05; for (const e of c.tick(0.05)) at[e] ??= t; } assert.ok(Math.abs(at.hint - HINT) < 0.1 && Math.abs(at.help - GIVE) < 0.1);
  const slow = new Course('zombies'); slow.begin(); let all = 0; slow.good; while (slow.state === 'try') { slow.tick(0.05); all += 0.05; if (slow.t > 7 && slow.have < 1) slow.good(); } assert.ok(all <= MOST + 0.1 && slow.i === 0);
});
test('two misses bring the hint at once', () => { const c = new Course('fight'); c.begin(); c.tick(0.5); c.bad(); assert.deepEqual(c.tick(0.05), []); c.bad(); assert.deepEqual(c.tick(0.05), ['hint']); });
test('doing it yourself while it is being shown counts as yours', () => { const c = new Course('zombies'); c.begin(); while (c.state !== 'help') c.tick(0.1); assert.equal(c.good(), 'more'); assert.equal(c.state, 'try'); assert.equal(c.good(), 'clear'); assert.equal(c.helped, 0); assert.equal(c.good(), ''); });
test('a step can be left out, and skipping ends it', () => { const c = new Course('fight'); c.begin(); while (c.id !== 'kick') { c.good(); c.tick(0.5); c.tick(0.6); } assert.deepEqual(c.pass(), ['try']); assert.equal(c.id, 'blast'); c.skip(); assert.equal(c.state, 'over'); assert.ok(c.skipped); assert.deepEqual(c.tick(1), []); });

test('it notices how somebody plays, and never flickers', () => {
  const e = new Eye(true); assert.equal(e.way, 'touch'); assert.equal(e.see(0.1, true, 'cam'), false); for (let i = 0; i < 5; i++) e.see(0.1, true, 'cam'); assert.equal(e.way, 'cam'); e.see(0.2, true, ''); assert.equal(e.way, 'cam'); e.tap('touch'); assert.equal(e.see(0.02, true, 'cam'), true); assert.equal(e.way, 'touch');
  for (let i = 0; i < 70; i++) e.see(0.1, true, 'cam'); assert.equal(e.way, 'cam'); let n = 0; while (!e.lost) { e.see(0.1, true, ''); n += 0.1; } assert.ok(Math.abs(n - LOST) < 0.3); for (let i = 0; i < 5; i++) e.see(0.1, true, ''); assert.equal(e.way, 'touch'); for (let i = 0; i < 5; i++) e.see(0.1, true, 'cam'); assert.ok(e.way === 'cam' && !e.lost); for (let i = 0; i < 5; i++) e.see(0.1, false, ''); assert.equal(e.way, 'touch');
});

const short = (s, w) => { assert.ok(s.trim().split(/\s+/).length <= 4, `${w}: ${s}`); assert.ok(s.length <= 22, `${w}: ${s}`); assert.ok(!/[—']/.test(s), s); };
test('never more than four words', () => {
  for (const g of Object.keys(PLAN)) for (const [id] of PLAN[g]) { short(CHEERS[id], id); for (const w of WAYS[g]) for (const d of [1, -1]) for (const k of [0, 1]) { const s = words(id, w, d, k); assert.ok(s, `${id} ${w}`); short(s, `${id} ${w}`); } }
});
test('the mirror says what is wrong, in words of the same size', () => {
  const s = (o) => ({ dark: false, face: 0.2, turn: 0, lean: 0, dir: 1, hands: [], both: false, body: false, ...o }); assert.equal(tip('look', 'cam', s({ face: 0, dark: true })), 'More light!'); assert.equal(tip('look', 'cam', s({ face: 0.05 })), 'Come closer!'); assert.equal(tip('look', 'cam', s({ turn: -0.4 })), 'Other way!'); assert.equal(tip('hand', 'cam', s({ hands: [{ y: -4 }] })), 'Hand higher!'); assert.equal(tip('magic', 'cam', s({ hands: [{ y: 0 }] })), 'Show both hands!'); assert.equal(tip('box', 'body', s()), 'Where are you?'); assert.equal(tip('punch', 'cam', s({ left: true })), 'Back a bit!'); assert.equal(tip('punch', 'cam', s({ hands: [{ y: 0 }] })), 'Punch faster!'); assert.equal(tip('box', 'body', s({ body: true, left: true })), 'Back a bit!'); assert.equal(tip('look', 'touch', s()), '');
  for (const [g, l] of Object.entries(WAYS)) for (const [id] of PLAN[g]) for (const w of l) for (const f of [0, 0.05, 0.2, 0.9]) for (const h of [[], [{ y: 0 }], [{ y: -5 }, { y: 0 }]]) for (const b of [true, false]) { const t = tip(id, w, s({ face: f, hands: h, body: b, dark: !f })); if (t) short(t, id); }
});

test('the magic lesson teaches the push, which also works with something in the pocket', () => {
  assert.equal(words('magic', 'cam'), 'Push both hands!'); const s = { dark: false, face: 0.2, turn: 0, lean: 0, dir: 1, both: false, body: false }; assert.equal(tip('magic', 'cam', { ...s, hands: [{ y: 0 }, { y: 0 }] }), 'Push faster!');
});

test('things are put where you can see them and walk to them', () => {
  for (const open of [[false, false], [true, true]]) { const t0 = performance.now(), p = stage(open); assert.ok(performance.now() - t0 < 400, 'too slow'); assert.ok(!blocked(p.x, p.z, 0.6, open)); for (const o of [-0.5, 0, 0.5]) { const [x, z, d] = spot(p, p.yaw + o, 5, open); assert.ok(d > 4, `only ${d}`); assert.ok(!blocked(x, z, 0.5, open) && clear(p.x, p.z, x, z, open)); } }
  assert.ok(aside(0.37) > 0.37 && aside(0.37) < 0.7); assert.ok(aside(1.3) <= 1.12); assert.ok(Math.abs(wrap(7)) <= Math.PI); assert.deepEqual(ahead({ x: 1, z: 1 }, 0, 2).map(Math.round), [1, -1]);
});

test('the practice fairground: quick start, nobody gets hurt, a punch sends it flying, magic clears the lot', async () => {
  const log = [], R = new Lab({ game: 'zombies', send: (i, m) => !i && log.push(m), now: () => performance.now() }); try {
    R.setReady(0); assert.equal(log[0].t, 'start'); assert.ok(log[0].at <= performance.now()); const p = R.p[0], s = stage([false, false]); R.stand(p, [s.x, s.z]); R.put(0, ...spot(s, s.yaw, 3), 1.6); await sleep(1500); assert.equal(R.mon.size, 1, 'no waves, one monster'); assert.equal(p.hp, p.max); const e = (k) => R.event(0, k);
    e({ k: 'f', a: s.yaw, h: [[[...R.mon.keys()][0], 0]] }); assert.equal(R.mon.size, 1, 'blasters are off'); e({ k: 'p', m: 'jab', s: 1, a: s.yaw }); assert.equal(R.mon.size, 0, 'one punch'); assert.ok(log.some((m) => m.k === 'die'));
    for (let i = -2; i < 3; i++) R.put(0, ...spot(s, s.yaw + i * 0.15, 5), 0.8); e({ k: 'c', i: 0, a: s.yaw }); assert.ok(!log.some((m) => m.k === 'cast'), 'no magic before its turn'); R.spells = true; e({ k: 'c', i: 2, a: s.yaw }); assert.ok(log.some((m) => m.k === 'cast')); await sleep(1100); assert.equal(R.mon.size, 0); assert.ok(!R.over); } finally { R.stop(); }
});
test('the practice ring: slow swings that wait for you, and nobody ever loses', async () => {
  const log = [], R = new Spar({ game: 'fight', send: (i, m) => !i && log.push(m), now: () => performance.now() }), last = () => log.filter((m) => m.k === 'land').at(-1); R.p[1].bot = true; try {
    R.setReady(0); R.ring(); assert.ok(log.some((m) => m.k === 'go')); const e = (k) => R.event(0, k); e({ k: 'm', m: 'jab', side: 1 }); await sleep(700); assert.equal(last().res, 'hit'); assert.equal(R.p[1].hp, HP);
    await sleep(900); assert.ok(R.swing('block')); assert.ok(!R.swing('block'), 'one at a time'); const w = log.at(-1); assert.ok(w.T >= 2500 && w.best === 'block'); e({ k: 'guard', on: true, fresh: true }); await sleep(450); assert.ok(['block', 'parry'].includes(last().res), last().res); e({ k: 'guard', on: false });
    await sleep(1100); assert.ok(R.swing('dodge')); e({ k: 'dodge', m: 'step', side: 1 }); await sleep(260); assert.equal(last().res, 'step'); await sleep(700); R.p[0].ki = 20; e({ k: 'charge', on: true }); await sleep(1300); assert.ok(R.p[0].ki >= 40, `${R.p[0].ki}`); e({ k: 'charge', on: false }); e({ k: 'm', m: 'blast', side: 1 }); await sleep(1300); assert.equal(last().m, 'blast'); assert.equal(R.p[1].hp, HP); assert.ok(!R.over && R.fight); } finally { R.stop(); }
});
test('swings are slow enough to read', () => { for (const s of Object.values(SWING)) assert.ok(s.ms >= 2500 && s.ms < GIVE * 1000); });
test('it runs by itself only the first time', () => { assert.ok(seen.needed('zombies')); assert.ok(!seen.needed('dance')); seen.done('zombies'); assert.ok(!seen.needed('zombies') && seen.needed('blast')); seen.reset('zombies'); assert.ok(seen.needed('zombies')); });

test('a friend who is ready makes the rest of the lesson short, but never takes away the step you are in', () => {
  for (const g of Object.keys(PLAN)) { const c = new Course(g); c.begin(); const first = c.id, n = c.n; assert.ok(c.hurry(g)); assert.equal(c.id, first); assert.equal(c.n, n); assert.ok(!c.hurry(g)); let k = 0; while (c.state !== 'over' && k++ < 4000) { c.good(); c.tick(0.05); } assert.equal(c.state, 'over'); assert.ok(c.plan.slice(1).every((p) => SHORT[g].some(([id, m]) => id === p.id && p.n <= m))); }
  const c = new Course('zombies'); c.begin(); while (c.id !== 'punch') { c.good(); c.tick(0.05); } c.hurry('zombies'); assert.equal(c.id, 'punch'); assert.equal(c.plan.length, 4);
});

test('nobody is asked for a part of the body that the camera cannot see', () => {
  assert.equal(words('blast', 'body', 1, 0, false), 'Rest a moment!'); assert.equal(words('blast', 'body', 1, 0, true), 'Fists down low!'); for (const id of ['box', 'block', 'dodge', 'blast']) for (const low of [false, true]) for (const k of [0, 1]) for (const w of [words(id, 'body', 1, k, low), tip(id, 'body', { hands: [], body: true, k, low })]) assert.ok(!/knee|kick|foot|jump|step/i.test(w), w);
});
