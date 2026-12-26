// For shared/arenaon.js and shared/arenapick.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, EVENING, KINDS, KNOWS } from '../shared/arena.js';
import { NIGHT, danger } from '../shared/arenarun.js';
import { LONG } from '../shared/arenalaws.js';
import { ON, STRING, lap, place } from '../shared/arenaon.js';
import { ARM, BOOM, BOOTS, HOP, LAST, NEAR, PICK, PICKS, POP, UP } from '../shared/arenapick.js';
import { GIANT } from '../shared/arenaboss.js';
import { STALL } from '../shared/arenatoys.js';
import { tale } from '../shared/games.js';
import { clear as free } from '../shared/fair.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** says: what the first step of each page says; one page plays with the robot. */
function match(says = [{ n: EVENING.first, w: 1 }], seed = 3) {
  let t = 1000; const log = [], other = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (m.k !== 's') (i ? other : log).push({ ...m, T: a?.T || 0 }); } });
  for (const x of a.timers || []) clearTimeout(x); a.timers?.clear?.(); a.after = (ms, f) => due.push([t + ms, f]); a.started = true; says.forEach((e, i) => a.event(i, { k: 'm', v: KNOWS, ...e })); if (says.length < 2) a.bot(1); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const run = (secs, each) => { for (let k = 0; k < secs * 10 && !a.over; k++) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); if (each?.() === false) return true; } return false; };
  const clear = () => { for (const m of [...a.mon.values()]) { a.mon.delete(m.id); } a.left = 0; };
  /** Straight to the beginning of wave w. */
  const to = (w) => { clear(); a.wave = w - 1; a.next = a.T + 0.1; run(0.3); };
  return { a, log, other, run, clear, to, last: (k) => log.filter((m) => m.k === k).at(-1), pass: (ms) => { t += ms; } };
}

const duo = (o = {}) => match([{ w: 1, n: EVENING.again, ...o }, { w: 1, n: EVENING.again, ...o }]);
/** Up to the end of the plan. */
function won(m) { const { a, to, run } = m, p = a.p[0]; to(15); run(6); const c = a.chief; for (const q of [...a.mon.values()]) if (q !== c) a.mon.delete(q.id); c.calm = 0; c.long = 0; let n = 0; while (a.mon.has(c.id) && n++ < 400) { c.hp = Math.min(c.hp, 0.01); c.actT = c.t0 = -999; c.mad = true; c.n = 3; a.how = 0; a.hit(c, 1e6, p, 0); } run(NIGHT.fall + LONG.end + 1.5); return m; }
const quiet = (a) => { a.left = 0; a.pace = 1e9; for (const m of [...a.mon.values()]) a.mon.delete(m.id); };
/** Everybody stays on their feet, and whoever comes goes again. */
function through(m, secs = 600) { const { a, run } = m, w = a.wave; let most = 0, stars = 0; const boss = new Set(), kinds = new Set(), seen = new Set(); const done = run(secs, () => { for (const p of a.p) { p.safe = a.T + 9; p.hp = p.max; } most = Math.max(most, a.mon.size); const up = [...a.mon.values()].filter((q) => q.star); stars = Math.max(stars, up.length); for (const q of up) seen.add(q.id); for (const q of [...a.mon.values()]) { kinds.add(q.kind); if (KINDS[q.kind].boss) boss.add(q.kind); if (q.wait > 0) continue; q.calm = 0; q.long = 0; a.how = 0; a.hit(q, a.law ? 60 : KINDS[q.kind].boss ? 12 : 1e4, a.p[0], 0); if (a.law) break; } return !(a.next && a.wave === w); }); return { done, most, boss, kinds, stars, seen }; }

test('the question: one answer is as it always was, and nobody has to answer', () => {
  const m = won(match()), { a, last, run } = m, b = last('bed'); assert.ok(b && a.dusk && !a.over); assert.equal(b.ms, ON.wait * 1000); assert.equal(b.end.t, 'end'); assert.ok(b.end.saved); assert.equal(b.end.winner, -2);
  run(ON.wait - 2); assert.ok(!a.over); run(3); assert.ok(a.over); const e = m.log.filter((x) => x.t === 'end'); assert.equal(e.length, 1); assert.ok(e[0].saved && !e[0].on);
  const two = won(match()); two.a.event(0, { k: 'bed', n: 0 }); assert.ok(two.a.over); two.a.event(0, { k: 'bed', n: 1 }); assert.ok(two.a.over && !two.a.went); const old = won(match([{ n: EVENING.first, w: 1, v: 3 }])); assert.ok(old.a.over, 'a page that does not know the question gets what it always got'); assert.ok(!old.last('bed'));
});
test('two people: both are asked', () => {
  const { a, last } = won(match()); a.event(0, { k: 'bed', n: 1 }); assert.ok(a.went); assert.equal(last('on').n, 15); assert.ok(a.p.every((p) => !p.state && p.hp === p.max));
  const m = won(duo()); m.a.event(1, { k: 'bed', n: 1 }); assert.equal(m.last('stay').who, 1); m.run(5); assert.ok(!m.a.went && m.a.dusk); m.a.event(0, { k: 'bed', n: 1 }); assert.ok(m.a.went && !m.a.over); const n = won(duo()); n.a.event(1, { k: 'bed', n: 1 }); n.a.event(0, { k: 'bed', n: 0 }); assert.ok(n.a.over);
});
test('the kinds of wave, each with its own mix, and always harder', () => {
  for (const seed of [3, 8]) {
    const m = won(match(undefined, seed)), { a, run, last } = m; a.event(0, { k: 'bed', n: 1 }); run(0.5); assert.equal(last('clear').n, 15); const pairs = [], laws = [], names = []; let toys = 0; assert.ok(a.bosses.includes(GIANT));
    for (let w = 16; w <= 30; w++) { run(40, () => a.wave !== w); assert.equal(a.wave, w); if (a.law) laws.push(a.law); const r = through(m); assert.ok(r.done, `seed ${seed}, wave ${w} ends`); assert.equal(last('clear').n, w); const what = STRING[place(w)]; assert.ok(r.stars < 2, `wave ${w}: one of the small bosses at a time`); assert.equal(r.seen.size, what === 'mini' ? (lap(w) > 2 ? 3 : 2) : place(w) === 3 ? 1 : 0, `wave ${w}: so many of them`); if (r.seen.size) names.push(...[...r.kinds].filter((k) => k > 15 && k !== 18 && k < 24));
      if (what === 'boss') { if (w % ON.alone) { assert.equal(r.boss.size, 2, `wave ${w}: two of them`); assert.ok(!r.boss.has(GIANT)); pairs.push([...r.boss].sort().join()); } else assert.deepEqual([...r.boss], [GIANT], 'one comes alone'); } else assert.equal(r.boss.size, 0);
      toys += m.log.filter((x) => x.k === 'toy' && x.far).length; const q = last('stall'); assert.ok(q.g && q.c[0] > 0 && q.c[0] <= STALL.most); m.log.length = 0; }
    assert.equal(new Set(pairs).size, 2, `${pairs}`); assert.ok(new Set(names).size > 4, `${names}`); assert.ok(toys > 4, `${toys} things to look for`); assert.equal(laws.length, 3); assert.notEqual(laws[0], laws[1]); assert.ok(!a.over && a.saved);
  }
  assert.ok(danger(16) < danger(20) && danger(20) < danger(30)); assert.deepEqual([place(16), place(20), place(21), lap(20), lap(21)], [0, 4, 0, 1, 2]);
});
test('the result stays as it was', () => {
  const m = won(match()), { a, run } = m; a.event(0, { k: 'bed', n: 1 }); run(30); assert.ok(a.banked); for (const p of a.p) { p.safe = 0; p.potion = -1; p.picks = []; p.hp = 1; a.wound(p, 1e5, null); } run(3); assert.ok(a.over); const e = m.log.find((x) => x.t === 'end'); assert.ok(e.saved && e.on && e.wave === 16); const t = tale('zombies', e, 0); assert.equal(t.res, 'win'); assert.match(t.title, /wave 16/); assert.equal(t.word, 'Wave 16!');
});
test('nobody is left to a robot who fights on alone', () => {
  for (const [w, secs] of [[17, NIGHT.alone[1]], [20, NIGHT.alone[0]]]) { const m = won(match()), { a, run, to } = m; a.event(0, { k: 'bed', n: 1 }); run(1); to(w); for (let i = 0; i < 200 && w === 20 && !a.p.some(() => [...a.mon.values()].some((q) => KINDS[q.kind].boss)); i++) run(0.1); a.p[0].state = 2; a.p[1].safe = 1e9; const T = a.T, hold = () => { a.left = 9; a.p[1].hp = 100; for (const q of a.mon.values()) q.hp = q.max; }; run(secs - 2, hold); assert.ok(!a.over, `wave ${w}`); run(4, hold); assert.ok(a.over && a.saved && a.T - T < secs + 3); }
  const m = duo(); m.to(3); m.a.takes(1); m.run(NIGHT.alone[1] + 5, () => { m.a.p[0].safe = m.a.T + 9; m.a.p[1].safe = m.a.T + 9; m.a.left = 9; }); assert.ok(!m.a.over, 'the one who stayed is there: it goes on');
});
test('somebody goes for good: a robot takes the seat, and it goes on', () => {
  const m = duo(), { a, run, last, to } = m; to(3); run(4); const g = a.p[1], at = [g.x, g.z]; g.cash = 700; assert.equal(a.takes(1), true); assert.equal(last('sub').who, 1); assert.ok(g.bot && !a.over); assert.equal(g.cash, 700); run(12); assert.ok(!a.over); assert.ok(Math.hypot(g.x - at[0], g.z - at[1]) > 0.5, 'he plays'); assert.equal(a.takes(0), false, 'nobody plays for two robots');
  const n = duo(); n.to(3); n.a.wound(Object.assign(n.a.p[1], { safe: 0, hp: 1, potion: -1 }), 500, null); assert.ok(n.a.p[1].state); assert.equal(n.a.takes(1), true); n.run(3); assert.ok(!n.a.over); assert.equal(won(duo()).a.takes(0), false, 'while the question is open that is an answer'); assert.equal(match().a.takes(0), false);
});

/** A place with eight metres of nothing in front of it. */
const [X, Z] = (() => { for (let z = 18; z > -8; z--) for (let x = -14; x < 15; x++) if ([-2, -1, 0, 1, 2].every((d) => free(x, z, x + d, z - 8, [false, false], 0.7))) return [x, z]; return [0, 0]; })();
const armed = (n, seed) => { const m = match(undefined, seed), { a, to } = m; to(5); quiet(a); a.left = 1; const p = a.p[0]; Object.assign(p, { x: X, z: Z, yaw: 0, safe: 1e9, picks: n === undefined ? [] : [n] }); Object.assign(a.p[1], { x: 15, z: 18, state: 2 }); return { ...m, p, put: (x, z) => a.spawn(0, [X + x, Z - 14 + z], undefined, { wait: 0 }) }; };
test('after every boss three to choose from, never one you have, and never nothing', () => {
  const m = match(), { a, run, to, clear, last } = m, p = a.p[0]; to(3); clear(); run(0.3); assert.ok(!last('pick')); for (const w of [4, 8, 12]) { m.log.length = 0; to(w); run(2); quiet(a); run(0.3); const q = last('pick'); assert.equal(q.of.length, 3); assert.equal(new Set(q.of).size, 3); assert.ok(q.of.every((n) => PICKS[n] && !p.picks?.includes(n))); assert.ok(last('clear').ms > PICK.secs * 1000); a.event(0, { k: 'pick', n: PICKS.findIndex((_, i) => !q.of.includes(i)) }); assert.ok(p.offer, 'only what is on offer'); if (w === 8) { run(PICK.secs + 0.5); assert.ok(last('picked').by, 'chance'); } else { a.event(0, { k: 'pick', n: q.of[1] }); assert.equal(last('picked').n, q.of[1]); a.event(0, { k: 'pick', n: q.of[0] }); } assert.equal(p.offer, null); }
  assert.equal(p.picks.length, 3); assert.equal(new Set(p.picks).size, 3); const old = match([{ n: EVENING.first, w: 1, v: 3 }]); old.to(4); old.run(2); quiet(old.a); old.run(0.3); assert.ok(!old.last('pick')); const two = duo(); two.to(4); two.run(2); quiet(two.a); two.run(0.3); assert.ok(two.last('pick') && two.other.some((x) => x.k === 'pick')); two.a.takes(1); two.run(PICK.secs + 1); assert.ok(!two.a.p[1].offer);
});
test('each of them changes what you do', () => {
  const life = (m) => m.hp, at = (o, x, z) => { Object.assign(o, { x: X + x, z: Z - 14 + z }); if (o.tr) o.tr.length = 0; }, shoot = (q, l) => { q.a.event(0, { k: 'f', a: Math.atan2(-(l[0].x - q.p.x), -(l[0].z - q.p.z)), h: l.map((m) => [m.id, 0]) }); };
  for (const n of [undefined, NEAR]) { const q = armed(n), o = q.put(0, 11.5); o.hp = o.max = 1e4; q.run(0.2); at(o, 0, 11.5); shoot(q, [o]); q.took = 1e4 - life(o); assert.ok(q.took > 0); if (n === undefined) armed.base = q.took; else assert.ok(q.took > armed.base * 1.7, `${q.took} ${armed.base}`); }
  { const q = armed(HOP), o = q.put(0, 8), b = q.put(2, 7); o.hp = b.hp = o.max = b.max = 1e4; q.run(0.2); shoot(q, [o]); assert.ok(b.hp < 1e4 && o.hp < 1e4); }
  { const q = armed(POP), o = q.put(0, 8), b = q.put(1.5, 8); b.hp = b.max = 1e4; q.run(0.2); q.a.how = 0; q.a.hit(o, 1e5, q.p, 0); q.run(0.4); assert.ok(b.hp < 1e4); assert.equal(q.last('feat').n, POP); }
  { const q = armed(BOOM), o = q.put(0, 12.5); o.hp = o.max = 1e4; q.run(0.1); const d = Math.hypot(o.x - q.p.x, o.z - q.p.z); q.a.dodge(q.p, o); q.run(0.2); assert.ok(o.hp < 1e4); assert.ok(Math.hypot(o.x - q.p.x, o.z - q.p.z) > d + 1); }
  { const q = armed(BOOTS), o = q.put(0, 13); o.hp = o.max = 1e4; for (let i = 0; i < 8; i++) { q.p.z -= 0.35; q.run(0.1); } assert.ok(o.hp < 1e4); assert.equal(q.last('feat').n, BOOTS); }
  { const q = armed(UP), { a, p, run } = q; p.potion = -1; const fall = () => { p.safe = 0; p.hp = 1; a.wound(p, 500, null); }; fall(); assert.equal(p.state, 1); a.p[1].state = 0; Object.assign(a.p[1], { x: 18, z: 18 }); run(1.2); assert.equal(p.state, 0, 'straight up again'); run(3); quiet(a); a.left = 3; p.safe = 0; fall(); run(1.2); assert.equal(p.state, 1, 'once a wave'); }
  { const q = armed(LAST), o = q.put(0, 8), b = q.put(1.6, 8); o.hp = b.hp = o.max = b.max = 1e5; for (let i = 0; i < 60 && !q.last('feat'); i++) { shoot(q, [o]); q.run(0.2); at(o, 0, 8); at(b, 1.6, 8); } assert.equal(q.last('feat')?.n, LAST); assert.ok(b.hp < 1e5); }
  { const far = (n) => { const q = armed(n), o = q.put(0, 9.4); o.hp = o.max = 1e4; q.run(0.1); at(o, 0, 9.4); q.a.event(0, { k: 'p', m: 'jab', a: 0, s: 1 }); return 1e4 - o.hp; }; assert.equal(far(undefined), 0); assert.ok(far(ARM) > 0); }
});
