// An evening with a rule of its own (shared/arenalaw1.js). A clock that only moves when we say so, and people who play well or badly.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Arena, KNOWS, SPELLS } from '../shared/arena.js'; import { GUNS, blocked, clear } from '../shared/fair.js'; import { ACTS, PILE, build, hooks } from '../shared/arenalaw1.js'; import { yawTo } from '../src/arenaeye.js'; import { lower, seat } from '../src/arenalaw1.js';
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function night({ duo = false, seed = 7 } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push([a?.T || 0, m]); } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; a.places(); for (const i of [0, 1]) i && !duo ? a.bot(1) : a.event(i, { k: 'm', v: KNOWS, n: 1 }); a.live = true; a.law = 1; a.short = true; a.fresh(); a.next = 0.4;
  const s = { a, log, p: a.p[0], had: (k) => log.filter((m) => m[1].k === k).map((m) => m[1]), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } }; return s;
}
/** Turns to the nearest one in sight, as fast as they can, shoots, hits now and then, and the better ones punch and do magic. */
const SKILL = { slow: { hits: 0.22, turn: 0.12, fist: 0, magic: 0 }, middle: { hits: 0.42, turn: 0.25, fist: 0.04, magic: 0.006 }, quick: { hits: 0.75, turn: 0.5, fist: 0.12, magic: 0.02 } };
function plays(s, i, k, seed = 1) {
  const { a } = s, p = a.p[i], r = dice(seed * 31 + i), w = SKILL[k]; let n = 0, y = p.yaw; return () => {
    if (p.state) return; const l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((q, m) => far(p, q) - far(p, m)), near = l.filter((m) => m.pile && m.pile === l[0]?.pile), m = near.length ? near[Math.floor(r() * near.length)] : l[0]; n++;
    if (m) { const to = yawTo(p.x, p.z, m.x, m.z), d = ((to - y + 9.42478) % 6.28319) - 3.14159; y += Math.sign(d) * Math.min(Math.abs(d), w.turn); if (r() < w.fist) a.event(i, { k: 'p', m: ['jab', 'jab', 'hook', 'upper'][Math.floor(r() * 4)], s: r() < 0.5 ? 1 : -1, a: y }); if (r() < w.magic) a.event(i, { k: 'c', i: Math.floor(r() * SPELLS.length), a: y }); if (Math.abs(d) > w.turn) { a.event(i, { k: 'm', x: p.x, z: p.z, y }); return; } } else y += 0.08; a.event(i, { k: 'm', x: p.x, z: p.z, y });
    const g = GUNS[p.guns[p.cur].g]; if (!m || n % Math.max(1, Math.round(10 / g.rate))) return; if (!p.guns[p.cur].mag) return a.event(i, { k: 'r' }); a.event(i, { k: 'f', a: y, x: m.x, z: m.z, h: r() < w.hits ? [[m.id, r() < 0.1 ? 2 : 0]] : [] });
  };
}
/** What must be true at any moment. */
function watch(s) { const { a } = s; for (const m of a.mon.values()) assert.ok(!blocked(m.x, m.z, 0.2, a.open), `${m.id} in a wall at ${m.x} ${m.z}`); for (const q of a.pl.l) for (const m of q.l) assert.equal(m.pile, q); }
/** Counts the time from one to the next in a group. */
function counts(s) { const { a } = s, at = new Map(), of = new Map(), g = { least: 9 }, ev = a.ev; a.ev = (m) => { if (m.k === 'die' && m.who >= 0) { const o = of.get(m.id), q = o?.pile; if (q && !(o.air > a.T)) { g.least = Math.min(g.least, a.T - (at.get(q) ?? -9)); at.set(q, a.T); } } ev.call(a, m); if (m.k === 'pile') for (const id of m.l) of.set(id, a.mon.get(id)); }; return g; }

test('thirty-six evenings, played well and badly, with a friend and with a robot: all of them end, and in good time', () => {
  const long = {}, all = []; for (const duo of [false, true]) for (const k of Object.keys(SKILL)) for (let i = 1; i <= 6; i++) {
    const s = night({ duo, seed: i * 17 }), l = [plays(s, 0, k, i), ...(duo ? [plays(s, 1, k, i)] : [])]; let up = 0; const g = counts(s); s.tick(2600, () => { l.forEach((f) => f()); watch(s); for (const m of s.a.mon.values()) up = Math.max(up, m.air ? m.air - s.a.T : 0); }); assert.ok(s.a.over, `${k} ${duo} ${i} never ends`); assert.ok(s.a.saved); assert.ok(up < 1.5);
    const T = s.had('saved') && s.log.find((m) => m[1].k === 'saved')[0]; all.push(T); (long[`${k}${duo ? ' two' : ''}`] ||= []).push(Math.round(T)); assert.ok(g.least > 0.29, `${k} ${duo} ${i}: ${g.least}`); assert.deepEqual(s.had('act').map((m) => m.n), [1, 2, 3]); assert.equal(s.had('coat').length, 1); assert.equal(s.had('drop').length, duo ? 2 : 1);
  } if (process.env.SAY) console.log(JSON.stringify(long)); assert.ok(Math.min(...all) >= 100 && Math.max(...all) <= 230, JSON.stringify(long));
});
const first = (s, l = [0, 0, 0]) => { const { a } = s; a.think = () => {}; a.wave = 5; a.next = 0; a.T = 1; s.p.safe = 1e9; a.pl = { act: 1, sent: 1, at: 1e6, pace: 1e9, l: [], n: 0, king: null }; const q = build(a, l, a.sight(s.p, 7, 8.5, 0.9)); s.tick(16); return q; };
test('what a first hit does, and from when on', () => {
  const s = night(), { a, p } = s; a.think = () => {}; s.tick(6); const q = a.pl.l[0], b = q.l[0], d0 = far(p, b); assert.equal(q.l.length, 3); assert.ok(d0 > 5 && d0 < 8.5, `${d0}`); s.tick(20); a.how = 0; a.hit(b, 500, p, 0); assert.ok(q.coat); assert.equal(q.l.length, 3); s.tick(24); assert.ok(far(p, b) < d0 - 2, 'nearer'); a.hit(q.l[1], 500, p, 0); assert.ok(!q.coat); a.hit(q.l[1], 500, p, 0); assert.equal(a.mon.size, 3); s.tick(12); a.hit(q.l[1], 500, p, 0); assert.equal(a.mon.size, 2);
  const w = night(); w.a.think = () => {}; w.tick(120); assert.equal(w.had('coat').length, 1, 'after a while by itself');
});
test('one at a time, and the others are safe meanwhile', () => {
  const s = night(), q = first(s), { a, p } = s, ids = q.l.map((m) => m.id); a.how = 0; a.hit(q.l[1], 1e3, p, 0); a.hit(q.l[2], 1e3, p, 0); assert.equal(a.mon.size, 2); s.tick(1); assert.deepEqual(s.had('pile').at(-1).l, [ids[0], ids[2]]); a.hit(q.l[1], 1e3, p, 0); assert.equal(a.mon.size, 2); s.tick(4); a.hit(a.mon.get(ids[2]), 1e3, p, 0); assert.equal(a.mon.size, 1);
});
test('every kind of magic counts once for each group', () => {
  for (const i of [0, 1, 2, 3]) { const s = night({ seed: 3 + i }), q = first(s, ACTS[2].l[0]), { a, p } = s, n = q.l.length, b = q.l[0]; p.mana = 100; p.yaw = yawTo(p.x, p.z, b.x, b.z); a.cast(p, i, p.yaw, 1e9); s.tick(i === 1 ? 30 : 9); if (i === 2) { assert.ok(b.ice > a.T); assert.equal(q.l.length, n); assert.ok(q.l.every((m, j) => !j || !(m.ice > a.T))); } else { assert.equal(s.had('pull').length, i === 1 ? 1 : 0); assert.equal(q.l.length, n - 1, SPELLS[i].name); } }
});
test('the moves that count for the whole group', () => {
  for (const how of ['hook', 'legs', 'upper']) { const s = night(), q = first(s), { a, p } = s, [b, c, d] = q.l; if (how === 'legs') b.flat = a.T + 1; else { p.x = b.x - 1.5; p.z = b.z; if (blocked(p.x, p.z, 0.3, a.open)) p.x = b.x + 1.5; a.event(0, { k: 'p', m: how, s: 1, a: yawTo(p.x, p.z, b.x, b.z) }); } s.tick(1); if (how === 'upper') { assert.equal(q.l.length, 2); assert.equal([b, c, d].filter((m) => m.air).length, 1); continue; } assert.ok(c.air > 0 && d.air > c.air); assert.equal(a.pl.l.length, 0); s.tick(12); assert.ok(!c.air && !d.air); assert.equal(a.mon.size, 3); }
});
test('the longer reach in this evening', () => {
  const s = night(), q = first(s), { a, p } = s, [b, c] = q.l; a.event(0, { k: 'p', m: 'jab', s: 1, a: yawTo(p.x, p.z, b.x, b.z) }); const e = s.had('punch').at(-1); assert.deepEqual(e.ids, [b.id]); assert.ok(e.far > 5); s.tick(3); assert.ok(far(p, b) < 2.4); assert.equal(q.l[0], c); assert.equal(q.l.length, 2); assert.ok(far(p, c) > 4);
});
test('the last part ends in good time, whatever you use', () => {
  const end = (punch) => { const s = night(), { a, p } = s; first(s); for (const m of [...a.mon.values()]) a.mon.delete(m.id); a.pl.act = 3; a.pl.l = []; const q = build(a, [0, 11], a.sight(p, 5, 6, 0.9), { tall: 1, hp: 1 }), k = a.pl.king = q.l.at(-1); s.tick(80); a.how = 0; a.hit(q.l[0], 1e3, p, 0); s.tick(16); assert.ok(!k.pile && a.mon.has(k.id)); a.how = 0; const T = a.T; if (punch) { p.seq = []; p.moved = -1e9; a.event(0, { k: 'p', m: 'jab', s: 1, a: yawTo(p.x, p.z, k.x, k.z) }); assert.equal(s.had('held').length, 1); } while (a.mon.has(k.id) && a.T < T + 30) { if (!punch) { a.how = 0; a.hit(k, 1e3, p, 0); } s.tick(1); } return a.T - T; };
  const n = end(false), l = end(true); assert.ok(n > 3.5 && n < 9, `${n}`); assert.ok(l > 1.5 && l < 2.2, `${l}`);
});
test('an attack ends the group, without harm', () => {
  const s = night(), q = first(s), { a, p } = s, l = [...q.l], hp = l.map((m) => m.hp); hooks.struck(a, q.l[0], p); s.tick(12); assert.equal(a.pl.l.length, 0); assert.deepEqual(l.map((m) => m.hp), hp); assert.equal(a.mon.size, 3);
});
test('leaving, falling and doing nothing at all break nothing', () => {
  const s = night({ duo: true }), f = plays(s, 1, 'middle'); s.tick(400, f); s.a.bot(0); s.tick(2300, f); assert.ok(s.a.over); const w = night(); w.tick(150); w.p.state = 1; w.a.p[1].state = 2; w.tick(30); assert.ok(!w.a.over); const o = night(); o.tick(2700); assert.ok(o.a.over && o.a.saved);
});
test('what this evening leaves out, and other evenings never hear of any of it', () => {
  const s = night(), f = plays(s, 0, 'middle'); s.tick(1500, f); for (const k of ['portal', 'chaos', 'wave', 'clear']) assert.equal(s.had(k).length, 0, k); const o = night(); o.a.law = 0; o.a.pl = null; o.tick(60); assert.ok(!o.a.pl); assert.equal(o.had('pile').length, 0);
});
test('the page and the referee have the same order at any moment', () => {
  const l = [{ kind: 0, size: 1 }, { kind: 1, size: 1 }, { kind: 2, size: 1 }]; let y = 0; for (const o of l) { o.up = y; y += seat(o); } assert.ok(l[1].up > 1.5 && l[2].up > l[1].up); const o = { lift: 3.44, up: 1.72 }; let n = 0, last = o.lift; while (o.lift > o.up && n < 99) { lower(o, 1 / 60); assert.ok(o.lift <= last); last = o.lift; n++; } assert.equal(o.lift, 1.72); assert.ok(n > 15 && n < 30, `${n} pictures`); assert.equal(o.sq, 1); assert.ok(n / 60 < PILE.rest + 0.12);
});
