// What is in view: where the friend stands, places, breaks, and the extra figure (shared/arenaview.js, shared/arenafriend.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, GIFT, KINDS, KNOWS } from '../shared/arena.js';
import { BODY, blocked, clear } from '../shared/fair.js';
import { POST } from '../shared/arenafriend.js';
import { BOX, GIFTED, NESTED, ONLY, PLAIN, VIEW, ahead, hooks } from '../shared/arenaview.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), yawTo = (x, z, X, Z) => Math.atan2(x - X, z - Z);
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/**
 * A match as it really begins, with a clock that only moves when we say so. says: what each of the two says with the first step (which evening it is, see EVENING), 'bot' for the robot, null for a page from before that knows nothing about it.
 */
function night({ v = KNOWS, says = [0, 'bot'], game = 'zombies', seed = 7, had = [] } = {}) {
  let t = 1000; const log = [], when = [], due = []; const a = new Arena({ game, day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') { log.push(m); when.push(a.T || 0); } } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => { if (n === 'bot') return a.bot(i); a.event(i, { k: 'm', ...(n === null ? {} : { v, n }), had: had[i] }); }); a.live = true; a.evening(); a.fresh(); a.next = a.duel ? 0 : 0.4; if (a.duel) for (const p of a.p) p.safe = 2;
  const s = { a, log, when, p: a.p[0], q: a.p[1], get t() { return t; }, had: (k) => log.filter((m) => m.k === k), tick(n = 1, each) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); each?.(); } return s; } }; return s;
}
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), off = (p, m) => Math.abs(wrap(yawTo(p.x, p.z, m.x, m.z) - p.yaw));
/** Somebody plays: turns to the nearest one there is, and shoots twice a second. hits: how often that works. */
function plays(s, i, hits = 0.6, every = 5) {
  const { a } = s, p = a.p[i], r = dice(90 + i); let n = 0; return () => { if (p.state || ++n % every) return; const l = [...a.mon.values()].filter((m) => clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => far(p, x) - far(p, y))[0]; if (!l) return; const y = yawTo(p.x, p.z, l.x, l.z); a.event(i, { k: 'm', x: p.x, z: p.z, y }); if (!p.guns[p.cur].mag) return a.event(i, { k: 'r' }); a.event(i, { k: 'f', a: y, x: l.x, z: l.z, h: r() < hits ? [[l.id, 0]] : [] }); };
}

/** Somebody who turns slowly: at most 1.5 radians a second, always towards the nearest one, and shoots at whoever is in front. */
function slowly(s, r = dice(3)) { const { a, p } = s; let n = 0, want = null, lone = 0; return () => { if (p.state || a.over) return; const l = [...a.mon.values()].filter((m) => !m.box || m.wait).sort((x, y) => far(p, x) - far(p, y)); lone = l.some((m) => off(p, m) < 0.37) ? 0 : lone + 0.1; want = l.find((m) => off(p, m) < 0.37 && clear(p.x, p.z, m.x, m.z, a.open)) || (lone > 1 ? l[0] : null); let y = p.yaw; if (want) { const q = wrap(yawTo(p.x, p.z, want.x, want.z) - y); y += Math.sign(q) * Math.min(Math.abs(q), 0.15); } a.event(0, { k: 'm', x: p.x, z: p.z, y }); if (++n % 5 || !want || off(p, want) > 0.2) return; if (!p.guns[p.cur].mag) return a.event(0, { k: 'r' }); a.event(0, { k: 'f', a: y, x: want.x, z: want.z, h: r() < 0.7 ? [[want.id, 0]] : [] }); }; }

test('twenty evenings with somebody who turns slowly: the friend stays out of the middle, somebody is always there, the breaks are short', () => {
  let n = 0, mid = 0, near = 0, seen = 0; const long = [], secs = []; for (let seed = 0; seed < 20; seed++) { const s = night({ seed: 300 + seed }), { a, p, q } = s, f = slowly(s); let gone = 0, most = 0, rest = 0; s.tick(2000, () => {
    f(); if (a.next && a.wave && a.next !== Infinity) { rest += 0.1; gone = 0; return; } if (rest) { assert.ok(rest > 2.3 && rest < 4.7, `a break of ${rest}`); rest = 0; } if (!a.wave || p.state || q.state || a.next === Infinity) { gone = 0; return; } n++; const d = far(p, q); if (off(p, q) < 0.12 && d < 6) mid++; if (d < 2.3) near++; if (off(p, q) < 0.42) seen++;
    gone = !a.mon.size || [...a.mon.values()].some((m) => off(p, m) < 0.45 && clear(p.x, p.z, m.x, m.z, a.open)) ? 0 : gone + 0.1; most = Math.max(most, gone); }); assert.ok(s.log.at(-1).saved); long.push(most); secs.push(a.T); }
  assert.ok(n > 10000); assert.ok(mid / n < 0.08, `in the middle ${mid / n}`); assert.ok(near / n < 0.025, `in your face ${near / n}`); assert.ok(seen / n > 0.7, `in the picture ${seen / n}`); long.sort((x, y) => x - y); assert.ok(long[17] <= 3.2, `nobody in sight for ${long.map((x) => x.toFixed(1))}`); secs.sort((x, y) => x - y); assert.ok(secs[10] > 80 && secs[10] < 105, `${secs.map(Math.round)}`);
});
test('the fighter keeps to one side, and goes over behind everybody or when you turn', () => {
  let n = 0, mid = 0, over = 0; for (let seed = 0; seed < 8; seed++) { const s = night({ says: [2, 'bot'], seed: 50 + seed }), { a, p, q } = s; let was = 0; s.tick(400, () => { p.hp = q.hp = 1e6; p.state = q.state = 0; p.yaw = wrap(p.yaw + 0.02 * Math.sin(a.T / 3)); if (a.T < 4) return; n++; const o = wrap(yawTo(p.x, p.z, q.x, q.z) - p.yaw), d = far(p, q); if (Math.abs(o) < 0.12 && d < 6) mid++; if (Math.abs(o) > 0.05) { if (was && Math.sign(o) !== was && d < 6.3) over++; was = Math.sign(o); } }); }
  assert.ok(mid / n < 0.08, `${mid / n}`); assert.ok(over < 14, `${over} times across your aim in five minutes`);
});
test('nobody ever gets a place in a wall, and most places are in view', () => {
  const s = night({ says: [1, 'bot'] }), { a, p } = s, r = dice(11); a.wave = 2; let n = 0, front = 0, left = 0; for (let k = 0; n < 5000; k++) { Object.assign(p, { x: r() * 40 - 20, z: r() * 40 - 20, yaw: r() * 6.28 }); if (blocked(p.x, p.z, BODY, a.open)) continue; n++; a.wave = 1 + n % 9; for (const what of ['one', 'mini', 'boss']) { const at = hooks.place(a, p, 0, what); if (!at) continue; assert.ok(!blocked(...at, 0.36, a.open), `${what} ${at}`); } const at = ahead(a, p, 6.5, 9.5, 0.3); if (at) { front++; const q = wrap(yawTo(p.x, p.z, ...at) - p.yaw); assert.ok(Math.abs(q) < 0.31 && Math.hypot(at[0] - p.x, at[1] - p.z) > 6.4); if (q > 0) left++; } } assert.ok(front > 1000 && left > front * 0.2);
});
test('nobody in view: a new place for the nearest one, but not at the cost of the other player, and not while you spin', () => {
  const set = (says) => { const s = night({ says, seed: 4 }), { a, p, q } = s; s.tick(6); a.mon.clear(); a.wave = 2; a.left = 0; a.next = 0; a.waveT = -99; a.pace = 1e9; Object.assign(p, { x: 7, z: 18, yaw: 0, view: undefined }); Object.assign(q, { x: 7, z: 3, yaw: Math.PI, view: undefined }); p.safe = q.safe = 1e9; return { ...s, add: (x, z, o = {}) => Object.assign(a.spawn(0, [x, z], undefined, { wait: 0 }), { still: true }, o) }; };
  let s = set([1, 'bot']); s.a.bot(1); s.a.think = () => {}; const m = s.add(7, 20.3); s.tick(8); assert.equal(s.had('blink').length, 0); s.tick(12); assert.equal(s.had('blink').length, 1); assert.ok(off(s.p, m) < 0.3 && far(s.p, m) > 5.5 && far(s.p, m) < 8.6); s.tick(30); assert.equal(s.had('blink').length, 1, 'in view');
  s = set([1, 'bot']); s.a.think = () => {}; s.add(7, 20.3); const whirl = () => { s.p.yaw = Math.sin(s.a.T * 8) * 0.8; }; s.tick(10, whirl); assert.equal(s.had('blink').length, 0, 'not while turning'); s.tick(8, whirl); assert.equal(s.had('blink').length, 1, 'but not for ever'); s = set([1, 'bot']); s.a.think = () => {}; for (const o of [{ mini: true }, { pile: {} }, { apart: true }]) s.add(7, 20.3, o); s.tick(40); assert.equal(s.had('blink').length, 0, 'not these');
  s = set([1, 1]); s.p.yaw = Math.PI; Object.assign(s.q, { z: 16, yaw: 0 }); const his = s.add(7.3, 9); assert.ok(clear(7, 16, 7.3, 9, s.a.open)); s.tick(40); assert.equal(s.had('blink').length, 0, 'he is in the other picture'); assert.ok(Math.hypot(his.x - 7.3, his.z - 9) < 0.5);
});
test('somebody large out of view comes back in time', () => {
  const s = night({ says: [1, 'bot'], seed: 4 }), { a, p, q } = s; s.tick(6); a.mon.clear(); a.wave = 2; a.left = 0; a.next = 0; a.think = () => {}; a.weird = () => {}; p.safe = q.safe = 1e9; const spots = []; for (let x = -18; x < 19; x += 3) for (let z = -18; z < 19; z += 3) if (!blocked(x, z, 1.3, a.open)) spots.push([x, z]); let n = 0, long = 0;
  for (const kind of [4, 6, 7, 8]) for (const [i, at] of spots.entries()) { const o = spots[(i * 7 + 5) % spots.length], d = Math.hypot(o[0] - at[0], o[1] - at[1]); if (d > 13 || d < 3 || clear(...o, ...at, a.open)) continue; a.mon.clear(); a.goo.length = 0; Object.assign(p, { x: o[0], z: o[1], view: undefined, yaw: Math.atan2(o[0] - at[0], o[1] - at[1]) }); const m = a.spawn(kind, at, undefined, { wait: 0 }); m.hp = m.max = 1e6; let t = 0; while (t < 80 && !(clear(p.x, p.z, m.x, m.z, a.open, 0.35) && (m.nookT > a.T || off(p, m) < 0.5))) { s.tick(1); t++; } n++; if (t > 40) long++; }
  assert.ok(n > 20, `${n}`); assert.ok(long <= n * 0.05, `${long} of ${n} took more than four seconds`);
});
test('between two people nobody is pushed about, not even by a hair', () => { const s = night({ says: [0, 0], seed: 8 }), { p, q } = s; Object.assign(q, { x: p.x + 0.8, z: p.z + 0.6 }); const was = [q.x, q.z, q.yaw, p.x, p.z, p.yaw]; s.tick(300); assert.deepEqual([q.x, q.z, q.yaw, p.x, p.z, p.yaw], was); });

/** The extra figure, and nothing else about. n: which variant. */
function boxed(n, says = [1, 'bot']) { const s = night({ says, seed: 21 }), { a, p } = s; s.tick(6); a.mon.clear(); a.left = 0; a.think = a.cakes = () => {}; a.pace = 1e9; Object.assign(p, { x: 7, z: 18, yaw: 0 }); p.safe = 1e9; a.boxN = n; a.wave = 2; a.next = 0; a.waveT = -99; s.log.length = s.when.length = 0; s.tick(1); s.tick(11); s.l = () => [...a.mon.values()].filter((m) => m.box); return s; }
const shot = (s, m) => { s.p.guns[0].mag = 9; s.p.pull = 0; s.a.hit(m, 40, s.p, 0); };
test('the extra figure: when it moves, where it stays, and what follows', () => {
  const s = boxed(0), { a, p } = s, m = s.l()[0]; assert.ok(m, 'not there'); assert.equal(s.had('new')[0].box, PLAIN); let way = 0; a.next = 1e9; const y = p.yaw; for (let k = 0; k < 120; k++) { const { x, z } = m, seen = off(p, m) < BOX.turn; s.tick(); const d = Math.hypot(m.x - x, m.z - z); if (seen) assert.equal(d, 0, 'seen'); way += d; assert.ok(!blocked(m.x, m.z, 0.35, a.open)); } assert.ok(way > 1.5, `${way} m`); assert.ok(off(p, m) < 0.5);
  p.yaw = yawTo(p.x, p.z, m.x, m.z); const at = [m.x, m.z]; s.tick(20); assert.deepEqual([m.x, m.z], at); assert.notEqual(y, p.yaw); const hp = m.hp; a.hit(m, 500, s.q, 0); assert.ok(m.box, 'not by the robot'); shot(s, m); assert.ok(!m.box && a.mon.has(m.id)); assert.equal(s.had('unbox').length, 1); shot(s, m); assert.equal(m.hp, hp, 'a pause'); const d = far(p, m); s.tick(34); assert.ok(far(p, m) > d + 1.5, 'further away'); s.tick(12); assert.ok(!m.shy && !m.apart, 'and back again'); const cash = p.cash; a.hit(m, 1e5, p, 0); assert.ok(!a.mon.has(m.id)); assert.ok(p.cash >= cash + KINDS[0].pay + BOX.pay);
});
test('the other variants', () => {
  let s = boxed(1); s.a.next = 1e9; let m = s.l()[0]; assert.equal(m.box.n, GIFTED); shot(s, m); const g = s.had('drop'); assert.equal(g.length, 1); assert.ok(g[0].type >= GIFT); s = boxed(2); s.a.next = 1e9; assert.deepEqual(s.l().map((o) => o.box.n), [PLAIN, ONLY]); m = s.l()[1]; const at = [m.x, m.z]; s.tick(30); assert.deepEqual([m.x, m.z], at, 'this variant stays'); shot(s, m); assert.ok(!s.a.mon.has(m.id)); assert.equal(s.had('unbox')[0].w, ONLY); assert.equal(s.had('die').length, 0);
  s = boxed(3); s.a.next = 1e9; [m] = s.l(); shot(s, m); assert.equal(s.had('unbox')[0].w, NESTED); shot(s, m); assert.ok(m.box, 'one at a time'); s.tick(6); shot(s, m); assert.ok(!m.box && s.a.mon.has(m.id));
});
test('no wave waits for the extra figure, all evenings end, and a page from before never hears of any of it', () => {
  for (const n of [0, 2, 3]) { const s = boxed(n), { a, p } = s, was = s.l(); assert.ok(was.length); a.next = 0; a.breakT = 0; p.yaw = Math.PI; s.tick(BOX.alone * 10 * (n ? 3 : 1) + 8); assert.ok(was.every((m) => !m.box || !a.mon.has(m.id)), `turn ${n}`); assert.ok(s.had('unbox').every((m) => m.who === -1)); }
  let all = 0; for (let seed = 0; seed < 4; seed++) { const s = night({ seed }), f = plays(s, 0); s.tick(2000, f); all += s.had('new').filter((m) => m.box).length; assert.ok(s.log.at(-1).saved); assert.ok(s.had('unbox').length); const o = night({ seed, v: 1 }), g = plays(o, 0); o.tick(2000, g); assert.ok(o.log.at(-1).saved); assert.equal(o.had('new').filter((m) => 'box' in m).length + o.had('unbox').length, 0); } assert.ok(all >= 12, `${all}`);
  for (const law of [1, 2]) { const s = night({ says: [1, 'bot'] }), { a } = s; a.law = law; a.wave = 1; hooks.clear(a, 1); hooks.step(a, 0.1); assert.ok(!a.boxAt); }
});
test('evening 0: short breaks, places in view, and the portal stays its eight seconds', () => {
  const s = night({ says: [1, 'bot'], seed: 6 }), { a, p } = s, f = plays(s, 0, 1, 3); let t = 0, w = 0, n = 0; s.tick(1500, () => { p.hp = 100; p.state = 0; f(); if (a.wave !== w) { if (t) { const d = a.T - t; assert.ok(d > 2.4 && d < 4.8, `${d}`); n++; t = 0; } w = a.wave; } if (a.next && a.wave && !t) { t = a.T; const g = s.had('portal').at(-1); if (a.portal && g?.x === a.portal.x) { assert.ok(Math.hypot(g.x - p.x, g.z - p.z) < 8); assert.ok(Math.abs(a.portal.till - a.T - 8) < 0.2); } } }); assert.ok(n > 2); assert.ok(s.had('drop').every((d) => !(d.z === 3.2 && (d.x === 0 || d.x === 1.4)))); assert.ok(VIEW.pause < 4.6 && POST.room >= 2.4);
});
