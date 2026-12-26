// The one long night (shared/arenarun.js): everybody gets all of it, from every side, with time to shop, and it can be lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, BOSS_WAVES, EVENING, KINDS, KNOWS } from '../shared/arena.js';
import { NIGHT, many, tough } from '../shared/arenarun.js';
import { LONG } from '../shared/arenalaws.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** says: what the first step of each page says; one page plays with the robot. */
function match(says = [{ n: EVENING.first, w: 1 }], seed = 3) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a?.T || 0 }); } });
  for (const x of a.timers || []) clearTimeout(x); a.timers?.clear?.(); a.after = (ms, f) => due.push([t + ms, f]); a.started = true; says.forEach((e, i) => a.event(i, { k: 'm', v: KNOWS, ...e })); if (says.length < 2) a.bot(1); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const run = (secs, each) => { for (let k = 0; k < secs * 10 && !a.over; k++) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); if (each?.() === false) return true; } return false; };
  const clear = () => { for (const m of [...a.mon.values()]) { a.mon.delete(m.id); } a.left = 0; };
  /** Straight to the beginning of wave w. */
  const to = (w) => { clear(); a.wave = w - 1; a.next = a.T + 0.1; run(0.3); };
  return { a, log, run, clear, to, last: (k) => log.filter((m) => m.k === k).at(-1), pass: (ms) => { t += ms; } };
}

test('the first night is the whole one: every wave, tickets, shops, four bosses and both special waves', () => {
  for (const n of [EVENING.first, EVENING.again, undefined]) {
    const { a, last } = match([{ n, w: 1 }]); assert.equal(a.short, false); assert.equal(a.wave, 0); assert.equal(a.last, 15); assert.equal(last('dealt').full, 1); assert.ok(!last('dealt').short); assert.deepEqual(BOSS_WAVES.map((w) => a.plan[w]), ['boss', 'boss', 'boss', 'boss']); assert.deepEqual(Object.keys(NIGHT.laws).map((w) => a.plan[w]), ['law', 'law']);
    a.event(0, { k: 'u', i: 0 }); const p = a.p[0]; Object.assign(p, { x: -19, z: 10, cash: 700 }); a.event(0, { k: 'u', i: 0 }); assert.equal(p.guns.length, 2);
  }
});
test('a page from before gets what it always got, and next to a new one both get the long night without the special waves', () => {
  assert.equal(match([{ n: EVENING.first }]).a.short, true); assert.equal(match([{ n: EVENING.again, q: 1 }]).a.law, 1);
  const { a } = match([{ n: EVENING.first, q: 1 }, { n: EVENING.again, w: 1 }]); assert.ok(a.full && !a.short && !a.law); assert.notEqual(a.plan[6], 'law');
});
test('nobody starts at a later wave without having pressed the button', () => {
  const { a, run } = match(); run(2); assert.equal(a.wave, 1); a.event(0, { k: 'm', n: EVENING.late }); run(1); assert.equal(a.wave, 5);
});
test('only the first pack stands in front of you, all others come from every side', () => {
  const side = [0, 0, 0, 0]; for (let s = 1; s < 9; s++) { const { a, to } = match(undefined, s), p = a.p[0]; to(3); a.open = [true, true]; Object.assign(p, { x: 0, z: 4, yaw: s, safe: 1e9 }); const at = a.spawn; a.spawn = function (...x) { const m = at.apply(a, x); side[Math.floor((((Math.atan2(-(m.x - p.x), -(m.z - p.z)) - p.yaw) / Math.PI * 2 + 8.5) % 4 + 4) % 4)]++; return m; }; for (let i = 0; i < 30; i++) a.spawn(0, a.hole()); }
  const all = side.reduce((x, y) => x + y); for (const n of side) assert.ok(n > all * 0.1, side.join(' ')); assert.ok(side[0] < all * 0.45, side.join(' '));
});
test('between two waves there are 15 to 20 seconds, a little more when there is something to choose, and everybody together may say it is enough', () => {
  const { a, clear, run, last, to } = match(); for (const w of [1, 2, 4]) { to(w); clear(); run(0.1); const ms = last('clear').ms; assert.ok(ms >= 15000 && ms <= (w === 4 ? NIGHT.boss * 1000 : 20000), `${w}: ${ms}`); }
  run(3); assert.equal(a.wave, 4); a.event(0, { k: 'go' }); assert.ok(last('ready').ms <= NIGHT.soon * 1000 + 1); run(NIGHT.soon + 0.3); assert.equal(a.wave, 5);
  const two = match([{ w: 1, n: 1 }, { w: 1, n: 1 }]); two.to(2); two.clear(); two.run(0.1); const next = two.a.next; two.a.event(0, { k: 'go' }); assert.equal(two.a.next, next); two.a.event(0, { k: 'go' }); assert.equal(two.a.next, next, 'one of two is not enough'); two.a.event(1, { k: 'go' }); assert.ok(two.a.next < next);
  const early = match(); early.run(1); early.a.event(0, { k: 'go' }); assert.equal(early.last('ready'), undefined, 'in the middle of a wave it means nothing');
});
test('it can be lost: both down, and it is over', () => { const { a, to, run } = match(); to(2); for (const p of a.p) for (let k = 0; k < 9; k++) { p.safe = 0; p.potion = -1; a.wound(p, 1e4, null); } assert.equal(a.p[1].state, 1, 'the friend falls, too'); run(3); assert.ok(a.over); assert.ok(!a.saved); });
test('a special wave is a wave: it begins, it ends, and the night goes on with a break', () => {
  for (const w in NIGHT.laws) {
    const { a, to, run, last } = match(), p = a.p[0]; to(+w); run(1); assert.equal(a.law, NIGHT.laws[w]); assert.equal(last('law').n, NIGHT.laws[w]); assert.equal(a.wave, +w);
    const T0 = a.T, done = run(300, () => { p.safe = a.p[1].safe = a.T + 9; p.hp = p.max; if (!(Math.round(a.T * 10) % 5)) for (const m of [...a.mon.values()]) { a.how = 0; a.hit(m, 60, p, 0); break; } return !(a.next && a.T > T0 + 5); });
    assert.ok(done, `wave ${w} never ends`); assert.equal(a.law, 0); assert.equal(last('law').n, 0); assert.equal(last('clear').n, +w); assert.ok(a.T - T0 > 45, 'its high point has its time'); run(25); assert.equal(a.wave, +w + 1); assert.ok(a.mon.size || a.left);
  }
});
test('when the last boss falls, that moment is his: nobody hurts you, nobody new comes, and only then the last picture', () => {
  const { a, to, run, log, last } = match(), p = a.p[0]; to(15); run(6); assert.ok(KINDS[a.chief.kind].boss); for (const m of [...a.mon.values()]) if (m !== a.chief) a.mon.delete(m.id); const c = a.chief; c.calm = 0; c.long = 0; c.hp = 0.01; a.mon.delete(c.id); a.mon.set(c.id, c); a.spawn(0, [0, 5]); let n = 0; while (a.mon.has(c.id) && n++ < 400) { c.hp = Math.min(c.hp, 0.01); c.actT = c.t0 = -999; c.mad = true; c.n = 3; a.how = 0; a.hit(c, 1e6, p, 0); }
  const T = a.T; assert.ok(!a.mon.size); run(NIGHT.fall - 0.5); assert.equal(last('saved'), undefined); assert.ok(!log.some((m) => m.k === 'new' && m.T > T)); a.wound(p, 500, null); assert.equal(p.state, 0); run(1.5); assert.ok(last('saved')); assert.ok(last('saved').long); assert.ok(!a.over); run(LONG.end + 1); assert.ok(!a.over && a.dusk); a.event(0, { k: 'bed', n: 0 }); assert.ok(a.over); assert.equal(a.sum().saved, true);
});
test('they keep an arm’s length, and only a few stand right in front of you', () => {
  const { a, to, run, clear } = match(), p = a.p[0]; to(9); clear(); a.pace = 1e9; a.left = 1; Object.assign(p, { x: 0, z: 14, safe: 1e9 }); a.p[1].state = 2; for (let i = 0; i < 12; i++) a.spawn(0, [Math.sin(i / 2) * 5, 14 + Math.cos(i / 2) * 4.5], undefined, { wait: 0 }); run(8); const l = [...a.mon.values()].map((m) => Math.hypot(m.x - p.x, m.z - p.z)).sort((x, y) => x - y); assert.ok(l[0] > 1.5, `${l[0]}`); assert.ok(l.filter((d) => d < 2.2).length <= NIGHT.most + 2, l.map((d) => d.toFixed(1)).join(' '));
});
test('whoever plays well is not hit harder for it', () => {
  const hurt = (eye, falls) => { const { a, to } = match(); to(9); const p = a.p[0]; p.eye_ = eye; p.falls = falls; p.safe = 0; p.hp = p.max = 1000; a.wound(p, 20, null); return 1000 - p.hp; };
  const good = hurt(1, 0), weak = hurt(0.1, 3); assert.ok(good > 0); assert.equal(good, weak);
});
test('with big heads they stand further off, so that the picture stays clear', () => {
  const near = (big) => { const { a, to, run, clear } = match(), p = a.p[0]; to(9); clear(); a.pace = 1e9; a.left = 1; Object.assign(p, { x: 0, z: 14, safe: 1e9 }); a.p[1].state = 2; if (big) a.chaos = 1, a.chaosEnd = 1e9; for (let i = 0; i < 8; i++) a.spawn(0, [Math.sin(i / 2) * 5, 14 + Math.cos(i / 2) * 4.5], undefined, { wait: 0 }); run(8); return Math.min(...[...a.mon.values()].map((m) => Math.hypot(m.x - p.x, m.z - p.z))); };
  const small = near(false), big = near(true); assert.ok(big > small + 0.6, `${big} ${small}`);
});

test('there is most to do in the middle, bosses keep their few, and nothing changes for a page from before', () => {
  const { a } = match(); a.wave = 7; assert.ok(many(a, 20) >= 40); a.wave = 1; assert.equal(many(a, 6), 6); a.wave = 8; assert.equal(many(a, 11), 11); assert.ok(tough(7) > tough(4) && tough(12) > tough(7)); assert.equal(many({ wave: 7, plan: [] }, 20), 20);
});
test('whoever stands still on the round plate is taken once, and not to and fro for ever', async () => {
  const { WARPS } = await import('../shared/fair.js'), log = [], a = new Arena({ game: 'zombies', now: () => a.T * 1000, send: (i, m) => { if (!i && m.warp) log.push(m); } }); for (const x of a.timers) clearTimeout(x); a.live = a.started = true; a.open[0] = a.open[1] = true; a.warpT = 0; const p = a.p[0]; p.warp = 0;
  [p.x, p.z] = WARPS[0]; for (let i = 0; i < 200; i++) a.weird(0.1, (a.T += 0.1)); assert.equal(log.length, 1); assert.deepEqual([p.x, p.z], WARPS[1].slice(0, 2)); p.x += 3; for (let i = 0; i < 10; i++) a.weird(0.1, (a.T += 0.1)); p.x -= 3; a.weird(0.1); assert.equal(log.length, 2); a.stop?.();
});
test('one hit alone is never the end, the friend can take more, and he does not fight on for ever alone', () => {
  const { a, to, run } = match(), [p, q] = a.p; to(13); p.potion = q.potion = -1; p.safe = q.safe = 0; p.hp = p.max; a.wound(p, 1e4, null); assert.equal(p.state, 0); assert.ok(Math.abs(p.hp - p.max * (1 - NIGHT.most1)) < 0.01); q.hp = q.max; a.wound(q, 5, null); assert.ok(q.max - q.hp < 10);
  a.p[0].state = 2; q.safe = Infinity; a.mon.clear(); a.left = 0; a.wave = 14; a.next = a.T; run(3); a.p[0].state = 2; assert.ok([...a.mon.values()].some((m) => KINDS[m.kind].boss) || a.boss); for (let i = 0; i < 30 && !a.over; i++) run(1); assert.ok(a.over && !a.saved);
});
