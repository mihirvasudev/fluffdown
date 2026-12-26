// Which evening it is: for one, for two with different numbers, and with whatever a page may say. And the settings of evening 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, EVENING, KINDS, KNOWS, LAST_WAVE, LATE } from '../shared/arena.js';
import { LONG, ORDER, count, lawOf, order } from '../shared/arenalaws.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A match as it really begins. says: the first step of each of the two, 'bot' for the robot. */
function night(says, { seed = 7, day = new Date(2026, 5, 1) } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day, now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T }); } }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true;
  says.forEach((m, i) => (m === 'bot' ? a.bot(i) : a.event(i, { k: 'm', v: KNOWS, n: EVENING.again, ...m }))); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  return { a, log, dealt: log.find((m) => m.k === 'dealt'), had: (k) => log.filter((m) => m.k === k), tick(n, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return this; } };
}
/** Which of the evenings it was: 1 or 2, 0, 'first', or 'old' for what pages from before get. */
const kind = (says) => { const { a, dealt } = night(says); assert.equal(dealt.law || 0, a.law || 0); return dealt.night ? dealt.law : a.short ? 'first' : 'old'; }, L = order();

test('the order of the evenings, and a number without a file is left out', () => {
  assert.deepEqual(ORDER, [1, 2, 0]); assert.ok(L.includes(2) && L.includes(0)); assert.deepEqual(L, ORDER.filter((n) => L.includes(n))); for (let q = 1; q < 13; q++) { assert.equal(lawOf(q, [1, 2, 0]), [1, 2, 0][(q - 1) % 3]); assert.equal(lawOf(q, [2, 0]), [2, 0][(q - 1) % 2]); assert.equal(kind([{ q }, 'bot']), lawOf(q)); assert.equal(night([{ q }, 'bot']).dealt.night, q + 1); }
  for (let i = 0, was = null; i < 9; i++) { const n = kind([{ q: i + 1 }, 'bot']); assert.notEqual(n, was, 'never the same one twice running'); was = n; }
});
test('two people: the lower number counts', () => {
  for (const [p, q] of [[1, 5], [5, 1], [2, 3], [3, 2], [4, 4], [900, 2]]) { const s = night([{ q: p }, { q }]); assert.equal(s.dealt.night, Math.min(p, q) + 1); assert.equal(s.dealt.law, lawOf(Math.min(p, q))); }
  assert.equal(kind([{ n: EVENING.first, q: 1 }, { q: 4 }]), 'first'); assert.equal(kind([{ q: 3 }, { n: EVENING.first, q: 1 }]), 'first'); assert.equal(kind([{ n: EVENING.first, q: 1 }, 'bot']), 'first'); assert.equal(kind([{ n: EVENING.late, q: 1 }, 'bot']), lawOf(1), 'a later step changes nothing');
});
test('whatever a page says, something sensible comes of it', () => {
  for (const q of ['3', '', null, -1, 0, 1.5, NaN, Infinity, {}, [2], true, 1e9]) { assert.equal(count(q), 1); assert.equal(kind([{ q }, 'bot']), lawOf(1)); } assert.equal(count(1e6), 1e6); assert.equal(kind([{ q: 1e6 }, 'bot']), lawOf(1e6)); assert.equal(count(undefined), undefined);
  /* pages that do not know the numbers get what they had */ assert.equal(kind([{}, 'bot']), 'old'); assert.equal(kind([{ q: 3 }, {}]), 'old'); assert.equal(kind([{ q: 3 }, { v: 1 }]), 'old'); assert.equal(night([{ q: 3 }, { v: 1 }]).a.last, LAST_WAVE); assert.equal(night([{ q: 2 }, {}]).a.last, LAST_WAVE);
  for (const b of ['x', 4, null, {}, [4, 'x', 99, -1, 0], [NaN, 6, 7, 8, 4, 6, 7]]) assert.ok(night([{ q: L.indexOf(0) + 1, b }, 'bot']).a.pair.every((k) => KINDS[k].boss));
});
const big = L.indexOf(0) + 1;
test('evening 0 has its first and last wave, for everybody', () => {
  for (const says of [[{ q: big }, 'bot'], [{ q: big }, { q: big + L.length }], [{ q: big, n: EVENING.late }, 'bot']]) {
    const s = night(says), { a } = s; assert.equal(s.dealt.last, 12); assert.equal(a.last, LONG.last); assert.ok(s.dealt.late); s.tick(5); assert.equal(a.wave, LATE.wave); assert.ok(a.p[0].cash >= LATE.cash); const seen = []; for (let g = 0; g < 9000 && !a.over; g++) { for (const p of a.p) p.safe = Infinity; for (const m of [...a.mon.values()]) { if (KINDS[m.kind].boss && !seen.includes(m.kind)) seen.push(m.kind); a.mon.delete(m.id); } s.tick(1); }
    const e = s.log.at(-1); assert.equal(e.t, 'end'); assert.equal(e.wave, 12); assert.ok(e.saved); assert.equal(s.had('saved').length, 1); assert.equal(seen.length, 2); assert.deepEqual(seen, a.pair); assert.deepEqual(s.had('wave').filter((m) => m.boss).map((m) => m.n), [8, 12]); assert.ok(e.T - s.had('saved')[0].T >= LONG.end - 0.2); assert.equal(a.outcome(0), 'win');
  }
  const lost = night([{ q: big }, 'bot']); lost.tick(30); lost.a.end(); assert.equal(lost.a.outcome(0), 'lose'); assert.equal(lost.log.at(-1).next.boss, lost.a.pair[0]); assert.equal(lost.log.at(-1).next.in, 3);
});
test('the real clock does not get in the way of the last wave', () => {
  const a = new Arena({ game: 'zombies', send() {}, rand: dice(3) }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { if (ms === 3800) fn(); }; a.bot(1); a.started = false; a.start(); try { assert.equal(a.last, LAST_WAVE); } finally { a.stop(); }
});
test('the pause after a large one', () => {
  const s = night([{ q: big }, 'bot']), { a } = s; a.wave = 11; a.left = 0; a.mon.clear(); a.next = 0.1; s.tick(2); assert.equal(a.wave, 12); for (const p of a.p) p.safe = Infinity; let b = null; s.tick(60, () => { b ||= [...a.mon.values()].find((m) => KINDS[m.kind].boss); }); assert.ok(b); a.mon.clear(); a.mon.set(b.id, b); b.calm = 0; b.long = 0; a.hit(b, 1e9, a.p[0], 0); assert.ok(!a.mon.has(b.id)); const n = s.had('new').length; s.tick(19); assert.equal(s.had('new').length, n); s.tick(30); assert.ok(s.had('new').length > n);
});
test('thirty times evening 0: no repeats too soon', () => {
  for (const day of [new Date(2026, 5, 1), new Date(2026, 11, 25)]) for (const start of [[], [4], [8, 6]]) { let b = start; for (let i = 0; i < 30; i++) { const { a } = night([{ q: big + L.length * i, b }, 'bot'], { seed: i * 7 + 1, day }), [x, y] = a.pair; assert.notEqual(x, y); for (const k of [x, y]) assert.ok(!b.slice(-2).includes(k), `evening ${i}: ${k} again after ${b}`); b = [...b, x, y].slice(-LONG.met); } }
  /* two people with different lists: still no repeats */ const { a } = night([{ q: big, b: [4, 6] }, { q: big, b: [7, 8] }]); assert.notEqual(...a.pair);
});
test('an ordinary step before the start says nothing about the evening, and takes nothing back', () => {
  for (const step of [{ x: 1, z: 2, y: 0 }, { v: KNOWS }, {}]) for (const who of [0, 1]) { const a = new Arena({ game: 'zombies', send() {}, rand: dice(3) }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = () => {}; a.started = true; for (const i of [0, 1]) a.event(i, { k: 'm', v: KNOWS, n: EVENING.again, q: 1, b: [4, 6] }); a.event(who, { k: 'm', ...step }); a.live = true; a.evening(); assert.equal(a.law, lawOf(1)); assert.equal(a.night, 2); assert.deepEqual(a.p[who].met, [4, 6]); }
});
test('evening 0: the softer rules at the start, and when they end', () => {
  const s = night([{ q: big }, { q: big }]), { a } = s; s.tick(5); const [p, o] = a.p; for (const w of [5, 8]) { a.wave = w; a.mon.clear(); a.goo.length = 0; for (const x of a.p) { x.safe = 0; x.state = 0; x.hp = 1; a.wound(x, 500, null); } assert.equal(p.state + o.state, 2); a.next = 1e9; for (let i = 0; i < 25; i++) { a.mon.clear(); s.tick(1); } assert.ok(!a.over, `wave ${w}`); assert.equal(p.state + o.state, 0); }
  a.mon.clear(); const hurt = () => { p.safe = p.duck = 0; p.hp = 100; a.wound(p, 20, null); return 100 - p.hp; }; a.wave = 8; const falls = p.falls; p.falls = 0; const was = hurt(); p.falls = falls; assert.ok(hurt() < was * LONG.soft + 0.01);
  a.wave = 12; for (const x of a.p) { x.safe = 0; x.hp = 1; a.wound(x, 500, null); } for (let i = 0; i < 25 && !a.over; i++) { a.mon.clear(); s.tick(1); } assert.ok(a.over, 'the last one still counts');
});
