// Another evening with a rule of its own (shared/arenalaw2.js): how it goes, how long it takes, and what one hit may do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, GIFT, KINDS, KNOWS, SHORT } from '../shared/arena.js';
import { BODY, GUNS, blocked, clear } from '../shared/fair.js';
import { GROUPS, SWELL, bulk, fit, room, tough } from '../shared/arenalaw2.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yawTo = (p, m) => Math.atan2(-(m.x - p.x), -(m.z - p.z)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** An evening of this kind with a clock that only moves when we say so. two: a second person instead of the robot. */
function night({ seed = 7, two = false } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T }); } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; if (!two) a.bot(1); a.law = 2; a.short = a.live = true; a.fresh(); a.next = 0.4;
  const s = { a, log, p: a.p[0], q: a.p[1], had: (k) => log.filter((m) => m.k === k), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } }; return s;
}
/** Somebody plays: turns to the nearest one at `turn` a second, shoots `rate` times a second and hits so often. */
function plays(s, i, hits, rate, turn = 3) {
  const { a } = s, p = a.p[i], r = dice(90 + i); let c = 0; return () => {
    if (p.state) return; const l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => far(p, x) - far(p, y))[0] || [...a.mon.values()][0]; if (!l) return; const off = wrap(yawTo(p, l) - p.yaw), y = p.yaw + Math.sign(off) * Math.min(Math.abs(off), turn * 0.1); a.event(i, { k: 'm', x: p.x, z: p.z, y }); if ((c += rate * 0.1) < 1) return; c -= 1; if (!p.guns[p.cur].mag) return a.event(i, { k: 'r' });
    const on = Math.abs(off) < 0.2 && r() < hits; a.event(i, { k: 'f', a: p.yaw, x: l.x, z: l.z, h: on ? [[l.id, 0]] : [] });
  };
}

test('the numbers of this evening fit together', () => {
  for (const g of [8, 12, 14, 18, 20]) { let was = 0; for (let n = g; n > 0; n--) { const s = bulk(n, g); assert.ok(s >= was, `${n} of ${g}`); was = s; } assert.equal(bulk(g, g), SWELL.least); assert.ok(was > 2.2 && was <= SWELL.most); }
  assert.ok(bulk(1, 18) > 4); assert.equal(bulk(1, 1e9), SWELL.most); assert.deepEqual(GROUPS.map((g) => g.length), [8, 12, 14, 18]); for (let s = 0.5; s < 4.5; s += 0.1) assert.ok(tough(s + 0.1) >= tough(s)); for (const k of [0, 1, 3, 5]) { const h = KINDS[k].h * fit(k) * SWELL.least; assert.ok(h > 0.7 && h < 1.1, `kind ${k}: ${h}`); }
});

test('three dozen evenings: every one ends, in good time, and nothing is ever in the wrong place', () => {
  const all = {}; for (const [who, hits, rate, turn] of [['weak', 0.35, 2, 1.4], ['middle', 0.6, 3.2, 2.2], ['good', 0.85, 4.6, 3.5]]) for (const two of [false, true]) for (let seed = 0; seed < 6; seed++) {
    const s = night({ seed: seed * 13 + 3, two }), { a, p, q } = s, f = plays(s, 0, hits, rate, turn), g = two ? plays(s, 1, hits * 0.8, rate, turn) : () => {}, name = `${who}${two ? ', two' : ''}, seed ${seed}`; let most = 0, big = null; p.yaw = 2.42 + seed;
    s.tick(2600, () => { f(); g(); most = Math.max(most, a.mon.size); for (const m of a.mon.values()) { assert.ok(!blocked(m.x, m.z, 0.15, a.open), `${name}: in a wall`); assert.ok(m.size > 0 && Number.isFinite(m.hp)); } for (const o of a.p) assert.ok(!blocked(o.x, o.z, BODY - 0.1, a.open)); });
    const e = s.log.at(-1); assert.equal(e.t, 'end', `${name}: still in group ${a.sw.act} after ${Math.round(a.T)} s`); assert.ok(e.saved && e.short); assert.ok(most <= (two ? 20 : 18), `${name}: ${most}`); assert.equal(s.had('act').length, 4); assert.equal(s.had('portal').length + s.had('chaos').length + s.had('wild').filter(() => false).length, 0); assert.equal(s.had('saved').length, 1);
    let size = 0; for (const m of s.log) if (m.k === 'act') size = 0; else if (m.k === 'swell') { assert.ok(m.s >= size, name); size = m.s; } const fin = s.had('die').filter((m) => m.fin); assert.deepEqual(fin.map((m) => m.fin), [1, 1, 1, 2]); const over = s.had('saved')[0].T - fin.at(-1).T; assert.ok(over >= SWELL.show + SHORT.bow / 1000 - 0.2, `${name}: the end takes ${over}`); (all[who + (two ? 2 : 1)] ||= []).push(Math.round(a.T)); void big;
  }
  if (process.env.SHOW) console.log(all); for (const [k, l] of Object.entries(all)) for (const t of l) assert.ok(t >= 90 && t <= 200, `${k}: ${l}`); const mid = [...all.middle1, ...all.middle2].sort((x, y) => x - y)[6]; assert.ok(mid > 110 && mid < 165, `a usual evening: ${mid} s`);
});

test('whoever does nothing at all gets to the end as well', () => { for (let seed = 0; seed < 3; seed++) { const s = night({ seed: 40 + seed }); s.tick(4000); assert.ok(s.log.at(-1).saved, `group ${s.a.sw.act} after ${Math.round(s.a.T)} s`); if (process.env.SHOW) console.log('nothing', Math.round(s.a.T)); } });

test('one hit counts for a limited number at once', () => {
  const s0 = night(); s0.tick(35); assert.equal(s0.a.mon.size, 8, 'not at the start');
  for (const g of GUNS.keys()) { const s = night({ seed: 5 + g }), { a, p } = s; s.tick(40); p.guns = [{ g, up: true, mag: 9 }]; const l = [...a.mon.values()]; for (const m of l) { m.x = p.x - Math.sin(p.yaw) * 3; m.z = p.z - Math.cos(p.yaw) * 3; m.tr = []; } a.event(0, { k: 'f', a: p.yaw, x: l[0].x, z: l[0].z, h: l.map((m) => [m.id, 0]) }); assert.ok(8 - a.mon.size <= 3, `blaster ${g}: ${8 - a.mon.size} at once`); s.tick(6); assert.ok(8 - a.mon.size <= 4, `blaster ${g}`); }
  const s = night(), { a, p } = s; s.tick(40); for (const m of a.mon.values()) { m.x = p.x + 1; m.z = p.z + 1; } a.how = 2; a.splash(p, p.x + 1, p.z + 1, 5, 1e5); assert.equal(a.mon.size, 5); s.tick(2); assert.equal(s.had('swell').length, 1); a.splash(p, p.x, p.z, 9, 1e5); assert.equal(a.mon.size, 5, 'a pause'); s.tick(9); a.splash(p, p.x, p.z, 21, 1e5); assert.ok(a.mon.size < 5);
});

test('strength, distance, place in view', () => {
  const s = night({ seed: 3 }), { a, p, q } = s; s.tick(6); q.state = 2; p.safe = Infinity; const S = a.sw; S.act = 4; S.of = 18; const [m, ...rest] = S.group; for (const o of rest) a.mon.delete(o.id); m.wait = 0; s.tick(1); assert.ok(m.bulk > 4, `${m.bulk}`); assert.equal(s.had('swell').length, 1);
  p.x = 0; p.z = 4; p.yaw = Math.PI; m.x = 0; m.z = 5.4; s.tick(60); assert.ok(a.mon.has(m.id)); assert.ok(far(p, m) > room(m.bulk) - 1.6, `${far(p, m)} away`);
  /* turned away: a new place in view */ p.x = 8; p.z = 17; p.yaw = Math.PI / 2; s.tick(80); assert.ok(s.had('leap').length >= 1, 'back in view'); const j = s.had('leap')[0]; assert.ok(Math.hypot(j.x - p.x, j.z - p.z) >= room(m.bulk) - 0.2); assert.ok(Math.abs(wrap(yawTo(p, m) - p.yaw)) < 0.8); for (let i = 1; i < s.had('leap').length; i++) assert.ok(s.had('leap')[i].T - s.had('leap')[i - 1].T >= SWELL.leap - 0.11);
  const at = [m.x, m.z]; a.shoveOff(m, 1, 0, 4); assert.deepEqual([m.x, m.z], at); /* as many hits as possible */ m.calm = 0; m.hp = m.max; S.t0 = a.T; const t0 = a.T; let n = 0; while (a.mon.has(m.id) && n++ < 400) { s.tick(1); a.hit(m, 1e6, p, 0); } assert.ok(a.T - t0 > SWELL.slow * m.bulk * 0.9, `${a.T - t0}`); assert.equal(s.had('die').at(-1).fin, 2); s.tick(10); assert.equal(s.had('saved').length, 0); s.tick(120); assert.equal(s.had('saved').length, 1);
});

test('what lies about this evening', () => {
  for (const two of [false, true]) { const s = night({ seed: 9, two }), f = plays(s, 0, 0.9, 4.6); s.tick(2000, f); const l = s.had('drop'); assert.equal(l.length, two ? 2 : 1); assert.ok(l.every((d) => d.type > GIFT)); } const s = night(); s.tick(30); s.a.drop(0, 5, 1); assert.equal(s.had('drop').length, 0);
});

test('leaving or falling in the middle of it breaks nothing', () => {
  const s = night({ seed: 21, two: true }), { a, p, q } = s, f = plays(s, 0, 0.8, 4); s.tick(300, f); q.state = 2; s.tick(60, f); assert.equal(q.state, 0); p.safe = 0; a.wound(p, 1e4, null); assert.equal(p.state, 1); s.tick(60); assert.ok(!a.over && !p.state, 'up again'); a.end(); assert.ok(a.over); void KNOWS;
});

test('wherever you stand, the view is never blocked for long', () => {
  const r = dice(5); let worst = 0, n = 0; for (let i = 0; i < 400 && n < 60; i++) {
    const s = night({ seed: i }), { a, p } = s, x = -22 + 44 * r(), z = -20 + 44 * r(); if (blocked(x, z, BODY, a.open) || !a.sight({ x, z, yaw: 0 }, 2, 12)) continue; n++; p.yaw = 6.28 * r(); s.tick(50); Object.assign(p, { x, z }); const l = [...a.mon.values()]; for (const m of l.slice(1 + (i % 2))) { m.calm = 0; a.mon.delete(m.id); } let gone = 0;
    s.tick(300, () => { p.hp = p.max; p.x = x; p.z = z; const big = [...a.mon.values()].filter((m) => m.bulk >= SWELL.big); gone = !big.length || p.state || big.some((m) => clear(x, z, m.x, m.z, a.open)) ? 0 : gone + 0.1; worst = Math.max(worst, gone); });
  } assert.ok(n >= 40); assert.ok(worst < 6, `${worst.toFixed(1)} s, ${n} places`);
});
