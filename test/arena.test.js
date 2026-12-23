// The haunted funfair: whole games are played in fast forward, and every kind of cheating is tried.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, BLEED, CHAOS, DIMS, HELP, KINDS, LAST_WAVE, MANA, POTION, POTIONS, PUNCH, RUN, SPELLS, SPLATS, STRING, stepsOf, waveHp } from '../shared/arena.js';
import { BODY, GUNS, HOLES, PERKS, SPOTS, STARTS, WARPS, areas, blocked, clear, field, slide, steps } from '../shared/fair.js';

/** The same dice every time, so a failure can be found again. */
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A match whose clock only moves when we say so. tick() is a tenth of a second. */
function match({ game = 'zombies', seed = 7, quiet = true } = {}) {
  let t = 1000; const log = [], mine = [[], []], due = []; const a = new Arena({ game, now: () => t, rand: dice(seed), send: (i, m) => { if (m.k !== 's' || !quiet) mine[i].push(m); if (!i && m.k !== 's') log.push(m); if (!i && m.k === 's') s.snap = m; } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = a.live = true; a.next = a.duel ? 0 : Infinity;
  const s = { a, log, mine, due, p: a.p[0], q: a.p[1], get t() { return t; }, skip(ms) { t += ms; }, tick(n = 1) { while (n-- > 0 && !a.over) { t += 100; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) { const f = due.splice(i--, 1)[0][1]; if (!a.over) f(); } a.step(0.1); } }, had: (k) => log.filter((m) => m.k === k), put(kind, x, z, hp) { const m = a.spawn(kind, [x, z, 0]); m.wait = 0; m.sp = 0; if (hp) m.hp = m.max = hp; return m; } }; return s;
}
const at = (p, m) => Math.atan2(-(m.x - p.x), -(m.z - p.z));

test('the map: nobody starts in a wall, everything can be reached, and gates really are shut', () => {
  for (const [x, z] of STARTS) assert.ok(!blocked(x, z, BODY, [false, false])); const o = [true, true], f = field(...STARTS[0], o), shut = field(...STARTS[0], [false, false]);
  for (const s of SPOTS) { let ok = false; for (let a = 0; a < 6.28; a += 0.3) for (const r of [1.2, 2, 2.8]) { const x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r; if (!blocked(x, z, BODY, o) && steps(f, x, z) >= 0) ok = true; } assert.ok(ok, `cannot reach ${s.k} at ${s.x}, ${s.z}`); }
  for (const h of HOLES) { assert.ok(steps(f, h[0], h[1]) >= 0, `hole ${h}`); assert.equal(steps(shut, h[0], h[1]) >= 0, areas([false, false])[h[2]], `hole ${h} with the gates shut`); }
  const p = { x: STARTS[0][0], z: STARTS[0][1] }; for (let i = 0; i < 4000; i++) { slide(p, Math.sin(i * 0.7) * 0.4, Math.cos(i * 0.31) * 0.4, BODY, [false, false]); assert.ok(!blocked(p.x, p.z, BODY - 0.11, [false, false]), 'pushed into a wall'); }
});

test('two robots play whole games, and every one of them ends', () => {
  const waves = []; for (let k = 0; k < 6; k++) { const s = match({ seed: 40 + k }); s.a.next = 0.5; s.a.bot(0); s.a.bot(1); s.tick(24000); assert.ok(s.a.over, 'the game never ended'); const e = s.log.at(-1); assert.equal(e.t, 'end'); assert.equal(e.winner, -2); assert.ok(e.wave >= 1 && e.wave <= LAST_WAVE); assert.equal(e.stats.length, 2); waves.push(e.wave); }
  assert.ok(waves.reduce((a, b) => a + b) / 6 >= 3, `robots only reached ${waves}`);
});

test('a snapshot stays small and in whole numbers even in the biggest crowd', () => {
  const s = match({ quiet: false }); s.a.wave = 12; for (let i = 0; i < 18; i++) s.a.spawn(i % 4); s.tick(); const txt = JSON.stringify(s.snap); assert.ok(txt.length < 700, `${txt.length} bytes`); assert.ok(s.snap.m.every(Number.isInteger)); assert.equal(s.snap.m.length, 18 * 5);
});

test('walking: no walls, no gates, no teleporting, no running faster than your feet', () => {
  const s = match(), { a, p } = s; s.skip(1000); const [x, z] = [p.x, p.z]; a.event(0, { k: 'm', x: 15, z: 15, y: 0 }); assert.deepEqual([p.x, p.z], [x, z]); assert.equal(s.mine[0].at(-1).k, 'fix');
  p.x = -2.2; p.z = 1; a.event(0, { k: 'm', x: -2.2, z: 0.1, y: 0 }); const held = p.z; s.skip(2000); a.event(0, { k: 'm', x: -8, z: -0.4, y: 0 }); assert.ok(p.z >= held - 1e-9, 'walked into the wall');
  for (const bad of [NaN, Infinity, '3', null, undefined, {}]) { a.event(0, { k: 'm', x: bad, z: 4, y: 0 }); a.event(0, { k: 'm', x: 0, z: 4, y: bad }); assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.yaw)); }
  Object.assign(p, { x: -8, z: 5, room: 0, seen: s.t }); let far = 0; for (let i = 0; i < 100; i++) { s.skip(50); const z0 = p.z; a.event(0, { k: 'm', x: -8, z: p.z + 0.6 > 17 ? 5 : p.z + 0.6, y: 0 }); if (p.z > z0) far += p.z - z0; } assert.ok(far < RUN * 1.3 * 5, `ran ${far.toFixed(1)} m in five seconds`);
  Object.assign(p, { x: -8, z: 5, room: 1, seen: s.t }); for (let i = 0; i < 60; i++) { s.skip(80); const q = { x: p.x, z: p.z }; slide(q, 0, RUN * 0.08, BODY, a.open); const n = s.mine[0].length; a.event(0, { k: 'm', x: q.x, z: q.z, y: 0 }); assert.equal(s.mine[0].length, n, 'an honest walker was pulled back'); if (q.z > 16) break; }
});

test('shooting: rate, range, walls, reloading and invented monsters', () => {
  const s = match(), { a, p } = s; p.x = -8; p.z = 8; a.wave = 1; const m = s.put(0, -8, 12, 1e5), shot = (o = {}) => a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]], ...o }), lost = () => { const d = 1e5 - m.hp; m.hp = 1e5; return Math.round(d); };
  for (let i = 0; i < 200; i++) shot(); assert.ok(lost() <= GUNS[0].dmg * 3, 'emptied a blaster in no time'); p.guns[0].mag = 999; let n = 0; for (let i = 0; i < 100; i++) { s.skip(20); shot(); } n = lost() / GUNS[0].dmg; assert.ok(n <= GUNS[0].rate * 2 + 2, `${n} shots in two seconds`); assert.ok(n >= GUNS[0].rate * 2 - 2);
  s.skip(1000); shot({ a: at(p, m) + 1.5 }); assert.equal(lost(), 0, 'hit something behind you'); s.skip(1000); for (const h of [[[999, 1]], [['p', 1]], [null], 'x', [[m.id]], [[{}, 1]], [[m.id, 0], [m.id, 0], [m.id, 0]]]) { s.skip(500); shot({ h }); } assert.ok(lost() <= GUNS[0].dmg * 2, 'the same monster counted several times'); for (const bad of [NaN, null, 'a']) { s.skip(500); shot({ a: bad }); } assert.equal(lost(), 0);
  p.guns[0].mag = 1; s.skip(500); shot(); s.skip(500); shot(); assert.equal(lost(), GUNS[0].dmg, 'shot with an empty blaster'); a.event(0, { k: 'r' }); s.skip(300); shot(); assert.equal(lost(), 0, 'shot while reloading'); s.skip(GUNS[0].load * 1000); shot(); assert.equal(lost(), GUNS[0].dmg);
  const w = s.put(0, -8, -8, 1e5); s.skip(1000); assert.ok(!clear(p.x, p.z, w.x, w.z, a.open)); a.event(0, { k: 'f', a: at(p, w), h: [[w.id, 1]] }); assert.equal(w.hp, 1e5, 'shot through a wall'); a.event(0, { k: 'w', i: 7 }); a.event(0, { k: 'w', i: '1' }); assert.equal(p.cur, 0);
});

test('a late shot from far away still counts, an ancient one does not', () => {
  const s = match(), { a, p } = s; p.x = -8; p.z = 8; const m = s.put(0, -12, 12, 1e5); s.tick(); const old = at(p, m); m.x = -5; s.tick(2); a.event(0, { k: 'f', a: old, h: [[m.id, 0]] }); assert.ok(m.hp < 1e5, 'a 200 ms late hit was refused'); m.hp = 1e5; s.tick(9); a.event(0, { k: 'f', a: old, h: [[m.id, 0]] }); assert.equal(m.hp, 1e5);
});

test('every fist move does its own thing', () => {
  const s = match(), { a, p } = s; p.x = -8; p.z = 8; a.wave = 1; const hit = (m, k, side = 1) => { s.skip(900); a.event(0, { k: 'p', m: k, s: side, a: at(p, m) }); return s.had('punch').at(-1); };
  const j = s.put(0, -8, 9.4, 1e5); let e = hit(j, 'jab'); assert.deepEqual(e.ids, [j.id]); assert.ok(j.z > 9.6, 'a jab pushes'); const far = s.put(0, -8, 14, 1e5); assert.deepEqual(hit(far, 'jab').ids.includes(far.id), false, 'arms are not that long'); a.mon.clear();
  const h = s.put(0, -8, 9.4, 1e5); hit(h, 'hook', 1); assert.ok(h.dizzy > a.T, 'a hook makes dizzy'); assert.ok(Math.abs(h.x + 8) > 0.2, 'and sends them sideways'); a.mon.clear();
  const u = s.put(0, -8, 9.4, 1e5), by = s.put(0, -8, 10.6, 1e5); e = hit(u, 'upper'); assert.ok(e.ups.includes(u.id)); assert.ok(u.air > a.T, 'an uppercut launches'); const hp = by.hp; s.tick(18); assert.equal(s.had('flop').length >= 1, true); assert.ok(by.hp < hp, 'landing splats the neighbours'); a.mon.clear();
  p.hp = 100; hit(j, 'duck'); a.wound(p, 30, j); assert.equal(p.hp, 100, 'ducked'); assert.equal(s.had('dodge').length, 1); s.tick(Math.ceil(PUNCH.duck.safe * 10) + 2); a.wound(p, 30, j); assert.ok(p.hp < 100);
  const boss = s.put(4, -8, 10, 1e6); hit(boss, 'upper'); assert.ok(!boss.air, 'bosses do not fly'); const n = s.had('punch').length; for (let i = 0; i < 50; i++) a.event(0, { k: 'p', m: 'jab', s: 1, a: 0 }); assert.ok(s.had('punch').length - n <= 3, 'fifty punches at once'); for (const bad of ['constructor', '__proto__', 5, null]) { s.skip(900); a.event(0, { k: 'p', m: bad, a: 0 }); } s.skip(900); a.event(0, { k: 'p', m: 'jab', a: NaN }); assert.ok(s.had('punch').length - n <= 3);
});

test('a string of punches ends in a giant slap', () => { const s = match(), { a, p } = s; p.x = -8; p.z = 8; const m = s.put(4, -8, 10, 1e6); for (let i = 0; i < STRING; i++) { s.skip(400); a.event(0, { k: 'p', m: i % 2 ? 'jab' : 'hook', s: i % 2 ? 1 : 1, a: at(p, m) }); } assert.equal(s.had('slap').length, 1); assert.ok(s.had('punch').some((e) => e.c === STRING)); });

test('hand recipes cast their spell, light up step by step, and cost mana', () => {
  SPELLS.forEach((sp, i) => { const s = match(), { a, p } = s; p.x = -8; p.z = 8; p.mana = MANA; const m = s.put(0, -8, 11, 1e5); sp.seq.forEach((k, j) => { s.skip(640); a.event(0, { k: 'p', m: k, s: j % 2 ? 1 : -1, a: at(p, m) }); if (j < sp.seq.length - 1) assert.equal(stepsOf(p.seq, i), j + 1, `${sp.name} step ${j}`); }); const c = s.had('cast'); assert.equal(c.length, 1, sp.name); assert.equal(c[0].i, i); s.tick(12); assert.ok(m.hp < 1e5 || m.ice, `${sp.name} did nothing`); });
  const s = match(), { a, p } = s; p.mana = SPELLS[0].cost - 1; a.event(0, { k: 'c', i: 0, a: 0 }); assert.equal(s.had('cast').length, 0, 'magic without mana'); assert.equal(s.mine[0].at(-1).k, 'nomana'); p.mana = MANA; for (let i = 0; i < 30; i++) a.event(0, { k: 'c', i: 0, a: 0 }); assert.equal(s.had('cast').length, 1, 'thirty fireballs at once'); assert.ok(p.mana <= MANA - SPELLS[0].cost + 0.01); for (const i of [9, -1, 1.5, '0', null]) { s.skip(2000); p.mana = MANA; a.event(0, { k: 'c', i, a: 0 }); } s.skip(2000); a.event(0, { k: 'c', i: 1, a: 'x' }); assert.equal(s.had('cast').length, 1);
});

test('potions: all five work, and only when you have one', () => {
  const s = match(), { a, p, q } = s; a.event(0, { k: 'd' }); assert.equal(s.had('gulp').length, 0); q.x = 8; q.z = 16; for (let k = 0; k < POTIONS.length; k++) { a.drop(p.x, p.z, POTION + k); s.tick(); assert.equal(p.potion, k); a.event(0, { k: 'd' }); assert.equal(s.had('gulp').at(-1).type, k); assert.ok(a.has(p, k)); assert.equal(p.potion, -1); s.tick(Math.ceil(POTIONS[k].secs * 10) + 2); assert.ok(!a.has(p, k), `${POTIONS[k].name} never wears off`); }
  p.fx[2] = a.T + 5; const m = s.put(0, p.x + 3, p.z, 1e5); m.sp = 1; q.state = 2; const x = m.x; s.tick(10); assert.ok(Math.abs(m.x - x) < 0.4, 'nobody chases someone they cannot see'); assert.equal(p.hp, p.max);
});

test('shopping: right price, right place, and gates open the way', () => {
  const s = match(), { a, p } = s, g = SPOTS.findIndex((q) => q.k === 'gate' && q.i === 0), S = SPOTS[g]; p.cash = 1e5; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], false, 'opened a gate from across the fair'); p.x = S.x; p.z = S.z + 1.5; p.cash = S.cost - 1; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], false, 'opened a gate without paying'); p.cash = S.cost; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], true); assert.equal(p.cash, 0);
  p.cash = 1e5; for (let i = 0; i < SPOTS.length; i++) { const q = SPOTS[i], c = p.cash, n = s.had('use').length + s.had('ride').length; p.state = 0; p.x = q.x; p.z = q.z; a.event(0, { k: 'u', i }); if (q.k === 'gate' && a.open[q.i] && c === p.cash) continue; assert.equal(s.had('use').length + s.had('ride').length, n + 1, `${q.k} ${i}`); assert.equal(c - p.cash, q.cost); } assert.ok(p.guns.length <= 2); assert.equal(p.perks.length, PERKS.length); for (const i of [-1, 99, 'a', null, 1.5]) a.event(0, { k: 'u', i });
});

test('going down, being helped up, and running out of time', () => {
  const s = match(), { a, p, q } = s; a.wave = 1; q.x = 10; q.z = 10; const down = () => { p.safe = 0; p.hp = 1; a.wound(p, 500, null); }; down(); assert.equal(p.state, 1); a.event(0, { k: 'm', x: p.x + 0.3, z: p.z, y: 0 }); assert.equal(p.x, STARTS[0][0], 'crawled away'); s.tick(10); q.x = p.x + 1; q.z = p.z; s.tick(Math.ceil(HELP * 10) + 1); assert.equal(p.state, 0); assert.equal(p.hp, p.max); assert.equal(q.saves, 1);
  s.tick(30); q.x = 10; q.z = 10; down(); s.tick(BLEED * 10 + 5); assert.equal(p.state, 2); assert.equal(s.had('out').length, 1); a.next = a.T; s.tick(); assert.equal(p.state, 0, 'back for the next wave'); assert.equal(a.wave, 2); s.tick(35); a.next = 0; down(); q.safe = 0; a.wound(q, 900, null); s.tick(25); assert.ok(a.over); assert.equal(s.log.at(-1).t, 'end');
});

test('portals, warps, and every dimension and surprise', () => {
  for (let d = 0; d < DIMS.length; d++) for (let c = 0; c < CHAOS.length; c++) { const s = match({ seed: d * 9 + c }), { a, p, q } = s; a.wave = 6; a.dim = (d + 1) % DIMS.length; p.x = -9; p.z = 6; q.x = 9; q.z = 6; for (let i = 0; i < 6; i++) s.a.spawn(i % 4); a.portal = { x: -9, z: 6, d, till: a.T + 5 }; s.tick(); assert.equal(a.dim, d); assert.equal(s.had('dim')[0].how, 1); a.chaos = c; a.chaosEnd = a.T + 8; p.max = p.hp = q.max = q.hp = 1e5; s.tick(80); assert.ok([...a.mon.values()].every((m) => Number.isFinite(m.x + m.z + m.hp))); }
  const s = match(), { a, p } = s; p.x = WARPS[0][0]; p.z = WARPS[0][1]; s.tick(); assert.deepEqual([p.x, p.z], WARPS[0].slice(0, 2), 'the warp is shut until the gate opens'); a.open = [true, true]; s.tick(); assert.deepEqual([p.x, p.z], WARPS[1].slice(0, 2)); s.tick(10); assert.deepEqual([p.x, p.z], WARPS[1].slice(0, 2), 'no ping-pong');
});

test('all three bosses get furious, jump, and can be beaten', () => {
  [4, 6, 7].forEach((kind, n) => { const s = match({ seed: kind }), { a, p, q } = s; a.wave = (n + 1) * 5; a.open = [true, true]; p.x = -6; p.z = 12; q.x = 6; q.z = 12; q.hp = q.max = p.max = p.hp = 1e6; const m = a.spawn(kind, [0, 18, 0]), hp = m.hp; assert.ok(hp > waveHp(a.wave) * 8); p.guns = [{ g: n ? 3 : 1, up: n > 1, mag: 1e6 }]; let i = 0; for (; i < 3000 && a.mon.has(m.id); i++) { s.tick(); if (clear(p.x, p.z, m.x, m.z, a.open)) a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]] }); if (!(i % 9)) a.event(0, { k: 'p', m: 'jab', s: 1, a: at(p, m) }); } assert.ok(!a.mon.has(m.id), `${KINDS[kind].name} would not go`); assert.equal(s.had('mad').length, 1); assert.ok(i > 50, `${KINDS[kind].name} is far too easy: ${i / 10} s`); });
});

test('winning wave fifteen saves the fair', () => { const s = match(), { a } = s; a.wave = LAST_WAVE - 1; a.next = 0.1; s.tick(); assert.equal(a.wave, LAST_WAVE); a.left = 0; a.mon.clear(); s.tick(); assert.equal(s.had('saved').length, 1); s.tick(30); assert.ok(a.over); const e = s.log.at(-1); assert.equal(e.saved, true); assert.equal(a.outcome(0), 'win'); });

test('blast: splats count, you come back, eight wins, and frozen means frozen', () => {
  const s = match({ game: 'blast' }), { a, p, q } = s; Object.assign(p, { x: -8, z: 8 }); Object.assign(q, { x: -8, z: 12 }); p.guns[0].mag = 1e4; a.event(0, { k: 'f', a: Math.PI, h: [['p', 1]] }); assert.ok(q.hp < 100); p.mana = MANA; a.event(0, { k: 'c', i: 2, a: Math.PI }); const x = q.x; s.skip(200); a.event(1, { k: 'm', x: x + 0.2, z: q.z, y: 0 }); assert.equal(q.x, x, 'walked while frozen'); q.fx[2] = 0;
  let guard = 0; while (!a.over && guard++ < 4000) { s.tick(); if (!q.state) { q.x = p.x; q.z = p.z + 4; q.safe = 0; p.hp = 100; a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); } } const e = s.log.at(-1); assert.equal(e.t, 'end'); assert.equal(e.winner, 0); assert.equal(e.scores[0], SPLATS); assert.ok(s.had('back').length >= SPLATS - 1);
  for (let k = 0; k < 3; k++) { const r = match({ game: 'blast', seed: 90 + k }); r.a.bot(0); r.a.bot(1); r.tick(9000); assert.ok(r.a.over, 'a duel between robots never ended'); }
});

test('nonsense never breaks the referee', () => { const s = match(), r = dice(3), junk = [null, undefined, NaN, -1, 1e9, '', 'p', [], {}, [[1, 2]], true]; s.a.next = 0.5; const K = ['m', 'f', 'r', 'w', 'u', 'p', 'c', 'd', 's', '__proto__']; for (let i = 0; i < 6000; i++) { const g = () => junk[Math.floor(r() * junk.length)]; s.a.event(i % 2, r() < 0.02 ? g() : { k: K[Math.floor(r() * K.length)], x: g(), z: g(), y: g(), a: r() < 0.5 ? r() * 6 : g(), h: g(), i: g(), m: r() < 0.5 ? 'jab' : g(), s: g() }); if (!(i % 20)) s.tick(); if (s.a.over) break; for (const p of s.a.p) assert.ok(Number.isFinite(p.x + p.z + p.yaw + p.hp + p.mana + p.cash), JSON.stringify(p).slice(0, 300)); } });
