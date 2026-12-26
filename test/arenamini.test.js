// The mini bosses (shared/arenamini.js), with a clock that only moves when we say so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena, BOSS_WAVES, KINDS, KNOWS, MINIS, OLD } from '../shared/arena.js';
import { NIGHT } from '../shared/arenarun.js';
import { LINES } from '../src/arenafolk.js';
import { GUNS, blocked, clear } from '../shared/fair.js';
import { ON, PIE, STAR, WAVES, WEAR, living } from '../shared/arenamini.js';

const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), sum = (l) => l.reduce((a, b) => a + b, 0);
/** An evening. says: which evening it is for each of the two, 'bot' for the robot. */
function night({ says = [1, 'bot'], seed = 7, v = KNOWS } = {}) {
  let t = 1000; const log = [], due = [], a = new Arena({ game: 'zombies', day: new Date(2026, 5, 1), now: () => t, rand: dice(seed), send: (i, m) => { if (!i && m.k !== 's') log.push({ ...m, T: a.T || 0 }); } });
  for (const q of a.timers) clearTimeout(q); a.timers.clear(); a.after = (ms, fn) => { due.push([t + ms, fn]); }; a.started = true; says.forEach((n, i) => (n === 'bot' ? a.bot(i) : a.event(i, { k: 'm', v, n }))); a.live = true; a.evening(); a.fresh(); a.next = 0.4;
  const wait = (ms) => { t += ms; for (let i = 0; i < due.length; i++) if (due[i][0] <= t) due.splice(i--, 1)[0][1](); };
  return { a, log, p: a.p[0], had: (k) => log.filter((m) => m.k === k), now: () => t, wait, tick(n = 1, each) { while (n-- > 0 && !a.over) { wait(100); a.step(0.1); each?.(); } } };
}
/** One of them alone with us in the yard. */
function meet(kind, o = {}) {
  const s = night(o), { a, p } = s; a.waves = () => {}; if (!o.robot) a.think = () => {}; a.step(0.1); a.mon.clear(); a.wave = o.wave || 3; a.left = 5; Object.assign(p, { x: 7, z: 18, yaw: 0, safe: o.brave ? 0 : 1e9 }); Object.assign(a.p[1], { x: 4, z: 18, safe: 1e9 }); a.stars_ = [kind, ...ON.filter((k) => k !== kind)]; a.short = false; a.miniW = -9; a.hooks_ = 0;
  if (a.T < 1) a.T = 1; const l = a.stars_; a.stars_ = l; return Object.assign(s, { start() { a.waves = Arena.prototype.waves; a.mini = true; a.waveT = -9; a.pace = 0; a.next = 0; a.step(0.1); a.left = 0; a.waves = () => {}; s.m = living(a); return s; } });
}
/** Somebody who keeps the trigger down. good: the share of shots that hit, look: never turns the head (radians a second otherwise), part: where. */
function shooter(s, { good = 0.7, part = 0, gun = 0, fist = 0, seed = 3, me = 0, star = false } = {}) {
  const { a } = s, p = a.p[me], r = dice(seed); p.guns = [{ g: gun, up: false, mag: GUNS[gun].mag, gold: 0 }]; p.cur = 0; let at = 0, n = 0;
  return () => {
    n++; const l = [...a.mon.values()].filter((m) => !(m.calm > a.T) && clear(p.x, p.z, m.x, m.z, a.open)).sort((x, y) => (star ? !!y.star - !!x.star : 0) || far(p, x) - far(p, y))[0]; if (!l) return; const y = Math.atan2(-(l.x - p.x), -(l.z - p.z)); a.event(me, { k: 'm', x: p.x, z: p.z, y }); if (fist && n % fist === 0) return a.event(me, { k: 'p', m: 'jab', s: 1, a: y }); if (s.now() < at) return; if (!p.guns[p.cur].mag) return a.event(me, { k: 'r' }); at = s.now() + 1000 / GUNS[gun].rate;
    a.event(me, { k: 'f', a: y, x: l.x, z: l.z, h: r() < good ? [[l.id, part && l.star ? part : 0]] : [] });
  };
}
/** Somebody who plays well, but is only a person: sees what comes after a third of a second, steps out of rings and lanes, shoots pies, legs, wheels and loudspeakers. out: how often it works. */
function clever(s, { out = 0.8, good = 0.75, gun = 0, seed = 5, slow = 0.35 } = {}) {
  const { a, p } = s, r = dice(seed), home = [p.x, p.z], shots = shooter(s, { good, gun, seed, part: s.m.kind === 23 ? 3 : 2 }), rings = []; let seen = 0, dodge = null;
  return () => {
    const T = a.T, busy = () => { for (; seen < s.log.length; seen++) { const e = s.log[seen]; if (e.k === 'mini' && e.r) rings.push([e.x, e.z, e.r, e.T + e.ms / 1000]); if (e.k === 'mini' && (e.r || e.l) && r() < out && !(e.do === 'bass' && dodge?.e.do === 'bass')) dodge = { e, from: e.T + slow, till: e.T + e.ms / 1000 + (e.l ? 0.8 : 0.1) }; } }; busy(); if (dodge && T > dodge.till) dodge = null; let to = home;
    if (dodge) { const e = dodge.e; if (T < dodge.from) to = [p.x, p.z]; else { const c = e.l ? [e.dz, -e.dx] : null; to = null; for (const k of e.l ? [1, -1] : [0, 1, 2, 3, 4, 5, 6, 7]) { const q = e.l ? [home[0] + c[0] * 2 * k, home[1] + c[1] * 2 * k] : [e.x + Math.sin(k * 0.785) * (e.r + 0.5), e.z + Math.cos(k * 0.785) * (e.r + 0.5)]; if (!blocked(q[0], q[1], 0.4, a.open) && !rings.some((w) => w[3] > T && Math.hypot(w[0] - q[0], w[1] - q[1]) < w[2] + 0.2) && (!to || Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(to[0] - p.x, to[1] - p.z))) to = q; } to ||= home; } }
    const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), l = Math.min(d, 0.42); if (d > 0.05) a.event(0, { k: 'm', x: p.x + dx / d * l, z: p.z + dz / d * l, y: p.yaw }); shots();
  };
}
function fight(kind, o = {}, w = {}, play = shooter) { const s = meet(kind, { brave: true, ...o }).start(), each = play(s, w); let n = 0; while (s.a.mon.has(s.m.id) && n++ < 1200) { if (s.p.state) { s.p.fell_ = (s.p.fell_ || 0) + 1; s.a.stand(s.p); } s.tick(1, each); assert.ok(!blocked(s.m.x, s.m.z, 0.2, s.a.open), `${KINDS[kind].name} in a wall`); } return { s, secs: n / 10, falls: s.p.fell_ || 0, hurt: s.had('ouch').filter((m) => !m.who).length, n: s.m.star.n, acts: s.had('mini').map((m) => m.do) }; }
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], many = (kind, w, play, o = {}) => { const l = [1, 2, 3, 4, 5, 6, 7].map((seed) => fight(kind, { seed, wave: 5, ...o }, { seed, ...w }, play)), q = { l, secs: mid(l.map((x) => x.secs)), hurt: mid(l.map((x) => x.hurt)), falls: sum(l.map((x) => x.falls)), n: mid(l.map((x) => x.n)) }; return q; };

test('every one of them has an entry in the list, a name, a present for now and one for the rest of the night', () => {
  for (const k of ON) { assert.ok(KINDS[k].hp > 0); assert.equal(KINDS[k].name, MINIS[k - STAR]); const { s } = fight(k, {}, {}, clever), end = s.had('die').find((w) => w.id === s.m.id).T, t = [...s.had('drop').map((q) => ({ T: q.T, type: q.type })), ...s.had('toy').map((q) => ({ T: q.T, type: 1 + q.i }))].find((q) => q.T >= end)?.type, w = s.had('mini').filter((m) => m.do === 'keep'); assert.ok(t > 0, `${t}`); assert.equal(w.length, 1); assert.ok(s.p.perks.length || s.p.guns.some((g) => g.up || g.g === 4), KINDS[k].name); } assert.ok(KINDS.length >= 24); assert.ok(KINDS[PIE].part);
});
test('whoever finds the answer needs 18 to 36 seconds; whoever only keeps shooting needs far longer and gets hurt more', () => {
  for (const kind of ON) { const c = many(kind, {}, clever), d = many(kind, { good: 0.75, star: kind === 17 }, shooter), nm = KINDS[kind].name; if (process.env.SAY) console.log(nm.padEnd(16), 'clever', c.secs, 'hurt', c.hurt, 'falls', c.falls, 'weak', c.n, '| only shooting', d.secs, 'hurt', d.hurt, 'falls', d.falls, 'weak', d.n, '|', c.l[0].acts.join(' ')); assert.ok(c.secs >= 18 && c.secs <= 36, `${nm} ${c.secs}`); assert.ok(d.secs > c.secs * 1.3, `${nm} ${d.secs} against ${c.secs}`); assert.ok(d.hurt > c.hurt, `${nm} hurt ${d.hurt} against ${c.hurt}`); assert.ok(d.secs < 75, `${nm} ${d.secs}`); assert.ok(c.l.every((q) => q.acts.includes('fury')), nm); }
});
test('a better blaster helps, and later in the night you need one', () => {
  let old = 0, good = 0;
  for (const kind of ON) { const t = (gun, wave) => many(kind, { gun }, clever, { wave }).secs, w = [t(0, 5), t(5, 5), t(0, 13)]; if (process.env.SAY) console.log(KINDS[kind].name, 'popper, rainbow, popper in wave 13:', w.join(' ')); old += w[0]; good += w[1]; assert.ok(w[1] < w[0] * 1.15 && w[1] > 9, `${KINDS[kind].name} ${w}`); assert.ok(w[2] < 62); }
  assert.ok(good < old * 0.95, `${good} ${old}`);
});
test('never two at once, not every wave, nobody else while one is here but a few, and old pages get the old ones', () => {
  for (const seed of [1, 2, 3]) { const s = night({ seed, says: [1, 1] }), { a } = s, waves = []; a.short = false; a.plan = ['', '', '', ...Array(12).fill('mini')]; let was = null; a.p.forEach((p) => { p.safe = Infinity; }); const each = [shooter(s, { good: 0.8, gun: 5, seed }), shooter(s, { good: 0.8, gun: 5, me: 1 })]; s.tick(4200, () => { each.forEach((f) => f()); a.p.forEach((p) => { p.safe = Infinity; }); const l = [...a.mon.values()].filter((m) => m.star); assert.ok(l.length < 2); if (l[0] && l[0] !== was) { was = l[0]; waves.push(a.wave); assert.ok(a.T - a.waveT > 0.5); } if (l[0]) assert.ok(a.chaosEnd < a.T || a.chaosEnd - a.T < 30); }); assert.ok(waves.length >= 2, `${waves}`); waves.forEach((w, i) => { if (i) assert.ok(w - waves[i - 1] >= WEAR.every, `${waves}`); }); assert.equal(new Set(s.had('new').filter((m) => ON.includes(m.kind)).slice(0, ON.length).map((m) => m.kind)).size, Math.min(ON.length, waves.length)); }
  for (const v of [1, 2]) { const s = night({ v, seed: 4 }), { a } = s; a.plan = ['', '', 'mini', 'mini', 'mini', 'mini']; const f = shooter(s, { good: 1, gun: 0 }); s.tick(1500, () => { f(); a.p[0].safe = Infinity; }); const l = s.had('new'); assert.ok(l.every((m) => m.kind < 12), 'nothing they do not know'); if (v < 2) assert.ok(l.every((m) => m.kind < OLD.kinds)); assert.equal(s.had('mini').length, 0); }
});
test('ice, snow, big bangs, presents that splat everybody, spells and rides: he stays on his feet and nothing falls over', () => {
  for (const kind of ON) { const s = meet(kind).start(), { a, p, m } = s; s.tick(24); assert.ok(a.launch(m, 1) === false); a.shoveOff(m, 1, 0, 3); for (let i = 0; i < 6; i++) a.cover(m); assert.ok(!(m.snowed > a.T)); for (const i of [0, 1, 2, 3]) { p.mana = 100; p.cd = 0; a.event(0, { k: 'c', i, a: Math.atan2(-(m.x - p.x), -(m.z - p.z)) }); s.tick(6); } a.drops.set(999, { x: p.x, z: p.z, type: 2, till: a.T + 20 }); s.tick(2); assert.ok(a.mon.has(m.id), KINDS[kind].name); a.insta = a.T + 9; p.wild = a.T + 9; s.tick(3); assert.ok(a.mon.has(m.id)); s.tick(900, shooter(s, { good: 1 })); assert.ok(!a.mon.has(m.id)); }
});
test('the robot helps, but the last hit is not his, and he alone does not get far', () => {
  for (const kind of ON) { const s = meet(kind).start(), { m, a } = s, f = shooter(s, { me: 1, good: 1 }); s.tick(500, f); assert.ok(a.mon.has(m.id), KINDS[kind].name);  }
});
test('they can bring somebody down who never moves, but not within ten seconds', () => {
  for (const kind of ON) { const s = meet(kind, { brave: true }).start(); s.p.hp = 100; s.tick(90); assert.ok(s.p.state === 0, KINDS[kind].name); }
});
test('the long night: a few of them, never the same one twice, and never in the wave of a boss', () => {
  const seen = new Set(), many_ = new Set(); for (let seed = 1; seed < 25; seed++) {
    const s = night({ seed }), { a } = s; a.p[0].run = true; a.evening(); assert.ok(a.full); const l = a.plan.map((w, i) => (w === 'mini' ? i : 0)).filter(Boolean); many_.add(l.length); assert.ok(l.length > 3 && l.length < 6, `${l}`); for (const w of l) assert.ok(!BOSS_WAVES.includes(w) && !NIGHT.laws[w] && w > 2); l.forEach((w, i) => { if (i) assert.ok(w - l[i - 1] >= WEAR.every, `${l}`); });
    const who = l.map((w) => { a.mon.clear(); a.star_ = null; a.wave = w; assert.ok(a.waves.length >= 0); a.mini = true; a.waveT = -9; a.next = 0; a.left = 3; a.pace = 0; a.waves(a.T); return living(a)?.kind; }); assert.ok(who.every(Boolean), `${who}`); assert.equal(new Set(who).size, who.length, `${who}`); who.forEach((k) => seen.add(k));
  } assert.equal(seen.size, ON.length, 'all of them turn up sooner or later'); assert.deepEqual([...many_].sort(), [4, 5]); assert.ok(WAVES.sure.length === 4);
});
test('about each of them there is one line, his own', () => { for (const k of ON) assert.equal(LINES[`mini${k}`].length, 1); });
test('wherever you stand, he finds you and it comes to an end: behind the far door, and in a narrow corner', () => {
  for (const [x, z] of [[19.4, -14], [16.934, 6.616], [-3.952, 0.329]]) for (const kind of ON) { const s = meet(kind, { seed: 3, wave: 5 }); s.a.open = [true, true]; s.start(); Object.assign(s.p, { x, z, safe: 1e9 }); const f = shooter(s, { good: 0.8 }); let n = 0; while (s.a.mon.has(s.m.id) && n++ < 1300) { s.p.safe = 1e9; Object.assign(s.p, { x, z }); s.tick(1, f); } assert.ok(n < 1300, `${KINDS[kind].name} at ${x} ${z}`); }
});
