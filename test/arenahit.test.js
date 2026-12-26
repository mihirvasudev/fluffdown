// Reach, timing and what follows (shared/arenahit.js), with a clock that only moves when we say so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, KINDS, KNOWS, PUNCH, SEQ_CALM, SPELLS, waveHp } from '../shared/arena.js';
import { readFileSync } from 'node:fs';
import { BODY, blocked, clear } from '../shared/fair.js';
import { GLASS, LONG, SHOW, free, heavy, row } from '../shared/arenahit.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** An evening as it really begins. says: what each of the two says (which evening), 'bot' for the robot; v: what their pages know. */
function night({ says = [0, 'bot'], seed = 7, v = KNOWS } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T || 0 }); } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => (n === 'bot' ? a.bot(i) : a.event(i, { k: 'm', v, n }))); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const wait = (ms) => { t += ms; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) due.splice(i--, 1)[0][1](); };
  return { a, log, p: a.p[0], q: a.p[1], get t() { return t; }, had: (k) => log.filter((m) => m.k === k), wait, tick(n = 1, each) { while (n-- > 0 && !a.over) { wait(100); a.step(0.1); each?.(); } } };
}
/** An empty open place, the two of them on it, and nobody who comes by himself. */
function place(o) { const s = night(o), { a } = s; a.waves = () => {}; a.weird = () => {}; a.think = () => {}; a.step(0.1); a.wave = 1; a.mon.clear(); Object.assign(a.p[0], { x: 7, z: 18, yaw: 0, safe: 1e9 }); Object.assign(a.p[1], { x: 7, z: 4, safe: 1e9 }); s.put = (kind, d, side = 0, more = {}, p = a.p[0]) => { const m = a.spawn(kind, [p.x + side, p.z - d], more.mini, { wait: 0, ...more }); m.hp = m.max = more.hp || 1e4; m.still = true; m.t0 -= 1; return m; }; s.jab = (i = 0, dir = 0, m = 'jab') => { a.event(i, { k: 'p', m, s: 1, a: dir }); return s.log.findLast((q) => q.k === 'punch' && q.who === i); }; return s; }
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function plays(s, hits = 0.6, every = 5) { const { a, p } = s, r = dice(90); let n = 0; return () => { if (p.state || ++n % every) return; const l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => far(p, x) - far(p, y))[0]; if (!l) return; const y = Math.atan2(-(l.x - p.x), -(l.z - p.z)); a.event(0, { k: 'm', x: p.x, z: p.z, y }); if (!p.guns[p.cur].mag) return a.event(0, { k: 'r' }); a.event(0, { k: 'f', a: y, x: l.x, z: l.z, h: r() < hits ? [[l.id, 0]] : [] }); }; }

// ---------- the longer reach ----------
test('the longer reach: which one, from which distance and at which angle', () => {
  for (const kind of [0, 1, 3, 5, 6, 7]) for (let d = kind ? 3.6 : 3.55; d <= 9.4; d += 0.65) { const s = place(), m = s.put(kind, d); s.wait(2000); if (heavy(kind)) continue; const e = s.jab(); assert.deepEqual(e.ids, [m.id], `${KINDS[kind].name} at ${d}`); assert.ok(Math.abs(e.far - d) < 0.03); assert.ok(far(m, s.p) > d - 0.01, 'not before its time'); s.wait(LONG.out + 1); assert.ok(Math.abs(far(m, s.p) - LONG.to) < 0.05, `${far(m, s.p)}`); assert.ok(m.dizzy > s.a.T + 1.2 && m.dizzy < s.a.T + 1.7); assert.equal(m.hp, m.max, 'no harm'); }
  const near = (d) => { const s = place(), m = s.put(1, d); s.wait(2000); return s.jab(); }; assert.ok(near(3.2).ids.length && !near(3.2).far, 'so near an ordinary thrust is enough'); assert.ok(near(9.4).far); assert.equal(near(10.5).ids.length, 0);
  for (const [w, ok] of [[0.15, 1], [-0.15, 1], [0.25, 0], [-0.25, 0], [3, 0]]) { const s = place(), m = s.put(0, 6 * Math.cos(w), -6 * Math.sin(w)); s.wait(2000); assert.equal(s.jab().ids.length, ok, `${w} rad`); assert.ok(m); }
  { const s = place(), a = s.put(0, 7), b = s.put(1, 5); s.wait(2000); assert.deepEqual(s.jab().ids, [b.id], 'the nearest one'); assert.ok(a); }
  for (const m of ['hook', 'upper', 'duck', 'palm']) { const s = place(); s.put(0, 6); s.wait(2000); assert.equal(s.jab(0, 0, m).ids.length, 0, m); }
  { const s = place(), m = s.put(0, 6); m.wait = 0.8; m.t0 = s.a.T - 0.3; s.wait(2000); assert.equal(s.jab().ids.length, 0, 'too early'); m.t0 = s.a.T - 0.5; s.wait(2000); assert.deepEqual(s.jab().ids, [m.id], 'early enough'); assert.equal(m.wait, 0); }
});
test('places are never behind or inside a wall', () => {
  let walls = 0, tight = 0; const r = dice(4), s = place(), { a, p } = s;
  for (let i = 0; i < 4000; i++) { a.mon.clear(); p.x = (r() - 0.5) * 44; p.z = (r() - 0.5) * 44; if (blocked(p.x, p.z, BODY, a.open)) continue; const dir = r() * 6.283, d = 3.7 + r() * 5.5, x = p.x - Math.sin(dir) * d, z = p.z - Math.cos(dir) * d; if (blocked(x, z, 0.36, a.open)) continue; const m = a.spawn(0, [x, z], undefined, { wait: 0 }); m.t0 -= 1; m.hp = 1e4; m.still = true; s.wait(2000); const e = s.jab(0, dir), see = clear(p.x, p.z, x, z, a.open); if (!see) { walls++; assert.equal(e.ids.length, 0); continue; } assert.equal(e.ids.length, 1); s.wait(LONG.out + 1); assert.ok(!blocked(m.x, m.z, 0.36, a.open), `${m.x} ${m.z}`); assert.ok(clear(p.x, p.z, m.x, m.z, a.open)); const q = far(m, p); if (q > LONG.to + 0.05) tight++; assert.ok(q > LONG.to - 0.05 && q < d + 0.05); }
  assert.ok(walls > 100, `${walls}`); assert.ok(tight < 200, `${tight}`);
});
test('who may hurt whom meanwhile, and for how long', () => {
  const s = place(), { a, p } = s, m = s.put(0, 6, 0, { hp: 50 }); s.wait(2000); assert.deepEqual(s.jab().ids, [m.id]); for (let i = 0; i < 9; i++) { a.how = 0; a.hit(m, 60, p, i % 2); } assert.ok(a.mon.has(m.id)); s.wait(500); a.T += 0.5; s.jab(0, 0, 'upper'); assert.ok(!a.mon.has(m.id) || m.air > a.T, 'the higher one'); assert.ok(s.had('punch').at(-1).ups.length || s.had('die').at(-1)?.how === 1);
  const q = s.put(0, 6, 0, { hp: 50 }); s.wait(2000); assert.deepEqual(s.jab().ids, [q.id]); a.T += LONG.keep + 0.1; a.how = 0; a.hit(q, 60, p, 0); assert.ok(!a.mon.has(q.id));
  for (const [how, who] of [[0, 0], [2, 0], [3, 0], [0, 1], [1, 1]]) { const o = place(), w = o.put(0, 6, 0, { hp: 50 }); o.wait(2000); o.jab(); o.a.how = how; o.a.hit(w, 1e4, o.a.p[who], 0); assert.equal(w.hp, 50, `${how} ${who}`); }
  { const o = place(), w = o.put(0, 6); o.wait(2000); o.jab(); o.tick(24); assert.ok(w.flat > o.a.T, 'it ends by itself'); }
});
test('one state leaves the parts of another as they are, on the page and in the picture', () => {
  const src = readFileSync(new URL('../src/arena.js', import.meta.url), 'utf8'), l = [...src.matchAll(/\.lost &= (\d+)/g)].map((m) => +m[1]); assert.ok(l.length >= 2); for (const q of l) for (const own of [64, 128, 192]) for (const snow of [16, 32, 48]) assert.equal((own | snow) & q, own);
  const ink = readFileSync(new URL('../src/fair.js', import.meta.url), 'utf8'); assert.match(ink, /vSnow=mod\(floor\(ls\.x\/16\.\),4\.\)/); assert.match(ink, /f1=mod\(floor\(ls\.x\/64\.\),2\.\),f2=mod\(floor\(ls\.x\/128\.\),2\.\)/);
});
test('above the size limit nothing changes', () => {
  for (const [kind, more] of [[4], [6], [7], [8], [2], [10], [0, { mini: 0 }], [1, { size: 1.7 }]]) { const s = place(), m = s.put(kind, 6, 0, more); s.wait(2000); const x = m.x, z = m.z, hp = m.hp, e = s.jab(); assert.deepEqual(e.ids, [], KINDS[kind].name); assert.equal(e.tock, m.id, KINDS[kind].name); s.wait(400); assert.deepEqual([m.x, m.z, m.hp], [x, z, hp]); assert.ok(!(m.dizzy > 0)); }
  const s = place(), m = s.put(0, 6, 0, { size: 1.5 }); s.wait(2000); assert.deepEqual(s.jab().ids, [m.id], 'just below the limit');
});
test('two at the same moment: only the first one counts', () => {
  const s = place({ says: [0, 0] }), m = s.put(0, 6); Object.assign(s.q, { x: 7.8, z: 18, yaw: 0 }); s.wait(2000); const one = s.jab(0), two = s.jab(1, Math.atan2(0.8, 6)); assert.deepEqual(one.ids, [m.id]); assert.deepEqual(two.ids, []); assert.equal(two.far, undefined); s.wait(200); assert.ok(Math.abs(far(m, s.p) - LONG.to) < 0.05);
});
test('what the next thrust does', () => {
  const s = place(), m = s.put(0, 7); s.wait(2000); s.jab(); s.wait(300); const e = s.jab(0, 0, 'upper'); assert.deepEqual(e.ups, [m.id]); assert.ok(m.air > s.a.T + 1); const j = place(), n = j.put(0, 7); j.wait(2000); j.jab(); j.wait(300); assert.deepEqual(j.jab().ids, [n.id], 'the ordinary one, too'); assert.ok(n.hp < n.max);
});

// ---------- the rows of moves ----------
const dance = (s, seq, gap = 420) => { s.wait(SEQ_CALM + 200); const at = s.log.length; for (const m of seq) { s.jab(0, 0, m); s.wait(gap); } s.tick(12); return s.log.slice(at).filter((m) => m.k === 'cast' && m.who === 0); };
test('every row of moves still works with nobody in line, and with somebody in line of a later thrust', () => {
  SPELLS.forEach((q, i) => { const s = place(); s.p.mana = 100; const l = dance(s, q.seq); assert.equal(l.length, 1, q.name); assert.equal(l[0].i, i); });
  SPELLS.forEach((q, i) => { const s = place(); s.p.mana = 100; s.wait(SEQ_CALM + 200); s.jab(0, 0, q.seq[0]); const m = s.put(0, 7); s.wait(420); for (const x of q.seq.slice(1)) { assert.equal(s.jab(0, 0, x).ids.length, 0, q.name); s.wait(420); } s.p.mana = 100; s.tick(12); assert.equal(s.had('cast').at(-1)?.i, i, q.name); assert.ok(m); });
  const s = place(); s.p.mana = 100; s.put(0, 7); const l = dance(s, SPELLS[0].seq); assert.equal(l.length, 0, 'the first thrust has found somebody'); assert.equal(s.had('punch')[0].ids.length, 1);
});
test('mashing never casts, and the rate stays the same', () => {
  const keys = ['jab', 'jab', 'hook', 'hook', 'upper']; for (const crowd of [0, 1]) { const s = place(); s.p.mana = 100; if (crowd) for (let i = 0; i < 6; i++) s.put(i % 2, 4 + i, (i % 3 - 1) * 0.4); s.wait(3000); let n = 0, rest = 0; const t0 = s.t; while (s.t < t0 + 10000) { const m = keys[n % 5], was = s.had('punch').length; s.jab(0, 0, m); if (s.had('punch').length > was) { n++; rest += PUNCH[m].rest * 1000; } s.wait(50); if (!((s.t - t0) % 100)) s.a.step(0.1); } assert.equal(s.had('cast').filter((m) => m.who === 0).length, 0); assert.ok(rest < 10000 + 700, `${n} punches, ${rest} ms`); if (crowd) assert.ok(s.had('punch').some((m) => m.far && m.ids.length), 'some of them count'); }
  const s = place(); s.put(0, 7); s.wait(3000); let k = 0; for (let i = 0; i < 40; i++) { const was = s.log.length; s.jab(); if (s.log.length > was) k++; s.wait(50); } assert.ok(k <= 2000 / 270 + 2, `${k}`);
});
test('the page counts the moves the way the referee does', () => {
  const r = dice(11), M = ['jab', 'jab', 'jab', 'hook', 'upper']; for (let n = 0; n < 60; n++) { const s = place(), mine = { seq: [], fresh: false }; s.wait(5000); for (let i = 0; i < 12; i++) { const m = M[Math.floor(r() * 5)], ref = free(s.p, s.t); assert.equal(free(mine, s.t), ref); s.jab(0, 0, m); row(mine, m, 1, s.t, false); assert.equal(mine.fresh, s.p.fresh || !!s.p.ends); if (s.p.ends) mine.fresh = false; s.wait(610 + r() * 1300); } }
});

// ---------- the robot friend ----------
test("the robot friend's part: when it counts, and how often it comes", () => {
  let one = 0; for (let seed = 0; seed < 30; seed++) {
    const s = night({ seed }), f = plays(s, 0.6, 3), { a, q } = s, bad = []; let hurt = null; s.tick(1400, () => { f(); const m = q.show?.id && a.mon.get(q.show.id); if (!m) { hurt = null; return; } hurt ??= m.hp; if (!q.show.up && m.hp < hurt) bad.push(a.T); });
    const from = s.had('show'), to = s.had('shown'), ok = to.filter((m) => m.ok); assert.equal(from.length, to.length); assert.ok(ok.length <= 2); if (ok.length) one++; assert.deepEqual(bad, [], 'no harm meanwhile');
    to.forEach((m, i) => { if (!m.ok) return; const pull = s.had('punch').find((e) => e.who === 1 && e.far && e.T >= from[i].T), up = s.had('punch').find((e) => e.who === 1 && e.m === 'upper' && e.T >= pull.T); assert.ok(pull.T - from[i].T >= SHOW.hold - 0.11, 'the order of the steps'); assert.ok(Math.abs(up.T - pull.T - SHOW.up) < 0.25); assert.ok(up.ups.includes(pull.ids[0])); assert.equal(s.had('die').filter((e) => e.glass && e.T > from[i].T && e.T < m.T).length, 0, 'no rare variant meanwhile'); });
  }
  assert.ok(one >= 27, `${one} of 30`);
  for (let seed = 0; seed < 6; seed++) { const s = night({ seed }), f = plays(s); s.tick(900, () => { f(); s.p.longs = 1; }); assert.ok(s.had('shown').filter((m) => m.ok).length <= 1, 'not needed any more'); }
  const old = night({ v: 1 }), f = plays(old); old.tick(600, f); assert.equal(old.had('punch').filter((m) => m.far).length + old.had('show').length, 0, 'not for a page from before');
});

// ---------- the rare variant ----------
test('the rare variant: its conditions and how often it comes', () => {
  const one = (o = {}, set = () => {}) => { const s = place(o.n); s.a.T = o.T ?? 20; const m = s.put(o.kind ?? 0, o.d ?? 6, 0, { hp: 1, ...(o.more || {}) }); s.a.how = o.how ?? 0; set(s, m); s.a.hit(m, 1e6, s.a.p[o.who ?? 0], 0, o.big ?? 0); return s.had('die').at(-1).glass; };
  for (const kind of [0, 1, 3]) assert.equal(one({ kind }), 1); for (const kind of [2, 5, 6]) assert.equal(one({ kind }), undefined, KINDS[kind].name);
  for (const [why, o, set] of [['time', { T: 8 }], ['how 1', { how: 1 }], ['how 2', { how: 2 }], ['how 3', { how: 3 }], ['big', { big: 2 }], ['near', { d: 2 }], ['view', { d: 14 }], ['size', { more: { size: 1.4 } }], ['who', { who: 1 }], ['version', { n: { v: 1 } }], ['others', {}, (s) => s.put(0, 0, 4.6)], ['state', {}, (s) => { s.p.state = 1; }], ['kinds', {}, (s) => s.put(4, 9, 4)], ['wave', {}, (s) => { s.a.wave = s.a.last; }], ['air', {}, (s, m) => { m.air = 99; }]]) assert.equal(one(o, set), undefined, why);
  assert.equal(one({}, (s) => s.put(0, 0, 5.4)), 1); assert.equal(one({ d: 2.6 }), 1); assert.equal(one({ d: 11.5 }), 1);
  let n = 0; for (let seed = 0; seed < 12; seed++) { const s = night({ seed, says: [1, 'bot'] }), f = plays(s, 0.8, 4), { a, p } = s, at = [], hit = a.ev; a.ev = function (m) { if (m.glass) { at.push(a.T); for (const o of a.mon.values()) assert.ok(far(o, p) >= GLASS.empty, `${far(o, p)}`); assert.ok(![...a.mon.values()].some((o) => KINDS[o.kind].boss)); } return hit.call(a, m); }; s.tick(2400, f); at.forEach((x, i) => assert.ok(x >= GLASS.first && (!i || x - at[i - 1] >= GLASS.again - 0.01), `${at}`)); n += at.length; } assert.ok(n > 6, `${n}`);
});
test('the numbers fit those of the other files', () => { assert.ok(LONG.to < PUNCH.upper.reach && LONG.to < PUNCH.jab.reach); assert.ok(waveHp(1) > 0); });
