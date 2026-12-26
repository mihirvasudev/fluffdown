// The haunted funfair: whole games are played in fast forward, and every kind of cheating is tried.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STALL } from '../shared/arenatoys.js';
import { AIM, Arena, BLEED, CHAOS, DIMS, FLOW, FLOW_AT, FLOW_GAP, GIFT, GOLD, HELP, KINDS, KNOWS, LEAN, LAST_WAVE, MANA, OLD, POTION, POTIONS, PUNCH, REST, RUN, SPELLS, SPLATS, STRING, STYLE, SWEET, drowsy, isXmas, lazily, magnet, stepsOf, surprise, waveHp } from '../shared/arena.js';
import { BODY, GUNS, HOLES, PERKS, SPOTS, STARTS, WARPS, areas, bend, blocked, clear, field, slide, steps } from '../shared/fair.js';

/** The same dice every time, so a failure can be found again. */
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A match whose clock only moves when we say so. tick() is a tenth of a second. */
function match({ game = 'zombies', seed = 7, quiet = true, day, v = KNOWS } = {}) {
  let t = 1000; const log = [], mine = [[], []], due = []; const a = new Arena({ game, day, now: () => t, rand: dice(seed), send: (i, m) => { if (m.k !== 's' || !quiet) mine[i].push(m); if (!i && m.k !== 's') log.push(m); if (!i && m.k === 's') s.snap = m; } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = a.live = true; a.next = a.duel ? 0 : Infinity; for (const p of a.p) p.v = v;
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

test('somebody who walks by leaning helps from further away and sooner, everybody else as always; a cleared wave picks up whoever lies there', () => {
  const secs = (c, d) => { const s = match(), { a, p, q } = s; a.wave = 1; q.x = 10; q.z = 10; p.hp = 1; a.wound(p, 500, null); assert.equal(p.state, 1); q.x = p.x + d; q.z = p.z; a.event(1, { k: 'm', x: q.x, z: q.z, y: 0, ...(c ? { c } : {}) }); q.x = p.x + d; q.z = p.z; let n = 0; while (p.state === 1 && n < 60) { s.tick(); n++; } return n / 10; };
  assert.ok(Math.abs(secs(1, 1) - LEAN.secs) < 0.25, `${secs(1, 1)}`); assert.ok(Math.abs(secs(1, 3.2) - LEAN.secs) < 0.25); assert.ok(Math.abs(secs(0, 1) - HELP) < 0.25); assert.equal(secs(0, 3.2), 6); assert.equal(secs('1', 3.2), 6);
  const s = match(), { a, p, q } = s; a.wave = 2; a.left = 0; q.x = 10; q.z = 10; const m = s.put(0, 4, 4, 1); p.hp = 1; a.wound(p, 500, null); a.next = 0; s.tick(3); assert.equal(p.state, 1, 'not while a monster is left'); a.mon.delete(m.id); s.tick(); assert.equal(s.had('clear').length, 1); assert.equal(p.state, 0); assert.equal(p.hp, p.max);
});
test('both hands without power are a shove: they fly back and are hardly hurt, no giant hand, no power, and nothing at all to another player', () => {
  const s = match(), { a, p } = s; a.wave = 5; const m = s.put(0, p.x - Math.sin(p.yaw) * 1.8, p.z - Math.cos(p.yaw) * 1.8, 1000), d0 = 1.8, mana = p.mana; for (let i = 0; i < STRING + 2; i++) { a.event(0, { k: 'p', m: 'palm', s: 1, a: at(p, m) }); s.skip(1000); } assert.ok(Math.hypot(m.x - p.x, m.z - p.z) > d0 + 0.8, 'not moved'); assert.ok(m.hp < 1000 && m.hp > 1000 - (STRING + 2) * (PUNCH.jab.dmg + waveHp(5) * PUNCH.jab.hp) / 2); assert.equal(s.had('slap').length, 0); assert.equal(p.mana, mana);
  const D = match({ game: 'blast' }), { p: P, q: Q } = D; Q.x = P.x + 1; Q.z = P.z; Q.safe = 0; D.a.event(0, { k: 'p', m: 'palm', s: 1, a: at(P, Q) }); assert.equal(Q.hp, Q.max); assert.ok(!D.had('punch')[0].ids.includes('p'));
});

// ---- the hand rests ----
const step = (a, i, o = {}) => a.event(i, { k: 'm', x: a.p[i].x, z: a.p[i].z, y: a.p[i].yaw, ...o }), front = (p, d) => [p.x - Math.sin(p.yaw) * d, p.z - Math.cos(p.yaw) * d];
test('the hand rests: the free glove bonks whoever stands close, slower and weaker than a real punch, and it counts for nothing else', () => {
  const s = match(), { a, p } = s; a.wave = 5; const m = s.put(0, ...front(p, 1.6), 5000), mana = p.mana; s.tick(20); assert.equal(s.had('bonk').length, 0, 'only a hand that rests'); step(a, 0, { l: 1 }); s.tick(2); assert.equal(s.had('bonk').length, 0, 'not at once');
  for (let i = 0; i < 60; i++) { [m.x, m.z] = front(p, 1.6); p.mana = mana; s.tick(); } const n = s.had('bonk').length; assert.ok(n >= 4 && n <= 6, `${n} in six seconds`); const each = (5000 - m.hp) / n, jab = PUNCH.jab.dmg + waveHp(5) * PUNCH.jab.hp; assert.ok(each > 5 && each < jab * 0.6, `${each} against ${jab}`); assert.ok(each / REST.bonk.every < jab / PUNCH.jab.rest / 4); assert.equal(p.str, 0); assert.equal(p.seq.length, 0); assert.equal(s.had('slap').length, 0);
  [m.x, m.z] = front(p, 1.6); s.tick(12); const k = s.had('bonk').length; a.event(0, { k: 'p', m: 'jab', s: 1, a: at(p, m) }); [m.x, m.z] = front(p, 1.6); s.tick(8); assert.ok(s.had('bonk').length <= k, 'your own punch comes first'); step(a, 0); [m.x, m.z] = front(p, 1.6); s.tick(30); assert.equal(s.had('bonk').length, k, 'the hand is up');
  const far = match(), f = far.put(0, ...front(far.p, 5), 500); step(far.a, 0, { l: 1 }); far.tick(30); assert.equal(f.hp, 500); assert.equal(far.had('bonk').length, 0);
});
test('a reload out of the pocket is quicker, only after a real rest, and the player is told', () => {
  const secs = (rest, game) => { const s = match({ game }), { a, p } = s; p.guns[0].mag = 3; if (rest) step(a, 0, { l: 1 }); s.skip(rest * 1000); a.event(0, { k: 'r' }); const told = s.mine[0].filter((m) => m.k === 'pocket'); assert.equal(told.length, rest >= REST.calm ? 1 : 0); if (told[0]) assert.equal(told[0].ms, p.loaded - s.t); assert.equal(s.mine[1].filter((m) => m.k === 'pocket').length, 0); return (p.loaded - s.t) / 1000; };
  for (const g of ['zombies', 'blast']) { assert.ok(Math.abs(secs(0, g) - GUNS[0].load) < 0.002); assert.ok(Math.abs(secs(0.2, g) - GUNS[0].load) < 0.002); assert.ok(Math.abs(secs(1, g) - GUNS[0].load * REST.load) < 0.002); }
});
test('two seconds of rest, then one big golden shot, once, and not again for a while; never in a duel', () => {
  const run = (rest, o = { b: 1 }, game) => { const s = match({ game }), { a, p } = s, m = s.put(2, ...front(p, 6), 9000); if (rest) step(a, 0, { l: 1 }); s.tick(rest * 10); const hp = m.hp; step(a, 0); a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]], ...o }); return { s, a, p, m, hit: hp - m.hp }; };
  const plain = run(0, {}).hit; assert.ok(plain > 0); assert.equal(run(0).hit, plain, 'just saying so is not enough'); assert.equal(run(1).hit, plain); const w = run(2.5); assert.ok(Math.abs(w.hit - plain * surprise(GUNS[0])) < 0.01, `${w.hit}`); assert.equal(w.s.had('surprise').length, 1); assert.equal(run(2.5, {}).hit, plain); assert.equal(run(2.5, { b: 1 }, 'blast').s.had('surprise').length, 0);
  const { s, a, p, m } = w; assert.ok(s.mine[0].some((e) => e.k === 'charge' && e.ms >= 1600 && e.ms <= 1700)); step(a, 0, { l: 1 }); s.tick(25); step(a, 0); let hp = m.hp; a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]], b: 1 }); assert.ok(Math.abs(hp - m.hp - plain) < 0.01, 'too soon after the last one'); step(a, 0, { l: 1 }); s.tick(45); step(a, 0); [m.x, m.z] = front(p, 6); m.tr.length = 0; hp = m.hp; a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]], b: 1 }); assert.ok(hp - m.hp > plain * 2);
});
test('resting has its price: no heads, and a hand that never comes up gets drowsy until it points once', () => {
  const shot = (rest, part, o = {}) => { const s = match(), { a, p } = s, m = s.put(2, ...front(p, 6), 9000); if (rest) step(a, 0, { l: 1 }); s.skip(rest * 1000); a.event(0, { k: 'f', a: at(p, m), h: [[m.id, part]], ...o }); return 9000 - m.hp; }, plain = shot(0, 0); assert.equal(shot(0, 1), plain * GUNS[0].head); assert.equal(shot(5, 1, { l: 1 }), plain); assert.equal(shot(REST.fresh, 0, { l: 1 }), plain); assert.ok(Math.abs(shot(90, 0, { l: 1 }) - plain * REST.least) < 0.01); assert.equal(shot(90, 0), plain); assert.equal(drowsy(0), 1);
});
test('a hand that comes up in the very moment the surprise is ready gets it', () => {
  const run = (ms) => { const s = match(), { a, p } = s, m = s.put(2, ...front(p, 6), 9000); s.tick(); step(a, 0, { l: 1 }); s.tick(Math.floor(ms / 100)); s.skip(ms % 100); step(a, 0); a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]], b: 1 }); return s.had('surprise').length; };
  assert.equal(run(1990), 1); assert.equal(run(2050), 1); assert.equal(run(1500), 0);
});
test('nobody gets tired in a duel, and a blaster that never cares about heads pays for the rest, too', () => {
  const duel = (rest, g) => { const s = match({ game: 'blast' }), { a, p, q } = s; a.pest = a.present = a.odd = 1e9; p.guns = [{ g, up: false, mag: 9 }]; Object.assign(p, { x: -8, z: 8, yaw: Math.PI }); Object.assign(q, { x: -8, z: 12, safe: 0 }); if (rest) step(a, 0, { l: 1 }); s.skip(rest * 1000); a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]], ...(rest ? { l: 1 } : {}) }); return 100 - q.hp; }, hose = GUNS.findIndex((g) => g.id === 'hose');
  assert.ok(duel(0, 0) > 0); assert.equal(duel(90, 0), duel(0, 0)); assert.ok(Math.abs(duel(90, hose) - duel(0, hose) * REST.dull) < 1e-9); for (const g of GUNS) assert.equal(lazily(g, 0, false), g.head > 1 ? 1 : REST.dull); for (const g of GUNS) for (const secs of [0, 15, 90, 1e4]) assert.ok(lazily(g, secs, false) >= 0.8 - 1e-9, `somebody who can only show their head keeps at least four fifths: ${g.id} ${secs}`); assert.equal(lazily(GUNS[0], 90, false), REST.least);
});
test('always saying "I rest" and one surprise whenever it is ready is worth hardly more than hitting every head', () => {
  for (let gun = 0; gun < GUNS.length; gun++) {
    const run = (lie) => { const s = match(), { a, p } = s, g = GUNS[gun]; p.guns[0] = { g: gun, up: false, mag: g.mag }; const kind = g.trick === 'snow' ? 4 : 2, m = s.put(kind, ...front(p, 5), 1e8), near = s.put(kind, ...front(p, 2), 1e8); if (lie) step(a, 0, { l: 1 }); let next = 0, last = 0; a.paced = (_, dmg) => dmg; for (let i = 0; i < 6000; i++) {
      if (i % 5) s.skip(20); else { s.skip(-80); s.tick(); } /* the referee steps ten times a second, a page shoots whenever it can */ [m.x, m.z] = front(p, 5); [near.x, near.z] = front(p, 2); m.tr.length = near.tr.length = 0; m.air = near.air = 0; p.hp = 100; p.state = 0; const T = s.t / 1000; if (p.guns[0].mag <= 0) { a.event(0, { k: 'r' }); continue; } if (T < next || s.t < p.loaded) continue; next = Math.max(T, next + 1 / g.rate); const up = lie && T - last > 6.1; if (up) last = T;
      a.event(0, { k: 'f', a: at(p, m), h: [[m.id, !lie || up ? 1 : 0]], x: m.x, z: m.z, ...(up ? { b: 1 } : lie ? { l: 1 } : {}) }); if (up) step(a, 0, { l: 1 }); } return 2e8 - m.hp - near.hp; }, q = run(true) / run(false); assert.ok(q <= 1.15, `${GUNS[gun].id} ${q.toFixed(3)}`);
  }
});
test('no page gains anything by lying about its hand: whoever hits every head does best by simply doing so', () => {
  for (const gun of [0, 2, 3, 5]) {
    const run = (how) => { const s = match(), { a, p } = s, g = GUNS[gun]; p.guns[0] = { g: gun, up: false, mag: g.mag }; const m = s.put(2, ...front(p, 1.8), 1e7); let next = 0, empty = -1; for (let i = 0; i < 900; i++) {
      s.tick(); [m.x, m.z] = front(p, 1.8); p.flow = 0; const T = s.t / 1000, u = T % 8.5; if (how === 'say') step(a, 0, { l: 1 }); if (how === 'cycle') step(a, 0, u < 2.5 ? { l: 1 } : {}); if (how === 'blink' && T - next > -0.2) step(a, 0, { l: 1 });
      if (p.guns[0].mag <= 0) { if (s.t < p.loaded) continue; if (empty < 0) empty = s.t; if (how !== 'honest') step(a, 0, { l: 1 }); if (how === 'honest' || s.t - empty >= 600) { a.event(0, { k: 'r' }); empty = -1; } continue; }
      if (T < next || s.t < p.loaded) continue; next = T + 1 / g.rate; const low = how === 'say' || (how === 'cycle' && u < 2.5); if (how === 'blink') step(a, 0); a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 1]], b: 1, ...(low ? { l: 1 } : {}) }); } return 1e7 - m.hp; };
    const honest = run('honest'); for (const how of ['say', 'cycle', 'blink']) { const q = run(how) / honest; assert.ok(q <= 1.02, `${GUNS[gun].id} ${how} ${q}`); }
  }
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

test('secret dances: thrown at thin air after a calm moment they cast for half the price, and in a fight they never go off by accident', () => {
  SPELLS.forEach((sp, i) => {
    const dance = (calm, target) => { const s = match(), { a, p } = s; p.x = -8; p.z = 8; p.mana = MANA; s.tick(1); if (target) s.put(0, -8, 9.4, 1e7); if (!calm) a.event(0, { k: 'p', m: 'upper', s: 1, a: 0 }); s.tick(calm ? 16 : 5); sp.seq.forEach((k, j) => { a.event(0, { k: 'p', m: k, s: j % 2 ? 1 : -1, a: Math.PI }); if (calm && !target && j < sp.seq.length - 1) assert.equal(stepsOf(p.seq, i), j + 1, `${sp.name} step ${j}`); s.tick(6); }); s.tick(3); return s; };
    const s = dance(true), c = s.had('cast'); assert.equal(c.length, 1, sp.name); assert.equal(c[0].i, i); assert.ok(Math.abs(s.p.mana - (MANA - sp.cost / 2)) < 2.5, `${sp.name} costs half`); const y = s.had('style'); assert.equal(y.length, 1); assert.ok(y[0].pay >= STYLE);
    assert.equal(dance(true, true).had('cast').length, 0, `${sp.name} went off while punching a monster`); assert.equal(dance(false).had('cast').length, 0, `${sp.name} went off in the middle of a flurry`);
  });
  const s = match(), { a, p } = s; p.mana = SPELLS[0].cost - 1; a.event(0, { k: 'c', i: 0, a: 0 }); assert.equal(s.had('cast').length, 0, 'magic without mana'); assert.equal(s.mine[0].at(-1).k, 'nomana'); p.mana = MANA; for (let i = 0; i < 30; i++) a.event(0, { k: 'c', i: 0, a: 0 }); assert.equal(s.had('cast').length, 1, 'thirty fireballs at once'); assert.ok(p.mana <= MANA - SPELLS[0].cost + 0.01); for (const i of [9, -1, 1.5, '0', null]) { s.skip(2000); p.mana = MANA; a.event(0, { k: 'c', i, a: 0 }); } s.skip(2000); a.event(0, { k: 'c', i: 1, a: 'x' }); assert.equal(s.had('cast').length, 1);
});

test('potions: all five work, and only when you have one', () => {
  const s = match(), { a, p, q } = s; a.event(0, { k: 'd' }); assert.equal(s.had('gulp').length, 0); q.x = 8; q.z = 16; for (let k = 0; k < POTIONS.length; k++) { a.drop(p.x, p.z, POTION + k); s.tick(6); assert.equal(p.potion, k); a.event(0, { k: 'd' }); assert.equal(s.had('gulp').at(-1).type, k); assert.ok(a.has(p, k)); assert.equal(p.potion, -1); s.tick(Math.ceil(POTIONS[k].secs * 10) + 2); assert.ok(!a.has(p, k), `${POTIONS[k].name} never wears off`); }
  p.fx[2] = a.T + 5; const m = s.put(0, p.x + 3, p.z, 1e5); m.sp = 1; q.state = 2; const x = m.x; s.tick(10); assert.ok(Math.abs(m.x - x) < 0.4, 'nobody chases someone they cannot see'); assert.equal(p.hp, p.max);
});

test('shopping: right price, right place, and gates open the way', () => {
  const s = match(), { a, p } = s, g = SPOTS.findIndex((q) => q.k === 'gate' && q.i === 0), S = SPOTS[g]; p.cash = 1e5; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], false, 'opened a gate from across the fair'); p.x = S.x; p.z = S.z + 1.5; p.cash = S.cost - 1; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], false, 'opened a gate without paying'); p.cash = S.cost; a.event(0, { k: 'u', i: g }); assert.equal(a.open[0], true); assert.equal(p.cash, 0);
  p.cash = 1e5; for (let i = 0; i < SPOTS.length; i++) { const q = SPOTS[i], c = p.cash, n = s.had('use').length + s.had('ride').length; p.state = 0; p.x = q.x; p.z = q.z; a.event(0, { k: 'u', i }); if (q.k === 'gate' && a.open[q.i] && c === p.cash) continue; assert.equal(s.had('use').length + s.had('ride').length, n + 1, `${q.k} ${i}`); assert.equal(c - p.cash, q.k === 'potion' ? Math.round((STALL.cost + STALL.wave) / 50) * 50 : q.cost); } assert.ok(p.guns.length <= 2); assert.equal(p.perks.length, PERKS.length); for (const i of [-1, 99, 'a', null, 1.5]) a.event(0, { k: 'u', i });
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
  [4, 6, 7].forEach((kind, n) => { const s = match({ seed: kind }), { a, p, q } = s; a.wave = (n + 1) * 5; a.open = [true, true]; p.x = -6; p.z = 12; q.x = 6; q.z = 12; q.hp = q.max = p.max = p.hp = 1e6; const m = a.spawn(kind, [0, 18, 0]), hp = m.hp; assert.ok(hp > waveHp(a.wave) * 8); p.guns = [{ g: n ? 3 : 1, up: n > 1, mag: 1e6 }]; let i = 0; for (; i < 3000 && a.mon.has(m.id); i++) { s.tick(); if (clear(p.x, p.z, m.x, m.z, a.open)) a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]] }); else if (clear(q.x, q.z, m.x, m.z, a.open)) a.event(1, { k: 'f', a: at(q, m), h: [[m.id, 0]] }); if (!q.guns[q.cur].mag) a.event(1, { k: 'r' }); if (!(i % 9)) a.event(0, { k: 'p', m: 'jab', s: 1, a: at(p, m) }); } assert.ok(!a.mon.has(m.id), `${KINDS[kind].name} would not go`); assert.equal(s.had('mad').length, 1); assert.ok(i > 50, `${KINDS[kind].name} is far too easy: ${i / 10} s`); });
});

test('winning wave fifteen saves the fair', () => { const s = match(), { a } = s; a.wave = LAST_WAVE - 1; a.next = 0.1; s.tick(); assert.equal(a.wave, LAST_WAVE); a.left = 0; a.mon.clear(); s.tick(); assert.equal(s.had('saved').length, 1); s.tick(30); assert.ok(a.over); const e = s.log.at(-1); assert.equal(e.saved, true); assert.equal(a.outcome(0), 'win'); });

test('blast: splats count, you come back, eight wins, and frozen means frozen', () => {
  const s = match({ game: 'blast' }), { a, p, q } = s; Object.assign(p, { x: -8, z: 8 }); Object.assign(q, { x: -8, z: 12 }); p.guns[0].mag = 1e4; a.event(0, { k: 'f', a: Math.PI, h: [['p', 1]] }); assert.ok(q.hp < 100); p.mana = MANA; a.event(0, { k: 'c', i: 2, a: Math.PI }); const x = q.x; s.skip(200); a.event(1, { k: 'm', x: x + 0.2, z: q.z, y: 0 }); assert.equal(q.x, x, 'walked while frozen'); q.fx[2] = 0;
  let guard = 0; while (!a.over && guard++ < 4000) { s.tick(); if (!q.state) { q.x = p.x; q.z = p.z + 4; q.safe = 0; p.hp = 100; a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); } } const e = s.log.at(-1); assert.equal(e.t, 'end'); assert.equal(e.winner, 0); assert.equal(e.scores[0], SPLATS); assert.ok(s.had('back').length >= SPLATS - 1);
  for (let k = 0; k < 3; k++) { const r = match({ game: 'blast', seed: 90 + k }); r.a.bot(0); r.a.bot(1); r.tick(9000); assert.ok(r.a.over, 'a duel between robots never ended'); }
});

test('nonsense never breaks the referee', () => { const s = match(), r = dice(3), junk = [null, undefined, NaN, -1, 1e9, '', 'p', [], {}, [[1, 2]], true]; s.a.next = 0.5; const K = ['m', 'f', 'r', 'w', 'u', 'p', 'c', 'd', 's', '__proto__']; for (let i = 0; i < 6000; i++) { const g = () => junk[Math.floor(r() * junk.length)]; s.a.event(i % 2, r() < 0.02 ? g() : { k: K[Math.floor(r() * K.length)], x: g(), z: g(), y: g(), a: r() < 0.5 ? r() * 6 : g(), h: g(), i: g(), m: r() < 0.5 ? 'jab' : g(), s: g() }); if (!(i % 20)) s.tick(); if (s.a.over) break; for (const p of s.a.p) assert.ok(Number.isFinite(p.x + p.z + p.yaw + p.hp + p.mana + p.cash), JSON.stringify(p).slice(0, 300)); } });

// ---------- aiming and shooting ----------
/** Ready to shoot: you at (-8, 8) looking up the open side of the fair, with that blaster. */
function range(gun = 0, o = {}) { const s = match(o), { a, p } = s; Object.assign(p, { x: -8, z: 8 }); a.wave = 1; p.guns = [{ g: gun, up: false, mag: 999 }]; s.q.x = 19; s.q.z = 19; const put = s.put; s.put = (...q) => Object.assign(put(...q), { still: true }); s.tick(1); s.shot = (m, part = 0, more = {}) => a.event(0, { k: 'f', a: at(p, m), h: [[m.id, part]], x: m.x, z: m.z, ...more }); s.lost = (m) => { const d = 1e6 - m.hp; m.hp = 1e6; return d; }; return s; }

test('aim help pulls gently: nothing at its edge, never past the target, never a jump, and the rival feels less of it', () => {
  for (const { reach, pull } of [AIM.hand, AIM.head, AIM.touch]) { let was = -1e-9; for (let i = 0; i <= 400; i++) { const d = i / 400 * Math.min(reach, 2) * 1.2, [x] = magnet(d, 0, reach, pull); assert.ok(x >= was - 1e-9, 'the crosshair went backwards'); assert.ok(x <= d + 1e-9 && x >= 0, 'pushed away or past the target'); assert.ok(x - was < 0.03, 'the crosshair jumped'); assert.equal(magnet(-d, 0, reach, pull)[0], x === 0 ? magnet(-d, 0, reach, pull)[0] : -x); was = x; } }
  assert.deepEqual(magnet(0.34, 0, AIM.hand.reach, AIM.hand.pull), [0.34, 0]); assert.ok(magnet(0.1, 0, AIM.hand.reach, 9)[0] > 0, 'it always leaves you a little say'); assert.ok(AIM.rival < 1);
});

test('the referee is as strict as ever about where a shot went', () => {
  const s = range(), { a, p } = s, m = s.put(0, -8, 17, 1e6), off = (metres) => { s.skip(700); s.shot(m, 0, { a: at(p, m) + Math.atan2(metres, 9) }); return s.lost(m) > 0; }; assert.ok(off(0)); assert.ok(off(1), 'a near miss with help counts'); assert.ok(!off(3.2), 'three metres beside it is a miss'); assert.ok(!off(-3.2));
  const b = s.put(0, -8, 16, 1e6); s.skip(700); a.event(0, { k: 'f', a: at(p, m), h: [[b.id, 0], [m.id, 0]] }); assert.ok(b.hp < 1e6); assert.equal(m.hp, 1e6, 'a cork went through two');
});

test('where you hit matters: heads hurt, legs trip, only a boss has a glowing spot', () => {
  const dmg = (kind, part) => { const s = range(), m = s.put(kind, -8, 14, 1e6); s.shot(m, part); return s.lost(m); }, body = dmg(0, 0); assert.equal(Math.round(dmg(0, 1) / body), GUNS[0].head); assert.equal(dmg(0, 2), body); assert.equal(dmg(0, 3), body, 'a glowing spot on somebody ordinary'); assert.equal(dmg(0, 99), body); assert.equal(dmg(0, 'x'), body); assert.ok(Math.abs(dmg(4, 3) / body - 2.4) < 0.01);
  const s = range(), m = s.put(0, -8, 14, 120); for (let i = 0; i < 2; i++) { s.skip(250); s.shot(m, 2); } assert.ok(m.flat > s.a.T, 'two in the ankles and over it goes'); s.tick(); assert.equal(s.a.mon.has(m.id), true);
  const boss = s.put(4, -8, 16, 400); for (let i = 0; i < 4; i++) { s.skip(250); s.shot(boss, 3); } assert.equal(s.had('sit').length, 1, 'a boss sits down once'); for (let i = 0; i < 4; i++) { s.skip(250); s.shot(boss, 0); } assert.equal(s.had('sit').length, 1);
});

test('no blaster fires faster than it can, however hard somebody tries', () => { GUNS.forEach((g, i) => { const s = range(i), m = s.put(0, -8, 12, 1e9), mag = s.p.guns[0].mag; for (let k = 0; k < 250; k++) { s.skip(20); s.shot(m); } const n = mag - s.p.guns[0].mag; assert.ok(n <= g.rate * 5 + g.rate * 0.42 + 2, `${g.name}: ${n} shots in five seconds`); assert.ok(n >= Math.floor(g.rate * 5) - 1, `${g.name}: only ${n}`); assert.ok(g.rate <= 11); }); });

test('every new blaster has its trick', () => {
  const by = (id) => GUNS.findIndex((g) => g.id === id); { const s = range(by('sprayer')), m = s.put(0, -8, 12, 1e6); for (let i = 0; i < 8; i++) { s.skip(100); s.shot(m); } assert.equal(s.had('float').length, 1, 'bubbles lift'); assert.ok(m.air > s.a.T); }
  { const s = range(by('hose')), m = s.put(0, -8, 12, 1e6); s.shot(m); assert.ok(m.slow > s.a.T, 'goo slows'); }
  { const s = range(by('custard')), m = s.put(0, -8, 11, 1e6), z = m.z; s.shot(m); assert.ok(m.z > z + 0.5, 'custard shoves'); }
  { const s = range(by('zapper')), m = s.put(0, -8, 12, 1e6), n = s.put(0, -9.5, 13, 1e6); s.shot(m); assert.ok(n.hp < 1e6, 'lightning jumps'); assert.ok(1e6 - n.hp < 1e6 - m.hp); }
  { const s = range(by('bouncy')), l = [s.put(0, -8, 12, 1e6), s.put(0, -9.5, 14, 1e6), s.put(0, -8, 16, 1e6)]; s.shot(l[0]); assert.equal(l[1].hp, 1e6, 'a ball takes a moment'); s.tick(8); assert.ok(l[1].hp < 1e6 && l[2].hp < 1e6); assert.equal(s.had('zip')[0].b, 1); }
  { const s = range(by('duck')), m = s.put(0, -8, 14, 1e6); s.shot(m); const one = s.lost(m); s.tick(8); const two = s.lost(m); assert.ok(one > 0 && two > 0, 'the duck comes back'); assert.ok(two < one); s.tick(10); assert.equal(s.lost(m), 0); }
  { const s = range(by('jelly')), m = s.put(0, -8, 13, 1e6), n = s.put(0, -9.4, 13, 1e6); s.shot(m); s.lost(m); assert.equal(n.hp, 1e6); s.tick(9); assert.equal(s.had('jelly').length, 1); assert.ok(n.hp < 1e6 && m.hp < 1e6, 'it goes off for everybody near'); s.skip(500); s.a.event(0, { k: 'f', a: 0, h: [], x: 500, z: 500 }); s.tick(9); assert.equal(s.had('jelly').length, 1, 'jelly thrown off the map'); }
});

test('a slap in the green moment reloads at once with golden shots, once, and never by hammering', () => {
  const go = (u, n = 1) => { const s = range(), { a, p } = s, L = GUNS[0].load * 1000; p.guns[0].mag = 0; s.skip(1000); a.event(0, { k: 'r' }); s.skip(L * u); for (let i = 0; i < n; i++) a.event(0, { k: 'r', q: 1 }); return s; }, mid = (SWEET[0] + SWEET[1]) / 2; let s = go(mid); assert.equal(s.had('sweet').length, 1); const m = s.put(0, -8, 12, 1e6); s.shot(m); assert.ok(Math.abs(s.lost(m) - GUNS[0].dmg * GOLD) < 0.01, 'golden');
  assert.equal(go(0.05).had('sweet').length, 0); assert.equal(go(mid, 20).had('sweet').length, 1); s = go(0.05); s.skip(GUNS[0].load * 1000 * (mid - 0.05)); s.a.event(0, { k: 'r', q: 1 }); assert.equal(s.had('sweet').length, 0, 'a second try'); s = go(mid); s.p.guns[0].mag = 5; for (let i = 0; i < 9; i++) { s.skip(5); s.a.event(0, { k: 'r', q: 1 }); } assert.ok(s.had('sweet').length === 1);
});

test('hits in a row make you stronger, a pause ends it, and it never grows past its limit', () => {
  const s = range(), m = s.put(0, -8, 12, 1e6); s.shot(m); const first = s.lost(m); for (let i = 0; i < 60; i++) { s.tick(2); s.shot(m); s.lost(m); } s.tick(2); s.shot(m); assert.ok(Math.abs(s.lost(m) / first - FLOW[3]) < 0.01); s.tick(Math.ceil(FLOW_GAP * 10) + 3); s.shot(m); assert.ok(Math.abs(s.lost(m) - first) < 0.01, 'a pause ends it'); for (let i = 0; i < 12; i++) { s.tick(2); s.shot(m); s.lost(m); } const f = s.p.flow; s.tick(2); s.a.event(0, { k: 'f', a: 0, h: [] }); assert.ok(s.p.flow < f, 'a miss costs'); assert.ok(f >= FLOW_AT[1]);
});

test('on a slow, bumpy line the hits you were shown are the hits that count', () => {
  // you see the world 250 ms late plus the 105 ms of smoothing, and your shots need another 125 ms, some of them clumped together
  const r = dice(5); for (const gun of [0, 1, 3]) { const s = range(gun), { a, p } = s, g = GUNS[gun], m = s.put(0, -7, 14, 1e9), seen = [], mail = []; m.sp = 0; let shown = 0, next = 0, x = p.x, late = 0; for (let i = 0; i < 400; i++) { s.tick(1); m.x = -7 + 2.4 * Math.sin(s.t / 900); seen.push([m.x, m.z]); x = -8 + Math.sin(s.t / 700); late = Math.max(late, s.t + 125 + (r() < 0.15 ? 260 : r() * 50)); mail.push([late, { k: 'm', x, z: 8, y: 0 }]); /* everything arrives in order, as it does on a real line */ while (next <= s.t && seen.length > 5) { const [sx, sz] = seen.at(-5); mail.push([late, { k: 'f', a: Math.atan2(-(sx - x), -(sz - 8)), h: [[m.id, 0]], p: [x, 8] }]); shown++; next = Math.max(s.t, next) + 1000 / g.rate; if (next < s.t) next = s.t; } p.guns[0].mag = 999; p.did = {}; for (let k = 0; k < mail.length; k++) if (mail[k][0] <= s.t) { const h = m.hp, e = mail.splice(k--, 1)[0][1]; a.event(0, e); if (e.k === 'f' && m.hp < h) s.ok = (s.ok || 0) + 1; } } assert.ok(s.ok >= (shown - 6) * 0.97, `${g.name}: ${s.ok} of ${shown} counted`); }
});

test('shooting at somebody who popped a moment ago keeps your run, but hurts nobody and pays nothing', () => {
  const s = range(), { a, p } = s, m = s.put(0, -8, 12, 1), go = (id, ang) => { s.skip(300); const c = p.cash, f = p.flow, k = p.best; a.event(0, { k: 'f', a: ang, h: [[id, 1]] }); assert.equal(p.cash, c); assert.equal(p.best, k); return p.flow - f; };
  const dir = at(p, m); s.shot(m); assert.ok(!a.mon.has(m.id)); p.flow = 5; assert.ok(go(m.id, dir) > 0, 'a moment late is no miss'); assert.ok(go(m.id, dir + 2) < 0, 'the other way is a miss'); s.tick(7); assert.ok(go(m.id, dir) < 0, 'long gone is a miss'); assert.ok(go(98765, dir) < 0, 'never there is a miss');
});

test('saying where you fired from is only a step, never a jump', () => { const s = range(), { a, p } = s, m = s.put(0, 8, 16, 1e6); s.skip(1000); a.event(0, { k: 'f', a: Math.atan2(-(m.x - 8), -(m.z - 14)), h: [[m.id, 1]], p: [8, 14] }); assert.deepEqual([p.x, p.z], [-8, 8]); for (const bad of [[NaN, 1], ['a', 2], [], 7, [Infinity, 0]]) { s.skip(300); a.event(0, { k: 'f', a: 0, h: [], p: bad }); assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z)); } });

test('a blaster from a present is yours, and never takes away a better one', () => {
  const s = range(), { a, p, q } = s; q.x = 8; q.z = 16; a.drop(p.x, p.z, GIFT + 9); s.tick(); assert.ok(p.guns.some((g) => g.g === 9)); assert.equal(s.had('got').at(-1).type, GIFT + 9); p.guns = [{ g: 4, up: true, mag: 3 }, { g: 5, up: false, mag: 3 }]; p.cur = 0; const c = p.cash; a.drop(p.x, p.z, GIFT + 1); s.tick(); assert.deepEqual(p.guns.map((g) => g.g), [4, 5]); assert.ok(p.cash > c, 'paid for it instead');
});

test('the first wave is exciting within ten seconds, and a beginner is never left without shots', () => {
  const s = match(); s.a.next = 0.5; let first = 0; for (let i = 0; i < 100 && !first; i++) { s.tick(); for (const m of s.a.mon.values()) if (m.wait <= 0 && Math.hypot(m.x - s.p.x, m.z - s.p.z) < 9 && clear(s.p.x, s.p.z, m.x, m.z, s.a.open)) first = i / 10; } assert.ok(first && first < 5, `first monster in view after ${first} s`); assert.ok(s.a.mon.size >= 3);
  const g = range(), m = g.put(0, -8, 12, 1e6); g.p.guns[0].mag = GUNS[0].mag; let shots = 0; for (let i = 0; i < 300; i++) { g.tick(1); const h = m.hp; g.shot(m); if (m.hp < h) shots++; if (g.p.guns[0].mag <= 0) g.a.event(0, { k: 'r' }); } assert.ok(shots > 60, `only ${shots} shots in half a minute`);
});

test('walking with your head: nobody ever gets stuck on a corner', () => {
  const r = dice(11); let stuck = 0; for (let k = 0; k < 160; k++) { const o = k % 2 ? [true, true] : [false, false], p = { x: 0, z: 0 }; do { p.x = r() * 38 - 19; p.z = r() * 38 - 19; } while (blocked(p.x, p.z, BODY, o)); const yaw = r() * 6.28; let keep = 0, dir = 0, moved = 0; for (let i = 0; i < 120; i++) { const b = bend(p.x, p.z, yaw, o, keep); keep = b; dir += (b - dir) * 0.18; const x = p.x, z = p.z; slide(p, -Math.sin(yaw + dir) * RUN / 60, -Math.cos(yaw + dir) * RUN / 60, BODY, o); assert.ok(!blocked(p.x, p.z, BODY - 0.11, o)); if (i > 30) moved += Math.hypot(p.x - x, p.z - z); } if (moved < 1.2) stuck++; } assert.ok(stuck <= 24, `${stuck} of 160 walkers stood still`); /* straight into the outer fence is allowed to stop you */
  assert.equal(bend(-8, 8, Math.PI, [true, true]), 0, 'the open way is left alone');
});

// ---------- found by the bug hunters ----------
test('nobody walks through a wall, a stall or a gate that nobody has paid for, and honest corners are free', () => {
  const s = match(), { a, p } = s, go = (x0, z0, x1, z1) => { Object.assign(p, { x: x0, z: z0, room: 3.2, seen: s.t }); a.event(0, { k: 'm', x: x1, z: z1, y: 0 }); return p.x === x1 && p.z === z1; };
  assert.ok(!go(-9, 0, -9, -1.95), 'stepped through a closed gate'); assert.ok(!go(-13, 0, -13, -1.95), 'stepped through a wall'); assert.ok(!go(-0.95, -8, 0.95, -8), 'stepped through the wall between the yards'); a.open = [true, true]; assert.ok(go(-9, 0, -9, -1.95), 'an open gate is open');
  Object.assign(p, { x: -9, z: 0, room: 2.4, seen: s.t }); a.open = [false, false]; a.event(0, { k: 'f', a: 0, h: [], p: [-9, -1.95] }); assert.equal(p.z, 0, 'a shot carried somebody through the gate');
  // honest people cut every corner of the fair, on a line that swallows some of their steps
  const r = dice(21); for (let k = 0; k < 60; k++) { const o = k % 2 ? [true, true] : [false, false]; a.open = o; do { p.x = r() * 38 - 19; p.z = r() * 38 - 19; } while (blocked(p.x, p.z, BODY, o)); Object.assign(p, { room: 1, seen: s.t }); const q = { x: p.x, z: p.z }; let yaw = r() * 6.28; for (let i = 0; i < 150; i++) { s.skip(33); if (r() < 0.04) yaw = r() * 6.28; slide(q, -Math.sin(yaw) * RUN / 30, -Math.cos(yaw) * RUN / 30, BODY, o); if (i % 4 || (i % 16 && r() < 0.2)) continue; const n = s.mine[0].length; a.event(0, { k: 'm', x: q.x, z: q.z, y: yaw }); assert.equal(s.mine[0].length, n, `an honest walker was pulled back at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`); } }
});

test('nothing bursts through a wall: cake, jelly, fireballs, balloon clowns and a boss landing', () => {
  const s = match({ game: 'blast' }), { a, p, q } = s, fresh = () => { Object.assign(p, { x: -4, z: 0.4, hp: 100, mana: MANA }); Object.assign(q, { x: -4, z: -2.2, hp: 100, safe: 0 }); s.skip(3000); }; assert.ok(!clear(-4, 0.4, -4, -2.2, a.open));
  p.guns = [{ g: 4, up: false, mag: 99 }]; fresh(); a.event(0, { k: 'f', a: 0, h: [], x: -4, z: -2.2 }); assert.equal(s.had('bang').length, 1); assert.equal(q.hp, 100, 'cake through a wall'); q.z = 3; a.event(0, { k: 'f', a: Math.PI, h: [], x: -4, z: 3 }); s.skip(900); a.event(0, { k: 'f', a: Math.PI, h: [], x: -4, z: 3 }); assert.ok(q.hp < 100, 'cake in the open still counts');
  p.guns = [{ g: 8, up: false, mag: 99 }]; fresh(); a.event(0, { k: 'f', a: 0, h: [], x: -4, z: -2.2 }); s.tick(9); assert.equal(q.hp, 100, 'jelly through a wall'); fresh(); p.cd = 0; a.event(0, { k: 'c', i: 0, a: 0 }); s.tick(9); assert.equal(q.hp, 100, 'a fireball through a wall');
  const t = match(), m = t.put(5, -4, -2.2, 1); t.a.wave = 7; Object.assign(t.p, { x: -4, z: 0.4 }); m.hold = 0.05; t.tick(2); assert.equal(t.p.hp, 100, 'a clown popped through a wall'); t.a.goo.push({ x: -4, z: -2.4, r: 6.5, dmg: 24, at: t.a.T, slam: true }); t.tick(2); assert.equal(t.p.hp, 100, 'a jump on the other side of the wall');
});

test('swapping blasters does not get you out of reloading', () => {
  const s = range(4), { a, p } = s; p.guns.push({ g: 1, up: false, mag: 40 }); const m = s.put(0, -8, 12, 1e6); p.guns[0].mag = 0; s.skip(3000); a.event(0, { k: 'r' }); s.skip(100); a.event(0, { k: 'w', i: 1 }); s.skip(400); s.shot(m); assert.ok(s.lost(m) > 0, 'the other one is ready'); a.event(0, { k: 'w', i: 0 }); s.skip(400); s.shot(m); assert.equal(s.lost(m), 0, 'the reload was skipped'); s.skip(900); s.shot(m); assert.ok(s.lost(m) > 0, 'and then it is ready');
  p.guns[0].mag = 0; s.skip(2000); a.event(0, { k: 'r' }); a.drop(p.x, p.z, GIFT + 9); s.tick(1); const n = p.guns.findIndex((g) => g.g === 4); if (n >= 0) { a.event(0, { k: 'w', i: n }); s.shot(m); assert.equal(s.lost(m), 0, 'a present finished the reload'); }
});

test('ducking is a good answer, not a suit of armour', () => {
  const hurt = (every) => { const s = match({ game: 'blast' }), { a, p, q } = s; Object.assign(p, { x: -8, z: 8 }); Object.assign(q, { x: -8, z: 14 }); a.pest = a.present = a.odd = 1e9; let sum = 0; for (let i = 0; i < 200; i++) { s.tick(1); if (every && !(i % every)) a.event(0, { k: 'p', m: 'duck', s: 1, a: Math.PI }); p.hp = 100; p.state = 0; p.safe = 0; a.wound(p, 5, q); sum += 100 - p.hp; } return sum; };
  const all = hurt(0); assert.ok(hurt(1) > all * 0.45, `ducking without a pause let through only ${hurt(1)} of ${all}`); assert.ok(hurt(7) > all * 0.45); assert.ok(hurt(30) < all * 0.85, 'a duck now and then still helps');
  const s = match(), { a, p } = s; p.x = -8; p.z = 8; for (let i = 0; i < 4; i++) { s.tick(25); a.event(0, { k: 'p', m: 'duck', s: 1, a: 0 }); s.tick(3); const h = p.hp; a.wound(p, 20, { x: 0, z: 0 }); assert.equal(p.hp, h, 'every well timed duck works'); }
});

test('one hand is enough for every spell: only thrusts and swings, at a natural pace, and no opposite swings asked for', () => {
  SPELLS.forEach((sp, i) => { assert.ok(sp.seq.every((m) => m === 'jab' || m === 'hook') && sp.seq.filter((m) => m === 'hook').length === 1, `${sp.name} needs ${sp.seq}`); for (const pace of [500, 700, 1000, 1300]) { const s = match(), { a, p } = s; p.x = -8; p.z = 8; p.mana = MANA; s.tick(25); for (const m of sp.seq) { a.event(0, { k: 'p', m, s: 1, a: Math.PI }); s.tick(Math.round(pace / 100)); } s.tick(8); assert.equal(s.had('cast').length, 1, `${sp.name} at ${pace} ms`); assert.equal(s.had('cast')[0].i, i); } });
  for (const row of ['jjhhu', 'jhjhjhjh', 'hjjhjj', 'jjjj', 'jjjhj']) { const s = match(), { a, p } = s; p.x = -8; p.z = 8; p.mana = MANA; s.tick(25); for (const c of row) { a.event(0, { k: 'p', m: { j: 'jab', h: 'hook', u: 'upper' }[c], s: 1, a: Math.PI }); s.tick(5); } s.tick(10); assert.equal(s.had('cast').length, 0, `${row}: somebody who just punches away cast a spell`); }
  SPELLS.forEach((x, i) => SPELLS.forEach((y, j) => { if (i !== j) assert.notDeepEqual(x.seq, y.seq); }));
});

test('a duel says when it is match point, and which splat was the last', () => {
  const s = match({ game: 'blast' }), { a, p, q } = s, splat = (x, y) => { y.state = 0; y.safe = 0; y.duck = -9; y.hp = 1; a.wound(y, 50, x); }; for (let i = 0; i < SPLATS - 2; i++) splat(p, q); assert.equal(s.had('point').length, 0); splat(p, q); assert.deepEqual(s.had('point').map((m) => m.who), [0]); for (let i = 0; i < SPLATS - 1; i++) splat(q, p); assert.deepEqual(s.had('point').map((m) => m.who), [0, -1], 'both one splat away'); assert.ok(!s.had('splat').some((m) => m.last)); splat(q, p); assert.equal(s.had('splat').at(-1).last, 1); s.tick(20); assert.ok(a.over); assert.equal(s.log.at(-1).winner, 1);
});

// ---------- the first minute, and the next match ----------
test('the first seconds: funny ones right in front of you, a moment to look at them, two or three shots each, and the first splats are yours', () => {
  const firsts = [], own = []; for (let seed = 0; seed < 30; seed++) { const s = match({ seed }), { a, p } = s; a.next = 0.4; a.bot(1); p.yaw = 2.42; let t1 = 0, n = 0; for (let i = 1; i < 200 && !t1; i++) { s.tick(); n = [...a.mon.values()].filter((m) => !(m.calm > a.T) && clear(p.x, p.z, m.x, m.z, a.open) && Math.hypot(m.x - p.x, m.z - p.z) < 9 && Math.abs(((at(p, m) - p.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.45).length; if (n >= 2) t1 = i / 10; } firsts.push(t1);
    let t2 = 0; for (let i = 0; i < 200 && !t2; i++) { s.tick(); const m = [...a.mon.values()].filter((q) => clear(p.x, p.z, q.x, q.z, a.open)).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z))[0]; if (i % 6 === 5 && m) a.event(0, { k: 'f', a: at(p, m), h: [[m.id, 0]] }); if (p.best) t2 = a.T; } own.push(t2); }
  assert.ok(firsts.every((t) => t && t <= 2), `two in front of you after ${firsts} s`); assert.ok(own.every((t) => t && t < 8 && t > 2), `first own splat after ${own} s`);
});

test('the first minute has a surprise, a present and something with a name, and wave two does not keep you waiting', () => {
  for (let seed = 0; seed < 12; seed++) { const s = match({ seed }), { a, p } = s, when = {}; a.next = 0.4; a.bot(0); a.bot(1); for (let i = 0; i < 700 && !a.over; i++) { const n = s.log.length; s.tick(); for (const m of s.log.slice(n)) { when[m.k] ??= a.T; if (m.k === 'wave') when['w' + m.n] = a.T; } } assert.ok(when.chaos < 20 || when.w2 < 20, `the first surprise came after ${when.chaos} s`); assert.ok(when.drop < 25); assert.ok(when.w2 - when.clear < 5.5); assert.ok(p.falls === 0 || when.down > 25); }
});

test('no two matches in a row begin the same way, and everything comes round before it comes twice', () => {
  const make = (had, day) => { let got; const a = new Arena({ game: 'zombies', day, send: (i, m) => { if (m.k === 'dealt') got = m; }, now: () => 0 }); a.stop(); a.started = true; a.event(1, { k: 'm', v: KNOWS }); a.event(0, { k: 'm', v: KNOWS, ...(had ? { had } : {}) }); a.fresh(); a.live = true; a.got = [got.boss, got.dim, got.odd, got.gift, got.pack]; return a; };
  for (const day of [new Date(2026, 6, 1), new Date(2026, 11, 24)]) { let was = null; for (let i = 0; i < 60; i++) { make(); /* other people play in between */ const a = make(was, day), c = a.cards; assert.equal(new Set(a.bosses).size, 4); assert.equal(a.bosses[3], 24); assert.ok(a.bosses.slice(0, 3).every((k) => [4, 6, 7, 8].includes(k))); assert.deepEqual(a.got, [a.bosses[0], c.dim[0], c.odd[0], c.gift[0], c.pack[0]]); if (was) a.got.forEach((v, k) => assert.notEqual(v, was[k], `the same beginning twice: ${k}`)); was = a.got; } }
  for (const bad of [[], [NaN, 'x', {}, null], Array(900).fill(1)]) assert.equal(make(bad).bosses.length, 4);
  const a = make(), l = Array.from({ length: CHAOS.length }, () => a.card('odd')); assert.equal(new Set(l).size, CHAOS.length); assert.equal(a.plan[4], 'boss'); assert.equal(a.plan[LAST_WAVE], 'boss'); assert.ok(a.plan[2] === 'mini' || a.plan[3] === 'mini'); assert.equal(a.plan[1], '');
  const boss = (day, n = 30) => Array.from({ length: n }, (_, i) => new Arena({ game: 'zombies', send: () => {}, now: () => 0, rand: dice(i), day })).map((x) => { x.stop(); return x.bosses[0]; }), xmas = boss(new Date(2026, 11, 24)); assert.ok(xmas.every((k) => KINDS[k].id === 'snowman'), 'Grumpy Frost is first at Christmas'); assert.ok(new Set(boss(new Date(2026, 6, 1))).size === 4, 'any of them the rest of the year');
  for (const [d, yes] of [[new Date(2026, 10, 30), false], [new Date(2026, 11, 1), true], [new Date(2026, 11, 31, 23), true], [new Date(2027, 0, 6, 23), true], [new Date(2027, 0, 7), false]]) assert.equal(isXmas(d), yes, String(d));
});

test('it is kind to somebody whose camera is bad, and early on they do not all bite at once', () => {
  const bite = (n) => { const s = range(), { a, p } = s; for (let i = 0; i < 40; i++) { s.skip(300); p.guns[0].mag = 9; a.event(0, { k: 'f', a: Math.PI, h: i % 10 < n ? [[s.put(0, -8, 12, 1e6).id, 0]] : [] }); a.mon.clear(); } p.hp = 100; a.wound(p, 20, p); return 100 - p.hp; }; const good = bite(9), poor = bite(1); assert.ok(poor < good * 0.8 && poor > good * 0.5, `${poor} against ${good}`);
  const s = match(), { a, p } = s; a.wave = 1; Object.assign(p, { x: -8, z: 8 }); s.q.state = 2; for (let i = 0; i < 6; i++) s.put(0, -8 + Math.sin(i) * 1.1, 8 + Math.cos(i) * 1.1); let most = 0; for (let i = 0; i < 30; i++) { s.tick(); most = Math.max(most, [...a.mon.values()].filter((m) => m.hold > 0).length); } assert.equal(most, 1);
});

test('a duel in another world really is different there', () => { const s = match({ game: 'blast' }), { a, p, q } = s; for (let d = 1; d < DIMS.length; d++) { a.shift(d, 2); assert.equal(s.had('dim').at(-1).say, DIMS[d].duel); } a.dim = 0; q.hp = 100; a.wound(q, 20, p); assert.equal(q.hp, 80); a.dim = 3; q.hp = 100; a.wound(q, 20, p); assert.ok(q.hp < 80); });

test('a boss keeps his face in the picture, comes up in plain sight, and still gets you', () => {
  for (const kind of [4, 6, 7]) { const s = match({ seed: kind }), { a, p, q } = s; a.wave = 4; a.odd = Infinity; Object.assign(p, { x: -8, z: 6, hp: 1e6, max: 1e6 }); q.state = 2; q.x = q.z = 19; const m = a.spawn(kind, [-8, 16], undefined, { wait: 0 }); let near = 0, n = 0, h = p.hp; for (let i = 0; i < 300; i++) { s.tick(); for (const o of [...a.mon.values()]) if (o !== m) a.mon.delete(o.id); if (i > 80 && clear(p.x, p.z, m.x, m.z, a.open)) { n++; if (Math.hypot(m.x - p.x, m.z - p.z) < 3.8) near++; } } assert.ok(near < n * 0.35, `${KINDS[kind].name} stood in your face ${near} of ${n} moments`); assert.ok(s.had('lunge').length >= 2); assert.ok(p.hp < h, 'and never hurt anybody'); }
  for (let seed = 0; seed < 25; seed++) { const s = match({ seed }), { a, p } = s; a.bot(1); a.wave = 3; a.next = 0.1; p.yaw = seed; s.tick(26); const e = s.had('new').find((m) => KINDS[m.kind].boss); assert.ok(e, 'no boss in wave four'); assert.equal(s.had('wave')[0].boss, e.kind); const d = Math.hypot(e.x - p.x, e.z - p.z); assert.ok(d > 5 && d < 14 && clear(p.x, p.z, e.x, e.z, a.open), `came up ${d.toFixed(1)} m away, out of sight`); const x = a.mon.get(e.id).x; s.tick(18); assert.equal(a.mon.get(e.id)?.x ?? x, x, 'walked off while his name was still up'); }
});

test('a boss of the waves: nothing hurts him while his name is up, and somebody who never misses is quick, but sees all of it', () => {
  for (const kind of [4, 6, 7, 8]) for (const wave of [4, 15]) { const s = match({ seed: kind }), { a, p, q } = s; a.wave = wave - 1; a.next = 0.1; a.bosses = [kind, kind, kind, kind]; a.think = () => {}; a.bot(1); a.odd = Infinity; p.guns = [{ g: wave > 4 ? 3 : 0, up: wave > 4, mag: 1e6 }]; let b = null, born = 0, i = 0; p.hp = p.max = q.hp = q.max = 1e6; for (; i < 1500; i++) { s.tick(); p.guns[p.cur].mag = 1e6; /* a present of the same kind fills it up to the normal size */ b ||= [...a.mon.values()].find((m) => KINDS[m.kind].boss); if (!b) continue; born ||= a.T; if (!a.mon.has(b.id)) break; if (a.T - born < 2.8) { a.event(0, { k: 'c', i: i % 4, a: at(p, b) }); p.mana = MANA; assert.equal(b.hp, b.max, 'hurt before he was ready'); assert.ok(!(b.flat > a.T)); } if (!clear(p.x, p.z, b.x, b.z, a.open) || i % 30 === 0) for (let v = 0; v < 6.28; v += 0.4) { const x = b.x + Math.sin(v) * 5, z = b.z + Math.cos(v) * 5; if (!blocked(x, z, BODY, a.open) && clear(x, z, b.x, b.z, a.open)) { p.x = x; p.z = z; break; } } a.event(0, { k: 'f', a: at(p, b), h: [[b.id, 3]] }); s.skip(90); a.event(0, { k: 'f', a: at(p, b), h: [[b.id, 3]] }); }
    const t = a.T - born; assert.ok(t > 18 && t < 75, `${KINDS[kind].name} in wave ${wave} lasted ${t.toFixed(1)} s against somebody who never misses`); assert.equal(s.had(KINDS[kind].frost ? 'phase' : 'mad').length, KINDS[kind].frost ? 2 : 1); }
});
test('the robot friend helps with a boss, but leaves the last hit to you', () => { const s = match({ seed: 3 }), { a, p, q } = s; a.wave = 3; a.next = 0.1; a.bot(1); a.odd = Infinity; s.tick(60); const b = [...a.mon.values()].find((m) => KINDS[m.kind].boss); assert.ok(b); for (let i = 0; i < 600; i++) { a.T += 0.1; a.hit(b, 400, q, 0); if (b.n && b.hp <= b.max * (b.n === 1 ? 0.66 : 0.33) && b.n < 3) b.n++; if (!KINDS[b.kind].frost && b.hp < b.max / 2) b.mad = true; } assert.ok(a.mon.has(b.id)); a.hit(b, 1e6, p, 3); assert.ok(!a.mon.has(b.id)); });
test('surprises wait: none while a boss is about, right after a new wave, or together with a mini boss', () => {
  let n = 0; for (let seed = 0; seed < 14; seed++) { const s = match({ seed }), { a, p, q } = s; a.wave = seed % 7; a.next = 0.2; a.bot(0); a.bot(1); let wave = -9, mini = -9, boss = -9; for (let i = 0; i < 1200 && !a.over; i++) { p.hp = p.max; q.hp = q.max; const l = s.log.length; s.tick(); if (a.boss || [...a.mon.values()].some((m) => KINDS[m.kind].boss)) boss = a.T; for (const m of s.log.slice(l)) { if (m.k === 'wave') wave = a.T; if (m.k === 'new' && m.mini !== undefined) { mini = a.T; assert.ok(a.T - wave > 3, 'a mini boss on top of the wave number'); } if (m.k === 'chaos') { n++; assert.ok(a.T - boss > 3.5 && a.T - wave > 4.5 && a.T - mini > 3.5, 'too many things at once'); } } } } assert.ok(n > 8, `only ${n} surprises`);
});
test('wave one is a wave, also for two people who never miss', () => { for (let seed = 0; seed < 8; seed++) { const s = match({ seed }), { a } = s; a.next = 0.4; let clear_ = 0; for (let i = 0; i < 600 && !clear_; i++) { s.tick(); if (!(i % 3)) for (const [n, p] of a.p.entries()) { p.guns[0].mag = 9; const m = [...a.mon.values()].filter((o) => clear(p.x, p.z, o.x, o.z, a.open))[n]; if (m) a.event(n, { k: 'f', a: at(p, m), h: [[m.id, 1]] }); } if (s.had('clear').length) clear_ = a.T; } assert.ok(clear_ > 9 && clear_ < 40, `wave one was over after ${clear_} s`); assert.equal(s.had('wave')[0].of, 15); } });
test('a page from before the last version gets nothing it could not draw, the friend who plays with it neither; everybody else gets everything', () => {
  const strange = (m) => (m.k === 'drop' || m.k === 'got') && m.type >= GIFT ? 'gift' : m.k === 'new' && m.kind >= OLD.kinds ? 'monster' : m.k === 'me' && m.guns.some((g) => g[0] >= OLD.guns) ? 'blaster' : m.k === 'use' && m.won >= OLD.guns ? 'box' : m.k === 'dealt' && m.boss >= OLD.kinds ? 'boss' : '';
  const play = (says, game, seed) => { const s = match({ game, seed, day: new Date(2026, 11, 24), v: 0 }), { a, p, q } = s, box = SPOTS.findIndex((x) => x.k === 'box'); a.live = false; says.forEach((v, i) => (v === 'bot' ? a.bot(i) : a.event(i, { k: 'm', had: [4, 1, 1, 1, 1], ...(v === undefined ? {} : { v }) }))); a.live = true; if (!a.duel) a.fresh(); a.think = () => {}; a.wound = () => {}; a.next = 0.1; a.present = 1;
    for (let i = 0; i < (a.duel ? 900 : 2500) && !a.over; i++) { s.tick(); if (a.duel) { a.present = Math.min(a.present, a.T + 1); for (const d of a.drops.values()) [p.x, p.z] = [d.x, d.z]; continue; } if (i % 3) continue; if (a.wave > 4) break; for (const m of [...a.mon.values()]) a.hit(m, 1e5, p, 0); for (const d of a.drops.values()) [q.x, q.z] = [d.x, d.z]; }
    if (!a.duel) for (let i = 0; i < 12; i++) { p.cash = 1e6; [p.x, p.z] = [SPOTS[box].x, SPOTS[box].z]; p.state = 0; a.use(p, box); a.drop(p.x, p.z, a.toy()); s.tick(); } return new Set([...s.mine[0], ...s.mine[1]].map(strange).filter(Boolean)); };
  for (const game of ['zombies', 'blast']) for (const says of [[undefined, KNOWS], [KNOWS, undefined], [undefined, undefined], [undefined, 'bot'], ['1', KNOWS], [NaN, KNOWS], [-1, 'bot'], [0, 'bot']]) for (let seed = 0; seed < 4; seed++) assert.deepEqual([...play(says, game, seed)], [], `${game} ${says}`);
  for (const says of [[KNOWS, KNOWS], [KNOWS, 'bot'], [KNOWS + 3, KNOWS]]) { const all = new Set([0, 1, 2, 3].flatMap((seed) => [...play(says, 'zombies', seed)])); for (const k of ['gift', 'monster', 'blaster', 'box', 'boss']) assert.ok(all.has(k), `${says} never saw a new ${k}`); assert.ok([0, 1, 2, 3].some((seed) => play(says, 'blast', seed).has('gift'))); }
  const s = match({ v: 0, day: new Date(2026, 11, 24) }); s.a.bot(1); s.a.fresh(); assert.equal(s.a.bosses.length, 4, 'four waves with a boss as always'); assert.ok(s.a.bosses.every((b) => KINDS[b].boss)); assert.notEqual(s.a.bosses[2], s.a.bosses[3]); assert.ok(s.a.toy() < GIFT); s.a.event(0, { k: 'm', v: KNOWS }); assert.ok(s.a.toy() >= GIFT, 'said late, because the page was slow to load, still counts'); for (const e of [{ k: 'm', v: {} }, { k: 'm', v: 1e99 }, { k: 'm', v: [1] }]) s.a.event(0, e);
});

test('tall mini bosses keep their face in the picture and jump at you', () => { for (const [kind, min] of [[0, 2.6], [2, 3.4]]) { const s = match({ seed: kind + 1 }), { a, p, q } = s; a.wave = 7; a.odd = Infinity; Object.assign(p, { x: -8, z: 6, hp: 1e6, max: 1e6 }); q.state = 2; const m = a.spawn(kind, [-8, 14], 0, { wait: 0 }); m.hp = m.max = 1e9; let near = 0, n = 0; for (let i = 0; i < 400; i++) { s.tick(); if (i > 100) { n++; if (Math.hypot(m.x - p.x, m.z - p.z) < min) near++; } } assert.ok(near < n * 0.4, `${near} of ${n} moments too close`); assert.ok(s.had('lunge').length > 3); assert.ok(p.hp < 1e6, 'he never hit anybody'); } });
test('a duel starts face to face, and nobody can be hurt in the first two seconds; frozen people do not shoot', () => { const s = match({ game: 'blast' }), { a, p, q } = s; assert.ok(clear(p.x, p.z, q.x, q.z, a.open)); const d0 = Math.hypot(p.x - q.x, p.z - q.z); assert.ok(d0 >= 6 && d0 <= 9, `${d0}`); Object.assign(p, { x: -8, z: 8 }); Object.assign(q, { x: -8, z: 12, safe: 2 }); a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); assert.equal(q.hp, 100); q.safe = 0; s.skip(500); p.iced = s.t + 900; a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); assert.equal(q.hp, 100, 'a frozen player shot'); s.skip(1000); a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); assert.ok(q.hp < 100); });

// ---------- snow ----------
const SNOW = GUNS.findIndex((g) => g.id === 'snow'), FROSTY = KINDS.findIndex((k) => k.id === 'snowman'), NOGGIN = KINDS.findIndex((k) => k.id === 'frosthead'), BALL = KINDS.findIndex((k) => k.id === 'bigball');
test('the snowball blaster: three quick hits make a snowman, the next hit makes flakes, and old numbers keep their meaning', () => {
  assert.equal(SNOW, 11); assert.equal(FROSTY, 8); const s = range(SNOW), { a } = s, m = s.put(0, -8, 12, 200), n = s.put(0, -8, 13.6, 1e6); for (let i = 1; i <= 2; i++) { s.tick(3); s.shot(m); assert.equal(s.had('snow').at(-1).n, i); } assert.ok(a.mon.has(m.id)); s.tick(3); s.shot(m); assert.equal(s.had('snowman').length, 1); assert.ok(m.snowed > a.T && a.mon.has(m.id), 'a snowman stands there, whatever its health'); s.tick(1); const i = s.snap.m.indexOf(m.id); assert.equal(s.snap.m[i + 4], 7);
  m.still = false; m.sp = 2; const z = m.z; s.tick(5); assert.equal(m.z, z, 'snowmen do not walk'); s.shot(m); assert.equal(s.had('flakes').length, 1); assert.ok(!a.mon.has(m.id), 'gone in a puff'); s.tick(2); assert.ok(n.snow >= 1 && n.hp < 1e6, 'the neighbour gets snow, too');
  const t = range(SNOW), o = t.put(0, -8, 12, 1e6); for (let k = 0; k < 4; k++) { t.skip(300); t.tick(18); t.shot(o); } assert.equal(t.had('snowman').length, 0, 'slow hits melt in between'); t.tick(18); for (let k = 0; k < 3; k++) { t.tick(3); t.shot(o); } assert.ok(o.snowed > t.a.T); o.still = false; t.tick(32); assert.ok(!(o.snowed > t.a.T), 'after three seconds it shakes itself free'); const h = o.hp; t.tick(8); t.shot(o); assert.ok(h - o.hp < 100);
  const u = range(SNOW), big = u.put(2, -8, 12, 1e6), boss = u.put(4, -8, 17, 1e6); for (let k = 0; k < 4; k++) { u.tick(3); u.shot(big); u.shot(boss); } assert.equal(u.had('snowman').length, 0); u.tick(3); u.shot(big); u.tick(3); u.shot(big); assert.equal(u.had('snowman').length, 1); for (let k = 0; k < 8; k++) { u.tick(3); u.shot(boss); } assert.equal(u.had('snowman').filter((e) => e.id === boss.id).length, 0, 'a boss is too big to be a snowman');
});

test('snow in a duel: a short freeze, never one after the other', () => { const s = match({ game: 'blast' }), { a, p, q } = s; a.pest = a.present = a.odd = 1e9; Object.assign(p, { x: -8, z: 8, guns: [{ g: SNOW, up: false, mag: 99 }] }); Object.assign(q, { x: -8, z: 12 }); for (let i = 0; i < 18; i++) { s.tick(3); q.hp = 100; q.state = 0; q.safe = 0; a.event(0, { k: 'f', a: Math.PI, h: [['p', 0]] }); } assert.equal(s.had('iced').length, 1, 'once in 5 seconds'); assert.equal(s.had('iced')[0].snow, 1); });

test('every way to a present finds the snowball blaster, too', () => { const s = match(), { a, p } = s; const got = new Set(); for (let i = 0; i < 400; i++) got.add(a.toy() - GIFT); assert.ok(got.has(SNOW)); assert.equal(got.size, GUNS.length - 1); const box = SPOTS.findIndex((q) => q.k === 'box'), won = new Set(); for (let i = 0; i < 300; i++) { p.cash = 1e5; p.guns = [{ g: 0, mag: 1 }]; p.cur = 0; p.x = SPOTS[box].x; p.z = SPOTS[box].z; a.use(p, box); won.add(p.guns.at(-1).g); } assert.ok(won.has(SNOW)); });

// ---------- Grumpy Frost ----------
/** Him and you in the open, with nobody else. */
function frosty(o = {}) { const s = match(o), { a, p, q } = s; a.wave = 4; Object.assign(p, { x: -8, z: 6, hp: 1e5, max: 1e5, yaw: Math.PI }); Object.assign(q, { x: 19, z: 19, state: 2 }); a.odd = Infinity; s.m = a.spawn(FROSTY, [-8, 16], undefined, { wait: 0 }); return s; }
test('he rolls snowballs: step aside, shoot them apart, or punch them back', () => {
  const wait = () => { const s = frosty(); let b = null; for (let i = 0; i < 80 && !b; i++) { s.tick(); b = [...s.a.mon.values()].find((m) => m.kind === BALL); } assert.ok(b, 'no snowball in eight seconds'); s.b = b; return s; };
  { const s = wait(), e = s.had('new').find((m) => m.kind === BALL); assert.equal(e.of, s.m.id); assert.ok(Math.hypot(e.vx, e.vz) > 3); const h = s.p.hp; s.tick(30); assert.ok(s.p.hp < h, 'it hits whoever just stands there'); assert.equal(s.had('puff')[0].hit, 0); }
  { const s = wait(); s.p.x -= 2.2; const h = s.p.hp; s.tick(12); assert.equal(s.p.hp, h, 'side-stepped'); }
  { const s = wait(); let n = 0; while (s.a.mon.has(s.b.id) && n++ < 9) { s.a.event(0, { k: 'f', a: at(s.p, s.b), h: [[s.b.id, 0]] }); s.tick(2); } assert.ok(n <= 4, `${n} corks to break a snowball`); assert.equal(s.had('puff').length, 0); assert.equal(s.p.best, 0, 'a snowball is no monster'); }
  { const s = wait(), h = s.m.hp; for (let i = 0; i < 40 && Math.hypot(s.b.x - s.p.x, s.b.z - s.p.z) > 3; i++) s.tick(); s.a.event(0, { k: 'p', m: 'jab', s: 1, a: at(s.p, s.b) }); assert.equal(s.had('bounce').length, 1); s.tick(14); assert.ok(s.m.hp < h * 0.97, 'his own snowball hits him'); assert.equal(s.had('puff')[0].on, s.m.id); }
  { const s = wait(); s.a.event(0, { k: 'p', m: 'duck', s: 1, a: 0 }); s.b.x = s.p.x; s.b.z = s.p.z + 1.6; const h = s.p.hp; s.tick(4); assert.equal(s.p.hp, h, 'ducked under it'); }
});

test('his three phases come one after the other, however hard you hit him', () => {
  const s = frosty(), { a, p, m } = s; a.hit(m, 1e9, p, 0); assert.ok(a.mon.has(m.id)); s.tick(2); assert.equal(m.n, 2); assert.deepEqual(s.had('phase').map((e) => e.n), [2]); s.tick(70); assert.ok(s.had('stamp').length >= 1); const ice = s.had('icicle'); assert.ok(ice.length >= 3 && ice.every((e) => e.ms >= 1500 && !blocked(e.x, e.z, 0.1, a.open)), 'the shadow comes long before the icicle');
  a.hit(m, 1e9, p, 0); s.tick(2); assert.equal(m.n, 3); const h = a.mon.get(m.head); assert.equal(h.kind, NOGGIN); assert.equal(s.had('phase').at(-1).head, h.id); let far = 0, was = [h.x, h.z]; p.hp = 1e5; for (let i = 0; i < 100; i++) { s.tick(); far += Math.hypot(h.x - was[0], h.z - was[1]); was = [h.x, h.z]; assert.ok(!blocked(h.x, h.z, 0.2, a.open)); } assert.ok(far > 4, `the head only hopped ${far.toFixed(1)} m`); assert.ok(s.had('shout').length >= 2); assert.ok(s.had('flail').length >= 1);
  const x = m.hp; a.hit(h, 100, p, 0); const head = x - m.hp, y = m.hp; a.hit(m, 100, p, 0); assert.ok(head >= (y - m.hp) * 1.9, 'the head is where it hurts'); assert.ok(Math.abs(h.hp / h.max - m.hp / m.max) < 0.01); a.hit(h, 1e9, p, 1); assert.equal([...a.mon.values()].filter((o) => o.of === m.id || o === m).length, 0, 'nothing of him is left'); const bye = s.had('die').filter((e) => e.id === m.id); assert.equal(bye.length, 1); assert.equal(bye[0].who, 0);
});

test('icicles miss whoever leaves the shadow, and hit whoever stays', () => { const go = (move) => { const s = frosty(), { a, p, m } = s; m.sp = 0; a.stamp(m, [p]); const [i] = s.had('icicle'); assert.ok(Math.hypot(i.x - p.x, i.z - p.z) < 0.1); a.goo.length = 1; if (move) p.z -= 1.6; const h = p.hp; m.cool = 99; s.tick(18); return h - p.hp; }; assert.ok(go(false) > 5); assert.equal(go(true), 0); });

test('presents, magic and nonsense do not break him', () => {
  for (const type of [0, 1, 2]) { const s = frosty(), { a, p, m } = s; a.hit(m, 1e9, p, 0); s.tick(2); a.hit(m, 1e9, p, 0); s.tick(2); a.drop(p.x, p.z, type); s.tick(2); assert.ok(a.mon.has(m.id) && a.mon.has(m.head), `present ${type} took his head away`); p.mana = MANA; for (let i = 0; i < 4; i++) { s.tick(12); p.mana = MANA; a.event(0, { k: 'c', i, a: at(p, m) }); a.event(0, { k: 'p', m: 'upper', s: 1, a: at(p, m) }); } s.tick(40); for (const o of a.mon.values()) { assert.ok(Number.isFinite(o.x + o.z + o.hp)); assert.ok(!(KINDS[o.kind].part && o.air)); } }
});

// ---------- people of all kinds, against all of it ----------
/**
 * Somebody who is not very good, playing honestly through the same messages the page sends. how: 'cam' turns slowly with the head, can only walk forwards and back, sees everything late and shoots by itself, 'touch' and 'keys' walk where they like.
 */
const HOW = { cam: { turn: 1.5, late: 5, hit: 0.5, rest: 0.28, side: false, fist: 0.02 }, touch: { turn: 2.6, late: 4, hit: 0.5, rest: 0.26, side: true, fist: 0.03 }, keys: { turn: 4, late: 3, hit: 0.6, rest: 0.24, side: true, fist: 0.04 } };
function person(s, i, how, r) {
  const { a } = s, p = a.p[i], H = HOW[how], wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v)), P = { yaw: p.yaw, next: 0, seen: null, since: 0 }; return () => {
    if (p.state === 2 || p.state === 3) return; const T = a.T; let best = null, bs = 1e9; for (const m of a.mon.values()) { if (m.wait > 0.5 || !clear(p.x, p.z, m.x, m.z, a.open)) continue; const d = Math.hypot(m.x - p.x, m.z - p.z), off = Math.abs(wrap(at(p, m) - P.yaw)), q = d + off * 4 - (m.kind === BALL && !m.back ? 5 : 0); if (q < bs) { bs = q; best = m; } }
    if (best !== P.seen) { P.seen = best; P.since = T; } const ready = best && T - P.since >= H.late / 10; if (best) { if (ready) { const w = wrap(at(p, best) - P.yaw); P.yaw += Math.sign(w) * Math.min(Math.abs(w), H.turn * 0.1); } } else P.yaw += H.turn * 0.05;
    if (!p.state) { let f = 0, g = 0; const d = best ? Math.hypot(best.x - p.x, best.z - p.z) : 0, ice = a.goo.find((q) => T > q.at - 0.9 && Math.hypot(q.x - p.x, q.z - p.z) < q.r), o = a.p[1 - i]; if (o.state === 1) { const w = wrap(at(p, o) - P.yaw); if (Math.hypot(o.x - p.x, o.z - p.z) > 1.4) { P.yaw += Math.sign(w) * Math.min(Math.abs(w), H.turn * 0.1); f = Math.abs(w) < 0.6 ? 1 : 0; } } else if (ice) f = 1; else if (best && d < 3 && best.kind !== BALL) f = -1; if (H.side && best?.kind === BALL && ready) g = 1; if (f || g) { const c = { x: p.x, z: p.z }; slide(c, (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * g) * RUN * 0.08, (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * g) * RUN * 0.08, BODY, a.open); a.event(i, { k: 'm', x: c.x, z: c.z, y: P.yaw }); }
      if (ready && d < 2.6 && r() < H.fist * 5) a.event(i, { k: 'p', m: r() < 0.7 ? 'jab' : 'hook', s: 1, a: P.yaw }); if (p.mana >= 60 && a.mon.size > 3 && r() < 0.03) a.event(i, { k: 'c', i: Math.floor(r() * 4), a: P.yaw }); }
    if (p.guns[p.cur].mag <= 0) return a.event(i, { k: 'r' }); if (ready && T >= P.next && Math.abs(wrap(at(p, best) - P.yaw)) < 0.2) { P.next = T + Math.max(H.rest, 1 / GUNS[p.guns[p.cur].g].rate); a.event(i, { k: 'f', a: P.yaw, h: r() < H.hit ? [[best.id, r() < 0.1 ? 1 : 0]] : [], x: best.x, z: best.z }); }
  };
}
/** A whole match from the first second, one weak person and the robot. */
function play(how, seed, until, day) { const s = match({ seed, day }), { a } = s; a.next = 0.4; a.bot(1); const go = person(s, 0, how, dice(seed + 500)); s.when = {}; for (let i = 0; i < 12000 && !a.over && a.wave < until; i++) { go(); s.tick(); if (!s.when[a.wave]) s.when[a.wave] = a.T; } return s; }

test('one weak player and the robot get past Grumpy Frost: with a camera, with touch and with keys', () => {
  for (const how of Object.keys(HOW)) { const l = []; for (let k = 0; k < 5; k++) { const s = play(how, 300 + k, 5, new Date(2026, 11, 24)); l.push(s); } const won = l.filter((s) => s.a.wave >= 5 && s.had('phase').length === 2).length; assert.ok(won >= 4, `${how}: only ${won} of 5 beat him (${l.map((s) => s.a.wave)})`); }
});
test('and the same without a robot who can shoot: whole matches by themselves always end, and get far enough to be fun', () => { const l = ['cam', 'touch', 'keys'].map((how, k) => play(how, 700 + k, 99, new Date(2026, 6, 1))); assert.ok(l.every((s) => s.a.over), 'a match never ended'); assert.ok(l.every((s) => s.a.wave >= 4), `reached ${l.map((s) => s.a.wave)}`); });

// ---------- practice ----------
test('practice: no waves, things appear when asked for, and it knows what you have managed', () => {
  let t = 0; const got = [], a = new Arena({ game: 'zombies', train: true, now: () => t, rand: dice(3), send: (i, m) => { if (!i) got.push(m); } }); for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = () => {}; a.started = a.live = true; const p = a.p[0], run = (n) => { while (n-- > 0) { t += 100; a.step(0.1); } }; run(300); assert.equal(a.mon.size, 0); assert.ok(!got.some((m) => m.k === 'wave'));
  const id = a.teach('target', { d: 5 }), m = a.mon.get(id), x = m.x; run(20); assert.equal(m.x, x, 'a target stands still'); for (let i = 0; i < 6 && a.mon.has(id); i++) { run(3); a.event(0, { k: 'f', a: at(p, m), h: [[id, 1]] }); } assert.ok(!a.mon.has(id)); assert.ok(p.did.hits >= 1 && p.did.heads >= 1 && p.did.kills === 1 && p.did.shots >= p.did.hits);
  const w = a.mon.get(a.teach('slow', { d: 7 })), z = [w.x, w.z]; run(30); assert.ok(Math.hypot(w.x - z[0], w.z - z[1]) > 0.5 && Math.hypot(w.x - z[0], w.z - z[1]) < 3); a.teach('clear'); assert.equal(a.mon.size, 0); a.teach('potion', { d: 0.2 }); run(2); assert.ok(p.did.gifts >= 1 || p.potion >= 0); a.event(0, { k: 'd' }); assert.equal(p.did.drunk, 1); a.teach('portal', { d: 6 }); assert.ok(a.portal); a.teach('clear'); assert.equal(a.portal, null); assert.equal(a.teach('friend', { d: 1 }), 1); run(Math.ceil(HELP * 10) + 5); assert.equal(p.did.saved, 1);
});

test('nobody can turn a real match into practice', () => {
  const { a, p } = match(); assert.equal(a.teach('give', { cash: 9999 }), null); assert.equal(a.teach('target'), null); const c = p.cash; for (const k of ['teach', 'train', 'note', 'give', 'spawn', '__proto__']) a.event(0, { k, what: 'give', cash: 9999, o: { cash: 9999 } }); assert.equal(p.cash, c); assert.equal(a.mon.size, 0); assert.ok(!a.train); assert.deepEqual(p.did, {});
});

test('no comment in the middle of a long line switches the rest of it off', async () => {
  const fs = await import('node:fs'); // it happened once: no tickets, no confetti, no freeze after a splat, and nothing complained
  for (const dir of ['src', 'shared', 'server']) for (const f of fs.readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((n) => n.endsWith('.js'))) fs.readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8').split('\n').forEach((l, i) => { const c = /(?:^|\s)\/\/(?!.*https?:)(.*)$/.exec(l)?.[1]; assert.ok(!c || !/\bif \([^)]*(this\.|===|&&).*;|\bthis\.\w+(\(| = ).*;.*;/.test(c), `${dir}/${f}:${i + 1} has code behind a comment`); });
});
